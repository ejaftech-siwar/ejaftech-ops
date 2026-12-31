// ═══════════════════════════════════════════════════════════════════════════
//  GIRÊK · DRAWINGS — the cables and the conduits of each system (v375)
//
//  The list of devices had the same two buttons in every system: "Cable" and
//  "Conduit". Behind them stood one cable for the whole system and one conduit
//  for all of them, PVC of 25 mm. A door got the same alarm cable for its reader,
//  its lock and its contact, and "Cable" under Gas suppression drew a steel pipe.
//   · Each system shows its own cables by what they are for (reader, lock,
//     contact …) and its own conduits by where they go (inside, outside, in the
//     ground), with the material and the size that suit them.
//   · A cable takes the kind that suits the device it starts or ends at, unless
//     one was chosen by hand.
//   · A cable of any system may lie in a conduit of its own, drawn and counted
//     with it, with a check that it is not too full. Fire alarm loops had it.
//   · A conduit knows its system: red for fire, shown and hidden with its system,
//     named in the schedule and in the bill of quantities.
//  A drawing saved before has none of these and looks and counts as it did.
//
//  Data: a run has sys: its system. A cable has cd: {m, w} (134): its conduit.
//
//  Used by 27, 33, 45, 47 and 134. Wraps dwCbOnStart, dwCbOnNew, dwCbChecks,
//  dwCbHintSel, dwCbHintSys, dwCbHintType, dwCbNqLb (45), dwCableFrom, dwSetMode
//  (28) and dwGsBoq (46).
// ═══════════════════════════════════════════════════════════════════════════

// ── What each system is wired with ──────────────────────────────────────────
// c: [cable, what it is for] · d: [material of the conduit, Ø in mm, where it goes]. The first of each is the usual one.
// Loops of the drive-thru detector and earth conductors lie in plastic only: a steel pipe round one conductor chokes it.
const DW_SC = {
  cctv:{c:[["cat6", "Camera"], ["cat6o", "Camera outside"], ["fsm", "Over 90 m"], ["fos2o", "Far pole, gate"], ["coax", "Analogue camera"], ["pwr15", "Supply 230 V"]],
        d:[["pvc", 25, "Inside"], ["gi", 25, "Outside wall"], ["pvcf", 20, "To the camera"], ["hdpe", 50, "In the ground"]]},
  acs: {c:[["rdr", "Card reader"], ["osdp", "Reader on OSDP"], ["lock", "Lock"], ["alm4", "Contact, button"], ["cat6", "Controller, intercom"], ["rs485", "Controller bus"]],
        d:[["pvc", 25, "Door to controller"], ["pvc", 20, "One device"], ["pvcf", 20, "In the door frame"], ["gi", 25, "Outside, gate"], ["hdpe", 50, "To a barrier"]]},
  ids: {c:[["alm4", "Door contact"], ["alm6", "Detector, tamper"], ["alm8", "Keypad, siren"], ["rs485", "Panel bus"], ["cat6", "Panel to network"]],
        d:[["pvc", 20, "One detector"], ["pvc", 25, "Several cables"], ["pvcf", 20, "In a hollow wall"], ["gi", 20, "Outside siren"]]},
  fa:  {c:[["fph30", "Loop, standard"], ["fph120", "Loop, enhanced"], ["f4c", "Sounders, control"]],
        d:[["pvc", 20, "One cable"], ["pvc", 25, "Two cables"], ["emt", 20, "Exposed"], ["gi", 20, "Plant room"], ["pvcf", 20, "To the detector"]]},
  pa:  {c:[["spk", "Speaker line"], ["spkfr", "Voice alarm line"], ["cat6", "Call station"]],
        d:[["pvc", 20, "One line"], ["pvc", 25, "Several lines"], ["pvcf", 20, "To the speaker"], ["gi", 25, "Outside horn"]]},
  net: {c:[["cat6", "Outlet"], ["cat6a", "Access point, 10G"], ["fom", "Rack to rack"], ["fos2o", "To a building"], ["cat6o", "Outside"]],
        d:[["pvc", 25, "Two cables"], ["pvc", 32, "Four cables"], ["pvcf", 25, "To a floor box"], ["emt", 25, "Exposed"], ["hdpe", 110, "In the ground"]]},
  dc:  {c:[["cat6a", "Rack to rack"], ["fom", "Rack to rack, fibre"], ["fmpo", "Fibre trunk, MPO"], ["pw6", "Rack supply"], ["pw16", "To a PDU"]],
        d:[["flex", 32, "Rack supply"], ["emt", 32, "Data, exposed"], ["gi", 50, "To a PDU"], ["pvc", 25, "Sensors"]]},
  pole:{c:[["cat6o", "Camera"], ["fos2o", "Fibre in a duct"], ["fadss", "Fibre, pole to pole"], ["pw4", "Supply"], ["e16", "Earth"]],
        d:[["hdpe", 50, "Low current"], ["hdpe", 63, "Supply"], ["gi", 25, "Up the pole"], ["flex", 20, "To the camera"]]},
  pwr: {c:[["pwr25", "Sockets"], ["pw4", "Air conditioner"], ["pw6", "Water heater"], ["pw16", "Sub-board"], ["pw50", "Main feeder"], ["pwr15", "Lighting"]],
        d:[["pvc", 20, "One circuit"], ["pvc", 25, "Several circuits"], ["gi", 32, "Plant room"], ["flex", 25, "To a machine"], ["hdpe", 110, "In the ground"]]},
  lit: {c:[["pwr15", "Lighting circuit"], ["pwr25", "Long circuit"], ["pw4", "Garden, road"]],
        d:[["pvc", 20, "One circuit"], ["pvcf", 20, "To the lamp"], ["gi", 20, "Plant room, parking"], ["hdpe", 50, "Garden, road"]]},
  matv:{c:[["rg6", "TV outlet"], ["rg11", "Riser"], ["cat6", "IPTV outlet"], ["fsm", "Dish to headend"]],
        d:[["pvc", 25, "To an outlet"], ["pvc", 50, "Riser"], ["pvcf", 20, "In a hollow wall"], ["gi", 25, "On the roof"]]},
  nc:  {c:[["ncb", "Call points"], ["cat6", "IP nurse call"], ["pwr15", "Supply 230 V"]],
        d:[["pvc", 20, "One room"], ["pvc", 25, "Several rooms"], ["pvcf", 20, "To the bed unit"]]},
  bms: {c:[["bmsb", "Bus, sensors"], ["rs485", "Modbus meters"], ["cat6", "BACnet/IP"], ["pwr15", "Controller supply"]],
        d:[["pvc", 20, "Rooms"], ["emt", 20, "Plant room"], ["flex", 20, "To the sensor"], ["gi", 25, "Outside"]]},
  leak:{c:[["leak", "On the floor"], ["alm4", "Detector to panel"], ["rs485", "Panel bus"]],
        d:[["pvc", 20, "Detector to panel"], ["pvcf", 20, "To the detector"]]},
  ern: {c:[["e16", "Equipment bond"], ["e70", "Main bond, ring"], ["ecu", "Roof tape"], ["ldc", "Down conductor"]],
        d:[["pvc", 32, "Down conductor guard"], ["hdpe", 50, "Into the earth pit"]]},
  ftth:{c:[["fdrop", "To a home"], ["fos2o", "In a duct"], ["fos2a", "In the ground"], ["fadss", "Pole to pole"], ["fsm", "Riser, inside"]],
        d:[["hdpe", 50, "To the building"], ["hdpe", 110, "Main duct"], ["pvc", 25, "Riser"], ["pvcf", 20, "Inside a home"]]},
  sup: {c:[["fph30", "Detectors"], ["fph120", "Release, sounders"], ["f4c", "Panel to cylinder"]],
        d:[["pvc", 20, "One cable"], ["emt", 20, "Exposed"], ["gi", 20, "Cylinder room"]]},
  ugr: {c:[["fos2a", "Fibre, buried"], ["fos2o", "Fibre in a duct"], ["cat6o", "Copper in a duct"], ["pw16", "Supply"], ["e16", "Earth"]],
        d:[["hdpe", 110, "Main duct"], ["hdpe", 63, "Supply"], ["hdpe", 50, "Low current"]]},
  pv:  {c:[["pv4", "String"], ["pv6", "Long string"], ["pvb50", "Battery"], ["pw10", "Inverter to board"], ["e16", "Frame earth"], ["rs485", "Meter, monitoring"]],
        d:[["gi", 32, "On the roof"], ["flex", 25, "To the inverter"], ["pvc", 32, "Inside"], ["hdpe", 63, "In the ground"]]},
  dt:  {c:[["dtaud", "Speaker post"], ["dtlp", "Vehicle loop"], ["cat6", "Menu board, timer"], ["pw4", "Board supply"]],
        d:[["hdpe", 50, "Under the lane"], ["pvc", 25, "Inside"], ["gi", 25, "Outside wall"]]},
  env: {c:[["cat6", "Sensor unit"], ["rs485", "Modbus sensors"], ["leak", "Leak sensing"], ["alm4", "Contact, beacon"]],
        d:[["pvc", 20, "Sensors"], ["flex", 20, "Under the floor"]]},
  site:{c:[["pw4", "Garden lights"], ["cat6o", "Camera, Wi-Fi"], ["e16", "Earth"]], d:[["hdpe", 50, "Garden lights"], ["hdpe", 110, "Main duct"]]},
  pk:  {c:[["pw4", "Lighting"], ["pw16", "Car charger"], ["cat6o", "Camera, barrier"]], d:[["gi", 25, "On the ceiling"], ["hdpe", 63, "In the ground"]]},
  road:{c:[["pw6", "Road lighting"], ["pw16", "Feeder"], ["cat6o", "Camera"]], d:[["hdpe", 63, "Lighting"], ["hdpe", 110, "Road crossing"]]},
  veh: {c:[["pw6", "Charger supply"], ["cat6o", "Charger data"]], d:[["hdpe", 63, "In the ground"]]}
};
// An IPTV outlet is a data outlet; the list of the system had coax and fibre only
DW_CB_MORE.matv = ["cat6", "cat6a"];
// What a button says of its cable where the words for the plan are too short or say the use twice
const DW_SC_T = {rdr:"6-core screened", osdp:"2-pair screened", lock:"2\u00D71.0 mm\u00B2", alm4:"4-core alarm", alm6:"6-core alarm", alm8:"8-core screened", rs485:"RS-485 2-pair", spk:"2\u00D71.5 mm\u00B2",
  spkfr:"2\u00D71.5 FR PH120", fph30:"FR 2\u00D71.5 PH30", fph120:"FR 2\u00D71.5 PH120", f4c:"FR 4\u00D71.5 PH120", pwr15:"3\u00D71.5 mm\u00B2", pwr25:"3\u00D72.5 mm\u00B2", pw4:"3\u00D74 mm\u00B2", pw6:"3\u00D76 mm\u00B2",
  pw10:"4\u00D710 mm\u00B2", pw16:"4\u00D716 mm\u00B2", pw50:"4\u00D750 mm\u00B2 SWA", ncb:"Bus cable", bmsb:"2\u00D70.75 screened", leak:"Sensing cable", e16:"16 mm\u00B2 G/Y", e70:"70 mm\u00B2 G/Y",
  ecu:"Tape 25\u00D73 mm", ldc:"50 mm\u00B2 copper", dtaud:"2-pair 18 AWG", dtlp:"Loop wire 18 AWG", pv4:"PV 2\u00D74 mm\u00B2", pv6:"PV 2\u00D76 mm\u00B2", pvb50:"DC 2\u00D750 mm\u00B2", fsm:"Fibre OS2", fom:"Fibre OM4", fos2o:"OS2 loose tube", fos2a:"OS2 armoured",
  fadss:"OS2 ADSS", fdrop:"Drop G.657", fmpo:"MPO OM4"};
// The cable of a device where it is not the usual one of its system
const DW_SC_KIND = {acs_reader:"rdr", acs_bio:"rdr", acs_lock:"lock", acs_rex:"alm4", acs_dc:"alm4", acs_bg:"alm4", acs_icom:"cat6", ids_pir:"alm6", ids_dual:"alm6", ids_glass:"alm6", ids_beam:"alm6", ids_atg:"alm6", ids_mag:"alm4", ids_panic:"alm4",
  ids_kp:"alm8", ids_siren:"alm8", pa_mic:"cat6", net_ap:"cat6a", net_odf:"fsm", tv_stb:"cat6", bms_ws:"cat6", bms_mtr:"rs485", lk_spot:"alm4", lk_gas:"alm4", lk_bcn:"alm4", pw_ac:"pw4", pw_iso:"pw4", pw_mot:"pw4", pw_ev:"pw6", pw_sind:"pw6",
  pw_db:"pw16", lt_post:"pw4", lt_pole:"pw4", sup_det:"fph30", sup_abt:"fph30", sup_mr:"fph30", sup_prv:"fph30", sup_ps:"fph30", sup_pnl:"fph30", sup_snd:"fph120", sup_sgn:"fph120", sup_cyl:"fph120", dt_loop:"dtlp", dt_menu:"cat6", dt_pre:"cat6", dt_ocd:"cat6",
  dt_tmr:"cat6", dt_kds:"cat6", dt_pos:"cat6", env_door:"alm4", env_bcn:"alm4", env_lkm:"leak", ftth_odf:"fos2o", ftth_fdb:"fos2o", ftth_clo:"fos2o", ftth_olt:"fsm", pv_inv:"pv4", pv_batw:"pvb50", pv_batr:"pvb50", pv_bath:"pvb50", pv_mtr:"rs485", pv_ws:"rs485", pv_acdb:"pw10"};
// Those through which many cables go: the other end says which cable it is
const DW_SC_HUB = /^(acs_ctrl|ids_panel|fa_panel|pa_amp|nvr|net_(sw|cab|odf)|nc_ctrl|bms_(ddc|io)|lk_panel|sup_pnl|pw_(tx|gen|ats|mdb|smdb|db|mcc|sups)|lt_lcp|tv_(head|amp|spl|tap|sat|ant)|ftth_(olt|odf|spl|fdb|fat|clo)|pv_\w+|env_(mon|pod)|dt_base|er_\w+|lp_\w+)$/;
// The new cables of a fire alarm have a class: standard, 30 minutes (BS 5839-1)
if(DW_CABLES.fph30) DW_CABLE_BY_SYS.fa = "fph30";

// ── Conduits and their systems ──────────────────────────────────────────────
const DW_SC_SVC = {fa:"fire", sup:"fire", pwr:"pwr", lit:"pwr", pv:"pwr", site:"pwr", pk:"pwr", road:"pwr", veh:"pwr", net:"data", dc:"data", ftth:"data", ern:""};
const _scFire = s => s === "fa" || s === "sup";
// The colour of a conduit where it is not that of its material: red for the fire alarm and the gas suppression
function dwCdCol(t){ return t && _scFire(t.sys) ? DW_FL_RED : ""; }
// "PVC Ø25"
function dwCdSh(q){ const M = DW_RT_CMAT[q && q.m] || DW_RT_CMAT.pvc; return `${M.sh === "PVC-F" ? "flexible PVC" : M.sh === "FLEX" ? "flexible steel" : M.sh} \u00D8${Number(q && q.w) || 20}`; }
// The service of a run in words
function dwScSvcLb(t){ if(t.sys && DW_SYS[t.sys]) return DW_SYS[t.sys].lb; const s = DW_TRAY_SVC.find(x => x[0] === (t.svc || "")); return s && s[0] ? s[1] : ""; }
function dwScCond(sys){ return (DW_SC[sys] || {}).d || [["pvc", 25, "Inside"], ["gi", 25, "Outside"], ["hdpe", 50, "In the ground"]]; }
function dwScCabs(sys, d){
  const out = ((DW_SC[sys] || {}).c || []).filter(q => DW_CABLES[q[0]]).slice(); if(!out.length) dwCbTypesFor(sys, d).filter(t => !DW_CABLES[t].pipe).slice(0, 5).forEach(t => out.push([t, ""]));
  ((d && d.cbX) || []).forEach(x => { if(x.sys === sys && DW_CABLES["x_" + x.id]) out.push(["x_" + x.id, "Your cable"]); }); return out;
}
function dwScLb(t, d){ return DW_SC_T[t] || dwRtCabShort({t}, d) || (DW_CABLES[t] || {}).lb || ""; }

// ── In the list of devices ──────────────────────────────────────────────────
function _scLine(t){ const T = DW_CABLES[t] || DW_CABLES.cat6, k = T.pipe ? 3.6 : 2; return `<svg class="sc-s" viewBox="0 0 26 8" aria-hidden="true"><path d="M1 4H25" fill="none" stroke="${_dwEsc(T.c)}" stroke-width="${k}"${T.dash ? ` stroke-dasharray="${T.dash.map(v => dwRound(v * 1.5, 1)).join(" ")}"` : ""}/></svg>`; }
function _scTube(mat, sys){ const c = dwCdCol({sys}) || (mat === "gi" || mat === "emt" || mat === "imc" ? "#9AA3A9" : mat === "flex" ? "#8F969B" : mat === "hdpe" ? "#2B2E31" : "#CDD2D5"), rib = mat === "flex" || mat === "pvcf";
  return `<svg class="sc-s" viewBox="0 0 26 8" aria-hidden="true"><path d="M3 1.2H22.6a1.6 2.8 0 0 1 0 5.6H3a1.6 2.8 0 0 1 0-5.6z" fill="${c}" stroke="#7A858C" stroke-width=".6"/><ellipse cx="22.6" cy="4" rx="1.6" ry="2.8" fill="#4A5258"/>${rib ? `<path d="M6 1.2v5.6M9 1.2v5.6M12 1.2v5.6M15 1.2v5.6M18 1.2v5.6" stroke="#5F6A70" stroke-width=".7"/>` : ""}</svg>`; }
const _scBtn = (fn, use, sw, ty, cls, say) => `<button type="button" class="sc-c${cls ? " " + cls : ""}" onclick="${fn}" aria-label="${_dwEsc(say || (use ? use + ": " : "") + ty)}"><b>${_dwEsc(use || ty)}</b><i>${sw}${_dwEsc(use ? ty : "")}</i></button>`;
const _scUp = s => s.charAt(0).toUpperCase() + s.slice(1);
const _scRow = (lb, h) => `<div class="sc-r" role="group" aria-label="${lb}"><span>${lb}</span><div>${h.join("")}</div></div>`;
function dwScPal(sys){
  const d = _dwE.d, s = jsArg(sys), fire = _scFire(sys), rows = [], cab = [], q = dwScCabs(sys, d);
  if(sys === "sup") rows.push(_scRow("Pipe", [_scBtn("dwRtTool('pipe','sup')", "Discharge pipe", _scLine("gp25"), dwRtCabShort({t:"gp25"}, d), "red"), _scBtn("dw3pTool('pipe','sup')", "Into the floor void", _scLine("gp25"), "Drop pipe", "red")]));
  if(sys === "fa" && typeof dwFlOpen === "function") cab.push(_scBtn("dwFlOpen()", "\u27F2 Wire the loop", "", "All devices at once", "red"));
  q.forEach(([t, use]) => cab.push(_scBtn(`dwScTool('c',${s},${jsArg(t)})`, use, _scLine(t), dwScLb(t, d), "", `Cable for ${use || sys}: ${(DW_CABLES[t] || {}).lb}`)));
  if(sys === "dc") cab.splice(1, 0, _scBtn("dw3pTool('cable','dc')", "Under the floor", _scLine(q[0][0]), dwScLb(q[0][0], d)));
  if(cab.length){ cab.push(_scBtn(`dwScTool('c',${s},'all')`, "All cables\u2026", "", "Every kind")); rows.push(_scRow("Cable", cab)); }
  const tn = typeof dwTnTool === "function" && dwScCond(sys).some(q => q[0] === "hdpe") ? [_scBtn("dwTnTool()", "Trench", `<svg class="sc-s" viewBox="0 0 26 8" aria-hidden="true"><path d="M1 .8H6V7.2H20V.8H25" fill="none" stroke="#8A6A43" stroke-width="1.4"/><path d="M7 5H19V6.6H7z" fill="#E2CA90"/><circle cx="10.5" cy="4.6" r="1.5" fill="#2B2E31"/><circle cx="15.5" cy="4.6" r="1.5" fill="#2B2E31"/><path d="M8 1.8H18" stroke="#F57C00" stroke-width="1"/></svg>`, "With its section", "", "Trench for ducts and cables in the ground")] : [];      // v376
  rows.push(_scRow("Conduit", (sys === "ugr" ? tn : []).concat(dwScCond(sys).map(([m, w, use]) => _scBtn(`dwScTool('d',${s},${jsArg(m)},${w})`, use, _scTube(m, sys), _scUp((fire ? "red " : "") + dwCdSh({m, w})), "", `Conduit, ${use}: ${fire ? "red " : ""}${dwCdSh({m, w})}`))).concat(sys === "ugr" ? [] : tn, [_scBtn(`dwScTool('d',${s},'')`, "Other size\u2026", "", "And material")])));
  return `<div class="sc">${rows.join("")}</div>`;
}
window.dwScTool = function(kind, sys, a, w){
  const E = _dwE; if(!E || !E.canEdit) return;
  if(kind === "d"){ const q = dwScCond(sys)[0]; E.trayType = "conduit"; E.condSys = sys; E.condMat = DW_RT_CMAT[a] ? a : q[0]; E.traySize = Number(w) || q[1]; dwSetMode("tray"); return; }
  E.rtPipe = false; E.cbSys = sys; E.cbAll = a === "all"; if(!E.cbAll && DW_CABLES[a]) E.cableType = a; else if(!DW_CABLES[E.cableType] || DW_CABLES[E.cableType].pipe || dwCbTypesFor(sys, E.d).indexOf(E.cableType) < 0) E.cableType = dwScCabs(sys, E.d)[0][0];
  dwSetMode("cable"); E.cbHand = E.cbAll ? "" : sys;
};

// ── The cable that suits the device ─────────────────────────────────────────
// E.cbHand: the system for which a cable was chosen by hand; it stays until the tool is opened again
if(typeof window.dwSetMode === "function"){ const _scMode0 = window.dwSetMode; window.dwSetMode = function(){ if(_dwE) _dwE.cbHand = ""; return _scMode0.apply(this, arguments); }; }
if(typeof window.dwCableFrom === "function"){ const _scFrom0 = window.dwCableFrom; window.dwCableFrom = function(){ if(_dwE) _dwE.cbHand = ""; return _scFrom0.apply(this, arguments); }; }
const _scType0 = window.dwCbHintType; window.dwCbHintType = function(v){ const r = _scType0(v), E = _dwE; if(E && v !== "_all" && DW_CABLES[v]){ E.cbHand = E.cbSys || "net"; if(typeof dwCbHintSel === "function") dwEdModeHint(); } return r; };
const _scHub = it => { const K = it && dwKind(it.k); return !K || !!K.rack || !!K.pole || DW_SC_HUB.test(it.k); };
// The usual cable of a system, never a pipe
function dwScDef(sys, d){ const t = _dwCbDefFor(sys, d); return (DW_CABLES[t] || {}).pipe ? dwScCabs(sys, d)[0][0] : t; }
// The cable of a device: the one its like got last on this drawing, else that of the table, else the one that got last a device of its system which is not in the table either, else the usual one of its system
function dwScOwn(it, d){
  if(!it) return ""; const hub = _scHub(it), t = DW_SC_KIND[it.k]; if(!hub){ const I = new Map((d.items || []).map(i => [i.id, i.k])), L = d.cables || [], s = dwKind(it.k).sys, kin = k => k && !DW_SC_KIND[k] && dwKind(k) && dwKind(k).sys === s && !_scHub({k}); let q = "";
    for(let i = L.length - 1; i >= 0; i--){ const c = L[i], T = DW_CABLES[c.t]; if(!T || T.pipe) continue; const a = I.get(c.from), b = I.get(c.to); if(a === it.k || b === it.k) return c.t; if(!q && !t && (kin(a) || kin(b))) q = c.t; } if(q) return q; }
  return t && DW_CABLES[t] ? t : hub ? "" : dwScDef(dwKind(it.k).sys, d);
}
const _scStart0 = dwCbOnStart; dwCbOnStart = function(it){
  const E = _dwE, hand = E && E.cbHand; _scStart0(it); const K = it && dwKind(it.k), pipe = E && (DW_CABLES[E.cableType] || {}).pipe; if(!E || E.rtPipe || !K || hand && hand === E.cbSys) return;
  if(/^(dc_fm200|sup_cyl|sup_noz)$/.test(it.k)){ if(!pipe){ const L = (E.d.cables || []).filter(c => (DW_CABLES[c.t] || {}).pipe); E.cableType = L.length ? L[L.length - 1].t : "gp25"; } return; }      // from a cylinder or a nozzle goes the pipe
  const t = dwScOwn(it, E.d); if(t) E.cableType = t; else if(pipe) E.cableType = dwScDef(K.rack || K.pole ? E.cbSys || "net" : K.sys, E.d);
};
// The conduit the next cable of a system goes into: as chosen, else as the last one of that system lies
function dwScInOf(sys, d){ const q = (_dwE && _dwE.cbIn || {})[sys]; if(q != null) return q; if(typeof dwHdDesign === "function") return dwHdDesign(d, sys, _dwE && _dwE.cbSys === sys ? _dwE.cableType : "").cd;      // v376: as the system is installed (138)
  const L = d.cables || []; for(let i = L.length - 1; i >= 0; i--){ const c = L[i]; if(!c.fl && !(DW_CABLES[c.t] || {}).pipe && dwCbSysOf(c, d) === sys) return c.cd ? `${c.cd.m}|${Number(c.cd.w) || 20}` : ""; } return ""; }
const _scNew0 = dwCbOnNew; dwCbOnNew = function(c, d){
  const E = _dwE, on = E && E.tmp && E.tmp.kind === "cable" && !(DW_CABLES[c.t] || {}).pipe; let say = ""; if(on){
    const at = id => (d.items || []).find(x => x.id === id), a = at(c.from), b = at(c.to), t = !E.cbHand && b && !_scHub(b) && _scHub(a) && !/^sup_noz$/.test(b.k) ? dwScOwn(b, d) : "";
    if(t && t !== c.t){ c.t = t; E.cableType = t; E.cbSys = dwKind(b.k).sys; say = ` ${DW_CABLES[t].lb}, for ${b.tag || dwKind(b.k).lb}.`; }
    const q = dwScInOf(E.cbSys, d); if(q) dwScPut(c, q);
  }
  return say + _scNew0(c, d);
};

// ── In a conduit of its own ─────────────────────────────────────────────────
// c.cd: the conduit; c.nc: it was said that there is none (v376), also where it leaves the conduit it lies in
function dwScPut(c, v){ const was = c.cd && c.cd.m === "hdpe"; if(v){ delete c.nc; const [m, w] = String(v).split("|"); c.cd = {m, w:Number(w) || 20}; if(m === "hdpe" && (c.z == null || c.z === "")) c.z = -0.6; else if(was && m !== "hdpe" && Number(c.z) === -0.6) delete c.z; } else { delete c.cd; if(was && Number(c.z) === -0.6) delete c.z; } }
function dwScOpts(sys, cur, none, short){
  const red = _scFire(sys) ? "red " : "", L = dwScCond(sys).map(([m, w, use]) => [m + "|" + w, `${red}${dwCdSh({m, w})}`, use]), has = new Set(L.map(q => q[0])), M = [], op = (v, lb) => `<option value="${v}" ${v === (cur || "") ? "selected" : ""}>${_dwEsc(lb)}</option>`;
  [["pvc", [20, 25, 32, 40, 50]], ["pvcf", [20, 25, 32]], ["gi", [20, 25, 32, 50]], ["emt", [20, 25, 32]], ["flex", [20, 25, 32]], ["hdpe", [50, 63, 110]]].forEach(([m, S]) => S.forEach(w => { const v = m + "|" + w; if(!has.has(v)) M.push([v, red + dwCdSh({m, w})]); })); if(cur && !has.has(cur) && !M.some(q => q[0] === cur)) M.unshift([cur, red + dwCdSh({m:cur.split("|")[0], w:cur.split("|")[1]})]);
  return op("", none) + L.map(q => op(q[0], short ? "In " + q[1] : `${_scUp(q[1])}, ${_dwPoLc(q[2])}`)).join("") + `<optgroup label="Other">${M.map(q => op(q[0], short ? "In " + q[1] : _scUp(q[1]))).join("")}</optgroup>`;
}
// How full it is: 53, 31 and 40 % for one, two and more cables, as the runs (33)
function dwCdFill(c, w){
  const od = _dwmOd(c), n = Math.max(1, typeof dwCbNq === "function" ? dwCbNq(c) : 1), D = Number(w || c.cd && c.cd.w) || 20, lim = n === 1 ? 53 : n === 2 ? 31 : 40, at = v => 100 * n * od * od / Math.pow(v * 0.85, 2), pct = at(D); return {n, pct, lim, over:pct > lim + 1e-6, next:DW_TRAY.conduit.D.find(v => v > D && at(v) <= lim) || 0};
}
const _scChk0 = dwCbChecks; dwCbChecks = function(c, d){
  const W = _scChk0(c, d); if(c && c.cd){ const F = dwCdFill(c); if(F.over) W.push({t:`${F.n === 1 ? "The cable fills" : F.n + " cables fill"} ${Math.round(F.pct)}% of the ${dwCdSh(c.cd)} conduit, the limit is ${F.lim}%.${F.next ? ` Take \u00D8${F.next}.` : " Take two."}`, std:"NEC chapter 9"}); } return W;
};
// The metres of a cable that are in no run: there its own conduit is
function dwScOwnM(c, d){
  const L = dwCableLen(c, d); if(!L.ok) return 0; const T = (c.tr || []).map(id => (d.trays || []).find(t => t.id === id)).filter(t => t && t.t !== "trench" && (t.pts || []).length >= 4), u = dwUpm(d), p = c.pts || []; if(!T.length) return L.plan + L.vert;
  let all = 0, out = 0; for(let i = 2; i < p.length; i += 2){ const l = Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]), n = Math.max(1, Math.ceil(l / (0.1 * u))); for(let k = 0; k < n; k++){ const f = (k + 0.5) / n, x = p[i - 2] + (p[i] - p[i - 2]) * f, y = p[i - 1] + (p[i + 1] - p[i - 1]) * f; all += l / n; if(!T.some(t => _dwmPolyD(x, y, t.pts) <= _dwmHalf(t, d) + 0.1 * u)) out += l / n; } }
  return all > 0 ? L.plan * out / all + L.vert : 0;
}
// The field in the panel of a cable, in the part "Containment"
function dwScCableHTML(c){
  const E = _dwE, d = E.d, ed = E.canEdit; if((DW_CABLES[c.t] || {}).pipe) return ""; const lg = typeof dwFlModel === "function" && dwFlModel(d).leg.get(c.id); if(lg && _flShow(lg.L)) return c.cd ? `<div class="dw-note">In a ${_dwEsc(dwCdLb(c.cd))} of its own, as the whole ${lg.L.closed ? "loop" : "circuit"}.</div>` : "";
  const sys = dwCbSysOf(c, d), cur = c.cd ? `${c.cd.m}|${Number(c.cd.w) || 20}` : "", F = c.cd ? dwCdFill(c) : null, same = (d.cables || []).filter(x => x !== c && !(DW_CABLES[x.t] || {}).pipe && !x.fl && dwCbSysOf(x, d) === sys), dif = same.filter(x => (x.cd ? `${x.cd.m}|${Number(x.cd.w) || 20}` : "") !== cur).length, m = c.cd ? dwScOwnM(c, d) : 0;
  return `${ed ? `<div class="dw-grid2" style="margin-top:8px">${_dwFld("Conduit of its own", `<select onchange="dwScFix(this.value)">${dwScOpts(sys, cur, "None: clips, or its run")}</select>`, "w")}</div>` : c.cd ? `<div class="dw-note">In a ${_dwEsc(dwCdLb(c.cd))} of its own.</div>` : ""}
    ${F ? `<div class="dw-note" style="margin-bottom:8px">${F.n === 1 ? "The cable fills" : F.n + " cables fill"} ${Math.round(F.pct)}% of it, the limit is ${F.lim}%.${m > 0 ? ` ${dwFmtLen(m)} m counted${(c.tr || []).length ? ", outside its run" : ""}.` : ""} For the cables of several devices in one conduit, draw the conduit: those along it go into it.</div>` : ""}
    ${ed && dif ? `<button type="button" class="btn btn-sm btn-secondary" style="margin-bottom:10px" onclick="dwScAll()">The same for the other ${same.length === 1 ? "cable" : same.length + " cables"} of ${_dwEsc(DW_SYS[sys].lb)}</button>` : ""}`;
}
window.dwScFix = function(v){ const E = _dwE, c = _dwSelObj(); if(!E || !E.canEdit || !c) return; dwEdBegin(); dwScPut(c, v); if(!v) c.nc = 1; (E.cbIn = E.cbIn || {})[dwCbSysOf(c, E.d)] = v; dwEdChanged(); dwEdPanel(); };
window.dwScAll = function(){
  const E = _dwE, c = _dwSelObj(); if(!E || !E.canEdit || !c) return; const d = E.d, sys = dwCbSysOf(c, d), v = c.cd ? `${c.cd.m}|${Number(c.cd.w) || 20}` : "", L = d.cables.filter(x => x !== c && !(DW_CABLES[x.t] || {}).pipe && !x.fl && dwCbSysOf(x, d) === sys); if(!L.length) return;
  dwEdBegin(); L.forEach(x => { dwScPut(x, v); if(!v) x.nc = 1; }); dwEdChanged(); dwEdPanel(); saveToast(`${L.length + 1} cables of ${DW_SYS[sys].lb}: ${v ? "in " + dwCdSh(c.cd) : "no conduit of their own"} \u2713`);
};
const _scNq0 = dwCbNqLb; dwCbNqLb = function(c){ return _scNq0(c) + (c && c.cd ? ` in ${dwCdSh(c.cd)}` : ""); };
// Quantities, by system
const _scBoq0 = dwGsBoq; dwGsBoq = function(d, add){
  _scBoq0(d, add); if(!dwUpm(d)) return; const I = new Map((d.items || []).map(i => [i.id, i])), S = new Map();
  (d.cables || []).forEach(c => { if(!c.cd || !DW_RT_CMAT[c.cd.m]) return; const m = dwScOwnM(c, d); if(!(m > 0)) return; const sys = dwCbSysOf(c, d), k = `${sys}|${c.cd.m}|${Number(c.cd.w) || 20}`, q = S.get(k) || {m:0, f:0, pb:0, s:new Set()}; q.m += m; q.f += c.lv === "sl" || dwHdGr(c) ? 0 : c.dn === "in" ? Math.max(0, m - (dwCableLen(c, d).vert || 0)) : m; q.pb += Math.max(0, Math.ceil(m / 30) - 1) + Math.floor(Math.max(0, (c.pts || []).length / 2 - 2) / 2); [c.from, c.to].forEach(id => { const it = I.get(id), K = it && dwKind(it.k); if(K && _scFire(K.sys) && !/_(panel|pnl|cyl)$/.test(it.k)) q.s.add(id); }); S.set(k, q); });
  S.forEach((q, k) => { const [sys, m, w] = k.split("|"), M = DW_RT_CMAT[m], red = _scFire(sys), g = (DW_SYS[sys] || DW_SYS.net).lb, hard = !/^(flex|pvcf|hdpe)$/.test(m), put = (p, lb, u, n) => { const key = `cd|${p}|${k}`; if(n > 0) add(key, ["", _dwCbLbOv(d, key) || lb, _dwCbModel(d, key), g, u, n]); };
    put("m", `Conduit \u00D8${w} mm, ${_dwPoLc(M.lb)}${red ? ", red" : ""} (${M.std})`, "m", Math.ceil(q.m)); if(hard) put("c", `Coupler ${M.sh} \u00D8${w} mm${red ? ", red" : ""} (estimate)`, "No.", Math.ceil(q.m / 3)); if(m !== "hdpe") put("s", `Saddle for conduit \u00D8${w} mm, every 1.2 m (estimate)`, "No.", Math.ceil(q.f / 1.2));      // v376: none in the slab and in the walls
    if(red) put("b", `Conduit box \u00D8${w} mm at each device, red`, "No.", q.s.size); else if(m !== "hdpe") put("p", `Pull box for \u00D8${w} mm (every 30 m or two bends, estimate)`, "No.", q.pb); });
};

// ── On the tool bars ────────────────────────────────────────────────────────
window.dwScIn = function(v){ const E = _dwE; if(!E) return; (E.cbIn = E.cbIn || {})[E.cbSys] = v; dwEdModeHint(); };
const _scSel0 = dwCbHintSel; dwCbHintSel = function(){
  const h = _scSel0().replace(/<select /g, `<select class="sc-w sc-l" `), E = _dwE; if((DW_CABLES[E.cableType] || {}).pipe) return h; return `${h}<select class="sc-w" aria-label="Conduit of the cable" onchange="dwScIn(this.value)">${dwScOpts(E.cbSys, dwScInOf(E.cbSys, E.d), "No conduit", 1)}</select>`;
};
const _scSys0 = window.dwCbHintSys; window.dwCbHintSys = function(s){ const E = _dwE; if(E) E.cbHand = ""; const r = _scSys0(s); if(E && DW_SYS[s] && (DW_CABLES[E.cableType] || {}).pipe && s !== "sup"){ E.cableType = dwScCabs(s, E.d)[0][0]; dwEdModeHint(); } return r; };
const _scSysOpts = cur => DW_SYS_ORDER.map(s => `<option value="${s}" ${s === cur ? "selected" : ""}>${_dwEsc(DW_SYS[s].lb)}</option>`).join("");
// For which system the next conduit is; another one brings its usual conduit
function dwScForSel(){ const E = _dwE; return `<select class="sc-w" aria-label="For the system" onchange="dwScFor(this.value)"><option value="">For any system</option>${_scSysOpts(E.condSys || "")}</select>`; }
window.dwScFor = function(s){ const E = _dwE; if(!E) return; E.condSys = DW_SYS[s] ? s : ""; if(E.condSys){ const q = dwScCond(s)[0]; E.condMat = q[0]; E.traySize = q[1]; } dwEdModeHint(); dwEdRenderTmp(); };
// A new conduit (47): its material, its system and its service
function dwScNew(t){ const s = _dwE && _dwE.condSys; if(DW_SYS[s]){ t.sys = s; const v = DW_SC_SVC[s]; t.svc = v == null ? "elv" : v; if(!t.svc) delete t.svc; } else t.svc = t.svc || "elv"; }
// "Service" in the panel of a conduit: the kinds there were, or one system
function dwScSvcFld(t){
  const ed = _dwE.canEdit, cur = t.sys && DW_SYS[t.sys] ? "s:" + t.sys : t.svc || ""; return _dwFld("For", `<select ${ed ? "" : "disabled"} onchange="dwScSvc(this.value)">${DW_TRAY_SVC.filter(s => s[0] !== "fire" || cur === "fire").map(s => `<option value="${s[0]}" ${s[0] === cur ? "selected" : ""}>${_dwEsc(s[0] ? s[1] : "\u2014")}</option>`).join("")}<optgroup label="One system">${DW_SYS_ORDER.map(s => `<option value="s:${s}" ${"s:" + s === cur ? "selected" : ""}>${_dwEsc(DW_SYS[s].lb)}</option>`).join("")}</optgroup></select>`);
}
window.dwScSvc = function(v){ const E = _dwE, t = _dwSelObj(); if(!E || !E.canEdit || !t) return; dwEdBegin(); const s = /^s:/.test(v) ? v.slice(2) : ""; if(DW_SYS[s]){ t.sys = s; const q = DW_SC_SVC[s]; t.svc = q == null ? "elv" : q; } else { delete t.sys; t.svc = v; } if(!t.svc) delete t.svc; dwEdChanged(); dwEdPanel(); };

Object.assign(window, {DW_SC, DW_SC_KIND, dwCdCol, dwCdSh, dwCdFill, dwScPal, dwScCabs, dwScCond, dwScOwn, dwScInOf, dwScOwnM, dwScPut, dwScCableHTML, dwScSvcFld, dwScForSel, dwScNew});
