// ════════════════════════════════════════════════════════════════════════════
//  87 · THE SIZE OF A SYMBOL, OF ITS NUMBER, AND OF THE PRODUCT ITSELF (v353)
//  Every symbol had the one size of the drawing. Now each device has its own:
//    • by hand on the plan: the round handle beside the ring makes the symbol
//      smaller or larger; a tap on it asks for the millimetres;
//    • in its panel, Size on the plan: symbol and number, for this one, for
//      every one of its kind, for its family or for its whole system;
//    • in ⋯ › Symbol sizes: one line for each kind on the drawing, the sizes
//      of the whole drawing on top, and the same sizes for every floor;
//    • network points also at the true size of the product, to scale.
//  Kept in the drawing: it.zs, it.zt (one device), d.szk = {kind: {s, t}}.
//  They are shares of the drawing's symbol and lettering size, so a change of
//  those still moves everything. Read by dwSzOf, dwSzD (27); the editor (28),
//  print, picture and DXF (29) all draw from there. A device made small keeps
//  5 px on the screen, so that it can be seen and touched; on paper it has its
//  own size. 3D shows products, not symbols, and does not change.
//  A network point whose maker's size is not in the list: "Custom size" in its
//  panel (p.sz "c", p.mw, p.md, p.mh, p.mx), for the plan, 3D and the BOQ (84).
//  A drawing without any of these is drawn and printed as before.
// ════════════════════════════════════════════════════════════════════════════

const DW_SZ_ST = [0.1, 0.15, 0.2, 0.25, 0.3, 0.35, 0.4, 0.45, 0.5, 0.6, 0.7, 0.8, 0.9, 1, 1.1, 1.25, 1.5, 1.75, 2, 2.5, 3, 4, 5, 6];
const _dwSzNear = v => { let b = 0; DW_SZ_ST.forEach((x, i) => { if(Math.abs(Math.log(x / v)) < Math.abs(Math.log(DW_SZ_ST[b] / v))) b = i; }); return b; };
const _dwSzMmLb = v => `${dwRound(v, v < 1 ? 2 : 1)} mm`;
const _dwSzPc = v => `${Math.round(v * 100)}%`;

// ── The product's own size on the plan ──────────────────────────────────────
// What a network point covers seen from above: {w along its front, d, rd, back} in metres, or null when it is only a plug.
function dwSzBody(it){
  if(typeof DW_NT === "undefined" || !it || !DW_NT[it.k]) return null; const N = DW_NT[it.k], p = it.p || {};
  if(it.k === "net_dp"){ const L = dwNtPlO(it); return {w:L.W / 1000, d:p.mt === "su" ? 0.057 : p.mt === "tr" ? 0.062 : 0.012, back:1}; }
  const V = dwNtV(it); if(!V || V.plug) return null; return {w:V.W / 1000, d:V.D / 1000, rd:!!V.rd, back:N.at === "wall" || V.wall ? 1 : 0};
}
// The share of the drawing's symbol size at which the symbol is as large as the product; 0: it has no size of its own here
function dwSzReal(it, d){ const B = dwSzBody(it), u = dwUpm(d); return B && u > 0 ? Math.max(B.w, B.d) * u / 2 / 0.95 / dwSymR(d) : 0; }
function dwSzRealPrims(it, d, col){
  const B = dwSzBody(it), u = dwUpm(d), out = []; if(!B || !u) return out;
  const a = ((Number(it.a) || 0) - (DW_NT[it.k].at === "desk" ? 90 : 0)) * Math.PI / 180, ca = Math.cos(a), sa = Math.sin(a), x = Number(it.x) || 0, y = Number(it.y) || 0, hd = B.d / 2 * u, hw = B.w / 2 * u, ox = B.back ? hd : 0;
  const P = (q, r) => [x + (q + ox) * ca - r * sa, y + (q + ox) * sa + r * ca], rect = (h, w) => [[-h, -w], [h, -w], [h, w], [-h, w]].flatMap(q => P(q[0], q[1])), fi = dwHexMix(col, 0.88);
  if(B.rd){ const c = P(0, 0); out.push({t:"c", x:c[0], y:c[1], r:hw, st:col, fi, lw:0.25}, {t:"c", x:c[0], y:c[1], r:hw * 0.68, st:col, fi:"#FFFFFF", lw:0.15}); return out; }
  out.push({t:"p", pts:rect(hd, hw), z:true, st:col, fi, lw:0.25});
  if(Math.min(hd, hw) > Math.max(hd, hw) * 0.3) out.push({t:"p", pts:rect(hd * 0.78, hw * 0.86), z:true, st:col, fi:"#FFFFFF", lw:0.15});
  const s = Math.min(hd, hw) * 0.62, t = [[-0.5, -0.62], [-0.5, 0.62], [0.6, 0]].flatMap(q => P(q[0] * s, q[1] * s)); out.push({t:"p", pts:t, z:true, st:col, fi:dwHexMix(col, 0.35), lw:0.12});
  return out;
}

// ── Whose size it is ────────────────────────────────────────────────────────
const _dwSzFam = k => { const K = dwKind(k) || {}; return typeof DW_NT !== "undefined" && DW_NT[k] ? "net" : K.cam ? "cam" : ""; };
const DW_SZ_FAM = {net:"network point", cam:"camera"};
// The choices for a device: [value, words, its kinds]
function dwSzScopes(it, d){
  const K = dwKind(it.k) || {}, L = d.items || [], n = ks => L.filter(x => ks.indexOf(x.k) >= 0).length, all = [...new Set(L.map(x => x.k))].filter(k => dwKind(k)), out = [["one", "This one only", null]], fam = _dwSzFam(it.k), n1 = n([it.k]);
  const pl = w => w.replace(/y$/, "ie") + "s";
  out.push(["kind", n1 > 1 ? `All ${n1} of its kind (${K.lb})` : `Its kind (${K.lb}), new ones too`, [it.k]]);
  if(fam){ const ks = all.filter(k => _dwSzFam(k) === fam); if(ks.length > 1) out.push(["fam", `All ${n(ks)} ${pl(DW_SZ_FAM[fam])}`, ks]); }
  const sy = all.filter(k => dwKind(k).sys === K.sys); if(sy.length > 1 && !(fam && sy.every(k => _dwSzFam(k) === fam))) out.push(["sys", `All ${n(sy)} of ${DW_SYS[K.sys].lb}`, sy]);
  if(all.length > sy.length) out.push(["all", `All ${L.length} devices`, all]);
  return out;
}
// Gives a size: f "s" or "t"; v a share, "r" (the product's size) or null (the drawing's); ks: kinds, or null for the one device
function dwSzPut(d, it, ks, f, v){
  const key = f === "s" ? "zs" : "zt", lim = DW_SZ_LIM[f], w = v === "r" ? "r" : v == null || !(Number(v) > 0) ? null : dwRound(Math.max(lim[0], Math.min(lim[1], Number(v))), 3);
  if(!ks){ const k = d.szk && d.szk[it.k], has = k && k[f] != null; if(w == null || (w === 1 && !has)) delete it[key]; else it[key] = w; if(w == null && has) it[key] = 1; if(it[key] === 1 && !has) delete it[key]; return; }
  const S = d.szk = d.szk || {};
  ks.forEach(k => { const o = S[k] = S[k] || {}, x = w === "r" && !(typeof DW_NT !== "undefined" && DW_NT[k]) ? null : w; if(x == null || x === 1) delete o[f]; else o[f] = x; if(!Object.keys(o).length) delete S[k]; });
  if(!Object.keys(S).length) delete d.szk;
  (d.items || []).forEach(x => { if(ks.indexOf(x.k) >= 0) delete x[key]; });
}
const _dwSzNow = (it, d) => dwSzOf(it, d) || {s:1, t:1, r:false};
const _dwSzKsOf = (it, d, sc) => { const q = dwSzScopes(it, d).find(x => x[0] === sc); return q ? q[2] : null; };

// ── In the panel of a device ────────────────────────────────────────────────
function _dwSzRow(f, v, o){      // one line: minus, slider, plus, the share
  const i = _dwSzNear(v), dis = _dwE.canEdit && !o.off ? "" : "disabled", lb = f === "s" ? "Symbol" : "Number";
  return `<div class="dw-sz" data-f="${f}"><span>${lb}</span><button type="button" aria-label="${lb} smaller" ${dis} onclick="dwSzStepBy('${f}',-1)">−</button><input type="range" min="0" max="${DW_SZ_ST.length - 1}" step="1" value="${i}" aria-label="Size of the ${lb.toLowerCase()}" ${dis} oninput="dwSzLive('${f}',this.value)" onchange="dwSzLiveEnd()"><button type="button" aria-label="${lb} larger" ${dis} onclick="dwSzStepBy('${f}',1)">+</button><b>${_dwSzPc(v)}</b></div>`;
}
function _dwSzSay(it, d){
  const q = _dwSzNow(it, d), F = dwFoot(it, d), N = dwPlotN(d), u = dwUpm(d), mm = (Number(d.sym) || 6) * q.s, out = [];
  if(!F){ out.push(`Symbol ${_dwSzMmLb(mm)} on paper`); if(N) out.push(`${dwRound(mm * N / 1000, 2)} m on the plan`); }
  out.push(`number ${_dwSzMmLb((Number(d.txt) || 2.2) * q.t)}`); void u; const s = out.join(", "); return s.charAt(0).toUpperCase() + s.slice(1) + ".";
}
function dwSzHTML(it){
  const E = _dwE, d = E.d, K = dwKind(it.k); if(!K) return ""; const q = _dwSzNow(it, d), F = dwFoot(it, d), S = dwSzScopes(it, d), sc = S.some(x => x[0] === E.szSc) ? E.szSc : "one", ed = E.canEdit, B = !F && dwSzBody(it), own = it.zs != null || it.zt != null, kd = d.szk && d.szk[it.k];
  if(!ed && !own && !kd) return "";
  return `<details class="dw-sec dw-szd" id="dwSzSec" ${E.szO ? "open" : ""} ontoggle="if(_dwE)_dwE.szO=this.open"><summary><b>⤢ Size on the plan</b><em>${F ? "" : `symbol ${q.r ? "real size" : _dwSzPc(q.s)}, `}number ${_dwSzPc(q.t)}</em></summary>
    ${F ? "" : _dwSzRow("s", q.s, {})}${_dwSzRow("t", q.t, {})}
    ${ed && S.length > 1 ? `<label class="dw-f w"><span>Change it for</span><select onchange="dwSzScope(this.value)">${S.map(x => `<option value="${x[0]}" ${x[0] === sc ? "selected" : ""}>${_dwEsc(x[1])}</option>`).join("")}</select></label>` : ""}
    <div class="dw-note" id="dwSzSay">${_dwEsc(_dwSzSay(it, d))}${F ? " It is drawn at its real size, so only its number has a size here." : ""}${q.r ? " Drawn as large as the product." : ""}</div>
    ${ed ? `<div class="dw-acts">${B && dwUpm(d) ? `<button type="button" class="btn btn-sm btn-secondary" aria-pressed="${q.r}" onclick="dwSzDo('s','${q.r ? "" : "r"}')">${q.r ? "Back to the symbol" : `Real size, ${Math.round(B.w * 1000)} × ${Math.round(B.d * 1000)} mm`}</button>` : ""}${q.s !== 1 || q.t !== 1 || own || kd ? `<button type="button" class="btn btn-sm btn-secondary" onclick="dwSzDo('*','')">As the rest of the drawing</button>` : ""}<button type="button" class="btn btn-sm btn-secondary" onclick="dwSzOpen()">⤢ Sizes of all kinds</button></div>` : ""}</details>`;
}
window.dwSzScope = function(v){ if(_dwE) _dwE.szSc = v; };
function _dwSzSel(){ const E = _dwE, it = typeof _dwSelObj === "function" ? _dwSelObj() : null; return E && E.canEdit && E.sel && E.sel.t === "item" && it ? it : null; }
// One step on the scale, for the device or for all it was chosen for
window.dwSzStepBy = function(f, by){
  const E = _dwE, it = _dwSzSel(); if(!it) return; const v = _dwSzNow(it, E.d)[f], i = _dwSzNear(v), c = DW_SZ_ST[i], j = by > 0 ? (c > v * 1.001 ? i : i + 1) : (c < v * 0.999 ? i : i - 1), n = DW_SZ_ST[Math.max(0, Math.min(DW_SZ_ST.length - 1, j))];
  dwSzDo(f, n);
};
window.dwSzDo = function(f, v){
  const E = _dwE, it = _dwSzSel(); if(!it) return; const ks = _dwSzKsOf(it, E.d, E.szSc || "one"), w = v === "" ? null : v;
  dwEdBegin(); (f === "*" ? ["s", "t"] : [f]).forEach(x => { if(f === "*" && !ks){ delete it.zs; delete it.zt; const k = E.d.szk && E.d.szk[it.k]; if(k && k.s != null) it.zs = 1; if(k && k.t != null) it.zt = 1; } else dwSzPut(E.d, it, ks, x, w); }); dwEdChanged(); dwEdPanel();
};
// While the slider moves, the plan shows it
window.dwSzLive = function(f, i){
  const E = _dwE, it = _dwSzSel(); if(!it) return; if(!E.szLv){ dwEdBegin(); E.szLv = 1; }
  dwSzPut(E.d, it, _dwSzKsOf(it, E.d, E.szSc || "one"), f, DW_SZ_ST[Number(i)] || 1);
  const box = document.getElementById("dwSzSec"), r = box && box.querySelector(`[data-f="${f}"] b`), s = document.getElementById("dwSzSay"); if(r) r.textContent = _dwSzPc(DW_SZ_ST[Number(i)] || 1); if(s) s.textContent = _dwSzSay(it, E.d);
  if(E.szRq) return; E.szRq = 1; const go = () => { E.szRq = 0; if(_dwE === E) dwEdRenderContent(); }; if(typeof requestAnimationFrame === "function") requestAnimationFrame(go); else go();
};
window.dwSzLiveEnd = function(){ const E = _dwE; if(!E || !E.szLv) return; E.szLv = 0; dwEdChanged(); dwEdPanel(); };

// ── By hand on the plan ─────────────────────────────────────────────────────
// The handle stands on the ring, across from the number and clear of the one that turns the device
function dwSzHandle(it, R){
  const E = _dwE, K = dwKind(it.k); if(!K || (E.mode && E.mode !== "select")) return []; const px = 1 / E.s, c = dwEdItemPos(it), L = DW_LABEL_POS[it.lp] || DW_LABEL_POS.br, rot = ((Number(it.a) || 0) % 360 + 360) % 360, off = (a, b) => { const x = Math.abs(a - b) % 360; return x > 180 ? 360 - x : x; };
  const lb = Math.atan2(L[1], L[0]) * 180 / Math.PI, a = [135, 225, 45, 315].map(v => [v, Math.min(off(v, rot), 90) + Math.min(off(v, (lb + 360) % 360), 90) * 0.9]).sort((p, q) => q[1] - p[1])[0][0] * Math.PI / 180;
  const r = Math.max(R * (K.door ? 2.2 : 1.45) + 5 * px, 36 * px); return [{k:"sz", x:c[0] + r * Math.cos(a), y:c[1] + r * Math.sin(a), cx:c[0], cy:c[1], an:a}];
}
function dwSzHandleSVG(h, o){
  const E = _dwE, px = 1 / E.s, it = _dwSelObj(), live = E.szDr && it; const g = `<g transform="translate(${_dwN(h.x - o[0])} ${_dwN(h.y - o[1])}) rotate(${_dwN(h.an * 180 / Math.PI)}) scale(${px})"><circle r="10" fill="${live ? "#C9A84C" : "#FFFFFF"}" stroke="#C9A84C" stroke-width="2"/><path d="M-5.6 0H5.6M-5.6 0l2.8 2.8M-5.6 0l2.8 -2.8M5.6 0l-2.8 2.8M5.6 0l-2.8 -2.8" fill="none" stroke="${live ? "#FFFFFF" : "#8A6D1F"}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></g>`;
  return g + (live ? _dwTextSVG(`${_dwSzMmLb((Number(E.d.sym) || 6) * _dwSzNow(it, E.d).s)}, ${_dwSzPc(_dwSzNow(it, E.d).s)}`, h.x - o[0], h.y - o[1] + 20 * px, 13 * px, 0, "c", "m", "#8A6D1F", true, true) : "");
}
function dwSzStart(g){ const E = _dwE, it = _dwSelObj(); if(!it) return; const c = [g.h.cx, g.h.cy]; g.z0 = {id:it.id, R:_dwRbI(it), c, r:Math.hypot(g.w[0] - c[0], g.w[1] - c[1])}; E.szDr = 1; }
function dwSzTo(g, w, fine){
  const E = _dwE, z = g.z0, it = _dwSelObj(); if(!z || !it || it.id !== z.id) return; const k = (dwKind(it.k) || {}).door ? 2.2 : 1.45, R0 = dwSymR(_dwDb());
  let s = (z.R + (Math.hypot(w[0] - z.c[0], w[1] - z.c[1]) - z.r) / k) / R0; s = Math.max(DW_SZ_LIM.s[0], Math.min(DW_SZ_LIM.s[1], s)); if(!fine){ const n = DW_SZ_ST[_dwSzNear(s)]; s = Math.abs(Math.log(n / s)) < 0.035 ? n : dwRound(s, 2); }
  dwSzPut(E.d, it, null, "s", s); _dwMovePaint(new Set([it.id]));
}
function dwSzEnd(){
  const E = _dwE, it = _dwSelObj(); if(!E) return; E.szDr = 0; if(!it) return; const n = (E.d.items || []).filter(x => x.k === it.k).length;
  if(n > 1) dwEdHint(`<b>${_dwEsc(it.tag || "")}</b> ${_dwSzMmLb((Number(E.d.sym) || 6) * _dwSzNow(it, E.d).s)} <button type="button" onclick="dwSzSame(${jsArg(it.id)})">The same for all ${n}</button>`, 7000);
}
// The size of one device for all of its kind
window.dwSzSame = function(id){
  const E = _dwE, it = E && E.canEdit && (E.d.items || []).find(x => x.id === id); if(!it) return; const q = _dwSzNow(it, E.d), n = E.d.items.filter(x => x.k === it.k).length, s = it.zs === "r" || q.r ? "r" : q.s;
  dwEdBegin(); dwSzPut(E.d, it, [it.k], "s", s); dwSzPut(E.d, it, [it.k], "t", q.t); dwEdChanged(); dwEdPanel(); dwEdHint(`All ${n} have the same size now. Undo takes it back.`, 3500);
};
window.dwSzTap = async function(){
  const E = _dwE, it = _dwSzSel(); if(!it || typeof uiPrompt !== "function") return; const id = it.id, S0 = Number(E.d.sym) || 6, r = await uiPrompt("Size of the symbol, in mm on paper", String(dwRound(S0 * _dwSzNow(it, E.d).s, 2)), {title:"Size of the symbol", okText:"Set"});
  if(r == null || _dwE !== E || !E.sel || E.sel.id !== id) return; const n = parseFloat(_digitsAscii(String(r)).replace(/[\u066B,]/g, ".")); if(!(n > 0)) return toast("Type a number"); const now = _dwSelObj(); dwEdBegin(); dwSzPut(E.d, now, null, "s", n / S0); dwEdChanged(); dwEdPanel();
};

// ── All kinds in one list ───────────────────────────────────────────────────
window.dwSzOpen = function(){
  const E = _dwE; if(!E) return; const d = E.d, ed = E.canEdit, by = {}, old = document.querySelector("#dwSheet .dw-body"), top = old && document.getElementById("dwSzAll") ? old.scrollTop : 0;
  (d.items || []).forEach(it => { const K = dwKind(it.k); if(!K) return; const g = by[K.sys] = by[K.sys] || {}, q = g[it.k] = g[it.k] || {n:0, own:0, it}; q.n++; if(it.zs != null || it.zt != null) q.own++; });
  const N = dwPlotN(d), dis = ed ? "" : "disabled", st = (k, f, v, on) => `<span class="dw-szk">${on ? `<button type="button" aria-label="Smaller" ${dis} onclick="dwSzKind(${jsArg(k)},'${f}',-1)">−</button><b>${v === "r" ? "real" : _dwSzPc(v)}</b><button type="button" aria-label="Larger" ${dis} onclick="dwSzKind(${jsArg(k)},'${f}',1)">+</button>` : `<em>real size</em>`}</span>`;
  const row = (k, q) => { const o = (d.szk || {})[k] || {}; return `<div class="dw-szr"><div>${dwSymIconSVG(k, 24)}<span><b>${_dwEsc(dwKind(k).lb)}</b><em>${q.n}${q.own ? ` · ${q.own} with a size of ${q.own === 1 ? "its" : "their"} own${ed ? ` <a href="#" onclick="event.preventDefault();dwSzOwnOff(${jsArg(k)})">same as the rest</a>` : ""}` : ""}</em></span></div>${st(k, "s", o.s == null ? 1 : o.s, !dwFoot(q.it, d))}${st(k, "t", o.t == null ? 1 : o.t, true)}</div>`; };
  const F = d.bld && typeof dwBldRaw === "function" ? dwBldRaw(d.bld.id).filter(x => x.id !== E.id) : [];
  dwSheet(`${dwSheetHead("Symbol sizes", N ? `${d.paper || "A1"}, ${dwPlotLabel(d)}` : d.paper || "A1")}
  <div class="dw-body" id="dwSzAll">
    <div class="dw-sh">The whole drawing</div>
    <div class="dw-2"><div><label class="dw-lbl" for="dwSzSym">Symbols (mm on paper)</label><input id="dwSzSym" inputmode="decimal" value="${_dwEsc(d.sym)}" ${ed ? `onchange="dwSzDraw('sym',this.value)"` : "disabled"}></div><div><label class="dw-lbl" for="dwSzTxt">Numbers and texts (mm on paper)</label><input id="dwSzTxt" inputmode="decimal" value="${_dwEsc(d.txt)}" ${ed ? `onchange="dwSzDraw('txt',this.value)"` : "disabled"}></div></div>
    ${N ? `<div class="dw-note">At ${_dwEsc(dwPlotLabel(d))} a symbol of ${_dwSzMmLb(Number(d.sym) || 6)} covers ${dwRound((Number(d.sym) || 6) * N / 1000, 2)} m of the plan.</div>` : ""}
    ${DW_SYS_ORDER.filter(s => by[s]).map((s, i) => `<div class="dw-szh"><span><i class="dw-dot" style="background:${DW_SYS[s].c}"></i> ${_dwEsc(DW_SYS[s].lb)}</span><em>Symbol</em><em>Number</em></div>${Object.keys(by[s]).map(k => row(k, by[s][k])).join("")}`).join("")}
    <div class="dw-note">A percentage is a share of the size of the whole drawing. Devices you add later take the size of their kind. 3D does not change.</div>
    ${ed && F.length ? `<button type="button" class="btn btn-sm btn-secondary" onclick="dwSzFloors()">The same sizes on the other ${F.length === 1 ? "floor" : F.length + " floors"}</button>` : ""}
    ${ed && (d.szk || d.items.some(x => x.zs != null || x.zt != null)) ? `<button type="button" class="btn btn-sm btn-secondary" onclick="dwSzClear()">One size for all again</button>` : ""}
  </div><div class="dw-ft"><button class="btn btn-primary" onclick="dwSheetClose()">Done</button></div>`, {wide:true});
  const b = document.querySelector("#dwSheet .dw-body"); if(b && top) b.scrollTop = top;
};
const _dwSzDone = () => { dwEdChanged(); if(_dwE.sel) dwEdPanel(); dwSzOpen(); };
window.dwSzKind = function(k, f, by){
  const E = _dwE; if(!E || !E.canEdit || !dwKind(k)) return; const o = (E.d.szk || {})[k] || {}, it = E.d.items.find(x => x.k === k), v = o[f] === "r" ? Math.min(6, Math.max(0.1, dwSzReal(it, E.d) || 1)) : o[f] == null ? 1 : Number(o[f]), i = _dwSzNear(v);
  dwEdBegin(); dwSzPut(E.d, null, [k], f, DW_SZ_ST[Math.max(0, Math.min(DW_SZ_ST.length - 1, i + by))]); _dwSzDone();
};
window.dwSzOwnOff = function(k){ const E = _dwE; if(!E || !E.canEdit) return; dwEdBegin(); E.d.items.forEach(x => { if(x.k === k){ delete x.zs; delete x.zt; } }); _dwSzDone(); };
window.dwSzClear = function(){ const E = _dwE; if(!E || !E.canEdit) return; dwEdBegin(); delete E.d.szk; E.d.items.forEach(x => { delete x.zs; delete x.zt; }); _dwSzDone(); };
window.dwSzDraw = function(f, v){
  const E = _dwE, n = parseFloat(_digitsAscii(String(v)).replace(/[\u066B,]/g, ".")); if(!E || !E.canEdit) return; if(!(n > 0)){ toast("Type a number"); return dwSzOpen(); }
  dwEdBegin(); const lo = f === "sym" ? 1 : 0.8, hi = f === "sym" ? 20 : 10; E.d[f] = Math.max(Math.min(lo, Number(E.d[f]) || lo), Math.min(hi, n)); _dwSzDone(); dwEdRenderAll();
};
window.dwSzFloors = async function(){
  const E = _dwE; if(!E || !E.canEdit || !E.d.bld) return; const d = E.d, L = dwBldRaw(d.bld.id).filter(x => x.id !== E.id); if(!L.length) return;
  if(!await uiConfirm(`Give the other ${L.length === 1 ? "floor" : L.length + " floors"} the symbol sizes of this one?\n\nThey are saved at once. Devices with a size of their own keep it.`, {okText:"Give them", danger:false})) return; if(_dwE !== E) return;
  const sz = d.szk ? JSON.stringify(d.szk) : "", sym = d.sym, txt = d.txt, r = await dwBldPatch(L.map(x => ({id:x.id, mut:o => { if(sz) o.szk = JSON.parse(sz); else delete o.szk; o.sym = sym; o.txt = txt; delete o.symS; }})), "The sizes of the floors");
  if(!r.bad && typeof _dwBUndo === "function") _dwBUndo(r.was, `Sizes given to ${r.was.length} floor${r.was.length === 1 ? "" : "s"}`); else if(r.bad) toast(`⚠ ${r.bad} could not be saved`);
};
Object.assign(window, {dwSzOf, dwSzD, dwItR, dwSzPut, dwSzScopes, dwSzReal, dwSzBody});
