// ═══════════════════════════════════════════════════════════════════════
//  23-recs.js — RECOMMENDATION FOLLOW-UP  (v276)
//
//  Every recommendation written in a saved Multi-System Maintenance Report is
//  work the client has been advised to buy. Until v276 it ended its life
//  inside a PDF. This register lists them across all saved reports, prices
//  any of them into a quotation in one tap, and follows each one through:
//
//      Open → Quoted → Approved → Done        (or Declined / Not needed)
//
//  "Quoted", "Approved", "Declined" and "Quote expired" are read live from the
//  linked quotation, so they can never drift from what Finance shows. Only
//  "Done" and "Not needed" are set by hand.
//
//  The reports themselves are never edited — what a report said stays as it
//  was issued. Follow-up state lives in ONE document, savedReports/rectrack
//  (the collection every report generator already writes to, so no security
//  rule changes), and is written by merging single entries: two people
//  working on the list at once cannot overwrite each other.
// ═══════════════════════════════════════════════════════════════════════

const REC_TRACK_ID = "rectrack";
// v339: colours from the shared status set (statusStyle, 01-core.js).
const REC_ST = {
  open:     {lb:"Open",          ...statusStyle("open"),      rank:0},
  expired:  {lb:"Quote expired", ...statusStyle("overdue"),   rank:1},
  quoted:   {lb:"Quoted",        ...statusStyle("pending"),   rank:2},
  approved: {lb:"Approved",      ...statusStyle("approved"),  rank:3},
  declined: {lb:"Declined",      ...statusStyle("rejected"),  rank:4},
  done:     {lb:"Done",          ...statusStyle("done"),      rank:5},
  dropped:  {lb:"Not needed",    ...statusStyle("cancelled"), rank:6},
};
const REC_PRI_RANK = {High:0, Medium:1, Low:2};

window._recF   = window._recF   || {client:"", project:"", status:"active", pri:""};
window._recSel = window._recSel || {};

// ─── Data ──────────────────────────────────────────────────────────────
function _recTrackDoc(){
  return (state.savedReports||[]).find(r => r && r.id === REC_TRACK_ID) || null;
}
// Field names Firestore can address with a plain dotted path: letters, digits, "_".
function _recSafe(v){ return String(v == null ? "" : v).replace(/[^A-Za-z0-9_]/g, "_"); }
function _recKey(reportId, recId){ return "k" + _recSafe(reportId) + "__" + _recSafe(recId); }

// Every recommendation in every saved multi-system report, with the same
// S#-R# reference the printed report gives it.
function recItems(){
  const out = [];
  const T = (state.savedReports||[]).find(r => r && r.id === REC_TRACK_ID);
  const items = (T && T.items) || {};
  (state.savedReports||[]).forEach(r => {
    if(!r || r.kind !== "pmx" || !r.state || !r.id) return;
    const P = r.state._pmx || {};
    const S = Array.isArray(r.state._pmxSystems) ? r.state._pmxSystems : [];
    S.forEach((s, i) => {
      if(!s) return;
      const recs = Array.isArray(s.recs) ? s.recs : [];
      let shown = 0;
      recs.forEach((rec, j) => {
        if(!rec || !rptFilled(rec.d)) return;
        shown++;
        const recId = rec.id || ((s.id || ("s" + i)) + "_" + j);
        const key = _recKey(r.id, recId);
        const t = (typeof _pmxType === "function") ? _pmxType(s.type) : {icon:"\u{1F9E9}"};
        out.push({
          key, reportId:r.id, reportTitle:r.title || "", reportDate:P.date || r.date || "",
          client:String(P.client || "").trim(), project:String(P.project || "").trim(), site:String(P.site || "").trim(),
          sysName:String(s.name || ("System " + (i + 1))), sysIcon:(t && t.icon) || "",
          ref:`S${i + 1}-R${shown}`, d:String(rec.d), pri:rec.pri || "Medium", resp:rec.resp || "", due:rec.due || "",
          track:items[key] || null,
        });
      });
    });
  });
  return out;
}
function _recQuoteOf(it){
  const t = it && it.track;
  if(!t || !t.q) return null;
  return (state.quotes||[]).find(q => q.id === t.q) || null;
}
function recStatus(it){
  const t = (it && it.track) || {};
  if(t.s === "done" || t.s === "dropped") return t.s;
  if(t.q){
    const q = _recQuoteOf(it);
    if(!q) return "open";                                  // the quotation was deleted
    const qs = (typeof quoteEffectiveStatus === "function") ? quoteEffectiveStatus(q) : (q.status || "draft");
    return qs === "accepted" ? "approved" : qs === "declined" ? "declined" : qs === "expired" ? "expired" : "quoted";
  }
  return "open";
}
// Small summary for other screens.
function recCounts(){
  const all = recItems().map(it => recStatus(it));
  const c = {total:all.length};
  Object.keys(REC_ST).forEach(k => c[k] = all.filter(s => s === k).length);
  return c;
}

// One write path: a MERGE into the tracking document. It creates the document
// the first time and otherwise touches only the entries named — so two people
// working on the list at once, or a device that has not yet received the
// latest copy, can never wipe out anyone else's entries.
async function _recWrite(entries){
  const stamp = new Date().toISOString();
  const by = (state.profile && (state.profile.name || state.profile.employeeName || state.profile.email)) || "";
  Object.values(entries).forEach(v => { v.at = stamp; v.by = by; });
  try{
    const {db, doc, setDoc} = window.__fb;
    const p = setDoc(doc(db, "savedReports", REC_TRACK_ID), {
      kind:"rectrack", kindLabel:"Recommendation follow-up", title:"Recommendation follow-up",
      items:entries, updatedAt:stamp,
    }, {merge:true});
    await ((typeof _ackWrite === "function") ? _ackWrite(p) : p);
    return true;
  }catch(e){
    console.error(e);
    toast("Could not save the follow-up \u2014 " + ((e && e.message) || e));
    return false;
  }
}

// Called by quoSave once a quotation drafted from recommendations is stored.
async function recLinkQuote(keys, quoteId, quoteRef){
  if(!quoteId || !Array.isArray(keys) || !keys.length) return false;
  const entries = {};
  keys.forEach(k => { entries[_recSafe(k)] = {s:"quoted", q:String(quoteId), qr:String(quoteRef || "")}; });
  return _recWrite(entries);
}

// ─── Actions ───────────────────────────────────────────────────────────
window.recFilter = function(k, v){
  window._recF[k] = v;
  if(k === "client") window._recF.project = "";
  render();
};
window.recSel = function(key, on){
  if(on) window._recSel[key] = true; else delete window._recSel[key];
  render();
};
window.recClearSel = function(){ window._recSel = {}; render(); };

window.recMark = async function(key, s){
  if(!isAdmin()) return toast("Admin only");
  const it = recItems().find(x => x.key === key);
  if(!it) return toast("That recommendation is no longer in a saved report");
  const prev = it.track || {};
  let entry;
  if(s === "open")    entry = {s:"open", q:"", qr:""};                       // a fresh start, quotation link dropped
  else if(s === "done" || s === "dropped") entry = {s, q:prev.q || "", qr:prev.qr || ""};
  else return;
  if(await _recWrite({[key]:entry})){
    delete window._recSel[key];
    toast(s === "done" ? "Marked done ✓" : s === "dropped" ? "Marked not needed" : "Reopened ✓");
  }
};

// Draft ONE quotation from one or several recommendations of the same client.
window.recQuote = async function(keysArg){
  if(!isAdmin()) return toast("Admin only");
  const keys = (Array.isArray(keysArg) && keysArg.length) ? keysArg
             : Object.keys(window._recSel || {}).filter(k => window._recSel[k]);
  const all = recItems();
  const items = all.filter(it => keys.includes(it.key));
  if(!items.length) return toast("Select at least one recommendation");
  const clients = [...new Set(items.map(it => it.client))];
  if(clients.length > 1) return toast("⚠ A quotation goes to one client — select recommendations of a single client");
  const again = items.filter(it => ["quoted", "approved"].includes(recStatus(it)));
  if(again.length && !await uiConfirm(`${again.length} of these already ${again.length > 1 ? "have" : "has"} a quotation.\n\nDraft a new one anyway? The recommendation${again.length > 1 ? "s" : ""} will follow the new quotation.`)) return;
  if(typeof quoteBlank !== "function") return toast("Quotations are not available");

  const client = clients[0] || "";
  const projs = [...new Set(items.map(it => it.project).filter(Boolean))];
  const project = (projs.length === 1 && (state.projects||[]).some(p => String(p.name || "").trim() === projs[0])) ? projs[0] : "";
  const sites = [...new Set(items.map(it => it.site).filter(Boolean))];
  const where = [sites.length === 1 ? sites[0] : "", projs.length === 1 ? projs[0] : ""].filter(Boolean).join(", ");
  const visits = [...new Set(items.map(it => it.reportDate).filter(Boolean))].sort()
    .map(d => (typeof fmtDate === "function" ? fmtDate(d) : d));

  const q = quoteBlank();
  q.client = client;
  q.clientOther = !!client && !(state.clients||[]).some(c => String(c.name || "").trim() === client);
  q.project = project;
  q.title = "Recommended works" + (where ? " — " + where : "");
  q.lines = items.map(it => ({kind:"other", code:"", desc:`${it.sysName} — ${it.d}`, unit:"lot", qty:1, unitPrice:0, discountPct:0}));
  q.notes = `As recommended in our maintenance report${visits.length ? " of " + visits.join(", ") : ""} ` +
            `(${items.map(it => it.ref).join(", ")}).`;
  q._fromRecs = items.map(it => it.key);
  q._newId = "quo" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  window._quo = q;
  window._quoId = null;
  window._quoView = "edit";
  window._finView = "quotes";
  window._recSel = {};
  if(typeof switchTab === "function") switchTab("Finance"); else render();
  toast(`Quotation drafted from ${items.length} recommendation${items.length > 1 ? "s" : ""} — enter the prices, then save`);
};

window.recOpenReport = function(id){
  window._techRptView = "pm";
  window._pmRptMode = "multi";
  if(typeof srOpenReport === "function") srOpenReport(id);
};
window.recOpenQuote = function(id){
  window._finView = "quotes";
  if(typeof switchTab === "function") switchTab("Finance");
  if(typeof quoEdit === "function") quoEdit(id);
};

// ─── Screen ────────────────────────────────────────────────────────────
function _recChip(st){
  const o = REC_ST[st] || REC_ST.open;
  return `<span class="pmx-chip" style="background:${o.bg};color:${o.fg}">${escapeHtml(o.lb)}</span>`;
}
function renderRecRegister(){
  if(!(isAdmin() || isHR() || hasCap("canExport"))) return `<div class="card"><div class="empty">No access.</div></div>`;
  const admin = isAdmin();
  const F = window._recF;
  const all = recItems().map(it => ({...it, st:recStatus(it)}));
  const clients = [...new Set(all.map(it => it.client).filter(Boolean))].sort();
  const projects = [...new Set(all.filter(it => !F.client || it.client === F.client).map(it => it.project).filter(Boolean))].sort();
  const scoped = all.filter(it => (!F.client || it.client === F.client) && (!F.project || it.project === F.project));
  const cnt = k => scoped.filter(it => it.st === k).length;
  // Money of the linked quotations — each quotation once, each currency apart.
  // v347: amounts only for those who may see money elsewhere (pfMoney, 01), and the
  // quotation is a button only for those who can open Finance.
  const money = typeof pfMoney !== "function" || pfMoney(), fin = getTabs().includes("Finance");
  const value = sts => {
    if(!money) return "";
    const seen = {}, by = {};
    scoped.forEach(it => {
      if(!sts.includes(it.st)) return;
      const q = _recQuoteOf(it);
      if(!q || seen[q.id]) return;
      seen[q.id] = 1;
      const c = q.currency || curBase();
      by[c] = (by[c] || 0) + Number(q.total || 0);
    });
    return Object.entries(by).map(([c, v]) => curFmt(v, c)).join(" + ");
  };
  const today0 = (typeof todayStr === "function") ? todayStr() : today();
  const list = scoped
    .filter(it => F.status === "all" ? true
                : F.status === "active" ? ["open", "expired", "quoted", "approved"].includes(it.st)
                : F.status === "closed" ? ["done", "declined", "dropped"].includes(it.st)
                : it.st === F.status)
    .filter(it => !F.pri || it.pri === F.pri)
    .sort((a, b) => (REC_ST[a.st].rank - REC_ST[b.st].rank)
                 || ((REC_PRI_RANK[a.pri] ?? 1) - (REC_PRI_RANK[b.pri] ?? 1))
                 || String(a.due || "9999").localeCompare(String(b.due || "9999"))
                 || String(b.reportDate).localeCompare(String(a.reportDate)));
  // v347: every ticked one counts, also those a filter hides now: the button said
  // "One quotation for 1" and drafted three.
  const sel = Object.keys(window._recSel).filter(k => window._recSel[k] && all.some(it => it.key === k));
  const hid = sel.filter(k => !list.some(it => it.key === k)).length;
  const high = scoped.filter(it => it.st === "open" && it.pri === "High").length;
  const stOpt = [["active", "Active"], ["open", "Open"], ["quoted", "Quoted"], ["approved", "Approved"], ["closed", "Closed"], ["all", "All"]];

  const tile = (lb, n, sub, col) => `<div class="rec-k" style="border-top-color:${col}">
      <div class="rec-kv" style="color:${col}">${n}</div><div class="rec-kl">${lb}</div>${sub ? `<div class="rec-ks">${sub}</div>` : ""}</div>`;

  const card = it => {
    const q = _recQuoteOf(it);
    const qst = q && typeof QUO_STATUS !== "undefined" ? (QUO_STATUS[quoteEffectiveStatus(q)] || null) : null;
    const pri = (typeof PMX_PRI !== "undefined" ? PMX_PRI.find(x => x.v === it.pri) : null) || {bg:"#ECEFF1", fg:"#5B6C86"};
    const late = it.due && it.due < today0 && ["open", "expired", "quoted", "approved"].includes(it.st);
    const canQuote = ["open", "expired", "declined"].includes(it.st);
    return `<div class="rec-card${window._recSel[it.key] ? " on" : ""}" style="border-inline-start-color:${REC_ST[it.st].fg}">
      <div class="rec-h">
        ${admin && canQuote ? `<input type="checkbox" class="rec-cb" aria-label="Select ${escapeHtml(it.ref)}" ${window._recSel[it.key] ? "checked" : ""} onchange="recSel(${jsArg(it.key)},this.checked)">` : ""}
        <span class="rec-ref">${escapeHtml(it.ref)}</span>
        <span class="rec-sys">${it.sysIcon} ${escapeHtml(it.sysName)}</span>
        ${_recChip(it.st)}
      </div>
      <div class="rec-d">${escapeHtml(it.d)}</div>
      <div class="rec-m">
        <span class="pmx-chip" style="background:${pri.bg};color:${pri.fg}">${escapeHtml(it.pri)}</span>
        ${it.resp ? `<span>\u{1F464} ${escapeHtml(it.resp)}</span>` : ""}
        ${it.due ? `<span style="${late ? `color:${statusColor("overdue")};font-weight:700` : ""}">\u{1F4C5} ${escapeHtml(fmtDate(it.due))}${late ? " · overdue" : ""}</span>` : ""}
      </div>
      <div class="rec-src">\u{1F3E2} ${escapeHtml([it.client, it.project, it.site].filter(Boolean).join(" · ") || "—")}
        <button type="button" class="rec-lnk" onclick="recOpenReport(${jsArg(it.reportId)})">\u{1F4C4} Report${it.reportDate ? " of " + escapeHtml(fmtDate(it.reportDate)) : ""}</button></div>
      ${q ? `<div class="rec-q">\u{1F4B0} ${fin ? `<button type="button" class="rec-lnk" onclick="recOpenQuote(${jsArg(q.id)})">${escapeHtml(q.ref || "Quotation")}</button>` : escapeHtml(q.ref || "Quotation")}
          ${money ? `· ${escapeHtml(curFmt(q.total || 0, q.currency))}` : ""}
          ${qst ? `<span class="pmx-chip" style="background:${qst.bg};color:${qst.fg}">${escapeHtml(qst.lb)}</span>` : ""}</div>`
        : (it.track && it.track.q ? `<div class="rec-q" style="color:var(--muted)">The quotation it was priced in has been deleted.</div>` : "")}
      ${admin ? `<div class="rec-a">
        ${canQuote ? `<button type="button" class="btn btn-sm" style="background:var(--t2E5FA3,#2E5FA3);color:#fff;border:none" onclick="recQuote([${jsArg(it.key)}])">\u{1F4B0} Quote</button>` : ""}
        ${["done", "dropped"].includes(it.st) ? "" : `<button type="button" class="btn btn-sm btn-secondary" onclick="recMark(${jsArg(it.key)},'done')">✓ Done</button>`}
        ${it.st === "open" ? `<button type="button" class="btn btn-sm btn-secondary" onclick="recMark(${jsArg(it.key)},'dropped')">Not needed</button>` : ""}
        ${["done", "dropped", "declined"].includes(it.st) ? `<button type="button" class="btn btn-sm btn-secondary" onclick="recMark(${jsArg(it.key)},'open')">↺ Reopen</button>` : ""}
      </div>` : ""}
    </div>`;
  };

  return `
  <div class="card">
    <div class="sec-hdr" style="display:flex;align-items:center;gap:8px;flex-wrap:wrap"><b style="flex:1">\u{1F4CC} Recommendation follow-up</b>
      <span style="font-size:11px;color:var(--muted)">${scoped.length} recommendation${scoped.length === 1 ? "" : "s"}</span></div>
    <div style="font-size:11px;color:var(--muted);margin:2px 0 10px;line-height:1.6">Every recommendation from saved multi-system maintenance reports. Price one or several into a quotation; its status follows the quotation in Finance.</div>
    <div class="rec-kr">
      ${tile("Open", cnt("open") + cnt("expired"), high ? `${high} high priority` : "", statusColor("open"))}
      ${tile("Quoted", cnt("quoted"), value(["quoted"]), statusColor("pending"))}
      ${tile("Approved", cnt("approved"), value(["approved"]), statusColor("approved"))}
      ${tile("Done", cnt("done"), "", statusColor("done"))}
    </div>
    <div class="rec-f">
      ${clients.length > 1 ? `<select onchange="recFilter('client',this.value)" aria-label="Client"><option value="">All clients</option>${clients.map(c => `<option ${F.client === c ? "selected" : ""}>${escapeHtml(c)}</option>`).join("")}</select>` : ""}
      ${projects.length > 1 ? `<select onchange="recFilter('project',this.value)" aria-label="Project"><option value="">All projects</option>${projects.map(p => `<option ${F.project === p ? "selected" : ""}>${escapeHtml(p)}</option>`).join("")}</select>` : ""}
      <select onchange="recFilter('pri',this.value)" aria-label="Priority"><option value="">Any priority</option>${["High", "Medium", "Low"].map(p => `<option ${F.pri === p ? "selected" : ""}>${p}</option>`).join("")}</select>
    </div>
    <div class="rec-st">${stOpt.map(([v, lb]) => `<button type="button" class="${F.status === v ? "on" : ""}" onclick="recFilter('status','${v}')">${lb}</button>`).join("")}</div>
  </div>
  ${list.length ? list.map(card).join("") : `<div class="card"><div class="empty" style="line-height:1.7">${all.length
      ? "Nothing matches these filters."
      : "No recommendations yet. They appear here once a <b>Multi-System Maintenance Report</b> with recommendations is <b>saved</b>."}</div></div>`}
  ${admin && sel.length ? `<div class="rec-bulk">
      <span><b>${sel.length}</b> selected${hid ? ` (${hid} hidden by the filters)` : ""}</span>
      <button type="button" class="btn btn-sm" style="background:var(--acc,#C9A84C);color:var(--acc-on,#1B3A6B);border:none;font-weight:700" onclick="recQuote()">\u{1F4B0} One quotation for ${sel.length}</button>
      <button type="button" class="btn btn-sm btn-secondary" onclick="recClearSel()">Clear</button>
    </div>` : ""}`;
}

Object.assign(window, {REC_TRACK_ID, REC_ST, recItems, recStatus, recCounts, recLinkQuote, renderRecRegister});
