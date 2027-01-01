// ════════════════════════════════════════════════════════════════════════════
//  46 · GAS SUPPRESSION (FM-200 / NOVEC 1230) AND THE MANTRAP (v313)
//  Gas: draw the protected room as an area of kind "Gas-protected room".
//  Its panel works out the volume (the room, plus a raised-floor and a
//  ceiling void when they are protected), the agent needed by the flooding
//  formula of NFPA 2001 and ISO 14520 — W = V / S × C / (100 − C), with S
//  at the lowest room temperature and the altitude factor — the cylinders,
//  the nozzles (one per ~95 m² and per 4.9 m of height) and checks the
//  highest concentration against the agent's NOAEL for a room people use.
//  The pipework is drawn like a cable (DN15–DN80, its own layer F-PROT-PIPE);
//  hangers and elbows are counted from each run. The release panel, cross-
//  zoned detectors (zones A and B), abort and manual release, sounder/beacon,
//  "gas discharge" sign and pressure-relief vent are symbols, and the room
//  lists what it still lacks. Pipe sizes, nozzle orifices and the vent are
//  for the maker's certified hydraulic calculation — the sheet says so.
//  Mantrap: a symbol between two door sets: interlock (only one door open
//  at a time), readers in and out, contacts, an anti-tailgating sensor,
//  status lights, intercom, and the release on a fire alarm. Its interlock
//  schedule prints on its own sheet and goes into Excel.
//  Hooks: the cabling file (45) calls dwGs… where these join in.
// ════════════════════════════════════════════════════════════════════════════

Object.assign(DW_SYS, {
  sup:{lb:"Gas suppression", c:"#C2185B", aci:230, layer:"F-PROT-GAS", asset:"Fire", match:[]}
});
DW_SYS_ORDER.push("sup");
Object.assign(DW_KINDS, {
  sup_cyl:{sys:"sup", lb:"Gas cylinder (FM-200 / Novec 1230)", pre:"CYL", na:1,
    g:[_dwR(-0.5, -0.95, 0.5, 0.95, 2), ["c", 0, -0.95, 0.32, 1], ["t", "G", 0, 0.15, 0.5, "w"]]},
  sup_noz:{sys:"sup", lb:"Discharge nozzle", pre:"NZ", na:1,
    g:[["c", 0, 0, 0.32, 2], ["l", -0.8, 0, -0.45, 0], ["l", 0.45, 0, 0.8, 0], ["l", 0, -0.8, 0, -0.45], ["l", 0, 0.45, 0, 0.8],
       ["l", -0.55, -0.55, -0.3, -0.3], ["l", 0.3, 0.3, 0.55, 0.55], ["l", 0.55, -0.55, 0.3, -0.3], ["l", -0.3, 0.3, -0.55, 0.55]]},
  sup_pnl:{sys:"sup", lb:"Extinguishing release panel", pre:"ERP", w:60,
    g:[_dwR(-1, -0.65, 1, 0.65, 2), ["t", "ERP", 0, 0, 0.42, "w"]]},
  sup_det:{sys:"sup", lb:"Detector (cross-zoned A / B)", pre:"GD",
    g:[["c", 0, 0, 0.62, 1], ["l", -0.44, -0.44, 0.44, 0.44], ["t", "GD", 0, 0, 0.34]]},
  sup_abt:{sys:"sup", lb:"Abort switch (hold)", pre:"ABT", na:1,
    g:[_dwR(-0.65, -0.65, 0.65, 0.65, 3), ["t", "HOLD", 0, 0, 0.28]]},
  sup_mr: {sys:"sup", lb:"Manual release", pre:"MR", na:1,
    g:[_dwR(-0.65, -0.65, 0.65, 0.65, 1), ["c", 0, 0, 0.32, 2]]},
  sup_snd:{sys:"sup", lb:"Sounder / beacon (gas)", pre:"GSB", na:1,
    g:[["p", [0, -0.75, 0.75, 0.6, -0.75, 0.6], 1, 3], ["t", "!", 0, 0.12, 0.5]]},
  sup_sgn:{sys:"sup", lb:"Sign: gas discharged, do not enter", pre:"SGN", na:1,
    g:[_dwR(-1.1, -0.45, 1.1, 0.45, 2), ["t", "GAS", 0, 0, 0.4, "w"]]},
  sup_prv:{sys:"sup", lb:"Pressure relief vent", pre:"PRV", na:1,
    g:[_dwR(-0.8, -0.6, 0.8, 0.6, 1), ["l", -0.8, -0.2, 0.8, -0.2], ["l", -0.8, 0.2, 0.8, 0.2], ["t", "PRV", 0, 0.85, 0.3]]},
  sup_ps: {sys:"sup", lb:"Discharge pressure switch", pre:"PS", na:1,
    g:[["c", 0, 0, 0.55, 1], ["t", "PS", 0, 0, 0.36]]},
  acs_mantrap:{sys:"acs", lb:"Mantrap (interlocked doors)", pre:"MT", na:1,
    g:[_dwR(-1.2, -0.7, 1.2, 0.7, 3), ["l", -0.6, -0.7, -0.6, 0.7], ["l", 0.6, -0.7, 0.6, 0.7], ["t", "MT", 0, 0, 0.42]]},
  ids_atg:{sys:"ids", lb:"Anti-tailgating sensor", pre:"ATG",
    g:[["c", 0, 0, 0.62, 1], ["c", -0.2, 0, 0.14, 2], ["c", 0.2, 0, 0.14, 2], ["t", "2", 0, 0.42, 0.26]]}
});
["sup_cyl", "sup_noz", "sup_abt", "sup_mr", "sup_snd", "sup_sgn", "sup_prv", "sup_ps", "acs_mantrap"].forEach(k => DW_NO_IP.add(k));
DW_ZONE_KIND.gas = {lb:"Gas-protected room (FM-200 / Novec 1230)", c:"#C2185B", fill:0.94};

// Agent pipe: schedule 40 seamless steel (ASTM A106 B), threaded up to DN50.
const DW_GS_PIPE = [[15, 21.3], [20, 26.7], [25, 33.4], [32, 42.2], [40, 48.3], [50, 60.3], [65, 73.0], [80, 88.9], [100, 114.3]];
DW_GS_PIPE.forEach(([dn, od]) => {
  DW_CABLES["gp" + dn] = {lb:`Agent pipe DN${dn} Sch 40 seamless`, c:"#D32F2F", dash:null, od, pipe:1, dn, lay:"F-PROT-PIPE"};
});
DW_CB_BYSYS.sup = DW_GS_PIPE.map(p => "gp" + p[0]).concat(["fph30", "fph120", "f4c", "fire", "pwr15"]);
DW_CABLE_BY_SYS.sup = "gp25";
DW_CB_BYSYS.acs = DW_CB_BYSYS.acs.concat(["fph30"]);

// Agents: S = k1 + k2·T (m³/kg, T in °C), the design concentration for
// class A surface fires (NFPA 2001 / ISO 14520), NOAEL, fill density used.
const DW_GS_AGENT = {
  hfc227:{lb:"HFC-227ea (FM-200)", k1:0.1269, k2:0.000513, dc:7.0, noael:9.0, fd:1.0, lo:0.5, hi:1.15, sh:"FM-200", std:"ISO 14520-9, NFPA 2001"},
  fk5112:{lb:"FK-5-1-12 (Novec 1230)", k1:0.0664, k2:0.0002741, dc:4.2, noael:10.0, fd:1.0, lo:0.4, hi:1.2, sh:"FK-5-1-12", std:"ISO 14520-5, NFPA 2001"}
};
// NFPA 2001 Table A.5.5.3: altitude correction factor by height above sea level (m)
const DW_GS_ALT = [[0, 1.00], [305, 0.96], [610, 0.93], [914, 0.89], [1219, 0.86], [1524, 0.82], [1829, 0.78], [2134, 0.75], [2438, 0.72], [2743, 0.69], [3048, 0.66]];
const DW_GS_CYL = [4.5, 8, 16, 32, 52, 106, 147, 180, 343];
// v368: cylinders as their makers' sheets give them: [litres, diameter, height to the outlet (mm), empty weight (kg), least and most fill (kg)].
// Hygood FM-200 container sheet; Kidde IV.1.01.01 (FM-200); Viking 010419 (FM-200) and 010619 (Novec 1230); Honeywell FK-5-1-12 25 bar.
// Until v367 cylinders were worked out full to 1.15 or 1.2 kg/L, more than most of these may hold: now 1.0, which all of them take.
const DW_GS_MK = {
  hyg:{lb:"Hygood", hfc227:{lo:0.5, hi:1, L:[[4.5, 178, 280, 7.7], [8, 254, 304, 14.8], [16, 254, 502, 18.4], [32, 254, 833, 26.1], [40, 227, 1352, 52.2], [52, 406, 596, 49.1], [67.5, 265, 1526, 81.6], [80, 276, 1685, 95.3], [106, 406, 1021, 71.8], [147, 406, 1354, 89.9], [180, 406, 1634, 105.8], [343, 610, 1466, 207]]}},
  kid:{lb:"Kidde", hfc227:{lo:0.63, hi:1.121, L:[[8, 178, 568, 9.5, 5.5, 9.5], [15, 178, 826, 14.5, 10, 17], [27, 273, 711, 23.6, 18, 30.5], [44, 273, 984, 34.9, 28.5, 49], [61, 508, 600, 68, 39.5, 68], [88, 508, 733, 70.3, 56.5, 98], [153, 508, 1080, 102.1, 98.5, 171.5], [267, 610, 1286, 174.6, 171.5, 299], [423, 610, 1778, 249.5, 271.5, 474]]}},
  vik:{lb:"Viking", hfc227:{lo:0.5, hi:1.14, L:[[22], [52], [106], [147], [180]]}, fk5112:{lo:0.4, hi:1.2, L:[[22], [52], [106], [147], [180]]}},
  hon:{lb:"Honeywell", fk5112:{lo:0.48, hi:1.12, L:[[34, 232, 1118, 0, 16.4, 38.1], [80, 267, 1842, 0, 38.5, 89.7], [120, 356, 1642, 0, 57.7, 134.6], [140, 356, 1867, 0, 67.3, 157]]}}
};
const DW_GS_BY = {"":"Worked out here", study:"My design study", client:"The customer's request"};
// The maker chosen for a room, or any maker: {lb, lo, hi, L}
function dwGsMk(z, ag){ const k = z && DW_GS_MK[z.mkr] && DW_GS_MK[z.mkr][ag] ? z.mkr : "", A = DW_GS_AGENT[ag], M = k && DW_GS_MK[k][ag]; return k ? {k, lb:DW_GS_MK[k].lb, lo:M.lo, hi:M.hi, L:M.L.map(q => q[0]), row:v => M.L.find(q => q[0] === v)} : {k:"", lb:"the standard", lo:A.lo, hi:A.hi, L:DW_GS_CYL, row:() => null}; }
// The body of a cylinder of so many litres: from a sheet, else worked out from the volume. Millimetres, the head on top included
function dwGsBody(v, M){
  const own = M && M.k && M.row(v), q = own && own[1] ? own : DW_GS_MK.hyg.hfc227.L.concat(DW_GS_MK.kid.hfc227.L, DW_GS_MK.hon.fk5112.L).find(e => e[0] === v); if(q) return {D:q[1], H:q[2] + 100, kg:q[3] || Math.round(v * 0.62 + 6)};
  const D = v <= 12 ? 254 : v <= 45 ? 232 : v <= 95 ? 270 : v <= 230 ? 406 : 610; return {D, H:Math.round(v * 1e6 / (Math.PI / 4 * D * D) * 1.12 + 190), kg:Math.round(v * 0.62 + 6)};
}
const _dwGsHalf = v => Math.ceil(v * 2 - 1e-6) / 2;      // filled in steps of half a kilogram
function _dwGsL(v){ return String(dwRound(v, 1)); }
// The least and the most one cylinder takes, kg
function dwGsLim(mk, v){ const w = mk.row(v); return {lo:w && w[4] || dwRound(mk.lo * v, 1), hi:w && w[5] || dwRound(mk.hi * v, 1)}; }

function _dwGsN(v, def){ const n = Number(v); return v !== "" && v != null && isFinite(n) ? n : def; }
// v342: a fill density, nozzle area or concentration of 0 (or 100% and more) would
// divide by nothing: the usual value is used instead of an endless number of cylinders
function _dwGsPos(v, def, max){ const n = _dwGsN(v, def); return n > 0 && (max == null || n < max) ? n : def; }
function dwGsAltF(m){
  const a = Math.max(0, Number(m) || 0);
  for(let i = 1; i < DW_GS_ALT.length; i++) if(a <= DW_GS_ALT[i][0]){
    const [x0, y0] = DW_GS_ALT[i - 1], [x1, y1] = DW_GS_ALT[i];
    return y0 + (y1 - y0) * (a - x0) / (x1 - x0);
  }
  return DW_GS_ALT[DW_GS_ALT.length - 1][1];
}
function dwGsAgentOf(z){ return DW_GS_AGENT[z.ag] ? z.ag : "hfc227"; }
function dwGsInRoom(it, z, d){
  const p = it.p || {};
  if(p.gz && dwGsRooms(d).some(r => r.id === p.gz)) return p.gz === z.id;
  if(dwGsRooms(d).length === 1) return true;                // one gas room: every gas symbol is its
  const c = dwItemCenter(it, d);
  return _dwInPoly(c[0], c[1], z.pts || []);
}
// v347: with no height typed in, the drawn room gives it (its ceiling, less the
// raised floor): 3 m was taken for every room, so a 4.2 m data hall was short of
// more than a quarter of its agent. No room drawn there: 3 m, as before.
function dwGsRoomH(z, d){
  try{
    const p = z.pts || [], n = p.length / 2; if(n < 3 || !dwUpm(d) || typeof dwRoomOfPt !== "function") return 3;
    let x = 0, y = 0; for(let i = 0; i < p.length; i += 2){ x += p[i] / n; y += p[i + 1] / n; }
    const r = dwRoomOfPt(d, x, y); if(!r) return Number(d.ch) > 0 ? Number(d.ch) : 3;
    const h = typeof dw3pCeil === "function" ? dw3pCeil(d, x, y) : Number(r.h) || 3, F = typeof dw3pRfAt === "function" ? dw3pRfAt(d, x, y) : null;
    const v = F ? (Number(F.fh) || 600) / 1000 : Math.max(0, _dwGsN(z.rf, 0));
    return dwRound(h - v > 1.5 ? h - v : h, 2);
  }catch(e){ return 3; }
}
// Everything about one protected room.
function dwGsCalc(z, d){
  const u = dwUpm(d), ag = dwGsAgentOf(z), A = DW_GS_AGENT[ag];
  const area = u ? _dwArea(z.pts || []) / (u * u) : _dwGsN(z.ar, 0);
  const rh = _dwGsN(z.rh, dwGsRoomH(z, d)), rf = Math.max(0, _dwGsN(z.rf, 0)), cv = Math.max(0, _dwGsN(z.cv, 0));
  const vR = area * rh, vF = area * rf, vC = area * cv, V = vR + vF + vC;
  const C = _dwGsPos(z.dc, A.dc, 100), tmin = _dwGsN(z.tmin, 20), tmax = _dwGsN(z.tmax, 30), alt = _dwGsN(z.alt, 0);
  const S = A.k1 + A.k2 * tmin, Smax = A.k1 + A.k2 * tmax, af = dwGsAltF(alt);
  const W = V > 0 && S > 0 ? V / S * C / (100 - C) * af : 0;
  const mk = dwGsMk(z, ag), fd = _dwGsPos(z.fd, Math.min(A.fd, mk.hi)), litres = W / fd;
  let cyl = z.cyl === "o" ? _dwGsPos(z.cvl, 0) : _dwGsN(z.cyl, 0), need;
  const own = cyl > 0; if(own) need = Math.ceil(litres / cyl - 1e-9);
  else { cyl = mk.L.find(s => s >= litres - 1e-9) || mk.L[mk.L.length - 1]; need = Math.ceil(litres / cyl - 1e-9); }
  if(!(W > 0)) need = 0;
  // v368: the number of cylinders and what each is filled with may be typed, from a study or as the customer asks; what is worked out stays beside it
  const cn = Math.round(_dwGsPos(z.cn, 0)), ncyl = need && cn > 0 ? cn : need, ckS = ncyl ? _dwGsHalf(W / ncyl) : 0, ck = _dwGsPos(z.ck, 0) || ckS;
  const items = (d.items || []).filter(it => /^sup_|^dc_fm200$/.test(it.k) && dwGsInRoom(it, z, d)), cyls = items.filter(it => it.k === "sup_cyl" || it.k === "dc_fm200").map(it => { const v = dwGsVl(it) || cyl, f = _dwGsPos((it.p || {}).fk, 0); return {it, v, kg:f || ck, f, own:!!f || v !== cyl}; });
  // cylinders with a size or a fill of their own, or more of them than needed: the rest of the agent is shared by their size, never past what one may hold
  if(W > 0 && !_dwGsPos(z.ck, 0) && cyls.length && (cyls.length > ncyl || cyls.some(q => q.own))){ const L = cyls.filter(q => !q.f), vf = L.reduce((n, q) => n + q.v, 0), rest = Math.max(0, W - cyls.reduce((n, q) => n + q.f, 0)); L.forEach(q => { const m = dwGsLim(mk, q.v); q.kg = Math.max(_dwGsHalf(m.lo), Math.min(Math.floor(m.hi * 2 + 1e-6) / 2, _dwGsHalf(rest * q.v / vf))); }); }
  const hand = !!(W > 0 && (own || cn > 0 || _dwGsPos(z.ck, 0) || cyls.some(q => q.own))), set = cyls.length ? cyls : Array.from({length:ncyl}, () => ({v:cyl, kg:ck})), kgT = dwRound(set.reduce((a, q) => a + q.kg, 0), 1);
  const at = (w, s) => { const q = V > 0 ? w / af * s / V : 0; return q > 0 ? 100 * q / (1 + q) : 0; };
  // the highest concentration: the agent in the room at its warmest; cs: what the filled cylinders give at the coldest
  const cmax = at(hand ? kgT : W, Smax), cs = at(kgT, S);
  const nca = _dwGsPos(z.nca, 95), tiers = Math.max(1, Math.ceil(rh / 4.88));
  const nR = area > 0 ? Math.ceil(area / nca) * tiers : 0, nF = rf > 0 ? Math.ceil(area / nca) : 0, nC = cv > 0 ? Math.ceil(area / nca) : 0;
  const has = k => items.filter(it => it.k === k).length;
  const det = items.filter(it => it.k === "sup_det"), dA = det.filter(it => (it.p || {}).zn !== "B").length, dB = det.filter(it => (it.p || {}).zn === "B").length;
  const cylDrawn = has("sup_cyl") + has("dc_fm200"), nozDrawn = has("sup_noz");
  // v382: nozzles that are said to be over the false ceiling or under the floor are counted there (155)
  const sp = items.filter(it => it.k === "sup_noz").reduce((o, it) => { const s = typeof ceSp === "function" && (it.p || {}).sp ? ceSp(it) : ""; o[s || "r"]++; return o; }, {r:0, cv:0, fv:0}), bySp = sp.cv + sp.fv > 0;
  const warn = [];
  if(!u && !z.ar) warn.push("Calibrate the drawing (or enter the floor area) to work out the volume.");
  if(z.occ !== false && cmax > A.noael) warn.push(`Up to ${cmax.toFixed(1)}% at ${tmax} °C — over the ${A.noael}% NOAEL for a room people use. Lower the concentration or confirm the room is normally unoccupied.`);
  if(C < A.dc) warn.push(`Design concentration ${C}% is below the ${A.dc}% this agent needs for class A fires.`);
  if(W > 0 && hand && kgT < W * 0.995) warn.push(`${_dwGsL(kgT)} kg is filled, ${_dwGsL(W)} kg is needed for ${C}%: the room reaches ${cs.toFixed(1)}% at ${tmin} \u00B0C.`);
  if(W > 0){ const seen = new Set(); set.forEach(q => { const k = q.v + "|" + q.kg, dn = q.kg / q.v, t = _dwGsL(q.v), {lo, hi} = dwGsLim(mk, q.v), by = mk.k ? mk.lb + "'s sheet" : "the usual limit"; if(seen.has(k)) return; seen.add(k); if(q.kg > hi + 0.01) warn.push(`${_dwGsL(q.kg)} kg in a ${t} L cylinder is ${dn.toFixed(2)} kg/L. By ${by} it holds at most ${_dwGsL(hi)} kg.`); else if(q.kg < lo - 0.01) warn.push(`${_dwGsL(q.kg)} kg in a ${t} L cylinder is too little: at least ${_dwGsL(lo)} kg by ${by}. Take a smaller cylinder.`); }); if(cyls.length > 1 && seen.size > 1) warn.push("Cylinders on one manifold must have the same size and the same fill."); }
  if(cylDrawn && cylDrawn < ncyl && !(cyls.some(q => q.own) && kgT >= W * 0.995)) warn.push(`${cylDrawn} cylinder${cylDrawn === 1 ? "" : "s"} drawn, ${ncyl} ${cn > 0 ? "entered" : "needed"}.`);
  if(bySp) [["r", nR, "in the room"], ["fv", nF, "under the raised floor"], ["cv", nC, "over the false ceiling"]].forEach(([k, n, t]) => { if(sp[k] < n) warn.push(`${sp[k]} nozzle${sp[k] === 1 ? "" : "s"} drawn ${t}, about ${n} needed.`); else if(!n && sp[k]) warn.push(`${sp[k]} nozzle${sp[k] === 1 ? "" : "s"} ${t}, and that space is not counted in the volume: enter its height below.`); });
  else if(nozDrawn < nR + nF + nC) warn.push(`${nozDrawn} nozzle${nozDrawn === 1 ? "" : "s"} drawn, about ${nR + nF + nC} needed (room ${nR}${nF ? ", floor void " + nF : ""}${nC ? ", ceiling void " + nC : ""}).`);
  if(!has("sup_pnl")) warn.push("No release panel for this room.");
  if(dA < 1 || dB < 1) warn.push(`Detection must be cross-zoned: ${dA} in zone A and ${dB} in zone B (at least one of each, spacing per EN 54 / BS 5839-1 at the room's height).`);
  if(!has("sup_abt")) warn.push("No abort switch at the exit door.");
  if(!has("sup_mr")) warn.push("No manual release at the exit door.");
  if(!has("sup_snd")) warn.push("No sounder / beacon inside the room.");
  if(!has("sup_sgn")) warn.push("No \"gas discharged — do not enter\" sign outside the door.");
  if(!has("sup_prv")) warn.push("No pressure relief vent (sized by the maker for the room's leakage).");
  return {z, ag, A, area, rh, rf, cv, vR, vF, vC, V, C, tmin, tmax, alt, S, af, W, fd, nca, litres, cyl, ncyl, need, ck, ckS, kgT, cs, hand, mk, set, cmax, nR, nF, nC, items, dA, dB, cylDrawn, nozDrawn, sp, bySp, warn};
}
// The litres of a drawn cylinder when its own size is chosen; 0: as its room needs
function dwGsVl(it){ const p = it.p || {}; let z = p.sz || ""; if(z === "c" && _dwGsPos(p.vl, 0)) return Number(p.vl); if(z === "c") z = p.szo || ""; const o = z && DW_MODEL.dc_fm200.ops.find(q => q.id === z); return o ? o.L : 0; }
// What stands in the plan, the 3D and the lists for each cylinder: its litres and its fill. Kept beside the drawing, not in it
const _dwGsCalc0 = dwGsCalc, _dwGsAt = new WeakMap(); let _dwGsSy = {d:null, t:0};
function dwGsSync(d, now){
  if(!d || (!now && _dwGsSy.d === d && Date.now() - _dwGsSy.t < 80)) return; _dwGsSy = {d, t:Date.now()}; const I = (d.items || []).filter(it => it.k === "sup_cyl" || it.k === "dc_fm200"); if(!I.length) return; let G = []; try{ G = dwGsRooms(d).map(z => _dwGsCalc0(z, d)).filter(g => g.W > 0); }catch(e){ console.warn("gas", e); }
  I.forEach(it => { const g = G.find(q => q.items.includes(it)) || G.slice().sort((a, b) => b.W - a.W)[0], q = g && g.set.find(e => e.it === it), v = dwGsVl(it); _dwGsAt.set(it, {v:q ? q.v : v || (g ? g.cyl : 0), kg:q ? q.kg : _dwGsPos((it.p || {}).fk, 0) || (g ? g.ck : 0), ag:g ? g.ag : "", mk:g ? g.mk : null}); });
}
// v363: seconds between the second alarm and the gas, 0 to 60 in steps of 5
function dwGsCdn(z){ const n = Number(z.cdn); return z.cdn != null && z.cdn !== "" && n >= 0 && n <= 60 ? Math.round(n / 5) * 5 : 30; }
function dwGsRooms(d){ return (d.zones || []).filter(z => z.t === "gas"); }

// ── Hangers and elbows for agent pipe ───────────────────────────────────────
function dwGsAcc(c, d, put){
  const T = DW_CABLES[c.t] || {};
  if(!T.pipe) return;
  const L = dwCableLen(c, d), dn = T.dn, sp = dn <= 25 ? 2.1 : dn <= 50 ? 3.0 : 3.7;
  if(L.ok) put(`gsh|${dn}`, Math.ceil((L.plan + L.vert) / sp) + 1);
  const bends = Math.max(0, (c.pts || []).length / 2 - 2) + (Number(c.vert) > 0 ? 1 : 0);
  if(bends) put(`gse|${dn}`, bends);
  const ends = [c.from, c.to].map(id => (d.items || []).find(x => x.id === id));
  if(ends.some(it => it && (it.k === "sup_cyl" || it.k === "dc_fm200"))) put(`gsf|${dn}`, 1);
}
const _dwCbAccLbBase = dwCbAccLb;
dwCbAccLb = function(k, d){
  const own = ((d && d.cat) || {})[k];
  if(own && own.lb) return own.lb;
  const p = k.split("|");
  if(p[0] === "gsh") return `Pipe hanger DN${p[1]} (spacing per ASME B31.1)`;
  if(p[0] === "gse") return `Elbow 90° DN${p[1]}, 3000 lb forged`;
  if(p[0] === "gsf") return `Discharge hose and check valve to manifold, DN${p[1]}`;
  return _dwCbAccLbBase(k, d);
};

// ── Mantrap ─────────────────────────────────────────────────────────────────
const DW_MT_ATG = {none:"None", "3d":"3D people-counting sensor (overhead)", floor:"Pressure mat / floor sensor", beam:"Infrared beam array"};
function dwMtOpts(it){
  const p = it.p || {};
  return {da:p.da || "", db:p.db || "", rd:p.rd || "both", atg:DW_MT_ATG[p.atg] ? p.atg : "3d", lt:p.lt !== false, ic:!!p.ic, bg:p.bg !== false,
    fa:p.fa !== false, iz:p.iz || "", ps:p.ps === "secure" ? "secure" : "safe"};
}
function dwMtRows(d){
  const tg = id => { const it = (d.items || []).find(x => x.id === id); return it ? it.tag || "" : ""; };
  const rows = [];
  (d.items || []).filter(it => it.k === "acs_mantrap").forEach(it => {
    const o = dwMtOpts(it), A = tg(o.da) || "Door A", B = tg(o.db) || "Door B";
    rows.push({sec:`${it.tag || "Mantrap"} · ${A} (outer) ⇄ ${B} (inner) · ${o.atg === "none" ? "no anti-tailgating sensor" : DW_MT_ATG[o.atg]}${o.iz ? " · intrusion zone " + o.iz : ""}`});
    rows.push({hd:["STATE", A.toUpperCase(), B.toUpperCase(), "LIGHT " + A.toUpperCase(), "LIGHT " + B.toUpperCase(), "WHAT HAPPENS"]});
    rows.push(["At rest", "Closed, locked", "Closed, locked", o.lt ? "Green" : "—", o.lt ? "Green" : "—", "Either door can be used; the interlock lets only one open at a time."]);
    rows.push(["Entry, step 1", "Unlocks on a valid card", "Held locked", o.lt ? "Green" : "—", o.lt ? "Red" : "—", `Card at the ${A} outside reader. ${B} cannot open until ${A} is closed and locked (door contact).`]);
    rows.push(["Entry, step 2", "Closed, locked", o.rd === "both" ? "Unlocks on a valid card" : "Unlocks once " + A + " is locked", o.lt ? "Red" : "—", o.lt ? "Green" : "—",
      o.atg === "none" ? "No sensor: one person per card is not checked." : `The ${DW_MT_ATG[o.atg].toLowerCase()} confirms one person before ${B} unlocks.`]);
    rows.push(["Exit", "Unlocks after " + B + " is locked", o.rd === "both" ? "Unlocks on a valid card" : "Exit button", "—", "—", "The same interlock the other way round."]);
    if(o.atg !== "none") rows.push(["Two people found", "Released for the way out", "Stays locked", o.lt ? "Green" : "—", o.lt ? "Red flashing" : "—", "Tailgating alarm to the guard station" + (o.iz ? ` (zone ${o.iz})` : "") + (o.ic ? "; intercom opens" : "") + "."]);
    rows.push(["Door held or forced", "Alarm", "Held locked", "Red", "Red", "Door contact alarm; the other door stays locked until it closes."]);
    rows.push(["Fire alarm", o.fa ? "Released" : "Unchanged", o.fa ? "Released" : "Unchanged", o.lt ? "Off" : "—", o.lt ? "Off" : "—", o.fa ? "Both doors release from the fire alarm panel (egress first; check the local fire code)." : "Not linked to the fire alarm — check the fire code for escape routes."]);
    if(o.bg) rows.push(["Emergency break glass", "Released", "Released", "—", "—", "Break glass at each door cuts the lock power and raises an alarm."]);
    rows.push(["Power failure", o.ps === "safe" ? "Released (fail-safe)" : "Locked (fail-secure)", o.ps === "safe" ? "Released (fail-safe)" : "Locked (fail-secure)", "Off", "Off",
      o.ps === "safe" ? "Locks open without power; a UPS keeps the interlock working." : "Fail-secure locks need mechanical egress on the inside."]);
  });
  return {w:[0.15, 0.15, 0.15, 0.1, 0.1, 0.35], rows};
}
function dwMtBoq(it, d, add){
  const o = dwMtOpts(it), lk = id => (d.items || []).some(x => x.id === id && dwKind(x.k) && dwKind(x.k).door);
  const linked = (o.da && lk(o.da) ? 1 : 0) + (o.db && lk(o.db) ? 1 : 0), free = 2 - linked;
  add("mt|ctl|" + ((it.p || {}).m || ""), ["", "Mantrap interlock controller (two doors)", (it.p || {}).m || "", DW_SYS.acs.lb, "No.", 1]);
  if(free){
    add("acs_reader|", ["", DW_KINDS.acs_reader.lb, "", DW_SYS.acs.lb, "No.", free * (o.rd === "both" ? 2 : 1)]);
    add("acs_lock|", ["", DW_KINDS.acs_lock.lb, "", DW_SYS.acs.lb, "No.", free]);
    add("acs_dc|", ["", DW_KINDS.acs_dc.lb, "", DW_SYS.acs.lb, "No.", free]);
    if(o.rd !== "both") add("acs_rex|", ["", DW_KINDS.acs_rex.lb, "", DW_SYS.acs.lb, "No.", free]);
    if(o.bg) add("acs_bg|", ["", DW_KINDS.acs_bg.lb, "", DW_SYS.acs.lb, "No.", free]);
  }
  if(o.lt) add("mt|lt", ["", "Door status light, red / green", "", DW_SYS.acs.lb, "No.", 4]);
  if(o.atg !== "none") add("mt|atg|" + o.atg, ["", "Anti-tailgating sensor: " + DW_MT_ATG[o.atg], "", DW_SYS.acs.lb, "No.", 1]);
  if(o.ic) add("mt|ic", ["", "Intercom station (inside the mantrap)", "", DW_SYS.acs.lb, "No.", 1]);
  if(o.fa) add("mt|fa", ["", "Fire alarm interface relay (door release)", "", DW_SYS.acs.lb, "No.", 1]);
}

// ── Hooks called from 45 ────────────────────────────────────────────────────
function dwGsItemBoq(it, d, add){
  if(it.k === "acs_mantrap"){ dwMtBoq(it, d, add); return true; }
  if(it.k === "sup_cyl" || it.k === "dc_fm200"){ const q = _dwGsAt.get(it) || {}, m = (it.p || {}).m || "", t = q.v ? ` ${_dwGsL(q.v)} L` : "", f = q.kg ? `, filled with ${_dwGsL(q.kg)} kg of ${q.ag ? DW_GS_AGENT[q.ag].lb : "agent"}` : ""; add(`sup_cyl|${q.v}|${q.kg}|${m}`, ["", `Gas cylinder${t}${f}, with valve, bracket and pressure gauge`, m, DW_SYS.sup.lb, "No.", 1]); return true; }
  if(it.k === "sup_noz"){ const deg = (it.p || {}).deg === 180 || (it.p || {}).deg === "180" ? 180 : 360;
    add("sup_noz|" + deg + "|" + ((it.p || {}).m || ""), ["", `Discharge nozzle ${deg}°, orifice by hydraulic calculation`, (it.p || {}).m || "", DW_SYS.sup.lb, "No.", 1]); return true; }
  if(it.k === "sup_det"){ const zn = (it.p || {}).zn === "B" ? "B" : "A";
    add("sup_det|" + zn + "|" + ((it.p || {}).m || ""), ["", `Detector, zone ${zn} (cross-zoned)`, (it.p || {}).m || "", DW_SYS.sup.lb, "No.", 1]); return true; }
  return false;
}
function dwGsBoq(d, add){
  // v347: cylinders drawn outside the rooms are the bank that serves them: the ones worked out for each room were ordered on top
  const rooms = dwGsRooms(d), bank = (d.items || []).some(it => (it.k === "sup_cyl" || it.k === "dc_fm200") && !rooms.some(z => dwGsInRoom(it, z, d)));
  rooms.forEach(z => {
    const G = dwGsCalc(z, d); if(!(G.W > 0)) return;
    const nm = z.lb || "protected room";
    add("gs|agent|" + G.ag + "|" + z.id, ["", `${G.A.lb} agent for ${nm} (${G.C}% design)`, "", DW_SYS.sup.lb, "kg", Math.ceil(G.hand ? G.kgT : Math.max(G.W, G.kgT))]);
    if(!G.cylDrawn && !bank) add(`gs|cyl|${G.cyl}|${G.ck}`, ["", `Agent cylinder ${G.cyl} L, filled with ${_dwGsL(G.ck)} kg, with valve, bracket and pressure gauge`, "", DW_SYS.sup.lb, "No.", G.ncyl]);
  });
}
function dwGsSheetPages(d, kind, per){
  if(kind === "gas") return dwGsRooms(d).length ? dwMepChunks(dwGsRows(d).rows, per) : [];
  if(kind === "mtp") return dwMepChunks(dwMtRows(d).rows, per);
  return [];
}
function dwGsPaint(P, d, kind, chunk, A, f){
  if(kind === "gas") dwMepTable(P, dwGsRows(d).w, chunk, A, f);
  else if(kind === "mtp") dwMepTable(P, dwMtRows(d).w, chunk, A, f);
}
function dwGsEmptyNote(kind){
  return {gas:"No gas-protected room yet. Draw an area and set its kind to Gas-protected room.", mtp:"No mantrap yet. Add one from the Access control tab."}[kind] || "";
}
if(typeof DW_MEP_SHEETS !== "undefined"){
  DW_MEP_SHEETS.gas = {lb:"Gas suppression (FM-200 / Novec 1230)", table:true, ck:"Gas suppression"};
  DW_MEP_SHEETS.mtp = {lb:"Mantrap interlock schedule", table:true, ck:"Mantrap interlock schedule"};
}
function dwGsRows(d){
  const rows = [], f1 = v => dwRound(v, 1), f2 = v => dwRound(v, 2), f3 = v => dwRound(v, 4);
  dwGsRooms(d).forEach(z => {
    const G = dwGsCalc(z, d);
    rows.push({sec:`${z.lb || "Protected room"} · ${G.A.lb} · ${G.C}% design concentration`});
    rows.push({hd:["ITEM", "VALUE", "BASIS"]});
    rows.push(["Floor area", f1(G.area) + " m²", dwUpm(d) ? "From the drawn room" : "Entered"]);
    rows.push(["Room volume", `${f1(G.vR)} m³ (height ${G.rh} m)`, "Room height to the ceiling"]);
    if(G.rf) rows.push(["Raised-floor void", `${f1(G.vF)} m³ (${G.rf} m)`, "Protected with the room"]);
    if(G.cv) rows.push(["Ceiling void", `${f1(G.vC)} m³ (${G.cv} m)`, "Protected with the room"]);
    rows.push(["Total volume", f1(G.V) + " m³", "Solid objects not deducted (safe side)"]);
    rows.push(["Specific volume S", `${f3(G.S)} m³/kg at ${G.tmin} °C`, `S = ${G.A.k1} + ${G.A.k2} × T`]);
    rows.push(["Altitude factor", f2(G.af) + (G.alt ? ` at ${G.alt} m` : " (sea level)"), "NFPA 2001 Table A.5.5.3"]);
    rows.push(["Agent", `${f1(G.W)} kg`, `W = V / S × C / (100 − C) × altitude factor (${G.A.std})`]);
    { const by = {}; G.set.forEach(q => { const k = `${_dwGsL(q.v)} L \u00D7 ${_dwGsL(q.kg)} kg (${f2(q.kg / q.v)} kg/L)`; by[k] = (by[k] || 0) + 1; }); rows.push(["Cylinders", Object.keys(by).map(k => `${by[k]} \u00D7 ${k}`).join(", ") || "\u2014", G.hand ? `Set by hand: ${(DW_GS_BY[z.by] || "").toLowerCase() || "entered"}${z.bn ? ` (${z.bn})` : ""}` : `Up to ${G.fd} kg/L${G.mk.k ? ", " + G.mk.lb : ""}`]); }
    rows.push(["Agent filled", `${f1(G.kgT)} kg, ${f1(G.cs)}% at ${G.tmin} °C`, G.kgT < G.W * 0.995 ? `Less than the ${f1(G.W)} kg needed` : "Covers the quantity needed"]);
    rows.push(["Highest concentration", `${f1(G.cmax)}% at ${G.tmax} °C`, `NOAEL ${G.A.noael}%${z.occ === false ? " (room normally unoccupied)" : ""}`]);
    rows.push(["Nozzles", `${G.nR + G.nF + G.nC} (room ${G.nR}${G.nF ? ", floor void " + G.nF : ""}${G.nC ? ", ceiling void " + G.nC : ""})`, `About ${G.nca} m² and 4.9 m height per nozzle`]);
    rows.push(["Discharge / hold", "10 s / 10 min", "NFPA 2001, ISO 14520-1"]);
    rows.push(["Drawn in the room", `${G.cylDrawn} cylinders, ${G.nozDrawn} nozzles${G.bySp ? ` (room ${G.sp.r}${G.sp.fv ? ", floor void " + G.sp.fv : ""}${G.sp.cv ? ", ceiling void " + G.sp.cv : ""})` : ""}, ${G.dA} + ${G.dB} detectors (A + B)`, "Symbols inside the room, or set to this room"]);
    G.warn.forEach(w => rows.push(["CHECK", w, ""]));
  });
  if(rows.length) _dwCbLines("Agent quantity is a design estimate. Pipe sizes, nozzle orifices, the pressure relief vent and the final quantity come from the maker's certified hydraulic calculation; prove the room by a door-fan integrity test (ISO 14520-1 Annex E).")
    .forEach(t => rows.push(["NOTE", t, ""]));
  return {w:[0.2, 0.36, 0.44], rows};
}
function dwGsSheets(d, sheet){
  sheet("Gas suppression", "Gas suppression: agent quantity per room (NFPA 2001 / ISO 14520) — design estimate",
    ["Room", "Agent", "Area m²", "Height m", "Floor void m", "Ceiling void m", "Volume m³", "Design %", "Min °C", "S m³/kg", "Altitude factor", "Agent kg", "Cylinders", "Cylinder L", "Fill each kg", "Filled kg", "Reaches %", "Set by", "Max %", "NOAEL %", "Nozzles", "Checks"],
    dwGsRooms(d).map(z => { const G = dwGsCalc(z, d); return [z.lb || "", G.A.lb, dwRound(G.area, 1), G.rh, G.rf, G.cv, dwRound(G.V, 1), G.C, G.tmin, dwRound(G.S, 4), dwRound(G.af, 2),
      dwRound(G.W, 1), G.cylDrawn || G.ncyl, [...new Set(G.set.map(q => _dwGsL(q.v)))].join(" + "), [...new Set(G.set.map(q => _dwGsL(q.kg)))].join(" + "), G.kgT, dwRound(G.cs, 1), G.hand ? (DW_GS_BY[z.by] || "By hand") + (z.bn ? ": " + z.bn : "") : "", dwRound(G.cmax, 1), G.A.noael, G.nR + G.nF + G.nC, G.warn.join(" ") || "OK"]; }));
  sheet("Mantrap", "Mantrap interlock schedule", ["State", "Outer door", "Inner door", "Light outer", "Light inner", "What happens"],
    [].concat(...dwMtRows(d).rows.map(r => Array.isArray(r) ? [r] : r.sec ? [[r.sec, "", "", "", "", ""]] : [])));
}
function dwGsMenuItems(d, ed){
  const out = [];
  if(dwGsRooms(d).length) out.push({v:"cb_gas", label:`▣ Gas suppression (${dwGsRooms(d).length})`});
  if((d.items || []).some(it => it.k === "acs_mantrap")) out.push({v:"cb_mtp", label:"⇄ Mantrap interlock schedule"});
  void ed;
  return out;
}
function dwGsMenuDo(v){ return false; }
// The room panel.
function dwGsZoneHTML(z){
  if(!z || z.t !== "gas") return "";
  const E = _dwE, d = E.d, G = dwGsCalc(z, d), A = G.A;
  const num = (f, v, ph) => _dwInp(f, v, "number", `placeholder="${_dwEsc(ph)}"`);
  return `<div class="dw-sec"><div class="dw-sh">Gas suppression</div><div class="dw-grid2">
    ${_dwFld("Agent", _dwSel("ag", G.ag, Object.keys(DW_GS_AGENT).map(k => [k, DW_GS_AGENT[k].lb]), true))}${_dwFld("Design concentration (%)", num("dc", z.dc, A.dc))}
    ${_dwFld("Room height (m)", num("rh", z.rh, dwGsRoomH(z, d)))}${_dwFld("Raised-floor void (m)", num("rf", z.rf, "0 = none"))}
    ${_dwFld("Ceiling void (m)", num("cv", z.cv, "0 = none"))}${dwUpm(d) ? "" : _dwFld("Floor area (m²)", num("ar", z.ar, ""))}
    ${_dwFld("Lowest room temperature (°C)", num("tmin", z.tmin, 20))}${_dwFld("Highest room temperature (°C)", num("tmax", z.tmax, 30))}
    ${_dwFld("Height above sea level (m)", num("alt", z.alt, "Erbil about 420"))}${_dwFld("Countdown before the gas", _dwSel("cdn", String(dwGsCdn(z)), Array.from({length:13}, (_, i) => [String(i * 5), i ? i * 5 + " s" : "None"]), true))}${_dwFld("Area per nozzle (m²)", num("nca", z.nca, 95))}</div>
    ${typeof hgGasHTML === "function" ? hgGasHTML(z, G) : ""}<div class="dw-tgs">${_dwChkF("occ", z.occ !== false, "People use this room (check NOAEL)")}</div>
    ${dwGsCylHTML(z, G, num)}
    <div class="dw-kv"><div><span>Volume</span><b>${dwRound(G.V, 1)} m³</b></div><div><span>Agent needed</span><b>${dwRound(G.W, 1)} kg</b></div><div><span>Cylinders</span><b>${[...new Set(G.set.map(q => _dwGsL(q.v) + " L, " + _dwGsL(q.kg) + " kg"))].map(k => `${G.set.filter(q => _dwGsL(q.v) + " L, " + _dwGsL(q.kg) + " kg" === k).length} × ${k}`).join("<br>") || "—"}</b></div><div><span>Filled in all</span><b>${dwRound(G.kgT, 1)} kg</b></div><div><span>Gives</span><b>${dwRound(G.cs, 1)}%</b></div><div><span>Nozzles</span><b>${G.nR + G.nF + G.nC}</b></div></div>
    ${G.warn.length ? `<div class="dw-warn">${G.warn.map(w => "⚠ " + _dwEsc(w)).join("<br>")}</div>` : `<div class="dw-note">Everything a gas room needs is drawn.</div>`}
    <div class="dw-note">${_dwEsc(A.std)}. Max ${G.cmax.toFixed(1)}% at ${G.tmax} °C (NOAEL ${A.noael}%).${G.ag === "hfc227" && G.C < 7.9 ? " ISO 14520-9:2019 asks 7.9% for class A surface fires and 8.5% for the higher hazard class A: type it above if your study follows ISO." : ""} Pipe sizes and nozzle orifices come from the maker's certified hydraulic calculation.</div></div>`;
}
// v368: the cylinders of a room: whose they are, how large, how many, how full, and who asked for it
function dwGsCylHTML(z, G, num){
  const cur = z.cyl === "o" ? "o" : z.cyl && !G.mk.L.some(v => String(v) === String(z.cyl)) ? z.cyl : z.cyl || "", L = [["", `Pick for me${z.cyl ? "" : ` (${G.cyl} L)`}`]].concat(G.mk.L.map(v => [v, v + " L"]), cur && cur !== "o" && !G.mk.L.some(v => String(v) === String(cur)) ? [[cur, cur + " L"]] : [], [["o", "Another size\u2026"]]), mks = Object.keys(DW_GS_MK).filter(k => DW_GS_MK[k][G.ag]);
  return `<div class="dw-sh" style="margin-top:10px">Cylinders and fill</div><div class="dw-grid2">${_dwFld("Maker of the cylinders", _dwSel("mkr", G.mk.k, [["", "Any maker"]].concat(mks.map(k => [k, DW_GS_MK[k].lb])), true))}${_dwFld("Cylinder size", _dwSel("cyl", cur, L, true))}
    ${z.cyl === "o" ? _dwFld("Its volume (L)", num("cvl", z.cvl, "e.g. 100")) : ""}${_dwFld("Number of cylinders", num("cn", z.cn, G.need || ""))}${_dwFld("Fill of each cylinder (kg)", num("ck", z.ck, G.ckS || ""))}${_dwFld("Fill for the calculation (kg/L)", num("fd", z.fd, G.A.fd))}
    ${G.hand || z.by ? _dwFld("These numbers come from", _dwSel("by", DW_GS_BY[z.by] ? z.by : "", Object.keys(DW_GS_BY).map(k => [k, k ? DW_GS_BY[k] : "\u2014"]), true)) + _dwFld("Reference or note", _dwInp("bn", z.bn, "text", `placeholder="Letter, study no."`)) : ""}</div>
    <div class="dw-note">Leave a field empty and it is worked out. A number you type is kept as it is; what does not agree with the room or the cylinder is written below, and nothing is changed for you.${G.items.some(it => (it.k === "sup_cyl" || it.k === "dc_fm200") && (dwGsVl(it) || (it.p || {}).fk)) ? " Some drawn cylinders have a size or a fill of their own." : ""}</div>${_dwE.canEdit && G.hand ? `<div class="dw-acts"><button type="button" class="btn btn-sm btn-secondary" onclick="dwGsAuto(${jsArg(z.id)})">Work out the cylinders again</button></div>` : ""}`;
}
window.dwGsAuto = function(id){ const E = _dwE, z = E && E.canEdit && (E.d.zones || []).find(q => q.id === id); if(!z) return; dwEdBegin(); const G = dwGsCalc(z, E.d); ["cyl", "cvl", "cn", "ck", "by", "bn"].forEach(k => delete z[k]); G.items.forEach(it => { if((it.k === "sup_cyl" || it.k === "dc_fm200") && it.p){ delete it.p.fk; delete it.p.vl; if(it.p.sz !== "sym") delete it.p.sz; } }); dwEdChanged(); dwEdPanel(); };
// Symbol panels: detector zone, nozzle, room choice, mantrap.
function dwGsItemHTML(it){
  const E = _dwE, d = E.d, p = it.p || {}, g = [];
  const rooms = dwGsRooms(d);
  if(/^sup_/.test(it.k)){
    if(it.k === "sup_det") g.push(_dwFld("Detection zone", _dwSel("p.zn", p.zn === "B" ? "B" : "A", [["A", "Zone A"], ["B", "Zone B"]], true)));
    if(it.k === "sup_noz") g.push(_dwFld("Pattern", _dwSel("p.deg", String(p.deg || 360), [["360", "360° (room centre)"], ["180", "180° (on a wall)"]], true)));
    if(it.k === "sup_pnl") g.push(_dwFld("Panel", _dwSel("p.mk", p.mk === "gen" ? "gen" : "", [["", "Zeta Premier EX Pro"], ["gen", "Other: hold button, key switch"]], true)));      // v367
    if(it.k === "sup_cyl"){ dwGsSync(d, 1); const q = _dwGsAt.get(it) || {}, m = q.v && q.mk ? dwGsLim(q.mk, q.v) : null; if(p.sz === "c") g.push(_dwFld("Its volume (L)", _dwInp("p.vl", p.vl, "number", `placeholder="${q.v || 100}"`))); g.push(_dwFld("Fill of this cylinder (kg)", _dwInp("p.fk", p.fk, "number", `placeholder="${q.kg || ""}"`))); if(q.v && q.kg) g.push(`<div class="dw-note" style="grid-column:1/-1">${_dwGsL(q.v)} L with ${_dwGsL(q.kg)} kg, ${(q.kg / q.v).toFixed(2)} kg/L.${m ? ` It takes ${_dwGsL(m.lo)} to ${_dwGsL(m.hi)} kg${q.kg > m.hi + 0.01 ? ": <b>this is more than it may hold</b>" : q.kg < m.lo - 0.01 ? ": <b>this is too little</b>" : ""}.` : ""} An empty field follows the room; its size is chosen under Size and weight, or typed there with Custom size.</div>`); }
    if(rooms.length > 1 || p.gz) g.push(_dwFld("Room", _dwSel("p.gz", p.gz || "", [["", "The room it is in"]].concat(rooms.map(z => [z.id, z.lb || "Room"])), true)));
    if(!g.length) return "";
    return `<div class="dw-sec"><div class="dw-sh">Gas suppression</div><div class="dw-grid2">${g.join("")}</div></div>`;
  }
  if(it.k === "acs_mantrap"){
    const o = dwMtOpts(it), doors = (d.items || []).filter(x => dwKind(x.k) && dwKind(x.k).door).map(x => [x.id, x.tag || "Door"]);
    const dsel = (f, v) => _dwSel(f, v, [["", "— not drawn"]].concat(doors), true);
    return `<div class="dw-sec"><div class="dw-sh">Mantrap</div><div class="dw-grid2">
      ${_dwFld("Outer door", dsel("p.da", o.da))}${_dwFld("Inner door", dsel("p.db", o.db))}
      ${_dwFld("Readers", _dwSel("p.rd", o.rd, [["both", "In and out at each door"], ["in", "Entry readers, exit buttons"]], true))}${_dwFld("Anti-tailgating", _dwSel("p.atg", o.atg, Object.keys(DW_MT_ATG).map(k => [k, DW_MT_ATG[k]]), true))}
      ${_dwFld("Locks without power", _dwSel("p.ps", o.ps, [["safe", "Fail-safe (open)"], ["secure", "Fail-secure (locked)"]], true))}${_dwFld("Intrusion zone", _dwInp("p.iz", p.iz, "text", `placeholder="Z05"`))}</div>
      <div class="dw-tgs">${_dwChkF("p.lt", o.lt, "Red / green status lights")}${_dwChkF("p.ic", o.ic, "Intercom inside")}${_dwChkF("p.bg", o.bg, "Break glass at each door")}${_dwChkF("p.fa", o.fa, "Release on fire alarm")}</div>
      <div class="dw-note">Only one door opens at a time. ${o.da && o.db ? "Readers, locks and contacts are counted with the two door sets." : "Doors not linked: their readers, locks and contacts are counted with the mantrap."} The interlock schedule is in the menu and the PDF.</div></div>`;
  }
  return "";
}
function dwGsOnSet(f, obj, val){
  // a stored "true" for a box that is on by default is dropped
  // v319: only a mantrap has these boxes on by default; a door set keeps its tick
  if(obj && obj.p && obj.k === "acs_mantrap" && /^p\.(lt|bg|fa)$/.test(f) && val === true) delete obj.p[f.slice(2)];
  if(obj && obj.pts && obj.t === "gas" && f === "occ" && val === true) delete obj.occ;
  // v342
  if(obj && obj.pts && obj.t === "gas" && (f === "fd" || f === "nca" || f === "dc") && obj[f] != null && _dwGsPos(obj[f], null, f === "dc" ? 100 : null) == null){
    delete obj[f]; toast(f === "dc" ? "Enter a concentration between 0 and 100%" : "Enter a value above 0");
  }
  if(obj && obj.pts && obj.t === "gas"){ ["cvl", "cn", "ck"].forEach(k => { if(f === k && obj[k] != null && _dwGsPos(obj[k], null) == null){ delete obj[k]; toast("Enter a value above 0"); } }); if(f === "cyl" && obj.cyl !== "o") delete obj.cvl; if((f === "mkr" || f === "ag") && obj.cyl && obj.cyl !== "o" && !dwGsMk(obj, dwGsAgentOf(obj)).L.some(v => String(v) === String(obj.cyl))){ obj.cvl = Number(obj.cyl); obj.cyl = "o"; } }
  if(obj && obj.k === "sup_cyl" && obj.p) ["fk", "vl"].forEach(k => { if(f === "p." + k && obj.p[k] != null && _dwGsPos(obj.p[k], null) == null) delete obj.p[k]; });
  if(obj && obj.pts && f === "t" && obj.t !== "gas") ["ag", "dc", "rh", "rf", "cv", "ar", "tmin", "tmax", "alt", "cyl", "cvl", "cn", "ck", "mkr", "by", "bn", "fd", "nca", "occ", "cdn"].forEach(k => delete obj[k]);
}
function dwGsOnItemDelete(d, id){
  (d.items || []).forEach(x => { if(x.k === "acs_mantrap" && x.p){ if(x.p.da === id) delete x.p.da; if(x.p.db === id) delete x.p.db; } });
}
// The drawn cylinder has the size its room needs until one is chosen for it. Hooks of 34: pick (no size chosen), fin (weight, own volume)
{ const M = DW_MODEL.dc_fm200, op = v => { const b = dwGsBody(v); return {id:"l" + String(v).replace(".", "_"), lb:v + " L cylinder", W:b.D, D:b.D, H:b.H, kg:b.kg, L:v, tare:1}; }; M.ops.forEach(o => { o.L = parseFloat(o.lb); }); M.ops = M.ops.concat([4.5, 8, 16, 22, 32, 34, 40, 44, 52, 67.5, 106, 140, 147, 153, 267, 343, 423].map(op)).sort((a, b) => a.L - b.L);
  M.auto = it => { const q = _dwGsAt.get(it); return q && q.v ? q.v : 0; }; M.pick = it => { const v = M.auto(it); if(!v) return null; const b = dwGsBody(v, _dwGsAt.get(it).mk); return {id:"auto", lb:`${_dwGsL(v)} L cylinder`, W:b.D, D:b.D, H:b.H, kg:b.kg, L:v, tare:1}; };
  M.fin = (S, it) => { const p = it.p || {}, q = _dwGsAt.get(it) || {}, n = k => Number(p[k]) > 0, b = S.custom && _dwGsPos(p.vl, 0) ? dwGsBody(Number(p.vl), q.mk) : null; if(b){ if(!n("mw")) S.W = b.D; if(!n("md")) S.D = b.D; if(!n("mh")) S.H = b.H; } if(!(S.custom && n("kg"))) S.kg = (b ? b.kg : S.o.tare ? S.o.kg : dwGsBody(S.o.L).kg) + (q.kg || S.o.L || 0); }; }
const _dwGsEd0 = dwEdChanged; dwEdChanged = function(o){ _dwGsSy.d = null; return _dwGsEd0(o); };
const _dwGsFoot0 = dwMdFoot; dwMdFoot = function(it, d){ if(it && (it.k === "sup_cyl" || it.k === "dc_fm200")) dwGsSync(d); return _dwGsFoot0(it, d); };
const _dwGsBoqR0 = dwBoqRows; dwBoqRows = function(d){ dwGsSync(d, 1); return _dwGsBoqR0(d); };
const _dwGsNote0 = dwMdBoqNote; dwMdBoqNote = function(it){ if(!it || (it.k !== "sup_cyl" && it.k !== "dc_fm200")) return _dwGsNote0(it); const S = dwMdSize(it); return S ? ` \u2014 \u00D8 ${Math.round(S.W)} \u00D7 H ${Math.round(S.H).toLocaleString("en-GB")} mm, about ${Math.round(S.kg)} kg with the gas` : ""; };
const _dwGsBuild0 = _dw3Build; _dw3Build = function(){ const S = _dw3; if(S) (S.bl ? S.bl.F : [S.d]).forEach(d => { if(d) dwGsSync(d, 1); }); return _dwGsBuild0(); };
// The last function of this file: APP_PARTS waits for it.
function _dwGsReady(){ return true; }
