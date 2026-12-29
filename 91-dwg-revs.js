// ════════════════════════════════════════════════════════════════════════════
//  v355 · TWO REVISIONS SIDE BY SIDE
//  When a revision is issued, a copy of the drawing as it is then is kept with
//  its files (drawingFiles, kind "rev"; revs[].snap says where). Two of them,
//  or one and the drawing of today, are compared: devices added, removed,
//  moved or changed, cables and walls, and the quantities of the BOQ. The
//  differences are drawn on the plan and printed as a PDF.
//  The plan behind the drawing is not copied, only what is drawn in the app.
// ════════════════════════════════════════════════════════════════════════════
// Everything drawn in the app; not the plan behind it, nor the record itself
const DW_SNAP_OUT = ["id", "bg", "cad", "revs", "project", "client", "createdAt", "createdBy", "updatedAt", "updatedBy"];
function dwSnapOf(d){ const o = {}; Object.keys(d).forEach(k => { if(!DW_SNAP_OUT.includes(k)) o[k] = d[k]; }); return JSON.stringify(o); }
async function dwSnapPut(d){ const s = dwSnapOf(d), z = await dwGzip(s), f = await dwFilePut(z || s, {did:d.id, kind:"rev", enc:z ? "gz" : "txt"}); return {fid:f.fid, parts:f.parts, enc:z ? "gz" : "txt", at:dwNow()}; }
async function dwSnapGet(d, r){
  const q = r.snap; let s = await dwFileGet(q.fid, q.parts); if(s == null) throw new Error("the copy is missing"); if(q.enc === "gz") s = await dwGunzip(s);
  return _dwDefaults(Object.assign({id:d.id, project:d.project, client:d.client, revs:[], updatedAt:q.at}, JSON.parse(s), {rev:r.r}));
}
// Called when a revision is issued (28). An issue never fails because of its copy.
async function dwSnapTake(d, r){
  try{ r.snap = await dwSnapPut(d); return true; }catch(e){ console.warn("revision copy", e); setTimeout(() => toast("\u26A0 The revision is issued, but its copy for comparing could not be kept. Revisions, then Keep a copy, tries again", 6500), 1500); return false; }
}
// ── What is different ───────────────────────────────────────────────────────
const _dwrJ = x => JSON.stringify(x, (k, v) => v && typeof v === "object" && !Array.isArray(v) ? Object.keys(v).sort().reduce((o, q) => { if(v[q] !== undefined && v[q] !== "" && v[q] !== null && v[q] !== false) o[q] = v[q]; return o; }, {}) : v);
const DW_CMP_P = {m:"model", h:"mount height", fov:"field of view", hpx:"resolution", ip:"IP address", mac:"MAC address", sn:"serial number", sw:"switch", port:"port", vlan:"VLAN", note:"note", pole:"pole", rng:"range", u:"rack size", eq:"rack equipment"};
function dwRevDiff(a, b){
  const ua = dwUpm(a) || 1, ub = dwUpm(b) || 1, idx = L => new Map((L || []).map(x => [x.id, x])), out = {add:[], del:[], mov:[], chg:[], cab:{add:[], del:[], chg:[]}, bld:[], boq:[]};
  const A = idx(a.items), B = idx(b.items), pa = it => dwItemCenter(it, a), pb = it => dwItemCenter(it, b), real = it => !!dwKind(it.k);
  B.forEach((it, id) => { if(real(it) && !A.has(id)) out.add.push(it); }); A.forEach((it, id) => { if(real(it) && !B.has(id)) out.del.push(it); });
  B.forEach((n, id) => {
    const o = A.get(id); if(!o || !real(n)) return; const p = pa(o), q = pb(n), m = Math.hypot(q[0] / ub - p[0] / ua, q[1] / ub - p[1] / ua), w = [];
    if(o.k !== n.k) w.push(`was ${(dwKind(o.k) || {}).lb || o.k}`); if((o.tag || "") !== (n.tag || "")) w.push(`tag was ${o.tag || "\u2014"}`);
    const t = Math.abs(((Number(n.a) || 0) - (Number(o.a) || 0) + 540) % 360 - 180); if(t >= 3 && ((dwKind(n.k) || {}).cam || (dwKind(n.k) || {}).rack)) w.push(`turned ${Math.round(t)}\u00B0`);
    const P = o.p || {}, Q = n.p || {}, ks = [...new Set([...Object.keys(P), ...Object.keys(Q)])].filter(k => k[0] !== "_" && !["host", "hw", "wf", "note"].includes(k) && _dwrJ([P[k] == null || P[k] === "" || P[k] === false ? null : P[k]]) !== _dwrJ([Q[k] == null || Q[k] === "" || Q[k] === false ? null : Q[k]]));
    const short = v => v == null || v === "" ? "none" : typeof v === "object" ? "" : String(v); let more = 0; ks.forEach(k => { const lb = DW_CMP_P[k]; if(!lb){ more = 1; return; } const x = short(P[k]), y = short(Q[k]); w.push(x && y ? `${lb} ${x} \u2192 ${y}` : `${lb} changed`); }); if(more) w.push("settings changed");
    const mv = m > 0.05; if(mv) out.mov.push({o, n, m, from:[p[0] / ua * ub, p[1] / ua * ub], w}); else if(w.length) out.chg.push({o, n, w});
  });
  const CA = idx(a.cables), CB = idx(b.cables), len = (c, d) => { try{ return dwCableLen(c, d).total || 0; }catch(e){ return 0; } };
  CB.forEach((c, id) => { const o = CA.get(id); if(!o) return out.cab.add.push({c, L:len(c, b)}); const l0 = len(o, a), l1 = len(c, b); if(o.t !== c.t || Math.abs(l1 - l0) > 0.5 || (o.from || "") !== (c.from || "") || (o.to || "") !== (c.to || "")) out.cab.chg.push({c, o, d:l1 - l0}); }); CA.forEach((c, id) => { if(!CB.has(id)) out.cab.del.push({c, L:len(c, a)}); });
  [["walls", "Walls"], ["opens", "Doors and windows"], ["rooms", "Rooms"], ["zones", "Areas and zones"], ["trays", "Containment"], ["cols", "Columns"], ["fx", "Fixtures and furniture"], ["notes", "Texts"]].forEach(([k, lb]) => {
    const X = idx(a[k]), Y = idx(b[k]); let n = 0, g = 0, c = 0; Y.forEach((v, id) => { if(!X.has(id)) n++; else if(_dwrJ(v) !== _dwrJ(X.get(id))) c++; }); X.forEach((v, id) => { if(!Y.has(id)) g++; }); if(n || g || c) out.bld.push({lb, n, g, c}); });
  const boq = d => { const M = new Map(); let L = []; try{ L = dwBoqRows(d) || []; }catch(e){ console.warn("boq", e); } L.forEach(r => { const k = [r[1], r[2], r[3], r[4]].join("|"), q = M.get(k); if(q) q[5] += Number(r[5]) || 0; else M.set(k, [...r.slice(0, 5), Number(r[5]) || 0]); }); return M; }, X = boq(a), Y = boq(b);
  new Set([...X.keys(), ...Y.keys()]).forEach(k => { const x = X.get(k), y = Y.get(k), q0 = x ? x[5] : 0, q1 = y ? y[5] : 0; if(Math.abs(q1 - q0) > 0.049) out.boq.push({r:y || x, q0, q1}); });
  out.n = out.add.length + out.del.length + out.mov.length + out.chg.length; out.any = !!(out.n || out.cab.add.length || out.cab.del.length || out.cab.chg.length || out.bld.length || out.boq.length); return out;
}
const DW_CMP_C = {add:"#1B8A3A", del:"#D32F2F", mov:"#1565C0", chg:"#EF6C00"};
function dwCmpPrims(D, b, R0){
  const out = [], ring = (x, y, r, c, dash) => out.push(_dwLvDisc(x, y, r, c, 0.13), {t:"c", x, y, r, st:c, lw:0.8, dash:dash || null}), rad = it => { const f = dwFoot(it, b); return Math.max(R0 * 1.5, f ? Math.max(f.hd, f.hw) * 1.25 : 0); };
  D.D.add.forEach(it => { const c = dwItemCenter(it, b); ring(c[0], c[1], rad(it), DW_CMP_C.add); }); D.D.chg.forEach(x => { const c = dwItemCenter(x.n, b); ring(c[0], c[1], rad(x.n), DW_CMP_C.chg); });
  const f = (dwUpm(b) || 1) / (dwUpm(D.a) || 1), at = it => { const c = dwItemCenter(it, D.a); return [c[0] * f, c[1] * f]; };
  D.D.del.forEach(it => { const c = at(it), r = R0 * 1.3, k = r * 0.7; ring(c[0], c[1], r, DW_CMP_C.del, [1.5, 1]); out.push({t:"l", segs:[c[0] - k, c[1] - k, c[0] + k, c[1] + k, c[0] - k, c[1] + k, c[0] + k, c[1] - k], st:DW_CMP_C.del, lw:0.7}, {t:"x", s:it.tag || "", x:c[0], y:c[1] - r * 1.15, h:R0 * 0.55, al:"c", va:"t", co:DW_CMP_C.del, b:true, halo:1}); });
  D.D.mov.forEach(x => {
    const c = dwItemCenter(x.n, b), p = x.from, L = Math.hypot(c[0] - p[0], c[1] - p[1]), r = rad(x.n); ring(c[0], c[1], r, DW_CMP_C.mov); out.push({t:"c", x:p[0], y:p[1], r:R0 * 0.8, st:DW_CMP_C.mov, lw:0.6, dash:[1.2, 1]});
    if(L > r + R0 * 1.2){ const ux = (c[0] - p[0]) / L, uy = (c[1] - p[1]) / L, e = [c[0] - ux * r, c[1] - uy * r], h = R0 * 0.8; out.push({t:"l", segs:[p[0] + ux * R0 * 0.8, p[1] + uy * R0 * 0.8, e[0], e[1], e[0], e[1], e[0] - ux * h - uy * h * 0.5, e[1] - uy * h + ux * h * 0.5, e[0], e[1], e[0] - ux * h + uy * h * 0.5, e[1] - uy * h - ux * h * 0.5], st:DW_CMP_C.mov, lw:0.7}); }
  }); return out;
}
function dwCmpRender(E, svg){ if(E.cmp && E.cmp.live && E.els.notes) E.els.notes.insertAdjacentHTML("beforeend", `<g data-lv="cmp">${svg(dwCmpPrims(E.cmp, E.d, _dwRb()))}</g>`); }

// ── The window ──────────────────────────────────────────────────────────────
function _dwCmpL(d){ return (d.revs || []).filter(r => r.snap && r.snap.fid); }
// The buttons under the list of revisions (28)
function dwCmpHTML(d, ed){
  const L = _dwCmpL(d), last = (d.revs || [])[d.revs.length - 1], none = last && !last.snap;
  return `<div class="dw-acts">${L.length ? `<button type="button" class="btn btn-sm btn-secondary" onclick="dwCmpOpen()">\u21C4 Compare revisions</button>` : ""}${none && ed ? `<button type="button" class="btn btn-sm btn-secondary" onclick="dwSnapNow()">Keep a copy as Rev ${_dwEsc(last.r)}</button>` : ""}</div>
    ${none ? `<div class="dw-note">Rev ${_dwEsc(last.r)} was issued without a copy to compare with.${ed ? " If nothing was changed since, keep one now." : ""}</div>` : !L.length ? `<div class="dw-note">From now on every revision issued keeps a copy, so two of them can be compared.</div>` : ""}`;
}
window.dwSnapNow = async function(){
  const E = _dwE; if(!E || !E.canEdit) return; const r = E.d.revs[E.d.revs.length - 1]; if(!r || r.snap) return; if(!await uiConfirm(`Keep the drawing as it is now as the copy of Rev ${r.r}?\n\nRight only when nothing was changed since Rev ${r.r} was issued.`, {okText:"Keep a copy", danger:false})) return;
  dwEdBegin(); if(!await dwSnapTake(E.d, r)) return; dwEdChanged({noRender:true}); if(await dwSave(true)) saveToast(`Copy of Rev ${r.r} kept \u2713`); if(_dwE === E) dwRevsOpen();
};
window.dwCmpOpen = async function(ia, ib){
  const E = _dwE; if(!E) return; const d = E.d, L = _dwCmpL(d); if(!L.length) return toast("No revision has a copy yet");
  // the newest issue against today; when today is that issue, the one before against it
  const now = "now", idx = x => x === now ? 1e9 : L.findIndex(r => r.r === x); if(ia == null){ const l = L[L.length - 1]; ib = now; ia = l.r; if(L.length > 1 && d.rev === l.r && !E.dirty && d.updatedAt && l.snap.at && Math.abs(new Date(d.updatedAt) - new Date(l.snap.at)) < 120000){ ia = L[L.length - 2].r; ib = l.r; } }
  if(ia !== now && ib !== now && idx(ia) > idx(ib) || ia === now){ const t = ia; ia = ib; ib = t; } dwBusy("Compare revisions", "Opening the copies\u2026"); let a, b;
  try{ a = await dwSnapGet(d, L[idx(ia)]); b = ib === now ? d : await dwSnapGet(d, L[idx(ib)]); }catch(e){ console.warn(e); dwSheetClose(); return toast("\u26A0 The copy could not be opened: " + ((e && e.message) || e), 6000); }
  if(_dwE !== E) return; const D = dwRevDiff(a, b); if(typeof dwCbReg === "function") dwCbReg(d); E.cmp = {a, b, ia, ib, D, live:ib === now}; dwEdRenderContent(); _dwCmpPaint();
};
const _dwCmpNm = x => x === "now" ? "The drawing now" : "Rev " + x;
function _dwCmpPaint(){
  const E = _dwE, C = E && E.cmp; if(!C) return; const D = C.D, L = _dwCmpL(E.d), opt = s => L.map(r => `<option value="${_dwEsc(r.r)}" ${r.r === s ? "selected" : ""}>Rev ${_dwEsc(r.r)} \u00B7 ${fmtDate(r.d)}</option>`).join("") + (`<option value="now" ${s === "now" ? "selected" : ""}>The drawing now</option>`);
  const li = (c, it, s) => { const on = C.live && E.d.items.some(x => x.id === it.id); return `<button type="button" class="dw-li" ${on ? `onclick="dwSheetClose();dwEdFocus(${jsArg(it.id)})"` : "disabled"}><b><i class="dw-dot" style="background:${c}"></i>${_dwEsc(it.tag || "")}</b><span>${_dwEsc((dwKind(it.k) || {}).lb || "")}${s ? " \u00B7 " + _dwEsc(s) : ""}</span></button>`; };
  const sec = (lb, c, R) => R.length ? `<div class="dw-sh" style="margin-top:12px">${lb} (${R.length})</div><div class="dw-list">${R.slice(0, 200).join("")}</div>${R.length > 200 ? `<div class="dw-note">and ${R.length - 200} more, all in the PDF</div>` : ""}` : "", q = v => String(dwRound(v, 1)), cab = [[D.cab.add.length, "added"], [D.cab.del.length, "removed"], [D.cab.chg.length, "changed"]].filter(x => x[0]).map(x => x.join(" ")).join(", ");
  dwSheet(`${dwSheetHead("Compare revisions", D.any ? `${D.add.length} added \u00B7 ${D.del.length} removed \u00B7 ${D.mov.length} moved \u00B7 ${D.chg.length} changed` : "No difference between the two")}
  <div class="dw-body" id="dwCmpBox"><div class="dw-2"><div><label class="dw-lbl">From</label><select id="cmpA" onchange="dwCmpOpen(this.value,document.getElementById('cmpB').value)">${opt(C.ia)}</select></div><div><label class="dw-lbl">To</label><select id="cmpB" onchange="dwCmpOpen(document.getElementById('cmpA').value,this.value)">${opt(C.ib)}</select></div></div>
    ${D.boq.length ? `<div class="dw-sh" style="margin-top:10px">Quantities</div><table class="dw-tbl"><thead><tr><th>Item</th><th>Before</th><th>Now</th><th>Difference</th></tr></thead><tbody>${D.boq.map(x => `<tr><td>${_dwEsc([x.r[1], x.r[2]].filter(Boolean).join(" \u00B7 "))}</td><td>${q(x.q0)}</td><td>${q(x.q1)}</td><td><b style="color:${x.q1 > x.q0 ? DW_CMP_C.add : DW_CMP_C.del}">${x.q1 > x.q0 ? "+" : "\u2212"}${q(Math.abs(x.q1 - x.q0))} ${_dwEsc(x.r[4] || "")}</b></td></tr>`).join("")}</tbody></table>` : ""}
    ${sec("Added", DW_CMP_C.add, D.add.map(it => li(DW_CMP_C.add, it)))}${sec("Removed", DW_CMP_C.del, D.del.map(it => li(DW_CMP_C.del, it)))}${sec("Moved", DW_CMP_C.mov, D.mov.map(x => li(DW_CMP_C.mov, x.n, [`${dwRound(x.m, 2)} m`].concat(x.w).join(", "))))}${sec("Changed", DW_CMP_C.chg, D.chg.map(x => li(DW_CMP_C.chg, x.n, x.w.join(", "))))}
    ${cab || D.bld.length ? `<div class="dw-sh" style="margin-top:12px">Also different</div><div class="dw-note">${(cab ? [`Cables: ${cab}`] : []).concat(D.bld.map(x => `${x.lb}: ${[[x.n, "added"], [x.g, "removed"], [x.c, "changed"]].filter(y => y[0]).map(y => y.join(" ")).join(", ")}`)).join("<br>")}</div>` : ""}
    ${D.any ? "" : `<div class="dw-note">Devices, cables, walls and quantities are the same in both.</div>`}<div class="dw-note">The architect's plan behind the drawing is not compared.</div></div>
  <div class="dw-ft"><button class="btn btn-secondary" onclick="dwCmpEnd()">Finish</button>${D.any && _dwfMayEx() ? `<button class="btn btn-secondary" onclick="dwCmpPdf()">PDF</button>` : ""}${C.live && D.n ? `<button class="btn btn-primary" onclick="dwCmpShow()">See it on the plan</button>` : ""}</div>`, {wide:true});
}
window.dwCmpEnd = function(){ const E = _dwE; dwSheetClose(); if(E){ E.cmp = null; dwEdRenderContent(); dwEdModeHint(); } };
window.dwCmpShow = function(){ const E = _dwE, C = E && E.cmp; if(!C) return; dwSheetClose(); dwEdFit(); dwEdApplyView(); const D = C.D, k = (c, n, s) => n ? `<i class="dw-dot" style="background:${c}"></i>${n} ${s} ` : ""; dwEdHint(`Since <b>${_dwEsc(_dwCmpNm(C.ia))}</b>: ${k(DW_CMP_C.add, D.add.length, "added")}${k(DW_CMP_C.del, D.del.length, "removed")}${k(DW_CMP_C.mov, D.mov.length, "moved")}${k(DW_CMP_C.chg, D.chg.length, "changed")}<button type="button" onclick="_dwCmpPaint()">List</button> <button type="button" onclick="dwCmpEnd()">Finish</button>`); };
window.dwCmpPdf = async function(){
  const E = _dwE, C = E && E.cmp; if(!C) return; if(!_dwfMayEx()) return toast("Exporting drawings needs the Export or Edit drawings permission"); dwBusy("Compare revisions", "Writing the PDF\u2026");
  try{ await dwQrReady(); const r = await dwCmpReport(E.d, C, E.bg); if(_dwE !== E) return; dwDownload(r, `${dwFileBase(E.d)} ${_dwCmpNm(C.ia)} to ${C.ib === "now" ? "now" : _dwCmpNm(C.ib)}.pdf`.replace(/[\\/:*?"<>|]+/g, "-"), "application/pdf"); _dwCmpPaint(); saveToast("Comparison exported \u2713"); }
  catch(e){ console.error(e); dwSheetClose(); toast("\u26A0 The PDF could not be made: " + ((e && e.message) || e), 6000); }
};
async function dwCmpReport(d, C, bg){
  const D = C.D, S = dwA4("REVISION COMPARISON", `${_dwCmpNm(C.ia)} to ${C.ib === "now" ? "today" : _dwCmpNm(C.ib)}`, [d.project, d.sheetNo, dwTitleOf(d)].filter(Boolean).join(" \u00B7 ")), q = v => String(dwRound(v, 1)), kd = it => (dwKind(it.k) || {}).lb || "";
  S.line(`Devices: ${D.add.length} added, ${D.del.length} removed, ${D.mov.length} moved, ${D.chg.length} changed. Cables: ${D.cab.add.length} added, ${D.cab.del.length} removed, ${D.cab.chg.length} changed.`, {bold:true}); D.bld.forEach(x => S.line(`${x.lb}: ${x.n} added, ${x.g} removed, ${x.c} changed.`)); S.y -= 3;
  if(D.boq.length){ S.head("Quantities"); S.table([["Item", 76], ["Model", 34], ["Unit", 14], ["Before", 18, "r"], ["Now", 18, "r"], ["Difference", 22, "r"]], D.boq.map(x => [{s:x.r[1], b:1}, x.r[2], x.r[4], q(x.q0), q(x.q1), {s:(x.q1 > x.q0 ? "+" : "-") + q(Math.abs(x.q1 - x.q0)), b:1, c:x.q1 > x.q0 ? DW_CMP_C.add : DW_CMP_C.del}])); }
  const t = (h, c, R) => { if(R.length){ S.head(h); S.table([["Tag", 40], ["Device", 56], ["What", 86]], R.map(x => [{s:x[0].tag || "", b:1, c}, kd(x[0]), x[1] || ""])); } };
  t("Added", DW_CMP_C.add, D.add.map(it => [it])); t("Removed", DW_CMP_C.del, D.del.map(it => [it])); t("Moved", DW_CMP_C.mov, D.mov.map(x => [x.n, [`${dwRound(x.m, 2)} m`].concat(x.w).join(", ")])); t("Changed", DW_CMP_C.chg, D.chg.map(x => [x.n, x.w.join(", ")]));
  const b = C.ib === "now" ? d : Object.assign({}, C.b, {id:d.id, bg:d.bg, bgMode:d.bgMode, revs:d.revs, paper:d.paper, scale:d.scale, status:d.status, sheetNo:d.sheetNo, title:d.title, area:d.area, site:d.site, gnotes:d.gnotes});
  dwComposeSheet(S.P, b, bg, {paper:d.paper || "A1", scale:0, bg:true, cov:false, cab:true, lbl:true, status:false, view:{}, arch:true, sheet:"1 / 1", title:`${dwTitleOf(d)} \u2014 changes since ${_dwCmpNm(C.ia)}`, cmp:{D, a:C.a}});
  return await S.P.end({title:`Comparison ${d.sheetNo || dwTitleOf(d)}`, author:dwMe(), subject:d.project || ""});
}
Object.assign(window, {dwSnapOf, dwSnapPut, dwSnapGet, dwSnapTake, dwRevDiff, dwCmpPrims, dwCmpRender, dwCmpHTML, dwCmpReport, _dwCmpPaint});
