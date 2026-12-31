function renderWorkInstructions(){
  // Permission: Everyone can VIEW. Admin can edit/add/delete all. IT can add tasks only.
  const canEdit = canEditWorkInstructions(); // Admin only
  const canAdd  = canAddWorkInstructions();  // Admin + IT
  if(canEdit && !wiCategoryForm) wiCategoryForm = {name:"", icon:"📁", color:"#2E5FA3"};

  const cats = state.workCategories || [];
  // Auto-select first category on first render
  if(!wiActiveCategory && cats.length > 0) wiActiveCategory = cats[0].name;
  const activeTasks = (state.workTasks || []).filter(t => t.category === wiActiveCategory);

  const iconChoices = ["🏢","🔒","⚙️","🔧","💻","📡","🛠️","📋","🗂️","📚","🔌","🛡️","🚨","🏗️","🔍"];
  const colorChoices = ["#2E7D32","#E65100","#6A1B9A","#1565C0","#C62828","#00838F","#5D4037","#37474F","#AD1457"];

  let h = "";

  // === ADMIN-ONLY: Add Category Form ===
  if(canEdit){
    h += `<div class="card">
      <div class="sec-hdr">${wiCategoryEditId?"Edit":"Add"} Category</div>
      <div class="form-grid">
        <div class="field"><label>Category Name <span class="req">*</span></label>
          <input value="${escapeHtml(wiCategoryForm.name||"")}" oninput="window.wiCategoryForm.name=this.value" placeholder="e.g., Enterprise, Security, Networking"></div>
        <div class="field"><label>Icon</label>
          <select onchange="window.wiCategoryForm.icon=this.value;render()">
            ${iconChoices.map(ic=>`<option value="${ic}" ${ic===wiCategoryForm.icon?"selected":""}>${ic}</option>`).join("")}
          </select>
        </div>
        <div class="field full"><label>Color</label>
          <div style="display:flex;gap:6px;flex-wrap:wrap">
            ${colorChoices.map(c=>`<div onclick="window.wiCategoryForm.color='${c}';render()" style="width:28px;height:28px;border-radius:8px;background:${c};cursor:pointer;border:${c===wiCategoryForm.color?'3px solid var(--t1B3A6B,#1B3A6B)':'1px solid var(--tE0E6ED,#E0E6ED)'};box-shadow:0 2px 4px rgba(0,0,0,0.1)"></div>`).join("")}
          </div>
        </div>
      </div>
      <div class="btn-row">
        <button class="btn btn-primary" onclick="saveWICategory()">${wiCategoryEditId?"Update":"Add Category"}</button>
        ${wiCategoryEditId?`<button class="btn btn-ghost" onclick="cancelWICategory()">Cancel</button>`:""}
      </div>
    </div>`;
  } else if(canAdd) {
    // === IT ROLE: Can add tasks, view categories, but not manage categories ===
    h += `<div class="card" style="background:linear-gradient(135deg,var(--tE8F4FD,#E8F4FD) 0%,var(--tF0F4FA,#F0F4FA) 100%);border-left:4px solid var(--s0277BD,#0277BD)">
      <div style="display:flex;align-items:center;gap:10px">
        <div style="font-size:28px">💻</div>
        <div>
          <div style="font-size:14px;font-weight:700;color:var(--t03308B,#03308B);margin-bottom:2px">Work Instructions — IT Access</div>
          <div style="font-size:12px;color:var(--s0277BD,#0277BD);font-weight:600">You can view all instructions and add new tasks to existing categories. Category management is Admin only.</div>
        </div>
      </div>
    </div>`;
  } else {
    // === EMPLOYEE/HR: Read-only banner ===
    h += `<div class="card" style="background:linear-gradient(135deg,var(--tE3F2FD,#E3F2FD) 0%,var(--tF0F4FA,#F0F4FA) 100%);border-left:4px solid var(--s1565C0,#1565C0)">
      <div style="display:flex;align-items:center;gap:10px">
        <div style="font-size:28px">📖</div>
        <div>
          <div style="font-size:14px;font-weight:700;color:var(--t1B3A6B,#1B3A6B);margin-bottom:2px">Work Instructions — Reference Library</div>
          <div style="font-size:12px;color:var(--s1565C0,#1565C0);font-weight:600">View-only access. Contact your administrator to add or modify content.</div>
        </div>
      </div>
    </div>`;
  }

  // Categories tabs (visible to everyone)
  h += `<div class="card">
    <div class="card-title">📚 Categories · ${cats.length}</div>
    ${cats.length === 0 ? `<div class="empty">${canEdit ? 'No categories. Add one above to begin.' : 'No instructions available yet. Please check back later.'}</div>` : `
      <div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:${canEdit ? '8px' : '0'}">
        ${cats.map(c => `
          <div onclick="window.wiActiveCategory=${jsArg(c.name)};render()" style="cursor:pointer;padding:8px 14px;background:${c.name===wiActiveCategory ? c.color : 'white'};color:${c.name===wiActiveCategory ? 'white' : c.color};border:2px solid ${c.color};border-radius:16px;font-size:13px;font-weight:700;display:flex;align-items:center;gap:6px;transition:all 0.2s">
            <span>${c.icon||"📁"}</span>
            <span>${escapeHtml(c.name)}</span>
            <span style="font-size:10px;background:${c.name===wiActiveCategory ? 'rgba(255,255,255,0.25)' : c.color+'22'};padding:1px 6px;border-radius:8px">${state.workTasks.filter(t=>t.category===c.name).length}</span>
          </div>
        `).join("")}
      </div>
      ${canEdit ? `
        <div style="display:flex;gap:6px;font-size:11px;flex-wrap:wrap">
          ${cats.map(c=>`<div style="display:flex;gap:4px"><button class="btn btn-sm btn-secondary" onclick="editWICategory('${c.id}')">✎ ${escapeHtml(c.name)}</button><button aria-label="Delete" class="btn btn-sm btn-danger" onclick="delWICategory('${c.id}')">${ICN.del}</button></div>`).join("")}
        </div>
      ` : ''}
    `}
  </div>`;

  // Tasks for active category
  if(wiActiveCategory){
    const activeCat = cats.find(c => c.name === wiActiveCategory);
    const catColor = activeCat?.color || "#2E5FA3";

    // === ADMIN + IT: Add/Edit Task Form ===
    if(canAdd){
      if(!wiTaskForm) wiTaskForm = { name:"", category: wiActiveCategory, fileLink:"", fileName:"", description:"" };
      // Ensure form is for active category
      if(wiTaskForm.category !== wiActiveCategory && !wiTaskEditId){
        wiTaskForm = {...wiTaskForm, category: wiActiveCategory};   // v370: looking at another category emptied a half-written task; it goes with you now
      }

      h += `<div class="card" style="border-top:4px solid ${catColor}">
        <div class="sec-hdr">${wiTaskEditId?"Edit":"Add"} Task in <span style="background:#fff;color:${catColor};border-radius:6px;padding:1px 7px">${escapeHtml(wiActiveCategory)}</span></div>
        <div class="form-grid">
          <div class="field full"><label>Task Name <span class="req">*</span></label>
            <input value="${escapeHtml(wiTaskForm.name||"")}" oninput="window.wiTaskForm.name=this.value" placeholder="e.g., Switch Configuration, Router Reset, Cable Replacement"></div>
          <div class="field full"><label>Document Link (Google Drive / PDF / Word) <span style="color:var(--muted);font-weight:500">Optional</span></label>
            <input value="${escapeHtml(wiTaskForm.fileLink||"")}" oninput="window.wiTaskForm.fileLink=this.value" placeholder="https://drive.google.com/file/d/... or any sharable link"></div>
          <div class="field full"><label>Document Display Name</label>
            <input value="${escapeHtml(wiTaskForm.fileName||"")}" oninput="window.wiTaskForm.fileName=this.value" placeholder="e.g., Cisco Switch Manual.pdf, Datasheet.docx"></div>
          <div class="field full"><label>Workflow / Solution / Instructions <span class="req">*</span></label>
            <textarea rows="6" oninput="window.wiTaskForm.description=this.value" placeholder="Step-by-step instructions, troubleshooting workflow, how to handle this task..." style="width:100%;padding:10px;border:1px solid var(--line);border-radius:8px;font-family:inherit;font-size:13px;resize:vertical">${escapeHtml(wiTaskForm.description||"")}</textarea>
            <div style="font-size:10px;color:var(--muted);margin-top:3px">${(wiTaskForm.description||"").length} chars · Markdown line breaks supported</div>
          </div>
        </div>
        <div class="btn-row">
          <button class="btn btn-primary" onclick="saveWITask()">${wiTaskEditId?"Update Task":"Add Task"}</button>
          ${wiTaskEditId?`<button class="btn btn-ghost" onclick="cancelWITask()">Cancel</button>`:""}
        </div>
      </div>`;
    }

    // Tasks list (visible to everyone)
    h += `<div class="card">
      <div class="card-title" style="color:${catColor}">${activeCat?.icon||"📁"} ${escapeHtml(wiActiveCategory)} Tasks · ${activeTasks.length}</div>
      ${activeTasks.length === 0 ? `<div class="empty">${canEdit ? 'No tasks yet in this category. Add the first one above.' : 'No tasks in this category yet.'}</div>` : `
        <div style="display:flex;flex-direction:column;gap:10px">
          ${activeTasks.map(t => `
            <div style="background:var(--card);border:1px solid var(--line);border-left:4px solid ${catColor};border-radius:12px;padding:14px">
              <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;margin-bottom:8px">
                <div style="flex:1">
                  <div style="font-size:14px;font-weight:700;color:var(--t1B3A6B,#1B3A6B);margin-bottom:3px">${escapeHtml(t.name)}</div>
                  <div style="font-size:11px;color:var(--muted)">${escapeHtml(t.category)}${t.fileName ? ` · ${escapeHtml(t.fileName)}` : ''}</div>
                </div>
                ${canEdit ? `
                  <div style="display:flex;gap:4px">
                    <button class="btn btn-sm btn-secondary" onclick="editWITask('${t.id}')" title="Edit">${ICN.edit}</button>
                    <button class="btn btn-sm btn-danger" onclick="delWITask('${t.id}')" title="Admin: Delete">${ICN.del}</button>
                  </div>
                ` : ''}
              </div>
              ${t.fileLink ? `
                <div style="margin-bottom:8px">
                  <a href="${escapeHtml(t.fileLink)}" target="_blank" rel="noopener" style="display:inline-flex;align-items:center;gap:6px;padding:6px 12px;background:var(--tE3F2FD,#E3F2FD);color:var(--s1565C0,#1565C0);text-decoration:none;border-radius:8px;font-size:12px;font-weight:700;border:1px solid var(--s1565C0,#1565C0)">
                    📄 ${escapeHtml(t.fileName||"Open document")}
                  </a>
                  ${canEdit ? `<button onclick="removeWITaskFile('${t.id}')" style="margin-left:6px;background:#FEE;color:#C53030;border:1px solid #C53030;padding:5px 10px;border-radius:8px;font-size:11px;font-weight:700;cursor:pointer" title="Admin: Remove file link">×</button>` : ''}
                </div>
              ` : ''}
              ${t.description ? `
                <div style="background:var(--tF7FAFC,#F7FAFC);padding:10px 12px;border-radius:8px;font-size:12px;line-height:1.7;color:var(--t1A202C,#1A202C);white-space:pre-wrap">${escapeHtml(t.description)}</div>
              ` : ''}
            </div>
          `).join("")}
        </div>
      `}
    </div>`;
  }

  return h;
}

// Technical Classifications — its own tab (under Settings). Same admin manager
// UI that previously lived inside Work Instructions.
function _pills(stateVar, views){
  const cur = window[stateVar] || views[0].id;
  return `<div style="display:flex;gap:6px;margin-bottom:14px;flex-wrap:wrap">${views.map(v=>`<button onclick="window.${stateVar}='${v.id}';window.__navFade=true;render()" style="flex:1;min-width:86px;padding:10px 6px;border:none;border-radius:8px;font-weight:700;font-size:11px;cursor:pointer;background:${cur===v.id?'var(--t03308B,#03308B)':'var(--tE8EEF7,#E8EEF7)'};color:${cur===v.id?'var(--acc,#C9A84C)':'var(--t1B3A6B,#1B3A6B)'}">${v.ic} ${v.lb}</button>`).join("")}</div>`;
}

function renderTechClassifications(){
  if(!isAdmin()) return `<div class="card"><div class="empty">Admin only.</div></div>`;
  const workTypes = (state.techWorkTypes||[]).slice().sort((a,b)=>(a.order||0)-(b.order||0));
  const statuses  = (state.techStatuses||[]).slice().sort((a,b)=>(a.order||0)-(b.order||0));
  const cats2     = (state.techCategories||[]).slice().sort((a,b)=>(a.order||0)-(b.order||0));
  // v284: Document Branding moved to its own Settings tab, Company & Reports.
  if(window._techView==="brand") window._techView="types";
  // v298: This Device lives only in its own Settings tab now; the copy inside
  // Technical Classifications was a duplicate of the same panel.
  if(window._techView==="device") window._techView="types";
  const tv = window._techView || "types";
  const systems = (state.systemTypes||[]).slice().sort((a,b)=>(a.order||0)-(b.order||0));
  let h = _pills('_techView',[{id:"types",ic:"🔧",lb:"Work Types"},{id:"statuses",ic:"📊",lb:"Statuses"},{id:"categories",ic:"📁",lb:"Categories"},{id:"systems",ic:"🧩",lb:"Systems"},{id:"checks",ic:"📋",lb:"Check Lists"},{id:"green",ic:"🌱",lb:"Sustainability"}]);


  // ── Sustainability factors (v216) ───────────────────────────────────
  // Published as editable defaults on purpose. A carbon figure derived from a
  // factor nobody can see or change would not survive its first challenge, and
  // a client reporting under a specific scheme needs to use that scheme's
  // numbers rather than ours.
  if(tv==="green"){
    if(!isAdmin()) return h + `<div class="card"><div class="empty">Admin only.</div></div>`;
    const g=co2Cfg();
    // v347: saved when the box is left. Saving at every key drew the box again
    // from the number, so "0." became "0" and 0.25 was stored as 25.
    const N=(k,label,unit,note)=>`<div class="field">
      <label>${escapeHtml(label)}${unit?` <span style="font-weight:500;color:var(--muted);font-size:10px">${escapeHtml(unit)}</span>`:""}</label>
      <input value="${escapeHtml(String(g[k]))}" onchange="co2Set(${jsArg(k)},this.value)" inputmode="decimal">
      ${note?`<div style="font-size:10px;color:var(--muted);margin-top:4px;line-height:1.6">${escapeHtml(note)}</div>`:""}
    </div>`;
    return h + `
    <div class="card" style="background:var(--tF5F8FC,#F5F8FC);border:1px dashed var(--line)">
      <div style="font-size:12px;color:var(--muted);line-height:1.75">
        The environmental footprint is calculated from records the app already holds \u2014 fuel in the expense ledger and in reimbursement claims, and travel days. Nothing has to be entered twice.
        <br><br>These factors are broad public averages. If you report under a client's own scheme, replace them with that scheme's figures: every number the app prints is derived from what is set here.
      </div>
    </div>

    <div class="card">
      <div class="sec-hdr">\u26FD Fuel</div>
      <div class="form-grid">
        <div class="field"><label>Fuel used</label>
          <select onchange="co2Set('fuelType',this.value)">
            <option value="diesel" ${g.fuelType==="diesel"?"selected":""}>Diesel</option>
            <option value="petrol" ${g.fuelType==="petrol"?"selected":""}>Petrol</option>
          </select></div>
        ${N("litrePrice","Price per litre", curBase(), "Fuel is recorded as spend, not as volume; this converts one to the other.")}
        ${N("dieselPerLitre","Diesel", "kg CO\u2082e per litre","")}
        ${N("petrolPerLitre","Petrol", "kg CO\u2082e per litre","")}
      </div>
    </div>

    <div class="card">
      <div class="sec-hdr">\u2708\uFE0F Travel</div>
      <div class="form-grid">
        ${N("kmPerTravelDay","Distance per travel day","km","Used where a trip was recorded but no fuel receipt exists.")}
        ${N("co2PerKm","Vehicle","kg CO\u2082e per km","")}
      </div>
    </div>

    <div class="card">
      <div class="sec-hdr">\u{1F441}\uFE0F Across every project</div>
      ${(function(){
        const f=footprintFor("");
        if(!f.totalCo2) return `<div style="font-size:11px;color:var(--muted);line-height:1.7">Nothing to report yet \u2014 no fuel or travel has been recorded.</div>`;
        return `<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(100px,1fr));gap:8px">
          <div style="background:var(--bg);border:1px solid var(--line);border-radius:8px;padding:10px;text-align:center">
            <div style="font-size:17px;font-weight:700;color:#2E7D32">${f.tonnes}</div>
            <div style="font-size:10px;color:var(--muted)">tonnes CO\u2082e</div></div>
          <div style="background:var(--bg);border:1px solid var(--line);border-radius:8px;padding:10px;text-align:center">
            <div style="font-size:17px;font-weight:700">${f.litres.toLocaleString()}</div>
            <div style="font-size:10px;color:var(--muted)">litres</div></div>
          <div style="background:var(--bg);border:1px solid var(--line);border-radius:8px;padding:10px;text-align:center">
            <div style="font-size:17px;font-weight:700">${f.travelKm.toLocaleString()}</div>
            <div style="font-size:10px;color:var(--muted)">km</div></div>
        </div>`;
      })()}
    </div>`;
  }

  h += `
    <div class="card" style="margin-top:16px;border:2px solid #6A1B9A">
      <div class="card-title" style="color:#6A1B9A">⚙️ Technical Classifications (Resolution)</div>
      <p style="font-size:12px;color:var(--muted);margin-bottom:14px;line-height:1.6">
        These options appear in the <strong>Resolution</strong> section of Daily Log. Changes apply immediately to all employees.
      </p>
      ${(workTypes.length===0 && statuses.length===0 && cats2.length===0)?`
      <div style="background:#FFF3E0;border:1px solid #FFB74D;border-radius:8px;padding:12px;margin-bottom:14px">
        <p style="font-size:12px;color:#E65100;margin:0 0 8px;line-height:1.5"><strong>First time setup:</strong> Load the default classifications (Work Types, Statuses, Categories) to get started. You can edit them afterwards.</p>
        <button class="btn btn-sm" style="background:#E65100;color:white;border:none;font-weight:700" onclick="seedTechDefaults()">⬇ Load Default Classifications</button>
      </div>`:''}

      `;
  if(tv==="checks"){
    const ct=window._chkTpl||"cctv";
    const tpl=chkGroup(ct);
    const items=getSysCheckItems(ct);
    const custom=(state.systemChecks||[]).filter(x=>x.template===ct).slice().sort((a,b)=>(a.order||0)-(b.order||0));
    h += `<!-- SYSTEM CHECK LISTS -->
      <div style="margin-bottom:14px">
        <div style="font-weight:700;color:var(--t1B3A6B,#1B3A6B);font-size:13px;margin-bottom:8px">📋 Inspection Check Lists <span style="font-weight:500;font-size:11px;color:var(--muted)">— used by Technical Report → System Reports</span></div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:12px">
          ${chkGroups().map(t=>`<button class="btn btn-sm ${ct===t.id?"":"btn-secondary"}" style="${ct===t.id?`background:${t.color};color:#fff;border:none;`:""}font-weight:700" onclick="window._chkTpl='${t.id}';render()">${t.icon} ${escapeHtml(t.short||t.name.split(" ")[0])}</button>`).join("")}
        </div>
        <div style="background:var(--tF5F8FC,#F5F8FC);border-left:3px solid ${tpl.color};border-radius:8px;padding:10px 12px;margin-bottom:10px">
          <div style="font-size:12px;font-weight:700;color:var(--t1B3A6B,#1B3A6B)">${tpl.icon} ${escapeHtml(tpl.name)}</div>
          <div style="font-size:10px;color:var(--muted);margin-top:4px;line-height:1.6">📐 ${escapeHtml(tpl.standards||"")}</div>
          <div style="font-size:10px;margin-top:6px;color:${custom.length?"#00695C":"#8A6D00"};font-weight:700">${custom.length?`✏️ Customised — ${custom.length} item(s)`:`📘 Using the ${(tpl.checks||[]).length} standards defaults`}</div>
        </div>
        <div style="display:grid;gap:5px;margin-bottom:10px">
          ${items.map((it,i)=>{
            const rec=custom[i];
            return `<div style="display:flex;align-items:center;gap:8px;background:var(--card,#fff);border:1px solid var(--line);border-radius:8px;padding:7px 10px">
              <span style="font-size:10px;font-weight:700;color:var(--muted);min-width:20px">${String(i+1).padStart(2,"0")}</span>
              <span style="flex:1;font-size:12px">${escapeHtml(it)}</span>
              ${rec?`<button onclick="renameTechItem('systemChecks','${rec.id}')" title="Reword" aria-label="Reword" style="background:var(--tE8EEF7,#E8EEF7);border:none;color:var(--t1B3A6B,#1B3A6B);width:20px;height:20px;border-radius:50%;cursor:pointer;font-weight:700;font-size:11px">✎</button>
              <button onclick="delTechItem('systemChecks','${rec.id}')" style="background:#FDECEA;border:none;color:#C62828;width:20px;height:20px;border-radius:50%;cursor:pointer;font-weight:700;font-size:11px">×</button>`:""}
            </div>`;}).join("")}
        </div>
        <div style="display:flex;gap:6px;flex-wrap:wrap">
          <input id="newSysCheck" placeholder="Add a check item…" style="flex:1;min-width:170px;padding:7px 10px;border:1px solid var(--line);border-radius:8px;font-size:12px">
          <button class="btn btn-sm" style="background:${tpl.color};color:#fff;border:none;font-weight:700" onclick="addSysCheck('${ct}',${items.length})">+ Add</button>
          ${custom.length?`<button class="btn btn-sm btn-secondary" onclick="resetSysChecks('${ct}')">↺ Restore defaults</button>`
                         :`<button class="btn btn-sm btn-secondary" onclick="cloneSysDefaults('${ct}')">✏️ Edit defaults</button>`}
        </div>
        <p style="font-size:10px;color:var(--muted);margin-top:8px;line-height:1.6">Leave untouched to keep the standards-based defaults. "Edit defaults" copies them in so you can add, remove or reword any item; "Restore defaults" clears your copy.</p>
      </div>`;
  }
  if(tv==="systems") h += `<!-- SYSTEMS -->
      <div style="margin-bottom:18px">
        <div style="font-weight:700;color:#00695C;font-size:13px;margin-bottom:8px">🧩 Systems <span style="font-weight:500;font-size:11px;color:var(--muted)">— used by device records & Maintenance / Incident reports (e.g. Fire Alarm, CCTV, ELV)</span></div>
        <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px">
          ${systems.length===0?`<span style="font-size:12px;color:#999">None yet — e.g. Fire Alarm · CCTV · ELV · Access Control · Public Address · Networking</span>`:systems.map(w=>`
            <span style="display:inline-flex;align-items:center;gap:5px;background:#E0F2F1;color:#00695C;padding:5px 8px 5px 12px;border-radius:16px;font-size:12px;font-weight:600">
              ${escapeHtml(w.name)}
              <button onclick="delTechItem('systemTypes','${w.id}')" style="background:#B2DFDB;border:none;color:#00695C;width:18px;height:18px;border-radius:50%;cursor:pointer;font-weight:700;font-size:11px">×</button>
            </span>`).join("")}
        </div>
        <div style="display:flex;gap:6px">
          <input id="newSystemType" placeholder="Add system (e.g. Fire Alarm)" style="flex:1;padding:7px 10px;border:1px solid var(--line);border-radius:8px;font-size:12px">
          <button class="btn btn-sm" style="background:#00695C;color:white;border:none;font-weight:700" onclick="addTechItem('systemTypes','newSystemType',${systems.length})">+ Add</button>
        </div>
      </div>`;
  if(tv==="types")      h += `<!-- WORK TYPES -->
      <div style="margin-bottom:18px">
        <div style="font-weight:700;color:var(--t3949AB,#3949AB);font-size:13px;margin-bottom:8px">🧭 Work Types</div>
        <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px">
          ${workTypes.length===0?`<span style="font-size:12px;color:#999">None yet</span>`:workTypes.map(w=>`
            <span style="display:inline-flex;align-items:center;gap:5px;background:var(--tE8EAF6,#E8EAF6);color:var(--t3949AB,#3949AB);padding:5px 8px 5px 12px;border-radius:16px;font-size:12px;font-weight:600">
              ${escapeHtml(w.name)}
              <button onclick="delTechItem('techWorkTypes','${w.id}')" style="background:var(--tC5CAE9,#C5CAE9);border:none;color:var(--t3949AB,#3949AB);width:18px;height:18px;border-radius:50%;cursor:pointer;font-weight:700;font-size:11px">×</button>
            </span>`).join("")}
        </div>
        <div style="display:flex;gap:6px">
          <input id="newWorkType" placeholder="Add work type (e.g. Standby)" style="flex:1;padding:7px 10px;border:1px solid var(--line);border-radius:8px;font-size:12px">
          <button class="btn btn-sm" style="background:var(--t3949AB,#3949AB);color:white;border:none;font-weight:700" onclick="addTechItem('techWorkTypes','newWorkType',${workTypes.length})">+ Add</button>
        </div>
      </div>

      `;
  if(tv==="statuses")   h += `<!-- TASK STATUSES -->
      <div style="margin-bottom:18px">
        <div style="font-weight:700;color:#00897B;font-size:13px;margin-bottom:8px">📊 Task Statuses</div>
        <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px">
          ${statuses.length===0?`<span style="font-size:12px;color:#999">None yet</span>`:statuses.map(s=>`
            <span style="display:inline-flex;align-items:center;gap:5px;background:#E0F2F1;color:#00897B;padding:5px 8px 5px 12px;border-radius:16px;font-size:12px;font-weight:600">
              ${escapeHtml(s.name)}
              <button onclick="delTechItem('techStatuses','${s.id}')" style="background:#B2DFDB;border:none;color:#00897B;width:18px;height:18px;border-radius:50%;cursor:pointer;font-weight:700;font-size:11px">×</button>
            </span>`).join("")}
        </div>
        <div style="display:flex;gap:6px">
          <input id="newStatus" placeholder="Add status (e.g. Waiting Parts)" style="flex:1;padding:7px 10px;border:1px solid var(--line);border-radius:8px;font-size:12px">
          <button class="btn btn-sm" style="background:#00897B;color:white;border:none;font-weight:700" onclick="addTechItem('techStatuses','newStatus',${statuses.length})">+ Add</button>
        </div>
      </div>

      `;
  if(tv==="categories") h += `<!-- CATEGORIES + SUBCATEGORIES -->
      <div>
        <div style="font-weight:700;color:#C2185B;font-size:13px;margin-bottom:8px">🗂️ Categories & Subcategories</div>
        <div style="display:flex;gap:6px;margin-bottom:10px">
          <input id="newCategory" placeholder="Add category (e.g. Wireless)" style="flex:1;padding:7px 10px;border:1px solid var(--line);border-radius:8px;font-size:12px">
          <button class="btn btn-sm" style="background:#C2185B;color:white;border:none;font-weight:700" onclick="addTechCategory(${cats2.length})">+ Category</button>
        </div>
        ${cats2.map(c=>`
          <div style="border:1px solid #F8BBD0;border-radius:12px;padding:10px 12px;margin-bottom:8px;background:#FFF5F8">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px">
              <div style="font-weight:700;color:#C2185B;font-size:13px">🗂️ ${escapeHtml(c.name)}</div>
              <button class="btn btn-sm btn-danger" onclick="delTechItem('techCategories','${c.id}')">🗑 Category</button>
            </div>
            <div style="display:flex;flex-wrap:wrap;gap:5px;margin-bottom:8px">
              ${(c.subcategories||[]).length===0?`<span style="font-size:11px;color:#aaa">No subcategories</span>`:(c.subcategories||[]).map((sc,si)=>`
                <span style="display:inline-flex;align-items:center;gap:4px;background:var(--card);border:1px solid #F8BBD0;color:#880E4F;padding:4px 7px 4px 10px;border-radius:12px;font-size:11px;font-weight:600">
                  ${escapeHtml(sc)}
                  <button onclick="delSubcategory('${c.id}',${si})" style="background:#FCE4EC;border:none;color:#C2185B;width:16px;height:16px;border-radius:50%;cursor:pointer;font-weight:700;font-size:10px">×</button>
                </span>`).join("")}
            </div>
            <div style="display:flex;gap:5px">
              <input id="newSub_${c.id}" placeholder="Add subcategory" style="flex:1;padding:6px 9px;border:1px solid var(--line);border-radius:8px;font-size:11px">
              <button class="btn btn-sm" style="background:#AD1457;color:white;border:none;font-weight:700;font-size:11px" onclick="addSubcategory('${c.id}')">+ Sub</button>
            </div>
          </div>
        `).join("")}
      </div>
    `;
  h += `</div>`;
  return h;
}
async function saveWICategory(){
  if(!isAdmin()) return toast("Only Admin can save categories");
  const name=(wiCategoryForm.name||"").trim();
  if(!name) return toast("Category name is required");
  const dup=(state.workCategories||[]).find(c=>(c.name||"").trim().toLowerCase()===name.toLowerCase() && c.id!==wiCategoryEditId);
  if(dup) return toast("⚠ A category with this name already exists");
  const _old = wiCategoryEditId ? (state.workCategories||[]).find(c=>c.id===wiCategoryEditId) : null;
  if(!(await fbSave("workCategories",{
    id: wiCategoryEditId||undefined,
    name,
    icon: wiCategoryForm.icon||"📁",
    color: wiCategoryForm.color||"#2E5FA3",
  }))) return;
  // v342: a task names its category. Renaming only the category left its tasks
  // under a name no button shows: they were gone from the screen.
  if(_old && _old.name !== name){
    await _renameRun((state.workTasks||[]).filter(t=>t.category===_old.name).map(t=>({col:"workTasks", id:t.id, patch:{category:name}})));
    if(wiActiveCategory === _old.name) wiActiveCategory = name;
  }
  toast(wiCategoryEditId?"Category updated ✓":"Category added ✓");
  wiCategoryForm=null; wiCategoryEditId=null; render();
}
function editWICategory(id){
  if(!isAdmin()) return toast("Only Admin can edit categories");
  const c = state.workCategories.find(x => x.id === id);
  if(c){ wiCategoryForm = {...c}; wiCategoryEditId = id; render(); window.scrollTo(0,0); }
}

async function delWICategory(id){
  if(!isAdmin()) return toast("Only Admin can delete categories");
  const c = state.workCategories.find(x => x.id === id);
  if(!c) return;
  const taskCount = state.workTasks.filter(t => t.category === c.name).length;
  let msg = `Delete category "${c.name}"?`;
  if(taskCount > 0) msg += `\n\n⚠️ This will also delete ${taskCount} task(s) inside it. This cannot be undone.`;
  if(!await uiConfirm(msg)) return;
  // Delete all tasks in this category first
  for(const t of state.workTasks.filter(t => t.category === c.name)){
    if(!(await fbDelete("workTasks", t.id))) return;      // v342: not deleted: the category stays with what is left in it
  }
  if(!(await fbDelete("workCategories", id))) return;
  if(wiActiveCategory === c.name) wiActiveCategory = "";
  toast(`Deleted category + ${taskCount} task(s)`);
}

function cancelWICategory(){ wiCategoryForm = null; wiCategoryEditId = null; render(); }

async function saveWITask(){
  if(!canAddWorkInstructions()) return toast("Only Admin and IT can add tasks");
  // IT cannot edit existing tasks, only add new ones
  if(wiTaskEditId && !canEditWorkInstructions()) return toast("Only Admin can edit existing tasks");
  const name = (wiTaskForm.name||"").trim();
  const desc = (wiTaskForm.description||"").trim();
  if(!name) return toast("Task name required");
  if(!desc) return toast("Task description / workflow required");
  if(!wiTaskForm.category) return toast("No category selected");
  // Validate link (if provided)
  const link = (wiTaskForm.fileLink||"").trim();
  if(link && !/^https?:\/\//i.test(link)){
    return toast("Document link must start with http:// or https://");
  }
  if(!(await fbSave("workTasks", editMerge("workTasks", {
    id: wiTaskEditId || undefined,
    name,
    category: wiTaskForm.category,
    fileLink: link,
    fileName: (wiTaskForm.fileName||"").trim(),
    description: desc,
    createdBy: ((state.workTasks||[]).find(t=>t.id===wiTaskEditId)||{}).createdBy || state.profile.uid,
  })))) return;
  wiTaskForm = null;
  wiTaskEditId = null; render();
  saveToast("Task saved ✓");
}

function editWITask(id){
  if(!isAdmin()) return toast("Only Admin can edit tasks");
  const t = state.workTasks.find(x => x.id === id);
  if(t){
    wiTaskForm = {...t};
    wiTaskEditId = id; editOpened("workTasks", t);
    wiActiveCategory = t.category;
    render();
    window.scrollTo(0,0);
  }
}

async function delWITask(id){
  if(!isAdmin()) return toast("Only Admin can delete tasks");
  if(!await uiConfirm("Delete this task? This cannot be undone.")) return;
  if(await fbDelete("workTasks", id)) toast("Task deleted");
}

async function removeWITaskFile(id){
  if(!isAdmin()) return toast("Only Admin can remove file links");
  const t = state.workTasks.find(x => x.id === id);
  if(!t) return;
  if(!await uiConfirm(`Remove the document link from task "${t.name}"?\n\nThe task itself will be kept, only the file link is removed.`)) return;
  if(await fbSave("workTasks", { ...t, id, fileLink:"", fileName:"" })) toast("File link removed");
}

function cancelWITask(){ wiTaskForm = null; wiTaskEditId = null; render(); }

Object.assign(window, {
  saveWICategory, editWICategory, delWICategory, cancelWICategory,
  saveWITask, editWITask, delWITask, cancelWITask, removeWITaskFile,
});
Object.defineProperty(window,'wiCategoryForm',{get:()=>wiCategoryForm,set:v=>wiCategoryForm=v,configurable:true});
Object.defineProperty(window,'wiTaskForm',{get:()=>wiTaskForm,set:v=>wiTaskForm=v,configurable:true});
Object.defineProperty(window,'wiActiveCategory',{get:()=>wiActiveCategory,set:v=>wiActiveCategory=v,configurable:true});

// ═══════════════════════════════════════════════════════════════════════
//  SHARE — QR Code (Admin only)
// ═══════════════════════════════════════════════════════════════════════

// ═══════════════════════════════════════════════════════════════════════
//  BACKUP & RESTORE — JSON export/import for data safety
// ═══════════════════════════════════════════════════════════════════════
// ═══ BACKUP ═══════════════════════════════════════════════════
// This used to list its collections by hand: 11 of the app's 38 were exported
// and only 7 were ever restored. The asset register, every client, every
// maintenance schedule, all incidents, the technical classifications and the
// whole commercial ledger were absent — so a "successful" restore still lost
// most of the business. Both routines now walk SYNC_COLLECTIONS, the same list
// the live listeners use, which means a collection added tomorrow is protected
// the day it is added rather than the day someone discovers it was not.
// v342: records no list on screen keeps whole. Material requests were in no
// backup at all; without the counters every report started again at 0001 after a
// restore; without the log the Handover Dossier lost its list of documents.
const BK_EXTRA = ["materialRequests", "reportCounters", "reportLog"];
function backupCollections(){
  return (window.SYNC_COLLECTIONS && window.SYNC_COLLECTIONS.length)
    ? window.SYNC_COLLECTIONS.concat(BK_EXTRA.filter(c => !window.SYNC_COLLECTIONS.includes(c)))
    : Object.keys(state).filter(k=>Array.isArray(state[k]));
}

// v341: where the app holds a collection's rows. Two carry another name in the
// app (settings, publicShares); they were looked up by collection name and
// every backup saved them empty.
function _bkRows(c){
  const m = (typeof SYNC_SUBS !== "undefined" ? SYNC_SUBS : []).find(x => x[0] === c);
  const v = state[m ? m[1] : c];
  return Array.isArray(v) ? v : [];
}
// v342: collections without an always-on listener (QHSE loads with its screen,
// a material request with Drawings) are read for the backup itself. A backup taken
// before those screens had loaded said 0 QHSE records and no one was told.
async function _bkRead(c, field, vals){
  const {db, collection, getDocs, query, where} = window.__fb;
  const ref = collection(db, c), out = [];
  (await getDocs(field ? query(ref, where(field, "in", vals)) : ref)).forEach(d => out.push({id:d.id, ...d.data()}));
  return out;
}
async function exportBackup(){
  // v325: the work logs' older records load in the background on a first
  // sign-in; a backup taken before they arrive would miss them.
  if(typeof winAllLoaded === "function" && !winAllLoaded()){ toast("\u26a0 Older records are still loading \u2014 try the backup again in a moment"); return false; }
  try{
    // v341: the full photos of the Daily Log are kept apart from the entries;
    // they go into the backup file too, unless a light one is asked for.
    let withPh = false, photos = [], miss = 0;
    const ph = typeof phBackupList === "function" ? phBackupList() : new Map();
    if(ph.size){
      const mb = [...ph.values()].reduce((a, x) => a + (x || 200), 0) * 1.34 / 1024;
      const v = await uiChoose("Backup", [
        {v:"all", label:`With the full photos \u2014 ${ph.size} photo${ph.size === 1 ? "" : "s"}, about ${mb < 10 ? mb.toFixed(1) : Math.round(mb)} MB`, primary:true},
        {v:"small", label:"Small photos only \u2014 a light file, quick to download"}], {title:"What should the backup hold?"});
      if(!v) return false;
      withPh = v === "all";
    }
    if(withPh){
      toast("Reading the photos\u2026");
      const r = await phBackupRows((n, t) => toast(`Reading the photos ${n} of ${t}\u2026`));
      photos = r.rows; miss = r.miss;
      if(miss && !await uiConfirm(`${miss} of ${ph.size} full photos could not be read${isOffline() ? " (no connection)" : ""}. Their small copies are in the backup.\n\nDownload the backup without them?`, {okText:"Download", danger:false, title:"Backup"})) return false;
    }
    const cols = backupCollections();
    const data = {}, counts = {}, live = new Set(SYNC_SUBS.map(x => x[0])), missed = [];
    let total = 0;
    for(const c of cols){
      let rows = _bkRows(c);
      // v370: the app opens before every list has arrived. A backup taken then, on a weak signal,
      // held 0 invoices and said "\u2713 Backup"; such a list is read from the server now.
      if(!live.has(c) || !(window._loadedCols && window._loadedCols.has(c)) || (window._syncDenied||{})[c]) try{ rows = await _bkRead(c); }catch(e){ console.warn("backup", c, e); missed.push(c); }
      data[c] = rows; counts[c] = rows.length; total += rows.length;
    }
    // The pages of the Technical Reference Guides, saved beside the reports
    if(withPh || !ph.size) try{ photos = photos.concat(await _bkRead("reportAssets", "type", ["page", "html"])); }catch(e){ missed.push("guide pages"); }
    if(missed.length && !await uiConfirm(`These could not be read: ${missed.join(", ")}.\n\nDownload the backup without them?`, {okText:"Download", danger:false, title:"Backup"})) return false;
    const head = {
      version: "2.1",
      exportedAt: new Date().toISOString(),
      exportedBy: (state.profile && state.profile.email) || "",
      projectId: "ejaftech-hr",
      appVersion: (typeof APP_BUILD!=="undefined") ? APP_BUILD : "",   // v330: APP_VER never existed, so backups carried no version
      collections: cols, counts, total, photoCount: photos.length,
    };
    // Written in pieces: one text of everything can pass what a phone can hold
    const part = [JSON.stringify(head, null, 1).replace(/\n\}$/, ""), ',\n "data": {'];
    cols.forEach((c, i) => part.push((i ? "," : "") + "\n  " + JSON.stringify(c) + ": " + JSON.stringify(data[c], null, 1)));
    part.push('\n },\n "photos": [');
    photos.forEach((p, i) => part.push((i ? "," : "") + "\n  " + JSON.stringify(p)));
    part.push("\n ]\n}\n");
    const blob = new Blob(part, {type:"application/json"});
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement("a");
    a.href = url;
    a.download = `girek-backup-${todayStr()}.json`;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(()=>URL.revokeObjectURL(url), 20000);
    // v341: either button counts as the backup the bell asks for
    if(isAdmin() && typeof _backupCfg === "function") await fbSave("settings", {id:"backup", intervalDays:_backupCfg().intervalDays, lastBackupAt:new Date().toISOString()});
    toast(`\u2713 Backup: ${total} record(s) across ${cols.length} collection(s)` + (photos.length ? ` and ${photos.length} full photo(s) and guide page(s)` : ""));
    return true;
  }catch(e){
    console.error(e);
    toast("Backup failed: " + e.message);
    return false;
  }
}

// v342: writes a record back under its own id (backup, Recycle Bin). Rules v72
// let a material request be CREATED only as "requested" by the person signed in,
// so one made by someone else is put back in two steps: created, then set.
async function putBack(col, id, data){
  const {db, doc, setDoc, getDoc} = window.__fb, ref = doc(db, col, id);
  if(typeof prjOnSave === "function") data = prjOnSave(col, id, data);   // v359: a project renamed since then
  if(typeof placeOnPutBack === "function") data = placeOnPutBack(col, id, data);   // v343: areas and sites renamed since then keep their present name
  if(col === "materialRequests" && !(await getDoc(ref)).exists())
    await setDoc(ref, {...data, status:"requested", byUid:(state.profile && state.profile.uid) || ""});
  return setDoc(ref, data);
}
window.putBack = putBack;
async function importBackup(file){
  if(!file) return;
  if(!isAdmin()) return toast("Only admin can restore backups");
  let backup;
  try{
    backup = JSON.parse(await file.text());
  }catch(e){ return toast("That file is not valid JSON"); }
  // v341: files made by Recycle Bin \u203a Backup now up to v340 carry their rows
  // under "collections", two of them under the app's own names
  if(backup && !backup.data && backup.collections && !Array.isArray(backup.collections)){
    const own = {}; SYNC_SUBS.forEach(x => { own[x[1]] = x[0]; });
    backup.data = {}; Object.keys(backup.collections).forEach(k => { backup.data[own[k] || k] = backup.collections[k]; });
  }
  if(!backup || !backup.data) return toast("Invalid backup file");
  if(isOffline()) return toast("Connect to the internet first \u2014 a restore writes to the server");
  const photos = (Array.isArray(backup.photos) ? backup.photos : []).filter(p => p && ((/^ph_[a-z0-9]+$/i.test(p.id || "") && /^data:image\//.test(p.data || ""))
    || (/^[\w-]+$/.test(p.id || "") && p.reportId && (p.type === "page" || p.type === "html"))));   // v342: guide pages too

  // Restore whatever the FILE holds, intersected with what the app knows about.
  // An old v1.1 file still restores its 11 collections; a v2.0 file restores all.
  const known = backupCollections();
  const cols  = Object.keys(backup.data).filter(c=>known.includes(c) && Array.isArray(backup.data[c]));
  const skipped = Object.keys(backup.data).filter(c=>!known.includes(c));
  const total = cols.reduce((s,c)=>s+backup.data[c].length,0);
  if(!total) return toast("That backup contains no records");

  const detail = cols.filter(c=>backup.data[c].length)
    .map(c=>`  ${c}: ${backup.data[c].length}`).join("\n");
  if(!await uiConfirm(
      `Restore the backup taken on ${String(backup.exportedAt||"").slice(0,10)}?\n\n` +
      `${total} record(s) across ${cols.length} collection(s)${photos.length ? ` and ${photos.length} full photo(s)` : ""}:\n${detail}\n\n` +
      `Records with the same id are OVERWRITTEN; anything not in the file is left alone.` +
      (skipped.length?`\n\nIgnored (unknown to this version): ${skipped.join(", ")}`:""),
      {danger:true, okText:"Restore", title:"Restore backup"})) return;

  const {db, doc, setDoc, getDoc} = window.__fb;
  let done=0, failed=0;
  for(const p of photos){   // the photos first, so an entry never points at one that is not there yet
    const {id, ...rest} = p;
    try{ await setDoc(doc(db, "reportAssets", id), rest); }catch(e){ failed++; }
  }
  // v342: ten at a time with a running count. One by one, with nothing on
  // screen, a year of records took minutes and looked as if nothing happened.
  const items = [];
  cols.forEach(col => backup.data[col].forEach(item => items.push([col, item])));
  const r = await runBulk("restore", items, async ([col, item]) => {
    const {id, ...rest} = item || {};
    if(!id) throw new Error("no id");
    // a report number is never given twice: a counter only goes up
    if(col === "reportCounters"){ const s = await getDoc(doc(db, col, id)); if(s.exists() && Number(s.data().count||0) >= Number(rest.count||0)) return; }
    // …and nobody is signed out because the file remembers an older phone
    if(col === "users"){ const u = (state.users||[]).find(x => x.id === id); if(u) ["activeSession","activeSessionLabel","activeSessionAt"].forEach(k => { if(u[k] !== undefined) rest[k] = u[k]; else delete rest[k]; }); }
    await putBack(col, id, rest);
  }, "Restoring");
  if(!r) return;
  done = r.done; failed += r.failed;
  if(failed) toast(`\u26a0 Restored ${done}, failed ${failed} \u2014 check the console`);
  else saveToast(`Restored ${done} record(s) across ${cols.length} collection(s) \u2713`);
}

window.exportBackup = exportBackup;
window.importBackup = importBackup;

// ═══════════════════════════════════════════════════════════════════════
//  PROFILE PAGE — My Account, Change Password
// ═══════════════════════════════════════════════════════════════════════
/* profile state hoisted to top (TDZ fix) */

// ═══════════════════════════════════════════════════════════════════════
//  CLIENTS MODULE — Client companies, linked users, project assignment
// ═══════════════════════════════════════════════════════════════════════
/* client state hoisted to top (TDZ fix) */


// ── System check-list editing (Technical Classifications → Check Lists) ──
window.addSysCheck=async function(tpl,order){
  const el=document.getElementById("newSysCheck");
  const name=(el&&el.value||"").trim();
  if(!name) return toast("⚠ Type the check item first");
  // v342: one own item replaces the whole standard list, so adding to an
  // untouched list copies the standards first; 16 checks became 1 before.
  if(!(state.systemChecks||[]).some(x=>x.template===tpl)){
    const defs=chkGroup(tpl).checks||[];
    for(let i=0;i<defs.length;i++) if(!(await fbSave("systemChecks",{template:tpl,name:defs[i],order:i}))) return;
    order=defs.length;
  }
  if(!(await fbSave("systemChecks",{template:tpl,name,order:order||0}))) return;
  if(el) el.value="";
  saveToast("✓ Check item added");
  render();
};
// Copy the standards defaults into editable records so they can be reworded
window.cloneSysDefaults=async function(tpl){
  const defs=chkGroup(tpl).checks||[];   // v347: the list on screen. UPS, BMS, PA, intercom, gates, nurse call and clocks were given the CCTV items
  if(!await uiConfirm(`Copy the ${defs.length} standard items for editing?\n\nYou can then reword or delete any of them.`)) return;
  for(let i=0;i<defs.length;i++) if(!(await fbSave("systemChecks",{template:tpl,name:defs[i],order:i}))) return;
  toast("✏️ Defaults copied — edit freely");
  render();
};
window.resetSysChecks=async function(tpl){
  const mine=(state.systemChecks||[]).filter(x=>x.template===tpl);
  if(!mine.length) return;
  if(!await uiConfirm(`Remove your ${mine.length} custom item(s) and go back to the standards defaults?`)) return;
  for(const r of mine) await fbDelete("systemChecks",r.id);
  toast("↺ Standards defaults restored");
  render();
};

// ── Document branding writes ─────────────────────────────────────────────
// Saved to settings/branding so it applies to every device and every user:
// two people exporting the same report must produce the same document.
// Pending edits, held until the person saves. A footer that syncs while it is
// being typed is a footer that other people see half-written.
window._brandDraft = window._brandDraft || null;
function brandDraft(){
  if(!window._brandDraft){
    const cur=(state.settingsDocs||[]).find(x=>x.id==="branding")||{};
    window._brandDraft={...brandCfg(), ...{}, id:"branding"};
    Object.keys(cur).forEach(k=>{ if(k!=="id") window._brandDraft[k]=cur[k]; });
  }
  return window._brandDraft;
}
function brandDirty(){
  if(!window._brandDraft) return false;
  const saved=brandCfg();
  return Object.keys(BRAND_DEFAULTS).some(k=>String(window._brandDraft[k])!==String(saved[k]));
}
Object.assign(window,{brandDraft, brandDirty});

window.brandSet = async function(key, value){
  if(!isAdmin()) return toast("Admin only");
  if(!Object.prototype.hasOwnProperty.call(BRAND_DEFAULTS, key)) return;
  const isBool = (typeof BRAND_DEFAULTS[key]==="boolean");
  const v = isBool ? !!value : String(value==null?"":value);
  const d=brandDraft();
  d[key]=v;

  if(isBool){
    // A switch changes WHICH fields exist, so the section genuinely has to be
    // rebuilt. There is no caret to lose on a checkbox.
    render();
  }else{
    // Typing must not rebuild anything. Repainting the page on every keystroke
    // discards the caret, scrolls back to the top and makes the screen jump.
    // Only the preview needs to move, and it can be written in place.
    brandRepaintPreview();
    const sc=document.querySelector("#content .brand-save");
    if(sc && sc.classList.contains("dirty")!==brandDirty()) sc.outerHTML=brandSaveCard();
  }
  // Nothing is written here. The person decides when the wording is finished
  // and presses Save; until then this is a draft on their screen only.
};
window.brandSave = async function(){
  if(!isAdmin()) return toast("Admin only");
  if(!window._brandDraft) return;
  const doc={id:"branding"};
  Object.keys(BRAND_DEFAULTS).forEach(k=>{ doc[k]=window._brandDraft[k]; });
  state.settingsDocs=[...(state.settingsDocs||[]).filter(x=>x.id!=="branding"), doc];
  window._brandDraft=null;
  render();
  try{ if(await fbSave("settings", doc)) saveToast("Document branding saved \u2713"); }
  catch(e){ toast("Could not save: "+(e&&e.message||e)); }
};
window.brandDiscard = function(){
  window._brandDraft=null;
  render();
  toast("Changes discarded");
};
// Update just the two lines of the preview, leaving the form untouched.
function brandRepaintPreview(){
  const b=brandCfg();
  const set=(id,html)=>{ const e=document.getElementById(id); if(e) e.innerHTML=html; };
  set("bpSub", (b.showSubtitle && String(b.subtitle||"").trim())
    ? escapeHtml(String(b.subtitle).trim()) : "");
  set("bpLeft", brandFooterLeft() || "<em>(empty)</em>");
  set("bpRight", ((b.showFooterRight && String(b.footerRight||"").trim())
    ? escapeHtml(String(b.footerRight).trim())+" \u00b7 " : "") + "INC-2026-0001");
  const bl=document.querySelector(".bl-txt");
  if(bl && typeof brandLink==="function"){
    const tmp=document.createElement("div"); tmp.innerHTML=brandLink();
    const src=tmp.querySelector(".bl-txt");
    if(src) bl.innerHTML=src.innerHTML;
  }
}
Object.assign(window,{brandRepaintPreview});
window.brandReset = async function(){
  if(!isAdmin()) return toast("Admin only");
  if(!await uiConfirm("Restore the default wording on every document?\n\nThe subtitle, both footer lines, the confidentiality setting and the sign-off all return to how they started.")) return;
  const doc={id:"branding", ...BRAND_DEFAULTS};
  state.settingsDocs=[...(state.settingsDocs||[]).filter(x=>x.id!=="branding"), doc];
  render();
  try{ if(await fbSave("settings", doc)) saveToast("Branding reset \u2713"); }
  catch(e){ toast("Could not save: "+(e&&e.message||e)); }
};

// ── Settings \u2192 Company & Reports (v284) ────────────────────────────
// Document Branding used to be the seventh pill inside Technical Classifications,
// where nobody looking for "the name on the report" would think to look. What
// every exported document says about the company now has its own tab.
// v347: on its own, because typing must bring up Save without redrawing the form:
// the card said "Saved" over wording that was not, with no button to save it.
function brandSaveCard(){
  return `<div class="card brand-save${brandDirty()?" dirty":""}">
    ${brandDirty()
      ? `<div style="font-size:12px;color:#8F6E22;line-height:1.7;margin-bottom:10px">
           \u270e You have unsaved changes. Nothing on any report changes until you save \u2014 and when you do, it changes for everyone.
         </div>
         <div style="display:flex;gap:8px;flex-wrap:wrap">
           <button class="btn btn-primary" onclick="brandSave()">Save changes</button>
           <button class="btn btn-secondary" onclick="brandDiscard()">Discard</button>
         </div>`
      : `<div style="font-size:12px;color:var(--muted);line-height:1.7">\u2713 Saved. Every report will use the wording shown above.</div>`}
  </div>`;
}
function brandViewHTML(){
  const b=brandDraft();
  const F=(k,label,ph,note)=>`<div class="field" style="grid-column:1/-1">
    <label>${escapeHtml(label)}</label>
    <input value="${escapeHtml(String(b[k]==null?"":b[k]))}" oninput="brandSet(${jsArg(k)},this.value)" placeholder="${escapeHtml(ph||"")}">
    ${note?`<div style="font-size:10px;color:var(--muted);margin-top:4px;line-height:1.6">${note}</div>`:""}
  </div>`;
  const SW=(k,label,note)=>`<div class="field" style="grid-column:1/-1">
    <label style="display:flex;align-items:center;gap:8px;cursor:pointer;font-weight:600">
      <input type="checkbox" ${b[k]?"checked":""} onchange="brandSet(${jsArg(k)},this.checked)">
      ${escapeHtml(label)}
    </label>
    ${note?`<div style="font-size:10px;color:var(--muted);margin-top:4px;line-height:1.6">${note}</div>`:""}
  </div>`;
  return `
  <div class="card" style="background:var(--tF5F8FC,#F5F8FC);border:1px dashed var(--line)">
    <div style="font-size:12px;color:var(--muted);line-height:1.7">
      These lines appear on <strong>every</strong> exported document \u2014 PDF and Word alike. A report you send to a client is your company's document, so nothing here is fixed: clear a field to remove that line entirely.
    </div>
  </div>

  <div class="card">
    <div class="sec-hdr">\u{1F4C4} Header</div>
    ${SW("showSubtitle","Show a subtitle under the report title","Turn this off for a header that carries only the report name and your logo.")}
    ${b.showSubtitle?F("subtitle","Subtitle","e.g. EJAF Technology \u00b7 Operations",
      "Printed in small type beneath the report title."):""}
  </div>

  <div class="card">
    <div class="sec-hdr">\u{1F4CB} Footer</div>
    ${F("footerLeft","Left footer","e.g. EJAF Technology","The first line at the bottom left of every page.")}
    ${SW("showFooterNote","Show a generation note","")}
    ${b.showFooterNote?F("footerNote","Generation note","e.g. Automatically generated",""):""}
    ${SW("showFooterRight","Show a line at the bottom right","The document reference number always prints here, with or without this text.")}
    ${b.showFooterRight?F("footerRight","Right footer","e.g. Powered by Siwar",""):""}
  </div>

  <div class="card">
    <div class="sec-hdr">\u{1F512} Confidentiality</div>
    ${SW("confidential","Mark documents confidential",
      "Off by default and deliberately so. A mark that appears on every routine maintenance sheet is ignored within a week \u2014 and then it carries no weight on the document where it genuinely matters. Switch it on when the content warrants it.")}
    ${b.confidential?F("confidentialText","Wording","Confidential",
      "e.g. \u201cConfidential\u201d, \u201cCommercial in Confidence\u201d, \u201c\u0633\u0631\u064a\u201d."):""}
  </div>

  <div class="card">
    <div class="sec-hdr">\u270D\uFE0F Sign-off on HR reports</div>
    ${SW("showSignoff","Print a sign-off at the end of HR reports",
      "HR, Employee, Location and custom-period reports. \u201cPrepared by\u201d is whoever exports the report \u2014 their Display Name and Job Title come from Settings \u2192 Users.")}
    ${b.showSignoff?F("approverName","Approved by \u2014 name","e.g. Waseem Shweiky","Clear it to print the \u201cPrepared by\u201d box alone."):""}
    ${b.showSignoff?F("approverTitle","Approved by \u2014 title","e.g. Manager","Printed under the name, before the company."):""}
  </div>

  <div class="card">
    <div class="sec-hdr">\u{1F441}\uFE0F Preview</div>
    <div style="border:1px solid var(--line);border-radius:var(--r-md);overflow:hidden">
      <div style="padding:10px 12px;border-bottom:1px solid var(--line);background:var(--surface-2)">
        <div style="font-size:13px;font-weight:700;color:var(--ink-brand)">INCIDENT REPORT</div>
        <div id="bpSub" style="font-size:10px;color:var(--muted);margin-top:2px">${(b.showSubtitle && String(b.subtitle||"").trim())?escapeHtml(String(b.subtitle).trim()):""}</div>
      </div>
      <div style="padding:18px 12px;text-align:center;font-size:11px;color:var(--muted)">\u2026 report body \u2026</div>
      <div style="display:flex;gap:10px;padding:9px 12px;border-top:1px solid var(--line);font-size:9.5px;color:var(--muted);flex-wrap:wrap">
        <div id="bpLeft" style="flex:1;min-width:140px;line-height:1.6">${brandFooterLeft()||"<em>(empty)</em>"}</div>
        <div id="bpRight" style="text-align:right">${(b.showFooterRight && String(b.footerRight||"").trim())?escapeHtml(String(b.footerRight).trim())+" \u00b7 ":""}INC-2026-0001</div>
      </div>
    </div>
    <button class="btn btn-sm btn-secondary" style="margin-top:10px" onclick="brandReset()">Reset to the defaults</button>
  </div>

  ${brandSaveCard()}`;
}
function renderCompanyReports(){
  if(!isAdmin()) return `<div class="card"><div class="empty">Admin only.</div></div>`;
  return `<div class="card" style="padding:12px 14px"><div class="card-title" style="margin:0">\u{1F3E2} Company &amp; Reports</div></div>` + brandViewHTML();
}
Object.assign(window,{renderCompanyReports, brandViewHTML});

// ── Settings \u2192 This Device : a tab in its own right, reachable by everyone ──
// The ordinary employee could never open Technical Classifications, so the
// device controls they DO need \u2014 update the app, choose a palette, dark mode,
// notifications \u2014 were out of reach. This surfaces exactly the same panel as a
// first-class Settings tab, with no admin-only content.
function renderThisDevice(){
  return thisDeviceBody();
}
Object.assign(window,{renderThisDevice});

// ── Colours (v346) ── ready sets first, then one's own main colour and accent
// (setLook / setMain / setAccent in 01-core.js). A colour picked by hand is
// never used raw: it is moved until text reads on it, and the card says so.
function lookSetsHTML(){
  if(typeof LOOK_SETS==="undefined" || typeof lookOf!=="function") return "";
  const cur = lookOf();
  return `<div class="look-row" role="radiogroup" aria-label="Colour set">${LOOK_SETS.map(s => {
    const on = s.id === cur, [a, b] = lookPair(s.main);
    return `<button type="button" class="look-t${on?" on":""}" role="radio" aria-checked="${on}" title="${escapeHtml(s.note)}" onclick="setLook('${s.id}')" style="--a:${a};--b:${b};--c:${s.acc}">
      <i aria-hidden="true"><u></u><u></u><u></u></i><b>${on?"\u2713 ":""}${escapeHtml(s.lb)}</b><span>${escapeHtml(s.note)}</span></button>`; }).join("")}</div>
    ${cur==="ejaf"?"":`<div class="look-own">${cur?"":`<span>Your own mix is on.</span>`}<button type="button" class="btn btn-sm btn-ghost" onclick="setLook('ejaf')">\u21A9 Back to EJAF Blue</button></div>`}`;
}
function _lookSwatches(list, cur, fn, own, inputLabel){
  const hit = list.some(a => a.hex === cur);
  return list.map(a => { const on = a.hex === cur;
    return `<button type="button" class="acc-sw${on?" on":""}" role="radio" aria-checked="${on}" title="${escapeHtml(a.lb)}" onclick="${fn}('${a.hex}')">
      <i style="background:${a.hex}" aria-hidden="true"></i><span>${on?"\u2713 ":""}${escapeHtml(a.lb)}${a.hex===own?" (default)":""}</span></button>`; }).join("")
    + `<label class="acc-sw${hit?"":" on"}" title="Pick any colour">
      <input type="color" value="${escapeHtml(cur.toLowerCase())}" aria-label="${inputLabel}" onchange="${fn}(this.value)">
      <span>${hit?"":"\u2713 "}Custom</span></label>`;
}
function mainPickerHTML(){
  if(typeof lookPref!=="function") return "";
  const cur = lookPref() || LOOK_NAVY, [m1, m2] = lookPair(cur), moved = m1 !== cur && m2 !== cur;
  return `<div class="look-sec">
      <div class="look-h">Main colour <span>the header, headings, buttons and table heads. The lines, greys and backgrounds follow it.</span></div>
      <div class="acc-row" role="radiogroup" aria-label="Main colour">${_lookSwatches(LOOK_SETS.map(s => ({lb:s.lb, hex:s.main})), cur, "setMain", LOOK_NAVY, "Custom main colour")}</div>
      ${moved ? `<div class="look-n">Your colour ${escapeHtml(cur)} is shown as ${escapeHtml(m1)} and ${escapeHtml(m2)}, dark enough for white text to read on it.</div>` : ""}
    </div>`;
}
function accentPickerHTML(){
  if(typeof ACCENTS==="undefined" || typeof accentPref!=="function") return "";
  const cur = accentPref() || ACCENT_DEFAULT, d = accentDerive(cur);
  const moved = !ACCENTS.some(a => a.hex === cur) && d.acc !== cur;
  return `<div class="look-sec">
      <div class="look-h">Accent colour <span>the active tab, the bottom bar, the + button and the focus rings</span></div>
      <div class="acc-row" role="radiogroup" aria-label="Accent colour">${_lookSwatches(ACCENTS, cur, "setAccent", ACCENT_DEFAULT, "Custom accent colour")}</div>
      <div class="acc-prev" aria-hidden="true">
        <span class="acc-prev-bar"><b>Active tab</b><i>Other tab</i></span>
        <span class="btn btn-sm btn-primary" style="pointer-events:none">Save</span>
        <span class="acc-prev-fab">+</span>
      </div>
      ${moved ? `<div class="look-n">Your colour ${escapeHtml(cur)} is shown as ${escapeHtml(d.acc)} so it stays readable on the main colour.</div>` : ""}
    </div>`;
}
Object.assign(window, {accentPickerHTML, mainPickerHTML, lookSetsHTML});

// ── This Device body (v189), shown by the Settings → This Device tab ──
// Appearance, notifications and offline readiness: properties of the phone
// in your hand, not of the account, so changing them affects nobody else.
function thisDeviceBody(){
    const _sn = (typeof sysNotifEnabled==="function") && sysNotifEnabled();      // v378: the switch of this device, not only the permission of the browser
    return `
    <div class="card">
      <div class="sec-hdr">\u{1F504} App version</div>
      <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">
        <span style="font-size:13px;font-weight:700;color:var(--ink-brand)">${typeof runningVersion==="function"?escapeHtml(runningVersion()):"\u2014"}</span>
        <button class="btn btn-sm btn-secondary" style="margin-left:auto" onclick="girekCheckUpdates()">Check for updates</button>
        <button class="btn btn-sm btn-primary" onclick="forceUpdate()">Update now</button>
      </div>
      <div id="updInfo" style="font-size:11.5px;color:var(--muted);line-height:1.65;margin-top:8px">${typeof girekUpdInfoHTML==="function"?girekUpdInfoHTML():""}</div>
      ${window._girekUpdReady ? `<div style="margin-top:8px;padding:8px 10px;border-radius:10px;background:#FFF8E1;border:1px solid #C9A84C;font-size:12px;font-weight:700;color:#5D4300">\u{1F680} A new version is ready${window._girekUpdReady!=="new"?" ("+escapeHtml(window._girekUpdReady)+")":""} \u2014 tap Update now.</div>` : ""}
      <div style="font-size:10px;color:var(--muted);margin-top:8px;line-height:1.7">
        <b>Check for updates</b> reads the version published on the server and shows the update bar when it is newer (v337). An update downloads only the files that changed (v341). <b>Update now</b>: use this whenever the update banner does not appear. It clears the cached program files and downloads all of them again, so it works even when the automatic check has failed. Your records are stored separately and are never touched.
      </div>
    </div>

    <div class="card" style="background:var(--tF5F8FC,#F5F8FC);border:1px dashed var(--line)">
      <div style="font-size:12px;color:var(--muted);line-height:1.7">
        Everything on this tab applies to <strong>this device only</strong>. It is stored on the phone or computer you are using, not on your account, so changing it here affects nobody else and does not follow you to another device.
      </div>
    </div>
  ${typeof homeSettingsHTML==="function" ? homeSettingsHTML() : ""}
  <div class="card">
    <div class="sec-hdr">\u{1F3A8} Appearance</div>
    <div class="look-sec first">
      <div class="look-h">Colour set <span>one tap changes the main colour, the accent, the lines and the background together</span></div>
      ${lookSetsHTML()}
    </div>
    ${mainPickerHTML()}
    ${accentPickerHTML()}
    <div class="look-sec">
    <div class="look-h">Surface <span>the page and the cards behind it all. Glare depends on where you are standing.</span></div>
    <div style="display:flex;gap:8px;flex-wrap:wrap">
      ${PALETTES.map(p=>{const on=currentPalette()===p.id;
        return `<button type="button" class="pal-tile${on?" on":""}" onclick="setPalette('${p.id}')" title="${escapeHtml(p.note)}" aria-pressed="${on}" style="--sw:${p.sw}">
          <i><u class="n"></u><u class="a"></u><u class="w"></u></i>
          <b>${on?"\u2713 ":""}${escapeHtml(p.lb)}</b><span>${escapeHtml(p.note)}</span>
        </button>`;}).join("")}
    </div>
    </div>
    <div class="look-sec" style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
      <span class="look-h" style="margin:0">Light or dark</span>
      ${(()=>{ const tp=(typeof themePref==="function")?themePref():"auto";
        const B=(id,ic,lb)=>`<button type="button" class="btn btn-sm ${tp===id?"btn-primary":"btn-ghost"}" aria-pressed="${tp===id}" onclick="setThemePref('${id}');render()">${tp===id?"\u2713 ":""}${ic} ${lb}</button>`;
        return `<span role="group" aria-label="Light or dark" style="display:inline-flex;gap:6px;flex-wrap:wrap">${B("light","\u2600\uFE0F","Light")}${B("dark","\u{1F319}","Dark")}${B("auto","\u{1F4F1}","Auto")}${B("sun","\u{1F305}","Sun")}</span>`; })()}
      <span style="font-size:10px;color:var(--muted)">Auto follows your phone's setting. <b>Sun</b> follows the sun: Outdoor by day, warm around sunset, Dark at night. Dark overrides the palette while it is on.</span>
      ${typeof themePref==="function"&&themePref()==="sun"&&typeof sunThemeNote==="function"?`<span style="flex-basis:100%;font-size:11.5px;line-height:1.6;padding:8px 10px;border-radius:10px;background:var(--surface-2,rgba(0,0,0,.04));color:var(--text)">\u{1F305} ${escapeHtml(sunThemeNote())}</span>`:""}
    </div>
    <div class="look-n" style="margin-top:12px">Kept on this device only. Reports, PDFs and printed documents keep the EJAF colours. Colours that carry a meaning stay as they are: status, warnings, hours and overtime, projects and the systems in Drawings.</div>
  </div>
  <div class="card">
    <div class="sec-hdr">\u2600\uFE0F Outdoor mode and text size</div>
    <p style="font-size:11px;color:var(--muted);line-height:1.7;margin-bottom:10px">
      For reading the phone in direct sun: a white page, black text, darker greys and firm edges. It works with Light (Dark keeps its own look). Text size enlarges every screen under the header; a screen with a signature or photo marking stays at normal size so your finger lands where it draws. Both are kept on this device only.
    </p>
    ${(()=>{ if(typeof sunLook==="function"&&sunLook()) return `<span style="font-size:11.5px;color:var(--muted)">Outdoor is following the sun (Light or dark is on Sun above).</span>`;
      const on=(typeof sunMode==="function")&&sunMode();
      const B=(v,lb)=>`<button type="button" class="btn btn-sm ${on===v?"btn-primary":"btn-ghost"}" aria-pressed="${on===v}" onclick="setSunMode(${v})">${on===v?"\u2713 ":""}${lb}</button>`;
      return `<span role="group" aria-label="Outdoor mode" style="display:inline-flex;gap:6px;flex-wrap:wrap">${B(false,"Normal")}${B(true,"\u2600\uFE0F Outdoor")}</span>`; })()}
    <div style="display:flex;align-items:center;gap:8px;margin-top:12px;padding-top:10px;border-top:1px solid var(--line);flex-wrap:wrap">
      <span style="font-size:11px;color:var(--muted)">Text size</span>
      ${(()=>{ const cur=(typeof textSize==="function")?textSize():"n";
        return `<span role="group" aria-label="Text size" style="display:inline-flex;gap:6px;flex-wrap:wrap">${(window.TEXT_SIZES||[]).map(t=>`<button type="button" class="btn btn-sm ${cur===t.id?"btn-primary":"btn-ghost"}" aria-pressed="${cur===t.id}" onclick="setTextSize('${t.id}')" style="font-size:${Math.round(12*t.z)}px">${cur===t.id?"\u2713 ":""}A ${t.lb}</button>`).join("")}</span>`; })()}
    </div>
  </div>
  ${typeof plSet==="function" && getUserRole()!=="client" ? `<div class="card">
    <div class="sec-hdr">\u{1F4CD} Open on the site you are at</div>
    <p style="font-size:11px;color:var(--muted);line-height:1.7;margin-bottom:10px">
      When this phone is inside a registered site, the Dashboard opens with that site: its open jobs, maintenance, drawings and devices, and an entry form that already knows the place. ${typeof _dlFences==="function"&&!_dlFences().length?`<b>No site has a position yet</b> \u2014 add them in Projects, Sites. `:""}Your position is compared on this phone and is not stored or sent.
    </p>
    ${(()=>{ const on=!plOff();
      const B=(v,lb)=>`<button type="button" class="btn btn-sm ${on===v?"btn-primary":"btn-ghost"}" aria-pressed="${on===v}" onclick="plSet(${v})">${on===v?"\u2713 ":""}${lb}</button>`;
      return `<span role="group" aria-label="Open on the site you are at" style="display:inline-flex;gap:6px;flex-wrap:wrap">${B(true,"On")}${B(false,"Off")}</span>`; })()}
  </div>` : ""}
  ${(typeof winSyncFor==="function" && (window.WIN_COLS||[]).some(c=>winSyncFor(c)))?(()=>{
    const last=Math.min(...window.WIN_COLS.map(c=>winLastFull(c)||0));
    const when=last?new Date(last).toLocaleString():"not yet";
    return `<div class="card">
    <div class="sec-hdr">\u{1F5C2}\uFE0F Older work records</div>
    <p style="font-size:11px;color:var(--muted);line-height:1.7;margin-bottom:10px">
      Daily Log, Overtime and Travel entries of the last ${window.WIN_DAYS} days stay live. Older entries are kept on this phone and read again from the server once a day, so opening the app does not download the whole history each time. Nothing is hidden: reports and backups include every record. A change another person makes to an entry older than ${window.WIN_DAYS} days shows here within a day, or at once with the button.
    </p>
    <div style="font-size:11px;color:var(--muted);margin-bottom:8px">Last full read on this phone: <strong>${escapeHtml(when)}</strong></div>
    <button type="button" class="btn btn-sm btn-ghost" onclick="winReloadAll()">\u21BB Reload older records now</button>
  </div>`; })():""}
  <div class="card">
    <div class="sec-hdr">\u{1F4CC} Save buttons on forms</div>
    <p style="font-size:11px;color:var(--muted);line-height:1.7;margin-bottom:10px">
      On a phone, the Add / Save &amp; next person buttons of Daily Log, Overtime and Travel can stay pinned at the bottom of the screen, or sit at the end of the form. When pinned, they slide out of sight while you scroll down the form and come back when you scroll up or reach its end, and they step into the page while the keyboard is up, so they never cover what you are typing. The \u{1F4CC} chip in the form\u2019s title does the same as this switch.
    </p>
    ${(()=>{ const on=(typeof savebarPinned==="function")?savebarPinned():true;
      const B=(v,lb)=>`<button type="button" class="btn btn-sm ${on===v?"btn-primary":"btn-ghost"}" aria-pressed="${on===v}" onclick="setSavebarPinned(${v})">${on===v?"\u2713 ":""}${lb}</button>`;
      return `<span role="group" aria-label="Save buttons on forms" style="display:inline-flex;gap:6px;flex-wrap:wrap">${B(true,"\u{1F4CC} Pinned at the bottom")}${B(false,"At the end of the form")}</span>`; })()}
  </div>
  ${isAdmin()?(()=>{ const src=(window.__fb&&window.__fb.sdkSource)||"unknown";
    const ok = src==="bundled" || src==="mirror";
    return `<div class="card" style="border-left:4px solid ${ok?'var(--ok)':'var(--warn)'}">
      <div class="sec-hdr" style="display:flex;align-items:center;gap:8px"><span style="background:var(--acc,#C9A84C);color:var(--acc-on,#1B3A6B);font-size:var(--f-sm);padding:2px 8px;border-radius:var(--r-md);font-weight:700">📡</span> Offline readiness</div>
      <p style="font-size:var(--f-md);color:var(--muted);margin:8px 0 0;line-height:1.65">Engine loaded via <strong style="color:${ok?'var(--ok)':'var(--warn)'}">${escapeHtml(src)}</strong>.<br>${
        src==="bundled" ? "✅ Guaranteed — the engine ships with the app, so it starts with no signal at all."
        : src==="mirror" ? "✅ Cached on this device — offline launch should work."
        : "⚠️ Loaded straight from the internet, so a cold start with no signal will fail. Put the three Firebase SDK files in a <strong>sdk/</strong> folder beside index.html to fix this permanently."}</p>
    </div>`; })():""}
  <div class="card" style="border-left:4px solid ${_sn?'#2E7D32':'#C9A84C'}">
    <div class="sec-hdr" style="display:flex;align-items:center;gap:8px"><span style="background:var(--acc,#C9A84C);color:var(--acc-on,#1B3A6B);font-size:11px;padding:2px 8px;border-radius:12px;font-weight:700">05</span> 🔔 Device Notifications ${_sn?'<span style="font-size:10px;background:#E8F5E9;color:#2E7D32;padding:2px 8px;border-radius:8px;font-weight:700">ON</span>':''}</div>
    <p style="font-size:12px;color:var(--muted);margin:8px 0 12px">Task assignments & alerts appear in your phone's notification tray with sound — while the app is open or in the background.</p>
    ${_sn?`<button class="btn btn-secondary" onclick="disableSysNotifs()">Turn off</button>`
         :`<button class="btn btn-primary" style="background:var(--acc,#C9A84C);color:var(--acc-on,#1B3A6B);font-weight:700;border:none" onclick="enableSysNotifs()">🔔 Enable</button>`}
  </div>
  ${(()=>{ // v339: push — reaches the phone when the app is closed (09-tasks-requests.js)
    const sup = typeof pushSupported==="function" && pushSupported(), on = sup && pushOn(), key = typeof pushVapid==="function" ? pushVapid() : "";
    return `<div class="card" style="border-left:4px solid ${on?'var(--ok)':'var(--brand-acc,#C9A84C)'}">
    <div class="sec-hdr" style="display:flex;align-items:center;gap:8px"><span style="background:var(--acc,#C9A84C);color:var(--acc-on,#1B3A6B);font-size:11px;padding:2px 8px;border-radius:12px;font-weight:700">06</span> 📲 Notifications when the app is closed ${on?'<span style="font-size:10px;background:var(--ok-bg);color:var(--ok);padding:2px 8px;border-radius:8px;font-weight:700">ON</span>':''}</div>
    <p style="font-size:12px;color:var(--muted);margin:8px 0 12px;line-height:1.6">Push notifications reach this phone even when Girêk is closed: a task assigned to you, a task confirmed or done, a new client request, an approved or returned work entry, an expense claim approved or settled. ${key?"":"They need a one-time setup by the admin (the web push key below, Firestore rules v71 and the push function: see the Arabic push guide in the package)."}</p>
    ${!sup ? `<div style="font-size:12px;color:var(--warn)">This browser cannot receive push notifications. On Android use the Girêk app or Chrome.</div>`
      : on ? `<button class="btn btn-secondary" onclick="pushDisable()">Turn off on this phone</button>`
      : `<button class="btn btn-primary" ${key?"":"disabled"} onclick="pushEnable()">📲 Turn on for this phone</button>`}
    ${isAdmin()?`<div class="field" style="margin-top:14px"><label>Web push key (VAPID public key) — admin</label>
      <input id="pushVapidIn" value="${escapeHtml(key)}" placeholder="From Firebase console › Project settings › Cloud Messaging › Web Push certificates" autocomplete="off" spellcheck="false" style="font-family:monospace;font-size:11px">
      <div style="display:flex;gap:6px;margin-top:6px;flex-wrap:wrap"><button class="btn btn-sm btn-primary" onclick="pushSaveKey()">Save key</button></div>
      <div style="font-size:10.5px;color:var(--muted);margin-top:6px;line-height:1.6">The key is public (it is not a password). It is saved for the whole company. Push also needs Firestore rules v71 and the Cloud Function from girek-push-kit.zip, deployed once (Blaze plan).</div></div>`:""}
  </div>`; })()}`;
}
Object.assign(window,{thisDeviceBody});
// v324: one save at a time (see oneSaveWrap in 01-core.js)
oneSaveWrap(["saveWITask"]);
oneSaveWrap(["saveWICategory"]);
oneSaveWrap(["brandSave"]);
oneSaveWrap(["addSysCheck"]);
