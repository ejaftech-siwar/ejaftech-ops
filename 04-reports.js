// v322: the business day (as Daily Log dates), not the UTC day, which is still
// yesterday in Iraq until 03:00.
function todayStr(){ return (typeof today === "function") ? today() : new Date().toISOString().slice(0,10); }


// ═══════════════════════════════════════════════════════════════════════
//  TECHNICAL REPORT  (Daily Log technical view: classifications + hours + days)
// ═══════════════════════════════════════════════════════════════════════

// All available columns (key → label). Admin chooses which to show.
const TECH_COLUMNS = [
  {key:"date",         label:"Date"},
  {key:"day",          label:"Day"},
  {key:"time",         label:"Time"},
  {key:"employee",     label:"Employee"},
  {key:"project",      label:"Project"},
  {key:"area",         label:"Area"},
  {key:"site",         label:"Site"},
  {key:"workType",     label:"Work Type"},
  {key:"taskStatus",   label:"Status"},
  {key:"taskCategory", label:"Category"},
  {key:"taskSubcategory",label:"Subcategory"},
  {key:"location",     label:"Location"},
  {key:"hours",        label:"Hours"},
  {key:"resolutionText",label:"Resolution Text"},
  // ── Device columns (pulled from the central devices collection via the entry's deviceSerial) ──
  {key:"dev_deviceName",  label:"Device Name",  device:true},
  {key:"dev_serialNumber",label:"Serial Number",device:true},
  {key:"dev_deviceCode",  label:"Device Code",  device:true},
  {key:"dev_ipAddress",   label:"IP Address",   device:true},
  {key:"dev_vendor",      label:"Vendor",       device:true},
  {key:"dev_model",       label:"Model",        device:true},
  {key:"dev_installDate", label:"Install Date", device:true},
  {key:"dev_warrantyExp", label:"Warranty Exp", device:true},
  {key:"dev_stack",       label:"Stack",        device:true},
  {key:"dev_status",      label:"Device Status",device:true},
];
const TECH_COLS_DEFAULT = ["date","day","time","employee","project","area","site","workType","taskStatus","taskCategory","taskSubcategory","hours"];

// Resolve a device-column value for a daily row by looking up its deviceSerial in the central registry
function techDeviceValue(row, key){
  if(!row.deviceSerial) return "";
  const d = (state.devices||[]).find(x=>x.serialNumber===row.deviceSerial);
  if(!d) return "";
  const field = key.replace("dev_","");
  const val = d[field] || "";
  if(field === "warrantyExp") return devWarranty(d);   // v347: also the names an earlier import wrote (as Assets reads them)
  if(field === "vendor") return devVendor(d);
  if(field === "installDate") return toDateStr(val);
  return val;
}

// Which columns are currently active
function activeTechCols(){
  const sel = state.techReportCols;
  if(Array.isArray(sel) && sel.length) return sel;
  return TECH_COLS_DEFAULT;
}

function renderTechReport(){
  if(isClient()) return `<div class="card"><div class="empty">Access denied</div></div>`;
  // ── Technical Reports hub: Technical · PM · Incident · FM-200 ──
  const trv = window._techRptView || "tech";
  let hub = _pills('_techRptView',[{id:"tech",ic:"🔧",lb:"Technical"},{id:"pm",ic:"🛠️",lb:"PM Report"},{id:"inc",ic:"🚨",lb:"Incident"},{id:"fm200",ic:"🧯",lb:"FM-200"},{id:"sys",ic:"📋",lb:"System Reports"},{id:"handover",ic:"📦",lb:"Handover"}]);
  if(trv==="pm")    return hub + renderPMReportTab();
  if(trv==="inc")   return hub + renderIncidentReportTab();
  if(trv==="fm200") return hub + renderFM200Section();
  if(trv==="sys")   return hub + renderSystemReports();
  if(trv==="handover") return hub + renderHandoverDossier();

  // Apply the unified filters to Daily Log only
  const rows = apprFilter(applyReportFilters(visibleRows(state.daily))).sort((a,b)=>{
    const d=(a.date||"").localeCompare(b.date||"");
    return d!==0?d:(a.entryNo||0)-(b.entryNo||0);
  });

  const cols = activeTechCols();
  const colDefs = TECH_COLUMNS.filter(c=>cols.includes(c.key));

  // ── Summary stats ──
  const totalTasks = rows.length;
  const totalHours = rows.reduce((s,r)=>s+Number(r.duration||0),0);
  // Work days = distinct (employee + date) pairs
  const dayPairs = new Set(rows.map(r=>`${r.employee}|${r.date}`));
  const workDays = dayPairs.size;

  // By category
  const byCat = {};
  rows.forEach(r=>{ const c=r.taskCategory||"(none)"; byCat[c]=(byCat[c]||0)+1; });
  // By status
  const byStatus = {};
  rows.forEach(r=>{ const s=r.taskStatus||"(none)"; byStatus[s]=(byStatus[s]||0)+1; });

  const catColors = {Network:"#1565C0",CCTV:"#6A1B9A",System:"#2E7D32",Maintenance:"#E65100","Onsite Survey":"#00838F",Deployment:"#AD1457",General:"#5D4037",CR:"#C62828"};

  const _wis = (typeof buildWorkItems==="function") ? buildWorkItems(rows) : [];
  const _wiOpen = _wis.filter(w=>!w.closed).length;
  let h = hub + (typeof apprNotice==="function"?apprNotice():"") + (_wis.length?`<div class="card" style="border-left:4px solid var(--t2E5FA3,#2E5FA3)">
    <div class="card-title">🧵 Work Items <span style="font-size:11px;font-weight:500;color:var(--muted)">— ${_wis.length} job${_wis.length>1?"s":""} across ${rows.length} entr${rows.length>1?"ies":"y"} · ${_wiOpen} still open</span></div>
    <div class="tbl-wrap"><table class="tbl m-cards">
      <thead><tr><th>Work item</th><th>Scope</th><th>Journey</th><th>Status</th><th>Visits</th><th>Hours</th></tr></thead>
      <tbody>${_wis.slice(0,80).map(w=>`<tr>
        <td style="font-weight:700">${escapeHtml(w.title)}<br><span style="font-size:10px;color:var(--muted)">${fmtDate(w.firstDate)}${w.visits>1?` → ${fmtDate(w.lastDate)}`:""}</span></td>
        <td style="font-size:11px">${escapeHtml(w.scopeLabel)}</td>
        <td style="font-size:10px;color:var(--t445566,#456)">${w.timeline.map(t=>escapeHtml(t.status)).join(" → ")}</td>
        <td><span style="font-size:10px;background:${w.closed?'#E8F5E9':'#FFF3E0'};color:${w.closed?'#2E7D32':'#E65100'};padding:2px 8px;border-radius:8px;font-weight:700">${escapeHtml(w.status)}</span></td>
        <td>${w.visits}</td><td>${fmtHM(w.hours)}</td>
      </tr>`).join("")}</tbody>
    </table></div>
    ${_wis.length>80?`<div style="font-size:11px;color:var(--muted);margin-top:6px">Showing the 80 most recent work items.</div>`:""}
  </div>`:"") + `<div class="card">
    <div class="card-title">🔧 Technical Report</div>
    <p style="font-size:12px;color:var(--muted);margin-bottom:8px">Technical breakdown of Daily Log: classifications, hours, and work days. Uses the filters below.</p>
  </div>`;

  // Filters (unified)
  if(!isEmployee()) h += `<div class="card">${renderEmployeeFilterUI("Filter Technical Report")}</div>`;

  // ── Export buttons ──
  if(canSeeReports()){
    h += `<div class="card" style="background:var(--t0F2347,#0F2347)">
      <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap">
        <div style="color:var(--acc,#C9A84C);font-weight:700;font-size:14px">📤 Export Technical Report</div>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <button class="btn" style="background:var(--acc,#C9A84C);color:var(--acc-on,#0F2347);border:none;font-weight:700" onclick="window._rptFormat='pdf';exportTechPDF()">📄 PDF</button>
          <button class="btn" style="background:var(--t2E5FA3,#2E5FA3);color:white;border:none;font-weight:700" onclick="window._rptFormat='word';exportTechPDF()">📝 Word</button>
          <button class="btn" style="background:#2E7D32;color:white;border:none;font-weight:700" onclick="exportTechExcel()">📊 Excel</button>
        </div>
      </div>
    </div>`;
  }

  // ── Summary cards ──
  h += `<div class="card">
    <div class="card-title">📊 Summary</div>
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:10px;margin-bottom:16px">
      <div style="background:linear-gradient(135deg,var(--t1B3A6B,#1B3A6B),var(--t2E5FA3,#2E5FA3));color:white;border-radius:12px;padding:12px"><div style="font-size:11px;opacity:0.8">TOTAL TASKS</div><div style="font-size:22px;font-weight:700">${totalTasks}</div></div>
      <div style="background:linear-gradient(135deg,#2E7D32,#43A047);color:white;border-radius:12px;padding:12px"><div style="font-size:11px;opacity:0.8">TOTAL HOURS</div><div style="font-size:22px;font-weight:700">${fmtHM(totalHours)}</div></div>
      <div style="background:linear-gradient(135deg,#6A1B9A,#8E24AA);color:white;border-radius:12px;padding:12px"><div style="font-size:11px;opacity:0.8">WORK DAYS</div><div style="font-size:22px;font-weight:700">${workDays}</div></div>
    </div>

    <div style="display:grid;grid-template-columns:1fr 1fr;gap:14px">
      <div>
        <div style="font-size:12px;font-weight:700;color:#C2185B;margin-bottom:6px">By Category</div>
        ${Object.keys(byCat).sort((a,b)=>byCat[b]-byCat[a]).map(c=>`
          <div style="display:flex;align-items:center;justify-content:space-between;padding:5px 0;border-bottom:1px solid #f0f0f0">
            <span style="font-size:12px;color:#333"><span style="display:inline-block;width:10px;height:10px;border-radius:4px;background:${catColors[c]||'#999'};margin-right:6px"></span>${escapeHtml(c)}</span>
            <span style="font-weight:700;color:${catColors[c]||'#333'};font-size:13px">${byCat[c]}</span>
          </div>`).join("")}
      </div>
      <div>
        <div style="font-size:12px;font-weight:700;color:#00897B;margin-bottom:6px">By Status</div>
        ${Object.keys(byStatus).sort((a,b)=>byStatus[b]-byStatus[a]).map(s=>`
          <div style="display:flex;align-items:center;justify-content:space-between;padding:5px 0;border-bottom:1px solid #f0f0f0">
            <span style="font-size:12px;color:#333">${escapeHtml(s)}</span>
            <span style="font-weight:700;color:#00897B;font-size:13px">${byStatus[s]}</span>
          </div>`).join("")}
      </div>
    </div>
  </div>`;

  // ── Column chooser (admin only) ──
  if(isAdmin()){
    h += `<div class="card" style="border:1px solid #6A1B9A">
      <div class="card-title" style="color:#6A1B9A;font-size:14px">⚙️ Choose Columns</div>
      <p style="font-size:11px;color:var(--muted);margin-bottom:10px">Select which columns appear in the table and exports. Saved for everyone.</p>
      <div style="display:flex;flex-wrap:wrap;gap:8px">
        ${TECH_COLUMNS.map(c=>`
          <label style="display:flex;align-items:center;gap:5px;font-size:12px;cursor:pointer;background:${cols.includes(c.key)?'#F3E5F5':'#F7F7F7'};border:1px solid ${cols.includes(c.key)?'#CE93D8':'#ddd'};padding:5px 10px;border-radius:16px">
            <input type="checkbox" ${cols.includes(c.key)?'checked':''} onchange="toggleTechCol('${c.key}')" style="cursor:pointer">
            ${escapeHtml(c.label)}
          </label>`).join("")}
      </div>
    </div>`;
  }

  // ── Detailed table ──
  h += `<div class="card">
    <div class="filter-row"><span class="card-title" style="margin:0">📋 Detailed Tasks</span><span class="count-pill">${rows.length}</span></div>
    <div style="overflow-x:auto">
      <table class="data-table" style="min-width:${colDefs.length*110}px">
        <thead><tr>${colDefs.map(c=>`<th>${escapeHtml(c.label)}</th>`).join("")}</tr></thead>
        <tbody>
          ${rows.length===0?`<tr><td colspan="${colDefs.length}" style="text-align:center;color:#999;padding:20px">No tasks match the filters</td></tr>`:listSlice("tech",rows).map(r=>`<tr>
            ${colDefs.map(c=>{
              let v = r[c.key];
              if(c.key==="hours") v = fmtHM(r.duration);
              else if(c.key==="date") v = fmtDate(r.date);
              else if(c.key==="day") v = r.day || dayName(r.date);
              else if(c.key==="time") v = (r.start&&r.end)?`${r.start}–${r.end}`:"";
              else if(c.key&&c.key.startsWith("dev_")) v = techDeviceValue(r, c.key);
              else if(c.key==="resolutionText") v = (r.resolutionText||"").slice(0,60)+((r.resolutionText||"").length>60?"…":"");
              return `<td style="font-size:12px">${escapeHtml(String(v||"—"))}</td>`;
            }).join("")}
          </tr>`).join("")}
        </tbody>
      </table>
    </div>
    ${listMoreBar("tech",rows.length)}
  </div>`;

  return h;
}

window.toggleTechCol = async function(key){
  if(!isAdmin()) return toast("Admin only");
  let cols = activeTechCols().slice();
  if(cols.includes(key)) cols = cols.filter(k=>k!==key);
  else {
    // keep canonical order
    cols = TECH_COLUMNS.map(c=>c.key).filter(k=>cols.includes(k)||k===key);
  }
  if(cols.length===0) return toast("Keep at least one column");
  const {db, doc, setDoc} = window.__fb;
  await setDoc(doc(db,"settings","techReport"), {columns: cols}, {merge:true});
};


function renderDailyLogReport(){
  if(!canSeeReports()) return `<div class="card"><div class="empty">Access requires report permission.</div></div>`;
  // v342: exactly the rows the two buttons export — approved only where that is
  // required, and the entry number still set in the Daily Log.
  const _eno = (typeof dailyEntryNo!=="undefined" && dailyEntryNo) ? Number(dailyEntryNo) : null;
  const rows = apprFilter(applyReportFilters(visibleRows(state.daily||[]))).filter(r => _eno === null || Number(r.entryNo||0) === _eno);
  const _pf = getPeriodFrom(), _pt = getPeriodTo();   // v347: with only the "To" date set it said "All time" over the narrowed list
  const period = (_pf && _pt) ? `${fmtDate(_pf)} → ${fmtDate(_pt)}` : (_pf || _pt) ? escapeHtml(getPeriod()) : "All time — no period set";
  return `<div class="card" style="border-left:4px solid var(--t03308B,#03308B)">
    <div class="sec-hdr">📋 Daily Log Report</div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:14px">
      <div style="border:1px solid var(--line);border-radius:12px;padding:12px;background:var(--tF8FAFD,#F8FAFD)">
        <div style="font-size:10px;color:var(--muted);text-transform:uppercase;font-weight:700;letter-spacing:1px">Period</div>
        <div style="font-weight:700;color:var(--t03308B,#03308B);margin-top:3px;font-size:13px">📅 ${period}</div>
      </div>
      <div style="border:1px solid var(--line);border-radius:12px;padding:12px;background:var(--tF8FAFD,#F8FAFD)">
        <div style="font-size:10px;color:var(--muted);text-transform:uppercase;font-weight:700;letter-spacing:1px">Entries in report</div>
        <div style="font-family:'DM Serif Display',serif;font-size:22px;color:var(--t03308B,#03308B);margin-top:2px">${rows.length}</div>
      </div>
    </div>
    <p style="font-size:11px;color:var(--muted);margin:0 0 14px;line-height:1.6">This report follows the header <strong>period</strong> and all <strong>global filters</strong> (branch, employee, project, work type…). Adjust them, then export.${_eno!==null?` It is also narrowed to <strong>entry #${String(_eno).padStart(3,"0")}</strong>, set in the Daily Log. <button class="btn btn-sm btn-secondary" onclick="dailyEntryNo='';render()">Show all entries</button>`:""}</p>
    ${(()=>{ const q = dlPhotosNote(rows), on = !!window._dlPdfPhotos && q.n > 0;   // v348: chosen at each export
      return `<label style="display:flex;gap:11px;align-items:flex-start;min-height:44px;padding:11px 12px;margin-bottom:12px;border:1px solid var(--line);border-radius:12px;background:var(--surface-2);cursor:${q.n?"pointer":"default"}">
        <input type="checkbox" id="dlPdfPh" ${on?"checked":""} ${q.n?"":"disabled"} onchange="dlPdfPhotosSet(this.checked)" style="flex:0 0 auto;width:20px;height:20px;margin:1px 0 0;accent-color:var(--t03308B,#03308B);cursor:inherit">
        <span style="min-width:0"><span style="display:block;font-size:13px;font-weight:700;color:var(--text)">Print the photos with their comments</span>
        <span style="display:block;font-size:11.5px;line-height:1.5;color:${q.over?"var(--danger)":"var(--muted)"};margin-top:2px">${escapeHtml(q.text)}</span></span></label>`; })()}
    <div style="display:flex;gap:10px;flex-wrap:wrap">
      <button onclick="exportDailyPDF()" style="flex:1;min-width:150px;background:var(--t03308B,#03308B);color:var(--acc,#C9A84C);border:none;padding:14px;border-radius:12px;font-weight:700;font-size:13px;cursor:pointer;box-shadow:0 3px 10px rgba(var(--r1B3A6B,27,58,107),0.22)">📄 Export PDF</button>
      <button onclick="exportDailyExcel()" style="flex:1;min-width:150px;background:#1B5E20;color:#fff;border:none;padding:14px;border-radius:12px;font-weight:700;font-size:13px;cursor:pointer;box-shadow:0 3px 10px rgba(27,94,32,0.22)">📊 Export Excel</button>
    </div>
  </div>`;
}

// v281: what each project code carries, on screen \u2014 the same figures the
// HR PDF prices from. kind "overtime": hours; "travel": days and per diem;
// "both": all three. Returns "" when nothing is charged.
function chargeCardHTML(ot, tr, opts){
  const o = opts || {}, kind = o.kind || "both";
  const _ot = kind === "travel" ? [] : (ot || []), _tr = kind === "overtime" ? [] : (tr || []);
  if(!codeColWanted([..._ot, ..._tr])) return "";
  const rows = chargeRows(_ot, _tr, {project:o.project || ""});
  if(!rows.length) return "";
  // Phone first: the code sits under its project, so the figures keep their
  // columns on a 390-px screen instead of scrolling out of sight.
  const R = "text-align:right;white-space:nowrap";
  const code = c => c ? `<span style="font-size:11px;color:#E65100;font-weight:700">\ud83d\udd16 ${escapeHtml(c)}</span>`
                      : `<span style="font-size:11px;color:#C62828;font-style:italic">No code</span>`;
  const showOT = kind !== "travel", showTR = kind !== "overtime";
  const costOn = showOT && chargeCostOn(rows);   // v282: overtime money for Finance users
  const tot = rows.reduce((a, g) => (a.h += g.otHours, a.n += g.otN, a.d += g.trDays, a.p += g.perDiem, a), {h:0, n:0, d:0, p:0});
  const title = o.title || (kind === "overtime" ? "Overtime" : kind === "travel" ? "Travel" : "Overtime & travel");
  const otCells = (h, n, money) => showOT ? `<td style="${R};color:#E65100;font-weight:700">${h > 0 ? fmtHM(h) : "\u2014"}</td>${kind === "overtime" ? `<td style="${R}">${n}</td>` : ""}${costOn ? `<td style="${R};font-weight:700">${money || "\u2014"}</td>` : ""}` : "";
  const trCells = (d, pd) => showTR ? `<td style="${R};font-weight:700">${d > 0 ? fmtDays(daysNum(d)) : "\u2014"}</td><td style="${R};color:#6A1B9A;font-weight:700">${pd > 0 ? fmtMoney(pd) + " IQD" : "\u2014"}</td>` : "";
  return `<div class="card">
    <div class="sec-hdr">\ud83d\udd16 ${escapeHtml(title)} charged to \u2014 Project \u203a Code</div>
    <div class="tbl-wrap"><table class="tbl">
      <thead><tr><th>Project \u203a code</th>${showOT ? `<th style="${R}">${kind === "overtime" ? "Hours" : "OT"}</th>${kind === "overtime" ? `<th style="${R}">Entries</th>` : ""}${costOn ? `<th style="${R}">OT cost</th>` : ""}` : ""}${showTR ? `<th style="${R}">Days</th><th style="${R}">Per diem</th>` : ""}</tr></thead>
      <tbody>${rows.map(g => `<tr><td><strong>${escapeHtml(g.project || "\u2014")}</strong><br>${code(g.code)}</td>${otCells(g.otHours, g.otN, g.otCost > 0 ? chargeMoneyText({[g.cur]:g.otCost}) : "")}${trCells(g.trDays, g.perDiem)}</tr>`).join("")}</tbody>
      <tfoot><tr style="font-weight:800"><td>Total</td>${otCells(tot.h, tot.n, chargeMoneyText(chargeMoneyByCur(rows), "<br>"))}${trCells(tot.d, tot.p)}</tr></tfoot>
    </table></div>
    ${rows.some(g => !g.code) ? `<p style="font-size:10px;color:var(--muted);margin-top:6px">Lines marked <em>No code</em> were saved without a project code \u2014 edit the entry to add one.</p>` : ""}
  </div>`;
}
// The HR report's Overtime and Travel views: the same people the view lists.
function _hrChargeCard(emps, kind){
  const set = new Set(emps || []);
  const pick = rows => applyReportFilters(rows || []).filter(r => set.has(r.employee));
  return chargeCardHTML(kind === "overtime" ? pick(state.overtime) : [], kind === "travel" ? pick(state.travel) : [],
                        {kind, project:state.globalProjectFilter || ""});
}
Object.assign(window, {chargeCardHTML, _hrChargeCard});

// ═══ DATA HEALTH (v282) ═══════════════════════════════════════════════
// What HR should put right before the period is priced, for the same people
// and filters as the rest of the report. Four checks:
//   · a record without the code its project uses (red when the project
//     requires one; a Daily Log entry only when it is for one project)
//   · overtime saved with hours but no start and end time
//   · times that overlap for one person on one day (Daily Log and Overtime)
//   · per diem with no received / not-received status
// Each line opens the record in its own form.
const DH_REC = {daily:"Daily Log", overtime:"Overtime", travel:"Travel"};
function _dhMin(t){ const m = /^(\d{1,2}):(\d{2})/.exec(String(t || "")); return m ? (+m[1]) * 60 + (+m[2]) : null; }
// v284: the dashboard's Data health line opens the HR Report straight on it.
window.openDataHealth = function(){
  window._hrView = "health";
  if(typeof switchTab==="function") switchTab("HR Report"); else { state.tab="HR Report"; render(); }
};
function dataHealthIssues(opt){
  // v287: the roster plus everyone with entries in the period — someone who
  // left or is no longer tracked still has their entries checked.
  // v288: a performance evaluation asks for one person over its own dates.
  let fD, fO, fT;
  if(opt && (opt.from || opt.to || opt.employee)){
    const inR = r => { const d = String(r.date || "").slice(0, 10); return !!d && (!opt.from || d >= opt.from) && (!opt.to || d <= opt.to); };
    const who = r => !opt.employee || r.employee === opt.employee;
    fD = (state.daily || []).filter(r => inR(r) && who(r)); fO = (state.overtime || []).filter(r => inR(r) && who(r)); fT = (state.travel || []).filter(r => inR(r) && who(r));
  } else {
    fD = applyReportFilters(state.daily || []); fO = applyReportFilters(state.overtime || []); fT = applyReportFilters(state.travel || []);
  }
  // v288: an evaluation's own range is about that person alone — the screen's
  // filters and the viewer's roster do not apply to it.
  const emps = (opt && (opt.from || opt.to || opt.employee)) ? new Set(namesWithRecords([fD, fO, fT]))
                                                             : new Set(visibleEmployees(namesWithRecords([fD, fO, fT])));
  const mine = rows => rows.filter(r => emps.has(r.employee));
  const D = mine(fD), O = mine(fO), T = mine(fT);
  const out = [];
  const push = (kind, r, issue, sev, extra) => out.push(Object.assign({kind, id:r.id, employee:r.employee || "", date:r.date || "",
    project:projectList(r).join(", "), issue, sev, rec:DH_REC[kind]}, extra || {}));
  const gap = (r, daily) => {
    const list = projectList(r);
    if(daily && (list.length !== 1 || r._projPart)) return null;
    const miss = list.filter(p => projCodeList(p).length && !recCodeOf(r, p));
    return miss.length ? miss : null;
  };
  const codeIssue = (kind, r, daily) => {
    const m = gap(r, daily); if(!m) return;
    push(kind, r, projectList(r).length > 1 ? `No project code for ${m.join(", ")}` : "No project code", m.some(p => projCodeRequired(p)) ? "bad" : "warn");
  };
  D.forEach(r => codeIssue("daily", r, true));
  O.forEach(r => codeIssue("overtime", r));
  T.forEach(r => codeIssue("travel", r));
  O.forEach(r => { if(!(String(r.start || "").trim() && String(r.end || "").trim())) push("overtime", r, "Hours only — no start and end time", "warn"); });
  // v285: overtime on a kind of day this person is not paid overtime for.
  O.forEach(r => {
    const t = dayTypeOf(r.date, r.employee);
    if(!otEntitled(r.employee, t.type))
      push("overtime", r, t.type === "holiday" ? `Not paid overtime on holidays (${t.name})` : t.type === "weekend" ? "Not paid overtime on weekends" : "Not paid overtime on working days", "bad");
  });
  // v286: overtime logged inside the person's working hours is regular time.
  O.forEach(r => {
    const w = otInsideHours(r);
    if(w) push("overtime", r, `${r.start}–${r.end} is inside working hours (${w.start}–${w.end}${w.src && w.src !== "company hours" && w.src !== "own hours" ? ", " + w.src : ""})`, "bad");
  });
  // Overlaps: one person, one day, Daily Log and Overtime together. A shift
  // past midnight ends on the next day's clock, so its end counts as +24h.
  const by = {};
  [["daily", D], ["overtime", O]].forEach(([kind, rows]) => rows.forEach(r => {
    const s = _dhMin(r.start), e0 = _dhMin(r.end);
    if(s == null || e0 == null || s === e0) return;
    const k = (r.employee || "") + "|" + (r.date || "");
    (by[k] = by[k] || []).push({kind, r, s, e:e0 > s ? e0 : e0 + 1440});
  }));
  Object.values(by).forEach(list => {
    list.sort((a, b) => a.s - b.s);
    for(let i = 0; i < list.length; i++){
      for(let j = i + 1; j < list.length && list[j].s < list[i].e; j++){
        const a = list[i], b = list[j];
        if(a.r.id === b.r.id) continue;
        // v285: on a weekend or holiday the whole day is overtime — the Daily
        // Log records the work, the Overtime entry pays it — so the two are
        // meant to cover the same hours (for someone paid overtime that day).
        let _noHours = false;
        if(a.kind !== b.kind){
          const t = dayTypeOf(a.r.date, a.r.employee);
          if(t.type !== "work" && otEntitled(a.r.employee, t.type)) continue;
          // v286: on a working day with known working hours, a Daily Log that
          // runs into the evening and the Overtime that pays those hours
          // belong together — what matters is overtime inside the hours,
          // which is checked on its own above (otInsideHours).
          if(t.type === "work"){ if(workHoursFor(a.r.employee, a.r.date)) continue; _noHours = true; }
        }
        push(a.kind, a.r, `${a.r.start}–${a.r.end} ${DH_REC[a.kind]} overlaps ${b.r.start}–${b.r.end} ${DH_REC[b.kind]}${_noHours ? " — no working hours set" : ""}`, "bad",
          {other:{kind:b.kind, id:b.r.id}});
      }
    }
  });
  T.forEach(r => { if(Number(r.perDiem) > 0 && !r.perDiemStatus) push("travel", r, "Per diem has no received / not-received status", "info"); });
  const rank = {bad:0, warn:1, info:2};
  return out.sort((a, b) => rank[a.sev] - rank[b.sev] || String(b.date).localeCompare(String(a.date)) || a.employee.localeCompare(b.employee));
}
function _dhView(iss){
  const me = state.profile && state.profile.employeeName;
  const can = x => isHR() || x.employee === me;
  const btn = (kind, id) => `<button class="btn btn-sm btn-secondary" onclick="dhEdit(${jsArg(kind)},${jsArg(id)})">✎ ${DH_REC[kind]}</button>`;
  const n = {bad:0, warn:0, info:0}; iss.forEach(x => n[x.sev]++);
  return `<div class="card">
    <div class="sec-hdr">🩺 Data health — put right before costing</div>
    <p style="font-size:11px;color:var(--muted);margin:4px 0 10px;line-height:1.6">${iss.length
      ? `${iss.length} thing${iss.length === 1 ? "" : "s"} to look at for the people and period shown${n.bad ? ` — <strong style="color:#C62828">${n.bad} must be fixed</strong>` : ""}. Each opens the record in its own form.`
      : "Nothing to fix for the people and period shown."}</p>
    ${!iss.length ? `<div class="empty">✓ Every code, time and per-diem status is in place.</div>`
    : `<div class="tbl-wrap"><table class="tbl m-cards">
      <thead><tr><th>Employee</th><th>Date</th><th>Record</th><th>Project</th><th>Issue</th><th></th></tr></thead>
      <tbody>${iss.map(x => `<tr>
        <td>${escapeHtml(x.employee || "—")}</td><td>${escapeHtml(fmtDate(x.date))}</td><td>${x.rec}</td>
        <td style="white-space:normal">${escapeHtml(x.project || "—")}</td>
        <td style="white-space:normal"><span class="dh-sev dh-${x.sev}">${escapeHtml(x.issue)}</span></td>
        <td style="white-space:nowrap">${can(x) ? btn(x.kind, x.id) + (x.other ? " " + btn(x.other.kind, x.other.id) : "") : ""}</td></tr>`).join("")}</tbody>
    </table></div>`}
  </div>`;
}
// Open a record in its own form. A new Daily Log entry being written is set
// aside first (offered back at the top of the form), never lost.
window.dhEdit = function(kind, id){
  const tab = {daily:"Daily Log", overtime:"Overtime", travel:"Travel"}[kind];
  if(!tab || !id) return;
  try{
    if(kind === "daily" && typeof dailyForm !== "undefined" && dailyForm && !(typeof dailyEditId !== "undefined" && dailyEditId)
       && typeof _dlSetAside === "function" && _dlSetAside(dailyForm))
      setTimeout(() => toast("📝 Your unsaved entry is kept — Restore it from the top of the form"), 900);
  }catch(e){}
  if(state.tab !== tab && typeof switchTab === "function") switchTab(tab);
  setTimeout(() => {
    if(kind === "daily") editDaily(id); else if(kind === "overtime") editOT(id); else editTr(id);
  }, 30);
};
Object.assign(window, {dataHealthIssues});

function renderHRReport(){
  // v282: a table is filtered once and grouped by person, when a view needs it
  const _g = {}, grp = (k, rows, f) => _g[k] || (_g[k] = rowsByEmployee(applyReportFilters(rows, f)));
  const s=summary();
  const tot=k=>s.reduce((a,b)=>a+b[k],0);
  const td=new Date().toLocaleDateString("en-GB",{day:"2-digit",month:"short",year:"numeric"});
  const emps = s.map(x=>x.emp);   // v287: the summary's people — the roster plus everyone with entries
  const totalLeaveDays = s.reduce((a,b)=>a+(b.leaveDays||0),0);

  // ═══════ HEADER (Unified Brand Style) ═══════
  let h=`<div class="card" style="background:linear-gradient(135deg,var(--t1B3A6B,#1B3A6B) 0%,var(--t2E5FA3,#2E5FA3) 100%);color:white;border:2px solid var(--acc,#C9A84C);position:relative;overflow:hidden">
    <div style="position:absolute;top:0;right:0;width:120px;height:120px;background:radial-gradient(circle,rgba(var(--acc-rgb,201,168,76),.133),transparent);border-radius:50%"></div>
    <div style="display:flex;align-items:center;gap:14px;position:relative">
      <div style="width:56px;height:56px;border:2px solid var(--acc,#C9A84C);border-radius:12px;display:flex;align-items:center;justify-content:center;flex-shrink:0;background:var(--t1B3A6B,#1B3A6B)">
        <span style="font-family:'DM Serif Display',serif;font-size:18px;color:var(--acc,#C9A84C);font-weight:700">EJAF</span>
      </div>
      <div style="flex:1;min-width:0">
        <h2 style="font-family:'DM Serif Display',serif;font-size:22px;color:white;margin:0;line-height:1.2">HR Comprehensive Report</h2>
        <div style="font-size:11px;color:var(--acc,#C9A84C);margin-top:4px;text-transform:uppercase;letter-spacing:1px">Girêk</div>
        <div style="font-size:11px;color:var(--tB8CFE8,#B8CFE8);margin-top:6px">Period: <strong>${escapeHtml(getPeriod())}</strong> · Issued: ${td}</div>
        <div style="font-size:10px;color:var(--t8AA8C8,#8AA8C8);margin-top:2px;font-style:italic">By: ${escapeHtml(state.profile.name||state.profile.email)}</div>
      </div>
    </div>
    <div style="margin-top:14px;display:flex;gap:8px;flex-wrap:wrap;position:relative">
      <button class="btn btn-primary" style="background:var(--acc,#C9A84C);color:var(--acc-on,#1B3A6B);font-weight:700" onclick="exportExcel()">📊 Export Excel</button>
      <button class="btn btn-primary" style="background:var(--acc,#C9A84C);color:var(--acc-on,#1B3A6B);font-weight:700" onclick="exportPDF()">📄 Export PDF</button>
      <button class="btn btn-primary" style="background:var(--acc,#C9A84C);color:var(--acc-on,#1B3A6B);font-weight:700" onclick="exportDashboardPDF()">📈 Dashboard PDF</button>
    </div>
  </div>`;

  // ═══════ GLOBAL EMPLOYEE FILTER ═══════
  h += renderEmployeeFilterUI("Filter Report by Employees");

  // ═══════ EXECUTIVE KPI SUMMARY ═══════
  // v288: the Evaluations view is for HR and supervisors; anyone else lands on the summary
  const _evOK = typeof evCanUseHR==="function" && evCanUseHR();
  if(window._hrView==="eval" && !_evOK) window._hrView = "summary";
  const hv = window._hrView || "summary";
  // v282: Data health \u2014 the count rides on its button
  const _dh = dataHealthIssues();
  h += _pills('_hrView',[{id:"summary",ic:"📊",lb:"Summary"},{id:"daily",ic:"👥",lb:"Daily"},{id:"leaves",ic:"🏖️",lb:"Leaves"},{id:"overtime",ic:"⏱️",lb:"Overtime"},{id:"travel",ic:"✈️",lb:"Travel"},{id:"health",ic:"🩺",lb:_dh.length ? `Data health (${_dh.length})` : "Data health"}]
    .concat(_evOK ? [{id:"eval",ic:"⭐",lb:evPillLabel()}] : []));
  if(hv==="eval") h += evHRView();
  if(hv==="health") h += _dhView(_dh);
  if(hv==="summary") h+=`<div class="card">
    <div class="sec-hdr" style="display:flex;align-items:center;gap:8px"><span style="background:var(--acc,#C9A84C);color:var(--acc-on,#1B3A6B);font-size:11px;padding:2px 8px;border-radius:12px;font-weight:700">01</span> Executive Summary</div>
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:10px;margin-top:10px">
      <div style="border:1px solid var(--line);border-left:4px solid var(--c-hours);border-radius:8px;padding:12px;background:var(--card)">
        <div style="font-size:10px;color:var(--muted);text-transform:uppercase;font-weight:700;letter-spacing:1px">Total Hours</div>
        <div style="font-family:'DM Serif Display',serif;font-size:22px;color:var(--c-hours);margin-top:2px">${fmtHM(tot("total"))}</div>
        <div style="font-size:10px;color:var(--muted)">${apprFilter(applyReportFilters(state.daily)).length} sessions</div>
      </div>
      <div style="border:1px solid var(--line);border-left:4px solid var(--c-ot);border-radius:8px;padding:12px;background:var(--card)">
        <div style="font-size:10px;color:var(--muted);text-transform:uppercase;font-weight:700;letter-spacing:1px">Overtime</div>
        <div style="font-family:'DM Serif Display',serif;font-size:22px;color:var(--c-ot);margin-top:2px">${fmtHM(tot("ot"))}</div>
        <div style="font-size:10px;color:var(--muted)">${applyReportFilters(state.overtime).length} entries</div>
      </div>
      <div style="border:1px solid var(--line);border-left:4px solid var(--c-travel);border-radius:8px;padding:12px;background:var(--card)">
        <div style="font-size:10px;color:var(--muted);text-transform:uppercase;font-weight:700;letter-spacing:1px">Travel Days</div>
        <div style="font-family:'DM Serif Display',serif;font-size:22px;color:var(--c-travel);margin-top:2px">${fmtDays(tot("tDays"))}</div>
        <div style="font-size:10px;color:var(--muted)">${applyReportFilters(state.travel).length} trips</div>
      </div>
      <div style="border:1px solid var(--line);border-left:4px solid var(--c-perdiem);border-radius:8px;padding:12px;background:var(--card)">
        <div style="font-size:10px;color:var(--muted);text-transform:uppercase;font-weight:700;letter-spacing:1px">Per Diem</div>
        <div style="font-family:'DM Serif Display',serif;font-size:22px;color:var(--c-perdiem);margin-top:2px">${fmtMoney(tot("pd"))}</div>
        <div style="font-size:10px;color:var(--muted)">IQD total</div>
        ${(()=>{ const b=perDiemBreakdown(applyReportFilters(state.travel));
          return b.total>0 ? `<div style="margin-top:6px;padding-top:6px;border-top:1px dashed var(--line);font-size:11px;line-height:1.6">
            <div style="color:#2E7D32">\u2713 Received <strong>${fmtMoney(b.received)}</strong></div>
            <div style="color:${b.pending>0?"#C62828":"var(--muted)"}">\u23F3 Not received <strong>${fmtMoney(b.pending)}</strong></div>
          </div>` : ""; })()}
      </div>
      <div style="border:1px solid var(--line);border-left:4px solid var(--c-leave);border-radius:8px;padding:12px;background:var(--card)">
        <div style="font-size:10px;color:var(--muted);text-transform:uppercase;font-weight:700;letter-spacing:1px">Leave Days</div>
        <div style="font-family:'DM Serif Display',serif;font-size:22px;color:var(--c-leave);margin-top:2px">${totalLeaveDays.toFixed(2)}</div>
        <div style="font-size:10px;color:var(--muted)">${applyReportFilters(state.leaves,"from").length} entries</div>
      </div>
    </div>
  </div>`;

  // ═══════ STAFF WORK SUMMARY (Section 2) ═══════
  const _depts = hv==="daily" ? hrDeptCols(s) : [];   // v347: with a column for the hours of no department
  if(hv==="daily") h+=`<div class="card">
    <div class="sec-hdr" style="display:flex;align-items:center;gap:8px"><span style="background:var(--acc,#C9A84C);color:var(--acc-on,#1B3A6B);font-size:11px;padding:2px 8px;border-radius:12px;font-weight:700">02</span> Staff Work Summary</div>
    <div class="tbl-wrap"><table class="tbl m-cards">
      <thead><tr style="background:linear-gradient(135deg,var(--t1B3A6B,#1B3A6B),var(--t2E5FA3,#2E5FA3));color:white"><th style="color:white">Employee</th>${_depts.map(d=>`<th style="color:white;border-bottom:3px solid ${deptColor(d.name)}">${escapeHtml(d.name.slice(0,8))}</th>`).join("")}<th style="color:white">Total</th><th style="color:white">OT</th><th style="color:white">Travel</th><th style="color:white">Per Diem</th><th style="color:white">Leave</th></tr></thead>
      <tbody>${s.map((r,idx)=>`<tr style="background:${idx%2?'var(--tF5F8FC,#F5F8FC)':'white'}">
        <td><strong style="color:var(--t1B3A6B,#1B3A6B)">${escapeHtml(r.emp)}</strong></td>
        ${_depts.map(d=>`<td style="color:${deptColor(d.name)};font-weight:700">${fmtHM(r.byDept[d.name]||0)}</td>`).join("")}
        <td><strong style="color:var(--t1B3A6B,#1B3A6B)">${fmtHM(r.total)}</strong></td>
        <td style="color:#E65100;font-weight:600">${fmtHM(r.ot)}</td>
        <td style="color:#2E7D32;font-weight:600">${fmtDays(r.tDays)}</td>
        <td style="color:#6A1B9A;font-weight:600">${fmtMoney(r.pd)}</td>
        <td style="color:#C62828;font-weight:600">${(Number(r.leaveDays)||0).toFixed(2)}</td>
      </tr>`).join("")}
      ${!isEmployee()?`<tr style="background:linear-gradient(135deg,var(--acc,#C9A84C),var(--acc-2,#B58E2E));color:var(--acc-on,#1B3A6B)">
        <td><strong>GRAND TOTAL</strong></td>
        ${_depts.map(d=>`<td><strong>${fmtHM(s.reduce((acc,r)=>acc+(r.byDept[d.name]||0),0))}</strong></td>`).join("")}
        <td><strong>${fmtHM(tot("total"))}</strong></td>
        <td><strong>${fmtHM(tot("ot"))}</strong></td>
        <td><strong>${fmtDays(tot("tDays"))}</strong></td>
        <td><strong>${fmtMoney(tot("pd"))}</strong></td>
        <td><strong>${totalLeaveDays.toFixed(2)}</strong></td></tr>`:""}
      </tbody></table></div>
  </div>`;
  // v287: who changed type (Outsource ↔ Internal) or left during the period
  if(hv==="daily"){ const _ec = empChangeHTML(empChangeRows(emps), true);
    if(_ec) h+=`<div class="card emp-chg">
      <div class="sec-hdr">\u{1F5C2}\uFE0F Employment changes in this period</div>
      <div style="font-size:11px;color:var(--muted);margin:-4px 0 8px">Each part counts only the entries dated inside it.</div>
      ${_ec}</div>`; }

  // ═══════ LEAVES SECTION (Section 3) — NEW ═══════
  if(hv==="leaves"){
  h+=`<div class="card">
    <div class="sec-hdr" style="display:flex;align-items:center;gap:8px"><span style="background:var(--acc,#C9A84C);color:var(--acc-on,#1B3A6B);font-size:11px;padding:2px 8px;border-radius:12px;font-weight:700">03</span> Employee Leaves</div>
    ${state.leaves.length===0?`<div class="empty">No leaves recorded</div>`:`
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:8px;margin-bottom:14px">
      ${LEAVE_TYPES.map(lt=>{
        const total = s.reduce((sum,r)=>sum+(r.leaveBreakdown?.[lt.id]||0),0);
        if(total===0) return '';
        return `<div style="border:1px solid var(--line);border-left:4px solid ${lt.color};border-radius:8px;padding:10px;background:var(--card)">
          <div style="font-size:10px;color:var(--muted);text-transform:uppercase;font-weight:700;letter-spacing:0.5px">${lt.label}</div>
          <div style="font-family:'DM Serif Display',serif;font-size:18px;color:${lt.color};margin-top:2px">${fmtDays(total)}</div>
          <div style="font-size:10px;color:var(--muted)">days</div>
        </div>`;
      }).filter(Boolean).join("")}
    </div>`}
  </div>`;

  emps.forEach(emp=>{
    const my=(grp("L", state.leaves, "from")[emp]||[]);
    if(my.length===0) return;
    const sub=my.reduce((a,r)=>a+_leaveDaysOf(r),0);   // v347: as the summary counts an older leave saved without its days
    h+=`<div class="card" style="border-left:4px solid #C62828">
      <div style="display:flex;align-items:center;justify-content:space-between;padding:6px 0">
        <strong style="color:var(--t1B3A6B,#1B3A6B)">📅 ${employeeBadge(emp)}</strong>
        <span style="background:#C62828;color:white;padding:3px 10px;border-radius:12px;font-size:11px;font-weight:700">${daysWord(sub)}</span>
      </div>
      <div class="tbl-wrap"><table class="tbl m-cards">
        <thead><tr><th>Type</th><th>From</th><th>To</th><th>Days</th><th>Notes</th></tr></thead>
        <tbody>${my.slice().sort((a,b)=>(b.from||"").localeCompare(a.from||"")).map(r=>`<tr>
          <td>${leaveTypeBadge(r.type)}</td>
          <td>${escapeHtml(r.from||'')}</td>
          <td>${escapeHtml(r.to||'')}</td>
          <td><strong style="color:${leaveTypeInfo(r.type).color}">${fmtDays(_leaveDaysOf(r))}</strong></td>
          <td style="font-size:12px;color:var(--muted)">${escapeHtml(r.notes||'—')}</td>
        </tr>`).join("")}</tbody>
      </table></div>
    </div>`;
  });

  }
  // ═══════ OVERTIME (Section 4) ═══════
  if(hv==="overtime"){
  // v285: hours by kind of day first — what each hour is paid at depends on it.
  { const _gOx = grp("O", state.overtime), _bd = otByDayRows(emps, _gOx);
    if(_bd.rows.length) h+=`<div class="card">
      <div class="sec-hdr">\u{1F5D3}\uFE0F Overtime by kind of day</div>
      <p style="font-size:11px;color:var(--muted);margin:4px 0 10px;line-height:1.6">Weekends and holidays come from Settings \u203a Date &amp; Time; their rates from Finance.${(otRatesDiffer()||otMultFor("work")!==1)?" Paid hours = each hour \u00d7 its day\u2019s rate.":""}</p>
      ${otByDayTableHTML(_bd, true)}</div>`; }
  h+=`<div class="card">
    <div class="sec-hdr" style="display:flex;align-items:center;gap:8px"><span style="background:var(--acc,#C9A84C);color:var(--acc-on,#1B3A6B);font-size:11px;padding:2px 8px;border-radius:12px;font-weight:700">04</span> Overtime by Employee</div>`;
  emps.forEach(emp=>{
    const my=(grp("O", state.overtime)[emp]||[]);
    const sub=my.reduce((a,r)=>a+Number(r.hours||0),0);
    h+=`<div style="border:1px solid var(--line);border-radius:12px;margin-bottom:10px;overflow:hidden;border-left:4px solid #E65100">
      <div style="background:linear-gradient(135deg,var(--t1B3A6B,#1B3A6B),var(--t2E5FA3,#2E5FA3));color:white;padding:8px 12px;font-weight:700;font-size:12px;display:flex;justify-content:space-between;align-items:center">
        <span>▶ ${employeeBadge(emp)}</span>
        <span style="background:var(--acc,#C9A84C);color:var(--acc-on,#1B3A6B);padding:2px 10px;border-radius:12px;font-size:11px">${my.length} entries</span>
      </div>
      ${my.length===0?`<div class="empty">No overtime</div>`:`<div class="tbl-wrap"><table class="tbl m-cards">
        <thead><tr><th>Date</th><th>Day</th><th>Hrs</th><th>Project</th><th>Location</th></tr></thead>
        <tbody>${my.map((r,idx)=>`<tr style="background:${idx%2?'var(--tF5F8FC,#F5F8FC)':'white'}"><td>${fmtDate(r.date)}</td><td>${r.day||""}${otDayTag(r.date, r.employee)?" "+otDayTag(r.date, r.employee):""}</td><td><strong style="color:#E65100">${fmtHM(r.hours)}</strong></td><td>${escapeHtml(r.project||"—")}${recCodeTag(r)?`<br>${recCodeTag(r)}`:""}</td><td>${escapeHtml(r.location||"—")}</td></tr>`).join("")}</tbody></table></div>`}
      <div style="background:linear-gradient(135deg,#E65100,#BF360C);color:white;padding:8px 12px;font-weight:700;font-size:12px;display:flex;justify-content:space-between"><span>Subtotal</span><span>${fmtHM(sub)}</span></div>
    </div>`;
  });
  h+=`</div>`;
  h+=_hrChargeCard(emps,"overtime");

  }
  // ═══════ TRAVEL (Section 5) ═══════
  if(hv==="travel"){
  h+=`<div class="card">
    <div class="sec-hdr" style="display:flex;align-items:center;gap:8px"><span style="background:var(--acc,#C9A84C);color:var(--acc-on,#1B3A6B);font-size:11px;padding:2px 8px;border-radius:12px;font-weight:700">05</span> Travel by Employee</div>`;
  emps.forEach(emp=>{
    const my=(grp("T", state.travel)[emp]||[]);
    const sd=my.reduce((a,r)=>a+Number(r.days||0),0);
    const sp=my.reduce((a,r)=>a+Number(r.perDiem||0),0);
    const pdb=perDiemBreakdown(my);   // total / received / outstanding
    h+=`<div style="border:1px solid var(--line);border-radius:12px;margin-bottom:10px;overflow:hidden;border-left:4px solid #2E7D32">
      <div style="background:linear-gradient(135deg,var(--t1B3A6B,#1B3A6B),var(--t2E5FA3,#2E5FA3));color:white;padding:8px 12px;font-weight:700;font-size:12px;display:flex;justify-content:space-between;align-items:center">
        <span>▶ ${employeeBadge(emp)}</span>
        <span style="background:var(--acc,#C9A84C);color:var(--acc-on,#1B3A6B);padding:2px 10px;border-radius:12px;font-size:11px">${my.length} trips</span>
      </div>
      ${my.length===0?`<div class="empty">No travel</div>`:`<div class="tbl-wrap"><table class="tbl m-cards">
        <thead><tr><th>From</th><th>To</th><th>Days</th><th>Project</th><th>Location</th><th>Per Diem</th><th>Status</th></tr></thead>
        <tbody>${my.map((r,idx)=>`<tr style="background:${idx%2?'var(--tF5F8FC,#F5F8FC)':'white'}"><td>${fmtDate(r.date)}</td><td>${(()=>{const t=trEnd(r);return (t&&t!==r.date)?fmtDate(t):'—';})()}</td><td><strong>${fmtDays(r.days)}</strong></td><td>${escapeHtml(r.project||"—")}${recCodeTag(r)?`<br>${recCodeTag(r)}`:""}</td><td>${escapeHtml(r.location||"—")}</td><td><strong style="color:#6A1B9A">${fmtMoney(r.perDiem)}</strong></td><td>${Number(r.perDiem||0)>0
            ? (pdIsReceived(r)
                ? `<span style="color:#2E7D32;font-weight:700">\u2713 Received</span>`
                : `<span style="color:#C62828;font-weight:700">\u23F3 Not received</span>`)
            : ""}</td></tr>`).join("")}</tbody></table></div>`}
      <div style="background:linear-gradient(135deg,#2E7D32,#1B5E20);color:white;padding:8px 12px;font-weight:700;font-size:12px;display:flex;justify-content:space-between"><span>Subtotal</span><span>${daysWord(sd)} · ${fmtMoney(sp)} IQD</span></div>
      ${pdb.total>0?`<div style="display:flex;gap:0;border-top:1px solid var(--line)">
        <div style="flex:1;padding:8px 12px;border-inline-end:1px solid var(--line)">
          <div style="font-size:10px;color:var(--muted);text-transform:uppercase;letter-spacing:.5px;font-weight:700">Per diem total</div>
          <div style="font-size:15px;font-weight:800;color:#6A1B9A">${fmtMoney(pdb.total)} IQD</div>
        </div>
        <div style="flex:1;padding:8px 12px;border-inline-end:1px solid var(--line)">
          <div style="font-size:10px;color:var(--muted);text-transform:uppercase;letter-spacing:.5px;font-weight:700">\u2713 Received</div>
          <div style="font-size:15px;font-weight:800;color:#2E7D32">${fmtMoney(pdb.received)} IQD</div>
          <div style="font-size:10px;color:var(--muted)">${pdb.receivedTrips} trip${pdb.receivedTrips===1?"":"s"}</div>
        </div>
        <div style="flex:1;padding:8px 12px">
          <div style="font-size:10px;color:var(--muted);text-transform:uppercase;letter-spacing:.5px;font-weight:700">\u23F3 Not received</div>
          <div style="font-size:15px;font-weight:800;color:${pdb.pending>0?"#C62828":"var(--muted)"}">${fmtMoney(pdb.pending)} IQD</div>
          <div style="font-size:10px;color:var(--muted)">${pdb.pendingTrips} trip${pdb.pendingTrips===1?"":"s"}</div>
        </div>
      </div>`:""}
    </div>`;
  });
  h+=`</div>`;
  h+=_hrChargeCard(emps,"travel");

  // Footer
  }
  if(hv==="travel") h+=`<div class="card" style="background:var(--tF5F8FC,#F5F8FC);text-align:center;padding:14px;font-size:11px;color:var(--muted);border:1px dashed var(--line)">
    <strong style="color:var(--t1B3A6B,#1B3A6B)">EjafTech Operations</strong> · Confidential HR Document · Generated by Girêk
  </div>`;

  return h;
}

// ═══════════════════════════════════════════════════════════════════════
//  PROJECTS (HR+)
// ═══════════════════════════════════════════════════════════════════════
// ═══════════════════════════════════════════════════════════════════════
//  PROJECTS IMPORT MODULE (CSV / Excel)
//  Columns expected: Project | Site | Equipment | Specifications
//  Imports into a chosen department, merging with existing data.
//  Equipment shape on a site: { name, spec } stored inside project.sites[].equipment
// ═══════════════════════════════════════════════════════════════════════

// Trigger a hidden file picker for a given department
window.importProjectsForDept = function(deptName){
  if(!isAdmin()) return toast("Admin only");
  // v342: parseImportFile loads the spreadsheet reader itself (it loads on first use)
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = '.csv,.xlsx,.xls';
  input.onchange = (e)=>{
    const file = e.target.files[0];
    if(file) parseImportFile(file, deptName);
  };
  input.click();
};

// Download a sample template so the admin knows the exact columns
window.downloadImportTemplate = async function(){
  if(!await needLib("XLSX","Excel export")) return;
  if(typeof XLSX==="undefined") return toast("Spreadsheet engine not loaded \u2014 reconnect and try again");
  const sample = [
    ["Project","Area Name","Site Name","Status"],
    ["Asia Cell","Erbil Area","Tower-A","Active"],
    ["Asia Cell","Erbil Area","Tower-B","Inactive"],
    ["Asia Cell","Duhok Area","Site-North","Active"],
    ["Down Town","Central Zone","Site-X","Active"],
  ];
  const ws = XLSX.utils.aoa_to_sheet(sample);
  ws['!cols']=[{wch:18},{wch:16},{wch:16},{wch:12}];
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Template");
  XLSX.writeFile(wb, "Girek_Import_Template.xlsx");
  toast("Template downloaded ✓");
};


// ═══════════════════════════════════════════════════════════════════════
//  SMART ANALYTICS — trends, rankings, forecasts & health (all in-memory)
//  Admin + HR · ignores the global period filter on purpose (trends need
//  full history) · works offline (reads only from state).
// ═══════════════════════════════════════════════════════════════════════
function _anMonths(n){
  // v323: months counted from the business day, not the phone's clock or UTC
  const out=[],t=todayStr(),Y=+t.slice(0,4),M=+t.slice(5,7)-1;
  for(let i=n-1;i>=0;i--){const x=new Date(Y,M-i,1);
    out.push(`${x.getFullYear()}-${String(x.getMonth()+1).padStart(2,"0")}`);}
  return out;
}
const _anMLabel=(k)=>["","Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"][Number(k.slice(5,7))]+" "+k.slice(2,4);
function _anSpark(vals,color){
  const w=300,h=64,p=6,mx=Math.max(...vals,1);
  const pts=vals.map((v,i)=>[p+i*(w-2*p)/Math.max(vals.length-1,1), h-p-(v/mx)*(h-2*p)]);
  const line=pts.map((pt,i)=>(i?"L":"M")+pt[0].toFixed(1)+" "+pt[1].toFixed(1)).join(" ");
  const area=line+` L${pts[pts.length-1][0].toFixed(1)} ${h-2} L${pts[0][0].toFixed(1)} ${h-2} Z`;
  return `<svg viewBox="0 0 ${w} ${h}" style="width:100%;height:64px;display:block">
    <path d="${area}" fill="${color}" opacity="0.15"/>
    <path d="${line}" fill="none" stroke="${color}" stroke-width="2.5" stroke-linecap="round"/>
    ${pts.map(pt=>`<circle cx="${pt[0].toFixed(1)}" cy="${pt[1].toFixed(1)}" r="2.4" fill="${color}"/>`).join("")}
  </svg>`;
}
function _anBar(label,val,max,color,meta){
  const pct=max>0?Math.max(2,Math.round(val/max*100)):0;
  return `<div class="an-row"><div class="an-rl"><span>${escapeHtml(label)}</span><span class="an-rm">${meta||""}</span></div>
    <div class="an-tr"><div class="an-fl" style="width:${pct}%;background:${color}"></div></div></div>`;
}
function _anDelta(cur,prev){
  if(prev<=0) return cur>0?`<span class="an-up">▲ new</span>`:"";
  const d=Math.round((cur-prev)/prev*100);
  if(d===0) return `<span class="an-eq">— 0%</span>`;
  return d>0?`<span class="an-up">▲ ${d}%</span>`:`<span class="an-dn">▼ ${Math.abs(d)}%</span>`;
}
function renderAnalytics(){
  if(!(isAdmin()||isHR()||hasCap("canAnalytics"))) return `<div class="card"><div class="empty">Admin / HR only.</div></div>`;
  const daily=state.daily||[], devices=state.devices||[], projects=state.projects||[], reqs=state.clientRequests||[];
  const now=new Date(), todayK=todayStr().slice(0,7);
  const months=_anMonths(12), prevK=months[months.length-2];

  // 1) Monthly hours
  const byM={}; daily.forEach(r=>{const k=String(r.date||"").slice(0,7); if(k) byM[k]=(byM[k]||0)+Number(r.duration||0);});
  const series=months.map(k=>byM[k]||0);
  const curM=series[series.length-1], prevM=series[series.length-2]||0;

  // 2) Locations
  const locAll={},locCur={},locPrev={};
  daily.forEach(r=>{const L=r.location||"—",k=String(r.date||"").slice(0,7),m=Number(r.duration||0);
    locAll[L]=(locAll[L]||0)+m; if(k===todayK)locCur[L]=(locCur[L]||0)+m; if(k===prevK)locPrev[L]=(locPrev[L]||0)+m;});
  const locTop=Object.entries(locAll).sort((a,b)=>b[1]-a[1]).slice(0,8);
  const locMax=locTop.length?locTop[0][1]:0, locTotal=Object.values(locAll).reduce((s,v)=>s+v,0);

  // 3) Warranty forecast
  // v347: counted as Assets counts it (v342): covered through its last day, and the
  // devices of an earlier import, whose date has another name, are not left out.
  const parsed=devices.map(d=>{const s=devWarranty(d);const t=s?new Date(s):null;
    return {d,w:(t&&!isNaN(t))?t:null,left:devWarrantyLeft(d)};}).filter(x=>x.w&&x.left!==null);
  const expired=parsed.filter(x=>x.left<0);
  const in30=parsed.filter(x=>x.left>=0&&x.left<=30);
  const fut={}; parsed.forEach(x=>{const k=x.w.toISOString().slice(0,7); fut[k]=(fut[k]||0)+1;});
  const futMonths=(()=>{const o=[];for(let i=0;i<6;i++){const x=new Date(now.getFullYear(),now.getMonth()+i,1);
    o.push(`${x.getFullYear()}-${String(x.getMonth()+1).padStart(2,"0")}`);}return o;})();
  const futMax=Math.max(...futMonths.map(k=>fut[k]||0),1);
  const soonest=parsed.filter(x=>x.left>=0).sort((a,b)=>a.w-b.w).slice(0,8);

  // 4) Team (last 90d)
  const D=(n)=>_dateAdd(todayStr(), -n);   // v324: days back from the business day, not from UTC
  const d90=D(90),d28=D(28),d56=D(56);
  const emp={},empA={},empB={},empType={};
  daily.forEach(r=>{const e=r.employee||"—",dt=r.date||"",m=Number(r.duration||0);
    if(dt>=d90){emp[e]=(emp[e]||0)+m;const t=r.workType||"";
      if(t){empType[e]=empType[e]||{};empType[e][t]=(empType[e][t]||0)+1;}}
    if(dt>=d28)empA[e]=(empA[e]||0)+m; else if(dt>=d56)empB[e]=(empB[e]||0)+m;});
  const empTop=Object.entries(emp).sort((a,b)=>b[1]-a[1]).slice(0,8);
  const empMax=empTop.length?empTop[0][1]:0;
  const topType=(e)=>{const t=Object.entries(empType[e]||{}).sort((a,b)=>b[1]-a[1]);return t.length?t[0][0]:"";};

  // 5) Project health
  const projHrs={}; daily.forEach(r=>projectList(r).forEach(p=>{projHrs[p]=(projHrs[p]||0)+projectShare(r,p,"duration");}));   // v342: a shared entry by its shares
  const health=projects.filter(p=>Number(p.estimatedHours||0)>0).map(p=>{
    const est=Number(p.estimatedHours), used=projHrs[(p.name||"").trim()]||0;   // both in HOURS (duration is hours; fmtHM expects hours)
    return {name:p.name,used,est,pct:Math.round(used/est*100),status:p.status||"",fin:REQ_FINAL_RE.test(p.status||"")};
  }).sort((a,b)=>(a.fin-b.fin)||(b.pct-a.pct));   // active first, closed at the bottom

  // ── Apple-style progress ring per project ──
  const _RC=2*Math.PI*52;
  const _ring=(p)=>{
    const cap=Math.min(Math.max(p.pct,0),100), dash=(cap/100)*_RC;
    const col=p.fin?"var(--t8496AC,#8496AC)":(p.pct>100?"#C62828":p.pct>=80?"#E65100":"#2E7D32");
    const flag=p.fin?"✓ Closed":(p.pct>100?"⚠ Over":p.pct>=80?"Watch":"On track");
    return `<div class="ringc"${p.fin?' style="opacity:.62"':''}>
      <svg viewBox="0 0 120 120" class="ring-svg">
        <circle cx="60" cy="60" r="52" fill="none" stroke="var(--line)" stroke-width="11"/>
        <circle cx="60" cy="60" r="52" fill="none" stroke="${col}" stroke-width="11" stroke-linecap="round"
          stroke-dasharray="${dash.toFixed(1)} ${_RC.toFixed(1)}" transform="rotate(-90 60 60)" class="ring-arc"/>
        <text x="60" y="57" text-anchor="middle" class="ring-num" fill="${col}">${p.pct}%</text>
        <text x="60" y="77" text-anchor="middle" class="ring-sub">${flag}</text>
      </svg>
      <div class="ring-name" title="${escapeHtml(p.name)}">${escapeHtml(p.name)}</div>
      ${p.status?`<div class="ring-st">${escapeHtml(p.status)}</div>`:""}
      <div class="ring-hrs">${fmtHM(p.used)} of ${fmtHM(p.est)}</div>
    </div>`;};

  // ── GitHub-style team activity heatmap (last 12 weeks) ──
  const _hmMap={}; let _hmTot=0,_hmMax=0;
  // v342: only the twelve weeks drawn below — the total said "in 12 weeks" but added every entry ever logged.
  const _hmFrom=(()=>{const d=new Date();d.setHours(0,0,0,0);d.setDate(d.getDate()-(d.getDay()+77));
    return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;})(), _hmTo=todayStr();
  // Each entry contributes to the day (or two days) it actually covered, so a
  // night shift lights up both squares in the proportion worked. The running
  // total is added per SEGMENT, not per entry, or a split shift would be
  // counted twice.
  visibleRows(state.daily).forEach(x=>{
    daySegments(x).forEach(sg=>{
      if(!sg.date || sg.date<_hmFrom || sg.date>_hmTo) return;
      const v=(_hmMap[sg.date]=(_hmMap[sg.date]||0)+sg.hours);
      _hmTot+=sg.hours;
      if(v>_hmMax)_hmMax=v;
    });
  });
  const _hmToday=new Date(); _hmToday.setHours(0,0,0,0);
  const _hmStart=new Date(_hmToday); _hmStart.setDate(_hmStart.getDate()-(_hmToday.getDay()+77));  // Sunday, 12 weeks back
  const _hmPal=["var(--line)","#CDE9CF","#8FD096","#4CAF50","#1B5E20"];
  let _hmCells="";
  for(let col=0; col<12; col++){
    for(let row=0; row<7; row++){
      const d=new Date(_hmStart); d.setDate(d.getDate()+col*7+row);
      if(d>_hmToday){ _hmCells+=`<i class="hm-c" style="background:transparent"></i>`; continue; }
      const ds=`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
      const v=_hmMap[ds]||0;
      const lvl=v===0?0:(v<=_hmMax*0.25?1:v<=_hmMax*0.5?2:v<=_hmMax*0.75?3:4);
      _hmCells+=`<i class="hm-c" style="background:${_hmPal[lvl]}" title="${fmtDate(ds)} — ${fmtHM(v)}"></i>`;
    }
  }

  // 6) Requests
  const rCur=reqs.filter(r=>tsDay(r.createdAt).slice(0,7)===todayK).length;
  const rPrev=reqs.filter(r=>tsDay(r.createdAt).slice(0,7)===prevK).length;
  const byStatus={}; reqs.forEach(r=>{const s=r.status||"—";byStatus[s]=(byStatus[s]||0)+1;});
  const byClient={}; reqs.forEach(r=>{const cn=r.clientName||"—";byClient[cn]=(byClient[cn]||0)+1;});
  const clTop=Object.entries(byClient).sort((a,b)=>b[1]-a[1]).slice(0,5);
  const done=reqs.filter(r=>(r.completedAt||r.status==="completed")&&(r.completedAt||r.updatedAt)&&r.createdAt);
  const avgDays=done.length?(done.reduce((s,r)=>s+(new Date(r.completedAt||r.updatedAt)-new Date(r.createdAt))/864e5,0)/done.length).toFixed(1):null;
  // SLA metrics
  // From the one SLA engine (v276): each project's own targets, same verdicts as every screen.
  const _sc=(typeof slaCompliance==="function")?slaCompliance(null):null;
  const slaPct=(_sc&&_sc.completionPct!=null)?_sc.completionPct:null;
  const avgResp=(_sc&&_sc.avgResponseHrs!=null)?_sc.avgResponseHrs.toFixed(1):null;
  const pretty=(s)=>String(s||"").replace(/_/g," ").replace(/\b\w/g,ch=>ch.toUpperCase());

  return `
  <div class="card" style="background:linear-gradient(135deg,var(--t1B3A6B,#1B3A6B),var(--t2E5FA3,#2E5FA3));border:none;color:white">
    <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px">
      <div><div style="font-size:16px;font-weight:700">📊 Smart Analytics</div>
      <div style="font-size:11px;opacity:.75;margin-top:2px">All-time & recent trends · independent of the period filter · works offline</div></div>
      <div style="text-align:right"><div style="font-size:22px;font-weight:700;color:var(--acc,#C9A84C)">${fmtHM(curM)}</div>
      <div class="an-dark" style="font-size:10px;opacity:.9">this month ${_anDelta(curM,prevM)}</div></div>
    </div>
  </div>
  <div class="card">
    <div class="card-title">📈 Monthly Hours — last 12 months</div>
    ${daily.length?_anSpark(series,"var(--acc,#C9A84C)"):'<div class="empty">No work entries yet</div>'}
    <div style="display:flex;justify-content:space-between;font-size:10px;color:var(--muted);margin-top:4px">
      <span>${_anMLabel(months[0])}</span><span>${_anMLabel(months[6])}</span><span>${_anMLabel(months[11])}</span>
    </div>
  </div>
  <div class="an-grid">
    <div class="card">
      <div class="card-title">📍 Top Locations — hours share</div>
      ${locTop.length?locTop.map(([L,v])=>_anBar(L,v,locMax,"var(--t2E5FA3,#2E5FA3)",
        `${fmtHM(v)} · ${locTotal?Math.round(v/locTotal*100):0}% ${_anDelta(locCur[L]||0,locPrev[L]||0)}`)).join(""):'<div class="empty">No data</div>'}
    </div>
    <div class="card">
      <div class="card-title">🛡️ Warranty Forecast</div>
      <div style="display:flex;gap:10px;margin-bottom:12px">
        <div class="an-kpi" style="border-color:#C62828"><div class="an-kv" style="color:#C62828">${expired.length}</div><div class="an-kl">expired</div></div>
        <div class="an-kpi" style="border-color:#E65100"><div class="an-kv" style="color:#E65100">${in30.length}</div><div class="an-kl">&le; 30 days</div></div>
        <div class="an-kpi" style="border-color:#2E7D32"><div class="an-kv" style="color:#2E7D32">${parsed.length}</div><div class="an-kl">tracked</div></div>
      </div>
      ${futMonths.map(k=>_anBar(_anMLabel(k),fut[k]||0,futMax,"#E65100",`${fut[k]||0} device(s)`)).join("")}
      ${soonest.length?`<div style="font-size:11px;color:var(--muted);margin:10px 0 4px;font-weight:700">Soonest to expire:</div>`+
        soonest.map(x=>`<div style="font-size:11px;padding:3px 0;border-bottom:1px solid var(--line)">📟 ${escapeHtml(x.d.deviceName||x.d.model||"Device")} <span style="color:var(--muted)">· ${escapeHtml(x.d.serialNumber||"")} · ${escapeHtml(x.d.site||"")} · <strong>${devWarranty(x.d)}</strong></span></div>`).join(""):""}
    </div>
    <div class="card">
      <div class="card-title">👥 Team Productivity — last 90 days</div>
      ${empTop.length?empTop.map(([e,v])=>_anBar(e,v,empMax,"#6A1B9A",
        `${fmtHM(v)} ${_anDelta(empA[e]||0,empB[e]||0)}${topType(e)?` · ${escapeHtml(topType(e))}`:""}`)).join(""):'<div class="empty">No data</div>'}
      <div style="font-size:10px;color:var(--muted);margin-top:6px">▲▼ compares the last 28 days with the 28 before</div>
    </div>
    <div class="card">
      <div class="card-title">🔥 Team Activity — last 12 weeks</div>
      <div class="hm-wrap"><div class="hm-grid">${_hmCells}</div></div>
      <div class="hm-leg"><span><strong>${fmtHM(_hmTot)}</strong> logged in 12 weeks</span>
        <span class="hm-ll">Less ${_hmPal.map(c=>`<i style="background:${c}"></i>`).join("")} More</span></div>
    </div>
    <div class="card">
      <div class="card-title">🏗️ Project Health — consumed vs estimated</div>
      ${health.length?`<div class="ring-grid">${health.map(_ring).join("")}</div>`:'<div class="empty">Set Estimated Hours on projects to see health</div>'}
    </div>
    <div class="card">
      <div class="card-title">📨 Client Requests</div>
      <div style="display:flex;gap:10px;margin-bottom:12px;flex-wrap:wrap">
        <div class="an-kpi" style="border-color:var(--t03308B,#03308B)"><div class="an-kv" style="color:var(--t03308B,#03308B)">${rCur}</div><div class="an-kl">this month ${_anDelta(rCur,rPrev)}</div></div>
        <div class="an-kpi" style="border-color:#00897B"><div class="an-kv" style="color:#00897B">${avgDays!==null?avgDays+"d":"—"}</div><div class="an-kl">avg completion</div></div>
        <div class="an-kpi" style="border-color:${slaPct===null?'var(--t8496AC,#8496AC)':slaPct>=80?'#2E7D32':'#C62828'}"><div class="an-kv" style="color:${slaPct===null?'var(--t8496AC,#8496AC)':slaPct>=80?'#2E7D32':'#C62828'}">${slaPct!==null?slaPct+"%":"—"}</div><div class="an-kl">SLA compliance</div></div>
        <div class="an-kpi" style="border-color:var(--s1565C0,#1565C0)"><div class="an-kv" style="color:var(--s1565C0,#1565C0)">${avgResp!==null?avgResp+"h":"—"}</div><div class="an-kl">avg first response</div></div>
      </div>
      <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px">
        ${Object.entries(byStatus).map(([s,n])=>`<span style="font-size:11px;font-weight:700;background:var(--tF0F4FF,#F0F4FF);color:var(--t03308B,#03308B);padding:4px 10px;border-radius:12px">${escapeHtml(pretty(s))} · ${n}</span>`).join("")||'<span class="empty">No requests yet</span>'}
      </div>
      ${clTop.length?`<div style="font-size:11px;color:var(--muted);font-weight:700;margin-bottom:4px">Most active clients:</div>`+
        clTop.map(([cn,n])=>_anBar(cn,n,clTop[0][1],"#00897B",`${n} request(s)`)).join(""):""}
    </div>
  </div>`;
}

// ═══════════════════════════════════════════════════════════════════════
//  👑 EXECUTIVE VIEW — one screen for leadership decisions (admin only)
// ═══════════════════════════════════════════════════════════════════════
// SLA compliance + contract margin, the two numbers a manager is actually
// answerable for — and the two nothing in the app could show before.
function execSLAPanel(){
  try{
    // One SLA engine and one P&L engine (v276): these are the same verdicts
    // the Requests list shows and the same money the Finance tab shows.
    const overall = (typeof slaCompliance==="function") ? slaCompliance(null) : null;
    const projects = (state.projects||[]).map(p=>{
      const nm=(p.name||"").trim(); if(!nm) return null;
      const c = slaCompliance(nm);
      const f = (typeof projectFinance==="function") ? projectFinance(nm) : null;
      const e = (f && (f.revenue>0 || f.cost>0)) ? f : null;
      if(!c && !e) return null;
      return {nm, c, e};
    }).filter(Boolean)
      .sort((a,b)=>{
        const bad = x => (x.e && x.e.level==="loss" ? 0 : x.c && x.c.breached ? 1 : 2);
        return bad(a)-bad(b);
      });
    if(!overall && !projects.length) return "";
    const COL = {healthy:"var(--ok)", tight:"var(--warn)", loss:"var(--danger)", unknown:"var(--muted)"};
    const pc = v => v==null ? "var(--muted)" : v>=95 ? "var(--ok)" : v>=85 ? "var(--warn)" : "var(--danger)";
    return `<div class="card">
      <div class="dsh-head"><span class="dsh-h1">⏱ SLA &amp; contract health</span></div>
      <div class="dsh-h2">Service levels against each contract, and what the work has cost against what it pays — the same figures as the Requests list and the Finance P&amp;L</div>
      ${overall?`<div class="sla-strip">
        <div class="sla-cell"><div class="sla-num" style="color:${pc(overall.pct)}">${overall.pct==null?"—":overall.pct+"%"}</div><div class="sla-lab">compliance</div></div>
        <div class="sla-cell"><div class="sla-num" style="color:var(--text)">${overall.total}</div><div class="sla-lab">decided</div></div>
        <div class="sla-cell"><div class="sla-num" style="color:${overall.breached?'var(--danger)':'var(--ok)'}">${overall.breached}</div><div class="sla-lab">breached</div></div>
        <div class="sla-cell"><div class="sla-num" style="color:${overall.open?'var(--warn)':'var(--ok)'}">${overall.open}</div><div class="sla-lab">still open</div></div>
      </div>
      ${(overall.avgResponseHrs!=null||overall.avgCompletionHrs!=null)?`<div class="dsh-h2" style="margin-top:6px">Average response ${overall.avgResponseHrs!=null?overall.avgResponseHrs+"h":"—"} · average completion ${overall.avgCompletionHrs!=null?overall.avgCompletionHrs+"h":"—"}</div>`:""}`
      :`<div class="dsh-h2" style="margin-top:8px">No client requests with timestamps yet — SLA starts measuring from the first one.</div>`}
      ${projects.length?`<div class="tbl-wrap" style="margin-top:12px"><table class="tbl m-cards">
        <thead><tr><th>Project</th><th>Targets</th><th>Compliance</th><th>Cost</th><th>Revenue</th><th>Margin</th></tr></thead>
        <tbody>${projects.slice(0,14).map(x=>{
          const e=x.e, c=x.c, T=projectSLA(x.nm);
          const col = e ? COL[e.level] : "var(--muted)";
          const money = v => (typeof curFmt==="function") ? curFmt(v, e.currency) : Number(v).toLocaleString();
          return `<tr>
            <td style="font-weight:700">${escapeHtml(x.nm)}</td>
            <td style="font-size:var(--f-sm);white-space:nowrap">${T.responseHrs}h / ${T.resolveHrs}h${T.perProject?"":" <span style='color:var(--muted)'>(global)</span>"}</td>
            <td>${c&&c.pct!=null?`<span style="font-weight:700;color:${pc(c.pct)}">${c.pct}%</span>
                  <span style="font-size:var(--f-2xs);color:var(--muted)"> ${c.met}/${c.total}</span>`
                 :(c&&c.open?`<span style="font-size:var(--f-2xs);color:var(--muted)">${c.open} open</span>`:"—")}</td>
            <td>${e?money(e.cost):"—"}</td>
            <td>${e&&e.revenue>0?money(e.revenue):"—"}</td>
            <td style="font-weight:700;color:${col}">${e&&e.margin!==null?`${money(e.margin)} (${e.marginPct}%)`:"—"}</td>
          </tr>`;}).join("")}</tbody></table></div>
      <p style="font-size:var(--f-2xs);color:var(--muted);margin:9px 0 0;line-height:1.6">Targets are response / completion hours. Set each contract's targets, value and hourly cost in <strong>Database → Projects</strong>; blank targets fall back to the global ones in Requests. Cost is the full Finance P&amp;L: labour, overtime, per diem, material and expenses, in each contract's own currency.</p>`:""}
    </div>`;
  }catch(e){ console.error("execSLAPanel",e); return ""; }
}
window.execSLAPanel=execSLAPanel;

function renderExecutive(){
  if(!isAdmin()) return `<div class="card"><div class="empty">Admin only.</div></div>`;
  const now=new Date();
  const mNow=`${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,"0")}`;
  const pv=new Date(now.getFullYear(),now.getMonth()-1,1);
  const mPrev=`${pv.getFullYear()}-${String(pv.getMonth()+1).padStart(2,"0")}`;
  const daily=state.daily||[];
  // A shift that starts on the 31st and ends on the 1st belongs to BOTH months,
  // in the proportion actually worked. Filtering entries by their start date
  // put the whole night in the wrong month at every month boundary.
  const hrs=(m)=>hoursInRange(daily, m+"-01", m+"-31");
  const hNow=hrs(mNow), hPrev=hrs(mPrev);
  const delta=hPrev>0?Math.round((hNow-hPrev)/hPrev*100):null;
  const activeStaff=new Set(daily.filter(r=>(r.date||"").startsWith(mNow)).map(r=>r.employee).filter(Boolean)).size;
  const projActive=(state.projects||[]).filter(p=>!REQ_FINAL_RE.test(p.status||""));
  const projClosed=(state.projects||[]).length-projActive.length;
  const reqs=state.clientRequests||[];
  const init=(typeof reqInitialStatus==="function")?reqInitialStatus():"new";
  const openReq=reqs.filter(r=>!REQ_FINAL_RE.test(r.status||"")).length;
  const _sc=(typeof slaCompliance==="function")?slaCompliance(null):null;
  const slaPct=(_sc&&_sc.completionPct!=null)?_sc.completionPct:null;
  const pc=(typeof pmStatusCounts==="function")?pmStatusCounts():{overdue:0,soon:0};
  const alerts=(typeof computeAlerts==="function")?computeAlerts().slice(0,6):[];
  // portfolio: active projects with monthly hours + budget pct
  const projHrsAll={}, projHrsM={};
  daily.forEach(r=>{const _m=hoursInRange([r], mNow+"-01", mNow+"-31");            // this month's side of midnight only
    projectList(r).forEach(k=>{const q=projectRatio(r,k);                            // v342: a shared entry by its shares
      projHrsAll[k]=(projHrsAll[k]||0)+Number(r.duration||0)*q;
      if(_m) projHrsM[k]=(projHrsM[k]||0)+_m*q;});});
  const port=projActive.map(p=>{const n=(p.name||"").trim();
    const est=Number(p.estimatedHours||0), used=projHrsAll[n]||0;
    return {n, code:(Array.isArray(p.codes)&&p.codes[0])||"", st:p.status||"", est, used,
      pct:est>0?Math.round(used/est*100):null, m:projHrsM[n]||0};
  }).sort((x,y)=>(y.pct||0)-(x.pct||0));
  const by={}; daily.forEach(r=>{ if(!r.employee) return; const _m=hoursInRange([r], mNow+"-01", mNow+"-31"); if(_m) by[r.employee]=(by[r.employee]||0)+_m; });
  const top3=Object.entries(by).sort((a,b)=>b[1]-a[1]).slice(0,3);
  const kpi=(v,l,c2,sub)=>`<div class="ex-k" style="border-top:3px solid ${c2}"><div class="ex-kv" style="color:${c2 === "var(--acc,#C9A84C)" ? "var(--ex-gold)" : c2}">${v}</div><div class="ex-kl">${l}</div>${sub?`<div class="ex-ks">${sub}</div>`:""}</div>`;
  const sevc={high:"#C62828",med:"#E65100",low:"#2E5FA3"};
  return (typeof execSLAPanel==="function"?execSLAPanel():"") + `
  <div class="card" style="background:linear-gradient(135deg,var(--t101F3C,#101F3C),var(--t1B3A6B,#1B3A6B));border:1px solid var(--acc,#C9A84C);color:#fff">
    <div style="font-size:16px;font-weight:700">👑 Executive View</div>
    <div style="font-size:11px;opacity:.72;margin-top:2px">${now.toLocaleDateString("en-GB",{weekday:"long",day:"numeric",month:"long",year:"numeric"})} · live company snapshot</div>
  </div>
  <div class="ex-grid">
    ${kpi(projActive.length,"Active projects","var(--t2E5FA3,#2E5FA3)",projClosed?`+ ${projClosed} closed`:"")}
    ${kpi(fmtHM(hNow),"Man-hours this month","var(--acc,#C9A84C)",delta===null?"":`<span style="color:${delta>=0?'var(--ok)':'var(--danger)'}">${delta>=0?"▲":"▼"} ${Math.abs(delta)}%</span> vs last`)}
    ${kpi(activeStaff,"Active staff","#1F8C86","logged this month")}
    ${kpi(openReq,"Open requests","#6A1B9A",`${reqs.filter(r=>(r.status||init)===init).length} new`)}
    ${kpi(slaPct===null?"—":slaPct+"%","SLA compliance",slaPct===null?"var(--t8496AC,#8496AC)":slaPct>=80?"#2E7D32":"#C62828","completed on promise")}
    ${kpi(pc.overdue,"Maintenance overdue",pc.overdue?"#C62828":"#2E7D32",`${pc.soon} due ≤7d`)}
  </div>
  ${alerts.length?`<div class="card" style="border-left:4px solid var(--acc,#C9A84C)">
    <div class="card-title">⚡ Needs leadership attention</div>
    ${alerts.map((al,i)=>`<button class="ex-al" onclick="(window._alertsCache=computeAlerts())&&_alertGo(${i})">
      <span style="width:7px;height:7px;border-radius:4px;background:${sevc[al.sev]};flex:0 0 auto"></span>
      <span style="font-size:14px">${al.icon}</span>
      <span style="flex:1;text-align:left"><span style="font-weight:700;font-size:12px;display:block">${escapeHtml(al.title)}</span><span style="font-size:10px;color:var(--muted)">${escapeHtml(al.meta||"")}</span></span>
      <span style="color:var(--acc,#C9A84C);font-weight:700">›</span></button>`).join("")}
  </div>`:`<div class="card"><div class="empty empty2"><span class="e-ic">✅</span><div class="e-t">All clear</div><div class="e-m">Nothing needs leadership intervention right now</div></div></div>`}
  <div class="card">
    <div class="card-title">🏗️ Portfolio — active projects</div>
    ${port.length?port.map(p=>`<div class="ex-p">
      <div class="ex-pt"><span style="font-weight:700">${escapeHtml(p.n)}</span>
        ${p.code?`<span class="ex-code">${escapeHtml(p.code)}</span>`:""}
        ${p.st?`<span class="ex-st">${escapeHtml(p.st)}</span>`:""}
        <span style="margin-left:auto;font-size:11px;color:var(--muted)">${fmtHM(p.m)} this month</span></div>
      ${p.pct!==null?`<div class="ex-bar"><div style="width:${Math.min(p.pct,100)}%;background:${p.pct>100?"#C62828":p.pct>=80?"#E65100":"#2E7D32"}"></div></div>
      <div class="ex-ph"><span>${fmtHM(p.used)} of ${fmtHM(p.est)}</span><strong style="color:${p.pct>100?"#C62828":p.pct>=80?"#E65100":"#2E7D32"}">${p.pct}%</strong></div>`
      :`<div class="ex-ph"><span>${fmtHM(p.used)} logged</span><span style="color:var(--muted)">no estimate set</span></div>`}
    </div>`).join(""):'<div class="empty">No active projects.</div>'}
  </div>
  <div class="card">
    <div class="card-title">🏆 Top performers — ${now.toLocaleDateString("en-GB",{month:"long"})}</div>
    ${top3.length?top3.map(([n,h],i)=>`<div class="ai-r"><span>${["🥇","🥈","🥉"][i]} ${escapeHtml(n)}</span><strong>${fmtHM(h)}</strong></div>`).join(""):'<div class="empty">No entries yet this month.</div>'}
  </div>`;
}

// ═══════════════════════════════════════════════════════════════════════
//  🔐 PERMISSIONS MATRIX — capability grants per user (admin only)
// ═══════════════════════════════════════════════════════════════════════
const CAPS=[
  ["canViewReports","📄 Reports","See report tabs"],
  ["canAnalytics","📊 Analytics","See the Analytics tab"],
  ["canAssets","📟 Assets","Open & manage devices"],
  ["canMaintenance","🛠️ Maintenance","Open PM schedules"],
  ["canExport","⬇ Export","PDF / Excel buttons"],
  ["canDrawings","📐 Drawings","See drawings, mark devices installed"],   // v292
  ["canDrawEdit","✏️ Edit drawings","Draw, import and export drawings"],   // v292
  ["canQhse","🦺 QHSE / ISO","Enter QHSE / ISO records (permits, tests, inspections…)"],   // v315
  ["canQhseApprove","✅ QHSE approve","Approve, close, reopen and delete QHSE / ISO records"],   // v315
];
function renderPermissions(){
  if(!isAdmin()) return `<div class="card"><div class="empty">Admin only.</div></div>`;
  return permsMatrixHTML();
}
window.setCap=async function(uid,cap,val){
  const u=(state.users||[]).find(x=>x.id===uid); if(!u)return;
  if(!(await fbSave("users",{...u, id:uid, [cap]:!!val}))) return;
  toast(`🔐 ${val?"Granted":"Revoked"} ✓`);
};

// Reusable matrix (no admin-gate wrapper) — embedded inside the Users tab.
function permsMatrixHTML(){
  const _RO={admin:0,hr:1,support:2,employee:3,client:4};
  const _nm=u=>u.employeeName||u.name||u.email||"";
  const users=(state.users||[]).slice().sort((a,b)=>((_RO[a.role||"employee"]??3)-(_RO[b.role||"employee"]??3))||_nm(a).localeCompare(_nm(b)));
  return `
  <div class="card" style="border-left:4px solid var(--acc,#C9A84C)">
    <div class="card-title">🔐 Permissions</div>
    <p style="font-size:11px;color:var(--muted);margin:4px 0 0;line-height:1.6">Grant extra capabilities to specific people without changing their role. Admins always have everything; HR keeps its built-in access. Changes apply the moment the person's app refreshes.</p>
  </div>
  <div class="card">
    <div class="tbl-wrap"><table class="tbl">
      <thead><tr><th>User</th><th>Role</th>${CAPS.map(c=>`<th title="${c[2]}" style="text-align:center">${c[1]}</th>`).join("")}</tr></thead>
      <tbody>${users.map(u=>{
        const role=u.role||"employee";
        const badge=`<span style="font-size:9px;background:${role==="admin"?"#FFF3D6":role==="client"?"#F3E8FF":"var(--tF0F4FF,#F0F4FF)"};color:${role==="admin"?"#8F6E22":role==="client"?"#6A1B9A":"var(--t03308B,#03308B)"};padding:1px 8px;border-radius:8px;font-weight:700">${escapeHtml(role)}</span>`;
        let cells;
        if(role==="admin"){
          cells=CAPS.map(()=>`<td style="text-align:center"><span title="Built into the Admin role — full access always" style="color:#2E7D32;font-weight:700">✓</span></td>`).join("");
        } else if(role==="client"){
          cells=`<td colspan="${CAPS.length}" style="text-align:center"><button class="btn btn-sm btn-secondary" style="font-size:11px" onclick="switchTab('Clients')">Managed in Clients ↗</button></td>`;
        } else {
          cells=CAPS.map(c=>{
            const hrAuto=(role==="hr")&&["canViewReports","canAnalytics","canAssets","canExport"].includes(c[0]);
            const on=hrAuto||!!u[c[0]];
            return `<td style="text-align:center">${hrAuto
              ?`<span title="Built into the HR role" style="color:#2E7D32;font-weight:700">✓</span>`
              :`<input type="checkbox" ${on?"checked":""} style="width:17px;height:17px;accent-color:var(--acc,#C9A84C);cursor:pointer" onchange="setCap('${u.id}','${c[0]}',this.checked)">`}</td>`;
          }).join("");
        }
        return `<tr><td style="font-weight:700">${escapeHtml(_nm(u)||"—")}</td><td>${badge}</td>${cells}</tr>`;
      }).join("")}</tbody>
    </table></div>
    ${users.length===0?'<div class="empty empty2"><span class="e-ic">👥</span><div class="e-t">No accounts yet</div><div class="e-m">User accounts will appear here for granting</div></div>':""}
  </div>`;
}
window.permsMatrixHTML=permsMatrixHTML;
