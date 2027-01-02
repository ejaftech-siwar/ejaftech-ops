// ════════════════════════════════════════════════════════════════════════════
//  60-dwg-tools.js — v340
//
//  1. DRAWING SET PDF (Drawings › ☰ Register › ⬇ Drawing set PDF): one PDF
//     of the ticked drawings — a cover, a sheet index with the page where
//     each drawing starts, then every drawing's own sheets (plan, schedules,
//     rack and pole details, the extra sheets ticked as each drawing has
//     them), in register order. Each page carries "Set page n / N" under its
//     frame. Until v339 only the register and the transmittal existed, as
//     lists without the drawings.
//  2. MATERIAL REQUESTS (Drawings ⋯ › Request materials from the BOQ;
//     Drawings › 📦 Material requests): the BOQ lines picked, with their
//     quantities, go to the store or to purchase as a numbered request
//     (MR-2026-0001), and are followed to receipt: requested → approved →
//     ordered (purchase: PO, supplier, expected date) → partly received →
//     received; or rejected / cancelled. The requester and the approvers
//     (admin, owner, manager) are told at each step. A PDF of the request
//     with lines and signature boxes. Collection materialRequests, rules v72.
//  3. SITES MAP (Projects › 🗺 Sites map, Areas & Sites › 🗺): every site
//     that has GPS (its geofence, set in Areas & Sites), on one map, with a
//     list, filters by project and a KML file for Google Earth / Maps.
//     The map draws the sites on a grid with a scale bar on this phone, so it
//     works offline; when there is a connection, OpenStreetMap's free map
//     (no key, no cost) can be shown under them, with its credit line.
// ════════════════════════════════════════════════════════════════════════════

// ════════════════════════════════════════════════════════════════════════════
//  1 · DRAWING SET PDF
// ════════════════════════════════════════════════════════════════════════════
function _dwSetX(d, R){
  return {f:"pdf", paper:d.paper || "A1", scale:0, bg:R.setBg !== false, cov:true, cab:true, lbl:true, status:false, sched:true, arch:true, rooms:true, opens:true, view:{}};
}
// The pages every drawing of the set will have, without drawing them.
function dwSetPlan(list, R){
  let n = 2;                                          // cover and the first index page
  const idxRows = Math.max(1, list.length), idxPages = Math.ceil(idxRows / 26);
  n += idxPages - 1;
  return list.map(d => {
    let pages = [];
    try{ if(typeof dwPvBind === "function") dwPvBind(d); if(typeof dwCbReg === "function") dwCbReg(d); pages = dwPdfPlan(d, _dwSetX(d, R)); }catch(e){ console.warn(e); pages = [{k:"plan"}]; }
    const first = n + 1; n += pages.length;
    return {d, pages, first, last:n};
  }).concat([]).map((x, i, a) => Object.assign(x, {total:a.length ? a[a.length - 1].last : n}));
}
function _dwSetStamp(P, W, txt){ P.text(txt, W - 10, 4, {size:2.2, al:"r", color:DW_MUTE}); }
function _dwSetCover(P, list, R, total, setNo){
  const W = 420, H = 297, M = 20;
  P.page(W, H);
  P.style({stroke:DW_NAVY, lw:0.8}); P.path([[M, M, W - M, M, W - M, H - M, M, H - M]], true);
  let brand = "EJAF Technology"; try{ brand = reportBrandName() || brand; }catch(e){}
  try{ P.image({url:EJAF_LOGO_IMG, w:192, h:192}, M + 14, H - M - 48, 34, 34); }catch(e){}
  P.text(dwFitText(String(brand).toUpperCase(), 300, 8, true), M + 56, H - M - 26, {size:8, bold:true, color:DW_NAVY});
  P.text("ELV · Security · Networks", M + 56, H - M - 36, {size:4, color:DW_MUTE});
  P.style({stroke:DW_NAVY, lw:0.5}); P.path([[M + 14, H - M - 58, W - M - 14, H - M - 58]], false);
  P.text("DRAWING SET", M + 14, H / 2 + 24, {size:16, bold:true, color:DW_NAVY});
  const proj = R.project || [...new Set(list.map(d => d.project).filter(Boolean))].join(", ") || "All projects";
  P.text(dwFitText(proj, W - 2 * M - 28, 10, true), M + 14, H / 2 + 6, {size:10, bold:true, color:DW_INK});
  const client = [...new Set(list.map(d => d.client).filter(Boolean))].join(", ");
  const rows = [["Set No.", setNo], ["Date", dwToday()], ["Client", client || "—"], ["Drawings", String(list.length)], ["Pages", String(total)],
    ["Issued for", R.purpose || "—"], ["To", R.to || "—"], ["Issued by", dwMe() || "—"]].filter(r => r[1] !== "—");      // v347: nothing empty on the cover (Client, Issued for, To)
  rows.forEach((r, i) => {
    const x = M + 14 + (i % 2) * 190, y = H / 2 - 14 - Math.floor(i / 2) * 11;
    P.text(r[0], x, y, {size:3.6, color:DW_MUTE}); P.text(dwFitText(r[1], 140, 4.4, true), x + 34, y, {size:4.4, bold:true, color:DW_INK});
  });
  P.text("This set holds the drawings listed in the sheet index that follows, each with its own title block and revision.", M + 14, M + 10, {size:3, color:DW_MUTE});
}
function _dwSetIndex(P, plan, R, setNo, total){
  const W = 420, H = 297, M = 20, per = 26, cols = [["No.", 14], ["Drawing No.", 60], ["Title", 140], ["Rev", 18], ["Status", 40], ["Sheets", 22], ["Set pages", 36], ["Date", 30]];
  let pg = 0;
  for(let i = 0; i < Math.max(1, plan.length); i += per){
    P.page(W, H); pg++;
    P.style({stroke:DW_NAVY, lw:0.5}); P.path([[M, M, W - M, M, W - M, H - M, M, H - M]], true);
    P.text(pg > 1 ? "SHEET INDEX (CONTINUED)" : "SHEET INDEX", M + 8, H - M - 14, {size:7, bold:true, color:DW_NAVY});
    P.text(dwFitText(`${setNo} · ${R.project || "All projects"}`, 200, 3.6, false), W - M - 8, H - M - 14, {size:3.6, al:"r", color:DW_MUTE});
    let y = H - M - 28, x = M + 8;
    P.style({fill:"#EEF2F8"}); P.path([[M + 6, y - 2.5, W - M - 6, y - 2.5, W - M - 6, y + 6, M + 6, y + 6]], true);
    cols.forEach(c => { P.text(c[0], x + 1.5, y, {size:3.2, bold:true, color:DW_NAVY}); x += c[1]; });
    y -= 8.6;
    plan.slice(i, i + per).forEach((p, k) => {
      const d = p.d, v = typeof _dwRegRev === "function" ? _dwRegRev(d) : {rev:d.rev || "0", date:""}, st = (DW_STATUS[d.status || "draft"] || DW_STATUS.draft).lb;
      const cells = [String(i + k + 1), d.sheetNo || "—", dwTitleOf(d), v.rev, st, String(p.pages.length), p.first === p.last ? String(p.first) : `${p.first}–${p.last}`, v.date ? fmtDate(v.date) : "—"];
      let xx = M + 8;
      cells.forEach((c, j) => { P.text(dwFitText(String(c), cols[j][1] - 3, 3.4, j === 1), xx + 1.5, y, {size:3.4, bold:j === 1, color:DW_INK}); xx += cols[j][1]; });
      P.style({stroke:"#D5DCE4", lw:0.15}); P.path([[M + 6, y - 3.2, W - M - 6, y - 3.2]], false);
      y -= 8.6;
    });
    if(!plan.length) P.text("No drawing ticked.", M + 10, y, {size:3.4, color:DW_MUTE});
    _dwSetStamp(P, W, `${setNo} · set page ${1 + pg} / ${total}`);
  }
}
window.dwSetPdf = async function(){
  if(typeof dwQrReady === "function") await dwQrReady();      // v355: the code of each sheet
  const R = window._dwReg;
  if(!R || !R.pick || !R.pick.size) return toast("Tick at least one drawing");
  const list = (typeof dwRegList === "function" ? dwRegList(R.project) : (state.drawings || [])).filter(d => R.pick.has(d.id));
  if(!list.length) return toast("Tick at least one drawing");
  if(!(dwCanEdit() || (typeof hasCap === "function" && hasCap("canExport")))) return toast("Exporting needs the Export or Edit drawings permission");
  dwBusy("Drawing set PDF", "Planning the sheets…");
  try{
    await new Promise(r => setTimeout(r, 30));
    const plan = dwSetPlan(list, R), total = plan.length ? plan[plan.length - 1].total : 2, setNo = R.no ? String(R.no).replace(/^TR-/, "SET-") : "SET-" + dwToday().replace(/-/g, "");
    const P = new DwPdf();
    _dwSetCover(P, list, R, total, setNo); _dwSetStamp(P, 420, `${setNo} · set page 1 / ${total}`);
    _dwSetIndex(P, plan, R, setNo, total);
    const noBg = [];                               // v347: a plan that could not be loaded left its sheet without the building, and the set said ✓
    for(let i = 0; i < plan.length; i++){
      const p = plan[i], d = p.d, X = _dwSetX(d, R);
      dwBusyMsg(`${i + 1} / ${plan.length} · ${d.sheetNo || dwTitleOf(d)}`);
      await new Promise(r => setTimeout(r, 0));
      let bg = null;
      if(X.bg && d.bg && d.bg.fid && typeof dwBgLoad === "function"){ try{ bg = await dwBgLoad(d); }catch(e){ bg = null; } if(!bg) noBg.push(d.sheetNo || dwTitleOf(d)); }
      const opt = {paper:X.paper, scale:0, bg:X.bg, cov:true, cab:true, lbl:true, status:false, view:{}, arch:true};
      p.pages.forEach((pg, k) => {
        const sheet = `${k + 1} / ${p.pages.length}`;
        if(pg.k === "plan" && pg.sys){ const sv = {}; DW_SYS_ORDER.forEach(s => { sv[s] = s === pg.sys; }); dwComposeSheet(P, d, bg, {...opt, sheet, view:{sys:sv}, title:dwTitleOf(d) + " — " + DW_SYS[pg.sys].lb}); }
        else if(pg.k === "plan") dwComposeSheet(P, d, bg, {...opt, sheet});
        else dwComposeExtra(P, d, pg.k, pg.c, {paper:opt.paper, sheet});
        _dwSetStamp(P, P.W || 841, `${setNo} · ${d.sheetNo || ""} · set page ${p.first + k} / ${total}`);
      });
    }
    dwBusyMsg("Writing the PDF…");
    if(noBg.length && !await uiConfirm(`The building plan could not be loaded for ${noBg.length === 1 ? "this drawing" : `these ${noBg.length} drawings`}: ${noBg.join(", ")}.\n\n${isOffline() ? "It is not on this device yet: connect once and try again." : "Open the drawing to see why."} Make the set without ${noBg.length === 1 ? "it" : "them"}?`, {okText:"Make it without", danger:false})) return dwRegOpen();
    const data = await P.end({title:"Drawing set " + setNo, author:dwMe(), subject:R.project || ""});
    dwDownload(data, ("Drawing set " + setNo + (R.project ? " " + R.project : "")).replace(/[\\/:*?"<>|]+/g, "-").trim() + ".pdf", "application/pdf");
    dwRegOpen();
    saveToast(`Drawing set ✓ — ${list.length} drawing${list.length === 1 ? "" : "s"}, ${total} pages`);
  }catch(e){
    console.error(e);
    dwSheet(`${dwSheetHead("Drawing set PDF")}<div class="dw-body"><p class="dw-p">${escapeHtml((e && e.message) || String(e))}</p></div><div class="dw-ft"><button class="btn btn-primary" onclick="dwRegOpen()">OK</button></div>`);
  }
};
// The register panel gains the button and its one option.
if(typeof window.dwRegOpen === "function"){
  const _dwSetReg = window.dwRegOpen;
  window.dwRegOpen = function(){
    _dwSetReg.apply(this, arguments);
    const R = window._dwReg, ov = document.getElementById("dwSheet");
    const ft = ov && ov.querySelector(".dw-ft"), body = ov && ov.querySelector(".dw-body");
    if(body) body.insertAdjacentHTML("beforeend", `<div class="dw-sh" style="margin-top:12px">Drawing set</div>
      <label class="dw-tg"><input type="checkbox" ${R.setBg !== false ? "checked" : ""} onchange="window._dwReg.setBg=this.checked"><span>Background plans on the sheets<em>untick for a lighter file</em></span></label>
      <div class="dw-note">One PDF of the ticked drawings: a cover, the sheet index with the page where each drawing starts, then each drawing's own sheets, as its own export gives them.</div>`);
    if(ft){ ft.classList.add("dw-ft-wrap"); ft.insertAdjacentHTML("beforeend", `<button class="btn btn-primary" onclick="dwSetPdf()">⬇ Drawing set PDF</button>`); }
  };
}

// ════════════════════════════════════════════════════════════════════════════
//  2 · MATERIAL REQUESTS
// ════════════════════════════════════════════════════════════════════════════
const MR_ST = {
  requested:{lb:"Requested", k:"open"}, approved:{lb:"Approved", k:"approved"}, ordered:{lb:"Ordered", k:"progress"},
  partial:{lb:"Partly received", k:"pending"}, received:{lb:"Received", k:"done"}, rejected:{lb:"Rejected", k:"rejected"}, cancelled:{lb:"Cancelled", k:"cancelled"}};
const MR_OPEN = ["requested", "approved", "ordered", "partial"];
const MR_SRC = {store:"From the store", purchase:"To purchase"};
function mrMe(){ const p = state.profile || {}; return String(p.employeeName || p.name || p.email || "").trim(); }
function mrUid(){ try{ const u = window.__fb && window.__fb.auth && window.__fb.auth.currentUser; return (u && u.uid) || (state.profile && (state.profile.uid || state.profile.id)) || ""; }catch(e){ return ""; } }
function mrCanApprove(){
  try{ if(typeof isAdmin === "function" && isAdmin()) return true; }catch(e){}
  const r = String((state.profile || {}).role || "").toLowerCase().trim();
  return r === "admin" || r === "owner" || r === "manager";
}
function mrIsStaff(){ try{ return typeof getUserRole === "function" ? getUserRole() !== "client" : true; }catch(e){ return true; } }
function mrList(){ return Array.isArray(state.matReqs) ? state.matReqs : []; }
function mrGet(id){ return mrList().find(r => r.id === id) || null; }
function mrSubscribe(){
  try{
    const f = window.__fb || {};
    if(!f.onSnapshot || !f.collection || !f.db || !mrIsStaff()) return;
    if(window._mrSub && (state.unsubs || []).includes(window._mrSub)) return;
    const unsub = f.onSnapshot(f.collection(f.db, "materialRequests"), snap => {
      const items = []; snap.forEach(x => items.push({id:x.id, ...x.data()}));
      state.matReqs = items; window._mrDenied = false;
      if(document.getElementById("mrList")) mrPaintList();
      // v342: only when this very request changed: news of another one wiped the quantities being typed here
      if(document.getElementById("mrDetail") && window._mrOpenId && JSON.stringify(mrGet(window._mrOpenId)) !== window._mrShown) mrDetail(window._mrOpenId, true);
      if(window._mrWant && mrGet(window._mrWant)){ const w = window._mrWant; window._mrWant = ""; if(document.getElementById("dwBusyMsg")) mrDetail(w); }
    }, err => {
      window._mrDenied = /permission|insufficient/i.test((err && (err.code || err.message)) || "");
      if(!Array.isArray(state.matReqs)) state.matReqs = [];
      console.warn("materialRequests sync:", err && (err.code || err.message));
      if(document.getElementById("mrList")) mrPaintList();
    });
    window._mrSub = unsub;
    if(Array.isArray(state.unsubs)) state.unsubs.push(unsub);
  }catch(e){ console.warn("materialRequests sync:", e); }
}
async function mrNextNo(){
  const year = new Date().getFullYear();
  try{
    const {db, doc, runTransaction} = window.__fb || {};
    if(!db || !runTransaction) throw new Error("offline");
    const ref = doc(db, "reportCounters", `${year}_MR`);
    const n = await Promise.race([runTransaction(db, async tx => {
      const s = await tx.get(ref), d = s.exists() ? s.data() : {};
      let next = ((d.year === year) ? (d.count || 0) : 0) + 1;
      const taken = refTaken("MR", year); while(taken.has(next)) next++;   // v370: as every number a record keeps (02)
      tx.set(ref, {count:next, year, prefix:"MR"});
      return next;
    }), new Promise((_, rej) => setTimeout(() => rej(new Error("timeout")), 8000))]);
    return `MR-${year}-${String(n).padStart(4, "0")}`;
  }catch(e){
    // no connection: a number from the time, unique enough, marked so it reads as provisional
    return `MR-${year}-T${Date.now().toString(36).toUpperCase().slice(-6)}`;
  }
}
// Approvers to tell about a new request: admins, owners and managers.
function mrApproverUids(){
  const me = mrUid();
  return (state.users || []).filter(u => /^(admin|owner|manager)$/.test(String(u.role || "").toLowerCase().trim()) && u.id && u.id !== me && u.active !== false).map(u => u.id);
}
function _mrNotify(uids, title, body, id){
  if(typeof pushNotification !== "function") return;
  [...new Set(uids.filter(Boolean))].forEach(u => { try{ pushNotification(u, "mat_request", title, body, id); }catch(e){} });
}
function mrTotals(r){
  const L = r.lines || [];
  const q = L.reduce((a, l) => a + (Number(l.appr != null ? l.appr : l.qty) || 0), 0), got = L.reduce((a, l) => a + (Number(l.rec) || 0), 0);
  // v342: what the screen shows is counted by line (n, full, share). Metres of cable
  // and pieces were added together ("305 of 341 received"), so a drum of cable hid
  // the cameras still missing.
  const K = L.map(l => [Number(l.appr != null ? l.appr : l.qty) || 0, Number(l.rec) || 0]).filter(x => x[0] > 0 || x[1] > 0);
  const full = K.filter(x => x[1] >= x[0] - 1e-6).length, sum = K.reduce((a, x) => a + (x[0] > 0 ? Math.min(1, x[1] / x[0]) : 1), 0);
  return {q, got, pct:q ? Math.min(100, Math.round(got * 100 / q)) : 0,
    n:K.length, full, share:!K.length ? 0 : full === K.length ? 100 : Math.min(99, Math.round(sum * 100 / K.length))};
}
// v342: the times are kept in UTC; people read them in their own time
function _mrDay(iso){ const t = new Date(iso); return isNaN(t) ? String(iso || "").slice(0, 10) : `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, "0")}-${String(t.getDate()).padStart(2, "0")}`; }
function _mrAt(iso){ const t = new Date(iso); return isNaN(t) ? String(iso || "") : `${fmtDate(_mrDay(iso))}, ${String(t.getHours()).padStart(2, "0")}:${String(t.getMinutes()).padStart(2, "0")}`; }
// ── From the BOQ of the open drawing ────────────────────────────────────────
window.mrFromBoq = function(){
  const E = _dwE; if(!E) return;
  if(!mrIsStaff()) return toast("Material requests are for staff accounts");
  let rows = [];
  try{ rows = dwBoqRows(E.d) || []; }catch(e){ rows = []; }
  rows = rows.filter(r => Array.isArray(r) && Number(r[5]) > 0);
  if(!rows.length) return toast("This drawing's BOQ is empty — place devices first");
  window._mrNew = {d:E.d, rows, pick:rows.map(() => true), qty:rows.map(r => Number(r[5]) || 0), src:"store", need:"", notes:"", pri:"normal"};
  mrNewPaint();
};
function mrNewPaint(){
  const N = window._mrNew; if(!N) return;
  const d = N.d, n = N.pick.filter(Boolean).length;
  dwSheet(`${dwSheetHead("📦 Request materials", `${d.sheetNo ? d.sheetNo + " · " : ""}${dwTitleOf(d)}${d.project ? " · " + d.project : ""}`)}
  <div class="dw-body">
    <div class="dw-2"><div><label class="dw-lbl">Request to</label><select onchange="window._mrNew.src=this.value">${Object.keys(MR_SRC).map(k => `<option value="${k}" ${N.src === k ? "selected" : ""}>${MR_SRC[k]}</option>`).join("")}</select></div>
      <div><label class="dw-lbl">Needed on site by</label><input type="date" value="${_dwEsc(N.need)}" onchange="window._mrNew.need=this.value"></div></div>
    <div class="dw-2"><div><label class="dw-lbl">Priority</label><select onchange="window._mrNew.pri=this.value">${[["normal", "Normal"], ["urgent", "Urgent"]].map(([k, lb]) => `<option value="${k}" ${N.pri === k ? "selected" : ""}>${lb}</option>`).join("")}</select></div><div></div></div>
    <div class="dw-sh" style="margin-top:10px">BOQ lines <button type="button" class="dw-only" onclick="mrNewAll(true)">All</button><button type="button" class="dw-only" onclick="mrNewAll(false)">None</button></div>
    <div class="mr-lines">${N.rows.map((r, i) => `<label class="mr-line${N.pick[i] ? "" : " off"}"><input type="checkbox" ${N.pick[i] ? "checked" : ""} onchange="mrNewTick(${i},this)">
      <span class="mr-l-t"><b>${_dwEsc(r[1] || r[0])}</b><em>${_dwEsc([r[2], r[3], r[0]].filter(Boolean).join(" · "))}</em></span>
      <input type="number" min="0" step="any" inputmode="decimal" value="${_dwEsc(N.qty[i])}" onchange="window._mrNew.qty[${i}]=Number(this.value)||0" aria-label="Quantity"><span class="mr-u">${_dwEsc(r[4] || "")}</span></label>`).join("")}</div>
    <label class="dw-lbl">Notes</label><input value="${_dwEsc(N.notes)}" oninput="window._mrNew.notes=this.value" placeholder="Delivery to site store, contact…">
    <div class="dw-note">The quantities come from this drawing's BOQ; change any before sending. The approvers (admin and managers) are told, and you can follow the request to receipt in Drawings › 📦 Material requests.</div>
  </div>
  <div class="dw-ft"><button class="btn btn-secondary" onclick="dwSheetClose()">Close</button><button class="btn btn-primary" onclick="mrNewSave()">Send request${n ? " (" + n + ")" : ""}</button></div>`, {wide:true});
}
window.mrNewTick = function(i, el){ const N = window._mrNew; if(!N) return; N.pick[i] = !!el.checked; const row = el.closest(".mr-line"); if(row) row.classList.toggle("off", !el.checked); };
window.mrNewAll = function(on){ const N = window._mrNew; if(!N) return; N.pick = N.pick.map(() => !!on); mrNewPaint(); };
window.mrNewSave = async function(){
  const N = window._mrNew; if(!N) return;
  const lines = N.rows.map((r, i) => ({item:String(r[0] || ""), desc:String(r[1] || ""), model:String(r[2] || ""), sys:String(r[3] || ""), unit:String(r[4] || ""), qty:Number(N.qty[i]) || 0, rec:0}))
    .filter((l, i) => N.pick[i] && l.qty > 0);
  if(!lines.length) return toast("Tick at least one line with a quantity");
  if(N.busy) return;
  N.busy = true;
  try{
    const d = N.d, now = new Date().toISOString(), no = await mrNextNo();
    const rec = {id:"mr" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), no, project:d.project || "", drawingId:d.id || "", drawing:[d.sheetNo, dwTitleOf(d)].filter(Boolean).join(" · "),
      area:d.area || "", site:d.site || "", src:N.src, pri:N.pri, need:N.need || "", notes:String(N.notes || "").trim(), status:"requested", lines,
      by:mrMe(), byUid:mrUid(), createdAt:now, updatedAt:now, hist:[{at:now, by:mrMe(), act:"requested"}]};
    const how = await fbSave("materialRequests", rec);
    if(!how){ N.busy = false; return toast("⚠ Not saved — publish firestore-rules-v72 in the Firebase console (Material requests)", 6000); }
    state.matReqs = mrList().filter(x => x.id !== rec.id).concat([rec]);
    _mrNotify(mrApproverUids(), `📦 Material request ${no}`, `${rec.by} asks for ${lines.length} line${lines.length === 1 ? "" : "s"} ${N.src === "store" ? "from the store" : "to purchase"} — ${rec.project || rec.drawing}`, rec.id);
    window._mrNew = null;
    saveToast(`Request ${no} sent ✓`);          // v342: saveToast says itself when it still has to go out
    mrSubscribe(); mrDetail(rec.id);
  }catch(e){ console.error(e); toast("⚠ Could not send the request: " + ((e && e.message) || e)); }
  finally{ if(window._mrNew) window._mrNew.busy = false; }
};
// ── The list ────────────────────────────────────────────────────────────────
window._mrF = window._mrF || {st:"open", project:""};
window.mrOpen = function(id){
  if(!mrIsStaff()) return toast("Material requests are for staff accounts");
  mrSubscribe();
  if(id && typeof id === "string"){
    // v342: opened from a notification, the requests are only just being fetched:
    // it said "not on this phone yet" and stopped there
    if(!mrGet(id) && !window._mrDenied){
      dwBusy("📦 Material request", "Opening the request…");
      window._mrWant = id;
      setTimeout(() => { if(window._mrWant !== id) return; window._mrWant = ""; if(document.getElementById("dwBusyMsg")){ dwSheetClose(); mrDetail(id); } }, isOffline() ? 1500 : 8000);
      return;
    }
    return mrDetail(id);
  }
  window._mrOpenId = null;
  const F = window._mrF;
  dwSheet(`${dwSheetHead("📦 Material requests", "From the drawings' BOQ to the store or purchase, followed to receipt")}
  <div class="dw-body">
    <div class="dw-2"><div><label class="dw-lbl">Show</label><select onchange="window._mrF.st=this.value;mrPaintList()">${[["open", "Open"], ["mine", "Mine"], ["all", "All"]].concat(Object.keys(MR_ST).map(k => [k, MR_ST[k].lb])).map(([k, lb]) => `<option value="${k}" ${F.st === k ? "selected" : ""}>${lb}</option>`).join("")}</select></div>
      <div><label class="dw-lbl">Project</label><select id="mrFProj" onchange="window._mrF.project=this.value;mrPaintList()"></select></div></div>
    <div id="mrList"></div>
    <div class="dw-note">A new request starts from a drawing: open it, then ⋯ › 📦 Request materials from the BOQ.</div>
  </div>
  <div class="dw-ft"><button class="btn btn-secondary" onclick="dwSheetClose()">Close</button></div>`, {wide:true});
  mrPaintList();
};
function mrChip(st){ const S = MR_ST[st] || MR_ST.requested; return typeof statusChip === "function" ? statusChip(S.lb, S.k) : `<span>${_dwEsc(S.lb)}</span>`; }
window.mrPaintList = function(){
  const box = document.getElementById("mrList"); if(!box) return;
  const F = window._mrF, me = mrUid();
  if(window._mrDenied){ box.innerHTML = `<div class="dw-warn">⚠ Material requests are blocked by the Firestore rules. Publish <b>firestore-rules-v72</b> in the Firebase console.</div>`; return; }
  // v342: the projects are listed as the requests arrive (the first time the list
  // was opened the box held none), and a project no longer there is let go
  const projects = [...new Set(mrList().map(r => r.project).filter(Boolean))].sort(), sel = document.getElementById("mrFProj");
  if(F.project && mrList().length && !projects.includes(F.project)) F.project = "";
  const opts = `<option value="">All projects</option>` + projects.map(p => `<option value="${_dwEsc(p)}" ${p === F.project ? "selected" : ""}>${_dwEsc(p)}</option>`).join("");      // v347: the exact name (two spaces in it chose nothing)
  if(sel && sel._o !== opts){ sel.innerHTML = opts; sel._o = opts; }
  const L = mrList().filter(r => !F.project || r.project === F.project)
    .filter(r => F.st === "all" ? true : F.st === "open" ? MR_OPEN.includes(r.status) : F.st === "mine" ? r.byUid === me : r.status === F.st)
    .sort((a, b) => String(b.createdAt || "").localeCompare(String(a.createdAt || "")));
  box.innerHTML = L.length ? L.map(r => { const T = mrTotals(r), late = r.need && MR_OPEN.includes(r.status) && r.need < dwToday();
    return `<button type="button" class="mr-row" onclick="mrDetail(${jsArg(r.id)})"><span class="mr-r1"><b>${_dwEsc(r.no || "MR")}</b>${mrChip(r.status)}${r.pri === "urgent" ? `<span class="mr-urg">Urgent</span>` : ""}</span>
      <span class="mr-r2">${_dwEsc([r.project, r.drawing].filter(Boolean).join(" · "))}</span>
      <span class="mr-r3">${_dwEsc(MR_SRC[r.src] || "")} · ${(r.lines || []).length} line${(r.lines || []).length === 1 ? "" : "s"} · ${_dwEsc(r.by || "")}${r.need ? ` · <span${late ? ' class="mr-late"' : ""}>needed ${_dwEsc(fmtDate(r.need))}</span>` : ""}</span>
      ${T.got ? `<span class="mr-bar"><i style="width:${T.share}%"></i></span>` : ""}</button>`; }).join("")
    : `<div class="dw-note">${mrList().length ? "No request fits these filters." : "No material requests yet."}</div>`;
};
// ── One request ─────────────────────────────────────────────────────────────
window.mrDetail = function(id, quiet){
  const r = mrGet(id);
  if(!r){ if(!quiet) toast(isOffline() ? "This request is not on this phone yet — connect once to load it" : "This request could not be found — it may have been deleted"); return; }
  window._mrOpenId = id; window._mrShown = JSON.stringify(r);
  const ap = mrCanApprove(), mine = r.byUid && r.byUid === mrUid(), st = r.status || "requested";
  const recv = (ap || mine) && ["approved", "ordered", "partial"].includes(st);
  const editAppr = ap && st === "requested";
  const T = mrTotals(r);
  const lines = (r.lines || []).map((l, i) => `<tr><td><b>${_dwEsc(l.desc || l.item)}</b><em>${_dwEsc([l.model, l.sys].filter(Boolean).join(" · "))}</em></td>
    <td class="n">${_dwEsc(l.qty)} ${_dwEsc(l.unit || "")}</td>
    <td class="n">${editAppr ? `<input type="number" min="0" step="any" inputmode="decimal" id="mrAp${i}" value="${_dwEsc(l.appr != null ? l.appr : l.qty)}">` : _dwEsc(l.appr != null ? l.appr : st === "requested" ? "—" : l.qty)}</td>
    <td class="n">${_dwEsc(Number(l.rec) || 0)}${recv ? `<input type="number" min="0" step="any" inputmode="decimal" id="mrRc${i}" placeholder="+ now" aria-label="Received now">` : ""}</td></tr>`).join("");
  const hist = (r.hist || []).slice().reverse().map(h => `<li><b>${_dwEsc((MR_ST[h.act] || {}).lb || h.act)}</b> · ${_dwEsc(h.by || "")} · ${_dwEsc(_mrAt(h.at))}${h.note ? ` — ${_dwEsc(h.note)}` : ""}</li>`).join("");
  const acts = [];
  if(ap && st === "requested"){ acts.push(`<button class="btn btn-secondary" onclick="mrAct('rejected')">Reject…</button>`, `<button class="btn btn-primary" onclick="mrAct('approved')">Approve</button>`); }
  if(ap && st === "approved" && r.src === "purchase") acts.push(`<button class="btn btn-primary" onclick="mrAct('ordered')">Mark ordered…</button>`);
  if(recv) acts.push(`<button class="btn btn-primary" onclick="mrAct('receive')">Save received</button>`);
  if((mine && st === "requested") || (ap && MR_OPEN.includes(st))) acts.unshift(`<button class="btn btn-secondary" onclick="mrAct('cancelled')">Cancel request…</button>`);
  dwSheet(`${dwSheetHead("📦 " + (r.no || "Material request"), [r.project, r.drawing].filter(Boolean).join(" · "))}
  <div class="dw-body" id="mrDetail">
    <div class="mr-head">${mrChip(st)} <span>${_dwEsc(MR_SRC[r.src] || "")}</span>${r.pri === "urgent" ? `<span class="mr-urg">Urgent</span>` : ""}${T.q ? `<span>${T.full} of ${T.n} line${T.n === 1 ? "" : "s"} received in full (${T.share}%)</span>` : ""}</div>
    <div class="mr-kv">${[["Requested by", r.by], ["On", fmtDate(_mrDay(r.createdAt))], ["Needed by", r.need ? fmtDate(r.need) : "—"], ["Site", [r.area, r.site].filter(Boolean).join(" › ") || "—"],
      r.po ? ["PO / order", r.po] : null, r.sup ? ["Supplier", r.sup] : null, r.eta ? ["Expected", fmtDate(r.eta)] : null, r.notes ? ["Notes", r.notes] : null].filter(Boolean).map(([k, v]) => `<div><span>${_dwEsc(k)}</span><b>${_dwEsc(v || "—")}</b></div>`).join("")}</div>
    <div class="mr-tw"><table class="mr-t"><thead><tr><th>Item</th><th class="n">Asked</th><th class="n">Approved</th><th class="n">Received</th></tr></thead><tbody>${lines}</tbody></table></div>
    ${hist ? `<div class="dw-sh" style="margin-top:10px">History</div><ul class="mr-hist">${hist}</ul>` : ""}
  </div>
  <div class="dw-ft dw-ft-wrap"><button class="btn btn-secondary" data-gb onclick="mrOpen()">‹ All requests</button><button class="btn btn-secondary" onclick="mrPdf(${jsArg(r.id)})">⬇ PDF</button>${acts.join("")}</div>`, {wide:true});
};
// v347: a question (why, which PO) may stay open while someone else goes on with the request: the request was
// then written back as it was before the question, and what had arrived meanwhile was gone. It is read again
// here, and a step it has passed is not taken.
function _mrStill(r, from){
  const now = mrGet(r.id);
  if(!now){ toast("This request is no longer there"); return null; }
  if(now.status !== r.status && !from.includes(now.status)){ toast(`${now.no}: it is ${((MR_ST[now.status] || {}).lb || now.status).toLowerCase()} by now, so nothing was changed`, 6000); mrDetail(now.id); return null; }
  return now;
}
async function _mrSave(r, act, note, extra){
  const now = new Date().toISOString(), next = Object.assign({}, r, extra || {}, {updatedAt:now});
  next.hist = (r.hist || []).concat([{at:now, by:mrMe(), act, note:note || ""}]);
  const how = await fbSave("materialRequests", next);
  if(!how){ toast("⚠ Not saved — check the connection, or publish firestore-rules-v72", 6000); return false; }
  state.matReqs = mrList().map(x => x.id === r.id ? next : x);
  return next;
}
window.mrAct = async function(act){
  if(window._mrActing) return;                    // v347: a second tap on a weak signal wrote the step, and told people, twice
  window._mrActing = true;
  try{ await _mrActRun(act); }finally{ window._mrActing = false; }
};
async function _mrActRun(act){
  let r = mrGet(window._mrOpenId); if(!r) return;
  const ap = mrCanApprove(), mine = r.byUid && r.byUid === mrUid();
  let next = null;
  if(act === "approved"){
    if(!ap) return toast("Only an admin or a manager approves");
    const lines = (r.lines || []).map((l, i) => { const e = document.getElementById("mrAp" + i), v = e ? Number(e.value) : l.qty; return Object.assign({}, l, {appr:isFinite(v) && v >= 0 ? v : l.qty}); });
    if(!lines.some(l => l.appr > 0)) return toast("Approve at least one line with a quantity, or reject the request");
    next = await _mrSave(r, "approved", "", {status:"approved", lines, apBy:mrMe(), apAt:new Date().toISOString()});
    if(next) _mrNotify([r.byUid], `📦 ${r.no} approved`, `${mrMe()} approved your request${r.src === "store" ? " — collect it from the store" : " — it goes to purchase"}`, r.id);
  } else if(act === "rejected" || act === "cancelled"){
    if(act === "rejected" && !ap) return toast("Only an admin or a manager rejects");
    if(act === "cancelled" && !(ap || (mine && r.status === "requested"))) return toast("Only the requester (before approval) or an approver cancels");
    const why = await uiPrompt(act === "rejected" ? "Why is it rejected?" : "Why is it cancelled? (optional)", "", {title:r.no});
    if(why === null) return;
    if(act === "rejected" && !String(why).trim()) return toast("Write the reason for the requester");
    r = _mrStill(r, act === "rejected" ? [] : ap ? MR_OPEN : []); if(!r) return;
    next = await _mrSave(r, act, String(why || "").trim(), {status:act});
    if(next) _mrNotify(act === "rejected" || !mine ? [r.byUid] : mrApproverUids(), `📦 ${r.no} ${act}`, `${mrMe()}: ${String(why || "").trim() || act}`, r.id);
  } else if(act === "ordered"){
    if(!ap) return toast("Only an admin or a manager marks an order");
    const po = await uiPrompt("PO or order reference", r.po || "", {title:r.no}); if(po === null) return;
    const sup = await uiPrompt("Supplier", r.sup || "", {title:r.no}); if(sup === null) return;
    let eta = await uiPrompt("Expected delivery date (YYYY-MM-DD, optional)", r.eta || "", {title:r.no}); if(eta === null) return;
    eta = _digitsAscii(eta);                     // v342: a date in Arabic digits counts too
    const etaOk = /^\d{4}-\d{2}-\d{2}$/.test(String(eta).trim()) ? String(eta).trim() : "";
    if(String(eta).trim() && !etaOk) toast("The date was not YYYY-MM-DD, so it was left out");
    r = _mrStill(r, []); if(!r) return;
    next = await _mrSave(r, "ordered", [po, sup].filter(Boolean).join(" · "), {status:"ordered", po:String(po).trim(), sup:String(sup).trim(), eta:etaOk});
    if(next) _mrNotify([r.byUid], `📦 ${r.no} ordered`, `Ordered${sup ? " from " + sup : ""}${etaOk ? ", expected " + etaOk : ""}`, r.id);
  } else if(act === "receive"){
    if(!(ap || mine)) return toast("Only the requester or an approver records receipt");
    let any = false, over = false;
    const lines = (r.lines || []).map((l, i) => {
      const e = document.getElementById("mrRc" + i), v = e && String(e.value).trim() !== "" ? Number(e.value) : 0;
      if(!(isFinite(v) && v > 0)) return Object.assign({}, l);
      any = true;
      const cap = Number(l.appr != null ? l.appr : l.qty) || 0, rec = dwRound((Number(l.rec) || 0) + v, 3);   // v342: 33.3 + 11.8 m of 45.1 came to 45.09999… and never closed
      if(rec > cap) over = true;
      return Object.assign({}, l, {rec});
    });
    if(!any) return toast("Type the quantity received now on at least one line");
    if(over){
      if(!await uiConfirm("More than approved on a line. Save it anyway?")) return;
      const t = _mrStill(r, []); if(!t) return;
      if(JSON.stringify(t.lines) !== JSON.stringify(r.lines)){ toast("Someone else recorded what arrived meanwhile. Check the quantities and save again", 6000); return mrDetail(t.id); }
      r = t;
    }
    const all = lines.every(l => (Number(l.rec) || 0) >= (Number(l.appr != null ? l.appr : l.qty) || 0));
    next = await _mrSave(r, all ? "received" : "partial", "", {status:all ? "received" : "partial", lines, recAt:new Date().toISOString()});
    if(next) _mrNotify(mine ? mrApproverUids() : [r.byUid], `📦 ${r.no} ${all ? "received" : "partly received"}`, `${mrMe()} recorded what arrived`, r.id);
  }
  if(next){ saveToast(`${r.no}: ${(MR_ST[next.status] || {}).lb || "saved"} ✓`); mrDetail(r.id); }
}
// ── The request as a PDF (A4, with signature boxes) ─────────────────────────
window.mrPdf = async function(id){
  const r = mrGet(id); if(!r) return;
  try{
    const P = new DwPdf(), W = 210, H = 297, M = 14;
    let brand = "EJAF Technology"; try{ brand = reportBrandName() || brand; }catch(e){}
    const cols = [["No.", 10], ["Item", 70], ["Model", 34], ["Unit", 14], ["Asked", 18], ["Approved", 18], ["Received", 18]];
    let y = 0, page = 0;
    const head = () => {
      P.page(W, H); page++; y = H - M;
      try{ P.image({url:EJAF_LOGO_IMG, w:192, h:192}, M, y - 14, 14, 14); }catch(e){}
      P.text(String(brand).toUpperCase(), M + 17, y - 6, {size:4, bold:true, color:DW_NAVY});
      P.text("MATERIAL REQUEST", W - M, y - 6, {size:5, bold:true, al:"r", color:DW_NAVY});
      P.text(r.no || "", W - M, y - 12, {size:3.4, bold:true, al:"r"});
      y -= 18; P.style({stroke:DW_NAVY, lw:0.5}); P.path([[M, y, W - M, y]], false); y -= 6;
      if(page === 1){
        const kv = [["Project", r.project], ["Drawing", r.drawing], ["Requested by", r.by], ["Date", fmtDate(_mrDay(r.createdAt))], ["Request to", MR_SRC[r.src] || ""], ["Needed by", r.need ? fmtDate(r.need) : ""],
          ["Status", (MR_ST[r.status] || {}).lb || ""], ["Priority", r.pri === "urgent" ? "Urgent" : "Normal"], ["PO / order", r.po], ["Supplier", r.sup]].filter(m => String(m[1] || "").trim());      // v347: nothing empty prints; the date as elsewhere
        for(let i = 0; i < kv.length; i += 2){
          [kv[i], kv[i + 1]].forEach((m, j) => { if(!m) return; const x = M + j * (W - 2 * M) / 2; P.text(m[0], x, y, {size:2.4, color:DW_MUTE}); P.text(dwFitText(String(m[1] || "—"), (W - 2 * M) / 2 - 28, 3, true), x + 26, y, {size:3, bold:true}); });
          y -= 6;
        }
        if(r.notes){ P.text("Notes", M, y, {size:2.4, color:DW_MUTE}); dwWrap(r.notes, W - 2 * M - 26, 2.8, false, 3).forEach((l, k) => P.text(l, M + 26, y - k * 4, {size:2.8})); y -= 4 * Math.min(3, dwWrap(r.notes, W - 2 * M - 26, 2.8, false, 3).length) + 2; }
        y -= 2;
      }
      let x = M;
      P.style({fill:"#EEF2F8"}); P.path([[M, y - 2, W - M, y - 2, W - M, y + 5, M, y + 5]], true);
      cols.forEach(c => { P.text(c[0], x + 1.2, y, {size:2.5, bold:true, color:DW_NAVY}); x += c[1]; });
      y -= 7;
    };
    head();
    (r.lines || []).forEach((l, i) => {
      if(y < M + 50){ P.text(`Page ${page} — continued`, W - M, M, {size:2.2, al:"r", color:DW_MUTE}); head(); }
      const cells = [String(i + 1), l.desc || l.item, l.model || "", l.unit || "", String(l.qty), l.appr != null ? String(l.appr) : "", String(Number(l.rec) || 0)];
      let x = M;
      cells.forEach((c, k) => { P.text(dwFitText(c, cols[k][1] - 2.5, 2.7, k === 1), k >= 4 ? x + cols[k][1] - 1.2 : x + 1.2, y, {size:2.7, bold:k === 1, al:k >= 4 ? "r" : "l"}); x += cols[k][1]; });
      P.style({stroke:"#D5DCE4", lw:0.15}); P.path([[M, y - 2.6, W - M, y - 2.6]], false);
      y -= 6.4;
    });
    y -= 8;
    const sig = (lb, x) => { P.text(lb, x, y, {size:2.6, bold:true, color:DW_NAVY}); P.style({stroke:DW_INK, lw:0.3}); P.path([[x, y - 14, x + 54, y - 14]], false); P.text("Name, signature and date", x, y - 18, {size:2.2, color:DW_MUTE}); };
    sig("Requested by", M); sig("Approved by", M + 62); sig("Received by", M + 124);
    P.text(`Girêk · ${r.no || ""} · page ${page}`, M, M - 6, {size:2.2, color:DW_MUTE});
    const data = await P.end({title:"Material request " + (r.no || ""), author:mrMe(), subject:r.project || ""});
    dwDownload(data, ("Material request " + (r.no || "") + (r.project ? " " + r.project : "")).replace(/[\\/:*?"<>|]+/g, "-").trim() + ".pdf", "application/pdf");
  }catch(e){ console.error(e); toast("Could not build the PDF: " + ((e && e.message) || e)); }
};
// The drawing's ⋯ menu gains "Request materials from the BOQ".
if(typeof dwRkMenuItems === "function"){
  const _mrMI = dwRkMenuItems;
  const _mrMD = dwRkMenuDo;
  dwRkMenuItems = function(d, ed){
    const out = _mrMI(d, ed);
    if((d.items || []).length && mrIsStaff()) out.push({v:"mr_boq", label:"📦 Request materials from the BOQ"});
    return out;
  };
  dwRkMenuDo = function(v){
    if(v === "mr_boq"){ mrFromBoq(); return true; }
    return _mrMD(v);
  };
}

// ════════════════════════════════════════════════════════════════════════════
//  3 · SITES MAP
// ════════════════════════════════════════════════════════════════════════════
// Every site with a position: {project, area, site, lat, lng, r}
function mapSites(project){
  const out = [];
  (state.projects || []).forEach(p => {
    if(project && p.name !== project) return;
    const areas = typeof getProjectAreas === "function" ? getProjectAreas(p) : (p.areas || []);
    areas.forEach(a => (a.sites || []).forEach(s => {
      if(s.lat == null || s.lng == null || s.lat === "" || s.lng === "") return;
      const lat = Number(s.lat), lng = Number(s.lng);
      if(!isFinite(lat) || !isFinite(lng) || Math.abs(lat) > 85 || Math.abs(lng) > 180 || (lat === 0 && lng === 0)) return;
      out.push({project:p.name || "", area:a.name || "", site:s.name || "", lat, lng, r:Number(s.radius) || 0, active:a.active !== false && s.active !== false});
    }));
  });
  return out;
}
// Web Mercator, in pixels of the world at zoom z (256 × 2^z).
function _mapX(lng, z){ return (lng + 180) / 360 * 256 * Math.pow(2, z); }
function _mapY(lat, z){ const s = Math.sin(lat * Math.PI / 180); return (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * 256 * Math.pow(2, z); }
function _mapLng(x, z){ return x / (256 * Math.pow(2, z)) * 360 - 180; }
function _mapLat(y, z){ const n = Math.PI - 2 * Math.PI * y / (256 * Math.pow(2, z)); return 180 / Math.PI * Math.atan(0.5 * (Math.exp(n) - Math.exp(-n))); }
const MAP_COLORS = ["#0055AA", "#2E8B57", "#AA3377", "#D62728", "#B07A00", "#3399BB", "#6A3D9A", "#7F7F7F"];
window._map = window._map || {project:"", tiles:null, z:0, cx:0, cy:0, sel:-1};
window.sitesMapOpen = function(project){
  if(typeof getUserRole === "function" && getUserRole() === "client") return toast("The sites map is for staff accounts");
  const M = window._map;
  if(typeof project === "string"){ M.project = project; M.fit = true; }   // v342: opened again for one project, the map stayed where it was last left and showed none of its sites
  if(M.tiles == null) M.tiles = navigator.onLine !== false;
  const projects = [...new Set(mapSites().map(s => s.project).filter(Boolean))].sort();
  if(M.project && !projects.includes(M.project)) M.project = "";
  const S = mapSites(M.project);
  dwSheet(`${dwSheetHead("🗺 Sites map", `${S.length} site${S.length === 1 ? "" : "s"} with GPS${M.project ? " · " + M.project : ""}`)}
  <div class="dw-body">
    <div class="dw-2"><div><label class="dw-lbl">Project</label><select onchange="window._map.project=this.value;window._map.fit=true;sitesMapOpen()"><option value="">All projects</option>${projects.map(p => `<option value="${_dwEsc(p)}" ${p === M.project ? "selected" : ""}>${_dwEsc(p)}</option>`).join("")}</select></div>
      <div><label class="dw-lbl">Map under the sites</label><select onchange="window._map.tiles=this.value==='osm';mapPaint()"><option value="osm" ${M.tiles ? "selected" : ""}>OpenStreetMap (needs a connection)</option><option value="none" ${M.tiles ? "" : "selected"}>None — grid only (offline)</option></select></div></div>
    ${S.length ? `<div class="map-w" id="mapW"><div class="map-in" id="mapIn"></div>
      <div class="map-zm"><button type="button" onclick="mapZoom(1)" aria-label="Zoom in">+</button><button type="button" onclick="mapZoom(-1)" aria-label="Zoom out">−</button><button type="button" onclick="mapFit()" aria-label="Show all sites">⤢</button></div>
      <div class="map-cr" id="mapCr"></div><div class="map-sb" id="mapSb"></div><div class="map-pop" id="mapPop"></div></div>
      <div class="map-list">${S.map((s, i) => `<button type="button" onclick="mapPick(${i})"><i style="background:${MAP_COLORS[projects.indexOf(s.project) % MAP_COLORS.length] || MAP_COLORS[0]}"></i><b>${_dwEsc(s.site)}</b><span>${_dwEsc([s.project, s.area].filter(Boolean).join(" › "))}</span><em>${s.lat.toFixed(5)}, ${s.lng.toFixed(5)}</em></button>`).join("")}</div>`
    : `<div class="dw-note">No site has a GPS position yet. Set one in Projects › 🗺 Areas & Sites: type the latitude and longitude, or stand on the site and tap 📡 Here.</div>`}
    <div class="dw-note">Positions are the geofences set in Areas &amp; Sites. The grid and the sites are drawn on this phone and work offline; the OpenStreetMap layer is loaded from the internet when there is a connection.</div>
  </div>
  <div class="dw-ft dw-ft-wrap"><button class="btn btn-secondary" onclick="dwSheetClose()">Close</button>${S.length ? `<button class="btn btn-secondary" onclick="mapKml()">⬇ KML (Google Earth)</button>` : ""}</div>`, {wide:true});
  if(S.length){ M.list = S; M.projects = projects; if(M.fit !== false || !M.z) mapFit(true); else mapPaint(); M.fit = false; _mapBind(); }
};
window.mapFit = function(quiet){
  const M = window._map, S = M.list || [], w = document.getElementById("mapW"); if(!S.length || !w) return;
  const W = w.clientWidth || 340, H = w.clientHeight || 300;
  let z = 18;
  for(; z > 1; z--){
    const xs = S.map(s => _mapX(s.lng, z)), ys = S.map(s => _mapY(s.lat, z));
    if(Math.max(...xs) - Math.min(...xs) <= W - 150 && Math.max(...ys) - Math.min(...ys) <= H - 110) break;
  }
  z = Math.min(S.length === 1 ? 16 : 17, z);
  const xs = S.map(s => _mapX(s.lng, z)), ys = S.map(s => _mapY(s.lat, z));
  M.z = z; M.cx = (Math.max(...xs) + Math.min(...xs)) / 2 + 24; M.cy = (Math.max(...ys) + Math.min(...ys)) / 2; M.sel = -1;
  mapPaint();
};
window.mapZoom = function(dz, px, py){
  const M = window._map, w = document.getElementById("mapW"); if(!w) return;
  const z2 = Math.max(2, Math.min(19, M.z + dz)); if(z2 === M.z) return;
  const W = w.clientWidth, H = w.clientHeight, ax = px == null ? W / 2 : px, ay = py == null ? H / 2 : py;
  const wx = M.cx + (ax - W / 2), wy = M.cy + (ay - H / 2), k = Math.pow(2, z2 - M.z);
  M.cx = wx * k - (ax - W / 2); M.cy = wy * k - (ay - H / 2); M.z = z2;
  mapPaint();
};
window.mapPick = function(i){
  const M = window._map, s = (M.list || [])[i]; if(!s) return;
  M.sel = i; M.cx = _mapX(s.lng, M.z); M.cy = _mapY(s.lat, M.z);
  if(M.z < 14){ M.z = 15; M.cx = _mapX(s.lng, 15); M.cy = _mapY(s.lat, 15); }
  mapPaint();
  const w = document.getElementById("mapW"); if(w && w.scrollIntoView) w.scrollIntoView({block:"nearest", behavior:"smooth"});
};
// Paint the tiles (when on), the grid, the sites and the scale bar.
window.mapPaint = function(){
  const M = window._map, w = document.getElementById("mapW"), inn = document.getElementById("mapIn"); if(!w || !inn) return;
  const W = w.clientWidth || 340, H = w.clientHeight || 300, z = M.z, n = Math.pow(2, z), x0 = M.cx - W / 2, y0 = M.cy - H / 2;
  let h = "";
  if(M.tiles && navigator.onLine !== false){
    const tx0 = Math.floor(x0 / 256), tx1 = Math.floor((x0 + W) / 256), ty0 = Math.max(0, Math.floor(y0 / 256)), ty1 = Math.min(n - 1, Math.floor((y0 + H) / 256));
    for(let ty = ty0; ty <= ty1; ty++) for(let tx = tx0; tx <= tx1; tx++){
      const X = ((tx % n) + n) % n;
      h += `<img class="map-t" alt="" draggable="false" src="https://tile.openstreetmap.org/${z}/${X}/${ty}.png" style="left:${Math.round(tx * 256 - x0)}px;top:${Math.round(ty * 256 - y0)}px" onerror="this.remove()">`;
    }
  }
  // the grid: lines of latitude and longitude at a round step
  const span = _mapLng(x0 + W, z) - _mapLng(x0, z), steps = [10, 5, 2, 1, 0.5, 0.2, 0.1, 0.05, 0.02, 0.01, 0.005, 0.002, 0.001, 0.0005, 0.0002, 0.0001];
  const st = steps.find(s => span / s >= 3) || 0.0001, dp = Math.max(0, Math.ceil(-Math.log10(st)));
  let svg = "";
  for(let g = Math.ceil(_mapLng(x0, z) / st) * st; g <= _mapLng(x0 + W, z); g += st){ const x = _mapX(g, z) - x0; svg += `<line x1="${x}" y1="0" x2="${x}" y2="${H}"/><text x="${x + 3}" y="12">${g.toFixed(dp)}°</text>`; }
  for(let g = Math.ceil(_mapLat(y0 + H, z) / st) * st; g <= _mapLat(y0, z); g += st){ const y = _mapY(g, z) - y0; svg += `<line x1="0" y1="${y}" x2="${W}" y2="${y}"/><text x="3" y="${y - 3}">${g.toFixed(dp)}°</text>`; }
  // geofence circles (metres → pixels at this latitude)
  (M.list || []).forEach(s => {
    if(!(s.r > 0)) return;
    const mpp = 156543.03392 * Math.cos(s.lat * Math.PI / 180) / n, r = s.r / mpp;
    if(r >= 3) svg += `<circle class="map-fence" cx="${_mapX(s.lng, z) - x0}" cy="${_mapY(s.lat, z) - y0}" r="${r}"/>`;
  });
  h += `<svg class="map-g" width="${W}" height="${H}">${svg}</svg>`;
  (M.list || []).forEach((s, i) => {
    const x = _mapX(s.lng, z) - x0, y = _mapY(s.lat, z) - y0;
    if(x < -40 || y < -40 || x > W + 40 || y > H + 40) return;
    const c = MAP_COLORS[(M.projects || []).indexOf(s.project) % MAP_COLORS.length] || MAP_COLORS[0];
    h += `<button type="button" class="map-pin${M.sel === i ? " on" : ""}${s.active ? "" : " off"}" style="left:${x}px;top:${y}px;--pc:${c}" onclick="event.stopPropagation();mapPick(${i})" aria-label="${_dwEsc(s.site)}"><i></i>${z >= 12 || M.sel === i ? `<span>${_dwEsc(s.site)}</span>` : ""}</button>`;
  });
  inn.innerHTML = h;
  // scale bar: a round length near 90 px
  const mpp = 156543.03392 * Math.cos(_mapLat(M.cy, z) * Math.PI / 180) / n, nice = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10000, 20000, 50000, 100000, 200000, 500000, 1000000];
  const L = nice.reduce((b, v) => v / mpp <= 110 ? v : b, nice[0]), sb = document.getElementById("mapSb");
  if(sb) sb.innerHTML = `<i style="width:${Math.round(L / mpp)}px"></i><span>${L >= 1000 ? L / 1000 + " km" : L + " m"}</span>`;
  const cr = document.getElementById("mapCr");
  if(cr) cr.innerHTML = M.tiles && navigator.onLine !== false ? `© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors` : "Grid only · offline";
  const pop = document.getElementById("mapPop"), s = (M.list || [])[M.sel];
  if(pop){
    if(s){
      const x = _mapX(s.lng, z) - x0, y = _mapY(s.lat, z) - y0;
      pop.style.left = Math.max(8, Math.min(W - 228, x - 110)) + "px"; pop.style.top = Math.max(8, y - 118) + "px"; pop.style.display = "block";
      pop.innerHTML = `<b>${_dwEsc(s.site)}</b><span>${_dwEsc([s.project, s.area].filter(Boolean).join(" › "))}</span><em>${s.lat.toFixed(6)}, ${s.lng.toFixed(6)}${s.r ? " · fence " + s.r + " m" : ""}</em>
        <a href="https://www.google.com/maps?q=${s.lat},${s.lng}" target="_blank" rel="noopener">Open in Google Maps ↗</a>`;
    } else pop.style.display = "none";
  }
};
// Drag to pan, wheel and pinch to zoom.
function _mapBind(){
  const w = document.getElementById("mapW"); if(!w || w._b) return;
  w._b = true;
  const pts = new Map();
  let last = null, pinch = 0, moved = false;
  w.addEventListener("pointerdown", e => { if(e.target.closest("button,a")) return; w.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); last = [e.clientX, e.clientY]; moved = false;
    if(pts.size === 2){ const [a, b] = [...pts.values()]; pinch = Math.hypot(a[0] - b[0], a[1] - b[1]); } });
  w.addEventListener("pointermove", e => {
    if(!pts.has(e.pointerId)) return;
    pts.set(e.pointerId, [e.clientX, e.clientY]);
    const M = window._map;
    if(pts.size === 2){
      const [a, b] = [...pts.values()], dd = Math.hypot(a[0] - b[0], a[1] - b[1]);
      if(pinch && Math.abs(Math.log2(dd / pinch)) >= 0.6){ const r = w.getBoundingClientRect(); mapZoom(dd > pinch ? 1 : -1, (a[0] + b[0]) / 2 - r.left, (a[1] + b[1]) / 2 - r.top); pinch = dd; }
      return;
    }
    if(!last) return;
    const dx = e.clientX - last[0], dy = e.clientY - last[1];
    if(Math.abs(dx) + Math.abs(dy) > 2) moved = true;
    M.cx -= dx; M.cy -= dy; last = [e.clientX, e.clientY];
    if(!w._raf){ w._raf = requestAnimationFrame(() => { w._raf = 0; mapPaint(); }); }
  });
  const up = e => { pts.delete(e.pointerId); if(pts.size < 2) pinch = 0; if(!pts.size){ last = null; if(!moved && !e.target.closest("button,a")){ window._map.sel = -1; mapPaint(); } } };
  w.addEventListener("pointerup", up); w.addEventListener("pointercancel", up);
  w.addEventListener("wheel", e => { e.preventDefault(); const r = w.getBoundingClientRect(); mapZoom(e.deltaY < 0 ? 1 : -1, e.clientX - r.left, e.clientY - r.top); }, {passive:false});
}
// KML: opens in Google Earth, Google My Maps and most GIS programs.
window.mapKml = function(){
  const M = window._map, S = M.list || [];
  const x = s => String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const by = {};
  S.forEach(s => { (by[s.project || "Sites"] = by[s.project || "Sites"] || []).push(s); });
  const kml = `<?xml version="1.0" encoding="UTF-8"?>\n<kml xmlns="http://www.opengis.net/kml/2.2"><Document><name>${x("Girêk sites" + (M.project ? " — " + M.project : ""))}</name>\n` +
    Object.keys(by).sort().map(p => `<Folder><name>${x(p)}</name>\n` + by[p].map(s => `<Placemark><name>${x(s.site)}</name><description>${x([s.project, s.area].filter(Boolean).join(" › ") + (s.r ? " · fence " + s.r + " m" : ""))}</description><Point><coordinates>${s.lng},${s.lat},0</coordinates></Point></Placemark>`).join("\n") + `\n</Folder>`).join("\n") +
    `\n</Document></kml>\n`;
  dwDownload(kml, ("Sites" + (M.project ? " " + M.project : "")).replace(/[\\/:*?"<>|]+/g, "-").trim() + ".kml", "application/vnd.google-earth.kml+xml");
  saveToast(`KML exported ✓ — ${S.length} site${S.length === 1 ? "" : "s"}`);
};
window.addEventListener("resize", () => { if(document.getElementById("mapW")) mapPaint(); });

// The material requests list on the Drawings home.
function _dwToolsReady(){ return true; }
try{ if(state && state.initialized && state.profile) mrSubscribe(); }catch(e){}
Object.assign(window, {dwSetPlan, MR_ST, mrSubscribe, mrNextNo, mrTotals, mrCanApprove, mapSites, _mapX, _mapY, _mapLat, _mapLng, _dwToolsReady});
