// ── Per-type reference sequences ─────────────────────────────────────────
// Every report family runs its OWN yearly counter (reportCounters/{year}_{PREFIX})
// so PM, Incident, FM-200, HR, Daily Log… never share or collide in numbering.
const REF_PREFIX = {
  HR_REPORT:"HR", DAILY_LOG:"DL", TECHNICAL_REPORT:"TR", PERIOD_REPORT:"RPT",
  PREVENTIVE_MAINTENANCE:"PM", INCIDENT:"INC",
  FM200_REFILLING:"FMR", FM200_TEST:"FMT",
  CCTV_REPORT:"CCTV", FIRE_ALARM_REPORT:"FA", ACCESS_CONTROL_REPORT:"ACS",
  INTRUSION_REPORT:"IDS", NETWORK_REPORT:"NET", ELV_REPORT:"ELV", SYSTEM_REPORT:"SYS",
  ELV_INTEGRATED_REPORT:"ELVI", HANDOVER_DOSSIER:"HOD", QUOTATION:"QUO", VARIATION:"VAR", COST_REPORT:"CST", INVOICE:"INV", EXPENSE_CLAIM:"EXP", ADVANCES_REGISTER:"ADV",
  DAILY_PROGRESS:"DPR", WEEKLY_PROGRESS:"WPR",
  ASSET_REPORT:"AST", CLIENT_REPORT:"CLR", DASHBOARD:"DSH", GENERAL:"RPT",
  PROJECT_REPORT:"PRJ", PROGRESS_REPORT:"PPR", VEHICLE_REPORT:"VEH", TECH_REFERENCE:"TRG",
  MAINTENANCE_REPORT:"MNT",
  EMPLOYEE_REPORT:"EMP", LOCATION_REPORT:"LOC",
  PERFORMANCE_EVALUATION:"PEV", EVAL_SUMMARY:"EVS",
  DRAWING:"DWG",   // v292: ELV drawings
  QHSE_RECORD:"QHS", QHSE_REGISTER:"QHR", QHSE_AUDIT_PACK:"QAP",   // v315: QHSE / ISO
  EXCEL_HR:"HR", EXCEL_DAILY:"DL", EXCEL_PERIOD:"RPT",   // v342: the Excel of a report is numbered in that report's own series
};
const REF_TYPE_LABEL = {
  HR:"HR Report", DL:"Daily Log Report", TR:"Technical Report", RPT:"Flexible Report",
  PM:"PM Report", INC:"Incident Report", FMR:"FM-200 Refilling", FMT:"FM-200 Test",
  CCTV:"CCTV Report", FA:"Fire Alarm Report", ACS:"Access Control Report",
  IDS:"Intrusion Report", NET:"Network Report", ELV:"ELV Report", SYS:"System Report",
  ELVI:"ELV Integrated Report", HOD:"Handover Dossier", QUO:"Quotation", VAR:"Variation Order", CST:"Cost & Revenue Report", INV:"Invoice", EXP:"Expense Report", ADV:"Advances Register",
  DPR:"Daily Progress Report", WPR:"Weekly Progress Report",
  AST:"Asset Report", CLR:"Client Report", DSH:"Dashboard Export",
  PRJ:"Project Report", PPR:"Project Progress Report", VEH:"Vehicle Maintenance Report", TRG:"Technical Reference Guide",
  MNT:"Maintenance Report",
  EMP:"Employee Report", LOC:"Location Report",
  PEV:"Performance Evaluation", EVS:"Evaluation Summary",
  DWG:"ELV Drawing",
  QHS:"QHSE Record", QHR:"QHSE Register", QAP:"ISO Audit Pack",
};
window.REF_PREFIX=REF_PREFIX; window.REF_TYPE_LABEL=REF_TYPE_LABEL;

// `meta` lets a generator record WHICH project a document belongs to. Without
// it reportLog knew the type and the period but not the subject, so a project's
// document trail could never be reconstructed.
// v347: the log keeps the period printed on the document itself. It kept the one
// chosen in the app's header, so the client's Handover Dossier listed the
// maintenance report of 5 December as "All time". A document that covers no
// period (a quotation, a drawing) has none.
const REF_NO_PERIOD = ["QUOTATION","VARIATION","INVOICE","EXPENSE_CLAIM","DRAWING","QHSE_REGISTER","QHSE_AUDIT_PACK"];
function _refPeriod(reportType, meta){
  if(REF_NO_PERIOD.includes(reportType)) return "";
  if(meta && meta.period != null) return _xlText(_rptPeriodHTML(meta.period));
  return (typeof getPeriod==="function") ? getPeriod() : "";
}
// v370: the numbers that records keep (a quotation, an invoice, a drawing, a permit, a
// material request). "Reset all sequences" in Settings, or a counter that fell back,
// gave the next one a number that another record already carries. It is passed over.
function refTaken(prefix, year){
  const re = new RegExp(`^${prefix}-${year}-(\\d+)$`), out = new Set();
  [state.quotes, state.variations, state.invoices, state.expenseReports, state.drawings, state.qhse, state.matReqs]
    .forEach(L => (Array.isArray(L) ? L : []).forEach(r => { const x = r && re.exec(String(r.ref || r.no || r.sheetNo || "").trim()); if(x) out.add(+x[1]); }));
  return out;
}
window.refTaken = refTaken;
async function generateRefNo(reportType="GENERAL", meta){
  const prefix = REF_PREFIX[reportType] || "RPT";
  const _log = refNo => {
    const {db, collection, addDoc} = window.__fb;
    // Log silently — never block export
    addDoc(collection(db, "reportLog"), {
      refNo, reportType, prefix,
      exportedBy:     state.user?.email || "",
      exportedByName: state.profile?.name || state.profile?.employeeName || "",
      period:         _refPeriod(reportType, meta),
      project:        (meta && meta.project) ? String(meta.project).trim() : "",
      client:         (meta && meta.client)  ? String(meta.client).trim()  : "",
      at:             new Date().toISOString()
    }).catch(()=>{});
  };
  try{
    const {db, doc, runTransaction} = window.__fb;
    if(!db) throw new Error("db not ready");
    // v342: the counter lives on the server. With no signal the database retried
    // five times, with growing waits, before giving up, and only then was the
    // report drawn; now it takes a temporary number (T…) at once, and after 8 s
    // on a weak link.
    if(isOffline()) throw new Error("offline");

    const year = new Date().getFullYear();
    const counterRef = doc(db, "reportCounters", `${year}_${prefix}`);

    // Use transaction to safely increment this type's own sequence
    const n = await bootRace(runTransaction(db, async(tx) => {
      const snap = await tx.get(counterRef);
      const stored = snap.exists() ? snap.data() : {};
      const storedYear = stored.year || 0;
      const current = (storedYear === year) ? (stored.count || 0) : 0;
      let next = current + 1;
      const taken = refTaken(prefix, year); while(taken.has(next)) next++;   // v370
      tx.set(counterRef, { count: next, year: year, prefix: prefix });
      return next;
    }), 8000, 0);
    if(!n) throw new Error("no answer from the counter");

    const refNo = `${prefix}-${year}-${String(n).padStart(4,"0")}`;
    _log(refNo);
    return refNo;

  } catch(e) {
    console.warn("generateRefNo: temporary number,", e.message);
    const refNo = `${prefix}-${new Date().getFullYear()}-T${Date.now().toString().slice(-5)}`;
    try{ _log(refNo); }catch(_){}   // v342: a document issued offline is listed too, once back online
    return refNo;
  }
}

// ═══════════════════════════════════════════════════════════════════════
//  UNIVERSAL PREMIUM REPORT TEMPLATE
// ═══════════════════════════════════════════════════════════════════════
// ═══════════════════════════════════════════════════════════════════════
//  EJAF BRAND MARK — vector rebuild of the official logo (v137)
//  Drawn as paths, not text: identical in the browser, in print and inside
//  the Word export, with no font dependency and no external image file.
//  The "A" deliberately has no crossbar — that is the brand's signature.
// ═══════════════════════════════════════════════════════════════════════
// The company mark, taken from the very artwork the app itself displays, so a
// printed report and the app show an identical logo. Previously the report
// used a hand-drawn vector rebuild of the logo, and a rebuild is only ever an
// approximation — the "A" came out a different shape, which is exactly the
// kind of difference a client notices on a document.
const EJAF_LOGO_IMG = "data:image/png;base64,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";
window.EJAF_LOGO_IMG = EJAF_LOGO_IMG;
// Kept under its historical name: the Word export already refers to it.
const EJAF_LOGO_PNG = EJAF_LOGO_IMG;
window.EJAF_LOGO_PNG = EJAF_LOGO_PNG;

function ejafLogoSVG(px){
  // Name kept for the callers; it now emits the real artwork rather than a
  // drawing of it. print-color-adjust keeps the mark from being washed out by
  // a printer's ink-saving pass.
  return `<img src="${EJAF_LOGO_IMG}" width="${px}" height="${px}" alt="EJAF Technology"
    style="display:block;flex:0 0 auto;border-radius:${Math.round(px*0.14)}px;object-fit:cover;
           -webkit-print-color-adjust:exact;print-color-adjust:exact"/>`;
}
window.ejafLogoSVG=ejafLogoSVG;

// ═══ DOCUMENT BRANDING (v206) ═══════════════════════════════════════════
// The subtitle and the footer were hard-coded, so every document carried the
// tool's own name and an attribution line whether or not that was wanted. A
// report leaving this company is EJAF's document, not the software's, and what
// it says about itself should be the company's decision.
//
// "Confidential" was hard-coded too. A confidentiality mark that appears on
// every page regardless of content is ignored within a week, and marking a
// routine maintenance sheet confidential is the fastest way to make the label
// meaningless on the document where it matters. It is therefore off by default
// and switched on per report family, or globally, from Settings.
const BRAND_DEFAULTS = {
  subtitle:   "Girêk · Operations Management System",
  footerLeft: "EJAF Technology · Girêk",
  footerNote: "Automatically generated by Girêk",
  footerRight:"Powered by Siwar",
  confidential: false,          // opt-in, never assumed
  confidentialText: "Confidential",
  showSubtitle: true,
  showFooterNote: true,
  showFooterRight: true,
  // v283: the sign-off at the end of HR documents (Document Branding)
  showSignoff: true,
  approverName: "Waseem Shweiky",
  approverTitle: "Manager",
};
function brandCfg(){
  const d=(state.settingsDocs||[]).find(x=>x.id==="branding")||{};
  const out={};
  Object.keys(BRAND_DEFAULTS).forEach(k=>{
    out[k] = (d[k]===undefined || d[k]===null) ? BRAND_DEFAULTS[k] : d[k];
  });
  return out;
}
// Assemble the left footer from the parts that are switched on. Building it
// here rather than storing one string means a company can drop the tool's name
// without also losing its own.
function brandFooterLeft(){
  const b=brandCfg();
  const bits=[String(b.footerLeft||"").trim()].filter(Boolean);
  if(b.confidential && String(b.confidentialText||"").trim())
    bits.push(String(b.confidentialText).trim());
  let s=escapeHtml(bits.join(" \u00b7 "));
  if(b.showFooterNote && String(b.footerNote||"").trim())
    s += (s?"<br>":"") + escapeHtml(String(b.footerNote).trim());
  return s;
}
Object.assign(window,{BRAND_DEFAULTS, brandCfg, brandFooterLeft});

// The company name for running text ("EJAF Technology"), from the branding
// footer \u2014 the same source as xlBrandName, in its own case.
function reportBrandName(){
  let b=null;
  try{ b=(typeof brandCfg==="function")?brandCfg():null; }catch(e){}
  const left=b?String(b.footerLeft||"").trim():"";
  return left.split("\u00b7")[0].trim() || "EJAF Technology";
}

// ═══ SIGN-OFF (v282) ═════════════════════════════════════════════════
// HR documents are signed on paper: the person who prepared the report and the
// manager who approves it. The approver is named here, once. Drawn as a table
// with its own styles so the Word and Excel versions carry it too.
// v283/v284: both are set in Settings \u2192 Company & Reports \u2192 Sign-off;
// these are only the defaults.
const REPORT_APPROVER = {name:"Waseem Shweiky", title:"Manager"};
function reportSignoffHTML(opts){
  const o = opts || {};
  let b = {};
  try{ b = brandCfg() || {}; }catch(e){}
  if(b.showSignoff === false) return "";
  // "Prepared by" is whoever exports: the same name the header prints as
  // "Generated by", and the Job Title from Settings \u2192 Users (a name-tag
  // employee's Position; the role when neither is set).
  const prof = state.profile || {};
  const me = String(prof.name || prof.employeeName || (state.user && state.user.email) || "").trim();
  const emp = String(prof.employeeName || prof.name || "").trim();
  const u = (state.users || []).find(x => (prof.uid && x.id === prof.uid) || String(x.employeeName || x.name || "").trim() === emp) || {};
  const nt = (state.nametagEmployees || []).find(n => (n.name || "").trim() === emp);
  const roleName = {admin:"Administrator", hr:"Human Resources", support:"Support", employee:""}[prof.role || ""] || "";
  const prepTitle = String(o.preparedTitle || prof.jobTitle || u.jobTitle || (nt && nt.title) || roleName).trim();
  const apName  = String(b.approverName  == null ? REPORT_APPROVER.name  : b.approverName).trim();
  const apTitle = String(b.approverTitle == null ? REPORT_APPROVER.title : b.approverTitle).trim();
  const org = reportBrandName();
  const cell = (label, name, title) => `<td style="width:50%;vertical-align:top;background:#fff;border:1px solid #D6E4F0;border-top:3px solid #03308B;padding:10px 14px 12px;-webkit-print-color-adjust:exact;print-color-adjust:exact">
      <div style="font-size:7.5pt;text-transform:uppercase;letter-spacing:1px;color:#6B7B8F;font-weight:700">${label}</div>
      <div style="font-size:11pt;font-weight:700;color:#03308B;margin-top:3px">${escapeHtml(name || "\u2014")}</div>
      <div style="font-size:8.5pt;color:#6B7B8F">${escapeHtml([title, org].filter(Boolean).join(" \u00b7 "))}</div>
      <div style="margin-top:30px;border-top:1px solid #9AA7B8;padding-top:3px;font-size:7.5pt;color:#8A97A8">Signature &nbsp;\u00b7&nbsp; Date</div></td>`;
  return `<table class="sgn-t" data-keep-cols style="width:100%;border-collapse:separate;border-spacing:12px 0;margin:26px 0 6px;border-radius:0;overflow:visible;page-break-inside:avoid;break-inside:avoid">
    <tbody><tr>${cell("Prepared by", me, prepTitle)}${apName ? cell("Approved by", apName, apTitle) : `<td style="width:50%;border:0;background:transparent"></td>`}</tr></tbody></table>`;
}

// ═══ NOTHING EMPTY PRINTS — EMPTY COLUMNS (v282) ════════════════════════
// A column with nothing in it — every cell blank or a placeholder dash, footer
// included — is taken out of the printed table, header and all. Only plain
// data tables are touched: one header row in a <thead>, no row spans. A cell
// spanning several columns (a group row, "No entries") is narrowed instead of
// removed, and never makes a column count as filled. data-keep-cols opts out.
// The body is re-written only when a column was actually removed.
const _RP_DASH = /^[\s\-\u2010-\u2015\u00b7]*$/;
function _rpCellEmpty(c){
  if(c.querySelector("img,svg,canvas,input,select,textarea")) return false;
  return _RP_DASH.test(c.textContent || "");
}
function reportPruneCols(html){
  const src = String(html || "");
  if(!/<thead/i.test(src) || typeof DOMParser === "undefined") return src;
  let root;
  try{
    const doc = new DOMParser().parseFromString(`<!DOCTYPE html><html><body><div id="__rp">${src}</div></body></html>`, "text/html");
    root = doc.getElementById("__rp");
  }catch(e){ return src; }
  if(!root) return src;
  let changed = false;
  root.querySelectorAll("table").forEach(t => {
    try{
      if(t.hasAttribute("data-keep-cols")) return;
      const th = t.tHead;
      if(!th || th.rows.length !== 1) return;
      if([...t.querySelectorAll("td,th")].some(c => (c.rowSpan || 1) > 1)) return;
      const head = th.rows[0];
      const width = [...head.cells].reduce((n, c) => n + (c.colSpan || 1), 0);
      const body = [...t.tBodies].flatMap(b => [...b.rows]);
      const foot = t.tFoot ? [...t.tFoot.rows] : [];
      const rows = body.concat(foot);
      if(width < 2 || !body.length) return;
      // Which column does each cell start at?
      const at = r => { let x = 0; return [...r.cells].map(c => { const o = {c, x, w:(c.colSpan || 1)}; x += o.w; return o; }); };
      // The rows decide: a column is empty when no row puts anything in it.
      const filled = new Array(width).fill(false);
      body.forEach(r => at(r).forEach(o => { if(o.w === 1 && o.x < width && !_rpCellEmpty(o.c)) filled[o.x] = true; }));
      const drop = filled.map((f, i) => f ? -1 : i).filter(i => i >= 0);
      if(!drop.length || drop.length >= width) return;
      // A footer label parked in a column that goes ("Total", "15 entries")
      // moves to the nearest empty footer cell that stays, keeping its order;
      // a bare number there totals nothing and goes with its column.
      const dropSet = new Set(drop);
      foot.forEach(r => {
        const cells = at(r);
        const keep = cells.filter(k => k.w === 1 && !dropSet.has(k.x));
        cells.slice().reverse().forEach(o => {
          if(o.w !== 1 || !dropSet.has(o.x) || _rpCellEmpty(o.c)) return;
          if(/^[\s\d:.,%$+\-\u2212]*(IQD|USD|h|d)?$/i.test((o.c.textContent || "").trim())) return;
          const dest = keep.filter(k => k.x < o.x && _rpCellEmpty(k.c)).pop() || keep.find(k => k.x > o.x && _rpCellEmpty(k.c));
          if(dest) dest.c.innerHTML = o.c.innerHTML;
          else { const near = keep.filter(k => k.x < o.x).pop() || keep[0]; if(near) near.c.innerHTML += " \u00b7 " + o.c.innerHTML; }
        });
      });
      // Right to left, so the positions still to visit do not move.
      drop.reverse().forEach(col => {
        [head].concat(rows).forEach(r => {
          const o = at(r).find(o => col >= o.x && col < o.x + o.w);
          if(!o) return;
          if(o.w > 1) o.c.colSpan = o.w - 1; else o.c.remove();
        });
      });
      changed = true;
    }catch(e){}
  });
  return changed ? root.innerHTML : src;
}
Object.assign(window, {reportBrandName, reportSignoffHTML, reportPruneCols, REPORT_APPROVER});

// ═══ PRINT CHARTS (v282) ═══════════════════════════════════════════════
// Small, quiet SVG charts for the printed reports. One series per chart in the
// colour the app already gives that figure (hours #2E5FA3, overtime #E65100 —
// a pair that passes the colour-vision checks), thin bars with a 4px rounded
// data end and a square baseline, a 2px gap between columns, hairline axes,
// values in text ink. A chart never carries a figure alone: the tables beside
// it keep every number. SVG prints exactly; the Word copy leaves charts out.
const RC_INK = "#1A1A2E", RC_MUTE = "#6B7B8F", RC_GRID = "#E3E9F2", RC_AXIS = "#C9D3E0";
const RC_FONT = "'Segoe UI',Tahoma,'Noto Sans Arabic',Arial,sans-serif";
function _rcEsc(s){ return escapeHtml(String(s == null ? "" : s)); }
function _rcFit(s, max){ s = String(s || ""); return s.length > max ? s.slice(0, Math.max(1, max - 1)) + "…" : s; }
function _rcNice(max, n){
  const raw = (max || 1) / (n || 4), p = Math.pow(10, Math.floor(Math.log10(raw)));
  const m = raw / p;
  return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 2.5 ? 2.5 : m <= 5 ? 5 : 10) * p;
}
// Ranked horizontal bars: items [{label, value, text}], largest first.
function rptBarsSVG(items, o){
  o = o || {};
  const rows = (items || []).filter(x => x.value > 0);
  if(!rows.length) return "";
  const W = o.width || 360, color = o.color || "#2E5FA3";
  const rowH = 21, barH = 10, top = 3, H = top + rows.length * rowH + 3;
  const longest = Math.max(...rows.map(r => Math.min(String(r.label).length, 28)));
  const labW = Math.min(Math.round(W * 0.42), Math.round(10 + 4.9 * longest));
  const valW = 44, plotW = W - labW - valW - 6;
  const max = Math.max(...rows.map(r => r.value));
  const maxChars = Math.max(4, Math.floor((labW - 10) / 4.9));
  const marks = rows.map((r, i) => {
    const cy = top + i * rowH + rowH / 2;
    const w = Math.max(3, plotW * r.value / max), rr = Math.min(4, w / 2, barH / 2);
    const y0 = cy - barH / 2;
    const d = `M${labW},${y0.toFixed(1)}h${(w - rr).toFixed(1)}a${rr},${rr} 0 0 1 ${rr},${rr}v${(barH - 2 * rr).toFixed(1)}a${rr},${rr} 0 0 1 -${rr},${rr}h-${(w - rr).toFixed(1)}z`;
    return `<g><title>${_rcEsc(r.label)}: ${_rcEsc(r.text)}</title>`
      + `<text x="${labW - 7}" y="${(cy + 2.8).toFixed(1)}" text-anchor="end" font-size="8" fill="${RC_INK}">${_rcEsc(_rcFit(r.label, maxChars))}</text>`
      + `<path d="${d}" fill="${color}"/>`
      + `<text x="${(labW + w + 5).toFixed(1)}" y="${(cy + 2.8).toFixed(1)}" font-size="8" font-weight="700" fill="${RC_INK}">${_rcEsc(r.text)}</text></g>`;
  }).join("");
  return `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="${_rcEsc(o.aria || "")}" style="display:block;font-family:${RC_FONT}">`
    + `<line x1="${labW}" y1="1" x2="${labW}" y2="${H - 1}" stroke="${RC_AXIS}" stroke-width="1"/>${marks}</svg>`;
}
// Columns in time order: items [{label, value, text}]. Only the highest column
// carries its value; the y-axis carries the rest; three dates mark the x-axis.
function rptColsSVG(items, o){
  o = o || {};
  const rows = items || [];
  if(!rows.length || !rows.some(r => r.value > 0)) return "";
  const W = o.width || 360, H = o.height || 138, color = o.color || "#E65100";
  const padL = 28, padR = 6, padT = 13, padB = 17, plotW = W - padL - padR, plotH = H - padT - padB;
  const max = Math.max(...rows.map(r => r.value));
  const step = _rcNice(max, 4), topV = Math.ceil(max / step) * step || step;
  const slot = plotW / rows.length, bw = Math.max(1.5, Math.min(24, slot - 2));
  const base = padT + plotH;
  let grid = "";
  for(let v = 0; v <= topV + 1e-9; v += step){
    const y = base - plotH * v / topV;
    grid += `<line x1="${padL}" y1="${y.toFixed(1)}" x2="${W - padR}" y2="${y.toFixed(1)}" stroke="${v ? RC_GRID : RC_AXIS}" stroke-width="1"/>`
         + `<text x="${padL - 4}" y="${(y + 2.6).toFixed(1)}" text-anchor="end" font-size="7" fill="${RC_MUTE}">${_rcEsc(o.tick ? o.tick(v) : String(+v.toFixed(2)))}</text>`;
  }
  const iMax = rows.reduce((bi, r, i) => r.value > rows[bi].value ? i : bi, 0);
  const cols = rows.map((r, i) => {
    if(!(r.value > 0)) return "";
    const h = Math.max(1.5, plotH * r.value / topV), x = padL + i * slot + (slot - bw) / 2, rr = Math.min(4, bw / 2, h);
    const d = `M${x.toFixed(1)},${base.toFixed(1)}v-${(h - rr).toFixed(1)}a${rr},${rr} 0 0 1 ${rr},-${rr}h${(bw - 2 * rr).toFixed(1)}a${rr},${rr} 0 0 1 ${rr},${rr}v${(h - rr).toFixed(1)}z`;
    const lab = i === iMax ? `<text x="${(x + bw / 2).toFixed(1)}" y="${(base - h - 3).toFixed(1)}" text-anchor="middle" font-size="7.5" font-weight="700" fill="${RC_INK}">${_rcEsc(r.text)}</text>` : "";
    return `<g><title>${_rcEsc(r.label)}: ${_rcEsc(r.text)}</title><path d="${d}" fill="${color}"/>${lab}</g>`;
  }).join("");
  const n = rows.length, marks = [...new Set([0, Math.floor((n - 1) / 2), n - 1])];
  const xl = marks.map(i => {
    const anchor = i === 0 ? "start" : i === n - 1 ? "end" : "middle";
    const x = i === 0 ? padL + (slot - bw) / 2 : i === n - 1 ? padL + i * slot + (slot + bw) / 2 : padL + i * slot + slot / 2;
    return `<text x="${x.toFixed(1)}" y="${H - 5}" text-anchor="${anchor}" font-size="7" fill="${RC_MUTE}">${_rcEsc(rows[i].label)}</text>`;
  }).join("");
  return `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="${_rcEsc(o.aria || "")}" style="display:block;font-family:${RC_FONT}">${grid}${cols}${xl}</svg>`;
}
// Sum rows into calendar buckets across [from, to] — days up to a month,
// Monday weeks up to six months, months beyond — empty buckets kept, so the
// spacing on the axis is true time. Dates past today are left off.
function rptBuckets(rows, dateOf, valueOf, from, to){
  const ds = (rows || []).map(dateOf).filter(Boolean).sort();
  if(!ds.length) return null;
  const t = (typeof today === "function") ? today() : ds[ds.length - 1];
  let a = from || ds[0], b = to || ds[ds.length - 1];
  if(b > t && ds[ds.length - 1] <= t) b = t;
  if(a > b) return null;
  const A = new Date(a + "T00:00:00"), B = new Date(b + "T00:00:00");
  const span = Math.round((B - A) / 864e5) + 1;
  const unit = span <= 31 ? "day" : span <= 182 ? "week" : "month";
  const ymd = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const keyOf = s => {
    if(unit === "day") return s;
    if(unit === "month") return s.slice(0, 7);
    const d = new Date(s + "T00:00:00"); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return ymd(d);
  };
  const keys = [], cur = new Date(A);
  if(unit === "week") cur.setDate(cur.getDate() - ((cur.getDay() + 6) % 7));
  if(unit === "month") cur.setDate(1);
  while(cur <= B && keys.length < 400){
    keys.push(unit === "month" ? ymd(cur).slice(0, 7) : ymd(cur));
    if(unit === "day") cur.setDate(cur.getDate() + 1);
    else if(unit === "week") cur.setDate(cur.getDate() + 7);
    else cur.setMonth(cur.getMonth() + 1);
  }
  const sum = {};
  (rows || []).forEach(r => { const d = dateOf(r); if(!d) return; const k = keyOf(d); sum[k] = (sum[k] || 0) + (Number(valueOf(r)) || 0); });
  const M = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
  const lab = k => unit === "month" ? `${M[+k.slice(5, 7) - 1]} ${k.slice(2, 4)}` : `${k.slice(8, 10)} ${M[+k.slice(5, 7) - 1]}`;
  return {unit, items: keys.map(k => ({key:k, label:lab(k), value:sum[k] || 0}))};
}
function rptChartBox(title, sub, svg){
  if(!svg) return "";
  return `<div class="rc-box"><div class="rc-t">${_rcEsc(title)}</div>${sub ? `<div class="rc-s">${_rcEsc(sub)}</div>` : ""}${svg}</div>`;
}
function rptChartRow(boxes){
  const b = (boxes || []).filter(Boolean);
  return b.length ? `<div class="rc-row">${b.join("")}</div>` : "";
}
// Hours by project as ranked bars. A shared entry is divided by its allocation.
// One project only is no chart: the KPI above already says it.
function rptProjectHoursBox(rows, field, title, color){
  const by = {};
  (rows || []).forEach(r => {
    const v = Number(r[field]) || 0; if(!v) return;
    const list = projectList(r);
    if(!list.length){ by["No project"] = (by["No project"] || 0) + v; return; }
    list.forEach(p => { by[p] = (by[p] || 0) + v * projectRatio(r, p); });
  });
  let items = Object.entries(by).map(([label, value]) => ({label, value})).filter(x => x.value > 0.0001).sort((a, b) => b.value - a.value);
  if(items.length < 2) return "";
  const nProj = items.length;
  if(items.length > 8){
    const rest = items.slice(7);
    items = items.slice(0, 7).concat([{label:`Other (${rest.length})`, value:rest.reduce((a, x) => a + x.value, 0)}]);
  }
  const total = items.reduce((a, x) => a + x.value, 0);
  return rptChartBox(title || "Hours by project", `${fmtHM(total)} across ${nProj} projects`,
    rptBarsSVG(items.map(x => ({label:x.label, value:x.value, text:fmtHM(x.value)})), {color:color || DATA_COLORS.hours, aria:title || "Hours by project"}));
}
// A figure over time as columns (day, week or month by the span).
function rptOverTimeBox(rows, field, what, color, from, to){
  const b = rptBuckets(rows, r => r.date, r => r[field], from, to);
  if(!b) return "";
  const nz = b.items.filter(x => x.value > 0);
  if(b.items.length < 3 || nz.length < 2) return "";
  const pk = nz.reduce((m, x) => x.value > m.value ? x : m, nz[0]);
  const total = nz.reduce((a, x) => a + x.value, 0);
  return rptChartBox(`${what} by ${b.unit}`, `${fmtHM(total)} in total · highest ${fmtHM(pk.value)}, ${b.unit === "week" ? "week of " : ""}${pk.label}`,
    rptColsSVG(b.items.map(x => ({label:x.label, value:x.value, text:fmtHM(x.value)})), {color:color || DATA_COLORS.ot, tick:v => `${+v.toFixed(1)}h`, aria:`${what} by ${b.unit}`}));
}
Object.assign(window, {rptBarsSVG, rptColsSVG, rptBuckets, rptChartBox, rptChartRow, rptProjectHoursBox, rptOverTimeBox});

// v341: `ident` = the one project this report is about, whose colour and logo it carries
// v342: the period line carries client, project and report names as they were
// typed: "Mall <b>" lost its end there, and markup in a name ran in the report.
// Some callers escape it already, so it is read back to plain text first.
function _rptPeriodHTML(v){
  return escapeHtml(String(v == null ? "" : v).replace(/&lt;/g,"<").replace(/&gt;/g,">").replace(/&quot;/g,'"').replace(/&#0?39;/g,"'").replace(/&amp;/g,"&"));
}
// v347: the period line of a report narrowed by the filters names them. The HR
// report and the Dashboard PDF of one project or one branch were issued as
// "All time", like the whole company's.
function rptPeriodLabel(){
  const f = (typeof reportFilterLabel === "function") ? reportFilterLabel() : "";
  return getPeriod() + (f ? " \u00b7 " + f : "");
}
// v347: a report's department columns, with one more for the hours that carry no
// department (or a deleted one). The total counts them since v342, so the
// columns did not add up to it and nothing said why.
function hrDeptCols(s){
  const d = state.departments || [], no = "No dept.";
  if(!(s || []).some(r => r.noDept > 0)) return d;
  s.forEach(r => { r.byDept[no] = r.noDept || 0; });
  return d.concat([{name:no}]);
}
// v347: the same for the Daily Log: every department the entries carry, first
// those of the list in its order: [name, hours, entries].
function dailyByDept(rows){
  const by = new Map();
  (rows || []).forEach(r => { const k = String(r.dept || "").trim(), x = by.get(k) || {h:0, n:0}; x.h += Number(r.duration || 0); x.n++; by.set(k, x); });
  const known = (state.departments || []).map(d => d.name);
  return known.filter(n => by.has(n)).concat([...by.keys()].filter(n => n && !known.includes(n)).sort(), by.has("") ? [""] : [])
    .map(n => [n || "No department", by.get(n).h, by.get(n).n]);
}
// v347: a number of days with its word. fmtDays already gives a part of a day its
// unit, so a subtotal of three hours of leave read "3h days", half a day "½ day days".
function daysWord(n){ const t = fmtDays(n); return /^[\d.]+\u00bd?$/.test(t) ? t + (t === "1" ? " day" : " days") : t; }
Object.assign(window, {rptPeriodLabel, hrDeptCols, dailyByDept, daysWord});

// ═══ A COMMENT UNDER EVERY PHOTO (v348) ═══════════════════════
// The multi-system report and the QHSE records had one short line for a caption;
// every other report printed "Photo 1", "Photo 2" and nothing else. All of them
// now share what stands here:
//   photoCardsHTML   the photos of a form, each with a box for its comment
//   rptPhotosHTML    the photos of a document, two or three to a row, the number
//                    and the comment under each, never apart from its picture
// The comment is `caption` on the photo itself, so it goes wherever the photo goes
// (a saved report, the Recycle Bin, a backup, another phone) and leaves with it.
// QHSE records keep the name they always had, `cap`.
const PH_CAP_MAX = 1500;
// Arabic, Kurdish or Hebrew: does the first letter of this text run from the right?
const _RTL_FIRST = /^[^A-Za-z\u00C0-\u024F\u05D0-\u065F\u066E-\u06EF\u06FA-\u08FF\uFB1D-\uFEFC]*[\u05D0-\u065F\u066E-\u06EF\u06FA-\u08FF\uFB1D-\uFEFC]/;
function textIsRtl(t){ return _RTL_FIRST.test(String(t == null ? "" : t)); }
function _phCapRaw(p){ return p && typeof p === "object" ? String(p.caption || (typeof p.cap === "string" ? p.cap : "") || p.note || "") : ""; }
// The comment as it is printed: no spaces at the ends of lines, no run of empty lines.
function phCap(p){ return _phCapRaw(p).replace(/\r\n?/g, "\n").replace(/[ \t\u00a0]+$/gm, "").replace(/\n{3,}/g, "\n\n").trim(); }
const _phSrcOf = p => String((typeof p === "string" ? p : p && p.data) || "");
// The list a form keeps its photos in: "_srPhotos", "incForm.photos", …
function _phListOf(ref){ let o = window; for(const k of String(ref).split(".")) o = o && o[k]; return Array.isArray(o) ? o : null; }
// Typed into the photo at once and nothing is drawn again, so the caret stays.
window.phCapSet = function(ref, i, v, el){
  const L = _phListOf(ref); if(!L || L[i] == null) return;
  if(typeof L[i] === "string") L[i] = {data:L[i]};             // photos of the first versions are the bare picture
  L[i].caption = v; if(L[i].note) L[i].note = "";
  phCapRoom(el);
  if(String(ref).charAt(0) === "_" && typeof srMarkDirty === "function") srMarkDirty();
};
// The box grows with its text (the browser does it where it knows how), and says
// how much room is left when there is little.
window.phCapRoom = function(el){
  if(!el || !el.style) return;
  if(!(window.CSS && CSS.supports && CSS.supports("field-sizing", "content"))){ el.style.height = "auto"; el.style.height = Math.min(320, el.scrollHeight + 3) + "px"; }
  const n = el.parentNode && el.parentNode.querySelector ? el.parentNode.querySelector(".phc-c") : null, k = String(el.value || "").length;
  if(n) n.textContent = k > PH_CAP_MAX * 0.8 ? `${k} / ${PH_CAP_MAX}` : "";
};
window.phOpenAt = function(ref, i){ const L = _phListOf(ref); if(L && typeof phOpen === "function") phOpen(L, i, {title:"Photo"}); };
// o.ref the list's own name · o.id the strip's id · o.only(photo) the ones shown here
// o.del(i), o.mark(i), o.open(i) what ×, ✎ and a tap on the picture do; without it, no such button
// o.set(i) what typing does · o.save(i) what leaving the box does, where typing stores nothing · o.n the number, for one card alone · o.kb the size · o.ro to read only · o.img(photo) attributes of a picture that comes later
function photoCardsHTML(list, o){
  const show = (list || []).map((p, i) => ({p, i})).filter(x => x.p != null && (!o.only || o.only(x.p)));
  const id = o.id ? ` id="${o.id}"` : "";
  if(!show.length) return o.id ? `<div${id}></div>` : "";
  return `<div class="phc"${id}>${show.map(({p, i}, n) => { if(o.n != null) n = o.n;
    const src = _phSrcOf(p), t = _phCapRaw(p), kb = o.kb && ((p && p.sizeKB) || (src ? base64SizeKB(src) : 0));
    const rows = Math.min(8, Math.max(2, t.split("\n").reduce((a, l) => a + Math.max(1, Math.ceil(l.length / 34)), 0)));
    const on = (ev, js) => js ? ` ${ev}="${js}"` : "", ref = o.ref ? jsArg(o.ref) : "";
    const open = on("onclick", o.open ? o.open(i) : ref ? `phOpenAt(${ref},${i})` : "");
    const typed = o.save ? on("onchange", o.save(i)) : on("oninput", o.set ? o.set(i) : `phCapSet(${ref},${i},this.value,this)`);
    const btns = (o.mark ? `<button type="button" class="phc-b" title="Mark on the photo" aria-label="Mark on photo ${n + 1}"${on("onclick", o.mark(i))}>✎</button>` : "")
      + (o.del ? `<button type="button" class="phc-b phc-x" title="Remove" aria-label="Remove photo ${n + 1}"${on("onclick", o.del(i))}>×</button>` : "");
    return `<div class="phc-i">
      <div class="phc-p">${o.img ? `<img ${o.img(p)} alt="Photo ${n + 1}"` : `<img src="${escapeHtml(src)}" alt="Photo ${n + 1}"`}${open}>${btns ? `<div class="phc-bs">${btns}</div>` : ""}</div>
      <div class="phc-t"><div class="phc-n"><b>Photo ${n + 1}</b>${kb ? `<span>${kb} KB</span>` : ""}<span class="phc-c"></span></div>
        ${o.ro ? (phCap(p) ? `<div class="phc-ro" dir="${textIsRtl(t) ? "rtl" : "ltr"}">${escapeHtml(phCap(p))}</div>` : `<div class="phc-none">No comment</div>`)
          : `<textarea class="phc-ta" dir="auto" rows="${rows}" maxlength="${PH_CAP_MAX}" placeholder="Comment under this photo" aria-label="Comment under photo ${n + 1}"${typed}>${t.charAt(0) === "\n" ? "\n" : ""}${escapeHtml(t)}</textarea>`}</div>
    </div>`; }).join("")}</div>`;
}
// A comment as it is printed, each line in its own direction: an English line under an
// Arabic one reads from the left, with its full stop at its end.
function phTextHTML(t){ return t ? `<div class="phtx">${t.split("\n").map(l => `<p dir="${textIsRtl(l.trim() ? l : t) ? "rtl" : "ltr"}">${escapeHtml(l) || "<br>"}</p>`).join("")}</div>` : ""; }
const _phTextOf = el => [...el.children].map(p => p.textContent).join("\n");      // and back: Excel and Word take it from there
// The photos on paper. Long comments put two photos in a row instead of three, so
// that nothing is squeezed or cut; every row stays whole at the foot of a page, and
// the heading stays with the first one.
function rptPhotosHTML(photos, head, o){
  const L = (photos || []).filter(p => _phSrcOf(p)); if(!L.length) return "";
  const lines = t => t ? t.split("\n").reduce((a, l) => a + Math.max(1, Math.ceil(l.length / 36)), 0) : 0;
  const per = (o && o.per) || (L.some(p => lines(phCap(p)) > ((o && o.max) || 4)) ? 2 : 3);
  const one = (p, i) => { const t = phCap(p);
    return `<div class="phx"><div class="phm"><img src="${escapeHtml(_phSrcOf(p))}" alt="Photo ${i + 1}"></div><div class="pht" dir="${textIsRtl(t) ? "rtl" : "ltr"}"><b>Photo ${i + 1}</b>${phTextHTML(t)}</div></div>`; };
  const rows = []; for(let i = 0; i < L.length; i += per) rows.push(`<div class="phr">${L.slice(i, i + per).map((p, k) => one(p, i + k)).join("")}</div>`);
  return `<div class="phg phg${per}"><div class="phk">${head || ""}${rows[0]}</div>${rows.slice(1).join("")}</div>`;
}
// The same comment on a picture the app draws itself (before and after, a pole on a
// site photo): cut into lines of the width w, then written, Arabic from the right.
function phCapLines(g, text, w, font, max){
  const out = []; g.font = font;
  String(text || "").split("\n").forEach(p => { if(!p.trim()) return; const rtl = textIsRtl(p); let l = "";
    p.trim().split(/\s+/).forEach(k => { const t = l ? l + " " + k : k; if(l && g.measureText(t).width > w){ out.push({t:l, rtl}); l = k; } else l = t; });
    out.push({t:l, rtl}); });
  if(max && out.length > max){ out.length = max; out[max - 1] = {...out[max - 1], t:out[max - 1].t.replace(/\s+\S*$/, "") + " \u2026"}; }
  return out;
}
function phCapDraw(g, lines, x, y, w, step, font, col){
  g.save(); g.font = font; g.fillStyle = col; g.textBaseline = "alphabetic";
  (lines || []).forEach((l, i) => { g.direction = l.rtl ? "rtl" : "ltr"; g.textAlign = l.rtl ? "right" : "left"; g.fillText(l.t, l.rtl ? x + w : x, y + i * step, w); });
  g.restore();
}
Object.assign(window, {PH_CAP_MAX, phCap, textIsRtl, photoCardsHTML, rptPhotosHTML, phTextHTML, phCapLines, phCapDraw});
// v370: "Period: Northgate Group \u00b7 INV-2026-0011" stood at the top of an invoice, and
// "Period: All projects" on a QHSE register. A document that covers no period says "For".
function _rptPerWord(reportType, word){ return word || (REF_NO_PERIOD.includes(reportType) ? "For" : "Period"); }
function buildReportHTML(refNo, reportType, periodLabel, bodyHTML, ident, perWord){
  const now=new Date();
  const dt=now.toLocaleDateString("en-GB",{day:"2-digit",month:"long",year:"numeric"});
  const tm=now.toLocaleTimeString("en-US",{hour:"2-digit",minute:"2-digit"});
  const user=escapeHtml(state.profile?.name||state.profile?.employeeName||state.user?.email||"System");   // v342: escaped
  // v282 — PAGE NUMBERS. Page 1 keeps no margin, so its banner stays flush and,
  // as Chrome documents, the browser's own header and footer then stay off for
  // the whole document (no clash with ours). Every later page gets a top and a
  // bottom margin, and the bottom one carries "Brand · Ref · Page N of M".
  // Chrome/Edge 131+ draw it; other browsers just leave the margin blank.
  // v342: refNo arrives escaped for HTML; a company number such as EJ\\EBL\\04
  // keeps its backslashes in the page footer (they were printed as spaces).
  const _cssTxt = v => _xlText(v).replace(/\\/g,"\\\\").replace(/"/g,'\\"').replace(/</g,"\\3C ").trim();
  const _pgFoot = `${_cssTxt(reportBrandName())} \u00b7 ${_cssTxt(refNo)} \u00b7 Page `;
  const css=`
    @page{size:A4;margin:11mm 0 13mm 0;
      @bottom-center{content:"${_pgFoot}" counter(page) " of " counter(pages);
        font-family:'Segoe UI',Tahoma,Arial,sans-serif;font-size:7.5pt;color:#8A97A8;letter-spacing:.3px}}
    @page :first{margin:0}
    *{margin:0;padding:0;box-sizing:border-box}
    /* Arabic- and Kurdish-capable faces come next in line, so a name or a note
       written in Arabic script never falls back to a mismatched font. */
    body{font-family:'Segoe UI',Tahoma,'Noto Sans Arabic','Noto Naskh Arabic','Geeza Pro',Arial,sans-serif;color:#1A1A2E;font-size:10.5pt;line-height:1.55;background:#FFFFFF}
    p{line-height:1.7}

    /* HEADER */
    .rh{background:linear-gradient(135deg,#03308B 0%,#1a4db5 60%,#0a1628 100%);
        padding:20px 26px;display:flex;justify-content:space-between;align-items:flex-start;
        -webkit-print-color-adjust:exact;print-color-adjust:exact}
    .rlrow{display:flex;align-items:center;gap:13px}
    .rlmark{border-radius:8px;overflow:hidden;box-shadow:0 2px 8px rgba(0,0,0,.28);-webkit-print-color-adjust:exact;print-color-adjust:exact}
    .rl{color:white;font-size:18px;font-weight:700;letter-spacing:1.4px;line-height:1.15;text-transform:uppercase}
    .rl span{color:#C9A84C}
    .rs{color:rgba(255,255,255,.62);font-size:8.5pt;margin-top:5px;letter-spacing:.4px}
    .rt{color:rgba(255,255,255,.45);font-size:8pt;text-transform:uppercase;letter-spacing:1px;margin-top:2px}
    .rr{text-align:right}
    .rn{color:#C9A84C;font-size:12.5pt;font-weight:700;letter-spacing:.3px}
    .rm{color:rgba(255,255,255,.72);font-size:8.5pt;margin-top:5px;line-height:1.75}

    /* GOLD DIVIDER */
    .rd{height:3px;background:linear-gradient(90deg,#C9A84C,#03308B);
        -webkit-print-color-adjust:exact;print-color-adjust:exact}

    /* BODY */
    .rb{padding:18px 26px}
    /* v341: the project's own identity, under the EJAF header */
    .rpj{display:flex;align-items:center;gap:12px;margin:14px 26px 0;padding:8px 12px;border-left:6px solid #1B3A6B;background:#F7F9FC;border-radius:0 8px 8px 0;position:relative;z-index:1;
        page-break-inside:avoid;-webkit-print-color-adjust:exact;print-color-adjust:exact}
    .rpjl{background:#fff;border:1px solid #E3E9F2;border-radius:6px;padding:4px;line-height:0}
    .rpjl img{max-height:40px;max-width:150px;object-fit:contain}
    .rpjt small{display:block;font-size:7.5pt;letter-spacing:1px;text-transform:uppercase;color:#6B7B8F}
    .rpjt b{font-size:12.5pt;color:#1A1A2E}
    /* v282: later pages now keep a top and bottom margin, so a full-width
       drawing or photo is held to what one page can show \u2014 never sliced. */
    .rb img{max-height:236mm}

    /* v348: PHOTOS, each with its number and its comment under it */
    .phg{margin:4px 0 8px}
    .phk,.phr{page-break-inside:avoid;break-inside:avoid}
    .phr{display:flex;gap:10px;align-items:flex-start;margin-bottom:10px}
    .phx{flex:0 0 calc((100% - 20px)/3);min-width:0;border:1px solid #D5DDE9;border-radius:7px;overflow:hidden;page-break-inside:avoid;break-inside:avoid}
    .phg2 .phx{flex-basis:calc((100% - 10px)/2)}
    .phm{height:178px;background:#F1F4F9;display:flex;align-items:center;justify-content:center;border-bottom:2px solid #C9A84C;
        -webkit-print-color-adjust:exact;print-color-adjust:exact}
    .phg2 .phm{height:270px}
    .phm img{display:block;max-width:100%;max-height:100%;object-fit:contain}
    .pht{padding:5px 9px 7px}
    .pht b{display:block;font-size:8pt;font-weight:700;letter-spacing:.3px;color:#03308B}
    .phtx p{margin:0;font-size:9pt;line-height:1.6;color:#1A1A2E;white-space:pre-wrap;overflow-wrap:anywhere;text-align:start}
    .phh{margin:10px 0 6px;padding:5px 9px;background:#EEF3FB;border-left:3px solid #03308B;border-radius:4px;font-size:9pt;line-height:1.5;color:#1A1A2E;
        -webkit-print-color-adjust:exact;print-color-adjust:exact}
    .phh b{color:#03308B;margin-right:9px}
    .phh i{color:#8A97AB;font-style:normal;margin:0 6px}
    .phw{flex:none;width:100%;margin-bottom:14px}
    .phw .phm{height:auto;background:#fff}

    /* SECTION HEADERS */
    .ksec{display:flex;align-items:center;gap:10px;margin:18px 0 10px;page-break-inside:avoid;page-break-after:avoid;break-after:avoid}
    .kbad{background:#03308B;color:#C9A84C;font-size:9pt;font-weight:700;padding:4px 9px;
          border-radius:4px;letter-spacing:1px;
          -webkit-print-color-adjust:exact;print-color-adjust:exact}
    .ksec h3{font-size:13pt;font-weight:700;color:#03308B;letter-spacing:.2px}

    /* KPI CARDS */
    .kr{display:flex;gap:8px;margin:14px 0}
    .kc{flex:1;padding:12px;border-radius:8px;border-left:4px solid;background:#f8faff;
        page-break-inside:avoid;-webkit-print-color-adjust:exact;print-color-adjust:exact}
    .kl{font-size:8.5pt;text-transform:uppercase;letter-spacing:1px;color:#6B7B8F}
    .kv{font-size:19pt;font-weight:700;margin-top:3px;line-height:1.1}
    .ks{font-size:8.5pt;color:#6B7B8F;margin-top:2px}
    .kb{border-color:#03308B}.kb .kv{color:#03308B}
    /* v284: the data colours, defined once in DATA_COLORS (01-core.js) */
    .kh{border-color:${DATA_COLORS.hours}}.kh .kv{color:${DATA_COLORS.hours}}
    .ko{border-color:${DATA_COLORS.ot}}.ko .kv{color:${DATA_COLORS.ot}}
    .kg{border-color:${DATA_COLORS.travel}}.kg .kv{color:${DATA_COLORS.travel}}
    .kp{border-color:${DATA_COLORS.perdiem}}.kp .kv{color:${DATA_COLORS.perdiem}}
    .krd{border-color:${DATA_COLORS.leave}}.krd .kv{color:${DATA_COLORS.leave}}

    /* TABLES */
    table{width:100%;border-collapse:collapse;margin:10px 0;font-size:9.5pt;border-radius:8px;overflow:hidden}
    thead tr{background:#03308B;-webkit-print-color-adjust:exact;print-color-adjust:exact}
    thead th{color:white;padding:9px 10px;text-align:left;font-size:8.5pt;text-transform:uppercase;letter-spacing:.6px;font-weight:700;line-height:1.35}
    tbody tr:nth-child(even) td{background:#f0f4ff;-webkit-print-color-adjust:exact;print-color-adjust:exact}
    /* Rows breathe, and long descriptions wrap instead of being squeezed. */
    tbody td{padding:8px 10px;border-bottom:1px solid #e0e8ff;line-height:1.5;vertical-align:top}
    /* v282: each cell finds its own direction \u2014 an Arabic note reads right to
       left and sits right, English beside it is unchanged. */
    tbody td{unicode-bidi:plaintext}
    tfoot tr{background:#0a1628;-webkit-print-color-adjust:exact;print-color-adjust:exact}
    tfoot td{color:#C9A84C;padding:10px;font-weight:700;font-size:10pt;border-top:2px solid #C9A84C}
    /* v282: a total prints once, after the last row. As a footer group the
       browser repeated it at the foot of every page the table crossed. */
    tfoot{display:table-row-group}
    tr.grand td{background:linear-gradient(135deg,#C9A84C,#B58E2E)!important;color:#03308B;font-weight:700!important;-webkit-print-color-adjust:exact;print-color-adjust:exact}

    /* BREAKDOWN CARDS \u2014 department, project and project-code blocks */
    .dept-card{border:1px solid #D6E4F0;border-left:4px solid #03308B;border-radius:8px;
      padding:10px 13px;margin-bottom:8px;background:#fff;page-break-inside:avoid}
    .dept-row{display:flex;justify-content:space-between;align-items:baseline;gap:10px}
    .dept-name{font-size:10.5pt;font-weight:700;letter-spacing:.2px}
    .dept-val{font-size:13.5pt;font-weight:700;font-family:Georgia,serif;white-space:nowrap}
    .dept-sub{font-size:8.5pt;color:#6B7B8F;margin-top:4px;line-height:1.7}
    .bar{height:5px;background:#E8EEF6;border-radius:4px;overflow:hidden;margin-top:6px}
    .bar-fill{height:100%;border-radius:4px;-webkit-print-color-adjust:exact;print-color-adjust:exact}
    .kpi-grid{display:flex;gap:8px;margin:14px 0;flex-wrap:wrap}
    .kpi{flex:1;min-width:110px;padding:12px;border-radius:8px;border-left:4px solid #03308B;
      background:#f8faff;-webkit-print-color-adjust:exact;print-color-adjust:exact}
    .kpi-label{font-size:8pt;text-transform:uppercase;letter-spacing:1px;color:#888}
    .kpi-val{font-size:18px;font-weight:700;margin-top:2px}
    .kpi-sub{font-size:8pt;color:#888;margin-top:1px}
    /* Two-column grid so breakdown cards do not run one-per-line down a page */
    .grid2{display:grid;grid-template-columns:1fr 1fr;gap:8px}
    @media print{ .grid2{grid-template-columns:1fr 1fr} }

    /* PRINT CHARTS (v282) \u2014 two to a row, each half the page */
    .rc-row{display:flex;gap:12px;margin:12px 0 4px;page-break-inside:avoid;break-inside:avoid}
    .rc-box{flex:0 0 calc(50% - 6px);min-width:0;border:1px solid #E3E9F2;border-radius:8px;padding:9px 12px 7px;background:#fff}
    .rc-t{font-size:9pt;font-weight:700;color:#03308B}
    .rc-s{font-size:7.5pt;color:#6B7B8F;margin:1px 0 6px}

    /* EMPLOYEE BLOCKS */
    .emp-block{margin-bottom:10px;border:1px solid #D6E4F0;border-radius:8px;overflow:hidden;page-break-inside:avoid;border-left:4px solid #03308B}
    .emp-head{background:linear-gradient(135deg,#03308B,#1a4db5);color:white;padding:8px 14px;font-size:9.5pt;font-weight:700;display:flex;justify-content:space-between;align-items:center;-webkit-print-color-adjust:exact;print-color-adjust:exact}
    .emp-head-tag{background:#C9A84C;color:#03308B;padding:2px 9px;border-radius:10px;font-size:8.5pt;-webkit-print-color-adjust:exact;print-color-adjust:exact}
    .emp-sub{padding:7px 14px;font-size:9.5pt;font-weight:700;color:white;display:flex;justify-content:space-between;-webkit-print-color-adjust:exact;print-color-adjust:exact}
    .emp-block.ot{border-left-color:#E65100}.emp-block.ot .emp-sub{background:linear-gradient(135deg,#E65100,#BF360C)}
    .emp-block.tr{border-left-color:#2e7d32}.emp-block.tr .emp-sub{background:linear-gradient(135deg,#2e7d32,#1B5E20)}
    .emp-block.lv{border-left-color:#C62828}.emp-block.lv .emp-sub{background:linear-gradient(135deg,#C62828,#8B1818)}

    /* FOOTER */
    /* v349: the closing strip never goes to a new page by itself (a page with nothing else on it ended the Daily Log) */
    .rf{break-before:avoid;page-break-before:avoid;break-inside:avoid;margin-top:24px;padding:12px 26px;background:#f0f4ff;border-top:3px solid #03308B;
        display:flex;justify-content:space-between;align-items:center;
        -webkit-print-color-adjust:exact;print-color-adjust:exact}
    .rfl{font-size:8pt;color:#888;line-height:1.6}
    .rfr{font-size:8pt;color:#03308B;font-weight:700}

    .empty{padding:14px;text-align:center;color:#888;font-style:italic;font-size:8.5pt}
    .actions{padding:12px;background:#FFF8E1;border:1px solid #FFE082;border-radius:8px;margin-bottom:14px;text-align:center;font-size:13px;color:#7F6000}
    .actions button{background:#03308B;color:#C9A84C;border:none;padding:10px 24px;border-radius:8px;font-weight:700;cursor:pointer;font-size:13px;margin:0 4px}
    .lv-badge{padding:2px 8px;border-radius:12px;font-size:8pt;font-weight:700;text-transform:uppercase;letter-spacing:.3px;display:inline-block}
    /* EJAF watermark — light blue, tilted, centered on every printed page */
    .wm{position:fixed;top:0;left:0;width:100%;height:100%;z-index:0;pointer-events:none;
        display:flex;align-items:center;justify-content:center;-webkit-print-color-adjust:exact;print-color-adjust:exact}
    .wm img{width:70%;height:auto}
    .rh,.rd,.rb,.rf{position:relative;z-index:1}
    @media print{.no-print{display:none}body{background:#fff}}

    /* RICH NARRATIVE (v275) \u2014 description fields written in the editor.
       Each paragraph finds its own direction, so Arabic notes sit right and
       English equipment names sit left in the same field. */
    .rte-out{font-size:10.5pt;line-height:1.7}
    .rte-out p,.rte-out div,.rte-out li,.rte-out td,.rte-out th,.rte-out h2,.rte-out h3,.rte-out h4,.rte-out blockquote{unicode-bidi:plaintext}
    .rte-out p,.rte-out li,.rte-out h2,.rte-out h3,.rte-out h4{text-align:start}
    .rte-out table.rte-t{page-break-inside:auto}
    .rte-out table.rte-t tr{page-break-inside:avoid}
    .rte-out thead{display:table-header-group}
    .rte-out table.rte-call tbody tr td{background-clip:padding-box}
  `;
  // The page watermark. This was the second copy of the hand-drawn mark, so it
  // carried the same wrong letterforms as the header did. It now uses the real
  // artwork, tilted and faded, which also guarantees the watermark and the
  // header logo can never disagree with each other.
  const watermark = `<div class="wm"><img src="${EJAF_LOGO_IMG}" alt=""
    style="width:70%;height:auto;opacity:0.07;transform:rotate(-30deg);
           -webkit-print-color-adjust:exact;print-color-adjust:exact"/></div>`;
  // v342: a title, so "Save as PDF" offers the document's own number as its file name.
  const title = [refNo, String(reportType||"").replace(/_/g," "), ident ? escapeHtml(ident) : ""].filter(Boolean).join(" ");
  return `<!DOCTYPE html><html><head><meta charset="UTF-8"><title>${title}</title><style>${css}</style></head><body>
${watermark}
<div class="rh">
  <div class="rlrow">
    <div class="rlmark">${ejafLogoSVG(52)}</div>
    <div>
      <div class="rl">${reportType.replace(/_/g," ")}</div>
      ${(function(){ const b=brandCfg();
        return (b.showSubtitle && String(b.subtitle||"").trim())
          ? `<div class="rs">${escapeHtml(String(b.subtitle).trim())}</div>` : ""; })()}
    </div>
  </div>
  <div class="rr">
    <div class="rn">${refNo}</div>
    <div class="rm">Exported: ${dt} · ${tm}<br>${_rptPerWord(reportType, perWord)}: ${_rptPeriodHTML(periodLabel)}<br>Generated by: ${user}</div>
  </div>
</div>
<div class="rd"></div>
${ident && typeof prjReportBar==="function" ? prjReportBar(ident) : ""}
<div class="rb">${bodyHTML}</div>
<div class="rf">
  <div class="rfl">${brandFooterLeft()}</div>
  <div class="rfr">${(function(){ const b=brandCfg();
    const r=(b.showFooterRight && String(b.footerRight||"").trim()) ? escapeHtml(String(b.footerRight).trim()) : "";
    return r ? `${r} \u00b7 ${refNo}` : refNo; })()}</div>
</div>
</body></html>`;
}

// Output format is a single global switch, so every report family — Technical,
// PM, Incident, FM-200, System and the Daily/Weekly progress reports — gains
// Word export from one place.
window._rptFormat = window._rptFormat || "pdf";

// ═══ MANUAL DOCUMENT NUMBER (v191) ═════════════════════════════
// Some documents must carry a number the company's own filing system dictates
// rather than the app's sequence — a client's PO format, an ISO document code,
// or a number already quoted in correspondence. Every printed report passes
// through openReportPDF, so putting the override here covers all of them at
// once instead of touching a dozen generators.
//
// The override is deliberately SINGLE-USE: it applies to the very next document
// and is then cleared. A sticky value would silently stamp the same number onto
// every later report, which is far worse than having to type it again.
window._refOverride = window._refOverride || "";
// v370: it is for the screen it was typed on. Typed for an incident report and then
// left, it was stamped on whatever was printed next, on a screen that shows no such
// box: the Dashboard, the HR report, an Employee Report.
window.setRefOverride = function(v){ window._refOverride = String(v||"").trim(); window._refOvTab = state.tab; };
function _refOvHere(){ if(window._refOverride && window._refOvTab && window._refOvTab !== state.tab) window._refOverride = ""; return window._refOverride || ""; }
window.clearRefOverride = function(){ window._refOverride = ""; };

// The control every report screen can drop in above its export button.
// A one-line route to the branding settings, shown on every export screen.
// The setting lives in one place; this is a signpost, not a second copy.
function brandLink(){
  if(typeof isAdmin==="function" && !isAdmin()) return "";
  const b=(typeof brandCfg==="function")?brandCfg():null;
  const foot=b?[String(b.footerLeft||"").trim(), (b.confidential?String(b.confidentialText||"").trim():"")].filter(Boolean).join(" \u00b7 "):"";
  return `<div class="brand-link">
    <span class="bl-txt">Document footer: <strong>${escapeHtml(foot||"(none)")}</strong>${b&&b.showFooterRight&&String(b.footerRight||"").trim()?` \u00b7 ${escapeHtml(String(b.footerRight).trim())}`:""}</span>
    <button type="button" class="btn btn-sm btn-secondary" onclick="gotoBranding()">\u{1F3F7}\uFE0F Edit header &amp; footer</button>
  </div>`;
}
window.gotoBranding = function(){
  if(typeof switchTab==="function") switchTab("Company & Reports");
  else { state.tab="Company & Reports"; render(); }
};
// The company name for a spreadsheet banner. Taken from the branding settings
// rather than hard-coded, so it follows whatever the company calls itself.
// (Excel cannot hold the drawn logo: the sheet writer in use has no image
// support, so the name is set in the brand colours instead.)
function xlBrandName(){
  // Guarded: an export must never fail because the branding settings have not
  // loaded yet. The company name is presentation, not data.
  let b=null;
  try{ b=(typeof brandCfg==="function")?brandCfg():null; }catch(e){}
  const left=b?String(b.footerLeft||"").trim():"";
  // "EJAF Technology \u00b7 Gir\u00eak" \u2192 "EJAF Technology"
  const name=left.split("\u00b7")[0].trim();
  return (name || "EJAF Technology").toUpperCase();
}
function xlBrandSubtitle(){
  let b=null;
  try{ b=(typeof brandCfg==="function")?brandCfg():null; }catch(e){}
  return (b && b.showSubtitle && String(b.subtitle||"").trim()) || "";
}
Object.assign(window,{xlBrandName, xlBrandSubtitle});

Object.assign(window,{brandLink});

function refOverrideField(){
  const v = _refOvHere();
  return `<div class="field ref-no" style="margin-bottom:9px">
    <label>Document number <span style="font-weight:500;color:var(--muted);font-size:10px">— leave blank to let the app issue one</span></label>
    <input value="${escapeHtml(v)}" oninput="setRefOverride(this.value)"
           placeholder="e.g. EJ\\EBL\\04\\FFIN-20260003">
    <div style="font-size:10px;color:var(--muted);margin-top:4px;line-height:1.6">
      ${v ? `The next document will be numbered <strong>${escapeHtml(v)}</strong>, then this box clears itself so the following one is not stamped with it too.`
          : `Type a number only when company filing requires its own. Otherwise the app issues the next in sequence.`}
    </div>
  </div>`;
}
window.refOverrideField = refOverrideField;

// ═══ THE DOCUMENT VIEWER (v344) ═══════════════════════════════
// Reports, QHSE documents and device labels used to open in a new, empty window
// (window.open("","_blank")). In the Android app that window is a page called
// about:blank, which is not Girêk's own address, so Chrome shows its address bar
// over it. And when the phone closed Chrome while it was open, the next start
// brought back that empty page, black, with Girêk hidden underneath.
//
// A document now opens over the app itself, in a frame: no window, no address
// bar, nothing left behind. The phone's Back, ← and Escape close it. Printing is
// asked of the frame, so the browser prints the document alone, with its own
// page size, margins and page numbers, the same document as before.
//
// ↗ opens it on a page of its own (report.html, on Girêk's own address, never an
// empty one): to keep a report beside the app on a computer, and for the
// browsers that cannot print a frame (Chrome, Edge and Firefox on an iPhone).
let _dv = null, _dvSkip = 0;
const _dvDocs = new Map();                      // what report.html asks for, by number: the last four
let _dvN = 0;
function docPageHTML(n){ return _dvDocs.get(String(n)) || ""; }
// A frame cannot be printed alone where the browser's app has put its own print
// in place of the engine's (it prints the whole screen).
function docFramePrints(w){
  if(/CriOS|FxiOS|EdgiOS|OPiOS|OPT\/|GSA\//.test(navigator.userAgent)) return false;
  try{ return typeof w.print === "function" && /\[native code\]/.test(Function.prototype.toString.call(w.print)); }catch(e){ return false; }
}
function docOpen(title, note){
  let pushed = false;
  if(_dv){ pushed = _dv.pushed; _dvDrop(); }    // one document at a time: the newer takes its place
  const el = document.createElement("div");
  el.className = "dv"; el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true"); el.setAttribute("aria-label", title || "Document");
  el.innerHTML = `<div class="dv-top"><button type="button" class="dv-ib" onclick="docClose()" aria-label="Close">\u2190</button>
      <div class="dv-t" id="dvT">${escapeHtml(title || "Document")}</div>
      <button type="button" class="dv-ib" id="dvPage" onclick="docPage()" title="Open on its own page" aria-label="Open on its own page" disabled>\u2197</button>
      <button type="button" class="dv-pr" id="dvPr" onclick="docPrint()" disabled>\u{1F5A8}\uFE0F Print / PDF</button></div>
    <div class="dv-st" id="dvSt"><div class="dv-wait" role="status"><i class="loader-spin"></i>${escapeHtml(note || "Preparing the document\u2026")}</div></div>
    <div class="dv-zm" id="dvZm" hidden><button type="button" onclick="docZoom(1/1.35)" aria-label="Smaller">\u2212</button><button type="button" onclick="docZoom(0)" aria-label="Fit the width">\u2922</button><button type="button" onclick="docZoom(1.35)" aria-label="Larger">+</button></div>`;
  const V = _dv = {el, st:el.querySelector("#dvSt"), prev:document.activeElement, title0:document.title, pushed, w:800, z:0, html:"", f:null, print:null, asked:false};
  // what is under it cannot be reached by a tap, the keyboard or a screen reader
  V.under = [...document.body.children].filter(x => x.id !== "toast" && x.tagName !== "SCRIPT" && !x.classList.contains("ui-dlg-wrap") && !x.inert);
  V.under.forEach(x => { x.inert = true; });
  document.body.appendChild(el); document.body.classList.add("dv-lock");
  if(!V.pushed) try{ history.pushState({dv:1}, ""); V.pushed = true; }catch(e){}
  try{ el.querySelector(".dv-ib").focus({preventScroll:true}); }catch(e){}
  return V;
}
// The finished document. `V` is what docOpen gave: closed meanwhile, nothing shows.
function docShow(V, html, o){
  if(!V || V !== _dv) return false;
  const q = o || {};
  if(q.w) V.w = q.w;
  V.html = html;
  const m = /<title>([\s\S]*?)<\/title>/i.exec(html), name = m ? _xlText(m[1]) : "";
  if(name){
    // the phone and the computer offer the page's title as the PDF's file name
    try{ document.title = name; }catch(e){}
    V.el.querySelector("#dvT").textContent = name; V.el.setAttribute("aria-label", name);
  }
  const f = V.f = document.createElement("iframe");
  f.className = "dv-f"; f.title = name || "Document"; f.srcdoc = html;
  f.addEventListener("load", () => _dvReady(V));
  V.st.appendChild(f);
  _dvFit(V);
  return true;
}
function _dvReady(V){
  if(V !== _dv || V.ready) return;
  const w = V.f.contentWindow, d = V.f.contentDocument;
  if(!w || !d || d.URL === "about:blank") return;          // the empty frame before the document is in
  V.ready = true;
  try{ V.print = w.print.bind(w); V.frame = docFramePrints(w); }catch(e){ V.print = null; V.frame = false; }
  // The document's own Print and Close buttons (they stay on report.html) act as the viewer's.
  try{ w.print = () => docPrint(); w.close = () => docClose(); }catch(e){}
  // For the screen only, so the paper is not touched: the width it is read at.
  try{ const s = d.createElement("style"); s.media = "screen"; s.textContent = `html{min-width:${V.w}px;background:#fff}.actions button,.actions br{display:none}`; d.head.appendChild(s); }catch(e){}
  try{
    d.addEventListener("keydown", _dvKey, true);
    menuGuard(d);      // v382: a long press on the document marks its words, and raises no browser menu beside them
    d.addEventListener("click", e => {
      const a = e.target && e.target.closest && e.target.closest("a[href]"); if(!a) return;
      const h = a.getAttribute("href");
      if(h[0] === "#"){ e.preventDefault(); const t = h.length > 1 && (d.getElementById(h.slice(1)) || d.getElementsByName(h.slice(1))[0]); if(t) t.scrollIntoView(); }
      else if(/^https?:/i.test(h)){ e.preventDefault(); window.open(h, "_blank", "noopener"); }
    }, true);
    _dvPinch(V, w, d);
  }catch(e){}
  const wait = V.st.querySelector(".dv-wait"); if(wait) wait.remove();
  ["dvPage", "dvPr"].forEach(id => { const b = V.el.querySelector("#" + id); if(b) b.disabled = false; });
  _dvFit(V);
  // Printing is asked for once by itself; the button asks again.
  if(V.frame && !V.asked){ V.asked = true; setTimeout(() => { if(V === _dv) docPrint(); }, 300); }
}
function docPrint(){
  const V = _dv; if(!V || !V.ready) return;
  if(!V.frame || !V.print) return docPage();
  try{ V.f.contentWindow.focus(); V.print(); }catch(e){ docPage(); }
}
function docPage(){
  const V = _dv; if(!V || !V.html) return;
  _dvDocs.set(String(++_dvN), V.html);
  while(_dvDocs.size > 4) _dvDocs.delete(_dvDocs.keys().next().value);
  if(!window.open("report.html#" + _dvN, "_blank")) toast("\u26A0 The browser blocked the page \u2014 allow pop-ups for Gir\u00EAk, then tap \u2197 again", 6000);
}
function _dvDrop(){
  const V = _dv; if(!V) return; _dv = null;
  try{ document.title = V.title0; }catch(e){}
  V.under.forEach(x => { x.inert = false; });
  V.el.remove(); document.body.classList.remove("dv-lock");
  try{ if(V.prev && V.prev !== document.body && document.contains(V.prev)) V.prev.focus({preventScroll:true}); }catch(e){}
}
function docClose(fromBack){
  const V = _dv; if(!V) return;
  _dvDrop();
  if(V.pushed && fromBack !== true){ try{ if(history.state && history.state.dv){ const n = _dvSkip = Date.now(); setTimeout(() => { if(_dvSkip === n) _dvSkip = 0; }, 900); history.back(); } }catch(e){} }
}
// Loaded before the drawing editor and the sheets of 67-home.js, so this one
// hears Back first: with a document open, Back closes the document and no more.
window.addEventListener("popstate", e => {
  if(_dvSkip){ _dvSkip = 0; e.stopImmediatePropagation(); return; }
  if(!_dv) return;
  e.stopImmediatePropagation(); docClose(true);
});
function _dvKey(e){
  if(!_dv || document.querySelector(".ui-dlg-wrap.in")) return;
  if(e.key === "Escape"){ e.preventDefault(); docClose(); }
  // The browser's own Ctrl+P would print the app with a piece of the document in it.
  else if((e.ctrlKey || e.metaKey) && !e.altKey && String(e.key).toLowerCase() === "p"){ e.preventDefault(); docPrint(); }
  e.stopPropagation();                          // never a shortcut of the screen underneath
}
window.addEventListener("keydown", _dvKey, true);
window.addEventListener("resize", () => { if(_dv && _dv.f) _dvFit(_dv, _dv.own ? _dv.z : 0); });
// The frame is laid out V.w wide (about the paper's width) and drawn smaller on a
// phone, as the browser did with the old window. z = 0 fits it to the screen.
function _dvFit(V, z){
  const W = V.st.clientWidth || innerWidth, H = V.st.clientHeight || innerHeight, fit = Math.min(1, W / V.w);
  V.own = !!z && z > fit * 1.01;                // the reader's own size, kept when the screen turns
  V.z = V.own ? Math.min(3, z) : fit;
  const s = V.f.style; s.width = W / V.z + "px"; s.height = H / V.z + "px"; s.transform = V.z === 1 ? "" : `scale(${V.z})`;
  const b = V.el.querySelector("#dvZm"); if(b) b.hidden = fit >= 1 || !V.ready;
}
function docZoom(k, at){
  const V = _dv; if(!V || !V.ready) return;
  const w = V.f.contentWindow, z0 = V.z, p = at || {x:V.st.clientWidth / 2, y:V.st.clientHeight / 2}, x = w.scrollX + p.x / z0, y = w.scrollY + p.y / z0;
  _dvFit(V, k ? z0 * k : 0);
  w.scrollTo(x - p.x / V.z, y - p.y / V.z);
}
// Two fingers on the document: the page itself does not zoom in this app.
function _dvPinch(V, w, d){
  let P = null;
  const two = e => { const a = e.touches[0], b = e.touches[1]; return {d:Math.hypot(a.screenX - b.screenX, a.screenY - b.screenY) || 1, x:(a.screenX + b.screenX) / 2, y:(a.screenY + b.screenY) / 2, cx:(a.clientX + b.clientX) / 2, cy:(a.clientY + b.clientY) / 2}; };
  d.addEventListener("touchstart", e => { if(e.touches.length !== 2){ P = null; return; } const t = two(e); P = {t, z:V.z, x:w.scrollX + t.cx, y:w.scrollY + t.cy, px:t.cx * V.z, py:t.cy * V.z}; }, {passive:true});
  d.addEventListener("touchmove", e => {
    if(!P || e.touches.length !== 2 || V !== _dv) return;
    if(e.cancelable) e.preventDefault();
    const t = two(e); _dvFit(V, P.z * t.d / P.t.d);
    w.scrollTo(P.x - (P.px + t.x - P.t.x) / V.z, P.y - (P.py + t.y - P.t.y) / V.z);
  }, {passive:false});
  d.addEventListener("touchend", e => { if(e.touches.length < 2) P = null; }, {passive:true});
}
Object.assign(window, {docOpen, docShow, docClose, docPrint, docPage, docPageHTML, docZoom});
// The phone closed the browser with a document open: Girêk starts again without
// it, so its step in the history goes too, or the next Back would do nothing.
window.addEventListener("load", () => setTimeout(() => { try{ if(!_dv && history.state && history.state.dv) history.back(); }catch(e){} }, 0));
// A link to another site, in a note or a description, opens beside Girêk. In
// place of it, it took the app away and left Chrome's address bar in its stead.
document.addEventListener("click", e => {
  const a = !e.defaultPrevented && e.target && e.target.closest && e.target.closest("a[href]");
  if(a && !a.target && !a.hasAttribute("download") && !a.isContentEditable && /^https?:$/.test(a.protocol) && a.origin !== location.origin){ a.target = "_blank"; a.rel = "noopener"; }
});

// v342: screens whose button says PDF and nothing else, and screens that offer
// PDF or Word only. The format is one setting for the whole app, so after Excel
// or Word was chosen on another screen "Export PDF" here gave that file instead.
const RPT_PDF_ONLY = ["HR_REPORT","DAILY_LOG","PERIOD_REPORT","DASHBOARD","ASSET_REPORT","CLIENT_REPORT","ADVANCES_REGISTER"];
const RPT_NO_EXCEL = ["QUOTATION","VARIATION","INVOICE","COST_REPORT","TECHNICAL_REPORT"];
function _rptFormatFor(reportType){
  const f = window._rptFormat || "pdf";
  return RPT_PDF_ONLY.includes(reportType) || (f === "excel" && RPT_NO_EXCEL.includes(reportType)) ? "pdf" : f;
}
// v347: when no file came out (the Excel library is not on this phone yet, or
// Word failed) the person has been told why. The report then stops here: the
// screens that asked for it said "ready!" over that message.
function _rptTold(){ return Object.assign(new Error("report not made"), {told:true}); }
window.addEventListener("unhandledrejection", e => { if(e.reason && e.reason.told) e.preventDefault(); });
// v347: one export at a time from a button. While Word or Excel waited for its
// number a second tap took another one and made a second file.
const _rptBusy = {};
function oneReportWrap(names){
  (names || []).forEach(n => {
    const f = window[n];
    if(typeof f !== "function" || f._oneRpt) return;
    const w = function(...a){
      if(_rptBusy[n] && Date.now() - _rptBusy[n] < 60000){ toast("Still preparing it \u2014 one moment"); return Promise.resolve(); }
      _rptBusy[n] = Date.now();
      let r; try{ r = f.apply(this, a); }catch(e){ delete _rptBusy[n]; throw e; }
      return Promise.resolve(r).catch(e => { if(!(e && e.told)) throw e; }).finally(() => { delete _rptBusy[n]; });
    };
    w._oneRpt = true; w._orig = f; window[n] = w;
  });
}
window.oneReportWrap = oneReportWrap;
// v349: the closing strip of a report could go to a new page by itself, so that the last page of a Daily Log held
// nothing else. The browser does not take rows of a table along with what follows it, so the page does: the strip
// stands with the last rows (or the last photos, the last lines) in one block that is not broken.
// v370: a row moved down to it keeps its own direction too: the note of the last entry, in Arabic, was printed from the left with its words out of order; and the strip is not bold in a table that ends in a total.
const RPT_TAIL = `(function(){try{
var f=document.querySelector(".rf"),b=document.querySelector(".rb");if(!f||!b||b.contains(f))return;
var last=function(x){var c=x.lastElementChild;while(c&&(/^(SCRIPT|STYLE|BR)$/.test(c.tagName)||c.classList.contains("no-print")||!c.offsetHeight))c=c.previousElementSibling;return c;};
var c=last(b);if(c&&c.tagName==="DIV"&&/(^| )phg/.test(c.className))c=last(c);if(!c||b.offsetHeight<300)return;
var set=function(){f.style.margin="24px -26px -18px";};
if(c.tagName==="TABLE"&&c.rows.length>3&&!c.querySelector("table")){
var tf=c.tFoot,g=tf||document.createElement("tbody"),R=[].slice.call(c.rows).filter(function(r){return r.parentNode.tagName!=="THEAD"&&r.parentNode!==tf}).slice(tf?-1:-2),n=0,i;
var k=c.rows[c.rows.length-1].cells;for(i=0;i<k.length;i++)n+=k[i].colSpan;
var P=["background-color","color","font-size","font-weight","line-height","padding","border-top","border-bottom","border-left","border-right","text-align","unicode-bidi","vertical-align"];
R.forEach(function(r){[r].concat([].slice.call(r.cells)).forEach(function(q){var s=getComputedStyle(q),v=P.map(function(p){return s.getPropertyValue(p)});q._v=v;});});
R.slice().reverse().forEach(function(r){g.insertBefore(r,g.firstChild);[r].concat([].slice.call(r.cells)).forEach(function(q){P.forEach(function(p,j){q.style.setProperty(p,q._v[j])});});});
if(!tf)c.appendChild(g);g.style.breakInside="avoid";
var t=document.createElement("tr"),d=document.createElement("td");d.colSpan=n;t.style.background="none";d.style.cssText="padding:0;border:0;background:none;font-weight:400";t.appendChild(d);g.appendChild(t);d.appendChild(f);f.style.margin="24px 0 0";
}else if(c.offsetHeight<430){var w=document.createElement("div");w.style.breakInside="avoid";c.parentNode.insertBefore(w,c);w.appendChild(c);w.appendChild(f);set();}
}catch(e){}})()`;
function rptTail(html){ const i = html.lastIndexOf("</body>"); return i < 0 ? html : html.slice(0, i) + "<script>" + RPT_TAIL + "<\/script>" + html.slice(i); }
async function openReportPDF(reportType, periodLabel, bodyHTML, meta){
  const fmt = _rptFormatFor(reportType);
  if(fmt === "excel" && !await needLib("XLSX","Excel export")) throw _rptTold();   // v347: asked before a number is taken
  // v344: the document opens inside the app, before its number is taken. (v342
  // opened a window here for the same reason: a blocked one had already used the
  // number.) The viewer cannot be blocked, so there is nothing left to refuse.
  const dv = fmt === "pdf" ? docOpen(String(reportType||"Report").replace(/_/g," "), "Preparing the report\u2026") : null;
  try{
  // A hand-typed number is used verbatim and does NOT consume the automatic
  // sequence, so overriding one document never leaves a gap in the app's own
  // numbering. It is still logged, so the document remains traceable.
  const manual = String(_refOvHere()).trim();
  let refNo;
  if(manual){
    refNo = manual;
    window._refOverride = "";                       // single use, as documented
    try{
      const {db, collection, addDoc} = window.__fb;
      addDoc(collection(db,"reportLog"), {
        refNo, reportType, prefix:(window.REF_PREFIX&&window.REF_PREFIX[reportType])||"",
        manual:true,
        exportedBy:(state.user&&state.user.email)||"",
        exportedByName:(state.profile&&(state.profile.name||state.profile.employeeName))||"",
        period:_refPeriod(reportType, {period:periodLabel}),
        project:(meta&&meta.project)?String(meta.project).trim():"",
        client:(meta&&meta.client)?String(meta.client).trim():"",
        at:new Date().toISOString(),
      }).catch(()=>{});
    }catch(e){}
  }else if(meta && String(meta.ref||"").trim()){
    // v342: a quotation, an invoice, a variation or a claim already has its own
    // number. Printing it used to take the next one of the series, so invoice
    // INV-2026-0001 came out as INV-2026-0002, and again as 0003 on a reprint.
    refNo = String(meta.ref).trim();
    try{
      const {db, collection, addDoc} = window.__fb;
      addDoc(collection(db,"reportLog"), {
        refNo, reportType, prefix:(window.REF_PREFIX&&window.REF_PREFIX[reportType])||"", reprint:true,
        exportedBy:(state.user&&state.user.email)||"",
        exportedByName:(state.profile&&(state.profile.name||state.profile.employeeName))||"",
        period:_refPeriod(reportType, {period:periodLabel}),
        project:String(meta.project||"").trim(), client:String(meta.client||"").trim(),
        at:new Date().toISOString(),
      }).catch(()=>{});
    }catch(e){}
  }else{
    refNo = await generateRefNo(reportType, Object.assign({}, meta, {period:periodLabel||""}));
  }
  // v282: nothing empty prints — empty columns leave every format (PDF, Word, Excel).
  bodyHTML = reportPruneCols(bodyHTML);
  const ident = (meta && (meta.ident || meta.project)) ? String(meta.ident || meta.project).trim() : "";   // v341
  // v342: printing is asked for once, below. Most bodies also carried their own
  // print script, so the print dialog came up a second time after it was closed.
  bodyHTML = bodyHTML.replace(/<script\b[^>]*>(?:(?!<\/script>)[\s\S])*?window\.print\(\)(?:(?!<\/script>)[\s\S])*?<\/script>/gi, "");
  const html=buildReportHTML(escapeHtml(refNo),reportType,escapeHtml(periodLabel||""),bodyHTML,ident);
  if(fmt==="word"){ if(!downloadReportWord(refNo,reportType,html,periodLabel,ident)) throw _rptTold(); return; }
  if(fmt==="excel"){ if(!await downloadReportExcel(refNo,reportType,bodyHTML,periodLabel)) throw _rptTold(); return; }
  docShow(dv, rptTail(html));                                 // v344: printing is asked for once, there
  }catch(e){ if(dv && dv === _dv) docClose(); throw e; }
}

// ═══════════════════════════════════════════════════════════════════════
//  EXCEL EXPORT (v238)
// ═══════════════════════════════════════════════════════════════════════
//  A report body is HTML, and a spreadsheet is rows of cells, so the two do
//  not map perfectly. What DOES map is the part a client actually wants in
//  Excel: the tables — checklists, readings, itemised findings — which they
//  filter, sort and re-total themselves. Everything else (headings, prose,
//  signature blocks) is carried across as labelled rows so the document still
//  reads as one piece rather than a pile of loose tables.
//
//  Signatures are deliberately NOT drawn: an image pasted into a spreadsheet
//  is not evidence of anything, and this library cannot embed one. The names
//  and roles are written instead, with a blank line to sign by hand.
function _xlText(html){
  return String(html||"")
    .replace(/<br\s*\/?>/gi, " ")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/gi, " ").replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<").replace(/&gt;/gi, ">").replace(/&quot;/gi, '"')
    .replace(/&#8209;|\u2011/g, "-").replace(/&#x([0-9a-f]+);/gi, (m,h)=>String.fromCodePoint(parseInt(h,16))).replace(/&#(\d+);/g, (m,d)=>String.fromCodePoint(+d))
    .replace(/\s+/g, " ").trim();
}

// Pull every <table> out of a report body, as arrays of rows of plain text.
function _xlRowsOf(tb){
    const rows=[];
    (tb.match(/<tr[\s\S]*?<\/tr>/gi)||[]).forEach(tr=>{
      const cells=[];
      (tr.match(/<t[hd][\s\S]*?<\/t[hd]>/gi)||[]).forEach(td=>{
        const span=/colspan\s*=\s*["']?(\d+)/i.exec(td);
        cells.push(_xlText(td));
        // A merged cell occupies several columns; pad so the ones after it
        // still line up with the header above them.
        for(let k=1;k<(span?+span[1]:1);k++) cells.push("");
      });
      // A header row is one whose cells are <th>.
      if(cells.some(x=>x!=="")) rows.push({cells, head:/<th[\s>]/i.test(tr)});
    });
    return rows;
}
function _xlTablesFrom(html){
  const out=[];
  (String(html||"").match(/<table[\s\S]*?<\/table>/gi)||[]).forEach(tb=>{
    const rows=_xlRowsOf(tb);
    if(rows.length) out.push(rows);
  });
  return out;
}

// ═══ EXCEL FINISH (v282) ═══════════════════════════════════════════════
// Every workbook the app hands out is saved through xlSave. A sheet that says
// where its header row is (ws["!girek"] = {head, last}, 0-based) — or whose
// one header row can be recognised (three or more filled, coloured text
// cells) — gets: the header frozen while scrolling, a filter on it, the header
// repeated on every printed page, and number formats read from the column
// names (IQD and per diem #,##0 · USD #,##0.00 · decimal hours 0.00), never
// over a format a cell already has. Every sheet prints one page wide,
// landscape past six columns. The library cannot write frozen panes or page
// setup, so those are added to the sheet XML after it writes; if anything at
// all goes wrong, the plain save runs instead — a spreadsheet always arrives.
const _XL_NUMFMT = [
  [/\(decimal\)/i, "0.00"],
  [/\bIQD\b|per\s*diem/i, "#,##0"],
  [/\bUSD\b|\(\$\)|US\$/i, "#,##0.00"],
];
function _xlHeadRows(ws, R){
  const E = XLSX.utils, out = [];
  for(let r = R.s.r; r <= Math.min(R.e.r, R.s.r + 400); r++){
    let n = 0, ok = true;
    for(let c = R.s.c; c <= R.e.c; c++){
      const cell = ws[E.encode_cell({r, c})];
      if(!cell || cell.v == null || cell.v === "") continue;
      n++;
      const fill = cell.s && cell.s.fill, fg = fill && fill.fgColor && fill.fgColor.rgb;
      if(cell.t !== "s" || !fg){ ok = false; break; }
    }
    if(ok && n >= 3) out.push(r);
  }
  return out;
}
function _xlFinish(wb){
  if(!wb || !wb.SheetNames || typeof XLSX === "undefined" || !XLSX.CFB || !XLSX.utils) return null;
  if(typeof TextEncoder === "undefined" || typeof TextDecoder === "undefined") return null;
  const E = XLSX.utils, plan = [];
  const names = ((wb.Workbook && wb.Workbook.Names) || []).filter(n => !/^_xlnm\.Print_Titles$/i.test(String(n.Name || "")));
  wb.SheetNames.forEach((sn, i) => {
    const ws = wb.Sheets[sn], p = {freeze:0, landscape:false};
    plan[i] = p;
    if(!ws || !ws["!ref"]) return;
    const R = E.decode_range(ws["!ref"]);
    p.landscape = (R.e.c - R.s.c + 1) > 6;
    if(!ws["!margins"]) ws["!margins"] = {left:0.35, right:0.35, top:0.5, bottom:0.5, header:0.25, footer:0.25};
    let meta = ws["!girek"];
    if(!meta){ const hs = _xlHeadRows(ws, R); if(hs.length === 1) meta = {head:hs[0]}; }
    if(!meta || meta.head == null) return;
    const head = meta.head;
    let last = meta.last != null ? meta.last : R.e.r;
    if(meta.last == null){
      const c0 = ws[E.encode_cell({r:last, c:R.s.c})];
      if(c0 && /^(grand\s+)?total\b/i.test(String(c0.v || ""))) last--;
    }
    if(last <= head) return;
    for(let c = R.s.c; c <= R.e.c; c++){
      const h = ws[E.encode_cell({r:head, c})];
      const hit = _XL_NUMFMT.find(([re]) => re.test(h ? String(h.v == null ? "" : h.v) : ""));
      if(!hit) continue;
      for(let r = head + 1; r <= R.e.r; r++){
        const cell = ws[E.encode_cell({r, c})];
        if(cell && cell.t === "n" && !cell.z && !(cell.s && cell.s.numFmt)) cell.z = hit[1];
      }
    }
    if(!ws["!autofilter"]) ws["!autofilter"] = {ref:E.encode_range({s:{r:head, c:R.s.c}, e:{r:last, c:R.e.c}})};
    // Freeze only a short top: a banner of a few lines and the header. A
    // header far down the sheet would pin half the screen.
    if(head <= 6){
      p.freeze = head + 1;
      names.push({Name:"_xlnm.Print_Titles", Ref:`'${String(sn).replace(/'/g, "''")}'!$${head + 1}:$${head + 1}`, Sheet:i});
    }
  });
  wb.Workbook = wb.Workbook || {};
  wb.Workbook.Names = names;
  const raw = XLSX.write(wb, {bookType:"xlsx", type:"array"});
  const z = XLSX.CFB.read(new Uint8Array(raw), {type:"array"});
  const dec = new TextDecoder("utf-8"), enc = new TextEncoder();
  plan.forEach((p, i) => {
    const k = z.FullPaths.findIndex(fp => fp.endsWith(`/xl/worksheets/sheet${i + 1}.xml`));
    if(k < 0) return;
    const e = z.FileIndex[k];
    let x = dec.decode(e.content);
    if(/<sheetPr\b[^>]*\/>/.test(x)) x = x.replace(/<sheetPr\b([^>]*)\/>/, '<sheetPr$1><pageSetUpPr fitToPage="1"/></sheetPr>');
    else if(/<sheetPr\b/.test(x)) x = x.replace(/<\/sheetPr>/, '<pageSetUpPr fitToPage="1"/></sheetPr>');
    else x = x.replace(/(<worksheet\b[^>]*>)/, '$1<sheetPr><pageSetUpPr fitToPage="1"/></sheetPr>');
    if(p.freeze > 0) x = x.replace(/<sheetView\b([^>]*)\/>/, `<sheetView$1><pane ySplit="${p.freeze}" topLeftCell="A${p.freeze + 1}" activePane="bottomLeft" state="frozen"/><selection pane="bottomLeft" activeCell="A${p.freeze + 1}" sqref="A${p.freeze + 1}"/></sheetView>`);
    x = x.replace(/(<pageMargins\b[^>]*\/>)/, `$1<pageSetup paperSize="9" orientation="${p.landscape ? "landscape" : "portrait"}" fitToWidth="1" fitToHeight="0"/>`);
    const b = enc.encode(x);
    e.content = b; e.size = b.length;
  });
  const zz = XLSX.CFB.write(z, {fileType:"zip", type:"array", compression:true});
  return zz instanceof Uint8Array ? zz : new Uint8Array(zz);
}
function _xlDownload(bytes, filename){
  const blob = new Blob([bytes], {type:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"});
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = filename; a.rel = "noopener"; a.style.display = "none";
  document.body.appendChild(a); a.click();
  setTimeout(() => { try{ URL.revokeObjectURL(url); a.remove(); }catch(e){} }, 4000);
}
function xlSave(wb, filename){
  let bytes = null;
  try{ bytes = _xlFinish(wb); }catch(e){ bytes = null; try{ console.warn("Excel finishing skipped:", e && e.message); }catch(_){} }
  if(bytes){ try{ _xlDownload(bytes, filename); return; }catch(e){} }
  XLSX.writeFile(wb, filename);
}
Object.assign(window, {xlSave});

// v342: a report body as spreadsheet rows, in document order:
// {k:"section"|"subsection"|"header"|"row"|"text"|"gap", cells}.
function _xlDocRows(html){
  const root=new DOMParser().parseFromString("<div id='_x'>"+String(html||"")+"</div>","text/html").getElementById("_x");
  const out=[]; if(!root) return out;
  root.querySelectorAll("script,style,svg,.no-print").forEach(n=>n.remove());
  // v348: a photo with a comment leaves a line of its own, "Photo 3" and the comment
  root.querySelectorAll(".phx").forEach(x=>{ const t=x.querySelector(".phtx"), b=x.querySelector(".pht b"); if(!t) return x.remove();
    const n=x.ownerDocument.createElement("div"); n.className="xl-ph"; n.setAttribute("data-n", b?b.textContent:""); n.textContent=_phTextOf(t); x.replaceWith(n); });
  // A picture cannot go into the sheet, so its frame and its "Photo 3" go too.
  root.querySelectorAll("img").forEach(im=>{ const b=im.closest("td,th") ? null : im.closest("div");
    if(b && b!==root && !b.querySelector("table") && b.textContent.trim().length<160) b.remove(); else im.remove(); });
  root.querySelectorAll("br").forEach(b=>b.replaceWith("\n"));
  // Blocks inside a cell and the parts of a flex line stand apart on paper; "Area" over "Tower A" read "AreaTower A" here.
  root.querySelectorAll("td>div,td>p,th>div,[style*='display:flex']>span").forEach(n=>n.after("\n"));
  const clean=t=>String(t||"").replace(/\u2011/g,"-").replace(/[ \t\u00a0]+/g," ").replace(/ *\n */g,"\n").replace(/\n{2,}/g,"\n").trim();
  const one=n=>clean(n.textContent).replace(/\n/g," ");
  const BLOCK=/^(DIV|P|H[1-6]|UL|OL|LI|TABLE|BLOCKQUOTE|SECTION|HR|PRE)$/;
  const add=(k,cells)=>{ if(cells.some(c=>c!=="")) out.push({k,cells}); };
  // A coloured band with a short line in it is a heading in every generator.
  const band=el=>{ const s=el.style; return !!(s && s.background && /^(#fff(fff)?|white|rgb\(255, ?255, ?255\))$/i.test(s.color||"") && one(el).length<90); };
  const table=t=>{
    [...t.rows].forEach(tr=>{                       // its own rows only; a table inside a cell stays text in that cell
      const cells=[];
      [...tr.cells].forEach(td=>{ cells.push(td.querySelector("table") ? [...td.querySelectorAll("tr")].map(r=>[...r.cells].map(one).filter(Boolean).join(" \u00b7 ")).filter(Boolean).join("; ") : one(td));
        for(let k=1;k<(td.colSpan||1);k++) cells.push(""); });
      add(tr.querySelector("th") ? "header" : "row", cells);
    });
    out.push({k:"gap",cells:[]});
  };
  const walk=el=>{
    let buf="";
    const flush=()=>{ const t=clean(buf); buf=""; if(t) add("text",[t]); };
    el.childNodes.forEach(n=>{
      if(n.nodeType===3){ buf+=n.nodeValue; return; }
      if(n.nodeType!==1) return;
      const c=n.classList;
      if(n.tagName==="TABLE"){ flush(); table(n); return; }
      if(c.contains("ksec")){ flush(); add("section",[one(n.querySelector("h3")||n)]); return; }
      if(c.contains("ksub")){ flush(); add("subsection",[one(n)]); return; }
      if(c.contains("phg")){ flush(); walk(n); if(n.querySelector(".xl-ph")) out.push({k:"gap",cells:[]}); return; }
      if(c.contains("xl-ph")){ flush(); add("photo",[n.getAttribute("data-n")||"Photo", clean(n.textContent)]); return; }
      if(c.contains("kr") || c.contains("kpi-grid")){
        flush();
        n.querySelectorAll(".kc,.kpi").forEach(k=>add("row",[".kl,.kpi-label",".kv,.kpi-val",".ks,.kpi-sub"].map(q=>{ const x=k.querySelector(q); return x?one(x):""; })));
        out.push({k:"gap",cells:[]}); return;
      }
      if(n.tagName==="LI"){ flush(); if(n.querySelector("table,li")) walk(n); else add("text",["\u2022 "+one(n)]); return; }
      if(BLOCK.test(n.tagName) || n.querySelector("table,.ksec,div,p,li")){
        flush();
        if(band(n)) add("section",[one(n)]);
        else if(/^H[1-6]$/.test(n.tagName)) add("subsection",[one(n)]);
        else walk(n);
        return;
      }
      buf+=n.textContent;
    });
    flush();
  };
  walk(root);
  return out;
}
// v370: a figure in a report's Excel is a number. Every cell was text, so a quantity, a
// price or a length could not be added up or sorted, which is what the sheet is for.
// Only what is written as a plain figure, and it shows as it was written (1,150.50).
// A number that names something (serial, phone, order, code) stays text, and so do
// 0077, 01, 8:30, 45% and an amount with its currency.
const _XL_NAMES = /^#|serial|s\/n|\bsn\b|phone|mobile|tel\b|\bcode|\bref\b|reference|\bno\.?$|\bnumber\b|\bid\b|\bp\.?o\.?\b|contract$|certificate|manifest|receipt|model|\brev|version|\bip\b|\btag\b|title|\bname|^project$|drawing|remark|note|description|criteria|expected/i;
function _xlFigure(t){
  const s = String(t == null ? "" : t).trim().replace(/^\u2212/, "-");
  if(!/^-?(?:0|[1-9]\d{0,2}(?:,\d{3})+|[1-9]\d*)(?:\.\d+)?$/.test(s) || s.replace(/\D/g, "").length > 11) return null;
  const dec = (s.split(".")[1] || "").length;
  return {v:Number(s.replace(/,/g, "")), z:(s.includes(",") ? "#,##0" : "0") + (dec ? "." + "0".repeat(dec) : "")};
}
async function downloadReportExcel(refNo, reportType, bodyHTML, periodLabel){
  if(!await needLib("XLSX","Excel export")) return;
  if(typeof XLSX==="undefined") return toast("Spreadsheet engine not loaded \u2014 reconnect and try again");
  try{
    const A=[], rowMap={}, cellMap={};
    const title=(typeof REF_TYPE_LABEL!=="undefined" && REF_TYPE_LABEL[String(refNo).split("-")[0]])||String(reportType||"Report").replace(/_/g," ");
    A.push([(typeof xlBrandName==="function")?xlBrandName():"EJAF TECHNOLOGY"]); rowMap[0]="title";
    A.push([title]);                                   rowMap[1]="subtitle";
    A.push([`${refNo||""}${periodLabel?"  \u00b7  "+periodLabel:""}`]); rowMap[2]="subtitle";
    A.push([]);

    // v342: everything the document says goes across in its own order — headings,
    // written sections, figures and tables. Only the tables used to, so a Project
    // or Progress report opened in Excel without its headings or a word of its
    // written sections, and a table inside a cell lost the rows that followed it.
    const text={}, figs=[]; let hdr=null;             // row -> written text, laid across the sheet below
    _xlDocRows(bodyHTML).forEach(x=>{
      if(x.k==="gap"){ hdr=null; if(A[A.length-1].length) A.push([]); return; }
      if(x.k==="header") hdr=x.cells;
      if(x.k==="row") x.cells.forEach((c,i)=>{ const f=i||hdr ? _xlFigure(c) : null; if(f && !_XL_NAMES.test((hdr ? hdr[i] : x.cells[0])||"")) figs.push([A.length,i,f]); });   // v370
      if(x.k==="photo"){ rowMap[A.length]="cell"; cellMap[A.length+",0"]="label"; text[A.length]=2; }   // v348
      else if(x.k!=="row") rowMap[A.length]=x.k==="text"?"cell":x.k;
      if(x.k==="text") text[A.length]=1;
      A.push(x.cells);
    });
    if(A.length<5){
      A.push(["This report has no tabular section \u2014 the PDF carries its full layout."]);
      rowMap[A.length-1]="note";
    }

    const widest=Math.max(A.reduce((m,r)=>Math.max(m,r.length),1), Object.values(text).includes(2)?5:1);
    const ws=XLSX.utils.aoa_to_sheet(A);
    ws["!cols"]=Array.from({length:widest},(_,i)=>({wch:i===0?34:16}));
    ws["!merges"]=[0,1,2].map(r=>({s:{r,c:0},e:{r,c:Math.max(widest-1,1)}}));
    // Written text runs across the table's width, in a row high enough to read it.
    const ht=[{hpt:26},{hpt:18},{hpt:16}], across=34+16*(Math.max(widest,2)-1);
    Object.keys(text).forEach(k=>{ const r=+k, c0=text[k]-1, wide=c0?across-34:across;      // v348: the comment of a photo starts in the second column
      ws["!merges"].push({s:{r,c:c0},e:{r,c:Math.max(widest-1,1)}});
      ht[r]={hpt:Math.min(400, 14*String(A[r][c0]).split("\n").reduce((n,l)=>n+Math.max(1,Math.ceil(l.length/wide)),0)+4)}; });
    for(let r=0;r<ht.length;r++) if(!ht[r]) ht[r]={};
    if(typeof xlDress==="function") xlDress(ws,{rows:rowMap, cells:cellMap, rowsHt:ht});
    figs.forEach(([r,c,f])=>{ const x=ws[XLSX.utils.encode_cell({r,c})]; if(!x) return;                     // v370
      x.t="n"; x.v=f.v; delete x.w; x.s={...(x.s||{}), numFmt:f.z, alignment:{...((x.s||{}).alignment||{}), horizontal:"right"}}; });
    Object.keys(text).forEach(k=>{ if(text[k]!==2) return; const c=ws[XLSX.utils.encode_cell({r:+k,c:1})];   // v348: Arabic from the right
      if(c && c.s && textIsRtl(A[k][1])) c.s={...c.s, alignment:{...(c.s.alignment||{}), horizontal:"right", readingOrder:2}}; });

    const wb=XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Report");
    const safe=(s)=>String(s||"").replace(/[^A-Za-z0-9._-]+/g,"_").slice(0,40);
    xlSave(wb, `${safe(refNo||reportType)}.xlsx`);
    toast("Excel exported \u2713");
    return true;
  }catch(e){ console.error(e); toast("Excel export failed: "+e.message); }
}
Object.assign(window,{downloadReportExcel, _xlDocRows, _xlTablesFrom, _xlRowsOf, _xlText});

// ═══════════════════════════════════════════════════════════════════════
//  WORD EXPORT — a document built FOR Word, not a print page shoved into it.
//  Word's HTML engine is essentially Word-2003: it understands tables and
//  inline styles, and silently drops flexbox, grid, gradients, position:fixed
//  and inline SVG (flattening <text> nodes into stray words). So the shell is
//  rebuilt with tables + inline styles and a PNG mark, and the report body is
//  translated the same way before it goes in.
// ═══════════════════════════════════════════════════════════════════════
const W_NAVY="#03308B", W_GOLD="#C9A84C", W_INK="#1B2A44", W_MUTE="#6B7B8F", W_LINE="#C9D3E4";

// Translate the shared body markup into constructs Word actually honours.
// Done on a real DOM, not with regexes — nested <div> structures cannot be
// matched reliably by pattern, and a half-converted card is worse than none.
// Width and height of an embedded PNG or JPEG, read from its first bytes.
function _imgDims(src){
  try{
    const b=atob(String(src||"").split(",")[1].slice(0,87380)), at=i=>b.charCodeAt(i), u2=i=>at(i)*256+at(i+1);
    if(at(0)===0x89) return [u2(16)*65536+u2(18), u2(20)*65536+u2(22)];
    if(at(0)!==0xFF || at(1)!==0xD8) return null;
    for(let i=2; i<b.length-9; i+=2+u2(i+2)){
      if(at(i)!==0xFF) return null;
      const m=at(i+1);
      if(m>=0xC0 && m<=0xCF && m!==0xC4 && m!==0xC8 && m!==0xCC) return [u2(i+7), u2(i+5)];
    }
  }catch(e){}
  return null;
}
function _wordifyBody(html){
  const doc = new DOMParser().parseFromString("<div id='_wroot'>"+html+"</div>", "text/html");
  const root = doc.getElementById("_wroot");
  const txt  = (el,cls)=>{ const n=el.querySelector("."+cls); return n?n.textContent.trim():""; };

  root.querySelectorAll("script, svg, .no-print").forEach(n=>n.remove());

  // ── v348: photos → a table, two or three to a row; a row is never cut in two ──
  const phText=el=>{ if(!el) return ""; const b=el.querySelector("b"), t=el.querySelector(".phtx"), side=r=>r?"right":"left", r0=el.getAttribute("dir")==="rtl";
    return `<p dir="${r0?"rtl":"ltr"}" style="margin:3pt 0 0;font:bold 8pt Calibri;color:${W_NAVY};text-align:${side(r0)}">${b?escapeHtml(b.textContent):""}</p>`
      + (t ? _phTextOf(t).split("\n").map(l=>{ const r=l.trim()?textIsRtl(l):r0; return `<p dir="${r?"rtl":"ltr"}" style="margin:0;font:9pt Calibri;color:${W_INK};text-align:${side(r)}">${escapeHtml(l)||"&nbsp;"}</p>`; }).join("") : ""); };
  const phBox=(im,W,H)=>{ if(!im) return ""; const src=im.getAttribute("src")||"", d=_imgDims(src), k=d?Math.min(W/d[0],H/d[1]):0;
    return `<img data-ph="1" src="${escapeHtml(src)}" width="${d?Math.max(1,Math.round(d[0]*k)):W}"${d?` height="${Math.max(1,Math.round(d[1]*k))}"`:""}>`; };
  root.querySelectorAll(".phg").forEach(g=>{
    const per=g.classList.contains("phg2")?2:3, W=per===2?300:196, H=per===2?225:147, w=Math.floor(100/per);
    const t=doc.createElement("table");
    t.setAttribute("width","100%"); t.setAttribute("cellpadding","5"); t.setAttribute("cellspacing","0"); t.setAttribute("style","border-collapse:collapse;margin:4pt 0 8pt");
    t.innerHTML=[...g.querySelectorAll(".phr")].map(r=>{ const c=[...r.querySelectorAll(".phx")].map(x=>`<td width="${w}%" style="border:1px solid ${W_LINE};padding:5pt;vertical-align:top"><p align="center" style="margin:0;text-align:center;page-break-after:avoid">${phBox(x.querySelector("img"),W,H)}</p>${phText(x.querySelector(".pht"))}</td>`);
      while(c.length<per) c.push(`<td width="${w}%" style="padding:5pt">&nbsp;</td>`);
      return `<tr style="page-break-inside:avoid">${c.join("")}</tr>`; }).join("");
    const k=g.querySelector(".phk"), hd=k?[...k.childNodes].filter(n=>!(n.classList&&n.classList.contains("phr"))):[];
    g.replaceWith(...hd, t);
  });
  root.querySelectorAll(".phw").forEach(x=>{ const d=doc.createElement("div"); d.setAttribute("style","margin:0 0 10pt"); d.innerHTML=`<p align="center" style="margin:0;text-align:center;page-break-after:avoid">${phBox(x.querySelector("img"),640,Math.max(420,800-17*[...x.querySelectorAll(".phtx p")].reduce((a,p)=>a+Math.max(1,Math.ceil(p.textContent.length/110)),0)))}</p>${phText(x.querySelector(".pht"))}`; x.replaceWith(d); });

  // ── section heading → full-width banded row ──
  root.querySelectorAll(".ksec").forEach(sec=>{
    const badge=txt(sec,"kbad"), h=sec.querySelector("h3");
    const t=doc.createElement("table");
    t.setAttribute("width","100%"); t.setAttribute("cellpadding","0"); t.setAttribute("cellspacing","0");
    t.setAttribute("style","margin:15pt 0 6pt;border-collapse:collapse");
    t.innerHTML=`<tr>
      <td width="30" style="background:${W_NAVY};color:${W_GOLD};font:bold 9pt Calibri;text-align:center;padding:5pt 0">${badge||"&#9642;"}</td>
      <td style="padding:5pt 9pt;background:#EEF3FB;font:bold 12pt Calibri;color:${W_NAVY}">${h?h.innerHTML:""}</td>
    </tr>`;
    sec.replaceWith(t);
  });

  // ── KPI card row → one table row of equal cells ──
  root.querySelectorAll(".kr").forEach(row=>{
    const cards=[...row.querySelectorAll(".kc")];
    if(!cards.length){ row.remove(); return; }
    const w=Math.floor(100/cards.length);
    const cells=cards.map(c=>`<td width="${w}%" style="border:1px solid ${W_LINE};padding:9pt;vertical-align:top">
        <div style="font:bold 7.5pt Calibri;color:${W_MUTE};text-transform:uppercase;letter-spacing:.5pt">${escapeHtml(txt(c,"kl"))}</div>
        <div style="font:bold 18pt Calibri;color:${W_NAVY};margin:3pt 0 1pt">${escapeHtml(txt(c,"kv"))}</div>
        <div style="font:8pt Calibri;color:${W_MUTE}">${escapeHtml(txt(c,"ks"))}</div></td>`).join("");
    const t=doc.createElement("table");
    t.setAttribute("width","100%"); t.setAttribute("cellpadding","0"); t.setAttribute("cellspacing","0");
    t.setAttribute("style","margin:6pt 0;border-collapse:collapse");
    t.innerHTML=`<tr>${cells}</tr>`;
    row.replaceWith(t);
  });

  // ── data tables get real Word borders and a navy header band ──
  root.querySelectorAll("table").forEach(t=>{
    if(t.getAttribute("cellpadding")) return;      // already converted above
    t.setAttribute("width","100%"); t.setAttribute("cellpadding","5"); t.setAttribute("cellspacing","0");
    t.setAttribute("border","1"); t.setAttribute("bordercolor",W_LINE);
    t.setAttribute("style","border-collapse:collapse;font:9.5pt Calibri;margin:5pt 0");
    t.querySelectorAll("th").forEach(th=>th.setAttribute("style",
      `background:${W_NAVY};color:#FFFFFF;font:bold 9pt Calibri;padding:6pt;text-align:left`));
    t.querySelectorAll("td").forEach(td=>{
      const s=td.getAttribute("style")||"";
      td.setAttribute("style", s+";padding:5pt;border:1px solid "+W_LINE);
    });
  });

  root.querySelectorAll("img").forEach(im=>{
    // Word ignores CSS sizes on pictures and drops them in at their natural
    // size (a phone photo fills the page). A picture the report sized in
    // pixels keeps that width as an attribute, which Word does honour; the
    // height follows the picture's own proportions.
    const m=/(?:^|;)\s*width\s*:\s*(\d+(?:\.\d+)?)px/i.exec(im.getAttribute("style")||"");
    if(m && !im.getAttribute("width")) im.setAttribute("width", String(Math.min(Math.round(+m[1]), 640)));
    // v342: a signature and a drawing are sized by max-width / max-height only, so
    // a signature drawn on a phone came out wider than the page. Same limits, in
    // the attributes Word reads.
    if(!im.getAttribute("width")){
      const lim=k=>{ const x=new RegExp("max-"+k+"\\s*:\\s*(\\d+(?:\\.\\d+)?)px","i").exec(im.getAttribute("style")||""); return x?+x[1]:0; };
      const d=_imgDims(im.getAttribute("src")), W=Math.min(lim("width")||640, 640), H=lim("height")||900;
      if(d){ const k=Math.min(1, W/d[0], H/d[1]); im.setAttribute("width",String(Math.max(1,Math.round(d[0]*k)))); im.setAttribute("height",String(Math.max(1,Math.round(d[1]*k)))); }
      else if(lim("width")) im.setAttribute("width",String(W));
    }
    if(im.getAttribute("data-ph")){ im.removeAttribute("data-ph"); return; }                   // v348: a photo has its size already
    im.setAttribute("style","max-width:225px;border:1px solid "+W_LINE+";margin:4pt 6pt 4pt 0");
  });
  // v347: Word does not keep the line breaks of typed text (white-space:pre-wrap):
  // the numbered terms of a quotation ran on as one paragraph.
  root.querySelectorAll("[style*='pre-wrap']").forEach(n=>[...n.childNodes].forEach(t=>{
    if(t.nodeType!==3 || !t.nodeValue.includes("\n")) return;
    t.replaceWith(...t.nodeValue.split("\n").flatMap((l,i)=>i ? [doc.createElement("br"), l] : [l]));
  }));
  // v347: on paper each paragraph finds its own direction (unicode-bidi:plaintext).
  // Word knows no such rule and set an Arabic or Kurdish note from left to right:
  // with an English word or a number in it the sentence read in the wrong order.
  const rtl=_RTL_FIRST, blk="p,li,td,th,h2,h3,h4,blockquote,div";
  root.querySelectorAll(blk).forEach(n=>{
    if(n.querySelector(blk+",table") || n.closest("[dir]") || !rtl.test(n.textContent)) return;
    const own=n.getAttribute("style")||"", side=/text-align/.test(own) ? "" : ";text-align:right";
    if(/^T[DH]$/.test(n.tagName)){ const q=doc.createElement("p"); q.setAttribute("dir","rtl"); q.setAttribute("style","margin:0"+side); q.append(...n.childNodes); n.append(q); }
    else{ n.setAttribute("dir","rtl"); if(side) n.setAttribute("style", own+side); }
  });
  // neutralise anything Word cannot lay out
  root.querySelectorAll("[style*='display:flex'],[style*='display: flex']").forEach(n=>{
    n.setAttribute("style",(n.getAttribute("style")||"").replace(/display:\s*flex/gi,"display:block"));
  });
  return root.innerHTML;
}

function downloadReportWord(refNo, reportType, html, periodLabel, ident){
  try{
    const body = _wordifyBody((html.match(/<div class="rb">([\s\S]*)<\/div>\s*<div class="rf">/i)||[,""])[1] || html);
    const user = escapeHtml((state.profile && (state.profile.name||state.profile.employeeName)) || (state.user&&state.user.email) || "");
    const file = `EJAF_${reportType}_${String(refNo).replace(/[\\\/:*?"<>|]+/g,"-")}.doc`;   // v342: a typed number may hold \ or /
    refNo = escapeHtml(refNo); periodLabel = escapeHtml(periodLabel||"");
    const now  = new Date();
    const dt   = now.toLocaleDateString("en-GB",{day:"2-digit",month:"long",year:"numeric"});
    const title= reportType.replace(/_/g," ");

    const header = `<table width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse">
      <tr>
        <td width="66" style="background:${W_NAVY};padding:10pt 0 10pt 10pt;vertical-align:middle">
          <img src="${EJAF_LOGO_PNG}" width="56" height="56" alt="EJAF Technology"/>
        </td>
        <td style="background:${W_NAVY};padding:10pt 12pt;vertical-align:middle">
          <div style="font:bold 15pt Calibri;color:#FFFFFF;letter-spacing:.6pt;text-transform:uppercase">${title}</div>
          ${xlBrandSubtitle() ? `<div style="font:8.5pt Calibri;color:#B9C9E6;margin-top:3pt">${escapeHtml(xlBrandSubtitle())}</div>` : ""}
        </td>
        <td width="215" style="background:${W_NAVY};padding:10pt 12pt;text-align:right;vertical-align:middle">
          <div style="font:bold 11pt Calibri;color:${W_GOLD}">${refNo}</div>
          <div style="font:8pt Calibri;color:#B9C9E6;margin-top:3pt">Issued: ${dt}<br/>${_rptPerWord(reportType)}: ${_rptPeriodHTML(periodLabel)||"&#8212;"}<br/>By: ${user}</div>
        </td>
      </tr>
      <tr><td colspan="3" style="background:${W_GOLD};font-size:0;line-height:0;height:3pt">&nbsp;</td></tr>
    </table>${(() => { const I = ident && typeof prjIdent === "function" ? prjIdent(ident) : null; if(!I) return "";   // v341
      return `<table width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;margin-top:8pt"><tr>
        <td width="6" style="background:${I.color}">&nbsp;</td>${I.logo ? `<td width="62" style="padding:4pt 6pt;vertical-align:middle"><img src="${I.logo}" height="40" alt=""/></td>` : ""}
        <td style="padding:4pt 8pt;vertical-align:middle"><div style="font:7.5pt Calibri;color:${W_MUTE}">PROJECT</div><div style="font:bold 12pt Calibri;color:${W_INK}">${escapeHtml(I.name)}</div></td></tr></table>`; })()}`;

    const footer = `<table width="100%" cellpadding="0" cellspacing="0" style="margin-top:20pt;border-top:1px solid ${W_LINE}">
      <tr>
        <td style="font:7.5pt Calibri;color:${W_MUTE};padding-top:6pt">${brandFooterLeft()}</td>
        <td style="font:7.5pt Calibri;color:${W_MUTE};padding-top:6pt;text-align:right">${(function(){ const b=brandCfg();
          const r=(b.showFooterRight && String(b.footerRight||"").trim()) ? escapeHtml(String(b.footerRight).trim()) : "";
          return r ? `${r} &#183; ${refNo}` : refNo; })()}</td>
      </tr></table>`;

    const doc = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40">
<head><meta charset="utf-8"><title>${title} ${refNo}</title>
<!--[if gte mso 9]><xml><w:WordDocument><w:View>Print</w:View><w:Zoom>100</w:Zoom><w:DoNotOptimizeForBrowser/></w:WordDocument></xml><![endif]-->
<style>
  @page WordSection1{size:21cm 29.7cm;margin:1.5cm 1.4cm 1.5cm 1.4cm;mso-header-margin:.8cm;mso-footer-margin:.8cm}
  div.WordSection1{page:WordSection1}
  body{font-family:Calibri,Arial,sans-serif;font-size:10.5pt;color:${W_INK}}
  table{border-collapse:collapse}
  td,th{vertical-align:top}
  h3{font-size:12pt;color:${W_NAVY};margin:0}
  p{margin:4pt 0}
</style></head>
<body><div class="WordSection1">${header}${body}${footer}</div></body></html>`;

    const blob=new Blob(["\ufeff",doc],{type:"application/msword"});
    const url=URL.createObjectURL(blob);
    const a=document.createElement("a");
    a.href=url; a.download=file;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(()=>URL.revokeObjectURL(url),4000);
    toast("📝 Word file downloaded ✓");
    return true;
  }catch(err){ console.error(err); toast("Word export failed: "+err.message); }
}
window.downloadReportWord=downloadReportWord;

// A PDF / Word chooser to sit beside any Generate button
// `withExcel` is passed only by screens that actually have a spreadsheet
// generator. Offering Excel on an inspection certificate would be a promise the
// engine cannot keep, so the third button appears only where it is real.
function rptFormatToggle(withExcel){
  if(withExcel){
    const f=window._rptFormat||"pdf";
    const B=(id,lb,bg,fg)=>`<button class="btn btn-sm ${f===id?"":"btn-secondary"}" style="${f===id?`background:${bg};color:${fg};border:none;`:""}flex:1;font-weight:700" onclick="window._rptFormat='${id}';render()">${lb}</button>`;
    return `<div style="display:flex;gap:6px;margin-bottom:9px">
      ${B("pdf","\u{1F4C4} PDF","var(--acc,#C9A84C)","var(--acc-on,#1B3A6B)")}
      ${B("excel","\u{1F4CA} Excel","#1B7A43","#fff")}
      ${B("word","\u{1F4DD} Word","var(--t2E5FA3,#2E5FA3)","#fff")}
    </div>`;
  }
  const w=window._rptFormat==="word";
  return `<div style="display:flex;gap:6px;margin-bottom:9px">
    <button class="btn btn-sm ${w?"btn-secondary":""}" style="${w?"":"background:var(--acc,#C9A84C);color:var(--acc-on,#1B3A6B);border:none;"}flex:1;font-weight:700" onclick="window._rptFormat='pdf';render()">📄 PDF</button>
    <button class="btn btn-sm ${w?"":"btn-secondary"}" style="${w?"background:var(--t2E5FA3,#2E5FA3);color:#fff;border:none;":""}flex:1;font-weight:700" onclick="window._rptFormat='word';render()">📝 Word</button>
  </div>`;
}
window.rptFormatToggle=rptFormatToggle;

// Label and icon for whichever format is selected, so a button never says
// "PDF" while Excel is the active choice.
function _fmtName(){ const f=window._rptFormat||"pdf";
  return f==="excel"?"Excel":f==="word"?"Word":"PDF"; }
function _fmtIcon(){ const f=window._rptFormat||"pdf";
  return f==="excel"?"\u{1F4CA}":f==="word"?"\u{1F4DD}":"\u{1F4C4}"; }
Object.assign(window,{_fmtName,_fmtIcon});

// ═══════════════════════════════════════════════════════════════════════
//  EXPORTS (Excel CSV + PDF)
// ═══════════════════════════════════════════════════════════════════════
// Work-items block for branded PDFs: one row per JOB with its status journey
function workItemsReportHTML(rows,badge){
  if(typeof buildWorkItems!=="function") return "";
  const wis=buildWorkItems(rows||[]);
  if(!wis.length) return "";
  const open=wis.filter(w=>!w.closed).length;
  return `<div class="ksec"><span class="kbad">${badge||"WI"}</span><h3>Work Items — ${wis.length} job(s), ${open} still open</h3></div>
  <table><thead><tr><th>Work item</th><th>Scope</th><th>Status journey</th><th>Current</th><th>Visits</th><th>Hours</th></tr></thead>
  <tbody>${wis.map(w=>`<tr>
    <td><strong>${escapeHtml(w.title)}</strong><br><span style="font-size:8pt;color:#888">${fmtDate(w.firstDate)}${w.visits>1?` → ${fmtDate(w.lastDate)}`:""}</span></td>
    <td style="font-size:8.5pt">${escapeHtml(w.scopeLabel)}</td>
    <td style="font-size:8.5pt">${w.timeline.map(t=>escapeHtml(t.status)).join(" → ")}</td>
    <td style="font-size:8.5pt;font-weight:700;color:${w.closed?"#2E7D32":"#E65100"}">${escapeHtml(w.status)}</td>
    <td>${w.visits}</td><td>${fmtHM(w.hours)}</td></tr>`).join("")}</tbody></table>`;
}
window.workItemsReportHTML=workItemsReportHTML;

function csvEscape(v){
  if(v==null) return "";
  const s=String(v);
  if(s.includes(",")||s.includes("\"")||s.includes("\n")) return `"${s.replace(/"/g,'""')}"`;
  return s;
}

function downloadFile(filename, content, mime){
  const blob=new Blob([content],{type:mime});
  const url=URL.createObjectURL(blob);
  const a=document.createElement("a");
  a.href=url; a.download=filename;
  document.body.appendChild(a); a.click();
  setTimeout(()=>{document.body.removeChild(a);URL.revokeObjectURL(url);},100);
}

// ═══════════════════════════════════════════════════════════════════════
//  DAILY LOG EXPORT — PDF & EXCEL
// ═══════════════════════════════════════════════════════════════════════
// ═══ DAILY LOG: THE PHOTOS IN THE PDF, WHEN ASKED FOR (v348) ═══════════════
// The Daily Log's PDF is a list, and printed none of its photos. A tick beside the
// button adds them at the end: under each entry's number its photos, each with its
// comment. A day with several projects or codes is saved as an entry for each, so
// each prints its own. A team's entries that share the same photos print them once.
// An entry holds a small copy of a photo, the full one is read when it is needed
// (61). Up to DL_PH_SHARP photos the full ones are read, and made no larger than
// paper needs; above that the small copies are printed, so that a month's report
// does not read a hundred megabytes on a phone. DL_PH_MAX is what one file may hold.
const DL_PH_SHARP = 60, DL_PH_MAX = 600;
const _dlPhKey = p => { const s = _phSrcOf(p); return ((p && p.pid) || s.length + s.slice(-48)) + "|" + phCap(p); };
// [{rows, photos}] in the order of the rows given
function dlPhotoGroups(rows){
  const by = new Map();
  (rows || []).forEach(r => {
    const ph = (r.resolutionImages || []).filter(p => _phSrcOf(p)); if(!ph.length) return;
    const k = [r.date, r.projectCode, projectList(r).join("|"), placeList(r, "area").join("|"), placeList(r, "site").join("|"), ...ph.map(_dlPhKey)].join("\u0001"), g = by.get(k);
    if(g) g.rows.push(r); else by.set(k, {rows:[r], photos:ph});
  });
  return [...by.values()];
}
// The pictures as they are printed, a few at a time: the full one made smaller, or the
// small copy where the full one cannot be read now. `stop` ends it between two.
async function dlPhotosReady(groups, step, stop){
  const all = new Map(); groups.forEach(g => g.photos.forEach(p => { const k = p.pid || _phSrcOf(p); if(!all.has(k)) all.set(k, p); }));
  const list = [...all], sharp = groups.reduce((a, g) => a + g.photos.length, 0) <= DL_PH_SHARP, out = new Map(); let at = 0, done = 0, small = 0, bad = 0;
  const wait = (p, ms) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error("slow")), ms))]);
  const one = async ([k, p]) => {
    let d = _phSrcOf(p);
    if(p.pid && sharp && typeof phFull === "function"){ let full = ""; if(bad < 4) try{ full = await wait(phFull(p), 15000); }catch(e){} if(full){ d = full; bad = 0; } else { small++; bad++; } }      // four in a row: no signal, so the rest do not wait for it
    if(d.length > 90 * 1024 && typeof phThumb === "function") try{ const t = await wait(phThumb(d, sharp ? 760 : 420, sharp ? 0.7 : 0.62), 15000); if(t && t.length < d.length) d = t; }catch(e){}
    out.set(k, d); if(step) step(++done, list.length);
  };
  const run = async () => { while(at < list.length && !(stop && stop())) await one(list[at++]); };
  await Promise.all([run(), run(), run()]);
  return {get:p => out.get(p.pid || _phSrcOf(p)) || _phSrcOf(p), small, n:list.length, sharp};
}
function dlPhotosHTML(groups, get, no){
  const n = groups.reduce((a, g) => a + g.photos.length, 0), T = t => `<bdi>${escapeHtml(t)}</bdi>`; if(!n) return "";
  return groups.map((g, i) => { const r = g.rows[0], nos = g.rows.map(x => x.entryNo ? "#" + formatEntryNo(x.entryNo) : "").filter(Boolean).join(", ");
    const who = [...new Set(g.rows.map(x => String(x.employee || "").trim()).filter(Boolean))], where = [projectList(r), placeList(r, "area"), placeList(r, "site")].map(L => L.join(", ")).filter(Boolean);
    const head = `<div class="phh">${nos ? `<b>${nos}</b>` : ""}${[fmtDate(r.date), who.join(", "), where.join(" \u203A "), r.projectCode ? "Code " + r.projectCode : ""].filter(Boolean).map(T).join('<i>\u00B7</i>')}</div>`;
    return rptPhotosHTML(g.photos.map(p => ({data:get ? get(p) : _phSrcOf(p), caption:phCap(p)})), (i ? "" : `<div class="ksec"><span class="kbad">${no || "05"}</span><h3>Photos and Comments (${n})</h3></div>`) + head, {max:12}); }).join("");      // one size through the list, three to a row, unless a comment is very long
}
// What the tick says under itself: how many there are, and how they will be printed
function dlPhotosNote(rows){
  const g = dlPhotoGroups(rows), n = g.reduce((a, x) => a + x.photos.length, 0), e = g.reduce((a, x) => a + x.rows.length, 0), s = (k, w, W) => k + " " + (k === 1 ? w : W);
  return {n, over:n > DL_PH_MAX, text:!n ? "No photos in these entries." : n > DL_PH_MAX ? `${n} photos are too many for one file (up to ${DL_PH_MAX}). Choose a shorter period.`
    : `${s(n, "photo", "photos")} in ${s(e, "entry", "entries")}, at the end of the PDF.` + (n > DL_PH_SHARP ? ` Over ${DL_PH_SHARP} they are printed from their small copies, to keep the file light. A shorter period prints them sharp.` : "")};
}
window._dlPdfPhotos = false;
window.dlPdfPhotosSet = function(on){ window._dlPdfPhotos = !!on; };
Object.assign(window, {dlPhotoGroups, dlPhotosReady, dlPhotosHTML, dlPhotosNote});

async function exportDailyPDF(){
  if(!canSeeReports()) return toast("Access denied");
  const period = getPeriod();
  // Use the UNIFIED global filters + the local "# Entry" filter
  const filterENo = dailyEntryNo ? Number(dailyEntryNo) : null;
  const rows = apprFilter(applyReportFilters(visibleRows(state.daily)))
    .filter(r => {
      if(filterENo !== null && Number(r.entryNo||0) !== filterENo) return false;
      return true;
    })
    .sort((a,b) => {
      const d = (a.date||"").localeCompare(b.date||"");
      return d !== 0 ? d : (a.entryNo||0) - (b.entryNo||0);
    });
  if(!rows.length) return toast("Nothing to report for this period and these filters");   // v342: an empty report took a number and printed empty tables

  // v348: the photos, only when the tick is on; closing the document while they are read stops it, and no number is taken
  let photoHTML = "", fromSmall = 0;
  if(window._dlPdfPhotos){
    const nt = dlPhotosNote(rows); if(nt.over) return toast("\u26a0 " + nt.text, 7000);
    if(nt.n){
      const V = docOpen("Daily Log", "Preparing the photos\u2026");
      try{
        const P = await dlPhotosReady(dlPhotoGroups(rows), (k, n) => { const w = V && V.st && V.st.querySelector(".dv-wait"); if(w && w.lastChild) w.lastChild.textContent = `Preparing the photos\u2026 ${k} of ${n}`; }, () => V !== _dv);
        if(V !== _dv) return;
        photoHTML = dlPhotosHTML(dlPhotoGroups(rows), P.get, "05"); fromSmall = P.small;
      }catch(e){ if(V === _dv) docClose(); throw e; }
    }
  }

  const totalHrs = rows.reduce((s,r)=>s+Number(r.duration||0),0);
  const depts    = [...new Set(rows.map(r=>r.dept).filter(Boolean))];
  const emps     = [...new Set(rows.map(r=>r.employee).filter(Boolean))];

  // Dept summary
  const deptRows = dailyByDept(rows).map(([n,dh,dc])=>`<tr><td><span style="background:${deptColor(n)}22;color:${deptColor(n)};padding:2px 8px;border-radius:12px;font-weight:700;font-size:8.5pt">${escapeHtml(n)}</span></td>
      <td style="color:${deptColor(n)};font-weight:700">${fmtHM(dh)}</td><td>${dc}</td></tr>`).join('');   // v347: also a deleted department, and none

  // Emp summary
  const empSummaryRows = emps.map(e=>{
    const eh = rows.filter(r=>r.employee===e).reduce((s,r)=>s+Number(r.duration||0),0);
    const ec = rows.filter(r=>r.employee===e).length;
    return `<tr><td><strong style="color:#03308B">${employeeBadge(e)}</strong></td>
      <td style="color:#03308B;font-weight:700">${fmtHM(eh)}</td><td>${ec}</td></tr>`;
  }).join('');

  // Main entries table
  const entryRows = rows.map(r=>`<tr>
    <td style="text-align:center;font-weight:700;color:#03308B;background:#f0f4ff">${r.entryNo ? formatEntryNo(r.entryNo) : '—'}</td>
    <td>${fmtDate(r.date)}</td>
    <td style="font-size:8.5pt;color:#555;white-space:nowrap">${r.start&&r.end?`${r.start}–${r.end}`:'—'}</td>
    <td><strong style="color:#03308B">${escapeHtml(r.employee||'')}</strong></td>
    <td>${escapeHtml(r.project||'')}${(r.area||r.site)?`<br><span style="font-size:8pt;color:#1565C0">${r.area?`🗺️ ${escapeHtml(r.area)}`:''}${r.site?` · 📍 ${escapeHtml(r.site)}`:''}</span>`:''}${(r.taskCategory||r.taskStatus||r.workType)?`<br><span style="font-size:8pt;color:#6A1B9A">${r.taskCategory?escapeHtml(r.taskCategory):''}${r.taskSubcategory?'›'+escapeHtml(r.taskSubcategory):''}${r.taskStatus?` · ${escapeHtml(r.taskStatus)}`:''}${r.workType?` · ${escapeHtml(r.workType)}`:''}</span>`:''}</td>
    <td><span style="background:${deptColor(r.dept)}22;color:${deptColor(r.dept)};padding:2px 7px;border-radius:8px;font-size:8.5pt;font-weight:700">${escapeHtml(r.dept||'')}</span></td>
    <td>${r.location?`<span style="background:#E3F2FD;color:#1565C0;padding:2px 7px;border-radius:8px;font-size:8.5pt">📍 ${escapeHtml(r.location)}</span>`:'—'}${r.gpsLat?` <a href="${gpsMapLink(r.gpsLat,r.gpsLng)}" style="font-size:8pt;color:#2E7D32;font-weight:700;text-decoration:none">🛰️ Map</a>`:r.gpsDenied?` <span style="font-size:8pt;color:#C62828">🚫 GPS</span>`:''}</td>
    <td style="color:#2E7D32;font-weight:700">${fmtHM(r.duration)}</td>
    <td style="font-size:8.5pt;color:#555;max-width:120px;word-break:break-word">${escapeHtml((r.resolutionText||'').slice(0,80))}${(r.resolutionText||'').length>80?'…':''}</td>
  </tr>`).join('');

  const bodyHTML = `
    <div class="actions no-print" style="padding:10px;background:#FFF8E1;border:1px solid #FFE082;border-radius:8px;margin-bottom:14px;text-align:center;font-size:13px;color:#7F6000">
      📄 Choose <strong>"Save as PDF"</strong> in the print dialog
      <br><br>
      <button onclick="window.print()" style="background:#03308B;color:#C9A84C;border:none;padding:10px 24px;border-radius:8px;font-weight:700;cursor:pointer;font-size:13px">🖨️ Print / Save as PDF</button>
      <button onclick="window.close()" style="background:#888;color:white;border:none;padding:10px 20px;border-radius:8px;font-weight:700;cursor:pointer;font-size:13px;margin-left:6px">Close</button>
    </div>
    <div class="ksec"><span class="kbad">01</span><h3>Executive Summary${reportFilterLabel()?' — '+escapeHtml(reportFilterLabel()):''}</h3></div>
    <div class="kr">
      <div class="kc kb"><div class="kl">Total Hours</div><div class="kv">${fmtHM(totalHrs)}</div><div class="ks">${rows.length} entries</div></div>
      <div class="kc kg"><div class="kl">Employees</div><div class="kv">${emps.length}</div><div class="ks">active</div></div>
      <div class="kc ko"><div class="kl">Departments</div><div class="kv">${depts.length}</div><div class="ks">covered</div></div>
    </div>
    <div class="ksec"><span class="kbad">02</span><h3>Department Breakdown</h3></div>
    <table><thead><tr><th>Department</th><th>Hours</th><th>Entries</th></tr></thead><tbody>${deptRows||'<tr><td colspan="3" style="text-align:center;color:#888">No data</td></tr>'}</tbody></table>
    <div class="ksec"><span class="kbad">03</span><h3>Employee Summary</h3></div>
    <table><thead><tr><th>Employee</th><th>Hours</th><th>Entries</th></tr></thead><tbody>${empSummaryRows||'<tr><td colspan="3" style="text-align:center;color:#888">No data</td></tr>'}</tbody></table>
    <div class="ksec"><span class="kbad">04</span><h3>Daily Entries Detail</h3></div>
    <table>
      <thead><tr><th style="width:44px">#</th><th>Date</th><th>Time</th><th>Employee</th><th>Project</th><th>Dept</th><th>Location</th><th>Hours</th><th>Resolution Summary</th></tr></thead>
      <tbody>${entryRows||'<tr><td colspan="9" style="text-align:center;color:#888">No entries</td></tr>'}</tbody>
      <tfoot><tr><td colspan="7"><strong>GRAND TOTAL</strong></td><td style="color:#C9A84C;font-weight:700">${fmtHM(totalHrs)}</td><td>${rows.length} entries</td></tr></tfoot>
    </table>
    ${photoHTML}
    <script>setTimeout(()=>window.print(),500)<\/script>`;

  const activeFilters = [reportFilterLabel(), filterENo ? `Entry #${String(filterENo).padStart(3,'0')}` : ""].filter(Boolean).join(" · ");
  await openReportPDF("DAILY_LOG", activeFilters ? `${period} · ${activeFilters}` : period, bodyHTML, {ident:typeof prjOnly==="function"?prjOnly(rows):""});
  toast(fromSmall ? `Daily Log PDF ready. ${fromSmall === 1 ? "One photo is" : fromSmall + " photos are"} printed from the small copy: the full one could not be read now.` : "Daily Log PDF ready!", fromSmall ? 6000 : undefined);
}
window.exportDailyPDF = exportDailyPDF;

async function exportDailyExcel(){
  if(!await needLib("XLSX","Excel export")) return;
  if(!canSeeReports()) return toast("Access denied");
  if(typeof XLSX === 'undefined') return toast('Excel library not loaded');
  try{
    const {db, doc, setDoc} = window.__fb;
    const period = getPeriod();
    const filterENo = dailyEntryNo ? Number(dailyEntryNo) : null;
    const rows = apprFilter(applyReportFilters(visibleRows(state.daily)))
      .filter(r => {
        if(filterENo !== null && Number(r.entryNo||0) !== filterENo) return false;
        return true;
      })
      .sort((a,b)=>{
        const d=(a.date||"").localeCompare(b.date||"");
        return d!==0?d:(a.entryNo||0)-(b.entryNo||0);
      });
    if(!rows.length) return toast("Nothing to report for this period and these filters");   // v342
    const refNo = await generateRefNo('EXCEL_DAILY', {period:rptPeriodLabel()});

    const wb = XLSX.utils.book_new();
    const COLORS = {
      navy:"03308B", gold:"C9A84C", green:"2E7D32",
      white:"FFFFFF", bgAlt:"F0F4FF", textDark:"1A1A2E"
    };
    const titleSt = {font:{bold:true,sz:16,color:{rgb:COLORS.gold}},fill:{fgColor:{rgb:COLORS.navy}},alignment:{horizontal:"center"}};
    const subSt   = {font:{italic:true,sz:10,color:{rgb:"6B7B8F"}},alignment:{horizontal:"center"}};
    const hdSt    = {font:{bold:true,sz:10,color:{rgb:COLORS.white}},fill:{fgColor:{rgb:COLORS.navy}},alignment:{horizontal:"center"}};
    const setC    = (ws,addr,val,st)=>{ ws[addr]={v:val,t:typeof val==='number'?'n':'s'}; if(st) ws[addr].s=st; };
    const setM    = (ws,r)=>{ if(!ws['!merges'])ws['!merges']=[]; ws['!merges'].push(r); };

    // ── SHEET 1: Summary ──
    const ws1 = {};
    setC(ws1,'A1',`EJAF Technology — Daily Work Log  |  Ref: ${refNo}`,titleSt);
    setM(ws1,{s:{r:0,c:0},e:{r:0,c:6}});
    setC(ws1,'A2',`Period: ${period}${reportFilterLabel()?' · '+reportFilterLabel():''}  |  Generated: ${new Date().toLocaleString('en-GB')}`,subSt);
    setM(ws1,{s:{r:1,c:0},e:{r:1,c:13}});
    setC(ws1,'A4','#',hdSt); setC(ws1,'B4','Date',hdSt); setC(ws1,'C4','Time',hdSt);
    setC(ws1,'D4','Employee',hdSt); setC(ws1,'E4','Project',hdSt); setC(ws1,'F4','Area',hdSt);
    setC(ws1,'G4','Site',hdSt); setC(ws1,'H4','Work Type',hdSt); setC(ws1,'I4','Status',hdSt);
    setC(ws1,'J4','Category',hdSt); setC(ws1,'K4','Subcategory',hdSt); setC(ws1,'L4','Department',hdSt);
    setC(ws1,'M4','Location',hdSt); setC(ws1,'N4','Hours',hdSt); setC(ws1,'O4','GPS',hdSt);
    rows.forEach((r,i)=>{
      const row=5+i; const alt=i%2===1;
      const bg = alt ? COLORS.bgAlt : COLORS.white;
      const cellSt = {font:{sz:10,color:{rgb:COLORS.textDark}},fill:{fgColor:{rgb:bg}}};
      setC(ws1,`A${row}`,r.entryNo?Number(r.entryNo):i+1,{...cellSt,alignment:{horizontal:"center"},font:{sz:10,bold:true,color:{rgb:COLORS.navy}}});
      setC(ws1,`B${row}`,r.date||'',cellSt);
      setC(ws1,`C${row}`,(r.start&&r.end)?`${r.start}–${r.end}`:'',{...cellSt,font:{sz:9,color:{rgb:COLORS.textDark}}});
      setC(ws1,`D${row}`,r.employee||'',cellSt);
      setC(ws1,`E${row}`,r.project||'',cellSt);
      setC(ws1,`F${row}`,r.area||'',cellSt);
      setC(ws1,`G${row}`,r.site||'',cellSt);
      setC(ws1,`H${row}`,r.workType||'',cellSt);
      setC(ws1,`I${row}`,r.taskStatus||'',cellSt);
      setC(ws1,`J${row}`,r.taskCategory||'',cellSt);
      setC(ws1,`K${row}`,r.taskSubcategory||'',cellSt);
      setC(ws1,`L${row}`,r.dept||'',cellSt);
      setC(ws1,`M${row}`,r.location||'',cellSt);
      setC(ws1,`N${row}`,fmtHM(r.duration),{...cellSt,font:{sz:10,bold:true,color:{rgb:"2E7D32"}}});
      setC(ws1,`O${row}`, r.gpsLat ? gpsMapLink(r.gpsLat,r.gpsLng) : (r.gpsDenied?'GPS denied':''), {...cellSt,font:{sz:9,color:{rgb:r.gpsLat?"2E7D32":"C62828"}}});
    });
    const totRow=5+rows.length;
    const totSt={font:{bold:true,sz:11,color:{rgb:COLORS.gold}},fill:{fgColor:{rgb:"0A1628"}}};
    setC(ws1,`A${totRow}`,'TOTAL',totSt); setM(ws1,{s:{r:totRow-1,c:0},e:{r:totRow-1,c:12}});
    setC(ws1,`N${totRow}`,fmtHM(rows.reduce((s,r)=>s+Number(r.duration||0),0)),totSt);
    ws1['!ref']=`A1:O${totRow}`;
    ws1['!cols']=[{wch:8},{wch:12},{wch:14},{wch:20},{wch:22},{wch:16},{wch:18},{wch:13},{wch:13},{wch:14},{wch:20},{wch:14},{wch:14},{wch:10},{wch:34}];
    XLSX.utils.book_append_sheet(wb,ws1,'Daily Log');

    // ── SHEET 2: Department Summary ──
    const ws2={};
    setC(ws2,'A1','Department Summary',titleSt); setM(ws2,{s:{r:0,c:0},e:{r:0,c:2}});
    setC(ws2,'A3','Department',hdSt); setC(ws2,'B3','Hours',hdSt); setC(ws2,'C3','Entries',hdSt);
    let _dn=0;   // v342: the sheet had no range, so it opened empty
    dailyByDept(rows).forEach(([n,dh,dc])=>{   // v347
      const row=4+_dn++;
      setC(ws2,`A${row}`,n,{font:{bold:true,sz:10,color:{rgb:deptColor(n).replace('#','')}}}); 
      setC(ws2,`B${row}`,fmtHM(dh),{font:{sz:10,bold:true,color:{rgb:"2E7D32"}}});
      setC(ws2,`C${row}`,dc,{font:{sz:10}});
    });
    ws2['!ref']=`A1:C${3+_dn}`;
    ws2['!cols']=[{wch:22},{wch:12},{wch:10}];
    XLSX.utils.book_append_sheet(wb,ws2,'By Department');

    xlSave(wb,`EJAF_Daily_Log_${refNo}.xlsx`);
    toast("Daily Log Excel exported ✓");
  } catch(e){
    console.error(e); toast("Excel export failed: "+e.message);
  }
}
window.exportDailyExcel = exportDailyExcel;

// ═══ CHARGED TO — PROJECT › CODE (v281) ═════════════════════════════════
// The table HR costs from: overtime, travel days and per diem (IQD only) for
// each project › code, with the people that make up each line when
// opts.byEmp. "No code" lines are shown, never hidden, so a missing code is
// seen before the money is worked out. Returns "" when there is nothing.
function chargeTableHTML(ot, tr, opts){
  const o = opts || {};
  if(!codeColWanted([...(ot||[]), ...(tr||[])])) return "";
  const top = chargeRows(ot, tr, {project:o.project});
  if(!top.length) return "";
  const kids = o.byEmp ? chargeRows(ot, tr, {project:o.project, byEmp:true}) : [];
  const hm = h => h > 0 ? fmtHM(h) : "\u2014";
  const dd = d => d > 0 ? fmtDays(daysNum(d)) : "\u2014";
  const iq = v => v > 0 ? fmtMoney(v) + " IQD" : "\u2014";
  const code = c => c ? `<strong style="color:#E65100">${escapeHtml(c)}</strong>`
                      : `<span style="color:#C62828;font-style:italic">No code</span>`;
  const R = "text-align:right;white-space:nowrap";
  const G = "background:#FFF7EC;font-weight:700";
  const E = "background:#fff;color:#555;font-size:8.5pt";
  // v282: overtime money, for people who can open Finance, where a rate is set
  const costOn = chargeCostOn(top);
  const cm = x => !costOn ? "" : (x.otCost > 0 ? chargeMoneyText({[x.cur]:x.otCost}) : "\u2014");
  const body = top.map(g => {
    const mine = kids.filter(k => k.project === g.project && k.code === g.code);
    // A line stays on the same page as the first person under it.
    return `<tr${mine.length ? ' style="break-after:avoid;page-break-after:avoid"' : ""}><td style="${G}">${escapeHtml(g.project || "\u2014")} \u203a ${code(g.code)}</td>
      <td style="${G};${R};color:#E65100">${hm(g.otHours)}</td>${costOn ? `<td style="${G};${R};color:#BF360C">${cm(g)}</td>` : ""}
      <td style="${G};${R};color:#2e7d32">${dd(g.trDays)}</td>
      <td style="${G};${R};color:#6A1B9A">${iq(g.perDiem)}</td></tr>`
      + mine.map(k => `<tr><td style="${E};padding-left:24px">${escapeHtml(k.employee || "\u2014")}</td>
      <td style="${E};${R}">${hm(k.otHours)}</td>${costOn ? `<td style="${E};${R}">${cm(k)}</td>` : ""}<td style="${E};${R}">${dd(k.trDays)}</td>
      <td style="${E};${R}">${iq(k.perDiem)}</td></tr>`).join("");
  }).join("");
  const t = top.reduce((a, g) => (a.h += g.otHours, a.d += g.trDays, a.p += g.perDiem, a), {h:0, d:0, p:0});
  const noCode = top.filter(g => !g.code).length;
  // The note keeps to the table (and the heading to the note), so a page never
  // ends on the heading alone. The total is the table's last row rather than a
  // <tfoot>, which print repeats at the foot of every page the table crosses.
  const F = "background:#0a1628;color:#C9A84C;font-weight:700;border-top:2px solid #C9A84C;-webkit-print-color-adjust:exact;print-color-adjust:exact";
  return `<div style="font-size:8.5pt;color:#6B7B8F;margin:2px 0 4px;break-after:avoid;page-break-after:avoid">Overtime, travel days and per diem charged to each project code.
      A trip shared between projects is divided by its allocation.${noCode ? ` <strong style="color:#C62828">${noCode} line${noCode===1?"":"s"} without a code.</strong>` : ""}</div>
    <table><thead><tr><th>Project \u203a Code</th><th style="text-align:right">Overtime</th>${costOn ? `<th style="text-align:right">OT cost</th>` : ""}<th style="text-align:right">Travel days</th><th style="text-align:right">Per diem</th></tr></thead>
    <tbody>${body}
    <tr><td style="${F}">TOTAL</td><td style="${F};${R}">${hm(t.h)}</td>${costOn ? `<td style="${F};${R}">${chargeMoneyText(chargeMoneyByCur(top), "<br>")}</td>` : ""}<td style="${F};${R}">${dd(t.d)}</td><td style="${F};${R}">${iq(t.p)}</td></tr></tbody></table>
    ${costOn ? `<div style="font-size:7.5pt;color:#8A97A8;margin-top:2px">OT cost = hours \u00d7 the project\u2019s hourly cost \u00d7 ${(typeof otRatesDiffer === "function" && otRatesDiffer()) ? `the day\u2019s overtime rate (\u00d7${otMultFor("work")} working days \u00b7 \u00d7${otMultFor("weekend")} weekends \u00b7 \u00d7${otMultFor("holiday")} holidays)` : `the overtime multiplier (\u00d7${(typeof otMultiplier === "function") ? otMultiplier() : 1})`}, in each project\u2019s contract currency \u2014 never added across currencies.</div>` : ""}`;
}
// The same lines for a CSV: one row per project \u203a code \u203a employee.
function chargeCsvLines(ot, tr, opts){
  if(!codeColWanted([...(ot||[]), ...(tr||[])])) return [];
  const rows = chargeRows(ot, tr, {project:(opts||{}).project, byEmp:true});
  if(!rows.length) return [];
  const costOn = chargeCostOn(rows);   // v282
  const out = ["CHARGED TO \u2014 PROJECT \u203a CODE",
    ["Project","Project Code","Employee","Overtime","OT Hours (decimal)"].concat(costOn ? ["OT Cost","OT Cost Currency"] : [], ["Travel Days","Per Diem IQD"]).map(csvEscape).join(",")];
  rows.forEach(r => out.push([r.project || "", r.code || "(no code)", r.employee || "",
    fmtHM(r.otHours), r.otHours ? r.otHours.toFixed(2) : 0].concat(costOn ? [r.otCost > 0 ? Math.round(r.otCost * 100) / 100 : 0, r.otCost > 0 ? r.cur : ""] : [],
    [daysNum(r.trDays), Math.round(r.perDiem)]).map(csvEscape).join(",")));
  return out;
}
window.chargeTableHTML = chargeTableHTML;
window.chargeCsvLines = chargeCsvLines;

function exportCSV(){
  const period=getPeriod().replace(/[^a-z0-9]+/gi,"_");
  const today=(typeof todayStr==="function")?todayStr():new Date().toISOString().split("T")[0];   // v325: business day, not UTC
  const lines=[];

  // BOM for Excel UTF-8 support
  lines.push("Girêk — "+getPeriod());
  lines.push("Exported: "+new Date().toLocaleString());
  lines.push("");

  // Summary
  const s=summary();
  lines.push("STAFF SUMMARY");
  lines.push(["Employee","Enterprise","Security","Ejaf","Total","Overtime","Travel Days","Per Diem IQD"].map(csvEscape).join(","));
  s.forEach(r=>{
    lines.push([r.emp,fmtHM(r.ent),fmtHM(r.sec),fmtHM(r.eja),fmtHM(r.total),fmtHM(r.ot),r.tDays||0,r.pd||0].map(csvEscape).join(","));
  });
  lines.push("");

  // Daily Log
  const dailyRows=applyReportFilters(isHR()?state.daily:state.daily.filter(r=>r.employee===state.profile.employeeName));
  lines.push("DAILY WORK LOG");
  lines.push(["Date","Employee","Project","Project Code","Area","Site","Work Type","Status","Category","Subcategory","Department","Start","End","Duration","Notes"].map(csvEscape).join(","));
  dailyRows.forEach(r=>{
    lines.push([r.date,r.employee,r.project,r.projectCode||"",r.area||"",r.site||"",r.workType||"",r.taskStatus||"",r.taskCategory||"",r.taskSubcategory||"",r.dept,r.start,r.end,fmtHM(r.duration),r.notes||""].map(csvEscape).join(","));
  });
  lines.push("");

  // Overtime
  const otRows=applyReportFilters(isHR()?state.overtime:state.overtime.filter(r=>r.employee===state.profile.employeeName));
  lines.push("OVERTIME LOG");
  lines.push(["Date","Day","Employee","Start","End","Hours","Project","Project Code","Department","Location","Notes"].map(csvEscape).join(","));
  otRows.forEach(r=>{
    lines.push([r.date,otDayText(r)||r.day||"",r.employee,r.start||"",r.end||"",fmtHM(r.hours),r.project||"",recCodeText(r),r.dept||"",r.location||"",r.notes||""].map(csvEscape).join(","));
  });
  lines.push("");

  // Travel
  const trRows=applyReportFilters(isHR()?state.travel:state.travel.filter(r=>r.employee===state.profile.employeeName));
  lines.push("TRAVEL LOG");
  lines.push(["Date","Employee","Days","Project","Project Code","Department","Location","Per Diem IQD","Per Diem Status","Notes"].map(csvEscape).join(","));
  trRows.forEach(r=>{
    lines.push([r.date,r.employee,r.days,r.project||"",recCodeText(r),r.dept||"",r.location||"",r.perDiem||0,(r.perDiemStatus||"received")==="received"?"Received":"Not Received",r.notes||""].map(csvEscape).join(","));
  });

  // v281: what each project code carries, for costing
  const _chg = chargeCsvLines(otRows, trRows, {project:state.globalProjectFilter||""});
  if(_chg.length){ lines.push(""); _chg.forEach(l=>lines.push(l)); }

  // UTF-8 BOM so Excel recognizes Arabic and special chars
  const content="\uFEFF"+lines.join("\n");
  downloadFile(`OpsDeptTrack_${period}_${today}.csv`, content, "text/csv;charset=utf-8");
  toast("Excel CSV downloaded ✓");
}

async function exportPDF(){
  const s=summary();
  const tot=k=>s.reduce((a,b)=>a+b[k],0);
  const emps = s.map(x=>x.emp);   // v287: the summary's people — the roster plus everyone with entries
  // v282: each table filtered once, grouped by person (was: once per person, per section)
  const _gO = rowsByEmployee(applyReportFilters(state.overtime));
  const _gT = rowsByEmployee(applyReportFilters(state.travel));
  const _gL = rowsByEmployee(applyReportFilters(state.leaves,"from"));
  const totalLeaveDays=s.reduce((a,b)=>a+(b.leaveDays||0),0);
  const depts=hrDeptCols(s);

  // KPI Cards
  const kpiCards=`<div class="kr">
    <div class="kc kh"><div class="kl">Total Hours</div><div class="kv">${fmtHM(tot("total"))}</div><div class="ks">${apprFilter(applyReportFilters(state.daily)).length} sessions</div></div>
    <div class="kc ko"><div class="kl">Overtime</div><div class="kv">${fmtHM(tot("ot"))}</div><div class="ks">${applyReportFilters(state.overtime).length} entries</div></div>
    <div class="kc kg"><div class="kl">Travel Days</div><div class="kv">${fmtDays(tot("tDays"))}</div><div class="ks">${applyReportFilters(state.travel).length} trips</div></div>
    <div class="kc kp"><div class="kl">Per Diem</div><div class="kv">${fmtMoney(tot("pd"))}</div><div class="ks">IQD total</div></div>
    <div class="kc krd"><div class="kl">Leave Days</div><div class="kv">${fmtDays(totalLeaveDays)}</div><div class="ks">${applyReportFilters(state.leaves,"from").length} entries</div></div>
  </div>`;

  // Summary Table
  const deptHeaders=depts.map(d=>`<th>${escapeHtml(d.name.slice(0,10))}</th>`).join('');
  const summaryRows=s.map(r=>`<tr>
    <td><strong style="color:#03308B">${employeeBadge(r.emp)}</strong></td>
    ${depts.map(d=>`<td style="color:${deptColor(d.name)};font-weight:700">${fmtHM(r.byDept[d.name]||0)}</td>`).join('')}
    <td><strong>${fmtHM(r.total)}</strong></td>
    <td style="color:#E65100;font-weight:600">${fmtHM(r.ot)}</td>
    <td style="color:#2e7d32;font-weight:600">${fmtDays(r.tDays)}</td>
    <td style="color:#6A1B9A;font-weight:600">${fmtMoney(r.pd)}</td>
    <td style="color:#C62828;font-weight:600">${(Number(r.leaveDays)||0).toFixed(2)}</td>
  </tr>`).join('');
  const grandRow=!isEmployee()?`<tr class="grand">
    <td>GRAND TOTAL</td>
    ${depts.map(d=>`<td>${fmtHM(s.reduce((acc,r)=>acc+(r.byDept[d.name]||0),0))}</td>`).join('')}
    <td>${fmtHM(tot("total"))}</td><td>${fmtHM(tot("ot"))}</td>
    <td>${fmtDays(tot("tDays"))}</td><td>${fmtMoney(tot("pd"))}</td><td>${fmtDays(totalLeaveDays)}</td>
  </tr>`:'';

  // Leave type summary cards
  const leaveTypeSummary=LEAVE_TYPES.map(lt=>{
    const t=s.reduce((sum,r)=>sum+(r.leaveBreakdown?.[lt.id]||0),0);
    if(!t)return '';
    return `<div class="kc" style="border-left-color:${lt.color};flex:0 0 auto;min-width:100px;padding:10px">
      <div class="kl">${lt.label}</div><div class="kv" style="color:${lt.color};font-size:16px">${fmtDays(t)}</div><div class="ks">days</div></div>`;
  }).filter(Boolean).join('');

  // Leave blocks
  const lvBlocks=emps.map(emp=>{
    const my=(_gL[emp]||[]);
    if(!my.length)return '';
    const sub=my.reduce((a,r)=>a+_leaveDaysOf(r),0);   // v347: as the summary counts an older leave saved without its days
    return `<div class="emp-block lv">
      <div class="emp-head"><span>📅 ${employeeBadge(emp)}</span><span class="emp-head-tag">${my.length} leaves</span></div>
      <table><thead><tr><th>Type</th><th>From</th><th>To</th><th>Days</th><th>Notes</th></tr></thead>
      <tbody>${my.slice().sort((a,b)=>(b.from||"").localeCompare(a.from||"")).map(r=>{
        const lt=leaveTypeInfo(r.type);
        return `<tr><td><span class="lv-badge" style="background:${lt.color}22;color:${lt.color}">${lt.label}</span></td>
          <td>${escapeHtml(r.from||'')}</td><td>${escapeHtml(r.to||'')}</td>
          <td><strong style="color:${lt.color}">${fmtDays(_leaveDaysOf(r))}</strong></td>
          <td style="color:#888;font-size:9px">${escapeHtml(r.notes||'—')}</td></tr>`;
      }).join('')}</tbody></table>
      <div class="emp-sub"><span>Subtotal</span><span>${daysWord(sub)}</span></div>
    </div>`;
  }).join('');

  // v281: one decision for every block, so all employees' tables match
  const _otCodeCol = codeColWanted(applyReportFilters(state.overtime));
  const _trCodeCol = codeColWanted(applyReportFilters(state.travel));
  // OT blocks
  const otBlocks=emps.map(emp=>{
    const my=(_gO[emp]||[]);
    if(!my.length) return '';
    const sub=my.reduce((a,r)=>a+Number(r.hours||0),0);
    return `<div class="emp-block ot">
      <div class="emp-head"><span>▶ ${employeeBadge(emp)}</span><span class="emp-head-tag">${my.length} entries</span></div>
      ${!my.length?`<div class="empty">No overtime</div>`:`<table><thead><tr><th>Date</th><th>Time</th><th>Day</th><th>Hours</th><th>Project</th>${_otCodeCol?'<th>Project Code</th>':''}<th>Location</th><th>Notes</th></tr></thead>
      <tbody>${my.map(r=>`<tr><td>${fmtDate(r.date)}</td><td style="font-size:10px;color:#555;white-space:nowrap">${r.start&&r.end?`${r.start}–${r.end}`:'—'}</td><td>${escapeHtml(otDayText(r)||r.day||'')}</td><td style="color:#E65100;font-weight:700">${fmtHM(r.hours)}</td><td>${escapeHtml(r.project||'—')}</td>${_otCodeCol?`<td style="color:#E65100;font-weight:700">${escapeHtml(recCodeText(r)||'—')}</td>`:''}<td>${escapeHtml(r.location||'—')}</td><td style="font-size:10px;color:#555">${escapeHtml(r.notes||'—')}</td></tr>`).join('')}</tbody></table>`}
      <div class="emp-sub"><span>Subtotal</span><span>${fmtHM(sub)}</span></div>
    </div>`;
  }).filter(Boolean).join('');

  // Travel blocks
  const trBlocks=emps.map(emp=>{
    const my=(_gT[emp]||[]);
    if(!my.length) return '';
    const sd=my.reduce((a,r)=>a+Number(r.days||0),0);
    const sp=my.reduce((a,r)=>a+Number(r.perDiem||0),0);
    const pb=perDiemBreakdown(my);
    return `<div class="emp-block tr">
      <div class="emp-head"><span>▶ ${employeeBadge(emp)}</span><span class="emp-head-tag">${my.length} trips</span></div>
      ${!my.length?`<div class="empty">No travel</div>`:`<table><thead><tr><th>From</th><th>To</th><th>Days</th><th>Project</th>${_trCodeCol?'<th>Project Code</th>':''}<th>Location</th><th>Per Diem</th><th>Status</th></tr></thead>
      <tbody>${my.map(r=>`<tr><td>${fmtDate(r.date)}</td><td>${(()=>{const t=trEnd(r);return (t&&t!==r.date)?fmtDate(t):'<span style="color:#9AA7B8">—</span>';})()}</td><td><strong>${fmtDays(r.days)}</strong></td><td>${escapeHtml(r.project||'—')}</td>${_trCodeCol?`<td style="color:#E65100;font-weight:700">${escapeHtml(recCodeText(r)||'—')}</td>`:''}<td>${escapeHtml(r.location||'—')}</td><td style="color:#6A1B9A;font-weight:700">${fmtMoney(r.perDiem)}</td><td style="font-weight:700;color:${pdIsReceived(r)?'#2E7D32':'#C62828'}">${!(Number(r.perDiem)>0)?'':pdIsReceived(r)?'✅ Received':'❌ Not Received'}</td></tr>`).join('')}</tbody></table>`}
      <div class="emp-sub"><span>Subtotal</span><span>${daysWord(sd)} · ${fmtMoney(sp)} IQD</span></div>
      ${pb.total>0?`<div class="emp-sub" style="background:#F1F8F1;color:#1B5E20"><span>\u2713 Received</span><span>${fmtMoney(pb.received)} IQD \u00b7 ${pb.receivedTrips} trip${pb.receivedTrips===1?"":"s"}</span></div>
      <div class="emp-sub" style="background:${pb.pending>0?"#FDECEA":"#F5F5F5"};color:${pb.pending>0?"#B71C1C":"#777"}"><span>\u23F3 Not received</span><span>${fmtMoney(pb.pending)} IQD \u00b7 ${pb.pendingTrips} trip${pb.pendingTrips===1?"":"s"}</span></div>`:""}
    </div>`;
  }).filter(Boolean).join('');
  // The figure a manager actually settles: what the company owes across the
  // whole team, set apart from what it has already paid.
  const _pdTeam = perDiemBreakdown(emps.flatMap(emp=>(_gT[emp]||[])));
  const trGrand = (_pdTeam.total>0 && emps.length>1) ? `<div class="emp-block tr" style="border-color:#1B3A6B">
      <div class="emp-head" style="background:#1B3A6B"><span>GRAND TOTAL \u2014 all employees</span><span class="emp-head-tag">per diem</span></div>
      <div class="emp-sub"><span>Per diem total</span><span>${fmtMoney(_pdTeam.total)} IQD</span></div>
      <div class="emp-sub" style="background:#F1F8F1;color:#1B5E20"><span>\u2713 Received</span><span>${fmtMoney(_pdTeam.received)} IQD \u00b7 ${_pdTeam.receivedTrips} trips</span></div>
      <div class="emp-sub" style="background:${_pdTeam.pending>0?"#FDECEA":"#F5F5F5"};color:${_pdTeam.pending>0?"#B71C1C":"#777"}"><span>\u23F3 Not received</span><span>${fmtMoney(_pdTeam.pending)} IQD \u00b7 ${_pdTeam.pendingTrips} trips</span></div>
    </div>` : "";

  const sn=!!lvBlocks;          // v342: leaves in this report, not anywhere in the database
  // v282: two small charts under the KPIs \u2014 where the hours went, and how
  // overtime moved across the period. The tables below keep every number.
  const _empSet = new Set(emps);
  const _hrCharts = rptChartRow([
    rptProjectHoursBox(apprFilter(applyReportFilters(state.daily)).filter(r=>_empSet.has(r.employee)), "duration", "Hours by project"),   // same rows as Total Hours
    rptOverTimeBox(applyReportFilters(state.overtime).filter(r=>_empSet.has(r.employee)), "hours", "Overtime", DATA_COLORS.ot, getPeriodFrom(), getPeriodTo())
  ]);
  // v281: the same rows the blocks above list, charged to project \u203a code
  const _chargeHTML = chargeTableHTML(
    emps.flatMap(emp=>(_gO[emp]||[])),
    emps.flatMap(emp=>(_gT[emp]||[])),
    {byEmp:true, project:state.globalProjectFilter||""});
  let _hn=2; const HS=t=>`<div class="ksec"><span class="kbad">${String(++_hn).padStart(2,"0")}</span><h3>${t}</h3></div>`;   // v342: counted, so a part with nothing in it is left out
  const bodyHTML=`
    <div class="actions no-print" style="padding:10px;background:#FFF8E1;border:1px solid #FFE082;border-radius:8px;margin-bottom:14px;text-align:center;font-size:13px;color:#7F6000">
      📄 In the print dialog, choose <strong>"Save as PDF"</strong>
      <br><br><button onclick="window.print()" style="background:#03308B;color:#C9A84C;border:none;padding:10px 24px;border-radius:8px;font-weight:700;cursor:pointer;font-size:13px">🖨️ Print / Save as PDF</button>
      <button onclick="window.close()" style="background:#888;color:white;border:none;padding:10px 20px;border-radius:8px;font-weight:700;cursor:pointer;font-size:13px;margin-left:6px">Close</button>
    </div>
    <div class="ksec"><span class="kbad">01</span><h3>Executive Summary</h3></div>
    ${kpiCards}
    ${_hrCharts}
    <div class="ksec"><span class="kbad">02</span><h3>Staff Work Summary</h3></div>
    <table><thead><tr><th>Employee</th>${deptHeaders}<th>Total</th><th>OT</th><th>Travel</th><th>Per Diem</th><th>Leave</th></tr></thead>
    <tbody>${summaryRows}</tbody><tfoot>${grandRow}</tfoot></table>
    ${(()=>{ const _ec = empChangeHTML(empChangeRows(emps), false);   // v287
      return _ec ? `<div style="font-size:10pt;font-weight:700;color:#03308B;margin:12px 0 2px">Employment changes in this period</div>
      <div style="font-size:8.5pt;color:#6B7B8F;margin:0 0 4px">Each part counts only the entries dated inside it.</div>${_ec}` : ""; })()}
    ${sn?`${HS("Employee Leaves")}
    ${leaveTypeSummary?`<div class="kr" style="flex-wrap:wrap">${leaveTypeSummary}</div>`:''}
    ${lvBlocks}`:''}
    ${otBlocks?HS("Overtime by Employee"):""}
    ${(()=>{ const _bd=otByDayRows(emps, _gO); return _bd.rows.length&&(_bd.tot.weekend||_bd.tot.holiday||otMultFor("work")!==1)
      ? `<div style="font-size:8.5pt;color:#6B7B8F;margin:2px 0 4px">By kind of day${(otRatesDiffer()||otMultFor("work")!==1)?" \u2014 paid hours = each hour \u00d7 its day\u2019s rate":""}.</div>${otByDayTableHTML(_bd,false)}` : ""; })()}
    ${otBlocks}
    ${trBlocks?HS("Travel by Employee")+trBlocks+trGrand:""}
    ${_chargeHTML?`${HS("Charged to \u2014 Project \u203a Code")}
    ${_chargeHTML}`:''}
    ${typeof evPdfBlock==="function" ? evPdfBlock(emps) : ""}
    ${reportSignoffHTML()}
    <script>setTimeout(()=>window.print(),500)<\/script>`;

  await openReportPDF("HR_REPORT", rptPeriodLabel(), bodyHTML);
  toast("PDF export ready!");
}

window.exportCSV=exportCSV;
window.exportPDF=exportPDF;

// Returns the employees who should appear after applying the global
// employee + branch + staff-department filters (hides non-matching ones entirely).

// ═══ TABLES INSIDE TEXT FIELDS (v201) ═══════════════════════════════════
// An incident description is often a set of readings, not a paragraph: four
// cameras and their status, three fuses and their ratings, a before/after
// measurement. Forcing that into prose loses the shape of the information, and
// the report then reads as an apology rather than a record.
//
// The syntax is whatever a spreadsheet already produces. Copying cells out of
// Excel puts TAB-separated rows on the clipboard, so pasting them here simply
// works; typing pipes by hand works too. No editor, no toolbar, no new data
// model — the field stays plain text, so nothing that already reads it breaks.
//
//   Camera      | Location | Status
//   ------------|----------|--------
//   CAM-01      | Lobby    | Offline
//   CAM-02      | Car park | OK
//
// A line is part of a table when it contains a tab or a pipe; a run of such
// lines becomes one table. Everything else is left exactly as it was.
// A pasted cell may itself contain a newline; Excel then wraps that cell in
// double quotes. Splitting the paste on "\n" tears such a row apart, so rows
// are separated here with the quoting respected. Two rows of the equipment
// report we tested against did exactly this.
function _rtRows(txt){
  const s=String(txt==null?"":txt);
  const rows=[]; let cur="", q=false;
  for(let i=0;i<s.length;i++){
    const ch=s[i];
    if(ch==='"'){
      if(q && s[i+1]==='"'){ cur+='"'; i++; }   // an escaped quote inside a cell
      // v347: only a quote that STARTS a cell wraps it. Any quote did, so with an
      // inch mark in two rows (Monitor 22", Monitor 24") the rows between them
      // became one, and the quantity of one item stood beside another.
      else if(q || /(^|[\t|])\s*$/.test(cur)) q=!q;
      cur+=ch; continue;
    }
    if(!q && (ch==="\n" || (ch==="\r" && s[i+1]!=="\n"))){ rows.push(cur); cur=""; continue; }
    if(!q && ch==="\r"){ continue; }
    cur+=ch;
  }
  rows.push(cur);
  // An UNTERMINATED quote means this text was not written by the escaper \u2014
  // most often a stray inch mark (3.5" drive) or a typed quotation. Honouring
  // it would join every line up to the next quote into one impossible row, so
  // the quote is treated as ordinary punctuation and the text is split plainly.
  if(q) return s.split(/\r\n|\r|\n/);
  return rows;
}
// Strip the wrapping quotes Excel adds, and turn the doubled quotes back.
function _rtClean(v){
  let s=String(v==null?"":v).trim();
  if(s.length>1 && s[0]==='"' && s[s.length-1]==='"') s=s.slice(1,-1).replace(/""/g,'"');
  return s.trim();
}
function _rtSplitRow(line){
  // Tabs win: an Excel paste can legitimately contain a pipe INSIDE a cell,
  // but never a tab, so choosing tabs first keeps pasted data intact.
  if(line.indexOf("\t")>=0) return line.split("\t").map(_rtClean);
  let s=line.trim();
  if(s.startsWith("|")) s=s.slice(1);
  if(s.endsWith("|"))   s=s.slice(0,-1);
  return s.split("|").map(_rtClean);
}
function _rtIsRow(line){
  return line.indexOf("\t")>=0 || (line.indexOf("|")>=0 && line.trim().length>1);
}
// A separator row (---|---) marks the line above as the header, the way it does
// in every markdown dialect people already know.
function _rtIsSep(line){
  const c=_rtSplitRow(line);
  return c.length>1 && c.every(x=>/^:?-{2,}:?$/.test(x));
}
function textHasTable(txt){
  const lines=_rtRows(txt);
  let run=0;
  for(const l of lines){
    if(_rtIsRow(l)){ run++; if(run>=2) return true; }
    else run=0;
  }
  return false;
}


// A cell whose whole text is a known status word is tinted. Matching only on
// the ENTIRE cell is deliberate: a description that merely mentions "damaged"
// must not light up, or the colour stops meaning anything.
const RT_STATUS = [
  {re:/^(intact|ok|pass|passed|good|working|operational|healthy|no damage|\u0633\u0644\u064a\u0645|\u064a\u0639\u0645\u0644)$/i,
   bg:"#E8F5E9", fg:"#2E7D32"},
  {re:/^(partially damaged|partial|minor damage|degraded|needs? (?:service|cleaning|repair)|warning|attention|\u062c\u0632\u0626\u064a|\u062a\u0644\u0641 \u062c\u0632\u0626\u064a)$/i,
   bg:"#FFF8E1", fg:"#8F6E22"},
  {re:/^(totally damaged|total|destroyed|damaged|fail|failed|faulty|not working|offline|dead|replace|\u062a\u0627\u0644\u0641|\u0645\u062a\u0636\u0631\u0631|\u0644\u0627 \u064a\u0639\u0645\u0644)$/i,
   bg:"#FDECEA", fg:"#C62828"},
  {re:/^(needs? replacement|to be replaced|pending|n\/a|not checked|unknown|\u0642\u064a\u062f \u0627\u0644\u0641\u062d\u0635)$/i,
   bg:"#ECEFF1", fg:"#546E7A"},
];
function _rtStatus(v){
  const s=String(v==null?"":v).trim();
  if(!s || s.length>28) return null;
  for(const x of RT_STATUS){ if(x.re.test(s)) return x; }
  return null;
}


// Join continuation lines back onto the row they belong to. A line is a
// continuation when it carries fewer separators than the table's width — an
// unquoted cell that wrapped. Merging by structure rather than by guessing at
// the text is what keeps quantities attached to their items.
// Excel does not always quote a cell that contains a line break. When it does
// not, the wrapped part arrives as its own line and the row is torn in two —
// which is how a quantity ended up detached from its item.
//
// I tried to repair those rows automatically and could not do it safely. The
// fragment carries no reliable trace of which column it came from: in one
// paste the continuation of a DESCRIPTION arrives in column 1, in another the
// quantity does. Every rule I tested fixed one shape and corrupted another,
// and a table that silently moves a quantity into the wrong column is far more
// dangerous than one that looks untidy — nobody checks a number that looks
// plausible.
//
// So this does not guess. It DETECTS the damage and reports it, leaving the
// data exactly as pasted, with one instruction that removes the cause: turn
// wrapping off in Excel before copying, and every cell arrives on one line.
function _rtBrokenRows(rows){
  if(rows.length<3) return 0;
  const sepOf=(l)=> l.indexOf("\t")>=0 ? "\t" : "|";
  const cellsOf=(l)=> l.split(sepOf(l));
  // A separator line is punctuation, not a row, and must never be judged.
  const body=rows.slice(1).filter(l=>!_rtIsSep(l));
  const numbered=body.filter(l=>/^\s*\d{1,4}\s*$/.test(cellsOf(l)[0]||"")).length;
  if(numbered<2) return 0;               // not a numbered list: nothing to judge
  // Among a numbered list, a line NOT starting with a number is a torn row.
  return body.filter(l=>{
    const a=String(cellsOf(l)[0]||"").trim();
    return a!=="" && !/^\d{1,4}$/.test(a);
  }).length;
}
function _rtStitch(rows){ return rows; }   // kept as the seam for a future fix

// Render for a REPORT: bordered, printable, matching the document style.
function textWithTablesHTML(txt, opts){
  opts=opts||{};
  // A field written in the rich editor carries its own structure (v275).
  if(typeof rteIsRich==="function" && rteIsRich(txt)) return rteDocHTML(txt, opts);
  const src=String(txt==null?"":txt);
  if(!src.trim()) return opts.dash===false ? "" : "\u2014";
  const lines=_rtRows(src);
  const out=[];
  let buf=[];

  const flushText=()=>{
    if(!buf.length) return;
    const body=buf.join("\n").replace(/\n{3,}/g,"\n\n");
    if(body.trim()) out.push(`<div style="white-space:pre-wrap">${escapeHtml(body)}</div>`);
    buf=[];
  };
  const flushTable=(rawRows)=>{
    if(!rawRows.length) return;
    const rows=_rtStitch(rawRows);
    if(!rows.length) return;
    // Header detection: an explicit separator, otherwise assume the first row
    // labels the columns — which is what a spreadsheet paste almost always is.
    let head=null, body=rows;
    if(rows.length>1 && _rtIsSep(rows[1])){ head=_rtSplitRow(rows[0]); body=rows.slice(2); }
    else if(rows.length>1){ head=_rtSplitRow(rows[0]); body=rows.slice(1); }
    const cols=Math.max(head?head.length:0, ...body.map(r=>_rtSplitRow(r).length));
    const TH='padding:5px 8px;border:1px solid #D6E4F0;background:#03308B;color:#fff;text-align:left;font-size:10px;font-weight:700';
    const TD='padding:5px 8px;border:1px solid #D6E4F0;font-size:10.5px;vertical-align:top';
    // Track the previous row so a repeated group label (System, Area, Zone…)
    // can be shown once instead of forty-five times. A wall of repetition is
    // what makes a long equipment list unreadable on paper.
    let prev=[];
    const cell=(v,i,rowCells)=>{
      const s=String(v==null?"":v);
      const st=_rtStatus(s);
      if(st) return `<td style="${TD};background:${st.bg};color:${st.fg};font-weight:700;text-align:center;white-space:nowrap">${escapeHtml(s)}</td>`;
      // Numbers right-align: a column of readings is unreadable ragged.
      const num=/^-?[\d.,]+\s*[%a-zA-Z\u00b0\u03a9]*$/.test(s.trim()) && /\d/.test(s);
      // Repeated values are printed IN FULL. Folding them into a ditto mark was
      // a readability idea that does not survive contact with a real document:
      // an equipment schedule is read row by row, rows get quoted in isolation,
      // and a page break can separate a mark from the value it stands for. If a
      // row says "Access Control System" in Excel, it says so here too.
      return `<td style="${TD}${num?';text-align:right;font-variant-numeric:tabular-nums':''}">${escapeHtml(s).replace(/\n/g,"<br>")}</td>`;
    };
    const pad=(arr)=>{ const a=arr.slice(); while(a.length<cols) a.push(""); return a; };
    out.push(`<table style="border-collapse:collapse;width:100%;margin:8px 0">
      ${head?`<thead><tr>${pad(head).map(h=>`<th style="${TH}">${escapeHtml(String(h))}</th>`).join("")}</tr></thead>`:""}
      <tbody>${body.map((r,ri)=>{
        const cells=pad(_rtSplitRow(r));
        const html=`<tr style="${ri%2?'background:#FAFCFE':''}">${cells.map((v,ci)=>cell(v,ci,cells)).join("")}</tr>`;
        prev=cells;
        return html;
      }).join("")}</tbody>
    </table>`);
  };

  let run=[];
  for(const l of lines){
    if(_rtIsRow(l)){ run.push(l); continue; }
    if(run.length>=2){ flushText(); flushTable(run); }
    else if(run.length===1){ buf.push(run[0]); }
    run=[];
    buf.push(l);
  }
  if(run.length>=2){ flushText(); flushTable(run); }
  else if(run.length===1){ buf.push(run[0]); }
  flushText();
  return out.join("");
}
Object.assign(window,{textHasTable, textWithTablesHTML});

// A live preview under the field. Without it, someone typing pipes has no idea
// whether the app understood them until the PDF is generated — and by then the
// mistake is in a document that has been sent.
function tablePreviewHTML(txt, id){
  if(!textHasTable(txt)) return "";
  // Warn HERE, in the form, where it can still be corrected \u2014 not after the
  // PDF has been produced and sent.
  let broken=0;
  try{ broken=_rtBrokenRows(_rtRows(txt)); }catch(e){}
  return `<div class="tbl-prev" id="${escapeHtml(id||"")}">
    <div class="tbl-prev-h">\u{1F4CA} This will print as a table</div>
    ${broken?`<div class="tbl-warn">\u26a0 ${broken} row${broken>1?"s":""} arrived split across two lines, so some values are on their own row below their item.<br>
      <strong>Fix it in one step:</strong> in Excel select the cells \u2192 Home \u2192 <em>Wrap Text</em> (turn it OFF) \u2192 copy again. Every cell then arrives on a single line.</div>`:""}
    <div class="tbl-prev-b">${textWithTablesHTML(txt)}</div>
  </div>`;
}
// Drop a starter grid into a field so nobody has to remember the syntax.
window.tblInsert = function(setterPath, rows, cols){
  const r=Math.max(2, Number(rows)||3), c=Math.max(2, Number(cols)||3);
  const head=Array.from({length:c},(_,i)=>"Column "+(i+1)).join(" | ");
  const sep =Array.from({length:c},()=>"---").join(" | ");
  const body=Array.from({length:r},()=>Array.from({length:c},()=>" ").join("|")).join("\n");
  const block=`\n${head}\n${sep}\n${body}\n`;
  try{
    // setterPath is a dotted path like "incForm.description" — resolved rather
    // than eval'd so a field name can never become executable.
    const parts=String(setterPath||"").split(".");
    let obj=window;
    for(let i=0;i<parts.length-1;i++) obj=obj[parts[i]];
    const key=parts[parts.length-1];
    if(!obj) return;
    obj[key]=String(obj[key]||"")+block;
    render();
    toast("Table added \u2014 fill in the cells, or paste from Excel");
  }catch(e){}
};
// The control that sits under a field.
function tableToolbar(setterPath){
  return `<div class="tbl-tools">
    <label class="btn btn-sm btn-secondary" style="cursor:pointer;margin:0">
      \u{1F4D7} Import file
      <input type="file" accept=".xlsx,.xlsm,.xls,.csv,.docx" style="display:none"
             onchange="xlImportOpen(this,${jsArg(setterPath)})">
    </label>
    <button type="button" class="btn btn-sm btn-secondary" onclick="tblInsert(${jsArg(setterPath)},3,3)">\u{1F4CA} Blank table</button>
    ${(typeof importCanUndo==="function" && importCanUndo(setterPath))
      ? `<button type="button" class="btn btn-sm btn-secondary" onclick="importUndo(${jsArg(setterPath)})" title="Put back what was in this field before the last import">\u21A9\uFE0F Undo import</button>`
      : ""}
    <span class="tbl-hint">Excel and CSV keep every cell exactly where it is \u2014 safer than pasting, which can split a wrapped cell across two rows.
      Word (.docx) brings across the wording, its line breaks, lists and tables; colours and fonts do not transfer, because this is a text field. A table imported here is still printed as a table in the finished report.
      <b>Importing replaces the previous import</b> \u2014 bringing the same file in twice will not leave two copies.</span>
  </div>`;
}
Object.assign(window,{tablePreviewHTML, tableToolbar});

// ═══ NARRATIVE FIELDS (v275) ═══════════════════════════════════════════
// Every description-type field in every report goes through here. It is the
// rich editor (21-rte.js); should that module ever fail to load, the plain
// box it replaced is drawn instead, so a report can always still be written.
function narrField(path, opts){
  if(typeof rteField === "function") return rteField(path, opts);
  opts = opts || {};
  const f = _resolveField(path);
  const v = f ? (f.obj[f.key] || "") : "";
  const bind = "window" + String(path).split(".").filter(x => /^[A-Za-z_$][\w$]*$|^\d+$/.test(x))
    .map(x => /^\d+$/.test(x) ? "[" + x + "]" : "." + x).join("");
  return `<textarea rows="4" oninput="${bind}=this.value${opts.dirty ? ";srMarkDirty()" : ""}" placeholder="${escapeHtml(opts.ph || "")}" style="width:100%;margin-top:8px">${escapeHtml(typeof rteText === "function" ? rteText(v) : v)}</textarea>`;
}
Object.assign(window,{narrField});

// ═══ IMPORT A SHEET DIRECTLY (v204) ═════════════════════════════════════
// Pasting is guesswork: the clipboard flattens a spreadsheet into text and a
// wrapped cell becomes indistinguishable from a new row. Reading the .xlsx
// itself removes the guessing entirely — the file states which cell holds
// which value, so a description containing five line breaks is still one cell,
// and a quantity can never land in the wrong column.
//
// Merged cells are honoured too: a title merged across eight columns arrives
// as a title, not as a value in column A with seven blanks after it.
window._xlPick = window._xlPick || null;   // {rows, name, sheets, sheet, target}

// ═══ WHERE AN IMPORT LANDS (v250) ════════════════════════════════════
// Importing used to APPEND. Import the same sheet twice — which is what anyone
// does after fixing a typo in the source file — and the report ended up with
// both copies, one under the other, with nothing to say which was current.
//
// An import now REPLACES what the previous import put there. Where the earlier
// block is still present untouched it is swapped in place, so a paragraph the
// person typed above or below it survives; where it has been edited beyond
// recognition the field is replaced outright, because a second copy of the
// same table is never the intent. The previous contents are kept for one
// undo, which the toolbar offers until the next import.
const _lastImport = Object.create(null);   // target path -> what the importer wrote
const _importUndo = Object.create(null);   // target path -> {v: what was there before, o: the report it was in}

// Dotted path -> {obj,key}. Resolved, never eval'd, so a field name can never
// become executable.
function _resolveField(targetPath){
  const parts = String(targetPath||"").split(".");
  if(!parts.length || !parts[0]) return null;
  let obj = window;
  for(let i=0;i<parts.length-1;i++){ obj = obj && obj[parts[i]]; }
  const key = parts[parts.length-1];
  return (obj && key) ? {obj, key} : null;
}

function _importInto(targetPath, text, html){
  const f = _resolveField(targetPath);
  if(!f) return false;
  // A rich field (v275) takes the import as formatted HTML in its own block,
  // replacing the previous import's block; plain fields keep the rule below.
  if(typeof rteIsRichTarget==="function" && rteIsRichTarget(targetPath, f.obj[f.key])){
    const was   = String(f.obj[f.key] || "");
    const block = (html != null) ? String(html) : rteFromPlain(text);
    _importUndo[targetPath] = {was, of:f.obj};
    _lastImport[targetPath] = block;
    f.obj[f.key] = rteMergeImport(was, block);
    return true;
  }
  const cur  = String(f.obj[f.key] || "");
  const prev = _lastImport[targetPath];
  let next;
  const at = prev ? cur.indexOf(prev) : -1;
  if(prev && at >= 0){
    next = cur.slice(0, at) + text + cur.slice(at + prev.length);
  }else{
    next = text;
  }
  _importUndo[targetPath] = {was:cur, of:f.obj};
  _lastImport[targetPath] = text;
  f.obj[f.key] = next;
  return true;
}

// v347: only in the report (and the system of it) that was imported into. The
// button stayed under the same field of the next report, and put the text of
// the last one over what had been written there.
window.importCanUndo = function(targetPath){
  const key = String(targetPath||""), u = Object.prototype.hasOwnProperty.call(_importUndo, key) ? _importUndo[key] : null, f = u && _resolveField(key);
  return !!(f && f.obj === u.of && (f.obj !== window || String(f.obj[f.key]||"").trim()));
};
window.importUndo = function(targetPath){
  const key = String(targetPath||"");
  const f = _resolveField(key);
  if(!f || !window.importCanUndo(key)) return;
  f.obj[f.key] = _importUndo[key].was;
  delete _importUndo[key];
  delete _lastImport[key];
  render();
  if(typeof rteAfterImport==="function") rteAfterImport(key);
  toast("Import undone \u2713");
};
Object.assign(window,{_resolveField, _importInto});

// Convert a worksheet into a rectangular array, expanding merges so the shape
// on screen matches the shape in Excel.
// ═══ SHARED REPORT PRINTING (v260) ═══════════════════════════════════
// Six generators had each grown their own copy of the same four helpers, so a
// rule agreed once had to be applied six times — and until now the "leave
// blank items out" rule reached only two of them. These are the single copy.
//
// This is deliberately NOT a rewrite of the generators. Each keeps its own
// structure, its own headings and its own document; they simply stop carrying
// private duplicates of the same printing logic. Unifying the generators
// themselves would put six working reports at risk to save markup, and that is
// a trade worth refusing.
const RPT_DASH = "\u2014";

// The one definition of "there is nothing here". A lone dash or hyphen counts
// as empty, because that is what a person types when they mean "not applicable".
function rptFilled(v){
  if(v == null) return false;
  // A rich field can be markup with no words in it; that is still empty.
  if(typeof rteIsRich==="function" && rteIsRich(v)) return rteHasContent(v);
  const s = String(v).trim();
  return s !== "" && s !== RPT_DASH && s !== "-" && s !== "--";
}

// A label/value row that removes ITSELF when there is no value.
function rptRow(label, value, opts){
  if(!rptFilled(value)) return "";
  const o = opts || {};
  const style = o.color ? `color:${o.color};font-weight:600` : "";
  const val = o.raw ? value : escapeHtml(String(value));
  return `<tr><td style="border:1px solid #ccc;padding:5px 8px;background:#F7F7F7;font-weight:600;width:${o.labelWidth||"34%"}">${escapeHtml(String(label))}</td><td style="border:1px solid #ccc;padding:5px 8px;${style}">${val}</td></tr>`;
}

// A table that disappears when every row inside it removed itself.
function rptTable(rows){
  return String(rows||"").trim()
    ? `<table style="border-collapse:collapse;width:100%;font-size:11px">${rows}</table>` : "";
}

// A heading printed only when it has something under it. `head` is the
// generator's own heading builder, so each report keeps its own look.
function rptSect(head, title, inner){
  return String(inner||"").trim() ? head(title) + inner : "";
}

// A grid that drops any column left empty by EVERY row. A register where
// nobody filled in "Likelihood" should not rule an empty strip down the page.
// A cell may be {html, toString} when it needs its own colour.
function rptGrid(headers, rows, headBg){
  if(!rows || !rows.length) return "";
  const keep = headers.map((_,c) => rows.some(r => rptFilled(r[c])));
  if(!keep.some(Boolean)) return "";
  const bg = headBg || "#1B3A6B";
  // A header may be {t, w} to give its column a share of the width ("9%"):
  // Word sizes columns from that attribute, not from the cell contents.
  const th = headers.filter((_,c)=>keep[c])
    .map(h=>{
      const o = (h && typeof h === "object") ? h : {t:h};
      return `<th${o.w ? ` width="${escapeHtml(String(o.w))}"` : ""} style="border:1px solid #ccc;padding:5px 8px;background:${bg};color:#fff;text-align:start">${escapeHtml(String(o.t == null ? "" : o.t))}</th>`;
    }).join("");
  // A cell object may ask not to wrap ({html, nowrap:true}) — short codes such
  // as "S1-I2" must not split over two lines; Word honours only the attribute.
  const tb = rows.map(r=>`<tr>${r.filter((_,c)=>keep[c])
    .map(c=>`<td${c && c.nowrap ? " nowrap" : ""} style="border:1px solid #ccc;padding:5px 8px${c && c.nowrap ? ";white-space:nowrap" : ""}">${
      c && c.html ? c.html : (rptFilled(c) ? escapeHtml(String(c)) : "")}</td>`).join("")}</tr>`).join("");
  return `<table style="border-collapse:collapse;width:100%;font-size:11px"><thead><tr>${th}</tr></thead><tbody>${tb}</tbody></table>`;
}
Object.assign(window,{RPT_DASH, rptFilled, rptRow, rptTable, rptSect, rptGrid});

function _xlSheetRows(ws){
  // v342: the covered cells are cleared in the sheet itself, by its own addresses,
  // before it becomes rows. They used to be cleared in the finished rows, where a
  // blank line (left out) or a table starting in B2 had moved everything: a merged
  // "Zone B" line further down then emptied the item under it.
  const w = Object.assign({}, ws), E = XLSX.utils;
  const R = ws["!ref"] ? E.decode_range(ws["!ref"]) : {s:{r:0,c:0}, e:{r:0,c:0}};
  (ws["!merges"] || []).forEach(m=>{
    const v = w[E.encode_cell(m.s)];
    if(!v || v.v==null || v.v==="") return;
    for(let r=m.s.r; r<=Math.min(m.e.r, R.e.r); r++){
      for(let c=m.s.c; c<=Math.min(m.e.c, R.e.c); c++){
        // Only the anchor keeps the text; the rest stay blank so the value is
        // not repeated eight times across a merged title.
        if(r!==m.s.r || c!==m.s.c) delete w[E.encode_cell({r,c})];
      }
    }
  });
  const rows = E.sheet_to_json(w, {header:1, defval:"", blankrows:false, raw:false});
  // Trim trailing empty columns: an Excel sheet often reports more columns
  // than it actually uses, and they would print as empty table columns.
  let width=0;
  rows.forEach(r=>{ for(let i=r.length-1;i>=0;i--){ if(String(r[i]||"").trim()!==""){ width=Math.max(width,i+1); break; } } });
  return rows.map(r=>{ const a=r.slice(0,width); while(a.length<width) a.push(""); return a; });
}

// Turn the grid back into the app's own table text, which every existing
// renderer, the PDF engine and the backup already understand. Tabs are the
// separator, and any cell containing one is quoted — so the round trip is
// lossless and nothing downstream needs to change.
function _xlToText(rows){
  const esc=(v)=>{
    let s=String(v==null?"":v);
    if(/[\t\n"]/.test(s)) s='"'+s.replace(/"/g,'""')+'"';
    return s;
  };
  return rows.map(r=>r.map(esc).join("\t")).join("\n");
}
Object.assign(window,{_xlSheetRows, _xlToText});

// A .docx is a zip whose word/document.xml holds the text, and the spreadsheet
// library already bundles a zip reader for .xlsx. Reading it here avoids adding
// a second library for one field. Tables in the document are recovered row by
// row so they land in the field the same way an imported sheet does; if the
// file cannot be read for any reason the person is told plainly rather than
// left with an empty box.
// Read a .docx. A Word file is a zip whose word/document.xml holds the body,
// and the spreadsheet library already bundles a zip reader, so no second
// library is needed for this one field.
//
// What this CAN carry over is structure: the order of the document, its line
// breaks, tables, lists and headings. What it cannot carry is presentation —
// colours, fonts, margins — because the destination is a plain text field, not
// a document canvas. The report engine renders tab-separated lines back into a
// real table when the PDF is produced, so a table imported here is still a
// table in the finished document; it simply is not coloured in the meantime.
function _docxRunsToText(frag){
  // Walk the runs of one paragraph in order, so a soft line break inside a
  // paragraph stays a line break instead of gluing two words together.
  let out = "";
  // Word emits these either self-closed (<w:tab/>) or paired (<w:tab></w:tab>),
  // and a paragraph boundary inside a table cell has to become a space so the
  // cell stays one cell.
  const re = /<w:t(?:\s[^>]*)?>([\s\S]*?)<\/w:t>|<w:tab\b[^>]*\/?>|<w:br\b[^>]*\/?>|<w:cr\b[^>]*\/?>|<\/w:p>/g;
  let m;
  while((m = re.exec(frag))){
    if(m[1] !== undefined)          out += m[1].replace(/<[^>]+>/g, "").replace(/[\uF000-\uF0FF]/g, "\u2022");
    else if(/^<w:tab/.test(m[0]))   out += "\t";
    else if(/^<\/w:p>/.test(m[0]))  out += "\u0001";  // paragraph boundary marker
    else                            out += "\n";      // <w:br> and <w:cr>
  }
  return out;
}

// ═══ WORD NUMBERING (v250) ══════════════════════════════════════════
// Word does not store "1." in the paragraph — it stores a pointer into
// numbering.xml, and the reader computes the number. Ignoring that file meant
// EVERY numbered item arrived as a dash, so "1. Systems Overview / 1.1 Access
// control" collapsed into an undifferentiated bullet list and the section
// numbering the report refers to simply vanished.
//
// This reads the definitions, then walks the document keeping a counter per
// level, exactly as Word does, so 1, 1.1, 1.1.1 come out as themselves and a
// genuine bullet list still comes out as bullets.
function _docxNumbering(xml){
  const num2abs = {}, abs = {};
  if(!xml) return {fmt:()=>null};
  let m;
  const numRe = /<w:num\s+w:numId="(\d+)"[^>]*>([\s\S]*?)<\/w:num>/g;
  while((m = numRe.exec(xml))){
    const a = /<w:abstractNumId\s+w:val="(\d+)"/.exec(m[2]);
    if(a) num2abs[m[1]] = a[1];
  }
  const absRe = /<w:abstractNum\s+w:abstractNumId="(\d+)"[\s\S]*?<\/w:abstractNum>/g;
  while((m = absRe.exec(xml))){
    const id = m[1], lv = {};
    const lvRe = /<w:lvl\s+w:ilvl="(\d+)"[\s\S]*?<\/w:lvl>/g;
    let l;
    while((l = lvRe.exec(m[0]))){
      const f = /<w:numFmt\s+w:val="([^"]+)"/.exec(l[0]);
      const t = /<w:lvlText\s+w:val="([^"]*)"/.exec(l[0]);
      const s = /<w:start\s+w:val="(-?\d+)"/.exec(l[0]);
      lv[+l[1]] = { fmt:(f?f[1]:"bullet"), text:(t?t[1]:"\u2022"), start:(s?+s[1]:1) };
    }
    abs[id] = lv;
  }
  const counters = {};   // abstractId -> array of counts per level
  return {
    // Returns the marker for this list paragraph, advancing the counters.
    fmt(numId, ilvl){
      const a = num2abs[String(numId)];
      const lv = a!=null ? abs[a] : null;
      const def = lv && lv[ilvl];
      if(!def) return null;
      if(/bullet/i.test(def.fmt)){
        // Word stores a Wingdings bullet as a PRIVATE-USE codepoint (U+F0B7
        // and friends). Copied across literally it is not a bullet anywhere
        // outside Word \u2014 it is an empty box on the phone and in the PDF.
        // Mapped to the real characters they stand for.
        const WING = {"\uF0B7":"\u2022","\uF0A7":"\u25AA","\uF0FC":"\u2713","\uF0D8":"\u203A",
                      "\uF06C":"\u2022","\uF075":"\u25C6","\uF0A8":"\u25AB","\uF02D":"-"};
        let t = String(def.text||"").trim();
        t = t.replace(/[\uF000-\uF0FF]/g, c => WING[c] || "\u2022");
        return (t && t.length<=2 ? t : "\u2022");
      }
      const c = counters[a] || (counters[a] = []);
      while(c.length <= ilvl) c.push(null);
      c[ilvl] = (c[ilvl]==null ? (def.start||1) : c[ilvl]+1);
      // A new item at this level restarts everything nested under it.
      for(let i=ilvl+1;i<c.length;i++) c[i]=null;
      // %1..%9 stand for the counters at levels 0..8, so "%1.%2" is 1.1.
      let out = String(def.text||"");
      for(let i=0;i<9;i++){
        const lvDef = lv[i];
        const v = (c[i]==null ? (lvDef?(lvDef.start||1):1) : c[i]);
        out = out.split("%"+(i+1)).join(String(v));
      }
      out = out.trim();
      return out || "\u2022";
    }
  };
}

function _docxParaText(p, num){
  let txt = _docxRunsToText(p).replace(/\u0001/g, "\n");
  if(!txt.trim()) return "";

  const st = /<w:pStyle[^>]*w:val="([^"]+)"/.exec(p);
  const style = st ? st[1] : "";

  // The table of contents is a NAVIGATION AID, not content: each line is
  // "heading .... tab .... page number". Carried across it becomes a run of
  // two-column tab lines, which the table detector reads as a table \u2014 that
  // is the block of garbled rows at the top of every imported document. The
  // page numbers are meaningless in a field anyway, so the whole thing goes.
  if(/^TOC\d*$/i.test(style) || /^(TOCHeading|Contents)$/i.test(style)) return "";

  // Numbering properties: ask numbering.xml what this level actually looks
  // like. A heading is numbered but is still a heading \u2014 tested FIRST,
  // because the old order turned every numbered heading into a dash and lost
  // the section numbers the report body refers back to.
  let marker = null, lvl = 0;
  if(/<w:numPr[\s>]/.test(p)){
    const il = /<w:ilvl[^>]*w:val="(\d+)"/.exec(p);
    const ni = /<w:numId[^>]*w:val="(\d+)"/.exec(p);
    lvl = Math.min(+((il&&il[1])||0), 8);
    if(num && ni) marker = num.fmt(ni[1], lvl);
    if(!marker) marker = "\u2022";
  }

  if(/^heading/i.test(style)){
    return "\u0002" + (marker ? marker+" " : "") + txt.trim();
  }
  if(marker){
    return "  ".repeat(Math.min(lvl,4)) + marker + " " + txt.trim();
  }
  return txt;
}

function _docxTableText(tbl){
  const rows = [];
  (tbl.match(/<w:tr[\s\S]*?<\/w:tr>/g) || []).forEach(tr => {
    const cells = [];
    (tr.match(/<w:tc[\s\S]*?<\/w:tc>/g) || []).forEach(tc => {
      // A cell may hold several paragraphs; they join with a space so the cell
      // stays one cell and the columns after it do not shift.
      // Tabs are the column separator downstream, so a tab STOP inside a cell
      // (Word uses them for alignment) would split that cell into two columns
      // and push every value after it under the wrong heading.
      const txt = _docxRunsToText(tc).replace(/\u0001/g, " ").replace(/[\t\u000B\f]/g, " ").replace(/\s+/g, " ").trim();
      cells.push(txt);
      // A cell spanning N columns must occupy N of them, or everything to its
      // right slides one column left and lands under the wrong heading.
      const gs = /<w:gridSpan[^>]*w:val="(\d+)"/.exec(tc);
      for(let k = 1; k < (gs ? +gs[1] : 1); k++) cells.push("");
    });
    if(cells.some(Boolean)) rows.push(cells);
  });
  // Square the grid: a short row would otherwise leave the columns ragged when
  // the report engine rebuilds the table.
  const width = rows.reduce((m, r) => Math.max(m, r.length), 0);
  return rows.map(r => {
    const padded = r.slice();
    while(padded.length < width) padded.push("");
    // Escape exactly as an imported SHEET is escaped. A camera description
    // reads 1/3" Progressive Scan CMOS \u2014 that inch mark is an unbalanced
    // quote, and the row reader treats a quote as the start of a quoted cell.
    // One inch mark in row 1 and the next in row 3 therefore swallowed the
    // rows between them, and three catalogue lines arrived as a single
    // ten-column row. Escaping here keeps the round trip lossless and the
    // table exactly as wide as Word drew it.
    return padded.map(v => {
      const s = String(v == null ? "" : v);
      return /[\t\n"]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
    }).join("\t");
  });
}

async function _docxToText(file){
  if(!await needLib("XLSX","the spreadsheet reader")) return;
  const buf = await file.arrayBuffer();
  const cfb = XLSX.CFB.read(new Uint8Array(buf), {type:"array"});
  let entry = null;
  try{ entry = XLSX.CFB.find(cfb, "/word/document.xml"); }catch(e){}
  if(!entry) entry = (cfb.FileIndex||[]).find(e => /word\/document\.xml$/i.test(e.name||""));
  if(!entry || !entry.content) throw new Error("no document body");
  const xml = new TextDecoder("utf-8").decode(new Uint8Array(entry.content));

  // numbering.xml holds what "1." actually is. Its absence is not an error \u2014
  // a document with no lists simply has no such part \u2014 so a failure here
  // degrades to plain bullets rather than losing the whole import.
  let numXml = "";
  try{
    let ne = null;
    try{ ne = XLSX.CFB.find(cfb, "/word/numbering.xml"); }catch(e){}
    if(!ne) ne = (cfb.FileIndex||[]).find(e => /word\/numbering\.xml$/i.test(e.name||""));
    if(ne && ne.content) numXml = new TextDecoder("utf-8").decode(new Uint8Array(ne.content));
  }catch(e){}
  const num = _docxNumbering(numXml);

  // Walk paragraphs and tables in the order they appear. Reading all the
  // tables first and the paragraphs afterwards — which is what this used to do
  // — silently reordered the document: every table jumped above the text that
  // introduced it.
  const out = [];
  const re = /<w:tbl[\s>][\s\S]*?<\/w:tbl>|<w:p[\s>][\s\S]*?<\/w:p>|<w:p\/>/g;
  let m;
  while((m = re.exec(xml))){
    const frag = m[0];
    if(frag.startsWith("<w:tbl")){
      const rows = _docxTableText(frag);
      if(rows.length){ if(out.length) out.push(""); out.push(...rows); out.push(""); }
    }else{
      let t = _docxParaText(frag, num);
      if(t){
        // A heading is separated from what came before it, so sections do not
        // run together once the marker is removed.
        if(t.charCodeAt(0) === 2){
          t = t.slice(1);
          if(out.length && out[out.length-1] !== "") out.push("");
        }
        out.push(t);
      }
    }
  }

  return out.join("\n")
    .replace(/&amp;/g,"&").replace(/&lt;/g,"<").replace(/&gt;/g,">")
    .replace(/&quot;/g,'"').replace(/&#39;/g,"'").replace(/&#(\d+);/g,(s,n)=>String.fromCharCode(+n))
    // Collapse runs of blank lines left by empty paragraphs, but keep one so
    // the sections of the document still read apart from each other.
    .replace(/\u0001/g,"\n").replace(/\u0002/g,"")
    .replace(/\n{3,}/g,"\n\n")
    // Trailing SPACES are tidied, but never tabs: a tab at the end of a line is
    // an empty final column, and removing it silently narrows the table.
    .replace(/ +\n/g,"\n")
    .trim();
}
Object.assign(window,{_docxToText});

window.xlImportOpen = async function(input, targetPath){
  if(!await needLib("XLSX","the spreadsheet reader")) return;
  const f = input && input.files && input.files[0];
  if(!f) return;
  if(typeof XLSX==="undefined"){ toast("Excel library not loaded"); return; }

  // Word goes straight into the field \u2014 there is no sheet to choose from.
  if(/\.docx?$/i.test(f.name||"")){
    if(/\.doc$/i.test(f.name||"")){
      toast("Only .docx can be read \u2014 open it in Word and Save As .docx");
      input.value=""; return;
    }
    toast("Reading the document\u2026");
    if(typeof rteIsRichTarget==="function" && rteIsRichTarget(targetPath)){
      try{
        const res=await rteDocxFile(f);
        if(!res){ input.value=""; return; }
        if(!res.html || !rteHasContent(rteWrap(res.html))){ toast("That document appears to be empty"); input.value=""; return; }
        if(!_importInto(targetPath, "", res.html)){ toast("Could not reach that field"); input.value=""; return; }
        input.value="";
        render();
        if(typeof rteAfterImport==="function") rteAfterImport(targetPath);
        toast(res.pics ? `Document imported \u2713 \u2014 ${res.pics} picture${res.pics>1?"s":""} left out: add them under Photos`
                       : "Document imported \u2713 \u2014 it replaced the previous import");
      }catch(e){
        console.error(e);
        toast("Could not read that Word file \u2014 try saving it as .xlsx or .csv");
        input.value="";
      }
      return;
    }
    try{
      const text=await _docxToText(f);
      if(!text){ toast("That document appears to be empty"); input.value=""; return; }
      if(!_importInto(targetPath, text)){ toast("Could not reach that field"); input.value=""; return; }
      input.value="";
      render();
      toast("Document imported \u2713 \u2014 it replaced the previous import");
    }catch(e){
      console.error(e);
      toast("Could not read that Word file \u2014 try saving it as .xlsx or .csv");
      input.value="";
    }
    return;
  }
  toast("Reading the sheet\u2026");
  try{
    // v347: a CSV is read as text, as Assets reads it (v342): its Arabic came out
    // as "Ø§Ù„", 05/02/2028 as 5/2/28 and the code 1-2 as a date.
    const wb = /\.csv$/i.test(f.name||"") ? XLSX.read((await f.text()).replace(/^\uFEFF/, ""), {type:"string", raw:true})
                                          : XLSX.read(await f.arrayBuffer(), {type:"array"});
    if(!wb.SheetNames.length){ toast("That file has no sheets"); return; }
    window._xlPick = {
      name: f.name, target: String(targetPath||""),
      sheets: wb.SheetNames.slice(),
      sheet: wb.SheetNames[0],
      book: wb,
      from: 1, to: 0, headerRow: 1,
    };
    _xlLoadSheet(wb.SheetNames[0]);
  }catch(e){
    console.error(e);
    toast("Could not read that file: "+(e&&e.message||e));
  }finally{
    try{ input.value=""; }catch(e){}
  }
};
function _xlLoadSheet(name){
  const P=window._xlPick; if(!P) return;
  const ws=P.book.Sheets[name];
  P.sheet=name;
  P.rows=_xlSheetRows(ws);
  P.from=1;
  P.to=P.rows.length;
  // Finding the header row by "which row is fullest" fails on a real schedule:
  // every data row is just as full as the headings, so the first one scanned
  // wins — and on this sheet that was a data row. The reliable signal is that
  // a HEADING is a label and a DATA row is not: data rows begin with a serial
  // number and repeat values down the sheet, while headings are short unique
  // words that are never numeric.
  const score=(r)=>{
    const cells=r.map(x=>String(x==null?"":x).trim());
    const filled=cells.filter(Boolean);
    if(filled.length<2) return -1;                  // a merged title line
    let s=filled.length;                            // fuller is more likely
    // A heading row contains no bare numbers: "2" or "50" in the first cells
    // means this is stock, not a heading.
    const numeric=filled.filter(x=>/^-?[\d.,]+$/.test(x)).length;
    s -= numeric*4;
    // Headings are short. A 60-character product description is not a label.
    const longCells=filled.filter(x=>x.length>28).length;
    s -= longCells*3;
    // Headings are distinct from one another; a data row often repeats a value
    // (the same system name in two columns, the code echoed in the description).
    if(new Set(filled.map(x=>x.toLowerCase())).size < filled.length) s -= 3;
    // A sentence is an instruction line, not a heading.
    if(filled.some(x=>/[.:]\s/.test(x) || x.split(/\s+/).length>6)) s -= 4;
    return s;
  };
  let best=1, bestScore=-Infinity;
  P.rows.slice(0,12).forEach((r,i)=>{
    const sc=score(r);
    if(sc>bestScore){ bestScore=sc; best=i+1; }
  });
  P.headerRow=best;
  P.from=best;
  render();
}
window.xlSheet = function(n){ _xlLoadSheet(n); };
window.xlSet   = function(k,v){
  const P=window._xlPick; if(!P) return;
  P[k]=Math.max(1, Number(v)||1);
  render();
};
window.xlCancel = function(){ window._xlPick=null; render(); };
window.xlApply  = function(){
  const P=window._xlPick; if(!P) return;
  const total=P.rows.length;
  const hr  =Math.max(1,Math.min(P.headerRow||1,total));
  const from=Math.max(1,Math.min(P.from,total));
  const to  =Math.max(from,Math.min(P.to,total));
  // Heading first, then the data rows \u2014 with the heading never counted twice
  // if the range happens to include it.
  const data=P.rows.slice(from-1, to).filter((_,i)=>(from+i)!==hr);
  if(!data.length){ toast("That range is empty"); return; }
  const slice=[P.rows[hr-1]||[], ...data];
  const rich=(typeof rteIsRichTarget==="function") && rteIsRichTarget(P.target);
  const text=rich ? "" : _xlToText(slice);
  try{
    const ok = rich ? _importInto(P.target, "", rteTableFromRows(slice)) : _importInto(P.target, text);
    if(!ok){ toast("Could not reach that field"); return; }
    window._xlPick=null;
    render();
    if(rich && typeof rteAfterImport==="function") rteAfterImport(P.target);
    toast(`Imported ${slice.length} row${slice.length>1?"s":""} \u00d7 ${slice[0].length} column${slice[0].length>1?"s":""}`);
  }catch(e){ toast("Could not insert the table"); }
};

// The picker. Importing blind is how the wrong rows end up in a report, so the
// sheet is shown as it will be inserted, with the range adjustable before
// anything is written.
function renderXlPicker(){
  const P=window._xlPick;
  if(!P || !P.rows) return "";
  const total=P.rows.length;
  const hr  =Math.max(1,Math.min(P.headerRow||1,total));
  const from=Math.max(1,Math.min(P.from,total));
  const to  =Math.max(from,Math.min(P.to,total));
  // The headings come from the header row, ALWAYS \u2014 never from whichever row
  // the data range happens to start on. Conflating the two meant that moving
  // "From row" down by one promoted an item into the column headings.
  const head=P.rows[hr-1]||[];
  const body=P.rows.slice(from-1, to).filter((_,i)=>(from+i)!==hr).slice(0,40);
  const bodyCount=P.rows.slice(from-1, to).filter((_,i)=>(from+i)!==hr).length;
  const TH='padding:5px 8px;border:1px solid var(--line);background:var(--navy);color:#fff;font-size:10px;text-align:left;white-space:nowrap';
  const TD='padding:4px 8px;border:1px solid var(--line);font-size:11px;vertical-align:top';
  return `<div class="xl-ov" onclick="if(event.target===this)xlCancel()">
    <div class="xl-box">
      <div class="xl-hd">
        <span>\u{1F4D7} ${escapeHtml(P.name||"Spreadsheet")}</span>
        <button class="btn btn-sm btn-secondary" style="margin-left:auto" onclick="xlCancel()">Cancel</button>
      </div>
      <div class="xl-ctl">
        ${P.sheets.length>1?`<label>Sheet
          <select onchange="xlSheet(this.value)">
            ${P.sheets.map(s=>`<option ${s===P.sheet?"selected":""}>${escapeHtml(s)}</option>`).join("")}
          </select></label>`:""}
        <label>Heading row <input type="number" min="1" max="${total}" value="${hr}" onchange="xlSet('headerRow',this.value)"></label>
        <label>Data from <input type="number" min="1" max="${total}" value="${from}" onchange="xlSet('from',this.value)"></label>
        <label>to <input type="number" min="1" max="${total}" value="${to}" onchange="xlSet('to',this.value)"></label>
        <span class="xl-note">${total} row${total>1?"s":""} in this sheet \u00b7 the heading row is kept separately, so narrowing the data range never turns an item into a column title</span>
      </div>
      <div class="xl-prev">
        <table style="border-collapse:collapse;width:100%">
          <thead><tr><th style="${TH};width:34px">#</th>${head.map(h=>`<th style="${TH}">${escapeHtml(String(h||""))}</th>`).join("")}</tr></thead>
          <tbody>${body.map((r,i)=>`<tr${i%2?' style="background:var(--bg)"':''}>
            <td style="${TD};color:var(--muted);text-align:center">${from+i+(from>hr?0:1)}</td>
            ${r.map(v=>`<td style="${TD}">${escapeHtml(String(v||"")).replace(/\n/g,"<br>")}</td>`).join("")}
          </tr>`).join("")}</tbody>
        </table>
        ${bodyCount>40?`<div class="xl-more">+ ${bodyCount-40} more row(s) will also be imported</div>`:""}
      </div>
      <div class="xl-ft">
        <button class="btn btn-primary" onclick="xlApply()">Insert ${bodyCount} row${bodyCount===1?"":"s"}</button>
        <span class="xl-note">Line breaks inside a cell are preserved \u2014 nothing is split or reordered.</span>
      </div>
    </div>
  </div>`;
}
Object.assign(window,{renderXlPicker});

// ═══════════════════════════════════════════════════════════════════════
//  EXCEL HOUSE STYLE (v225)
// ═══════════════════════════════════════════════════════════════════════
// The finance workbooks were written with aoa_to_sheet and no styling at all,
// so they opened looking like a CSV while the PDFs were typeset. The library in
// use (xlsx-js-style) does support cell formatting, so the fix is to give every
// finance export one shared vocabulary rather than restyling each in isolation.
//
// Sheets are still built with XLSX.utils.aoa_to_sheet \u2014 the path every working
// export in this app uses \u2014 and then dressed by xlDress() below. Keeping the
// data and the presentation in separate steps means styling can never put a
// value or a formula at risk: a cell carrying `f` stays live in Excel, which is
// what finance needs in order to re-check a total.

const XLC = {
  navy:"1B3A6B", navyMid:"2E5FA3", gold:"C9A84C", goldDark:"B58E2E",
  green:"2E7D32", orange:"E65100", purple:"6A1B9A", red:"C62828",
  bgAlt:"F5F8FC", line:"D6E4F0", white:"FFFFFF", ink:"1A1A2E", muted:"6B7B8F"
};

const _xlBorder = (c=XLC.line, style="thin") => ({
  top:{style,color:{rgb:c}}, bottom:{style,color:{rgb:c}},
  left:{style,color:{rgb:c}}, right:{style,color:{rgb:c}}
});

// One place to look up what a named style means.
function xlStyle(name, alt, accent){
  const A = accent || XLC.navy;
  if(typeof name==="string" && name.endsWith("Right")){
    const base = xlStyle(name.slice(0,-5), alt, accent);
    return {...base, alignment:{...(base.alignment||{}), horizontal:"right"}};
  }
  switch(name){
    case "title": return {
      font:{bold:true, sz:16, color:{rgb:XLC.gold}, name:"Calibri"},
      fill:{fgColor:{rgb:XLC.navy}}, alignment:{horizontal:"center", vertical:"center"},
      border:{top:{style:"medium",color:{rgb:XLC.gold}}, bottom:{style:"medium",color:{rgb:XLC.gold}}}};
    case "subtitle": return {
      font:{italic:true, sz:10, color:{rgb:XLC.muted}},
      alignment:{horizontal:"center", vertical:"center"}};
    case "subsection": return {
      font:{bold:true, sz:10, color:{rgb:XLC.navy}},
      alignment:{horizontal:"left", vertical:"center"},
      border:{bottom:{style:"thin",color:{rgb:XLC.gold}}}};
    case "section": return {
      font:{bold:true, sz:11, color:{rgb:XLC.white}},
      fill:{fgColor:{rgb:A}}, alignment:{horizontal:"left", vertical:"center"},
      border:_xlBorder(A)};
    case "header": return {
      font:{bold:true, sz:10, color:{rgb:XLC.white}, name:"Calibri"},
      fill:{fgColor:{rgb:A}}, alignment:{horizontal:"center", vertical:"center", wrapText:true},
      border:{top:{style:"thin",color:{rgb:A}}, bottom:{style:"thin",color:{rgb:XLC.gold}},
              left:{style:"thin",color:{rgb:A}}, right:{style:"thin",color:{rgb:A}}}};
    case "label": return {
      font:{bold:true, sz:10, color:{rgb:XLC.navy}},
      fill:{fgColor:{rgb: alt?XLC.bgAlt:XLC.white}},
      alignment:{vertical:"center"}, border:_xlBorder()};
    case "num": return {
      font:{sz:10, bold:true, color:{rgb:XLC.ink}},
      fill:{fgColor:{rgb: alt?XLC.bgAlt:XLC.white}},
      alignment:{horizontal:"right", vertical:"center"}, border:_xlBorder(),
      numFmt:"#,##0.00"};
    case "int": return {
      font:{sz:10, color:{rgb:XLC.ink}},
      fill:{fgColor:{rgb: alt?XLC.bgAlt:XLC.white}},
      alignment:{horizontal:"right", vertical:"center"}, border:_xlBorder(),
      numFmt:"#,##0"};
    // Currency cells are formatted per currency and never share a column, so a
    // dollar figure can never be read as dinars by accident.
    case "usd": return {
      font:{sz:10, bold:true, color:{rgb:XLC.navy}},
      fill:{fgColor:{rgb: alt?XLC.bgAlt:XLC.white}},
      alignment:{horizontal:"right", vertical:"center"}, border:_xlBorder(),
      numFmt:'"$"#,##0.00'};
    case "iqd": return {
      font:{sz:10, bold:true, color:{rgb:XLC.green}},
      fill:{fgColor:{rgb: alt?XLC.bgAlt:XLC.white}},
      alignment:{horizontal:"right", vertical:"center"}, border:_xlBorder(),
      numFmt:'#,##0" IQD"'};
    case "warn": return {
      font:{sz:10, bold:true, color:{rgb:XLC.orange}},
      fill:{fgColor:{rgb: alt?XLC.bgAlt:XLC.white}},
      alignment:{horizontal:"right", vertical:"center"}, border:_xlBorder(),
      numFmt:"#,##0.00"};
    case "date": return {
      font:{sz:10, color:{rgb:XLC.ink}},
      fill:{fgColor:{rgb: alt?XLC.bgAlt:XLC.white}},
      alignment:{horizontal:"center", vertical:"center"}, border:_xlBorder()};
    case "total": return {
      font:{bold:true, sz:11, color:{rgb:XLC.navy}},
      fill:{fgColor:{rgb:XLC.gold}}, alignment:{vertical:"center"},
      border:{top:{style:"medium",color:{rgb:XLC.navy}}, bottom:{style:"medium",color:{rgb:XLC.navy}},
              left:{style:"thin",color:{rgb:XLC.goldDark}}, right:{style:"thin",color:{rgb:XLC.goldDark}}}};
    case "totalNum": return {
      font:{bold:true, sz:11, color:{rgb:XLC.navy}},
      fill:{fgColor:{rgb:XLC.gold}}, alignment:{horizontal:"right", vertical:"center"},
      border:{top:{style:"medium",color:{rgb:XLC.navy}}, bottom:{style:"medium",color:{rgb:XLC.navy}},
              left:{style:"thin",color:{rgb:XLC.goldDark}}, right:{style:"thin",color:{rgb:XLC.goldDark}}},
      numFmt:"#,##0.00"};
    case "note": return {
      font:{italic:true, sz:9, color:{rgb:XLC.muted}},
      alignment:{vertical:"center", wrapText:true}};
    case "badge": return {
      font:{bold:true, sz:9, color:{rgb:XLC.white}},
      fill:{fgColor:{rgb:A}}, alignment:{horizontal:"center", vertical:"center"},
      border:_xlBorder(A)};
    default: return {
      font:{sz:10, color:{rgb:XLC.ink}},
      fill:{fgColor:{rgb: alt?XLC.bgAlt:XLC.white}},
      alignment:{vertical:"center", wrapText:true}, border:_xlBorder()};
  }
}

Object.assign(window,{XLC, xlStyle});

// Dress an ALREADY-BUILT worksheet. Used where a sheet has intricate formula
// logic that must not be touched: the cells keep their values and formulas,
// and only presentation is added. `spec.rows` maps a 0-based row index to a
// style name; `spec.match` lets a rule be chosen from the row's first cell.
function xlDress(ws, spec){
  if(!ws || !ws["!ref"]) return ws;
  const R = XLSX.utils.decode_range(ws["!ref"]);
  const s = spec||{};
  for(let r=R.s.r; r<=R.e.r; r++){
    // A rule may be set explicitly by index, or inferred from the label cell.
    let name = s.rows && s.rows[r];
    if(!name && s.match){
      const first = ws[XLSX.utils.encode_cell({r, c:0})];
      const label = first ? String(first.v||"") : "";
      for(const [re, nm] of s.match){ if(re.test(label)){ name = nm; break; } }
    }
    for(let c=R.s.c; c<=R.e.c; c++){
      const addr = XLSX.utils.encode_cell({r,c});
      const cell = ws[addr];
      if(!cell) continue;
      // An explicit per-cell rule outranks everything else.
      const exact = s.cells && s.cells[r+","+c];
      if(exact){ cell.s = xlStyle(exact, r%2===1, s.accent); continue; }
      let use = name;
      if(!use){
        // A column rule wins for data cells: it is what carries the currency
        // format, and $ vs IQD must never be decided row by row.
        const byCol = s.colStyles && s.colStyles[c];
        use = byCol ? byCol : ((cell.t==="n" || cell.f) ? "num" : "cell");
      } else if(use==="header" || use==="section" || use==="title" || use==="total"){
        // Totals rows keep their number alignment on numeric cells.
        if(use==="total" && (cell.t==="n" || cell.f)) use="totalNum";
      }
      cell.s = xlStyle(use, r%2===1, s.accent);
    }
  }
  if(s.cols)   ws["!cols"] = s.cols;
  if(s.rowsHt) ws["!rows"] = s.rowsHt;
  return ws;
}
Object.assign(window,{xlDress});
