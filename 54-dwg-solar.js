// ════════════════════════════════════════════════════════════════════════════
//  54 · SOLAR PV (v326)
//  A new system, "Solar PV", for the drawings:
//    • PV array: one item is a field of tables — the module (real sizes of
//      today's common types), portrait or landscape, modules up the slope
//      and along the row, the tilt, the lowest edge, rows of tables and
//      their spacing (worked out so a row does not shade the next at noon
//      in mid-winter), the mounting (ground, flat roof, flush on a roof,
//      carport) and the foundations (concrete pads, driven piles, ground
//      screws, ballast blocks, anchors, roof hooks). On a scaled plan it is
//      drawn at its true size, every module shown.
//    • Equipment at real sizes: string, hybrid and central inverters, wall
//      and rack and high-voltage batteries, combiner boxes, DC isolators,
//      MPPT charge controllers, energy meter, PV AC board, changeover /
//      ATS (grid – generator – solar) and the weather station.
//    • 3D: real models drawn in code — modules with their cells and frames,
//      rails, rafters, posts, braces and the foundations; inverters with
//      fins, display and glands; battery modules with their lights.
//    • Cables: solar DC pairs (H1Z2Z2-K, EN 50618) and battery pairs.
//    • BOQ: modules, rails, clamps, frames, feet and foundations per array;
//      an Excel sheet "Solar PV"; a PV tab in the calculators.
//  Sizes are typical of the makers' data sheets; the sums are estimates for
//  planning: the maker's data sheet, a yield tool and the engineer decide.
//  Hooks: dwMdSize / dwMdPrims / dwMdHTML / dwMdBoqNote (34), dw3MdItem
//  (34, 51), dwCbItemBoq (45), dwArchSheets (30), the calculators (52).
// ════════════════════════════════════════════════════════════════════════════

Object.assign(DW_SYS, {
  pv:{lb:"Solar PV", c:"#E09A00", aci:40, layer:"E-SOLAR", asset:"Electrical", match:["solar", "pv", "photovoltaic", "inverter"]}
});
DW_SYS_ORDER.push("pv");

// ── Modules: W (short) × L (long) × T mm, kg, electrical at STC ─────────────
// bVoc = Voc temperature coefficient %/°C; bP = power coefficient %/°C.
const DW_PV_MOD = {
  n72: {lb:"N-type TOPCon 144 half-cell, 580 W", W:1134, L:2278, T:30, kg:27.8, P:580, Voc:52.1, Vmp:43.4, Isc:14.1, Imp:13.4, bVoc:-0.25, bP:-0.29, c:[6, 24]},
  bif: {lb:"Bifacial TOPCon dual-glass 144, 580 W", W:1134, L:2278, T:30, kg:32.0, P:580, Voc:52.1, Vmp:43.4, Isc:14.1, Imp:13.4, bVoc:-0.25, bP:-0.29, c:[6, 24], bi:1},
  m72: {lb:"Mono PERC 144 half-cell, 545 W", W:1134, L:2279, T:35, kg:28.6, P:545, Voc:49.6, Vmp:41.8, Isc:13.9, Imp:13.1, bVoc:-0.27, bP:-0.34, c:[6, 24]},
  n66: {lb:"N-type 132 half-cell (210 mm), 610 W", W:1134, L:2382, T:30, kg:28.5, P:610, Voc:48.1, Vmp:40.1, Isc:16.1, Imp:15.2, bVoc:-0.25, bP:-0.29, c:[6, 22]},
  n54: {lb:"N-type 108 half-cell, 430 W (rooftop)", W:1134, L:1722, T:30, kg:21.3, P:430, Voc:38.8, Vmp:32.6, Isc:14.1, Imp:13.2, bVoc:-0.25, bP:-0.29, c:[6, 18], blk:1},
  m60: {lb:"Mono 120 half-cell, 370 W", W:1038, L:1755, T:35, kg:19.5, P:370, Voc:41.1, Vmp:34.3, Isc:11.4, Imp:10.8, bVoc:-0.28, bP:-0.35, c:[6, 20]},
  p72: {lb:"Polycrystalline 72-cell, 330 W (older)", W:992, L:1956, T:40, kg:22.0, P:330, Voc:46.0, Vmp:37.6, Isc:9.2, Imp:8.8, bVoc:-0.31, bP:-0.40, c:[6, 12], poly:1}
};
const DW_PV_MODE = {
  gnd:  {lb:"Ground mount", ch:0.6, tl:25, fd:"pad"},
  flat: {lb:"Flat roof, tilted frames", ch:0.3, tl:12, fd:"bal"},
  flush:{lb:"Flush on the roof", ch:0.1, tl:0, fd:"hook"},
  cp:   {lb:"Carport (car shade)", ch:2.5, tl:8, fd:"cpad"}
};
const DW_PV_FDN = {
  pad:  {lb:"Concrete pad footing 400 × 400 × 600 mm", m:["gnd"], vol:0.4 * 0.4 * 0.6},
  pile: {lb:"Driven steel pile, C-section, 1.5 m in the ground", m:["gnd"]},
  screw:{lb:"Ground screw Ø 76 mm × 1.6 m", m:["gnd"]},
  bal:  {lb:"Concrete ballast blocks (weight by the wind calculation)", m:["flat"]},
  anc:  {lb:"Base plate with chemical anchors M12 into the slab", m:["flat"]},
  hook: {lb:"Roof hooks / L-feet with EPDM seal", m:["flush"]},
  clamp:{lb:"Clamps on the steel sheet ribs (no holes)", m:["flush"]},
  cpad: {lb:"Column footing 800 × 800 × 900 mm", m:["cp"], vol:0.8 * 0.8 * 0.9}
};
// Sun height at noon on the shortest day, for row spacing.
// v347: Erbil is at 36.2° N. With 33° (the middle of Iraq) the rows stood too close for Erbil: "no shade at
// noon on 21 Dec" was not so there, the front edge of every row but the first was shaded. Farther south it is on the safe side.
const DW_PV_LAT = 36.2;

// ── Symbols ────────────────────────────────────────────────────────────────
Object.assign(DW_KINDS, {
  pv_arr:{sys:"pv", lb:"PV array (modules on a mounting structure)", pre:"PV", na:1,
    g:[_dwR(-1, -0.72, 1, 0.72, 3), ["l", -0.33, -0.72, -0.33, 0.72], ["l", 0.33, -0.72, 0.33, 0.72], ["l", -1, 0, 1, 0], ["l", 1.08, -0.72, 1.08, 0.72]]},
  pv_inv:{sys:"pv", lb:"Inverter, string (grid-tied)", pre:"INV",
    g:[_dwR(-0.8, -0.8, 0.8, 0.8, 1), ["l", -0.8, -0.8, 0.8, 0.8], ["t", "=", -0.38, 0.36, 0.55], ["t", "~", 0.38, -0.38, 0.55]]},
  pv_hyb:{sys:"pv", lb:"Inverter, hybrid (solar + battery)", pre:"HYB",
    g:[_dwR(-0.8, -0.8, 0.8, 0.8, 3), ["l", -0.8, -0.8, 0.8, 0.8], ["t", "=", -0.38, 0.36, 0.55], ["t", "~", 0.38, -0.38, 0.55], _dwR(-0.62, -0.68, -0.22, -0.42, 2)]},
  pv_cinv:{sys:"pv", lb:"Inverter, central (skid)", pre:"CINV",
    g:[_dwR(-1.15, -0.75, 1.15, 0.75, 2), ["l", -1.15, -0.75, 1.15, 0.75], ["t", "=", -0.6, 0.3, 0.5, "w"], ["t", "~", 0.6, -0.3, 0.5, "w"]]},
  pv_batw:{sys:"pv", lb:"Battery, wall (LV LiFePO4)", pre:"BAT",
    g:[_dwR(-0.9, -0.55, 0.78, 0.55, 1), _dwR(0.78, -0.2, 0.98, 0.2, 2), ["l", -0.35, -0.55, -0.35, 0.55], ["l", 0.2, -0.55, 0.2, 0.55], ["t", "+", 0.5, 0, 0.4]]},
  pv_batr:{sys:"pv", lb:"Battery rack (19-inch LV modules)", pre:"BR",
    g:[_dwR(-0.7, -1, 0.7, 1, 1), ["l", -0.7, -0.5, 0.7, -0.5], ["l", -0.7, 0, 0.7, 0], ["l", -0.7, 0.5, 0.7, 0.5], ["t", "+", 0, 0.75, 0.38]]},
  pv_bath:{sys:"pv", lb:"Battery, high-voltage stack", pre:"HVB",
    g:[_dwR(-0.6, -1, 0.6, 1, 3), ["l", -0.6, -0.5, 0.6, -0.5], ["l", -0.6, 0, 0.6, 0], ["l", -0.6, 0.5, 0.6, 0.5], ["t", "HV", 0, 0.75, 0.3]]},
  pv_cmb:{sys:"pv", lb:"PV combiner box (DC, fuses + surge)", pre:"CB", na:1,
    g:[_dwR(-0.9, -0.7, 0.9, 0.7, 1), ["l", -0.9, -0.4, 0.25, 0], ["l", -0.9, 0, 0.25, 0], ["l", -0.9, 0.4, 0.25, 0], ["l", 0.25, 0, 0.9, 0], ["c", 0.25, 0, 0.1, 2]]},
  pv_iso:{sys:"pv", lb:"DC isolator switch", pre:"DCI", na:1,
    g:[_dwR(-0.85, -0.6, 0.85, 0.6, 1), ["l", -0.85, 0, -0.3, 0], ["l", -0.3, 0, 0.3, 0.4], ["l", 0.4, 0, 0.85, 0], ["c", -0.3, 0, 0.09, 2]]},
  pv_cc:{sys:"pv", lb:"MPPT charge controller", pre:"MPPT",
    g:[_dwR(-0.85, -0.7, 0.85, 0.7, 1), ["t", "MPPT", 0, 0, 0.3]]},
  pv_mtr:{sys:"pv", lb:"Energy meter (import / export)", pre:"EM",
    g:[["c", 0, 0, 0.7, 1], ["t", "kWh", 0, 0, 0.3]]},
  pv_acdb:{sys:"pv", lb:"PV AC board (inverter outputs)", pre:"PVDB",
    g:[_dwR(-1, -0.65, 1, 0.65, 2), ["t", "AC", 0, 0, 0.45, "w"]]},
  pv_ats:{sys:"pv", lb:"Changeover / ATS (grid – generator – solar)", pre:"ATS",
    g:[_dwR(-1, -0.65, 1, 0.65, 1), ["t", "ATS", 0, 0, 0.4]]},
  pv_ws:{sys:"pv", lb:"Weather station (sun, wind, module temperature)", pre:"WS",
    g:[["c", 0, 0, 0.36, 3], ["l", 0.5, 0, 0.85, 0], ["l", -0.5, 0, -0.85, 0], ["l", 0, 0.5, 0, 0.85], ["l", 0, -0.5, 0, -0.85],
       ["l", 0.36, 0.36, 0.6, 0.6], ["l", -0.36, -0.36, -0.6, -0.6], ["l", 0.36, -0.36, 0.6, -0.6], ["l", -0.36, 0.36, -0.6, 0.6]]}
});
["pv_arr", "pv_cmb", "pv_iso", "pv_batw", "pv_batr", "pv_bath", "pv_ats", "pv_acdb"].forEach(k => DW_NO_IP.add(k));

// ── Equipment at real sizes (W × D × H mm, kg; wall = hung on a wall) ────────
Object.assign(DW_MODEL, {
  pv_inv:{st:"pv_inv", def:"i10", clr:[1000, 0, 300], ops:[
    {id:"i5",   lb:"5 kW single-phase",    W:365,  D:160, H:365, kg:12, wall:1},
    {id:"i10",  lb:"10 kW three-phase",    W:525,  D:150, H:470, kg:17, wall:1},
    {id:"i20",  lb:"20 kW three-phase",    W:525,  D:260, H:470, kg:25, wall:1},
    {id:"i50",  lb:"50 kW three-phase",    W:1075, D:310, H:605, kg:74, wall:1},
    {id:"i100", lb:"100 kW three-phase",   W:1035, D:365, H:700, kg:90, wall:1},
    {id:"i125", lb:"125 kW three-phase",   W:1050, D:365, H:700, kg:98, wall:1}]},
  pv_hyb:{st:"pv_hyb", def:"h5", clr:[1000, 0, 300], ops:[
    {id:"h5",  lb:"5 kW single-phase, 48 V battery",    W:330, D:232, H:580, kg:21, wall:1},
    {id:"h8",  lb:"8 kW single-phase, 48 V battery",    W:420, D:233, H:670, kg:34, wall:1},
    {id:"h12", lb:"12 kW three-phase, 48 V battery",    W:422, D:279, H:700, kg:34, wall:1},
    {id:"h30", lb:"30 kW three-phase, HV battery",      W:527, D:294, H:894, kg:75, wall:1},
    {id:"h50", lb:"50 kW three-phase, HV battery",      W:527, D:294, H:894, kg:80, wall:1}]},
  pv_cinv:{st:"pv_cinv", len:1, def:"c25", clr:[1500, 1000, 1000], ops:[
    {id:"c12", lb:"≈ 1.25 MVA",                     D:2200, W:1100, H:2200, kg:2200},
    {id:"c25", lb:"≈ 2.5 MVA",                      D:2780, W:1590, H:2320, kg:3400},
    {id:"c45", lb:"≈ 4.5 MVA (on a skid with MV)",   D:6060, W:2440, H:2900, kg:16000}]},
  pv_batw:{st:"pv_batw", def:"b5", clr:[800, 0, 200], ops:[
    {id:"b5",  lb:"5.12 kWh, 51.2 V 100 Ah",  W:480, D:170, H:600, kg:50, wall:1},
    {id:"b10", lb:"10.24 kWh, 51.2 V 200 Ah", W:650, D:230, H:900, kg:95, wall:1},
    {id:"b16", lb:"16 kWh, 51.2 V 314 Ah (floor-standing)", W:650, D:270, H:1100, kg:140}]},
  pv_batr:{st:"pv_batr", def:"r6", clr:[1000, 300, 0], ops:[
    {id:"r4",  lb:"4 modules × 4.8 kWh = 19.2 kWh",  W:600, D:600, H:1000, kg:220, n:4},
    {id:"r6",  lb:"6 modules × 4.8 kWh = 28.8 kWh",  W:600, D:600, H:1350, kg:300, n:6},
    {id:"r8",  lb:"8 modules × 4.8 kWh = 38.4 kWh",  W:600, D:600, H:1650, kg:380, n:8},
    {id:"r10", lb:"10 modules × 4.8 kWh = 48 kWh",   W:600, D:600, H:2000, kg:460, n:10}]},
  pv_bath:{st:"pv_bath", def:"s4", clr:[800, 0, 300], ops:[
    {id:"s3", lb:"7.7 kWh (3 modules)",  W:585, D:298, H:997,  kg:126, n:3},
    {id:"s4", lb:"10.2 kWh (4 modules)", W:585, D:298, H:1229, kg:164, n:4},
    {id:"s5", lb:"12.8 kWh (5 modules)", W:585, D:298, H:1461, kg:202, n:5}]},
  pv_cmb:{st:"pv_cmb", def:"c8", clr:[800, 0, 0], ops:[
    {id:"c2",  lb:"2 strings",  W:300, D:140, H:400, kg:5,  n:2,  wall:1},
    {id:"c4",  lb:"4 strings",  W:400, D:160, H:500, kg:9,  n:4,  wall:1},
    {id:"c8",  lb:"8 strings",  W:500, D:180, H:600, kg:14, n:8,  wall:1},
    {id:"c16", lb:"16 strings", W:700, D:220, H:800, kg:28, n:16, wall:1}]},
  pv_iso:{st:"pv_iso", def:"d32", ops:[
    {id:"d32", lb:"1000 V DC, 32 A, 2 strings", W:190, D:120, H:240, kg:1.5, wall:1},
    {id:"d63", lb:"1500 V DC, 63 A, 4 strings", W:260, D:150, H:320, kg:3, wall:1}]},
  pv_cc:{st:"pv_cc", def:"m60", clr:[600, 0, 200], ops:[
    {id:"m60",  lb:"60 A, 150 V PV",  W:185, D:85,  H:250, kg:3,   wall:1},
    {id:"m100", lb:"100 A, 250 V PV", W:216, D:103, H:295, kg:4.5, wall:1}]},
  pv_mtr:{st:"pv_mtr", def:"e3", ops:[
    {id:"e1", lb:"Single-phase, in its box", W:150, D:90,  H:220, kg:1, wall:1},
    {id:"e3", lb:"Three-phase, in its box",  W:220, D:110, H:300, kg:2, wall:1}]},
  pv_acdb:{st:"pv_acdb", def:"a4", clr:[1000, 0, 0], ops:[
    {id:"a2", lb:"For 2 inverters",           W:400, D:160, H:500,  kg:12, wall:1},
    {id:"a4", lb:"For 4 inverters",           W:600, D:200, H:800,  kg:25, wall:1},
    {id:"a8", lb:"For 8 inverters, floor",    W:800, D:400, H:2000, kg:180}]},
  pv_ats:{st:"pv_ats", def:"t63", clr:[1000, 0, 0], ops:[
    {id:"t63",  lb:"63 A, 4-pole",  W:400, D:200, H:500, kg:15, wall:1},
    {id:"t125", lb:"125 A, 4-pole", W:500, D:250, H:700, kg:28, wall:1},
    {id:"t400", lb:"400 A, 4-pole, floor", W:800, D:500, H:2000, kg:220}]},
  pv_ws:{st:"pv_ws", def:"w1", clr:[1000, 1000, 1000], ops:[
    {id:"w1", lb:"Mast 2.5 m: irradiance, wind, temperature", W:600, D:600, H:2500, kg:25}]}
});
// The array has its own size, worked out from its layout (see dwPvLay).
DW_MODEL.pv_arr = {st:"pv_arr", len:1, def:"lay", clr:[800, 800, 600], ops:[{id:"lay", lb:"PV array", D:2000, W:5000, H:2000, kg:0}]};
// Where wall equipment sits: the height of its bottom edge (m).
const DW_PV_WALLZ = {pv_inv:1.0, pv_hyb:1.0, pv_batw:0.25, pv_cmb:1.2, pv_iso:1.3, pv_cc:1.2, pv_mtr:1.45, pv_acdb:1.1, pv_ats:1.1};

// ── Cables: a route is the + and − pair ─────────────────────────────────────
Object.assign(DW_CABLES, {
  pv4:   {lb:"Solar DC pair, 2 × 1×4 mm² H1Z2Z2-K",     c:"#E65100", dash:[4, 1], od:8.1, pw:1},
  pv6:   {lb:"Solar DC pair, 2 × 1×6 mm² H1Z2Z2-K",     c:"#E65100", dash:[4, 1], od:9.1, pw:1},
  pv10:  {lb:"Solar DC pair, 2 × 1×10 mm² H1Z2Z2-K",    c:"#BF360C", dash:[5, 1], od:10.7, pw:1},
  pvb35: {lb:"Battery DC pair, 2 × 1×35 mm² flexible",  c:"#4E342E", dash:[6, 1, 1, 1], od:17, pw:1},
  pvb50: {lb:"Battery DC pair, 2 × 1×50 mm² flexible",  c:"#4E342E", dash:[6, 1, 1, 1], od:20, pw:1},
  pvb70: {lb:"Battery DC pair, 2 × 1×70 mm² flexible",  c:"#3E2723", dash:[7, 1, 1, 1], od:23, pw:1},
  pvb95: {lb:"Battery DC pair, 2 × 1×95 mm² flexible",  c:"#3E2723", dash:[7, 1, 1, 1], od:26, pw:1},
  pvb120:{lb:"Battery DC pair, 2 × 1×120 mm² flexible", c:"#3E2723", dash:[8, 1, 1, 1], od:29, pw:1}
});
if(typeof DW_CB_BYSYS !== "undefined") DW_CB_BYSYS.pv = ["pv4", "pv6", "pv10", "pvb35", "pvb50", "pvb70", "pvb95", "pvb120", "pw4", "pw6", "pw10", "pw16", "pw25", "pw35", "pw50", "pw70", "pw95", "pw120", "e16", "rs485", "cat6"]
  .filter(k => DW_CABLES[k]);
DW_CABLE_BY_SYS.pv = "pv4";
// v342: their own standard (the BOQ gave H1Z2Z2-K the one of mains power cable), and
// their size on the plan's label, which was cut off ("Solar DC pair, 2 …").
if(typeof DW_RT_STD !== "undefined") Object.assign(DW_RT_STD, {pv4:"EN 50618, 1.5 kV DC", pv6:"EN 50618, 1.5 kV DC", pv10:"EN 50618, 1.5 kV DC",
  pvb35:"IEC 60228 class 5", pvb50:"IEC 60228 class 5", pvb70:"IEC 60228 class 5", pvb95:"IEC 60228 class 5", pvb120:"IEC 60228 class 5"});
if(typeof DW_RT_SHORT !== "undefined") Object.assign(DW_RT_SHORT, {pv4:"PV DC 2×4", pv6:"PV DC 2×6", pv10:"PV DC 2×10",
  pvb35:"Batt DC 2×35", pvb50:"Batt DC 2×50", pvb70:"Batt DC 2×70", pvb95:"Batt DC 2×95", pvb120:"Batt DC 2×120"});

// ════════════════════════════════════════════════════════════════════════════
//  The array's layout
// ════════════════════════════════════════════════════════════════════════════
function _dwpN(v, def, lo, hi){ let x = Number(v); if(!(isFinite(x)) || v === "" || v == null) x = def; return Math.min(hi, Math.max(lo, x)); }
// ── v328: an array with no mounting chosen finds it ─────────────────────────
// Until v327 such an array was a ground mount, so one drawn over a building
// with a roof stood on the ground inside it, through its walls. Now, with
// Mounting left on Automatic, an array whose middle is over a room with a roof
// goes on the roof: on tilted frames on a slab or a flat steel roof, flush on
// a pitched steel roof (at the roof's slope, facing the way it is turned);
// elsewhere it stays a ground mount. A chosen mounting is kept as it is.
const _dwPvDr = new WeakMap(), _dwPvAc = new WeakMap();
function dwPvBind(d){ if(d && Array.isArray(d.items)) d.items.forEach(it => { if(it && it.k === "pv_arr") _dwPvDr.set(it, d); }); return d; }
function _dwPvDOf(it, d){
  if(!it || typeof it !== "object") return null;
  if(d && Array.isArray(d.items)){ _dwPvDr.set(it, d); return d; }
  const k = _dwPvDr.get(it); if(k && (k.items || []).indexOf(it) >= 0) return k;
  const cand = [typeof _dwE !== "undefined" && _dwE ? _dwE.d : null, typeof _dw3 !== "undefined" && _dw3 ? _dw3.d : null];
  for(const c of cand) if(c && Array.isArray(c.items) && c.items.indexOf(it) >= 0){ _dwPvDr.set(it, c); return c; }
  return null;
}
function dwPvAutoMo(it, d){
  const D = _dwPvDOf(it, d);
  if(!D || typeof dwRoomOfPt !== "function" || typeof DW_ROOF_TY === "undefined" || !(D.rooms || []).length) return {mo:"gnd"};
  const x = Number(it.x) || 0, y = Number(it.y) || 0, m = typeof dwArchModel === "function" ? dwArchModel(D) : null;
  const sig = [x, y, Number(it.a) || 0, dwUpm(D) || 0].join("|") + "|" + D.rooms.map(r => r ? [r.id, r.x, r.y, r.rf, r.rs, r.rp, r.rdir, r.h, r.ov].join(",") : "").join(";");
  const c = _dwPvAc.get(it);
  if(c && c.sig === sig && c.m === m) return c.res;
  let res = {mo:"gnd"};
  try{
    const r = dwRoomOfPt(D, x, y);
    if(r && r.rf && DW_ROOF_TY[r.rf]){
      const steel = !!DW_ROOF_TY[r.rf].steel, sh = DW_ROOF_SH[r.rs] ? r.rs : "gable";
      res = {mo:steel && sh !== "flat" ? "flush" : "flat", room:r};
      if(res.mo === "flush"){
        const sl = dwPvSlope(D, x, y);
        if(sl) res.tl = sl.a == null ? 0 : Math.max(0, sl.tilt * Math.cos(((Number(it.a) || 0) - sl.a) * Math.PI / 180));
      }
    }
  }catch(e){ res = {mo:"gnd"}; }
  _dwPvAc.set(it, {sig, m, res});
  return res;
}
// Everything about an array, in metres and degrees. d (v328) is optional: it
// is the drawing the array is in, for the automatic mounting.
function dwPvLay(it, d){
  const p = (it && it.p) || {}, A = DW_PV_MODE[p.mo] ? null : dwPvAutoMo(it, d), mo = A ? A.mo : p.mo, MO = DW_PV_MODE[mo];
  const M = DW_PV_MOD[p.mt] || DW_PV_MOD.n72, mt = DW_PV_MOD[p.mt] ? p.mt : "n72";
  const or = p.or === "L" ? "L" : "P";
  const nr = Math.round(_dwpN(p.nr, mo === "flush" ? 3 : 2, 1, 6)), nc = Math.round(_dwpN(p.nc, 10, 1, 200));
  const rw = mo === "flush" ? 1 : Math.round(_dwpN(p.rw, 1, 1, 60));
  const gap = _dwpN(p.gp, 20, 0, 200) / 1000;
  const tl = _dwpN(p.tl, A && A.tl != null ? dwRound(A.tl, 1) : MO.tl, 0, 60), t = tl * Math.PI / 180;
  const ch = _dwpN(p.ch, MO.ch, 0, 6);
  const up = (or === "P" ? M.L : M.W) / 1000, ac = (or === "P" ? M.W : M.L) / 1000, th = M.T / 1000;
  const S = nr * up + (nr - 1) * gap, Wt = nc * ac + (nc - 1) * gap;
  const Dp = Math.max(0.05, S * Math.cos(t)), rise = S * Math.sin(t);
  // row pitch: no shade at noon on 21 December
  const alt = (90 - DW_PV_LAT - 23.45) * Math.PI / 180;
  const pitchAuto = Dp + (rise > 0 ? rise / Math.tan(alt) : 0) + 0.1;
  const pitch = rw > 1 ? Math.max(Dp + 0.3, _dwpN(p.rp, pitchAuto, 0.5, 60)) : 0;
  const Dt = Dp + (rw - 1) * pitch;
  const n = nr * nc * rw, kwp = n * M.P / 1000;
  const fd = DW_PV_FDN[p.fd] && DW_PV_FDN[p.fd].m.indexOf(mo) >= 0 ? p.fd : MO.fd;
  // the frames under each table, at most ~3 m apart
  const nf = mo === "flush" ? 0 : Math.max(2, Math.ceil(Math.max(0, Wt - 0.6) / 3) + 1);
  const postsPer = mo === "cp" ? 1 : Dp > 4.2 ? 3 : 2;
  const rails = nr * 2;
  const feet = mo === "flush" ? rails * (Math.ceil(Math.max(0.1, Wt - 0.4) / 1.2) + 1) : 0;
  const midC = (nc - 1) * 2 * nr, endC = 4 * nr;
  const top = ch + rise + (mo === "flush" ? 0.12 : 0.16);
  const area = n * M.W * M.L / 1e6, kg = n * M.kg;
  return {p, mo, MO, auto:!!A, autoRoom:A && A.room || null, M, mt, or, nr, nc, rw, gap, tl, t, ch, up, ac, th, S, Wt, Dp, rise, pitch, pitchAuto, Dt, n, kwp, fd, nf, postsPer, rails, feet, midC, endC, top, area, kg,
    posts:nf * postsPer * rw, railLen:rails * Wt * rw};
}

// The array's size, for the plan, the hit test and the schedules.
if(typeof dwMdSize === "function"){
  const _dwpMdSize = dwMdSize;
  dwMdSize = function(it){
    if(!it || it.k !== "pv_arr") return _dwpMdSize(it);
    const L = dwPvLay(it), M = DW_MODEL.pv_arr;
    const o = {id:"lay", lb:`${L.n} × ${L.M.P} W`, D:L.Dt * 1000, W:L.Wt * 1000, H:L.top * 1000, kg:Math.round(L.kg)};
    return {o, M, W:o.W, D:o.D, H:o.H, kg:o.kg, wall:false, sym:(it.p || {}).sz === "sym", custom:false, clr:M.clr, pv:L};
  };
}
if(typeof dwMdBoqNote === "function"){
  const _dwpBoqNote = dwMdBoqNote;
  dwMdBoqNote = function(it){ return it && it.k === "pv_arr" ? "" : _dwpBoqNote(it); };
}

// ── The plan: every table and module, the low (front) edge heavier ──────────
if(typeof dwMdPrims === "function"){
  const _dwpMdPrims = dwMdPrims;
  dwMdPrims = function(it, d, o, col, out){
    if(!it || it.k !== "pv_arr") return _dwpMdPrims(it, d, o, col, out);
    if(!it.id || (o && o.sym)) return false;
    const F = dwMdFoot(it, d); if(!F) return false;
    const L = F.S.pv, u = F.u, x = F.x, y = F.y;
    const ca = Math.cos(F.a * Math.PI / 180), sa = Math.sin(F.a * Math.PI / 180);
    const X = (px, py) => x + px * ca - py * sa, Y = (px, py) => y + px * sa + py * ca;
    const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].flatMap(q => [X(q[0], q[1]), Y(q[0], q[1])]);
    const fill = dwHexMix(col, 0.86), cell = "#1D3557";
    const hd = L.Dt / 2 * u, hw = L.Wt / 2 * u;
    if(!(it.p || {}).noclr && L.mo !== "flush"){
      const c = DW_MODEL.pv_arr.clr.map(m => m / 1000 * u);
      out.push({t:"p", pts:rect(-hd - c[1], -hw - c[2], hd + c[0], hw + c[2]), z:true, st:"#78909C", lw:0.18, dash:[2, 1.2], ly:"clr"});
    }
    const many = L.n > 900, cu = L.ac * u, gu = L.gap * u, uu = L.up * Math.cos(L.t) * u, gpu = L.gap * Math.cos(L.t) * u;
    for(let r = 0; r < L.rw; r++){
      const xf = hd - r * L.pitch * u, xb = xf - L.Dp * u;          // the front (low) edge and the back of this row
      out.push({t:"p", pts:rect(xb, -hw, xf, hw), z:true, st:col, fi:many ? "#2F4A6D" : fill, lw:0.25});
      if(!many){
        for(let i = 0; i < L.nr; i++){
          const a0 = xf - i * (uu + gpu), a1 = a0 - uu;
          for(let j = 0; j < L.nc; j++){
            const b0 = -hw + j * (cu + gu);
            out.push({t:"p", pts:rect(a1, b0, a0, b0 + cu), z:true, st:"#90A4AE", fi:cell, lw:0.08});
          }
        }
      }
      out.push({t:"p", pts:[X(xf, -hw), Y(xf, -hw), X(xf, hw), Y(xf, hw)], z:false, st:col, lw:0.6, dash:null});
    }
    // the tag and what it is
    const th = dwTxtH(d), tag = (o && o.label === false) ? "" : (it.tag || "");
    if(tag){
      const sub = `${L.n} × ${L.M.P} W = ${dwRound(L.kwp, 2)} kWp`;
      const L2 = DW_LABEL_POS[it.lp] || DW_LABEL_POS.br, gap = dwSymR(d) * 0.15;
      const ex = Math.abs(hd * ca) + Math.abs(hw * sa), ey = Math.abs(hd * sa) + Math.abs(hw * ca);
      const tx = x + Math.sign(L2[0]) * (ex + gap), ty = y + Math.sign(L2[1]) * (ey + gap);
      out.push({t:"x", s:tag, x:tx, y:ty, h:th, r:0, al:L2[2], va:L2[3], co:col, b:true});
      out.push({t:"x", s:sub, x:tx, y:ty + (L2[3] === "b" ? th * 1.25 : -th * 1.25), h:th * 0.8, r:0, al:L2[2], va:L2[3], co:col, b:false});
    }
    return true;
  };
}

// ── Properties ──────────────────────────────────────────────────────────────
function dwPvArrHTML(it){
  const E = _dwE, L = dwPvLay(it, E.d), p = it.p || {}, ed = E.canEdit, f = v => Math.round(v).toLocaleString("en-GB");
  const ov = dwPvOverlap(it, E.d, L);
  const num = (fl, lb, v, ph) => _dwFld(lb, `<input type="number" inputmode="decimal" step="any" value="${_dwEsc(v == null ? "" : v)}" placeholder="${_dwEsc(ph)}" ${ed ? `onchange="dwSetP(${jsArg(fl)},this.value,1,1)"` : "disabled"}>`);
  const fds = Object.keys(DW_PV_FDN).filter(k => DW_PV_FDN[k].m.indexOf(L.mo) >= 0).map(k => [k, DW_PV_FDN[k].lb]);
  const slope = L.mo === "flush" && typeof dwhRoofZ === "function" && ed;
  const load = L.area > 0 ? (L.kg + L.railLen * 1.2) / (L.Wt * L.Dp * L.rw) : 0;
  return `<div class="dw-sec"><div class="dw-sh">Solar array</div>
    <div class="dw-grid2">${_dwFld("Module", _dwSel("p.mt", L.mt, Object.keys(DW_PV_MOD).map(k => [k, DW_PV_MOD[k].lb]), true), "w")}
    ${_dwFld("Mounting", _dwSel("p.mo", DW_PV_MODE[p.mo] ? p.mo : "", [["", "Automatic — " + L.MO.lb.toLowerCase()]].concat(Object.keys(DW_PV_MODE).map(k => [k, DW_PV_MODE[k].lb])), true))}
    ${_dwFld("Foundation / fixing", _dwSel("p.fd", L.fd, fds, true))}
    ${_dwFld("Modules", _dwSel("p.or", L.or, [["P", "Portrait (long side up the slope)"], ["L", "Landscape"]], true))}
    ${num("p.nr", "Modules up the slope", p.nr, L.nr)}${num("p.nc", "Modules along a row", p.nc, L.nc)}
    ${L.mo === "flush" ? "" : num("p.rw", "Rows of tables", p.rw, L.rw)}
    ${num("p.tl", "Tilt (°)", p.tl, dwRound(L.tl, 1))}${num("p.ch", "Lowest edge above the base (m)", p.ch, L.ch)}
    ${L.rw > 1 ? num("p.rp", "Row pitch, front to front (m)", p.rp, dwRound(L.pitchAuto, 2)) : ""}
    ${num("p.gp", "Gap between modules (mm)", p.gp, 20)}</div>
    ${slope ? `<button type="button" class="btn btn-sm btn-secondary" onclick="dwPvOnSlope()">📐 Lay it on the roof slope</button>` : ""}
    ${L.auto && L.autoRoom ? `<div class="dw-note">On the roof of ${_dwEsc(dwRoomLabel(L.autoRoom) || "the room")}, found by itself (Mounting: Automatic).</div>` : ""}
    ${ov ? `<div class="dw-warn">${_dwEsc(ov.t)} ${_dwEsc(ov.m)}</div>` : ""}
    <div class="dw-kv"><div><span>Modules</span><b>${L.n} (${L.rw > 1 ? L.rw + " × " : ""}${L.nr} × ${L.nc})</b></div>
      <div><span>Peak power</span><b>${dwRound(L.kwp, 2)} kWp</b></div>
      <div><span>Table</span><b>${dwRound(L.Wt, 2)} × ${dwRound(L.S, 2)} m, top ${dwRound(L.top, 2)} m</b></div>
      <div><span>Field on the plan</span><b>${dwRound(L.Wt, 2)} × ${dwRound(L.Dt, 2)} m</b></div>
      ${L.rw > 1 ? `<div><span>Row pitch</span><b>${dwRound(L.pitch, 2)} m${p.rp == null ? " (no shade at noon on 21 Dec)" : ""}</b></div>` : ""}
      <div><span>Module area</span><b>${dwRound(L.area, 1)} m²</b></div>
      <div><span>Modules weigh</span><b>≈ ${f(L.kg)} kg</b></div>
      ${L.mo === "flat" || L.mo === "flush" ? `<div><span>Roof load (modules + rails)</span><b>≈ ${dwRound(load, 0)} kg/m²${L.fd === "bal" ? " + ballast" : ""}</b></div>` : ""}
      ${L.nf ? `<div><span>Frames</span><b>${L.nf * L.rw} (${L.posts} ${L.mo === "cp" ? "columns" : "posts"})</b></div>` : `<div><span>Roof feet</span><b>${L.feet}</b></div>`}</div>
    <label class="dw-tg"><input type="checkbox" ${p.noclr ? "" : "checked"} ${ed ? `onchange="dwSetP('p.noclr',!this.checked,2,1)"` : "disabled"}><span>Show the walkway around it</span></label>
    <div class="dw-note">The heavy edge is the low, front edge: turn it to face the south. Module sizes and figures are typical of the makers' data sheets; the structure, its foundations or ballast and the roof's strength are for the structural engineer, and the yield for a design tool.</div></div>`;
}
if(typeof dwMdHTML === "function"){
  const _dwpMdHTML = dwMdHTML;
  dwMdHTML = function(it){
    if(it && it.k === "pv_arr") return dwPvArrHTML(it);
    const h = _dwpMdHTML(it);
    if(it && /^pv_/.test(it.k) && h){
      const S = dwMdSize(it), tip = {pv_inv:"Keep at least 300 mm clear above and below and 500 mm in front for the air; out of direct sun.",
        pv_hyb:"Keep at least 300 mm clear around it; the battery cable stays short (a few metres) and sized for the full current.",
        pv_batw:"Indoors, out of the sun, 15–30 °C for a long life; keep clear of the inverter's hot air.",
        pv_batr:"A ventilated room, 15–30 °C; a DC breaker or fuse at each module string.", pv_bath:"Floor-standing on a level floor, against a wall.",
        pv_cmb:"String fuses on + and −, a DC surge protector type 2 and the output isolator inside.", pv_iso:"Lockable, next to the inverter or at the array.",
        pv_ats:"Mechanically interlocked: the grid, the generator and the solar side never meet.", pv_ws:"In the open, at the array's tilt, clear of shade."}[it.k];
      const kwh = S && S.o && S.o.n && it.k !== "pv_cmb" ? (it.k === "pv_batr" ? S.o.n * 4.8 : it.k === "pv_bath" ? S.o.n * 2.56 : 0) : 0;
      return h.replace(/<\/div>\s*$/, `${kwh ? `<div class="dw-note">Stored energy ≈ ${dwRound(kwh, 1)} kWh.</div>` : ""}${tip ? `<div class="dw-note">${tip}</div>` : ""}</div>`);
    }
    return h;
  };
}
// Turn a flush array to face down the roof and take the roof's pitch.
function dwPvSlope(d, x, y){
  if(typeof dwhRoofZ !== "function" || typeof dwUpm !== "function") return null;
  const u = dwUpm(d); if(!u) return null;
  const e = 0.5 * u, z = (a, b) => dwhRoofZ(d, a, b) || 0;
  const z0 = z(x, y); if(!(z0 > 0)) return null;
  const gx = (z(x + e, y) - z(x - e, y)) / 1, gy = (z(x, y + e) - z(x, y - e)) / 1, g = Math.hypot(gx, gy);
  if(g < 0.02) return {tilt:0, a:null};
  return {tilt:Math.atan(g) * 180 / Math.PI, a:Math.atan2(-gy, -gx) * 180 / Math.PI};
}
window.dwPvOnSlope = function(){
  const E = _dwE, it = _dwSelObj(); if(!E || !E.canEdit || !it || it.k !== "pv_arr") return;
  const s = dwPvSlope(E.d, Number(it.x) || 0, Number(it.y) || 0);
  if(!s){ toast("⚠ There is no roof under this array: give the room a roof first"); return; }
  dwEdBegin();
  it.p = it.p || {}; it.p.tl = dwRound(s.tilt, 1); if(s.a != null) it.a = dwRound(s.a, 1);
  dwEdChanged(); dwEdPanel();
  toast(s.a == null ? "The roof is flat here: tilt set to 0°" : `On the slope: ${dwRound(s.tilt, 1)}°, facing down the roof`);
};

// v342: an array placed on a pitched roof or a carport turns to face down the slope,
// the only way it can lie flush on it (it can still be turned by hand).
if(typeof dwPlaceAt === "function"){
  const _dwpPlaceAt = dwPlaceAt;
  dwPlaceAt = function(w){
    const r = _dwpPlaceAt.apply(this, arguments), E = _dwE;
    try{
      const it = E && E.sel && E.sel.t === "item" && E.place && E.place.k === "pv_arr" ? (E.d.items || []).find(x => x.id === E.sel.id) : null;
      if(it && it.k === "pv_arr" && dwPvLay(it, E.d).mo === "flush"){
        const s = dwPvSlope(E.d, Number(it.x) || 0, Number(it.y) || 0);
        if(s && s.a != null){ it.a = dwRound(((s.a % 360) + 360) % 360, 1); dwEdChanged(); }
      }
    }catch(e){}
    return r;
  };
}

// ── BOQ: what one array is made of ──────────────────────────────────────────
function dwPvArrBoq(it, d, add){
  const L = dwPvLay(it, d), sys = DW_SYS.pv.lb, M = L.M, p = it.p || {};
  add("pvmod|" + L.mt + "|" + (p.m || ""), ["", `PV module ${M.lb}, ${M.L} × ${M.W} × ${M.T} mm`, p.m || "", sys, "No.", L.n]);
  const rail = L.mo === "flush" ? "Aluminium rail for roof mounting" : "Aluminium / galvanised steel rail (purlin)";
  add("pvrail|" + L.mo, ["", rail, "", sys, "m", dwRound(L.railLen, 1)]);
  if(L.midC > 0) add("pvmid", ["", "Mid clamp (between modules)", "", sys, "No.", L.midC * L.rw]);   // v342: no line of 0 for one module a row
  add("pvend", ["", "End clamp", "", sys, "No.", L.endC * L.rw]);
  if(L.mo === "flush"){
    add("pvfoot|" + L.fd, ["", DW_PV_FDN[L.fd].lb, "", sys, "No.", L.feet]);
  } else {
    const fr = {gnd:"Ground-mount frame: rafter, posts and brace", flat:"Flat-roof triangle frame (aluminium)", cp:"Carport frame: column, beam and cantilever rafters"}[L.mo];
    add("pvfr|" + L.mo + "|" + dwRound(L.tl, 0), ["", `${fr}, ${dwRound(L.tl, 0)}°`, "", sys, "No.", L.nf * L.rw]);
    const fd = DW_PV_FDN[L.fd];
    if(L.fd === "bal") add("pvbal", ["", fd.lb, "", sys, "No.", L.nf * L.rw]);
    else if(L.fd === "anc") add("pvanc", ["", fd.lb, "", sys, "No.", L.posts]);
    else {
      add("pvfd|" + L.fd, ["", fd.lb, "", sys, "No.", L.posts]);
      if(fd.vol) add("pvconc", ["", "Concrete C25/30 for the footings", "", sys, "m³", dwRound(fd.vol * L.posts, 2)]);
    }
  }
  add("pvbond", ["", "Earth bonding: module and frame bonding clips / jumpers", "", sys, "No.", L.n + L.nf * L.rw]);
  add("pvlbl", ["", "Labels: DC warning, string and isolator labels (set)", "", sys, "Set", 1]);
}
if(typeof dwCbItemBoq === "function"){
  const _dwpItemBoq = dwCbItemBoq;
  dwCbItemBoq = function(it, d, add){
    if(it && it.k === "pv_arr"){ dwPvArrBoq(it, d, add); return true; }
    return _dwpItemBoq(it, d, add);
  };
}
// ── Excel sheet: the arrays ─────────────────────────────────────────────────
if(typeof dwArchSheets === "function"){
  const _dwpSheets = dwArchSheets;
  dwArchSheets = function(d, sheet){
    _dwpSheets.apply(this, arguments);
    try{
      const A = (d.items || []).filter(it => it.k === "pv_arr");
      if(!A.length) return;
      const rows = A.map(it => { const L = dwPvLay(it, d);
        return [it.tag || "", L.M.lb, L.or === "P" ? "Portrait" : "Landscape", `${L.rw > 1 ? L.rw + " × " : ""}${L.nr} × ${L.nc}`, L.n, dwRound(L.kwp, 2), dwRound(L.tl, 1), L.MO.lb, DW_PV_FDN[L.fd].lb,
          dwRound(L.ch, 2), L.rw > 1 ? dwRound(L.pitch, 2) : "", `${dwRound(L.Wt, 2)} × ${dwRound(L.Dt, 2)}`, dwRound(L.area, 1), Math.round(L.kg)]; });
      const tot = A.reduce((s, it) => { const L = dwPvLay(it, d); s.n += L.n; s.k += L.kwp; return s; }, {n:0, k:0});
      rows.push(["Total", "", "", "", tot.n, dwRound(tot.k, 2), "", "", "", "", "", "", "", ""]);
      sheet("Solar PV", "Solar PV arrays (typical sizes — the data sheets, the structural design and a yield tool decide)", ["Tag", "Module", "Orientation", "Rows × up × along", "Modules", "kWp", "Tilt (°)", "Mounting",
        "Foundation / fixing", "Lowest edge (m)", "Row pitch (m)", "Field (m)", "Module area (m²)", "Module weight (kg)"], rows);
    }catch(e){ console.warn("pv sheet", e); }
  };
}

// ════════════════════════════════════════════════════════════════════════════
//  Calculator (a tab of the calculators in 52)
// ════════════════════════════════════════════════════════════════════════════
function dwPvCalcDefaults(d){
  const A = (d.items || []).filter(it => it.k === "pv_arr").map(dwPvLay);
  // v370: with the modules that are the roof of a carport: a car park with 70 kWp on its carports started, and printed, at 10 kWp
  if(typeof dwPkCp === "function") (d.items || []).forEach(it => { if(it.k === "pk_cp"){ const C = dwPkCp(it); if(C.rf === "solar") A.push(C); } });
  const kwp = A.reduce((s, L) => s + L.kwp, 0);
  const hyb = (d.items || []).some(it => it.k === "pv_hyb");
  return {kwp:dwRound(kwp, 2) || 10, mt:A.length ? A[0].mt : "n72", psh:5.5, loss:20, tmin:-5, tmax:70, vmax:hyb ? 500 : 1100, vmin:hyb ? 120 : 200,
    load:0, night:0, aut:1, dod:90, bv:51.2, beff:95};
}
function dwPvCalc(V){
  const n = (v, def) => typeof _dwcN === "function" ? _dwcN(v, def) : (isFinite(parseFloat(v)) ? parseFloat(v) : def);
  const M = DW_PV_MOD[V.mt] || DW_PV_MOD.n72;
  const kwp = Math.max(0, n(V.kwp, 0)), psh = Math.max(0, n(V.psh, 5.5)), pr = Math.min(1, Math.max(0, 1 - n(V.loss, 20) / 100));
  const tmin = n(V.tmin, -5), tmax = n(V.tmax, 70), vmax = Math.max(0, n(V.vmax, 1100)), vmin = Math.max(0, n(V.vmin, 200));
  const vocMax = M.Voc * (1 + M.bVoc / 100 * (tmin - 25)), vmpMin = M.Vmp * (1 + M.bP / 100 * (tmax - 25));
  const sMax = vocMax > 0 ? Math.floor(vmax / vocMax) : 0, sMin = vmpMin > 0 ? Math.ceil(vmin / vmpMin) : 0;
  const mods = Math.ceil(kwp * 1000 / M.P - 1e-9);
  const strings = sMax > 0 ? Math.ceil(mods / sMax) : 0;
  const day = kwp * psh * pr, year = day * 365;
  const load = Math.max(0, n(V.load, 0)), night = Math.max(0, n(V.night, 0)), aut = Math.max(0, n(V.aut, 1));
  const dod = Math.max(1, n(V.dod, 90)) / 100, beff = Math.max(1, n(V.beff, 95)) / 100, bv = Math.max(1, n(V.bv, 51.2));
  const kwpNeed = psh * pr > 0 ? load / (psh * pr) : 0;
  const bkwh = night * aut / (dod * beff), bah = bkwh * 1000 / bv;
  return {M, kwp, mods, day, year, vocMax, vmpMin, sMax, sMin, strings, ok:sMax >= sMin && sMax > 0, iacLo:kwp / 1.3, iacHi:kwp / 1.05,
    kwpNeed, modsNeed:Math.ceil(kwpNeed * 1000 / M.P - 1e-9), bkwh, bah, isc:M.Isc * 1.25,
    psh, loss:(1 - pr) * 100, tmin, tmax, vmax, vmin, load, night, aut, dod:dod * 100, beff:beff * 100, bv};     // v342: the figures used, for the sheet
}
function dwPvCalcBody(V, inp, sel){
  return `<div class="dw-2">${sel("pv", "mt", "Module", V.mt, Object.keys(DW_PV_MOD).map(k => [k, DW_PV_MOD[k].lb]))}${inp("pv", "kwp", "Array size (kWp)", V.kwp)}</div>
    <div class="dw-2">${inp("pv", "psh", "Peak sun hours a day (Iraq ≈ 5–6)", V.psh)}${inp("pv", "loss", "Losses % (heat, dust, cables, inverter)", V.loss)}</div>
    <div class="dw-2">${inp("pv", "tmin", "Coldest morning (°C)", V.tmin)}${inp("pv", "tmax", "Hottest module (°C)", V.tmax)}</div>
    <div class="dw-2">${inp("pv", "vmax", "Inverter max DC input (V)", V.vmax)}${inp("pv", "vmin", "Inverter lowest MPPT voltage (V)", V.vmin)}</div>
    <div class="dw-2">${inp("pv", "load", "Energy used a day (kWh), to size the array", V.load)}${inp("pv", "night", "Energy used at night (kWh), for the battery", V.night)}</div>
    <div class="dw-2">${inp("pv", "aut", "Days of backup", V.aut)}${inp("pv", "dod", "Usable depth % (LiFePO4 ≈ 90)", V.dod)}</div>
    <div class="dw-2">${inp("pv", "bv", "Battery voltage (V)", V.bv)}${inp("pv", "beff", "Battery and inverter efficiency %", V.beff)}</div>
    <div class="dw-note">The array size starts from the arrays on this drawing. Estimates for planning: confirm the yield with a design tool such as PVGIS and the string limits with the inverter maker's tool and data sheets.</div>`;
}
function dwPvCalcResult(V, li){
  const R = dwPvCalc(V);
  return li("Modules", `${R.mods} × ${R.M.P} W`) + li("Energy a day", `≈ ${_dwcFmt(R.day, 1)} kWh`) + li("Energy a year", `≈ ${_dwcFmt(R.year / 1000, 1)} MWh`)
    + li("Modules per string", R.ok ? `${R.sMin} to ${R.sMax}` : "no length fits") + li("Strings at the longest length", R.strings ? String(R.strings) : "—")
    + li("Inverter AC size", `${_dwcFmt(R.iacLo, 1)} – ${_dwcFmt(R.iacHi, 1)} kW`)
    + (R.kwpNeed > 0 ? li("Array for the daily use", `${_dwcFmt(R.kwpNeed, 2)} kWp (${R.modsNeed} modules)`) : "")
    + (R.bkwh > 0 ? li("Battery", `${_dwcFmt(R.bkwh, 1)} kWh = ${_dwcFmt(R.bah, 0)} Ah at ${_dwcFmt(R.bv, 1)} V`) : "")
    + (R.ok ? "" : `<div class="dw-warn">The cold-morning voltage of one module and the inverter's limits leave no string length that works: check the inverter.</div>`);
}
function dwPvCalcRows(V, rows){
  const R = dwPvCalc(V), f = _dwcFmt;
  rows.push({sec:"Solar PV"}, {hd:["ITEM", "VALUE", "BASIS"]});
  rows.push(["Module", R.M.lb, `Voc ${R.M.Voc} V, Vmp ${R.M.Vmp} V, Isc ${R.M.Isc} A (typical data sheet)`]);
  rows.push(["Array", `${_dwcFmt(R.kwp, 2)} kWp, ${R.mods} modules`, "Arrays on this drawing, or entered"]);
  rows.push(["Energy", `≈ ${_dwcFmt(R.day, 1)} kWh a day, ≈ ${_dwcFmt(R.year / 1000, 1)} MWh a year`, `${f(R.psh)} peak sun hours, ${f(R.loss)} % losses — estimate, confirm with PVGIS`]);
  rows.push(["String length", R.ok ? `${R.sMin} to ${R.sMax} modules` : "none fits", `Voc at ${f(R.tmin)} °C = ${f(R.vocMax, 1)} V a module, ${f(R.vmax)} V at most; Vmp at ${f(R.tmax)} °C = ${f(R.vmpMin, 1)} V a module, ${f(R.vmin)} V at least`]);
  rows.push(["Strings", R.strings ? String(R.strings) : "—", `String fuse and cable for ≥ ${_dwcFmt(R.isc, 1)} A (1.25 × Isc)`]);
  rows.push(["Inverter AC", `${_dwcFmt(R.iacLo, 1)} – ${_dwcFmt(R.iacHi, 1)} kW`, "DC/AC ratio 1.05–1.3"]);
  if(R.kwpNeed > 0) rows.push(["Array for the daily use", `${_dwcFmt(R.kwpNeed, 2)} kWp`, `${f(R.load)} kWh a day`]);
  if(R.bkwh > 0) rows.push(["Battery", `${_dwcFmt(R.bkwh, 1)} kWh, ${_dwcFmt(R.bah, 0)} Ah at ${f(R.bv)} V`, `${f(R.night)} kWh at night × ${f(R.aut)} day(s) ÷ (${f(R.dod)} % × ${f(R.beff)} %)`]);
}

// ════════════════════════════════════════════════════════════════════════════
//  3D — real models drawn in code
// ════════════════════════════════════════════════════════════════════════════
const _dwpTexC = {};
// The cells of a module, seen from above: a canvas laid on its top face.
function _dwpModTex(mt, or){
  const key = mt + or; if(_dwpTexC[key]) return _dwpTexC[key];
  const M = DW_PV_MOD[mt] || DW_PV_MOD.n72, T = THREE;
  const nA = M.c[1], nB = M.c[0];                       // cells along the long side, across the short side
  const cv = document.createElement("canvas"), sL = 512, sW = Math.round(512 * M.W / M.L);
  const land = or === "L";
  cv.width = land ? sW : sL; cv.height = land ? sL : sW;
  const g = dw3Cv(cv);
  const frame = M.bi ? "#C9CED3" : M.blk ? "#1B1B1B" : "#B8BEC4", back = M.poly ? "#E8ECF0" : M.blk ? "#101418" : "#F2F4F6";
  g.fillStyle = frame; g.fillRect(0, 0, cv.width, cv.height);
  const fr = 7; g.fillStyle = back; g.fillRect(fr, fr, cv.width - 2 * fr, cv.height - 2 * fr);
  const half = !M.poly, cellW = (sL - 2 * fr - 10) / nA, cellH = (sW - 2 * fr - 6) / nB;
  for(let a = 0; a < nA; a++) for(let b = 0; b < nB; b++){
    let px = fr + 5 + a * cellW + (half && a >= nA / 2 ? 2 : 0) - (half ? 1 : 0), py = fr + 3 + b * cellH;
    let w = cellW - 2, h = cellH - 2;
    if(land){ const t = px; px = py; py = t; const s = w; w = h; h = s; }
    if(M.poly){
      g.fillStyle = (a * 7 + b * 3) % 5 ? "#2F5DA8" : "#3A6BB8"; g.fillRect(px, py, w, h);
      g.fillStyle = "rgba(255,255,255,0.07)"; for(let i = 0; i < 6; i++) g.fillRect(px + (i * 13 + a * 5) % Math.max(1, w - 3), py + (i * 7 + b * 11) % Math.max(1, h - 3), 3, 2);
    } else {
      g.fillStyle = "#0E1A2B"; g.fillRect(px, py, w, h);
      g.fillStyle = "#16263D"; g.fillRect(px + 1, py + 1, w - 2, h - 2);
    }
    // the fingers / busbars across each cell
    g.fillStyle = M.blk ? "rgba(70,80,95,0.35)" : "rgba(170,180,195,0.45)";
    if(land) for(let k = 1; k < 5; k++) g.fillRect(px, py + h * k / 5, w, 0.7); else for(let k = 1; k < 5; k++) g.fillRect(px + w * k / 5, py, 0.7, h);
  }
  const t = new T.CanvasTexture(cv); t.anisotropy = 4;
  t.name = "pv_" + key;                 // v340: each module picture its own name, so GLB / OBJ keep them apart
  return (_dwpTexC[key] = t);
}
// One module, built in its own frame: x up the slope, y along the row, z out of the face.
function _dwpModMats(K, mt, or){
  const M = DW_PV_MOD[mt] || DW_PV_MOD.n72, T = THREE, key = "m" + mt + or;
  K._pv = K._pv || {};
  if(K._pv[key]) return K._pv[key];
  const fr = K.M(M.bi ? "#C9CED3" : M.blk ? "#202224" : "#AEB5BC"), bk = K.M(M.bi ? "#3A4C63" : "#E4E6E8");
  let top;
  try{ top = new T.MeshLambertMaterial({map:_dwpModTex(mt, or), color:new T.Color("#FFFFFF")}); }catch(e){ top = K.M("#15253B"); }
  return (K._pv[key] = [fr, fr, fr, fr, top, bk]);
}
function _dwpModMesh(K, mt, or, up, ac, th){
  const T = THREE, gk = "pvg" + up.toFixed(3) + ac.toFixed(3) + th.toFixed(3);
  K._pv = K._pv || {};
  const geo = K._pv[gk] || (K._pv[gk] = new T.BoxGeometry(up, ac, th));
  const m = new T.Mesh(geo, _dwpModMats(K, mt, or)); m.castShadow = true; m.receiveShadow = true;
  return m;
}
// A C / Z section as a thin box, with a lip for the look.
function _dwpBeam(K, g, x, y, z, dx, dy, dz, c){ return K.box(g, x, y, z, dx, dy, dz, c); }
// The array, in metres; local x = depth with the low edge at +x.
function _dw3PvArray(K, it, d, X0, Y0){
  const L = dwPvLay(it, d), g = new THREE.Group();
  const steel = "#A9B1B8", galv = "#B7BEC4", alu = "#C5CBD0", conc = "#B9B6AE", dark = "#5D6670";
  const hd = L.Dt / 2, hw = L.Wt / 2, tc = Math.cos(L.t), ts = Math.sin(L.t);
  const slab = L.n > 1400;                                 // a very big field: one textured slab per table
  // the frames along each table, evenly spaced, 0.3 m in from the ends
  const fy = [];
  for(let i = 0; i < L.nf; i++) fy.push(L.nf === 1 ? 0 : -hw + 0.3 + (L.Wt - 0.6) * i / (L.nf - 1));
  const railD = 0.04, rafD = L.mo === "flush" ? 0 : 0.07;
  for(let r = 0; r < L.rw; r++){
    const xf = hd - r * L.pitch;                             // the low edge of this table
    // the tilted plane: u up the slope from the low edge, v along the row, n out of the face
    const outer = new THREE.Group(); outer.position.set(xf, 0, L.ch + railD + rafD); outer.rotation.z = Math.PI; g.add(outer);
    const P = new THREE.Group(); P.rotation.y = -L.t; outer.add(P);
    // modules
    if(slab){
      const m = K.box(P, L.S / 2, 0, 0, L.S, L.Wt, L.th, "#1A2B42");
      try{ const tx = _dwpModTex(L.mt, L.or).clone(); tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.repeat.set(L.nr, L.nc); tx.needsUpdate = true;
        if(m) m.material = new THREE.MeshLambertMaterial({map:tx, color:new THREE.Color("#FFFFFF")}); }catch(e){}
    } else {
      for(let i = 0; i < L.nr; i++) for(let j = 0; j < L.nc; j++){
        const m = _dwpModMesh(K, L.mt, L.or, L.up, L.ac, L.th);
        m.position.set(i * (L.up + L.gap) + L.up / 2, -hw + j * (L.ac + L.gap) + L.ac / 2, L.th / 2);
        P.add(m);
      }
      // clamps on the rails between modules
      if(L.n <= 600) for(let i = 0; i < L.nr; i++) [0.25, 0.75].forEach(f => {
        const u = i * (L.up + L.gap) + L.up * f;
        for(let j = 0; j <= L.nc; j++) K.box(P, u, -hw + j * (L.ac + L.gap) - L.gap / 2, L.th - 0.004, 0.05, Math.max(0.012, L.gap + 0.012), 0.012, "#8C949C");
      });
    }
    // rails under the modules, two per module up the slope, the full row long
    for(let i = 0; i < L.nr; i++) [0.25, 0.75].forEach(f => K.box(P, i * (L.up + L.gap) + L.up * f, 0, -railD, 0.04, L.Wt + 0.1, railD, alu));
    if(L.mo === "flush"){
      // feet down to the roof under each rail
      const nfeet = Math.ceil(Math.max(0.1, L.Wt - 0.4) / 1.2) + 1;
      for(let i = 0; i < L.nr; i++) [0.25, 0.75].forEach(f => {
        for(let j = 0; j < nfeet; j++){
          const v = -hw + 0.2 + (L.Wt - 0.4) * j / Math.max(1, nfeet - 1), u = i * (L.up + L.gap) + L.up * f;
          K.box(P, u, v, -railD - (L.ch - 0.01), 0.05, 0.04, L.ch - 0.01, dark);
          K.box(P, u, v, -railD - L.ch, 0.12, 0.08, 0.01, "#2B2F33");
        }
      });
      continue;
    }
    // rafters along the slope under the rails, at each frame
    fy.forEach(v => K.box(P, L.S / 2, -v, -railD - rafD, L.S + 0.1, 0.05, rafD, L.mo === "flat" ? alu : galv));
    // posts, braces, the beam of a carport, the foundations — upright in the table's own frame
    const zAt = s => L.ch + rafD * 0.0 + s * ts;              // underside of the rafter at distance s up the slope
    const xAt = s => xf - s * tc;
    fy.forEach(v => {
      if(L.mo === "cp"){
        const s = L.S / 2, x = xAt(s), z = zAt(s) - 0.02;
        K.box(g, x, v, 0, 0.2, 0.2, Math.max(0.3, z - 0.25), steel);                   // the column, square hollow section
        K.box(g, x, v, Math.max(0.3, z - 0.25), 0.36, 0.24, 0.25, steel);             // the head under the rafter
        K.box(g, x, v, 0, 0.36, 0.36, 0.02, "#6B7075");                                // base plate
        [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, b]) => K.cyl(g, x + a * 0.14, v + b * 0.14, 0.02, 0.012, 0.05, "#3E4348"));
        K.box(g, x, v, -0.05, 0.8, 0.8, 0.05, conc);                                   // the footing's top
        return;
      }
      const sp = L.postsPer === 3 ? [0.12, L.S / 2, L.S - 0.12] : [0.12 * Math.min(1, L.S), L.S - 0.12 * Math.min(1, L.S)];
      sp.forEach((s, k) => {
        const x = xAt(s), z = Math.max(0.05, zAt(s));
        if(L.mo === "flat"){
          K.box(g, x, v, 0, 0.04, 0.04, z, alu);                                      // aluminium leg
        } else {
          K.box(g, x, v, 0, 0.08, 0.06, z, galv);                                     // C-section post
          K.box(g, x - 0.035, v, 0, 0.01, 0.06, z, steel);                            // its web, for the look
        }
        // what it stands on
        if(L.fd === "pad"){ K.box(g, x, v, -0.02, 0.4, 0.4, 0.17, conc); K.box(g, x, v, 0.15, 0.14, 0.14, 0.008, "#6B7075"); }
        else if(L.fd === "screw"){ K.cyl(g, x, v, -0.05, 0.038, 0.2, "#8E979F"); K.box(g, x, v, 0.15, 0.16, 0.16, 0.012, "#6B7075"); }
        else if(L.fd === "pile"){ K.box(g, x, v, -0.03, 0.1, 0.08, 0.05, "#7A6F5C"); }
        else if(L.fd === "anc"){ K.box(g, x, v, 0, 0.16, 0.16, 0.012, "#6B7075"); [[-1, -1], [1, 1]].forEach(([a, b]) => K.cyl(g, x + a * 0.05, v + b * 0.05, 0.012, 0.008, 0.03, "#3E4348")); }
        if(k === 0 && sp.length > 1){
          // a diagonal brace from the front post's foot to the rafter's middle
          const s2 = L.S * 0.6, x2 = xAt(s2), z2 = zAt(s2) - 0.02, x1 = x, z1 = Math.min(0.35, z * 0.4);
          const len = Math.hypot(x2 - x1, z2 - z1);
          if(len > 0.2) K.rod(g, [x1, v + 0.04, z1], [(x2 - x1) / len, 0, (z2 - z1) / len], len, 0.018, galv);
        }
      });
      if(L.fd === "bal"){
        // one long ballast block under each frame
        const xa = xAt(0) + 0.15, xb = xAt(L.S) - 0.15;
        K.box(g, (xa + xb) / 2, v, 0, Math.abs(xa - xb), 0.3, 0.1, conc);
        K.box(g, (xa + xb) / 2, v, 0, Math.abs(xa - xb) + 0.1, 0.06, 0.01, alu);
      }
    });
    if(L.mo === "cp"){
      // the beam along the row on the column heads
      const s = L.S / 2, x = xAt(s), z = zAt(s) - 0.02;
      K.box(g, x, 0, z - 0.25, 0.14, L.Wt, 0.25, steel);
    } else if(L.mo === "gnd" && L.nf > 1){
      // a rear X-brace in the end bays, against the wind along the row
      const s = L.S - 0.12, x = xAt(s) - 0.05, zt = Math.max(0.3, zAt(s) - 0.1), y0 = fy[0], y1 = fy[1], l = Math.hypot(y1 - y0, zt - 0.1);
      if(l > 0.3) K.rod(g, [x, y0, 0.1], [0, (y1 - y0) / l, (zt - 0.1) / l], l, 0.012, galv);
    }
  }
  return g;
}
// Inverters: housing, cooling fins, display, LEDs, DC switch, glands.
// v365: a small light noted for the walk, which lights it as the device says
function _dwpLed(m, i, r){ if(m && m.userData) m.userData.ds = ["pl", i, "#43A047", r]; return m; }
function _dw3PvInv(K, D, W, H, hyb){
  const g = new THREE.Group(), body = hyb ? "#F3F4F5" : "#E9EBED", face = hyb ? "#20262D" : "#D6DADE";
  K.box(g, -D / 2 + 0.01, 0, H * 0.06, 0.02, W * 0.8, H * 0.88, "#5B636B");                            // wall bracket
  K.box(g, 0.01, 0, 0, D - 0.02, W, H, body);                                                          // housing
  K.box(g, D / 2, 0, H * 0.18, 0.012, W * 0.84, H * 0.7, face);                                        // front panel
  if(hyb){
    K.box(g, D / 2 + 0.008, 0, H * 0.62, 0.006, W * 0.42, H * 0.16, "#5DADE2", {glow:1});              // LCD
    [-0.12, -0.04, 0.04, 0.12].forEach(o => K.box(g, D / 2 + 0.008, o * W * 2.2, H * 0.5, 0.008, W * 0.06, H * 0.035, "#9AA4AE"));
  } else {
    K.box(g, D / 2 + 0.008, 0, H * 0.66, 0.004, W * 0.36, H * 0.06, "#263238");                        // LED window
    ["#43A047", "#FDD835", "#E53935"].forEach((c, i) => _dwpLed(K.box(g, D / 2 + 0.011, (i - 1) * W * 0.09, H * 0.675, 0.004, W * 0.04, H * 0.03, c, {glow:1}), i, 0.0065));
  }
  // cooling fins down both sides
  const nf = Math.max(4, Math.round(D / 0.02));
  [-1, 1].forEach(s => { for(let i = 0; i < nf; i++) K.box(g, -D / 2 + 0.02 + (D - 0.04) * (i + 0.5) / nf, s * (W / 2 + 0.012), H * 0.08, 0.004, 0.024, H * 0.84, "#9EA6AE"); });
  // DC switch and cable glands underneath
  K.box(g, D * 0.15, -W * 0.32, -0.03, 0.05, 0.06, 0.03, "#2F3439");
  K.box(g, D * 0.15 + 0.02, -W * 0.32, -0.06, 0.012, 0.07, 0.03, "#E53935");
  const ng = Math.max(4, Math.min(12, Math.round(W / 0.06)));
  for(let i = 0; i < ng; i++) K.cyl(g, 0, -W * 0.2 + W * 0.62 * (i + 0.5) / ng, -0.03, 0.011, 0.03, i < ng - 2 ? "#2B2F33" : "#5F6670");
  return g;
}
function _dw3PvCinv(K, L, W, H){
  const g = new THREE.Group(), c = "#D7DBDF";
  K.box(g, 0, 0, 0, L, W, 0.12, "#3F454B");                                                           // skid
  K.box(g, 0, 0, 0.12, L, W, H - 0.12, c);
  const nd = Math.max(2, Math.round(L / 0.8));
  for(let i = 0; i < nd; i++){
    const x = -L / 2 + L * (i + 0.5) / nd;
    K.box(g, x, W / 2, 0.2, L / nd - 0.04, 0.012, H - 0.4, "#CCD1D6");
    K.box(g, x + L / nd * 0.38, W / 2 + 0.01, H * 0.5, 0.03, 0.02, 0.18, "#2B2F33");
    K.slats(g, x, W / 2 + 0.008, H * 0.66, "y", L / nd * 0.6, H * 0.22, 6, "#9FA6AD", 0.01);
  }
  K.box(g, 0, 0, H, L + 0.04, W + 0.04, 0.04, "#C2C7CC");                                              // roof
  K.slats(g, L / 2 + 0.01, 0, 0.4, "x", W * 0.7, H * 0.5, 10, "#9FA6AD");
  return g;
}
// Batteries
function _dw3PvBatW(K, D, W, H){
  const g = new THREE.Group();
  K.box(g, -D / 2 + 0.01, 0, H * 0.1, 0.02, W * 0.7, H * 0.6, "#5B636B");
  K.box(g, 0.01, 0, 0, D - 0.02, W, H, "#F4F5F6");
  K.box(g, D / 2 + 0.002, 0, H * 0.06, 0.006, W * 0.92, H * 0.1, "#B0B7BE");                           // trim
  for(let i = 0; i < 4; i++) _dwpLed(K.box(g, D / 2 + 0.005, -W * 0.12 + i * W * 0.08, H * 0.78, 0.004, W * 0.05, H * 0.012, "#43A047", {glow:1}), i, 0.005);
  K.cyl(g, D / 2 + 0.006, W * 0.25, H * 0.78, 0.014, 0.008, "#2E7D32", "x");                         // power button
  K.box(g, 0, -W * 0.2, -0.03, D * 0.5, 0.05, 0.03, "#C62828"); K.box(g, 0, W * 0.2, -0.03, D * 0.5, 0.05, 0.03, "#212121");
  return g;
}
function _dw3PvBatR(K, D, W, H, n){
  const g = new THREE.Group(), frame = "#2C3238";
  [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, b]) => K.box(g, a * (D / 2 - 0.02), b * (W / 2 - 0.02), 0, 0.04, 0.04, H, frame));
  K.box(g, 0, 0, H - 0.04, D, W, 0.04, frame); K.box(g, 0, 0, 0, D, W, 0.06, frame);
  K.box(g, -D / 2 + 0.01, 0, 0.06, 0.01, W - 0.08, H - 0.1, "#3A4148", {op:0.85});                     // back panel
  const mh = 0.161, gap = Math.max(0.004, (H - 0.36 - n * mh) / Math.max(1, n)), z0 = 0.1;
  for(let i = 0; i < n; i++){
    const z = z0 + i * (mh + gap);
    K.box(g, -0.02, 0, z, Math.min(0.42, D - 0.1), 0.442, mh - 0.004, "#E6E8EA");                     // the 19-inch module
    K.box(g, D / 2 - 0.08, 0, z, 0.01, 0.482, mh - 0.004, "#CFD3D7");                                // its front
    [-1, 1].forEach(s => K.box(g, D / 2 - 0.07, s * 0.215, z + mh * 0.25, 0.02, 0.012, mh * 0.5, "#9AA1A8"));   // handles
    for(let k = 0; k < 4; k++) _dwpLed(K.box(g, D / 2 - 0.073, -0.12 + k * 0.022, z + mh * 0.62, 0.004, 0.012, 0.008, "#43A047", {glow:1}), k, 0.0045);
    K.box(g, D / 2 - 0.073, 0.09, z + mh * 0.35, 0.004, 0.03, 0.02, "#C62828"); K.box(g, D / 2 - 0.073, 0.13, z + mh * 0.35, 0.004, 0.03, 0.02, "#212121");
  }
  // the control (BMS) unit and breaker on top
  const zt = z0 + n * (mh + gap) + 0.02;
  K.box(g, -0.02, 0, zt, Math.min(0.42, D - 0.1), 0.442, 0.13, "#30363C");
  K.box(g, D / 2 - 0.075, -0.1, zt + 0.03, 0.02, 0.08, 0.07, "#ECEFF1");
  return g;
}
function _dw3PvBatH(K, D, W, H, n){
  const g = new THREE.Group(), mh = 0.232, base = Math.max(0.1, H - n * mh - 0.17);
  K.box(g, 0, 0, 0, D, W, base, "#3B4248");
  for(let i = 0; i < n; i++){
    const z = base + i * mh;
    K.box(g, 0, 0, z, D, W, mh - 0.006, "#F1F2F3");
    K.box(g, D / 2, 0, z + mh * 0.2, 0.006, W * 0.9, mh * 0.04, "#C5CAD0");
  }
  K.box(g, 0, 0, base + n * mh, D, W, 0.17, "#F1F2F3");                                                // control unit
  for(let i = 0; i < 4; i++) _dwpLed(K.box(g, D / 2 + 0.004, (i - 1.5) * W * 0.08, base + n * mh + 0.06, 0.004, W * 0.07, 0.012, "#1E88E5", {glow:1}), i, 0.006);
  return g;
}
// Boxes on the wall: combiner, isolator, controller, meter, board, changeover.
function _dw3PvBox(K, D, W, H, k, n){
  const g = new THREE.Group();
  const col = {pv_cmb:"#DDE1E4", pv_iso:"#E2E4E6", pv_cc:"#1F5FA8", pv_mtr:"#ECEFF1", pv_acdb:"#D9DDE1", pv_ats:"#D9DDE1", pv_cmbg:"#DDE1E4"}[k] || "#DDE1E4";
  K.box(g, 0, 0, 0, D, W, H, col);
  if(k === "pv_cmb"){
    K.box(g, D / 2, 0, H * 0.08, 0.008, W * 0.88, H * 0.84, "#CBD0D4");
    K.box(g, D / 2 + 0.005, 0, H * 0.45, 0.004, W * 0.55, H * 0.32, "#8FB8D0", {op:0.55});           // window over the fuses
    K.cyl(g, D / 2 + 0.02, W * 0.36, H * 0.3, 0.028, 0.03, "#FBC02D", "x");                           // the isolator handle
    K.box(g, D / 2 + 0.036, W * 0.36, H * 0.28, 0.012, 0.014, 0.05, "#D32F2F");
    for(let i = 0; i < (n || 4) * 2; i++) K.cyl(g, 0, -W * 0.38 + W * 0.76 * (i + 0.5) / ((n || 4) * 2), -0.025, 0.008, 0.025, i % 2 ? "#212121" : "#C62828");
  } else if(k === "pv_iso"){
    K.box(g, D / 2, 0, H * 0.3, 0.01, W * 0.6, H * 0.45, "#FBC02D");
    K.cyl(g, D / 2 + 0.02, 0, H * 0.52, 0.03, 0.03, "#D32F2F", "x");
    K.box(g, D / 2 + 0.036, 0, H * 0.42, 0.014, 0.022, H * 0.22, "#D32F2F");
    [-1, 1].forEach(s => K.cyl(g, 0, s * W * 0.25, -0.02, 0.01, 0.02, "#2B2F33"));
  } else if(k === "pv_cc"){
    K.box(g, D / 2, 0, H * 0.45, 0.006, W * 0.5, H * 0.18, "#0D47A1");
    K.box(g, D / 2 + 0.004, 0, H * 0.5, 0.003, W * 0.3, H * 0.08, "#90CAF9", {glow:1});
    for(let i = 0; i < 8; i++) K.box(g, -D / 2 + 0.01 + (D - 0.02) * (i + 0.5) / 8, 0, H, 0.004, W * 0.8, 0.018, "#2B2F33");   // fins on top
    K.box(g, D / 2, 0, 0, 0.01, W, H * 0.2, "#1B1F23");                                               // terminal cover
  } else if(k === "pv_mtr"){
    K.box(g, D / 2, 0, H * 0.3, 0.004, W * 0.6, H * 0.4, "#B3D4E0", {op:0.6});
    K.box(g, D / 2 + 0.003, 0, H * 0.5, 0.003, W * 0.3, H * 0.08, "#A5D6A7", {glow:1});
  } else {
    K.box(g, D / 2, 0, H * 0.04, 0.012, W * 0.92, H * 0.92, "#CDD2D6");                               // door
    K.box(g, D / 2 + 0.01, W * 0.38, H * 0.48, 0.02, 0.025, 0.08, "#2B2F33");                       // lock
    if(k === "pv_ats"){
      K.box(g, D / 2 + 0.008, 0, H * 0.55, 0.006, W * 0.4, H * 0.22, "#263238");
      K.cyl(g, D / 2 + 0.03, 0, H * 0.66, 0.035, 0.03, "#424242", "x");
      K.box(g, D / 2 + 0.05, 0, H * 0.66, 0.012, 0.08, 0.016, "#FBC02D");
      ["#43A047", "#FB8C00", "#E09A00"].forEach((c, i) => K.cyl(g, D / 2 + 0.014, (i - 1) * W * 0.18, H * 0.36, 0.012, 0.01, c, "x", {glow:1}));
    } else K.box(g, D / 2 + 0.008, 0, H * 0.62, 0.006, W * 0.5, H * 0.16, "#7FA6BA", {op:0.6});
  }
  return g;
}
function _dw3PvWs(K, H){
  const g = new THREE.Group(), st = "#B0B7BE";
  K.box(g, 0, 0, -0.05, 0.5, 0.5, 0.05, "#B9B6AE");
  K.box(g, 0, 0, 0, 0.2, 0.2, 0.01, "#6B7075");
  K.cyl(g, 0, 0, 0, 0.03, H, st);
  K.box(g, 0, 0, H - 0.25, 0.04, 1.1, 0.03, st);                                                     // cross-arm
  K.cyl(g, 0, -0.5, H - 0.22, 0.004, 0.22, "#424242");                                               // anemometer
  [0, 2.094, 4.189].forEach(a => { K.rod(g, [0, -0.5, H], [Math.cos(a), Math.sin(a), 0], 0.08, 0.003, "#424242"); K.sph(g, Math.cos(a) * 0.09, -0.5 + Math.sin(a) * 0.09, H, 0.025, "#ECEFF1", "lo"); });
  K.cyl(g, 0, 0.5, H - 0.22, 0.004, 0.18, "#424242");                                                // wind vane
  K.box(g, -0.06, 0.5, H - 0.07, 0.2, 0.004, 0.06, "#ECEFF1");
  const pz = H - 0.4;                                                                                // pyranometer at the array's tilt
  K.box(g, 0.08, 0.25, pz, 0.12, 0.12, 0.02, "#ECEFF1");
  K.sph(g, 0.08, 0.25, pz + 0.03, 0.022, "#E3F2FD", "up", {op:0.7});
  K.box(g, 0.1, -0.25, pz - 0.05, 0.16, 0.12, 0.01, "#15253B");                                      // reference cell
  K.box(g, 0.04, 0, 1.0, 0.12, 0.25, 0.32, "#ECEFF1");                                               // logger box
  return g;
}
function _dw3PvModel(K, it){
  const S = dwMdSize(it); if(!S) return null;
  const D = S.D / 1000, W = S.W / 1000, H = S.H / 1000, n = S.o.n || 0;
  switch(it.k){
    case "pv_inv": return _dw3PvInv(K, D, W, H, false);
    case "pv_hyb": return _dw3PvInv(K, D, W, H, true);
    case "pv_cinv": return _dw3PvCinv(K, D, W, H);
    case "pv_batw": return _dw3PvBatW(K, D, W, H);
    case "pv_batr": return _dw3PvBatR(K, D, W, H, n || 6);
    case "pv_bath": return _dw3PvBatH(K, D, W, H, n || 4);
    case "pv_ws": return _dw3PvWs(K, H);
    default: return _dw3PvBox(K, D, W, H, it.k, n);
  }
}
// v328: an array that stands across a building it is not on, or hangs past
// the roof it is on. Samples its corners, edge middles and middle.
// Answers null, or {t, m, x, y}.
function dwPvOverlap(it, d, L0){
  try{
    if(!it || it.k !== "pv_arr" || !d || !dwUpm(d) || !((d.walls || []).length || (d.rooms || []).length)) return null;
    const L = L0 || dwPvLay(it, d), F = typeof dwFoot === "function" ? dwFoot(it, d) : null; if(!F) return null;
    const a = F.a * Math.PI / 180, ca = Math.cos(a), sa = Math.sin(a), m = typeof dwArchModel === "function" ? dwArchModel(d) : null;
    const pts = [];
    [-0.95, 0, 0.95].forEach(i => [-0.95, 0, 0.95].forEach(j => pts.push([F.x + ca * i * F.hd - sa * j * F.hw, F.y + sa * i * F.hd + ca * j * F.hw])));
    const inWall = (x, y) => !!(m && m.full && m.full.some(q => typeof _dwaInPoly === "function" && _dwaInPoly(x, y, q.poly)));
    const roofOn = L.mo === "flat" || L.mo === "flush";
    let bld = 0, noRoof = 0, room = null;
    pts.forEach(([x, y]) => {
      const r = typeof dwRoomOfPt === "function" ? dwRoomOfPt(d, x, y) : null, z = typeof dwhRoofZ === "function" ? dwhRoofZ(d, x, y) : 0;
      if(r || inWall(x, y)){ bld++; if(r && !room) room = r; }
      if(!(z > 0)) noRoof++;
    });
    const nm = room ? dwRoomLabel(room) || "the building" : "the building", tag = it.tag || "This array";
    if(!roofOn && bld) return {x:F.x, y:F.y, t:`${tag} stands across ${nm} on the ground.`,
      m:bld === pts.length ? "In 3D it goes through the building. Set Mounting to Automatic, or choose a roof mounting, to put it on the roof." : "Part of it goes through the walls: move it off the building, or move it onto the roof and set Mounting to Automatic."};
    if(roofOn && noRoof === pts.length) return {x:F.x, y:F.y, t:`${tag} has no roof under it.`,
      m:"Give the room a roof (tap its name, then Roof & ceiling), or move the array onto a roof."};
    if(roofOn && noRoof) return {x:F.x, y:F.y, t:`${tag} hangs past the edge of the roof.`,
      m:"Move it fully onto the roof, or make it smaller."};
    // v342: a flush array turned across the slope went half into the roof in 3D, without a word
    if(L.mo === "flush"){
      const s = dwPvSlope(d, Number(it.x) || 0, Number(it.y) || 0);
      if(s && s.a != null && s.tilt > 2){
        let da = Math.abs((Number(it.a) || 0) - s.a) % 360; if(da > 180) da = 360 - da;
        if(da > 5) return {x:F.x, y:F.y, t:`${tag} does not face down the roof's slope.`,
          m:"In 3D a side of it stands off the roof or goes into it. Use Lay it on the roof slope in its panel."};
      }
    }
  }catch(e){}
  return null;
}
if(typeof dwClashes === "function"){
  const _dwpClashes = dwClashes;
  dwClashes = function(d){
    const out = _dwpClashes.apply(this, arguments);
    try{
      dwPvBind(d);
      (d.items || []).filter(it => it.k === "pv_arr").forEach(it => {
        const o = dwPvOverlap(it, d); if(!o) return;
        const r = typeof dwRoomOfPt === "function" ? dwRoomOfPt(d, o.x, o.y) : null;
        out.push({k:"check", x:o.x, y:o.y, ids:[it.id], t:o.t, m:o.m, n:out.length + 1, room:r ? dwRoomLabel(r) : ""});
      });
    }catch(e){}
    return out;
  };
}
// The height under an array: the ground, the roof, or the room's ceiling.
function dwPvBaseZ(it, d){
  const L = dwPvLay(it, d), x = Number(it.x) || 0, y = Number(it.y) || 0;
  if(L.mo === "gnd" || L.mo === "cp") return 0;
  const u = typeof dwUpm === "function" ? dwUpm(d) : 0;
  if(L.mo === "flush" && u){
    // the low edge's middle sits on the roof
    const a = (Number(it.a) || 0) * Math.PI / 180, fx = x + Math.cos(a) * L.Dp / 2 * u, fy = y + Math.sin(a) * L.Dp / 2 * u;
    const z = typeof dwhRoofZ === "function" ? dwhRoofZ(d, fx, fy) : 0;
    if(z > 0) return z;
  }
  const z = typeof dwhRoofZ === "function" ? dwhRoofZ(d, x, y) : 0;
  if(z > 0) return z;
  const r = typeof dwRoomOfPt === "function" ? dwRoomOfPt(d, x, y) : null;
  if(r) return typeof dw3pCeil === "function" ? dw3pCeil(d, x, y) : Number(r.h) || 3;
  return 0;
}
if(typeof dw3MdItem === "function"){
  const _dwpMdItem = dw3MdItem;
  dw3MdItem = function(root, it, X, Y, mat){
    if(!it || !/^pv_/.test(it.k) || typeof _dw3MdKit !== "function" || typeof THREE === "undefined") return _dwpMdItem(root, it, X, Y, mat);
    const S3 = typeof _dw3 !== "undefined" ? _dw3 : null, d = S3 && S3.d; if(!d) return _dwpMdItem(root, it, X, Y, mat);
    const S = dwMdSize(it); if(!S || S.sym) return false;
    const K = _dw3MdKit(mat), x = Number(it.x) || 0, y = Number(it.y) || 0;
    let g, z = 0;
    try{
      if(it.k === "pv_arr"){ g = _dw3PvArray(K, it, d); z = dwPvBaseZ(it, d); }
      else {
        g = _dw3PvModel(K, it);
        // v342: wall equipment with a custom size still hangs on its wall (it dropped to the floor)
        if(S.wall || (S.custom && S.o.wall && S.H <= 1300)) z = DW_PV_WALLZ[it.k] != null ? DW_PV_WALLZ[it.k] : 1.2;
        else z = typeof dw3pLift === "function" ? dw3pLift(it, d) : 0;
      }
    }catch(e){ console.warn("pv 3d", e); g = null; }
    if(!g) return false;
    g.position.set(X(x), Y(y), z); g.rotation.z = (Number(it.a) || 0) * Math.PI / 180;
    root.add(g);
    return true;
  };
}

// Answers when the whole Drawings part, up to this file, has loaded.
function _dwSolarReady(){ return true; }
Object.assign(window, {DW_PV_MOD, DW_PV_MODE, DW_PV_FDN, dwPvLay, dwPvArrHTML, dwPvSlope, dwPvArrBoq, dwPvCalcDefaults, dwPvCalc, dwPvCalcBody, dwPvCalcResult, dwPvCalcRows, dwPvBaseZ, dwPvAutoMo, dwPvBind, dwPvOverlap, _dwSolarReady});
