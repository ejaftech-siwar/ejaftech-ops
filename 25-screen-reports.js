// ═════════════════════════════════════════════════════════════════════
//  REPORTS FROM WHAT IS ON SCREEN (v280)
// ═════════════════════════════════════════════════════════════════════
//  1. A person found through search shows their whole working picture —
//     hours, projects, overtime, travel, leave, advances, expense reports.
//     That picture now has a date range, and leaves as an Employee Report:
//     a branded PDF and an Excel workbook with one sheet per subject.
//  2. A card under Daily Log → Location Statistics opens every activity
//     logged at that location for a chosen date range, with the same two
//     exports (Location Report).
//  Both read the very records the screens read, so the printed report is
//  what was shown — complete, where the screen shows only the first rows.
//  Money keeps the dual-currency rule: dollars and dinars are never added
//  together; each has its own column and its own total. Sections with
//  nothing in them are left out rather than printed empty.

window._p360   = window._p360   || {preset:"all"};
window._loc360 = window._loc360 || null;          // {name, preset, from, to}

const R360_PRESETS = [
  {k:"period", lb:"This period"},
  {k:"month",  lb:"This month"},
  {k:"last",   lb:"Last month"},
  {k:"year",   lb:"This year"},
  {k:"all",    lb:"All time"},
];
function _r360Ymd(y, m, d){ return `${y}-${String(m).padStart(2,"0")}-${String(d).padStart(2,"0")}`; }
function _r360Day(ymd){
  const dt = new Date(String(ymd||"") + "T00:00:00");
  return isNaN(dt.getTime()) ? String(ymd||"") : dt.toLocaleDateString("en-GB",{day:"2-digit", month:"short", year:"numeric"});
}
function r360Label(from, to){
  if(!from && !to) return "All time";
  if(from && to) return `${_r360Day(from)} → ${_r360Day(to)}`;
  return from ? `From ${_r360Day(from)}` : `Until ${_r360Day(to)}`;
}
// The range a preset stands for, worked out from the app's own clock (a
// manual date set in Settings moves "this month" with it).
function r360Resolve(st){
  const s = st || {};
  const t = today();
  const y = +t.slice(0,4), m = +t.slice(5,7);
  const dim = (yy, mm) => new Date(yy, mm, 0).getDate();
  let from = "", to = "";
  switch(s.preset){
    case "period": from = getPeriodFrom(); to = getPeriodTo(); break;
    case "month":  from = _r360Ymd(y, m, 1); to = _r360Ymd(y, m, dim(y, m)); break;
    case "last": {
      const py = m === 1 ? y - 1 : y, pm = m === 1 ? 12 : m - 1;
      from = _r360Ymd(py, pm, 1); to = _r360Ymd(py, pm, dim(py, pm)); break;
    }
    case "year":   from = _r360Ymd(y, 1, 1); to = _r360Ymd(y, 12, 31); break;
    case "custom": from = s.from || ""; to = s.to || ""; break;
    default: from = ""; to = "";
  }
  if(from && to && from > to){ const x = from; from = to; to = x; }
  return {from, to, label:r360Label(from, to)};
}
function _r360In(d, rg){
  if(!rg || (!rg.from && !rg.to)) return true;
  const x = String(d || "").slice(0,10);
  if(!x) return false;
  return (!rg.from || x >= rg.from) && (!rg.to || x <= rg.to);
}
// A record that spans days (a trip, a leave) belongs to a range it touches.
function _r360Touches(a, b, rg){
  if(!rg || (!rg.from && !rg.to)) return true;
  const s = String(a || "").slice(0,10), e = String(b || a || "").slice(0,10);
  if(!s) return false;
  return (!rg.to || s <= rg.to) && (!rg.from || e >= rg.from);
}
const _r360Sum = (rows, f) => (rows || []).reduce((s, r) => s + (Number(f(r)) || 0), 0);
const _r360H2 = h => Math.round((Number(h) || 0) * 100) / 100;          // decimal hours for Excel
const _r360Usd = v => (Number(v) || 0) ? "$" + (Number(v) || 0).toLocaleString("en-US", {minimumFractionDigits:2, maximumFractionDigits:2}) : "—";
const _r360Iqd = v => (Number(v) || 0) ? Math.round(Number(v) || 0).toLocaleString("en-US") + " IQD" : "—";
// Two currencies are shown one under the other — side by side with a "+"
// they read as a sum, and dollars and dinars are never summed (×60 rule).
function _r360Money(usd, iqd, sep){
  const p = [];
  if(Number(usd)) p.push(_r360Usd(usd));
  if(Number(iqd)) p.push(_r360Iqd(iqd));
  return p.map(x => `<span style="white-space:nowrap">${x}</span>`).join(sep || "<br>") || "—";
}
function _r360Place(r){
  const loc = placeList(r, "location").join(", ") || String(r.location || "");
  const a = placeList(r, "area").join(", ") || String(r.area || "");
  const s = placeList(r, "site").join(", ") || String(r.site || "");
  return [loc, [a, s].filter(Boolean).join(" › ")].filter(Boolean).join(" · ");
}
function _r360Cat(r){ return [r.taskCategory, r.taskSubcategory].filter(Boolean).join(" › "); }
function _r360Time(r){ return (r.start && r.end) ? `${r.start}–${r.end}` : ""; }
function _r360Safe(s){ return String(s || "").replace(/[^A-Za-z0-9؀-ۿ._-]+/g, "_").replace(/_+/g, "_").slice(0, 40); }

// ── The range bar: presets, two dates, and the exports ────────────────────
window.r360Preset = function(key, k){
  const st = window[key] || {};
  window[key] = Object.assign({}, st, {preset:k});
  delete window[key].from; delete window[key].to;
  render();
};
window.r360Date = function(key, which, v){
  const st = window[key] || {};
  const rg = r360Resolve(st);
  const nx = Object.assign({}, st, {preset:"custom", from:rg.from, to:rg.to});
  nx[which] = v || "";
  window[key] = nx;
  render();
};
function r360Bar(key, pdfFn, xlFn, canExport){
  const st = window[key] || {};
  const rg = r360Resolve(st);
  const pf = getPeriodFrom(), pt = getPeriodTo();
  const per = (pf || pt) ? r360Label(pf, pt) : "";
  return `<div class="r360-bar">
    <div class="r360-chips no-swipe">${R360_PRESETS.map(p => {
      // With no period set in the app, "This period" would equal "All time".
      if(p.k === "period" && !per) return "";
      return `<button type="button" class="r360-chip${st.preset === p.k ? " on" : ""}" onclick="r360Preset('${key}','${p.k}')"${p.k === "period" ? ` title="${escapeHtml(per)}"` : ""}>${p.lb}</button>`;
    }).join("")}</div>
    <div class="r360-row">
      <label class="r360-d"><span>From</span><input type="date" value="${escapeHtml(rg.from)}" onchange="r360Date('${key}','from',this.value)"></label>
      <label class="r360-d"><span>To</span><input type="date" value="${escapeHtml(rg.to)}" onchange="r360Date('${key}','to',this.value)"></label>
      ${canExport ? `<div class="r360-ex">
        <button type="button" class="r360-b pdf" onclick="${pdfFn}()">\u{1F4C4} PDF</button>
        <button type="button" class="r360-b xl" onclick="${xlFn}()">\u{1F4CA} Excel</button>
      </div>` : ""}
    </div>
  </div>`;
}

// ── Shared report pieces ──────────────────────────────────────────────────
function _r360Sec(no, title){
  return `<div class="ksec"><span class="kbad">${String(no).padStart(2,"0")}</span><h3>${escapeHtml(title)}</h3></div>`;
}
function _r360Kpis(cards){
  const c = cards.filter(Boolean);
  if(!c.length) return "";
  const out = [];
  for(let i = 0; i < c.length; i += 4){
    out.push(`<div class="kr">${c.slice(i, i + 4).map(k => `<div class="kc ${k.cls || "kb"}"><div class="kl">${escapeHtml(k.l)}</div><div class="kv">${k.v}</div>${k.s ? `<div class="ks">${escapeHtml(k.s)}</div>` : ""}</div>`).join("")}</div>`);
  }
  return out.join("");
}
// rows: arrays of ready (escaped) HTML; al: "l" | "r" | "c" per column.
function _r360Table(head, rows, al, foot){
  const a = i => (al && al[i] === "r") ? ' style="text-align:right;white-space:nowrap"' : (al && al[i] === "c") ? ' style="text-align:center;white-space:nowrap"' : "";
  return `<table><thead><tr>${head.map((h,i) => `<th${a(i)}>${escapeHtml(h)}</th>`).join("")}</tr></thead>
    <tbody>${rows.map(r => `<tr>${r.map((v,i) => `<td${a(i)}>${v}</td>`).join("")}</tr>`).join("")}</tbody>
    ${foot ? `<tfoot><tr>${foot.map((v,i) => `<td${a(i)}>${v}</td>`).join("")}</tr></tfoot>` : ""}</table>`;
}
// A KPI card holding money: one currency per line, never one sum.
function _r360KMoney(usd, iqd){
  const p = [];
  if(Number(usd)) p.push(_r360Usd(usd));
  if(Number(iqd)) p.push(_r360Iqd(iqd));
  return p.length ? `<span style="font-size:13pt;line-height:1.3;display:block">${p.join("<br>")}</span>` : "—";
}
function _r360Info(rows){
  return `<table style="margin-top:4px"><tbody>${rows.map(([k, v]) => `<tr><td style="width:28%;font-weight:700;color:#03308B">${k}</td><td>${v}</td></tr>`).join("")}</tbody></table>`;
}
// Main line with a quieter second line under it, for dense tables on A4.
function _r360Two(a, b){ return `${a}${b ? `<br><span style="font-size:8pt;color:#6B7B8F">${b}</span>` : ""}`; }
const _r360Nw = t => `<span style="white-space:nowrap">${t}</span>`;
// v281: a record's project code for a table cell; a muted dash when none.
const _r360Code = r => { const c = recCodeText(r);
  return c ? `<strong style="color:#E65100">${escapeHtml(c)}</strong>` : `<span style="color:#9AA7B8">—</span>`; };
function _r360Note(t){ return `<div style="font-size:8.5pt;color:#6B7B8F;margin:4px 0 8px">${escapeHtml(t)}</div>`; }
// The PDF always opens as a PDF here, whatever document format the Reports
// screen was last switched to.
async function _r360OpenPDF(type, label, body, meta){
  const keep = window._rptFormat;
  window._rptFormat = "pdf";
  try{ await openReportPDF(type, label, body, meta); }
  finally{ window._rptFormat = keep; }
}
// One sheet in the house style: company line, report line, period line,
// optional label/value lines, then a table with a total row.
function _r360Ws(spec){
  const A = [], rowsMap = {}, cells = {}, totalFmt = [];
  // The banner spans the widest table on the sheet, so its lines never clip.
  const width = Math.max(2, (spec.head || []).length,
    ...(spec.blocks || []).map(b => (b.head || []).length), ...(spec.pre || []).map(p => p.length));
  A.push([(typeof xlBrandName === "function") ? xlBrandName() : "EJAF TECHNOLOGY"]); rowsMap[0] = "title";
  A.push([spec.title || ""]); rowsMap[1] = "subtitle";
  A.push([spec.sub || ""]);   rowsMap[2] = "subtitle";
  A.push([]);
  (spec.pre || []).forEach(p => {
    const r = A.length;
    A.push(p);
    cells[r + ",0"] = "label";
    p.forEach((v, c) => { if(c > 0) cells[r + "," + c] = _r360PreStyle(p[0], v); });
  });
  if((spec.pre || []).length) A.push([]);
  const heads = [];   // v282: where each table's header row is
  (spec.blocks || []).forEach(b => {
    if(b.section){ rowsMap[A.length] = "section"; A.push([b.section]); }
    heads.push({head:A.length, last:A.length + b.rows.length});
    rowsMap[A.length] = "header"; A.push(b.head);
    b.rows.forEach(r => {
      const ri = A.length; A.push(r);
      (b.styles || []).forEach((s, c) => { if(s) cells[ri + "," + c] = s; });
    });
    if(b.total){
      const ri = A.length;
      rowsMap[ri] = "total"; A.push(b.total);
      (b.styles || []).forEach((s, c) => { if(s === "usd" || s === "iqd" || s === "int") totalFmt.push([ri, c, s]); });
    }
    A.push([]);
  });
  const ws = XLSX.utils.aoa_to_sheet(A);
  ws["!merges"] = [0,1,2].map(r => ({s:{r, c:0}, e:{r, c:width - 1}}));
  xlDress(ws, {rows:rowsMap, cells, cols:(spec.cols || []).map(w => ({wch:w})), rowsHt:[{hpt:26},{hpt:18},{hpt:16}]});
  // A dinar total reads as dinars and a count as a count, in the total row too.
  totalFmt.forEach(([r, c, st]) => {
    const cell = ws[XLSX.utils.encode_cell({r, c})];
    if(cell && cell.t === "n" && cell.s) cell.s = Object.assign({}, cell.s, {numFmt:xlStyle(st).numFmt});
  });
  // One table on the sheet: its header freezes and filters (see xlSave).
  if(heads.length === 1 && !(spec.pre || []).length) ws["!girek"] = heads[0];
  return ws;
}
// A summary line's number takes its meaning from its label: dollars,
// dinars, hours (two decimals) or a plain count.
function _r360PreStyle(label, v){
  if(typeof v !== "number") return "cell";
  const l = String(label || "");
  if(/\(USD\)/.test(l)) return "usd";
  if(/\(IQD\)/.test(l)) return "iqd";
  if(/hours|days/i.test(l) && !Number.isInteger(v)) return "num";
  if(/hours/i.test(l)) return "num";
  return "int";
}
function _r360Wb(sheets, file){
  const wb = XLSX.utils.book_new();
  const used = {};
  sheets.filter(Boolean).forEach(s => {
    let n = String(s.name || "Sheet").replace(/[\\\/\?\*\[\]:]/g, " ").slice(0, 31) || "Sheet";
    while(used[n]) n = n.slice(0, 28) + " " + (Object.keys(used).length + 1);
    used[n] = 1;
    XLSX.utils.book_append_sheet(wb, s.ws, n);
  });
  xlSave(wb, file);
}

// ═══ EMPLOYEE REPORT ═══════════════════════════════════════════════════
function _r360Person(name){
  const n = String(name || "").trim();
  const u = (state.users || []).find(x => String(x.employeeName || x.name || "").trim() === n) || {};
  const t = (state.nametagEmployees || []).find(x => String(x.name || "").trim() === n) || {};
  const role = u.role ? (String(u.role).charAt(0).toUpperCase() + String(u.role).slice(1)) : "";
  // v287: departments are saved as userDept (accounts) and dept (nametags);
  // the type follows its dated history, and the last working day is shown.
  const hist = (typeof empTypeText === "function") ? empTypeText(n) : "";
  return {name:n, role, title:t.title || u.jobTitle || u.title || "", branch:u.branch || t.branch || "",   // v283: a user's Job Title counts
          dept:u.userDept || u.department || t.dept || t.department || "", email:u.email || "",
          type:hist || (t.type === "external" ? "External / outsource" : ""),
          left:(typeof empLeftOn === "function") ? empLeftOn(n) : ""};
}
function _r360ApprNote(d){   // v342: entries sent back are in the hours too, so the page says so
  const t = [d.pending ? `${d.pending} still awaiting approval` : "", d.returned ? `${d.returned} returned to the employee and not approved` : ""].filter(Boolean);
  return t.length ? _r360Note(`Of these entries, ${t.join(" and ")}.`) : "";
}
// v342: [project, its share of the hours]. An entry shared by two projects was
// listed as a third project called "A, B".
function _r360Projects(r){
  const ps = projectNamesIn([r]);
  return ps.length < 2 ? [[ps[0] || String(r.project || "").trim() || "—", Number(r.duration || 0)]]
                       : ps.map(p => [p, projectShare(r, p, "duration")]);
}
const _r360LvType = t => ((typeof LEAVE_TYPES !== "undefined" && LEAVE_TYPES.find(x => x.id === t)) || {}).label || String(t || "Leave");
function empReportData(name, rg){
  const n = String(name || "").trim();
  const eq = v => String(v || "").trim() === n;
  const from = (rg && rg.from) || "", to = (rg && rg.to) || "";
  const byDate = (a, b) => String(a.date || "").localeCompare(String(b.date || "")) ||
                           String(a.start || "").localeCompare(String(b.start || "")) ||
                           (Number(a.entryNo || 0) - Number(b.entryNo || 0));
  const daily  = rowsInRange((state.daily || []).filter(r => eq(r.employee)), from, to).sort(byDate);
  const ot     = rowsInRange((state.overtime || []).filter(r => eq(r.employee)), from, to).sort(byDate);
  const travel = (state.travel || []).filter(r => eq(r.employee) && _r360Touches(r.date, r.dateTo || r.date, rg)).sort(byDate);
  const leave  = (state.leaves || []).filter(r => eq(r.employee) && _r360Touches(r.from, r.to || r.from, rg))
                 .sort((a, b) => String(a.from || "").localeCompare(String(b.from || "")));
  const advs   = (state.advances || []).filter(a => eq(a.employee) && _r360In(a.date, rg)).sort(byDate);
  const claims = (state.expenseReports || []).filter(r => eq(r.employee) && _r360In(r.date, rg)).sort(byDate);
  const evals  = (typeof evForEmployee === "function") ? evForEmployee(n, rg) : [];   // v288
  const tasks  = (state.tasks || []).filter(t => (eq(t.assignedTo) || eq(t.assignee)) && _r360In(tsDay(t.createdAt), rg))
                 .sort((a, b) => String(a.createdAt || "").localeCompare(String(b.createdAt || "")));

  const hours = _r360Sum(daily, r => r.duration);
  const proj = {}, loc = {};
  let multiLoc = 0;
  daily.forEach(r => {
    _r360Projects(r).forEach(([p, h]) => { (proj[p] = proj[p] || {hours:0, entries:0}); proj[p].hours += h; proj[p].entries++; });
    const ls = placeList(r, "location").length ? placeList(r, "location") : (r.location ? [String(r.location)] : []);
    if(ls.length > 1) multiLoc++;
    ls.forEach(l => { (loc[l] = loc[l] || {hours:0, entries:0}); loc[l].hours += Number(r.duration || 0); loc[l].entries++; });
  });
  const advRows = advs.map(a => {
    const o = (typeof advOutstanding === "function") ? advOutstanding(a) : {usd:0, iqd:0};
    const st = (typeof advStatusOf === "function") ? advStatusOf(a) : "";
    return {a, usd:num(a.usd), iqd:num(a.iqd), oUsd:o.usd || 0, oIqd:o.iqd || 0,
            status:((typeof ADV_STATUS !== "undefined" && ADV_STATUS[st]) || {}).lb || st};
  });
  const claimRows = claims.map(r => {
    const t = (typeof exrTotals === "function") ? exrTotals(r) : {subUSD:0, subIQD:0};
    return {r, usd:t.subUSD || 0, iqd:t.subIQD || 0,
            status:((typeof EXR_STATUS !== "undefined" && EXR_STATUS[r.status || "draft"]) || {}).lb || (r.status || "")};
  });
  return {
    person:_r360Person(n), rg, daily, ot, travel, leave, advRows, claimRows, tasks, evals,
    hours, entries:daily.length, days:new Set(daily.map(r => r.date)).size,
    pending:daily.filter(r => typeof isPendingAppr === "function" && isPendingAppr(r)).length,
    returned:daily.filter(r => typeof isRejectedAppr === "function" && isRejectedAppr(r)).length,
    byProject:Object.entries(proj).sort((a, b) => b[1].hours - a[1].hours),
    byLocation:Object.entries(loc).sort((a, b) => b[1].hours - a[1].hours), multiLoc,
    otHours:_r360Sum(ot, r => r.hours),
    trDays:_r360Sum(travel, r => num(r.days)), perDiem:_r360Sum(travel, r => num(r.perDiem)),
    lvDays:_r360Sum(leave, _leaveDaysOf),   // v347: an older leave saved without its days counts as in the HR report
    adv:{usd:_r360Sum(advRows, x => x.usd), iqd:_r360Sum(advRows, x => x.iqd),
         oUsd:_r360Sum(advRows, x => x.oUsd), oIqd:_r360Sum(advRows, x => x.oIqd)},
    claims:{usd:_r360Sum(claimRows, x => x.usd), iqd:_r360Sum(claimRows, x => x.iqd)},
  };
}
function _r360CanPerson(name){
  return canSeeReports() || (!!state.profile && String(name || "").trim() === String(state.profile.employeeName || "").trim());
}
function _empReportBody(d){
  const P = d.person;
  let n = 0;
  const S = t => _r360Sec(++n, t);
  const idRows = [["Employee", escapeHtml(P.name)], P.title && ["Position", escapeHtml(P.title)], P.role && ["Role", escapeHtml(P.role)],
                  P.dept && ["Department", escapeHtml(P.dept)], P.branch && ["Branch", escapeHtml(P.branch)],
                  P.type && ["Engagement", escapeHtml(P.type)], P.left && ["Last working day", escapeHtml(fmtDate(P.left))],
                  ["Period", escapeHtml(d.rg.label)]].filter(Boolean);
  let h = `
    <div class="actions no-print">\u{1F4C4} In the print dialog choose <strong>Save as PDF</strong><br><br>
      <button onclick="window.print()">\u{1F5A8}️ Print / Save as PDF</button><button onclick="window.close()" style="background:#888">Close</button></div>
    ${S(P.name + (P.title ? " — " + P.title : ""))}
    ${_r360Info(idRows)}
    ${_r360Kpis([
      {l:"Hours logged", v:fmtHM(d.hours), s:`${d.entries} entr${d.entries === 1 ? "y" : "ies"}`, cls:"kb"},
      {l:"Work days", v:String(d.days), s:"days with logged work", cls:"kg"},
      {l:"Projects", v:String(d.byProject.length), s:"worked on", cls:"kb"},
      d.ot.length ? {l:"Overtime", v:fmtHM(d.otHours), s:`${d.ot.length} record${d.ot.length === 1 ? "" : "s"}`, cls:"ko"} : null,
      d.travel.length ? {l:"Travel", v:daysWord(d.trDays), s:d.perDiem ? `per diem ${_r360Iqd(d.perDiem)}` : "", cls:"kg"} : null,
      d.leave.length ? {l:"Leave", v:daysWord(d.lvDays), s:`${d.leave.length} request${d.leave.length === 1 ? "" : "s"}`, cls:"kp"} : null,
      d.advRows.length ? {l:"Advances issued", v:_r360KMoney(d.adv.usd, d.adv.iqd), s:`${d.advRows.length} advance${d.advRows.length === 1 ? "" : "s"}`, cls:"ko"} : null,
      (d.adv.oUsd || d.adv.oIqd) ? {l:"Not yet settled", v:_r360KMoney(d.adv.oUsd, d.adv.oIqd), s:"outstanding today", cls:"krd"} : null,
      d.claimRows.length ? {l:"Expense reports", v:_r360KMoney(d.claims.usd, d.claims.iqd), s:`${d.claimRows.length} report${d.claimRows.length === 1 ? "" : "s"}`, cls:"kp"} : null,
    ])}
    ${_r360ApprNote(d)}`;
  if(d.byProject.length){
    // v282: the same split as a chart, and the hours across the period
    const bp = d.byProject.map(([p, v]) => ({label:p, value:v.hours}));
    const top = bp.length > 8 ? bp.slice(0, 7).concat([{label:`Other (${bp.length - 7})`, value:bp.slice(7).reduce((a, x) => a + x.value, 0)}]) : bp;
    const charts = rptChartRow([
      bp.length > 1 ? rptChartBox("Hours by project", `${fmtHM(d.hours)} across ${bp.length} projects`,
        rptBarsSVG(top.map(x => ({label:x.label, value:x.value, text:fmtHM(x.value)})), {color:DATA_COLORS.hours, aria:"Hours by project"})) : "",
      rptOverTimeBox(d.daily, "duration", "Work hours", "#2E5FA3", d.rg.from, d.rg.to)
    ]);
    h += S("Time by Project") + charts + _r360Table(["Project", "Entries", "Hours", "Share"],
      d.byProject.map(([p, v]) => [escapeHtml(p), String(v.entries), fmtHM(v.hours), d.hours ? Math.round(v.hours / d.hours * 100) + "%" : "—"]),
      ["l", "r", "r", "r"], ["Total", String(d.entries), fmtHM(d.hours), "100%"]);
  }
  if(d.byLocation.length){
    h += S("Time by Location") + _r360Table(["Location", "Entries", "Hours"],
      d.byLocation.map(([l, v]) => [escapeHtml(l), String(v.entries), fmtHM(v.hours)]), ["l", "r", "r"]) +
      (d.multiLoc ? _r360Note(`${d.multiLoc} entr${d.multiLoc === 1 ? "y covers" : "ies cover"} more than one location and ${d.multiLoc === 1 ? "is" : "are"} counted under each.`) : "");
  }
  if(d.daily.length){
    h += S(`Work Log (${d.daily.length})`) + _r360Table(["#", "Date", "Time", "Project / place", "Category / status", "Hours", "Work performed"],
      d.daily.map(r => {
        const t = String(r.resolutionText || "");
        return [r.entryNo ? escapeHtml(formatEntryNo(r.entryNo)) : "—", _r360Nw(escapeHtml(fmtDate(r.date))), _r360Nw(escapeHtml(_r360Time(r))),
                _r360Two(escapeHtml(r.project || ""), escapeHtml(_r360Place(r))), _r360Two(escapeHtml(_r360Cat(r)), escapeHtml(r.taskStatus || "")),
                `<strong>${fmtHM(Number(r.duration || 0))}</strong>`,
                `<span style="font-size:8.5pt">${escapeHtml(t.length > 220 ? t.slice(0, 220) + "…" : t)}</span>`];
      }), ["c", "l", "c", "l", "l", "r", "l"],
      ["", "", "", "", "Total", fmtHM(d.hours), `${d.entries} entries`]);
  }
  if(d.ot.length){
    const oc = codeColWanted(d.ot), on = d.ot.some(r => String(r.notes || "").trim());
    h += S("Overtime") + rptChartRow([rptOverTimeBox(d.ot, "hours", "Overtime", DATA_COLORS.ot, d.rg.from, d.rg.to)]) + _r360Table(["Date", "Time", "Project", ...(oc ? ["Project code"] : []), "Location", "Hours", ...(on ? ["Notes"] : [])],
      d.ot.map(r => [_r360Nw(escapeHtml(fmtDate(r.date))), _r360Nw(escapeHtml(_r360Time(r))), escapeHtml(r.project || ""),
                     ...(oc ? [_r360Code(r)] : []),
                     escapeHtml(placeList(r, "location").join(", ") || r.location || ""), fmtHM(Number(r.hours || 0)), ...(on ? [escapeHtml(r.notes || "")] : [])]),
      ["l", "c", "l", ...(oc ? ["l"] : []), "l", "r", ...(on ? ["l"] : [])], ["Total", "", "", ...(oc ? [""] : []), "", fmtHM(d.otHours), ...(on ? [""] : [])]);
  }
  if(d.travel.length){
    const tc = codeColWanted(d.travel), hasDest = d.travel.some(r => r.destination), tn = d.travel.some(r => String(r.notes || "").trim());
    h += S("Travel") + _r360Table(["Dates", hasDest ? "Project / destination" : "Project", ...(tc ? ["Project code"] : []), "Days", "Per diem", "Per diem status", ...(tn ? ["Notes"] : [])],
      d.travel.map(r => [escapeHtml(fmtDate(r.date) + ((r.dateTo && r.dateTo !== r.date) ? " → " + fmtDate(r.dateTo) : "")),
                         _r360Two(escapeHtml(r.project || r.destination || ""), (r.project && r.destination) ? escapeHtml(r.destination) : ""),
                         ...(tc ? [_r360Code(r)] : []),
                         escapeHtml(fmtDays(num(r.days))), _r360Iqd(num(r.perDiem)),
                         escapeHtml(r.perDiem ? ((r.perDiemStatus || "received") === "received" ? "Received" : "Not received") : ""), ...(tn ? [escapeHtml(r.notes || "")] : [])]),
      ["l", "l", ...(tc ? ["l"] : []), "r", "r", "l", ...(tn ? ["l"] : [])], ["Total", "", ...(tc ? [""] : []), fmtDays(d.trDays), _r360Iqd(d.perDiem), "", ...(tn ? [""] : [])]);
  }
  // v281: what this person's overtime and per diem are charged to, for costing
  { const chg = (typeof chargeTableHTML === "function") ? chargeTableHTML(d.ot, d.travel, {}) : "";
    if(chg) h += S("Charged to — Project › Code") + chg; }
  if(d.leave.length){
    h += S("Leave") + _r360Table(["Type", "From", "To", "Amount", "Notes"],
      d.leave.map(r => [escapeHtml(_r360LvType(r.type)) + (r.kind && r.kind !== "full" ? ` <span style="color:#6B7B8F">(${escapeHtml(r.kind === "half" ? "half day" : r.kind === "hourly" ? `${r.startTime || ""}–${r.endTime || ""}` : r.kind)})</span>` : ""),
                        escapeHtml(fmtDate(r.from)), escapeHtml(fmtDate(r.to || r.from)), escapeHtml(fmtDays(_leaveDaysOf(r))), escapeHtml(r.notes || "")]),
      ["l", "l", "l", "r", "l"], ["Total", "", "", daysWord(d.lvDays), ""]);
  }
  if(d.advRows.length){
    // v354: the project of an advance and its code
    const pj = d.advRows.some(x => projectList(x.a).length > 0);
    h += S("Advances") + _r360Table(["Date", "Ref", "Purpose", ...(pj ? [codeColWanted(d.advRows.map(x => x.a)) ? "Project \u203a Code" : "Project"] : []), "Issued", "Not yet settled", "Status"],
      d.advRows.map(x => [_r360Nw(escapeHtml(fmtDate(x.a.date))), _r360Nw(escapeHtml(x.a.ref || "")), escapeHtml(x.a.purpose || ""), ...(pj ? [advProjCodeHTML(x.a, "<br>", "font-weight:700;color:#B34700") || "\u2014"] : []),
                          _r360Money(x.usd, x.iqd), _r360Money(x.oUsd, x.oIqd), escapeHtml(x.status)]),
      ["l", "l", "l", ...(pj ? ["l"] : []), "r", "r", "l"], ["Total", "", "", ...(pj ? [""] : []), _r360Money(d.adv.usd, d.adv.iqd), _r360Money(d.adv.oUsd, d.adv.oIqd), ""]) +
      _r360Note("Dollars and dinars are kept apart and never added together.");
  }
  if(d.claimRows.length){
    h += S("Expense Reports") + _r360Table(["Ref", "Date", "Status", "Total"],
      d.claimRows.map(x => [_r360Nw(escapeHtml(x.r.ref || "")), _r360Nw(escapeHtml(fmtDate(x.r.date))), escapeHtml(x.status), _r360Money(x.usd, x.iqd)]),
      ["l", "l", "l", "r"], ["Total", "", "", _r360Money(d.claims.usd, d.claims.iqd)]);
  }
  if(d.tasks.length){
    h += S("Tasks") + _r360Table(["Given", "Task", "Client", "Status"],
      d.tasks.map(t => [escapeHtml(fmtDate(tsDay(t.createdAt))), escapeHtml(t.title || ""), escapeHtml(t.clientName || ""),
                        escapeHtml((typeof taskFlowOf === "function") ? taskFlowOf(t).lb : String(t.status || ""))]),
      ["l", "l", "l", "l"]);
  }
  // v288: approved and signed performance evaluations in the range
  if(d.evals && d.evals.length){
    h += S("Performance Evaluations") + _r360Table(["Review", "Period", "Evaluator", "Score", "Rating", "Signature"],
      d.evals.map(e => { const t = evTotalOf(e);
        return [escapeHtml(EV_KINDS[e.kind] || "Review"), _r360Nw(escapeHtml(`${fmtDate(e.from)} \u2013 ${fmtDate(e.to)}`)), escapeHtml(e.evaluator || ""),
                typeof t === "number" ? t.toFixed(2) : "", typeof t === "number" ? escapeHtml(evBandOf(t).lb) : "",
                escapeHtml(e.ack ? (e.ack.agree ? "Agrees" : "Disagrees") : "Not yet signed")]; }),
      ["l", "l", "l", "r", "l", "l"]);
    const L = d.evals[d.evals.length - 1], rated = (L.comps || []).filter(c => ((L.comp || {})[c.id] || {}).s);
    if(rated.length) h += _r360Note(`Competencies in the latest review (${L.label || ""}):`) + _r360Table(["Competency", "Rating", "Level"],
      rated.map(c => { const s = L.comp[c.id].s; return [escapeHtml(c.name), s === "na" ? "N/A" : String(s), s === "na" ? "" : escapeHtml(EV_LEVELS[s])]; }), ["l", "c", "l"]);
  }
  return h + reportSignoffHTML() + `<script>setTimeout(()=>window.print(),500)<\/script>`;   // v282: signed on paper
}
window.empReportPDF = async function(){
  const P = window._profile;
  if(!P || P.kind !== "employee") return;
  if(!_r360CanPerson(P.id)) return toast("Access denied");
  const d = empReportData(P.id, r360Resolve(window._p360));
  await _r360OpenPDF("EMPLOYEE_REPORT", d.rg.label, _empReportBody(d), {});
  toast("Employee report ready ✓");
};
window.empReportExcel = async function(){
  const P = window._profile;
  if(!P || P.kind !== "employee") return;
  if(!_r360CanPerson(P.id)) return toast("Access denied");
  if(!await needLib("XLSX", "Excel export")) return;
  try{
    const d = empReportData(P.id, r360Resolve(window._p360));
    const ref = await generateRefNo("EMPLOYEE_REPORT", {period:d.rg.label});
    const P2 = d.person;
    const T = `Employee Report — ${P2.name}`;
    const sub = `${ref}  ·  ${d.rg.label}  ·  generated ${new Date().toLocaleString("en-GB")}`;
    const sheets = [];
    const pre = [["Employee", P2.name]];
    if(P2.title) pre.push(["Position", P2.title]);
    if(P2.role) pre.push(["Role", P2.role]);
    if(P2.dept) pre.push(["Department", P2.dept]);
    if(P2.branch) pre.push(["Branch", P2.branch]);
    if(P2.type) pre.push(["Engagement", P2.type]);          // v287
    if(P2.left) pre.push(["Last working day", P2.left]);
    pre.push(["Period", d.rg.label]);
    pre.push(["Hours logged", _r360H2(d.hours), fmtHM(d.hours)]);
    pre.push(["Entries", d.entries]);
    pre.push(["Work days", d.days]);
    pre.push(["Projects", d.byProject.length]);
    if(d.ot.length) pre.push(["Overtime hours", _r360H2(d.otHours), fmtHM(d.otHours)]);
    if(d.travel.length) pre.push(["Travel days", d.trDays]);
    if(d.perDiem) pre.push(["Per diem (IQD)", Math.round(d.perDiem)]);
    if(d.leave.length) pre.push(["Leave days", daysNum(d.lvDays)]);
    if(d.adv.usd) pre.push(["Advances issued (USD)", d.adv.usd]);
    if(d.adv.iqd) pre.push(["Advances issued (IQD)", Math.round(d.adv.iqd)]);
    if(d.adv.oUsd) pre.push(["Not yet settled (USD)", d.adv.oUsd]);
    if(d.adv.oIqd) pre.push(["Not yet settled (IQD)", Math.round(d.adv.oIqd)]);
    if(d.pending) pre.push(["Awaiting approval", d.pending]);
    if(d.returned) pre.push(["Returned, not approved", d.returned]);
    const blocks = [];
    if(d.byProject.length) blocks.push({section:"Time by project", head:["Project", "Entries", "Hours", "Share %"],
      rows:d.byProject.map(([p, v]) => [p, v.entries, _r360H2(v.hours), d.hours ? Math.round(v.hours / d.hours * 100) : 0]),
      styles:["label", "int", "num", "int"], total:["Total", d.entries, _r360H2(d.hours), 100]});
    if(d.byLocation.length) blocks.push({section:"Time by location", head:["Location", "Entries", "Hours"],
      rows:d.byLocation.map(([l, v]) => [l, v.entries, _r360H2(v.hours)]), styles:["label", "int", "num"]});
    // v281: overtime and per diem charged to project › code
    const chg = codeColWanted([...d.ot, ...d.travel]) ? chargeRows(d.ot, d.travel) : [];
    if(chg.length){
      const cs = k => chg.reduce((a, g) => a + g[k], 0);
      // v282: overtime money for Finance users, one currency per figure
      const money = chargeCostOn(chg), byCur = chargeMoneyByCur(chg), curs = Object.keys(byCur);
      blocks.push({section:"Charged to — project › code",
        head:["Project", "Project code", "Overtime hours", "Travel days", "Per diem (IQD)"].concat(money ? ["OT cost", "Currency"] : []),
        rows:chg.map(g => [g.project || "—", g.code || "(no code)", _r360H2(g.otHours), daysNum(g.trDays), Math.round(g.perDiem)]
          .concat(money ? [g.otCost > 0 ? Math.round(g.otCost * 100) / 100 : 0, g.otCost > 0 ? g.cur : ""] : [])),
        styles:["label", null, "num", "num", "iqd"].concat(money ? ["num", null] : []),
        total:["Total", "", _r360H2(cs("otHours")), daysNum(cs("trDays")), Math.round(cs("perDiem"))]
          .concat(money ? (curs.length === 1 ? [Math.round(byCur[curs[0]] * 100) / 100, curs[0]] : ["", ""]) : [])});
    }
    sheets.push({name:"Summary", ws:_r360Ws({title:T, sub, pre, blocks, cols:[30, 18, 14, 12, 16, 14, 10]})});
    if(d.daily.length) sheets.push({name:"Work log", ws:_r360Ws({title:T + " — Work log", sub, cols:[8, 12, 13, 24, 30, 24, 14, 9, 60],
      blocks:[{head:["#", "Date", "Time", "Project", "Place", "Category", "Status", "Hours", "Work performed"],
        rows:d.daily.map(r => [r.entryNo ? Number(r.entryNo) : "", r.date || "", _r360Time(r), r.project || "", _r360Place(r), _r360Cat(r), r.taskStatus || "", _r360H2(r.duration), String(r.resolutionText || "")]),
        styles:["int", "date", "date", null, null, null, null, "num", null],
        total:["Total", "", "", "", "", "", "", _r360H2(d.hours), `${d.entries} entries`]}]})});
    if(d.ot.length) sheets.push({name:"Overtime", ws:_r360Ws({title:T + " — Overtime", sub, cols:[12, 13, 24, 20, 18, 9, 40],
      blocks:[{head:["Date", "Time", "Project", "Project code", "Location", "Hours", "Notes"],
        rows:d.ot.map(r => [r.date || "", _r360Time(r), r.project || "", recCodeText(r), placeList(r, "location").join(", ") || r.location || "", _r360H2(r.hours), r.notes || ""]),
        styles:["date", "date", null, null, null, "num", null], total:["Total", "", "", "", "", _r360H2(d.otHours), ""]}]})});
    if(d.travel.length){
      const dst = d.travel.some(r => r.destination), D = a => dst ? a : [];
      sheets.push({name:"Travel", ws:_r360Ws({title:T + " — Travel", sub, cols:[12, 12, ...D([22]), 26, 20, 8, 16, 16, 36],
      blocks:[{head:["From", "To", ...D(["Destination"]), "Project", "Project code", "Days", "Per diem (IQD)", "Per diem status", "Notes"],
        rows:d.travel.map(r => [r.date || "", r.dateTo || r.date || "", ...D([r.destination || ""]), r.project || "", recCodeText(r), num(r.days), Math.round(num(r.perDiem)),
                                r.perDiem ? ((r.perDiemStatus || "received") === "received" ? "Received" : "Not received") : "", r.notes || ""]),
        styles:["date", "date", ...D([null]), null, null, "num", "iqd", null, null], total:["Total", "", ...D([""]), "", "", d.trDays, Math.round(d.perDiem), "", ""]}]})});
    }
    if(d.leave.length) sheets.push({name:"Leave", ws:_r360Ws({title:T + " — Leave", sub, cols:[14, 10, 12, 12, 10, 36],
      blocks:[{head:["Type", "Kind", "From", "To", "Days", "Notes"],
        rows:d.leave.map(r => [_r360LvType(r.type), r.kind || "full", r.from || "", r.to || r.from || "", daysNum(_leaveDaysOf(r)), r.notes || ""]),
        styles:[null, null, "date", "date", "num", null], total:["Total", "", "", "", daysNum(d.lvDays), ""]}]})});
    if(d.advRows.length) sheets.push({name:"Advances", ws:_r360Ws({title:T + " — Advances", sub, cols:[12, 14, 30, 24, 22, 14, 16, 16, 18, 16],
      blocks:[{head:["Date", "Ref", "Purpose", "Project", "Project code", "Issued USD", "Issued IQD", "Unsettled USD", "Unsettled IQD", "Status"],
        rows:d.advRows.map(x => [x.a.date || "", x.a.ref || "", x.a.purpose || "", x.a.project || "", recCodeText(x.a), x.usd, Math.round(x.iqd), x.oUsd, Math.round(x.oIqd), x.status]),
        styles:["date", null, null, null, null, "usd", "iqd", "usd", "iqd", null],
        total:["Total", "", "", "", "", d.adv.usd, Math.round(d.adv.iqd), d.adv.oUsd, Math.round(d.adv.oIqd), ""]}]})});
    if(d.claimRows.length) sheets.push({name:"Expense reports", ws:_r360Ws({title:T + " — Expense reports", sub, cols:[16, 12, 14, 14, 16],
      blocks:[{head:["Ref", "Date", "Status", "Total USD", "Total IQD"],
        rows:d.claimRows.map(x => [x.r.ref || "", x.r.date || "", x.status, x.usd, Math.round(x.iqd)]),
        styles:[null, "date", null, "usd", "iqd"], total:["Total", "", "", d.claims.usd, Math.round(d.claims.iqd)]}]})});
    if(d.tasks.length) sheets.push({name:"Tasks", ws:_r360Ws({title:T + " — Tasks", sub, cols:[12, 36, 22, 16],
      blocks:[{head:["Given", "Task", "Client", "Status"],
        rows:d.tasks.map(t => [tsDay(t.createdAt), t.title || "", t.clientName || "", (typeof taskFlowOf === "function") ? taskFlowOf(t).lb : String(t.status || "")]),
        styles:["date", null, null, null]}]})});
    if(d.evals && d.evals.length) sheets.push({name:"Evaluations", ws:_r360Ws({title:T + " \u2014 Performance evaluations", sub, cols:[24, 30, 12, 12, 20, 22, 9, 13, 11, 9, 22, 12],
      blocks:[{head:EV_SHEET_HEAD, rows:evSheetRows(d.evals), styles:[null, null, "date", "date", null, null, "num", "num", "num", "num", null, null]}]})});   // v288
    _r360Wb(sheets, `EJAF_Employee_${_r360Safe(P2.name)}_${_r360Safe(ref)}.xlsx`);
    toast("Excel exported ✓");
  }catch(e){ console.error(e); toast("Excel export failed: " + ((e && e.message) || e)); }
};

// ═══ LOCATION REPORT ═══════════════════════════════════════════════════
window._locAll = false;
window.openLocReport = function(name){
  window._loc360 = {name:String(name || ""), preset:(getPeriodFrom() || getPeriodTo()) ? "period" : "all"};
  window._locAll = false;
  render();
};
window.closeLocReport = function(){ window._loc360 = null; render(); };
// An activity row opens that entry in the Work Log underneath.
window.locOpenEntry = function(no){
  if(!no) return;
  window._loc360 = null;
  window.dailyEntryNo = String(no);
  if(state.tab !== "Daily Log" && typeof switchTab === "function") switchTab("Daily Log"); else render();
  setTimeout(() => { const el = document.getElementById("dailyListTop"); if(el) el.scrollIntoView({behavior:"smooth", block:"start"}); }, 250);
};
function locReportData(name, rg){
  const L = String(name || "").trim();
  const from = (rg && rg.from) || "", to = (rg && rg.to) || "";
  const all = visibleRows(state.daily || []).filter(r => hasPlace(r, "location", L));
  const rows = rowsInRange(all, from, to).sort((a, b) =>
    String(a.date || "").localeCompare(String(b.date || "")) || String(a.start || "").localeCompare(String(b.start || "")) ||
    (Number(a.entryNo || 0) - Number(b.entryNo || 0)));
  const hours = _r360Sum(rows, r => r.duration);
  const tally = (key) => {
    const m = {};
    rows.forEach(r => (key === _r360Projects ? key(r) : [[key(r) || "—", Number(r.duration || 0)]]).forEach(([k, h]) => {
      (m[k] = m[k] || {hours:0, entries:0, days:new Set()});
      m[k].hours += h; m[k].entries++; m[k].days.add(r.date);
    }));
    return Object.entries(m).map(([k, v]) => [k, {hours:v.hours, entries:v.entries, days:v.days.size}]).sort((a, b) => b[1].hours - a[1].hours);
  };
  const place = r => [placeList(r, "area").join(", ") || r.area || "", placeList(r, "site").join(", ") || r.site || ""].filter(Boolean).join(" › ");
  return {name:L, rg, rows, hours, entries:rows.length,
    people:tally(r => String(r.employee || "").trim()), projects:tally(_r360Projects),
    places:rows.some(r => place(r)) ? tally(place) : [], cats:rows.some(r => _r360Cat(r)) ? tally(_r360Cat) : [],
    days:new Set(rows.map(r => r.date)).size,
    multi:rows.filter(r => placeList(r, "location").length > 1).length,
    pending:rows.filter(r => typeof isPendingAppr === "function" && isPendingAppr(r)).length,
    returned:rows.filter(r => typeof isRejectedAppr === "function" && isRejectedAppr(r)).length};
}
function renderLocReportPanel(){
  const st = window._loc360;
  if(!st || !st.name) return "";
  const rg = r360Resolve(st);
  let d = null;
  try{ d = locReportData(st.name, rg); }catch(e){ console.error("location report:", e); }
  const row = (main, meta, right, click) => `<div class="pf-row${click ? " r360-tap" : ""}"${click ? ` onclick="${click}"` : ""}>
      <div class="pf-main"><div class="pf-t">${main}</div>${meta ? `<div class="pf-m">${meta}</div>` : ""}</div>${right ? `<div class="pf-r">${right}</div>` : ""}</div>`;
  const block = (title, ic, list, fmt) => list.length ? `<div class="pf-block"><div class="pf-bh">${ic} ${escapeHtml(title)} <span class="pf-count">${list.length}</span></div>${list.map(fmt).join("")}</div>` : "";
  let body;
  if(!d){
    body = `<div class="pf-none">Could not assemble this location.</div>`;
  } else if(!d.rows.length){
    body = `<div class="pf-none">No work was logged at ${escapeHtml(d.name)} in ${escapeHtml(rg.label === "All time" ? "any period" : rg.label)}.</div>`;
  } else {
    const cap = window._locAll ? d.rows.length : 60;
    const acts = d.rows.slice().reverse();          // newest first on screen
    body = `
      <div class="pf-stats">
        ${_pfStat("Hours", fmtHM(d.hours))}
        ${_pfStat("Entries", String(d.entries))}
        ${_pfStat("People", String(d.people.length))}
        ${_pfStat("Projects", String(d.projects.length))}
        ${_pfStat("Work days", String(d.days))}
        ${d.pending ? _pfStat("Awaiting approval", String(d.pending), "#8F6E22") : ""}
      </div>
      ${d.multi ? `<div class="r360-note">${d.multi} entr${d.multi === 1 ? "y covers" : "ies cover"} more than one location and ${d.multi === 1 ? "is" : "are"} counted in full under each.</div>` : ""}
      ${block("By project", "\u{1F3D7}️", d.projects, ([p, v]) => row(escapeHtml(p), `${v.entries} entr${v.entries === 1 ? "y" : "ies"} · ${d.hours ? Math.round(v.hours / d.hours * 100) : 0}%`, fmtHM(v.hours)))}
      ${block("By person", "\u{1F465}", d.people, ([p, v]) => row(escapeHtml(p), `${v.entries} entr${v.entries === 1 ? "y" : "ies"} · ${v.days} day${v.days === 1 ? "" : "s"}`, fmtHM(v.hours)))}
      ${block("Areas & sites", "\u{1F4CC}", d.places, ([p, v]) => row(escapeHtml(p), `${v.entries} entr${v.entries === 1 ? "y" : "ies"}`, fmtHM(v.hours)))}
      ${block("By category", "\u{1F5C2}️", d.cats, ([p, v]) => row(escapeHtml(p), `${v.entries} entr${v.entries === 1 ? "y" : "ies"}`, fmtHM(v.hours)))}
      <div class="pf-block"><div class="pf-bh">⏱️ Activities <span class="pf-count">${d.rows.length}</span></div>
        ${acts.slice(0, cap).map(r => row(
          `${r.entryNo ? escapeHtml(formatEntryNo(r.entryNo)) + " · " : ""}${escapeHtml(r.employee || "—")} · ${escapeHtml(r.project || "—")}`,
          [fmtDate(r.date), _r360Time(r), _r360Cat(r), r.taskStatus].filter(Boolean).map(escapeHtml).join(" · "),
          fmtHM(Number(r.duration || 0)), r.entryNo ? `locOpenEntry(${Number(r.entryNo)})` : "")).join("")}
        ${d.rows.length > cap ? `<button type="button" class="pf-more pf-more-b" onclick="window._locAll=true;render()">+ ${d.rows.length - cap} more — show all</button>` : ""}
      </div>`;
  }
  return `<div class="pf-ov" onclick="if(event.target===this)closeLocReport()">
    <div class="pf-box">
      <div class="pf-hd">
        <span class="pf-hic">\u{1F4CD}</span>
        <span class="pf-htxt"><span class="pf-hn">${escapeHtml(st.name)}</span><span class="pf-hk">Location · ${escapeHtml(rg.label)}</span></span>
        <button class="btn btn-sm btn-secondary" onclick="closeLocReport()">Close</button>
      </div>
      ${r360Bar("_loc360", "locReportPDF", "locReportExcel", canSeeReports() && !!(d && d.rows.length))}
      <div class="pf-body">${body}</div>
    </div>
  </div>`;
}
function _locReportBody(d){
  let n = 0;
  const S = t => _r360Sec(++n, t);
  let h = `
    <div class="actions no-print">\u{1F4C4} In the print dialog choose <strong>Save as PDF</strong><br><br>
      <button onclick="window.print()">\u{1F5A8}️ Print / Save as PDF</button><button onclick="window.close()" style="background:#888">Close</button></div>
    ${S(d.name + " — Summary")}
    ${_r360Info([["Location", escapeHtml(d.name)], ["Period", escapeHtml(d.rg.label)]])}
    ${_r360Kpis([
      {l:"Hours", v:fmtHM(d.hours), s:`${d.entries} entr${d.entries === 1 ? "y" : "ies"}`, cls:"kb"},
      {l:"People", v:String(d.people.length), s:"worked here", cls:"kg"},
      {l:"Projects", v:String(d.projects.length), s:"served", cls:"ko"},
      {l:"Work days", v:String(d.days), s:"days with work here", cls:"kp"},
    ])}
    ${d.multi ? _r360Note(`${d.multi} entr${d.multi === 1 ? "y covers" : "ies cover"} more than one location and ${d.multi === 1 ? "is" : "are"} counted in full under each.`) : ""}
    ${_r360ApprNote(d)}`;
  if(d.projects.length) h += S("By Project") + _r360Table(["Project", "Entries", "Days", "Hours", "Share"],
    d.projects.map(([p, v]) => [escapeHtml(p), String(v.entries), String(v.days), fmtHM(v.hours), d.hours ? Math.round(v.hours / d.hours * 100) + "%" : "—"]),
    ["l", "r", "r", "r", "r"], ["Total", String(d.entries), String(d.days), fmtHM(d.hours), "100%"]);
  if(d.people.length) h += S("By Person") + _r360Table(["Employee", "Entries", "Days", "Hours"],
    d.people.map(([p, v]) => [escapeHtml(p), String(v.entries), String(v.days), fmtHM(v.hours)]), ["l", "r", "r", "r"],
    ["Total", String(d.entries), "", fmtHM(d.hours)]);
  if(d.places.length) h += S("Areas & Sites") + _r360Table(["Area › Site", "Entries", "Hours"],
    d.places.map(([p, v]) => [escapeHtml(p), String(v.entries), fmtHM(v.hours)]), ["l", "r", "r"]);
  if(d.cats.length) h += S("By Category") + _r360Table(["Category", "Entries", "Hours"],
    d.cats.map(([p, v]) => [escapeHtml(p), String(v.entries), fmtHM(v.hours)]), ["l", "r", "r"]);
  h += S(`Activities (${d.rows.length})`) + _r360Table(["#", "Date", "Time", "Employee", "Project / place", "Category / status", "Hours", "Work performed"],
    d.rows.map(r => {
      const t = String(r.resolutionText || "");
      const pl = [placeList(r, "area").join(", ") || r.area || "", placeList(r, "site").join(", ") || r.site || ""].filter(Boolean).join(" › ");
      return [r.entryNo ? escapeHtml(formatEntryNo(r.entryNo)) : "—", _r360Nw(escapeHtml(fmtDate(r.date))), _r360Nw(escapeHtml(_r360Time(r))),
              `<strong>${escapeHtml(r.employee || "")}</strong>`, _r360Two(escapeHtml(r.project || ""), escapeHtml(pl)),
              _r360Two(escapeHtml(_r360Cat(r)), escapeHtml(r.taskStatus || "")), `<strong>${fmtHM(Number(r.duration || 0))}</strong>`,
              `<span style="font-size:8.5pt">${escapeHtml(t.length > 200 ? t.slice(0, 200) + "…" : t)}</span>`];
    }), ["c", "l", "c", "l", "l", "l", "r", "l"],
    ["", "", "", "", "", "Total", fmtHM(d.hours), `${d.entries} entries`]);
  return h + reportSignoffHTML() + `<script>setTimeout(()=>window.print(),500)<\/script>`;   // v282: signed on paper
}
window.locReportPDF = async function(){
  const st = window._loc360;
  if(!st || !st.name) return;
  if(!canSeeReports()) return toast("Access denied");
  const d = locReportData(st.name, r360Resolve(st));
  if(!d.rows.length) return toast("Nothing to report for this range");
  await _r360OpenPDF("LOCATION_REPORT", d.rg.label, _locReportBody(d), {});
  toast("Location report ready ✓");
};
window.locReportExcel = async function(){
  const st = window._loc360;
  if(!st || !st.name) return;
  if(!canSeeReports()) return toast("Access denied");
  if(!await needLib("XLSX", "Excel export")) return;
  try{
    const d = locReportData(st.name, r360Resolve(st));
    if(!d.rows.length) return toast("Nothing to report for this range");
    const ref = await generateRefNo("LOCATION_REPORT", {period:d.rg.label});
    const T = `Location Report — ${d.name}`;
    const sub = `${ref}  ·  ${d.rg.label}  ·  generated ${new Date().toLocaleString("en-GB")}`;
    const pre = [["Location", d.name], ["Period", d.rg.label], ["Hours", _r360H2(d.hours), fmtHM(d.hours)], ["Entries", d.entries],
                 ["People", d.people.length], ["Projects", d.projects.length], ["Work days", d.days]];
    if(d.multi) pre.push(["Entries also counted at another location", d.multi]);
    if(d.pending) pre.push(["Awaiting approval", d.pending]);
    if(d.returned) pre.push(["Returned, not approved", d.returned]);
    const blocks = [
      {section:"By project", head:["Project", "Entries", "Days", "Hours", "Share %"],
       rows:d.projects.map(([p, v]) => [p, v.entries, v.days, _r360H2(v.hours), d.hours ? Math.round(v.hours / d.hours * 100) : 0]),
       styles:["label", "int", "int", "num", "int"], total:["Total", d.entries, d.days, _r360H2(d.hours), 100]},
      {section:"By person", head:["Employee", "Entries", "Days", "Hours"],
       rows:d.people.map(([p, v]) => [p, v.entries, v.days, _r360H2(v.hours)]),
       styles:["label", "int", "int", "num"], total:["Total", d.entries, "", _r360H2(d.hours)]},
    ];
    if(d.places.length) blocks.push({section:"Areas & sites", head:["Area › Site", "Entries", "Hours"],
      rows:d.places.map(([p, v]) => [p, v.entries, _r360H2(v.hours)]), styles:["label", "int", "num"]});
    if(d.cats.length) blocks.push({section:"By category", head:["Category", "Entries", "Hours"],
      rows:d.cats.map(([p, v]) => [p, v.entries, _r360H2(v.hours)]), styles:["label", "int", "num"]});
    const sheets = [{name:"Summary", ws:_r360Ws({title:T, sub, pre, blocks, cols:[34, 12, 10, 12, 10]})},
      {name:"Activities", ws:_r360Ws({title:T + " — Activities", sub, cols:[8, 12, 13, 22, 24, 26, 24, 14, 9, 60],
        blocks:[{head:["#", "Date", "Time", "Employee", "Project", "Area › Site", "Category", "Status", "Hours", "Work performed"],
          rows:d.rows.map(r => [r.entryNo ? Number(r.entryNo) : "", r.date || "", _r360Time(r), r.employee || "", r.project || "",
            [placeList(r, "area").join(", ") || r.area || "", placeList(r, "site").join(", ") || r.site || ""].filter(Boolean).join(" › "),
            _r360Cat(r), r.taskStatus || "", _r360H2(r.duration), String(r.resolutionText || "")]),
          styles:["int", "date", "date", null, null, null, null, null, "num", null],
          total:["Total", "", "", "", "", "", "", "", _r360H2(d.hours), `${d.entries} entries`]}]})}];
    _r360Wb(sheets, `EJAF_Location_${_r360Safe(d.name)}_${_r360Safe(ref)}.xlsx`);
    toast("Excel exported ✓");
  }catch(e){ console.error(e); toast("Excel export failed: " + ((e && e.message) || e)); }
};

// v347: exports that take a number: one at a time (oneReportWrap in 02).
oneReportWrap(["exportDailyExcel", "exportTechPDF", "costReportDoc", "generateTechRefGuide", "empReportExcel", "locReportExcel"]);
Object.assign(window, {r360Resolve, r360Label, r360Bar, empReportData, locReportData, renderLocReportPanel, R360_PRESETS});
