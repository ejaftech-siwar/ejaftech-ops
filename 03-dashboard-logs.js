// v287: `extra` adds names to the roster before the filters below — a report
// passes everyone with entries in its period, so nobody's results vanish.
function visibleEmployees(extra){
  let emps = isEmployee() ? [state.profile.employeeName] : allEmployees();
  if(isEmployee()) return emps.filter(Boolean);
  // v287: someone whose last working day is before the period starts is not on
  // its roster; entries they have in it still bring them in through `extra`.
  const _pf = getPeriodFrom();
  if(_pf) emps = emps.filter(e => { const l = empLeftOn(e); return !l || l >= _pf; });
  if(extra && extra.length) emps = withRecordHolders(emps, [extra.map(e => ({employee:e}))]);

  // Branch filter: keep only employees whose profile branch matches
  const bf = state.globalBranchFilter || "";
  if(bf){
    const inBranch = new Set([
      ...state.users.filter(u=>(u.branch||"")===bf).map(u=>u.employeeName||u.name),
      ...(state.nametagEmployees||[]).filter(n=>(n.branch||"")===bf).map(n=>n.name),
    ].filter(Boolean));
    emps = emps.filter(e=>inBranch.has(e));
  }
  // Staff-department filter: keep only employees whose profile dept matches
  const edf = state.globalEmpDeptFilter || "";
  if(edf){
    const inDept = new Set([
      ...state.users.filter(u=>(u.userDept||"")===edf).map(u=>u.employeeName||u.name),
      ...(state.nametagEmployees||[]).filter(n=>(n.dept||"")===edf).map(n=>n.name),
    ].filter(Boolean));
    emps = emps.filter(e=>inDept.has(e));
  }
  // Explicit employee multi-select
  const sel = state.globalEmployeeFilter || [];
  if(sel.length > 0) emps = emps.filter(e=>sel.includes(e));

  return emps.filter(Boolean);
}

function summary(){
  const depts = deptNames();
  // v282: each table filtered once and grouped by person (was: once per person)
  const rD = apprFilter(applyReportFilters(state.daily)), rO = applyReportFilters(state.overtime),
        rT = applyReportFilters(state.travel), rL = applyReportFilters(state.leaves,"from");
  const gD = rowsByEmployee(rD), gO = rowsByEmployee(rO), gT = rowsByEmployee(rT), gL = rowsByEmployee(rL);
  // v287: the roster plus everyone with entries in the period
  const emps = visibleEmployees(namesWithRecords([rD, rO, rT, rL]));
  return emps.filter(Boolean).map(emp=>{
    const d=gD[emp]||[];
    const o=gO[emp]||[];
    const t=gT[emp]||[];
    const lv=gL[emp]||[];
    // Build per-department hours object dynamically
    const byDept = {};
    let inDepts = 0;
    depts.forEach(dn => {
      const h = d.filter(r=>r.dept===dn).reduce((s,r)=>s+Number(r.duration||0),0);
      byDept[dn] = h;
      inDepts += h;
    });
    // v342: every hour counts in the total. Work on a project without a
    // department (or whose department was deleted) was left out of "Total
    // Hours" and the HR summary, while the HR export and the log counted it.
    const total = d.reduce((s,r)=>s+Number(r.duration||0),0);
    const noDept = Math.max(0, +(total - inDepts).toFixed(4));
    // legacy fields for backwards compatibility
    const ent = byDept["Enterprise"] || 0;
    const sec = byDept["Security"] || 0;
    const eja = byDept["Ejaf"] || 0;
    const ot=o.reduce((s,r)=>s+Number(r.hours||0),0);
    const tDays=t.reduce((s,r)=>s+Number(r.days||0),0);
    const pd=t.reduce((s,r)=>s+Number(r.perDiem||0),0);
    // Leave breakdown — robust calculation handling all kinds
    // Priority: 1) saved days field, 2) saved hours/9, 3) compute from kind
    const leaveDays = lv.reduce((sum, r) => {
      // If days field exists and is valid, use it
      if(r.days !== undefined && r.days !== null && !isNaN(Number(r.days))){
        return sum + Number(r.days);
      }
      // Else if hours field exists, convert
      if(r.hours !== undefined && r.hours !== null && !isNaN(Number(r.hours))){
        return sum + (Number(r.hours) / WORK_HOURS_PER_DAY);
      }
      // Else compute from leave structure
      const amt = computeLeaveAmount(r);
      return sum + amt.days;
    }, 0);
    const leaveBreakdown = {};
    LEAVE_TYPES.forEach(lt => {
      const items = lv.filter(r=>r.type===lt.id);
      leaveBreakdown[lt.id] = items.reduce((sum, r) => {
        if(r.days !== undefined && r.days !== null && !isNaN(Number(r.days))) return sum + Number(r.days);
        if(r.hours !== undefined && r.hours !== null && !isNaN(Number(r.hours))) return sum + (Number(r.hours) / WORK_HOURS_PER_DAY);
        return sum + computeLeaveAmount(r).days;
      }, 0);
    });
    return{emp,byDept,noDept,ent,sec,eja,total,ot,tDays,pd,sessions:d.length,leaveDays,leaveBreakdown};
  });
}

function donutSVG(slices,total){
  if(total===0){
    return `<svg class="donut-svg" viewBox="0 0 200 200">
      <circle cx="100" cy="100" r="80" fill="none" stroke="var(--tE0E8F0,#E0E8F0)" stroke-width="32"/>
      <text x="100" y="105" text-anchor="middle" font-family="DM Serif Display" font-size="22" fill="var(--t6B7B8F,#6B7B8F)">No Data</text></svg>`;
  }
  const r=80,cx=100,cy=100;
  let cum=-Math.PI/2;
  const segs=slices.filter(s=>s.value>0).map(s=>{
    const a=(s.value/total)*Math.PI*2;
    const x1=cx+r*Math.cos(cum),y1=cy+r*Math.sin(cum);
    cum+=a;
    const x2=cx+r*Math.cos(cum),y2=cy+r*Math.sin(cum);
    const large=a>Math.PI?1:0;
    // v347: one person with all the hours is a full ring. An arc that ends where
    // it starts draws nothing, so the chart was empty around the total.
    if(a > Math.PI*2 - 1e-6) return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${s.color}" stroke="white" stroke-width="2"/>`;
    return `<path d="M ${cx} ${cy} L ${x1} ${y1} A ${r} ${r} 0 ${large} 1 ${x2} ${y2} Z" fill="${s.color}" stroke="white" stroke-width="2"/>`;
  }).join("");
  return `<svg class="donut-svg" viewBox="0 0 200 200">${segs}
    <circle cx="${cx}" cy="${cy}" r="48" fill="white"/>
    <text x="100" y="95" text-anchor="middle" font-family="DM Serif Display" font-size="20" fill="var(--t1B3A6B,#1B3A6B)" font-weight="700">${fmtHM(total)}</text>
    <text x="100" y="115" text-anchor="middle" font-family="Inter" font-size="10" fill="var(--t6B7B8F,#6B7B8F)" letter-spacing="1">TOTAL HOURS</text></svg>`;
}

// ═══════════════════════════════════════════════════════════════════════
//  DASHBOARD INTELLIGENCE — v132
//  Turns the dashboard from "what happened" into "what needs me now".
//  Every figure below is clickable and lands on the record behind it.
// ═══════════════════════════════════════════════════════════════════════

// Effective period (falls back to the current month when no range is set)
const _F=x=>`${x.getFullYear()}-${String(x.getMonth()+1).padStart(2,"0")}-${String(x.getDate()).padStart(2,"0")}`;
function _dashRange(){
  const f=getPeriodFrom(), t=getPeriodTo();
  // filterByPeriod() returns EVERYTHING when no range is set, so the KPIs are
  // all-time. Pretending otherwise would make the trend chips lie — instead we
  // flag it unbounded, suppress trends, and spark the last 60 days.
  if(!f && !t){
    const n=appNow(), s=new Date(n); s.setDate(s.getDate()-59);
    return {from:"0000-01-01",to:"9999-12-31",sparkFrom:_F(s),sparkTo:_F(n),unbounded:true};
  }
  const n=appNow();
  return {from:f||"0000-01-01", to:t||_F(n), unbounded:false};
}
// The equally-long window immediately before it — the basis for every trend
function _prevRange(){
  const R=_dashRange();
  if(R.unbounded) return null;          // nothing honest to compare against
  const {from,to}=R;
  if(from.startsWith("0000")) return null;   // v342: "until …" has no window before it
  const a=new Date(from+"T00:00:00"), b=new Date(to+"T00:00:00");
  const days=Math.round((b-a)/864e5)+1;
  const pb=new Date(a); pb.setDate(pb.getDate()-1);
  const pa=new Date(pb); pa.setDate(pa.getDate()-days+1);
  const F=x=>`${x.getFullYear()}-${String(x.getMonth()+1).padStart(2,"0")}-${String(x.getDate()).padStart(2,"0")}`;
  return {from:F(pa),to:F(pb),days};
}
const _inRange=(d,r)=>d && String(d)>=r.from && String(d)<=r.to;

// ═══ MULTI-PLACE PICKER (v264) ═══════════════════════════════════
// Tapping a name adds it; tapping the chip removes it. No modal, no second
// screen, and the order the person picks them in is the order they are stored,
// because that is usually the order the sites were actually visited.
window.placeToggle = function(formName, field, name){
  const form = window[formName];
  if(!form) return;
  const cur = placeList(form, field);
  const i = cur.indexOf(name);
  if(i >= 0) cur.splice(i,1); else cur.push(name);
  setPlaces(form, field, cur);
  // Sites belong to areas. Dropping an area must drop the sites that lived
  // inside it, or the entry keeps claiming a site the person can no longer see
  // and the record contradicts itself.
  if(field === "area" && typeof pruneSitesToAreas === "function") pruneSitesToAreas(form);
  if(field === "area"){ render(); return; }   // the site list itself changes
  // Repaint the picker alone: rebuilding the form would close the keyboard and
  // lose the caret in whatever field the person was typing in.
  const el = document.getElementById("pick_" + formName + "_" + field);
  if(el) el.outerHTML = placePicker(formName, field, window["_placeOpts_"+field] || []);
  else render();
};
window.placeClear = function(formName, field){
  const form = window[formName]; if(!form) return;
  setPlaces(form, field, []);
  if(field === "area"){
    if(typeof pruneSitesToAreas === "function") pruneSitesToAreas(form);
    render(); return;
  }
  const el = document.getElementById("pick_" + formName + "_" + field);
  if(el) el.outerHTML = placePicker(formName, field, window["_placeOpts_"+field] || []);
  else render();
};
// A grid of buttons was readable with four locations and a wall with fourteen.
// It is a DROPDOWN that adds, with a chip for each place already chosen \u2014 the
// list stays one line tall however many places exist, and what is selected is
// still visible at a glance.
function placePicker(formName, field, options, label){
  const form = window[formName] || {};
  const chosen = placeList(form, field);
  window["_placeOpts_"+field] = options;
  const opts = (options||[]).map(o=>String(o||"").trim()).filter(Boolean);
  const left = opts.filter(o=>!chosen.includes(o));
  return `<div id="pick_${escapeHtml(formName)}_${escapeHtml(field)}" class="field full">
    <label>${escapeHtml(label || (field.charAt(0).toUpperCase()+field.slice(1)))}
      ${chosen.length>1?`<span style="color:var(--s1565C0,#1565C0);font-weight:700"> \u00b7 ${chosen.length} selected</span>`:""}</label>
    ${chosen.length?`<div style="display:flex;gap:5px;flex-wrap:wrap;margin-bottom:7px">
      ${chosen.map(c=>`<span style="display:inline-flex;align-items:center;gap:6px;background:var(--t1B3A6B,#1B3A6B);color:#fff;border-radius:16px;padding:4px 6px 4px 11px;font-size:12px;font-weight:600">
        ${escapeHtml(c)}
        <button type="button" onclick="placeToggle(${jsArg(formName)},${jsArg(field)},${jsArg(c)})"
          style="background:rgba(255,255,255,.22);color:#fff;border:none;border-radius:50%;width:19px;height:19px;line-height:1;padding:0;cursor:pointer;font-size:12px">\u00d7</button>
      </span>`).join("")}
      ${chosen.length>1?`<button type="button" class="btn btn-sm" onclick="placeClear(${jsArg(formName)},${jsArg(field)})" style="background:#FDECEA;color:#C62828;border:none">Clear all</button>`:""}
    </div>`:""}
    ${left.length?`<select onchange="if(this.value){placeToggle(${jsArg(formName)},${jsArg(field)},this.value);}this.value='';">
      <option value="">${chosen.length?"\u2795 Add another\u2026":"\u2014 Select \u2014"}</option>
      ${left.map(o=>`<option value="${escapeHtml(o)}">${escapeHtml(o)}</option>`).join("")}
    </select>`:`<div style="font-size:11px;color:var(--muted);padding:6px 0">All available have been added.</div>`}
    <div style="font-size:11px;color:var(--muted);margin-top:5px">
      ${chosen.length
        ? `Recorded as <b>${escapeHtml(placeText(chosen))}</b>${chosen.length>1?" \u2014 this entry counts under each of them":""}`
        : "Choose one, then add more if the day covered several."}
    </div>
  </div>`;
}
// Sites available across ALL the areas chosen — a technician who covered two
// areas can pick from the sites of both.
// Areas across every project on the entry. With two projects chosen, the
// person may have worked in an area of either.
function areasForForm(form){
  const names = projectList(form);
  const out = [];
  names.forEach(n => {
    const proj = (state.projects||[]).find(p=>(p.name||"").trim()===n);
    if(!proj) return;
    (typeof getProjectAreas==="function" ? getProjectAreas(proj) : [])
      .filter(a=>a.active!==false)
      .forEach(a => { if(!out.some(x=>x.name===a.name)) out.push(a); });
  });
  return out;
}
// Drop any area (and through it any site) that no longer belongs to a chosen project.
function pruneAreasToProjects(form){
  if(!form) return;
  const allowed = areasForForm(form).map(a=>a.name);
  setPlaces(form, "area", placeList(form,"area").filter(a=>allowed.includes(a)));
  pruneSitesToAreas(form);
}
function sitesForForm(form){
  const areas = areasForForm(form);
  if(!areas.length) return [];
  const chosen = placeList(form, "area");
  const pool = chosen.length ? areas.filter(a=>chosen.includes(a.name)) : [];
  const out = [];
  pool.forEach(a => (a.sites||[]).filter(s=>s.active!==false)
    .forEach(s => { const n=(s.name||"").trim(); if(n && !out.includes(n)) out.push(n); }));
  return out;
}
// Remove any selected site that no longer belongs to a selected area.
function pruneSitesToAreas(form){
  if(!form) return;
  const allowed = sitesForForm(form);
  const kept = placeList(form, "site").filter(s => allowed.includes(s));
  setPlaces(form, "site", kept);
}
Object.assign(window,{placePicker, sitesForForm, pruneSitesToAreas});

// ═══ PROJECT PICKER WITH ALLOCATION (v268) ═══════════════════════════════
// One project behaves exactly as it always did. Choose a second and a line
// appears for each, asking how much of the entry belongs to it, with a running
// total against the whole so the person can see the gap close as they type.
window.projToggle = function(formName, name){
  const form = window[formName]; if(!form) return;
  const _before = projectList(form);
  const cur = projectList(form);
  const i = cur.indexOf(name);
  if(i >= 0) cur.splice(i,1); else cur.push(name);
  setProjects(form, cur);
  if(form._allocTyped) Object.keys(form._allocTyped).forEach(k => { if(!cur.includes(k)) delete form._allocTyped[k]; });
  // The project decides which codes, areas and sites exist. Dropping one must
  // drop what hung off it, or the entry names a site on a project it no
  // longer belongs to.
  if(formName === "dailyForm"){
    const after = projectList(form);
    // v334: the second project turns the entry into one block per project.
    // The first project's area, site and code(s) move into ITS block, and
    // its code tabs become "project › code" tabs; the new project starts with
    // an empty block, so nothing chosen for one project lands on the other.
    if(_before.length === 1 && after.length > 1){
      const p0 = _before[0];
      if(form.resMode === "code"){
        resStash(form);
        const pr = {};
        Object.keys(form.projRes || {}).forEach(c => { pr[p0 + DLP_SEP + c] = form.projRes[c]; });
        form.projRes = pr;
        form.resProj = form.resProj ? p0 + DLP_SEP + form.resProj : "";
        form.resMode = "proj";
      }
      const codes = dlCodeList(form);
      form.projBlocks = {[p0]:{areas:placeList(form, "area"), sites:placeList(form, "site"), codes,
        codeAlloc:codes.length > 1 ? Object.assign({}, form.codeAlloc || {}) : {},
        codeTyped:codes.length > 1 ? Object.assign({}, form._codeTyped || {}) : {}}};
    }
    // Back to one project: its block becomes the ordinary fields again, and
    // its "project › code" tabs the one-project code tabs.
    else if(_before.length > 1 && after.length === 1){
      const p = after[0], b = (form.projBlocks || {})[p];
      if(b){
        setPlaces(form, "area", b.areas || []); setPlaces(form, "site", b.sites || []);
        const codes = (b.codes || []).slice();
        form.projectCode = codes[0] || "";
        if(codes.length > 1){
          form.codeList = codes; form.codeAlloc = Object.assign({}, b.codeAlloc || {}); form._codeTyped = Object.assign({}, b.codeTyped || {});
          resStash(form);
          const pr = {};
          Object.keys(form.projRes || {}).forEach(k => { if(dlpKeyProject(k) === p && dlpKeyCode(k)) pr[dlpKeyCode(k)] = form.projRes[k]; });
          const was = form.resProj;
          form.projRes = pr; form.resMode = "code";
          form.resProj = (dlpKeyProject(was) === p && pr[dlpKeyCode(was)]) ? dlpKeyCode(was) : codes[0];
          resLoad(form, form.resProj);
        } else { delete form.codeList; delete form.codeAlloc; delete form._codeTyped; }
      } else { form.projectCode = ""; delete form.codeList; delete form.codeAlloc; delete form._codeTyped; }
      delete form.projBlocks;
    }
    if(!after.length){ form.projectCode = ""; delete form.codeList; delete form.codeAlloc; delete form._codeTyped; }
    if(after.length < 2 && typeof pruneAreasToProjects === "function") pruneAreasToProjects(form);
    dlpSync(form);
    resSyncProjects(form);
  }
  if(formName === "otForm" || formName === "trForm") hrCodesSync(form, _before);
  render();
};
window.projAlloc = function(formName, name, v){
  const form = window[formName]; if(!form) return;
  form.projectAlloc = form.projectAlloc || {};
  form.projectAlloc[name] = v;
  form._allocTyped = form._allocTyped || {};
  form._allocTyped[name] = String(v).trim() !== "";
  // When exactly ONE project is still untyped, it takes whatever is left.
  // Type 4 against a 7:20 entry and the other becomes 3:20 on its own \u2014 the
  // person never has to work out that twenty minutes is 0.33 of an hour, and
  // the remainder is stored exactly, so the two always add up.
  const spec = window["_projAllocSpec_" + formName] || {total:0, unit:"hours"};
  const list = projectList(form);
  const untyped = list.filter(p => !form._allocTyped[p]);
  if(untyped.length === 1 && Number(spec.total) > 0){
    let used = 0;
    list.forEach(p => { if(p !== untyped[0]) used += Math.max(0, allocNum(form.projectAlloc[p]) || 0); });
    const rest = Number(spec.total) - used;
    if(rest > 0.0001){
      form.projectAlloc[untyped[0]] = +rest.toFixed(6);
      const i = list.indexOf(untyped[0]);
      const box = document.getElementById("alloc_in_" + formName + "_" + i);
      if(box) box.value = _allocShow(form.projectAlloc[untyped[0]], spec.unit);
    }
  }
  // Refresh the h:mm reading beside every box, and the running total, in
  // place. Rebuilding the form would take the caret out of the box.
  list.forEach((p,i) => {
    const h = document.getElementById("alloc_hint_" + formName + "_" + i);
    if(h) h.textContent = _allocHint(form.projectAlloc[p], spec.unit);
  });
  const el = document.getElementById("alloc_sum_" + formName);
  if(el) el.outerHTML = projAllocSummary(formName);
  // v334: each project's block shows its hours, and a project split between
  // codes re-fills its last untyped code from its new share.
  if(formName === "dailyForm"){ list.forEach(p => _dlpFill(form, p)); dlpRefresh(form); }
}
// v347: the same when the whole changes. The times stand below the project and
// code boxes, so the hours of the first project are often typed before the end
// time is: the last one then stayed empty although the form says that it fills
// itself, and an end time corrected later left the old remainder in it.
function _allocRest(alloc, typed, list, total){
  if(!alloc || !typed || !(total > 0)) return;
  const un = list.filter(p => !typed[p]);
  if(un.length !== 1) return;
  let used = 0;
  list.forEach(p => { if(p !== un[0]) used += Math.max(0, allocNum(alloc[p]) || 0); });
  const rest = total - used;
  if(rest > 0.0001) alloc[un[0]] = +rest.toFixed(6);
}
// How a stored share appears in its box: what the person typed, or a tidy
// two-decimal number when the app filled it in.
function _allocShow(v, unit){
  if(v == null || v === "") return "";
  if(typeof v === "number") return String(+v.toFixed(2));
  return String(v);
}
// The same share spelled the way the Duration box spells it.
function _allocHint(v, unit){
  const n = allocNum(v);
  if(!isFinite(n) || n <= 0) return "";
  return unit === "hours" ? "= " + fmtHM(n) : "= " + (+n.toFixed(2)) + " d";
};
// `total` is the whole the allocations must add up to; `unit` names it.
function projAllocSummary(formName){
  const form = window[formName] || {};
  const spec = window["_projAllocSpec_" + formName] || {total:0, unit:"hours"};
  const err = projectAllocError(form, spec.total, spec.unit);
  let sum = 0; projectList(form).forEach(p => { sum += allocNum((form.projectAlloc||{})[p]) || 0; });
  const ok = !err;
  const show = x => spec.unit === "hours" ? fmtHM(x) : String(+Number(x).toFixed(2));
  return `<div id="alloc_sum_${escapeHtml(formName)}" style="margin-top:6px;padding:7px 10px;border-radius:8px;font-size:12px;font-weight:700;
    background:${ok?"rgba(46,125,50,.10)":"rgba(230,81,0,.10)"};border:1px solid ${ok?"#2E7D32":"#E65100"};color:${ok?"#2E7D32":"#E65100"}">
    ${ok ? `\u2713 Allocated ${escapeHtml(show(sum))} of ${escapeHtml(show(spec.total))} ${escapeHtml(spec.unit)} \u2014 each project is charged only its share`
         : `\u26a0 ${escapeHtml(err)}`}
  </div>`;
}
function projectPicker(formName, options, total, unit, label){
  const form = window[formName] || {};
  const chosen = projectList(form);
  window["_projAllocSpec_" + formName] = {total: Number(total)||0, unit};
  const left = (options||[]).map(o=>String(o||"").trim()).filter(o=>o && !chosen.includes(o));
  if(chosen.length > 1) _allocRest(form.projectAlloc, form._allocTyped, chosen, Number(total)||0);   // v347
  const alloc = form.projectAlloc || {};
  return `<div class="field full" id="projpick_${escapeHtml(formName)}">
    <label>${escapeHtml(label||"Project *")}${chosen.length>1?` <span style="color:var(--s1565C0,#1565C0);font-weight:700">\u00b7 ${chosen.length} projects</span>`:""}</label>
    ${chosen.length?`<div style="display:flex;flex-direction:column;gap:6px;margin-bottom:7px">
      ${chosen.map((c,ci)=>`<div style="display:flex;align-items:center;gap:8px;background:rgba(var(--r1B3A6B,27,58,107),.06);border:1px solid var(--line);border-radius:10px;padding:5px 6px 5px 11px">
        <span style="flex:1;min-width:0;overflow:hidden">
          <span style="display:block;font-weight:700;font-size:13px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${escapeHtml(c)}</span>
          ${chosen.length>1?`<span id="alloc_hint_${escapeHtml(formName)}_${ci}" style="display:block;font-size:11px;color:#2E7D32;font-weight:700">${escapeHtml(_allocHint(alloc[c], unit))}</span>`:""}
        </span>
        ${chosen.length>1?`<input id="alloc_in_${escapeHtml(formName)}_${ci}" class="input" inputmode="decimal" style="width:84px;text-align:center;padding:5px 6px"
            placeholder="${unit==="hours"?"e.g. 4":"days"}" value="${escapeHtml(_allocShow(alloc[c], unit))}"
            oninput="projAlloc(${jsArg(formName)},${jsArg(c)},this.value)">`:""}
        <button type="button" onclick="projToggle(${jsArg(formName)},${jsArg(c)})"
          style="background:#FDECEA;color:#C62828;border:none;border-radius:50%;width:24px;height:24px;line-height:1;padding:0;cursor:pointer;flex:0 0 auto">\u00d7</button>
      </div>`).join("")}
    </div>`:""}
    ${left.length?`<select onchange="if(this.value){projToggle(${jsArg(formName)},this.value);}this.value='';">
      <option value="">${chosen.length?"\u2795 Add another project\u2026":"\u2014 Select \u2014"}</option>
      ${left.map(o=>`<option value="${escapeHtml(o)}">${escapeHtml(o)}</option>`).join("")}
    </select>`:""}
    ${chosen.length>1 && unit==="hours" ? `<div style="font-size:11px;color:var(--muted);margin:-2px 0 4px">
        Type the hours for one project and the last one fills itself. 3.5 or 3:30 both mean three and a half hours.</div>` : ""}
    ${chosen.length>1 ? projAllocSummary(formName)
      : `<div style="font-size:11px;color:var(--muted);margin-top:5px">${chosen.length
          ? "Add another project if this entry covered more than one \u2014 you will then split the " + escapeHtml(unit) + " between them."
          : "Choose the project this work was for."}</div>`}
  </div>`;
}
Object.assign(window,{projectPicker, projAllocSummary, areasForForm, pruneAreasToProjects, _allocShow, _allocHint});

// ═══ PROJECT CODE ON OVERTIME & TRAVEL FORMS (v281) ═════════════════════
// One select per chosen project that has codes. With one project it is the
// record's projectCode, as in the Daily Log; with several (a shared trip, or
// overtime that is saved one piece per project) each project keeps its own,
// so HR knows exactly which contract every hour and every per diem goes to.
// Optional like the Daily Log's: reports show "No code" for any left out.
function _hrCodeList(name){ return projCodeList(name); }
// v354: opts.note is the small text beside the label. opts.optional leaves the star
// out: "Code required" speaks of Overtime, Travel and the Daily Log only.
function hrCodeBlock(formName, opts){
  const f = window[formName]; if(!f) return "";
  const o = opts || {}, must = p => !o.optional && projCodeRequired(p);
  const list = projectList(f);
  const rows = list.map(p => ({p, codes:_hrCodeList(p), cur:recCodeOf(f, p)}))
                   .filter(x => x.codes.length || x.cur);
  if(!rows.length) return "";
  return `<div class="field full hr-code" id="hrcode_${escapeHtml(formName)}">
    <label>\ud83d\udd16 Project Code ${rows.some(x => must(x.p)) ? '<span class="req">*</span>' : ""} <span style="font-size:10px;color:var(--muted)">${escapeHtml(o.note || "(for HR costing)")}</span></label>
    ${rows.map(x => `<div class="hr-code-row">
      ${list.length > 1 ? `<span class="hr-code-p" title="${escapeHtml(x.p)}">${escapeHtml(x.p)}${must(x.p) ? ' <span class="req">*</span>' : ""}</span>` : ""}
      <select onchange="hrCodeSet(${jsArg(formName)},${jsArg(x.p)},this.value)">
        <option value="">\u2014 None \u2014</option>
        ${x.codes.map(c => `<option value="${escapeHtml(c)}" ${x.cur===c?"selected":""}>${escapeHtml(c)}</option>`).join("")}
        ${x.cur && !x.codes.includes(x.cur) ? `<option value="${escapeHtml(x.cur)}" selected>${escapeHtml(x.cur)} (no longer on the project)</option>` : ""}
      </select></div>`).join("")}
  </div>`;
}
window.hrCodeSet = function(formName, p, v){
  const f = window[formName]; if(!f) return;
  const m = Object.assign({}, f.projectCodes || {});
  v = String(v || "").trim();
  if(v) m[p] = v; else delete m[p];
  f.projectCodes = m;
  const list = projectList(f);
  f.projectCode = list.length === 1 ? (m[list[0]] || "") : "";
  render();
};
// Keep the codes in step with the project list: a code stays with the project
// it was chosen for and never outlives it.
function hrCodesSync(f, before){
  if(!f) return;
  const m = Object.assign({}, f.projectCodes || {});
  if((before||[]).length === 1 && f.projectCode && !m[before[0]]) m[before[0]] = f.projectCode;
  const list = projectList(f);
  Object.keys(m).forEach(k => { if(!list.includes(k)) delete m[k]; });
  f.projectCodes = m;
  f.projectCode = list.length === 1 ? (m[list[0]] || "") : "";
}
// What a save writes: one project \u2192 projectCode; several \u2192 projectCodes.
// Always both, so an edit never leaves the other shape behind.
function hrCodesOut(f){
  const list = projectList(f);
  const m = {};
  list.forEach(p => { const c = recCodeOf(f, p); if(c) m[p] = c; });
  return list.length > 1 ? {projectCode:"", projectCodes:m}
                         : {projectCode:(list.length ? (m[list[0]] || "") : ""), projectCodes:{}};
}
Object.assign(window,{hrCodeBlock, hrCodesSync, hrCodesOut, _hrCodeList});

// ═══ ONE RESOLUTION PER PROJECT (v269) ═══════════════════════════════════
// Work on two projects is two pieces of work: a different description, a
// different status, different parts and different photographs. The resolution
// block is NOT duplicated for this — it is one block with a tab per project,
// and switching tabs swaps that project's answers in and out of the same
// fields. Every existing control (parts picker, photo capture, category
// cascade) therefore works unchanged for each project.
const RES_FIELDS = ["workType","taskStatus","taskCategory","taskSubcategory",
                    "resolutionText","resolutionImages","partsUsed"];
const _resClone = v => Array.isArray(v) ? JSON.parse(JSON.stringify(v))
                     : (v && typeof v === "object") ? JSON.parse(JSON.stringify(v)) : v;
function resStash(form){
  if(!form || !form.resProj) return;
  form.projRes = form.projRes || {};
  const o = {}; RES_FIELDS.forEach(k => { o[k] = _resClone(form[k]); });
  form.projRes[form.resProj] = o;
}
function resApply(form, o){
  RES_FIELDS.forEach(k => {
    const v = o ? o[k] : undefined;
    form[k] = (v !== undefined) ? _resClone(v)
            : (k === "resolutionImages" || k === "partsUsed") ? [] : "";
  });
}
function resLoad(form, p){ resApply(form, (form.projRes||{})[p]); form.resProj = p; }
// v332: the tabs are either PROJECTS (an entry on several projects) or the
// project CODES of one project whose hours are split between codes. Work under
// two codes is two pieces of work just as work on two projects is: each code
// gets its own description, status, category, photos and parts.
function resUnits(form){
  if(!form) return {mode:"", list:[]};
  const pl = projectList(form);
  // v334: with several projects a tab is a project, or one code of a project
  // whose hours are split between codes ("project \u203A code").
  if(pl.length > 1) return {mode:"proj", list:dlpUnits(form).map(u => u.key)};
  if(typeof dlCodeSplitOn === "function" && dlCodeSplitOn(form)) return {mode:"code", list:dlCodeList(form)};
  return {mode:"", list:[]};
}
// Keep the per-tab answers in step with the project list and the code list.
// Safe to call at any time: it changes nothing when nothing has changed.
function resSyncProjects(form){
  if(!form) return;
  const u = resUnits(form), list = u.list;
  const was = form.resMode || (form.resProj ? "proj" : "");
  form.projRes = form.projRes || {};
  if(list.length <= 1){
    if(form.resProj){
      resStash(form);
      // the one left keeps its own answers: the last project, or the last code
      const left = was === "code" ? dlCodeList(form)[0] : projectList(form)[0];
      const kept = left ? form.projRes[left] : null;
      if(kept) resApply(form, kept);
    }
    form.projRes = {}; form.resProj = ""; form.resMode = "";
    return;
  }
  // From codes to projects (or back): the answers on screen go to the first
  // tab of the new kind; the old tabs belonged to names that no longer apply.
  if(form.resProj && was !== u.mode){
    form.projRes = {}; form.resProj = list[0]; form.resMode = u.mode;
    resStash(form);
    return;
  }
  // Entering several-tab mode: whatever is already typed belongs to the FIRST
  // project or code, because that is the one the person was writing about.
  if(!form.resProj) form.resProj = list[0];
  form.resMode = u.mode;
  resStash(form);
  if(u.mode === "proj") _dlpResMigrate(form, list);
  Object.keys(form.projRes).forEach(k => { if(!list.includes(k)) delete form.projRes[k]; });
  if(!list.includes(form.resProj)) resLoad(form, list[0]);
}
// v334: a project that is split between codes (or joined back to one code)
// keeps what was already typed: the project's answers go to its first code's
// tab, and the remaining code's answers back to the project's tab.
function _dlpResMigrate(form, list){
  const pr = form.projRes;
  list.forEach(k => {
    if(pr[k]) return;
    const p = dlpKeyProject(k);
    if(dlpKeyCode(k)){
      if(pr[p] && k === list.find(x => dlpKeyProject(x) === p)) pr[k] = pr[p];
    } else {
      const b = dlpBlock(form, p);
      const pref = b.codes[0] ? p + DLP_SEP + b.codes[0] : "";
      const alt = (pref && pr[pref]) ? pref : Object.keys(pr).find(x => dlpKeyProject(x) === p && dlpKeyCode(x));
      if(alt) pr[k] = pr[alt];
    }
  });
  if(form.resProj && !list.includes(form.resProj)){
    const same = list.find(x => dlpKeyProject(x) === dlpKeyProject(form.resProj));
    if(same){ form.resProj = same; resApply(form, pr[same]); }
  }
}
const resSync = resSyncProjects;
window.resTab = function(p){
  if(!window.dailyForm) return;
  resStash(window.dailyForm);
  resLoad(window.dailyForm, p);
  render();
};
// The resolution a project (or code) will actually be saved with.
function resFor(form, p){
  if(p === form.resProj){ const o = {}; RES_FIELDS.forEach(k => { o[k] = _resClone(form[k]); }); return o; }
  return (form.projRes||{})[p] || {};
}
// The time each tab covers, as the save will cut it.
function _resSlices(form){
  const u = resUnits(form);
  if(u.list.length < 2) return [];
  if(u.mode === "code") return projectTimeSlices(form.start, form.end, u.list, form.codeAlloc || {}) || [];
  const units = dlpUnits(form), am = {};
  units.forEach(x => { am[x.key] = x.alloc; });
  return projectTimeSlices(form.start, form.end, units.map(x => x.key), am) || [];
}
function _resTabSub(form, p, slices){
  const sl = (slices || []).find(x => x.project === p);
  const t = sl ? sl.start + "\u2013" + sl.end + " \u00b7 " + fmtHM(sl.hours) : "";
  const d = resUnits(form).mode === "proj" && projDept(dlpKeyProject(p)) ? projDept(dlpKeyProject(p)) : "";
  return [t, d].filter(Boolean).join(" \u00b7 ");
}
function resTabsHTML(form){
  resSyncProjects(form);
  const u = resUnits(form), list = u.list;
  if(list.length < 2) return "";
  const slices = _resSlices(form);
  const isCode = u.mode === "code";
  return `<div class="rs-ptabs">
    <div class="rs-note">${isCode
      ? "Each project code is its own piece of work \u2014 fill in the resolution for each code. One Save stores them all together."
      : (list.some(k => dlpKeyCode(k))
          ? "Each project, and each code of a project split between codes, is its own piece of work \u2014 fill in the resolution for each tab. One Save stores them all."
          : "Each project is its own piece of work \u2014 fill in the resolution for each one.")}</div>
    <div class="rs-ptab-row">
      ${list.map((p, i) => {
        const on = p === form.resProj;
        const r = resFor(form, p);
        const done = String(r.resolutionText||"").trim().length >= 10;
        return `<button type="button" class="rs-ptab${on?" on":""}${done?" done":""}" onclick="resTab(${jsArg(p)})" aria-pressed="${on}">
          <span class="rs-ptab-t">${done?"\u2713 ":""}${isCode?"\u{1F516} ":""}${escapeHtml(isCode ? p : dlpKeyLabel(p))}</span>
          <span class="rs-ptab-s" id="rs_pt_s_${i}">${escapeHtml(_resTabSub(form, p, slices))}</span>
        </button>`;
      }).join("")}
    </div>
  </div>`;
}
// Hours typed against a code move the times on its tab without a repaint.
function resTabsRefreshTimes(form){
  const u = resUnits(form); if(u.list.length < 2) return;
  const slices = _resSlices(form);
  u.list.forEach((p, i) => { const el = document.getElementById("rs_pt_s_" + i); if(el) el.textContent = _resTabSub(form, p, slices); });
}
Object.assign(window,{RES_FIELDS, resStash, resLoad, resSyncProjects, resSync, resUnits, resFor, resTabsHTML, resTabsRefreshTimes});

// ═══ RESOLUTION SECTION (v289) ═══════════════════════════════════════════════════════
// One card in four parts — classification, description, spare parts, photos —
// under a header whose progress pills fill in as each required part is done.
// Each part has its own accent colour; Task Status takes the Board's colour
// for the status picked, so the form and the Board speak the same colours.
// The fields, their handlers' effect on dailyForm and Save's rules are the
// same as before; only the look and the live feedback are new.
function _rsTone(st){ return (st && typeof _bdTone === "function") ? _bdTone(st) : "#5B6C86"; }
// What Save insists on for the person this entry is for (see saveDaily).
function _rsReq(){
  if(isAdmin()) return false;
  try{ return !!getEmpPermissions((window.dailyForm || {}).employee).resolutionRequired; }catch(e){ return true; }
}
function _rsDone(f){
  f = f || {};
  return {cls:!!(f.workType && f.taskStatus && f.taskCategory && f.taskSubcategory),
          desc:String(f.resolutionText || "").trim().length >= 10,
          photos:(f.resolutionImages || []).length > 0};
}
function _rsCountText(n){ return n >= 10 ? `\u2713 ${n} characters` : `${n} characters \u00b7 minimum 10 required`; }
// Live feedback without a repaint: the progress pills, the field ticks.
function rsSync(){
  const d = _rsDone(window.dailyForm);
  document.querySelectorAll(".rs-step[data-rs]").forEach(el => el.classList.toggle("ok", !!d[el.getAttribute("data-rs")]));
}
window.rsPick = function(el, key){
  const f = window.dailyForm; if(!f || !el) return;
  f[key] = el.value;
  if(key === "taskCategory"){ f.taskSubcategory = ""; render(); return; }   // its list of subcategories changes
  const box = el.closest(".rs-f");
  if(box){
    box.classList.toggle("on", !!el.value);
    if(key === "taskStatus") box.style.setProperty("--a", _rsTone(el.value));
  }
  if(key === "taskStatus"){ const h = document.getElementById("rsStHelp"); if(h) h.innerHTML = _rsStatusHelp(el.value); }
  rsSync();
};
window.rsText = function(el){
  const f = window.dailyForm; if(!f || !el) return;
  f.resolutionText = el.value;
  const n = el.value.trim().length;
  const bar = document.getElementById("rsBar"), cnt = document.getElementById("rsCnt");
  if(bar){ bar.style.width = Math.min(100, n * 10) + "%"; bar.parentNode.classList.toggle("ok", n >= 10); }
  if(cnt) cnt.textContent = _rsCountText(n);
  rsSync();
};
// v321: which Task Status to pick, said beside the box. The status of the
// LATEST visit is the job's status everywhere (Board, dashboard, reports).
function _rsStatusHelp(st){
  const s = String(st || "").trim();
  if(!s) return "\u2139\uFE0F Finished the job on this visit \u2192 <b>Closed</b>. Worked on it and will come back \u2192 <b>In Progress</b>. <b>New</b> and <b>Assigned</b> are for a job not started yet.";
  if(isClosedStatus(s)) return `\u2705 <b>${escapeHtml(s)}</b>: the job is finished. It leaves the open list and goes to the done column on the Board.`;
  if(/^\s*(new|open|assign)/i.test(s)) return `\u26A0\uFE0F <b>${escapeHtml(s)}</b> means no work has started yet. If you worked on it on this visit, pick <b>In Progress</b>; if you finished it, pick <b>Closed</b>.`;
  return `\u{1F504} <b>${escapeHtml(s)}</b>: the job stays open on the Board. Link the next visit to it so it keeps one history.`;
}
window._rsStatusHelp = _rsStatusHelp;
function resolutionSectionHTML(){
  if(window.dailyForm) resSyncProjects(window.dailyForm);   // v332: tabs follow the codes too
  const f = window.dailyForm || {};
  const req = _rsReq(), d = _rsDone(f);
  const star = req ? ` <span class="req">*</span>` : "";
  const job0 = _dlCurrentJob();
  const step = (k, lb) => `<span class="rs-step${d[k] ? " ok" : ""}" data-rs="${k}"><i></i>${lb}</span>`;
  const sel = (key, lb, ic, opts, extra) => {
    const v = f[key] || "";
    const tone = key === "taskStatus" ? `style="--a:${_rsTone(v)}"` : "";
    return `<label class="rs-f${v ? " on" : ""}" ${tone}>
      <span class="rs-fl"><span class="rs-fi" aria-hidden="true">${ic}</span><span class="rs-fn">${lb}${star}</span><span class="rs-ck" aria-hidden="true">\u2713</span></span>
      ${opts}${extra || ""}</label>`;
  };
  const cats = getTaskCategories();
  const n = String(f.resolutionText || "").trim().length;
  const imgs = f.resolutionImages || [];
  const full = imgs.length >= 3;

  // the job this visit belongs to — continue an open one instead of starting a new one
  const jobHTML = (()=>{
    const open=(typeof openWorkItemsFor==="function")?openWorkItemsFor(dailyForm).filter(w=>!dailyEditId||!w.entries.some(e=>e.id===dailyEditId)):[];
    // The job this entry continues, read from the same entries the Board
    // reads — so its column here is the Board's column (v278).
    const job=job0;
    if((dailyForm.requestId || dailyForm.taskId) && dailyForm.threadId){
      // Linked to a request or task: the job IS that request's job.
      const _n=job?job.visits:0;
      return `<div class="rs-job">
        <div class="rs-job-t">\u{1F9F5} WORK ITEM \u2014 the ${dailyForm.requestId?"request":"task"}'s job \u00B7 ${_n?`visit #${_n+1}`:"first visit"}</div>
        ${job?`<div class="dl-board-line">${_dlBoardLine(job)}</div>`:""}</div>`;
    }
    if(!open.length && !dailyForm.threadId) return "";
    return `<div class="rs-job">
      <div class="rs-job-t">\u{1F9F5} WORK ITEM ${dailyForm.threadId?`\u2014 continuing`:`\u2014 ${open.length} open here`}</div>
      ${dailyForm.threadId?`<div class="rs-job-row">
          <span class="rs-job-n">${job?`${escapeHtml(job.title)} \u00B7 visit #${job.visits+1} \u00B7 since ${fmtDate(job.firstDate)}`:"An earlier job"}</span>
          <button type="button" class="btn btn-sm btn-secondary" onclick="dailyUnlinkThread()">\u2715 New instead</button>
        </div>
        ${job?`<div class="dl-board-line">${_dlBoardLine(job)}</div>`:""}`
      :`<div class="rs-job-h">Is this a follow-up visit? Link it so the job keeps ONE status history instead of counting twice.</div>
        <div class="rs-job-row">
          ${open.slice(0,4).map(w=>`<button type="button" class="btn btn-sm btn-secondary rs-job-b" onclick="dailyLinkThread(${jsArg(w.key)})">\u21B3 ${escapeHtml(w.title)} <span>\u00B7 ${escapeHtml(w.status)}${w.moved?" (Board)":""} \u00B7 ${w.visits} visit${w.visits>1?"s":""}</span></button>`).join("")}
        </div>`}
    </div>`;
  })();

  return `<div class="field full rs-wrap">
    <section class="rs" aria-label="Resolution">
      <header class="rs-hd">
        <div class="rs-top">
          <span class="rs-hic" aria-hidden="true">\u{1F6E0}\uFE0F</span>
          <div class="rs-ht"><div class="rs-title">Resolution</div><div class="rs-sub">Document the work performed</div></div>
          <span class="rs-req${req ? "" : " opt"}">${req ? "Required" : "Optional"}</span>
        </div>
        <div class="rs-steps">${step("cls", "Classify")}${step("desc", "Describe")}${step("photos", "Photos")}</div>
      </header>
      <div class="rs-body">
        ${resTabsHTML(dailyForm)}
        ${jobHTML}

        <div class="rs-sec k-cls">
          <div class="rs-sl"><span class="rs-ic" aria-hidden="true">\u{1F3F7}\uFE0F</span>Classification</div>
          <div class="rs-grid">
            ${sel("workType", "Work Type", "\u{1F9ED}", `<select onchange="rsPick(this,'workType')">
                <option value="">\u2014 Select \u2014</option>
                ${getWorkTypes().map(w=>`<option value="${escapeHtml(w)}" ${w===(f.workType||"")?"selected":""}>${escapeHtml(w)}</option>`).join("")}
              </select>`)}
            ${sel("taskStatus", "Task Status", "\u{1F4CA}", `<select onchange="rsPick(this,'taskStatus')">
                <option value="">\u2014 Select \u2014</option>
                ${getTaskStatuses().map(st=>`<option value="${escapeHtml(st)}" ${st===(f.taskStatus||"")?"selected":""}>${escapeHtml(st)}</option>`).join("")}
              </select>`, (job0 && !job0.unclassified) ? `<span class="rs-board" style="--b:${_rsTone(job0.status)}">Board: ${escapeHtml(job0.status)}</span>` : "")}
            ${sel("taskCategory", "Category", "\u{1F5C2}\uFE0F", `<select onchange="rsPick(this,'taskCategory')">
                <option value="">\u2014 Select \u2014</option>
                ${Object.keys(cats).map(c=>`<option value="${escapeHtml(c)}" ${c===(f.taskCategory||"")?"selected":""}>${escapeHtml(c)}</option>`).join("")}
              </select>`)}
            ${sel("taskSubcategory", "Subcategory", "\u{1F4C1}", `<select onchange="rsPick(this,'taskSubcategory')" ${!f.taskCategory?"disabled":""}>
                <option value="">${f.taskCategory?"\u2014 Select \u2014":"Pick category first"}</option>
                ${(cats[f.taskCategory]||[]).map(sc=>`<option value="${escapeHtml(sc)}" ${sc===(f.taskSubcategory||"")?"selected":""}>${escapeHtml(sc)}</option>`).join("")}
              </select>`)}
          </div>
          <div class="rs-sthelp" id="rsStHelp">${_rsStatusHelp(f.taskStatus)}</div>
        </div>

        <div class="rs-sec k-desc">
          <div class="rs-sl"><span class="rs-ic" aria-hidden="true">\u{1F4DD}</span><span class="rs-slt">Work / Troubleshooting <span class="rs-nw">Description${req ? ` <span class="req">*</span>` : ""}</span></span></div>
          <textarea class="rs-ta" rows="4" placeholder="Briefly describe what was done, troubleshooting steps, issues resolved..." oninput="rsText(this)">${escapeHtml(f.resolutionText||"")}</textarea>
          <div class="rs-meter"><span class="rs-track${n >= 10 ? " ok" : ""}"><span id="rsBar" style="width:${Math.min(100, n * 10)}%"></span></span>
            <span class="rs-cnt" id="rsCnt">${_rsCountText(n)}</span></div>
        </div>

        ${typeof renderPartsLines==="function"?renderPartsLines():""}

        <div class="rs-sec k-photos">
          <div class="rs-sl"><span class="rs-ic" aria-hidden="true">\u{1F4F7}</span><span>Photos${req ? ` <span class="req">*</span>` : ""}</span>
            <span class="rs-pc${imgs.length ? " ok" : ""}">${imgs.length}/3</span></div>
          <div class="rs-note">1\u20133 images, auto-compressed.</div>
          <label class="rs-drop${full ? " off" : ""}">
            <input type="file" accept="image/*" multiple id="resImageInput" class="rs-file" onchange="handleResolutionImages(this.files)" ${full ? "disabled" : ""}>
            <span class="rs-drop-ic" aria-hidden="true">${full ? "\u2714" : "\u{1F4F8}"}</span>
            <span class="rs-drop-tx"><b>${full ? "Maximum reached" : imgs.length ? "Add another photo" : "Add photos"}</b>
              <small>${full ? "Remove one to add another." : "Camera or gallery \u00B7 up to " + (3 - imgs.length) + " more"}</small></span>
          </label>
          ${photoCardsHTML(imgs, {ref:"dailyForm.resolutionImages", open:i => `phOpenForm(${i})`, del:isAdmin() ? i => `removeResolutionImage(${i})` : null, kb:true})}
        </div>
      </div>
    </section>
  </div>`;
}
Object.assign(window, {resolutionSectionHTML, rsSync});

// ── 2 · trend chip + sparkline ────────────────────────────────────────
function _trendChip(cur,prev){
  if(prev===null||prev===undefined) return "";        // period unbounded — no baseline
  if(!prev){ return cur? `<span class="dsh-trend new">new</span>` : ""; }
  const pct=Math.round(((cur-prev)/prev)*100);
  if(pct===0) return `<span class="dsh-trend flat">— 0%</span>`;
  const up=pct>0;
  return `<span class="dsh-trend ${up?"up":"down"}">${up?"▲":"▼"} ${Math.abs(pct)}%</span>`;
}
function _sparkline(vals,color){
  if(!vals||vals.length<2) return "";
  const mx=Math.max(...vals,0.0001), n=vals.length;
  const pts=vals.map((v,i)=>`${(i/(n-1)*100).toFixed(1)},${(26-(v/mx)*22).toFixed(1)}`).join(" ");
  return `<svg class="dsh-spark" viewBox="0 0 100 28" preserveAspectRatio="none" aria-hidden="true">
    <polyline points="${pts}" fill="none" style="stroke:${color}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>
  </svg>`;
}
// daily totals across the current range — feeds the sparklines
function _dailySeries(rows,field,r){
  const win = r.unbounded ? {from:r.sparkFrom,to:r.sparkTo} : r;
  // Hours are placed on the day they were worked, so a night shift draws on
  // both days of the sparkline. Money and counts stay on the entry's date.
  const map={}; (rows||[]).forEach(x=>{
    const segs = (field==="duration"||field==="hours") ? daySegments(x, field) : [{date:x.date, hours:Number(x[field]||0)}];
    segs.forEach(sg=>{ if(_inRange(sg.date,win)) map[sg.date]=(map[sg.date]||0)+sg.hours; });
  });
  const out=[]; const b=new Date(win.to+"T00:00:00");
  // v342: only the last 60 days are drawn, so only they are walked. A period
  // with no first day ("until …") walked every day since the year 0 and froze
  // the Dashboard for seconds on each repaint.
  const lim=new Date(b); lim.setDate(lim.getDate()-60);
  const a0=new Date(win.from+"T00:00:00"), a=a0>lim?a0:lim;
  for(let d=new Date(a); d<=b; d.setDate(d.getDate()+1)){
    const k=`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
    out.push(map[k]||0);
  }
  return out.length>60?out.slice(-60):out;
}

// ── 1 · extra signals for the attention strip ─────────────────────────
function dashAlerts(){
  const out=[];
  const _ops = (typeof canSeeOpsAlerts==="function") ? canSeeOpsAlerts() : true;
  if(_ops) try{   // critical / high incidents still open
    const crit=(state.incidents||[]).filter(i=>!["Resolved","Closed"].includes(i.status||"Open")
      && ["Critical","High"].includes(i.severity||""));
    if(crit.length) out.push({ic:"🚨",t:`${crit.length} critical incident${crit.length>1?"s":""} open`,m:"High or critical severity",go:"Incidents",c:"#C62828"});
  }catch(e){}
  if(_ops) try{   // work items nobody has touched for a fortnight
    if(typeof buildWorkItems==="function"){
      const cut=new Date(appNow()); cut.setDate(cut.getDate()-14);
      const C=`${cut.getFullYear()}-${String(cut.getMonth()+1).padStart(2,"0")}-${String(cut.getDate()).padStart(2,"0")}`;
      const stale=buildWorkItems(state.daily||[]).filter(w=>!w.closed && !w.unclassified && w.lastDate && w.lastDate<C);
      window._staleWI=stale;
      if(stale.length) out.push({ic:"🧵",t:`${stale.length} work item${stale.length>1?"s":""} stalled`,m:"Open with no visit for 14+ days — tap to review",fn:"dashShowStalled()",c:"#E65100"});
    }
  }catch(e){}
  try{   // did I log my own work today?
    const me=(state.profile&&(state.profile.employeeName||state.profile.name))||"";
    // v285: not on a weekend or holiday — nobody is expected to log a day off.
    if(me && (isEmployee()||isAdmin()) && dayTypeOf(today(), me).type==="work" && !onFullLeave(me, today())){
      const mine=(state.daily||[]).some(r=>r.employee===me && r.date===today());
      if(!mine) out.push({ic:"📝",t:"No work entry logged today",m:"Record today's work before you finish",go:"Daily Log",c:"#2E5FA3"});
    }
  }catch(e){}
  return out;
}

// A full day of leave on this date (a half day or a few hours is still a day to
// log), the rule the evaluations already follow.
function onFullLeave(emp, date){
  return (state.leaves||[]).some(l => l && l.employee===emp && (!l.kind || l.kind==="full") && l.from && l.from<=date && (l.to||l.from)>=date);
}
// ── 4 · today's field picture ─────────────────────────────────────────
function dashFieldToday(){
  const t=today();
  const rows=(state.daily||[]).filter(r=>r.date===t);
  // v287: nobody is "not logged yet" after their last working day
  const roster=(typeof visibleEmployees==="function")?visibleEmployees().filter(e=>e && empOnRoll(e,t)):[];
  const active={};
  rows.forEach(r=>{
    const e=r.employee||"—";
    (active[e]=active[e]||{emp:e,hrs:0,places:new Set(),projects:new Set()});
    active[e].hrs+=Number(r.duration||0);
    const pl=[r.area,r.site].filter(Boolean).join(" › ")||r.location||"";
    if(pl) active[e].places.add(pl);
    if(r.project) active[e].projects.add(r.project);
  });
  const list=Object.values(active).map(a=>({...a,places:[...a.places],projects:[...a.projects]}))
    .sort((a,b)=>b.hrs-a.hrs);
  // v285: on a weekend or holiday nobody is "not logged yet" — the day is off.
  const _dt=dayTypeOf(t), _off=_dt.type!=="work";
  // v286: each person's own rest days count — someone whose day off it is
  // is never "not logged yet", and someone who works today still is.
  const silent=roster.filter(e=>!active[e] && dayTypeOf(t, e).type==="work" && !onFullLeave(e, t));   // v342: nor someone on leave
  if(!list.length && !silent.length) return "";
  return `<div class="card">
    <div class="dsh-head"><span class="dsh-h1">📍 Today in the field</span></div>
    <div class="dsh-h2">${list.length} active${silent.length?` · ${silent.length} not logged yet`:_off?` · ${_dt.type==="holiday"?"\u{1F389} "+escapeHtml(_dt.name):"\u{1F4C5} Weekend"}`:""}</div>
    ${list.length?`<div style="display:grid;gap:7px;margin-top:8px">
      ${list.map(a=>`<button class="dsh-row" onclick="dashOpenEmployee(${jsArg(a.emp)})">
        <span class="dsh-dot" style="background:#2E7D32"></span>
        <span style="flex:1;min-width:0">
          <span style="font-weight:700;font-size:13px;color:var(--text)">${escapeHtml(a.emp)}</span>
          <span style="display:block;font-size:11px;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${escapeHtml(a.places.join(" · ")||a.projects.join(" · ")||"—")}</span>
        </span>
        <span style="font-weight:700;font-size:12px;color:#2E7D32">${fmtHM(a.hrs)}</span>
      </button>`).join("")}
    </div>`:""}
    ${silent.length?`<div style="margin-top:10px;display:flex;gap:5px;flex-wrap:wrap;align-items:center">
      <span style="font-size:10px;font-weight:700;color:var(--muted);text-transform:uppercase;letter-spacing:.4px">Not logged yet</span>
      ${silent.slice(0,10).map(e=>`<span style="font-size:11px;background:#FFF3E0;color:#E65100;padding:3px 9px;border-radius:12px;font-weight:700">${escapeHtml(e)}</span>`).join("")}
      ${silent.length>10?`<span style="font-size:11px;color:var(--muted)">+${silent.length-10}</span>`:""}
    </div>`:""}
  </div>`;
}

// ── 3 · project health matrix (RAG) ───────────────────────────────────
function dashProjectHealth(){
  const r=_dashRange();
  const projects=(state.projects||[]).filter(p=>(p.name||"").trim());
  if(!projects.length) return "";
  const rowsAll=state.daily||[];
  const cards=projects.map(p=>{
    const nm=(p.name||"").trim();
    const mine=projectRows(rowsAll,nm).map(x=>projectPart(x,nm));   // v342: an entry shared between projects counts for its share
    const hrs=hoursInRange(mine, r.from, r.to);
    const totalHrs=mine.reduce((s,x)=>s+Number(x.duration||0),0);
    const est=Number(p.estimatedHours||0);
    const pct=est>0?Math.round(totalHrs/est*100):null;
    const last=mine.reduce((m,x)=>String(x.date||"")>m?String(x.date):m,"");
    const inc=(state.incidents||[]).filter(i=>(i.project||"").trim()===nm&&!["Resolved","Closed"].includes(i.status||"Open")).length;
    const pms=(state.pmSchedules||[]).filter(s=>(s.project||"").trim()===nm&&s.active!==false);
    const od=pms.filter(s=>pmDaysLeft(s)<0).length;
    // This number measures SCHEDULE ADHERENCE \u2014 how many maintenance schedules
    // are not yet past their due date. It was labelled "PM 100%", which reads as
    // "the maintenance is finished" and is a different claim entirely: a
    // schedule can be perfectly on time while its current round has not been
    // started. The label now says what is measured, and round progress is
    // reported separately so the two are never confused again.
    const onTime=pms.length-od;
    const compliance=pms.length?Math.round(onTime/pms.length*100):null;
    // Multi-site rounds in progress: sites visited out of sites required.
    let roundDone=0, roundTotal=0, roundsOpen=0;
    pms.forEach(s=>{
      const units=(typeof _pmUnitsOf==="function")?_pmUnitsOf(s):[];
      if(units.length<2) return;                  // a single-site schedule has no "round"
      const done=(typeof _pmRoundDone==="function")?_pmRoundDone(s):[];
      if(done.length && done.length<units.length){ roundsOpen++; }
      roundDone+=done.length; roundTotal+=units.length;
    });
    // RAG: overdue PM or open incidents or budget overrun or gone quiet
    // v347: a project whose status is Completed or Closed is not "gone quiet" and
    // its budget is history (the bell and Executive already leave it out). With
    // no period set, every finished project stood first, as needing attention.
    let rag="Green";
    const fin = REQ_FINAL_RE.test(p.status||"");
    const quiet = !fin && last && ((new Date(today())-new Date(last))/864e5)>14, over = fin ? null : pct;
    if(inc||od||quiet||(over!==null&&over>100)) rag="Amber";
    if(inc>2||od>1||(over!==null&&over>115)) rag="Red";
    return {nm,hrs,totalHrs,est,pct,last,inc,od,compliance,onTime,pmCount:pms.length,
            roundDone,roundTotal,roundsOpen,rag,active:hrs>0};
  }).filter(x=>x.active||x.inc||x.od)
    .sort((a,b)=>({Red:0,Amber:1,Green:2}[a.rag]-{Red:0,Amber:1,Green:2}[b.rag])||b.hrs-a.hrs);
  if(!cards.length) return "";
  // Attention first, then the busiest — a wall of 17 green rows helps nobody.
  const needs=cards.filter(c=>c.rag!=="Green");
  const shown=(needs.length>=6?needs:cards).slice(0,8);
  const RC={Red:"#C62828",Amber:"#E65100",Green:"#2E7D32"};
  return `<div class="card">
    <div class="dsh-head"><span class="dsh-h1">🏗 Project health</span>${cards.length>6?`<span class="dsh-count">${cards.length}</span>`:""}</div>
    <div class="dsh-h2">${shown.length===cards.length?`${cards.length} active project${cards.length>1?"s":""}`:`showing ${shown.length} of ${cards.length} — those needing attention first`}</div>
    <div style="display:grid;gap:8px;margin-top:8px">
      ${shown.map(c=>`<button class="dsh-proj" style="border-left-color:${RC[c.rag]}" onclick="dashOpenProject(${jsArg(c.nm)})">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
          <span style="font-weight:700;font-size:13px;color:var(--text)">${typeof prjMark==="function"?prjMark(c.nm):""}${escapeHtml(c.nm)}</span>
          <span style="font-size:12px;font-weight:700;color:${RC[c.rag]}">${fmtHM(c.hrs)}</span>
        </div>
        ${c.pct!==null?`<div style="margin-top:6px">
          <div style="display:flex;justify-content:space-between;font-size:10px;color:var(--muted);font-weight:700"><span>BUDGET</span><span>${fmtHM(c.totalHrs)} / ${c.est}h · ${c.pct}%</span></div>
          <div style="height:6px;background:var(--line);border-radius:4px;overflow:hidden;margin-top:3px"><div style="height:100%;width:${Math.min(100,c.pct)}%;background:${c.pct>100?"#C62828":"linear-gradient(90deg,var(--acc,#C9A84C),var(--acc-hi,#E9CC7A))"};border-radius:4px"></div></div>
        </div>`:""}
        <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:7px">
          ${c.compliance!==null?`<span class="dsh-chip" style="background:${c.od?"#FFF3E0":"#E8F5E9"};color:${c.od?"#E65100":"#2E7D32"}" title="Maintenance schedules that are not past their due date \u2014 not a measure of work completed">PM ${c.onTime}/${c.pmCount} on schedule</span>`:""}
          ${c.roundsOpen?`<span class="dsh-chip" style="background:var(--tE3F2FD,#E3F2FD);color:var(--s1565C0,#1565C0)" title="A multi-site round has started but not every site is done">round ${c.roundDone}/${c.roundTotal} sites</span>`:""}
          ${c.od?`<span class="dsh-chip" style="background:${statusBg("overdue")};color:${statusColor("overdue")}">${c.od} overdue</span>`:""}
          ${c.inc?`<span class="dsh-chip" style="background:#FDECEA;color:#C62828">${c.inc} incident${c.inc>1?"s":""}</span>`:""}
          ${c.last?`<span class="dsh-chip" style="background:var(--line);color:var(--muted)">last ${fmtDate(c.last)}</span>`:""}
        </div>
      </button>`).join("")}
    </div>
  </div>`;
}

// ── 5 · repeat-offender devices ───────────────────────────────────────
function dashProblemDevices(){
  const cut=new Date(appNow()); cut.setDate(cut.getDate()-90);
  const C=`${cut.getFullYear()}-${String(cut.getMonth()+1).padStart(2,"0")}-${String(cut.getDate()).padStart(2,"0")}`;
  const tally={};
  (state.incidents||[]).forEach(i=>{
    if(!i.deviceSerial || String(i.date||"")<C) return;
    (tally[i.deviceSerial]=tally[i.deviceSerial]||{sn:i.deviceSerial,n:0,project:i.project||"",last:""});
    tally[i.deviceSerial].n++;
    if(String(i.date)>tally[i.deviceSerial].last) tally[i.deviceSerial].last=String(i.date);
  });
  const top=Object.values(tally).filter(x=>x.n>1).sort((a,b)=>b.n-a.n).slice(0,5);
  if(!top.length) return "";
  return `<div class="card" style="border-left:4px solid #C62828">
    <div class="dsh-head"><span class="dsh-h1">🔁 Repeat offenders</span></div>
    <div class="dsh-h2">Most incidents in the last 90 days</div>
    <div style="display:grid;gap:7px;margin-top:8px">
      ${top.map(d=>{
        const dev=(state.devices||[]).find(x=>x.serialNumber===d.sn);
        return `<button class="dsh-row" onclick="if(_dashNoTab('Incidents'))return;window.incProjFilter=${jsArg(d.project||"")};switchTab('Incidents')">
          <span class="dsh-dot" style="background:#C62828"></span>
          <span style="flex:1;min-width:0">
            <span style="font-weight:700;font-size:13px;color:var(--text)">${escapeHtml(dev?(dev.deviceName||dev.model||d.sn):d.sn)}</span>
            <span style="display:block;font-size:11px;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${escapeHtml([d.project,dev&&dev.site,"last "+fmtDate(d.last)].filter(Boolean).join(" · "))}</span>
          </span>
          <span style="font-weight:700;font-size:13px;color:#C62828">${d.n}×</span>
        </button>`;}).join("")}
    </div>
    <p style="font-size:10px;color:var(--muted);margin:9px 0 0">Repeated failures on the same unit usually cost more than replacing it.</p>
  </div>`;
}

// ── 6 · the technician's own day ──────────────────────────────────────
function dashMyDay(){
  const me=(state.profile&&(state.profile.employeeName||state.profile.name))||"";
  if(!me) return "";
  const t=today();
  const mineToday=(state.daily||[]).filter(r=>r.employee===me&&r.date===t);
  // Today's figure counts only the hours that fell on TODAY. Two kinds of entry
  // can contribute: one starting today (up to midnight) and one that began
  // YESTERDAY and ran past midnight into today \u2014 which is why the source is
  // every entry of this person, not only the ones dated today.
  const mineAll=(state.daily||[]).filter(r=>r.employee===me);
  const hrs=hoursInRange(mineAll, t, t);
  const r=_dashRange();
  const mineRange=rowsInRange((state.daily||[]).filter(x=>x.employee===me), r.from, r.to);
  const rangeHrs=mineRange.reduce((s,x)=>s+Number(x.duration||0),0);   // trimmed at midnight
  let open=0;
  try{ if(typeof buildWorkItems==="function")
    open=buildWorkItems((state.daily||[]).filter(x=>x.employee===me)).filter(w=>!w.closed && !w.unclassified).length; }catch(e){}   // v342: as the Board counts them
  const uid=state.profile&&state.profile.uid;
  const tasks=(state.tasks||[]).filter(x=>x.assignedToUid===uid&&x.status==="pending").length;
  return `<div class="card" style="border-left:4px solid var(--t2E5FA3,#2E5FA3)">
    <div class="card-title">🎯 My day</div>
    <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:9px">
      <button class="dsh-mini" onclick="dashClearJumps();switchTab('Daily Log')"><span class="dsh-mv" style="color:${hrs?"#2E7D32":"#C62828"}">${fmtHM(hrs)}</span><span class="dsh-ml">logged today</span></button>
      <button class="dsh-mini" onclick="dashClearJumps();switchTab('Daily Log')"><span class="dsh-mv" style="color:var(--t2E5FA3,#2E5FA3)">${fmtHM(rangeHrs)}</span><span class="dsh-ml">this period</span></button>
      <button class="dsh-mini" onclick="dashClearJumps();switchTab('Daily Log')"><span class="dsh-mv" style="color:${open?"#E65100":"#2E7D32"}">${open}</span><span class="dsh-ml">open work items</span></button>
      <button class="dsh-mini" onclick="switchTab('My Tasks')"><span class="dsh-mv" style="color:${statusColor(tasks?"pending":"done")}">${tasks}</span><span class="dsh-ml">tasks pending</span></button>
    </div>
  </div>`;
}
Object.assign(window,{dashAlerts,dashFieldToday,dashProjectHealth,dashProblemDevices,dashMyDay,_dashRange,_prevRange,_trendChip,_sparkline,_dailySeries,_inRange});

// Tapping a person opens the Daily Log filtered to them — and lands on the
// entries list, not the blank "add entry" form.
// Open ONE work item: filter the log to exactly the entries that make up that
// job, so tapping a stalled row lands on the job itself, not a generic list.
// v342: does this role have that screen? Rows and figures that open the Daily Log
// say so instead of doing nothing for a role without it (IT).
function _dashTabOK(t){ try{ return getTabs().includes(t); }catch(e){ return true; } }
function _dashNoTab(t){ if(_dashTabOK(t)) return false; toast(`Your role does not have the ${t} screen`); return true; }
// Clear every jump-filter so a plain navigation never lands on a stale view
window.dashClearJumps=function(){
  window._logEmpFilter=""; window._logProjFilter=""; window._logWiIds=null; window._logWiLabel="";
  dailyEntryNo="";                  // v342: the "# Entry" box too, or the next jump finds nothing
};
window.dashOpenWorkItem=function(key){
  const w=(window._staleWI||[]).find(x=>x.key===key);
  if(_dashNoTab("Daily Log")) return;
  if(!w) return switchTab("Daily Log");
  dashClearJumps();
  window._logWiIds   = w.entries.map(e=>e.id).filter(Boolean);
  window._logWiLabel = [w.title,w.scopeLabel].filter(Boolean).join(" · ");
  window._logEmpFilter=""; window._logProjFilter="";
  switchTab("Daily Log");
  setTimeout(()=>{ const el=document.getElementById("dailyListTop");
    if(el) el.scrollIntoView({behavior:"smooth",block:"start"}); },300);
};
window.dashOpenProject=function(name){
  if(_dashNoTab("Daily Log")) return;
  dashClearJumps();
  window._logWiIds=null;
  window._logProjFilter=name;
  window._logEmpFilter="";
  switchTab("Daily Log");
  setTimeout(()=>{ const el=document.getElementById("dailyListTop");
    if(el) el.scrollIntoView({behavior:"smooth",block:"start"}); },300);
};
window.dashOpenEmployee=function(name){
  if(_dashNoTab("Daily Log")) return;
  dashClearJumps();
  window._logEmpFilter=name;
  window._logProjFilter=""; window._logWiIds=null;          // the Daily Log's own jump-filter (has its own banner + Clear)
  switchTab("Daily Log");
  setTimeout(()=>{                    // land on the entries, not the blank add-entry form
    const el=document.getElementById("dailyListTop");
    if(el) el.scrollIntoView({behavior:"smooth",block:"start"});
  },300);
};
// Open the records behind a headline figure. The dashboard's own period stays
// applied, so the list adds up to the number that was tapped.
window.dashDrill = function(kind){
  const tab = (kind === "overtime") ? "Overtime"
            : (kind === "travel" || kind === "perdiem") ? "Travel"
            : "Daily Log";
  if(_dashNoTab(tab)) return;
  // Per diem is recorded ON travel entries, so the Travel tab is where it is
  // read; the flag lets that screen lead with the per-diem column.
  window._trvFocusPerDiem = (kind === "perdiem");
  dashClearJumps();     // v342: a project or person opened earlier stayed on and the list no longer added up to the figure
  switchTab(tab);
  setTimeout(()=>{
    const el = document.getElementById(
      kind === "overtime" ? "otListTop" :
      (kind === "travel" || kind === "perdiem") ? "trListTop" : "dailyListTop");
    if(el) el.scrollIntoView({behavior:"smooth", block:"start"});
  }, 300);
};

// Stalled work items: a triage list you can actually act on
window._showStalled=false;
window.dashShowStalled=function(){
  window._showStalled=!window._showStalled;
  switchTab("Dashboard");
  setTimeout(()=>{ const el=document.getElementById("stalledPanel");
    if(el) el.scrollIntoView({behavior:"smooth",block:"center"}); },260);
};
// Close a whole work item in one action. A job's status is the status of its
// LATEST entry, so closing the job means closing that entry — but hunting for
// it among twenty tickets is exactly the friction that leaves jobs open.
window.closeWorkItem = async function(key){
  const w=(window._staleWI||[]).find(x=>x.key===key);
  if(!w) return;
  let last=w.entries[w.entries.length-1];
  if(!last) return;
  // Prefer one of the statuses this company actually configured
  // v347: in memory the statuses stand by name, so the first finished one was
  // "Cancelled" and every job closed here was recorded as cancelled.
  const configured=getTaskStatuses().filter(s=>isClosedStatus(s) && !/cancel/i.test(s));
  const closer=configured.find(s=>/clos/i.test(s)) || configured[0] || "Closed";
  if(!await uiConfirm(
      `Close this work item?\n\n${w.title}\n${w.scopeLabel||""}\n\nAll ${w.entries.length} entr${w.entries.length===1?"y":"ies"} in this job are covered — its latest entry (#${last.entryNo||"—"}, ${fmtDate(last.date)}) will be set to "${closer}".`,
      {danger:false, okText:"Close job", title:"Close work item"})) return;
  last={...((state.daily||[]).find(r=>r.id===last.id)||last)};
  // v347: a job closed by its visit and reopened on the Board stayed open: the
  // Board's move was made over this very status, and it is the later word.
  const mv=wiMovesOf({...last, taskStatus:closer});
  if(mv.length) last.wiMoves=mv.concat([{to:closer, from:w.status, base:closer, at:appNow().toISOString(),
    by:(state.profile&&(state.profile.name||state.profile.employeeName))||"", byUid:(state.profile&&state.profile.uid)||""}]).slice(-20);
  if(!(await fbSave("daily",{...last, taskStatus:closer}))) return;   // v342: refused — it is still open, fbSave has said why
  saveToast(`Work item closed — ${w.entries.length} entr${w.entries.length===1?"y":"ies"} ✓`);
  render();
};

function dashStalledPanel(){
  if(!window._showStalled) return "";
  const list=(window._staleWI||[]).slice().sort((a,b)=>String(a.lastDate).localeCompare(String(b.lastDate)));   // v347: the longest idle first, as it says below; the 25 shown were the most recent
  const _me=(state.profile&&(state.profile.employeeName||state.profile.name))||"";   // v342: who may close a job is who may move it on the Board
  const t=today();
  const days=d=>Math.round((new Date(t)-new Date(d))/864e5);
  return `<div class="card" id="stalledPanel" style="border-left:4px solid #E65100">
    <div class="dsh-head">
      <span class="dsh-h1">🧵 Stalled work items</span>
      <button class="btn btn-sm btn-secondary" onclick="window._showStalled=false;render()">Hide</button>
    </div>
    <div class="dsh-h2">Open jobs with no visit for 14+ days. Entries group into one job by project · area · site · device · category — closing a job covers every entry inside it. Rows that differ in any of those are separate jobs.</div>
    ${list.length?`<div style="display:grid;grid-template-columns:minmax(0,1fr);gap:7px;margin-top:9px">
      ${list.slice(0,25).map(w=>`<div class="dsh-row" style="cursor:default">
        <span class="dsh-dot" style="background:var(--warn)"></span>
        <span style="flex:1;min-width:0;cursor:pointer" onclick="dashOpenWorkItem(${jsArg(w.key)})">
          <span style="font-weight:700;font-size:var(--f-lg);color:var(--text)">${escapeHtml(w.title)}</span>
          <span style="display:block;font-size:var(--f-sm);color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${escapeHtml(w.scopeLabel||"—")} · ${escapeHtml(w.status)}</span>
          <span style="display:block;font-size:var(--f-2xs);color:var(--muted);margin-top:2px">${w.entries.length} entr${w.entries.length===1?"y":"ies"} · idle ${days(w.lastDate)}d · last ${fmtDate(w.lastDate)}</span>
        </span>
        ${(isHR()||(w.employees||[]).includes(_me))?`<button class="btn btn-sm" style="background:var(--ok);color:#fff;border:none;font-weight:700;white-space:nowrap;flex:0 0 auto" onclick="closeWorkItem(${jsArg(w.key)})">✓ Close job</button>`:""}
      </div>`).join("")}
    </div>${list.length>25?`<div style="font-size:11px;color:var(--muted);margin-top:7px">Showing the 25 longest-idle of ${list.length}.</div>`:""}`
    :`<div class="empty empty2" style="margin-top:8px"><span class="e-ic">✅</span><div class="e-t">Nothing stalled</div><div class="e-m">Every open job has been visited recently</div></div>`}
  </div>`;
}
// ① Filters now lives in Logs as its own tab
function renderFiltersTab(){
  if(isEmployee()) return `<div class="card"><div class="empty">Filters are managed by your administrator.</div></div>`;
  return `<div class="card" style="background:linear-gradient(135deg,var(--t1B3A6B,#1B3A6B) 0%,var(--t2E5FA3,#2E5FA3) 100%);color:#fff;padding:16px">
      <div style="font-family:'DM Serif Display',serif;font-size:18px">🔎 Filters</div>
      <div style="font-size:11px;opacity:.85">Applies across the Dashboard, Logs, Reports and Analytics</div>
    </div>` + renderEmployeeFilterUI("Filters");
}
Object.assign(window,{renderFiltersTab,dashStalledPanel,_dashTabOK,_dashNoTab});

function renderDashboard(){
  const s=summary();
  const tHrs=s.reduce((a,b)=>a+b.total,0);
  const tOT=s.reduce((a,b)=>a+b.ot,0);
  const tTr=s.reduce((a,b)=>a+b.tDays,0);
  const tPD=s.reduce((a,b)=>a+b.pd,0);

  // Export button at the top
  // The period and every filter now live centrally: the header pill (shown on
  // ALL tabs) and Logs → Filters. The dashboard carries figures, not chrome.
  const exportBar = '';

  const dT={};
  state.departments.forEach(d=>{
    dT[d.name] = s.reduce((acc,r)=>acc+(r.byDept[d.name]||0), 0);
  });

  // ── "Your day" command center ──
  const _hr=new Date().getHours();
  const _greet=_hr<12?"Good morning":_hr<17?"Good afternoon":"Good evening";
  const _gIcon=_hr<12?"☀️":_hr<17?"🌤️":"🌙";
  const _fname=((state.profile&&(state.profile.name||state.profile.employeeName))||"").split(" ")[0];
  const _acts=[];
  try{ if(isAdmin()&&typeof pmStatusCounts==="function"){ const pc=pmStatusCounts();
    if(pc.overdue+pc.soon>0) _acts.push({ic:"🛠️",t:`${pc.overdue+pc.soon} maintenance task${pc.overdue+pc.soon>1?"s":""} due`,m:pc.overdue?`${pc.overdue} overdue`:"within 7 days",go:"Maintenance",c:pc.overdue?statusColor("overdue"):"#E65100"}); } }catch(e){}
  try{ if(!isEmployee()&&typeof slaOpenRisk==="function"){ const _sr=slaOpenRisk(); const risk=_sr.breached+_sr.atRisk;
    if(risk>0) _acts.push({ic:"⏱",t:`${risk} request${risk>1?"s need":" needs"} attention`,m:"SLA at risk or breached",go:"Requests",c:"#C62828"}); } }catch(e){}
  try{ const me=state.profile&&state.profile.uid;
    const myT=(state.tasks||[]).filter(t=>t.assignedToUid===me&&t.status==="pending").length;
    if(myT>0) _acts.push({ic:"📋",t:`${myT} task${myT>1?"s":""} awaiting your confirmation`,m:"Assigned to you",go:"My Tasks",c:"#2E5FA3"}); }catch(e){}
  try{ if(isAdmin()){ const init=(typeof reqInitialStatus==="function")?reqInitialStatus():"new";
    const nw=(state.clientRequests||[]).filter(r=>(r.status||init)===init).length;
    if(nw>0) _acts.push({ic:"📨",t:`${nw} new client request${nw>1?"s":""}`,m:"Not yet reviewed",go:"Requests",c:"#6A1B9A"}); } }catch(e){}
  try{ if(typeof dashAlerts==="function") dashAlerts().forEach(a=>_acts.push(a)); }catch(e){}
  try{ if(isAdmin()||isHR()){
    const pv=visibleRows(state.daily||[]).filter(r=>isPendingAppr(r)&&canApprove(r)).length;
    if(pv) _acts.push({ic:"✅",t:`${pv} entr${pv===1?"y":"ies"} awaiting your approval`,
      m:"Review them before they reach payroll reports",go:"Approvals",c:"#2E7D32"});
  } }catch(e){}
  // v284: Data health on the dashboard — the same check, period and people as
  // the HR Report's Data health view, one tap away from it.
  try{ if(isHR() && typeof dataHealthIssues==="function"){
    const _dhx=dataHealthIssues(), _bad=_dhx.filter(x=>x.sev==="bad").length;
    if(_dhx.length) _acts.push({ic:"\u{1FA7A}", t:`${_dhx.length} record${_dhx.length>1?"s":""} to check in Data health`,
      m:_bad?`${_bad} must be fixed before the HR report is final`:"Missing project codes or times",
      fn:"openDataHealth()", c:_bad?"var(--danger)":"var(--warn)"});
  } }catch(e){}
  // v288: evaluations to approve, to finish, to fill in or to sign
  try{ if(typeof evDashActs==="function") evDashActs().forEach(a=>_acts.push(a)); }catch(e){}
  const hero=`<div class="card day-hero">
    <div class="dh-top">
      <div><div class="dh-greet">${_greet}${_fname?`, ${escapeHtml(_fname)}`:""} ${_gIcon}</div>
      <div class="dh-date">${new Date().toLocaleDateString("en-GB",{weekday:"long",day:"numeric",month:"long"})}</div></div>
      <div class="dh-badge ${_acts.length?"warm":"calm"}">${_acts.length?`<span class="cnt" data-v="${_acts.length}" data-fmt="int">0</span> need${_acts.length===1?"s":""} you`:"✅ All clear"}</div>
    </div>
    ${_acts.length?`<div class="dh-acts">${_acts.map(a=>{
      // v342: a notice whose screen this role does not have is said, not offered
      // as a button that did nothing when tapped (critical incidents for HR).
      const can=a.fn||_dashTabOK(a.go);
      return `<${can?"button":"div"} class="dh-act" style="border-left-color:${a.c}${can?"":";cursor:default"}"${can?` onclick="${a.fn?a.fn:`switchTab('${a.go}')`}"`:""}>
      <span class="dh-ic">${a.ic}</span><span class="dh-body"><span class="dh-t">${a.t}</span><span class="dh-m">${a.m}</span></span>${can?`<span class="dh-go">›</span>`:""}</${can?"button":"div"}>`;}).join("")}</div>`
    :`<div class="dh-clear">Nothing is waiting on you right now — enjoy the calm ${_gIcon}</div>`}
  </div>`;

  // ── period-over-period comparison for every headline figure ──
  const _R=_dashRange(), _P=_prevRange();
  // v287: the roster plus everyone with entries, the same people the totals count
  const _emps=(typeof visibleEmployees==="function")?visibleEmployees(namesWithRecords([state.daily,state.overtime,state.travel,state.leaves])).filter(Boolean):[];
  const _empSet=new Set(_emps);
  const _mine=(rows)=>_emps.length?(rows||[]).filter(x=>_empSet.has(x.employee)):(rows||[]);
  // Hours are summed through daySegments so a night shift contributes only the
// part that actually fell inside the period. Every OTHER field keeps the plain
// sum \u2014 a travel day or a per-diem is not divisible by a clock.
const _sum=(rows,f,rg)=>{
  if(!rg) return null;
  const mine = _mine(rows);
  if((f === "duration" || f === "hours") && typeof hoursInRange === "function") return hoursInRange(mine, rg.from, rg.to, f);
  return mine.filter(x=>_inRange(x.date,rg)).reduce((s,x)=>s+Number(x[f]||0),0);
};
  // v342: the period before and the small charts pass the same filters as the
  // figure they stand beside (project, department, approval…). They counted
  // everything, so with a filter on, the trend compared one project with all.
  const _aD=apprFilter(applyReportFilters(state.daily,"date",true)), _aO=applyReportFilters(state.overtime,"date",true), _aT=applyReportFilters(state.travel,"date",true);
  const _pHrs=_sum(_aD,"duration",_P);
  const _pOT =_sum(_aO,"hours",_P)||_sum(_aO,"duration",_P);
  const _pTr =_sum(_aT,"days",_P);
  const _pPD =_sum(_aT,"perDiem",_P);
  // Each headline figure opens the records behind it. A number a manager cannot
  // drill into is a number they must take on trust, and "447 hours" raises the
  // question "whose, and on what" every single time.
  const _kpi=(accent,label,val,fmt,sub,prev,cur,series,go)=>`
    <div class="kpi" style="--accent:${accent};${go?"cursor:pointer":""}"
         ${go?`onclick="dashDrill(${jsArg(go)})" title="Tap to see the entries behind this figure"`:""}>
      <div class="kpi-label">${label}${go?` <span style="opacity:.5;font-weight:400">\u203A</span>`:""}</div>
      <div class="kpi-value"><span class="cnt" data-v="${val}" data-fmt="${fmt}">${fmt==="hm"?"0:00":"0"}</span></div>
      <div class="kpi-sub">${sub} ${_trendChip(cur,prev)}</div>
      ${_sparkline(series,accent)}
    </div>`;
  // v343: every card is a block of its own, put together at the end in the
  // person's own order (dashCompose in 67-home.js). A card put away is not worked out.
  const D={
    place:()=>typeof placeCardHTML==="function"?placeCardHTML():"",
    hero:()=>hero + exportBar,
    myday:()=>isEmployee()&&typeof dashMyDay==="function"?dashMyDay():"",
    kpi:()=>`<div class="kpi-grid">
    ${_kpi(dataColor("hours"),"Total Hours",tHrs,"hm",isEmployee()?"your hours":apprFilter(applyReportFilters(visibleRows(state.daily))).length+" sessions",_pHrs,tHrs,_dailySeries(_mine(_aD),"duration",_R),'daily')}
    ${_kpi(dataColor("ot"),"Overtime",tOT,"hm",applyReportFilters(visibleRows(state.overtime)).length+" entries",_pOT,tOT,_dailySeries(_mine(_aO),"hours",_R),'overtime')}
    ${_kpi(dataColor("travel"),"Travel Days",tTr,"days",applyReportFilters(visibleRows(state.travel)).length+" trips",_pTr,tTr,_dailySeries(_mine(_aT),"days",_R),'travel')}
    ${_kpi(dataColor("perdiem"),"Per Diem",tPD,"money","IQD total",_pPD,tPD,_dailySeries(_mine(_aT),"perDiem",_R),'perdiem')}
  </div>`
  };
  // ── the operational picture, above the historical charts ──
  // v342: an employee given the operational alerts is told "tap to review", and
  // the list the tap opens was never drawn for them.
  let MID=[];
  if(isEmployee() && canSeeOpsAlerts()){ D.stalled=()=>dashStalledPanel(); MID=["stalled"]; }
  if(!isEmployee()){
  // Health sits high on the page on purpose: "can we pay the wages" outranks
  // "how many hours were logged", and a figure nobody scrolls to is a figure
  // nobody acts on.
  // Directly after the greeting, before the operational panels: money is the
  // first question an owner asks and it should not be scrolled to.
  // Every block is built exactly as before; only the sequence is chosen.
  Object.assign(D,{
    // v342: one card. renderHealthCard() showed the same figures a second time
    // above this one, and its tiles did nothing although it said to tap them.
    money  : ()=>(typeof renderHealth==="function"?renderHealth():""),
    stalled: ()=>dashStalledPanel(),
    field  : ()=>dashFieldToday(),
    projects: ()=>dashProjectHealth(),
    devices: ()=>dashProblemDevices()
  });
  // Ordered by the first question each role actually asks on opening the app.
  MID = isAdmin()               ? ["money","stalled","field","projects","devices"]
              : (typeof isHR==="function" && isHR())
                                        ? ["field","stalled","money","projects","devices"]
              : isSupport()             ? ["stalled","field","projects","devices","money"]
              :                           ["field","stalled","projects","devices","money"];
  D.hours=()=>`<div class="card"><div class="card-title">Employee Hours Distribution</div>
      <div class="donut-container">
        ${donutSVG(s.map((r,i)=>({label:r.emp.split(" ")[0],value:r.total,color:EMP_COLORS[i%EMP_COLORS.length]})),tHrs)}
        <div class="donut-legend">
          ${s.map((r,i)=>`<div class="donut-leg-item">
            <span class="donut-leg-swatch" style="background:${EMP_COLORS[i%EMP_COLORS.length]}"></span>
            <span class="donut-leg-name">${escapeHtml(r.emp)}</span>
            <span class="donut-leg-val">${fmtHM(r.total)}</span>
            <span class="donut-leg-pct">${tHrs>0?((r.total/tHrs)*100).toFixed(1):"0.0"}%</span>
          </div>`).join("")}
        </div></div></div>`;
  }

  D.depts=()=>{
  let h=`<div class="card"><div class="card-title">Department Performance</div>`;
  const allDepts = state.departments;
  if(allDepts.length === 0){
    h+=`<div class="empty">No departments configured. ${isHR()?'<br>Go to <strong>Departments</strong> tab to add departments.':''}</div>`;
  } else {
    // v342: hours filed under no department get a block of their own, so the
    // blocks add up to Total Hours. Shown only when there are any.
    const _hOf = (r,dept) => dept._none ? (r.noDept||0) : (r.byDept[dept.name]||0);
    allDepts.concat(s.some(r=>r.noDept>0) ? [{name:"No department", _none:true}] : []).forEach(dept=>{
      const tot = s.reduce((acc,r)=>acc+_hOf(r,dept), 0);
      const mx = Math.max(...s.map(r=>_hOf(r,dept)), 0.01);
      h+=`<div class="dept-block" style="border:1px solid var(--line)">
        <div class="dept-head" style="background:linear-gradient(135deg,${deptColor(dept.name)},${deptColor(dept.name)}DD)"><h3>${escapeHtml(dept.name)}</h3><span class="total">${fmtHM(tot)}</span></div>
        <div class="dept-body">
          ${s.map(r=>{
            const hrs = _hOf(r,dept);
            const pct = tot>0 ? (hrs/tot*100) : 0;
            const bw = hrs/mx*100;
            return `<div class="dept-row">
              <span class="name">${escapeHtml(r.emp)}</span>
              <span class="hrs">${fmtHM(hrs)}</span>
              <span class="pct">${pct.toFixed(1)}%</span>
              <div class="bar-container"><div class="bar-fill" style="width:${bw}%;background:${deptColor(dept.name)}"></div></div></div>`;
          }).join("")}
        </div></div>`;
    });
  }
  return h+`</div>`;
  };

  // "Export Data" card removed — all exports are in Reports / HR Report tabs
  // (employees see them only when granted 📊 View Reports by the admin).

  const _def=["place","hero"].concat(isEmployee()?["myday"]:[], ["kpi"], MID, isEmployee()?[]:["hours"], ["depts"]);
  return (typeof partialDataNotice==="function"?partialDataNotice():"") + (typeof newsCardHTML==="function"?newsCardHTML():"")
    + (typeof dashCompose==="function"?dashCompose(D,_def):_def.map(k=>D[k]()).join(""));
}

// ═══════════════════════════════════════════════════════════════════════
//  DAILY LOG
// ═══════════════════════════════════════════════════════════════════════
// ── Daily Log AUTO-DRAFT: never lose a half-filled entry again ──
// Event-driven (no timers): every input/change while on Daily Log persists
// the form locally; restored automatically after any reload/crash.
const DAILY_DRAFT_KEY='girek-draft-daily-v1';
let _draftTimer=null;
// v332: when photos make a draft too big, drop them from every project's and
// code's tab too, or the slimmer copy is still too big and nothing is kept.
function _dlDraftNoImages(o){
  const {resolutionImages, ...rest} = o || {};
  if(rest.projRes && typeof rest.projRes === "object"){
    const pr = {};
    Object.keys(rest.projRes).forEach(k => { const {resolutionImages:_x, ...r} = rest.projRes[k] || {}; pr[k] = r; });
    rest.projRes = pr;
  }
  return rest;
}
// v342: on a phone two people share, the one who signed in next found the last
// person's half-written entry, overtime, trip and leave on the forms (and an
// overtime saved from it went under the wrong name). Each person starts clean;
// the drafts stay on the phone and are offered to their own writer only.
let _formsUid = "";
function _formsMine(){
  const me = (state.profile && state.profile.uid) || "";
  if(!me || _formsUid === me) return;
  if(_formsUid){
    clearTimeout(_draftTimer); _draftTimer = null;
    dailyForm = null; dailyEditId = null; otForm = null; otEditId = null; trForm = null; trEditId = null; leaveForm = null; leaveEditId = null;
    window._devEdit = null; window._dailyPrefill = null;
    window._dlParked = false; window._dlDraftMine = false; window._fdParked_ot = false; window._fdParked_tr = false;
  }
  _formsUid = me;
}
function saveDailyDraft(){
  try{
    _formsMine();
    if(window._draftSuspend) return;
    if(state.tab!=="Daily Log" || !dailyForm || dailyEditId) return;
    _dlParkDraft();                       // an older draft is set aside before this one is written
    const meta = {_draftAt:Date.now(), _draftUid:(state.profile&&state.profile.uid)||""};
    localStorage.setItem(DAILY_DRAFT_KEY, JSON.stringify({...dailyForm, ...meta}));
    window._dlDraftMine = true;
  }catch(e){
    // Quota (photos too large): keep the text fields at least
    try{ const rest=_dlDraftNoImages(dailyForm); rest._imagesDropped=true;
         rest._draftAt=Date.now(); rest._draftUid=(state.profile&&state.profile.uid)||"";
         localStorage.setItem(DAILY_DRAFT_KEY, JSON.stringify(rest)); window._dlDraftMine = true; }catch(_){}
  }
}
function scheduleDailyDraft(){ clearTimeout(_draftTimer); _draftTimer=setTimeout(saveDailyDraft, 700); }
function loadDailyDraft(){
  try{ const s=localStorage.getItem(DAILY_DRAFT_KEY); return s?JSON.parse(s):null; }catch(e){ return null; }
}
// ── v278: the app opens on an EMPTY form ──
// A draft left from an earlier visit (a half-written entry, or the task carried
// by "Save & Add for Another Employee") used to fill the form by itself the
// next time the app opened. It is now set aside when the app opens, and the
// form offers it — Restore or Discard — instead of filling it in. Within the
// same session nothing changes: the form keeps what is being typed.
const DAILY_DRAFT_PENDING_KEY='girek-draft-daily-pending-v1';
function _dlDraftMeta(d){ if(d){ delete d._draftAt; delete d._draftUid; } return d; }
function _dlPendingDraft(){
  try{
    const s=localStorage.getItem(DAILY_DRAFT_PENDING_KEY); if(!s) return null;
    const d=JSON.parse(s);
    const me=(state.profile&&state.profile.uid)||"";
    if(d && d._draftUid && me && d._draftUid!==me) return null;   // another person's, on a shared device
    return placeFixForm(d);
  }catch(e){ return null; }
}
function _dlDropPending(){ try{ localStorage.removeItem(DAILY_DRAFT_PENDING_KEY); }catch(e){} }
function _dlStorePending(d){
  const s=JSON.stringify(d);
  try{ localStorage.setItem(DAILY_DRAFT_PENDING_KEY, s); return true; }
  catch(e){
    try{ const rest=_dlDraftNoImages(d); rest._imagesDropped=true; localStorage.setItem(DAILY_DRAFT_PENDING_KEY, JSON.stringify(rest)); return true; }
    catch(_){ return false; }
  }
}
// Once per app session: a draft not written in this session is parked.
function _dlParkDraft(){
  if(window._dlParked) return;
  window._dlParked = true;
  try{
    const d=loadDailyDraft();
    if(!d) return;
    if(_dlFormHasContent(d)){
      try{ localStorage.removeItem(DAILY_DRAFT_KEY); }catch(_){}
      if(!_dlStorePending(d)) localStorage.setItem(DAILY_DRAFT_KEY, JSON.stringify(d));   // never lose it
    } else {
      localStorage.removeItem(DAILY_DRAFT_KEY);    // an empty form is not worth offering
    }
  }catch(e){}
}
// Set the form on screen aside (kept, and offered back) — used when another
// screen opens a fresh entry for a job.
const _dlAside = new WeakSet();   // v342: forms already set aside, so they are not kept a second time
function _dlSetAside(f){
  if(!f || !_dlFormHasContent(f)) return false;
  if(!_dlStorePending({...f, _draftAt:Date.now(), _draftUid:(state.profile&&state.profile.uid)||""})) return false;
  _dlAside.add(f);
  clearTimeout(_draftTimer); _draftTimer=null;
  try{ localStorage.removeItem(DAILY_DRAFT_KEY); }catch(e){}
  return true;
}
// Anything worth keeping on the form? The date and (for an employee) their own
// name are filled by the app itself, so they do not count.
function _dlFormHasContent(f){
  if(!f) return false;
  const t = v => String(v||"").trim();
  return projectList(f).length > 0 || placeList(f,"location").length > 0 || placeList(f,"area").length > 0 ||
    placeList(f,"site").length > 0 || !!t(f.start) || !!t(f.end) || !!t(f.resolutionText) ||
    (f.resolutionImages||[]).length > 0 || !!t(f.workType) || !!t(f.taskStatus) || !!t(f.taskCategory) ||
    !!t(f.notes) || !!t(f.projectCode) || !!t(f.deviceSerial) || !!f.requestId || !!f.taskId || !!t(f.threadId) ||
    Object.values(f.projBlocks || {}).some(b => b && Array.isArray(b.codes) && b.codes.length > 0) ||
    (Array.isArray(f.partsUsed) && f.partsUsed.some(l => l && (t(l.name) || t(l.code))));
}
function _dlDraftBanner(){
  if(dailyEditId) return "";
  const d=_dlPendingDraft();
  if(!d) return "";
  const at=d._draftAt ? new Date(d._draftAt) : null;
  const when=(at && !isNaN(at.getTime()))
    ? `${fmtDate(`${at.getFullYear()}-${String(at.getMonth()+1).padStart(2,"0")}-${String(at.getDate()).padStart(2,"0")}`)} ${String(at.getHours()).padStart(2,"0")}:${String(at.getMinutes()).padStart(2,"0")}`
    : (d.date ? fmtDate(d.date) : "");
  const txt=String(d.resolutionText||"").trim();
  const what=[projectList(d).join(", "), placeList(d,"site")[0] || placeList(d,"area")[0], d.employee,
              txt ? (txt.length > 40 ? txt.slice(0,40) + "\u2026" : txt) : ""].filter(Boolean).join(" \u00B7 ");
  return `<div class="dl-draft">
    <div class="dl-draft-t">\u{1F4DD} Unsaved entry${when ? ` \u00B7 <b>${escapeHtml(when)}</b>` : ""}</div>
    ${what ? `<div class="dl-draft-s">${escapeHtml(what)}</div>` : ""}
    <div class="dl-draft-a">
      <button type="button" class="btn btn-sm btn-secondary" onclick="dlDraftRestore()">\u21A9 Restore</button>
      <button type="button" class="btn btn-sm btn-ghost" onclick="dlDraftDiscard()">Discard</button>
    </div>
  </div>`;
}
window.dlDraftRestore = async function(){
  const d=_dlPendingDraft();
  if(!d){ render(); return; }
  if(dailyEditId) return toast("Finish or cancel the entry you are editing first");
  if(dailyForm && _dlFormHasContent(dailyForm) &&
     !(await uiConfirm("Restore the unsaved entry?\n\nIt replaces what is on the form now.", {okText:"Restore", danger:false}))) return;
  const dropped=!!d._imagesDropped; delete d._imagesDropped;
  dailyForm=_dlDraftMeta(d);
  window._devEdit=null;      // v347: device changes typed on the form it replaces are not this entry's
  _dlDropPending();
  window._draftToastShown=true;
  saveDailyDraft();
  render();
  toast(dropped ? "Draft restored (photos need re-attaching) \u2713" : "Draft restored \u2713");
};
window.dlDraftDiscard = async function(){
  const d=_dlPendingDraft();
  const heavy=d && (String(d.resolutionText||"").trim().length >= 10 || (d.resolutionImages||[]).length > 0);
  if(heavy && !(await uiConfirm("Discard the unsaved entry?\n\nIts description and photos are lost.", {okText:"Discard", danger:true}))) return;
  _dlDropPending();
  render();
  toast("Discarded");
};
// Empty the form being written (a new entry only).
window.dlClearForm = async function(){
  const f=dailyForm; if(!f || dailyEditId) return;
  const heavy=String(f.resolutionText||"").trim().length >= 10 || (f.resolutionImages||[]).length > 0;
  if(heavy && !(await uiConfirm("Clear this entry?\n\nIts description and photos are lost.", {okText:"Clear", danger:true}))) return;
  clearDailyDraft();
  dailyForm=null; window._devEdit=null;
  render();
  window.scrollTo({top:0, behavior:'smooth'});
};
// v342: `keep` after an EDIT is saved: the kept draft is the new entry the person
// was writing before they opened the older one, so it must not go with the edit.
function clearDailyDraft(keep){
  clearTimeout(_draftTimer); _draftTimer=null;   // cancel any pending write (race fix)
  window._draftSuspend=true;                     // ignore input/change events fired by the re-render
  setTimeout(()=>{window._draftSuspend=false;},900);
  if(keep) return;
  try{ localStorage.removeItem(DAILY_DRAFT_KEY); }catch(e){}
}
document.addEventListener('input',  ()=>{ if(state.tab==="Daily Log" && !window._draftSuspend) scheduleDailyDraft(); });
document.addEventListener('change', ()=>{ if(state.tab==="Daily Log" && !window._draftSuspend) scheduleDailyDraft(); });
window.addEventListener('beforeunload', saveDailyDraft);

// Link this entry to an existing open work item. If that item is only held
// together by its signature (legacy), we mint a real threadId and stamp it on
// every entry of the item — so the chain survives any later reclassification.
// v321: the tap answers at once. The card switches to "continuing" and says so
// before anything is written; the older entries are stamped afterwards, all
// together, so a slow connection no longer leaves the button looking dead
// while three or four writes run one after another. A write that fails says
// so plainly, and Save stamps what is still missing.
window.dailyLinkThread=async function(key){
  if(!dailyForm) return;
  const open=openWorkItemsFor(dailyForm);
  const w=open.find(x=>x.key===key);
  if(!w){ toast("\u26a0 That work item has changed \u2014 the list is refreshed, tap it again"); render(); return; }
  let tid=w.entries.map(e=>e.threadId).find(Boolean);
  const todo=w.entries.filter(e=>!e.threadId);
  if(!tid) tid="wi_"+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
  dailyForm.threadId=tid;
  if(!dailyForm.taskCategory)    dailyForm.taskCategory=w.taskCategory||"";
  if(!dailyForm.taskSubcategory) dailyForm.taskSubcategory=w.taskSubcategory||"";
  dailyForm._wiStamp=todo.map(e=>e.id).filter(Boolean);
  toast(`\u{1F9F5} Linked \u2014 visit #${w.visits+1} of this work item`);
  render();
  if(todo.length) await _dlStampThread(tid, dailyForm._wiStamp);
};
// Put the thread id on the entries that are still missing it. Returns true
// when every one is done; leaves the rest on the form for the next try.
async function _dlStampThread(tid, ids){
  ids=(ids||[]).filter(Boolean);
  if(!tid || !ids.length) return true;
  const rows=ids.map(id=>(state.daily||[]).find(r=>r.id===id)).filter(r=>r && r.threadId!==tid);
  const res=await Promise.all(rows.map(r=>fbSave("daily",{...r,threadId:tid}).then(h=>!!h,()=>false)));
  const left=rows.filter((r,i)=>!res[i]).map(r=>r.id);
  if(dailyForm && dailyForm.threadId===tid) dailyForm._wiStamp=left;
  if(left.length) toast(`\u26a0 ${left.length} earlier entr${left.length===1?"y":"ies"} of this work item could not be linked yet \u2014 Save tries again`);
  return !left.length;
}
window._dlStampThread=_dlStampThread;
window.dailyUnlinkThread=function(){ dailyForm.threadId=""; dailyForm._wiStamp=[]; toast("Starting a NEW work item"); render(); };

// ═══ DAILY LOG — FASTER, TRUER ENTRY (v277) ═════════════════════════════
// Six things a field engineer does every day, made one tap each:
//   ▶ Now / ■ Now  — the real arrival and leaving time, with the phone's fix;
//   ↺ Same as last — project, place, device and classification of the last entry;
//   📍 Detect site — the registered site the phone is standing in;
//   🔗 For a request or task — fills the place and moves the request / task on;
//   overlapping hours are stopped before they are counted twice;
//   optional blocks fold away on a phone.
function _dlIsCompact(){ return (window.innerWidth || 1024) < 761; }
// Equal start and end (08:00 → 08:00): the form shows no duration, but the
// overnight rule would have saved it as a 24-hour shift. Never saved as is.
// Did this save change what a linked request / task should know? Always yes
// for a new entry; for an edit, only when the status or the link changed.
function _dlLinkChanged(prev, rec){
  if(!prev) return true;
  return String(prev.taskStatus||"") !== String(rec.taskStatus||"") ||
         String(prev.requestId||"") !== String(rec.requestId||"") ||
         String(prev.taskId||"") !== String(rec.taskId||"");
}
// "Request: NVR offline" — what a linked entry was for, in the Daily Log list.
function _dlLinkLabel(r){
  const req = r.requestId ? (state.clientRequests||[]).find(x=>x.id===r.requestId) : null;
  if(req) return "Request: " + (req.title || "client request");
  const t = r.taskId ? (state.tasks||[]).find(x=>x.id===r.taskId) : null;
  if(t) return "Task: " + (t.title || "task");
  return r.requestId ? "Client request" : "Task";
}
// The job this entry continues (its thread), built from the very entries the
// Board reads — the column shown in the form is the Board's column.
function _dlCurrentJob(){
  const f = dailyForm;
  if(!f || !f.threadId) return null;
  const scope = (state.daily||[]).filter(e => e && e.threadId === f.threadId && e.id !== dailyEditId);
  if(!scope.length) return null;
  return buildWorkItems(scope).find(w => w.key === f.threadId) || null;
}
function _dlBoardLine(w){
  if(!w) return "";
  if(w.unclassified) return "\u{1F5C2}\uFE0F Not on the Board yet \u2014 its visits carry no Task Status. The status you pick below puts it there.";
  return `\u{1F5C2}\uFE0F On the Board now: <b>${escapeHtml(w.status)}</b>${w.moved ? " (moved there on the Board)" : ""} \u2014 the Task Status of this visit becomes its new column.`;
}
function _dlSameTime(f){
  const a = _hm2min(f && f.start), b = _hm2min(f && f.end);
  return a != null && b != null && a === b;
}
function _dlHM(d){ return String(d.getHours()).padStart(2,"0") + ":" + String(d.getMinutes()).padStart(2,"0"); }

// One-tap arrival / leaving stamp. The time is set at once; the GPS fix
// follows in the background and is kept only if nothing changed meanwhile.
window.dlStampNow = async function(which){
  const f = dailyForm; if(!f) return;
  const d = appNow(), iso = d.toISOString(), hm = _dlHM(d);
  const stampKey = which === "start" ? "arrivedAt" : "finishedAt";
  const gpsKey   = which === "start" ? "arrivalGps" : "finishGps";
  if(which === "start"){
    f.start = hm;
    if(f.dateAuto !== false) f.date = today();       // a visit is logged on the day it starts
  } else {
    f.end = hm;
    if(_dlSameTime(f)) toast("\u26A0 That is the same minute as the start \u2014 adjust the start or end before saving");
  }
  f[stampKey] = iso; delete f[gpsKey];
  window._dlLocating = window._dlLocating || {};
  window._dlLocating[which] = true;
  saveDailyDraft(); render();
  let g = null;
  try{ g = await captureGPS(); }catch(e){ g = {denied:true, reason:"Location unavailable"}; }
  window._dlLocating[which] = false;
  if(dailyForm !== f || f[stampKey] !== iso){ render(); return; }   // saved, discarded or re-stamped
  f[gpsKey] = g.denied ? {denied: g.reason || "Location unavailable"}
                       : {lat:g.lat, lng:g.lng, acc:g.accuracy||0};
  saveDailyDraft(); render();
};
function _dlStampLine(which){
  const f = dailyForm || {};
  const at = which === "start" ? f.arrivedAt : f.finishedAt;
  if(!at) return "";
  const d = new Date(at); if(isNaN(d.getTime())) return "";
  const g = which === "start" ? f.arrivalGps : f.finishGps;
  const loc = (window._dlLocating && window._dlLocating[which]) ? "\u{1F4E1} locating…"
            : !g ? "" : g.denied ? "no GPS fix" : `\u{1F4CD} ±${Math.round(g.acc||0)} m`;
  return `<div class="dl-stamp">${which === "start" ? "Arrived" : "Left"} ${escapeHtml(_dlHM(d))}${loc ? " · " + loc : ""}</div>`;
}

// The person's most recent entry — what "Same as last" copies from.
let _dlLastMemo = null;
function _dlLastEntryOf(emp){
  emp = String(emp || "").trim();
  if(!emp) return null;
  const src = state.daily || [];
  if(_dlLastMemo && _dlLastMemo.src === src && _dlLastMemo.emp === emp) return _dlLastMemo.r;
  let best = null, bk = "";
  for(const r of src){
    if(!r || (r.employee || "") !== emp) continue;
    const k = `${r.date||""}|${String(r.start||"").padStart(5,"0")}|${String(r.entryNo||0).padStart(7,"0")}`;
    if(k > bk){ bk = k; best = r; }
  }
  _dlLastMemo = {src, emp, r:best};
  return best;
}
window.dlRepeatLast = function(){
  const f = dailyForm; if(!f) return;
  const last = _dlLastEntryOf(f.employee);
  if(!last) return toast("No earlier entry for " + (f.employee || "this person"));
  const known = new Set((state.projects||[]).map(p=>(p.name||"").trim()));
  const plist = projectList(last).filter(p => known.has(p));
  if(plist.length){
    setProjects(f, plist);
    delete f.projBlocks; delete f.codeList; delete f.codeAlloc; delete f._codeTyped;   // v334: built again below
    if(typeof resSyncProjects === "function") resSyncProjects(f);
  }
  f.projectCode = plist.length === 1 ? (last.projectCode || "") : "";
  f.pmFinal = false;
  setPlaces(f, "location", placeList(last, "location"));
  setPlaces(f, "area", placeList(last, "area"));
  setPlaces(f, "site", placeList(last, "site"));
  if(projectList(f).length > 1){ dlpSync(f); if(typeof resSyncProjects === "function") resSyncProjects(f); }
  else if(typeof pruneAreasToProjects === "function") pruneAreasToProjects(f);
  _dlSetDevice(f, last.deviceSerial);
  f.workType = last.workType || "";
  f.taskCategory = last.taskCategory || "";
  f.taskSubcategory = last.taskSubcategory || "";
  saveDailyDraft(); render();
  saveToast(`↺ Copied from ${last.entryNo ? formatEntryNo(last.entryNo) : fmtDate(last.date)} — now the times, description and photos`);
};

// Sites with coordinates, across every project: what "Detect site" searches.
let _dlFenceMemo = null;
function _dlFences(){
  const src = state.projects || [];
  if(_dlFenceMemo && _dlFenceMemo.src === src) return _dlFenceMemo.out;
  const out = [];
  src.forEach(p => {
    const pn = (p.name || "").trim(); if(!pn) return;
    (typeof getProjectAreas === "function" ? getProjectAreas(p) : (p.areas||[])).filter(a => a && a.active !== false).forEach(a => {
      (a.sites || []).filter(x => x && x.active !== false).forEach(x => {
        if(x.lat == null || x.lng == null || x.lat === "" || x.lng === "") return;
        const lat = Number(x.lat), lng = Number(x.lng);
        if(!isFinite(lat) || !isFinite(lng)) return;
        out.push({project:pn, area:a.name, site:(x.name||"").trim(), lat, lng,
                  radius:Number(x.radius) || (typeof GEO_DEFAULT_RADIUS === "number" ? GEO_DEFAULT_RADIUS : 150)});
      });
    });
  });
  _dlFenceMemo = {src, out};
  return out;
}
// Set the device only when the form can show it: a device of this project at
// the chosen site, for someone allowed to track devices. A reference nobody can
// see or clear would ride along silently into the entry and the device record.
function _dlSetDevice(f, serial){
  serial = String(serial || "").trim();
  const dp = _dlDevPlace(f, serial), site = dp.site;
  const perms = getEmpPermissions(f.employee || (state.profile && state.profile.employeeName) || "");
  const ok = !!serial && !!site && (isAdmin() || perms.deviceTracking) &&
    (state.devices||[]).some(d => (d.project||"") === dp.project && (d.site||"") === site && d.serialNumber === serial);
  f.deviceSerial = ok ? serial : "";
  if(ok && typeof window._loadDeviceEdit === "function") window._loadDeviceEdit(serial);
  else window._devEdit = null;
  return ok;
}
function _dlDist(m){ return m >= 1000 ? (m/1000).toFixed(1) + " km" : Math.round(m) + " m"; }
window.dlDetectSite = async function(){
  const f = dailyForm; if(!f) return;
  const fences = _dlFences();
  if(!fences.length) return toast("No site has coordinates yet — add them under Projects → Sites");
  toast("\u{1F4E1} Finding your location…");
  const g = await captureGPS();
  if(g.denied) return toast("⚠ " + (g.reason || "Location unavailable"));
  if(dailyForm !== f) return;
  let best = null;
  fences.forEach(x => {
    const m = geoDistanceM(g.lat, g.lng, x.lat, x.lng);
    // inside a fence beats outside; among those, the nearer edge wins
    const score = m <= x.radius ? m / Math.max(1, x.radius) : 1 + m;
    if(!best || score < best.score) best = {...x, m, score};
  });
  if(!best) return;
  if(best.m > best.radius) return toast(`\u{1F4CD} No registered site here — nearest is ${best.site} (${_dlDist(best.m)} away)`);
  if(dlpMulti(f)){
    if(!_dlPlaceInBlock(f, best.project, best.area, best.site)) return toast(`\u{1F4CD} You are at ${best.project} › ${best.site} — add that project to this entry first`);
  } else {
    _dlSetSingleProject(f, best.project);
    setPlaces(f, "area", [best.area]);
    setPlaces(f, "site", [best.site]);
  }
  saveDailyDraft(); render();
  saveToast(`\u{1F4CD} ${best.project} › ${best.area} › ${best.site} (${best.m} m)`);
};
// v347: the place of ONE project of an entry on several. "Detect site", a scanned
// device and a linked request made their project the only one, and the other
// projects went with their hours, texts, photos and parts, without a word.
// False when that project is not on the entry.
function _dlPlaceInBlock(f, project, area, site){
  dlpSync(f);
  const b = f.projBlocks && f.projBlocks[project];
  if(!b) return false;
  if(area){ b.areas = [area]; b.sites = site ? [site] : []; }
  dlpSync(f);
  return true;
}
// One project, chosen programmatically, with what hung off the old choice
// dropped — the same cleanup the project picker does by hand.
function _dlSetSingleProject(f, name){
  const cur = projectList(f);
  if(cur.length === 1 && cur[0] === name) return false;
  setProjects(f, [name]);
  f.projectCode = ""; f.pmFinal = false;
  delete f.projBlocks; delete f.codeList; delete f.codeAlloc; delete f._codeTyped;   // v334
  if(typeof pruneAreasToProjects === "function") pruneAreasToProjects(f);
  if(typeof resSyncProjects === "function") resSyncProjects(f);
  f.deviceSerial = ""; window._devEdit = null;
  return true;
}
function _dlToolsBlock(){
  const f = dailyForm;
  if(dailyEditId || !f) return "";
  const last = _dlLastEntryOf(f.employee);
  const fences = _dlFences().length > 0;
  if(!last && !fences) return "";
  const lastLb = last ? [projectList(last)[0], placeList(last,"site")[0]].filter(Boolean).join(" › ") : "";
  return `<div class="dl-tools">
    ${last ? `<button type="button" class="dl-tool" onclick="dlRepeatLast()" title="Copy project, place, device and classification from the last entry">↺ Same as last${lastLb ? `<span>${escapeHtml(lastLb)}</span>` : ""}</button>` : ""}
    ${fences ? `<button type="button" class="dl-tool" onclick="dlDetectSite()" title="Use this phone's location to choose the site">\u{1F4CD} Detect site</button>` : ""}
  </div>`;
}

// ── Link a visit to a request or a task ──
function dlLinkOptions(f){
  // Tasks belong to the person on the entry; open requests are offered to a
  // manager whoever the entry is for.
  const emp = String((f && f.employee) || "").trim();
  const me = state.profile || {};
  const uids = new Set(emp ? ((typeof _empDirectory === "function") ? _empDirectory() : []).filter(e => e.name === emp).map(e => e.uid) : []);
  if(emp && emp === (me.employeeName || "") && me.uid) uids.add(me.uid);
  const byNew = (a,b) => String(b.createdAt||"").localeCompare(String(a.createdAt||""));
  const tasks = !emp ? [] : (state.tasks||[]).filter(t => (uids.has(t.assignedToUid) || (t.assignedTo||"") === emp) && taskStatusOf(t) !== "done").sort(byNew);
  let reqs = [];
  if(isHR()){
    const plist = projectList(f);
    const here = r => plist.includes(String(r.project||"").trim()) ? 1 : 0;
    reqs = (state.clientRequests||[]).filter(r => !REQ_FINAL_RE.test(String(r.status||"")))
      .sort((a,b) => (here(b) - here(a)) || byNew(a,b)).slice(0, 40);
  }
  return {tasks, reqs};
}
function _dlThreadFor(field, id){
  let best = null, bk = "";
  for(const e of (state.daily||[])){
    if(!e || e[field] !== id || !e.threadId) continue;
    const k = `${e.date||""}|${String(e.start||"").padStart(5,"0")}`;
    if(k >= bk){ bk = k; best = e.threadId; }
  }
  return best;
}
function _dlLinkRequest(f, reqId){
  const r = (state.clientRequests||[]).find(x => x.id === reqId);
  if(!r) return false;
  f.requestId = r.id;
  const pn = String(r.project || "").trim();
  if(dlpMulti(f)){                                 // v347: the other projects of the entry stay
    if(_dlPlaceInBlock(f, pn, r.area, r.site)){
      const b = f.projBlocks[pn];
      if(r.projectCode && !b.codes.length && projCodeList(pn).includes(r.projectCode)) b.codes = [r.projectCode];
      if(r.deviceSerial && !f.deviceSerial && !/^id:/.test(r.deviceSerial)) _dlSetDevice(f, r.deviceSerial);
    }
  }
  else if(pn && (state.projects||[]).some(p => (p.name||"").trim() === pn)) _dlSetSingleProject(f, pn);
  if(pn && projectList(f).length === 1 && projectList(f)[0] === pn){
    const proj = (state.projects||[]).find(p => (p.name||"").trim() === pn);
    if(r.projectCode && proj && Array.isArray(proj.codes) && proj.codes.includes(r.projectCode)) f.projectCode = r.projectCode;
    if(r.area) setPlaces(f, "area", [r.area]);
    if(r.site) setPlaces(f, "site", [r.site]);
    if(r.deviceSerial && !/^id:/.test(r.deviceSerial)) _dlSetDevice(f, r.deviceSerial);
  }
  f.threadId = _dlThreadFor("requestId", r.id) || f.threadId || ("rq_" + r.id);
  return true;
}
function dlLinkApply(f, kind, id){
  if(!f || !id) return false;
  if(kind === "t"){
    const t = (state.tasks||[]).find(x => x.id === id);
    if(!t) return false;
    f.taskId = t.id;
    if(t.requestId && (state.clientRequests||[]).some(r => r.id === t.requestId)) return _dlLinkRequest(f, t.requestId);
    delete f.requestId;
    f.threadId = _dlThreadFor("taskId", t.id) || f.threadId || ("tk_" + t.id);
    return true;
  }
  if(kind === "r"){
    if(!_dlLinkRequest(f, id)) return false;
    const emp = String(f.employee || "").trim();
    const t = (state.tasks||[]).find(x => x.requestId === id && taskStatusOf(x) !== "done" && (x.assignedTo||"") === emp);
    if(t) f.taskId = t.id; else delete f.taskId;
    return true;
  }
  return false;
}
// Unlinking also drops the work-item thread the link brought with it.
function _dlClearLink(f){
  if(!f) return;
  const tid = f.threadId || "";
  const derived = /^(rq|tk)_/.test(tid) || (!!tid && (state.daily||[]).some(e => e && e.threadId === tid &&
                  ((f.requestId && e.requestId === f.requestId) || (f.taskId && e.taskId === f.taskId))));
  if(derived) f.threadId = "";
  delete f.requestId; delete f.taskId;
}
window.dlLinkPick = function(v){
  const f = dailyForm; if(!f) return;
  _dlClearLink(f);
  if(v && !dlLinkApply(f, v.slice(0,1), v.slice(2))) toast("That item no longer exists");
  saveDailyDraft(); render();
};
window.dlUnlink = function(){ _dlClearLink(dailyForm); saveDailyDraft(); render(); };
function _dlLinkBlock(){
  const f = dailyForm;
  if(!f) return "";
  if(f.requestId || f.taskId){
    const req = f.requestId ? (state.clientRequests||[]).find(r => r.id === f.requestId) : null;
    const tsk = f.taskId ? (state.tasks||[]).find(t => t.id === f.taskId) : null;
    const rows = [];
    if(req) rows.push(`<div class="dl-link-l">\u{1F4E8} <b>${escapeHtml(req.title||"Request")}</b> <span class="dl-link-m">${escapeHtml([req.clientName, req.project].filter(Boolean).join(" · "))}</span> ${reqStatusBadge(req.status)} ${slaChip(req)}</div>`);
    else if(f.requestId) rows.push(`<div class="dl-link-l">\u{1F4E8} <b>A request that no longer exists</b></div>`);
    if(tsk) rows.push(`<div class="dl-link-l">\u{1F4CB} <b>${escapeHtml(tsk.title||"Task")}</b> ${taskStatusChip(tsk)}</div>`);
    else if(f.taskId) rows.push(`<div class="dl-link-l">\u{1F4CB} <b>A task that no longer exists</b></div>`);
    const what = [req && "the request", tsk && "the task"].filter(Boolean).join(" and ");
    return `<div class="field full"><div class="dl-link on">
      <div class="dl-link-h"><span>\u{1F517} THIS VISIT IS FOR</span><button type="button" class="dl-link-x" onclick="dlUnlink()">✕ Unlink</button></div>
      ${rows.join("")}
      ${what ? `<div class="dl-link-n">Saving moves ${what} on — in progress now, done when this visit closes the job.</div>` : ""}
    </div></div>`;
  }
  const {tasks, reqs} = dlLinkOptions(f);
  if(!tasks.length && !reqs.length) return "";
  const who = f.employee ? escapeHtml(f.employee) : "this person";
  return `<div class="field full"><label>\u{1F517} For a request or task <span style="font-size:10px;color:var(--muted)">(optional — fills the place, moves it on when saved)</span></label>
    <select onchange="dlLinkPick(this.value)">
      <option value="">— Not linked —</option>
      ${tasks.length ? `<optgroup label="Tasks for ${who}">${tasks.map(t => `<option value="t:${escapeHtml(t.id)}">\u{1F4CB} ${escapeHtml(t.title||"Task")}${t.clientName ? " · " + escapeHtml(t.clientName) : ""} — ${escapeHtml(taskFlowOf(t).lb)}</option>`).join("")}</optgroup>` : ""}
      ${reqs.length ? `<optgroup label="Open client requests">${reqs.map(r => `<option value="r:${escapeHtml(r.id)}">\u{1F4E8} ${escapeHtml(r.title||"Request")}${r.clientName ? " · " + escapeHtml(r.clientName) : ""}${r.project ? " · " + escapeHtml(r.project) : ""}</option>`).join("")}</optgroup>` : ""}
    </select></div>`;
}

// ── Prefill from the Board or a task card ──
function _dlApplyPrefill(f, pre){
  if(!f || !pre) return;
  // A visit for a task is the assignee's visit unless someone else is named.
  if(pre.taskId && !pre.employee){
    const t = (state.tasks||[]).find(x => x.id === pre.taskId);
    if(t && t.assignedTo) pre = {...pre, employee:t.assignedTo};
  }
  if(pre.employee && !isEmployee()) f.employee = pre.employee;
  if(pre.place){                                   // v341: from the Dashboard's "You are at" card
    const L = pre.place;
    if(L.project && (state.projects||[]).some(p => (p.name||"").trim() === L.project)) _dlSetSingleProject(f, L.project);
    if(L.area) setPlaces(f, "area", [L.area]);
    if(L.site) setPlaces(f, "site", [L.site]);
    if(typeof pruneAreasToProjects === "function") pruneAreasToProjects(f);
    if(pre.work){                                  // v355: the day's work marked on a drawing
      f.resolutionText = String(pre.work.text || ""); f.resolutionImages = (pre.work.images || []).slice(0, 3);
      if(/^\d{4}-\d\d-\d\d$/.test(pre.work.date || "") && pre.work.date !== f.date){ f.date = pre.work.date; f.dateAuto = false; }
    }
    return;
  }
  if(pre.taskId && dlLinkApply(f, "t", pre.taskId)) return;
  if(pre.requestId && dlLinkApply(f, "r", pre.requestId)) return;
  // v325: from a device's page or its QR label — its project, area, site and serial.
  const dev = pre.deviceId ? (state.devices||[]).find(d => String(d.id) === String(pre.deviceId)) : null;
  if(dev){
    const pn = String(dev.project||"").trim();
    if(pn && (state.projects||[]).some(p => (p.name||"").trim() === pn)) _dlSetSingleProject(f, pn);
    if(dev.area) setPlaces(f, "area", [dev.area]);
    if(dev.site) setPlaces(f, "site", [dev.site]);
    if(typeof pruneAreasToProjects === "function") pruneAreasToProjects(f);
    _dlSetDevice(f, dev.serialNumber || "");
    return;
  }
  const src = pre.entryId ? (state.daily||[]).find(e => e.id === pre.entryId) : null;
  if(src){
    const pn = projectList(src)[0];
    if(pn && (state.projects||[]).some(p => (p.name||"").trim() === pn)) _dlSetSingleProject(f, pn);
    setPlaces(f, "location", placeList(src, "location"));
    setPlaces(f, "area", placeList(src, "area"));
    setPlaces(f, "site", placeList(src, "site"));
    if(typeof pruneAreasToProjects === "function") pruneAreasToProjects(f);
    _dlSetDevice(f, src.deviceSerial);
    f.taskCategory = src.taskCategory || ""; f.taskSubcategory = src.taskSubcategory || "";
    f.workType = src.workType || "";
    if(pre.threadId) f.threadId = pre.threadId;
  }
}
// v325: pick the device by scanning its QR label (or its own barcode). A
// device at another site of the same entry's project moves the entry there.
window.dlScanDevice = function(){
  const f0 = dailyForm;
  openScanner(code => {
    const f = dailyForm; if(!f || f !== f0) return;
    const k = String(code||"").trim().toLowerCase();
    const d = (state.devices||[]).find(x =>
      String(x.serialNumber||"").trim().toLowerCase() === k || String(x.deviceCode||"").trim().toLowerCase() === k);
    if(!d) return;
    const pn = String(d.project||"").trim();
    if(dlpMulti(f)){                               // v347: see _dlPlaceInBlock
      if(!_dlPlaceInBlock(f, pn, d.area, d.site)) return void setTimeout(()=>toast(`⚠ This device belongs to ${pn||"no project"} — add that project to this entry first`), 300);
    } else {
      if(pn && (state.projects||[]).some(p => (p.name||"").trim() === pn)) _dlSetSingleProject(f, pn);
      if(d.area) setPlaces(f, "area", [d.area]);
      if(d.site) setPlaces(f, "site", [d.site]);
      if(typeof pruneAreasToProjects === "function") pruneAreasToProjects(f);
    }
    if(!_dlSetDevice(f, d.serialNumber)) setTimeout(()=>toast("⚠ This device cannot be linked here (check the project, site or your device permission)"), 300);
    saveDailyDraft(); render();
  });
};
// Open the Daily Log on a fresh entry prefilled for this job / request / task.
// Never throws away an entry someone was writing without asking.
window.dailyStartFrom = async function(pre){
  _dlParkDraft();
  if(dailyEditId){
    if(!(await uiConfirm("Leave the entry you are editing?\n\nIts changes have not been saved.", {okText:"Leave it", danger:false}))) return;
    dailyEditId = null; dailyForm = null;
  }
  // The entry being written is set aside, not lost: the form offers it back.
  if(dailyForm && _dlSetAside(dailyForm)) setTimeout(()=>toast("\u{1F4DD} Your unsaved entry is kept \u2014 Restore it from the top of the form"), 900);
  dailyForm = null;
  clearDailyDraft();
  window._draftToastShown = true;
  window._dailyPrefill = pre || null;
  if(typeof window.dashClearJumps === "function") window.dashClearJumps();
  switchTab("Daily Log");
  window.scrollTo(0,0);
};

// ── Overlapping hours ──
function _dlSpan(r, baseDate){
  const s = _hm2min(r && r.start), e0 = _hm2min(r && r.end);
  if(s == null || e0 == null || !r.date) return null;
  const e = e0 > s ? e0 : e0 + 1440;
  const m1 = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(baseDate||"")), m2 = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(r.date||""));
  if(!m1 || !m2) return null;
  const off = Math.round((Date.UTC(+m2[1],+m2[2]-1,+m2[3]) - Date.UTC(+m1[1],+m1[2]-1,+m1[3])) / 864e5) * 1440;
  return [off + s, off + e];
}
// Entries of the same person whose clock time crosses this one's. Touching
// ends (08:00–12:00 then 12:00–16:00) are not an overlap.
function dailyOverlaps(f, editId){
  const emp = String((f && f.employee) || "").trim();
  if(!emp || !f.date) return [];
  const mine = _dlSpan(f, f.date);
  if(!mine) return [];
  const near = new Set([_dateAdd(f.date,-1), f.date, _dateAdd(f.date,1)]);
  const out = [];
  for(const r of (state.daily||[])){
    if(!r || (editId && r.id === editId) || (r.employee||"") !== emp || !near.has(r.date)) continue;
    const sp = _dlSpan(r, f.date);
    if(sp && sp[0] < mine[1] && mine[0] < sp[1]) out.push({r, at:sp[0]});
  }
  return out.sort((a,b) => a.at - b.at).map(x => x.r);
}
async function _dlOverlapGate(f, editId){
  const hit = dailyOverlaps(f, editId);
  if(!hit.length) return true;
  // v370: an edit that leaves the person, the day and the times as they were adds no
  // hours. Two entries that crossed already could not be corrected at all by anybody
  // but an admin: a returned one ("write more") was refused until its times were changed.
  const was = editId ? (state.daily||[]).find(r => r.id === editId) : null;
  if(was && ["employee","date","start","end"].every(k => (was[k]||"") === (f[k]||""))) return true;
  const lines = hit.slice(0,4).map(r => `• ${r.entryNo ? formatEntryNo(r.entryNo) + " · " : ""}${fmtDate(r.date)} ${r.start}–${r.end} · ${r.project || "—"}${isRejectedAppr(r) ? " (returned — correct that one instead)" : ""}`).join("\n");
  const msg = `${f.employee} already has work logged inside ${f.start}–${f.end} on ${fmtDate(f.date)}:\n${lines}${hit.length > 4 ? `\n…and ${hit.length - 4} more` : ""}\n\nThe same hours cannot be counted twice — change the start or end time.`;
  if(isAdmin()) return !!(await uiConfirm("Hours overlap\n\n" + msg + "\n\nSave anyway?", {okText:"Save anyway", danger:false}));
  await uiChoose(msg, [{v:"ok", label:"Change the times", primary:true}], {title:"Hours overlap"});
  return false;
}
// v370: a project deleted since has no department to give. Saving an old entry of it
// again (a corrected note) emptied the department, and its hours left that
// department's totals. The one on the record stays while the project does.
function _deptKept(dept, f, col, id){
  if(dept || !id) return dept;
  const was = (state[col]||[]).find(r => r.id === id), L = projectList(f);
  return was && was.dept && L.length && L.join("\u0001") === projectList(was).join("\u0001") && !L.some(_dlpProj) ? was.dept : "";
}
// v347: a start without its end (End forgotten) was saved as 0:00 hours with
// "Saved \u2713". The person is told and decides; an edit that leaves the times as
// they were asks nothing.
async function _dlTimeGate(f, editId){
  if(!f.start === !f.end) return true;
  const was = editId ? (state.daily||[]).find(r => r.id === editId) : null;
  if(was && (was.start||"") === (f.start||"") && (was.end||"") === (f.end||"")) return true;
  return !!(await uiConfirm(`The ${f.start ? "end" : "start"} time is missing\n\nThis entry would count 0:00 hours. Save it anyway?`, {okText:"Save anyway", danger:false}));
}
// v370: an entry kept from before the times were asked for holds typed hours and no
// start or end. Correcting anything else on it saved 0:00 hours with "Saved \u2713".
// Its hours stay until times are typed on it.
function _dlHours(f){
  const h = timeToHrs(f.start, f.end);
  if(h || f.start || f.end || !dailyEditId) return h;
  const was = (state.daily||[]).find(r => r.id === dailyEditId);
  return was && !was.start && !was.end ? Number(was.duration) || 0 : 0;
}
Object.assign(window,{dailyOverlaps, dlLinkOptions, dlLinkApply, _dlLastEntryOf, _dlFences, _dlApplyPrefill});

// ── The optional blocks, as named pieces so a phone can fold them away ──
function _dlCodeBlock(){
        // A project code names a contract of ONE project. With several projects
        // on the entry it cannot mean anything, so it is not offered.
        // v334: with several projects each project's code is chosen in its own
        // block (dlpBlocksHTML), so this one-project field is not shown.
        if(projectList(dailyForm).length !== 1) return "";
        const _pn = projectList(dailyForm)[0];
        const _codes = projCodeList(_pn);
        if(!_codes.length && !dailyForm.projectCode) return "";
        const _list = dlCodeList(dailyForm);
        const _split = _list.length > 1;
        const _isPM = _list.some(c => String(c||"").trim().toLowerCase()==="preventive maintenance");
        const _left = _codes.filter(c => !_list.includes(c));
        const _req = projCodeRequired(_pn) ? ' <span class="req">*</span>' : "";
        const _add = (_list.length && _left.length) ? `<select class="dl-code-add" onchange="if(this.value){dlCodeAdd(this.value);}this.value='';">
            <option value="">➕ Add another code…</option>
            ${_left.map(c=>`<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join("")}
          </select>` : "";
        const _head = `<label>🔖 Project Code${_req} <span style="font-size:10px;color:var(--muted)">(which work stream / contract)</span>${_split ? ` <span style="color:var(--s1565C0,#1565C0);font-weight:700">· ${_list.length} codes</span>` : ""}</label>`;
        const _pmBox = _isPM&&isAdmin()?`<label style="display:flex;align-items:center;gap:8px;margin-top:8px;padding:9px 12px;background:#FFF3E0;border:1px solid #EAD3AE;border-radius:8px;cursor:pointer;font-size:12px;font-weight:700;color:#7A4A00">
          <input type="checkbox" ${dailyForm.pmFinal?"checked":""} onchange="window.dailyForm.pmFinal=this.checked" style="width:16px;height:16px;accent-color:#E65100">
          🏁 Final log of this maintenance round — closes it & sets the next due date from THIS entry's date
        </label>`:_isPM?`<p style="font-size:10px;color:var(--muted);margin-top:5px">🛠 This entry counts as a maintenance session.</p>`:"";
        if(!_split){
          return `<div class="field full" id="dlCodeBox">${_head}
          <select onchange="dlCodePick(this.value)">
            <option value="">— None —</option>
            ${_codes.map(c=>`<option value="${escapeHtml(c)}" ${dailyForm.projectCode===c?"selected":""}>${escapeHtml(c)}</option>`).join("")}
            ${dailyForm.projectCode && !_codes.includes(dailyForm.projectCode) ? `<option value="${escapeHtml(dailyForm.projectCode)}" selected>${escapeHtml(dailyForm.projectCode)}</option>` : ""}
          </select>
          ${_add ? `<div style="margin-top:7px">${_add}</div>
          <div style="font-size:11px;color:var(--muted);margin-top:5px">Worked under more than one code? Add the other code and split the hours — each code then shows its own hours in the reports.</div>` : ""}
          ${_pmBox}
          </div>`;
        }
        const tot = dlCodeTotal(dailyForm);
        _allocRest(dailyForm.codeAlloc, dailyForm._codeTyped, _list, tot);   // v347
        const al = dailyForm.codeAlloc || {};
        return `<div class="field full" id="dlCodeBox">${_head}
          <div style="display:flex;flex-direction:column;gap:6px;margin-bottom:7px">
          ${_list.map((c,i)=>`<div style="display:flex;align-items:center;gap:8px;background:rgba(201,168,76,.10);border:1px solid #EAD3AE;border-radius:10px;padding:5px 6px 5px 11px">
            <span style="flex:1;min-width:0;overflow:hidden">
              <span style="display:block;font-weight:700;font-size:13px;color:#7A4A00;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">🔖 ${escapeHtml(c)}</span>
              <span id="dlc_hint_${i}" style="display:block;font-size:11px;color:#2E7D32;font-weight:700">${escapeHtml(_allocHint(al[c], "hours"))}</span>
            </span>
            <input id="dlc_in_${i}" class="input" inputmode="decimal" style="width:84px;text-align:center;padding:5px 6px"
              placeholder="e.g. 4" value="${escapeHtml(_allocShow(al[c], "hours"))}" oninput="dlCodeHours(${jsArg(c)},this.value)">
            <button type="button" aria-label="Remove ${escapeHtml(c)}" onclick="dlCodeDel(${jsArg(c)})"
              style="background:#FDECEA;color:#C62828;border:none;border-radius:50%;width:24px;height:24px;line-height:1;padding:0;cursor:pointer;flex:0 0 auto">×</button>
          </div>`).join("")}
          </div>
          ${_add}
          <div style="font-size:11px;color:var(--muted);margin:5px 0 4px">Type the hours for one code and the last one fills itself. 3.5 or 3:30 both mean three and a half hours.</div>
          ${dlCodeSummary()}
          <div style="font-size:11px;color:var(--muted);margin-top:6px;line-height:1.55">Each code is saved as its own part of this entry, with its own hours and its own resolution, so the reports show what was done and how long under each code. Under Resolution there is a tab for each code: write each code's description, status, photos and parts there. One Save stores every code together.</div>
          ${_pmBox}
        </div>`;
}
// ═══ SEVERAL PROJECT CODES ON ONE ENTRY (v321) ═════════════════════════════
// One visit on one project can serve more than one code (an SLA call and a
// maintenance round in the same morning). The codes are listed with the hours
// each took; on save the entry is cut into one ordinary record per code, the
// same way an entry on several projects is cut per project, so every report
// that already groups by project code shows the right hours without knowing
// a split happened. The form keeps the list in codeList (first = projectCode)
// and the hours in codeAlloc; neither is stored on the saved records.
function dlCodeList(f){
  if(!f) return [];
  const first = String(f.projectCode || "").trim();
  if(!first) return [];
  if(projectList(f).length !== 1) return [first];
  if(!Array.isArray(f.codeList) || String(f.codeList[0] || "").trim() !== first) return [first];
  const avail = projCodeList(projectList(f)[0]);
  const out = [];
  f.codeList.forEach((c, i) => {
    c = String(c || "").trim();
    if(c && !out.includes(c) && (i === 0 || avail.includes(c))) out.push(c);
  });
  return out;
}
function dlCodeSplitOn(f){ return projectList(f || {}).length === 1 && dlCodeList(f).length > 1; }
function dlCodeTotal(f){ return (f && (timeToHrs(f.start, f.end) || 0)) || 0; }
function dlCodeAllocError(f){
  if(!dlCodeSplitOn(f)) return null;
  const tot = dlCodeTotal(f);
  if(!(tot > 0)) return "Enter the start and end time so the hours can be split between the codes";
  return projectAllocError({projects:dlCodeList(f), projectAlloc:f.codeAlloc || {}}, tot, "hours");
}
function dlCodeSummary(){
  const f = window.dailyForm || {};
  const tot = dlCodeTotal(f), err = dlCodeAllocError(f);
  let sum = 0; dlCodeList(f).forEach(c => { sum += allocNum((f.codeAlloc||{})[c]) || 0; });
  const ok = !err;
  return `<div id="dlc_sum" style="margin-top:6px;padding:7px 10px;border-radius:8px;font-size:12px;font-weight:700;
    background:${ok?"rgba(46,125,50,.10)":"rgba(230,81,0,.10)"};border:1px solid ${ok?"#2E7D32":"#E65100"};color:${ok?"#2E7D32":"#E65100"}">
    ${ok ? `✓ Split ${escapeHtml(fmtHM(sum))} of ${escapeHtml(fmtHM(tot))} hours between ${dlCodeList(f).length} codes` : `⚠ ${escapeHtml(err)}`}
  </div>`;
}
window.dlCodePick = function(v){
  const f = window.dailyForm; if(!f) return;
  f.projectCode = String(v || "").trim();
  delete f.codeList; delete f.codeAlloc; delete f._codeTyped;
  f.pmFinal = false;
  resSyncProjects(f);
  render();
};
window.dlCodeAdd = function(c){
  const f = window.dailyForm; if(!f) return;
  c = String(c || "").trim(); if(!c) return;
  const list = dlCodeList(f);
  if(list.includes(c)) return;
  if(!list.length){ f.projectCode = c; render(); return; }
  list.push(c);
  f.codeList = list; f.projectCode = list[0];
  f.codeAlloc = f.codeAlloc || {}; f._codeTyped = f._codeTyped || {};
  f.pmFinal = false;
  resSyncProjects(f);            // v332: what is typed so far goes to the first code's tab
  render();
};
window.dlCodeDel = function(c){
  const f = window.dailyForm; if(!f) return;
  const list = dlCodeList(f).filter(x => x !== c);
  if(f.codeAlloc) delete f.codeAlloc[c];
  if(f._codeTyped) delete f._codeTyped[c];
  if(list.length <= 1){ delete f.codeList; delete f.codeAlloc; delete f._codeTyped; }
  else f.codeList = list;
  f.projectCode = list[0] || "";
  f.pmFinal = false;
  resSyncProjects(f);
  render();
};
// The hours box of one code. As with projects, when exactly one code is still
// untyped it takes whatever is left, so the parts always add up.
window.dlCodeHours = function(c, v){
  const f = window.dailyForm; if(!f) return;
  f.codeAlloc = f.codeAlloc || {}; f._codeTyped = f._codeTyped || {};
  f.codeAlloc[c] = v;
  f._codeTyped[c] = String(v).trim() !== "";
  const list = dlCodeList(f), tot = dlCodeTotal(f);
  const untyped = list.filter(x => !f._codeTyped[x]);
  if(untyped.length === 1 && tot > 0){
    let used = 0;
    list.forEach(x => { if(x !== untyped[0]) used += Math.max(0, allocNum(f.codeAlloc[x]) || 0); });
    const rest = tot - used;
    if(rest > 0.0001){
      f.codeAlloc[untyped[0]] = +rest.toFixed(6);
      const box = document.getElementById("dlc_in_" + list.indexOf(untyped[0]));
      if(box) box.value = _allocShow(f.codeAlloc[untyped[0]], "hours");
    }
  }
  list.forEach((x,i) => { const h = document.getElementById("dlc_hint_" + i); if(h) h.textContent = _allocHint(f.codeAlloc[x], "hours"); });
  const el = document.getElementById("dlc_sum");
  if(el) el.outerHTML = dlCodeSummary();
  if(typeof resTabsRefreshTimes === "function") resTabsRefreshTimes(f);
};
Object.assign(window,{dlCodeList, dlCodeSplitOn, dlCodeAllocError, dlCodeSummary, dlCodeTotal});

// ═══ ONE BLOCK PER PROJECT (v334) ═════════════════════════════════════════
// A day often covers two projects of different departments, each with its own
// areas, sites and project codes. Until v333 the entry had ONE shared Area and
// Site list ("Sulaymaniyah, Area1") and no project code at all once a second
// project was added. Now every project on the entry gets its own block: its
// hours (from the project picker), its Area(s) and Site(s) chosen only from
// that project's own list, its project code — or several codes with hours,
// exactly as one project can have since v321 — and its own Resolution tab
// (one per code when its hours are split between codes).
//
// The blocks are FORM STATE (dailyForm.projBlocks). Save cuts the entry into
// ordinary records as before, and each record carries only its own project's
// area, site, code and department, so every report, dashboard, Board column,
// export and HR costing that groups by those fields counts each piece under
// its own place and code without knowing a split happened.
//
// One project behaves exactly as it always did: no blocks, the usual Area,
// Site and Project Code fields. The entry's area/site fields keep the union of
// every block, so the readers of a form that do not know about blocks (the
// draft banner, "has content", the device picker) still see its places.
const DLP_SEP = "\u0001";                    // project ⟂ code key of a Resolution tab
function _dlpProj(name){ const w = String(name || "").trim(); return (state.projects||[]).find(x => (x.name||"").trim() === w) || null; }
function dlpAreaOpts(p){
  const pr = _dlpProj(p);
  return (pr && typeof getProjectAreas === "function") ? getProjectAreas(pr).filter(a => a && a.active !== false && String(a.name||"").trim()) : [];
}
function dlpSiteOpts(p, areas){
  const out = [];
  dlpAreaOpts(p).filter(a => (areas||[]).includes(String(a.name).trim())).forEach(a => (a.sites||[]).filter(s => s && s.active !== false)
    .forEach(s => { const n = String(s.name||"").trim(); if(n && !out.includes(n)) out.push(n); }));
  return out;
}
function dlpMulti(f){ return projectList(f || {}).length > 1; }
function dlpBlock(f, p){
  const b = f && f.projBlocks && f.projBlocks[p];
  return b || {areas:[], sites:[], codes:[], codeAlloc:{}, codeTyped:{}};
}
function dlpKeyProject(k){ return String(k == null ? "" : k).split(DLP_SEP)[0]; }
function dlpKeyCode(k){ return String(k == null ? "" : k).split(DLP_SEP)[1] || ""; }
function dlpKeyLabel(k){ const c = dlpKeyCode(k); return c ? dlpKeyProject(k) + " \u203A \u{1F516} " + c : dlpKeyProject(k); }
// Keep the blocks in step with the project list and with each project's own
// areas, sites and codes. Safe to call at any time.
function dlpSync(f){
  if(!f) return;
  const list = projectList(f);
  if(list.length < 2){ delete f.projBlocks; return; }
  // A form written before v334 (a restored draft, an old record) has no blocks:
  // each project then keeps those of the shared places that are its own, which
  // is what the v333 save did with them.
  const legacy = !f.projBlocks || typeof f.projBlocks !== "object";
  const old = legacy ? {} : f.projBlocks;
  const uA = placeList(f, "area"), uS = placeList(f, "site");
  const next = {};
  list.forEach(p => {
    const b = old[p] || (legacy ? {areas:uA, sites:uS, codes:[]} : {areas:[], sites:[], codes:[]});
    const aOk = dlpAreaOpts(p).map(a => String(a.name).trim());
    const areas = [];
    (Array.isArray(b.areas) ? b.areas : []).forEach(a => { a = String(a||"").trim(); if(a && aOk.includes(a) && !areas.includes(a)) areas.push(a); });
    const sOk = dlpSiteOpts(p, areas);
    const sites = [];
    (Array.isArray(b.sites) ? b.sites : []).forEach(s => { s = String(s||"").trim(); if(s && sOk.includes(s) && !sites.includes(s)) sites.push(s); });
    // The first code stays even when the project no longer offers it (it is
    // shown as such, as the one-project field does); added codes must exist.
    const avail = projCodeList(p), codes = [];
    (Array.isArray(b.codes) ? b.codes : []).forEach((c, i) => { c = String(c||"").trim(); if(c && !codes.includes(c) && (i === 0 || avail.includes(c))) codes.push(c); });
    const codeAlloc = {}, codeTyped = {};
    if(codes.length > 1) codes.forEach(c => {
      const v = (b.codeAlloc||{})[c];
      if(v != null && v !== "") codeAlloc[c] = v;
      if((b.codeTyped||{})[c]) codeTyped[c] = true;
    });
    next[p] = {areas, sites, codes, codeAlloc, codeTyped};
  });
  f.projBlocks = next;
  const ua = [], us = [];
  list.forEach(p => {
    next[p].areas.forEach(a => { if(!ua.includes(a)) ua.push(a); });
    next[p].sites.forEach(s => { if(!us.includes(s)) us.push(s); });
  });
  setPlaces(f, "area", ua); setPlaces(f, "site", us);
  // The one-project code fields mean nothing with several projects.
  f.projectCode = ""; delete f.codeList; delete f.codeAlloc; delete f._codeTyped;
  if(f.pmFinal && !list.some(p => next[p].codes.some(c => c.toLowerCase() === "preventive maintenance"))) f.pmFinal = false;
}
// Every piece of work on a several-project entry, in order: a project, or one
// code of a project whose hours are split between codes. `alloc` is its share
// of the entry's hours (a code's share of its project's share).
function dlpUnits(f){
  const out = [];
  projectList(f).forEach(p => {
    const b = dlpBlock(f, p);
    if(b.codes.length > 1) b.codes.forEach(c => out.push({key:p + DLP_SEP + c, project:p, code:c, alloc:(b.codeAlloc||{})[c]}));
    else out.push({key:p, project:p, code:b.codes[0] || "", alloc:(f.projectAlloc||{})[p]});
  });
  return out;
}
function _dlpShare(f, p){ const n = allocNum((f.projectAlloc||{})[p]); return isFinite(n) && n > 0 ? n : 0; }
function dlpCodeError(f, p){
  const b = dlpBlock(f, p);
  if(b.codes.length < 2) return null;
  const share = _dlpShare(f, p);
  if(!(share > 0)) return `Enter the hours for ${p} first, then split them between its codes`;
  return projectAllocError({projects:b.codes, projectAlloc:b.codeAlloc || {}}, share, "hours");
}
// What Save asks of each block: a balanced code split, a required code and,
// when this person must give the place, an area and a site. The first problem
// found is returned with its project, so Save can open that very block.
function dlpCheck(f, needPlace){
  if(!dlpMulti(f)) return null;
  dlpSync(f);
  for(const p of projectList(f)){
    const b = dlpBlock(f, p);
    const ce = dlpCodeError(f, p);
    if(ce) return {p, msg:p + ": " + ce};
    if(projCodeRequired(p) && !b.codes[0]) return {p, msg:`${p} requires a project code \u2014 choose it in the ${p} block`};
    if(needPlace && dlpAreaOpts(p).length){
      if(!b.areas.length) return {p, msg:`${p}: please select an Area (required)`};
      if(dlpSiteOpts(p, b.areas).length && !b.sites.length) return {p, msg:`${p}: please select a Site (required)`};
    }
  }
  return null;
}
// Bring a project's block into view and flash it, so the person sees which
// project the message is about.
function dlpShow(p){
  const i = projectList(window.dailyForm || {}).indexOf(p);
  render();
  setTimeout(() => {
    const el = (typeof document !== "undefined") ? document.getElementById("dlpb_" + i) : null;
    if(!el) return;
    try{ el.scrollIntoView({block:"center", behavior:"smooth"}); }catch(e){}
    el.classList.add("dlpb-flash");
    setTimeout(() => el.classList.remove("dlpb-flash"), 1800);
  }, 60);
}
function _dlpShareText(f, p){ const n = _dlpShare(f, p); return n > 0 ? fmtHM(n) : "hours \u2014"; }
function _dlpChips(p, field, opts, chosen, label){
  const left = opts.filter(o => !chosen.includes(o));
  return `<div class="dlpb-f"><label>${escapeHtml(label)}${chosen.length > 1 ? ` <span class="dlpb-n">\u00b7 ${chosen.length} selected</span>` : ""}</label>
    ${chosen.length ? `<div class="dlpb-chips">${chosen.map(c => `<span class="dlpb-chip">${escapeHtml(c)}<button type="button" aria-label="Remove ${escapeHtml(c)}"
        onclick="dlpPlace(${jsArg(p)},${jsArg(field)},${jsArg(c)})">\u00d7</button></span>`).join("")}</div>` : ""}
    ${left.length ? `<select onchange="if(this.value){dlpPlace(${jsArg(p)},${jsArg(field)},this.value);}this.value='';">
      <option value="">${chosen.length ? "\u2795 Add another\u2026" : "\u2014 Select \u2014"}</option>
      ${left.map(o => `<option value="${escapeHtml(o)}">${escapeHtml(o)}</option>`).join("")}
    </select>` : ""}
  </div>`;
}
function dlpCodeSummary(f, p, i){
  const b = dlpBlock(f, p), err = dlpCodeError(f, p);
  let sum = 0; b.codes.forEach(c => { sum += allocNum((b.codeAlloc||{})[c]) || 0; });
  return `<div id="dlpc_sum_${i}" class="dlpb-sum ${err ? "bad" : "ok"}">${err ? "\u26a0 " + escapeHtml(err)
    : `\u2713 Split ${escapeHtml(fmtHM(sum))} of ${escapeHtml(fmtHM(_dlpShare(f, p)))} hours between ${b.codes.length} codes`}</div>`;
}
function _dlpCodeHTML(f, p, i){
  const b = dlpBlock(f, p), avail = projCodeList(p);
  if(!avail.length && !b.codes.length) return "";
  const req = projCodeRequired(p) ? ' <span class="req">*</span>' : "";
  const left = avail.filter(c => !b.codes.includes(c));
  const add = (b.codes.length && left.length) ? `<select class="dl-code-add" onchange="if(this.value){dlpCodeAdd(${jsArg(p)},this.value);}this.value='';">
      <option value="">\u2795 Add another code\u2026</option>
      ${left.map(c => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join("")}
    </select>` : "";
  const isPM = b.codes.some(c => c.toLowerCase() === "preventive maintenance");
  const pm = (isPM && isAdmin()) ? `<label class="dlpb-pm">
      <input type="checkbox" ${f.pmFinal ? "checked" : ""} onchange="window.dailyForm.pmFinal=this.checked">
      \u{1F3C1} Final log of this maintenance round \u2014 closes it & sets the next due date from THIS entry's date</label>`
    : isPM ? `<div class="dlpb-help">\u{1F6E0} The Preventive Maintenance part counts as a maintenance session.</div>` : "";
  if(b.codes.length < 2){
    const cur = b.codes[0] || "";
    return `<div class="dlpb-f"><label>\u{1F516} Project Code${req}</label>
      <select onchange="dlpCodePick(${jsArg(p)},this.value)">
        <option value="">\u2014 None \u2014</option>
        ${avail.map(c => `<option value="${escapeHtml(c)}" ${cur === c ? "selected" : ""}>${escapeHtml(c)}</option>`).join("")}
        ${cur && !avail.includes(cur) ? `<option value="${escapeHtml(cur)}" selected>${escapeHtml(cur)} (no longer on the project)</option>` : ""}
      </select>
      ${add ? `<div style="margin-top:6px">${add}</div>` : ""}
      ${pm}</div>`;
  }
  const al = b.codeAlloc || {};
  return `<div class="dlpb-f"><label>\u{1F516} Project Code${req} <span class="dlpb-n">\u00b7 ${b.codes.length} codes</span></label>
    <div class="dlpb-rows">
    ${b.codes.map((c, j) => `<div class="dlpb-row">
      <span class="dlpb-rt"><b>\u{1F516} ${escapeHtml(c)}</b><span id="dlpc_hint_${i}_${j}">${escapeHtml(_allocHint(al[c], "hours"))}</span></span>
      <input id="dlpc_in_${i}_${j}" class="input" inputmode="decimal" placeholder="e.g. 2" value="${escapeHtml(_allocShow(al[c], "hours"))}"
        oninput="dlpCodeHours(${jsArg(p)},${jsArg(c)},this.value)">
      <button type="button" class="dlpb-x" aria-label="Remove ${escapeHtml(c)}" onclick="dlpCodeDel(${jsArg(p)},${jsArg(c)})">\u00d7</button>
    </div>`).join("")}
    </div>
    ${add}
    <div class="dlpb-help">Split this project's hours between its codes \u2014 type one and the last fills itself. Each code has its own Resolution tab.</div>
    ${dlpCodeSummary(f, p, i)}
    ${pm}</div>`;
}
function dlpBlocksHTML(){
  const f = window.dailyForm;
  if(!dlpMulti(f)) return "";
  dlpSync(f);
  const siteReq = !isAdmin() && getEmpPermissions(f.employee || (state.profile && state.profile.employeeName) || "").equipmentRequired;
  const list = projectList(f);
  list.forEach(p => { const b = f.projBlocks[p]; if(b.codes.length > 1) _allocRest(b.codeAlloc, b.codeTyped, b.codes, _dlpShare(f, p)); });   // v347
  return `<div class="field full dlpb-wrap">
    <div class="dlpb-intro">Each project keeps its own area, site and project code. One Save stores each project as its own part.</div>
    ${list.map((p, i) => {
      const b = dlpBlock(f, p), d = projDept(p);
      const aOpts = dlpAreaOpts(p).map(a => String(a.name).trim()), sOpts = dlpSiteOpts(p, b.areas);
      const areaH = aOpts.length ? _dlpChips(p, "area", aOpts, b.areas, "\u{1F5FA}\uFE0F Area" + (siteReq ? " *" : " (optional)")) : "";
      const siteH = !b.areas.length ? ""
        : sOpts.length ? _dlpChips(p, "site", sOpts, b.sites, "\u{1F4CD} Site" + (siteReq ? " *" : " (optional)"))
        : `<div class="dlpb-none">No sites registered under the chosen area${b.areas.length > 1 ? "s" : ""}.</div>`;
      const code = _dlpCodeHTML(f, p, i);
      return `<div class="dlpb" id="dlpb_${i}">
        <div class="dlpb-h"><span class="dlpb-no">${i + 1}</span><span class="dlpb-t">${escapeHtml(p)}</span>
          <span class="dlpb-m"><b id="dlpb_h_${i}">${escapeHtml(_dlpShareText(f, p))}</b>${d ? " \u00b7 " + escapeHtml(d) : ""}</span></div>
        ${areaH}${siteH}${code}
        ${(!areaH && !code) ? `<div class="dlpb-none">This project has no areas or project codes to choose.</div>` : ""}
      </div>`;
    }).join("")}
  </div>`;
}
// When exactly one code of a project is still untyped it takes what is left of
// that project's hours, as the project and the one-project code boxes do.
function _dlpFill(f, p){
  const b = f && f.projBlocks && f.projBlocks[p];
  if(!b || b.codes.length < 2) return;
  const share = _dlpShare(f, p); if(!(share > 0)) return;
  b.codeAlloc = b.codeAlloc || {}; b.codeTyped = b.codeTyped || {};
  const un = b.codes.filter(c => !b.codeTyped[c]);
  if(un.length !== 1) return;
  let used = 0;
  b.codes.forEach(c => { if(c !== un[0]) used += Math.max(0, allocNum(b.codeAlloc[c]) || 0); });
  const rest = share - used;
  if(rest > 0.0001){
    b.codeAlloc[un[0]] = +rest.toFixed(6);
    const box = (typeof document !== "undefined") ? document.getElementById(`dlpc_in_${projectList(f).indexOf(p)}_${b.codes.indexOf(un[0])}`) : null;
    if(box) box.value = _allocShow(b.codeAlloc[un[0]], "hours");
  }
}
// Refresh the hours shown in the blocks in place (no repaint: the caret stays).
function dlpRefresh(f){
  if(!f || typeof document === "undefined") return;
  projectList(f).forEach((p, i) => {
    const h = document.getElementById("dlpb_h_" + i); if(h) h.textContent = _dlpShareText(f, p);
    const b = dlpBlock(f, p);
    b.codes.forEach((c, j) => { const e = document.getElementById(`dlpc_hint_${i}_${j}`); if(e) e.textContent = _allocHint((b.codeAlloc||{})[c], "hours"); });
    const s = document.getElementById("dlpc_sum_" + i);
    if(s && b.codes.length > 1) s.outerHTML = dlpCodeSummary(f, p, i);
  });
  if(typeof resTabsRefreshTimes === "function") resTabsRefreshTimes(f);
}
function _dlpGet(p){
  const f = window.dailyForm;
  if(!f || !dlpMulti(f)) return null;
  dlpSync(f);
  return (f.projBlocks && f.projBlocks[p]) ? {f, b:f.projBlocks[p]} : null;
}
window.dlpPlace = function(p, field, name){
  const g = _dlpGet(p); if(!g) return;
  const k = field === "site" ? "sites" : "areas";
  const cur = g.b[k], i = cur.indexOf(name);
  if(i >= 0) cur.splice(i, 1); else cur.push(name);
  dlpSync(g.f);                       // a dropped area takes its sites with it
  if(typeof scheduleDailyDraft === "function") scheduleDailyDraft();   // a chip's × is a click, not a change
  render();
};
window.dlpCodePick = function(p, v){
  const g = _dlpGet(p); if(!g) return;
  v = String(v || "").trim();
  g.b.codes = v ? [v] : []; g.b.codeAlloc = {}; g.b.codeTyped = {};
  g.f.pmFinal = false;
  dlpSync(g.f); resSyncProjects(g.f);
  render();
};
window.dlpCodeAdd = function(p, c){
  const g = _dlpGet(p); if(!g) return;
  c = String(c || "").trim(); if(!c || g.b.codes.includes(c)) return;
  g.b.codes.push(c);
  g.f.pmFinal = false;
  dlpSync(g.f); resSyncProjects(g.f);   // what is typed for the project goes to its first code's tab
  render();
};
window.dlpCodeDel = function(p, c){
  const g = _dlpGet(p); if(!g) return;
  g.b.codes = g.b.codes.filter(x => x !== c);
  delete g.b.codeAlloc[c]; delete g.b.codeTyped[c];
  g.f.pmFinal = false;
  dlpSync(g.f); resSyncProjects(g.f);
  if(typeof scheduleDailyDraft === "function") scheduleDailyDraft();
  render();
};
window.dlpCodeHours = function(p, c, v){
  const f = window.dailyForm; if(!f || !f.projBlocks || !f.projBlocks[p]) return;
  const b = f.projBlocks[p];
  b.codeAlloc = b.codeAlloc || {}; b.codeTyped = b.codeTyped || {};
  b.codeAlloc[c] = v;
  b.codeTyped[c] = String(v).trim() !== "";
  _dlpFill(f, p);
  dlpRefresh(f);
};
// Where the device picker looks: with several projects, the first project
// that has a site chosen, at that site. v347: or the project of the device
// already chosen (or being chosen), when its site is on the entry.
function _dlDevPlace(f, serial){
  if(dlpMulti(f)){
    const want = serial || f.deviceSerial, d = want ? (state.devices||[]).find(x => x.serialNumber === want) : null;
    const dp = d ? String(d.project||"").trim() : "";
    if(dp && projectList(f).includes(dp) && dlpBlock(f, dp).sites.includes(d.site||"")) return {project:dp, site:d.site};
    for(const p of projectList(f)){ const b = dlpBlock(f, p); if(b.sites[0]) return {project:p, site:b.sites[0]}; }
    return {project:"", site:""};
  }
  return {project:(f && f.project) || "", site:placeList(f, "site")[0] || ""};
}
Object.assign(window,{DLP_SEP, dlpSync, dlpUnits, dlpBlock, dlpCheck, dlpCodeError, dlpBlocksHTML, dlpKeyLabel, dlpKeyProject, dlpKeyCode,
  dlpAreaOpts, dlpSiteOpts, dlpMulti, dlpRefresh, dlpShow, _dlpFill, _dlDevPlace});
function _dlDeviceBlock(){
        // ── Device Tracking: only for employees granted the permission (admin always sees it) ──
        const emp = dailyForm.employee || state.profile.employeeName || "";
        const perms = getEmpPermissions(emp);
        if(!isAdmin() && !perms.deviceTracking) return "";  // hidden unless permitted
        // Device tracking is per site. With several chosen, the first drives
        // the device list — a device belongs to one site, so there is no
        // meaningful union to show.
        // v334: with several projects, the first project that has a site chosen.
        const _dvp = _dlDevPlace(dailyForm), _devSite = _dvp.site;
        if(!_devSite) return "";
        // Devices that belong to the chosen project + site
        const siteDevices = (state.devices||[]).filter(d=>
          (d.project||"")===_dvp.project && (d.site||"")===_devSite
        );
        if(siteDevices.length===0) return `<div class="field full"><div style="font-size:11px;color:#888;padding:6px 10px;background:#F7F7F7;border-radius:8px">📟 No devices registered at this site.</div></div>`;
        const canFull = isAdmin() || perms.fullDeviceEdit;
        const selDev = siteDevices.find(d=>d.serialNumber===dailyForm.deviceSerial);
        return `
      <div class="field full"><label style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">📟 Device <span style="font-size:10px;color:var(--muted)">(optional — tracked centrally)</span>
          <button type="button" class="btn btn-sm btn-secondary" style="margin-left:auto;font-size:11px;padding:3px 9px" onclick="dlScanDevice()" title="Scan the device's QR label or barcode">\u{1F4F7} Scan</button></label>
        <select onchange="window.dailyForm.deviceSerial=this.value;window._loadDeviceEdit(this.value);render()">
          <option value="">— Select Device —</option>
          ${siteDevices.map(d=>`<option value="${escapeHtml(d.serialNumber)}" ${d.serialNumber===(dailyForm.deviceSerial||"")?"selected":""}>${escapeHtml(d.deviceName||d.serialNumber)}${d.ipAddress?' · '+escapeHtml(d.ipAddress):''}</option>`).join("")}
        </select></div>
      ${selDev ? `
      <div class="field full" style="background:var(--tF0F7FF,#F0F7FF);border:1px solid var(--tB3D4FF,#B3D4FF);border-radius:12px;padding:12px;margin-top:2px">
        <div style="font-size:12px;font-weight:700;color:var(--t03308B,#03308B);margin-bottom:8px">🔧 Update device: ${escapeHtml(selDev.deviceName||selDev.serialNumber)}
          <span style="font-size:10px;font-weight:600;color:var(--s1565C0,#1565C0);background:var(--tE3F2FD,#E3F2FD);padding:1px 7px;border-radius:8px;margin-left:4px">syncs centrally</span>
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
          <div>
            <label style="font-size:11px;font-weight:700;color:var(--t475569,#475569);display:block;margin-bottom:3px">Status</label>
            <select onchange="window._setDevEdit('status',this.value)" style="width:100%;padding:7px 8px;border:1px solid var(--tB3D4FF,#B3D4FF);border-radius:8px;font-size:12px;background:var(--card)">
              ${DEVICE_STATUSES.map(s=>`<option value="${escapeHtml(s)}" ${s===(window._devEdit?.status ?? selDev.status)?"selected":""}>${escapeHtml(s)}</option>`).join("")}
            </select>
          </div>
          <div>
            <label style="font-size:11px;font-weight:700;color:var(--t475569,#475569);display:block;margin-bottom:3px">Install Date</label>
            <input type="date" value="${escapeHtml(window._devEdit?.installDate ?? selDev.installDate ?? '')}" onchange="window._setDevEdit('installDate',this.value)" style="width:100%;padding:6px 8px;border:1px solid var(--tB3D4FF,#B3D4FF);border-radius:8px;font-size:12px">
          </div>
          ${canFull ? `
          <div><label style="font-size:11px;font-weight:700;color:var(--t475569,#475569);display:block;margin-bottom:3px">IP Address</label>
            <input value="${escapeHtml(window._devEdit?.ipAddress ?? selDev.ipAddress ?? '')}" onchange="window._setDevEdit('ipAddress',this.value)" style="width:100%;padding:6px 8px;border:1px solid var(--tB3D4FF,#B3D4FF);border-radius:8px;font-size:12px"></div>
          <div><label style="font-size:11px;font-weight:700;color:var(--t475569,#475569);display:block;margin-bottom:3px">Model</label>
            <input value="${escapeHtml(window._devEdit?.model ?? selDev.model ?? '')}" onchange="window._setDevEdit('model',this.value)" style="width:100%;padding:6px 8px;border:1px solid var(--tB3D4FF,#B3D4FF);border-radius:8px;font-size:12px"></div>
          <div><label style="font-size:11px;font-weight:700;color:var(--t475569,#475569);display:block;margin-bottom:3px">Vendor</label>
            <input value="${escapeHtml(window._devEdit?.vendor ?? selDev.vendor ?? '')}" onchange="window._setDevEdit('vendor',this.value)" style="width:100%;padding:6px 8px;border:1px solid var(--tB3D4FF,#B3D4FF);border-radius:8px;font-size:12px"></div>
          <div><label style="font-size:11px;font-weight:700;color:var(--t475569,#475569);display:block;margin-bottom:3px">Warranty Exp.</label>
            <input type="date" value="${escapeHtml(window._devEdit?.warrantyExp ?? selDev.warrantyExp ?? '')}" onchange="window._setDevEdit('warrantyExp',this.value)" style="width:100%;padding:6px 8px;border:1px solid var(--tB3D4FF,#B3D4FF);border-radius:8px;font-size:12px"></div>
          <div><label style="font-size:11px;font-weight:700;color:var(--t475569,#475569);display:block;margin-bottom:3px">Stack</label>
            <input value="${escapeHtml(window._devEdit?.stack ?? selDev.stack ?? '')}" onchange="window._setDevEdit('stack',this.value)" style="width:100%;padding:6px 8px;border:1px solid var(--tB3D4FF,#B3D4FF);border-radius:8px;font-size:12px"></div>
          ` : `<div style="grid-column:1/3;font-size:10px;color:var(--muted)">Only Status & Install Date are editable. Full edit needs admin permission.</div>`}
        </div>
        <div style="font-size:10px;color:var(--t64748B,#64748B);margin-top:6px">Saving this entry will update the device in the central registry.</div>
      </div>` : ''}`;
}
function _dlNotesBlock(){
  return `<div class="field full"><label>Notes</label>
        <input value="${escapeHtml(dailyForm.notes||"")}" oninput="window.dailyForm.notes=this.value" placeholder="Optional"></div>`;
}
function _dlMoreBlock(){
  const code = _dlCodeBlock(), dev = _dlDeviceBlock(), notes = _dlNotesBlock();
  const f = dailyForm || {};
  const has = !!(f.projectCode || f.deviceSerial || String(f.notes||"").trim());
  // v282: a code the project requires is never tucked away in a closed panel
  const need = !dlpMulti(f) && !f.projectCode && projectList(f).some(p => projCodeRequired(p));
  const what = [code && "code", dev && "device", "notes"].filter(Boolean).join(", ");
  return `<details class="field full dl-more" ${(has || need || window._dlMoreOpen) ? "open" : ""} ontoggle="window._dlMoreOpen=this.open">
    <summary>More details <span>${what}</span>${need ? ` <span class="req">*</span>` : ""}${has ? `<b class="dl-more-dot" title="Filled in"></b>` : ""}</summary>
    <div class="form-grid dl-more-g">${code}${dev}${notes}</div>
  </details>`;
}

function renderDailyLog(){
  if(dailyForm) placeFixEdit("daily", dailyForm);   // v343: a renamed area or site, also on a draft
  // A forgotten MANUAL date/time override silently shifts every date in the
  // app — never let it hide. Shown wherever dates actually matter.
  const _mo=(typeof _dtDoc==="function")&&_dtDoc().mode==="manual"
    ? `<div class="card" style="background:#FFF3E0;border:1.5px solid #E65100;padding:11px 13px">
        <div style="display:flex;align-items:center;gap:9px;flex-wrap:wrap">
          <span style="font-size:12px;font-weight:700;color:#BF360C">🕐 MANUAL DATE &amp; TIME IS ON</span>
          <span style="flex:1;min-width:150px;font-size:11px;color:#7A4A10">The app is using <strong>${today()}</strong>, not the real clock.</span>
          ${isAdmin()?`<button class="btn btn-sm" style="background:#E65100;color:#fff;border:none;font-weight:700" onclick="clearManualDT()">⚡ Back to automatic</button>`:`<span style="font-size:11px;font-weight:700;color:#BF360C">Ask an admin to switch it back</span>`}
        </div>
      </div>` : "";
  _formsMine();
  _dlParkDraft();
  if(!dailyForm){
    // Only a draft written in THIS session refills the form (after cancelling
    // an edit, for instance). One from an earlier session is offered instead.
    const _draft=window._dlDraftMine ? loadDailyDraft() : null;
    if(_draft && !dailyEditId){
      const _dropped=!!_draft._imagesDropped; delete _draft._imagesDropped;
      dailyForm=_dlDraftMeta(_draft);
      if(!window._draftToastShown){ window._draftToastShown=true;
        setTimeout(()=>toast(_dropped?"Draft restored (photos need re-attaching) ✓":"Draft restored — continue where you left off ✓"),400); }
    }
  }
  if(!dailyForm){
    dailyForm={
      date:today(), dateAuto:true,   // cleared the moment the user picks a date
      employee:isEmployee()?state.profile.employeeName:"",
      project:"",projectCode:"",pmFinal:false,start:"",end:"",location:"",
      site:"",equipment:"",area:"",  // area + site (from project's areas)
      deviceSerial:"",  // optional device reference (Asset Management)
      workType:"",taskStatus:"",taskCategory:"",taskSubcategory:"",  // technical classification
      threadId:"",  // link to an existing work item (empty = new work item)
      resolutionText:"",  // mandatory text explanation
      resolutionImages:[], // array of base64 compressed images
      notes:""
    };
  }
  if(window._dailyPrefill && !dailyEditId){
    const _pre = window._dailyPrefill; window._dailyPrefill = null;
    _dlApplyPrefill(dailyForm, _pre);
  }
  // ── Date roll, AFTER the form exists (a draft restored above may carry
  //    yesterday's date). Drafts written before v128 have no `dateAuto` key
  //    at all — back then the date was ALWAYS auto-filled, so treat a missing
  //    flag as auto. Any roll on a restored draft is announced, never silent.
  if(!dailyEditId){
    if(dailyForm.dateAuto===undefined) dailyForm.dateAuto = true;   // legacy draft
    const _was=dailyForm.date;
    if(rollAutoDate(dailyForm) && _was){
      setTimeout(()=>toast(`📅 Draft was from ${fmtDate(_was)} — date updated to today`),700);
    }
  }
  // Ensure fields exist (backward compat for edit)
  if(!dailyForm.resolutionImages) dailyForm.resolutionImages = [];
  if(typeof dailyForm.resolutionText === 'undefined') dailyForm.resolutionText = "";
  if(typeof dailyForm.site === 'undefined') dailyForm.site = "";
  if(typeof dailyForm.equipment === 'undefined') dailyForm.equipment = "";
  if(typeof dailyForm.area === 'undefined') dailyForm.area = "";
  if(typeof dailyForm.deviceSerial === 'undefined') dailyForm.deviceSerial = "";
  if(typeof dailyForm.workType === 'undefined') dailyForm.workType = "";
  if(typeof dailyForm.taskStatus === 'undefined') dailyForm.taskStatus = "";
  if(typeof dailyForm.taskCategory === 'undefined') dailyForm.taskCategory = "";
  if(typeof dailyForm.taskSubcategory === 'undefined') dailyForm.taskSubcategory = "";
  const dur=_dlHours(dailyForm);
  // Say plainly that the shift runs into the next day, and how the hours land.
  // A person entering 23:00 \u2192 05:00 should not have to work out whether the
  // app understood them.
  const _ovn = (typeof isOvernight==="function") && isOvernight(dailyForm);
  const _seg = _ovn && typeof daySegments==="function"
    ? daySegments({...dailyForm, duration:dur}) : null;
  const dept=_deptKept(projDeptsText(dailyForm), dailyForm, "daily", dailyEditId);
  const _dlCompact = _dlIsCompact();       // optional blocks fold on a phone (v277)
  // Use the UNIFIED global filters (employees/branch/staff-dept/task-dept/projects/locations)
  // plus the local "# Entry" filter which only makes sense here in the Daily Log.
  const _jumped = !!(window._logEmpFilter || window._logProjFilter || window._logWiIds || dailyEntryNo);
  // When the user has deliberately jumped to specific records (a stalled work
  // item, a person, a project, an entry number), the period filter is bypassed
  // — those records are usually OLDER than the active period by definition.
  const _base = _jumped ? visibleRows(state.daily) : apprFilter(applyReportFilters(visibleRows(state.daily)));
  const rows=_base.filter(r=>{
    if(dailyEntryNo && Number(r.entryNo||0) !== Number(dailyEntryNo)) return false;
    if(window._logEmpFilter && (r.employee||"") !== window._logEmpFilter) return false;   // jump-from-alert filter
    if(window._logProjFilter && (r.project||"").trim() !== window._logProjFilter) return false;  // jump-from-dashboard project filter
    if(window._logWiIds && !window._logWiIds.includes(r.id)) return false;                       // jump-to-one-work-item filter
    return true;
  }).sort((a,b)=>{
    // Ascending by entry number (001 at top → latest at bottom)
    // Entries without numbers go last, sorted by date
    const an = Number(a.entryNo||0), bn = Number(b.entryNo||0);
    if(an && bn) return an - bn;
    if(an && !bn) return -1;
    if(!an && bn) return 1;
    return (a.date||"").localeCompare(b.date||"");
  });
  // Active jump-filter banner (set by Smart Alerts)
  const _jumpWhat = window._logEmpFilter || window._logProjFilter || (window._logWiIds ? (window._logWiLabel||"work item") : "") || "";
  const _jumpBanner = _jumpWhat ? `<div class="card" style="border-left:4px solid #E65100;display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
      <span style="font-size:13px;font-weight:700;color:var(--text)">🔎 Showing entries for: <span style="color:#E65100">${escapeHtml(_jumpWhat)}</span> <span style="font-size:11px;color:var(--muted)">(${rows.length} entr${rows.length===1?'y':'ies'}${getPeriodFrom()||getPeriodTo()?" · period filter bypassed":""})</span></span>
      <button class="btn btn-sm" style="background:#C62828;color:white;border:none;font-weight:700" onclick="window._logEmpFilter='';window._logProjFilter='';window._logWiIds=null;window._logWiLabel='';render()">${ICN.x} Clear filter</button>
    </div>` : "";
  // Project options for filter
  const projOptions = [...new Set(state.daily.map(r=>r.project).filter(Boolean))].sort();
  const empOptions=allEmployees();   // v347: each option below carries its value; without one the browser shortens double spaces, and the entry was saved under a name nobody has
  // Location stats (hours by location) — respect active period
  const locStats = state.locations.map(l=>{
    const items = filterByPeriod(visibleRows(state.daily)).filter(r=>hasPlace(r,"location",l.name));
    const hours = items.reduce((s,r)=>s+Number(r.duration||0),0);
    return {name:l.name, count:items.length, hours};
  }).filter(l=>l.count>0);

  return `${_mo}${_jumpBanner}<div class="card">
    <div class="sec-hdr sb-hdr"><span>${dailyEditId?"Edit":"Add"} Work Entry</span>${sbPinBtn()}</div>
    ${_dlDraftBanner()}
    ${_dlToolsBlock()}
    <div class="form-grid">
      <div class="field"><label>Date <span class="req">*</span></label>
        <input type="date" value="${dailyForm.date}" onchange="window.dailyForm.date=this.value;window.dailyForm.dateAuto=false;render()"></div>
      <div class="field"><label>Employee <span class="req">*</span></label>
        ${isEmployee() && !isSupervisor()
          ?(state.profile.employeeName
            ?`<select onchange="window.dailyForm.employee=this.value;render()">
                <option value="${escapeHtml(state.profile.employeeName)}" selected>${escapeHtml(state.profile.employeeName)}</option>
              </select>`
            :`<div style="padding:10px 12px;background:#FFEBEE;border:1px solid #EF9A9A;border-radius:8px;font-size:12px;color:#C62828;font-weight:600">
                ⚠ Your account has no employee profile linked.<br>
                <span style="font-weight:400">Ask your administrator to set your "Employee Name" in the Users tab.</span>
              </div>`)
          :`<select onchange="window.dailyForm.employee=this.value;render()"><option value="">— Select —</option>${empPickList(isSupervisor()&&!isHR()?myTeamEmployees():empOptions, dailyForm.employee, dailyForm.date).map(e=>`<option value="${escapeHtml(e)}" ${e===dailyForm.employee?"selected":""}>${escapeHtml(e)}</option>`).join("")}</select>
          ${isSupervisor()&&!isHR()?`<p style="font-size:11px;color:#6A1B9A;margin-top:4px">👔 You can log for your team members.</p>`:''}`}
      </div>
      ${_dlLinkBlock()}
      ${projectPicker("dailyForm",(state.projects||[]).map(p=>(p.name||"").trim()).filter(Boolean),timeToHrs(dailyForm.start,dailyForm.end)||Number(dailyForm.duration)||0,"hours","Project *")}
      ${dlpMulti(dailyForm) ? dlpBlocksHTML() : (_dlCompact ? "" : _dlCodeBlock())}
      ${dlpMulti(dailyForm) ? "" : (()=>{
        const activeAreas = areasForForm(dailyForm);             // across every chosen project
        if(activeAreas.length===0) return "";
        const siteReq = !isAdmin() && getEmpPermissions(dailyForm.employee||state.profile.employeeName||"").equipmentRequired;
        const sites = sitesForForm(dailyForm);
        const chosenAreas = placeList(dailyForm,"area");
        return `
      ${placePicker("dailyForm","area", activeAreas.map(a=>a.name), "\u{1F5FA}\uFE0F Area" + (siteReq?" *":" (optional)"))}
      ${chosenAreas.length && sites.length
        ? placePicker("dailyForm","site", sites, "\u{1F4CD} Site" + (siteReq?" *":" (optional)"))
        : (chosenAreas.length
            ? `<div class="field full"><div style="font-size:11px;color:#888;padding:6px 10px;background:#F7F7F7;border-radius:8px">No sites registered under the chosen area${chosenAreas.length>1?"s":""}.</div></div>`
            : "")}`;
      })()}
      ${_dlCompact ? _dlMoreBlock() : _dlDeviceBlock()}
      <div class="field${_dlCompact?" full":""}"><label>Start</label>
        <div class="dl-time"><input type="time" value="${dailyForm.start}" onchange="window.dailyForm.start=this.value;delete window.dailyForm.arrivedAt;delete window.dailyForm.arrivalGps;render()">${dailyEditId?"":`<button type="button" class="dl-now" onclick="dlStampNow('start')" title="Arrived now \u2014 records the time and this phone's location">\u25B6 Now</button>`}</div>
        ${_dlStampLine("start")}</div>
      <div class="field${_dlCompact?" full":""}"><label>End</label>
        <div class="dl-time"><input type="time" value="${dailyForm.end}" onchange="window.dailyForm.end=this.value;delete window.dailyForm.finishedAt;delete window.dailyForm.finishGps;render()">${dailyEditId?"":`<button type="button" class="dl-now" onclick="dlStampNow('end')" title="Finished now \u2014 records the time and this phone's location">\u25A0 Now</button>`}</div>
        ${_dlStampLine("end")}</div>
      ${placePicker("dailyForm","location",(state.locations||[]).map(l=>(l.name||"").trim()).filter(Boolean),"Location *")}
      ${!isAdmin() && !dailyEditId && getEmpPermissions(dailyForm.employee||state.profile.employeeName||"").gpsRequired ? `
      <div class="field full">
        <div style="display:flex;align-items:center;gap:8px;padding:9px 12px;background:#E8F5E9;border:1px solid #A5D6A7;border-radius:8px;font-size:12px;color:#2E7D32">
          <span style="font-size:16px">🛰️</span>
          <div>
            <strong>GPS will be captured automatically</strong> when you save this entry.<br>
            <span style="font-size:11px;color:#558B2F">Please allow location access if your browser asks. The entry saves even if GPS is unavailable.</span>
          </div>
        </div>
      </div>` : ''}
      <div class="field"><label>Duration</label>
        <div class="auto green ${dur>0?"":"empty"}">${dur>0?fmtHM(dur):"—"}</div></div>
        ${_ovn && _seg && _seg.length > 1 ? `<div class="field full" style="margin-top:-4px">
          <div style="background:rgba(var(--r1565C0,21,101,192),.10);border:1px solid var(--s1565C0,#1565C0);color:var(--s1565C0,#1565C0);border-radius:8px;padding:7px 10px;font-size:11.5px;line-height:1.6">
            \u{1F319} <b>Overnight shift</b> \u2014 ends ${escapeHtml(fmtDate(shiftEndDate(dailyForm)))}.
            It is saved as one entry for each day, so every day shows exactly the hours worked on it:
            <b>${escapeHtml(fmtHM(_seg[0].hours))}</b> on ${escapeHtml(fmtDate(_seg[0].date))},
            <b>${escapeHtml(fmtHM(_seg[1].hours))}</b> on ${escapeHtml(fmtDate(_seg[1].date))}.
          </div></div>` : ""}
      <div class="field"><label>Dept (auto)</label>
        <div class="auto purple ${dept?"":"empty"}">${dept?escapeHtml(dept):"—"}</div></div>
      ${_dlCompact ? "" : _dlNotesBlock()}

      <!-- ═══ RESOLUTION SECTION (MANDATORY) — v289: resolutionSectionHTML() ═══ -->
      ${resolutionSectionHTML()}
    </div>
    <div class="btn-row form-savebar">
      <button class="btn btn-primary" onclick="saveDaily()">${dailyEditId?"Update":"Add Entry"}</button>
      ${(!dailyEditId && _dlFormHasContent(dailyForm))?`<button class="btn btn-ghost" onclick="dlClearForm()" title="Empty the form" aria-label="Clear the form">\u2715<span class="sb-clr"> Clear</span></button>`:""}
      ${dailyEditId?`<button class="btn btn-ghost" onclick="cancelDaily()">Cancel</button>`:!isEmployee()?`<button class="btn btn-ghost" style="background:#FFF8E1;border:1px solid #C9A84C;color:#7F6000" onclick="saveDailyAndNext()" title="Save and keep ALL task details (incl. resolution) to add the same task for another employee">💾 <span class="sb-long">Save & Add for Another Employee</span><span class="sb-short">Save & next person</span></button>`:""}
    </div>
  </div>

  ${!isEmployee() && locStats.length>0 ? `<div class="card">
    <div class="card-title">📍 Location Statistics</div>
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:10px">
      ${locStats.map(l=>`
        <div class="loc-card" role="button" tabindex="0" title="Open every activity at ${escapeHtml(l.name)} \u2014 filter by date, export PDF or Excel"
             onclick="openLocReport(${jsArg(l.name)})" onkeydown="if(event.key==='Enter'){event.preventDefault();openLocReport(${jsArg(l.name)})}"
             style="border:1px solid var(--line);border-left:4px solid var(--t2E5FA3,#2E5FA3);border-radius:8px;padding:10px 12px;background:var(--card)">
          <div style="font-size:10px;color:var(--muted);text-transform:uppercase;font-weight:700;letter-spacing:0.5px">📍 ${escapeHtml(l.name)}</div>
          <div style="font-family:'DM Serif Display',serif;font-size:18px;color:var(--t2E5FA3,#2E5FA3);margin-top:2px">${fmtHM(l.hours)}</div>
          <div style="font-size:10px;color:var(--muted)">${l.count} ${l.count===1?'entry':'entries'}</div>
          <div class="loc-card-go">Activities &amp; report \u203A</div>
        </div>
      `).join("")}
    </div>
  </div>` : ""}

  <div class="card">
    <div class="filter-row">
      <span class="card-title" style="margin:0">Work Log</span>
      <span class="count-pill">${rows.length}</span>
      <div style="display:flex;gap:6px;margin-left:auto;flex-wrap:wrap;align-items:center">
        ${typeof galCan==="function"&&galCan()?`<button type="button" class="btn btn-sm btn-secondary" onclick="galOpen({})" title="Every photo of a site, by date">\u{1F4F7} Site photos</button>`:""}
        <div style="display:flex;align-items:center;gap:3px;background:var(--tF5F7FF,#f5f7ff);border:1px solid var(--line);border-radius:8px;padding:0 6px">
          <span style="font-size:10px;color:#888;white-space:nowrap"># Entry</span>
          <input type="number" min="1" placeholder="e.g. 12" value="${dailyEntryNo}"
            onchange="window.dailyEntryNo=this.value;render()"
            style="width:64px;border:none;background:transparent;font-size:11px;padding:5px 2px;outline:none">
          ${dailyEntryNo?`<button aria-label="Clear the entry number" onclick="window.dailyEntryNo='';render()" style="border:none;background:none;cursor:pointer;color:#c62828;font-size:12px;padding:0 2px">${ICN.x}</button>`:""}
        </div>
        
      </div>
    </div>
    ${!isEmployee()?renderEmployeeFilterUI("Filter Work Log"):""}
    <div id="dailyListTop"></div>
    <div class="tbl-wrap"><table class="tbl">
      <thead><tr><th style="width:48px;text-align:center">#</th><th>Date</th>${!isEmployee()?"<th>Employee</th>":""}<th>Project</th><th>Dept</th><th>Location</th><th>Hrs</th><th>Resolution</th><th></th></tr></thead>
      <tbody>${rows.length===0?`<tr><td colspan="8" class="empty empty2"><span class="e-ic">🔧</span><div class="e-t">No work entries in this period</div><div class="e-m">Widen the date range — or add your first entry above</div></td></tr>`:(window._dailyShowAll?rows:rows.slice(-50)).map(r=>{
        const canEdit=isHR()||r.employee===state.profile.employeeName;
        const imgs = (r.resolutionImages||[]);
        const hasRes = imgs.length > 0 || (r.resolutionText||"").length > 0;
        return `<tr>
          <td style="text-align:center;font-size:11px;font-weight:700;color:var(--t03308B,#03308B);background:var(--tF0F4FF,#f0f4ff);white-space:nowrap">${r.entryNo ? formatEntryNo(r.entryNo) : '<span style="color:#bbb">—</span>'}</td>
          <td>${fmtDate(r.date)}${(()=>{ const b=apprBadge(r); if(!b) return "";
            const note = isRejectedAppr(r)&&r.approvalNote
              ? `<div style="font-size:var(--f-2xs);color:var(--danger);margin-top:3px;line-height:1.45;max-width:150px;white-space:normal">↩ ${escapeHtml(r.approvalNote)}</div>` : "";
            return `<div style="margin-top:4px">${b}${note}</div>`; })()}</td>
          ${!isEmployee()?`<td>${employeeBadge(r.employee, r.date)}${(r.gpsLat!=null||r.gpsDenied)&&typeof geoBadge==="function"?`<br>${geoBadge(r)}`:""}</td>`:""}
          <td>${typeof prjMark==="function"?prjMark(r.project):""}${escapeHtml(r.project||"")}${r.projectCode?` <span style="font-size:9px;background:#FFF3E0;color:#E65100;border:1px solid #EAD3AE;padding:1px 6px;border-radius:8px;font-weight:700">${escapeHtml(r.projectCode)}</span>`:""}${(r.area||r.site)?`<div style="font-size:10px;color:var(--s1565C0,#1565C0);margin-top:2px">${r.area?`🗺️ ${escapeHtml(r.area)}`:''}${r.site?` · 📍 ${escapeHtml(r.site)}`:''}</div>`:''}${(r.requestId||r.taskId)?`<div style="font-size:10px;color:#6A1B9A;margin-top:2px;font-weight:700" title="Logged against ${r.requestId?"a client request":"a task"}">\u{1F517} ${escapeHtml(_dlLinkLabel(r))}</div>`:''}</td>
          <td>${deptBadge(r.dept)}</td>
          <td>${r.location?`<span style="background:var(--tE3F2FD,#E3F2FD);color:var(--s1565C0,#1565C0);padding:2px 8px;border-radius:12px;font-size:11px;font-weight:600">📍 ${escapeHtml(r.location)}</span>`:'<span style="color:#bbb;font-style:italic;font-size:11px">—</span>'} ${gpsBadgeHTML(r)}</td>
          <td><strong style="color:#2E7D32">${fmtHM(r.duration)}</strong>${
            // An entry saved before v274 that still runs past midnight is ONE
            // record on one day. Say so, and say how to fix it: Update cuts it.
            (!r.splitGroup && typeof isOvernight==="function" && isOvernight(r) && daySegments(r).length > 1)
              ? `<div style="font-size:10px;color:var(--s1565C0,#1565C0);font-weight:700;white-space:nowrap" title="Open with \u270F\uFE0F and press Update to record each day separately">\u{1F319} ${daySegments(r).map(s=>fmtHM(s.hours)+" "+fmtDate(s.date).slice(0,6)).join(" + ")} \u2014 Update to split</div>`
              : (r.splitGroup && r.splitOf > 1 ? `<div style="font-size:10px;color:var(--muted)">\u{1F517} ${r.splitIndex}/${r.splitOf}</div>` : "")
          }</td>
          <td>${hasRes?`<button class="btn btn-sm" style="background:#FFF8E1;border:1px solid #C9A84C;color:#7F6000;font-weight:700" onclick="viewResolution('${r.id}')" title="View resolution">📷 ${imgs.length}</button>`:'<span style="color:#bbb;font-style:italic;font-size:11px">—</span>'}</td>
          <td>${canEdit?`<button aria-label="Edit" class="btn btn-sm btn-secondary" onclick="editDaily('${r.id}')">${ICN.edit}</button>
              <button aria-label="Delete" class="btn btn-sm btn-danger" onclick="delDaily('${r.id}')">${ICN.del}</button>`:""}${canUseWhatsApp() && (waGetSettings().triggers||[]).includes("daily")?`<button class="btn btn-sm" style="background:#25D366;color:white;border:none;font-weight:700;margin-left:4px" onclick="openWaShareById('${r.id}')" title="Share to WhatsApp">📲</button>`:""}${canUseEmail() && (emailGetSettings().triggers||[]).includes("daily")?`<button class="btn btn-sm" style="background:var(--t03308B,#03308B);color:white;border:none;font-weight:700;margin-left:4px" onclick="openEmailShareById('${r.id}')" title="Send Email">📧</button>`:""}</td>
        </tr>`;}).join("")}</tbody>
    </table></div>
    ${rows.length>50 && !window._dailyShowAll?`<div style="text-align:center;margin-top:10px"><button class="btn btn-ghost" style="background:var(--tE3F2FD,#E3F2FD);border:1px solid var(--t90CAF9,#90CAF9);color:var(--s1565C0,#1565C0);font-weight:700" onclick="window._dailyShowAll=true;render()">▲ Show all ${rows.length} entries (showing the latest 50)</button></div>`:''}
    ${window._dailyShowAll && rows.length>50?`<div style="text-align:center;margin-top:10px"><button class="btn btn-ghost" style="background:#F5F5F5;border:1px solid #ccc;color:#666;font-weight:600" onclick="window._dailyShowAll=false;render()">▼ Show less (latest 50)</button></div>`:''}
  </div>`;
}

// ═══ SAVE AN ENTRY AS ONE RECORD PER PROJECT AND PER DAY (v269 · v274) ═══════════
// Each piece is a complete ordinary record: its own date, start, end and
// hours; its own department and resolution; its own entry number. Pieces are
// linked by a split group so they can be recognised as one visit. Because
// every piece is a normal single-project, single-day record, nothing
// downstream — the Daily Log list, approvals, job threads, PM sync, reports,
// exports, costing — needs to know that a split ever happened.
//
// A piece that is not the last of its project (the evening side of a night
// shift) carries the description but not the photographs or spare parts, and
// an open status if the job was closed later: the parts are counted once, the
// photos stored once, and the job closes once — at the time it really did.
// v332: the records are built first (_dailyPieceRecords, no writes), then
// written one by one, so what will be saved can be checked without saving it.
// Material lines as they are stored: blank lines out, numbers as numbers.
function _dlCleanParts(arr){
  return (Array.isArray(arr) ? arr : [])
    .filter(l => String((l&&(l.name||l.code))||"").trim() && puNum(l.qty) > 0)
    .map(l => ({code:String(l.code||"").trim(), name:String(l.name||"").trim(), unit:String(l.unit||"").trim(),
                qty:puNum(l.qty), unitCost:puNum(l.unitCost)}));
}
// v342: a material line that names a part but has no quantity used to vanish on
// Save without a word. Save now says which one, on the tab that holds it.
function _dlPartsErr(f){
  const u = resUnits(f), tabs = u.list.length > 1 ? u.list : [null];
  for(const t of tabs){
    const L = (t == null ? f : resFor(f, t)).partsUsed;
    const bad = (Array.isArray(L) ? L : []).find(l => l && String(l.name||l.code||"").trim() && !(puNum(l.qty) > 0));
    if(!bad) continue;
    if(t != null && t !== f.resProj){ resStash(f); resLoad(f, t); render(); }
    return `\u26a0 ${t == null ? "" : (u.mode === "code" ? t : dlpKeyLabel(t)) + ": "}Spare part \u201c${String(bad.name||bad.code).trim()}\u201d has no quantity \u2014 enter it or remove the line`;
  }
  return "";
}
async function _writeDailyPieces(f, gpsData, editId){
  const built = _dailyPieceRecords(f, gpsData, editId);
  if(!built) return null;
  const saved = [];
  for(const b of built){
    // v339: a refused write stops here. Nothing saved: the form stays open.
    // Some parts saved: they are kept (saving again would copy them) and the
    // warning names how many were not.
    if(!(await fbSave("daily", b.write))){ if(saved.length) setTimeout(() => toast("\u26a0 " + (built.length - saved.length) + " of " + built.length + " parts were NOT saved \u2014 add them again"), 1600); return saved.length ? saved : null; }
    saved.push(b.rec);
  }
  return saved;
}
function _dailyPieceRecords(f, gpsData, editId){
  resStash(f);
  const list = projectList(f);
  const single = list.length <= 1;
  // v321: one project whose hours are split between several codes is cut per
  // code; the photos, parts and final status go on the very last piece only.
  const codeSplit = single && dlCodeSplitOn(f);
  let pieces;
  if(codeSplit){
    pieces = dailyPieces(f.start, f.end, dlCodeList(f), f.codeAlloc || {});
    // v332: each code keeps its OWN resolution, so each code's last piece
    // (a night shift cuts a code into two days) carries that code's photos,
    // parts and final status.
    if(pieces) pieces = pieces.map(pc => ({...pc, code:pc.project, project:list[0]}));
  } else if(!single){
    // v334: several projects \u2014 each project's block decides its own area,
    // site and code(s). A project split between codes is cut per code inside
    // its own share of the hours, so every code's last piece carries that
    // code's photos, parts and final status, as on a one-project entry.
    dlpSync(f);
    const units = dlpUnits(f), am = {};
    units.forEach(u => { am[u.key] = u.alloc; });
    pieces = dailyPieces(f.start, f.end, units.map(u => u.key), am);
    if(pieces) pieces = pieces.map(pc => {
      const u = units.find(x => x.key === pc.project) || {project:pc.project, code:""};
      return {...pc, key:pc.project, project:u.project, code:u.code};
    });
  } else pieces = dailyPieces(f.start, f.end, list, f.projectAlloc);
  if(!pieces){ toast("⚠ Enter a start and end time so the hours can be placed on the right day"); return null; }
  const chosenAreas = placeList(f,"area"), chosenSites = placeList(f,"site");
  const group = "sg_" + Date.now().toString(36) + Math.random().toString(36).slice(2,6);
  const prevRow = editId ? (state.daily||[]).find(x=>x.id===editId) : null;
  const selfRev = (isAdmin()||isHR()) && !canApprove({employee: f.employee});
  // The project a work-item thread and a request / task link belong to: the
  // request's own project when it is on the entry, else the first project.
  const _lreq = f.requestId ? (state.clientRequests||[]).find(r=>r.id===f.requestId) : null;
  const _lrp = _lreq ? String(_lreq.project||"").trim() : "";
  const linkProj = (_lrp && list.includes(_lrp)) ? _lrp : (list[0] || "");
  // Entry numbers are taken once and counted forward. Asking again after each
  // save could return the same number twice before the first write arrives.
  let nextNo = getNextDailyEntryNo();
  const saved = [];
  for(let i = 0; i < pieces.length; i++){
    const pc = pieces[i], p = pc.project;
    // v334: a piece of a several-project entry carries ONLY its own
    // project's areas and sites (its block), never another project's.
    const blk = single ? null : dlpBlock(f, p);
    const myAreas = single ? chosenAreas : blk.areas.slice();
    const mySites = single ? chosenSites : blk.sites.slice();

    const rec = {...f};
    // The form of an existing entry is a copy of that record, id included; an
    // inherited id would make every piece overwrite the same document.
    delete rec.id;
    delete rec.projRes; delete rec.resProj; delete rec.resMode; delete rec._allocTyped;   // form state, not data
    delete rec.codeList; delete rec.codeAlloc; delete rec._codeTyped; delete rec._wiStamp;
    delete rec.projBlocks;
    delete rec._draftAt; delete rec._draftUid; delete rec._imagesDropped;
    // Each project gets exactly its own resolution; a project whose tab was
    // never filled saves an EMPTY one, never a copy of another project's.
    if(!single) resApply(rec, resFor(f, pc.key));
    // v332: likewise each code gets exactly its own, never a copy of another's.
    if(codeSplit) resApply(rec, resFor(f, pc.code));
    setProjects(rec, [p]);
    setPlaces(rec, "area", myAreas);
    setPlaces(rec, "site", mySites);
    rec.projectCode = codeSplit ? pc.code : single ? (f.projectCode || "") : (pc.code || "");
    rec.start = pc.start; rec.end = pc.end;
    rec.date = pc.dayOffset ? _dateAdd(f.date, pc.dayOffset) : f.date;
    rec.duration = +timeToHrs(pc.start, pc.end).toFixed(4);
    rec.dept = _deptKept(projDept(p), rec, "daily", editId);
    rec.partsUsed = _dlCleanParts(rec.partsUsed);
    // The "final log of this maintenance round" mark belongs to the
    // Preventive Maintenance code only, not to the other codes' parts.
    if((codeSplit || !single) && String(pc.code||"").trim().toLowerCase() !== "preventive maintenance") rec.pmFinal = false;
    // v334: a device belongs to one project; another project's piece does not name it.
    if(!single && rec.deviceSerial){
      const _dv = (state.devices||[]).find(d => d.serialNumber === rec.deviceSerial);
      if(_dv && String(_dv.project||"").trim() !== p) rec.deviceSerial = "";
    }
    if(!pc.last){
      rec.resolutionImages = [];
      rec.partsUsed = [];
      rec.taskStatus = openStatusFor(rec.taskStatus);
      rec.pmFinal = false;
    }
    if(pieces.length > 1){ rec.splitGroup = group; rec.splitIndex = i + 1; rec.splitOf = pieces.length; }
    // v342: a part being edited stays linked to the other parts of its visit
    // (the evening half ends at 00:00 and comes through here too).
    else if(!(prevRow && prevRow.splitGroup && prevRow.splitOf > 1)){ delete rec.splitGroup; delete rec.splitIndex; delete rec.splitOf; }
    // A thread and a link name ONE job on ONE project. Another project's
    // piece drops them; the same project's next-day piece (a night shift) is
    // the same visit and keeps them, so the job closes where it really did.
    if(!single && p !== linkProj){ delete rec.threadId; delete rec.requestId; delete rec.taskId; }

    const isEditRow = (i === 0 && !!editId);        // the entry being edited keeps its id
    if(!isEditRow){
      rec.entryNo = nextNo; nextNo++;
      // A new piece must not inherit the edited entry's approval history or
      // its creation stamp. (Its job thread is decided per project above.)
      delete rec.approval; delete rec.approvalNote;
      delete rec.createdAt; delete rec.approvedBy; delete rec.approvedAt;
      delete rec.approvalBy; delete rec.approvalAt;
      // v370: a project added to a saved entry is another job. It took the first
      // one's moves on the Board with it and stood there as Closed on its first day.
      if(prevRow && !projectList(prevRow).includes(p)) delete rec.wiMoves;
    }
    const isNewRow = !isEditRow;
    const appr = selfRev ? APPR.APPROVED
               : (isNewRow || !prevRow || isRejectedAppr(prevRow)) ? APPR.SUBMITTED
               : (prevRow.approval || "");   // v339: stored state unchanged (rules v70 refuse "" -> "approved" by staff)
    saved.push({rec, write:{
      ...rec,
      approval: appr,
      approvalNote: appr===APPR.SUBMITTED ? "" : ((prevRow&&prevRow.approvalNote)||""),
      createdBy: state.profile.uid,
      ...gpsData,
      id: isEditRow ? editId : undefined,           // LAST: nothing above may override it
    }});
  }
  return saved;
}
// "3:00 on 30 Sep, 4:00 on 01 Oct" — what was written, in the person's terms.
function _piecesSummary(saved){
  const byDay = {};
  saved.forEach(r => { byDay[r.date] = (byDay[r.date] || 0) + (Number(r.duration) || 0); });
  return Object.keys(byDay).sort().map(d => fmtHM(byDay[d]) + " on " + fmtDate(d)).join(", ");
}
async function saveDailyMulti(gpsData){
  const f = dailyForm;
  const wasNew = !dailyEditId;
  const prevRow = dailyEditId ? (state.daily||[]).find(x=>x.id===dailyEditId) : null;
  if(typeof phSplitForm === "function") await phSplitForm(f);   // v341: full photos go to their own place, the entry keeps small ones
  const saved = await _writeDailyPieces(f, gpsData, dailyEditId);
  if(!saved) return;
  if(prevRow && typeof phAfterEdit === "function") phAfterEdit(prevRow, saved);
  // PM sync runs ONCE, on the piece that carries the final status.
  const lastPm = saved.filter(r => String(r.projectCode||"").trim().toLowerCase()==="preventive maintenance").pop();
  if(lastPm && typeof window.pmOnDailySaved==="function") window.pmOnDailySaved(lastPm, !!f.pmFinal, wasNew);
  await _dailyDeviceSync();
  clearDailyDraft(!wasNew);          // v342: see clearDailyDraft
  window._draftToastShown = !wasNew;
  dailyForm = null; dailyEditId = null;
  render();
  const _back = _dlDraftBack(wasNew);
  window.scrollTo({top:0, behavior:'smooth'});
  const days = new Set(saved.map(r=>r.date)).size;
  const projects = new Set(saved.map(r=>r.project)).size;
  const codes = new Set(saved.map(r=>String(r.projectCode||"").trim()).filter(Boolean)).size;
  saveToast((saved.length === 1 ? "Saved \u2713"
    : `Saved \u2713 \u2014 ${projects>1?projects+" projects, ":""}${codes>1?codes+" codes, ":""}${days>1?"each day counted separately: ":""}${_piecesSummary(saved)}`) + _back);
  if(typeof dailyLinkSync === "function" && _dlLinkChanged(prevRow, f)) dailyLinkSync(saved);
  if(wasNew && (emailGetSettings().triggers||[]).includes("daily")){
    saved.forEach(r => _emailBuffer.push(r));
    if(_emailBufferTimer){ clearTimeout(_emailBufferTimer); _emailBufferTimer = null; }
    flushTaskEmailBuffer();                          // one combined email, not one per piece
  }
}
window.saveDailyMulti = saveDailyMulti;
window._writeDailyPieces = _writeDailyPieces;
window._dailyPieceRecords = _dailyPieceRecords;

// Overtime split between projects: one record per project, each with its own
// department and its own share of the clock — the same rule as the Daily Log.
async function _otSaveSplit(isEdit){
  const list = projectList(otForm);
  const slices = dailyPieces(otForm.start, otForm.end, list, otForm.projectAlloc);
  if(!slices) return false;
  const group = "sg_" + Date.now().toString(36) + Math.random().toString(36).slice(2,6);
  for(let i = 0; i < slices.length; i++){
    const sl = slices[i];
    const rec = {...otForm};
    delete rec.id;                                    // see saveDailyMulti: an inherited id overwrote the other piece
    delete rec._allocTyped;
    setProjects(rec, [sl.project]);
    rec.projectCode = recCodeOf(otForm, sl.project); rec.projectCodes = {};   // v281: the piece keeps its project's code
    rec.start = sl.start; rec.end = sl.end;
    if(sl.dayOffset) rec.date = _dateAdd(otForm.date, sl.dayOffset);   // after midnight = next day
    rec.hours = +timeToHrs(sl.start, sl.end).toFixed(4);
    rec.splitGroup = group; rec.splitIndex = i + 1; rec.splitOf = slices.length;
    const _ok = await fbSave("overtime", {
      ...rec,
      dept: _deptKept(projDept(sl.project), rec, "overtime", isEdit && otEditId), day: dayName(rec.date),
      createdBy: state.profile.uid,
      id: (isEdit && i === 0) ? otEditId : undefined,   // LAST
    });
    // v342: a refused write stops here, as in the Daily Log. Nothing saved: the
    // form stays (null). Some parts saved: they are kept, the rest is named.
    if(!_ok){
      if(!i) return null;
      setTimeout(() => toast("\u26a0 " + (slices.length - i) + " of " + slices.length + " parts were NOT saved \u2014 add them again"), 1600);
      return true;
    }
  }
  return true;
}
window._otSaveSplit = _otSaveSplit;

// Device sync after a daily save, shared by the single and the split path.
async function _dailyDeviceSync(){
  // ── Central device sync: if a device was selected and edited, update the devices collection ──
  // v342: only the fields changed on this form are written. The whole buffer used
  // to go out, so an entry left open put back the status, address or model the
  // device had when the form was opened, over what someone set meanwhile.
  const _tch = (window._devEdit && window._devEdit._touched) || {};
  if(dailyForm.deviceSerial && window._devEdit && Object.keys(_tch).length){
    const dev = (state.devices||[]).find(d=>d.serialNumber===dailyForm.deviceSerial);
    if(dev){
      const perms2 = getEmpPermissions(dailyForm.employee||state.profile.employeeName||"");
      const canFull = isAdmin() || perms2.fullDeviceEdit;
      // Basic fields everyone with tracking can update
      const patch = {
        updatedAt: new Date().toISOString(),
        updatedFrom: "daily-log",
        updatedByName: dailyForm.employee||state.profile.employeeName||"",
      };
      // Full-edit fields only if permitted
      ["status","installDate"].concat(canFull ? ["ipAddress","model","vendor","warrantyExp","stack"] : [])
        .forEach(k => { if(_tch[k] && window._devEdit[k] !== undefined) patch[k] = window._devEdit[k]; });
      try{
        const {db, doc, setDoc} = window.__fb;
        await _ackWrite(setDoc(doc(db,"devices",dev.id), patch, {merge:true}));   // v339: offline the write is queued, never awaited
        saveToast("📟 Device updated centrally ✓");
      }catch(e){ // best-effort; the entry is already saved — but say so (v342)
        setTimeout(() => toast("\u26a0 The entry is saved, but the device was NOT updated: " + ((e && e.message) || e)), 1700);
      }
    }
  }
  window._devEdit = null;
}

// v324: one save at a time. A second tap while the first is still writing
// (a slow network on site) used to write the same entry twice.
let _dlSaveBusy = false;
async function _dlOneSave(fn){
  if(_dlSaveBusy){ toast("Saving\u2026 please wait"); return; }
  _dlSaveBusy = true;
  try{
    if(_dlPhotoJob){ toast("Preparing the photos\u2026"); await _dlPhotoJob.catch(()=>{}); if(!dailyForm) return; }   // v342
    return await fn();
  } finally { _dlSaveBusy = false; }
}
function saveDaily(){ return _dlOneSave(_saveDailyRun); }
function saveDailyAndNext(){ return _dlOneSave(_saveDailyAndNextRun); }
// What a new entry's resolution still lacks, or null.
function _dlResErr(r, perms){
  const txt = (r.resolutionText||"").trim();
  if(isAdmin()){
    if(txt.length > 0 && txt.length < 10) return "Resolution description too short (min 10 chars)";
  } else if(perms.resolutionRequired){
    if(txt.length < 10) return "Resolution description required (min 10 chars)";
    if(!r.resolutionImages || r.resolutionImages.length < 1) return "At least 1 resolution photo is required";
    if(!r.workType) return "⚠ Please select a Work Type";
    if(!r.taskStatus) return "⚠ Please select a Task Status";
    if(!r.taskCategory) return "⚠ Please select a Category";
    if(!r.taskSubcategory) return "⚠ Please select a Subcategory";
  }
  return null;
}
async function _saveDailyRun(){
  // Specific validation messages — tell the user exactly what's missing
  if(isEmployee() && !state.profile.employeeName){
    return toast("⚠ Your account has no employee profile — contact your admin");
  }
  if(dailyEditId) editRebase("daily", dailyForm, dailyEditId);      // v342: another person's changes stay
  if(!dailyForm.employee) return toast("⚠ Employee field is empty");
  if(!dailyForm.date)     return toast("⚠ Date is required");
  if(!projectList(dailyForm).length)  return toast("⚠ Please select a Project");
  // Several projects: the hours must be divided between them and must add up
  // to the whole entry. Saving an unbalanced split is what would bill the
  // same hours to two clients.
  {
    const _tot = timeToHrs(dailyForm.start, dailyForm.end) || Number(dailyForm.duration) || 0;
    const _e = projectAllocError(dailyForm, _tot, "hours");
    if(_e) return toast("⚠ " + _e);
    const _ce = dlCodeAllocError(dailyForm);                     // v321: hours split between codes
    if(_ce){ window._dlMoreOpen = true; render(); return toast("⚠ " + _ce); }
    // v334: each project's block — its code split and its required code
    const _pb = dlpCheck(dailyForm, false);
    if(_pb){ dlpShow(_pb.p); return toast("⚠ " + _pb.msg); }
  }
  { const _cm = codeMissingFor(dailyForm, true); if(_cm) return toast(`\u26a0 ${_cm} requires a project code \u2014 choose it under Project Code`); }   // v282
  if(!dailyForm.location) return toast("⚠ Please select a Location");
  if(_dlSameTime(dailyForm)) return toast("⚠ Start and end are the same time \u2014 a visit needs an end after its start");

  // ── Per-employee permission checks ──
  // Admin: resolution photos optional always. Employee: depends on their permission record.
  const perms = getEmpPermissions(dailyForm.employee);

  // Resolution validation for new entries. With several projects EACH one's
  // resolution is held to the same rules, and a failure opens that project's
  // tab so the person sees exactly which piece of work is incomplete.
  if(!dailyEditId){
    const _resErr = r => _dlResErr(r, perms);
    // v332: the same holds for each project code of a split entry.
    resSyncProjects(dailyForm);
    const _units = resUnits(dailyForm);
    const _plist = _units.list;
    if(_plist.length > 1){
      resStash(dailyForm);
      for(const _p of _plist){
        const _e = _resErr(resFor(dailyForm, _p));
        if(_e){ if(_p !== dailyForm.resProj){ resLoad(dailyForm, _p); render(); } return toast((_units.mode === "code" ? "\u{1F516} " + _p : dlpKeyLabel(_p)) + ": " + _e); }
      }
    } else {
      const _e = _resErr(dailyForm);
      if(_e) return toast(_e);
    }
  }

  { const _pe = _dlPartsErr(dailyForm); if(_pe) return toast(_pe); }   // v342
  // Area/Site requirement: if admin enabled it for this employee AND the project has areas,
  // the employee must pick an area and a site.
  if(!isAdmin() && perms.equipmentRequired && dlpMulti(dailyForm)){
    // v334: several projects — each project's own block must name its place
    const _pa = dlpCheck(dailyForm, true);
    if(_pa){ dlpShow(_pa.p); return toast("⚠ " + _pa.msg); }
  } else if(!isAdmin() && perms.equipmentRequired){
    const areas = areasForForm(dailyForm);                 // every chosen project
    if(areas.length > 0){
      // Several areas may be chosen, so the check is on the LIST being empty
      // rather than on one field being blank.
      const chosenAreas = placeList(dailyForm, "area");
      if(!chosenAreas.length) return toast("⚠ Please select an Area (required)");
      // Sites are demanded only where the chosen areas actually have any. An
      // area with no registered sites must not block a legitimate entry.
      const availSites = sitesForForm(dailyForm);
      if(availSites.length > 0 && !placeList(dailyForm, "site").length){
        return toast("⚠ Please select a Site (required)");
      }
    }
  }

  // Strict employee guard: force own name on save (defense in depth)
  // Supervisors may save for their team; plain employees are locked to themselves.
  if(isEmployee() && !isSupervisor()){
    dailyForm.employee = state.profile.employeeName;  // force override (validated above)
  } else if(isSupervisor() && !isHR()){
    // Supervisor: ensure the chosen employee is actually on their team
    const team = myTeamEmployees();
    if(!team.includes(dailyForm.employee)){
      return toast("⚠ You can only log for your team members");
    }
  }

  if(!(await _dlTimeGate(dailyForm, dailyEditId))) return;               // v347
  // ── The same person cannot be in two places at once (v277) ──
  if(!(await _dlOverlapGate(dailyForm, dailyEditId))) return;

  // ── GPS capture (new entries only) ──
  // Admin: GPS never forced. Employee: captured based on permission (but save allowed even if denied)
  let gpsData = {};
  const _ag = dailyForm.arrivalGps;
  if(!dailyEditId && !isAdmin() && perms.gpsRequired && _ag && _ag.lat != null && _ag.lng != null){
    // The fix taken when "Start" was tapped on arrival (v277) is truer proof
    // of presence than one taken later, wherever the entry is saved from.
    gpsData = { gpsLat:_ag.lat, gpsLng:_ag.lng, gpsAccuracy:_ag.acc||0, gpsAt:dailyForm.arrivedAt||"", gpsSource:"arrival" };
  } else if(!dailyEditId && !isAdmin() && perms.gpsRequired){
    toast("📡 Capturing GPS location...");
    const _f0 = dailyForm, gps = await captureGPS();
    // v370: finding the position takes up to ten seconds. An older entry opened
    // meanwhile was saved in its place, with today's position on it, as "Saved \u2713".
    if(dailyForm !== _f0) return toast("\u26a0 NOT saved \u2014 the form was changed while the location was being found. Press Save again on the entry you want");
    if(gps.denied){
      gpsData = { gpsDenied: gps.reason || "Location denied" };
      saveToast("⚠ Location unavailable — entry saved with 'GPS denied' note");
    } else {
      gpsData = { gpsLat: gps.lat, gpsLng: gps.lng, gpsAccuracy: gps.accuracy };
    }
  }

  // v321: earlier entries of a linked work item that are not stamped yet
  if(dailyForm._wiStamp && dailyForm._wiStamp.length) await _dlStampThread(dailyForm.threadId, dailyForm._wiStamp);
  // Several projects: each becomes its own entry. Handled apart so the single
  // path below is left exactly as it has always been.
  if(projectList(dailyForm).length > 1 || isOvernight(dailyForm) || dlCodeSplitOn(dailyForm)) return await saveDailyMulti(gpsData);

  if(typeof phSplitForm === "function") await phSplitForm(dailyForm);   // v341: see saveDailyMulti
  // Auto-assign entry number for new entries only
  const entryNoToSave = dailyEditId ? undefined : getNextDailyEntryNo();
  const savedRecord = {
    ...dailyForm,
    duration:+_dlHours(dailyForm).toFixed(4),   // v370
    dept:_deptKept(projDept(dailyForm.project), dailyForm, "daily", dailyEditId),
    ...(entryNoToSave ? {entryNo: entryNoToSave} : {}),
    // Material consumption, sanitised: the spread above would persist blank
    // lines and string quantities. Each line keeps its OWN price so a later
    // catalogue change never rewrites a historical job cost.
    partsUsed: _dlCleanParts(dailyForm.partsUsed),
  };
  ["_wiStamp","codeList","codeAlloc","_codeTyped","projBlocks"].forEach(k => delete savedRecord[k]);   // v321: form state, not data
  const isNewDailyEntry = !dailyEditId;
  // New work enters the review queue. A reviewer's OWN entry is auto-approved
  // (nobody reviews themselves), and re-saving a RETURNED entry resubmits it —
  // which is precisely what acting on the reviewer's note means.
  const _prevRow  = dailyEditId ? (state.daily||[]).find(x=>x.id===dailyEditId) : null;
  const _selfRev  = (isAdmin()||isHR()) && !canApprove({employee: savedRecord.employee});
  const _apprNext = _selfRev ? APPR.APPROVED
                  : (isNewDailyEntry || !_prevRow || isRejectedAppr(_prevRow)) ? APPR.SUBMITTED
                  : (_prevRow.approval || "");   // v339: stored state carried forward unchanged, as rules v70 expect
  if(!(await fbSave("daily",{
    id:dailyEditId||undefined,
    ..._withoutId(savedRecord),
    approval:_apprNext,
    approvalNote: _apprNext===APPR.SUBMITTED ? "" : ((_prevRow&&_prevRow.approvalNote)||""),
    createdBy:state.profile.uid,
    ...gpsData,
  }))) return;   // v339: a refused write keeps the form (fbSave has said why)
  if(_prevRow && typeof phAfterEdit === "function") phAfterEdit(_prevRow, [savedRecord]);

  // ── PM sync: a "Preventive Maintenance"-coded entry advances the Maintenance tab ──
  if(String(savedRecord.projectCode||"").trim().toLowerCase()==="preventive maintenance"
     && typeof window.pmOnDailySaved==="function"){
    window.pmOnDailySaved(savedRecord, !!dailyForm.pmFinal, isNewDailyEntry);
  }

  await _dailyDeviceSync();

  clearDailyDraft(!isNewDailyEntry); // MUST run BEFORE render(): otherwise the
  window._draftToastShown=!isNewDailyEntry;     // re-render finds the old draft and restores it
  dailyForm=null;dailyEditId=null;
  render();
  window.scrollTo({top:0, behavior:'smooth'});   // fresh blank form, back at Employee
  saveToast("Saved ✓" + _dlDraftBack(isNewDailyEntry));
  // WhatsApp stays manual (📲 button per row).
  // Email logic:
  //  - If a "Save & Add" sequence is in progress, this entry is the FINAL one:
  //    add it to the buffer and send ONE combined email for all employees now.
  //  - Otherwise, send a single auto-email for just this entry.
  if(isNewDailyEntry && (emailGetSettings().triggers||[]).includes("daily")){
    if(_emailBuffer.length > 0){
      _emailBuffer.push(savedRecord);          // include this last employee
      if(_emailBufferTimer){ clearTimeout(_emailBufferTimer); _emailBufferTimer = null; }
      flushTaskEmailBuffer();                  // combined email, immediately
    } else {
      autoSendTaskEmail(savedRecord);          // single-entry email
    }
  }
  // A visit for a request or task moves it on (v277). The entry is already
  // saved; this never blocks or undoes it. Re-saving an old entry to fix a
  // typo must not re-close a request someone has since reopened, so an edit
  // moves things only when its status or its link actually changed.
  if(typeof dailyLinkSync === "function" && _dlLinkChanged(_prevRow, savedRecord)) dailyLinkSync([savedRecord]);
}
async function _saveDailyAndNextRun(){
  if(!dailyForm.employee||!dailyForm.project||!dailyForm.date)return toast("Required: Employee, Date, Project");
  if(!dailyForm.location)return toast("Location is required");
  if(_dlSameTime(dailyForm)) return toast("⚠ Start and end are the same time \u2014 a visit needs an end after its start");
  // Resolution validation (photos optional for Admin). v332: an entry split
  // between project codes has a resolution per code, and each is checked;
  // the first one missing opens its tab.
  resSyncProjects(dailyForm);
  {
    // v334: an entry on several projects has a resolution per project (and
    // per code of a project split between codes): each is checked the same way.
    const _u = resUnits(dailyForm);
    const _tabs = _u.list.length > 1;
    const _units = _tabs ? _u.list : [null];
    if(_tabs) resStash(dailyForm);
    for(const _c of _units){
      const _r = _c == null ? dailyForm : resFor(dailyForm, _c);
      const _pre = _c == null ? "" : (_u.mode === "code" ? "\u{1F516} " + _c : dlpKeyLabel(_c)) + ": ";
      const _open = () => { if(_c != null && _c !== dailyForm.resProj){ resLoad(dailyForm, _c); render(); } };
      // v347: the same rule as Add Entry. This button asked for a text and a photo
      // also where the form itself says "Optional", and let a missing status through.
      const _re = _dlResErr(_r, getEmpPermissions(dailyForm.employee));
      if(_re){ _open(); return toast(_pre + _re); }
    }
  }
  if(isEmployee()) return toast("Use Save for single entry");
  { const _pe = _dlPartsErr(dailyForm); if(_pe) return toast(_pe); }   // v342
  // v334: an entry on several projects is saved one record per project (and
  // per code), exactly as Save does it, and the projects, their blocks and the
  // hours stay on the form for the next person.
  // v324: an entry split between project codes is saved one record per code,
  // exactly as Save does it, and the codes and hours stay on the form for the
  // next person. Its hours must add up first, as with Save.
  {
    const _ce = dlCodeAllocError(dailyForm);
    if(_ce){ window._dlMoreOpen = true; render(); return toast("⚠ " + _ce); }
  }
  // The save-and-next path must enforce the same split rule as plain Save, or
  // it becomes the way an unbalanced entry reaches the ledger.
  {
    const _tot = timeToHrs(dailyForm.start, dailyForm.end) || Number(dailyForm.duration) || 0;
    const _e = projectAllocError(dailyForm, _tot, "hours");
    if(_e) return toast("⚠ " + _e);
  }
  { const _cm = codeMissingFor(dailyForm, true); if(_cm) return toast(`\u26a0 ${_cm} requires a project code \u2014 choose it under Project Code`); }   // v282
  {
    const _pb = dlpCheck(dailyForm, !isAdmin() && getEmpPermissions(dailyForm.employee).equipmentRequired);
    if(_pb){ dlpShow(_pb.p); return toast("⚠ " + _pb.msg); }
  }
  if(!(await _dlTimeGate(dailyForm, null))) return;                      // v347
  if(!(await _dlOverlapGate(dailyForm, null))) return;
  // A night shift is saved one day at a time here too, so a crew entered with
  // Save & Next is counted exactly like a person entered with Save. An entry
  // split between project codes takes the same path (v324).
  if(isOvernight(dailyForm) || dlCodeSplitOn(dailyForm) || projectList(dailyForm).length > 1){
    if(dailyForm._wiStamp && dailyForm._wiStamp.length) await _dlStampThread(dailyForm.threadId, dailyForm._wiStamp);
    if(typeof phSplitForm === "function") await phSplitForm(dailyForm);   // v341: the next person's entry points to the same photos
    const saved = await _writeDailyPieces(dailyForm, {}, null);
    if(!saved) return;
    if(typeof dailyLinkSync === "function") dailyLinkSync(saved);
    if((emailGetSettings().triggers||[]).includes("daily")) saved.forEach(r => bufferTaskEmail(r));
    const savedEmp = dailyForm.employee;
    await _dlNextSync(saved);
    dailyForm = { ...dailyForm, employee: "", pmFinal: false };
    saveDailyDraft();
    render();
    window.scrollTo({top:0, behavior:'smooth'});
    const _nc = new Set(saved.map(r => String(r.projectCode||"").trim()).filter(Boolean)).size;
    const _np = new Set(saved.map(r => r.project)).size;
    saveToast(`Saved for ${savedEmp} \u2713 \u2014 ${_np > 1 ? _np + " projects, " : ""}${_nc > 1 ? _nc + " codes, " : ""}${_piecesSummary(saved)} \u2014 same task ready for next employee`);
    return;
  }
  // Save first
  if(dailyForm._wiStamp && dailyForm._wiStamp.length) await _dlStampThread(dailyForm.threadId, dailyForm._wiStamp);
  if(typeof phSplitForm === "function") await phSplitForm(dailyForm);   // v341
  const entryNoNext = getNextDailyEntryNo();
  const recordForEmail = {
    ...dailyForm,
    duration:+timeToHrs(dailyForm.start,dailyForm.end).toFixed(4),
    dept:projDept(dailyForm.project),
    entryNo: entryNoNext,
  };
  ["_wiStamp","codeList","codeAlloc","_codeTyped","projBlocks"].forEach(k => delete recordForEmail[k]);   // v321
  // v341: blank material lines and typed quantities, cleaned as Save does
  recordForEmail.partsUsed = _dlCleanParts(dailyForm.partsUsed);
  // v341: a refused write keeps the form and the person's name on it, as Save
  // does; it used to say "Saved" and clear the name all the same.
  if(!(await fbSave("daily",{
    id:undefined,
    ..._withoutId(recordForEmail),
    approval: ((isAdmin()||isHR()) && !canApprove({employee: recordForEmail.employee})) ? APPR.APPROVED : APPR.SUBMITTED,
    createdBy:state.profile.uid,
  }))) return;
  if(typeof dailyLinkSync === "function") dailyLinkSync([recordForEmail]);
  // Accumulate this entry for a SINGLE combined email (all employees on the task).
  // A debounce timer fires the email a few seconds after the last "Save & Add".
  if((emailGetSettings().triggers||[]).includes("daily")){
    bufferTaskEmail(recordForEmail);
  }
  // SAME TASK, ANOTHER EMPLOYEE: keep EVERYTHING the user filled —
  // date/time/project/location/area/site, equipment/device, the full
  // Resolution (work type, status, category, subcategory, text, photos)
  // and notes. Only the employee is cleared for the next person.
  const savedEmp = dailyForm.employee;
  await _dlNextSync([recordForEmail]);   // device-edit buffer applies to the saved entry only
  dailyForm = { ...dailyForm, employee: "", pmFinal: false };
  saveDailyDraft();   // carried task survives even a sudden reload
  render();
  // Scroll back to the top of the form so the user clearly sees the fresh entry
  window.scrollTo({top:0, behavior:'smooth'});
  saveToast(`Saved for ${savedEmp} ✓ — same task ready for next employee`);
}

// v342: "Save & next person" did not send the device changes typed on the form
// (it threw them away although the form says they are sent), nor close the
// maintenance round when "Final log" was ticked. Both now happen with the first
// person of the crew, once: the tick is not carried to the next person.
async function _dlNextSync(recs){
  const pm = recs.filter(r => String(r.projectCode||"").trim().toLowerCase()==="preventive maintenance").pop();
  if(pm && dailyForm.pmFinal && typeof window.pmOnDailySaved==="function") window.pmOnDailySaved(pm, true, true);
  await _dailyDeviceSync();
}

// ── Combined email buffer for "Save & Add for Another Employee" ──
// Collects entries, then sends ONE email listing all employees after a pause.
let _emailBuffer = [];
let _emailBufferTimer = null;
function bufferTaskEmail(record){
  const _es = emailGetSettings();
  if(!_es.enabled || !_es.autoSend) return;      // v342: nothing is queued (or promised) while e-mail is off
  _emailBuffer.push(record);
  if(_emailBufferTimer) clearTimeout(_emailBufferTimer);
  // Fallback: if the user never presses the final "Add Entry", send the
  // combined email automatically 60s after the last "Save & Add".
  _emailBufferTimer = setTimeout(flushTaskEmailBuffer, 60000);
  // v324: a split entry is several records of one person; count people
  const _ppl = new Set(_emailBuffer.map(e => e.employee).filter(Boolean)).size;
  toast(`📧 ${_ppl} employee(s) queued — press "Add Entry" for the last one to send the combined email`);
}
async function flushTaskEmailBuffer(){
  if(_emailBuffer.length === 0) return;
  const entries = _emailBuffer.slice();
  _emailBuffer = [];
  if(_emailBufferTimer){ clearTimeout(_emailBufferTimer); _emailBufferTimer = null; }

  const s = emailGetSettings();
  if(!s.enabled || !s.autoSend) return;
  if(!s.serviceId || !s.templateId || !s.publicKey) return;
  // v342: the e-mail library loads on first use (below); stopping here because it is not loaded yet meant no e-mail ever left.
  const recipients = resolveEmailRecipients();
  if(recipients.length === 0) return;

  // Build a combined body: shared task details + list of all employees
  const first = entries[0];
  const names = [...new Set(entries.map(e=>e.employee).filter(Boolean))];   // v324: once each, a split entry is several records
  const combined = { ...first, employee: names.join(", ") };
  // v324: one person's entry split between codes (or over midnight) is several
  // records; the e-mail shows the whole visit, not its first part.
  const mine = entries.filter(e => e.employee === first.employee);
  if(mine.length > 1){
    combined.start = mine[0].start; combined.end = mine[mine.length - 1].end;
    combined.duration = +mine.reduce((s, e) => s + (Number(e.duration) || 0), 0).toFixed(4);
    // v332: each code has its own description now; the e-mail gives every
    // code with what was done under it, instead of only the first code's.
    const _codes = [...new Set(mine.map(e => String(e.projectCode||"").trim()).filter(Boolean))];
    // v370: an entry on several projects was e-mailed as all its hours on the first
    // one, with the first one's text; the others were not in the e-mail at all.
    const _projs = [...new Set(mine.map(e => String(e.project||"").trim()).filter(Boolean))];
    if(_projs.length > 1){
      const _of = p => mine.filter(e => String(e.project||"").trim() === p);
      combined.project = _projs.map(p => `${p} (${fmtHM(_of(p).reduce((s, e) => s + (Number(e.duration) || 0), 0))})`).join(", ");
      combined.dept = [...new Set(mine.map(e => String(e.dept||"").trim()).filter(Boolean))].join(", ");
      const _parts = {};
      mine.forEach(e => { const k = [e.project, e.projectCode].map(x => String(x||"").trim()).filter(Boolean).join(" \u203A "), t = String(e.resolutionText||"").trim(); if(t && !_parts[k]) _parts[k] = t; });
      combined.resolutionText = Object.keys(_parts).map(k => `[${k}] ${_parts[k]}`).join("\n");
    } else if(_codes.length > 1){
      combined.projectCode = _codes.join(", ");
      const _txt = c => String((mine.find(e => String(e.projectCode||"").trim() === c && String(e.resolutionText||"").trim()) || {}).resolutionText || "").trim();
      const _all = _codes.map(_txt);
      if(new Set(_all.filter(Boolean)).size > 1)
        combined.resolutionText = _codes.map((c, i) => _all[i] ? `[${c}] ${_all[i]}` : "").filter(Boolean).join("\n");
    }
  }
  const body = buildEmailBodyAuto(combined);

  try{
    if(typeof emailjs==="undefined") await loadLib("emailjs");
    emailjs.init({publicKey:s.publicKey});
    let sent = 0;
    for(const r of recipients){
      await emailjs.send(s.serviceId, s.templateId, {
        subject: s.subject || "New Task — EJAF Operations",
        message: body,
        to_email: r.email,
      });
      sent++;
    }
    toast(`📧 Combined email (${names.length} employees) sent to ${sent} recipient${sent>1?'s':''}`);
  }catch(e){
    toast("Auto-email failed: " + (e.text||e.message||"check setup"));
  }
}
window.flushTaskEmailBuffer = flushTaskEmailBuffer;

// ═══ RESOLUTION IMAGE HANDLERS ═══
// v342: preparing photos takes seconds on a phone. They go to the project (or
// code) tab they were picked on, even if another tab is open by then, and Save
// waits for them (_dlOneSave) instead of saving the entry without them.
let _dlPhotoJob = null;
function handleResolutionImages(fileList){
  const p = _dlAddPhotos(fileList).finally(() => { if(_dlPhotoJob === p) _dlPhotoJob = null; });
  return (_dlPhotoJob = p);
}
async function _dlAddPhotos(fileList){
  if(!fileList || fileList.length === 0) return;
  const form = dailyForm, tab = form.resProj || "";
  const current = (form.resolutionImages || []).slice(), had = current.length;
  const remaining = 3 - current.length;
  if(remaining <= 0){
    toast("Maximum 3 images reached. Remove one first.");
    return;
  }
  const filesToProcess = Array.from(fileList).slice(0, remaining);
  toast(`Compressing ${filesToProcess.length} image(s)...`);
  try{
    for(const file of filesToProcess){
      // Reject files over 10MB raw (would be too slow to compress on phone)
      if(file.size > 10 * 1024 * 1024){
        toast(`${file.name} too large (max 10MB)`); continue;
      }
      const base64 = await compressImage(file, 1024, 0.6);
      const sizeKB = base64SizeKB(base64);
      if(sizeKB > 500){
        toast(`Image too large after compression (${sizeKB} KB). Skipped.`); continue;
      }
      current.push({ data: base64, sizeKB, addedAt: new Date().toISOString() });
    }
    if(dailyForm !== form) return toast("\u26a0 The photos were not added \u2014 the entry they were for is no longer on the form");
    const fresh = current.slice(had);
    const put = o => { o.resolutionImages = (o.resolutionImages || []).concat(fresh).slice(0, 3); };
    if((form.resProj || "") === tab) put(form);
    else if(form.projRes && form.projRes[tab]) put(form.projRes[tab]);
    else put(form);                                   // that project or code was removed meanwhile
    // Clear file input
    const inp = document.getElementById('resImageInput');
    if(inp) inp.value = '';
    render();
    scheduleDailyDraft();                             // the draft was written before they were ready
    // v326: the new thumbnails can land under the pinned Save bar; bring the
    // photo box fully into view above it.
    try{ setTimeout(()=>{ const ph = document.querySelector("#content .rs-sec.k-photos"); if(ph && typeof sbReveal==="function") sbReveal(ph); }, 60); }catch(_){}
    toast(`✓ ${current.length} image(s) ready`);
  }catch(e){
    console.error(e);
    toast("Image processing failed: " + e.message);
  }
}

async function removeResolutionImage(index){
  if(!isAdmin()){
    toast("Only Admin can remove resolution images");
    return;
  }
  if(!await uiConfirm("Remove this resolution image?")) return;
  const arr = dailyForm.resolutionImages || [];
  arr.splice(index, 1);
  dailyForm.resolutionImages = arr;
  render();
  toast("Image removed");
}

// Remove a resolution image from a SAVED record (admin-only, for space cleanup)
async function deleteResolutionImageFromRecord(recordId, imageIndex){
  if(!isAdmin()){
    toast("Only Admin can delete resolution images from records");
    return;
  }
  if(!await uiConfirm(`Permanently remove image ${imageIndex+1} from this record?\nThis cannot be undone.`)) return;
  const rec = state.daily.find(r => r.id === recordId);
  if(!rec) return toast("Record not found");
  const imgs = (rec.resolutionImages || []).slice();
  const [cut] = imgs.splice(imageIndex, 1);
  if(!(await fbSave("daily", { ...rec, id: recordId, resolutionImages: imgs }))) return;
  if(cut && cut.pid && typeof phDrop === "function") phDrop([cut.pid], imgs.some(x => x && x.pid === cut.pid) ? [] : [recordId]);   // v341
  toast(`Image removed. Record now has ${imgs.length} image(s).`);
  return true;   // v344: the entry's window closes only when the photo is gone (Cancel closed it too, and the question came twice)
}

// View resolution details in a modal overlay
function viewResolution(recordId){
  const r = state.daily.find(x => x.id === recordId);
  if(!r) return toast("Record not found");
  if(typeof seenAdd==="function") seenAdd("daily", recordId);   // v343: Last opened
  const imgs = r.resolutionImages || [];
  const txt = r.resolutionText || "";
  const overlay = document.createElement('div'); overlay.className = "res-ov";   // v344: × looked for this window by its style text, which the browser rewrites, so it did nothing
  overlay.style.cssText = "position:fixed;inset:0;background:rgba(var(--r0F2347,15,35,71),0.85);z-index:9999;display:flex;align-items:center;justify-content:center;padding:20px";
  overlay.onclick = (e) => { if(e.target === overlay) overlay.remove(); };
  overlay.innerHTML = `
    <div style="background:var(--card);border-radius:16px;max-width:700px;width:100%;max-height:90vh;overflow-y:auto;padding:0;box-shadow:0 24px 64px rgba(0,0,0,0.4)">
      <div style="background:linear-gradient(135deg,var(--t1B3A6B,#1B3A6B) 0%,var(--t2E5FA3,#2E5FA3) 100%);color:white;padding:16px 20px;border-radius:16px 14px 0 0;display:flex;justify-content:space-between;align-items:center">
        <div>
          <div style="font-size:11px;letter-spacing:2px;color:var(--acc,#C9A84C);font-weight:700">RESOLUTION</div>
          <div style="font-size:16px;font-weight:700;margin-top:2px">${escapeHtml(r.employee||"")} · ${fmtDate(r.date)}</div>
          <div style="font-size:12px;opacity:0.85;margin-top:2px">${escapeHtml(r.project||"")}</div>
        </div>
        <button onclick="this.closest('.res-ov').remove()" style="background:rgba(255,255,255,0.15);border:1px solid rgba(255,255,255,0.3);color:white;width:32px;height:32px;border-radius:50%;cursor:pointer;font-size:18px;font-weight:700">×</button>
      </div>
      <div style="padding:20px">
        ${(r.workType||r.taskStatus||r.taskCategory||r.taskSubcategory||r.area||r.site) ? `
          <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:16px">
            ${r.workType?`<span style="background:var(--tE8EAF6,#E8EAF6);color:var(--t3949AB,#3949AB);padding:4px 10px;border-radius:12px;font-size:11px;font-weight:700">🧭 ${escapeHtml(r.workType)}</span>`:''}
            ${r.taskStatus?`<span style="background:${statusBg(r.taskStatus)};color:${statusColor(r.taskStatus)};padding:4px 10px;border-radius:12px;font-size:11px;font-weight:700">📊 ${escapeHtml(r.taskStatus)}</span>`:''}
            ${r.taskCategory?`<span style="background:#FCE4EC;color:#C2185B;padding:4px 10px;border-radius:12px;font-size:11px;font-weight:700">🗂️ ${escapeHtml(r.taskCategory)}${r.taskSubcategory?' › '+escapeHtml(r.taskSubcategory):''}</span>`:''}
            ${r.area?`<span style="background:#E8F5E9;color:#2E7D32;padding:4px 10px;border-radius:12px;font-size:11px;font-weight:700">🗺️ ${escapeHtml(r.area)}</span>`:''}
            ${r.site?`<span style="background:var(--tE3F2FD,#E3F2FD);color:var(--s1565C0,#1565C0);padding:4px 10px;border-radius:12px;font-size:11px;font-weight:700">📍 ${escapeHtml(r.site)}</span>`:''}
          </div>
        ` : ''}
        ${(()=>{ const b=apprBadge(r); if(!b) return "";
          const note = isRejectedAppr(r)&&r.approvalNote
            ? `<div style="font-size:var(--f-sm);color:var(--danger);margin-top:5px;line-height:1.55">↩ ${escapeHtml(r.approvalNote)}${r.approvalBy?` — ${escapeHtml(r.approvalBy)}`:""}</div>` : "";
          return `<div style="margin:0 0 10px">${b}${note}</div>`; })()}
        ${(()=>{   // ═══ WORK ITEM JOURNEY — this entry's place in the job's history ═══
          try{
            const all=(state.daily||[]).filter(x=>(x.project||"")===(r.project||"")&&(x.area||"")===(r.area||"")&&(x.site||"")===(r.site||""));
            const w=buildWorkItems(all).find(x=>x.entries.some(e=>e.id===r.id));
            if(!w||w.visits<2) return "";
            const idx=w.entries.findIndex(e=>e.id===r.id)+1;
            return `<div style="margin:0 0 14px;background:var(--tF7F9FF,#F7F9FF);border:1px solid var(--tDCE6F7,#DCE6F7);border-radius:8px;padding:10px 12px">
              <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px">
                <span style="font-size:10px;font-weight:700;color:var(--t1B3A6B,#1B3A6B);letter-spacing:.4px">🧵 WORK ITEM · VISIT ${idx}/${w.visits}</span>
                <span style="font-size:10px;background:${statusBg(w.closed?"done":w.status)};color:${statusColor(w.closed?"done":w.status)};padding:2px 9px;border-radius:8px;font-weight:700">${escapeHtml(w.status)}</span>
                <span style="font-size:10px;color:var(--t7A8AA0,#7A8AA0)">${fmtHM(w.hours)} total</span>
              </div>
              <div style="display:flex;align-items:center;gap:0;flex-wrap:wrap">
                ${w.timeline.map((t,i)=>`${i?`<span style="color:var(--tB8C6DC,#B8C6DC);margin:0 5px;font-size:11px">→</span>`:""}<span title="${escapeHtml(t.by)}" style="font-size:10px;background:var(--card);border:1px solid var(--tDCE6F7,#DCE6F7);color:var(--t1B3A6B,#1B3A6B);padding:3px 9px;border-radius:8px;font-weight:700">${escapeHtml(t.status)} <span style="color:var(--t8A9AB0,#8A9AB0);font-weight:500">${fmtDate(t.date)}</span></span>`).join("")}
              </div>
            </div>`;
          }catch(e){ return ""; }
        })()}
        ${txt ? `
          <div style="margin-bottom:16px">
            <div style="font-size:11px;color:#7F6000;font-weight:700;letter-spacing:1px;text-transform:uppercase;margin-bottom:6px">📋 Description</div>
            <div style="background:#FFFEF7;border-left:3px solid #C9A84C;padding:12px 14px;border-radius:8px;font-size:13px;line-height:1.7;color:var(--t1A202C,#1A202C);white-space:pre-wrap">${escapeHtml(txt)}</div>
          </div>
        ` : ''}
        ${imgs.length > 0 ? `
          <div>
            <div style="font-size:11px;color:var(--t1B3A6B,#1B3A6B);font-weight:700;letter-spacing:1px;text-transform:uppercase;margin-bottom:8px">📷 Photos (${imgs.length})</div>
            <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:10px">
              ${imgs.map((img,idx)=>`
                <div style="border:2px solid var(--tE0E6ED,#E0E6ED);border-radius:8px;overflow:hidden;background:var(--tF7FAFC,#F7FAFC)">
                  <img src="${img.data}" style="width:100%;height:auto;display:block;cursor:pointer" onclick="phOpenDaily(${jsArg(recordId)},${idx})" alt="Photo ${idx+1}">
                  <div style="padding:5px 8px;background:var(--t1B3A6B,#1B3A6B);color:white;font-size:10px;font-weight:600;display:flex;justify-content:space-between;align-items:center">
                    <span>📷 ${idx+1} · ${img.sizeKB||base64SizeKB(img.data)} KB</span>
                    ${isAdmin() ? `<button onclick="deleteResolutionImageFromRecord(${jsArg(recordId)},${idx}).then(ok=>{ if(ok) this.closest('.res-ov').remove(); })" style="background:#C53030;color:white;border:none;padding:2px 6px;border-radius:4px;cursor:pointer;font-size:10px;font-weight:700" title="Admin: Delete">×</button>` : ''}
                  </div>
                  ${phCap(img) ? `<div class="phc-ro" style="padding:8px 10px" dir="${textIsRtl(phCap(img)) ? "rtl" : "ltr"}">${escapeHtml(phCap(img))}</div>` : ""}
                </div>
              `).join("")}
            </div>
          </div>
        ` : ''}
      </div>
    </div>
  `;
  document.body.appendChild(overlay);
}
window.viewResolution = viewResolution;

// Bulk-purge resolution images older than N months (Admin only)
async function purgeResolutionImagesCustom(){
  if(!isAdmin()) return toast("Admin only");
  const from = document.getElementById("purgeFrom")?.value || "";
  const to   = document.getElementById("purgeTo")?.value   || "";
  const proj = document.getElementById("purgeProject")?.value || "";
  if(!from && !to && !proj){
    return toast("Select at least a date range or project");
  }
  const candidates = state.daily.filter(r => {
    if((r.resolutionImages||[]).length === 0) return false;
    if(from && (r.date||"") < from) return false;
    if(to   && (r.date||"") > to)   return false;
    if(proj && r.project !== proj)  return false;
    return true;
  });
  if(candidates.length === 0){
    return toast("No matching records with images found");
  }
  const desc = [
    from||to ? `Period: ${from||"start"} → ${to||"today"}` : "",
    proj ? `Project: ${proj}` : ""
  ].filter(Boolean).join("\n");
  if(!await uiConfirm(`Purge images from ${candidates.length} record(s)?\n${desc}\n\nText descriptions will be kept.\nThis cannot be undone.`)) return;
  const cleaned = [];   // v341: their full photos go too, unless another entry shows them
  const r = await runBulk("purge-images", candidates, async rec => { await bulkMust(fbSave("daily", { ...rec, id: rec.id, resolutionImages: [] })); cleaned.push(rec); }, "Cleaning");
  if(!r) return;
  if(typeof phDrop === "function") await phDrop([].concat(...cleaned.map(phPidsOf)), cleaned.map(x => x.id));
  toast(`✓ Cleaned ${r.done} record(s) — space freed` + (r.failed ? ` · ${r.failed} failed, try again` : ""));
}
window.purgeResolutionImagesCustom = purgeResolutionImagesCustom;
// ═══ TWO PEOPLE, ONE ENTRY (v342) ═════════════════════════════════════════
// A save writes the whole record. An entry left open on one phone while HR
// corrected or priced it on another therefore wiped the other person's change
// without a word. The form now remembers the record as it was opened: what this
// person did not touch, and somebody else changed meanwhile, is taken from the
// record as it stands before the save. Fields that only make sense together
// (project with its places and code, the date with its times) go together;
// where both changed the same thing, the last save wins as before.
const EDIT_GROUPS = [
  ["project","projects","projectAlloc","projectCode","projectCodes","dept","area","areas","site","sites","deviceSerial","pmFinal"],
  ["date","dateTo","start","end","duration","hours","day","days","perDiem","type","kind","from","to","halfPart","startTime","endTime"],
  ["location","locations"], ["taskCategory","taskSubcategory"], ["threadId","requestId","taskId"], ["splitGroup","splitIndex","splitOf"]];
const _editBase = {};
const _ebStr = v => JSON.stringify(v === undefined ? null : v);
// Called once the form is on screen: rendering fills in a few defaults itself.
function rowOpened(col, rec, form){
  if(rec && rec.id && typeof seenAdd==="function") seenAdd(col, rec.id);   // v343: Last opened
  if(rec && form) _editBase[col] = {id:rec.id, rec:JSON.parse(JSON.stringify(rec)), form:JSON.parse(JSON.stringify(form))};
}
// Brings other people's changes into the form. Returns how many fields came in.
function editRebase(col, form, id){
  const b = _editBase[col], cur = (state[col]||[]).find(x => x.id === id);
  if(!form || !id || !b || b.id !== id || !cur) return 0;
  const skip = new Set(["id","approval","approvalNote","createdBy","projRes","resProj","resMode","projBlocks","_allocTyped"]);
  if(form.resProj) RES_FIELDS.forEach(k => skip.add(k));        // an old shared entry: its resolutions are in tabs
  const grouped = new Set([].concat(...EDIT_GROUPS));
  const keys = new Set(Object.keys(cur).concat(Object.keys(b.rec)).filter(k => !grouped.has(k)));
  let n = 0;
  EDIT_GROUPS.concat([...keys].map(k => [k])).forEach(g => {
    const ks = g.filter(k => !skip.has(k));
    const theirs = ks.filter(k => _ebStr(cur[k]) !== _ebStr(b.rec[k]));
    if(!theirs.length || ks.some(k => _ebStr(form[k]) !== _ebStr(b.form[k]))) return;
    theirs.forEach(k => {
      if(cur[k] === undefined) delete form[k]; else form[k] = JSON.parse(JSON.stringify(cur[k]));
      b.rec[k] = cur[k]; b.form[k] = form[k]; n++;
    });
  });
  return n;
}
Object.assign(window, {rowOpened, editRebase});
// After an edit is saved the new entry that was being written is on the form
// again: the message says so. Empty text when there was none.
function _dlDraftBack(wasNew){
  window._draftToastShown = false;
  return (!wasNew && dailyForm && !dailyEditId && _dlFormHasContent(dailyForm)) ? " \u2014 the new entry you were writing is back on the form" : "";
}
function editDaily(id){
  const r=state.daily.find(x=>x.id===id);
  if(r){
    // v342: a new entry half written is kept as it is now; it comes back on the
    // form when this edit is saved or cancelled. It used to be lost on Update.
    if(!dailyEditId && dailyForm && !_dlAside.has(dailyForm) && _dlFormHasContent(dailyForm)){ clearTimeout(_draftTimer); saveDailyDraft(); }
    dailyForm={
      ...r,
      location:r.location||"",
      resolutionText:r.resolutionText||"",
      resolutionImages:(r.resolutionImages||[]).map(p=>p&&typeof p==="object"?{...p}:p),   // v341: a copy — removing a photo on the form changed the saved entry on screen before Save (v348: each photo too, for its comment)
      deviceSerial:r.deviceSerial||"",
      dateAuto:false,          // v342: a saved entry's date is never "today by default" (see editOT)
    };
    dailyEditId=id;
    // An entry saved before resolutions were per project holds ONE resolution
    // for several projects. Opening it gives every project a copy of that text,
    // so saving it again never leaves any project with an empty description.
    if(projectList(dailyForm).length > 1 && !dailyForm.resProj){
      const shared = {}; RES_FIELDS.forEach(k => { shared[k] = dailyForm[k]; });
      dailyForm.projRes = {};
      projectList(dailyForm).forEach(p => { dailyForm.projRes[p] = JSON.parse(JSON.stringify(shared)); });
      dailyForm.resProj = projectList(dailyForm)[0];
    }
    // Pre-load the device edit buffer if this entry references a device
    if(r.deviceSerial){ window._loadDeviceEdit(r.deviceSerial); } else { window._devEdit = null; }
    render();
    rowOpened("daily", r, dailyForm);
    window.scrollTo(0,0);
  }
}
async function delDaily(id){ await deleteWithUndo("daily", id, "Entry deleted"); }
// v347: with the device box emptied too. A status set on the cancelled form was
// sent to the device of the entry that came back on the form.
function cancelDaily(){dailyForm=null;dailyEditId=null;window._devEdit=null;render();}
Object.assign(window,{
  saveDaily,saveDailyAndNext,editDaily,delDaily,cancelDaily,
  handleResolutionImages, removeResolutionImage,
  deleteResolutionImageFromRecord
});
Object.defineProperty(window,'dailyForm',{get:()=>dailyForm,set:v=>dailyForm=v});
Object.defineProperty(window,'dailyLocFilter',{get:()=>dailyLocFilter,set:v=>dailyLocFilter=v});
Object.defineProperty(window,'dailyFilter',{get:()=>dailyFilter,set:v=>dailyFilter=v});
Object.defineProperty(window,'dailyProjFilter',{get:()=>dailyProjFilter,set:v=>dailyProjFilter=v});
Object.defineProperty(window,'dailyEntryNo',{get:()=>dailyEntryNo,set:v=>dailyEntryNo=v});

// ═══ v284 · Drafts for Overtime and Travel ════════════════════════════════
// The Daily Log has kept a half-written entry since v278; Overtime and Travel
// lost theirs to a reload, a phone call or a crash. They now work the same
// way: while a NEW entry is typed it is kept on this device; the next time
// the app opens the form still starts empty and offers the unsaved entry —
// Restore or Discard — but only to the person who wrote it. Saving clears it.
const FORM_DRAFTS = {
  ot:{key:"girek-draft-ot-v1", pend:"girek-draft-ot-pending-v1", tab:"Overtime", what:"overtime entry",
      get:()=>otForm, editing:()=>!!otEditId, set:(v)=>{ otForm=v; }},
  tr:{key:"girek-draft-tr-v1", pend:"girek-draft-tr-pending-v1", tab:"Travel", what:"travel entry",
      get:()=>trForm, editing:()=>!!trEditId, set:(v)=>{ trForm=v; }},
};
const _fdTimers = {};
function _fdHasContent(kind, f){
  if(!f) return false;
  const t = v => String(v||"").trim();
  const common = projectList(f).length > 0 || !!t(f.location) || !!t(f.notes) || !!t(f.projectCode);
  return kind==="ot" ? (common || !!t(f.start) || !!t(f.end))
                     : (common || (!!t(f.days) && t(f.days)!=="1"));
}
function _fdMine(d){ const me=(state.profile&&state.profile.uid)||""; return !!d && (!d._draftUid || !me || d._draftUid===me); }
function _fdRead(k){ try{ const s=localStorage.getItem(k); return s ? JSON.parse(s) : null; }catch(e){ return null; } }
// Once per app session: an entry kept by an earlier session is set aside and offered.
function _fdPark(kind){
  const D=FORM_DRAFTS[kind], flag="_fdParked_"+kind;
  if(window[flag]) return; window[flag]=true;
  try{
    const d=_fdRead(D.key);
    localStorage.removeItem(D.key);
    if(d && _fdHasContent(kind, d)) localStorage.setItem(D.pend, JSON.stringify(d));
  }catch(e){}
}
function _fdSave(kind){
  const D=FORM_DRAFTS[kind], f=D.get();
  if(state.tab!==D.tab || !f || D.editing() || window._draftSuspend) return;
  _fdPark(kind);
  try{
    if(!_fdHasContent(kind, f)){ localStorage.removeItem(D.key); return; }
    localStorage.setItem(D.key, JSON.stringify({..._withoutId(f), _draftAt:Date.now(), _draftUid:(state.profile&&state.profile.uid)||""}));
  }catch(e){}
}
function _fdClear(kind){
  const D=FORM_DRAFTS[kind];
  clearTimeout(_fdTimers[kind]);
  try{ localStorage.removeItem(D.key); }catch(e){}
}
// v342: a new entry half written when an older one is opened for editing is set
// aside and offered back at the top of the form; it used to be overwritten.
function _fdAside(kind){
  const D=FORM_DRAFTS[kind], f=D.get();
  if(D.editing() || !_fdHasContent(kind, f)) return;
  _fdPark(kind); clearTimeout(_fdTimers[kind]);
  try{
    localStorage.setItem(D.pend, JSON.stringify({..._withoutId(f), _draftAt:Date.now(), _draftUid:(state.profile&&state.profile.uid)||""}));
    localStorage.removeItem(D.key);
  }catch(e){}
}
function _fdOnEdit(){
  const kind = state.tab==="Overtime" ? "ot" : state.tab==="Travel" ? "tr" : null;
  if(!kind || window._draftSuspend) return;
  clearTimeout(_fdTimers[kind]);
  _fdTimers[kind] = setTimeout(()=>_fdSave(kind), 700);
}
document.addEventListener("input",  _fdOnEdit);
document.addEventListener("change", _fdOnEdit);
function _fdBanner(kind){
  const D=FORM_DRAFTS[kind];
  _fdPark(kind);
  if(D.editing()) return "";
  const d=_fdRead(D.pend);
  if(!d || !_fdMine(d)) return "";
  const at=d._draftAt ? new Date(d._draftAt) : null;
  const when=(at && !isNaN(at.getTime()))
    ? `${fmtDate(`${at.getFullYear()}-${String(at.getMonth()+1).padStart(2,"0")}-${String(at.getDate()).padStart(2,"0")}`)} ${String(at.getHours()).padStart(2,"0")}:${String(at.getMinutes()).padStart(2,"0")}`
    : (d.date ? fmtDate(d.date) : "");
  const span = kind==="ot" ? [d.start, d.end].filter(Boolean).join("\u2013") : (d.days ? `${d.days} day${String(d.days)==="1"?"":"s"}` : "");
  const what=[d.employee, projectList(d).join(", "), span].filter(Boolean).join(" \u00B7 ");
  return `<div class="dl-draft">
    <div class="dl-draft-t">\u{1F4DD} Unsaved ${escapeHtml(D.what)}${when ? ` \u00B7 <b>${escapeHtml(when)}</b>` : ""}</div>
    ${what ? `<div class="dl-draft-s">${escapeHtml(what)}</div>` : ""}
    <div class="dl-draft-a">
      <button type="button" class="btn btn-sm btn-secondary" onclick="fdRestore('${kind}')">\u21A9 Restore</button>
      <button type="button" class="btn btn-sm btn-ghost" onclick="fdDiscard('${kind}')">Discard</button>
    </div>
  </div>`;
}
window.fdRestore = async function(kind){
  const D=FORM_DRAFTS[kind]; if(!D) return;
  const d=_fdRead(D.pend);
  if(!d || !_fdMine(d)){ render(); return; }
  if(D.editing()) return toast("Finish or cancel the entry you are editing first");
  const cur=D.get();
  if(cur && _fdHasContent(kind, cur) &&
     !(await uiConfirm(`Restore the unsaved ${D.what}?\n\nIt replaces what is on the form now.`, {okText:"Restore", danger:false}))) return;
  const {_draftAt, _draftUid, ...form} = d;
  D.set({...form, dateAuto:false});
  try{ localStorage.removeItem(D.pend); }catch(e){}
  _fdSave(kind);
  render();
  toast("Draft restored \u2713");
};
window.fdDiscard = function(kind){
  const D=FORM_DRAFTS[kind]; if(!D) return;
  try{ localStorage.removeItem(D.pend); }catch(e){}
  render();
  toast("Discarded");
};

// ═══════════════════════════════════════════════════════════════════════
//  OVERTIME
// ═══════════════════════════════════════════════════════════════════════
function renderOvertime(){
  _formsMine();
  rollAutoDate(window.otForm);
  if(!otForm){
    otForm={date:today(),dateAuto:true,employee:isEmployee()?state.profile.employeeName:"",hours:"",start:"",end:"",project:"",projectCode:"",projectCodes:{},location:"",notes:""};
  }
  const dept=_deptKept(projDeptsText(otForm), otForm, "overtime", otEditId),day=dayName(otForm.date);   // v347: the departments of every project, as Travel saves them
  const rows=applyReportFilters(visibleRows(state.overtime));
  const empOptions=allEmployees();

  return `<div class="card">
    <div class="sec-hdr sb-hdr"><span>${otEditId?"Edit":"Add"} Overtime</span>${sbPinBtn()}</div>
    ${_fdBanner("ot")}
    <div class="form-grid">
      <div class="field"><label>Employee <span class="req">*</span></label>
        ${isEmployee()?`<select onchange="window.otForm.employee=this.value;render()"><option value="${escapeHtml(state.profile.employeeName||"")}" selected>${escapeHtml(state.profile.employeeName||"")}</option></select>`:`<select onchange="window.otForm.employee=this.value;render()"><option value="">— Select —</option>${empPickList(empOptions, otForm.employee, otForm.date).map(e=>`<option value="${escapeHtml(e)}" ${e===otForm.employee?"selected":""}>${escapeHtml(e)}</option>`).join("")}</select>`}</div>
      <div class="field"><label>Date <span class="req">*</span></label><input type="date" value="${otForm.date}" onchange="window.otForm.date=this.value;window.otForm.dateAuto=false;render()"></div>
      <div class="field"><label>Start Time <span class="req">*</span></label>
        <input type="time" value="${otForm.start||''}" onchange="window.otForm.start=this.value;window.updateOTDuration();render()"></div>
      <div class="field"><label>End Time <span class="req">*</span></label>
        <input type="time" value="${otForm.end||''}" onchange="window.otForm.end=this.value;window.updateOTDuration();render()"></div>
      <div class="field"><label>OT Duration (auto)</label><div class="auto orange ${otForm.hours&&Number(otForm.hours)>0?"":"empty"}" style="font-weight:700;font-size:16px;color:#E65100">${otForm.hours&&Number(otForm.hours)>0?fmtHM(Number(otForm.hours)):"—"}</div></div>
      <div class="field"><label>Day (auto)</label><div class="auto green ${day?"":"empty"}">${day||"—"}${otForm.date?(()=>{ const _t=dayTypeOf(otForm.date, otForm.employee);
        return _t.type==="work" ? "" : ` ${otDayTag(otForm.date, otForm.employee)}${otMultFor(_t.type)!==1?` <span style="font-size:11px;color:var(--muted)">\u00d7${otMultFor(_t.type)}</span>`:""}`; })():""}</div></div>
      ${(()=>{ const _oe=otEntitlementError(otForm); return _oe ? `<div class="field full"><div class="ot-noent" role="alert">\u26d4 ${escapeHtml(_oe)}</div></div>` : ""; })()}
      ${(()=>{ if(!otForm.employee || !otForm.date || dayTypeOf(otForm.date, otForm.employee).type!=="work") return "";
        const _w = workHoursFor(otForm.employee, otForm.date); if(!_w) return "";
        const _in = otInsideHours(otForm);
        const _src = (_w.src==="company hours"||_w.src==="own hours") ? "" : ` (${escapeHtml(_w.src)})`;
        return `<div class="field full"><div class="ot-hours${_in?" ot-hours-bad":""}">\u{1F552} ${escapeHtml(otForm.employee)}\u2019s working hours that day: <b>${escapeHtml(_w.start)}\u2013${escapeHtml(_w.end)}</b>${_src}. ${_in
          ? `\u26a0 ${escapeHtml(otForm.start)}\u2013${escapeHtml(otForm.end)} overlaps them by ${fmtHM(_in.min/60)} \u2014 that part is regular time, not overtime.`
          : `Overtime is the time outside them.`}</div></div>`; })()}
      ${projectPicker("otForm",(state.projects||[]).map(p=>(p.name||"").trim()).filter(Boolean),Number(otForm.hours)||timeToHrs(otForm.start,otForm.end)||0,"hours","Project")}
      ${hrCodeBlock("otForm")}
      <div class="field"><label>Dept (auto)</label><div class="auto purple ${dept?"":"empty"}">${dept?escapeHtml(dept):"—"}</div></div>
      ${placePicker("otForm","location",(state.locations||[]).map(l=>(l.name||"").trim()).filter(Boolean),"Location")}
      <div class="field full"><label>Notes</label><input value="${escapeHtml(otForm.notes||"")}" oninput="window.otForm.notes=this.value" placeholder="Optional"></div>
    </div>
    <div class="btn-row form-savebar">
      <button class="btn btn-primary" onclick="saveOT()">${otEditId?"Update":"Add"}</button>
      ${otEditId?`<button class="btn btn-ghost" onclick="cancelOT()">Cancel</button>`:!isEmployee()?`<button class="btn btn-ghost" style="background:#FFF8E1;border:1px solid #C9A84C;color:#7F6000" onclick="saveOTAndNext()" title="Save and keep date/hours/project to add same OT for another employee">💾 <span class="sb-long">Save & Add for Another Employee</span><span class="sb-short">Save & next person</span></button>`:""}
    </div>
  </div>

  ${renderEmployeeFilterUI("Filter Overtime")}

  <div class="card">
    <div id="otListTop"></div><div class="filter-row"><span class="card-title" style="margin:0">Overtime Log</span><span class="count-pill">${rows.length}</span></div>
    <div class="tbl-wrap"><table class="tbl m-cards">
      <thead><tr>${!isEmployee()?"<th>Employee</th>":""}<th>Date</th><th>Day</th><th>Hrs</th><th>Project</th><th>Location</th><th></th></tr></thead>
      <tbody>${rows.length===0?`<tr><td colspan="7" class="empty empty2"><span class="e-ic">⏰</span><div class="e-t">No overtime recorded</div><div class="e-m">Overtime you log will appear here</div></td></tr>`:listCapped("ot", rows).map(r=>{
        const canEdit=isHR()||r.employee===state.profile.employeeName;
        return `<tr>
          ${!isEmployee()?`<td>${employeeBadge(r.employee, r.date)}${(r.gpsLat!=null||r.gpsDenied)&&typeof geoBadge==="function"?`<br>${geoBadge(r)}`:""}</td>`:""}
          <td>${fmtDate(r.date)}${r.start&&r.end?`<br><span style="font-size:10px;color:#888">${r.start}–${r.end}</span>`:""}</td><td style="color:#2E7D32;font-weight:700">${r.day||""}${otDayTag(r.date, r.employee)?`<br>${otDayTag(r.date, r.employee)}`:""}</td>
          <td><strong style="color:#E65100">${fmtHM(r.hours)}</strong></td>
          <td>${escapeHtml(r.project||"—")}${recCodeTag(r)?`<br>${recCodeTag(r)}`:""}</td><td>${escapeHtml(r.location||"—")}</td>
          <td>${canEdit?`<button aria-label="Edit" class="btn btn-sm btn-secondary" onclick="editOT('${r.id}')">${ICN.edit}</button>
              <button aria-label="Delete" class="btn btn-sm btn-danger" onclick="delOT('${r.id}')">${ICN.del}</button>`:""}</td>
        </tr>`;}).join("")}</tbody>
    </table></div>
    ${listMoreBtn("ot", rows.length)}
  </div>`;
}
async function saveOT(){
  if(otEditId) editRebase("overtime", otForm, otEditId);   // v342
  if(!otForm.employee||!otForm.date) return toast("Required: Employee and Date");
  // v370: overtime from before the times were asked for holds its hours only. Its
  // project or note could not be corrected without inventing a start and an end.
  const _wasOT = otEditId ? (state.overtime||[]).find(r => r.id === otEditId) : null;
  const _hrsOnly = _wasOT && !_wasOT.start && !_wasOT.end && !otForm.start && !otForm.end ? Number(_wasOT.hours) || 0 : 0;
  if(!_hrsOnly && (!otForm.start||!otForm.end)) return toast("Required: Start Time and End Time");
  const computed = _hrsOnly || timeToHrs(otForm.start, otForm.end);
  if(computed <= 0) return toast("End time must be after start time");
  otForm.hours = computed.toFixed(4);
  { const _e = projectAllocError(otForm, computed, "hours"); if(_e) return toast("⚠ " + _e); }
  { const _cm = codeMissingFor(otForm); if(_cm) return toast(`\u26a0 ${_cm} requires a project code \u2014 choose it under Project Code`); }   // v282
  { const _oe = otEntitlementError(isEmployee() ? {...otForm, employee:state.profile.employeeName||otForm.employee} : otForm); if(_oe) return toast("\u26d4 " + _oe); }   // v285
  // Strict employee guard: force own name on save
  if(isEmployee()){
    if(!state.profile.employeeName) return toast("Your account has no employee profile. Contact admin.");
    otForm.employee = state.profile.employeeName;
  }
  if(!(await _hrTwiceGate("overtime", otForm, otEditId))) return;   // v342
  if(projectList(otForm).length > 1 || isOvernight(otForm)){
    const _sp = await _otSaveSplit(!!otEditId);
    if(_sp === null) return;               // v342: refused, fbSave has said why; the form stays
    if(!_sp) return toast("\u26a0 Enter a start and end time to divide the overtime");
  } else {
  if(!(await fbSave("overtime",{
    id:otEditId||undefined,
    ..._withoutId(otForm),hours:+otForm.hours,
    ...hrCodesOut(otForm),
    dept:_deptKept(projDept(otForm.project), otForm, "overtime", otEditId),day:dayName(otForm.date),
    createdBy:state.profile.uid,
  }))) return;   // v342: a refused write keeps the form
  }
  const _wasEditOT=!!otEditId;
  if(!_wasEditOT) _fdClear("ot");        // v284: the kept draft is now saved
  otForm=null;otEditId=null;
  render(); window.scrollTo({top:0,behavior:'smooth'});   // fresh blank form (missing render() left dead inputs)
  saveToast(_wasEditOT?"Updated ✓":"Saved ✓");
}
async function saveOTAndNext(){
  if(!otForm.employee||!otForm.date)return toast("Required: Employee and Date");
  if(!otForm.start||!otForm.end) return toast("Required: Start Time and End Time");
  if(isEmployee()) return toast("Use Save for single entry");
  const computed = timeToHrs(otForm.start, otForm.end);
  if(computed <= 0) return toast("End time must be after start time");
  otForm.hours = computed.toFixed(4);
  { const _e = projectAllocError(otForm, computed, "hours"); if(_e) return toast("⚠ " + _e); }
  { const _cm = codeMissingFor(otForm); if(_cm) return toast(`\u26a0 ${_cm} requires a project code \u2014 choose it under Project Code`); }   // v282
  { const _oe = otEntitlementError(otForm); if(_oe) return toast("\u26d4 " + _oe); }   // v285
  if(!(await _hrTwiceGate("overtime", otForm, null))) return;       // v342
  if(projectList(otForm).length > 1 || isOvernight(otForm)){
    const _sp = await _otSaveSplit(false);
    if(_sp === null) return;               // v342: see saveOT
    if(!_sp) return toast("\u26a0 Enter a start and end time to divide the overtime");
  } else {
  if(!(await fbSave("overtime",{
    id:undefined,
    ..._withoutId(otForm),hours:+otForm.hours,
    ...hrCodesOut(otForm),
    dept:projDept(otForm.project),day:dayName(otForm.date),
    createdBy:state.profile.uid,
  }))) return;   // v342: a refused write keeps the form and the person's name on it
  }
  const savedEmp = otForm.employee;
  _fdClear("ot");
  otForm = {...otForm, employee:""};
  render();
  saveToast(`Saved for ${savedEmp} ✓ — Select next employee`);
}
// v342: the same overtime, trip or day of leave entered twice was counted (and
// paid) twice without a word. As the Daily Log does for its hours since v277,
// the person is told what is already there and decides.
function _hrTwice(col, f, editId){
  const emp = String((f && f.employee) || "").trim(); if(!emp) return [];
  const mine = (state[col]||[]).filter(r => r && r.id !== editId && (r.employee||"") === emp);
  if(col === "overtime"){
    const a = _dlSpan(f, f.date); if(!a) return [];
    return mine.filter(r => { const b = _dlSpan(r, f.date); return b && b[0] < a[1] && a[0] < b[1]; })
      .map(r => `${fmtDate(r.date)} ${r.start}\u2013${r.end}${r.project ? " \u00b7 " + r.project : ""}`);
  }
  const from = col === "leaves" ? "from" : "date", to = col === "leaves" ? "to" : "dateTo";
  const end = r => (col === "travel" ? trEnd(r) : r[to]) || r[from];
  const span = r => col !== "leaves" || (r.kind||"full") === "full" ? [0, 1440]          // part of the day a leave takes
    : r.kind === "half" ? (r.halfPart === "second" ? [780, 1050] : [510, 780]) : [_hm2min(r.startTime) || 0, _hm2min(r.endTime) || 0];
  const a = span(f);
  return mine.filter(r => { if(!r[from] || r[from] > end(f) || end(r) < f[from]) return false; const b = span(r); return b[0] < a[1] && a[0] < b[1]; })
    .map(r => (r[from] === end(r) ? fmtDate(r[from]) : `${fmtDate(r[from])} \u2192 ${fmtDate(end(r))}`)
      + (col === "leaves" ? ` \u00b7 ${leaveTypeInfo(r.type).label}${(r.kind||"full") === "full" ? "" : r.kind === "half" ? " (half day)" : ` ${r.startTime}\u2013${r.endTime}`}` : r.project ? " \u00b7 " + r.project : ""));
}
async function _hrTwiceGate(col, f, editId){
  // an edit that leaves the person and the time as they were asks nothing
  const was = editId ? (state[col]||[]).find(r => r.id === editId) : null;
  if(was && ["employee","date","dateTo","start","end","from","to","kind","halfPart","startTime","endTime"].every(k => !was[k] || String(was[k]) === String(f[k]||""))) return true;
  const hit = _hrTwice(col, f, editId);
  if(!hit.length) return true;
  const what = {overtime:"overtime in these hours", travel:"a trip on these days", leaves:"leave in this time"}[col];
  return !!(await uiConfirm(`Already entered\n\n${f.employee} already has ${what}:\n${hit.slice(0,4).map(x => "\u2022 " + x).join("\n")}${hit.length > 4 ? `\n\u2026and ${hit.length - 4} more` : ""}\n\nSaved as well, the shared time counts twice${col === "travel" ? ", per diem too" : ""}. Save anyway?`,
    {okText:"Save anyway", danger:false}));
}
Object.assign(window, {_hrTwice});
// v342: dateAuto was saved with the entry, so opening an earlier day's overtime
// moved its date to today, and Update wrote it there.
function editOT(id){const r=state.overtime.find(x=>x.id===id);if(r){_fdAside("ot");otForm={...r,dateAuto:false,hours:String(r.hours||""),start:r.start||"",end:r.end||""};otEditId=id;render();rowOpened("overtime",r,otForm);window.scrollTo(0,0);}}
async function delOT(id){ await deleteWithUndo("overtime", id, "Overtime deleted"); }
function cancelOT(){otForm=null;otEditId=null;render();}
Object.assign(window,{saveOT,saveOTAndNext,editOT,delOT,cancelOT});
window.updateOTDuration = function(){
  // Compute decimal hours from start/end times (same logic as Daily Log)
  const computed = timeToHrs(otForm.start, otForm.end);
  otForm.hours = computed > 0 ? computed.toFixed(4) : "";
};

Object.defineProperty(window,'otForm',{get:()=>otForm,set:v=>otForm=v});

// ═══════════════════════════════════════════════════════════════════════
//  TRAVEL
// ═══════════════════════════════════════════════════════════════════════
// Travel spans are INCLUSIVE: 20 → 22 Jul is 3 per-diem days.
function trDaysBetween(from,to){
  if(!from||!to) return 0;
  const a=new Date(from+"T00:00:00"), b=new Date(to+"T00:00:00");
  if(isNaN(a)||isNaN(b)) return 0;
  const n=Math.round((b-a)/86400000)+1;
  return n>0?n:0;
}
// Keep `days` (and therefore per diem) in sync with the chosen range
function trSyncDays(){
  const f=window.trForm; if(!f) return;
  if(f.date && f.dateTo){
    const n=trDaysBetween(f.date,f.dateTo);
    f.days = n>0 ? String(n) : "";
  }
  if(typeof render==="function") render();
}
Object.assign(window,{trDaysBetween,trSyncDays});

function renderTravel(){
  _formsMine();
  rollAutoDate(window.trForm);
  if(!trForm){
    trForm={date:today(),dateTo:today(),dateAuto:true,employee:isEmployee()?state.profile.employeeName:"",days:"1",project:"",projectCode:"",projectCodes:{},location:"",notes:""};
  }
  const dept=_deptKept(projDeptsText(trForm), trForm, "travel", trEditId),pd=trForm.days?Number(trForm.days)*PER_DIEM_RATE:0;
  const rows=applyReportFilters(visibleRows(state.travel));
  const empOptions=allEmployees();

  return `<div class="card">
    <div class="sec-hdr sb-hdr"><span>${trEditId?"Edit":"Add"} Travel</span>${sbPinBtn()}</div>
    ${_fdBanner("tr")}
    <div class="form-grid">
      <div class="field"><label>Employee <span class="req">*</span></label>
        ${isEmployee()?`<select onchange="window.trForm.employee=this.value;render()"><option value="${escapeHtml(state.profile.employeeName||"")}" selected>${escapeHtml(state.profile.employeeName||"")}</option></select>`:`<select onchange="window.trForm.employee=this.value;render()"><option value="">— Select —</option>${empPickList(empOptions, trForm.employee, trForm.date).map(e=>`<option value="${escapeHtml(e)}" ${e===trForm.employee?"selected":""}>${escapeHtml(e)}</option>`).join("")}</select>`}</div>
      <div class="field"><label>From <span class="req">*</span></label><input type="date" value="${trForm.date}" onchange="window.trForm.date=this.value;window.trForm.dateAuto=false;if(!window.trForm.dateTo||window.trForm.dateTo<this.value)window.trForm.dateTo=this.value;trSyncDays()"></div>
      <div class="field"><label>To <span class="req">*</span></label><input type="date" min="${trForm.date||""}" value="${trForm.dateTo||""}" onchange="window.trForm.dateTo=this.value;window.trForm.dateAuto=false;trSyncDays()"></div>
      <div class="field"><label>Days (auto)</label><div class="auto green ${Number(trForm.days)>0?"":"empty"}">${Number(trForm.days)>0?trForm.days+(Number(trForm.days)===1?" day":" days"):"—"}</div></div>
      <div class="field"><label>Per Diem (auto)</label><div class="auto yellow ${pd>0?"":"empty"}">${pd>0?fmtMoney(pd)+" IQD":"—"}</div></div>
      ${projectPicker("trForm",(state.projects||[]).map(p=>(p.name||"").trim()).filter(Boolean),Number(trForm.days)||0,"days","Project")}
      ${hrCodeBlock("trForm")}
      <div class="field"><label>Dept (auto)</label><div class="auto purple ${dept?"":"empty"}">${dept?escapeHtml(dept):"—"}</div></div>
      ${placePicker("trForm","location",(state.locations||[]).map(l=>(l.name||"").trim()).filter(Boolean),"Location")}
      <div class="field"><label>Per Diem Status</label><select onchange="window.trForm.perDiemStatus=this.value;render()">
        <option value="received" ${(trForm.perDiemStatus||"received")==="received"?"selected":""}>✅ Received</option>
        <option value="not_received" ${trForm.perDiemStatus==="not_received"?"selected":""}>❌ Not Received</option>
      </select></div>
      <div class="field full"><label>Notes</label><input value="${escapeHtml(trForm.notes||"")}" oninput="window.trForm.notes=this.value" placeholder="Optional"></div>
    </div>
    <div class="btn-row form-savebar">
      <button class="btn btn-primary" onclick="saveTr()">${trEditId?"Update":"Add"}</button>
      ${trEditId?`<button class="btn btn-ghost" onclick="cancelTr()">Cancel</button>`:!isEmployee()?`<button class="btn btn-ghost" style="background:#FFF8E1;border:1px solid #C9A84C;color:#7F6000" onclick="saveTrAndNext()" title="Save and keep date/days/project to add same travel for another employee">💾 <span class="sb-long">Save & Add for Another Employee</span><span class="sb-short">Save & next person</span></button>`:""}
      <span class="sb-note" style="font-size:11px;color:var(--muted);align-self:center;margin-left:auto">Rate: 40,000 IQD/day</span>
    </div>
  </div>

  ${renderEmployeeFilterUI("Filter Travel")}

  <div class="card">
    <div id="trListTop"></div><div class="filter-row"><span class="card-title" style="margin:0">Travel Log</span><span class="count-pill">${rows.length}</span></div>
    <div class="tbl-wrap"><table class="tbl m-cards">
      <thead><tr>${!isEmployee()?"<th>Employee</th>":""}<th>From</th><th>To</th><th>Days</th><th>Project</th><th>Location</th><th>Per Diem</th><th>Status</th><th></th></tr></thead>
      <tbody>${rows.length===0?`<tr><td colspan="9" class="empty empty2"><span class="e-ic">✈️</span><div class="e-t">No trips recorded</div><div class="e-m">Travel entries with per-diem will appear here</div></td></tr>`:listCapped("tr", rows).map(r=>{
        const canEdit=isHR()||r.employee===state.profile.employeeName;
        const pdRec=(r.perDiemStatus||"received")==="received";
        return `<tr>
          ${!isEmployee()?`<td>${employeeBadge(r.employee, r.date)}${(r.gpsLat!=null||r.gpsDenied)&&typeof geoBadge==="function"?`<br>${geoBadge(r)}`:""}</td>`:""}
          <td>${fmtDate(r.date)}</td><td>${(()=>{const t=trEnd(r);return (t&&t!==r.date)?fmtDate(t):'<span style="color:var(--t9AA7B8,#9AA7B8)">—</span>';})()}</td><td>${fmtDays(r.days)}</td>
          <td>${escapeHtml(r.project||"—")}${recCodeTag(r)?`<br>${recCodeTag(r)}`:""}</td><td>${escapeHtml(r.location||"—")}</td>
          <td><strong style="color:#7F6000">${fmtMoney(r.perDiem)}</strong></td>
          <td><span style="font-size:10px;font-weight:700;padding:2px 8px;border-radius:12px;background:${pdRec?'#E8F5E9':'#FFEBEE'};color:${pdRec?'#2E7D32':'#C62828'}">${pdRec?'✅ Received':'❌ Not Received'}</span></td>
          <td>${canEdit?`<button aria-label="Edit" class="btn btn-sm btn-secondary" onclick="editTr('${r.id}')">${ICN.edit}</button>
              <button aria-label="Delete" class="btn btn-sm btn-danger" onclick="delTr('${r.id}')">${ICN.del}</button>`:""}</td>
        </tr>`;}).join("")}</tbody>
    </table></div>
    ${listMoreBtn("tr", rows.length)}
  </div>`;
}
async function saveTr(){
  if(trEditId) editRebase("travel", trForm, trEditId);     // v342
  if(!trForm.employee||!trForm.date||!trForm.dateTo)return toast("Required: Employee, From and To dates");
  if(trForm.dateTo<trForm.date) return toast("⚠ 'To' date cannot be before 'From'");
  trSyncDays();
  if(!Number(trForm.days)) return toast("⚠ Invalid travel range");
  { const _e = projectAllocError(trForm, Number(trForm.days), "days"); if(_e) return toast("⚠ " + _e); }
  { const _cm = codeMissingFor(trForm); if(_cm) return toast(`\u26a0 ${_cm} requires a project code \u2014 choose it under Project Code`); }   // v282
  // Strict employee guard: force own name on save
  if(isEmployee()){
    if(!state.profile.employeeName) return toast("Your account has no employee profile. Contact admin.");
    trForm.employee = state.profile.employeeName;
  }
  if(!(await _hrTwiceGate("travel", trForm, trEditId))) return;     // v342
  if(!(await fbSave("travel",{
    id:trEditId||undefined,
    ..._withoutId(trForm),days:+trForm.days,
    ...hrCodesOut(trForm),
    dateTo: trForm.dateTo||trForm.date,
    dept:_deptKept(projDeptsText(trForm), trForm, "travel", trEditId),
    perDiem:+trForm.days*PER_DIEM_RATE,
    perDiemStatus: trForm.perDiemStatus||"received",
    createdBy:state.profile.uid,
  }))) return;   // v342: a refused write keeps the form
  const _wasEditTr=!!trEditId;
  if(!_wasEditTr) _fdClear("tr");        // v284: the kept draft is now saved
  trForm=null;trEditId=null;
  render(); window.scrollTo({top:0,behavior:'smooth'});
  saveToast(_wasEditTr?"Updated ✓":"Saved ✓");
}
async function saveTrAndNext(){
  if(!trForm.employee||!trForm.date||!trForm.dateTo)return toast("Required: Employee, From and To dates");
  if(trForm.dateTo<trForm.date) return toast("⚠ 'To' date cannot be before 'From'");
  trSyncDays();
  if(!Number(trForm.days)) return toast("⚠ Invalid travel range");
  { const _e = projectAllocError(trForm, Number(trForm.days), "days"); if(_e) return toast("⚠ " + _e); }
  { const _cm = codeMissingFor(trForm); if(_cm) return toast(`\u26a0 ${_cm} requires a project code \u2014 choose it under Project Code`); }   // v282
  if(isEmployee()) return toast("Use Save for single entry");
  if(!(await _hrTwiceGate("travel", trForm, null))) return;         // v342
  if(!(await fbSave("travel",{
    id:undefined,
    ..._withoutId(trForm),days:+trForm.days,
    ...hrCodesOut(trForm),
    dateTo: trForm.dateTo||trForm.date,
    dept:projDeptsText(trForm),
    perDiem:+trForm.days*PER_DIEM_RATE,
    perDiemStatus: trForm.perDiemStatus||"received",
    createdBy:state.profile.uid,
  }))) return;   // v342
  const savedEmp = trForm.employee;
  _fdClear("tr");
  trForm = {...trForm, employee:""};
  render();
  saveToast(`Saved for ${savedEmp} ✓ — Select next employee`);
}
function editTr(id){
  const r=state.travel.find(x=>x.id===id);
  if(!r) return;
  _fdAside("tr");
  // Legacy rows stored only a start date + a day count — derive the end date
  // so the range picker shows something meaningful.
  let to=r.dateTo;
  if(!to && r.date && Number(r.days)>0){
    const d0=new Date(r.date+"T00:00:00");
    d0.setDate(d0.getDate()+Number(r.days)-1);
    to=`${d0.getFullYear()}-${String(d0.getMonth()+1).padStart(2,"0")}-${String(d0.getDate()).padStart(2,"0")}`;
  }
  trForm={...r,days:String(r.days),dateTo:to||r.date,dateAuto:false};
  trEditId=id; render(); rowOpened("travel", r, trForm); window.scrollTo(0,0);
}
async function delTr(id){ await deleteWithUndo("travel", id, "Travel deleted"); }
function cancelTr(){trForm=null;trEditId=null;render();}
Object.assign(window,{saveTr,saveTrAndNext,editTr,delTr,cancelTr});
Object.defineProperty(window,'trForm',{get:()=>trForm,set:v=>trForm=v});

// ═══════════════════════════════════════════════════════════════════════
//  LEAVES MODULE (vacations, sick days, etc.)
// ═══════════════════════════════════════════════════════════════════════
/* leave state hoisted to top (TDZ fix) */

const LEAVE_TYPES = [
  {id:"annual", label:"Annual Leave", color:"#2E7D32"},
  {id:"sick", label:"Sick Leave", color:"#C62828"},
  {id:"unpaid", label:"Unpaid Leave", color:"#6B7B8F"},
  {id:"emergency", label:"Emergency", color:"#E65100"},
  {id:"maternity", label:"Maternity/Paternity", color:"#6A1B9A"},
  {id:"other", label:"Other", color:"#1565C0"},
];

// Work day configuration (used for sub-day leave conversions)
const WORK_HOURS_PER_DAY = 9;       // 8:30 → 17:30 = 9 hours
const HALF_DAY_FIRST_START = "08:30";
const HALF_DAY_FIRST_END   = "13:00";
const HALF_DAY_SECOND_START= "13:00";
const HALF_DAY_SECOND_END  = "17:30";
const HALF_DAY_HOURS = 4.5;          // each half = 4.5 hours

function leaveTypeInfo(id){
  return LEAVE_TYPES.find(t=>t.id===id) || LEAVE_TYPES[LEAVE_TYPES.length-1];
}

function leaveTypeBadge(type){
  const t = leaveTypeInfo(type);
  return `<span style="background:${t.color}22;color:${t.color};padding:3px 10px;border-radius:12px;font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.3px">${t.label}</span>`;
}

function daysBetween(from, to){
  if(!from || !to) return 0;
  const d1 = new Date(from), d2 = new Date(to);
  const diff = Math.round((d2 - d1) / (1000*60*60*24)) + 1;
  return Math.max(0, diff);
}

// Compute total hours for a leave entry based on its kind
// Returns { hours, days } where days = hours / WORK_HOURS_PER_DAY
function computeLeaveAmount(leave){
  const kind = leave.kind || "full";
  if(kind === "full"){
    const days = daysBetween(leave.from, leave.to);
    return { hours: days * WORK_HOURS_PER_DAY, days: days, label: `${days} day${days===1?'':'s'}` };
  }
  if(kind === "half"){
    const halfLabel = leave.halfPart === "second" ? "Second Half (13:00-17:30)" : "First Half (08:30-13:00)";
    return { hours: HALF_DAY_HOURS, days: HALF_DAY_HOURS / WORK_HOURS_PER_DAY, label: halfLabel };
  }
  if(kind === "hourly"){
    const h = timeToHrs(leave.startTime, leave.endTime);
    return { hours: h, days: h / WORK_HOURS_PER_DAY, label: `${leave.startTime || '?'} → ${leave.endTime || '?'} (${fmtHM(h)})` };
  }
  return { hours: 0, days: 0, label: "" };
}

function leaveKindBadge(kind){
  const map = {
    full:    { label: "Full Day",  color: "#2E7D32" },
    half:    { label: "Half Day",  color: "#E65100" },
    hourly:  { label: "Hourly",    color: "#1565C0" },
  };
  const m = map[kind || "full"];
  return `<span style="background:${m.color}22;color:${m.color};padding:2px 8px;border-radius:12px;font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:0.3px">${m.label}</span>`;
}

function renderLeaves(){
  _formsMine();
  // v342: an untouched form left open over midnight starts on the new day, as the
  // Daily Log, Overtime and Travel do.
  if(leaveForm && leaveForm.dateAuto && !leaveEditId && leaveForm.from !== today()) leaveForm.from = leaveForm.to = today();
  if(!leaveForm){
    leaveForm = {
      dateAuto: true,
      employee: isEmployee() ? state.profile.employeeName : "",
      type: "annual",
      kind: "full",
      from: today(),
      to: today(),
      halfPart: "first",            // for half-day: "first" or "second"
      startTime: "10:00",            // for hourly
      endTime: "12:00",
      notes: "",
    };
  }
  const emps = isEmployee() ? [state.profile.employeeName] : allEmployees();
  const visibleLeaves = applyReportFilters(
    isEmployee()
      ? state.leaves.filter(l => l.employee === state.profile.employeeName)
      : state.leaves,
    "from"
  );

  // Compute current form amount preview
  const formAmount = computeLeaveAmount(leaveForm);

  // Stats per type (sum hours + equivalent days)
  const stats = LEAVE_TYPES.map(t => {
    const items = visibleLeaves.filter(l => l.type === t.id);
    const totalHours = items.reduce((s,l)=> s + Number(l.hours || (Number(l.days||0) * WORK_HOURS_PER_DAY)), 0);
    const totalDays = totalHours / WORK_HOURS_PER_DAY;
    return {...t, count: items.length, hours: totalHours, days: totalDays};
  });

  // Annual leaves can use kind selector; others are full-day only
  const isAnnual = leaveForm.type === "annual";
  if(!isAnnual) leaveForm.kind = "full";  // force full-day for non-annual

  return `<div class="card">
    <div class="sec-hdr">${leaveEditId?"Edit":"Add"} Leave</div>
    <div class="form-grid">
      <div class="field"><label>Employee <span class="req">*</span></label>
        ${isEmployee()
          ? `<select onchange="window.leaveForm.employee=this.value;render()"><option value="${escapeHtml(state.profile.employeeName||"")}" selected>${escapeHtml(state.profile.employeeName||"")}</option></select>`
          : `<select onchange="window.leaveForm.employee=this.value;render()">
              <option value="">— Select —</option>
              ${empPickList(emps, leaveForm.employee, leaveForm.from).map(e=>`<option value="${escapeHtml(e)}" ${e===leaveForm.employee?"selected":""}>${escapeHtml(e)}</option>`).join("")}
            </select>`}
      </div>
      <div class="field"><label>Leave Type <span class="req">*</span></label>
        <select onchange="window.leaveForm.type=this.value;if(this.value!=='annual')window.leaveForm.kind='full';render()">
          ${LEAVE_TYPES.map(t=>`<option value="${t.id}" ${leaveForm.type===t.id?"selected":""}>${t.label}</option>`).join("")}
        </select>
      </div>

      ${isAnnual ? `<div class="field full" style="background:#FFF8E1;border:1px solid #FFE082;border-radius:8px;padding:10px">
        <label style="color:#7F6000;font-size:12px;font-weight:700">Annual Leave Kind</label>
        <div style="display:flex;gap:8px;margin-top:6px;flex-wrap:wrap">
          <label style="flex:1;min-width:100px;cursor:pointer;display:flex;align-items:center;gap:6px;padding:8px 10px;border:2px solid ${leaveForm.kind==='full'?'#2E7D32':'#E0E0E0'};border-radius:8px;background:${leaveForm.kind==='full'?'#E8F5E9':'white'};transition:all 0.2s">
            <input type="radio" name="leavekind" value="full" ${leaveForm.kind==='full'?'checked':''} onchange="window.leaveForm.kind='full';render()" style="margin:0">
            <span style="font-size:13px;font-weight:600;color:${leaveForm.kind==='full'?'#2E7D32':'#666'}">📅 Full Day</span>
          </label>
          <label style="flex:1;min-width:100px;cursor:pointer;display:flex;align-items:center;gap:6px;padding:8px 10px;border:2px solid ${leaveForm.kind==='half'?'#E65100':'#E0E0E0'};border-radius:8px;background:${leaveForm.kind==='half'?'#FFF3E0':'white'};transition:all 0.2s">
            <input type="radio" name="leavekind" value="half" ${leaveForm.kind==='half'?'checked':''} onchange="window.leaveForm.kind='half';render()" style="margin:0">
            <span style="font-size:13px;font-weight:600;color:${leaveForm.kind==='half'?'#E65100':'#666'}">🌓 Half Day</span>
          </label>
          <label style="flex:1;min-width:100px;cursor:pointer;display:flex;align-items:center;gap:6px;padding:8px 10px;border:2px solid ${leaveForm.kind==='hourly'?'#1565C0':'#E0E0E0'};border-radius:8px;background:${leaveForm.kind==='hourly'?'#E3F2FD':'white'};transition:all 0.2s">
            <input type="radio" name="leavekind" value="hourly" ${leaveForm.kind==='hourly'?'checked':''} onchange="window.leaveForm.kind='hourly';render()" style="margin:0">
            <span style="font-size:13px;font-weight:600;color:${leaveForm.kind==='hourly'?'#1565C0':'#666'}">🕐 Hourly</span>
          </label>
        </div>
      </div>` : ""}

      ${leaveForm.kind === "full" ? `
        <div class="field"><label>From <span class="req">*</span></label>
          <input type="date" value="${leaveForm.from}" onchange="window.leaveForm.from=this.value;window.leaveForm.dateAuto=false;render()"></div>
        <div class="field"><label>To <span class="req">*</span></label>
          <input type="date" value="${leaveForm.to}" onchange="window.leaveForm.to=this.value;window.leaveForm.dateAuto=false;render()"></div>
      ` : `
        <div class="field"><label>Date <span class="req">*</span></label>
          <input type="date" value="${leaveForm.from}" onchange="window.leaveForm.from=this.value;window.leaveForm.to=this.value;window.leaveForm.dateAuto=false;render()"></div>
      `}

      ${leaveForm.kind === "half" ? `
        <div class="field"><label>Which Half? <span class="req">*</span></label>
          <select onchange="window.leaveForm.halfPart=this.value;render()">
            <option value="first" ${leaveForm.halfPart==='first'?'selected':''}>🌅 First Half — 08:30 to 13:00 (Late Arrival)</option>
            <option value="second" ${leaveForm.halfPart==='second'?'selected':''}>🌇 Second Half — 13:00 to 17:30 (Early Leave)</option>
          </select>
        </div>
      ` : ""}

      ${leaveForm.kind === "hourly" ? `
        <div class="field"><label>Start Time <span class="req">*</span></label>
          <input type="time" value="${leaveForm.startTime}" onchange="window.leaveForm.startTime=this.value;render()"></div>
        <div class="field"><label>End Time <span class="req">*</span></label>
          <input type="time" value="${leaveForm.endTime}" onchange="window.leaveForm.endTime=this.value;render()"></div>
      ` : ""}

      <div class="field"><label>Duration (auto)</label>
        <input value="${formAmount.label}" disabled style="background:#E8F2E8;color:#2E7D32;font-weight:700"></div>
      <div class="field"><label>Equivalent</label>
        <input value="${formAmount.hours.toFixed(2)}h = ${fmtDays(formAmount.days)} day${formAmount.days===1?'':'s'}" disabled style="background:var(--tF0F4FA,#F0F4FA);color:var(--t1B3A6B,#1B3A6B);font-weight:700;font-family:Georgia,serif"></div>
      <div class="field full"><label>Preview</label>
        <div style="padding:10px 14px;border:1px solid var(--line);border-radius:8px;background:var(--card);display:flex;align-items:center;gap:8px;flex-wrap:wrap">${leaveTypeBadge(leaveForm.type)} ${leaveKindBadge(leaveForm.kind)}</div></div>
      <div class="field full"><label>Notes</label>
        <input value="${escapeHtml(leaveForm.notes||'')}" oninput="window.leaveForm.notes=this.value" placeholder="Reason or additional info (optional)"></div>
    </div>
    <div class="btn-row">
      <button class="btn btn-primary" onclick="saveLeave()">${leaveEditId?"Update":"Add Leave"}</button>
      ${leaveEditId?`<button class="btn btn-ghost" onclick="cancelLeave()">Cancel</button>`:!isEmployee()?`<button class="btn btn-ghost" style="background:#FFF8E1;border:1px solid #C9A84C;color:#7F6000" onclick="saveLeaveAndNext()" title="Save and keep dates/type to add same leave for another employee">💾 <span class="sb-long">Save & Add for Another Employee</span><span class="sb-short">Save & next person</span></button>`:""}
    </div>
  </div>

  ${!isEmployee() ? `<div class="card">
    <div class="card-title">📊 Leave Summary</div>
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:10px">
      ${stats.filter(s=>s.count>0).map(s=>`
        <div style="border:1px solid var(--line);border-left:4px solid ${s.color};border-radius:8px;padding:10px 12px;background:var(--card)">
          <div style="font-size:10px;color:var(--muted);text-transform:uppercase;font-weight:700;letter-spacing:0.5px">${s.label}</div>
          <div style="font-family:'DM Serif Display',serif;font-size:22px;color:${s.color};margin-top:2px">${fmtDays(s.days)} <span style="font-size:12px;color:var(--muted);font-family:inherit">days</span></div>
          <div style="font-size:11px;color:${s.color};font-weight:600">${s.hours.toFixed(1)}h equivalent</div>
          <div style="font-size:10px;color:var(--muted);margin-top:2px">${s.count} leave${s.count===1?'':'s'}</div>
        </div>
      `).join("") || '<div class="empty">No leaves recorded yet</div>'}
    </div>
    <div style="margin-top:10px;padding:8px 12px;background:var(--tF0F4FA,#F0F4FA);border-radius:8px;font-size:11px;color:var(--muted);font-style:italic">
      💡 Equivalent days = total hours ÷ ${WORK_HOURS_PER_DAY} (work day length)
    </div>
  </div>` : ""}

  ${renderEmployeeFilterUI("Filter Leaves")}

  <div class="card">
    <div class="card-title">Leave Log · ${visibleLeaves.length}</div>
    ${visibleLeaves.length===0?`<div class="empty empty2"><span class="e-ic">🌴</span><div class="e-t">No leaves recorded</div><div class="e-m">Leaves you add will show up here</div></div>`:`
    <div class="tbl-wrap"><table class="tbl">
      <thead><tr>
        <th>Employee</th><th>Type</th><th>Kind</th><th>Date</th><th>Detail</th><th>Hours</th><th>Days Eq.</th><th>Notes</th><th></th>
      </tr></thead>
      <tbody>${visibleLeaves
        .slice()
        .sort((a,b)=>(b.from||"").localeCompare(a.from||""))
        .map(l=>{
          const lk = l.kind || "full";
          const amt = computeLeaveAmount(l);
          const dateStr = (l.from === l.to || !l.to) ? (l.from||'') : `${l.from} → ${l.to}`;
          let detail = '';
          if(lk === 'full') detail = `${daysBetween(l.from, l.to)} day${daysBetween(l.from,l.to)===1?'':'s'}`;
          else if(lk === 'half') detail = l.halfPart==='second' ? '13:00→17:30' : '08:30→13:00';
          else if(lk === 'hourly') detail = `${l.startTime||'?'}→${l.endTime||'?'}`;
          return `<tr>
            <td><strong>${escapeHtml(l.employee||'')}</strong></td>
            <td>${leaveTypeBadge(l.type)}</td>
            <td>${leaveKindBadge(lk)}</td>
            <td style="font-size:12px">${escapeHtml(dateStr)}</td>
            <td style="font-size:12px;color:var(--muted)">${detail}</td>
            <td style="font-weight:700;color:var(--t1B3A6B,#1B3A6B)">${amt.hours.toFixed(2)}h</td>
            <td style="font-weight:700;color:${leaveTypeInfo(l.type).color}">${fmtDays(amt.days)}</td>
            <td style="font-size:11px;color:var(--muted);max-width:150px;overflow:hidden;text-overflow:ellipsis">${escapeHtml(l.notes||'')}</td>
            <td>
              <button aria-label="Edit" class="btn btn-sm btn-secondary" onclick="editLeave('${l.id}')">${ICN.edit}</button>
              ${(isHR()||l.employee===state.profile.employeeName)?`<button aria-label="Delete" class="btn btn-sm btn-danger" onclick="delLeave('${l.id}')">${ICN.del}</button>`:''}
            </td>
          </tr>`;
        }).join("")}
      </tbody>
    </table></div>`}
  </div>`;
}

async function saveLeave(){
  if(leaveEditId) editRebase("leaves", leaveForm, leaveEditId);   // v342
  if(!leaveForm.employee)return toast("Employee required");
  // Strict employee guard: force own name on save
  if(isEmployee()){
    if(!state.profile.employeeName) return toast("Your account has no employee profile. Contact admin.");
    leaveForm.employee = state.profile.employeeName;
  }
  const kind = leaveForm.kind || "full";
  if(kind === "full"){
    if(!leaveForm.from || !leaveForm.to) return toast("From and To dates required");
    if(leaveForm.from > leaveForm.to) return toast("From date must be before To date");
  } else if(kind === "half"){
    if(!leaveForm.from) return toast("Date required");
    leaveForm.to = leaveForm.from;
    if(!leaveForm.halfPart) leaveForm.halfPart = "first";
  } else if(kind === "hourly"){
    if(!leaveForm.from) return toast("Date required");
    if(!leaveForm.startTime || !leaveForm.endTime) return toast("Start and End times required");
    if(leaveForm.startTime >= leaveForm.endTime) return toast("End must be after Start");
    leaveForm.to = leaveForm.from;
  }
  const amount = computeLeaveAmount(leaveForm);
  if(!(await _hrTwiceGate("leaves", leaveForm, leaveEditId))) return;   // v342
  if(!(await fbSave("leaves", {
    id: leaveEditId || undefined,
    ..._withoutId(leaveForm),
    hours: amount.hours,
    days: amount.days,
    createdBy: state.profile.uid,
  }))) return;   // v342: a refused write keeps the form
  const _wasEditLv = !!leaveEditId;
  leaveForm = null; leaveEditId = null;
  render(); window.scrollTo({top:0,behavior:'smooth'});
  saveToast(_wasEditLv ? "Updated ✓" : "Added ✓");
}
async function saveLeaveAndNext(){
  if(!leaveForm.employee)return toast("Employee required");
  if(isEmployee()) return toast("Use Save for single entry");
  const kind = leaveForm.kind || "full";
  if(kind === "full"){
    if(!leaveForm.from || !leaveForm.to) return toast("From and To dates required");
    if(leaveForm.from > leaveForm.to) return toast("From date must be before To date");
  } else if(kind === "half"){
    if(!leaveForm.from) return toast("Date required");
    leaveForm.to = leaveForm.from;
  } else if(kind === "hourly"){
    if(!leaveForm.from) return toast("Date required");
    if(!leaveForm.startTime || !leaveForm.endTime) return toast("Start and End times required");
    if(leaveForm.startTime >= leaveForm.endTime) return toast("End must be after Start");
    leaveForm.to = leaveForm.from;
  }
  const amount = computeLeaveAmount(leaveForm);
  if(!(await _hrTwiceGate("leaves", leaveForm, null))) return;          // v342
  if(!(await fbSave("leaves", {
    id: undefined,
    ..._withoutId(leaveForm),
    hours: amount.hours,
    days: amount.days,
    createdBy: state.profile.uid,
  }))) return;   // v342
  const savedEmp = leaveForm.employee;
  leaveForm = {...leaveForm, employee:""};
  render();
  saveToast(`Saved for ${savedEmp} ✓ — Select next employee`);
}
function editLeave(id){
  const r = state.leaves.find(x=>x.id===id);
  if(r){
    // Ensure backward compatibility - older entries won't have kind/hours
    const leave = {...r, kind: r.kind || "full", dateAuto: false};
    if(!leave.startTime) leave.startTime = "10:00";
    if(!leave.endTime) leave.endTime = "12:00";
    if(!leave.halfPart) leave.halfPart = "first";
    leaveForm = leave;
    leaveEditId = id;
    render();
    rowOpened("leaves", r, leaveForm);
    window.scrollTo(0,0);
  }
}
async function delLeave(id){ await deleteWithUndo("leaves", id, "Leave deleted"); }
function cancelLeave(){ leaveForm = null; leaveEditId = null; render(); }
Object.assign(window, {saveLeave, saveLeaveAndNext, editLeave, delLeave, cancelLeave});
Object.defineProperty(window, 'leaveForm', {get:()=>leaveForm, set:v=>leaveForm=v, configurable:true});


// ═══════════════════════════════════════════════════════════════════════
//  HR REPORT
// ═══════════════════════════════════════════════════════════════════════
// ═══════════════════════════════════════════════════════════════════════
//  TECHNICAL REPORT — EXPORTS (PDF + Excel)
// ═══════════════════════════════════════════════════════════════════════
window.exportTechPDF = async function(){
  if(!canSeeReports()) return toast("Access denied");
  const rows = apprFilter(applyReportFilters(visibleRows(state.daily))).sort((a,b)=>{
    const d=(a.date||"").localeCompare(b.date||"");
    return d!==0?d:(a.entryNo||0)-(b.entryNo||0);
  });
  if(!rows.length) return toast("Nothing to report for this period and these filters");   // v342
  const cols = activeTechCols();
  const colDefs = TECH_COLUMNS.filter(c=>cols.includes(c.key));
  const period = getPeriod();
  const totalTasks = rows.length;
  const totalHours = rows.reduce((s,r)=>s+Number(r.duration||0),0);
  const workDays = new Set(rows.map(r=>`${r.employee}|${r.date}`)).size;
  const byCat = {}; rows.forEach(r=>{const c=r.taskCategory||"(none)";byCat[c]=(byCat[c]||0)+1;});
  const byStatus = statusCountsByWorkItem(rows);   // v125: count work items, not entries
  const lbl = (typeof reportFilterLabel==="function")?reportFilterLabel():"";

  const cellVal = (r,key)=>{
    if(key==="hours") return fmtHM(r.duration);
    if(key==="date") return fmtDate(r.date);
    if(key==="day") return r.day || dayName(r.date);
    if(key==="time") return (r.start&&r.end)?`${r.start}–${r.end}`:"";
    if(key&&key.startsWith("dev_")) return escapeHtml(techDeviceValue(r, key));
    if(key==="resolutionText") return escapeHtml(r.resolutionText||"");
    return escapeHtml(String(r[key]||""));
  };

  const bodyHTML = `
    <div class="actions no-print" style="padding:10px;background:#FFF8E1;border:1px solid #FFE082;border-radius:8px;margin-bottom:14px;text-align:center;font-size:13px;color:#7F6000">
      📄 In the print dialog, choose <strong>"Save as PDF"</strong>
      <br><br><button onclick="window.print()">🖨️ Print / Save as PDF</button>
      <button onclick="window.close()" style="background:#888">Close</button>
    </div>
    ${lbl?`<div style="font-size:11px;color:#03308B;background:#f0f4ff;border-radius:8px;padding:7px 12px;margin-bottom:12px"><strong>Filter:</strong> ${escapeHtml(lbl)}</div>`:''}
    <div class="ksec"><span class="kbad">01</span><h3>Executive Summary</h3></div>
    <div class="kr">
      <div class="kc kb"><div class="kl">Total Tasks</div><div class="kv">${totalTasks}</div><div class="ks">tasks</div></div>
      <div class="kc ko"><div class="kl">Total Hours</div><div class="kv">${fmtHM(totalHours)}</div><div class="ks">logged</div></div>
      <div class="kc kg"><div class="kl">Work Days</div><div class="kv">${workDays}</div><div class="ks">employee-days</div></div>
    </div>
    <div class="ksec"><span class="kbad">02</span><h3>Breakdown</h3></div>
    <table><thead><tr><th>Category</th><th style="text-align:right">Tasks</th></tr></thead>
      <tbody>${Object.keys(byCat).sort((a,b)=>byCat[b]-byCat[a]).map(c=>`<tr><td>${escapeHtml(c)}</td><td style="text-align:right;font-weight:700">${byCat[c]}</td></tr>`).join("")}</tbody></table>
    <table><thead><tr><th>Status (by work item)</th><th style="text-align:right">Work items</th></tr></thead>
      <tbody>${Object.keys(byStatus).sort((a,b)=>byStatus[b]-byStatus[a]).map(s=>`<tr><td>${escapeHtml(s)}</td><td style="text-align:right;font-weight:700">${byStatus[s]}</td></tr>`).join("")}</tbody></table>
    ${(typeof workItemsReportHTML==="function")?workItemsReportHTML(rows,"03"):""}
    <div class="ksec"><span class="kbad">04</span><h3>Detailed Entries (${rows.length})</h3></div>
    <table><thead><tr>${colDefs.map(c=>`<th>${escapeHtml(c.label)}</th>`).join("")}</tr></thead>
    <tbody>${rows.map(r=>`<tr>${colDefs.map(c=>`<td>${cellVal(r,c.key)}</td>`).join("")}</tr>`).join("")}</tbody></table>
    <script>setTimeout(()=>window.print(),500)<\/script>`;

  await openReportPDF("TECHNICAL_REPORT", period, bodyHTML, {ident:typeof prjOnly==="function"?prjOnly(rows):""});
  toast("PDF export ready!");
};

window.exportTechExcel = async function(){
  if(!await needLib("XLSX","Excel export")) return;
  if(!canSeeReports()) return toast("Access denied");
  try{
    const rows = apprFilter(applyReportFilters(visibleRows(state.daily))).sort((a,b)=>{
      const d=(a.date||"").localeCompare(b.date||"");
      return d!==0?d:(a.entryNo||0)-(b.entryNo||0);
    });
    if(!rows.length) return toast("Nothing to report for this period and these filters");   // v342
    const cols = activeTechCols();
    const colDefs = TECH_COLUMNS.filter(c=>cols.includes(c.key));
    const wb = XLSX.utils.book_new();
    const NAVY="03308B", GOLD="C9A84C", WHITE="FFFFFF";
    const hd={font:{bold:true,sz:10,color:{rgb:WHITE}},fill:{fgColor:{rgb:NAVY}}};
    const setC=(ws,a,v,s)=>{ws[a]={v:v,t:typeof v==='number'?'n':'s'};if(s)ws[a].s=s;};

    // Sheet 1: Tasks
    const ws={};
    const colLetter=(n)=>{let s="";n++;while(n>0){let m=(n-1)%26;s=String.fromCharCode(65+m)+s;n=Math.floor((n-1)/26);}return s;};
    const lastCol=colLetter(colDefs.length-1);
    // Branded title banner (navy background, gold text) — matches HR report
    setC(ws,'A1',`EJAF  •  TECHNICAL REPORT  —  ${getPeriod()}`,{font:{bold:true,sz:16,color:{rgb:GOLD}},fill:{fgColor:{rgb:NAVY}},alignment:{horizontal:"center",vertical:"center"}});
    ws['!merges']=[{s:{r:0,c:0},e:{r:0,c:colDefs.length-1}}];
    colDefs.forEach((c,i)=>setC(ws,`${colLetter(i)}2`,c.label,hd));
    rows.forEach((r,ri)=>{
      colDefs.forEach((c,ci)=>{
        let v=r[c.key]||"";
        if(c.key==="hours")v=fmtHM(r.duration);
        else if(c.key==="time")v=(r.start&&r.end)?`${r.start}–${r.end}`:"";
        else if(c.key==="date")v=fmtDate(r.date);
        else if(c.key==="day")v=r.day||dayName(r.date);
        else if(c.key&&c.key.startsWith("dev_"))v=techDeviceValue(r, c.key);
        setC(ws,`${colLetter(ci)}${ri+3}`,v,{font:{sz:10},fill:{fgColor:{rgb:ri%2?"F0F4FF":WHITE}}});
      });
    });
    ws['!ref']=`A1:${lastCol}${rows.length+2}`;
    ws['!cols']=colDefs.map(()=>({wch:16}));
    ws['!rows']=[{hpt:26}];
    XLSX.utils.book_append_sheet(wb,ws,"Technical Tasks");

    // Sheet 2: Summary
    const byCat={};rows.forEach(r=>{const c=r.taskCategory||"(none)";byCat[c]=(byCat[c]||0)+1;});
    const byStatus=statusCountsByWorkItem(rows);   // v125: count work items, not entries
    const _wis=(typeof buildWorkItems==="function")?buildWorkItems(rows):[];
    const ws2={};
    setC(ws2,'A1','TECHNICAL SUMMARY',{font:{bold:true,sz:14,color:{rgb:GOLD}},fill:{fgColor:{rgb:NAVY}}});
    setC(ws2,'A3','Total Tasks',{font:{bold:true}});setC(ws2,'B3',rows.length);
    setC(ws2,'A4','Total Hours',{font:{bold:true}});setC(ws2,'B4',fmtHM(rows.reduce((s,r)=>s+Number(r.duration||0),0)));
    setC(ws2,'A5','Work Days',{font:{bold:true}});setC(ws2,'B5',new Set(rows.map(r=>`${r.employee}|${r.date}`)).size);
    setC(ws2,'A7','BY CATEGORY',hd);setC(ws2,'B7','Count',hd);
    let rr=8;Object.keys(byCat).sort((a,b)=>byCat[b]-byCat[a]).forEach(c=>{setC(ws2,`A${rr}`,c);setC(ws2,`B${rr}`,byCat[c]);rr++;});
    rr++;setC(ws2,`A${rr}`,'BY STATUS',hd);setC(ws2,`B${rr}`,'Count',hd);rr++;
    Object.keys(byStatus).sort((a,b)=>byStatus[b]-byStatus[a]).forEach(s=>{setC(ws2,`A${rr}`,s);setC(ws2,`B${rr}`,byStatus[s]);rr++;});
    ws2['!ref']=`A1:B${rr}`;ws2['!cols']=[{wch:24},{wch:12}];
    XLSX.utils.book_append_sheet(wb,ws2,"Summary");

    // Sheet 3: Work Items — one row per JOB with its full status journey
    if(_wis.length){
      const ws3={};
      setC(ws3,'A1','WORK ITEMS',{font:{bold:true,sz:14,color:{rgb:GOLD}},fill:{fgColor:{rgb:NAVY}}});
      setC(ws3,'A2',`${_wis.length} job(s) · ${_wis.filter(w=>!w.closed).length} still open · from ${rows.length} entries`,{font:{italic:true,sz:10,color:{rgb:"6B7B8F"}}});
      const hdr=['Work item','Scope','First','Last','Status journey','Current status','Visits','Hours','Team'];
      hdr.forEach((h,i)=>setC(ws3,String.fromCharCode(65+i)+'4',h,{font:{bold:true,color:{rgb:"FFFFFF"}},fill:{fgColor:{rgb:NAVY}}}));
      _wis.forEach((w,i)=>{
        const row=5+i;
        const vals=[w.title,w.scopeLabel,w.firstDate,w.lastDate,w.timeline.map(t=>t.status).join(" → "),w.status,w.visits,fmtHM(w.hours),w.employees.join(", ")];
        vals.forEach((v,j)=>setC(ws3,String.fromCharCode(65+j)+row,v,{}));
      });
      ws3['!ref']=`A1:I${4+_wis.length}`;
      ws3['!cols']=[{wch:26},{wch:30},{wch:11},{wch:11},{wch:34},{wch:14},{wch:7},{wch:9},{wch:20}];
      XLSX.utils.book_append_sheet(wb,ws3,"Work Items");
    }

    xlSave(wb,`EJAF_Technical_Report_${todayStr()}.xlsx`);
    toast("Excel exported ✓");
  }catch(e){ toast("Export failed: "+(e.message||"error")); }
};


// ── Animated count-ups (respects reduced-motion; runs once per render) ──
window._runCountUps=function(root){
  try{
    if(window.matchMedia&&window.matchMedia("(prefers-reduced-motion: reduce)").matches){
      (root||document).querySelectorAll(".cnt").forEach(el=>{ el.textContent=_cntFmt(el); });
      return;
    }
    (root||document).querySelectorAll(".cnt").forEach(el=>{
      if(el.dataset.done)return; el.dataset.done="1";
      const target=Number(el.dataset.v)||0, t0=performance.now(), dur=650;
      const step=(now)=>{
        const p=Math.min(1,(now-t0)/dur), e=1-Math.pow(1-p,3);   // easeOutCubic
        el.textContent=_cntFmt(el, target*e);
        if(p<1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
  }catch(e){}
};
function _cntFmt(el,v){
  const t=(v===undefined)?Number(el.dataset.v)||0:v;
  const f=el.dataset.fmt||"int";
  if(f==="hm") return fmtHM(t);
  if(f==="money") return fmtMoney(Math.round(t));
  if(f==="days" && !Number.isInteger(Number(el.dataset.v)||0)) return String(+t.toFixed(1));   // v347: half of a trip shared by two projects is 1.5 days, not 2
  return String(Math.round(t));
}

// ═══════════════════════════════════════════════════════════════════════
//  APPROVALS — the supervisor's review queue (v144)
//  Grouped by person, because that is how a supervisor thinks: "what did
//  Ali submit this week?" — not "here are 40 unrelated rows".
// ═══════════════════════════════════════════════════════════════════════
window._apprView = window._apprView || "pending";

// Reports must never quietly omit work. When entries are pending the report
// says so, whether or not the exclusion switch is on.
function apprNotice(){
  try{
    const scope = applyReportFilters(visibleRows(state.daily||[]));
    const pend  = scope.filter(isPendingAppr).length;
    const ret   = scope.filter(isRejectedAppr).length;
    if(!pend && !ret) return "";
    const on = apprRequired();
    const bits=[]; if(pend) bits.push(`${pend} pending review`); if(ret) bits.push(`${ret} returned`);
    return `<div class="card" style="border-left:4px solid var(--warn);background:var(--warn-bg)">
      <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">
        <span style="font-size:var(--f-2xl)">⏳</span>
        <div style="flex:1;min-width:180px">
          <div style="font-size:var(--f-lg);font-weight:700;color:var(--warn-ink)">${bits.join(" · ")}</div>
          <div style="font-size:var(--f-sm);color:var(--warn-ink);opacity:.85;margin-top:2px;line-height:1.5">${on
            ? "These entries are EXCLUDED from the figures below until approved."
            : "These entries ARE included in the figures below — they have not been reviewed yet."}</div>
        </div>
        ${(isAdmin()||isHR())?`<button class="btn btn-sm btn-secondary" onclick="switchTab('Approvals')">Review →</button>`:""}
      </div></div>`;
  }catch(e){ return ""; }
}
window.apprNotice=apprNotice;

function renderApprovals(){
  if(!(isAdmin()||isHR())) return `<div class="card"><div class="empty">Reviewers only.</div></div>`;
  const all = visibleRows(state.daily||[]);
  const pending  = all.filter(isPendingAppr);
  const returned = all.filter(isRejectedAppr);
  const view = window._apprView;
  const rows = view==="returned" ? returned : pending;

  // group by employee, newest first inside each group
  const byEmp = {};
  rows.forEach(r=>{ const e=r.employee||"—"; (byEmp[e]=byEmp[e]||[]).push(r); });
  Object.values(byEmp).forEach(l=>l.sort((a,b)=>String(b.date).localeCompare(String(a.date))));
  const groups = Object.entries(byEmp)
    .map(([emp,list])=>({emp,list,hours:list.reduce((s,r)=>s+Number(r.duration||0),0)}))
    .sort((a,b)=>b.list.length-a.list.length);

  const enforce = apprRequired();
  const row = (r)=>{
    const mine = !canApprove(r);
    return `<div class="appr-row">
      <div style="flex:1;min-width:0">
        <div style="font-size:var(--f-lg);font-weight:700;color:var(--text)">
          #${r.entryNo||"—"} · ${fmtDate(r.date)} · ${fmtHM(r.duration)}
          ${apprBadge(r)}
        </div>
        <div style="font-size:var(--f-sm);color:var(--muted);margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">
          ${escapeHtml([r.project,r.area,r.site].filter(Boolean).join(" › ")||"—")}
          ${r.taskStatus?` · ${escapeHtml(r.taskStatus)}`:""}
        </div>
        ${r.resolutionText?`<div style="font-size:var(--f-sm);color:var(--muted);margin-top:3px;line-height:1.5">${escapeHtml(String(r.resolutionText).slice(0,140))}${String(r.resolutionText).length>140?"…":""}</div>`:""}
      </div>
      <div style="display:flex;gap:5px;flex-wrap:wrap;align-items:center">
        <button class="btn btn-sm btn-secondary" onclick="dhEdit('daily','${r.id}')" title="Open the full entry">${ICN.edit}</button>
        ${mine?`<span style="font-size:var(--f-2xs);color:var(--muted);max-width:96px;line-height:1.4">your own entry</span>`
        :`<button class="btn btn-sm" style="background:var(--ok);color:#fff;border:none;font-weight:700" onclick="approveEntry('${r.id}')">✓ Approve</button>
          <button class="btn btn-sm" style="background:var(--danger-bg);color:var(--danger);border:none;font-weight:700" onclick="rejectEntry('${r.id}')">↩ Return</button>`}
      </div>
    </div>`;
  };

  return `
  <div class="card" style="background:linear-gradient(135deg,var(--t1B3A6B,#1B3A6B) 0%,var(--t2E5FA3,#2E5FA3) 100%);color:#fff;padding:16px">
    <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap">
      <div>
        <div style="font-family:'DM Serif Display',serif;font-size:var(--f-4xl)">✅ Approvals</div>
        <div style="font-size:var(--f-sm);opacity:.85">Review work entries before they reach payroll reports</div>
      </div>
      <div style="text-align:center">
        <div style="font-family:'DM Serif Display',serif;font-size:var(--f-5xl);color:${pending.length?'#FFD54F':'#A5D6A7'}">${pending.length}</div>
        <div style="font-size:var(--f-2xs);letter-spacing:1px;opacity:.8">PENDING</div>
      </div>
    </div>
  </div>

  ${isAdmin()?`<div class="card" style="border-left:4px solid ${enforce?'var(--ok)':'var(--warn)'}">
    <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">
      <div style="flex:1;min-width:190px">
        <div style="font-size:var(--f-lg);font-weight:700;color:var(--text)">${enforce?"🔒":"🔓"} Reports count ${enforce?"approved entries only":"all entries"}</div>
        <div style="font-size:var(--f-sm);color:var(--muted);margin-top:3px;line-height:1.55">${enforce
          ? "Pending and returned entries are excluded from HR and Daily Log reports until approved."
          : "Nothing is excluded yet — reports show every entry and simply state how many are still pending. Turn this on once the team is used to submitting."}</div>
      </div>
      <button class="btn btn-sm ${enforce?"btn-secondary":""}" style="${enforce?"":"background:var(--ok);color:#fff;border:none;"}font-weight:700" onclick="toggleApprEnforce(${enforce?"false":"true"})">${enforce?"Turn off":"Turn on"}</button>
    </div>
  </div>`:""}

  <div class="card" style="padding:10px 12px">
    <div style="display:flex;gap:6px">
      <button class="btn ${view!=="returned"?"btn-primary":"btn-secondary"}" style="flex:1" onclick="window._apprView='pending';render()">⏳ Pending ${pending.length?`(${pending.length})`:""}</button>
      <button class="btn ${view==="returned"?"btn-primary":"btn-secondary"}" style="flex:1" onclick="window._apprView='returned';render()">↩ Returned ${returned.length?`(${returned.length})`:""}</button>
    </div>
  </div>

  ${groups.length===0
    ? `<div class="card"><div class="empty empty2"><span class="e-ic">${view==="returned"?"↩":"✅"}</span>
        <div class="e-t">${view==="returned"?"Nothing returned":"Everything reviewed"}</div>
        <div class="e-m">${view==="returned"?"No entries are waiting for an employee to fix":"No entries are waiting for your review"}</div></div></div>`
    : `${(function(){
        const pend=(typeof pendingAllVisible==="function")?pendingAllVisible():[];
        if(view==="returned" || !pend.length) return "";
        const people=[...new Set(pend.map(r=>(r.employee||"").trim()).filter(Boolean))];
        // Only worth offering when there is more than one person to approve;
        // with a single employee the per-person button already does the job and
        // a second button beside it is noise.
        if(people.length<2) return "";
        return `<div class="card" style="border-left:4px solid var(--ok)">
          <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">
            <div style="flex:1;min-width:150px">
              <div style="font-weight:700;font-size:var(--f-md)">${pend.length} entr${pend.length===1?"y":"ies"} waiting across ${people.length} people</div>
              <div style="font-size:var(--f-xs);color:var(--muted);line-height:1.6;margin-top:2px">
                Approve the lot in one pass. The confirmation shows the people and the dates covered.
              </div>
            </div>
            <button class="btn btn-sm" style="background:var(--ok);color:#fff;border:none;font-weight:700"
                    onclick="approveAllPending()"${window._apprBusy?" disabled":""}>
              ${window._apprBusy?"Approving\u2026":"\u2713 Approve all "+pend.length}</button>
          </div>
        </div>`;
      })()}` + groups.map(g=>`<div class="card">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:var(--s-2)">
          <div>
            <div style="font-family:'DM Serif Display',serif;font-size:var(--f-3xl);color:var(--text)">${escapeHtml(g.emp)}</div>
            <div style="font-size:var(--f-sm);color:var(--muted)">${g.list.length} entr${g.list.length===1?"y":"ies"} · ${fmtHM(g.hours)}</div>
          </div>
          ${view!=="returned" && g.list.some(r=>canApprove(r))
            ? `<button class="btn btn-sm" style="background:var(--ok);color:#fff;border:none;font-weight:700" onclick="approveAllFor(${jsArg(g.emp)})">✓ Approve all</button>`:""}
        </div>
        ${g.list.map(row).join("")}
      </div>`).join("")}`;
}
Object.assign(window,{renderApprovals});

// ═══ FORWARD-LOOKING ALERTS (v199) ══════════════════════════════════════
// dashAlerts() reports what HAS happened. These report what is ABOUT to: an
// invoice about to fall due, a project about to overrun, a warranty about to
// lapse. Every one of them is computable from data already held — the value is
// in the timing, because a warning after the fact is only a record.
function dashForecast(){
  const out=[];
  const today=(typeof todayStr==="function")?todayStr():new Date().toISOString().slice(0,10);
  const addDays=(d,n)=>{ const x=new Date(String(d)+"T00:00:00Z"); if(isNaN(x)) return ""; x.setUTCDate(x.getUTCDate()+n); return x.toISOString().slice(0,10); };
  const daysTo=(d)=>{ if(!d) return null;
    const a=new Date(String(d)+"T00:00:00Z"), b=new Date(today+"T00:00:00Z");
    return Math.round((a-b)/86400000); };

  // ── Money in: what is about to be due, and what is already late ──
  try{
    if(typeof invoicesFor==="function" && typeof invStatus==="function" && typeof invTotals==="function"){
      const live=invoicesFor("").filter(v=>{ const s=invStatus(v); return s!=="draft" && s!=="cancelled" && s!=="paid"; });
      const soon=live.filter(v=>{ const d=daysTo(invDueNow(v)); return d!=null && d>=0 && d<=7; });
      const late=live.filter(v=>{ const d=daysTo(invDueNow(v)); return d!=null && d<0; });
      if(soon.length){
        const amt=invOpenSum(soon, curBase());   // v342: each at its own rate, never dollars added to dinars
        out.push({ic:"\u{1F4C5}", t:`${soon.length} invoice${soon.length>1?"s":""} due within 7 days`,
          m:`${curFmt(amt, curBase())} expected \u2014 chase before it becomes overdue`, go:"Finance", c:statusColor("pending")});
      }
      if(late.length){
        const amt=invOpenSum(late, curBase());
        const worst=late.reduce((w,v)=>{ const d=-daysTo(invDueNow(v)); return d>w?d:w; },0);
        out.push({ic:"\u23F0", t:`${curFmt(amt, curBase())} overdue`,
          m:`${late.length} invoice${late.length>1?"s":""}, the oldest by ${worst} days`, go:"Finance", c:"#C62828"});
      }
    }
  }catch(e){}

  // ── Money out that has not left yet: a liability, not a cost ──
  try{
    if(typeof cashPosition==="function"){
      const cash=cashPosition(curBase());
      if(cash.net<0)
        out.push({ic:"\u{1F4B8}", t:`Cash position is negative: ${curFmt(cash.net, curBase())}`,
          m:`${curFmt(cash.payable, curBase())} owed out against ${curFmt(cash.receivable, curBase())} owed in`,
          go:"Finance", c:"#C62828"});
    }
    if(typeof advOutstandingTotals==="function"){
      const a=advOutstandingTotals();
      if(a.count)
        out.push({ic:"\u{1F4B3}", t:`${a.count} advance${a.count>1?"s":""} unaccounted for`,
          m:`${a.usd?"$"+a.usd.toLocaleString("en-US"):""}${a.usd&&a.iqd?" + ":""}${a.iqd?a.iqd.toLocaleString("en-US")+" IQD":""} still in pockets`,
          go:"Finance", c:"#E65100"});
    }
  }catch(e){}

  // ── Projects heading for trouble WHILE they can still be corrected ──
  try{
    if(typeof projectFinance==="function"){
      const losing=[], overrun=[];
      [...new Set((state.projects||[]).map(p=>String(p.name||"").trim()).filter(Boolean))].forEach(n=>{
        const f=projectFinance(n); if(!f) return;
        if(f.revenue>0 && f.margin<0) losing.push({n, f});
        const p=f.project, est=Number(p.estimatedHours||0);
        if(est>0 && f.hours>=est*0.9 && f.hours<est*1.4) overrun.push({n, pct:Math.round(f.hours/est*100)});
      });
      if(losing.length){
        const worst=losing.sort((a,b)=>a.f.margin-b.f.margin)[0];
        out.push({ic:"\u{1F4C9}", t:`${losing.length} project${losing.length>1?"s are":" is"} running at a loss`,
          m:`Worst: ${worst.n} at ${curFmt(worst.f.margin, worst.f.currency)}`, go:"Finance", c:"#C62828"});
      }
      overrun.forEach(o=>out.push({ic:"\u23F3", t:`${o.n} has used ${o.pct}% of its estimated hours`,
        m:"Re-estimate or raise a variation before it overruns", go:"Finance", c:"#8F6E22"}));
    }
  }catch(e){}

  // ── Warranties: the window to claim closes silently ──
  try{
    const soon=(state.devices||[]).filter(d=>{ const n=daysTo(devWarranty(d)); return n!=null && n>=0 && n<=45; });
    if(soon.length)
      out.push({ic:"\u{1F6E1}\uFE0F", t:`${soon.length} warrant${soon.length>1?"ies":"y"} expiring within 45 days`,
        m:"Raise any outstanding claim while the cover still stands", go:"Assets", c:"#8F6E22"});
  }catch(e){}

  // ── Maintenance about to fall due, not already overdue ──
  try{
    if(typeof pmNextDue==="function"){
      const due=(state.pmSchedules||[]).filter(s=>{ const n=daysTo(pmNextDue(s)); return n!=null && n>=0 && n<=7; });
      if(due.length)
        out.push({ic:"\u{1F6E0}\uFE0F", t:`${due.length} maintenance visit${due.length>1?"s":""} due this week`,
          m:due.slice(0,3).map(s=>s.title||s.system||"PM").join(", ")+(due.length>3?"\u2026":""),
          go:"Maintenance", c:"#1565C0"});
    }
  }catch(e){}

  // ── Quotations that expire unanswered are lost revenue ──
  try{
    if(typeof quoteEffectiveStatus==="function" && typeof quoteValidUntil==="function"){
      const soon=(state.quotes||[]).filter(q=>{
        if(quoteEffectiveStatus(q)!=="sent") return false;
        const n=daysTo(quoteValidUntil(q)); return n!=null && n>=0 && n<=7;
      });
      if(soon.length)
        out.push({ic:"\u{1F4B0}", t:`${soon.length} quotation${soon.length>1?"s":""} expiring within 7 days`,
          m:"Follow up before the offer lapses", go:"Finance", c:"#8F6E22"});
    }
  }catch(e){}

  // ── Service levels, before the breach rather than after ──
  try{
    if(typeof slaCompliance==="function"){
      (state.projects||[]).forEach(p=>{
        const s=slaCompliance(p.name);
        if(s && s.total>=3 && s.pct!=null && s.pct<85)
          out.push({ic:"\u{1F4E8}", t:`${p.name}: SLA compliance ${s.pct}%`,
            m:`${s.breached} of ${s.total} decided requests breached the agreed service level`, go:"Requests", c:"#C62828"});
      });
    }
  }catch(e){}

  return out;
}
window.dashForecast = dashForecast;

// ═══ BUSINESS HEALTH BAND (v199) ════════════════════════════════════════
// The app already computed every one of these figures; none of them reached a
// screen where a decision gets made. A margin discovered when the project ends
// is a post-mortem, not management. Admin-only, because the questions it
// answers — can we pay wages, who owes us — are not a technician's.
function dashHealth(){
  if(!(isAdmin() || hasCap("canAnalytics"))) return "";
  let cash=null, age=null, adv=null;
  try{ cash = (typeof cashPosition==="function") ? cashPosition(curBase()) : null; }catch(e){}
  try{ age  = (typeof invAgeing==="function")   ? invAgeing("", curBase())  : null; }catch(e){}
  try{ adv  = (typeof advOutstandingTotals==="function") ? advOutstandingTotals() : null; }catch(e){}

  // Portfolio margin, from the same engine the Finance tab uses.
  let rev=0, cost=0, live=0, losing=0;
  try{
    if(typeof projectFinance==="function"){
      [...new Set((state.projects||[]).map(p=>String(p.name||"").trim()).filter(Boolean))].forEach(n=>{
        const f=projectFinance(n); if(!f || f.revenue<=0) return;
        if(f.margin<0) losing++;
        if(!f.inBase) return;                    // other currency, no rate: never add raw
        rev+=f.inBase.revenue; cost+=f.inBase.cost; live++;
      });
    }
  }catch(e){}
  const margin=rev-cost;
  const mPct = rev>0 ? Math.round(margin/rev*100) : null;

  // Nothing financial recorded yet: say so plainly rather than showing a row
  // of zeros, which reads as a broken screen.
  const anything = (cash&&(cash.receivable||cash.payable)) || rev>0 || (adv&&adv.count);
  if(!anything) return "";

  const card=(icon,label,value,sub,colour,go)=>`
    <button class="hz-card"${go?` onclick="switchTab('${go}')"`:""}>
      <div class="hz-ic">${icon}</div>
      <div class="hz-v"${colour?` style="color:${colour}"`:""}>${value}</div>
      <div class="hz-l">${escapeHtml(label)}</div>
      ${sub?`<div class="hz-s">${sub}</div>`:""}
    </button>`;

  const overdue = age ? (age.buckets.d30.amount + age.buckets.d60.amount +
                         age.buckets.d90.amount + age.buckets.d90p.amount) : 0;

  return `<div class="card hz-wrap">
    <div class="sec-hdr">\u{1F4CA} Business health</div>
    <div class="hz-grid">
      ${rev>0?card("\u{1F4B9}","Portfolio margin",
          (mPct!=null?mPct+"%":"\u2014"),
          curFmt(margin, curBase()),
          margin<0?"#C62828":"#2E7D32","Finance"):""}
      ${cash?card("\u{1F4B0}","Owed to us", curFmt(cash.receivable, curBase()),
          overdue?`<span style="color:${statusColor("overdue")}">${curFmt(overdue, curBase())} overdue</span>`:"all within terms",
          "var(--t03308B,#03308B)","Finance"):""}
      ${cash?card("\u{1F4B8}","Owed by us", curFmt(cash.payable, curBase()),
          "unpaid expenses", cash.payable?"#E65100":"#2E7D32","Finance"):""}
      ${cash?card("\u2696\uFE0F","Net position", curFmt(cash.net, curBase()),
          cash.net<0?"more out than in":"in credit",
          cash.net<0?"#C62828":"#2E7D32","Finance"):""}
      ${(adv&&adv.count)?card("\u{1F4B3}","Advances open", String(adv.count),
          `${adv.usd?"$"+adv.usd.toLocaleString("en-US"):""}${adv.usd&&adv.iqd?" + ":""}${adv.iqd?adv.iqd.toLocaleString("en-US")+" IQD":""}`,
          "#E65100","Finance"):""}
      ${live?card("\u{1F3D7}\uFE0F","Projects priced", String(live),
          losing?`<span style="color:#C62828">${losing} at a loss</span>`:"none at a loss",
          losing?"#C62828":"#2E7D32","Finance"):""}
    </div>
    ${(cash&&cash.retentionHeld)?`<div class="hz-note">\u{1F510} ${curFmt(cash.retentionHeld, curBase())} of retention is held and is not collectable until released.</div>`:""}
    ${(cash&&cash.unconverted)?`<div class="hz-note warn">\u26a0 ${cash.unconverted} document(s) in another currency carry no exchange rate and are excluded from these figures.</div>`:""}
  </div>`;
}
window.dashHealth = dashHealth;

// ═══ BUSINESS HEALTH (v199) ═════════════════════════════════════════════
// Seven functions in the app compute the numbers that decide whether the
// company is well — cash position, ageing, margin, unbilled work, outstanding
// advances, SLA. Not one of them reached the dashboard, so the answers existed
// and nobody saw them. This surfaces them, and every tile opens the screen or
// the profile where the matter can actually be dealt with.
function renderHealth(){
  if(!(isAdmin()||hasCap("canAnalytics"))) return "";
  const cur=(typeof curBase==="function")?curBase():"IQD";
  const money=(n)=>(typeof curFmt==="function")?curFmt(n,cur):String(n);

  let cash=null, age=null, adv=null;
  try{ if(typeof cashPosition==="function") cash=cashPosition(cur); }catch(e){}
  try{ if(typeof invAgeing==="function") age=invAgeing("",cur); }catch(e){}
  try{ if(typeof advOutstandingTotals==="function") adv=advOutstandingTotals(); }catch(e){}

  // Portfolio margin, and the projects that need attention now.
  let rev=0, cost=0, loss=[], tight=[], unbilled=0;
  try{
    (state.projects||[]).forEach(p=>{
      const f=projectFinance(p.name);
      if(!f || f.revenue<=0) return;
      if(f.inBase){ rev+=f.inBase.revenue; cost+=f.inBase.cost; }   // base currency, each at its own rate
      if(f.level==="loss") loss.push({n:p.name, f});
      else if(f.level==="tight") tight.push({n:p.name, f});
      try{
        const b=invBillingPosition(p.name);
        if(b && b.unbilled>0){
          // in the project's currency — brought to base at the contract's rate (v276)
          const u=(typeof curConvert==="function") ? curConvert(b.unbilled, b.currency, cur, f.rate) : (b.currency===cur?b.unbilled:null);
          if(u!==null) unbilled+=u;
        }
      }catch(e){}
    });
  }catch(e){}
  const margin=rev-cost;
  const marginPct = rev>0 ? Math.round(margin/rev*100) : null;

  // Nothing to report is a legitimate state and should say so plainly rather
  // than showing a wall of zeros.
  if(!rev && !(cash&&(cash.receivable||cash.payable)) && !(adv&&adv.count)) return "";

  const tile=(label, value, colour, onclick, sub)=>`
    <button class="hl-tile"${onclick?` onclick="${escapeHtml(onclick)}"`:""}>
      <div class="hl-v"${colour?` style="color:${colour}"`:""}>${value}</div>
      <div class="hl-l">${escapeHtml(label)}</div>
      ${sub?`<div class="hl-s">${escapeHtml(sub)}</div>`:""}
    </button>`;

  const overdueAmt = age ? (age.buckets.d30.amount+age.buckets.d60.amount+
                            age.buckets.d90.amount+age.buckets.d90p.amount) : 0;

  return `<div class="card hl-card">
    <div class="sec-hdr" style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
      \u{1F4CA} Business health
      <span style="font-size:10px;color:var(--muted);font-weight:500;margin-left:auto">tap any figure to act on it</span>
    </div>
    <div class="hl-grid">
      ${rev>0?tile("Margin", (marginPct!=null?marginPct+"%":"\u2014"),
          margin<0?"#C62828":"#2E7D32", "window._finView='pl';switchTab('Finance')",
          money(margin)):""}
      ${cash?tile("Receivable", money(cash.receivable), "#2E7D32",
          "window._finView='invoices';switchTab('Finance')",
          overdueAmt?money(overdueAmt)+" overdue":"all within terms"):""}
      ${cash?tile("Payable", money(cash.payable), cash.payable?"#C62828":"#2E7D32",
          "window._finView='expenses';switchTab('Finance')", "expenses not yet paid"):""}
      ${cash?tile("Net position", money(cash.net), cash.net<0?"#C62828":"var(--t03308B,#03308B)",
          "window._finView='invoices';switchTab('Finance')",
          cash.net<0?"more owed out than in":"in your favour"):""}
      ${unbilled>0?tile("Not yet invoiced", money(unbilled), "#E65100",
          "window._finView='invoices';switchTab('Finance')", "earned, never billed"):""}
      ${adv&&adv.count?tile("Advances open", String(adv.count), "#E65100",
          "window._finView='advances';switchTab('Finance')",
          `${adv.usd?"$"+adv.usd.toLocaleString("en-US"):""}${adv.usd&&adv.iqd?" + ":""}${adv.iqd?adv.iqd.toLocaleString("en-US")+" IQD":""}`):""}
      ${cash&&cash.retentionHeld?tile("Retention held", money(cash.retentionHeld), "#8F6E22",
          "window._finView='invoices';switchTab('Finance')", "released on completion"):""}
    </div>
    ${(loss.length||tight.length)?`<div class="hl-flags">
      ${loss.map(x=>`<button class="hl-flag bad" onclick="openProfile('project',${jsArg(x.n)})">
        \u{1F4C9} ${escapeHtml(x.n)} <span>${x.f.marginPct}%</span></button>`).join("")}
      ${tight.map(x=>`<button class="hl-flag warn" onclick="openProfile('project',${jsArg(x.n)})">
        \u26A0 ${escapeHtml(x.n)} <span>${x.f.marginPct}%</span></button>`).join("")}
    </div>`:""}
    ${overdueAmt?`<div class="hl-note">\u23F0 The oldest unpaid money is ${({d90p:"over 90 days", d90:"61\u201390 days", d60:"31\u201360 days", d30:"1\u201330 days"})[["d90p","d90","d60","d30"].find(k=>age.buckets[k].amount>0)]} past due.</div>`:""}
    ${cash&&cash.unconverted?`<div class="hl-note">\u26a0 ${cash.unconverted} document(s) in another currency carry no exchange rate and are excluded from these figures.</div>`
     :age&&age.unconverted?`<div class="hl-note">\u26a0 ${age.unconverted} invoice(s) in another currency carry no rate and are excluded from these figures.</div>`:""}
  </div>`;
}
Object.assign(window,{renderHealth});

// ═══ BUSINESS HEALTH CARD (v199) ═══════════════════════════════════════
// Every figure below was already being computed — cashPosition, invAgeing,
// advOutstandingTotals, projectFinance — and none of it reached the screen
// where decisions get made. The engine was built and never wired up. This is
// the wiring, not new arithmetic: nothing here recalculates anything, so the
// dashboard can never disagree with the Finance tab.
function renderHealthCard(){
  if(!(isAdmin() || hasCap("canAnalytics"))) return "";
  if(typeof cashPosition!=="function") return "";
  let cash, age, adv;
  try{
    cash = cashPosition();
    age  = cash.ageing || {buckets:{}, total:0};
    adv  = (typeof advOutstandingTotals==="function") ? advOutstandingTotals() : {usd:0,iqd:0,count:0};
  }catch(e){ return ""; }

  // Portfolio margin, summed only over projects that actually carry a value.
  let rev=0, cost=0, loss=[], tight=[];
  try{
    (state.projects||[]).forEach(p=>{
      const f=(typeof projectFinance==="function")?projectFinance(p.name):null;
      if(!f || f.revenue<=0) return;
      if(f.inBase){ rev+=f.inBase.revenue; cost+=f.inBase.cost; }   // base currency, each at its own rate
      if(f.level==="loss") loss.push({n:p.name, m:f.margin, c:f.currency});
      else if(f.level==="tight") tight.push(p.name);
    });
  }catch(e){}
  const margin=rev-cost;
  const marginPct=rev>0?Math.round(margin/rev*100):null;
  const cur=cash.currency;

  // Nothing to report is worth saying plainly rather than showing four zeros.
  if(!rev && !cash.receivable && !cash.payable && !adv.count) return "";

  const tile=(label, value, colour, sub)=>`
    <div class="hc-tile">
      <div class="hc-v" style="color:${colour}">${value}</div>
      <div class="hc-l">${escapeHtml(label)}</div>
      ${sub?`<div class="hc-s">${sub}</div>`:""}
    </div>`;

  const overdue = (age.buckets.d30?age.buckets.d30.amount:0)
                + (age.buckets.d60?age.buckets.d60.amount:0)
                + (age.buckets.d90?age.buckets.d90.amount:0)
                + (age.buckets.d90p?age.buckets.d90p.amount:0);
  const worst = ["d90p","d90","d60","d30"].find(k=>age.buckets[k] && age.buckets[k].amount>0);
  const worstLb = {d90p:"over 90 days", d90:"61\u201390 days", d60:"31\u201360 days", d30:"1\u201330 days"}[worst];

  return `<div class="card hc-card">
    <div class="sec-hdr" style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
      \u{1F4C8} Business health
      <span style="margin-left:auto;font-size:10px;color:var(--muted);font-weight:500">tap a figure to see the detail</span>
    </div>
    <div class="hc-grid">
      ${rev>0?tile("Margin",
          `${curFmt(margin,cur)}${marginPct!=null?` <span style="font-size:11px;opacity:.75">(${marginPct}%)</span>`:""}`,
          margin<0?"#C62828":"#2E7D32",
          `on ${curFmt(rev,cur)} of contracted work`):""}
      ${tile("Owed to us", curFmt(cash.receivable,cur), cash.receivable?"var(--s1565C0,#1565C0)":"var(--muted)",
          overdue?`<span style="color:${statusColor("overdue")}">${curFmt(overdue,cur)} overdue</span>`:"all within terms")}
      ${tile("Owed by us", curFmt(cash.payable,cur), cash.payable?"#E65100":"var(--muted)",
          "unpaid expenses")}
      ${tile("Net position", curFmt(cash.net,cur), cash.net<0?"#C62828":"#2E7D32",
          cash.net<0?"more going out than coming in":"in your favour")}
      ${adv.count?tile("In pockets",
          [adv.usd?("$"+adv.usd.toLocaleString("en-US")):"", adv.iqd?(adv.iqd.toLocaleString("en-US")+" IQD"):""].filter(Boolean).join(" + ")||"\u2014",
          "#8F6E22", `${adv.count} advance${adv.count>1?"s":""} unsettled`):""}
      ${cash.retentionHeld?tile("Retention held", curFmt(cash.retentionHeld,cur), "#6D4C41",
          "not collectable until released"):""}
    </div>
    ${loss.length?`<div class="hc-note bad">\u26A0 ${loss.length} project${loss.length>1?"s are":" is"} running at a loss:
      ${loss.slice(0,3).map(l=>`<button class="hc-link" onclick="window._profile={kind:'project',id:${jsArg(l.n)}};render()">${escapeHtml(l.n)}</button>`).join(", ")}${loss.length>3?"\u2026":""}</div>`:""}
    ${tight.length?`<div class="hc-note warn">\u26A1 ${tight.length} project${tight.length>1?"s have":" has"} less than 15% margin left:
      ${tight.slice(0,3).map(n=>`<button class="hc-link" onclick="window._profile={kind:'project',id:${jsArg(n)}};render()">${escapeHtml(n)}</button>`).join(", ")}${tight.length>3?"\u2026":""}</div>`:""}
    ${(worst&&overdue)?`<div class="hc-note bad">\u23F0 The oldest unpaid money is ${escapeHtml(worstLb)} past due.</div>`:""}
    ${cash.unconverted?`<div class="hc-note warn">${cash.unconverted} document(s) in another currency carry no exchange rate and are excluded from these figures.</div>`:""}
    <div class="hc-acts">
      <button class="btn btn-sm btn-secondary" onclick="window._finView='invoices';switchTab('Finance')">Invoices</button>
      <button class="btn btn-sm btn-secondary" onclick="window._finView='pl';switchTab('Finance')">Profit &amp; loss</button>
      ${adv.count?`<button class="btn btn-sm btn-secondary" onclick="window._finView='advances';switchTab('Finance')">Advances</button>`:""}
    </div>
  </div>`;
}
Object.assign(window,{renderHealthCard});
// v324: one save at a time (see oneSaveWrap in 01-core.js)
oneSaveWrap(["saveOT", "saveOTAndNext"], "ot");
oneSaveWrap(["saveTr", "saveTrAndNext"], "tr");
oneSaveWrap(["saveLeave", "saveLeaveAndNext"], "leave");
