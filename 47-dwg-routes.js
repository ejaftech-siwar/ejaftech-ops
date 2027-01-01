// ════════════════════════════════════════════════════════════════════════════
//  47 · ROUTES: GAS DISCHARGE PIPE, CABLE TYPES, ELV CONDUIT, MANHOLES (v314)
//  Discharge pipe: red, drawn like a cable from the cylinder; its size (DN),
//  schedule (40 / 80), material, length and height can all be changed, and
//  the panel shows its outside diameter, wall and weight (ASME B36.10M).
//  Cables: every cable says on the plan what it is ("Cat6 U/UTP", "OS2 24C",
//  "FR PH120 2×1.5"), and the bill of quantities gives its standard.
//  A length typed in wins over the drawn route; a height places it in 3D.
//  Gas cylinder: one item for the data centre and gas suppression. Old
//  drawings keep their data-centre cylinders; a button changes one over.
//  Conduit: rigid or flexible PVC, GI steel, EMT, IMC, flexible steel or
//  HDPE duct, Ø16 to Ø110 mm, each in its own colour, with couplers, pull
//  boxes, draw wire and warning tape counted (only for a conduit with a
//  material, so older drawings count as before).
//  Manholes and handholes: typical precast sizes or your own, the cover's
//  material and EN 124 class, ducts and cables in, a schedule and 3D.
//  3D: a model for every symbol (no more dots), cables and pipes as tubes
//  at their height with drops to each device, round conduits.
//  Hooks: 27, 28, 29, 32, 33 and 34 call dwRt… where these join in; the
//  cabling (45) and gas (46) hooks are wrapped here.
// ════════════════════════════════════════════════════════════════════════════

// ── Manholes and ducts: a system of its own ─────────────────────────────────
Object.assign(DW_SYS, {
  ugr:{lb:"Manholes & ducts", c:"#0055FF", aci:150, layer:"ELV-UGR", asset:"Network", match:[]}
});
DW_SYS_ORDER.push("ugr");
Object.assign(DW_KINDS, {
  ugr_mh:{sys:"ugr", lb:"Manhole", pre:"MH", na:1,
    g:[_dwR(-0.9, -0.9, 0.9, 0.9, 1), _dwR(-0.6, -0.6, 0.6, 0.6, 3), ["l", -0.6, -0.6, 0.6, 0.6], ["l", -0.6, 0.6, 0.6, -0.6], ["t", "MH", 0, 1.25, 0.42]]},
  ugr_hh:{sys:"ugr", lb:"Handhole", pre:"HH", na:1,
    g:[_dwR(-0.7, -0.7, 0.7, 0.7, 1), _dwR(-0.45, -0.45, 0.45, 0.45, 3), ["l", -0.45, -0.45, 0.45, 0.45], ["t", "HH", 0, 1.05, 0.38]]},
  ugr_mk:{sys:"ugr", lb:"Route marker post", pre:"RM", na:1,
    g:[["c", 0, 0, 0.35, 2], ["p", [0, -0.9, 0.5, -0.35, -0.5, -0.35], 1, 3]]}
});
if(typeof DW_NO_IP !== "undefined") ["ugr_mh", "ugr_hh", "ugr_mk"].forEach(k => DW_NO_IP.add(k));
if(typeof DW_MEP_NCS !== "undefined") Object.assign(DW_MEP_NCS, {"ELV-UGR":"C-COMM-MHOL"});
DW_CABLE_BY_SYS.ugr = "fos2a";
DW_CB_BYSYS.ugr = ["fos2a", "fos2o", "fadss", "fsm", "c6ao", "cat6o", "pw16", "pw25", "pw35", "e16"];
// Typical precast sizes, inside length × width × depth (mm). Check the
// operator's or the municipality's own standard before ordering.
DW_MODEL.ugr_hh = {st:"mh", len:1, def:"hh2", ops:[
  {id:"hh1", lb:"HH 300 × 300", D:300, W:300, H:300, kg:60},
  {id:"hh2", lb:"HH 450 × 450", D:450, W:450, H:600, kg:180},
  {id:"hh3", lb:"HH 600 × 600", D:600, W:600, H:600, kg:280},
  {id:"hh4", lb:"HH 900 × 600", D:900, W:600, H:900, kg:520}]};
DW_MODEL.ugr_mh = {st:"mh", len:1, def:"mh2", ops:[
  {id:"mh1", lb:"MH 900 × 900", D:900, W:900, H:1200, kg:1500},
  {id:"mh2", lb:"MH 1200 × 1200", D:1200, W:1200, H:1500, kg:2600},
  {id:"mh3", lb:"MH 1500 × 1500", D:1500, W:1500, H:1800, kg:4200},
  {id:"mh4", lb:"MH 2000 × 1500", D:2000, W:1500, H:2000, kg:5800}]};
const DW_RT_COVER = {di:{lb:"Ductile iron", std:"EN 124-2", c:"#3A3D40"}, conc:{lb:"Concrete", std:"EN 124-4", c:"#A8A29A"}, comp:{lb:"Composite", std:"EN 124-5", c:"#5D6B4A"}};
const DW_RT_CLASS = {A15:"A15 (people only)", B125:"B125 (footways, car parks)", C250:"C250 (kerbside)", D400:"D400 (roads)", E600:"E600 (loading areas)"};

// ── One gas cylinder ────────────────────────────────────────────────────────
// The data-centre cylinder stays for drawings that have it; new ones come
// from the gas suppression list (and its button in the data-centre tab).
if(DW_KINDS.dc_fm200) DW_KINDS.dc_fm200.hide = 1;
if(DW_MODEL.dc_fm200) DW_MODEL.sup_cyl = DW_MODEL.dc_fm200;
if(typeof DW3_CEIL !== "undefined") ["sup_det", "sup_noz", "ids_atg"].forEach(k => DW3_CEIL.add(k));
if(typeof DW3_WALL !== "undefined") Object.assign(DW3_WALL, {sup_pnl:1.5, sup_abt:1.4, sup_mr:1.4, sup_snd:2.5, sup_sgn:2.2, sup_prv:2.4, sup_ps:2.6});

// ── Discharge pipe ──────────────────────────────────────────────────────────
// ASME B36.10M: outside diameter and wall (mm) for schedule 40 and 80.
const DW_RT_WALL = {15:[21.3, 2.77, 3.73], 20:[26.7, 2.87, 3.91], 25:[33.4, 3.38, 4.55], 32:[42.2, 3.56, 4.85], 40:[48.3, 3.68, 5.08],
  50:[60.3, 3.91, 5.54], 65:[73.0, 5.16, 7.01], 80:[88.9, 5.49, 7.62], 100:[114.3, 6.02, 8.56]};
const DW_RT_PM = {a106:"Seamless carbon steel, ASTM A106 Gr B", a53:"Galvanised steel, ASTM A53 Gr B"};
function dwRtPipe(c){
  const T = DW_CABLES[c && c.t] || {}; if(!T.pipe) return null;
  const sch = String(c.sch) === "80" ? 80 : 40, W = DW_RT_WALL[T.dn] || [T.od || 0, 0, 0], wt = sch === 80 ? W[2] : W[1];
  const pm = DW_RT_PM[c.pm] ? c.pm : "a106";
  return {dn:T.dn, od:W[0], sch, wt, id:W[0] - 2 * wt, kgm:(W[0] - wt) * wt * 0.02466, pm};
}

// ── Cable types: short name and standard ────────────────────────────────────
const DW_RT_SHORT = {cat6:"Cat6 U/UTP", cat6a:"Cat6A F/UTP", cat6o:"Cat6 outdoor", c5e:"Cat5e U/UTP", c5ef:"Cat5e F/UTP", c6f:"Cat6 F/UTP", c6au:"Cat6A U/UTP",
  c6ao:"Cat6A outdoor", c7:"Cat7 S/FTP", c5o:"Cat5e outdoor", c6s:"Cat6 S/FTP", c6sw:"Cat6 SWA", c6ap:"Cat6A U/FTP", c6as:"Cat6A S/FTP", c7o:"Cat7 outdoor", c7a:"Cat7A S/FTP", c8:"Cat8 S/FTP", c82:"Cat8.2 S/FTP", coax:"RG59", rg6:"RG6", rg11:"RG11", alm4:"Alarm 4C", alm6:"Alarm 6C", alm8:"Alarm 8C SCR",
  fire:"FR 2×1.5", fph30:"FR PH30 2×1.5", fph120:"FR PH120 2×1.5", f4c:"FR PH120 4×1.5", spk:"Speaker 2×1.5", spkfr:"Speaker FR PH120",
  rs485:"RS-485 2P SCR", rdr:"Reader 6C SCR", lock:"Lock 2×1.0", osdp:"OSDP 2P SCR", ncb:"Nurse call bus", bmsb:"BMS bus 2×0.75",
  leak:"Leak sensing", e16:"Earth 16 G/Y", e70:"Earth 70 G/Y", ecu:"Cu tape 25×3", ldc:"Down cond. 50 Cu"};
const DW_RT_STD = {
  cat6:"ANSI/TIA-568.2-D Cat6, ISO/IEC 11801 Class E", c6f:"ANSI/TIA-568.2-D Cat6, ISO/IEC 11801 Class E", cat6o:"ANSI/TIA-568.2-D Cat6, ISO/IEC 11801 Class E",
  c5e:"ANSI/TIA-568.2-D Cat5e, ISO/IEC 11801 Class D", c5ef:"ANSI/TIA-568.2-D Cat5e, ISO/IEC 11801 Class D",
  cat6a:"ANSI/TIA-568.2-D Cat6A, ISO/IEC 11801 Class EA", c6au:"ANSI/TIA-568.2-D Cat6A, ISO/IEC 11801 Class EA", c6ao:"ANSI/TIA-568.2-D Cat6A, ISO/IEC 11801 Class EA",
  c7:"ISO/IEC 11801 Class F, IEC 61156-5",
  c5o:"ANSI/TIA-568.2-D Cat5e, ISO/IEC 11801 Class D", c6s:"ANSI/TIA-568.2-D Cat6, ISO/IEC 11801 Class E", c6sw:"ANSI/TIA-568.2-D Cat6, ISO/IEC 11801 Class E, steel wire armour",
  c6ap:"ANSI/TIA-568.2-D Cat6A, ISO/IEC 11801 Class EA", c6as:"ANSI/TIA-568.2-D Cat6A, ISO/IEC 11801 Class EA", c7o:"ISO/IEC 11801 Class F, IEC 61156-5", c7a:"ISO/IEC 11801 Class FA, IEC 61156-5",
  c8:"ISO/IEC 11801-1 Class I (Cat8.1), ANSI/TIA-568.2-D Cat8, IEC 61156-9", c82:"ISO/IEC 11801-1 Class II (Cat8.2), IEC 61156-9",
  fom:"OM4, IEC 60793-2-10 A1a.3", fmpo:"OM4, IEC 60793-2-10 A1a.3, MPO IEC 61754-7", fom3:"OM3, IEC 60793-2-10 A1a.2", fom5:"OM5, IEC 60793-2-10 A1a.4",
  fsm:"OS2, ITU-T G.652.D", fos2o:"OS2, ITU-T G.652.D, IEC 60794-3", fos2a:"OS2, ITU-T G.652.D, IEC 60794-3 (armoured)",
  fadss:"OS2, ITU-T G.652.D, IEC 60794-4-20 (ADSS)", ffig8:"OS2, ITU-T G.652.D, IEC 60794-4 (figure-8)", fdrop:"ITU-T G.657.A2 (bend-insensitive)",
  coax:"RG59, IEC 61196", rg6:"RG6, IEC 61196-6", rg11:"RG11, IEC 61196-6",
  pwr15:"IEC 60227 / BS 6004", pwr25:"IEC 60227 / BS 6004", pw4:"IEC 60227 / BS 6004", pw6:"IEC 60227 / BS 6004",
  pw10:"IEC 60502-1 (XLPE)", pw16:"IEC 60502-1 (XLPE)",
  alm4:"BS 4737-3.30", alm6:"BS 4737-3.30", alm8:"BS 4737-3.30, screened",
  fire:"BS 7629-1, EN 50200 PH30, BS 5839-1 standard", fph30:"BS 7629-1, EN 50200 PH30, BS 5839-1 standard",
  fph120:"BS 7629-1, EN 50200 PH120, BS 8434-2, BS 5839-1 enhanced", f4c:"BS 7629-1, EN 50200 PH120, BS 8434-2, BS 5839-1 enhanced",
  spk:"IEC 60227", spkfr:"BS 7629-1 PH120, BS 5839-8 / EN 54-16",
  rs485:"TIA-485-A, 120 Ω", osdp:"SIA OSDP v2.2 (IEC 60839-11-5), TIA-485-A", rdr:"Wiegand / reader cable, screened", lock:"IEC 60227",
  ncb:"Maker's bus cable, VDE 0834", bmsb:"BACnet MS/TP or Modbus RTU, TIA-485-A", leak:"Maker's sensing cable",
  e16:"IEC 60364-5-54, green/yellow", e70:"IEC 60364-5-54, green/yellow", ecu:"IEC 62305-3, BS EN 62561-2", ldc:"IEC 62305-3, BS EN 62561-2"};
function dwRtStd(c){
  const t = c && c.t, T = DW_CABLES[t] || {};
  if(T.pipe){ const P = dwRtPipe(c); return `${P.pm === "a53" ? "ASTM A53 Gr B" : "ASTM A106 Gr B"}, ASME B36.10M Sch ${P.sch}; NFPA 2001 / ISO 14520`; }
  if(DW_RT_STD[t]) return DW_RT_STD[t];
  if(/^pw\d/.test(t || "")) return "IEC 60502-1 / BS 5467 (XLPE/SWA)";
  const f = typeof dwCbFam === "function" ? dwCbFam(t) : "";
  return f === "fib" ? "IEC 60793 / IEC 60794" : f === "cu" ? "ANSI/TIA-568.2-D" : f === "pwr" ? "IEC 60502-1" : f === "fr" ? "BS 7629-1" : "";
}
// What the plan says beside the tag: short enough to read on a run.
function dwRtCabShort(c, d){
  const t = c && c.t, T = DW_CABLES[t]; if(!T) return "";
  if(T.pipe){ const P = dwRtPipe(c); return `DN${P.dn} Sch${P.sch}`; }
  if(T.fib && typeof dwCbFib === "function"){
    const F = dwCbFib(c, d);
    const pre = {loose:"", arm:"ARM ", adss:"ADSS ", fig8:"Fig-8 ", drop:"Drop ", mpo:"MPO "}[F.con] || "";
    return `${pre}${F.con === "drop" ? "G.657" : F.m} ${F.n}C`;
  }
  if(DW_RT_SHORT[t]) return DW_RT_SHORT[t];
  if(/^Power /.test(T.lb || "")) return T.lb.replace(/^Power /, "").replace(/ mm²/, "").replace(/ × /g, "×");
  const s = String(T.lb || "").replace(/ \(.*\)$/, "");
  return s.length > 18 ? s.slice(0, 17) + "…" : s;
}
// The bill of quantities: its name and its standard.
function dwRtCabBoqLb(c, d){
  const lb = typeof dwCbLabel === "function" ? dwCbLabel(c) : (DW_CABLES[c.t] || DW_CABLES.cat6).lb, s = dwRtStd(c);
  void d;
  return s ? `${lb} (${s})` : lb;
}
// The legend: by system, so the same colour never hides two systems.
function dwRtLegendCab(d, ct, rows, V){
  // v347: every system the type serves on this sheet. It was the one of the first
  // cable in the drawing: the data points' cable read "Cat6A · CCTV" on the Network sheet.
  const all = {}, sysOf = {};
  (d.cables || []).forEach(c => { if(typeof dwCabOn === "function" && !dwCabOn(c, d, V)) return; (all[c.t] = all[c.t] || new Set()).add(typeof dwCbSysOf === "function" ? dwCbSysOf(c, d) : "net"); });
  const ord = s => { const i = DW_SYS_ORDER.indexOf(s); return i < 0 ? 99 : i; };
  Object.keys(ct).forEach(t => { sysOf[t] = [...(all[t] || [])].filter(s => DW_SYS[s]).sort((a, b) => ord(a) - ord(b)); });
  Object.keys(ct).sort((a, b) => ord(sysOf[a][0]) - ord(sysOf[b][0])).forEach(t => {
    const nm = (DW_CABLES[t] || DW_CABLES.cat6).lb, sy = sysOf[t].map(s => DW_SYS[s].lb);
    rows.push({t:"cab", c:t, nm, sy, lb:nm + (sy.length ? " · " + sy.join(", ") : ""), n:dwUpm(d) ? dwCeilM(ct[t]) + " m" : ""});
  });
}
window.dwRtToggleCabTy = function(){
  const E = _dwE; if(!E || !E.canEdit) return;
  dwEdBegin();
  if(E.d.cabTy === false) delete E.d.cabTy; else E.d.cabTy = false;
  dwEdChanged();
  if(document.getElementById("dwLayersBox")) dwLayersOpen();
};

// ── Wrapping the cabling hooks (45) ─────────────────────────────────────────
const _dwRtCbLabel = dwCbLabel;
dwCbLabel = function(c){
  let s = _dwRtCbLabel(c);
  const P = dwRtPipe(c);
  if(P){ if(P.sch === 80) s = s.replace("Sch 40", "Sch 80"); if(P.pm === "a53") s = s.replace("seamless", "galvanised (ASTM A53)"); }
  return s;
};
const _dwRtCbBoqKey = dwCbBoqKey;
dwCbBoqKey = function(c){
  const P = dwRtPipe(c);
  return _dwRtCbBoqKey(c) + (P && P.sch === 80 ? "|s80" : "") + (P && P.pm === "a53" ? "|a53" : "");
};
const _dwRtCbOnStart = dwCbOnStart;
dwCbOnStart = function(it){
  const E = _dwE; if(!E) return;
  if(E.rtPipe || (it && it.k === "dc_fm200")){
    E.cbSys = "sup"; E.cbAll = false;
    if(!(DW_CABLES[E.cableType] || {}).pipe) E.cableType = "gp25";
    return;
  }
  return _dwRtCbOnStart(it);
};
const _dwRtCbOnNew = dwCbOnNew;
dwCbOnNew = function(c, d){
  const w = _dwRtCbOnNew(c, d);
  if((DW_CABLES[c.t] || {}).pipe){
    c.sys = "sup"; delete c.vert; c.slack = 5;                // cut from stock lengths: about 5% off-cuts
    c.tag = dwRtNextTag(d, "GP");
  }
  return w;
};
function dwRtNextTag(d, pre0){
  const lv = String(d.lvl || "").trim().toUpperCase().replace(/[^A-Z0-9]+/g, "");
  const pre = lv ? `${pre0}-${lv}-` : `${pre0}-`;
  let n = 0;
  (d.cables || []).forEach(c => { const t = String(c.tag || ""); if(t.indexOf(pre) === 0){ const v = parseInt(t.slice(pre.length), 10); if(v > n) n = v; } });
  return pre + String(n + 1).padStart(3, "0");
}
const _dwRtHintSys = window.dwCbHintSys;
const _dwRtHintType = window.dwCbHintType;
window.dwCbHintSys = function(s){ if(_dwE) _dwE.rtPipe = false; return _dwRtHintSys(s); };
window.dwCbHintType = function(v){ if(_dwE && v !== "_all") _dwE.rtPipe = !!(DW_CABLES[v] || {}).pipe; return _dwRtHintType(v); };

// ── The route section of a cable's panel ────────────────────────────────────
function dwRtCableHTML(c){
  const E = _dwE, d = E.d, T = DW_CABLES[c.t] || DW_CABLES.cat6, u = dwUpm(d), P = dwRtPipe(c);
  const drawn = u ? dwPolyLen(c.pts || []) / u : 0, L = dwCableLen(c, d);
  const num = (f, v, ph) => _dwInp(f, v, "number", ph != null && ph !== "" ? `placeholder="${_dwEsc(ph)}"` : "");
  const g = [];
  g.push(_dwFld("Length typed in (m)", num("lm", c.lm, drawn ? dwRound(drawn, 1) + " (drawn)" : "Route length")));
  g.push(_dwFld("Height in 3D (m)", num("z", c.z, P ? "Under the ceiling" : "Ceiling, or its tray")));
  if(P){
    g.push(_dwFld("Schedule", _dwSel("sch", String(P.sch), [["40", "Sch 40 (standard)"], ["80", "Sch 80 (extra strong)"]], true)));
    g.push(_dwFld("Material", _dwSel("pm", P.pm, Object.keys(DW_RT_PM).map(k => [k, DW_RT_PM[k]]), true)));
  }
  const std = dwRtStd(c);
  return `<div class="dw-sec"><div class="dw-sh">${P ? "Discharge pipe" : "Route and type"}</div><div class="dw-grid2">${g.join("")}</div>
    ${P ? `<div class="dw-kv"><div><span>Outside Ø</span><b>${P.od} mm</b></div><div><span>Wall</span><b>${P.wt} mm</b></div><div><span>Bore</span><b>${dwRound(P.id, 1)} mm</b></div><div><span>Weight</span><b>${dwRound(P.kgm, 2)} kg/m</b></div></div>` : ""}
    <div class="dw-note">${_dwEsc(dwRtCabShort(c, d))}${std ? " · " + _dwEsc(std) : ""}.${L.byHand ? " The typed length is used for ordering; the drawn line is only its path." : ""}${P ? " Pipe sizes and nozzle orifices are confirmed by the maker's hydraulic calculation." : ""}</div></div>`;
}
const _dwRtMepCab = dwMepCableHTML;
dwMepCableHTML = function(c){ return dwRtCableHTML(c) + _dwRtMepCab(c); };

// ── Conduit materials ───────────────────────────────────────────────────────
const DW_RT_CMAT = {
  pvc: {lb:"Rigid PVC", sh:"PVC", c:"#90A4AE", std:"IEC 61386-21"},
  pvcf:{lb:"Flexible PVC (corrugated)", sh:"PVC-F", c:"#BCAAA4", std:"IEC 61386-22"},
  gi:  {lb:"GI steel, threaded", sh:"GI", c:"#37474F", std:"BS EN 61386-21, BS 4568"},
  emt: {lb:"EMT steel tubing", sh:"EMT", c:"#5C6BC0", std:"UL 797, ANSI C80.3"},
  imc: {lb:"IMC steel", sh:"IMC", c:"#00897B", std:"UL 1242, ANSI C80.6"},
  flex:{lb:"Flexible steel", sh:"FLEX", c:"#8D6E63", std:"IEC 61386-23"},
  hdpe:{lb:"HDPE duct (underground)", sh:"HDPE", c:"#212121", std:"EN 61386-24, ISO 4427"}};
function dwRtCondShort(t){ const M = DW_RT_CMAT[t && t.mat]; return M ? M.sh + " " : ""; }
function dwRtCondCol(t){ const M = DW_RT_CMAT[t && t.mat]; return (typeof dwCdCol === "function" ? dwCdCol(t) : "") || (M ? M.c : DW_TRAY.conduit.c); }      // v375: red for fire
function dwRtCondBoqLb(t){
  const M = DW_RT_CMAT[t.mat], w = Number(t.w) || DW_TRAY.conduit.dw; if(t.mat === "hdpe" && w < 16) return `Micro-duct \u00D8${w} mm, HDPE`;      // v377
  return M ? `Conduit Ø${w} mm, ${_dwPoLc(M.lb)}${typeof dwCdCol === "function" && dwCdCol(t) ? ", red, for the fire alarm" : ""} (${M.std})` : `${DW_TRAY.conduit.lb} ${dwMepTraySize(t)} mm`;
}
// Only a conduit with a material counts these, so older drawings stay as they were.
function dwRtCondBoq(t, Q, sz, add, red){
  const M = DW_RT_CMAT[t.mat]; if(!M || !Q.ok) return;
  const w = Number(t.w) || DW_TRAY.conduit.dw, sys = "Containment";      // v347: the coupler says its material; pull boxes and draw wire add up (the same words stood on several lines)
  if(Q.couplers && !(t.mat === "hdpe" && w < 16)) add("trc|conduit|" + sz + (red ? "|red" : ""), ["", `${t.mat === "hdpe" ? "HDPE duct push-fit coupler" : "Conduit coupler " + M.sh} Ø${w} mm${red ? ", red" : ""} (estimate)`, "", sys, "No.", Q.couplers]);
  if(t.mat === "hdpe"){
    add("rtw|" + sz, ["", "Warning tape, \"Caution: cables below\", 150 mm wide", "", sys, "m", Math.ceil(Q.len)]);
    add("rtd|" + sz, ["", `Duct end seal / plug Ø${w} mm`, "", sys, "No.", 2]);
  } else {
    const pb = Math.max(0, Math.ceil(Q.len / 30) - 1) + Math.floor(Q.bends / 2);
    if(pb) add("rtp|" + w, ["", `Pull box / inspection box for Ø${w} mm (every 30 m or two bends, estimate)`, "", sys, "No.", pb]);
  }
  add("rtr", ["", "Draw wire / pull rope in conduit", "", sys, "m", Math.ceil(Q.len)]);
}
function dwRtCondHTML(t){
  return _dwFld("Material", _dwSel("mat", t.mat || "", [["", "— not set"]].concat(Object.keys(DW_RT_CMAT).map(k => [k, `${DW_RT_CMAT[k].lb} (${DW_RT_CMAT[k].std})`])), true));
}
function dwRtCondHint(){
  const E = _dwE, cur = DW_RT_CMAT[E.condMat] ? E.condMat : "pvc";
  return `${typeof dwScForSel === "function" ? dwScForSel() : ""}<select aria-label="Material" onchange="_dwE.condMat=this.value;dwEdModeHint();dwEdRenderTmp()">${Object.keys(DW_RT_CMAT).map(k => `<option value="${k}" ${k === cur ? "selected" : ""}>${_dwEsc(DW_RT_CMAT[k].sh)}</option>`).join("")}</select>`;
}
function dwRtCondNew(t){
  const E = _dwE, m = DW_RT_CMAT[E.condMat] ? E.condMat : "pvc";
  t.mat = m; if(typeof dwScNew === "function") dwScNew(t); else t.svc = t.svc || "elv";      // v375: the system it was chosen for
  if(m === "hdpe") t.z = -0.6;                                 // buried: 0.6 m to the top of the duct
}
const _dwRtTrayCol = dwMepTrayColour;
dwMepTrayColour = function(){ const E = _dwE; return E && E.trayType === "conduit" ? dwRtCondCol({mat:DW_RT_CMAT[E.condMat] ? E.condMat : "pvc", sys:E.condSys}) : _dwRtTrayCol(); };

// ── Palette: the routes of each system ──────────────────────────────────────
// v375: by what they are for (135); it was "Cable" and "Conduit" in every system
function dwRtPaletteHTML(sys){ const E = _dwE; return E && E.canEdit && DW_SYS[sys] ? dwScPal(sys) : ""; }
const _dwRtMepPal = dwMepPaletteHTML;
dwMepPaletteHTML = function(sys){ return dwRtPaletteHTML(sys) + _dwRtMepPal(sys); };
window.dwRtTool = function(kind, sys){
  const E = _dwE; if(!E || !E.canEdit) return;
  if(kind === "cable"){
    E.rtPipe = false; E.cbAll = false;
    if(DW_SYS[sys] && dwCbTypesFor(sys, E.d).length){ E.cbSys = sys; E.cableType = _dwCbDefFor(sys, E.d); if((DW_CABLES[E.cableType] || {}).pipe) E.cableType = dwScCabs(sys, E.d)[0][0]; }      // v375: a cable, never a pipe
    dwSetMode("cable");
  } else if(kind === "pipe"){
    E.rtPipe = true; E.cbSys = "sup"; E.cbAll = false;
    if(!(DW_CABLES[E.cableType] || {}).pipe) E.cableType = "gp25";
    dwSetMode("cable");
  } else {
    E.trayType = "conduit"; E.condSys = DW_SYS[sys] ? sys : ""; E.condMat = kind === "hdpe" ? "hdpe" : (DW_RT_CMAT[E.condMat] && E.condMat !== "hdpe" ? E.condMat : "pvc");
    E.traySize = kind === "hdpe" ? 110 : 25;
    dwSetMode("tray");
  }
};

// ── Manholes and handholes ──────────────────────────────────────────────────
function dwRtMhOpts(it){
  const p = it.p || {}, hh = it.k === "ugr_hh";
  return {cv:DW_RT_COVER[p.cv] ? p.cv : "di", cl:DW_RT_CLASS[p.cl] ? p.cl : (hh ? "B125" : "D400")};
}
// Ducts and cables that end in it: cables joined to it, conduits ending inside.
function dwRtMhIn(it, d){
  const cab = (d.cables || []).filter(c => c.from === it.id || c.to === it.id);
  const F = typeof dwMdFoot === "function" ? dwMdFoot(it, d) : null;
  const r = F ? Math.max(F.hd, F.hw) * 1.25 : dwSymR(d), x = Number(it.x) || 0, y = Number(it.y) || 0;
  const near = (px, py) => Math.hypot(px - x, py - y) <= r;
  const duct = (d.trays || []).filter(t => t.t === "conduit" && (t.pts || []).length >= 4 && (near(t.pts[0], t.pts[1]) || near(t.pts[t.pts.length - 2], t.pts[t.pts.length - 1])));
  return {cab, duct};
}
function dwRtMhRows(d){
  const rows = [];
  const list = (d.items || []).filter(it => it.k === "ugr_mh" || it.k === "ugr_hh");
  if(!list.length) return {w:[0.1, 0.12, 0.2, 0.2, 0.1, 0.28], rows};
  rows.push({hd:["TAG", "TYPE", "SIZE L × W × D (mm)", "COVER", "EN 124", "DUCTS AND CABLES IN"]});
  list.forEach(it => {
    const S = dwMdSize(it), o = dwRtMhOpts(it), I = dwRtMhIn(it, d), f = v => Math.round(v).toLocaleString("en-GB");
    // v347: a long list goes on in the next rows: on paper it was cut after four or five ducts, and the cables were lost
    const inn = [I.duct.length ? `${I.duct.length} duct${I.duct.length === 1 ? "" : "s"}: ${I.duct.map(t => t.tag || "").filter(Boolean).join(", ")}` : "",
       I.cab.length ? `${I.cab.length} cable${I.cab.length === 1 ? "" : "s"}: ${I.cab.map(c => c.tag || "").filter(Boolean).join(", ")}` : ""].filter(Boolean).join("; ") || "—";
    _dwCbLines(inn, 52).forEach((t, i) => rows.push(i ? ["", "", "", "", "", t] : [it.tag || "", DW_KINDS[it.k].lb, `${f(S.D)} × ${f(S.W)} × ${f(S.H)}`, `${DW_RT_COVER[o.cv].lb} (${DW_RT_COVER[o.cv].std})`, o.cl, t]));
  });
  _dwCbLines("Typical precast sizes. Check the operator's or the municipality's standard, the ground water level and the load class of the road before ordering.").forEach(t => rows.push(["NOTE", t, "", "", "", ""]));
  return {w:[0.1, 0.12, 0.2, 0.2, 0.1, 0.28], rows};
}
if(typeof DW_MEP_SHEETS !== "undefined") DW_MEP_SHEETS.mhs = {lb:"Manhole and handhole schedule", table:true, ck:"Manhole and handhole schedule"};

// ── Wrapping the gas hooks (46): BOQ, sheets, menu, panels ──────────────────
const _dwRtGsItemBoq = dwGsItemBoq;
dwGsItemBoq = function(it, d, add){
  if(it.k === "ugr_mh" || it.k === "ugr_hh"){
    const o = dwRtMhOpts(it), p = it.p || {};
    add(it.k + "|" + o.cv + "|" + o.cl + "|" + (p.m || ""), ["", `${DW_KINDS[it.k].lb}, ${DW_RT_COVER[o.cv].lb.toLowerCase()} cover ${o.cl} (EN 124)`, p.m || "", DW_SYS.ugr.lb, "No.", 1]);
    return true;
  }
  return _dwRtGsItemBoq(it, d, add);
};
const _dwRtGsSheetPages = dwGsSheetPages;
const _dwRtGsPaint = dwGsPaint;
const _dwRtGsEmpty = dwGsEmptyNote;
const _dwRtGsMenu = dwGsMenuItems;
const _dwRtGsSheets = dwGsSheets;
dwGsSheetPages = function(d, kind, per){
  if(kind === "mhs") return dwRtMhRows(d).rows.length ? dwMepChunks(dwRtMhRows(d).rows, per) : [];
  return _dwRtGsSheetPages(d, kind, per);
};
dwGsPaint = function(P, d, kind, chunk, A, f){
  if(kind === "mhs") dwMepTable(P, dwRtMhRows(d).w, chunk, A, f);
  else _dwRtGsPaint(P, d, kind, chunk, A, f);
};
dwGsEmptyNote = function(kind){ return kind === "mhs" ? "No manhole or handhole yet. Add one from the Manholes & ducts tab." : _dwRtGsEmpty(kind); };
dwGsMenuItems = function(d, ed){
  const out = _dwRtGsMenu(d, ed), n = (d.items || []).filter(it => it.k === "ugr_mh" || it.k === "ugr_hh").length;
  if(n) out.push({v:"cb_mhs", label:`▢ Manhole and handhole schedule (${n})`});
  return out;
};
dwGsSheets = function(d, sheet){
  _dwRtGsSheets(d, sheet);
  const list = (d.items || []).filter(it => it.k === "ugr_mh" || it.k === "ugr_hh");
  sheet("Manholes", "Manholes and handholes (typical precast sizes, covers to EN 124)", ["Tag", "Type", "Length (mm)", "Width (mm)", "Depth (mm)", "Weight (kg)", "Cover", "Class", "Ducts in", "Cables in", "Model"],
    list.map(it => { const S = dwMdSize(it), o = dwRtMhOpts(it), I = dwRtMhIn(it, d);
      return [it.tag || "", DW_KINDS[it.k].lb, Math.round(S.D), Math.round(S.W), Math.round(S.H), S.kg ? Math.round(S.kg) : "", DW_RT_COVER[o.cv].lb, o.cl, I.duct.length, I.cab.length, (it.p || {}).m || ""]; }));
  const cond = (d.trays || []).filter(t => t.t === "conduit" && t.mat);
  sheet("Conduits", "ELV conduits and ducts", ["Tag", "Material", "Diameter (mm)", "Standard", "Length (m)", "Height (m)", "Service"],
    cond.map(t => { const M = DW_RT_CMAT[t.mat], L = dwMepTrayLen(t, d); return [t.tag || "", M.lb, Number(t.w) || DW_TRAY.conduit.dw, M.std, L.ok ? dwRound(L.total, 1) : "", t.z != null ? t.z : "", typeof dwScSvcLb === "function" ? dwScSvcLb(t) : t.svc || ""]; }));
  const pipes = (d.cables || []).filter(c => (DW_CABLES[c.t] || {}).pipe);
  sheet("Gas pipes", "Gas discharge pipe (ASME B36.10M)", ["Tag", "Size", "Schedule", "Material", "Outside Ø (mm)", "Wall (mm)", "Length (m)", "kg/m"],
    pipes.map(c => { const P = dwRtPipe(c), L = dwCableLen(c, d); return [c.tag || "", "DN" + P.dn, "Sch " + P.sch, DW_RT_PM[P.pm], P.od, P.wt, L.ok ? dwRound(L.total, 1) : "", dwRound(P.kgm, 2)]; }));
};
const _dwRtGsItemHTML = dwGsItemHTML;
dwGsItemHTML = function(it){
  if(it.k === "dc_fm200"){
    const ed = _dwE.canEdit;
    return `<div class="dw-sec"><div class="dw-sh">Gas cylinder</div><div class="dw-note">This cylinder comes from an older version. New cylinders are in the Gas suppression tab, which also works out the agent and draws the red discharge pipe. Its quantity counts either way.</div>
      ${ed ? `<div class="dw-acts"><button type="button" class="btn btn-sm btn-secondary" onclick="dwRtCylMerge(${jsArg(it.id)})">⇄ Change it to the gas suppression cylinder</button></div>` : ""}</div>`;
  }
  if(it.k === "ugr_mh" || it.k === "ugr_hh"){
    const o = dwRtMhOpts(it), I = dwRtMhIn(it, _dwE.d);
    return `<div class="dw-sec"><div class="dw-sh">Cover and ducts</div><div class="dw-grid2">
      ${_dwFld("Cover", _dwSel("p.cv", o.cv, Object.keys(DW_RT_COVER).map(k => [k, `${DW_RT_COVER[k].lb} (${DW_RT_COVER[k].std})`]), true))}
      ${_dwFld("Load class (EN 124)", _dwSel("p.cl", o.cl, Object.keys(DW_RT_CLASS).map(k => [k, DW_RT_CLASS[k]]), true))}</div>
      <div class="dw-kv"><div><span>Ducts in</span><b>${I.duct.length}</b></div><div><span>Cables in</span><b>${I.cab.length}</b></div></div>
      <div class="dw-note">Ducts that end inside it and cables joined to it are counted. Typical precast sizes: check the operator's or the municipality's standard.</div></div>`;
  }
  return _dwRtGsItemHTML(it);
};
window.dwRtCylMerge = function(id){
  const E = _dwE; if(!E || !E.canEdit) return;
  const it = (E.d.items || []).find(x => x.id === id); if(!it || it.k !== "dc_fm200") return;
  dwEdBegin();
  it.k = "sup_cyl";                                            // its size, tag and links stay
  dwEdChanged(); dwEdPanel();
  if(typeof saveToast === "function") saveToast("Changed to the gas suppression cylinder ✓");
};
const _dwRtGsOnSet = dwGsOnSet;
dwGsOnSet = function(f, obj, val){
  _dwRtGsOnSet(f, obj, val);
  if(!obj) return;
  if(obj.pts && DW_CABLES[obj.t]){
    if(f === "t" && !DW_CABLES[obj.t].pipe){ delete obj.sch; delete obj.pm; }
    if(f === "sch" && String(val) === "40") delete obj.sch;
    if(f === "pm" && val === "a106") delete obj.pm;
    if(f === "lm" && !(Number(obj.lm) > 0)) delete obj.lm;
  }
  if(obj.pts && DW_TRAY[obj.t]){
    if(f === "t" && obj.t !== "conduit") delete obj.mat;
    if(f === "mat" && val === "hdpe" && !(Number(obj.z) < 0)) obj.z = -0.6;
    if(f === "mat" && val !== "hdpe" && Number(obj.z) < 0) delete obj.z;
  }
};

// ════════════════════════════════════════════════════════════════════════════
//  3D
// ════════════════════════════════════════════════════════════════════════════
// Every symbol that has no model of its own: drawn here, never as a dot.
function dw3RtItem(root, it, col, X, Y, mat, z, ceilOf){
  if(typeof _dw3MdKit !== "function") return false;
  const K = _dw3MdKit(mat), g = new THREE.Group(), k = it.k, ceil = typeof DW3_CEIL !== "undefined" && DW3_CEIL.has(k);
  let z0 = z;
  if(k === "sup_noz"){
    K.cyl(g, 0, 0, -0.04, 0.012, 0.04, "#D32F2F");
    K.cyl(g, 0, 0, -0.1, 0.022, 0.06, "#B08D57");
    K.cyl(g, 0, 0, -0.112, 0.048, 0.012, "#B08D57");
  } else if(ceil){
    K.cyl(g, 0, 0, -0.05, 0.055, 0.05, "#F4F4F0");
    K.cyl(g, 0, 0, -0.056, 0.022, 0.006, col, "z", {glow:1});
  } else if(k === "sup_pnl" && typeof dwZx === "function" && dwZx(it)){
    K.box(g, 0, 0, -ZX_SZ[2] / 2, ZX_SZ[0], ZX_SZ[1], ZX_SZ[2], "#D3D7D9");      // v367: the real size
  } else if(k === "sup_pnl"){
    K.box(g, 0, 0, -0.25, 0.12, 0.4, 0.5, "#C62828");
    K.box(g, 0.062, 0, 0.05, 0.004, 0.22, 0.1, "#1B1F24");
    K.box(g, 0.062, -0.1, -0.12, 0.004, 0.05, 0.05, "#FBC02D", {glow:1});
  } else if(k === "sup_abt"){
    K.box(g, 0, 0, -0.06, 0.05, 0.09, 0.12, "#1565C0");
    K.cyl(g, 0.03, 0, 0, 0.022, 0.012, "#F2F2EE", "x");
  } else if(k === "sup_mr"){
    K.box(g, 0, 0, -0.06, 0.05, 0.09, 0.12, "#FBC02D");
    K.cyl(g, 0.03, 0, 0, 0.022, 0.012, "#D32F2F", "x");
  } else if(k === "sup_snd"){
    K.cyl(g, 0.03, 0, 0, 0.06, 0.06, "#D32F2F", "x");
    K.sph(g, 0.06, 0, 0.07, 0.035, "#FFB300", "up", {glow:1});
  } else if(k === "sup_sgn"){
    K.box(g, 0, 0, -0.075, 0.01, 0.4, 0.15, "#C62828");
    K.box(g, 0.006, 0, -0.03, 0.002, 0.34, 0.05, "#F5F5F0", {glow:1});
  } else if(k === "sup_prv"){
    K.box(g, 0, 0, -0.15, 0.12, 0.4, 0.3, "#9AA1A8");
    for(let i = 0; i < 5; i++) K.box(g, 0.062, 0, -0.12 + i * 0.055, 0.006, 0.36, 0.018, "#5A5F66");
  } else if(k === "sup_ps"){
    K.cyl(g, 0, 0, -0.06, 0.03, 0.08, "#9AA1A8");
    // v325: brass pipe fitting below, red switch housing with its cover screws and cable gland
    K.cyl(g, 0, 0, -0.1, 0.012, 0.04, "#B8963E"); K.box(g, 0, 0, 0.02, 0.07, 0.07, 0.06, "#C62828");
    [[-1, -1], [1, 1]].forEach(([a, b]) => K.cyl(g, a * 0.025, b * 0.025, 0.08, 0.004, 0.002, "#DADDE0"));
    K.cyl(g, 0, 0.042, 0.05, 0.008, 0.016, "#2B2F36", "y");
  } else if(k === "ugr_mk"){
    z0 = 0;
    K.box(g, 0, 0, 0, 0.09, 0.09, 0.9, "#FF6F00");
    K.box(g, 0, 0, 0.9, 0.11, 0.11, 0.04, "#212121");
  } else if(k === "acs_mantrap"){
    z0 = 0;
    K.box(g, 0, 0, 0, 1.6, 1.1, 2.2, col, {op:0.12});
    [-0.55, 0.55].forEach(dx => K.box(g, dx, 0, 0, 0.05, 1.1, 2.2, "#B0BEC5", {op:0.45}));
    K.box(g, 0, 0, 2.2, 1.6, 1.1, 0.05, "#90A4AE");
  } else if(typeof DW3_FLOOR !== "undefined" && DW3_FLOOR[k] != null){
    return false;
  } else {
    // any other wall device: its box in the system colour, a white face
    K.box(g, 0, 0, -0.08, 0.06, 0.12, 0.16, col);
    K.box(g, 0.032, 0, -0.06, 0.004, 0.09, 0.12, "#F5F5F0");
  }
  g.position.set(X(Number(it.x) || 0), Y(Number(it.y) || 0), z0);
  g.rotation.z = (Number(it.a) || 0) * Math.PI / 180;
  root.add(g);
  void ceilOf;
  return true;
}
// A manhole or handhole: its collar at ground level, the cover, the chamber below.
function dw3RtMh(K, D, W, H, it){
  const g = new THREE.Group(), o = dwRtMhOpts(it), wall = Math.min(0.15, Math.max(0.06, D * 0.08));
  K.box(g, 0, 0, -H, D + 2 * wall, W + 2 * wall, H, "#9E9E9E", {op:0.25});
  K.box(g, 0, 0, 0, D + 2 * wall, W + 2 * wall, 0.03, "#8A8780");
  K.box(g, 0, 0, 0.03, D * 0.8, W * 0.8, 0.015, DW_RT_COVER[o.cv].c);
  return g;
}
// Where a cable runs: typed in, in its tray, buried, or under the ceiling.
function _dw3RtCabZ(c, T, trays, items, idx, ceilOf){
  if(c.rz > 0) return c.rz;                                     // v375: on its way to a run, over the run's rail (85)
  const z = Number(c.z);
  if(c.z != null && c.z !== "" && isFinite(z) && z !== 0) return z < 0 ? 0.03 : z;
  const tr = (c.tr || []).map(id => trays[id]).find(Boolean);
  if(tr){
    idx[tr.id] = (idx[tr.id] || 0) + 1;
    const tz = Number(tr.z) < 0 ? 0.03 : dwTrayZ(tr);
    if(tr.t === "conduit") return tz;
    const h = (Number(tr.h) || (DW_TRAY[tr.t] || DW_TRAY.tray).dh || 50) / 1000;
    return tz + 0.015 + Math.min(idx[tr.id] * 0.012, h * 0.8);
  }
  const ends = [items[c.from], items[c.to]];
  if(ends.some(it => it && /^ugr_/.test(it.k))) return 0.03;
  const p = c.pts || [];
  const ce = ceilOf(p[0], p[1]);
  return T.pipe ? ce - 0.25 : ce - 0.15;
}
// The height a cable drops to at a device.
function _dw3RtEndZ(it, ceilOf){
  const K = dwKind(it.k); if(!K || K.pole) return null;
  const p = it.p || {}, k = it.k;
  // v370: at the top of a box or of a cabinet on the wall: cables to a box ended at 2 m, above it in the air, and those to a wall cabinet went through it down to 0.6 m
  if(K.rack && dwEnZ(it)) return dwEnZ(it)[1] - 0.02;
  if(K.rack) return (Number(p.u) || 42) * 0.0445 + 0.1;
  if(/^ugr_/.test(k)) return 0.03;
  if(typeof DW3_CEIL !== "undefined" && DW3_CEIL.has(k)) return ceilOf(Number(it.x) || 0, Number(it.y) || 0) + (typeof ceUp === "function" && _dw3 && _dw3.d ? ceUp(it, _dw3.d) : 0) - 0.06;
  if(K.cam) return Number(p.h) > 0 ? Number(p.h) : 3;
  if(K.door){      // v353: to the head of the door, where the lock and the transfer are; it hung in the middle of the doorway
    const d = typeof _dw3 !== "undefined" && _dw3 ? _dw3.d : null, o = p.host && d ? (d.opens || []).find(q => q.id === p.host) : null; return (o && Number(o.ht) > 0 ? Number(o.ht) : 2.1) + 0.08;
  }
  if(typeof DW3_WALL !== "undefined" && DW3_WALL[k] != null) return DW3_WALL[k] + (typeof DW_OW_HALF !== "undefined" && DW_OW_HALF[k] || 0);      // v353: to its top edge, not over its face
  const S = typeof dwMdSize === "function" ? dwMdSize(it) : null;
  if(S && !S.sym) return S.wall ? (DW3_WALL[k] != null ? DW3_WALL[k] : 1.6) : S.H / 1000;
  if(typeof DW3_FLOOR !== "undefined" && DW3_FLOOR[k] != null) return DW3_FLOOR[k];
  return 1.5;
}
// v375: a cable that comes along the slab goes into a rack through its base; it rose through the whole rack to its top
function _dw3RtEndAt(it, ceilOf, z){
  const e = _dw3RtEndZ(it, ceilOf), K = dwKind(it.k); if(e == null || !K || !K.rack || dwEnZ(it)) return e;
  const lo = typeof dw3pLift === "function" && _dw3 ? dw3pLift(it, _dw3.d) : 0; return z < lo + 0.25 ? lo + 0.12 : e;
}
// Cables and discharge pipes as tubes, with their drops.
function dw3RtCables(root, X, Y, mat, ceilOf){
  if(typeof _dw3MdKit !== "function") return;
  const S = _dw3, d = S.d, K = _dw3MdKit(mat), cut = (typeof dw3CutH === "function" ? dw3CutH() : (S.opt && S.opt.cut ? 1.2 : Infinity));
  const trays = {}, items = {}, idx = {};
  (d.trays || []).forEach(t => { trays[t.id] = t; });
  (d.items || []).forEach(it => { items[it.id] = it; });
  const J = typeof dwCkStart === "function" ? dwCkStart(d, K, X, Y, mat, ceilOf, cut, root) : null;      // v375: cables of their own thickness, fixed to the ceiling and the walls (133); pipes are drawn here
  let segs = 0, way = null; const oC = !S.opt || S.opt.cab !== false, oP = !S.opt || S.opt.pipe !== false;      // v367: cables and pipes are shown apart
  if(oC && typeof dwCwLay === "function") try{ way = dwCwLay(d); if(J) dwCkLanes(J, way); }catch(e){ console.warn("3d cable ways", e); }      // v367: along the walls, not across the room
  (d.cables || []).forEach(c => {
    const T = DW_CABLES[c.t] || DW_CABLES.cat6, w = way && way.get(c), p = w ? w.P.flat() : c.pts || []; if(T.pipe ? !oP : !oC) return;
    if(p.length < 4 || segs > 6000) return;
    let z = _dw3RtCabZ(c, T, trays, items, idx, ceilOf); if(J && !T.pipe){      // v375
      if(c.rz > 0) c.rzAt = z; if(z <= 0.03 && typeof dwSiteGroundTop === "function") z += dwSiteGroundTop(d, p); if(z > cut) return; segs += p.length / 2;
      dwCkTake(J, {c, T, w, p, z, E:[c.from, c.to].map((id, i) => {
        const it = items[id], e = it ? _dw3RtEndAt(it, ceilOf, z) : null; if(e == null) return null; const q = (typeof dwPoBoxAt === "function" && dwPoBoxAt(it, d)) || (!w && typeof dwOwEnd === "function" ? dwOwEnd(it, d) || (typeof _cwOutlet === "function" ? _cwOutlet(it, d) : null) : null), n = i ? p.length : 2, h = w && w.ends && w.ends[i];
        return {it, z:Math.min(e, cut), x:X(q ? q[0] : p[n - 2]), y:Y(q ? q[1] : p[n - 1]), n:h && h.length > 3 ? [h[2], h[3]] : dwCkFace(it, d), c:typeof DW3_CEIL !== "undefined" && DW3_CEIL.has(it.k)};
      })}); return;
    }
    if(w) z += z < 1 ? Math.min(w.n * CW_LANE, Math.max(0, ((typeof dw3pVoid === "function" && dw3pVoid(d, p[0], p[1])) || 0.4) - 0.08 - z)) : -w.n * CW_LANE; if(c.rz > 0) c.rzAt = z;      // v375: side by side: down from the ceiling, up from the slab (under a raised floor they went into the slab)
    if(z <= 0.03 && typeof dwSiteGroundTop === "function") z += dwSiteGroundTop(d, p);      // v347: under the asphalt of a site it was not to be seen
    if(z > cut) return;
    const od = Number(c.od) > 0 ? Number(c.od) : T.od || 6;
    const r = Math.max(od / 2000, T.pipe ? 0.02 : 0.018), col = T.c;                 // v317: thicker, easier to see
    // v371: one tube bent round its corners and down to its devices; a pipe keeps its straight lengths and elbows, unless it was drawn as a curve
    if((!T.pipe || c.cv) && typeof dwSpTube === "function" && dwSpTube(K, root, p, X, Y, z, r, col, [c.from, c.to].map((id, i) => {
      const it = items[id]; if(!it || (it.k === "sup_noz" && typeof dw3GpFit === "function")) return null; const e = _dw3RtEndAt(it, ceilOf, z); if(e == null) return null;
      const q = (typeof dwPoBoxAt === "function" && dwPoBoxAt(it, d)) || (!w && typeof dwOwEnd === "function" ? dwOwEnd(it, d) : null), n = i ? p.length : 2; return {z:Math.min(e, cut), x:X(q ? q[0] : p[n - 2]), y:Y(q ? q[1] : p[n - 1])};
    }))){ segs += p.length / 2; return; }
    for(let i = 2; i < p.length; i += 2){
      const ax = X(p[i - 2]), ay = Y(p[i - 1]), bx = X(p[i]), by = Y(p[i + 1]), L = Math.hypot(bx - ax, by - ay);
      if(L < 0.005) continue;
      K.rod(root, [ax, ay, z], [(bx - ax) / L, (by - ay) / L, 0], L, r, col);
      if(i + 2 < p.length && (T.pipe || w)) K.sph(root, bx, by, z, T.pipe ? r * 1.25 : r, col);      // the elbow
      segs++;
    }
    const n = p.length;
    [[c.from, p[0], p[1]], [c.to, p[n - 2], p[n - 1]]].forEach(e => {
      const it = items[e[0]]; if(!it) return;
      if(it.k === "sup_noz" && typeof dw3GpFit === "function") return;           // v316: the nozzle draws its own drop
      const ez = _dw3RtEndAt(it, ceilOf, z); if(ez == null) return;
      const q = (typeof dwPoBoxAt === "function" && dwPoBoxAt(it, d)) || (!w && typeof dwOwEnd === "function" ? dwOwEnd(it, d) : null), x0 = X(e[1]), y0 = Y(e[2]), x1 = q ? X(q[0]) : x0, y1 = q ? Y(q[1]) : y0, lq = Math.hypot(x1 - x0, y1 - y0);      // v353: down the wall to the device, not beside it; v370: and to a box where it hangs on its pole
      if(lq > 0.03) K.rod(root, [x0, y0, z], [(x1 - x0) / lq, (y1 - y0) / lq, 0], lq, r, col);
      const dz = Math.min(ez, cut) - z; if(Math.abs(dz) < 0.05) return; if(w) K.sph(root, x1, y1, z, r, col);
      K.rod(root, [x1, y1, z], [0, 0, dz > 0 ? 1 : -1], Math.abs(dz), r, col);
    });
  });
  if(J) dwCkEnd(J);
  if(oP && typeof dw3GpFit === "function") dw3GpFit(root, X, Y, mat, ceilOf);          // v316: tees, caps, hoses
}
// Conduits are round: at their height (buried ones at the ground), with the drop.
function dw3RtConduit(root, X, Y, mat, ceilOf){
  if(typeof _dw3MdKit !== "function") return;
  const S = _dw3, d = S.d, K = _dw3MdKit(mat), cut = (typeof dw3CutH === "function" ? dw3CutH() : (S.opt && S.opt.cut ? 1.2 : Infinity));
  const J = typeof dwCkStart === "function" ? dwCkStart(d, K, X, Y, mat, ceilOf, cut, root) : null;      // v375: with bends, couplers and saddles (133); those in the ground are drawn here
  (d.trays || []).forEach(t => {
    if(t.t !== "conduit" || (t.pts || []).length < 4) return; if(J && !(Number(t.z) < 0) && dwCkConduit(J, t)) return;
    const p = t.pts, r = (Number(t.w) || DW_TRAY.conduit.dw) / 2000, col = dwRtCondCol(t);
    const z = Number(t.z) < 0 ? 0.03 + r + (typeof dwSiteGroundTop === "function" ? dwSiteGroundTop(d, p) : 0) : dwTrayZ(t);      // v347
    if(z > cut) return;
    for(let i = 2; i < p.length; i += 2){
      const ax = X(p[i - 2]), ay = Y(p[i - 1]), bx = X(p[i]), by = Y(p[i + 1]), L = Math.hypot(bx - ax, by - ay);
      if(L < 0.005) continue;
      K.rod(root, [ax, ay, z], [(bx - ax) / L, (by - ay) / L, 0], L, r, col);
      if(i + 2 < p.length) K.sph(root, bx, by, z, r * 1.15, col);
    }
    const vt = Math.max(0, Number(t.vert) || 0), n = p.length;
    if(vt > 0 && z > 0.1) K.rod(root, [X(p[n - 2]), Y(p[n - 1]), z], [0, 0, -1], Math.min(vt, z), r, col);
  });
  if(J) dwCkEnd(J);
}

// The last function of this file: APP_PARTS waits for it.
function _dwRtReady(){ return true; }
Object.assign(window, {dwRtToggleCabTy:window.dwRtToggleCabTy, dwRtTool:window.dwRtTool, dwRtCylMerge:window.dwRtCylMerge});
