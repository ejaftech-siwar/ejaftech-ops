// Girêk — ELV Drawings (v294) · MEP: power, lighting, containment, data centre
// ═══════════════════════════════════════════════════════════════════════════
//  MEP
//  The drawings grow from ELV into the services an ELV / telecom designer
//  draws beside it, on the same drawing document:
//
//   • Power and lighting: boards (MDB, SMDB, DB, UPS, floor PDU, ATS,
//     generator, transformer), sockets, isolators, light fittings, emergency
//     lighting, exit signs and switches. Every device can be fed from a
//     board on a numbered circuit, and each board gets its load schedule:
//     watts, phase, current, breaker, cable, phase balance and demand.
//   • Containment: cable tray, ladder, wire basket, trunking and conduit,
//     drawn as runs with their real width. Cables are put in containment
//     (by hand, or found from their routes) and each run shows its fill.
//   • Data centre: raised floor with its tile grid, contained hot and cold
//     aisles, rack design load and A/B PDU feeds, cooling capacity against
//     IT load, and the UPS → PDU → rack chain.
//   • More systems: MATV / IPTV, nurse call, BMS, gas and water leak
//     detection, earthing and lightning protection.
//   • Sheets: load schedules, a single-line diagram drawn from the boards,
//     a riser diagram across the floors of a project, the containment and
//     data-centre schedules, and DXF layers named the AIA / NCS way.
//
//  Model (all on the drawing document; no new collection, no rules change):
//    items[].p   db (board item id), cct (circuit), w (load W), ph ("" auto,
//                "L1" "L2" "L3" or "3"); boards also: fed (board id), fedTag
//                (a board on another floor), fed2 (second source), sph (the
//                phase a 1-phase board hangs on), inc (incomer A), way, df (%),
//                pf, kva, upf, fb (feeder breaker A), fcab (feeder cable),
//                cc {circuit: {d, cb, ph, cab}} overrides.
//                Racks also: kw (design kW), pdua / pdub (kW), up (uplink rack
//                tag), upc (uplink cable type). Cooling units: kw.
//    trays[]     {id, t, w, h (mm), pts, tag, z (m above floor), vert (m),
//                svc, note}
//    cables[]    tr (tray ids the cable runs in), od (mm, overrides the type)
//    zones[]     "rf" raised floor: ts (tile mm), fh (floor height mm);
//                hot / cold aisles: cont (contained)
//  Loads 33-dwg-mep.js after 27–32: it adds to their catalogues at load time
//  and the other modules call into it only where it exists.
// ═══════════════════════════════════════════════════════════════════════════

// ── Systems ──────────────────────────────────────────────────────────────────
Object.assign(DW_SYS, {
  pwr: {lb:"Power",                c:"#EE6600", aci:30,  layer:"E-POWR",   asset:"Electrical",
        match:["electrical", "switchboard", "distribution board", "power distribution"]},
  lit: {lb:"Lighting",             c:"#A67C00", aci:42,  layer:"E-LITE",   asset:"Lighting",
        match:["lighting"]},
  matv:{lb:"MATV / IPTV",          c:"#FF11CC", aci:220, layer:"ELV-MATV", asset:"MATV / IPTV",
        match:["matv", "iptv", "satellite", "television"]},
  nc:  {lb:"Nurse Call",           c:"#CC77CC", aci:211, layer:"ELV-NC",   asset:"Nurse Call",
        match:["nurse"]},
  bms: {lb:"BMS",                  c:"#663366", aci:232, layer:"ELV-BMS",  asset:"BMS",
        match:["bms", "building management"]},
  leak:{lb:"Leak Detection",       c:"#9988AA", aci:9, layer:"ELV-LEAK", asset:"Leak Detection",
        match:["leak", "gas detection"]},
  ern: {lb:"Earthing & Lightning", c:"#668866", aci:84,  layer:"E-GRND",   asset:"Earthing",
        match:["earthing", "grounding", "lightning"]},
});
DW_SYS_ORDER.push("pwr", "lit", "matv", "nc", "bms", "leak", "ern");

// ── Symbols ──────────────────────────────────────────────────────────────────
// Same unit-circle glyphs as 27-drawings.js. A few shorthands:
const _dwmBoxT = (txt, s) => [["p", [-1, -0.62, 1, -0.62, 1, 0.62, -1, 0.62], 1, 2], ["t", txt, 0, 0, s || 0.5, "w"]];   // filled box, white text
const _dwmBoxW = (txt, s) => [["p", [-1, -0.62, 1, -0.62, 1, 0.62, -1, 0.62], 1, 1], ["t", txt, 0, 0, s || 0.5]];        // white box, coloured text
const _dwmCirT = (txt, s) => [["c", 0, 0, 0.8, 1], ["t", txt, 0, 0, s || 0.7]];
const _dwmSock = [["a", -0.25, 0, 0.75, -90, 90], ["l", -0.25, -0.75, -0.25, 0.75]];
const _dwmX = r => [["l", -r, -r, r, r], ["l", -r, r, r, -r]];
const _dwmBow = [["p", [-0.9, -0.6, 0.9, 0.6, 0.9, -0.6, -0.9, 0.6], 1, 1]];
// w: watts a new symbol starts with · ph: its phase · panel: a board ·
// src: a source (transformer, generator) · cool: a cooling unit (kW) ·
// ip: has an IP address · na: a passive item, not an asset · lay: DXF layer
Object.assign(DW_KINDS, {
  // Power
  pw_tx:   {sys:"pwr", lb:"Transformer",                    pre:"TR",   panel:1, src:1, lay:"E-POWR-EQPM",
    g:[["c", -0.38, 0, 0.6, 1], ["c", 0.38, 0, 0.6, 0]]},
  pw_gen:  {sys:"pwr", lb:"Generator",                      pre:"GEN",  panel:1, src:1, lay:"E-POWR-EQPM",
    g:[["c", 0, 0, 0.9, 1], ["t", "G", 0, 0.12, 0.75], ["a", -0.25, -0.42, 0.22, 0, 180], ["a", 0.19, -0.42, 0.22, 180, 360]]},
  pw_ats:  {sys:"pwr", lb:"ATS / changeover switch",        pre:"ATS",  panel:1, lay:"E-POWR-PANL", g:_dwmBoxW("ATS", 0.5)},
  pw_mdb:  {sys:"pwr", lb:"Main distribution board (MDB)",  pre:"MDB",  panel:1, lay:"E-POWR-PANL", g:_dwmBoxT("MDB", 0.5)},
  pw_smdb: {sys:"pwr", lb:"Sub-main board (SMDB)",          pre:"SMDB", panel:1, lay:"E-POWR-PANL", g:_dwmBoxT("SMDB", 0.42)},
  pw_db:   {sys:"pwr", lb:"Distribution board (DB)",        pre:"DB",   panel:1, lay:"E-POWR-PANL",
    g:[["p", [-1, -0.62, 1, -0.62, 1, 0.62, -1, 0.62], 1, 1], ["p", [-1, -0.62, 1, -0.62, 1, 0.62], 1, 2]]},
  pw_mcc:  {sys:"pwr", lb:"Control panel / MCC",            pre:"MCC",  panel:1, lay:"E-POWR-PANL", g:_dwmBoxW("MCC", 0.45)},
  pw_s1:   {sys:"pwr", lb:"Socket outlet, single",          pre:"SO",   w:200, na:1,
    g:_dwmSock.concat([["l", 0.5, 0, 1, 0]])},
  pw_s2:   {sys:"pwr", lb:"Socket outlet, double",          pre:"SO",   w:400, na:1,
    g:_dwmSock.concat([["l", 0.4, 0.38, 1, 0.38], ["l", 0.4, -0.38, 1, -0.38]])},
  pw_sups: {sys:"pwr", lb:"Socket outlet on UPS",           pre:"SU",   w:300, na:1,
    g:_dwmSock.concat([["c", 0.12, 0, 0.24, 2], ["l", 0.5, 0, 1, 0]])},
  pw_sind: {sys:"pwr", lb:"Industrial socket (CEE)",        pre:"IS",   w:3000, ph:"3", na:1,
    g:[["c", 0, 0, 0.8, 3], ["t", "3P", 0, 0, 0.6]]},
  pw_fb:   {sys:"pwr", lb:"Floor box (power + data)",       pre:"FB",   w:400, na:1,
    g:[["p", [-0.8, -0.8, 0.8, -0.8, 0.8, 0.8, -0.8, 0.8], 1, 3], ["t", "FB", 0, 0, 0.6]]},
  pw_fcu:  {sys:"pwr", lb:"Fused spur (FCU)",               pre:"FS",   w:1000, na:1,
    g:[["p", [-0.8, -0.55, 0.8, -0.55, 0.8, 0.55, -0.8, 0.55], 1, 1], ["t", "FS", 0, 0, 0.55]]},
  pw_iso:  {sys:"pwr", lb:"Isolator",                       pre:"ISO",  w:2500, na:1,
    g:[["p", [-0.8, -0.55, 0.8, -0.55, 0.8, 0.55, -0.8, 0.55], 1, 1], ["l", -0.5, -0.3, 0.45, 0.35], ["c", -0.5, -0.3, 0.1, 2], ["c", 0.55, -0.3, 0.1, 0]]},
  pw_ac:   {sys:"pwr", lb:"AC unit (split / FCU)",          pre:"ACU",  w:2500, g:_dwmBoxW("AC", 0.6)},
  pw_mot:  {sys:"pwr", lb:"Equipment / motor load",         pre:"EQ",   w:2000, g:_dwmCirT("M", 0.8)},
  pw_ev:   {sys:"pwr", lb:"EV charger",                     pre:"EV",   w:7400, g:_dwmBoxW("EV", 0.6)},
  // Lighting
  lt_fit:  {sys:"lit", lb:"Light fitting",                  pre:"LT",   w:40, na:1, g:[["c", 0, 0, 0.8, 1]].concat(_dwmX(0.57))},
  lt_pan:  {sys:"lit", lb:"LED panel 600 × 600",            pre:"LT",   w:40, na:1,
    g:[["p", [-0.8, -0.8, 0.8, -0.8, 0.8, 0.8, -0.8, 0.8], 1, 1]].concat(_dwmX(0.8))},
  lt_lin:  {sys:"lit", lb:"Linear / batten fitting",        pre:"LT",   w:36, na:1,
    g:[["p", [-1, -0.25, 1, -0.25, 1, 0.25, -1, 0.25], 1, 1], ["l", -1, 0, 1, 0]]},
  lt_down: {sys:"lit", lb:"Downlight",                      pre:"LT",   w:12, na:1, g:[["c", 0, 0, 0.6, 1], ["c", 0, 0, 0.26, 2]]},
  lt_em:   {sys:"lit", lb:"Emergency light",                pre:"EL",   w:5, na:1, lay:"E-LITE-EMER",
    g:[["c", 0, 0, 0.8, 3]].concat(_dwmX(0.57), [["c", 0, 0, 0.22, 2]])},
  lt_exit: {sys:"lit", lb:"Exit sign",                      pre:"EX",   w:5, na:1, lay:"E-LITE-EMER",
    g:[["p", [-1, -0.5, 1, -0.5, 1, 0.5, -1, 0.5], 1, 2], ["t", "EXIT", 0, 0, 0.5, "w"]]},
  lt_flood:{sys:"lit", lb:"Floodlight",                     pre:"FL",   w:100, na:1,
    g:[["p", [-0.8, 0, 0.6, -0.8, 0.6, 0.8], 1, 3], ["l", 0.6, -0.8, 0.6, 0.8]]},
  lt_post: {sys:"lit", lb:"Street / bollard light",         pre:"SL",   w:60, na:1, g:[["c", 0, 0, 0.9, 0], ["c", 0, 0, 0.45, 2]]},
  lt_sw1:  {sys:"lit", lb:"Light switch, 1-gang",           pre:"LS",   na:1, lay:"E-LITE-SWCH",
    g:[["c", -0.45, 0, 0.28, 1], ["l", -0.25, 0.2, 0.65, 0.9]]},
  lt_sw2:  {sys:"lit", lb:"Light switch, 2-gang",           pre:"LS",   na:1, lay:"E-LITE-SWCH",
    g:[["c", -0.45, 0, 0.28, 1], ["l", -0.25, 0.2, 0.65, 0.9], ["l", -0.18, 0.06, 0.95, 0.42]]},
  lt_sw2w: {sys:"lit", lb:"Two-way switch",                 pre:"LS",   na:1, lay:"E-LITE-SWCH",
    g:[["c", 0, 0, 0.28, 1], ["l", 0.2, 0.2, 0.85, 0.85], ["l", -0.2, -0.2, -0.85, -0.85]]},
  lt_dim:  {sys:"lit", lb:"Dimmer switch",                  pre:"LS",   na:1, lay:"E-LITE-SWCH",
    g:[["c", -0.45, 0, 0.28, 1], ["l", -0.25, 0.2, 0.65, 0.9], ["p", [0.15, -0.75, 0.95, -0.75, 0.95, -0.25], 1, 2]]},
  lt_os:   {sys:"lit", lb:"Occupancy / daylight sensor",    pre:"OS",   w:1, na:1, g:_dwmCirT("OS", 0.55)},
  lt_lcp:  {sys:"lit", lb:"Lighting control panel",         pre:"LCP",  ip:1, g:_dwmBoxW("LCP", 0.45)},
  // Data centre
  dc_ups:  {sys:"dc",  lb:"UPS (data centre)",              pre:"UPS",  panel:1, lay:"E-POWR-PANL", g:_dwmBoxT("UPS", 0.5)},
  dc_pdu:  {sys:"dc",  lb:"Floor PDU / RPP",                pre:"PDU",  panel:1, lay:"E-POWR-PANL", g:_dwmBoxT("PDU", 0.5)},
  dc_sts:  {sys:"dc",  lb:"Static transfer switch (STS)",   pre:"STS",  panel:1, lay:"E-POWR-PANL", g:_dwmBoxW("STS", 0.5)},
  dc_tile: {sys:"dc",  lb:"Perforated floor tile",          pre:"PT",   na:1,
    g:[["p", [-0.85, -0.85, 0.85, -0.85, 0.85, 0.85, -0.85, 0.85], 1, 1], ["c", -0.42, -0.42, 0.13, 2], ["c", 0.42, -0.42, 0.13, 2], ["c", -0.42, 0.42, 0.13, 2], ["c", 0.42, 0.42, 0.13, 2], ["c", 0, 0, 0.13, 2]]},
  dc_epo:  {sys:"dc",  lb:"Emergency power off (EPO)",      pre:"EPO",  g:[["c", 0, 0, 0.85, 2], ["t", "EPO", 0, 0, 0.45, "w"]]},
  // Fire
  fa_asd:  {sys:"fa",  lb:"Aspirating smoke detector (ASD)",pre:"ASD",  g:_dwmBoxW("ASD", 0.5)},
  // MATV / IPTV
  tv_sat:  {sys:"matv", lb:"Satellite dish",                pre:"DSH",
    g:[["a", 0.9, 0, 1.25, 140, 220], ["l", -0.06, 0, 0.62, 0], ["c", 0.66, 0, 0.12, 2]]},
  tv_ant:  {sys:"matv", lb:"Terrestrial antenna",           pre:"ANT",
    g:[["l", 0, -0.9, 0, 0.9], ["l", 0, 0.9, -0.6, 0.3], ["l", 0, 0.9, 0.6, 0.3], ["l", 0, 0.45, -0.5, -0.05], ["l", 0, 0.45, 0.5, -0.05]]},
  tv_head: {sys:"matv", lb:"Headend",                       pre:"HE",   ip:1, g:_dwmBoxT("HE", 0.6)},
  tv_amp:  {sys:"matv", lb:"Amplifier",                     pre:"AMP",  g:[["p", [-0.8, -0.8, 0.9, 0, -0.8, 0.8], 1, 3]]},
  tv_spl:  {sys:"matv", lb:"Splitter",                      pre:"SP",
    g:[["c", 0, 0, 0.45, 1], ["l", -1, 0, -0.45, 0], ["l", 0.32, 0.32, 0.95, 0.8], ["l", 0.32, -0.32, 0.95, -0.8]]},
  tv_tap:  {sys:"matv", lb:"Tap-off",                       pre:"TAP",  g:[["p", [-0.8, -0.5, 0.8, -0.5, 0.8, 0.5, -0.8, 0.5], 1, 1], ["t", "T", 0, 0, 0.6]]},
  tv_out:  {sys:"matv", lb:"TV outlet",                     pre:"TV",   na:1,
    g:[["p", [-0.8, -0.6, 0.8, -0.6, 0.8, 0.6, -0.8, 0.6], 1, 1], ["t", "TV", 0, 0, 0.6]]},
  tv_stb:  {sys:"matv", lb:"IPTV set-top box / encoder",    pre:"STB",  ip:1, g:_dwmBoxW("IP", 0.6)},
  // Nurse call
  nc_ctrl: {sys:"nc",  lb:"Nurse call controller",          pre:"NCC",  ip:1, g:_dwmBoxT("NC", 0.6)},
  nc_desk: {sys:"nc",  lb:"Nurse station console",          pre:"NSC",  ip:1, g:_dwmBoxW("NS", 0.6)},
  nc_bed:  {sys:"nc",  lb:"Bed head unit",                  pre:"BH",   g:[["p", [-0.9, -0.6, 0.9, -0.6, 0.9, 0.6, -0.9, 0.6], 1, 1], ["c", 0, 0, 0.3, 2]]},
  nc_pull: {sys:"nc",  lb:"Toilet pull cord",               pre:"PC",   g:[["c", 0, 0.3, 0.45, 1], ["l", 0, -0.15, 0, -0.9], ["c", 0, -0.9, 0.12, 2]]},
  nc_light:{sys:"nc",  lb:"Over-door light",                pre:"ODL",  g:[["c", 0, 0, 0.75, 3], ["l", -0.9, 0.95, 0.9, 0.95]].concat(_dwmX(0.53))},
  nc_reset:{sys:"nc",  lb:"Presence / reset unit",          pre:"RU",   g:_dwmBoxW("R", 0.7)},
  nc_emg:  {sys:"nc",  lb:"Emergency call push",            pre:"EC",   g:[["c", 0, 0, 0.8, 2], ["t", "!", 0, 0, 0.9, "w"]]},
  // BMS
  bms_ws:  {sys:"bms", lb:"BMS workstation / server",       pre:"BWS",  ip:1, g:_dwmBoxT("WS", 0.6)},
  bms_ddc: {sys:"bms", lb:"DDC controller",                 pre:"DDC",  ip:1, g:_dwmBoxW("DDC", 0.48)},
  bms_io:  {sys:"bms", lb:"I/O module",                     pre:"IO",   g:_dwmBoxW("I/O", 0.5)},
  bms_ts:  {sys:"bms", lb:"Temperature sensor",             pre:"TS",   g:_dwmCirT("T", 0.8)},
  bms_hs:  {sys:"bms", lb:"Humidity sensor",                pre:"HS",   g:_dwmCirT("H", 0.8)},
  bms_co2: {sys:"bms", lb:"CO2 sensor",                     pre:"CO",   g:_dwmCirT("CO2", 0.45)},
  bms_dp:  {sys:"bms", lb:"Differential pressure sensor",   pre:"DP",   g:_dwmCirT("DP", 0.6)},
  bms_mtr: {sys:"bms", lb:"Energy meter",                   pre:"EM",   ip:1, g:_dwmBoxW("kWh", 0.45)},
  bms_vlv: {sys:"bms", lb:"Valve actuator",                 pre:"VA",   g:_dwmBow.concat([["l", 0, 0, 0, 0.95], ["l", -0.35, 0.95, 0.35, 0.95]])},
  // Leak detection
  lk_panel:{sys:"leak", lb:"Leak detection panel",          pre:"LDP",  ip:1, g:_dwmBoxT("LD", 0.6)},
  lk_spot: {sys:"leak", lb:"Water spot sensor",             pre:"WS",
    g:[["p", [0, 0.95, 0.55, 0.05, 0.4, -0.55, 0, -0.8, -0.4, -0.55, -0.55, 0.05], 1, 3]]},
  lk_gas:  {sys:"leak", lb:"Gas detector",                  pre:"GD",
    g:[["p", [0.9, 0, 0.45, 0.78, -0.45, 0.78, -0.9, 0, -0.45, -0.78, 0.45, -0.78], 1, 1], ["t", "G", 0, 0, 0.8]]},
  lk_sov:  {sys:"leak", lb:"Shut-off valve (gas / water)",  pre:"SOV",  g:_dwmBow.concat([["p", [-0.3, 0.62, 0.3, 0.62, 0.3, 1, -0.3, 1], 1, 2]])},
  lk_bcn:  {sys:"leak", lb:"Beacon / sounder",              pre:"BCN",
    g:[["c", 0, 0, 0.6, 2], ["l", 0.75, 0, 1, 0], ["l", -0.75, 0, -1, 0], ["l", 0, 0.75, 0, 1], ["l", 0.53, 0.53, 0.72, 0.72], ["l", -0.53, 0.53, -0.72, 0.72]]},
  // Earthing & lightning protection
  er_pit:  {sys:"ern", lb:"Earth pit / electrode",          pre:"EP",   na:1,
    g:[["c", 0, 0, 0.95, 1], ["l", 0, 0.6, 0, 0], ["l", -0.55, 0, 0.55, 0], ["l", -0.35, -0.25, 0.35, -0.25], ["l", -0.15, -0.5, 0.15, -0.5]]},
  er_met:  {sys:"ern", lb:"Main earth terminal bar (MET)",  pre:"MET",  g:_dwmBoxW("MET", 0.45)},
  er_tj:   {sys:"ern", lb:"Test joint / clamp",             pre:"TJ",   na:1,
    g:[["p", [-0.6, -0.6, 0.6, -0.6, 0.6, 0.6, -0.6, 0.6], 1, 1], ["l", -0.6, -0.6, 0.6, 0.6]]},
  er_bond: {sys:"ern", lb:"Bonding point",                  pre:"BP",   na:1, g:[["c", 0, 0, 0.5, 2], ["l", -1, 0, -0.5, 0]]},
  er_spd:  {sys:"ern", lb:"Surge protection device (SPD)",  pre:"SPD",
    g:[["p", [-0.8, -0.6, 0.8, -0.6, 0.8, 0.6, -0.8, 0.6], 1, 1], ["p", [0.12, 0.5, -0.22, 0, 0.22, 0, -0.12, -0.5], 0, 0]]},
  lp_rod:  {sys:"ern", lb:"Air terminal (lightning rod)",   pre:"AT",   na:1, lay:"E-LTNG",
    g:[["c", 0, 0, 0.95, 0], ["p", [0, 0.8, -0.35, -0.4, 0.35, -0.4], 1, 2]]},
  lp_ese:  {sys:"ern", lb:"ESE air terminal",               pre:"ESE",  lay:"E-LTNG",
    g:[["c", 0, 0, 0.95, 3], ["p", [0, 0.8, -0.35, -0.4, 0.35, -0.4], 1, 2]]},
  lp_down: {sys:"ern", lb:"Down conductor",                 pre:"DN",   na:1, lay:"E-LTNG",
    g:[["c", 0, 0, 0.55, 1], ["p", [-0.3, 0.12, 0, -0.3, 0.3, 0.12], 0, 0], ["l", 0, 0.4, 0, -0.3]]},
  lp_cnt:  {sys:"ern", lb:"Lightning event counter",        pre:"LC",   lay:"E-LTNG", g:_dwmBoxW("LC", 0.6)},
});
DW_KINDS.dc_crac.cool = 1;
DW_KINDS.dc_rack.w = 0;
// Passive symbols and most field devices carry no IP address.
Object.keys(DW_KINDS).forEach(k => { const K = DW_KINDS[k]; if(["pwr", "lit", "matv", "nc", "bms", "leak", "ern"].includes(K.sys) && !K.ip) DW_NO_IP.add(k); });
["dc_tile", "dc_epo", "dc_sts", "fa_asd"].forEach(k => DW_NO_IP.add(k));

// ── Cables ───────────────────────────────────────────────────────────────────
// od: typical outside diameter (mm) for containment fill; a cable can give its own.
Object.assign(DW_CABLES, {
  pw4:   {lb:"Power 3C × 4 mm²",              c:"#B71C1C", dash:[6, 1.5], od:11.5, pw:1},
  pw6:   {lb:"Power 3C × 6 mm²",              c:"#B71C1C", dash:[6, 1.5], od:13,   pw:1},
  pw10:  {lb:"Power 4C × 10 mm² XLPE",        c:"#8E0000", dash:[7, 1.5], od:21,   pw:1},
  pw16:  {lb:"Power 4C × 16 mm² XLPE",        c:"#8E0000", dash:[7, 1.5], od:23,   pw:1},
  pw25:  {lb:"Power 4C × 25 mm² XLPE/SWA",    c:"#6D0000", dash:[8, 1.5], od:28,   pw:1},
  pw35:  {lb:"Power 4C × 35 mm² XLPE/SWA",    c:"#6D0000", dash:[8, 1.5], od:30,   pw:1},
  pw50:  {lb:"Power 4C × 50 mm² XLPE/SWA",    c:"#6D0000", dash:[8, 1.5], od:34,   pw:1},
  pw70:  {lb:"Power 4C × 70 mm² XLPE/SWA",    c:"#4E0000", dash:[9, 1.5], od:38,   pw:1},
  pw95:  {lb:"Power 4C × 95 mm² XLPE/SWA",    c:"#4E0000", dash:[9, 1.5], od:43,   pw:1},
  pw120: {lb:"Power 4C × 120 mm² XLPE/SWA",   c:"#4E0000", dash:[9, 1.5], od:47,   pw:1},
  pw185: {lb:"Power 4C × 185 mm² XLPE/SWA",   c:"#3E2723", dash:[10, 1.5], od:57,  pw:1},
  pw240: {lb:"Power 4C × 240 mm² XLPE/SWA",   c:"#3E2723", dash:[10, 1.5], od:64,  pw:1},
  rg6:   {lb:"Coax RG6 (TV)",                 c:"#5E35B1", dash:[4, 1, 1, 1], od:6.9},
  rg11:  {lb:"Coax RG11 (trunk)",             c:"#4527A0", dash:[5, 1, 1, 1], od:10.3},
  ncb:   {lb:"Nurse call bus cable",          c:"#00897B", dash:[2.5, 1], od:6.5},
  bmsb:  {lb:"BMS bus 2 × 0.75 mm² screened", c:"#546E7A", dash:[2.5, 1, 0.6, 1], od:6},
  leak:  {lb:"Water leak sensing cable",      c:"#0277BD", dash:[1, 0.8], od:6},
  e16:   {lb:"Earth cable 16 mm² G/Y",        c:"#2E7D32", dash:[4, 1], od:7.8, er:1},
  e70:   {lb:"Earth cable 70 mm² G/Y",        c:"#1B5E20", dash:[4, 1], od:14, er:1},
  ecu:   {lb:"Copper tape 25 × 3 mm",         c:"#558B2F", dash:[6, 1, 1, 1], od:0, er:1},
  ldc:   {lb:"Down conductor 50 mm² Cu",      c:"#33691E", dash:[6, 1, 1, 1], od:9, er:1},
});
// diameters of the original ELV types (typical)
Object.entries({cat6:6.2, cat6a:7.5, cat6o:7.0, fom:6.0, fsm:6.0, coax:6.1, pwr15:8.5, pwr25:10, alm4:5.0, alm6:5.5, fire:7.0, spk:6.5})
  .forEach(([k, v]) => { if(DW_CABLES[k] && DW_CABLES[k].od == null) DW_CABLES[k].od = v; });
DW_CABLES.pwr15.pw = 1; DW_CABLES.pwr25.pw = 1;
Object.assign(DW_CABLE_BY_SYS, {pwr:"pwr25", lit:"pwr15", matv:"rg6", nc:"ncb", bms:"bmsb", leak:"leak", ern:"e16"});

// ── Areas ────────────────────────────────────────────────────────────────────
DW_ZONE_KIND.rf = {lb:"Raised floor", c:"#607D8B", fill:0.94};

// ── 3D heights of the new symbols ────────────────────────────────────────────
if(typeof DW3_CEIL !== "undefined"){
  ["lt_fit", "lt_pan", "lt_lin", "lt_down", "lt_em", "lt_os", "fa_asd"].forEach(k => DW3_CEIL.add(k));
  Object.assign(DW3_WALL, {pw_s1:0.4, pw_s2:0.4, pw_sups:0.4, pw_sind:1.2, pw_fcu:1.2, pw_iso:1.4, pw_ac:2.4, pw_db:1.6, pw_mcc:1.6,
    lt_exit:2.4, lt_sw1:1.2, lt_sw2:1.2, lt_sw2w:1.2, lt_dim:1.2, lt_lcp:1.6, lt_flood:4, nc_bed:1.5, nc_pull:1.5, nc_light:2.3,
    nc_reset:1.4, nc_emg:1.4, nc_desk:1, tv_out:0.4, bms_ts:1.5, bms_hs:1.5, bms_co2:1.5, bms_dp:1.5, bms_ddc:1.6, lk_panel:1.5,
    lk_gas:0.3, lk_spot:0.05, lk_bcn:2.4, er_met:0.5, er_tj:0.5, er_spd:1.6, dc_epo:1.4});
  Object.assign(DW3_FLOOR, {pw_mdb:2.1, pw_smdb:2.0, pw_ats:2.0, pw_tx:2.0, pw_gen:2.0, dc_ups:2.0, dc_pdu:2.0, dc_sts:2.0, tv_head:2.0, bms_ws:1.0});
}

// ═══════════════════════════════════════════════════════════════════════════
//  POWER — boards, circuits, phases, load schedules
// ═══════════════════════════════════════════════════════════════════════════
// Standard breaker ratings (A) and an indicative copper cable size for each
// breaker (mm², PVC/XLPE, clipped direct or on tray, short runs). The cable is
// a starting point only: grouping, ambient, run length and volt drop decide
// the final size, and the schedule says so.
const DW_MEP_CB = [6, 10, 16, 20, 25, 32, 40, 50, 63, 80, 100, 125, 160, 200, 250, 315, 400, 500, 630, 800, 1000, 1250, 1600, 2000, 2500, 3200, 4000];
const DW_MEP_CAB = [[10, "1.5"], [20, "2.5"], [25, "4"], [32, "6"], [50, "10"], [63, "16"], [80, "25"], [100, "35"], [125, "50"], [160, "70"],
  [200, "95"], [250, "120"], [315, "185"], [400, "240"], [500, "2 × 150"], [630, "2 × 240"], [800, "3 × 240"], [1000, "4 × 240"]];
const DW_MEP_PH = [["", "Auto"], ["L1", "L1"], ["L2", "L2"], ["L3", "L3"], ["3", "3-phase"]];
function _dwmNum(v){ const n = Number(v); return v !== "" && v != null && isFinite(n) ? n : null; }
function _dwmFmt(n, dp){ return (Number(n) || 0).toLocaleString("en-GB", {minimumFractionDigits:dp || 0, maximumFractionDigits:dp || 0}); }
function dwMepIsPanel(it){ const K = dwKind(it && it.k); return !!(K && K.panel); }
function dwMepPanels(d){ return (d.items || []).filter(dwMepIsPanel); }
// What one symbol draws (W). A typed value wins; a rack uses its design kW or
// the sum of its equipment; a cooling unit its cooling kW over a COP of 3.
function dwMepLoadW(it){
  const K = dwKind(it.k) || {}, p = it.p || {};
  const w = K.rack ? null : _dwmNum(p.w);                             // v342: a rack's p.w is its width in mm, not watts
  if(w != null) return Math.max(0, w);
  if(K.rack){ const kw = _dwmNum(p.kw); return kw != null ? kw * 1000 : (p.eq || []).reduce((a, q) => a + (Number(q.w) || 0), 0); }
  if(K.cool){ const kw = _dwmNum(p.kw); if(kw != null) return Math.round(kw * 1000 / 3); }
  return Number(K.w) || 0;
}
// v347: a rack without a design kW also carries the PoE its switches give (as its own budget sheet counts it):
// its circuit, its board and its UPS were worked out on the watts typed for the switch alone
function _dwmLoadOf(it, px){ return dwMepLoadW(it) + (px && px[it.id] && _dwmNum((it.p || {}).kw) == null ? px[it.id] : 0); }
function _dwmPoe(d){ try{ return typeof dwRkPoeExtra === "function" ? dwRkPoeExtra(d) : null; }catch(e){ return null; } }
function dwMepBreaker(I, min){ const need = Math.max(min || 0, I * 1.25); return DW_MEP_CB.find(v => v >= need - 1e-9) || DW_MEP_CB[DW_MEP_CB.length - 1]; }
function dwMepCableFor(cb){ const r = DW_MEP_CAB.find(x => cb <= x[0]); return r ? r[1] + " mm²" : "Busbar"; }
function _dwmAmps(W, three, pf){ return three ? W / (Math.sqrt(3) * 400 * pf) : W / (230 * pf); }
// A short description of what a circuit feeds: "6 × Light fitting, 2 × Exit sign".
function _dwmDesc(loads){
  const n = {}, order = [];
  loads.forEach(it => { const lb = (dwKind(it.k) || {}).lb || it.k; if(!n[lb]) order.push(lb); n[lb] = (n[lb] || 0) + 1; });
  return order.map(lb => (n[lb] > 1 ? n[lb] + " × " : "") + lb).join(", ");
}
// The power model of a drawing. Built fresh each time (it is cheap) so it can
// never disagree with what is drawn.
function dwMepModel(d){
  const items = d.items || [], M = {by:{}, list:[], roots:[], warn:[]}, px = _dwmPoe(d);
  dwMepPanels(d).forEach(it => { M.by[it.id] = {it, id:it.id, tag:it.tag || "", K:dwKind(it.k), kids:[], loads:[], ccts:[]}; M.list.push(M.by[it.id]); });
  M.list.forEach(B => { const f = (B.it.p || {}).fed; if(f && M.by[f] && f !== B.id) M.by[f].kids.push(B); });
  items.forEach(it => {
    if(dwMepIsPanel(it)) return;
    const p = it.p || {};
    // v342: the load is shared only between two boards that are both there. One
    // feed (only B set, or board A deleted) or the same board twice carries it all.
    // f: the whole load, which either feed must carry when the other one fails.
    const a = p.db && M.by[p.db], b = p.db2 && p.db2 !== p.db && M.by[p.db2], f = a || b ? _dwmLoadOf(it, px) : 0, w = a && b ? f / 2 : f;
    if(a) a.loads.push({it, w, f});
    if(b) b.loads.push({it, w, f, b:1});
  });
  const busy = new Set(), done = new Set();
  const calc = B => {
    if(done.has(B.id)) return B;
    if(busy.has(B.id)){ B.cycle = true; M.warn.push(`${B.tag}: fed from itself through other boards`); return B; }
    busy.add(B.id);
    const p = B.it.p || {}, three = p.ph !== "1", pf = Math.min(1, Math.max(0.5, _dwmNum(p.pf) || 0.9));
    const cc = p.cc || {}, groups = {}, order = [];
    B.loads.forEach(L => {
      const key = String((L.b ? (L.it.p || {}).cct2 : (L.it.p || {}).cct) || "").trim();
      const k = key || "\u0000" + L.it.id;                         // no circuit yet: a row of its own
      if(!groups[k]){ groups[k] = {key, loads:[], w:0, f:0, un:!key}; order.push(k); }
      groups[k].loads.push(L.it); groups[k].w += L.w; groups[k].f += L.f;
    });
    const ccts = order.map(k => groups[k]);
    B.kids.forEach(Kd => {
      calc(Kd);
      const kp = Kd.it.p || {}, key = String(kp.fcct || "").trim() || Kd.tag;
      ccts.push({key, kid:Kd, loads:[Kd.it], w:Kd.dem || 0, f:Kd.dem || 0, feeder:true});
    });
    // phase of each circuit
    ccts.forEach(c => {
      const o = cc[c.key] || {};
      let ph = o.ph || "";
      if(!ph && c.kid) ph = (c.kid.it.p || {}).ph !== "1" ? "3" : ((c.kid.it.p || {}).sph || "");
      if(!ph && c.loads.some(it => (it.p || {}).ph === "3" || (dwKind(it.k) || {}).ph === "3")) ph = "3";
      if(!ph){ const f = c.loads.map(it => (it.p || {}).ph).find(v => v === "L1" || v === "L2" || v === "L3"); if(f) ph = f; }
      if(!three && ph === "3") ph = "";
      c.ph = ph; c.auto = !ph;
    });
    const L = [0, 0, 0];
    ccts.forEach(c => { if(c.ph === "3"){ L[0] += c.w / 3; L[1] += c.w / 3; L[2] += c.w / 3; } else if(c.ph){ L[Number(c.ph[1]) - 1] += c.w; } });
    if(three){
      ccts.filter(c => c.auto).sort((a, b) => b.w - a.w).forEach(c => {
        const i = L.indexOf(Math.min(...L)); L[i] += c.w; c.ph = "L" + (i + 1);
      });
    } else {
      const sp = p.sph === "L2" || p.sph === "L3" ? p.sph : "L1";
      ccts.forEach(c => { if(c.auto || !c.ph) c.ph = sp; });
      B.ph1 = sp;
      L[0] = L[1] = L[2] = 0; L[Number(sp[1]) - 1] = ccts.reduce((a, c) => a + c.w, 0);
    }
    // v342: a 1-phase board with no phase chosen hangs on the one worked out here,
    // so its own schedule says the same phase as this one
    const onPh = (Kd, ph) => {
      if(!Kd || Kd.three || Kd.cycle || (Kd.it.p || {}).sph || Kd.ph1 === ph || !/^L[123]$/.test(ph)) return;
      const old = Kd.ph1 || "L1"; Kd.ph1 = ph; Kd.L = [0, 0, 0]; Kd.L[Number(ph[1]) - 1] = Kd.con;
      Kd.ccts.forEach(q => { if(q.ph === old){ q.ph = ph; onPh(q.kid, ph); } });
    };
    ccts.forEach(c => onPh(c.kid, c.ph));
    // v347: a 3-phase board fed from here puts its own phases on this one (they were spread evenly,
    // so a board out of balance did not show on the board that feeds it). A UPS takes the same from each phase.
    const own = Q => !!(Q && Q.it.k !== "dc_ups" && Q.L && !Q.cycle);
    if(three) ccts.forEach(c => { const Q = c.kid; if(own(Q) && c.ph === "3" && Q.three) for(let i = 0; i < 3; i++) L[i] += Q.L[i] * Q.df / 100 - c.w / 3; });
    // current, breaker, cable
    ccts.forEach(c => {
      const o = cc[c.key] || {}, lit = c.loads.length && c.loads.every(it => (dwKind(it.k) || {}).sys === "lit");
      c.I = own(c.kid) && !!c.kid.three === (c.ph === "3") ? c.kid.I : _dwmAmps(c.w, c.ph === "3", pf);      // v347: a feeder carries the current of its board
      c.ab = c.f > c.w + 1e-6;                                            // v342: one of two feeds: its breaker is for the whole load
      c.cbAuto = dwMepBreaker(_dwmAmps(c.f, c.ph === "3", pf), lit ? 10 : 16);
      if(c.kid){ const fb = _dwmNum((c.kid.it.p || {}).fb); if(fb) c.cbAuto = fb; else c.cbAuto = Math.max(c.cbAuto, c.kid.inc || 0); }
      c.cb = _dwmNum(o.cb) || c.cbAuto;
      c.cab = o.cab || (c.kid && (c.kid.it.p || {}).fcab) || dwMepCableFor(c.cb);
      c.cabAuto = !(o.cab || (c.kid && (c.kid.it.p || {}).fcab));
      c.d = o.d || (c.kid ? `Feeder to ${c.kid.tag}${c.kid.K ? " (" + c.kid.K.lb + ")" : ""}` : _dwmDesc(c.loads));
      c.n = c.kid ? 1 : c.loads.length;
      c.ways = c.ph === "3" ? 3 : 1;
    });
    ccts.sort((a, b) => (!!a.un - !!b.un) || (!!a.feeder - !!b.feeder) || String(a.key).localeCompare(String(b.key), undefined, {numeric:true}));
    B.ccts = ccts; B.three = three; B.pf = pf; B.L = L;
    B.con = ccts.reduce((a, c) => a + c.w, 0);
    B.df = Math.min(100, Math.max(10, _dwmNum(p.df) || 100));
    B.dem = B.con * B.df / 100;
    // v347: the current of the phase that carries most. The incomer was chosen on the average of the
    // three: 18 kW on L1 alone gave a 40 A incomer for 87 A
    B.I = three ? Math.max(_dwmAmps(B.dem, true, pf), Math.max(...L) * B.df / 100 * Math.sqrt(3) / (400 * pf)) : _dwmAmps(B.dem, false, pf);
    B.kva = B.dem / pf / 1000;
    const big = Math.max(0, ...ccts.map(c => c.cb));
    B.incAuto = Math.max(dwMepBreaker(B.I, 32), big);
    B.inc = _dwmNum(p.inc) || B.incAuto;
    const avg = (L[0] + L[1] + L[2]) / 3;
    B.imb = three && avg > 0 ? Math.round((Math.max(...L) - avg) * 100 / avg) : 0;
    B.waysUsed = ccts.reduce((a, c) => a + c.ways, 0);
    B.ways = _dwmNum(p.way);
    B.rating = _dwmNum(p.kva);
    B.use = B.rating ? Math.round(B.kva * 100 / B.rating) : null;
    B.un = ccts.filter(c => c.un).reduce((a, c) => a + c.loads.length, 0);
    B.warn = [];
    if(B.imb > 15 && B.con > 0) B.warn.push(`Phases out of balance by ${B.imb}% (keep under 15%)`);
    if(B.ways && B.waysUsed > B.ways) B.warn.push(`${B.waysUsed} ways used of ${B.ways}`);
    if(B.use != null && B.use > 80) B.warn.push(`Loaded to ${B.use}% of its ${_dwmFmt(B.rating, 1)} kVA rating (keep under 80%)`);
    if(B.inc < B.I) B.warn.push(`Incomer ${B.inc} A is below the demand current ${_dwmFmt(B.I, 1)} A`);
    if(B.un) B.warn.push(`${B.un} load${B.un === 1 ? " has" : "s have"} no circuit number yet`);
    if(p.fedTag && p.fed) B.warn.push("Fed from a board here and on another floor: keep one");
    busy.delete(B.id); done.add(B.id);
    return B;
  };
  M.list.forEach(calc);
  // v347: what a board carries when another one fails: the second source of an ATS, STS or UPS (a standby generator read
  // 0 kVA, 0% whatever its size), and the whole of the loads fed from A and B. Those had a breaker for the whole load, but
  // the incomer, the feeder and the rating of their boards were for half of it: they tripped just when they were needed
  const up = B => { const o = [], s = new Set([B.id]); let x = M.by[(B.it.p || {}).fed]; while(x && !s.has(x.id)){ s.add(x.id); o.push(x); x = M.by[(x.it.p || {}).fed]; } return o; };
  const takes = (S, other, W) => { const has = new Set([other].concat(up(other))); let w = W; [S].concat(up(S)).some(x => { if(has.has(x)) return true; w = w * x.df / 100; x.sb = (x.sb || 0) + w; return false; }); };
  M.list.forEach(B => {
    B.loads.forEach(L => { const A = L.b && M.by[(L.it.p || {}).db]; if(A){ takes(A, B, L.f / 2); takes(B, A, L.f / 2); } });
    const S = M.by[(B.it.p || {}).fed2]; if(!S || S === B || S.id === (B.it.p || {}).fed) return;
    (S.alt = S.alt || []).push(B); takes(S, B, B.dem);
  });
  if(M.list.some(B => B.sb)){
    const ok = new Set(), size = B => {
      if(ok.has(B)) return; ok.add(B); B.kids.forEach(size);
      const p = B.it.p || {}, cc = p.cc || {};
      B.ccts.forEach(c => { if(!c.kid || _dwmNum((c.kid.it.p || {}).fb) || !(c.kid.inc > c.cbAuto)) return; c.cbAuto = c.kid.inc; if(!_dwmNum((cc[c.key] || {}).cb)){ c.cb = c.cbAuto; if(c.cabAuto) c.cab = dwMepCableFor(c.cb); } });
      const I = B.sb ? (B.dem > 0 ? B.I * (B.dem + B.sb) / B.dem : _dwmAmps(B.sb, B.three, B.pf)) : B.I;
      B.incAuto = Math.max(B.incAuto, dwMepBreaker(I, 32), ...B.ccts.map(c => c.cb)); B.inc = _dwmNum(p.inc) || B.incAuto;
      if(!B.sb) return;
      const when = B.alt ? "when it takes over " + B.alt.map(x => x.tag).join(", ") : "when the other feed fails";
      B.sbKva = (B.dem + B.sb) / B.pf / 1000; B.sbUse = B.rating ? Math.round(B.sbKva * 100 / B.rating) : null; B.sbSay = when;
      if(B.sbUse > 80 && !(B.use > 80 && B.sbUse <= 100)) B.warn.push(`${_dwmFmt(B.sbKva, 1)} kVA ${when}: ${B.sbUse}% of its ${_dwmFmt(B.rating, 1)} kVA rating (keep under 80%)`);
      if(B.inc < I && B.inc >= B.I) B.warn.push(`Incomer ${B.inc} A is below the ${_dwmFmt(I, 1)} A it carries ${when}`);
    };
    M.list.forEach(size);
  }
  M.roots = M.list.filter(B => { const f = (B.it.p || {}).fed; return !(f && M.by[f]) || B.cycle; });
  // order: sources first, then by tag
  const rank = B => B.K && B.K.src ? 0 : /mdb|ats/.test(B.it.k) ? 1 : /smdb|ups|sts/.test(B.it.k) ? 2 : 3;
  M.list.sort((a, b) => rank(a) - rank(b) || a.tag.localeCompare(b.tag, undefined, {numeric:true}));
  M.roots.sort((a, b) => rank(a) - rank(b) || a.tag.localeCompare(b.tag, undefined, {numeric:true}));
  return M;
}
// Number the loads of a board that have no circuit yet: lighting, sockets,
// UPS sockets and equipment each get their own circuits, nearest first, within
// sensible limits (lighting ≤ 10 points and 1.5 kW, sockets ≤ 8 points and
// 2.4 kW, anything over 1.5 kW on its own circuit).
function dwMepAutoCircuits(d, pid){
  const B = dwMepModel(d).by[pid]; if(!B) return 0;
  const used = new Set(B.ccts.filter(c => !c.un).map(c => c.key));
  const next = pre => { let n = 1; while(used.has(pre + n)) n++; used.add(pre + n); return pre + n; };
  const cls = it => { const K = dwKind(it.k) || {}; return K.sys === "lit" ? "L" : it.k === "pw_sups" ? "U" : /^pw_(s1|s2|fb|fcu)$/.test(it.k) ? "S" : "E"; };
  const lim = {L:[10, 1500], S:[8, 2400], U:[6, 1800], E:[4, 1500]};
  // v347: a 3-phase load and a rack have a circuit of their own, and loads set to different phases do not share one
  // (a 3-phase motor and a 1-phase one came out on one 3-phase circuit)
  const phOf = it => (it.p || {}).ph || (dwKind(it.k) || {}).ph || "", own = it => phOf(it) === "3" || !!(dwKind(it.k) || {}).rack;
  const free = B.ccts.filter(c => c.un).map(c => c.loads[0]);
  let n = 0;
  ["L", "S", "U", "E"].forEach(g => {
    let pool = free.filter(it => cls(it) === g);
    while(pool.length){
      // start from the left-most, then walk to the nearest
      pool.sort((a, b) => (Number(a.x) || 0) - (Number(b.x) || 0));
      const c = [pool.shift()];
      let w = dwMepLoadW(c[0]), ph = phOf(c[0]);
      const solo = w > lim[g][1] || own(c[0]);
      while(!solo && pool.length && c.length < lim[g][0]){
        const last = c[c.length - 1];
        pool.sort((a, b) => Math.hypot(a.x - last.x, a.y - last.y) - Math.hypot(b.x - last.x, b.y - last.y));
        const i = pool.findIndex(it => !own(it) && (!ph || !phOf(it) || phOf(it) === ph)); if(i < 0) break;
        const w2 = dwMepLoadW(pool[i]);
        if(w + w2 > lim[g][1]) break;
        w += w2; ph = ph || phOf(pool[i]); c.push(pool.splice(i, 1)[0]);
      }
      const key = next(g);
      c.forEach(it => { it.p = it.p || {}; if(it.p.db === pid) it.p.cct = key; else it.p.cct2 = key; n++; });
    }
  });
  return n;
}

// ═══════════════════════════════════════════════════════════════════════════
//  CONTAINMENT — tray, ladder, basket, trunking, conduit
// ═══════════════════════════════════════════════════════════════════════════
// fill: the most of the cross-section cables may take (%): 40% for tray and
// basket and 50% for ladder (common design limits), 45% for trunking (the
// BS 7671 space factor); conduit 53 / 31 / 40% for one, two, three or more
// cables (NEC chapter 9). piece: length of one piece (m); sup: support spacing (m).
const DW_TRAY = {
  tray:   {lb:"Cable tray (perforated)", c:"#6D4C41", pre:"CT", fill:40, W:[50, 75, 100, 150, 200, 300, 400, 450, 500, 600, 750, 900], H:[25, 50, 75, 100], dw:150, dh:50, piece:3, sup:1.5, ncs:"E-CABL-TRAY"},
  ladder: {lb:"Cable ladder",            c:"#4E342E", pre:"CL", fill:50, W:[150, 200, 300, 400, 450, 500, 600, 750, 900, 1000], H:[75, 100, 125, 150], dw:300, dh:100, piece:3, sup:2, ncs:"E-CABL-LADR"},
  basket: {lb:"Wire basket tray",        c:"#8D6E63", pre:"WB", fill:40, W:[50, 100, 150, 200, 300, 400, 500, 600], H:[30, 54, 60, 105], dw:200, dh:54, piece:3, sup:1.5, ncs:"E-CABL-BSKT"},
  trunk:  {lb:"Trunking",                c:"#00695C", pre:"TK", fill:45, W:[25, 38, 50, 75, 100, 150, 225, 300], H:[16, 25, 38, 50, 75, 100, 150], dw:100, dh:50, piece:3, sup:1, ncs:"E-CABL-TRNK"},
  conduit:{lb:"Conduit",                 c:"#37474F", pre:"CD", fill:40, D:[16, 20, 25, 32, 40, 50, 63, 75, 90, 100, 110], dw:25, piece:3, sup:1, ncs:"E-CABL-COND"}};
const DW_TRAY_SVC = [["", "—"], ["pwr", "Power"], ["elv", "ELV / low current"], ["data", "Data"], ["fire", "Fire alarm"], ["mix", "Mixed (with divider)"]];
// v375: where a run is (t.lv, 132): at the ceiling as ever, under a raised floor or on a wall. dwTrayZ: its bottom above the slab in metres,
// typed or the usual one of its place; every reader of a height asks here
const DW_TRAY_LV = {uf:0.1, wl:2.4};
// v377: the diameters of a conduit. HDPE comes as micro-ducts too (outside: 7, 10, 12, 14 mm), for a slot in the asphalt (141)
function dwMepDias(mat){ return mat === "hdpe" ? [7, 10, 12, 14].concat(DW_TRAY.conduit.D) : DW_TRAY.conduit.D; }
// v375: a run that belongs to one system is hidden with it
function dwTrayOn(t, V){ return !(t && t.sys && V && V.sys && V.sys[t.sys] === false); }
function dwTrayZ(t){ const z = Number(t && t.z); return z > 0 ? z : DW_TRAY_LV[t && t.lv] || 2.7; }
function dwTrayAt(t){ const z = dwRound(dwTrayZ(t), 2).toFixed(2); return t.lv === "sl" ? "in the slab" : t.lv === "uf" ? `under floor +${z} m` : t.lv === "wl" ? `${t.dn === "in" ? "in" : "on"} wall +${z} m` : Number(t.z) > 0 ? "@ " + dwRound(Number(t.z), 2) + " m" : ""; }
function dwMepTraySize(t){ const T = DW_TRAY[t.t] || DW_TRAY.tray; return t.t === "conduit" ? (typeof dwRtCondShort === "function" ? dwRtCondShort(t) : "") + "Ø" + (Number(t.w) || T.dw) : `${Number(t.w) || T.dw} × ${Number(t.h) || T.dh}`; }
function dwMepTrayLen(t, d){
  const u = dwUpm(d), plan = u ? dwPolyLen(t.pts || []) / u : 0, vert = Math.max(0, Number(t.vert) || 0);
  return {plan, vert, total:plan + vert, ok:!!u};
}
function _dwmOd(c){ if(c.t === "ecu") return Math.sqrt(75 * 4 / Math.PI); const o = Number(c.od); return o > 0 ? o : (DW_CABLES[c.t] || {}).od || 0; }
// How full a run is.
function dwMepTrayFill(t, d){
  const T = DW_TRAY[t.t] || DW_TRAY.tray;
  const cabs = (d.cables || []).filter(c => (c.tr || []).includes(t.id));
  const nq = c => typeof dwCbNq === "function" ? dwCbNq(c) : 1, A = cabs.reduce((s, c) => { const o = _dwmOd(c); return s + nq(c) * Math.PI * o * o / 4; }, 0), n = cabs.reduce((s, c) => s + nq(c), 0);      // v352: several cables in one line
  let cap, lim;
  if(t.t === "conduit"){ const D = Number(t.w) || T.dw, id = D * 0.85; cap = Math.PI * id * id / 4; lim = n === 1 ? 53 : n === 2 ? 31 : 40; }
  else { cap = (Number(t.w) || T.dw) * (Number(t.h) || T.dh); lim = T.fill; }
  const pct = cap ? A * 100 / cap : 0;
  const pw = cabs.some(c => (DW_CABLES[c.t] || {}).pw), elv = cabs.some(c => { const C = DW_CABLES[c.t] || {}; return !C.pw && !C.er; });
  return {cabs, n, A, cap, pct, lim, over:pct > lim, mix:pw && elv && !t.div, pw, elv};
}
function _dwmSegD(px, py, ax, ay, bx, by){
  const dx = bx - ax, dy = by - ay, L = dx * dx + dy * dy;
  const k = L ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / L)) : 0;
  return Math.hypot(px - ax - k * dx, py - ay - k * dy);
}
function _dwmPolyD(px, py, p){ let m = Infinity; for(let i = 2; i < p.length; i += 2) m = Math.min(m, _dwmSegD(px, py, p[i - 2], p[i - 1], p[i], p[i + 1])); return m; }
// The band a run takes on the plan, half its width (world units).
function _dwmHalf(t, d){
  const T = DW_TRAY[t.t] || DW_TRAY.tray, u = dwUpm(d);
  const w = (Number(t.w) || T.dw) / 1000;
  return Math.max(u ? w * u / 2 : 0, dwWpm(d) * 0.45);
}
// A line beside a polyline, mitred at the bends.
function _dwmOffset(p, off){
  const n = p.length / 2, out = [];
  const nrm = (a, b) => { const dx = p[2 * b] - p[2 * a], dy = p[2 * b + 1] - p[2 * a + 1], L = Math.hypot(dx, dy) || 1; return [-dy / L, dx / L]; };
  for(let i = 0; i < n; i++){
    let v;
    if(i === 0) v = nrm(0, 1);
    else if(i === n - 1) v = nrm(n - 2, n - 1);
    else {
      const a = nrm(i - 1, i), b = nrm(i, i + 1), mx = a[0] + b[0], my = a[1] + b[1], ml = Math.hypot(mx, my);
      if(ml < 1e-9) v = a;
      else { const ux = mx / ml, uy = my / ml, c = Math.max(0.3, ux * a[0] + uy * a[1]); v = [ux / c, uy / c]; }
    }
    out.push(p[2 * i] + v[0] * off, p[2 * i + 1] + v[1] * off);
  }
  return out;
}
// Drawn as its real width when the drawing has a scale.
function dwMepTrayPrims(t, d, opt){
  const T = DW_TRAY[t.t] || DW_TRAY.tray, pts = t.pts || [], out = [], o = opt || {};
  if(pts.length < 4) return out;
  const F = dwMepTrayFill(t, d);   // v325: fill on the plan, red when over its limit
  const col = o.color || (F.over ? "#D50000" : t.t === "conduit" && typeof dwRtCondCol === "function" ? dwRtCondCol(t) : T.c), h = _dwmHalf(t, d), wpm = dwWpm(d);   // v314: conduit by material
  if(t.t === "conduit"){
    out.push({t:"p", pts:pts.slice(), z:false, st:col, lw:0.5, dash:[4, 1.2]});
  } else {
    const L = _dwmOffset(pts, h), R = _dwmOffset(pts, -h), ring = L.slice();
    for(let i = R.length - 2; i >= 0; i -= 2) ring.push(R[i], R[i + 1]);
    const fill = t.t === "trunk" ? dwHexMix(col, 0.7) : t.t === "ladder" ? null : dwHexMix(col, 0.82);
    out.push({t:"p", pts:ring, z:true, st:col, fi:fill, op:fill ? 0.55 : 1, lw:0.25});
    if(t.t === "ladder" || t.t === "basket"){
      // rungs (ladder) or wires (basket) across the run
      const step = Math.max(t.t === "ladder" ? 0.3 * (dwUpm(d) || 0) : 0.15 * (dwUpm(d) || 0), wpm * (t.t === "ladder" ? 1.2 : 0.8));
      const segs = [];
      for(let i = 2; i < pts.length; i += 2){
        const ax = pts[i - 2], ay = pts[i - 1], bx = pts[i], by = pts[i + 1], len = Math.hypot(bx - ax, by - ay);
        if(!len) continue;
        const ux = (bx - ax) / len, uy = (by - ay) / len;
        for(let s = step / 2; s < len; s += step){
          const cx = ax + ux * s, cy = ay + uy * s;
          if(t.t === "ladder") segs.push(cx - uy * h, cy + ux * h, cx + uy * h, cy - ux * h);
          else segs.push(cx - uy * h - ux * step / 2, cy + ux * h - uy * step / 2, cx + uy * h + ux * step / 2, cy - ux * h + uy * step / 2);
        }
      }
      if(segs.length) out.push({t:"l", segs, st:col, lw:0.15});
    } else if(t.t === "tray") out.push({t:"p", pts:pts.slice(), z:false, st:col, lw:0.12, dash:[0.6, 0.8]});
  }
  if(o.label !== false){
    let best = 2, bl = -1;
    for(let i = 2; i < pts.length; i += 2){ const l = Math.hypot(pts[i] - pts[i - 2], pts[i + 1] - pts[i - 1]); if(l > bl){ bl = l; best = i; } }
    const mx = (pts[best] + pts[best - 2]) / 2, my = (pts[best + 1] + pts[best - 1]) / 2;
    let ang = Math.atan2(pts[best + 1] - pts[best - 1], pts[best] - pts[best - 2]) * 180 / Math.PI;
    if(ang > 90) ang -= 180; if(ang < -90) ang += 180;
    const a = ang * Math.PI / 180, off = h + dwTxtH(d) * 0.35;
    const s = [(F.over ? "⚠ " : "") + (t.tag || ""), dwMepTraySize(t), dwTrayAt(t), F.n ? Math.round(F.pct) + "% fill" : ""].filter(Boolean).join(" · ");
    out.push({t:"x", s, x:mx - Math.sin(a) * off, y:my + Math.cos(a) * off, h:dwTxtH(d) * 0.8, r:ang, al:"c", va:"b", co:col, b:true, halo:true, lb:{p:5, L:bl, o:off}});      // o: from the middle of the run
  }
  return out;
}
function dwMepNextTrayTag(d, kind){
  const T = DW_TRAY[kind] || DW_TRAY.tray, lv = String(d.lvl || "").trim().toUpperCase().replace(/[^A-Z0-9]+/g, "");
  const pre = lv ? `${T.pre}-${lv}-` : `${T.pre}-`;
  let n = 0;
  (d.trays || []).forEach(t => { const s = String(t.tag || ""); if(s.indexOf(pre) === 0){ const v = parseInt(s.slice(pre.length), 10); if(v > n) n = v; } });
  return pre + String(n + 1).padStart(3, "0");
}
// Put cables in the runs they follow: a cable belongs to a run when at least a
// quarter of its route, and a metre or more, lies inside the run's band.
function dwMepAutoTray(d, only){
  const u = dwUpm(d), trays = (d.trays || []).filter(t => t.t !== "trench" && (t.pts || []).length >= 4 && (!only || !only.trays || only.trays.includes(t.id)));
  let n = 0;
  (d.cables || []).forEach(c => {
    if(only && only.cables && !only.cables.includes(c.id)) return;
    const p = c.pts || []; if(p.length < 4) return;
    const total = dwPolyLen(p); if(!total) return;
    const step = Math.max(total / 400, u ? 0.25 * u : dwWpm(d));
    trays.forEach(t => {
      if((c.tr || []).includes(t.id) || c.lv === "uf" && t.lv !== "uf") return;      // v375: a cable under the floor lies in no run above it
      const over = (c.tr || []).map(id => (d.trays || []).find(o => o.id === id)).filter(o => o && o.t !== "trench" && Math.abs(dwTrayZ(o) - dwTrayZ(t)) > 0.3), hid = (x, y) => over.some(o => _dwmPolyD(x, y, o.pts) <= _dwmHalf(o, d) + (u ? 0.05 * u : 0));      // nor in a second one over or under its own
      const tol = _dwmHalf(t, d) + Math.max(u ? 0.3 * u : 0, dwWpm(d) * 2);
      let inside = 0, own = 0;      // own: where no other run of this cable is
      for(let i = 2; i < p.length; i += 2){
        const ax = p[i - 2], ay = p[i - 1], bx = p[i], by = p[i + 1], len = Math.hypot(bx - ax, by - ay);
        for(let s = step / 2; s < len; s += step){ const k = s / len, x = ax + (bx - ax) * k, y = ay + (by - ay) * k; if(_dwmPolyD(x, y, t.pts) <= tol){ inside += step; if(!over.length || !hid(x, y)) own += step; } }
      }
      if(inside >= total * 0.25 && own >= inside * 0.5 && (!u || own >= u)){ (c.tr = c.tr || []).push(t.id); n++; }
    });
  });
  return n;
}
// Fittings, worked out from the route. These are estimates for the BOQ.
function dwMepTrayParts(t, d){
  const T = DW_TRAY[t.t] || DW_TRAY.tray, p = t.pts || [], L = dwMepTrayLen(t, d);
  let bends = 0;
  for(let i = 2; i + 2 < p.length; i += 2){
    const a1 = Math.atan2(p[i + 1] - p[i - 1], p[i] - p[i - 2]), a2 = Math.atan2(p[i + 3] - p[i + 1], p[i + 2] - p[i]);
    let da = Math.abs(a2 - a1) * 180 / Math.PI; if(da > 180) da = 360 - da;
    if(da > 20) bends++;
  }
  // a tee where another run of the same kind ends on this one
  const u = dwUpm(d), tol = _dwmHalf(t, d) * 1.5;
  let tees = 0;
  (d.trays || []).forEach(o => {
    if(o === t || o.t !== t.t || (o.pts || []).length < 4) return;
    const q = o.pts, ends = [[q[0], q[1]], [q[q.length - 2], q[q.length - 1]]];
    ends.forEach(e => {
      const onEnd = Math.hypot(e[0] - p[0], e[1] - p[1]) < tol || Math.hypot(e[0] - p[p.length - 2], e[1] - p[p.length - 1]) < tol;
      if(!onEnd && _dwmPolyD(e[0], e[1], p) <= tol) tees++;
    });
  });
  const pieces = L.ok ? Math.max(1, Math.ceil(dwRound(L.total, 3) / T.piece)) : 0;
  const drops = Number(t.vert) > 0 ? 2 : 0;
  return {len:L.total, ok:L.ok, pieces, couplers:Math.max(0, pieces - 1), bends:bends + drops, tees, supports:L.ok ? Math.ceil(dwRound(L.plan, 3) / T.sup) + 1 : 0, covers:t.t === "trunk" || t.lid ? pieces : 0};
}

// ═══════════════════════════════════════════════════════════════════════════
//  DATA CENTRE — raised floor, aisles, rack power, cooling, UPS
// ═══════════════════════════════════════════════════════════════════════════
function _dwmIn(x, y, p){
  let inside = false;
  for(let i = 0, j = p.length - 2; i < p.length; j = i, i += 2){
    const xi = p[i], yi = p[i + 1], xj = p[j], yj = p[j + 1];
    if(((yi > y) !== (yj > y)) && (x < (xj - xi) * (y - yi) / ((yj - yi) || 1e-12) + xi)) inside = !inside;
  }
  return inside;
}
// Where a grid line crosses a polygon: the pieces of the line inside it.
function _dwmClip(p, vert, v, lo, hi){
  const xs = [];
  for(let i = 0, j = p.length - 2; i < p.length; j = i, i += 2){
    const a = vert ? p[i] : p[i + 1], b = vert ? p[j] : p[j + 1];
    if((a > v) !== (b > v)){
      const k = (v - a) / (b - a), o = vert ? p[i + 1] + (p[j + 1] - p[i + 1]) * k : p[i] + (p[j] - p[i]) * k;
      xs.push(o);
    }
  }
  xs.sort((a, b) => a - b);
  const out = [];
  for(let i = 0; i + 1 < xs.length; i += 2) if(xs[i + 1] > lo && xs[i] < hi) out.push([Math.max(lo, xs[i]), Math.min(hi, xs[i + 1])]);
  return out;
}
function _dwmBox(p){ let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity; for(let i = 0; i < p.length; i += 2){ x0 = Math.min(x0, p[i]); x1 = Math.max(x1, p[i]); y0 = Math.min(y0, p[i + 1]); y1 = Math.max(y1, p[i + 1]); } return {x0, y0, x1, y1}; }
// Raised floor: tiles from the area's lower-left corner (or a set origin).
function dwMepFloor(z, d){
  const u = dwUpm(d), p = z.pts || [];
  if(!u || p.length < 6) return null;
  const ts = (Number(z.ts) || 600) / 1000 * u, b = _dwmBox(p);
  const ox = z.ox != null ? Number(z.ox) : b.x0, oy = z.oy != null ? Number(z.oy) : b.y0;
  const i0 = Math.floor((b.x0 - ox) / ts), i1 = Math.ceil((b.x1 - ox) / ts), j0 = Math.floor((b.y0 - oy) / ts), j1 = Math.ceil((b.y1 - oy) / ts);
  if((i1 - i0) * (j1 - j0) > 40000) return {big:true, ts, ox, oy, b};
  let full = 0, cut = 0, ped = 0; const pf = dwMepPerfAt(d, p, ox, oy, ts);
  const e = ts * 0.004;                          // v342: a corner on the edge counts as inside (6 × 3 m is 50 full tiles, not 40 and 10 cut)
  for(let i = i0; i < i1; i++) for(let j = j0; j < j1; j++){
    const x = ox + i * ts, y = oy + j * ts; if(pf.has(i + "," + j)) continue;
    const c = [_dwmIn(x + e, y + e, p), _dwmIn(x + ts - e, y + e, p), _dwmIn(x + ts - e, y + ts - e, p), _dwmIn(x + e, y + ts - e, p)], k = c.filter(Boolean).length;
    if(k === 4) full++; else if(k || _dwmIn(x + ts / 2, y + ts / 2, p)) cut++;
  }
  const nodes = dwMepPedNodes(p, ox, oy, ts, i0, i1, j0, j1); ped = nodes.length;     // v318: the wall row too
  let area = 0; for(let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) area += (p[j] + p[i]) * (p[j + 1] - p[i + 1]);
  const perf = (d.items || []).filter(it => it.k === "dc_tile" && _dwmIn(Number(it.x), Number(it.y), p)).length;
  return {ts, ox, oy, b, full, cut, ped, nodes, perf, area:Math.abs(area / 2) / (u * u), fh:Number(z.fh) || 600};
}
// v377: the places of the grid that a perforated panel takes ("i,j"): the plain one that would lie there is not ordered as well
function dwMepPerfAt(d, p, ox, oy, ts){ const S = new Set(); (d.items || []).forEach(it => { if(it.k === "dc_tile" && _dwmIn(Number(it.x), Number(it.y), p)) S.add(Math.floor((Number(it.x) - ox) / ts + 1e-6) + "," + Math.floor((Number(it.y) - oy) / ts + 1e-6)); }); return S; }
// v318: where the pedestals stand. Every tile corner inside the area or on its
// edge, and along the walls where a grid line meets them (the cut tiles there sit
// on a pedestal at the wall too), and the area's corners. The BOQ and the 3D view
// both count from this list, so they always agree.
function dwMepPedNodes(p, ox, oy, ts, i0, i1, j0, j1){
  const out = [], seen = new Set(), q = ts / 50;
  const put = (x, y) => { const k = Math.round(x / q) + "," + Math.round(y / q); if(!seen.has(k)){ seen.add(k); out.push([x, y]); } };
  const near = (x, y) => _dwmIn(x, y, p) || [[1, 1], [-1, 1], [1, -1], [-1, -1]].some(([a, b]) => _dwmIn(x + a * q * 0.01, y + b * q * 0.01, p));
  for(let i = i0; i <= i1; i++) for(let j = j0; j <= j1; j++){ const x = ox + i * ts, y = oy + j * ts; if(near(x, y)) put(x, y); }
  const lo = -Infinity, hi = Infinity;
  for(let i = i0; i <= i1; i++){ const x = ox + i * ts; _dwmClip(p, true, x, lo, hi).forEach(s => { put(x, s[0]); put(x, s[1]); }); }
  for(let j = j0; j <= j1; j++){ const y = oy + j * ts; _dwmClip(p, false, y, lo, hi).forEach(s => { put(s[0], y); put(s[1], y); }); }
  for(let i = 0; i < p.length; i += 2) put(p[i], p[i + 1]);
  return out;
}
// Extra drawing for an area (called by dwZonePrims): the tile grid of a
// raised floor, and "CONTAINED" on a contained aisle.
function dwMepZoneExtra(z, d, out){
  if(z.t === "rf"){
    const F = dwMepFloor(z, d);
    if(!F || F.big) return out;
    const p = z.pts, segs = [];
    for(let x = F.ox + Math.ceil((F.b.x0 - F.ox) / F.ts) * F.ts; x < F.b.x1; x += F.ts) _dwmClip(p, true, x, F.b.y0, F.b.y1).forEach(s => segs.push(x, s[0], x, s[1]));
    for(let y = F.oy + Math.ceil((F.b.y0 - F.oy) / F.ts) * F.ts; y < F.b.y1; y += F.ts) _dwmClip(p, false, y, F.b.x0, F.b.x1).forEach(s => segs.push(s[0], y, s[1], y));
    if(segs.length) out.push({t:"l", segs, st:"#90A4AE", lw:0.1});
  }
  return out;
}
// The front of a rack faces +x of the symbol (the heavy edge).
function _dwmRackEnds(it, d){
  const p = it.p || {}, u = dwUpm(d) || 1, a = (Number(it.a) || 0) * Math.PI / 180, dp = (Number(p.d) || 1000) / 1000 * u, gap = 0.3 * u;
  const ca = Math.cos(a), sa = Math.sin(a), x = Number(it.x) || 0, y = Number(it.y) || 0, r = dp / 2 + gap;
  return {front:[x + ca * r, y + sa * r], back:[x - ca * r, y - sa * r]};
}
function dwMepDc(d){
  const items = d.items || [], M = dwMepModel(d), zones = d.zones || [], px = _dwmPoe(d);
  const aisle = (pt, t) => zones.find(z => z.t === t && (z.pts || []).length >= 6 && _dwmIn(pt[0], pt[1], z.pts));
  const racks = items.filter(it => (dwKind(it.k) || {}).rack).map(it => {
    const p = it.p || {}, eqW = (p.eq || []).reduce((a, q) => a + (Number(q.w) || 0), 0) + ((px && px[it.id]) || 0);      // v347: with its PoE
    const kw = _dwmNum(p.kw) != null ? _dwmNum(p.kw) : eqW / 1000;
    const A = _dwmNum(p.pdua), B = _dwmNum(p.pdub);
    const R = {it, tag:it.tag || "", kw, eqW, A, B, feedA:p.db && M.by[p.db] ? M.by[p.db].tag : "", feedB:p.db2 && M.by[p.db2] ? M.by[p.db2].tag : "", warn:[]};
    if(dwUpm(d)){
      const e = _dwmRackEnds(it, d), fc = aisle(e.front, "cold"), fh = aisle(e.front, "hot"), bh = aisle(e.back, "hot"), bc = aisle(e.back, "cold");
      R.aisle = fc && bh ? "Cold front, hot back" : fh ? "Front in a hot aisle" : bc ? "Back in a cold aisle" : fc ? "Cold front" : bh ? "Hot back" : "";
      if(fh || bc) R.warn.push("Turned the wrong way for its aisles");
    }
    if(kw > 0 && A != null && A < kw) R.warn.push(`PDU A ${A} kW is below the rack's ${_dwmFmt(kw, 1)} kW (it must carry the whole rack if B fails)`);
    if(kw > 0 && B != null && B < kw) R.warn.push(`PDU B ${B} kW is below the rack's ${_dwmFmt(kw, 1)} kW`);
    if(kw > 0 && A != null && kw > A * 0.8 && A >= kw) R.warn.push("PDU A above 80% of its rating");
    if(!R.feedA && !R.feedB && kw > 0) R.warn.push("Not fed from a board yet");
    if(R.feedA && !R.feedB) R.single = true;
    return R;
  });
  const it_kw = racks.reduce((a, r) => a + (r.kw || 0), 0);
  const cool = items.filter(it => (dwKind(it.k) || {}).cool).map(it => ({it, tag:it.tag || "", kw:_dwmNum((it.p || {}).kw) || 0}));
  const coolKw = cool.reduce((a, c) => a + c.kw, 0), biggest = Math.max(0, ...cool.map(c => c.kw));
  const ups = M.list.filter(B => B.it.k === "dc_ups" || B.it.k === "pw_gen" || B.it.k === "pw_tx");
  const floors = zones.filter(z => z.t === "rf").map(z => ({z, F:dwMepFloor(z, d)})).filter(x => x.F);
  const warn = [];
  // v384: what the cooling doors of the racks take off never reaches the units of the room
  const doorKw = dwRound(racks.reduce((a, r) => a + (typeof rkdKw === "function" ? rkdKw(r.it, r.kw || 0) : 0), 0), 2), room_kw = it_kw - doorKw, less = doorKw > 0 ? `, of which the cooling doors take ${_dwmFmt(doorKw, 1)} kW` : "";
  if(room_kw > 0.05 && coolKw > 0 && coolKw < room_kw) warn.push(`Cooling ${_dwmFmt(coolKw, 1)} kW is below the IT load ${_dwmFmt(it_kw, 1)} kW${less}`);
  if(room_kw > 0.05 && cool.length > 1 && coolKw - biggest < room_kw) warn.push("No N+1: losing the biggest cooling unit leaves less than the IT load" + less);
  // v295: a data-centre design is on the drawing only when it has cooling, a UPS,
  // a raised floor, hot/cold aisles or a rack given design kW or PDUs. A plain
  // ELV rack (an NVR rack, say) is not one, so it gets no DC checks or sheet.
  const dcUps = ups.some(B => B.it.k === "dc_ups");
  const dcRack = racks.some(r => { const p = r.it.p || {}; return _dwmNum(p.kw) != null || _dwmNum(p.pdua) != null || _dwmNum(p.pdub) != null; });
  const dc = !!(cool.length || dcUps || floors.length || dcRack || zones.some(z => z.t === "hot" || z.t === "cold"));
  if(dc && it_kw > 0 && !cool.length) warn.push("No cooling units on the drawing (CRAC or in-row)");
  return {racks, it_kw, cool, coolKw, n1:cool.length > 1 && coolKw - biggest >= it_kw, ups, floors, warn, dc, has:dc || ups.length > 0, contained:zones.filter(z => (z.t === "hot" || z.t === "cold") && z.cont).length};
}

// ═══════════════════════════════════════════════════════════════════════════
//  SHEETS — load schedules, single-line, riser, containment, data centre
// ═══════════════════════════════════════════════════════════════════════════
// Table rows: arrays, {sec} (a heading line) and {hd} (column titles). A table
// leaves out columns nothing fills (nothing empty prints).
function _dwmFedOf(B, M){ const p = B.it.p || {}; return p.fed && M.by[p.fed] ? M.by[p.fed].tag : p.fedTag ? p.fedTag + " (other floor)" : ""; }
function dwMepLoadRows(d, only){
  const M = dwMepModel(d), rows = [];
  M.list.filter(B => !only || B.id === only).forEach(B => {
    if(!B.ccts.length && !only) return;
    const fed = _dwmFedOf(B, M);
    rows.push({sec:[B.tag, B.K.lb, B.three ? "3-phase 400 V" : "1-phase 230 V", fed ? "fed from " + fed : ""].filter(Boolean).join(" · ")});
    rows.push({hd:["CCT", "DESCRIPTION", "PTS", "LOAD (W)", "PHASE", "CURRENT (A)", "BREAKER (A)", "CABLE", "NOTE"]});
    B.ccts.forEach(c => rows.push([c.un ? "—" : c.key, c.d, c.n, _dwmFmt(c.w), c.ph === "3" ? "3-ph" : c.ph, _dwmFmt(c.I, 1), c.cb, c.cab,
      c.un ? "no circuit yet" : c.feeder ? "feeder" : c.ab ? "A + B: full-load breaker" : ""]));
    rows.push(["L1 / L2 / L3", `${_dwmFmt(B.L[0])} / ${_dwmFmt(B.L[1])} / ${_dwmFmt(B.L[2])} W${B.three ? " · imbalance " + B.imb + "%" : ""}`, "", _dwmFmt(B.con), "", "", "", "", "connected"]);
    rows.push(["DEMAND", `${B.df}% of connected · pf ${B.pf}${B.rating ? " · rating " + _dwmFmt(B.rating, 1) + " kVA (" + B.use + "%)" : ""}`, "", _dwmFmt(B.dem), B.three ? "3-ph" : "", _dwmFmt(B.I, 1),
      B.inc + " incomer", "", _dwmFmt(B.kva, 1) + " kVA"]);
    B.warn.forEach(w => rows.push(["CHECK", w, "", "", "", "", "", "", ""]));
  });
  return {w:[0.07, 0.3, 0.05, 0.08, 0.06, 0.08, 0.09, 0.11, 0.1], rows};
}
function dwMepTrayRows(d){
  const rows = [{hd:["RUN", "TYPE", "SIZE (MM)", "LENGTH (M)", "LEVEL (M)", "SERVICE", "CABLES", "FILL", "LIMIT", "CHECK"]}];
  (d.trays || []).filter(t => t.t !== "trench").sort((a, b) => String(a.tag || "").localeCompare(String(b.tag || ""), undefined, {numeric:true})).forEach(t => {      // v376: a trench has a schedule of its own (139)
    const T = DW_TRAY[t.t] || DW_TRAY.tray, F = dwMepTrayFill(t, d), L = dwMepTrayLen(t, d);
    const svc = typeof dwScSvcLb === "function" ? dwScSvcLb(t) : (DW_TRAY_SVC.find(s => s[0] === (t.svc || "")) || ["", ""])[1];
    rows.push([t.tag || "", T.lb, dwMepTraySize(t), L.ok ? dwFmtLen(L.total) : "", Number(t.z) > 0 || t.lv === "uf" || t.lv === "wl" ? dwRound(dwTrayZ(t), 2) : "", svc === "—" ? "" : svc,
      F.n || "", F.n ? Math.round(F.pct) + "%" : "", F.lim + "%", [F.over ? "over the fill limit" : "", F.mix ? "power and ELV without a divider" : ""].filter(Boolean).join("; ") || (F.n ? "OK" : "")]);
  });
  return {w:[0.1, 0.16, 0.09, 0.08, 0.07, 0.1, 0.06, 0.06, 0.06, 0.22], rows:rows.length > 1 ? rows : []};
}
function dwMepDcRows(d){
  const D = dwMepDc(d), rows = [];
  if(!D.has) return {w:[0.1, 0.2, 0.08, 0.08, 0.07, 0.07, 0.11, 0.08, 0.21], rows};
  if(D.dc && D.racks.length){
    rows.push({sec:"Racks"});
    rows.push({hd:["RACK", "AISLE", "DESIGN KW", "EQUIPMENT W", "PDU A KW", "PDU B KW", "FEED A", "FEED B", "CHECK"]});
    D.racks.forEach(r => rows.push([r.tag, r.aisle || "", r.kw ? _dwmFmt(r.kw, 1) : "", r.eqW ? _dwmFmt(r.eqW) : "", r.A != null ? r.A : "", r.B != null ? r.B : "",
      r.feedA, r.feedB, r.warn.join("; ") || (r.kw ? "OK" : "")]));
  }
  if(D.cool.length){
    rows.push({sec:"Cooling"});
    rows.push({hd:["UNIT", "TYPE", "COOLING KW", "", "", "", "FED FROM", "", ""]});
    D.cool.forEach(c => { const p = c.it.p || {}, M = dwMepModel(d); rows.push([c.tag, (dwKind(c.it.k) || {}).lb || "", c.kw ? _dwmFmt(c.kw, 1) : "", "", "", "", p.db && M.by[p.db] ? M.by[p.db].tag : "", "", ""]); });
  }
  if(D.dc && (D.it_kw || D.coolKw)){
    rows.push({sec:"Summary"});
    rows.push({hd:["ITEM", "VALUE", "", "", "", "", "", "", "CHECK"]});
    rows.push(["IT load", `${_dwmFmt(D.it_kw, 1)} kW over ${D.racks.length} rack${D.racks.length === 1 ? "" : "s"}${D.racks.length ? " · " + _dwmFmt(D.it_kw / D.racks.length, 1) + " kW a rack" : ""}`, "", "", "", "", "", "", ""]);
    if(D.cool.length) rows.push(["Cooling", `${_dwmFmt(D.coolKw, 1)} kW in ${D.cool.length} unit${D.cool.length === 1 ? "" : "s"}`, "", "", "", "", "", "", D.n1 ? "N+1" : D.coolKw >= D.it_kw ? "N" : "short"]);
    if(D.contained) rows.push(["Containment", `${D.contained} contained aisle${D.contained === 1 ? "" : "s"}`, "", "", "", "", "", "", ""]);
    D.warn.forEach(w => rows.push(["CHECK", w, "", "", "", "", "", "", ""]));
  }
  D.ups.forEach((B, i) => {
    if(!i){ rows.push({sec:"UPS, generators and transformers"}); rows.push({hd:["UNIT", "TYPE", "RATING KVA", "LOAD KVA", "LOAD %", "", "FEEDS", "", "CHECK"]}); }
    rows.push([B.tag, B.K.lb, B.rating ? _dwmFmt(B.rating, 1) : "", _dwmFmt(B.kva, 1), B.use != null ? B.use + "%" : "", "", B.kids.map(k => k.tag).concat((B.alt || []).map(k => k.tag + " (second source)")).join(", "), "",
      B.warn.concat(B.sbKva && !(B.sbUse > 80) ? [`${_dwmFmt(B.sbKva, 1)} kVA${B.sbUse != null ? ", " + B.sbUse + "%," : ""} ${B.sbSay}`] : []).join("; ")]);
  });
  D.floors.forEach((x, i) => {
    if(!i){ rows.push({sec:"Raised floor"}); rows.push({hd:["AREA", "AREA M²", "TILE MM", "FULL TILES", "CUT TILES", "PEDESTALS", "PERFORATED", "FLOOR HEIGHT MM", ""]}); }
    const F = x.F;
    rows.push([x.z.lb || "Raised floor", F.big ? "" : dwFmtLen(F.area), Number(x.z.ts) || 600, F.big ? "" : F.full, F.big ? "" : F.cut, F.big ? "" : F.ped, F.big ? "" : F.perf, F.fh, F.big ? "too large to count" : ""]);
  });
  return {w:[0.1, 0.2, 0.08, 0.08, 0.07, 0.07, 0.11, 0.08, 0.21], rows};
}
// One table, with its own titles. Returns the y under it.
function dwMepTable(P, w0, rows, A, f){
  const tot = w0.reduce((s, v) => s + v, 0) || 1, x0 = A.x + 4, W = A.w - 8, rh = 5.2 * f, sz = 2.1 * f;
  // columns that hold nothing in this chunk are left out
  const data = rows.filter(r => Array.isArray(r));
  const keep = w0.map((_, i) => i === 0 || data.some(r => String(r[i] == null ? "" : r[i]).trim() !== ""));
  const wk = w0.map((v, i) => keep[i] ? v : 0), tk = wk.reduce((s, v) => s + v, 0) || tot;
  const cw = wk.map(v => v / tk * W);
  let y = A.y + A.h - 14, z = 0;
  rows.forEach(r => {
    if(r.sec != null){
      y -= 1.5 * f;
      P.text(dwFitText(String(r.sec), W, 2.4 * f, true), x0 + 1, y - rh + 1.6 * f, {size:2.4 * f, bold:true, color:DW_NAVY});
      y -= rh; P.style({stroke:DW_NAVY, lw:0.3}); P.path([[x0, y, x0 + W, y]], false); z = 0;
      return;
    }
    if(r.hd){
      P.style({fill:"#EEF3FB", stroke:null}); P.path([[x0, y - rh, x0 + W, y - rh, x0 + W, y, x0, y]], true);
      let xx = x0;
      r.hd.forEach((v, k) => { if(cw[k] > 0){ P.text(dwFitText(v || "", cw[k] - 2, 1.7 * f, true), xx + 1.2, y - rh + 1.6 * f, {size:1.7 * f, bold:true, color:DW_NAVY}); xx += cw[k]; } });
      y -= rh; z = 0;
      return;
    }
    const warnRow = r[0] === "CHECK", noteRow = r[0] === "NOTE";     // v313: a note runs across the row too
    if(warnRow){ P.style({fill:"#FFF4E5", stroke:null}); P.path([[x0, y - rh, x0 + W, y - rh, x0 + W, y, x0, y]], true); }
    else if(z++ % 2){ P.style({fill:"#F7F9FC", stroke:null}); P.path([[x0, y - rh, x0 + W, y - rh, x0 + W, y, x0, y]], true); }
    let xx = x0;
    const strong = r[0] === "DEMAND" || r[0] === "L1 / L2 / L3";
    r.forEach((v, k) => {
      if(!(cw[k] > 0)) return;
      // a check line runs across the row
      const width = (warnRow || noteRow) && k === 1 ? W - cw[0] - 2 : cw[k] - 2;
      if((warnRow || noteRow) && k > 1) return;
      P.text(dwFitText(v == null ? "" : String(v), width, sz, k === 0 || strong), xx + 1.2, y - rh + 1.6 * f, {size:sz, bold:k === 0 || strong, color:warnRow ? "#B45309" : DW_INK});
      xx += cw[k];
    });
    y -= rh;
    P.style({stroke:"#C5CED8", lw:0.1}); P.path([[x0, y, x0 + W, y]], false);
  });
  return y;
}
// Split rows over pages, repeating the heading and titles of a table that
// carries on.
function dwMepChunks(rows, per){
  const out = [], hOf = r => r.sec != null ? 1.3 : 1;      // v347: a heading line takes 6.7 mm, not 5.2: 30 drop cables ran off the sheet
  let cur = [], sec = null, hd = null, h = 0;
  rows.forEach(r => {
    if(cur.length && h + (r.sec != null ? 3.3 : r.hd ? 2 : 1) > per + 1e-9){ out.push(cur); cur = []; if(r.sec == null){ if(sec) cur.push({sec:sec.sec + " (continued)"}); if(hd && !r.hd) cur.push(hd); } h = cur.reduce((a, x) => a + hOf(x), 0); }
    h += hOf(r);
    if(r.sec != null){ sec = r; hd = null; }
    if(r.hd) hd = r;
    cur.push(r);
  });
  if(cur.some(r => Array.isArray(r))) out.push(cur);
  return out;
}

// ── Single-line diagram ──────────────────────────────────────────────────────
// Boards top-down from their source: each board is a box over its busbar, and
// each way drops from the busbar with its breaker, cable and what it feeds.
// When a sheet would be too crowded, the final circuits of each board are
// shown as one line and the load schedule carries the detail.
function _dwmSldLayout(M, roots, collapse){
  const COL = 12, LH = 46, nodes = [];
  const wayList = B => {
    const kids = B.ccts.filter(c => c.kid && !c.kid.cycle);
    const leaf = B.ccts.filter(c => !c.kid);
    if(collapse && leaf.length > 1) return [{sum:true, n:leaf.length, w:leaf.reduce((a, c) => a + c.w, 0)}].concat(kids);
    return leaf.concat(kids);
  };
  const width = (B, seen) => {
    if(seen.has(B.id)) return COL;
    seen.add(B.id);
    const ways = wayList(B);
    B._w = Math.max(30, ways.reduce((a, c) => a + (c.kid ? width(c.kid, seen) : COL), 0));
    B._ways = ways;
    return B._w;
  };
  let depth = 0;
  const place = (B, x, lvl, seen) => {
    if(seen.has(B.id)) return;
    seen.add(B.id);
    depth = Math.max(depth, lvl);
    nodes.push({B, x, w:B._w, lvl});
    let xx = x;
    (B._ways || []).forEach(c => {
      const cw = c.kid ? c.kid._w : COL;
      c._x = xx + cw / 2;
      if(c.kid) place(c.kid, xx, lvl + 1, seen);
      xx += cw;
    });
  };
  let x = 0;
  const seen = new Set(), seen2 = new Set();
  roots.forEach(R => { width(R, seen); });
  roots.forEach(R => { place(R, x, 0, seen2); x += R._w + 8; });
  return {nodes, W:Math.max(1, x - 8), H:(depth + 1) * LH + 34, LH, COL};
}
function dwMepPaintSld(P, d, roots, A, f){
  const M = dwMepModel(d);
  const R = (roots || []).map(id => M.by[id]).filter(Boolean);
  if(!R.length) return;
  let L = _dwmSldLayout(M, R, false);
  const fit = Lx => Math.min(1.6, (A.w - 16) / Lx.W, (A.h - 26) / Lx.H);
  let s = fit(L);
  if(s < 0.75){ L = _dwmSldLayout(M, R, true); s = fit(L); }
  const top = A.y + A.h - 18, x0 = A.x + 8 + Math.max(0, (A.w - 16 - L.W * s) / 2);
  const X = v => x0 + v * s, Y = v => top - v * s, ts = v => Math.max(1.1, v * s);
  const pos = {};
  L.nodes.forEach(n => { pos[n.B.id] = n; });
  const brk = (cx, cy) => { P.style({stroke:DW_INK, fill:"#FFFFFF", lw:0.25}); P.path([[X(cx - 1.1), Y(cy - 1.6), X(cx + 1.1), Y(cy - 1.6), X(cx + 1.1), Y(cy + 1.6), X(cx - 1.1), Y(cy + 1.6)]], true);
    P.style({stroke:DW_INK, lw:0.25}); P.path([[X(cx - 1.1), Y(cy + 1.6), X(cx + 1.1), Y(cy - 1.6)]], false); };
  L.nodes.forEach(n => {
    const B = n.B, p = B.it.p || {}, bx = n.x + n.w / 2, y0 = n.lvl * L.LH, col = DW_SYS[B.K.sys].c;
    const bw = Math.min(n.w - 4, 34), bh = 11;
    // the board
    P.style({stroke:col, fill:dwHexMix(col, 0.88), lw:0.45}); P.path([[X(bx - bw / 2), Y(y0), X(bx + bw / 2), Y(y0), X(bx + bw / 2), Y(y0 + bh), X(bx - bw / 2), Y(y0 + bh)]], true);
    P.text(dwFitText(B.tag || "", bw * s - 2, ts(2.6), true), X(bx), Y(y0 + 3.6), {size:ts(2.6), bold:true, al:"c", va:"m", color:DW_INK});
    P.text(dwFitText(B.alt && !B.ccts.length ? `second source · ${_dwmFmt(B.sbKva, 1)} kVA` : `${B.three ? "3-ph" : "1-ph"} · ${B.inc} A · ${_dwmFmt(B.kva, 1)} kVA`, bw * s - 2, ts(1.8), false), X(bx), Y(y0 + 7.8), {size:ts(1.8), al:"c", va:"m", color:DW_MUTE});
    if(B.it.k === "pw_gen"){ P.style({stroke:col, lw:0.3}); P.circle(X(bx), Y(y0 - 3.5), 2.8 * s); P.text("G", X(bx), Y(y0 - 3.5), {size:ts(2.6), bold:true, al:"c", va:"m", color:col}); }      // v347: a generator had the transformer's symbol
    else if(B.K.src){ P.style({stroke:col, lw:0.3}); P.circle(X(bx - 2.2), Y(y0 - 3.5), 2.4 * s); P.circle(X(bx + 2.2), Y(y0 - 3.5), 2.4 * s); }
    const ways = B._ways || [];
    if(!ways.length) return;
    // busbar
    const bus = y0 + bh + 5, xa = Math.min(bx, ...ways.map(c => c._x)), xb = Math.max(bx, ...ways.map(c => c._x));
    P.style({stroke:DW_INK, lw:0.3}); P.path([[X(bx), Y(y0 + bh), X(bx), Y(bus)]], false);
    P.style({stroke:DW_INK, lw:0.9}); P.path([[X(xa - 1), Y(bus), X(xb + 1), Y(bus)]], false);
    ways.forEach(c => {
      if(c.kid){
        const k = pos[c.kid.id]; if(!k) return;
        const ky = k.lvl * L.LH, kx = k.x + k.w / 2;
        P.style({stroke:DW_INK, lw:0.3}); P.path([[X(c._x), Y(bus), X(c._x), Y(bus + 6), X(kx), Y(bus + 6), X(kx), Y(ky)]], false);
        brk(c._x, bus + 3);
        P.text(dwFitText(`${c.cb} A · ${c.cab}`, 40, ts(1.6), false), X(kx + 1.2), Y(ky - 4), {size:ts(1.6), va:"m", color:DW_MUTE});
        return;
      }
      P.style({stroke:DW_INK, lw:0.25}); P.path([[X(c._x), Y(bus), X(c._x), Y(bus + 9)]], false);
      brk(c._x, bus + 4);
      // label down the drop: the way and its breaker, then what it feeds
      const l1 = c.sum ? `${c.n} final circuits` : `${c.un ? "—" : c.key} · ${c.cb} A ${c.ph === "3" ? "TP" : "SP"} · ${c.cab}`;
      const l2 = c.sum ? `${_dwmFmt(c.w / 1000, 1)} kW · see load schedule` : `${c.d} · ${_dwmFmt(c.w)} W`;
      P.text(dwFitText(l1, 24 * s, ts(1.6), true), X(c._x - 0.6), Y(bus + 10), {size:ts(1.6), bold:true, rot:-90, al:"l", va:"t", color:DW_INK});
      P.text(dwFitText(l2, 24 * s, ts(1.5), false), X(c._x + 0.6), Y(bus + 10), {size:ts(1.5), rot:-90, al:"l", va:"b", color:DW_MUTE});
    });
    // a second source (ATS / STS): dashed from that board
    if(p.fed2 && pos[p.fed2]){
      const o = pos[p.fed2], ox = o.x + o.w / 2, oy = o.lvl * L.LH + bh;
      P.style({stroke:"#B45309", lw:0.3, dash:[1.6, 1]}); P.path([[X(ox + 3), Y(oy), X(ox + 3), Y(y0 - 2), X(bx + 3), Y(y0 - 2), X(bx + 3), Y(y0)]], false);
    }
  });
  P.text("Breaker sizes and cables are indicative (current x 1.25, typical copper sizes) - confirm with grouping, ambient and volt-drop calculations.", A.x + 6, A.y + 5, {size:1.8 * f, color:DW_MUTE});
}

// ── Riser ────────────────────────────────────────────────────────────────────
// The floors of the project, top floor first: the boards of each floor and
// what feeds them across floors (a board's "fed from a board on another
// floor"), the racks and their uplinks, and how many devices each floor has.
function dwMepLevelKey(lv){
  const s = String(lv || "").trim().toUpperCase().replace(/\s+/g, "");
  if(!s) return 50;
  if(/^(RF|ROOF.*|R)$/.test(s)) return 99;
  let m = /^B(\d*)$/.exec(s) || /^(?:BASEMENT|LG)(\d*)$/.exec(s);
  if(m) return -(Number(m[1]) || 1);
  if(/^(GF|G|GROUND.*|0|00|L0)$/.test(s)) return 0;
  if(/^(M|MZ|MEZ|MEZZ)/.test(s)) return 0.5;
  // v347: FF, SF and TF, and a basement written -1, stood in the wrong order in the riser
  m = /^(FF|FIRST|SF|SECOND|TF|THIRD|FOURTH|FIFTH|SIXTH)/.exec(s);
  if(m) return {FF:1, FIRST:1, SF:2, SECOND:2, TF:3, THIRD:3, FOURTH:4, FIFTH:5, SIXTH:6}[m[1]];
  m = /^L?[-\u2212](\d+)$/.exec(s);
  if(m) return -Number(m[1]);
  m = /(\d+)/.exec(s);
  return m ? Number(m[1]) : 50;
}
function dwMepFloors(d){
  // v345: a floor of a building stands with the floors of that building only
  if(d.bld && d.bld.id && typeof dwBldFloors === "function"){
    const F = dwBldFloors(d.bld.id).map(x => x.id === d.id ? d : x);
    if(F.length) return F.map((x, i) => ({d:x, key:i, lb:dwBldLb(x)})).reverse();
  }
  const all = (state.drawings || []).filter(x => !x.del && !x.deleted);
  const same = d.project ? all.filter(x => x.project === d.project) : [];
  const list = [d].concat(same.filter(x => x.id !== d.id));
  return list.map(x => ({d:x, key:dwMepLevelKey(x.lvl), lb:x.lvl || x.sheetNo || dwTitleOf(x)}))
    .sort((a, b) => b.key - a.key || String(a.lb).localeCompare(String(b.lb)));
}
// v295: a single-floor ELV drawing with only a rack has no riser to draw.
function dwMepRiserCols(d){
  const F = dwMepFloors(d), any = fn => F.some(x => (x.d.items || []).some(fn));
  return {p:any(it => dwMepIsPanel(it)), r:any(it => (dwKind(it.k) || {}).rack), n:F.length};
}
function dwMepRiserHas(d){ const C = dwMepRiserCols(d); return C.p || (C.r && C.n > 1); }
function dwMepPaintRiser(P, d, chunk, A, f){
  const floors = dwMepFloors(d);
  if(!floors.length) return;
  const x0 = A.x + 4, W = A.w - 8, top = A.y + A.h - 16, bot = A.y + 10;
  const C = dwMepRiserCols(d);
  const lw = W * 0.12, pw = C.p ? W * 0.44 : 0, iw = C.r ? W * (C.p ? 0.24 : 0.44) : 0, sw = W - lw - pw - iw;
  const xl = x0, xp = x0 + lw, xi = xp + pw, xs = xi + iw;
  // v347: more boards or racks than fit in one line go in several lines, on a taller floor where the sheet has room
  // (60 racks were slivers nobody could read)
  const perOf = (n, w, mn) => (w - 4) / Math.max(1, n) - 2 >= mn ? Math.max(1, n) : Math.max(1, Math.floor((w - 4) / (mn + 2)));
  const need = Math.max(0, ...floors.map(F => { const nB = dwMepPanels(F.d).length, nR = (F.d.items || []).filter(it => (dwKind(it.k) || {}).rack).length, R = Math.ceil(nB / perOf(nB, pw, 11)), Q = Math.ceil(nR / perOf(nR, iw, 9));
    return Math.max(R > 1 ? 3 + R * 12 : 0, Q > 1 ? 3 + Q * 7 : 0); }));
  const bh = Math.min(Math.max(42, need), (top - bot) / floors.length), sz = Math.max(1.4, Math.min(2.2, bh / 7)) * Math.min(1, f + 0.2);
  P.text("FLOOR", xl + 2, top + 3, {size:1.9 * f, bold:true, color:DW_NAVY});
  if(C.p) P.text("POWER - boards and feeders", xp + 2, top + 3, {size:1.9 * f, bold:true, color:DW_NAVY});
  if(C.r) P.text("IT / ELV - racks and backbone", xi + 2, top + 3, {size:1.9 * f, bold:true, color:DW_NAVY});
  P.text("DEVICES ON THE FLOOR", xs + 2, top + 3, {size:1.9 * f, bold:true, color:DW_NAVY});
  const box = {}, tags = {};
  const put = (key, x, y, w, h, col, t1, t2) => {
    P.style({stroke:col, fill:dwHexMix(col, 0.88), lw:0.35}); P.path([[x, y, x + w, y, x + w, y + h, x, y + h]], true);
    const z = Math.min(sz, h * 0.42);
    P.text(dwFitText(t1, w - 1.5, z, true), x + w / 2, y + h * 0.62, {size:z, bold:true, al:"c", va:"m", color:DW_INK});
    if(t2) P.text(dwFitText(t2, w - 1.5, z * 0.8, false), x + w / 2, y + h * 0.26, {size:z * 0.8, al:"c", va:"m", color:DW_MUTE});
    box[key] = {x, y, w, h};
  };
  floors.forEach((F, i) => {
    const yb = top - (i + 1) * bh, yt = yb + bh, fd = F.d;
    P.style({stroke:"#9AA7B8", lw:0.2}); P.path([[x0, yb, x0 + W, yb]], false);
    if(!i){ P.path([[x0, yt, x0 + W, yt]], false); }
    [C.p ? xp : null, C.r ? xi : null, xs].filter(x => x != null).forEach(x => { P.style({stroke:"#D5DCE4", lw:0.15}); P.path([[x, yb, x, yt]], false); });
    P.text(dwFitText(String(F.lb), lw - 3, sz * 1.15, true), xl + 2, yb + bh / 2 + sz * 0.5, {size:sz * 1.15, bold:true, va:"m", color:DW_INK});
    if(fd.id === d.id) P.text("this drawing", xl + 2, yb + bh / 2 - sz * 0.9, {size:sz * 0.75, va:"m", color:DW_MUTE});
    const M = dwMepModel(fd), boards = M.list, racks = (fd.items || []).filter(it => (dwKind(it.k) || {}).rack), px = _dwmPoe(fd);
    const rowsOf = (n, w, mx, mn, g) => { const per = perOf(n, w, mn), R = Math.ceil(Math.max(1, n) / per), h = Math.min(bh * 0.42, 11, R > 1 ? (bh - 3) / R - g : 11), st = (bh - 3) / R;
      return {w:Math.min(mx, (w - 4) / per - 2), h, at:k => [k % per, R < 2 ? yb + (bh - h) / 2 : yt - 1.5 - h - Math.floor(k / per) * st]}; };
    const RB = rowsOf(boards.length, pw, 26, 11, 4), bw = RB.w, bhh = RB.h;
    boards.forEach((B, k) => {
      const [c, y] = RB.at(k), x = xp + 2 + c * (bw + 2);
      put(fd.id + "|" + B.id, x, y, bw, bhh, DW_SYS[B.K.sys].c, B.tag, `${_dwmFmt(B.kva, 1)} kVA`);
      tags[(fd.id === d.id ? "" : fd.id + "|") + B.tag] = fd.id + "|" + B.id;
      tags["*|" + B.tag] = tags["*|" + B.tag] || fd.id + "|" + B.id;
    });
    const RR = rowsOf(racks.length, iw, 20, 9, 1.6), rw = RR.w;
    racks.forEach((it, k) => {
      const [c, y] = RR.at(k), x = xi + 2 + c * (rw + 2);
      const kw = _dwmLoadOf(it, px) / 1000;
      put(fd.id + "|" + it.id, x, y, rw, RR.h, DW_SYS.dc.c, it.tag || "Rack", kw ? _dwmFmt(kw, 1) + " kW" : "");
      tags["R*|" + (it.tag || "")] = tags["R*|" + (it.tag || "")] || fd.id + "|" + it.id;
    });
    // what is on the floor, by system
    const cnt = {};
    (fd.items || []).forEach(it => { const K = dwKind(it.k); if(K && !K.panel && !K.rack) cnt[K.sys] = (cnt[K.sys] || 0) + 1; });
    const lines = DW_SYS_ORDER.filter(s => cnt[s]).map(s => `${DW_SYS[s].lb} ${cnt[s]}`);
    const per = Math.max(1, Math.floor((bh - 3) / (sz * 1.25)));
    lines.slice(0, per).forEach((t, k) => P.text(dwFitText(k === per - 1 && lines.length > per ? `+ ${lines.length - per + 1} more systems` : t, sw - 4, sz * 0.85, false), xs + 2, yt - 2 - (k + 0.8) * sz * 1.25, {size:sz * 0.85, color:DW_INK}));
  });
  // links: same-floor feeders, cross-floor feeders, rack uplinks
  const lanes = {};
  const link = (a, b, col, dash, label) => {
    const A1 = box[a], B1 = box[b]; if(!A1 || !B1) return;
    const ax = A1.x + A1.w / 2, bx = B1.x + B1.w / 2;
    const up = A1.y > B1.y, ay = up ? A1.y : A1.y + A1.h, by = up ? B1.y + B1.h : B1.y;
    const my = (ay + by) / 2;
    P.style({stroke:col, lw:0.35, dash:dash || null});
    if(a.split("|")[0] === b.split("|")[0]){
      // v347: on one floor the line goes under the boxes, and between them to another row. It ran through the ones
      // between, over their names, and read as one board feeding the next
      const n = lanes[a] = lanes[a] || (lanes.n = (lanes.n || 0) + 1), yy = A1.y - 1.2 - (n - 1) % 4 * 0.8, s = bx > ax ? 0.6 : -0.6, gx = B1.x - 1;
      if(Math.abs(A1.y - B1.y) < 0.5) P.path([[ax + s, A1.y, ax + s, yy, bx - s, yy, bx - s, B1.y]], false);
      else { const e = B1.y < A1.y ? B1.y + B1.h : B1.y, e2 = B1.y < A1.y ? e + 0.6 : e - 0.6; P.path([[ax, A1.y, ax, yy, gx, yy, gx, e2, bx, e2, bx, e]], false); }
    } else P.path([[ax, ay, ax, my, bx, my, bx, by]], false);
    if(label) P.text(dwFitText(label, 30, sz * 0.72, false), bx + 0.8, my + 0.6, {size:sz * 0.72, color:col});
  };
  floors.forEach(F => {
    const fd = F.d, M = dwMepModel(fd);
    M.list.forEach(B => {
      const p = B.it.p || {}, me = fd.id + "|" + B.id;
      if(p.fed && M.by[p.fed]) link(fd.id + "|" + p.fed, me, DW_INK, null, "");
      else if(p.fedTag){ const t = tags["*|" + String(p.fedTag).trim()]; if(t && t !== me) link(t, me, DW_INK, null, p.fcab || ""); }
      if(p.fed2 && M.by[p.fed2]) link(fd.id + "|" + p.fed2, me, "#B45309", [1.6, 1], "");
    });
    (fd.items || []).filter(it => (dwKind(it.k) || {}).rack && (it.p || {}).up).forEach(it => {
      const t = tags["R*|" + String(it.p.up).trim()];
      if(t) link(t, fd.id + "|" + it.id, DW_SYS.dc.c, [2.4, 1], (DW_CABLES[it.p.upc] || {}).lb || "");
    });
  });
  if(floors.length < 2) P.text("Only this drawing is in the riser. Give the other floors of the project their own drawings, with the same project and a level code, and they join it.", x0, A.y + 4, {size:1.8 * f, color:DW_MUTE});
}

// ── Sheets in the PDF ────────────────────────────────────────────────────────
// table: the sheet is a table split over pages; otherwise one drawing a page.
const DW_MEP_SHEETS = {
  loads:{lb:"Load schedules",      table:true, ck:"Load schedules"},
  sld:  {lb:"Single-line diagram", ck:"Single-line diagram"},
  riser:{lb:"Riser diagram",       ck:"Riser diagram"},
  ctm:  {lb:"Containment schedule",table:true, ck:"Containment schedule"},
  dcs:  {lb:"Data centre schedule",table:true, ck:"Data centre schedule"}};
function dwMepPaint(P, d, kind, chunk, A, f){
  if(kind === "loads") dwMepTable(P, dwMepLoadRows(d).w, chunk, A, f);
  else if(kind === "ctm") dwMepTable(P, dwMepTrayRows(d).w, chunk, A, f);
  else if(kind === "dcs") dwMepTable(P, dwMepDcRows(d).w, chunk, A, f);
  else if(kind === "sld") dwMepPaintSld(P, d, chunk, A, f);
  else if(kind === "riser") dwMepPaintRiser(P, d, chunk, A, f);
  else if(typeof dwRkPaint === "function") dwRkPaint(P, d, kind, chunk, A, f);   // v307: racks and ELV
}
// What each MEP sheet would hold on this drawing ([] when nothing).
function dwMepSheetPages(d, kind, per){
  if(kind === "loads") return dwMepChunks(dwMepLoadRows(d).rows, per);
  if(kind === "ctm") return dwMepChunks(dwMepTrayRows(d).rows, per);
  if(kind === "dcs") return dwMepChunks(dwMepDcRows(d).rows, per);
  if(kind === "sld"){
    const M = dwMepModel(d), roots = M.roots.filter(B => B.ccts.length || B.kids.length);
    if(!roots.length) return [];
    // v347: a source that only stands by (the generator of an ATS) was left out: it goes beside the tree it backs up
    const topOf = B => { let x = B, n = 0; while(n++ < 60){ const u = M.by[(x.it.p || {}).fed]; if(!u) break; x = u; } return x; };
    const stand = M.roots.filter(B => B.alt && roots.indexOf(B) < 0);
    // trees side by side while they fit, one big tree a page
    const pages = [];
    let cur = [], w = 0;
    roots.forEach(R => { const T = [R].concat(stand.filter(S => topOf(S.alt[0]) === R)), L = _dwmSldLayout(M, T, true); if(cur.length && w + L.W > 520){ pages.push(cur); cur = []; w = 0; } T.forEach(B => cur.push(B.id)); w += L.W + 8; });
    if(cur.length) pages.push(cur);
    return pages;
  }
  if(kind === "riser") return dwMepRiserHas(d) ? [["riser"]] : [];
  if(typeof dwRkSheetPages === "function") return dwRkSheetPages(d, kind, per);
  return [];
}
function dwMepPer(d, paper){ const G = dwSheetGeom(d, paper || d.paper || "A1"); return Math.max(6, Math.floor((G.area.h - 26) / (5.2 * G.f)) - 1); }
// Called by dwPdfPlan: adds the MEP sheets the export panel has ticked.
function dwMepPages(d, X, pages){
  const per = dwMepPer(d, X.paper);
  Object.keys(DW_MEP_SHEETS).forEach(k => {
    if(X["mep_" + k] === false || (X["mep_" + k] == null && DW_MEP_SHEETS[k].off)) return;
    dwMepSheetPages(d, k, per).forEach(c => pages.push({k, c}));
  });
}
// The export panel's ticks for them (only those that have something).
function dwMepExportOpts(d, ck){
  const per = dwMepPer(d, window._dwEx && window._dwEx.paper);
  return Object.keys(DW_MEP_SHEETS).map(k => {
    const n = dwMepSheetPages(d, k, per).length;
    if(!n) return "";
    if(window._dwEx["mep_" + k] == null) window._dwEx["mep_" + k] = !DW_MEP_SHEETS[k].off;
    return ck("mep_" + k, DW_MEP_SHEETS[k].ck, n > 1 ? n + " sheets" : "");
  }).join("");
}
// One kind of sheet as its own PDF, from the editor.
async function dwMepSheetPdf(kind){
  const E = _dwE; if(!E) return;
  const d = E.d, paper = (window._dwEx && window._dwEx.paper) || d.paper || "A1", list = dwMepSheetPages(d, kind, dwMepPer(d, paper));
  if(!list.length) return toast("Nothing to put on this sheet yet");
  const P = new DwPdf();
  list.forEach((c, i) => dwComposeExtra(P, d, kind, c, {paper, sheet:`${i + 1} / ${list.length}`}));
  const data = await P.end({title:[d.sheetNo, DW_MEP_SHEETS[kind].lb].filter(Boolean).join(" — "), author:dwMe(), subject:[d.project, "Rev " + (d.rev || "0")].filter(Boolean).join(" · ")});
  dwDownload(data, dwFileBase(d) + " " + DW_MEP_SHEETS[kind].lb + ".pdf", "application/pdf");
  saveToast(`${DW_MEP_SHEETS[kind].lb} exported ✓${list.length > 1 ? " — " + list.length + " sheets" : ""}`);
}
window.dwMepSheetPdf = dwMepSheetPdf;
// A preview of one sheet in the app (first page), with the PDF a tap away.
window.dwMepSheetOpen = function(kind){
  const E = _dwE; if(!E || !DW_MEP_SHEETS[kind]) return;
  const d = E.d, paper = "A3", list = dwMepSheetPages(d, kind, dwMepPer(d, paper));
  const P = new DwSvg();
  if(list.length) dwComposeExtra(P, d, kind, list[0], {paper, sheet:`1 / ${list.length}`});
  dwSheet(`${dwSheetHead(DW_MEP_SHEETS[kind].lb, list.length > 1 ? `${list.length} sheets at A3 — the first one here` : dwTitleOf(d))}
  <div class="dw-body">${list.length ? `<div class="dw-mep-prev">${P.end({px:1200, cls:"dw-prev"})}</div>` : `<div class="dw-note">${_dwEsc(dwMepEmptyNote(kind))}</div>`}</div>
  <div class="dw-ft"><button class="btn btn-secondary" onclick="dwSheetClose()">Close</button>${list.length ? `<button class="btn btn-primary" onclick="dwMepSheetPdf('${kind}')">⬇ PDF</button>` : ""}</div>`, {wide:true});
};
function dwMepEmptyNote(kind){
  return {loads:"No board has anything on it yet. Add a board (Power tab), then feed devices from it in their properties.",
    sld:"No board feeds anything yet. Add boards and feed one from another, or feed devices from them.",
    riser:"No board or rack on this project's floors yet.",
    ctm:"No containment drawn yet. Use Tray in the tool bar.",
    dcs:"No racks, cooling units, UPS or raised floor on this drawing yet."}[kind] || (typeof dwRkEmptyNote === "function" && dwRkEmptyNote(kind)) || "Nothing yet.";
}

// ── Excel ────────────────────────────────────────────────────────────────────
function dwMepSheets(d, sheet){
  const M = dwMepModel(d), plain = r => Array.isArray(r);
  sheet("Boards", "Boards (panels)", ["Board", "Type", "Fed from", "Phases", "Incomer (A)", "Ways used", "Ways", "Connected (W)", "Demand factor %", "Demand (W)", "Current (A)", "kVA", "Rating (kVA)", "Load %", "L1 (W)", "L2 (W)", "L3 (W)", "Imbalance %", "Checks"],
    M.list.map(B => [B.tag, B.K.lb, _dwmFedOf(B, M), B.three ? "3" : "1", B.inc, B.waysUsed, B.ways || "", Math.round(B.con), B.df, Math.round(B.dem), dwRound(B.I, 1), dwRound(B.kva, 2),
      B.rating || "", B.use != null ? B.use : "", Math.round(B.L[0]), Math.round(B.L[1]), Math.round(B.L[2]), B.three ? B.imb : "", B.warn.join("; ")]));
  const lr = [];
  M.list.forEach(B => B.ccts.forEach(c => lr.push([B.tag, c.un ? "" : c.key, c.d, c.n, Math.round(c.w), c.ph === "3" ? "3-phase" : c.ph, dwRound(c.I, 1), c.cb, c.cab,
    c.loads.filter(() => !c.kid).map(it => it.tag || "").filter(Boolean).join(", "), [c.un ? "No circuit number yet" : c.feeder ? "Feeder" : "", c.ab ? "One of two feeds: breaker and cable for the whole load" : ""].filter(Boolean).join(". ")])));
  sheet("Load schedules", "Load schedules (breakers and cables are indicative)", ["Board", "Circuit", "Description", "Points", "Load (W)", "Phase", "Current (A)", "Breaker (A)", "Cable", "Tags", "Note"], lr);
  // v370: the length as a number: written as on the sheet it was a text, and Excel added the column up to 0
  const T = dwMepTrayRows(d).rows.filter(plain).map(r => { const n = Number(String(r[3]).replace(/,/g, "")); return r[3] === "" || !isFinite(n) ? r : r.slice(0, 3).concat(n, r.slice(4)); });
  sheet("Containment", "Containment: runs and fill", ["Run", "Type", "Size (mm)", "Length (m)", "Level (m)", "Service", "Cables", "Fill", "Limit", "Check"].concat(T.some(r => r.length > 10) ? ["Finish", "Fittings", "Supports"] : [], T.some(r => r.length > 13) ? ["Place"] : []), T);
  const ct = [];
  (d.trays || []).forEach(t => dwMepTrayFill(t, d).cabs.forEach(c => ct.push([t.tag || "", c.tag || "", (typeof dwCbNq === "function" && dwCbNq(c) > 1 ? dwCbNq(c) + " × " : "") + (DW_CABLES[c.t] || DW_CABLES.cat6).lb, dwRound(_dwmOd(c), 1)])));
  sheet("Cables in containment", "Which cables run in which containment", ["Run", "Cable", "Type", "Diameter (mm)"], ct);
  const D = dwMepDc(d);
  sheet("Data centre", "Data centre: racks", ["Rack", "Aisle", "Design kW", "Equipment W", "PDU A kW", "PDU B kW", "Feed A", "Feed B", "Check"],
    (D.dc ? D.racks : []).map(r => [r.tag, r.aisle || "", r.kw ? dwRound(r.kw, 2) : "", r.eqW || "", r.A != null ? r.A : "", r.B != null ? r.B : "", r.feedA, r.feedB, r.warn.join("; ")])
      .concat(D.dc && D.it_kw ? [["IT load", "", dwRound(D.it_kw, 2), "", "", "", "", "", ""], ["Cooling", "", dwRound(D.coolKw, 2), "", "", "", "", "", D.cool.length ? (D.n1 ? "N+1" : D.coolKw >= D.it_kw ? "N" : "Short of the IT load") : "No cooling units"]] : []));
  sheet("Raised floor", "Raised floor", ["Area", "Area (m²)", "Tile (mm)", "Full tiles", "Cut tiles", "Pedestals", "Perforated tiles", "Floor height (mm)"],
    D.floors.filter(x => !x.F.big).map(x => [x.z.lb || "Raised floor", dwRound(x.F.area, 1), Number(x.z.ts) || 600, x.F.full, x.F.cut, x.F.ped, x.F.perf, x.F.fh]));
}
// Devices sheet: the board and circuit of a device.
function dwMepCctOf(it, d){
  const p = it.p || {}; if(!p.db) return "";
  const B = (d.items || []).find(x => x.id === p.db);
  return B ? (B.tag || "") + (p.cct ? "/" + p.cct : "") : "";
}

// ── Bill of quantities ───────────────────────────────────────────────────────
// Boards by type and rating; containment by type and size, with its fittings
// (estimated from the routes: one coupler a joint, a bend at each corner and
// drop, a tee where a run meets another, supports at the standard spacing).
function dwMepPanelBoq(it, add){
  const K = dwKind(it.k), p = it.p || {};
  const rate = p.kva ? `, ${p.kva} kVA` : p.inc ? `, ${p.inc} A` : "";
  add(it.k + "|" + (p.m || "") + "|" + rate, ["", K.lb + rate + (p.way ? `, ${p.way} ways` : ""), p.m || "", DW_SYS[K.sys].lb, "No.", 1]);
}
function dwMepBoq(d, add){
  const M = dwMepModel(d), cb = {};
  M.list.forEach(B => B.ccts.forEach(c => { if(c.un) return; const k = `${c.cb}|${c.ph === "3" ? "TP" : "SP"}`; cb[k] = (cb[k] || 0) + 1; }));
  Object.keys(cb).sort((a, b) => parseFloat(a) - parseFloat(b)).forEach(k => {
    const [a, ph] = k.split("|"), lb = Number(a) > 125 ? "MCCB" : "MCB";
    add("cb|" + k, ["", `${lb} ${a} A ${ph === "TP" ? "triple pole" : "single pole"} (indicative)`, "", DW_SYS.pwr.lb, "No.", cb[k]]);
  });
  if(!dwUpm(d)) return;
  const run = {};                                // v342: whole metres of all the runs of a size together, as the legend, not each run rounded up
  (d.trays || []).forEach(t => {
    if(t.t === "trench") return;      // v376: 139 counts it
    const T = DW_TRAY[t.t] || DW_TRAY.tray, sz = dwMepTraySize(t), Q = dwMepTrayParts(t, d), sys = "Containment", red = t.t === "conduit" && typeof dwCdCol === "function" && !!dwCdCol(t), rk = t.t + "|" + sz + (red ? "|red" : "");      // v375: a red one for the fire alarm is another article
    if(!run[rk]){ run[rk] = {len:0, row:["", t.t === "conduit" && typeof dwRtCondBoqLb === "function" ? dwRtCondBoqLb(t) : `${T.lb} ${sz} mm`, "", sys, "m", 0]}; add("tr|" + rk, run[rk].row); }
    run[rk].len += Q.len; run[rk].row[5] = dwCeilM(run[rk].len);
    if(Q.bends) add("trb|" + rk, ["", `${T.lb} bend ${sz} mm${red ? ", red" : ""} (estimate)`, "", sys, "No.", Q.bends]);
    if(Q.tees) add("trt|" + rk, ["", `${T.lb} tee ${sz} mm${red ? ", red" : ""} (estimate)`, "", sys, "No.", Q.tees]);
    if(Q.couplers && t.t !== "conduit") add("trc|" + t.t + "|" + sz, ["", `${T.lb} coupler set ${sz} mm (estimate)`, "", sys, "No.", Q.couplers]);
    if(Q.covers) add("trv|" + t.t + "|" + sz, ["", `${T.lb} cover ${sz} mm, 3 m`, "", sys, "No.", Q.covers]);
    if(Q.supports && !(t.t === "conduit" && t.mat === "hdpe")) add("trs|" + rk, ["", `${t.t === "conduit" ? "Saddle / clip" : "Support bracket / hanger"} for ${sz} mm${red ? ", red" : ""} (estimate)`, "", sys, "No.", Q.supports]);
    if(t.t === "conduit" && typeof dwRtCondBoq === "function") dwRtCondBoq(t, Q, sz, add, red);   // v314: couplers, pull boxes, tape
  });
  const tiles = {};
  dwMepDc(d).floors.forEach(x => { if(x.F.big) return; const k = (Number(x.z.ts) || 600) + "|" + x.F.fh + (typeof dwAfKey === "function" ? dwAfKey(x.z) : ""); tiles[k] = tiles[k] || {full:0, cut:0, ped:0, z:x.z}; tiles[k].full += x.F.full; tiles[k].cut += x.F.cut; tiles[k].ped += x.F.ped; });
  Object.keys(tiles).forEach(k => { const [ts, fh] = k.split("|"), q = tiles[k];
    const af = k.split("|").length > 2, md = c => (typeof _dwCbLbOv === "function" && _dwCbLbOv(d, c)) || "";      // v376: by its type (137)
    add("rft|" + k, ["", md("rft|" + k) || (af ? dwAfLb(q.z) : `Raised floor panel ${ts} × ${ts} mm (full + cut)`), (typeof _dwCbModel === "function" && _dwCbModel(d, "rft|" + k)) || (af ? String((q.z.af || {}).mdl || "") : ""), DW_SYS.dc.lb, "No.", q.full + q.cut]);
    add("rfp|" + k, ["", md("rfp|" + k) || (af ? dwAfPed(q.z, fh) : `Raised floor pedestal for ${fh} mm floor height`), (typeof _dwCbModel === "function" && _dwCbModel(d, "rfp|" + k)) || "", DW_SYS.dc.lb, "No.", q.ped]); });
}

// ── Legend ───────────────────────────────────────────────────────────────────
function dwMepLegend(d, rows, o){
  if(o && o.cab === false) return;
  const seen = {};
  (d.trays || []).forEach(t => { if(t.t === "trench" || !dwTrayOn(t, o && o.view)) return; const red = t.t === "conduit" && typeof dwCdCol === "function" && !!dwCdCol(t), k = t.t + "|" + dwMepTraySize(t) + "|" + dwTpKey(t) + (red ? "|red" : ""); if(!seen[k]){ seen[k] = {t:"tray", k:t.t, lv:dwTpKey(t), lb:`${(DW_TRAY[t.t] || DW_TRAY.tray).lb} ${dwMepTraySize(t)}${red ? ", red, fire alarm" : ""}${{uf:", under the floor", wl:", on the wall", wi:", in the wall", sl:", in the slab"}[dwTpKey(t)] || ""}`, len:0, c:t.t === "conduit" && typeof dwRtCondCol === "function" ? dwRtCondCol(t) : ""}; rows.push(seen[k]); }
    seen[k].len += dwMepTrayLen(t, d).total; });
  Object.values(seen).forEach(r => { r.n = dwUpm(d) ? dwCeilM(r.len) + " m" : ""; });
}
function dwMepLegendSym(P, r, x, cy, f){
  const T = DW_TRAY[r.k] || DW_TRAY.tray, h = 1.2 * f;
  if(r.k === "conduit"){ P.style({stroke:r.c || T.c, lw:0.5, dash:r.lv === "uf" ? [1.6, 1.2] : r.lv === "sl" || r.lv === "wi" ? [4, 1, 0.7, 1] : [4, 1.2]}); P.path([[x, cy, x + 9 * f, cy]], false); return; }
  P.style({stroke:T.c, fill:r.k === "ladder" ? null : dwHexMix(T.c, r.k === "trunk" ? 0.7 : r.lv === "uf" ? 0.9 : 0.82), lw:0.25, dash:r.lv === "uf" ? [1.4, 0.9] : null}); P.path([[x, cy - h, x + 9 * f, cy - h, x + 9 * f, cy + h, x, cy + h]], true);
  if(r.lv === "wl"){ P.style({stroke:T.c, lw:0.55}); P.path([[x, cy + h, x + 9 * f, cy + h]], false); }
  if(r.k === "ladder"){ P.style({stroke:T.c, lw:0.15}); for(let i = 1; i < 5; i++) P.path([[x + i * 1.8 * f, cy - h, x + i * 1.8 * f, cy + h]], false); }
}

// ── DXF ──────────────────────────────────────────────────────────────────────
// Layer names the AIA / US National CAD Standard way (discipline - major group
// - minor group), for offices that work to it. The plan keeps its own names
// unless the export asks for these.
const DW_MEP_NCS = {"ELV-CCTV":"T-SECU-CCTV", "ELV-ACS":"T-SECU-ACCS", "ELV-IDS":"T-SECU-INTR", "ELV-FA":"E-FIRE", "ELV-PA":"T-AUDO",
  "ELV-NET":"T-DATA", "ELV-DC":"T-EQPM", "ELV-POLE":"E-SITE-POLE", "ELV-MATV":"T-TELV", "ELV-NC":"T-NURS", "ELV-BMS":"E-AUXL-BMSC",
  "ELV-LEAK":"E-AUXL-LEAK", "ELV-TEXT":"G-ANNO-TEXT", "ELV-AREA-ZONE":"T-SECU-ZONE", "ELV-AREA-AREA":"G-AREA", "ELV-AREA-HOT":"T-EQPM-AISL-HOT",
  "ELV-AREA-COLD":"T-EQPM-AISL-COLD", "ELV-AREA-RF":"A-FLOR-RAIS", "ELV-FTTH":"T-DATA-FTTH"};
function dwMepNcs(n){
  const s = String(n || "");
  if(DW_MEP_NCS[s]) return DW_MEP_NCS[s];
  if(/-TAG$/.test(s)) return dwMepNcs(s.slice(0, -4)) + "-IDEN";
  let m = /^ELV-CABLE-(.+)$/.exec(s);
  if(m){ const C = DW_CABLES[m[1].toLowerCase()] || {}; return (C.pw || C.pwr ? "E-POWR-WIRE-" : C.er ? "E-GRND-COND-" : m[1] === "FIRE" || C.fr ? "E-FIRE-WIRE-" : C.fib ? "T-CABL-FIBR-" : "T-CABL-") + m[1]; }
  m = /^ELV-CCTV-COV-(.+)$/.exec(s);
  if(m) return "T-SECU-CCTV-COVR-" + m[1];
  m = /^ELV-AREA-(.+)$/.exec(s);
  if(m) return "G-AREA-" + m[1];
  return s;
}
function dwMepDxf(W, d, o, LN){
  (d.trays || []).forEach(t => {
    const T = DW_TRAY[t.t] || DW_TRAY.tray, L = W.layer(LN(T.ncs), dwNearestAci(T.c));
    dwMepTrayPrims(t, d, {label:o.lbl !== false}).forEach(P => _dwPrimDxf(W, P, L));
  });
}
function dwMepLayerOf(K){ return K.lay || DW_SYS[K.sys].layer; }

// ── 3D ───────────────────────────────────────────────────────────────────────
// Containment at its level, its real width and depth, with its drops.
function dw3MepTrays(root, X, Y, mat){
  const S = _dw3, T3 = THREE, d = S.d, u = dwUpm(d) || 1, cut = (typeof dw3CutH === "function" ? dw3CutH() : (S.opt && S.opt.cut ? 1.2 : Infinity));
  const mats = {};
  (d.trays || []).forEach(t => {
    const T = DW_TRAY[t.t] || DW_TRAY.tray, p = t.pts || [];
    if(p.length < 4) return;
    if(t.t === "conduit" && typeof dw3RtConduit === "function") return;   // v314: round conduit, drawn by 47
    const w = (Number(t.w) || T.dw) / 1000, h = t.t === "conduit" ? w : (Number(t.h) || T.dh) / 1000;
    const z = dwTrayZ(t);
    if(z > cut) return;
    const m = mats[T.c] || (mats[T.c] = mat(T.c, t.t === "ladder" || t.t === "basket" ? {transparent:true, opacity:0.75} : {}));
    for(let i = 2; i < p.length; i += 2){
      const ax = X(p[i - 2]), ay = Y(p[i - 1]), bx = X(p[i]), by = Y(p[i + 1]), L = Math.hypot(bx - ax, by - ay);
      if(L < 0.01) continue;
      const g = new T3.Mesh(new T3.BoxGeometry(L + (i + 2 < p.length ? w : 0), w, h), m);
      g.position.set((ax + bx) / 2, (ay + by) / 2, z + h / 2); g.rotation.z = Math.atan2(by - ay, bx - ax); g.castShadow = true;
      root.add(g);
    }
    const vt = Math.max(0, Number(t.vert) || 0);
    if(vt > 0){
      const n = p.length, g = new T3.Mesh(new T3.BoxGeometry(w, h, Math.min(vt, z)), m);
      g.position.set(X(p[n - 2]), Y(p[n - 1]), z - Math.min(vt, z) / 2); root.add(g);
    }
  });
  // a raised floor shows as its deck
  (d.zones || []).filter(z => z.t === "rf" && (z.pts || []).length >= 6).forEach(z => {
    if(typeof dw3pRaisedFloor === "function" && dw3pRaisedFloor(root, z, X, Y, mat, cut)) return;   // v317: tiles, pedestals
    const fh = (Number(z.fh) || 600) / 1000, sh = new T3.Shape(), p = z.pts;
    sh.moveTo(X(p[0]), Y(p[1])); for(let i = 2; i < p.length; i += 2) sh.lineTo(X(p[i]), Y(p[i + 1])); sh.closePath();
    const g = new T3.Mesh(new T3.ExtrudeGeometry(sh, {depth:0.04, bevelEnabled:false}), mat("#B0BEC5", {transparent:true, opacity:0.55}));
    g.position.z = fh; root.add(g);
  });
}

// ═══════════════════════════════════════════════════════════════════════════
//  EDITOR — properties, containment tool, load schedule sheet, menu
// ═══════════════════════════════════════════════════════════════════════════
// Symbols that are not fed from a board themselves (switches, passive parts,
// field sensors on their own bus).
const DW_MEP_NOFEED = /^(lt_(sw1|sw2|sw2w|dim)|dc_tile|er_|lp_(rod|down)|tv_(sat|ant|spl|tap|out)|lk_spot|nc_(bed|pull|light|reset|emg)|bms_(ts|hs|co2|dp|io|vlv))/;
function dwMepCanFeed(it){ const K = dwKind(it.k); return !!K && K.sys !== "veh" && !K.door && !K.pole && !K.panel && !DW_MEP_NOFEED.test(it.k); }
function dwMepDefaults(k, p){
  const K = dwKind(k) || {};
  if(K.panel && p.ph == null) p.ph = "3";
  // new power and lighting symbols go on the board chosen in the palette
  const E = _dwE;
  if(E && E.mepFeed && (K.sys === "pwr" || K.sys === "lit") && !K.panel && !DW_MEP_NOFEED.test(k) && E.d.items.some(x => x.id === E.mepFeed)) p.db = E.mepFeed;
  return p;
}
function _dwmBoardOpts(d, self, none){
  const M = dwMepModel(d), skip = new Set();
  if(self){
    // a board cannot be fed from anything it feeds
    const walk = B => { if(!B || skip.has(B.id)) return; skip.add(B.id); B.kids.forEach(walk); };
    walk(M.by[self]);
  }
  return [["", none || "—"]].concat(M.list.filter(B => !skip.has(B.id)).map(B => [B.id, `${B.tag} · ${B.K.lb}`]));
}
// Palette: the board new power and lighting symbols are fed from.
function dwMepPaletteHTML(sys){
  const E = _dwE; if(!E || !(sys === "pwr" || sys === "lit")) return "";
  const opts = _dwmBoardOpts(E.d, null, "No board yet");
  if(opts.length < 2) return `<div class="dw-note" style="padding:0 10px">Place a board first (MDB, SMDB or DB), then choose it here: new sockets and lights are fed from it.</div>`;
  if(E.mepFeed && !opts.some(o => o[0] === E.mepFeed)) E.mepFeed = "";
  return `<div class="dw-mep-feed"><span>Feed new symbols from</span><select onchange="_dwE.mepFeed=this.value">${opts.map(o => `<option value="${_dwEsc(o[0])}" ${o[0] === (E.mepFeed || "") ? "selected" : ""}>${_dwEsc(o[1])}</option>`).join("")}</select></div>`;
}
// Properties of a symbol: its board (for a board), its feed (for a load), and
// for a rack or cooling unit, the data-centre figures.
function dwMepItemHTML(it){
  const E = _dwE, d = E.d, K = dwKind(it.k), p = it.p || {}, parts = [];
  if(K.panel){
    const B = dwMepModel(d).by[it.id];
    const g = [];
    g.push(_dwFld("Fed from", _dwSel("p.fed", p.fed || "", _dwmBoardOpts(d, it.id, "— (source / other floor)"), true)));
    if(!p.fed) g.push(_dwFld("Or a board on another floor", _dwInp("p.fedTag", p.fedTag, "text", `placeholder="e.g. SMDB-B1-01"`)));
    g.push(_dwFld("Phases", _dwSel("p.ph", p.ph || "3", [["3", "3-phase 400 V"], ["1", "1-phase 230 V"]], true)));
    if(p.ph === "1") g.push(_dwFld("On phase", _dwSel("p.sph", p.sph || "", [["", B && B.ph1 && !p.sph ? `Auto (${B.ph1})` : "Auto"], ["L1", "L1"], ["L2", "L2"], ["L3", "L3"]], true)));
    g.push(_dwFld("Incomer (A)", _dwInp("p.inc", p.inc, "number", B ? `placeholder="${B.incAuto} (from the load)"` : "")));
    g.push(_dwFld("Ways", _dwInp("p.way", p.way, "number", `placeholder="e.g. 12"`)));
    g.push(_dwFld("Demand factor (%)", _dwInp("p.df", p.df, "number", `placeholder="100"`)));
    g.push(_dwFld("Power factor", _dwInp("p.pf", p.pf, "number", `placeholder="0.9"`)));
    if(K.src || /^(dc_ups|dc_pdu|dc_sts|pw_ats)$/.test(it.k)) g.push(_dwFld("Rating (kVA)", _dwInp("p.kva", p.kva, "number")));
    if(/^(pw_ats|dc_sts|dc_ups)$/.test(it.k)) g.push(_dwFld("Second source", _dwSel("p.fed2", p.fed2 || "", _dwmBoardOpts(d, it.id, "—"), true)));
    if(p.fed || p.fedTag){ g.push(_dwFld("Feeder breaker (A)", _dwInp("p.fb", p.fb, "number"))); g.push(_dwFld("Feeder cable", _dwInp("p.fcab", p.fcab, "text", `placeholder="e.g. 4C × 35 mm² XLPE/SWA"`))); }
    if(p.fed) g.push(_dwFld("Way on that board", _dwInp("p.fcct", p.fcct, "text", `placeholder="${_dwEsc(it.tag || "")}"`)));
    const kv = B ? `<div class="dw-kv"><div><span>Connected</span><b>${_dwmFmt(B.con / 1000, 1)} kW</b></div><div><span>Demand</span><b>${_dwmFmt(B.dem / 1000, 1)} kW</b></div>
      <div><span>Current</span><b>${_dwmFmt(B.I, 1)} A</b></div><div><span>${B.three ? "Imbalance" : "Phase"}</span><b>${B.three ? B.imb + "%" : (B.ph1 || p.sph || "L1")}</b></div></div>
      <div class="dw-note">${B.ccts.length} circuit${B.ccts.length === 1 ? "" : "s"} · ${B.three ? `L1 ${_dwmFmt(B.L[0])} W · L2 ${_dwmFmt(B.L[1])} W · L3 ${_dwmFmt(B.L[2])} W` : _dwmFmt(B.con) + " W"} · ${_dwmFmt(B.kva, 1)} kVA</div>` : "";
    parts.push(`<div class="dw-sec"><div class="dw-sh">Board</div>${kv}${B && B.warn.length ? `<div class="dw-warn">${B.warn.map(_dwEsc).join("<br>")}</div>` : ""}
      <div class="dw-grid2">${g.join("")}</div>
      <div class="dw-acts"><button type="button" class="btn btn-sm btn-secondary" onclick="dwMepDbOpen(${jsArg(it.id)})">☰ Load schedule</button>
      <button type="button" class="btn btn-sm btn-secondary" onclick="dwMepSheetOpen('sld')">⚡ Single-line</button></div></div>`);
    return parts.join("");
  }
  if(K.rack){
    const D = dwMepDc(d), R = D.racks.find(r => r.it.id === it.id) || {warn:[]};
    parts.push(`<div class="dw-sec"><div class="dw-sh">Rack power and aisle</div>
      ${R.aisle ? `<div class="dw-note">${_dwEsc(R.aisle)}</div>` : ""}${R.warn.length ? `<div class="dw-warn">${R.warn.map(_dwEsc).join("<br>")}</div>` : ""}
      <div class="dw-grid2">${_dwFld("Design load (kW)", _dwInp("p.kw", p.kw, "number", R.eqW ? `placeholder="${_dwmFmt(R.eqW / 1000, 2)} (equipment)"` : ""))}
      ${_dwFld("PDU A (kW)", _dwInp("p.pdua", p.pdua, "number"))}${_dwFld("PDU B (kW)", _dwInp("p.pdub", p.pdub, "number"))}
      ${_dwFld("Feed A from", _dwSel("p.db", p.db || "", _dwmBoardOpts(d, null, "—"), true))}${p.db ? _dwFld("Feed A circuit", _dwInp("p.cct", p.cct, "text")) : ""}
      ${_dwFld("Feed B from", _dwSel("p.db2", p.db2 || "", _dwmBoardOpts(d, null, "—"), true))}${p.db2 ? _dwFld("Feed B circuit", _dwInp("p.cct2", p.cct2, "text")) : ""}
      ${_dwFld("Uplink to rack", _dwInp("p.up", p.up, "text", `placeholder="e.g. MDF rack tag"`))}
      ${p.up ? _dwFld("Uplink cable", _dwSel("p.upc", p.upc || "fsm", Object.keys(DW_CABLES).map(k => [k, DW_CABLES[k].lb]))) : ""}</div>
      <div class="dw-note">The heavy edge of the rack is its front: it should face the cold aisle.</div></div>`);
    return parts.join("");
  }
  if(K.cool) parts.push(`<div class="dw-sec"><div class="dw-sh">Cooling</div><div class="dw-grid2">${_dwFld("Cooling capacity (kW)", _dwInp("p.kw", p.kw, "number"))}</div></div>`);
  if(!dwMepCanFeed(it)) return parts.join("");
  const M = dwMepModel(d), B = p.db && M.by[p.db], c = B && B.ccts.find(x => x.loads.includes(it));
  const g = [_dwFld("Fed from", _dwSel("p.db", p.db || "", _dwmBoardOpts(d, null, K.sys === "pwr" || K.sys === "lit" ? "— not on a board yet" : "— (PoE / own supply)"), true))];
  if(p.db || K.sys === "pwr" || K.sys === "lit"){
    g.push(_dwFld("Circuit", _dwInp("p.cct", p.cct, "text", `placeholder="e.g. L1, S3"`)));
    g.push(_dwFld("Load (W)", _dwInp("p.w", p.w, "number", `placeholder="${dwMepLoadW(Object.assign({}, it, {p:Object.assign({}, p, {w:null})}))}"`)));
    g.push(_dwFld("Phase", _dwSel("p.ph", p.ph || "", DW_MEP_PH)));
  }
  parts.push(`<div class="dw-sec"><div class="dw-sh">Power</div><div class="dw-grid2">${g.join("")}</div>
    ${c ? `<div class="dw-note">${_dwEsc(B.tag)} · ${c.un ? "no circuit yet" : "circuit " + _dwEsc(c.key)} · ${c.ph === "3" ? "3-phase" : c.ph} · ${c.cb} A · ${_dwEsc(c.cab)}${c.loads.length > 1 ? ` · ${c.loads.length} points, ${_dwmFmt(c.w)} W` : ""}</div>` : ""}</div>`);
  return parts.join("");
}
// Cable: the containment it runs in, its diameter.
function dwMepCableHTML(c){
  const E = _dwE, d = E.d, T = DW_CABLES[c.t] || DW_CABLES.cat6, ed = E.canEdit;
  const tr = (c.tr || []).map(id => (d.trays || []).find(t => t.id === id)).filter(Boolean);
  return `<div class="dw-sec"><div class="dw-sh">Containment</div>
    ${tr.length ? `<div class="dw-chips">${tr.map(t => `<span class="dw-chip" style="--c:${(DW_TRAY[t.t] || DW_TRAY.tray).c}"><i></i>${_dwEsc(t.tag || "")} ${_dwEsc(dwMepTraySize(t))}${ed ? ` <button type="button" aria-label="Take out" onclick="dwMepCabTray(${jsArg(c.id)},${jsArg(t.id)},0)">✕</button>` : ""}</span>`).join("")}</div>`
      : c.cd ? "" : `<div class="dw-note">Not in any tray, trunking or conduit yet.</div>`}
    ${typeof dwScCableHTML === "function" ? dwScCableHTML(c) : ""}
    <div class="dw-grid2">${_dwFld("Outside diameter (mm)", _dwInp("od", c.od, "number", T.od ? `placeholder="${T.od} (typical)"` : ""))}
    ${ed && (d.trays || []).length ? _dwFld("Put in", `<select onchange="if(this.value)dwMepCabTray(${jsArg(c.id)},this.value,1)"><option value="">—</option>${(d.trays || []).filter(t => !(c.tr || []).includes(t.id)).map(t => `<option value="${_dwEsc(t.id)}">${_dwEsc(t.tag || "")} · ${_dwEsc(dwMepTraySize(t))}</option>`).join("")}</select>`) : ""}</div>
    ${ed && (d.trays || []).length ? `<button type="button" class="btn btn-sm btn-secondary" style="margin-top:8px" onclick="dwMepAutoTrayRun({cables:[${jsArg(c.id)}]})">⊟ Find the runs along its route</button>` : ""}</div>`;
}
window.dwMepCabTray = function(cid, tid, add){
  const E = _dwE, c = E && E.d.cables.find(x => x.id === cid); if(!c || !E.canEdit) return;
  dwEdBegin();
  c.tr = (c.tr || []).filter(x => x !== tid); c.nt = (c.nt || []).filter(x => x !== tid);
  if(add){ c.tr.push(tid); if(typeof dwHdJoin === "function") try{ dwHdJoin(c, E.d, dwHdRead(E.d), true); }catch(e){ console.warn("into the run", e); } }      // v376: onto its line (138)
  else c.nt.push(tid);      // taken out by hand it stays out
  if(!c.tr.length) delete c.tr; if(!c.nt.length) delete c.nt;
  dwEdChanged(); dwEdPanel();
};
window.dwMepAutoTrayRun = function(only){
  const E = _dwE; if(!E || !E.canEdit) return;
  if(!(E.d.trays || []).length) return toast("Draw the containment first");
  if(typeof dwHdAuto === "function") return dwHdAuto(only);      // v376: onto the line of the run (138)
  dwEdBegin();
  const n = dwMepAutoTray(E.d, only);
  if(!n){ E.undo.pop(); return toast("No cable runs along a tray it is not already in"); }
  dwEdChanged(); dwEdPanel();
  saveToast(`${n} cable${n === 1 ? "" : "s"} put in containment ✓`);
};
// Area: raised floor figures, contained aisles.
function dwMepZoneHTML(z){
  const E = _dwE, d = E.d;
  if(z.t === "rf"){
    const F = dwMepFloor(z, d);
    return `<div class="dw-sec"><div class="dw-sh">Raised floor</div><div class="dw-grid2">
      ${_dwFld("Tile (mm)", _dwSel("ts", z.ts || 600, [[600, "600 × 600"], [500, "500 × 500"], [610, "610 × 610 (24 in)"]], true))}
      ${_dwFld("Floor height (mm)", _dwInp("fh", z.fh, "number", `placeholder="600"`))}</div>
      ${!F ? `<div class="dw-note">Tile counts need a scale — calibrate the drawing.</div>` : F.big ? `<div class="dw-note">Too large to count tile by tile.</div>`
        : `<div class="dw-kv"><div><span>Full tiles</span><b>${F.full}</b></div><div><span>Cut tiles</span><b>${F.cut}</b></div><div><span>Pedestals</span><b>${F.ped}</b></div><div><span>Perforated</span><b>${F.perf}</b></div></div>`}
      <div class="dw-note">The grid starts at the area's lower-left corner. Perforated tiles are the "Perforated floor tile" symbol (Data centre tab).</div></div>`;
  }
  if(z.t === "hot" || z.t === "cold"){
    const D = dwMepDc(d), inside = D.racks.filter(r => { if(!dwUpm(d)) return false; const e = _dwmRackEnds(r.it, d); return _dwmIn(e.front[0], e.front[1], z.pts) || _dwmIn(e.back[0], e.back[1], z.pts); });
    return `<div class="dw-sec"><div class="dw-sh">Aisle</div><div class="dw-tgs">${_dwChkF("cont", !!z.cont, "Contained (doors and roof)")}</div>
      ${inside.length ? `<div class="dw-note">${inside.length} rack${inside.length === 1 ? "" : "s"} on this aisle · ${_dwmFmt(inside.reduce((a, r) => a + (r.kw || 0), 0), 1)} kW</div>` : ""}</div>`;
  }
  return "";
}
// Properties of a containment run.
function dwMepTrayHTML(t){
  const E = _dwE, d = E.d, ed = E.canEdit, T = DW_TRAY[t.t] || DW_TRAY.tray;
  const F = dwMepTrayFill(t, d), Pt = dwMepTrayParts(t, d), L = dwMepTrayLen(t, d);
  const sizes = t.t === "conduit" ? dwMepDias(t.mat).map(v => [v, "Ø" + v + " mm"]) : null;
  const wOpts = t.t === "conduit" ? sizes : T.W.map(v => [v, v + " mm"]);
  const cur = Number(t.w) || T.dw;
  if(!wOpts.some(o => Number(o[0]) === cur)) wOpts.push([cur, cur + " mm"]);
  const hOpts = t.t === "conduit" ? null : T.H.map(v => [v, v + " mm"]);
  const curH = Number(t.h) || T.dh;
  if(hOpts && !hOpts.some(o => Number(o[0]) === curH)) hOpts.push([curH, curH + " mm"]);
  const bar = Math.min(100, F.pct);
  return `<div class="dw-ph"><span class="dw-cabsw" style="--c:${t.t === "conduit" && typeof dwRtCondCol === "function" ? dwRtCondCol(t) : T.c}"></span><div class="dw-pht"><input class="dw-tag" value="${_dwEsc(t.tag || "")}" ${ed ? `onchange="dwSetP('tag',this.value)"` : "disabled"} aria-label="Containment tag"><span>${_dwEsc(T.lb)} · ${_dwEsc(dwMepTraySize(t))}</span></div>
    <button type="button" class="dw-x sm" aria-label="Close" onclick="dwPanelClose()">✕</button></div>
  <div class="dw-pb"><div class="dw-sec"><div class="dw-grid2">
    ${_dwFld("Type", _dwSel("t", t.t, Object.keys(DW_TRAY).filter(k => k !== "trench").map(k => [k, DW_TRAY[k].lb]), true))}
    ${t.t === "conduit" && typeof dwRtCondHTML === "function" ? dwRtCondHTML(t) : ""}
    ${_dwFld(t.t === "conduit" ? "Diameter" : "Width", _dwSel("w", cur, wOpts, true))}
    ${hOpts ? _dwFld(t.t === "trunk" ? "Depth" : "Side height", _dwSel("h", curH, hOpts, true)) : ""}
    ${typeof dwTpFld === "function" ? dwTpFld(t) : ""}
    ${_dwFld(t.lv === "uf" ? "Height above the slab (m)" : "Height above floor (m)", _dwInp("z", t.z, "number", `placeholder="${t.t === "conduit" && !/^(uf|wl)$/.test(t.lv || "") && !(Number(t.z) < 0) ? (t.lv === "sl" ? "In the slab" : "At the ceiling") : dwTrayZ({lv:t.lv})}"`))}
    ${_dwFld("Drops and risers (m)", _dwInp("vert", t.vert, "number"))}
    ${t.t === "conduit" && typeof dwScSvcFld === "function" ? dwScSvcFld(t) : _dwFld("Service", _dwSel("svc", t.svc || "", DW_TRAY_SVC, true))}</div>
    <div class="dw-tgs">${t.t !== "conduit" ? _dwChkF("div", !!t.div, "Divider (power / ELV)") : ""}${t.t !== "conduit" && t.t !== "trunk" ? _dwChkF("lid", !!t.lid, "Cover") : ""}</div>
    ${_dwFld("Note", _dwInp("note", t.note, "text"), "w")}</div>${typeof dwTpHTML === "function" ? dwTpHTML(t) : ""}
  <div class="dw-sec"><div class="dw-sh">Fill</div>
    <div class="dw-fill"><i style="width:${bar}%;background:${F.over ? "var(--danger,#C62828)" : T.c}"></i><span>${_dwmFmt(F.pct, 0)}% of ${F.lim}%</span></div>
    <div class="dw-kv"><div><span>Cables</span><b>${F.n}</b></div><div><span>Cable area</span><b>${_dwmFmt(F.A)} mm²</b></div><div><span>Length</span><b>${L.ok ? dwFmtLen(L.total) + " m" : "—"}</b></div><div><span>Pieces</span><b>${Pt.ok ? Pt.pieces : "—"}</b></div></div>
    ${F.over ? `<div class="dw-warn">Over the ${F.lim}% fill limit: use the next size up or a second run.</div>` : ""}
    ${F.mix && !t.div ? `<div class="dw-warn">Power and ELV cables share this run: add a divider, or keep them in separate runs.</div>` : ""}
    ${!L.ok ? `<div class="dw-note">Lengths need a scale — calibrate the drawing.</div>` : `<div class="dw-note">About ${Pt.bends} bend${Pt.bends === 1 ? "" : "s"}, ${Pt.tees} tee${Pt.tees === 1 ? "" : "s"}${Pt.supports && !(t.t === "conduit" && t.mat === "hdpe") ? "," : " and"} ${Pt.couplers} coupler${Pt.couplers === 1 ? "" : "s"}${Pt.supports && !(t.t === "conduit" && t.mat === "hdpe") ? ` and ${Pt.supports} supports (every ${T.sup} m)` : ""}.</div>`}
    ${F.cabs.length ? `<div class="dw-chips">${F.cabs.map(c => `<span class="dw-chip" style="--c:${(DW_CABLES[c.t] || DW_CABLES.cat6).c}"><i></i>${_dwEsc(c.tag || "")}${ed ? ` <button type="button" aria-label="Take out" onclick="dwMepCabTray(${jsArg(c.id)},${jsArg(t.id)},0)">✕</button>` : ""}</span>`).join("")}</div>` : `<div class="dw-note">No cables in it yet.</div>`}</div>
  ${ed ? `<div class="dw-acts"><button type="button" class="btn btn-sm btn-secondary" onclick="dwMepAutoTrayRun({trays:[${jsArg(t.id)}]})">⊟ Put the cables along it in</button><button type="button" class="btn btn-sm btn-danger" onclick="dwDeleteSel()">Delete</button></div>` : ""}</div>`;
}
// Tool bar hint while drawing a run.
function dwMepTrayHint(T){
  const E = _dwE, u = dwUpm(E.d), K = DW_TRAY[E.trayType || "tray"] || DW_TRAY.tray;
  const btn = (lb, fn, cls) => `<button type="button"${cls ? ` class="${cls}"` : ""} onclick="${fn}">${lb}</button>`;
  const L = T && T.pts.length >= 4 ? dwPolyLen(T.pts) : 0;
  const sz = E.traySize || K.dw, opts = (E.trayType === "conduit" ? dwMepDias(E.condMat) : K.W);
  return `<select${E.trayType === "conduit" ? "" : ` class="sc-w"`} onchange="_dwE.trayType=this.value;_dwE.traySize=0;dwEdModeHint();dwEdRenderTmp()">${Object.keys(DW_TRAY).map(k => `<option value="${k}" ${k === (E.trayType || "tray") ? "selected" : ""}>${DW_TRAY[k].lb}</option>`).join("")}</select>
    ${E.trayType === "conduit" && typeof dwRtCondHint === "function" ? dwRtCondHint() : ""}
    <select onchange="_dwE.traySize=Number(this.value)" aria-label="Size">${opts.map(v => `<option value="${v}" ${v === sz ? "selected" : ""}>${E.trayType === "conduit" ? "Ø" : ""}${v}</option>`).join("")}</select>
    ${typeof dwTpHint === "function" ? dwTpHint() : ""}
    ${T && T.pts.length ? `<span>${T.pts.length / 2} pt${L && u ? " · " + dwFmtLen(L / u) + " m" : ""}</span>${typeof dwTmpLenHTML === "function" ? dwTmpLenHTML(T) : ""}` : `<span>Tap the plan along the route</span>`}
    ${typeof dwAngSel === "function" ? dwAngSel() : btn(E.ortho ? "⊞ Square" : "∕ Free", "_dwE.ortho=!_dwE.ortho;dwEdModeHint()")}
    ${T && T.pts.length ? btn("↶ Point", "dwUndoPoint()") : ""}
    ${T && T.pts.length >= 4 ? btn("Finish", "dwFinishTmp()", "pri") : ""}
    ${btn(T ? "Cancel" : "Done", T ? "dwEdCancelTmp()" : "dwSetMode('select')")}`;
}
function dwMepNewTray(pts){
  const E = _dwE, d = E.d;
  if(pts.length < 4) return toast("A run needs at least two points");
  const k = DW_TRAY[E.trayType] ? E.trayType : "tray", K = DW_TRAY[k];
  dwEdBegin();
  const t = {id:dwId("t"), t:k, w:E.traySize || K.dw, pts, tag:dwMepNextTrayTag(d, k)};
  if(k !== "conduit") t.h = K.dh;
  else if(typeof dwRtCondNew === "function") dwRtCondNew(t);   // v314: material and service
  if(k === "trench") dwTnNew(t, d);                              // v376
  (d.trays = d.trays || []).push(t);
  E.tmp = null; dwEdChanged();
  const L = dwMepTrayLen(t, d);
  dwEdHint(`${_dwEsc(t.tag)} added${L.ok ? ` — ${dwFmtLen(L.total)} m` : ""}. Tap to start the next run.`, 3500);
}
// The run under a tap, if any.
function dwMepTrayHit(w, tol){
  const E = _dwE, list = E.d.trays || [];
  for(let i = list.length - 1; i >= 0; i--){
    const t = list[i]; if((t.pts || []).length < 4 || !dwTrayOn(t, E.view)) continue;
    if(_dwmPolyD(w[0], w[1], t.pts) <= Math.max(_dwmHalf(t, E.d), tol)) return t.id;
  }
  return null;
}
function dwMepTrayColour(){ return (DW_TRAY[_dwE.trayType] || DW_TRAY.tray).c; }

// ── Load schedule of one board ──
window.dwMepDbOpen = function(pid){
  const E = _dwE; if(!E) return;
  const d = E.d, M = dwMepModel(d), B = M.by[pid]; if(!B) return toast("That board is no longer on the drawing");
  const ed = E.canEdit, old = document.querySelector("#dwSheet .dw-body"), keep = old ? old.scrollTop : 0;
  const cc = (B.it.p || {}).cc || {};
  const ph = c => ed && !c.kid ? `<select onchange="dwMepCcSet(${jsArg(pid)},${jsArg(c.key)},'ph',this.value)">${DW_MEP_PH.filter(o => B.three || o[0] !== "3").map(o => `<option value="${o[0]}" ${o[0] === ((cc[c.key] || {}).ph || "") ? "selected" : ""}>${o[0] ? o[1] : "Auto (" + c.ph + ")"}</option>`).join("")}</select>` : _dwEsc(c.ph === "3" ? "3-ph" : c.ph);
  const rows = B.ccts.map(c => {
    if(c.un){
      const it = c.loads[0], K = dwKind(it.k) || {};
      return `<tr class="un"><td>${ed ? `<input value="" placeholder="?" aria-label="Circuit" onchange="dwMepLoadCct(${jsArg(it.id)},this.value,${jsArg(pid)})">` : "—"}</td>
        <td>${_dwEsc((it.tag ? it.tag + " · " : "") + (K.lb || ""))}</td><td>${_dwEsc(c.ph)}</td><td class="n">${_dwmFmt(c.w)}</td><td class="n">${_dwmFmt(c.I, 1)}</td><td class="n">${c.cb}</td><td>${_dwEsc(c.cab)}</td><td class="n">1</td></tr>`;
    }
    const o = cc[c.key] || {};
    return `<tr${c.feeder ? ` class="fd"` : ""}><td><b>${_dwEsc(c.key)}</b></td>
      <td>${ed ? `<input value="${_dwEsc(o.d || "")}" placeholder="${_dwEsc(c.d)}" onchange="dwMepCcSet(${jsArg(pid)},${jsArg(c.key)},'d',this.value)">` : _dwEsc(c.d)}</td>
      <td>${ph(c)}</td><td class="n">${_dwmFmt(c.w)}</td><td class="n">${_dwmFmt(c.I, 1)}</td>
      <td class="n">${ed ? `<input type="number" inputmode="decimal" class="sm" value="${_dwEsc(o.cb || "")}" placeholder="${c.cbAuto}" onchange="dwMepCcSet(${jsArg(pid)},${jsArg(c.key)},'cb',this.value)">` : c.cb}</td>
      <td>${ed ? `<input value="${_dwEsc(o.cab || "")}" placeholder="${_dwEsc(c.cabAuto ? c.cab : dwMepCableFor(c.cb))}" onchange="dwMepCcSet(${jsArg(pid)},${jsArg(c.key)},'cab',this.value)">` : _dwEsc(c.cab)}</td>
      <td class="n">${c.n}</td></tr>`;
  }).join("");
  const sub = [B.K ? B.K.lb : "", B.three ? "3-phase 400 V" : "1-phase 230 V on " + (B.ph1 || "L1"), _dwmFedOf(B, M) ? "fed from " + _dwmFedOf(B, M) : ""].filter(Boolean).join(" · ");
  dwSheet(`${dwSheetHead("Load schedule — " + (B.tag || "board"), sub)}
  <div class="dw-body">
    <div class="dw-kv"><div><span>Connected</span><b>${_dwmFmt(B.con / 1000, 2)} kW</b></div><div><span>Demand (${B.df}%)</span><b>${_dwmFmt(B.dem / 1000, 2)} kW</b></div>
      <div><span>Current</span><b>${_dwmFmt(B.I, 1)} A</b></div><div><span>Incomer</span><b>${B.inc} A</b></div></div>
    ${B.three ? `<div class="dw-note">L1 ${_dwmFmt(B.L[0])} W · L2 ${_dwmFmt(B.L[1])} W · L3 ${_dwmFmt(B.L[2])} W · imbalance ${B.imb}% · ${B.waysUsed}${B.ways ? " of " + B.ways : ""} ways</div>` : `<div class="dw-note">${B.waysUsed}${B.ways ? " of " + B.ways : ""} ways</div>`}
    ${B.warn.length ? `<div class="dw-warn">${B.warn.map(_dwEsc).join("<br>")}</div>` : ""}
    ${B.ccts.length ? `<div class="dw-tblw"><table class="dw-tbl dw-ls"><thead><tr><th>Cct</th><th>Description</th><th>Phase</th><th>W</th><th>A</th><th>MCB A</th><th>Cable</th><th>Pts</th></tr></thead><tbody>${rows}</tbody></table></div>`
      : `<div class="dw-note">Nothing on this board yet. Select a socket, light or other load and choose this board under Power, or choose it in the Add panel before you place symbols.</div>`}
    <div class="dw-note">Breaker and cable sizes are indicative (230/400 V, ${_dwmFmt(B.pf, 2)} power factor, grouping and voltage drop not checked). Leave a field empty to keep the worked-out value.</div>
  </div>
  <div class="dw-ft"><button class="btn btn-secondary" onclick="dwSheetClose()">Close</button>
    ${ed && B.un ? `<button class="btn btn-secondary" onclick="dwMepAutoCct(${jsArg(pid)})"># Number ${B.un} load${B.un === 1 ? "" : "s"}</button>` : ""}
    <button class="btn btn-primary" onclick="dwMepSheetPdf('loads')">⬇ PDF</button></div>`, {wide:true});
  const nb = document.querySelector("#dwSheet .dw-body"); if(nb && keep) nb.scrollTop = keep;
};
window.dwMepCcSet = function(pid, key, f, v){
  const E = _dwE, it = E && E.d.items.find(x => x.id === pid); if(!it || !E.canEdit) return;
  dwEdBegin();
  it.p = it.p || {};
  const cc = it.p.cc = it.p.cc || {}, o = cc[key] = cc[key] || {};
  let val = String(v == null ? "" : v).trim();
  if(f === "cb"){ const n = parseFloat(val.replace(",", ".")); val = isFinite(n) && n > 0 ? n : ""; }
  if(val === "") delete o[f]; else o[f] = val;
  if(!Object.keys(o).length) delete cc[key];
  if(!Object.keys(cc).length) delete it.p.cc;
  dwEdChanged(); dwMepDbOpen(pid);
};
window.dwMepLoadCct = function(id, v, pid){
  const E = _dwE, it = E && E.d.items.find(x => x.id === id); if(!it || !E.canEdit) return;
  const key = String(v || "").trim().toUpperCase(); if(!key) return;
  dwEdBegin();
  it.p = it.p || {};
  if(it.p.db === pid) it.p.cct = key; else it.p.cct2 = key;
  dwEdChanged(); dwMepDbOpen(pid);
};
window.dwMepAutoCct = function(pid){
  const E = _dwE; if(!E || !E.canEdit) return;
  dwEdBegin();
  const n = dwMepAutoCircuits(E.d, pid);
  if(!n){ E.undo.pop(); return toast("Every load already has a circuit"); }
  dwEdChanged(); dwMepDbOpen(pid);
  saveToast(`${n} load${n === 1 ? "" : "s"} numbered ✓`);
};
// ── Menu ──
function dwMepMenuItems(d, ed){
  const M = dwMepModel(d), D = dwMepDc(d), tr = (d.trays || []).length;
  const out = [];
  if(M.list.length) out.push({v:"mep_loads", label:`⚡ Load schedules (${M.list.length} board${M.list.length === 1 ? "" : "s"})`}, {v:"mep_sld", label:"⚡ Single-line diagram"});
  if(dwMepRiserHas(d)) out.push({v:"mep_riser", label:"↕ Riser diagram"});
  if(tr) out.push({v:"mep_ctm", label:`⊟ Containment schedule (${tr})`});
  if(D.has) out.push({v:"mep_dcs", label:"▦ Data centre — power and cooling"});
  if(ed && tr && (d.cables || []).length) out.push({v:"mep_auto", label:"⊟ Put cables in the containment they follow"});
  return out;
}
function dwMepMenuDo(v){
  const E = _dwE; if(!E || !/^mep_/.test(v || "")) return false;
  const k = v.slice(4);
  if(k === "auto") dwMepAutoTrayRun(null);
  else if(k === "loads"){
    const M = dwMepModel(E.d);
    if(M.list.length === 1) dwMepDbOpen(M.list[0].id);
    else uiChoose("Load schedule", M.list.map(B => ({v:B.id, label:`${B.tag || "—"} · ${B.K.lb} · ${_dwmFmt(B.dem / 1000, 1)} kW`})).concat([{v:"_all", label:"All boards as a sheet"}]), {title:"Which board?"})
      .then(id => { if(id === "_all") dwMepSheetOpen("loads"); else if(id) dwMepDbOpen(id); });
  }
  else dwMepSheetOpen(k);
  return true;
}
// When a symbol goes, what pointed at it goes with it.
function dwMepOnItemDelete(d, id){
  (d.items || []).forEach(x => {
    const p = x.p; if(!p) return;
    if(p.db === id){ delete p.db; delete p.cct; }
    if(p.db2 === id){ delete p.db2; delete p.cct2; }
    if(p.fed === id){ delete p.fed; delete p.fcct; }
    if(p.fed2 === id) delete p.fed2;
  });
  if(_dwE && _dwE.mepFeed === id) _dwE.mepFeed = "";
}
// v347: a board or rack given another tag (called by dwTagsMoved): the rack above in the racks below it, and what was
// typed for its feeder (breaker, cable, words) on the board that feeds it, went by the old tag and were lost
function dwMepTagsMoved(d, pairs){
  const n = s => String(s == null ? "" : s).trim().toUpperCase().replace(/\s+/g, ""), to = {}, was = {};
  pairs.forEach(([a, b]) => { if(!a || !b || a === b) return; if(!(n(a) in to)) to[n(a)] = b; was[b] = a; });
  if(!Object.keys(to).length) return;
  (d.items || []).forEach(x => { const p = x.p; if(p && p.up && to[n(p.up)] != null) p.up = to[n(p.up)]; });
  (d.items || []).forEach(B => {
    const cc = B.p && B.p.cc; if(!cc) return;
    const mv = (d.items || []).filter(k => k.p && k.p.fed === B.id && !String(k.p.fcct || "").trim() && was[k.tag] != null && cc[was[k.tag]]).map(k => [was[k.tag], k.tag, cc[was[k.tag]]]);
    mv.forEach(m => { delete cc[m[0]]; }); mv.forEach(m => { cc[m[1]] = m[2]; });
  });
}
function dwMepOnTrayDelete(d, id){
  (d.cables || []).forEach(c => { if(c.tr){ c.tr = c.tr.filter(x => x !== id); if(!c.tr.length) delete c.tr; } });
}
