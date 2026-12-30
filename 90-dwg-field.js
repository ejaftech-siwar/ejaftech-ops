// ════════════════════════════════════════════════════════════════════════════
//  v355 · THE DRAWING AT WORK
//  1 · Today's work: what was marked cabled, installed or commissioned today
//      becomes a Daily Log entry, with its photos, ready to be completed.
//  2 · Quotation: the BOQ becomes the lines of a quotation, priced from the
//      parts list.
//  3 · Handover notes: a pin on the plan with a photo, the person responsible,
//      a date and a state, and a PDF report of them.
//  4 · A QR code on every printed sheet: a phone tells whether the paper is
//      still the latest revision (the reading side is in 27-drawings.js).
//  Handover notes are kept beside the progress marks (drawingMarks, id
//  <drawing>_pn_…), which everyone who may see drawings may write: no new
//  rules, and they leave with the drawing.
// ════════════════════════════════════════════════════════════════════════════
function _dwfName(n){ return String(n || "").trim(); }
// A PDF page A4 with the company's head; the notes and the comparison use it
function dwA4(title, ref, sub){
  const P = new DwPdf(), S = {P, W:210, H:297, M:14, y:0, n:0};
  let brand = "EJAF Technology"; try{ brand = reportBrandName() || brand; }catch(e){}
  S.page = () => {
    P.page(S.W, S.H); S.n++; S.y = S.H - S.M;
    try{ P.image({url:EJAF_LOGO_IMG, w:192, h:192}, S.M, S.y - 14, 14, 14); }catch(e){}
    P.text(dwFitText(String(brand).toUpperCase(), 80, 4, true), S.M + 17, S.y - 6, {size:4, bold:true, color:DW_NAVY});
    if(sub) P.text(dwFitText(sub, 95, 2.8, false), S.M + 17, S.y - 11.5, {size:2.8, color:DW_MUTE});
    P.text(title, S.W - S.M, S.y - 6, {size:4.6, bold:true, al:"r", color:DW_NAVY});
    P.text(dwFitText(ref || "", 75, 3, true), S.W - S.M, S.y - 11.5, {size:3, bold:true, al:"r"});
    S.y -= 18; P.style({stroke:DW_NAVY, lw:0.5}); P.path([[S.M, S.y, S.W - S.M, S.y]], false); S.y -= 6;
    P.text(`Page ${S.n}`, S.W - S.M, 8, {size:2.2, al:"r", color:DW_MUTE}); P.text(fmtDate(dwToday()), S.M, 8, {size:2.2, color:DW_MUTE});
  };
  S.need = h => { if(S.y - h < S.M + 2) S.page(); };
  S.head = s => { S.need(16); P.text(s, S.M, S.y, {size:3.4, bold:true, color:DW_NAVY}); S.y -= 6; };
  S.line = (s, o) => { const q = o || {}, z = q.size || 2.8; dwWrap(String(s), S.W - 2 * S.M, z, !!q.bold, q.max || 4).forEach(l => { S.need(5); P.text(l, S.M, S.y, {size:z, bold:!!q.bold, color:q.color || DW_INK}); S.y -= z * 1.6; }); };
  // cols: [[name, width, "r"?]]
  S.table = (cols, rows) => {
    const hd = () => { let x = S.M; P.style({fill:"#EEF2F8"}); P.path([[S.M, S.y - 2, S.W - S.M, S.y - 2, S.W - S.M, S.y + 4.4, S.M, S.y + 4.4]], true); cols.forEach(c => { P.text(c[0], c[2] ? x + c[1] - 1.2 : x + 1.2, S.y, {size:2.4, bold:true, color:DW_NAVY, al:c[2] ? "r" : "l"}); x += c[1]; }); S.y -= 6.4; };
    S.need(20); hd();
    rows.forEach(r => { if(S.y - 6 < S.M + 2){ S.page(); hd(); } let x = S.M; r.forEach((c, k) => { const q = c && typeof c === "object" ? c : {s:c}; P.text(dwFitText(String(q.s == null ? "" : q.s), cols[k][1] - 2.4, 2.6, !!q.b), cols[k][2] ? x + cols[k][1] - 1.2 : x + 1.2, S.y, {size:2.6, bold:!!q.b, color:q.c || DW_INK, al:cols[k][2] ? "r" : "l"}); x += cols[k][1]; });
      P.style({stroke:"#D5DCE4", lw:0.15}); P.path([[S.M, S.y - 2.2, S.W - S.M, S.y - 2.2]], false); S.y -= 5.6; });
    S.y -= 4;
  };
  S.page(); return S;
}
function _dwfPic(url){ return new Promise((ok, no) => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => no(new Error("picture")); im.src = url; }); }
window._dwfBig = function(src){ if(!/^data:image\//.test(src || "")) return; const e = document.createElement("div"); e.className = "lv-big"; e.innerHTML = `<img alt="" src="${src}">`; e.onclick = () => e.remove(); document.body.appendChild(e); };
async function _dwfSmall(url, max, q){
  const im = await _dwfPic(url), k = Math.min(1, max / Math.max(im.width, im.height, 1)), cv = document.createElement("canvas"); cv.width = Math.max(1, Math.round(im.width * k)); cv.height = Math.max(1, Math.round(im.height * k));
  const g = cv.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, cv.width, cv.height); g.drawImage(im, 0, 0, cv.width, cv.height); return {url:cv.toDataURL("image/jpeg", q || 0.65), w:cv.width, h:cv.height};
}
function _dwfMayEx(){ const E = _dwE; return !!(E && E.canEdit) || (typeof hasCap === "function" && hasCap("canExport")); }

// ── 1 · Today's work ────────────────────────────────────────────────────────
// D: the drawings to look at. who: a name, or "" for everybody.
function dwDayWork(D, day, who, marks){
  const by = {commissioned:[], installed:[], cabled:[]}, ph = [], notes = [], M = marks || state.drawingMarks || [], mine = x => !who || _dwfName(x) === _dwfName(who); let snag = {open:[], fixed:[], closed:[]};
  D.forEach(d => {
    const I = new Map((d.items || []).map(it => [it.id, it]));
    M.filter(m => m && m.did === d.id).forEach(m => {
      const P = (m.ph || []).filter(x => x && x.fid && _filmDay(x.at) === day && mine(x.by));
      if(m.pn){
        const h = (m.hist || []).filter(x => x && _filmDay(x.at) === day && mine(x.by)); if(h.length){ const l = h[h.length - 1].ps; if(snag[l]) snag[l].push({d, no:m.no, s:m.s || ""}); }
        P.forEach(x => ph.push({fid:x.fid, parts:x.parts || 1, at:x.at, cap:[dwPnNo(m), m.s, phCap(x)].filter(Boolean).join(" \u00B7 ")})); return;
      }
      const it = I.get(m.iid); if(!it) return; const L = (m.hist || []).filter(x => x && DW_MARK[x.st]).sort((a, b) => a.at < b.at ? -1 : 1), T = L.filter(x => _filmDay(x.at) === day && mine(x.by)), last = T[T.length - 1];
      // a note typed or a mark put back is not work: the status must be higher than before that day
      const before = L.filter(x => _filmDay(x.at) < day).pop(), w0 = before ? DW_MARK[before.st].w : 0;
      if(last && by[last.st] && DW_MARK[last.st].w > w0){ by[last.st].push({d, it}); if(m.note && T.some(x => x.note === m.note)) notes.push(`${it.tag}: ${m.note}`); }
      P.forEach(x => ph.push({fid:x.fid, parts:x.parts || 1, at:x.at, cap:[it.tag, phCap(x)].filter(Boolean).join(" \u00B7 ")}));
    });
  });
  ph.sort((a, b) => a.at < b.at ? 1 : -1);
  const n = by.commissioned.length + by.installed.length + by.cabled.length;
  const tags = L => { const g = new Map(); L.forEach(x => { const K = dwKind(x.it.k), k = (K && K.lb) || x.it.k; if(!g.has(k)) g.set(k, []); g.get(k).push(x.it.tag || k); }); return [...g].map(([k, t]) => { t.sort((a, b) => String(a).localeCompare(String(b), "en", {numeric:true})); return `${t.length} \u00D7 ${k} (${t.length > 12 ? t.slice(0, 12).join(", ") + ` and ${t.length - 12} more` : t.join(", ")})`; }).join("; "); };
  const T = []; if(n || snag.open.length || snag.fixed.length || snag.closed.length){
    T.push(D.map(d => `Drawing ${[d.sheetNo, dwTitleOf(d)].filter(Boolean).join(" \u00B7 ")}${d.rev ? ` (Rev ${d.rev})` : ""}`).slice(0, 3).join("\n"));
    [["cabled", "Cabled"], ["installed", "Installed"], ["commissioned", "Commissioned"]].forEach(([k, lb]) => { if(by[k].length) T.push(`${lb}: ${tags(by[k])}.`); });
    [["closed", "Handover notes closed"], ["fixed", "Handover notes done, waiting for a check"], ["open", "Handover notes opened"]].forEach(([k, lb]) => { if(snag[k].length) T.push(`${lb}: ${snag[k].map(x => dwPnNo(x) + (x.s ? " " + x.s : "")).join("; ")}.`); });
    if(notes.length) T.push("Notes: " + notes.join("; "));
  }
  return {by, n, ph, snag, text:T.join("\n"), any:!!T.length || ph.length > 0};
}
let _dwDay = null;
window.dwDayOpen = function(keep){
  const E = _dwE; if(!E) return; if(isClient() || !getTabs().includes("Daily Log")) return toast("The Daily Log is not part of your access");
  const F = E.d.bld && typeof dwBldFloors === "function" ? dwBldFloors(E.d.bld.id) : [], me = dwMe();
  const X = _dwDay = keep && _dwDay ? _dwDay : {day:dwToday(), all:false, bld:false, pick:null, text:null}, D = X.bld && F.length > 1 ? F.map(f => f.id === E.id ? E.d : f) : [E.d];
  X.W = dwDayWork(D, X.day, X.all ? "" : me); if(!X.pick) X.pick = X.W.ph.slice(0, 3).map(p => p.fid); if(X.text == null) X.text = X.W.text; X.D = D;
  dwSheet(`${dwSheetHead("Today's work to the Daily Log", [E.d.sheetNo, dwTitleOf(E.d)].filter(Boolean).join(" \u00B7 "))}
  <div class="dw-body" id="dwDayBox"><div class="dw-2"><div><label class="dw-lbl">Day</label><input type="date" value="${X.day}" max="${dwToday()}" onchange="dwDaySet('day',this.value)"></div>
    <div><label class="dw-lbl">Marks made by</label><select onchange="dwDaySet('all',this.value==='1')"><option value="0" ${X.all ? "" : "selected"}>Me</option><option value="1" ${X.all ? "selected" : ""}>Everybody</option></select></div></div>
    ${F.length > 1 ? `<div class="dw-tgs"><label class="dw-tg"><input type="checkbox" ${X.bld ? "checked" : ""} onchange="dwDaySet('bld',this.checked)"><span>All floors of ${_dwEsc(E.d.bld.nm || "the building")}</span></label></div>` : ""}
    ${X.W.any ? `<label class="dw-lbl">What was done</label><textarea rows="7" dir="auto" oninput="_dwDaySay(this.value)">${_dwEsc(X.text)}</textarea>
      ${X.W.ph.length ? `<label class="dw-lbl">Photos of the day, up to 3</label><div class="lv-phs">${X.W.ph.slice(0, 24).map(p => `<button type="button" class="lv-ph${X.pick.includes(p.fid) ? " on" : ""}" onclick="dwDayPh(${jsArg(p.fid)},this)"><img alt="" data-fid="${_dwEsc(p.fid)}" data-parts="${p.parts}"><span>${_dwEsc(p.cap)}</span></button>`).join("")}</div>` : ""}`
      : `<div class="dw-note">Nothing was marked on this day${X.all ? "" : " under your name"}. Tap a device and set it to Cabled, Installed or Commissioned; the work of the day then collects here by itself.</div>`}
    <div class="dw-note">The Daily Log opens with the project, the place, this text and the photos already in it. You add the times and save it there.</div></div>
  <div class="dw-ft"><button class="btn btn-secondary" onclick="dwSheetClose()">Close</button>${X.W.any ? `<button class="btn btn-primary" onclick="dwDayGo()">Open in the Daily Log</button>` : ""}</div>`, {wide:true});
  _dwfThumbs();
};
window._dwDaySay = v => { if(_dwDay) _dwDay.text = v; };
window.dwDaySet = function(k, v){ const X = _dwDay; if(!X) return; if(k === "day" && (!/^\d{4}-\d\d-\d\d$/.test(v) || v > dwToday())) return dwDayOpen(true); X[k] = v; X.pick = null; X.text = null; dwDayOpen(true); };
window.dwDayPh = function(fid, el){ const X = _dwDay; if(!X) return; const i = X.pick.indexOf(fid); if(i >= 0) X.pick.splice(i, 1); else { if(X.pick.length >= 3) return toast("The Daily Log takes 3 photos"); X.pick.push(fid); } el.classList.toggle("on", i < 0); };
async function _dwfThumbs(){
  for(const im of [...document.querySelectorAll("#dwSheet img[data-fid]:not([src])")]){ if(!im.isConnected) return; try{ const u = await dwFileGet(im.dataset.fid, Number(im.dataset.parts) || 1); if(typeof u === "string" && /^data:image\//.test(u)) im.src = u; }catch(e){ im.alt = "not on this phone yet"; } }
}
window.dwDayGo = async function(){
  const E = _dwE, X = _dwDay; if(!E || !X || X.busy) return; X.busy = true; let miss = 0; const imgs = [];
  try{
    for(const f of X.pick){
      const p = X.W.ph.find(q => q.fid === f); if(!p) continue;
      try{ const s = await _dwfSmall(await dwFileGet(p.fid, p.parts), 1024, 0.6); imgs.push({data:s.url, sizeKB:Math.round(s.url.length * 0.75 / 1024), addedAt:dwNow(), caption:p.cap}); }catch(e){ miss++; }
    }
    const d = E.d, one = X.D.length === 1, pre = {place:{project:_dwfName(d.project), area:_dwfName(d.area), site:_dwfName(d.site)}, work:{date:X.day, text:String(X.text || "").trim(), images:imgs}}; if(!X.all && _empDirectory().some(e => e.name === dwMe())) pre.employee = dwMe();
    if(!await dwCloseAsk()) return; dwSheetClose(); dwEdDestroy(); _dwDay = null;
    await dailyStartFrom(pre); if(miss) toast(`\u26A0 ${miss} photo${miss === 1 ? " is" : "s are"} not on this phone yet and ${miss === 1 ? "was" : "were"} left out`, 5000);
  } finally { X.busy = false; }
};

// ── 2 · BOQ to quotation ────────────────────────────────────────────────────
const _dwfN = s => String(s || "").toLowerCase().replace(/[^a-z0-9\u0600-\u06ff]+/g, "");
function _dwfUnit(u){ const s = _dwfN(u); return /^(no|nos|pc|pcs|piece|pieces|each|ea|unit|units|set|sets|)$/.test(s) ? "n" : /^(m|mtr|meter|metre|meters|metres|lm)$/.test(s) ? "m" : s; }
const _dwfRowKey = r => [r[1], r[2], r[4]].map(_dwfN).join("|");
function _dwfQMap(){ try{ return JSON.parse(localStorage.getItem("girek.dw.parts") || "{}") || {}; }catch(e){ return {}; } }
// The part a BOQ line is: chosen before, or the same model or name. Nothing is guessed.
function dwPartFor(row, parts, map){
  const L = parts || state.parts || [], k = (map || _dwfQMap())[_dwfRowKey(row)], m = _dwfN(row[2]), n = _dwfN(row[1]);
  if(k === "-") return null; const was = k && L.find(p => p.code === k); if(was) return was;
  if(m.length >= 3){ const q = L.find(p => _dwfN(p.code) === m) || L.find(p => _dwfN(p.name) === m) || (m.length >= 5 ? L.find(p => _dwfN(p.name).includes(m)) : null); if(q) return q; }
  return L.find(p => _dwfN(p.name) === n || _dwfN(p.code) === n) || null;
}
let _dwQ = null;
window.dwQuoteOpen = function(){
  const E = _dwE; if(!E) return; if(!isAdmin()) return toast("Quotations are made by an admin");
  let rows = []; try{ rows = (dwBoqRows(E.d) || []).filter(r => Array.isArray(r) && Number(r[5]) > 0); }catch(e){ console.warn(e); }
  if(!rows.length) return toast("This drawing's BOQ is empty \u2014 place devices first");
  _dwQ = {d:E.d, mk:0, L:rows.map(r => { const p = dwPartFor(r); return {r, on:true, q:Number(r[5]) || 0, code:p ? p.code : ""}; })}; _dwQPaint();
};
function _dwQLine(x, mk){
  const l = {kind:"material", code:"", desc:[x.r[1], x.r[2]].filter(Boolean).join(" \u00B7 "), unit:x.r[4] || "", qty:x.q, unitPrice:0, discountPct:0}, keep = l.desc, u = l.unit;
  if(x.code){ linePartPick(l, x.code, curBase(), curRate()); l.desc = keep; l.unit = u; if(mk) l.unitPrice = +(num(l.unitPrice) * (1 + mk / 100)).toFixed(2); } return l;
}
function _dwQPaint(){
  const X = _dwQ; if(!X) return; const L = (state.parts || []).slice().sort((a, b) => String(a.name || "").localeCompare(String(b.name || ""))), on = X.L.filter(x => x.on), no = on.filter(x => !(num(_dwQLine(x, 0).unitPrice) > 0)).length, sum = on.reduce((a, x) => a + num(_dwQLine(x, X.mk).unitPrice) * x.q, 0), box = document.getElementById("dwQBox"), top = box ? box.scrollTop : 0;
  const lst = document.querySelector("#dwQBox .mr-lines"), lt = lst ? lst.scrollTop : 0;
  dwSheet(`${dwSheetHead("Quotation from the BOQ", [X.d.sheetNo, dwTitleOf(X.d)].filter(Boolean).join(" \u00B7 "))}
  <div class="dw-body" id="dwQBox"><div class="dw-2"><div><label class="dw-lbl">Added to the recorded prices (%)</label><input type="number" min="0" max="500" step="any" inputmode="decimal" value="${X.mk || ""}" placeholder="0" onchange="dwQSet('mk',0,this.value)"></div><div><label class="dw-lbl">Materials so far</label><div class="lv-sum">${curFmt(sum, curBase())}</div></div></div>
    ${no ? `<div class="dw-warn">${no} of ${on.length} lines have no price. Choose their part here, or type the price in the quotation.</div>` : ""}
    <div class="mr-lines">${X.L.map((x, i) => { const p = x.code && partByCode(x.code), l = _dwQLine(x, X.mk), bad = p && p.unit && _dwfUnit(p.unit) !== _dwfUnit(x.r[4]); return `<div class="mr-line lv-q${x.on ? "" : " off"}"><input type="checkbox" ${x.on ? "checked" : ""} onchange="dwQSet('on',${i},this.checked)" aria-label="Take this line">
      <span class="mr-l-t"><b>${_dwEsc(x.r[1])}</b><em>${_dwEsc([x.r[2], x.r[3]].filter(Boolean).join(" \u00B7 "))}</em>
      <select onchange="dwQSet('code',${i},this.value)" aria-label="Part"><option value="">\u2014 no part, price by hand \u2014</option>${L.map(q => `<option value="${_dwEsc(q.code)}" ${q.code === x.code ? "selected" : ""}>${_dwEsc([q.name, q.code].filter(Boolean).join(" \u00B7 "))}</option>`).join("")}</select>
      ${bad ? `<em class="lv-bad">The part is priced per ${_dwEsc(p.unit)}, this line is in ${_dwEsc(x.r[4])}: check the price</em>` : ""}</span>
      <span class="lv-qr"><input type="number" min="0" step="any" inputmode="decimal" value="${x.q}" onchange="dwQSet('q',${i},this.value)" aria-label="Quantity"><em>${_dwEsc(x.r[4] || "")}</em><b>${num(l.unitPrice) > 0 ? curFmt(num(l.unitPrice) * x.q, curBase()) : "no price"}</b></span></div>`; }).join("")}</div>
    <div class="dw-note">The part you choose for a line is remembered on this device. The prices are those of the parts list; labour, transport and discounts are added in the quotation, and nothing is saved before you press Save there.</div></div>
  <div class="dw-ft"><button class="btn btn-secondary" onclick="dwSheetClose()">Close</button><button class="btn btn-primary" onclick="dwQuoteGo()">Open the quotation (${on.length})</button></div>`, {wide:true});
  const b2 = document.getElementById("dwQBox"), l2 = b2 && b2.querySelector(".mr-lines"); if(b2) b2.scrollTop = top; if(l2) l2.scrollTop = lt;
}
window.dwQSet = function(k, i, v){
  const X = _dwQ; if(!X) return; const n = s => { const q = parseFloat(_digitsAscii(String(s)).replace(",", ".")); return q > 0 ? q : 0; };
  if(k === "mk") X.mk = Math.min(500, n(v)); else if(k === "on") X.L[i].on = !!v; else if(k === "q") X.L[i].q = n(v);
  else { X.L[i].code = v; try{ const M = _dwfQMap(); M[_dwfRowKey(X.L[i].r)] = v || "-"; localStorage.setItem("girek.dw.parts", JSON.stringify(M)); }catch(e){} }
  _dwQPaint();
};
function dwQuoteMake(X){
  const d = X.d, q = quoteBlank(), project = _dwfName(d.project), known = (state.projects || []).some(p => _dwfName(p.name) === project), client = (typeof projectClientName === "function" && projectClientName(project)) || _dwfName(d.client);
  q.project = known ? project : ""; q.client = client; q.clientOther = !!client && !(state.clients || []).some(c => _dwfName(c.name) === client); if(!q.date) q.date = dwToday();
  q.title = `Supply and installation \u2014 ${dwTitleOf(d)}`; q.lines = X.L.filter(x => x.on && x.q > 0).map(x => { const l = _dwQLine(x, X.mk); if(q.currency !== curBase()){ const c = curConvert(num(l.unitPrice), curBase(), q.currency, q.rate); if(c != null) l.unitPrice = +c.toFixed(2); } return l; });
  q.notes = `Quantities as drawing ${[d.sheetNo, dwTitleOf(d)].filter(Boolean).join(" \u00B7 ")}, Rev ${d.rev || "0"}.`; q._newId = "quo" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); return q;
}
window.dwQuoteGo = async function(){
  const X = _dwQ; if(!X) return; const q = dwQuoteMake(X), no = q.lines.filter(l => !(num(l.unitPrice) > 0)).length; if(!q.lines.length) return toast("Tick at least one line with a quantity");
  if(!await dwCloseAsk()) return; dwSheetClose(); dwEdDestroy(); _dwQ = null;
  window._quo = q; window._quoId = null; window._quoView = "edit"; window._finView = "quotes"; switchTab("Finance");
  toast(no ? `Quotation drafted. ${no} line${no === 1 ? " has" : "s have"} no price yet` : "Quotation drafted from the BOQ. Check it, then save");
};

// ── 3 · Handover notes ──────────────────────────────────────────────────────
const DW_PN = {open:{lb:"Open", c:"#D32F2F"}, fixed:{lb:"Done, to be checked", c:"#1565C0"}, closed:{lb:"Closed", c:"#2E7D32"}};
function dwPnOf(did){ return (state.drawingMarks || []).filter(m => m && m.pn && m.did === did && DW_PN[m.ps]).sort((a, b) => (a.no || 0) - (b.no || 0) || (a.at0 < b.at0 ? -1 : 1)); }
function dwPnNo(m){ return "N-" + String(m.no || 0).padStart(2, "0"); }
function dwPnLate(m){ return m.ps === "open" && !!m.due && m.due < dwToday(); }
function _dwPnShown(E){ return E.view.pn === false ? [] : dwPnOf(E.id).filter(m => E.view.pnAll || m.ps !== "closed" || E.pnSel === m.iid); }
// A pin stands on its place; its head is above, so the device under it can still be tapped
function dwPnPrims(L, R, sel){
  const out = []; L.forEach(m => {
    const x = Number(m.x) || 0, y = Number(m.y) || 0, c = DW_PN[m.ps].c, hy = y + R * 2.1, pts = [x, y]; for(let i = 0; i <= 20; i++){ const a = (-40 + 260 * i / 20) * Math.PI / 180; pts.push(x + R * Math.cos(a), hy + R * Math.sin(a)); }
    if(sel === m.iid) out.push(_dwLvDisc(x, hy, R * 1.45, c, 0.22));
    out.push({t:"p", pts, z:true, fi:c, st:"#FFFFFF", lw:0.45}, {t:"c", x, y:hy, r:R * 0.72, fi:"#FFFFFF"}, {t:"x", s:String(m.no || ""), x, y:hy, h:R * ((m.no || 0) > 99 ? 0.62 : 0.85), al:"c", va:"m", co:c, b:true});
    if(dwPnLate(m)) out.push({t:"c", x:x + R * 0.85, y:hy + R * 0.85, r:R * 0.34, fi:"#FFB300", st:"#FFFFFF", lw:0.3});
  }); return out;
}
function dwPnRender(E, svg){ const L = _dwPnShown(E); if(L.length && E.els.notes) E.els.notes.insertAdjacentHTML("beforeend", `<g data-lv="pn">${svg(dwPnPrims(L, _dwRb() * 1.05, E.pnSel))}</g>`); }
// Called with every tap on the plan (28). True when the tap was for a note.
function dwPnTap(g){
  const E = _dwE; if(!E || E.mode !== "select") return false; const w = g.w;
  if(E.pnAdd){ E.pnAdd = false; dwEdModeHint(); dwPnForm(null, w); return true; }
  const R = _dwRb() * 1.05, tol = Math.max(R * 1.1, 13 / E.s); let best = null, bd = tol;
  _dwPnShown(E).forEach(m => { const q = Math.hypot(w[0] - m.x, w[1] - (Number(m.y) + R * 2.1)); if(q < bd){ bd = q; best = m; } });
  if(!best) return false; dwPnForm(best.iid); return true;
}
window.dwPnStart = function(){ const E = _dwE; if(!E) return; dwSheetClose(); dwSetMode("select"); E.sel = null; E.pnAdd = true; if(E.view.pn === false){ E.view.pn = true; dwEdKeepView(); } dwEdRenderSel(); dwEdPanel(); dwEdHint(`<b>Handover note</b>: tap the place on the plan <button type="button" onclick="_dwE.pnAdd=false;dwEdModeHint()">Cancel</button>`); };
function _dwPnPeople(){ const s = new Set(); try{ (typeof _empDirectory === "function" ? _empDirectory() : []).forEach(e => e.name && s.add(e.name)); }catch(e){} (state.drawingMarks || []).forEach(m => { if(m && m.pn && m.to) s.add(m.to); }); return [...s].sort((a, b) => a.localeCompare(b)); }
let _dwPnF = null;
window.dwPnForm = function(iid, w){
  const E = _dwE; if(!E) return; const typed = iid && _dwPnF && _dwPnF.iid === iid && document.getElementById("pnS") ? _dwPnRead() : null;      // a photo added meanwhile keeps what was typed
  let m = iid ? dwPnOf(E.id).find(x => x.iid === iid) : null; if(iid && !m) return toast("That note was deleted"); if(typed) m = {...m, ...typed};
  const F = _dwPnF = {did:E.id, iid:iid || "", w, file:null}, ph = (m && m.ph) || [], late = m && dwPnLate(m), it = !m && w ? _dwSnapItem(w) : null, tag = it && E.d.items.find(x => x.id === it.id); if(!m) F.dev = tag ? tag.id : ""; E.pnSel = iid || ""; dwEdRenderContent();
  const room = (() => { const q = m ? [m.x, m.y] : w; try{ return dwRoomLabel(dwRoomOfPt(E.d, q[0], q[1])); }catch(e){ return ""; } })(), dv = m && m.dev && E.d.items.find(x => x.id === m.dev), chk = E.canEdit || (m && m.by0 === dwMe());
  dwSheet(`${dwSheetHead(m ? `Handover note ${dwPnNo(m)}` : "New handover note", [room, dv ? dv.tag : tag ? tag.tag : ""].filter(Boolean).join(" \u00B7 "))}
  <div class="dw-body">
    ${m ? `<div class="dw-stc">${Object.keys(DW_PN).map(k => `<button type="button" class="${k === m.ps ? "on" : ""}" style="--c:${DW_PN[k].c}" ${k === "closed" && !chk ? "disabled" : ""} onclick="dwPnState('${k}')">${DW_PN[k].lb}</button>`).join("")}</div>${late ? `<div class="dw-warn">Late since ${fmtDate(m.due)}</div>` : ""}${chk ? "" : `<div class="dw-note">When it is done, set it to Done. The person who opened it, or someone who edits drawings, closes it after a check.</div>`}` : ""}
    <label class="dw-lbl">What has to be done</label><input id="pnS" dir="auto" maxlength="140" value="${_dwEsc(m ? m.s : "")}" placeholder="e.g. Close the opening around the tray">
    <label class="dw-lbl">Details</label><textarea id="pnT" rows="2" dir="auto" maxlength="1000">${_dwEsc(m ? m.t || "" : "")}</textarea>
    <div class="dw-2"><div><label class="dw-lbl">Responsible</label><input id="pnTo" dir="auto" list="pnPpl" maxlength="80" value="${_dwEsc(m ? m.to || "" : "")}" placeholder="A person or a company"><datalist id="pnPpl">${_dwPnPeople().map(n => `<option value="${_dwEsc(n)}">`).join("")}</datalist></div><div><label class="dw-lbl">Due</label><input id="pnD" type="date" value="${_dwEsc(m ? m.due || "" : "")}"></div></div>
    ${m ? `<label class="dw-lbl">Photos</label><div class="lv-phs">${ph.map((p, i) => `<div class="lv-ph"><img alt="" data-fid="${_dwEsc(p.fid)}" data-parts="${p.parts || 1}" onclick="_dwfBig(this.src)"><span>${p.s === "open" || !p.s ? "Before" : "After"} \u00B7 ${_dwEsc(p.by || "")}</span>${dwMayDelPhoto(p) ? `<button type="button" class="dw-only" onclick="dwPnPhDel(${i})">Remove</button>` : ""}</div>`).join("")}${ph.length < 4 ? `<label class="dw-addph"><input type="file" accept="image/*" onchange="dwPnPh(this)">\u{1F4F7}<span>Photo</span></label>` : ""}</div>
      <div class="dw-note">${(m.hist || []).slice(-6).map(h => `${DW_PN[h.ps] ? DW_PN[h.ps].lb : ""} \u00B7 ${_dwEsc(h.by || "")} \u00B7 ${new Date(h.at).toLocaleString("en-GB", {day:"2-digit", month:"short", hour:"2-digit", minute:"2-digit"})}`).join("<br>")}</div>`
      : `<label class="dw-lbl">Photo</label><label class="btn btn-sm btn-secondary lv-file">\u{1F4F7} <span id="pnFn">Take or choose a photo</span><input type="file" accept="image/*" onchange="dwPnFile(this)"></label>`}
  </div><div class="dw-ft">${m && E.canEdit ? `<button class="btn btn-danger" onclick="dwPnDel()">Delete</button>` : ""}<button class="btn btn-secondary" onclick="dwPnShut()">Close</button><button class="btn btn-primary" onclick="dwPnSave()">${m ? "Save" : "Add the note"}</button></div>`, {wide:true, sticky:true});
  _dwfThumbs();
};
window.dwPnShut = function(){ const E = _dwE; dwSheetClose(); if(E){ E.pnSel = ""; dwEdRenderContent(); } };
window.dwPnFile = function(inp){ const F = _dwPnF; if(!F) return; F.file = (inp.files && inp.files[0]) || null; const s = document.getElementById("pnFn"); if(s && F.file) s.textContent = F.file.name || "Photo chosen"; };
async function _dwPnPut(rec){
  const L = state.drawingMarks = state.drawingMarks || [], was = L.find(x => x.id === rec.id) || null; dwStatePut("drawingMarks", rec);
  if(await fbSave("drawingMarks", rec)) return true; const i = (state.drawingMarks || []).indexOf(rec); if(i >= 0){ if(was) state.drawingMarks[i] = was; else state.drawingMarks.splice(i, 1); } return false;
}
function _dwPnTell(m, d, what){
  if(!m.to || _dwfName(m.to) === dwMe() || typeof pushNotification !== "function") return; let u = null; try{ u = _empDirectory().find(e => _dwfName(e.name) === _dwfName(m.to)); }catch(e){}
  if(u && u.uid) try{ pushNotification(u.uid, "dwg_note", `\u{1F4CC} ${what} ${dwPnNo(m)}`, `${m.s} \u00B7 ${[d.sheetNo, dwTitleOf(d)].filter(Boolean).join(" \u00B7 ")}${m.due ? ` \u00B7 due ${fmtDate(m.due)}` : ""}`, m.did + "|" + m.iid); }catch(e){}
}
function _dwPnRead(){ const v = id => { const e = document.getElementById(id); return e ? String(e.value || "").trim() : ""; }; return {s:v("pnS"), t:v("pnT"), to:v("pnTo"), due:v("pnD")}; }
window.dwPnSave = async function(){
  const E = _dwE, F = _dwPnF; if(!E || !F || F.busy) return false; const V = _dwPnRead(); if(!V.s) return toast("Say what has to be done"), false; F.busy = true;
  try{
    const cur = F.iid ? dwPnOf(E.id).find(x => x.iid === F.iid) : null, now = dwNow(), me = dwMe();
    if(F.iid && !cur) return toast("That note was deleted"), false;
    const iid = F.iid || "pn_" + dwId("n"), rec = cur ? {...dwClone(cur), ...V, by:me, at:now} : {id:E.id + "_" + iid, did:E.id, iid, pn:1, no:Math.max(0, ...dwPnOf(E.id).map(x => Number(x.no) || 0)) + 1, x:dwRound(F.w[0], 4), y:dwRound(F.w[1], 4), dev:F.dev || "", ...V, ps:"open", ph:[], by0:me, at0:now, by:me, at:now, hist:[{ps:"open", by:me, at:now}]};
    if(!await _dwPnPut(rec)) return false;
    if(!cur || cur.to !== rec.to) _dwPnTell(rec, E.d, "Handover note");
    if(!cur && F.file){ toast("Saving the photo\u2026"); await _dwPnAddPh(rec.did, iid, F.file); }
    saveToast(cur ? "Note saved \u2713" : `${dwPnNo(rec)} added \u2713`); if(_dwE === E){ if(!cur) E.pnSel = ""; dwPnShut(); } return true;
  } finally { F.busy = false; }
};
window.dwPnState = async function(ps){
  const E = _dwE, F = _dwPnF, cur = E && F && dwPnOf(E.id).find(x => x.iid === F.iid); if(!cur || cur.ps === ps || F.busy) return; if(ps === "closed" && !(E.canEdit || cur.by0 === dwMe())) return toast("The person who opened it closes it after a check");
  F.busy = true; const V = _dwPnRead(), me = dwMe(), now = dwNow(), rec = {...dwClone(cur), ...V, s:V.s || cur.s, ps, by:me, at:now, hist:(cur.hist || []).concat([{ps, by:me, at:now}]).slice(-20)};
  try{ if(await _dwPnPut(rec)){ saveToast(`${dwPnNo(rec)}: ${DW_PN[ps].lb} \u2713`); if(ps === "open") _dwPnTell(rec, E.d, "Opened again:"); if(_dwE === E) dwPnForm(rec.iid); } } finally { F.busy = false; }
};
async function _dwPnAddPh(did, iid, file){
  if(!await dwAddMarkPhoto(did, iid, file)) return false; const m = dwMarkOf(did, iid), p = m && m.ph && m.ph[m.ph.length - 1]; if(!p || p.s) return true;
  const rec = dwClone(m); rec.id = did + "_" + iid; rec.ph[rec.ph.length - 1].s = m.ps; return _dwPnPut(rec);
}
window.dwPnPh = async function(inp){ const F = _dwPnF, f = inp.files && inp.files[0]; inp.value = ""; if(!F || !f) return; toast("Saving the photo\u2026"); if(await _dwPnAddPh(F.did, F.iid, f)){ saveToast("Photo saved \u2713"); if(_dwPnF === F && _dwE && document.getElementById("pnS")) dwPnForm(F.iid); } };
window.dwPnPhDel = async function(i){ const F = _dwPnF; if(!F || !await uiConfirm("Remove this photo?", {okText:"Remove"})) return; if(await dwDelMarkPhoto(F.did, F.iid, i) && _dwE) dwPnForm(F.iid); };
window.dwPnDel = async function(){
  const E = _dwE, F = _dwPnF, m = E && F && dwPnOf(E.id).find(x => x.iid === F.iid); if(!m || !E.canEdit) return;
  if(!await uiConfirm(`Delete ${dwPnNo(m)} and its photos?\n\nThis cannot be undone. A note that was dealt with is better set to Closed: it then stays in the report.`, {okText:"Delete"})) return;
  const fb = window.__fb; try{ await _ackWrite(fb.deleteDoc(fb.doc(fb.db, "drawingMarks", m.id))); }catch(e){ return toast("\u26A0 Not deleted: " + ((e && e.message) || e)); }
  state.drawingMarks = (state.drawingMarks || []).filter(x => x.id !== m.id); for(const p of m.ph || []) try{ await dwFileDel(p.fid, p.parts); }catch(e){} dwPnShut(); toast("Note deleted");
};
window._dwPnFl = "open";
window.dwPnList = function(){
  const E = _dwE; if(!E) return; const A = dwPnOf(E.id), f = window._dwPnFl, n = k => A.filter(m => k === "all" ? true : k === "late" ? dwPnLate(m) : m.ps === k).length, L = A.filter(m => f === "all" ? true : f === "late" ? dwPnLate(m) : m.ps === f);
  dwSheet(`${dwSheetHead("Handover notes", A.length ? `${n("open")} open \u00B7 ${n("fixed")} to be checked \u00B7 ${n("closed")} closed` : "Pins on the plan for what is left to do")}
  <div class="dw-body" id="dwPnBox"><div class="dw-fmts lv-fl">${[["open", "Open"], ["late", "Late"], ["fixed", "To check"], ["closed", "Closed"], ["all", "All"]].map(([k, lb]) => `<button type="button" class="${f === k ? "on" : ""}" onclick="window._dwPnFl='${k}';dwPnList()">${lb} ${n(k)}</button>`).join("")}</div>
    <div class="dw-list">${L.map(m => `<button type="button" class="dw-li" onclick="dwPnGo(${jsArg(m.iid)})"><b><i class="dw-dot" style="background:${DW_PN[m.ps].c}"></i>${dwPnNo(m)} \u00B7 ${_dwEsc(m.s)}</b><span>${_dwEsc([m.to, m.due ? (dwPnLate(m) ? "late since " : "due ") + fmtDate(m.due) : "", (m.ph || []).length ? `${m.ph.length} photo${m.ph.length === 1 ? "" : "s"}` : ""].filter(Boolean).join(" \u00B7 "))}</span></button>`).join("") || `<div class="dw-note">${A.length ? "Nothing here." : "Add a note, tap the place, take a photo, name who does it and by when. Everybody who sees this drawing sees the pin."}</div>`}</div>
    ${n("closed") ? `<div class="dw-tgs"><label class="dw-tg"><input type="checkbox" ${E.view.pnAll ? "checked" : ""} onchange="_dwE.view.pnAll=this.checked;dwEdKeepView();dwEdRenderContent()"><span>Closed ones on the plan too</span></label></div>` : ""}</div>
  <div class="dw-ft">${A.length && _dwfMayEx() ? `<button class="btn btn-secondary" onclick="dwPnPdf()">PDF report</button>` : ""}<button class="btn btn-primary" onclick="dwPnStart()">+ Add a note</button></div>`, {wide:true});
};
window.dwPnGo = function(iid){
  const E = _dwE, m = E && dwPnOf(E.id).find(x => x.iid === iid); if(!m) return toast("That note was deleted"); if(E.view.pn === false){ E.view.pn = true; dwEdKeepView(); }
  dwSheetClose(); const [W, H] = dwEdSize(), o = dwOrigin(E.d); E.s = Math.max(E.s, Math.min(W, H) / (dwSymR(E.d) * 24)); E.boost = dwEdBoost(); E.tx = W / 2 - E.s * (m.x - o[0]); E.ty = H * 0.3 + E.s * (m.y - o[1]); dwEdApplyView(); dwPnForm(iid);
};
window.dwPnPdf = async function(){
  const E = _dwE; if(!E) return; if(!_dwfMayEx()) return toast("Exporting drawings needs the Export or Edit drawings permission"); const d = E.d, f = window._dwPnFl, L = dwPnOf(E.id).filter(m => f === "all" ? true : f === "late" ? dwPnLate(m) : m.ps === f); if(!L.length) return toast("There is no note in this list");
  dwBusy("Handover notes", "Collecting the photos\u2026"); let miss = 0;
  try{
    const IM = new Map(); for(const m of L) for(const p of (m.ph || []).slice(0, 4)) try{ IM.set(p.fid, await _dwfSmall(await dwFileGet(p.fid, p.parts), 700, 0.62)); }catch(e){ miss++; }
    if(typeof dwQrReady === "function") await dwQrReady(); const r = await dwPnReport(d, L, IM, E.bg); if(_dwE !== E) return;
    dwDownload(r, dwFileBase(d) + " handover notes.pdf", "application/pdf"); dwPnList(); saveToast(`Handover notes \u2713 \u2014 ${L.length}`); if(miss) toast(`\u26A0 ${miss} photo${miss === 1 ? " is" : "s are"} not on this device yet and ${miss === 1 ? "is" : "are"} missing from the report`, 6000);
  }catch(e){ console.error(e); dwSheetClose(); toast("\u26A0 The report could not be made: " + ((e && e.message) || e), 6000); }
};
async function dwPnReport(d, L, IM, bg){
  const S = dwA4("HANDOVER NOTES", [d.sheetNo, "Rev " + (d.rev || "0")].filter(Boolean).join(" \u00B7 "), [d.project, dwTitleOf(d)].filter(Boolean).join(" \u00B7 ")), P = S.P, W = S.W - 2 * S.M, n = k => L.filter(m => m.ps === k).length;
  S.line(`${L.length} note${L.length === 1 ? "" : "s"}: ${n("open")} open${L.some(dwPnLate) ? ` (${L.filter(dwPnLate).length} late)` : ""}, ${n("fixed")} to be checked, ${n("closed")} closed.${[d.area, d.site, d.lvl ? "Level " + d.lvl : ""].filter(Boolean).length ? "  Place: " + [d.area, d.site, d.lvl ? "Level " + d.lvl : ""].filter(Boolean).join(" \u00B7 ") + "." : ""}`, {bold:true}); S.y -= 2;
  L.forEach(m => {
    const im = (m.ph || []).map(p => ({p, q:IM.get(p.fid)})).filter(x => x.q), tx = dwWrap(m.t || "", W - 14, 2.6, false, 6).filter(Boolean), ph = im.length ? 38 : 0, h = 13 + tx.length * 4.2 + ph; S.need(h + 4); const y = S.y, c = DW_PN[m.ps].c; let room = ""; try{ room = dwRoomLabel(dwRoomOfPt(d, m.x, m.y)); }catch(e){} const dv = m.dev && (d.items || []).find(x => x.id === m.dev);
    P.style({fill:c}); P.circle(S.M + 4.5, y - 1, 4.2); P.text(String(m.no || ""), S.M + 4.5, y - 1, {size:3.4, bold:true, color:"#FFFFFF", al:"c", va:"m"});
    P.text(dwFitText(m.s, W - 52, 3.2, true), S.M + 11, y, {size:3.2, bold:true}); P.text(DW_PN[m.ps].lb + (dwPnLate(m) ? ", LATE" : ""), S.W - S.M, y, {size:2.8, bold:true, al:"r", color:c});
    P.text(dwFitText([room, dv && dv.tag, m.to ? "Responsible: " + m.to : "", m.due ? "Due " + fmtDate(m.due) : "", `Opened ${fmtDate(_filmDay(m.at0))} by ${m.by0 || ""}`, m.ps === "closed" ? `Closed ${fmtDate(_filmDay(m.at))} by ${((m.hist || []).slice(-1)[0] || {}).by || ""}` : ""].filter(Boolean).join("  \u00B7  "), W - 11, 2.4, false), S.M + 11, y - 5, {size:2.4, color:DW_MUTE});
    let yy = y - 10; tx.forEach(l => { P.text(l, S.M + 11, yy, {size:2.6}); yy -= 4.2; });
    if(im.length){ let x = S.M + 11; im.forEach(q => { const k = Math.min(41 / q.q.w, 31 / q.q.h), w = q.q.w * k, hh = q.q.h * k; P.image({url:q.q.url, w:q.q.w, h:q.q.h}, x, yy - hh + 2, w, hh); P.text(q.p.s && q.p.s !== "open" ? "After" : "Before", x, yy - hh - 1.2, {size:2.1, color:DW_MUTE}); x += w + 3; }); yy -= 36; }
    S.y = y - h; P.style({stroke:"#D5DCE4", lw:0.2}); P.path([[S.M, S.y + 1.5, S.W - S.M, S.y + 1.5]], false); S.y -= 4;
  });
  S.need(34); S.y -= 6; [["Contractor", S.M], ["Consultant", S.M + 62], ["Client", S.M + 124]].forEach(q => { P.text(q[0], q[1], S.y, {size:2.6, bold:true, color:DW_NAVY}); P.style({stroke:DW_INK, lw:0.3}); P.path([[q[1], S.y - 14, q[1] + 54, S.y - 14]], false); P.text("Name, signature and date", q[1], S.y - 18, {size:2.2, color:DW_MUTE}); });
  dwComposeSheet(P, d, bg, {paper:d.paper || "A1", scale:0, bg:true, cov:false, cab:false, lbl:true, status:false, view:{}, arch:true, sheet:"1 / 1", title:dwTitleOf(d) + " \u2014 Handover notes", pins:L});
  return await P.end({title:`Handover notes ${d.sheetNo || dwTitleOf(d)}`, author:dwMe(), subject:d.project || ""});
}

// ── 4 · The QR code of a sheet ──────────────────────────────────────────────
let _dwQrM = {k:"", v:null};
async function dwQrReady(){ if(typeof QRCode !== "undefined") return true; try{ await Promise.race([loadLib("QRCode"), new Promise((_, no) => setTimeout(() => no(new Error("slow")), 6000))]); }catch(e){} return typeof QRCode !== "undefined"; }
// The squares of the code, or null: a sheet of no saved drawing, or the code's library not on this device yet
function dwQrMat(d, rk){      // v375: rk, the rack a sheet is about
  if(!d || !d.id || typeof QRCode === "undefined" || typeof dwQrLink !== "function" || !(state.drawings || []).some(x => x.id === d.id)) return null;
  const t = dwQrLink(d, rk), k = d.id + "|" + (d.rev || "0") + "|" + (rk || ""); if(_dwQrM.k === k && Date.now() - _dwQrM.at < 60000) return _dwQrM.v;
  try{ const q = new QRCode(document.createElement("div"), {width:16, height:16, correctLevel:QRCode.CorrectLevel.L}); q._oDrawing = {draw(){}}; q.makeCode(t); const m = q._oQRCode, n = m.getModuleCount(), R = []; for(let r = 0; r < n; r++) for(let c = 0; c < n; c++){ if(!m.isDark(r, c)) continue; let e = c; while(e + 1 < n && m.isDark(r, e + 1)) e++; R.push([r, c, e + 1]); c = e; } _dwQrM = {k, at:Date.now(), v:{n, R, t}}; return _dwQrM.v; }catch(e){ console.warn("qr", e); return null; }
}
function dwQrPaint(P, Q, x, y, s){      // (x, y) is its lower left corner, s its side in mm
  const k = s / Q.n; P.style({stroke:null, fill:"#FFFFFF", lw:0}); P.path([[x - k, y - k, x + s + k, y - k, x + s + k, y + s + k, x - k, y + s + k]], true);
  P.style({stroke:null, fill:"#000000", lw:0}); P.path(Q.R.map(q => { const a = x + q[1] * k, b = x + q[2] * k, t = y + s - q[0] * k; return [a, t - k, b, t - k, b, t, a, t]; }), true);
}
if(typeof dwBuildExport === "function"){ const _dwQrBE = dwBuildExport; dwBuildExport = async function(d, bg, X){ if(X && X.f !== "dxf" && X.f !== "xlsx") await dwQrReady(); return _dwQrBE(d, bg, X); }; }
if(typeof dwBldExport === "function"){ const _dwQrBB = dwBldExport; dwBldExport = async function(F, X, say){ if(X && X.f !== "dxf") await dwQrReady(); return _dwQrBB(F, X, say); }; }

// ── The ⋯ menu ──────────────────────────────────────────────────────────────
if(typeof dwRkMenuItems === "function"){
  const _dw355MI = dwRkMenuItems;
  const _dw355MD = dwRkMenuDo;
  dwRkMenuItems = function(d, ed){
    const out = _dw355MI(d, ed), L = d.items || [], n = dwPnOf(d.id).filter(p => p.ps !== "closed").length, cl = typeof isClient === "function" && isClient();
    out.unshift({v:"v355_pn", label:`\u{1F4CC} Handover notes${n ? ` (${n})` : ""}`});
    if(L.length && !cl && getTabs().includes("Daily Log")) out.unshift({v:"v355_day", label:"\u{1F4DD} Today's work to the Daily Log"});
    if(L.some(it => (dwKind(it.k) || {}).cam)) out.push({v:"v355_bl", label:"\u25D0 Camera blind spots"});
    if(L.length) out.push({v:"v355_flt", label:"\u{1F534} Faults and maintenance on the plan"});
    if(L.length && typeof isAdmin === "function" && isAdmin()) out.push({v:"v355_quo", label:"\u{1F4B2} Quotation from the BOQ"});
    if(typeof dwWalkOpen === "function" && (d.walls || []).some(w => w.ty !== "sep")) out.push({v:"v355_walk", label:"\u{1F6B6} Walk inside, and film it"});
    return out;
  };
  dwRkMenuDo = function(v){ const f = {v355_pn:"dwPnList", v355_day:"dwDayOpen", v355_bl:"dwBlOpen", v355_flt:"dwFltOpen", v355_quo:"dwQuoteOpen", v355_walk:"dwWalkOpen"}[v]; if(!f) return _dw355MD(v); window[f](); return true; };
}
Object.assign(window, {dwA4, dwDayWork, dwPartFor, dwQuoteMake, dwPnOf, dwPnNo, dwPnPrims, dwPnTap, dwPnRender, dwPnReport, dwQrMat, dwQrPaint, dwQrReady, DW_PN});
