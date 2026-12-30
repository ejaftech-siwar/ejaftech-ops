// ════════════════════════════════════════════════════════════════════════════
//  57 · OPEN SITES, LANDSCAPE, CAR PARKS AND CARPORTS (v329)
//  Two new systems for the drawings, and a street / area light pole:
//    • Site & landscape: ground areas at their true size (grass, soil, farm
//      plots with their crop rows, orchards and palm groves with their trees,
//      gravel, asphalt, interlock paving, concrete, paths, sand, and the site
//      boundary); single trees (date palm, fan palm, olive, eucalyptus,
//      cypress, pine, citrus, shade tree), shrubs, hedges, planters,
//      fountains, pools and ponds, fences and walls round the site (chain
//      link, welded mesh, palisade, block wall, razor wire on top) and gates.
//    • Car park: rows of parking bays with their lines, wheel stops,
//      accessible and EV bays and cars for scale; carports (car shades) —
//      single cantilever, double cantilever (T) and four-post — with steel
//      columns, rafters and purlins, and a roof of steel sheet, shade
//      membrane or solar modules.
//    • Devices on a carport: a camera, a light, an antenna or a solar array
//      can be set On the roof of a carport like a building's roof; a device
//      can be fixed to a carport column at the right height; a ceiling light
//      under a carport hangs under its roof in 3D; a solar array drawn over a
//      carport goes on its roof by itself (Mounting: Automatic).
//    • Design checks: a carport across a building, a column inside a parking
//      bay, a low clear height, a tree into a carport roof or inside a
//      building, a tree in front of a camera, equipment on a membrane roof,
//      solar modules twice on one carport.
//    • 3D: real models drawn in code (no boxes for trees). BOQ lines and an
//      Excel sheet "Site & car park".
//  Sizes are typical; the landscape designer, the local rules, the structural
//  engineer (carports, walls, foundations) and the makers decide.
//  Hooks: dwMdSize / dwMdFoot / dwMdPrims / dwMdHTML / dwMdBoqNote (34),
//  dw3MdItem (34, 51), dwCbItemBoq (45), dwArchSheets (30), dwClashes (52),
//  dwhRoofZ / dwRoofTopAt / dwOnRoofOk / dwOnRoofHTML (53), dwPvAutoMo (54),
//  dw3pCeil (51), dwMepLoadW (33).
// ════════════════════════════════════════════════════════════════════════════

Object.assign(DW_SYS, {
  site:{lb:"Site & landscape", c:"#558B2F", aci:82, layer:"L-SITE", asset:"Site", match:["landscape", "landscaping", "garden", "farm", "irrigation", "site works"]},
  pk:  {lb:"Car park", c:"#5D6D7E", aci:252, layer:"C-PARKING", asset:"Car Park", match:["car park", "carpark", "parking", "carport", "car shade", "garage"]}
});
DW_SYS_ORDER.push("site", "pk");

// ── Symbols (for the palette; most are drawn at their true size) ───────────
Object.assign(DW_KINDS, {
  site_area:{sys:"site", lb:"Ground area (grass, farm, paving, asphalt…)", pre:"AR", na:1, under:1,
    g:[["p", [-1, -0.7, 1, -0.7, 1, 0.7, -1, 0.7], 1, 3], ["l", -0.6, -0.4, -0.45, -0.15], ["l", -0.2, 0.1, -0.05, 0.35], ["l", 0.3, -0.35, 0.45, -0.1]]},
  site_tree:{sys:"site", lb:"Tree (palm, olive, eucalyptus, cypress…)", pre:"TR", na:1,
    g:[["c", 0, 0, 0.9, 3], ["a", 0, 0, 0.62, 20, 160], ["a", 0, 0, 0.62, 200, 340], ["c", 0, 0, 0.15, 2]]},
  site_shrub:{sys:"site", lb:"Shrub / bush", pre:"SH", na:1,
    g:[["c", -0.3, 0, 0.45, 3], ["c", 0.3, 0.1, 0.45, 3], ["c", 0, -0.25, 0.4, 3]]},
  site_hedge:{sys:"site", lb:"Hedge (straight run)", pre:"HG", na:1,
    g:[_dwR(-1.1, -0.35, 1.1, 0.35, 3), ["a", -0.7, 0, 0.3, 0, 180], ["a", 0, 0, 0.3, 0, 180], ["a", 0.7, 0, 0.3, 0, 180]]},
  site_planter:{sys:"site", lb:"Planter", pre:"PL", na:1,
    g:[_dwR(-0.9, -0.6, 0.9, 0.6, 1), ["c", 0, 0, 0.4, 3]]},
  site_fountain:{sys:"site", lb:"Fountain", pre:"FT", na:1,
    g:[["c", 0, 0, 0.95, 1], ["c", 0, 0, 0.75, 3], ["c", 0, 0, 0.3, 2], ["l", 0, 0.3, 0, 0.6], ["l", 0.3, 0, 0.6, 0], ["l", 0, -0.3, 0, -0.6], ["l", -0.3, 0, -0.6, 0]]},
  site_pool:{sys:"site", lb:"Pool / pond", pre:"PO", na:1, under:1,
    g:[_dwR(-1.1, -0.65, 1.1, 0.65, 1), _dwR(-0.9, -0.45, 0.9, 0.45, 3), ["l", -0.6, 0, -0.3, 0.15], ["l", -0.3, 0.15, 0, 0], ["l", 0, 0, 0.3, 0.15]]},
  site_fence:{sys:"site", lb:"Fence / boundary wall (straight run)", pre:"FN", na:1,
    g:[["l", -1.1, 0, 1.1, 0], ["c", -0.9, 0, 0.12, 2], ["c", 0, 0, 0.12, 2], ["c", 0.9, 0, 0.12, 2], ["l", -0.9, -0.25, 0, 0.25], ["l", 0, -0.25, 0.9, 0.25]]},
  site_gate:{sys:"site", lb:"Gate (sliding, swing, pedestrian)", pre:"GT", na:1,
    g:[_dwR(-1.1, -0.2, -0.85, 0.2, 2), _dwR(0.85, -0.2, 1.1, 0.2, 2), ["l", -0.85, 0, 0.85, 0], ["a", -0.85, 0, 0.85, 0, 70]]},
  pk_bays:{sys:"pk", lb:"Parking bays (a row, or two back to back)", pre:"PB", na:1, under:1,
    g:[_dwR(-1, -1, 1, 1, 3), ["l", -1, -0.33, 1, -0.33], ["l", -1, 0.33, 1, 0.33], ["t", "P", 0, 0.66, 0.4]]},
  pk_cp:{sys:"pk", lb:"Carport / car shade", pre:"CP", na:1, edge:1,
    g:[["p", [-1.1, -0.8, 1.1, -0.8, 1.1, 0.8, -1.1, 0.8], 1, 0], ["c", -0.5, -0.6, 0.14, 2], ["c", -0.5, 0, 0.14, 2], ["c", -0.5, 0.6, 0.14, 2], ["l", -0.5, -0.8, -0.5, 0.8]]},
  lt_pole:{sys:"lit", lb:"Street / area light pole", pre:"LP", na:1, w:100,
    g:[["c", 0, 0, 0.35, 2], ["l", 0, 0, 0.85, 0], _dwR(0.55, -0.25, 1.05, 0.25, 3)]}
});
["site_area", "site_tree", "site_shrub", "site_hedge", "site_planter", "site_fountain", "site_pool", "site_fence", "site_gate", "pk_bays", "pk_cp", "lt_pole"].forEach(k => DW_NO_IP.add(k));
// v329 fix: a drive-thru lane (v327) is a ground surface too: drawn after its
// loops and speaker post, it used to cover them on the plan and in the PDF.
if(DW_KINDS.dt_lane) DW_KINDS.dt_lane.under = 1;

// ── Kinds of ground ─────────────────────────────────────────────────────────
// c = plan tint, c3 = 3D colour, h = how thick it is drawn in 3D (m), unit
// BOQ text. Orchards and farm plots carry their trees and crop rows.
const DW_SITE_SURF = {
  grass: {lb:"Grass lawn",                    c:"#9CCC65", c3:"#6E9F45", h:0.03, boq:"Grass lawn (turf or seed) on 100 mm topsoil", irr:1},
  soil:  {lb:"Soil / planting bed",           c:"#BCAAA4", c3:"#7D5F45", h:0.025, boq:"Planting bed, 300 mm topsoil with compost", irr:1},
  farm:  {lb:"Farm plot (crop rows)",         c:"#C5E1A5", c3:"#7B5A3E", h:0.02, boq:"Farm plot, ploughed and prepared", irr:1, rows:1},
  orch:  {lb:"Orchard / palm grove (trees in a grid)", c:"#DCEDC8", c3:"#8A6B4C", h:0.02, boq:"Orchard ground, levelled", irr:1, trees:1},
  sand:  {lb:"Sand / desert ground",          c:"#F3E5AB", c3:"#D9C391", h:0.015, boq:"Sand fill, levelled and compacted"},
  gravel:{lb:"Gravel",                        c:"#D7D2CB", c3:"#B3ABA0", h:0.05, boq:"Gravel 20 mm, 75 mm thick on geotextile"},
  asph:  {lb:"Asphalt",                       c:"#9E9E9E", c3:"#45484C", h:0.06, boq:"Asphalt 50 mm wearing course on 200 mm sub-base", kerb:1},
  pave:  {lb:"Interlock paving",              c:"#D7C4A8", c3:"#B49C7E", h:0.08, boq:"Interlock paving 80 mm on 30 mm sand bed", kerb:1, joints:0.2},
  conc:  {lb:"Concrete hardstanding",         c:"#CFD8DC", c3:"#BFBFB8", h:0.1, boq:"Concrete hardstanding 150 mm, mesh reinforced", kerb:1, joints:5},
  path:  {lb:"Footpath (paving)",             c:"#E8DCC6", c3:"#D2C1A3", h:0.07, boq:"Footpath paving 60 mm on 30 mm sand bed", kerb:1, joints:0.4},
  bnd:   {lb:"Site boundary (outline only)",  c:"#C62828", c3:"#C62828", h:0, boq:"Site boundary"}
};
const DW_SITE_IRR = {"":"No irrigation", spray:"Pop-up sprinklers", drip:"Drip lines"};
// Trees: typical grown size. H = height, W = crown (canopy) width, t = trunk Ø (m), sp = usual spacing in a grove (m).
const DW_SITE_TREE = {
  palm:  {lb:"Date palm",                      H:8,   W:6,   t:0.45, sp:8,   c:"#4F7F3A"},
  fan:   {lb:"Fan palm (Washingtonia)",        H:12,  W:3.5, t:0.35, sp:6,   c:"#5C8B3F"},
  olive: {lb:"Olive",                          H:5,   W:5,   t:0.3,  sp:6,   c:"#7D8F69"},
  euc:   {lb:"Eucalyptus",                     H:15,  W:8,   t:0.45, sp:8,   c:"#6B8E5A"},
  cyp:   {lb:"Cypress (column)",               H:10,  W:2.2, t:0.25, sp:3,   c:"#2F5D3A"},
  pine:  {lb:"Pine",                           H:12,  W:6,   t:0.35, sp:6,   c:"#2E5E3E"},
  cit:   {lb:"Citrus (orange, lemon)",         H:3.5, W:3,   t:0.15, sp:5,   c:"#3E7D32"},
  shade: {lb:"Shade tree (ficus, neem, albizia)", H:9, W:9, t:0.5,  sp:9,   c:"#4C7A34"}
};
Object.assign(DW_MODEL, {
  site_tree:{st:"site_tree", def:"olive", ops:Object.keys(DW_SITE_TREE).map(k => { const T = DW_SITE_TREE[k];
    return {id:k, lb:`${T.lb} — about ${T.H} m tall, ${T.W} m crown`, W:T.W * 1000, D:T.W * 1000, H:T.H * 1000, kg:0, tt:k}; })},
  site_shrub:{st:"site_shrub", def:"m", ops:[
    {id:"s", lb:"Small, 0.6 m", W:600, D:600, H:600, kg:0},
    {id:"m", lb:"Medium, 1.2 m", W:1200, D:1200, H:1200, kg:0},
    {id:"l", lb:"Large, 2.0 m", W:2000, D:2000, H:1800, kg:0}]},
  site_planter:{st:"site_planter", def:"r12", ops:[
    {id:"c08", lb:"Round, Ø 0.8 m", W:800, D:800, H:600, kg:120, rd:1},
    {id:"c12", lb:"Round, Ø 1.2 m", W:1200, D:1200, H:700, kg:220, rd:1},
    {id:"r12", lb:"Box, 1.2 × 0.6 m", W:600, D:1200, H:600, kg:140},
    {id:"r20", lb:"Raised bed, 2.0 × 1.0 m", W:1000, D:2000, H:450, kg:260}]},
  site_fountain:{st:"site_fountain", def:"tier", ops:[
    {id:"tier", lb:"Tiered (3 bowls), basin Ø 3.0 m", W:3000, D:3000, H:2400, kg:2500, ft:"tier"},
    {id:"jet",  lb:"Round basin Ø 4.0 m with a ring of jets", W:4000, D:4000, H:2000, kg:3000, ft:"jet"},
    {id:"sq",   lb:"Square basin 4 × 4 m with jets", W:4000, D:4000, H:1600, kg:3200, ft:"sq"},
    {id:"wall", lb:"Wall fountain with a trough, 2.0 m", W:2000, D:800, H:2000, kg:900, ft:"wall"}]},
  site_gate:{st:"site_gate", def:"sl6", ops:[
    {id:"sl6", lb:"Sliding gate, 6.0 m opening, motorised", W:6000, D:300, H:2400, kg:450, gt:"slide"},
    {id:"sl8", lb:"Sliding gate, 8.0 m opening, motorised", W:8000, D:300, H:2400, kg:600, gt:"slide"},
    {id:"sw4", lb:"Double swing gate, 4.0 m", W:4000, D:300, H:2100, kg:260, gt:"swing"},
    {id:"ped", lb:"Pedestrian gate, 1.2 m", W:1200, D:200, H:2100, kg:60, gt:"ped"}]},
  // a street / area light pole: n heads of w W on an arm (or a flood mast)
  lt_pole:{st:"lt_pole", def:"p8", ops:[
    {id:"p4",  lb:"4 m, post top lantern (paths)",      W:400, D:400, H:4000,  kg:45,  n:1, w:40,  arm:0},
    {id:"p6",  lb:"6 m, one arm",                         W:400, D:400, H:6000,  kg:75,  n:1, w:60,  arm:1.2},
    {id:"p8",  lb:"8 m, one arm",                         W:500, D:500, H:8000,  kg:110, n:1, w:100, arm:1.5},
    {id:"d8",  lb:"8 m, two arms",                        W:500, D:500, H:8000,  kg:125, n:2, w:100, arm:1.5},
    {id:"d10", lb:"10 m, two arms",                       W:550, D:550, H:10000, kg:170, n:2, w:150, arm:1.5},
    {id:"m12", lb:"12 m flood mast, 4 floodlights",       W:600, D:600, H:12000, kg:260, n:4, w:200, arm:0, mast:1}]}
});
// The run, area and structure kinds have their own size (see dwSite*).
DW_MODEL.site_area = {st:"site_area", len:1, def:"lay", ops:[{id:"lay", lb:"Ground area", D:20000, W:10000, H:30, kg:0}]};
DW_MODEL.site_hedge = {st:"site_hedge", len:1, def:"lay", ops:[{id:"lay", lb:"Hedge", D:10000, W:800, H:1200, kg:0}]};
DW_MODEL.site_fence = {st:"site_fence", len:1, def:"lay", ops:[{id:"lay", lb:"Fence", D:30000, W:200, H:2400, kg:0}]};
DW_MODEL.site_pool  = {st:"site_pool", len:1, def:"lay", ops:[{id:"lay", lb:"Pool", D:10000, W:5000, H:200, kg:0}]};
DW_MODEL.pk_bays    = {st:"pk_bays", len:1, def:"lay", ops:[{id:"lay", lb:"Parking bays", D:5000, W:25000, H:100, kg:0}]};
DW_MODEL.pk_cp      = {st:"pk_cp", len:1, def:"lay", ops:[{id:"lay", lb:"Carport", D:5500, W:25000, H:3000, kg:0}]};

if(typeof DW_CB_BYSYS !== "undefined"){
  DW_CB_BYSYS.site = ["pw4", "pw6", "pw10", "e16", "cat6", "cat6o"].filter(k => DW_CABLES[k]);
  DW_CB_BYSYS.pk = ["pw4", "pw6", "pw10", "pw16", "e16", "cat6", "cat6o"].filter(k => DW_CABLES[k]);
}
if(typeof DW_CABLE_BY_SYS !== "undefined"){ DW_CABLE_BY_SYS.site = DW_CABLES.pw4 ? "pw4" : "cat6"; DW_CABLE_BY_SYS.pk = DW_CABLES.pw4 ? "pw4" : "cat6"; }

// ════════════════════════════════════════════════════════════════════════════
//  The layouts, in metres
// ════════════════════════════════════════════════════════════════════════════
function _dwsN(v, def, lo, hi){ let x = Number(v); if(!(isFinite(x)) || v === "" || v == null) x = def; return Math.min(hi, Math.max(lo, x)); }
function _dwsInt(v, def, lo, hi){ return Math.round(_dwsN(v, def, lo, hi)); }

// A ground area: its kind, size, and what is on it.
// A tree item is one tree or a row of trees along the item's length (v329).
function dwSiteTreeRow(it){
  const p = (it && it.p) || {}, S0 = _dwsTreeBase(it), tt = (S0 && S0.o && S0.o.tt) || "olive", T = DW_SITE_TREE[tt] || DW_SITE_TREE.olive;
  const n = _dwsInt(p.n, 1, 1, 200), cw = S0 ? S0.W / 1000 : T.W, sp = _dwsN(p.ts, Math.max(T.sp, cw * 0.6), 1, 40);
  const off = []; for(let i = 0; i < n; i++) off.push((i - (n - 1) / 2) * sp);
  return {n, sp, off, tt, T, cw, H:S0 ? S0.H / 1000 : T.H, len:(n - 1) * sp};
}
// the drawing positions of a tree row's trees
function dwSiteTreePts(it, u){
  const R = dwSiteTreeRow(it), a = (Number(it.a) || 0) * Math.PI / 180, x = Number(it.x) || 0, y = Number(it.y) || 0;
  return R.off.map(o => [x + o * (u || 1) * Math.cos(a), y + o * (u || 1) * Math.sin(a)]);
}
function dwSiteArea(it){
  const p = (it && it.p) || {}, ty = DW_SITE_SURF[p.ty] ? p.ty : "grass", T = DW_SITE_SURF[ty];
  const len = _dwsN(p.len, 20, 0.5, 2000), wd = _dwsN(p.wd, 10, 0.5, 2000), area = len * wd, per = 2 * (len + wd);
  const R = {p, ty, T, len, wd, area, per, kerb:!!(T.kerb && p.kb), irr:T.irr && DW_SITE_IRR[p.irr] ? (p.irr || "") : ""};
  if(T.rows){
    R.rs = _dwsN(p.rs, 0.75, 0.3, 5);                       // crop rows along the length, this far apart
    R.nRows = Math.max(1, Math.floor(wd / R.rs + 1e-9));
    R.rowLen = R.nRows * len;
    R.crop = String(p.crop || "").slice(0, 60);
  }
  if(T.trees){
    R.tt = DW_SITE_TREE[p.tt] ? p.tt : "palm";
    R.ts = _dwsN(p.ts, DW_SITE_TREE[R.tt].sp, 1.5, 30);
    R.nx = Math.max(1, Math.floor(len / R.ts + 1e-9)); R.ny = Math.max(1, Math.floor(wd / R.ts + 1e-9));
    R.nTrees = R.nx * R.ny;
  }
  if(R.irr === "spray") R.heads = Math.max(1, Math.ceil(area / 20));           // about 4.5 m apart, head to head
  if(R.irr === "drip") R.drip = T.rows ? R.rowLen : T.trees ? R.nTrees * 2 * Math.PI * 0.8 + R.ny * len : area / 0.5;
  return R;
}
// A hedge: a straight run of shrubs.
const DW_SITE_HEDGE = {h06:{lb:"Low, 0.6 m", H:0.6, W:0.5}, h10:{lb:"Medium, 1.0 m", H:1.0, W:0.7}, h15:{lb:"Tall, 1.5 m", H:1.5, W:0.8}, h20:{lb:"Screen, 2.0 m", H:2.0, W:0.9}};
function dwSiteHedge(it){
  const p = (it && it.p) || {}, hk = DW_SITE_HEDGE[p.hk] ? p.hk : "h10", T = DW_SITE_HEDGE[hk];
  const len = _dwsN(p.len, 10, 0.5, 1000), per = _dwsN(p.pm, 3, 1, 8);
  return {p, hk, T, len, W:T.W, H:T.H, per, plants:Math.max(1, Math.ceil(len * per))};
}
// A fence or a wall round the site.
const DW_SITE_FENCE = {
  chain:{lb:"Chain-link fence on posts",              H:2.1, sp:3.0, post:"Ø 60 mm galvanised tube", t:0.06, mesh:"#6F7B73"},
  weld: {lb:"Welded mesh fence (358 anti-climb)",     H:2.4, sp:2.5, post:"80 × 80 mm SHS",          t:0.08, mesh:"#4E5A54"},
  pal:  {lb:"Steel palisade fence",                   H:2.4, sp:2.75, post:"I-section 100 × 55 mm",  t:0.1,  mesh:"#5B6770"},
  wall: {lb:"Block wall with coping and piers",       H:2.4, sp:3.0, post:"pier 400 × 400 mm",      t:0.2,  wall:1},
  wallf:{lb:"Block wall 1.2 m + steel railing on top", H:2.4, sp:3.0, post:"pier 400 × 400 mm",      t:0.2,  wall:1, rail:1.2}
};
function dwSiteFence(it){
  const p = (it && it.p) || {}, ft = DW_SITE_FENCE[p.ft] ? p.ft : "chain", T = DW_SITE_FENCE[ft];
  const len = _dwsN(p.len, 30, 1, 2000), H = _dwsN(p.h, T.H, 0.9, 6), sp = _dwsN(p.sp, T.sp, 1.5, 6);
  const posts = Math.ceil(len / sp - 1e-9) + 1;
  return {p, ft, T, len, H, sp, posts, rz:!!p.rz, wall:!!T.wall, W:T.wall ? T.t : Math.max(0.1, T.t), bays:posts - 1,
    face:len * H, blocks:T.wall ? Math.ceil(len * (T.rail ? T.rail : H) * 12.5) : 0};
}
// A pool or a pond.
const DW_SITE_POOL = {pool:{lb:"Swimming pool", dp:1.5, c:"#4FC3F7", cope:0.3}, pond:{lb:"Ornamental pond", dp:0.6, c:"#4D8C7A", cope:0.4}, refl:{lb:"Reflecting pool (shallow)", dp:0.3, c:"#6FA8C8", cope:0.25}};
function dwSitePool(it){
  const p = (it && it.p) || {}, pt = DW_SITE_POOL[p.pt] ? p.pt : "pool", T = DW_SITE_POOL[pt];
  const len = _dwsN(p.len, 10, 1, 100), wd = _dwsN(p.wd, 5, 1, 60), dp = _dwsN(p.dp, T.dp, 0.2, 3), c = T.cope;
  return {p, pt, T, len, wd, dp, cope:c, area:len * wd, vol:len * wd * dp, per:2 * (len + wd), Lo:len + 2 * c, Wo:wd + 2 * c};
}

// ── Parking bays ────────────────────────────────────────────────────────────
// The bays of one row, from one end: accessible first, then the ordinary,
// then the EV bays. y0/y1 are along the row (m), from -W/2.
function _dwsBayList(n, bw, acc, ev){
  const L = [], aw = 3.6;          // an accessible bay: 2.4 m + a 1.2 m hatched side
  let y = 0;
  for(let i = 0; i < n; i++){
    const t = i < acc ? "acc" : i >= n - ev ? "ev" : "";
    const w = t === "acc" ? aw : bw;
    L.push({i, t, y0:y, y1:y + w}); y += w;
  }
  return {L, W:y};
}
function dwPkBays(it){
  const p = (it && it.p) || {};
  const n = _dwsInt(p.n, 10, 1, 200), rows = p.rows === 2 || p.rows === "2" ? 2 : 1;
  const bw = _dwsN(p.bw, 2.5, 2.3, 3.5), bd = _dwsN(p.bd, 5.0, 4.5, 6.5);
  const acc = _dwsInt(p.acc, 0, 0, n), ev = _dwsInt(p.ev, 0, 0, n - acc);
  const B = _dwsBayList(n, bw, acc, ev), W = B.W, D = rows * bd;
  const surf = p.sf === "none" || p.sf === "pave" || p.sf === "grav" ? p.sf : "asph";
  const total = n * rows, lineLen = rows * (n + 1) * bd + (rows === 2 ? W : 0) + rows * acc * bd;   // separators, the middle line, the hatching of the accessible bays
  return {p, n, rows, bw, bd, acc, ev, B, W, D, surf, total, lineLen, ws:p.ws !== false, cars:!!p.cars, occ:_dwsN(p.occ, 60, 0, 100), area:W * D};
}

// ── Carports ────────────────────────────────────────────────────────────────
const DW_PK_CP = {
  single:{lb:"Single cantilever (columns at the back)", rd:5.5, rows:1, cx:r => -r / 2 + 0.6},
  double:{lb:"Double cantilever, T (columns in the middle)", rd:11, rows:2, cx:() => 0},
  four:  {lb:"Four-post (columns front and back)", rd:5.5, rows:1, cx:r => [-r / 2 + 0.35, r / 2 - 0.35]}
};
const DW_PK_ROOF = {sheet:"Steel sheet, trapezoidal 0.5 mm", memb:"Shade membrane (HDPE / PVC)", solar:"Solar modules (the roof is the array)"};
const DW_PK_MEMB = {sand:["Sand", "#D8C7A3"], white:["White", "#EEF0F0"], green:["Green", "#4C8C5A"], blue:["Blue", "#3F6FA8"], grey:["Grey", "#8E9AA3"], red:["Terracotta", "#B5603E"]};
function dwPkCp(it){
  const p = (it && it.p) || {}, ty = DW_PK_CP[p.ty] ? p.ty : "single", T = DW_PK_CP[ty];
  const n = _dwsInt(p.n, 8, 1, 100), bw = _dwsN(p.bw, 2.5, 2.3, 3.5);
  const rd = _dwsN(p.rd, T.rd, 3, 16), ch = _dwsN(p.ch, 2.5, 2.0, 6), tl = _dwsN(p.tl, 5, 0, 15), t = tl * Math.PI / 180;
  const ov = 0.3, W = n * bw + 2 * ov;                       // the roof overhangs the end bays by 0.3 m
  const sp = _dwsInt(p.sp, 2, 1, 4), nf = Math.ceil(n / sp - 1e-9) + 1;
  const ys = []; for(let j = 0; j < nf; j++) ys.push(-n * bw / 2 + Math.min(j * sp, n) * bw);
  const cxs = [].concat(T.cx(rd)), cols = [];
  ys.forEach((y, j) => cxs.forEach((x, i) => cols.push({x, y, j, i})));
  const rf = DW_PK_ROOF[p.rf] ? p.rf : "sheet";
  const dr = 0.3, dp = rf === "memb" ? 0 : 0.15, dt = rf === "memb" ? 0.004 : rf === "solar" ? 0.035 : 0.03;   // rafter, purlin and cover depths
  const rise = rd * Math.tan(t), rs = rd / Math.cos(t);
  const zU = x => ch + (rd / 2 - x) * Math.tan(t);                                    // the rafters' underside at a point
  const zTop = x => zU(x) + (dr + dp + dt) / Math.cos(t);                              // the top of the roof at a point
  const nPur = rf === "memb" ? 0 : Math.max(2, Math.ceil(rs / 1.2) + 1);
  // the columns: a cantilever carries more, so a bigger section
  const sec = ty === "four" ? 0.15 : ty === "double" ? 0.2 : 0.25;
  const fdn = ty === "four" ? [0.8, 0.8, 0.8] : ty === "double" ? [1.4, 1.4, 1.0] : [1.6, 1.6, 1.2];
  const R = {p, ty, T, n, bw, rd, ch, tl, t, ov, W, sp, nf, ys, cxs, cols, rf, dr, dp, dt, rise, rs, zU, zTop, nPur, sec, fdn,
    rows:T.rows, bays:n * T.rows, area:W * rd, roofArea:W * rs, top:zTop(-rd / 2), marks:p.mk !== false, cars:!!p.cars, mc:DW_PK_MEMB[p.mc] ? p.mc : "sand"};
  R.colH = cols.map(c => zU(c.x));
  R.steelKg = Math.round(cols.length * (R.colH.reduce((a, b) => a + b, 0) / cols.length) * (sec * 4 * 0.008 * 7850)
    + nf * cxs.length / cxs.length * rs * 45 + nPur * W * 12);                       // columns (8 mm wall), rafters ~45 kg/m, purlins ~12 kg/m
  if(rf === "solar"){
    const M = (typeof DW_PV_MOD !== "undefined" && (DW_PV_MOD[p.mt] || DW_PV_MOD.n72)) || {W:1134, L:2278, P:580, kg:28, lb:"PV module"};
    const g = 0.02, Lm = M.L / 1000, Wm = M.W / 1000;
    R.M = M; R.mt = typeof DW_PV_MOD !== "undefined" && DW_PV_MOD[p.mt] ? p.mt : "n72";
    R.pvR = Math.max(1, Math.floor((rs - 0.1 + g) / (Lm + g))); R.pvC = Math.max(1, Math.floor((W - 0.1 + g) / (Wm + g)));
    R.pvOff = Math.max(0, (rs - 0.1 - (R.pvR * (Lm + g) - g)) / 2);   // the modules sit in the middle of the slope
    R.pvN = R.pvR * R.pvC; R.kwp = R.pvN * M.P / 1000; R.Lm = Lm; R.Wm = Wm; R.g = g;
  }
  return R;
}
// Is a point (drawing units) under a carport's roof? Answers {it, C, lx, ly} or null.
function dwPkCpAt(d, x, y){
  if(!d || !Array.isArray(d.items)) return null;
  const u = typeof dwUpm === "function" ? dwUpm(d) : 0; if(!u) return null;
  for(let i = d.items.length - 1; i >= 0; i--){
    const it = d.items[i]; if(!it || it.k !== "pk_cp") continue;
    const C = dwPkCp(it), a = (Number(it.a) || 0) * Math.PI / 180, dx = (x - (Number(it.x) || 0)) / u, dy = (y - (Number(it.y) || 0)) / u;
    const lx = dx * Math.cos(a) + dy * Math.sin(a), ly = -dx * Math.sin(a) + dy * Math.cos(a);
    if(Math.abs(lx) <= C.rd / 2 + 1e-6 && Math.abs(ly) <= C.W / 2 + 1e-6) return {it, C, lx, ly};
  }
  return null;
}
// A carport column's place on the drawing.
function dwPkColPts(it, d){
  const u = dwUpm(d) || 1, C = dwPkCp(it), a = (Number(it.a) || 0) * Math.PI / 180, ca = Math.cos(a), sa = Math.sin(a);
  const x0 = Number(it.x) || 0, y0 = Number(it.y) || 0;
  return C.cols.map((c, k) => ({k, x:x0 + (c.x * ca - c.y * sa) * u, y:y0 + (c.x * sa + c.y * ca) * u, lx:c.x, ly:c.y, top:C.colH[k], C}));
}

// ── Sizes for the plan, the hit test, the sheet's extents ──────────────────
let _dwsTreeBase = it => null;
if(typeof dwMdSize === "function"){
  const _dwsMdSize = dwMdSize;
  _dwsTreeBase = it => _dwsMdSize(it);
  dwMdSize = function(it){
    if(!it) return _dwsMdSize(it);
    if(it.k === "site_tree"){
      const S = _dwsMdSize(it), n = _dwsInt((it.p || {}).n, 1, 1, 200);
      if(!S || n < 2) return S && Object.assign({}, S, {cw:S.W});
      const R = dwSiteTreeRow(it), D = S.W + R.len * 1000;
      return Object.assign({}, S, {o:Object.assign({}, S.o, {D, lb:`${n} trees, ${dwRound(R.sp, 1)} m apart`}), D, cw:S.W, row:R});
    }
    const k = it.k, sym = (it.p || {}).sz === "sym";
    let L = null, D = 0, W = 0, H = 0, lb = "";
    if(k === "site_area"){ L = dwSiteArea(it); D = L.len; W = L.wd; H = Math.max(0.02, L.T.h); lb = `${dwRound(L.len, 1)} × ${dwRound(L.wd, 1)} m`; }
    else if(k === "site_hedge"){ L = dwSiteHedge(it); D = L.len; W = L.W; H = L.H; lb = `${dwRound(L.len, 1)} m`; }
    else if(k === "site_fence"){ L = dwSiteFence(it); D = L.len; W = L.W; H = L.H; lb = `${dwRound(L.len, 1)} m`; }
    else if(k === "site_pool"){ L = dwSitePool(it); D = L.Lo; W = L.Wo; H = 0.2; lb = `${dwRound(L.len, 1)} × ${dwRound(L.wd, 1)} m`; }
    else if(k === "pk_bays"){ L = dwPkBays(it); D = L.D; W = L.W; H = 0.1; lb = `${L.total} bays`; }
    else if(k === "pk_cp"){ L = dwPkCp(it); D = L.rd; W = L.W; H = L.top; lb = `${L.bays} bays`; }
    else return _dwsMdSize(it);
    const M = DW_MODEL[k], o = {id:"lay", lb, D:D * 1000, W:W * 1000, H:H * 1000, kg:0};
    return {o, M, W:o.W, D:o.D, H:o.H, kg:0, wall:false, sym, custom:false, clr:null, site:L};
  };
}
// A light pole is shown as its symbol, not as its 0.5 m base.
if(typeof dwMdFoot === "function"){
  const _dwsMdFoot = dwMdFoot;
  dwMdFoot = function(it, d){ return it && it.k === "lt_pole" ? null : _dwsMdFoot(it, d); };
}
if(typeof dwMdBoqNote === "function"){
  const _dwsBoqNote = dwMdBoqNote;
  dwMdBoqNote = function(it){ return it && (/^(site_|pk_)/.test(it.k) || it.k === "lt_pole") ? "" : _dwsBoqNote(it); };   // v342: the pole's size and weight were written on its lamp and its footing too
}
// A light pole's load: its heads.
if(typeof dwMepLoadW === "function"){
  const _dwsLoadW = dwMepLoadW;
  dwMepLoadW = function(it){
    if(!it || it.k !== "lt_pole") return _dwsLoadW(it);
    const p = it.p || {}, w = Number(p.w);
    if(p.w !== "" && p.w != null && isFinite(w)) return Math.max(0, w);
    const o = (dwMdSize(it) || {}).o || {};
    return (o.n || 1) * (Number(p.hw) > 0 ? Number(p.hw) : o.w || 100);
  };
}

// ════════════════════════════════════════════════════════════════════════════
//  The plan
// ════════════════════════════════════════════════════════════════════════════
const _DWS_PLAN = new Set(["site_area", "site_tree", "site_shrub", "site_hedge", "site_planter", "site_fountain", "site_pool", "site_fence", "site_gate", "pk_bays", "pk_cp"]);
// a wavy crown outline (trees and shrubs), n bumps
function _dwsCrown(cx, cy, r, n, rot){
  const pts = [], m = n * 6;
  for(let i = 0; i < m; i++){
    const a = (i / m) * Math.PI * 2 + (rot || 0), rr = r * (0.9 + 0.1 * Math.abs(Math.cos(i / 6 * Math.PI)));
    pts.push(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
  }
  return pts;
}
if(typeof dwMdPrims === "function"){
  const _dwsMdPrims = dwMdPrims;
  dwMdPrims = function(it, d, o, col, out){
    if(!it || !_DWS_PLAN.has(it.k)) return _dwsMdPrims(it, d, o, col, out);
    if(!it.id || (o && o.sym)) return false;
    const F = dwMdFoot(it, d); if(!F) return false;
    const u = F.u, x = F.x, y = F.y, ca = Math.cos(F.a * Math.PI / 180), sa = Math.sin(F.a * Math.PI / 180);
    const X = (px, py) => x + px * ca - py * sa, Y = (px, py) => y + px * sa + py * ca;
    const poly = pts => pts.flatMap(q => [X(q[0], q[1]), Y(q[0], q[1])]);
    const rect = (x0, y0, x1, y1) => poly([[x0, y0], [x1, y0], [x1, y1], [x0, y1]]);
    const seg = (x0, y0, x1, y1, st, lw, dash) => out.push({t:"p", pts:poly([[x0, y0], [x1, y1]]), z:false, st, lw, dash:dash || null});
    const th = dwTxtH(d), tag = (o && o.label === false) ? "" : (it.tag || "");
    const hd = F.hd, hw = F.hw;
    let sub = "", ex = hd, ey = hw;
    const k = it.k;
    if(k === "site_area"){
      const A = F.S.site, T = A.T;
      if(A.ty === "bnd"){
        out.push({t:"p", pts:rect(-hd, -hw, hd, hw), z:true, st:T.c, lw:0.5, dash:[6, 1.5, 1, 1.5]});
        sub = `${dwRound(A.per, 1)} m boundary`;
      } else {
        out.push({t:"p", pts:rect(-hd, -hw, hd, hw), z:true, st:dwHexMix(T.c, -0.35), fi:dwHexMix(T.c, 0.35), lw:0.2});
        if(A.kerb) out.push({t:"p", pts:rect(-hd, -hw, hd, hw), z:true, st:"#757575", lw:0.45});
        if(T.rows){
          const step = Math.max(1, Math.ceil(A.nRows / 120)), rs = A.rs * u;
          for(let i = 0; i < A.nRows; i += step){ const yy = -hw + (i + 0.5) * rs; if(yy < hw) seg(-hd * 0.98, yy, hd * 0.98, yy, "#689F38", 0.12); }
        }
        if(T.trees){
          const s = A.ts * u, r = Math.min(s * 0.42, DW_SITE_TREE[A.tt].W / 2 * u), many = A.nTrees > 600;
          const sx = many ? Math.ceil(A.nx / 25) : 1, sy = many ? Math.ceil(A.ny / 25) : 1;
          for(let i = 0; i < A.nx; i += sx) for(let j = 0; j < A.ny; j += sy){
            const cx = -hd + (i + 0.5) * (2 * hd / A.nx), cy = -hw + (j + 0.5) * (2 * hw / A.ny);
            out.push({t:"c", x:X(cx, cy), y:Y(cx, cy), r, st:"#558B2F", fi:"#AED581", lw:0.12});
          }
        }
        if(T.joints && !T.trees){
          // joints on paving and concrete, at most 40 each way
          const s = Math.max(T.joints, 2 * hd / u / 40, 2 * hw / u / 40) * u;
          if(T.joints >= 1 || s > 0.5 * u) for(let xx = -hd + s; xx < hd - 1e-6; xx += s) seg(xx, -hw, xx, hw, dwHexMix(T.c, -0.3), 0.08);
          for(let yy = -hw + s; yy < hw - 1e-6 && (T.joints >= 1 || s > 0.5 * u); yy += s) seg(-hd, yy, hd, yy, dwHexMix(T.c, -0.3), 0.08);
        }
        if(A.ty === "grass" || A.ty === "soil" || A.ty === "sand" || A.ty === "gravel"){
          // a few marks of the ground, spread over it
          const n = Math.min(60, Math.max(4, Math.round(A.area / 25))), c = dwHexMix(T.c, -0.45);
          for(let i = 0; i < n; i++){
            const fx = ((i * 0.754878 + 0.5) % 1) * 2 - 1, fy = ((i * 0.569840 + 0.5) % 1) * 2 - 1,   // v342: the old pair added up to 1, so all marks stood on two diagonal lines
              cx = fx * hd * 0.9, cy = fy * hw * 0.9, s = 0.25 * u;
            if(A.ty === "grass" || A.ty === "soil"){ seg(cx - s, cy - s * 0.6, cx, cy, c, 0.1); seg(cx, cy, cx + s * 0.6, cy - s, c, 0.1); }
            else out.push({t:"c", x:X(cx, cy), y:Y(cx, cy), r:0.08 * u, st:c, lw:0.08});
          }
        }
        sub = `${T.lb}, ${dwRound(A.area, 1)} m²` + (T.trees ? ` · ${A.nTrees} trees` : T.rows ? ` · ${A.nRows} rows` : "");
      }
    } else if(k === "site_tree" || k === "site_shrub"){
      const r = Math.min(hd, hw), TT = k === "site_tree" ? DW_SITE_TREE[F.S.o.tt || "olive"] || DW_SITE_TREE.olive : null;
      const palm = TT && (F.S.o.tt === "palm" || F.S.o.tt === "fan"), R = k === "site_tree" ? dwSiteTreeRow(it) : null;
      // v329: a row of trees, each at its place along the item
      (R ? R.off : [0]).forEach((o, j) => {
        const tx = X(o * u, 0), ty = Y(o * u, 0);
        out.push({t:"p", pts:_dwsCrown(tx, ty, r, palm ? 12 : k === "site_shrub" ? 6 : 9, F.a * Math.PI / 180 + j), z:true, st:"#558B2F", fi:dwHexMix(TT ? TT.c : "#7CB342", 0.55), lw:0.18});
        if(palm) for(let i = 0; i < 12; i++){ const a = i / 12 * Math.PI * 2; out.push({t:"p", pts:[tx, ty, tx + Math.cos(a) * r * 0.92, ty + Math.sin(a) * r * 0.92], z:false, st:"#33691E", lw:0.1}); }
        else if(TT) out.push({t:"c", x:tx, y:ty, r:Math.max(0.08 * u, (TT.t || 0.3) / 2 * u), st:"#5D4037", fi:"#8D6E63", lw:0.12});
      });
      if(TT) sub = R && R.n > 1 ? `${R.n} × ${TT.lb}, ${dwRound(R.sp, 1)} m apart` : TT.lb;
      ex = R && R.n > 1 ? hd : r; ey = r;
    } else if(k === "site_hedge"){
      const H = F.S.site, n = Math.max(2, Math.min(80, Math.round(H.len / 0.6)));
      out.push({t:"p", pts:rect(-hd, -hw, hd, hw), z:true, st:"#558B2F", fi:"#AED581", lw:0.2});
      for(let i = 0; i < n; i++){ const cx = -hd + (i + 0.5) * 2 * hd / n; out.push({t:"c", x:X(cx, 0), y:Y(cx, 0), r:Math.min(hw * 0.95, hd / n * 1.1), st:"#7CB342", lw:0.08}); }
      sub = `${dwRound(H.len, 1)} m, ${H.T.lb}`;
    } else if(k === "site_planter"){
      const S = F.S;
      if(S.o.rd){ out.push({t:"c", x, y, r:Math.min(hd, hw), st:col, fi:"#ECEFF1", lw:0.3}); out.push({t:"c", x, y, r:Math.min(hd, hw) * 0.78, st:"#795548", fi:"#A1887F", lw:0.12}); }
      else { out.push({t:"p", pts:rect(-hd, -hw, hd, hw), z:true, st:col, fi:"#ECEFF1", lw:0.3}); out.push({t:"p", pts:rect(-hd + 0.06 * u, -hw + 0.06 * u, hd - 0.06 * u, hw - 0.06 * u), z:true, st:"#795548", fi:"#A1887F", lw:0.12}); }
      out.push({t:"p", pts:_dwsCrown(x, y, Math.min(hd, hw) * 0.6, 6, 0), z:true, st:"#558B2F", fi:"#C5E1A5", lw:0.12});
    } else if(k === "site_fountain"){
      const S = F.S, ft = S.o.ft, r = Math.min(hd, hw);
      if(ft === "sq"){ out.push({t:"p", pts:rect(-hd, -hw, hd, hw), z:true, st:col, fi:"#ECEFF1", lw:0.3}); out.push({t:"p", pts:rect(-hd * 0.88, -hw * 0.88, hd * 0.88, hw * 0.88), z:true, st:"#0277BD", fi:"#B3E5FC", lw:0.15}); }
      else if(ft === "wall"){ out.push({t:"p", pts:rect(-hd, -hw, hd, hw), z:true, st:col, fi:"#ECEFF1", lw:0.3}); out.push({t:"p", pts:rect(-hd * 0.2, -hw * 0.9, hd * 0.85, hw * 0.9), z:true, st:"#0277BD", fi:"#B3E5FC", lw:0.15}); }
      else { out.push({t:"c", x, y, r, st:col, fi:"#ECEFF1", lw:0.3}); out.push({t:"c", x, y, r:r * 0.86, st:"#0277BD", fi:"#B3E5FC", lw:0.15}); }
      if(ft === "tier"){ out.push({t:"c", x, y, r:r * 0.38, st:"#0277BD", lw:0.12}); out.push({t:"c", x, y, r:r * 0.22, st:"#0277BD", lw:0.12}); out.push({t:"c", x, y, r:r * 0.06, st:col, fi:col, lw:0.1}); }
      else if(ft !== "wall"){ const n = 12; for(let i = 0; i < n; i++){ const a = i / n * Math.PI * 2; out.push({t:"c", x:x + Math.cos(a) * r * 0.6, y:y + Math.sin(a) * r * 0.6, r:r * 0.035, st:"#0277BD", fi:"#0277BD", lw:0.08}); } }
    } else if(k === "site_pool"){
      const P = F.S.site, c = P.cope * u;
      out.push({t:"p", pts:rect(-hd, -hw, hd, hw), z:true, st:col, fi:"#ECEFF1", lw:0.3});
      out.push({t:"p", pts:rect(-hd + c, -hw + c, hd - c, hw - c), z:true, st:"#0277BD", fi:dwHexMix(P.T.c, 0.45), lw:0.2});
      if(P.pt === "pool"){ seg(hd - c - 0.3 * u, -hw + c + 0.5 * u, hd - c - 0.3 * u, -hw + c + 1.0 * u, "#455A64", 0.25); }
      sub = `${P.T.lb}, ${dwRound(P.area, 1)} m², ${dwRound(P.vol, 1)} m³`;
    } else if(k === "site_fence"){
      const Fn = F.S.site, s = Fn.sp * u;
      if(Fn.wall) out.push({t:"p", pts:rect(-hd, -hw, hd, hw), z:true, st:col, fi:dwHexMix(col, 0.55), lw:0.3});
      else { seg(-hd, 0, hd, 0, col, 0.35); }
      const step = Math.max(1, Math.ceil(Fn.posts / 150));
      for(let i = 0; i < Fn.posts; i += step){
        const px = Math.min(hd, -hd + i * s), pr = (Fn.wall ? 0.2 : 0.06) * u;
        out.push({t:"p", pts:rect(px - pr, -Math.max(pr, hw), px + pr, Math.max(pr, hw)), z:true, st:col, fi:col, lw:0.1});
      }
      if(Fn.rz) for(let xx = -hd; xx < hd; xx += 0.6 * u) out.push({t:"c", x:X(xx + 0.3 * u, 0), y:Y(xx + 0.3 * u, 0), r:0.22 * u, st:"#616161", lw:0.06});
      sub = `${Fn.T.lb}, ${dwRound(Fn.H, 2)} m high`;
    } else if(k === "site_gate"){
      const S = F.S, g = S.o.gt, pr = Math.max(0.2 * u, hd);
      out.push({t:"p", pts:rect(-pr, -hw - 0.4 * u, pr, -hw), z:true, st:col, fi:col, lw:0.15});
      out.push({t:"p", pts:rect(-pr, hw, pr, hw + 0.4 * u), z:true, st:col, fi:col, lw:0.15});
      if(g === "slide"){ seg(0, -hw, 0, hw, col, 0.45); seg(-0.25 * u, hw, -0.25 * u, hw + 2 * hw * 0.9, col, 0.2, [2, 1]); }
      else if(g === "swing"){
        [-1, 1].forEach(sg => { const by = sg * hw, L = hw; seg(0, by, L * 0.7, by - sg * L * 0.7, col, 0.3);
          const pts = []; for(let i = 0; i <= 12; i++){ const a = (i / 12) * Math.PI / 2; pts.push([L * Math.sin(a), by - sg * L * Math.cos(a)]); }   // v342: round its hinge, from closed to open
          out.push({t:"p", pts:poly(pts), z:false, st:col, lw:0.12, dash:[1, 0.8]}); });
      } else { seg(0, -hw, hw * 1.6, -hw + hw * 1.2, col, 0.3); }
    } else if(k === "pk_bays"){
      const B = F.S.site, bd = B.bd * u;
      const fill = B.surf === "none" ? null : B.surf === "pave" ? "#EFE6D8" : B.surf === "grav" ? "#ECE9E4" : "#E0E0E0";
      out.push({t:"p", pts:rect(-hd, -hw, hd, hw), z:true, st:col, fi:fill, lw:0.2});
      for(let r = 0; r < B.rows; r++){
        const x0 = B.rows === 2 ? (r === 0 ? 0 : -bd) : -hd, x1 = x0 + bd, front = B.rows === 2 ? (r === 0 ? x1 : x0) : x1;
        B.B.L.forEach(b => {
          const y0 = -hw + b.y0 * u, y1 = -hw + b.y1 * u;
          seg(x0, y0, x1, y0, "#37474F", 0.25);
          if(b.t === "acc"){ const yh = y1 - 1.2 * u; seg(x0, yh, x1, yh, "#1565C0", 0.2); for(let q = 0; q < 6; q++){ const xx = x0 + (q + 0.5) * bd / 6; seg(xx - 0.3 * u, yh, xx + 0.3 * u, y1, "#1565C0", 0.1); }
            // v342: the wheelchair drawn in lines (the ♿ letter is not in the font of the DXF, where it came out as a box)
            const wx = X((x0 + x1) / 2, (y0 + yh) / 2), wy = Y((x0 + x1) / 2, (y0 + yh) / 2), s = Math.min(1.2 * u, th * 1.4), wh = [];
            for(let q = 0; q <= 14; q++){ const a = (100 + q * 230 / 14) * Math.PI / 180; wh.push(wx + s * (-0.02 + 0.28 * Math.cos(a)), wy + s * (-0.14 + 0.28 * Math.sin(a))); }
            out.push({t:"c", x:wx - 0.05 * s, y:wy + 0.42 * s, r:0.09 * s, st:"#1565C0", fi:"#1565C0", lw:0.1});
            out.push({t:"p", pts:[wx - 0.05 * s, wy + 0.3 * s, wx - 0.05 * s, wy, wx + 0.22 * s, wy, wx + 0.34 * s, wy - 0.3 * s], z:false, st:"#1565C0", lw:0.35});
            out.push({t:"p", pts:wh, z:false, st:"#1565C0", lw:0.35}); }
          if(b.t === "ev") out.push({t:"x", s:"EV", x:X((x0 + x1) / 2, (y0 + y1) / 2), y:Y((x0 + x1) / 2, (y0 + y1) / 2), h:Math.min(0.9 * u, th * 1.2), r:0, al:"c", va:"m", co:"#2E7D32", b:true});
          if(B.ws){ const wx = front === x1 ? x0 + 0.8 * u : x1 - 0.8 * u, wy = (y0 + y1) / 2; out.push({t:"p", pts:rect(wx - 0.08 * u, wy - 0.9 * u, wx + 0.08 * u, wy + 0.9 * u), z:true, st:"#F9A825", fi:"#FFF59D", lw:0.08}); }
        });
        const yl = -hw + B.B.W * u; seg(x0, yl, x1, yl, "#37474F", 0.25);
      }
      if(B.rows === 2) seg(0, -hw, 0, hw, "#37474F", 0.25);
      sub = `${B.total} bays (${B.rows === 2 ? "2 rows" : "1 row"} of ${B.n})` + (B.acc ? `, ${B.acc * B.rows} accessible` : "") + (B.ev ? `, ${B.ev * B.rows} EV` : "");
    } else if(k === "pk_cp"){
      const C = F.S.site;
      // the roof, overhead: dashed; the columns and the frames solid
      out.push({t:"p", pts:rect(-hd, -hw, hd, hw), z:true, st:col, fi:C.rf === "solar" ? "#DDE6F0" : null, lw:0.3, dash:[3, 1.5]});
      seg(hd, -hw, hd, hw, col, 0.5, [3, 1.5]);                               // the low edge
      if(C.rf === "solar" && C.pvN <= 2000){
        const Lm = C.Lm * Math.cos(C.t) * u, Wm = C.Wm * u, gx = C.g * Math.cos(C.t) * u, gy = C.g * u;
        const x0 = hd - (0.05 + (C.pvOff || 0)) * Math.cos(C.t) * u, y0 = -C.pvC * (Wm + gy) / 2;
        for(let r = 0; r < C.pvR; r++) for(let c = 0; c < C.pvC; c++){
          const a0 = x0 - r * (Lm + gx), b0 = y0 + c * (Wm + gy);
          out.push({t:"p", pts:rect(a0 - Lm, b0, a0, b0 + Wm), z:true, st:"#90A4AE", fi:"#1D3557", lw:0.05});
        }
      }
      C.ys.forEach(yy => seg(-hd, yy * u, hd, yy * u, col, 0.18, [1, 1]));
      C.cols.forEach(c => { const s = C.sec / 2 * u; out.push({t:"p", pts:rect(c.x * u - s, c.y * u - s, c.x * u + s, c.y * u + s), z:true, st:col, fi:col, lw:0.15}); });
      if(C.marks){
        const bd = Math.min(5, C.rd / C.rows) * u;
        for(let r = 0; r < C.rows; r++){
          const x0 = C.rows === 2 ? (r === 0 ? 0 : -bd) : (C.rd / 2) * u - bd, x1 = x0 + bd;
          for(let i = 0; i <= C.n; i++){ const yy = (-C.n * C.bw / 2 + i * C.bw) * u; seg(x0, yy, x1, yy, "#37474F", 0.18); }
        }
      }
      sub = `${DW_PK_CP[C.ty].lb.split(" (")[0]}, ${C.bays} bays, clear ${dwRound(C.ch, 2)} m` + (C.rf === "solar" ? ` · ${dwRound(C.kwp, 1)} kWp` : "");
    }
    if(tag || sub){
      dwLblPair(it, d, {x, y, ex:Math.abs(ex * ca) + Math.abs(ey * sa), ey:Math.abs(ex * sa) + Math.abs(ey * ca), tag, sub, co:col, th}, out);
    }
    return true;
  };
}
// The two lines of a label, the tag and what it is: beside the object where it.lp says, or (v348) at it.lo,
// metres from its middle (a third number, 90: written upwards), where the surroundings drawn in one step found room for it. it.l1: the tag alone.
function dwLblPair(it, d, q, out){
  if(!q.tag) return; const s = it.l1 ? "" : q.sub, th = q.th, put = (x, y, al, va, sg) => { out.push({t:"x", s:q.tag, x, y, h:th, r:0, al, va, co:q.co, b:true}); if(s) out.push({t:"x", s, x, y:y + sg * th * 1.25, h:th * 0.8, r:0, al, va, co:q.co, b:false}); };
  if(Array.isArray(it.lo) && isFinite(it.lo[0]) && isFinite(it.lo[1])){ const u = dwUpm(d) || 1, X = q.x + it.lo[0] * u, Y = q.y + it.lo[1] * u; if(Number(it.lo[2]) === 90){ out.push({t:"x", s:q.tag, x:X - (s ? th * 0.6 : 0), y:Y, h:th, r:90, al:"c", va:"m", co:q.co, b:true}); if(s) out.push({t:"x", s, x:X + th * 0.65, y:Y, h:th * 0.8, r:90, al:"c", va:"m", co:q.co, b:false}); return; } return put(X, Y + (s ? th * 0.6 : 0), "c", "m", -1); }
  const L = DW_LABEL_POS[it.lp] || DW_LABEL_POS.br, gap = dwSymR(d) * 0.15; put(q.x + Math.sign(L[0]) * (q.ex + gap), q.y + Math.sign(L[1]) * (q.ey + gap), L[2], L[3], L[3] === "b" ? 1 : -1);
}
// A site boundary is picked by its line only, so a tap inside it still reaches what is there.
function dwHitEdgeOnly(it){ return !!(it && it.k === "site_area" && (it.p || {}).ty === "bnd"); }
// What draws first: ground areas, pools and parking bays lie under the rest.
function dwDrawRank(it){ const K = it && typeof dwKind === "function" ? dwKind(it.k) : null; return K && K.under ? 0 : 1; }
function dwDrawOrder(items){
  const I = items || [];
  if(!I.some(it => dwDrawRank(it) === 0)) return I;
  return I.filter(it => dwDrawRank(it) === 0).concat(I.filter(it => dwDrawRank(it) !== 0));
}

// ════════════════════════════════════════════════════════════════════════════
//  Properties
// ════════════════════════════════════════════════════════════════════════════
function _dwsNum(fl, lb, v, ph){
  const ed = _dwE && _dwE.canEdit;
  return _dwFld(lb, `<input type="number" inputmode="decimal" step="any" value="${_dwEsc(v == null ? "" : v)}" placeholder="${_dwEsc(ph)}" ${ed ? `onchange="dwSetP(${jsArg(fl)},this.value,1,1)"` : "disabled"}>`);
}
function _dwsTxt(fl, lb, v, ph){
  const ed = _dwE && _dwE.canEdit;
  return _dwFld(lb, `<input type="text" value="${_dwEsc(v == null ? "" : v)}" placeholder="${_dwEsc(ph || "")}" maxlength="60" ${ed ? `onchange="dwSetP(${jsArg(fl)},this.value,0,1)"` : "disabled"}>`);
}
const _dwsKv = rows => `<div class="dw-kv">${rows.filter(Boolean).map(r => `<div><span>${_dwEsc(r[0])}</span><b>${_dwEsc(r[1])}</b></div>`).join("")}</div>`;
function dwSiteAreaHTML(it){
  const A = dwSiteArea(it), p = it.p || {}, T = A.T;
  let x = "";
  if(T.rows) x += `<div class="dw-grid2">${_dwsNum("p.rs", "Row spacing (m)", p.rs, A.rs)}${_dwsTxt("p.crop", "Crop", p.crop, "e.g. tomatoes, wheat")}</div>`;
  if(T.trees) x += `<div class="dw-grid2">${_dwFld("Trees", _dwSel("p.tt", A.tt, Object.keys(DW_SITE_TREE).map(k => [k, DW_SITE_TREE[k].lb]), true))}${_dwsNum("p.ts", "Spacing (m)", p.ts, A.ts)}</div>`;
  const opts = [];
  if(T.kerb) opts.push(_dwChkF("p.kb", !!p.kb, "Kerb all round"));
  return `<div class="dw-sec"><div class="dw-sh">Ground area</div>
    <div class="dw-grid2">${_dwFld("Kind", _dwSel("p.ty", A.ty, Object.keys(DW_SITE_SURF).map(k => [k, DW_SITE_SURF[k].lb]), true))}
    ${T.irr ? _dwFld("Irrigation", _dwSel("p.irr", A.irr, Object.keys(DW_SITE_IRR).map(k => [k, DW_SITE_IRR[k]]), true)) : ""}
    ${_dwsNum("p.len", "Length (m)", p.len, A.len)}${_dwsNum("p.wd", "Width (m)", p.wd, A.wd)}</div>${x}
    ${opts.length ? `<div class="dw-tgs">${opts.join("")}</div>` : ""}
    ${_dwsKv([A.ty === "bnd" ? ["Boundary length", `${dwRound(A.per, 1)} m`] : ["Area", `${dwRound(A.area, 1)} m²`],
      A.ty !== "bnd" ? ["Edge", `${dwRound(A.per, 1)} m`] : null, T.rows ? ["Crop rows", `${A.nRows} × ${dwRound(A.len, 1)} m = ${dwRound(A.rowLen, 0)} m`] : null,
      T.trees ? ["Trees", `${A.nx} × ${A.ny} = ${A.nTrees}`] : null, A.heads ? ["Sprinkler heads", `≈ ${A.heads}`] : null, A.drip ? ["Drip line", `≈ ${dwRound(A.drip, 0)} m`] : null])}
    <div class="dw-note">${A.ty === "bnd" ? "The site boundary: drawn as a dash-dot line, counted in metres. Draw the fence on it with Fence." :
      "Drawn under everything else, so put paths, planters and trees on top. For an L-shape, put two areas side by side. Its length runs along the item's direction (turn it with Rotation)."}</div></div>`;
}
function dwSiteHedgeHTML(it){
  const H = dwSiteHedge(it), p = it.p || {};
  return `<div class="dw-sec"><div class="dw-sh">Hedge</div>
    <div class="dw-grid2">${_dwFld("Height", _dwSel("p.hk", H.hk, Object.keys(DW_SITE_HEDGE).map(k => [k, DW_SITE_HEDGE[k].lb]), true))}${_dwsNum("p.len", "Length (m)", p.len, H.len)}
    ${_dwsNum("p.pm", "Plants per metre", p.pm, H.per)}${_dwsTxt("p.sp", "Plant", p.sp, "e.g. Conocarpus, Ficus nitida")}</div>
    ${_dwsKv([["Plants", `${H.plants}`], ["Width", `${dwRound(H.W, 2)} m`]])}
    <div class="dw-note">For a bend, put runs end to end.</div></div>`;
}
function dwSiteFenceHTML(it){
  const Fn = dwSiteFence(it), p = it.p || {};
  return `<div class="dw-sec"><div class="dw-sh">Fence / wall</div>
    <div class="dw-grid2">${_dwFld("Kind", _dwSel("p.ft", Fn.ft, Object.keys(DW_SITE_FENCE).map(k => [k, DW_SITE_FENCE[k].lb]), true))}${_dwsNum("p.len", "Length (m)", p.len, Fn.len)}
    ${_dwsNum("p.h", "Height (m)", p.h, Fn.H)}${_dwsNum("p.sp", Fn.wall ? "Piers every (m)" : "Posts every (m)", p.sp, Fn.sp)}</div>
    <div class="dw-tgs">${_dwChkF("p.rz", !!p.rz, "Razor wire on top")}</div>
    ${_dwsKv([[Fn.wall ? "Piers" : "Posts", `${Fn.posts} (${Fn.T.post})`], [Fn.wall ? "Wall face" : "Mesh / panels", `${dwRound(Fn.face, 1)} m²`], Fn.blocks ? ["Blocks (≈ 12.5 per m²)", `${Fn.blocks}`] : null])}
    <div class="dw-note">For a corner, put runs end to end; a gate goes in the gap. The engineer sizes the posts, piers and footings for the wind and the soil.</div></div>`;
}
function dwSitePoolHTML(it){
  const P = dwSitePool(it), p = it.p || {};
  return `<div class="dw-sec"><div class="dw-sh">Pool / pond</div>
    <div class="dw-grid2">${_dwFld("Kind", _dwSel("p.pt", P.pt, Object.keys(DW_SITE_POOL).map(k => [k, DW_SITE_POOL[k].lb]), true))}${_dwsNum("p.dp", "Water depth (m)", p.dp, P.dp)}
    ${_dwsNum("p.len", "Water length (m)", p.len, P.len)}${_dwsNum("p.wd", "Water width (m)", p.wd, P.wd)}</div>
    ${_dwsKv([["Water area", `${dwRound(P.area, 1)} m²`], ["Volume", `${dwRound(P.vol, 1)} m³`], ["Coping", `${dwRound(P.per + 4 * P.cope, 1)} m`],
      ["Pump to turn the water over in 6 h", `≈ ${dwRound(P.vol / 6, 1)} m³/h`]])}</div>`;
}
function dwPkBaysHTML(it){
  const B = dwPkBays(it), p = it.p || {};
  return `<div class="dw-sec"><div class="dw-sh">Parking bays</div>
    <div class="dw-grid2">${_dwsNum("p.n", "Bays in a row", p.n, B.n)}${_dwFld("Rows", _dwSel("p.rows", String(B.rows), [["1", "One row"], ["2", "Two rows, back to back"]], true))}
    ${_dwsNum("p.bw", "Bay width (m)", p.bw, B.bw)}${_dwsNum("p.bd", "Bay length (m)", p.bd, B.bd)}
    ${_dwsNum("p.acc", "Accessible bays in a row", p.acc, B.acc)}${_dwsNum("p.ev", "EV bays in a row", p.ev, B.ev)}
    ${_dwFld("Surface", _dwSel("p.sf", B.surf, [["asph", "Asphalt"], ["pave", "Interlock paving"], ["grav", "Gravel"], ["none", "None (drawn as a ground area)"]], true))}
    ${B.cars ? _dwsNum("p.occ", "Cars shown (%)", p.occ, B.occ) : ""}</div>
    <div class="dw-tgs">${_dwChkF("p.ws", B.ws, "Wheel stops")}${_dwChkF("p.cars", B.cars, "Cars for scale")}</div>
    ${_dwsKv([["Bays", `${B.total}`], ["Row length", `${dwRound(B.W, 1)} m`], ["Line marking", `${dwRound(B.lineLen, 0)} m`], B.surf !== "none" ? ["Surface", `${dwRound(B.area, 1)} m²`] : null])}
    <div class="dw-note">The cars face the aisle (the item's front, +x). Bays 2.5 × 5.0 m at 90° need a 6.0 m aisle; an accessible bay is 2.4 m plus a 1.2 m hatched side. Local rules decide.</div></div>`;
}
function dwPkCpHTML(it){
  const C = dwPkCp(it), p = it.p || {};
  const pv = typeof DW_PV_MOD !== "undefined" ? Object.keys(DW_PV_MOD).map(k => [k, DW_PV_MOD[k].lb]) : [];
  const warn = [];
  if(C.ch < 2.3) warn.push("The clear height is under 2.3 m: most cars fit, but vans and SUVs with roof boxes do not.");
  if(C.rf === "solar" && C.tl < 3) warn.push("Below about 3° the modules do not wash clean with the rain: dust builds up.");
  if(C.rf === "memb" && C.tl > 10) warn.push("A membrane roof is usually 0–10° with the fabric tensioned between the frames.");
  return `<div class="dw-sec"><div class="dw-sh">Carport</div>
    <div class="dw-grid2">${_dwFld("Kind", _dwSel("p.ty", C.ty, Object.keys(DW_PK_CP).map(k => [k, DW_PK_CP[k].lb]), true))}
    ${_dwFld("Roof", _dwSel("p.rf", C.rf, Object.keys(DW_PK_ROOF).map(k => [k, DW_PK_ROOF[k]]), true))}
    ${_dwsNum("p.n", C.rows === 2 ? "Bays on each side" : "Bays", p.n, C.n)}${_dwsNum("p.bw", "Bay width (m)", p.bw, C.bw)}
    ${_dwsNum("p.rd", "Roof depth (m)", p.rd, C.rd)}${_dwsNum("p.ch", "Clear height at the low edge (m)", p.ch, C.ch)}
    ${_dwsNum("p.tl", "Roof slope (°)", p.tl, C.tl)}${_dwFld("A column every", _dwSel("p.sp", String(C.sp), [["1", "1 bay"], ["2", "2 bays"], ["3", "3 bays"], ["4", "4 bays"]], true))}
    ${C.rf === "memb" ? _dwFld("Membrane colour", _dwSel("p.mc", C.mc, Object.keys(DW_PK_MEMB).map(k => [k, DW_PK_MEMB[k][0]]), true)) : ""}
    ${C.rf === "solar" && pv.length ? _dwFld("Modules", _dwSel("p.mt", C.mt, pv, true), "w") : ""}</div>
    <div class="dw-tgs">${_dwChkF("p.mk", C.marks, "Bay lines under it")}${_dwChkF("p.cars", C.cars, "Cars for scale")}</div>
    ${_dwsKv([["Bays covered", `${C.bays}`], ["Roof", `${dwRound(C.W, 1)} × ${dwRound(C.rd, 1)} m = ${dwRound(C.roofArea, 1)} m²`],
      ["Columns", `${C.cols.length}, SHS ${Math.round(C.sec * 1000)} mm, ${dwRound(Math.min(...C.colH), 2)}–${dwRound(Math.max(...C.colH), 2)} m`],
      ["Top of the roof", `${dwRound(C.top, 2)} m`], C.rf === "solar" ? ["Solar", `${C.pvN} × ${C.M.P} W = ${dwRound(C.kwp, 2)} kWp`] : null, ["Steel (estimate)", `≈ ${dwRound(C.steelKg / 1000, 1)} t`]])}
    ${warn.map(w => `<div class="dw-warn">${_dwEsc(w)}</div>`).join("")}
    <div class="dw-note">The front (+x) is the low edge. Cameras, lights and antennas: put them on a column (the panel of the device offers it) or tick On the roof. A solar array drawn over a carport with a sheet roof goes on its roof by itself. Sizes are typical: the structural engineer designs the steel, the foundations and the wind loads.</div></div>`;
}
function _dwsTip(it){
  const t = {
    site_tree:"Keep big trees 3–5 m from buildings, carports and camera views; palms 2 m from paving edges. In the crown's spread, roots lift paving.",
    site_shrub:"Group shrubs by water need; drip irrigation one emitter per shrub.",
    site_planter:"Drainage holes and a gravel layer at the bottom; a drip line into each planter.",
    site_fountain:"The pump and filter go in a small plant room or a pit beside it, with an earth-leakage (30 mA) supply for the pump and the underwater lights.",
    site_gate:"A sliding gate needs a clear run beside it as long as the opening, plus the motor at the end; a swing gate needs its leaves' swing clear.",
    lt_pole:"Area lights: about 4–5 times the pole height apart for even light on a car park; poles 0.5 m back from the kerb, on a concrete footing."
  }[it.k];
  return t ? `<div class="dw-note">${t}</div>` : "";
}
if(typeof dwMdHTML === "function"){
  const _dwsMdHTML = dwMdHTML;
  dwMdHTML = function(it){
    if(it){
      if(it.k === "site_area") return dwSiteAreaHTML(it);
      if(it.k === "site_hedge") return dwSiteHedgeHTML(it);
      if(it.k === "site_fence") return dwSiteFenceHTML(it);
      if(it.k === "site_pool") return dwSitePoolHTML(it);
      if(it.k === "pk_bays") return dwPkBaysHTML(it);
      if(it.k === "pk_cp") return dwPkCpHTML(it);
    }
    let h = _dwsMdHTML(it);
    if(!it) return h;
    if(it.k === "pv_arr" && h){
      // an array that found a carport by itself says so
      try{
        const D = typeof _dwE !== "undefined" && _dwE ? _dwE.d : null, A = D && !DW_SITE_PVMODES.has((it.p || {}).mo) ? dwPvAutoMo(it, D) : null;
        if(A && A.cp) h = h.replace(/<\/div>\s*$/, `<div class="dw-note">On the roof of carport ${_dwEsc(A.cp.tag || "")}, found by itself (Mounting: Automatic).</div></div>`);
      }catch(e){}
      return h;
    }
    if(!/^(site_|lt_pole)/.test(it.k) || !h) return h;
    let x = "";
    if(it.k === "site_tree"){ const p = it.p || {}; x = `<div class="dw-grid2">${_dwsTxt("p.sp", "Species / variety", p.sp, "e.g. Phoenix dactylifera")}${_dwsNum("p.n", "Trees in a row", p.n, 1)}</div>${_dwsInt(p.n, 1, 1, 200) > 1 ? `<div class="dw-grid2">${_dwsNum("p.ts", "Spacing (m)", p.ts, dwRound(dwSiteTreeRow(it).sp, 1))}</div><div class="dw-hint">The trees stand in a line along the item's direction, centred on it. Turn the item to turn the row.</div>` : ""}`; }
    if(it.k === "lt_pole"){
      const o = (dwMdSize(it) || {}).o || {}, p = it.p || {};
      x = `<div class="dw-grid2">${_dwsNum("p.hw", "Each head (W)", p.hw, o.w || 100)}</div>${_dwsKv([["Heads", `${o.n || 1}`], ["Load", `${dwMepLoadW(it)} W`]])}`;
    }
    return h.replace(/<\/div>\s*$/, `${x}${_dwsTip(it)}</div>`);
  };
}
const DW_SITE_PVMODES = new Set(typeof DW_PV_MODE !== "undefined" ? Object.keys(DW_PV_MODE) : []);

// ════════════════════════════════════════════════════════════════════════════
//  Devices on a carport
// ════════════════════════════════════════════════════════════════════════════
// The roof of a carport is a roof: "On the roof", solar arrays and air
// terminals find it. A room under the point keeps its own roof first.
if(typeof dwhRoofZ === "function"){
  const _dwsRoofZ = dwhRoofZ;
  dwhRoofZ = function(d, x, y){
    const z = _dwsRoofZ(d, x, y);
    if(z > 0) return z;
    try{
      if(typeof dwRoomOfPt === "function" && dwRoomOfPt(d, x, y)) return 0;
      const H = dwPkCpAt(d, x, y);
      return H ? H.C.zTop(H.lx) : 0;
    }catch(e){ return 0; }
  };
}
if(typeof dwRoofTopAt === "function"){
  const _dwsTopAt = dwRoofTopAt;
  dwRoofTopAt = function(d, x, y){
    const r = _dwsTopAt(d, x, y);
    try{
      if(r && r.how === "roof" && !(typeof dwRoomOfPt === "function" && dwRoomOfPt(d, x, y))){
        const H = dwPkCpAt(d, x, y);
        if(H) return {z:r.z, how:"carport", cp:H.it, memb:H.C.rf === "memb"};
      }
    }catch(e){}
    return r;
  };
}
// The ground items are not devices on a roof.
if(typeof dwOnRoofOk === "function"){
  const _dwsRoofOk = dwOnRoofOk;
  dwOnRoofOk = function(it){ return it && (/^(site_|pk_)/.test(it.k) || it.k === "lt_pole") ? false : _dwsRoofOk(it); };
}
// Under a carport, a ceiling device hangs under its roof (51, 32).
if(typeof dw3pCeil === "function"){
  const _dwsCeil = dw3pCeil;
  dw3pCeil = function(d, x, y){
    try{
      if(!(typeof dwRoomOfPt === "function" && dwRoomOfPt(d, x, y))){
        const H = dwPkCpAt(d, x, y);
        if(H) return H.C.zU(H.lx);
      }
    }catch(e){}
    return _dwsCeil(d, x, y);
  };
}
// A solar array over a carport (Mounting: Automatic) lies on its roof at its
// slope; a membrane roof cannot carry it, and a solar roof already is one.
if(typeof dwPvAutoMo === "function"){
  const _dwsAutoMo = dwPvAutoMo;
  dwPvAutoMo = function(it, d){
    const r = _dwsAutoMo(it, d);
    try{
      if(r && r.mo === "gnd"){
        const D = d || (typeof _dwE !== "undefined" && _dwE && _dwE.d && (_dwE.d.items || []).indexOf(it) >= 0 ? _dwE.d : null)
          || (typeof _dw3 !== "undefined" && _dw3 && _dw3.d && (_dw3.d.items || []).indexOf(it) >= 0 ? _dw3.d : null);
        const H = D && !(typeof dwRoomOfPt === "function" && dwRoomOfPt(D, Number(it.x) || 0, Number(it.y) || 0)) ? dwPkCpAt(D, Number(it.x) || 0, Number(it.y) || 0) : null;
        if(H && H.C.rf === "sheet"){
          const ca = (Number(H.it.a) || 0), da = ((Number(it.a) || 0) - ca) * Math.PI / 180;
          // the carport's roof falls towards its front (+x); an array turned the same way lies at its full slope
          return {mo:"flush", cp:H.it, tl:Math.max(0, H.C.tl * Math.cos(da))};
        }
      }
    }catch(e){}
    return r;
  };
}
// The device panel: on a carport roof, or on a carport column.
function _dwsNearCol(d, it, maxM){
  const u = dwUpm(d) || 0; if(!u) return null;
  let best = null, bd = Infinity;
  (d.items || []).forEach(c => { if(c.k !== "pk_cp") return; dwPkColPts(c, d).forEach(q => { const dd = Math.hypot(q.x - (Number(it.x) || 0), q.y - (Number(it.y) || 0)) / u; if(dd < bd){ bd = dd; best = {cp:c, q, dist:dd}; } }); });
  return best && bd <= maxM ? best : null;
}
if(typeof dwOnRoofHTML === "function"){
  const _dwsRoofHTML = dwOnRoofHTML;
  dwOnRoofHTML = function(it){
    let h = _dwsRoofHTML(it);
    try{
      const E = _dwE; if(!E || !it || !dwOnRoofOk(it) || (it.p || {}).pole) return h;
      const d = E.d, p = it.p || {}, x = Number(it.x) || 0, y = Number(it.y) || 0;
      const T = dwRoofTopAt(d, x, y);
      if(p.onRoof && T.how === "carport"){
        h = h.replace(/<\/div>\s*$/,
          `<div class="dw-note">On the roof of carport ${_dwEsc(T.cp.tag || "")}, ${dwRound(T.z, 2)} m above the ground here: its heights count from there.</div>`
          + (T.memb ? `<div class="dw-warn">A shade membrane cannot carry equipment: fix it to a column or a frame instead.</div>` : "") + `</div>`);
      }
      const K = dwKind(it.k);
      const near = !p.onRoof && K && !(K.rack || K.door) ? _dwsNearCol(d, it, 1.5) : null;
      if(near){
        const top = near.q.top, cam = !!K.cam, hNow = Number(p.h) > 0 ? Number(p.h) : null;
        const want = dwRound(Math.max(2.2, top - 0.3), 2), fixed = p.cpcol === near.cp.id + ":" + near.q.k && near.dist <= 0.6;
        h += `<div class="dw-sec"><div class="dw-sh">On a carport column</div>
          <div class="dw-note">${fixed ? `Fixed to column ${near.q.k + 1} of carport ${_dwEsc(near.cp.tag || "")}: it moves with the carport.` : `Next to column ${near.q.k + 1} of carport ${_dwEsc(near.cp.tag || "")} (${dwRound(near.dist, 2)} m away).`} The column is ${dwRound(top, 2)} m high to its beam${cam ? `; a camera fixed to it sits best about ${want} m up, under the beam` : ""}.</div>
          ${E.canEdit && !fixed ? `<button type="button" class="btn btn-sm btn-secondary" onclick="dwPkFixToCol()">Fix to the column</button>` : ""}
          ${cam && hNow != null && hNow > top ? `<div class="dw-warn">At ${dwRound(hNow, 2)} m it is above the column, inside the roof: lower it, or tick On the roof.</div>` : ""}</div>`;
      }
    }catch(e){}
    return h;
  };
}
// Put the selected device on the face of the nearest carport column, facing
// away from it, at the column's height less 0.3 m (cameras) or 2.5 m (others).
window.dwPkFixToCol = function(){
  const E = _dwE, it = typeof _dwSelObj === "function" ? _dwSelObj() : null; if(!E || !E.canEdit || !it) return;
  const near = _dwsNearCol(E.d, it, 1.5); if(!near){ toast("No carport column within 1.5 m"); return; }
  const u = dwUpm(E.d) || 1, K = dwKind(it.k) || {}, q = near.q, C = q.C;
  const ca = (Number(near.cp.a) || 0) * Math.PI / 180;
  // face outwards from the carport's middle line, or along the camera's own direction when it looks away
  let dirX = Math.cos(ca), dirY = Math.sin(ca);
  if(q.lx > 0.01 || (C.ty === "double")){ /* columns at the middle or the front: keep facing the front */ }
  else { dirX = -dirX; dirY = -dirY; }
  if(K.cam){ const a = (Number(it.a) || 0) * Math.PI / 180; dirX = Math.cos(a); dirY = Math.sin(a); }
  const off = (C.sec / 2 + 0.06) * u;
  dwEdBegin();
  it.x = dwRound(q.x + dirX * off, 3); it.y = dwRound(q.y + dirY * off, 3);
  it.p = it.p || {};
  it.p.h = dwRound(K.cam ? Math.max(2.2, q.top - 0.3) : Math.min(2.5, q.top - 0.3), 2);
  it.p.cpcol = near.cp.id + ":" + q.k; delete it.p.hw;
  _dwsCableEnds(E.d, it);                             // v342: its cable stayed where the device had been
  dwEdChanged(); dwEdPanel();
  toast(`On column ${q.k + 1} of ${near.cp.tag || "the carport"}, ${it.p.h} m up`);
};

// v342: "Fix to the column" wrote the link (p.cpcol) and nothing read it, so a
// carport that was moved, turned or changed left its cameras in the air. They
// now follow their column, with the cables that end on them. A device dragged
// off its column is free again.
function _dwsColLinks(d, cp){
  const u = dwUpm(d) || 1, cols = cp && cp.k === "pk_cp" ? dwPkColPts(cp, d) : [], a = (Number(cp && cp.a) || 0) * Math.PI / 180, out = [];
  if(cols.length) (d.items || []).forEach(x => {
    const m = /^(.*):(\d+)$/.exec(String((x.p || {}).cpcol || "")); if(!m || m[1] !== cp.id) return;
    const q = cols[Number(m[2])], dx = q ? (Number(x.x) || 0) - q.x : 0, dy = q ? (Number(x.y) || 0) - q.y : 0;
    if(!q || Math.hypot(dx, dy) > 0.6 * u){ delete x.p.cpcol; return; }
    out.push({x, k:q.k, qx:q.x, qy:q.y, ox:dx * Math.cos(a) + dy * Math.sin(a), oy:-dx * Math.sin(a) + dy * Math.cos(a), da:(Number(x.a) || 0) - (Number(cp.a) || 0), top:q.top});
  });
  return out;
}
function _dwsColFollow(d, cp, L, near){
  if(!L.length) return;
  const cols = dwPkColPts(cp, d), a = (Number(cp.a) || 0) * Math.PI / 180, ca = Math.cos(a), sa = Math.sin(a);
  L.forEach(l => {
    // after a change of the carport's size its columns are counted anew: the one nearest to where it was
    const q = near ? cols.slice().sort((p, r) => Math.hypot(p.x - l.qx, p.y - l.qy) - Math.hypot(r.x - l.qx, r.y - l.qy))[0] : cols[l.k];
    if(!q) return;
    const x = l.x;
    x.x = dwRound(q.x + l.ox * ca - l.oy * sa, 4); x.y = dwRound(q.y + l.ox * sa + l.oy * ca, 4);
    x.a = _dwSnapAng(l.da + (Number(cp.a) || 0), 0);
    x.p.cpcol = cp.id + ":" + q.k;
    if(Math.abs(q.top - l.top) > 1e-6 && Number(x.p.h) > 0) x.p.h = dwRound(Math.max(0.3, Number(x.p.h) + q.top - l.top), 2);
    _dwsCableEnds(d, x);
  });
}
// The cables joined to a device that was moved end on it again.
function _dwsCableEnds(d, x){
  (d.cables || []).forEach(c => {
    const n = (c.pts || []).length; if(n < 4) return;
    if(c.from === x.id){ c.pts[0] = x.x; c.pts[1] = x.y; }
    if(c.to === x.id){ c.pts[n - 2] = x.x; c.pts[n - 1] = x.y; }
  });
}
// Runs a change of the carport and takes its devices along.
function _dwsColWith(id, near, run){
  const E = _dwE, cp = E && E.d && (E.d.items || []).find(x => x.id === id), L = cp && cp.k === "pk_cp" ? _dwsColLinks(E.d, cp) : [];
  const r = run();
  const now = L.length ? (E.d.items || []).find(x => x.id === id) : null;
  if(now){ _dwsColFollow(E.d, now, L, near); dwEdRenderContent(); }
  return r;
}
if(typeof _dwDragTo === "function"){
  const _dwsDragTo = _dwDragTo;
  _dwDragTo = function(g, w){ const a = arguments; return _dwsColWith(g && g.hit && g.hit.t === "item" ? g.hit.id : "", false, () => _dwsDragTo.apply(this, a)); };
}
// v347: a camera taken off its column, or a copy of one, is on no column: it kept the link, so
// "Height of all cameras" left it alone and a wall it was moved to never gave it its height.
function _dwsColFree(it, d){
  const m = /^(.*):(\d+)$/.exec(String((it && it.p || {}).cpcol || "")); if(!m) return;
  const cp = (d.items || []).find(x => x.id === m[1] && x.k === "pk_cp"), q = cp ? dwPkColPts(cp, d)[Number(m[2])] : null;
  if(!q || Math.hypot((Number(it.x) || 0) - q.x, (Number(it.y) || 0) - q.y) > 0.6 * (dwUpm(d) || 1)) delete it.p.cpcol;
}
if(typeof _dwDragDone === "function"){
  const _dwsDragDone = _dwDragDone;
  _dwDragDone = function(g){ const E = _dwE; if(E && g && g.k === "drag" && g.hit && g.hit.t === "item") _dwsColFree(E.d.items.find(x => x.id === g.hit.id), E.d); return _dwsDragDone.apply(this, arguments); };
}
if(typeof window.dwDupSel === "function"){
  const _dwsDup = window.dwDupSel;
  window.dwDupSel = function(){ const E = _dwE, n = E && E.d.items.length, r = _dwsDup.apply(this, arguments); if(E && E.d.items.length > n) _dwsColFree(E.d.items[E.d.items.length - 1], E.d); return r; };
}
if(typeof _dwRotateTo === "function"){
  const _dwsRotateTo = _dwRotateTo;
  _dwRotateTo = function(){ const E = _dwE, a = arguments; return _dwsColWith(E && E.sel && E.sel.t === "item" ? E.sel.id : "", false, () => _dwsRotateTo.apply(this, a)); };
}
if(typeof window.dwSetP === "function"){
  const _dwsSetP = window.dwSetP;
  window.dwSetP = function(f){ const E = _dwE, a = arguments; return _dwsColWith(E && E.canEdit && E.sel && E.sel.t === "item" ? E.sel.id : "", f !== "a", () => _dwsSetP.apply(this, a)); };
}
// v370: a size outside what is drawn and counted was taken as the nearest one without a word: 250 bays typed stood in
// the box, 200 were drawn and ordered. Now the box says the size that is used. (A drawing that has such a size opens as before.)
const DW_SITE_LIM = {
  site_area:{len:[0.5, 2000], wd:[0.5, 2000], rs:[0.3, 5], ts:[1.5, 30]}, site_tree:{n:[1, 200], ts:[1, 40]}, site_hedge:{len:[0.5, 1000], pm:[1, 8]},
  site_fence:{len:[1, 2000], h:[0.9, 6], sp:[1.5, 6]}, site_pool:{len:[1, 100], wd:[1, 60], dp:[0.2, 3]},
  pk_bays:{n:[1, 200], bw:[2.3, 3.5], bd:[4.5, 6.5], acc:[0, 200], ev:[0, 200], occ:[0, 100]}, pk_cp:{n:[1, 100], bw:[2.3, 3.5], rd:[3, 16], ch:[2, 6], tl:[0, 15]},
  pv_arr:{nr:[1, 6], nc:[1, 200], rw:[1, 60], gp:[0, 200], tl:[0, 60], ch:[0, 6], rp:[0.5, 60]}};
if(typeof dwCbOnSet === "function"){
  const _dwsOnSet = dwCbOnSet;
  dwCbOnSet = function(f, obj, val){
    _dwsOnSet(f, obj, val);
    const k = String(f).slice(2), L = obj && obj.p && /^p\./.test(f) && (DW_SITE_LIM[obj.k] || {})[k], v = L ? Number(obj.p[k]) : NaN;
    if(!L || obj.p[k] == null || obj.p[k] === "" || !isFinite(v)) return;
    const w = Math.min(L[1], Math.max(L[0], v));
    if(w !== v){ obj.p[k] = w; toast(`${dwRound(v, 2)} is outside what can be drawn here (${L[0]} to ${L[1]}): set to ${w}`, 5000); }
  };
}
if(typeof dwCbOnItemDelete === "function"){
  const _dwsOnDelete = dwCbOnItemDelete;
  dwCbOnItemDelete = function(d, id){ _dwsOnDelete(d, id); (d.items || []).forEach(x => { if(x.p && String(x.p.cpcol || "").indexOf(id + ":") === 0) delete x.p.cpcol; }); };
}

// ════════════════════════════════════════════════════════════════════════════
//  BOQ
// ════════════════════════════════════════════════════════════════════════════
// The name of a sized item: the catalogue's, or with a custom size the same kind with its own size (v342).
function _dwsLb(S){
  if(!S || !S.o) return "";
  if(!S.custom) return S.o.lb || "";
  const kind = String(S.o.lb || "").replace(/,?\s*(?:about )?(?:Ø\s*)?\d[\d.]*(?:\s*×\s*\d[\d.]*)?\s*m\b(?: opening)?/g, "").replace(/^[\s,]+/, "");
  return `${kind}${kind ? ", " : ""}${dwMdDims(S)} mm`;
}
// v347: how many of a carport's rows of bays are not already marked by a row of parking bays drawn
// there: the lines of bays under a carport were ordered twice.
function dwPkMarkRows(it, d, C){
  const u = d && dwUpm(d), bd = Math.min(5, C.rd / C.rows), a = (Number(it.a) || 0) * Math.PI / 180; if(!u) return C.rows;
  let n = 0;
  for(let r = 0; r < C.rows; r++){
    const lx = (C.rows === 2 ? (r === 0 ? bd / 2 : -bd / 2) : C.rd / 2 - bd / 2) * u, x = (Number(it.x) || 0) + lx * Math.cos(a), y = (Number(it.y) || 0) + lx * Math.sin(a);
    if(!(d.items || []).some(b => { if(b.k !== "pk_bays") return false; const B = dwPkBays(b), t = (Number(b.a) || 0) * Math.PI / 180, dx = (x - (Number(b.x) || 0)) / u, dy = (y - (Number(b.y) || 0)) / u;
      return Math.abs(dx * Math.cos(t) + dy * Math.sin(t)) <= B.D / 2 && Math.abs(-dx * Math.sin(t) + dy * Math.cos(t)) <= B.W / 2; })) n++;
  }
  return n;
}
function dwSiteBoq(it, d, add0){
  const sys = DW_SYS[it.k === "lt_pole" ? "lit" : /^pk_/.test(it.k) ? "pk" : "site"].lb, p = it.p || {}, k = it.k;
  // v342: a line is added up only with lines that say the same. The keys below name the kind of work,
  // so a 25 × 12 m pool was counted as a second 10 × 5 m one, 3 m bays as 2.5 m ones, and a clear
  // height, a hedge plant, a row spacing or a model was taken from the first item. No line for none.
  const add = (key, r) => { if(r[5] > 0) add0("site|" + r[1] + "|" + r[2] + "|" + r[4], r); };
  if(k === "site_area"){
    const A = dwSiteArea(it), T = A.T;
    if(A.ty === "bnd"){ add("sbnd", ["", "Site boundary (setting out, pegs at the corners)", "", sys, "m", dwRound(A.per, 1)]); return true; }
    add("sar|" + A.ty, ["", T.boq, "", sys, "m²", dwRound(A.area, 1)]);
    if(A.kerb) add("skerb", ["", "Kerb, precast concrete 150 × 300 mm, on concrete bed", "", sys, "m", dwRound(A.per, 1)]);
    if(T.rows) add("srow" + (A.crop ? "|" + A.crop : ""), ["", `Crop rows, ${dwRound(A.rs, 2)} m apart${A.crop ? " — " + A.crop : ""}`, "", sys, "m", dwRound(A.rowLen, 0)]);
    if(T.trees){
      const TT = DW_SITE_TREE[A.tt];
      add("stree|" + A.tt, ["", `Tree, ${TT.lb}, about ${TT.H} m when grown (with planting pit 1.0 × 1.0 × 1.0 m)`, "", sys, "No.", A.nTrees]);
    }
    if(A.heads) add("sspr", ["", "Irrigation: pop-up sprinkler head with its riser", "", sys, "No.", A.heads]);
    if(A.drip) add("sdrip", ["", "Irrigation: drip line 16 mm with emitters", "", sys, "m", dwRound(A.drip, 0)]);
    return true;
  }
  if(k === "site_tree"){
    const S = dwMdSize(it), TT = DW_SITE_TREE[S.o.tt] || DW_SITE_TREE.olive, n = dwSiteTreeRow(it).n;
    add("stree|" + S.o.tt + "|" + (p.sp || ""), ["", `Tree, ${TT.lb}${p.sp ? " (" + p.sp + ")" : ""}, about ${dwRound(S.H / 1000, 1)} m when grown (with planting pit 1.0 × 1.0 × 1.0 m)`, "", sys, "No.", n]);
    if(S.o.tt === "palm" || S.o.tt === "fan") add("spalmsup", ["", "Palm support (timber props) for the first year", "", sys, "set", n]);
    return true;
  }
  if(k === "site_shrub"){ const S = dwMdSize(it); add("sshrub|" + S.o.id, ["", `Shrub, ${_dwsLb(S)}`, p.m || "", sys, "No.", 1]); return true; }
  if(k === "site_hedge"){
    const H = dwSiteHedge(it);
    add("shedge|" + H.hk, ["", `Hedge, ${H.T.lb}${p.sp ? " (" + p.sp + ")" : ""}, ${dwRound(H.per, 1)} plants per m`, "", sys, "m", dwRound(H.len, 1)]);
    add("shedgep", ["", "Hedge plants", "", sys, "No.", H.plants]);
    return true;
  }
  if(k === "site_planter"){ const S = dwMdSize(it); add("splant|" + S.o.id, ["", `Planter, ${_dwsLb(S)}, with soil and drainage layer`, p.m || "", sys, "No.", 1]); return true; }
  if(k === "site_fountain"){
    const S = dwMdSize(it), ft = S.o.ft;
    add("sfount|" + S.o.id, ["", `Fountain, ${_dwsLb(S)}`, p.m || "", sys, "No.", 1]);
    add("sfpump|" + (ft === "wall" ? "s" : "b"), ["", ft === "wall" ? "Fountain pump, submersible, about 0.25 kW" : "Fountain pump with filter, about 0.75 kW", "", sys, "No.", 1]);
    if(ft !== "wall") add("sflight", ["", "Underwater LED light, 12 V, IP68", "", sys, "No.", ft === "tier" ? 4 : 8]);
    if(ft === "jet" || ft === "sq") add("sfjet", ["", "Fountain jet nozzle", "", sys, "No.", 12]);
    return true;
  }
  if(k === "site_pool"){
    const P = dwSitePool(it);
    add("spool|" + P.pt, ["", `${P.T.lb}, ${dwRound(P.len, 1)} × ${dwRound(P.wd, 1)} m, ${dwRound(P.dp, 2)} m deep (structure by the engineer)`, "", sys, "No.", 1]);
    add("spoolw", ["", `${P.T.lb}: water`, "", sys, "m³", dwRound(P.vol, 1)]);
    add("spoolc", ["", "Coping stone", "", sys, "m", dwRound(P.per + 4 * P.cope, 1)]);
    add("spoolp|" + P.pt, ["", `Circulation pump and filter, ≈ ${dwRound(P.vol / 6, 1)} m³/h`, "", sys, "No.", 1]);
    return true;
  }
  if(k === "site_fence"){
    const Fn = dwSiteFence(it), T = Fn.T;
    add("sfence|" + Fn.ft + "|" + dwRound(Fn.H, 2), ["", `${T.lb}, ${dwRound(Fn.H, 2)} m high`, "", sys, "m", dwRound(Fn.len, 1)]);
    add("sfpost|" + Fn.ft + "|" + dwRound(Fn.H, 2), ["", T.wall ? `Pier, ${T.post.replace(/^pier /, "")}, ${dwRound(Fn.H, 2)} m` : `Post, ${T.post}, ${dwRound(Fn.H + 0.6, 2)} m long (0.6 m in concrete)`, "", sys, "No.", Fn.posts]);
    if(T.wall){
      add("sfblock", ["", "Concrete block 400 × 200 × 200 mm", "", sys, "No.", Fn.blocks]);
      add("sfcope", ["", "Wall coping, precast concrete", "", sys, "m", dwRound(Fn.len, 1)]);
      add("sffdn", ["", "Strip footing under the wall (0.6 × 0.4 m)", "", sys, "m³", dwRound(Fn.len * 0.24, 2)]);
      if(T.rail) add("sfrail", ["", "Steel railing on the wall", "", sys, "m", dwRound(Fn.len, 1)]);
    } else add("sffdn2", ["", "Post footing, concrete 0.3 × 0.3 × 0.6 m", "", sys, "No.", Fn.posts]);
    if(Fn.rz) add("sfrazor", ["", "Razor wire coil Ø 450 mm on Y-arms", "", sys, "m", dwRound(Fn.len, 1)]);
    return true;
  }
  if(k === "site_gate"){
    const S = dwMdSize(it);
    add("sgate|" + S.o.id, ["", _dwsLb(S), p.m || "", sys, "No.", 1]);
    if(S.o.gt === "slide"){ add("sgmotor", ["", "Sliding gate motor with photocells, safety edge and remote", "", sys, "set", 1]); add("sgtrack", ["", "Gate track (V-rail) on a concrete beam", "", sys, "m", dwRound(S.W / 1000 * 2, 1)]); }
    if(S.o.gt === "swing") add("sgsw", ["", "Swing gate operators (pair) with photocells", "", sys, "set", 1]);
    return true;
  }
  if(k === "pk_bays"){
    const B = dwPkBays(it);
    add("pkbay", ["", `Parking bay, ${dwRound(B.bw, 2)} × ${dwRound(B.bd, 2)} m, 90°`, "", sys, "No.", (B.n - B.acc - B.ev) * B.rows]);
    if(B.acc) add("pkacc", ["", "Accessible parking bay with the symbol and a sign", "", sys, "No.", B.acc * B.rows]);
    if(B.ev) add("pkev", ["", "EV parking bay, green marking (the charger is its own item)", "", sys, "No.", B.ev * B.rows]);
    add("pkline", ["", "Bay line marking, white 100 mm (thermoplastic)", "", sys, "m", dwRound(B.lineLen, 0)]);
    if(B.ws) add("pkws", ["", "Wheel stop, precast concrete 1.8 m", "", sys, "No.", B.total]);
    if(B.surf !== "none") add("pksurf|" + B.surf, ["", B.surf === "pave" ? "Car park surface, interlock paving 80 mm" : B.surf === "grav" ? "Car park surface, compacted gravel 150 mm" : "Car park surface, asphalt 50 mm on 200 mm sub-base", "", sys, "m²", dwRound(B.area, 1)]);
    return true;
  }
  if(k === "pk_cp"){
    const C = dwPkCp(it);
    add("pkcp|" + C.ty + "|" + C.rf, ["", `Carport, ${DW_PK_CP[C.ty].lb}, ${{sheet:"steel sheet roof (trapezoidal 0.5 mm)", memb:"shade membrane roof (HDPE / PVC)", solar:"solar module roof"}[C.rf]}, clear ${dwRound(C.ch, 2)} m (design by the structural engineer)`, p.m || "", sys, "bays", C.bays]);
    add("pkcpcol|" + Math.round(C.sec * 1000), ["", `Carport column, SHS ${Math.round(C.sec * 1000)} mm, with base plate and anchor bolts`, "", sys, "No.", C.cols.length]);
    add("pkcpfdn|" + C.ty, ["", `Carport footing, ${C.fdn.map(v => dwRound(v, 1)).join(" × ")} m, with a 0.3 m pedestal`, "", sys, "No.", C.cols.length]);
    add("pkcpraf", ["", "Carport rafter (main beam)", "", sys, "m", dwRound(C.nf * C.rs, 1)]);
    if(C.nPur) add("pkcppur", ["", "Carport purlin, Z 200", "", sys, "m", dwRound(C.nPur * C.W, 1)]);
    if(C.rf === "sheet") add("pkcpsh", ["", "Roof sheet, trapezoidal steel 0.5 mm", "", sys, "m²", dwRound(C.roofArea, 1)]);
    if(C.rf === "memb") add("pkcpmb|" + C.mc, ["", `Shade membrane, ${DW_PK_MEMB[C.mc][0].toLowerCase()}, with tension cables`, "", sys, "m²", dwRound(C.roofArea * 1.05, 1)]);
    if(C.rf === "solar"){
      add("pkcppv|" + C.mt, ["", `PV module on the carport, ${C.M.lb}`, "", sys, "No.", C.pvN]);
      add("pkcppvr", ["", "Module mounting rails and clamps on the carport", "", sys, "m", dwRound(C.pvR * 2 * C.W, 1)]);
    }
    if(C.rf !== "memb"){ add("pkcpgut", ["", "Gutter along the low edge", "", sys, "m", dwRound(C.W, 1)]); add("pkcpdp", ["", "Downpipe Ø 100 mm", "", sys, "No.", C.ty === "four" ? C.nf : 2]); }
    add("pkcpst", ["", "Structural steel for carports (estimate)", "", sys, "t", dwRound(C.steelKg / 1000, 2)]);
    if(C.marks) add("pkline", ["", "Bay line marking, white 100 mm (thermoplastic)", "", sys, "m", dwRound(dwPkMarkRows(it, d, C) * (C.n + 1) * Math.min(5, C.rd / C.rows), 0)]);
    return true;
  }
  if(k === "lt_pole"){
    const S = dwMdSize(it), o = S.o, w = Number(p.hw) > 0 ? Number(p.hw) : o.w;
    add("ltpole|" + o.id + "|" + w, ["", `Light pole, ${_dwsLb(S)}, galvanised, with base plate`, p.m || "", sys, "No.", 1]);
    add("lthead|" + (o.mast ? "f" : "s") + "|" + w, ["", o.mast ? `LED floodlight ${w} W, IP66` : `LED street / area light ${w} W, IP66`, "", sys, "No.", o.n || 1]);
    add("ltfdn|" + Math.round(S.H / 1000), ["", `Light pole footing for ${Math.round(S.H / 1000)} m, concrete with anchor bolts`, "", sys, "No.", 1]);
    return true;
  }
  return false;
}
if(typeof dwCbItemBoq === "function"){
  const _dwsItemBoq = dwCbItemBoq;
  dwCbItemBoq = function(it, d, add){
    if(it && (/^(site_|pk_)/.test(it.k) || it.k === "lt_pole")){
      if(dwSiteBoq(it, d, add)) return true;
    }
    return _dwsItemBoq(it, d, add);
  };
}

// ════════════════════════════════════════════════════════════════════════════
//  Design checks
// ════════════════════════════════════════════════════════════════════════════
function _dwsInBld(d, x, y, m){
  if(typeof dwRoomOfPt === "function" && dwRoomOfPt(d, x, y)) return true;
  return !!(m && m.full && m.full.some(q => typeof _dwaInPoly === "function" && _dwaInPoly(x, y, q.poly)));
}
function dwSiteChecks(d){
  const out = [], u = d && typeof dwUpm === "function" ? dwUpm(d) : 0; if(!u) return out;
  const I = d.items || [], m = typeof dwArchModel === "function" && ((d.walls || []).length || (d.rooms || []).length) ? dwArchModel(d) : null;
  const P = (it, x, y, t, msg) => out.push({x, y, ids:[it.id], t, m:msg});
  const cps = I.filter(it => it.k === "pk_cp"), bays = I.filter(it => it.k === "pk_bays");
  // a carport across a building; its clear height
  cps.forEach(it => {
    const C = dwPkCp(it), F = dwFoot(it, d), tag = it.tag || "A carport";
    if(F && m){
      const a = F.a * Math.PI / 180, ca = Math.cos(a), sa = Math.sin(a); let n = 0;
      [-0.95, 0, 0.95].forEach(i => [-0.95, 0, 0.95].forEach(j => { if(_dwsInBld(d, F.x + ca * i * F.hd - sa * j * F.hw, F.y + sa * i * F.hd + ca * j * F.hw, m)) n++; }));
      if(n) P(it, F.x, F.y, `${tag} goes into a building.`, "Move it clear of the walls, or make it shorter.");
    }
    if(C.ch < 2.2) P(it, Number(it.x) || 0, Number(it.y) || 0, `${tag} is only ${dwRound(C.ch, 2)} m high at its low edge.`, "Give it at least 2.3–2.5 m clear so cars and vans pass under the beams.");
  });
  // a carport column inside a parking bay (not on a bay line)
  cps.forEach(cp => dwPkColPts(cp, d).forEach(q => {
    for(const b of bays){
      const B = dwPkBays(b), a = (Number(b.a) || 0) * Math.PI / 180, dx = (q.x - (Number(b.x) || 0)) / u, dy = (q.y - (Number(b.y) || 0)) / u;
      const lx = dx * Math.cos(a) + dy * Math.sin(a), ly = -dx * Math.sin(a) + dy * Math.cos(a);
      if(Math.abs(lx) > B.D / 2 - 0.3 || Math.abs(ly) > B.W / 2) continue;
      const along = ly + B.W / 2, edge = Math.min(...B.B.L.map(r => Math.min(Math.abs(along - r.y0), Math.abs(along - r.y1))));
      if(edge > C_COLTOL(q.C)){ P(cp, q.x, q.y, `Column ${q.k + 1} of ${cp.tag || "the carport"} stands inside a parking bay of ${b.tag || "the bays"}.`, "Line the columns up with the bay lines (same bay width and start), or turn off one of the two bay markings."); break; }
    }
  }));
  // trees: inside a building, into a carport roof, in front of a camera
  // v329: each tree of a row is checked at its own place
  const trees = [];
  I.filter(it => it.k === "site_tree").forEach(t => { const S = dwMdSize(t); dwSiteTreePts(t, u).forEach(q => trees.push({t, S, x:q[0], y:q[1]})); });
  const seen = new Set();
  trees.forEach(({t, S, x, y}) => {
    const r = (S.cw || S.W) / 2000, h = S.H / 1000, tag = t.tag || "A tree";
    if(m && _dwsInBld(d, x, y, m) && !seen.has(t.id + "b")){ seen.add(t.id + "b"); P(t, x, y, `${tag} stands inside a building.`, "Move it outside, or use a planter for an indoor plant."); }
    cps.forEach(cp => {
      if(seen.has(t.id + "|" + cp.id)) return;
      const C = dwPkCp(cp), a = (Number(cp.a) || 0) * Math.PI / 180, dx = (x - (Number(cp.x) || 0)) / u, dy = (y - (Number(cp.y) || 0)) / u;
      const lx = dx * Math.cos(a) + dy * Math.sin(a), ly = -dx * Math.sin(a) + dy * Math.cos(a);
      const ox = Math.max(0, Math.abs(lx) - C.rd / 2), oy = Math.max(0, Math.abs(ly) - C.W / 2), gap = Math.hypot(ox, oy);
      if(gap < r * 0.8 && h > C.zU(Math.max(-C.rd / 2, Math.min(C.rd / 2, lx))) && !seen.has(t.id + "|" + cp.id) && seen.add(t.id + "|" + cp.id))
        P(t, x, y, `${tag} grows into the roof of ${cp.tag || "a carport"}.`, `Its crown is about ${dwRound(2 * r, 1)} m wide and ${dwRound(h, 1)} m high: keep it ${dwRound(Math.max(0, r - gap) + 0.5, 1)} m further away, or choose a smaller tree.`);
    });
  });
  if(trees.length) I.filter(it => { const K = dwKind(it.k); return K && K.cam && K.cam !== "fish"; }).forEach(c => {
    let C = null; try{ C = typeof dwCamParams === "function" ? dwCamParams(c) : null; }catch(e){ C = null; }
    if(!C) return;
    const cc = typeof dwItemCenter === "function" ? dwItemCenter(c, d) : [Number(c.x) || 0, Number(c.y) || 0];
    const a = (Number(c.a) || 0) * Math.PI / 180, half = (Number(C.hfov) || 90) / 2 * Math.PI / 180, ch = (Number(C.h) || 3) + (typeof dwOnRoofZ === "function" ? dwOnRoofZ(c, d) : 0);
    for(const {t, S, x:tx, y:ty} of trees){
      const r = (S.cw || S.W) / 2000, h = S.H / 1000, dx = (tx - cc[0]) / u, dy = (ty - cc[1]) / u, dist = Math.hypot(dx, dy);
      if(dist < 0.5 || dist > 20 || h < ch - 0.5) continue;
      let da = Math.atan2(dy, dx) - a; while(da > Math.PI) da -= 2 * Math.PI; while(da < -Math.PI) da += 2 * Math.PI;
      if(Math.abs(da) <= half + Math.atan2(r, dist)){
        P(c, cc[0], cc[1], `${t.tag || "A tree"} is in front of ${c.tag || "a camera"}, ${dwRound(dist, 1)} m away.`, `Its crown (${dwRound(2 * r, 1)} m) blocks part of the view: move the camera or the tree, or raise the camera above it.`);
        break;
      }
    }
  });
  // equipment on a membrane roof; solar twice on one carport
  I.forEach(it => {
    const p = it.p || {}; if(!p.onRoof || /^(site_|pk_)/.test(it.k)) return;
    const H = dwPkCpAt(d, Number(it.x) || 0, Number(it.y) || 0);
    if(H && H.C.rf === "memb" && !(typeof dwRoomOfPt === "function" && dwRoomOfPt(d, Number(it.x) || 0, Number(it.y) || 0)))
      P(it, Number(it.x) || 0, Number(it.y) || 0, `${it.tag || "A device"} is set on the membrane roof of ${H.it.tag || "a carport"}.`, "A shade membrane cannot carry it: fix it to a column or a frame.");
  });
  I.filter(it => it.k === "pv_arr").forEach(a => {
    const x = Number(a.x) || 0, y = Number(a.y) || 0;
    if(typeof dwRoomOfPt === "function" && dwRoomOfPt(d, x, y)) return;
    const H = dwPkCpAt(d, x, y); if(!H) return;
    if(H.C.rf === "solar") P(a, x, y, `${a.tag || "A solar array"} lies on ${H.it.tag || "a carport"} whose roof is already solar modules.`, "Delete the array, or change the carport's roof to steel sheet.");
    else if(H.C.rf === "memb") P(a, x, y, `${a.tag || "A solar array"} is over the membrane roof of ${H.it.tag || "a carport"}.`, "A membrane cannot carry modules: choose the carport's Solar roof instead.");
  });
  // a light pole or a pole standing inside a parking bay
  const poles = [];
  I.filter(it => { const K = dwKind(it.k); return it.k === "lt_pole" || it.k === "site_tree" || (K && K.pole); }).forEach(it => {
    if(it.k === "site_tree") dwSiteTreePts(it, u).forEach(q => poles.push([it, q[0], q[1]])); else poles.push([it, Number(it.x) || 0, Number(it.y) || 0]); });
  const seenB = new Set();
  poles.forEach(([it, x, y]) => {
    if(seenB.has(it.id)) return;
    for(const b of bays){
      const B = dwPkBays(b), a = (Number(b.a) || 0) * Math.PI / 180, dx = (x - (Number(b.x) || 0)) / u, dy = (y - (Number(b.y) || 0)) / u;
      const lx = dx * Math.cos(a) + dy * Math.sin(a), ly = -dx * Math.sin(a) + dy * Math.cos(a);
      if(Math.abs(lx) < B.D / 2 - 0.4 && Math.abs(ly) < B.W / 2 - 0.2){
        const along = ly + B.W / 2, edge = Math.min(...B.B.L.map(r => Math.min(Math.abs(along - r.y0), Math.abs(along - r.y1))));
        if(edge > 0.3){ seenB.add(it.id); P(it, x, y, `${it.tag || "An item"} stands in the middle of a parking bay of ${b.tag || "the bays"}.`, "Move it onto a bay line, the island at the end of the row, or the kerb."); break; }
      }
    }
  });
  // outdoor items inside a building
  if(m) I.filter(it => it.k === "site_fountain" || it.k === "site_pool" || it.k === "pk_bays" || it.k === "lt_pole").forEach(it => {
    const x = Number(it.x) || 0, y = Number(it.y) || 0;
    if(_dwsInBld(d, x, y, m)) P(it, x, y, `${it.tag || DW_KINDS[it.k].lb} is inside a building.`, "It is drawn for the open site: move it outside.");
  });
  return out;
}
// a column within 0.35 m of a bay line (or the column's half width + 0.1) is on the line
function C_COLTOL(C){ return Math.max(0.35, C.sec / 2 + 0.1); }
if(typeof dwClashes === "function"){
  const _dwsClashes = dwClashes;
  dwClashes = function(d){
    const out = _dwsClashes.apply(this, arguments);
    try{
      dwSiteChecks(d).forEach(c => {
        const r = typeof dwRoomOfPt === "function" ? dwRoomOfPt(d, c.x, c.y) : null;
        out.push({k:"check", x:c.x, y:c.y, ids:c.ids, t:c.t, m:c.m, n:out.length + 1, room:r ? dwRoomLabel(r) : ""});
      });
    }catch(e){ console.warn("site checks", e); }
    return out;
  };
}

// v342: the legend counts a row of trees by its trees, as the BOQ does.
if(typeof dwLegendRows === "function"){
  const _dwsLegend = dwLegendRows;
  dwLegendRows = function(d){
    const R = _dwsLegend.apply(this, arguments);
    R.forEach(r => { if(r.t === "sym" && r.k === "site_tree") r.n = (d.items || []).reduce((n, it) => n + (it.k === "site_tree" ? dwSiteTreeRow(it).n : 0), 0); });
    return R;
  };
}

// ── Excel: "Site & car park" ────────────────────────────────────────────────
if(typeof dwArchSheets === "function"){
  const _dwsSheets = dwArchSheets;
  dwArchSheets = function(d, sheet){
    _dwsSheets.apply(this, arguments);
    try{
      const I = (d.items || []), rows = [];
      I.filter(it => it.k === "site_area").forEach(it => { const A = dwSiteArea(it);
        rows.push(["Ground", it.tag || "", A.T.lb, A.ty === "bnd" ? `${dwRound(A.per, 1)} m` : `${dwRound(A.len, 1)} × ${dwRound(A.wd, 1)} m = ${dwRound(A.area, 1)} m²`,
          [A.T.trees ? `${A.nTrees} × ${DW_SITE_TREE[A.tt].lb}` : A.T.rows ? `${A.nRows} rows${A.crop ? ", " + A.crop : ""}` : A.kerb ? "kerb all round" : "", A.irr ? DW_SITE_IRR[A.irr].toLowerCase() : ""].filter(Boolean).join("; "), ""]); });   // v342: "No irrigation" stood in the Check column, on asphalt too
      const tc = {};
      // v347: with their own size (one typed in was written as the catalogue's), and the shrubs, which were left out
      I.filter(it => it.k === "site_tree").forEach(it => { const R = dwSiteTreeRow(it), k = [DW_SITE_TREE[R.tt].lb, `about ${dwRound(R.H, 1)} m, ${dwRound(R.cw, 1)} m crown`].join("|"); tc[k] = (tc[k] || 0) + R.n; });
      Object.keys(tc).forEach(k => rows.push(["Trees", "", k.split("|")[0], `${tc[k]} No.`, k.split("|")[1], ""]));
      const sc = {}; I.filter(it => it.k === "site_shrub").forEach(it => { const k = _dwsLb(dwMdSize(it)); sc[k] = (sc[k] || 0) + 1; });
      Object.keys(sc).forEach(k => rows.push(["Shrubs", "", k, `${sc[k]} No.`, "", ""]));
      I.filter(it => it.k === "site_hedge").forEach(it => { const H = dwSiteHedge(it); rows.push(["Hedge", it.tag || "", H.T.lb, `${dwRound(H.len, 1)} m`, `${H.plants} plants`, ""]); });
      I.filter(it => it.k === "site_fence").forEach(it => { const F = dwSiteFence(it); rows.push(["Fence", it.tag || "", F.T.lb, `${dwRound(F.len, 1)} m × ${dwRound(F.H, 2)} m`, `${F.posts} ${F.wall ? "piers" : "posts"}${F.rz ? ", razor wire" : ""}`, ""]); });
      I.filter(it => it.k === "site_gate" || it.k === "site_fountain" || it.k === "site_planter").forEach(it => rows.push([DW_KINDS[it.k].lb.split(" (")[0], it.tag || "", _dwsLb(dwMdSize(it)), "1 No.", "", ""]));
      I.filter(it => it.k === "site_pool").forEach(it => { const P = dwSitePool(it); rows.push(["Pool", it.tag || "", P.T.lb, `${dwRound(P.area, 1)} m²`, `${dwRound(P.vol, 1)} m³, ${dwRound(P.dp, 2)} m deep`, ""]); });
      let nb = 0;
      I.filter(it => it.k === "pk_bays").forEach(it => { const B = dwPkBays(it); nb += B.total;
        rows.push(["Parking", it.tag || "", `${B.rows === 2 ? "2 rows" : "1 row"} × ${B.n}, ${dwRound(B.bw, 2)} × ${dwRound(B.bd, 2)} m`, `${B.total} bays`, `${B.acc * B.rows} accessible, ${B.ev * B.rows} EV`, ""]); });
      let cb = 0, kw = 0;
      I.filter(it => it.k === "pk_cp").forEach(it => { const C = dwPkCp(it); cb += C.bays; kw += C.kwp || 0;
        rows.push(["Carport", it.tag || "", `${DW_PK_CP[C.ty].lb}, ${DW_PK_ROOF[C.rf]}`, `${C.bays} bays, ${dwRound(C.roofArea, 1)} m²`, `clear ${dwRound(C.ch, 2)} m, ${C.cols.length} columns` + (C.rf === "solar" ? `, ${dwRound(C.kwp, 2)} kWp` : ""), C.ch < 2.2 ? "check" : ""]); });
      I.filter(it => it.k === "lt_pole").forEach(it => { rows.push(["Light pole", it.tag || "", _dwsLb(dwMdSize(it)), `${dwMepLoadW(it)} W`, "", ""]); });
      if(!rows.length) return;
      if(nb || cb) rows.push(["In all", "", "", `${nb} bays drawn, ${cb} under carports`, kw ? `${dwRound(kw, 2)} kWp on carports` : "", ""]);
      dwSiteChecks(d).forEach(c => rows.push(["Check", "", c.t, "", c.m, "check"]));
      sheet("Site & car park", "Open site, landscape and car park (typical sizes — the landscape designer, the local rules and the structural engineer decide)", ["Item", "Tag", "Kind", "Size / count", "Detail", "Check"], rows);
    }catch(e){ console.warn("site sheet", e); }
  };
}

// ════════════════════════════════════════════════════════════════════════════
//  3D — real models drawn in code. x = depth (the front at +x), y = width.
// ════════════════════════════════════════════════════════════════════════════
const _dwsGc = {};
// a cone or a tapered cylinder standing on z (rb at the bottom, rt at the top)
function _dwsCone(K, g, x, y, z, rb, rt, h, c, o, seg){
  if(!(h > 0) || !(rb >= 0) || !(rt >= 0) || (rb === 0 && rt === 0)) return null;
  const k = [rb, rt, h, seg || 12].map(v => Math.round(v * 1000) / 1000).join(",");
  const geo = _dwsGc[k] || (_dwsGc[k] = new THREE.CylinderGeometry(rt, rb, h, seg || 12));
  const m = new THREE.Mesh(geo, K.M(c, o)); m.castShadow = !(o && o.op != null); m.receiveShadow = true;
  if(m.rotation) m.rotation.x = Math.PI / 2;
  if(m.position) m.position.set(x, y, z + h / 2);
  g.add(m); return m;
}
// an ellipsoid with its middle at z: rx along x, ry along y, rz up
function _dwsEll(K, g, x, y, z, rx, ry, rz, c, o){
  const m = K.sph(g, x, y, z, 1, c, null, o); if(!m) return null;
  if(m.scale && m.scale.set) m.scale.set(rx, rz, ry);
  return m;
}
// a beam between two points in the x–z plane of g, at y; w across, h deep
function _dwsBeam(K, g, x0, z0, x1, z1, y, w, h, c){
  const L = Math.hypot(x1 - x0, z1 - z0); if(!(L > 0.01)) return null;
  const q = new THREE.Group(); q.position.set((x0 + x1) / 2, y, (z0 + z1) / 2);
  if(q.rotation) q.rotation.y = Math.atan2(-(z1 - z0), x1 - x0);
  K.box(q, 0, 0, -h / 2, L, w, h, c); g.add(q); return q;
}
// a slanted rod from (x,y,z) going a distance L: up at angle el (rad) from level, turned az (rad)
function _dwsRod(K, g, x, y, z, L, r, el, az, c){
  const q = new THREE.Group(); q.position.set(x, y, z); if(q.rotation) q.rotation.z = az;
  const s = new THREE.Group(); if(s.rotation) s.rotation.y = -el; q.add(s);
  K.cyl(s, L / 2, 0, 0, r, L, c, "x"); g.add(q); return q;
}

// How many trees the 3D view shows: past 150 they are drawn simpler.
const _dwsTreeCnt = new WeakMap();
function _dwsTrees(d){
  if(!d || !Array.isArray(d.items)) return 0;
  const c = _dwsTreeCnt.get(d); if(c && c.n === d.items.length && c.t > Date.now() - 2000) return c.v;
  let v = 0;
  d.items.forEach(it => { if(it.k === "site_tree") v += dwSiteTreeRow(it).n; else if(it.k === "site_area" && (it.p || {}).ty === "orch") v += Math.min(400, dwSiteArea(it).nTrees); });
  _dwsTreeCnt.set(d, {n:d.items.length, t:Date.now(), v}); return v;
}

// ── Trees ──
function _dw3sTree(K, tt, H, W, simple, seed){
  const g = new THREE.Group(), T = DW_SITE_TREE[tt] || DW_SITE_TREE.olive, r = W / 2, s = seed || 0;
  const rnd = i => { const v = Math.sin((s + 1) * 12.9898 + i * 78.233) * 43758.5453; return v - Math.floor(v); };
  const bark = tt === "euc" ? "#D9D2C3" : tt === "palm" || tt === "fan" ? "#7A5C3E" : "#6B4F3A", leaf = T.c;
  if(tt === "palm" || tt === "fan"){
    const th = H - (tt === "fan" ? 0.8 : 1.4), tr = T.t / 2 * (H / T.H > 0.3 ? 1 : 0.6);
    if(simple) _dwsCone(K, g, 0, 0, 0, tr, tr * 0.85, th, bark);
    else for(let i = 0, n = Math.max(4, Math.round(th / 0.45)); i < n; i++){        // the trunk's rings of old leaf bases
      const z = i * th / n, h = th / n;
      _dwsCone(K, g, 0, 0, z, tr * (1.02 - 0.12 * i / n), tr * (0.94 - 0.12 * i / n), h * 0.8, bark);
      _dwsCone(K, g, 0, 0, z + h * 0.8, tr * (0.94 - 0.12 * i / n), tr * (1.0 - 0.12 * (i + 1) / n), h * 0.2, "#5D452F");
    }
    if(tt === "fan" && !simple) _dwsCone(K, g, 0, 0, th - 1.6, tr * 1.6, tr * 2.8, 1.6, "#8C7350");                     // the skirt of dry leaves
    const nf = simple ? 7 : tt === "fan" ? 22 : 18, L1 = r * (tt === "fan" ? 0.55 : 0.6), L2 = r * (tt === "fan" ? 0.45 : 0.5);
    for(let i = 0; i < nf; i++){
      const az = i / nf * Math.PI * 2 + rnd(i) * 0.3, up = i % 3 === 0 ? -0.5 : i % 3 === 1 ? 0.05 : 0.35;   // three tiers: rising, level, drooping
      const f = new THREE.Group(); f.position.set(0, 0, th); if(f.rotation) f.rotation.z = az;
      const a1 = new THREE.Group(); if(a1.rotation) a1.rotation.y = up; f.add(a1);
      K.box(a1, L1 / 2, 0, -0.02, L1, tt === "fan" ? 0.7 : 0.45, 0.04, i % 2 ? leaf : dwHexMix(leaf, -0.12));
      const a2 = new THREE.Group(); a2.position.set(L1, 0, 0); if(a2.rotation) a2.rotation.y = 0.55; a1.add(a2);
      K.box(a2, L2 / 2, 0, -0.02, L2, tt === "fan" ? 0.9 : 0.32, 0.03, dwHexMix(leaf, 0.08));
      g.add(f);
    }
    if(tt === "palm" && !simple) for(let i = 0; i < 4; i++){ const az = i * Math.PI / 2 + 0.4; _dwsEll(K, g, Math.cos(az) * 0.35, Math.sin(az) * 0.35, th - 0.35, 0.18, 0.18, 0.3, "#C9822B"); }   // date clusters
    return g;
  }
  if(tt === "cyp"){
    _dwsCone(K, g, 0, 0, 0, T.t / 2, T.t / 3, H * 0.15, bark);
    if(simple) _dwsEll(K, g, 0, 0, H * 0.55, r, r, H * 0.45, leaf);
    else { _dwsEll(K, g, 0, 0, H * 0.5, r, r, H * 0.45, leaf); _dwsCone(K, g, 0, 0, H * 0.7, r * 0.75, 0.05, H * 0.3, dwHexMix(leaf, -0.1)); }
    return g;
  }
  if(tt === "pine"){
    _dwsCone(K, g, 0, 0, 0, T.t / 2, T.t / 4, H * 0.92, bark);
    const n = simple ? 2 : 4;
    for(let i = 0; i < n; i++){ const z0 = H * (0.3 + 0.17 * i), rr = r * (1 - 0.2 * i); _dwsCone(K, g, 0, 0, z0, rr, rr * 0.15, Math.min(H * 0.3, H - z0), i % 2 ? leaf : dwHexMix(leaf, 0.08), null, 10); }
    return g;
  }
  // broadleaf trees: a trunk that forks, and clumps of leaves
  const tb = T.t / 2, clear = tt === "cit" ? 0.6 : tt === "olive" ? 1.2 : tt === "euc" ? H * 0.35 : H * 0.3;
  _dwsCone(K, g, 0, 0, 0, tb * 1.15, tb * 0.8, clear, bark);
  if(!simple){
    const nb = tt === "cit" ? 3 : 4;
    for(let i = 0; i < nb; i++){ const az = i / nb * Math.PI * 2 + rnd(i); _dwsRod(K, g, 0, 0, clear * 0.95, (H - clear) * 0.55, tb * 0.45, 0.9 + rnd(i + 9) * 0.35, az, bark); }
  }
  const cz = clear + (H - clear) * 0.55, crz = (H - clear) * 0.5;
  if(simple){ _dwsEll(K, g, 0, 0, cz, r, r, crz, leaf); return g; }
  const nc = tt === "shade" ? 7 : tt === "euc" ? 6 : 5;
  _dwsEll(K, g, 0, 0, cz + crz * 0.1, r * 0.7, r * 0.7, crz * 0.8, leaf);
  for(let i = 0; i < nc; i++){
    const az = i / nc * Math.PI * 2 + rnd(i + 3), rr = r * (0.42 + 0.12 * rnd(i + 5)), d0 = r - rr;
    _dwsEll(K, g, Math.cos(az) * d0, Math.sin(az) * d0, cz + crz * (rnd(i + 7) - 0.4) * 0.6, rr, rr, crz * (tt === "euc" ? 0.75 : 0.6), i % 2 ? leaf : dwHexMix(leaf, i % 3 ? 0.1 : -0.1));
  }
  if(tt === "cit") for(let i = 0; i < 12; i++){ const az = i * 2.4, rr = r * 0.92, zz = cz + crz * (rnd(i + 20) - 0.5) * 1.1;
    K.sph(g, Math.cos(az) * rr * Math.sqrt(1 - Math.pow((zz - cz) / crz, 2) * 0.6), Math.sin(az) * rr * Math.sqrt(1 - Math.pow((zz - cz) / crz, 2) * 0.6), zz, 0.05, i % 3 ? "#F59E0B" : "#FBC02D"); }
  if(tt === "olive") for(let i = 0; i < 3; i++){ const az = i * 2.1; _dwsEll(K, g, Math.cos(az) * r * 0.55, Math.sin(az) * r * 0.55, cz + crz * 0.55, r * 0.3, r * 0.3, crz * 0.35, "#94A684"); }
  return g;
}
function _dw3sShrub(K, W, H, c){
  const g = new THREE.Group(), r = W / 2;
  _dwsEll(K, g, 0, 0, H * 0.45, r * 0.75, r * 0.75, H * 0.45, c);
  _dwsEll(K, g, r * 0.35, r * 0.2, H * 0.4, r * 0.55, r * 0.55, H * 0.38, dwHexMix(c, 0.08));
  _dwsEll(K, g, -r * 0.3, -r * 0.25, H * 0.38, r * 0.55, r * 0.5, H * 0.36, dwHexMix(c, -0.08));
  return g;
}
// v347: what lies on what. The plan draws an area over the ones before it, but in 3D each stood on the
// bare ground with its own thickness, so the asphalt hid the lines of the parking bays on it, a lawn or
// a planting bed in it, and the covers of the manholes. The height of the ground under an item:
let _dwsGrM = {sig:"", L:[]};
function _dwsGrIn(G, x, y){ const a = G.a * Math.PI / 180, dx = x - G.x, dy = y - G.y; return Math.abs(dx * Math.cos(a) + dy * Math.sin(a)) <= G.hd && Math.abs(-dx * Math.sin(a) + dy * Math.cos(a)) <= G.hw; }
function _dwsGrOver(L, F){
  const a = F.a * Math.PI / 180, ca = Math.cos(a), sa = Math.sin(a); let z = 0;
  L.forEach(G => { if(G.top > z && [-0.9, 0, 0.9].some(i => [-0.9, 0, 0.9].some(j => _dwsGrIn(G, F.x + ca * i * F.hd - sa * j * F.hw, F.y + sa * i * F.hd + ca * j * F.hw)))) z = G.top; });
  return z;
}
function dwSiteGroundZ(it, d){
  if(!it || !d || !Array.isArray(d.items)) return 0;
  const A = d.items.filter(x => x.k === "site_area" && (x.p || {}).ty !== "bnd" && (x.p || {}).sz !== "sym"); if(!A.length) return 0;
  const sig = dwUpm(d) + "|" + A.map(x => { const p = x.p || {}; return [x.id, x.x, x.y, x.a, p.ty, p.len, p.wd].join(); }).join("|");
  if(_dwsGrM.sig !== sig){
    const L = [];
    A.forEach(x => { const F = dwMdFoot(x, d); if(F) L.push({id:x.id, x:F.x, y:F.y, a:F.a, hd:F.hd, hw:F.hw, z:_dwsGrOver(L, F), top:0}); const G = L[L.length - 1]; if(F) G.top = G.z + 0.007 + dwSiteArea(x).T.h; });
    _dwsGrM = {sig, L};
  }
  const own = _dwsGrM.L.find(G => G.id === it.id); if(own) return own.z;
  return _dwsGrOver(_dwsGrM.L, dwMdFoot(it, d) || {x:Number(it.x) || 0, y:Number(it.y) || 0, a:0, hd:0, hw:0});
}
// The highest ground along a buried duct or cable: it is shown lying on it.
function dwSiteGroundTop(d, p){
  let z = 0; if(!d || !(d.items || []).some(x => x.k === "site_area")) return 0;
  for(let i = 2; i < (p || []).length; i += 2) for(let k = 0; k <= 8; k++) z = Math.max(z, dwSiteGroundZ({x:p[i - 2] + (p[i] - p[i - 2]) * k / 8, y:p[i - 1] + (p[i + 1] - p[i - 1]) * k / 8}, d));
  return z;
}
// ── Ground areas ──
function _dw3sArea(K, it, d){
  const A = dwSiteArea(it), T = A.T, g = new THREE.Group(), L = A.len, W = A.wd;
  const z0 = 0.002 + ((d && d.items ? d.items.indexOf(it) : 0) % 9) * 0.0006;    // areas that overlap do not flicker
  if(A.ty === "bnd"){
    const n = Math.max(4, Math.min(240, Math.round(A.per / 1.2)));
    const edge = (x0, y0, x1, y1) => { const l = Math.hypot(x1 - x0, y1 - y0), m = Math.max(1, Math.round(n * l / A.per));
      for(let i = 0; i < m; i += 2){ const f0 = i / m, f1 = Math.min(1, (i + 1) / m), b = K.box(g, x0 + (x1 - x0) * (f0 + f1) / 2, y0 + (y1 - y0) * (f0 + f1) / 2, z0, Math.abs(x1 - x0) * (f1 - f0) || 0.08, Math.abs(y1 - y0) * (f1 - f0) || 0.08, 0.01, "#C62828"); } };
    edge(-L / 2, -W / 2, L / 2, -W / 2); edge(L / 2, -W / 2, L / 2, W / 2); edge(L / 2, W / 2, -L / 2, W / 2); edge(-L / 2, W / 2, -L / 2, -W / 2);
    [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, b]) => K.box(g, a * L / 2, b * W / 2, 0, 0.15, 0.15, 0.4, "#ECEFF1"));     // corner markers
    return g;
  }
  const surf = typeof dwRlSurf === "function" ? (ty, c) => dwRlSurf(K, ty, c) : (ty, c) => c;      // v348: the surfaces show their own texture
  K.box(g, 0, 0, z0, L, W, T.h, surf(A.ty, T.c3));
  const top = z0 + T.h;
  if(A.ty === "grass"){
    const n = Math.min(40, Math.floor(L / 1.5));                                                  // mowing stripes
    for(let i = 0; i < n; i += 2) K.box(g, -L / 2 + (i + 0.5) * L / n, 0, top, L / n, W, 0.006, surf("grass", "#79A94F"));
  }
  if(T.rows){
    const step = Math.max(1, Math.ceil(A.nRows / 150));
    for(let i = 0; i < A.nRows; i += step){
      const y = -W / 2 + (i + 0.5) * A.rs; if(y > W / 2) break;
      K.box(g, 0, y, top, L * 0.98, Math.min(0.35, A.rs * 0.5), 0.12, surf("farm", "#6D4C33"));                 // the ridge
      K.box(g, 0, y, top + 0.12, L * 0.96, Math.min(0.3, A.rs * 0.42), 0.28, surf("grass", i % 4 === 1 ? "#689F38" : "#7CB342"));   // the crop on it
    }
  }
  if(T.trees){
    // past 250 trees in one area every few is shown (the count stays whole in the BOQ); past 60 in the drawing they are drawn simpler
    const many = A.nTrees > 250, simple = many || _dwsTrees(d) > 60, TT = DW_SITE_TREE[A.tt];
    const f = many ? Math.sqrt(A.nTrees / 250) : 1, sx = Math.ceil(f - 1e-9), sy = Math.ceil(f - 1e-9);
    for(let i = 0; i < A.nx; i += sx) for(let j = 0; j < A.ny; j += sy){
      const t = _dw3sTree(K, A.tt, TT.H, Math.min(TT.W, A.ts * 0.9), simple, i * 31 + j);
      t.position.set(-L / 2 + (i + 0.5) * L / A.nx, -W / 2 + (j + 0.5) * W / A.ny, top); g.add(t);
    }
  }
  if(T.joints && !T.trees){
    const s = Math.max(T.joints, L / 40, W / 40), c = dwHexMix(T.c3, -0.25);
    if(T.joints >= 1 || s >= 0.5){
      for(let x = -L / 2 + s; x < L / 2 - 1e-6; x += s) K.box(g, x, 0, top, 0.012, W, 0.002, c);
      for(let y = -W / 2 + s; y < W / 2 - 1e-6; y += s) K.box(g, 0, y, top, L, 0.012, 0.002, c);
    }
  }
  if(A.kerb){
    const k = 0.15, h = 0.15 + T.h;
    K.box(g, 0, -W / 2 - k / 2, 0, L + 2 * k, k, h, surf("kerb", "#BFBDB6")); K.box(g, 0, W / 2 + k / 2, 0, L + 2 * k, k, h, surf("kerb", "#BFBDB6"));
    K.box(g, -L / 2 - k / 2, 0, 0, k, W, h, surf("kerb", "#BFBDB6")); K.box(g, L / 2 + k / 2, 0, 0, k, W, h, surf("kerb", "#BFBDB6"));
  }
  if(A.heads && A.heads <= 200){                                                                 // sprinkler heads, just above the grass
    const nx = Math.max(1, Math.round(L / 4.5)), ny = Math.max(1, Math.round(W / 4.5));
    for(let i = 0; i < nx; i++) for(let j = 0; j < ny; j++) K.cyl(g, -L / 2 + (i + 0.5) * L / nx, -W / 2 + (j + 0.5) * W / ny, top, 0.04, 0.03, "#37474F");
  }
  return g;
}
function _dw3sHedge(K, it){
  const H = dwSiteHedge(it), g = new THREE.Group(), n = Math.max(2, Math.min(60, Math.round(H.len / 0.8)));
  K.box(g, 0, 0, 0, H.len, H.W * 0.85, H.H * 0.85, "#4E7A33");
  for(let i = 0; i < n; i++) _dwsEll(K, g, -H.len / 2 + (i + 0.5) * H.len / n, 0, H.H * 0.82, H.len / n * 0.7, H.W * 0.5, H.H * 0.2, i % 2 ? "#5C8A3C" : "#527F35");
  return g;
}
function _dw3sPlanter(K, S){
  const g = new THREE.Group(), D = S.D / 1000, W = S.W / 1000, H = S.H / 1000, o = S.o;
  if(o.rd){ _dwsCone(K, g, 0, 0, 0, W / 2 * 0.85, W / 2, H, "#B0A89A", null, 24); _dwsCone(K, g, 0, 0, H - 0.04, W / 2 * 0.9, W / 2 * 0.9, 0.035, "#5D4037", null, 24); }
  else { K.box(g, 0, 0, 0, D, W, H, "#B9B2A6"); K.box(g, 0, 0, H - 0.04, D - 0.08, W - 0.08, 0.035, "#5D4037"); K.box(g, 0, 0, H, D + 0.04, W + 0.04, 0.03, "#CFC8BC"); }
  const s = _dw3sShrub(K, Math.min(D, W) * 0.8, Math.min(1.0, Math.min(D, W) * 0.9), "#4F7F3A"); s.position.set(0, 0, H - 0.02); g.add(s);
  return g;
}
function _dw3sFountain(K, S){
  const g = new THREE.Group(), D = S.D / 1000, W = S.W / 1000, H = S.H / 1000, ft = S.o.ft, stone = "#D8D2C4", water = "#5FA8D3";
  const tg = (k, f) => { const n0 = g.children.length; f(); g.children.slice(n0).forEach(m => { if(m && m.traverse) m.traverse(o => { o.userData.mv = k; }); }); };      // v366: the water follows its pump
  const jet = (x, y, z, h, r) => tg(z > 1 || (!x && !y) ? "jet2" : "jet1", () => _dwsCone(K, g, x, y, z, r || 0.03, 0.01, h, "#E3F2FD", {op:0.55}));
  if(ft === "wall"){
    K.box(g, -D / 2 + 0.1, 0, 0, 0.2, W, H, stone);                                                 // the wall
    K.box(g, 0.05, 0, 0, D - 0.1, W, 0.5, stone);                                                    // the trough
    K.box(g, 0.08, 0, 0.42, D - 0.3, W - 0.2, 0.06, water, {op:0.8});
    K.box(g, -D / 2 + 0.25, 0, H * 0.6, 0.15, 0.2, 0.1, "#9E9E9E");                                  // the spout
    tg("jetc", () => _dwsBeam(K, g, -D / 2 + 0.33, H * 0.6 + 0.02, 0.1, 0.48, 0, 0.06, 0.02, "#E3F2FD"));
    return g;
  }
  if(ft === "sq"){
    K.box(g, 0, -W / 2 + 0.125, 0, D, 0.25, 0.5, stone); K.box(g, 0, W / 2 - 0.125, 0, D, 0.25, 0.5, stone); K.box(g, -D / 2 + 0.125, 0, 0, 0.25, W - 0.5, 0.5, stone); K.box(g, D / 2 - 0.125, 0, 0, 0.25, W - 0.5, 0.5, stone);
    K.box(g, 0, 0, 0.005, D - 0.5, W - 0.5, 0.01, "#2E4A57");
    K.box(g, 0, 0, 0.02, D - 0.5, W - 0.5, 0.38, water, {op:0.7});
    for(let i = 0; i < 12; i++){ const a = i / 12 * Math.PI * 2; jet(Math.cos(a) * D * 0.3, Math.sin(a) * W * 0.3, 0.4, H * 0.7); }
    jet(0, 0, 0.4, H, 0.05);
    return g;
  }
  const R = Math.min(D, W) / 2, n = 28;
  for(let i = 0; i < n; i++){                                                                       // the round basin wall
    const a = i / n * Math.PI * 2, b = K.box(g, Math.cos(a) * (R - 0.14), Math.sin(a) * (R - 0.14), 0, 0.28, 2 * Math.PI * R / n + 0.04, 0.5, stone);
    if(b && b.rotation) b.rotation.z = a;
  }
  _dwsCone(K, g, 0, 0, 0.005, R - 0.26, R - 0.26, 0.01, "#2E4A57", null, 28);
  _dwsCone(K, g, 0, 0, 0.02, R - 0.27, R - 0.27, 0.38, water, {op:0.7}, 28);
  if(ft === "tier"){
    const bowl = (z, r) => { _dwsCone(K, g, 0, 0, z, r * 0.55, r, 0.18, stone, null, 24); _dwsCone(K, g, 0, 0, z + 0.148, r * 0.92, r * 0.92, 0.04, water, {op:0.75}, 24);
      tg("jetc", () => _dwsCone(K, g, 0, 0, z - 0.25, r + 0.02, r + 0.02, 0.25, "#E3F2FD", {op:0.3}, 24)); };                // the water falling off its rim
    _dwsCone(K, g, 0, 0, 0, 0.35, 0.18, 1.0, stone, null, 16); bowl(1.0, R * 0.55);
    _dwsCone(K, g, 0, 0, 1.18, 0.14, 0.1, 0.55, stone, null, 16); bowl(1.7, R * 0.3);
    _dwsCone(K, g, 0, 0, 1.88, 0.08, 0.06, 0.3, stone, null, 12); K.sph(g, 0, 0, 2.25, 0.1, stone);
    jet(0, 0, 2.3, Math.max(0.1, H - 2.3), 0.02);
  } else {
    for(let i = 0; i < 12; i++){ const a = i / 12 * Math.PI * 2; jet(Math.cos(a) * R * 0.6, Math.sin(a) * R * 0.6, 0.4, H * 0.55); }
    jet(0, 0, 0.4, H, 0.06);
    for(let i = 0; i < 8; i++){ const a = i / 8 * Math.PI * 2 + 0.2; K.cyl(g, Math.cos(a) * R * 0.75, Math.sin(a) * R * 0.75, 0.03, 0.05, 0.04, "#FFF9C4", null, {glow:1}); }
  }
  return g;
}
function _dw3sPool(K, it){
  const P = dwSitePool(it), g = new THREE.Group(), L = P.len, W = P.wd, c = P.cope, cope = P.pt === "pond" ? "#9E9282" : "#E8E2D6";
  K.box(g, 0, -W / 2 - c / 2, 0, L + 2 * c, c, 0.1, cope); K.box(g, 0, W / 2 + c / 2, 0, L + 2 * c, c, 0.1, cope);
  K.box(g, -L / 2 - c / 2, 0, 0, c, W, 0.1, cope); K.box(g, L / 2 + c / 2, 0, 0, c, W, 0.1, cope);
  K.box(g, 0, 0, 0.003, L, W, 0.004, P.pt === "pool" ? "#1E6F9F" : "#24453C");                     // the floor seen through the water
  if(P.pt === "pool") for(let i = 1; i < Math.min(8, Math.floor(W / 2.1)); i++) K.box(g, 0, -W / 2 + i * W / Math.min(8, Math.floor(W / 2.1)), 0.008, L - 1, 0.15, 0.002, "#0E4C70");   // lane lines
  K.box(g, 0, 0, 0.01, L, W, 0.06, P.T.c, {op:0.65});
  if(P.pt === "pool"){
    const x = L / 2 - 0.5, y = -W / 2 + 0.75;
    [-0.25, 0.25].forEach(s => { _dwsBeam(K, g, x + 0.3, 0.9, x + 0.3, 0.1, y + s, 0.04, 0.04, "#CFD8DC"); _dwsBeam(K, g, x + 0.3, 0.9, x + 0.05, 0.9, y + s, 0.04, 0.04, "#CFD8DC"); });
    for(let i = 0; i < 2; i++) K.box(g, x - 0.05, y, 0.02 + i * 0.03, 0.1, 0.5, 0.02, "#CFD8DC");
  } else for(let i = 0; i < 10; i++){ const a = i / 10 * Math.PI * 2, rx = L / 2 + c * 0.3, ry = W / 2 + c * 0.3; _dwsEll(K, g, Math.cos(a) * rx, Math.sin(a) * ry, 0.12, 0.25, 0.2, 0.12, i % 2 ? "#8D8478" : "#A1978A"); }
  return g;
}
function _dw3sFence(K, it){
  const Fn = dwSiteFence(it), T = Fn.T, g = new THREE.Group(), L = Fn.len, H = Fn.H, x0 = -L / 2;
  const postAt = i => Math.min(L / 2, x0 + i * Fn.sp);
  if(Fn.wall){
    const hw = T.rail ? T.rail : H;
    K.box(g, 0, 0, 0, L, T.t, hw - 0.06, "#C8C0B2");
    K.box(g, 0, 0, hw - 0.06, L + 0.1, T.t + 0.1, 0.06, "#A9A398");                                    // coping
    const nc = Math.min(Math.round(hw / 0.2), 14); for(let i = 1; i < nc; i++) K.box(g, 0, T.t / 2 + 0.001, i * 0.2, L, 0.002, 0.008, "#B2AA9C");   // block courses
    for(let i = 0; i < Fn.posts; i++) K.box(g, postAt(i), 0, 0, 0.4, 0.4, hw + 0.1, "#BDB5A7");
    if(T.rail){
      const top = H; K.box(g, 0, 0, top - 0.05, L, 0.05, 0.05, "#37474F"); K.box(g, 0, 0, hw + 0.08, L, 0.05, 0.04, "#37474F");
      const nb = Math.min(400, Math.round(L / 0.15)); for(let i = 0; i < nb; i++) K.box(g, x0 + (i + 0.5) * L / nb, 0, hw + 0.08, 0.02, 0.02, top - hw - 0.1, "#37474F");
    }
  } else {
    const pc = T.mesh;
    for(let i = 0; i < Fn.posts; i++){
      const x = postAt(i);
      if(Fn.ft === "chain") K.cyl(g, x, 0, 0, 0.03, H + 0.05, "#8A958C"); else K.box(g, x, 0, 0, 0.08, Fn.ft === "pal" ? 0.055 : 0.08, H, "#53605A");
      K.box(g, x, 0, -0.02, 0.3, 0.3, 0.04, "#BDBDB6");                                                 // its concrete
    }
    if(Fn.ft === "pal"){
      const nb = Math.round(L / 0.2), step = nb > 500 ? Math.ceil(nb / 500) : 1;
      for(const zz of [0.3, H - 0.35]) K.box(g, 0, 0.04, zz, L, 0.05, 0.05, "#4E5A62");
      for(let i = 0; i < nb; i += step){ const x = x0 + (i + 0.5) * L / nb; K.box(g, x, 0.075, 0.03, 0.065, 0.015, H - 0.03, pc); _dwsBeam(K, g, x - 0.03, H, x, H + 0.08, 0.075, 0.015, 0.02, pc); }
    } else {
      K.box(g, 0, 0, 0.05, L, 0.008, H - 0.1, pc, {op:Fn.ft === "weld" ? 0.6 : 0.4});                  // the mesh
      if(Fn.ft === "chain"){ K.cyl(g, 0, 0, H - 0.02, 0.02, L, "#8A958C", "x"); K.cyl(g, 0, 0, 0.08, 0.004, L, "#8A958C", "x"); }
    }
  }
  if(Fn.rz){
    const top = H;
    for(let i = 0; i < Fn.posts; i++){ const x = postAt(i); _dwsBeam(K, g, x, top, x, top + 0.45, -0.1, 0.03, 0.03, "#616161"); _dwsBeam(K, g, x, top, x, top + 0.45, 0.1, 0.03, 0.03, "#616161"); }
    K.cyl(g, 0, 0, top + 0.3, 0.22, L, "#9E9E9E", "x", {op:0.35});                                    // the coil
    const nr = Math.min(300, Math.round(L / 0.25)); for(let i = 0; i < nr; i++){ const b = K.cyl(g, x0 + (i + 0.5) * L / nr, 0, top + 0.3, 0.22, 0.012, "#757575", "x"); if(b && b.rotation) b.rotation.z = 0; }
  }
  return g;
}
function _dw3sGate(K, S){
  const g = new THREE.Group(), W = S.W / 1000, H = S.H / 1000, gt = S.o.gt, fr = "#37474F";
  const pier = y => { K.box(g, 0, y, 0, 0.4, 0.4, H + 0.2, "#BDB5A7"); K.box(g, 0, y, H + 0.2, 0.5, 0.5, 0.06, "#A9A398"); };
  pier(-W / 2 - 0.2); pier(W / 2 + 0.2);
  const leaf = (y0, y1, z0, mv) => {      // v366: a leaf moves while one walks: mv says how
    const n0 = g.children.length, w = y1 - y0, yc = (y0 + y1) / 2, h = H - 0.1;
    K.box(g, 0, yc, z0, 0.06, w, 0.06, fr); K.box(g, 0, yc, z0 + h - 0.06, 0.06, w, 0.06, fr); K.box(g, 0, yc, z0 + h / 2, 0.05, w, 0.05, fr);
    K.box(g, 0, y0 + 0.03, z0, 0.06, 0.06, h, fr); K.box(g, 0, y1 - 0.03, z0, 0.06, 0.06, h, fr);
    const nb = Math.min(80, Math.round(w / 0.12)); for(let i = 1; i < nb; i++) K.box(g, 0, y0 + i * w / nb, z0 + 0.06, 0.025, 0.025, h - 0.12, fr);
    g.children.slice(n0).forEach(m => { if(m && m.userData) m.userData.mv = mv; });
  };
  if(gt === "slide"){
    leaf(-W / 2, W / 2, 0.08, "gsl");
    K.box(g, 0, W / 2, 0, 0.08, W * 2, 0.03, "#90A4AE");                                               // the track: the opening and the run beside it
    K.box(g, -0.35, W / 2 + 0.75, 0, 0.3, 0.35, 0.45, "#455A64");                                     // the motor
    K.box(g, 0.25, -W / 2 - 0.5, 0, 0.12, 0.12, 0.6, "#263238"); K.box(g, 0.25, W / 2 + 0.5, 0, 0.12, 0.12, 0.6, "#263238");   // photocell posts
    K.box(g, 0.25, -W / 2 - 0.5, 0.6, 0.13, 0.13, 0.04, "#E53935", {glow:1});
  } else if(gt === "swing"){
    leaf(-W / 2, -0.01, 0.06, "gsw-1"); leaf(0.01, W / 2, 0.06, "gsw1");
    [-1, 1].forEach(s => K.box(g, -0.25, s * (W / 2 - 0.4), 0.9, 0.5, 0.1, 0.1, "#455A64"));            // the operators
  } else { leaf(-W / 2, W / 2, 0.05, "gsw-1"); const m = K.box(g, 0.06, W / 2 - 0.12, H * 0.45, 0.05, 0.12, 0.04, "#B0BEC5"); if(m && m.userData) m.userData.mv = "gsw-1"; }
  return g;
}
// ── Car park ──
const DW_PK_CAR = ["#ECEFF1", "#B0BEC5", "#263238", "#C62828", "#1E88E5", "#F5F5F5", "#5D4037", "#9E9E9E"];
function _dw3sCar(K, c, kind){
  const g = new THREE.Group(), L = kind === "suv" ? 4.7 : 4.5, W = 1.8, glass = "#2B3A46";
  K.box(g, 0, 0, 0.28, L, W, 0.6, c);                                                                 // the body
  K.box(g, -0.25, 0, 0.88, L * 0.52, W * 0.9, kind === "suv" ? 0.62 : 0.5, c);                       // the cabin
  K.box(g, -0.25 + L * 0.26 + 0.01, 0, 0.92, 0.04, W * 0.84, kind === "suv" ? 0.5 : 0.4, glass);     // windscreen
  K.box(g, -0.25 - L * 0.26 - 0.01, 0, 0.92, 0.04, W * 0.84, kind === "suv" ? 0.48 : 0.38, glass);
  [-1, 1].forEach(s => { K.box(g, -0.25, s * (W * 0.45 + 0.01), 0.92, L * 0.46, 0.02, kind === "suv" ? 0.48 : 0.36, glass);
    [L * 0.32, -L * 0.32].forEach(x => K.cyl(g, x, s * (W / 2 - 0.12), 0.33, 0.33, 0.24, "#1B1B1B", "y"));
    K.box(g, L / 2, s * (W / 2 - 0.25), 0.62, 0.03, 0.32, 0.12, "#FFFDE7", {glow:1});                  // headlights
    K.box(g, -L / 2, s * (W / 2 - 0.25), 0.62, 0.03, 0.3, 0.12, "#B71C1C"); });
  return g;
}
// The bays of a row in 3D: lines, wheel stops, symbols and cars.
function _dw3sBayRow(K, g, x0, bd, front, lines, n, bw, acc, ev, ws, cars, occ, seed, zTop){
  const L = _dwsBayList(n, bw, acc, ev), Wt = L.W, z = zTop + 0.001;
  const yOf = v => -Wt / 2 + v;
  L.L.forEach(b => {
    if(lines) K.box(g, x0 + bd / 2, yOf(b.y0), z, bd, 0.1, 0.003, "#F5F5F0");
    if(lines && b.t === "acc"){ const y1 = yOf(b.y1) - 1.2; K.box(g, x0 + bd / 2, y1, z, bd, 0.1, 0.003, "#F5F5F0");
      for(let q = 0; q < 5; q++){ const m = K.box(g, x0 + (q + 0.5) * bd / 5, y1 + 0.6, z, 0.1, 1.3, 0.003, "#F5F5F0"); if(m && m.rotation) m.rotation.z = 0.7; }
      K.box(g, x0 + bd / 2, (yOf(b.y0) + y1) / 2, z, 1.4, 1.4, 0.003, "#1565C0"); K.box(g, x0 + bd / 2, (yOf(b.y0) + y1) / 2, z + 0.001, 0.8, 0.1, 0.003, "#F5F5F0"); }
    if(lines && b.t === "ev") K.box(g, x0 + bd / 2, (yOf(b.y0) + yOf(b.y1)) / 2, z, bd - 0.2, b.y1 - b.y0 - 0.2, 0.002, "#43A047");
    if(ws){ const wx = front > 0 ? x0 + 0.8 : x0 + bd - 0.8; K.box(g, wx, (yOf(b.y0) + yOf(b.y1)) / 2, zTop, 0.2, 1.8, 0.1, "#B8B5AE"); K.box(g, wx, (yOf(b.y0) + yOf(b.y1)) / 2 + 0.6, zTop + 0.1, 0.21, 0.3, 0.002, "#FBC02D"); }
    if(cars){
      const v = Math.sin((seed + b.i + 1) * 12.9898) * 43758.5453, r = v - Math.floor(v);
      if(r * 100 < occ){
        const c = _dw3sCar(K, DW_PK_CAR[Math.floor(r * 997) % DW_PK_CAR.length], r > 0.7 ? "suv" : "car");
        c.position.set(x0 + bd / 2 + (front > 0 ? 0.2 : -0.2), (yOf(b.y0) + yOf(b.y1)) / 2, zTop); if(c.rotation) c.rotation.z = front > 0 ? 0 : Math.PI; g.add(c); if(c.traverse) c.traverse(m => { if(m.userData) m.userData.mv = `pk${seed}_${b.i}`; });      // v366: it can drive off
      }
    }
  });
  if(lines) K.box(g, x0 + bd / 2, yOf(L.W), z, bd, 0.1, 0.003, "#F5F5F0");
}
function _dw3sBays(K, it){
  const B = dwPkBays(it), g = new THREE.Group(), sc = {asph:"#45484C", pave:"#B49C7E", grav:"#B3ABA0"}[B.surf];
  const zt = sc ? 0.056 : 0.065;      // v347: above its surface (0.053): the green of an EV bay lay in it and flickered
  if(sc) K.box(g, 0, 0, 0.003, B.D, B.W, 0.05, typeof dwRlSurf === "function" ? dwRlSurf(K, B.surf, sc) : sc);
  for(let r = 0; r < B.rows; r++){
    const x0 = B.rows === 2 ? (r === 0 ? 0 : -B.bd) : -B.bd / 2, front = B.rows === 2 ? (r === 0 ? 1 : -1) : 1;
    _dw3sBayRow(K, g, x0, B.bd, front, true, B.n, B.bw, B.acc, B.ev, B.ws, B.cars, B.occ, r * 101 + B.n, zt);
  }
  if(B.rows === 2) K.box(g, 0, 0, zt + 0.001, 0.1, B.W, 0.003, "#F5F5F0");
  return g;
}
function _dw3sCarport(K, it, gz){
  const C = dwPkCp(it), g = new THREE.Group(), steel = "#8C969E", dark = "#5B656D", xf = C.rd / 2, W = C.W;
  // footings (pedestals) and columns
  C.cols.forEach((c, k) => {
    const top = C.colH[k];
    K.box(g, c.x, c.y, 0, 0.5, 0.5, 0.3, "#BDBDB6");
    K.box(g, c.x, c.y, 0.3, C.sec + 0.15, C.sec + 0.15, 0.025, dark);                                   // base plate
    K.box(g, c.x, c.y, 0.325, C.sec, C.sec, Math.max(0.1, top - 0.325), steel);
    K.box(g, c.x, c.y, 0.33, C.sec + 0.01, C.sec + 0.01, 0.25, "#FBC02D");                              // the guard band low on the column
    // knee braces under a cantilever
    if(C.ty !== "four"){
      const zb = top - 0.9;
      if(C.ty === "double"){ [-1, 1].forEach(s => _dwsBeam(K, g, c.x, zb, c.x + s * 1.3, C.zU(c.x + s * 1.3) + 0.02, c.y, 0.1, 0.12, steel)); }
      else _dwsBeam(K, g, c.x, zb, c.x + 1.6, C.zU(c.x + 1.6) + 0.02, c.y, 0.1, 0.12, steel);
    }
  });
  // the roof, tilted: its origin at the rafters' underside on the low (front) edge
  // the Roof button in 3D hides it, as it hides the buildings' roofs
  const R = new THREE.Group(); R.position.set(xf, 0, C.ch); if(R.rotation) R.rotation.y = C.t;
  if(!(typeof _dw3 !== "undefined" && _dw3 && _dw3.opt && _dw3.opt.roof === false && !_dw3.opt.cpRoof)) g.add(R);      // v348: in the whole building and on the PDF sheets a carport keeps its roof
  const rs = C.rs;
  C.ys.forEach(y => K.box(R, -rs / 2, y, 0, rs, 0.16, C.dr, steel));                                     // rafters
  if(C.ty === "four") C.cxs.forEach(cx => { const s = (xf - cx) / Math.cos(C.t); K.box(R, -s, 0, 0, 0.2, W, 0.25, dark); });   // the beams along the posts
  for(let i = 0; i < C.nPur; i++){ const s = -0.1 - i * (rs - 0.2) / Math.max(1, C.nPur - 1); K.box(R, s, 0, C.dr, 0.08, W, C.dp, dark); }   // purlins
  const zc = C.dr + C.dp;
  if(C.rf === "sheet"){
    K.box(R, -rs / 2, 0, zc, rs, W, C.dt, "#C9CFD4");
    const nr = Math.min(160, Math.round(W / 0.25)); for(let i = 0; i <= nr; i++) K.box(R, -rs / 2, -W / 2 + i * W / nr, zc + C.dt, rs, 0.03, 0.02, "#B5BCC2");   // ribs
  } else if(C.rf === "memb"){
    const mc = DW_PK_MEMB[C.mc][1];
    for(let j = 0; j + 1 < C.ys.length; j++){
      const y0 = C.ys[j], y1 = C.ys[j + 1], w = y1 - y0 - 0.05;
      // the fabric dips between two frames: two panels meeting low in the middle
      [-1, 1].forEach(s => { const q = new THREE.Group(); q.position.set(-rs / 2, (y0 + y1) / 2 + s * w / 4, C.dr + 0.02); if(q.rotation) q.rotation.x = s * 0.12; K.box(q, 0, 0, 0, rs, w / 2, 0.004, mc, {op:0.9}); R.add(q); });
    }
    [0, -rs].forEach(s => K.cyl(R, s, 0, C.dr + 0.02, 0.012, W, "#78909C", "y"));                        // edge cables
  } else {
    // solar modules on rails, portrait up the slope
    K.box(R, -rs / 2, 0, zc, rs - 0.05, W - 0.1, 0.01, dark);
    const x0 = -0.05 - (C.pvOff || 0), y0 = -C.pvC * (C.Wm + C.g) / 2;
    for(let r = 0; r < C.pvR; r++) for(let c = 0; c < C.pvC; c++){
      const sx = x0 - r * (C.Lm + C.g) - C.Lm / 2, sy = y0 + c * (C.Wm + C.g) + C.Wm / 2;
      K.box(R, sx, sy, zc + 0.01, C.Lm, C.Wm, 0.035, "#B0B6BC");
      K.box(R, sx, sy, zc + 0.03, C.Lm - 0.03, C.Wm - 0.03, 0.027, "#1D3557");      // v347: 12 mm above its frame: at 2 mm a carport seen from afar was patched with white
    }
  }
  if(C.rf !== "memb"){
    K.box(R, 0.06, 0, zc - 0.12, 0.15, W, 0.12, "#9AA2A9");                                                // the gutter on the low edge
    // downpipes: down the front columns of a four-post carport; on a cantilever, from the gutter back
    // under the two end rafters and down the end columns, so nothing stands free in front of the bays (v329)
    if(C.ty === "four"){ const cx = C.cxs[C.cxs.length - 1]; C.ys.forEach(y => K.cyl(g, cx + C.sec / 2 + 0.06, y, 0.3, 0.05, Math.max(0.2, C.zU(cx) - 0.3), "#9AA2A9")); }
    else { const cx = C.cxs[0], zp = Math.max(1.9, C.ch - 0.18), L = xf - cx;
      [C.ys[0], C.ys[C.ys.length - 1]].forEach((y, i) => { const yo = y + (i ? 1 : -1) * (C.sec / 2 + 0.06);
        K.cyl(g, cx + L / 2, yo, zp, 0.05, L, "#9AA2A9", "x");                                            // under the end rafter
        K.cyl(g, cx, yo, 0.3, 0.05, zp - 0.3, "#9AA2A9"); }); }                                              // down the end column
  }
  // bay lines and cars under it
  if(C.marks || C.cars){
    const bd = Math.min(5, C.rd / C.rows);
    for(let r = 0; r < C.rows; r++){
      const x0 = C.rows === 2 ? (r === 0 ? 0 : -bd) : xf - bd, front = C.rows === 2 ? (r === 0 ? 1 : -1) : 1;
      _dw3sBayRow(K, g, x0, bd, front, C.marks, C.n, C.bw, 0, 0, false, C.cars, 70, r * 37 + C.n, 0.005 + (gz || 0));
    }
  }
  return g;
}
function _dw3sLightPole(K, S){
  const g = new THREE.Group(), o = S.o, H = S.H / 1000, rb = H >= 10 ? 0.11 : H >= 8 ? 0.09 : 0.07, rt = H >= 10 ? 0.05 : 0.04, col = "#9AA3AA";
  K.box(g, 0, 0, 0, 0.6, 0.6, 0.3, "#BDBDB6");                                                          // the footing's pedestal
  K.box(g, 0, 0, 0.3, 0.4, 0.4, 0.025, "#6B7680");                                                      // base plate
  _dwsCone(K, g, 0, 0, 0.32, rb, rt, H - 0.32, col, null, 16);
  K.box(g, 0, 0, 0.8, rb * 1.6, rb * 1.6, 0.35, "#7C868E");                                              // the door of the cable box
  const head = (az, arm) => {
    const ca = Math.cos(az), sa = Math.sin(az);
    if(arm > 0){ _dwsRod(K, g, 0, 0, H - 0.15, arm, 0.035, 0.18, az, col); }
    const hx = ca * (arm + 0.3), hy = sa * (arm + 0.3), hz = H - 0.15 + arm * Math.sin(0.18) - 0.05;
    const q = new THREE.Group(); q.position.set(hx, hy, hz); if(q.rotation) q.rotation.z = az; g.add(q);
    K.box(q, 0, 0, 0, 0.7, 0.32, 0.1, "#6B7680");
    K.box(q, 0.02, 0, -0.005, 0.55, 0.24, 0.006, "#FFFDE7", {glow:1});
  };
  if(o.mast){
    K.box(g, 0, 0, H, 0.12, 1.6, 0.1, col);
    [-0.6, -0.2, 0.2, 0.6].forEach((y, i) => { const q = new THREE.Group(); q.position.set(0.12, y, H - 0.05); if(q.rotation) q.rotation.y = 0.6; g.add(q);
      K.box(q, 0, 0, -0.2, 0.12, 0.38, 0.4, "#5B656D"); K.box(q, 0.065, 0, -0.17, 0.006, 0.32, 0.34, "#FFFDE7", {glow:1}); });
  } else if(!o.arm){
    _dwsCone(K, g, 0, 0, H, 0.18, 0.28, 0.35, "#FFFDE7", {glow:1}, 16); _dwsCone(K, g, 0, 0, H + 0.35, 0.3, 0.05, 0.15, "#5B656D", null, 16);   // a post-top lantern
  } else { head(0, o.arm); if((o.n || 1) > 1) head(Math.PI, o.arm); }
  return g;
}
function _dw3sModel(K, it, d){
  const S = dwMdSize(it); if(!S) return null;
  switch(it.k){
    case "site_area": return _dw3sArea(K, it, d);
    case "site_tree": {
      const s = _dwsTrees(d) > 60, R = dwSiteTreeRow(it), cw = (S.cw || S.W) / 1000, seed = (Number(it.x) || 0) * 7 + (Number(it.y) || 0);
      if(R.n < 2) return _dw3sTree(K, S.o.tt || "olive", S.H / 1000, cw, s, seed);
      const g = new THREE.Group();   // v329: a row of trees along the item
      R.off.forEach((o, i) => { const q = _dw3sTree(K, S.o.tt || "olive", S.H / 1000, cw, s, seed + i * 3.1); q.position.x = o; g.add(q); });
      return g; }
    case "site_shrub": return _dw3sShrub(K, S.W / 1000, S.H / 1000, "#5E8C3F");
    case "site_hedge": return _dw3sHedge(K, it);
    case "site_planter": return _dw3sPlanter(K, S);
    case "site_fountain": return _dw3sFountain(K, S);
    case "site_pool": return _dw3sPool(K, it);
    case "site_fence": return _dw3sFence(K, it);
    case "site_gate": return _dw3sGate(K, S);
    case "pk_bays": return _dw3sBays(K, it);
    case "pk_cp": return _dw3sCarport(K, it, dwSiteGroundZ(it, d));
    case "lt_pole": return _dw3sLightPole(K, S);
  }
  return null;
}
if(typeof dw3MdItem === "function"){
  const _dwsMdItem = dw3MdItem;
  dw3MdItem = function(root, it, X, Y, mat){
    const d = typeof _dw3 !== "undefined" && _dw3 ? _dw3.d : null;
    if(!it || !(/^(site_|pk_)/.test(it.k) || it.k === "lt_pole") || typeof _dw3MdKit !== "function" || typeof THREE === "undefined"){
      const n0 = root.children.length, r = _dwsMdItem(root, it, X, Y, mat);
      if(r && it && root.children.length > n0 && /^(ugr_mh|ugr_hh|er_pit|dt_lane|dt_loop)$/.test(it.k)) root.children[root.children.length - 1].position.z += dwSiteGroundZ(it, d);      // v347
      return r;
    }
    const S = dwMdSize(it); if(!S || S.sym) return _dwsMdItem(root, it, X, Y, mat);
    const K = _dw3MdKit(mat);
    let g = null;
    try{ g = _dw3sModel(K, it, d); }catch(e){ console.warn("site 3d", e); g = null; }
    if(!g) return _dwsMdItem(root, it, X, Y, mat);
    g.position.set(X(Number(it.x) || 0), Y(Number(it.y) || 0), /^(site_area|site_pool|site_gate|pk_bays)$/.test(it.k) ? dwSiteGroundZ(it, d) : 0); g.rotation.z = (Number(it.a) || 0) * Math.PI / 180;
    root.add(g);
    return true;
  };
}

// Answers when this file has loaded.
function _dwSiteReady(){ return true; }
Object.assign(window, {DW_SITE_SURF, DW_SITE_TREE, DW_SITE_FENCE, DW_SITE_HEDGE, DW_SITE_POOL, DW_PK_CP, DW_PK_ROOF, DW_PK_MEMB, dwSiteArea, dwSiteHedge, dwSiteFence, dwSitePool,
  dwPkBays, dwPkCp, dwPkCpAt, dwPkColPts, dwHitEdgeOnly, dwSiteBoq, dwSiteChecks, dwDrawRank, dwDrawOrder, _dwSiteReady});
