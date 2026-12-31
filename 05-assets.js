// v342: the rows of the first sheet. A CSV is read as text: the reader took its
// Arabic for another alphabet and turned 05/02/2028 into 2 May.
async function _sheetRows(file){
  const csv = /\.csv$/i.test(file.name||"");
  const wb = csv ? XLSX.read((await file.text()).replace(/^\uFEFF/, ""), {type:"string", raw:true})
                 : XLSX.read(await file.arrayBuffer(), {type:"array"});
  const rows = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], {header:1, defval:""});
  // v370: the headings may stand under a title, as in the app's own Asset Report:
  // exported, edited and imported again, its title was read as the headings.
  const h = rows.slice(0,10).findIndex(r => r.some(c => /^(project( name)?|(ال)?مشروع|اسم المشروع)$/i.test(String(c||"").trim())));
  return h > 0 ? rows.slice(h) : rows;
}
async function parseImportFile(file, deptName){
  if(!await needLib("XLSX","the spreadsheet reader")) return;
  toast("Reading file...");
  try{
    const rows = await _sheetRows(file);
    if(rows.length < 2) return toast("File looks empty");

    // Detect columns from the header row (flexible naming, English + Arabic)
    const header = rows[0].map(h=>String(h||"").trim());
    const headerLow = header.map(h=>h.toLowerCase());
    // v347: a heading that is the name comes first, and "Site Status" or "Project
    // Code" is never the site or the project: a file made for Assets gave every
    // project one site called "Active".
    const findCol = (...names)=>{
      for(const n of names){ const i = headerLow.findIndex(h=>h===n || h===n+" name"); if(i>=0) return i; }
      const other = names[0]==="status" ? /(device|asset).*status/ : /status|code|حالة/;
      for(const n of names){ const i = headerLow.findIndex(h=>h.includes(n) && !other.test(h)); if(i>=0) return i; }
      return -1;
    };
    const ci = {
      project: findCol("project","مشروع","proj"),
      area:    findCol("area","منطقة","zone","region"),
      site:    findCol("site","موقع","location","loc"),
      status:  findCol("status","حالة","state","active"),
    };

    // If the Project column wasn't auto-detected, ask the user to map columns.
    if(ci.project < 0){
      showColumnMapper(rows, header, deptName);
      return;
    }

    const map = buildImportMap(rows, ci);
    await finishImport(map, deptName);   // now async — keep it inside this try/catch
  }catch(err){
    console.error(err);
    toast("Import failed: "+(err.message||"bad file"));
  }
}

// Parse a status cell into a boolean (active). Accepts yes/no, active/inactive, true/false, 1/0.
function parseStatusActive(val){
  const s = String(val||"").trim().toLowerCase();
  if(["inactive","no","false","0","off","disabled","معطل","غير نشط","لا"].includes(s)) return false;
  return true; // default active
}

// Build the structured map from rows + column indices
// Shape: { project: { areas: { areaName: { active, sites: { siteName: active } } } } }
function buildImportMap(rows, ci){
  const map = {};
  for(let r=1; r<rows.length; r++){
    const row = rows[r];
    const pName = String(row[ci.project]||"").trim();
    if(!pName) continue;
    const aName = ci.area>=0 ? String(row[ci.area]||"").trim() : "";
    const sName = ci.site>=0 ? String(row[ci.site]||"").trim() : "";
    // v347: no Status column, or an empty cell, says nothing: a stored place keeps
    // its status. It was read as "Active" and switched every inactive site on again.
    const said = ci.status>=0 && String(row[ci.status]==null?"":row[ci.status]).trim()!=="";
    const active = said ? parseStatusActive(row[ci.status]) : null;
    if(!map[pName]) map[pName] = {};
    if(!aName && !sName) continue;                 // v342: a row with only a project adds no empty "General" area
    const areaKey = aName || "General";
    if(!map[pName][areaKey]) map[pName][areaKey] = {active:true, sites:{}};
    if(sName){
      if(said || !(sName in map[pName][areaKey].sites)) map[pName][areaKey].sites[sName] = active;
    } else if(said){
      // row defines just an area (its status applies to the area)
      map[pName][areaKey].active = active; map[pName][areaKey].said = true;   // v370: "Active" is said, not only assumed
    }
  }
  return map;
}

// Confirm summary then merge
async function finishImport(map, deptName){
  const projNames = Object.keys(map);
  if(projNames.length===0) return toast("No valid rows found");
  let totalAreas=0, totalSites=0;
  projNames.forEach(p=>{ const areas=Object.keys(map[p]); totalAreas+=areas.length; areas.forEach(a=>totalSites+=Object.keys(map[p][a].sites).length); });
  if(!await uiConfirm(`Import into "${deptName}"?\n\n• ${projNames.length} project(s)\n• ${totalAreas} area(s)\n• ${totalSites} site(s)\n\nThis ADDS to existing data (merge).`)) return;
  mergeImport(map, deptName);
}

// ── Smart fallback: let the user map which column is which ──
let _importRows = null, _importDept = "";
function showColumnMapper(rows, header, deptName){
  _importRows = rows; _importDept = deptName;
  const opts = (selId)=> header.map((h,i)=>`<option value="${i}">${escapeHtml(h||('Column '+(i+1)))}</option>`).join("");
  const existing = document.getElementById('colMapOverlay');
  if(existing) existing.remove();
  const wrap = document.createElement('div');
  wrap.id = 'colMapOverlay';
  wrap.innerHTML = `
  <div onclick="if(event.target===this)document.getElementById('colMapOverlay').remove()" style="position:fixed;inset:0;background:rgba(0,0,0,0.5);z-index:9999;display:flex;align-items:flex-start;justify-content:center;padding:20px;overflow-y:auto">
    <div style="background:var(--card);border-radius:16px;max-width:480px;width:100%;box-shadow:0 24px 64px rgba(0,0,0,0.4);margin-top:30px">
      <div style="background:#00897B;color:white;padding:16px 20px;border-radius:16px 16px 0 0;display:flex;align-items:center;justify-content:space-between">
        <div style="font-size:16px;font-weight:700">🔗 Match Your Columns</div>
        <button onclick="document.getElementById('colMapOverlay').remove()" style="background:rgba(255,255,255,0.2);border:none;color:white;width:32px;height:32px;border-radius:50%;cursor:pointer;font-size:18px;font-weight:700">×</button>
      </div>
      <div style="padding:20px">
        <p style="font-size:12px;color:#555;margin-bottom:16px;line-height:1.6">We could not detect the columns automatically. Tell us which column is which (importing into <strong>${escapeHtml(deptName)}</strong>):</p>
        <div class="field"><label>📁 Project column <span style="color:#c62828">*</span></label>
          <select id="mapProject" style="width:100%;padding:9px;border:1px solid var(--line);border-radius:8px">${opts()}</select></div>
        <div class="field"><label>🗺️ Area column (optional)</label>
          <select id="mapArea" style="width:100%;padding:9px;border:1px solid var(--line);border-radius:8px"><option value="-1">— None —</option>${opts()}</select></div>
        <div class="field"><label>📍 Site column (optional)</label>
          <select id="mapSite" style="width:100%;padding:9px;border:1px solid var(--line);border-radius:8px"><option value="-1">— None —</option>${opts()}</select></div>
        <div class="field"><label>🔘 Status column (optional)</label>
          <select id="mapStatus" style="width:100%;padding:9px;border:1px solid var(--line);border-radius:8px"><option value="-1">— None —</option>${opts()}</select></div>
        <button class="btn btn-primary" style="width:100%;margin-top:10px" onclick="applyColumnMapping()">Import with these columns</button>
      </div>
    </div>
  </div>`;
  document.body.appendChild(wrap);
}

window.applyColumnMapping = async function(){
  const ci = {
    project: parseInt(document.getElementById('mapProject').value),
    area:    parseInt(document.getElementById('mapArea').value),
    site:    parseInt(document.getElementById('mapSite').value),
    status:  parseInt(document.getElementById('mapStatus').value),
  };
  const ov = document.getElementById('colMapOverlay'); if(ov) ov.remove();
  if(!_importRows) return toast("No file loaded");
  const map = buildImportMap(_importRows, ci);
  await finishImport(map, _importDept);
};

async function mergeImport(map, deptName){
  toast("Importing...");
  let created=0, updated=0, failed=0, lastProjId=null;

  for(const pName of Object.keys(map)){
    // Find existing project by name (case-insensitive)
    const existing = prjFind(pName);   // v359: a file with a former name finds the renamed project
    const incomingAreas = map[pName];  // { areaName: {active, sites:{siteName:active}} }

    // Start from existing areas (merge, never overwrite)
    let areas = existing ? getProjectAreas(existing).map(a=>({...a, sites:[...(a.sites||[])]})) : [];

    for(const aName of Object.keys(incomingAreas)){
      const incoming = incomingAreas[aName];
      let area = placeFind(areas, aName);   // v343: a file with a former name finds the renamed area
      if(!area){ area = {name:aName, active:incoming.active!==false, sites:[]}; areas.push(area); }
      else if(incoming.active===false || incoming.said){ area.active = incoming.active!==false; }  // status update from file; v370: also back to Active
      // Merge sites
      for(const sName of Object.keys(incoming.sites)){
        const sActive = incoming.sites[sName];
        let site = placeFind(area.sites, sName);
        if(!site){ area.sites.push({name:sName, active:sActive!==false}); }
        else if(sActive!==null){ site.active = sActive; }  // status update
      }
    }

    // v342: only the areas change. The whole project used to be written again
    // with four fields, which wiped its codes, status, contract, SLA and cost.
    if(existing){
      if(!(await projSaveMerged(existing, {dept: existing.dept||deptName, areas}))){ failed++; continue; }
      lastProjId = existing.id;
      updated++;
    } else {
      const id = Date.now().toString(36)+Math.random().toString(36).slice(2,6);
      if(!(await fbSave("projects", {id, name: pName, dept: deptName, estimatedHours: 0, areas}))){ failed++; continue; }
      lastProjId = id;
      created++;
    }
  }
  if(failed) toast(`⚠ Import finished: ${created} new, ${updated} updated, ${failed} failed, try again`);
  else saveToast(`✓ Import done: ${created} new, ${updated} updated`);

  // Auto-open the Areas/Sites editor for review (if a single project was imported)
  if(lastProjId && Object.keys(map).length===1){
    setTimeout(()=>{ openSitesModal(lastProjId); }, 600);
  }
}


// ═══════════════════════════════════════════════════════════════════════
//  AREAS & SITES MODULE  (replaces old Sites/Equipment)
//  Hierarchy: Project → Area → Site. Each Area and Site has active (Yes/No).
//  Data shape on a project doc:
//    areas: [ { name:"Erbil Area", active:true,
//               sites:[ { name:"Tower-A", active:true }, ... ] }, ... ]
// ═══════════════════════════════════════════════════════════════════════
let sitesModalProjId = null;   // which project is open in the modal
let newAreaName = "";          // input buffer for adding an area
let newSiteInputs = {};        // per-area site input buffers {areaIdx: "text"}
let newCodeName = "";          // input buffer for adding a project code

window.openSitesModal = function(projId){
  sitesModalProjId = projId;
  newAreaName = "";
  newSiteInputs = {};
  showSitesModal();
};
window.closeSitesModal = function(){
  sitesModalProjId = null;
  const ov = document.getElementById('sitesOverlay');
  if(ov) ov.remove();
};

// Build and (re)inject the modal overlay into the DOM
function showSitesModal(){
  const existing = document.getElementById('sitesOverlay');
  const at = existing && existing.querySelector('#sitesBody') ? existing.querySelector('#sitesBody').scrollTop : 0;   // v343: a change in a long list stays in view
  const html = sitesModalProjId ? renderSitesModal() : "";
  if(!html){ if(existing) existing.remove(); return; }
  const wrap = existing || document.createElement('div');   // v343: filled again in place, so it never covers a question that is open
  wrap.id = 'sitesOverlay';
  wrap.innerHTML = html;
  if(!existing) document.body.appendChild(wrap);
  if(at){ const b = document.getElementById('sitesBody'); if(b) b.scrollTop = at; }
}

// Migrate a project's old structure (sites[] with equipment) to new areas[] if needed
function getProjectAreas(proj){
  if(Array.isArray(proj.areas)) return proj.areas;
  // Backward-compat: if old sites[] exists, wrap them under a default area
  if(Array.isArray(proj.sites) && proj.sites.length){
    return [{ name:"General", active:true, sites: proj.sites.map(s=>({name:s.name, active:true})) }];
  }
  return [];
}

function renderSitesModal(){
  if(!sitesModalProjId) return "";
  const proj = state.projects.find(p=>p.id===sitesModalProjId);
  if(!proj) { sitesModalProjId=null; return ""; }
  const areas = getProjectAreas(proj);
  placeListShown(proj);   // v343: what the buttons below stand for

  const statusPill = (active, onToggle)=>`
    <button onclick="${onToggle}" style="background:${active?'#E0F2F1':'#FFEBEE'};border:1px solid ${active?'#26A69A':'#EF9A9A'};color:${active?'#00897B':'#C62828'};padding:3px 10px;border-radius:12px;font-size:11px;font-weight:700;cursor:pointer;white-space:nowrap">
      ${active?'● Active':'○ Inactive'}
    </button>`;

  return `<div onclick="if(event.target===this)closeSitesModal()" style="position:fixed;inset:0;background:rgba(0,0,0,0.5);z-index:9999;display:flex;align-items:flex-start;justify-content:center;padding:20px;overflow-y:auto">
    <div style="background:var(--card);border-radius:16px;max-width:580px;width:100%;box-shadow:0 24px 64px rgba(0,0,0,0.4);margin-top:20px">
      <div style="background:var(--t03308B,#03308B);color:white;padding:16px 20px;border-radius:16px 16px 0 0;display:flex;align-items:center;justify-content:space-between">
        <div>
          <div style="font-size:16px;font-weight:700">🗺️ Areas & Sites</div>
          <div style="font-size:12px;opacity:0.85">${escapeHtml(proj.name)}</div>
        </div>
        <span style="display:flex;gap:6px;align-items:center"><button onclick="closeSitesModal();sitesMapOpen(${jsArg(proj.name)})" title="This project's sites on a map" style="background:rgba(255,255,255,0.2);border:none;color:white;height:32px;padding:0 10px;border-radius:16px;cursor:pointer;font-size:12px;font-weight:700">\u{1F5FA} Map</button>
        <button onclick="closeSitesModal()" style="background:rgba(255,255,255,0.2);border:none;color:white;width:32px;height:32px;border-radius:50%;cursor:pointer;font-size:18px;font-weight:700">×</button></span>
      </div>
      <div id="sitesBody" style="padding:20px;max-height:70vh;overflow-y:auto">
        ${placeLeftBar(proj)}
        <!-- Project Codes -->
        <div style="background:#FFF8E1;border:1px solid #FFE082;border-radius:12px;padding:12px;margin-bottom:16px">
          <div style="font-weight:700;color:#F57F17;font-size:13px;margin-bottom:8px">🔖 Project Codes</div>
          <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px">
            ${(proj.codes||[]).length===0?`<span style="font-size:12px;color:#999">No codes yet</span>`:(proj.codes||[]).map((c,ci)=>`
              <span style="display:inline-flex;align-items:center;gap:5px;background:var(--card);border:1px solid #FFE082;color:#F57F17;padding:4px 8px 4px 12px;border-radius:12px;font-size:12px;font-weight:700">
                ${escapeHtml(c)}
                <button onclick="delProjectCode(${ci})" style="background:#FFF3E0;border:none;color:#E65100;width:18px;height:18px;border-radius:50%;cursor:pointer;font-weight:700;font-size:11px">×</button>
              </span>`).join("")}
          </div>
          <div style="display:flex;gap:6px">
            <input value="${escapeHtml(newCodeName||'')}" oninput="window._setNewCode(this.value)" placeholder="Add project code (e.g. AC-001)" style="flex:1;padding:7px 10px;border:1px solid var(--line);border-radius:8px;font-size:12px">
            <button class="btn btn-sm" style="background:#F57F17;color:white;border:none;font-weight:700" onclick="addProjectCode()">+ Code</button>
          </div>
          ${(proj.codes||[]).length ? `<label style="display:flex;align-items:flex-start;gap:8px;margin-top:10px;font-size:12px;line-height:1.5;color:var(--text);cursor:pointer">
            <input type="checkbox" ${proj.codeRequired ? "checked" : ""} onchange="setProjCodeRequired(this.checked)" style="width:16px;height:16px;margin-top:2px;accent-color:#F57F17">
            <span><strong>Code required</strong> \u2014 Overtime, Travel and one-project Daily Log entries on this project cannot be saved without a code.</span></label>` : ""}
        </div>

        <!-- Add new area -->
        <div style="font-weight:700;color:var(--t03308B,#03308B);font-size:13px;margin-bottom:8px">🗺️ Areas</div>
        <!-- Add new area -->
        <div style="display:flex;gap:6px;margin-bottom:16px">
          <input value="${escapeHtml(newAreaName)}" oninput="window._setNewAreaName(this.value)" placeholder="New area name (e.g. Erbil Area, North Zone)" style="flex:1;padding:9px 12px;border:1px solid var(--line);border-radius:8px;font-size:13px">
          <button class="btn" style="background:var(--s1565C0,#1565C0);color:white;border:none;font-weight:700" onclick="addArea()">+ Area</button>
        </div>

        ${areas.length===0
          ? `<div style="padding:20px;text-align:center;color:#888;background:#F7F7F7;border-radius:12px;font-size:13px">No areas yet. Add the first area above.</div>`
          : areas.map((a,ai)=>`
            <div style="border:1px solid var(--tCBD5E1,#CBD5E1);border-radius:12px;padding:14px;margin-bottom:12px;background:var(--tF8FAFC,#F8FAFC)">
              <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:10px;flex-wrap:wrap">
                <div style="font-weight:700;color:var(--t03308B,#03308B);font-size:14px;flex:1;min-width:120px">🗺️ ${escapeHtml(a.name)}${placeWasNote(a)}</div>
                <button class="btn btn-sm btn-secondary plc-ed" onclick="renamePlace(${ai})" title="Edit the name" aria-label="${escapeHtml(`Edit the name of ${a.name}`)}">${ICN.edit}</button>
                ${statusPill(a.active!==false, `toggleAreaStatus(${ai})`)}
                <button aria-label="Delete" class="btn btn-sm btn-danger" onclick="delArea(${ai})">${ICN.del}</button>
              </div>
              <!-- Sites list -->
              <div style="font-size:11px;font-weight:700;color:var(--t64748B,#64748B);margin-bottom:6px;text-transform:uppercase;letter-spacing:0.5px">Sites</div>
              ${(a.sites||[]).length===0
                ? `<div style="font-size:12px;color:var(--muted);padding:6px 0">No sites yet.</div>`
                : `<div style="display:flex;flex-direction:column;gap:5px;margin-bottom:8px">
                    ${(a.sites||[]).map((s,si)=>`<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;background:var(--card);border:1px solid var(--tE2E8F0,#E2E8F0);border-radius:8px;padding:7px 10px">
                      <span style="font-size:12px;color:var(--t1E293B,#1E293B);font-weight:600;flex:1;min-width:0;overflow-wrap:anywhere">📍 ${escapeHtml(s.name)}${placeWasNote(s)}</span>
                      <button class="btn btn-sm btn-secondary plc-ed" onclick="renamePlace(${ai},${si})" title="Edit the name" aria-label="${escapeHtml(`Edit the name of ${s.name}`)}">${ICN.edit}</button>
                      ${statusPill(s.active!==false, `toggleSiteStatus(${ai},${si})`)}
                      <button class="plc-x" onclick="delSite(${ai},${si})" title="Delete this site" aria-label="${escapeHtml(`Delete ${s.name}`)}">×</button>
                    </div>${typeof geoSiteRow==="function"?geoSiteRow(ai,si,s):""}`).join("")}
                  </div>`}
              <!-- Add site -->
              <div style="display:flex;gap:6px">
                <input value="${escapeHtml(newSiteInputs[ai]||'')}" oninput="window._setNewSite(${ai},this.value)" placeholder="e.g. Tower-A, Site-1" style="flex:1;padding:7px 10px;border:1px solid var(--line);border-radius:8px;font-size:12px">
                <button class="btn btn-sm" style="background:#2E7D32;color:white;border:none;font-weight:700" onclick="addSite(${ai})">+ Site</button>
              </div>
            </div>
          `).join("")}

        <div style="background:var(--tE3F2FD,#E3F2FD);border-radius:8px;padding:10px 12px;font-size:11px;color:var(--s0D47A1,#0D47A1);line-height:1.6;margin-top:8px">
          ℹ️ When an employee logs work, they pick this project, then an area, then a site. Inactive areas/sites are hidden from their dropdowns. ✎ changes a name, and the records filed under it follow.
        </div>
      </div>
    </div>
  </div>`;
}

window._setNewAreaName = function(v){ newAreaName = v; };
window._setNewSite = function(ai, v){ newSiteInputs[ai] = v; };
window._setNewCode = function(v){ newCodeName = v; };

// Project Codes management
window.addProjectCode = async function(){
  if(!isAdmin()) return toast("Admin only");
  const proj = state.projects.find(p=>p.id===sitesModalProjId);
  if(!proj) return;
  const code = (newCodeName||"").trim();
  if(!code) return toast("Enter a project code");
  const codes = [...(proj.codes||[])];
  if(codes.some(c=>c.toLowerCase()===code.toLowerCase())) return toast("Code already exists");
  codes.push(code);
  if(!(await projSaveMerged(proj, {areas:getProjectAreas(proj), codes}))) return;   // v347: refused: the name typed stays (and below)
  newCodeName = "";
  showSitesModal();
  saveToast("Code added ✓");
};
window.delProjectCode = async function(ci){
  if(!isAdmin()) return toast("Admin only");
  if(placeListStale()) return;
  const proj = state.projects.find(p=>p.id===sitesModalProjId);
  if(!proj) return;
  const codes = [...(proj.codes||[])];
  codes.splice(ci,1);
  if(!(await projSaveMerged(proj, {areas:getProjectAreas(proj), codes}))) return;
  showSitesModal();
  toast("Code removed");
};

async function saveAreasToProject(proj, areas){
  return projSaveMerged(proj, {areas, codes: proj.codes || []});
}
// v282: a project document holds more than any one screen edits \u2014 contract
// value and currency, hourly cost, SLA targets, the code rule, the baseline.
// These saves used to write only the fields they show, which silently wiped
// the rest (adding a code cleared the hourly cost). Every save now keeps
// what it does not change, as Finance and Performance already did.
function projSaveMerged(proj, changes){
  const live = (state.projects || []).find(p => p.id === proj.id) || proj;
  return fbSave("projects", Object.assign({}, live, changes, {id:live.id || proj.id}));
}
window.projSaveMerged = projSaveMerged;
window.setProjCodeRequired = async function(on){
  if(!isAdmin()) return toast("Admin only");
  const proj = state.projects.find(p => p.id === sitesModalProjId);
  if(!proj) return;
  const was = proj.codeRequired;
  proj.codeRequired = !!on;
  render();
  if(!(await projSaveMerged(proj, {codeRequired:!!on}))){ proj.codeRequired = was; showSitesModal(); return; }   // v347: it said "now required" after a refused save
  toast(on ? "Project code is now required \u2713" : "Project code is optional again \u2713");
};

window.addArea = async function(){
  if(!isAdmin()) return toast("Admin only");
  const proj = state.projects.find(p=>p.id===sitesModalProjId);
  if(!proj) return;
  const name = (newAreaName||"").trim();
  if(!name) return toast("Enter an area name");
  const areas = getProjectAreas(proj).map(a=>({...a}));
  if(areas.some(a=>(a.name||"").toLowerCase()===name.toLowerCase())) return toast("Area already exists");
  { const was=placeFind(areas, name); if(was && !await uiConfirm(`\u201c\u2068${name}\u2069\u201d is the former name of \u201c\u2068${was.name}\u2069\u201d.\n\nAdd it as a separate area? Records that still arrive with this name will then belong to the new one.`, {okText:"Add", danger:false})) return; }
  areas.push({name, active:true, sites:[]});
  placeTidy(areas);
  if(!(await saveAreasToProject(proj, areas))) return;
  newAreaName = "";
  showSitesModal();
  saveToast("Area added ✓");
};
window.delArea = async function(ai){
  if(!isAdmin()) return toast("Admin only");
  if(placeListStale()) return;
  const proj = state.projects.find(p=>p.id===sitesModalProjId);
  if(!proj) return;
  const a = getProjectAreas(proj)[ai];
  if(!a || !await placeAskDelete(proj, a)) return;   // v343: says how many records carry it
  const at = placeAt(a.name); if(!at) return;        // the list as it is after the answer
  at.areas.splice(at.ai,1);
  if(!(await saveAreasToProject(at.proj, at.areas))) return;
  showSitesModal();
  toast("Area deleted");
};
window.toggleAreaStatus = async function(ai){
  if(!isAdmin()) return toast("Admin only");
  if(placeListStale()) return;   // v343: the numbers on the buttons still mean the same places
  const proj = state.projects.find(p=>p.id===sitesModalProjId);
  if(!proj) return;
  const areas = getProjectAreas(proj).map(a=>({...a}));
  areas[ai] = {...areas[ai], active: areas[ai].active===false ? true : false};
  await saveAreasToProject(proj, areas);
  showSitesModal();
};
window.addSite = async function(ai){
  if(!isAdmin()) return toast("Admin only");
  if(placeListStale()) return;
  const proj = state.projects.find(p=>p.id===sitesModalProjId);
  if(!proj) return;
  const val = (newSiteInputs[ai]||"").trim();
  if(!val) return toast("Enter a site name");
  const areas = getProjectAreas(proj).map(a=>({...a}));
  const sites = [...(areas[ai].sites||[])];
  if(sites.some(s=>(s.name||"").toLowerCase()===val.toLowerCase())) return toast("Site already exists");
  { const was=placeFind(sites, val); if(was && !await uiConfirm(`\u201c\u2068${val}\u2069\u201d is the former name of \u201c\u2068${was.name}\u2069\u201d.\n\nAdd it as a separate site? Records that still arrive with this name will then belong to the new one.`, {okText:"Add", danger:false})) return; }
  sites.push({name:val, active:true});
  areas[ai] = {...areas[ai], sites};
  placeTidy(areas);
  if(!(await saveAreasToProject(proj, areas))) return;
  newSiteInputs[ai] = "";
  showSitesModal();
  saveToast("Site added ✓");
};
window.delSite = async function(ai, si){
  if(!isAdmin()) return toast("Admin only");
  if(placeListStale()) return;
  const proj = state.projects.find(p=>p.id===sitesModalProjId);
  if(!proj) return;
  // v343: a site used to go at the first tap, with its GPS position, no question asked
  const a = getProjectAreas(proj)[ai], s = a && (a.sites||[])[si];
  if(!s || !await placeAskDelete(proj, a, s)) return;
  const at = placeAt(a.name, s.name); if(!at) return;
  at.areas[at.ai].sites.splice(at.si,1);
  if(!(await saveAreasToProject(at.proj, at.areas))) return;
  showSitesModal();
  toast("Site removed");
};
window.toggleSiteStatus = async function(ai, si){
  if(!isAdmin()) return toast("Admin only");
  if(placeListStale()) return;
  const proj = state.projects.find(p=>p.id===sitesModalProjId);
  if(!proj) return;
  const areas = getProjectAreas(proj).map(a=>({...a}));
  const sites = [...(areas[ai].sites||[])];
  sites[si] = {...sites[si], active: sites[si].active===false ? true : false};
  areas[ai] = {...areas[ai], sites};
  await saveAreasToProject(proj, areas);
  showSitesModal();
};



// ═══════════════════════════════════════════════════════════════════════
//  ASSET MANAGEMENT MODULE (Phase 1)
//  Central "devices" collection. Each device has link keys + 9 detail fields.
//  Serial Number is the unique identifier (prevents duplicates).
// ═══════════════════════════════════════════════════════════════════════
/* device state hoisted to top (TDZ fix) */
let assetSearch = "", assetFilterProject = "", assetFilterStatus = "";
let assetFilterWarranty = "";   // "" | "expired" | "soon30"  (also set by Smart Alerts)
let selectedDevices = new Set();  // multi-select for bulk delete

// ── Daily Log inline device-edit buffer ──
window._devEdit = null;  // pending edits to the selected device {status, installDate, ...}
window._loadDeviceEdit = function(serial){
  if(!serial){ window._devEdit = null; return; }
  const d = (state.devices||[]).find(x=>x.serialNumber===serial);
  window._devEdit = d ? {
    status: d.status||"Active", installDate: d.installDate||"",
    ipAddress: d.ipAddress||"", model: d.model||"", vendor: devVendor(d),
    warrantyExp: devWarranty(d), stack: d.stack||""
  } : null;
};
window._setDevEdit = function(field, val){
  if(!window._devEdit) window._devEdit = {};
  window._devEdit[field] = val;
  (window._devEdit._touched = window._devEdit._touched || {})[field] = true;   // v342: only these are written with the entry
};

// v342: the Assets form writes warrantyExp and vendor, while Assets › Import CSV
// wrote warrantyEnd and brand, and half the screens read one name, half the
// other: the Handover Dossier's warranty register was empty for every device
// typed in. Everything reads through these two; the import now writes the form's names.
function devWarranty(d){ return toDateStr((d && (d.warrantyExp || d.warrantyEnd)) || ""); }
function devVendor(d){ return String((d && (d.vendor || d.brand)) || ""); }
// Whole days of cover left, counted from the business day: 0 on the last day
// (still covered), negative once it has passed, null without a date.
function devWarrantyLeft(d){
  const a = Date.parse(devWarranty(d)+"T00:00:00Z"); if(isNaN(a)) return null;
  const b = Date.parse(today()+"T00:00:00Z");
  return isNaN(b) ? null : Math.round((a-b)/864e5);
}
Object.assign(window,{devWarranty, devVendor, devWarrantyLeft});
// v342: who manages devices: HR, or whoever has the Assets switch in Users › Permissions
function canManageAssets(){ return isHR() || hasCap("canAssets"); }
const DEVICE_STATUSES = ["Active","Inactive","Faulty","Under Repair","Decommissioned","Spare"];

function blankDevice(){
  return {
    serialNumber:"", deviceName:"", deviceCode:"",
    project:"", projectCode:"", area:"", site:"",
    ipAddress:"", vendor:"", model:"", system:"",
    installDate:"", warrantyExp:"", stack:"", status:"Active"
  };
}

// ═══════════════════════════════════════════════════════════════════════
//  ASSET IMPORT (Phase 2) — comprehensive hierarchical import
//  Columns: Project, Project Code, Area Name, Site Status, Site Name,
//    Device, Device Code, Serial Number, IP Address, Vendor Name, Model,
//    Installation Date, Warranty Expiration Date, Stack, Device Status
//  Builds: Projects (+codes +areas +sites)  AND  central devices collection.
//  Serial Number is the unique key for devices (upsert).
// ═══════════════════════════════════════════════════════════════════════
let _assetImportRows = null;  // cached rows for column-mapper fallback

window.importAssets = function(){
  if(!isHR()) return toast("HR/Admin only");
  // v342: parseAssetFile loads the spreadsheet reader; it loads on first use,
  // so asking for it here refused every import until some export had run.
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = '.csv,.xlsx,.xls';
  input.onchange = (e)=>{ const f = e.target.files[0]; if(f) parseAssetFile(f); };
  input.click();
};

// Download a template with all 15 columns
window.downloadAssetTemplate = async function(){
  if(!await needLib("XLSX","Excel export")) return;
  const sample = [
    ["Project","Project Code","Area Name","Site Status","Site Name","Device","Device Code","Serial Number","IP Address","Vendor Name","Model","Installation Date","Warranty Expiration Date","Stack","Device Status"],
    ["Asia Cell","AC-001","Erbil Area","Active","Tower-A","Core Switch","DEV-001","FOC1234X5YZ","192.168.1.1","Cisco","Catalyst 9300","2025-01-15","2028-01-15","Stack-1","Active"],
    ["Asia Cell","AC-001","Erbil Area","Active","Tower-A","Router","DEV-002","FOC9876Z5XY","192.168.1.2","Cisco","ISR 4451","2025-01-15","2028-01-15","","Active"],
    ["Asia Cell","AC-002","Duhok Area","Active","Site-North","Firewall","DEV-003","FGT60D1234","10.0.0.1","Fortinet","FortiGate 60F","2025-02-01","2027-02-01","","Active"],
  ];
  const ws = XLSX.utils.aoa_to_sheet(sample);
  ws['!cols']=[{wch:14},{wch:12},{wch:14},{wch:11},{wch:14},{wch:14},{wch:12},{wch:16},{wch:14},{wch:12},{wch:16},{wch:14},{wch:18},{wch:10},{wch:12}];
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Assets");
  XLSX.writeFile(wb, "Girek_Assets_Import_Template.xlsx");
  toast("Template downloaded ✓");
};

async function parseAssetFile(file){
  if(!await needLib("XLSX","the spreadsheet reader")) return;
  toast("Reading file...");
  try{
    const rows = await _sheetRows(file);
    if(rows.length < 2) return toast("File looks empty");

    const header = rows[0].map(h=>String(h||"").trim());
    const headerLow = header.map(h=>h.toLowerCase());
    // v342: the exact heading first, then a loose match, each column once. "Device"
    // used to be read from "Device Code" and an "ip" was found inside "Description".
    const used = new Set();
    const find = (exact, loose)=>{
      let i=headerLow.findIndex((h,k)=>!used.has(k) && exact.includes(h));
      if(i<0 && loose) i=headerLow.findIndex((h,k)=>!used.has(k) && loose.test(h));
      if(i>=0) used.add(i);
      return i;
    };
    const ci = {
      projectCode: find(["project code","contract code"], /project.*code/),
      deviceCode:  find(["device code"], /(device|asset|equipment).*code/),
      siteStatus:  find(["site status"], /site.*status/),
      deviceStatus:find(["device status","status"], /(device|asset).*status/),
      serial:      find(["serial number","serial","s/n","sn"], /serial/),
      ip:          find(["ip address","ip"], /\bip\b/),
      vendor:      find(["vendor name","vendor","brand"], /vendor|brand|manufactur/),
      model:       find(["model"], /model/),
      install:     find(["installation date","install date"], /install/),
      warranty:    find(["warranty expiration date","warranty exp"], /warranty/),
      stack:       find(["stack"], /stack/),
      project:     find(["project","project name"], /project/),
      area:        find(["area name","area"], /area/),
      site:        find(["site name","site"], /site/),
      device:      find(["device","device name"], /device|equipment/),
    };
    if(ci.projectCode<0) ci.projectCode = find(["code"]);

    if(ci.project < 0){
      _assetImportRows = rows;
      showAssetColumnMapper(rows, header);
      return;
    }
    await processAssetImport(rows, ci);
  }catch(err){
    console.error(err);
    toast("Import failed: "+(err.message||"bad file"));
  }
}

function statusToActive(val, def){
  const s=String(val||"").trim().toLowerCase();
  if(!s) return def;
  if(["inactive","no","false","0","off","معطل","غير نشط"].includes(s)) return false;
  return true;
}

// Converts a spreadsheet date cell to a "YYYY-MM-DD" string.
// Handles Excel serial numbers (e.g. 46387), JS Date objects, and existing
// date strings. Leaves non-date text untouched.
function toDateStr(v){
  if(v === "" || v === null || v === undefined) return "";
  if(v instanceof Date && !isNaN(v)){
    return `${v.getFullYear()}-${String(v.getMonth()+1).padStart(2,"0")}-${String(v.getDate()).padStart(2,"0")}`;
  }
  const s = String(v).trim();
  if(/^\d+(\.\d+)?$/.test(s)){                 // pure number → Excel serial date
    const n = Number(s);
    if(n > 0 && n < 100000 && !/^(19|20)\d\d$/.test(s)){   // v347: "2027" is a year, not the 2027th day: it was stored as 19 July 1905
      const d = new Date(Math.round((n - 25569) * 86400000));  // 25569 = 1899-12-30 → 1970-01-01
      if(!isNaN(d)) return `${d.getUTCFullYear()}-${String(d.getUTCMonth()+1).padStart(2,"0")}-${String(d.getUTCDate()).padStart(2,"0")}`;
    }
  }
  return s;                                     // already a date string / other text
}

// v370: "N/A" or "-" in the Serial column is no serial. Every device written so
// was taken for one and the same, and only the last of them came in.
function _realSerial(v){
  const s=String(v==null?"":v).trim();
  return /^([-\u2013\u2014_.\/\\?*\s]+|0+|x{2,}|n\s*[\/.]?\s*a\.?|nil|none|null|no|no serial( number)?|not available|tbd|tba|tbc|unknown|pending|\u0644\u0627 \u064a\u0648\u062c\u062f|\u0628\u062f\u0648\u0646|\u063a\u064a\u0631 \u0645\u062a\u0648\u0641\u0631)$/i.test(s) ? "" : s;
}
async function processAssetImport(rows, ci){
  toast("Processing...");
  const low = v => String(v||"").trim().toLowerCase();

  // v342: the import only adds. It used to write EVERY project back from a
  // short copy: estimated hours became 0 and the sites lost their GPS position,
  // for projects that were not even in the file. Now the stored areas and sites
  // are kept whole and only the projects the file changes are written.
  const projByName = {}; // lowerName -> {id, name, codes:[], areas:[{…stored, sites:[{…stored}]}], dirty}
  state.projects.forEach(p=>{
    projByName[low(p.name)] = { id:p.id, name:p.name, codes:(p.codes||[]).slice(), dirty:false,
      areas:getProjectAreas(p).map(a=>({...a, sites:(a.sites||[]).map(x=>({...x}))})) };
  });

  state.projects.forEach(p=>(p.was||[]).forEach(w=>{ const q=prjFind(w); if(!projByName[low(w)] && q) projByName[low(w)] = projByName[low(q.name)]; }));   // v359: former names

  // Existing devices — indexed by serial (primary key) and by a composite
  // fallback key for devices that have NO serial, so re-imports update them
  // instead of creating duplicates.
  const devBySerial = {};
  const devByComposite = {};
  const devByTag = {};   // v342: no serial yet (made from a drawing): project + device code
  const compositeKey = (proj, site, name, code, model) =>
    [proj, site, name, code, model].map(low).join("|");
  (state.devices||[]).forEach(d=>{
    if(_realSerial(d.serialNumber)) devBySerial[low(d.serialNumber)] = {id:d.id, was:d};
    else {
      const ck = compositeKey(d.project, d.site, d.deviceName, d.deviceCode, d.model), e = {id:d.id, was:d};
      devByComposite[ck] = e;
      if(d.ipAddress) devByComposite[ck+"|"+low(d.ipAddress)] = e;   // v370: alike but for the address
      if(d.deviceCode) devByTag[low(d.project)+"|"+low(d.deviceCode)] = {id:d.id, was:d};
    }
  });

  const deviceWrites = []; // {id?, data}
  let newProjects=0, newDevices=0, updDevices=0, newSites=0, badDates=0, twice=0;
  // A date no one can read for certain (05/02/2028) is left out and counted.
  const dateOf = v => { const d = csvNormDate(toDateStr(v)); if(!d.ok) badDates++; return d.ok ? d.value : ""; };

  for(let r=1; r<rows.length; r++){
    const row = rows[r];
    const get = (k)=> ci[k]>=0 ? String(row[ci[k]]??"").trim() : "";
    const pName = get("project");
    if(!pName) continue;
    const key = low(pName);
    if(!projByName[key]){
      projByName[key] = { id:null, name:pName, codes:[], areas:[], dirty:true };
      newProjects++;
    }
    const proj = projByName[key];
    const code = get("projectCode");
    if(code && !proj.codes.some(c=>low(c)===low(code))){ proj.codes.push(code); proj.dirty = true; }
    const aCell = get("area"), sCell = get("site");
    let area = null, site = null;
    if(aCell || sCell){
      const want = aCell || (proj.areas.find(a=>(a.sites||[]).some(x=>low(x.name)===low(sCell))) || proj.areas.find(a=>placeFind(a.sites, sCell)) || {}).name || "General";
      area = placeFind(proj.areas, want);   // v343: a file with a former name finds the renamed area or site
      if(!area){ area = {name:want, active:true, sites:[]}; proj.areas.push(area); proj.dirty = true; }
    }
    if(sCell){
      site = placeFind(area.sites, sCell);
      if(!site){ site = {name:sCell, active:true}; area.sites.push(site); newSites++; proj.dirty = true; }
      const on = statusToActive(get("siteStatus"), site.active!==false);
      if(on !== (site.active!==false)){ site.active = on; proj.dirty = true; }
    }

    // Device — created when Serial is present OR any device attribute is filled.
    // Devices WITHOUT a serial are matched by a composite key (Project | Site |
    // Device Name | Device Code | Model) so re-imports update them, not duplicate.
    const serial = _realSerial(get("serial"));
    // v342: only what the row carries. A blank cell or a column the file does
    // not have used to erase the stored IP, model, vendor… of the device.
    const dData = { project: proj.name };
    const put = (k, v)=>{ if(v) dData[k] = v; };
    put("serialNumber", serial); put("deviceName", get("device")); put("deviceCode", get("deviceCode"));
    put("projectCode", code); put("area", area&&area.name); put("site", site&&site.name);
    put("ipAddress", get("ip")); put("vendor", get("vendor")); put("model", get("model"));
    put("installDate", dateOf(get("install"))); put("warrantyExp", dateOf(get("warranty")));
    put("stack", get("stack")); put("status", DEVICE_STATUSES.find(x=>low(x)===low(get("deviceStatus"))) || get("deviceStatus"));
    const hasDeviceData = serial || dData.deviceName || dData.deviceCode ||
                          dData.model || dData.vendor || dData.ipAddress;
    if(hasDeviceData){
      const ck = compositeKey(proj.name, dData.site, dData.deviceName, dData.deviceCode, dData.model);
      const tag = low(proj.name)+"|"+low(dData.deviceCode);
      const cki = ck+"|"+low(dData.ipAddress);
      let ex = serial ? (devBySerial[low(serial)] || (dData.deviceCode ? devByTag[tag] : null))
                        : ((dData.ipAddress && devByComposite[cki]) || devByComposite[ck]);
      // v370: two cameras of one model on a site, no serial yet, are two devices when
      // their addresses differ: the second took the place of the first.
      if(!serial && ex && ex.write && dData.ipAddress && ex.write.data.ipAddress && low(ex.write.data.ipAddress)!==low(dData.ipAddress)) ex = null;
      if(serial && ex && ex.write && low(ex.write.data.serialNumber)===low(serial)) twice++;
      // v370: a device that moved keeps no area, site or code of the place it left
      const was = ex && ex.was, moved = was && low(was.project)!==low(proj.name);
      if(moved) ["projectCode","area","site"].forEach(k=>{ if(!(k in dData) && was[k]) dData[k] = ""; });
      else if(was && was.site && dData.area && !dData.site && low(was.area)!==low(dData.area)) dData.site = "";
      if(ex && ex.write){ Object.assign(ex.write.data, dData); }           // the same device twice in this file: one record
      else if(ex){ ex.write = {id:ex.id, data:dData}; deviceWrites.push(ex.write); updDevices++; }
      else {
        const w = {id:null, data:dData}; deviceWrites.push(w); newDevices++;
        const e = {id:null, write:w};
        if(serial) devBySerial[low(serial)] = e; else { devByComposite[ck] = e; if(dData.ipAddress) devByComposite[cki] = e; }
      }
      if(serial && ex){ devBySerial[low(serial)] = ex; delete devByTag[tag]; }
    }
  }

  const projWrites = [...new Set(Object.values(projByName))].filter(p=>p.dirty);
  if(projWrites.length===0 && newDevices===0 && updDevices===0){
    return toast("Nothing to import (no valid rows)");
  }
  if(!await uiConfirm(`Import summary:\n\n• ${newProjects} new project(s)\n• ${newSites} new site(s)\n• ${newDevices} new device(s)\n• ${updDevices} device(s) updated${twice?`\n\n⚠ ${twice} row(s) repeat a serial number of this file. A serial is one device: the last row with it counts.`:""}${badDates?`\n\n⚠ ${badDates} date(s) can be read two ways or are not dates; they are left out. Write them as YYYY-MM-DD.`:""}\n\nProceed? (merge — nothing deleted; a blank cell keeps what is stored)`)) return;

  toast("Importing...");
  const {db, doc, setDoc} = window.__fb;
  // 1. The projects the file changes (codes, areas and sites), 2. the devices
  const jobs = projWrites.map(p=>()=> p.id
      ? _ackWrite(setDoc(doc(db,"projects",p.id), {areas:p.areas, codes:p.codes}, {merge:true}))
      : bulkMust(fbSave("projects", {name:p.name, dept:"", estimatedHours:0, areas:p.areas, codes:p.codes})))
    .concat(deviceWrites.map(w=>()=>{
      const now = new Date().toISOString();
      return w.id ? _ackWrite(setDoc(doc(db,"devices",w.id), {...w.data, updatedAt:now}, {merge:true}))
                  : bulkMust(fbSave("devices", {...blankDevice(), ...w.data, createdAt:now, updatedAt:now}));
    }));
  const res = await runBulk("asset-import", jobs, f=>f(), "Importing");
  if(!res) return;
  if(res.failed) toast(`⚠ Import finished, but ${res.failed} of ${jobs.length} record(s) were not saved. Import the file again to complete it.`);
  else saveToast(`✓ Import done: ${newDevices} new + ${updDevices} updated devices`);
}

// ── Column mapper fallback ──
function showAssetColumnMapper(rows, header){
  const opts = ()=> header.map((h,i)=>`<option value="${i}">${escapeHtml(h||('Column '+(i+1)))}</option>`).join("");
  const field = (id,label,req)=>`<div class="field"><label>${label}${req?' <span style="color:#c62828">*</span>':''}</label>
    <select id="${id}" style="width:100%;padding:8px;border:1px solid var(--line);border-radius:8px">${req?'':'<option value="-1">— None —</option>'}${opts()}</select></div>`;
  const ex=document.getElementById('assetMapOverlay'); if(ex) ex.remove();
  const wrap=document.createElement('div'); wrap.id='assetMapOverlay';
  wrap.innerHTML=`<div onclick="if(event.target===this)document.getElementById('assetMapOverlay').remove()" style="position:fixed;inset:0;background:rgba(0,0,0,0.5);z-index:9999;display:flex;align-items:flex-start;justify-content:center;padding:20px;overflow-y:auto">
    <div style="background:var(--card);border-radius:16px;max-width:520px;width:100%;box-shadow:0 24px 64px rgba(0,0,0,0.4);margin-top:20px">
      <div style="background:#00897B;color:white;padding:16px 20px;border-radius:16px 16px 0 0;display:flex;align-items:center;justify-content:space-between">
        <div style="font-size:16px;font-weight:700">🔗 Match Columns</div>
        <button onclick="document.getElementById('assetMapOverlay').remove()" style="background:rgba(255,255,255,0.2);border:none;color:white;width:32px;height:32px;border-radius:50%;cursor:pointer;font-size:18px;font-weight:700">×</button>
      </div>
      <div style="padding:20px;max-height:70vh;overflow-y:auto">
        <p style="font-size:12px;color:#555;margin-bottom:14px">Match your file's columns. Only Project is required; leave others as None if not present.</p>
        ${field('amProject','📁 Project',true)}
        ${field('amProjectCode','🔖 Project Code')}
        ${field('amArea','🗺️ Area Name')}
        ${field('amSiteStatus','🔘 Site Status')}
        ${field('amSite','📍 Site Name')}
        ${field('amDevice','📟 Device Name')}
        ${field('amDeviceCode','🔢 Device Code')}
        ${field('amSerial','🆔 Serial Number')}
        ${field('amIp','🌐 IP Address')}
        ${field('amVendor','🏭 Vendor')}
        ${field('amModel','📱 Model')}
        ${field('amInstall','📅 Installation Date')}
        ${field('amWarranty','🛡️ Warranty Expiration')}
        ${field('amStack','🔗 Stack')}
        ${field('amDeviceStatus','⚡ Device Status')}
        <button class="btn btn-primary" style="width:100%;margin-top:10px" onclick="applyAssetMapping()">Import with these columns</button>
      </div>
    </div>
  </div>`;
  document.body.appendChild(wrap);
}

window.applyAssetMapping = function(){
  const g=(id)=>parseInt(document.getElementById(id).value);
  const ci = {
    project:g('amProject'), projectCode:g('amProjectCode'), area:g('amArea'),
    siteStatus:g('amSiteStatus'), site:g('amSite'), device:g('amDevice'),
    deviceCode:g('amDeviceCode'), serial:g('amSerial'), ip:g('amIp'),
    vendor:g('amVendor'), model:g('amModel'), install:g('amInstall'),
    warranty:g('amWarranty'), stack:g('amStack'), deviceStatus:g('amDeviceStatus'),
  };
  const ov=document.getElementById('assetMapOverlay'); if(ov) ov.remove();
  if(!_assetImportRows) return toast("No file loaded");
  processAssetImport(_assetImportRows, ci);
};


// ═══════════════════════════════════════════════════════════════════════
//  ASSET REPORT (Phase 4) — full inventory export (PDF + Excel)
//  Uses the current Assets-tab filters (search, project, status).
// ═══════════════════════════════════════════════════════════════════════
function _filteredDevices(){
  let shown = (state.devices||[]).slice();
  if(assetFilterProject) shown = shown.filter(d=>d.project===assetFilterProject);
  if(assetFilterStatus) shown = shown.filter(d=>(d.status||"")===assetFilterStatus);
  if(assetFilterWarranty) shown = shown.filter(d=>{
    const left=devWarrantyLeft(d); if(left===null) return false;
    return assetFilterWarranty==="expired" ? left<0 : (left>=0 && left<=30);
  });
  if(assetSearch){
    const q = assetSearch.toLowerCase();
    shown = shown.filter(d=>
      (d.serialNumber||"").toLowerCase().includes(q) ||
      (d.deviceName||"").toLowerCase().includes(q) ||
      (d.ipAddress||"").toLowerCase().includes(q) ||
      (d.model||"").toLowerCase().includes(q) ||
      (d.site||"").toLowerCase().includes(q)
    );
  }
  return shown.sort((a,b)=>(a.project||"").localeCompare(b.project||"") || (a.site||"").localeCompare(b.site||""));
}

window.exportAssetPDF = async function(){
  if(!isHR()) return toast("HR/Admin only");
  const devices = _filteredDevices();
  if(devices.length===0) return toast("No devices to export");
  const byStatus = {}; devices.forEach(d=>{const s=d.status||"(none)";byStatus[s]=(byStatus[s]||0)+1;});
  const filterLbl = [assetFilterProject&&`Project: ${assetFilterProject}`, assetFilterStatus&&`Status: ${assetFilterStatus}`, assetFilterWarranty&&`Warranty: ${assetFilterWarranty==="expired"?"Expired":"\u2264 30 days"}`, assetSearch&&`Search: ${assetSearch}`].filter(Boolean).join(" · ");

  const bodyHTML = `
    <div class="actions no-print" style="padding:10px;background:#FFF8E1;border:1px solid #FFE082;border-radius:8px;margin-bottom:14px;text-align:center;font-size:13px;color:#7F6000">
      📄 In the print dialog, choose <strong>"Save as PDF"</strong>
      <br><br><button onclick="window.print()">🖨️ Print / Save as PDF</button>
      <button onclick="window.close()" style="background:#888">Close</button>
    </div>
    <div class="ksec"><span class="kbad">01</span><h3>Asset Summary</h3></div>
    <div class="kr" style="flex-wrap:wrap">
      <div class="kc kb"><div class="kl">Total Devices</div><div class="kv">${devices.length}</div><div class="ks">assets</div></div>
      ${Object.keys(byStatus).sort((a,b)=>byStatus[b]-byStatus[a]).map((s,i)=>{const cls=/^active$|working|installed/i.test(s)?"kg":/faulty|fail|broken/i.test(s)?"krd":/repair|maint|warranty/i.test(s)?"ko":"kp";return `<div class="kc ${cls}"><div class="kl">${escapeHtml(s)}</div><div class="kv">${byStatus[s]}</div><div class="ks">devices</div></div>`;}).join("")}
    </div>
    <div class="ksec"><span class="kbad">02</span><h3>Device Inventory (${devices.length})</h3></div>
    <table><thead><tr>
      <th>Serial</th><th>Device</th><th>Code</th><th>Project</th><th>Code</th><th>Area</th><th>Site</th><th>IP</th><th>Vendor</th><th>Model</th><th>Install</th><th>Warranty</th><th>Stack</th><th>Status</th>
    </tr></thead><tbody>
      ${devices.map(d=>`<tr>
        <td><strong>${escapeHtml(d.serialNumber||'')}</strong></td>
        <td>${escapeHtml(d.deviceName||'')}</td>
        <td>${escapeHtml(d.deviceCode||'')}</td>
        <td>${escapeHtml(d.project||'')}</td>
        <td>${escapeHtml(d.projectCode||'')}</td>
        <td>${escapeHtml(d.area||'')}</td>
        <td>${escapeHtml(d.site||'')}</td>
        <td>${escapeHtml(d.ipAddress||'')}</td>
        <td>${escapeHtml(devVendor(d))}</td>
        <td>${escapeHtml(d.model||'')}</td>
        <td>${escapeHtml(toDateStr(d.installDate))}</td>
        <td>${escapeHtml(devWarranty(d))}</td>
        <td>${escapeHtml(d.stack||'')}</td>
        <td>${deviceStatusBadge(d.status)}</td>
      </tr>`).join("")}
    </tbody></table>
    <script>setTimeout(()=>window.print(),500)<\/script>`;

  await openReportPDF("ASSET_REPORT", filterLbl||"All devices", bodyHTML, {ident:assetFilterProject||""});
  toast("PDF export ready!");
};

window.exportAssetExcel = async function(){
  if(!await needLib("XLSX","Excel export")) return;
  if(!isHR()) return toast("HR/Admin only");
  try{
    const devices = _filteredDevices();
    if(devices.length===0) return toast("No devices to export");
    const NAVY="03308B", WHITE="FFFFFF";
    const hd={font:{bold:true,sz:10,color:{rgb:WHITE}},fill:{fgColor:{rgb:NAVY}}};
    const setC=(ws,a,v,s)=>{ws[a]={v:v,t:'s'};if(s)ws[a].s=s;};
    const cols = ["Serial Number","Device Name","Device Code","Project","Project Code","Area","Site","IP Address","Vendor","Model","Install Date","Warranty Exp","Stack","Status"];
    const keys = ["serialNumber","deviceName","deviceCode","project","projectCode","area","site","ipAddress","vendor","model","installDate","warrantyExp","stack","status"];
    const colL=(n)=>{let s="";n++;while(n>0){let m=(n-1)%26;s=String.fromCharCode(65+m)+s;n=Math.floor((n-1)/26);}return s;};
    const ws={};
    const lastCol=colL(cols.length-1);
    // Branded title banner (navy background, gold text) — matches HR report
    setC(ws,'A1',`EJAF  •  ASSET REPORT  —  ${devices.length} devices`,{font:{bold:true,sz:16,color:{rgb:"C9A84C"}},fill:{fgColor:{rgb:NAVY}},alignment:{horizontal:"center",vertical:"center"}});
    ws['!merges']=[{s:{r:0,c:0},e:{r:0,c:cols.length-1}}];
    cols.forEach((c,i)=>setC(ws,`${colL(i)}2`,c,hd));
    devices.forEach((d,ri)=>{
      keys.forEach((k,ci)=>{ const cv=k==="installDate"?toDateStr(d[k]):k==="warrantyExp"?devWarranty(d):k==="vendor"?devVendor(d):(d[k]||""); setC(ws,`${colL(ci)}${ri+3}`,cv,{font:{sz:10},fill:{fgColor:{rgb:ri%2?"F0F4FF":WHITE}}}); });
    });
    ws['!ref']=`A1:${lastCol}${devices.length+2}`;
    ws['!cols']=cols.map(()=>({wch:15}));
    ws['!rows']=[{hpt:26}];
    const wb=XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb,ws,"Assets");
    xlSave(wb,`EJAF_Asset_Report_${todayStr()}.xlsx`);
    toast("Asset report exported ✓");
  }catch(e){ toast("Export failed: "+(e.message||"error")); }
};


// Rebuilding the whole device list on every keystroke made typing lag and the
// page twitch. The value is captured at once; the list catches up 180 ms after
// the last character.
window.assetSearchSet = function(v){
  window.assetSearch = v;
  clearTimeout(window._assetSearchTimer);
  window._assetSearchTimer = setTimeout(()=>render(), 180);
};

function renderAssets(){
  if(deviceForm) placeFixEdit("devices", deviceForm);   // v343: a renamed area or site
  if(!(isHR()||hasCap("canAssets"))) return `<div class="card"><div class="empty">Access denied — HR/Admin only</div></div>`;
  if(!deviceForm) deviceForm = blankDevice();

  const devices = state.devices || [];
  // Filters
  let shown = devices;
  if(assetFilterProject) shown = shown.filter(d=>d.project===assetFilterProject);
  if(assetFilterStatus) shown = shown.filter(d=>(d.status||"")===assetFilterStatus);
  if(assetFilterWarranty) shown = shown.filter(d=>{
    const left=devWarrantyLeft(d); if(left===null) return false;
    return assetFilterWarranty==="expired" ? left<0 : (left>=0 && left<=30);
  });
  if(assetSearch){
    const q = assetSearch.toLowerCase();
    shown = shown.filter(d=>
      (d.serialNumber||"").toLowerCase().includes(q) ||
      (d.deviceName||"").toLowerCase().includes(q) ||
      (d.ipAddress||"").toLowerCase().includes(q) ||
      (d.model||"").toLowerCase().includes(q) ||
      (d.site||"").toLowerCase().includes(q)
    );
  }

  window._assetShown = shown.map(d=>d.id);   // v325: QR labels print what the filters show
  const allProjects = state.projects.map(p=>p.name).filter(Boolean).sort();
  // Project codes/areas/sites for the selected project in the form
  const selProj = state.projects.find(p=>p.name===deviceForm.project);
  const projCodes = selProj?.codes || [];
  const projAreas = selProj ? getProjectAreas(selProj) : [];
  const selArea = projAreas.find(a=>a.name===deviceForm.area);
  const areaSites = selArea?.sites || [];

  const av = window._assetView || "devices";
  let h = _pills('_assetView',[{id:"devices",ic:"📦",lb:"Devices"},{id:"summary",ic:"📊",lb:"Summary"},{id:"manage",ic:"➕",lb:"Manage"},
    hasCap("canAssets")&&{id:"parts",ic:"🔧",lb:"Spare Parts"},isAdmin()&&{id:"import",ic:"📥",lb:"Import CSV"}].filter(Boolean));   // v342: only the screens this person may open
  // Two self-contained screens from 13-fieldops.js; they return early because
  // neither needs the device list, filters or forms built below.
  if(av==="parts")  return h + renderSpareParts();
  if(av==="import") return h + renderCsvImport();
  if(av==="manage")  h += `<div class="card">
    <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap">
      <div style="flex:1;min-width:180px">
        <div class="card-title" style="margin:0">📦 Asset Management</div>
        <p style="font-size:12px;color:var(--muted);margin:4px 0 0">Central device registry. Serial Number is the unique key — no duplicates. ${devices.length} device(s) total.</p>
      </div>
      <div style="display:flex;gap:6px;flex-wrap:wrap">
        ${isHR()?`<button class="btn btn-sm" style="background:#00897B;color:white;border:none;font-weight:700" onclick="importAssets()" title="Import projects, sites & devices from CSV/Excel">📥 Import</button>
        <button class="btn btn-sm" style="background:var(--t0F2347,#0F2347);color:var(--acc,#C9A84C);border:none;font-weight:700" onclick="downloadAssetTemplate()">⬇ Template</button>
        <button class="btn btn-sm" style="background:var(--acc,#C9A84C);color:var(--acc-on,#0F2347);border:none;font-weight:700" onclick="exportAssetPDF()" title="Full inventory report (PDF)">📄 Report</button>
        <button class="btn btn-sm" style="background:#2E7D32;color:white;border:none;font-weight:700" onclick="exportAssetExcel()" title="Full inventory (Excel)">📊 Excel</button>`:""}
      </div>
    </div>
  </div>

  ${isHR()?`<div class="card" style="background:#E0F2F1;border:1px solid #80CBC4">
    <p style="font-size:12px;color:#004D40;margin:0;line-height:1.6">
      <strong>📥 Bulk Import:</strong> Upload a file to build the full hierarchy at once — Projects, Project Codes, Areas, Sites, and Devices. Serial Number is the unique key (existing devices are updated, not duplicated). 15 columns: Project · Project Code · Area Name · Site Status · Site Name · Device · Device Code · Serial Number · IP Address · Vendor · Model · Installation Date · Warranty Expiration · Stack · Device Status.
    </p>
  </div>`:""}`+``;
  if(av==="summary") h += `

  ${(()=>{
    // ── Inventory summary ──
    if(devices.length===0) return "";
    const byStatus = {}; devices.forEach(d=>{const s=d.status||"(none)";byStatus[s]=(byStatus[s]||0)+1;});
    const byVendor = {}; devices.forEach(d=>{const v=devVendor(d)||"(none)";byVendor[v]=(byVendor[v]||0)+1;});
    // Warranty expiring within 90 days
    const expiring = devices.filter(d=>{ const n=devWarrantyLeft(d); return n!==null && n>=0 && n<=90; });
    const expired = devices.filter(d=>{ const n=devWarrantyLeft(d); return n!==null && n<0; });
    const topVendors = Object.keys(byVendor).sort((a,b)=>byVendor[b]-byVendor[a]).slice(0,6);
    return `<div class="card">
      <div class="card-title">📊 Inventory Summary</div>
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(110px,1fr));gap:10px;margin-bottom:14px">
        <div style="background:linear-gradient(135deg,var(--t1B3A6B,#1B3A6B),var(--t2E5FA3,#2E5FA3));color:white;border-radius:12px;padding:12px"><div style="font-size:11px;opacity:0.8">TOTAL DEVICES</div><div style="font-size:22px;font-weight:700">${devices.length}</div></div>
        <div style="background:linear-gradient(135deg,#2E7D32,#43A047);color:white;border-radius:12px;padding:12px"><div style="font-size:11px;opacity:0.8">ACTIVE</div><div style="font-size:22px;font-weight:700">${byStatus["Active"]||0}</div></div>
        <div style="background:linear-gradient(135deg,#E65100,#FB8C00);color:white;border-radius:12px;padding:12px"><div style="font-size:11px;opacity:0.8">WARRANTY ≤90d</div><div style="font-size:22px;font-weight:700">${expiring.length}</div></div>
        <div style="background:linear-gradient(135deg,#C62828,#E53935);color:white;border-radius:12px;padding:12px"><div style="font-size:11px;opacity:0.8">EXPIRED</div><div style="font-size:22px;font-weight:700">${expired.length}</div></div>
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:14px">
        <div>
          <div style="font-size:12px;font-weight:700;color:var(--t03308B,#03308B);margin-bottom:6px">By Status</div>
          ${Object.keys(byStatus).sort((a,b)=>byStatus[b]-byStatus[a]).map(s=>`<div style="display:flex;justify-content:space-between;padding:4px 0;border-bottom:1px solid #f0f0f0;font-size:12px"><span>${deviceStatusBadge(s)}</span><strong>${byStatus[s]}</strong></div>`).join("")}
        </div>
        <div>
          <div style="font-size:12px;font-weight:700;color:#6A1B9A;margin-bottom:6px">Top Vendors</div>
          ${topVendors.map(v=>`<div style="display:flex;justify-content:space-between;padding:4px 0;border-bottom:1px solid #f0f0f0;font-size:12px"><span>${escapeHtml(v)}</span><strong>${byVendor[v]}</strong></div>`).join("")}
        </div>
      </div>
    </div>`;
  })()}`+`
    <div class="form-grid">
      <div class="field"><label>Serial Number <span class="req">*</span></label>
        <div style="display:flex;gap:6px"><input style="flex:1" value="${escapeHtml(deviceForm.serialNumber)}" oninput="window.deviceForm.serialNumber=this.value" placeholder="e.g. FOC1234X5YZ" ${_devSerialSet()?'disabled style="background:#f0f0f0"':''}>${_devSerialSet()?'':'<button type="button" onclick="openScanner(v=>{window.deviceForm.serialNumber=v;render();})" title="Scan barcode" style="background:var(--t03308B,#03308B);color:var(--acc,#C9A84C);border:none;border-radius:8px;width:42px;cursor:pointer;font-size:18px">📷</button>'}</div></div>
      <div class="field"><label>Device Name</label>
        <input value="${escapeHtml(deviceForm.deviceName)}" oninput="window.deviceForm.deviceName=this.value" placeholder="e.g. Core Switch"></div>
      <div class="field"><label>Device Code</label>
        <input value="${escapeHtml(deviceForm.deviceCode)}" oninput="window.deviceForm.deviceCode=this.value" placeholder="e.g. DEV-001"></div>

      <div class="field"><label>📁 Project</label>
        <select onchange="window.deviceForm.project=this.value;window.deviceForm.projectCode='';window.deviceForm.area='';window.deviceForm.site='';render()">
          <option value="">— Select —</option>
          ${allProjects.map(p=>`<option value="${escapeHtml(p)}" ${p===deviceForm.project?"selected":""}>${escapeHtml(p)}</option>`).join("")}
        </select></div>
      <div class="field"><label>🔖 Project Code</label>
        <select onchange="window.deviceForm.projectCode=this.value" ${projCodes.length===0?'disabled':''}>
          <option value="">${projCodes.length?'— Select —':'No codes (add in Projects 🗺️)'}</option>
          ${projCodes.map(c=>`<option value="${escapeHtml(c)}" ${c===deviceForm.projectCode?"selected":""}>${escapeHtml(c)}</option>`).join("")}
        </select></div>
      <div class="field"><label>🗺️ Area</label>
        <select onchange="window.deviceForm.area=this.value;window.deviceForm.site='';render()" ${projAreas.length===0?'disabled':''}>
          <option value="">${projAreas.length?'— Select —':'No areas'}</option>
          ${projAreas.map(a=>`<option value="${escapeHtml(a.name)}" ${a.name===deviceForm.area?"selected":""}>${escapeHtml(a.name)}</option>`).join("")}
        </select></div>
      <div class="field"><label>📍 Site</label>
        <select onchange="window.deviceForm.site=this.value" ${areaSites.length===0?'disabled':''}>
          <option value="">${areaSites.length?'— Select —':'Pick area first'}</option>
          ${areaSites.map(s=>`<option value="${escapeHtml(s.name)}" ${s.name===deviceForm.site?"selected":""}>${escapeHtml(s.name)}</option>`).join("")}
        </select></div>

      <div class="field"><label>🌐 IP Address</label>
        <input value="${escapeHtml(deviceForm.ipAddress)}" oninput="window.deviceForm.ipAddress=this.value" placeholder="e.g. 192.168.1.1"></div>
      <div class="field"><label>🏭 Vendor</label>
        <input value="${escapeHtml(deviceForm.vendor)}" oninput="window.deviceForm.vendor=this.value" placeholder="e.g. Cisco"></div>
      <div class="field"><label>📱 Model</label>
        <input value="${escapeHtml(deviceForm.model)}" oninput="window.deviceForm.model=this.value" placeholder="e.g. Catalyst 9300"></div>
      <div class="field"><label>🧩 System</label>
        ${(state.systemTypes||[]).length
          ?`<select onchange="window.deviceForm.system=this.value">
              <option value="">— Not set —</option>
              ${(state.systemTypes||[]).slice().sort((x,y)=>(x.order||0)-(y.order||0)).map(s=>`<option ${deviceForm.system===s.name?"selected":""}>${escapeHtml(s.name)}</option>`).join("")}
            </select>`
          :`<input value="${escapeHtml(deviceForm.system||"")}" oninput="window.deviceForm.system=this.value" placeholder="e.g. CCTV — manage the list in Technical Classifications">`}
      </div>
      <div class="field"><label>📅 Installation Date</label>
        <input type="date" value="${escapeHtml(deviceForm.installDate)}" onchange="window.deviceForm.installDate=this.value"></div>
      <div class="field"><label>🛡️ Warranty Expiration</label>
        <input type="date" value="${escapeHtml(deviceForm.warrantyExp)}" onchange="window.deviceForm.warrantyExp=this.value"></div>
      <div class="field"><label>🔗 Stack</label>
        <input value="${escapeHtml(deviceForm.stack)}" oninput="window.deviceForm.stack=this.value" placeholder="e.g. Stack-1"></div>
      <div class="field"><label>🔘 Device Status</label>
        <select onchange="window.deviceForm.status=this.value">
          ${DEVICE_STATUSES.map(s=>`<option value="${escapeHtml(s)}" ${s===deviceForm.status?"selected":""}>${escapeHtml(s)}</option>`).join("")}
        </select></div>
    </div>
    <div class="btn-row">
      <button class="btn btn-primary" onclick="saveDevice()">${deviceEditId?"Update Device":"Add Device"}</button>
      ${deviceEditId?`<button class="btn btn-ghost" onclick="cancelDevice()">Cancel</button>`:""}
    </div>
  </div>`;
  if(av==="devices") h += `

  <!-- Device list with filters -->
  <div class="card">
    <div class="filter-row">
      <span class="card-title" style="margin:0">Devices</span>
      <span class="count-pill">${shown.length}</span>
      <div style="display:flex;gap:6px;margin-left:auto;flex-wrap:wrap">
        <input value="${escapeHtml(assetSearch)}" oninput="assetSearchSet(this.value)" placeholder="🔍 Serial, name, IP, model..." style="padding:6px 10px;border:1px solid var(--line);border-radius:8px;font-size:12px;min-width:160px">
        <select onchange="window.assetFilterProject=this.value;render()" style="padding:6px 10px;border:1px solid var(--line);border-radius:8px;font-size:12px">
          <option value="">All Projects</option>
          ${allProjects.map(p=>`<option value="${escapeHtml(p)}" ${p===assetFilterProject?"selected":""}>${escapeHtml(p)}</option>`).join("")}
        </select>
        <select onchange="window.assetFilterWarranty=this.value;render()" style="padding:6px 10px;border:1px solid ${assetFilterWarranty?'#E65100':'var(--line)'};border-radius:8px;font-size:12px;font-weight:${assetFilterWarranty?'800':'400'};color:${assetFilterWarranty?'#E65100':'inherit'}">
          <option value="">🛡️ All Warranty</option>
          <option value="expired" ${assetFilterWarranty==="expired"?"selected":""}>❌ Expired</option>
          <option value="soon30" ${assetFilterWarranty==="soon30"?"selected":""}>⏳ Expiring ≤ 30 days</option>
        </select>
        <select onchange="window.assetFilterStatus=this.value;render()" style="padding:6px 10px;border:1px solid var(--line);border-radius:8px;font-size:12px">
          <option value="">All Status</option>
          ${DEVICE_STATUSES.map(s=>`<option value="${escapeHtml(s)}" ${s===assetFilterStatus?"selected":""}>${escapeHtml(s)}</option>`).join("")}
        </select>
      </div>
    </div>
    ${shown.length===0?`<div class="empty empty2"><span class="e-ic">📟</span><div class="e-t">No devices here</div><div class="e-m">Adjust the filters above — or register your first device with the form</div></div>`:`
    ${(()=>{
      // Count how many of the currently shown devices are selected
      const shownIds = shown.map(d=>d.id);
      const selShown = shownIds.filter(id=>selectedDevices.has(id));
      if(selShown.length===0) return "";
      return `<div style="display:flex;align-items:center;justify-content:space-between;gap:10px;background:#FFF3E0;border:1px solid #FFB74D;border-radius:12px;padding:10px 14px;margin-bottom:10px;flex-wrap:wrap">
        <span style="font-size:13px;font-weight:700;color:#E65100">✓ ${selShown.length} device(s) selected</span>
        <div style="display:flex;gap:6px">
          <button class="btn btn-sm" style="background:var(--card);border:1px solid #FFB74D;color:#E65100;font-weight:700" onclick="clearDeviceSelection()">Clear</button>
          <button class="btn btn-sm btn-danger" style="font-weight:700" onclick="deleteSelectedDevices()">${ICN.del} Delete Selected (${selShown.length})</button>
        </div>
      </div>`;
    })()}
    <div style="display:flex;justify-content:flex-end;gap:6px;flex-wrap:wrap;margin-bottom:8px">
      <button class="btn btn-sm btn-secondary" style="font-weight:700;font-size:11px" onclick="scanDeviceLabel()" title="Scan a device's QR label to open it">\u{1F4F7} Scan label</button>
      ${(()=>{ const nSel=shown.filter(d=>selectedDevices.has(d.id)).length;
        return `<button class="btn btn-sm" style="background:var(--t0F2347,#0F2347);color:var(--acc,#C9A84C);border:none;font-weight:700;font-size:11px" onclick="printDeviceLabels('${nSel?"selected":"shown"}')" title="Print QR stickers (A4, 21 per sheet) for the selected devices, or for all the devices shown">\u{1F3F7}️ QR labels (${nSel||shown.length})</button>`; })()}
      <button class="btn btn-sm" style="background:#FFEBEE;border:1px solid #EF9A9A;color:#C62828;font-weight:700;font-size:11px" onclick="deleteAllShownDevices()" title="Delete all devices currently shown by the filters">${ICN.del} Delete All Shown (${shown.length})</button>
    </div>
    <div style="overflow-x:auto">
      <table class="data-table rsp">
        <thead><tr>
          <th style="width:36px;text-align:center"><input type="checkbox" ${shown.length>0 && shown.every(d=>selectedDevices.has(d.id))?'checked':''} onchange="toggleSelectAllDevices(this.checked)" style="cursor:pointer;width:16px;height:16px" title="Select all shown"></th>
          <th>Serial</th><th>Name</th><th>Project</th><th>Site</th><th>IP</th><th>Model</th><th>Status</th><th></th>
        </tr></thead>
        <tbody>
          ${listSlice("assets",shown).map(d=>`<tr style="${selectedDevices.has(d.id)?'background:#FFF8E1':''}">
            <td class="rsp-check" style="text-align:center"><input type="checkbox" ${selectedDevices.has(d.id)?'checked':''} onchange="toggleDeviceSelect('${d.id}')" style="cursor:pointer;width:16px;height:16px"></td>
            <td data-l="Serial" style="font-weight:700;color:var(--t03308B,#03308B);font-size:12px">${escapeHtml(d.serialNumber||"—")}</td>
            <td data-l="Name" style="font-size:12px">${escapeHtml(d.deviceName||"—")}</td>
            <td data-l="Project" style="font-size:12px">${escapeHtml(d.project||"—")}${d.projectCode?`<br><span style="font-size:9px;color:#888">${escapeHtml(d.projectCode)}</span>`:''}</td>
            <td data-l="Site" style="font-size:12px">${escapeHtml(d.site||"—")}${d.area?`<br><span style="font-size:9px;color:#888">${escapeHtml(d.area)}</span>`:''}</td>
            <td data-l="IP" style="font-size:11px;font-family:monospace">${escapeHtml(d.ipAddress||"—")}</td>
            <td data-l="Model" style="font-size:12px">${escapeHtml(d.model||"—")}</td>
            <td data-l="Status">${deviceStatusBadge(d.status)}</td>
            <td class="rsp-actions">
              <button class="btn btn-sm" style="background:#1F8C86;color:#fff;border:none" title="Device timeline" onclick="openDeviceTimeline('${d.id}')">${ICN.hist}</button>
              <button aria-label="Edit" class="btn btn-sm btn-secondary" onclick="editDevice('${d.id}')">${ICN.edit}</button>
              <button aria-label="Delete" class="btn btn-sm btn-danger" onclick="delDevice('${d.id}')">${ICN.del}</button>
            </td>
          </tr>`).join("")}
        </tbody>
      </table>
    </div>
    ${listMoreBar("assets",shown.length)}`}
  </div>`;
  return h;
}

function deviceStatusBadge(status){
  const map = {
    "Active":"#E8F5E9|#2E7D32", "Inactive":"#FFEBEE|#C62828",
    "Faulty":"#FFF3E0|#E65100", "Under Repair":"#FFF8E1|#F57F17",
    "Decommissioned":"#ECEFF1|#546E7A", "Spare":"#E3F2FD|#1565C0"
  };
  const [bg,fg] = (map[status]||"#F5F5F5|#666").split("|");
  return `<span style="background:${bg};color:${fg};padding:3px 8px;border-radius:12px;font-size:10px;font-weight:700;white-space:nowrap">${escapeHtml(status||"—")}</span>`;
}

// v342: a device made from a drawing has no serial until it is installed. The
// box was locked for every existing device, so that serial could never be
// typed, and "Serial Number is required" then refused every other change too.
function _devSerialSet(){
  const d = deviceEditId && (state.devices||[]).find(x=>x.id===deviceEditId);
  return !!(d && String(d.serialNumber||"").trim());
}
async function saveDevice(){
  if(!canManageAssets()) return toast("You need the Assets permission for this");
  const serial = (deviceForm.serialNumber||"").trim();
  const stored = deviceEditId ? (state.devices||[]).find(d=>d.id===deviceEditId) : null;
  if(!serial && (!stored || _devSerialSet())) return toast("Serial Number is required");

  // Uniqueness check: no two devices with the same serial (except self when editing)
  const dup = serial && (state.devices||[]).find(d=>(d.serialNumber||"").toLowerCase()===serial.toLowerCase() && d.id!==deviceEditId);
  if(dup) return toast("⚠ A device with this Serial Number already exists");

  const data = {
    serialNumber: serial,
    deviceName: deviceForm.deviceName||"",
    deviceCode: deviceForm.deviceCode||"",
    project: deviceForm.project||"",
    projectCode: deviceForm.projectCode||"",
    area: deviceForm.area||"",
    site: deviceForm.site||"",
    ipAddress: deviceForm.ipAddress||"",
    vendor: deviceForm.vendor||"",
    model: deviceForm.model||"",
    system: deviceForm.system||"",
    installDate: deviceForm.installDate||"",
    warrantyExp: deviceForm.warrantyExp||"",
    stack: deviceForm.stack||"",
    status: deviceForm.status||"Active",
    updatedAt: new Date().toISOString(),
  };

  const wasEdit = !!deviceEditId;
  // v342: keep what this form does not show (the link to its drawing, when it was added)
  const {brand, warrantyEnd, ...keep} = _withoutId(stored) || {createdAt: data.updatedAt};
  if(!(await fbSave("devices", editMerge("devices", {...keep, ...data, id: deviceEditId||undefined})))) return;
  toast(wasEdit?"Device updated ✓":"Device added ✓");
  if(wasEdit) window._assetView = "devices";   // finished editing — back to the list
  deviceForm = blankDevice();
  deviceEditId = null; render();   // v347: with no or a weak signal nothing else redrew it: the old words stayed on the screen over an empty form
}
function editDevice(id){
  const d = (state.devices||[]).find(x=>x.id===id);
  if(d){
    deviceForm = {...blankDevice(), ...d, vendor: devVendor(d), installDate: toDateStr(d.installDate), warrantyExp: devWarranty(d)};
    deviceEditId = id; editOpened("devices", d, deviceForm);
    window._assetView = "summary";  // ← the device form actually lives in this segment (v114 aimed at "manage" by mistake)
    render(); window.scrollTo(0,0);
  }
}
async function delDevice(id){
  if(!canManageAssets()) return toast("You need the Assets permission for this");
  const d = (state.devices||[]).find(x=>x.id===id);
  if(!await uiConfirm(`Delete device "${d?.serialNumber||''}"?`)) return;
  if(await fbDelete("devices", id)) toast("Device deleted");
}
function cancelDevice(){ deviceForm = blankDevice(); deviceEditId = null; window._assetView = "devices"; render(); }

// ── Multi-select + bulk delete ──
// Recompute the currently filtered/shown devices (mirror of the logic in renderAssets)
function _shownDevices(){
  let shown = (state.devices||[]).slice();
  if(assetFilterProject) shown = shown.filter(d=>d.project===assetFilterProject);
  if(assetFilterStatus) shown = shown.filter(d=>(d.status||"")===assetFilterStatus);
  if(assetFilterWarranty) shown = shown.filter(d=>{
    const left=devWarrantyLeft(d); if(left===null) return false;
    return assetFilterWarranty==="expired" ? left<0 : (left>=0 && left<=30);
  });
  if(assetSearch){
    const q = assetSearch.toLowerCase();
    shown = shown.filter(d=>
      (d.serialNumber||"").toLowerCase().includes(q) ||
      (d.deviceName||"").toLowerCase().includes(q) ||
      (d.ipAddress||"").toLowerCase().includes(q) ||
      (d.model||"").toLowerCase().includes(q) ||
      (d.site||"").toLowerCase().includes(q)
    );
  }
  return shown;
}
window.toggleDeviceSelect = function(id){
  if(selectedDevices.has(id)) selectedDevices.delete(id); else selectedDevices.add(id);
  render();
};
window.toggleSelectAllDevices = function(checked){
  const shown = _shownDevices();
  if(checked){ shown.forEach(d=>selectedDevices.add(d.id)); }
  else { shown.forEach(d=>selectedDevices.delete(d.id)); }
  render();
};
window.clearDeviceSelection = function(){ selectedDevices.clear(); render(); };

async function _bulkDeleteDevices(ids, label){
  if(!canManageAssets()) return toast("You need the Assets permission for this");
  if(ids.length===0) return toast("Nothing selected");
  if(bulkBusy("devices-delete")) return toast("Already working on it, please wait");
  // Strong confirmation: must type the exact count to proceed
  const typed = await uiPrompt(`⚠ You are about to delete ${ids.length} device(s) — ${label}.\n\nThey stay in the Recycle Bin for 30 days.\n\nType the number ${ids.length} to confirm:`);
  if(typed === null) return;                       // cancelled
  if(_digitsAscii(typed).trim() !== String(ids.length)){ return toast("Confirmation did not match — nothing deleted"); }       // v347: typed in Arabic digits too
  toast(`Deleting ${ids.length} device(s)...`);
  const r = await runBulk("devices-delete", ids, id => bulkMust(fbDelete("devices", id)), "Deleting");
  if(!r) return;
  selectedDevices.clear();
  toast(`✓ Deleted ${r.done} device(s)` + (r.failed ? ` · ${r.failed} failed, try again` : ""));
}
window.deleteSelectedDevices = function(){
  const shown = _shownDevices().map(d=>d.id);
  const ids = shown.filter(id=>selectedDevices.has(id));   // only selected among shown
  _bulkDeleteDevices(ids, "the selected devices");
};
window.deleteAllShownDevices = function(){
  const ids = _shownDevices().map(d=>d.id);
  const scope = (assetFilterProject||assetFilterStatus||assetFilterWarranty||assetSearch) ? "all devices matching the current filters" : "ALL devices";
  _bulkDeleteDevices(ids, scope);
};

Object.assign(window,{saveDevice,editDevice,delDevice,cancelDevice,renderAssets});
Object.defineProperty(window,'deviceForm',{get:()=>deviceForm,set:v=>deviceForm=v,configurable:true});
Object.defineProperty(window,'assetSearch',{get:()=>assetSearch,set:v=>assetSearch=v,configurable:true});
Object.defineProperty(window,'assetFilterProject',{get:()=>assetFilterProject,set:v=>assetFilterProject=v,configurable:true});
Object.defineProperty(window,'assetFilterStatus',{get:()=>assetFilterStatus,set:v=>assetFilterStatus=v,configurable:true});




// ═══════════════════════════════════════════════════════════════════════
//  BARCODE / QR SCANNER — fills a serial field from the device camera.
//  Uses @zxing/library (loaded in index.html). Fails gracefully if absent.
// ═══════════════════════════════════════════════════════════════════════
let _zxReader=null, _zxControls=null, _zxDevices=[], _zxIdx=0, _zxTrack=null;
// Two consecutive identical reads are required before a value is accepted. A
// single frame of a barcode at an angle decodes wrongly often enough that
// trusting the first hit is how a scanner "reads the wrong code" \u2014 which is
// exactly the symptom reported.
let _zxLast="", _zxHits=0;
const SCAN_CONFIRM = 2;

// Restricting the format set is the single biggest accuracy win. Trying every
// symbology on every frame is slow AND invites false positives from noise in
// the image; asset labels only ever use this handful.
function _zxHints(){
  try{
    const F=ZXing.BarcodeFormat, H=ZXing.DecodeHintType;
    const h=new Map();
    h.set(H.POSSIBLE_FORMATS,[
      F.EAN_13, F.EAN_8, F.UPC_A, F.UPC_E,
      F.CODE_128, F.CODE_39, F.CODE_93, F.ITF, F.CODABAR,
      F.QR_CODE, F.DATA_MATRIX, F.AZTEC, F.PDF_417,
    ]);
    h.set(H.TRY_HARDER, true);          // spend more effort per frame
    return h;
  }catch(e){ return null; }
}
// Hints must be applied in BOTH places. The constructor argument is honoured by
// some builds and quietly ignored by others (its second parameter is the scan
// interval, so a mistyped call silently loses the formats), while the reader
// also exposes setHints(). Doing both is the only reliable way to be certain a
// linear format is actually enabled \u2014 without it the reader still finds QR
// codes, because QR needs no format hint, which is exactly the "reads QR only"
// symptom.
// decodeFromCanvas() on BrowserMultiFormatReader routes through browser-level
// helpers that assume they own a video element. Going straight to the core
// MultiFormatReader with a luminance source is stateless, faster, and is the
// documented way to decode an arbitrary image.
function _zxDecodeCanvas(reader, canvas){
  try{
    const src = new ZXing.HTMLCanvasElementLuminanceSource(canvas);
    const bmp = new ZXing.BinaryBitmap(new ZXing.HybridBinarizer(src));
    return reader.decode(bmp);
  }catch(e){
    // Fall back to the browser wrapper if this build does not expose the core
    // classes under those names.
    if(reader.decodeFromCanvas) return reader.decodeFromCanvas(canvas);
    throw e;
  }
}

function _zxCoreReader(){
  try{
    const r = new ZXing.MultiFormatReader();
    const h = _zxHints();
    if(h && r.setHints) r.setHints(h);
    return r;
  }catch(e){ return null; }
}

function _zxNewReader(){
  const hints=_zxHints();
  let r;
  try{ r = hints ? new ZXing.BrowserMultiFormatReader(hints, 300)
                 : new ZXing.BrowserMultiFormatReader(); }
  catch(e){ r = new ZXing.BrowserMultiFormatReader(); }
  try{ if(hints && typeof r.setHints==="function") r.setHints(hints); }catch(e){}
  try{ if(hints && r.reader && typeof r.reader.setHints==="function") r.reader.setHints(hints); }catch(e){}
  return r;
}

// A 1-D barcode is only found when the reader's scan lines cross the BARS. The
// library sweeps horizontal lines, so a label photographed sideways \u2014 which is
// how a barcode printed along a box edge is usually held \u2014 is invisible to it
// no matter how sharp the picture is. Rotating the frame and trying again costs
// one canvas draw and turns those failures into reads.
function _zxTryRotations(canvas){
  const out=[];
  const w=canvas.width, h=canvas.height;
  out.push(canvas);
  [90,270].forEach(deg=>{
    try{
      const c2=document.createElement("canvas");
      c2.width=h; c2.height=w;
      const x=c2.getContext("2d");
      x.translate(h/2, w/2);
      x.rotate(deg*Math.PI/180);
      x.drawImage(canvas, -w/2, -h/2);
      out.push(c2);
    }catch(e){}
  });
  return out;
}

let _scanRun=0;   // v347: closed while the camera was still opening, it stayed on behind the closed window
window.openScanner=function(targetSetter){
  window._scanTarget=targetSetter;
  _zxLast=""; _zxHits=0;
  let ov=document.getElementById('scanOv');
  if(!ov){ov=document.createElement('div');ov.id='scanOv';document.body.appendChild(ov);}
  ov.innerHTML=`<div class="scan-box">
    <div class="scan-hd"><span>\u{1F4F7} Scan barcode / QR</span><button aria-label="Close" class="al-x" onclick="closeScanner()">${ICN.x}</button></div>
    <div class="scan-vidwrap"><video id="scanVid" playsinline muted autoplay></video><div class="scan-frame"></div></div>
    <div class="scan-hint" id="scanHint">Point the camera at the device barcode\u2026</div>
    <div style="display:flex;gap:6px;padding:8px 14px 0;flex-wrap:wrap">
      <button class="btn btn-sm btn-secondary" id="scanTorch" onclick="scanToggleTorch()" style="display:none">\u{1F526} Light</button>
      <button class="btn btn-sm btn-secondary" id="scanSwap"  onclick="scanSwapCamera()" style="display:none">\u{1F504} Camera</button>
      <input type="range" id="scanZoom" oninput="scanSetZoom(this.value)" style="display:none;flex:1;min-width:110px;accent-color:var(--acc,#C9A84C)" title="Zoom">
      <label class="btn btn-sm btn-secondary" style="margin-right:auto;cursor:pointer">
        \u{1F5BC}\uFE0F From photo
        <input type="file" accept="image/*" style="display:none" onchange="scanFromImage(this)">
      </label>
    </div>
    <div class="scan-ft"><input id="scanManual" placeholder="\u2026or type it manually"><button class="btn btn-sm" style="background:var(--t03308B,#03308B);color:var(--acc,#C9A84C);border:none;font-weight:700" onclick="scanManualApply()">Use</button></div>
  </div>`;
  ov.classList.add('open');
  startScan();
};

async function startScan(){
  const run=++_scanRun, gone=()=>run!==_scanRun;
  const hint=document.getElementById('scanHint');
  const say=(m,c)=>{ if(hint){ hint.textContent=m; hint.style.color=c||""; } };
  if(typeof ZXing==="undefined"){
    say("Preparing the scanner\u2026");
    try{ await loadLib("ZXing"); }catch(e){}
    if(gone()) return;
  }
  if(typeof ZXing==="undefined"){
    say("Scanner library not on this device yet \u2014 connect once, or use \u{1F5BC}\uFE0F From photo / type the code below.", "#C62828");
    return;
  }
  try{
    _zxReader=_zxNewReader();
    // Enumerate cameras and prefer a REAR one. Passing null used to let the
    // browser pick, and on a phone that is usually the selfie camera \u2014 which
    // cannot focus on a label held at arm's length.
    let deviceId=null;
    try{
      const all=await ZXing.BrowserCodeReader.listVideoInputDevices();
      _zxDevices=all||[];
      const back=_zxDevices.find(d=>/back|rear|environment|arri|\u062e\u0644\u0641/i.test(d.label||""));
      const pick=back||_zxDevices[_zxDevices.length-1]||null;   // last is usually the main rear lens
      _zxIdx=pick?_zxDevices.indexOf(pick):0;
      deviceId=pick?pick.deviceId:null;
      const sw=document.getElementById('scanSwap');
      if(sw && _zxDevices.length>1) sw.style.display="";
    }catch(e){ /* enumeration can fail before permission is granted */ }

    if(gone()) return;
    const constraints={ video: deviceId
      ? { deviceId:{exact:deviceId}, width:{ideal:1920}, height:{ideal:1080},
          focusMode:"continuous", advanced:[{focusMode:"continuous"}] }
      : { facingMode:{ideal:"environment"}, width:{ideal:1920}, height:{ideal:1080},
          focusMode:"continuous", advanced:[{focusMode:"continuous"}] } };

    // Open the camera WITHOUT starting the library's own decode loop. Running
    // it alongside our frame loop meant two decoders competing for the same
    // video element and the same reader state, and the library's loop only ever
    // decoded the raw centre of the frame anyway — which is what our sweep
    // replaces. One decoder, one source of truth.
    const stream = await navigator.mediaDevices.getUserMedia(constraints);
    if(gone()){ stream.getTracks().forEach(t=>t.stop()); return; }
    const vid = document.getElementById('scanVid');
    vid.srcObject = stream;
    vid.setAttribute('playsinline','true');
    try{ await vid.play(); }catch(e){}
    if(gone()) return;                      // closing it has stopped the tracks
    _zxControls = {stop:()=>{ try{ stream.getTracks().forEach(t=>t.stop()); }catch(e){} }};
    _zxAfterStart(say);
  }catch(e){
    if(gone()) return;
    // Older builds lack decodeFromConstraints; fall back to the device API.
    try{
      _zxControls = await _zxReader.decodeFromVideoDevice(
        (_zxDevices[_zxIdx]||{}).deviceId || null, 'scanVid',
        (result)=>{ if(result) _zxCandidate(result.getText()); });
      _zxAfterStart(say);
    }catch(e2){
      say("Camera unavailable: "+(e2&&e2.message||e2)+" \u2014 use \u{1F5BC}\uFE0F From photo or type it below.", "#C62828");
    }
  }
}
// A second, independent decode loop that grabs frames from the <video> and runs
// them through the reader ourselves — upright, then rotated 90° and 270°.
// It exists because the library's built-in loop decodes only the frame as-is:
// a QR code is orientation-independent so it always worked, while a linear
// barcode held sideways never did. This loop is what makes the two behave the
// same. It stops the moment a code is confirmed.
let _zxLoop=null, _zxRunning=false;
// Why an uploaded photo worked while the live camera did not, given that both
// go through the same decoder:
//   1. A photo is a still. A live frame carries motion blur, and blur destroys
//      the thin white gaps a linear barcode depends on long before it troubles
//      a QR code — which is precisely why QR always worked.
//   2. Sampling every 420 ms discarded roughly nine frames in ten, so the few
//      genuinely sharp frames were usually the ones missed.
//   3. The photo path downscales to 1600 px; this loop decoded the raw frame,
//      where sensor noise between bars reads as false edges.
// The loop below addresses all three: it runs on every animation frame,
// normalises the size the way the photo path does, and stretches the contrast
// so the bars survive the camera pipeline's compression.
// A fixed centre crop was the remaining fault. Cropping 92% x 62% of the frame
// assumes the label sits in the middle, and in practice it rarely does: a box
// held in one hand lands high or low, and the barcode then falls OUTSIDE the
// region being decoded. The reader was working perfectly on a patch of carpet.
//
// This version sweeps several regions each pass — the whole frame, the middle
// band, and a tight centre box — so wherever the label happens to sit, one of
// them contains it. The tight box also acts as a digital zoom, which is what
// blurred bars need: enlarging a small region recovers edges that are lost when
// the same detail is squeezed into a downscaled full frame.
const _ZX_REGIONS = [
  {x:0.02, y:0.02, w:0.96, h:0.96, z:1},   // almost the whole frame
  {x:0.04, y:0.22, w:0.92, h:0.56, z:1},   // the band the guide box marks
  {x:0.18, y:0.30, w:0.64, h:0.40, z:2},   // tight centre, magnified
  {x:0.04, y:0.04, w:0.92, h:0.44, z:1},   // upper half — the usual miss
  {x:0.04, y:0.52, w:0.92, h:0.44, z:1},   // lower half
];
function _zxStartFrameLoop(){
  if(_zxRunning) return;
  _zxRunning = true;
  // Prefer the stateless core reader; fall back to the browser wrapper.
  const core=_zxCoreReader();
  const wrap=_zxNewReader();
  const decode=(canvas)=> core ? _zxDecodeCanvas(core, canvas) : wrap.decodeFromCanvas(canvas);
  const cv=document.createElement("canvas");
  let busy=false, last=0, pass=0;
  const tick=()=>{
    // The run flag is separate from the frame handle on purpose: a handle can
    // legitimately be 0, and the first callback may fire before the assignment
    // that stores it has completed. Testing the handle made the loop stop dead
    // in exactly those cases.
    if(!_zxRunning) return;
    _zxLoop=requestAnimationFrame(tick);
    const now=Date.now();
    if(busy || now-last < 90) return;
    last=now; busy=true;
    try{
      const v=document.getElementById("scanVid");
      if(!v || !v.videoWidth || v.readyState<2){ busy=false; return; }
      const vw=v.videoWidth, vh=v.videoHeight;
      // One region per pass, cycling through them. Decoding all five on every
      // frame would starve the UI; rotating through covers them all in well
      // under a second while the camera keeps a smooth preview.
      const R=_ZX_REGIONS[pass % _ZX_REGIONS.length]; pass++;
      // Show that work is happening. A scanner that fails silently gives the
      // user nothing to act on; a rising count proves frames are being read and
      // points at focus or distance rather than at a broken decoder.
      if(pass % 10 === 0){
        const hint=document.getElementById("scanHint");
        if(hint && !_zxHits) hint.textContent =
          `Searching\u2026 ${pass} frames scanned. Move closer, or use \u{1F526} / \u{1F5BC}\uFE0F From photo.`;
      }
      const sx=Math.round(vw*R.x), sy=Math.round(vh*R.y);
      const sw2=Math.round(vw*R.w), sh=Math.round(vh*R.h);
      // Magnify small regions instead of shrinking them: a 1280 px working
      // width applied to a narrow crop is a genuine optical-style zoom.
      const target=Math.min(1600, Math.round(sw2*R.z));
      const scale=target/sw2;
      cv.width=Math.round(sw2*scale); cv.height=Math.round(sh*scale);
      const ctx=cv.getContext("2d", {willReadFrequently:true});
      ctx.imageSmoothingEnabled=false;      // keep bar edges hard when scaling up
      ctx.drawImage(v, sx, sy, sw2, sh, 0, 0, cv.width, cv.height);
      _zxBoost(ctx, cv);
      for(const canvas of _zxTryRotations(cv)){
        try{
          const res=decode(canvas);
          if(res && res.getText() && _zxPlausible(res)){
            busy=false; _zxCandidate(res.getText(), _zxFormatOf(res)); return;
          }
          }catch(e){
          // NotFoundException is the normal "no code in this region" result.
          // Anything else is a real fault and must not be swallowed, which is
          // precisely how a stale variable reference hid here before.
          const n=(e && (e.name||e.constructor&&e.constructor.name))||"";
          if(!/NotFound|Checksum|FormatException/i.test(n) && !/not\s*found/i.test(String(e&&e.message||"")))
            console.warn("scanner decode fault:", e);
        }
        finally{ try{ if(core && core.reset) core.reset(); }catch(e2){} }
      }
    }catch(e){ console.warn("scanner frame fault:", e); }
    busy=false;
  };
  _zxLoop=requestAnimationFrame(tick);
}
// Grey-scale and stretch the contrast. A camera frame of a printed label is
// rarely pure black on pure white — it is dark grey on light grey, and the
// decoder's own thresholding can miss that boundary. Pushing the histogram to
// the extremes makes the bar edges unambiguous.
function _zxFormatOf(res){
  try{
    const f=res.getBarcodeFormat && res.getBarcodeFormat();
    if(f==null) return "";
    const F=ZXing.BarcodeFormat;
    for(const k in F){ if(F[k]===f) return k; }
    return String(f);
  }catch(e){ return ""; }
}
// A misread is worse than no read: it writes the wrong serial onto an asset.
// CODE_39 and ITF in particular will "decode" ordinary printed text from a
// blurry frame — which is how the serial number printed beside the barcode
// ended up being captured. Two cheap structural checks reject nearly all of
// those: the retail symbologies carry a mandatory check digit, and ITF always
// encodes an even number of digits.
function _zxCheckDigitOK(txt, fmt){
  const d=String(txt||"").replace(/\D/g,"");
  const want={EAN_13:13, UPC_A:12, EAN_8:8}[fmt];
  if(!want) return true;                       // no check digit defined
  if(d.length!==want) return false;
  const digits=d.split("").map(Number);
  const check=digits.pop();
  let sum=0;
  // Weights alternate 3/1 counting from the right of the payload.
  for(let i=digits.length-1, w=3; i>=0; i--, w=(w===3?1:3)) sum+=digits[i]*w;
  return ((10 - (sum%10)) % 10) === check;
}
function _zxPlausible(res){
  const txt=String(res.getText()||"").trim();
  if(txt.length<4) return false;               // nothing real is this short
  const fmt=_zxFormatOf(res);
  if(fmt==="ITF" && (txt.replace(/\D/g,"").length % 2)!==0) return false;
  return _zxCheckDigitOK(txt, fmt);
}

function _zxBoost(ctx, cv){
  try{
    const img=ctx.getImageData(0,0,cv.width,cv.height);
    const d=img.data;
    let lo=255, hi=0;
    for(let i=0;i<d.length;i+=16){          // sample, do not walk every pixel
      const g=(d[i]*0.299 + d[i+1]*0.587 + d[i+2]*0.114)|0;
      if(g<lo) lo=g;
      if(g>hi) hi=g;
    }
    const span=Math.max(1, hi-lo);
    if(span>=230) return;                    // already high contrast
    for(let i=0;i<d.length;i+=4){
      let g=(d[i]*0.299 + d[i+1]*0.587 + d[i+2]*0.114 - lo) * 255 / span;
      g = g<0?0 : g>255?255 : g;
      d[i]=d[i+1]=d[i+2]=g;
    }
    ctx.putImageData(img,0,0);
  }catch(e){ /* tainted canvas or unsupported: decode the frame as it is */ }
}
function _zxStopFrameLoop(){
  _zxRunning = false;
  if(_zxLoop!=null){ try{ cancelAnimationFrame(_zxLoop); }catch(e){} _zxLoop=null; }
}

// Torch is only offered when the hardware actually reports it.
function _zxAfterStart(say){
  _zxStartFrameLoop();
  say("Fill the guide box with the barcode, about 10\u201315 cm away. Any angle works \u2014 use \u{1F526} in poor light, or \u{1F5BC}\uFE0F From photo if the bars stay soft.");
  setTimeout(()=>{
    try{
      const v=document.getElementById('scanVid');
      const s=v && v.srcObject;
      _zxTrack = s ? (s.getVideoTracks()||[])[0] : null;
      const caps = _zxTrack && _zxTrack.getCapabilities ? _zxTrack.getCapabilities() : null;
      if(caps && caps.torch){ const b=document.getElementById('scanTorch'); if(b) b.style.display=""; }
      // Hardware zoom beats any amount of software cropping, because it uses
      // real photosites rather than interpolating them. Many phones now default
      // to an ultra-wide rear lens that simply cannot focus on a small label at
      // arm's length; a modest zoom pushes past that.
      if(caps && caps.zoom){
        const lo=caps.zoom.min||1, hi=caps.zoom.max||1;
        const want=Math.min(hi, Math.max(lo, lo*2));
        if(want>lo){
          _zxTrack.applyConstraints({advanced:[{zoom:want}]}).catch(()=>{});
          window._zxZoom={lo, hi, cur:want};
          const zb=document.getElementById('scanZoom');
          if(zb && hi>lo){ zb.style.display=""; zb.min=lo; zb.max=hi;
            zb.step=(hi-lo)/20; zb.value=want; }
        }
      }
      // Focus the middle of the frame, where the guide box is, instead of
      // whatever the camera decides is interesting.
      try{
        if(caps && caps.focusMode && caps.focusMode.includes("continuous")){
          _zxTrack.applyConstraints({advanced:[
            {focusMode:"continuous"},
            ...(caps.pointsOfInterest?[{pointsOfInterest:[{x:0.5,y:0.5}]}]:[])
          ]}).catch(()=>{});
        }
      }catch(e){}
      if(caps && caps.focusMode && caps.focusMode.includes("continuous")){
        _zxTrack.applyConstraints({advanced:[{focusMode:"continuous"}]}).catch(()=>{});
      }
    }catch(e){}
  }, 700);
}
window.scanToggleTorch=function(){
  if(!_zxTrack) return;
  const on=!window._zxTorchOn;
  _zxTrack.applyConstraints({advanced:[{torch:on}]})
    .then(()=>{ window._zxTorchOn=on;
      const b=document.getElementById('scanTorch'); if(b) b.textContent=on?"\u{1F526} Light on":"\u{1F526} Light"; })
    .catch(()=>toast("This camera has no controllable light"));
};
window.scanSetZoom=function(v){
  if(!_zxTrack) return;
  const z=Number(v);
  if(!isFinite(z)) return;
  _zxTrack.applyConstraints({advanced:[{zoom:z}]}).catch(()=>{});
  if(window._zxZoom) window._zxZoom.cur=z;
};
window.scanSwapCamera=async function(){
  if(_zxDevices.length<2) return;
  _zxIdx=(_zxIdx+1)%_zxDevices.length;
  try{ if(_zxControls&&_zxControls.stop) _zxControls.stop(); else if(_zxReader&&_zxReader.reset) _zxReader.reset(); }catch(e){}
  _zxLast=""; _zxHits=0;
  const d=_zxDevices[_zxIdx];
  const hint=document.getElementById('scanHint');
  if(hint) hint.textContent="Switching camera\u2026";
  try{
    _zxControls=await _zxReader.decodeFromVideoDevice(d.deviceId,'scanVid',
      (result)=>{ if(result) _zxCandidate(result.getText()); });
    if(hint) hint.textContent=(d.label||"Camera")+" \u2014 hold steady\u2026";
  }catch(e){ if(hint){hint.textContent="Could not switch camera."; hint.style.color="#C62828";} }
};

// A photo is often easier than a live frame: the user can steady the shot,
// zoom, and use the flash. It also rescues the case where the camera cannot be
// opened at all.
window.scanFromImage=async function(input){
  const f=input && input.files && input.files[0];
  if(!f) return;
  const hint=document.getElementById('scanHint');
  const say=(m,c)=>{ if(hint){ hint.textContent=m; hint.style.color=c||""; } };
  if(typeof ZXing==="undefined"){ say("Preparing the scanner\u2026"); try{ await loadLib("ZXing"); }catch(e){} }
  if(typeof ZXing==="undefined") return say("Scanner library not on this device yet \u2014 connect once and it is saved for good.", "#C62828");
  say("Reading the photo\u2026");
  let url;
  try{
    url=URL.createObjectURL(f);
    const reader=_zxNewReader();
    let res=null;
    try{ res=await reader.decodeFromImageUrl(url); }
    catch(e){
      // Same story as the live frame: a sideways label needs the image turned.
      try{ res=await _zxDecodeRotated(url, reader); }catch(e0){ res=null; }
      if(res && res.getText()){ applyScan(res.getText(), "photo"); return; }
      // Second pass: re-decode a downscaled copy. A 12-megapixel photo often
      // fails where a 1600px version succeeds, because the bars are cleaner
      // once the sensor noise has been averaged away.
      try{ res=await _zxDecodeResized(url, reader); }catch(e2){ res=null; }
    }
    if(res && res.getText()){ applyScan(res.getText(), "photo"); }
    else say("No code found in that photo \u2014 try filling the frame with the barcode, or type it below.", "#E65100");
  }catch(e){
    say("Could not read that photo \u2014 type the code below.", "#C62828");
  }finally{
    try{ if(url) URL.revokeObjectURL(url); }catch(e){}
    try{ input.value=""; }catch(e){}
  }
};
// Load the photo, draw it at each orientation, and decode whichever works.
function _zxDecodeRotated(url, reader){
  return new Promise((resolve,reject)=>{
    const img=new Image();
    img.onload=()=>{
      try{
        const max=1600;
        const s=Math.min(1, max/Math.max(img.naturalWidth||1, img.naturalHeight||1));
        const cv=document.createElement("canvas");
        cv.width=Math.round((img.naturalWidth||max)*s);
        cv.height=Math.round((img.naturalHeight||max)*s);
        cv.getContext("2d").drawImage(img,0,0,cv.width,cv.height);
        for(const canvas of _zxTryRotations(cv)){
          try{
            const core=_zxCoreReader();
            const res=core ? _zxDecodeCanvas(core, canvas) : reader.decodeFromCanvas(canvas);
            // Same structural verification as the live path: a photo can be
            // misread just as easily as a frame.
            if(res && res.getText() && _zxPlausible(res)) return resolve(res);
          }catch(e){}
        }
        reject(new Error("not found in any orientation"));
      }catch(e){ reject(e); }
    };
    img.onerror=reject;
    img.src=url;
  });
}

function _zxDecodeResized(url, reader){
  return new Promise((resolve,reject)=>{
    const img=new Image();
    img.onload=()=>{
      try{
        const max=1600;
        const s=Math.min(1, max/Math.max(img.naturalWidth||1, img.naturalHeight||1));
        const cv=document.createElement('canvas');
        cv.width=Math.round((img.naturalWidth||max)*s);
        cv.height=Math.round((img.naturalHeight||max)*s);
        const cx=cv.getContext('2d');
        cx.drawImage(img,0,0,cv.width,cv.height);
        reader.decodeFromImageUrl(cv.toDataURL('image/png')).then(resolve).catch(reject);
      }catch(e){ reject(e); }
    };
    img.onerror=reject;
    img.src=url;
  });
}

// Confirmation gate: the same text must arrive twice in a row.
function _zxCandidate(txt, fmt){
  const t=String(txt||"").trim();
  if(!t) return;
  // The same text AND the same symbology twice. A blurred frame that briefly
  // decodes printed text almost never yields the identical string twice.
  const key=t+"|"+(fmt||"");
  if(key===_zxLast){ _zxHits++; } else { _zxLast=key; _zxHits=1; }
  const hint=document.getElementById('scanHint');
  if(_zxHits<SCAN_CONFIRM){
    if(hint){ hint.textContent=`Reading \u2026 ${t}${fmt?" ("+fmt.replace(/_/g,"-")+")":""}`; hint.style.color="#8F6E22"; }
    return;
  }
  applyScan(t, "camera", fmt);
}

function applyScan(txt, how, fmt){
  const t=String(txt||"").trim();
  if(!t) return;
  _zxStopFrameLoop();
  try{ if(navigator.vibrate) navigator.vibrate(60); }catch(e){}
  // v325: a Girêk device label carries a link (?dev=<id>), not the serial.
  const _lid=(typeof devIdFromText==="function")?devIdFromText(t):"";
  const linkDev=_lid?(state.devices||[]).find(d=>String(d.id)===String(_lid)):null;
  const target=window._scanTarget;
  const _dq=!target&&typeof dwQrRead==="function"?dwQrRead(t):null;      // v355: the code of a printed drawing
  if(_dq){ closeScanner(); dwQrTake(_dq); return; }      // v375: opens it at once
  if(target) target(linkDev ? String(linkDev.serialNumber||linkDev.deviceCode||t) : t);
  // Tell the user immediately whether this code is already on the register.
  // Scanning a known label and being dropped into a blank "new device" form is
  // how duplicate asset records get created in the field.
  const hit=linkDev||(state.devices||[]).find(d=>{
    const s=String(d.serialNumber||"").trim().toLowerCase();
    const c2=String(d.deviceCode||"").trim().toLowerCase();
    const k=t.toLowerCase();
    return (s&&s===k) || (c2&&c2===k);
  });
  closeScanner();
  // Scanned with no field waiting for it ("Scan label"): open the device.
  if(!target){
    if(hit && !isClient()){ window._scanMatchId=hit.id; openProfile("device", hit.id); return; }
    if(_lid){ window._scanMatchId=null; toast("This label's device is not on the register (it may have been deleted)"); return; }
  }
  if(hit){
    toast(`\u2713 Matched: ${hit.deviceName||hit.serialNumber||t}`);
    window._scanMatchId = hit.id;
  }else{
    window._scanMatchId = null;
    toast(`Scanned${how==="photo"?" from photo":""}${fmt?" ["+fmt.replace(/_/g,"-")+"]":""}: ${t} \u2014 not on the register yet`);
  }
}

window.scanManualApply=function(){ const v=(document.getElementById('scanManual')||{}).value; if(v&&v.trim()) applyScan(v.trim()); };
window.closeScanner=function(){
  _scanRun++;
  // Release everything the scanner opened. A camera track left running keeps
  // the phone's indicator lit and drains the battery long after the sheet has
  // gone, and the torch stays on.
  try{ if(window._zxTorchOn && _zxTrack){ _zxTrack.applyConstraints({advanced:[{torch:false}]}).catch(()=>{}); } }catch(e){}
  window._zxTorchOn=false;
  try{ if(_zxControls && _zxControls.stop) _zxControls.stop(); }catch(e){}
  try{ if(_zxReader && _zxReader.reset) _zxReader.reset(); }catch(e){}
  try{
    const v=document.getElementById('scanVid');
    const s=v && v.srcObject;
    if(s && s.getTracks) s.getTracks().forEach(t=>{ try{ t.stop(); }catch(e){} });
    if(v) v.srcObject=null;
  }catch(e){}
  _zxStopFrameLoop();
  _zxReader=null; _zxControls=null; _zxTrack=null; _zxLast=""; _zxHits=0;
  const ov=document.getElementById('scanOv'); if(ov)ov.classList.remove('open');
  render();
};

Object.defineProperty(window,'assetFilterWarranty',{get:()=>assetFilterWarranty,set:v=>assetFilterWarranty=v});

// ═══════════════════════════════════════════════════════════════════════
//  PREVENTIVE MAINTENANCE v2 — hierarchical scope + project filter
//  A schedule can target: whole Project (by name/code) › Area › Site › Device.
//  Devices are always identified by SERIAL + MODEL (as in Assets) so
//  identical names can never be confused.
//  + DEVICE TIMELINE — the full life story of any asset.
// ═══════════════════════════════════════════════════════════════════════
let pmForm=null, pmEditId=null, pmProjFilter="";
// ── Live link: Daily Log ⇄ Maintenance ──
function _isPMCode(c){ return String(c||"").trim().toLowerCase()==="preventive maintenance"; }
// Multi-scope normalizers (v123): schedules may target SEVERAL areas/sites.
// Legacy schedules with single `area`/`site` strings read as one-element arrays.
function _pmAreasOf(s){ return (Array.isArray(s.areas)&&s.areas.length)?s.areas:(s.area?[s.area]:[]); }
function _pmSitesOf(s){ return (Array.isArray(s.sites)&&s.sites.length)?s.sites:(s.site?[s.site]:[]); }
function _pmPlaces(r,f){ const l=placeList(r,f), one=String((r&&r[f])||"").trim(); return l.length?l:(one?[one]:[]); }
function _pmScopeMatch(s,r){
  // v342: a visit to several areas or sites keeps them in a list; the text
  // field reads "Tower A, Tower B", which matched no schedule, so one visit to
  // both never closed the round it was made for.
  const want=(s.project||"").trim();
  if(want ? !hasProject(r,want) : !!(r.project||"").trim()) return false;
  if(s.deviceSerial && r.deviceSerial!==s.deviceSerial) return false;
  const A=_pmAreasOf(s), S=_pmSitesOf(s), rA=_pmPlaces(r,"area"), rS=_pmPlaces(r,"site");
  if(S.length && !S.some(x=>rS.includes(x))) return false;
  if(A.length && !A.some(x=>rA.includes(x))) return false;
  return !(s.system && _pmSysFit(s,r)<0);
}
// v370: a visit whose category (or device) names one system closed the round of
// another system of the same project, whichever was due first: the Access Control
// visit moved the CCTV check three months on. 1: the same system, -1: another
// one, 0: nothing is said about it (category "Maintenance", a schedule without one).
function _pmSysFit(s,r){
  if(s.deviceSerial) return 0;                      // the device itself has matched
  const id=n=>{ const e=elvSubForName(n); return e?e.id:""; }, low=n=>String(n||"").trim().toLowerCase(), a=low(s.system);
  if(!a) return 0;
  if([r.system,r.taskCategory,r.taskSubcategory].some(n=>low(n)===a)) return 1;
  const dev=r.deviceSerial?(state.devices||[]).find(d=>d.serialNumber===r.deviceSerial):null;
  const k=id(s.system), v=id(r.system)||id(r.taskCategory)||id(r.taskSubcategory)||(dev?id(dev.system):"");
  return !k||!v ? 0 : k===v ? 1 : -1;
}
// v370: the rounds done are the record of the maintenance (PM Report, client page).
// Only the last 20 were kept: a weekly check lost its first rounds after five months.
function _pmHist(list){
  let L=list.slice(0,500);
  while(L.length>20 && JSON.stringify(L).length>400000) L=L.slice(0,Math.floor(L.length*0.8));   // one record holds 1 MB
  return L;
}
// Sessions logged since the round started (after lastDone)
function pmOpenSessions(s){
  return (state.daily||[]).filter(r=>_isPMCode(r.projectCode)&&_pmScopeMatch(s,r)&&(!s.lastDone||String(r.date)>String(s.lastDone)));
}
// The "units" a round must cover before the due date renews:
// sites if the schedule targets sites, else areas, else a single implicit unit.
function _pmUnitsOf(s){ const S=_pmSitesOf(s); if(S.length) return S; const A=_pmAreasOf(s); if(A.length) return A; return []; }
function _pmUnitsOfRec(s,rec){ const u=_pmUnitsOf(s); return _pmPlaces(rec, _pmSitesOf(s).length ? "site" : "area").filter(x=>u.includes(x)); }
function _pmRoundDone(s){ const u=_pmUnitsOf(s); return (s.roundDone||[]).filter(x=>u.includes(x)); }

// Called from Daily Log after saving a PM-coded entry
window.pmOnDailySaved=function(rec,isFinal,isNew){
  try{
    const cands=(state.pmSchedules||[]).filter(s=>s.active!==false&&_pmScopeMatch(s,rec));
    if(!cands.length){ if(isFinal) setTimeout(()=>toast("⚠ No matching maintenance schedule for this scope"),400); return; }
    const score=s=>(s.deviceSerial?8:0)+(_pmSitesOf(s).length?4:0)+(_pmAreasOf(s).length?2:0)+1+(_pmSysFit(s,rec)>0?0.5:0);    // most specific wins; v370: then the one of the visit's system
    const s=cands.sort((x,y)=>score(y)-score(x)||pmNextDue(x).localeCompare(pmNextDue(y)))[0];
    if(!isFinal && s.lastDone && String(rec.date||"")<=String(s.lastDone)) return;   // v342: a crew mate's entry of a round already closed starts nothing
    let sessions=pmOpenSessions(s).length; if(sessions<1) sessions=1;   // local snapshot may lag by one
    // v342: work dated on or before the day the last round closed belongs to
    // that round. Re-saving an old final entry (a typo fixed) moved the due date
    // back by months, and logging the entry offered after "Done" ticked the
    // first site of the NEXT round. It is kept in the history, nothing else moves.
    if(isFinal && s.lastDone && String(rec.date||today())<=String(s.lastDone)){
      const d=rec.date||today(), h=s.history||[];
      if(isNew && !h.some(x=>x.date===d)){
        const by=(state.profile&&(state.profile.name||state.profile.email))||"";
        fbSave("pmSchedules",{...s, history:_pmHist([...h,{date:d,by,sessions:1}].sort((x,y)=>String(y.date).localeCompare(String(x.date))))});
      }
      if(isNew) setTimeout(()=>toast(`🛠 ${s.title}: this round was closed on ${fmtDate(s.lastDone)} — next due stays ${fmtDate(pmNextDue(s))}`),400);
      return;
    }
    if(isFinal){
      const units=_pmUnitsOf(s);
      if(units.length>1){
        // MULTI-SITE round: this final entry completes ONE unit only.
        // The due date renews ONLY when every unit is complete.
        const u=_pmUnitsOfRec(s,rec);
        const done=[...new Set([..._pmRoundDone(s), ...u])];
        if(done.length>=units.length){
          _pmCloseRound(s, rec.date||today(), sessions, units);
        } else {
          fbSave("pmSchedules",{...s, roundDone:done});
          const left=units.filter(x=>!done.includes(x));
          setTimeout(()=>toast(`📍 ${u.join(", ")} complete — ${done.length}/${units.length} sites done. Remaining: ${left.join(", ")}. Due date renews when ALL are complete.`),400);
        }
      } else {
        _pmCloseRound(s, rec.date||today(), sessions);
      }
      return;
    }
    const started=(sessions===1&&isNew);
    setTimeout(()=>toast(started?`🛠 Maintenance STARTED — ${s.title}`:`🛠 Maintenance session #${sessions} — ${s.title}`),400);
  }catch(e){}
};
async function _pmCloseRound(s,endDate,sessions,units){
  const by=(state.profile&&(state.profile.name||state.profile.email))||"";
  const entry={date:endDate,by,sessions,...(units&&units.length?{sites:units}:{})};
  const history=_pmHist([entry,...(s.history||[])]);
  if(!(await fbSave("pmSchedules",{...s,lastDone:endDate,history,roundDone:[]}))) return;
  const scope=units&&units.length>1?` · all ${units.length} sites`:"";
  setTimeout(()=>toast(`🏁 ${s.title}: round closed${scope} — ${sessions} session(s) · next due ${fmtDate(_pmAddDays(endDate,s.freqDays))}`),400);
}
const _pmProgBadge=(s)=>{const n=pmOpenSessions(s).length;
  let h=n?` <span style="font-size:9px;background:var(--t1B2C45,#1B2C45);color:var(--t8FB4E8,#8FB4E8);padding:1px 7px;border-radius:8px;font-weight:700;vertical-align:1px">⏳ IN PROGRESS · ${n}</span>`:"";
  const units=_pmUnitsOf(s), done=_pmRoundDone(s);
  if(units.length>1&&done.length) h+=` <span title="${escapeHtml(`${done.join(", ")} complete — remaining: ${units.filter(x=>!done.includes(x)).join(", ")}`)}" style="font-size:9px;background:#E8F5E9;color:#2E7D32;padding:1px 7px;border-radius:8px;font-weight:700;vertical-align:1px">📍 ${done.length}/${units.length} SITES</span>`;
  return h;};

// A YYYY-MM-DD string is a calendar date, not an instant. new Date(ds) parses it
// as UTC midnight while getFullYear/getMonth/getDate read the LOCAL clock, so
// west of Greenwich the answer landed a day early. Stay in UTC end to end.
function _pmAddDays(ds,n){
  const d=new Date(String(ds)+"T00:00:00Z");
  if(isNaN(d)) return ds;
  d.setUTCDate(d.getUTCDate()+Number(n||0));
  return d.toISOString().slice(0,10);
}
function pmNextDue(s){ return s.lastDone ? _pmAddDays(s.lastDone, s.freqDays) : (s.startDate || today()); }
function pmDaysLeft(s){ return Math.floor((new Date(pmNextDue(s)) - new Date(today()))/864e5); }
function pmStatusCounts(list){
  const act=(list||state.pmSchedules||[]).filter(s=>s.active!==false);
  let overdue=0, soon=0;
  act.forEach(s=>{ const d=pmDaysLeft(s); if(d<0)overdue++; else if(d<=7)soon++; });
  return {overdue, soon, total:act.length};
}
// Device label — ALWAYS serial + name + model (matches Assets identity)
function _pmDevLabel(d){
  return `SN:${d.serialNumber||"—"} · ${d.deviceName||"Device"}${d.model?` · ${d.model}`:""}${d.site?` · ${d.site}`:""}`;
}
function _pmProjCodes(name){
  const p=(state.projects||[]).find(x=>(x.name||"").trim()===(name||"").trim());
  return (p&&Array.isArray(p.codes)&&p.codes.length)?p.codes:[];
}
function _pmTargetLabel(s){
  const parts=[];
  // NOTE: PM has no "project code" (work-stream/contract) of its own — it always
  // targets the whole project (or a narrower Area/Site/Device below it). Showing
  // one of the project's Daily-Log codes here was misleading (looked like PM was
  // scoped to just that one work-stream, when it applies to the entire project).
  if(s.project) parts.push(s.project + (s.system?` [${s.system}]`:""));
  const _A=_pmAreasOf(s), _S=_pmSitesOf(s);
  if(_A.length) parts.push(_A.length>2?`${_A.length} areas`:_A.join(" + "));
  if(_S.length) parts.push(_S.length>2?`${_S.length} sites`:_S.join(" + "));
  if(s.deviceSerial){
    const d=(state.devices||[]).find(x=>x.serialNumber===s.deviceSerial);
    parts.push(d?`${d.deviceName||"Device"} (SN:${s.deviceSerial}${d.model?` · ${d.model}`:""})`:`SN:${s.deviceSerial}`);
  }
  return parts.length?parts.join(" › "):"General";
}
function renderMaintenance(){
  if(pmForm) placeFixEdit("pmSchedules", pmForm);   // v343
  if(!(isAdmin()||hasCap("canMaintenance"))) return `<div class="card"><div class="empty">Admin only.</div></div>`;
  if(!pmForm) pmForm={title:"",project:"",areas:[],sites:[],deviceSerial:"",system:"",freqDays:90,startDate:today(),dateMode:"done",notes:""};
  const all=(state.pmSchedules||[]).slice().sort((a,b)=>pmNextDue(a).localeCompare(pmNextDue(b)));
  const list = pmProjFilter ? all.filter(s=>(s.project||"")===pmProjFilter) : all;
  const act=list.filter(s=>s.active!==false);
  const overdue=act.filter(s=>pmDaysLeft(s)<0);
  const soon=act.filter(s=>{const d=pmDaysLeft(s);return d>=0&&d<=7;});
  const gc=pmStatusCounts(list);

  // ── cascading options for the form ──
  const projSel=(state.projects||[]).slice().sort((a,b)=>(a.name||"").localeCompare(b.name||""));
  const selProj=projSel.find(p=>(p.name||"").trim()===(pmForm.project||"").trim());
  const areas=selProj?getProjectAreas(selProj).filter(a=>a.active!==false):[];
  const selAreas=areas.filter(a=>(pmForm.areas||[]).includes(a.name));
  const sites=selAreas.flatMap(a=>(a.sites||[]).filter(x=>x.active!==false).map(x=>({...x,_area:a.name})));
  let devPool=(state.devices||[]);
  if(pmForm.project) devPool=devPool.filter(d=>(d.project||"").trim()===(pmForm.project||"").trim());
  if((pmForm.sites||[]).length) devPool=devPool.filter(d=>(pmForm.sites||[]).includes(d.site||""));
  else if((pmForm.areas||[]).length) devPool=devPool.filter(d=>(pmForm.areas||[]).includes(d.area||""));
  devPool=devPool.slice().sort((a,b)=>(a.serialNumber||"").localeCompare(b.serialNumber||""));
  // v347: a device with no serial yet (made from a drawing) cannot be named on a
  // schedule or an incident: it stood as chosen in place of "No specific device".
  const devOpts=devPool.map(d=>!d.serialNumber?`<option value="" disabled>${escapeHtml(_pmDevLabel(d))} (add its serial first)</option>`:`<option value="${escapeHtml(d.serialNumber||"")}" ${pmForm.deviceSerial===(d.serialNumber||"")?"selected":""}>${escapeHtml(_pmDevLabel(d))}${!pmForm.project?` — ${escapeHtml(d.project||"")}`:""}</option>`).join("");

  // ── project filter options (projects that have schedules) ──
  const projsWithPM=[...new Set(all.map(s=>s.project).filter(Boolean))].sort();

  const dueRow=(s)=>{const dl=pmDaysLeft(s);const od=dl<0;
    return `<div class="pm-due ${od?'od':'sn'}">
      <div style="flex:1;min-width:0">
        <div style="font-weight:700;font-size:13px;color:var(--text)">${od?'🔴':'🟠'} ${escapeHtml(s.title)}${_pmProgBadge(s)}</div>
        <div style="font-size:11px;color:var(--muted)">${escapeHtml(_pmTargetLabel(s))} · due ${fmtDate(pmNextDue(s))} · <strong style="color:${od?statusColor("overdue"):'#E65100'}">${od?Math.abs(dl)+"d overdue":(dl===0?"today":"in "+dl+"d")}</strong></div>
      </div>
      <button class="btn btn-sm" style="background:#2E7D32;color:#fff;border:none;font-weight:700" onclick="markPMDone('${s.id}')">${ICN.check} Done</button>
    </div>
    ${(()=>{const u=_pmUnitsOf(s); if(u.length<2) return "";
      const dn=_pmRoundDone(s);
      return `<div style="padding:2px 12px 10px;margin-top:-6px">
        <div style="font-size:10px;color:var(--muted);font-weight:700;letter-spacing:.4px;margin-bottom:5px">SITE PROGRESS — tap to mark complete (${dn.length}/${u.length})</div>
        <div style="display:flex;gap:5px;flex-wrap:wrap">
          ${u.map(x=>{const on=dn.includes(x);
            return `<button type="button" class="btn btn-sm ${on?"":"btn-secondary"}" style="${on?"background:#2E7D32;color:#fff;border:none;":""}font-weight:700;font-size:11px" onclick="pmToggleUnitDone('${s.id}',${jsArg(x)})">${on?"✓ ":""}${escapeHtml(x)}</button>`;}).join("")}
        </div></div>`;})()}`;};

  // grouped table (by site/area) when a project is selected — professional detail view
  const tableRows=(rows)=>rows.map(s=>{
    const dl=pmDaysLeft(s), off=s.active===false;
    const col=off?'var(--muted)':dl<0?'#C62828':dl<=7?'#E65100':'#2E7D32';
    return `<tr style="${off?'opacity:.5':''}">
      <td data-l="Title" style="font-weight:700">${escapeHtml(s.title)}${_pmProgBadge(s)}</td>
      <td data-l="Target" style="font-size:11px">${escapeHtml(_pmTargetLabel(s))}</td>
      <td data-l="Every">${s.freqDays}d</td>
      <td data-l="Last done" style="font-size:11px">${s.lastDone?fmtDate(s.lastDone):'—'}</td>
      <td data-l="Next due" style="font-weight:700;color:${col}">${fmtDate(pmNextDue(s))}${off?' (paused)':dl<0?` · ${Math.abs(dl)}d late`:''}</td>
      <td class="rsp-actions">
        <button class="btn btn-sm" style="background:#2E7D32;color:#fff;border:none" title="Mark done today" onclick="markPMDone('${s.id}')">${ICN.check}</button>
        ${!isAdmin()?"":`<button aria-label="Edit" class="btn btn-sm btn-secondary" onclick="editPM('${s.id}')">${ICN.edit}</button>
        <button class="btn btn-sm" style="background:${off?'var(--t2E5FA3,#2E5FA3)':'var(--t8496AC,#8496AC)'};color:#fff;border:none" title="${off?'Resume':'Pause'}" onclick="togglePM('${s.id}')">${off?ICN.play:ICN.pause}</button>
        <button aria-label="Delete" class="btn btn-sm btn-danger" onclick="delPM('${s.id}')">${ICN.del}</button>`}
      </td></tr>`;}).join("");
  let tableBody;
  if(pmProjFilter){
    const groups={};
    list.forEach(s=>{const _S=_pmSitesOf(s),_A=_pmAreasOf(s);const k=_S.length?( _S.length>1?`${_S.length} sites`:_S[0]):(_A.length?(_A.length>1?`${_A.length} areas`:_A[0]):"Project-wide");(groups[k]=groups[k]||[]).push(s);});
    tableBody=Object.entries(groups).map(([g,rows])=>
      `<tr><td colspan="6" style="background:var(--line);font-weight:700;font-size:11px;letter-spacing:.5px;padding:6px 10px">📍 ${escapeHtml(g)} · ${rows.length}</td></tr>`+tableRows(rows)
    ).join("");
  } else tableBody=tableRows(list);

  return `
  <div class="card" style="background:linear-gradient(135deg,var(--t1B3A6B,#1B3A6B),var(--t2E5FA3,#2E5FA3));border:none;color:#fff">
    <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px">
      <div><div style="font-size:16px;font-weight:700">🛠️ Preventive Maintenance</div>
      <div style="font-size:11px;opacity:.75;margin-top:2px">Project › Area › Site › Device — schedule at any level</div></div>
      <div style="display:flex;gap:14px;text-align:center">
        <div><div style="font-size:18px;font-weight:700;color:${gc.overdue?'#FF9B9B':'var(--acc,#C9A84C)'}">${gc.overdue}</div><div style="font-size:9px;opacity:.8">OVERDUE</div></div>
        <div><div style="font-size:18px;font-weight:700;color:#F0D68A">${gc.soon}</div><div style="font-size:9px;opacity:.8">≤ 7 DAYS</div></div>
        <div><div style="font-size:18px;font-weight:700">${gc.total}</div><div style="font-size:9px;opacity:.8">ACTIVE</div></div>
      </div>
    </div>
  </div>

  ${projsWithPM.length?`<div class="card" style="padding:12px 16px">
    <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">
      <span style="font-size:12px;font-weight:700;color:var(--muted)">🔎 PROJECT FILTER</span>
      <select onchange="window.pmProjFilter=this.value;render()" style="flex:1;min-width:180px;padding:8px 12px;border:1.5px solid ${pmProjFilter?'var(--acc,#C9A84C)':'var(--line)'};border-radius:8px;font-weight:${pmProjFilter?'800':'400'}">
        <option value="">— All projects —</option>
        ${projsWithPM.map(p=>`<option value="${escapeHtml(p)}" ${pmProjFilter===p?"selected":""}>${escapeHtml(p)}</option>`).join("")}
      </select>
      ${pmProjFilter?`<button class="btn btn-sm" style="background:#C62828;color:#fff;border:none;font-weight:700" onclick="window.pmProjFilter='';render()">${ICN.x} Clear</button>`:""}
    </div>
    ${pmProjFilter?`<div style="margin-top:10px;padding:10px 14px;background:linear-gradient(135deg,var(--t1B3A6B,#1B3A6B),var(--t2E5FA3,#2E5FA3));border-radius:12px;color:#fff;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px">
      <div><div style="font-weight:700;font-size:14px">📁 ${escapeHtml(pmProjFilter)}</div>
</div>
      <div style="font-size:11px;opacity:.85">${list.length} schedule(s) · ${overdue.length} overdue · ${(state.devices||[]).filter(d=>(d.project||"").trim()===pmProjFilter).length} devices in project</div>
    </div>`:""}
  </div>`:""}

  ${(overdue.length||soon.length)?`<div class="card" style="border-left:4px solid ${overdue.length?statusColor("overdue"):'#E65100'}">
    <div class="card-title">⏰ Due now${pmProjFilter?` — ${escapeHtml(pmProjFilter)}`:""}</div>${overdue.map(dueRow).join("")}${soon.map(dueRow).join("")}
  </div>`:''}

  ${!isAdmin()?"":`<div class="card">
    <div class="sec-hdr">${pmEditId?"Edit":"Add"} Maintenance Schedule</div>
    <div class="form-grid">
      <div class="field" style="grid-column:1/-1"><label>Title <span class="req">*</span></label>
        <input value="${escapeHtml(pmForm.title)}" oninput="window.pmForm.title=this.value" placeholder="e.g. CCTV cameras cleaning & focus check"></div>
      <div class="field"><label>📁 Project <span style="font-size:10px;color:var(--muted)">(empty = general task)</span></label>
        <select onchange="window.pmForm.project=this.value;window.pmForm.areas=[];window.pmForm.sites=[];window.pmForm.deviceSerial='';render()">
          <option value="">— General / company-wide —</option>
          ${projSel.map(p=>{const n=(p.name||"").trim();return `<option value="${escapeHtml(n)}" ${n===(pmForm.project||"").trim()?"selected":""}>${escapeHtml(n)}</option>`}).join("")}
        </select></div>
      <div class="field"><label>🧩 System <span style="font-size:10px;color:var(--muted)">(optional — e.g. CCTV)</span></label>
        ${(state.systemTypes||[]).length?`<select onchange="window.pmForm.system=this.value">
            <option value="">— Whole project / N-A —</option>
            ${(state.systemTypes||[]).slice().sort((x,y)=>(x.order||0)-(y.order||0)).map(s=>`<option ${pmForm.system===s.name?"selected":""}>${escapeHtml(s.name)}</option>`).join("")}
          </select>`
        :`<input value="${escapeHtml(pmForm.system||"")}" oninput="window.pmForm.system=this.value" placeholder="e.g. CCTV — manage list in Technical Classifications">`}
      </div>
      ${pmForm.project&&areas.length?`<div class="field" style="grid-column:1/-1"><label>🗺️ Areas <span style="font-size:10px;color:var(--muted)">(tap to select several — none = whole project)</span></label>
        <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:4px">
          ${areas.map(ar=>{const on=(pmForm.areas||[]).includes(ar.name);
            return `<button type="button" class="btn btn-sm ${on?"":"btn-secondary"}" style="${on?"background:var(--t1B3A6B,#1B3A6B);color:#F0D68A;border:none;":""}font-weight:700" onclick="pmToggleArea(${jsArg(ar.name)})">${on?"✓ ":""}${escapeHtml(ar.name)}</button>`;}).join("")}
        </div></div>`:""}
      ${(pmForm.areas||[]).length&&sites.length?`<div class="field" style="grid-column:1/-1"><label>📍 Sites <span style="font-size:10px;color:var(--muted)">(tap to select several — none = whole selected areas)</span></label>
        <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:4px">
          ${sites.map(x=>{const on=(pmForm.sites||[]).includes(x.name);
            return `<button type="button" class="btn btn-sm ${on?"":"btn-secondary"}" style="${on?"background:var(--t2E5FA3,#2E5FA3);color:#fff;border:none;":""}font-weight:700" onclick="pmToggleSite(${jsArg(x.name)})" title="${escapeHtml(x._area)}">${on?"✓ ":""}${escapeHtml(x.name)}</button>`;}).join("")}
        </div></div>`:""}
      <div class="field" style="grid-column:1/-1"><label>📟 Device <span style="font-size:10px;color:var(--muted)">(optional — identified by Serial + Model${pmForm.project?`, ${devPool.length} in scope`:""})</span></label>
        <select onchange="window.pmForm.deviceSerial=this.value">
          <option value="">— No specific device —</option>${devOpts}
        </select></div>
      <div class="field"><label>Repeat every <span class="req">*</span></label>
        ${(()=>{
          const presets=[["7","Week"],["14","2 Weeks"],["30","Month"],["60","2 Months"],["90","3 Months"],["120","4 Months"],["180","6 Months"],["365","Year"]];
          const isPreset=presets.some(([v])=>Number(v)===Number(pmForm.freqDays));
          const customOn=pmForm.freqCustom===true || !isPreset;
          return `<select onchange="if(this.value==='custom'){window.pmForm.freqCustom=true;}else{window.pmForm.freqCustom=false;window.pmForm.freqDays=Number(this.value);}render()">
            ${presets.map(([v,l])=>`<option value="${v}" ${!customOn&&Number(pmForm.freqDays)===Number(v)?"selected":""}>${l} (${v}d)</option>`).join("")}
            <option value="custom" ${customOn?"selected":""}>⚙ Custom…</option>
          </select>
          ${customOn?`<div style="display:flex;align-items:center;gap:8px;margin-top:8px">
            <input type="number" min="1" max="1095" value="${Number(pmForm.freqDays)||""}" placeholder="e.g. 120"
              oninput="window.pmForm.freqDays=Number(this.value)||0" onchange="render()"
              style="width:100px;padding:8px 10px;border:1.5px solid var(--acc,#C9A84C);border-radius:8px;font-weight:700;font-size:14px">
            <span style="font-size:12px;font-weight:700">days</span>
            <span style="font-size:10px;color:var(--muted)">${Number(pmForm.freqDays)>0?`≈ ${(Math.round(Number(pmForm.freqDays)/30*10)/10)} month(s)`:"enter contract interval"}</span>
          </div>`:""}`;
        })()}</div>
      <div class="field"><label>📅 Date</label>
        <input type="date" value="${pmForm.startDate}" onchange="window.pmForm.startDate=this.value"></div>
      <div class="field"><label>This date means <span class="req">*</span></label>
        <select onchange="window.pmForm.dateMode=this.value;render()">
          <option value="done" ${pmForm.dateMode!=="due"?"selected":""}>✔ Maintenance was DONE on this date</option>
          <option value="due" ${pmForm.dateMode==="due"?"selected":""}>⏳ First maintenance is DUE on this date</option>
        </select>
        <p style="font-size:11px;color:var(--muted);margin-top:4px;line-height:1.4">${pmForm.dateMode==="due"
          ?"For brand-new assets never serviced yet — the first due date is exactly this date."
          :`Next due is computed automatically: this date + interval = <strong>${fmtDate(_pmAddDays(pmForm.startDate||today(),pmForm.freqDays))}</strong>`}</p></div>
      <div class="field" style="grid-column:1/-1"><label>Notes</label>
        <input value="${escapeHtml(pmForm.notes||"")}" oninput="window.pmForm.notes=this.value" placeholder="Checklist, tools, safety notes…"></div>
    </div>
    <div style="display:flex;gap:8px;margin-top:10px">
      <button class="btn btn-primary" onclick="savePM()">${pmEditId?"Update":"Add"} Schedule</button>
      ${pmEditId?`<button class="btn btn-ghost" onclick="window.pmEditId=null;window.pmForm=null;render()">Cancel</button>`:""}
    </div>
  </div>`}

  <div class="card">
    <div class="card-title">📋 ${pmProjFilter?`Schedules — ${escapeHtml(pmProjFilter)}`:"All Schedules"} (${list.length})</div>
    ${list.length===0?`<div class="empty empty2"><span class="e-ic">🛠️</span><div class="e-t">No maintenance schedules${pmProjFilter?" for this project":""}</div><div class="e-m">${isAdmin()?"Create the first one in the form above — never miss a service again":"The admin adds them here"}</div></div>`:`
    <div class="tbl-wrap"><table class="tbl rsp">
      <thead><tr><th>Title</th><th>Target</th><th>Every</th><th>Last done</th><th>Next due</th><th></th></tr></thead>
      <tbody>${tableBody}</tbody></table></div>`}
  </div>`;
}
async function savePM(){
  if(!isAdmin()) return toast("Admin only");
  if(!String(pmForm.title||"").trim()) return toast("⚠ Title is required");   // v330: edit now keeps the System too
  if(!Number(pmForm.freqDays)) return toast("⚠ Repeat interval is required");
  const item={ ...(pmEditId?{id:pmEditId}:{}) , title:pmForm.title.trim(),
    project:pmForm.project||"", areas:(pmForm.areas||[]).slice(), sites:(pmForm.sites||[]).slice(), area:"", site:"", deviceSerial:pmForm.deviceSerial||"", system:pmForm.system||"",
    freqDays:Number(pmForm.freqDays), notes:pmForm.notes||"",
    active:true, ...(pmEditId?{}:{history:[]}) };
  const _d=pmForm.startDate||today();
  if(pmForm.dateMode==="due"){
    // brand-new asset: first due IS this date
    item.startDate=_d; item.lastDone=null;
  } else {
    // maintenance ALREADY PERFORMED on this date → next due = date + interval
    item.lastDone=_d; item.startDate="";
    if(!pmEditId) item.history=[{date:_d, by:(state.profile&&(state.profile.name||state.profile.email))||"", initial:true}];
  }
  if(pmEditId){ const old=(state.pmSchedules||[]).find(x=>x.id===pmEditId);
    if(old){ item.history=old.history||[]; item.active=old.active!==false;
      item.roundDone=(old.roundDone||[]).filter(u=>_pmUnitsOf(item).includes(u));   // keep in-flight progress across edits
      if(pmForm.dateMode==="due" && old.lastDone) item.lastDone=null;   // explicit reset to first-due
    } }
  if(!(await fbSave("pmSchedules", editMerge("pmSchedules", item)))) return;   // v342: a refused save keeps the form
  // Sync: "Preventive Maintenance" becomes a project CODE under this project,
  // so Daily Log / reports can tag work against it like any other code.
  if(item.project){
    const pr=(state.projects||[]).find(p=>(p.name||"").trim()===item.project);
    if(pr && !((pr.codes||[]).some(c=>String(c).toLowerCase()==="preventive maintenance"))){
      await projSaveMerged(pr, {areas:getProjectAreas(pr), codes:[...(pr.codes||[]),"Preventive Maintenance"]});
      toast(`🔖 "Preventive Maintenance" code added to ${pr.name}`);
    }
  }
  pmForm=null; pmEditId=null; saveToast("Schedule saved ✓"); render();
}
// Mark one site of a multi-site round complete (or undo it). Completing the
// last outstanding site closes the round and renews the due date.
window.pmToggleUnitDone=async function(id,unit){
  const s=(state.pmSchedules||[]).find(x=>x.id===id); if(!s) return;
  const units=_pmUnitsOf(s); if(units.length<2) return;
  const done=_pmRoundDone(s);
  if(done.includes(unit)){
    if(!(await fbSave("pmSchedules",{...s, roundDone:done.filter(x=>x!==unit)}))) return;   // v347: refused: fbSave has said why
    toast(`↩ ${unit} reopened`);
  } else {
    const next=[...done,unit];
    if(next.length>=units.length){
      await _pmCloseRound(s, today(), Math.max(1,pmOpenSessions(s).length), units);
    } else {
      if(!(await fbSave("pmSchedules",{...s, roundDone:next}))) return;
      toast(`📍 ${unit} complete — ${next.length}/${units.length} · remaining: ${units.filter(x=>!next.includes(x)).join(", ")}`);
    }
  }
  render();
};
window.pmToggleArea=function(name){
  const A=pmForm.areas=pmForm.areas||[];
  const i=A.indexOf(name);
  if(i>=0){ A.splice(i,1);
    // drop sites that belonged only to the removed area
    const pr=(state.projects||[]).find(p=>(p.name||"").trim()===(pmForm.project||"").trim());
    const valid=pr?getProjectAreas(pr).filter(x=>A.includes(x.name)).flatMap(x=>(x.sites||[]).map(s=>s.name)):[];
    pmForm.sites=(pmForm.sites||[]).filter(s=>valid.includes(s));
  } else A.push(name);
  pmForm.deviceSerial=""; render();
};
window.pmToggleSite=function(name){
  const S=pmForm.sites=pmForm.sites||[];
  const i=S.indexOf(name);
  if(i>=0) S.splice(i,1); else S.push(name);
  pmForm.deviceSerial=""; render();
};
function editPM(id){ const s=(state.pmSchedules||[]).find(x=>x.id===id); if(!s)return;
  editOpened("pmSchedules", s);
  const _mode = s.lastDone ? "done" : "due";
  pmEditId=id; pmForm={title:s.title||"",project:s.project||"",areas:_pmAreasOf(s).slice(),sites:_pmSitesOf(s).slice(),deviceSerial:s.deviceSerial||"",system:s.system||"",freqDays:s.freqDays,freqCustom:![7,14,30,60,90,120,180,365].includes(Number(s.freqDays)),startDate:(_mode==="done"?s.lastDone:(s.startDate||today())),dateMode:_mode,notes:s.notes||""};
  render(); window.scrollTo({top:0,behavior:'smooth'}); }
async function delPM(id){ if(!isAdmin()) return toast("Admin only");
  if(!await uiConfirm("Delete this maintenance schedule?"))return;
  if(await fbDelete("pmSchedules", id)) toast("Deleted"); render(); }
async function togglePM(id){ const s=(state.pmSchedules||[]).find(x=>x.id===id); if(!s)return;
  await fbSave("pmSchedules",{...s, active: s.active===false}); render(); }
async function markPMDone(id){
  const s=(state.pmSchedules||[]).find(x=>x.id===id); if(!s)return;
  const units=_pmUnitsOf(s);
  // v370: Done tapped a second time the same day (by two people, or to get the offer
  // of a Daily Log entry again) was kept, and counted in the PM Report, as a second round.
  const again=s.lastDone===today() && (s.history||[]).some(h=>h.date===today() && !h.initial);
  if(units.length>1 && !again){
    const left=units.filter(x=>!_pmRoundDone(s).includes(x));
    if(left.length && !await uiConfirm(`This schedule covers ${units.length} sites and ${left.length} are not marked complete yet:\n\n• ${left.join("\n• ")}\n\nMark the WHOLE round done anyway? (renews the due date for all sites)`)) return;
  }
  const by=(state.profile&&(state.profile.name||state.profile.email))||"";
  const history=_pmHist([{date:today(),by,...(units.length>1?{sites:units}:{})},...(s.history||[])]);
  if(!again && !(await fbSave("pmSchedules",{...s,lastDone:today(),history,roundDone:[]}))) return;
  toast(`✔ ${s.title} — ${again?"already marked done":"done"} today. Next due ${fmtDate(_pmAddDays(today(),s.freqDays))}`);
  // Bridge to Daily Log: offer a prefilled work entry tagged with the PM code
  if(await uiConfirm("Log a Daily Log work entry for this maintenance now?")){
    // v347: an entry open for editing was filled with this one, and Update wrote it
    // over that entry; one being written was lost. Now as dailyStartFrom does it.
    _dlParkDraft();
    if(dailyEditId){
      if(!(await uiConfirm("Leave the entry you are editing?\n\nIts changes have not been saved.", {okText:"Leave it", danger:false}))) return render();
      dailyEditId=null;
    } else if(dailyForm && _dlSetAside(dailyForm)) setTimeout(()=>toast("\u{1F4DD} Your unsaved entry is kept \u2014 Restore it from the top of the form"),900);
    clearDailyDraft(); window._draftToastShown=true; window._dailyPrefill=null;
    const dv=s.deviceSerial?(state.devices||[]).find(x=>x.serialNumber===s.deviceSerial):null;
    window._loadDeviceEdit(s.deviceSerial||"");
    window._draftSuspend=true; setTimeout(()=>{window._draftSuspend=false;},900);
    const _A=_pmAreasOf(s), _S=_pmSitesOf(s);   // v342: every area and site of the round, not only the first
    window.dailyForm={date:today(),employee:isEmployee()?state.profile.employeeName:"",
      project:s.project||(dv?dv.project:"")||"", projectCode:"Preventive Maintenance",
      area:placeText(_A)||(dv?dv.area:"")||"", site:placeText(_S)||(dv?dv.site:"")||"",
      ...(_A.length>1?{areas:_A.slice()}:{}), ...(_S.length>1?{sites:_S.slice()}:{}),
      equipment:"", deviceSerial:s.deviceSerial||"", start:"", end:"", location:"",
      workType:"", taskStatus:"", taskCategory:"", taskSubcategory:"",
      resolutionText:`${s.title} — preventive maintenance completed`, resolutionImages:[], notes:s.notes||""};
    switchTab("Daily Log");
    window.scrollTo({top:0,behavior:"smooth"});
    return;
  }
  render();
}
Object.assign(window,{savePM,editPM,delPM,togglePM,markPMDone});
Object.defineProperty(window,'pmForm',{get:()=>pmForm,set:v=>pmForm=v});
Object.defineProperty(window,'pmEditId',{get:()=>pmEditId,set:v=>pmEditId=v});
Object.defineProperty(window,'pmProjFilter',{get:()=>pmProjFilter,set:v=>pmProjFilter=v});

// ── DEVICE TIMELINE ──
window.openDeviceTimeline=function(id){
  const d=(state.devices||[]).find(x=>x.id===id); if(!d)return;
  const ev=[];
  const inst=toDateStr(d.installDate); if(inst) ev.push({date:inst,icon:"📦",t:"Installed",m:[d.site,d.project].filter(Boolean).join(" · ")});
  const wexp=devWarranty(d);
  if(wexp) ev.push({date:wexp,icon:"🛡️",t:devWarrantyLeft(d)<0?"Warranty expired":"Warranty expires",m:wexp,future:devWarrantyLeft(d)>=0});
  (state.daily||[]).filter(r=>r.deviceSerial && d.serialNumber && r.deviceSerial===d.serialNumber).forEach(r=>{
    ev.push({date:r.date,icon:"🔧",t:`Work entry ${r.entryNo?("#"+String(r.entryNo).padStart(3,"0")):""} — ${r.employee||""}`,
      m:[r.workType,r.taskStatus,(r.resolutionText||"").slice(0,70)].filter(Boolean).join(" · ")});
  });
  (state.deviceEditSuggestions||[]).filter(s=>s.deviceId===d.id).forEach(s=>{
    ev.push({date:tsDay(s.createdAt),icon:"✏️",t:`Edit suggestion (${s.status||"pending"})`,m:s.clientName||""});
  });
  (state.pmSchedules||[]).filter(p=>d.serialNumber && p.deviceSerial===d.serialNumber).forEach(p=>{
    (p.history||[]).forEach(h=>ev.push({date:h.date,icon:"🛠️",t:`Maintenance done — ${p.title}`,m:[h.by,(h.sessions?`${h.sessions} session(s)`:"")].filter(Boolean).join(" · ")}));
    if(p.active!==false) ev.push({date:pmNextDue(p),icon:"⏳",t:`Next maintenance — ${p.title}`,m:`every ${p.freqDays}d`,future:true});
  });
  ev.sort((a,b)=>String(b.date).localeCompare(String(a.date)));
  let ov=document.getElementById('dtlOv');
  if(!ov){ov=document.createElement('div');ov.id='dtlOv';document.body.appendChild(ov);
    ov.addEventListener('click',e=>{if(e.target===ov)ov.classList.remove('open');});}
  ov.innerHTML=`<div class="dtl-box">
    <div class="al-hd"><span>📜 ${escapeHtml(d.deviceName||d.model||"Device")} <span style="font-size:11px;color:var(--muted)">· SN:${escapeHtml(d.serialNumber||"—")}${d.model?` · ${escapeHtml(d.model)}`:""}</span></span>
      <button aria-label="Close" class="al-x" onclick="document.getElementById('dtlOv').classList.remove('open')">${ICN.x}</button></div>
    <div class="dtl-list">${ev.length?ev.map(e=>`<div class="dtl-it ${e.future?'fut':''}">
        <span class="dtl-dot"></span>
        <div class="dtl-body">
          <div class="dtl-t">${e.icon} ${escapeHtml(e.t)} ${e.future?'<span class="dtl-fut">upcoming</span>':''}</div>
          <div class="dtl-m">${fmtDate(e.date)}${e.m?' — '+escapeHtml(e.m):''}</div>
        </div></div>`).join(""):'<div class="al-empty" style="color:var(--muted)">No history for this device yet.</div>'}</div>
    <div class="al-ft">${ev.length} event(s) · assembled live from work logs, suggestions & maintenance</div>
  </div>`;
  ov.classList.add('open');
};

// ═══════════════════════════════════════════════════════════════════════
//  INCIDENTS — permanent register (project / system / device scoped)
//  Photos are compressed client-side (same pipeline as Daily Log) and
//  stored inline on the incident document, so they travel with backups.
// ═══════════════════════════════════════════════════════════════════════
const INC_SEVERITIES=["Low","Medium","High","Critical"];
const INC_STATUSES=["Open","Investigating","Resolved","Closed"];
const _incSevColor={Low:"#2E7D32",Medium:"#E65100",High:"#C62828",Critical:"#7B1FA2"};
// v339: incident statuses use the shared status set (statusKind/statusColor, 01-core.js).
window.incForm=null; window.incEditId=null; window.incProjFilter=""; window.incStatusFilter="";

function _blankIncident(){
  return { title:"", date:today(), time:"", project:"", area:"", site:"",
    system:"", deviceSerial:"", severity:"Medium", status:"Open",
    description:"", actionTaken:"", startDate:today(), endDate:"", photos:[], notes:"" };
}

const INC_PHOTO_CHARS=900000;   // of the 1,048,576 bytes one record may hold
// v347: preparing photos takes seconds on a phone. Save waits for them, as in the
// Daily Log; it used to log the incident without the ones not ready yet, and
// those turned up on the next incident's form.
let _incPhotoJob=null;
window.incAddPhotos=function(input){
  const files=Array.from(input.files||[]), form=incForm; input.value="";
  const p=Promise.resolve(_incPhotoJob).then(()=>_incAddPhotos(files,form)).finally(()=>{ if(_incPhotoJob===p) _incPhotoJob=null; });
  return (_incPhotoJob=p);
};
async function _incAddPhotos(files,form){
  try{
    if(!files.length || incForm!==form) return;
    form.photos=form.photos||[];
    for(const f of files){
      if(form.photos.length>=6){ toast("Max 6 photos per incident"); break; }
      // v342: the photos live inside the incident, and Firestore takes 1 MB per
      // record. Six ordinary site photos passed that and the save was refused, so
      // each photo is fitted into its share of what is left, smaller if it must be.
      const used=form.photos.reduce((n,p)=>n+String(p.data||"").length,0);
      const room=Math.max((INC_PHOTO_CHARS-used)/(6-form.photos.length), INC_PHOTO_CHARS/12);
      let b64="";
      for(const [w,q] of [[1024,0.6],[900,0.5],[760,0.45],[600,0.4]]){
        b64=await compressImage(f,w,q);
        if(b64.length<=room) break;
      }
      if(incForm!==form) return toast("⚠ The photos were not added — the incident they were for is no longer on the form");
      if(used+b64.length>INC_PHOTO_CHARS){ toast("⚠ This incident has no room for more photos (about 0.9 MB in all). Remove one first."); break; }
      form.photos.push({data:b64,sizeKB:base64SizeKB(b64),addedAt:new Date().toISOString()});
    }
    render();
  }catch(e){ toast("Photo error: "+(e.message||"failed")); }
}
window.incDelPhoto=function(i){ (incForm.photos||[]).splice(i,1); render(); };

window.saveIncident=async function(){
  if(!incForm.title)   return toast("⚠ Title is required");
  if(!incForm.project) return toast("⚠ Project is required");
  if(!incForm.date)    return toast("⚠ Incident date is required");
  if(_incPhotoJob){ const f=incForm; toast("Preparing the photos\u2026"); while(_incPhotoJob) await _incPhotoJob; if(incForm!==f) return; }
  // Told here, with the way out: offline the refusal came only later, at sync.
  if(new Blob([JSON.stringify(incForm)]).size > 1030000) return toast("⚠ The photos are too large to save together. Remove one and try again.", 6000);
  const by=(state.profile&&(state.profile.name||state.profile.email))||"";
  const item={ ...incForm, id:incEditId||undefined,
    reportedBy: incEditId ? (((state.incidents||[]).find(x=>x.id===incEditId)||{}).reportedBy||by) : by,
    createdAt: incEditId ? (((state.incidents||[]).find(x=>x.id===incEditId)||{}).createdAt||new Date().toISOString()) : new Date().toISOString(),
    updatedAt:new Date().toISOString() };
  if(!(await fbSave("incidents",editMerge("incidents",item)))) return;
  toast(incEditId?"🚨 Incident updated ✓":"🚨 Incident logged ✓");
  window.incForm=null; window.incEditId=null; render(); window.scrollTo(0,0);
};
window.editIncident=function(id){
  const x=(state.incidents||[]).find(i=>i.id===id); if(!x)return;
  window.incEditId=id; editOpened("incidents",x);
  window.incForm={..._blankIncident(),...x,photos:(x.photos||[]).map(p=>p&&typeof p==="object"?{...p}:p)};   // v348: copies: a comment typed on the form changed the saved incident before Update
  render(); window.scrollTo(0,0);
};
window.deleteIncident=async function(id){
  if(!await uiConfirm("Move this incident to the Recycle Bin?"))return;
  if(!(await fbDelete("incidents",id))) return;
  toast("Moved to Recycle Bin ✓");
  if(incEditId===id){ window.incForm=null; window.incEditId=null; }
  render();
};

function renderIncidents(){
  if(incForm) placeFixEdit("incidents", incForm);   // v343
  if(!(isAdmin()||isHR()||hasCap("canMaintenance"))) return `<div class="card"><div class="empty">No access.</div></div>`;
  if(!incForm) window.incForm=_blankIncident();
  const systems=(state.systemTypes||[]).slice().sort((a,b)=>(a.order||0)-(b.order||0));
  const projSel=(state.projects||[]).slice().sort((a,b)=>(a.name||"").localeCompare(b.name||""));
  const selProj=(state.projects||[]).find(p=>(p.name||"").trim()===(incForm.project||"").trim());
  const areas=selProj?getProjectAreas(selProj).filter(a=>a.active!==false):[];
  const selArea=areas.find(a=>a.name===incForm.area);
  const sites=(selArea?.sites||[]).filter(x=>x.active!==false);
  const devPool=(state.devices||[]).filter(d=>
    (!incForm.project||(d.project||"").trim()===(incForm.project||"").trim())
    &&(!incForm.area||d.area===incForm.area)
    &&(!incForm.site||d.site===incForm.site)
    &&(!incForm.system||!d.system||d.system===incForm.system));
  const photos=incForm.photos||[];

  let list=(state.incidents||[]).slice().sort((a,b)=>String(b.date||"").localeCompare(String(a.date||""))||String(b.createdAt||"").localeCompare(String(a.createdAt||"")));
  const projsWithInc=[...new Set(list.map(i=>(i.project||"").trim()).filter(Boolean))].sort();
  if(incProjFilter)   list=list.filter(i=>(i.project||"").trim()===incProjFilter);
  if(incStatusFilter) list=list.filter(i=>(i.status||"Open")===incStatusFilter);
  const openCount=(state.incidents||[]).filter(i=>!["Resolved","Closed"].includes(i.status||"Open")).length;

  return `
  <div class="card" style="background:linear-gradient(135deg,#7B1FA2 0%,#4A148C 100%);color:#fff;padding:18px 16px">
    <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px">
      <div><div style="font-family:'DM Serif Display',serif;font-size:22px">🚨 Incidents</div>
      <div style="font-size:11px;opacity:.85">Permanent register — feeds the branded Incident Reports</div></div>
      <div style="text-align:center"><div style="font-family:'DM Serif Display',serif;font-size:28px;color:${openCount?'#FFD54F':'#A5D6A7'}">${openCount}</div><div style="font-size:10px;letter-spacing:1px;opacity:.8">OPEN</div></div>
    </div>
  </div>

  <div class="card">
    <div class="sec-hdr">${incEditId?"Edit":"Log"} Incident</div>
    <div class="form-grid">
      <div class="field" style="grid-column:1/-1"><label>Title <span class="req">*</span></label>
        <input value="${escapeHtml(incForm.title)}" oninput="window.incForm.title=this.value" placeholder="e.g. Fire alarm loop 3 false triggers"></div>
      <div class="field"><label>📅 Incident date <span class="req">*</span></label>
        <input type="date" value="${incForm.date}" onchange="window.incForm.date=this.value"></div>
      <div class="field"><label>🕐 Time</label>
        <input type="time" value="${incForm.time||""}" onchange="window.incForm.time=this.value"></div>
      <div class="field"><label>📁 Project <span class="req">*</span></label>
        <select onchange="window.incForm.project=this.value;window.incForm.area='';window.incForm.site='';window.incForm.deviceSerial='';render()">
          <option value="">— Select —</option>
          ${projSel.map(p=>{const n=(p.name||"").trim();return `<option value="${escapeHtml(n)}" ${n===(incForm.project||"").trim()?"selected":""}>${escapeHtml(n)}</option>`}).join("")}
        </select></div>
      <div class="field"><label>🧩 System</label>
        ${systems.length?`<select onchange="window.incForm.system=this.value;window.incForm.deviceSerial='';render()">
            <option value="">— Whole project / N-A —</option>
            ${systems.map(s=>`<option ${incForm.system===s.name?"selected":""}>${escapeHtml(s.name)}</option>`).join("")}
          </select>`
        :`<input value="${escapeHtml(incForm.system||"")}" oninput="window.incForm.system=this.value" placeholder="e.g. CCTV — manage list in Technical Classifications">`}
      </div>
      ${incForm.project&&areas.length?`<div class="field"><label>🗺️ Area</label>
        <select onchange="window.incForm.area=this.value;window.incForm.site='';window.incForm.deviceSerial='';render()">
          <option value="">— Whole project —</option>
          ${areas.map(a=>`<option ${incForm.area===a.name?"selected":""}>${escapeHtml(a.name)}</option>`).join("")}
        </select></div>`:""}
      ${incForm.area&&sites.length?`<div class="field"><label>📍 Site</label>
        <select onchange="window.incForm.site=this.value;window.incForm.deviceSerial='';render()">
          <option value="">— Whole area —</option>
          ${sites.map(x=>`<option ${incForm.site===x.name?"selected":""}>${escapeHtml(x.name)}</option>`).join("")}
        </select></div>`:""}
      <div class="field" style="grid-column:1/-1"><label>📟 Device <span style="font-size:10px;color:var(--muted)">(optional${incForm.project?`, ${devPool.length} in scope`:""})</span></label>
        <select onchange="window.incForm.deviceSerial=this.value">
          <option value="">— No specific device —</option>
          ${devPool.map(d=>!d.serialNumber?`<option value="" disabled>${escapeHtml([d.deviceName,d.model].filter(Boolean).join(" · ")||"Device")} (add its serial first)</option>`:`<option value="${escapeHtml(d.serialNumber||"")}" ${incForm.deviceSerial===d.serialNumber?"selected":""}>${escapeHtml([d.deviceName,d.model,d.serialNumber].filter(Boolean).join(" · "))}</option>`).join("")}
        </select></div>
      <div class="field"><label>⚠️ Severity</label>
        <select onchange="window.incForm.severity=this.value">${INC_SEVERITIES.map(s=>`<option ${incForm.severity===s?"selected":""}>${s}</option>`).join("")}</select></div>
      <div class="field"><label>📊 Status</label>
        <select onchange="window.incForm.status=this.value">${INC_STATUSES.map(s=>`<option ${incForm.status===s?"selected":""}>${s}</option>`).join("")}</select></div>
      <div class="field"><label>▶️ Work started</label>
        <input type="date" value="${incForm.startDate||""}" onchange="window.incForm.startDate=this.value"></div>
      <div class="field"><label>⏹ Work finished</label>
        <input type="date" value="${incForm.endDate||""}" onchange="window.incForm.endDate=this.value"></div>
      <div class="field" style="grid-column:1/-1"><label>📝 Description</label>
        ${typeof narrField==="function"?narrField("incForm.description",{ph:"What happened, where, impact…",label:"Description"}):""}</div>
      <div class="field" style="grid-column:1/-1"><label>🛠️ Action taken</label>
        ${typeof narrField==="function"?narrField("incForm.actionTaken",{ph:"Diagnosis, fix, parts replaced…",label:"Action taken"}):""}</div>
      <div class="field" style="grid-column:1/-1"><label>📷 Photos <span style="font-size:10px;color:var(--muted)">(max 6 · auto-compressed)</span></label>
        <input type="file" accept="image/*" multiple onchange="incAddPhotos(this)">
        ${photoCardsHTML(photos,{ref:"incForm.photos",id:"strip_incForm",del:i=>`incDelPhoto(${i})`,kb:true})}
      </div>
    </div>
    <div style="display:flex;gap:8px;margin-top:12px">
      <button class="btn btn-primary" onclick="saveIncident()">${incEditId?"Update Incident":"Log Incident"}</button>
      ${incEditId?`<button class="btn btn-ghost" onclick="window.incForm=null;window.incEditId=null;render()">Cancel</button>`:""}
    </div>
  </div>

  ${projsWithInc.length?`<div class="card" style="padding:12px 16px">
    <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">
      <span style="font-size:12px;font-weight:700;color:var(--muted)">🔎 FILTER</span>
      <select onchange="window.incProjFilter=this.value;render()" style="flex:1;min-width:150px;padding:8px 12px;border:1.5px solid ${incProjFilter?'var(--acc,#C9A84C)':'var(--line)'};border-radius:8px">
        <option value="">— All projects —</option>
        ${projsWithInc.map(p=>`<option value="${escapeHtml(p)}" ${incProjFilter===p?"selected":""}>${escapeHtml(p)}</option>`).join("")}
      </select>
      <select onchange="window.incStatusFilter=this.value;render()" style="min-width:130px;padding:8px 12px;border:1.5px solid ${incStatusFilter?'var(--acc,#C9A84C)':'var(--line)'};border-radius:8px">
        <option value="">— All statuses —</option>
        ${INC_STATUSES.map(s=>`<option ${incStatusFilter===s?"selected":""}>${s}</option>`).join("")}
      </select>
    </div>
  </div>`:""}

  <div class="card">
    <div class="card-title">📋 Incident Register (${list.length})</div>
    ${list.length===0?'<div class="empty empty2"><span class="e-ic">🚨</span><div class="e-t">No incidents</div><div class="e-m">Logged incidents will appear here</div></div>':`
    <div class="tbl-wrap"><table class="tbl">
      <thead><tr><th>Date</th><th>Title</th><th>Project / Scope</th><th>System</th><th>Severity</th><th>Status</th><th>📷</th><th></th></tr></thead>
      <tbody>${list.map(i=>`<tr>
        <td style="white-space:nowrap;font-size:11px">${fmtDate(i.date)}${i.time?`<br><span style="color:var(--muted)">${i.time}</span>`:""}</td>
        <td style="font-weight:700">${escapeHtml(i.title)}</td>
        <td style="font-size:11px">${escapeHtml(i.project||"")}${i.area?` · ${escapeHtml(i.area)}`:""}${i.site?` · ${escapeHtml(i.site)}`:""}${i.deviceSerial?`<br><span style="font-size:10px;color:#6A1B9A">📟 ${escapeHtml(i.deviceSerial)}</span>`:""}</td>
        <td>${i.system?`<span style="font-size:10px;background:#E0F2F1;color:#00695C;padding:2px 8px;border-radius:8px;font-weight:700">${escapeHtml(i.system)}</span>`:"—"}</td>
        <td><span style="font-size:10px;background:${_incSevColor[i.severity]||'#888'}22;color:${_incSevColor[i.severity]||'#888'};padding:2px 8px;border-radius:8px;font-weight:700">${escapeHtml(i.severity||"—")}</span></td>
        <td><span style="font-size:10px;background:${statusBg(i.status||"Open")};color:${statusColor(i.status||"Open")};padding:2px 8px;border-radius:8px;font-weight:700">${escapeHtml(i.status||"Open")}</span></td>
        <td style="font-size:11px">${(i.photos||[]).length||"—"}</td>
        <td style="white-space:nowrap"><button class="btn btn-sm btn-secondary" onclick="editIncident('${i.id}')" title="Edit">${ICN.edit}</button> <button class="btn btn-sm" style="background:#FDECEA;color:#C62828;border:none" onclick="deleteIncident('${i.id}')" title="Delete">${ICN.del}</button></td>
      </tr>`).join("")}</tbody>
    </table></div>`}
  </div>`;
}
// v324: one save at a time (see oneSaveWrap in 01-core.js)
oneSaveWrap(["saveDevice"]);
oneSaveWrap(["savePM"]);
oneSaveWrap(["saveIncident"]);

// ═══ v325 · Device QR labels ═════════════════════════════════════════════
// A sticker on the device carries a QR code of a Girêk link (?dev=<id>). A
// phone camera, or the app's own scanner, opens that device's page: serial,
// model, warranty, incident history and a button that starts a Daily Log
// entry already filled with the device's project, site and serial. The link
// holds only the record's id; whoever opens it must sign in, and the rules
// already decide what they can see.
function devLabelLink(id){
  return location.origin + location.pathname + "?dev=" + encodeURIComponent(String(id));
}
// The id inside a scanned text, if it is one of our device links (or a bare
// "dev=<id>" typed by hand). Anything else returns "".
function devIdFromText(t){
  const s=String(t||"").trim();
  const m=s.match(/[?&]dev=([^&#\s]+)/);
  if(!m) return "";
  try{ return decodeURIComponent(m[1]); }catch(e){ return m[1]; }
}
function _lblEsc(s){ return String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c])); }
// v345: the library draws each square on its own and then reads the picture back
// from the graphics chip, which held the screen still. Its squares are now drawn
// in one stroke on a canvas made for reading.
function _qrPic(text, o){
  const q=new QRCode(document.createElement("div"),{width:16, height:16, correctLevel:QRCode.CorrectLevel[o.level]});
  q._oDrawing={draw(){}}; q.makeCode(text);
  const m=q._oQRCode, n=m.getModuleCount(), k=Math.max(2,Math.ceil(o.px/n)), cv=document.createElement("canvas");
  cv.width=cv.height=n*k;
  const g=cv.getContext("2d",{willReadFrequently:true});
  g.fillStyle="#ffffff"; g.fillRect(0,0,n*k,n*k); g.fillStyle=o.dark; g.beginPath();
  for(let r=0;r<n;r++) for(let c=0;c<n;c++) if(m.isDark(r,c)) g.rect(c*k,r*k,k,k);
  g.fill();
  return cv.toDataURL("image/png");
}
async function _qrDataURL(text, o){
  o={px:240, level:"M", dark:"#000000", ...o};
  if(typeof QRCode==="undefined"){ try{ await loadLib("QRCode"); }catch(e){} }
  if(typeof QRCode==="undefined") return "";
  try{ return _qrPic(text, o); }catch(e){ console.warn("qr", e); }
  const box=document.createElement("div");
  box.style.cssText="position:fixed;left:-9999px;top:0";
  document.body.appendChild(box);
  try{
    new QRCode(box,{text, width:o.px, height:o.px, colorDark:o.dark, colorLight:"#ffffff",
                    correctLevel:QRCode.CorrectLevel[o.level]});
    const cv=box.querySelector("canvas");
    if(cv) return cv.toDataURL("image/png");
    const im=box.querySelector("img");
    return im ? im.src : "";
  }catch(e){ return ""; }
  finally{ box.remove(); }
}
// Prints one A4 sheet per 21 devices (3 × 7, the common 63.5 × 38.1 mm label
// sheet). v344: shown inside the app, no window to be blocked.
window.printDeviceLabels = async function(which){
  const all=state.devices||[];
  let list;
  if(which==="selected") list=all.filter(d=>selectedDevices.has(d.id) && (window._assetShown||[]).includes(d.id));   // v347: as many as the button says; ones ticked under another filter were printed too
  else if(Array.isArray(which)) list=all.filter(d=>which.includes(d.id));
  else list=(window._assetShown||[]).map(id=>all.find(d=>d.id===id)).filter(Boolean);
  if(!list.length){ toast("No devices to print — adjust the filters or select devices first"); return; }
  if(list.length>500 && !await uiConfirm(`Print ${list.length} labels (${Math.ceil(list.length/21)} sheets)?`)) return;
  const dv=docOpen("Device labels", `Preparing ${list.length} label${list.length===1?"":"s"}\u2026`);
  try{
  const cells=[];
  let qrFail=0;
  for(const d of list){
    if(dv!==_dv) return;                         // closed while the codes were being drawn
    const img=await _qrDataURL(devLabelLink(d.id));
    if(!img) qrFail++;
    const name=d.deviceName||d.model||"Device";
    const line2=[devVendor(d),d.model].filter(Boolean).join(" ");   // v342: the vendor was read under a name no form writes
    const place=[d.site,d.project].filter(Boolean).join(" · ");
    cells.push(`<div class="lb">
      ${img?`<img src="${img}" alt="">`:`<div class="noqr">QR</div>`}
      <div class="tx">
        <div class="nm">${_lblEsc(name)}</div>
        ${d.serialNumber?`<div class="sn">S/N ${_lblEsc(d.serialNumber)}</div>`:""}
        ${d.deviceCode?`<div class="sm">${_lblEsc(d.deviceCode)}</div>`:""}
        ${line2&&line2!==name?`<div class="sm">${_lblEsc(line2)}</div>`:""}
        ${place?`<div class="sm">${_lblEsc(place)}</div>`:""}
        <div class="ft">Scan to open in Girêk</div>
      </div></div>`);
  }
  const pages=[];
  for(let i=0;i<cells.length;i+=21) pages.push(`<div class="pg">${cells.slice(i,i+21).join("")}</div>`);
  docShow(dv, `<!DOCTYPE html><html><head><meta charset="utf-8"><title>Device labels (${list.length})</title>
<style>
@page{size:A4;margin:0}
*{box-sizing:border-box}
body{margin:0;font-family:Arial,Helvetica,sans-serif;color:#000}
.pg{width:210mm;height:297mm;padding:15.1mm 7.2mm;display:grid;grid-template-columns:repeat(3,63.5mm);
  grid-auto-rows:38.1mm;column-gap:2.5mm;page-break-after:always;break-after:page}
.pg:last-child{page-break-after:auto;break-after:auto}
.lb{display:flex;align-items:center;gap:2mm;padding:2mm 2.5mm;overflow:hidden;border:0.2mm dashed #bbb}
.lb img,.noqr{width:30mm;height:30mm;flex:none;image-rendering:pixelated}
.noqr{border:1px solid #000;display:flex;align-items:center;justify-content:center;font-size:9pt}
.tx{min-width:0;line-height:1.15}
.nm{font-weight:700;font-size:9pt;max-height:2.4em;overflow:hidden}
.sn{font-family:monospace;font-size:8pt;font-weight:700;margin-top:1mm;word-break:break-all}
.sm{font-size:7pt;margin-top:.6mm;max-height:2.3em;overflow:hidden}
.ft{font-size:6pt;margin-top:1mm;color:#444}
@media print{.lb{border-color:transparent}}
</style></head><body>${pages.join("")}</body></html>`);
  if(qrFail) toast(`⚠ ${qrFail} QR code(s) could not be drawn — the QR library needs the internet the first time`);
  }catch(e){ if(dv===_dv) docClose(); throw e; }
};
// "Log work on this device" from its page or a scanned label. Goes through
// dailyStartFrom, so an entry being edited or written is never lost.
window.logWorkOnDevice = function(id){
  const d=(state.devices||[]).find(x=>String(x.id)===String(id)); if(!d) return;
  window._profile=null;
  if(typeof dailyStartFrom==="function") dailyStartFrom({deviceId:d.id});
};
// Scan a device label from anywhere: the scanner opens the device's page.
window.scanDeviceLabel = function(){
  openScanner(null);
};
Object.assign(window,{devLabelLink, devIdFromText});
