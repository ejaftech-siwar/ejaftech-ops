// ════════════════════════════════════════════════════════════════════════════
//  v376 · RAISED FLOORS: TYPES, THE WAY ONTO THEM, AND A FLOOR TO WALK ON
//  · In 3D the panels are closed and solid, each with its joint; pedestals,
//    trays and cables under them show with "Hidden parts" (138).
//  · A raised floor has a way onto it: steps or a ramp at each door that opens
//    on the slab, or at its open edge when it has no door. They are on the
//    plan, in 3D and in the BOQ, and the panels they replace are not counted.
//    A door between two raised floors stands on them.
//  · What stands on it is lifted with it: fixtures too, and with "Heights count
//    from this floor" the switches and readers on its walls.
//  · Types: the MERO floors with the figures their data sheets publish, others
//    without figures. A figure nobody stated is left empty, never guessed; every
//    one can be typed over. Loads follow the classes of EN 12825.
//  Fields, on the area (z.t "rf"), beside ts and fh:
//    z.af  {t:type, th:panel mm, cl:class 1–6, sf:2|3, df:"A"|"B"|"C", kg, fin,
//           fc:colour, st:stringers 1|0, mdl:article, rk:a loaded rack in kg,
//           en:"steps"|"r12"|"r10"|"r8"|"r7"|"none", dr:{door:the same words, for
//           a door that is not like the others}, ld:landing m, ffl:1,
//           wy:{door or "edge":{what was asked for at that way (v377): w width,
//           l length of the ramp or s its slope as 1 : s, ld landing, n risers,
//           go tread, sh moved along the edge, all in metres; rl handrails, mt
//           material, sf surface, kb raised edges}}, ac:{accessories (140)}}
//  Fields, on a device that stands in it: p.sit "" on the panels | "st" on a
//  steel stand from the slab | "sl" on the slab, the floor cut out round it;
//  p.sitc the gap round it, p.sitw and p.sitl the stand, in mm (v377)
//  v378: a door can have several ways, so a ramp for equipment beside its steps, and
//  a way can lie along the wall, turn, or stand before the door (142):
//    z.af.mr {x1:{k:the same words, at:door or "edge"}}, their measures in wy under
//    the same key; in wy also to "l"|"r" along the wall, "bl"|"br" straight ahead
//    beside the other way; tn a turn, going up, "l"|"r" a quarter, "ul"|"ur" a half;
//    t1 the length up to the turn, tl the landing there; ou (at a door) 1: outside,
//    before the door, which then stands at the height of the floor. hd: a ramp or a
//    stair of the drawing (p.af) that was placed by hand is a way onto it.
//  An old drawing has none of it and counts as before: it only shows plain steps
//  at its doors in 3D, because one could not get onto its floor at all.
// ════════════════════════════════════════════════════════════════════════════
const DW_AF = {
  "": {lb:"Not stated"},
  n38: {mk:"MERO", lb:"MERO Type 5 NB 38, chipboard", s:"Type 5 NB 38", co:"High-density chipboard, 750 kg/m\u00B3, with a 0.5 mm galvanized steel sheet on the bottom, bare on top", th:[38.5, 38.5, 38.5], kg:[34, 34], pk:[10, 10], fi:"B2 (DIN 4102)", fr:"F 30 (DIN 4102)", h:null,
    ped:"galvanized steel, yellow chromated, with gasket", pc:"#C3AE5C", more:[["Pedestals", "adjustable, galvanized steel, yellow chromated, a gasket on the head; glued to the slab with a solvent-free one-component adhesive"], ["Load on a pedestal", "27,000 N, centric"], ["Electrostatic resistance", "R1 \u2265 10\u2078 to 10\u00B9\u2070 \u03A9 (DIN EN 1081)"], ["Footfall sound, horizontal", "Ln,w,P 49 dB without covering"]], use:"Offices, computer and control rooms"},
  m6: {mk:"MERO", lb:"MERO Type 6, calcium sulphate", s:"Type 6", co:"Calcium sulphate, fibre reinforced", th:[23, 40, 36], kg:[37, 70], kh:250, pk:[12.6, 22.9], cl:6, pl:[2000, 6000], fi:"A1 (EN 13501-1)", use:"Server and switch rooms, control rooms, offices with high loads"},
  m5: {mk:"MERO", lb:"MERO Type 5, wood core", s:"Type 5", co:"High-density wood-based panel, emission class E1", th:[23, 39, 38], kg:[23, 36], kh:250, pk:[7.4, 12.1], cl:5, pl:[2000, 5000], fi:"B-s2,d0 with a steel sheet under the panel, C-s2,d0 with aluminium foil (EN 13501-1)", fr:"F30 / REI 30, depending on the system", h:[55, 1800], str:500, use:"Offices, computer rooms"},
  m3: {mk:"MERO", lb:"MERO Type 3, steel", s:"Type 3", co:"All steel: a tubing frame under a welded steel plate", th:[33, 33, 33], h:[0, 1800], use:"Production, laboratories, clean rooms, data centres"},
  cs: {lb:"Calcium sulphate panel", co:"Calcium sulphate"},
  wd: {lb:"Wood core panel, steel sheet under it", co:"High-density wood-based panel"},
  st: {lb:"Steel panel, cement filled", co:"Steel shell filled with light cement"},
  al: {lb:"Aluminium panel, die cast", co:"Die-cast aluminium"}
};
// EN 12825, table 1: the ultimate load of each class in kN. The working load is that divided by the safety factor. Table 2: how far it may bend under it, mm
const DW_AF_CL = {1:4, 2:6, 3:8, 4:9, 5:10, 6:12}, DW_AF_DF = {A:2.5, B:3, C:4};
const DW_AF_FIN = {hpl:["HPL, antistatic", "#DCDFE0", "lam"], pvc:["PVC, antistatic", "#C6CCD0", "lam"], rub:["Rubber", "#5B636B", "rubber"], lin:["Linoleum", "#B9B4A6", "lam"], crp:["Carpet tile", "#66727F", "fabric"], cer:["Stoneware (ceramic)", "#D3CEC5", "ceramic"], sto:["Natural stone", "#BDB6AA", "stone"], stl:["Bare steel panel", "#B4BABF", "galv"]};
// The way onto it: [words, the slope as 1 : n]. 8 degrees is the most that BICSI 002 allows for equipment; people need 1 : 12
const DW_AF_EN = {steps:["Steps"], r12:["Ramp 1 : 12", 12], r10:["Ramp 1 : 10", 10], r8:["Ramp 1 : 8", 8], r7:["Ramp 8°, for equipment", 1 / Math.tan(8 * Math.PI / 180)], none:["None"]};
// v377: what a way can be made of, its surface and its handrails. Nothing chosen: nothing said
const DW_AF_MT = {ps:["Painted steel", "#626C75", "paint"], gs:["Galvanized steel", "#AEB4B9", "galv"], al:["Aluminium", "#B9BFC4", "alu"], ow:["The floor's own panels", "", ""]};
const DW_AF_SF = {cq:["Chequer plate", "tread"], gr:["Open grating", "grate"], rb:["Ribbed rubber", ""], fl:["The floor's covering", ""]};
const DW_AF_RL = {n:"None", b:"On both sides", l:"On the left, going up", r:"On the right, going up"};
const DW_AF_ST = {rise:0.18, go:0.28, ld:0.9, side:0.1, rail:0.9};      // metres: the highest riser, the tread, the landing at a door, wider than the door on each side, the handrail

// The landing that was typed for all doors of a floor. v379: 0 is a landing too, that of ways that begin at the door itself
function _afLd(v){ const n = v == null || v === "" ? NaN : Number(v); return n >= 0 ? Math.min(DW_AF_LIM.ld[1], n) : null; }
function _afNum(v){ const n = Number(v); return v != null && v !== "" && n > 0 ? n : null; }
function dwAfHt(z){ return (Number(z.fh) || 600) / 1000; }
function dwAfOk(z){ return !!z && z.t === "rf" && (z.pts || []).length >= 6; }
// What is known of a raised floor: {T type, t key, th mm, sure: that thickness was typed or is the only one it is made in (else it only serves the 3D view), kg a m² (about: from the panel's thickness), cl, sf, df, wl working load N, fin, st, en, on (its way in is chosen), mdl}
function dwAfO(z){
  const a = z && z.af || {}, t = DW_AF[a.t] ? a.t : "", T = DW_AF[t], th = _afNum(a.th) || (T.th ? T.th[2] : null), cl = DW_AF_CL[a.cl] ? Number(a.cl) : null, sf = Number(a.sf) === 3 ? 3 : 2, en = DW_AF_EN[a.en] ? a.en : "", dr = Object.keys(a.dr || {}).filter(k => DW_AF_EN[a.dr[k]]);
  const sure = !!_afNum(a.th) || !!T.th && T.th[0] === T.th[1]; let kg = _afNum(a.kg), about = false; if(kg == null && T.kg && sure && th >= T.th[0] && th <= T.th[1]){ kg = Math.round(T.kg[0] + (T.kg[1] - T.kg[0]) * (th - T.th[0]) / ((T.th[1] - T.th[0]) || 1)); about = true; }
  return {a, t, T, th, sure, kg, about, cl, sf, df:DW_AF_DF[a.df] ? a.df : "", wl:cl ? Math.round(DW_AF_CL[cl] / sf * 1000) : null, fin:DW_AF_FIN[a.fin] ? a.fin : "", st:!!a.st, en, dr, on:!!en && en !== "none" || dr.some(k => a.dr[k] !== "none") || !!a.hd || Object.keys(a.mr || {}).length > 0, mdl:String(a.mdl || "").trim()};
}
// The figures a new raised floor starts with: the type chosen last on this device, at first the NB 38; steps at its doors, heights counted from it
function dwAfNew(z){ if(!z || z.af) return z; let q = {t:"n38"}; try{ q = JSON.parse(localStorage.getItem("dwAf") || "null") || q; }catch(e){} z.af = Object.assign({}, q, {en:q.v && DW_AF_EN[q.en] ? q.en : "r7", ffl:1}); delete z.af.v;      // v378: a ramp, as a data centre usually has it (142)
  if(z.af.t && !DW_AF[z.af.t]) delete z.af.t; return z; }
function _afKeep(a, f){ try{ const q = {v:378}, was = JSON.parse(localStorage.getItem("dwAf") || "null") || {}; ["t", "th", "cl", "sf", "df", "fin", "st", "mdl"].forEach(k => { if(a[k] != null) q[k] = a[k]; }); const en = f === "af.en" ? a.en : was.v ? was.en : ""; if(en) q.en = en;      // v378: only where it was chosen
  localStorage.setItem("dwAf", JSON.stringify(q)); }catch(e){} }

// ── The way onto it ─────────────────────────────────────────────────────────
function _afAt(Z, x, y){ return Z.find(z => _dwmIn(x, y, z.pts)) || null; }
let _afM = {m:null, k:"", R:null};
// The ways onto a raised floor: [{id (the door), key (the door, or "edge"), tag, x, y (drawing units: the middle of the wall's face, or the foot before an open edge), a (into the floor), w, ld, run, n, go (tread), b (level it starts from), h, k:"steps"|"ramp", sl (1 : sl), ask (its length or its slope was typed), rs:[handrail on the left, on the right], mt, sf, kb, bk, free, tight, auto (not chosen: only in 3D), hid (nothing drawn), out (stands before the edge)}], metres
function dwAfWays(z, d){
  const u = dwUpm(d); if(!(u > 0) || !dwAfOk(z)) return []; const m = dwArchModel(d), Z = (d.zones || []).filter(dwAfOk), k = u + JSON.stringify(Z.map(q => [q.id, q.pts, q.fh, (q.af || {}).en, (q.af || {}).dr, (q.af || {}).ld, (q.af || {}).wy, (q.af || {}).mr]).concat((d.fx || []).filter(f => f.p && f.p.af).map(f => [f.id, f.k, f.x, f.y, f.a, f.w, f.dp, f.p.n])));
  if(_afM.m !== m || _afM.k !== k) _afM = {m, k, R:new Map()}; let L = _afM.R.get(z.id); if(!L){ L = []; try{ L = _afWays(z, d, u, m, Z); }catch(e){ console.warn("raised floor", e); } _afM.R.set(z.id, L); } return L;
}
// v377: from where to where a measure of a way is taken, metres (s: 1 : s, n: risers)
const DW_AF_LIM = {w:[0.3, 20], l:[0.1, 60], s:[1, 60], ld:[0, 20], n:[1, 60], go:[0.1, 2], t1:[0.2, 60], tl:[0.3, 20]};
// v378: where a way lies as one goes up onto the floor, its turn, and the landing at a turn: ADA 405.7.4 asks for 1525 mm each way
const DW_AF_TO = {l:1, r:-1, bl:1, br:-1}, DW_AF_TN = {l:1, r:-1, ul:2, ur:-2}, DW_AF_TL = 1.525, DW_AF_UP = 0.9;
// What was asked for at one way; null where nothing was typed
function dwAfWy(z, key){ const q = ((z.af || {}).wy || {})[key || "edge"] || {}, n = f => { const v = q[f], x = v == null || v === "" ? NaN : Number(v), [a, b] = DW_AF_LIM[f]; return x >= a ? Math.min(b, x) : null; }, l = n("l"); return {w:n("w"), l, s:l ? null : n("s"), ld:n("ld"), n:Math.round(n("n") || 0) || null, go:n("go"), sh:isFinite(Number(q.sh)) ? Number(q.sh) || 0 : 0, rl:DW_AF_RL[q.rl] ? q.rl : "", mt:DW_AF_MT[q.mt] ? q.mt : "", sf:DW_AF_SF[q.sf] ? q.sf : "", kb:!!q.kb, to:DW_AF_TO[q.to] ? q.to : "", tn:DW_AF_TN[q.tn] ? q.tn : "", t1:n("t1"), tl:n("tl"), ou:!!q.ou}; }
function _afSpan(h, b, e, y){ const E = DW_AF_EN[e] || DW_AF_EN.steps, H = h - b; y = y || {}; if(E[1]){ const sl = y.l ? y.l / H : y.s || E[1]; return {k:"ramp", n:0, sl, run:H * sl}; } const n = y.n || Math.max(1, Math.ceil(H / DW_AF_ST.rise - 1e-6)), go = y.go || DW_AF_ST.go; return {k:"steps", n, go, run:(n - 1) * go}; }
// One way among those already laid (L): {k, n, sl, ld, run, tight: what is wrong with it}, or null: this ramp has no room
function _afLay(q, L, u, h){
  const H = h - q.b, free = q.free, nm = q.nm, y = q.wy || {}; if(q.e === "none") return {k:"ramp", n:0, ld:0, run:0.35, tight:""}; const meets = (ld, run) => { const A = dwAfBox(q.at, u, 0, ld + run); return L.some(k => !k.hid && (k.sg ? k.sg.some(s => _afCross(A, dwAfBox(s, u, 0, s.ld + s.run))) : _afCross(A, dwAfBox(k, u, 0, k.ld + k.run + 0.6)))); };
  // v377: a ramp whose length or slope was typed is built as it was asked for, steep or not, as long as the floor is there for it
  if(q.top && (y.l || y.s)){ const s = _afSpan(h, q.b, q.e, y), v = Math.max(0.1, Math.min(s.run, free - q.need)), up = Math.max(0, free - q.need - v); return {k:"ramp", n:0, sl:v / H, ld:q.need, run:v, tight:v < s.run - 0.01 ? `The ramp at ${nm} was asked for ${dwRound(s.run, 2)} m long: with its landing ${dwRound(q.need + s.run, 1)} m are needed and there are ${dwRound(free, 1)} m.` : meets(q.need, v) ? `The ramp at ${nm} runs into another way onto this floor.` : up < 0.59 ? `${dwRound(up, 1)} m of the floor are left at the top of the ramp at ${nm}.` : ""}; }
  if(q.top){ const s = _afSpan(h, q.b, q.e), up = 0.9, least = H / Math.tan(8 * Math.PI / 180), room = Math.min(s.run, free - q.need - up); let v = room; while(v >= least - 0.01 && meets(q.need, v)) v -= 0.05; if(v >= least - 0.01) return {k:"ramp", n:0, sl:v / H, ld:q.need, run:v, tight:v < s.run - 0.01 ? `The ramp at ${nm} is steeper than chosen: ${dwRound(q.need + s.run + up, 1)} m are needed for it and there are ${dwRound(q.need + v + up, 1)} m.` : ""};
    q.no = room < least - 0.01 ? `No room for a ramp at ${nm}: ${dwRound(q.need + s.run + up, 1)} m are needed and there are ${dwRound(free, 1)} m. Steps are drawn there.` : `The ramp at ${nm} would run into another way onto this floor. Steps are drawn there.`; return null; }
  const s = _afSpan(h, q.b, "steps", y), run = s.run; let ld = q.need, tight = q.no || ""; if(ld + run > free - 0.59){ tight = tight || `The steps at ${nm}: ${dwRound(ld + run + 0.6, 1)} m are needed in front of it and there are ${dwRound(free, 1)} m.`; ld = Math.max(0.3, free - 0.6 - run); } if(meets(ld, run)) tight = tight || `The steps at ${nm} run into another way onto this floor.`; return {k:"steps", n:s.n, go:s.go, ld, run, tight};
}
// v377: [is there a handrail on the left, on the right] of a way, going up. Where nothing was chosen: on both sides of steps from three risers on, but not where a wall is, and none at a ramp
function _afRails(q, y, m, u){ const c = Math.cos(q.a), s = Math.sin(q.a), t = q.ld + q.run / 2, r = y.rl || (q.k === "steps" && q.n >= 3 && q.w > 0.75 ? "b" : "n"); return [1, -1].map(v => { if(r !== "b" && r !== (v > 0 ? "l" : "r")) return false; if(y.rl) return true; const n = v * (q.w / 2 + 0.1); return !_afWall(m, u, q.x + (c * t - s * n) * u, q.y + (s * t + c * n) * u, 0.03); }); }
function _afWays(z, d, u, m, Z){
  const O = dwAfO(z), h = dwAfHt(z), L = [], D = [], X = _afMore(z), hid = O.en === "none", auto = !O.en && !O.on, typed = _afLd((z.af || {}).ld), own = (z.af || {}).dr || {}; let level = false;
  m.O.forEach(oi => {
    const o = oi.o, r = oi.r; if(o.k === "win") return; const sc = (oi.s0 + oi.s1) / 2, W = (oi.s1 - oi.s0) / u;
    [1, -1].forEach(g => {
      const f = g > 0 ? r.L : -r.R, A = _dwaPt(r, sc, f + g * 0.3 * u), B = _dwaPt(r, sc, (g > 0 ? -r.R : r.L) - g * 0.3 * u); if(_afAt(Z, A[0], A[1]) !== z) return;
      const o2 = _afAt(Z, B[0], B[1]), b = o2 ? dwAfHt(o2) : 0; if(o2 && Math.abs(h - b) < 0.02) level = true; if(!(h - b > 0.02)) return;
      const S = _dwaPt(r, sc, f), nx = r.nrm[0] * g, ny = r.nrm[1] * g; let free = 0.3; while(free < 60 && _dwmIn(S[0] + nx * (free + 0.05) * u, S[1] + ny * (free + 0.05) * u, z.pts)) free += 0.05;
      { const t = _afToWall(m, u, S[0], S[1], nx, ny, W * 0.35, free); if(t < free) free = Math.max(0.3, Math.floor(t * 20 + 1e-6) / 20); }      // v379: a floor that is drawn over two rooms ends at the wall between them for what leads onto it
      D.push({o, r, g, W, b, S, So:_dwaPt(r, sc, g > 0 ? -r.R : r.L), nx, ny, free, own:DW_AF_EN[own[o.id]] ? own[o.id] : "", wy:dwAfWy(z, o.id)});
    });
  });
  // The steps first, they cannot give way, and the ramps whose length was asked for; then the others, the widest door first, each as long as the others leave room for. One that would
  // be steeper than 8 degrees gives way to steps, and all are laid anew
  D.forEach(q => { q.e = q.own || O.en; q.nm = q.o.tag || "the door"; q.at = {x:q.S[0], y:q.S[1], a:Math.atan2(q.ny, q.nx), w:q.wy.w || q.W + 2 * DW_AF_ST.side}; q.top = q.e !== "none" && DW_AF_EN[q.e] && DW_AF_EN[q.e][1] ? 1 : 0; const st = q.o.st || "single"; q.lf = st === "single" ? q.W : st === "double" ? q.W / 2 : 0; q.into = q.lf > 0 && (Number(q.o.sw) === -1 ? -1 : 1) === q.g; q.need = q.wy.ld != null ? q.wy.ld : typed != null ? typed : Math.max(DW_AF_ST.ld, q.into ? q.lf + 0.1 : 0, ...X.filter(k => k.at === q.o.id && /^[lr]$/.test(k.y.to)).map(k => k.y.w || 1.2)); q.shp = q.e !== "none" && !!(q.wy.ou || q.wy.to || q.wy.tn); });
  const C = {z, d, u, m, Z, h, D, typed, L, auto}, SH = D.filter(q => q.shp).map(q => _afShaped(C, q.o.id, q.e, q.wy, q, null));
  const rk = q => q.top ? q.wy.l || q.wy.s ? 1 : 2 : 0;
  for(let go = 0; go <= D.length; go++){ L.splice(0, L.length, ...SH); let bad = null; D.sort((a, b) => rk(a) - rk(b) || (b.own ? 1 : 0) - (a.own ? 1 : 0) || b.W - a.W); for(const q of D){ if(q.shp) continue; const r = _afLay(q, L, u, h); if(!r){ bad = q; break; } const no = q.e === "none", y = q.wy; L.push(Object.assign({}, q.at, {id:q.o.id, key:q.o.id, tag:q.o.tag || "", ld:r.ld, run:r.run, n:no ? 0 : r.n, go:r.go || DW_AF_ST.go, ask:r.k === "ramp" && !!(y.l || y.s), mt:y.mt, sf:y.sf, kb:y.kb && r.k === "ramp", b:q.b, h, k:r.k, sl:r.sl, bk:q.r.T / u / 2 + 0.02, free:q.free, tight:r.tight, short:q.into && !no && r.ld < q.lf - 0.01, auto, hid:no, en:no ? "none" : r.k === "steps" ? "steps" : q.e, want:!no && r.k === "steps" && DW_AF_EN[q.e] && DW_AF_EN[q.e][1] ? q.e : ""})); } if(!bad) break; bad.top = 0; }
  L.forEach(q => { if(!q.sg) q.rs = q.hid ? [false, false] : _afRails(q, dwAfWy(z, q.key), m, u); }); L.sort((a, b) => String(a.tag).localeCompare(String(b.tag), "en", {numeric:true}));
  let best; const edge = () => best === undefined ? (best = _afEdge0(z, u, m, Z)) : best;
  if(!L.length && !level && edge() && best.l >= 0.8){      // no door: before the longest open edge
      const y = dwAfWy(z, "edge"), q = _afSpan(h, 0, O.en, y), run = hid ? 0.35 : q.run, w = Math.min(y.w || 1.2, best.l), a = Math.atan2(-best.ny, -best.nx), k = (best.l - w) / 2, sh = Math.max(-k, Math.min(k, y.sh)), x0 = best.x - Math.sin(a) * sh * u, y0 = best.y + Math.cos(a) * sh * u; let free = 0;      // sh: to the left, going up
      if(!hid && (y.to || y.tn)) L.push(_afShaped(C, "edge", O.en || "steps", y, null, best));
      else {
      if(!hid) while(free < run + 0.9 && ![-0.45, 0, 0.45].some(v => { const X = x0 + (best.nx * (free + 0.05) - Math.sin(a) * v * w) * u, Y = y0 + (best.ny * (free + 0.05) + Math.cos(a) * v * w) * u; return _afWall(m, u, X, Y, 0) || !!_afAt(Z, X, Y); })) free += 0.05;
      const e = {id:"", key:"edge", tag:"", x:x0 + best.nx * run * u, y:y0 + best.ny * run * u, a, w, ld:0, run, n:hid ? 0 : q.n, go:q.go || DW_AF_ST.go, ask:q.k === "ramp" && !!(y.l || y.s), mt:y.mt, sf:y.sf, kb:y.kb && q.k === "ramp", b:0, h, k:hid ? "ramp" : q.k, sl:q.sl, bk:0, free:0, tight:!hid && free < run - 0.01 ? `The ${q.k === "steps" ? "steps" : "ramp"} at the open edge: ${dwRound(run, 1)} m are needed in front of it and there are ${dwRound(free, 1)} m.` : y.w > best.l + 0.01 ? `The open edge is ${dwRound(best.l, 2)} m long there: the way is as wide as that.` : "", auto, hid, out:true, en:hid ? "none" : O.en || "steps"}; e.rs = hid ? [false, false] : _afRails(e, y, m, u); L.push(e);
      }
  }
  // v378: the further ways, each as it was asked for, and what was placed by hand
  X.forEach(k => { const q = k.at === "edge" ? null : D.find(q => q.o.id === k.at); if(k.at === "edge" ? !edge() || best.l < 0.8 : !q) return; L.push(_afShaped(C, k.key, k.k, k.y, q, q ? null : best)); });
  (d.fx || []).forEach(f => { const q = _afHand(C, f); if(q) L.push(q); }); if(L.some(q => q.sg || q.fx)) _afEnd(L, C); return L;
}
// The longest stretch of an open edge: {l: its length, x, y: its middle, nx, ny: away from the floor}, or null
function _afEdge0(z, u, m, Z){
  let best = null; const p = z.pts, s = _afSign(p); for(let i = 0; i < p.length; i += 2){
    const a = [p[i], p[i + 1]], b = [p[(i + 2) % p.length], p[(i + 3) % p.length]], l = Math.hypot(b[0] - a[0], b[1] - a[1]) / u; if(l < 0.9) continue; const dx = (b[0] - a[0]) / l, dy = (b[1] - a[1]) / l, nx = dy / u * s, ny = -dx / u * s, n = Math.max(2, Math.round(l / 0.25)); let at = null;
    for(let k = 0; k <= n; k++){ const t = l * Math.min(1, (k + 0.5) / n), x = a[0] + dx * t, y = a[1] + dy * t, ok = k < n && [0.1, 0.5, 1].every(q => { const X = x + nx * q * u, Y = y + ny * q * u; return !_afAt(Z, X, Y) && !_afWall(m, u, X, Y, 0.05); }); if(ok){ if(at == null) at = k; } else if(at != null){ const w = (k - at) * l / n; if(!best || w > best.l + 0.01) best = {l:w, x:a[0] + dx * (at + k) / 2 * l / n, y:a[1] + dy * (at + k) / 2 * l / n, nx, ny}; at = null; } }
  } return best;
}

// ── A way in parts (v378) ───────────────────────────────────────────────────
// The further ways of a floor: [{key, k: steps or which ramp, at: a door or "edge", y: what was asked for}]
function _afMore(z){ const M = (z.af || {}).mr || {}; return Object.keys(M).sort((a, b) => a.localeCompare(b, "en", {numeric:true})).filter(k => M[k] && M[k].at && DW_AF_EN[M[k].k] && M[k].k !== "none").map(k => ({key:k, k:M[k].k, at:M[k].at, y:dwAfWy(z, k)})); }
// What a way is made of, from its foot up: [{k:"flat"|"ramp"|"steps", x, y, a, w, ld (a flat part), run, n, go, b, h, bk, rs}]. A straight one is its own only part
function _afSg(q){ return q.sg || [q]; }
// The same way for another scale: X and Y turn drawing units into it
function _afMap(q, X, Y){ return Object.assign({}, q, {x:X(q.x), y:Y(q.y)}, q.sg ? {sg:q.sg.map(s => Object.assign({}, s, {x:X(s.x), y:Y(s.y)}))} : null, q.gd ? {gd:q.gd.map(g => Object.assign({}, g, {x0:X(g.x0), y0:Y(g.y0), x1:X(g.x1), y1:Y(g.y1)}))} : null); }
// The way from the wall on, in metres: along u away from it, v to the left of that. o: {S, u, k, dw: how wide the landing at the door is, ld, w, run, to: 1|-1|0 along the wall, v0: beside its middle, tn: 1|-1|2|-2, t1, tl, za, zb: the levels where it begins and ends, kind, n, go}
function _afPath(o){
  const U = o.u, V = [-U[1], U[0]], A0 = Math.atan2(U[1], U[0]), O = [], pl = [], W = p => [o.S[0] + (U[0] * p[0] + V[0] * p[1]) * o.k, o.S[1] + (U[1] * p[0] + V[1] * p[1]) * o.k], dir = q => [[1, 0], [0, 1], [-1, 0], [0, -1]][(q % 4 + 4) % 4], mv = (p, q, l, s) => { const a = dir(q), b = dir(q + 1); return [p[0] + a[0] * l + b[0] * (s || 0), p[1] + a[1] * l + b[1] * (s || 0)]; };
  const flat = (p, g, l, w, z, dl) => { if(l > 0.001){ const c = W(p); O.push(Object.assign({k:"flat", x:c[0], y:c[1], a:A0 + g * Math.PI / 2, w, ld:l, run:0, n:0, go:0, b:z, h:z, bk:0}, dl ? {dl:1} : null)); } }, go = (p, g, l, z0, z1) => { const up = z1 > z0, c = W(up ? p : mv(p, g, l)); O.push({k:o.kind, x:c[0], y:c[1], a:A0 + g * Math.PI / 2 + (up ? 0 : Math.PI), w:o.w, ld:0, run:l, n:o.n || 0, go:o.go || 0, b:Math.min(z0, z1), h:Math.max(z0, z1), bk:0, sl:l / (Math.abs(z1 - z0) || 1)}); };
  let g = 0, p = [0, o.v0 || 0], z = o.za; if(o.to){ const D = Math.max(o.ld, o.w); g = o.to; flat([D / 2, -g * o.dw / 2], g, o.dw, D, z, o.at); pl.push([0.12, 0], [o.w / 2, 0]); p = [o.w / 2, g * o.dw / 2]; } else { flat(p, 0, o.ld, o.w, z, o.at); if(o.ld > 0.2) pl.push([0.12, p[1]]); p = mv(p, 0, o.ld); }
  pl.push(p); const r1 = o.tn ? Math.max(0.2, Math.min(o.run - 0.2, o.t1 || o.run / 2)) : o.run, zm = o.za + (o.zb - o.za) * r1 / o.run; go(p, g, r1, z, zm); p = mv(p, g, r1); pl.push(p);
  if(o.tn){ const t = Math.sign(o.tn), l = Math.max(o.w, o.tl); if(Math.abs(o.tn) === 1){ flat(mv(p, g, 0, t * (l - o.w) / 2), g, l, l, zm); pl.push(mv(p, g, l - o.w / 2)); p = mv(p, g, l - o.w / 2, t * (l - o.w / 2)); g += t; } else { const c = o.w + 0.1; flat(mv(p, g, 0, t * c / 2), g, l, o.w + c, zm); pl.push(mv(p, g, l / 2), mv(p, g, l / 2, t * c)); p = mv(p, g, 0, t * c); g += 2; } pl.push(p); go(p, g, o.run - r1, zm, o.zb); p = mv(p, g, o.run - r1); pl.push(p); }
  const Q = pl.map(W); if(o.za > o.zb){ O.reverse(); Q.reverse(); } return {sg:O, pl:Q.flat()};
}
// A way that is not simply straight ahead, or one more at the same place. q: its door, or else e0: the open edge
function _afShaped(C, key, en, y, q, e0){
  const {z, u, h, D, typed, L} = C, ex = !!q ? key !== q.o.id : key !== "edge", b = q ? q.b : 0, sp = _afSpan(h, b, en, y), M = q ? q.wy : null, ou = q ? !!M.ou && !(b > 0) : true, st = sp.k === "steps", W = q ? q.W + 2 * DW_AF_ST.side : 1.2, w = Math.min(y.w || (ex || e0 ? 1.2 : W), e0 ? Math.max(0.3, e0.l) : 99);
  const main = !ex ? null : q ? {w:M.w || W, on:q.e !== "none" && !M.to} : L.find(k => k.key === "edge" && !k.hid), side = DW_AF_TO[y.to] || 0, along = /^[lr]$/.test(y.to), lf = q ? q.lf : 0, away = ou && q && lf > 0 && !q.into, ld = q ? y.ld != null ? y.ld : typed != null && !ou ? typed : Math.max(DW_AF_ST.ld, (ou ? away : q.into) ? lf + 0.1 : 0) : along ? y.ld != null ? y.ld : DW_AF_ST.ld : 0;
  const s = ou ? -1 : 1, run = Math.max(0.05, sp.run), tn = st ? 0 : DW_AF_TN[y.tn] || 0; let S, v0 = 0, U; if(q){ U = ou ? [-q.nx, -q.ny] : [q.nx, q.ny]; S = ou ? q.So : q.S; if(!along && side && main && main.on) v0 = s * side * (main.w / 2 + w / 2 + 0.02); }
  else { U = [e0.nx, e0.ny]; const k = Math.max(0, (e0.l - w) / 2); let sh = y.sh; if(!sh && main){ const c = ((main.w + w) / 2 + 0.1) * (side || 1), m0 = Math.max(-(e0.l - main.w) / 2, Math.min((e0.l - main.w) / 2, dwAfWy(z, "edge").sh)), T = [m0 + c, m0 - c]; sh = T.find(v => Math.abs(v) <= k + 1e-6); if(sh == null) sh = T[0]; } sh = Math.max(-k, Math.min(k, sh)); S = [e0.x + (-U[1] * -sh) * u, e0.y + (U[0] * -sh) * u]; }
  const P = _afPath({S, at:!!q, u:U, k:u, dw:q ? Math.max(W, main && main.on ? main.w : 0) : Math.max(1.2, w), ld, w, run, to:along ? s * side : 0, v0, tn:ou ? -tn : tn, t1:ou && tn && y.t1 ? run - y.t1 : y.t1, tl:y.tl || DW_AF_TL, za:ou ? h : b, zb:ou ? b : h, kind:sp.k, n:sp.n, go:sp.go});
  if(q && !ou){ const t = q.r.T / u / 2 + 0.07; P.sg.unshift({k:"flat", x:q.S[0] - q.nx * t * u, y:q.S[1] - q.ny * t * u, a:Math.atan2(q.ny, q.nx), w:q.W, ld:t, run:0, n:0, go:0, b, h:b, bk:0, thr:1}); }
  return {id:q ? q.o.id : "", key, tag:q ? q.o.tag || "" : "", ex, x:S[0], y:S[1], a:Math.atan2(U[1], U[0]), w, ld, run, n:sp.n, go:sp.go || DW_AF_ST.go, ask:!st && !!(y.l || y.s), mt:y.mt, sf:y.sf, kb:y.kb && !st, b, h, k:sp.k, sl:sp.sl, bk:0, free:0, tight:"", short:!!q && (ou ? away : q.into) && (along ? Math.max(ld, w) : ld) < lf - 0.01, auto:false, hid:false, out:ou, ou:!!q && ou, en, to:y.to, tn:st ? "" : y.tn, sg:P.sg, pl:P.pl, rs:[false, false]};
}
// A ramp or a stair of the drawing that was made the way onto this floor: where it was placed by hand
function _afHand(C, f){
  if(!f || !f.p || !f.p.af || !/^(ramp|stair)$/.test(f.k)) return null; const {z, u, h, Z} = C, K = DW_FX[f.k], w = Number(f.w) > 0 ? Number(f.w) : K.w, dp = Number(f.dp) > 0 ? Number(f.dp) : K.dp, a = (Number(f.a) || 0) * Math.PI / 180 + Math.PI / 2, c = Math.cos(a), s = Math.sin(a), X = Number(f.x), Y = Number(f.y), at = t => [X + c * t * u, Y + s * t * u], top = [0.1, 0.3, 0.6].map(t => at(dp / 2 + t)).find(p => _afAt(Z, p[0], p[1])); if((top ? _afAt(Z, top[0], top[1]) : _afAt(Z, X, Y)) !== z) return null;
  const y = dwAfWy(z, "fx_" + f.id), st = f.k === "stair", n = st ? Math.max(2, Math.round(Number(f.p.n) > 0 ? Number(f.p.n) : Math.ceil(h / DW_AF_ST.rise - 1e-6))) : 0, p = at(-dp / 2); return {id:"", key:"fx_" + f.id, fx:f.id, tag:"", x:p[0], y:p[1], a, w, ld:0, run:dp, n, go:st ? dp / (n - 1) : DW_AF_ST.go, ask:!st, mt:y.mt, sf:y.sf, kb:y.kb && !st, b:0, h, k:st ? "steps" : "ramp", sl:dp / h, bk:0, free:0, tight:"", auto:false, hid:false, out:_afAt(Z, X, Y) !== z, en:st ? "steps" : "", rs:[false, false]};
}
// What stands where when all are laid: handrails, open sides of platforms, and what is wrong
function _afNm(q){ return `The ${q.k === "steps" ? "steps" : "ramp"} ${q.fx ? "placed by hand" : `at ${q.tag || (q.id ? "the door" : "the open edge")}`}`; }
function _afParts(q){ const B = []; _afSg(q).forEach(s => { if(s.ld > 0.001) B.push({f:1, z:s.b, q:s, a:0, b:s.ld}); if(s.run > 0.001) B.push({z:s.h, q:s, a:s.ld, b:s.ld + s.run}); }); const t = _afSg(q)[_afSg(q).length - 1]; if(!q.ou && t.run > 0) B.push({f:1, z:q.h, q:t, a:t.ld + t.run, b:t.ld + t.run + 0.6}); return B; }
function _afMeet(p, q, u){ const A = _afParts(p), B = _afParts(q), box = o => dwAfBox(o.q, u, o.a + 0.01, o.b - 0.01, o.q.w - 0.02); return A.some(a => B.some(b => !(a.f && b.f && Math.abs(a.z - b.z) < 0.02) && _afCross(box(a), box(b)))); }
function _afPts(B, u){ const e = (i, j) => Math.hypot(B[i][0] - B[j][0], B[i][1] - B[j][1]) / u, nx = Math.max(1, Math.ceil(e(0, 1) / 0.15)), ny = Math.max(1, Math.ceil(e(0, 3) / 0.15)), O = []; for(let i = 0; i <= nx; i++) for(let j = 0; j <= ny; j++){ const s = i / nx, t = j / ny; O.push([B[0][0] + (B[1][0] - B[0][0]) * s + (B[3][0] - B[0][0]) * t, B[0][1] + (B[1][1] - B[0][1]) * s + (B[3][1] - B[0][1]) * t]); } return O; }
function _afFit(q, L, C){
  const {z, u, m, Z} = C, S = _afSg(q).filter(s => !s.thr), nm = _afNm(q), nt = q.k === "steps" ? "do" : "does", end = S[S.length - 1], in1 = s => { const e = s.dl ? 0.13 : 0.03; return dwAfBox(s, u, e, s.ld + s.run - e, s.w - 2 * e); }, P = S.flatMap(s => _afPts(in1(s), u));
  if(!q.out){ if(!q.fx && P.some(p => !_dwmIn(p[0], p[1], z.pts)) || q.fx && P.some(p => _afWall(m, u, p[0], p[1], 0))) return `${nm} ${nt} not fit there: a part is outside the raised floor.`; if(!q.fx && P.some(p => _afWall(m, u, p[0], p[1], -0.03))) return `${nm} ${nt} not fit there: a wall is in the way.`; } else { if(P.some(p => _afWall(m, u, p[0], p[1], 0))) return `${nm} ${nt} not fit there: a wall is in the way.`; if(P.some(p => !!_afAt(Z, p[0], p[1])) && !q.fx) return `${nm} ${nt} not fit there: a raised floor is in the way.`; }
  const o = L.find(k => k !== q && !k.hid && _afMeet(q, k, u)); if(o) return `${nm} ${q.k === "steps" ? "run" : "runs"} into ${o.k === "steps" ? "the steps" : "another ramp"}${o.tag ? " at " + o.tag : ""}.`;
  if(!q.ou){ const t = end.ld + end.run, B = _afPts(dwAfBox(end, u, t + 0.03, t + DW_AF_UP, end.w - 0.06), u); if(B.some(p => !_dwmIn(p[0], p[1], z.pts) || _afWall(m, u, p[0], p[1], -0.03))) return `Less than ${DW_AF_UP} m of the floor are left at the top of ${nm.replace("The", "the")}.`; }
  if(q.out && S[0].run > 0 && _afPts(dwAfBox(S[0], u, -DW_AF_UP, -0.03, S[0].w - 0.06), u).some(p => _afWall(m, u, p[0], p[1], 0) || !!_afAt(Z, p[0], p[1]))) return `Less than ${DW_AF_UP} m are free in front of the foot of ${nm.replace("The", "the")}.`; return "";
}
function _afEnd(L, C){
  const {z, u, m} = C, V = L.filter(q => !q.hid); V.forEach(q => { const y = dwAfWy(z, q.key); if(q.fx) q.rs = _afRails(q, y, m, u); if(q.sg){ q.sg.forEach(s => { s.rs = s.run > 0 ? _afRails(Object.assign({}, s, {n:q.n}), y, m, u) : [false, false]; }); q.rs = [0, 1].map(i => q.sg.some(s => s.rs[i])); } if((q.sg || q.fx) && !q.tight) q.tight = _afFit(q, L, C); });
  // a platform one can fall from has a rail along its open sides when the way has one at all
  const A = V.flatMap(q => _afSg(q).map(s => dwAfBox(s, u, 0, s.ld + s.run).flat())); V.forEach(q => { if(!q.sg || !q.out) return; const G = []; q.sg.filter(s => !s.run && s.h - q.b > 0.2).forEach(s => { const B = dwAfBox(s, u, 0, s.ld), me = B.flat(), cx = (B[0][0] + B[2][0]) / 2, cy = (B[0][1] + B[2][1]) / 2; B.forEach((a, i) => { const c = B[(i + 1) % 4], l = Math.hypot(c[0] - a[0], c[1] - a[1]) / u, ex = (c[0] - a[0]) / l, ey = (c[1] - a[1]) / l; let nx = ey / u, ny = -ex / u; if((a[0] - cx) * nx + (a[1] - cy) * ny < 0){ nx = -nx; ny = -ny; } const n = Math.max(1, Math.round(l / 0.1)); let at = null; for(let k = 0; k <= n; k++){ const f = (k + 0.5) / n, x = a[0] + (c[0] - a[0]) * f + nx * 0.05 * u, y = a[1] + (c[1] - a[1]) * f + ny * 0.05 * u, ok = k < n && !A.some(p => p.some((v, j) => v !== me[j]) && _dwmIn(x, y, p)) && !_afWall(m, u, x, y, 0.06) && !_dwmIn(x, y, z.pts); if(ok){ if(at == null) at = k; } else if(at != null){ if((k - at) * l / n > 0.25){ const p = t => [a[0] + ex * l * t / n - nx * 0.045 * u, a[1] + ey * l * t / n - ny * 0.045 * u], P0 = p(at), P1 = p(k); G.push({x0:P0[0], y0:P0[1], x1:P1[0], y1:P1[1], z:s.h, l:(k - at) * l / n}); } at = null; } } }); }); if(q.rs.some(Boolean)) q.gd = G; else if(G.length) q.drop = 1; });
}
// Do two four-cornered places overlap?
function _afCross(A, B){ return ![A, B].some(P => P.some((p, i) => { const q = P[(i + 1) % P.length], nx = q[1] - p[1], ny = p[0] - q[0], v = L => L.map(c => c[0] * nx + c[1] * ny), a = v(A), b = v(B); return Math.max(...a) <= Math.min(...b) || Math.max(...b) <= Math.min(...a); })); }
function _afSign(p){ let a = 0; for(let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) a += p[j] * p[i + 1] - p[i] * p[j + 1]; return a < 0 ? -1 : 1; }
// Is there wall at this point, or nearer than t metres to it?
function _afWall(m, u, x, y, t){ const e = t * u; return m.recs.some(r => { const vx = x - r.w.a[0], vy = y - r.w.a[1], s = vx * r.dir[0] + vy * r.dir[1], v = vx * r.nrm[0] + vy * r.nrm[1]; return s > r.ta - e && s < r.tb + e && v > -r.R - e && v < r.L + e; }); }
// How far it is, in metres, to the first wall that is crossed within "to" metres straight ahead from x, y, or at v metres beside it. A wall in which the way there ends is not crossed
function _afToWall(m, u, x, y, nx, ny, v, to){ return Math.min(...[-v, 0, v].map(o => { const X = x - ny * o * u, Y = y + nx * o * u; let best = Infinity; m.recs.forEach(r => { const px = X - r.w.a[0], py = Y - r.w.a[1], s = px * r.dir[0] + py * r.dir[1], c = px * r.nrm[0] + py * r.nrm[1], ds = nx * r.dir[0] + ny * r.dir[1], dc = nx * r.nrm[0] + ny * r.nrm[1]; let a = 0, b = Infinity; [[s, ds, r.ta, r.tb], [c, dc, -r.R, r.L]].forEach(([p, d, lo, hi]) => { if(Math.abs(d) < 1e-9){ if(p <= lo || p >= hi) b = -1; return; } const e = (lo - p) / d, f = (hi - p) / d; a = Math.max(a, Math.min(e, f)); b = Math.min(b, Math.max(e, f)); }); if(b > a + 1e-6 && a / u > 0.05 && b / u < to - 0.01 && a / u < best) best = a / u; }); return best; })); }
// A way's place on the floor, from t0 to t1 along it: 4 corners in the units of k a metre
function dwAfBox(q, k, t0, t1, w){ const c = Math.cos(q.a) * k, s = Math.sin(q.a) * k, v = (w || q.w) / 2, P = (t, n) => [q.x + c * t - s * n, q.y + s * t + c * n]; return [P(t0, -v), P(t1, -v), P(t1, v), P(t0, v)]; }
// Is this ramp or stair of the drawing the way onto a raised floor? Then the floor draws it, at its own height
function dwAfIsWay(f, d){ return !!(f && f.p && f.p.af) && dwUpm(d) > 0 && (d.zones || []).some(z => dwAfOk(z) && dwAfWays(z, d).some(q => q.fx === f.id)); }
const _afFxP0 = _dwaFxPrims; _dwaFxPrims = function(f, d, out, C){ return dwAfIsWay(f, d) ? undefined : _afFxP0(f, d, out, C); };
// v379: what is wrong where a door opens over what leads onto the floor
function dwAfShort(q){ return `${q.tag || "The door"} opens over the ${q.k === "steps" ? "steps: the landing is shorter than its leaf" : q.ld < 0.05 ? "ramp: its leaf would meet the slope" : "ramp: the landing is shorter than its leaf"}.`; }
// The part of the raised floor that a way takes the place of
function _afHole(q, k){ return dwAfBox(q, k, -q.bk - 0.05, q.ld + q.run); }
function _afHoles(q, k){ return q.sg ? q.sg.map(s => dwAfBox(s, k, 0, s.ld + s.run)) : [_afHole(q, k)]; }
// v378: is the way at this door outside, before it? Then the door stands at the height of its floor
function dwAfOut(z, id){ const a = z.af || {}, y = (a.wy || {})[id]; if(!y || !y.ou) return false; const e = DW_AF_EN[(a.dr || {})[id]] ? a.dr[id] : a.en; return !!DW_AF_EN[e] && e !== "none" || Object.keys(a.mr || {}).some(k => a.mr[k] && a.mr[k].at === id); }
// A door between two raised floors stands on the lower of them: how high, in metres
function dwAfDoorZ(oi, d){
  if(!oi || oi.o.k === "win" || !(d.zones || []).length) return 0; const u = dwUpm(d) || 1, Z = d.zones.filter(dwAfOk); if(!Z.length) return 0; const r = oi.r, sc = (oi.s0 + oi.s1) / 2, S = [r.L + 0.3 * u, -r.R - 0.3 * u].map(v => { const P = _dwaPt(r, sc, v); return _afAt(Z, P[0], P[1]); }), h = S.map(z => z ? dwAfHt(z) : 0), z1 = !S[0] !== !S[1] ? S[0] || S[1] : null; if(z1 && dwAfOut(z1, oi.o.id)) return dwAfHt(z1); return Math.min(h[0], h[1]);
}
// The floor in those doors: [{p: 8 numbers in drawing units, h}]
function dwAfDoors(d){ const u = dwUpm(d), L = []; if(!(u > 0) || (d.zones || []).filter(dwAfOk).length < 1) return L; dwArchModel(d).O.forEach(oi => { const h = dwAfDoorZ(oi, d), r = oi.r; if(!(h > 0)) return; const e = 0.06 * u, p = []; [[oi.s0, r.L + e], [oi.s1, r.L + e], [oi.s1, -r.R - e], [oi.s0, -r.R - e]].forEach(([s, v]) => p.push(..._dwaPt(r, s, v))); L.push({p, h}); }); return L; }
// How high the floor is under a point (drawing units) for what stands there: the raised floor, or the landing and the steps in it
function dwAfZ(d, x, y){
  const u = dwUpm(d) || 1, z = dw3pRfAt(d, x, y); if(!z) return 0; const H = []; for(const q of dwAfWays(z, d)){ if(q.hid || q.out && !q.fx) continue; const c = Math.cos(q.a), s = Math.sin(q.a), t = ((x - q.x) * c + (y - q.y) * s) / u, v = (-(x - q.x) * s + (y - q.y) * c) / u; if(q.sg){ q.sg.forEach(p => { const o = slWay(Object.assign({}, p, {x:p.x / u, y:p.y / u}), x / u, y / u); if(o != null) H.push(o); }); if(H.length) return Math.max(...H); continue; } if(Math.abs(v) < q.w / 2 && t < q.ld + q.run && (!q.fx || t >= 0)) return slWay(Object.assign({}, q, {x:0, y:0, a:0, bk:1}), t, v) || 0; } return dwAfHt(z);
}

// ── What stands on the slab or on a stand (v377) ────────────────────────────
// What is lifted with the floor by itself stands on its panels. A heavy unit may stand on a steel stand from the slab instead, or on the slab, and the panels are cut out for it
const DW_AF_SIT = {"":"The raised floor", st:"A steel stand from the slab", sl:"The slab, the floor cut out round it"}, DW_AF_GAP = {st:0.005, sl:0.03};      // metres between it and the panels
function dwAfSits(it){ const K = it && !DW3P_NOLIFT.test(it.k) ? dwKind(it.k) : null; if(!K || K.door || K.pole) return false; if(K.rack) return !dwEnIsBox(it); const S = dwMdSize(it); return !!S && !S.sym && !S.wall; }
function dwAfSit(it){ const v = it && it.p && it.p.sit; return v && DW_AF_SIT[v] && dwAfSits(it) ? v : ""; }
// The place it takes, metres: {l: along its front, w: across, h, round}
function dwAfFoot(it, d){ if((dwKind(it.k) || {}).rack){ const E = dwEnGeo(it); return {l:E.D / 1000, w:E.W / 1000, h:E.H / 1000, round:false}; } if(/^(sup_cyl|dc_fm200)$/.test(it.k)) dwGsSync(d); const S = dwMdSize(it); return S ? {l:S.D / 1000, w:S.W / 1000, h:S.H / 1000, round:!!S.M.round} : null; }
// The openings in a raised floor for them: [{it, on, x, y (drawing units), a, l, w (the opening, metres), sl, sw (the stand), F (its own place), h}]
function dwAfOpens(z, d){
  const u = dwUpm(d), L = []; if(!(u > 0) || !dwAfOk(z)) return L; (d.items || []).forEach(it => {
    if(!it.p || !it.p.sit) return; const on = dwAfSit(it); if(!on || dw3pRfAt(d, it.x, it.y) !== z) return; const F = dwAfFoot(it, d), p = it.p; if(!F || !(F.l > 0 && F.w > 0)) return; const g = p.sitc != null && p.sitc !== "" && Number(p.sitc) >= 0 ? Number(p.sitc) / 1000 : DW_AF_GAP[on], r = v => F.round ? Math.ceil((v * 1000 + 100) / 50 - 1e-6) / 20 : v, sl = on === "st" ? (_afNum(p.sitl) || 0) / 1000 || r(F.l) : F.l, sw = on === "st" ? (_afNum(p.sitw) || 0) / 1000 || r(F.w) : F.w;
    L.push({it, on, x:Number(it.x), y:Number(it.y), a:F.round ? 0 : (Number(it.a) || 0) * Math.PI / 180, l:sl + 2 * g, w:sw + 2 * g, sl, sw, F, h:dwAfHt(z)});
  }); return L;
}
function _afOpenBox(o, k){ return dwAfBox(o, k, -o.l / 2, o.l / 2); }
// Every opening in a raised floor: at its ways when they are chosen, and round what does not stand on it
function dwAfHoles(z, d, u){ return (dwAfO(z).on ? dwAfWays(z, d).filter(q => (!q.out || q.fx) && !q.hid).flatMap(q => _afHoles(q, u)) : []).concat(dwAfOpens(z, d).map(o => _afOpenBox(o, u))); }
// The part of the outline P inside the outline h (no hollow corners)
function _afCut(P, h){ const g = slArea(h) < 0 ? h.slice().reverse() : h; for(let i = 0; i < g.length && P.length > 2; i++) P = slClip(P, g[i], g[(i + 1) % g.length]); return P.length > 2 ? P : []; }
// The edge trim round the openings of what stands on the slab, metres: two openings that meet have one edge
function dwAfTrim(z, d){
  const u = dwUpm(d), O = dwAfOpens(z, d).filter(o => o.on === "sl"); if(!O.length) return 0; const H = dwAfHoles(z, d, u).map(h => h.flat()), B = O.map(o => _afOpenBox(o, u)); let l = 0;
  B.forEach(b => { const me = b.flat(), k0 = H.findIndex(h => h.every((v, i) => Math.abs(v - me[i]) < 1e-9)); b.forEach((a, i) => { const c = b[(i + 1) % 4], L = Math.hypot(c[0] - a[0], c[1] - a[1]) / u, n = Math.max(1, Math.ceil(L / 0.02)); for(let k = 0; k < n; k++){ const f = (k + 0.5) / n, x = a[0] + (c[0] - a[0]) * f, y = a[1] + (c[1] - a[1]) * f; if(_dwmIn(x, y, z.pts) && !H.some((h, j) => j !== k0 && _dwmIn(x, y, h))) l += L / n; } }); }); return l;
}

// ── Counting ────────────────────────────────────────────────────────────────
const _afFloor0 = dwMepFloor; dwMepFloor = window.dwMepFloor = function(z, d){
  const F = _afFloor0(z, d); if(!F || F.big) return F; const u = dwUpm(d), Q = dwAfHoles(z, d, u); if(!Q.length) return F;
  const {ts, ox, oy, b} = F, p = z.pts, e = ts * 0.004, i0 = Math.floor((b.x0 - ox) / ts), i1 = Math.ceil((b.x1 - ox) / ts), j0 = Math.floor((b.y0 - oy) / ts), j1 = Math.ceil((b.y1 - oy) / ts), R = Q.map(h => h.flat()), B = R.map(_dwmBox), gone = (x, y, me) => R.some((r, j) => j !== me && _dwmIn(x, y, r)), pf = dwMepPerfAt(d, p, ox, oy, ts); let full = 0, cut = 0;
  const left = (x, y) => { let n = 0; for(let i = 0; i < 12; i++) for(let j = 0; j < 12; j++){ const X = x + (i + 0.5) / 12 * ts, Y = y + (j + 0.5) / 12 * ts; if(_dwmIn(X, Y, p) && !gone(X, Y) && ++n > 1) return true; } return false; };
  // a panel that an opening touches is a cut one, and one of which nothing is left is not there
  for(let i = i0; i < i1; i++) for(let j = j0; j < j1; j++){ if(pf.has(i + "," + j)) continue; const x = ox + i * ts, y = oy + j * ts, k = [[x + e, y + e], [x + ts - e, y + e], [x + ts - e, y + ts - e], [x + e, y + ts - e]].filter(c => _dwmIn(c[0], c[1], p)).length; if(!k && !_dwmIn(x + ts / 2, y + ts / 2, p)) continue; const sq = [[x, y], [x + ts, y], [x + ts, y + ts], [x, y + ts]], hit = Q.some((h, q) => B[q].x0 < x + ts && B[q].x1 > x && B[q].y0 < y + ts && B[q].y1 > y && Math.abs(slArea(_afCut(sq, h))) > ts * ts * 0.004); if(!hit){ if(k === 4) full++; else cut++; } else if(left(x, y)) cut++; }
  const nodes = F.nodes.filter(n => !gone(n[0], n[1])), key = (x, y) => Math.round(x / ts * 50) + "," + Math.round(y / ts * 50), seen = new Set(nodes.map(n => key(n[0], n[1]))), put = (x, y, me) => { const k = key(x, y); if(!seen.has(k) && _dwmIn(x, y, p) && !gone(x, y, me)){ seen.add(k); nodes.push([x, y]); } };
  Q.forEach((h, me) => h.forEach((a, i) => { const c = h[(i + 1) % h.length]; put(a[0], a[1], me); [[0, ox], [1, oy]].forEach(([k, o]) => { const lo = Math.min(a[k], c[k]), hi = Math.max(a[k], c[k]); if(hi - lo < e) return; for(let g = Math.ceil((lo - o) / ts); o + g * ts < hi; g++){ const t = (o + g * ts - a[k]) / (c[k] - a[k]), q = [a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t]; put(q[0], q[1], me); } }); }));
  return Object.assign({}, F, {full, cut, nodes, ped:nodes.length, gone:Q});
};
// The open edges of a raised floor, metres: no wall and no other raised floor beside them, and the sides of its steps
function dwAfEdge(z, d){
  const u = dwUpm(d); if(!(u > 0)) return 0; const m = dwArchModel(d), Z = (d.zones || []).filter(dwAfOk), h = dwAfHt(z), p = z.pts, s = _afSign(p); let l = 0;
  for(let i = 0; i < p.length; i += 2){ const a = [p[i], p[i + 1]], b = [p[(i + 2) % p.length], p[(i + 3) % p.length]], L = Math.hypot(b[0] - a[0], b[1] - a[1]) / u, n = Math.max(1, Math.round(L / 0.2)); if(!(L > 0)) continue; const nx = (b[1] - a[1]) / L * s, ny = -(b[0] - a[0]) / L * s; for(let k = 0; k < n; k++){ const f = (k + 0.5) / n, x = a[0] + (b[0] - a[0]) * f + nx * 0.06, y = a[1] + (b[1] - a[1]) * f + ny * 0.06, o = _afAt(Z, x, y); if(!_afWall(m, u, x, y, 0.06) && !(o && dwAfHt(o) > h - 0.02)) l += L / n; } }
  const W = dwAfWays(z, d).filter(q => !q.hid && !q.auto); if(!W.some(q => q.sg || q.fx)){ W.forEach(q => { l += q.out ? 0 : 2 * (q.ld + q.run); }); return l; }
  // v378: ways in parts, or two that share a landing: the edges the floor has beside them, measured
  const P = W.filter(q => !q.out || q.fx).flatMap(q => _afSg(q).map(s => ({s, up:s.run > 0 && s.h > h - 0.02, B:q.sg ? dwAfBox(s, u, 0, s.ld + s.run) : _afHole(q, u)}))), F = P.map(q => q.B.flat()); P.forEach((q, me) => q.B.forEach((a, i) => { if(q.up && i === 1) return; const c = q.B[(i + 1) % 4], L = Math.hypot(c[0] - a[0], c[1] - a[1]) / u, n = Math.max(1, Math.ceil(L / 0.05)), g = slArea(q.B) < 0 ? -1 : 1, nx = (c[1] - a[1]) / L * g, ny = -(c[0] - a[0]) / L * g; if(!(L > 0.01)) return; for(let k = 0; k < n; k++){ const f = (k + 0.5) / n, x = a[0] + (c[0] - a[0]) * f + nx * 0.01, y = a[1] + (c[1] - a[1]) * f + ny * 0.01; if(_dwmIn(x, y, p) && !F.some((o, j) => j !== me && _dwmIn(x, y, o)) && !_afWall(m, u, x + nx * 0.05, y + ny * 0.05, 0.03)) l += L / n; } })); return l;
}
// Stringers: one between two pedestals along each line of the grid
function dwAfStr(z, d, F){ F = F || dwMepFloor(z, d); if(!F || F.big) return 0; const p = z.pts; let l = 0; const R = (F.gone || []); const cut = (x0, y0, x1, y1) => { let S = [[x0, y0, x1, y1]]; R.forEach(h => { S = S.flatMap(q => _afClip(q, h, true)); }); S.forEach(q => { l += Math.hypot(q[2] - q[0], q[3] - q[1]); }); }; for(let x = F.ox + Math.ceil((F.b.x0 - F.ox) / F.ts) * F.ts; x < F.b.x1; x += F.ts) _dwmClip(p, true, x, F.b.y0, F.b.y1).forEach(s => cut(x, s[0], x, s[1])); for(let y = F.oy + Math.ceil((F.b.y0 - F.oy) / F.ts) * F.ts; y < F.b.y1; y += F.ts) _dwmClip(p, false, y, F.b.x0, F.b.x1).forEach(s => cut(s[0], y, s[1], y)); return Math.ceil(l / F.ts - 1e-6); }
// The length of a line [x0, y0, x1, y1] inside a four-cornered outline; with `out`, the pieces outside it
function _afClip(s, h, out){ let a = 0, b = 1; const dx = s[2] - s[0], dy = s[3] - s[1], L = Math.hypot(dx, dy), g = slArea(h) < 0 ? h.slice().reverse() : h; for(let i = 0; i < g.length; i++){ const p = g[i], q = g[(i + 1) % g.length], ex = q[0] - p[0], ey = q[1] - p[1], f = ex * (s[1] - p[1]) - ey * (s[0] - p[0]), k = ex * dy - ey * dx; if(Math.abs(k) < 1e-12){ if(f < 0){ a = 1; b = 0; break; } continue; } const t = -f / k; if(k > 0) a = Math.max(a, t); else b = Math.min(b, t); }
  if(out){ const P = t => [s[0] + dx * t, s[1] + dy * t], o = []; if(a >= b) return [s]; if(a > 1e-6) o.push([s[0], s[1], ...P(a)]); if(b < 1 - 1e-6) o.push([...P(b), s[2], s[3]]); return o; } return a < b ? (b - a) * L : 0;
}

// ── On the plan ─────────────────────────────────────────────────────────────
// How far the arrow of a way lies from its middle, metres, and which way round its words read
function _afTurn(q){ let a = q.a * 180 / Math.PI; if(a > 90.5) a -= 180; if(a <= -89.5) a += 180; return a; }
function _afArrow(q, d){ const h = dwTxtH(d) * 0.8; return (Math.cos(_afTurn(q) * Math.PI / 180 - q.a) < 0 ? -1 : 1) * Math.max(0, Math.min(q.w * 0.22, q.w / 2 - 1.5 * h / (dwUpm(d) || 1))); }
const _afExtra0 = dwMepZoneExtra; dwMepZoneExtra = window.dwMepZoneExtra = function(z, d, out){
  const n = out.length, r = _afExtra0(z, d, out); if(!dwAfOk(z)) return r; const u = dwUpm(d), W = dwAfO(z).on ? dwAfWays(z, d).filter(q => !q.hid) : [], T0 = dwAfOpens(z, d); if(!W.length && !T0.length) return r;
  const H = dwAfHoles(z, d, u); for(let i = n; i < out.length; i++){ const P = out[i]; if(P.t !== "l") continue; let S = []; for(let k = 0; k < P.segs.length; k += 4) S.push(P.segs.slice(k, k + 4)); H.forEach(h => { S = S.flatMap(s => _afClip(s, h, true)); }); P.segs = S.flat(); }
  T0.forEach(o => { out.push({t:"p", pts:_afOpenBox(o, u).flat(), z:true, st:"#455A64", lw:0.25, dash:o.on === "sl" ? [1.2, 0.8] : null}); });      // v377: dashed where the floor is cut out, a full line round a stand
  W.forEach(q => { if(q.sg) return _afPlanSg(q, d, out);
    const T = (t, v) => { const c = Math.cos(q.a) * u, s = Math.sin(q.a) * u; return [q.x + c * t - s * v, q.y + s * t + c * v]; }, seg = (a, b) => [...T(a[0], a[1]), ...T(b[0], b[1])], w = q.w / 2, e = q.ld + q.run, S = [];
    S.push(...seg([0, -w], [e, -w]), ...seg([0, w], [e, w]), ...seg([e, -w], [e, w])); if(q.k === "steps") for(let i = 0; i < q.n; i++) S.push(...seg([q.ld + i * q.go, -w], [q.ld + i * q.go, w])); else S.push(...seg([q.ld, -w], [q.ld, w])); q.rs.forEach((on, i) => { if(on){ const v = (i ? -1 : 1) * (w - 0.045); S.push(...seg([q.ld, v], [e, v])); } });      // v377: a handrail is a line along its side
    out.push({t:"l", segs:S, st:"#455A64", lw:0.2}); const a0 = q.ld > 0.4 ? Math.min(0.12, q.ld * 0.15) : q.ld - 0.1, a1 = e + (q.k === "steps" ? 0.12 : -0.15), k = Math.min(0.14, q.w * 0.12);
    // the arrow and its words lie beside the middle of the way: there is the mark of the door
    const h = dwTxtH(d) * 0.8, o = 0.65 * h; const ang = _afTurn(q), g = ang * Math.PI / 180, v0 = _afArrow(q, d), s = q.k === "steps" ? `UP ${q.n}R` : `UP ${q.en === "r7" && !q.ask ? "8°" : "1:" + dwRound(q.sl, 1)}`, hw = h / u * dwTextEm(s, true) * 0.6 + 0.05, ta = q.k !== "steps" ? q.ld + q.run / 2 : q.ld > 0.4 ? Math.max(q.ld / 2, q.ld - hw + 0.04) : -0.3, P = T(ta, v0), on = [Math.max(0, e - hw - ta) * u, Math.max(0, ta - hw) * u];
    out.push({t:"l", segs:[...seg([a0, v0], [a1, v0]), ...seg([a1, v0], [a1 - k, v0 + k * 0.6]), ...seg([a1, v0], [a1 - k, v0 - k * 0.6])], st:"#455A64", lw:0.25});
    out.push({t:"x", s, x:P[0] - Math.sin(g) * o, y:P[1] + Math.cos(g) * o, h, r:Math.round(ang * 10) / 10, al:"c", va:"b", co:"#37474F", b:true, halo:true, lb:{p:4.6, o, fb:Math.cos(g - q.a) < 0 ? [on[1], on[0]] : on}});      // fb: along its own way, no further
  }); return r;
};
// v378: a way in parts: every part with its edges, one arrow through all of them, the words on the longest
function _afPlanSg(q, d, out){
  const u = dwUpm(d), S = [], R = q.sg.filter(s => s.run > 0), big = R.slice().sort((a, b) => b.run - a.run)[0]; q.sg.forEach(s => { if(s.thr) return; const w = s.w / 2, e = s.ld + s.run, T = (t, v) => { const c = Math.cos(s.a) * u, n = Math.sin(s.a) * u; return [s.x + c * t - n * v, s.y + n * t + c * v]; }, seg = (a, b) => S.push(...T(a[0], a[1]), ...T(b[0], b[1])); seg([0, -w], [e, -w]); seg([0, w], [e, w]); seg([0, -w], [0, w]); seg([e, -w], [e, w]); if(s.k === "steps") for(let i = 1; i < s.n - 1; i++) seg([i * s.go, -w], [i * s.go, w]); if(s.run > 0) (s.rs || []).forEach((on, i) => { if(on){ const v = (i ? -1 : 1) * (w - 0.045); seg([0, v], [e, v]); } }); }); (q.gd || []).forEach(g => S.push(g.x0, g.y0, g.x1, g.y1));
  out.push({t:"l", segs:S, st:"#455A64", lw:0.2}); const A = [], P = q.pl, n = P.length; for(let i = 0; i + 3 < n; i += 2) if(Math.hypot(P[i + 2] - P[i], P[i + 3] - P[i + 1]) > 0.01 * u) A.push(P[i], P[i + 1], P[i + 2], P[i + 3]); if(A.length){ const k = Math.min(0.14, q.w * 0.12) * u, x1 = A[A.length - 2], y1 = A[A.length - 1], g = Math.atan2(y1 - A[A.length - 3], x1 - A[A.length - 4]), c = Math.cos(g), s = Math.sin(g); A.push(x1, y1, x1 - k * c - k * 0.6 * s, y1 - k * s + k * 0.6 * c, x1, y1, x1 - k * c + k * 0.6 * s, y1 - k * s - k * 0.6 * c); out.push({t:"l", segs:A, st:"#455A64", lw:0.25}); }
  if(!big) return; const h = dwTxtH(d) * 0.8, o = 0.65 * h, ang = _afTurn(big), g = ang * Math.PI / 180, s = q.k === "steps" ? `UP ${q.n}R` : `UP ${q.en === "r7" && !q.ask ? "8\u00B0" : "1:" + dwRound(q.sl, 1)}`, x = big.x + Math.cos(big.a) * big.run / 2 * u, y = big.y + Math.sin(big.a) * big.run / 2 * u, hw = h / u * dwTextEm(s, true) * 0.6 + 0.05, on = [Math.max(0, big.run / 2 - hw) * u, Math.max(0, big.run / 2 - hw) * u];
  out.push({t:"x", s, x:x - Math.sin(g) * o, y:y + Math.cos(g) * o, h, r:Math.round(ang * 10) / 10, al:"c", va:"b", co:"#37474F", b:true, halo:true, lb:{p:4.6, o, fb:on}});
}
const _afPrims0 = dwZonePrims; dwZonePrims = window.dwZonePrims = function(z, d){
  const L = _afPrims0(z, d); if(!dwAfOk(z) || !z.af) return L; const i = L.findIndex(q => q.t === "x" && q.lb && q.lb.p === 4); if(i < 0) return L; const O = dwAfO(z), t = L[i], s = [`+${Math.round(dwAfHt(z) * 1000)} mm`, O.t ? O.T.mk ? `${O.T.mk} ${O.T.s}` : O.T.lb : "", O.cl ? `class ${O.cl}` : ""].filter(Boolean).join(", "), a = (Number(t.r) || 0) * Math.PI / 180, dy = t.h * 1.35;
  if(!a){ L[i] = Object.assign({}, t, {s2:s}); return L; }      // the two lines are one text: they go together where there is room
  L.splice(i + 1, 0, Object.assign({}, t, {s, x:t.x + Math.sin(a) * dy, y:t.y - Math.cos(a) * dy, h:t.h * 0.78, b:false, lb:undefined})); delete L[i + 1].lb; return L;
};
// Numbers and names keep clear of the steps, the ramps and their arrows; a name does not stand inside one either (nm: a line that is not drawn, for names alone). The words of a way keep clear of the reader and the button beside its door
const _afLn0 = dwLbLines; dwLbLines = function(d, V, cab, tray, arch){
  const L = _afLn0(d, V, cab, tray, arch); if(V && V.zones === false) return L; const u = dwUpm(d); if(!(u > 0)) return L;
  const R = dwSymR(d), S = d.szo ? (Number(d.sym) || 6) / (Number(d.szo.sym) || 6) : 1; let D = null;
  _afPlan(d).forEach(z => dwAfWays(z, d).forEach(q => { if(q.hid) return; D = D || (d.items || []).filter(it => (dwKind(it.k) || {}).door); D.forEach(it => { const x = Number(it.x) || 0, y = Number(it.y) || 0; if(Math.hypot(x - q.x, y - q.y) > 1.2 * u) return; const g = (Number(it.a) || 0) * Math.PI / 180, c = Math.cos(g), s = Math.sin(g); dwDoorPartsAt(it, S).forEach(p => { const X = x + R * (p.x * c - p.y * s), Y = y + R * (p.x * s + p.y * c), r = R * p.s * 0.8; L.push([X - r, Y - r, X + r, Y + r, X + r, Y - r, X - r, Y + r]); }); }); if(q.sg){ q.sg.forEach(p => { if(p.thr) return; const h = dwAfBox(p, u, 0, p.ld + p.run), X = [...h[0], ...h[2], ...h[1], ...h[3]]; X.nm = 1; L.push([...h[0], ...h[1], ...h[2], ...h[3]], X); }); for(let i = 0; i + 3 < q.pl.length; i += 2) L.push(q.pl.slice(i, i + 4)); return; } const h = _afHole(q, u), e = q.ld + q.run, at = t => { const k = dwAfBox(q, u, t, t); return [...k[0], ...k[2]]; }, X = [...h[0], ...h[2], ...h[1], ...h[3]]; X.nm = 1; L.push([...h[0], ...h[1], ...h[2], ...h[3]], X); if(q.k === "steps") for(let i = 0; i < q.n; i++) L.push(at(q.ld + i * q.go)); else if(q.ld > 0) L.push(at(q.ld)); const c = dwAfBox(q, u, 0, e, 2 * Math.abs(_afArrow(q, d))), v = _afArrow(q, d) < 0; L.push(v ? [...c[0], ...c[1]] : [...c[3], ...c[2]]); })); return L;
};
// The number of a door stands on the side where no steps and no ramp begin, clear of its leaf
const _afOpen0 = _dwaOpenPrims; _dwaOpenPrims = function(oi, d, out, C, tags){
  const n = out.length; _afOpen0(oi, d, out, C, tags); const t = out[out.length - 1]; if(!tags || out.length === n || oi.o.k === "win" || !t.lb || t.lb.p !== 3) return; const q = _afAtDoor(oi.o.id, d); if(!q) return;
  const c = Math.cos(q.a), s = Math.sin(q.a), v = (t.x - q.x) * c + (t.y - q.y) * s; if(v > 0){ const st = oi.o.st || "single", W = oi.s1 - oi.s0, k = 2 * v + oi.r.T + (st === "single" ? W : st === "double" ? W / 2 : 0); t.x -= c * k; t.y -= s * k; }      // it opens to that side: in front of the leaf
};
function _afPlan(d){ return (d.zones || []).filter(z => dwAfOk(z) && dwAfO(z).on); }      // the raised floors whose ways the plan shows; those of older drawings have them in 3D alone
function _afAtDoor(id, d){ if(!(dwUpm(d) > 0)) return null; for(const z of _afPlan(d)){ const q = dwAfWays(z, d).find(w => w.id === id && !w.hid && (!w.out || w.ou)); if(q) return q; } return null; }
if(typeof dwArchRender === "function"){ const _afArch0 = dwArchRender; dwArchRender = window.dwArchRender = function(force){ const E = _dwE, d = E && E.d, k = d ? _afPlan(d).flatMap(z => dwAfWays(z, d).filter(q => !q.hid && (!q.out || q.ou)).map(q => q.id + (q.ou ? "o" : ""))).sort().join() : ""; if(E && (E._afK || "") !== k){ E._afK = k; force = true; } return _afArch0(force); }; }

// ── In 3D ───────────────────────────────────────────────────────────────────
// Two by two panels with their joints, in grey: the colour of the finish comes over it
const _afCv = {};
function _afCanvas(fin){
  if(dw3CvOk(_afCv[fin])) return _afCv[fin]; const N = 512, H = N / 2, cv = document.createElement("canvas"); cv.width = cv.height = N; const g = dw3Cv(cv), R = _dwRlRnd(fin.length * 97 + fin.charCodeAt(0) * 31 + fin.charCodeAt(1)), gy = (v, a) => `rgba(${v},${v},${v},${a})`, dots = (n, lo, hi, a, s) => { for(let i = 0; i < n; i++){ g.fillStyle = gy(Math.round(lo + R() * (hi - lo)), a); g.fillRect(R() * N, R() * N, s * (0.6 + R()), s * (0.6 + R())); } };
  for(let j = 0; j < 2; j++) for(let i = 0; i < 2; i++){ g.fillStyle = gy(243 + Math.round(R() * 12), 1); g.fillRect(i * H, j * H, H, H); }
  if(fin === "crp"){ for(let y = 0; y < N; y += 3) for(let x = 0; x < N; x += 3){ const q = (x < H) !== (y < H); g.fillStyle = gy(205 + Math.round(R() * 50) - ((q ? x : y) / 3 % 2 ? 22 : 0), 1); g.fillRect(x, y, 3, 3); } }
  else if(fin === "sto" || fin === "cer") { for(let i = 0; i < 46; i++){ const x = R() * N, y = R() * N, r = 16 + R() * 54, v = R() > 0.5 ? 255 : 214, q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, gy(v, 0.3)); q.addColorStop(1, gy(v, 0)); g.fillStyle = q; g.fillRect(x - r, y - r, 2 * r, 2 * r); } dots(2600, 170, 255, 0.35, 1.6); }
  else if(fin === "rub"){ dots(5200, 120, 255, 0.5, 1.8); }
  else if(fin === "stl"){ for(let i = 0; i < 420; i++){ g.fillStyle = gy(215 + Math.round(R() * 40), 0.25); g.fillRect(0, R() * N, N, 1); } for(let j = 0; j < 2; j++) for(let i = 0; i < 2; i++) [[14, 14], [H - 14, 14], [14, H - 14], [H - 14, H - 14]].forEach(([x, y]) => { g.fillStyle = gy(110, 1); g.beginPath(); g.arc(i * H + x, j * H + y, 3.4, 0, 6.2832); g.fill(); }); }
  else { dots(4200, 165, 235, 0.42, 1.7); dots(1500, 120, 190, 0.32, 1.5); }      // the speckle of an antistatic covering
  g.fillStyle = gy(fin === "crp" ? 120 : 62, 1); [0, H].forEach(p => { g.fillRect(p === 0 ? N - 1 : p - 1, 0, 1, N); g.fillRect(p, 0, 1, N); g.fillRect(0, p === 0 ? N - 1 : p - 1, N, 1); g.fillRect(0, p, N, 1); }); g.fillStyle = gy(150, 0.7); [2, H + 2].forEach(p => { g.fillRect(p - 1, 0, 1, N); g.fillRect(0, p - 1, N, 1); });
  return (_afCv[fin] = cv);
}
function _afMat(mat, fin, col, ts, o){
  const T = THREE, F = DW_AF_FIN[fin] || DW_AF_FIN.hpl; let t = null; try{ t = new T.CanvasTexture(_afCanvas(DW_AF_FIN[fin] ? fin : "hpl")); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; t.name = "access floor " + fin; t.repeat.set(1 / (2 * ts), 1 / (2 * ts)); }catch(e){}
  const m = new T.MeshLambertMaterial(Object.assign({color:new T.Color(col || F[1])}, t ? {map:t} : {}, o || {})); m.name = "Raised floor, " + F[0]; m.userData = {rl:{m:F[2]}}; return m;
}
// A solid from flat faces [[p0, p1, p2, p3?], …], each seen from the side where its corners run against the clock
function _afFaces(L){ const T = THREE, P = [], N = [], I = []; L.forEach(f => { const a = f[0], b = f[1], c = f[2], u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(n[0], n[1], n[2]) || 1, o = P.length / 3; f.forEach(p => { P.push(p[0], p[1], p[2]); N.push(n[0] / l, n[1] / l, n[2] / l); }); for(let i = 2; i < f.length; i++) I.push(o, o + i - 1, o + i); }); const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(P, 3)); g.setAttribute("normal", new T.Float32BufferAttribute(N, 3)); g.setIndex(I); return g; }
// The outline of a raised floor in the scene, without its ways: pieces for slShapes
function _afPieces(z, d, X, Y){ const p = [], W = dwAfWays(z, d).filter(q => !q.hid && (!q.out || q.fx)).map(q => _afMap(q, X, Y)); for(let i = 0; i < z.pts.length; i += 2) p.push([X(z.pts[i]), Y(z.pts[i + 1])]); let L = [{p, h:[]}]; W.forEach(q => _afHoles(q, 1).forEach(o => { L = slSub(L, o); })); dwAfOpens(z, d).forEach(o => { L = slSub(L, _afOpenBox(Object.assign({}, o, {x:X(o.x), y:Y(o.y)}), 1)); }); return L; }
const _afDraw0 = dw3pRaisedFloor; dw3pRaisedFloor = window.dw3pRaisedFloor = function(root, z, X, Y, mat, cut){
  if(typeof THREE === "undefined" || !_dw3 || typeof slShapes !== "function") return _afDraw0(root, z, X, Y, mat, cut); const n0 = root.children.length;
  try{ return _afDraw(root, z, X, Y, mat, cut); }catch(e){ console.warn("raised floor", e); while(root.children.length > n0) root.remove(root.children[n0]); return _afDraw0(root, z, X, Y, mat, cut); }
};
function _afDraw(root, z, X, Y, mat, cut){
  const S = _dw3, T = THREE, d = S.d, u = dwUpm(d) || 1, K = _dw3MdKit(mat), O = dwAfO(z), h = dwAfHt(z), F = dwMepFloor(z, d), ts = (Number(z.ts) || 600) / 1000, th = (O.th || 36) / 1000, see = !!(S.opt && S.opt.hid), C = (n, m, x) => K.F ? K.F(n, m, x) : mat(n), G = new T.Group(); G.name = "Raised floor"; root.add(G);
  const add = (g, m, sh) => { const q = new T.Mesh(g, m); q.castShadow = !!sh && !m.transparent; q.receiveShadow = true; G.add(q); return q; };
  if(h <= cut){
    const L = _afPieces(z, d, X, Y), g = new T.ShapeGeometry(slShapes(L)), uv = g.attributes.uv, P = g.attributes.position, ox = X(F ? F.ox : z.pts[0]), oy = Y(F ? F.oy : z.pts[1]); for(let i = 0; i < P.count; i++) uv.setXY(i, P.getX(i) - ox, P.getY(i) - oy);
    const m = _afMat(mat, O.fin || "hpl", z.af && z.af.fc, ts, see ? {transparent:true, opacity:0.3, depthWrite:false} : {}); if(see) m.userData = {}; const top = add(g, m); top.position.z = h; top.userData.af = z.id; if(see){ top.renderOrder = 1; m.side = T.DoubleSide; }
    // the edges: the panels' own side, and under it a closing panel where the floor ends free or beside its steps
    const side = [], fas = [], trim = [], OP = dwAfOpens(z, d).map(o => ({on:o.on, p:_afOpenBox(Object.assign({}, o, {x:X(o.x), y:Y(o.y)}), 1)})), A = dwArchModel(d), un = v => [v[0] * u + S.cx, v[1] * u + S.cy], X1 = S.bl ? dwBldXf(d) : null, Z = (d.zones || []).filter(dwAfOk), inv = X1 ? v => [X1.IX(v[0] + S.cx), X1.IY(v[1] + S.cy)] : un;
    L.forEach(c => { const p = slArea(c.p) < 0 ? c.p.slice().reverse() : c.p; p.forEach((a, i) => { const b = p[(i + 1) % p.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if(l < 0.004) return; const nx = (b[1] - a[1]) / l, ny = -(b[0] - a[0]) / l, n = Math.max(1, Math.ceil(l / 0.25)); let at = null; for(let k = 0; k <= n; k++){ const f = (k + 0.5) / n, x = a[0] + (b[0] - a[0]) * f, y = a[1] + (b[1] - a[1]) * f; let open = k < n && !L.some(o => slDist2(o.p, x + nx * 0.006, y + ny * 0.006)); if(open){ const q = inv([x + nx * 0.05, y + ny * 0.05]), z2 = _afAt(Z, q[0], q[1]); if(_afWall(A, u, q[0], q[1], 0.02) || (z2 && z2 !== z && dwAfHt(z2) > h - 0.02)) open = false; } if(open){ if(at == null) at = k; } else if(at != null){ const s = [a[0] + (b[0] - a[0]) * at / n, a[1] + (b[1] - a[1]) * at / n], e = [a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]; side.push([[s[0], s[1], h - th], [e[0], e[1], h - th], [e[0], e[1], h], [s[0], s[1], h]]); const mx = (s[0] + e[0]) / 2 + nx * 0.006, my = (s[1] + e[1]) / 2 + ny * 0.006, op = OP.find(o => slDist2(o.p, mx, my)); if(op){ if(op.on === "sl"){ const t = 0.024, q = h + 0.0022; trim.push([[s[0] - nx * t, s[1] - ny * t, q], [s[0], s[1], q], [e[0], e[1], q], [e[0] - nx * t, e[1] - ny * t, q]], [[s[0] + nx * 0.0015, s[1] + ny * 0.0015, h - 0.02], [e[0] + nx * 0.0015, e[1] + ny * 0.0015, h - 0.02], [e[0] + nx * 0.0015, e[1] + ny * 0.0015, q], [s[0] + nx * 0.0015, s[1] + ny * 0.0015, q]]); } at = null; continue; } const r = 0.006, S0 = [s[0] - nx * r, s[1] - ny * r], E0 = [e[0] - nx * r, e[1] - ny * r]; fas.push([[S0[0], S0[1], 0], [E0[0], E0[1], 0], [E0[0], E0[1], h - th], [S0[0], S0[1], h - th]]); at = null; } } }); });
    if(side.length){ add(_afFaces(side), C("#7F868C", "matt"), true); if(!see && fas.length) add(_afFaces(fas), C("#A9AFB4", "lam"), true); if(trim.length) add(_afFaces(trim), C("#B9BFC4", "alu"), true); }
  }
  // the pedestals, and the stringers between them: under closed panels nobody sees them, so they are built when what is hidden is shown, when the floor is cut open, and in a file for another program
  if(F && !F.big && (see || h > cut || S.headless && !S.opt.join)) _afPeds(G, z, d, F, O, X, Y, K, h, th, cut, C);
  dwAfWays(z, d).forEach(q => { if(!q.hid) _afWay3(S, G, _afMap(q, X, Y), O, z, K, C, cut); });
  dwAfOpens(z, d).forEach(o => { if(o.on === "st") _afStand(G, Object.assign({}, o, {x:X(o.x), y:Y(o.y)}), K, C, cut, see || h > cut || S.headless && !S.opt.join); });
  return true;
}
function slDist2(p, x, y){ let c = false; for(let i = 0, j = p.length - 1; i < p.length; j = i++){ const a = p[i], b = p[j]; if((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; }
function _afPeds(G, z, d, F, O, X, Y, K, h, th, cut, C){
  const n = F.nodes || [], st = Math.max(1, Math.ceil(n.length / DW3P_PED_MAX)), top = h - th, ph = Math.min(top - 0.012, cut), M = O.T.pc ? C(O.T.pc, "galv") : C("#A8AFB4", "galv"), gk = C("#2B2E31", "rubber"); if(ph > 0.02) for(let i = 0; i < n.length; i += st){ const x = X(n[i][0]), y = Y(n[i][1]); K.box(G, x, y, 0, 0.1, 0.1, 0.014, M, {r:0.002}); K.cyl(G, x, y, 0.014, 0.011, ph - 0.014, M); if(h <= cut){ K.cyl(G, x, y, Math.max(0.01, ph - 0.05), 0.016, 0.012, M); K.box(G, x, y, ph, 0.09, 0.09, 0.009, M); K.box(G, x, y, ph + 0.009, 0.086, 0.086, 0.003, gk); } }
  if(O.st && h <= cut){ const p = z.pts, L = (F.gone || []), bar = s => { let S = [s]; L.forEach(q => { S = S.flatMap(v => _afClip(v, q, true)); }); S.forEach(v => { const x0 = X(v[0]), y0 = Y(v[1]), x1 = X(v[2]), y1 = Y(v[3]), l = Math.hypot(x1 - x0, y1 - y0); if(l < 0.05) return; const g = K.box(G, (x0 + x1) / 2, (y0 + y1) / 2, top - 0.03, l, 0.021, 0.03, M); if(g) g.rotation.z = Math.atan2(y1 - y0, x1 - x0); }); }; let k = 0; for(let x = F.ox + Math.ceil((F.b.x0 - F.ox) / F.ts) * F.ts; x < F.b.x1 && k < 400; x += F.ts, k++) _dwmClip(p, true, x, F.b.y0, F.b.y1).forEach(s => bar([x, s[0], x, s[1]])); for(let y = F.oy + Math.ceil((F.b.y0 - F.oy) / F.ts) * F.ts; y < F.b.y1 && k < 800; y += F.ts, k++) _dwmClip(p, false, y, F.b.x0, F.b.x1).forEach(s => bar([s[0], y, s[1], y])); }
}
// v377: a steel stand from the slab: its frame is level with the panels, a plate closes it under a cylinder and a gasket the gap round it; the legs show with the pedestals
function _afStand(G, o, K, C, cut, see){
  const g = new THREE.Group(), l = o.sl, w = o.sw, h = o.h, b = Math.min(0.05, l / 4, w / 4), M = C("#9BA3A9", "galv"), n = Math.max(2, Math.ceil(l / 1.3 - 1e-6) + 1), top = Math.min(h - 0.06, cut); g.name = "Stand"; g.position.set(o.x, o.y, 0); g.rotation.z = o.a; G.add(g);
  if(h <= cut){ [-1, 1].forEach(s => { K.box(g, 0, s * (w - b) / 2, h - 0.06, l, b, 0.06, M, {r:0.003}); K.box(g, s * (l - b) / 2, 0, h - 0.06, b, w - 2 * b, 0.06, M, {r:0.003}); }); if(o.F.round) K.box(g, 0, 0, h - 0.005, l - 2 * b, w - 2 * b, 0.005, C("#A6ADB3", "galv", "tread"), {r:0}); const e = Math.min(0.02, (o.l - l) / 2), R = C("#2C2F33", "rubber"); if(e > 0.0005) [-1, 1].forEach(s => { K.box(g, 0, s * (w + e) / 2, h - 0.012, o.l, e, 0.01, R, {r:0}); K.box(g, s * (l + e) / 2, 0, h - 0.012, e, w, 0.01, R, {r:0}); }); }
  if(!see || !(top > 0.02)) return; const X = i => -(l - b) / 2 + (l - b) * i / (n - 1); for(let i = 0; i < n; i++) [-1, 1].forEach(s => { K.box(g, X(i), s * (w - b) / 2, 0, 0.12, 0.12, 0.01, M, {r:0.002}); K.box(g, X(i), s * (w - b) / 2, 0.01, b, b, top - 0.01, M, {r:0.003}); });
  if(h > 0.35 && cut > 0.17){ [-1, 1].forEach(s => K.box(g, 0, s * (w - b) / 2, 0.14, l - 2 * b, 0.03, 0.03, M, {r:0.002})); [0, n - 1].forEach(i => K.box(g, X(i), 0, 0.14, 0.03, w - 2 * b, 0.03, M, {r:0.002})); }
}
// v378: a way with all of its parts, as one thing that can be touched
function _afWay3(S, root, q, O, z, K, C, cut){
  const G = new THREE.Group(); G.name = "Way onto the floor"; G.userData.way = {z:z.id, k:q.key}; root.add(G); if(!q.sg) return _afWay(S, G, q, O, z, K, C, cut); q.sg.forEach((s, i) => { if(!s.thr) _afWay(S, G, Object.assign({}, q, s, {sg:null, key:q.key + (i ? "|" + i : ""), rs:s.rs || [false, false]}), O, z, K, C, cut); });
  if(K.tube) (q.gd || []).forEach((g, i) => { const mt = DW_AF_MT[q.mt], St = mt && mt[1] ? C(mt[1], mt[2]) : "steel", r = DW_AF_ST.rail, l = Math.hypot(g.x1 - g.x0, g.y1 - g.y0), n = Math.max(1, Math.ceil(l / 1.3)), P = f => [g.x0 + (g.x1 - g.x0) * f, g.y0 + (g.y1 - g.y0) * f]; if(g.z + r > cut) return; [[r, 0.0205], [r - 0.42, 0.012]].forEach(([h, w]) => K.tube(G, [[...P(0), g.z + h], [...P(1), g.z + h]], w, St, {seg:8})); for(let k = 0; k <= n; k++){ const p = P(k / n); K.cyl(G, p[0], p[1], g.z, 0.018, r, St); } if(typeof slOn === "function" && slOn(S)) slPut(S, {x:g.x0, y:g.y0, a:Math.atan2(g.y1 - g.y0, g.x1 - g.x0), id:"af|" + q.key + "|g" + i, k:"rail"}, [{h:[[0, 0], [l, 0]], z:0.9, lo:0}]); });
}
// Steps or a ramp, of the material that was chosen, with the handrails and the raised edges that were asked for
function _afWay(S, root, q, O, z, K, C, cut){
  const T = THREE, g = new T.Group(); g.position.set(q.x, q.y, 0); g.rotation.z = q.a; root.add(g); const H = q.h - q.b, fin = DW_AF_FIN[O.fin] || DW_AF_FIN.hpl, M = C(z.af && z.af.fc || fin[1], fin[2]), E = C("#2C2F33", "rubber"), Al = C("#B9BFC4", "alu"), w = q.w - 0.004;
  const mt = DW_AF_MT[q.mt], me = mt && mt[1] ? C(mt[1], mt[2]) : null, tx = q.sf && DW_AF_SF[q.sf][1], St = me || "steel", ow = q.mt === "ow" || q.sf === "fl";      // me: its metal
  const top = tx ? C(mt && mt[1] || "#9AA2A9", mt && mt[2] || "steel", tx) : q.sf === "rb" ? C("#4A5057", "rubber") : ow ? M : me;
  if(q.k === "flat"){      // v378: a landing at a turn, a platform before a door
    if(!(q.b > 0.01) || q.b > cut) return; const v = w / 2, l = q.ld; if(me && q.out && q.b > 0.16){ [[l / 2, v - 0.025, l, 0.05], [l / 2, 0.025 - v, l, 0.05], [0.025, 0, 0.05, w - 0.1], [l - 0.025, 0, 0.05, w - 0.1]].forEach(([x, y, a, c]) => K.box(g, x, y, q.b - 0.105, a, c, 0.1, me, {r:0.002})); [[0.03, 0.03 - v], [l - 0.03, 0.03 - v], [l - 0.03, v - 0.03], [0.03, v - 0.03]].forEach(([x, y]) => { K.box(g, x, y, 0, 0.12, 0.12, 0.01, me, {r:0.002}); K.box(g, x, y, 0.01, 0.05, 0.05, q.b - 0.115, me, {r:0.003}); }); } else K.box(g, l / 2, 0, 0, l, w, q.b - 0.005, me || (q.out || !ow ? C("#A9AFB4", "lam") : M), {r:0.002});
    K.box(g, l / 2, 0, q.b - 0.005, l, w, 0.005, top || C("#4A5057", "rubber"), {r:0}); return;
  }
  if(q.b > 0.01 && q.ld > 0) K.box(g, q.ld / 2, 0, 0, q.ld, w, q.b, M, {r:0.002});
  if(q.k === "steps"){ const G = q.go, nose = (x, t) => { K.box(g, x, 0, t - 0.0005, 0.044, w - 0.02, 0.0035, Al, {r:0.001}); K.box(g, x, 0, t + 0.002, 0.026, w - 0.02, 0.002, E, {r:0.001}); }; for(let i = 1; i < q.n; i++){ const x = q.ld + (i - 0.5) * G, t = q.b + H * i / q.n; if(t > cut) break; K.box(g, x, 0, 0, G, w, t, me || M, {r:0.003}); if(top && top !== (me || M)) K.box(g, x + 0.024, 0, t - 0.001, G - 0.052, w - 0.03, 0.003, top, {r:0}); nose(x - G / 2 + 0.024, t); } if(q.h <= cut) nose(q.ld + q.run + 0.024, q.h); }
  else {
    const a = q.ld, b = q.ld + q.run, v = w / 2, f = Math.min(1, cut / q.h), x1 = a + q.run * f, z1 = q.b + H * f, deck = _afFaces([[[a, -v, q.b], [x1, -v, z1], [x1, v, z1], [a, v, q.b]]]), ang = Math.atan2(H, q.run), len = Math.hypot(q.run, H) * f, put = (ge, m) => { const k = new T.Mesh(ge, m); k.castShadow = k.receiveShadow = true; g.add(k); return k; }, along = (y, dz, h2, wd, m) => { const k = K.box(g, (a + x1) / 2, y, (q.b + z1) / 2 + dz - h2 / 2, len, wd, h2, m, {r:0.002}); if(k) k.rotation.y = -ang; };
    if(ow && !tx){ const ts = (Number(z.ts) || 600) / 1000, P = deck.attributes.position, uv = new Float32Array(P.count * 2); for(let i = 0; i < P.count; i++){ uv[2 * i] = (P.getX(i) - a) / Math.cos(ang); uv[2 * i + 1] = P.getY(i) + v; } deck.setAttribute("uv", new T.Float32BufferAttribute(uv, 2)); put(deck, _afMat(K.mat, O.fin || "hpl", z.af && z.af.fc, ts)); } else put(deck, top || C("#4A5057", "rubber"));
    // a metal ramp before an open edge shows its frame: a channel along each side, legs with base plates; every other one has closed sides
    if(me && q.out){ [-1, 1].forEach(s => { along(s * (v - 0.025), -0.053, 0.1, 0.05, me); }); const n = Math.max(1, Math.ceil(q.run / 1.2)); for(let i = 1; i <= n; i++){ const t = Math.min(q.run - 0.04, q.run * i / n), hz = q.b + H * t / q.run - 0.1; if(hz < 0.05 || hz > cut) continue; [-1, 1].forEach(s => { K.box(g, a + t, s * (v - 0.03), 0, 0.12, 0.1, 0.01, me, {r:0.002}); K.box(g, a + t, s * (v - 0.03), 0.01, 0.05, 0.05, hz, me, {r:0.003}); }); K.box(g, a + t, 0, hz + 0.02, 0.05, 2 * v - 0.06, 0.05, me, {r:0.003}); } along(0, -0.012, 0.012, 2 * v - 0.02, me); }
    else put(_afFaces([[[a, -v, 0], [b, -v, 0], [x1, -v, z1], [a, -v, q.b]], [[b, v, 0], [a, v, 0], [a, v, q.b], [x1, v, z1]]]), me || C("#A9AFB4", "lam"));
    if(!tx && !ow || q.sf === "rb"){ const n = Math.floor(q.run * f / 0.3); for(let i = 1; i <= n; i++){ const t = i * 0.3, y = K.box(g, a + t, 0, q.b + H * t / q.run - 0.001, 0.02, w - 0.06, 0.004, E, {r:0.001}); if(y) y.rotation.y = -ang; } }
    if(q.kb) [-1, 1].forEach(s => along(s * (v - 0.004), 0.05, 0.1, 0.008, me || C("#8B9299", "galv")));
  }
  // handrails: where they were chosen, else beside steps from three risers on
  if(q.h + 0.95 <= cut) q.rs.forEach((on, i) => {
    if(!on || !K.tube) return; const y = (i ? -1 : 1) * (q.w / 2 - 0.045), r = DW_AF_ST.rail, a = q.ld, b = q.ld + q.run, e = b + 0.3, sl = q.k === "steps" ? H * (q.n - 1) / q.n : H, z0 = q.b + r + (q.k === "steps" ? H / q.n : 0);
    K.tube(g, [[a, y, q.b], [a, y, z0], [b, y, z0 + sl], [e, y, q.h + r], [e, y, q.h]], 0.0205, St, {bend:0.09, seg:12}); K.tube(g, [[a, y, z0 - 0.42], [b, y, z0 + sl - 0.42], [e, y, q.h + r - 0.42]], 0.012, St, {seg:8}); if(q.run > 1.6){ const n = Math.ceil(q.run / 1.3); for(let k = 1; k < n; k++) K.cyl(g, a + q.run * k / n, y, q.b + H * k / n, 0.018, z0 - q.b, St); } [[a, q.b], [e, q.h]].forEach(([x, z]) => K.cyl(g, x, y, z, 0.045, 0.006, St));
    if(typeof slOn === "function" && slOn(S)) slPut(S, {x:q.x, y:q.y, a:q.a, id:"af|" + q.key, k:"rail"}, [{h:[[a, y], [e, y]], z:0.9, lo:0}]);
  });
}
// The soft shadows where things meet the floor lie on the raised floor too
const _afAo0 = _dwRlContact; _dwRlContact = function(S, root){
  const n = root.children.length; _afAo0(S, root); try{ const m = root.children.slice(n).find(q => q.userData.ao), Z = (S.d.zones || []).filter(dwAfOk); if(!m || !Z.length || S.opt.hid) return; const T = THREE, u = dwUpm(S.d) || 1, X = x => (x - S.cx) / u, Y = y => (y - S.cy) / u, P = m.geometry.parameters, x0 = m.position.x - P.width / 2, y0 = m.position.y - P.height / 2;
    Z.forEach(z => { if(dwAfHt(z) > dw3CutH()) return; const g = new T.ShapeGeometry(slShapes(_afPieces(z, S.d, X, Y))), p = g.attributes.position, uv = g.attributes.uv; for(let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) - x0) / P.width, (p.getY(i) - y0) / P.height); const q = new T.Mesh(g, m.material); q.position.z = dwAfHt(z) + 0.0025; q.renderOrder = 1; q.userData.nb = 1; q.userData.ao = 1; root.add(q); }); }catch(e){ console.warn("3d contact", e); }
};
// The slab under a raised floor is bare concrete
const _afFlTx0 = dwRfFloorTx; dwRfFloorTx = window.dwRfFloorTx = function(r){ const d = _dw3 && _dw3.d; return r && d && isFinite(r.x) && dw3pRfAt(d, r.x, r.y) ? "conc" : _afFlTx0(r); };
// Fixtures and furniture stand on it. Stairs, shafts and ramps go through it
const _afFx0 = _dw3Fx; _dw3Fx = function(f, root, X, Y, mat, cut){
  const d = _dw3 && _dw3.d; if(d && dwAfIsWay(f, d)) return; if(!d || !(d.zones || []).length || /^(stair|stairU|ramp|shaft|void|well|balcony|lift)$/.test(f.k)) return _afFx0(f, root, X, Y, mat, cut); const n = root.children.length, v = _afFx0(f, root, X, Y, mat, cut); const h = dwAfZ(d, Number(f.x), Number(f.y)); if(h > 0) for(let i = n; i < root.children.length; i++) root.children[i].position.z += h; return v;
};

// ── What stands on it ───────────────────────────────────────────────────────
// On the landing and the steps at a door one stands lower than on the panels
const _afLift0 = dw3pLift; dw3pLift = window.dw3pLift = function(it, d){ const h = _afLift0(it, d); if(!(h > 0)) return h; const s = dwAfSit(it); if(s) return s === "sl" ? 0 : h; const z = dw3pRfAt(d, it.x, it.y); return z && dwAfO(z).on ? dwAfZ(d, Number(it.x), Number(it.y)) : h; };
// "Heights count from this floor": a switch at 1.2 m is 1.2 m over the panels, as long as it stays under the ceiling. The heights of cameras are typed as they hang, over the slab
const _afCk0 = _ckLift; _ckLift = function(it, d, z){
  const L = _afCk0(it, d, z); if(L || !it || !d || !(z >= 0) || !(d.zones || []).length) return L; const q = dw3pRfAt(d, it.x, it.y), K = dwKind(it.k); if(!q || !(q.af && q.af.ffl) || !K || K.cam || K.door || DW3_CEIL.has(it.k) || !(dwOwIs(it) || DW3_WALL[it.k] != null) || typeof dwNtV === "function" && DW_NT[it.k] && (dwNtV(it) || {}).uf) return 0;
  const h = dw3pLift(it, d); return h > 0 && z + h < dw3pCeil(d, Number(it.x) || 0, Number(it.y) || 0) - 0.15 ? h : 0;
};
// The set of a door that stands on two raised floors
const _afFit0 = dwDoorSetFit; dwDoorSetFit = window.dwDoorSetFit = function(it, d){ const F = _afFit0(it, d); if(!F || !F.parts || !(d.zones || []).some(dwAfOk)) return F; const oi = dwDoorSetHost(it, d), h = oi ? dwAfDoorZ(oi, d) : 0; if(h > 0) F.parts.forEach(p => { p.z += h; }); return F; };
const _afEnd0 = _dw3RtEndZ; _dw3RtEndZ = function(it, ceilOf){ const z = _afEnd0(it, ceilOf), d = _dw3 && _dw3.d; if(z == null || !d || !(dwKind(it.k) || {}).door || !(d.zones || []).some(dwAfOk)) return z; const oi = dwDoorSetHost(it, d); return oi ? z + dwAfDoorZ(oi, d) : z; };

// ── The specification ───────────────────────────────────────────────────────
function dwAfSpec(z){
  const O = dwAfO(z), T = O.T, L = []; if(O.t) L.push(["Type", T.lb]); if(O.t && T.co) L.push(["Core", T.co]); if(O.t || O.sure) L.push(["Panel", `${Number(z.ts) || 600} × ${Number(z.ts) || 600} mm${O.sure ? ", " + dwRound(O.th, 1) + " mm thick" : ""}${T.th && T.th[1] > T.th[0] ? ` (made ${T.th[0]} to ${T.th[1]} mm, without covering)` : ""}${T.pk && T.pk[0] === T.pk[1] ? `, about ${T.pk[0]} kg` : ""}`]);
  if(O.kg) L.push(["Weight of the system", `${O.about ? "about " : ""}${dwRound(O.kg, 0)} kg/m²${O.about ? " without covering" + (T.kh ? `, at ${T.kh} mm height` : "") : ""}`]); else if(T.kg) L.push(["Weight of the system", `${T.kg[0]} to ${T.kg[1]} kg/m² without covering, by the thickness${T.kh ? `, at ${T.kh} mm height` : ""}`]); if(O.cl) L.push(["Load (EN 12825)", `class ${O.cl}: ${DW_AF_CL[O.cl]} kN ultimate, ${dwRound(O.wl / 1000, 2)} kN working at a safety factor of ${O.sf}${O.df ? `, bends ${DW_AF_DF[O.df]} mm at most (${O.df})` : ""}`]); else if(T.pl) L.push(["Point load", `${_dwmFmt(T.pl[0])} to ${_dwmFmt(T.pl[1])} N, class 1 to ${T.cl} (EN 12825), by the panel chosen`]);
  if(O.t && T.fi) L.push(["Reaction to fire", T.fi]); if(O.t && T.fr) L.push(["Fire resistance", T.fr]); if(O.t && T.more) L.push(...T.more); if(O.t && T.h) L.push(["Floor height", T.h[0] ? `${T.h[0]} to ${_dwmFmt(T.h[1])} mm` : `up to about ${_dwmFmt(T.h[1])} mm`]); if(O.fin) L.push(["Covering", DW_AF_FIN[O.fin][0]]); if(O.st) L.push(["Stringers", "between the pedestals"]); if(O.mdl) L.push(["Article", O.mdl]); return L;
}
// What stands on its panels, what presses most on one of them first: [{tag, kg, feet, n (newton a foot)}]. A gas cylinder stands on its foot ring, on one panel. What stands on the slab or on a stand loads none
const _afCyl = /^(sup_cyl|dc_fm200)$/;
function dwAfLoads(z, d){ const L = []; (d.items || []).forEach(it => { if(dwAfOk(z) && !_dwmIn(Number(it.x), Number(it.y), z.pts) || dwAfSit(it)) return; const K = dwKind(it.k) || {}; if(K.rack){ const kg = _afNum((z.af || {}).rk); if(kg && dwEnGeo(it).mount === "floor") L.push({tag:it.tag || K.lb, kg, feet:4}); return; } const S = dwMdSize(it); if(S && !S.sym && !S.wall && S.kg >= 60) L.push({tag:it.tag || K.lb, kg:S.kg, feet:_afCyl.test(it.k) ? 1 : 4}); }); L.forEach(q => { q.n = q.kg * 9.81 / q.feet; }); return L.sort((a, b) => b.n - a.n); }
function dwAfChecks(z, d){
  const O = dwAfO(z), T = O.T, h = dwAfHt(z) * 1000, W = dwUpm(d) ? dwAfWays(z, d) : [], out = []; if(!dwUpm(d)) return out;
  if(!O.en && W.length) out.push(`No way onto it is chosen: 3D shows plain steps ${W[0].tag ? "at " + [...new Set(W.map(q => q.tag).filter(Boolean))].join(", ") : "at its open edge"}, and nothing of it is counted.`);
  if(O.on && !W.length && !dwArchModel(d).O.size) out.push("It has no door and no open edge to put the steps at.");
  W.forEach(q => { if(q.tight && !q.auto) out.push(q.tight); if(q.short && !q.auto) out.push(dwAfShort(q)); });
  if(T.h && (h < T.h[0] || h > T.h[1])) out.push(`${T.lb} is made for ${T.h[0] ? T.h[0] + " to " : "up to about "}${_dwmFmt(T.h[1])} mm of height, this floor has ${_dwmFmt(h)}.`); if(T.th && (O.th < T.th[0] || O.th > T.th[1])) out.push(`${T.lb} is made ${T.th[0] === T.th[1] ? (T.pk ? "" : "about ") + T.th[0] : T.th[0] + " to " + T.th[1]} mm thick.`);
  if(O.cl && T.cl && O.cl > T.cl) out.push(`${T.lb} reaches class ${T.cl}.`); if(T.str && h >= T.str && !O.st) out.push(`From ${T.str} mm of height on, stringers are recommended for ${T.mk} ${T.s}.`);
  const on = !W.length || !O.on ? [] : (d.items || []).filter(it => { const K = dwKind(it.k); return K && _dw3pIsFloorItem(it) && W.some(w => { if(w.sg || w.fx) return !w.hid && dwAfOn(w, it, d); const c = Math.cos(w.a), s = Math.sin(w.a), u = dwUpm(d), t = ((Number(it.x) - w.x) * c + (Number(it.y) - w.y) * s) / u, v = (-(Number(it.x) - w.x) * s + (Number(it.y) - w.y) * c) / u; return t > 0 && t < w.ld + w.run && Math.abs(v) < w.w / 2; }); }); if(on.length) out.push(`${on.map(it => it.tag || dwKind(it.k).lb).join(", ")} stand${on.length === 1 ? "s" : ""} in the way onto it.`);
  // v378: a further way whose door is gone, a platform one can fall from, a run that is too high without a landing
  if(O.on){ const G = _afMore(z).filter(k => !W.some(q => q.key === k.key)); if(G.length) out.push(`${G.length === 1 ? "A further way was" : G.length + " further ways were"} at a door that leads onto this floor no more.`); }
  W.forEach(q => { if(q.drop) out.push(`The platform of ${_afNm(q).replace("The", "the")} is ${Math.round(q.h * 1000)} mm high and has no handrail.`); if(q.sg && q.k === "ramp" && q.sg.some(s => s.run > 0 && s.h - s.b > 0.7605)) out.push(`${_afNm(q)} rises ${Math.round(Math.max(...q.sg.map(s => s.run > 0 ? s.h - s.b : 0)) * 1000)} mm without a landing: ADA 405.6 gives 760 mm as the most. Give it a turn.`); });
  // v377: what was asked for and what stands in its openings
  W.forEach(q => { if(q.auto || q.hid) return; const at = q.tag || "the open edge"; if(q.k === "ramp" && q.sl < 7.1) out.push(`${q.fx ? _afNm(q) : "The ramp at " + at} is 1 : ${dwRound(q.sl, 1)} (${dwRound(Math.atan(1 / q.sl) * 180 / Math.PI, 1)}\u00B0): BICSI 002 gives 8\u00B0 as the most for moving equipment.`); if(q.k === "steps" && (q.h - q.b) / q.n > 0.22) out.push(`The steps at ${at} have risers of ${Math.round((q.h - q.b) / q.n * 1000)} mm.`);
    if(!q.out && !q.sg && !q.fx && dwAfWy(z, q.key).w){ const u = dwUpm(d), P = [0.05, 0.25, 0.5, 0.75, 0.95].flatMap(f => { const t = f * (q.ld + q.run), B = dwAfBox(q, u, t, t, q.w - 0.04); return [B[0], B[2]]; }); if(P.some(p => !_dwmIn(p[0], p[1], z.pts))) out.push(`The ${q.k === "steps" ? "steps" : "ramp"} at ${at}, ${dwRound(q.w, 2)} m wide, ${q.k === "steps" ? "do" : "does"} not fit there: a side of ${q.k === "steps" ? "them" : "it"} is outside the raised floor.`); } });
  dwAfOpens(z, d).forEach(o => { if(o.on === "sl" && o.F.h < dwAfHt(z) + 0.05) out.push(`${o.it.tag || dwKind(o.it.k).lb} stands on the slab and is lower than the raised floor.`); });
  const L = dwAfLoads(z, d), q = L[0]; if(q && O.wl && q.n > O.wl) out.push(q.feet > 1 ? `${q.tag}, ${_dwmFmt(q.kg)} kg on four feet: ${_dwmFmt(Math.round(q.n))} N a foot, more than the ${_dwmFmt(O.wl)} N of class ${O.cl}. Put a frame under it or choose a higher class.` : `${q.tag}, ${_dwmFmt(Math.round(q.kg))} kg on its foot ring: ${_dwmFmt(Math.round(q.n))} N on one panel, more than the ${_dwmFmt(O.wl)} N of class ${O.cl}. Put it on a stand from the slab or choose a higher class.`); return out;
}
// The rows of the bill of quantities. "" for a floor whose type nobody stated: it reads as before
function dwAfKey(z){ const O = dwAfO(z); return O.t || O.cl || O.fin || O.sure || O.mdl ? "|" + [O.t, O.sure ? O.th : "", O.cl || "", O.cl ? O.sf : "", O.df, O.fin, O.mdl].join("~") : ""; }
function dwAfLb(z){ const O = dwAfO(z), ts = Number(z.ts) || 600; return `Raised floor panel ${ts} × ${ts} mm${O.t ? ", " + O.T.lb : ""}${O.sure ? ", " + dwRound(O.th, 1) + " mm" : ""}${O.cl ? `, EN 12825 class ${O.cl}, safety factor ${O.sf}${O.df ? ", deflection " + O.df : ""}` : ""}${O.fin ? ", " + DW_AF_FIN[O.fin][0] : ""} (full + cut)`; }
function dwAfPed(z, fh){ const T = dwAfO(z).T; return `Raised floor pedestal for ${fh} mm floor height${T.ped ? `, ${T.ped}` : ""}`; }
// v377: a way in words, [what makes it another article than one of the same measures, its words]
function dwAfRailLb(q){ return q.rs[0] && q.rs[1] ? "handrails on both sides" : q.rs[0] ? "a handrail on the left" : q.rs[1] ? "a handrail on the right" : ""; }
function dwAfWayLb(q){ const w = Math.round(q.w * 1000), rise = Math.round((q.h - q.b) * 1000), X = _afShapeLb(q).concat([q.mt === "ow" ? "made of the floor's own panels" : q.mt ? DW_AF_MT[q.mt][0].toLowerCase() : "", q.sf ? DW_AF_SF[q.sf][0].toLowerCase() : "", q.kb ? "raised edges" : "", dwAfRailLb(q)]).filter(Boolean); return (q.k === "steps" ? `Steps onto the raised floor: ${q.n} riser${q.n === 1 ? "" : "s"} for ${rise} mm, ${w} mm wide${Math.abs(q.go - DW_AF_ST.go) > 0.001 && q.n > 1 ? `, treads of ${Math.round(q.go * 1000)} mm` : ""}` : `Ramp onto the raised floor: ${rise} mm high, ${dwRound(q.run, q.ask || q.sg ? 2 : 1)} m long, ${w} mm wide`) + X.map(t => ", " + t).join(""); }
// v378: what a way has beside its slope or its steps and has to be made: the landing at its turn, the platform before the door
function _afFlats(q){ return q.sg ? q.sg.filter(s => !s.run && !s.thr && s.h - q.b > 0.02) : []; }
function _afShapeLb(q){ if(!q.sg) return []; const F = _afFlats(q), mm = v => Math.round(v * 1000), t = F.find(s => !s.dl), p = F.find(s => s.dl), R = q.sg.filter(s => s.run > 0); return [t ? `in two runs of ${R.map(s => dwRound(s.run, 2)).join(" and ")} m with ${Math.abs(DW_AF_TN[q.tn]) === 2 ? "a half" : "a quarter"} turn to the ${DW_AF_TN[q.tn] > 0 ? "left" : "right"} on a landing of ${mm(t.w)} \u00D7 ${mm(t.ld)} mm` : "", p ? `with a platform of ${mm(p.w)} \u00D7 ${mm(p.ld)} mm at the door` : ""].filter(Boolean); }
// Where it lies, seen as one goes up onto the floor
function dwAfWhere(q){ return [q.ou ? "outside, before the door" : "", q.to === "l" ? "along the wall to the left" : q.to === "r" ? "along the wall to the right" : q.to === "bl" ? "on the left of the other way" : q.to === "br" ? "on the right of the other way" : "", q.tn ? `${Math.abs(DW_AF_TN[q.tn]) === 2 ? "a half" : "a quarter"} turn to the ${DW_AF_TN[q.tn] > 0 ? "left" : "right"}` : ""].filter(Boolean).join(", "); }
// The same in two lines, for its panel: [where it is and what it is, its measures and its make]
function dwAfWayTx(q){ const H = q.h - q.b; return [`${q.fx ? "Placed by hand" : q.tag || (q.id ? "Door" : q.out ? "Open edge" : "Door")}: ${q.k === "steps" ? "steps" : `ramp 1 : ${dwRound(q.sl, 1)}`}`, [q.k === "steps" ? `${q.n} riser${q.n === 1 ? "" : "s"} of ${Math.round(H * 1000 / q.n)} mm` : `${dwRound(q.run, 2)} m long, ${dwRound(Math.atan(1 / q.sl) * 180 / Math.PI, 1)}\u00B0`, `${dwRound(q.w, 2)} m wide`, dwAfWhere(q), q.mt === "ow" ? "of the floor's own panels" : q.mt ? DW_AF_MT[q.mt][0].toLowerCase() : "", q.sf ? DW_AF_SF[q.sf][0].toLowerCase() : "", q.kb ? "raised edges" : "", dwAfRailLb(q) || "no handrails"].filter(Boolean).join(", ")]; }
function dwAfWayKey(q){ const st = q.k === "steps", w = Math.round(q.w * 1000), rs = q.rs.map(Number).join(""), F = _afFlats(q), x = [q.mt, q.sf, q.kb ? "k" : "", rs !== (st && q.n >= 3 ? "11" : "00") ? rs : "", st ? Math.abs(q.go - DW_AF_ST.go) > 0.001 ? Math.round(q.go * 1000) : "" : q.ask || F.length ? Math.round(q.run * 100) : ""]; if(F.length) x.push(q.tn || "", ...F.map(s => Math.round(s.w * 100) + "x" + Math.round(s.ld * 100)), ...(q.tn ? q.sg.filter(s => s.run > 0).map(s => Math.round(s.run * 100)) : [])); return `rfw|${q.k}|${q.n}|${w}|${Math.round((q.h - q.b) * 1000)}|${st ? "" : Math.round(q.run * 10)}` + (x.some(Boolean) ? "|" + x.join("~") : ""); }
// What stands where a way lies: does this device take some of its place, or of the floor at its top?
function dwAfOn(q, it, d, up){ const u = dwUpm(d); if(!(u > 0)) return false; let F = null; try{ F = dwAfFoot(it, d); }catch(e){} const l = F && F.l > 0 ? F.l : 0.3, w = F && F.w > 0 ? F.w : 0.3, B = dwAfBox({x:Number(it.x), y:Number(it.y), a:(Number(it.a) || 0) * Math.PI / 180, w:Math.max(0.05, w - 0.02)}, u, 0.01 - l / 2, l / 2 - 0.01), S = _afSg(q).filter(s => !s.thr); return S.some((s, i) => _afCross(B, dwAfBox(s, u, 0, s.ld + s.run + (up && !q.ou && i === S.length - 1 ? up : 0)))); }
function dwAfStandLb(o){ const a = Math.round(o.sl * 1000), b = Math.round(o.sw * 1000); return `Steel stand from the slab for equipment, ${Math.max(a, b)} × ${Math.min(a, b)} mm, ${Math.round(o.h * 1000)} mm high, level with the raised floor`; }
const _afBoq0 = dwMepBoq; dwMepBoq = window.dwMepBoq = function(d, add){
  _afBoq0(d, add); if(!dwUpm(d)) return; const S = {}, sys = DW_SYS.dc.lb, put = (k, lb, un, q) => { if(!(q > 0)) return; if(S[k]) S[k].q += q; else S[k] = {lb, un, q}; };
  (d.zones || []).filter(dwAfOk).forEach(z => { const O = dwAfO(z), fh = Math.round(dwAfHt(z) * 1000); if(O.st) put("rfs|" + (Number(z.ts) || 600), `Stringer for a ${Number(z.ts) || 600} mm grid`, "No.", dwAfStr(z, d));
    dwAfOpens(z, d).forEach(o => { if(o.on === "st") put(`rfu|${Math.round(Math.max(o.sl, o.sw) * 1000)}|${Math.round(Math.min(o.sl, o.sw) * 1000)}|${fh}`, dwAfStandLb(o), "No.", 1); }); put("rfc", "Edge trim round the openings in the raised floor", "m", dwAfTrim(z, d));
    if(!O.on) return; dwAfWays(z, d).forEach(q => { if(!q.hid) put(dwAfWayKey(q), dwAfWayLb(q), "set", 1); });
    put("rff|" + fh, `Closing panel at the open edges of the raised floor, ${fh} mm high`, "m", dwAfEdge(z, d)); });
  Object.keys(S).forEach(k => add(k, ["", _dwCbLbOv(d, k) || S[k].lb, _dwCbModel(d, k), sys, S[k].un, S[k].un === "m" ? dwCeilM(S[k].q) : S[k].q]));
};
// The ways in words: "Steps at D-01, Ramp 1 : 8 at D-02"
function _afWords(W){ const M = new Map(); W.filter(q => !q.hid).forEach(q => { const k = q.k === "steps" ? DW_AF_EN.steps[0] : q.tight && !q.sg || q.ask || !DW_AF_EN[q.en] ? `Ramp 1 : ${dwRound(q.sl, 1)}` : DW_AF_EN[q.en][0]; if(!M.has(k)) M.set(k, []); if(q.tag) M.get(k).push(q.tag); }); return [...M].map(([k, v]) => k + (v.length ? " at " + [...new Set(v)].join(", ") : "")).join(", "); }
// What a schedule and Excel say of it: [type, panel mm, class, kg/m², stringers, covering, way in, checks]
function dwAfRow(z, d){ const O = dwAfO(z), W = O.on ? dwAfWays(z, d) : []; return [O.t ? O.T.lb : "", O.sure ? dwRound(O.th, 1) : "", O.cl ? `${O.cl}${O.df ? " " + O.df : ""}, factor ${O.sf}` : "", O.kg ? (O.about ? "≈ " : "") + dwRound(O.kg, 0) : "", O.st ? "yes" : "", O.fin ? DW_AF_FIN[O.fin][0] : "", O.on ? _afWords(W) : O.en === "none" ? "none" : "", dwAfChecks(z, d).join(" ")]; }

const _afRows0 = dwMepDcRows; dwMepDcRows = window.dwMepDcRows = function(d){
  const R = _afRows0(d), Z = dwMepDc(d).floors.map(x => x.z).filter(z => z.af); if(!Z.length) return R; R.rows.push({sec:"Raised floor: what it is"}, {hd:["AREA", "TYPE", "PANEL MM", "CLASS", "KG/M\u00B2", "STRINGERS", "COVERING", "ARTICLE", "WAY ONTO IT, CHECK"]});
  Z.forEach(z => { const r = dwAfRow(z, d); R.rows.push([z.lb || "Raised floor", r[0], r[1], r[2], r[3], r[4], r[5], dwAfO(z).mdl, [r[6], r[7]].filter(Boolean).join(". ")]); }); return R;
};
const _afSheets0 = dwMepSheets; dwMepSheets = window.dwMepSheets = function(d, sheet){
  return _afSheets0(d, (nm, ti, hd, rows, ...x) => { if(nm === "Raised floor"){ const Z = dwMepDc(d).floors.filter(q => !q.F.big).map(q => q.z); if(Z.some(z => z.af)){ hd = hd.concat(["Type", "Panel (mm)", "Load class (EN 12825)", "Weight (kg/m\u00B2)", "Stringers", "Covering", "Way onto it", "Check"]); rows = rows.map((r, i) => r.concat(Z[i].af ? dwAfRow(Z[i], d) : ["", "", "", "", "", "", "", ""])); } } return sheet(nm, ti, hd, rows, ...x); });
};

// ── Its panel ───────────────────────────────────────────────────────────────
const _afZone0 = dwMepZoneHTML; dwMepZoneHTML = window.dwMepZoneHTML = function(z){
  if(z.t !== "rf") return _afZone0(z); const E = _dwE, d = E.d, ed = E.canEdit, O = dwAfO(z), T = O.T, F = dwMepFloor(z, d), all = dwUpm(d) ? dwAfWays(z, d) : [], doors = all.filter(q => q.id && !q.ex), W = all.filter(q => !q.hid), C = dwAfChecks(z, d), L = dwAfLoads(z, d), racks = (d.items || []).some(it => (dwKind(it.k) || {}).rack && (z.pts || []).length >= 6 && _dwmIn(Number(it.x), Number(it.y), z.pts)), kv = (a, b) => `<div><span>${a}</span><b>${b}</b></div>`, S = dwAfSpec(z).filter(r => !/^(Type|Covering|Stringers|Article)$/.test(r[0]));
  const eg0 = !doors.length && all.find(q => q.ask && q.key === "edge"), en = _afKinds(eg0, O.en ? "" : "Not chosen");
  const OP = F && !F.big ? dwAfOpens(z, d) : [], tr = OP.length ? dwAfTrim(z, d) : 0, eg = F && !F.big && O.on ? dwAfEdge(z, d) : 0, XT = !F || F.big ? [] : [O.st ? ["Stringers", dwAfStr(z, d, F)] : null, eg > 0 ? ["Closing panel", dwCeilM(eg) + " m"] : null, tr > 0 ? ["Edge trim", dwCeilM(tr) + " m"] : null, OP.some(o => o.on === "st") ? ["Stands", OP.filter(o => o.on === "st").length] : null].filter(Boolean);
  return `<div class="dw-sec"><div class="dw-sh">Raised floor</div>
      ${_dwFld("Type", _dwSel("af.t", O.t, Object.keys(DW_AF).map(k => [k, DW_AF[k].lb]), true), "w")}
      <div class="dw-grid2">${_dwFld("Panel size (mm)", _dwSel("ts", z.ts || 600, [[600, "600 × 600"], [500, "500 × 500"], [610, "610 × 610 (24 in)"]], true))}${_dwFld("Floor height (mm)", _dwInp("fh", z.fh, "number", `placeholder="600"`))}
      ${_dwFld("Panel thickness (mm)", _dwInp("af.th", O.a.th, "number", `placeholder="${T.th ? T.th[2] : ""}"`))}${_dwFld("Covering", _dwSel("af.fin", O.fin, [["", "Not stated"]].concat(Object.keys(DW_AF_FIN).map(k => [k, DW_AF_FIN[k][0]])), true))}
      ${_dwFld("Load class (EN 12825)", _dwSel("af.cl", O.cl || "", [["", "Not stated"]].concat(Object.keys(DW_AF_CL).map(k => [k, `${k}: ${DW_AF_CL[k]} kN`])), true))}${_dwFld("Safety factor", _dwSel("af.sf", O.sf, [[2, "2.0"], [3, "3.0"]], true))}
      ${_dwFld("Deflection", _dwSel("af.df", O.df, [["", "Not stated"]].concat(Object.keys(DW_AF_DF).map(k => [k, `${k}: ${DW_AF_DF[k]} mm`])), true))}${_dwFld("System weight (kg/m²)", _dwInp("af.kg", O.a.kg, "number", `placeholder="${O.about ? "≈ " + O.kg : ""}"`))}
      ${_dwFld("Article, colour", _dwInp("af.mdl", O.a.mdl, "text"), "w")}</div>
      <div class="dw-tgs">${_dwChkF("af.st", O.st, "Stringers between the pedestals")}${_dwChkF("af.ffl", !!O.a.ffl, "Heights on its walls count from this floor")}</div>
      ${S.length ? `<div class="dw-af">${S.map(r => `<div><span>${_dwEsc(r[0])}</span><b>${_dwEsc(r[1])}</b></div>`).join("")}</div>` : ""}
      <div class="dw-acts"><button type="button" class="btn btn-sm btn-secondary" onclick="dwAfCat(${jsArg(z.id)})">Compare the types</button></div>
      ${T.mk ? `<div class="dw-note">${T.more ? `Figures of ${T.mk}'s specification for this panel. Its load class is not on that sheet: choose it once ${T.mk} confirms it.` : `Figures of ${T.mk}'s published data sheets. The class a panel reaches depends on its thickness and on the sheet under it: ask ${T.mk} for the data sheet of the article you order.`}</div>` : ""}</div>
    <div class="dw-sec"><div class="dw-sh">The way onto it</div><div class="dw-grid2">${_dwFld(doors.length || !all.length ? "At each door from the slab" : "At its open edge", _dwSel("af.en", eg0 ? "=" : O.en, en, true))}${O.on && doors.length ? _dwFld("Landing at the door (m)", _dwInp("af.ld", O.a.ld, "number", `placeholder="${W[0] ? dwRound(W[0].ld, 2) : DW_AF_ST.ld}"`)) : ""}</div>
      ${doors.length > 1 && (O.en || O.dr.length) ? `<div class="dw-grid2">${doors.map(q => _dwFld(_dwEsc(q.tag || "Door"), `<select aria-label="The way onto the raised floor at ${_dwEsc(q.tag || "this door")}" ${ed ? `onchange="dwAfDr(${jsArg(z.id)},${jsArg(q.id)},this.value)"` : "disabled"}>${_afKinds(q, `As above${O.en ? ": " + DW_AF_EN[O.en][0] : ""}`).map(k => `<option value="${k[0]}" ${(q.ask ? "=" : (O.a.dr || {})[q.id] || "") === k[0] ? "selected" : ""}>${_dwEsc(k[1])}</option>`).join("")}</select>`)).join("")}</div>` : ""}
      ${O.on && W.length ? W.map((q, i) => { const t = dwAfWayTx(q); return `${ed && !q.fx && typeof dwAfAtHTML === "function" && W.findIndex(p => !p.fx && p.id === q.id) === i ? dwAfAtHTML(z, W, q.id || "edge") : ""}<div class="af-w"><div><b>${_dwEsc(t[0])}</b>${_dwEsc(t[1])}</div><button type="button" class="btn btn-sm btn-secondary" aria-label="Measures, handrails and material of the way at ${_dwEsc(q.tag || "the open edge")}" onclick="dwAfWay(${jsArg(z.id)},${jsArg(q.key)})">${ed ? "Change" : "Show"}</button></div>${typeof dwAfWantHTML === "function" ? dwAfWantHTML(z, q, ed) : ""}`; }).join("") : ""}
      ${typeof dwAfAddHTML === "function" ? dwAfAddHTML(z, d, ed, all) : ""}
      ${W.some(q => q.k === "ramp" && !q.auto && q.sl < 11.9) ? `<div class="dw-note">People in a wheelchair need 1 : 12 or flatter.</div>` : ""}</div>
    <div class="dw-sec"><div class="dw-sh">Counted</div>${!F ? `<div class="dw-note">The panels are counted once the drawing has a scale: calibrate it.</div>` : F.big ? `<div class="dw-note">Too large to count panel by panel.</div>` : `<div class="dw-kv">${kv("Full panels", F.full)}${kv("Cut panels", F.cut)}${kv("Pedestals", F.ped)}${kv("Perforated", F.perf)}</div>${XT.length ? `<div class="dw-kv dw-kv3">${XT.map(q => kv(q[0], q[1])).join("")}</div>` : ""}<div class="dw-acts"><button type="button" class="btn btn-sm btn-primary" onclick="dwAfOrderOpen(${jsArg(z.id)})">\u2630 Order list and accessories</button></div>`}
      ${racks ? `<div class="dw-grid2">${_dwFld("A loaded rack weighs (kg)", _dwInp("af.rk", O.a.rk, "number"))}</div>` : ""}${L.length ? `<div class="dw-note">Heaviest on it: ${_dwEsc(L[0].tag)}, ${_dwmFmt(Math.round(L[0].kg))} kg, ${_dwmFmt(Math.round(L[0].n))} N on ${L[0].feet > 1 ? "each of four feet" : "one panel, by its foot ring"}${O.wl ? `. Class ${O.cl} carries ${_dwmFmt(O.wl)} N` : ""}.</div>` : ""}
      <div class="dw-note">The grid starts at the area's lower-left corner. Perforated panels are the "Perforated floor tile" symbol (Data centre tab).</div></div>
    ${C.length ? `<div class="dw-sec"><div class="dw-warn">${C.map(_dwEsc).join("<br>")}</div></div>` : ""}`;
};
const _afSetP0 = window.dwSetP; window.dwSetP = function(f, v, kind, rerender){
  if(f === "af.en" && v === "=") return; const o = _dwSelObj(), was = o && o.t, r = _afSetP0(f, v, kind, rerender), z = _dwSelObj(); if(!z || z.t !== "rf" || !z.pts) return r;
  if(f === "t" && was !== "rf") dwAfNew(z); if(/^af\./.test(f)){ if(f === "af.en" && z.af) _afKind(z.af, "edge"); if(f === "af.t"){ delete z.af.th; delete z.af.kg; const T = DW_AF[z.af.t] || {}; if(T.cl && z.af.cl > T.cl) z.af.cl = T.cl; if(T.str && dwAfHt(z) * 1000 >= T.str) z.af.st = true; } if(z.af && !Object.keys(z.af).length) delete z.af; else _afKeep(z.af || {}, f); if(kind === 1) dwEdPanelSoon(); } return r;
};
// v377: the choices for a way, as [value, words]: one whose length or slope was typed is called by what it has become. And what is chosen from the list takes the place of what was typed before
function _afKinds(q, first){ return (q && q.ask ? [["=", `Ramp 1 : ${dwRound(q.sl, 1)}, as typed`]] : []).concat(first ? [["", first]] : [], Object.keys(DW_AF_EN).map(k => [k, DW_AF_EN[k][0]])); }
function _afKind(a, key){ const q = (a.wy || {})[key]; if(!q || q.l == null && q.s == null) return; const W = Object.assign({}, a.wy), o = Object.assign({}, q); delete o.l; delete o.s; if(Object.keys(o).length) W[key] = o; else delete W[key]; if(Object.keys(W).length) a.wy = W; else delete a.wy; }
// One door has another way than the rest: "" goes back to what the floor says
window.dwAfDr = function(id, door, v){
  const E = _dwE, z = E && E.canEdit && (E.d.zones || []).find(q => q.id === id); if(!z || !(E.d.opens || []).some(o => o.id === door) || v && !DW_AF_EN[v]) return; dwEdBegin(); const a = z.af || (z.af = {}), m = Object.assign({}, a.dr); if(v) m[door] = v; else delete m[door]; if(Object.keys(m).length) a.dr = m; else delete a.dr; _afKind(a, door); dwEdChanged(); dwEdPanelSoon();
};
// The types side by side
window.dwAfCat = function(id){
  const E = _dwE, z = E && (E.d.zones || []).find(q => q.id === id), t = z ? dwAfO(z).t : "", row = (a, b) => b ? `<div><span>${_dwEsc(a)}</span><b>${_dwEsc(b)}</b></div>` : "";
  dwSheet(`${dwSheetHead("Raised floor types", "MERO figures from its data sheets and specification")}<div class="dw-body">${Object.keys(DW_AF).filter(Boolean).map(k => { const T = DW_AF[k]; return `<div class="dw-sec"><div class="dw-sh">${_dwEsc(T.lb)}${k === t ? " ✓" : ""}</div><div class="dw-af">${row("Core", T.co)}${row("Panel", T.th ? `600 × 600 mm, ${T.th[0] === T.th[1] ? (T.pk ? "" : "about ") + T.th[0] : T.th[0] + " to " + T.th[1]} mm thick${T.pk ? `, ${T.pk[0] < T.pk[1] ? T.pk[0] + " to " : "about "}${T.pk[1]} kg` : ""}` : "")}${row("System", T.kg ? `about ${T.kg[0] < T.kg[1] ? T.kg[0] + " to " : ""}${T.kg[1]} kg/m² without covering${T.kh ? `, at ${T.kh} mm height` : ""}` : "")}${row("Point load", T.pl ? `${_dwmFmt(T.pl[0])} to ${_dwmFmt(T.pl[1])} N, class 1 to ${T.cl} (EN 12825)` : "")}${row("Reaction to fire", T.fi)}${row("Fire resistance", T.fr)}${(T.more || []).map(q => row(q[0], q[1])).join("")}${row("Floor height", T.h ? (T.h[0] ? T.h[0] + " to " : "up to about ") + _dwmFmt(T.h[1]) + " mm" : "")}${row("Stringers", T.str ? `recommended from ${T.str} mm of height` : "")}${row("Used for", T.use)}</div>${T.mk && !T.pl ? `<div class="dw-note">${T.kg ? "The load of the panel is not on this sheet" : `Load and weight are not in what ${T.mk} publishes openly`}: take ${T.kg ? "it" : "them"} from the data sheet of the article.</div>` : ""}${!T.mk ? `<div class="dw-note">No maker, so no figures: type those of your supplier.</div>` : ""}${z && E.canEdit && k !== t ? `<div class="dw-acts"><button type="button" class="btn btn-sm btn-secondary" onclick="dwSheetClose();dwSetP('af.t',${jsArg(k)},0,1)">Use this type</button></div>` : ""}</div>`; }).join("")}</div><div class="dw-ft"><button class="btn btn-primary" onclick="dwSheetClose()">Done</button></div>`, {wide:true});
};
Object.assign(window, {DW_AF, DW_AF_LIM, DW_AF_CL, DW_AF_DF, DW_AF_FIN, DW_AF_EN, DW_AF_ST, DW_AF_MT, DW_AF_SF, DW_AF_RL, DW_AF_SIT, DW_AF_GAP, dwAfWy, dwAfSits, dwAfSit, dwAfFoot, dwAfOpens, dwAfHoles, dwAfTrim, dwAfRailLb, dwAfWayLb, dwAfWayTx, dwAfWayKey, dwAfWhere, dwAfOn, dwAfIsWay, dwAfOut, dwAfShort, DW_AF_TO, DW_AF_TN, dwAfStandLb, dwAfHt, dwAfOk, dwAfO, dwAfNew, dwAfWays, dwAfBox, dwAfDoorZ, dwAfDoors, dwAfZ, dwAfEdge, dwAfStr, dwAfSpec, dwAfLoads, dwAfChecks, dwAfKey, dwAfLb, dwAfPed, dwAfRow});
