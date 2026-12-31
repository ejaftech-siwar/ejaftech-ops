// ════════════════════════════════════════════════════════════════════════════
//  GIRÊK · DRAWINGS — power sources and the two feeds of every rack (v380)
//
//  A data centre is fed from two or more sources, and a rack from two of them.
//  Until v379 a rack had a "Feed A" and a "Feed B" board, but nothing said
//  whether both came from the same place in the end. Now:
//   · the sources have names and colours of one's own (Source A, Source B, City,
//     Generator …), kept with the drawing; a main board says which one it is on,
//     and everything it feeds follows it;
//   · one window lists every rack of every room with its two feeds, and sets
//     them one by one, for the ticked ones or for a whole room at once;
//   · it says which racks are on two sources, on one only, on the same source
//     twice, or on none, and what each source carries alone;
//   · the plan and the 3D view show the two feeds of a rack in their colours,
//     and there is a sheet for paper and one for Excel;
//   · "What if it fails" can switch off a whole source.
//  A drawing that names no source shows and checks what it did before.
//
//  Data: d.psrc [{id, nm, c}]; p.src on a board that nothing else feeds.
// ════════════════════════════════════════════════════════════════════════════

function dwPsList(d){ return Array.isArray(d && d.psrc) ? d.psrc.filter(q => q && q.id) : []; }
// The board at the top of the way to this one
function _psTop(by, id){ let q = by(id), n = 0; while(q && n++ < 40){ const f = (q.p || {}).fed, u = f && by(f); if(!u || u === q) break; q = u; } return q || null; }
function _psUps(by, id){ let q = by(id), n = 0; while(q && n++ < 40){ if(q.k === "dc_ups" || q.k === "net_ups") return q; const f = (q.p || {}).fed; q = f && by(f); } return null; }
let _psMem = {d:null, t:0, m:null};
function _psBy(d){ if(_psMem.d !== d || Date.now() - _psMem.t > 60 || _psMem.n !== (d.items || []).length){ const m = new Map(); (d.items || []).forEach(it => { if(dwMepIsPanel(it)) m.set(it.id, it); }); _psMem = {d, t:Date.now(), n:(d.items || []).length, m}; } const m = _psMem.m; return id => m.get(id); }
// The source a board is on: one of those named in the drawing, or null
function dwPsOf(d, id){ if(!id) return null; const L = dwPsList(d); if(!L.length) return null; const t = _psTop(_psBy(d), id); return t && L.find(q => q.id === (t.p || {}).src) || null; }
// Every rack with its feeds: {it, tag, room, kw, a, b: {it (board), src, ups, cct}, st}. st: two sources, one feed, the same source twice, the same UPS, none; "?" where a source is not named
const DW_FD_ST = {two:["Two sources", "ok"], one:["One feed only", "mid"], same:["The same source twice", "bad"], ups:["Both feeds through one UPS", "bad"], open:["Its source is not named", "mid"], none:["Not fed", "bad"]};
function dwFeedRows(d){
  const by = _psBy(d), L = dwPsList(d), u = dwUpm(d), end = (id, cct) => { const it = id && by(id); if(!it) return null; const t = _psTop(by, id); return {it, src:t && L.find(q => q.id === (t.p || {}).src) || null, top:t, ups:_psUps(by, id), cct:cct || ""}; };
  return (d.items || []).filter(it => (dwKind(it.k) || {}).rack).map(it => { const p = it.p || {}, a = end(p.db, p.cct), b = end(p.db2, p.cct2), R = u && typeof dwRoomOfPt === "function" ? dwRoomOfPt(d, Number(it.x) || 0, Number(it.y) || 0) : null, q = a || b;
    const st = !q ? "none" : !(a && b) || a.it === b.it ? "one" : a.top === b.top || a.src && a.src === b.src ? a.ups && a.ups === b.ups ? "ups" : "same" : a.src && b.src ? "two" : L.length ? "open" : "two"; return {it, tag:it.tag || "", room:R, kw:dwMepLoadW(it) / 1000, a, b, st}; })
    .sort((x, y) => String(x.room && x.room.nm || "~").localeCompare(String(y.room && y.room.nm || "~"), "en", {numeric:true}) || x.tag.localeCompare(y.tag, "en", {numeric:true}));
}
// What each source carries: {q, n racks on it, kw with every source on, alone: when it is the only one left, tops: its main boards}
function dwPsLoads(d, rows){ const R = rows || dwFeedRows(d); return dwPsList(d).map(q => { let n = 0, kw = 0, alone = 0; R.forEach(r => { const on = [r.a, r.b].filter(f => f && f.src === q); if(!on.length) return; n++; alone += r.kw; kw += r.a && r.b && r.a.it !== r.b.it ? r.kw * on.length / 2 : r.kw; }); return {q, n, kw, alone, tops:(d.items || []).filter(it => dwMepIsPanel(it) && !(it.p || {}).fed && (it.p || {}).src === q.id)}; }); }
function dwFeedSay(r){ const s = (f, n) => f ? `${f.it.tag || "a board"}${f.src ? ` (${f.src.nm})` : ""}` : `no feed ${n}`; return `${s(r.a, 1)} and ${s(r.b, 2)}`; }

// ── On the plan and in 3D ───────────────────────────────────────────────────
// The colours of a rack's two feeds, as [first, second]; "" where there is none. null: the drawing names no source
function dwFeedCols(it, d){ if(!dwPsList(d).length) return null; const p = it.p || {}, a = dwPsOf(d, p.db), b = p.db2 && p.db2 !== p.db ? dwPsOf(d, p.db2) : null; return a || b ? [a ? a.c : "", b ? b.c : ""] : null; }
// Two marks at the back of a rack, where its PDUs stand
function dwFeedMark(it, d, out, X, Y, dp, w){ const C = dwFeedCols(it, d); if(!C) return; [[-1, C[0]], [1, C[1]]].forEach(([s, c]) => { if(!c) return; const x0 = -dp / 2 + dp * 0.015, x1 = x0 + dp * 0.075, y0 = s < 0 ? -w * 0.46 : w * 0.04, y1 = y0 + w * 0.42; out.push({t:"p", pts:[X(x0, y0), Y(x0, y0), X(x1, y0), Y(x1, y0), X(x1, y1), Y(x1, y1), X(x0, y1), Y(x0, y1)], z:true, st:c, fi:c, lw:0.1}); }); }

// ── Checks, schedule, Excel ─────────────────────────────────────────────────
{ const dc0 = dwMepDc; dwMepDc = window.dwMepDc = function(d){
  const D = dc0(d), L = dwPsList(d); if(!L.length || !D.racks.length) return D; const M = new Map(dwFeedRows(d).map(r => [r.it.id, r]));
  D.racks.forEach(R => { const r = M.get(R.it.id); if(!r) return; if(r.a && r.a.src) R.feedA = `${R.feedA}, ${r.a.src.nm}`; if(r.b && r.b.src) R.feedB = `${R.feedB}, ${r.b.src.nm}`; if(r.st === "same") R.warn.push(`Both feeds come from ${r.a.src ? r.a.src.nm : r.a.top.tag || "the same board"}`); if(r.st === "ups") R.warn.push(`Both feeds go through ${r.a.ups.tag || "one UPS"}`); if(r.st === "one" && r.kw > 0) R.warn.push("One feed only"); });
  return D; }; }
function dwFeedSheetRows(d){
  const R = dwFeedRows(d), rows = [], S = dwPsLoads(d, R), n = k => R.filter(r => r.st === k).length; if(!R.length) return {w:[1], rows};
  if(S.length){ rows.push({sec:"Power sources"}); rows.push({hd:["SOURCE", "MAIN BOARDS", "RACKS", "LOAD KW", "ALONE KW", "", "", "", ""]}); S.forEach(q => rows.push([q.q.nm, q.tops.map(t => t.tag).join(", "), q.n || "", q.kw ? _dwmFmt(q.kw, 1) : "", q.alone ? _dwmFmt(q.alone, 1) : "", "", "", "", ""])); }
  const G = new Map(); R.forEach(r => { const k = r.room ? r.room.id : ""; if(!G.has(k)) G.set(k, []); G.get(k).push(r); });
  G.forEach(L => { rows.push({sec:`${L[0].room ? L[0].room.nm || "Room" : "Outside a room"} · ${L.length} rack${L.length === 1 ? "" : "s"} · ${_dwmFmt(L.reduce((a, r) => a + r.kw, 0), 1)} kW`}); rows.push({hd:["RACK", "FEED 1", "SOURCE 1", "CIRCUIT", "FEED 2", "SOURCE 2", "CIRCUIT", "KW", "CHECK"]});
    L.forEach(r => rows.push([r.tag, r.a ? r.a.it.tag || "" : "", r.a && r.a.src ? r.a.src.nm : "", r.a ? r.a.cct : "", r.b ? r.b.it.tag || "" : "", r.b && r.b.src ? r.b.src.nm : "", r.b ? r.b.cct : "", r.kw ? _dwmFmt(r.kw, 1) : "", r.st === "two" ? "Two sources" : DW_FD_ST[r.st][0]])); });
  const bad = n("same") + n("ups") + n("none"); if(bad) rows.push(["CHECK", [n("same") ? `${n("same")} on the same source twice` : "", n("ups") ? `${n("ups")} through one UPS` : "", n("none") ? `${n("none")} not fed` : ""].filter(Boolean).join(", "), "", "", "", "", "", "", ""]);
  return {w:[0.12, 0.13, 0.12, 0.08, 0.13, 0.12, 0.08, 0.07, 0.15], rows};
}
DW_MEP_SHEETS.feeds = {lb:"Feeds of the racks", table:true, ck:"Feeds of the racks"};
{ const pg = dwGsSheetPages, pt = dwGsPaint, em = dwGsEmptyNote, mi = dwGsMenuItems, dd = dwGsMenuDo, sh = dwGsSheets, has = d => dwPsList(d).length > 0 && (d.items || []).some(it => (dwKind(it.k) || {}).rack);
  dwGsSheetPages = window.dwGsSheetPages = function(d, kind, per){ return kind === "feeds" ? has(d) ? dwMepChunks(dwFeedSheetRows(d).rows, per) : [] : pg(d, kind, per); };
  dwGsPaint = window.dwGsPaint = function(P, d, kind, chunk, A, f){ if(kind !== "feeds") return pt(P, d, kind, chunk, A, f); dwMepTable(P, dwFeedSheetRows(d).w, chunk, A, f); };
  dwGsEmptyNote = window.dwGsEmptyNote = function(kind){ return kind === "feeds" ? "Name the power sources first: ⋯ › Feeds of the racks." : em(kind); };
  dwGsMenuItems = window.dwGsMenuItems = function(d, ed){ const out = mi(d, ed), n = (d.items || []).filter(it => (dwKind(it.k) || {}).rack).length; if(n && (ed || dwPsList(d).length)) out.push({v:"cb_feeds", label:`⇄ Feeds of the racks (${n})`}); return out; };
  dwGsMenuDo = window.dwGsMenuDo = function(v){ if(v === "cb_feeds"){ dwFeedOpen(); return true; } return dd(v); };
  dwGsSheets = window.dwGsSheets = function(d, sheet){ sh(d, sheet); if(!has(d)) return; const R = dwFeedRows(d); sheet("Rack feeds", "The two feeds of every rack", ["Room", "Rack", "Design kW", "Feed 1", "Source 1", "Circuit 1", "UPS 1", "Feed 2", "Source 2", "Circuit 2", "UPS 2", "Check"], R.map(r => [r.room ? r.room.nm || "" : "", r.tag, r.kw ? dwRound(r.kw, 2) : "", r.a ? r.a.it.tag || "" : "", r.a && r.a.src ? r.a.src.nm : "", r.a ? r.a.cct : "", r.a && r.a.ups ? r.a.ups.tag || "" : "", r.b ? r.b.it.tag || "" : "", r.b && r.b.src ? r.b.src.nm : "", r.b ? r.b.cct : "", r.b && r.b.ups ? r.b.ups.tag || "" : "", DW_FD_ST[r.st][0]]));
    sheet("Power sources", "Power sources", ["Source", "Main boards", "Racks", "Load (kW)", "Load when it is the only one left (kW)"], dwPsLoads(d, R).map(q => [q.q.nm, q.tops.map(t => t.tag).join(", "), q.n, dwRound(q.kw, 2), dwRound(q.alone, 2)])); }; }

// ── The window ──────────────────────────────────────────────────────────────
let _fdS = null;
window.dwFeedOpen = function(){
  const E = _dwE; if(!E) return; _fdS = {open:_fdS && _fdS.id === E.d.id ? _fdS.open : null, id:E.d.id, on:new Set(), f:""};
  dwSheet(`${dwSheetHead("Feeds of the racks", "Where the power of every rack comes from")}<div class="dw-body"><div class="fd" id="fdBox"></div></div><div class="dw-ft"><button class="btn btn-secondary" onclick="dwSheetClose()">Close</button><button class="btn btn-primary" onclick="dwMepSheetOpen('feeds')">As a sheet</button></div>`, {sticky:true, wide:true}); _fdDraw();
};
function _fdBoards(d, cur){ const M = dwMepModel(d), L = M.list.filter(B => !/^(pw_tx|pw_gen)$/.test(B.it.k)), g = B => /^dc_pdu$/.test(B.it.k) ? 0 : /^dc_ups$/.test(B.it.k) ? 1 : 2, s = B => dwPsOf(d, B.id); return `<option value="">— not fed</option>` + L.sort((a, b) => g(a) - g(b) || a.tag.localeCompare(b.tag, "en", {numeric:true})).map(B => { const q = s(B); return `<option value="${_dwEsc(B.id)}" ${B.id === cur ? "selected" : ""}>${_dwEsc(B.tag || B.K.lb)}${q ? ` · ${_dwEsc(q.nm)}` : ""}</option>`; }).join(""); }
function _fdDraw(){
  const b = document.getElementById("fdBox"), E = _dwE; if(!b || !E || !_fdS) return; const y = b.parentElement ? b.parentElement.scrollTop : 0; b.innerHTML = dwFeedHTML(E.d, E.canEdit); if(b.parentElement) b.parentElement.scrollTop = y;
}
function dwFeedHTML(d, ed){
  const L = dwPsList(d), R = dwFeedRows(d), S = dwPsLoads(d, R), n = k => R.filter(r => r.st === k).length, by = _psBy(d), tops = dwMepPanels(d).filter(it => !(it.p || {}).fed && !(it.p || {}).fedTag), G = new Map(); R.forEach(r => { const k = r.room ? r.room.id : ""; if(!G.has(k)) G.set(k, []); G.get(k).push(r); }); if(!_fdS.open){ _fdS.open = {}; const f = [...G.keys()][0]; if(f != null) _fdS.open[f] = 1; }
  const dot = f => `<i class="dcp-dot" style="background:${f && f.src ? f.src.c : "transparent"};${f && f.src ? "" : "border:1.5px dashed var(--muted)"}"></i>`, chip = (k, t) => n(k) ? `<button type="button" class="fd-c ${DW_FD_ST[k][1]} ${_fdS.f === k ? "on" : ""}" onclick="dwFeedOnly('${k}')"><b>${n(k)}</b> ${t}</button>` : "";
  return `<div class="fd-sum">${chip("two", "on two sources")}${chip("one", "on one feed")}${chip("same", "on the same source twice")}${chip("ups", "through one UPS twice")}${chip("open", "without a named source")}${chip("none", "not fed")}</div>
    <div class="dw-sec"><div class="dw-sh">Power sources</div>${L.length ? S.map((q, i) => `<div class="fd-s"><div class="dcp-s">${ed ? `<input type="color" aria-label="Colour of ${_dwEsc(q.q.nm)}" value="${q.q.c}" onchange="dwPsSet(${i},'c',this.value)"><input type="text" maxlength="30" aria-label="Name of the source" value="${_dwEsc(q.q.nm)}" onchange="dwPsSet(${i},'nm',this.value)"><button type="button" class="dw-x sm" aria-label="Remove ${_dwEsc(q.q.nm)}" onclick="dwPsDel(${i})">✕</button>` : `<i class="dcp-dot" style="background:${q.q.c}"></i><b>${_dwEsc(q.q.nm)}</b><span></span>`}</div><div class="dw-note">${q.tops.length ? _dwEsc(q.tops.map(t => t.tag).join(", ")) : "No main board on it yet"}${q.n ? ` · ${q.n} racks · ${_dwmFmt(q.kw, 1)} kW, ${_dwmFmt(q.alone, 1)} kW when it is the only one left` : ""}</div></div>`).join("") : `<div class="dw-note">No source is named yet. With names, the plan shows the feeds of each rack in their colours, and a rack that hangs on one source twice is found.</div>`}
      ${ed ? `<button type="button" class="btn btn-sm ${L.length ? "btn-secondary" : "btn-primary"}" onclick="dwPsAdd()">${L.length ? "+ Source" : "Name the sources"}</button>` : ""}
      ${L.length && tops.length ? `<div class="dw-sh" style="margin-top:12px">Main boards</div><div class="dw-grid2">${tops.map(t => `<label class="dw-f"><span>${_dwEsc(t.tag || dwKind(t.k).lb)}</span><select ${ed ? "" : "disabled"} onchange="dwPsTop(${jsArg(t.id)},this.value)"><option value="">— not named</option>${L.map(q => `<option value="${_dwEsc(q.id)}" ${q.id === (t.p || {}).src ? "selected" : ""}>${_dwEsc(q.nm)}</option>`).join("")}</select></label>`).join("")}</div>` : ""}
      ${!tops.length ? `<div class="dw-note">There is no board on this drawing yet: fit out a power room, or place a main board from the Power tab.</div>` : ""}</div>
    ${[...G.entries()].map(([k, A]) => { const V = _fdS.f ? A.filter(r => r.st === _fdS.f) : A; if(!V.length) return ""; const nm = A[0].room ? A[0].room.nm || "Room" : "Outside a room", on = V.filter(r => _fdS.on.has(r.it.id)).length;
      return `<details class="dcp-p dcp-all" ${_fdS.open[k] || _fdS.f ? "open" : ""} ontoggle="dwFeedFold(${jsArg(k)},this.open)"><summary><b>${_dwEsc(nm)}</b><em>${A.length} racks · ${_dwmFmt(A.reduce((a, r) => a + r.kw, 0), 1)} kW</em></summary>${_fdS.open[k] || _fdS.f ? `
        ${ed ? `<div class="fd-b"><div class="dw-grid2"><label class="dw-f"><span>Feed 1 of ${on ? on + " ticked" : "all of them"}</span><select onchange="dwFeedAll(${jsArg(k)},'db',this.value)"><option value="*">Choose …</option>${_fdBoards(d)}</select></label><label class="dw-f"><span>Feed 2 of ${on ? on + " ticked" : "all of them"}</span><select onchange="dwFeedAll(${jsArg(k)},'db2',this.value)"><option value="*">Choose …</option>${_fdBoards(d)}</select></label></div>
          <div class="dw-acts"><button type="button" class="btn btn-sm btn-secondary" onclick="dwFeedTick(${jsArg(k)})">${on === V.length ? "Untick all" : "Tick all"}</button><button type="button" class="btn btn-sm btn-secondary" onclick="dwFeedSwap(${jsArg(k)})">⇄ Swap 1 and 2</button></div></div>` : ""}
        ${V.map(r => { const p = r.it.p || {}; return `<div class="fd-r ${DW_FD_ST[r.st][1]}"><div class="fd-h">${ed ? `<label><input type="checkbox" aria-label="Tick ${_dwEsc(r.tag)}" ${_fdS.on.has(r.it.id) ? "checked" : ""} onchange="dwFeedOn(${jsArg(r.it.id)},this.checked)"><b>${_dwEsc(r.tag)}</b></label>` : `<b>${_dwEsc(r.tag)}</b>`}<span>${r.kw ? _dwmFmt(r.kw, 1) + " kW" : ""}</span>${dot(r.a)}${dot(r.b)}<em>${DW_FD_ST[r.st][0]}</em></div>
          ${ed ? `<div class="dw-grid2"><label class="dw-f"><span>Feed 1</span><select onchange="dwFeedSet(${jsArg(r.it.id)},'db',this.value)">${_fdBoards(d, p.db)}</select></label><label class="dw-f"><span>Feed 2</span><select onchange="dwFeedSet(${jsArg(r.it.id)},'db2',this.value)">${_fdBoards(d, p.db2)}</select></label></div>` : `<div class="dw-note">${_dwEsc(dwFeedSay(r))}</div>`}</div>`; }).join("")}` : ""}</details>`; }).join("")}`;
}
window.dwFeedFold = function(k, on){ if(!_fdS || !!_fdS.open[k] === !!on) return; _fdS.open[k] = on ? 1 : 0; if(on) _fdDraw(); };
window.dwFeedOnly = function(k){ if(!_fdS) return; _fdS.f = _fdS.f === k ? "" : k; _fdDraw(); };
window.dwFeedOn = function(id, on){ if(!_fdS) return; if(on) _fdS.on.add(id); else _fdS.on.delete(id); _fdDraw(); };
function _fdOf(k){ const d = _dwE.d; return dwFeedRows(d).filter(r => (r.room ? r.room.id : "") === k && (!_fdS.f || r.st === _fdS.f)); }
window.dwFeedTick = function(k){ if(!_fdS) return; const L = _fdOf(k), all = L.every(r => _fdS.on.has(r.it.id)); L.forEach(r => { if(all) _fdS.on.delete(r.it.id); else _fdS.on.add(r.it.id); }); _fdDraw(); };
// One feed of one rack: the board and, on it, a circuit of its own
function _fdPut(d, it, f, id){ const p = it.p = it.p || {}, c = f === "db" ? "cct" : "cct2"; if((p[f] || "") === id) return false; if(id) p[f] = id; else delete p[f]; delete p[c]; _psMem.d = null; return true; }
function _fdDone(d, ids){ ids.forEach(id => { if(id) dwMepAutoCircuits(d, id); }); dwEdChanged(); _fdDraw(); if(_dwE.sel) dwEdPanel(); }
window.dwFeedSet = function(id, f, v){ const E = _dwE, it = E && E.d.items.find(x => x.id === id); if(!it || !E.canEdit) return; dwEdBegin(); _fdPut(E.d, it, f, v); _fdDone(E.d, [v]); };
window.dwFeedAll = function(k, f, v){ const E = _dwE; if(!E || !E.canEdit || v === "*") return; const L = _fdOf(k), T = L.filter(r => _fdS.on.has(r.it.id)), A = T.length ? T : L; dwEdBegin(); let n = 0; A.forEach(r => { if(_fdPut(E.d, r.it, f, v)) n++; }); _fdDone(E.d, [v]); saveToast(`${n} rack${n === 1 ? "" : "s"} changed ✓`); };
window.dwFeedSwap = function(k){ const E = _dwE; if(!E || !E.canEdit) return; const L = _fdOf(k), T = L.filter(r => _fdS.on.has(r.it.id)), A = T.length ? T : L; dwEdBegin(); A.forEach(r => { const p = r.it.p; [["db", "db2"], ["cct", "cct2"], ["pdua", "pdub"]].forEach(([a, b]) => { const x = p[a]; if(p[b] != null) p[a] = p[b]; else delete p[a]; if(x != null) p[b] = x; else delete p[b]; }); }); _psMem.d = null; _fdDone(E.d, []); };
// The sources themselves. The first time: one for each main board, two at least
window.dwPsAdd = function(){
  const E = _dwE; if(!E || !E.canEdit) return; const d = E.d, L = d.psrc = dwPsList(d); if(L.length >= 6) return toast("Up to six sources"); dwEdBegin(); const one = () => { const id = "abcdefghij".split("").map(c => "s" + c).find(q => !L.some(z => z.id === q)), k = SP_SRC.findIndex(q => !L.some(z => z.nm === q[0])), z = SP_SRC[Math.max(0, k)]; L.push({id, nm:z[0], c:z[1]}); return id; };
  if(L.length) one(); else { const T = dwMepPanels(d).filter(it => !(it.p || {}).fed && !(it.p || {}).fedTag && it.k !== "pw_gen"), n = Math.max(2, Math.min(4, T.length)); for(let i = 0; i < n; i++){ const id = one(); if(T[i]) (T[i].p = T[i].p || {}).src = id; } } _psMem.d = null; _fdDone(d, []);
};
window.dwPsSet = function(i, f, v){ const E = _dwE, q = E && dwPsList(E.d)[i]; if(!q || !E.canEdit) return; const s = String(v || "").trim(); if(!s) return _fdDraw(); dwEdBegin(); q[f] = f === "nm" ? s.slice(0, 30) : s; _fdDone(E.d, []); };
window.dwPsDel = function(i){ const E = _dwE, L = E && dwPsList(E.d), q = L && L[i]; if(!q || !E.canEdit) return; dwEdBegin(); E.d.psrc = L.filter(z => z !== q); if(!E.d.psrc.length) delete E.d.psrc; (E.d.items || []).forEach(it => { if(it.p && it.p.src === q.id) delete it.p.src; }); _psMem.d = null; _fdDone(E.d, []); };
window.dwPsTop = function(id, v){ const E = _dwE, it = E && E.d.items.find(x => x.id === id); if(!it || !E.canEdit) return; dwEdBegin(); it.p = it.p || {}; if(v) it.p.src = v; else delete it.p.src; _psMem.d = null; _fdDone(E.d, []); };

// ── In the panel of a board and of a rack ───────────────────────────────────
{ const h0 = dwMepItemHTML; dwMepItemHTML = window.dwMepItemHTML = function(it){
  const h = h0(it), E = _dwE, d = E && E.d, K = dwKind(it.k) || {}; if(!d || !h) return h; const L = dwPsList(d), p = it.p || {};
  if(K.panel && L.length){ const q = dwPsOf(d, it.id); return h + `<div class="dw-sec"><div class="dw-sh">Power source</div>${!p.fed ? `<div class="dw-grid2">${_dwFld("This board is on", _dwSel("p.src", p.src || "", [["", "— not named"]].concat(L.map(z => [z.id, z.nm])), true))}</div>` : `<div class="dw-note"><i class="dcp-dot" style="background:${q ? q.c : "transparent"}"></i> ${q ? _dwEsc(q.nm) : "Its main board has no source yet"}</div>`}</div>`; }
  if(K.rack){ const r = dwFeedRows(d).find(z => z.it === it || z.it.id === it.id), c = f => f && f.src ? `<i class="dcp-dot" style="background:${f.src.c}"></i> ${_dwEsc(f.src.nm)}` : f ? "a source without a name" : "nothing"; return h + `<div class="dw-sec fd-in">${L.length && r ? `<div class="dw-note">Feed 1: ${c(r.a)} · Feed 2: ${c(r.b)} · ${DW_FD_ST[r.st][0].toLowerCase()}</div>` : ""}<button type="button" class="btn btn-sm btn-secondary" onclick="dwFeedOpen()">⇄ Feeds of all racks</button></div>`; }
  return h; }; }

// ── A whole source that fails ───────────────────────────────────────────────
// Its main boards are switched off together; a UPS under them holds its load from its battery
function dwPsNodes(W, id){ return W.list.filter(n => n.it && !n.E && dwMepIsPanel(n.it) && !(n.it.p || {}).fed && (n.it.p || {}).src === id).map(n => n.id); }
{ const sc0 = _wfSc; _wfSc = function(V){ const S = sc0(V), out = []; S.fail.forEach(f => { const m = /^\*src:(.+)$/.exec(f); if(m) out.push(...dwPsNodes(V.W, m[1])); else out.push(f); }); S.fail = out; return S; };
  const op0 = _wfOpts; _wfOpts = function(V, cur, none){ const h = op0(V, cur, none), L = dwPsList(V.d).filter(q => dwPsNodes(V.W, q.id).length); if(!L.length) return h; const o = `<optgroup label="Power sources">${L.map(q => `<option value="*src:${_dwEsc(q.id)}" ${cur === "*src:" + q.id ? "selected" : ""}>${_dwEsc(q.nm)}</option>`).join("")}</optgroup>`, i = h.indexOf("</option>", h.indexOf(DW_WF_CITY)) + 9; return h.slice(0, i) + o + h.slice(i); };
  const hd0 = dwWfHead; dwWfHead = function(V){ const H = hd0(V), nm = [V.a, V.two ? V.b : ""].filter(Boolean).map(id => { const m = /^\*src:(.+)$/.exec(id), q = m && dwPsList(V.d).find(z => z.id === m[1]); return q ? q.nm : id === DW_WF_CITY ? "the city power" : (V.W.N[id] || {}).name; }).join(" and "); return Object.assign(H, {nm}); }; window.dwWfHead = dwWfHead; }

Object.assign(window, {dwPsList, dwPsOf, dwPsLoads, dwFeedRows, dwFeedSheetRows, dwFeedCols, dwFeedHTML, DW_FD_ST});
