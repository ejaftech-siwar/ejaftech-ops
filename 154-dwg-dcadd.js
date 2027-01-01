// Girêk — ELV Drawings (v382) · the Data Center section of "Add": racks by type, modular data centres by maker
// ═══════════════════════════════════════════════════════════════════════════
//  Most sites come with a finished plan, a PDF, a picture or a DWG, and the racks
//  are added on top of it. Under Add, Data Center offered one "Rack" and one
//  "Modular data centre", and what each one is could only be said in its panel,
//  once it stood there. Here the choice comes first and the tap on the plan last:
//   · Racks: the type with its size and height, what is in it, one or a row;
//     a rack tapped beside another one stands against it, fronts in line; a wall
//     cabinet and an outdoor box go to the wall;
//   · rows of racks with their aisles in a rectangle one marks, also where no
//     wall is drawn (the layout of 143 works in any rectangle);
//   · Modular: the models of 147 by maker, with their size and sheet;
//   · Cooling, power, safety: as before, with the unit to choose from.
//  What is placed is the same item as before, with its fields filled in: nothing
//  new is kept in a drawing. The choice itself is kept while the app is open.
// ═══════════════════════════════════════════════════════════════════════════
const DA_TAB = {rk:"Racks", mo:"Modular", ot:"Cooling and power"};
const DA_U = {floor:[24, 42, 45, 47, 48, 52], wall:[6, 9, 12, 15, 18], open2:[24, 42, 45], open4:[24, 42, 45, 48], out19:[12, 18, 24, 32, 42]};
const DA_KIT = {"":"Empty", net:"Network rack: patch panels and two switches", srv:"Example servers, for the picture"};
const DA_FACE = [[90, "↑"], [0, "→"], [270, "↓"], [180, "←"]];
const _da = {tab:"rk", rt:"floor", u:42, w:600, d:1000, h:0, kit:"", kw:"", how:"one", n:5, flip:0, a:90, cold:1.2, hot:1.0, cont:"cold", cool:"", nets:1, rd:1, br:"", mo:"", p:{}, sz:{}, at:null, dr:{drf:"mesh", drr:"mesh"}};      // dr (v384): the doors of what is placed next

// ── The choice ──────────────────────────────────────────────────────────────
// The fields of a rack as it was chosen
function daRack(){
  const T = DW_EN_TYPES[_da.rt], O = DW_EN_OUTDEF[_da.rt], p = {eq:[]}; if(_da.rt !== "floor") p.rt = _da.rt; if(O) Object.assign(p, O); else if(_da.rt === "wall") p.mount = "wall"; p.w = _da.w; p.d = _da.d;
  if(T.u19){ p.u = _da.u; if(_da.kit === "net"){ p.net = 1; p.eq = spNetEq(_da.u, 10); } else if(_da.kit === "srv") p.eq = spFillEq(_da.u); } else { p.hmm = _da.h || T.def.hmm; p.pl = []; if(p.mount === "pole"){ p.mount = "wall"; delete p.pole; } }
  if(RKD_T[_da.rt]) rkdTidy(rkdCopy(_da.dr, p)); const kw = Number(_da.kw); if(T.u19 && kw > 0){ p.kw = kw; const q = spPdu(kw); if(q){ p.pdua = q.kw; p.pdub = q.kw; if(q.ph) p.ph = "3"; } } return p;
}
function daSay(){ return dwEnSizeText({k:"dc_rack", p:daRack()}); }
function daPicked(){      // what the next tap places: the mode "place" of 28 with more said about it
  const E = _dwE; if(!E) return; _da.at = null; if(E.tmp && E.tmp.kind === "darea"){ E.tmp = null; dwEdRenderTmp(); }
  E.place = _da.tab === "rk" ? {k:"dc_rack", a:_da.a, da:"rk"} : _da.tab === "mo" ? (DM_M[_da.mo] ? {k:"dc_mod", a:_da.p.a || 0, da:"mo"} : null) : E.place && !E.place.da && (dwKind(E.place.k) || {}).sys === "dc" ? E.place : null;
  if(E.mode === "place"){ dwEdModeHint(); dwEdPanel(); }
}
window.daSet = function(k, v){
  const E = _dwE; if(!E || !E.canEdit) return; const num = x => { const n = parseFloat(_digitsAscii(String(x == null ? "" : x)).replace(",", ".")); return isFinite(n) ? n : 0; };
  if(k === "tab"){ if(!DA_TAB[v]) return; _da.tab = v; }
  else if(k === "rt"){ const T = DW_EN_TYPES[v]; if(!T) return; _da.rt = v; _da.w = T.def.w; _da.d = T.def.d; _da.h = T.def.hmm || 0; if(T.def.u) _da.u = T.def.u; if(!T.u19 || v === "wall" || v === "out19"){ _da.how = _da.how === "area" ? "one" : _da.how; if(!T.u19) _da.kit = ""; } const u = RKD_T[v] && RKD_T[v].u; _da.dr = u ? Object.assign({drf:u.f}, u.r ? {drr:u.r} : null) : {}; }
  else if(k === "size"){ const m = String(v).split("x").map(Number); if(m.length === 2){ _da.w = m[0]; _da.d = m[1]; } else if(m.length === 3){ _da.w = m[0]; _da.h = m[1]; _da.d = m[2]; } }
  else if(k === "w" || k === "d" || k === "h"){ const n = Math.round(num(v)); if(n >= 100 && n <= 5000) _da[k] = n; else toast("Enter a size between 100 and 5000 mm"); }
  else if(k === "u"){ const n = Math.round(num(v)); if(n >= 1 && n <= 60) _da.u = n; else toast("Enter a height from 1 to 60 U"); }
  else if(k === "kw"){ const n = num(v); _da.kw = n > 0 ? Math.min(200, n) : ""; }
  else if(k === "n") _da.n = Math.max(2, Math.min(40, Math.round(num(v)) || 2));
  else if(k === "nn") _da.n = Math.max(2, Math.min(40, _da.n + Number(v)));
  else if(k === "cold" || k === "hot"){ const n = num(v); if(n >= 0.5 && n <= 4) _da[k] = n; else toast("Enter a width between 0.5 and 4 m"); }
  else if(k === "nets") _da.nets = Math.max(0, Math.min(3, Math.round(num(v))));
  else if(k === "br"){ _da.br = v; if(v && _da.mo && DM_M[_da.mo].br !== v) _da.mo = ""; }
  else if(k === "mo"){ if(!DM_M[v]) return; _da.mo = v; _da.p = {a:_da.p.a || 0}; }
  else if(k === "p.cf"){ _da.p.cf = v; delete _da.p.nr; }
  else if(k === "p.nr"){ const n = Math.round(num(v)); if(n > 0) _da.p.nr = n; else delete _da.p.nr; }
  else if(k === "p.a") _da.p.a = Number(v) || 0;
  else if(k.slice(0, 3) === "sz."){ _da.sz[k.slice(3)] = v; }
  else if(/^dr[fr]s?$/.test(k)){ if(!RKD_T[_da.rt]) return; _da.dr[k] = v === "1" ? 1 : v; if(!v) delete _da.dr[k]; _da.dr = rkdCopy(rkdTidy(Object.assign({}, _da.dr, _da.rt === "floor" ? null : {rt:_da.rt})), {}); }
  else if(k === "a") _da.a = Number(v) || 0;
  else if(["how", "kit", "cont", "cool", "flip"].includes(k)) _da[k] = v;
  daPicked();
};

// ── Pictures of the choice ──────────────────────────────────────────────────
// A rack seen from the front, its height and width to one scale for all types
function daRackSVG(rt, px){
  const T = DW_EN_TYPES[rt], D = T.def, H = D.hmm || D.u * 44.45 + DW_EN_HADD[rt], W = D.w, k = 44 / 2100, h = Math.max(13, H * k), w = Math.max(10, W * k), x = (48 - w) / 2, y = 46 - h, L = [], r = (a, b, c, d, o) => L.push(`<rect x="${a.toFixed(1)}" y="${b.toFixed(1)}" width="${c.toFixed(1)}" height="${d.toFixed(1)}" ${o || ""}/>`), n = Math.max(2, Math.round(h / 5));
  if(rt === "open2" || rt === "open4"){ r(x, y, 1.6, h, 'fill="currentColor"'); r(x + w - 1.6, y, 1.6, h, 'fill="currentColor"'); r(x - 2, 44.6, w + 4, 1.4, 'fill="currentColor"'); if(rt === "open4"){ r(x + 2.6, y + 1.6, 1, h - 3, 'fill="currentColor" opacity=".45"'); r(x + w - 3.6, y + 1.6, 1, h - 3, 'fill="currentColor" opacity=".45"'); r(x, y, w, 1.4, 'fill="currentColor"'); } for(let i = 1; i < n; i += 2) r(x + 1.6, y + h * i / n, w - 3.2, 2.4, 'fill="currentColor" opacity=".3"'); }
  else if(rt === "box"){ r(x, y, w, h, 'rx="1" fill="none" stroke="currentColor" stroke-width="1.5"'); r(x - 1.5, y - 2, w + 3, 1.6, 'fill="currentColor"'); r(x + w - 3, y + h / 2 - 2, 1.4, 4, 'fill="currentColor"'); r(x + 2.4, y + h - 1, 1.6, 3, 'fill="currentColor"'); r(x + 5.4, y + h - 1, 1.6, 3, 'fill="currentColor"'); }
  else { r(x, y, w, h, 'rx="1" fill="none" stroke="currentColor" stroke-width="1.5"'); if(rt === "out19"){ r(x - 1.5, y - 2, w + 3, 1.8, 'fill="currentColor"'); for(let i = 0; i < 3; i++) r(x + 3, y + h - 8 + i * 2, w - 8, 0.9, 'fill="currentColor" opacity=".6"'); } else for(let i = 1; i < n; i++) r(x + 2.4, y + h * i / n - 1, w - 4.8, 1.3, 'fill="currentColor" opacity=".38"'); r(x + w - 2.6, y + h * 0.46, 1.1, Math.min(6, h * 0.3), 'fill="currentColor"'); if(rt === "wall") L.push(`<path d="M4 ${(y - 5).toFixed(1)}V46" stroke="currentColor" stroke-width="2.4" opacity=".5"/><path d="M4 ${(y + 2).toFixed(1)}H${x.toFixed(1)}" stroke="currentColor" stroke-width="1.2"/>`); }
  return `<svg viewBox="0 0 48 48" width="${px}" height="${px}" aria-hidden="true">${L.join("")}</svg>`;
}
// A model seen from above, as it will lie on the plan
function daModSVG(y, px){
  const k = Math.min(92 / y.L, 40 / y.W), X = v => (48 + v * k).toFixed(1), Y = v => (22 - v * k).toFixed(1), B = (cx, cy, w, d, a) => `<rect x="${X(cx - w / 2)}" y="${Y(cy + d / 2)}" width="${(w * k).toFixed(1)}" height="${(d * k).toFixed(1)}" ${a}/>`, C = {it:"#3E5C86", net:"#8A5A9E", cool:"#2E9BB5", ups:"#C98A2B", bat:"#7A8B3C", svc:"#8A94A0", gap:"#C9D0D8"}, L = [];
  L.push(B(0, 0, y.L, y.W, `fill="#8FA3BD" fill-opacity=".18" stroke="currentColor" stroke-opacity=".55" stroke-width=".8"`)); if(y.ai) L.push(`<rect x="${X(y.ai.x0)}" y="${Y(y.ai.y1)}" width="${((y.ai.x1 - y.ai.x0) * k).toFixed(1)}" height="${((y.ai.y1 - y.ai.y0) * k).toFixed(1)}" fill="${y.ai.hot ? "#E8846B" : "#6DB7F2"}" fill-opacity=".45"/>`);
  y.rows.forEach(r => r.cells.forEach(q => L.push(B(q.x, q.y, Math.max(1, q.w - 24), q.d, `fill="${C[q.r] || C.it}" rx=".6"`)))); return `<svg viewBox="0 0 96 44" width="${px}" height="${Math.round(px * 44 / 96)}" aria-hidden="true">${L.join("")}</svg>`;
}

// ── The section ─────────────────────────────────────────────────────────────
function daHTML(){
  const E = _dwE, u = dwUpm(E.d), chip = (k, v, t, on, x) => `<button type="button" class="${on ? "on" : ""}" aria-pressed="${!!on}" onclick="daSet('${k}',${jsArg(v)})"${x || ""}>${t}</button>`, chips = (k, cur, L) => `<div class="dw-chx">${L.map(q => chip(k, q[0], q[1], String(cur) === String(q[0]))).join("")}</div>`;
  const inp = (k, v, lb, ph) => `<label class="dw-f"><span>${lb}</span><input type="text" inputmode="decimal" autocomplete="off" value="${_dwEsc(v == null ? "" : v)}" placeholder="${_dwEsc(ph || "")}" onchange="daSet('${k}',this.value)"></label>`;
  const head = `<div class="da-tb" role="tablist">${Object.keys(DA_TAB).map(k => `<button type="button" role="tab" aria-selected="${_da.tab === k}" class="${_da.tab === k ? "on" : ""}" onclick="daSet('tab','${k}')">${DA_TAB[k]}</button>`).join("")}</div>`
    + (u ? "" : `<div class="da-sc"><span>The drawing has no scale yet, so a rack cannot have its real size. Tap two points a known distance apart.</span><button type="button" class="btn btn-sm btn-primary" onclick="dwSetMode('cal')">Set the scale</button></div>`);
  let h = "";
  if(_da.tab === "rk"){
    const T = DW_EN_TYPES[_da.rt], S = DW_EN_SIZES[_da.rt], cur = T.u19 ? `${_da.w}x${_da.d}` : `${_da.w}x${_da.h}x${_da.d}`, own = !S.some(s => s.join("x") === cur), row = T.u19 && _da.rt !== "wall" && _da.rt !== "out19", W = _da.n * _da.w / 1000;
    h = `<div class="da-ty">${Object.keys(DW_EN_TYPES).map(k => `<button type="button" class="${_da.rt === k ? "on" : ""}" aria-pressed="${_da.rt === k}" onclick="daSet('rt','${k}')">${daRackSVG(k, 46)}<span>${_dwEsc(DW_EN_TYPES[k].lb.replace(/ \((19"|mounting plate)\)$/, ""))}</span></button>`).join("")}</div>
      <div class="da-l">${T.u19 ? "Width × depth (mm)" : "Width × height × depth (mm)"}</div>${chips("size", cur, S.map(s => [s.join("x"), s.join(" × ")]))}
      ${T.u19 ? `<div class="da-l">Height</div>${chips("u", _da.u, DA_U[_da.rt].map(v => [v, v + "U"]))}` : ""}
      ${RKD_T[_da.rt] ? (D => rkdPickHTML(_da.rt, "f", D.f, "daSet", 0) + (D.r ? rkdPickHTML(_da.rt, "r", D.r, "daSet", 0) + (D.r.k === "cool" ? `<div class="dw-note">It is hung in place of the rear door and needs chilled water. Its depth and its kW are entered in the panel of the rack.</div>` : "") : ""))(rkdOf({k:"dc_rack", p:daRack()})) : ""}
      <details class="dcp-p"${own ? " open" : ""}><summary><b>Other sizes, load, contents</b><em>${[own ? daSay().split(" · ").pop() : "", _da.kw ? _da.kw + " kW" : "", _da.kit ? DA_KIT[_da.kit].split(":")[0] : ""].filter(Boolean).join(" · ")}</em></summary><div class="dw-grid2">${inp("w", _da.w, "Width (mm)")}${inp("d", _da.d, "Depth (mm)")}${T.u19 ? inp("u", _da.u, "Height (U)") + inp("kw", _da.kw, "Design load (kW)", "0") : inp("h", _da.h, "Height (mm)")}</div>${T.u19 ? `<label class="dw-f w"><span>In it</span><select onchange="daSet('kit',this.value)">${Object.keys(DA_KIT).map(k => `<option value="${k}" ${k === _da.kit ? "selected" : ""}>${DA_KIT[k]}</option>`).join("")}</select></label>` : ""}</details>
      <div class="da-l">How many</div>${chips("how", _da.how, [["one", "One"], ["row", "A row"]].concat(row ? [["area", "Rows in a space"]] : []))}
      ${_da.how === "row" ? `<div class="da-n"><div class="tp-stp"><span>Racks in the row</span><div><button type="button" aria-label="Fewer" onclick="daSet('nn',-1)">−</button><b>${_da.n}</b><button type="button" aria-label="More" onclick="daSet('nn',1)">+</button></div></div><button type="button" class="btn btn-sm btn-secondary" aria-pressed="${!!_da.flip}" onclick="daSet('flip',${_da.flip ? 0 : 1})">⇄ The other way</button></div><div class="dw-note">${dwFmtM(W)} m long, from the tap ${daWay()}.</div>` : ""}
      ${_da.how === "area" ? `<div class="dw-grid2">${inp("cold", _da.cold, "Cold aisle (m)")}${inp("hot", _da.hot, "Behind the racks (m)")}<label class="dw-f"><span>Cooling</span><select onchange="daSet('cool',this.value)"><option value="">None drawn</option><option value="row" ${_da.cool === "row" ? "selected" : ""}>In the rows, by the load</option></select></label><label class="dw-f"><span>Closed aisle</span><select onchange="daSet('cont',this.value)">${[["", "None"], ["cold", "Cold aisle"], ["hot", "Hot aisle"]].map(q => `<option value="${q[0]}" ${q[0] === _da.cont ? "selected" : ""}>${q[1]}</option>`).join("")}</select></label>${inp("nets", _da.nets, "Network racks in a row", "0")}</div>
        <div class="dw-note">Tap two opposite corners of the free space inside the room. The rows are laid the way that takes more racks, with room to walk round them; columns and what stands there already stay free.</div>` : `<div class="da-l">Fronts face</div>${chips("a", _da.a, DA_FACE)}<div class="dw-note">${_da.rt === "wall" || _da.rt === "box" ? "Near a wall it is fixed to it." : "Tapped beside a rack, it stands against it with the fronts in line."}</div>`}`;
  } else if(_da.tab === "mo"){
    const Br = [...new Set(Object.values(DM_M).map(m => m.br))], L = Object.keys(DM_M).filter(k => !_da.br || DM_M[k].br === _da.br), M = DM_M[_da.mo];
    h = `<div class="dw-chx">${chip("br", "", "All makers", !_da.br)}${Br.map(b => chip("br", b, _dwEsc(b), _da.br === b)).join("")}</div>
      <div class="da-mo">${L.map(k => { const m = DM_M[k], y = dmLay({p:Object.assign({mo:k}, k === _da.mo ? _da.p : null)}); return `<button type="button" class="${_da.mo === k ? "on" : ""}" aria-pressed="${_da.mo === k}" onclick="daSet('mo','${k}')">${daModSVG(y, 88)}<span><b>${_dwEsc(m.nm)}</b><em>${_dwEsc(m.own ? "Any maker" : m.br)} · ${DM_T[m.t].toLowerCase()}</em><i>${Math.round(y.L)} × ${Math.round(y.W)} × ${y.H} mm · ${y.c.n + y.c.nn} rack${y.c.n + y.c.nn === 1 ? "" : "s"}</i></span></button>`; }).join("")}</div>`;
    if(M){ const y = dmLay({p:Object.assign({mo:_da.mo}, _da.p)}); h += `<div class="da-l">${_dwEsc(dmName(M))}</div>${M.cf ? chips("p.cf", _da.p.cf || M.cf[0].id, M.cf.map(q => [q.id, _dwEsc(q.lb)])) : ""}<div class="dw-grid2">${M.max === 1 ? "" : inp("p.nr", _da.p.nr, "Racks for IT", y.c.n)}<label class="dw-f"><span>It lies</span><select onchange="daSet('p.a',this.value)"><option value="0">Along the plan</option><option value="90" ${_da.p.a === 90 ? "selected" : ""}>Across the plan</option></select></label></div>
      <div class="dw-note">${_dwEsc(dmSum(y))}. Cooling, UPS and the rest are in its panel once it stands.</div>${y.warn.length ? `<div class="dw-note tp-bad">${y.warn.map(_dwEsc).join(". ")}.</div>` : ""}<details class="dcp-p"><summary><b>What the maker's sheet says</b><em>${_dwEsc(M.br)}</em></summary>${dmSpec(M)}</details>`; }
  } else {
    const ks = Object.keys(DW_KINDS).filter(k => DW_KINDS[k].sys === "dc" && !DW_KINDS[k].hide && k !== "dc_rack" && k !== "dc_mod"), pk = E.place && !E.place.da ? E.place.k : "", O = pk && DW_MODEL[pk] && DW_MODEL[pk].ops;
    h = `<div class="dw-pal">${ks.map(k => `<button type="button" class="dw-sym${pk === k ? " on" : ""}" onclick="dwPick('${k}')">${dwSymIconSVG(k, 34)}<span>${_dwEsc(DW_KINDS[k].lb)}</span></button>`).join("")}</div>
      ${O && O.length > 1 ? `<div class="da-l">${_dwEsc(DW_KINDS[pk].lb)}: size</div>${chips("sz." + pk, _da.sz[pk] || "", [["", "Usual"]].concat(O.map(o => [o.id, _dwEsc(o.lb)])))}` : ""}`;
  }
  return head + `<div class="da-b">${h}</div>`;
}
// The way a row goes on from the tap, in words
function daDir(a){ const r = a * Math.PI / 180, s = _da.flip ? -1 : 1, v = [-Math.sin(r), Math.cos(r)], f = v[0] < -1e-6 || (Math.abs(v[0]) < 1e-6 && v[1] > 0) ? -s : s; return f; }      // to the right, else downwards; flipped, the other way
function daWay(){ const a = _da.a * Math.PI / 180, s = daDir(_da.a), v = [-Math.sin(a) * s, Math.cos(a) * s]; return Math.abs(v[0]) > Math.abs(v[1]) ? (v[0] > 0 ? "to the right" : "to the left") : v[1] > 0 ? "upwards" : "downwards"; }
{ const f0 = dwPaletteHTML; dwPaletteHTML = function(){
  const E = _dwE, sys = E.palSys || (E.place && dwKind(E.place.k) && dwKind(E.place.k).sys) || "cctv"; if(sys !== "dc") return f0(); E.palSys = sys; if(_da.tab !== "ot" && !(E.place && E.place.da === _da.tab)) E.place = _da.tab === "rk" ? {k:"dc_rack", a:_da.a, da:"rk"} : DM_M[_da.mo] ? {k:"dc_mod", a:_da.p.a || 0, da:"mo"} : null; else if(_da.tab === "ot" && E.place && (E.place.da || (dwKind(E.place.k) || {}).sys !== "dc")) E.place = null;
  const h = f0(), i = h.lastIndexOf('<div class="dw-pal">'); return (i > 0 ? h.slice(0, i) : h) + daHTML();
}; }
{ const f0 = window.dwPick; window.dwPick = function(k){ const E = _dwE; if(E && dwKind(k) && dwKind(k).sys === "dc"){ E.palSys = "dc"; if(k === "dc_rack"){ _da.tab = "rk"; } else if(k === "dc_mod"){ _da.tab = "mo"; if(!DM_M[_da.mo]) _da.mo = DM_DEF; } else { _da.tab = "ot"; if(E.place && E.place.da) E.place = null; } if(_da.tab !== "ot"){ if(E.mode !== "place"){ E.place = {k, a:0, da:_da.tab}; dwSetMode("place"); } return daPicked(); } } return f0(k); }; }
{ const f0 = dwEdModeHint; dwEdModeHint = function(){
  const E = _dwE; if(!E || E.mode !== "place" || E.palSys !== "dc" || E.tb === "cad") return f0(); const done = `<button type="button" onclick="dwSetMode('select')">Done</button>`;
  if(E.place && E.place.da === "rk"){ const w = _da.how === "area" ? _da.at ? "tap the opposite corner" : "tap one corner of the free space" : _da.how === "row" ? "tap where the row begins" : "tap the plan to place it"; return dwEdHint(`<span><b>${_dwEsc(DW_EN_TYPES[_da.rt].lb.split(",")[0].replace(/ \(.*$/, ""))}</b> ${_dwEsc(daSay())}: ${w}</span>${_da.at ? `<button type="button" onclick="daSet('how','area')">Cancel</button>` : ""}${done}`); }
  if(_da.tab === "mo") return dwEdHint(E.place ? `<span><b>${_dwEsc(dmName(DM_M[_da.mo]))}</b>: tap the plan where its middle is</span>${done}` : `<span>Choose a model below</span>${done}`);
  return f0();
}; window.dwEdModeHint = dwEdModeHint; }

// ── On the plan ─────────────────────────────────────────────────────────────
// Where a rack of W × D metres belongs when the tap is beside another one: against its side, fronts in line, past those that stand there already
function daBeside(d, x, y, W, D, skip){
  const u = dwUpm(d); if(!(u > 0)) return null; const L = (d.items || []).filter(it => it !== skip && ((dwKind(it.k) || {}).rack || /^(dc_crac|dc_ups|pw_batt)$/.test(it.k)) && !it.mg && !/^(wall|box)$/.test(dwEnType(it))).map(it => { let w, l; if((dwKind(it.k) || {}).rack){ const G = dwEnGeo(it); w = G.W / 1000; l = G.D / 1000; } else { const S = dwMdSize(it); if(!S || S.wall) return null; w = S.W / 1000; l = S.D / 1000; } const a = (Number(it.a) || 0) * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), dx = x - it.x / u, dy = y - it.y / u; return {it, w, l, a, c, s, f:dx * c + dy * s, t:-dx * s + dy * c}; }).filter(Boolean);
  let best = null; L.forEach(q => { const o = Math.abs(q.t) - q.w / 2; if(Math.abs(q.f) > q.l / 2 + 0.25 || o > W + 0.25) return; const e = Math.max(0, o) + Math.max(0, Math.abs(q.f) - q.l / 2); if(!best || e < best.e) best = {e, q}; }); if(!best) return null;
  let q = best.q; const s = q.t < 0 ? -1 : 1, seen = new Set(); for(;;){ seen.add(q.it.id); const n = L.find(z => !seen.has(z.it.id) && Math.abs(_daTurn(z.it.a, q.it.a)) < 2 && (() => { const dx = (z.it.x - q.it.x) / u, dy = (z.it.y - q.it.y) / u, f = dx * q.c + dy * q.s, t = (-dx * q.s + dy * q.c) * s; return Math.abs(t - (q.w + z.w) / 2) < 0.06 && Math.abs(f + (z.l - q.l) / 2) < 0.3; })()); if(!n) break; q = n; }
  const t = s * (q.w + W) / 2, f = (q.l - D) / 2; return {x:q.it.x / u + q.c * f - q.s * t, y:q.it.y / u + q.s * f + q.c * t, a:dwRound(((Number(q.it.a) || 0) % 360 + 360) % 360, 2), s, by:q.it.tag || "the rack"};
}
const _daTurn = (a, b) => ((Number(a) || 0) - (Number(b) || 0) + 540) % 360 - 180;
// A cabinet or a box on the nearest wall within reach: its back on the face that was tapped, looking into the room
function daWall(d, x, y, D, reach){
  const u = dwUpm(d); if(!(u > 0) || !(d.walls || []).length) return null; const m = dwArchModel(d); let b = null;
  m.recs.forEach(r => { if(r.w.ty === "sep" || r.cv) return; const vx = x * u - r.w.a[0], vy = y * u - r.w.a[1], t = vx * r.dir[0] + vy * r.dir[1], s = vx * r.nrm[0] + vy * r.nrm[1]; if(t < r.ta || t > r.tb) return; const side = s >= (r.L - r.R) / 2 ? 1 : -1, face = side > 0 ? r.L : -r.R, o = Math.abs(s - face) / u; if(o > reach || b && o >= b.o) return; b = {o, r, t, side, face}; });
  if(!b) return null; const r = b.r, n = [r.nrm[0] * b.side, r.nrm[1] * b.side], off = b.face * b.side + D / 2 * u, px = r.w.a[0] + r.dir[0] * b.t + n[0] * off, py = r.w.a[1] + r.dir[1] * b.t + n[1] * off; return {x:px / u, y:py / u, a:dwRound((Math.atan2(n[1], n[0]) * 180 / Math.PI + 360) % 360, 2), s:1, by:"the wall"};
}
let _daPre = null;
{ const f0 = dwDefaultProps; dwDefaultProps = function(k){ const p = f0(k); return _daPre && _daPre.k === k ? Object.assign(_daPre.clean ? {} : p, _daPre.p) : p; }; }
const _daCopy = o => JSON.parse(JSON.stringify(o));
const _daFresh = p => { (p.eq || []).forEach(q => { q.id = dwId("q"); }); return p; };
{ const f0 = dwPlaceAt; dwPlaceAt = function(w){
  const E = _dwE, P = E && E.place, d = E && E.d; if(!P) return f0(w);
  if(!P.da){ const sz = _da.sz[P.k], M = DW_MODEL[P.k], o = (dwKind(P.k) || {}).sys === "dc" && sz && M && M.ops.find(q => q.id === sz); if(!o) return f0(w); _daPre = {k:P.k, p:Object.assign({sz:o.id}, M.by && o[M.by] ? {[M.by]:o[M.by]} : null)}; try{ return f0(w); } finally { _daPre = null; } }
  const u = dwUpm(d); if(P.da === "mo"){ if(!u) return toast("Set the scale of the drawing first: a module has its real size"); const M = DM_M[_da.mo]; if(!M) return; _daPre = {k:"dc_mod", clean:1, p:Object.assign({mo:_da.mo}, _da.p.cf ? {cf:_da.p.cf} : null, _da.p.nr ? {nr:_da.p.nr} : null)}; P.a = _da.p.a || 0; const n0 = d.items.length; try{ f0(w); } finally { _daPre = null; } const it = d.items.find(x => E.sel && x.id === E.sel.id); if(it && d.items.length > n0) dwEdHint(`<b>${_dwEsc(it.tag)}</b> placed: ${_dwEsc(dmName(M))} — drag it, turn it with the round handle, or <button type="button" onclick="dwSetMode('select');dwEdPanel()">Done</button>`); return; }
  if(_da.how === "area") return daArea(w);
  const p = daRack(), G = dwEnGeo({k:"dc_rack", p}), W = G.W / 1000, D = G.D / 1000, onW = _da.rt === "wall" || _da.rt === "box", n = _da.how === "row" && u ? _da.n : 1; if(_da.how === "row" && !u) return toast("Set the scale of the drawing first: a row needs the real size of a rack");
  const q = u ? onW ? daWall(d, w[0] / u, w[1] / u, D, 0.8) : daBeside(d, w[0] / u, w[1] / u, W, D) : null, a = q ? q.a : _da.a, s = q && !onW ? q.s : onW && q ? 1 : daDir(a), at = q ? [q.x * u, q.y * u] : w; P.a = a; _daPre = {k:"dc_rack", clean:1, p:_daFresh(_daCopy(p))}; const n0 = d.items.length; try{ f0(at); } finally { _daPre = null; } if(d.items.length !== n0 + 1) return; const it = d.items[d.items.length - 1], r = a * Math.PI / 180; if(a % 180) it.lr = 1;
  const made = [it]; for(let i = 1; i < n; i++){ const x = {id:dwId("i"), k:"dc_rack", x:dwRound(at[0] - Math.sin(r) * s * W * i * u, 4), y:dwRound(at[1] + Math.cos(r) * s * W * i * u, 4), a:it.a, tag:dwNextTag("dc_rack", d), p:_daFresh(_daCopy(p))}; if(it.lr) x.lr = 1; d.items.push(x); made.push(x); }
  if(n > 1 || it.lr) dwEdChanged(); dwEdHint(`<b>${_dwEsc(it.tag)}</b>${n > 1 ? ` to <b>${_dwEsc(made[n - 1].tag)}</b>` : ""} placed${q ? onW ? " on the wall" : ` beside ${_dwEsc(q.by)}` : ""} — tap again for another, or <button type="button" onclick="dwSetMode('select');dwEdPanel()">Done</button>`);
}; }
// Rows of racks in a rectangle: the layout of a data centre (143) without its room
function daPlan(d, R){
  const u = dwUpm(d), G = {r:{id:"", nm:"the space"}, poly:[R[0] * u, R[1] * u, R[2] * u, R[1] * u, R[2] * u, R[3] * u, R[0] * u, R[3] * u], R, w:R[2] - R[0], h:R[3] - R[1], u, doors:[], obs:[], cols:[], area:(R[2] - R[0]) * (R[3] - R[1])};
  (d.cols || []).forEach(c => { const x = c.x / u, y = c.y / u, r = Math.max(Number(c.w) || 0.4, Number(c.dp) || Number(c.w) || 0.4) / 2 + 0.03, q = [x - r, y - r, x + r, y + r]; if(q[2] > R[0] && q[0] < R[2] && q[3] > R[1] && q[1] < R[3]) G.cols.push(q); }); (d.items || []).forEach(it => { const F = _spFoot(it, d); if(F && F[2] > R[0] && F[0] < R[2] && F[3] > R[1] && F[1] < R[3]) G.obs.push(F); });
  const S = {rk:1, rw:_da.w, rd:_da.d, ru:_da.u, kw:Number(_da.kw) || 0, rows:0, per:0, dir:"", cold:_da.cold, hot:_da.hot, cont:_da.cont, cool:_da.cool, cu:"", n1:1, nc:_da.cool && !(Number(_da.kw) > 0) ? 2 : 0, net:_da.nets, fill:_da.kit === "srv" ? 1 : 0, drf:_da.dr.drf, drr:_da.dr.drr, drfs:_da.dr.drfs, drrs:_da.dr.drrs, tray:0, lit:0, gas:"", cam:0, env:0, rf:0, hc:3}; return {G, S, P:spRackPlan(G, S)};
}
function daArea(w){
  const E = _dwE, d = E.d, u = dwUpm(d); if(!u) return toast("Set the scale of the drawing first: rows of racks need the real size"); if(!_da.at){ _da.at = [w[0], w[1]]; E.tmp = {kind:"darea", pts:[w[0], w[1]]}; dwEdRenderTmp(); return dwEdModeHint(); }
  const A = _da.at, R = [Math.min(A[0], w[0]) / u, Math.min(A[1], w[1]) / u, Math.max(A[0], w[0]) / u, Math.max(A[1], w[1]) / u]; _da.at = null; E.tmp = null; dwEdRenderTmp(); const Q = R[2] - R[0] > 0.5 && R[3] - R[1] > 0.5 ? daPlan(d, R) : null; if(!Q || !Q.P || !Q.P.racks.length){ dwEdModeHint(); return toast(`No row of racks fits in ${dwFmtM(R[2] - R[0])} × ${dwFmtM(R[3] - R[1])} m with its aisles`); }
  dwEdBegin(); const B = spBuilder(d, String(d.lvl || "GF").trim().toUpperCase().replace(/[^A-Z0-9]+/g, "") || "GF"), no = daNo(d, B.lv), I = spFitDc(B, Q.G, Q.S, {no}), S = new Set(B.made); d.items.forEach(it => { if(S.has(it.id)) delete it.fo; }); (d.zones || []).forEach(z => { if(z.fo === "") delete z.fo; }); E.sel = null; dwEdChanged(); dwEdPanel();
  dwEdHint(`<b>${I.racks.length} racks</b> in ${I.plan.rows.length} row${I.plan.rows.length === 1 ? "" : "s"}${I.cools.length ? `, ${I.cools.length} cooling units` : ""} — Undo takes them away again, or <button type="button" onclick="dwSetMode('select');dwEdPanel()">Done</button>`);
}
// The number that begins the tags of such a group: RK-GF-101 … for the first, 201 for the second
function daNo(d, lv){ const T = new Set((d.items || []).map(it => String(it.tag || ""))); let n = 1; while(n < 90 && [...T].some(t => t.startsWith(`RK-${lv}-${n}`) && t.length >= `RK-${lv}-${n}`.length + 2)) n++; return n; }
// The rectangle while it is being marked
{ const f0 = _dwEdRenderTmpRun; _dwEdRenderTmpRun = function(){
  const E = _dwE, T = E && E.tmp; if(!T || T.kind !== "darea" || !E.els) return f0(); const o = dwOrigin(E.d), px = 1 / E.s, [x, y] = T.pts, h = E.hover || [x, y], a = [Math.min(x, h[0]) - o[0], Math.min(y, h[1]) - o[1], Math.abs(h[0] - x), Math.abs(h[1] - y)], c = DW_SYS.dc.c;
  E.els.tmp.innerHTML = `<rect x="${a[0]}" y="${a[1]}" width="${a[2]}" height="${a[3]}" fill="${c}" fill-opacity=".14" stroke="${c}" stroke-width="${2 * px}" stroke-dasharray="${6 * px} ${4 * px}"/><circle cx="${x - o[0]}" cy="${y - o[1]}" r="${6 * px}" fill="${c}"/>`;
}; }
{ const f0 = _dwSetModeRun; _dwSetModeRun = function(m){ _da.at = null; return f0(m); }; }
Object.assign(window, {daRack, daBeside, daWall, daPlan, daHTML});
