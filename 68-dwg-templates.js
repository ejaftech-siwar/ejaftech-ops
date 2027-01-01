// ════════════════════════════════════════════════════════════════════════════
//  68 · READY-MADE PLANS (v345)
//  Pick a kind of building, type its length and width, and the plan is drawn:
//  walls, doors, windows, rooms with their names and numbers, columns on their
//  grid, stairs, lifts, shafts and light wells, dimensions and furniture.
//  The same engine draws one floor or a whole building: basements, ground
//  floor, upper floors and the roof, with the stairs, lifts, shafts, light
//  wells and columns in the same place on every floor.
//
//  Nothing here is a block: a template writes the very same walls, openings,
//  rooms, columns and objects the Build tools draw (30-dwg-arch.js), so every
//  line can be moved, changed or deleted like one drawn by hand.
//
//  How a floor is made
//    1. a layout: rectangles that tile the footprint. Rooms stand in strips
//       along one or more corridors; the core (stairs, lifts, shafts, toilets,
//       light wells) keeps its place on every floor.
//    2. the walls are read from the edges between the rectangles, so walls
//       always meet and every room is closed.
//    3. doors go on the longest edge a room shares with its corridor, windows
//       on the edges it shares with the outside or with a light well; both
//       keep clear of columns and of the walls that join there.
//  Sizes are usual ones, for a first plan to work from: the architect, the
//  structural engineer and the local code decide the real building.
//
//  The layout works in u (along the corridors) and v (across them), in metres,
//  and is turned a quarter when the building is much deeper than it is long.
// ════════════════════════════════════════════════════════════════════════════

// ── Kinds of room ────────────────────────────────────────────────────────────
// c tint · cl false ceiling · win windows [width, height, sill] · dr door
// [style, width] · open part of the circulation (no walls between two such) ·
// pass a big space other rooms may open to · wt the walls round it · fx how it
// is furnished · void no floor in it · fr fire rating of its doors
const _TPK = {
  cor:  {c:"",        open:1, cl:"tile", win:[1.5, 1.5, 0.9]},
  lob:  {c:"#DFF2E1", open:1, cl:"gyp",  glass:1, fx:"lob"},
  llob: {c:"#EAF3D9", open:1, cl:"gyp",  win:[1.5, 1.5, 0.9]},
  off:  {c:"#DCEBFA", cl:"tile", win:[1.8, 1.6, 0.9], fx:"off"},
  opn:  {c:"#DCEBFA", cl:"tile", win:[2.1, 1.6, 0.9], fx:"opn", dr:["double", 1.6], pass:1},
  mgr:  {c:"#E6E0F5", cl:"gyp",  win:[2.1, 1.6, 0.9], fx:"mgr"},
  meet: {c:"#E6E0F5", cl:"gyp",  win:[2.1, 1.6, 0.9], fx:"meet", front:"glass"},
  shop: {c:"#DFF2E1", cl:"gyp",  glass:1, fx:"shop", dr:["double", 1.6], pass:1},
  wait: {c:"#DFF2E1", cl:"tile", win:[1.8, 1.6, 0.9], fx:"wait", dr:["open", 1.8], pass:1},
  wcm:  {c:"#D6F1F4", cl:"gyp",  win:[0.6, 0.6, 1.9], fx:"wcm", wt:"int"},
  wcf:  {c:"#D6F1F4", cl:"gyp",  win:[0.6, 0.6, 1.9], fx:"wcf", wt:"int"},
  bath: {c:"#D6F1F4", cl:"gyp",  win:[0.6, 0.6, 1.9], fx:"bath", wt:"int", dr:["single", 0.8]},
  pan:  {c:"#FBE2DA", cl:"tile", win:[1.5, 1.2, 1.1], fx:"pan"},
  cant: {c:"#FBE2DA", cl:"tile", win:[1.8, 1.6, 0.9], fx:"cant", dr:["double", 1.6]},
  sto:  {c:"#EAF3D9", fx:"sto", wt:"int"},
  chg:  {c:"#D6F1F4", cl:"tile", fx:"chg", wt:"int"},
  elv:  {c:"#FFF1CC", cl:"", wt:"int", fr:"60"},
  srv:  {c:"#FFF1CC", cl:"tile", wt:"int", fr:"60", dr:["double", 1.6], fx:"srv"},
  tec:  {c:"#FFF1CC", wt:"int", fr:"60", dr:["double", 1.8]},
  sec:  {c:"#FADDE8", cl:"tile", win:[1.2, 1.2, 1.1], fx:"noc", wt:"int"},
  noc:  {c:"#FADDE8", cl:"tile", win:[1.8, 1.6, 0.9], fx:"noc", wt:"int", dr:["double", 1.6]},
  dh:   {c:"#DCEBFA", cl:"tile", wt:"int", fr:"120", dr:["double", 2.0], fx:"dh", pass:1},
  crac: {c:"#D6F1F4", wt:"int", dr:["double", 1.6], fx:"crac"},
  hall: {c:"#F7F7F3", pass:1, dr:["double", 2.0], wt:"sand", hall:1},
  vlt:  {c:"#FFF1CC", wt:"conc4", dr:["single", 1.0], fr:"120", fx:"sto"},
  clin: {c:"#DCEBFA", cl:"tile", win:[1.5, 1.5, 0.9], fx:"clin", wt:"int"},
  ward: {c:"#DCEBFA", cl:"tile", win:[1.8, 1.6, 0.7], fx:"ward", wt:"int", dr:["single", 1.2]},
  icu:  {c:"#FADDE8", cl:"tile", win:[1.8, 1.2, 1.1], fx:"icu", wt:"int", dr:["double", 1.8]},
  ot:   {c:"#FADDE8", cl:"gyp",  fx:"ot", wt:"int", dr:["slide", 1.8]},
  xray: {c:"#FFF1CC", cl:"tile", fx:"xray", wt:"conc", dr:["single", 1.2]},
  lab:  {c:"#E6E0F5", cl:"tile", win:[1.8, 1.2, 1.1], fx:"lab", wt:"int", dr:["single", 1.2]},
  nur:  {c:"#DFF2E1", cl:"tile", win:[1.5, 1.5, 0.9], fx:"nur", dr:["open", 2.0]},
  trn:  {c:"#E6E0F5", cl:"tile", win:[2.1, 1.6, 0.9], fx:"trn", dr:["double", 1.6]},
  liv:  {c:"#DFF2E1", win:[2.1, 1.5, 0.9], fx:"liv", pass:1},
  bed:  {c:"#DCEBFA", win:[1.5, 1.4, 0.9], fx:"bed"},
  kit:  {c:"#FBE2DA", win:[1.2, 1.1, 1.1], fx:"kit", wt:"int"},
  stair:{c:"",        wt:"conc", win:[1.2, 1.2, 1.2], fr:"60", stair:1, noC:1},
  lift: {c:"",        wt:"conc", lift:1, noC:1},
  shaft:{c:"",        wt:"int", void:"shaft", dr:["single", 0.7], noC:1},
  well: {c:"",        wt:"ext2", void:"well", noC:1},
  park: {c:"",        open:1},
  ramp: {c:"",        wt:"conc", ramp:1, noC:1},
  roof: {c:"",        open:1, roof:1, pass:1}
};
const _tpN = (v, def, lo, hi) => { const n = Number(v); return Math.max(lo, Math.min(hi, v === "" || v == null || !isFinite(n) ? def : n)); };
const _tpR = v => Math.round(v * 1000) / 1000;
const _tpC = v => Math.round(v * 100) / 100;

// ── The kinds of building ────────────────────────────────────────────────────
// L, W: a usual size, offered first. mL, mW: the smallest that still works.
// nb, nf: basements and floors above ground. hG/hT/hB: floor to floor (m).
// cw corridor · D depth of the rooms aimed at · bay column spacing aimed at.
const DW_TPL = {
  dc:    {lb:"Data centre",      ic:"\u{1F5A5}", d:"Data halls with rack rows, cooling galleries, UPS and battery rooms A and B, LV rooms, generators, meet-me room, NOC, staging and a secured entrance",
          L:48, W:32, nb:0, nf:1, hG:5.0, hT:5.0, hB:4.0, cw:2.4, D:6.5, bay:7.2, mL:9, mW:6, plan:"dc", rk:1},
  hosp:  {lb:"Hospital",         ic:"\u{1F3E5}", d:"Emergency, clinics, imaging, laboratory and pharmacy on the ground floor, operating theatres and ICU above, then wards with a bathroom in each room",
          L:54, W:34, nb:1, nf:4, hG:4.5, hT:4.2, hB:4.0, cw:2.7, D:7.2, bay:7.8, mL:14, mW:9, plan:"strip", lifts:1},
  fact:  {lb:"Factory",          ic:"\u{1F3ED}", d:"Production hall with a steel roof, raw materials and finished goods stores, workshop, electrical and compressor rooms, and an office block along the front",
          L:60, W:36, nb:0, nf:1, hG:4.0, hT:3.6, hB:3.6, cw:2.0, D:6.0, bay:6.0, mL:14, mW:10, noB:1, xF:6, plan:"hall", hall:8},
  off:   {lb:"Offices",          ic:"\u{1F3E2}", d:"Lobby and reception, closed and open offices, meeting rooms, pantry, server and ELV rooms on every floor",
          L:36, W:18, nb:1, nf:4, hG:4.2, hT:3.6, hB:3.4, cw:1.8, D:7.0, bay:7.2, mL:9, mW:7, plan:"strip"},
  tel:   {lb:"Telecom company",  ic:"\u{1F4E1}", d:"Customer service hall, switch room, transmission, power and battery rooms, NOC, and office floors above",
          L:40, W:20, nb:1, nf:4, hG:4.2, hT:3.9, hB:3.6, cw:2.0, D:7.5, bay:7.2, mL:10, mW:8, plan:"strip"},
  bank:  {lb:"Bank",             ic:"\u{1F3E6}", d:"Banking hall with tellers, ATM lobby, vault, cash and counting rooms, CCTV and security room, and offices above",
          L:30, W:20, nb:1, nf:3, hG:4.5, hT:3.6, hB:3.6, cw:1.8, D:7.0, bay:6.0, mL:11, mW:9, plan:"strip"},
  apt:   {lb:"Apartments",       ic:"\u{1F3E0}", d:"Flats with a living room, kitchen, bedrooms and bathrooms on both sides of the stairs; light wells for the inner rooms",
          L:28, W:22, nb:1, nf:5, hG:3.4, hT:3.2, hB:3.2, cw:1.8, D:9.5, bay:5.0, mL:12, mW:9, plan:"strip"},
  wh:    {lb:"Warehouse",        ic:"\u{1F4E6}", d:"One hall with a steel roof and loading doors, a small office, a store and an electrical room",
          L:48, W:24, nb:0, nf:1, hG:4.0, hT:3.6, hB:3.6, cw:1.8, D:4.5, bay:6.0, mL:8, mW:6, one:1, noB:1, plan:"hall", hall:8},
  shel:  {lb:"Equipment room / shelter", ic:"\u{1F4F6}", d:"A small technical building: equipment room, power and battery room and a lobby",
          L:9, W:5, nb:0, nf:1, hG:3.4, hT:3.2, hB:3.2, cw:1.4, D:4, bay:5.0, mL:2.4, mW:2, xL:30, xW:12, one:1, noB:1, plan:"small", rk:1},
  // v380: its rooms stand side by side as one asks for them, and their sizes make the length and the width (143)
  suite: {lb:"Building with data centres", ic:"\u{1F5C4}", d:"As many data centres and power rooms on the ground floor as you ask for, side by side, each with its own size, height, doors, racks, boards and gas, and office floors above if there are any",
          L:22, W:7.5, nb:0, nf:1, hG:4.5, hT:3.6, hB:3.6, cw:1.8, D:7.0, bay:7.2, mL:3, mW:3, noB:1, xF:20, plan:"suite", rk:1},
  shell: {lb:"Empty building",   ic:"\u{1F3D7}", d:"Outside walls, columns, stairs, lifts, shafts and toilets only: the floor is left open to divide as you like",
          L:36, W:20, nb:0, nf:4, hG:4.2, hT:3.6, hB:3.4, cw:1.8, D:7.0, bay:7.2, mL:6, mW:5, plan:"shell"}
};
const DW_TPL_ORDER = ["suite", "dc", "hosp", "fact", "off", "tel", "bank", "apt", "wh", "shel", "shell"];

// One room of a programme: name, kind, width along the corridor (or area),
// smallest width, and where it likes to be: f front, b back, i inside (no
// outside wall), e at an end, m near the middle.
const _tpI = (n, k, w, o) => Object.assign({n, k, w}, o || {});
const _tpA = (n, k, a, o) => Object.assign({n, k, ar:a}, o || {});

// ── Programmes: what each floor of a strip building holds ────────────────────
// Answers {must, fill, dark, end}: rooms placed once, then rooms repeated in
// what is left, on the outside strips and on the inside ones.
function _tpProg(c, f){
  const o = c.o, ty = o.ty, i = f.i, top = i === c.nf - 1 && c.nf > 1, one = c.nf === 1;
  const offFill = [_tpI("Open office", "opn", 10.8, {min:6}), _tpI("Office", "off", 3.6, {min:2.6}), _tpI("Office", "off", 3.6, {min:2.6}), _tpI("Meeting room", "meet", 5.4, {min:3.4}), _tpI("Office", "off", 3.6, {min:2.6})];
  const offDark = [_tpI("Store", "sto", 3.6, {min:1.8}), _tpI("Archive", "sto", 4.5, {min:1.8}), _tpI("Printing room", "sto", 3.0, {min:1.8}), _tpI("Meeting room", "meet", 5.4, {min:3.4})];
  if(i < 0){                                                         // a basement of rooms (no car park)
    const must = [_tpI("Electrical room", "tec", 4.8, {min:2.6}), _tpI("Pump room", "tec", 4.2, {min:2.6}), _tpI("Water tank", "tec", 5.4, {min:2.6}), _tpI("ELV room", "elv", 3.0, {min:2, at:"m"}), _tpI("Generator room", "tec", 5.4, {min:3.6, at:"e"})];
    if(ty === "hosp") must.push(_tpI("Kitchen", "pan", 9, {min:4}), _tpI("Laundry", "tec", 7.2, {min:3.6}), _tpI("Medical gas", "tec", 4.5, {min:2.6}), _tpI("Mortuary", "tec", 4.8, {min:3}), _tpI("Sterilisation (CSSD)", "lab", 7.2, {min:3.6}));
    if(ty === "bank") must.unshift(_tpI("Main vault", "vlt", 5.4, {min:3, at:"i"}), _tpI("Archive", "sto", 7.2, {min:3}));
    if(ty === "tel") must.unshift(_tpI("Battery room", "tec", 6, {min:3}), _tpI("Cable vault", "tec", 6, {min:3}));
    return {must, fill:[_tpI("Store", "sto", 5.4, {min:2}), _tpI("Workshop", "tec", 6, {min:3}), _tpI("Archive", "sto", 5.4, {min:2})], dark:[_tpI("Store", "sto", 4.5, {min:1.8})]};
  }
  if(ty === "off"){
    if(i === 0) return {must:[_tpI("Security", "sec", 3.0, {min:2.2, at:"m"}), _tpI("Server room", "srv", 4.8, {min:2.8, at:"i"}), _tpI("Electrical room", "tec", 3.6, {min:2.2, at:"i"}), _tpI("Meeting room", "meet", 5.4, {min:3.4, at:"f"}), _tpI("Café", "cant", 7.2, {min:4, at:"e"})], fill:offFill, dark:offDark};
    if(top) return {must:[_tpI("Director", "mgr", 6, {min:3.6, at:"e"}), _tpI("Board room", "meet", 8, {min:4.5, at:"f"}), _tpI("Secretary", "off", 3.6, {min:2.6, at:"e"}), _tpI("ELV room", "elv", 2.4, {min:1.6, at:"i"}), _tpI("Pantry", "pan", 3.0, {min:2, at:"m"})], fill:offFill, dark:offDark};
    return {must:[_tpI("ELV room", "elv", 2.4, {min:1.6, at:"i"}), _tpI("Pantry", "pan", 3.0, {min:2, at:"m"}), _tpI("Manager", "mgr", 5.0, {min:3.2, at:"e"}), _tpI("Meeting room", "meet", 5.4, {min:3.4, at:"f"})], fill:offFill, dark:offDark};
  }
  if(ty === "tel"){
    if(i === 0) return {hall:{n:"Customer service hall", k:"shop", w:0.45, sub:"shop"},
      must:[_tpI("Security", "sec", 3.0, {min:2.2, at:"m"}), _tpI("Cash office", "off", 3.0, {min:2.4, at:"f"}), _tpI("Server room", "srv", 4.8, {min:2.8, at:"i"}), _tpI("Electrical room", "tec", 3.6, {min:2.2, at:"i"}), _tpI("Store (devices, SIM)", "sto", 4.2, {min:2.2, at:"b"})], fill:offFill, dark:offDark};
    if(i === 1 || one) return {must:[_tpA("Switch room", "srv", 90, {min:5, at:"b"}), _tpI("Transmission room", "srv", 7.2, {min:3.6, at:"b"}), _tpI("Power room", "tec", 6, {min:3, at:"b"}), _tpI("Battery room", "tec", 4.8, {min:2.6, at:"b"}), _tpI("NOC", "noc", 9.6, {min:4.5, at:"f"}), _tpI("ODF / MDF room", "srv", 4.8, {min:2.6, at:"i"}), _tpI("Gas cylinders", "tec", 2.4, {min:1.6, at:"i"})],
      fill:[_tpI("Engineers", "opn", 9, {min:5}), _tpI("Office", "off", 3.6, {min:2.6}), _tpI("Office", "off", 3.6, {min:2.6})], dark:offDark};
    return {must:[_tpI("ELV room", "elv", 2.4, {min:1.6, at:"i"}), _tpI("Pantry", "pan", 3.0, {min:2, at:"m"}), _tpI(top ? "Director" : "Manager", "mgr", 5.4, {min:3.2, at:"e"}), _tpI("Training room", "trn", 8.4, {min:5, at:"f"})], fill:offFill, dark:offDark};
  }
  if(ty === "bank"){
    if(i === 0) return {hall:{n:"Banking hall", k:"shop", w:0.5, sub:"bank"},
      must:[_tpI("Branch manager", "mgr", 4.2, {min:3, at:"f"}), _tpI("Vault", "vlt", 4.2, {min:2.6, at:"b"}), _tpI("CCTV & security", "sec", 3.6, {min:2.4, at:"b"}), _tpI("Cash counting", "off", 3.6, {min:2.4, at:"b"}), _tpI("Server room", "srv", 3.6, {min:2.4, at:"b"}), _tpI("Electrical room", "tec", 3, {min:2, at:"b"}), _tpI("Safe deposit boxes", "vlt", 4.2, {min:2.6, at:"b"})], fill:[_tpI("Customer adviser", "off", 3.6, {min:2.6}), _tpI("Back office", "opn", 7.2, {min:4})], dark:offDark};
    return {must:[_tpI("ELV room", "elv", 2.4, {min:1.6, at:"i"}), _tpI("Pantry", "pan", 3.0, {min:2, at:"m"}), _tpI(top ? "General manager" : "Manager", "mgr", 5.4, {min:3.2, at:"e"}), _tpI("Meeting room", "meet", 5.4, {min:3.4, at:"f"}), _tpI("Archive", "sto", 4.2, {min:2.2, at:"i"})],
      fill:[_tpI(i === 1 ? "Credit & loans" : "Open office", "opn", 9, {min:5}), _tpI("Office", "off", 3.6, {min:2.6}), _tpI("Office", "off", 3.6, {min:2.6})], dark:offDark};
  }
  if(ty === "hosp"){
    const wardFill = [_tpI("Patient room", "ward", 3.9, {min:3.4, sub:"ensuite"})], wardDark = [_tpI("Equipment store", "sto", 3.6, {min:1.8}), _tpI("Medicine room", "sto", 3.0, {min:1.8}), _tpI("Staff room", "pan", 4.2, {min:2.4}), _tpI("Linen", "sto", 2.7, {min:1.6}), _tpI("Consultation", "clin", 3.6, {min:2.6}), _tpI("Seminar room", "meet", 5.4, {min:3.4})];
    if(i === 0) return {must:[_tpA("Emergency", "icu", 75, {min:5, at:"f", ext:1}), _tpI("Triage", "clin", 3.3, {min:2.6, at:"f"}), _tpI("Waiting", "wait", 6, {min:3.6, at:"f"}), _tpI("X-ray", "xray", 5.0, {min:3.6, at:"b"}), _tpI("CT scan", "xray", 6.0, {min:4, at:"b"}), _tpI("Ultrasound", "clin", 3.3, {min:2.6, at:"b"}), _tpI("Laboratory", "lab", 7.5, {min:4, at:"b"}), _tpI("Pharmacy", "lab", 5.4, {min:3, at:"f"}), _tpI("Registration", "off", 4.2, {min:2.6, at:"m"}), _tpI("Security", "sec", 2.7, {min:2.2, at:"m"}), _tpI("Server room", "srv", 4.2, {min:2.6, at:"i"}), _tpI("Electrical room", "tec", 3.3, {min:2.2, at:"i"})],
      fill:one ? [_tpI("Clinic", "clin", 3.6, {min:2.8}), wardFill[0]] : [_tpI("Clinic", "clin", 3.6, {min:2.8})], dark:[_tpI("Medical records", "sto", 4.8, {min:1.8}), _tpI("Staff room", "pan", 4.2, {min:2.4}), _tpI("Clean utility", "sto", 3.0, {min:1.8}), _tpI("Consultation", "clin", 3.6, {min:2.6}), _tpI("Store", "sto", 3.6, {min:1.8})]};
    if(i === 1 && c.nf >= 3) return {must:[_tpI("Operating theatre 1", "ot", 6.6, {min:5, at:"b"}), _tpI("Operating theatre 2", "ot", 6.6, {min:5, at:"b"}), _tpI("Operating theatre 3", "ot", 6.6, {min:5, at:"b"}), _tpI("Scrub", "sto", 2.7, {min:1.8, at:"i"}), _tpI("Anaesthesia", "clin", 3.3, {min:2.4, at:"i"}), _tpI("Recovery", "icu", 9, {min:5, at:"b"}), _tpI("Intensive care (ICU)", "icu", 14, {min:6, at:"f"}), _tpI("Nurse station", "nur", 4.2, {min:3, at:"m"}), _tpI("Sterile store", "sto", 3.6, {min:2, at:"i"}), _tpI("Staff changing M", "chg", 3.3, {min:2, at:"i"}), _tpI("Staff changing F", "chg", 3.3, {min:2, at:"i"}), _tpI("Doctors' room", "off", 4.2, {min:2.8, at:"f"}), _tpI("ELV room", "elv", 2.4, {min:1.6, at:"i"})],
      fill:[_tpI("Patient room", "ward", 3.9, {min:3.4, sub:"ensuite"})], dark:wardDark};
    return {must:[_tpI("Nurse station", "nur", 4.8, {min:3, at:"m"}), _tpI("Treatment room", "clin", 3.9, {min:2.8, at:"m"}), _tpI("Doctors' room", "off", 3.9, {min:2.8, at:"m"}), _tpI("Day room", "wait", 5.4, {min:3.6, at:"e"}), _tpI("ELV room", "elv", 2.4, {min:1.6, at:"i"}), _tpI("Clean utility", "sto", 2.7, {min:1.6, at:"i"}), _tpI("Dirty utility", "sto", 2.7, {min:1.6, at:"i"}), _tpI("Electrical room", "tec", 2.7, {min:1.8, at:"i"})], fill:wardFill, dark:wardDark};
  }
  if(ty === "apt"){
    const flat = _tpI("Flat", "liv", 11.5, {min:8.2, sub:"flat"}), studio = _tpI("Studio flat", "liv", 6, {min:4.4, sub:"flat"});
    if(i === 0) return {must:[_tpI("Guard", "sec", 3, {min:2.2, at:"m"}), _tpI("Electrical room", "tec", 3, {min:2, at:"b"})], fill:[_tpI("Shop", "shop", 5.4, {min:3.6, ext:1}), flat, studio], dark:[_tpI("Store", "sto", 3.6, {min:1.8})]};
    return {must:[], fill:[flat, studio], dark:[_tpI("Store", "sto", 3.6, {min:1.8})]};
  }
  return {must:[], fill:offFill, dark:offDark};
}

// ── The frame of the building: strips, corridors, core ───────────────────────
// Worked out once, so every floor has its stairs, lifts, shafts, light wells
// and columns in the same place.
function dwTplOpts(o){
  const T = DW_TPL[(o || {}).ty] || DW_TPL.off, x = o || {};
  const ty = DW_TPL[x.ty] ? x.ty : "off";
  const L = _tpC(_tpN(x.L, T.L, T.mL, T.xL || 300)), W = _tpC(_tpN(x.W, T.W, T.mW, T.xW || 200));
  const small = T.plan === "small";
  const nb = T.noB ? 0 : Math.round(_tpN(x.nb, 0, 0, 5)), nf = T.one ? 1 : Math.round(_tpN(x.nf, 1, 1, T.xF || 40));
  const R = {ty, L, W, nb, nf, rf:x.rf !== false && nf + nb > 1 && !small,
    hG:_tpC(_tpN(x.hG, T.hG, 2.4, 14)), hT:_tpC(_tpN(x.hT, T.hT, 2.4, 10)), hB:_tpC(_tpN(x.hB, T.hB, 2.4, 10)), hall:T.hall ? _tpC(_tpN(x.hall, T.hall, 3, 30)) : 0,
    st:0.25, bay:_tpN(x.bay, T.bay, 3, 15), cw:_tpN(x.cw, T.cw, 1.1, 5),
    wells:x.wells == null || x.wells === "" ? -1 : Math.round(_tpN(x.wells, 0, 0, 8)), lifts:x.lifts == null || x.lifts === "" ? -1 : Math.round(_tpN(x.lifts, 0, 0, 8)), stairs:x.stairs == null || x.stairs === "" ? -1 : Math.round(_tpN(x.stairs, 1, 1, 4)),
    park:x.park !== false, furn:x.furn !== false, racks:x.racks !== false && !!T.rk, cols:x.cols !== false, dims:x.dims !== false,
    glass:x.glass == null ? ty === "bank" || ty === "tel" || ty === "off" : !!x.glass};
  if(T.plan === "suite" && typeof spOpts === "function") spOpts(R, x);      // v380: its rooms make its length and width
  return R;
}
// Risers and the depth a U stair needs for a storey height.
function _tpStair(h){ const n = Math.max(10, 2 * Math.ceil(h / 0.17 / 2)); return {n, dp:_tpC(n / 2 * 0.28 + 1.3)}; }

function _tpCtx(o){
  const T = DW_TPL[o.ty], swap = o.W > o.L * 1.25 && T.plan !== "small" && T.plan !== "suite";
  const tx = o.sp ? o.sp.ext.t : o.ty === "wh" ? 0.1 : T.plan === "hall" ? 0.2 : T.plan === "small" ? 0.2 : 0.25;                   // outside wall
  const U = swap ? o.W : o.L, V = swap ? o.L : o.W;
  const c = {o, T, swap, tx, u0:tx / 2, v0:tx / 2, u1:_tpR(U - tx / 2), v1:_tpR(V - tx / 2), nf:o.nf, nb:o.nb, tot:o.nf + o.nb, strips:[], cors:[], core:[], cross:[], wellsAt:[]};
  const dU = c.u1 - c.u0, dV = c.v1 - c.v0, area = U * V;
  c.area = area; c.um = (c.u0 + c.u1) / 2;
  // columns: even bays near the spacing aimed at
  const nB = Math.max(1, Math.round(dU / o.bay)); c.gu = [];
  for(let i = 0; i <= nB; i++) c.gu.push(_tpR(c.u0 + dU * i / nB));
  let cw = o.cw;
  // v347: how deep the strip with the stairs has to be so that a tread is no less than 25 cm. In a
  // building of several floors 10 to 26 m wide the flights were pressed into 3 m, with treads of 11 cm
  const stD = c.tot > 1 ? _tpR(_tpStair(Math.max(o.hG, o.nf > 1 ? o.hT : 0, o.nb ? o.hB : 0)).n / 2 * 0.25 + 2.5) : 0;
  // ── strips and corridors ──
  if(T.plan === "suite") spStrips(c);
  else if(T.plan === "strip" || T.plan === "shell"){
    if(dV < cw + Math.max(6.4, stD ? stD + 3.2 : 0)){                                                                  // one row of rooms, the corridor behind it
      cw = Math.min(cw, Math.max(1.1, dV * 0.25));
      const v = _tpR(c.v1 - cw);
      c.strips.push({v0:c.v0, v1:v, ci:0, s:1, ext:1, front:1}); c.cors.push([v, c.v1]); c.one = 1;
    } else {
      let n = Math.max(1, Math.round(dV / (2 * T.D + cw)));
      while(n > 1 && (dV - n * cw) / (2 * n) < 4.6) n--;
      const D = (dV - n * cw) / (2 * n);
      let v = c.v0;
      for(let k = 0; k < n; k++){
        const x = k ? 0 : Math.max(0, Math.min(stD - D, D - 3.2));                          // v347: the first corridor gives way to the stairs behind it
        const a = _tpR(v), b = _tpR(v + D - x), e = _tpR(v + D - x + cw), g = k === n - 1 ? c.v1 : _tpR(v + 2 * D + cw);
        c.strips.push({v0:a, v1:b, ci:k, s:1, ext:k === 0 ? 1 : 0, front:k === 0 ? 1 : 0});
        c.cors.push([b, e]);
        c.strips.push({v0:e, v1:g, ci:k, s:-1, ext:k === n - 1 ? 1 : 0, back:k === n - 1 ? 1 : 0});
        v = v + 2 * D + cw;
      }
    }
  } else if(T.plan === "dc"){
    const D1 = _tpR(Math.min(7, Math.max(4.2, dV * 0.2, dV >= 13 ? stD : 0))), D3 = _tpR(Math.min(7.5, Math.max(4.5, dV * 0.2)));
    if(dV < 10 || dU < 14){                                                             // a computer room with its rooms in one row
      cw = Math.min(1.8, Math.max(1.2, dV * 0.22));
      const v = _tpR(c.v0 + cw);
      c.cors.push([c.v0, v]); c.strips.push({v0:v, v1:c.v1, ci:0, s:-1, ext:1, back:1, hall:1}); c.one = 1; c.mini = 1;
    } else {
      const a = _tpR(c.v0 + D1), b = _tpR(a + cw);
      c.strips.push({v0:c.v0, v1:a, ci:0, s:1, ext:1, front:1}); c.cors.push([a, b]);
      if(dV >= (stD ? 23 : 20)){
        const g = _tpR(c.v1 - D3), e = _tpR(g - cw);
        c.strips.push({v0:b, v1:e, ci:0, s:-1, hall:1}); c.cors.push([e, g]); c.strips.push({v0:g, v1:c.v1, ci:1, s:-1, ext:1, back:1});
      } else c.strips.push({v0:b, v1:c.v1, ci:0, s:-1, hall:1, ext:1, back:1});
    }
  } else if(T.plan === "hall"){
    const D1 = _tpR(Math.min(T.D, Math.max(3, dV * 0.22, dV >= 12 ? stD : 0))), D3 = _tpR(Math.min(5, Math.max(3, dV * 0.16)));
    c.adm = o.ty === "fact" || dV >= 12;
    if(c.adm && o.ty === "fact"){
      const a = _tpR(c.v0 + D1), b = _tpR(a + cw);
      c.strips.push({v0:c.v0, v1:a, ci:0, s:1, ext:1, front:1}); c.cors.push([a, b]);
      const g = dV > 22 ? _tpR(c.v1 - D3) : c.v1;
      c.hallR = [b, g];
      if(g === c.v1) c.v1 = c.hallR[1] = _tpR(V - 0.05);                               // the hall's own thin wall is the outside there
      else c.strips.push({v0:g, v1:c.v1, ci:-1, s:-1, ext:1, back:1});
    } else c.hallR = [c.v0, c.v1];
  }
  c.cw = cw;
  // ── the core ──
  const lft = o.nb && o.park && T.plan === "strip" && dU >= 24 && dV >= 15 ? _tpR(c.u0 + 4.2) : c.u0;
  const strip = c.strips.length > 0 && T.plan !== "small" && !(c.sp && c.tot < 2), floors = c.tot, hMax = Math.max(o.hG, o.nf > 1 ? o.hT : 0, o.nb ? o.hB : 0);
  c.nS = floors > 1 ? (o.stairs > 0 ? o.stairs : dU < 20 || area < 280 ? 1 : dU <= 50 && area < 1600 ? 2 : 3) : 0;
  c.nL = floors > 1 ? (o.lifts >= 0 ? o.lifts : T.lifts ? (area < 500 ? 1 : area < 1200 ? 2 : 3) : floors < 3 ? 0 : area < 450 ? 1 : area < 1500 ? 2 : 3) : 0;
  if(T.plan === "hall") c.nS = floors > 1 ? 1 : 0;
  c.two = c.cors.length >= 2 && T.plan === "strip" || c.cors.length >= 2 && T.plan === "shell";
  if(strip){
    const sw = 2.9, lw = 2.3, wells = o.wells >= 0 ? o.wells : c.two ? Math.max(1, Math.round(dU / 32)) : 0;
    const res = c.strips.map(() => []);
    c.res = res;
    // w: distance from the corridor, whichever side of it the strip is on
    const V_ = (s, w) => s.s > 0 ? _tpR(s.v1 - w) : _tpR(s.v0 + w);
    c.V_ = V_;
    const put = (si, a, b, w0, w1, r) => { const s = c.strips[si], p = V_(s, w0), q = V_(s, w1); c.core.push(Object.assign({u0:_tpR(a), u1:_tpR(b), v0:Math.min(p, q), v1:Math.max(p, q), si}, r)); };
    const take = (si, a, b) => res[si].push([_tpR(a), _tpR(b)]);
    const dep = si => _tpR(c.strips[si].v1 - c.strips[si].v0);
    const need = _tpC(_tpStair(hMax).dp + 1.25);
    const stairAt = (si, a, nm, g) => {                                                    // a stair; deeper strips leave a lobby in front of it
      const D = dep(si), d1 = D > need + 1.6 ? need : D;
      put(si, a, a + sw, D - d1, D, {n:nm, k:"stair"});
      if(d1 < D) put(si, a, a + sw, 0, D - d1, {n:g ? "Lift lobby" : "Stair lobby", k:"llob", g:g || "sl" + nm.slice(-1)});
      take(si, a, a + sw);
    };
    const liftsAt = (si, a, n) => {
      const D = dep(si), ld = Math.min(2.4, D * 0.5);
      for(let k = 0; k < n; k++) put(si, a + k * lw, a + (k + 1) * lw, D - ld, D, {n:"Lift " + (++c.lc), k:"lift"});
      put(si, a, a + n * lw, 0, D - ld, {n:"Lift lobby", k:"llob", g:"llob"});
      take(si, a, a + n * lw);
    };
    const riserAt = (si, a, w) => { const D = dep(si), r = Math.min(2.2, D * 0.45); put(si, a, a + w, 0, r, {n:"ELV riser", k:"elv", small:1}); const e = D > r + 4.1 ? r + 3.2 : D; put(si, a, a + w, r, e, {n:"Shaft", k:"shaft"}); if(e < D) put(si, a, a + w, r + 3.2, D, {n:"Duct", k:"shaft"}); take(si, a, a + w); };
    const wellAt = (si, a, w) => { put(si, a, a + w, 0, dep(si), {n:"Light well", k:"well"}); take(si, a, a + w); c.wellsAt.push([si, a, a + w]); };
    const room = (si, a, w, n, k) => { put(si, a, a + w, 0, dep(si), {n, k}); take(si, a, a + w); };
    c.lc = 0;
    const wcOne = area < 260 || (T.plan === "dc" && area < 900) || T.plan === "hall" && area < 700, wcs = T.plan === "hall" ? [] : wcOne ? [["WC", "wcm", 2.2]] : [["WC (men)", "wcm", 2.6], ["WC (women)", "wcf", 2.6]];
    const riser = floors > 1 ? 1.6 : 0;
    if(o.ty === "apt") wcs.length = 0;
    if(c.two){
      // stairs, lifts, shafts and light wells stand in the inside strips, round
      // a passage that joins the two corridors
      const xw = Math.max(cw, 2.4), a = _tpR(c.um - xw / 2), b = _tpR(c.um + xw / 2), s1 = 1, s2 = 2;
      for(let k = 1; k + 1 < c.strips.length; k++) take(k, a, b);
      c.cross.push([a, b]);
      let l1 = a, r1 = b, l2 = a, r2 = b;
      if(c.nL){ liftsAt(s1, l1 - c.nL * lw, c.nL); l1 -= c.nL * lw; }
      if(c.nS){ stairAt(s1, l1 - sw, "Stair 1", c.nL ? "llob" : ""); l1 -= sw; }
      if(riser){ riserAt(s1, r1, riser); r1 += riser; }
      wcs.forEach(w => { room(s2, l2 - w[2], w[2], w[0], w[1]); l2 -= w[2]; });
      if(wells){ wellAt(s2, r2, 3.0); r2 += 3.0; }
      // v347: the stairs first, then the other light wells: asked for three wells, a building lost its second stair
      const ends = [[c.u1 - sw, "Stair 2"], [lft, "Stair 3"], [_tpR(c.u0 + dU * 0.25), "Stair 4"]];
      for(let k = 1; k < c.nS; k++){ const E = ends[k - 1]; if(E && !res[s1].some(q => E[0] < q[1] + 0.5 && E[0] + sw > q[0] - 0.5)) stairAt(s1, E[0], E[1]); }
      for(let k = 1; k < wells; k++){                                                   // the others spread along the inside strips
        const si = 1 + (k % Math.max(1, c.strips.length - 2)), t = k % 2 ? 0.2 : 0.8, u = _tpR(c.u0 + dU * (t + 0.08 * Math.floor(k / 2) * (k % 2 ? -1 : 1)) - 1.5);
        if(u > c.u0 + 3 && u + 3 < c.u1 - 3 && !res[si].some(q => u < q[1] + 1.6 && u + 3 > q[0] - 1.6)) wellAt(si, u, 3.0);
      }
      if(dU > 50) [c.u0 + dU * 0.2, c.u0 + dU * 0.8].forEach(u => { const p = _tpR(u - cw / 2), q = _tpR(u + cw / 2); if(!res.slice(1, -1).some(R => R.some(z => p < z[1] + 1.8 && q > z[0] - 1.8))){ for(let k = 1; k + 1 < c.strips.length; k++) take(k, p, q); c.cross.push([p, q]); } });
    } else {
      // one corridor: everything in the strip away from the street (or, with
      // one strip only, next to the entrance)
      if(T.plan === "dc" && c.strips.length === 3){ take(1, c.u0, c.u0 + cw); c.cross.push([c.u0, _tpR(c.u0 + cw)]); }
      const si = T.plan === "dc" || T.plan === "hall" ? 0 : c.strips.length > 1 ? 1 : 0;
      const W = [c.nS ? sw : 0, c.nL * lw, riser, ...wcs.map(w => w[2]), wells ? 2.8 : 0], sum = W.reduce((s, v) => s + v, 0);
      let a = c.swap || c.one || T.plan === "dc" || T.plan === "hall" ? c.um + (T.plan === "strip" || T.plan === "shell" ? 1 : 2.4) : c.um - sum / 2;
      if(T.plan === "hall" || c.sp) a = c.u1 - sum;
      a = _tpR(Math.max(c.u0, Math.min(c.u1 - sum, a)));
      if(c.u1 - a - sum < 2.2) a = _tpR(c.u1 - sum);
      if(sum < dU * 0.95){
        if(c.nS){ stairAt(si, a, "Stair 1", c.nL ? "llob" : ""); a += sw; }
        if(c.nL){ liftsAt(si, a, c.nL); a += c.nL * lw; }
        if(riser){ riserAt(si, a, riser); a += riser; }
        wcs.forEach(w => { room(si, a, w[2], w[0], w[1]); a += w[2]; });
        if(wells){ wellAt(si, a, 2.8); a += 2.8; }
        const ends = c.sp ? [[c.u0, "Stair 2"]] : [[c.u1 - sw, "Stair 2"], [lft, "Stair 3"]];
        for(let k = 1; k < c.nS; k++){ const E = ends[k - 1]; if(E && !res[si].some(q => E[0] < q[1] + 0.3 && E[0] + sw > q[0] - 0.3)) stairAt(si, E[0], E[1]); }
        for(let k = 1; k < wells; k++){ const s2 = si, u = _tpR(c.u0 + dU * [0.18, 0.84, 0.32, 0.7, 0.08, 0.93, 0.25][(k - 1) % 7]); if(!res[s2].some(q => u < q[1] + 1.6 && u + 2.8 > q[0] - 1.6)) wellAt(s2, u, 2.8); }
      } else if(c.nS) stairAt(si, _tpR(c.u1 - sw), "Stair 1");
    }
  } else if(T.plan === "hall" && c.nS){ /* a warehouse has one floor */ c.nS = 0; }
  // the car ramp of a basement: inside a deep building, beside a shallow one.
  // Its foot needs a level place to turn, and no more than one in four to climb
  c.ramp = null;
  if(o.nb && o.park && T.plan === "strip" && dU >= 24 && dV >= 15){
    const flat = 4.4; let run = _tpC(Math.min(o.hB * 6, dV - flat));
    // v347: its head stopped inside a corridor and closed the corridor's end: the room behind had no door
    const cr = dV >= 26 && c.cors.find(q => c.v0 + run > q[0] + 0.01 && c.v0 + run > q[1] - 1.5 && c.v0 + run < q[1] + 0.01); if(cr && cr[0] - c.v0 >= o.hB * 3.8) run = _tpC(cr[0] - c.v0);
    if(run >= o.hB * 3.8){
      if(dV >= 26 && !c.core.some(q => q.u0 < c.u0 + 4.15 && q.v0 < c.v0 + run + 0.2)) c.ramp = {inn:1, run, r:[c.u0, _tpR(c.u0 + 4.2), c.v0, _tpR(c.v0 + run)]};
      else c.ramp = {run, r:[_tpR(c.u0 - 4.2), c.u0, c.v0, _tpR(c.v0 + run + flat)]};
    }
  }
  c.colAt = (u, v) => {                                                                   // a column in front of a narrow riser room or a lift moves to its corner
    c.core.forEach(q => { if((q.small || q.k === "lift" || q.k === "shaft" || q.k === "stair") && u > q.u0 + 0.05 && u < q.u1 - 0.05 && (Math.abs(v - q.v0) < 0.35 || Math.abs(v - q.v1) < 0.35)) u = u - q.u0 < q.u1 - u ? q.u0 : q.u1; });
    // nor may one stand in the way out of the ramp's foot
    if(c.ramp){ const r = c.ramp.r; if(!c.ramp.inn && Math.abs(u - c.u0) < 0.2 && v > c.v0 + c.ramp.run && v < r[3] - 0.2) v = _tpR(c.v0 + c.ramp.run - 0.1); if(c.ramp.inn && Math.abs(v - r[3]) < 0.5 && u > r[0] + 0.3 && u < r[1] - 0.05) u = r[1]; }
    return [u, v];
  };
  // the rows of columns across the building
  const gv = [c.v0];
  if(c.sp) c.cors.forEach(q => gv.push(q[0], q[1]));
  else if(T.plan === "strip" || T.plan === "shell") c.cors.forEach(q => { gv.push(q[0]); if(q[0] - gv[gv.length - 2] + cw > 9.6 || cw > 2.5) gv.push(q[1]); });
  else if(T.plan === "dc"){ c.cors.forEach(q => gv.push(c.mini ? q[1] : q[0], q[1])); const hs = c.strips.find(s => s.hall); if(hs && !c.mini){ const n = Math.round((hs.v1 - hs.v0) / 9); for(let k = 1; k < n; k++) gv.push(_tpR(hs.v0 + (hs.v1 - hs.v0) * k / n)); } }
  else if(T.plan === "hall"){ c.cors.forEach(q => gv.push(q[0], q[1])); if(c.hallR && c.hallR[1] < c.v1) gv.push(c.hallR[1]); }
  gv.push(c.v1);
  c.gv = [...new Set(gv.map(_tpR))].sort((a, b) => a - b).filter((v, i, L) => !i || v - L[i - 1] > 1.0);
  return c;
}

// ── One floor: the rectangles ────────────────────────────────────────────────
function _tpFloorRects(c, f){
  const o = c.o, T = c.T, R = [], add = (u0, u1, v0, v1, r) => { R.push(Object.assign({u0:_tpR(u0), u1:_tpR(u1), v0:_tpR(v0), v1:_tpR(v1)}, r)); return R[R.length - 1]; };
  const core = () => c.core.forEach(q => add(q.u0, q.u1, q.v0, q.v1, Object.assign({}, q)));
  f.base = null;
  // ── the roof: open, with a parapet; stairs and lifts come out of it ──
  if(f.roof){
    if(T.plan === "hall"){
      if(c.cors.length){ add(c.u0, c.u1, c.v0, c.cors[0][1], {n:"Roof", k:"roof", g:"roof"}); }
    } else add(c.u0, c.u1, c.v0, c.v1, {n:"Roof", k:"roof", g:"roof"});
    c.core.forEach(q => {
      if(q.k === "stair") add(q.u0, q.u1, q.v0, q.v1, {n:q.n, k:"stair", house:1});
      else if(q.k === "lift") add(q.u0, q.u1, q.v0, q.v1, {n:"Lift machine room", k:"tec", house:1, g:"lmr" + q.si});
      else if(q.k === "llob") add(q.u0, q.u1, q.v0, q.v1, {n:"Roof lobby", k:"llob", house:1, g:"rl" + (q.g || q.si)});
      else if(q.k === "well" || q.k === "shaft") add(q.u0, q.u1, q.v0, q.v1, {n:q.n, k:q.k, curb:1});
    });
    return R;
  }
  // ── a basement with a car park ──
  const dU = c.u1 - c.u0, dV = c.v1 - c.v0;
  if(f.i < 0 && c.ramp){
    add(c.u0, c.u1, c.v0, c.v1, {n:"Car park", k:"park", g:"park"});
    const pw = Math.min(6, dU * 0.16), names = f.i === -1 ? [["Electrical room", "tec"], ["Generator room", "tec"], ["Pump room", "tec"], ["Water tank", "tec"], ["ELV room", "elv"]] : [["Water tank", "tec"], ["Pump room", "tec"], ["Store", "sto"], ["Store", "sto"]];
    if(o.ty === "hosp" && f.i === -1) names.push(["Medical gas", "tec"], ["Kitchen", "pan"]);
    if(o.ty === "bank" && f.i === -1) names.unshift(["Main vault", "vlt"], ["Archive", "sto"]);
    if(o.ty === "tel" && f.i === -1) names.unshift(["Battery room", "tec"], ["Cable vault", "tec"]);
    // the plant rooms stand along the right end, clear of the stairs there
    // … and with room to walk up to every door of the core
    const busy = c.core.filter(q => q.u1 > c.u1 - pw - 0.2).map(q => c.strips[q.si].s > 0 ? [q.v0, q.v1 + 1.6] : [q.v0 - 1.6, q.v1]).sort((a, b) => a[0] - b[0]);
    const seg = []; let v = c.v0;
    busy.forEach(b => { b[0] = _tpR(b[0]); b[1] = _tpR(b[1]); if(b[0] - v > 2.4) seg.push([v, b[0]]); v = Math.max(v, b[1]); });
    if(c.v1 - v > 2.4) seg.push([v, c.v1]);
    const tot = seg.reduce((s, q) => s + q[1] - q[0], 0), n = Math.max(1, Math.min(names.length, Math.floor(tot / 3)));
    let k = 0;
    seg.forEach((q, si) => { const m = si === seg.length - 1 ? n - k : Math.max(1, Math.round(n * (q[1] - q[0]) / tot)), h = (q[1] - q[0]) / Math.max(1, m); for(let j = 0; j < m && k < names.length; j++, k++) add(c.u1 - pw, c.u1, q[0] + h * j, j === m - 1 ? q[1] : q[0] + h * (j + 1), {n:names[k][0], k:names[k][1]}); });
    { const q = c.ramp.r; add(q[0], q[1], q[2], q[3], {n:"Ramp", k:"ramp"}); }
    core();
    f.park = 1;
    return R;
  }
  if(T.plan === "small"){                                                                // a shelter: one, two or three rooms
    const L = c.u1 - c.u0;
    if(L < 4.4) add(c.u0, c.u1, c.v0, c.v1, {n:"Equipment room", k:"srv", ext:1, solo:1});
    else if(L < 7.5){ const a = _tpC(c.u0 + L * 0.62); add(c.u0, a, c.v0, c.v1, {n:"Equipment room", k:"srv", ext:1, solo:1}); add(a, c.u1, c.v0, c.v1, {n:"Power & batteries", k:"tec", ext:1, solo:1}); }
    else { const a = _tpC(c.u0 + L * 0.5), b = _tpC(c.u0 + L * 0.72); add(c.u0, a, c.v0, c.v1, {n:"Equipment room", k:"srv", to:"Lobby"}); add(a, b, c.v0, c.v1, {n:"Lobby", k:"sto", ext:1, nofx:1}); add(b, c.u1, c.v0, c.v1, {n:"Power & batteries", k:"tec", to:"Lobby"}); }
    return R;
  }
  const hallH = T.plan === "hall";
  if(hallH && f.i > 0){                                                                  // upper floors stand over the offices only
    c.cors.forEach(q => add(c.u0, c.u1, q[0], q[1], {n:"Corridor", k:"cor", g:"cor"}));
  } else if(hallH){
    c.cors.forEach(q => add(c.u0, c.u1, q[0], q[1], {n:"Corridor", k:"cor", g:"cor"}));
    const [a, b] = c.hallR, U = dU;
    if(o.ty === "fact" && U >= 26){
      const p = _tpSnap(c, c.u0 + U * 0.2), q = _tpSnap(c, c.u0 + U * 0.8);
      add(c.u0, p, a, b, {n:"Raw materials store", k:"hall", hh:o.hall, load:1}); add(p, q, a, b, {n:"Production hall", k:"hall", hh:o.hall, main:1}); add(q, c.u1, a, b, {n:"Finished goods store", k:"hall", hh:o.hall, load:1});
    } else if(o.ty === "fact") add(c.u0, c.u1, a, b, {n:"Production hall", k:"hall", hh:o.hall, load:1, main:1});
    else {
      add(c.u0, c.u1, a, b, {n:"Warehouse", k:"hall", hh:o.hall, load:1, main:1});
      if(c.adm && U >= 14){ const oh = Math.min(4.2, dV * 0.3); add(c.u1 - 4.2, c.u1, a, a + oh, {n:"Office", k:"off", ext:1}); add(c.u1 - 6.6, c.u1 - 4.2, a, a + oh, {n:"WC", k:"wcm"}); add(c.u1 - 10.2, c.u1 - 6.6, a, a + oh, {n:"Electrical room", k:"tec"}); }
      return R;
    }
  } else {
    c.cors.forEach(q => add(c.u0, c.u1, q[0], q[1], {n:"Corridor", k:"cor", g:"cor"}));
    c.cross.forEach(q => add(q[0], q[1], c.cors[0][0], c.cors[c.cors.length - 1][1], {n:"Corridor", k:"cor", g:"cor"}));
  }
  if(T.plan === "shell"){                                                                // everything that is not core is one open floor
    R.length = 0;
    add(c.u0, c.u1, c.v0, c.v1, {n:"Open floor", k:"park", g:"open", shell:1, ext:f.i === 0 ? 1 : 0});
    core();
    return R;
  }
  // ── what is left of each strip after the core ──
  const P = hallH ? _tpProgHall(c, f) : T.plan === "dc" ? _tpProgDc(c, f) : _tpProg(c, f);
  const cut = c.strips.map((s, k) => c.res[k].slice());
  if(f.i === 0){
    // the entrance: a lobby in the middle of the front, or at the street end of
    // a building that is deeper than it is long
    const s0 = c.strips[0], wl = Math.max(2.4, Math.min(12, dU * (T.plan === "dc" ? 0.12 : hallH ? 0.1 : 0.2)));
    if(c.swap && !c.one && T.plan === "strip"){
      const ll = Math.max(3, Math.min(8, dU * 0.18));
      let end = _tpR(c.u0 + ll);
      c.res.forEach(L => L.forEach(q => { if(q[0] < end + 1.8) end = Math.max(end, 0); }));
      if(P.hall){
        // v347: a bank or a telecom company deeper than it is long had an empty lobby at the street and no
        // banking hall, tellers or customer hall at all: the hall is the space at the street
        const m = c.res.reduce((v, L) => L.reduce((w, q) => Math.min(w, q[0]), v), c.u1), e0 = c.u0 + Math.max(6, Math.min(16, dU * 0.34));
        end = _tpR(m - e0 < 2.6 ? m : e0);
        if(end - c.u0 >= 4.5){
          add(c.u0, end, c.v0, c.v1, {n:P.hall.n, k:P.hall.k, ext:1, street:1});
          if(P.hall.sub === "bank"){
            const t = _tpR(Math.max(c.u0 + 2.6, end - 2.8)); add(t, end, s0.v0, s0.v1, {n:"Tellers", k:"off", front:"glass", teller:1, nofx:1});
            if(end - c.u0 > 7 && dV > 9) add(c.u0, c.u0 + 3, c.v1 - 3.4, c.v1, {n:"ATM lobby", k:"shop", ext:1, nofx:1, to:P.hall.n, front:"glass"});
          }
          cut.forEach(L => L.push([c.u0, end]));
          f.lob = 1;
        }
      }
      else if(!c.res.some(L => L.some(q => q[0] < end + 0.01))){
        add(c.u0, end, c.v0, c.v1, {n:"Entrance lobby", k:"lob", ext:1, g:"lobby", street:1});
        cut.forEach(L => L.push([c.u0, end]));
        f.lob = 1;
      }
    }
    if(!f.lob && !c.mini){
      const hallW = P.hall ? Math.min(dU * P.hall.w, 24) : 0, lw = P.hall ? Math.max(2.6, Math.min(4.5, dU * 0.12)) : wl;
      let a = c.um - (P.hall ? 0 : lw / 2);
      if(c.one || T.plan === "dc" || hallH){ a = Math.max(c.u0, c.um - lw); c.res[0].forEach(q => { if(a + lw > q[0] && a < q[1]) a = q[0] - lw; }); a = Math.max(c.u0, a); }
      if(P.hall){ a = _tpR(Math.max(c.u0, Math.min(c.u1 - lw, c.um + hallW / 2 - lw * 0.2))); if(c.u1 - a - lw < 2.6) a = _tpR(c.u1 - lw);
        // v347: with one row of rooms the stairs and lifts stand in the same row: the hall and its entrance take the
        // longest free part of it (they were drawn under the stairs, and a narrow bank or shop had no way in)
        if(c.one){ let u = c.u0, g = [u, u]; c.res[0].concat([[c.u1, c.u1]]).sort((x, y) => x[0] - y[0]).forEach(q => { if(q[0] - u > g[1] - g[0]) g = [u, q[0]]; u = Math.max(u, q[1]); }); a = _tpR(Math.max(g[0], g[1] - lw)); } }
      add(a, a + lw, s0.v0, s0.v1, {n:P.hall ? "Staff entrance" : T.plan === "dc" ? "Secured lobby" : "Entrance lobby", k:"lob", ext:1, g:"lobby"});
      cut[0].push([_tpR(a), _tpR(a + lw)]);
      if(P.hall){
        const lim = cut[0].concat(c.res[0]).filter(q => q[1] <= a + 0.01).reduce((m, q) => Math.max(m, q[1]), c.ramp && c.ramp.inn ? c.ramp.r[1] : c.u0);
        let ha = _tpR(Math.max(lim, a - hallW)); if(ha - lim < 2.6) ha = lim;
        if(!c.res[0].some(q => q[0] < a && q[1] > ha)) { _tpSub(c, add, P.hall.sub, {n:P.hall.n, k:P.hall.k, ext:1}, ha, a, s0); cut[0].push([ha, _tpR(a)]); }
      }
      f.lob = 1;
    }
    if(c.mini){                                                                          // the computer room's corridor is its entrance
      R.filter(r => r.k === "cor").forEach(r => { r.ext = 1; r.n = "Entrance"; r.solo = 1; });
    }
    // the ramp to the basement comes up here
    if(c.ramp){
      const rr = c.ramp.r.slice();
      if(!c.ramp.inn) f.rampR = rr;
      else {
        c.strips.forEach(s => { if(s.v1 > rr[3] + 0.01 && s.v0 < rr[3] - 0.01 && s.v1 - rr[3] < 2.4) rr[3] = s.v1; });
        f.rampR = rr;
        cut.forEach((L, k) => { const s = c.strips[k]; if(s.v0 < rr[3] - 0.01){ L.push([rr[0], rr[1]]); if(s.v1 > rr[3] + 0.01) add(rr[0], rr[1], rr[3], s.v1, {n:"Store", k:"sto"}); } });
      }
    }
  }
  const free = [];
  c.strips.forEach((s, k) => {
    if(hallH && f.i > 0 && !s.front) return;
    const L = cut[k].slice().sort((a, b) => a[0] - b[0]);
    let u = c.u0;
    L.concat([[c.u1, c.u1]]).forEach(q => { if(q[0] - u > 0.4) free.push({si:k, s, a:u, b:q[0], L:[], rem:q[0] - u, len:q[0] - u}); u = Math.max(u, q[1]); });
  });
  _tpAlloc(c, f, free, P);
  free.forEach(F => {
    const L = F.L, tot = L.reduce((s, x) => s + x.w, 0) || 1, k = F.len / tot;
    let u = F.a, cum = 0;
    L.forEach((x, j) => {
      cum += x.w;
      let e = j === L.length - 1 ? F.b : F.a + cum * k;
      if(j < L.length - 1){ e = _tpC(e); const g = c.gu.find(v => Math.abs(v - e) < 0.45), nx = L[j + 1]; if(g != null && g - u > Math.max(1.6, (x.it.min || 1.5) * 0.9) && F.a + (cum + nx.w) * k - g > Math.max(1.6, (nx.it.min || 1.5) * 0.9)) e = g; }
      if(x.it.sub) _tpSub(c, add, x.it.sub, x.it, u, e, F.s);
      else add(u, e, F.s.v0, F.s.v1, {n:x.it.n, k:x.it.k, ext:x.it.ext && f.i === 0 ? 1 : 0, hall:F.s.hall && T.plan === "dc" ? 1 : 0});
      u = e;
    });
  });
  core();
  if(f.rampR && f.i === 0) add(f.rampR[0], f.rampR[1], f.rampR[2], f.rampR[3], {n:"Ramp to basement", k:"ramp", ext:1, out:c.ramp.inn ? 0 : 1});
  return R;
}
function _tpSnap(c, u){ let b = u, d = 1.5; c.gu.forEach(v => { if(Math.abs(v - u) < d){ d = Math.abs(v - u); b = v; } }); return _tpR(b); }
function _tpDep(s){ return s.v1 - s.v0; }
// Rooms into the free lengths: the ones wanted once first, each where it likes
// to be, then the repeated ones.
function _tpAlloc(c, f, free, P){
  const W = (it, s) => { const D = _tpDep(s); let w = it.ar ? it.ar / D : it.w; if(it.k !== "liv" && !it.ar && D < 5) w *= Math.min(1.35, 5 / D); return Math.max(M(it, s), w); };
  const M = (it, s) => Math.max(it.min || 1.5, it.k === "liv" ? 0 : Math.min(3.2, _tpDep(s) / 3.4));
  const mid = F => Math.abs((F.a + F.b) / 2 - c.um), end = F => Math.min(F.a - c.u0, c.u1 - F.b), dark = F => !F.s.ext;
  const anyDark = free.some(dark);
  (P.must || []).forEach(it => {
    let L = free.filter(F => F.rem >= M(it, F.s) - 1e-6 && (it.hall ? F.s.hall : !F.s.hall || it.any || c.mini) && !(it.only && !F.s[it.only]));
    if(!L.length && it.only) L = free.filter(F => F.rem >= M(it, F.s) - 1e-6 && !F.s.hall);
    if(!L.length) return;
    const K = _TPK[it.k] || {};
    const score = F => {
      let s = 0;
      if(it.at === "f") s = F.s.front ? 0 : dark(F) ? 30 : 12;
      else if(it.at === "b") s = F.s.back ? 0 : dark(F) ? 8 : 12;
      else if(it.at === "i") s = dark(F) ? 0 : F.s.back ? 6 : 14;
      else if(it.at === "e") s = (dark(F) ? 40 : 0) + end(F) * 0.4;
      else if(it.at === "m") s = (dark(F) && K.win ? 6 : 0) + mid(F) * 0.4;
      else s = dark(F) && K.win ? 10 : 0;
      return s - Math.min(6, F.rem * 0.12) + (F.rem < W(it, F.s) ? 5 : 0);
    };
    L.sort((a, b) => score(a) - score(b));
    const F = L[0], w = M(it, F.s);
    const E = {it, w}; if(it.at === "e" && F.a - c.u0 < c.u1 - F.b) F.L.unshift(E); else F.L.push(E);
    F.rem -= w;
  });
  free.forEach(F => {                                                                    // room left: each grows towards its own size
    const want = F.L.map(x => Math.max(0, W(x.it, F.s) - x.w)), sum = want.reduce((s, v) => s + v, 0), k = sum > 0 ? Math.min(1, F.rem / sum) : 0;
    F.L.forEach((x, i) => { x.w += want[i] * k; F.rem -= want[i] * k; });
  });
  const cur = {o:0, d:0};
  free.forEach(F => {
    const L = dark(F) && !F.s.hall ? P.dark : F.s.hall && P.hallFill ? P.hallFill : F.s.back && P.back ? P.back : P.fill, key = L === P.dark ? "d" : "o";
    if(!L || !L.length){ if(!F.L.length) F.L.push({it:_tpI("Store", "sto", F.len), w:F.len}); return; }
    let guard = 0;
    while(F.rem > 0.05 && guard++ < 200){
      const n = L.length; let it = null;
      for(let q = 0; q < n; q++){ const x = L[(cur[key] + q) % n]; if(W(x, F.s) <= F.rem + 0.6){ it = x; cur[key] = (cur[key] + q + 1) % n; break; } }
      if(!it){                                                                           // too short for a whole one: a small one, or the neighbours share it
        const sm = L.find(x => (x.min || 1.5) <= F.rem);
        if(sm && F.rem >= Math.max(sm.min || 1.5, 0.6 * W(sm, F.s))) it = sm;
        else { if(!F.L.length) F.L.push({it:_tpI(F.len < 1.2 ? "Duct" : "Store", F.len < 1.2 ? "shaft" : "sto", F.len), w:F.len}); break; }
      }
      const w = Math.min(F.rem, W(it, F.s)); F.L.push({it, w}); F.rem -= w;
    }
    if(F.L.some(x => x.it.ord)) F.L = F.L.map((x, i) => [x, i]).sort((a, b) => (a[0].it.ord || 0) - (b[0].it.ord || 0) || a[1] - b[1]).map(q => q[0]);
  });
}
// Rooms inside a room: u along the corridor from a to b, w from the corridor in.
function _tpSub(c, add, kind, it, a, b, s){
  const D = _tpDep(s), V = w => c.V_(s, w), W = b - a;
  const box = (u0, u1, w0, w1, r) => { const p = V(w0), q = V(w1); return add(u0, u1, Math.min(p, q), Math.max(p, q), r); };
  const base = {n:it.n, k:it.k, ext:it.ext ? 1 : 0};
  if(kind === "ensuite"){                                                                // a patient room with its own bathroom by the door
    box(a, b, 0, D, base);
    if(W >= 3.3 && D >= 5.4) box(b - Math.min(2.0, W * 0.52), b, 0, 2.2, {n:"Bath", k:"bath", to:1});
    return;
  }
  if(kind === "shop"){ box(a, b, 0, D, base); return; }
  if(kind === "bank"){                                                                   // tellers behind the counter, along the corridor
    const t = Math.min(2.8, D * 0.38);
    box(a, b, t, D, base);
    if(W > 9) box(a, a + 3.4, D - Math.min(3.6, (D - t) * 0.7), D, {n:"ATM lobby", k:"shop", ext:1, nofx:1, to:it.n, front:"glass"});
    box(a, b, 0, t, {n:"Tellers", k:"off", front:"glass", teller:1, nofx:1});
    return;
  }
  if(kind === "flat"){
    // entrance hall and living room, kitchen, bathroom and bedrooms
    if(W < 7.6 || D < 6){ box(a, b, 0, D, {n:"Studio flat", k:"liv", flat:1}); if(W > 4 && D > 4.5) box(b - 2, b, 0, 2.2, {n:"Bath", k:"bath", to:1}); return; }
    const m = _tpC(a + W * 0.46), h = _tpC(D * 0.52), hw = 1.25;
    box(a, m, 0, D, {n:"Flat", k:"liv", flat:1});
    box(a, _tpC(a + Math.min(3.0, W * 0.27)), 0, Math.min(3.2, D * 0.38), {n:"Kitchen", k:"kit", to:"Flat"});
    box(m, b, h - hw, h, {n:"Hall", k:"liv", hallw:1, nofx:1, nw:1, to:"Flat"});
    box(m, _tpC(m + (b - m) * 0.5), h, D, {n:"Bedroom 1", k:"bed", to:"Hall"}); box(_tpC(m + (b - m) * 0.5), b, h, D, {n:"Bedroom 2", k:"bed", to:"Hall"});
    const q = _tpC(m + Math.min(2.0, (b - m) * 0.36));
    box(m, q, 0, h - hw, {n:"Bath", k:"bath", to:"Hall"}); box(q, b, 0, h - hw, {n:"Bedroom 3", k:"bed", to:"Hall"});
    return;
  }
  box(a, b, 0, D, base);
}
function _tpProgHall(c, f){
  const off = [_tpI("Office", "off", 3.6, {min:2.6}), _tpI("Open office", "opn", 8.4, {min:5}), _tpI("Meeting room", "meet", 4.8, {min:3.2})];
  if(f.i > 0) return {must:[_tpI("Factory manager", "mgr", 5, {min:3, at:"e"}), _tpI("ELV room", "elv", 2.4, {min:1.6}), _tpI("Pantry", "pan", 3, {min:2}), _tpI("WC", "wcm", 2.4, {min:1.8})], fill:off, dark:off};
  return {must:[_tpI("Security", "sec", 3, {min:2.2, at:"f"}), _tpI("Changing M", "chg", 4.2, {min:2.4, at:"f"}), _tpI("Changing F", "chg", 3.6, {min:2.4, at:"f"}), _tpI("WC", "wcm", 3, {min:2, at:"f"}), _tpI("Control room", "noc", 4.8, {min:3, at:"f"}), _tpI("Quality lab", "lab", 4.8, {min:3, at:"f"}), _tpI("Server room", "srv", 3.3, {min:2.2, at:"f"}), _tpI("Canteen", "cant", 7.2, {min:4, at:"f"}),
      _tpI("Electrical room", "tec", 6, {min:3, at:"b", ext:1}), _tpI("Compressor room", "tec", 5, {min:3, at:"b", ext:1}), _tpI("Workshop", "tec", 8, {min:4, at:"b"}), _tpI("Generator", "tec", 5, {min:3, at:"b", ext:1}), _tpI("Spare parts", "sto", 6, {min:3, at:"b"})],
    fill:off, back:[_tpI("Store", "sto", 8, {min:3}), _tpI("Workshop", "tec", 9, {min:4})], dark:off};
}
function _tpProgDc(c, f){
  const D = c.strips.find(s => s.hall), dU = c.u1 - c.u0, single = c.strips.length < 3;
  const hallFill = [_tpI("Data hall", "dh", Math.max(10, Math.min(24, dU * 0.5)), {min:4.5})];
  if(c.mini) return {must:[_tpI("Data hall", "dh", dU * 0.5, {min:3, hall:1, any:1}), _tpI("UPS & batteries", "tec", dU * 0.2, {min:2, hall:1, any:1}), _tpI("NOC / staff", "noc", dU * 0.2, {min:2.2, hall:1, any:1})], fill:[_tpI("Store", "sto", 2.4, {min:1.5})], hallFill:[_tpI("Store", "sto", 2.4, {min:1.5})]};
  const crac = [-1, 1].map(ord => _tpI("Cooling gallery", "crac", 2.6, {min:2, hall:1, ord}));
  const pow = [["LV room A", 5.4], ["UPS A", 5.4], ["Battery A", 3.6], ["LV room B", 5.4], ["UPS B", 5.4], ["Battery B", 3.6]].map(x => _tpI(x[0], "tec", x[1], Object.assign({min:2.4, at:"b"}, single ? {hall:1, any:1, ord:2} : {only:"back"})));
  // v347: less than 20 m deep, the power rooms share the row of the data hall and took all of it: a data centre
  // of 36 × 18 m had no data hall. It comes first now, between its cooling galleries; the power rooms get the rest
  const main = single && f.i >= 0 ? [_tpI("Data hall", "dh", hallFill[0].w, {min:Math.max(4.5, dU * 0.36), hall:1})].concat(crac) : [];
  const up = f.i > 0;
  if(f.i < 0){                                                                           // a basement holds the plant
    const ph = [_tpI("Plant room", "tec", 14, {min:5})];
    return {must:[_tpI("Water tank", "tec", 6, {min:3, at:"f"}), _tpI("Pump room", "tec", 5, {min:3, at:"f"}), _tpI("Cable entry room A", "tec", 4, {min:2.6, at:"f"}), _tpI("Cable entry room B", "tec", 4, {min:2.6, at:"f"}), _tpI("Workshop", "tec", 6, {min:3, at:"f"})].concat(pow, [_tpI("Chiller plant", "tec", 14, {min:5, hall:1})]), fill:[_tpI("Store", "sto", 5, {min:2})], back:[_tpI("Store", "sto", 5, {min:2})], hallFill:ph, dark:ph};
  }
  const front = up ? [_tpI("MMR B (meet-me)", "srv", 4.2, {min:2.6, at:"f"}), _tpI("Staging", "sto", 5.4, {min:3, at:"f"}), _tpI("ELV room", "elv", 2.6, {min:1.8, at:"f"}), _tpI("Gas cylinders", "tec", 2.8, {min:1.8, at:"f"})]
    : [_tpI("Security & CCTV", "sec", 3.6, {min:2.4, at:"f", only:"front"}), _tpI("NOC", "noc", 8.4, {min:4, at:"f"}), _tpI("MMR A (meet-me)", "srv", 4.2, {min:2.6, at:"f"}), _tpI("Staging & build", "sto", 6, {min:3, at:"f"}), _tpI("Meeting room", "meet", 4.8, {min:3.2, at:"f"}), _tpI("Gas cylinders", "tec", 2.8, {min:1.8, at:"f"}), _tpI("Loading bay", "sto", 5, {min:3.2, at:"b", only:"back", ext:1, load:1})];
  const gen = single || up ? [] : [_tpI("Generators", "tec", 9, {min:4, at:"b", only:"back", ext:1}), _tpI("Transformers", "tec", 5.4, {min:3, at:"b", only:"back", ext:1})];
  return {must:front.concat(gen, main, pow, single ? [] : crac), fill:[_tpI("Office", "off", 3.6, {min:2.6})], back:[_tpI("Store", "sto", 4.8, {min:2.4}), _tpI("Chillers & pumps", "tec", 8, {min:3})], hallFill, dark:hallFill, dcHall:1};
}

// ════════════════════════════════════════════════════════════════════════════
//  FROM RECTANGLES TO A PLAN
// ════════════════════════════════════════════════════════════════════════════
const _TP_WT = {conc4:["conc", 0.4, 6], conc:["conc", 0.2, 5], ext2:["ext", 0.2, 4], int:["int", 0.2, 3], sand:["sand", 0.1, 3.5], glass:["glass", 0.1, 2.5], part:["part", 0.1, 2]};
function _tpPlan(c, f){
  const o = c.o, T = c.T, sw = c.swap, R = _tpFloorRects(c, f);
  // x, y: as it stands on the sheet, the street at the bottom
  const rects = R.map(r => sw ? Object.assign({}, r, {x0:r.v0, x1:r.v1, y0:r.u0, y1:r.u1}) : Object.assign({}, r, {x0:r.u0, x1:r.u1, y0:r.v0, y1:r.v1}));
  // rooms: rectangles of one group are one room
  const rooms = [], byG = {};
  rects.forEach(r => {
    const key = r.g || null;
    if(key && byG[key]) r.R = byG[key];
    else { const K = r.KK || _TPK[r.k] || _TPK.off, Q = Object.assign({}, r, {K, id:rooms.length, rc:[]});      // v380: KK, a room of a suite brings its own (143)
      delete Q.R; rooms.push(Q); r.R = Q; if(key) byG[key] = Q; }
    r.R.rc.push(r);
    if(r.ext) r.R.ext = 1;
  });
  const uniq = L => { const s = L.map(_tpR).sort((a, b) => a - b); return s.filter((v, i) => !i || v - s[i - 1] > 0.004); };
  const X = uniq(rects.flatMap(r => [r.x0, r.x1])), Y = uniq(rects.flatMap(r => [r.y0, r.y1]));
  const nx = X.length - 1, ny = Y.length - 1, own = new Array(nx * ny).fill(null);
  rects.forEach(r => {
    for(let i = 0; i < nx; i++){ const mx = (X[i] + X[i + 1]) / 2; if(mx < r.x0 || mx > r.x1) continue; for(let j = 0; j < ny; j++){ const my = (Y[j] + Y[j + 1]) / 2; if(my >= r.y0 && my <= r.y1) own[i + j * nx] = r.R; } }
  });
  const at = (i, j) => i < 0 || j < 0 || i >= nx || j >= ny ? null : own[i + j * nx];
  const wallH = _tpC(f.h - (f.roof ? 0 : o.st)), hOf = r => r.hh ? r.hh : f.roof ? (r.house ? 2.8 : 1.1) : wallH;
  // the wall between two rooms (null: the outside)
  const wallOf = (A, B) => {
    if(A === B) return null;
    const P = A || B, q = A && B ? B : null;
    if(c.sp && f.i === 0 && typeof spWall === "function"){ const w = spWall(c, P, q, hOf); if(w) return w; }      // v380: the walls of a suite are chosen in its window
    if(!q && P.out) return {ty:"ext", t:0.2, h:1.1};
    if(!q){
      if(f.roof && !P.house) return {ty:"ext", t:0.2, h:1.1};
      if(P.K.hall) return {ty:"sand", t:0.1, h:P.hh, ext:1};
      if(f.i < 0) return {ty:"conc", t:0.25, h:hOf(P), ext:1};
      if(o.ty === "wh") return {ty:"sand", t:0.1, h:o.hall, ext:1};
      return {ty:"ext", t:c.tx, h:hOf(P), ext:1};
    }
    if(f.roof){
      if(P.house || q.house){ const both = P.house && q.house; if(both && P.K.open && q.K.open) return {ty:"sep", t:0, h:0}; return {ty:both ? "conc" : "ext", t:0.2, h:2.8}; }
      return {ty:"ext", t:0.2, h:1.1};                                                   // a kerb round a well or a shaft
    }
    if(P.out !== q.out && !f.roof) return {ty:"ext", t:c.tx, h:hOf(P.out ? q : P)};             // a room against the open ramp or yard
    if(P.K.ramp && q.K.open && f.i < 0) return {ty:"conc", t:0.2, h:hOf(P)};
    if(P.K.open && q.K.open) return {ty:"sep", t:0, h:0};
    if((P.hallw && q.flat) || (q.hallw && P.flat)) return {ty:"sep", t:0, h:0};
    const h = Math.max(hOf(P), hOf(q));
    if(P.K.hall && q.K.hall) return {ty:"sand", t:0.1, h};
    const cand = [];
    [P, q].forEach(r => { if(r.K.wt && !(r.K.hall)) cand.push(r.K.wt); });
    if(!cand.length || P.K.hall || q.K.hall){ if(P.K.hall || q.K.hall) cand.push("int"); }
    const op = P.K.open || P.K.pass ? P : q.K.open || q.K.pass ? q : null, other = op === P ? q : P;
    if(!cand.length && op){ if(other.K.front) cand.push(other.K.front); else if(other.front) cand.push(other.front); }
    if(other && other.front && op && op.K.pass) return {ty:"glass", t:0.1, h};
    if(!cand.length) cand.push(op && o.ty === "apt" ? "int" : "part");
    let best = null; cand.forEach(k => { const w = _TP_WT[k]; if(w && (!best || w[2] > best[2])) best = w; });
    return {ty:best[0], t:best[1], h};
  };
  // ── the walls: edges of the cells, joined where the wall goes on unchanged ──
  const walls = [], edges = [];                                                          // edges: {hor, p, a, b, A, B, w}
  const scan = (hor) => {
    const P = hor ? Y : X, Q = hor ? X : Y, np = hor ? ny : nx, nq = hor ? nx : ny;
    for(let i = 0; i <= np; i++){
      let cur = null;
      for(let j = 0; j < nq; j++){
        const A = hor ? at(j, i - 1) : at(i - 1, j), B = hor ? at(j, i) : at(i, j);      // A below/left, B above/right
        const w = A || B ? wallOf(A, B) : null;
        if(!w){ cur = null; continue; }
        const key = w.ty + "|" + w.t + "|" + w.h;
        if(!cur || cur.key !== key){ cur = {key, hor, p:P[i], a:Q[j], b:Q[j + 1], ty:w.ty, t:w.t, h:w.h, id:"w" + (walls.length + 1)}; walls.push(cur); }
        else cur.b = Q[j + 1];
        const last = edges[edges.length - 1];
        if(last && last.w === cur && last.A === A && last.B === B) last.b = Q[j + 1];
        else edges.push({hor, p:P[i], a:Q[j], b:Q[j + 1], A, B, w:cur});
      }
    }
  };
  scan(true); scan(false);
  // ── columns ──
  const cols = [], gx = sw ? c.gv : c.gu, gy = sw ? c.gu : c.gv, cs = T.plan === "hall" ? 0.3 : c.tot > 6 ? 0.6 : c.tot > 3 ? 0.5 : c.tot > 1 ? 0.4 : 0.35;
  const inR = (r, x, y, m) => x > r.x0 + m && x < r.x1 - m && y > r.y0 + m && y < r.y1 - m;
  if(o.cols && T.plan !== "small"){
    gx.forEach((x, i) => gy.forEach((y, j) => {
      if(f.roof) return;
      { const t = c.colAt(sw ? y : x, sw ? x : y); x = t[sw ? 1 : 0]; y = t[sw ? 0 : 1]; }
      const hit = rects.filter(r => inR(r, x, y, 0.02)), last = hit[hit.length - 1];
      if(last && (last.R.K.noC || last.R.K.hall || last.R.K.dhNo)) return;               // no column inside a stair, a lift, a shaft or a clear hall
      if(T.plan === "hall" && !rects.some(r => !r.R.K.hall && x >= r.x0 - 0.02 && x <= r.x1 + 0.02 && y >= r.y0 - 0.02 && y <= r.y1 + 0.02)) return;   // the steel frames carry the hall
      if(!rects.some(r => x >= r.x0 - 0.02 && x <= r.x1 + 0.02 && y >= r.y0 - 0.02 && y <= r.y1 + 0.02)) return;
      // flush with the outside face where it stands on an outside wall
      const k = cs / 2 - c.tx / 2, X0 = gx[0], X1 = gx[gx.length - 1], Y0 = gy[0], Y1 = gy[gy.length - 1];
      cols.push({x:_tpR(x === X0 ? x + k : x === X1 ? x - k : x), y:_tpR(y === Y0 ? y + k : y === Y1 ? y - k : y), w:cs});
    }));
  }
  // ── doors ──
  const opens = [], clear = [];                                                          // clear: places furniture keeps out of
  const nearCol = (e, s0, s1) => cols.some(q => Math.abs((e.hor ? q.y : q.x) - e.p) < cs / 2 + 0.22 && (e.hor ? q.x : q.y) + cs / 2 + 0.04 > s0 && (e.hor ? q.x : q.y) - cs / 2 - 0.04 < s1);
  const taken = new Map();
  const freeAt = (e, s0, s1) => !(taken.get(e.w) || []).some(q => s0 < q[1] + 0.1 && s1 > q[0] - 0.1);
  const book = (e, s0, s1) => { const L = taken.get(e.w) || []; L.push([s0, s1]); taken.set(e.w, L); };
  const putDoor = (e, wd, st, into, side, opt) => {
    // the edge less the walls that meet its ends
    const lo = e.a + 0.24, hi = e.b - 0.24; if(hi - lo < 0.62) return null;
    let W = Math.min(wd, _tpC(hi - lo));
    if(W < wd && wd >= 1.5 && st === "double" && W < 1.3) { st = "single"; W = Math.min(1.0, W); }
    W = Math.floor(W * 20) / 20;
    const list = [];
    if(st === "single") list.push(side ? hi - W / 2 - 0.05 : lo + W / 2 + 0.05, side ? lo + W / 2 + 0.05 : hi - W / 2 - 0.05);
    list.push((lo + hi) / 2);
    for(let t = lo + W / 2; t <= hi - W / 2 + 1e-9; t += 0.25) list.push(t);
    cols.forEach(q => { if(Math.abs((e.hor ? q.y : q.x) - e.p) < cs / 2 + 0.22){ const v = e.hor ? q.x : q.y, g = cs / 2 + 0.045 + W / 2; list.push(v - g, v + g); } });   // beside a column
    if(opt && opt.at != null){ const v = lo + W / 2 + (hi - lo - W) * opt.at; list.sort((a, b) => Math.abs(a - v) - Math.abs(b - v)); list.unshift(v); }      // v380: 0 at one end of the wall, 1 at the other
    const t = list.find(v => v - W / 2 >= lo - 1e-6 && v + W / 2 <= hi + 1e-6 && !nearCol(e, v - W / 2, v + W / 2) && freeAt(e, v - W / 2, v + W / 2));
    if(t == null) return null;
    const up = e.B === into;                                                             // the leaf opens into this room
    // the left normal of a wall drawn along +x points up, along +y points left
    const sg = e.hor ? (up ? 1 : -1) : (up ? -1 : 1), C = _tpR(t);
    const q = {w:e.w, c:C, k:"door", st, wd:W, ht:opt && opt.ht || (W >= 2.4 ? 3.0 : st === "roller" ? 3.0 : W > 1.2 ? 2.2 : 2.1), sw:sg, hg:C - e.a < e.b - C ? "a" : "b"};
    if(opt && opt.fr) q.fr = opt.fr;
    opens.push(q); book(e, C - W / 2, C + W / 2);
    const d = st === "double" ? W / 2 : st === "single" ? W : 0.6, g = Math.max(d, 0.8) + 0.15;
    [[1, e.B], [-1, e.A]].forEach(z => { if(!z[1]) return; const x0 = e.hor ? C - W / 2 - 0.05 : e.p + (z[0] > 0 ? 0 : -g), x1 = e.hor ? C + W / 2 + 0.05 : e.p + (z[0] > 0 ? g : 0), y0 = e.hor ? e.p + (z[0] > 0 ? 0 : -g) : C - W / 2 - 0.05, y1 = e.hor ? e.p + (z[0] > 0 ? g : 0) : C + W / 2 + 0.05; clear.push([x0, y0, x1, y1]); });
    q.e = e; q.into = into; return q;
  };
  const of_ = r => edges.filter(e => e.w.ty !== "sep" && (e.A === r || e.B === r)), oth = (e, r) => e.A === r ? e.B : e.A;
  rooms.forEach((r, ri) => {
    const K = r.K, E = of_(r), spec = K.dr || ["single", K.wt === "conc4" ? 1.0 : 0.9];
    r.doors = 0;
    if(r.drs){ if(typeof spDoors === "function") spDoors(r, E, oth, putDoor, opens, book); return; }      // v380: a room of a suite says where its doors and openings are
    if(K.ramp && f.i < 0){                                                               // cars leave it at its foot
      const q = r.rc[0], L = E.filter(e => oth(e, r) && oth(e, r).k === "park" && e.b - e.a > 1.5).sort((a, b) => b.b - a.b), endE = L.filter(e => c.ramp.inn ? (sw ? !e.hor && Math.abs(e.p - q.x1) < 0.01 : e.hor && Math.abs(e.p - q.y1) < 0.01) : true)[0];
      if(endE) [3.6, 3.3, 3.0, 2.7].some(w => putDoor(c.ramp.inn ? endE : Object.assign({}, endE, {a:Math.max(endE.a, endE.b - 4.4)}), w, "open", r, 0, {ht:2.6}));
      return;
    }
    if(K.void === "well" || K.roof || K.ramp && !r.ext) return;
    if(K.open && !r.ext) return;
    const len = e => e.b - e.a, best = L => L.sort((a, b) => len(b) - len(a))[0];
    if(!K.open && !K.ramp){
      let L = [];
      if(typeof r.to === "string") L = E.filter(e => { const q = oth(e, r); return q && q.n === r.to && Math.abs(q.x0 - r.x0) < 40; });
      if(r.to === 1) L = E.filter(e => { const q = oth(e, r); return q && (q.k === "ward" || q.k === "liv"); });
      if(r.teller) L = E.filter(e => { const q = oth(e, r); return q && q.K.open; });
      // v347: a stair beside a cross corridor took its door on the long side, and its flights lay across the 2.7 m (treads of 9 cm): below, the short side is looked for in every space that leads on
      if(!L.length && !K.lift && !K.stair) L = E.filter(e => { const q = oth(e, r); return q && q.k === "cor" && len(e) > 1.5; });
      if(!L.length) L = E.filter(e => { const q = oth(e, r); return q && q.K.open && (!K.lift || q.k === "llob"); });
      if(!L.length) L = E.filter(e => { const q = oth(e, r); return q && q.K.pass && q !== r; });
      if(!L.length && !K.lift && !K.void && !r.ext && !r.solo) L = E.filter(e => { const q = oth(e, r); return q && !q.K.void && !q.K.stair && !q.K.lift && !q.K.wt; });
      if(!L.length && !K.lift && !K.void && !r.ext && !r.solo) L = E.filter(e => { const q = oth(e, r); return q && !q.K.void && !q.K.stair && !q.K.lift && !q.K.ramp && q.k !== "vlt" && len(e) > 1.2; });
      if(!L.length && !K.lift && !K.void && !r.ext && !r.solo) L = E.filter(e => { const q = oth(e, r); return q && q.k === "vlt" && len(e) > 1.2; });         // shut in behind the vault: a store of the vault
      L = L.filter(e => len(e) > 1.05).sort((a, b) => len(b) - len(a));
      if(K.lift){ if(L[0]) putDoor(L[0], 1.0, "slide", r, 0, {}); r.doors++; return; }
      // a stair is entered at the foot of its flights: on a short side
      if(K.stair && L.length > 1){ const b0 = r.rc[0], tall = b0.y1 - b0.y0 > b0.x1 - b0.x0; const q = L.find(e => e.hor === tall); if(q) L = [q]; }
      const e = L[0];
      if(e){
        const st = spec[0], w = r.small ? 0.8 : spec[1], n = len(e) > 14 && !r.nofx ? (len(e) > 34 ? 3 : 2) : 1, op = {fr:K.fr};
        if(n === 1){ if(putDoor(e, w, st, r, ri % 2, op) || putDoor(e, Math.min(w, 1.0), st === "open" ? "open" : "single", r, ri % 2, op) || putDoor(e, 0.8, "single", r, 0, op) || putDoor(e, 0.7, "single", r, 0, op) || L.slice(1).some(x => putDoor(x, 0.9, "single", r, 0, op))) r.doors++;
          else {                                                                         // a column fills the only place for a door: the door wins
            for(let q = cols.length - 1; q >= 0; q--){ const z = cols[q], v = e.hor ? z.x : z.y; if(Math.abs((e.hor ? z.y : z.x) - e.p) < cs / 2 + 0.22 && v > e.a - 0.1 && v < e.b + 0.1) cols.splice(q, 1); }
            if(putDoor(e, Math.min(0.9, e.b - e.a - 0.5), "single", r, 0, op)) r.doors++;
          } }
        else for(let k = 0; k < n; k++){ const a = e.a + (e.b - e.a) * k / n, b = e.a + (e.b - e.a) * (k + 1) / n; if(putDoor(Object.assign({}, e, {a, b}), w, st, r, k % 2, op)) r.doors++; }
      }
      // rooms of a hall open to each other; a technical room also opens to a second corridor when it has one
      if(r.k === "dh" || r.k === "srv" && len(e || {a:0, b:0}) > 8){ const L2 = E.filter(x => x !== e && oth(x, r) && oth(x, r).K.open && len(x) > 2.4 && (!e || Math.abs(x.p - e.p) > 1)); if(L2[0] && putDoor(L2[0], spec[1], spec[0], r, 1, {fr:K.fr})) r.doors++; }
      if(r.k === "hall"){ const L3 = E.filter(x => { const q = oth(x, r); return q && q.k === "hall" && q.id > r.id; }); if(L3[0] && len(L3[0]) > 6) putDoor(L3[0], 4, "open", r, 0, {ht:4}); }
      if(r.k === "crac"){ const L2 = E.filter(x => oth(x, r) && oth(x, r).k === "dh" && len(x) > 2); if(L2[0]) putDoor(L2[0], 1.0, "single", r, 0, {}); }
    }
    // to the outside
    if(r.ext && f.i === 0){
      const out = E.filter(e => !oth(e, r));
      const front = out.filter(e => e.hor && Math.abs(e.p - Y[0]) < 0.01), L = (front.length ? front : out).sort((a, b) => len(b) - len(a));
      if(K.ramp){ const e = out.filter(e => (sw ? !e.hor && Math.abs(e.p - r.rc[0].x0) < 0.01 : e.hor && Math.abs(e.p - r.rc[0].y0) < 0.01))[0]; if(e && [3.6, 3.3, 3.0, 2.7, 2.4].some(w => putDoor(e, w, r.out ? "open" : "roller", r, 0, {ht:r.out ? 1.1 : 3}))) r.doors++; }
      else if(r.k === "lob" || r.k === "shop"){ const e = L[0]; if(e){ if(putDoor(e, Math.min(2.4, Math.max(1.6, len(e) * 0.3)), "slide", r, 0, {}) || putDoor(e, 1.0, "single", r, 0, {})) r.doors++; } }
      // v347: a narrower door, or another side, where 2.4 m does not fit: a small empty building had no way in
      else if(r.k === "icu" || r.shell){ if(L.some(e => putDoor(e, 2.4, "slide", r, 0, {}) || putDoor(e, 1.6, "double", r, 0, {}) || putDoor(e, 1.0, "single", r, 0, {}))) r.doors++; }
      else { const e = L[0], big = /Generator|Transformer|Loading|Compressor/.test(r.n); if(e){ putDoor(e, big ? 2.4 : r.solo ? 1.0 : Math.min(1.6, spec[1]), big ? (r.load || /Loading/.test(r.n) ? "roller" : "double") : r.solo ? "single" : spec[0], r, 0, {fr:""}); r.doors++; } }
    }
    if(r.load && r.k === "hall" && f.i === 0){                                           // loading doors along the outside
      const L = E.filter(e => !oth(e, r)).sort((a, b) => len(b) - len(a)), e = L[0];
      if(e){ const n = Math.max(1, Math.min(6, Math.floor(len(e) / (r.main ? 9 : 7)))); for(let k = 0; k < n; k++) putDoor(Object.assign({}, e, {a:e.a + len(e) * k / n, b:e.a + len(e) * (k + 1) / n}), 4, "roller", r, 0, {ht:4.5}); }
      const x = L[1] || L[0]; if(x) putDoor(x, 1.0, "single", r, 1, {});
    }
  });
  // a stair that touches an outside wall leads out on the ground floor; so does
  // the end of a corridor
  if(f.i === 0) rooms.forEach(r => {
    if(r.K.stair){                                                                       // by the foot of the flights, never through a landing
      const D = opens.filter(q => q.k === "door" && q.into === r).map(q => q.e)[0], e = D && of_(r).find(x => !oth(x, r) && x.hor !== D.hor && x.b - x.a > 2.2);
      if(e) putDoor(D.p - e.a < e.b - D.p ? Object.assign({}, e, {b:e.a + 1.6}) : Object.assign({}, e, {a:e.b - 1.6}), 1.0, "single", r, 1, {fr:""});
    }
    if(r.k === "cor" && !c.mini) of_(r).filter(e => !oth(e, r) && e.b - e.a > 1.0 && e.b - e.a < 5).forEach(e => putDoor(e, Math.min(1.6, e.b - e.a - 0.6), e.b - e.a > 1.8 ? "double" : "single", r, 0, {}));
  });
  if(f.roof) rooms.forEach(r => { if(!r.house || r.K.lift) return; const L = of_(r).filter(e => { const q = oth(e, r); return q && q.K.roof && e.b - e.a > 1.2; }).sort((a, b) => (b.b - b.a) - (a.b - a.a)); if(L[0] && (r.k !== "stair" || !rooms.some(q => q.k === "llob"))) putDoor(L[0], 1.0, "single", r, 0, {}); });
  // ── windows ──
  if(!f.roof && f.i >= 0) edges.forEach(e => {
    if(e.w.ty === "sep") return;
    const r = !e.A ? e.B : !e.B ? e.A : e.A.k === "well" ? e.B : e.B.k === "well" ? e.A : null;
    if(!r || r.K.void || r.nw) return;
    const out = !e.A || !e.B, K = r.K;
    if(K.hall){                                                                          // a row of high windows along the hall
      if(!out || e.b - e.a < 6) return;
      const n = Math.floor((e.b - e.a) / 6); for(let k = 0; k < n; k++){ const t = e.a + (e.b - e.a) * (k + 0.5) / n; if(freeAt(e, t - 1.5, t + 1.5)){ opens.push({w:e.w, c:_tpR(t), k:"win", st:"fixed", wd:3.0, ht:1.2, sill:_tpC(Math.max(3, r.hh - 2.2))}); book(e, t - 1.5, t + 1.5); } }
      return;
    }
    let W = K.win; if(r.k === "lob" || r.k === "shop") W = [2.4, Math.min(2.8, wallH - 0.7), 0.2];
    if(!W || (o.ty === "dc" && r.hall)) return;
    if(f.i === 0 && /Vault|Server|vault/.test(r.n)) return;
    // break the edge at the columns and at what is already there
    const cuts = cols.filter(q => Math.abs((e.hor ? q.y : q.x) - e.p) < cs / 2 + 0.25).map(q => (e.hor ? q.x : q.y)).filter(t => t > e.a - cs && t < e.b + cs).map(t => [t - cs / 2 - 0.06, t + cs / 2 + 0.06])
      .concat((taken.get(e.w) || []).map(q => [q[0] - 0.2, q[1] + 0.2])).sort((a, b) => a[0] - b[0]);
    let s = e.a + 0.3; const segs = [];
    cuts.forEach(q => { if(q[0] > s) segs.push([s, Math.min(q[0], e.b - 0.3)]); s = Math.max(s, q[1]); });
    if(e.b - 0.3 > s) segs.push([s, e.b - 0.3]);
    segs.forEach(q => {
      const a = q[1] - q[0]; if(a < 0.6) return;
      const n = Math.max(1, Math.round((a + 0.6) / (W[0] + 0.75))), w = Math.floor(Math.min(W[0], a / n - (n > 1 ? 0.4 : 0.1)) * 10) / 10;
      if(w < 0.5) return;
      const h = Math.min(W[1], wallH - W[2] - 0.35);
      for(let k = 0; k < n; k++){ const t = q[0] + a * (k + 0.5) / n; opens.push({w:e.w, c:_tpR(t), k:"win", st:w >= 1.5 ? "slide" : w <= 0.7 ? "casement" : "casement", wd:w, ht:_tpC(h), sill:W[2]}); book(e, t - w / 2, t + w / 2); }
    });
  });
  // ── tags, numbers ──
  const lv = f.lb, pre = k => (k === "win" ? "W" : "D") + "-" + lv + "-";
  const oo = opens.slice().sort((a, b) => a.k === b.k ? (b.w.hor ? -b.w.p : 0) - (a.w.hor ? -a.w.p : 0) || a.w.p - b.w.p || a.c - b.c : a.k < b.k ? -1 : 1);
  const cnt = {door:0, win:0};
  const outO = oo.map((q, i) => {
    const r = {id:"o" + (i + 1), w:q.w.id, at:_tpR(q.c - q.w.a), k:q.k, st:q.st, wd:q.wd, ht:q.ht, tag:pre(q.k) + String(++cnt[q.k]).padStart(2, "0")};
    if(q.k === "win") r.sill = q.sill; else { r.sw = q.sw; if(q.hg === "b") r.hg = "b"; if(q.fr) r.fr = q.fr; }
    if(q.ac) r._ac = q.ac;
    return r;
  });
  const outW = walls.filter(w => w.b - w.a > 0.01).map(w => { const a = w.hor ? [w.a, w.p] : [w.p, w.a], b = w.hor ? [w.b, w.p] : [w.p, w.b], r = {id:w.id, a, b, ty:w.ty, t:w.t}; if(w.ty !== "sep") r.h = _tpC(w.h); return r; });
  // the largest clear rectangle of a room: where its name stands and its furniture goes
  const bigRect = r => {
    let best = null;
    const cells = []; for(let i = 0; i < nx; i++) for(let j = 0; j < ny; j++) if(at(i, j) === r) cells.push([i, j]);
    if(r.rc.length === 1 || cells.length > 1500){                                        // one rectangle: grow from its middle cells only if nothing cuts it
      const q = r.rc[0]; if(!cells.length) return null;
      const full = (q.x1 - q.x0) * (q.y1 - q.y0), area = cells.reduce((s, [i, j]) => s + (X[i + 1] - X[i]) * (Y[j + 1] - Y[j]), 0);
      if(Math.abs(full - area) < 0.05) return [q.x0, q.y0, q.x1, q.y1];
    }
    const step = Math.max(1, Math.ceil(cells.length / 250));
    for(let z = 0; z < cells.length; z += step){
      const [i, j] = cells[z];
      let maxJ = ny;
      for(let k = i; k < nx && at(k, j) === r; k++){
        let q = j; while(q < maxJ && at(k, q) === r) q++;
        maxJ = q;
        const A = (X[k + 1] - X[i]) * (Y[maxJ] - Y[j]), m = Math.min(X[k + 1] - X[i], Y[maxJ] - Y[j]), sc = A * Math.min(1, m / 3);
        if(!best || sc > best.sc) best = {sc, r:[X[i], Y[j], X[k + 1], Y[maxJ]]};
      }
    }
    return best && best.r;
  };
  const numPre = f.roof ? "R" : f.i < 0 ? "B" + (-f.i) : f.i === 0 ? "G" : String(f.i);
  rooms.forEach(r => { r.big = bigRect(r); });
  // a room that others cut in two has a name in each part
  const parts = r => {
    if(r.rc.length < 2 && r.k !== "park" && r.k !== "cor") return [];
    const seen = new Set(), C = []; for(let i = 0; i < nx; i++) for(let j = 0; j < ny; j++) if(at(i, j) === r && !seen.has(i * 10000 + j)){
      const S = [[i, j]], g = {A:0, r:null, s:0}; seen.add(i * 10000 + j);
      while(S.length){ const [a, b] = S.pop(), z = (X[a + 1] - X[a]) * (Y[b + 1] - Y[b]); g.A += z;
        [[a + 1, b], [a - 1, b], [a, b + 1], [a, b - 1]].forEach(([p, q]) => { if(p >= 0 && q >= 0 && p < nx && q < ny && at(p, q) === r && !seen.has(p * 10000 + q)){ seen.add(p * 10000 + q); S.push([p, q]); } });
        let k = a, l = b; while(k + 1 < nx && at(k + 1, b) === r) k++; const ok = t => { for(let m = a; m <= k; m++) if(at(m, t) !== r) return false; return true; }; while(l + 1 < ny && ok(l + 1)) l++;
        const w = X[k + 1] - X[a], h = Y[l + 1] - Y[b], sc = w * h * Math.min(1, Math.min(w, h) / 3); if(sc > g.s){ g.s = sc; g.r = [X[a], Y[b], X[k + 1], Y[l + 1]]; } }
      C.push(g); }
    const b = r.big, cx = (b[0] + b[2]) / 2, cy = (b[1] + b[3]) / 2; if(C.length < 2) return [];
    const has = g => cx > g.r[0] - 0.01 && cx < g.r[2] + 0.01 && cy > g.r[1] - 0.01 && cy < g.r[3] + 0.01, main = C.find(has) || C.slice().sort((p, q) => q.A - p.A)[0];
    return C.filter(g => g !== main && g.A > 2.5 && Math.min(g.r[2] - g.r[0], g.r[3] - g.r[1]) > 0.9).map(g => Object.assign({}, r, {big:g.r}));
  };
  const listR = rooms.filter(r => r.big).concat(...rooms.filter(r => r.big).map(parts)).sort((a, b) => (a.big[1] + a.big[3]) - (b.big[1] + b.big[3]) || a.big[0] - b.big[0]);
  const rowKey = r => Math.round((r.big[1] + r.big[3]) / 2 / 3);
  listR.sort((a, b) => rowKey(a) - rowKey(b) || a.big[0] - b.big[0]);
  let no = 0;
  const cnt2 = {}; listR.forEach(r => { cnt2[r.n] = (cnt2[r.n] || 0) + 1; });
  const seq = {}, outR = listR.map((r, i) => {
    let nm = r.n; if(cnt2[nm] > 1 && !/\d$/.test(nm) && !/^(Bath|Store|Corridor|Shaft|Duct|Hall|Kitchen|Bedroom)$/.test(nm)){ seq[nm] = (seq[nm] || 0) + 1; nm += " " + seq[nm]; }
    r.nm = nm;
    const b = r.big, q = {id:"r" + (i + 1), x:_tpR((b[0] + b[2]) / 2), y:_tpR((b[1] + b[3]) / 2), nm, no:numPre + String(++no).padStart(2, "0")};
    if(r.K.c) q.c = r.K.c;
    if(!f.roof && !r.K.void && !r.K.lift && !r.K.stair){ if(!r.K.hall) q.h = _tpC(Math.min(3.0, f.h - o.st - 0.35)); if(r.K.cl && !r.nofx || r.K.cl && r.teller) q.cl = r.K.cl; if(r.k === "park" || r.k === "ramp") delete q.h; }
    if(r.K.hall){ q.rf = "sand"; q.rs = "gable"; q.rt = 80; q.fsp = Math.round(c.o.bay * 10) / 10; }
    else if(c.tot === 1 && T.plan !== "hall" || T.plan === "hall" && f.last && !r.K.hall) q.rf = "slab";
    if(r.sk){ q.use = r.use; q._sk = r.sk; if(r.hc) q.h = r.hc; if(r.cl != null){ if(r.cl) q.cl = r.cl; else delete q.cl; } if(r.spr && typeof ceOfPlan === "function") ceOfPlan(q, r.spr); }      // v380
    return q;
  });
  // ── the objects at their real size ──
  const fx = [], items = [], nid = {n:0};
  const put = (k, x, y, a, w, dp, p, fl) => { const q = {id:"f" + (++nid.n), k, x:_tpR(x), y:_tpR(y), a:a || 0, w:_tpC(w), dp:_tpC(dp)}; if(p) q.p = p; if(fl) q.fl = 1; fx.push(q); return q; };
  rooms.forEach(r => {
    const b = r.rc[0]; if(!b) return;
    const w = b.x1 - b.x0, h = b.y1 - b.y0, cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2, th = 0.2;
    if(r.K.stair){
      // the flights start at the door: the landing is at the far end
      const D = opens.filter(q => q.k === "door" && q.e && (q.e.A === r || q.e.B === r) && oth(q.e, r)).map(q => q.e)[0], S = _tpStair(f.roof ? o.hT : f.h);
      const along = D ? D.hor : w < h, L = (along ? h : w) - th, B = (along ? w : h) - th, dp = Math.min(L - 0.2, Math.max(2.6, Math.min(S.dp, L - 1.0)));
      const far = D ? (D.p < (along ? cy : cx) ? 1 : -1) : 1;                            // the end away from the door
      const m = (L - dp) / 2 * far;
      put("stairU", along ? cx : cx + m, along ? cy + m : cy, along ? (far > 0 ? 0 : 180) : (far > 0 ? 270 : 90), B, dp, {n:S.n, dn:f.roof ? 1 : 0, rm:r.n});
    } else if(r.K.lift){
      const D = opens.filter(q => q.k === "door" && q.e && (q.e.A === r || q.e.B === r)).map(q => q.e)[0], along = D ? D.hor : w < h, far = D ? (D.p < (along ? cy : cx) ? 1 : -1) : 1;
      put("lift", cx, cy, along ? (far > 0 ? 0 : 180) : (far > 0 ? 270 : 90), (along ? w : h) - th - 0.04, (along ? h : w) - th - 0.04, {rm:r.n});
    } else if(r.K.void && typeof DW_FX !== "undefined" && DW_FX[r.K.void]){
      put(r.K.void, cx, cy, 0, w - th, h - th, {rm:r.n});
    } else if(r.K.ramp){
      // it falls from the street (the bottom, or the left when turned) inwards
      const dn = f.i === 0, run = c.ramp.run - 0.3, x = sw ? b.x0 + 0.15 + run / 2 : cx, y = sw ? cy : b.y0 + 0.15 + run / 2;
      put("ramp", x, y, sw ? (dn ? 270 : 90) : (dn ? 0 : 180), (sw ? h : w) - 0.3, run, {rise:_tpC(o.hB), dn:dn ? 1 : 0});
    }
  });
  if(o.furn || o.racks) _tpFurnish(c, f, rooms, cols, cs, clear, put, items);
  if(f.park) _tpParking(c, f, rects, cols, cs, items);
  // ── grid and dimensions ──
  const ox = c.ramp && !c.ramp.inn && !sw ? 4.4 : 0, oy = c.ramp && !c.ramp.inn && sw ? 4.4 : 0;
  const grids = [], dims = [], big = Math.max(o.L, o.W), k = big > 120 ? 2 : big > 60 ? 1.3 : 1, x0 = gx[0], x1 = gx[gx.length - 1], y0 = gy[0], y1 = gy[gy.length - 1];
  if(T.plan !== "small"){
    const L = "ABCDEFGHJKLMNPQRSTUVWXYZ", e1 = 4.2 * k, e2 = 1.4 * k, let_ = i => i < 24 ? L[i] : L[Math.floor(i / 24) - 1] + L[i % 24];
    gx.forEach((x, i) => grids.push({id:"g" + (grids.length + 1), a:[x, _tpR(y0 - e1 - oy)], b:[x, _tpR(y1 + e2)], lb:String(i + 1), bb:"a"}));
    gy.forEach((y, i) => grids.push({id:"g" + (grids.length + 1), a:[_tpR(x0 - e1 - ox), y], b:[_tpR(x1 + e2), y], lb:let_(i), bb:"a"}));
  }
  if(o.dims){
    const d = (a, b, off, ty) => dims.push({id:"d" + (dims.length + 1), a, b, o:_tpR(off), ty});
    const ex = c.tx / 2;
    if(T.plan !== "small"){
      for(let i = 0; i + 1 < gx.length; i++) d([gx[i], _tpR(y0 - ex)], [gx[i + 1], _tpR(y0 - ex)], -1.5 * k - oy, "h");
      for(let i = 0; i + 1 < gy.length; i++) d([_tpR(x0 - ex), gy[i]], [_tpR(x0 - ex), gy[i + 1]], 1.5 * k + ox, "v");
    }
    const XX = c.swap ? [c.v0, c.v1] : [c.u0, c.u1], YY = c.swap ? [c.u0, c.u1] : [c.v0, c.v1], k2 = T.plan === "small" ? 0.8 : 2.8 * k;
    d([_tpR(XX[0] - ex), _tpR(YY[0] - ex)], [_tpR(XX[1] + ex), _tpR(YY[0] - ex)], -k2 - oy, "h");
    d([_tpR(XX[0] - ex), _tpR(YY[0] - ex)], [_tpR(XX[0] - ex), _tpR(YY[1] + ex)], k2 + ox, "v");
  }
  return {walls:outW, opens:outO, rooms:outR, cols:cols.map((q, i) => ({id:"c" + (i + 1), x:q.x, y:q.y, w:q.w, dp:q.w, sh:"r", a:0})), grids, dims, fx, items, _rooms:rooms};
}

// ── Furniture and equipment ──────────────────────────────────────────────────
// Everything stands clear of the walls, the columns, the door swings and what
// is already there; what does not fit is left out.
function _tpFurnish(c, f, rooms, cols, cs, clear, put, items){
  const o = c.o, lv = f.lb;
  let rkN = 0, crN = 0;
  rooms.forEach(r => {
    if(!r.big || r.nofx) return;
    const kind = r.K.fx; if(!kind) return;
    const t = 0.13, b = [r.big[0] + t, r.big[1] + t, r.big[2] - t, r.big[3] - t], w = b[2] - b[0], h = b[3] - b[1], area = w * h, used = [];
    if(w < 1 || h < 1) return;
    // which wall has the door, which the window
    const free = (x0, y0, x1, y1, m) => {
      const g = m || 0;
      if(x0 < b[0] - 1e-6 || y0 < b[1] - 1e-6 || x1 > b[2] + 1e-6 || y1 > b[3] + 1e-6) return false;
      if(clear.some(q => x0 < q[2] && x1 > q[0] && y0 < q[3] && y1 > q[1])) return false;
      if(cols.some(q => x0 < q.x + cs / 2 && x1 > q.x - cs / 2 && y0 < q.y + cs / 2 && y1 > q.y - cs / 2)) return false;
      return !used.some(q => x0 < q[2] + g && x1 > q[0] - g && y0 < q[3] + g && y1 > q[1] - g);
    };
    const add = (k, x, y, a, ww, dp, m, p) => {                                          // an object by its middle
      const q = Math.abs(a % 180) === 90, W = q ? dp : ww, D = q ? ww : dp, R = [x - W / 2, y - D / 2, x + W / 2, y + D / 2];
      if(!free(R[0], R[1], R[2], R[3], m)) return null;
      used.push(R); return o.furn ? put(k, x, y, a, ww, dp, p) : null;
    };
    // against a wall: n top, s bottom, w left, e right; t: along it from its start
    const wall = (sd, t, k, ww, dp, m, p) => sd === "n" ? add(k, b[0] + t, b[3] - dp / 2, 0, ww, dp, m, p) : sd === "s" ? add(k, b[0] + t, b[1] + dp / 2, 180, ww, dp, m, p) : sd === "w" ? add(k, b[0] + dp / 2, b[1] + t, 90, ww, dp, m, p) : add(k, b[2] - dp / 2, b[1] + t, 270, ww, dp, m, p);
    const len = sd => sd === "n" || sd === "s" ? w : h;
    const row = (sd, k, ww, dp, gap, max, m) => { const L = len(sd), n = Math.min(max || 99, Math.floor((L + gap) / (ww + gap))); let c2 = 0; for(let i = 0; i < n; i++) if(wall(sd, (L - n * (ww + gap) + gap) / 2 + i * (ww + gap) + ww / 2, k, ww, dp, m)) c2++; return c2; };
    // the door's wall is the front; the back faces it
    const dq = clear.find(q => q[0] < b[2] && q[2] > b[0] && q[1] < b[3] && q[3] > b[1]);
    let front = "s"; if(dq){ const ds = {s:Math.abs(dq[1] - b[1]), n:Math.abs(dq[3] - b[3]), w:Math.abs(dq[0] - b[0]), e:Math.abs(dq[2] - b[2])}; front = Object.keys(ds).sort((p, q) => ds[p] - ds[q])[0]; }
    const op = {s:"n", n:"s", w:"e", e:"w"}, back = op[front], sideA = front === "s" || front === "n" ? "w" : "s", sideB = op[sideA];
    const cx = (b[0] + b[2]) / 2, cy = (b[1] + b[3]) / 2;
    const deskAt = (x, y, a, m) => { const q = add("desk", x, y, a, 1.4, 0.7, m == null ? 0.05 : m); if(q){ const g = a * Math.PI / 180, dx = Math.sin(g) * 0.62, dy = -Math.cos(g) * 0.62; add("chair", x + dx, y + dy, a + 180, 0.5, 0.5, 0); } return q; };
    if(kind === "off"){
      const n = Math.max(1, Math.min(4, Math.floor(area / 9)));
      for(let i = 0, k = 0; i < 8 && k < n; i++){ const sd = [sideA, sideB][i % 2], L = len(sd), ts = back === "n" || back === "e" ? L - 1.0 - Math.floor(i / 2) * 2.0 : 1.0 + Math.floor(i / 2) * 2.0; const x = sd === "w" ? b[0] + 0.75 : sd === "e" ? b[2] - 0.75 : b[0] + ts, y = sd === "s" ? b[1] + 0.75 : sd === "n" ? b[3] - 0.75 : b[1] + ts; if(ts > 0.75 && ts < L - 0.75 && deskAt(x, y, {w:270, e:90, s:0, n:180}[sd])) k++; }
      wall(front, len(front) - 0.7, "cab", 1.2, 0.45, 0.02) || wall(front, 0.7, "cab", 1.2, 0.45, 0.02);
    } else if(kind === "opn" || kind === "noc" || kind === "trn"){
      // rows of desks, back to back, with a way round them
      const px = 1.5, py = kind === "opn" ? 3.2 : 1.9, mx = 0.9, my = 0.7, nx = Math.max(1, Math.floor((w - 2 * mx) / px)), ny = Math.max(1, Math.floor((h - 2 * my + (py - (kind === "opn" ? 2.6 : 1.3))) / py)), sx = b[0] + (w - nx * px) / 2 + px / 2;
      let cnt = 0;
      for(let j = 0; j < ny; j++) for(let i = 0; i < nx; i++){
        if(cnt > 60) break;
        if(nx > 5 && i % 5 === 4) continue;                                              // an aisle after every four desks
        const x = sx + i * px, y0 = b[1] + (h - (ny - 1) * py) / 2 + j * py;
        if(kind === "opn"){ if(deskAt(x, y0 + 0.36, 180, 0)) cnt++; if(deskAt(x, y0 - 0.36, 0, 0)) cnt++; } else if(deskAt(x, y0, 0)) cnt++;
      }
      if(kind === "opn") row(back === "n" || back === "s" ? sideB : back, "cab", 1.2, 0.45, 0.1, 3, 0.02);
    } else if(kind === "mgr"){
      const ax = back === "n" || back === "s";
      deskAt(ax ? cx : back === "e" ? b[2] - 1.35 : b[0] + 1.35, ax ? (back === "n" ? b[3] - 1.35 : b[1] + 1.35) : cy, {n:180, s:0, e:90, w:270}[back]);
      wall(back, len(back) / 2, "cab", 1.8, 0.45, 0.02);
      wall(sideA, len(sideA) / 2, "sofa", Math.min(2, len(sideA) - 0.4), 0.85, 0.1); if(w > 4 && h > 4) add("rtable", front === "s" || front === "n" ? b[2] - 1.1 : cx, front === "s" ? b[1] + 1.3 : front === "n" ? b[3] - 1.3 : cy, 0, 1.1, 1.1, 0.3);
    } else if(kind === "meet"){
      const hor = w >= h, L = hor ? w : h, B = hor ? h : w, tl = Math.max(1.4, Math.min(6, L - 2.4)), tw = Math.min(1.4, Math.max(0.8, B - 2.6));
      if(L > 3.2 && B > 2.4) add("meet", cx, cy, hor ? 0 : 90, tl, tw, 0); else add("rtable", cx, cy, 0, 1.1, 1.1, 0);
    } else if(kind === "lob"){
      const q = [[cx, b[3] - 1.4, 0], [cx, cy, 0], [b[0] + 1.6, cy, 270], [b[2] - 1.6, cy, 90]];
      q.some(z => add("counter", z[0], z[1], z[2], Math.min(3.0, w * 0.45), 0.7, 0.3));
      row(sideA, "sofa", 2.0, 0.85, 0.3, 3, 0.05); row(sideB, "sofa", 2.0, 0.85, 0.3, 3, 0.05);
    } else if(kind === "shop"){
      const n = Math.floor((w - 1) / 2.6); for(let i = 0; i < Math.min(n, 8); i++) add("counter", b[0] + (w - n * 2.6) / 2 + 1.3 + i * 2.6, b[3] - 1.3, 180, 2.0, 0.7, 0.05);
      for(let j = 0; j < 2; j++) for(let i = 0; i < Math.min(4, Math.floor(w / 3)); i++) add("sofa", b[0] + 1.6 + i * 2.5, cy - 0.6 - j * 1.4, 180, 2.0, 0.75, 0.05);
    } else if(kind === "wait"){ const nr = Math.max(1, Math.floor((h - 1) / 1.7)); for(let j = 0; j < nr; j++) for(let i = 0; i < Math.floor((w - 0.6) / 2.2); i++) add("sofa", b[0] + 1.3 + i * 2.2, b[1] + 1 + j * 1.7, 180, 2.0, 0.75, 0.05);
    } else if(kind === "wcm" || kind === "wcf"){
      const sd = len(sideA) >= len(back) ? sideA : back, os = op[sd], n = Math.max(1, Math.min(6, Math.floor(len(sd) / 1.0)));
      for(let i = 0; i < n; i++) wall(sd, len(sd) / n * (i + 0.5), "wc", 0.4, 0.7, 0.1);
      if(kind === "wcm" && len(os) > 3) for(let i = 0; i < Math.min(3, Math.floor(len(os) / 1.6)); i++) wall(os, len(os) - 0.5 - i * 0.8, "urinal", 0.4, 0.35, 0.05);
      for(let i = 0; i < Math.min(3, Math.floor(len(os) / 1.8)); i++) wall(os, 0.5 + i * 0.75, "basin", 0.55, 0.45, 0.05);
    } else if(kind === "bath"){ wall(back, 0.45, "wc", 0.4, 0.7, 0.02) || wall(sideA, 0.45, "wc", 0.4, 0.7, 0.02); wall(back, len(back) - 0.5, "shower", 0.9, 0.9, 0.02) || wall(sideB, len(sideB) - 0.5, "shower", 0.9, 0.9, 0.02); wall(sideA, len(sideA) / 2, "basin", 0.5, 0.42, 0.02) || wall(sideB, len(sideB) / 2, "basin", 0.5, 0.42, 0.02);
    } else if(kind === "pan" || kind === "kit"){ wall(back, 0.6, "sink", 0.9, 0.55, 0) || wall(sideA, 0.6, "sink", 0.9, 0.55, 0); wall(back, 1.8, "cab", 1.4, 0.6, 0.02); wall(sideA, len(sideA) / 2, "cab", 1.4, 0.6, 0.02); if(area > 9) add("rtable", cx, cy, 0, 1.0, 1.0, 0.3);
    } else if(kind === "cant"){ for(let x = b[0] + 1.6; x < b[2] - 1.2; x += 2.9) for(let y = b[1] + 1.6; y < b[3] - 1.6; y += 2.3) add("meet", x, y, 0, 1.6, 0.8, 0.2); wall(back, len(back) / 2, "counter", Math.min(4, len(back) * 0.5), 0.7, 0.4);
    } else if(kind === "sto"){ row(sideA, "cab", 1.2, 0.5, 0.05, 8, 0.02); if(Math.min(w, h) > 2.2) row(sideB, "cab", 1.2, 0.5, 0.05, 8, 0.02);
    } else if(kind === "chg"){ row(sideA, "cab", 1.0, 0.5, 0.02, 8, 0.01); wall(back, 0.6, "shower", 0.9, 0.9, 0.05); wall(back, 1.7, "shower", 0.9, 0.9, 0.05); wall(sideB, len(sideB) / 2, "basin", 0.55, 0.45, 0.05);
    } else if(kind === "clin"){ wall(sideA, len(sideA) * 0.62, "bed", 0.75, 1.9, 0.05) || wall(back, 0.6, "bed", 0.75, 1.9, 0.05); deskAt(front === "s" || front === "n" ? b[2] - 1.1 : cx, front === "s" ? b[1] + h * 0.55 : front === "n" ? b[3] - h * 0.55 : b[1] + 1.1, front === "s" || front === "n" ? 90 : 0); wall(back, len(back) - 0.5, "basin", 0.55, 0.45, 0.05);
    } else if(kind === "ward"){ const n = area > 26 ? 2 : 1; for(let i = 0; i < n; i++) wall(sideA, front === "s" || front === "w" ? len(sideA) - 1.4 - i * 2.5 : 1.4 + i * 2.5, "bed", 1.0, 2.1, 0.4); wall(sideB, front === "s" || front === "w" ? len(sideB) - 0.9 : 0.9, "cab", 1.0, 0.55, 0.02); wall(back, len(back) - 0.6, "chair", 0.6, 0.6, 0.05);
    } else if(kind === "icu"){ const hor = w >= h, a = hor ? "n" : "w", z = hor ? "s" : "e", D = hor ? h : w; row(a, "bed", 1.0, 2.1, 1.7, 10, 0.3); if(D > 6.2) row(z, "bed", 1.0, 2.1, 1.7, 10, 0.3); if(D > 7 && Math.max(w, h) > 7) add("counter", cx, cy, 0, 2.4, 0.7, 0.2);
    } else if(kind === "ot"){ add("table", cx, cy, w >= h ? 0 : 90, 2.0, 0.6, 0.6); row(back, "cab", 1.2, 0.45, 0.1, 2, 0.05); wall(sideA, 0.9, "table", 1.0, 0.5, 0.05);
    } else if(kind === "xray"){ add("table", cx, cy, w >= h ? 0 : 90, 2.2, 0.8, 0.5); wall(sideB, 0.9, "desk", 1.2, 0.6, 0.05);
    } else if(kind === "lab"){ row(sideA, "desk", 1.6, 0.7, 0, 8, 0); row(sideB, "desk", 1.6, 0.7, 0, 8, 0); if(Math.min(w, h) > 4.6) add("table", cx, cy, w >= h ? 0 : 90, Math.max(1.6, Math.max(w, h) - 3), 1.2, 0.8);
    } else if(kind === "nur"){ const hor = front === "s" || front === "n"; add("counter", hor ? cx : front === "w" ? b[0] + 1.6 : b[2] - 1.6, hor ? (front === "s" ? b[1] + 1.6 : b[3] - 1.6) : cy, {s:0, n:180, w:270, e:90}[front], Math.max(1.8, len(front) - 1.4), 0.7, 0); row(back, "desk", 1.4, 0.7, 0.2, 3, 0.05);
    } else if(kind === "liv"){ wall(back, len(back) * 0.45, "sofa", Math.min(2.4, len(back) - 0.6), 0.9, 0.05); const hz = back === "n" || back === "s"; add("table", hz ? b[0] + w * 0.45 : back === "e" ? b[2] - 1.9 : b[0] + 1.9, hz ? (back === "n" ? b[3] - 1.9 : b[1] + 1.9) : b[1] + h * 0.45, hz ? 0 : 90, 1.1, 0.6, 0.1); if(area > 20) add("meet", cx, hz ? (back === "n" ? b[1] + h * 0.52 : b[3] - h * 0.52) : cy, 0, 1.6, 0.9, 0.3);
    } else if(kind === "bed"){ const bw = area > 10 ? 1.6 : 1.0; wall(sideB, len(sideB) / 2, "bed", bw, 2.0, 0.05) || wall(sideA, len(sideA) / 2, "bed", bw, 2.0, 0.05) || wall(back, len(back) / 2, "bed", bw, 2.0, 0.05); wall(sideA, len(sideA) * 0.75, "cab", Math.min(1.8, len(sideA) * 0.5), 0.6, 0.05);
    } else if((kind === "dh" || kind === "srv") && o.racks){
      // rows of racks, fronts facing across the cold aisle: 1.8 m cold, 1.2 m hot
      const hor = w >= h, L = hor ? w : h, B = hor ? h : w, rd = 1.2, rw = 0.6, cold = 1.8, hot = 1.2, end = kind === "dh" ? 1.8 : 1.0, side = kind === "dh" ? 1.5 : 1.0;
      const pair = 2 * rd + cold, nr = [];
      if(B >= 2 * side + pair){ const n = Math.max(1, Math.floor((B - 2 * side + hot) / (pair + hot))), s = (B - (n * pair + (n - 1) * hot)) / 2; for(let i = 0; i < n; i++){ const y = s + i * (pair + hot); nr.push([y + rd / 2, 1], [y + rd + cold + rd / 2, -1]); } }
      else if(B >= 2.9) nr.push([B - rd / 2 - 0.75, -1]);
      let n = Math.max(0, Math.floor((L - 2 * end) / rw)); if(kind === "srv") n = Math.min(n, 8);
      const gap = n > 24 ? 1 : 0, per = gap ? Math.floor((n - 2) / 2) : n, u0 = (L - (gap ? 2 * per * rw + 1.2 : per * rw)) / 2;
      nr.forEach(([y, s], ri) => { for(let q = 0; q < (gap ? 2 : 1); q++) for(let i = 0; i < per; i++){
        if(items.length >= 420) return;
        const u = u0 + q * (per * rw + 1.2) + (i + 0.5) * rw, x = hor ? b[0] + u : b[0] + y, yy = hor ? b[1] + y : b[1] + u;
        const X0 = x - (hor ? rw : rd) / 2, Y0 = yy - (hor ? rd : rw) / 2, X1 = X0 + (hor ? rw : rd), Y1 = Y0 + (hor ? rd : rw);
        if(X0 < b[0] + 0.05 || Y0 < b[1] + 0.05 || X1 > b[2] - 0.05 || Y1 > b[3] - 0.05 || clear.some(z => X0 < z[2] && X1 > z[0] && Y0 < z[3] && Y1 > z[1]) || cols.some(z => X0 < z.x + cs / 2 + 0.03 && X1 > z.x - cs / 2 - 0.03 && Y0 < z.y + cs / 2 + 0.03 && Y1 > z.y - cs / 2 - 0.03)) continue;
        items.push({id:"i" + (items.length + 1), k:"dc_rack", x:_tpR(x), y:_tpR(yy), a:hor ? (s > 0 ? 90 : 270) : (s > 0 ? 0 : 180), tag:"RK-" + lv + "-" + String(++rkN).padStart(3, "0"), p:{u:42, w:600, d:1200, eq:[]}}); if(hor) items[items.length - 1].lr = 1;
      } });
    } else if(kind === "crac" && o.racks){
      const vert = h >= w, L = vert ? h : w, n = Math.max(1, Math.min(8, Math.floor((L - 1) / 3.4))), east = rooms.some(q => q.k === "dh" && q.big && Math.abs((vert ? q.big[0] : q.big[1]) - (vert ? r.big[2] : r.big[3])) < 0.3);
      for(let i = 0; i < n; i++){ const t2 = (vert ? b[1] : b[0]) + L * (i + 0.5) / n, x = vert ? (east ? b[2] - 0.55 : b[0] + 0.55) : t2, y = vert ? t2 : (east ? b[3] - 0.55 : b[1] + 0.55); if(clear.some(z => x - 0.5 < z[2] && x + 0.5 > z[0] && y - 0.9 < z[3] && y + 0.9 > z[1])) continue; items.push({id:"i" + (items.length + 1), k:"dc_crac", x:_tpR(x), y:_tpR(y), a:vert ? (east ? 0 : 180) : (east ? 90 : 270), tag:"AC-" + lv + "-" + String(++crN).padStart(3, "0"), p:typeof dwDefaultProps === "function" ? dwDefaultProps("dc_crac") : {}}); }
    }
  });
}
// Rows of parking bays along the outside walls of a basement, clear of the
// core, the ramp and the plant rooms, with the driving lane between them.
function _tpParking(c, f, rects, cols, cs, items){
  const P = rects.find(r => r.k === "park"); if(!P) return;
  const sw = c.swap, bw = 2.5, bd = 5.0, busy = rects.filter(r => r !== P).map(r => [r.x0 - 0.1, r.y0 - 0.1, r.x1 + 0.1, r.y1 + 0.1]);
  let n = 0;
  const row = (hor, p, dir, a, b) => {                                                   // bays along a wall at p, cars nose in; dir: into the building
    // free runs along the wall
    const cut = busy.filter(q => { const lo = dir > 0 ? p : p - bd - 5.2, hi = dir > 0 ? p + bd + 5.2 : p; return hor ? q[1] < hi && q[3] > lo : q[0] < hi && q[2] > lo; }).map(q => hor ? [q[0], q[2]] : [q[1], q[3]])
      .concat(cols.filter(q => { const v = hor ? q.y : q.x; return Math.abs(v - p) > 0.6 && (dir > 0 ? v > p && v < p + bd : v < p && v > p - bd); }).map(q => { const t = hor ? q.x : q.y; return [t - cs / 2 - 0.1, t + cs / 2 + 0.1]; })).sort((x, y) => x[0] - y[0]);
    let s = a; const runs = [];
    cut.forEach(q => { if(q[0] > s) runs.push([s, Math.min(q[0], b)]); s = Math.max(s, q[1]); }); if(b > s) runs.push([s, b]);
    runs.forEach(q => {
      let k = Math.floor((q[1] - q[0] - 0.3) / bw); if(k < 2) return;
      const acc = n === 0 && k > 3 ? 2 : 0; if(acc) k = 2 + Math.floor((q[1] - q[0] - 0.3 - 7.2) / bw);
      const m = (q[0] + q[1]) / 2, v = p + dir * (bd / 2 + 0.15), x = hor ? m : v, y = hor ? v : m;
      const ang = hor ? (dir > 0 ? 90 : 270) : (dir > 0 ? 0 : 180);
      n++; items.push({id:"i" + (items.length + 1), k:"pk_bays", x:_tpR(x), y:_tpR(y), a:ang, tag:"PB-" + f.lb + "-" + String(n).padStart(3, "0"), p:{n:k, rows:1, bw, bd, acc, ev:0, sf:"none", cars:false}});
      busy.push(hor ? [m - (k * bw + acc * 1.1) / 2, Math.min(p, p + dir * bd), m + (k * bw + acc * 1.1) / 2, Math.max(p, p + dir * bd)] : [Math.min(p, p + dir * bd), m - (k * bw + acc * 1.1) / 2, Math.max(p, p + dir * bd), m + (k * bw + acc * 1.1) / 2]);
    });
  };
  const L = P.x1 - P.x0, H = P.y1 - P.y0;
  if(L >= H){ row(true, P.y0 + 0.12, 1, P.x0 + 0.2, P.x1 - 0.2); if(H >= 16) row(true, P.y1 - 0.12, -1, P.x0 + 0.2, P.x1 - 0.2); }
  else { row(false, P.x0 + 0.12, 1, P.y0 + 0.2, P.y1 - 0.2); if(L >= 16) row(false, P.x1 - 0.12, -1, P.y0 + 0.2, P.y1 - 0.2); }
}

// ════════════════════════════════════════════════════════════════════════════
//  THE FLOORS OF A TEMPLATE
// ════════════════════════════════════════════════════════════════════════════
function dwFloorLb(i, nf){ return i < 0 ? "B" + (-i) : i === 0 ? "GF" : nf != null && i >= nf ? "RF" : i + "F"; }
function dwFloorNm(i, nf, nb){
  if(i < 0) return nb > 1 || i < -1 ? "Basement " + (-i) : "Basement";
  if(i === 0) return "Ground floor";
  if(nf != null && i >= nf) return "Roof";
  const t = i % 10, h = i % 100; return i + (t === 1 && h !== 11 ? "st" : t === 2 && h !== 12 ? "nd" : t === 3 && h !== 13 ? "rd" : "th") + " floor";
}
// Every floor, lowest first: {i, lb, nm, h, walls, opens, rooms, cols, …}.
// `only`: just that floor (the preview).
function dwTplFloors(opts, only){
  const o = dwTplOpts(opts), c = _tpCtx(o), out = [];
  for(let i = -o.nb; i < o.nf + (o.rf ? 1 : 0); i++){
    if(only != null && i !== only) continue;
    const roof = i === o.nf, f = {i, roof, lb:dwFloorLb(i, o.nf), nm:dwFloorNm(i, o.nf, o.nb), h:roof ? 2.8 : i < 0 ? o.hB : i === 0 ? o.hG : o.hT, last:i === o.nf - 1};
    const P = _tpPlan(c, f); delete P._rooms;
    out.push(Object.assign(f, P));
  }
  return {o, c, floors:out};
}
// The sheet a plan reads well on: the smallest that takes it at 1:100, else
// A1 at the next standard scale, and A0 only for the very large ones.
function dwTplPaper(d){
  const N = p => dwPlotN(Object.assign({}, d, {paper:p, scale:-1}));
  for(const p of ["A3", "A2", "A1"]) if(N(p) <= 100) return p;
  return N("A1") <= 200 ? "A1" : "A0";
}

// ════════════════════════════════════════════════════════════════════════════
//  THE WINDOW
// ════════════════════════════════════════════════════════════════════════════
const _tpNum = v => { const n = parseFloat((typeof _digitsAscii === "function" ? _digitsAscii(String(v == null ? "" : v)) : String(v == null ? "" : v)).replace(/[٫,]/g, ".")); return isFinite(n) ? n : null; };
window.dwTplOpen = function(seed){
  if(!dwCanEdit()) return toast("Creating drawings needs edit rights — ask the admin");
  if(typeof partReady === "function" && !partReady("drawings")){ needPart("drawings").then(ok => { if(ok) dwTplOpen(seed); }); return; }
  const last = window._dwTp || {}, ty = DW_TPL[last.ty] ? last.ty : "off", T = DW_TPL[ty], s = seed || {};
  window._dwTp = {ty, L:T.L, W:T.W, nb:T.nb, nf:T.nf, rf:true, furn:last.furn !== false, racks:last.racks !== false, park:last.park !== false, cols:last.cols !== false, dims:last.dims !== false,
    show:null, more:false, title:s.title || "", no:s.no || "", project:s.project || "", area:s.area || "", site:s.site || "", paper:""};
  _dwTpDraw();
};
// A name for one left without: Hospital, Hospital 2 …
function _dwTpName(T){ const L = (state.drawings || []).map(d => String((d.bld && d.bld.nm) || d.title || "")); let nm = T.lb, n = 1; while(L.includes(nm)) nm = T.lb + " " + (++n); return nm; }
function _dwTpDraw(){
  const S = window._dwTp, T = DW_TPL[S.ty], projects = (state.projects || []).map(p => p.name).filter(Boolean).sort();
  const stp = (k, lb, lo, hi) => `<div class="tp-stp"><span>${lb}</span><div><button type="button" aria-label="Less" onclick="dwTpStep('${k}',-1)">−</button><b id="tp_${k}">${S[k]}</b><button type="button" aria-label="More" onclick="dwTpStep('${k}',1)">+</button></div></div>`;
  const num = (k, lb, ph) => `<div><label class="dw-lbl" for="tpi_${k}">${lb}</label><input id="tpi_${k}" type="text" inputmode="decimal" autocomplete="off" value="${S[k] == null ? "" : escapeHtml(S[k])}" placeholder="${escapeHtml(ph)}" oninput="dwTpSet('${k}',this.value)"></div>`;
  const ck = (k, lb, note) => `<label class="dw-tg"><input type="checkbox" ${S[k] !== false ? "checked" : ""} onchange="dwTpTick('${k}',this.checked)"><span>${lb}${note ? `<em>${note}</em>` : ""}</span></label>`;
  const strip = T.plan === "strip" || T.plan === "shell";
  dwSheet(`${dwSheetHead("Ready-made plan", "Pick the building and its size: it is drawn, and can be edited")}
  <div class="dw-body">
    <div class="tp-types" role="radiogroup" aria-label="Kind of building">${DW_TPL_ORDER.map(k => `<button type="button" role="radio" aria-checked="${k === S.ty}" class="${k === S.ty ? "on" : ""}" onclick="dwTpType('${k}')"><i aria-hidden="true">${DW_TPL[k].ic}</i><span>${escapeHtml(DW_TPL[k].lb)}</span></button>`).join("")}</div>
    <div class="tp-main">
      <div class="tp-form tp-a">
        <div class="tp-d">${escapeHtml(T.d)}.</div>
        ${T.plan === "suite" ? spWinHTML(S) : `<div class="tp-lw"><div><label class="dw-lbl" for="tpi_L">Length (m) <i>*</i></label><input id="tpi_L" type="text" inputmode="decimal" autocomplete="off" value="${escapeHtml(S.L)}" oninput="dwTpSet('L',this.value)"></div><span>×</span>
          <div><label class="dw-lbl" for="tpi_W">Width (m) <i>*</i></label><input id="tpi_W" type="text" inputmode="decimal" autocomplete="off" value="${escapeHtml(S.W)}" oninput="dwTpSet('W',this.value)"></div></div>`}
        <div class="dw-note" id="tpWarn" style="margin-top:4px"></div>
        ${T.one ? "" : `<div class="tp-fl">${stp("nf", "Floors above ground")}${T.noB ? "" : stp("nb", "Basements")}</div>
        <div class="dw-tgs">${ck("rf", "A roof plan too")}</div>`}
      </div>
      <div class="tp-form tp-b">
        <label class="dw-lbl" for="tpi_title">Name</label>
        <input id="tpi_title" maxlength="90" placeholder="${escapeHtml(_dwTpName(T))}" value="${escapeHtml(S.title)}" oninput="window._dwTp.title=this.value">
        <label class="dw-lbl">Project</label>
        <select id="dwNProj" onchange="window._dwTp.project=this.value;dwNewAreas()"><option value="">—</option>${projects.map(p => `<option ${p === S.project ? "selected" : ""}>${escapeHtml(p)}</option>`).join("")}</select>
        <div class="dw-2"><div><label class="dw-lbl">Area</label><select id="dwNArea" onchange="dwNewSites()"><option value="">—</option></select></div>
          <div><label class="dw-lbl">Site</label><select id="dwNSite"><option value="">—</option></select></div></div>
        <details class="tp-more" ${S.more ? "open" : ""} ontoggle="window._dwTp.more=this.open"><summary>More choices</summary>
          <div class="dw-2">${num("hG", T.plan === "hall" ? "Office floor height (m)" : "Ground floor height (m)", String(T.hG))}${T.one ? "" : num("hT", "Upper floors height (m)", String(T.hT))}</div>
          <div class="dw-2">${T.hall ? num("hall", "Hall height (m)", String(T.hall)) : T.noB ? "" : num("hB", "Basement height (m)", String(T.hB))}${T.plan === "small" ? "" : num("bay", "Column spacing (m)", String(T.bay))}</div>
          ${T.one ? "" : `<div class="dw-2">${num("stairs", "Stairs", "Automatic")}${T.plan === "hall" ? "" : num("lifts", "Lifts", "Automatic")}</div>`}
          ${strip ? `<div class="dw-2">${num("wells", "Light wells", "Automatic")}${num("cw", "Corridor width (m)", String(T.cw))}</div>` : ""}
          <div class="dw-2"><div><label class="dw-lbl">Drawing number</label><input id="tpi_no" maxlength="34" placeholder="Automatic" value="${escapeHtml(S.no)}" oninput="window._dwTp.no=this.value"></div>
            <div><label class="dw-lbl">Sheet size</label><select onchange="window._dwTp.paper=this.value"><option value="">Automatic</option>${Object.keys(DW_PAPER).filter(p => p !== "A4").map(p => `<option ${p === S.paper ? "selected" : ""}>${p}</option>`).join("")}</select></div></div>
          <div class="dw-tgs col">${ck("furn", "Furniture and fixtures")}${T.rk ? ck("racks", "Racks and cooling units", "devices you can edit") : ""}${T.plan === "small" ? "" : ck("cols", "Columns")}${ck("dims", "Dimensions")}${T.plan === "strip" ? ck("park", "Car park in the basement", "from 24 × 15 m") : ""}</div>
        </details>
      </div>
      <div class="tp-prev"><div class="tp-chips" id="tpChips"></div><div class="tp-pic" id="tpPic" aria-label="Preview"></div><div class="tp-sum" id="tpSum"></div></div>
    </div>
  </div>
  <div class="dw-ft"><button class="btn btn-secondary" onclick="dwSheetClose()">Cancel</button><button class="btn btn-primary" id="tpGo" onclick="dwTplCreate()">Draw it</button></div>`, {sticky:true, wide:true});
  if(S.project){ dwNewAreas(); const a = document.getElementById("dwNArea"); if(a && S.area){ a.value = S.area; dwNewSites(); const b = document.getElementById("dwNSite"); if(b && S.site) b.value = S.site; } }
  _dwTpShow();
}
window.dwTpType = function(k){
  const S = window._dwTp; if(!S || !DW_TPL[k]) return;
  const T = DW_TPL[k], old = DW_TPL[S.ty];
  // sizes typed by hand stay; the ones of the last kind give way to this one's
  if(String(S.L) === String(old.L) && String(S.W) === String(old.W) || old.plan === "suite"){ S.L = T.L; S.W = T.W; }
  if(T.plan === "suite") S.L = S.W = null;      // v380: its rooms make its size
  if(S.nf === old.nf || T.one) S.nf = T.nf; S.nf = Math.min(S.nf, T.xF || 40); if(S.nb === old.nb || T.noB) S.nb = T.nb;
  ["hG", "hT", "hB", "hall", "bay", "cw", "wells", "lifts", "stairs"].forEach(q => { delete S[q]; });
  S.ty = k; S.show = null; S.area = _dwVal("dwNArea"); S.site = _dwVal("dwNSite");
  const b = document.querySelector("#dwSheet .dw-body"), y = b ? b.scrollTop : 0;
  _dwTpDraw();
  const c = document.querySelector("#dwSheet .dw-body"); if(c) c.scrollTop = y;
};
window.dwTpStep = function(k, d){
  const S = window._dwTp, T = DW_TPL[S.ty], hi = k === "nb" ? 5 : T.xF || 40, lo = k === "nb" ? 0 : 1;
  S[k] = Math.max(lo, Math.min(hi, (Number(S[k]) || 0) + d));
  const e = document.getElementById("tp_" + k); if(e) e.textContent = S[k];
  _dwTpSoon();
};
window.dwTpSet = function(k, v){ const S = window._dwTp; const n = _tpNum(v); if(String(v).trim() === "") delete S[k]; else S[k] = n == null ? S[k] : n; if((k === "L" || k === "W") && n == null) S[k] = null; _dwTpSoon(); };
window.dwTpTick = function(k, on){ window._dwTp[k] = !!on; _dwTpSoon(); };
window.dwTpFloor = function(i){ window._dwTp.show = i; _dwTpShow(); };
let _dwTpT = 0;
function _dwTpSoon(){ clearTimeout(_dwTpT); _dwTpT = setTimeout(_dwTpShow, 160); }
function _dwTpOpts(){ const S = window._dwTp, o = {}; ["ty", "L", "W", "nb", "nf", "rf", "hG", "hT", "hB", "hall", "bay", "cw", "wells", "lifts", "stairs", "furn", "racks", "park", "cols", "dims"].forEach(k => { if(S[k] != null) o[k] = S[k]; }); if(DW_TPL[S.ty].plan === "suite" && S.sp) o.sp = S.sp; return o; }
// The drawing document of one floor, before it gets its name and number.
function _dwTpDoc(f, o){
  return {v:1, upm:1, units:"m", org:[0, 0], bg:null, paper:"A1", scale:-1, sym:6, txt:2.2, north:0, tp:{ty:o.ty, L:o.L, W:o.W},
    walls:f.walls, opens:f.opens, rooms:f.rooms, cols:f.cols, grids:f.grids, dims:f.dims, fx:f.fx, items:f.items, cables:[], zones:[], notes:[], lvl:f.lb};
}
function _dwTpShow(){
  const S = window._dwTp, pic = document.getElementById("tpPic"); if(!S || !pic) return;
  const T = DW_TPL[S.ty], warn = document.getElementById("tpWarn"), go = document.getElementById("tpGo");
  const suite = T.plan === "suite", miss = !suite && (!(S.L > 0) || !(S.W > 0)), o = dwTplOpts(_dwTpOpts());
  const msg = [];
  if(miss) msg.push("Type the length and the width in metres.");
  else if(suite){ if(S.L > 0 && Math.abs(o.L - S.L) > 0.005) msg.push(`The rooms come to ${o.L} m: leave the width of one of them empty and it takes what is left.`); if(S.W > 0 && Math.abs(o.W - S.W) > 0.005) msg.push(`The rooms come to ${o.W} m across.`); }
  else { if(Math.abs(o.L - S.L) > 0.005) msg.push(`Length is taken as ${o.L} m (${T.mL} to ${T.xL || 300} m).`); if(Math.abs(o.W - S.W) > 0.005) msg.push(`Width is taken as ${o.W} m (${T.mW} to ${T.xW || 200} m).`); }
  const say = () => { if(warn){ warn.textContent = msg.join(" "); warn.classList.toggle("tp-bad", !!msg.length); } }; say();
  if(go) go.disabled = miss;
  const lv = []; for(let i = o.nf - 1 + (o.rf ? 1 : 0); i >= -o.nb; i--) lv.push(i);
  if(!lv.includes(S.show)) S.show = 0;
  const ch = document.getElementById("tpChips");
  if(ch){ ch.innerHTML = lv.length > 1 ? lv.map(i => `<button type="button" class="${i === S.show ? "on" : ""}" onclick="dwTpFloor(${i})">${dwFloorLb(i, o.nf)}</button>`).join("") : ""; const on = ch.querySelector(".on"); if(on) ch.scrollLeft = Math.max(0, on.offsetLeft - ch.clientWidth / 2 + 20); }
  if(miss){ pic.innerHTML = `<div class="tp-none">The plan shows here</div>`; const s = document.getElementById("tpSum"); if(s) s.textContent = ""; return; }
  try{
    const R = dwTplFloors(o, S.show), f = R.floors[0], d = _dwTpDoc(f, o); d.id = "_tp"; d.paper = "A2";
    pic.innerHTML = dwPlanThumb(d, {w:420, h:suite && o.L > o.W * 1.8 ? 210 : 300, cab:!suite});
    if(suite && f.i === 0) spAfter(d, o);
    const nR = f.rooms.filter(r => r.nm !== "Corridor").length, tot = o.nb + o.nf, sum = document.getElementById("tpSum");
    if(sum) sum.textContent = `${dwFloorNm(S.show, o.nf, o.nb)} · ${nR} room${nR === 1 ? "" : "s"} · ${f.opens.filter(q => q.k === "door").length} doors · ${f.opens.filter(q => q.k === "win" && q.st !== "cable").length} windows${suite && f.i === 0 && window._spE && window._spE.racks ? ` · ${window._spE.racks} racks${window._spE.kw ? `, ${dwRound(window._spE.kw, 1)} kW` : ""}` : ""}${tot > 1 ? ` — ${tot} floors${o.rf ? " and the roof" : ""}` : ""}, ${o.L} × ${o.W} m`;
    // v347: what was asked for and does not fit is said, not left out without a word
    if(tot > 1){
      [["stairs", "stair", "stairs", "stair"], ["lifts", "lift", "lifts", "lift"], ["wells", "well", "light wells", "light well"]].forEach(([k, q, many, one]) => {
        if(S[k] == null || !(o[k] >= 0) || k === "lifts" && T.plan === "hall" || k === "wells" && T.plan !== "strip" && T.plan !== "shell") return; const n = R.c.core.filter(x => x.k === q).length;
        if(n < o[k]) msg.push(`${o[k]} ${o[k] === 1 ? one : many} asked for, ${n || "none"} fit${n === 1 || !n ? "s" : ""} in this size.`);
      });
      const st = f.roof ? null : f.fx.find(q => q.k === "stairU"); if(st && (st.dp - 1.3) / (st.p.n / 2) < 0.2) msg.push("The stairs come out too steep at this width: make the building wider or its floors lower.");
      say();
    }
  }catch(e){ console.warn("template", e); pic.innerHTML = `<div class="tp-none">This size could not be drawn: ${escapeHtml((e && e.message) || "")}</div>`; }
}
// A picture of a plan, fitted: the preview here and the floors of a building (69).
function dwPlanThumb(d, o){
  const O = o || {}, W = O.w || 420, H = O.h || 300, P = new DwSvg(); P.page(W, H);
  const b = {x0:Infinity, y0:Infinity, x1:-Infinity, y1:-Infinity}, add = (x, y) => { if(isFinite(x) && isFinite(y)){ b.x0 = Math.min(b.x0, x); b.y0 = Math.min(b.y0, y); b.x1 = Math.max(b.x1, x); b.y1 = Math.max(b.y1, y); } };
  if(O.ext) Object.assign(b, O.ext);
  else {
    (d.walls || []).forEach(w => { add(w.a[0], w.a[1]); add(w.b[0], w.b[1]); });
    (d.items || []).forEach(it => add(Number(it.x), Number(it.y)));
    if(!isFinite(b.x0)){ const e = dwRefExt(d); Object.assign(b, {x0:e.minX, y0:e.minY, x1:e.maxX, y1:e.maxY}); }
  }
  const u = dwUpm(d) || 1, m = O.m == null ? 0.9 * u : O.m, w = b.x1 - b.x0 + 2 * m, h = b.y1 - b.y0 + 2 * m, k = Math.min(W / w, H / h), cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2;
  const xf = {k, X:x => W / 2 + (x - cx) * k, Y:y => H / 2 + (y - cy) * k};
  // text and symbols sized for this picture, not for the sheet
  const dd = Object.assign({}, d, {scale:1000 / (k * u), txt:O.txt || 3.4, sym:O.sym || 7});
  dwPaintPlan(P, dd, null, xf, {x:0, y:0, w:W, h:H}, {bg:false, cov:false, cab:O.cab !== false, lbl:false, view:{zones:false, notes:false, arch:{dims:false, grid:false, otag:false, rooms:true, rtag:false}}});
  // names only where they fit their room
  if(O.names !== false) dwRoomNames(P, d, xf, {txt:O.txt || 5.2, min:O.min || 2.3});
  return P.end({px:O.px || W * 2, cls:"tp-svg"});
}
// Room names, each no larger than its room allows and left out below o.min
// (paper mm). For small plans: previews, all floors on one sheet.
function dwRoomNames(P, d, xf, O){
  const k = xf.k;
  dwRoomInfo(d).forEach(q => {
    if(!q.poly || q.dup) return;
    let w0 = 0, h0 = 0; { let a = Infinity, b2 = -Infinity, c = Infinity, e = -Infinity; for(let i = 0; i < q.poly.length; i += 2){ a = Math.min(a, q.poly[i]); b2 = Math.max(b2, q.poly[i]); c = Math.min(c, q.poly[i + 1]); e = Math.max(e, q.poly[i + 1]); } w0 = Math.min(b2 - a, 2 * Math.min(q.r.x - a, b2 - q.r.x)) * k; h0 = (e - c) * k; }
    const s = String(q.r.nm || ""), up = h0 > w0 * 1.3, sz = Math.min(O.txt, (up ? h0 : w0) * 0.92 / Math.max(1, dwTextEm(s, true)), (up ? w0 : h0) * 0.5);
    if(s && sz >= O.min) P.text(s, xf.X(q.r.x), xf.Y(q.r.y), {size:sz, bold:true, al:"c", va:"m", rot:up ? 90 : 0, color:"#1A1A2E", halo:true});
  });
}

// ── Drawing it ───────────────────────────────────────────────────────────────
window.dwTplCreate = async function(){
  if(window._dwCreating) return;
  const S = window._dwTp; if(!S) return;
  if(DW_TPL[S.ty].plan !== "suite" && (!(S.L > 0) || !(S.W > 0))){ toast("Type the length and the width"); return; }
  const nm = String(S.title || "").trim() || _dwTpName(DW_TPL[S.ty]);
  window._dwCreating = true;
  const go = document.getElementById("tpGo"); if(go) go.disabled = true;
  try{
    const proj = _dwVal("dwNProj"), p = (state.projects || []).find(x => x.name === proj), o = dwTplOpts(_dwTpOpts());
    const base = {project:proj, client:projClientOf(p), area:_dwVal("dwNArea"), site:_dwVal("dwNSite")};
    S.project = base.project; S.area = base.area; S.site = base.site;
    dwBusy("Ready-made plan", "Drawing…");
    await new Promise(r => setTimeout(r, 30));
    const R = dwTplFloors(o), n = R.floors.length;
    const no = String(S.no || "").trim() || await dwAutoNumber(base);
    const M = Object.assign({nm, no, paper:S.paper}, base), docs = _dwTpDocs(R, M);
    const bad = await _dwTpSave(docs);
    if(!docs.some(d => d._ok)){ _dwTpDraw(); return; }                                   // nothing was saved: the window comes back as it was
    docs.forEach(d => { delete d._ok; });
    dwSheetClose();
    window._dwTp = Object.assign({}, S, {title:"", no:""});
    render();
    if(bad) toast(`${bad} of ${n} floors could not be saved — add them again from the building`);
    else saveToast(n > 1 ? `Building drawn ✓ — ${n} floors${M.bare ? ", without furniture where a floor is too large for one record" : ""}` : "Plan drawn ✓");
    if(n > 1 && typeof dwBldOpen === "function") dwBldOpen(docs[0].bld.id); else dwOpen(docs[0].id);
  }catch(e){ console.error(e); toast("The plan could not be drawn: " + ((e && e.message) || e)); _dwTpDraw(); }
  finally{ window._dwCreating = false; const g = document.getElementById("tpGo"); if(g) g.disabled = false; }
};
// The documents of a template's floors: one drawing each, tied by `bld` (69).
function _dwTpDocs(R, M){
  const o = R.o, many = R.floors.length > 1, bid = dwId("bl"), now = dwNow(), me = dwMe();
  let paper = M.paper || "";
  return R.floors.map(f => {
    const d = Object.assign({id:dwId("dwg")}, _dwTpDoc(f, o), {
      title:many ? `${M.nm} — ${f.nm}` : M.nm, sheetNo:many ? `${M.no}-${f.lb}` : M.no, rev:"0", status:"draft",
      project:M.project || "", client:M.client || "", area:M.area || "", site:M.site || "",
      covStd:"iec2025", covShow:DW_COV_STD.iec2025.def.slice(), covTh:1.6, slack:10, bgMode:"gray", revs:[], createdAt:now, createdBy:me, updatedAt:now, updatedBy:me});
    if(!paper) paper = dwTplPaper(d);                                                    // one sheet size for the whole building
    d.paper = paper;
    // v347: a floor of 60,000 m² with all its furniture is more than one record may hold
    if(dwDocBytes(d) > 900000){ d.fx = d.fx.filter(q => DW_VERT[q.k] || q.k === "ramp"); M.bare = true; }
    if(many){ d.bld = {id:bid, nm:M.nm, no:M.no, i:f.i, lb:f.lb, h:f.h, st:o.st}; if(f.roof) d.bld.rf = 1; }
    else d.lvl = o.ty === "shel" || o.nf === 1 ? "GF" : f.lb;
    return d;
  });
}
// Saves a list of drawings, a few at a time; answers how many failed.
async function _dwTpSave(docs, word){
  let done = 0, bad = 0;
  const one = async d => {
    let how = null; try{ how = await fbSave("drawings", d); }catch(e){ how = null; }
    if(how){ dwStatePut("drawings", d); d._ok = 1; } else bad++;
    done++; dwBusyMsg(`${word || "Saving"} ${done} / ${docs.length}…`);
  };
  for(let i = 0; i < docs.length; i += 4) await Promise.all(docs.slice(i, i + 4).map(one));
  return bad;
}
Object.assign(window, {DW_TPL, DW_TPL_ORDER, dwTplFloors, dwTplOpts, dwTplPaper, dwPlanThumb, dwFloorLb, dwFloorNm});
