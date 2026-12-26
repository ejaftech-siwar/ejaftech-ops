// ═══════════════════════════════════════════════════════════════════════════
//  MULTI-SYSTEM MAINTENANCE REPORT  (v275)
//
//  A maintenance visit to a site rarely touches one system. The engineer
//  services the CCTV, the access control, the fire alarm and the UPS in the
//  same visit, and the client wants ONE document for it: what was done on
//  each system, what was found wrong, and what is recommended — system by
//  system, then gathered into one action list at the end.
//
//  The PM report could only describe one system per document, and the System
//  Reports are inspection certificates (checklists and device results) rather
//  than maintenance narratives. This is the third mode of the PM report:
//
//    Report details      client, site, visit, type, team, any extra field
//    Executive summary   rich text
//    Per system          status · description · issues & findings ·
//                        recommendations · checklist · equipment · extra
//                        sections · photographs
//    Action register     every open issue and recommendation, ranked
//    Conclusion, extra sections, general photographs, site plans, signatures
//
//  Everything is optional and everything left blank is left OUT of the
//  document — the rule the other reports follow. Saved and reopened through
//  the shared savedReports collection like every other generator.
// ═══════════════════════════════════════════════════════════════════════════

window._pmx = window._pmx || {
  client:"", clientOther:false, project:"", projectOther:false, site:"", siteOther:false,
  contractRef:"", reportNo:"", mtype:"", freq:"", date:"", timeIn:"", timeOut:"", from:"", to:"",
  preparedBy:"", preparedByOther:false, team:"", clientRep:"", clientRepTitle:"",
  approvedBy:"", approvedByOther:false,
  summary:"", conclusion:"", extra:[], sections:[],
  noOverview:false, noRegister:false, noStd:false,
};
window._pmxSystems = window._pmxSystems || [];
window._pmxPhotos  = window._pmxPhotos  || [];
window._pmxPlans   = window._pmxPlans   || [];

const PMX_MTYPES = ["Preventive maintenance (PPM)","Corrective maintenance","Emergency call-out","Inspection & testing","Warranty visit"];
const PMX_FREQ   = ["Monthly","Bi-monthly","Quarterly","Semi-annual","Annual","One-off visit"];
const PMX_STATUS = [
  {v:"Operational",             s:"Operational",    ic:"✓",  bg:"#E8F5E9", fg:"#2E7D32"},
  {v:"Operational with remarks", s:"With remarks",  ic:"!",       bg:"#FFF8E1", fg:"#8F6E22"},
  {v:"Partially operational",   s:"Partial",        ic:"◐",  bg:"#FFF3E0", fg:"#E65100"},
  {v:"Out of service",          s:"Out of service", ic:"✕",  bg:"#FDECEA", fg:"#C62828"},
  {v:"Not inspected",           s:"Not inspected",  ic:"—",  bg:"#ECEFF1", fg:"#5B6C86"},
];
const PMX_SEV = [
  {v:"Critical",    bg:"#C62828", fg:"#FFFFFF", rank:0},
  {v:"Major",       bg:"#FDECEA", fg:"#C62828", rank:1},
  {v:"Minor",       bg:"#FFF3E0", fg:"#E65100", rank:2},
  {v:"Observation", bg:"#E3F2FD", fg:"#1565C0", rank:4},
];
// v339: issue status in the shared status set. Plain hex (STATUS_COLORS),
// not theme tokens, because the same list colours the printed report and
// _pmxInk() compares the value as text.
const PMX_IST = [
  {v:"Open",                    ...STATUS_COLORS.open},
  {v:"Fixed on site",           ...STATUS_COLORS.done},
  {v:"Pending spare parts",     ...STATUS_COLORS.pending},
  {v:"Pending client approval", ...STATUS_COLORS.pending},
  {v:"Monitoring",              ...STATUS_COLORS.progress},
];
const PMX_PRI = [
  {v:"High",   bg:"#FDECEA", fg:"#C62828", rank:1},
  {v:"Medium", bg:"#FFF3E0", fg:"#E65100", rank:2},
  {v:"Low",    bg:"#E8F5E9", fg:"#2E7D32", rank:3},
];
const PMX_ROWS = {
  equip:  () => ({item:"", qty:"", ok:"", faulty:"", remark:""}),
  issues: () => ({d:"", loc:"", sev:"Minor", st:"Open", act:""}),
  // Every recommendation carries an id so 📌 Follow-up can track it (v276).
  recs:   () => ({id:"r" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), d:"", pri:"Medium", resp:"Client", due:""}),
  checks: () => ({d:"", s:"Pass", r:""}),
  extra:  () => ({title:"", body:""}),
};

// The company's own name, as the branding settings spell it.
function _pmxCo(){
  try{ const b = brandCfg(); return String(b.footerLeft || "").split("·")[0].trim() || "EJAF Technology"; }
  catch(e){ return "EJAF Technology"; }
}
function _pmxResp(){ return ["Client", _pmxCo(), "Vendor / manufacturer", "Third party"]; }

// The catalogue a system is chosen from: the ELV sub-systems the integrated
// System Report already defines (with their checklists and standards), plus
// FM-200 — EJAF's own test format — and a free one for anything else.
function _pmxTypes(){
  const out = (typeof ELV_SUBS !== "undefined" ? ELV_SUBS : []).map(s => ({id:s.id, name:s.name, icon:s.icon, color:s.color}));
  out.push({id:"fm200", name:"Fire Suppression (FM-200)", icon:"\u{1F9EF}", color:"#B71C1C"});
  out.push({id:"other", name:"", icon:"\u{1F9E9}", color:"#455A64"});
  return out;
}
function _pmxType(id){ const T = _pmxTypes(); return T.find(t => t.id === id) || T[T.length - 1]; }
function _pmxShort(t){ return t.id === "other" ? "Other system" : String(t.name || "").split(" / ")[0]; }
function _pmxStdChecks(type){
  if(type === "fm200") return (typeof FM_CHK_ITEMS !== "undefined") ? FM_CHK_ITEMS.map(x => x[1]) : [];
  if(typeof ELV_SUBS === "undefined" || !ELV_SUBS.some(s => s.id === type)) return [];
  try{ return (getSysCheckItems(type) || []).slice(); }catch(e){ return []; }
}
function _pmxStdRef(type){
  if(type === "fm200") return "NFPA 2001 · ISO 14520";
  if(typeof ELV_SUBS === "undefined" || !ELV_SUBS.some(s => s.id === type)) return "";
  try{ return String(chkGroup(type).standards || ""); }catch(e){ return ""; }
}
function _pmxStatusOf(v){ return PMX_STATUS.find(x => x.v === v) || PMX_STATUS[0]; }
function _pmxOf(list, v){ return list.find(x => x.v === v) || {v, bg:"#ECEFF1", fg:"#5B6C86", rank:5}; }
// The colour a severity / status / priority reads in on the white form: its
// own ink, or its fill where the ink is white (the solid red "Critical").
function _pmxInk(o){ return (o && o.fg && String(o.fg).toUpperCase() !== "#FFFFFF") ? o.fg : ((o && o.bg) || "#5B6C86"); }
function _pmxNew(type){
  const t = _pmxType(type);
  return {id:"s" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), type:t.id, name:t.name || "",
    status:"Operational", location:"", brand:"", qty:"", desc:"", equip:[], checks:[], issues:[], recs:[], extra:[]};
}
// A saved report, or one blanked by "Start a new one", must still have every
// list the form expects; a missing array is a crash on the next repaint.
function _pmxNorm(){
  const P = window._pmx;
  if(!Array.isArray(P.extra)) P.extra = [];
  if(!Array.isArray(P.sections)) P.sections = [];
  if(!Array.isArray(window._pmxSystems)) window._pmxSystems = [];
  if(!Array.isArray(window._pmxPhotos)) window._pmxPhotos = [];
  if(!Array.isArray(window._pmxPlans)) window._pmxPlans = [];
  window._pmxSystems.forEach(s => {
    ["equip", "checks", "issues", "recs", "extra"].forEach(k => { if(!Array.isArray(s[k])) s[k] = []; });
    if(!s.id) s.id = "s" + Math.random().toString(36).slice(2, 9);
    if(!s.status) s.status = "Operational";
    // Older recommendations get the same id 📌 Follow-up already knows them by.
    s.recs.forEach((r, j) => { if(r && !r.id) r.id = s.id + "_" + j; });
  });
}
function _pmxDirty(){ if(typeof srMarkDirty === "function") srMarkDirty(); }
function _pmxOpen(key, v){ window._secOpen = window._secOpen || {}; window._secOpen[key] = v; }

// ─── Edits ─────────────────────────────────────────────────────────────────
window.pmxSet = function(k, v){ window._pmx[k] = v; _pmxDirty(); };
window.pmxFlag = function(k, on){ window._pmx[k] = !on; _pmxDirty(); render(); };
window.pmxAddSystem = function(type){
  _pmxNorm();
  const s = _pmxNew(type);
  window._pmxSystems.push(s);
  _pmxOpen("pmx_" + s.id, true);
  _pmxDirty();
  render();
  setTimeout(() => { const el = document.getElementById("pmxs_" + s.id); if(el) el.scrollIntoView({behavior:"smooth", block:"start"}); }, 80);
};
window.pmxDelSystem = function(i){
  const s = window._pmxSystems[i];
  if(!s) return;
  const used = rptFilled(s.desc) || s.issues.length || s.recs.length || s.equip.length || s.checks.length || s.extra.length
    || (window._pmxPhotos || []).some(p => p.sys === s.id);
  if(used && !confirm(`Remove "${s.name || "this system"}" and everything written under it?`)) return;
  window._pmxSystems.splice(i, 1);
  window._pmxPhotos = (window._pmxPhotos || []).filter(p => p.sys !== s.id);
  _pmxDirty();
  render();
};
window.pmxMoveSystem = function(i, d){
  const a = window._pmxSystems, j = i + d;
  if(j < 0 || j >= a.length) return;
  const t = a[i]; a[i] = a[j]; a[j] = t;
  _pmxDirty();
  render();
};
window.pmxSys = function(i, k, v){
  const s = window._pmxSystems[i];
  if(!s) return;
  s[k] = v;
  _pmxDirty();
  if(k === "name"){ const t = document.getElementById("pmxt_" + s.id); if(t) t.textContent = v || "Untitled system"; }
};
// Status repaints itself and the card's chip in place — a tap must not throw
// the page back to the top.
window.pmxSysStatus = function(i, v, el){
  const s = window._pmxSystems[i];
  if(!s) return;
  s.status = v;
  _pmxDirty();
  const grp = el && el.closest ? el.closest(".pmx-st") : null;
  if(!grp){ render(); return; }
  grp.querySelectorAll(".pmx-stb").forEach(b => {
    const on = b.getAttribute("data-v") === v, o = _pmxStatusOf(b.getAttribute("data-v"));
    b.classList.toggle("on", on);
    b.style.cssText = on ? `background:${o.fg};color:#fff;border-color:${o.fg}` : "";
  });
  const chip = document.getElementById("pmxc_" + s.id);
  if(chip){ const o = _pmxStatusOf(v); chip.textContent = v; chip.style.background = o.bg; chip.style.color = o.fg; }
};
window.pmxRow = function(i, list, j, k, v){
  const s = window._pmxSystems[i];
  if(!s || !Array.isArray(s[list]) || !s[list][j]) return;
  s[list][j][k] = v;
  _pmxDirty();
  if(list === "equip" && (k === "qty" || k === "ok" || k === "faulty")){
    const t = document.getElementById("pmxq_" + s.id);      // v342: "pmxt_" is the system's own title, which became "Totals — …"
    if(t) t.innerHTML = _pmxEqTotHTML(s);
  }
};
window.pmxRowSel = function(i, list, j, k, v, el){
  window.pmxRow(i, list, j, k, v);
  const row = el && el.closest ? el.closest(".pmx-row") : null;
  if(row && list === "issues" && k === "sev") row.style.borderInlineStartColor = _pmxInk(_pmxOf(PMX_SEV, v));
  if(row && list === "recs" && k === "pri") row.style.borderInlineStartColor = _pmxInk(_pmxOf(PMX_PRI, v));
  if(el && el.style && k !== "resp"){ el.style.color = _pmxInk(list === "issues" ? _pmxOf(k === "sev" ? PMX_SEV : PMX_IST, v) : _pmxOf(PMX_PRI, v)); }
  _pmxCounts(i);
};
window.pmxAddRow = function(i, list){
  const s = window._pmxSystems[i];
  if(!s || !PMX_ROWS[list]) return;
  if(!Array.isArray(s[list])) s[list] = [];
  s[list].push(PMX_ROWS[list]());
  _pmxOpen("pmx_" + s.id + "_" + list, true);
  _pmxDirty();
  render();
  setTimeout(() => {
    const box = document.getElementById("sec_pmx_" + s.id + "_" + list);
    const rows = box ? box.querySelectorAll(".pmx-row, .pmx-chk") : [];
    const last = rows.length ? rows[rows.length - 1] : null;
    const f = last && last.querySelector("textarea, input:not([type=date]):not([type=file])");
    if(f){ try{ f.focus({preventScroll:true}); }catch(e){} last.scrollIntoView({behavior:"smooth", block:"center"}); }
  }, 60);
};
window.pmxDelRow = function(i, list, j){
  const s = window._pmxSystems[i];
  if(!s || !Array.isArray(s[list])) return;
  const r = s[list][j];
  const used = r && Object.keys(r).some(k => !["id","sev","st","pri","resp","s"].includes(k) && rptFilled(r[k]));
  if(used && list === "extra" && !confirm("Remove this section and its text?")) return;
  s[list].splice(j, 1);
  _pmxDirty();
  render();
};
window.pmxLoadChecks = function(i){
  const s = window._pmxSystems[i];
  if(!s) return;
  const items = _pmxStdChecks(s.type);
  if(!items.length){ toast("No standard checklist for this system — add your own items"); return; }
  if(s.checks.length && !confirm("Replace the current checklist with the standard one?")) return;
  s.checks = items.map(d => ({d, s:"Pass", r:""}));
  _pmxOpen("pmx_" + s.id + "_checks", true);
  _pmxDirty();
  render();
  toast(`✓ ${items.length} check items loaded — mark anything that failed`);
};
window.pmxChk = function(i, j, v, el){
  const s = window._pmxSystems[i];
  if(!s || !s.checks[j]) return;
  s.checks[j].s = v;
  _pmxDirty();
  if(el && typeof statPaint === "function" && statPaint(el, v)){ _pmxCounts(i); return; }
  render();
};
window.pmxChkAll = function(i, v){
  const s = window._pmxSystems[i];
  if(!s) return;
  s.checks.forEach(c => { c.s = v; });
  _pmxDirty();
  render();
};
// The counts in a system's sub-headings follow edits without a repaint.
function _pmxCounts(i){
  const s = window._pmxSystems[i];
  if(!s) return;
  const set = (k, t) => { const el = document.getElementById("pmxn_pmx_" + s.id + "_" + k); if(el) el.textContent = t; };
  set("issues", _pmxIssCount(s));
  set("checks", _pmxChkCount(s));
  const m = document.getElementById("pmxm_" + s.id);
  if(m) m.textContent = _pmxMeta(s);
}
function _pmxOpenIssues(s){ return (s.issues || []).filter(x => rptFilled(x.d) && x.st !== "Fixed on site"); }
function _pmxIssCount(s){
  const all = (s.issues || []).length, open = (s.issues || []).filter(x => x.st !== "Fixed on site").length;
  return all ? (open === all ? String(all) : `${open} open / ${all}`) : "0";
}
function _pmxChkCount(s){
  const n = (s.checks || []).length, f = (s.checks || []).filter(c => c.s === "Fail").length;
  return n ? (f ? `${n} · ${f} failed` : String(n)) : "0";
}
function _pmxMeta(s){
  const bits = [];
  const oi = (s.issues || []).filter(x => x.st !== "Fixed on site").length;
  if(s.issues && s.issues.length) bits.push(`${oi} open issue${oi === 1 ? "" : "s"}`);
  if(s.recs && s.recs.length) bits.push(`${s.recs.length} recommendation${s.recs.length === 1 ? "" : "s"}`);
  if(s.checks && s.checks.length){ const f = s.checks.filter(c => c.s === "Fail").length; bits.push(f ? `${f} check${f === 1 ? "" : "s"} failed` : `${s.checks.length} checks`); }
  if(s.location) bits.push(s.location);
  return bits.join(" · ") || "Tap to fill in";
}

// Report-level custom fields and sections.
window.pmxAddField = function(){ _pmxNorm(); window._pmx.extra.push({label:"", value:""}); _pmxDirty(); render(); };
window.pmxDelField = function(j){ window._pmx.extra.splice(j, 1); _pmxDirty(); render(); };
window.pmxField = function(j, k, v){ const x = window._pmx.extra[j]; if(x){ x[k] = v; _pmxDirty(); } };
window.pmxAddSection = function(){ _pmxNorm(); window._pmx.sections.push({title:"", body:""}); _pmxDirty(); render(); };
window.pmxDelSection = function(j){
  const x = window._pmx.sections[j];
  if(x && (rptFilled(x.title) || rptFilled(x.body)) && !confirm("Remove this section and its text?")) return;
  window._pmx.sections.splice(j, 1);
  _pmxDirty();
  render();
};
window.pmxSection = function(j, k, v){ const x = window._pmx.sections[j]; if(x){ x[k] = v; _pmxDirty(); } };

// Photographs: one allowance for the whole report, each tagged with the
// system it belongs to ("" = general) and an optional caption.
window.pmxAddPhotos = async function(input, sysId){
  try{
    const files = Array.from((input && input.files) || []), rep = window._pmx;
    input.value = "";
    for(const f of files){
      if(window._pmxPhotos.length >= photoMax()){ toast(`Up to ${photoMax()} photos per report`); break; }
      const b64 = await compressImage(f, 1024, 0.6);
      // v347: another report was opened, or the system removed, while the photo was
      // being prepared: it went into that report, unseen, and used up its allowance.
      if(window._pmx !== rep || (sysId && !(window._pmxSystems || []).some(s => s.id === sysId))) return;
      const kb = base64SizeKB(b64);
      if(kb > 500){ toast(`Image too large (${kb} KB). Skipped.`); continue; }
      window._pmxPhotos.push({data:b64, sizeKB:kb, sys:String(sysId || ""), caption:""});
    }
    _pmxDirty();
    render();
  }catch(e){ toast("Photo error: " + (e.message || "failed")); }
};
window.pmxDelPhoto = function(gi){ (window._pmxPhotos || []).splice(gi, 1); _pmxDirty(); render(); };
window.pmxPhotoCap = function(gi, v){ const p = (window._pmxPhotos || [])[gi]; if(p){ p.caption = v; _pmxDirty(); } };

// Systems and equipment from Assets: one system per ELV discipline found on
// the project's register, its equipment grouped by device and model with the
// count. Systems already in the report keep what has been written in them.
window.pmxFromAssets = function(){
  _pmxNorm();
  const proj = String(window._pmx.project || "").trim();
  if(!proj){ toast("⚠ Choose the project first"); return; }
  const devs = (state.devices || []).filter(d => String(d.project || "").trim() === proj);
  if(!devs.length){ toast("No devices are registered for this project in Assets"); return; }
  const groups = {};
  devs.forEach(d => {
    const sub = (typeof elvSubForName === "function") ? elvSubForName(d.system) : null;
    const id = sub ? sub.id : (/fm-?200|suppression|clean agent/i.test(d.system || "") ? "fm200" : "");
    if(id) (groups[id] = groups[id] || []).push(d);
  });
  const order = _pmxTypes().map(t => t.id);
  const ids = Object.keys(groups).sort((a, b) => order.indexOf(a) - order.indexOf(b));
  if(!ids.length){ toast("This project's devices have no System set — tag them in Assets → System"); return; }
  let added = 0, filled = 0;
  ids.forEach(id => {
    let s = window._pmxSystems.find(x => x.type === id);
    if(!s){ s = _pmxNew(id); window._pmxSystems.push(s); added++; }
    if(!s.equip.length){
      const by = {};
      groups[id].forEach(d => { const k = [d.deviceName || d.name, d.model].filter(Boolean).join(" — ") || "Device"; by[k] = (by[k] || 0) + 1; });
      s.equip = Object.keys(by).sort().map(k => ({item:k, qty:String(by[k]), ok:"", faulty:"", remark:""}));
      if(!s.qty) s.qty = String(groups[id].length);
      filled++;
    }
  });
  _pmxDirty();
  render();
  toast(`✓ ${added} system${added === 1 ? "" : "s"} added · equipment listed for ${filled}`);
};
window.pmxFoldAll = function(open){
  (window._pmxSystems || []).forEach(s => _pmxOpen("pmx_" + s.id, !!open));
  render();
};
window.pmxGoto = function(id){
  _pmxOpen("pmx_" + id, true);
  const body = document.getElementById("sec_pmx_" + id);
  if(body && body.style.display === "none"){ body.style.display = ""; const h = document.getElementById("sech_pmx_" + id); if(h) h.textContent = "▾"; }
  const el = document.getElementById("pmxs_" + id);
  if(el) el.scrollIntoView({behavior:"smooth", block:"start"});
};

// ─── Form ──────────────────────────────────────────────────────────────────
function _pmxBadge(t){ return `<span style="background:var(--acc,#C9A84C);color:var(--acc-on,#1B3A6B);font-weight:800;border-radius:8px;padding:2px 8px;font-size:12px">${t}</span>`; }
function _pmxSub(key, icon, title, count, body, defOpen){
  const so = window._secOpen || {};
  const open = Object.prototype.hasOwnProperty.call(so, key) ? so[key] : !!defOpen;
  const K = escapeHtml(key);
  return `<div class="pmx-sub">
    <div class="pmx-sub-h" onclick="secToggle(${jsArg(key)})">
      <span>${icon}</span><b>${escapeHtml(title)}</b>${count != null ? `<span class="pmx-cnt" id="pmxn_${K}">${escapeHtml(String(count))}</span>` : ""}
      <span class="pmx-chev" id="sech_${K}">${open ? "▾" : "▸"}</span>
    </div>
    <div class="pmx-sub-b" id="sec_${K}" style="display:${open ? "" : "none"}">${body}</div>
  </div>`;
}
function _pmxOpts(list, cur){ return list.map(o => { const v = typeof o === "string" ? o : o.v; return `<option ${v === cur ? "selected" : ""}>${escapeHtml(v)}</option>`; }).join(""); }

function _pmxIssuesHTML(s, i){
  return s.issues.map((r, j) => {
    const sv = _pmxOf(PMX_SEV, r.sev), stv = _pmxOf(PMX_IST, r.st);
    const bar = _pmxInk(sv);
    return `<div class="pmx-row" style="border-inline-start-color:${bar}">
      <div class="pmx-row-h">
        <span class="pmx-rn">I${j + 1}</span>
        <select class="pmx-sel" style="color:${bar}" onchange="pmxRowSel(${i},'issues',${j},'sev',this.value,this)">${_pmxOpts(PMX_SEV, r.sev)}</select>
        <select class="pmx-sel" style="color:${stv.fg}" onchange="pmxRowSel(${i},'issues',${j},'st',this.value,this)">${_pmxOpts(PMX_IST, r.st)}</select>
        <button type="button" class="pmx-x" title="Remove" onclick="pmxDelRow(${i},'issues',${j})">×</button>
      </div>
      <textarea class="pmx-ta" rows="2" placeholder="Issue or finding — what is wrong and what it affects" oninput="pmxRow(${i},'issues',${j},'d',this.value)">${escapeHtml(r.d || "")}</textarea>
      <div class="pmx-2">
        <input value="${escapeHtml(r.loc || "")}" placeholder="Location / device" oninput="pmxRow(${i},'issues',${j},'loc',this.value)">
        <input value="${escapeHtml(r.act || "")}" placeholder="Action taken on site" oninput="pmxRow(${i},'issues',${j},'act',this.value)">
      </div>
    </div>`;
  }).join("") + `<button type="button" class="btn btn-sm btn-secondary" onclick="pmxAddRow(${i},'issues')">+ Add issue</button>`;
}
function _pmxRecsHTML(s, i){
  const resp = _pmxResp();
  return s.recs.map((r, j) => {
    const pv = _pmxOf(PMX_PRI, r.pri);
    const respList = resp.includes(r.resp) || !r.resp ? resp : resp.concat([r.resp]);
    return `<div class="pmx-row" style="border-inline-start-color:${pv.fg}">
      <div class="pmx-row-h">
        <span class="pmx-rn">R${j + 1}</span>
        <select class="pmx-sel" style="color:${pv.fg}" onchange="pmxRowSel(${i},'recs',${j},'pri',this.value,this)">${_pmxOpts(PMX_PRI, r.pri)}</select>
        <select class="pmx-sel" onchange="pmxRowSel(${i},'recs',${j},'resp',this.value,this)">${_pmxOpts(respList, r.resp)}</select>
        <button type="button" class="pmx-x" title="Remove" onclick="pmxDelRow(${i},'recs',${j})">×</button>
      </div>
      <textarea class="pmx-ta" rows="2" placeholder="Recommendation — what should be done, and why" oninput="pmxRow(${i},'recs',${j},'d',this.value)">${escapeHtml(r.d || "")}</textarea>
      <label class="pmx-mini">Target date<input type="date" value="${escapeHtml(r.due || "")}" onchange="pmxRow(${i},'recs',${j},'due',this.value)"></label>
    </div>`;
  }).join("") + `<button type="button" class="btn btn-sm btn-secondary" onclick="pmxAddRow(${i},'recs')">+ Add recommendation</button>`
    + (s.recs.length ? `<div style="font-size:10.5px;color:var(--muted);margin-top:6px;line-height:1.5">\u{1F4CC} Once the report is saved, its recommendations appear in <b>Follow-up</b>, ready to be priced into a quotation.</div>` : "");
}
// v347: a count saved in Arabic digits (reports kept from before v330) was left out of the totals.
function _pmxNum(v){ const x = Number(_digitsAscii(String(v == null ? "" : v)).replace(/[^0-9.\-]/g, "")); return isFinite(x) ? x : 0; }
// Totals line under the equipment rows: only the counts that were entered,
// and a warning when a line reports more working + faulty than installed.
function _pmxEqTotHTML(s){
  const eq = s.equip || [];
  if(!eq.length) return "";
  const tot = eq.reduce((a, r) => { a.q += _pmxNum(r.qty); a.o += _pmxNum(r.ok); a.f += _pmxNum(r.faulty); return a; }, {q:0, o:0, f:0});
  const has = k => eq.some(r => rptFilled(r[k]));
  const parts = [];
  if(has("qty")) parts.push(`installed ${tot.q}`);
  if(has("ok")) parts.push(`working ${tot.o}`);
  if(has("faulty")) parts.push(`faulty ${tot.f}`);
  const bad = eq.map((r, j) => (rptFilled(r.qty) && _pmxNum(r.ok) + _pmxNum(r.faulty) > _pmxNum(r.qty)) ? j + 1 : 0).filter(Boolean);
  return (parts.length ? `Totals — ${parts.join(" · ")}` : "Totals appear once quantities are entered")
    + (bad.length ? `<div style="color:#C62828;font-weight:700;margin-top:3px">⚠ Working + faulty is more than installed on line ${bad.join(", ")}</div>` : "");
}
function _pmxEquipHTML(s, i){
  return s.equip.map((r, j) => `<div class="pmx-row">
      <div class="pmx-row-h">
        <span class="pmx-rn">${j + 1}</span>
        <input class="pmx-grow" value="${escapeHtml(r.item || "")}" placeholder="Item / model — e.g. Dome camera DS-2CD2143" oninput="pmxRow(${i},'equip',${j},'item',this.value)">
        <button type="button" class="pmx-x" title="Remove" onclick="pmxDelRow(${i},'equip',${j})">×</button>
      </div>
      <div class="pmx-3">
        <label>Installed<input inputmode="numeric" value="${escapeHtml(r.qty || "")}" oninput="pmxRow(${i},'equip',${j},'qty',this.value)"></label>
        <label>Working<input inputmode="numeric" value="${escapeHtml(r.ok || "")}" oninput="pmxRow(${i},'equip',${j},'ok',this.value)"></label>
        <label>Faulty<input inputmode="numeric" value="${escapeHtml(r.faulty || "")}" oninput="pmxRow(${i},'equip',${j},'faulty',this.value)"></label>
      </div>
      <input value="${escapeHtml(r.remark || "")}" placeholder="Remarks" oninput="pmxRow(${i},'equip',${j},'remark',this.value)">
    </div>`).join("")
    + (s.equip.length ? `<div class="pmx-tot" id="pmxq_${escapeHtml(s.id)}">${_pmxEqTotHTML(s)}</div>` : "")
    + `<button type="button" class="btn btn-sm btn-secondary" onclick="pmxAddRow(${i},'equip')">+ Add item</button>`;
}
function _pmxChecksHTML(s, i){
  const std = _pmxStdChecks(s.type).length;
  const ref = _pmxStdRef(s.type);
  return `<div class="pmx-tools">
      ${std ? `<button type="button" class="btn btn-sm" style="background:var(--t2E5FA3,#2E5FA3);color:#fff;border:none" onclick="pmxLoadChecks(${i})">⬇ Load standard checklist (${std})</button>` : ""}
      ${s.checks.length ? `<button type="button" class="btn btn-sm btn-secondary" onclick="pmxChkAll(${i},'Pass')">✓ All pass</button>` : ""}
    </div>
    ${s.checks.map((c, j) => `<div class="pmx-chk">
      <span class="pmx-rn">${String(j + 1).padStart(2, "0")}</span>
      <input class="pmx-grow" value="${escapeHtml(c.d || "")}" placeholder="Check item" oninput="pmxRow(${i},'checks',${j},'d',this.value)">
      ${statPills(c.s || "Pass", `pmxChk(${i},${j},'__V__',__EL__)`)}
      <input class="pmx-rm" value="${escapeHtml(c.r || "")}" placeholder="Remarks" oninput="pmxRow(${i},'checks',${j},'r',this.value)">
      <button type="button" class="pmx-x" title="Remove" onclick="pmxDelRow(${i},'checks',${j})">×</button>
    </div>`).join("")}
    <button type="button" class="btn btn-sm btn-secondary" style="margin-top:8px" onclick="pmxAddRow(${i},'checks')">+ Add check item</button>
    ${ref && s.checks.length ? `<div class="pmx-hint" style="display:block;margin:8px 0 0">Reference standards: ${escapeHtml(ref)}</div>` : ""}`;
}
function _pmxExtraHTML(s, i){
  return s.extra.map((x, j) => `<div class="pmx-row">
      <div class="pmx-row-h">
        <input class="pmx-grow" value="${escapeHtml(x.title || "")}" placeholder="Section title — e.g. Spare parts used, Readings, Software versions" oninput="pmxRow(${i},'extra',${j},'title',this.value)">
        <button type="button" class="pmx-x" title="Remove" onclick="pmxDelRow(${i},'extra',${j})">×</button>
      </div>
      ${narrField(`_pmxSystems.${i}.extra.${j}.body`, {ph:"Write the section — tables, lists and colours are all available", label:x.title || "Additional section", dirty:true, minH:120})}
    </div>`).join("") + `<button type="button" class="btn btn-sm btn-secondary" onclick="pmxAddRow(${i},'extra')">+ Add section</button>`;
}
function _pmxPhotosHTML(sysId){
  const all = window._pmxPhotos || [];
  const mine = all.map((p, gi) => ({p, gi})).filter(x => String(x.p.sys || "") === String(sysId || ""));
  return `<label class="btn btn-sm btn-secondary" style="cursor:pointer">\u{1F4F7} Add photos
      <input type="file" accept="image/*" multiple style="display:none" onchange="pmxAddPhotos(this,${jsArg(String(sysId || ""))})"></label>
    <span class="pmx-hint">${all.length} / ${photoMax()} in this report</span>
    ${mine.length ? `<div class="pmx-ph">${mine.map(({p, gi}) => `<div class="pmx-phi">
        <img src="${escapeHtml(p.data)}" alt="">
        <button type="button" class="pmx-phx" title="Remove" onclick="pmxDelPhoto(${gi})">×</button>
        <button type="button" class="pmx-pha" title="Annotate" onclick="annoOpen('_pmxPhotos',${gi})">✎</button>
        <input value="${escapeHtml(p.caption || "")}" placeholder="Caption" oninput="pmxPhotoCap(${gi},this.value)">
      </div>`).join("")}</div>` : ""}`;
}
function _pmxStatusPills(i, cur){
  return `<div class="pmx-st">${PMX_STATUS.map(o => {
    const on = o.v === cur;
    return `<button type="button" class="pmx-stb${on ? " on" : ""}" data-v="${escapeHtml(o.v)}" style="${on ? `background:${o.fg};color:#fff;border-color:${o.fg}` : ""}" onclick="pmxSysStatus(${i},${jsArg(o.v)},this)">${o.ic} ${escapeHtml(o.s)}</button>`;
  }).join("")}</div>`;
}
function _pmxSystemCard(s, i, n){
  const t = _pmxType(s.type), st = _pmxStatusOf(s.status);
  const key = "pmx_" + s.id;
  const so = window._secOpen || {};
  const open = Object.prototype.hasOwnProperty.call(so, key) ? so[key] : n <= 2;
  const photos = (window._pmxPhotos || []).filter(p => p.sys === s.id).length;
  return `<div class="card pmx-sys" id="pmxs_${escapeHtml(s.id)}" style="border-inline-start:4px solid ${t.color}">
    <div class="pmx-sys-h" onclick="secToggle(${jsArg(key)})">
      <span class="pmx-no" style="background:${t.color}">${i + 1}</span>
      <span class="pmx-ic">${t.icon}</span>
      <div class="pmx-sys-t"><b id="pmxt_${escapeHtml(s.id)}">${escapeHtml(s.name || "Untitled system")}</b><span class="pmx-sys-m" id="pmxm_${escapeHtml(s.id)}">${escapeHtml(_pmxMeta(s))}</span></div>
      <span class="pmx-chip" id="pmxc_${escapeHtml(s.id)}" style="background:${st.bg};color:${st.fg}">${escapeHtml(s.status || "Operational")}</span>
      <span class="pmx-chev" id="sech_${key}">${open ? "▾" : "▸"}</span>
    </div>
    <div class="pmx-body" id="sec_${key}" style="display:${open ? "" : "none"}">
      <div class="pmx-acts">
        <button type="button" class="btn btn-sm btn-secondary" title="Move up" ${i === 0 ? "disabled" : ""} onclick="pmxMoveSystem(${i},-1)">↑</button>
        <button type="button" class="btn btn-sm btn-secondary" title="Move down" ${i === n - 1 ? "disabled" : ""} onclick="pmxMoveSystem(${i},1)">↓</button>
        <button type="button" class="btn btn-sm" style="background:#FDECEA;color:#C62828;border:none" onclick="pmxDelSystem(${i})">✕ Remove system</button>
      </div>
      <div class="form-grid">
        <div class="field" style="grid-column:1/-1"><label>System name</label>
          <input value="${escapeHtml(s.name || "")}" placeholder="e.g. CCTV — Building A" oninput="pmxSys(${i},'name',this.value)"></div>
        <div class="field"><label>Location / area</label>
          <input value="${escapeHtml(s.location || "")}" placeholder="e.g. Ground floor, server room" oninput="pmxSys(${i},'location',this.value)"></div>
        <div class="field"><label>Make / model</label>
          <input value="${escapeHtml(s.brand || "")}" placeholder="e.g. Hikvision NVR 7732" oninput="pmxSys(${i},'brand',this.value)"></div>
        <div class="field"><label>Quantity inspected</label>
          <input value="${escapeHtml(s.qty || "")}" placeholder="e.g. 48 cameras" oninput="pmxSys(${i},'qty',this.value)"></div>
      </div>
      <div class="pmx-lbl">Overall status</div>
      ${_pmxStatusPills(i, s.status)}
      ${_pmxSub(key + "_desc", "\u{1F4DD}", "Work performed / description", null,
        narrField(`_pmxSystems.${i}.desc`, {ph:"What was done on this system — cleaning, tests, configuration, parts replaced, readings…", label:(s.name || "System") + " — description", dirty:true}), true)}
      ${_pmxSub(key + "_issues", "⚠️", "Issues & findings", _pmxIssCount(s), _pmxIssuesHTML(s, i), true)}
      ${_pmxSub(key + "_recs", "\u{1F4A1}", "Recommendations", String(s.recs.length), _pmxRecsHTML(s, i), true)}
      ${_pmxSub(key + "_checks", "☑️", "Inspection checklist", _pmxChkCount(s), _pmxChecksHTML(s, i), false)}
      ${_pmxSub(key + "_equip", "\u{1F9FE}", "Equipment & quantities", String(s.equip.length), _pmxEquipHTML(s, i), false)}
      ${_pmxSub(key + "_extra", "➕", "Additional sections", String(s.extra.length), _pmxExtraHTML(s, i), s.extra.length > 0)}
      ${_pmxSub(key + "_photos", "\u{1F4F7}", "Photographs", String(photos), _pmxPhotosHTML(s.id), photos > 0)}
    </div>
  </div>`;
}

// v342: whether a system goes into the document — asked here by the list below
// and by the printer. A system with no name and only photographs was listed as
// included, and left out with its photographs.
function _pmxPrints(s){
  const f = rptFilled;
  return f(s.name) || f(s.desc) || s.issues.some(x => f(x.d)) || s.recs.some(x => f(x.d)) || s.checks.some(x => f(x.d))
    || s.equip.some(x => f(x.item)) || s.extra.some(x => f(x.body)) || (window._pmxPhotos || []).some(p => p.sys === s.id);
}
// Same tests the printer applies, so this list and the document agree.
function pmxWillPrint(){
  _pmxNorm();
  const P = window._pmx, S = window._pmxSystems, f = rptFilled, out = [];
  const openIss = S.reduce((a, s) => a + _pmxOpenIssues(s).length, 0);
  const recs = S.reduce((a, s) => a + s.recs.filter(r => f(r.d)).length, 0);
  out.push({n:"Report Details", on:[P.client, P.project, P.site, P.contractRef, P.reportNo, P.date, P.preparedBy, P.team, P.clientRep, P.approvedBy].some(f)
    || P.extra.some(x => f(x.label) && f(x.value)), why:"no details entered"});
  out.push({n:"Executive Summary", on:f(P.summary), why:"not written"});
  out.push({n:"Systems Overview", on:!P.noOverview && S.length > 0, why:P.noOverview ? "switched off below" : "no systems yet"});
  S.forEach((s, i) => {
    const parts = [];
    if(f(s.desc)) parts.push("description");
    const ni = s.issues.filter(x => f(x.d)).length; if(ni) parts.push(`${ni} issue${ni === 1 ? "" : "s"}`);
    const nr = s.recs.filter(x => f(x.d)).length;   if(nr) parts.push(`${nr} recommendation${nr === 1 ? "" : "s"}`);
    const nc = s.checks.filter(x => f(x.d)).length; if(nc) parts.push(`${nc} checks`);
    const ne = s.equip.filter(x => f(x.item)).length; if(ne) parts.push(`${ne} equipment line${ne === 1 ? "" : "s"}`);
    const nx = s.extra.filter(x => f(x.body)).length; if(nx) parts.push(`${nx} extra section${nx === 1 ? "" : "s"}`);
    const np = (window._pmxPhotos || []).filter(p => p.sys === s.id).length; if(np) parts.push(`${np} photo${np === 1 ? "" : "s"}`);
    out.push({n:`${i + 1}. ${s.name || "Untitled system"}`, on:_pmxPrints(s), sub:parts.join(" · ") || (_pmxPrints(s) ? "name and status only" : ""), why:"nothing written"});
  });
  out.push({n:"Action Register", on:!P.noRegister && (openIss + recs) > 0,
    why:P.noRegister ? "switched off below" : "no open issues or recommendations"});
  out.push({n:"Conclusion & General Notes", on:f(P.conclusion), why:"not written"});
  P.sections.forEach(x => out.push({n:x.title || "Additional section", on:f(x.body), why:"section is empty"}));
  const gp = (window._pmxPhotos || []).filter(p => !p.sys).length;
  out.push({n:"General Photographs", on:gp > 0, why:"none added"});
  out.push({n:"Site Plans", on:(window._pmxPlans || []).length > 0, why:"none imported"});
  out.push({n:"Signatures", on:(typeof sigAny === "function" && sigAny(["pmx_prep", "pmx_appr", "pmx_client"])), why:"nobody has signed"});
  return out;
}
function pmxPreviewCard(){
  const rows = pmxWillPrint();
  const inc = rows.filter(r => r.on).length;
  return `<div class="card" style="border:2px solid var(--acc,#C9A84C)">
    <div class="sec-hdr" style="display:flex;align-items:center;gap:8px">${_pmxBadge("\u{1F441}️")}<b>What the report will contain</b></div>
    <div style="font-size:11px;color:var(--muted);margin:6px 0 10px">Anything left blank is left OUT of the finished document, in PDF, Word and Excel alike. <b>${inc} in, ${rows.length - inc} left out.</b></div>
    <div style="display:flex;flex-direction:column;gap:3px">
      ${rows.map(r => `<div style="display:flex;align-items:flex-start;gap:8px;font-size:12px;padding:4px 6px;border-radius:6px;background:${r.on ? "rgba(46,125,50,.08)" : "transparent"}">
        <span style="width:16px;text-align:center;color:${r.on ? "#2E7D32" : "var(--muted)"};font-weight:800">${r.on ? "✓" : "·"}</span>
        <span style="flex:1;color:${r.on ? "var(--text)" : "var(--muted)"};${r.on ? "" : "text-decoration:line-through;opacity:.65"}">${escapeHtml(r.n)}${r.sub ? `<span style="display:block;font-size:10.5px;color:var(--muted)">${escapeHtml(r.sub)}</span>` : ""}</span>
        ${r.on ? "" : `<span style="font-size:10px;color:var(--muted)">${escapeHtml(r.why || "")}</span>`}
      </div>`).join("")}
    </div>
  </div>`;
}

function renderPmxForm(){
  _pmxNorm();
  const P = window._pmx, S = window._pmxSystems;
  const clients  = (state.clients || []).map(c => c.name).filter(Boolean).sort();
  const projects = (typeof _projNames === "function") ? _projNames() : [];
  const everyone = Array.from(new Set((state.users || []).map(u => String(u.employeeName || u.name || "").trim()).filter(Boolean)
    .concat(typeof allEmployees === "function" ? allEmployees() : []))).sort();
  const approvers = everyone.includes("Waseem Shweiky") ? everyone : ["Waseem Shweiky"].concat(everyone);
  const pr = (state.projects || []).find(p => String(p.name || "").trim() === P.project);
  const siteOpts = (pr && typeof getProjectAreas === "function") ? getProjectAreas(pr).filter(a => a.active !== false).flatMap(a => {
    const ss = (a.sites || []).filter(x => x.active !== false);
    return ss.length ? ss.map(x => [a.name, x.name].filter(Boolean).join(" › ")) : [a.name];
  }) : [];
  const mtype = P.mtype || PMX_MTYPES[0], freq = P.freq || "Quarterly";
  const preventive = /preventive/i.test(mtype);
  const inp = (label, k, ph, type, full) => `<div class="field"${full ? ' style="grid-column:1/-1"' : ""}><label>${label}</label>
    <input${type ? ` type="${type}"` : ""} value="${escapeHtml(P[k] || "")}" placeholder="${escapeHtml(ph || "")}" ${type ? "onchange" : "oninput"}="pmxSet('${k}',this.value)"></div>`;
  const openIss = S.reduce((a, s) => a + _pmxOpenIssues(s).length, 0);
  const recCount = S.reduce((a, s) => a + s.recs.filter(r => rptFilled(r.d)).length, 0);

  return `
  <div class="card">
    <div class="sec-hdr" style="display:flex;align-items:center;gap:8px">${_pmxBadge("01")}<b>Report Details</b></div>
    <div class="form-grid" style="margin-top:10px">
      ${_syncSel("\u{1F464} Client", clients, "window._pmx.client", "window._pmx.clientOther", P.client, P.clientOther, "Client name", "srMarkDirty();")}
      ${_syncSel("\u{1F4C1} Project", projects, "window._pmx.project", "window._pmx.projectOther", P.project, P.projectOther, "Project name", "window._pmx.site='';srMarkDirty();")}
      ${siteOpts.length && !P.projectOther
        ? _syncSel("\u{1F4CD} Site / location", siteOpts, "window._pmx.site", "window._pmx.siteOther", P.site, P.siteOther, "Site or building", "srMarkDirty();")
        : inp("\u{1F4CD} Site / location", "site", "Site or building")}
      <div class="field"><label>\u{1F527} Maintenance type</label>
        <select onchange="pmxSet('mtype',this.value);render()">${_pmxOpts(PMX_MTYPES, mtype)}</select></div>
      ${preventive ? `<div class="field"><label>\u{1F501} Visit frequency</label>
        <select onchange="pmxSet('freq',this.value)">${_pmxOpts(PMX_FREQ, freq)}</select></div>` : ""}
      ${inp("\u{1F4C5} Visit date", "date", "", "date")}
      ${inp("\u{1F552} Time in", "timeIn", "", "time")}
      ${inp("\u{1F552} Time out", "timeOut", "", "time")}
      ${inp("Period from", "from", "", "date")}
      ${inp("Period to", "to", "", "date")}
      ${inp("\u{1F516} Contract / PO / work order", "contractRef", "e.g. PO-2026-1187 / WO-4412")}
      ${inp("Report number", "reportNo", "Client's own number, if any")}
      ${_syncSel("✍️ Prepared by", everyone, "window._pmx.preparedBy", "window._pmx.preparedByOther", P.preparedBy, P.preparedByOther, "Engineer name", "srMarkDirty();")}
      ${inp("\u{1F477} Maintenance team", "team", "Names, separated by commas")}
      ${inp("\u{1F91D} Client representative", "clientRep", "Name")}
      ${inp("Representative title", "clientRepTitle", "e.g. IT Manager")}
      ${_syncSel("✅ Approved by", approvers, "window._pmx.approvedBy", "window._pmx.approvedByOther", P.approvedBy, P.approvedByOther, "Name and title", "srMarkDirty();")}
    </div>
    <div class="pmx-lbl" style="margin-top:14px">Additional fields</div>
    ${P.extra.map((x, j) => `<div class="pmx-2" style="grid-template-columns:1fr 1.4fr auto;align-items:center;margin-bottom:6px">
      <input class="pmx-in" value="${escapeHtml(x.label || "")}" placeholder="Field name — e.g. Ticket no." oninput="pmxField(${j},'label',this.value)">
      <input class="pmx-in" value="${escapeHtml(x.value || "")}" placeholder="Value" oninput="pmxField(${j},'value',this.value)">
      <button type="button" class="pmx-x" style="margin:0" title="Remove" onclick="pmxDelField(${j})">×</button>
    </div>`).join("")}
    <button type="button" class="btn btn-sm btn-secondary" onclick="pmxAddField()">+ Add field</button>
  </div>

  ${foldCard("pmx_summary", "02", "Executive Summary",
    "The visit in a few lines — overall condition of the site, the most important finding, and what is needed from the client.",
    narrField("_pmx.summary", {ph:"Overall condition of the systems, key findings, urgent actions…", label:"Executive summary", dirty:true}),
    rptFilled(P.summary))}

  <div class="card">
    <div class="sec-hdr" style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">${_pmxBadge("03")}<b style="flex:1">Systems</b>
      <span style="font-size:11px;font-weight:600;opacity:.85">${S.length} system${S.length === 1 ? "" : "s"}${openIss ? ` · ${openIss} open issue${openIss === 1 ? "" : "s"}` : ""}${recCount ? ` · ${recCount} rec.` : ""}</span>
    </div>
    <div style="font-size:11px;color:var(--muted);margin:2px 0 6px">Tap a system to add it to the report. Each one gets its own status, description, issues and recommendations.</div>
    <div class="pmx-add">${_pmxTypes().map(t => `<button type="button" class="pmx-addb" onclick="pmxAddSystem('${t.id}')"><span>${t.icon}</span>${escapeHtml(_pmxShort(t))}</button>`).join("")}</div>
    <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px">
      <button type="button" class="btn btn-sm" style="background:var(--t2E5FA3,#2E5FA3);color:#fff;border:none" onclick="pmxFromAssets()">⬇ Systems &amp; equipment from Assets</button>
      ${S.length > 1 ? `<button type="button" class="btn btn-sm btn-secondary" onclick="pmxFoldAll(true)">Expand all</button>
        <button type="button" class="btn btn-sm btn-secondary" onclick="pmxFoldAll(false)">Collapse all</button>` : ""}
    </div>
    ${S.length ? `<div class="pmx-ov">${S.map(s => {
        const t = _pmxType(s.type), st = _pmxStatusOf(s.status), oi = _pmxOpenIssues(s).length, nr = s.recs.filter(r => rptFilled(r.d)).length;
        return `<button type="button" class="pmx-ovi" onclick="pmxGoto(${jsArg(s.id)})">
          <span>${t.icon}</span><span class="pmx-ovn">${escapeHtml(s.name || "Untitled system")}</span>
          <span class="pmx-ovc">${oi ? `⚠ ${oi}` : ""}${oi && nr ? " · " : ""}${nr ? `\u{1F4A1} ${nr}` : ""}</span>
          <span class="pmx-chip" style="background:${st.bg};color:${st.fg}">${escapeHtml(st.s)}</span></button>`;
      }).join("")}</div>`
      : `<div class="empty empty2" style="padding:20px 10px !important"><span class="e-ic">\u{1F9F0}</span><div class="e-t">No systems yet</div><div class="e-m">Tap CCTV, Access Control, Fire Alarm… above, or load them from the project's Assets.</div></div>`}
  </div>

  ${S.map((s, i) => _pmxSystemCard(s, i, S.length)).join("")}

  ${foldCard("pmx_conclusion", "04", "Conclusion & General Notes",
    "Overall conclusion of the visit, notes that apply to the whole site, and anything the client must act on.",
    narrField("_pmx.conclusion", {ph:"Conclusion, general notes, next visit…", label:"Conclusion & general notes", dirty:true}),
    rptFilled(P.conclusion))}

  <div class="card">
    <div class="sec-hdr" style="display:flex;align-items:center;gap:8px">${_pmxBadge("05")}<b>Additional Sections</b></div>
    <div style="font-size:11px;color:var(--muted);margin:2px 0 8px">Anything the report needs that has no home above — a spare-parts list, readings, a handover note. Each prints under its own heading.</div>
    ${P.sections.map((x, j) => `<div class="pmx-row">
      <div class="pmx-row-h">
        <input class="pmx-grow" value="${escapeHtml(x.title || "")}" placeholder="Section title" oninput="pmxSection(${j},'title',this.value)">
        <button type="button" class="pmx-x" title="Remove" onclick="pmxDelSection(${j})">×</button>
      </div>
      ${narrField(`_pmx.sections.${j}.body`, {ph:"Write the section…", label:x.title || "Additional section", dirty:true, minH:120})}
    </div>`).join("")}
    <button type="button" class="btn btn-sm btn-secondary" onclick="pmxAddSection()">+ Add section</button>
  </div>

  <div class="card">
    <div class="sec-hdr" style="display:flex;align-items:center;gap:8px">${_pmxBadge("\u{1F4F7}")}<b>General Photographs &amp; Site Plans</b></div>
    <div style="font-size:11px;color:var(--muted);margin:2px 0 8px">Photos that belong to one system are added inside that system. These print at the end of the report.</div>
    ${_pmxPhotosHTML("")}
    ${typeof planBlockHTML === "function" ? planBlockHTML("_pmxPlans") : ""}
  </div>

  <div class="card">
    <div class="sec-hdr" style="display:flex;align-items:center;gap:8px">${_pmxBadge("✍️")}<b>Signatures</b></div>
    ${typeof signaturePad === "function" ? signaturePad("pmx_prep", "Prepared by", "The engineer signs here") : ""}
    ${typeof signaturePad === "function" ? signaturePad("pmx_appr", "Approved by", "Approval") : ""}
    ${typeof signaturePad === "function" ? signaturePad("pmx_client", "Client representative", "Hand the device to the client") : ""}
  </div>

  <div class="card">
    <div class="sec-hdr" style="display:flex;align-items:center;gap:8px">${_pmxBadge("⚙️")}<b>Document Options</b></div>
    <label class="pmx-opt"><input type="checkbox" ${P.noOverview ? "" : "checked"} onchange="pmxFlag('noOverview',this.checked)"> Systems overview table at the start</label>
    <label class="pmx-opt"><input type="checkbox" ${P.noRegister ? "" : "checked"} onchange="pmxFlag('noRegister',this.checked)"> Consolidated action register (open issues &amp; recommendations)</label>
    <label class="pmx-opt"><input type="checkbox" ${P.noStd ? "" : "checked"} onchange="pmxFlag('noStd',this.checked)"> Reference standards under each checklist</label>
  </div>

  ${pmxPreviewCard()}

  <div class="card" style="background:linear-gradient(135deg,var(--t1B3A6B,#1B3A6B) 0%,var(--t2E5FA3,#2E5FA3) 100%);border:2px solid var(--acc,#C9A84C)">
    ${typeof refOverrideField === "function" ? refOverrideField() : ""}${typeof brandLink === "function" ? brandLink() : ""}${rptFormatToggle(true)}
    <button class="btn btn-primary" style="background:var(--acc,#C9A84C);color:var(--acc-on,#1B3A6B);font-weight:700;border:none;width:100%" onclick="generatePMReport()">${_fmtIcon()} Generate Maintenance Report (${_fmtName()})</button>
  </div>
  ${typeof srSaveBar === "function" ? srSaveBar("pmx") : ""}
  ${typeof srSavedList === "function" ? srSavedList("pmx") : ""}`;
}

// ─── The document ──────────────────────────────────────────────────────────
window.generatePmxReport = async function(){
  _pmxNorm();
  const P = window._pmx, f = rptFilled;
  if(!(f(P.client) || f(P.project))) return toast("⚠ Enter at least the client or project");
  const S = window._pmxSystems.filter(_pmxPrints);
  if(!S.length) return toast("⚠ Add at least one system to the report");

  const esc = v => escapeHtml(String(v == null ? "" : v));
  const K = (() => { let n = 0; return () => String(++n).padStart(2, "0"); })();
  const H = (no, t, extra) => `<div class="ksec"><span class="kbad">${no}</span><h3>${esc(t)}${extra || ""}</h3></div>`;
  const sub = t => `<div class="ksub" style="font-size:9pt;font-weight:700;color:#03308B;text-transform:uppercase;letter-spacing:.6px;margin:14px 0 6px;padding-bottom:3px;border-bottom:1.5px solid #D6E4F0;page-break-after:avoid">${esc(t)}</div>`;
  const rich = v => `<div style="font-size:10.5pt;line-height:1.7">${textWithTablesHTML(v, {dash:false})}</div>`;
  const chip = (v, list) => { const o = _pmxOf(list, v); return `<span style="display:inline-block;background:${o.bg};color:${o.fg};padding:2px 9px;border-radius:9px;font-size:8.5pt;font-weight:700;white-space:nowrap;letter-spacing:0;text-transform:none">${esc(v)}</span>`; };
  const cchip = (v, list) => f(v) ? {html:chip(v, list), toString:() => String(v)} : "";
  const nameOf = (s, i) => f(s.name) ? s.name : `System ${i + 1}`;
  const mtype = P.mtype || PMX_MTYPES[0];
  const preventive = /preventive/i.test(mtype);
  const period = [P.from ? fmtDate(P.from) : "", P.to ? fmtDate(P.to) : ""].filter(Boolean).join(" — ");
  const onSite = [P.timeIn, P.timeOut].filter(Boolean).join(" – ");
  const photoGrid = (list, off) => `<div style="display:flex;flex-wrap:wrap;gap:10px;margin-top:4px">${list.map((p, k) =>
    `<div style="width:220px;page-break-inside:avoid;break-inside:avoid"><img src="${esc(p.data)}" style="width:220px;height:165px;object-fit:cover;border:1px solid #ccc;border-radius:6px"><div style="font-size:8.5pt;color:#555;text-align:center;margin-top:2px;line-height:1.35">${esc(f(p.caption) ? p.caption : "Photo " + ((off || 0) + k + 1))}</div></div>`).join("")}</div>`;
  // A heading never sits alone at the foot of a page: it travels with the
  // first row of photos; the rest flow on after it.
  const photoBlock = (head, list) => `<div style="page-break-inside:avoid;break-inside:avoid">${head}${photoGrid(list.slice(0, 3), 0)}</div>`
    + (list.length > 3 ? photoGrid(list.slice(3), 3) : "");
  // Non-breaking hyphen: Word ignores nowrap, and "S1-" / "I2" split over two lines reads badly.
  const refc = r => ({html:esc(r).replace(/-/g, "&#8209;"), nowrap:true, toString:() => r});

  let body = (typeof _fmPrintBar !== "undefined" ? _fmPrintBar : "");

  // Title block
  const metaRow = (l, v) => f(v) ? `<tr><td style="padding:2px 8px;font-weight:700;color:#555;white-space:nowrap">${esc(l)}</td><td style="padding:2px 8px">${esc(v)}</td></tr>` : "";
  body += `<div style="border:1.5px solid #1B3A6B;border-radius:8px;padding:10px 14px;margin-bottom:12px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px">
    <div>
      <div style="font-family:'DM Serif Display',serif;font-size:18px;color:#03308B">${preventive ? "PREVENTIVE MAINTENANCE REPORT" : "MAINTENANCE REPORT"}</div>
      <div style="font-size:11.5px;font-weight:700;color:#E65100">${esc([mtype, preventive ? (P.freq || "Quarterly") + " visit" : ""].filter(Boolean).join(" · "))}</div>
      <div style="font-size:10.5px;color:#555;margin-top:3px">${esc(S.length + " system" + (S.length > 1 ? "s" : "") + ": " + S.map((s, i) => String(nameOf(s, i)).split(" / ")[0]).join(" · "))}</div>
    </div>
    <table style="border-collapse:collapse;font-size:11px;width:auto;margin:0">
      ${metaRow("Report No.", P.reportNo)}${metaRow("Visit date", P.date ? fmtDate(P.date) : "")}${metaRow("Time on site", onSite)}${metaRow("Reference", P.contractRef)}
    </table>
  </div>`;

  // 1. Details
  body += rptSect(t => H(K(), t), "Report Details", rptTable(
      rptRow("Client", P.client) + rptRow("Project", P.project) + rptRow("Site / location", P.site)
    + rptRow("Contract / PO / work order", P.contractRef) + rptRow("Maintenance type", mtype)
    + (preventive ? rptRow("Visit frequency", P.freq || "Quarterly") : "")
    + rptRow("Visit date", P.date ? fmtDate(P.date) : "") + rptRow("Time on site", onSite) + rptRow("Period covered", period)
    + rptRow("Prepared by", P.preparedBy) + rptRow("Maintenance team", P.team)
    + rptRow("Client representative", [P.clientRep, P.clientRepTitle].filter(f).join(" — "))
    + rptRow("Approved by", P.approvedBy)
    + P.extra.filter(x => f(x.label) && f(x.value)).map(x => rptRow(x.label, x.value)).join("")));

  // 2. Executive summary
  if(f(P.summary)) body += H(K(), "Executive Summary") + rich(P.summary);

  // 3. Overview
  const allIss = S.reduce((a, s) => a + s.issues.filter(x => f(x.d)).length, 0);
  const openIss = S.reduce((a, s) => a + _pmxOpenIssues(s).length, 0);
  const allRec = S.reduce((a, s) => a + s.recs.filter(x => f(x.d)).length, 0);
  if(!P.noOverview){
    const cnt = v => S.filter(s => (s.status || "Operational") === v).length;
    const attention = cnt("Operational with remarks") + cnt("Partially operational");
    body += H(K(), "Systems Overview") + `<div class="kr">
      <div class="kc kb"><div class="kl">Systems</div><div class="kv">${S.length}</div><div class="ks">in this report</div></div>
      <div class="kc kg"><div class="kl">Operational</div><div class="kv">${cnt("Operational")}</div><div class="ks">no remarks</div></div>
      <div class="kc ko"><div class="kl">Need attention</div><div class="kv">${attention}</div><div class="ks">remarks or partial</div></div>
      <div class="kc krd"><div class="kl">Out of service</div><div class="kv">${cnt("Out of service")}</div><div class="ks">systems down</div></div>
      <div class="kc kp"><div class="kl">Open issues</div><div class="kv">${openIss}</div><div class="ks">${allRec} recommendation${allRec === 1 ? "" : "s"}</div></div>
    </div>` + rptGrid(["No.", "System", "Location", "Status", "Checks", "Issues", "Recommendations"], S.map((s, i) => {
      const nc = s.checks.filter(x => f(x.d)), fails = nc.filter(x => x.s === "Fail").length, passes = nc.filter(x => x.s === "Pass").length, app = fails + passes;
      const ni = s.issues.filter(x => f(x.d)).length, oi = _pmxOpenIssues(s).length, nr = s.recs.filter(x => f(x.d)).length;
      return [String(i + 1).padStart(2, "0"), nameOf(s, i), s.location, cchip(s.status || "Operational", PMX_STATUS),
        app ? {html:`<span style="color:${fails ? "#C62828" : "#2E7D32"};font-weight:700">${passes}/${app} passed</span>`, toString:() => "x"} : "",
        ni ? {html:oi ? `<span style="color:#C62828;font-weight:700">${oi} open</span> of ${ni}` : `${ni} — all fixed`, toString:() => "x"} : "",
        nr ? String(nr) : ""];
    }), "#03308B");
  }

  // 4. One section per system
  S.forEach((s, i) => {
    const st = s.status || "Operational";
    body += H(K(), nameOf(s, i), " &nbsp;" + chip(st, PMX_STATUS));
    body += rptTable(rptRow("Location / area", s.location) + rptRow("Make / model", s.brand) + rptRow("Quantity inspected", s.qty));
    if(f(s.desc)) body += sub("Work Performed") + rich(s.desc);

    const eq = s.equip.filter(x => f(x.item));
    if(eq.length){
      const tot = eq.reduce((a, r) => { a.q += _pmxNum(r.qty); a.o += _pmxNum(r.ok); a.f += _pmxNum(r.faulty); return a; }, {q:0, o:0, f:0});
      const has = k => eq.some(r => f(r[k]));
      const tp = [];
      if(has("qty")) tp.push(`installed ${tot.q}`);
      if(has("ok")) tp.push(`working ${tot.o}`);
      if(has("faulty")) tp.push(`faulty <span style="color:${tot.f ? "#C62828" : "#2E7D32"}">${tot.f}</span>`);
      body += sub("Equipment & Quantities") + rptGrid(["No.", "Item / model", "Installed", "Working", "Faulty", "Remarks"],
        eq.map((r, j) => [String(j + 1), r.item, r.qty, r.ok,
          _pmxNum(r.faulty) > 0 ? {html:`<span style="color:#C62828;font-weight:700">${esc(r.faulty)}</span>`, toString:() => String(r.faulty)} : r.faulty,
          r.remark]), "#1B3A6B")
        + (eq.length > 1 && tp.length ? `<div style="font-size:9.5pt;font-weight:700;color:#1B3A6B;margin:2px 0 4px">Totals — ${tp.join(" · ")}</div>` : "");
    }

    const ck = s.checks.filter(x => f(x.d));
    if(ck.length){
      const fails = ck.filter(x => x.s === "Fail").length, na = ck.filter(x => x.s !== "Fail" && x.s !== "Pass").length;
      // v342: an item marked N/A did not pass; "All 5 items passed" counted it
      const passed = na === ck.length ? "No item of this checklist applies" : na ? `${ck.length - na} item${ck.length - na === 1 ? "" : "s"} passed ✓ · ${na} not applicable` : `All ${ck.length} items passed ✓`;
      const res = v => ({Pass:["#E8F5E9", "#2E7D32", "PASS"], Fail:["#FDECEA", "#C62828", "FAIL"]}[v] || ["#ECEFF1", "#5B6C86", "N/A"]);
      body += sub("Inspection Checklist") + rptGrid(["No.", "Check", "Result", "Remarks"], ck.map((c, j) => {
        const r = res(c.s);
        return [String(j + 1).padStart(2, "0"), c.d,
          {html:`<span style="display:inline-block;background:${r[0]};color:${r[1]};font-weight:700;padding:1px 8px;border-radius:6px;font-size:8.5pt">${r[2]}</span>`, toString:() => r[2]},
          c.r];
      }), "#1B3A6B")
        + `<div style="font-size:9.5pt;font-weight:700;color:${fails ? "#C62828" : "#2E7D32"};margin:2px 0 4px">${fails ? `${fails} of ${ck.length} items failed — corrective action required` : passed}</div>`
        + (!P.noStd && _pmxStdRef(s.type) ? `<div style="font-size:8pt;color:#666;font-style:italic;margin-bottom:6px">Reference standards: ${esc(_pmxStdRef(s.type))}</div>` : "");
    }

    const iss = s.issues.filter(x => f(x.d));
    if(iss.length) body += sub("Issues & Findings") + rptGrid([{t:"Ref", w:"9%"}, {t:"Issue / finding", w:"33%"}, {t:"Location / device", w:"16%"}, {t:"Severity", w:"11%"}, {t:"Status", w:"13%"}, {t:"Action taken", w:"18%"}],
      iss.map((r, j) => [refc(`S${i + 1}-I${j + 1}`), r.d, r.loc, cchip(r.sev, PMX_SEV), cchip(r.st, PMX_IST), r.act]), "#1B3A6B");

    const rec = s.recs.filter(x => f(x.d));
    if(rec.length) body += sub("Recommendations") + rptGrid([{t:"Ref", w:"9%"}, {t:"Recommendation", w:"48%"}, {t:"Priority", w:"11%"}, {t:"Responsibility", w:"18%"}, {t:"Target date", w:"14%"}],
      rec.map((r, j) => [refc(`S${i + 1}-R${j + 1}`), r.d, cchip(r.pri, PMX_PRI), r.resp, r.due ? fmtDate(r.due) : ""]), "#1B3A6B");

    s.extra.filter(x => f(x.body)).forEach(x => { body += sub(f(x.title) ? x.title : "Additional Notes") + rich(x.body); });

    const ph = (window._pmxPhotos || []).filter(p => p.sys === s.id);
    if(ph.length) body += photoBlock(sub(`Photographs (${ph.length})`), ph);
  });

  // 5. Action register — what the client has to act on, most serious first
  if(!P.noRegister){
    const items = [];
    S.forEach((s, i) => {
      s.issues.filter(x => f(x.d) && x.st !== "Fixed on site").forEach((r, j) => {
        const ref = `S${i + 1}-I${s.issues.filter(x => f(x.d)).indexOf(r) + 1}`;
        items.push({rank:_pmxOf(PMX_SEV, r.sev).rank, row:[refc(ref), nameOf(s, i), r.d, "Issue", cchip(r.sev, PMX_SEV), cchip(r.st, PMX_IST), ""]});
      });
      s.recs.filter(x => f(x.d)).forEach((r, j) => {
        items.push({rank:_pmxOf(PMX_PRI, r.pri).rank, row:[refc(`S${i + 1}-R${j + 1}`), nameOf(s, i), r.d, "Recommendation", cchip(r.pri, PMX_PRI), r.resp, r.due ? fmtDate(r.due) : ""]});
      });
    });
    if(items.length){
      items.sort((a, b) => a.rank - b.rank);
      body += H(K(), "Action Register — Open Issues & Recommendations")
        + rptGrid([{t:"Ref", w:"8%"}, {t:"System", w:"14%"}, {t:"Item", w:"27%"}, {t:"Type", w:"17%"}, {t:"Rating", w:"11%"}, {t:"Status / owner", w:"13%"}, {t:"Target", w:"10%"}], items.map(x => x.row), "#03308B");
    }
  }

  // 6. Conclusion, 7. extra sections
  if(f(P.conclusion)) body += H(K(), "Conclusion & General Notes") + rich(P.conclusion);
  P.sections.filter(x => f(x.body)).forEach(x => { body += H(K(), f(x.title) ? x.title : "Additional Notes") + rich(x.body); });

  // 8. General photographs and site plans
  const gp = (window._pmxPhotos || []).filter(p => !p.sys);
  if(gp.length) body += photoBlock(H(K(), `General Photographs (${gp.length})`), gp);
  if((window._pmxPlans || []).length && typeof _rptPlanSheets === "function") body += _rptPlanSheets(window._pmxPlans, "Site Plans");

  // 9. Signatures — only the parties who signed
  if(typeof sigAny === "function" && sigAny(["pmx_prep", "pmx_appr", "pmx_client"])){
    body += H(K(), "Signatures") + sigRow([
      ["pmx_prep",   P.preparedBy || "Prepared by", "Maintenance Engineer", _pmxCo()],
      ["pmx_appr",   P.approvedBy || "Approved by", "Operations Manager",   _pmxCo()],
      ["pmx_client", P.clientRep  || "Client representative", P.clientRepTitle || "", P.client || ""],
    ]);
  }
  body += `<script>setTimeout(()=>window.print(),500)<\/script>`;

  await openReportPDF(preventive ? "PREVENTIVE_MAINTENANCE" : "MAINTENANCE_REPORT",
    [P.date ? fmtDate(P.date) : period, P.client, P.project].filter(f).join(" · ") || "Maintenance visit",
    body, {project:P.project || "", client:P.client || ""});
  toast("Maintenance report ready!");
};

Object.assign(window, {PMX_MTYPES, PMX_FREQ, PMX_STATUS, PMX_SEV, PMX_IST, PMX_PRI,
  renderPmxForm, pmxWillPrint, pmxPreviewCard});
