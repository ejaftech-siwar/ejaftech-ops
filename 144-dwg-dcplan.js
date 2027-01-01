// ════════════════════════════════════════════════════════════════════════════
//  GIRÊK · DRAWINGS — the planner of data centres and power rooms (v380)
//
//  Its window is part of "Ready-made plan" (68): how many data centres, how many
//  power rooms, then each room on a card of its own: what it is, how wide and how
//  high, its floor, its doors, what leads to the room beside it, its racks,
//  cooling, feeds and gas. The plan under it is drawn anew with every change.
//  The same card fits out a room that is drawn already ("Fit out this room" in
//  the panel of a room): what it put in before is taken out first, what was
//  placed by hand stays.
//
//  State: window._spE {sp, sel the room on its card, mode "tp" | "room", open
//  which parts of the card are open, r the room of the drawing, S its spec}.
//  The rooms themselves are laid out and filled in 143.
// ════════════════════════════════════════════════════════════════════════════

const SP_PARTS = {arch:"Architecture", dr:"Doors and openings", rk:"Racks", cl:"Cooling", pw:"Power", fi:"Gas and safety", sv:"Lights, trays, cameras"};
function spCur(){ const E = window._spE; if(!E) return null; return E.mode === "room" ? E.S : spAll(E.sp).find(r => r.id === E.sel) || spAll(E.sp)[0] || null; }
const _spEsc = v => escapeHtml(v == null ? "" : String(v));
function _spGet(o, p){ return p.split(".").reduce((q, k) => q == null ? q : q[k], o); }
function _spPut(o, p, v){ const K = p.split("."), l = K.pop(), q = K.reduce((z, k) => z[k] == null ? (z[k] = {}) : z[k], o); if(v === undefined) delete q[l]; else q[l] = v; }

// ── Fields ──────────────────────────────────────────────────────────────────
function _spIn(o, f, lb, ph, unit, cls){ const v = _spGet(o, f); return `<label class="dw-f${cls ? " " + cls : ""}"><span>${lb}${unit ? ` (${unit})` : ""}</span><input type="text" inputmode="decimal" autocomplete="off" value="${v == null || v === 0 && ph ? "" : _spEsc(v)}" placeholder="${_spEsc(ph == null ? "" : ph)}" oninput="spNum(${jsArg(f)},this.value)" onchange="spTyped()"></label>`; }
function _spSel(o, f, lb, L, cls){ const v = _spGet(o, f); return `<label class="dw-f${cls ? " " + cls : ""}"><span>${lb}</span><select onchange="spPick(${jsArg(f)},this.value)">${L.map(q => `<option value="${_spEsc(q[0])}" ${String(q[0]) === String(v == null ? "" : v) ? "selected" : ""}>${_spEsc(q[1])}</option>`).join("")}</select></label>`; }
function _spCk(o, f, lb, note){ return `<label class="dw-tg"><input type="checkbox" ${_spGet(o, f) ? "checked" : ""} onchange="spTick(${jsArg(f)},this.checked)"><span>${lb}${note ? `<em>${note}</em>` : ""}</span></label>`; }
function _spPart(k, html, sum){ const E = window._spE; return `<details class="dcp-p" ${E.open[k] ? "open" : ""} ontoggle="window._spE.open['${k}']=this.open"><summary><b>${SP_PARTS[k]}</b><em>${sum || ""}</em></summary>${html}</details>`; }

// v384: the doors of the racks of a room, in its settings as in a rack (42)
function _spDoors(r){ return rkdOf({k:"dc_rack", p:r.drf || r.drr ? rkdCopy(r, {}) : {}}); }
window.spDoor = function(f, v){ const o = spCur(); if(!o) return; const p = rkdCopy(o, {}); if(v === "") delete p[f]; else p[f] = v === "1" ? 1 : v; rkdCopy(rkdTidy(p), o); spDraw(); spSoon(); };
// ── The card of one room ────────────────────────────────────────────────────
function spCard(r){
  const E = window._spE, tp = E.mode === "tp", sp = E.sp, K = SP_K[r.k], P = [], A = tp ? spAll(sp) : [], row = tp ? sp.rows.findIndex(q => q.R.includes(r)) : 0, clear = dwRound((Number(r.hc) || 0) - (Number(r.rf) || 0) / 1000, 2), I = E.info && E.info[r.id];
  const next = tp ? sp.rows[row].R[sp.rows[row].R.indexOf(r) + 1] : null, wide = I && I.w ? dwRound(I.w, 2) : null;
  P.push(_spPart("arch", `<div class="dw-grid2">
    ${tp ? _spIn(r, "w", "Width inside", wide || K.w, "m") + `<label class="dw-f"><span>Depth inside (m)</span><input type="text" inputmode="decimal" autocomplete="off" value="${sp.rows[row].D == null ? "" : _spEsc(sp.rows[row].D)}" placeholder="${_spEsc(E.D && E.D[row] || "")}" oninput="spNum('rows.${row}.D',this.value,1)" onchange="spTyped()"></label>` : ""}
    ${_spIn(r, "hc", "Ceiling over the slab", K.hc, "m")}${_spSel(r, "cl", "False ceiling", Object.keys(CE_KIND).map(k => [k, CE_KIND[k]]))}${r.cl === "tile" ? _spSel(r, "clm", "Size of a tile (mm)", CE_SZ.map(s => [s.join("x"), s.join(" × ")])) : ""}${r.cl ? "" : _spSel(r, "cs", "Underside of the slab", Object.keys(CE_SOF).map(k => [k, CE_SOF[k]]))}
    ${/^(dc|mmr|noc|oth|pw|bat)$/.test(r.k) ? _spIn(r, "rf", "Raised floor", "None", "mm") + (Number(r.rf) > 0 ? _spSel(r, "wy", "Way onto it", Object.keys(SP_WY).map(k => [k, SP_WY[k]])) : "") : ""}
    ${K.wt ? _spSel(r, "fr", "Fire rating of its doors", DW_FIRE) : ""}</div>${Number(r.rf) > 0 ? `<div class="dw-note">${clear} m clear over the raised floor.</div>` : ""}`,
    [tp ? `${r.w || wide || K.w} m` : "", `ceiling ${r.hc} m`, Number(r.rf) > 0 ? `floor ${r.rf} mm` : ""].filter(Boolean).join(" · ")));
  if(tp){
    const AT = [["", sp.cor.on ? "To the corridor" : "To the outside"]].concat(sp.cor.on ? [["out", "To the outside"]] : [["back", "At the back"]], row === 0 && A[0] === r || sp.rows[row].R[0] === r ? [["l", "Left end wall"]] : [], sp.rows[row].R[sp.rows[row].R.length - 1] === r ? [["r", "Right end wall"]] : []);
    P.push(_spPart("dr", r.dr.map((q, i) => `<div class="dcp-d"><div class="dw-grid2">${_spSel(r, `dr.${i}.at`, `Door ${i + 1}`, AT)}${_spSel(r, `dr.${i}.st`, "Kind", Object.keys(DW_DOOR_ST).map(k => [k, DW_DOOR_ST[k].lb]))}
      ${_spIn(r, `dr.${i}.w`, "Width", 1.0, "m")}${_spSel(r, `dr.${i}.pos`, "Place in the wall", [["", "In the middle"], ["0", "At the left / lower end"], ["0.25", "A quarter along"], ["0.75", "Three quarters along"], ["1", "At the right / upper end"]])}</div>
      <div class="dw-tgs">${_spCk(r, `dr.${i}.ou`, "Opens outwards")}${_spCk(r, `dr.${i}.ac`, "Access control")}<button type="button" class="btn btn-sm btn-danger" onclick="spDoorDel(${i})">Delete</button></div></div>`).join("") + `<button type="button" class="btn btn-sm btn-secondary" onclick="spDoorAdd()">+ Door</button>`
      + (next ? `<div class="dw-grid2" style="margin-top:8px">${`<label class="dw-f w"><span>Between it and ${_spEsc(spName(sp, next))}</span><select onchange="spPick('nx',this.value,1)">${Object.keys(SP_NX).map(k => `<option value="${k}" ${k === spNx(sp, r, next) ? "selected" : ""}>${SP_NX[k]}</option>`).join("")}</select></label>`}</div>` : ""),
      `${r.dr.length} door${r.dr.length === 1 ? "" : "s"}${next && spNx(sp, r, next) ? " · " + SP_NX[spNx(sp, r, next)].toLowerCase() : ""}`));
  }
  if(r.k === "dc" || r.k === "mmr"){
    const C = DW_MODEL.dc_crac.ops.filter(o => !!o.row === (r.cool === "row"));
    const mod = typeof dmCard === "function" && r.mo && DM_M[r.mo], how = typeof dmCard === "function" ? dmCard(r) : "";      // 147: a modular data centre in place of single racks
    if(mod) P.push(_spPart("rk", how, I && I.racks != null ? `${dmName(mod)} · ${I.racks} racks` : dmName(mod)));
    else P.push(_spPart("rk", `${how}<div class="dw-grid2" style="margin-top:8px">
      ${_spSel(r, "rw", "Rack width", [[600, "600 mm"], [750, "750 mm"], [800, "800 mm"]])}${_spSel(r, "rd", "Rack depth", [[1000, "1000 mm"], [1070, "1070 mm"], [1100, "1100 mm"], [1200, "1200 mm"]])}
      ${_spSel(r, "ru", "Height", [[42, "42U"], [45, "45U"], [47, "47U"], [48, "48U"], [52, "52U"]])}${_spIn(r, "kw", "Design load of a rack", "0", "kW")}
      ${_spIn(r, "rows", "Rows", "As many as fit")}${_spIn(r, "per", "Racks in a row", "As many as fit")}
      ${_spSel(r, "dir", "Rows run", [["", "The way that takes more"], ["y", "From front to back"], ["x", "Along the front"]])}${_spIn(r, "net", "Network racks in a row", "0")}
      ${_spIn(r, "cold", "Cold aisle", 1.2, "m")}${_spIn(r, "hot", "Behind the racks", 1.0, "m")}</div>${rkdPickHTML("floor", "f", _spDoors(r).f, "spDoor", 0)}${rkdPickHTML("floor", "r", _spDoors(r).r, "spDoor", 0)}${r.drr === "cool" ? `<div class="dw-note">It is hung in place of the rear door and needs chilled water. Its depth and its kW are entered in the panel of a rack.</div>` : ""}<div class="dw-tgs">${_spCk(r, "fill", "Example servers in the racks", "for the picture, without power or weight")}</div>`, I && I.racks != null ? `${I.racks} racks${I.rowN > 1 ? ` in ${I.rowN} rows` : ""}${I.kw ? ` · ${dwRound(I.kw, 1)} kW` : ""}` : ""));
    if(!mod) P.push(_spPart("cl", `<div class="dw-grid2">${_spSel(r, "cool", "Cooling", [["", "None drawn"], ["row", "Between the racks (in-row)"], ["room", "Along a wall (perimeter)"]])}
      ${r.cool ? _spSel(r, "cu", "Unit", [["", "Automatic"]].concat(C.map(o => [o.id, o.lb]))) + _spIn(r, "nc", "Units", "Automatic") : ""}${_spSel(r, "cont", "Aisle containment", [["", "None"], ["cold", "Cold aisle"], ["hot", "Hot aisle"]])}</div>
      ${r.cool ? `<div class="dw-tgs">${_spCk(r, "n1", "One unit more than needed (N+1)")}</div>` : ""}`, I && I.cools ? `${I.cools} units · ${I.ck} kW` : r.cool ? "" : "none"));
  }
  P.push(spPowerPart(r, I, A));
  if(/^(dc|pw|mmr|bat)$/.test(r.k)){
    const to = tp ? A.filter(q => /^(pw|gas)$/.test(q.k) && q !== r).map(q => [q.id, spName(sp, q)]) : (_dwE ? _dwE.d.rooms : []).filter(q => q.id !== E.r.id && /^(pw|gas)$/.test(q.use || "")).map(q => [q.id, q.nm]);
    P.push(_spPart("fi", `<div class="dw-grid2">${_spSel(r, "gas", "Gas", [["", "None"]].concat(Object.keys(DW_GS_AGENT).map(k => [k, DW_GS_AGENT[k].lb])))}${r.gas ? _spSel(r, "gz", "Its cylinders stand in", [["", "Automatic: the power room"]].concat(to, [["in", "This room"]])) : ""}</div>
      ${r.gas ? `<div class="dw-note">With it come detectors in two zones, nozzles, the release panel, manual release, abort switch, sounders, the sign over the door and a relief vent.${I && I.cyl ? ` ${dwRound(I.cyl.W, 1)} kg for this room: ${I.cyl.n} cylinder${I.cyl.n === 1 ? "" : "s"} of ${dwRound(I.cyl.L, 0)} L.` : ""}</div>` : ""}`, r.gas ? (DW_GS_AGENT[r.gas] || {}).lb : "no gas"));
  }
  P.push(_spPart("sv", `<div class="dw-tgs col">${_spCk(r, "lit", "Lights, emergency light and exit sign")}${/^(dc|mmr|pw)$/.test(r.k) ? _spCk(r, "tray", "Cable trays over the equipment") + _spCk(r, "cam", "Cameras") : ""}${r.k === "dc" ? _spCk(r, "env", "Temperature, humidity and water sensors") : ""}${tp ? "" : _spCk(r, "acs", "Door sets with access control on its doors")}</div>`, ""));
  return P.filter(Boolean).join("");
}
function spPowerPart(r, I, A){
  const E = window._spE, tp = E.mode === "tp", sp = E.sp, src = sp.src;
  if(r.k === "dc" || r.k === "mmr"){
    if(!tp){ const O = _dwmBoardOpts(_dwE.d, null, "— not fed").filter(q => !q[0] || /^(dc_ups|dc_pdu|pw_mdb|pw_smdb|pw_db|dc_sts)$/.test((_dwE.d.items.find(x => x.id === q[0]) || {}).k)); return _spPart("pw", `<div class="dw-grid2">${_spSel(r, "b1", "Feed 1 from", O)}${_spSel(r, "b2", "Feed 2 from", O)}</div><div class="dw-note">Boards of a power room show here once it is fitted out.</div>`, ""); }
    const P = A.filter(q => q.k === "pw"), one = f => { const q = r[f] || {}, s = q.s === "" || q.s == null ? "" : Number(q.s), at = s === "" ? [] : P.filter(x => spSrcOf(sp, x).includes(s)); return _spSel(r, f + ".s", f === "f1" ? "Feed 1" : "Feed 2", (f === "f2" ? [["", "None, one feed only"]] : []).concat(src.map((z, i) => [i, z.nm]))) + (P.length > 1 && s !== "" ? _spSel(r, f + ".p", "From", [["", "The nearest power room"]].concat(at.map(x => [x.id, spName(sp, x)]))) : `<span></span>`); };
    const none = P.length ? ["f1", "f2"].filter(f => r[f] && r[f].s !== "" && r[f].s != null && !spPwOf(sp, r, f)).map(f => src[r[f].s].nm) : [];
    return _spPart("pw", `<div class="dw-grid2">${one("f1")}${one("f2")}${P.length ? _spSel(r, "rpp", "Boards that feed its racks stand in", [["pw", "The power room"], ["dc", "This room"]], "w") : ""}</div>
      ${!P.length ? `<div class="dw-note">There is no power room: its racks are not fed from a board yet.</div>` : ""}${none.length ? `<div class="dw-note tp-bad">No power room holds ${_spEsc(none.join(" or "))}.</div>` : ""}<div class="dw-note">A single rack can be fed another way afterwards: ⋯ › Feeds of the racks.</div>`,
      ["f1", "f2"].map(f => r[f] && r[f].s !== "" && r[f].s != null ? src[r[f].s].nm : "").filter(Boolean).join(" + ") || "not fed");
  }
  if(r.k === "pw"){
    const own = spSrcOf(sp, r), O = DW_MODEL.pw_batt.ops.map(o => [o.id, o.lb]);
    return _spPart("pw", `<div class="dcp-src">${src.map((z, i) => `<label class="dw-tg"><input type="checkbox" ${own.includes(i) ? "checked" : ""} onchange="spSrcIn(${i},this.checked)"><span><i style="background:${z.c}"></i>${_spEsc(z.nm)}</span></label>`).join("")}</div>
      <div class="dw-grid2">${tp ? "" : _spIn(r, "load", "Load of the racks it feeds", "0", "kW")}${_spSel(r, "ups", "UPS", [[0, "Automatic"]].concat(DW_MODEL.dc_ups.ops.map(o => [o.kva, o.lb])))}${_spIn(r, "un", "UPS for each source", "Automatic")}
      ${_spIn(r, "bat", "Battery cabinets for each UPS", "0")}${_spSel(r, "bz", "Battery cabinet", O)}${_spSel(r, "ms", "Main board", [["", "Automatic"]].concat(DW_MODEL.pw_mdb.ops.map((o, i) => [i + 1, o.lb])))}</div>
      <div class="dw-note">For each source: a main board, a UPS with its batteries and one board for each data centre. Automatic UPS: the smallest that carries every rack it feeds at 80 %, also when the other source is lost.</div>`,
      I && I.ups && I.ups.length ? I.ups.join(" · ") : own.map(i => src[i].nm).join(" + "));
  }
  if(r.k === "gen" || r.k === "tx") return _spPart("pw", `<div class="dw-grid2">${_spSel(r, "kva", "Rating of each", [["", "Automatic"]].concat(DW_MODEL[r.k === "gen" ? "pw_gen" : "pw_tx"].ops.map(o => [o.kva, o.lb])))}</div><div class="dw-note">One for each source, ${r.k === "gen" ? "second supply of its main boards" : "supply of its main boards"}.</div>`, "");
  if(r.k === "bat") return _spPart("pw", `<div class="dw-grid2">${_spSel(r, "bz", "Battery cabinet", DW_MODEL.pw_batt.ops.map(o => [o.id, o.lb]), "w")}</div><div class="dw-note">The batteries of every UPS stand here. How many: on the card of the power room.</div>`, "");
  return "";
}

// ── The window of a building ────────────────────────────────────────────────
function spWinStart(S){
  if(!S.sp){ S.sp = spNew(2, 1); S.L = S.W = null; }
  const E = window._spE; if(!E || E.mode !== "tp" || E.sp !== S.sp) window._spE = {mode:"tp", sp:S.sp, sel:spAll(S.sp)[0].id, open:E && E.open || {arch:true}, info:{}}; return window._spE;
}
function spWinHTML(S){ spWinStart(S); return `<div class="dcp" id="spBox">${spBoxHTML(S)}</div>`; }
function spBoxHTML(S){
  const E = window._spE, sp = E.sp, A = spAll(sp), cur = spCur(), nd = A.filter(r => r.k === "dc").length, np = A.filter(r => r.k === "pw").length; if(cur) E.sel = cur.id;
  const stp = (k, lb, n) => `<div class="tp-stp"><span>${lb}</span><div><button type="button" aria-label="Fewer" onclick="spStep('${k}',-1)">−</button><b>${n}</b><button type="button" aria-label="More" onclick="spStep('${k}',1)">+</button></div></div>`;
  const line = (q, i) => `${sp.rows.length > 1 ? `<div class="dcp-rl">${i ? "Back row" : "Front row"}</div>` : ""}<div class="dcp-row" role="group" aria-label="Rooms, from left to right">${q.R.map(r => `<button type="button" class="${r.id === E.sel ? "on" : ""}" style="flex-grow:${Math.max(1, Math.round((r.w || SP_K[r.k].w) * 2))};--c:${SP_K[r.k].c}" onclick="spGo(${jsArg(r.id)})"><i aria-hidden="true">${SP_K[r.k].ic}</i><b>${_spEsc(spName(sp, r))}</b><u id="spw_${r.id}">${E.info[r.id] && E.info[r.id].w ? dwRound(E.info[r.id].w, 2) + " m" : ""}</u></button>`).join("")}<button type="button" class="dcp-add" aria-label="Add a room" onclick="spAddAsk(${i})">+</button></div>`;
  const row = cur ? sp.rows.findIndex(q => q.R.includes(cur)) : 0, at = cur ? sp.rows[row].R.indexOf(cur) : 0;
  return `<div class="tp-fl">${stp("dc", "Data centres", nd)}${stp("pw", "Power rooms", np)}</div>
    ${sp.rows.map(line).join("")}
    ${cur ? `<div class="dcp-card"><div class="dcp-h"><input type="text" maxlength="40" aria-label="Name of the room" value="${_spEsc(cur.nm)}" placeholder="${_spEsc(spName(sp, Object.assign(cur, {nm:cur.nm})))}" oninput="spName_(this.value)" onchange="spTyped()"><select aria-label="What it is" onchange="spKind(this.value)">${SP_K_ORDER.map(k => `<option value="${k}" ${k === cur.k ? "selected" : ""}>${SP_K[k].lb}</option>`).join("")}</select></div>
      <div class="dcp-b"><button type="button" class="btn btn-sm btn-secondary" ${at ? "" : "disabled"} onclick="spMove(-1)">← Move</button><button type="button" class="btn btn-sm btn-secondary" ${at < sp.rows[row].R.length - 1 ? "" : "disabled"} onclick="spMove(1)">Move →</button>${sp.rows.length > 1 ? `<button type="button" class="btn btn-sm btn-secondary" onclick="spOther()">${row ? "↓ Front row" : "↑ Back row"}</button>` : ""}<button type="button" class="btn btn-sm btn-secondary" onclick="spDup()">Copy</button><button type="button" class="btn btn-sm btn-danger" ${A.length > 1 ? "" : "disabled"} onclick="spDel()">Delete</button></div>
      ${spCard(cur)}</div>` : ""}
    <div id="spMiss">${spMissHTML(E.miss)}</div>
    <details class="dcp-p dcp-all" ${E.open.all ? "open" : ""} ontoggle="window._spE.open.all=this.open"><summary><b>The building</b><em id="spTot">${E.tot || ""}</em></summary>
      <div class="dw-sh">Power sources</div>${sp.src.map((z, i) => `<div class="dcp-s"><input type="color" aria-label="Colour" value="${z.c}" onchange="spSrc(${i},'c',this.value)"><input type="text" maxlength="30" aria-label="Name of the source" value="${_spEsc(z.nm)}" oninput="spSrc(${i},'nm',this.value)" onchange="spTyped()">${sp.src.length > 1 ? `<button type="button" class="dw-x sm" aria-label="Remove the source" onclick="spSrcDel(${i})">✕</button>` : ""}</div>`).join("")}
      ${sp.src.length < 6 ? `<button type="button" class="btn btn-sm btn-secondary" onclick="spSrcAdd()">+ Source</button>` : ""}
      <div class="dw-sh" style="margin-top:12px">Rows and corridor</div><div class="dw-tgs"><label class="dw-tg"><input type="checkbox" ${sp.rows.length > 1 ? "checked" : ""} ${S && S.nf > 1 ? "disabled" : ""} onchange="spRows(this.checked)"><span>A second row of rooms behind a corridor</span></label>${sp.rows.length < 2 ? `<label class="dw-tg"><input type="checkbox" ${sp.cor.on ? "checked" : ""} onchange="spG('cor.on',this.checked?1:0,1)"><span>A corridor behind the rooms</span></label>` : ""}</div>
      <div class="dw-grid2">${sp.cor.on ? `<label class="dw-f"><span>Corridor width (m)</span><input type="text" inputmode="decimal" value="${_spEsc(sp.cor.w)}" oninput="spNum('cor.w',this.value,1)"></label>` : ""}
        <label class="dw-f"><span>Outside walls</span><select onchange="spG('ext',{ty:this.value,t:DW_WALL[this.value].t},1)">${SP_WALLS.ext.map(k => `<option value="${k}" ${k === sp.ext.ty ? "selected" : ""}>${DW_WALL[k].lb}</option>`).join("")}</select></label><label class="dw-f"><span>Their thickness (m)</span><input type="text" inputmode="decimal" value="${_spEsc(sp.ext.t)}" oninput="spNum('ext.t',this.value,1)"></label>
        <label class="dw-f"><span>Walls between rooms</span><select onchange="spG('wi',{ty:this.value,t:DW_WALL[this.value].t},1)">${SP_WALLS.wi.map(k => `<option value="${k}" ${k === sp.wi.ty ? "selected" : ""}>${DW_WALL[k].lb}</option>`).join("")}</select></label><label class="dw-f"><span>Their thickness (m)</span><input type="text" inputmode="decimal" value="${_spEsc(sp.wi.t)}" oninput="spNum('wi.t',this.value,1)"></label>
        ${S && S.nf > 1 ? `<label class="dw-f w"><span>The floors above are</span><select onchange="spG('up',this.value)">${Object.keys(SP_UP).map(k => `<option value="${k}" ${k === sp.up ? "selected" : ""}>${SP_UP[k]}</option>`).join("")}</select></label>` : ""}
        <label class="dw-f"><span>Outside length (m)</span><input type="text" inputmode="decimal" id="spL" value="${S && S.L ? _spEsc(S.L) : ""}" placeholder="${_spEsc(E.L || "")}" oninput="dwTpSet('L',this.value)"></label><label class="dw-f"><span>Outside width (m)</span><input type="text" inputmode="decimal" id="spW" value="${S && S.W ? _spEsc(S.W) : ""}" placeholder="${_spEsc(E.W || "")}" oninput="dwTpSet('W',this.value)"></label></div>
      <div class="dw-note">Left empty, the rooms make the size of the building. With a length typed, rooms that have no width of their own share what is left.</div></details>`;
}
function spDraw(){ const E = window._spE; if(!E) return; const b = document.getElementById("spBox"); if(!b) return; const k = b.querySelectorAll(".dcp-row"), x = [...k].map(q => q.scrollLeft); b.innerHTML = E.mode === "room" ? spRoomHTML() : spBoxHTML(window._dwTp); b.querySelectorAll(".dcp-row").forEach((q, i) => { q.scrollLeft = x[i] || 0; }); }
function spSoon(){ if(window._spE && window._spE.mode === "tp") _dwTpSoon(); }
// What the plan came to, once it is drawn: numbers on the cards, and what had no place
function spAfter(d, o){
  const E = window._spE, L = window._spLast; if(!E || E.mode !== "tp") return; E.info = {}; E.L = o.L; E.W = o.W; E.D = o.sp.rows.map(q => dwRound(q._D, 2)); spAll(o.sp).forEach(r => { E.info[r.id] = {w:r._w}; });
  if(L) Object.keys(L.info || {}).forEach(id => { const I = L.info[id], q = E.info[id]; if(!q) return; if(I.racks && I.plan){ q.racks = I.racks.length; q.rowN = I.plan.rows.length; q.kw = I.kw; q.cools = I.cools.length; q.ck = I.ck; } if(I.cyl) q.cyl = I.cyl; if(I.boards) q.ups = I.boards.flatMap(b => b.ups.map(u => `${u.p.kva} kVA`)); });
  const tot = Object.values(E.info).reduce((a, q) => [a[0] + (q.racks || 0), a[1] + (q.kw || 0)], [0, 0]); E.tot = `${o.L} × ${o.W} m`; E.racks = tot[0]; E.kw = tot[1];
  Object.keys(E.info).forEach(id => { const e = document.getElementById("spw_" + id); if(e) e.textContent = dwRound(E.info[id].w, 2) + " m"; }); const t = document.getElementById("spTot"); if(t) t.textContent = E.tot; [["spL", E.L], ["spW", E.W]].forEach(([i, v]) => { const e = document.getElementById(i); if(e) e.placeholder = v; });
  const m = document.getElementById("spMiss"), by = {}; (L && L.miss || []).forEach(([a, b]) => { (by[a] = by[a] || []).push(b); }); E.miss = by; if(m) m.innerHTML = spMissHTML(by); const c = spCur(), k = c && JSON.stringify([c.id, E.info[c.id]]); if(k !== E.key){ E.key = k; const a = document.activeElement, b = document.getElementById("spBox"); if(!(a && b && b.contains(a) && /^(INPUT|SELECT)$/.test(a.tagName))) spDraw(); }
}
function spMissHTML(by){      // what found no place, and ("!" in front) what goes past a maker's figure
  const K = Object.keys(by || {}), part = (f, lb, end) => { const L = K.map(k => [k, by[k].filter(f)]).filter(q => q[1].length); return L.length ? `<b>${lb}</b>${L.map(([k, q]) => `<div><i>${_spEsc(k)}:</i> ${_spEsc(q.slice(0, 6).map(z => z.replace(/^!/, "")).join(", "))}${q.length > 6 ? ` and ${q.length - 6} more` : ""}</div>`).join("")}${end}` : ""; };
  const h = part(q => q[0] !== "!", "No place for", "<em>Make the room larger, or ask for less in it.</em>") + part(q => q[0] === "!", "To check", ""); return h ? `<div class="dcp-miss">${h}</div>` : "";
}

// ── What the fields do ──────────────────────────────────────────────────────
window.spGo = function(id){ const E = window._spE; if(!E) return; E.sel = id; spDraw(); };
window.spStep = function(k, n){ const E = window._spE; if(!E) return; const c = {dc:0, pw:0}; spAll(E.sp).forEach(r => { if(c[r.k] != null) c[r.k]++; }); c[k] = Math.max(k === "dc" ? 1 : 0, Math.min(12, c[k] + n)); spCount(E.sp, c.dc, c.pw); if(!spAll(E.sp).some(r => r.id === E.sel)) E.sel = spAll(E.sp)[0].id; spDraw(); spSoon(); };
window.spMove = function(n){ const E = window._spE, r = spCur(), q = E && E.sp.rows.find(z => z.R.includes(r)); if(!q) return; const i = q.R.indexOf(r), j = i + n; if(j < 0 || j >= q.R.length) return; q.R.splice(i, 1); q.R.splice(j, 0, r); spDraw(); spSoon(); };
window.spOther = function(){ const E = window._spE, r = spCur(), i = E.sp.rows.findIndex(z => z.R.includes(r)); if(E.sp.rows.length < 2 || E.sp.rows[i].R.length < 2 && !i) return toast("The front row needs a room"); E.sp.rows[i].R.splice(E.sp.rows[i].R.indexOf(r), 1); E.sp.rows[1 - i].R.push(r); spDraw(); spSoon(); };
window.spDup = function(){ const E = window._spE, r = spCur(), q = E.sp.rows.find(z => z.R.includes(r)); if(q.R.length >= 24) return toast("A row holds up to 24 rooms"); const c = JSON.parse(JSON.stringify(r)); c.id = _spId("s"); c.nm = ""; q.R.splice(q.R.indexOf(r) + 1, 0, c); E.sel = c.id; spDraw(); spSoon(); };
window.spDel = function(){ const E = window._spE, r = spCur(), q = E.sp.rows.find(z => z.R.includes(r)), A = spAll(E.sp); if(A.length < 2) return; const i = q.R.indexOf(r); if(q === E.sp.rows[0] && q.R.length < 2) return toast("The front row needs a room"); q.R.splice(i, 1); E.sel = (q.R[Math.min(i, q.R.length - 1)] || spAll(E.sp)[0]).id; spNorm(E.sp); spDraw(); spSoon(); };
window.spAddAsk = async function(i){ const E = window._spE; if(!E) return; const v = await uiChoose("Add a room", SP_K_ORDER.map(k => ({v:k, label:`${SP_K[k].ic} ${SP_K[k].lb}`})), {title:"Which room?"}); if(!v || window._spE !== E || !SP_K[v]) return; if(E.sp.rows[i].R.length >= 24) return toast("A row holds up to 24 rooms"); const r = spRoom(v); E.sp.rows[i].R.push(r); E.sel = r.id; spDraw(); spSoon(); };
window.spKind = function(k){ const E = window._spE, r = spCur(); if(!r || !SP_K[k]) return; const n = spRoom(k, {id:r.id, nm:r.nm, w:r.w}); if(E.mode === "room"){ E.S = Object.assign(n, {acs:r.acs}); spDraw(); return; } const q = E.sp.rows.find(z => z.R.includes(r)); q.R[q.R.indexOf(r)] = n; spNorm(E.sp); spDraw(); spSoon(); };
window.spName_ = function(v){ const r = spCur(); if(r) r.nm = String(v || "").slice(0, 40); spSoon(); };
window.spTyped = function(){ const E = window._spE; if(E) E.key = ""; spSoon(); setTimeout(() => { const a = document.activeElement, b = document.getElementById("spBox"); if(b && !(a && b.contains(a) && /^(INPUT|SELECT)$/.test(a.tagName))) spDraw(); }, 220); };
window.spNum = function(f, v, all){ const E = window._spE, o = all ? E.sp : spCur(); if(!o) return; const n = _tpNum(v); _spPut(o, f, String(v).trim() === "" || n == null ? null : n); spSoon(); };
window.spPick = function(f, v, raw){ const o = spCur(); if(!o) return; _spPut(o, f, raw || v === "" ? v : isFinite(Number(v)) ? Number(v) : v); if(/^f[12]\.s$/.test(f)) _spPut(o, f.slice(0, 2) + ".p", ""); if(f === "cool") o.cu = ""; if(f === "mo" && typeof dmPicked === "function") dmPicked(o); spDraw(); spSoon(); };
window.spTick = function(f, on){ const o = spCur(); if(!o) return; _spPut(o, f, on ? 1 : 0); spDraw(); spSoon(); };
window.spG = function(f, v, draw){ const E = window._spE; if(!E) return; _spPut(E.sp, f, v); if(draw) spDraw(); spSoon(); };
window.spRows = function(on){ const E = window._spE, sp = E && E.sp; if(!sp) return; if(on && sp.rows.length < 2) sp.rows.push({D:null, R:[spRoom("noc"), spRoom("sto"), spRoom("wc")]}); else if(!on && sp.rows.length > 1){ sp.rows[0].R.push(...sp.rows.pop().R); } spNorm(sp); spDraw(); spSoon(); };
window.spDoorAdd = function(){ const r = spCur(); if(!r || r.dr.length >= 6) return; r.dr.push({at:"", w:1.0, st:"single", ou:1, ac:0}); spDraw(); spSoon(); };
window.spDoorDel = function(i){ const r = spCur(); if(!r) return; r.dr.splice(i, 1); spDraw(); spSoon(); };
window.spSrcIn = function(i, on){ const E = window._spE, r = spCur(); if(!r) return; let L = spSrcOf(E.sp, r).filter(x => x !== i); if(on) L.push(i); if(!L.length) return spDraw(), toast("A power room holds one source at least"); r.src = L.sort(); spDraw(); spSoon(); };
window.spSrc = function(i, f, v){ const E = window._spE, z = E && E.sp.src[i]; if(!z) return; z[f] = f === "nm" ? String(v || "").slice(0, 30) : v; if(f === "c") spDraw(); spSoon(); };
window.spSrcAdd = function(){ const E = window._spE, n = E.sp.src.length; if(n >= 6) return; const ids = E.sp.src.map(q => q.id), id = "abcdef".split("").map(c => "s" + c).find(q => !ids.includes(q)), k = SP_SRC.findIndex(q => !E.sp.src.some(z => z.nm === q[0])); E.sp.src.push({id, nm:SP_SRC[Math.max(0, k)][0], c:SP_SRC[Math.max(0, k)][1]}); spDraw(); spSoon(); };
window.spSrcDel = function(i){ const E = window._spE; if(E.sp.src.length < 2) return; E.sp.src.splice(i, 1); const fix = v => v === "" || v == null ? v : Number(v) === i ? "" : Number(v) > i ? Number(v) - 1 : Number(v); spAll(E.sp).forEach(r => { ["f1", "f2"].forEach(f => { if(r[f]) r[f].s = fix(r[f].s); }); if(r.f1 && r.f1.s === ""){ r.f1.s = 0; if(r.f2 && r.f2.s === 0) r.f2.s = ""; } if(r.src){ r.src = r.src.map(fix).filter(v => v !== ""); if(!r.src.length) r.src = null; } }); spNorm(E.sp); spDraw(); spSoon(); };

// More than one floor: a corridor and a back row, where the stairs and the lifts stand
{ const s0 = window.dwTpStep; window.dwTpStep = function(k, n){ s0(k, n); const S = window._dwTp; if(k !== "nf" || !S || DW_TPL[S.ty].plan !== "suite" || !S.sp) return; if(S.nf > 1 && S.sp.rows.length < 2){ S.sp.rows.push({D:null, R:[spRoom("noc"), spRoom("sto")]}); spNorm(S.sp); } spDraw(); }; }

// ════════════════════════════════════════════════════════════════════════════
//  A ROOM THAT IS DRAWN
// ════════════════════════════════════════════════════════════════════════════
// What a room was fitted out with, or what one of that name would start with
function spOfRoom(d, r){
  const n = String(r.nm || "").toLowerCase(), k = SP_K[r.use] ? r.use : /batter/.test(n) ? "bat" : /power|elec|ups|lv room|switchgear/.test(n) ? "pw" : /gas|fm-?200|cylinder/.test(n) ? "gas" : /mmr|meet-me|telecom|mdf|comms/.test(n) ? "mmr" : "dc", S = spRoom(k), F = r.fo && r.fo.k === k ? r.fo : null;
  if(!F && Number(r.h) > 0) S.hc = Number(r.h); if(!F){ S.cl = r.cl || ""; if(r.cm) S.clm = r.cm.join("x"); if(r.cs) S.cs = r.cs; } const rf = (d.zones || []).find(z => z.t === "rf" && !z.fo && _dwInPoly(Number(r.x), Number(r.y), z.pts || [])); if(rf){ S.rf = Number(rf.fh) || 600; S.own = 1; } S.acs = 0; S.b1 = S.b2 = ""; return Object.assign(S, F ? JSON.parse(JSON.stringify(F)) : null, {id:"room", dr:[]});
}
window.spRoomOpen = function(id){
  const E = _dwE, d = E && E.d, r = d && (d.rooms || []).find(q => q.id === id); if(!r || !E.canEdit) return; const u = dwUpm(d), q = u && dwRoomInfo(d).get(id); if(!u) return toast("Set the scale of the drawing first"); if(!q || !q.poly) return toast("The walls of this room are not closed");
  const G = spGeo(d, r, q.poly); if(!G) return toast("This room is too small"); const sp = {src:(d.psrc && d.psrc.length ? d.psrc : SP_SRC.slice(0, 2).map((z, i) => ({id:"s" + "ab"[i], nm:z[0], c:z[1]}))).map(z => Object.assign({}, z)), rows:[{R:[]}], cor:{}, ext:{}, wi:{}};
  window._spE = {mode:"room", sp, r, S:spOfRoom(d, r), open:{rk:true, pw:true}, info:{}, had:(d.items || []).filter(it => it.fo === id).length}; const w = window._spE; if(w.S.k === "pw" && !w.S.load) w.S.load = dwRound((d.items || []).filter(it => (dwKind(it.k) || {}).rack && !it.p.db).reduce((a, it) => a + dwMepLoadW(it), 0) / 1000, 1) || null;
  if(w.S.k === "dc" && !w.S.b1){ const B = spFeedGuess(d); w.S.b1 = B[0]; w.S.b2 = B[1]; }
  dwSheet(`${dwSheetHead("Fit out " + (r.nm || "this room"), `${dwRound(G.w, 2)} × ${dwRound(G.h, 2)} m inside`)}<div class="dw-body"><div class="dcp" id="spBox">${spRoomHTML()}</div></div><div class="dw-ft"><button class="btn btn-secondary" onclick="dwSheetClose()">Cancel</button><button class="btn btn-primary" onclick="spRoomGo()">Put it in</button></div>`, {sticky:true, wide:true});
};
function spRoomHTML(){ const E = window._spE, S = E.S; return `<label class="dw-lbl">What it is</label><select onchange="spKind(this.value)" aria-label="What it is">${["dc", "pw", "mmr", "bat", "gas"].map(k => `<option value="${k}" ${k === S.k ? "selected" : ""}>${SP_K[k].lb}</option>`).join("")}</select><div class="dw-note">${SP_K[S.k].d}.</div><div class="dcp-card">${spCard(S)}</div>${E.had ? `<div class="dw-note">${E.had} devices that were put in here before are taken out first. What was placed by hand stays.</div>` : ""}`; }
// The boards that feed racks: one for each source, so that a new row gets both
function spFeedGuess(d){ const M = dwMepModel(d), top = B => { let q = B, n = 0; while(q && n++ < 20){ const f = (q.it.p || {}).fed; if(!f || !M.by[f]) break; q = M.by[f]; } return q ? (q.it.p || {}).src || q.id : ""; }, L = M.list.filter(B => B.it.k === "dc_pdu"), U = L.length ? L : M.list.filter(B => B.it.k === "dc_ups"); if(!U.length) return ["", ""]; const a = U[0], b = U.find(B => top(B) !== top(a)); return [a.id, b ? b.id : ""]; }
// Takes out what an earlier fitting out put into a room
function spClear(d, id){ const gone = new Set((d.items || []).filter(it => it.fo === id).map(it => it.id)); d.items = (d.items || []).filter(it => !gone.has(it.id)); ["trays", "zones", "cables"].forEach(k => { if(d[k]) d[k] = d[k].filter(q => q.fo !== id && !(k === "cables" && (gone.has(q.from) && gone.has(q.to)))); }); (d.opens || []).forEach(o => { if(o.acs && gone.has(o.acs)) delete o.acs; }); d.items.forEach(it => { const p = it.p || {}; ["db", "db2", "fed", "fed2", "bu"].forEach(f => { if(gone.has(p[f])) delete p[f]; }); }); return gone.size; }
function spFitRoom(d, r, S, src){
  const lv = d.lvl || (d.bld && d.bld.lb) || "GF"; spClear(d, r.id); d.psrc = d.psrc && d.psrc.length ? d.psrc : (src || []).map(z => Object.assign({}, z)); r.use = S.k; r.h = Number(S.hc) || r.h; if(S.cl) r.cl = S.cl; else delete r.cl; ceOfPlan(r, S); r.fo = spKeep(S); delete r.fo.own;
  const G = spGeo(d, r); if(!G) return null; const B = spBuilder(d, lv); B.room = r.id; const hs = typeof dwBldHt === "function" ? dwBldHt(d) - (typeof dwBldSlab === "function" ? dwBldSlab(d) : 0.25) : 3; if(S.acs) G.doors.forEach(q => { if(!q.o.acs) q.o._ac = 1; }); if(S.own) S = Object.assign({}, S, {rf:0});
  const same = (d.rooms || []).filter(q => q.use === "dc" || q.use === "mmr"), no = Math.max(1, same.indexOf(r) + 1), X = {no, hs, src:d.psrc, th:0.2, letter:i => { const m = /([A-Za-z0-9])\s*$/.exec((d.psrc[i] || {}).nm || ""); return m ? m[1].toUpperCase() : "ABCDEF"[i]; }}; let I = null;
  if(S.k === "dc" || S.k === "mmr"){
    if(S.own){ const z = (d.zones || []).find(z => z.t === "rf" && _dwInPoly(Number(r.x), Number(r.y), z.pts || [])); if(z) G.ways = dwAfWays(z, d).filter(q => !q.hid && !q.out).flatMap(q => _afSg(q).filter(s => !s.thr).map(s => { const p = dwAfBox(s, G.u, 0, s.ld + s.run).flat(), x = p.filter((_, i) => i % 2 === 0), y = p.filter((_, i) => i % 2); return [Math.min(...x) / G.u, Math.min(...y) / G.u, Math.max(...x) / G.u, Math.max(...y) / G.u]; })); }
    I = spFitDc(B, G, S, X); const on = id => d.items.some(it => it.id === id && dwMepIsPanel(it)) ? id : "", a = on(S.b1), b = on(S.b2); I.racks.forEach(it => { if(a) it.p.db = a; if(b && b !== a) it.p.db2 = b; }); const M = dwMepModel(d), root = id => { let q = M.by[id], n = 0; while(q && M.by[(q.it.p || {}).fed] && n++ < 20) q = M.by[q.it.p.fed]; return q ? q.id : ""; }, ra = root(a), rb = root(b); I.cools.forEach((it, k) => { const m = k % 2 && rb ? rb : ra; if(m) it.p.db = m; });
    if(I.gas) spCylsRoom(B, G, d, r, S, I);
  } else if(S.k === "pw"){
    const kw = Number(S.load) || 0; I = spFitPw(B, G, S, spSrcOf({src:d.psrc, rows:[{R:[S]}]}, S).map(s => ({s, dcs:[{id:"x", no:1, kw}], cool:0})), X); I.boards.forEach(b => { b.ups.forEach(U => { if(b.mdb) U.p.fed = b.mdb.id; }); b.bat.forEach(([it, j]) => { if(b.ups[j]) it.p.bu = b.ups[j].id; }); const P = b.pdu.x, U = b.ups[0] || b.mdb; if(P && U) P.p.fed = U.id; }); if(I.gas) spCylsRoom(B, G, d, r, S, I);
  } else if(S.k === "bat"){
    const ups = d.items.filter(it => it.k === "dc_ups"), Z = dwMdSize({k:"pw_batt", p:{sz:S.bz}}), W = spWallPlan(G, ups.map(U => ({k:"pw_batt", p:{sz:S.bz || "vc8", bu:U.id}, W:Z.W, D:Z.D, back:0, front:1000, pref:G.h >= G.w ? ["w", "e", "n", "s"] : ["s", "n", "w", "e"], tag:U.tag.replace("UPS", "BAT") + "a"}))); W.out.forEach(h => B.add(h.q.k, h.x, h.y, h.a, h.q.p, h.q.tag)); W.miss.forEach(q => B.miss.push([r.nm, q.tag])); if(!ups.length) B.miss.push([r.nm, "batteries: there is no UPS on this drawing yet"]); if(S.lit) spLights(B, G, S, null, {}); spSafe(B, G, S, {cools:[]}, null); I = {};
  } else { dwGsRooms(d).forEach(z => { const C = dwGsCalc(z, d), n = Math.max(0, C.ncyl - C.cylDrawn), w = (dwMdSize({k:"sup_cyl", p:{}}) || {W:400}).W; const W = spWallPlan(spGeo(d, r), Array.from({length:n}, () => ({k:"sup_cyl", p:{gz:z.id}, W:w, D:w, back:40, front:700, gap:0.06, pref:["n", "w", "e", "s"]}))); W.out.forEach(h => B.add("sup_cyl", h.x, h.y, h.a, h.q.p)); W.miss.forEach(() => B.miss.push([r.nm, "a gas cylinder"])); }); if(S.lit) spLights(B, G, S, null, {}); I = {}; }
  d.opens.forEach(o => { delete o._ac; }); dwMepPanels(d).forEach(it => { dwMepAutoCircuits(d, it.id); }); if(typeof dwArchSync === "function") dwArchSync(d); return {I, miss:B.miss, n:B.made.length};
}
function spCylsRoom(B, G, d, r, S, I){
  const C = dwGsCalc(I.gas, d), w = (dwMdSize({k:"sup_cyl", p:{}}) || {W:400}).W, to = S.gz === "in" ? r : S.gz && d.rooms.find(q => q.id === S.gz) || d.rooms.find(q => q.use === "gas") || d.rooms.find(q => q.use === "pw") || r, G2 = spGeo(d, to); if(!G2) return; if(to === r && G.ways) G2.ways = G.ways; const V = G2.h >= G2.w ? ["n", "s", "e", "w"] : ["e", "w", "n", "s"];
  const W = spWallPlan(G2, Array.from({length:C.ncyl}, () => ({k:"sup_cyl", p:{gz:I.gas.id}, W:w, D:w, back:40, front:600, gap:0.06, pref:V}))); W.out.forEach(h => B.add("sup_cyl", h.x, h.y, h.a, h.q.p)); W.miss.forEach(() => B.miss.push([to.nm, "a gas cylinder"])); spPipes(B, I.gas);
}
window.spRoomGo = function(){
  const w = window._spE, E = _dwE; if(!w || w.mode !== "room" || !E || !E.canEdit) return; const d = E.d, r = d.rooms.find(q => q.id === w.r.id); if(!r) return dwSheetClose(); dwEdBegin(); let R = null; try{ R = spFitRoom(d, r, w.S, w.sp.src); }catch(e){ console.error(e); } dwSheetClose(); dwEdChanged(); dwEdPanel(); if(!R) return toast("This room could not be fitted out");
  if(R.miss.length) uiChoose(R.miss.slice(0, 12).map(q => `${q[0]}: ${q[1].replace(/^!/, "")}`).join("\n"), [{v:"ok", label:"OK", primary:true}], {title:R.miss.some(q => q[1][0] !== "!") ? "No place for all of it" : "To check"}); else saveToast(`${r.nm || "The room"}: ${R.n} devices put in ✓`);
};
{ const h0 = dwArchPropsHTML; dwArchPropsHTML = function(obj){ const h = h0(obj), E = _dwE; if(!E || !E.canEdit || !E.sel || E.sel.t !== "room" || !obj || !dwUpm(E.d)) return h; const b = `<div class="dw-sec dcp-in"><button type="button" class="btn btn-sm btn-primary" onclick="spRoomOpen(${jsArg(obj.id)})">${obj.fo ? "Fit it out again" : "Fit out this room"}</button><div class="dw-note">Racks, cooling, boards, UPS, batteries, gas and lights for a data centre, a power room, a telecom, battery or cylinder room.</div></div>`, i = h.lastIndexOf('<div class="dw-acts">'); return i > 0 ? h.slice(0, i) + b + h.slice(i) : h + b; }; }

Object.assign(window, {spCard, spWinHTML, spBoxHTML, spRoomHTML, spFitRoom, spOfRoom, spClear});
