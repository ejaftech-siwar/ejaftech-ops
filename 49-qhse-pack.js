// ═══════════════════════════════════════════════════════════════════════════
//  49-qhse-pack.js  (v315)
//  The audit side of QHSE / ISO records:
//   · Audit readiness — the auditor's twelve items, each green (evidence in
//     place), amber (evidence exists but something is open or unapproved),
//     red (nothing recorded) or grey (stated not applicable / nothing to
//     report), with the reason in words.
//   · Open actions — every action from drills, HSE incidents, NCRs and punch
//     lists in one list, overdue first.
//   · Audit pack — one document for a project and period, ordered as the
//     auditor's list: cover, index, then every record in full. PDF, Excel
//     (one sheet per register) or Word.
//   · A real Word (.docx) writer: headings, tables, photos and signatures,
//     page numbers, Arabic paragraphs right to left. Written here in plain
//     JavaScript (a stored zip and the Office Open XML parts), so no new
//     library is loaded.
// ═══════════════════════════════════════════════════════════════════════════

window._qhPack = window._qhPack || {project:"", from:"", to:"", drafts:false, photos:true};

// ── What an auditor would flag on a single record ───────────────────────────
function qhIssuesOf(r){
  const out = [], f = (r && r.f) || {}, rows = (r && r.rows) || {}, t = qhFmtDate;
  const td = (typeof qhToday === "function") ? qhToday() : new Date().toISOString().slice(0, 10);
  if(!r) return out;
  const openActs = (["drl", "hinc"].includes(r.kind) ? rows.acts || [] : []).filter(a => a.st !== "done");      // v347: see qhActions
  const late = openActs.filter(a => a.due && a.due < td);
  // v342: an instrument sent back to the laboratory gets a new entry; the old
  // certificate is then history, not an open point for ever.
  const sn = v => String((v.f || {}).serial || "").trim().toLowerCase();
  const renewed = r.kind === "cal" && sn(r) && qhRecords().some(x => x.kind === "cal" && x.id !== r.id && x.status !== "draft" && sn(x) === sn(r) && String((x.f || {}).due || "") > String(f.due || ""));
  if(r.kind === "cal" && !renewed){ const s = qhCalStatus(r); if(s.k === "expired") out.push("Calibration expired " + t(f.due)); else if(s.k === "due") out.push("Calibration due " + t(f.due)); }
  ["inst"].forEach(k => {
    if(!f[k]) return;
    const c = qhRecords().find(x => x.id === f[k]);
    if(!c) out.push("The instrument record it points to was removed");
    else if(qhCalStatus(c, r.date).k === "expired") out.push("The instrument was out of calibration on " + t(r.date));
  });
  if(r.kind === "ncr" && r.status !== "approved") out.push(f.due && f.due < td ? "Non-conformance open, action due " + t(f.due) : "Non-conformance open");
  if(r.kind === "chg" && f.dec === "pending") out.push("Change waiting for the client's decision");
  if(r.kind === "hinc" && r.status !== "approved") out.push("Incident not closed");
  // v370: from the minute it ends. A permit to 17:00, or to 02:00 of a night shift, was in order until midnight
  if(r.kind === "ptw" && r.status === "submitted" && f.end && String(f.end) < (typeof qhNowLocal === "function" ? qhNowLocal() : td)) out.push("Permit ended " + qhFmtDT(f.end) + " but is not closed out");
  if(r.kind === "snag"){ const o = (rows.items || []).filter(a => a.st !== "done").length; if(o) out.push(o + " punch-list " + (o === 1 ? "item" : "items") + " open"); }
  if(late.length) out.push(late.length + " overdue " + (late.length === 1 ? "action" : "actions"));
  else if(openActs.length && r.status === "approved") out.push(openActs.length + " open " + (openActs.length === 1 ? "action" : "actions"));
  if(["sat", "cbt", "ins"].includes(r.kind)){
    const fails = [].concat(rows.tests || [], rows.links || [], rows.checks || [], rows.devices || []).filter(x => x.res === "fail").length;
    if(fails) out.push(fails + " failed " + (fails === 1 ? "item" : "items") + " to retest");
  }
  if(r.kind === "insp" && f.next && f.next < td){
    // v342: of the same equipment — a check of the next extinguisher is not a check of this one
    const tag = x => String((x.f || {}).tag || "").trim().toLowerCase();
    const newer = qhRecords().some(x => x.kind === "insp" && x.id !== r.id && x.status !== "draft" && (x.f || {}).itype === f.itype && tag(x) === tag(r)
      && placeNow(x.project, x.site) === placeNow(r.project, r.site) && String(x.project || "") === String(r.project || "") && String(x.date || "") > String(r.date || ""));
    if(!newer) out.push("Next inspection was due " + t(f.next));
  }
  if(r.kind === "erp" && f.review && f.review < td) out.push("Plan review was due " + t(f.review));
  if(r.kind === "mon"){ const ev = (rows.read || []).map(x => qhMonEval(x, r)); if(ev.includes("Over limit")) out.push("A reading is over the limit"); else if(ev.includes("Below limit")) out.push("A reading is below the limit"); }   // v347: lighting has a least value
  if(r.kind === "hnd" && r.status === "approved" && (rows.checks || []).some(x => x.res === "no")) out.push("Handover checklist has items not done");
  return out;
}

// Records that count for a project and a period. Company-wide records
// (office plans, drills, the calibration register) count for every project.
function qhScope(project, from, to, withDrafts){
  return qhRecords().filter(r => {
    if(!withDrafts && r.status === "draft") return false;
    if(project && r.project && r.project !== project) return false;
    if(r.kind === "cal" || r.kind === "erp") return true;    // a register, not an event
    const d = String(r.date || "");
    if(from && d < from) return false;
    if(to && d > to) return false;
    return true;
  });
}

// One auditor item: status, reason, and the records behind it.
function qhItemState(item, recs){
  const mine = recs.filter(r => item.kinds.includes(r.kind));
  const stmAll = recs.filter(r => r.kind === "nas" && (r.f || {}).item === item.k), stm = stmAll.filter(r => r.status === "approved");
  const issues = [];
  mine.forEach(r => qhIssuesOf(r).forEach(i => issues.push((r.ref || r.title) + ": " + i)));
  const approved = mine.filter(r => r.status === "approved");
  if(!mine.length && stm.length){
    const s = stm[0].f || {};
    return {k:"grey", lb:s.kind === "nil" ? "Nothing to report" : "Not applicable", why:s.why || "", recs:stm, issues:[]};
  }
  if(!mine.length){
    const hint = item.k === "H6" ? "No incident records. If there were none, approve a “nothing to report” statement for the period."
      : "No records yet. Record the evidence, or approve a “not applicable” statement if this does not apply.";
    return {k:"red", lb:"Missing", why:stmAll.length ? "A statement is recorded but not approved yet." : hint, recs:[], stm:stmAll, issues:[]};
  }
  // What is missing inside the item: Testing needs instruments on the
  // calibration register; Equipment needs both receipt and installation.
  const missing = [];
  if(item.k === "Q2"){ if(!mine.some(r => r.kind === "rcv")) missing.push("no material receiving record"); if(!mine.some(r => r.kind === "ins")) missing.push("no installation inspection"); }
  if(item.k === "Q3"){ if(!mine.some(r => r.kind === "sat" || r.kind === "cbt")) missing.push("no test record"); if(!mine.some(r => r.kind === "cal")) missing.push("no instrument on the calibration register"); }
  if(item.k === "H1"){ if(!mine.some(r => r.kind === "ra")) missing.push("no risk assessment"); }
  const unappr = mine.length - approved.length;
  if(!approved.length || issues.length || missing.length){
    const why = [missing.length ? missing.join(", ") : "", !approved.length ? "nothing approved yet" : (unappr ? unappr + " waiting for approval" : ""),
                 issues.length ? issues.length + (issues.length === 1 ? " open point" : " open points") : ""].filter(Boolean).join(" · ");
    return {k:"amber", lb:"Needs attention", why, recs:mine, stm:stmAll, issues};
  }
  return {k:"green", lb:"Ready", why:approved.length + " approved " + (approved.length === 1 ? "record" : "records") + (unappr ? " · " + unappr + " more waiting" : ""), recs:mine, stm:stmAll, issues:[]};
}
const QH_RAG = {
  green:{bg:"#E8F5E9", fg:"#2E7D32", ic:"\u{1F7E2}"}, amber:{bg:"#FFF3E0", fg:"#E65100", ic:"\u{1F7E0}"},
  red:{bg:"#FDECEA", fg:"#C62828", ic:"\u{1F534}"}, grey:{bg:"#ECEFF1", fg:"#455A64", ic:"⚪"},
};

window.qhPackSet = function(k, v){ window._qhPack[k] = v; render(); };
function _qhScopeBar(){
  const p = window._qhPack, projects = qhProjects();
  return `<div class="form-grid">
    <div class="field"><label>Project</label><select onchange="qhPackSet('project',this.value)">
      <option value="">All projects</option>${projects.map(x => `<option value="${qhEsc(x)}" ${p.project === x ? "selected" : ""}>${qhEsc(x)}</option>`).join("")}</select></div>
    <div class="field"><label>From</label><input type="date" value="${qhEsc(p.from)}" onchange="qhPackSet('from',this.value)"></div>
    <div class="field"><label>To</label><input type="date" value="${qhEsc(p.to)}" onchange="qhPackSet('to',this.value)"></div>
  </div>
  <div style="font-size:10.5px;color:var(--muted);line-height:1.6">Company-wide records count for every project. The calibration register and emergency plans count whatever their date.</div>`;
}

function renderQhseDash(){
  const p = window._qhPack;
  const recs = qhScope(p.project, p.from, p.to, true);
  const rows = QH_ITEMS.map(it => ({it, s:qhItemState(it, recs.filter(r => r.status !== "draft"))}));
  const counts = {green:0, amber:0, red:0, grey:0};
  rows.forEach(x => counts[x.s.k]++);
  const drafts = recs.filter(r => r.status === "draft").length;
  const sect = g => rows.filter(x => x.it.g === g).map(({it, s}) => { const c = QH_RAG[s.k]; return `<div style="border:1px solid var(--line);border-left:5px solid ${c.fg};border-radius:8px;padding:9px 11px;margin-bottom:8px">
      <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
        <span style="font-weight:700">${qhEsc(it.k)} · ${qhEsc(it.lb)}</span>
        <span style="margin-left:auto;background:${c.bg};color:${c.fg};padding:2px 9px;border-radius:10px;font-size:10.5px;font-weight:700">${c.ic} ${qhEsc(s.lb)}</span></div>
      <div style="font-size:11.5px;color:var(--muted);margin-top:4px;line-height:1.6">${qhEsc(s.why)}</div>
      ${s.issues.length ? `<div style="font-size:11.5px;color:#8A4B00;margin-top:4px;line-height:1.6">${s.issues.slice(0, 5).map(i => "⚠ " + qhEsc(i)).join("<br>")}${s.issues.length > 5 ? `<br>… and ${s.issues.length - 5} more` : ""}</div>` : ""}
      <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px">
        ${s.recs.length ? `<button type="button" class="btn btn-sm btn-secondary" onclick="qhDashOpen('${it.k}')">${s.recs.length} ${s.recs.length === 1 ? "record" : "records"}</button>` : ""}
        ${it.kinds.map(k => `<button type="button" class="btn btn-sm btn-secondary" onclick="qhNew('${k}')">+ ${qhEsc(QH_KINDS[k].lb)}</button>`).join("")}
        ${s.k === "red" ? `<button type="button" class="btn btn-sm btn-secondary" onclick="qhNewStatement('${it.k}')">+ Not applicable / nothing to report</button>` : ""}
      </div></div>`; }).join("");
  return `<div class="card">
    <div class="sec-hdr" style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">\u{1F6A6} Audit readiness
      <button type="button" class="btn btn-sm btn-secondary" style="margin-left:auto" onclick="qhGo('home')">← QHSE / ISO</button></div>
    ${_qhScopeBar()}
    <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px">
      ${["green", "amber", "red", "grey"].map(k => `<div style="flex:1;min-width:70px;background:${QH_RAG[k].bg};color:${QH_RAG[k].fg};border-radius:8px;padding:8px;text-align:center">
        <div style="font-size:20px;font-weight:800">${counts[k]}</div><div style="font-size:10.5px">${k === "green" ? "Ready" : k === "amber" ? "Attention" : k === "red" ? "Missing" : "N/A"}</div></div>`).join("")}
    </div>
    ${drafts ? `<div style="font-size:11px;color:var(--muted);margin-top:8px">${drafts} ${drafts === 1 ? "draft is" : "drafts are"} not counted until submitted.</div>` : ""}
  </div>
  <div class="card"><div class="sec-hdr">Operations & quality control</div>${sect("qc")}</div>
  <div class="card"><div class="sec-hdr">Health, safety & environment</div>${sect("hse")}</div>
  <div class="card" style="display:flex;gap:8px;flex-wrap:wrap">
    <button type="button" class="btn" style="flex:1" onclick="qhGo('pack')">\u{1F4E6} Make the audit pack</button>
  </div>`;
}
window.qhDashOpen = function(itemK){
  const it = QH_ITEMS.find(x => x.k === itemK); if(!it) return;
  const f = window._qh.filter;
  f.kind = it.kinds.length === 1 ? it.kinds[0] : (it.g === "qc" ? "_qc" : "_hse");
  const p = window._qhPack, s = qhItemState(it, qhScope(p.project, p.from, p.to, false));
  if(s.recs.length && s.recs.every(r => r.kind === "nas")) f.kind = "nas";      // v342: only a statement stands behind it — the list came up empty
  f.project = window._qhPack.project || ""; f.status = ""; f.q = "";
  // v347: exactly the records that were counted. With a project chosen the list left
  // out the company-wide ones (emergency plans, calibration, drills): the button
  // said "1 record" and the list "No records match". Any filter shows the rest again.
  f.only = s.recs.map(r => r.id);
  qhGo("list");
};
window.qhNewStatement = function(itemK){
  qhNew("nas");
  const rec = window._qh.rec; if(!rec) return;
  rec.f.item = itemK;
  if(window._qhPack.project) rec.project = window._qhPack.project;
  const it = QH_ITEMS.find(x => x.k === itemK);
  if(it) rec.title = it.lb + " — statement";
  render();
};

// ── Open actions across records ────────────────────────────────────────────
function qhActions(){
  const out = [], td = qhToday();
  qhRecords().forEach(r => {
    const rows = r.rows || {}, f = r.f || {};
    // v347: of a drill or an incident. The activities of an inspection & test plan are kept
    // under the same name: each stood here with no way to close it, and Testing and
    // commissioning could never read "Ready".
    (["drl", "hinc"].includes(r.kind) ? rows.acts || [] : []).forEach(a => out.push({r, what:a.act || "", own:a.own || "", due:a.due || "", st:a.st || "open"}));
    (r.kind === "snag" ? rows.items || [] : []).forEach(a => out.push({r, what:[a.item, a.loc].filter(Boolean).join(" · "), own:a.resp || "", due:a.due || "", st:a.st || "open"}));
    if(r.kind === "ncr" && (f.ca || f.corr || f.desc)) out.push({r, what:f.ca || f.corr || f.desc, own:"", due:f.due || "", st:r.status === "approved" ? "done" : "open"});
  });
  return out.map(a => Object.assign(a, {late:a.st !== "done" && a.due && a.due < td}))
    .sort((a, b) => (b.late - a.late) || String(a.due || "9999").localeCompare(String(b.due || "9999")));
}
window._qhActAll = window._qhActAll || false;
window.qhActToggle = function(){ window._qhActAll = !window._qhActAll; render(); };
function renderQhseActions(){
  const all = qhActions(), list = window._qhActAll ? all : all.filter(a => a.st !== "done");
  const late = all.filter(a => a.late).length;
  return `<div class="card">
    <div class="sec-hdr" style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">\u{1F4CC} ${window._qhActAll ? "All" : "Open"} actions
      <span style="font-size:11px;color:var(--muted);font-weight:500">${list.length} shown${late ? ` · <span style="color:${statusColor("overdue")}">${late} overdue</span>` : ""}</span>
      <button type="button" class="btn btn-sm btn-secondary" style="margin-left:auto" onclick="qhActToggle()">${window._qhActAll ? "Open only" : "Show done too"}</button>
      <button type="button" class="btn btn-sm btn-secondary" onclick="qhGo('home')">← QHSE / ISO</button></div>
    <div style="font-size:10.5px;color:var(--muted);line-height:1.6">From drills, HSE incidents, non-conformance reports and punch lists. Open the record to update an action.</div>
  </div>
  <div class="card">${list.map(a => `<div onclick="qhOpen('${qhEsc(a.r.id)}')" style="cursor:pointer;padding:8px 2px;border-bottom:1px solid var(--line)">
      <div style="display:flex;gap:8px;align-items:flex-start"><div style="flex:1;font-weight:600">${qhEsc(a.what || "(no description)")}</div>
        <span style="font-size:10.5px;font-weight:700;color:${statusColor(a.st === "done" ? "done" : a.late ? "overdue" : "open")}">${a.st === "done" ? "Done" : a.late ? "Overdue" : "Open"}</span></div>
      <div style="font-size:11px;color:var(--muted)">${qhEsc(a.r.ref || "")} · ${qhEsc((qhKind(a.r.kind) || {}).lb || "")}${a.own ? " · " + qhEsc(a.own) : ""}${a.due ? " · due " + qhEsc(qhFmtDate(a.due)) : ""}</div>
    </div>`).join("") || `<div class="empty">No ${window._qhActAll ? "" : "open "}actions.</div>`}</div>`;
}

// ── The audit pack ─────────────────────────────────────────────────────────
function renderQhsePack(){
  const p = window._qhPack;
  const recs = qhScope(p.project, p.from, p.to, p.drafts);
  const chk = (k, lb) => `<label style="display:flex;align-items:center;gap:6px;font-size:12px;margin:4px 0"><input type="checkbox" ${p[k] ? "checked" : ""} onchange="qhPackSet('${k}',this.checked)"> ${qhEsc(lb)}</label>`;
  return `<div class="card">
    <div class="sec-hdr" style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">\u{1F4E6} Audit pack
      <button type="button" class="btn btn-sm btn-secondary" style="margin-left:auto" onclick="qhGo('home')">← QHSE / ISO</button></div>
    ${_qhScopeBar()}
    ${chk("drafts", "Include drafts")}${chk("photos", "Include photos")}
    <div style="font-size:12px;margin:8px 0">${recs.length} ${recs.length === 1 ? "record" : "records"} in the pack, in the order of the auditor's list: cover, readiness summary, index, then every record in full.</div>
    ${rptFormatToggle(true)}
    <button type="button" class="btn" style="width:100%" ${recs.length ? "" : "disabled"} onclick="qhExportPack()">${_fmtIcon()} Make the audit pack as ${_fmtName()}</button>
    <div style="font-size:10.5px;color:var(--muted);margin-top:6px;line-height:1.6">Excel gives one sheet per register (summary, actions, and each record type). Word is a real .docx. A large pack with many photos takes a little longer to build.</div>
  </div>`;
}
function qhPackBlocks(recs, p){
  const B = [];
  const period = (p.from || p.to) ? `${p.from ? qhFmtDate(p.from) : "start"} to ${p.to ? qhFmtDate(p.to) : "today"}` : "All dates";
  B.push({t:"kv", rows:[["Project", p.project || "All projects"], ["Period", period], ["Records", String(recs.length)], ["Prepared by", qhMe()], ["Prepared on", qhFmtDate(qhToday())]]});
  B.push({t:"h", text:"Readiness against the auditor's list", lvl:2});
  const states = QH_ITEMS.map(it => ({it, s:qhItemState(it, recs)}));
  // v342: a statement next to other records of its item was counted in the pack
  // but left out of the index and never printed.
  const inPack = s => s.recs.concat(s.stm || []);
  B.push({t:"tbl", head:["Item", "Evidence", "Status", "Notes"], rows:states.map(({it, s}) => [it.k + " · " + it.lb, String(s.recs.length), s.lb, s.why])});
  const issues = [].concat(...states.map(x => x.s.issues));
  if(issues.length){ B.push({t:"h", text:"Open points", lvl:3}); B.push({t:"tbl", head:["Point"], rows:issues.map(i => [i])}); }
  B.push({t:"h", text:"Index of records", lvl:2});
  B.push({t:"tbl", head:["Item", "Number", "Date", "Record", "Title", "Status"], rows:[].concat(...states.map(({it, s}) =>
    inPack(s).map(r => [it.k, r.ref || "", qhFmtDate(r.date), (qhKind(r.kind) || {}).lb || r.kind, r.title || "", qhStatusLb(r)])))});
  states.forEach(({it, s}) => {
    if(!inPack(s).length) return;
    B.push({t:"pb"});
    B.push({t:"h", text:it.k + " · " + it.lb, lvl:1});
    inPack(s).sort((a, b) => String(a.kind).localeCompare(String(b.kind)) || String(a.date || "").localeCompare(String(b.date || ""))).forEach((r, i) => {
      if(i) B.push({t:"p", text:" "});
      qhRecordBlocks(r, {heading:true, photos:p.photos}).forEach(b => B.push(b));
    });
  });
  return B;
}
window.qhExportPack = async function(){
  const p = window._qhPack;
  const recs = qhScope(p.project, p.from, p.to, p.drafts);
  if(!recs.length) return toast("No records in the pack");
  if(window._qhPacking) return;
  window._qhPacking = true;
  try{
    const refNo = await generateRefNo("QHSE_AUDIT_PACK", {project:p.project});
    const period = (p.from || p.to) ? `${p.from ? qhFmtDate(p.from) : "start"} to ${p.to ? qhFmtDate(p.to) : "today"}` : "All dates";
    if((window._rptFormat || "pdf") === "excel") return await qhPackExcel(refNo, recs, p, period);
    await qhExportDoc(refNo, "ISO AUDIT PACK", period, qhPackBlocks(recs, p), {project:p.project});
  }catch(e){
    toast("⚠ Could not build the pack: " + ((e && e.message) || e));
  }finally{ window._qhPacking = false; }
};
// Excel: a summary, the actions, and one sheet per record type, each a
// filterable register (the first row of each sheet is its header).
async function qhPackExcel(refNo, recs, p, period){
  if(!await needLib("XLSX", "Excel export")) return;
  const wb = XLSX.utils.book_new(), used = new Set();
  const add = (name, aoa, head) => {
    let n = String(name).replace(/[\\/?*[\]:]/g, " ").slice(0, 31).trim() || "Sheet", i = 2;
    while(used.has(n.toLowerCase())) n = n.slice(0, 28) + " " + (i++);
    used.add(n.toLowerCase());
    const ws = XLSX.utils.aoa_to_sheet(aoa);
    ws["!cols"] = (aoa[head] || []).map((h, c) => ({wch:Math.min(60, Math.max(10, ...aoa.slice(head).map(r => String(r[c] == null ? "" : r[c]).length + 2)))}));
    if(aoa.length > head + 1) ws["!girek"] = {head, last:aoa.length - 1};
    XLSX.utils.book_append_sheet(wb, ws, n);
  };
  // v342: a quantity or a length is a number in the sheet, not text that will not add up
  const num = (C, v) => (C.t === "num" && v !== "" && isFinite(Number(v))) ? Number(v) : v;
  const top = [["ISO audit pack · " + refNo], ["Project: " + (p.project || "All projects") + " · Period: " + period], []];
  add("Summary", top.concat([["Item", "Requirement", "Records", "Status", "Notes"]],
    QH_ITEMS.map(it => { const s = qhItemState(it, recs); return [it.k, it.lb, s.recs.length, s.lb, s.why]; })), 3);
  const acts = qhActions().filter(a => recs.some(r => r.id === a.r.id));
  add("Actions", top.concat([["Record", "Type", "Action", "Owner", "Due", "Status"]],
    acts.map(a => [a.r.ref || "", (qhKind(a.r.kind) || {}).lb || "", a.what, a.own, a.due, a.st === "done" ? "Done" : a.late ? "Overdue" : "Open"])), 3);
  Object.keys(QH_KINDS).forEach(k => {
    const list = recs.filter(r => r.kind === k);
    if(!list.length) return;
    const K = QH_KINDS[k];
    const fields = K.f || [];      // v370: all of them; the correction of an NCR, the scope and steps of a method statement and the activity of a risk assessment were left out without a word
    const head = ["Number", "Date", "Project", "Site", "Title", "Status", "Prepared by", "Approved by"].concat(fields.map(F => F.lb), ["Open points"]);
    const rows = list.sort((a, b) => String(a.date || "").localeCompare(String(b.date || ""))).map(r => {
      const rec = Object.assign({f:{}}, r);
      return [r.ref || "", r.date || "", r.project || "Company-wide", r.site || "", r.title || "", qhStatusLb(r), r.byName || "", r.apprBy || ""]
        .concat(fields.map(F => num(F, qhFieldText(F, rec))), [qhIssuesOf(r).join("; ")]);
    });
    add(K.pre + " · " + K.lb.split(" (")[0], top.concat([head], rows), 3);
    // The table rows of each record, as one more sheet, where the record type has them.
    (K.tb || []).forEach(T => {
      const lines = [];
      list.forEach(r => ((r.rows || {})[T.k] || []).forEach(row => lines.push([r.ref || ""].concat(T.cols.map(C => num(C, qhCellText(C, row, r)))))));
      if(lines.length) add(K.pre + " rows · " + T.lb.split(" (")[0].trim(), top.concat([["Record"].concat(T.cols.map(C => C.lb))], lines), 3);
    });
  });
  // v348: pictures cannot go into a sheet; what was written under them can
  const caps = p.photos === false ? [] : [].concat(...recs.map(r => (r.photos || []).map((x, i) => [r.ref || "", (qhKind(r.kind) || {}).lb || "", "Photo " + (i + 1), phCap(x)]).filter(l => l[3])));
  if(caps.length){
    add("Photo comments", top.concat([["Record", "Type", "Photo", "Comment"]], caps), 3);
    const ws = wb.Sheets[wb.SheetNames[wb.SheetNames.length - 1]], rh = [{}, {}, {}, {}]; ws["!cols"][3] = {wch:90};
    caps.forEach((l, i) => { const rtl = textIsRtl(l[3]);
      ["A", "B", "C", "D"].forEach((c, k) => { const x = ws[c + (i + 5)]; if(x) x.s = {alignment:{vertical:"top", wrapText:k === 3, ...(k === 3 && rtl ? {horizontal:"right", readingOrder:2} : {})}}; });
      rh.push({hpt:Math.min(400, 15 * l[3].split("\n").reduce((n, t) => n + Math.max(1, Math.ceil(t.length / 88)), 0) + 2)}); });
    ws["!rows"] = rh;
  }
  xlSave(wb, qhSafeName(refNo + " ISO audit pack") + ".xlsx");
  toast(refNo + " ✓ Excel workbook saved");
}

// ═══════════════════════════════════════════════════════════════════════════
//  WORD (.docx) WRITER
// ═══════════════════════════════════════════════════════════════════════════
const _QH_CRC = (() => { const t = new Uint32Array(256); for(let n = 0; n < 256; n++){ let c = n; for(let k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1); t[n] = c >>> 0; } return t; })();
function qhCrc32(u8){ let c = 0xFFFFFFFF; for(let i = 0; i < u8.length; i++) c = _QH_CRC[(c ^ u8[i]) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
// A zip with every entry stored (no compression): what Word needs, and small
// enough to write by hand. files: [{name, data:Uint8Array}]
function qhZip(files){
  const enc = new TextEncoder(), now = new Date();
  const dosTime = ((now.getHours() & 31) << 11) | ((now.getMinutes() & 63) << 5) | ((now.getSeconds() / 2) & 31);
  const dosDate = (((Math.max(1980, now.getFullYear()) - 1980) & 127) << 9) | (((now.getMonth() + 1) & 15) << 5) | (now.getDate() & 31);
  const locals = [], centrals = [];
  let off = 0;
  files.forEach(f => {
    const name = enc.encode(f.name), data = f.data, crc = qhCrc32(data);
    const lh = new DataView(new ArrayBuffer(30));
    lh.setUint32(0, 0x04034b50, true); lh.setUint16(4, 20, true); lh.setUint16(6, 0x0800, true); lh.setUint16(8, 0, true);
    lh.setUint16(10, dosTime, true); lh.setUint16(12, dosDate, true); lh.setUint32(14, crc, true);
    lh.setUint32(18, data.length, true); lh.setUint32(22, data.length, true); lh.setUint16(26, name.length, true); lh.setUint16(28, 0, true);
    locals.push(new Uint8Array(lh.buffer), name, data);
    const ch = new DataView(new ArrayBuffer(46));
    ch.setUint32(0, 0x02014b50, true); ch.setUint16(4, 20, true); ch.setUint16(6, 20, true); ch.setUint16(8, 0x0800, true); ch.setUint16(10, 0, true);
    ch.setUint16(12, dosTime, true); ch.setUint16(14, dosDate, true); ch.setUint32(16, crc, true);
    ch.setUint32(20, data.length, true); ch.setUint32(24, data.length, true); ch.setUint16(28, name.length, true);
    ch.setUint16(30, 0, true); ch.setUint16(32, 0, true); ch.setUint16(34, 0, true); ch.setUint16(36, 0, true); ch.setUint32(38, 0, true); ch.setUint32(42, off, true);
    centrals.push(new Uint8Array(ch.buffer), name);
    off += 30 + name.length + data.length;
  });
  const cdSize = centrals.reduce((s, a) => s + a.length, 0);
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true); end.setUint16(8, files.length, true); end.setUint16(10, files.length, true);
  end.setUint32(12, cdSize, true); end.setUint32(16, off, true);
  const parts = locals.concat(centrals, [new Uint8Array(end.buffer)]);
  const out = new Uint8Array(parts.reduce((s, a) => s + a.length, 0));
  let p = 0; parts.forEach(a => { out.set(a, p); p += a.length; });
  return out;
}
function qhB64Bytes(dataUrl){
  const m = /^data:(image\/(png|jpeg|jpg));base64,(.+)$/s.exec(String(dataUrl || ""));
  if(!m) return null;
  try{
    const bin = atob(m[3]), u = new Uint8Array(bin.length);
    for(let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
    return {u, ext:m[2] === "png" ? "png" : "jpeg"};
  }catch(e){ return null; }
}
// Pixel size of a PNG or JPEG, read from its header.
function qhImgSize(u, ext){
  try{
    if(ext === "png"){
      if(u[0] !== 0x89 || u[1] !== 0x50) return null;
      const w = (u[16] << 24 | u[17] << 16 | u[18] << 8 | u[19]) >>> 0, h = (u[20] << 24 | u[21] << 16 | u[22] << 8 | u[23]) >>> 0;
      return (w && h) ? {w, h} : null;
    }
    if(u[0] !== 0xFF || u[1] !== 0xD8) return null;
    let i = 2;
    while(i + 9 < u.length){
      if(u[i] !== 0xFF){ i++; continue; }
      const mk = u[i + 1];
      if(mk === 0xD8 || mk === 0x01 || (mk >= 0xD0 && mk <= 0xD7)){ i += 2; continue; }
      const len = (u[i + 2] << 8) | u[i + 3];
      if(mk >= 0xC0 && mk <= 0xCF && mk !== 0xC4 && mk !== 0xC8 && mk !== 0xCC){
        const h = (u[i + 5] << 8) | u[i + 6], w = (u[i + 7] << 8) | u[i + 8];
        return (w && h) ? {w, h} : null;
      }
      i += 2 + len;
    }
  }catch(e){}
  return null;
}
function qhXml(s){
  return String(s == null ? "" : s).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F￾￿]/g, "")
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}
const _QH_RTL = /[֐-ࣿיִ-﷿ﹰ-﻿]/;

// v347: a line is Arabic when its first letter is, as on paper. One Arabic word
// anywhere turned the whole line round, English and dates with it: "REQ-2026-0001 ·
// Delivery (أحمد)" came out backwards in Word. The Arabic and the other parts
// of a line are separate runs now, each in its own direction.
const _QH_STRONG = /[A-Za-z\u00C0-\u024F\u0370-\u052F\u200E\u0590-\u08FF\uFB1D-\uFDFF\uFE70-\uFEFC]/;
function qhIsRtl(s){ const m = _QH_STRONG.exec(String(s == null ? "" : s).replace(/[\u0660-\u0669\u06F0-\u06F9]/g, "")); return !!m && _QH_RTL.test(m[0]); }
function qhDirRuns(line, base){                                   // → [[text, rtl], …]
  const out = []; let cur = "", dir = null, gap = "";             // gap: spaces, digits and signs between two letters
  const end = next => {                                           // numbers stay with the word before them, the rest goes with the paragraph
    const n = dir === base ? gap.length : ((/^[^]*[\d\u0660-\u0669\u06F0-\u06F9]%?/.exec(gap) || [""])[0].length);
    cur += gap.slice(0, n); gap = gap.slice(n);
    out.push([cur, dir]); cur = ""; if(next == null && gap){ out.push([gap, base]); gap = ""; }
  };
  for(const ch of line){
    const d = /[\u0660-\u0669\u06F0-\u06F9]/.test(ch) || !_QH_STRONG.test(ch) ? null : _QH_RTL.test(ch);
    if(d === null){ gap += ch; continue; }
    if(dir !== null && d !== dir) end(d);
    cur += gap + ch; gap = ""; dir = d;
  }
  if(dir === null) return [[line, base]];
  end(null);
  return out;
}
// Build the .docx: {refNo, title, period, project, blocks} → Blob.
function qhDocxBuild(doc){
  const media = [];   // {name, u}
  let rid = 10, pic = 1;
  const EMU = 9525;   // per pixel at 96 dpi
  const run = (text, o) => {
    const opt = o || {}, base = qhIsRtl(text);
    const pr = rtl => (opt.b ? "<w:b/><w:bCs/>" : "") + (opt.color ? `<w:color w:val="${opt.color}"/>` : "") + (opt.sz ? `<w:sz w:val="${opt.sz}"/><w:szCs w:val="${opt.sz}"/>` : "") + (rtl ? "<w:rtl/>" : "");
    return String(text == null ? "" : text).split("\n").map((ln, i) => (i ? "<w:r><w:br/></w:r>" : "") +
      qhDirRuns(ln, base).map(([t, rtl]) => `<w:r>${pr(rtl) ? `<w:rPr>${pr(rtl)}</w:rPr>` : ""}<w:t xml:space="preserve">${qhXml(t)}</w:t></w:r>`).join("")).join("");
  };
  const para = (text, o) => {
    const opt = o || {}, rtl = qhIsRtl(text), lines = String(text == null ? "" : text).split("\n");
    // lines of both directions: one paragraph for each run of the same one
    const at = lines.findIndex((l, i) => i && _QH_STRONG.test(l) && qhIsRtl(l) !== rtl);
    if(at > 0) return para(lines.slice(0, at).join("\n"), o) + para(lines.slice(at).join("\n"), Object.assign({}, opt, {pb:false}));
    const ppr = (opt.style ? `<w:pStyle w:val="${opt.style}"/>` : "") + (opt.keep ? "<w:keepNext/>" : "") + (opt.pb ? "<w:pageBreakBefore/>" : "")
      + (rtl ? "<w:bidi/>" : "") + (opt.sp != null ? `<w:spacing w:before="0" w:after="${opt.sp}"/>` : "") + (opt.jc ? `<w:jc w:val="${opt.jc}"/>` : "");
    return `<w:p>${ppr ? `<w:pPr>${ppr}</w:pPr>` : ""}${run(text, opt)}</w:p>`;
  };
  const image = (data, maxW, maxH) => {
    const b = qhB64Bytes(data); if(!b) return "";
    const sz = qhImgSize(b.u, b.ext); if(!sz) return "";
    let w = sz.w, h = sz.h;
    const k = Math.min(1, maxW / w, maxH / h); w = Math.max(1, Math.round(w * k)); h = Math.max(1, Math.round(h * k));
    const id = "rId" + (rid++), n = pic++, name = `media/image${n}.${b.ext === "png" ? "png" : "jpeg"}`;
    media.push({name, u:b.u, id, ext:b.ext});
    const cx = w * EMU, cy = h * EMU;
    return `<w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="${cx}" cy="${cy}"/><wp:docPr id="${n}" name="Picture ${n}"/>
<a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture">
<pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:nvPicPr><pic:cNvPr id="${n}" name="image${n}"/><pic:cNvPicPr/></pic:nvPicPr>
<pic:blipFill><a:blip r:embed="${id}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill>
<pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic>
</a:graphicData></a:graphic></wp:inline></w:drawing></w:r>`;
  };
  const W = 9638;   // text width in twips (A4 less 2 cm margins)
  const borders = `<w:tblBorders><w:top w:val="single" w:sz="4" w:color="C9D3E3"/><w:left w:val="single" w:sz="4" w:color="C9D3E3"/><w:bottom w:val="single" w:sz="4" w:color="C9D3E3"/><w:right w:val="single" w:sz="4" w:color="C9D3E3"/><w:insideH w:val="single" w:sz="4" w:color="C9D3E3"/><w:insideV w:val="single" w:sz="4" w:color="C9D3E3"/></w:tblBorders>`;
  const cell = (inner, w, shade) => `<w:tc><w:tcPr><w:tcW w:w="${w}" w:type="dxa"/>${shade ? `<w:shd w:val="clear" w:color="auto" w:fill="${shade}"/>` : ""}</w:tcPr>${inner || "<w:p/>"}</w:tc>`;
  const table = (head, rows, widths) => {
    const n = Math.max(1, (head || rows[0] || []).length);
    const ws = widths || Array.from({length:n}, () => Math.floor(W / n));
    const grid = `<w:tblGrid>${ws.map(x => `<w:gridCol w:w="${x}"/>`).join("")}</w:tblGrid>`;
    const hr = head ? `<w:tr><w:trPr><w:tblHeader/><w:cantSplit/></w:trPr>${head.map((h, i) => cell(para(h, {b:1, color:"FFFFFF", sz:17, sp:0}), ws[i], "03308B")).join("")}</w:tr>` : "";
    const br = rows.map((r, ri) => `<w:tr><w:trPr><w:cantSplit/></w:trPr>${Array.from({length:n}, (_, i) => cell(para(r[i] == null ? "" : r[i], {sz:18, sp:0, b:(!head && i === 0), color:(!head && i === 0) ? "03308B" : ""}), ws[i], (!head && i === 0) ? "F0F4FF" : (head && ri % 2 ? "F5F7FC" : ""))).join("")}</w:tr>`).join("");
    return `<w:tbl><w:tblPr><w:tblW w:w="${W}" w:type="dxa"/>${borders}<w:tblLayout w:type="fixed"/><w:tblCellMar><w:top w:w="50" w:type="dxa"/><w:left w:w="90" w:type="dxa"/><w:bottom w:w="50" w:type="dxa"/><w:right w:w="90" w:type="dxa"/></w:tblCellMar></w:tblPr>${grid}${hr}${br}</w:tbl>` + para("", {sp:60});
  };
  const brand = (typeof reportBrandName === "function") ? reportBrandName() : "EJAF Technology";
  let body = "";
  body += para(brand, {b:1, color:"03308B", sz:20, sp:0});
  body += para(doc.title || "Document", {style:"Title"});
  body += para([doc.refNo, doc.project, doc.period].filter(Boolean).join("  ·  "), {color:"6B7B8F", sz:19, sp:200});
  let pbPending = false;
  (doc.blocks || []).forEach(b => {
    if(b.t === "pb"){ pbPending = true; return; }
    if(b.t === "h"){
      const lvl = Math.min(3, Math.max(1, b.lvl || 1));
      body += para(b.text, {style:"Heading" + lvl, keep:1, pb:pbPending}); pbPending = false; return;
    }
    if(pbPending){ body += para("", {pb:true, sp:0}); pbPending = false; }
    if(b.t === "p") body += para(b.text, {sz:b.small ? 17 : 0, color:b.small ? "6B7B8F" : ""});
    else if(b.t === "kv") body += table(null, b.rows || [], [Math.round(W * 0.32), W - Math.round(W * 0.32)]);
    else if(b.t === "tbl"){
      const n = (b.head || []).length || 1;
      // Narrow columns for short things (results, dates), the rest share.
      const est = (b.head || []).map((h, i) => Math.min(40, Math.max(String(h).length, ...((b.rows || []).slice(0, 40).map(r => String(r[i] == null ? "" : r[i]).length)), 4)));
      const tot = est.reduce((s, x) => s + x, 0) || 1;
      // No column narrower than its longest word, so "Submitted" or a date never breaks mid-word.
      const word = v => Math.max(0, ...String(v == null ? "" : v).split(/\s+/).map(x => x.length));
      const mins = (b.head || []).map((h, i) => Math.min(2400, 200 + 105 * Math.max(4, word(h), ...((b.rows || []).slice(0, 60).map(r => word(r[i]))))));
      let ws = est.map((x, i) => Math.max(mins[i], Math.round(W * x / tot)));
      const over = ws.reduce((s, x) => s + x, 0) - W;
      if(over > 0){
        const room = ws.reduce((s, x, i) => s + (x - mins[i]), 0);
        ws = room >= over ? ws.map((x, i) => Math.floor(x - (x - mins[i]) * over / room)) : ws.map(x => Math.floor(x * W / (W + over)));
      }
      body += table(b.head, b.rows || [], n ? ws : null);
    }else if(b.t === "img"){
      // v348: two to a row, the number and the comment under each; a row is never cut in two
      const cw = Math.floor(W / 2), its = (b.items || []).map((it, i) => ({n:i + 1, t:phCap(it), im:image(it.data, 296, 222)})).filter(x => x.im || x.t);
      const one = x => cell(!x ? "" : (x.im ? `<w:p><w:pPr><w:keepNext/><w:spacing w:before="40" w:after="40"/><w:jc w:val="center"/></w:pPr>${x.im}</w:p>` : "")
        + para("Photo " + x.n, {b:1, color:"03308B", sz:16, sp:x.t ? 0 : 40, jc:qhIsRtl(x.t) ? "right" : ""}) + (x.t ? para(x.t, {sz:18, sp:40}) : ""), cw, "");
      let rows = ""; for(let i = 0; i < its.length; i += 2) rows += `<w:tr><w:trPr><w:cantSplit/></w:trPr>${one(its[i])}${one(its[i + 1])}</w:tr>`;
      if(rows) body += `<w:tbl><w:tblPr><w:tblW w:w="${W}" w:type="dxa"/>${borders}<w:tblLayout w:type="fixed"/><w:tblCellMar><w:top w:w="50" w:type="dxa"/><w:left w:w="90" w:type="dxa"/><w:bottom w:w="50" w:type="dxa"/><w:right w:w="90" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid><w:gridCol w:w="${cw}"/><w:gridCol w:w="${cw}"/></w:tblGrid>${rows}</w:tbl>` + para("", {sp:60});
    }else if(b.t === "sig"){
      const items = b.items || [], n = Math.max(1, items.length), cw = Math.floor(W / n);
      const cells = items.map(s => {
        const im = s.img ? image(s.img, 190, 60) : "";
        return cell(para(s.label, {sz:16, color:"6B7B8F", sp:0}) + para(s.name, {b:1, sp:40})
          + (im ? `<w:p>${im}</w:p>` : para("", {sp:400})) + para(s.at ? "Signed " + s.at : "Date and signature", {sz:16, color:"6B7B8F", sp:0}), cw, "");
      }).join("");
      body += `<w:tbl><w:tblPr><w:tblW w:w="${W}" w:type="dxa"/>${borders}<w:tblLayout w:type="fixed"/></w:tblPr><w:tblGrid>${items.map(() => `<w:gridCol w:w="${cw}"/>`).join("")}</w:tblGrid><w:tr><w:trPr><w:cantSplit/></w:trPr>${cells}</w:tr></w:tbl>` + para("", {sp:60});
    }
  });
  const NS = `xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"`;
  const sect = `<w:sectPr><w:footerReference w:type="default" r:id="rId3"/><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134" w:header="567" w:footer="567" w:gutter="0"/></w:sectPr>`;
  const documentXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<w:document ${NS}><w:body>${body}${sect}</w:body></w:document>`;
  const fld = (code) => `<w:r><w:rPr><w:color w:val="8A97A8"/><w:sz w:val="15"/></w:rPr><w:fldChar w:fldCharType="begin"/></w:r><w:r><w:rPr><w:color w:val="8A97A8"/><w:sz w:val="15"/></w:rPr><w:instrText xml:space="preserve"> ${code} </w:instrText></w:r><w:r><w:rPr><w:color w:val="8A97A8"/><w:sz w:val="15"/></w:rPr><w:fldChar w:fldCharType="separate"/></w:r><w:r><w:rPr><w:color w:val="8A97A8"/><w:sz w:val="15"/></w:rPr><w:t>1</w:t></w:r><w:r><w:rPr><w:color w:val="8A97A8"/><w:sz w:val="15"/></w:rPr><w:fldChar w:fldCharType="end"/></w:r>`;
  const ft = t => `<w:r><w:rPr><w:color w:val="8A97A8"/><w:sz w:val="15"/></w:rPr><w:t xml:space="preserve">${qhXml(t)}</w:t></w:r>`;
  const footerXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<w:ftr ${NS}><w:p><w:pPr><w:jc w:val="center"/></w:pPr>${ft(brand + " · " + (doc.refNo || "") + " · Page ")}${fld("PAGE")}${ft(" of ")}${fld("NUMPAGES")}</w:p></w:ftr>`;
  const stylesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
<w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:eastAsia="Calibri" w:cs="Arial"/><w:sz w:val="20"/><w:szCs w:val="20"/><w:lang w:val="en-GB" w:bidi="ar-SA"/></w:rPr></w:rPrDefault>
<w:pPrDefault><w:pPr><w:spacing w:after="80" w:line="264" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults>
<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/></w:style>
<w:style w:type="paragraph" w:styleId="Title"><w:name w:val="Title"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/><w:pPr><w:spacing w:before="60" w:after="60"/></w:pPr><w:rPr><w:b/><w:bCs/><w:color w:val="03308B"/><w:sz w:val="36"/><w:szCs w:val="36"/></w:rPr></w:style>
<w:style w:type="paragraph" w:styleId="Heading1"><w:name w:val="heading 1"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/><w:pPr><w:keepNext/><w:pBdr><w:bottom w:val="single" w:sz="8" w:space="2" w:color="C9A84C"/></w:pBdr><w:spacing w:before="240" w:after="120"/><w:outlineLvl w:val="0"/></w:pPr><w:rPr><w:b/><w:bCs/><w:color w:val="03308B"/><w:sz w:val="30"/><w:szCs w:val="30"/></w:rPr></w:style>
<w:style w:type="paragraph" w:styleId="Heading2"><w:name w:val="heading 2"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/><w:pPr><w:keepNext/><w:spacing w:before="220" w:after="100"/><w:outlineLvl w:val="1"/></w:pPr><w:rPr><w:b/><w:bCs/><w:color w:val="03308B"/><w:sz w:val="26"/><w:szCs w:val="26"/></w:rPr></w:style>
<w:style w:type="paragraph" w:styleId="Heading3"><w:name w:val="heading 3"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/><w:pPr><w:keepNext/><w:spacing w:before="160" w:after="60"/><w:outlineLvl w:val="2"/></w:pPr><w:rPr><w:b/><w:bCs/><w:color w:val="1B3A6B"/><w:sz w:val="22"/><w:szCs w:val="22"/></w:rPr></w:style>
</w:styles>`;
  const rels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/></Relationships>`;
  const docRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/><Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/footer" Target="footer1.xml"/>${media.map(m => `<Relationship Id="${m.id}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="${m.name}"/>`).join("")}</Relationships>`;
  const types = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/><Default Extension="jpeg" ContentType="image/jpeg"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/><Override PartName="/word/footer1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.footer+xml"/><Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/></Types>`;
  const iso = new Date().toISOString().replace(/\.\d+Z$/, "Z");
  const core = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><dc:title>${qhXml((doc.refNo ? doc.refNo + " " : "") + (doc.title || ""))}</dc:title><dc:creator>${qhXml(qhMe() || brand)}</dc:creator><dcterms:created xsi:type="dcterms:W3CDTF">${iso}</dcterms:created><dcterms:modified xsi:type="dcterms:W3CDTF">${iso}</dcterms:modified></cp:coreProperties>`;
  const enc = new TextEncoder();
  const files = [
    {name:"[Content_Types].xml", data:enc.encode(types)},
    {name:"_rels/.rels", data:enc.encode(rels)},
    {name:"docProps/core.xml", data:enc.encode(core)},
    {name:"word/document.xml", data:enc.encode(documentXml)},
    {name:"word/styles.xml", data:enc.encode(stylesXml)},
    {name:"word/footer1.xml", data:enc.encode(footerXml)},
    {name:"word/_rels/document.xml.rels", data:enc.encode(docRels)},
  ].concat(media.map(m => ({name:"word/" + m.name, data:m.u})));
  return new Blob([qhZip(files)], {type:"application/vnd.openxmlformats-officedocument.wordprocessingml.document"});
}

Object.assign(window, {qhIssuesOf, qhScope, qhItemState, qhActions, qhPackBlocks, qhPackExcel, qhZip, qhCrc32, qhImgSize, qhDocxBuild, qhIsRtl, qhDirRuns,
  renderQhseDash, renderQhseActions, renderQhsePack});

// The last definition of the QHSE part: its presence tells the loader that
// both files are in.
window._qhReady = function(){ return true; };
