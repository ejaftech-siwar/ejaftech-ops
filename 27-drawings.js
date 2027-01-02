// Girêk — ELV Drawings (v292, building v293) · core
// ═══════════════════════════════════════════════════════════════════════════
//  ELV DRAWINGS
//  AutoCAD stays the tool for the building. This module is where the ELV
//  design lives ON the building: cameras, doors, detectors, speakers, data
//  points, racks and poles are placed on the architect's plan, counted, linked
//  to the real devices in Assets, followed through installation by the
//  technicians, and exported as drawings, schedules and CAD files.
//
//  Six modules:
//    27-drawings.js   this file — catalogue, storage, DXF/PDF/image import,
//                     the Drawings screen, field marks and links to Assets.
//    28-dwg-editor.js the full-screen editor.
//    29-dwg-export.js PDF, SVG, PNG/JPG, DXF and Excel output.
//    30-dwg-arch.js   v293: the building — walls, doors, windows, rooms,
//                     dimensions, grid, columns, stairs, fixtures.
//    31-dwg-build.js  v293: the Build tools in the editor.
//    32-dwg-threed.js v293: the 3D view.
//
//  Coordinates are the drawing's own: a DXF keeps its AutoCAD coordinates
//  and units, so what is exported back to DXF lands exactly on the original
//  drawing. The lines of a PDF come in at its scale (162, 164); a picture is
//  measured in its pixels until it is calibrated.
//
//  Storage (free Spark plan): a drawing is one Firestore document (devices,
//  cables, zones, revisions). Its background is compressed and split into
//  chunks in `drawingFiles`, fetched only when the drawing is opened and kept
//  on the device afterwards. Field progress (installed / commissioned, notes,
//  photos) lives in `drawingMarks`, one small document per device, so a
//  technician marking a camera never overwrites the designer's drawing.
//  Moving the files to Firebase Storage later (Blaze plan) only changes
//  dwFilePut / dwFileGet / dwFileDel.
// ═══════════════════════════════════════════════════════════════════════════

// ── Systems: one layer each ──────────────────────────────────────────────────
// `aci` is the AutoCAD colour index used for the layer when exporting DXF.
// v339: the colours of the eight main systems were chosen to stay apart for
// people with red-green (protan, deutan) and blue-yellow (tritan) colour
// blindness (simulated distance ≥ 10 ΔE between every pair, was 9) and to be
// readable as thin lines on white (contrast ≥ 3:1). Every symbol also carries
// its letters, so a sheet printed in black and white (export option) still
// reads. The DXF layer colours (aci) are unchanged.
// `asset` is the system name a new device gets in Assets.
const DW_SYS = {
  cctv:{lb:"CCTV",               c:"#0055AA", aci:5,  layer:"ELV-CCTV", asset:"CCTV",
        match:["cctv","camera","video","surveillance"]},
  acs: {lb:"Access Control",     c:"#2E8B57", aci:3,  layer:"ELV-ACS",  asset:"Access Control",
        match:["access","acs"]},
  ids: {lb:"Intrusion",          c:"#AA3377", aci:200, layer:"ELV-IDS",  asset:"Intrusion",
        match:["intrusion","intruder","burglar","hold-up","ids"]},
  fa:  {lb:"Fire Alarm",         c:"#D62728", aci:10, layer:"ELV-FA",   asset:"Fire Alarm",
        match:["fire"]},
  pa:  {lb:"Public Address",     c:"#B07A00", aci:6,  layer:"ELV-PA",   asset:"Public Address",
        match:["public address","voice alarm","pava","pa/va","pa system","sound"]},
  net: {lb:"Network / IT",       c:"#3399BB", aci:4,  layer:"ELV-NET",  asset:"Network",
        match:["network","networking","lan","cabling","structured","wifi","wi-fi"]},
  dc:  {lb:"Data Center",        c:"#1A1A1A", aci:8,  layer:"ELV-DC",   asset:"Data Center",
        match:["data center","data centre","datacenter","server room","rack"]},
  pole:{lb:"Poles",              c:"#7F7F7F", aci:34, layer:"ELV-POLE", asset:"CCTV",
        match:[]},
};
const DW_SYS_ORDER = ["cctv","acs","ids","fa","pa","net","dc","pole"];

// ── Symbols ──────────────────────────────────────────────────────────────────
// Each symbol is drawn in a unit circle (radius 1 = half the symbol size on
// paper), facing +x. Primitives:
//   ["c", x, y, r, fill]          circle
//   ["p", [x,y,…], closed, fill]  polyline / polygon
//   ["l", x1, y1, x2, y2]         line
//   ["a", x, y, r, a0, a1]        arc, degrees, counter-clockwise
//   ["t", "TXT", x, y, size, ink] text, always upright
// fill: 0 none · 1 paper (white) · 2 the system colour · 3 a light tint
// ink:  "s" system colour (default) · "w" white
const _dwR = (x0,y0,x1,y1,f)=>["p",[x0,y0,x1,y0,x1,y1,x0,y1],1,f||0];
const DW_KINDS = {
  // CCTV
  cam_bullet:{sys:"cctv", lb:"Bullet camera",        pre:"CAM", cam:"fixed", fov:90,
    g:[_dwR(-0.95,-0.36,0.35,0.36,1), ["p",[0.35,-0.24,0.95,-0.5,0.95,0.5,0.35,0.24],1,2]]},
  cam_dome:  {sys:"cctv", lb:"Dome camera",          pre:"CAM", cam:"fixed", fov:100,
    g:[["c",0,0,0.8,1], ["c",0,0,0.36,2], ["l",0.36,0,1,0]]},
  cam_ptz:   {sys:"cctv", lb:"PTZ camera",           pre:"PTZ", cam:"ptz",   fov:60,
    g:[["c",0,0,0.85,1], ["t","PTZ",0,0,0.46], ["p",[0.85,-0.2,1.15,0,0.85,0.2],1,2]]},
  cam_fish:  {sys:"cctv", lb:"Fisheye 360° camera",  pre:"CAM", cam:"fish",  fov:360,
    g:[["c",0,0,0.85,1], ["c",0,0,0.55,0], ["c",0,0,0.2,2]]},
  cam_anpr:  {sys:"cctv", lb:"ANPR / LPR camera",    pre:"LPR", cam:"fixed", fov:30,
    g:[_dwR(-0.95,-0.4,0.35,0.4,1), ["p",[0.35,-0.24,0.95,-0.5,0.95,0.5,0.35,0.24],1,2], ["t","LPR",-0.3,0,0.4]]},
  nvr:       {sys:"cctv", lb:"NVR / recorder",       pre:"NVR",
    g:[_dwR(-0.95,-0.55,0.95,0.55,1), ["t","NVR",0,0,0.52]]},
  mon:       {sys:"cctv", lb:"Monitor / video wall", pre:"MON",
    g:[_dwR(-0.95,-0.4,0.95,0.62,1), ["l",0,-0.4,0,-0.72], ["l",-0.42,-0.72,0.42,-0.72], ["t","MON",0,0.11,0.42]]},
  // Access control
  acs_door:  {sys:"acs",  lb:"Door set",             pre:"DR",  door:1, g:[]},
  acs_reader:{sys:"acs",  lb:"Card reader",          pre:"CR",
    g:[_dwR(-0.6,-0.6,0.6,0.6,1), ["t","CR",0,0,0.55]]},
  acs_bio:   {sys:"acs",  lb:"Biometric reader",     pre:"BR",
    g:[_dwR(-0.6,-0.6,0.6,0.6,1), ["t","BIO",0,0,0.42]]},
  acs_lock:  {sys:"acs",  lb:"Electric lock",        pre:"EL",
    g:[_dwR(-0.9,-0.38,0.9,0.38,2), ["t","EL",0,0,0.5,"w"]]},
  acs_rex:   {sys:"acs",  lb:"Exit button (REX)",    pre:"EX",
    g:[["c",0,0,0.65,1], ["t","EX",0,0,0.5]]},
  acs_dc:    {sys:"acs",  lb:"Door contact",         pre:"DC",
    g:[_dwR(-0.7,-0.32,-0.08,0.32,1), _dwR(0.08,-0.32,0.7,0.32,2)]},
  acs_bg:    {sys:"acs",  lb:"Emergency break glass",pre:"BG",
    g:[_dwR(-0.6,-0.6,0.6,0.6,1), ["t","BG",0,0,0.5]]},
  acs_ctrl:  {sys:"acs",  lb:"Door controller",      pre:"ACP",
    g:[_dwR(-0.95,-0.6,0.95,0.6,1), ["t","ACP",0,0,0.5]]},
  acs_turn:  {sys:"acs",  lb:"Turnstile / speed gate",pre:"TS",
    g:[["c",0,0,0.8,1], ["l",0,0,0.8,0], ["l",0,0,-0.4,0.69], ["l",0,0,-0.4,-0.69]]},
  acs_barrier:{sys:"acs", lb:"Vehicle barrier",      pre:"VB",
    g:[_dwR(-0.5,-0.4,0.3,0.4,1), ["p",[0.3,-0.08,1.9,-0.08,1.9,0.08,0.3,0.08],1,2]]},
  acs_icom:  {sys:"acs",  lb:"Intercom / door station",pre:"IC",
    g:[_dwR(-0.55,-0.7,0.55,0.7,1), ["t","IC",0,0,0.5]]},
  // Intrusion
  ids_pir:   {sys:"ids",  lb:"PIR motion detector",  pre:"PIR",
    g:[["c",0,0,0.7,1], ["t","PIR",0,0,0.4], ["p",[0.7,-0.2,1.02,0,0.7,0.2],1,2]]},
  ids_dual:  {sys:"ids",  lb:"Dual-tech detector",   pre:"DT",
    g:[["c",0,0,0.7,1], ["t","DT",0,0,0.5], ["p",[0.7,-0.2,1.02,0,0.7,0.2],1,2]]},
  ids_mag:   {sys:"ids",  lb:"Magnetic contact",     pre:"MC",
    g:[_dwR(-0.7,-0.3,-0.08,0.3,1), _dwR(0.08,-0.3,0.7,0.3,1)]},
  ids_glass: {sys:"ids",  lb:"Glass-break detector", pre:"GB",
    g:[["c",0,0,0.7,1], ["t","GB",0,0,0.5]]},
  ids_panel: {sys:"ids",  lb:"Intrusion panel",      pre:"IDP",
    g:[_dwR(-0.95,-0.6,0.95,0.6,1), ["t","IDS",0,0,0.5]]},
  ids_kp:    {sys:"ids",  lb:"Keypad",               pre:"KP",
    g:[_dwR(-0.6,-0.6,0.6,0.6,1), ["t","KP",0,0,0.55]]},
  ids_siren: {sys:"ids",  lb:"Siren / strobe",       pre:"SR",
    g:[["c",0,0,0.7,1], ["t","SR",0,0,0.5], ["a",0,0,0.92,-40,40], ["a",0,0,0.92,140,220]]},
  ids_beam:  {sys:"ids",  lb:"Beam detector",        pre:"BM",
    g:[_dwR(-0.6,-0.45,0.2,0.45,1), ["l",0.2,0,1.05,0], ["p",[0.8,-0.2,1.1,0,0.8,0.2],1,2], ["t","B",-0.2,0,0.5]]},
  ids_panic: {sys:"ids",  lb:"Panic button",         pre:"PB",
    g:[["c",0,0,0.65,2], ["t","PB",0,0,0.5,"w"]]},
  // Fire alarm
  fa_smoke:  {sys:"fa",   lb:"Smoke detector",       pre:"SD",
    g:[["c",0,0,0.7,1], ["t","S",0,0,0.62]]},
  fa_heat:   {sys:"fa",   lb:"Heat detector",        pre:"HD",
    g:[["c",0,0,0.7,1], ["t","H",0,0,0.62]]},
  fa_mcp:    {sys:"fa",   lb:"Manual call point",    pre:"MCP",
    g:[_dwR(-0.6,-0.6,0.6,0.6,1), ["c",0,0,0.3,2]]},
  fa_snd:    {sys:"fa",   lb:"Sounder / beacon",     pre:"SB",
    g:[["c",0,0,0.7,1], ["t","SB",0,0,0.5], ["a",0,0,0.92,-40,40], ["a",0,0,0.92,140,220]]},
  fa_panel:  {sys:"fa",   lb:"Fire alarm panel",     pre:"FACP",
    g:[_dwR(-0.95,-0.6,0.95,0.6,2), ["t","FACP",0,0,0.4,"w"]]},
  fa_mod:    {sys:"fa",   lb:"Input / output module",pre:"IO",
    g:[_dwR(-0.55,-0.55,0.55,0.55,1), ["t","IO",0,0,0.5]]},
  // Public address
  pa_ceil:   {sys:"pa",   lb:"Ceiling speaker",      pre:"SP",
    g:[["c",0,0,0.75,1], ["p",[-0.28,-0.22,0.02,-0.22,0.34,-0.5,0.34,0.5,0.02,0.22,-0.28,0.22],1,2]]},
  pa_horn:   {sys:"pa",   lb:"Horn speaker",         pre:"HS",
    g:[["p",[-0.7,-0.25,-0.1,-0.25,0.9,-0.75,0.9,0.75,-0.1,0.25,-0.7,0.25],1,1]]},
  pa_wall:   {sys:"pa",   lb:"Wall speaker",         pre:"WS",
    g:[_dwR(-0.4,-0.7,0.2,0.7,1), ["p",[0.2,-0.4,0.75,-0.7,0.75,0.7,0.2,0.4],1,2]]},
  pa_amp:    {sys:"pa",   lb:"Amplifier / PA rack",  pre:"AMP",
    g:[_dwR(-0.95,-0.6,0.95,0.6,1), ["t","AMP",0,0,0.48]]},
  pa_mic:    {sys:"pa",   lb:"Paging microphone",    pre:"MIC",
    g:[["c",0,0.25,0.4,1], ["l",0,-0.15,0,-0.7], ["l",-0.35,-0.7,0.35,-0.7]]},
  // Network / IT
  net_ap:    {sys:"net",  lb:"Wi-Fi access point",   pre:"AP",
    g:[["c",0,0,0.75,1], ["t","AP",0,0,0.5]]},
  net_dp:    {sys:"net",  lb:"Data point",           pre:"DP",
    g:[["p",[-0.75,-0.55,0.75,-0.55,0,0.75],1,1], ["t","D",0,-0.12,0.5]]},
  net_sw:    {sys:"net",  lb:"Network switch",       pre:"SW",
    g:[_dwR(-0.95,-0.45,0.95,0.45,1), ["t","SW",0,0,0.5]]},
  net_cab:   {sys:"net",  lb:"Network cabinet",      pre:"NC",
    g:[_dwR(-0.8,-0.8,0.8,0.8,1), ["t","NC",0,0,0.55]]},
  net_odf:   {sys:"net",  lb:"Fibre patch panel (ODF)",pre:"ODF",
    g:[_dwR(-0.95,-0.45,0.95,0.45,1), ["t","ODF",0,0,0.44]]},
  net_ups:   {sys:"net",  lb:"UPS",                  pre:"UPS",
    g:[_dwR(-0.95,-0.55,0.95,0.55,1), ["t","UPS",0,0,0.5]]},
  net_tel:   {sys:"net",  lb:"IP phone",             pre:"TEL",
    g:[_dwR(-0.6,-0.6,0.6,0.6,1), ["t","T",0,0,0.6]]},
  // Data center
  dc_rack:   {sys:"dc",   lb:"Rack",                 pre:"RK",  rack:1, g:[]},
  dc_crac:   {sys:"dc",   lb:"Cooling unit (CRAC / in-row)",pre:"AC",
    g:[_dwR(-0.95,-0.6,0.95,0.6,1), ["t","AC",0,0,0.55]]},
  dc_fm200:  {sys:"dc",   lb:"Gas suppression cylinder",pre:"FM",
    g:[["c",0,0,0.7,1], ["t","FM",0,0,0.5]]},
  // Poles
  pole:      {sys:"pole", lb:"Camera pole",          pre:"POLE", pole:1,
    g:[["c",0,0,0.95,0], _dwR(-0.42,-0.42,0.42,0.42,2)]},
};

// Cable types. Dashes are in paper millimetres.
const DW_CABLES = {
  cat6:  {lb:"Cat6 U/UTP",                c:"#1565C0", dash:null},
  cat6a: {lb:"Cat6A F/UTP",               c:"#0D47A1", dash:[3,1]},
  cat6o: {lb:"Cat6 outdoor (gel-filled)", c:"#283593", dash:[5,1.2]},
  fom:   {lb:"Fibre MM OM4",              c:"#00838F", dash:[1.5,1]},
  fsm:   {lb:"Fibre SM OS2",              c:"#F9A825", dash:[1.5,1]},
  coax:  {lb:"Coax RG59",                 c:"#6D4C41", dash:[4,1,1,1]},
  pwr15: {lb:"Power 3×1.5 mm²",           c:"#C62828", dash:[6,1.5]},
  pwr25: {lb:"Power 3×2.5 mm²",           c:"#B71C1C", dash:[6,1.5]},
  alm4:  {lb:"Alarm cable 4-core",        c:"#AD1457", dash:[2,1]},
  alm6:  {lb:"Alarm cable 6-core",        c:"#880E4F", dash:[2,1]},
  fire:  {lb:"Fire-resistant 2×1.5 mm²",  c:"#D84315", dash:[3,1,1,1]},
  spk:   {lb:"Speaker cable 2×1.5 mm²",   c:"#6A1B9A", dash:[3,1.5]},
};
// The cable a new route starts as, by the system of the device it starts from.
const DW_CABLE_BY_SYS = {cctv:"cat6", acs:"alm6", ids:"alm4", fa:"fire", pa:"spk", net:"cat6", dc:"cat6a", pole:"cat6o"};

// ── Camera coverage: IEC 62676-4 ─────────────────────────────────────────────
// 2025 edition: seven operational requirements by pixel density on the target.
// 2014 edition (still widely specified): the four DORI levels.
const DW_IEC2025 = [
  {k:"ov", lb:"Overview",     ppm:20,   c:"#2E7D32"},
  {k:"ol", lb:"Outline",      ppm:40,   c:"#7CB342"},
  {k:"di", lb:"Discern",      ppm:80,   c:"#C0CA33"},
  {k:"pe", lb:"Perceive",     ppm:125,  c:"#FDD835"},
  {k:"ch", lb:"Characterize", ppm:250,  c:"#FB8C00"},
  {k:"va", lb:"Validate",     ppm:500,  c:"#E53935"},
  {k:"sc", lb:"Scrutinize",   ppm:1500, c:"#8E24AA"}];
const DW_DORI = [
  {k:"d", lb:"Detection",      ppm:25,  c:"#2E7D32"},
  {k:"o", lb:"Observation",    ppm:63,  c:"#FDD835"},
  {k:"r", lb:"Recognition",    ppm:125, c:"#FB8C00"},
  {k:"i", lb:"Identification", ppm:250, c:"#E53935"}];
const DW_COV_STD = {
  iec2025:{lb:"IEC 62676-4:2025 — operational requirements", levels:DW_IEC2025, def:["di","pe","ch"]},
  dori:   {lb:"IEC 62676-4:2014 — DORI",                     levels:DW_DORI,    def:["d","o","r","i"]}};
// Horizontal pixels of the usual sensor formats.
const DW_RES = [["2 MP",1920],["4 MP",2560],["5 MP",2592],["6 MP",3072],["8 MP / 4K",3840],["12 MP",4000]];

// ── Paper, scales, units ─────────────────────────────────────────────────────
const DW_PAPER = {A4:[297,210], A3:[420,297], A2:[594,420], A1:[841,594], A0:[1189,841]};
const DW_SCALES = [0,20,25,50,75,100,125,150,200,250,300,400,500,750,1000,1250,1500,2000,2500,5000];
// v331: standard drawing scales. ISO 5455 prefers reductions of 1, 2 and 5
// times a power of ten (1:20, 1:50, 1:100, 1:200, 1:500 …); 1:25, 1:250,
// 1:75 and the like are common practice too. "Automatic" (scale = −1) prints
// at the smallest of these that still fits the plan on the sheet, so the
// sheet always carries a real, readable ratio instead of an odd fitted one.
const DW_ISO_SCALES = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10000, 20000];
const DW_STD_SCALES = [1, 2, 5, 10, 20, 25, 50, 75, 100, 125, 150, 200, 250, 300, 400, 500, 750, 1000, 1250, 1500, 2000, 2500, 5000, 10000, 20000];
function dwIsIsoScale(n){ return DW_ISO_SCALES.indexOf(Number(n)) >= 0; }
function dwStdScaleUp(n){
  const v = Number(n) || 0;
  for(const s of DW_STD_SCALES) if(s >= v * 0.9995) return s;
  return Math.ceil(v / 10000) * 10000;
}
// The choices of the Scale box (settings and export), in one place.
function dwScaleOptions(cur){
  const c = Number(cur) || 0, o = (v, lb) => `<option value="${v}" ${v === c ? "selected" : ""}>${lb}</option>`;
  const fixed = DW_STD_SCALES;
  // a scale saved by hand or by an import that is not in the list stays shown and selected
  const own = (c > 0 && fixed.indexOf(c) < 0) ? o(c, "1 : " + c.toLocaleString("en-GB") + " (this drawing)") : "";
  return o(-1, "Automatic \u2014 nearest standard scale") + o(0, "Fit to sheet (exact, odd ratio)") + own
    + `<optgroup label="ISO 5455 preferred">${fixed.filter(dwIsIsoScale).map(n => o(n, "1 : " + n.toLocaleString("en-GB"))).join("")}</optgroup>`
    + `<optgroup label="Other common scales">${fixed.filter(n => !dwIsIsoScale(n)).map(n => o(n, "1 : " + n.toLocaleString("en-GB"))).join("")}</optgroup>`;
}
const DW_UNITS = {
  mm:{lb:"Millimetres", upm:1000}, cm:{lb:"Centimetres", upm:100}, m:{lb:"Metres", upm:1},
  in:{lb:"Inches", upm:39.37007874}, ft:{lb:"Feet", upm:3.280839895}};
const DW_INSUNITS = {1:"in", 2:"ft", 4:"mm", 5:"cm", 6:"m"};

// ── Status ───────────────────────────────────────────────────────────────────
// Field progress of a device (drawingMarks). `w` is its share of "done".
const DW_MARK = {
  planned:     {lb:"Planned",      c:"#78909C", w:0},
  cabled:      {lb:"Cabled",       c:"#1E88E5", w:0.3},
  installed:   {lb:"Installed",    c:"#FB8C00", w:0.7},
  commissioned:{lb:"Commissioned", c:"#2E7D32", w:1}};
const DW_MARK_ORDER = ["planned","cabled","installed","commissioned"];
// Issue status of the drawing itself, printed in the title block.
const DW_STATUS = {
  draft:  {lb:"Draft",                    c:"#5B6C86"},
  review: {lb:"For approval",             c:"#E65100"},
  ifc:    {lb:"Issued for construction",  c:"#1565C0"},
  asbuilt:{lb:"As-built",                 c:"#2E7D32"}};

// Rack sizes (mm) and rack equipment.
const DW_RACK_U = [9,12,15,18,22,27,32,37,42,45,47,48];
const DW_RACK_SIZES = [[600,600],[600,800],[600,1000],[600,1200],[800,1000],[800,1200]];
const DW_EQ = {
  patch:{lb:"Copper patch panel", c:"#1565C0"}, odf:{lb:"Fibre patch panel (ODF)", c:"#00838F"},
  switch:{lb:"Switch", c:"#2E5FA3"}, router:{lb:"Router / firewall", c:"#283593"},
  server:{lb:"Server", c:"#37474F"}, nvr:{lb:"NVR / recorder", c:"#1565C0"},
  storage:{lb:"Storage", c:"#455A64"}, ups:{lb:"UPS", c:"#EF6C00"}, pdu:{lb:"PDU", c:"#C62828"},
  cm:{lb:"Cable manager", c:"#9E9E9E"}, shelf:{lb:"Shelf", c:"#8D6E63"},
  blank:{lb:"Blanking panel", c:"#BDBDBD"}, other:{lb:"Other", c:"#6A1B9A"}};

// ── Small helpers ────────────────────────────────────────────────────────────
function dwCanEdit(){ return typeof isAdmin === "function" && (isAdmin() || hasCap("canDrawEdit")); }
function dwCanView(){
  if(typeof getUserRole === "function" && getUserRole() === "client") return false;
  return dwCanEdit() || (typeof hasCap === "function" && hasCap("canDrawings"));
}
function dwMe(){ const p = state.profile || {}; return String(p.employeeName || p.name || p.email || "").trim(); }
function dwId(p){ return (p || "") + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
function dwNow(){ return new Date().toISOString(); }
function dwToday(){ try{ return today(); }catch(e){ return new Date().toISOString().slice(0, 10); } }
// v342: the day of a stored (UTC) time as people here read it: work saved after
// midnight showed the day before.
function dwDayOf(iso){ const t = new Date(iso); return isNaN(t) ? String(iso || "").slice(0, 10) : `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, "0")}-${String(t.getDate()).padStart(2, "0")}`; }
function dwClone(o){ return JSON.parse(JSON.stringify(o === undefined ? null : o)); }
function dwRound(v, d){ const k = Math.pow(10, d == null ? 3 : d); return Math.round(v * k) / k; }
function dwKind(k){ return DW_KINDS[k] || null; }
// v323: a cable is shown only while its system is shown (on screen and on the
// sheet), so "CCTV only" no longer leaves the fire and access cables behind.
function dwCabOn(c, d, V){
  if(!V || !V.sys) return true;
  const s = typeof dwCbSysOf === "function" ? dwCbSysOf(c, d) : null;
  return !s || V.sys[s] !== false;
}
// Systems that have something on this drawing, in the usual order.
function dwSysUsed(d){
  const u = new Set();
  (d.items || []).forEach(it => { const K = dwKind(it.k); if(K && !K.rack && !K.pole) u.add(K.sys); else if(K) u.add(dwSysOf(it)); });
  (d.cables || []).forEach(c => { const s = typeof dwCbSysOf === "function" ? dwCbSysOf(c, d) : null; if(s) u.add(s); });
  return DW_SYS_ORDER.filter(s => u.has(s) && DW_SYS[s]);
}
function dwSysOf(it){ const K = dwKind(it && it.k); return (K && K.sys) || "cctv"; }
function dwFmtLen(m){ return (Math.round(m * 10) / 10).toLocaleString("en-GB", {minimumFractionDigits:1, maximumFractionDigits:1}); }
// The system a device in Assets belongs to, by the same keywords as the
// integrated ELV report.
function dwSysOfAsset(name){
  const s = String(name || "").toLowerCase();
  if(!s) return "";
  if(/fire/.test(s)) return "fa";
  for(const k of DW_SYS_ORDER){ if(k !== "fa" && DW_SYS[k].match.some(m => s.includes(m))) return k; }
  return "";
}
// The system name a new device gets: whatever the project already calls it.
function dwAssetSystemName(sys, project){
  const want = sys === "pole" ? "cctv" : sys;
  const used = (state.devices || []).filter(d => !project || String(d.project || "") === String(project));
  const hit = used.find(d => dwSysOfAsset(d.system) === want);
  return hit ? String(hit.system) : (DW_SYS[sys] || DW_SYS.cctv).asset;
}
function dwHexMix(hex, t){
  // t = 0 → the colour, 1 → white
  const h = String(hex || "#000").replace("#", "");
  const n = parseInt(h.length === 3 ? h.split("").map(c => c + c).join("") : h, 16) || 0;
  const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  const m = v => Math.round(v + (255 - v) * t);
  return "#" + [m(r), m(g), m(b)].map(v => v.toString(16).padStart(2, "0")).join("");
}

// ── Scale: how big a millimetre of paper is in the drawing ───────────────────
// World units per metre (upm) come from the DXF units or a calibration. The
// symbol size and the lettering are paper millimetres, so a drawing prints
// with the same proportions it has on screen.
function dwUpm(d){ const u = Number(d && d.upm); return u > 0 ? u : 0; }
function dwPaperOf(d){ const p = DW_PAPER[(d && d.paper) || "A1"] || DW_PAPER.A1; return {w:p[0], h:p[1]}; }
// The drawing area of a sheet (paper minus frame and the title strip).
function dwSheetArea(paper){
  const P = DW_PAPER[paper] ? {w:DW_PAPER[paper][0], h:DW_PAPER[paper][1]} : dwPaperOf({paper});
  const strip = dwStripW(P.w);
  return {w:P.w - 34 - strip, h:P.h - 24, strip};
}
function dwStripW(pw){ return pw >= 800 ? 180 : pw >= 580 ? 150 : pw >= 410 ? 118 : 92; }
// The extent the drawing is laid out on: the background, or a 60 × 40 m frame.
// v327: a long item (a drive-thru lane, a solar array, a hall's frame) is
// drawn around its point, so the sheet takes in its whole length, not only
// its middle. Small devices keep the old rule (their point only).
function dwItemReach(it, u, add){
  if(!it || typeof dwMdSize !== "function" || !(typeof DW_MODEL !== "undefined" && DW_MODEL[it.k])) return;
  let S = null; try{ S = dwMdSize(it); }catch(e){ return; }
  const W = Number(S && S.W) || 0, D = Number(S && S.D) || 0, r = Math.hypot(W, D) / 2000 * (u || 1);
  if(!(r > 2 * (u || 1)) || !isFinite(r)) return;
  const x = Number(it.x), y = Number(it.y);
  add(x - r, y - r); add(x + r, y + r);
}
function dwRefExt(d){
  const b = d && d.bg, e = b && b.ext;
  if(e && isFinite(e.minX) && e.maxX > e.minX && e.maxY > e.minY) return e;
  // v293: a building drawn on a blank sheet sets the sheet around itself
  if(d && !(d.frame && d.frame.maxX > d.frame.minX) && typeof dwHasArch === "function" && dwHasArch(d)){ const c = dwContentExt(d); if(c) return c; }
  const f0 = d && d.frame, u = dwUpm(d) || 1;
  // v309: a "racks and boxes only" drawing starts on a 12 × 8 m sheet
  const rk = !!(d && (d.rk || d.po)), f = (f0 && f0.maxX > f0.minX && f0.maxY > f0.minY) ? {...f0} : {minX:0, minY:0, maxX:(rk ? 12 : 60) * u, maxY:(rk ? 8 : 40) * u};
  // a blank sheet grows to hold what was drawn on it, in whole 10 m steps so
  // symbol sizes do not creep with every device placed
  if(d){
    const add = (x, y) => { if(!isFinite(x) || !isFinite(y)) return; f.minX = Math.min(f.minX, x); f.maxX = Math.max(f.maxX, x); f.minY = Math.min(f.minY, y); f.maxY = Math.max(f.maxY, y); };
    (d.items || []).forEach(it => { add(Number(it.x), Number(it.y)); dwItemReach(it, u, add); });
    (d.cables || []).concat(d.zones || [], d.trays || []).forEach(c => { const p = c.pts || []; for(let i = 0; i < p.length; i += 2) add(p[i], p[i + 1]); });
    if(typeof dwArchPts === "function") dwArchPts(d, add);
    const st = (rk ? 2 : 10) * u, sn = v => Math.floor(v / st) * st, sx = v => Math.ceil(v / st) * st;
    f.minX = sn(f.minX - 2 * u); f.minY = sn(f.minY - 2 * u); f.maxX = sx(f.maxX + 2 * u); f.maxY = sx(f.maxY + 2 * u);
  }
  return f;
}
// World units per paper millimetre at the sheet's plot scale.
// v342: while one picture is drawn the scale is worked out once (dwHoldScale).
// Every symbol asked for it, and on a sheet without a plan each answer goes
// through all the items: 1500 devices took over half a second a frame.
let _dwHeld = null;
function dwHoldScale(ds, fn){
  const was = _dwHeld;
  _dwHeld = null;
  try{ _dwHeld = {ds, v:dwWpm(ds[0])}; return fn(); }finally{ _dwHeld = was; }
}
function dwWpm(d){
  if(_dwHeld && _dwHeld.ds.indexOf(d && d.szo || d) >= 0) return _dwHeld.v;
  const N = Number(d && d.scale) || 0, u = dwUpm(d);
  if(N > 0 && u > 0) return u * N / 1000;
  const e = dwRefExt(d), A = dwSheetArea((d && d.paper) || "A1");
  const w = (e.maxX - e.minX) / Math.max(10, A.w), h = (e.maxY - e.minY) / Math.max(10, A.h);
  const fit = Math.max(w, h) * 1.04 || 1;
  // v331: automatic — the next standard scale up from the fitted one
  if(N < 0 && u > 0) return u * dwStdScaleUp(fit * 1000 / u) / 1000;
  return fit;
}
// v331: the ratio the sheet prints at (1 : N), or 0 when there is no scale.
function dwPlotN(d){ const u = dwUpm(d); return u > 0 ? dwWpm(d) * 1000 / u : 0; }
function dwPlotLabel(d){
  const N = dwPlotN(d), sc = Number(d && d.scale) || 0;
  if(!N) return "";
  if(sc === 0) return "\u2248 1:" + (N >= 100 ? Math.round(N / 5) * 5 : Math.round(N)).toLocaleString("en-GB") + " (fitted)";
  return "1:" + Math.round(N).toLocaleString("en-GB");
}
// v350: a sheet with many drawings side by side: symbols and lettering suit one of them, not the paper that holds them all (k: its share of the sheet).
function dwSymFor(d, k){ if(!(k > 0 && k < 0.6) || (d.items || []).length || (Number(d.sym) || 6) < 2) return false; d.symS = [Number(d.sym) || 6, Number(d.txt) || 2.2]; d.sym = Math.max(0.05, dwRound((Number(d.sym) || 6) * k, 3)); d.txt = Math.max(0.02, dwRound((Number(d.txt) || 2.2) * k, 3)); return true; }
function dwSymBack(d){ if(d && d.symS){ d.sym = d.symS[0]; d.txt = d.symS[1]; delete d.symS; } return d; }      // another plan came under the drawing: the sizes as they were
function dwSymR(d){ return (Number(d && d.sym) || 6) / 2 * dwWpm(d); }
function dwTxtH(d){ return (Number(d && d.txt) || 2.2) * dwWpm(d); }
// v353: a device can have its own size on the plan, and its number too: it.zs and it.zt, else those of its kind on this drawing
// (d.szk = {kind: {s, t}}). Both are shares of the drawing's symbol and lettering size; zs "r" is the product at its true size (87).
// Without them nothing changes. {s, t, r} or null.
const DW_SZ_LIM = {s:[0.1, 6], t:[0.3, 5]};
function dwSzOf(it, d){
  if(!it || !it.id) return null; const k = d && d.szk && d.szk[it.k], s = it.zs != null ? it.zs : k ? k.s : null, t = it.zt != null ? it.zt : k ? k.t : null;
  if(s == null && t == null) return null;
  const n = (v, L) => { v = Number(v); return v > 0 ? Math.max(L[0], Math.min(L[1], v)) : 1; }, r = s === "r" && typeof dwSzReal === "function" ? dwSzReal(it, d) : 0;
  return {s:r || n(s, DW_SZ_LIM.s), t:n(t, DW_SZ_LIM.t), r:r > 0};
}
// The drawing as this device sees it: the same one, with its own symbol and lettering size. d.mr is the smallest radius the screen draws (28).
function dwSzD(it, d){
  const q = dwSzOf(it, d); if(!q || (q.s === 1 && q.t === 1 && !q.r)) return d;
  let s = q.s, low = false; if(d.mr > 0 && s < 1){ const m = Math.min(1, d.mr / dwSymR(d)); if(m > s){ s = m; low = true; } }
  const o = Object.create(d); o.szo = d.szo || d; o.sym = (Number(d.sym) || 6) * s; o.txt = (Number(d.txt) || 2.2) * q.t; o.szr = q.r && !low; return o;
}
function dwItR(it, d){ return dwSymR(dwSzD(it, d)); }
// How far a number stands from its device: beside a small symbol, by the size of its letters, or it finds no free place round it
function _dwLblR(d){ const R = dwSymR(d); return d && d.szo ? Math.max(R, dwTxtH(d) * 0.9) : R; }
// Render origin: large CAD coordinates (site grids run to millions) lose
// precision on screen, so everything is drawn relative to this point.
function dwOrigin(d){ const o = d && d.org; return Array.isArray(o) && o.length === 2 ? o : [0, 0]; }

// ── Coverage ─────────────────────────────────────────────────────────────────
// Distance at which a camera still delivers `ppm` pixels per metre:
//   width covered at distance d  W = 2·d·tan(HFOV/2);  ppm = Hpx / W
//   ⇒ d = Hpx / (2·ppm·tan(HFOV/2))   (slant distance)
// A fisheye spreads its image circle over 360°: ppm ≈ Dpx / (π·d).
// The plan distance takes away the height difference to the target.
function dwCamParams(it){
  const K = dwKind(it.k) || {}, p = it.p || {};
  return {
    type:K.cam || "fixed",
    hfov:Math.max(1, Math.min(360, Number(p.fov) || K.fov || 90)),
    hpx:Math.max(320, Number(p.hpx) || 2560),
    circ:Math.max(320, Number(p.circ) || 2048),
    h:Number(p.h) > 0 ? Number(p.h) : 3,
    rng:Number(p.rng) > 0 ? Number(p.rng) : 0};
}
// Width of the scene at 1 m for a horizontal field of view. v347: a panoramic camera of 180° or more has no flat
// picture plane (tan 90° is infinite: its reach came out as 0.1 m): its pixels are spread over the arc, as a fisheye's are.
function dwFovW(f){ return f >= 179 ? f * Math.PI / 180 : 2 * Math.tan(f * Math.PI / 360); }
function dwCovDist(it, ppm, d){
  const C = dwCamParams(it);
  let slant;
  if(C.type === "fish") slant = C.circ / (Math.PI * ppm);
  else slant = C.hpx / (ppm * dwFovW(C.hfov));
  const th = Number(d && d.covTh) >= 0 ? Number(d.covTh) : 1.6;
  // v328: a camera on the roof (or on a pole on the roof) is that much higher
  const rz = d && typeof dwOnRoofZ === "function" ? dwOnRoofZ(it, d) : 0;
  const dh = Math.max(0, C.h + rz - th);
  let plan = slant > dh ? Math.sqrt(slant * slant - dh * dh) : 0;
  if(C.rng > 0) plan = Math.min(plan, C.rng);
  return {slant, plan};
}
function dwCovLevels(d){
  const std = DW_COV_STD[(d && d.covStd) || "iec2025"] || DW_COV_STD.iec2025;
  const on = Array.isArray(d && d.covShow) && d.covShow.length ? d.covShow : std.def;
  return {std, levels:std.levels.filter(l => on.includes(l.k))};
}
// Bands from the farthest level to the nearest, as world-space polygons.
function dwCoverage(it, d){
  const K = dwKind(it.k);
  if(!K || !K.cam) return [];
  const u = dwUpm(d) || 0;
  if(!u) return [];
  const C = dwCamParams(it), L = dwCovLevels(d).levels.slice().sort((a, b) => a.ppm - b.ppm);
  const c = dwItemCenter(it, d), full = C.type !== "fixed" || C.hfov >= 359;
  const a0 = (Number(it.a) || 0) - C.hfov / 2, sweep = full ? 360 : C.hfov;
  const out = [];
  for(let i = 0; i < L.length; i++){
    const outer = dwCovDist(it, L[i].ppm, d).plan * u;
    const inner = i + 1 < L.length ? dwCovDist(it, L[i + 1].ppm, d).plan * u : 0;
    if(outer <= 0 || outer <= inner) continue;
    out.push({lvl:L[i], outer, inner, poly:null});
  }
  // v293: walls stop the view (doors, windows and glass do not)
  // v328: from the roof it looks over the walls below it
  const high = typeof dwOnRoofZ === "function" && dwOnRoofZ(it, d) > 0;
  const sight = out.length && !high && (d.walls || []).length && typeof dwSightBands === "function" ? dwSightBands(d, c, a0, sweep, full, out.map(b => [b.outer, b.inner])) : null;
  out.forEach((b, i) => { b.poly = sight ? sight[i] : dwBand(c[0], c[1], b.inner, b.outer, a0, sweep, full); });
  return out;
}
function dwArcPts(cx, cy, r, a0, sweep, n){
  const pts = [];
  const k = n || Math.max(8, Math.ceil(Math.abs(sweep) / 6));
  for(let i = 0; i <= k; i++){ const a = (a0 + sweep * i / k) * Math.PI / 180; pts.push(cx + r * Math.cos(a), cy + r * Math.sin(a)); }
  return pts;
}
function dwBand(cx, cy, r0, r1, a0, sweep, full){
  if(full){
    const o = dwArcPts(cx, cy, r1, 0, 360, 72); o.length -= 2;
    if(r0 <= 0) return [o];
    const i = dwArcPts(cx, cy, r0, 360, -360, 72); i.length -= 2;
    return [o, i];
  }
  const o = dwArcPts(cx, cy, r1, a0, sweep);
  if(r0 <= 0) return [[cx, cy].concat(o)];
  const i = dwArcPts(cx, cy, r0, a0 + sweep, -sweep);
  return [o.concat(i)];
}

// Where an item really is: a camera on a pole sits at the pole.
function dwItemCenter(it, d){
  if(it && it.p && it.p.pole && d){
    const P = (d.items || []).find(x => x.id === it.p.pole);
    if(P) return [P.x, P.y];
  }
  return [Number(it.x) || 0, Number(it.y) || 0];
}

// ── Tags ─────────────────────────────────────────────────────────────────────
// CAM-GF-001: the symbol's prefix, the level code of the sheet, a number.
function dwTagPrefix(k, d){
  const K = dwKind(k) || {pre:"DEV"};
  const lv = String((d && d.lvl) || "").trim().toUpperCase().replace(/[^A-Z0-9]+/g, "");
  return lv ? `${K.pre}-${lv}-` : `${K.pre}-`;
}
function dwNextTag(k, d){
  const pre = dwTagPrefix(k, d);
  let n = 0;
  (d.items || []).forEach(it => {
    const t = String(it.tag || "");
    if(t.indexOf(pre) === 0){ const v = parseInt(t.slice(pre.length), 10); if(v > n) n = v; }
  });
  return pre + String(n + 1).padStart(3, "0");
}

// ── Cables ───────────────────────────────────────────────────────────────────
function dwPolyLen(pts){ let s = 0; for(let i = 2; i < pts.length; i += 2) s += Math.hypot(pts[i] - pts[i - 2], pts[i + 1] - pts[i - 1]); return s; }
// Length to order: plan route + vertical runs, plus the slack allowance.
function dwCableLen(c, d){
  const u = dwUpm(d);
  const lm = Number(c.lm) > 0 ? Number(c.lm) : 0;                     // v314: a length typed in wins over the drawn route
  const plan = lm || (u ? dwPolyLen(c.pts || []) / u : 0);
  const vert = Math.max(0, Number(c.vert) || 0);
  const slack = Number(c.slack) >= 0 && c.slack !== "" && c.slack != null ? Number(c.slack) : (Number(d && d.slack) >= 0 ? Number(d.slack) : 10);
  return {plan, vert, slack, total:(plan + vert) * (1 + slack / 100), ok:!!u || lm > 0, byHand:lm > 0};
}

// ── Field status ─────────────────────────────────────────────────────────────
function dwMarkOf(did, iid){ return (state.drawingMarks || []).find(m => m.did === did && m.iid === iid) || null; }
function dwStatusOf(did, iid){ const m = dwMarkOf(did, iid); return (m && DW_MARK[m.st]) ? m.st : "planned"; }
// Things that count towards progress: devices, door sets, racks and poles.
function dwCountable(it){ const K = dwKind(it.k); return !!K; }
function dwProgress(d){
  const its = (d.items || []).filter(dwCountable);
  const by = {planned:0, cabled:0, installed:0, commissioned:0};
  let w = 0;
  its.forEach(it => { const s = dwStatusOf(d.id, it.id); by[s]++; w += DW_MARK[s].w; });
  return {n:its.length, by, pct:its.length ? Math.round(w * 100 / its.length) : 0};
}

// ── Door sets ────────────────────────────────────────────────────────────────
// One placement, the whole door: reader(s), lock, exit button, door contact
// and, where asked, a break glass. Local layout: the opening runs along y,
// outside is +x.
const DW_DOOR_DEF = {rOut:true, rIn:false, bio:false, lock:true, rex:true, dc:true, bg:false, fa:true, lockType:"Maglock"};
function dwDoorOpts(it){ return Object.assign({}, DW_DOOR_DEF, (it && it.p) || {}); }
function dwDoorParts(it){
  const o = dwDoorOpts(it), parts = [];
  const rdr = o.bio ? "acs_bio" : "acs_reader";
  // Outside (+x): the entry reader. Inside (−x, clear of the leaf's swing):
  // the exit reader or button, and the break glass below the hinge.
  if(o.rOut) parts.push({k:rdr, x:0.78, y:1.32, s:0.42});
  if(o.rIn)  parts.push({k:rdr, x:-0.78, y:1.32, s:0.42});
  if(o.rex)  parts.push({k:"acs_rex", x:o.rIn ? -1.62 : -0.78, y:1.32, s:0.42});
  if(o.bg)   parts.push({k:"acs_bg", x:-0.78, y:-1.4, s:0.42});
  if(o.lock) parts.push({k:"acs_lock", x:0, y:0.6, s:0.3, a:90});
  if(o.dc)   parts.push({k:"acs_dc", x:0, y:-0.6, s:0.3, a:90});
  return parts;
}
// For the BOQ: what one door set is made of.
// v353: the same parts when the set is drawn larger (s > 1) on a drawn door: each grows where it stands, the set does not spread along the wall. In units of the larger symbol
function dwDoorPartsAt(it, s){
  const L = dwDoorParts(it); if(!(s > 1) || !(it.p && it.p.host)) return L;
  return L.map(q => { const h = q.s / 2, g = v => v ? Math.sign(v) * (Math.abs(v) - h + h * s) / s : 0; return Object.assign({}, q, {x:Math.abs(q.x) > 1.2 ? Math.sign(q.x) * (0.78 - h + h * s + q.s * s + 0.42) / s : g(q.x), y:g(q.y)}); });
}
function dwDoorBom(it){
  const o = dwDoorOpts(it), b = {};
  const add = (k, n) => { b[k] = (b[k] || 0) + n; };
  const rdr = o.bio ? "acs_bio" : "acs_reader";
  if(o.rOut) add(rdr, 1);
  if(o.rIn) add(rdr, 1);
  if(o.lock) add("acs_lock", 1);
  if(o.rex) add("acs_rex", 1);
  if(o.dc) add("acs_dc", 1);
  if(o.bg) add("acs_bg", 1);
  return b;
}

// ── World-space primitives ───────────────────────────────────────────────────
// Everything a backend draws comes from here, so the editor, the PDF, the
// picture and the DXF show the same symbol.
//   {t:"p", pts, z, st, fi, op, lw, dash}     polyline / polygon
//   {t:"m", sub:[pts,…], fi, op, st, lw}       polygon with holes (even-odd)
//   {t:"c", x, y, r, st, fi, lw}               circle
//   {t:"x", s, x, y, h, r, al, va, co, b}      text
// lw and dash are paper millimetres; everything else is world units.
function _dwFillOf(code, col){ return code === 1 ? "#FFFFFF" : code === 2 ? col : code === 3 ? dwHexMix(col, 0.8) : null; }
function dwSymPrims(k, x, y, R, a, col, out, opt){
  const K = dwKind(k);
  if(!K) return out;
  const o = opt || {}, ca = Math.cos((a || 0) * Math.PI / 180), sa = Math.sin((a || 0) * Math.PI / 180);
  const X = (px, py) => x + R * (px * ca - py * sa), Y = (px, py) => y + R * (px * sa + py * ca);
  const lw = o.lw || 0.25;
  (K.g || []).forEach(g => {
    if(g[0] === "c") out.push({t:"c", x:X(g[1], g[2]), y:Y(g[1], g[2]), r:g[3] * R, st:col, fi:_dwFillOf(g[4], col), lw});
    else if(g[0] === "p"){
      const pts = []; for(let i = 0; i < g[1].length; i += 2) pts.push(X(g[1][i], g[1][i + 1]), Y(g[1][i], g[1][i + 1]));
      out.push({t:"p", pts, z:!!g[2], st:col, fi:g[2] ? _dwFillOf(g[3], col) : null, lw});
    }
    else if(g[0] === "l") out.push({t:"p", pts:[X(g[1], g[2]), Y(g[1], g[2]), X(g[3], g[4]), Y(g[3], g[4])], z:false, st:col, lw});
    else if(g[0] === "a"){
      const loc = dwArcPts(g[1], g[2], g[3], g[4], g[5] - g[4]), pts = [];
      for(let i = 0; i < loc.length; i += 2) pts.push(X(loc[i], loc[i + 1]), Y(loc[i], loc[i + 1]));
      out.push({t:"p", pts, z:false, st:col, lw});
    }
    else if(g[0] === "t") out.push({t:"x", s:g[1], x:X(g[2], g[3]), y:Y(g[2], g[3]), h:g[4] * R, r:0, al:"c", va:"m",
                                    co:g[5] === "w" ? "#FFFFFF" : col, b:true});
  });
  return out;
}
// v297: the footprint an item is drawn at (a rack, or sized equipment on a
// scaled plan), in drawing units, or null when it is drawn as a symbol.
function dwFoot(it, d){
  const K = it && dwKind(it.k); if(!K) return null;
  if(K.rack){
    const p = it.p || {}, u = dwUpm(d) || dwSymR(d) / 0.3;
    return {x:Number(it.x) || 0, y:Number(it.y) || 0, a:Number(it.a) || 0, hd:(Number(p.d) || 1000) / 2000 * u, hw:(Number(p.w) || 600) / 2000 * u};
  }
  return typeof dwMdFoot === "function" ? dwMdFoot(it, d) : null;
}
// Label beside a symbol: below-right unless the item says otherwise.
const DW_LABEL_POS = {br:[1.15,-1.15,"l","t"], bl:[-1.15,-1.15,"r","t"], tr:[1.15,1.15,"l","b"], tl:[-1.15,1.15,"r","b"],
                      r:[1.3,0,"l","m"], l:[-1.3,0,"r","m"], t:[0,1.35,"c","b"], b:[0,-1.35,"c","t"], c:[0,0,"c","m"]};      // c (v348): in the middle, for what has a size on the plan
function dwItemPrims(it, d, opt){
  const o = opt || {}, out = [];
  const K = dwKind(it.k);
  if(!K) return out;
  d = dwSzD(it, d);                                                // v353
  const R = dwSymR(d), sys = K.sys, col = o.color || DW_SYS[sys].c;
  let [x, y] = [Number(it.x) || 0, Number(it.y) || 0];
  const a = Number(it.a) || 0;
  // A camera on a pole is drawn just off the pole, on the side it looks at.
  if(it.p && it.p.pole){
    const c = dwItemCenter(it, d);
    x = c[0] + 1.35 * R * Math.cos(a * Math.PI / 180); y = c[1] + 1.35 * R * Math.sin(a * Math.PI / 180);
  }
  if(K.door){
    const ca = Math.cos(a * Math.PI / 180), sa = Math.sin(a * Math.PI / 180);
    const X = (px, py) => x + R * (px * ca - py * sa), Y = (px, py) => y + R * (px * sa + py * ca);
    const frame = (x1, y1, x2, y2) => out.push({t:"p", pts:[X(x1, y1), Y(x1, y1), X(x2, y2), Y(x2, y2)], z:false, st:col, lw:0.5});
    // v293: a door set on a drawn door uses that door's leaf and swing
    if(!(it.p && it.p.host)){
      frame(0, -0.95, 0, 0.95);
      // the leaf, open inwards, and its swing
      const sw = dwArcPts(0, -0.95, 1.9, 90, 90, 18), pts = [];
      for(let i = 0; i < sw.length; i += 2) pts.push(X(sw[i], sw[i + 1]), Y(sw[i], sw[i + 1]));
      out.push({t:"p", pts, z:false, st:col, lw:0.18, dash:[1, 0.8]});
      out.push({t:"p", pts:[X(0, -0.95), Y(0, -0.95), X(-1.9, -0.95), Y(-1.9, -0.95)], z:false, st:col, lw:0.25});
    }
    dwDoorPartsAt(it, o.ds || (d.szo ? (Number(d.sym) || 6) / (Number(d.szo.sym) || 6) : 1)).forEach(p => dwSymPrims(p.k, X(p.x, p.y), Y(p.x, p.y), R * p.s, a + (p.a || 0), col, out, {lw:0.2}));
  } else if(K.rack){
    const p = it.p || {}, u = dwUpm(d) || (R / 0.3);
    const w = (Number(p.w) || 600) / 1000 * u, dp = (Number(p.d) || 1000) / 1000 * u;
    const ca = Math.cos(a * Math.PI / 180), sa = Math.sin(a * Math.PI / 180);
    const X = (px, py) => x + px * ca - py * sa, Y = (px, py) => y + px * sa + py * ca;
    const c4 = [[-dp / 2, -w / 2], [dp / 2, -w / 2], [dp / 2, w / 2], [-dp / 2, w / 2]];
    out.push({t:"p", pts:c4.flatMap(q => [X(q[0], q[1]), Y(q[0], q[1])]), z:true, st:col, fi:dwHexMix(col, 0.86), lw:0.3});
    // front edge, heavier, and the door swing direction
    out.push({t:"p", pts:[X(dp / 2, -w / 2), Y(dp / 2, -w / 2), X(dp / 2, w / 2), Y(dp / 2, w / 2)], z:false, st:col, lw:0.7});
    const Dr = p.drr === "cool" && typeof rkdOf === "function" ? rkdOf(it) : null, t = Dr && Dr.r ? Dr.r.d / 1000 * u : 0;      // v384: a cooling door stands behind the rack, with its own depth
    if(t) out.push({t:"p", pts:[[-dp / 2, -w / 2], [-dp / 2 - t, -w / 2], [-dp / 2 - t, w / 2], [-dp / 2, w / 2]].flatMap(q => [X(q[0], q[1]), Y(q[0], q[1])]), z:true, st:col, fi:"#DCEFF4", lw:0.2});
    if(d.psrc && typeof dwFeedMark === "function") dwFeedMark(it, d, out, X, Y, dp, w);      // v380: the colours of its two feeds (145)
    out.push({t:"x", s:it.tag || "", x, y, h:Math.min(w * 0.28, dwTxtH(d) * 1.1), r:it.lr ? 90 : 0, al:"c", va:"m", co:col, b:true});   // v345: lr, a rack in a row has its tag along its depth
    return out;
  } else if(typeof dwMdPrims === "function" && dwMdPrims(it, d, o, col, out)){
    return out;                                                    // v297: drawn at its real size
  } else {
    dwSymPrims(it.k, x, y, R, a, col, out, o);
  }
  if(o.label !== false && it.tag){
    const L = DW_LABEL_POS[it.lp] || DW_LABEL_POS.br;
    const Q = _dwLblR(d); out.push({t:"x", s:it.tag, x:x + L[0] * Q, y:y + L[1] * Q, h:dwTxtH(d), r:0, al:L[2], va:L[3], co:col, b:true, lb:{p:1, x, y, R:Q, u:it.lp ? 1 : 0}});      // u: a place chosen by hand
  }
  return out;
}
function dwCablePrims(c, d, opt){
  const T = DW_CABLES[c.t] || DW_CABLES.cat6, out = [];
  const pts = (c.pts || []).slice();
  if(pts.length < 4) return out;
  out.push({t:"p", pts, z:false, st:(opt && opt.color) || T.c, lw:T.pipe ? 0.6 : 0.35, dash:T.dash});   // v314: pipes heavier
  if(!(opt && opt.label === false) && (c.tag || (d && d.cabLbl !== false))){
    // label on the longest segment, along it, kept readable
    let best = 2, bl = -1;
    for(let i = 2; i < pts.length; i += 2){ const l = Math.hypot(pts[i] - pts[i - 2], pts[i + 1] - pts[i - 1]); if(l > bl){ bl = l; best = i; } }
    const mx = (pts[best] + pts[best - 2]) / 2, my = (pts[best + 1] + pts[best - 1]) / 2;
    let ang = Math.atan2(pts[best + 1] - pts[best - 1], pts[best] - pts[best - 2]) * 180 / Math.PI;
    if(ang > 90) ang -= 180; if(ang < -90) ang += 180;
    const L = dwCableLen(c, d);
    const ty = d && d.cabTy !== false && typeof dwRtCabShort === "function" ? dwRtCabShort(c, d) : "";   // v314: the cable's type on its label
    const nq = typeof dwCbNq === "function" ? dwCbNq(c) : 1, cd = ty && c.cd && typeof dwCdSh === "function" ? " in " + dwCdSh(c.cd) : "";      // v352; cd (v375): its own conduit
    const s = [c.tag, (nq > 1 ? `${nq} × ${ty || "cables"}` : ty) + cd, L.ok ? dwFmtLen(L.total) + " m" : ""].filter(Boolean).join(" · ");
    const a = ang * Math.PI / 180, o = dwTxtH(d) * 0.26;      // v375: beside its line, so that the line does not run through its letters
    if(s) out.push({t:"x", s, x:mx - Math.sin(a) * o, y:my + Math.cos(a) * o, h:dwTxtH(d) * 0.8, r:ang, al:"c", va:"b", co:T.c, b:false, halo:true, lb:{p:5, L:bl, o}});      // L: the length it may slide along
  }
  return out;
}
// How far a room or an area reaches from x, y: up, down, left, right (v375). A name in it may step aside that far when something stands there
function dwLbIn(P, x, y){
  const n = P.length, L = [Infinity, Infinity, Infinity, Infinity], see = (a, b, c, e, at, on, k) => { if(a > at === b > at) return; const v = c + (e - c) * (at - a) / (b - a) - on; if(v >= 0) L[k] = Math.min(L[k], v); else L[k + 1] = Math.min(L[k + 1], -v); };
  for(let i = 0; i < n; i += 2){ const j = (i + 2) % n; see(P[i], P[j], P[i + 1], P[j + 1], x, y, 0); see(P[i + 1], P[j + 1], P[i], P[j], y, x, 2); }
  return L.every(isFinite) ? [L[0], L[1], L[3], L[2]] : null;
}
const DW_ZONE_KIND = {
  zone:{lb:"Detection zone", c:"#C62828", fill:0.93},
  area:{lb:"Area",           c:"#455A64", fill:0.95},
  hot: {lb:"Hot aisle",      c:"#E53935", fill:0.82},
  cold:{lb:"Cold aisle",     c:"#1E88E5", fill:0.82}};
function dwZonePrims(z, d){
  const Z = DW_ZONE_KIND[z.t] || DW_ZONE_KIND.zone, out = [];
  const pts = z.pts || [];
  if(pts.length < 6) return out;
  out.push({t:"p", pts, z:true, st:Z.c, fi:dwHexMix(Z.c, Z.fill), op:0.55, lw:z.cont ? 0.6 : 0.3, dash:z.cont ? null : [2.5, 1.2]});
  if(typeof dwMepZoneExtra === "function") dwMepZoneExtra(z, d, out);
  let cx = 0, cy = 0;
  for(let i = 0; i < pts.length; i += 2){ cx += pts[i]; cy += pts[i + 1]; }
  cx /= pts.length / 2; cy /= pts.length / 2;
  const lb = z.lb || (z.t === "hot" ? (z.cont ? "HOT AISLE (CONTAINED)" : "HOT AISLE") : z.t === "cold" ? (z.cont ? "COLD AISLE (CONTAINED)" : "COLD AISLE") : z.t === "rf" ? "RAISED FLOOR" : "");
  if(lb){ const q = {p:4}, L = Number(z.r) ? null : dwLbIn(pts, cx, cy); if(L) q.in = L; out.push({t:"x", s:lb, x:cx, y:cy, h:dwTxtH(d) * 1.1, r:Number(z.r) || 0, al:"c", va:"m", co:Z.c, b:true, lb:q}); }
  return out;
}
function dwNotePrims(n, d){
  const h = dwTxtH(d) * (Number(n.sz) || 1);
  return String(n.s || "").split("\n").map((s, i) => ({t:"x", s, x:n.x, y:n.y - i * h * 1.45, h, r:Number(n.r) || 0,
    al:n.al || "l", va:"b", co:n.c || "#1A1A2E", b:!!n.b}));
}
// Far bands are drawn lighter than near ones, so the useful part of a view
// reads first and overlapping cameras do not turn the plan into a wash.
function dwCovPrims(it, d){
  const B = dwCoverage(it, d), n = B.length;
  return B.map((b, i) => ({t:"m", sub:b.poly, fi:b.lvl.c, op:n > 1 ? 0.07 + 0.17 * i / (n - 1) : 0.2, st:dwHexMix(b.lvl.c, 0.15), lw:0.1}));
}

// ── Live data ────────────────────────────────────────────────────────────────
// Only people allowed to see drawings listen (rules v69 refuse everyone else):
// camera positions are security information.
function subscribeDrawings(){
  try{
    state.drawings = []; state.drawingMarks = [];
    const f = window.__fb || {};
    if(!f.onSnapshot || !f.collection || !dwCanView()) return;
    ["drawings", "drawingMarks"].forEach(col => {
      const unsub = f.onSnapshot(f.collection(f.db, col), snap => {
        const items = []; snap.forEach(x => items.push({id:x.id, ...x.data()}));
        state[col] = items;
        try{ if(window._syncDenied) delete window._syncDenied[col]; }catch(e){}
        try{ if(typeof dwOnData === "function") dwOnData(col); }catch(e){}
        if(state.initialized && typeof scheduleRender === "function") scheduleRender();
      }, err => {
        const denied = /permission|insufficient/i.test((err && (err.code || err.message)) || "");
        window._syncDenied = window._syncDenied || {};
        if(denied) window._syncDenied[col] = true;
        console.warn(col + " sync:", err && (err.code || err.message));
        if(state.initialized && typeof scheduleRender === "function") scheduleRender();
      });
      state.unsubs.push(unsub);
    });
  }catch(e){ console.warn("drawings sync:", e); }
}

// ── Files: chunked in Firestore, kept on the device ──────────────────────────
// A chunk is one document `${fid}_${i}`. Ids are deterministic so a file can
// be read or deleted without listing anything first. A file never changes
// once written (a new background is a new file), so the device copy in
// IndexedDB never goes stale and an opened drawing costs no reads the second
// time — not even offline.
const DW_CHUNK = 800000;                  // characters; base64/JSON is 1 byte each
const _dwMem = new Map();                 // fid → stored string (this session)
function _dwMemSet(fid, v){ _dwMem.set(fid, v); while(_dwMem.size > 6) _dwMem.delete(_dwMem.keys().next().value); }
const _dwIdb = {
  _p:null,
  open(){
    if(this._p) return this._p;
    this._p = new Promise(res => {
      try{
        if(typeof indexedDB === "undefined") return res(null);
        const r = indexedDB.open("girek-drawings", 1);
        r.onupgradeneeded = () => { try{ r.result.createObjectStore("files"); }catch(e){} };
        r.onsuccess = () => res(r.result); r.onerror = () => res(null); r.onblocked = () => res(null);
      }catch(e){ res(null); }
    });
    return this._p;
  },
  async get(k){
    const db = await this.open(); if(!db) return null;
    return new Promise(res => { try{ const q = db.transaction("files", "readonly").objectStore("files").get(k);
      q.onsuccess = () => res(q.result || null); q.onerror = () => res(null); }catch(e){ res(null); } });
  },
  async put(k, v){
    const db = await this.open(); if(!db) return false;
    const ok = await new Promise(res => { try{ const tx = db.transaction("files", "readwrite"); tx.objectStore("files").put(v, k);
      tx.oncomplete = () => res(true); tx.onerror = () => res(false); tx.onabort = () => res(false); }catch(e){ res(false); } });
    if(ok) this.remember(k);
    return ok;
  },
  async del(k){
    const db = await this.open(); if(!db) return false;
    return new Promise(res => { try{ const tx = db.transaction("files", "readwrite"); tx.objectStore("files").delete(k);
      tx.oncomplete = () => res(true); tx.onerror = () => res(false); }catch(e){ res(false); } });
  },
  // Keep the 40 most recently used files; a phone is not an archive.
  remember(k){
    try{
      let L = JSON.parse(localStorage.getItem("girek-dw-cache") || "[]").filter(x => x !== k);
      L.unshift(k);
      const drop = L.slice(40); L = L.slice(0, 40);
      localStorage.setItem("girek-dw-cache", JSON.stringify(L));
      drop.forEach(x => this.del(x));
    }catch(e){}
  }
};
function _dwB64(bytes){
  let s = "";
  for(let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  return btoa(s);
}
function _dwUnB64(b64){ const s = atob(b64); const o = new Uint8Array(s.length); for(let i = 0; i < s.length; i++) o[i] = s.charCodeAt(i); return o; }
async function dwGzip(str){
  if(typeof CompressionStream === "undefined") return null;
  try{
    const st = new Blob([str]).stream().pipeThrough(new CompressionStream("gzip"));
    return _dwB64(new Uint8Array(await new Response(st).arrayBuffer()));
  }catch(e){ return null; }
}
async function dwGunzip(b64){
  const st = new Blob([_dwUnB64(b64)]).stream().pipeThrough(new DecompressionStream("gzip"));
  return await new Response(st).text();
}
async function dwFilePut(data, meta){
  const fb = window.__fb, m = meta || {};
  if(!fb || !fb.db || !fb.setDoc) throw new Error("the database is not ready — sign in and try again");
  const fid = dwId("f"), parts = [];
  for(let i = 0; i < data.length; i += DW_CHUNK) parts.push(data.slice(i, i + DW_CHUNK));
  if(!parts.length) parts.push("");
  let done = 0;
  try{
    for(let i = 0; i < parts.length; i++){
      await _ackWrite(fb.setDoc(fb.doc(fb.db, "drawingFiles", fid + "_" + i),
        {did:m.did || "", fid, i, n:parts.length, kind:m.kind || "bg", enc:m.enc || "txt", data:parts[i], by:dwMe(), at:dwNow()}));
      done++;
      if(m.onProgress) try{ m.onProgress(done, parts.length); }catch(e){}
    }
  }catch(e){
    // nothing half-written stays behind
    for(let i = 0; i < done; i++){ try{ await fb.deleteDoc(fb.doc(fb.db, "drawingFiles", fid + "_" + i)); }catch(_){} }
    throw e;
  }
  _dwMemSet(fid, data);
  _dwIdb.put(fid, data);
  return {fid, parts:parts.length, bytes:data.length, enc:m.enc || "txt"};
}
async function dwFileGet(fid, parts){
  if(!fid) return null;
  if(_dwMem.has(fid)) return _dwMem.get(fid);
  const local = await _dwIdb.get(fid);
  if(typeof local === "string"){ _dwMemSet(fid, local); return local; }
  const fb = window.__fb;
  if(!fb || !fb.getDoc) throw new Error("the database is not ready");
  const n = Math.max(1, Number(parts) || 1);
  const snaps = await Promise.all(Array.from({length:n}, (_, i) => fb.getDoc(fb.doc(fb.db, "drawingFiles", fid + "_" + i))));
  const got = snaps.map(s => (s && s.exists && s.exists()) ? s.data() : null);
  if(got.some(x => !x)) throw new Error((typeof isOffline === "function" && isOffline()) ? "the file is not on this device yet — connect once to download it" : "part of the file is missing");
  const data = got.sort((a, b) => a.i - b.i).map(x => x.data || "").join("");
  _dwMemSet(fid, data);
  _dwIdb.put(fid, data);
  return data;
}
async function dwFileDel(fid, parts){
  if(!fid) return;
  const fb = window.__fb;
  _dwMem.delete(fid); _dwIdb.del(fid);
  if(!fb || !fb.deleteDoc) return;
  for(let i = 0; i < Math.max(1, Number(parts) || 1); i++){
    try{ await _ackWrite(fb.deleteDoc(fb.doc(fb.db, "drawingFiles", fid + "_" + i))); }catch(e){}
  }
}
// Is a background still used by any drawing (a duplicate shares its file) or
// by one waiting in the Recycle Bin?
function dwFileInUse(fid, exceptId){
  if(!fid) return false;
  if((state.drawings || []).some(d => d.id !== exceptId && d.bg && d.bg.fid === fid)) return true;
  // v347: only an admin sees the Recycle Bin. When someone else replaced a plan, its file went although a
  // drawing in the bin still needed it, and that drawing came back without its plan. The file stays then.
  if(typeof isAdmin === "function" && !isAdmin()) return true;
  return (state.trash || []).some(t => t.origCol === "drawings" && t.data && t.data.bg && t.data.bg.fid === fid);
}

// ════════════════════════════════════════════════════════════════════════════
//  DXF READER
//  Self-contained on purpose: it runs in a Web Worker (built from its own
//  source text) so a 30 MB drawing never freezes the screen, and on the main
//  thread where workers are unavailable. It must not use anything outside.
//
//  Reads ASCII DXF R12 … 2018: LINE, LWPOLYLINE, POLYLINE (2D/3D), CIRCLE,
//  ARC, ELLIPSE, SPLINE (NURBS), TEXT, MTEXT, ATTRIB, INSERT (nested blocks,
//  scale, rotation, arrays), DIMENSION, LEADER, SOLID, TRACE, 3DFACE. Model
//  space only. Hatches, images, viewports and 3D solids are left out.
//  Output: polylines and texts per layer, in drawing units.
// ════════════════════════════════════════════════════════════════════════════
// v349: the text of a DXF as pairs of a group code and a value. Every value used to be a string of its own in an
// array, several times the file in memory; now the bytes stay as they are, a value is known by where it starts and
// ends (A, E), and it is made into text (S) or a number (F) when it is asked for. Self-contained, as the readers are.
function _dwDxfPairs(input){
  var isT = typeof input === "string", b = isT ? new TextEncoder().encode(input) : new Uint8Array(input), len = b.length, i = 0, head = "", dec = new TextDecoder("utf-8", {ignoreBOM:true});
  if(!isT){
    for(i = 0; i < Math.min(22, len); i++) head += String.fromCharCode(b[i]);
    if(head.indexOf("AutoCAD Binary DXF") === 0) return {err:"binary"};
    var top = dec.decode(b.subarray(0, 160000)).slice(0, 40000);
    var vm = /\$ACADVER\s*\r?\n\s*1\s*\r?\n\s*(AC\d+)/.exec(top), cpm = /\$DWGCODEPAGE\s*\r?\n\s*3\s*\r?\n\s*ANSI_(\d+)/i.exec(top);
    if(vm && vm[1] < "AC1021" && cpm){ try{ dec = new TextDecoder("windows-" + cpm[1]); }catch(e){} }
  }
  // a line ends at \r\n, \n or \r
  var p0 = !isT && len > 2 && b[0] === 0xEF && b[1] === 0xBB && b[2] === 0xBF ? 3 : 0, nl = 1, p, c;
  for(p = p0; p < len; p++){ c = b[p]; if(c === 10 || (c === 13 && b[p + 1] !== 10)) nl++; }
  var N = nl >> 1, C = new Int32Array(N), A = new Uint32Array(N), E = new Uint32Array(N), k = 0, s0, e0, s1, e1, x, neg, any, v, blank;
  p = p0;
  for(var n = 0; n < N; n++){
    s0 = p; while(p < len && b[p] !== 10 && b[p] !== 13) p++; e0 = p; if(b[p] === 13 && b[p + 1] === 10) p++; p++;
    s1 = p; while(p < len && b[p] !== 10 && b[p] !== 13) p++; e1 = p; if(b[p] === 13 && b[p + 1] === 10) p++; p++;
    x = s0; while(x < e0 && (b[x] === 32 || b[x] === 9)) x++;
    neg = b[x] === 45; if(neg || b[x] === 43) x++;
    any = false; v = 0;
    while(x < e0 && b[x] >= 48 && b[x] <= 57){ any = true; v = v * 10 + b[x] - 48; x++; }
    if(!any){ v = parseInt(dec.decode(b.subarray(s0, e0)), 10); if(v !== v) return {err:"notdxf"}; neg = false; }
    if(neg) v = -v;
    C[k] = v; A[k] = s1; E[k] = e1; k++;
    if(v === 0 && e1 - s1 < 64){                          // v342: blank lines or a Ctrl-Z after the end do not make it unreadable
      x = s1; while(x < e1 && b[x] <= 32) x++;
      if(b[x] === 69 && b[x + 1] === 79 && b[x + 2] === 70 && dec.decode(b.subarray(s1, e1)).trim() === "EOF") break;
    }
  }
  if(k < 4) return {err:"notdxf"};
  var Q = {pairs:1, n:k, C:C, A:A, E:E, b:b, dec:dec};
  _dwDxfVals(Q);
  return Q;
}
// The values of the pairs, as text and as numbers, exactly as parseFloat reads them.
function _dwDxfVals(Q){
  var KEEP = 512, seenS = new Array(KEEP), seenB = new Array(KEEP);
  function text(b, s, e){
    var n = e - s, i, o;
    if(n === 0) return "";
    if(n <= 24){ o = ""; for(i = s; i < e; i++){ if(b[i] > 126) return Q.dec.decode(b.subarray(s, e)); o += String.fromCharCode(b[i]); } return o; }
    return Q.dec.decode(b.subarray(s, e));
  }
  // names come again and again (layers, blocks, kinds of object): one string for each
  Q.S = function(x){
    var b = Q.b, s = Q.A[x], e = Q.E ? Q.E[x] : Q.A[x + 1], c = Q.C[x], i, h, n = e - s, t;
    if(c !== 0 && c !== 8 && c !== 2 && c !== 6) return text(b, s, e);
    h = n; for(i = s; i < e; i++) h = (h * 31 + b[i]) | 0;
    h = (h ^ (h >>> 9)) & (KEEP - 1);
    t = seenB[h];
    if(t && t.length === n + 1 && (t[n] === 0) === (c === 0)){ for(i = 0; i < n && t[i] === b[s + i]; i++); if(i === n) return seenS[h]; }
    var o = text(b, s, e);
    // v347: Arabic names of layers and blocks come as \U+0643… in DXF older than 2007, and were listed that way
    if(c !== 0 && o.indexOf("\\U+") >= 0) o = o.replace(/\\U\+([0-9A-Fa-f]{4})/g, function(m, q){ return String.fromCharCode(parseInt(q, 16)); });
    if(n < 200){ t = new Uint8Array(n + 1); t.set(b.subarray(s, e)); t[n] = c === 0 ? 0 : 1; seenB[h] = t; seenS[h] = o; }
    return o;
  };
  // up to 15 figures and 22 places the division is exact, so it is the same number; anything else is left to parseFloat
  Q.F = function(x){
    var b = Q.b, s = Q.A[x], e = Q.E ? Q.E[x] : Q.A[x + 1], i = s, c, neg = false, m = 0, nd = 0, dp = 0, dot = false, any = false;
    while(i < e && (b[i] === 32 || b[i] === 9)) i++;
    c = b[i];
    if(i < e && c === 45){ neg = true; i++; } else if(i < e && c === 43) i++;
    for(; i < e; i++){
      c = b[i];
      if(c >= 48 && c <= 57){
        any = true;
        if(nd < 15){ m = m * 10 + c - 48; if(m > 0) nd++; if(dot) dp++; }
        else if(c !== 48 || !dot) return parseFloat(Q.dec.decode(b.subarray(s, e)));
      }
      else if(c === 46 && !dot) dot = true;
      else if(c === 69 || c === 101) return parseFloat(Q.dec.decode(b.subarray(s, e)));
      else break;
    }
    if(!any || dp > 22) return parseFloat(Q.dec.decode(b.subarray(s, e)));
    if(dp) m = m / P10[dp];
    return neg ? -m : m;
  };
  var P10 = [1]; for(var q = 1; q < 23; q++) P10[q] = P10[q - 1] * 10;
}
function _dwDxfCore(input, opt){
  opt = opt || {};
  var MAXV = opt.maxVerts || 4000000, THIN = opt.thin || null;      // thin: light outlines of a very large file (77)
  // v349: the file as pairs of a code and a value (_dwDxfPairs, or the reader of large files in 77)
  var Q = input && input.pairs ? input : _dwDxfPairs(input), i;
  if(Q.err) return {ok:false, err:Q.err};
  var N = Q.n, C = Q.C, Sx = Q.S, Fx = Q.F;

  var hdr = {ins:0, ver:"", cp:""}, layerTab = {}, blocks = {}, entS = -1, entE = -1;
  var bh = {}, dims = {}, obj = opt.obj || null, xrf = {};             // v350: blocks by their handle, arrow sizes, the OBJECTS part, linked drawings
  function vt(x){ return Sx(x).trim(); }

  // ── sections ──
  var p = 0;
  while(p < N){
    if(C[p] === 0 && vt(p) === "SECTION" && p + 1 < N && C[p + 1] === 2){
      var sec = vt(p + 1), q = p + 2, e = q;
      while(e < N && !(C[e] === 0 && vt(e) === "ENDSEC")) e++;
      if(sec === "HEADER") readHeader(q, e);
      else if(sec === "TABLES") readTables(q, e);
      else if(sec === "BLOCKS") readBlocks(q, e);
      else if(sec === "ENTITIES"){ entS = q; entE = e; }
      else if(sec === "OBJECTS") obj = _dwCxObjs(C, Sx, q, e, obj);
      p = e + 1;
    } else p++;
  }
  if(entS < 0) return {ok:false, err:"noentities"};

  function readHeader(s, e){
    var name = "";
    for(var x = s; x < e; x++){
      if(C[x] === 9){ name = vt(x); continue; }
      if(name === "$INSUNITS" && C[x] === 70) hdr.ins = parseInt(Sx(x), 10) || 0;
      else if(name === "$ACADVER" && C[x] === 1) hdr.ver = vt(x);
      else if(name === "$DWGCODEPAGE" && C[x] === 3) hdr.cp = vt(x);
    }
  }
  function readTables(s, e){
    for(var x = s; x < e; x++){
      if(C[x] === 0 && (vt(x) === "BLOCK_RECORD" || vt(x) === "DIMSTYLE")){      // v350
        var dt = vt(x) === "DIMSTYLE", h1 = "", n1 = "", d1 = 0, d2 = 0, z1 = x + 1;
        for(; z1 < e && C[z1] !== 0; z1++){ if(C[z1] === 5 && !h1) h1 = vt(z1).toUpperCase(); else if(C[z1] === 2 && !n1) n1 = vt(z1); else if(C[z1] === 40 && !d1) d1 = Fx(z1) || 0; else if(C[z1] === 41 && !d2) d2 = Fx(z1) || 0; }
        if(dt){ if(n1) dims[n1.toUpperCase()] = (d2 || 0.18) * (d1 || 1); } else if(h1 && n1) bh[h1] = n1;
        x = z1 - 1; continue;
      }
      if(C[x] !== 0 || vt(x) !== "LAYER") continue;
      var nm = null, col = 7, fl = 0, y = x + 1;
      for(; y < e && C[y] !== 0; y++){
        if(C[y] === 2) nm = vt(y);
        else if(C[y] === 62) col = parseInt(Sx(y), 10) || 7;
        else if(C[y] === 70) fl = parseInt(Sx(y), 10) || 0;
      }
      if(nm !== null) layerTab[nm] = {c:Math.abs(col) || 7, on:col >= 0 && !(fl & 1)};
      x = y - 1;
    }
  }
  function readBlocks(s, e){
    var x = s;
    while(x < e){
      if(C[x] === 0 && vt(x) === "BLOCK"){
        var nm = "", bx = 0, by = 0, fl = 0, y = x + 1, xp = "";
        for(; y < e && C[y] !== 0; y++){
          if(C[y] === 2) nm = vt(y);
          else if(C[y] === 1) xp = vt(y);
          else if(C[y] === 10) bx = Fx(y) || 0;
          else if(C[y] === 20) by = Fx(y) || 0;
          else if(C[y] === 70) fl = parseInt(Sx(y), 10) || 0;
        }
        var z = y;
        while(z < e && !(C[z] === 0 && vt(z) === "ENDBLK")) z++;
        if(nm) blocks[nm] = {bx:bx, by:by, s:y, e:z, xref:!!(fl & 12), xp:xp};
        x = z + 1;
      } else x++;
    }
  }
  // entity records; POLYLINE and INSERT carry their VERTEX / ATTRIB children
  function recs(s, e){
    var out = [], j = s;
    while(j < e){
      if(C[j] !== 0){ j++; continue; }
      var t = vt(j), a = j + 1, b = a;
      while(b < e && C[b] !== 0) b++;
      var r = {t:t, a:a, b:b};
      j = b;
      if(t === "POLYLINE" || (t === "INSERT" && follows(a, b))){
        r.ch = [];
        while(j < e && C[j] === 0){
          var t2 = vt(j);
          if(t2 === "SEQEND"){ var b2 = j + 1; while(b2 < e && C[b2] !== 0) b2++; j = b2; break; }
          if(t2 !== "VERTEX" && t2 !== "ATTRIB") break;
          var a2 = j + 1, bb = a2;
          while(bb < e && C[bb] !== 0) bb++;
          r.ch.push({t:t2, a:a2, b:bb});
          j = bb;
        }
      }
      out.push(r);
    }
    return out;
  }
  function follows(a, b){ for(var x = a; x < b; x++) if(C[x] === 66) return parseInt(Sx(x), 10) === 1; return false; }
  function gv(r, c){ for(var x = r.a; x < r.b; x++) if(C[x] === c) return Sx(x); return null; }
  function gn(r, c, d){ for(var x = r.a; x < r.b; x++) if(C[x] === c){ var f = Fx(x); return f === f ? f : d; } return d; }
  function gs(r, c, d){ var v = gv(r, c); return v === null ? d : v; }

  // ── geometry ──
  function mul(A, B){
    return [A[0] * B[0] + A[2] * B[1], A[1] * B[0] + A[3] * B[1],
            A[0] * B[2] + A[2] * B[3], A[1] * B[2] + A[3] * B[3],
            A[0] * B[4] + A[2] * B[5] + A[4], A[1] * B[4] + A[3] * B[5] + A[5]];
  }
  var MIRROR = [-1, 0, 0, 1, 0, 0];
  // Object coordinates: a plan entity extruded along −Z (mirrored in AutoCAD)
  // has its X axis reversed. Arbitrary 3D extrusions do not occur in plans.
  function ocs(r, M){ return gn(r, 230, 1) < 0 ? mul(M, MIRROR) : M; }
  function arcPts(cx, cy, rad, a0, a1, out){
    var sw = a1 - a0, n = Math.max(2, Math.ceil(Math.abs(sw) / 7.5));
    for(var x = 0; x <= n; x++){ var a = (a0 + sw * x / n) * Math.PI / 180; out.push(cx + rad * Math.cos(a), cy + rad * Math.sin(a)); }
    return out;
  }
  function bulge(x1, y1, x2, y2, b, out){
    if(Math.abs(b) < 1e-9){ out.push(x2, y2); return; }
    var th = 4 * Math.atan(b), dx = x2 - x1, dy = y2 - y1, c = Math.hypot(dx, dy);
    if(c < 1e-12){ out.push(x2, y2); return; }
    var rad = c / (2 * Math.sin(th / 2)), h = rad * Math.cos(th / 2);
    var cx = (x1 + x2) / 2 - dy / c * h, cy = (y1 + y2) / 2 + dx / c * h;
    var a1 = Math.atan2(y1 - cy, x1 - cx), n = Math.max(2, Math.ceil(Math.abs(th) / (Math.PI / 24))), R = Math.abs(rad);
    for(var x = 1; x <= n; x++){ var a = a1 + th * x / n; out.push(cx + R * Math.cos(a), cy + R * Math.sin(a)); }
  }
  function deBoor(deg, U, P, W, t){
    var n = P.length / 2, kk = deg;
    while(kk < n - 1 && t >= U[kk + 1]) kk++;
    var d = [];
    for(var j = 0; j <= deg; j++){ var ix = kk - deg + j, w = W.length === n ? W[ix] : 1; d.push([P[2 * ix] * w, P[2 * ix + 1] * w, w]); }
    for(var r = 1; r <= deg; r++){
      for(var j2 = deg; j2 >= r; j2--){
        var i0 = kk - deg + j2, den = U[i0 + deg - r + 1] - U[i0], al = den === 0 ? 0 : (t - U[i0]) / den;
        d[j2] = [(1 - al) * d[j2 - 1][0] + al * d[j2][0], (1 - al) * d[j2 - 1][1] + al * d[j2][1], (1 - al) * d[j2 - 1][2] + al * d[j2][2]];
      }
    }
    var q2 = d[deg];
    return q2[2] ? [q2[0] / q2[2], q2[1] / q2[2]] : [q2[0], q2[1]];
  }
  function splinePts(r){
    var deg = gn(r, 71, 3), knots = [], cps = [], w = [], fit = [], cx = 0, fx = 0;
    for(var x = r.a; x < r.b; x++){
      var c = C[x];
      if(c === 40) knots.push(Fx(x));
      else if(c === 41) w.push(Fx(x));
      else if(c === 10) cx = Fx(x);
      else if(c === 20) cps.push(cx, Fx(x));
      else if(c === 11) fx = Fx(x);
      else if(c === 21) fit.push(fx, Fx(x));
    }
    var ncp = cps.length / 2;
    if(ncp >= 2 && deg >= 1 && knots.length === ncp + deg + 1){
      var out = [], t0 = knots[deg], t1 = knots[ncp], steps = Math.min(400, Math.max(8, ncp * 8));
      if(!(t1 > t0)) return cps;
      for(var s = 0; s <= steps; s++){
        var t = s === steps ? t1 - (t1 - t0) * 1e-9 : t0 + (t1 - t0) * s / steps;
        var pt = deBoor(deg, knots, cps, w, t); out.push(pt[0], pt[1]);
      }
      return out;
    }
    return fit.length >= 4 ? fit : cps;
  }

  // ── text ──
  function pct(s){
    return s.replace(/%%[cC]/g, "Ø").replace(/%%[dD]/g, "°").replace(/%%[pP]/g, "±")
      .replace(/%%[uUoOkK]/g, "").replace(/%%(\d{3})/g, function(m, n){ return String.fromCharCode(+n); }).replace(/%%%/g, "%")
      .replace(/\\U\+([0-9A-Fa-f]{4})/g, function(m, h){ return String.fromCharCode(parseInt(h, 16)); });
  }
  function cleanM(s){
    s = s.replace(/\\\\/g, "\u0001").replace(/\\\{/g, "\u0002").replace(/\\\}/g, "\u0003");
    s = s.replace(/\\P/g, "\n").replace(/\\~/g, " ").replace(/\t/g, " ");   // v304: a tab stop shows as a space
    s = s.replace(/\\S([^;]*?)[\^\/#]([^;]*);/g, "$1/$2");
    s = s.replace(/\\[ACcFfHhQTWp][^;]*;/g, "").replace(/\\[LlOoKkNnX]/g, "");
    s = s.replace(/\^[IM]/g, " ").replace(/\^J/g, "\n").replace(/\^ /g, "^");   // v347: AutoCAD's tab
    s = s.replace(/[{}]/g, "").replace(/\u0001/g, "\\").replace(/\u0002/g, "{").replace(/\u0003/g, "}");
    return pct(s);
  }

  // ── output ──
  // v349: of a large file only the chosen layers (KEEP) and the chosen part of the sheet (AREA) are made
  var KEEP = opt.keep || null, AREA = opt.area || null;
  function inArea(o){
    var x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for(var i = 0; i < o.length; i += 2){ if(o[i] < x0) x0 = o[i]; if(o[i] > x1) x1 = o[i]; if(o[i + 1] < y0) y0 = o[i + 1]; if(o[i + 1] > y1) y1 = o[i + 1]; }
    return x1 >= AREA[0] && x0 <= AREA[2] && y1 >= AREA[1] && y0 <= AREA[3];
  }
  var OTH = {HATCH:1, POINT:1, REGION:1}, other = {};
  var ends = [], covers = 0, ORD = null, ok = 0;                               // v350: lines without an end; wipeouts and masks; the order objects lie in
  var L = [], Lmap = {}, P = [], T = [], nv = 0, cut = false, skipped = {}, nEnt = 0;
  function lay(name){
    if(Lmap[name] !== undefined) return Lmap[name];
    var t = layerTab[name] || {c:7, on:true};
    Lmap[name] = L.length; L.push({n:name, c:t.c, on:t.on, ents:0, verts:0});
    if(KEEP) L[Lmap[name]].k = KEEP.has(name) ? 1 : 0;
    return Lmap[name];
  }
  // v350: a shape that covers what lies under it stands among the lines, in its place
  function cover(li, pts, M, tx){
    var o = [], x; for(x = 0; x < pts.length; x += 2) o.push(M[0] * pts[x] + M[2] * pts[x + 1] + M[4], M[1] * pts[x] + M[3] * pts[x + 1] + M[5]);
    if((KEEP && !L[li].k) || (AREA && !inArea(o))) return;
    P.push({l:li, z:1, p:o, f:3, t:T.length, o:ok, x:tx ? 1 : 0}); covers++;
  }
  function emit(li, pts, z, M){
    if(!pts || pts.length < 4 || (KEEP && !L[li].k)) return;
    if(nv > MAXV && !(THIN && THIN.more(P, L, function(d){ nv += d; }) && nv <= MAXV)){ cut = true; return; }
    var o = new Array(pts.length);
    for(var x = 0; x < pts.length; x += 2){
      var px = pts[x], py = pts[x + 1];
      o[x] = M[0] * px + M[2] * py + M[4]; o[x + 1] = M[1] * px + M[3] * py + M[5];
    }
    if(AREA && !inArea(o)) return;
    if(AREA && opt.clip && !(o = within(o, z))){ cutL.forEach(function(q){ keepP(li, q, 0); }); return; }
    keepP(li, o, z);
  }
  function keepP(li, o, z){
    if(THIN){ o = THIN.one(o); if(!o) return; }
    P.push(ORD ? {l:li, z:z ? 1 : 0, p:o, o:ok} : {l:li, z:z ? 1 : 0, p:o});
    nv += o.length / 2; L[li].verts += o.length / 2;
  }
  // a line that runs out of the chosen part (contours, axes, roads): what lies inside, in cutL, or the line itself where all of it does
  var cutL = [];
  function within(o, z){
    var X0 = AREA[0], Y0 = AREA[1], X1 = AREA[2], Y1 = AREA[3], n = o.length, i, all = true, run = null;
    for(i = 0; i < n && all; i += 2) all = o[i] >= X0 && o[i] <= X1 && o[i + 1] >= Y0 && o[i + 1] <= Y1;
    if(all) return o;
    cutL = [];
    for(i = 0; i < n - (z ? 0 : 2); i += 2){
      var j = (i + 2) % n, x = o[i], y = o[i + 1], dx = o[j] - x, dy = o[j + 1] - y, a = 0, b = 1, E = [-dx, x - X0, dx, X1 - x, -dy, y - Y0, dy, Y1 - y], ok = true;
      for(var k = 0; k < 8 && ok; k += 2){ var p = E[k], q = E[k + 1]; if(p === 0) ok = q >= 0; else { var t = q / p; if(p < 0){ if(t > a) a = t; } else if(t < b) b = t; ok = a <= b; } }
      if(!ok){ run = null; continue; }
      if(!run || a > 0) cutL.push(run = [x + a * dx, y + a * dy]);
      run.push(b < 1 ? x + b * dx : o[j], b < 1 ? y + b * dy : o[j + 1]);
      if(b < 1) run = null;
    }
    cutL = cutL.filter(function(q){ return q.length >= 4 && (q.length > 4 || q[0] !== q[2] || q[1] !== q[3]); });
    return null;
  }
  function emitText(li, s, x, y, h, rot, al, va, M){
    s = String(s || "").trim();
    if(!s || !(h > 0) || (KEEP && !L[li].k)) return;
    var X = M[0] * x + M[2] * y + M[4], Y = M[1] * x + M[3] * y + M[5];
    if(AREA && !(X >= AREA[0] && X <= AREA[2] && Y >= AREA[1] && Y <= AREA[3])) return;
    var sy = Math.hypot(M[2], M[3]), ang = Math.atan2(M[1], M[0]) * 180 / Math.PI, det = M[0] * M[3] - M[1] * M[2];
    // v347: lettering that would stand upside down is turned to be read, about its own box (as _dwCRead in 35)
    var R = ((((det < 0 ? -rot : rot) + ang) % 360) + 360) % 360, tb = det < 0;
    if(R > 90.5 && R <= 270.5){ R = (R + 180) % 360; al = al === "l" ? "r" : al === "r" ? "l" : al; tb = !tb; }
    if(tb) va = va === "b" ? "t" : va === "t" ? "b" : va;
    T.push(ORD ? {l:li, x:X, y:Y, h:h * sy, r:R, al:al, va:va, s:s.slice(0, 240), o:ok, n:T.length} : {l:li, x:X, y:Y, h:h * sy, r:R, al:al, va:va, s:s.slice(0, 240)});
  }
  var AL = {0:"l", 1:"c", 2:"r", 3:"c", 4:"c", 5:"c"}, VA = {0:"b", 1:"b", 2:"m", 3:"t"};
  function textEnt(r, M, ln, own){
    var at = r.t !== "TEXT";
    if((gn(r, 70, 0) & 1) && at) return;   // invisible attribute
    var h72 = gn(r, 72, 0) | 0, v73 = gn(r, at ? 74 : 73, 0) | 0;
    var x = gn(r, 10, 0), y = gn(r, 20, 0);
    if(h72 || v73){
      var x2 = gv(r, 11), y2 = gv(r, 21);
      if(x2 !== null && y2 !== null){
        if(h72 === 3 || h72 === 5){ x = (x + parseFloat(x2)) / 2; y = (y + parseFloat(y2)) / 2; }
        else { x = parseFloat(x2); y = parseFloat(y2); }
      }
    }
    var va = h72 === 4 ? "m" : (VA[v73] || "b");
    var s = own !== undefined ? own : gs(r, 1, ""); if(at && s.indexOf("\\P") >= 0) s = s.replace(/\\P/g, " ");
    emitText(lay(ln), pct(s), x, y, gn(r, 40, 0), gn(r, 50, 0), AL[h72] || "l", va, ocs(r, M));
  }
  function mtextEnt(r, M, ln){
    var mc = null;
    for(var x1 = r.a; x1 < r.b; x1++) if(C[x1] === 101){ mc = columns({a:x1 + 1, b:r.b}); r = {t:r.t, a:r.a, b:x1}; break; }      // v347: see 35: the "Embedded Object" of AutoCAD 2018+ is not the text's direction
    var parts = [], last = "";
    for(var x = r.a; x < r.b; x++){ if(C[x] === 3) parts.push(Sx(x)); else if(C[x] === 1) last = Sx(x); }
    var s = cleanM(parts.join("") + last), h = gn(r, 40, 0);
    if(!s.trim() || !(h > 0)) return;
    var rot = gn(r, 50, 0), dx = gv(r, 11), dy = gv(r, 21);
    if(dx !== null && dy !== null && (parseFloat(dx) || parseFloat(dy))) rot = Math.atan2(parseFloat(dy), parseFloat(dx)) * 180 / Math.PI;
    var att = gn(r, 71, 1) | 0, col = (att - 1) % 3, row = Math.floor((att - 1) / 3);
    // v350: a mask or a frame around the text, and texts in columns (79)
    var bf = gn(r, 90, 0) | 0, me = {t:"M", s:parts.join("") + last, x:gn(r, 10, 0), y:gn(r, 20, 0), h:h, r:rot, at:att, wd:gn(r, 41, 0), lsf:gn(r, 44, 1)};
    if(bf & 19){ var bb = _dwCxBox(me, Math.max(0, gn(r, 45, 1.5) - 1) * h); if(bf & 3) cover(lay(ln), bb, M, 1); if(bf & 16){ var n0 = P.length; emit(lay(ln), bb, 1, M); for(; n0 < P.length; n0++) P[n0].x = 1; } }
    if(mc){ me.cl = mc; _dwCxCols(me).forEach(function(q){ emitText(lay(ln), q.s, q.x, q.y, h, q.r, q.al, "b", M); }); return; }
    // v342: a paragraph wraps at its box's width, as in AutoCAD (it was one endless line, cut at 240 letters)
    var bw = gn(r, 41, 0), mc = bw > 0 ? Math.max(4, Math.floor(bw * 1.1 / (h * 0.7))) : 200, rows = [];
    s.split("\n").forEach(function(t){
      if(t.trim() === ""){ rows.push(""); return; }      // v347: an empty line keeps its place
      var ln2 = "";
      t.split(/\s+/).forEach(function(q){ if(ln2 && ln2.length + 1 + q.length > mc){ rows.push(ln2); ln2 = q; } else ln2 = ln2 ? ln2 + " " + q : q; });
      if(ln2) rows.push(ln2);
    });
    while(rows.length && !rows[rows.length - 1]) rows.pop();
    rows = rows.slice(0, 200);
    var lh = h * 1.66, H = (rows.length - 1) * lh + h;
    var first = row === 0 ? -h : row === 1 ? H / 2 - h : (rows.length - 1) * lh;
    var al = col === 0 ? "l" : col === 1 ? "c" : "r";
    var cr = Math.cos(rot * Math.PI / 180), sr = Math.sin(rot * Math.PI / 180), x0 = gn(r, 10, 0), y0 = gn(r, 20, 0);
    n0 = T.length;
    for(var j = 0; j < rows.length; j++){
      var oy = first - j * lh;
      emitText(lay(ln), rows[j], x0 - oy * sr, y0 + oy * cr, h, rot, al, "b", M);
    }
    // v347: a paragraph turned like that reads from the top down again
    if(T.length - n0 > 1){
      var A = T[n0], Z = T[T.length - 1], ra = A.r * Math.PI / 180;
      if((Z.y - A.y) * Math.cos(ra) - (Z.x - A.x) * Math.sin(ra) > 1e-9){ var S = T.slice(n0).map(function(t){ return t.s; }).reverse(); for(var k = 0; k < S.length; k++) T[n0 + k].s = S[k]; }
    }
  }
  function columns(r){
    var n = gn(r, 72, 0) | 0, w = gn(r, 44, 0), H = []; if(!(n > 1) || !(w > 0) || !(gn(r, 71, 0) > 0)) return null;
    for(var x = r.a; x < r.b; x++) if(C[x] === 46) H.push(Fx(x) || 0);
    return [n, w, gn(r, 45, 0), gn(r, 41, 0)].concat(H);
  }
  // v350: what 79 works out of a multileader, a multiline, a wipeout or an object of another program
  function more(it, M, ln, li, stack){
    it.forEach(function(q){
      if(q.k === "p"){ if(q.f === 3) cover(li, q.p, M, q.x); else emit(li, q.p, q.z, M); }
      else if(q.k === "t") emitText(li, pct(String(q.s)), q.x, q.y, q.h, q.r || 0, q.al, q.va, M);
      else if(q.k === "m") _dwCMtext({t:"M", s:q.e.s, x:q.e.x, y:q.e.y, h:q.e.h, r:q.e.r, at:q.e.at, wd:q.e.wd, lsf:q.e.lsf}).forEach(function(t){ emitText(li, t.s, t.x, t.y, t.h, t.r, t.al, t.va, M); });
      else if(q.k === "x"){ if(!KEEP || L[li].k) ends.push({l:li, x:q, M:M, o:ok}); }
      else if(q.k === "i"){
        var B = blocks[q.n]; if(!B) return;
        var a = q.r * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), Mi = mul(M, mul([c * q.sx, s * q.sx, -s * q.sy, c * q.sy, q.x, q.y], [1, 0, 0, 1, -B.bx, -B.by]));
        block(q.n, Mi, ln, stack);
        if(q.av && B.r) B.r.forEach(function(d){ if(d.t !== "ATTDEF" || ((gn(d, 70, 0) | 0) & 3)) return; var h = gs(d, 5, "").trim().toUpperCase(), k = Object.keys(q.av).filter(function(z){ return z.toUpperCase() === h; })[0], al = gs(d, 8, "0").trim(); textEnt(d, Mi, al === "0" ? ln : al, k !== undefined ? q.av[k] : undefined); });
      }
    });
  }
  function kept(r){ var g = [], v = []; for(var x = r.a; x < r.b; x++){ g.push(C[x]); v.push(Sx(x)); } return {et:r.t, g:g, v:v}; }
  function lwpoly(r, M, li){
    var vs = [], cur = null;
    for(var x = r.a; x < r.b; x++){
      var c = C[x];
      if(c === 10){ cur = {x:Fx(x) || 0, y:0, b:0}; vs.push(cur); }
      else if(c === 20 && cur) cur.y = Fx(x) || 0;
      else if(c === 42 && cur) cur.b = Fx(x) || 0;
    }
    pline(vs, (gn(r, 70, 0) & 1) === 1, ocs(r, M), li);
  }
  function pline(vs, closed, M, li){
    if(vs.length < 2) return;
    var pts = [vs[0].x, vs[0].y];
    for(var j = 0; j + 1 < vs.length; j++) bulge(vs[j].x, vs[j].y, vs[j + 1].x, vs[j + 1].y, vs[j].b, pts);
    if(closed){
      var l = vs[vs.length - 1];
      if(Math.abs(l.b) > 1e-9){ bulge(l.x, l.y, vs[0].x, vs[0].y, l.b, pts); pts.length -= 2; }
    }
    emit(li, pts, closed, M);
  }
  function polyline(r, M, li){
    var fl = gn(r, 70, 0) | 0;
    if(fl & 16 || fl & 64) {                                                      // v350: the edges of a mesh
      var mi = _dwCxMesh(fl, (r.ch || []).filter(function(v){ return v.t === "VERTEX"; }).map(function(v){ return {f:gn(v, 70, 0) | 0, x:gn(v, 10, 0), y:gn(v, 20, 0), a:[gn(v, 71, 0) | 0, gn(v, 72, 0) | 0, gn(v, 73, 0) | 0, gn(v, 74, 0) | 0]}; }), gn(r, 73, 0) | 0 || gn(r, 71, 0) | 0, gn(r, 74, 0) | 0 || gn(r, 72, 0) | 0);
      if(!mi.length) skipped["POLYMESH"] = (skipped["POLYMESH"] || 0) + 1; else mi.forEach(function(q){ emit(li, q.p, 0, M); });
      return;
    }
    var vs = [];
    (r.ch || []).forEach(function(v){
      if(v.t !== "VERTEX") return;
      var vf = gn(v, 70, 0) | 0;
      if(vf & 16) return;                    // spline frame control point
      vs.push({x:gn(v, 10, 0), y:gn(v, 20, 0), b:gn(v, 42, 0)});
    });
    pline(vs, (fl & 1) === 1, (fl & 8) ? M : ocs(r, M), li);
  }
  function block(name, M, layer, stack){
    var B = blocks[name];
    if(!B || stack.indexOf(name) >= 0 || stack.length > 12) return;
    if(!B.r){ B.r = recs(B.s, B.e); if(obj && obj.ord) _dwCxSort(B.r, obj.ord, function(q){ return gs(q, 5, "").trim(); }); }
    if(B.xref && !B.r.length){ if(!xrf[name]) xrf[name] = {p:B.xp, k:0}; xrf[name].k++; return; }      // v350: a linked drawing is not in the file (one that is there, is drawn: it was left out)
    var st = stack.concat([name]);
    for(var x = 0; x < B.r.length; x++) ent(B.r[x], M, layer, st);
  }
  function insert(r, M, ln, stack){
    var name = gs(r, 2, "").trim(), B = blocks[name];
    if(B){
      var ix = gn(r, 10, 0), iy = gn(r, 20, 0), sx = gn(r, 41, 1), sy = gn(r, 42, 1), rot = gn(r, 50, 0) * Math.PI / 180;
      var cols = Math.max(1, gn(r, 70, 1) | 0), rows = Math.max(1, gn(r, 71, 1) | 0), csp = gn(r, 44, 0), rsp = gn(r, 45, 0);
      cols = Math.min(cols, 200); rows = Math.min(rows, 200);
      var base = ocs(r, M), cr = Math.cos(rot), sr = Math.sin(rot);
      for(var rr = 0; rr < rows; rr++) for(var cc = 0; cc < cols; cc++){
        var ox = cc * csp, oy = rr * rsp, tx = ix + ox * cr - oy * sr, ty = iy + ox * sr + oy * cr;
        var Ml = mul([cr * sx, sr * sx, -sr * sy, cr * sy, tx, ty], [1, 0, 0, 1, -B.bx, -B.by]);
        block(name, mul(base, Ml), ln, stack);
      }
    } else if(name) skipped["missing block"] = (skipped["missing block"] || 0) + 1;
    (r.ch || []).forEach(function(a){
      if(a.t !== "ATTRIB") return;
      var al = gs(a, 8, "0").trim();
      textEnt(a, M, al === "0" ? ln : al);
    });
  }
  function ent(r, M, parentLayer, stack){
    if(gn(r, 60, 0) === 1) return;
    var ln = gs(r, 8, "0").trim();
    if(ln === "0" && parentLayer) ln = parentLayer;
    var t = r.t, li;
    nEnt++;
    switch(t){
      case "LINE": li = lay(ln); emit(li, [gn(r, 10, 0), gn(r, 20, 0), gn(r, 11, 0), gn(r, 21, 0)], 0, M); break;
      case "LWPOLYLINE": li = lay(ln); lwpoly(r, M, li); break;
      case "POLYLINE": li = lay(ln); polyline(r, M, li); break;
      case "CIRCLE": {
        li = lay(ln); var cr = gn(r, 40, 0);
        if(cr > 0){ var pc = arcPts(gn(r, 10, 0), gn(r, 20, 0), cr, 0, 360, []); pc.length -= 2; emit(li, pc, 1, ocs(r, M)); }
        break;
      }
      case "ARC": {
        li = lay(ln); var ar = gn(r, 40, 0), a0 = gn(r, 50, 0), a1 = gn(r, 51, 360);
        while(a1 <= a0) a1 += 360;
        if(ar > 0) emit(li, arcPts(gn(r, 10, 0), gn(r, 20, 0), ar, a0, a1, []), 0, ocs(r, M));
        break;
      }
      case "ELLIPSE": {
        li = lay(ln);
        var ex = gn(r, 10, 0), ey = gn(r, 20, 0), mx = gn(r, 11, 1), my = gn(r, 21, 0), ra = gn(r, 40, 1), t0 = gn(r, 41, 0), t1 = gn(r, 42, 2 * Math.PI);
        var neg = gn(r, 230, 1) < 0, nx = neg ? my : -my, ny = neg ? -mx : mx;
        while(t1 <= t0) t1 += 2 * Math.PI;
        var full = t1 - t0 >= 2 * Math.PI - 1e-6, n = Math.max(4, Math.ceil((t1 - t0) / (2 * Math.PI) * 64)), ep = [];
        for(var s = 0; s <= n; s++){ if(full && s === n) break; var tt = t0 + (t1 - t0) * s / n; ep.push(ex + Math.cos(tt) * mx + Math.sin(tt) * nx * ra, ey + Math.cos(tt) * my + Math.sin(tt) * ny * ra); }
        emit(li, ep, full, M);
        break;
      }
      case "SPLINE": li = lay(ln); emit(li, splinePts(r), (gn(r, 70, 0) & 1) === 1, M); break;
      case "TEXT": case "ATTRIB": li = lay(ln); textEnt(r, M, ln); break;
      case "MULTILEADER": case "MLEADER": case "MLINE": case "WIPEOUT": case "IMAGE": case "XLINE": case "RAY": case "OLE2FRAME": {      // v350
        li = lay(ln); var K = kept(r);
        if(t === "MULTILEADER" || t === "MLEADER"){ K.hb = {}; for(var k8 = 0; k8 < K.g.length; k8++) if(K.g[k8] >= 341 && K.g[k8] <= 345 && K.g[k8] !== 343){ var h8 = String(K.v[k8]).trim().toUpperCase(); if(bh[h8]) K.hb[h8] = bh[h8]; } }
        else if(t === "MLINE") K.cp = obj ? obj.ml[gs(r, 2, "").trim().toUpperCase()] || 0 : 0;
        else if(t === "IMAGE" || t === "OLE2FRAME") skipped[t] = (skipped[t] || 0) + 1;               // its frame shows, what is in it does not
        more(_dwCxDec(K, blocks), M, ln, li, stack);
        break;
      }
      case "MTEXT": li = lay(ln); mtextEnt(r, M, ln); break;
      case "INSERT": li = lay(ln); insert(r, M, ln, stack); break;
      case "DIMENSION": { li = lay(ln); var bn = gs(r, 2, "").trim(); if(bn) block(bn, M, ln, stack); break; }
      // v347: a table is a block reference that stands at its own point (35 draws it there):
      // left out here, it was also left out of the sheet's extent
      case "ACAD_TABLE": {
        li = lay(ln); var tn = gs(r, 2, "").trim(), TB = blocks[tn];
        if(!TB){ skipped[t] = (skipped[t] || 0) + 1; nEnt--; return; }
        var ta = Math.atan2(gn(r, 21, 0), gn(r, 11, 1)), tc = Math.cos(ta), ts = Math.sin(ta);
        block(tn, mul(M, mul([tc, ts, -ts, tc, gn(r, 10, 0), gn(r, 20, 0)], [1, 0, 0, 1, -TB.bx, -TB.by])), ln, stack);
        break;
      }
      case "LEADER": {
        li = lay(ln); var lp = [], lx = 0;
        for(var x = r.a; x < r.b; x++){ if(C[x] === 10) lx = Fx(x) || 0; else if(C[x] === 20) lp.push(lx, Fx(x) || 0); }
        emit(li, lp, 0, M);
        var az = (gn(r, 71, 1) | 0) === 1 && lp.length >= 4 ? dims[gs(r, 3, "").trim().toUpperCase()] || 0 : 0, lL = az ? Math.hypot(lp[2] - lp[0], lp[3] - lp[1]) : 0;
        if(az && lL > 2 * az){ var lu = (lp[0] - lp[2]) / lL, lv = (lp[1] - lp[3]) / lL; emit(li, [lp[0], lp[1], lp[0] - az * lu - az / 6 * lv, lp[1] - az * lv + az / 6 * lu, lp[0] - az * lu + az / 6 * lv, lp[1] - az * lv - az / 6 * lu], 1, M); }      // v350: its arrow
        break;
      }
      case "SOLID": case "TRACE": {
        li = lay(ln);
        var q4 = [gn(r, 10, 0), gn(r, 20, 0), gn(r, 11, 0), gn(r, 21, 0), gn(r, 13, 0), gn(r, 23, 0), gn(r, 12, 0), gn(r, 22, 0)];
        emit(li, q4, 1, ocs(r, M));
        break;
      }
      case "3DFACE": {
        li = lay(ln);
        emit(li, [gn(r, 10, 0), gn(r, 20, 0), gn(r, 11, 0), gn(r, 21, 0), gn(r, 12, 0), gn(r, 22, 0), gn(r, 13, 0), gn(r, 23, 0)], 1, M);
        break;
      }
      case "ATTDEF": if(parentLayer && ((gn(r, 70, 0) | 0) & 3) === 2){ li = lay(ln); textEnt(r, M, ln); break; } nEnt--; return;      // v350: a constant attribute shows its text
      case "SEQEND": case "VERTEX": case "ENDBLK": case "VIEWPORT": nEnt--; return;
      default:
        // v350: an object of another program shows with the picture AutoCAD keeps with it
        var hx = _dwCxHex(r.b - r.a, function(i){ return C[r.a + i]; }, function(i){ return Sx(r.a + i); }), px = hx ? _dwCxProxy(hx) : [];
        if(px.length){ li = lay(ln); more(px, M, ln, li, stack); break; }
        // v349: a layer of hatches or points alone was not in the list, so it was dropped from the editable plan too
        if(OTH[t]){ var ot = other[ln] = other[ln] || {n:ln, c:(layerTab[ln] || {c:7}).c, on:(layerTab[ln] || {on:true}).on, k:0, h:0}; ot.k++; if(t === "HATCH") ot.h++; }
        skipped[t] = (skipped[t] || 0) + 1; nEnt--; return;
    }
    if(li !== undefined) L[li].ents++;
  }

  var I = [1, 0, 0, 1, 0, 0];
  // the objects of the sheet, all at once or (v349, a large file) some at a time
  function take(s, e){
    C = Q.C;
    var tops = recs(s, e);
    for(var i = 0; i < tops.length; i++){
      var r0 = tops[i];
      if(gn(r0, 67, 0) === 1) { skipped["paper space"] = (skipped["paper space"] || 0) + 1; continue; }
      if(opt.mine && !opt.mine(r0.a - 1)) continue;                              // v350: of a file of several drawings, only what this one holds (77)
      if(ORD){ var oh = gs(r0, 5, "").trim().toUpperCase(), oq = obj.ord.get(oh); ok = oq !== undefined ? oq : parseInt(oh, 16) || ok; }
      ent(r0, I, null, []);
      if(cut) break;
    }
  }
  if(obj && obj.ord && obj.ord.size) ORD = obj.ord;
  take(entS, entE);
  if(opt.open) return {ok:true, take:take, end:end, P:P, T:T, L:L, points:function(d){ nv += d || 0; return nv; }, cut:function(){ return cut; }};
  return end();

  function end(){
    // v350: in the order the objects lie over each other; what wipeouts and masks cover is taken out once the layers are chosen (_dwCxApply)
    if(ORD){ var by = function(a, b){ return a.o - b.o; }; P.sort(by); T.sort(by); }
    // ── extents: all of it, and the part that matters ──
    // A stray object far from the building (a common CAD accident) must not
    // shrink the plan to a dot, so the view is fitted to where the drawing is.
    var ext = {minX:Infinity, minY:Infinity, maxX:-Infinity, maxY:-Infinity}, xs = [], ys = [], step = Math.max(1, Math.floor(nv / 150000)), cnt = 0;
    for(i = 0; i < P.length; i++){
      if(P[i].f === 3) continue;
      var pp = P[i].p;
      for(var j = 0; j < pp.length; j += 2){
        var X = pp[j], Y = pp[j + 1];
        if(X < ext.minX) ext.minX = X; if(X > ext.maxX) ext.maxX = X;
        if(Y < ext.minY) ext.minY = Y; if(Y > ext.maxY) ext.maxY = Y;
        if((cnt++ % step) === 0){ xs.push(X); ys.push(Y); }
      }
    }
    for(i = 0; i < T.length; i++){
      if(T[i].x < ext.minX) ext.minX = T[i].x; if(T[i].x > ext.maxX) ext.maxX = T[i].x;
      if(T[i].y < ext.minY) ext.minY = T[i].y; if(T[i].y > ext.maxY) ext.maxY = T[i].y;
    }
    if(!(ext.maxX > ext.minX) && !(opt.open && ext.maxY > ext.minY)) return {ok:false, err:"empty"};
    // v350: lines without an end run to the edges of what is drawn
    ends.forEach(function(q){ var e = _dwCxEnds(q.x, AREA ? {minX:AREA[0], minY:AREA[1], maxX:AREA[2], maxY:AREA[3]} : ext); if(!e) return; var n0 = P.length; emit(q.l, e, 0, q.M); for(; n0 < P.length; n0++) P[n0].e = 1; });
    return {ok:true, hdr:hdr, layers:L, P:P, T:T, ext:ext, nv:nv, cut:cut, skipped:skipped, nEnt:nEnt, xref:xrf, img:obj ? obj.img : [], covers:covers,
            sample:{xs:xs, ys:ys}, other:Object.keys(other).map(function(n){ return other[n]; })};
  }
}

// Run the reader off the main thread when possible.
function dwParseDXF(buf, opt){
  return new Promise((resolve, reject) => {
    let w = null, url = null;
    const copy = buf.slice(0);
    try{
      const src = _dwCxSrc() + _dwDxfPairs.toString() + ";" + _dwDxfVals.toString() + ";var core=" + _dwDxfCore.toString() +
        ";self.onmessage=function(e){try{self.postMessage(core(e.data.buf,e.data.opt));}catch(err){self.postMessage({ok:false,err:String(err&&err.message||err)});}};";
      url = URL.createObjectURL(new Blob([src], {type:"text/javascript"}));
      w = new Worker(url);
    }catch(e){ w = null; }
    const local = () => { try{ resolve(_dwDxfCore(copy, opt)); }catch(e){ reject(e); } };
    if(!w){ try{ URL.revokeObjectURL(url); }catch(e){} return local(); }
    const done = () => { try{ w.terminate(); }catch(e){} try{ URL.revokeObjectURL(url); }catch(e){} };
    w.onmessage = e => { done(); resolve(e.data); };
    w.onerror = e => { try{ e.preventDefault(); }catch(_){} done(); local(); };
    try{ w.postMessage({buf, opt}, [buf]); }catch(e){ done(); local(); }
  });
}

// The part of the drawing that matters: 0.2 % … 99.8 % of the points, widened.
function dwRobustExt(res, keepIdx){
  let xs = [], ys = [];
  if(keepIdx){
    const st = Math.max(1, Math.floor(res.P.reduce((a, g) => a + (keepIdx.has(g.l) ? g.p.length / 2 : 0), 0) / 150000));
    let c = 0;
    res.P.forEach(g => { if(!keepIdx.has(g.l) || g.e || g.f === 3) return; for(let j = 0; j < g.p.length; j += 2){ if((c++ % st) === 0){ xs.push(g.p[j]); ys.push(g.p[j + 1]); } } });
  } else { xs = res.sample.xs.slice(); ys = res.sample.ys.slice(); }
  if(xs.length < 2) return null;
  xs.sort((a, b) => a - b); ys.sort((a, b) => a - b);
  const qt = (a, f) => a[Math.min(a.length - 1, Math.max(0, Math.round((a.length - 1) * f)))];
  const x0 = qt(xs, 0.002), x1 = qt(xs, 0.998), y0 = qt(ys, 0.002), y1 = qt(ys, 0.998);
  const fx = (x1 - x0) * 0.06 || 1, fy = (y1 - y0) * 0.06 || 1;
  const full = {minX:xs[0], maxX:xs[xs.length - 1], minY:ys[0], maxY:ys[ys.length - 1]};
  const r = {minX:Math.max(full.minX, x0 - fx), maxX:Math.min(full.maxX, x1 + fx), minY:Math.max(full.minY, y0 - fy), maxY:Math.min(full.maxY, y1 + fy)};
  const areaF = (full.maxX - full.minX) * (full.maxY - full.minY), areaR = (r.maxX - r.minX) * (r.maxY - r.minY);
  return {ext:areaF > areaR * 30 ? r : full, outliers:areaF > areaR * 30};
}
function dwSimplify(pts, tol){
  const n = pts.length / 2;
  if(n <= 2 || !(tol > 0)) return pts;
  const keep = new Uint8Array(n); keep[0] = 1; keep[n - 1] = 1;
  const stack = [0, n - 1], t2 = tol * tol;
  while(stack.length){
    const b = stack.pop(), a = stack.pop();
    const ax = pts[2 * a], ay = pts[2 * a + 1], dx = pts[2 * b] - ax, dy = pts[2 * b + 1] - ay, L2 = dx * dx + dy * dy;
    let mi = -1, md = t2;
    for(let i = a + 1; i < b; i++){
      const px = pts[2 * i] - ax, py = pts[2 * i + 1] - ay;
      let d2;
      if(L2 === 0) d2 = px * px + py * py; else { const cr = px * dy - py * dx, t = (px * dx + py * dy) / L2; d2 = t < 0 ? px * px + py * py : t > 1 ? (px - dx) * (px - dx) + (py - dy) * (py - dy) : cr * cr / L2; }      // v370: a line that runs out and back over itself lost the part beyond its end
      if(d2 > md){ md = d2; mi = i; }
    }
    if(mi >= 0){ keep[mi] = 1; stack.push(a, mi, mi, b); }
  }
  const out = [];
  for(let i = 0; i < n; i++) if(keep[i]) out.push(pts[2 * i], pts[2 * i + 1]);
  return out;
}
// Compact form that is stored: integer steps of q from the origin, each
// polyline as a start point and deltas, then gzip. A 20 MB plan usually
// lands well under 1 MB.
function dwBgEncode(res, keepNames, opt){
  const o = opt || {}, keepIdx = new Set();
  res.layers.forEach((l, i) => { if(keepNames.has(l.n)) keepIdx.add(i); });
  const R = dwRobustExt(res, keepIdx);
  if(!R) return null;
  if(res.covers || o.texts === false) res = _dwCxApply(res, keepIdx, o.texts);                          // v350
  const ex = R.ext, span = Math.max(ex.maxX - ex.minX, ex.maxY - ex.minY) || 1;
  const q = span / 1e6, tol = span / (o.fine ? 60000 : 20000);
  const ox = ex.minX, oy = ex.minY, Lout = [], Lidx = {};
  res.layers.forEach((l, i) => { if(keepIdx.has(i)){ Lidx[i] = Lout.length; Lout.push([l.n, l.c]); } });
  const P = [];
  let nv = 0;
  res.P.forEach(g => {
    if(!(g.l in Lidx)) return;
    const pts = dwSimplify(g.p, tol);
    if(pts.length < 4) return;
    let px = Math.round((pts[0] - ox) / q), py = Math.round((pts[1] - oy) / q);
    const row = [Lidx[g.l], g.z, px, py];
    for(let i = 2; i < pts.length; i += 2){
      const x = Math.round((pts[i] - ox) / q), y = Math.round((pts[i + 1] - oy) / q);
      if(x === px && y === py) continue;
      row.push(x - px, y - py); px = x; py = y;
    }
    if(row.length >= 6){ P.push(row); nv += (row.length - 2) / 2; }
  });
  const T = o.texts === false ? [] : res.T.filter(t => (t.l in Lidx) && t.s && t.h > 0).slice(0, 20000).map(t =>
    [Lidx[t.l], Math.round((t.x - ox) / q), Math.round((t.y - oy) / q), Math.max(1, Math.round(t.h / q)), dwRound(t.r || 0, 1), t.al, t.va, t.s]);
  return {v:1, o:[ox, oy], q, L:Lout, P, T, ext:{minX:ex.minX, minY:ex.minY, maxX:ex.maxX, maxY:ex.maxY}, nv, outliers:R.outliers};
}
function dwBgDecode(enc){
  const q = enc.q, layers = enc.L.map(l => ({n:l[0], c:l[1], polys:[], texts:[]}));
  enc.P.forEach(row => {
    const L = layers[row[0]];
    if(!L) return;
    const pts = new Float64Array(row.length - 2);
    let x = row[2], y = row[3];
    pts[0] = x * q; pts[1] = y * q;
    for(let i = 4, j = 2; i < row.length; i += 2, j += 2){ x += row[i]; y += row[i + 1]; pts[j] = x * q; pts[j + 1] = y * q; }
    L.polys.push({z:row[1], p:pts});
  });
  (enc.T || []).forEach(t => { const L = layers[t[0]]; if(L) L.texts.push({x:t[1] * q, y:t[2] * q, h:t[3] * q, r:t[4], al:t[5], va:t[6], s:t[7]}); });
  return {kind:"dxf", o:enc.o, q, layers, ext:enc.ext};
}
// AutoCAD colour index → a colour that reads on white paper.
function dwAci(i){
  i = Math.abs(Number(i) || 7);
  const base = {1:"#FF0000", 2:"#FFFF00", 3:"#00FF00", 4:"#00FFFF", 5:"#0000FF", 6:"#FF00FF", 7:"#000000", 8:"#808080", 9:"#C0C0C0",
                250:"#333333", 251:"#505050", 252:"#696969", 253:"#828282", 254:"#BEBEBE", 255:"#FFFFFF"};
  let hex = base[i];
  if(!hex && i >= 10 && i <= 249){
    const h = Math.floor((i - 10) / 10) * 15, j = (i - 10) % 10;
    const v = [1, 1, 0.8, 0.8, 0.6, 0.6, 0.5, 0.5, 0.3, 0.3][j], s = j % 2 === 0 ? 1 : 0.5;
    const f = n => { const kk = (n + h / 60) % 6; return v - v * s * Math.max(0, Math.min(kk, 4 - kk, 1)); };
    hex = "#" + [f(5), f(3), f(1)].map(x => Math.round(x * 255).toString(16).padStart(2, "0")).join("");
  }
  hex = hex || "#000000";
  const n = parseInt(hex.slice(1), 16), r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  if(lum > 0.72){ const k = 0.62; return "#" + [r, g, b].map(x => Math.round(x * k).toString(16).padStart(2, "0")).join(""); }
  return hex;
}
// Load a drawing's background, decoded and ready to draw.
const _dwBgCache = new Map();
async function dwBgLoad(d){
  const b = d && d.bg;
  if(!b || !b.fid) return null;
  // v299: an editable background is kept as its objects; the view follows the drawing's edits
  const cadView = x => x && x.kind === "cadbase" ? (typeof dwCadViewOf === "function" ? dwCadViewOf(x.base, d) : null) : x && x.kind === "img" && JSON.stringify(x.px || null) !== JSON.stringify(b.px || null) ? dwBgImg(b, x.url) : x;
  if(_dwBgCache.has(b.fid)) return cadView(_dwBgCache.get(b.fid));
  const raw = await dwFileGet(b.fid, b.parts);
  let out;
  if(b.kind === "dxf"){
    const json = b.enc === "gz" ? await dwGunzip(raw) : raw;
    const j = JSON.parse(json);
    out = j && j.v === 2 && typeof dwCadDecode === "function" ? {kind:"cadbase", base:dwCadDecode(j)} : dwBgDecode(j);
  } else out = dwBgImg(b, raw);
  _dwBgCache.set(b.fid, out);
  while(_dwBgCache.size > 3) _dwBgCache.delete(_dwBgCache.keys().next().value);
  return cadView(out);
}

// ── Panels ───────────────────────────────────────────────────────────────────
// Drawings use their own panels above the editor; they are not part of the
// tab's markup, so a data refresh behind them never wipes what is typed.
function dwSheet(html, opt){
  dwSheetClose();
  const o = opt || {}, ov = document.createElement("div");
  ov.className = "dw-ov"; ov.id = "dwSheet";
  ov.innerHTML = `<div class="dw-box${o.wide ? " wide" : ""}" role="dialog" aria-modal="true">${html}</div>`;
  if(!o.sticky) ov.addEventListener("click", e => { if(e.target === ov) dwSheetClose(); });
  document.body.appendChild(ov);
  requestAnimationFrame(() => ov.classList.add("in"));
  return ov;
}
function dwSheetClose(){
  const o = document.getElementById("dwSheet"); if(!o) return;
  o.remove();
  // v347: what someone else saved meanwhile waited for the window to close (dwOnData, 28)
  const E = typeof _dwE !== "undefined" ? _dwE : null;
  if(E && E.wait) setTimeout(() => { if(_dwE === E && E.wait){ E.wait = false; dwOnData("drawings"); } }, 0);
}
function dwSheetHead(title, sub){
  return `<div class="dw-hd"><div><div class="dw-ht">${escapeHtml(title)}</div>${sub ? `<div class="dw-hs">${escapeHtml(sub)}</div>` : ""}</div>
    <button type="button" class="dw-x" aria-label="Close" onclick="dwSheetClose()">✕</button></div>`;
}
function dwBusy(title, msg){
  dwSheet(`${dwSheetHead(title)}<div class="dw-body"><div class="dw-busy"><span class="dw-spin"></span><span id="dwBusyMsg">${escapeHtml(msg || "Working…")}</span></div></div>`, {sticky:true});
}
function dwBusyMsg(msg){ const e = document.getElementById("dwBusyMsg"); if(e) e.textContent = msg; }
const _dwVal = id => { const e = document.getElementById(id); return e ? String(e.value || "").trim() : ""; };
const _dwChk = id => { const e = document.getElementById(id); return !!(e && e.checked); };

// ════════════════════════════════════════════════════════════════════════════
//  IMPORT
// ════════════════════════════════════════════════════════════════════════════
const DW_PLAN_ACCEPT = ".dxf,.dwg,.zip,.pdf,application/zip,application/x-zip-compressed,image/*";      // v349: ZIP
function dwImportFile(did, file){
  if(!file) return;
  const ext = String(file.name || "").split(".").pop().toLowerCase();
  // v349: a drawing inside a ZIP; and the reader of DWG and ZIP may still be on its way when a new drawing is made with one
  if((ext === "zip" || ext === "dwg") && typeof dwImportZip !== "function") return needPart("drawings").then(ok => ok ? dwImportFile(did, file) : null);
  if(ext === "zip") return dwImportZip(did, file);
  if(ext === "rar" || ext === "7z") return toast("⚠ A ." + ext + " cannot be opened here. Pack the drawing as a ZIP, or choose the DXF or DWG itself", 6000);
  if(ext === "dwg" && typeof dwImportDwg === "function") return dwImportDwg(did, file);   // v303: read with LibreDWG
  if(ext === "dwg"){
    dwSheet(`${dwSheetHead("DWG cannot be read directly")}<div class="dw-body"><p class="dw-p">DWG is AutoCAD's closed format.
      In AutoCAD choose <b>Save As → DXF</b> (any version), then import the DXF. Your layers, coordinates and texts come across; blocks come in as lines; hatches are left out.</p>
      <p class="dw-p">No AutoCAD? The free <b>ODA File Converter</b> (Windows, Mac, Linux) turns DWG files into DXF on a computer.</p>
      <p class="dw-p">When you are done, export a DXF with <b>The whole drawing</b>: it keeps your layers and coordinates, and AutoCAD saves it back as DWG.</p></div>
      <div class="dw-ft"><button class="btn btn-primary" onclick="dwSheetClose()">OK</button></div>`);
    return;
  }
  if(ext === "dxf") return dwImportDxf(did, file);
  if(ext === "pdf") return dwImportPdf(did, file);
  if(/^(png|jpe?g|webp|gif|bmp)$/.test(ext) || /^image\//.test(file.type || "")) return dwImportImage(did, file);
  toast("Choose a DWG, DXF, ZIP, PDF or picture (JPG / PNG)");
}

// ── DXF ──
async function dwImportDxf(did, file){
  // v349: a large file is not taken whole into the phone's memory: it is read in pieces (77)
  if(file.size > 24 * 1024 * 1024){
    if(typeof dwBigOpen !== "function" && !await needPart("drawings")) return;
    if(typeof dwBigOpen === "function") return dwBigOpen(did, {file:file.blob || file}, {name:file.name, fromDwg:file.fromDwg, warn:file.warn});
  }
  dwBusy("Importing " + file.name, "Reading the drawing…");
  // v350: several drawings side by side in one file: the floors of a building, or one of them (80)
  if(typeof dwShLook === "function" || (typeof needPart === "function" && await needPart("drawings") && typeof dwShLook === "function")){
    const q = await dwShLook(file); if(q) return dwBigOpen(did, {file:file.blob || file}, {name:file.name, fromDwg:file.fromDwg, warn:file.warn, S:q.S, sc:q.sc});
  }
  let res;
  try{ res = await dwParseDXF(await file.arrayBuffer(), {}); }
  catch(e){ res = {ok:false, err:String((e && e.message) || e)}; }
  if(!res || !res.ok){
    const why = {binary:"This is a binary DXF. In AutoCAD save it again as an ASCII DXF.",
                 notdxf:"This file is not a readable DXF.",
                 noentities:"The DXF has no drawing in it.",
                 empty:"Nothing could be drawn from this DXF's model space."}[res && res.err] || ("The DXF could not be read: " + ((res && res.err) || "unknown error"));
    dwSheet(`${dwSheetHead("Import failed")}<div class="dw-body"><p class="dw-p">${escapeHtml(why)}</p></div>
      <div class="dw-ft"><button class="btn btn-primary" onclick="dwSheetClose()">OK</button></div>`);
    return;
  }
  // judge the size by the layers that are on, not by a stray far-away line
  const onIdx = new Set(res.layers.map((l, i) => l.on ? i : -1).filter(i => i >= 0));
  const R = dwRobustExt(res, onIdx.size ? onIdx : null) || dwRobustExt(res, null);
  const span = R ? Math.max(R.ext.maxX - R.ext.minX, R.ext.maxY - R.ext.minY) : 0;
  const unit = DW_INSUNITS[res.hdr.ins] || (span >= 5000 ? "mm" : span >= 400 ? "cm" : "m");
  window._dwImp = {did, name:file.name, res, unit, ext:R && R.ext, file};
  dwImpDxfPanel();
}
function dwImpDxfPanel(){
  const I = window._dwImp; if(!I || !I.res) return;
  const res = I.res, skipT = Object.keys(res.skipped || {});
  const hasT = new Set(res.T.map(t => t.l)), more = new Map((res.other || []).map(o => [o.n, o]));
  const lays = res.layers.map((l, i) => ({...l, i})).filter(l => l.verts > 0 || hasT.has(l.i))
    .sort((a, b) => b.verts - a.verts);
  // v349: layers of hatches or points alone: kept with the editable objects (they are not part of the outlines)
  if(typeof dwCadImportGo === "function") more.forEach((o, n) => { if(!lays.some(l => l.n === n)) lays.push({n, c:o.c, on:o.on, i:-1, verts:0, oth:o}); });
  const defOn = l => l.on && !/^(defpoints|viewport|vports?)$/i.test(l.n);
  const tCount = {}; res.T.forEach(t => { tCount[t.l] = (tCount[t.l] || 0) + 1; });
  const e = I.ext || res.ext, w = e.maxX - e.minX, h = e.maxY - e.minY;
  dwSheet(`${dwSheetHead(I.file && I.file.fromDwg ? "Import DWG" : "Import DXF", I.name)}
  <div class="dw-body">
    <div class="dw-kv">
      <div><span>Entities</span><b>${res.nEnt.toLocaleString("en-GB")}</b></div>
      <div><span>Points</span><b>${res.nv.toLocaleString("en-GB")}</b></div>
      <div><span>Texts</span><b>${res.T.length.toLocaleString("en-GB")}</b></div>
      <div><span>Version</span><b>${escapeHtml(res.hdr.ver || "—")}</b></div>
    </div>
    ${I.file && I.file.warn ? `<div class="dw-note">The DWG reader noted small problems in this file (code ${I.file.warn}); check the drawing after importing it.</div>` : ""}
    ${res.cut ? `<div class="dw-warn">⚠ Very large drawing — only the first ${res.nv.toLocaleString("en-GB")} points were read. Untick layers you do not need, or export just this floor from AutoCAD.</div>` : ""}
    ${typeof dwMissHTML === "function" ? dwMissHTML(dwMissOf(res)) : skipT.length ? `<div class="dw-note">Not in the outlines: ${skipT.map(k => `${escapeHtml(k)} ×${res.skipped[k]}`).join(" · ")}</div>` : ""}
    <label class="dw-lbl">Drawing units</label>
    <select id="dwImpUnit" onchange="window._dwImp.unit=this.value;dwImpDxfSize()">
      ${Object.keys(DW_UNITS).map(u => `<option value="${u}" ${u === I.unit ? "selected" : ""}>${DW_UNITS[u].lb}</option>`).join("")}
    </select>
    <div class="dw-note" id="dwImpSize"></div>
    <div class="dw-row2">
      <label class="dw-lbl" style="margin:0">Layers to keep</label>
      <span><button type="button" class="btn btn-sm btn-secondary" onclick="dwImpAll(true)">All</button>
      <button type="button" class="btn btn-sm btn-secondary" onclick="dwImpAll(false)">None</button></span>
    </div>
    <div class="dw-layers" id="dwImpLayers">
      ${lays.map(l => `<label class="dw-lay"><input type="checkbox" data-n="${escapeHtml(l.n)}" ${defOn(l) ? "checked" : ""} onchange="dwImpExt()">
        <span class="dw-dot" style="background:${dwAci(l.c)}"></span><span class="dw-ln">${escapeHtml(l.n)}</span>
        <span class="dw-lc">${l.verts ? l.verts.toLocaleString("en-GB") + " pts" : ""}${tCount[l.i] ? ` · ${tCount[l.i]} txt` : ""}${l.oth ? (l.oth.h ? `${l.oth.h} hatch${l.oth.h === 1 ? "" : "es"}` : `${l.oth.k} other object${l.oth.k === 1 ? "" : "s"}`) : ""}${l.on ? "" : " · off"}</span></label>`).join("")}
    </div>
    <label class="dw-chk"><input type="checkbox" id="dwImpTxt" checked> Keep texts (room names, labels)</label>
    ${typeof dwCadImportGo === "function" ? `<label class="dw-chk"><input type="checkbox" id="dwImpCad" checked> Editable in CAD (each line, text and block stays an object)</label>` : ""}
    <label class="dw-chk"><input type="checkbox" id="dwImpFine"> Finer detail (bigger file)</label>
    <label class="dw-lbl">Colours</label>
    <select id="dwImpCol"><option value="color" selected>AutoCAD colours, as in the file</option><option value="gray">Grey, so devices stand out</option></select>
  </div>
  <div class="dw-ft"><button class="btn btn-secondary" onclick="dwImpCancel()">Cancel</button>
    <button class="btn btn-primary" onclick="dwImpDxfGo()">Import</button></div>`, {sticky:true, wide:true});
  dwImpDxfSize();
}
window.dwImpDxfSize = function(){
  const I = window._dwImp, el = document.getElementById("dwImpSize");
  if(!I || !el) return;
  const e = I.ext || I.res.ext, u = DW_UNITS[I.unit] || DW_UNITS.mm;
  const w = (e.maxX - e.minX) / u.upm, h = (e.maxY - e.minY) / u.upm;
  el.textContent = `In ${u.lb.toLowerCase()} the drawing is about ${dwFmtLen(w)} × ${dwFmtLen(h)} m.` +
    (w > 3000 || h > 3000 ? " That is very large — check the units." : w < 2 && h < 2 ? " That is very small — check the units." : "");
};
window.dwImpCancel = function(){ window._dwImp = null; dwSheetClose(); };
window.dwImpAll = function(on){ document.querySelectorAll("#dwImpLayers input[type=checkbox]").forEach(c => { c.checked = !!on; }); dwImpExt(); };
// The size shown follows the layers that are ticked.
window.dwImpExt = function(){
  const I = window._dwImp; if(!I || !I.res) return;
  const names = new Set([...document.querySelectorAll("#dwImpLayers input[type=checkbox]")].filter(c => c.checked).map(c => c.getAttribute("data-n")));
  const idx = new Set(I.res.layers.map((l, i) => names.has(l.n) ? i : -1).filter(i => i >= 0));
  const R = idx.size ? dwRobustExt(I.res, idx) : null;
  if(R) I.ext = R.ext;
  dwImpDxfSize();
};
window.dwImpDxfGo = async function(){
  const I = window._dwImp; if(!I || !I.res) return;
  const keep = new Set();
  document.querySelectorAll("#dwImpLayers input[type=checkbox]").forEach(c => { if(c.checked) keep.add(c.getAttribute("data-n")); });
  if(!keep.size) return toast("Keep at least one layer");
  const texts = _dwChk("dwImpTxt"), fine = _dwChk("dwImpFine");
  I.col = _dwVal("dwImpCol") === "gray" ? "gray" : "color";   // v306: the plan keeps its own colours unless grey is chosen
  // v299: editable objects first; a drawing too big for that falls back to outlines
  if(I.file && _dwChk("dwImpCad") && typeof dwCadImportGo === "function"){
    if(await dwCadImportGo(I, keep, {texts})) return;
    toast("This drawing is too big to keep every object — importing it as outlines instead");
  }
  dwBusy("Importing " + I.name, "Preparing the background…");
  await new Promise(r => setTimeout(r, 30));
  try{
    const enc = dwBgEncode(I.res, keep, {texts, fine});
    if(!enc || !enc.P.length && !enc.T.length) throw new Error("the chosen layers hold nothing to draw");
    const json = JSON.stringify(enc);
    const gz = await dwGzip(json);
    const data = gz || json;
    dwBusyMsg(`Saving ${(data.length / 1048576).toFixed(1)} MB…`);
    const f = await dwFilePut(data, {did:I.did, kind:"bg", enc:gz ? "gz" : "txt",
      onProgress:(a, n) => dwBusyMsg(n > 1 ? `Saving part ${a} of ${n}…` : "Saving…")});
    _dwBgCache.set(f.fid, dwBgDecode(enc));
    const bg = {kind:"dxf", fid:f.fid, parts:f.parts, enc:f.enc, bytes:f.bytes, name:I.name, ext:enc.ext,
      layers:enc.L.map(l => ({n:l[0], c:l[1]})), units:I.unit, ver:I.res.hdr.ver || "", at:dwNow(), by:dwMe()};
    if(typeof dwMissOf === "function"){ const ms = dwMissOf(I.res); if(ms.length) bg.miss = _dwShMiss(ms); }      // v350
    await dwApplyBg(I.did, bg, {org:enc.o, upm:DW_UNITS[I.unit].upm, units:I.unit, bgMode:I.col});
    window._dwImp = null;
    dwSheetClose();
    saveToast(`Background imported ✓ — ${keep.size} layer${keep.size === 1 ? "" : "s"}${enc.outliers ? " (far-away objects ignored for the view)" : ""}`);
  }catch(e){
    dwSheet(`${dwSheetHead("Import failed")}<div class="dw-body"><p class="dw-p">${escapeHtml((e && e.message) || String(e))}</p></div>
      <div class="dw-ft"><button class="btn btn-primary" onclick="dwSheetClose()">OK</button></div>`);
  }
};

// ── PDF ──
// v385: a page is read as lines where it has lines, or as a picture where it is a scan: the window is in 164.
async function dwImportPdf(did, file){
  dwBusy("Import PDF", "Opening the PDF…");
  const lib = (typeof _planLib === "function") ? await _planLib() : null;
  if(!lib || (typeof dwPdOpen !== "function" && !(typeof needPart === "function" && await needPart("drawings") && typeof dwPdOpen === "function"))){ dwSheetClose(); return; }
  let pdf;
  try{ pdf = await lib.getDocument({data:new Uint8Array(await file.arrayBuffer())}).promise; }
  catch(e){
    const pw = e && e.name === "PasswordException";
    dwSheet(`${dwSheetHead("Import failed", file.name)}<div class="dw-body"><p class="dw-p">${pw ? "This PDF is protected by a password. Save a copy without the password, then import the copy." : "This file could not be read as a PDF: it may be damaged, or only partly downloaded."}</p></div>
      <div class="dw-ft"><button class="btn btn-primary" onclick="dwSheetClose()">OK</button></div>`);
    return;
  }
  return dwPdOpen(did, file, pdf);
}
// ── Picture ──
function dwImgToJpeg(file, maxSide, q){
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file), img = new Image();
    img.onload = () => {
      try{
        const k = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight));
        const cv = document.createElement("canvas");
        cv.width = Math.max(1, Math.round(img.naturalWidth * k)); cv.height = Math.max(1, Math.round(img.naturalHeight * k));
        const cx = cv.getContext("2d");
        cx.fillStyle = "#FFFFFF"; cx.fillRect(0, 0, cv.width, cv.height);
        cx.drawImage(img, 0, 0, cv.width, cv.height);
        URL.revokeObjectURL(url);
        resolve({url:cv.toDataURL("image/jpeg", q), w:cv.width, h:cv.height});
      }catch(e){ URL.revokeObjectURL(url); reject(e); }
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("that picture could not be opened")); };
    img.src = url;
  });
}
async function dwImportImage(did, file){
  dwBusy("Importing " + file.name, "Preparing the picture…");
  try{
    const im = await dwImgToJpeg(file, 4096, 0.85);
    await dwSaveRaster(did, im.url, im.w, im.h, {kind:"img", name:file.name, upm:0});
  }catch(e){
    dwSheet(`${dwSheetHead("Import failed")}<div class="dw-body"><p class="dw-p">${escapeHtml((e && e.message) || String(e))}</p></div>
      <div class="dw-ft"><button class="btn btn-primary" onclick="dwSheetClose()">OK</button></div>`);
  }
}
// A picture is measured in its pixels: x to the right, y up from its top edge
// (so the picture sits below y = 0), until calibrated.
async function dwSaveRaster(did, url, w, h, m){
  dwBusyMsg(`Saving ${(url.length / 1048576).toFixed(1)} MB…`);
  const f = await dwFilePut(url, {did, kind:"bg", enc:"url", onProgress:(a, n) => dwBusyMsg(n > 1 ? `Saving part ${a} of ${n}…` : "Saving…")});
  const bg = {kind:m.kind, fid:f.fid, parts:f.parts, enc:"url", bytes:f.bytes, name:m.name, w, h, page:m.page || 0, plot:m.plot || 0,
    ext:{minX:0, minY:-h, maxX:w, maxY:0}, at:dwNow(), by:dwMe()};
  if(m.scan) bg.scan = 1; if(m.sk) bg.sk = m.sk; if(m.pdf) bg.pdf = m.pdf;
  if(m.rec){ Object.assign(m.rec, {bg, org:[0, 0], upm:m.upm || 0, units:"px", bgMode:m.col || "color"}); _dwBgCache.set(f.fid, dwBgImg(bg, url)); return; }      // v388: one of several pages, stored with its drawing (166)
  // v385: what is drawn already keeps its place and its scale: the picture is laid under it. px: units for a point of the picture, its left and its upper edge
  const A = m.place || (typeof dwPdUnder === "function" ? dwPdUnder(did, w, h) : null);
  if(A && A.px){ const q = bg.px = A.px; bg.ext = {minX:q.x, minY:q.y - h * q.k, maxX:q.x + w * q.k, maxY:q.y}; }
  _dwBgCache.set(f.fid, dwBgImg(bg, url));
  if(A && A.off && typeof _dwE !== "undefined" && _dwE && _dwE.id === did) _dwE.pdOff = f.fid;
  await dwApplyBg(did, bg, {org:A ? A.org || [0, 0] : [0, 0], upm:A ? A.upm || 0 : m.upm || 0, units:A ? A.units || "px" : "px"});
  window._dwImp = null;
  dwSheetClose();
  saveToast(A && A.upm ? "Background imported ✓ — at the scale of the drawing" : m.upm ? "Background imported ✓ — scale set from the PDF" : "Background imported ✓ — calibrate it to measure");
}
// A picture under a drawing as it is painted: its points, and where it lies when it does not start at 0, 0 with one unit for a point.
function dwBgImg(b, url){ const o = {kind:"img", url, w:Number(b.w) || 0, h:Number(b.h) || 0}; if(b.px && b.px.k > 0) o.px = b.px; return o; }
// Put a new background on a drawing: through the editor when it is open
// (so nothing unsaved is lost), straight to the database otherwise.
async function dwApplyBg(did, bg, extra){
  const x = extra || {};
  if(typeof dwEdApplyBg === "function" && dwEdApplyBg(did, bg, x)) return true;
  const cur = (state.drawings || []).find(d => d.id === did);
  if(!cur) throw new Error("the drawing was not found");
  const old = cur.bg;
  const rec = dwClone(cur);
  rec.bg = bg; rec.org = x.org || [0, 0]; rec.units = x.units || "";
  if(x.bgMode === "color" || x.bgMode === "gray") rec.bgMode = x.bgMode;   // v306
  dwSymBack(rec); if(x.many) dwSymFor(rec, x.many);  // v350
  delete rec.cad;                                    // v299: edits belonged to the old background
  if(x.upm > 0 || !rec.cal) rec.upm = x.upm || 0;
  if(x.upm > 0) delete rec.cal;                      // v385: as in the open editor
  rec.updatedAt = dwNow(); rec.updatedBy = dwMe();
  const how = await fbSave("drawings", rec);
  if(!how) throw new Error("the drawing could not be saved");
  Object.assign(cur, rec); ["cad", "cal"].forEach(k => { if(!(k in rec)) delete cur[k]; });
  if(old && old.fid && old.fid !== bg.fid && !dwFileInUse(old.fid, did)) dwFileDel(old.fid, old.parts);
  return true;
}

// ════════════════════════════════════════════════════════════════════════════
//  THE DRAWINGS SCREEN
// ════════════════════════════════════════════════════════════════════════════
window._dwF = window._dwF || {q:"", project:"", sys:"", st:""};
window.dwSearchSet = function(v){
  window._dwF.q = String(v || "");
  clearTimeout(window._dwSearchT);
  window._dwSearchT = setTimeout(() => render(), 180);
};
function dwSystemsOf(d){
  const c = {};
  (d.items || []).forEach(it => { const s = dwSysOf(it); c[s] = (c[s] || 0) + 1; });
  return c;
}
function dwTitleOf(d){ return String(d.title || "Untitled drawing"); }
function renderDrawings(){
  if(!dwCanView()) return `<div class="card"><div class="empty">Drawings are open to the admin and to people given access in Users › Permissions.</div></div>`;
  // v312: the drawing tools load on first use; the list waits for them so
  // every sheet preview is drawn with the walls, models and racks it holds.
  if(typeof partReady === "function" && !partReady("drawings")){
    needPart("drawings").then(ok => { if(ok && state.tab === "Drawings") renderTab(); });
    return `<div class="card"><div class="empty"><div class="loader-spin" style="margin:0 auto 10px"></div>Preparing Drawings…</div></div>`;
  }
  const F = window._dwF, edit = dwCanEdit();
  const denied = window._syncDenied && window._syncDenied.drawings;
  const all = (state.drawings || []).slice();
  // v342: a filter on a project whose last drawing is gone is let go: the box said
  // "All projects" and the list stayed empty
  const projects = [...new Set(all.map(d => d.project).filter(Boolean))].sort();
  if(F.project && !projects.includes(F.project)) F.project = "";
  const q = F.q.toLowerCase();
  const list = all.filter(d => (!F.project || d.project === F.project) && (!F.st || (d.status || "draft") === F.st) &&
      (!F.sys || (d.items || []).some(it => dwSysOf(it) === F.sys)) &&
      (!q || [d.title, d.sheetNo, d.project, d.area, d.site, d.lvl].join(" ").toLowerCase().includes(q)))
    .sort((a, b) => String(a.project || "").localeCompare(String(b.project || "")) || String(a.sheetNo || "").localeCompare(String(b.sheetNo || ""), undefined, {numeric:true}));
  const groups = {};
  list.forEach(d => { (groups[d.project || "No project"] = groups[d.project || "No project"] || []).push(d); });
  const tot = all.reduce((a, d) => a + (d.items || []).filter(dwCountable).length, 0);
  return `
  <div class="card dw-head">
    <div class="dw-head-r dw-head-g">
      <div style="flex:1;min-width:200px">
        <div class="card-title" style="margin:0">\u{1F4D0} ELV Drawings <span class="count-pill">${all.length}</span></div>
        <div class="dw-sub">Cameras, doors, detectors, speakers, network, racks and poles on the building plan — linked to Assets, followed on site, exported to PDF, DXF, pictures and Excel.${tot ? ` ${tot.toLocaleString("en-GB")} devices placed.` : ""}</div>
      </div>
      ${all.length ? `<button class="btn btn-secondary" onclick="dwRegOpen()">☰ Register &amp; transmittal</button>` : ""}
      <button class="btn btn-secondary" onclick="mrOpen()">\u{1F4E6} Material requests</button>
      ${edit ? `<button class="btn btn-secondary" onclick="dwTplOpen()">\u{1F3E2} Ready-made plan</button><button class="btn btn-primary" onclick="dwNewOpen()">+ New drawing</button>` : ""}
    </div>
    ${denied ? `<div class="dw-warn" style="margin-top:10px">⚠ Drawings are blocked by the Firestore rules. Publish the newest rules file (<b>firestore-rules-v72</b> or later) in the Firebase console.</div>` : ""}
  </div>
  ${all.length ? `<div class="dw-filt${edit ? " sl" : ""}">
    <input type="search" placeholder="Search drawings…" value="${escapeHtml(F.q)}" oninput="dwSearchSet(this.value)">
    <select onchange="window._dwF.project=this.value;render()"><option value="">All projects</option>${projects.map(p => `<option value="${escapeHtml(p)}" ${p === F.project ? "selected" : ""}>${escapeHtml(p)}</option>`).join("")}</select>
    <select onchange="window._dwF.sys=this.value;render()"><option value="">All systems</option>${DW_SYS_ORDER.map(s => `<option value="${s}" ${s === F.sys ? "selected" : ""}>${DW_SYS[s].lb}</option>`).join("")}</select>
    <select onchange="window._dwF.st=this.value;render()"><option value="">Any status</option>${Object.keys(DW_STATUS).map(s => `<option value="${s}" ${s === F.st ? "selected" : ""}>${DW_STATUS[s].lb}</option>`).join("")}</select>
    ${edit ? `<button type="button" class="dw-sl" id="dwSlOn" aria-pressed="${!!_dwSl}" onclick="dwSlStart()"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 6.5l1.8 1.8L9 5M4 16.5l1.8 1.8L9 15M13 7h7M13 17h7"/></svg>Select</button>` : ""}
  </div>` : ""}
  ${!all.length ? `<div class="card"><div class="empty empty2"><span class="e-ic">\u{1F4D0}</span><div class="e-t">No drawings yet</div>
      <div class="e-m">${edit ? "Start from a ready-made plan (length and width only), an AutoCAD DWG or DXF, a PDF plan, a picture or a blank sheet." : "Drawings shared with you will appear here."}</div></div></div>`
    : !list.length ? `<div class="card"><div class="empty">No drawing matches these filters.</div></div>`
    : Object.keys(groups).map(g => `<div class="dw-grp"><div class="dw-grp-h">${typeof prjMark === "function" ? prjMark(g, 16) : ""}${escapeHtml(g)} <span>${groups[g].length}</span></div>
        <div class="dw-grid">${typeof dwBldCards === "function" ? dwBldCards(groups[g]) : groups[g].map(dwCardHTML).join("")}</div></div>`).join("")}`;
}
function dwCardHTML(d){
  const st = DW_STATUS[d.status || "draft"] || DW_STATUS.draft, sc = dwSystemsOf(d), pr = dwProgress(d);
  const sys = DW_SYS_ORDER.filter(s => sc[s]).map(s => `<span class="dw-chip" style="--c:${DW_SYS[s].c}"><i></i>${DW_SYS[s].lb} ${sc[s]}</span>`).join("");
  const where = [d.area, d.site].filter(Boolean).join(" · ");
  const bgLb = d.bg && d.bg.pdf ? "PDF" : d.bg && d.bg.kind ? ({dxf:"DXF", pdf:"PDF", img:"Picture"}[d.bg.kind] || "") : "";
  const nw = (d.walls || []).filter(w => w.ty !== "sep").length, nr = (d.rooms || []).length;
  const bld = nw || nr ? `<span class="dw-chip" style="--c:#5F6E82"><i></i>Building${nr ? ` · ${nr} room${nr === 1 ? "" : "s"}` : ` · ${nw} wall${nw === 1 ? "" : "s"}`}</span>` : "";
  const pI = typeof prjIdent === "function" ? prjIdent(d.project) : null;                 // v341
  return `<div class="dw-card" data-k="d:${escapeHtml(d.id)}"${pI ? ` style="border-top:3px solid ${pI.color}"` : ""} role="button" tabindex="0" onclick="dwOpen(${jsArg(d.id)})" onkeydown="if(event.key==='Enter')dwOpen(${jsArg(d.id)})">
    <div class="dw-card-top"><span class="dw-no">${escapeHtml(d.sheetNo || "—")}</span>${d.rev ? `<span class="dw-rev">Rev ${escapeHtml(d.rev)}</span>` : ""}
      <span class="dw-stp" style="--c:${st.c}">${st.lb}</span>
      <button type="button" class="dw-more" aria-label="More" onclick="event.stopPropagation();dwCardMenu(${jsArg(d.id)})">⋯</button></div>
    <div class="dw-card-t">${escapeHtml(dwTitleOf(d))}</div>
    ${where || d.lvl ? `<div class="dw-card-m">${escapeHtml([where, d.lvl ? "Level " + d.lvl : ""].filter(Boolean).join(" · "))}</div>` : ""}
    ${sys || bld ? `<div class="dw-chips">${bld}${sys}</div>` : `<div class="dw-card-m" style="font-style:italic">No devices yet</div>`}
    ${pr.n ? `<div class="dw-prog" title="${pr.by.commissioned} of ${pr.n} commissioned"><div style="width:${pr.pct}%"></div></div>
      <div class="dw-card-f"><span>${pr.pct}% done on site · ${pr.by.commissioned}/${pr.n} commissioned</span></div>` : ""}
    <div class="dw-card-f"><span>${bgLb ? bgLb + " · " : ""}${d.updatedAt ? "Updated " + fmtDate(dwDayOf(d.updatedAt)) : ""}${d.updatedBy ? " · " + escapeHtml(d.updatedBy) : ""}</span></div>
  </div>`;
}
window.dwCardMenu = async function(id){
  const d = (state.drawings || []).find(x => x.id === id); if(!d) return;
  const edit = dwCanEdit();
  const v = await uiChoose(dwTitleOf(d), [
    {v:"open", label:"Open", primary:true},
    {v:"plan", label:d.bg && d.bg.fid ? "📐 Replace the plan — DWG, DXF, ZIP, PDF or picture" : "📐 Add a plan — DWG, DXF, ZIP, PDF or picture", disabled:!edit, note:edit ? "" : "Needs edit rights"},
    {v:"dup", label:"Duplicate", disabled:!edit, note:edit ? "" : "Needs edit rights"},
    typeof dwBldPut === "function" && !(d.bld && d.bld.id) ? {v:"bld", label:"\u{1F3E2} Put in a building of several floors\u2026", disabled:!edit, note:edit ? "" : "Needs edit rights"} : null,
    edit && (state.drawings || []).length > 1 ? {v:"sel", label:"\u2611 Select several\u2026"} : null,
    {v:"del", label:"Delete", danger:true, disabled:!edit, note:edit ? "" : "Needs edit rights"}].filter(Boolean), {title:d.sheetNo || "Drawing"});
  if(v === "open") dwOpen(id);
  else if(v === "plan") dwPickPlan(async f => { await dwOpen(id); if(_dwE && _dwE.id === id) dwPlanChosen(f); });
  else if(v === "dup") dwDuplicate(id);
  else if(v === "bld") dwBldPut(id);
  else if(v === "sel") dwSlStart("d:" + id);
  else if(v === "del") dwDelete(id);
};

// ── Several at once (v389) ──────────────────────────────────────────────────
// Ticked among the cards, deleted together. In by the button "Select", by a long press on a card, or from its menu; while it is on, a tap ticks a card
// and opens nothing. A building is one card and stands for all its floors. What is ticked stays so when the search or a filter changes, and the bar says
// how much of it is out of sight.
let _dwSl = null;      // {S: the keys of the cards that are ticked ("d:" a drawing, "b:" a building), busy}
const _dwSlIds = k => k[0] === "b" ? (typeof dwBldRaw === "function" ? dwBldRaw(k.slice(2)).map(d => d.id) : []) : (state.drawings || []).some(d => d.id === k.slice(2)) ? [k.slice(2)] : [];
function _dwSlCards(){ const c = document.getElementById("content"); return c && c.querySelectorAll ? Array.from(c.querySelectorAll(".dw-card[data-k]")) : []; }
window.dwSlStart = function(k){      // without a card: the button, which ends it as well
  if(_dwSl && !k) return dwSlEnd(); if(!dwCanEdit()) return toast("Needs edit rights"); if(!_dwSl) _dwSl = {S:new Set(), busy:false}; if(k) _dwSl.S.add(k); dwSlSee();
};
window.dwSlEnd = function(){ if(_dwSl && _dwSl.busy) return; _dwSl = null; dwSlSee(); };
window.dwSlTap = function(k){ const Q = _dwSl; if(!Q || Q.busy || !k) return; if(Q.S.has(k)) Q.S.delete(k); else Q.S.add(k); dwSlSee(); };
window.dwSlAll = function(){ const Q = _dwSl; if(!Q || Q.busy) return; const L = _dwSlCards().map(c => c.dataset.k), on = L.length && L.every(k => Q.S.has(k)); L.forEach(k => on ? Q.S.delete(k) : Q.S.add(k)); dwSlSee(); };
// The cards, the button and the bar as they have to be now. Called after every drawing of a page too (renderTab, 01): leaving the page ends it.
function dwSlSee(){
  if(_dwSl && !_dwSl.busy && (state.tab !== "Drawings" || !dwCanEdit() || !(state.drawings || []).length)) _dwSl = null;
  const Q = _dwSl, b = document.body; if(!b || !b.classList) return; b.classList.toggle("dw-slct", !!Q); let bar = document.getElementById("dwSlBar"); const btn = document.getElementById("dwSlOn"); if(btn && btn.setAttribute) btn.setAttribute("aria-pressed", String(!!Q));
  if(Q) [...Q.S].forEach(k => { if(!_dwSlIds(k).length) Q.S.delete(k); }); const C = _dwSlCards();
  C.forEach(c => { const on = !!Q && Q.S.has(c.dataset.k); c.classList.toggle("on", on); if(Q){ c.setAttribute("role", "checkbox"); c.setAttribute("aria-checked", String(on)); } else if(c.hasAttribute("aria-checked")){ c.setAttribute("role", "button"); c.removeAttribute("aria-checked"); } });
  if(!Q){ if(bar && bar.isConnected) bar.remove(); return; }
  if(!bar || !bar.isConnected){ bar = document.createElement("div"); bar.id = "dwSlBar"; bar.setAttribute("role", "toolbar"); bar.setAttribute("aria-label", "Drawings that are ticked"); b.appendChild(bar); }
  const seen = new Set(C.map(c => c.dataset.k)), n = Q.S.size, ids = new Set([...Q.S].flatMap(_dwSlIds)).size, far = [...Q.S].filter(k => !seen.has(k)).length, all = seen.size > 0 && [...seen].every(k => Q.S.has(k));
  const sub = Q.busy ? "Please wait" : !n ? "Tap the ones you want" : [ids !== n ? `${ids} drawings with the floors` : "", far ? `${far} not shown now` : ""].filter(Boolean).join(" \u00B7 ");
  uiPatch(bar, `<button type="button" class="sl-x" aria-label="Stop selecting" ${Q.busy ? "disabled" : ""} onclick="dwSlEnd()">\u2715</button><div class="sl-n" aria-live="polite"><b>${Q.busy ? `Moving ${Q.busy}\u2026` : n ? `${n} selected` : "None selected"}</b>${sub ? `<span>${sub}</span>` : ""}</div>
    <button type="button" class="btn btn-secondary" ${Q.busy || !seen.size ? "disabled" : ""} onclick="dwSlAll()">${all ? "None" : `All ${seen.size}`}</button><button type="button" class="btn sl-del${n ? "" : " no"}" ${Q.busy ? "disabled" : ""} onclick="dwSlDel()">Delete</button>`);
}
window.dwSlDel = async function(){
  const Q = _dwSl; if(!Q || Q.busy) return; if(!dwCanEdit()) return toast("Needs edit rights"); if(!Q.S.size) return toast("Tap the drawings that you want to delete first");
  const K = [...Q.S], seen = new Set(_dwSlCards().map(c => c.dataset.k)), of = k => _dwSlIds(k).map(id => state.drawings.find(d => d.id === id)), L = [...new Map(K.flatMap(of).map(d => [d.id, d])).values()]; if(!L.length) return dwSlSee();
  const nm = k => { const F = of(k), d = F[0], b = k[0] === "b" && d.bld; return (b ? `${b.nm || dwTitleOf(d)}, the building with all ${F.length} floors` : [d.sheetNo, dwTitleOf(d)].filter(Boolean).join(" ")) + (seen.has(k) ? "" : " (not shown now)"); };
  const dev = L.reduce((n, d) => n + (d.items || []).filter(dwCountable).length, 0), st = {}; L.forEach(d => { const s = d.status || "draft"; if(s !== "draft") st[s] = (st[s] || 0) + 1; }); const done = Object.keys(st).map(s => `${st[s]} ${(DW_STATUS[s] || {lb:s}).lb}`).join(", ");
  const big = L.filter(d => _binTooBig(_withoutId({...d}))), go = L.filter(d => !big.includes(d)), one = L.length === 1, MOST = 9;
  if(!go.length) return toast("These are too large for the Recycle Bin: delete them one by one from their menu", 5000);
  if(!await uiConfirm(`Move ${one ? "this drawing" : `${go.length} drawing${go.length === 1 ? "" : "s"}`} to the Recycle Bin?\n\n${K.slice(0, MOST).map(k => "\u2022 " + nm(k)).join("\n")}${K.length > MOST ? `\n\u2022 and ${K.length - MOST} more` : ""}\n\n${dev ? `${dev.toLocaleString("en-GB")} device${dev === 1 ? "" : "s"}, and the` : "The"} cables and revisions on ${one ? "it" : "them"} go too.${done ? ` Not drafts: ${done}.` : ""} ${one ? "It" : "They"} can be restored for 30 days.${big.length ? `\n\n${big.length} too large for the bin ${big.length === 1 ? "stays" : "stay"}: delete ${big.length === 1 ? "it" : "them"} from the menu of the card.` : ""}`, {okText:one ? "Move to bin" : `Move ${go.length} to bin`, danger:true})) return;
  if(_dwSl !== Q || Q.busy) return; Q.busy = go.length === 1 ? "1 drawing" : `${go.length} drawings`; dwSlSee(); let r = null; try{ r = await dwBinMany(go.map(d => d.id)); } finally { Q.busy = false; }
  if(r && !r.left.length && !big.length) _dwSl = null; else if(r) Q.S = new Set([...Q.S].filter(k => _dwSlIds(k).some(id => r.left.includes(id) || big.some(d => d.id === id))));
  dwSlSee(); if(state.tab === "Drawings") render();
};
// Several drawings to the Recycle Bin, and one Undo for all of them: {done, left: those that stayed}
async function dwBinMany(ids){
  const L = ids.map(id => (state.drawings || []).find(d => d.id === id)).filter(Boolean), gone = [], t = (n, s) => `${n} drawing${n === 1 ? "" : "s"}${s}`;
  const r = await runBulk("drawings-delete", L, async d => { const data = _withoutId(dwClone(d)), out = {}; await bulkMust(fbDelete("drawings", d.id, out)); gone.push({id:d.id, data, tid:out.tid || null}); }, "Moving drawing"); if(!r) return null;
  const left = L.filter(d => !gone.some(g => g.id === d.id)).map(d => d.id);
  if(gone.length){
    const g0 = gone[0]; _undoBuf = {col:"drawings", id:g0.id, data:g0.data, trashId:g0.tid, onUndo:async () => {
      const {db, doc, setDoc, deleteDoc} = window.__fb, q = await runBulk("drawings-delete", gone.slice(1), async g => { await _ackWrite(setDoc(doc(db, "drawings", g.id), g.data)); if(g.tid) try{ await _ackWrite(deleteDoc(doc(db, "trash", g.tid))); }catch(e){ /* the copy stays in the bin, which does no harm */ } }, "Restoring drawing");
      if(typeof _dwBldAgain === "function") _dwBldAgain(); if(state.tab === "Drawings" && !_dwE) render(); return q && q.failed ? ` ${gone.length - q.failed} of ${gone.length}, the others are in the Recycle Bin` : gone.length > 1 ? ` ${t(gone.length, "")}` : "";
    }};
    showUndoBar(left.length ? `${gone.length} of ${L.length} moved to the Recycle Bin` : `${t(gone.length, "")} moved to the Recycle Bin`, gone.length > 1 ? 10000 : 0);
  }
  if(left.length) toast(`\u26A0 ${t(left.length, "")} could not be moved and ${left.length === 1 ? "is" : "are"} still here. Try again`, 5000);
  return {done:gone.length, left};
}
// While it is on, every touch of a card ticks it, also on its floors and its menu. A long press on a card starts it.
(() => {
  const card = t => t && t.closest ? t.closest("#content .dw-card[data-k]") : null; let hold = 0, at = null, held = 0;
  const off = () => { clearTimeout(hold); hold = 0; at = null; };
  document.addEventListener("click", e => { if(held && Date.now() - held < 900){ held = 0; if(card(e.target)){ e.preventDefault(); e.stopPropagation(); } return; } held = 0; if(!_dwSl) return; const c = card(e.target); if(!c) return; e.preventDefault(); e.stopPropagation(); dwSlTap(c.dataset.k); }, true);
  document.addEventListener("keydown", e => { if(!_dwSl || (e.key !== "Enter" && e.key !== " ")) return; const c = card(e.target); if(!c) return; e.preventDefault(); e.stopPropagation(); dwSlTap(c.dataset.k); }, true);
  document.addEventListener("pointerdown", e => { off(); held = 0; const c = card(e.target); if(!c || _dwSl || !e.isPrimary || e.pointerType === "mouse" || e.target.closest("button") || !dwCanEdit()) return; at = [e.clientX, e.clientY]; const k = c.dataset.k; hold = setTimeout(() => { off(); if(_dwSl || !c.isConnected) return; held = Date.now(); try{ if(navigator.vibrate) navigator.vibrate(15); }catch(x){} dwSlStart(k); }, 520); }, {capture:true, passive:true});
  document.addEventListener("pointermove", e => { if(at && Math.hypot(e.clientX - at[0], e.clientY - at[1]) > 9) off(); }, {capture:true, passive:true});
  ["pointerup", "pointercancel", "scroll"].forEach(n => document.addEventListener(n, () => { if(held) held = Date.now(); off(); }, {capture:true, passive:true}));
})();
// v306: add or replace a drawing's plan after it was made. The file picker is
// opened straight from the tap, as phones require.
window.dwPickPlan = function(then){
  const inp = document.createElement("input");
  inp.type = "file"; inp.accept = DW_PLAN_ACCEPT;
  inp.onchange = () => { const f = inp.files && inp.files[0]; if(f) then(f); };
  inp.click();
};
window.dwDelete = async function(id){
  if(!dwCanEdit()) return toast("Needs edit rights");
  const d = (state.drawings || []).find(x => x.id === id); if(!d) return;
  if(!await uiConfirm(`Move "${dwTitleOf(d)}" to the Recycle Bin?\n\nIts devices, cables and revisions go with it. It can be restored for 30 days.`, {okText:"Move to bin"})) return;
  await deleteWithUndo("drawings", id, "Drawing moved to the Recycle Bin");
};
window.dwDuplicate = async function(id){
  if(!dwCanEdit()) return toast("Needs edit rights");
  const d = (state.drawings || []).find(x => x.id === id); if(!d) return;
  const name = await uiPrompt("Title of the copy", dwTitleOf(d) + " (copy)", {title:"Duplicate drawing", okText:"Duplicate"});
  if(name === null) return;
  const c = dwClone(d);
  c.id = dwId("dwg"); c.title = String(name).trim() || dwTitleOf(d) + " (copy)";
  c.sheetNo = ""; c.rev = "0"; c.status = "draft"; c.revs = [];
  // the copy is a new design: links to real devices stay with the original
  (c.items || []).forEach(it => { delete it.dev; });
  delete c.bld; (c.cables || []).forEach(q => { delete q.xf; });                      // v345: a drawing of its own, not a second floor of the building
  c.createdAt = c.updatedAt = dwNow(); c.createdBy = c.updatedBy = dwMe();
  c.sheetNo = await dwAutoNumber(c);
  if(!await fbSave("drawings", c)) return;
  dwStatePut("drawings", c);
  saveToast("Copy created ✓ — the background is shared, nothing was uploaded");
  render();
};
async function dwAutoNumber(d){
  try{ if(typeof generateRefNo === "function") return await generateRefNo("DRAWING", {project:d.project || ""}); }catch(e){}
  return "DWG-" + new Date().getFullYear() + "-T" + Date.now().toString().slice(-5);
}

// v296: put a record just saved into the local list by its id. The live listener
// usually has it there already — Firestore shows a write to this device before
// fbSave() returns — so pushing it again showed every new drawing twice.
function dwStatePut(col, rec){
  const L = state[col] = state[col] || [];
  const i = L.findIndex(x => x && x.id === rec.id);
  if(i >= 0) L[i] = rec; else L.push(rec);
  return rec;
}

// ── New drawing ──
window.dwNewOpen = function(){
  if(!dwCanEdit()) return toast("Creating drawings needs edit rights — ask the admin");
  if(typeof partReady === "function" && !partReady("drawings")){ needPart("drawings").then(ok => { if(ok) dwNewOpen(); }); return; }   // v312
  const projects = (state.projects || []).map(p => p.name).filter(Boolean).sort();
  window._dwNewFile = null;
  // v347: each choice carries its exact name: a project written with two spaces was saved with one, and lost its areas and its client
  dwSheet(`${dwSheetHead("New drawing", "One sheet: a floor, an area or an outdoor site")}
  <div class="dw-body">
    <button type="button" class="tp-go" onclick="dwNewToTpl()"><i aria-hidden="true">\u{1F3E2}</i><span><b>Ready-made plan or building</b><em>Data centre, hospital, factory, offices, telecom, bank… from its length and width, one floor or many</em></span><u aria-hidden="true">›</u></button>
    <button type="button" class="tp-go" onclick="svNew0()"><i aria-hidden="true">\u{1F4F7}</i><span><b>Plan from photos of the site</b><em>Photograph the rooms, label each photo, type the measures you have: the plan is worked out from them</em></span><u aria-hidden="true">›</u></button>
    <label class="dw-lbl">Kind of drawing</label>
    <select id="dwNKind" onchange="dwNewKind(this.value)"><option value="">Plan — a floor, an area or an outdoor site</option><option value="rk">Racks & boxes only — detail sheets, no plan</option><option value="po">Poles only — pole detail sheets, no plan</option></select>
    <label class="dw-lbl">Title <i>*</i></label>
    <input id="dwNTitle" placeholder="e.g. Ground floor — CCTV layout" maxlength="120">
    <div class="dw-2">
      <div><label class="dw-lbl">Drawing number</label><input id="dwNNo" placeholder="Automatic" maxlength="40"></div>
      <div><label class="dw-lbl">Level code</label><input id="dwNLvl" placeholder="e.g. GF, B1, RF" maxlength="8"></div>
    </div>
    <label class="dw-lbl">Project</label>
    <select id="dwNProj" onchange="dwNewAreas()"><option value="">—</option>${projects.map(p => `<option value="${escapeHtml(p)}">${escapeHtml(p)}</option>`).join("")}</select>
    <div class="dw-2">
      <div><label class="dw-lbl">Area</label><select id="dwNArea" onchange="dwNewSites()"><option value="">—</option></select></div>
      <div><label class="dw-lbl">Site</label><select id="dwNSite"><option value="">—</option></select></div>
    </div>
    <label class="dw-lbl">Sheet size</label>
    <select id="dwNPaper">${Object.keys(DW_PAPER).map(p => `<option ${p === "A1" ? "selected" : ""}>${p}</option>`).join("")}</select>
    <div id="dwNBgW"><label class="dw-lbl">Background</label>
    <label class="dw-file"><input type="file" id="dwNFile" accept="${DW_PLAN_ACCEPT}" onchange="dwNewFile(this)">
      <span id="dwNFileLb">Choose a DWG, DXF, ZIP, PDF or picture…</span></label>
    <div class="dw-note">DXF keeps AutoCAD's layers, units and coordinates — what you export back to DXF lands exactly on your drawing. Leave empty for a blank sheet in metres.</div></div>
  </div>
  <div class="dw-ft"><button class="btn btn-secondary" onclick="dwSheetClose()">Cancel</button>
    <button class="btn btn-primary" id="dwNGo" onclick="dwNewCreate()">Create</button></div>`, {sticky:true});
  setTimeout(() => { const e = document.getElementById("dwNTitle"); if(e) e.focus(); }, 60);
};
// v345: to the ready-made plans (68), with what is typed already
window.dwNewToTpl = function(){ const v = {title:_dwVal("dwNTitle"), no:_dwVal("dwNNo"), project:_dwVal("dwNProj"), area:_dwVal("dwNArea"), site:_dwVal("dwNSite")}; if(typeof dwTplOpen === "function") dwTplOpen(v); };
// v309: racks and boxes only — A3 by default, no background, the PDF skips the plan
window.dwNewKind = function(v){
  const rk = v === "rk" || v === "po", pp = document.getElementById("dwNPaper"), bg = document.getElementById("dwNBgW"), t = document.getElementById("dwNTitle");
  if(pp && rk && pp.value === "A1") pp.value = "A3";
  if(bg) bg.style.display = rk ? "none" : "";
  if(t) t.placeholder = v === "po" ? "e.g. CCTV poles — perimeter" : rk ? "e.g. Outdoor boxes — CCTV poles" : "e.g. Ground floor — CCTV layout";
  if(rk){ window._dwNewFile = null; const fi = document.getElementById("dwNFile"); if(fi) fi.value = ""; }
};
window.dwNewFile = function(input){
  const f = input && input.files && input.files[0];
  window._dwNewFile = f || null;
  const lb = document.getElementById("dwNFileLb");
  if(lb) lb.textContent = f ? `${f.name} · ${(f.size / 1048576).toFixed(1)} MB` : "Choose a DWG, DXF, ZIP, PDF or picture…";
};
function _dwProjAreas(name){ const p = (state.projects || []).find(x => x.name === name); return (p && Array.isArray(p.areas)) ? p.areas : []; }
window.dwNewAreas = function(){
  const sel = document.getElementById("dwNArea"); if(!sel) return;
  sel.innerHTML = `<option value="">—</option>` + _dwProjAreas(_dwVal("dwNProj")).map(a => `<option value="${escapeHtml(a.name || "")}">${escapeHtml(a.name || "")}</option>`).join("");
  dwNewSites();
};
window.dwNewSites = function(){
  const sel = document.getElementById("dwNSite"); if(!sel) return;
  const a = _dwProjAreas(_dwVal("dwNProj")).find(x => x.name === _dwVal("dwNArea"));
  sel.innerHTML = `<option value="">—</option>` + ((a && a.sites) || []).map(s => `<option value="${escapeHtml(s.name || "")}">${escapeHtml(s.name || "")}</option>`).join("");
};
window.dwNewCreate = async function(){
  // v296: a second tap while the first is still saving makes no second drawing
  if(window._dwCreating) return;
  window._dwCreating = true;
  const go = document.getElementById("dwNGo"); if(go) go.disabled = true;
  try{ await _dwNewCreate(); }
  finally{ window._dwCreating = false; const g = document.getElementById("dwNGo"); if(g) g.disabled = false; }
};
async function _dwNewCreate(){
  const title = _dwVal("dwNTitle");
  if(!title){ toast("Give the drawing a title"); const e = document.getElementById("dwNTitle"); if(e) e.focus(); return; }
  const kind = _dwVal("dwNKind"), rkOnly = kind === "rk", poOnly = kind === "po", file = rkOnly || poOnly ? null : window._dwNewFile;
  const proj = _dwVal("dwNProj"), p = (state.projects || []).find(x => x.name === proj);
  const d = {
    id:dwId("dwg"), v:1, title, sheetNo:_dwVal("dwNNo"), rev:"0", status:"draft",
    project:proj, client:projClientOf(p), area:_dwVal("dwNArea"), site:_dwVal("dwNSite"),
    lvl:_dwVal("dwNLvl").toUpperCase(), paper:_dwVal("dwNPaper") || "A1", scale:-1, sym:6, txt:2.2, north:0,
    upm:1, units:"m", org:[0, 0], bg:null,         // v342: metres from the start (a plan sets its own): with the import cancelled or failed the blank sheet had no scale
    covStd:"iec2025", covShow:DW_COV_STD.iec2025.def.slice(), covTh:1.6, slack:10, bgMode:"gray",
    items:[], cables:[], zones:[], notes:[], revs:[],
    createdAt:dwNow(), createdBy:dwMe(), updatedAt:dwNow(), updatedBy:dwMe()};
  if(rkOnly) d.rk = 1;
  if(poOnly) d.po = 1;      // v310: poles only
  dwBusy("New drawing", "Creating…");
  if(!d.sheetNo) d.sheetNo = await dwAutoNumber(d);
  const how = await fbSave("drawings", d);
  if(!how){ dwSheetClose(); return; }
  dwStatePut("drawings", d);
  dwSheetClose();
  window._dwNewFile = null;
  if(file){ await dwImportFile(d.id, file); }
  if(typeof dwOpen === "function") dwOpen(d.id);
  render();
}

// ════════════════════════════════════════════════════════════════════════════
//  FIELD MARKS — a technician on site
// ════════════════════════════════════════════════════════════════════════════
async function dwSetMark(did, iid, st, note){
  if(!dwCanView()) return false;
  if(!DW_MARK[st]) st = "planned";
  const id = did + "_" + iid, cur = dwMarkOf(did, iid) || {};
  const hist = (cur.hist || []).concat([{st, by:dwMe(), at:dwNow(), note:note || ""}]).slice(-20);
  const rec = {id, did, iid, st, note:note != null ? String(note) : String(cur.note || ""), ph:cur.ph || [], by:dwMe(), at:dwNow(), hist};
  // v342: this device knows the new mark at once. A note is stored as its box is
  // left, by the very tap that sets the status: the status was then written with
  // the old note, and the note just typed was gone.
  const L = state.drawingMarks = state.drawingMarks || [];
  const i0 = L.findIndex(m => m.id === id), was = i0 >= 0 ? L[i0] : null;
  dwStatePut("drawingMarks", rec);
  const how = await fbSave("drawingMarks", rec);
  if(!how){
    const M = state.drawingMarks || [], i = M.indexOf(rec);
    if(i >= 0){ if(was) M[i] = was; else M.splice(i, 1); }
    return false;
  }
  return true;
}
async function dwAddMarkPhoto(did, iid, file){
  const cur = dwMarkOf(did, iid) || {st:"planned"};
  if((cur.ph || []).length >= 4) { toast("Up to 4 photos per device"); return false; }
  let url;
  try{ url = await compressImage(file, 1280, 0.7); }catch(e){ toast("That picture could not be opened"); return false; }
  try{
    const f = await dwFilePut(url, {did, kind:"photo", enc:"url"});
    // v342: the photo joins the mark as it is now, not as it was before the
    // upload: a status or a second photo set meanwhile was written back
    const m = dwMarkOf(did, iid) || {st:"planned"};
    const rec = {...dwClone(m), id:did + "_" + iid, did, iid, st:m.st || "planned",
      ph:(m.ph || []).concat([{fid:f.fid, parts:f.parts, at:dwNow(), by:dwMe()}]), by:dwMe(), at:dwNow()};
    dwStatePut("drawingMarks", rec);
    if(!await fbSave("drawingMarks", rec)){ if(dwMarkOf(did, iid) === rec) dwStatePut("drawingMarks", {...m, id:rec.id, did, iid}); return false; }
    return true;
  }catch(e){ toast("⚠ Photo not saved — " + ((e && e.message) || "")); return false; }
}
async function dwDelMarkPhoto(did, iid, idx){
  const cur = dwMarkOf(did, iid); if(!cur || !cur.ph || !cur.ph[idx]) return false;
  const ph = cur.ph[idx];
  const rec = {...dwClone(cur), ph:cur.ph.filter((_, i) => i !== idx), by:dwMe(), at:dwNow()};
  if(!await fbSave("drawingMarks", rec)) return false;
  Object.assign(cur, rec);
  dwFileDel(ph.fid, ph.parts);
  return true;
}
// v348: the comment under a photo of a device. Found by the photo's own file, so it
// stays with its picture when another one is added or removed meanwhile.
async function dwSetMarkPhotoCap(did, iid, fid, text){
  const cur = dwMarkOf(did, iid), i = cur ? (cur.ph || []).findIndex(x => x.fid === fid) : -1; if(i < 0) return false;
  const rec = {...dwClone(cur), id:did + "_" + iid, by:dwMe(), at:dwNow()};
  rec.ph[i].caption = String(text || "").slice(0, PH_CAP_MAX);
  dwStatePut("drawingMarks", rec);
  if(!await fbSave("drawingMarks", rec)){ if(dwMarkOf(did, iid) === rec) dwStatePut("drawingMarks", cur); return false; }
  return true;
}
// v355: a copied building keeps the copies of its revisions: they stay while one drawing, or one in the bin, needs them
function dwSnapUsed(fid, but){ const has = d => (d && d.revs || []).some(r => r && r.snap && r.snap.fid === fid); return (state.drawings || []).some(d => d.id !== but && has(d)) || (state.trash || []).some(t => t.origCol === "drawings" && t.origId !== but && has(t.data)); }

// ── v355 · The QR code of a printed sheet ───────────────────────────────────
// ?dwg=<drawing>&rev=<revision printed>&t=<minute of printing>, and &rk=<rack> on the sheet of one rack (v375). A phone's
// camera or the app's scanner opens the drawing itself, and says at the top whether this sheet is still the latest.
function dwQrLink(d, rk){ return location.origin + location.pathname.replace(/index\.html$/, "") + "?dwg=" + encodeURIComponent(d.id) + "&rev=" + encodeURIComponent(d.rev || "0") + "&t=" + Math.floor(Date.now() / 60000).toString(36) + (rk ? "&rk=" + encodeURIComponent(rk) : ""); }
function dwQrRead(t){
  const s = String(t || ""), g = k => { const m = new RegExp("[?&]" + k + "=([^&#\\s]+)").exec(s); if(!m) return ""; try{ return decodeURIComponent(m[1]); }catch(e){ return m[1]; } }, id = g("dwg"); if(!id) return null;
  const n = parseInt(g("t"), 36); return {id, rev:g("rev") || "0", at:n > 0 && n < 1e8 ? n * 60000 : 0, rk:g("rk")};
}
// {st: "gone" | "old" | "same" | "changed", d, last}
function dwQrVerdict(q){
  const d = (state.drawings || []).find(x => x.id === q.id); if(!d) return {st:"gone"}; const last = (d.revs || [])[(d.revs || []).length - 1] || null;
  if(String(d.rev || "0") !== String(q.rev || "0")) return {st:"old", d, last}; return {st:q.at && d.updatedAt && new Date(d.updatedAt).getTime() > q.at + 60000 ? "changed" : "same", d, last};
}
// v375: what the sheet is worth, in two lines for the strip: {c: its colour, b, t}
function dwQrSays(v, q){
  const d = v.d, cur = d.rev || "0", r = v.last && v.last.r === cur ? v.last : null, day = q.at ? "made " + fmtDate(new Date(q.at - new Date(q.at).getTimezoneOffset() * 60000).toISOString().slice(0, 10)) : "";
  const tail = L => L.concat(q.rk && !(d.items || []).some(x => x.id === q.rk) ? ["its rack is no longer in the drawing"] : [], day).filter(Boolean).join(" \u00B7 ");
  if(v.st === "old") return {c:"bad", b:`This sheet is out of date: it is Rev\u00A0${q.rev}`, t:tail([`Work from what is open here: Rev\u00A0${cur}${r && r.d ? `, issued ${fmtDate(r.d)}` : ""}${r && r.desc ? `, ${r.desc}` : ""}`])};
  if(v.st === "changed") return {c:"mid", b:"The drawing was changed after this sheet was made", t:tail([`Changed ${d.updatedBy ? `by ${d.updatedBy}, ` : ""}${new Date(d.updatedAt).toLocaleString("en-GB", {day:"2-digit", month:"short", hour:"2-digit", minute:"2-digit"})}. Still Rev\u00A0${cur}`])};
  return {c:"ok", b:`This sheet is the latest: Rev\u00A0${cur}`, t:tail([d.project || "", r && r.desc])};
}
// The strip on top of everything: what is being waited for, then what the sheet is worth. S: {c, b, t, prj, ms}; without it the strip goes
function dwQrStrip(S){
  let e = document.getElementById("dwQrB"); clearTimeout(window._dwQrT); if(!S){ if(e) e.remove(); return; } if(S.ms) window._dwQrT = setTimeout(() => dwQrStrip(), S.ms);
  if(e && e._s === S.c + S.b + (S.t || "")) return; if(!e){ e = document.createElement("div"); e.id = "dwQrB"; e.setAttribute("role", "status"); document.body.appendChild(e); }
  const E = escapeHtml; e._s = S.c + S.b + (S.t || ""); e.className = "dw-qrb " + S.c;
  e.innerHTML = `<i>${S.c === "ok" ? "\u2713" : S.c === "wait" ? `<span class="dw-spin"></span>` : "!"}</i><div><b>${E(S.b)}</b>${S.t ? `<span>${E(S.t)}</span>` : ""}</div>${S.prj ? `<button type="button" onclick="openProfile('project',${jsArg(S.prj)})">Project</button>` : ""}<button type="button" class="x" aria-label="Close" onclick="dwQrDrop()">\u2715</button>`;
}
// Closed by hand while the drawing is still on its way: it is not opened any more
function dwQrDrop(){ const q = window._pendingDwg; if(q){ clearTimeout(q.w); window._pendingDwg = null; linkKeep("dwg"); } dwQrStrip(); }
function dwQrNo(b, t){ dwSheet(`${dwSheetHead("Drawing code")}<div class="dw-body"><div class="lv-qv bad"><b>${escapeHtml(b)}</b><span>${escapeHtml(t)}</span></div></div><div class="dw-ft"><button class="btn btn-primary" onclick="dwSheetClose()">OK</button></div>`); }
// A code has been read: from the address (01, link) or by the app's scanner (05)
function dwQrTake(q, link){ if(window._pendingDwg) clearTimeout(window._pendingDwg.w); q.link = link ? 1 : 0; q.since = q.ask = 0; window._pendingDwg = q; linkKeep("dwg", {id:q.id, rev:q.rev, at:q.at, rk:q.rk || ""}); dwQrPending(); }
// Until someone is signed in and the drawing has arrived. The server is asked for this one drawing by itself: a long list may
// need a while on a phone, and only the server can say that a drawing is not there any more.
function dwQrPending(){
  const q = window._pendingDwg; if(!q || q.go) return; clearTimeout(q.w); const again = ms => { q.w = setTimeout(dwQrPending, ms); }, rt = document.getElementById("root"), blk = rt && rt.querySelector(".login-bg");
  if(!state.user || !state.profile || !state.initialized){ if(blk && !document.getElementById("loginForm")) dwQrStrip(); else dwQrStrip(blk ? {c:"wait", b:"Sign in to open the drawing on this sheet"} : {c:"wait", b:"Opening the drawing on this sheet\u2026"}); again(500); return; }
  const end = () => { window._pendingDwg = null; linkKeep("dwg"); dwQrStrip(); };
  if(!dwCanView() || q.no){ end(); dwQrNo("This drawing is not part of your access", "Ask an admin to give you Drawings: Users, then Permissions."); return; }
  if((state.drawings || []).some(d => d.id === q.id)){ q.go = 1; dwQrOpen(q); return; }
  if(q.gone){ end(); dwQrNo("Do not work from this sheet", "Its drawing is not in Gir\u00eak any more. It may have been deleted."); return; }
  const now = Date.now(); if(!q.since) q.since = now;
  if(q.got && now - q.got.t > 1500){ state.drawings = (state.drawings || []).concat(q.got.d); dwQrPending(); return; }
  if(!q.got && now - (q.ask || 0) > 10000){ q.ask = now; _dwQrAsk(q); }
  dwQrStrip(now - q.since > 12000 ? {c:"wait", b:"Still waiting for the drawing on this sheet", t:navigator.onLine === false ? "There is no internet connection. It opens as soon as there is one" : "The connection is slow. It opens as soon as it arrives"} : {c:"wait", b:"Opening the drawing on this sheet\u2026"}); again(700);
}
async function _dwQrAsk(q){
  try{ const f = window.__fb || {}; if(!f.getDoc || !f.doc) return; const s = await f.getDoc(f.doc(f.db, "drawings", q.id)); if(s.exists()) q.got = {t:Date.now(), d:{id:s.id, ...s.data()}}; else if(!(s.metadata && s.metadata.fromCache)) q.gone = 1; }
  catch(e){ if(/permission|insufficient/i.test(String(e && (e.code || e.message)))) q.no = 1; }
}
// The drawing itself, at the rack when the sheet is about one. Behind it, for a link, the drawings of its project
async function dwQrOpen(q){
  const v = dwQrVerdict(q), d = v.d, ed = () => typeof _dwE !== "undefined" && _dwE && _dwE.id === q.id ? _dwE : null; let ok = !!d, bad = 0;
  if(ok && typeof needPart === "function" && !await needPart("drawings")){ q.go = 0; dwQrStrip({c:"bad", b:"The drawing tools could not be loaded", t:"Check the connection, then open the app again: the drawing opens by itself"}); clearTimeout(q.w); window._pendingDwg = null; return; }      // the link stays on the device
  if(ok) try{
    if(q.link && !(typeof _dwE !== "undefined" && _dwE) && getTabs().includes("Drawings")){ window._profile = null; Object.assign(window._dwF, {q:"", sys:"", st:"", project:d.project || ""}); if(state.tab === "Drawings") renderTab(); else switchTab("Drawings"); }
    const rk = q.rk && (d.items || []).some(x => x.id === q.rk) ? q.rk : ""; await dwOpen(d.id, rk ? {focus:rk} : {}); ok = !!ed();
    if(ok && rk && typeof dwRackOpen === "function") dwRackOpen(rk);
  }catch(e){ console.warn("sheet code", e); ok = !!ed(); bad = 1; }
  if(window._pendingDwg === q) window._pendingDwg = null;
  if(!ok){ linkKeep("dwg"); dwQrStrip(bad ? {c:"bad", b:"The drawing could not be opened", t:"Open it from the Drawings list"} : null); return; }      // another drawing with unsaved work was open, and stays open
  ed().qr = 1; linkKeep("dwg", {id:q.id, rev:q.rev, at:q.at, rk:q.rk || ""}, 600000);      // an update asked for now starts the app again: back to this drawing. Closing it forgets the link (28)
  const S = dwQrSays(v, q); if((state.projects || []).some(p => String(p.name).trim() === String(d.project || "").trim())) S.prj = d.project; if(S.c === "ok") S.ms = 9000; dwQrStrip(S);
}
function dwQrShow(q){ dwQrTake(q); }
// A notice about a handover note opens its drawing at the pin (09)
async function dwNoteFromNotif(ref){
  const [did, iid] = String(ref || "").split("|"); if(!(state.drawings || []).some(d => d.id === did)) return toast("That drawing is not on this device, or it was deleted"); await dwOpen(did);
  for(let i = 0; i < 40 && !(typeof _dwE !== "undefined" && _dwE && _dwE.id === did && window.dwPnGo); i++) await new Promise(r => setTimeout(r, 150)); if(typeof _dwE !== "undefined" && _dwE && _dwE.id === did && window.dwPnGo) window.dwPnGo(iid);
}
Object.assign(window, {dwSnapUsed, dwQrLink, dwQrRead, dwQrVerdict, dwQrSays, dwQrStrip, dwQrDrop, dwQrTake, dwQrShow, dwQrPending, dwQrOpen, dwNoteFromNotif});

// A drawing that leaves the Recycle Bin for good takes its files with it.
async function dwAfterPurge(t){
  try{
    if(typeof trashFilesPurge === "function") await trashFilesPurge(t);      // v342: a guide's pages, a QHSE record's attachments
    if(!t || t.origCol !== "drawings" || !t.data) return;
    const d = t.data, did = t.origId;
    // v370: nor when this very drawing is in use again (a phone that was offline saved it back, a
    // restored backup): its old bin copy, purged after 30 days, took the plan of the living drawing
    if(d.bg && d.bg.fid && !dwFileInUse(d.bg.fid)) await dwFileDel(d.bg.fid, d.bg.parts);
    if((state.drawings || []).some(x => x.id === did)) return;     // restored meanwhile
    for(const r of d.revs || []) if(r && r.snap && r.snap.fid && !dwSnapUsed(r.snap.fid, did)) await dwFileDel(r.snap.fid, r.snap.parts);      // v355: the copies kept with its revisions
    const fb = window.__fb;
    for(const m of (state.drawingMarks || []).filter(x => x.did === did)){
      for(const p of (m.ph || [])) await dwFileDel(p.fid, p.parts);
      try{ await _ackWrite(fb.deleteDoc(fb.doc(fb.db, "drawingMarks", m.id))); }catch(e){}
    }
  }catch(e){ console.warn("drawing purge:", e); }
}

// ════════════════════════════════════════════════════════════════════════════
//  LINKS — Assets, requests and profiles point at the drawing
// ════════════════════════════════════════════════════════════════════════════
function dwPlacementsOfDevice(dev){
  const out = [];
  if(!dev || !dwCanView()) return out;
  (state.drawings || []).forEach(d => (d.items || []).forEach(it => { if(it.dev && it.dev === dev.id) out.push({d, it}); }));
  return out;
}
// A request or work entry names its device by serial ("SN") or "id:<id>".
function dwDeviceOfRef(ref){
  const s = String(ref || "").trim();
  if(!s) return null;
  const L = state.devices || [];
  return s.indexOf("id:") === 0 ? (L.find(d => String(d.id) === s.slice(3)) || null) : (L.find(d => String(d.serialNumber || "") === s) || null);
}
function dwDeviceChip(ref){
  try{
    const dev = typeof ref === "object" ? ref : dwDeviceOfRef(ref);
    const at = dwPlacementsOfDevice(dev);
    if(!at.length) return "";
    const a = at[0];
    return `<button type="button" class="dw-onchip" onclick="event.stopPropagation();dwOpen(${jsArg(a.d.id)},{focus:${jsArg(a.it.id)}})" title="${escapeHtml(dwTitleOf(a.d))}">\u{1F4D0} ${escapeHtml(a.it.tag || "On drawing")}${at.length > 1 ? ` +${at.length - 1}` : ""}</button>`;
  }catch(e){ return ""; }
}
// For the device profile: every drawing the device is on.
function dwDeviceBlockHTML(devId){
  try{
    const dev = (state.devices || []).find(d => String(d.id) === String(devId));
    const at = dwPlacementsOfDevice(dev);
    if(!at.length) return "";
    return `<div class="pf-block"><div class="pf-bh">\u{1F4D0} On drawings</div>
      ${at.map(a => `<div class="pf-row" style="cursor:pointer" onclick="dwOpen(${jsArg(a.d.id)},{focus:${jsArg(a.it.id)}})">
        <div><div style="font-weight:700">${escapeHtml(a.it.tag || "")} · ${escapeHtml(dwTitleOf(a.d))}</div>
        <div style="font-size:11px;color:var(--muted)">${escapeHtml(a.d.sheetNo || "")} · ${escapeHtml(DW_MARK[dwStatusOf(a.d.id, a.it.id)].lb)}</div></div>
        <span style="color:var(--info-ink);font-weight:700">Open ›</span></div>`).join("")}</div>`;
  }catch(e){ return ""; }
}

Object.assign(window, {DW_SYS, DW_SYS_ORDER, DW_KINDS, DW_CABLES, DW_IEC2025, DW_DORI, DW_COV_STD, DW_PAPER, DW_UNITS, DW_MARK, DW_STATUS,
  dwCanEdit, dwCanView, subscribeDrawings, renderDrawings, dwFilePut, dwFileGet, dwFileDel, dwBgLoad, dwParseDXF, _dwDxfPairs, _dwDxfVals, _dwDxfCore,
  dwBgEncode, dwBgDecode, dwCoverage, dwCovDist, dwItemPrims, dwCablePrims, dwZonePrims, dwNotePrims, dwCovPrims, dwCableLen,
  dwProgress, dwSetMark, dwAddMarkPhoto, dwDelMarkPhoto, dwSetMarkPhotoCap, dwAfterPurge, dwPlacementsOfDevice, dwDeviceChip, dwDeviceBlockHTML,
  dwImportFile, dwApplyBg, dwSheet, dwSheetClose, dwNextTag, dwAci, dwGzip, dwGunzip});
