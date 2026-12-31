// Jump straight to where the status list is maintained. It lives under
// Entry Manage rather than the project form, which is not obvious from here.
window.goProjStatusEditor = function(){
  if(!isAdmin()) return toast("Admin only");
  window._emView="requests";
  if(typeof switchTab==="function") switchTab("Entry Manage"); else render();
};

// The currency a project's money fields are in: its contract's, else the base.
function _projCur(){
  const c = window.projForm && window.projForm.contractCurrency;
  return (typeof CUR_CODES!=="undefined" && CUR_CODES.includes(c)) ? c : (typeof curBase==="function" ? curBase() : "IQD");
}
function renderProjects(){
  const allDepts = deptNames();
  if(!projForm) projForm={name:"", dept: allDepts[0] || ""};

  // Group projects by department dynamically
  const g = {};
  allDepts.forEach(d => g[d] = []);
  g["(uncategorized)"] = [];
  state.projects.forEach(p => {
    if(g[p.dept]) g[p.dept].push(p);
    else g["(uncategorized)"].push(p);
  });

  if(allDepts.length === 0){
    return `<div class="card" style="background:#FFF8E1;border:1px solid #FFE082">
      <div class="card-title" style="color:#7F6000">⚠ No Departments Yet</div>
      <p style="font-size:13px;color:#7F6000;line-height:1.6">
        Before adding projects, you need to create at least one department.<br>
        Go to <strong>Departments</strong> tab to add your first department.
      </p>
    </div>`;
  }

  // v347: only an admin saves a project. HR and Support were offered the whole
  // form (and Import) and told "Admin only" at the last step; they now read it.
  const can = isAdmin(), pv = (can || projEditId) ? (window._projView || "list") : "list";
  let h = can ? _pills('_projView',[{id:"list",ic:"📁",lb:"Projects"},{id:"add",ic:"➕",lb:"Add Project"}]) : "";
  if(pv==="add")  h += `<div class="card">
    <div class="sec-hdr">${projEditId?(can?"Edit":"View"):"Add"} Project</div>
    ${can?"":`<p style="font-size:12px;color:var(--muted);margin:0 0 10px">Only an admin can change a project.</p><fieldset disabled style="border:0;padding:0;margin:0;min-width:0">`}
    <div class="form-grid">
      <div class="field"><label>Name <span class="req">*</span></label><input value="${escapeHtml(projForm.name)}" oninput="window.projForm.name=this.value" placeholder="e.g. New Project">${projEditId?placeWasNote(state.projects.find(p=>p.id===projEditId)):""}</div>
      <div class="field"><label>Estimated Hours <span style="font-size:10px;color:var(--muted)">(for % progress)</span></label>
        <input type="number" min="0" step="1" value="${projForm.estimatedHours||""}" oninput="window.projForm.estimatedHours=this.value" onchange="render()" placeholder="e.g. 108"></div>
      <div class="field"><label>Estimated Days <span style="font-size:10px;color:var(--muted)">(1 day = ${WORK_HOURS_PER_DAY} man-hours, auto-syncs)</span></label>
        <input type="number" min="0" step="0.5" value="${projForm.estimatedHours?(Math.round(Number(projForm.estimatedHours)/WORK_HOURS_PER_DAY*10)/10):""}" oninput="window.projForm.estimatedHours=String(Math.round(Number(this.value||0)*WORK_HOURS_PER_DAY*10)/10)" onchange="render()" placeholder="e.g. 12"></div>
      <div class="field" style="grid-column:1/-1">
        <label>📜 Contract terms <span style="font-size:var(--f-2xs);color:var(--muted)">(optional — leave blank to use the global SLA)</span></label>
      </div>
      <div class="field"><label>SLA response (hours)</label>
        <input type="number" min="0" step="0.5" value="${projForm.slaResponseHrs||""}" oninput="window.projForm.slaResponseHrs=this.value" placeholder="e.g. 4"></div>
      <div class="field"><label>SLA resolve (hours)</label>
        <input type="number" min="0" step="1" value="${projForm.slaResolveHrs||""}" oninput="window.projForm.slaResolveHrs=this.value" placeholder="e.g. 24"></div>
      <div class="field"><label>Contract value (${_projCur()})</label>
        <input type="number" min="0" step="1000" value="${projForm.contractValue||""}" oninput="window.projForm.contractValue=this.value" placeholder="e.g. 12000000"></div>
      <div class="field"><label>Cost per hour (${_projCur()})</label>
        <input type="number" min="0" step="500" value="${projForm.hourlyCost||""}" oninput="window.projForm.hourlyCost=this.value" placeholder="e.g. 15000"></div>
      ${(()=>{ // The full Finance P&L (v276) — it used to show hours and per diem only.
        const f = (typeof projectFinance==="function" && projForm.name) ? projectFinance(projForm.name) : null;
        if(!f || !(f.cost>0 || f.revenue>0)) return "";
        const col = f.level==="loss"?"var(--danger)":f.level==="tight"?"var(--warn)":"var(--ok)";
        const m = v => curFmt(v, f.currency);
        const parts = [`labour ${m(f.labour)}`, f.otCost?`overtime ${m(f.otCost)}`:"", f.perDiem?`per diem ${m(f.perDiem)}`:"",
                       f.material?`material ${m(f.material)}`:"", f.expenses?`expenses ${m(f.expenses)}`:"", f.claims?`employee claims ${m(f.claims)}`:""].filter(Boolean).join(" + ");
        return `<div class="field" style="grid-column:1/-1">
          <div style="border:1px solid var(--line);border-left:4px solid ${col};border-radius:var(--r-md);padding:var(--s-3)">
            <div style="font-size:var(--f-sm);color:var(--muted);font-weight:700">COST SO FAR — SAME AS THE FINANCE P&amp;L</div>
            <div style="font-size:var(--f-lg);margin-top:4px;line-height:1.7">
              ${parts} = <strong>${m(f.cost)}</strong>${f.revenue>0?` of ${m(f.revenue)}`:""}
              ${f.margin!==null?`<br><strong style="color:${col}">Margin: ${m(f.margin)} (${f.marginPct}%)</strong>`:""}
              ${(f.costUnconverted||[]).length?`<br><span style="font-size:var(--f-sm);color:var(--danger)">⚠ ${escapeHtml(f.costUnconverted.join(" and "))} left out — no exchange rate</span>`:""}
            </div></div></div>`; })()}
      ${typeof prjFormHTML==="function"?prjFormHTML():""}
      <div class="field"><label>Department</label><select onchange="window.projForm.dept=this.value;render()">
        ${allDepts.map(d=>`<option ${projForm.dept===d?"selected":""}>${escapeHtml(d)}</option>`).join("")}
      </select></div>
      <div class="field"><label>Status
        ${isAdmin()?`<button type="button" onclick="goProjStatusEditor()" style="background:none;border:none;color:var(--ink-brand);font-size:10px;font-weight:700;cursor:pointer;padding:0;text-decoration:underline">\u2699 edit the list</button>`:""}</label>
        <select onchange="window.projForm.status=this.value">
        <option value="">—</option>
        ${(()=>{
          const opts=getProjStatusList(), cur=projForm.status||"";
          // Keep a status that is no longer in the list: without this the browser
          // falls back to the first option and the form silently shows "\u2014"
          // while the record still holds the old value.
          const all=(cur && !opts.includes(cur)) ? [cur, ...opts] : opts;
          return all.map(s=>`<option ${cur===s?"selected":""}>${escapeHtml(s)}</option>`).join("");
        })()}
      </select>
      ${(projForm.status && !getProjStatusList().includes(projForm.status))
        ? `<div style="font-size:10px;color:#E65100;margin-top:4px;line-height:1.5">\u26a0 "${escapeHtml(projForm.status)}" is no longer in the status list \u2014 kept so it is not lost. Re-add or rename it in <strong>Settings \u2192 Entry Manage \u2192 Requests</strong>.</div>`
        : ""}</div>
    </div>
    ${can?"":`</fieldset>`}
    <div class="btn-row">
      ${can?`<button class="btn btn-primary" onclick="saveProj()">${projEditId?"Update":"Add"}</button>`:""}
      ${projEditId?`<button class="btn btn-ghost" onclick="cancelProj()">${can?"Cancel":"Back"}</button>`:""}
    </div>
  </div>

  ${can?`<div class="card" style="background:#E0F2F1;border:1px solid #80CBC4">
    <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap">
      <div style="flex:1;min-width:200px">
        <div style="font-weight:700;color:#00695C;font-size:14px">📥 Bulk Import</div>
        <p style="font-size:12px;color:#004D40;margin:4px 0 0;line-height:1.5">Use the <strong>📥 Import</strong> button on any department below to upload projects, areas & sites from a CSV/Excel file. Columns: <strong>Project · Area Name · Site Name · Status</strong>.</p>
      </div>
      <button class="btn btn-sm" style="background:#00897B;color:white;border:none;font-weight:700" onclick="downloadImportTemplate()">⬇ Template</button>
    </div>
  </div>`:""}`;
  if(pv==="list") h += prjLeftBar() + `
  <div style="display:flex;justify-content:flex-end;gap:8px;flex-wrap:wrap;margin:0 0 8px">${isAdmin()&&typeof prjColorAll==="function"&&(state.projects||[]).some(p=>!prjHex(p.color))?`<button class="btn btn-sm btn-secondary" onclick="prjColorAll()" title="A colour for every project that has none">\u{1F3A8} Project colours</button>`:""}<button class="btn btn-sm btn-secondary" onclick="sitesMapOpen('')" title="Every site with a GPS position, on one map">\u{1F5FA} Sites map</button>${typeof galCan==="function"&&galCan()?`<button class="btn btn-sm btn-secondary" onclick="galOpen({})" title="Every photo of a site, by date">\u{1F4F7} Site photos</button>`:""}</div>
  ${Object.keys(g).filter(d=>g[d].length>0 || allDepts.includes(d)).map(d=>{
    const isUncategorized = d === "(uncategorized)";
    const color = isUncategorized ? "#6B7B8F" : deptColor(d);
    return `<div class="card">
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">
        <div class="card-title" style="margin:0">${isUncategorized?`<span style="color:var(--t6B7B8F,#6B7B8F)">${d}</span>`:deptBadgeDyn(d)} · ${g[d].length} project${g[d].length===1?"":"s"}</div>
        ${!isUncategorized&&can?`<button class="btn btn-sm" style="background:#00897B;color:white;border:none;font-weight:700;font-size:11px" onclick="importProjectsForDept(${jsArg(d)})" title="Import projects/sites/equipment from CSV or Excel">📥 Import</button>`:''}
      </div>
      ${g[d].length===0?emptyState({icon:"\u{1F3D7}\uFE0F",title:"No projects in this department",
      why:"A project is what every hour, report, cost and invoice attaches to. Nothing else in the app can be recorded until one exists.",
      steps:["Give it a name the client would recognise","Add the areas and sites you will visit","Set the estimated hours and the hourly cost so profitability works"],
      action:can&&{label:"+ Add the first project", onclick:`projNew(${JSON.stringify(d)})`},   // v330: projNew did not exist, so the button did nothing
      hint:can?"You can add areas and sites later \u2014 the name alone is enough to start.":"Only an admin can add one."}):`<div class="proj-chips">${g[d].map(p=>{const areaCount=(p.areas&&p.areas.length)?p.areas.length:((p.sites&&p.sites.length)?1:0);const pI=typeof prjIdent==="function"?prjIdent(p.name):null;return `<span class="proj-chip" style="border-left:${pI?5:3}px solid ${pI?pI.color:color}"><span style="cursor:pointer" title="Tap to edit" onclick="editProj('${p.id}')">${pI&&pI.logo?prjMark(p.name):""}${escapeHtml(p.name)}</span>${areaCount>0?`<span style="font-size:9px;background:var(--s1565C0,#1565C0);color:white;padding:1px 5px;border-radius:8px;margin-left:4px">${areaCount} 🗺️</span>`:''}
        <button class="btn btn-sm" style="padding:2px 6px;background:var(--s1565C0,#1565C0);color:white;border:none" onclick="openSitesModal('${p.id}')" title="Manage areas & sites">${ICN.pin}</button>
        <button aria-label="Edit" class="btn btn-sm btn-secondary" onclick="editProj('${p.id}')" style="padding:2px 6px">${ICN.edit}</button>
        <button aria-label="Delete" class="btn btn-sm btn-danger" onclick="delProj('${p.id}')" style="padding:2px 6px">${ICN.del}</button></span>`}).join("")}</div>`}
    </div>`;
  }).join("")}`;
  return h;
}

// v370: a rename moves (or, for a project, counts) every record that carries the name. On a phone
// new to the account the entries older than 120 days, or a whole list, can still be on their way:
// they kept the old name, cut off from the person, the department or the project.
function _renameHold(){
  if(winAllLoaded() && !(window._loadedCols && SYNC_SUBS.some(s=>!window._loadedCols.has(s[0])))) return false;
  toast("\u26a0 Not renamed: the older records are still on their way to this phone. Try again in a moment, on a good signal", 6000);
  return true;
}
async function saveProj(){
  if(!isAdmin()) return toast("Admin only");
  const form=projForm, id=projEditId;   // v359: a rename takes a while; another form may be opened meanwhile
  const cleanName=(form.name||"").trim();
  if(!cleanName) return toast("Project name is required");
  const dup=(state.projects||[]).find(p=>(p.name||"").trim().toLowerCase()===cleanName.toLowerCase() && p.id!==id);
  if(dup) return toast("⚠ A project with this name already exists");
  // Preserve existing areas/codes when editing (the form only edits name/dept/status/hours)
  let existing = id ? state.projects.find(p=>p.id===id) : null;
  let areas = existing ? getProjectAreas(existing) : [];
  let codes = existing ? (existing.codes||[]) : [];
  // v282: keep every field this form does not edit (contract currency and
  // rate, the code rule, the baseline \u2026) \u2014 a plain write used to drop them.
  // v359: records name their project as text. A rename moves them all (95-project-names.js);
  // from v339 to v358 it was refused.
  const _oldName = existing ? String(existing.name||"").trim() : "";
  let moved = null;
  if(existing && _oldName !== cleanName){
    moved = await projRename(id, cleanName);
    if(!moved){ render(); return; }                       // projRename has said why; the form stays as typed
    existing = state.projects.find(p=>p.id===id) || existing;   // with its former names
    areas = getProjectAreas(existing); codes = existing.codes||[];
  } else if(!existing && !(await projNameFree(cleanName))) return;
  if(!(await fbSave("projects",editMerge("projects",{
    ...(existing || {}),
    id: id||undefined,
    name: cleanName,
    dept: form.dept||"",
    status: form.status||"",
    estimatedHours: Number(form.estimatedHours||0),
    slaResponseHrs: Number(form.slaResponseHrs||0),
    slaResolveHrs:  Number(form.slaResolveHrs||0),
    contractValue:  Number(form.contractValue||0),
    hourlyCost:     Number(form.hourlyCost||0),
    color: typeof prjHex==="function" ? prjHex(form.color) : (form.color||""),   // v341: its own identity
    logo:  form.logo||"", logoW: form.logo?Number(form.logoW||0):0, logoH: form.logo?Number(form.logoH||0):0,
    areas, codes,
  })))) return;   // v342: a refused save keeps the form (fbSave has said why)
  if(moved) prjSay(cleanName, moved); else toast(id?"Project updated ✓":"Project added ✓");
  if(projForm!==form) return render();           // another project was opened meanwhile
  projForm=null; projEditId=null; window._projView='list'; render();
}
function editProj(id){const r=state.projects.find(p=>p.id===id);if(r){projForm={...r};projEditId=id;editOpened("projects",r);window._projView='add';render();window.scrollTo(0,0);}}
async function delProj(id){if(await uiConfirm("Delete?")){if(await fbDelete("projects",id)) toast("Deleted");}}
// v330: "+ Add the first project" in an empty department opens the Add Project
// form with that department already chosen.
window.projNew = function(dept){
  projForm = {name:"", dept: dept || deptNames()[0] || ""}; projEditId = null;
  window._projView = "add"; render(); window.scrollTo(0, 0);
};
function cancelProj(){projForm=null;projEditId=null;window._projView='list';render();}
Object.assign(window,{saveProj,editProj,delProj,cancelProj});
Object.defineProperty(window,'projForm',{get:()=>projForm,set:v=>projForm=v});

// ═══════════════════════════════════════════════════════════════════════
//  LOCATIONS (HR+)
// ═══════════════════════════════════════════════════════════════════════
function renderLocations(){
  return `<div class="card">
    <div class="sec-hdr">${locEditId?"Edit":"Add"} Location</div>
    <div class="form-grid full">
      <div class="field"><label>City Name <span class="req">*</span></label>
        <input value="${escapeHtml(locForm)}" oninput="window.locForm=this.value" placeholder="e.g. Mosul"></div>
    </div>
    <div class="btn-row">
      <button class="btn btn-primary" onclick="saveLoc()">${locEditId?"Update":"Add"}</button>
      ${locEditId?`<button class="btn btn-ghost" onclick="cancelLoc()">Cancel</button>`:""}
    </div>
  </div>
  <div class="card">
    <div class="card-title">Locations · ${state.locations.length}</div>
    <div class="proj-chips">${state.locations.map(l=>`<span class="proj-chip">📍 ${escapeHtml(l.name)}
      <button aria-label="Edit" class="btn btn-sm btn-secondary" onclick="editLoc('${l.id}')" style="padding:2px 6px">${ICN.edit}</button>
      <button aria-label="Delete" class="btn btn-sm btn-danger" onclick="delLoc('${l.id}')" style="padding:2px 6px">${ICN.del}</button></span>`).join("")}</div>
  </div>`;
}
// v342: the id of a new location or department came from its Latin letters
// alone: a name in Arabic or Kurdish was refused as "Invalid name", and
// after a rename (Erbil → Hawler) adding "Erbil" again wrote over the renamed
// one, which kept the id. Now a taken or empty id gets a new one.
function _listId(list, name, max){
  const s = name.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,max);
  return (s && !(list||[]).some(x=>x.id===s)) ? s : Date.now().toString(36)+Math.random().toString(36).slice(2,6);
}
async function saveLoc(){
  const name=(locForm||"").trim();
  if(!name)return toast("City name required");
  if(state.locations.find(l=>(l.name||"").trim().toLowerCase()===name.toLowerCase()&&l.id!==locEditId))return toast("Already exists");
  const id=locEditId||_listId(state.locations,name,40);

  // ── Cascade rename if name changed (Admin only) ──
  let oldName = null;
  if(locEditId){
    const existing = state.locations.find(l=>l.id===locEditId);
    if(existing && existing.name !== name) oldName = existing.name;
  }
  if(oldName && !isAdmin()) return toast("Only Admin can rename locations");
  if(oldName && _renameHold()) return;   // v370
  if(oldName){
    const affected = state.daily.filter(r=>hasPlace(r,"location",oldName)).length
      + state.overtime.filter(r=>hasPlace(r,"location",oldName)).length
      + state.travel.filter(r=>hasPlace(r,"location",oldName)).length;
    if(affected > 0 && !await uiConfirm(`Rename "${oldName}" → "${name}"?\n\nThis will update ${affected} record(s).\n\nThis cannot be undone.`, {okText:"Rename", danger:false})) return;
  }

  if(!(await fbSave("locations",{id,name}))) return;

  if(oldName){
    const synced = await cascadeRenameLocation(oldName, name);
    if(state.globalLocationFilter===oldName) state.globalLocationFilter = name;   // v370: a filter left on the old name showed empty reports
    if(dailyLocFilter===oldName) dailyLocFilter = name;
    if(!window._cascadeFailed) toast(`✓ Renamed & synced ${synced} record(s)`);
  } else {
    saveToast("Saved ✓");
  }
  locForm="";locEditId=null; render();   // v347: the box kept the saved name when there was no signal
}
function editLoc(id){const r=state.locations.find(l=>l.id===id);if(r){locForm=r.name;locEditId=id;render();window.scrollTo(0,0);}}
async function delLoc(id){if(await uiConfirm("Delete?")){if(await fbDelete("locations",id)) toast("Deleted");}}
function cancelLoc(){locForm="";locEditId=null;render();}
Object.assign(window,{saveLoc,editLoc,delLoc,cancelLoc});
Object.defineProperty(window,'locForm',{get:()=>locForm,set:v=>locForm=v});

// ═══════════════════════════════════════════════════════════════════════
//  USERS (ADMIN ONLY)
// ═══════════════════════════════════════════════════════════════════════
function renderUsers(){
  if(!isAdmin())return `<div class="card"><div class="empty">Access denied — Admin only</div></div>`;
  if(!userForm)userForm={name:"",email:"",password:"",role:"employee",employeeName:"",branch:"",userDept:"",jobTitle:"",supervisorName:"",isSupervisor:false};
  const uv = window._usersView || "team";
  const _up=(id,ic,lb)=>`<button onclick="window._usersView='${id}';window.__navFade=true;render()" style="flex:1;padding:10px 6px;border:none;border-radius:8px;font-weight:700;font-size:12px;cursor:pointer;background:${uv===id?'var(--t03308B,#03308B)':'var(--tE8EEF7,#E8EEF7)'};color:${uv===id?'var(--acc,#C9A84C)':'var(--t1B3A6B,#1B3A6B)'}">${ic} ${lb}</button>`;
  let h = `<div style="display:flex;gap:6px;margin-bottom:14px;flex-wrap:wrap">${_up("team","👥","Team Members")}${_up("add","➕","Add User")}${_up("tags","🏷️","Nametags")}${_up("perms","🔐","Permissions")}</div>`;
  if(uv==="add")  h += `<div class="card">
    <div class="sec-hdr">${userEditId?"Edit":"Add"} User</div>
    ${!userEditId?`<div style="background:#FFF8E1;border:1px solid #FFE082;border-radius:8px;padding:10px;font-size:12px;color:#7F6000;margin-bottom:14px">
      <strong>⚠ How user creation works:</strong><br>
      1. This creates a new account temporarily signing you out and into the new account<br>
      2. You'll be signed back in automatically as Admin after creation<br>
      <em>If issues occur, you can also add users manually from Firebase Console.</em>
    </div>`:""}
    <div class="form-grid">
      <div class="field full"><label>Display Name <span class="req">*</span></label>
        <input value="${escapeHtml(userForm.name)}" oninput="window.userForm.name=this.value" placeholder="Full name"></div>
      <div class="field full"><label>Email <span class="req">*</span></label>
        <input type="email" value="${escapeHtml(userForm.email)}" oninput="window.userForm.email=this.value" placeholder="user@ejaftech.com">${userEditId?`<div style="font-size:10px;color:#888;margin-top:3px">ℹ️ Updates the profile email (used for display &amp; linking). The sign-in email stays unchanged.</div>`:""}</div>
      ${!userEditId?`<div class="field full"><label>Temp Password <span class="req">*</span></label>
        <input type="text" value="${escapeHtml(userForm.password)}" oninput="window.userForm.password=this.value" placeholder="Min 6 chars"></div>
      <div class="field full" style="background:#FFF8E1;padding:10px;border-radius:8px;border:1px solid #FFE082"><label style="color:#7F6000">🔒 YOUR Admin Password <span class="req">*</span></label>
        <input type="password" value="${escapeHtml(userForm.adminPassword||'')}" oninput="window.userForm.adminPassword=this.value" placeholder="Your own password (to confirm action)">
        <p style="font-size:11px;color:#7F6000;margin-top:6px;line-height:1.5">Required: We sign back in as you after creating the new user, so Firestore lets us save their profile properly.</p></div>`:""}
      <div class="field"><label>Role <span class="req">*</span></label>
        <select onchange="window.userForm.role=this.value;render()">
          <optgroup label="Management">
            <option value="admin"   ${userForm.role==="admin"  ?"selected":""}>👑 Admin — Full access</option>
            <option value="owner"   ${userForm.role==="owner"  ?"selected":""}>🏛 Owner — Identical to Admin</option>
            <option value="support" ${userForm.role==="support"?"selected":""}>🛠 Support — Full except Users</option>
          </optgroup>
          <optgroup label="Operations">
            <option value="hr"       ${userForm.role==="hr"      ?"selected":""}>📋 HR / Manager</option>
            ${userForm.role==="manager"?`<option value="manager" selected>📋 Manager</option>`:""/* v347: an account with this role was shown as "Admin" here */}
            <option value="it"       ${userForm.role==="it"      ?"selected":""}>💻 IT — Dashboard + Work Instructions</option>
            <option value="employee" ${userForm.role==="employee"?"selected":""}>👤 Employee — Own data only</option>
          </optgroup>
          <optgroup label="External">
            <option value="client"   ${userForm.role==="client"  ?"selected":""}>🏢 Client — Project portal only</option>
          </optgroup>
        </select></div>

      ${userForm.role!=="client"?`
      <div class="field"><label>🏙️ Branch / City</label>
        <select onchange="window.userForm.branch=this.value">
          <option value="">— Select Branch —</option>
          ${(state.branches||[]).map(b=>{const n=(b.name||"").trim();return `<option value="${escapeHtml(n)}" ${n===(userForm.branch||"").trim()?"selected":""}>${escapeHtml(n)}</option>`}).join("")}
        </select>
        ${(state.branches||[]).length===0?`<p style="font-size:11px;color:#C62828;margin-top:4px">No branches yet — add them in the Branches tab first.</p>`:''}</div>
      <div class="field"><label>🏢 Department</label>
        <select onchange="window.userForm.userDept=this.value">
          <option value="">— Select Department —</option>
          ${state.departments.map(d=>{const n=(d.name||"").trim();return `<option value="${escapeHtml(n)}" ${n===(userForm.userDept||"").trim()?"selected":""}>${escapeHtml(n)}</option>`}).join("")}
        </select></div>
      <div class="field"><label>💼 Job Title</label>
        <input value="${escapeHtml(userForm.jobTitle||'')}" oninput="window.userForm.jobTitle=this.value" placeholder="e.g. Field Technician"></div>
      <div class="field"><label>👔 Reports To (Supervisor)</label>
        <select onchange="window.userForm.supervisorName=this.value">
          <option value="">— None —</option>
          ${state.users.filter(u=>(u.isSupervisor||(u.role||'').toLowerCase()==='admin') && u.name).map(u=>`<option value="${escapeHtml(u.employeeName||u.name)}" ${(u.employeeName||u.name)===(userForm.supervisorName||'')?"selected":""}>${escapeHtml(u.name)}</option>`).join("")}
        </select>
        <p style="font-size:11px;color:var(--muted);margin-top:4px;line-height:1.4">The supervisor can enter data for their team members.</p></div>
      <div class="field full" style="background:#F3E5F5;border:1px solid #CE93D8;border-radius:8px;padding:10px">
        <label style="color:#6A1B9A;font-size:13px">
          <input type="checkbox" ${userForm.isSupervisor?'checked':''} onchange="window.userForm.isSupervisor=this.checked;render()" style="margin-right:6px">
          👔 This user is a Supervisor
        </label>
        <p style="font-size:11px;color:#4A148C;margin:6px 0 0;line-height:1.5">Supervisors can add Daily Log / Overtime / Travel / Leave entries for the employees who report to them.</p>
      </div>
      <div class="field full emp-leave-f"><label>\u{1F6AA} Last working day</label>
        <input type="date" value="${escapeHtml(userForm.leftOn||"")}" onchange="window.userForm.leftOn=this.value" style="max-width:200px">
        <p style="font-size:11px;color:var(--muted);margin-top:4px;line-height:1.5">Leave empty while they work here. After this day they cannot sign in and are not offered for new entries; their results stay in every report. To stop the account on the server too, disable it in Firebase Console \u203a Authentication.</p></div>`:''}
      ${userForm.role==="employee"?`<div class="field"><label>Tracked Name <span class="req">*</span></label>
        <input value="${escapeHtml(userForm.employeeName)}" oninput="window.userForm.employeeName=this.value" placeholder="Name in Daily Log lists">
        <p style="font-size:11px;color:var(--muted);margin-top:4px;line-height:1.4">This name appears in Daily/Overtime/Travel employee dropdowns</p></div>`:`
      <div class="field full" style="background:var(--tE3F2FD,#E3F2FD);border:1px solid var(--t90CAF9,#90CAF9);border-radius:8px;padding:10px">
        <label style="color:var(--s1565C0,#1565C0);font-size:13px">
          <input type="checkbox" ${userForm.isTrackedEmployee?'checked':''} onchange="window.userForm.isTrackedEmployee=this.checked;render()" style="margin-right:6px">
          Also track this ${userForm.role} as an employee
        </label>
        <p style="font-size:11px;color:var(--s0D47A1,#0D47A1);margin:6px 0 0;line-height:1.5">By default, ${userForm.role.toUpperCase()}s don't appear in employee tracking lists. Check this only if they also do regular work to be logged.</p>
        ${userForm.isTrackedEmployee?`<div style="margin-top:8px">
          <label style="font-size:12px;color:var(--s0D47A1,#0D47A1)">Tracked Name</label>
          <input value="${escapeHtml(userForm.employeeName)}" oninput="window.userForm.employeeName=this.value" placeholder="Name to use in tracking">
        </div>`:''}
      </div>`}
    </div>
    <div class="btn-row">
      <button class="btn btn-primary" onclick="saveUser()">${userEditId?"Update":"Create User"}</button>
      ${userEditId?`<button class="btn btn-ghost" onclick="cancelUser()">Cancel</button>`:""}
    </div>
  </div>`;
  if(uv==="team") h += `  <div class="card">
    <div class="card-title">Team Members · ${state.users.length}</div>
    ${state.users.map(u=>{
      const roleCls=u.role==="admin"||u.role==="owner"?"admin":u.role==="hr"||u.role==="support"||u.role==="client"?"hr":u.role==="it"?"hr":"emp";
      const init=(u.name||u.email||"?").charAt(0).toUpperCase();
      const isAdminUser = (u.role||"").toLowerCase()==="admin" || (u.role||"").toLowerCase()==="owner";
      const multiOn = u.allowMultiDevice === true;
      const hasActiveSession = !!u.activeSession;
      return `<div class="user-row" style="flex-wrap:wrap">
        <div class="user-avatar">${u.photoData?`<img src="${u.photoData}" alt="" style="width:100%;height:100%;border-radius:50%;object-fit:cover">`:init}</div>
        <div class="user-info">
          <div class="name">${escapeHtml(u.name||"(no name)")} <span class="badge badge-${roleCls}">${(u.role||"").toUpperCase()}</span></div>
          <div class="email">${escapeHtml(u.email||"")} ${u.employeeName?`· ${escapeHtml(u.employeeName)}`:""}</div>
          ${hasActiveSession?`<div style="font-size:10px;color:#2E7D32;margin-top:3px">🟢 Active on: ${escapeHtml(u.activeSessionLabel||"a device")}</div>`:`<div style="font-size:10px;color:#999;margin-top:3px">⚪ Not signed in</div>`}
          ${(u.showLastSeen!==false && u.activeSessionAt)?`<div style="font-size:10px;color:var(--s1565C0,#1565C0);margin-top:2px">🕐 Last seen: ${escapeHtml(fmtLastSeen(u.activeSessionAt))}</div>`:''}
          ${_YMD_RE.test(String(u.leftOn||""))?`<div class="emp-left-tag">\u{1F6AA} Last working day ${escapeHtml(fmtDate(u.leftOn))}${today()>u.leftOn?" \u00b7 access ended":""}</div>`:''}
        </div>
        ${u.id!==state.profile.uid?`<button aria-label="Edit" class="btn btn-sm btn-secondary" onclick="editUser('${u.id}')">${ICN.edit}</button>
        <button aria-label="Delete" class="btn btn-sm btn-danger" onclick="delUser('${u.id}')">${ICN.del}</button>`:`<button aria-label="Edit" class="btn btn-sm btn-secondary" onclick="editUser('${u.id}')">${ICN.edit}</button><span style="font-size:10px;color:var(--muted);margin-left:4px">YOU</span>`}
        <div style="flex-basis:100%;display:flex;align-items:center;gap:10px;margin-top:8px;padding-top:8px;border-top:1px solid #eee;flex-wrap:wrap">
          ${isAdminUser
            ? `<span style="font-size:11px;color:#6A1B9A;font-weight:600">👑 Admin — multiple devices always allowed</span>`
            : `<label style="display:flex;align-items:center;gap:6px;cursor:pointer;font-size:12px;user-select:none">
                <input type="checkbox" ${multiOn?"checked":""} onchange="toggleMultiDevice('${u.id}')" style="width:16px;height:16px;cursor:pointer">
                <span style="color:${multiOn?'#2E7D32':'#666'};font-weight:600">📱💻 Allow Multiple Devices</span>
              </label>`}
          <label style="display:flex;align-items:center;gap:6px;cursor:pointer;font-size:12px;user-select:none">
            <input type="checkbox" ${u.showLastSeen!==false?"checked":""} onchange="toggleShowLastSeen('${u.id}')" style="width:16px;height:16px;cursor:pointer">
            <span style="color:${u.showLastSeen!==false?'var(--s1565C0,#1565C0)':'#666'};font-weight:600">🕐 Show Last Seen</span>
          </label>
          ${(u.role||"")!=="client"?`<label style="display:flex;align-items:center;gap:6px;cursor:pointer;font-size:12px;user-select:none">
            <input type="checkbox" ${u.canAssignTasks?"checked":""} onchange="toggleCanAssign('${u.id}')" style="width:16px;height:16px;cursor:pointer">
            <span style="color:${u.canAssignTasks?'#6A1B9A':'#666'};font-weight:600">🎯 Assign Tasks</span>
          </label>`:""}
          ${(u.role||"")==="employee"?`<label style="display:flex;align-items:center;gap:6px;cursor:pointer;font-size:12px;user-select:none">
            <input type="checkbox" ${u.canViewReports?"checked":""} onchange="toggleViewReports('${u.id}')" style="width:16px;height:16px;cursor:pointer">
            <span style="color:${u.canViewReports?'#00695C':'#666'};font-weight:600">📊 View Reports</span>
          </label>
          <label style="display:flex;align-items:center;gap:6px;cursor:pointer;font-size:12px;user-select:none" title="Show critical incidents, maintenance-due and stalled-work alerts on this employee's dashboard. Off by default, so an ordinary employee sees only their own day.">
            <input type="checkbox" ${u.canOpsAlerts?"checked":""} onchange="toggleOpsAlerts('${u.id}')" style="width:16px;height:16px;cursor:pointer">
            <span style="color:${u.canOpsAlerts?'#C62828':'#666'};font-weight:600">🚨 Ops Alerts</span>
          </label>`:""}
          ${hasActiveSession && !isAdminUser ? `<button class="btn btn-sm" style="background:#FFF3E0;border:1px solid #FB8C00;color:#E65100;font-size:11px;padding:4px 10px" onclick="resetUserSession('${u.id}')">🔓 Reset Session</button>` : ''}
        </div>
      </div>`;
    }).join("")}
  </div>`;
  if(uv==="perms") h += permsMatrixHTML();
  if(uv==="tags") h += `  <!-- ═══ NAMETAG EMPLOYEES (no auth account) ═══ -->
  <div class="card" style="border-top:4px solid #D4AF37">
    <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:14px">
      <div>
        <div class="card-title" style="margin-bottom:2px">👤 Nametag Employees · ${(state.nametagEmployees||[]).length}</div>
        ${defaultNamesInUse().length?`
          <button class="btn btn-sm" onclick="migrateDefaultEmployees()" style="background:var(--tE3F2FD,#E3F2FD);border:1px solid var(--s1565C0,#1565C0);color:var(--s1565C0,#1565C0);font-size:11px;margin-top:4px">⬆ Make Default Employees Editable</button>`:""}
        <div style="font-size:12px;color:var(--muted)">Registered in tracking lists only — no login account required</div>
      </div>
    </div>

    <!-- Add/Edit Nametag Form -->
    <div style="background:#FFFBEB;border:1px solid #D4AF37;border-radius:12px;padding:14px;margin-bottom:14px">
      <div style="font-size:13px;font-weight:700;color:#7F6000;margin-bottom:10px">
        ${nametagEditId ? "✎ Edit Nametag Employee" : "➕ Add Nametag Employee"}
      </div>
      <div class="form-grid">
        <div class="field"><label>Employee Name <span class="req">*</span></label>
          <input value="${escapeHtml((nametagForm||{}).name||"")}" oninput="window.nametagForm.name=this.value" placeholder="e.g., Ahmad Khalil, Outsource-1"></div>
        <div class="field"><label>Type <span class="req">*</span></label>
          <select onchange="ntSetType(this.value)">
            <option value="internal" ${(nametagForm||{}).type==="internal"?"selected":""}>🏢 Internal</option>
            <option value="external" ${(nametagForm||{}).type==="external"?"selected":""}>🔶 External / Outsource</option>
          </select>
        </div>
        ${_ntTypeFields()}
        <div class="field" style="grid-column:1/-1">
          <label style="display:flex;align-items:center;gap:8px;cursor:pointer;font-weight:600">
            <input type="checkbox" ${_ntTracked(nametagForm)?'checked':''} onchange="window.nametagForm.isTrackedEmployee=this.checked;window.nametagForm._trackTouched=true;render()">
            Track as an employee
          </label>
          <div style="font-size:10px;color:var(--muted);margin-top:4px;line-height:1.6">
            When ticked this person appears in every employee picker in the app — daily log, overtime, travel, leave, reports, advances and claims.
            ${String((nametagForm||{}).type||"")==="external"
              ? `Untick it for a subcontractor you record occasionally but do not manage as staff. <strong>External entries are untracked by default.</strong>`
              : `Untick it for someone kept on record but not currently working.`}
          </div>
        </div>
        <div class="field"><label>🏙️ Branch / City</label>
          <select onchange="window.nametagForm.branch=this.value">
            <option value="">— Select Branch —</option>
            ${(state.branches||[]).map(b=>{const n=(b.name||"").trim();return `<option value="${escapeHtml(n)}" ${n===((nametagForm||{}).branch||"").trim()?"selected":""}>${escapeHtml(n)}</option>`}).join("")}
          </select>
          ${(state.branches||[]).length===0?`<p style="font-size:11px;color:#C62828;margin-top:4px">Add branches in the Branches tab first.</p>`:''}</div>
        <div class="field"><label>🏢 Department</label>
          <select onchange="window.nametagForm.dept=this.value">
            <option value="">— Select Department —</option>
            ${state.departments.map(d=>{const n=(d.name||"").trim();return `<option value="${escapeHtml(n)}" ${n===((nametagForm||{}).dept||"").trim()?"selected":""}>${escapeHtml(n)}</option>`}).join("")}
          </select></div>
        <div class="field full emp-leave-f"><label>\u{1F6AA} Last working day</label>
          <input type="date" value="${escapeHtml((nametagForm||{}).leftOn||"")}" onchange="window.nametagForm.leftOn=this.value" style="max-width:200px">
          <p style="font-size:11px;color:var(--muted);margin-top:4px;line-height:1.5">Leave empty while they work here. After this day they are not offered for new entries; their results stay in every report.</p></div>
      </div>
      <div style="font-size:11px;color:#7F6000;margin-bottom:10px">
        ${(nametagForm||{}).type==="external" ? '🔶 This employee will appear with <strong>[EXT]</strong> orange badge across all reports.' : '🏢 This employee will appear as a regular internal team member.'}
      </div>
      <div class="btn-row">
        <button class="btn btn-primary" style="background:var(--acc,#D4AF37);color:var(--acc-on,#1B3A6B)" onclick="saveNametagEmp()">${nametagEditId?"Update":"Add Employee"}</button>
        ${nametagEditId?`<button class="btn btn-ghost" onclick="cancelNametagEmp()">Cancel</button>`:""}
      </div>
    </div>

    <!-- Nametag Employees List -->
    ${(state.nametagEmployees||[]).length === 0
      ? `<div class="empty">No nametag employees yet. Add external workers or contractors above.</div>`
      : `<div style="display:flex;flex-direction:column;gap:8px">
          ${(state.nametagEmployees||[]).map(e => {
            const isExt = e.type === "external";
            return `<div style="display:flex;align-items:center;justify-content:space-between;padding:10px 14px;background:${isExt ? "linear-gradient(135deg,#FFF3E0 0%,#FFF8E1 100%)" : "var(--tF7FAFC,#F7FAFC)"};border:1px solid ${isExt ? "#FF9800" : "var(--tCBD5E0,#CBD5E0)"};border-radius:8px;gap:10px">
              <div style="display:flex;align-items:center;gap:10px;flex:1">
                <div style="width:36px;height:36px;background:${isExt ? "linear-gradient(135deg,#FF9800 0%,#FFB74D 100%)" : "var(--t1B3A6B,#1B3A6B)"};color:white;border-radius:8px;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:14px;flex-shrink:0">
                  ${(e.name||"?").charAt(0).toUpperCase()}
                </div>
                <div>
                  <div style="font-weight:700;color:var(--t1A202C,#1A202C);font-size:14px">${escapeHtml(e.name||"")}
                    ${isExt ? `<span style="display:inline-block;margin-left:6px;padding:1px 7px;background:linear-gradient(135deg,#FF9800,#FFB74D);color:#7F4A00;border-radius:12px;font-size:10px;font-weight:700">EXT</span>` : `<span style="display:inline-block;margin-left:6px;padding:1px 7px;background:#E8F5E9;color:#2F855A;border-radius:12px;font-size:10px;font-weight:700">INTERNAL</span>`}
                  </div>
                  <div style="font-size:11px;color:var(--muted)">${isExt ? "External / Outsource" : "Internal employee"} · Nametag only</div>
                  ${empStatusLine(e.name)?`<div class="emp-left-tag">${escapeHtml(empStatusLine(e.name))}</div>`:""}
                  <div style="font-size:10px;margin-top:3px;font-weight:700;color:${_ntTracked(e)?"#2E7D32":"#8F6E22"}">
                    ${_ntTracked(e)?"\u2713 Tracked as an employee":"\u25CB Not tracked \u2014 hidden from employee pickers"}</div>
                </div>
              </div>
              <div style="display:flex;gap:4px">
                <button class="btn btn-sm btn-secondary" onclick="toggleNametagTracked('${e.id}')" title="${_ntTracked(e)?"Stop tracking as an employee":"Track as an employee"}">${_ntTracked(e)?"\u{1F441}\uFE0F":"\u{1F6AB}"}</button>
                <button class="btn btn-sm btn-secondary" onclick="editNametagEmp('${e.id}')" title="Edit">${ICN.edit}</button>
                <button class="btn btn-sm btn-danger" onclick="delNametagEmp('${e.id}')" title="Delete (Admin)">${ICN.del}</button>
              </div>
            </div>`;
          }).join("")}
        </div>`
    }
  </div>
  ${typeof orphanNamesCard === "function" ? orphanNamesCard() : ""}`;
  return h;
}

async function saveUser(){
  if(!userForm.name.trim()||!userForm.email.trim())return toast("Name and email required");

  // Self-edit protection: if you're editing your OWN account, keep your admin/owner
  // role so you can never accidentally lock yourself out of the admin panel.
  if(userEditId && userEditId===state.profile.uid){
    const myRole = (state.profile.role||"").toLowerCase();
    if((myRole==="admin"||myRole==="owner") && userForm.role!==state.profile.role){
      userForm.role = state.profile.role;
      toast("Your admin role is kept for safety");
    }
  }

  // v287: last working day — a date or nothing, and never on your own account
  const leftOn = String(userForm.leftOn||"").trim();
  if(leftOn && !_YMD_RE.test(leftOn)) return toast("Last working day: pick a date");
  if(leftOn && userEditId && userEditId===state.profile.uid) return toast("You cannot set a last working day on your own account");

  // v347: a phone's keyboard leaves a space after a name. The tracked name went in
  // with it, and that person then saw none of their own entries.
  ["name","email","employeeName","jobTitle"].forEach(k=>{ userForm[k]=String(userForm[k]||"").trim(); });

  // Build user data with proper isTrackedEmployee handling
  const role = userForm.role;
  const isEmp = role === "employee";
  // For HR/admin: only include employeeName if explicitly tracked
  const trackedName = isEmp ? (userForm.employeeName||userForm.name) : (userForm.isTrackedEmployee ? userForm.employeeName : "");
  const userData = {
    name:userForm.name,
    email:userForm.email,
    role:role,
    employeeName: trackedName,
    isTrackedEmployee: isEmp ? true : !!userForm.isTrackedEmployee,
    branch: userForm.branch || "",
    userDept: userForm.userDept || "",
    jobTitle: userForm.jobTitle || "",
    supervisorName: userForm.supervisorName || "",
    isSupervisor: !!userForm.isSupervisor,
    leftOn: role === "client" ? "" : leftOn,
  };

  if(userEditId){
    // v290: changing the name a person is tracked under moves their records
    // with it — before, all their history stayed under the old name.
    const _old = (state.users||[]).find(u=>u.id===userEditId) || {};
    const oldTracked = String(_old.employeeName||"").trim(), newTracked = String(trackedName||"").trim();
    let renameFrom = "";
    if(oldTracked && newTracked && oldTracked !== newTracked && _renameHold()) return;   // v370
    if(oldTracked && newTracked && oldTracked !== newTracked && typeof employeeRenameImpact === "function"){
      const imp = employeeRenameImpact(oldTracked);
      if(imp.total > 0){
        if(!await uiConfirm(employeeRenameMessage(oldTracked, newTracked, imp), {okText:"Rename", danger:false})) return;
        renameFrom = oldTracked;
      }
    }
    if(oldTracked && newTracked && oldTracked !== newTracked && typeof _withFormer === "function")
      userData.formerNames = _withFormer(_old.formerNames, oldTracked);     // v291
    // Update existing user profile (not auth account)
    try{
      const{db,doc,setDoc}=window.__fb;
      const {id:_uid, ...uData} = editMerge("users", {...userData, id:userEditId});
      await _ackWrite(setDoc(doc(db,"users",userEditId), uData, {merge:true}));   // v342: offline it is queued, never awaited
      if(renameFrom){
        const n = await cascadeRenameEmployee(renameFrom, newTracked);
        if(!window._cascadeFailed) toast(`✓ Renamed & synced ${n} record(s): ${renameFrom} → ${newTracked}`);
      }
      userForm=null;userEditId=null; render();
      if(!renameFrom) saveToast("Updated ✓");
    }catch(e){console.error(e);toast("Update failed");}
    return;
  }

  // Create new auth user + Firestore profile
  if(!userForm.password||userForm.password.length<6)return toast("Password must be 6+ chars");
  if(!userForm.adminPassword||userForm.adminPassword.length<6)return toast("Enter YOUR (admin) password to confirm");

  try{
    const{auth,createUserWithEmailAndPassword,signInWithEmailAndPassword,db,doc,setDoc,reauthenticateWithCredential,EmailAuthProvider}=window.__fb;
    if(isOffline()) return toast("⚠ Creating a user needs the internet");
    // The sign-in email, not the profile's: the profile email can be edited
    const adminEmail = (auth.currentUser && auth.currentUser.email) || state.profile.email;
    const adminPassword = userForm.adminPassword;
    // v342: your own password is checked BEFORE the account is made. A typo used
    // to create the account, sign you out into it, and leave its email "already
    // registered" with no profile, so that person could never be added.
    if(reauthenticateWithCredential && EmailAuthProvider && auth.currentUser)
      await reauthenticateWithCredential(auth.currentUser, EmailAuthProvider.credential(adminEmail, adminPassword));

    // Step 1: Create the new auth user. It is signed in at once, so this happens on
    // a second sign-in (v356): the admin stays signed in here, and the new person
    // shows in the list. Until v355 the list kept them out until the next start.
    const {secondAuth, signOut}=window.__fb;
    const own = typeof secondAuth === "function" ? secondAuth() : null;
    const cred = await createUserWithEmailAndPassword(own || auth, userForm.email, userForm.password);
    const newUid = cred.user.uid;

    // Step 2: leave the new account (an older firebase-init.js: sign back in as admin,
    // the rules take a profile from an admin only)
    if(own) signOut(own).catch(()=>{});
    else await signInWithEmailAndPassword(auth, adminEmail, adminPassword);

    // Step 3: Now write the user profile as admin
    await setDoc(doc(db,"users",newUid), userData);

    toast(`✓ User created successfully`);
    userForm=null; render();
  }catch(e){
    console.error(e);
    let msg="Create failed";
    if(e.code==="auth/email-already-in-use")msg="Email already registered";
    if(e.code==="auth/weak-password")msg="Password too weak (need 6+ chars)";
    if(e.code==="auth/wrong-password"||e.code==="auth/invalid-credential")msg="Wrong admin password \u2014 no account was created";
    if(e.code==="auth/invalid-email")msg="Invalid email";
    if(e.code==="auth/too-many-requests")msg="Too many attempts. Try again later.";
    if(e.code==="auth/network-request-failed")msg="No connection. Try again online.";
    toast(msg);
  }
}

function editUser(id){
  window._usersView="add"; window.scrollTo(0,0);
  const u=state.users.find(x=>x.id===id);
  if(u){editOpened("users",u);userForm={name:u.name||"",email:u.email||"",password:"",role:u.role||"employee",employeeName:u.employeeName||"",branch:u.branch||"",userDept:u.userDept||"",jobTitle:u.jobTitle||"",supervisorName:u.supervisorName||"",isSupervisor:!!u.isSupervisor,isTrackedEmployee:!!u.isTrackedEmployee,leftOn:u.leftOn||""};userEditId=id;render();window.scrollTo(0,0);}
}

async function delUser(id){
  if(!await uiConfirm("Delete this user profile? (Note: this only removes the Firestore profile, not the auth account. Delete the auth account from Firebase Console separately.)"))return;
  if(await fbDelete("users",id)) toast("Profile deleted");
}

function cancelUser(){userForm=null;userEditId=null;render();}

Object.assign(window,{saveUser,editUser,delUser,cancelUser});

// ── Multi-device permission & session management (Admin) ──
window.toggleMultiDevice = async function(userId){
  if(!isAdmin()) return toast("Admin only");
  const u = state.users.find(x=>x.id===userId);
  if(!u) return;
  const newVal = !(u.allowMultiDevice === true);
  try{
    const {db, doc, updateDoc} = window.__fb;
    await _ackWrite(updateDoc(doc(db,"users",userId),{ allowMultiDevice: newVal }));   // v342: answers without a connection too (and below)
    toast(newVal ? `${u.name||"User"}: multiple devices allowed ✓` : `${u.name||"User"}: single device only ✓`);
  }catch(e){ toast("Error: "+e.message); }
};

window.toggleShowLastSeen = async function(userId){
  if(!isAdmin()) return toast("Admin only");
  const u = state.users.find(x=>x.id===userId);
  if(!u) return;
  const newVal = !(u.showLastSeen !== false);   // default true → toggling first time turns it off
  try{
    const {db, doc, updateDoc} = window.__fb;
    await _ackWrite(updateDoc(doc(db,"users",userId),{ showLastSeen: newVal }));
    toast(newVal ? `${u.name||"User"}: last seen shown ✓` : `${u.name||"User"}: last seen hidden`);
  }catch(e){ toast("Error: "+e.message); }
};

// ── Profile photo: client-side compression keeps stored size tiny (~15-25 KB) ──
function compressImageToDataURL(file, maxDim, quality){
  return new Promise((resolve, reject)=>{
    if(!file || !/^image\//.test(file.type)){ reject(new Error("Please choose an image file")); return; }
    const reader = new FileReader();
    reader.onerror = ()=>reject(new Error("Could not read the file"));
    reader.onload = (e)=>{
      const img = new Image();
      img.onerror = ()=>reject(new Error("Could not load the image"));
      img.onload = ()=>{
        let w = img.width, h = img.height;
        if(w >= h){ if(w > maxDim){ h = Math.round(h * maxDim / w); w = maxDim; } }
        else { if(h > maxDim){ w = Math.round(w * maxDim / h); h = maxDim; } }
        const canvas = document.createElement("canvas");
        canvas.width = w; canvas.height = h;
        const ctx = canvas.getContext("2d");
        ctx.fillStyle = "#1B3A6B"; ctx.fillRect(0,0,w,h);   // flatten transparency to navy
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL("image/jpeg", quality));
      };
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  });
}

window.uploadProfilePhoto = async function(input){
  const file = input && input.files && input.files[0];
  if(!file) return;
  if(!state.profile || !state.profile.uid){ toast("Not signed in"); return; }
  if(file.size > 12 * 1024 * 1024){ toast("Image too large (max 12MB)"); input.value=""; return; }
  try{
    toast("Compressing photo…");
    const dataUrl = await compressImageToDataURL(file, 256, 0.72);
    const {db, doc, updateDoc} = window.__fb;
    await _ackWrite(updateDoc(doc(db,"users",state.profile.uid), { photoData: dataUrl }));
    state.profile.photoData = dataUrl;
    const me = (state.users||[]).find(x=>x.id===state.profile.uid); if(me) me.photoData = dataUrl;
    const kb = Math.round(dataUrl.length * 3 / 4 / 1024);
    toast("Photo updated ✓ (~"+kb+" KB)");
    render();
  }catch(e){ toast("Error: "+(e.message||e)); }
  input.value="";
};

window.removeProfilePhoto = async function(){
  if(!state.profile || !state.profile.uid) return;
  if(!await uiConfirm("Remove your profile photo?")) return;
  try{
    const {db, doc, updateDoc} = window.__fb;
    await _ackWrite(updateDoc(doc(db,"users",state.profile.uid), { photoData: "" }));
    state.profile.photoData = "";
    const me = (state.users||[]).find(x=>x.id===state.profile.uid); if(me) me.photoData = "";
    toast("Photo removed");
    render();
  }catch(e){ toast("Error: "+(e.message||e)); }
};

window.resetUserSession = async function(userId){
  if(!isAdmin()) return toast("Admin only");
  const u = state.users.find(x=>x.id===userId);
  if(!u) return;
  if(!await uiConfirm(`Reset active session for ${u.name||"this user"}?\n\nThey will be signed out on their current device and can sign in again anywhere.`)) return;
  try{
    const {db, doc, updateDoc} = window.__fb;
    await _ackWrite(updateDoc(doc(db,"users",userId),{ activeSession: "" }));
    toast("Session reset ✓ — user can now sign in on any device");
  }catch(e){ toast("Error: "+e.message); }
};
Object.defineProperty(window,'userForm',{get:()=>userForm,set:v=>userForm=v});

// ═══════════════════════════════════════════════════════════════════════
//  NAMETAG EMPLOYEES (name-only, no auth account)
//  Admin-only write. Everyone can read via allEmployees().
// ═══════════════════════════════════════════════════════════════════════
// Mirrors the rule in allEmployees(): an explicit choice wins; otherwise an
// external entry is untracked and an internal one is tracked. Kept as a named
// helper so the form, the list and the source can never disagree.
function _ntTracked(e){
  if(!e) return true;
  if(e.isTrackedEmployee === true)  return true;
  if(e.isTrackedEmployee === false) return false;
  return String(e.type||"").toLowerCase() !== "external";
}
window._ntTracked=_ntTracked;

// ── v287: dated type changes ─────────────────────────────────────────────
// Editing a person's type asks from which date: their entries before it keep
// the old type in every report. Switching an existing person to Internal
// tracks them (internal staff are tracked); switching to External keeps the
// tracking they had — unless the admin ticked the box themselves.
window.ntSetType = function(v){
  const f = nametagForm || (nametagForm = {name:"", type:"internal", branch:"", dept:""});
  const nt = v === "external" ? "external" : "internal";
  if(nametagEditId && !f._trackTouched) f.isTrackedEmployee = nt === "internal" ? true : _ntTracked(f);
  f.type = nt;
  render();
};
function _ntBaseType(f){
  if(f && f._baseType) return f._baseType;
  const e = (state.nametagEmployees||[]).find(x=>x.id===nametagEditId) || {};
  const h = _typeHist({typeHistory:(f||{}).typeHistory});
  return h.length ? h[h.length-1].type : (e.type === "external" ? "external" : "internal");
}
function _ntTypeFields(){
  if(!nametagEditId) return "";
  const f = nametagForm || {};
  const hist = _typeHist({typeHistory:f.typeHistory});
  const cur = _ntBaseType(f), nt = f.type === "external" ? "external" : "internal";
  let h = "";
  if(hist.length > 1){
    const line = hist.map((x,i)=>i===0 ? `${EMP_TYPE_LB[x.type]} until ${fmtDate(_dateAdd(hist[1].from,-1))}` : `${EMP_TYPE_LB[x.type]} from ${fmtDate(x.from)}`).join(" \u00b7 ");
    h += `<div class="field full nt-hist"><label>Type history</label>
      <div class="nt-hist-line"><span>${escapeHtml(line)}</span>
        <button type="button" class="btn btn-sm btn-ghost" onclick="ntUndoTypeChange()">Undo last change</button></div></div>`;
  }
  if(nt !== cur){
    h += `<div class="field full nt-from"><label>\u{1F4C5} ${EMP_TYPE_LB[nt]} from <span class="req">*</span></label>
      <input type="date" value="${escapeHtml(f.typeFrom||"")}" onchange="window.nametagForm.typeFrom=this.value" style="max-width:200px">
      <p style="font-size:11px;color:var(--muted);margin-top:4px;line-height:1.5">The first day as ${EMP_TYPE_LB[nt]}. Their entries before it stay ${EMP_TYPE_LB[cur]} in every report.</p></div>`;
  }
  return h;
}
window.ntUndoTypeChange = function(){
  const f = nametagForm; if(!f) return;
  const hist = _typeHist({typeHistory:f.typeHistory});
  if(hist.length < 2) return;
  hist.pop();
  f._baseType = hist[hist.length-1].type;
  f.type = f._baseType;
  f.typeHistory = hist.length > 1 ? hist : [];
  f.typeFrom = "";
  render();
  toast("Last change taken back \u2014 press Update to save");
};

window.toggleNametagTracked = async function(id){
  if(!isAdmin()) return toast("Admin only");
  const e=(state.nametagEmployees||[]).find(x=>x.id===id);
  if(!e) return;
  const now=!_ntTracked(e);
  if(!now){
    // Someone with work already recorded must stay selectable, otherwise their
    // existing entries become impossible to edit.
    const used=(state.daily||[]).filter(r=>(r.employee||"").trim()===(e.name||"").trim()).length;
    if(used && !await uiConfirm(
      `${e.name} has ${used} work entr${used===1?"y":"ies"} recorded.\n\nStop tracking them?\n\nTheir entries stay, and so do their results in every report. They remain selectable while editing those entries, but are not offered for new work.\n\nIf they left the company, set their Last working day instead.`)) return;
  }
  await fbSave("nametagEmployees", {...e, isTrackedEmployee:now});
  saveToast(now?`${e.name} is tracked as an employee \u2713`:`${e.name} is no longer tracked`);
};

async function saveNametagEmp(){
  if(!isAdmin()) return toast("Admin only");
  const name = (nametagForm.name||"").trim();
  if(!name) return toast("Name is required");
  if(name.length < 2) return toast("Name must be at least 2 characters");

  // Check duplicate against both users AND nametags
  // v370: but not against the person's own sign-in account. Whoever had a nametag first and an
  // account later could not be edited here at all: "already exists" (no last day, type or branch).
  const own = nametagEditId ? _nmKey(((state.nametagEmployees||[]).find(e=>e.id===nametagEditId)||{}).name) : "";
  const allNames = [
    ...state.users.map(u=>(u.employeeName||u.name||"").toLowerCase()).filter(n=>!own || n.trim()!==own),
    ...(state.nametagEmployees||[]).filter(e=>e.id!==nametagEditId).map(e=>(e.name||"").toLowerCase()),
  ];
  if(allNames.includes(name.toLowerCase())) return toast(`"${name}" already exists`);

  // v287: a type change on an existing person is dated; the last working day is
  // a date or nothing; every other stored field is kept.
  const existingRec = nametagEditId ? (state.nametagEmployees||[]).find(e=>e.id===nametagEditId) : null;
  const newType = nametagForm.type === "external" ? "external" : "internal";
  let typeHist = existingRec ? _typeHist({typeHistory:nametagForm.typeHistory}) : [];
  const baseType = existingRec ? _ntBaseType(nametagForm) : newType;
  if(existingRec && newType !== baseType){
    const from = String(nametagForm.typeFrom||"").trim();
    if(!_YMD_RE.test(from)) return toast(`Enter the date ${name} becomes ${EMP_TYPE_LB[newType]}`);
    const last = typeHist.filter(x=>x.from).slice(-1)[0];
    if(last && from <= last.from) return toast(`The new type must start after ${fmtDate(last.from)}, the last change`);
    if(!typeHist.length) typeHist = [{from:"", type:baseType}];
    typeHist.push({from, type:newType});
  }
  const leftOn = String(nametagForm.leftOn||"").trim();
  if(leftOn && !_YMD_RE.test(leftOn)) return toast("Last working day: pick a date");

  // ── CASCADE RENAME: if editing and name changed, sync across all collections ──
  let oldName = null;
  if(nametagEditId){
    const existing = (state.nametagEmployees||[]).find(e=>e.id===nametagEditId);
    if(existing && existing.name !== name) oldName = existing.name;
  }
  if(oldName && _renameHold()) return;   // v370

  try {
    // If the name changed, say what carries it and confirm (v290: everything
    // that carries the name, and a Rename button — it used to read "Delete").
    if(oldName){
      const imp = employeeRenameImpact(oldName);
      if(imp.total > 0 && !await uiConfirm(employeeRenameMessage(oldName, name, imp), {okText:"Rename", danger:false})) return;
    }

    // Save the nametag record first — v287: on an edit every other stored field
    // stays (the date it was added, its title…); before, an edit wiped them.
    const _keep = existingRec ? (({id:_x, ...rest}) => rest)(existingRec) : {};
    const rec = Object.assign({}, _keep, {
      id: nametagEditId || undefined,
      name,
      type: newType,
      branch: nametagForm.branch || "",
      dept: nametagForm.dept || "",
      addedBy: (existingRec && existingRec.addedBy) || state.profile.uid,
      addedAt: (existingRec && existingRec.addedAt) || new Date().toISOString(),
          // Always written explicitly, so the value never rests on a default.
      isTrackedEmployee: _ntTracked(nametagForm),
      leftOn,
    });
    if(existingRec){ rec.updatedBy = state.profile.uid; rec.updatedAt = new Date().toISOString(); }
    if(oldName) rec.formerNames = _withFormer(existingRec && existingRec.formerNames, oldName);   // v291
    if(typeHist.length > 1) rec.typeHistory = typeHist;
    else if(existingRec && existingRec.typeHistory) rec.typeHistory = [];
    if(!(await fbSave("nametagEmployees", editMerge("nametagEmployees", rec)))) return;   // v347: what another admin changed meanwhile stays (a last working day was wiped)

    // Cascade the rename to every record and setting that carries the name
    if(oldName){
      const synced = await cascadeRenameEmployee(oldName, name);
      if(!window._cascadeFailed) toast(`✓ Renamed & synced ${synced} record(s): ${oldName} → ${name}`);
    } else {
      toast(nametagEditId ? `Updated: ${name} ✓` : `Added: ${name} ✓`);
    }

    nametagForm = {name:"", type:"internal", branch:"", dept:""};
    nametagEditId = null; render();   // v347: the box kept the saved name when there was no signal
  } catch(e){ console.error(e); toast("Error: "+e.message); }
}

function editNametagEmp(id){
  window._usersView="tags"; window.scrollTo(0,0);
  if(!isAdmin()) return toast("Admin only");
  const e = (state.nametagEmployees||[]).find(x=>x.id===id);
  // v287: the stored "Track as an employee" choice comes back with the rest —
  // before, editing a tracked outsource employee silently untracked them.
  if(e){ nametagForm = {name: e.name, type: e.type||"internal", branch: e.branch||"", dept: e.dept||"", leftOn: e.leftOn||"",
                        typeHistory: _typeHist(e), typeFrom: ""};
         if(typeof e.isTrackedEmployee === "boolean") nametagForm.isTrackedEmployee = e.isTrackedEmployee;
         nametagEditId=id; editOpened("nametagEmployees", e); render(); window.scrollTo(0,0); }
}

// Migrate hardcoded default employees into editable nametag records
async function migrateDefaultEmployees(){
  if(!isAdmin()) return toast("Admin only");
  // v291: only starter names still in use — never one somebody was renamed from
  const toMigrate = defaultNamesInUse();
  if(toMigrate.length === 0){
    return toast("All default employees are already editable ✓");
  }
  if(!await uiConfirm(`Make ${toMigrate.length} default employee(s) editable?\n\n${toMigrate.join(", ")}\n\nAfter this, you can edit their names with full data sync.`)) return;
  let done = 0;
  for(const name of toMigrate){
    if(await fbSave("nametagEmployees", {
      id: undefined,
      name,
      type: "internal",
      addedBy: state.profile.uid,
      addedAt: new Date().toISOString(),
      migratedFromDefault: true,
    })) done++;
  }
  if(done === toMigrate.length) toast(`✓ ${done} employee(s) are now editable`);
  else toast(`⚠ ${done} of ${toMigrate.length} employees are now editable; the rest were not saved, try again`);   // v342
}
window.migrateDefaultEmployees = migrateDefaultEmployees;

async function delNametagEmp(id){
  if(!isAdmin()) return toast("Admin only");
  const e = (state.nametagEmployees||[]).find(x=>x.id===id);
  if(!e) return;
  // Warn if this employee has records
  const hasRecords = [...state.daily,...state.overtime,...state.travel,...state.leaves]
    .some(r=>r.employee===e.name);
  const msg = hasRecords
    ? `Delete "${e.name}"?\n\n⚠ This employee has existing records. They stay, and stay in every report, but the name will no longer appear in dropdowns.\n\nIf they left the company, set their Last working day instead.`
    : `Delete "${e.name}" from the tracking list?`;
  if(!await uiConfirm(msg)) return;
  // v287: through the Recycle Bin (30 days) with Undo, like every other delete
  await deleteWithUndo("nametagEmployees", id, `Deleted: ${e.name}`);
}

function cancelNametagEmp(){ nametagForm={name:"",type:"internal",branch:"",dept:""}; nametagEditId=null; render(); }

Object.assign(window,{saveNametagEmp, editNametagEmp, delNametagEmp, cancelNametagEmp});
Object.defineProperty(window,'nametagForm',{get:()=>nametagForm,set:v=>nametagForm=v,configurable:true});
Object.defineProperty(window,'nametagEditId',{get:()=>nametagEditId,set:v=>nametagEditId=v,configurable:true});


// ═══════════════════════════════════════════════════════════════════════
//  DYNAMIC DEPARTMENT HELPERS
// ═══════════════════════════════════════════════════════════════════════
function getDept(name){
  if(!name) return null;
  return state.departments.find(d=>d.name===name) || null;
}
// A department created before the colour field existed has no `color` at all,
// and `d ? d.color : fallback` happily returned undefined — which collapsed
// every gradient and border built from it (white text on white in reports).
// Now anything without a stored colour gets a stable one from the palette,
// derived from its name so it never changes between renders or exports.
const DEPT_PALETTE = ["#2E5FA3","#00695C","#6A1B9A","#E65100","#C62828","#00838F","#4527A0","#2E7D32","#AD1457","#5D4037"];
function deptColorFor(name){
  const s = String(name||"");
  let h = 0;
  for(let i=0;i<s.length;i++) h = (h*31 + s.charCodeAt(i)) >>> 0;
  return DEPT_PALETTE[h % DEPT_PALETTE.length];
}
function deptColor(name){
  const d = getDept(name);
  const c = d && d.color;
  return (typeof c === "string" && /^#[0-9a-f]{3,8}$/i.test(c)) ? c : deptColorFor(name);
}
Object.assign(window,{deptColorFor});
function deptBg(name){
  const c = deptColor(name);
  // Convert hex to rgba with 0.12 opacity
  const hex = c.replace('#','');
  const r = parseInt(hex.substr(0,2),16);
  const g = parseInt(hex.substr(2,2),16);
  const b = parseInt(hex.substr(4,2),16);
  return `rgba(${r},${g},${b},0.12)`;
}
function deptBadgeDyn(name){
  if(!name) return "";
  const color = deptColor(name);
  return `<span style="background:${deptBg(name)};color:${color};padding:2px 8px;border-radius:4px;font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:0.4px">${escapeHtml(name)}</span>`;
}

// Get all dept names from state.departments
function deptNames(){
  return state.departments.map(d=>d.name);
}

// ═══════════════════════════════════════════════════════════════════════
//  DEPARTMENTS MANAGEMENT (HR+)
// ═══════════════════════════════════════════════════════════════════════
/* deptForm state hoisted to top (TDZ fix) */
/* deptEditId state hoisted to top (TDZ fix) */

// ═══════════════════════════════════════════════════════════════════════
//  BRANCHES MODULE — Company branches (cities)
// ═══════════════════════════════════════════════════════════════════════
/* branch state hoisted to top (TDZ fix) */

function renderBranches(){
  if(!isHR()) return `<div class="card"><div class="empty">Access denied — HR/Admin only</div></div>`;
  if(!branchForm) branchForm = {name:""};

  // Count employees per branch (users + nametags)
  const stats = (state.branches||[]).map(b=>{
    const empCount = state.users.filter(u=>(u.branch||"")===b.name).length
                   + (state.nametagEmployees||[]).filter(n=>(n.branch||"")===b.name).length;
    const branchNames = new Set([
      ...state.users.filter(u=>(u.branch||"")===b.name).map(u=>u.employeeName||u.name),
      ...(state.nametagEmployees||[]).filter(n=>(n.branch||"")===b.name).map(n=>n.name),
    ].filter(Boolean));
    const dailyCount = state.daily.filter(r=>branchNames.has(r.employee)).length;
    return {...b, empCount, dailyCount};
  });

  return `<div class="card">
    <div class="sec-hdr">${branchEditId?"Edit":"Add"} Branch / City</div>
    <div class="form-grid">
      <div class="field full"><label>Branch Name <span class="req">*</span></label>
        <input value="${escapeHtml(branchForm.name)}" oninput="window.branchForm.name=this.value" placeholder="e.g. Erbil, Baghdad, Basra"></div>
    </div>
    <div class="btn-row">
      <button class="btn btn-primary" onclick="saveBranch()">${branchEditId?"Update":"Add Branch"}</button>
      ${branchEditId?`<button class="btn btn-ghost" onclick="cancelBranch()">Cancel</button>`:""}
    </div>
  </div>

  <div class="card">
    <div class="card-title">Branches · ${(state.branches||[]).length}</div>
    ${(state.branches||[]).length===0?`<div class="empty">No branches yet. Add your first city above (e.g. Erbil).</div>`:`
    <div style="display:grid;gap:10px">
      ${stats.map(b=>`
        <div style="border:1px solid var(--line);border-left:5px solid var(--s1565C0,#1565C0);border-radius:12px;padding:12px 14px;background:var(--card)">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px">
            <div style="flex:1;min-width:0">
              <div style="font-weight:700;color:var(--s1565C0,#1565C0);font-size:14px">🏙️ ${escapeHtml(b.name)}</div>
              <div style="font-size:11px;color:var(--muted);margin-top:4px">
                ${b.empCount} employee${b.empCount===1?'':'s'} · ${b.dailyCount} work entr${b.dailyCount===1?'y':'ies'}
              </div>
            </div>
            <button aria-label="Edit" class="btn btn-sm btn-secondary" onclick="editBranch('${b.id}')">${ICN.edit}</button>
            <button aria-label="Delete" class="btn btn-sm btn-danger" onclick="delBranch('${b.id}')">${ICN.del}</button>
          </div>
        </div>
      `).join("")}
    </div>`}
  </div>

  <div class="card" style="background:var(--tE3F2FD,#E3F2FD);border:1px solid var(--t90CAF9,#90CAF9)">
    <p style="font-size:12px;color:var(--s0D47A1,#0D47A1);margin:0 0 10px;line-height:1.6">
      <strong>ℹ️ How branches work:</strong> Each branch is a city (Erbil, Baghdad, Basra…). When you add an employee in the Users tab, you assign them to a branch and a department. Reports can then be filtered by branch, so you can generate a separate monthly report for each city.
    </p>
    ${(state.branches||[]).length>0 && (state.users.some(u=>!u.branch && (u.role||'')!=='client') || (state.nametagEmployees||[]).some(n=>!n.branch))?`
    <div style="border-top:1px solid var(--t90CAF9,#90CAF9);padding-top:10px;margin-top:6px">
      <p style="font-size:12px;color:var(--s0D47A1,#0D47A1);margin:0 0 8px"><strong>Quick setup:</strong> ${state.users.filter(u=>!u.branch && (u.role||'')!=='client').length + (state.nametagEmployees||[]).filter(n=>!n.branch).length} member(s) have no branch yet. Assign them all to:</p>
      <div style="display:flex;gap:6px;flex-wrap:wrap">
        ${(state.branches||[]).map(b=>`<button class="btn btn-sm" style="background:var(--s1565C0,#1565C0);color:white;border:none" onclick="bulkAssignBranch(${jsArg(b.name)})">→ ${escapeHtml(b.name)}</button>`).join("")}
      </div>
    </div>`:''}
  </div>`;
}

// Bulk-assign all branch-less users AND nametag employees to a branch (one-time setup helper)
// ═══════════════════════════════════════════════════════════════════════
//  TECHNICAL CLASSIFICATIONS — ACTIONS (Admin only)
// ═══════════════════════════════════════════════════════════════════════
// One-time loader for existing databases (seed only runs on brand-new DBs)
window.seedTechDefaults = async function(){
  if(!isAdmin()) return toast("Admin only");
  if(!await uiConfirm("Load the default Work Types, Statuses, and Categories?")) return;
  const {db, doc, setDoc} = window.__fb;
  try{
    for(let i=0;i<WORK_TYPES.length;i++){
      await setDoc(doc(db,"techWorkTypes","wt_"+i),{name:WORK_TYPES[i], order:i});
    }
    for(let i=0;i<TASK_STATUSES.length;i++){
      await setDoc(doc(db,"techStatuses","ts_"+i),{name:TASK_STATUSES[i], order:i});
    }
    let ci=0;
    for(const cat of Object.keys(TASK_CATEGORIES)){
      await setDoc(doc(db,"techCategories","tc_"+ci),{name:cat, subcategories:TASK_CATEGORIES[cat], order:ci});
      ci++;
    }
    toast("✓ Default classifications loaded");
  }catch(e){
    toast("Error: "+(e.message||"failed"));
  }
};

window.addTechItem = async function(col, inputId, count){
  if(!isAdmin()) return toast("Admin only");
  const el = document.getElementById(inputId);
  const name = (el?.value||"").trim();
  if(!name) return toast("Enter a value");
  // Prevent duplicates
  const exists = (state[col]||[]).some(x=>(x.name||"").toLowerCase()===name.toLowerCase());
  if(exists) return toast("Already exists");
  const {db, collection, addDoc} = window.__fb;
  await _ackWrite(addDoc(collection(db, col), {name, order: count}));
  saveToast("Added ✓");
};

// A status is stored on each record as a PLAIN STRING, so renaming the option
// without migrating leaves every record holding a name that no longer exists.
// `use` describes where the value lives: {col, field, label}.
window.renameTechItem = async function(col, id, use){
  if(!isAdmin()) return toast("Admin only");
  const rec = (state[col]||[]).find(x=>x.id===id);
  if(!rec) return toast("Item not found");
  const oldName = rec.name || "";
  const typed = await uiPrompt("Rename this option", oldName);
  if(typed===null || typed===undefined) return;             // cancelled
  const name = String(typed).trim();
  if(!name) return toast("Enter a value");
  if(name === oldName) return;
  if((state[col]||[]).some(x=>x.id!==id && (x.name||"").toLowerCase()===name.toLowerCase() && (col!=="systemChecks" || x.template===rec.template)))   // v347: two check lists may hold the same item
    return toast("Already exists");
  const users = use ? (state[use.col]||[]).filter(r=>(r[use.field]||"")===oldName) : [];
  if(users.length && !await uiConfirm(
      `Rename "${oldName}" to "${name}"?\n\n${users.length} ${use.label}${users.length>1?"s":""} ${users.length>1?"currently use":"currently uses"} it and will be updated to match.`, {okText:"Rename", danger:false})) return;
  const {db, doc, updateDoc} = window.__fb;
  await _ackWrite(updateDoc(doc(db, col, id), {name}));
  for(const r of users) await _ackWrite(updateDoc(doc(db, use.col, r.id), {[use.field]: name}));
  saveToast(users.length ? `Renamed \u2713 \u2014 ${users.length} record(s) migrated` : "Renamed \u2713");
};

window.delTechItem = async function(col, id, use){
  if(!isAdmin()) return toast("Admin only");
  // Warn when records still carry this value: they keep the old text and the
  // option vanishes from every picker, so the count matters before deleting.
  let msg = "Delete this item?";
  if(use){
    const rec = (state[col]||[]).find(x=>x.id===id);
    const oldName = rec ? (rec.name||"") : "";
    const users = (state[use.col]||[]).filter(r=>(r[use.field]||"")===oldName);
    if(users.length) msg = `Delete "${oldName}"?\n\n${users.length} ${use.label}${users.length>1?"s":""} still ${users.length>1?"use":"uses"} it. They keep the value, but it will no longer appear in the picker \u2014 rename instead if you want them updated.`;
  }
  if(!await uiConfirm(msg)) return;
  if(await fbDelete(col, id)) toast("Deleted");   // v342: through the Recycle Bin like every delete (a category holds its subcategories)
};

window.addTechCategory = async function(count){
  if(!isAdmin()) return toast("Admin only");
  const el = document.getElementById('newCategory');
  const name = (el?.value||"").trim();
  if(!name) return toast("Enter a category name");
  const exists = (state.techCategories||[]).some(c=>(c.name||"").toLowerCase()===name.toLowerCase());
  if(exists) return toast("Category already exists");
  const {db, collection, addDoc} = window.__fb;
  await _ackWrite(addDoc(collection(db, "techCategories"), {name, subcategories: [], order: count}));
  saveToast("Category added ✓");
};

window.addSubcategory = async function(catId){
  if(!isAdmin()) return toast("Admin only");
  const el = document.getElementById('newSub_'+catId);
  const sub = (el?.value||"").trim();
  if(!sub) return toast("Enter a subcategory");
  const cat = (state.techCategories||[]).find(c=>c.id===catId);
  if(!cat) return toast("Category not found");
  const subs = [...(cat.subcategories||[])];
  if(subs.some(s=>s.toLowerCase()===sub.toLowerCase())) return toast("Subcategory already exists");
  subs.push(sub);
  const {db, doc, setDoc} = window.__fb;
  await _ackWrite(setDoc(doc(db, "techCategories", catId), {name: cat.name, subcategories: subs, order: cat.order||0}));
  saveToast("Subcategory added ✓");
};

window.delSubcategory = async function(catId, subIndex){
  if(!isAdmin()) return toast("Admin only");
  const cat = (state.techCategories||[]).find(c=>c.id===catId);
  if(!cat) return;
  const subs = [...(cat.subcategories||[])];
  subs.splice(subIndex, 1);
  const {db, doc, setDoc} = window.__fb;
  await _ackWrite(setDoc(doc(db, "techCategories", catId), {name: cat.name, subcategories: subs, order: cat.order||0}));
  toast("Subcategory removed");
};


window.bulkAssignBranch = async function(branchName){
  const userTargets = state.users.filter(u=>!u.branch && (u.role||'')!=='client');
  const tagTargets = (state.nametagEmployees||[]).filter(n=>!n.branch);
  const total = userTargets.length + tagTargets.length;
  if(total===0) return toast("Everyone already has a branch");
  if(!await uiConfirm(`Assign ${total} member(s) to ${branchName}?`)) return;
  const {db, doc, setDoc} = window.__fb;
  let done=0;
  for(const u of userTargets){
    try{ await _ackWrite(setDoc(doc(db,"users",u.id), {branch:branchName}, {merge:true})); done++; }catch(e){}
  }
  for(const n of tagTargets){
    try{ await _ackWrite(setDoc(doc(db,"nametagEmployees",n.id), {branch:branchName}, {merge:true})); done++; }catch(e){}
  }
  toast(`✓ ${done} member(s) assigned to ${branchName}`);
};

async function saveBranch(){
  if(!isHR()) return toast("HR/Admin only");
  const name=(branchForm.name||"").trim();
  if(!name) return toast("Branch name required");
  // Prevent duplicates
  const exists=(state.branches||[]).some(b=>(b.name||"").toLowerCase()===name.toLowerCase() && b.id!==branchEditId);
  if(exists) return toast("Branch already exists");
  // v342: people, nametags and vehicles carry the branch by name. Renaming only
  // the branch left everyone in the old one: 0 employees, empty branch reports.
  const _b = branchEditId ? (state.branches||[]).find(b=>b.id===branchEditId) : null;
  const oldName = _b && String(_b.name||"")!==name ? String(_b.name||"") : "";
  const n = oldName ? branchRenameJobs(oldName, name).length : 0;
  if(n && !await uiConfirm(`Rename "${oldName}" → "${name}"?\n\nThis will update ${n} record(s): the people and vehicles of this branch.`, {okText:"Rename", danger:false})) return;
  if(!(await fbSave("branches",{..._withoutId(_b||{}), id:branchEditId||undefined, name}))) return;
  if(n){ const k = await _renameRun(branchRenameJobs(oldName, name)); if(!window._cascadeFailed) toast(`✓ Branch renamed, ${k} record(s) updated`); }
  else toast(branchEditId?"Branch updated ✓":"Branch added ✓");
  if(oldName && state.globalBranchFilter===oldName) state.globalBranchFilter = name;
  branchForm=null; branchEditId=null; render();
}
function editBranch(id){
  const b=(state.branches||[]).find(x=>x.id===id);
  if(b){ branchForm={name:b.name}; branchEditId=id; render(); window.scrollTo(0,0); }
}
async function delBranch(id){
  if(!await uiConfirm("Delete this branch? Employees assigned to it will show no branch until reassigned."))return;
  if(await fbDelete("branches",id)) toast("Branch deleted");
}
function cancelBranch(){ branchForm=null; branchEditId=null; render(); }
Object.assign(window,{saveBranch,editBranch,delBranch,cancelBranch});
Object.defineProperty(window,'branchForm',{get:()=>branchForm,set:v=>branchForm=v,configurable:true});


function renderDepartments(){
  if(!isHR()) return `<div class="card"><div class="empty">Access denied — HR/Admin only</div></div>`;
  if(!deptForm) deptForm = {name:"", color:"#2E5FA3"};

  // Count usage stats per department
  const stats = state.departments.map(d=>{
    const projCount = state.projects.filter(p=>p.dept===d.name).length;
    const dailyCount = state.daily.filter(r=>r.dept===d.name).length;
    const hours = state.daily.filter(r=>r.dept===d.name).reduce((s,r)=>s+Number(r.duration||0),0);
    return {...d, projCount, dailyCount, hours};
  });

  const presetColors = ["#2E7D32","#E65100","#6A1B9A","#1565C0","#C62828","#00838F","#5D4037","#37474F","#AD1457","#558B2F"];

  const dv = window._deptView || "list";
  let h = _pills('_deptView',[{id:"list",ic:"🏛️",lb:"Departments"},{id:"add",ic:"➕",lb:"Add"}]);
  if(dv==="add")  h += `<div class="card">
    <div class="sec-hdr">${deptEditId?"Edit":"Add"} Department</div>
    <div class="form-grid">
      <div class="field full"><label>Department Name <span class="req">*</span></label>
        <input value="${escapeHtml(deptForm.name)}" oninput="window.deptForm.name=this.value" placeholder="e.g. Maintenance, Training, Logistics"></div>
      <div class="field full"><label>Color</label>
        <div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center">
          ${presetColors.map(c=>`<div onclick="window.deptForm.color='${c}';render()" style="width:32px;height:32px;border-radius:50%;background:${c};cursor:pointer;border:${deptForm.color===c?'3px solid var(--t1B3A6B,#1B3A6B)':'2px solid #ddd'};box-shadow:${deptForm.color===c?'0 0 0 2px white inset':'none'}"></div>`).join("")}
          <input type="color" value="${deptForm.color}" onchange="window.deptForm.color=this.value;render()" style="width:42px;height:42px;border:2px solid var(--line);border-radius:50%;padding:0;cursor:pointer">
        </div>
      </div>
      <div class="field full"><label>Preview</label>
        <div style="display:flex;gap:8px;align-items:center;padding:10px 14px;background:${deptForm.color}1F;border-left:4px solid ${deptForm.color};border-radius:8px">
          <strong style="color:${deptForm.color};font-size:14px">${escapeHtml(deptForm.name||"Department Preview")}</strong>
        </div>
      </div>
    </div>
    <div class="btn-row">
      <button class="btn btn-primary" onclick="saveDept()">${deptEditId?"Update":"Add Department"}</button>
      ${deptEditId?`<button class="btn btn-ghost" onclick="cancelDept()">Cancel</button>`:""}
    </div>
  </div>`;
  if(dv==="list") h += `

  <div class="card">
    <div class="card-title">Departments · ${state.departments.length}</div>
    ${state.departments.length===0?`<div class="empty">No departments yet. Add your first one above.</div>`:`
    <div style="display:grid;gap:10px">
      ${stats.map(d=>`
        <div style="border:1px solid var(--line);border-left:5px solid ${deptColor(d.name)};border-radius:12px;padding:12px 14px;background:var(--card)">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px">
            <div style="flex:1;min-width:0">
              <div style="font-weight:700;color:${deptColor(d.name)};font-size:14px">${escapeHtml(d.name)}</div>
              <div style="font-size:11px;color:var(--muted);margin-top:4px">
                ${d.projCount} project${d.projCount===1?'':'s'} · ${d.dailyCount} entr${d.dailyCount===1?'y':'ies'} · ${fmtHM(d.hours)} hrs
              </div>
            </div>
            <button aria-label="Edit" class="btn btn-sm btn-secondary" onclick="editDept('${d.id}')">${ICN.edit}</button>
            <button aria-label="Delete" class="btn btn-sm btn-danger" onclick="delDept('${d.id}')">${ICN.del}</button>
          </div>
        </div>
      `).join("")}
    </div>`}
  </div>

  <div class="card" style="background:#FFF8E1;border:1px solid #FFE082">
    <p style="font-size:12px;color:#7F6000;margin:0;line-height:1.6">
      <strong>⚠ Note:</strong> Deleting a department doesn't delete projects assigned to it. They'll show "uncategorized". Reassign projects first if needed.
    </p>
  </div>`;
  return h;
}

async function saveDept(){
  const name = (deptForm.name||"").trim();
  if(!name) return toast("Name required");
  if(state.departments.find(d=>(d.name||"").trim().toLowerCase()===name.toLowerCase() && d.id!==deptEditId)) return toast("Department already exists");
  const id = deptEditId || _listId(state.departments, name, 30);

  // ── Cascade rename if name changed (Admin only) ──
  let oldName = null;
  if(deptEditId){
    const existing = state.departments.find(d=>d.id===deptEditId);
    if(existing && existing.name !== name) oldName = existing.name;
  }
  if(oldName && !isAdmin()) return toast("Only Admin can rename departments");
  if(oldName && _renameHold()) return;   // v370
  if(oldName){
    const affected = deptRenameJobs(oldName, name).length;   // v342: counts exactly what will move
    if(affected > 0 && !await uiConfirm(`Rename "${oldName}" → "${name}"?\n\nThis will update ${affected} record(s): work entries, the projects of this department and the people and vehicles in it.\n\nThis cannot be undone.`, {okText:"Rename", danger:false})) return;
  }

  if(!(await fbSave("departments",{id, name, color:deptForm.color}))) return;

  if(oldName){
    const synced = await cascadeRenameDepartment(oldName, name);
    if(state.globalTaskDeptFilter===oldName) state.globalTaskDeptFilter = name;   // v370: as for a branch
    if(state.globalEmpDeptFilter===oldName) state.globalEmpDeptFilter = name;
    if(!window._cascadeFailed) toast(`✓ Renamed & synced ${synced} record(s)`);
  } else {
    saveToast("Saved ✓");
  }
  if(deptEditId) window._deptView = "list";
  deptForm = null; deptEditId = null; render();
}
function editDept(id){
  const d = state.departments.find(x=>x.id===id);
  // v347: the form is under "Add": without opening it, ✎ in the list did nothing one could see
  if(d){ deptForm={...d, color:d.color||deptColor(d.name)}; deptEditId=id; window._deptView="add"; render(); window.scrollTo(0,0); }
}
async function delDept(id){
  const d = state.departments.find(x=>x.id===id);
  if(!d) return;
  const usedBy = state.projects.filter(p=>p.dept===d.name).length;
  const msg = usedBy>0 ? `This department has ${usedBy} project(s) assigned. Delete anyway?` : "Delete this department?";
  if(await uiConfirm(msg)){
    if(await fbDelete("departments",id)) toast("Deleted");
  }
}
function cancelDept(){ if(deptEditId) window._deptView="list"; deptForm=null; deptEditId=null; render(); }
Object.assign(window, {saveDept, editDept, delDept, cancelDept});
Object.defineProperty(window,'deptForm',{get:()=>deptForm,set:v=>deptForm=v,configurable:true});

// ═══════════════════════════════════════════════════════════════════════
//  WORK INSTRUCTIONS MODULE
//  Categories → Tasks → (Task Name + Google Drive Link + Description)
// ═══════════════════════════════════════════════════════════════════════
/* wiCat state hoisted to top (TDZ fix) */
/* wiTask state hoisted to top (TDZ fix) */
let wiActiveCategory = "";  // filter UI state
// v324: one save at a time (see oneSaveWrap in 01-core.js)
oneSaveWrap(["saveUser"]);
oneSaveWrap(["saveProj"]);
oneSaveWrap(["saveNametagEmp"]);
oneSaveWrap(["saveLoc"]);
oneSaveWrap(["saveDept"]);
oneSaveWrap(["saveBranch"]);
