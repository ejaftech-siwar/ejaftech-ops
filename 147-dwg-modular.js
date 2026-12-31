// ════════════════════════════════════════════════════════════════════════════
//  GIRÊK · DRAWINGS — modular data centres (v380)
//
//  A modular data centre as its maker sells it: one cabinet with everything in it,
//  one row of cabinets, two rows with a closed aisle between them, or a container.
//  On the drawing it is one thing that is moved and turned as a whole, but every
//  cabinet in it is a real one: a rack takes equipment and its two feeds, a cooling
//  unit counts for the cooling, a UPS for the power.
//
//  Its figures are the makers' own, each from the document named with it (and in
//  CHANGELOG, v380). What a document does not say stays empty here and in the
//  panel; how the cabinets stand inside a container is Girêk's arrangement.
//
//  Data: items[] {k:"dc_mod", p:{mo which model, cf which of its sizes, nr racks,
//  nn network racks, kw of a rack, ck cooling unit, nc how many, nu UPS cabinets,
//  kva of one, uw the width of one, nb battery cabinets, cd depth of the cabinets,
//  hh the high cabinets, ct "hot" for a closed hot aisle, op open in 3D, ckw the
//  cooling inside; at where its cabinets were put, sg from what, me its own id}}.
//  Its cabinets and its aisle carry mg, the id of the module; the cabinets mr too.
// ════════════════════════════════════════════════════════════════════════════
const DM_T = {cab:"One cabinet", row:"One row of cabinets", dual:"Two rows, closed aisle", box:"Container"};
const DM_HWC = {c25:{lb:"In-row, 25 kW", kw:25, W:300, D:1100}, c35:{lb:"In-row, 35 kW", kw:35, W:300, D:1200}, c46:{lb:"In-row, 46 kW", kw:46, W:600, D:1200}, c65:{lb:"In-row, 65 kW", kw:65, W:600, D:1200}};
// Lengths in mm. u rack units, rw nw widths of racks and network racks, cd depths of the cabinets to choose from (the first is usual), ai aisle,
// sf sb closed space before and behind, kw what the whole carries, kwr what one rack carries, d what a new one starts with, f what its document says, src the document
const DM_M = {
  hw500: {br:"Huawei", nm:"FusionModule500", t:"cab", rw:600, cd:[1100], H:2000, u:27, kw:3, max:1, cin:3.5, kg:360, d:{n:1},
    f:[["IT load", "up to 3 kW"], ["UPS", "6 kVA, inside"], ["Cooling", "3.5 kW, inside"], ["Supply", "220 V, 1-phase, 63 A; a second one is an option"], ["Rack units for IT", "up to 27U"], ["Weight", "360 kg with 3 kW and one hour of battery"], ["Protection", "IP20"], ["Gas", "1.25 kg perfluorohexanone, an option"]], src:"Huawei, FusionModule500 datasheet and product page"},
  hw800: {br:"Huawei", nm:"FusionModule800", t:"row", rw:600, nw:800, cd:[1100], sf:250, H:2000, u:42, kw:40, kwr:7, max:15, maxit:12, lmax:9200, ck:{r12:{lb:"In the racks, 12.5 kW each", kw:12.5, rack:1}}, ups:{W:600, kg:320, lb:"Converged cabinet"}, kva:[10, 60], bat:{W:600}, d:{n:4, nc:2, nu:1, kva:20, nb:1, kw:3},
    f:[["Length", "600 to 9200 mm"], ["Depth", "1350 mm: cabinets of 1100 and 250 of closed aisle"], ["Cabinets", "up to 15, up to 12 of them for IT"], ["IT load", "up to 40 kW, 7 kW in a rack"], ["UPS", "modules of 10 and 20 kVA, up to 3 of 20"], ["Cooling", "units of 12.5 kW in the racks"], ["Battery", "15 to 240 minutes"], ["Supply", "380 V, 3-phase"], ["Cabinet", "42U, 160 kg empty, 2400 kg static load, IP20"]], src:"Huawei, FusionModule800 datasheet (2021), product page and product description EDOC1100344403"},
  hw2000:{br:"Huawei", nm:"FusionModule2000, one row", t:"row", rw:600, nw:800, cd:[1200, 1100], ai:1200, H:2410, Hh:2610, u:42, uh:47, kw:310, max:24, lmax:15000, ck:DM_HWC, ups:{}, kva:[30, 180], bat:{W:600, D:1100}, d:{n:8, nn:1, nc:3, ck:"c35", kw:5},
    f:[["Length", "up to 15 m"], ["Width", "2400 mm, or 2300 with cabinets of 1100"], ["Height", "2410 mm, or 2610 with cabinets of 2200"], ["Cabinets", "up to 24"], ["IT load", "up to 180 kW with the UPS in it, 145 with a distribution cabinet, 310 with a precision distribution cabinet or busbars"], ["Cooling", "in-row units of 25, 35, 46 and 65 kW"], ["Supply", "380 V, 3-phase"], ["Cabinet", "42U (2000 mm) or 47U (2200 mm), 2400 kg static load, IP20, doors 75 % open, RAL 9005"]], src:"Huawei, FusionModule2000 datasheets (2023), product page and product description EDOC1100294315"},
  hw2000d:{br:"Huawei", nm:"FusionModule2000, two rows", t:"dual", rw:600, nw:800, cd:[1200, 1100], ai:1200, H:2410, Hh:2610, u:42, uh:47, kw:310, max:48, lmax:15000, ck:DM_HWC, ups:{}, kva:[30, 180], bat:{W:600, D:1100}, d:{n:16, nn:2, nc:4, ck:"c35", kw:5},
    f:[["Length", "up to 15 m"], ["Width", "3600 mm, or 3400 with cabinets of 1100"], ["Height", "2410 mm, or 2610 with cabinets of 2200"], ["Cabinets", "up to 48"], ["IT load", "up to 180 kW with the UPS in it, 145 with a distribution cabinet, 310 with a precision distribution cabinet or busbars"], ["Cooling", "in-row units of 25, 35, 46 and 65 kW"], ["Supply", "380 V, 3-phase"], ["Cabinet", "42U (2000 mm) or 47U (2200 mm), 2400 kg static load, IP20, doors 75 % open, RAL 9005"]], src:"Huawei, FusionModule2000 datasheets (2023), product page and product description EDOC1100294315"},
  hw2000s:{br:"Huawei", nm:"FusionModule2000-S", t:"row", rw:600, nw:800, cd:[1100], sb:250, H:2000, u:42, max:24, ck:{c46:{lb:"In-row, 46 kW", kw:46, W:600, D:1100}}, ups:{}, bat:{W:600}, d:{n:8, nn:1, nc:2, ck:"c46", kw:5}, cf:[{id:"h", lb:"Hot aisle closed, 1350 mm deep"}, {id:"b", lb:"Hot and cold aisle closed, 1600 mm deep", sf:250}],
    f:[["Depth", "1350 mm with the hot aisle closed, 1600 with both"], ["Height", "2000 mm"], ["Cabinets", "up to 24"], ["Cooling", "in-row units of 46 kW"]], src:"Huawei, FusionModule2000-S datasheets"},
  hw1000a:{br:"Huawei", nm:"FusionModule1000 (FusionDC1000A), 40 ft", t:"box", L:12192, W:2438, H:2896, rw:600, cd:[1100], u:42, kw:54, max:8, ck:{c25:DM_HWC.c25}, ups:{}, kva:[1, 60], bat:{W:600, D:850, li:1}, d:{n:8, nc:4, ck:"c25", nu:1, kva:60, nb:1, kw:6},
    f:[["Outside", "12192 × 2438 × 2896 mm"], ["Cabinets", "8, or 6 with 2N power"], ["IT load", "up to 54 kW"], ["UPS", "up to 60 kVA, one or two"], ["Battery", "lithium-ion, one or two cabinets"], ["Cooling", "units of 25 kW, 3 + 1"], ["Gas", "FK-5-1-12"], ["Protection", "IP65"], ["Weight", "up to 14 t from the works, up to 20 t in use"]], src:"Huawei, FusionDC1000A datasheet (2023)"},
  hw1000b:{br:"Huawei", nm:"FusionDC1000B, IT module", t:"box", rows:2, L:12192, W:3495, H:3600, rw:600, cd:[1100], u:42, kw:150, max:28, d:{n:26, kw:5},
    f:[["Outside", "12192 × 3495 × 3600 mm"], ["Cabinets", "25 to 28"], ["IT load", "150 kW"]], src:"Huawei, FusionDC1000B datasheet"},
  hw1000c:{br:"Huawei", nm:"FusionDC1000C, IT module", t:"box", rows:2, L:12192, W:3495, H:4150, rw:600, cd:[1100], u:42, max:30, d:{n:30, kw:5},
    f:[["Outside", "12192 × 3495 × 4150 mm"], ["Cabinets", "up to 30"]], src:"Huawei, FusionDC1000C datasheet"},
  vt_cs: {br:"Vertiv", nm:"SmartCabinet, split cooling", t:"cab", rw:600, cd:[1200], H:2000, u:29, kw:3, max:1, d:{n:1}, cf:[{id:"6", lb:"600 mm wide", rw:600}, {id:"8", lb:"800 mm wide", rw:800}],
    f:[["Size", "600 or 800 × 1200 × 2000 mm"], ["Rack units for IT", "29U"], ["IT load", "3 kW"], ["UPS", "5 kVA"], ["Cooling", "0.9 to 3.5 kW"]], src:"Vertiv, SmartCabinet SL-80594 (08/26)"},
  vt_ce: {br:"Vertiv", nm:"SmartCabinet ECO", t:"cab", rw:600, cd:[1200], H:2150, u:24, kw:3, max:1, d:{n:1},
    f:[["Size", "600 × 1200 × 2150 mm"], ["Rack units for IT", "24U"], ["IT load", "3 kW"], ["UPS", "6 kVA"], ["Cooling", "0.9 to 3.5 kW"]], src:"Vertiv, SmartCabinet SL-80594 (08/26)"},
  vt_row:{br:"Vertiv", nm:"SmartRow 2", t:"row", rw:600, cd:[1400], shut:1, H:2250, u:42, kw:20, min:2, max:5, svc:900, d:{n:5, kw:4}, cf:[{id:"a", lb:"Models A"}, {id:"f", lb:"Models F, 300 mm longer", svc:1200}],
    f:[["Length", "2100, 2700, 3300 and 3900 mm for 2, 3, 4 and 5 racks; models F 300 more"], ["Depth and height", "1400 × 2250 mm"], ["IT load", "10 or 20 kW"], ["Rack", "42U, 600 mm wide"], ["Weight", "2203 kg the row of 5 racks (SR2N05020NAA1)"]], src:"Vertiv, SmartRow 2 SL-11533 (11/24) and its submittal drawing"},
  vt_ais:{br:"Vertiv", nm:"SmartAisle", t:"dual", rw:800, cd:[1200], ai:1200, H:2150, u:42, ck:{d25:{lb:"In-row CRD25, 25 kW", kw:25, W:300, D:1132}, d35:{lb:"In-row CRD35, 36 kW", kw:36, W:600, D:1132}}, ups:{W:600, D:800, H:1600, lb:"UPS"}, bat:{W:800, D:900}, max:11, d:{n:8, nc:4, ck:"d25", nu:1, kva:60, nb:1, kw:5}, cf:[{id:"8a", lb:"8 racks, 60 kVA", n:8, kva:60, L:5400}, {id:"8b", lb:"8 racks, 90 kVA", n:8, kva:90, L:6000}, {id:"11a", lb:"11 racks, 120 kVA", n:11, kva:120, L:5900}],
    f:[["Size", "5400, 6000 or 5900 × 3600 × 2150 mm"], ["Racks", "8 or 11 of 800 × 1200 × 2000 mm, 42U"], ["UPS", "60, 90 or 120 kVA; cabinet of 600 × 800 × 1600 mm"], ["Battery", "cabinets of 800 × 900 × 2000 mm"], ["Cooling", "4 or 6 units: 25 kW (300 mm) or 36 kW (600 mm)"]], src:"Vertiv, SmartAisle MKA4L0UKSA24 (03/25)"},
  se_mic:{br:"Schneider Electric", nm:"EcoStruxure Micro Data Center, 42U", t:"cab", rw:800, cd:[1212], H:2006, u:42, max:1, kg:374, d:{n:1},
    f:[["Size", "800 × 1212 × 2006 mm"], ["Rack units", "42U"], ["UPS", "5 kVA"], ["Weight", "374 kg"]], src:"Schneider Electric, MDC42USRSI"},
  se_20: {br:"Schneider Electric", nm:"Easy Modular Data Center, 20 ft", t:"box", L:6058, W:2438, H:2896, rw:600, cd:[1070], u:42, kw:27, max:5, d:{n:5, kw:5},
    f:[["Outside", "ISO 20 ft, 6058 × 2438 × 2896 mm"], ["Racks", "5"], ["IT load", "27 kW"]], src:"Schneider Electric, Easy Modular Data Center All-in-One and PFMICP038F1R005B"},
  se_40: {br:"Schneider Electric", nm:"Easy Modular Data Center, 40 ft", t:"box", L:12192, W:2438, H:2896, rw:600, cd:[1070], u:42, kw:80, max:12, d:{n:12, kw:6},
    f:[["Outside", "ISO 40 ft, 12192 × 2438 × 2896 mm"], ["Racks", "12"], ["IT load", "80 kW"]], src:"Schneider Electric, Easy Modular Data Center All-in-One"},
  rt_m:  {br:"Rittal", nm:"RDC-AIO, M", t:"box", L:7250, W:3000, H:3000, rw:600, nw:800, cd:[1200], u:42, max:6, d:{n:3, kw:10}, cf:[{id:"35", lb:"35/3: 3 racks, 35 kW", n:3, kw:35}, {id:"60", lb:"60/6: 6 racks, 60 kW", n:6, kw:60}],
    f:[["Outside", "7250 × 3000 × 3000 mm"], ["IT load", "35 or 60 kW"], ["Racks", "600 × 1200 × 2000 mm, the network rack 800 wide"]], src:"Rittal, data centre containers 5_4294"},
  rt_l:  {br:"Rittal", nm:"RDC-AIO, L", t:"box", L:12192, W:3000, H:3000, rw:600, nw:800, cd:[1200], u:42, max:16, d:{n:8, kw:5}, cf:[{id:"45", lb:"45/8: 8 racks, 45 kW", n:8, kw:45}, {id:"90", lb:"90/8: 8 racks, 90 kW", n:8, kw:90}, {id:"180", lb:"180/16: 16 racks, 180 kW", n:16, kw:180}],
    f:[["Outside", "12192 × 3000 × 3000 mm"], ["IT load", "45, 90 or 180 kW"], ["Racks", "600 × 1200 × 2000 mm, the network rack 800 wide"]], src:"Rittal, data centre containers 5_4294"},
  et_sr: {br:"Eaton", nm:"SmartRack", t:"row", rw:606, cd:[1648], shut:1, H:2415, u:44, max:4, d:{n:2, kw:5}, ck:{e12:{lb:"In-row, 12 kW", kw:12, W:420}, e25:{lb:"In-row, 25 kW", kw:25, W:420}},
    cf:[{id:"1a", lb:"1 rack, 12 kW", n:1, nc:1, ck:"e12", L:1026, kg:638}, {id:"1b", lb:"1 rack, 25 kW", n:1, nc:1, ck:"e25", L:1026, kg:656}, {id:"2a", lb:"2 racks, 12 kW", n:2, nc:1, ck:"e12", L:1632, kg:897}, {id:"2b", lb:"2 racks, 25 kW", n:2, nc:1, ck:"e25", L:1632, kg:915}, {id:"2c", lb:"2 racks, 2 × 12 kW", n:2, nc:2, ck:"e12", L:2058, kg:1276}, {id:"3c", lb:"3 racks, 2 × 12 kW", n:3, nc:2, ck:"e12", L:2664, kg:1535}, {id:"4c", lb:"4 racks, 2 × 25 kW", n:4, nc:2, ck:"e25", L:3270, kg:1830}],
    f:[["Length", "1026 to 3270 mm"], ["Depth and height", "1648 × 2415 mm"], ["Racks", "1 to 4 of 44U"], ["Cooling", "one or two units of 12 or 25 kW"], ["Weight", "638 to 1830 kg"]], src:"Eaton, SmartRack BR159024EN (2024)"},
  dl_vr: {br:"Delta", nm:"Vari-ROW", t:"row", rw:600, cd:[1200], shut:1, H:2000, u:42, kw:40, max:8, lmax:6000, d:{n:4, kw:3},
    f:[["Length", "600 to 6000 mm"], ["Depth and height", "1200 × 2000 mm"], ["Racks", "1 to 8"], ["IT load", "5 to 20 kW, up to 40"], ["UPS", "6 to 20 kVA; 31U stay free in its rack"]], src:"Delta, Vari-ROW (08/2024)"},
  own1:  {br:"Another maker", nm:"One row, your own sizes", t:"row", own:1, rw:600, nw:800, cd:[1200], ai:1200, H:2400, u:42, ck:{o3:{lb:"In-row, 300 mm wide", kw:0, W:300}, o6:{lb:"In-row, 600 mm wide", kw:0, W:600}}, ups:{}, bat:{W:600}, d:{n:8, nc:2, ck:"o3"}, f:[], src:""},
  own2:  {br:"Another maker", nm:"Two rows, your own sizes", t:"dual", own:1, rw:600, nw:800, cd:[1200], ai:1200, H:2400, u:42, ck:{o3:{lb:"In-row, 300 mm wide", kw:0, W:300}, o6:{lb:"In-row, 600 mm wide", kw:0, W:600}}, ups:{}, bat:{W:600}, d:{n:16, nc:4, ck:"o3"}, f:[], src:""}
};
const DM_DEF = "hw2000d";
const _dmI = (v, d, lo, hi) => { const n = v == null || v === "" ? NaN : Math.round(Number(v)); return Math.max(lo, Math.min(hi, isFinite(n) ? n : d)); };
function dmModel(it){ return DM_M[(it.p || {}).mo] || DM_M[DM_DEF]; }
function dmName(M){ return M.own ? (M.t === "dual" ? "Two rows" : "One row") : `${M.br} ${M.nm}`; }
// What the module is made of now: what was typed, else the size chosen, else what a new one starts with
function dmCfg(it){
  const p = it.p || {}, M = dmModel(it), D = M.d || {}, f = M.cf ? M.cf.find(q => q.id === String(p.cf)) || M.cf[0] : null, V = k => p[k] != null && p[k] !== "" ? p[k] : f && f[k] != null ? f[k] : D[k], hh = !!(p.hh && M.Hh), cds = M.cd, cd = M.own && Number(p.cd) > 0 ? Number(p.cd) : cds.includes(Number(p.cd)) ? Number(p.cd) : cds[0];
  const ck = M.ck ? M.ck[V("ck")] ? V("ck") : Object.keys(M.ck)[0] : "", C = ck ? Object.assign({id:ck}, M.ck[ck]) : null; if(C && M.own && Number(p.okw) > 0) C.kw = Number(p.okw);
  return {M, f, hh, cd, u:hh ? M.uh : M.u, hc:hh ? 2200 : 2000, n:_dmI(V("n") != null && p.nr != null && p.nr !== "" ? p.nr : V("n"), 1, 1, M.own ? 60 : M.max), nn:M.nw || M.t === "row" || M.t === "dual" ? _dmI(p.nn != null && p.nn !== "" ? p.nn : D.nn, 0, 0, 4) : 0, C, nc:C ? _dmI(p.nc != null && p.nc !== "" ? p.nc : f && f.nc != null ? f.nc : D.nc, 0, 0, 24) : 0,
    nu:M.ups ? _dmI(p.nu != null && p.nu !== "" ? p.nu : D.nu, 0, 0, 4) : 0, kva:Number(p.kva) > 0 ? Number(p.kva) : f && f.kva || D.kva || 0, nb:M.bat ? _dmI(p.nb != null && p.nb !== "" ? p.nb : D.nb, 0, 0, 12) : 0, uw:Number(p.uw) > 0 ? Number(p.uw) : M.ups && M.ups.W || 0, svc:f && f.svc || M.svc || 0,
    rw:f && f.rw || M.rw, ai:M.own && Number(p.ai) > 0 ? Number(p.ai) : M.ai || 0, sf:f && f.sf || M.sf || 0, sb:M.sb || 0, H:hh ? M.Hh : M.own && Number(p.mh) > 0 ? Number(p.mh) : M.H, L0:f && f.L || M.L || 0, kw:Number(p.kw) > 0 ? Number(p.kw) : p.kw === 0 ? 0 : D.kw || (M.t === "cab" ? M.kw || 0 : 0), kwm:f && f.kw || M.kw || 0, hot:p.ct === "hot" && !!M.ai, kg:f && f.kg || M.kg || 0};
}
// Coolers spread between racks, as in a room (143)
function _dmSpread(R, C){ const out = []; let j = 0; for(let i = 0; i <= R.length; i++){ while(j < C.length && i === Math.round((j + 1) * R.length / (C.length + 1))) out.push(C[j++]); if(i < R.length) out.push(R[i]); } return out; }
// Where everything in it stands. Local axes in mm: x along it, y across, its middle at 0,0. rows[].cells[] {r what it is, i which, x, y, w, d, s which way it faces}
function dmLay(it){
  const c = dmCfg(it), M = c.M, two = M.t === "dual" || M.rows === 2, S = [[], []], len = L => L.reduce((a, q) => a + q.w, 0), low = () => two && len(S[1]) < len(S[0]) ? 1 : 0, mk = (r, i, w, d, o) => Object.assign({r, i, w, d}, o);
  for(let i = 0; i < c.nu; i++) S[two ? i % 2 : 0].push(mk("ups", i, c.uw || 600, M.ups.D || c.cd, {no:!c.uw})); for(let i = 0; i < c.nb; i++) S[two ? low() : 0].push(mk("bat", i, M.bat.W, M.bat.D || c.cd)); if(c.svc) S[0].push(mk("svc", 0, c.svc, c.cd));
  const head = S.map(q => q.slice()), R = [[], []], N = [[], []], K = [[], []], rowC = c.C && !c.C.rack ? c.nc : 0; for(let i = 0; i < rowC; i++) K[two ? i % 2 : 0].push(mk("cool", i, c.C.W, c.C.D && c.C.D <= c.cd ? c.C.D : c.cd));
  for(let i = 0; i < c.nn; i++) N[two ? i % 2 : 0].push(mk("net", i, M.nw || c.rw, c.cd)); const tot = k => len(head[k]) + len(R[k]) + len(N[k]) + len(K[k]); for(let i = 0; i < c.n; i++) R[two && tot(1) < tot(0) - 1 ? 1 : 0].push(mk("it", i, c.rw, c.cd));
  // the racks are numbered along the first row, then along the second
  let no = 0; R.forEach(L => L.forEach(q => { q.i = no++; })); const rows = (two ? [0, 1] : [0]).map(k => head[k].concat(_dmSpread(R[k], K[k]), N[k])), rl = rows.map(len), need = Math.max(...rl), L = M.t === "box" ? c.L0 : Math.max(c.L0, need);
  const W = M.t === "box" ? M.W : c.sb + c.sf + (two ? 2 * c.cd : c.cd) + c.ai, x0 = M.t === "box" ? Math.max(-L / 2 + 100, L / 2 - 350 - need) : -L / 2, wall = 90, lay = {c, M, two, L, W, H:c.H, need, rows:[], ai:null, over:M.t === "box" && need > L - 450};
  rows.forEach((cells, k) => {
    const y0 = M.t === "box" ? two ? (k ? 1 : -1) * (W / 2 - wall - c.cd / 2) : -W / 2 + Math.max(wall, (W - c.cd) * 0.32) + c.cd / 2 : two ? (k ? 1 : -1) * (W / 2 - c.cd / 2) : -W / 2 + c.sb + c.cd / 2, f = (two && k ? -1 : 1), s = c.hot ? -f : f; let x = x0;
    cells.forEach(q => { q.x = x + q.w / 2; q.s = s; q.y = y0 + s * (c.cd - q.d) / 2; x += q.w; }); if(M.t !== "box" && L - x + x0 - x0 > 1 && x < x0 + L - 1) cells.push({r:"gap", i:0, w:x0 + L - x, d:c.cd, x:(x + x0 + L) / 2, y:y0, s}); lay.rows.push({y:y0, f, s, x0, x1:x, cells});
  });
  if(c.ai){ const a = lay.rows[0].y + c.cd / 2; lay.ai = {x0:-L / 2, x1:L / 2, y0:a, y1:a + c.ai, hot:c.hot}; }
  else if(M.t === "box"){ const a = lay.rows[0].y + c.cd / 2, b = two ? lay.rows[1].y - c.cd / 2 : W / 2 - wall; lay.ai = {x0:x0, x1:Math.max(...lay.rows.map(q => q.x1)), y0:a, y1:b, hot:c.hot, in:1}; }
  const rk = c.n + c.nn; lay.kwIt = c.n * c.kw; lay.cool = c.C ? c.nc * c.C.kw : 0; lay.warn = [];
  const cab = lay.rows.reduce((a, r) => a + r.cells.filter(q => /^(it|net|ups|bat)$/.test(q.r)).length, 0); if(!M.own){ if(M.lmax && L > M.lmax) lay.warn.push(`${Math.round(L)} mm long: the maker gives ${M.lmax} mm at most`); if(M.max && cab > M.max && M.t !== "box") lay.warn.push(`${cab} cabinets: the maker gives ${M.max} at most`); if(M.maxit && rk > M.maxit) lay.warn.push(`${rk} racks: the maker gives ${M.maxit} at most`); if(M.kwr && c.kw > M.kwr) lay.warn.push(`${c.kw} kW in a rack: the maker gives ${M.kwr} kW at most`); if(c.kwm && lay.kwIt > c.kwm + 1e-6) lay.warn.push(`${dwRound(lay.kwIt, 1)} kW of racks: the maker gives ${c.kwm} kW at most`); }
  if(M.own && c.nc && !c.C.kw) lay.warn.push("Type the cooling of one unit"); if(lay.over) lay.warn.push("More cabinets than its length takes"); if(c.C && c.C.kw && c.nc && lay.cool < lay.kwIt) lay.warn.push(`Its cooling, ${dwRound(lay.cool, 1)} kW, is below its racks, ${dwRound(lay.kwIt, 1)} kW`); else if(c.C && c.C.kw && c.nc > 1 && lay.cool - c.C.kw < lay.kwIt) lay.warn.push("Its cooling is not enough with one unit off (no N+1)"); if(c.nu && c.kva && c.kva * (c.nu > 1 ? c.nu - 1 : 1) < lay.kwIt) lay.warn.push(`Its UPS, ${c.kva} kVA${c.nu > 1 ? " each" : ""}, is below its racks${c.nu > 1 ? " with one off" : ""}`);
  return lay;
}

// ── The item ────────────────────────────────────────────────────────────────
Object.assign(DW_KINDS, {dc_mod:{sys:"dc", lb:"Modular data centre", pre:"MDC", under:1, na:1, lay:"E-DATA-EQPM", g:[_dwR(-1, -0.75, 1, 0.75, 1), ["l", -1, -0.3, 1, -0.3], ["l", -1, 0.3, 1, 0.3], ["l", -0.5, -0.75, -0.5, -0.3], ["l", 0, -0.75, 0, -0.3], ["l", 0.5, -0.75, 0.5, -0.3], ["l", -0.5, 0.75, -0.5, 0.3], ["l", 0, 0.75, 0, 0.3], ["l", 0.5, 0.75, 0.5, 0.3]]}});
DW_NO_IP.add("dc_mod");
DW_MODEL.dc_mod = {st:"dcmod", len:1, def:"lay", clr:null, ops:[{id:"lay", lb:"Modular data centre", D:9000, W:3600, H:2410, kg:0}]};
// a cabinet of a module has the size its maker gives and no weight but one that was typed or that the maker gives
{ const f0 = dwMdSize; dwMdSize = function(it){ if(!it || it.k !== "dc_mod"){ const S = f0(it); if(S && it.mg && S.custom && !(Number((it.p || {}).kg) > 0)) S.kg = 0; return S; } const y = dmLay(it), M = DW_MODEL.dc_mod; return {o:{id:"lay", lb:dmName(y.M), D:y.L, W:y.W, H:y.H}, M, W:y.W, D:y.L, H:y.H, kg:y.c.kg, wall:false, sym:false, custom:false, clr:null, lay:y}; }; window.dwMdSize = dwMdSize; }
function dmSum(y){ const c = y.c, L = [`${c.n + c.nn} rack${c.n + c.nn === 1 ? "" : "s"}`]; if(c.nc) L.push(`${c.nc} cooling unit${c.nc === 1 ? "" : "s"}`); if(c.nu) L.push(`${c.nu} UPS${c.kva ? ` of ${c.kva} kVA` : ""}`); if(c.nb) L.push(`${c.nb} battery cabinet${c.nb === 1 ? "" : "s"}`); return L.join(", "); }
{ const f0 = dwMdBoqNote; dwMdBoqNote = function(it){ if(it && it.k === "dc_mod"){ const y = dmLay(it); return ` — ${dmName(y.M)}: ${dmSum(y)}, ${dwMdDims(dwMdSize(it))} mm`; } const n = f0(it); return it && it.mg && !(dwKind(it.k) || {}).rack ? n + " — part of a modular data centre" : n; }; window.dwMdBoqNote = dwMdBoqNote; }
{ const f0 = dwEnBoq; dwEnBoq = function(it, add){ if(!it || !it.mg) return f0(it, add); let k = 0; return f0(it, (key, row) => { if(!k++){ row[1] += " — part of a modular data centre"; key += "|mg"; } return add(key, row); }); }; window.dwEnBoq = dwEnBoq; }

// ── Its cabinets ────────────────────────────────────────────────────────────
function dmXY(it, u){ const a = (Number(it.a) || 0) * Math.PI / 180, ca = Math.cos(a), sa = Math.sin(a), x = Number(it.x) || 0, y = Number(it.y) || 0; return (px, py) => [dwRound(x + (px * ca - py * sa) / 1000 * u, 4), dwRound(y + (px * sa + py * ca) / 1000 * u, 4)]; }
function _dmSg(it){ const c = dmCfg(it); return [c.M.nm, c.f && c.f.id, c.n, c.nn, c.C && c.C.id, c.C && c.C.kw, c.nc, c.nu, c.kva, c.uw, c.nb, c.cd, c.hh ? 1 : 0, c.rw, c.ai, c.H, c.kw, c.hot ? 1 : 0, c.svc].join("|"); }
const DM_R = {it:"dc_rack", net:"dc_rack", cool:"dc_crac", ups:"dc_ups", bat:"pw_batt"};
function dmParts(d, it){ return (d.items || []).filter(x => x.mg === it.id); }
function dmDrop(d, L){ const S = new Set(L.map(x => x.id)); if(!S.size) return; d.items = d.items.filter(x => !S.has(x.id)); (d.cables || []).forEach(c => { if(S.has(c.from)) c.from = ""; if(S.has(c.to)) c.to = ""; }); S.forEach(id => { ["dwMepOnItemDelete", "dwRkOnItemDelete", "dwCbOnItemDelete"].forEach(f => { if(typeof window[f] === "function") window[f](d, id); }); }); d.items.forEach(x => { const p = x.p; if(p) ["db", "db2", "fed", "fed2", "bu"].forEach(k => { if(S.has(p[k])) delete p[k]; }); }); }
// Puts the cabinets where the module has them: those there already keep what is in them, those too many go, those missing come
function dmFill(d, it){
  const u = dwUpm(d); if(!(u > 0)) return null; const y = dmLay(it), c = y.c, p = it.p, XY = dmXY(it, u), A = Number(it.a) || 0, have = {}, news = []; dmParts(d, it).forEach(x => { (have[x.mr] = have[x.mr] || []).push(x); }); let lost = 0;
  const cells = y.rows.flatMap(r => r.cells).filter(q => DM_R[q.r]).sort((a, b) => a.i - b.i), used = new Set(), pd = spPdu(c.kw), at0 = d.items.indexOf(it), kwNew = p.kw0 !== c.kw;
  cells.forEach(q => {
    const nm = q.r, L = have[nm] || [], k = DM_R[nm]; let x = L[q.i], fresh = !x; const [px, py] = XY(q.x, q.y), a = dwRound((((A + 90 * q.s) % 360) + 360) % 360, 2);
    if(!x){ x = {id:dwId("i"), k, x:px, y:py, a, tag:it._tag ? it._tag(nm, q.i) : dwNextTag(k, d), p:{}, mg:it.id, mr:nm}; if(it.fo) x.fo = it.fo; if(a % 180) x.lr = 1; d.items.push(x); news.push(x); }
    used.add(x.id); if(!fresh && (x.x !== px || x.y !== py)) _dwCabFollow(d, new Set([x.id]), px, py); x.x = px; x.y = py; x.a = a; const o = x.p = x.p || {};
    if(nm === "it" || nm === "net"){ o.w = q.w; o.d = q.d; o.u = c.u; o.eq = o.eq || []; if(nm === "net"){ o.net = 1; if(fresh) o.eq = spNetEq(o.u, Math.ceil(c.n / Math.max(1, c.nn))); } if((fresh || kwNew) && nm === "it"){ if(c.kw > 0) o.kw = c.kw; else delete o.kw; if(pd){ o.pdua = pd.kw; o.pdub = pd.kw; if(pd.ph) o.ph = "3"; else delete o.ph; } } }
    else { o.sz = "c"; o.mw = q.w; o.md = q.d; if(fresh) o.noclr = true; if(nm === "cool"){ o.szo = q.w > 400 ? "ir600" : "ir300"; o.mh = c.hc; if(c.C.kw) o.kw = c.C.kw; else if(o.kw == null) delete o.kw; if(o.ph == null) o.ph = "3"; } else if(nm === "ups"){ o.mh = c.M.ups.H || c.hc; if(c.M.ups.kg) o.kg = c.M.ups.kg; if(c.kva) o.kva = c.kva; o.ph = o.ph || "3"; } else { o.szo = c.M.bat.li ? "li" : "hc6"; if(c.M.bat.li) o.sz = "li"; o.mh = c.hc; } }
  });
  const out = dmParts(d, it).filter(x => !used.has(x.id)); lost = out.filter(x => (x.p && x.p.eq || []).length && !(x.p || {}).net).length; dmDrop(d, out);
  const P = dmParts(d, it), ups = P.filter(x => x.mr === "ups"), rk = P.filter(x => x.mr === "it" || x.mr === "net"), nets = rk.filter(x => x.mr === "net"); if(ups.length) rk.forEach(x => { if(!x.p.db) x.p.db = ups[0].id; if(!x.p.db2 && ups[1]) x.p.db2 = ups[1].id; }); P.filter(x => x.mr === "bat").forEach((x, i) => { if(!x.p.bu && ups.length) x.p.bu = ups[i % ups.length].id; });
  const tg = new Set(nets.map(x => x.tag)); rk.forEach((x, i) => { if(x.mr === "it" && nets.length && !(x.p.up && tg.has(x.p.up))){ x.p.up = nets[i % nets.length].tag; x.p.upc = x.p.upc || "cat6a"; } else if(!nets.length && x.p.up && !d.items.some(q => q.tag === x.p.up)) delete x.p.up; });
  // the aisle, closed
  d.zones = d.zones || []; let z = d.zones.find(q => q.mg === it.id); if(y.ai && y.ai.x1 > y.ai.x0 && y.ai.y1 > y.ai.y0){ if(!z){ z = {id:dwId("z"), mg:it.id}; if(it.fo) z.fo = it.fo; d.zones.push(z); } z.t = c.hot ? "hot" : "cold"; z.lb = c.hot ? "Hot aisle" : "Cold aisle"; if(!y.ai.in) z.cont = true; else delete z.cont; z.pts = [[y.ai.x0, y.ai.y0], [y.ai.x1, y.ai.y0], [y.ai.x1, y.ai.y1], [y.ai.x0, y.ai.y1]].flatMap(q => XY(q[0], q[1])); } else if(z) d.zones = d.zones.filter(q => q !== z);
  // the module lies under its cabinets
  if(at0 > 0 && d.items.findIndex(x => x.mg === it.id) < d.items.indexOf(it)){ d.items = [it].concat(d.items.filter(x => x !== it)); }
  p.sg = _dmSg(it); p.me = it.id; p.at = [it.x, it.y, A]; p.kw0 = c.kw; return {y, news, lost};
}
// Moved or turned: everything that belongs to it goes along
function dmMove(d, it){
  const p = it.p, [x0, y0, a0] = p.at, x1 = Number(it.x) || 0, y1 = Number(it.y) || 0, a1 = Number(it.a) || 0, t = (a1 - a0) * Math.PI / 180, ca = Math.cos(t), sa = Math.sin(t), f = (x, y) => [dwRound(x1 + (x - x0) * ca - (y - y0) * sa, 4), dwRound(y1 + (x - x0) * sa + (y - y0) * ca, 4)], ids = [];
  dmParts(d, it).forEach(x => { const q = f(x.x, x.y); x.x = q[0]; x.y = q[1]; if(a1 !== a0) x.a = dwRound((((Number(x.a) || 0) + a1 - a0) % 360 + 360) % 360, 2); _dwCabFollow(d, new Set([x.id]), q[0], q[1]); ids.push(x.id); });
  (d.zones || []).forEach(z => { if(z.mg !== it.id) return; for(let i = 0; i < z.pts.length; i += 2){ const q = f(z.pts[i], z.pts[i + 1]); z.pts[i] = q[0]; z.pts[i + 1] = q[1]; } }); p.at = [x1, y1, a1]; return ids;
}
// Keeps every module and its cabinets together, whatever changed it. Answers the ids that were touched
function dmSync(d){
  if(!d || !d.items || !(dwUpm(d) > 0)) return null; const L = d.items.filter(x => x.k === "dc_mod"); if(!L.length) return null; const ids = [];
  L.forEach(it => {
    const p = it.p = it.p || {}; if(!DM_M[p.mo]) p.mo = DM_DEF;
    // copied: on another drawing its cabinets came along under its old id; on this one it gets its own
    if(p.me && p.me !== it.id){ const old = p.me; if(!d.items.some(x => x.id === old)){ d.items.forEach(x => { if(x.mg === old) x.mg = it.id; }); (d.zones || []).forEach(z => { if(z.mg === old) z.mg = it.id; }); p.me = it.id; } else { delete p.sg; delete p.at; delete p.me; } }
    if(p.sg !== _dmSg(it)){ const R = dmFill(d, it); if(R){ R.news.forEach(x => ids.push(x.id)); ids.push(it.id); if(R.lost && _dwE && _dwE.d === d) toast(`${R.lost} rack${R.lost === 1 ? "" : "s"} with equipment left the drawing: Undo brings ${R.lost === 1 ? "it" : "them"} back`); } }
    else if(p.at && (p.at[0] !== (Number(it.x) || 0) || p.at[1] !== (Number(it.y) || 0) || p.at[2] !== (Number(it.a) || 0))) ids.push(...dmMove(d, it));
  });
  return ids.length ? ids : null;
}
{ const f0 = dwEdRenderContent; dwEdRenderContent = window.dwEdRenderContent = function(){ if(_dwE) dmSync(_dwE.d); return f0.apply(this, arguments); }; }
{ const f0 = dwEdChanged; dwEdChanged = window.dwEdChanged = function(){ if(_dwE) dmSync(_dwE.d); return f0.apply(this, arguments); }; }
{ const f0 = _dwMovePaint; _dwMovePaint = function(ids){ const n = _dwE ? dmSync(_dwE.d) : null; if(n && ids && ids.add) n.forEach(x => ids.add(x)); return f0.apply(this, [ids]); }; }
{ const f0 = dwDeleteSel; dwDeleteSel = window.dwDeleteSel = function(){
  const E = _dwE, it = E && E.canEdit && E.sel && E.sel.t === "item" ? E.d.items.find(x => x.id === E.sel.id) : null; if(!it || it.k !== "dc_mod") return f0.apply(this, arguments);
  const L = dmParts(E.d, it), id = it.id, r = f0.apply(this, arguments); if(E.d.items.some(x => x.id === id)) return r; dmDrop(E.d, L); E.d.zones = (E.d.zones || []).filter(z => z.mg !== id); dwEdChanged(); dwEdPanel(); dwEdHint(`Deleted with its ${L.length} cabinet${L.length === 1 ? "" : "s"} — Undo brings it back`, 3000); return r;
}; }
// The cooling inside a cabinet or in its racks counts for the room
function dmIn(it){ const y = dmLay(it), c = y.c, t = Number((it.p || {}).ckw); if(c.C && c.C.rack) return Array.from({length:c.nc}, () => c.C.kw); if(c.C && !(t > 0)) return []; const v = t > 0 ? t : y.M.cin || 0; return v > 0 ? [v] : []; }
{ const f0 = dwMepDc; dwMepDc = window.dwMepDc = function(d){ const V = (d && d.items || []).filter(x => x.k === "dc_mod").flatMap(it => dmIn(it).map((kw, i) => ({id:it.id + "~" + i, k:"dc_crac", tag:`${it.tag || "MDC"} inside${dmIn(it).length > 1 ? " " + (i + 1) : ""}`, x:it.x, y:it.y, a:it.a, mg:it.id, p:{kw}}))); const R = V.length ? f0(Object.assign({}, d, {items:d.items.concat(V)})) : f0(d), un = R && R.warn && R.warn.length ? (d.items || []).filter(x => x.k === "dc_mod" && !dmModel(x).ck && !dmIn(x).length) : [];
  if(un.length){ const n = `The cooling inside ${un.map(x => x.tag || "the modular data centre").join(", ")} is not in the maker's sheet: type it in its panel`; R.warn = R.warn.filter(w => !/^(No cooling units|Cooling |No N\+1)/.test(w)).concat(n); } return R; }; }
// A model chosen for a room: what its maker allows goes before what the room had
function dmPicked(o){ const M = DM_M[o.mo]; delete o.mf; delete o.mk; delete o.mn; if(!M) return; o.nc = ""; const top = Math.min(M.kwr || 1e9, M.max === 1 && M.kw || 1e9); if(M.d.kw && !(Number(o.kw) > 0)) o.kw = M.d.kw; if(Number(o.kw) > top) o.kw = top; if(!M.cd.includes(Number(o.rd))) o.rd = M.cd[0]; if(M.ai && !o.cont) o.cont = "cold"; o.ru = M.u === 47 ? 47 : 42; if(!M.nw) o.net = 0; }

// ── On the plan ─────────────────────────────────────────────────────────────
{ const f0 = dwMdPrims; dwMdPrims = window.dwMdPrims = function(it, d, o, col, out){
  if(!it || it.k !== "dc_mod") return f0(it, d, o, col, out); const u = dwUpm(d); if(!(u > 0)) return false;
  const y = dmLay(it), XY = dmXY(it, u), M = y.M, fr = "#37424C", P = L => L.flatMap(q => XY(q[0], q[1])), rc = (a, b, c, e) => P([[a, b], [c, b], [c, e], [a, e]]), box = (a, b, c, e, st) => out.push(Object.assign({t:"p", pts:rc(a, b, c, e), z:true, st:fr, lw:0.25}, st)), ln = (a, b, c, e, st) => out.push(Object.assign({t:"p", pts:P([[a, b], [c, e]]), z:false, st:fr, lw:0.25}, st)), hl = y.L / 2, hw = y.W / 2;
  if(M.t === "box"){ const w = 90; box(-hl, -hw, hl, hw, {fi:"#E3E8EC", lw:0.5}); box(-hl + w, -hw + w, hl - w, hw - w, {fi:"#FFFFFF", lw:0.2}); }
  else box(-hl, -hw, hl, hw, {fi:y.ai ? (y.ai.hot ? "#FCE9E4" : "#E6F2FB") : "#EEF1F4", lw:0.5});
  // what is not a cabinet of its own: the service part of a row, a blank panel
  y.rows.forEach(r => r.cells.forEach(q => { if(q.r !== "svc" && q.r !== "gap") return; box(q.x - q.w / 2, r.y - y.c.cd / 2, q.x + q.w / 2, r.y + y.c.cd / 2, {fi:"#D5DBE1", lw:0.2}); if(q.r === "svc") ln(q.x - q.w / 2, r.y - y.c.cd / 2, q.x + q.w / 2, r.y + y.c.cd / 2, {lw:0.12}); }));
  // the doors: at both ends of the aisle, in front of closed cabinets, in the end of a container
  if(y.ai && !y.ai.in) [-1, 1].forEach(s => { const x = s * hl, m = (y.ai.y0 + y.ai.y1) / 2, h = (y.ai.y1 - y.ai.y0) / 2; [-1, 1].forEach(k => { ln(x, m + k * h, x + s * h, m + k * h, {lw:0.3}); const A = []; for(let i = 0; i <= 8; i++){ const t = i / 8 * Math.PI / 2; A.push([x + s * h * Math.cos(t), m + k * h - k * h * Math.sin(t)]); } out.push({t:"p", pts:P(A), z:false, st:fr, lw:0.12}); }); });
  if(y.c.sf) y.rows[0].cells.forEach(q => { if(q.r === "gap") return; const e = y.rows[0].y + y.c.cd / 2; ln(q.x - q.w / 2, e, q.x - q.w / 2, hw, {lw:0.12}); }); if(!y.ai && y.c.sb) y.rows[0].cells.forEach(q => { ln(q.x - q.w / 2, -hw, q.x - q.w / 2, -hw + y.c.sb, {lw:0.12}); });
  if(M.t === "box"){ const w = Math.min(1000, y.W * 0.4), m = y.ai ? (y.ai.y0 + y.ai.y1) / 2 : 0, a = Math.max(-hw + 90, Math.min(hw - 90 - w, m - w / 2)); box(-hl, a, -hl + 90, a + w, {fi:"#FFFFFF", lw:0.15}); ln(-hl, a, -hl - w, a, {lw:0.3}); const A = []; for(let i = 0; i <= 8; i++){ const t = i / 8 * Math.PI / 2; A.push([-hl - w * Math.cos(t), a + w * Math.sin(t)]); } out.push({t:"p", pts:P(A), z:false, st:fr, lw:0.12}); }
  if(o && o.label === false) return true;
  // its name in the aisle, or beside it
  const th = dwTxtH(d), a = (((Number(it.a) || 0) % 180) + 180) % 180, up = a > 90.5 ? a - 180 : a, s = `${it.tag || ""}  ${dmName(M)}`.trim(), wd = s.length * th * 0.6, in_ = y.ai && (y.ai.y1 - y.ai.y0) / 1000 * u > th * 2.6 && (y.ai.x1 - y.ai.x0) / 1000 * u > wd, c = in_ ? XY((y.ai.x0 + y.ai.x1) / 2, (y.ai.y0 + y.ai.y1) / 2) : XY(0, -hw - (th * 1.1) / u * 1000);
  out.push({t:"x", s, x:c[0], y:c[1], h:th, r:up, al:"c", va:"m", co:col || fr, b:true, h2:1}); return true;
}; }

// ── Its panel ───────────────────────────────────────────────────────────────
function dmOpts(cur, room){ const G = new Map(); Object.keys(DM_M).forEach(k => { if(room && DM_M[k].t === "box") return; const b = DM_M[k].br; if(!G.has(b)) G.set(b, []); G.get(b).push(k); }); return [...G.entries()].map(([b, L]) => `<optgroup label="${_dwEsc(b)}">${L.map(k => `<option value="${k}" ${k === cur ? "selected" : ""}>${_dwEsc(DM_M[k].nm)}</option>`).join("")}</optgroup>`).join(""); }
function dmSpec(M){ return M.f.length ? `<dl class="rd-t">${M.f.map(q => `<div><dt>${_dwEsc(q[0])}</dt><dd><b>${_dwEsc(q[1])}</b></dd></div>`).join("")}</dl><div class="dw-note">From: ${_dwEsc(M.src)}. What it does not say is not shown. Check the maker's current sheet before you order.</div>` : `<div class="dw-note">Every size here is yours: type them from the maker's sheet.</div>`; }
function dmHTML(it){
  const y = dmLay(it), c = y.c, M = y.M, p = it.p || {}, ed = _dwE && _dwE.canEdit, no = ed ? "" : "disabled", F = (f, lb, v, ph, cls) => _dwFld(lb, `<input type="number" inputmode="decimal" step="any" min="0" value="${_dwEsc(v == null ? "" : v)}" placeholder="${_dwEsc(ph == null ? "" : ph)}" ${ed ? `onchange="dwSetP('p.${f}',this.value,1,1)"` : "disabled"}>`, cls), S = (f, lb, v, L, cls) => _dwFld(lb, _dwSel("p." + f, v, L, true), cls), g = v => dwRound(v / 1000, 2);
  const n = [], row = M.t === "row" || M.t === "dual";
  if(M.cf) n.push(S("cf", "Size", c.f.id, M.cf.map(q => [q.id, q.lb]), "w")); if(M.max !== 1) n.push(F("nr", "Racks for IT", p.nr, c.f && c.f.n || M.d.n)); if(M.t !== "cab" && (M.nw || row)) n.push(F("nn", "Network racks", p.nn, M.d.nn || 0)); n.push(F("kw", "Design load of a rack (kW)", p.kw, c.kw || 0));
  if(M.cd.length > 1) n.push(S("cd", "Depth of the cabinets", c.cd, M.cd.map(q => [q, `${q} mm`]))); if(M.Hh) n.push(S("hh", "Height of the cabinets", c.hh ? "1" : "", [["", `2000 mm, ${M.u}U`], ["1", `2200 mm, ${M.uh}U`]])); if(M.ai) n.push(S("ct", "Closed aisle", c.hot ? "hot" : "", [["", "Cold aisle"], ["hot", "Hot aisle"]])); if(M.own) n.push(F("cd", "Depth of a cabinet (mm)", p.cd, c.cd), F("ai", "Width of the aisle (mm)", p.ai, c.ai), F("mh", "Height (mm)", p.mh, c.H));
  const k = []; if(M.ck) k.push(Object.keys(M.ck).length > 1 ? S("ck", "Cooling unit", c.C.id, Object.keys(M.ck).map(q => [q, M.ck[q].lb])) : _dwFld("Cooling unit", `<input type="text" value="${_dwEsc(c.C.lb)}" disabled>`), F("nc", "How many", p.nc, c.nc)); if(M.own) k.push(F("okw", "Cooling of one (kW)", p.okw, "")); if(!M.ck) k.push(F("ckw", "Cooling inside it (kW)", p.ckw, M.cin || "", "w"));
  const w = []; if(M.ups){ w.push(F("nu", M.ups.lb || "UPS cabinets", p.nu, c.nu)); if(c.nu){ w.push(F("kva", "Rating of one (kVA)", p.kva, c.kva || "")); if(!M.ups.W) w.push(F("uw", "Width of one (mm)", p.uw, "")); } } if(M.bat) w.push(F("nb", "Battery cabinets", p.nb, c.nb));
  const cabs = _dwE ? dmParts(_dwE.d, it).length : 0;
  return `<div class="dw-sec"><div class="dw-sh">Modular data centre</div><div class="dw-grid2"><label class="dw-f w"><span>Maker and model</span><select ${ed ? `onchange="dmPick(this.value)"` : "disabled"}>${dmOpts(p.mo || DM_DEF)}</select></label>${n.join("")}</div>
    <div class="dw-kv"><div><span>Length × width</span><b>${g(y.L)} × ${g(y.W)} m</b></div><div><span>Height</span><b>${g(y.H)} m</b></div><div><span>Racks</span><b>${y.kwIt ? dwRound(y.kwIt, 1) + " kW" : "—"}</b></div><div><span>Cooling</span><b>${y.lay || y.cool ? dwRound(y.cool, 1) + " kW" : dmIn(it).length ? dmIn(it).reduce((a, b) => a + b, 0) + " kW" : "—"}</b></div></div>
    ${y.warn.length ? `<div class="dcp-miss">${y.warn.map(_dwEsc).join("<br>")}</div>` : ""}</div>
    ${k.length || w.length ? `<div class="dw-sec"><div class="dw-sh">Cooling and power in it</div><div class="dw-grid2">${k.concat(w).join("")}</div>${M.ups && c.nu && !c.uw ? `<div class="dw-note">The document does not give the width of its UPS cabinet: 600 mm is kept free for it until you type it.</div>` : ""}${M.ups && !c.nu ? `<div class="dw-note">Without a UPS of its own it is fed from the power room: ⋯ › Feeds of the racks.</div>` : ""}</div>` : ""}
    <div class="dw-sec"><div class="dw-sh">Its cabinets</div><div class="dw-note">${cabs ? `${cabs} cabinet${cabs === 1 ? "" : "s"} on the drawing. Tap one to fill it or to choose its feeds; move or turn the module and they go along.` : dwUpm(_dwE.d) ? "None on the drawing." : "Set the drawing's scale and its cabinets appear."}</div><div class="dw-tgs"><label class="dw-tg"><input type="checkbox" ${dmOpen(it) ? "checked" : ""} ${ed ? `onchange="dwSetP('p.op',this.checked?1:-1,0,1)"` : "disabled"}><span>Open in 3D<em>without its roof${M.t === "box" ? " and one side" : ""}, to look in</em></span></label></div>${ed ? `<button type="button" class="btn btn-sm btn-secondary" onclick="dmAgain()">Put its cabinets back in place</button>` : ""}</div>
    <details class="dcp-p"><summary><b>What the maker's sheet says</b><em>${_dwEsc(M.br)}</em></summary>${dmSpec(M)}</details>`;
}
function dmOpen(it){ const v = Number((it.p || {}).op) || 0; return v ? v > 0 : dmModel(it).t === "box"; }
{ const f0 = dwMdHTML; dwMdHTML = window.dwMdHTML = function(it){ return it && it.k === "dc_mod" ? dmHTML(it) : f0(it); }; }
// Another model: what was typed for the first one does not hold for it, but for the load of a rack
window.dmPick = function(k){ const E = _dwE, it = _dwSelObj(); if(!E || !E.canEdit || !it || it.k !== "dc_mod" || !DM_M[k]) return; dwEdBegin(); const p = it.p || {}; it.p = {mo:k, sg:"", me:p.me, at:p.at, op:p.op}; if(p.kw != null) it.p.kw = p.kw; if(p.fed) it.p.fed = p.fed; Object.keys(it.p).forEach(q => { if(it.p[q] === undefined) delete it.p[q]; }); dwEdChanged(); dwEdPanel(); };
window.dmAgain = function(){ const E = _dwE, it = _dwSelObj(); if(!E || !E.canEdit || !it || it.k !== "dc_mod") return; dwEdBegin(); delete it.p.sg; dwEdChanged(); dwEdPanel(); saveToast("Its cabinets stand in their places ✓"); };

// ── In a room of the planner (143, 144): r.mo which model ───────────────────
// How the module stands in a room, as the rows of racks in 143 answer it: along or across, as many racks as fit when none were typed
function dmRoomPlan(G, S){
  const M = DM_M[S.mo]; if(!M) return null; const free = 0.8, out = [], want = Number(S.mn) > 0 ? Math.round(Number(S.mn)) : 0, kw = _spN(S.kw, 0, 0, 200);
  const mk = n => { const p = {mo:S.mo, nr:n, kw, nu:0, nb:0}; if(S.mf) p.cf = S.mf; if(M.nw || M.t === "row" || M.t === "dual") p.nn = Math.max(0, Math.round(Number(S.net) || 0)) * (M.t === "dual" ? 2 : 1); if(M.cd.includes(Number(S.rd))) p.cd = Number(S.rd); if(S.cont === "hot" && M.ai) p.ct = "hot"; if(Number(S.ru) === 47 && M.Hh) p.hh = "1"; if(M.ck){ p.ck = M.ck[S.mk] ? S.mk : (M.d.ck || Object.keys(M.ck)[0]); const c = M.ck[p.ck]; p.nc = Number(S.nc) > 0 ? Math.round(Number(S.nc)) : c.kw && kw ? Math.min(24, Math.ceil(n * kw / c.kw - 1e-9) + (S.n1 !== 0 ? 1 : 0)) : M.d.nc || 0; } return p; };
  (S.dir === "x" || S.dir === "y" ? [S.dir] : ["y", "x"]).forEach(dir => {
    const B = dir === "y" ? G.w : G.h, L = dir === "y" ? G.h : G.w, T = q => dir === "y" ? [q[0] - G.R[0], q[1] - G.R[1], q[2] - G.R[0], q[3] - G.R[1]] : [q[1] - G.R[1], q[0] - G.R[0], q[3] - G.R[1], q[2] - G.R[0]], obs = G.obs.concat(G.ways || [], G.cols).map(T), closed = M.t !== "dual" && !M.ai;
    for(let n = want || (M.own ? 40 : M.max); n >= 1; n--){
      const it = {k:"dc_mod", x:0, y:0, a:0, p:mk(n)}, y = dmLay(it), l = y.L / 1000, w = y.W / 1000, sideB = M.t === "box" ? 0.1 : free, endL = M.t === "box" ? 0.1 : y.ai ? 0.95 : 0.5, front = closed && M.t !== "box" ? 1.0 : 0; if(w + sideB + (closed ? front : sideB) > B + 1e-6 || l + 2 * endL - (y.ai ? 0 : 0.2) > L + 1e-6){ if(want) break; continue; }
      // the middle first, then slid along and across until nothing is in the way
      let hit = null; const c0 = B / 2, sl = L / 2 - l / 2 - endL, sw = B / 2 - w / 2 - (closed ? 0.4 : sideB); for(let i = 0; i <= 12 && !hit; i++) for(const f of i ? [1, -1] : [1]){ for(let j = 0; j <= 6 && !hit; j++) for(const h of j ? [1, -1] : [1]){ const cl = L / 2 + f * sl * i / 12, cb = c0 + h * Math.max(0, sw) * j / 6, b = [cb - w / 2, cl - l / 2, cb + w / 2, cl + l / 2]; if(sl < -1e-6 || b[0] < sideB - 1e-6 && M.t !== "box" || obs.some(q => _spHit(b, q))) continue; hit = {cb, cl}; } if(hit) break; }
      if(!hit){ if(want) break; continue; } const a = dir === "y" ? 90 : 0, flip = !closed ? a : dir === "y" ? (hit.cb < B / 2 - 0.01 ? 270 : 90) : hit.cb > B / 2 + 0.01 ? 180 : 0;      // closed cabinets open to the side with more room
      it.x = dir === "y" ? G.R[0] + hit.cb : G.R[0] + hit.cl; it.y = dir === "y" ? G.R[1] + hit.cl : G.R[1] + hit.cb; it.a = flip; out.push({dir, it, y, n, sc:n + (dir === "y" ? 0.1 : 0)}); break;
    }
  });
  out.sort((p, q) => q.sc - p.sc); const H = out[0]; if(!H) return null; const y = H.y, XY = dmXY(H.it, 1), P = {dir:H.dir, nR:y.rows.length, racks:[], cools:[], cold:[], hot:[], rows:[], lost:0, mod:H.it, lay:y}, box = (a, b, c, e) => { const p = XY(a, b), q = XY(c, e); return [Math.min(p[0], q[0]), Math.min(p[1], q[1]), Math.max(p[0], q[0]), Math.max(p[1], q[1])]; };
  y.rows.forEach((r, k) => { const s = Math.cos((H.it.a + (H.dir === "y" ? 90 * r.s : 90 * r.s - 90)) * Math.PI / 180) > 0 ? 1 : -1; P.rows.push({s, box:box(r.x0, r.y - y.c.cd / 2, r.x1, r.y + y.c.cd / 2)}); r.cells.forEach(q => { const p = XY(q.x, q.y), a = (((H.it.a + 90 * q.s) % 360) + 360) % 360; if(q.r === "it" || q.r === "net") P.racks.push({x:p[0], y:p[1], a, row:k, r:q.r, q}); else if(q.r === "cool") P.cools.push({x:p[0], y:p[1], a, row:k, q}); }); }); P.racks.sort((p, q) => (p.r === "net") - (q.r === "net") || p.q.i - q.q.i); P.cools.sort((p, q) => p.q.i - q.q.i);      // in the order of their numbers, as dmFill counts them
  if(y.ai) (y.c.hot ? P.hot : P.cold).push(box(y.ai.x0, y.ai.y0, y.ai.x1, y.ai.y1)); P.cu = P.cools.length ? {id:y.c.C.W > 400 ? "ir600" : "ir300", kw:y.c.C.kw} : null; P.N = P.racks.length; P.kw = y.c.n * y.c.kw; P.ck = y.cool || dmIn(H.it).reduce((a, b) => a + b, 0); P.need = P.cools.length; return P;
}
{ const f0 = spRackPlan; spRackPlan = window.spRackPlan = function(G, S){ return DM_M[S.mo] ? dmRoomPlan(G, S) : f0(G, S); }; }
{ const f0 = spFitDc; spFitDc = window.spFitDc = function(B, G, S, X){
  const M = DM_M[S.mo]; if(!M) return f0(B, G, S, X); const d = B.d, z0 = new Set((d.zones || []).map(z => z.id)), I = f0(B, G, Object.assign({}, S, {cont:S.cont === "hot" ? "hot" : "cold", cool:"row", ru:S.ru, net:0}), X), P = I.plan; if(!P || !P.mod){ const y = dmLay({p:{mo:S.mo, cf:S.mf, nr:Number(S.mn) || (M.cf ? "" : M.min || 1), nn:0, nu:0, nb:0, nc:M.ck && !M.cf ? 1 : ""}}), i = B.miss.findIndex(q => q[0] === G.r.nm && /^racks: the room/.test(q[1])), m = [G.r.nm, `${dmName(M)}, which needs ${dwRound(y.L / 1000 + (y.ai ? 1.9 : 1), 1)} × ${dwRound(y.W / 1000 + (y.ai ? 1.6 : 1.8), 1)} m free`]; if(i >= 0) B.miss[i] = m; else B.miss.push(m); return I; }
  const q = P.mod, it = B.add("dc_mod", q.x, q.y, q.a, q.p, `MDC-${B.lv}-${String(X.no).padStart(2, "0")}`), c = P.lay.c; P.racks.forEach((s, i) => { const x = I.racks[i]; if(!x) return; x.mg = it.id; x.mr = s.r; x.p.w = s.q.w; x.p.d = s.q.d; x.p.u = c.u; if(s.r === "net"){ x.p.net = 1; ["kw", "pdua", "pdub", "ph"].forEach(k => { delete x.p[k]; }); x.p.eq = spNetEq(c.u, Math.ceil(c.n / Math.max(1, c.nn))); } });
  const nets = I.racks.filter(x => x.mr === "net"); I.racks.filter(x => x.mr === "it").forEach((x, i) => { if(nets.length){ x.p.up = nets[i % nets.length].tag; x.p.upc = "cat6a"; } }); P.cools.forEach((s, i) => { const x = I.cools[i]; if(!x) return; x.mg = it.id; x.mr = "cool"; Object.assign(x.p, {sz:"c", szo:P.cu.id, mw:s.q.w, md:s.q.d, mh:c.hc, noclr:true}); });
  const z = (d.zones || []).find(z => !z0.has(z.id) && (z.t === "cold" || z.t === "hot")); if(z){ z.mg = it.id; if(P.lay.ai && P.lay.ai.in) delete z.cont; } it.p.sg = _dmSg(it); it.p.me = it.id; it.p.at = [it.x, it.y, Number(it.a) || 0]; it.p.kw0 = c.kw; d.items = [it].concat(d.items.filter(x => x !== it)); I.mod = it; I.kw = P.kw; P.lay.warn.forEach(w => B.miss.push([G.r.nm, "!" + w])); return I;
}; }
// The card of a room: rows of racks as before, or one of these
function dmCard(r){
  const M = DM_M[r.mo], y = M ? dmLay({p:{mo:r.mo, cf:r.mf}}) : null; return `<label class="dw-f w"><span>The racks stand</span><select onchange="spPick('mo',this.value,1)"><option value="">In rows of single racks</option>${dmOpts(r.mo || "", 1)}</select></label>${M ? `<div class="dw-grid2" style="margin-top:8px">${M.cf ? _spSel(r, "mf", "Size", M.cf.map(q => [q.id, q.lb]), "w") : ""}${M.max === 1 ? "" : _spIn(r, "mn", "Racks for IT", "As many as fit")}${_spIn(r, "kw", "Design load of a rack", "0", "kW")}${M.nw || M.t === "row" || M.t === "dual" ? _spIn(r, "net", M.t === "dual" ? "Network racks in a row" : "Network racks", "0") : ""}
    ${M.cd.length > 1 ? _spSel(r, "rd", "Depth of the cabinets", M.cd.map(q => [q, q + " mm"])) : ""}${M.Hh ? _spSel(r, "ru", "Height of the cabinets", [[42, "2000 mm, 42U"], [47, "2200 mm, 47U"]]) : ""}${M.ai ? _spSel(r, "cont", "Closed aisle", [["cold", "Cold aisle"], ["hot", "Hot aisle"]]) : ""}${M.ck ? (Object.keys(M.ck).length > 1 ? _spSel(r, "mk", "Cooling unit", Object.keys(M.ck).map(k => [k, M.ck[k].lb])) : "") + _spIn(r, "nc", "Cooling units", "Automatic") : ""}${_spSel(r, "dir", "It stands", [["", "The way that takes more"], ["y", "From front to back"], ["x", "Along the front"]])}</div><details class="dcp-p"><summary><b>What the maker's sheet says</b><em>${_spEsc(M.br)}</em></summary>${dmSpec(M)}</details>` : ""}`; void y;
}

// ── In 3D ───────────────────────────────────────────────────────────────────
function _dmGlass(K, c, op){ return K.gl ? K.gl(c, op, "Glass") : K.M(c, {op}); }
// A leaf of glass in its frame: across y (ax "y") or along x
function _dmLeaf(K, g, ax, x, y, z, w, h, fr, o){
  o = o || {}; const t = 0.045, f = 0.05, B = (a, zz, l, hh, c, dt) => ax === "y" ? K.box(g, x, y + a, zz, dt || t, l, hh, c) : K.box(g, x + a, y, zz, l, dt || t, hh, c);
  B(-w / 2 + f / 2, z, f, h, fr); B(w / 2 - f / 2, z, f, h, fr); B(0, z, w - 2 * f, f * (o.kick || 1.6), fr); B(0, z + h - f, w - 2 * f, f, fr); const m = B(0, z + f, w - 2 * f, h - 2 * f, _dmGlass(K, "#A9C3D1", 0.24), 0.012); if(m) m.castShadow = false;
  if(o.hd){ const a = o.hd * (w / 2 - 0.1), s = o.out || 1; [z + h * 0.36, z + h * 0.62].forEach(q => { ax === "y" ? K.box(g, x + s * 0.045, y + a, q, 0.05, 0.016, 0.016, "steel") : K.box(g, x + a, y + s * 0.045, q, 0.016, 0.05, 0.016, "steel"); }); const q = z + h * 0.36; ax === "y" ? K.box(g, x + s * 0.07, y + a, q - 0.03, 0.018, 0.022, h * 0.26 + 0.076, "steel") : K.box(g, x + a, y + s * 0.07, q - 0.03, 0.022, 0.018, h * 0.26 + 0.076, "steel"); }
}
function _dmHex(K, n){ return K.rl ? n : {anth:"#262B31", steel:"#B9C0C6", alu:"#C3C9CE", galv:"#AEB6BC", rub:"#26292D"}[n] || n; }
function _dw3Dcm(K0, it){
  const T = THREE, g = new T.Group(), K = K0.rl ? K0 : Object.assign({}, K0, {box:(G, x, y, z, a, b, c, m, o) => K0.box(G, x, y, z, a, b, c, typeof m === "string" ? _dmHex(K0, m) : m, o)}), y = dmLay(it), M = y.M, c = y.c, L = y.L / 1000, W = y.W / 1000, H = y.H / 1000, hc = c.hc / 1000, cd = c.cd / 1000, op = dmOpen(it), fr = "#1D2126", dk = "#2A2F36", led = "#7FD3FF", m = v => v / 1000;
  const top = Math.max(hc + 0.08, (c.u || 42) * 0.0445 + 0.2 + 0.02), roof = H > top + 0.05 ? H : top;
  if(M.t === "cab"){
    // one closed cabinet: plinth, sides, roof with its fans, a glass door with the screen in it
    const D = cd + 0.012, w = L + 0.012; K.box(g, 0, 0, 0, w, D, 0.1, "#15181C"); [-1, 1].forEach(s => K.box(g, s * (w / 2 - 0.012), 0, 0.1, 0.024, D - 0.02, H - 0.14, fr)); K.box(g, 0, -D / 2 + 0.012, 0.1, w - 0.05, 0.024, H - 0.14, fr); K.box(g, 0, 0, H - 0.04, w, D, 0.04, fr); [-0.2, 0.2].forEach(s => K.cyl(g, s * w, -D * 0.2, H, 0.09, 0.012, "#0F1215"));
    const uh = m(M.H) - (M.u * 0.04445 + 0.24), z1 = H - 0.05 - Math.max(0.12, Math.min(0.6, uh)); K.box(g, 0, D / 2 - 0.02, z1, w - 0.03, 0.03, H - 0.05 - z1, dk); K.box(g, 0, D / 2 - 0.002, z1 + 0.06, w * 0.42, 0.01, Math.min(0.16, H - 0.12 - z1), "scr" in (K.rl ? DW_RL_F : {}) ? "scr" : "#101820"); K.box(g, 0, D / 2 + 0.005, z1 + 0.1, w * 0.34, 0.004, 0.05, led, {glow:1}); _dmLeaf(K, g, "x", 0, D / 2 + 0.024, 0.11, w - 0.02, z1 - 0.13, fr, {hd:1, out:1, kick:1}); K.box(g, 0, D / 2 + 0.05, z1 - 0.012, w - 0.06, 0.006, 0.008, led, {glow:1}); return g;
  }
  if(M.t === "box"){
    // the container: floor, ribbed steel walls, corner posts, the door in its end, the roof; its near side and roof stay off when it is open
    const wl = "#E8EBEC", t = 0.08; K.box(g, 0, 0, 0.0, L, W, 0.04, "#8F979D"); [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, b]) => K.box(g, a * (L / 2 - 0.09), b * (W / 2 - 0.09), 0.04, 0.18, 0.18, H - 0.04, "#C9CFD3")); const side = s => { K.box(g, 0, s * (W / 2 - t / 2), 0.04, L - 0.36, t * 0.6, H - 0.2, wl); const n = Math.round((L - 0.4) / 0.28); for(let i = 0; i < n; i++) K.box(g, -L / 2 + 0.2 + (L - 0.4) * (i + 0.5) / n, s * (W / 2 - 0.012), 0.14, 0.13, 0.024, H - 0.42, "#DDE2E4"); };
    side(-1); if(!op) side(1); [-1, 1].forEach(s => { K.box(g, 0, s * (W / 2 - 0.05), H - 0.14, L - 0.36, 0.1, 0.14, "#C9CFD3"); K.box(g, 0, s * (W / 2 - 0.05), 0.04, L - 0.36, 0.1, 0.1, "#C9CFD3"); K.box(g, s * (L / 2 - 0.05), 0, H - 0.14, 0.1, W - 0.36, 0.14, "#C9CFD3"); });
    K.box(g, L / 2 - t / 2, 0, 0.04, t * 0.6, W - 0.36, H - 0.18, wl); const dw = Math.min(1.0, W * 0.4), mid = y.ai ? m(y.ai.y0 + y.ai.y1) / 2 : 0, a = Math.max(-W / 2 + 0.09, Math.min(W / 2 - 0.09 - dw, mid - dw / 2)), e = -L / 2 + t / 2, lo = -W / 2 + 0.18, hi = W / 2 - 0.18, dh = Math.min(2.1, H - 0.4); if(a - lo > 0.05) K.box(g, e, (lo + a) / 2, 0.04, t * 0.6, a - lo, H - 0.18, wl); if(hi - a - dw > 0.05) K.box(g, e, (hi + a + dw) / 2, 0.04, t * 0.6, hi - a - dw, H - 0.18, wl); K.box(g, e, a + dw / 2, dh + 0.04, t * 0.6, dw, H - 0.18 - dh, wl);
    K.box(g, e - 0.01, a + dw / 2, 0.06, 0.05, dw - 0.02, dh - 0.04, "#8D979E"); K.box(g, e - 0.05, a + dw - 0.14, 1.0, 0.05, 0.12, 0.03, "steel"); if(!op) K.box(g, 0, 0, H - 0.05, L - 0.1, W - 0.1, 0.05, "#D5DADD"); const n = Math.max(2, Math.round(L / 2.4)); if(y.ai) for(let i = 0; i < n; i++) K.box(g, -L / 2 + L * (i + 0.5) / n, mid, H - 0.17, 1.1, 0.12, 0.03, "#FFFFFF", {glow:1}); return g;
  }
  // a row or two of cabinets: end panels, the channel over them, the lid with its lights
  const x0 = -L / 2, x1 = L / 2, rowY = y.rows.map(r => m(r.y)); y.rows.forEach((r, k) => {
    const yy = rowY[k]; [x0 - 0.012, x1 + 0.012].forEach(x => K.box(g, x, yy, 0, 0.024, cd, top, fr)); if(roof - top > 0.05) K.box(g, 0, yy, top, L + 0.048, cd * 0.96, roof - top, fr); const f = yy + r.f * (cd / 2); if(roof - top > 0.05){ K.box(g, 0, f + r.f * 0.004, top + 0.02, L, 0.012, 0.03, led, {glow:1}); const n = Math.max(1, Math.round(L / 1.2)); for(let i = 1; i < n; i++) K.box(g, x0 + L * i / n, yy + r.f * cd * 0.481, top + 0.06, 0.012, 0.006, roof - top - 0.08, "#0E1114"); }
    r.cells.forEach(q => { if(q.r !== "svc" && q.r !== "gap") return; const w = m(q.w), xx = m(q.x); K.box(g, xx, yy, 0.05, w - 0.006, cd - 0.03, top - 0.06, dk); if(q.r === "svc"){ const e = yy + r.s * (cd / 2); K.box(g, xx, e, 0.12, w - 0.05, 0.014, top * 0.52, "#1A1E22"); K.box(g, xx, e + r.s * 0.004, top * 0.72, w * 0.36, 0.012, 0.2, "#0D151C"); K.box(g, xx, e + r.s * 0.012, top * 0.75, w * 0.3, 0.003, 0.07, led, {glow:1}); const sl = 18; for(let i = 0; i < sl; i++) K.box(g, xx, e + r.s * 0.01, 0.16 + top * 0.48 * i / sl, w - 0.1, 0.006, 0.012, "#0A0C0E"); } });
  });
  if(y.ai){
    const a0 = m(y.ai.y0), a1 = m(y.ai.y1), w = a1 - a0, ym = (a0 + a1) / 2, one = !y.two, dh = Math.min(roof - 0.16, 2.15);
    [x0, x1].forEach((x, i) => { const s = i ? 1 : -1; K.box(g, x, a0 + 0.03, 0, 0.09, 0.06, roof, fr); K.box(g, x, a1 - 0.03, 0, 0.09, 0.06, roof, fr); K.box(g, x, ym, dh, 0.09, w - 0.12, roof - dh, fr); const lw = (w - 0.12) / 2; [-1, 1].forEach(k => _dmLeaf(K, g, "y", x, ym + k * lw / 2, 0.02, lw - 0.006, dh - 0.03, "#30363D", {hd:-k, out:s})); K.box(g, x + s * 0.05, ym, dh + (roof - dh) * 0.5 - 0.02, 0.008, w * 0.5, 0.03, led, {glow:1}); });
    if(one){ const n = Math.max(1, Math.round(L / 1.2)), l = L / n; for(let i = 0; i < n; i++) _dmLeaf(K, g, "x", x0 + l * (i + 0.5), a1 - 0.03, 0, l - 0.01, roof - 0.1, "#30363D", {kick:3}); K.box(g, 0, a1 - 0.03, roof - 0.1, L, 0.07, 0.1, fr); }
    // the lid over the aisle: frames with glass, a line of light on each side
    if(!op){ const n = Math.max(1, Math.round(L / 1.2)), l = L / n; for(let i = 0; i <= n; i++) K.box(g, x0 + l * i, ym, roof - 0.07, 0.05, w, 0.05, fr); for(let i = 0; i < n; i++){ const q = K.box(g, x0 + l * (i + 0.5), ym, roof - 0.045, l - 0.05, w - 0.04, 0.012, _dmGlass(K, "#CFE0EA", 0.22)); if(q) q.castShadow = false; } }
    [a0 + 0.09, a1 - 0.09].forEach((q, i) => { if(one && i) return; K.box(g, 0, q, roof - 0.115, L - 0.2, 0.05, 0.03, "#F4FAFF", {glow:1}); });
  } else {
    // closed cabinets: glass doors over the closed space in front, panels behind
    const r = y.rows[0], f = W / 2, b = -W / 2, hd = top; [[c.sf, f, 1], [c.sb, b, -1]].forEach(([s, e, k]) => { if(!s) return; const q = m(s), yy = e - k * q / 2; [x0 - 0.012, x1 + 0.012].forEach(x => K.box(g, x, yy, 0, 0.024, q, hd, fr)); K.box(g, 0, yy, hd - 0.04, L + 0.048, q, 0.04, fr); K.box(g, 0, yy, 0, L, q, 0.04, "#15181C"); });
    const doors = c.sf ? [f - 0.03, 1] : null; if(doors) r.cells.forEach(q => _dmLeaf(K, g, "x", m(q.x), doors[0], 0.05, m(q.w) - 0.008, hd - 0.1, q.r === "gap" ? dk : "#30363D", {hd:q.r === "gap" ? 0 : 1, out:1, kick:1.2})); if(c.sb) r.cells.forEach(q => { K.box(g, m(q.x), b + 0.02, 0.05, m(q.w) - 0.008, 0.03, hd - 0.1, dk); for(let i = 0; i < 10; i++) K.box(g, m(q.x), b + 0.004, 0.5 + i * 0.05, m(q.w) - 0.16, 0.006, 0.014, "#101317"); });
    if(roof - top <= 0.05) K.box(g, 0, m(r.y), top, L + 0.048, cd, 0.04, fr); if(doors) K.box(g, 0, doors[0] + 0.024, hd - 0.034, L - 0.1, 0.008, 0.012, led, {glow:1});
  }
  return g;
}
{ const f0 = dw3MdItem; dw3MdItem = window.dw3MdItem = function(root, it, X, Y, mat){
  if(!it || it.k !== "dc_mod" || typeof _dw3MdKit !== "function" || typeof THREE === "undefined") return f0(root, it, X, Y, mat); const S = typeof _dw3 !== "undefined" ? _dw3 : null, d = S && S.d; if(!d || !(dwUpm(d) > 0)) return false;
  let g = null; try{ g = _dw3Dcm(_dw3MdKit(mat), it); }catch(e){ console.warn("modular 3d", e); } if(!g) return false; g.position.set(X(Number(it.x) || 0), Y(Number(it.y) || 0), typeof dw3pLift === "function" ? dw3pLift(it, d) : 0); g.rotation.z = (Number(it.a) || 0) * Math.PI / 180; root.add(g); return true;
}; }

Object.assign(window, {DM_M, DM_T, dmModel, dmName, dmCfg, dmLay, dmFill, dmMove, dmSync, dmParts, dmIn, dmRoomPlan, dmPicked, dmHTML, dmCard, dmSpec, dmOpen, dmSum});
