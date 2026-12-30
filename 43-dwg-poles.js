// ════════════════════════════════════════════════════════════════════════════
//  43 · CAMERA POLES AND LATTICE TOWERS (v310)
//  Pole types (EN 40 octagonal and conical, tubular, tilting, wall mast) and
//  3- or 4-leg lattice towers (TIA-222 / EN 1993-3-1), hot-dip galvanised
//  (ISO 1461). Cameras sit on arms at their own heights and bearings, outdoor
//  boxes on band clamps; lightning air terminal and earthing (IEC 62305), base
//  plate with J-bolts and an RCC foundation. A client sheet per pole drawn to
//  a real scale (ISO 5455) with levels from N.G.L., a top view, the base
//  plate and the foundation section, specification, loads and materials.
//  Loads are an estimate for information only — never a structural design.
//  Every field is optional: a pole saved before v310 has no p.pt and stays
//  the square pole it always was.
// ════════════════════════════════════════════════════════════════════════════
const DW_PO_TYPES = {
  oct:{lb:"Octagonal tapered pole (EN 40)", sh:"oct", taper:1, def:{ph:6, dt:76, t:4}},
  cone:{lb:"Round conical pole (EN 40)", sh:"round", taper:1, def:{ph:8, dt:90, t:4}},
  tub:{lb:"Straight tubular pole", sh:"round", taper:0, def:{ph:4, dt:114, t:4}},
  tilt:{lb:"Tilting (hinged) pole", sh:"round", taper:1, tilt:1, def:{ph:8, dt:90, t:4}},
  lat3:{lb:"3-leg lattice tower (TIA-222)", lat:3, def:{ph:10, wt:400}},
  lat4:{lb:"4-leg lattice tower (TIA-222)", lat:4, def:{ph:15, wt:500}},
  wall:{lb:"Wall-mounted mast", sh:"round", wall:1, def:{ph:5, dt:76, t:3.6, ml:2}}
};
const DW_PO_STEEL = ["S235JR", "S275JR", "S355JR"];
const DW_PO_BOLT = {M16:16, M20:20, M24:24, M27:27, M30:30, M36:36};
// v347: a chemical anchor's rod is far shorter than a cast-in J-bolt: 4 × M24 × 700 mm "chemical anchors" went through a 250 mm slab
const DW_PO_CHEM = {M16:190, M20:240, M24:290, M27:340, M30:380, M36:460};
const DW_PO_MOUNT = {fdn:"RCC foundation with J-bolts", slab:"Base plate on slab / roof (chemical anchors)"};
// camera on an arm: usual arm (m), weight (kg), wind area (m²), drawn width (mm)
const DW_PO_CAM = {
  ptz:{lb:"PTZ camera", arm:0.6, kg:8, A:0.08, w:230}, bullet:{lb:"Bullet camera", arm:0.3, kg:1.5, A:0.03, w:340},
  dome:{lb:"Dome camera", arm:0.3, kg:1.2, A:0.02, w:170}, fish:{lb:"Fisheye camera", arm:0.3, kg:1.5, A:0.03, w:190},
  anpr:{lb:"ANPR camera", arm:0.6, kg:3, A:0.04, w:420}
};
const DW_PO_SENSOR = {"":"Visible", th:"Thermal", bi:"Bi-spectrum (thermal + visible)"};
// Typical sizes by height: a starting point to be confirmed by the
// structural design — [up to m, base Ø, plate, plate t, bolt, bolt length, foundation W × L × D]
const DW_PO_TYP = [[4, 130, 250, 12, "M16", 500, [500, 500, 1000]], [6, 148, 300, 16, "M20", 600, [600, 600, 1200]], [8, 180, 350, 18, "M24", 700, [700, 700, 1400]],
  [10, 206, 400, 20, "M24", 800, [800, 800, 1500]], [12, 230, 450, 25, "M27", 900, [1000, 1000, 1800]], [999, 260, 500, 30, "M30", 1000, [1200, 1200, 2000]]];
function _dwPoTyp(ph){ const r = DW_PO_TYP.find(t => ph <= t[0]) || DW_PO_TYP[DW_PO_TYP.length - 1]; return {db:r[1], plate:r[2], plateT:r[3], bsz:r[4], bl:r[5], fdn:r[6]}; }
function _dwPoR(v, n){ return Math.round(v / n) * n; }
function _dwPoClamp(v, a, b){ return Math.max(a, Math.min(b, v)); }
function dwPoIs(it){ return !!(it && it.p && DW_PO_TYPES[it.p.pt]); }
function _dwPoNum(v){ const n = Number(v); return v != null && v !== "" && isFinite(n) ? n : null; }

// Real geometry of a pole or tower: lengths in mm, heights in m.
function dwPoGeo(it){
  const p = (it && it.p) || {}, pt = DW_PO_TYPES[p.pt] ? p.pt : "oct", T = DW_PO_TYPES[pt];
  const ph = _dwPoClamp(_dwEnN(p.ph, T.def.ph), 1, 60), Y = _dwPoTyp(ph), lat = T.lat || 0, wall = !!T.wall, warn = [];
  const dt = lat ? 0 : _dwEnN(p.dt, T.def.dt), db = lat ? 0 : T.taper ? _dwEnN(p.db, Math.max(dt + 20, Y.db)) : dt;
  const t = lat ? 0 : _dwEnN(p.t, T.def.t);
  const wt = lat ? _dwEnN(p.wt, T.def.wt) : 0, wb = lat ? _dwEnN(p.wb, _dwPoR(ph * (lat === 3 ? 90 : 100), 50)) : 0;
  const leg = lat ? _dwEnN(p.leg, ph <= 12 ? 89 : 114) : 0;
  const lr = _dwPoNum(p.lr) == null ? 0.5 : _dwPoClamp(Number(p.lr), 0, 3);
  // v370: a mast on the roof stands on the slab unless told otherwise: it was drawn and ordered with a concrete foundation, J-bolts and an earth rod
  const mount = wall ? "wall" : p.mount === "slab" || (p.mount !== "fdn" && p.onRoof) ? "slab" : "fdn";
  const ml = wall ? _dwPoClamp(_dwEnN(p.ml, T.def.ml), 0.5, ph) : 0, z0 = wall ? ph - ml : 0;
  const plate = _dwEnN(p.plate, lat ? (leg <= 89 ? 250 : 300) : Y.plate), plateT = _dwEnN(p.plateT, lat ? 20 : Y.plateT);
  const nb = [4, 6, 8].includes(Number(p.bolts)) ? Number(p.bolts) : 4, bsz = DW_PO_BOLT[p.bsz] ? p.bsz : (lat ? "M24" : Y.bsz), bd = DW_PO_BOLT[bsz];
  const bl = _dwEnN(p.bl, mount === "slab" ? DW_PO_CHEM[bsz] : lat ? Math.max(800, Y.bl) : Y.bl);
  const fdef = lat ? [_dwPoR(wb + 500, 100), _dwPoR(wb + 500, 100), _dwPoR(1000 + ph * 60, 100)] : Y.fdn;
  const fw = _dwEnN(p.fw, fdef[0]), fl = _dwEnN(p.fl, _dwEnN(p.fw, fdef[1])), fd = _dwEnN(p.fd, fdef[2]);
  const G = {pt, T, ph, lat, wall, sh:T.sh || "lat", taper:!!T.taper, tilt:!!T.tilt, dt, db, t, wt, wb, leg, lr, mount, ml, z0, plate, plateT, nb, bsz, bd, bl, grout:30,
    fw, fl, fd, st:DW_PO_STEEL.includes(p.st) ? p.st : "S355JR", fin:String(p.fin || "").trim(),
    door:!lat && !wall && p.door !== false, steps:!lat && !!p.steps, ladder:lat ? p.ladder !== false : false, climb:lat ? p.climb !== false : false,
    earth:p.earth !== false, bar:mount !== "fdn" && p.rods == null, rods:Math.max(1, Math.min(6, Math.round(_dwEnN(p.rods, 1)))), rodl:_dwEnN(p.rodl, 2.4), ohm:_dwEnN(p.ohm, 4),
    cond:_dwPoNum(p.cond) == null ? 2 : Math.max(0, Math.min(8, Math.round(Number(p.cond)))), condd:_dwEnN(p.condd, 50), conc:String(p.conc || "").trim() || "C30/37",
    wind:_dwEnN(p.wind, 33), kg:_dwPoNum(p.kg), wgap:wall ? 120 : 0, hinge:T.tilt ? _dwPoClamp(_dwEnN(p.hinge, 1), 0.5, ph / 2) : 0, warn};
  G.dAt = z => lat ? wb - (wb - wt) * _dwPoClamp(z / ph, 0, 1) : db - (db - dt) * _dwPoClamp((z - z0) / Math.max(0.01, ph - z0), 0, 1);   // z in m → mm
  G.rAt = z => G.dAt(z) / 2;
  if(!lat && T.taper && db <= dt) warn.push(`base Ø ${db} mm is not larger than top Ø ${dt} mm`);
  if(!lat && t * 2 >= dt) warn.push(`wall ${t} mm is too thick for Ø ${dt} mm`);
  if(lat && wb <= wt) warn.push(`base width ${wb} mm is not larger than top width ${wt} mm`);
  const B = _dwPoBolts(G);
  if(B.tight) warn.push(`base plate ${plate} mm is too small for ${nb} × ${bsz} around the ${lat ? "leg" : "shaft"}`);
  if(mount === "fdn" && !lat && fw < plate + 200) warn.push(`foundation ${fw} mm should be at least the base plate + 200 mm`);
  if(mount === "fdn" && bl > fd - 100) warn.push(`bolts ${bl} mm are longer than the foundation allows (${fd} mm)`);
  return G;
}
// Anchor bolt positions on the plate (mm from the plate centre).
function _dwPoBolts(G){
  const hole = G.bd + 6, edge = 1.5 * G.bd + 5;
  if(G.lat){ const c = Math.max(G.plate / 2 - edge, G.leg / 2 + G.bd); return {hole, pcd:0, cc:2 * c, tight:c > G.plate / 2 - G.bd,
    pts:[[-c, -c], [c, -c], [c, c], [-c, c]].concat(G.nb > 4 ? [[-c, 0], [c, 0]] : [], G.nb > 6 ? [[0, -c], [0, c]] : [])}; }      // v347: 6 or 8 bolts per leg were written and ordered, 4 were drawn
  const n = G.nb, rmin = G.db / 2 + 1.2 * G.bd + 10;
  const rmax = n === 4 ? (G.plate / 2 - edge) * Math.SQRT2 : G.plate / 2 - edge;
  const r = Math.min(Math.max(rmin, G.plate * 0.36), Math.max(rmin, rmax)), a0 = n === 4 ? 45 : 180 / n;
  const pts = []; for(let i = 0; i < n; i++){ const a = (a0 + i * 360 / n) * Math.PI / 180; pts.push([r * Math.cos(a), r * Math.sin(a)]); }
  return {hole, pcd:2 * r, cc:n === 4 ? r * Math.SQRT2 : 0, tight:rmin > rmax, pts};
}
function _dwPoLc(s){ return String(s).replace(/\b[A-Z][a-z]+/g, w => w.toLowerCase()); }      // v342: "PTZ camera" stays PTZ, "Bullet camera" → "bullet camera"
function _dwPoCamKind(c){
  const K = dwKind(c.k) || {};
  return K.cam === "ptz" ? "ptz" : c.k === "cam_dome" ? "dome" : c.k === "cam_anpr" ? "anpr" : K.cam === "fish" ? "fish" : "bullet";
}
// v342: a box is on a drawn pole only while its mounting is still "Pole" (one
// changed to a wall or another type stayed on the pole's sheet and materials).
function _dwPoBoxOn(x, id){
  return !!(x.p && x.p.onpole === id && dwKind(x.k) && dwKind(x.k).rack && (typeof dwEnGeo !== "function" || dwEnGeo(x).mount === "pole"));
}
// v342: the Ø a box's clamps go round: the shaft at its height, a tower's leg
// (not the width of the whole tower). Kept in step when the pole changes.
function _dwPoBoxD(P, bh){ const G = dwPoGeo(P); return Math.round(G.lat ? G.leg : G.dAt(_dwEnN(bh, 1.2))); }
function _dwPoBoxSync(P, items){
  if(dwPoIs(P)) items.forEach(x => { if(_dwPoBoxOn(x, P.id)) x.p.pole = _dwPoBoxD(P, x.p.bh); });
}
// What is on the pole: cameras (linked by p.pole) and boxes (linked by p.onpole).
function dwPoMounts(it, d){
  const G = dwPoGeo(it), p = it.p || {}, items = (d && d.items) || [];
  const cams = items.filter(x => x.p && x.p.pole === it.id && dwKind(x.k) && dwKind(x.k).cam).map(c => {
    const q = c.p || {}, kind = _dwPoCamKind(c), W = DW_PO_CAM[kind];
    const h = _dwPoClamp(Number(q.h) > 0 ? Number(q.h) : G.ph, 0.3, G.ph + G.lr);
    const arm = _dwPoNum(q.arm) == null ? W.arm : _dwPoClamp(Number(q.arm), 0, 3);
    const a = Number(c.a) || 0;
    return {it:c, kind, W, h, arm, a, side:Math.cos(a * Math.PI / 180) >= -0.01 ? 1 : -1, sensor:DW_PO_SENSOR[q.thermal] ? q.thermal : "", fov:Number(q.fov) || 0};
  }).sort((a, b) => b.h - a.h);
  const boxes = items.filter(x => _dwPoBoxOn(x, it.id)).map(b => {
    const E = typeof dwEnGeo === "function" ? dwEnGeo(b) : {W:300, H:400, D:200};
    return {it:b, W:E.W, H:Math.round(E.H), D:E.D, h:_dwEnN((b.p || {}).bh, 1.2), ipr:(b.p || {}).ipr || "", a:Number(b.a) || 0};
  });
  if(!boxes.length && p.jb) boxes.push({it:null, W:_dwEnN(p.jbw, 300), H:_dwEnN(p.jbhh, 400), D:_dwEnN(p.jbd, 200), h:_dwEnN(p.jbh, 1.2), ipr:p.jbip || "IP66", a:0});
  if(cams.some(c => c.h > G.ph + 0.01)) G.warn.push("a camera is above the top of the " + (G.lat ? "tower" : "pole"));
  return {G, cams, boxes};
}
function _dwPoSizeText(G){
  if(G.lat) return `${G.lat}-leg tower ${G.ph.toFixed(2)} m, ${G.wt}–${G.wb} mm`;
  if(G.wall) return `wall mast ${G.ml.toFixed(2)} m, Ø ${G.dt} mm`;
  return `${G.ph.toFixed(2)} m, Ø ${G.dt}${G.taper ? "–" + G.db : ""} mm`;
}
function dwPoTitle(it){ const G = dwPoGeo(it); return (G.lat ? "lattice tower " : G.wall ? "" : DW_PO_TYPES[G.pt].lb.replace(/ \([^)]*\)/, "").toLowerCase() + " ") + _dwPoSizeText(G); }

// ── Loads and weights: an estimate for information only ─────────────────────
// q = 0.613 v² (basic velocity pressure, no terrain or height factors), F = q·Cf·A
function dwPoLoads(it, d, M0){
  const M = M0 || dwPoMounts(it, d), G = M.G, v = G.wind, q = 0.613 * v * v, parts = [];
  let steel = 0;
  if(G.lat){
    const env = (G.wt + G.wb) / 2000 * G.ph;
    parts.push({lb:"Tower", A:env * 0.2, Cf:2.4, z:G.ph * (G.wb + 2 * G.wt) / (3 * (G.wb + G.wt)), kg:null});
  } else {
    const L = G.ph - G.z0, dm = (G.db + G.dt) / 2000, per = G.sh === "oct" ? 8 * Math.tan(Math.PI / 8) : Math.PI;
    const kg = per * (dm - G.t / 1000) * (G.t / 1000) * L * 7850;
    steel += kg;
    parts.push({lb:"Shaft", A:dm * L, Cf:G.sh === "oct" ? 1.2 : 0.9, z:G.z0 + L * (G.db + 2 * G.dt) / (3 * (G.db + G.dt)), kg});
    steel += Math.pow(G.plate / 1000, 2) * (G.plateT / 1000) * 7850 * (G.wall ? 0 : 1);
  }
  let eq = 0;
  if(G.lr) parts.push({lb:"Lightning rod", A:0.016 * G.lr, Cf:1.2, z:G.ph + G.lr / 2, kg:2});
  M.cams.forEach(c => { const kg = c.W.kg + (c.sensor ? 2 : 0) + 3 + 4 * c.arm; eq += kg; parts.push({lb:c.W.lb, A:c.W.A + 0.05 * c.arm, Cf:1.2, z:c.h, kg}); });
  M.boxes.forEach(b => { const kg = 2 * (b.W * b.H + b.W * b.D + b.H * b.D) / 1e6 * 0.0015 * 7850 + 5; eq += kg; parts.push({lb:"Box", A:b.W * b.H / 1e6, Cf:1.2, z:b.h, kg}); });
  // v342: a wall mast is held by its two brackets, not at the ground: its moment
  // is the one at the upper bracket (from the part above it), not force × height
  let V = 0, Mo = 0;
  const zf = G.wall ? G.z0 + G.ml * 0.55 : 0, up = G.ph - zf;
  parts.forEach(x => { const F = q * x.Cf * x.A; V += F; Mo += !G.wall ? F * x.z : x.lb === "Shaft" ? F * up / (G.ph - G.z0) * up / 2 : F * Math.max(0, x.z - zf); });
  const steelKg = G.kg != null ? G.kg : G.lat ? null : steel;
  return {v, q, wall:!!G.wall, V:V / 1000, M:Mo / 1000, steel:steelKg, eq, conc:G.mount === "fdn" ? G.fw * G.fl * G.fd / 1e9 : 0, Aeq:parts.filter(x => x.lb !== "Shaft" && x.lb !== "Tower").reduce((a, x) => a + x.A, 0), parts};
}

// ── Tables ──────────────────────────────────────────────────────────────────
function dwPoSpecRows(it, d, M0){
  const M = M0 || dwPoMounts(it, d), G = M.G, p = it.p || {}, B = _dwPoBolts(G), rows = [];
  rows.push(["Type", G.T.lb]);
  rows.push(["Height", `${G.ph.toFixed(2)} m above ${G.mount === "slab" ? "the slab" : "N.G.L."}${G.lr ? `, air terminal tip +${(G.ph + G.lr).toFixed(2)} m` : ""}`]);
  if(G.lat) rows.push(["Tower", `${G.lat} legs Ø ${G.leg} mm, face width ${G.wt} mm at the top to ${G.wb} mm at the base, X-bracing`]);      // v342: as it is drawn
  else if(G.wall) rows.push(["Mast", `Ø ${G.dt} × ${G.t} mm, ${G.ml.toFixed(2)} m long, on 2 wall brackets, bottom at +${G.z0.toFixed(2)} m`]);
  else rows.push(["Shaft", `${G.sh === "oct" ? "Octagonal" : "Round"}, ${G.taper ? `Ø ${G.dt} mm at the top to Ø ${G.db} mm at the base${G.sh === "oct" ? " (across flats)" : ""}` : `Ø ${G.dt} mm`}, wall ${G.t} mm`]);
  rows.push(["Steel", `${G.st} (EN 10025-2)`]);
  rows.push(["Finish", "Hot-dip galvanised (ISO 1461)" + (G.fin ? ", " + G.fin : "")]);
  if(G.tilt) rows.push(["Tilting", `Hinge at +${G.hinge.toFixed(2)} m, lowered by one person for camera service`]);
  if(G.lr) rows.push(["Lightning protection", `Air terminal Ø 16 × ${Math.round(G.lr * 1000)} mm, the ${G.lat ? "tower" : "pole"} as down conductor (IEC 62305-3)`]);
  if(G.door) rows.push(["Service door", `400 × 100 mm at +0.50 m, tamper-proof lock, earth stud inside`]);
  if(G.steps) rows.push(["Climbing", "Removable climbing steps from +2.50 m"]);
  if(G.climb) rows.push(["Climbing", "Climbing ladder with fall-arrest rail (EN 353-1)"]);
  if(G.ladder) rows.push(["Cables", "Cable ladder 300 mm on one face"]);
  M.cams.forEach(c => rows.push([c.it.tag || "Camera", `${c.sensor ? DW_PO_SENSOR[c.sensor] + " " : ""}${_dwPoLc(c.W.lb)} at +${c.h.toFixed(2)} m on a ${Math.round(c.arm * 1000)} mm arm, facing ${Math.round(((c.a % 360) + 360) % 360)}°`]));
  M.boxes.forEach(b => rows.push([b.it ? b.it.tag || "Box" : "Junction box", `${b.W} × ${b.H} × ${b.D} mm${b.ipr ? ", " + b.ipr : ""}, centre +${b.h.toFixed(2)} m, 2 band clamps`]));
  if(!G.wall){
    const bolts = `${G.nb} × ${G.bsz} × ${G.bl} mm ${G.mount === "fdn" ? "J-bolts" : "chemical anchors"}`;
    rows.push(["Base", `${G.lat ? G.lat + " leg plates" : "Base plate"} ${G.plate} × ${G.plate} × ${G.plateT} mm, ${bolts}${G.lat ? " per leg" : ""}, ${B.pcd ? "PCD " + Math.round(B.pcd) : Math.round(B.cc) + (G.nb > 4 ? " mm between the outer bolts" : " mm c/c")}, grout 30 mm`]);
  }
  if(G.mount === "fdn") rows.push(["Foundation", `RCC ${G.fw} × ${G.fl} × ${G.fd} mm, concrete ${G.conc}, 50 mm blinding; reinforcement to the structural design`]);
  // v347: on a slab, a roof or a wall it is bonded to the building's earth, as the elevation says (the specification and the materials had an earth rod and its pit)
  if(G.earth && G.bar) rows.push(["Earthing", "Bonded to the building earth bar, 16 mm² Cu (IEC 62305)"]);
  else if(G.earth) rows.push(["Earthing", `${G.rods} × copper-bonded earth rod Ø 16 × ${G.rodl} m, 16 mm² Cu to the earth stud, R ≤ ${G.ohm} Ω (IEC 62305)`]);
  if(G.cond && !G.wall) rows.push(["Cable entry", `${G.cond} × Ø ${G.condd} mm conduit${G.cond === 1 ? "" : "s"} through the ${G.mount === "fdn" ? "foundation" : "slab"} into the ${G.lat ? "tower" : "shaft"}`]);
  if(p.model) rows.push(["Model / part no.", String(p.model)]);
  return rows;
}
function _dwPoKnm(v){ return v < 1 ? Math.round(v * 100) / 100 : Math.round(v * 10) / 10; }      // v347: a small mast's moment showed as 0 kN·m
function dwPoLoadRows(it, d, M0){
  const L = dwPoLoads(it, d, M0), f1 = v => v < 1 ? v.toFixed(2) : (Math.round(v * 10) / 10).toLocaleString("en-GB"), rows = [];
  rows.push(["Basic wind speed", `${L.v} m/s (q = ${Math.round(L.q)} Pa)`]);
  rows.push(["Equipment wind area", L.Aeq.toFixed(2) + " m²"]);
  rows.push([L.wall ? "Wind force (estimate)" : "Base shear (estimate)", (Math.round(L.V * 100) / 100).toFixed(2) + " kN"]);
  rows.push([L.wall ? "Moment at the upper bracket (estimate)" : "Base moment (estimate)", f1(L.M) + " kN·m"]);
  if(L.steel != null) rows.push(["Steel weight (estimate)", Math.round(L.steel) + " kg"]);
  rows.push(["Equipment weight", Math.round(L.eq) + " kg"]);
  if(L.conc) rows.push(["Concrete", L.conc.toFixed(2) + " m³"]);
  rows.push(["Note", "For information only, not a structural design (EN 1991-1-4, EN 40-3, TIA-222)"]);
  return rows;
}
// Bill of materials of one pole: [description, model, qty]. withDev adds the
// cameras and linked boxes (they have their own lines in the drawing's BOQ).
function dwPoBomRows(it, d, withDev, M0){
  const M = M0 || dwPoMounts(it, d), G = M.G, p = it.p || {}, rows = [], legs = G.lat || 1;
  rows.push([G.T.lb.replace(/ \([^)]*\)/, "") + ", " + _dwPoSizeText(G) + (G.lat ? "" : `, ${G.t} mm wall`) + `, ${G.st}, hot-dip galvanised${G.fin ? ", " + G.fin : ""}`, p.model || "", 1]);
  if(G.lr) rows.push([`Lightning air terminal Ø 16 × ${Math.round(G.lr * 1000)} mm with base clamp`, "", 1]);
  const arms = new Map();
  M.cams.forEach(c => { if(c.arm > 0){ const k = Math.round(c.arm * 1000); arms.set(k, (arms.get(k) || 0) + 1); } });
  [...arms.keys()].sort((a, b) => b - a).forEach(k => rows.push([`Camera arm ${k} mm with ${G.lat ? "leg" : "pole"} clamp and camera adapter`, "", arms.get(k)]));
  if(withDev){
    const cm = new Map();
    M.cams.forEach(c => { const lb = (c.sensor ? DW_PO_SENSOR[c.sensor] + " " : "") + _dwPoLc(c.W.lb), m = (c.it.p || {}).m || "", k = lb + "|" + m, r = cm.get(k);
      if(r){ r[2]++; r[3].push(c.it.tag); } else cm.set(k, [lb, m, 1, [c.it.tag]]); });
    cm.forEach(r => rows.push([r[0].charAt(0).toUpperCase() + r[0].slice(1) + " (" + r[3].filter(Boolean).join(", ") + ")", r[1], r[2]]));
  }
  M.boxes.forEach(b => { if(!b.it) rows.push([`Outdoor junction box ${b.W} × ${b.H} × ${b.D} mm, ${b.ipr || "IP66"}`, "", 1]); else if(withDev) rows.push([`Outdoor box ${b.it.tag || ""} ${b.W} × ${b.H} × ${b.D} mm${b.ipr ? ", " + b.ipr : ""}`, (b.it.p || {}).model || "", 1]); });
  // v370: a box drawn as a device brings its own pole kit with its band clamps (42), so the drawing's bill ordered them twice;
  // and on a tapered pole boxes at other heights have clamps of another size (all of them had the first one's)
  const cl = new Map();
  M.boxes.forEach(b => { if(b.it && !withDev) return; const k = Math.round(G.lat ? G.leg : G.dAt(b.h)); cl.set(k, (cl.get(k) || 0) + 1); });
  cl.forEach((n, k) => rows.push([`Band clamp set for box on Ø ${k} mm`, "", n]));
  if(G.door) rows.push(["Service door 400 × 100 mm with tamper-proof lock", "", 1]);
  if(G.steps) rows.push(["Removable climbing step", "", Math.max(1, Math.floor((G.ph - 2.5) / 0.4))]);
  if(G.climb) rows.push([`Climbing ladder with fall-arrest rail, ${G.ph.toFixed(1)} m`, "", 1]);
  if(G.ladder) rows.push([`Cable ladder 300 mm, ${G.ph.toFixed(1)} m`, "", 1]);
  if(G.wall) rows.push([`Wall bracket for Ø ${G.dt} mm mast with 4 × M12 anchors`, "", 2]);
  else {
    rows.push([`${G.lat ? "Leg plate" : "Base plate"} ${G.plate} × ${G.plate} × ${G.plateT} mm${G.lat ? "" : " (welded to the pole)"}`, "", legs]);
    rows.push([G.mount === "fdn" ? `Anchor J-bolt ${G.bsz} × ${G.bl} mm, galvanised, 2 nuts + 2 washers` : `Chemical anchor ${G.bsz} × ${G.bl} mm`, "", G.nb * legs]);
    if(G.mount === "fdn") rows.push(["Bolt template (setting ring)", "", legs]);
    rows.push(["Non-shrink grout under the base plate, 30 mm", "", legs]);
  }
  if(G.mount === "fdn") rows.push([`RCC foundation ${G.fw} × ${G.fl} × ${G.fd} mm, ${G.conc} (${(G.fw * G.fl * G.fd / 1e9).toFixed(2)} m³)`, "", 1]);
  if(G.cond && !G.wall) rows.push([`Conduit Ø ${G.condd} mm uPVC with long bend into the ${G.lat ? "tower" : "pole"}`, "", G.cond]);
  if(G.earth && G.bar) rows.push(["Earth conductor 16 mm² Cu (green/yellow) with lugs, to the building earth bar", "", 1]);
  else if(G.earth){
    rows.push([`Copper-bonded earth rod Ø 16 × ${G.rodl} m with clamp`, "", G.rods]);
    rows.push(["Earth conductor 16 mm² Cu (green/yellow) with lugs", "", 1]);
    rows.push(["Earth inspection pit with test link", "", 1]);
  }
  return rows;
}
function _dwPoTables(it, d, M){
  return [{t:"SPECIFICATION", r:dwPoSpecRows(it, d, M)}, {t:"LOADS — FOR INFORMATION ONLY", r:dwPoLoadRows(it, d, M)},
    {t:"BILL OF MATERIALS", r:dwPoBomRows(it, d, true, M).map((r, i) => [i + 1 + ". " + r[0] + (r[1] ? " — " + r[1] : ""), r[2]]), cols:[0.86, 0.14]}];
}
// The drawing's BOQ: pole parts only; cameras and boxes count themselves.
function dwPoBoq(it, d, add){
  const lb = DW_SYS.pole.lb;
  dwPoBomRows(it, d, false).forEach((r, i) => {
    if(i === 0) return add("po|" + r[0] + "|" + r[1], ["", r[0], r[1], lb, "No.", 1]);
    for(let n = 0; n < r[2]; n++) add("pop|" + r[0] + "|" + r[1], ["", r[0], r[1], lb, "No.", 1]);
  });
}
function dwPoXlsx(d, items, sheet){
  const poles = items.filter(x => dwKind(x.k) && dwKind(x.k).pole && dwPoIs(x));
  if(!poles.length) return;
  sheet("Poles", "Poles and towers (loads for information only, not a structural design)", ["Pole", "Type", "Height (m)", "Top (mm)", "Base (mm)", "Wall (mm)", "Steel", "Fixing", "Base plate (mm)", "Anchor bolts", "Foundation (mm)", "Cameras", "Boxes", "Wind (m/s)", "Base shear (kN)", "Base moment (kN·m)"],
    poles.map(it => { const M = dwPoMounts(it, d), G = M.G, L = dwPoLoads(it, d, M);
      return [it.tag || "", G.T.lb, G.ph, G.lat ? G.wt : G.dt, G.lat ? G.wb : G.db, G.lat ? "" : G.t, G.st, G.wall ? "Wall brackets" : DW_PO_MOUNT[G.mount],
        G.wall ? "" : `${G.plate} × ${G.plate} × ${G.plateT}`, G.wall ? "" : `${G.nb * (G.lat || 1)} × ${G.bsz} × ${G.bl}`, G.mount === "fdn" ? `${G.fw} × ${G.fl} × ${G.fd}` : "",
        M.cams.map(c => `${c.it.tag || ""} +${c.h.toFixed(2)}`).join(", "), M.boxes.map(b => b.it ? b.it.tag || "" : "JB").join(", "), G.wind, Math.round(L.V * 100) / 100, _dwPoKnm(L.M)]; }));
}

// ════════════════════════════════════════════════════════════════════════════
//  DRAWING — views at a real scale; heights as levels from N.G.L. ±0.000
// ════════════════════════════════════════════════════════════════════════════
const _DW_PO_LM = 16, _DW_PO_RM = 60, _DW_PO_TM = 4, _DW_PO_BM = 8;
const _DW_PO_HID = {stroke:"#5F6E82", lw:0.18, dash:[1.6, 0.8]}, _DW_PO_FILL = "#EEF1F4", _DW_PO_STEELC = "#C9CED4";
function _dwPoPick(size, aw, ah){ for(const N of DW_EN_SCALES){ const S = size(1 / N); if(S.w <= aw && S.h <= ah) return N; } return 0; }
function _dwPoFitS(size, aw, ah){ let lo = 1e-5, hi = 1; for(let i = 0; i < 40; i++){ const m = (lo + hi) / 2, S = size(m); if(S.w <= aw && S.h <= ah) lo = m; else hi = m; } return lo; }
function _dwPoLvl(z){ const v = Math.round(z) / 1000; return (v > 0 ? "+" : v < 0 ? "-" : "±") + Math.abs(v).toFixed(3); }
function _dwPoBox(P, x1, y1, x2, y2, st){ P.style(st); P.path([[x1, y1, x2, y1, x2, y2, x1, y2]], true); }
// the radius of the shaft (or half the tower face) at height z mm, and where
// arms and boxes are fixed
function _dwPoSurf(G, z){ return G.rAt(z / 1000); }
function _dwPoElevExt(M){
  const G = M.G, base = G.lat ? G.wb / 2 + G.plate / 2 : G.wall ? G.dt / 2 : Math.max(G.db / 2, G.plate / 2);
  let l = base, r = base;
  if(G.mount === "fdn"){ l = Math.max(l, G.fw / 2 + 150); r = Math.max(r, G.fw / 2 + (G.earth ? 450 : 150)); }
  if(G.mount === "slab"){ l = Math.max(l, G.plate / 2 + 300); r = Math.max(r, G.plate / 2 + 300); }
  if(G.wall) l = Math.max(l, G.dt / 2 + G.wgap + 300);
  M.cams.forEach(c => { const e = _dwPoSurf(G, c.h * 1000) + Math.max(0.04, c.arm) * 1000 + c.W.w; if(c.side > 0) r = Math.max(r, e); else l = Math.max(l, e); });
  M.boxes.forEach(b => { r = Math.max(r, _dwPoSurf(G, b.h * 1000) + 60 + b.D + 30); });
  return {l, r, top:(G.ph + G.lr) * 1000 + 100, bot:G.mount === "fdn" ? G.fd + 100 : G.mount === "slab" ? 300 : 120};
}
function _dwPoElevSize(E, s, f){ return {w:(E.l + E.r) * s + (_DW_PO_LM + _DW_PO_RM) * f, h:(E.top + E.bot) * s + (_DW_PO_TM + _DW_PO_BM) * f}; }
function _dwPoSemi(cx, cy, r, down){ const o = []; for(let i = 0; i <= 12; i++){ const a = Math.PI * i / 12; o.push(cx + r * Math.cos(a), cy + (down ? -1 : 1) * r * Math.sin(a)); } return o; }
// A: the elevation. Arms and boxes are turned into the plane of the drawing
// (their true bearings are in the top view).
function _dwPoPaintElev(P, it, d, M, x, y, w, h, s, f, label, top){
  const G = M.G, E = _dwPoElevExt(M), S = _dwPoElevSize(E, s, f);
  const x0 = x + Math.max(0, (w - S.w) / 2), y0 = y + Math.max(0, top ? h - S.h : (h - S.h) / 2);
  const ox = x0 + _DW_PO_LM * f + E.l * s, oy = y0 + _DW_PO_BM * f + E.bot * s;
  const X = v => ox + v * s, Z = v => oy + v * s, R = z => _dwPoSurf(G, z);
  const B = _dwPoBolts(G), zb = G.wall ? G.z0 * 1000 : G.grout + G.plateT, ztop = G.ph * 1000, co = [], lv = [{z:0, t:G.mount === "slab" ? " T.O.S." : " N.G.L."}];
  const thk = _DW_EN_THK, thn = _DW_EN_THN;
  const legs = G.lat ? [-G.wb / 2, G.wb / 2] : G.wall ? [] : [0];
  // ground or slab
  if(G.mount === "slab"){ _dwEnHatch(P, X(-E.l), Z(-250), (E.l + E.r) * s, 250 * s, 1.6 * f); _dwPoBox(P, X(-E.l), Z(-250), X(E.r), Z(0), thn); }
  else {
    P.style({stroke:"#8D99A6", lw:0.12});
    const gx0 = X(-E.l), gx1 = X(E.r), a = G.mount === "fdn" ? X(-G.fw / 2) : -1e9, b = G.mount === "fdn" ? X(G.fw / 2) : -1e9, seg = [];
    for(let gx = gx0 + 1.2 * f; gx < gx1; gx += 1.5 * f) if(gx < a || gx - 1.1 * f > b) seg.push([gx, oy, gx - 1.1 * f, oy - 1.1 * f]);
    if(seg.length) P.path(seg, false);
  }
  P.style({stroke:DW_INK, lw:0.35}); P.path([[X(-E.l), oy, X(E.r), oy]], false);
  // foundation (hidden, below ground)
  if(G.mount === "fdn"){
    P.style(_DW_PO_HID); P.path([[X(-G.fw / 2), Z(0), X(-G.fw / 2), Z(-G.fd), X(G.fw / 2), Z(-G.fd), X(G.fw / 2), Z(0)]], false);
    P.path([[X(-G.fw / 2 - 50), Z(-G.fd - 50), X(G.fw / 2 + 50), Z(-G.fd - 50)]], false);
    lv.push({z:-G.fd, t:""});
    co.push({x:G.fw / 2 - 40, z:-G.fd * 0.55, t:`RCC FOUNDATION ${G.fw} × ${G.fl} × ${G.fd}, ${G.conc}`});
    if(G.cond){ const dz = Math.min(600, G.fd - 150); P.style(_DW_PO_HID); P.path([[X(-E.l + 40), Z(-dz), X(-60), Z(-dz), X(0), Z(-dz + 60), X(0), Z(0)]], false);
      co.push({x:-G.fw / 2 + 60, z:-dz, t:`${G.cond} × Ø${G.condd} CONDUIT${G.cond === 1 ? "" : "S"} INTO THE ${G.lat ? "TOWER" : "POLE"}`}); }
  }
  // grout, plates and anchors
  legs.forEach(cx => {
    _dwPoBox(P, X(cx - G.plate / 2), Z(0), X(cx + G.plate / 2), Z(G.grout), {stroke:DW_INK, lw:0.13, fill:"#E3E7EC"});
    _dwPoBox(P, X(cx - G.plate / 2), Z(G.grout), X(cx + G.plate / 2), Z(zb), {stroke:DW_INK, lw:0.35, fill:_DW_PO_STEELC});
    const xs = [...new Set(B.pts.map(q => Math.round(q[0])))];
    xs.forEach(bx => {
      const xx = cx + bx, out = Math.sign(bx) || 1;
      _dwPoBox(P, X(xx - G.bd * 0.85), Z(zb), X(xx + G.bd * 0.85), Z(zb + G.bd * 0.9), {stroke:DW_INK, lw:0.13, fill:"#9AA3AD"});
      _dwPoBox(P, X(xx - G.bd / 2), Z(zb + G.bd * 0.9), X(xx + G.bd / 2), Z(zb + G.bd * 1.4), thn);
      P.style(_DW_PO_HID);
      const zl = G.mount === "fdn" ? zb + G.bd * 1.4 - G.bl : Math.max(-215, zb + G.bd * 1.4 - G.bl);
      if(G.mount === "fdn") P.path([[X(xx), Z(0), X(xx), Z(zl + G.bd), X(xx + out * 3 * G.bd), Z(zl)]], false); else P.path([[X(xx), Z(0), X(xx), Z(zl)]], false);
    });
  });
  if(!G.wall){
    co.push({x:(legs[legs.length - 1] || 0) + G.plate / 2 - 20, z:G.grout + G.plateT / 2, t:`${G.lat ? "LEG PLATES" : "BASE PLATE"} ${G.plate} × ${G.plate} × ${G.plateT}, GROUT 30`});
    const bx = Math.max(...B.pts.map(q => q[0]));
    co.push({x:(legs[legs.length - 1] || 0) + bx, z:-Math.min(250, G.bl / 3), t:`${G.nb * (G.lat || 1)} × ${G.bsz} × ${G.bl} ${G.mount === "fdn" ? "J-BOLTS" : "CHEMICAL ANCHORS"}, GALVANISED`});
  }
  // the shaft or the tower
  if(G.lat){
    const hw = z => G.dAt(z / 1000) / 2, n = Math.max(3, Math.round(G.ph / 1.5)), seg = [];
    for(let i = 0; i <= n; i++){
      const za = zb + (ztop - zb) * i / n, a = hw(za); seg.push([X(-a), Z(za), X(a), Z(za)]);
      if(i < n){ const zc = zb + (ztop - zb) * (i + 1) / n, c = hw(zc); seg.push([X(-a), Z(za), X(c), Z(zc)], [X(a), Z(za), X(-c), Z(zc)]); }
    }
    P.style({stroke:DW_INK, lw:0.18}); P.path(seg, false);
    if(G.lat === 3){ P.style({stroke:DW_MUTE, lw:0.13}); P.path([[X(0), Z(zb), X(0), Z(ztop)]], false); }
    P.style({stroke:DW_INK, lw:0.5}); P.path([[X(-hw(zb)), Z(zb), X(-hw(ztop)), Z(ztop)], [X(hw(zb)), Z(zb), X(hw(ztop)), Z(ztop)], [X(-hw(ztop)), Z(ztop), X(hw(ztop)), Z(ztop)]], false);
    if(G.climb){ const rg = []; for(let z = zb + 300; z < ztop - 100; z += 300) rg.push([X(-200), Z(z), X(200), Z(z)]); rg.push([X(-200), Z(zb + 200), X(-200), Z(ztop)], [X(200), Z(zb + 200), X(200), Z(ztop)]);
      P.style({stroke:DW_MUTE, lw:0.1}); P.path(rg, false); co.push({x:200, z:ztop * 0.35, t:"CLIMBING LADDER WITH FALL-ARREST RAIL"}); }
    if(G.ladder) co.push({x:hw(ztop * 0.55) * 0.7, z:ztop * 0.55, t:"CABLE LADDER 300 ON ONE FACE"});
    co.push({x:hw(ztop * 0.75), z:ztop * 0.75, t:`${G.lat}-LEG LATTICE TOWER, LEGS Ø${G.leg}, ${G.st}, HDG ISO 1461`});
    co.push({x:hw(ztop), z:ztop, t:`TOP FACE WIDTH ${G.wt}`});
    co.push({x:hw(zb + 400), z:zb + 400, t:`BASE FACE WIDTH ${G.wb}`});
  } else {
    const r0 = R(zb), r1 = R(ztop);
    P.style({stroke:DW_INK, lw:0.5, fill:_DW_PO_FILL}); P.path([[X(-r0), Z(zb), X(-r1), Z(ztop), X(r1), Z(ztop), X(r0), Z(zb)]], true);
    if(G.sh === "oct"){ const k = Math.tan(Math.PI / 8); P.style({stroke:DW_INK, lw:0.13}); P.path([[X(-r0 * k), Z(zb), X(-r1 * k), Z(ztop)], [X(r0 * k), Z(zb), X(r1 * k), Z(ztop)]], false); }
    P.style({stroke:DW_INK, lw:0.5}); P.path([[X(-r1 - 6), Z(ztop), X(r1 + 6), Z(ztop)]], false);
    if(G.tilt){ const zh = G.hinge * 1000, rh = R(zh); P.style({stroke:DW_INK, lw:0.35}); P.path([[X(-rh - 30), Z(zh), X(rh + 30), Z(zh)]], false);
      P.style({stroke:DW_INK, lw:0.18, fill:"#FFFFFF"}); P.circle(X(-rh - 30), Z(zh), Math.max(0.5 * f, 20 * s)); co.push({x:rh + 30, z:zh, t:`HINGE AT +${G.hinge.toFixed(3)}, COUNTERWEIGHT BELOW`}); lv.push({z:zh, t:""}); }
    if(G.wall){
      const wx = r0 + G.wgap, wt2 = (G.z0 + G.ml * 0.6) * 1000;
      _dwEnHatch(P, X(-wx - 250), Z(0), 250 * s, wt2 * s, 1.6 * f); _dwPoBox(P, X(-wx - 250), Z(0), X(-wx), Z(wt2), thk);
      [G.z0 * 1000 + 150, G.z0 * 1000 + G.ml * 550].forEach(zz => { _dwPoBox(P, X(-wx), Z(zz - 30), X(-r0), Z(zz + 30), {stroke:DW_INK, lw:0.25, fill:_DW_PO_STEELC}); _dwPoBox(P, X(-r0 - 10), Z(zz - 40), X(r0 + 10), Z(zz + 40), thn); });
      co.push({x:-r0, z:G.z0 * 1000 + G.ml * 550, t:`2 WALL BRACKETS, STAND-OFF ${G.wgap}, 4 × M12 ANCHORS EACH`});
      lv.push({z:G.z0 * 1000, t:""});
    }
    if(G.door){ const dw = G.db < 130 ? 40 : 50; _dwPoBox(P, X(-dw), Z(500), X(dw), Z(900), {stroke:DW_INK, lw:0.18, fill:"#FFFFFF"}); co.push({x:dw, z:700, t:"SERVICE DOOR 400 × 100, TAMPER-PROOF LOCK, EARTH STUD"}); }
    if(G.steps){ const st = []; let sg = 1; for(let z = 2500; z < ztop - 300; z += 400){ st.push([X(sg * R(z)), Z(z), X(sg * (R(z) + 120)), Z(z)]); sg = -sg; } P.style({stroke:DW_INK, lw:0.25}); if(st.length) P.path(st, false);
      if(st.length) co.push({x:R(2500) + 120, z:2500, t:"REMOVABLE CLIMBING STEPS FROM +2.500"}); }
    const zm = G.z0 * 1000 + (ztop - G.z0 * 1000) * 0.6;
    co.push({x:R(zm) * 0.4, z:zm, t:`${G.wall ? "MAST" : G.sh === "oct" ? "OCTAGONAL POLE" : G.taper ? "CONICAL POLE" : "TUBULAR POLE"} ${G.st}, HOT-DIP GALVANISED ISO 1461${G.fin ? ", " + G.fin : ""}`});
    co.push({x:r1, z:ztop - 80, t:`TOP Ø${G.dt} × ${G.t}${G.sh === "oct" ? " A/F" : ""}`});
    if(G.taper) co.push({x:R(zb + 250), z:zb + 250, t:`BASE Ø${G.db}${G.sh === "oct" ? " A/F" : ""}`});
  }
  lv.push({z:ztop, t:""});
  // lightning air terminal
  if(G.lr){
    const zt = ztop + G.lr * 1000;
    _dwPoBox(P, X(-30), Z(ztop), X(30), Z(ztop + 80), {stroke:DW_INK, lw:0.18, fill:_DW_PO_STEELC});
    P.style({stroke:DW_INK, lw:0.25, fill:"#FFFFFF"}); P.path([[X(-8), Z(ztop + 80), X(-8), Z(zt - 60), X(0), Z(zt), X(8), Z(zt - 60), X(8), Z(ztop + 80)]], true);
    lv.push({z:zt, t:""}); co.push({x:8, z:zt - 120, t:`AIR TERMINAL Ø16 × ${Math.round(G.lr * 1000)} (IEC 62305-3)`});
  }
  // boxes on band clamps
  M.boxes.forEach(b => {
    const zc = b.h * 1000, rs = R(zc), xa = rs + 60;
    [zc - b.H * 0.3, zc + b.H * 0.3].forEach(zz => { P.style({stroke:DW_INK, lw:0.35}); P.path([[X(rs), Z(zz), X(xa), Z(zz)]], false); _dwPoBox(P, X(-rs - 6), Z(zz - 15), X(rs + 6), Z(zz + 15), thn); });
    _dwPoBox(P, X(xa), Z(zc - b.H / 2), X(xa + b.D), Z(zc + b.H / 2), {stroke:DW_INK, lw:0.35, fill:"#E9ECEF"});
    _dwPoBox(P, X(xa + b.D - 25), Z(zc - b.H / 2 + 15), X(xa + b.D), Z(zc + b.H / 2 - 15), thn);
    lv.push({z:zc, t:""});
    co.push({x:xa + b.D, z:zc + b.H * 0.2, t:`${b.it ? (b.it.tag || "BOX") + " OUTDOOR BOX" : "JUNCTION BOX"} ${b.W} × ${b.H} × ${b.D}${b.ipr ? ", " + b.ipr : ""}, CENTRE +${(zc / 1000).toFixed(3)}`});
  });
  // cameras on arms
  M.cams.forEach(c => {
    const zc = c.h * 1000, sg = c.side, rs = Math.min(ztop, zc) === zc ? R(zc) : 0, arm = Math.max(40, c.arm * 1000), ex = sg * (rs + arm);
    _dwPoBox(P, X(sg * rs), Z(zc - 60), X(sg * (rs + 40)), Z(zc + 60), {stroke:DW_INK, lw:0.18, fill:_DW_PO_STEELC});
    _dwPoBox(P, X(sg * rs), Z(zc - 25), X(ex), Z(zc + 25), {stroke:DW_INK, lw:0.25, fill:_DW_PO_STEELC});
    const st = {stroke:DW_INK, lw:0.25, fill:"#FFFFFF"}; let pz = zc - 150;
    if(c.kind === "ptz"){
      const cx = ex - sg * 40;
      _dwPoBox(P, X(cx - 40), Z(zc - 130), X(cx + 40), Z(zc - 25), st);
      _dwPoBox(P, X(cx - 110), Z(zc - 260), X(cx + 110), Z(zc - 130), st);
      P.style(st); P.path([_dwPoSemi(X(cx), Z(zc - 260), 100 * s, true)], true);
      pz = zc - 200;
    } else if(c.kind === "dome" || c.kind === "fish"){
      const r = c.W.w / 2 - 10;
      _dwPoBox(P, X(ex - r - 10), Z(zc - 45), X(ex + r + 10), Z(zc - 25), st);
      P.style(st); P.path([_dwPoSemi(X(ex), Z(zc - 45), r * s, true)], true); pz = zc - 70;
    } else {
      const L = c.W.w;
      _dwPoBox(P, X(ex - 20), Z(zc - 90), X(ex + 20), Z(zc - 25), st);
      _dwPoBox(P, X(ex - sg * 80), Z(zc - 190), X(ex + sg * (L - 80)), Z(zc - 90), st);
      P.style({stroke:DW_INK, lw:0.25}); P.path([[X(ex - sg * 100), Z(zc - 82), X(ex + sg * (L - 40)), Z(zc - 82)]], false);
      pz = zc - 140;
    }
    lv.push({z:zc, t:""});
    const px = c.kind === "ptz" ? ex - sg * 40 : ex;
    co.push({x:px, z:pz, t:`${c.it.tag || "CAMERA"} ${c.sensor ? DW_PO_SENSOR[c.sensor] + " " : ""}${c.W.lb} ON ${Math.round(c.arm * 1000)} ARM, +${c.h.toFixed(3)}`});
  });
  // earthing
  if(G.earth && G.mount === "fdn"){
    const xr = G.fw / 2 + 300, rl = G.rodl * 1000, ze = Math.max(-G.fd + 100, -300 - rl);
    P.style({stroke:DW_INK, lw:0.18, dash:[1.2, 0.6]}); P.path([[X(legs[legs.length - 1] + G.plate / 2), Z(G.grout), X(G.fw / 2 + 80), Z(-150), X(xr), Z(-300)]], false);
    P.style({stroke:DW_INK, lw:0.4}); P.path([[X(xr), Z(-300), X(xr), Z(ze)]], false);
    if(-300 - rl < ze){ P.style({stroke:DW_INK, lw:0.18}); P.path([[X(xr) - 1.2 * f, Z(ze) - 0.4 * f, X(xr) - 0.3 * f, Z(ze) + 0.4 * f, X(xr) + 0.3 * f, Z(ze) - 0.4 * f, X(xr) + 1.2 * f, Z(ze) + 0.4 * f]], false); }
    co.push({x:xr, z:-300 - Math.min(rl, 300), t:`${G.rods} × EARTH ROD Ø16 × ${G.rodl} m, 16 mm² Cu, R ≤ ${G.ohm} Ω (IEC 62305)`});
  } else if(G.earth) co.push({x:G.wall ? R(G.z0 * 1000 + 100) : G.plate / 2, z:G.wall ? G.z0 * 1000 + 100 : zb, t:G.bar ? "BOND TO THE BUILDING EARTH BAR, 16 mm² Cu (IEC 62305)" : `${G.rods} × EARTH ROD Ø16 × ${G.rodl} m, 16 mm² Cu, R ≤ ${G.ohm} Ω (IEC 62305)`});
  // levels: on the left, from N.G.L.
  const xl = X(-E.l) - 3 * f, seen = new Set(), L = lv.filter(q => { const k = Math.round(q.z); if(seen.has(k)) return false; seen.add(k); return true; }).sort((a, b) => b.z - a.z);
  let prev = Infinity;
  L.forEach(q => {
    const yy = Z(q.z), ty = Math.min(yy, prev - 2.6 * f); prev = ty;
    const tl = xl - (q.t ? 12.6 : 10) * f;      // v347: room for "N.G.L." (the level mark stood on it)
    P.style({stroke:DW_INK, lw:0.13}); P.path([[tl, ty, xl - 2.4 * f, ty, xl, yy, xl + 1.2 * f, yy]], false);
    if(q.z){ P.style({stroke:DW_MUTE, lw:0.08, dash:[0.8, 0.8]}); P.path([[xl + 1.2 * f, yy, X(-Math.min(E.l, Math.max(0, q.z > 0 && q.z <= ztop + 1 ? R(Math.max(zb, q.z)) : 0))), yy]], false); }
    P.style({stroke:DW_INK, fill:DW_INK, lw:0.05}); P.path([[xl, yy, xl - 0.8 * f, yy + 1.4 * f, xl + 0.8 * f, yy + 1.4 * f]], true);
    P.text(_dwPoLvl(q.z) + (q.t || ""), tl, ty + 0.5 * f, {size:1.7 * f, color:DW_INK});
  });
  // callouts: on the right, in order of height, never overlapping
  const cx0 = X(E.r) + 4 * f, cw = (_DW_PO_RM - 6) * f, ts = 1.7 * f, lh = 2.2 * f;
  const C = co.map(q => ({...q, L:dwWrap(String(q.t).toUpperCase(), cw, ts, false, 3)})).sort((a, b) => b.z - a.z);
  let lim = y0 + S.h;
  C.forEach(q => { q.h = q.L.length * lh; q.top = Math.min(Z(q.z) + q.h / 2, lim); lim = q.top - q.h - 0.7 * f; });
  let floor = y0 + 1 * f;
  for(let i = C.length - 1; i >= 0; i--){ const q = C[i]; if(q.top - q.h < floor) q.top = floor + q.h; floor = q.top + 0.7 * f; }
  C.forEach(q => {
    const px = X(q.x), pz = Z(q.z), ly = q.top - lh * 0.55;
    P.style({stroke:DW_INK, lw:0.1}); P.path([[px, pz, cx0 - 1.5 * f, ly, cx0 - 0.3 * f, ly]], false);
    P.style({stroke:null, fill:DW_INK}); P.circle(px, pz, 0.32 * f);
    q.L.forEach((ln, k) => P.text(ln, cx0, q.top - lh * 0.8 - k * lh, {size:ts, color:DW_INK}));
  });
  if(label) P.text(dwFitText(label, S.w, 2.2 * f, true), x0 + S.w / 2, oy - E.bot * s - _DW_PO_BM * f + 1.2 * f, {size:2.2 * f, bold:true, al:"c", color:DW_NAVY});
  return S;
}
// polygon points: n sides, flats facing the axes, "across flats" a
function _dwPoPoly(cx, cy, a, n, s){ const R = a / 2 / Math.cos(Math.PI / n), o = []; for(let i = 0; i < n; i++){ const t = Math.PI / n + i * 2 * Math.PI / n; o.push(cx + R * s * Math.cos(t), cy + R * s * Math.sin(t)); } return o; }
function _dwPoCircle(P, cx, cy, r, st){ P.style(st); P.circle(cx, cy, r); }
function _dwPoLegs(G){ const n = G.lat, r = n === 3 ? G.wb / Math.sqrt(3) : G.wb / Math.SQRT2, a0 = n === 3 ? 90 : 45; return Array.from({length:n}, (_, i) => { const a = (a0 + i * 360 / n) * Math.PI / 180; return [r * Math.cos(a), r * Math.sin(a)]; }); }
// B: top view, arms at their true bearings
function _dwPoTopR(M){
  const G = M.G; let r = G.lat ? G.wb / (G.lat === 3 ? Math.sqrt(3) : Math.SQRT2) + G.plate * 0.75 : G.wall ? G.dt / 2 + G.wgap + 300 : Math.max(G.plate * 0.75, G.db / 2);
  M.cams.forEach(c => { r = Math.max(r, _dwPoSurf(G, c.h * 1000) + c.arm * 1000 + c.W.w + 260); });
  M.boxes.forEach(b => { r = Math.max(r, _dwPoSurf(G, b.h * 1000) + 60 + b.D + 60, b.W / 2 + 100); });
  return r + 80;
}
function _dwPoTopSize(M, s, f){ const r = _dwPoTopR(M); return {w:2 * r * s + 4 * f, h:2 * r * s + 8 * f}; }
function _dwPoPaintTop(P, it, d, M, x, y, w, h, s, f, label){
  const G = M.G, S = _dwPoTopSize(M, s, f), x0 = x + Math.max(0, (w - S.w) / 2), y0 = y + Math.max(0, (h - S.h) / 2);
  const rr = _dwPoTopR(M), cx = x0 + S.w / 2, cy = y0 + 7 * f + rr * s, X = v => cx + v * s, Y = v => cy + v * s;
  const thk = _DW_EN_THK, thn = _DW_EN_THN;
  if(G.lat){
    const L = _dwPoLegs(G), k = G.wt / G.wb;
    L.forEach(q => _dwPoBox(P, X(q[0] - G.plate / 2), Y(q[1] - G.plate / 2), X(q[0] + G.plate / 2), Y(q[1] + G.plate / 2), thn));
    P.style({stroke:DW_INK, lw:0.13}); P.path([L.flatMap(q => [X(q[0] * k), Y(q[1] * k)])], true);
    P.style({stroke:DW_INK, lw:0.35}); P.path([L.flatMap(q => [X(q[0]), Y(q[1])])], true);
    L.forEach(q => _dwPoCircle(P, X(q[0]), Y(q[1]), Math.max(0.4 * f, G.leg / 2 * s), {stroke:DW_INK, lw:0.35, fill:_DW_PO_STEELC}));
  } else {
    if(G.wall){ const wx = G.dt / 2 + G.wgap; _dwEnHatch(P, X(-wx - 250), Y(-400), 250 * s, 800 * s, 1.6 * f); _dwPoBox(P, X(-wx - 250), Y(-400), X(-wx), Y(400), thk); _dwPoBox(P, X(-wx), Y(-60), X(-G.dt / 2), Y(60), {stroke:DW_INK, lw:0.25, fill:_DW_PO_STEELC}); }
    else _dwPoBox(P, X(-G.plate / 2), Y(-G.plate / 2), X(G.plate / 2), Y(G.plate / 2), thn);
    if(G.sh === "oct"){ P.style({stroke:DW_INK, lw:0.5, fill:_DW_PO_FILL}); P.path([_dwPoPoly(cx, cy, G.db, 8, s)], true); P.style({stroke:DW_INK, lw:0.18}); P.path([_dwPoPoly(cx, cy, G.dt, 8, s)], true); }
    else { _dwPoCircle(P, cx, cy, G.db / 2 * s, {stroke:DW_INK, lw:0.5, fill:_DW_PO_FILL}); if(G.taper) _dwPoCircle(P, cx, cy, G.dt / 2 * s, {stroke:DW_INK, lw:0.18}); }
  }
  M.boxes.forEach(b => {
    const a = b.a * Math.PI / 180, ca = Math.cos(a), sa = Math.sin(a), r0 = _dwPoSurf(G, b.h * 1000) + 60, T = (u, v) => [X(u * ca - v * sa), Y(u * sa + v * ca)];
    P.style({stroke:DW_INK, lw:0.35, fill:"#E9ECEF"}); P.path([[...T(r0, -b.W / 2), ...T(r0 + b.D, -b.W / 2), ...T(r0 + b.D, b.W / 2), ...T(r0, b.W / 2)]], true);
    const t = T(r0 + b.D + 40, 0);
    P.text(b.it ? b.it.tag || "BOX" : "JB", t[0] + (ca >= 0 ? 0.6 : -0.6) * f, t[1] - 0.6 * f, {size:1.7 * f, al:ca >= 0 ? "l" : "r", color:DW_INK});
  });
  M.cams.forEach(c => {
    const a = c.a * Math.PI / 180, ca = Math.cos(a), sa = Math.sin(a), rs = _dwPoSurf(G, c.h * 1000), re = rs + Math.max(40, c.arm * 1000), T = (u, v) => [X(u * ca - v * sa), Y(u * sa + v * ca)];
    P.style({stroke:DW_INK, lw:0.5}); P.path([[...T(rs, 0), ...T(re, 0)]], false);
    let lens = re;
    if(c.kind === "bullet" || c.kind === "anpr"){ P.style({stroke:DW_INK, lw:0.25, fill:"#FFFFFF"}); P.path([[...T(re - 80, -55), ...T(re + c.W.w - 80, -55), ...T(re + c.W.w - 80, 55), ...T(re - 80, 55)]], true); lens = re + c.W.w - 80; }
    else { const t = T(re, 0); _dwPoCircle(P, t[0], t[1], (c.W.w / 2 - 10) * s, {stroke:DW_INK, lw:0.25, fill:"#FFFFFF"}); lens = re + c.W.w / 2 - 10; }
    if(c.fov && c.kind !== "ptz" && c.kind !== "fish"){
      const h2 = Math.min(170, c.fov) / 2 * Math.PI / 180, p0 = T(lens, 0), L = 220;
      P.style({stroke:"#5F6E82", lw:0.1, dash:[0.8, 0.6]});
      P.path([[p0[0], p0[1], X((lens + L * Math.cos(h2)) * ca - L * Math.sin(h2) * sa), Y((lens + L * Math.cos(h2)) * sa + L * Math.sin(h2) * ca)],
        [p0[0], p0[1], X((lens + L * Math.cos(h2)) * ca + L * Math.sin(h2) * sa), Y((lens + L * Math.cos(h2)) * sa - L * Math.sin(h2) * ca)]], false);
    }
    const tp = T(lens + 120, 0), deg = Math.round(((c.a % 360) + 360) % 360);
    P.text(`${c.it.tag || ""} ${deg}°`, tp[0] + (ca >= -0.2 ? 0.3 : -0.3) * f, tp[1] - 0.6 * f, {size:1.6 * f, al:ca >= -0.2 ? "l" : "r", color:DW_INK});
  });
  if(typeof dwNorthArrow === "function") dwNorthArrow(P, x0 + S.w - 3 * f, y0 + S.h - 4.5 * f, 2.6 * f, d && d.north);
  if(label) P.text(dwFitText(label, S.w, 2.2 * f, true), x0 + S.w / 2, y0 + 1.2 * f, {size:2.2 * f, bold:true, al:"c", color:DW_NAVY});
  return S;
}
// C: base plate (or one leg plate) in plan, with the bolt holes
function _dwPoPlateSize(M, s, f){ const G = M.G; return {w:G.plate * s + 18 * f, h:G.plate * s + 17 * f}; }
function _dwPoPaintPlate(P, it, M, x, y, w, h, s, f, label){
  const G = M.G, B = _dwPoBolts(G), S = _dwPoPlateSize(M, s, f), x0 = x + Math.max(0, (w - S.w) / 2), y0 = y + Math.max(0, (h - S.h) / 2);
  const cx = x0 + 9 * f + G.plate / 2 * s, cy = y0 + 11 * f + G.plate / 2 * s, X = v => cx + v * s, Y = v => cy + v * s;
  _dwPoBox(P, X(-G.plate / 2), Y(-G.plate / 2), X(G.plate / 2), Y(G.plate / 2), {stroke:DW_INK, lw:0.5, fill:"#F4F6F8"});
  if(G.lat) _dwPoCircle(P, cx, cy, G.leg / 2 * s, {stroke:DW_INK, lw:0.5, fill:_DW_PO_FILL});
  else {
    if(G.sh === "oct"){ P.style({stroke:DW_INK, lw:0.5, fill:_DW_PO_FILL}); P.path([_dwPoPoly(cx, cy, G.db, 8, s)], true); } else _dwPoCircle(P, cx, cy, G.db / 2 * s, {stroke:DW_INK, lw:0.5, fill:_DW_PO_FILL});
    const hole = Math.round(Math.min(G.db - 2 * G.t - 20, Math.max(60, G.db * 0.55)));
    if(hole > 20){ P.style(_DW_PO_HID); P.circle(cx, cy, hole / 2 * s); }
    if(B.pcd && G.nb !== 4){ P.style({stroke:DW_MUTE, lw:0.1, dash:[2, 0.6, 0.4, 0.6]}); P.circle(cx, cy, B.pcd / 2 * s); }
  }
  B.pts.forEach(q => { _dwPoCircle(P, X(q[0]), Y(q[1]), B.hole / 2 * s, {stroke:DW_INK, lw:0.25, fill:"#FFFFFF"});
    const e = B.hole * 0.9; P.style({stroke:DW_MUTE, lw:0.08}); P.path([[X(q[0] - e), Y(q[1]), X(q[0] + e), Y(q[1])], [X(q[0]), Y(q[1] - e), X(q[0]), Y(q[1] + e)]], false); });
  _dwEnDim(P, X(-G.plate / 2), Y(-G.plate / 2), X(G.plate / 2), Y(-G.plate / 2), -5 * f, String(G.plate), f);
  _dwEnDim(P, X(G.plate / 2), Y(-G.plate / 2), X(G.plate / 2), Y(G.plate / 2), 5 * f, String(G.plate), f);
  if(G.nb === 4 || G.lat){ const xs = B.pts.map(q => q[0]), a = Math.min(...xs), b = Math.max(...xs), yt = Math.max(...B.pts.map(q => q[1]));
    _dwEnDim(P, X(a), Y(yt), X(b), Y(yt), (G.plate / 2 - yt) * s + 3.5 * f, String(Math.round(b - a)), f); }
  const note = `${G.nb} × Ø${B.hole} HOLES FOR ${G.bsz}${B.pcd && G.nb !== 4 ? ", PCD " + Math.round(B.pcd) : ""} · t = ${G.plateT}${G.lat ? " · " + G.lat + " LEGS" : ""}`;
  P.text(dwFitText(note, S.w, 1.7 * f, false), x0 + S.w / 2, y0 + 4.2 * f, {size:1.7 * f, al:"c", color:DW_INK});
  if(label) P.text(dwFitText(label, S.w, 2.2 * f, true), x0 + S.w / 2, y0 + 1.2 * f, {size:2.2 * f, bold:true, al:"c", color:DW_NAVY});
  return S;
}
// D: foundation section (or the base on a slab, or the wall bracket)
function _dwPoFdnExt(M){
  const G = M.G;
  if(G.wall) return {l:G.wgap + 300 + G.dt / 2, r:G.dt / 2 + 160, top:G.dt / 2 + 180, bot:G.dt / 2 + 180};
  const half = G.mount === "fdn" ? G.fw / 2 : (G.lat ? G.wb / 2 : 0) + G.plate / 2 + 250, legs = G.lat ? G.wb / 2 : 0;
  return {l:Math.max(half, legs + G.plate / 2) + 220, r:Math.max(half, legs + G.plate / 2) + (G.earth && G.mount === "fdn" ? 400 : 220),
    top:G.grout + G.plateT + 420, bot:G.mount === "fdn" ? G.fd + 120 : 300};
}
function _dwPoFdnSize(M, s, f){ const E = _dwPoFdnExt(M); return {w:(E.l + E.r) * s + 14 * f, h:(E.top + E.bot) * s + 13 * f}; }
function _dwPoPaintFdn(P, it, M, x, y, w, h, s, f, label){
  const G = M.G, E = _dwPoFdnExt(M), S = _dwPoFdnSize(M, s, f), x0 = x + Math.max(0, (w - S.w) / 2), y0 = y + Math.max(0, (h - S.h) / 2);
  const ox = x0 + 9 * f + E.l * s, oy = y0 + 11 * f + E.bot * s, X = v => ox + v * s, Z = v => oy + v * s, thk = _DW_EN_THK, thn = _DW_EN_THN;
  if(G.wall){
    // plan section through a bracket
    const wx = G.dt / 2 + G.wgap, r = G.dt / 2;
    _dwEnHatch(P, X(-wx - 250), Z(-E.bot + 40), 250 * s, (E.top + E.bot - 80) * s, 1.6 * f); _dwPoBox(P, X(-wx - 250), Z(-E.bot + 40), X(-wx), Z(E.top - 40), thk);
    _dwPoBox(P, X(-wx), Z(-r - 40), X(-wx + 10), Z(r + 40), {stroke:DW_INK, lw:0.35, fill:_DW_PO_STEELC});
    _dwPoBox(P, X(-wx + 10), Z(-30), X(-r), Z(30), {stroke:DW_INK, lw:0.25, fill:_DW_PO_STEELC});
    _dwPoCircle(P, X(0), Z(0), r * s, {stroke:DW_INK, lw:0.5, fill:_DW_PO_FILL}); _dwPoCircle(P, X(0), Z(0), (r - G.t) * s, thn);
    _dwPoCircle(P, X(0), Z(0), (r + 12) * s, thn);      // v342: the U-bolt (its two halves were joined with x and y swapped: a line right across the sheet)
    [-r - 25, r + 25].forEach(v => { P.style(_DW_PO_HID); P.path([[X(-wx - 120), Z(v), X(-wx + 10), Z(v)]], false); });
    _dwEnDim(P, X(-wx), Z(-r - 40), X(-r), Z(-r - 40), -4 * f, String(G.wgap), f);
    _dwEnDim(P, X(-r), Z(r + 12), X(r), Z(r + 12), 3.5 * f, "Ø" + G.dt, f);
    P.text(dwFitText("BRACKET 10 mm PLATE · 4 × M12 ANCHORS × 120 · U-BOLT CLAMP", S.w, 1.7 * f, false), x0 + S.w / 2, y0 + 4.2 * f, {size:1.7 * f, al:"c", color:DW_INK});
    if(label) P.text(dwFitText(label, S.w, 2.2 * f, true), x0 + S.w / 2, y0 + 1.2 * f, {size:2.2 * f, bold:true, al:"c", color:DW_NAVY});
    return S;
  }
  const B = _dwPoBolts(G), zb = G.grout + G.plateT, legs = G.lat ? [-G.wb / 2, G.wb / 2] : [0];
  if(G.mount === "fdn"){
    P.style({stroke:"#8D99A6", lw:0.12}); const seg = [];
    for(let gx = X(-E.l) + 1.2 * f; gx < X(E.r); gx += 1.5 * f) if(gx < X(-G.fw / 2) || gx - 1.1 * f > X(G.fw / 2)) seg.push([gx, oy, gx - 1.1 * f, oy - 1.1 * f]);
    if(seg.length) P.path(seg, false);
    _dwPoBox(P, X(-G.fw / 2 - 50), Z(-G.fd - 50), X(G.fw / 2 + 50), Z(-G.fd), {stroke:DW_INK, lw:0.13, fill:"#EEF0F2"});
    _dwEnHatch(P, X(-G.fw / 2), Z(-G.fd), G.fw * s, G.fd * s, 1.6 * f);
    _dwPoBox(P, X(-G.fw / 2), Z(-G.fd), X(G.fw / 2), Z(0), thk);
    if(G.cond){
      const dz = Math.min(600, G.fd - 150), r1 = Math.max(60, Math.min(250, dz - 100)), c2 = G.condd / 2, Lx = -G.fw / 2 - 200, line = R0 => {
        const o = [X(Lx), Z(-dz + (R0 > r1 ? -c2 : c2)), X(-r1), Z(-dz + (R0 > r1 ? -c2 : c2))];
        for(let i = 1; i <= 8; i++){ const t = -Math.PI / 2 + i * Math.PI / 16; o.push(X(-r1 + R0 * Math.cos(t)), Z(-dz + r1 + R0 * Math.sin(t))); }
        o.push(X(-r1 + R0), Z(0)); return o; };
      P.style({stroke:DW_INK, lw:0.18}); P.path([line(r1 + c2), line(r1 - c2)], false);
    }
    if(G.earth){
      const xr = G.fw / 2 + 300, rl = G.rodl * 1000, ze = Math.max(-E.bot + 60, -300 - rl);
      _dwPoBox(P, X(xr - 150), Z(-300), X(xr + 150), Z(0), thn);
      P.style({stroke:DW_INK, lw:0.18, dash:[1.2, 0.6]}); P.path([[X(legs[legs.length - 1] + G.plate / 2), Z(G.grout + G.plateT / 2), X(G.fw / 2 + 60), Z(-120), X(xr), Z(-280)]], false);
      P.style({stroke:DW_INK, lw:0.4}); P.path([[X(xr), Z(-250), X(xr), Z(ze)]], false);
      if(-300 - rl < ze){ P.style({stroke:DW_INK, lw:0.18}); P.path([[X(xr) - 1.2 * f, Z(ze) - 0.4 * f, X(xr) - 0.3 * f, Z(ze) + 0.4 * f, X(xr) + 0.3 * f, Z(ze) - 0.4 * f, X(xr) + 1.2 * f, Z(ze) + 0.4 * f]], false); }
      P.text(`ROD ${G.rodl} m`, X(xr) + 1 * f, Z(ze) + 1 * f, {size:1.6 * f, color:DW_INK});
    }
    _dwEnDim(P, X(-G.fw / 2), Z(-G.fd), X(-G.fw / 2), Z(0), -5 * f, String(G.fd), f);
    _dwEnDim(P, X(-G.fw / 2), Z(-G.fd - 50), X(G.fw / 2), Z(-G.fd - 50), -4 * f, String(G.fw), f);
  } else {
    _dwEnHatch(P, X(-E.l), Z(-250), (E.l + E.r) * s, 250 * s, 1.6 * f); _dwPoBox(P, X(-E.l), Z(-250), X(E.r), Z(0), thk);
  }
  P.style({stroke:DW_INK, lw:0.35}); P.path([[X(-E.l), oy, X(E.r), oy]], false);
  legs.forEach(cx => {
    _dwPoBox(P, X(cx - G.plate / 2), Z(0), X(cx + G.plate / 2), Z(G.grout), {stroke:DW_INK, lw:0.13, fill:"#E3E7EC"});
    _dwPoBox(P, X(cx - G.plate / 2), Z(G.grout), X(cx + G.plate / 2), Z(zb), {stroke:DW_INK, lw:0.5, fill:_DW_PO_STEELC});
    const r = G.lat ? G.leg / 2 : G.rAt((zb + 200) / 1000), z1 = zb + 380;
    P.style({stroke:DW_INK, lw:0.5, fill:_DW_PO_FILL}); P.path([[X(cx - r), Z(zb), X(cx - r), Z(z1), X(cx - r / 3), Z(z1 + 30), X(cx + r / 3), Z(z1 - 30), X(cx + r), Z(z1), X(cx + r), Z(zb)]], false);
    [...new Set(B.pts.map(q => Math.round(q[0])))].forEach(bx => {
      const xx = cx + bx, out = Math.sign(bx) || 1, zl = G.mount === "fdn" ? zb + G.bd * 1.4 - G.bl : Math.max(-215, zb + G.bd * 1.4 - G.bl);
      _dwPoBox(P, X(xx - G.bd * 0.85), Z(zb), X(xx + G.bd * 0.85), Z(zb + G.bd * 0.9), {stroke:DW_INK, lw:0.13, fill:"#9AA3AD"});
      _dwPoBox(P, X(xx - G.bd * 0.85), Z(G.grout - G.bd * 0.9), X(xx + G.bd * 0.85), Z(G.grout), {stroke:DW_INK, lw:0.13, fill:"#9AA3AD"});
      P.style({stroke:DW_INK, lw:0.35});
      if(G.mount === "fdn") P.path([[X(xx), Z(zb + G.bd * 1.4), X(xx), Z(zl + G.bd), X(xx + out * 3 * G.bd), Z(zl)]], false); else P.path([[X(xx), Z(zb + G.bd * 1.4), X(xx), Z(zl)]], false);
    });
  });
  const note = G.mount === "fdn" ? `${G.conc} · BLINDING 50 · GROUT 30 · ${G.nb * (G.lat || 1)} × ${G.bsz} × ${G.bl} J-BOLTS` : `ON SLAB · GROUT 30 · ${G.nb * (G.lat || 1)} × ${G.bsz} × ${G.bl} CHEMICAL ANCHORS · CHECK THE SLAB`;
  P.text(dwFitText(note, Math.max(S.w, w || 0), 1.7 * f, false), x0 + S.w / 2, y0 + 4.2 * f, {size:1.7 * f, al:"c", color:DW_INK});
  if(label) P.text(dwFitText(label, S.w, 2.2 * f, true), x0 + S.w / 2, y0 + 1.2 * f, {size:2.2 * f, bold:true, al:"c", color:DW_NAVY});
  return S;
}
function _dwPoView(M, k, s, f){ return k === "top" ? _dwPoTopSize(M, s, f) : k === "plate" ? _dwPoPlateSize(M, s, f) : _dwPoFdnSize(M, s, f); }
function _dwPoN(M, k, aw, ah, f){ const n = _dwPoPick(s => _dwPoView(M, k, s, f), aw, ah); return n || 0; }
function _dwPoS(M, k, aw, ah, f, N){ return N ? 1 / N : _dwPoFitS(s => _dwPoView(M, k, s, f), aw, ah); }
const _DW_PO_NOTES = ["Dimensions in mm, levels in m from N.G.L. (ISO 129-1)", "Steel EN 10025-2, hot-dip galvanising ISO 1461", "Poles EN 40-5, towers TIA-222", "Lightning protection and earthing IEC 62305",
  "Loads for information only — pole, base plate, bolts and foundation to be designed by a structural engineer"];

// What dwComposeExtra needs for a pole page: title, scale and a painter.
function dwPoPlan(d, chunk, G){
  const f = G.f, A = G.area, R = {x:A.x + 4, y:A.y + 10 * f, w:A.w - 8, h:A.h - 7 - 19 * f};
  if(chunk.length === 1){
    const it = chunk[0], M = dwPoMounts(it, d), E = _dwPoElevExt(M), T = _dwPoTables(it, d, M);
    const EW = R.w * 0.42, RX = R.x + EW + 4 * f, RW = R.w - EW - 4 * f, tw = (RW - 4 * f) / 2;
    const NE = _dwPoPick(s => _dwPoElevSize(E, s, f), EW, R.h), sE = NE ? 1 / NE : _dwPoFitS(s => _dwPoElevSize(E, s, f), EW, R.h);
    const th = T.map(t => _dwEnTabH(t, tw, f)), a1 = Math.max(th[0], th[1] + th[2] + 4 * f), a2 = Math.max(th[0] + th[1] + 4 * f, th[2]);
    // the loads table goes under the elevation when the elevation leaves room for it
    const lw = EW - 6 * f, lh = _dwEnTabH(T[1], lw, f), left = R.h - _dwPoElevSize(E, sE, f).h - 4 * f >= lh;
    const lay = left ? [[0], [2]] : a1 <= a2 ? [[0], [1, 2]] : [[0, 1], [2]], TH = left ? Math.max(th[0], th[2]) : Math.min(a1, a2), VH = Math.max(30 * f, R.h - TH - 6 * f), vw = RW / 2;
    // v342: a wall mast has no base plate (none in its specification or materials), so none is drawn
    const pl = !M.G.wall, TV = pl ? VH / 2 : VH;
    const NB = _dwPoN(M, "top", vw, TV, f), NC = pl ? _dwPoN(M, "plate", vw, VH / 2, f) : 0, ND = _dwPoN(M, "fdn", vw, VH, f);
    const ns = [NE, NB, NC, ND].filter(Boolean), same = ns.length === (pl ? 4 : 3) && ns.every(n => n === ns[0]);
    return {title:"Pole detail", scaleText:same ? "1 : " + ns[0] : "AS SHOWN", paint:(P) => {
      const sc = n => n ? ` (1 : ${n})` : " (NTS)";
      _dwPoPaintElev(P, it, d, M, R.x, R.y, EW, R.h, sE, f, `A  ELEVATION${sc(NE)}`, true);
      const vy = R.y + TH + 6 * f;
      _dwPoPaintTop(P, it, d, M, RX, vy + VH - TV, vw, TV, _dwPoS(M, "top", vw, TV, f, NB), f, `B  TOP VIEW${sc(NB)}`);
      if(pl) _dwPoPaintPlate(P, it, M, RX, vy, vw, VH / 2, _dwPoS(M, "plate", vw, VH / 2, f, NC), f, `C  ${M.G.lat ? "LEG PLATE" : "BASE PLATE"}${sc(NC)}`);
      _dwPoPaintFdn(P, it, M, RX + vw, vy, vw, VH, _dwPoS(M, "fdn", vw, VH, f, ND), f, `${pl ? "D" : "C"}  ${M.G.wall ? "WALL BRACKET" : M.G.mount === "fdn" ? "FOUNDATION SECTION" : "BASE ON SLAB"}${sc(ND)}`);
      lay.forEach((col, j) => { let yy = R.y + TH; col.forEach(i => { yy -= _dwEnTable(P, RX + j * (tw + 4 * f), yy, tw, T[i].t, T[i].r, f, T[i].cols) + 4 * f; }); });
      if(left) _dwEnTable(P, R.x + 2 * f, R.y + lh, lw, T[1].t, T[1].r, f, T[1].cols);
      P.text(dwFitText(`${it.tag || "Pole"} — ${dwPoTitle(it)}`, R.w * 0.6, 3.2 * f, true), R.x, A.y + A.h - 7 - 5.5 * f, {size:3.2 * f, bold:true, color:DW_INK});
      P.text(dwFitText(_DW_PO_NOTES.join(" · "), A.w - 8, 1.6 * f, false), R.x, A.y + 2.5 * f, {size:1.6 * f, color:DW_MUTE});
      // v347: the warnings have their own lines: they stood after the notes in one line, and the end of it was cut off
      if(M.G.warn.length){ const W = dwWrap(M.G.warn.map(w => "⚠ " + w).join(" · "), A.w - 8, 1.6 * f, false, 3); W.forEach((t, i) => P.text(t, R.x, A.y + (2.5 + 2.2 * (W.length - i)) * f, {size:1.6 * f, color:"#C62828"})); }
    }};
  }
  // two to a page: elevations side by side at one scale, a short spec under each
  const Ms = chunk.map(it => dwPoMounts(it, d)), cw = R.w / chunk.length, infoH = 6 * 3 * f + 4 * f;
  const bot = Math.max(...Ms.map(M => _dwPoElevExt(M).bot));
  const fits = s => Ms.every(M => { const S = _dwPoElevSize({..._dwPoElevExt(M), bot}, s, f); return S.w <= cw - 4 * f && S.h <= R.h - infoH; });
  let N = 0; for(const n of DW_EN_SCALES) if(fits(1 / n)){ N = n; break; }
  const s = N ? 1 / N : (() => { let lo = 1e-5, hi = 1; for(let i = 0; i < 40; i++){ const m = (lo + hi) / 2; if(fits(m)) lo = m; else hi = m; } return lo; })();
  return {title:"Pole details", scaleText:N ? "1 : " + N : "NOT TO SCALE", paint:(P) => {
    chunk.forEach((it, i) => {
      const M = Ms[i], x = R.x + i * cw, G2 = M.G;
      if(i){ P.style({stroke:"#D5DCE4", lw:0.1}); P.path([[x, R.y, x, R.y + R.h]], false); }
      const Ei = _dwPoElevExt(M), yi = R.y + infoH + (bot - Ei.bot) * s;      // one ground line for the poles side by side
      _dwPoPaintElev(P, it, d, M, x + 2 * f, yi, cw - 4 * f, _dwPoElevSize(Ei, s, f).h, s, f, `${String.fromCharCode(65 + i)}  ${it.tag || "POLE"} — ELEVATION${N ? ` (1 : ${N})` : ""}`, true);
      const spec = dwPoSpecRows(it, d, M).filter(r => /^(Type|Height|Shaft|Tower|Mast|Base|Foundation|Earthing)$/.test(r[0])).slice(0, 6);
      spec.forEach((r, j) => P.text(dwFitText(`${r[0]}: ${r[1]}`, cw - 6 * f, 1.8 * f, false), x + 3 * f, R.y + infoH - 4 * f - j * 3 * f, {size:1.8 * f, color:DW_INK}));
      if(G2.warn.length) dwWrap("⚠ " + G2.warn.join("; "), cw - 6 * f, 1.7 * f, false, 3).forEach((t, k) => P.text(t, x + 3 * f, R.y + (1 - 2.2 * k) * f, {size:1.7 * f, color:"#C62828"}));      // v347: all of them
    });
    P.text(dwFitText(_DW_PO_NOTES.join(" · "), A.w - 8, 1.6 * f, false), R.x, A.y + 2.5 * f, {size:1.6 * f, color:DW_MUTE});
  }};
}
// Pages of pole sheets: v310 poles one or two to a page, older square poles three.
function dwPoPages(poles, X){
  const nw = poles.filter(dwPoIs), old = poles.filter(x => !dwPoIs(x)), per = Number(X && X.poPer) === 2 ? 2 : 1, out = [];
  for(let i = 0; i < nw.length; i += per) out.push({k:"pod", c:nw.slice(i, i + per)});
  for(let i = 0; i < old.length; i += 3) out.push({k:"pole", c:old.slice(i, i + 3)});
  return out;
}
// Preview in the app: the elevation.
function dwPoSVG(it, d, opt){
  const P = new DwSvg(), M = dwPoMounts(it, d), E = _dwPoElevExt(M), f = 0.9, W = 150, H = 190;
  const N = _dwPoPick(s => _dwPoElevSize(E, s, f), W - 4, H - 4), s = N ? 1 / N : _dwPoFitS(s2 => _dwPoElevSize(E, s2, f), W - 4, H - 4);
  P.page(W, H);
  _dwPoPaintElev(P, it, d, M, 2, 2, W - 4, H - 4, s, f, N ? `1 : ${N}` : "");
  return P.end({px:(opt && opt.w) || 320, cls:"dw-prev"});
}

// ════════════════════════════════════════════════════════════════════════════
//  EDITOR
// ════════════════════════════════════════════════════════════════════════════
const _DW_PO_OLD = {ph:3.3, sec:100, head:0.2, plate:300, plateT:12, bolts:4, gus:4, mount:"slab", fdn:[600, 600, 800], fin:"White (RAL 9016)"};
const _DW_PO_KEYS = ["sec", "head", "plate", "plateT", "bolts", "gus", "fdn", "mount", "fin", "dt", "db", "t", "wt", "wb", "leg", "ml", "hinge", "fw", "fl", "fd", "bsz", "bl", "door", "steps", "ladder", "climb", "st"];
// The Pole section of the properties panel (replaces the pre-v310 one).
function dwPoSecHTML(it){
  const E = _dwE, d = E.d, p = it.p || {}, typed = dwPoIs(it);
  const cams = d.items.filter(x => x.p && x.p.pole === it.id), boxes = d.items.filter(x => _dwPoBoxOn(x, it.id));
  const typeSel = _dwFld("Type", _dwSel("p.pt", typed ? p.pt : "", [["", "Square steel pole (as before)"]].concat(Object.keys(DW_PO_TYPES).map(k => [k, DW_PO_TYPES[k].lb])), true));
  const list = `<div class="dw-note">${cams.length ? cams.length + " camera" + (cams.length === 1 ? "" : "s") + ": " + cams.map(c => _dwEsc(c.tag)).join(", ") : "No camera on this pole yet — add a camera and drop it on the pole."}${boxes.length ? ` · box${boxes.length === 1 ? "" : "es"}: ${boxes.map(b => _dwEsc(b.tag)).join(", ")}` : ""}</div>`;
  const btn = `<button type="button" class="btn btn-sm btn-secondary" onclick="dwPoleOpen(${jsArg(it.id)})">↕ Pole detail</button>`;
  if(!typed) return `<div class="dw-sec"><div class="dw-sh">Pole</div><div class="dw-grid2">${typeSel}${_dwFld("Height (m)", _dwInp("p.ph", p.ph, "number"))}</div>
    <div class="dw-grid2">${_dwFld("Section (mm, square)", _dwInp("p.sec", p.sec, "number"))}</div>${list}${btn}</div>`;
  const M = dwPoMounts(it, d), G = M.G, T = G.T, L = dwPoLoads(it, d, M), n = (f, v, ph) => _dwEnNum(f, v, ph == null ? "" : String(ph));
  const parts = [`<div class="dw-grid2">${typeSel}${_dwFld("Height (m)", n("p.ph", p.ph, T.def.ph))}</div>`];
  if(G.lat) parts.push(`<div class="dw-grid2">${_dwFld("Top face width (mm)", n("p.wt", p.wt, G.wt))}${_dwFld("Base face width (mm)", n("p.wb", p.wb, G.wb))}</div>
    <div class="dw-grid2">${_dwFld("Leg Ø (mm)", n("p.leg", p.leg, G.leg))}${_dwFld("Steel", _dwSel("p.st", G.st, DW_PO_STEEL.map(v => [v, v])))}</div>`);
  else parts.push(`<div class="dw-grid2">${_dwFld("Top Ø (mm)", n("p.dt", p.dt, G.dt))}${G.taper ? _dwFld("Base Ø (mm)", n("p.db", p.db, G.db)) : _dwFld("Wall thickness (mm)", n("p.t", p.t, G.t))}</div>
    <div class="dw-grid2">${G.taper ? _dwFld("Wall thickness (mm)", n("p.t", p.t, G.t)) : G.wall ? _dwFld("Mast length (m)", n("p.ml", p.ml, G.ml)) : ""}${_dwFld("Steel", _dwSel("p.st", G.st, DW_PO_STEEL.map(v => [v, v])))}</div>
    ${G.tilt ? `<div class="dw-grid2">${_dwFld("Hinge height (m)", n("p.hinge", p.hinge, G.hinge))}</div>` : ""}`);
  parts.push(`<div class="dw-grid2">${_dwFld("Air terminal (m)", n("p.lr", p.lr, "0.5"))}${_dwFld("Finish", _dwInp("p.fin", p.fin, "text", `placeholder="Galvanised, or a RAL colour"`))}</div>`);
  parts.push(`<div class="dw-tgs">${G.lat ? _dwChkF("p.climb", G.climb, "Climbing ladder") + _dwChkF("p.ladder", G.ladder, "Cable ladder") : G.wall ? "" : _dwChkF("p.door", G.door, "Service door") + _dwChkF("p.steps", G.steps, "Climbing steps")}
    ${_dwChkF("p.jb", !!p.jb, "Junction box")}${_dwChkF("p.earth", G.earth, "Earthing")}</div>`);
  if(p.jb && !boxes.length) parts.push(`<div class="dw-grid2">${_dwFld("Box W × H × D (mm)", `<div class="dw-3">${n("p.jbw", p.jbw, 300)}${n("p.jbhh", p.jbhh, 400)}${n("p.jbd", p.jbd, 200)}</div>`)}
    ${_dwFld("Box centre (m)", n("p.jbh", p.jbh, 1.2))}</div><div class="dw-grid2">${_dwFld("Box protection", _dwSel("p.jbip", p.jbip || "IP66", ["IP55", "IP65", "IP66", "IP67"].map(v => [v, v])))}</div>`);
  if(!G.wall){
    parts.push(`<div class="dw-sh">Base and foundation</div>
    <div class="dw-grid2">${_dwFld("Fixing", _dwSel("p.mount", G.mount, Object.keys(DW_PO_MOUNT).map(k => [k, DW_PO_MOUNT[k]]), true))}${_dwFld(G.lat ? "Leg plate (mm)" : "Base plate (mm)", n("p.plate", p.plate, G.plate))}</div>
    <div class="dw-grid2">${_dwFld("Plate thickness (mm)", n("p.plateT", p.plateT, G.plateT))}${_dwFld(G.lat ? "Bolts per leg" : "Anchor bolts", _dwSel("p.bolts", G.nb, [[4, "4"], [6, "6"], [8, "8"]]))}</div>
    <div class="dw-grid2">${_dwFld("Bolt size", _dwSel("p.bsz", G.bsz, Object.keys(DW_PO_BOLT).map(k => [k, k])))}${_dwFld("Bolt length (mm)", n("p.bl", p.bl, G.bl))}</div>`);
    if(G.mount === "fdn") parts.push(`<div class="dw-grid2">${_dwFld("Foundation W × L (mm)", `<div class="dw-2">${n("p.fw", p.fw, G.fw)}${n("p.fl", p.fl, G.fl)}</div>`)}${_dwFld("Foundation depth (mm)", n("p.fd", p.fd, G.fd))}</div>
    <div class="dw-grid2">${_dwFld("Concrete", _dwInp("p.conc", p.conc, "text", `placeholder="C30/37"`))}${_dwFld("Conduits × Ø (mm)", `<div class="dw-2">${n("p.cond", p.cond, 2)}${n("p.condd", p.condd, 50)}</div>`)}</div>`);
  }
  if(G.earth) parts.push(`<div class="dw-grid2">${_dwFld("Earth rods × length (m)", `<div class="dw-2">${n("p.rods", p.rods, G.bar ? 0 : 1)}${n("p.rodl", p.rodl, 2.4)}</div>`)}${_dwFld("Earth resistance ≤ (Ω)", n("p.ohm", p.ohm, 4))}</div>`);
  parts.push(`<div class="dw-sh">Loads — information only</div><div class="dw-grid2">${_dwFld("Basic wind speed (m/s)", n("p.wind", p.wind, 33))}${_dwFld("Weight from the maker (kg)", n("p.kg", p.kg, L.steel != null ? Math.round(L.steel) : ""))}</div>
    <div class="dw-note">${L.wall ? "Wind force" : "Base shear"} about ${(Math.round(L.V * 100) / 100).toFixed(2)} kN, moment ${L.wall ? "at the upper bracket " : ""}about ${_dwPoKnm(L.M)} kN·m. Not a structural design: the pole, plate, bolts and foundation are for a structural engineer to confirm.</div>
    <div class="dw-grid2">${_dwFld("Model / part no.", _dwInp("p.model", p.model, "text"))}</div>`);
  const warn = G.warn.length ? `<div class="dw-note" style="color:var(--danger)">⚠ ${_dwEsc(G.warn.join("; "))}</div>` : "";
  return `<div class="dw-sec"><div class="dw-sh">${G.lat ? "Tower" : "Pole"}</div>${parts.join("")}${list}${warn}${btn}</div>`;
}
// Called by dwSetP after a field changes.
function dwPoOnSet(f, obj, val){
  const p = obj && obj.p, K = obj && dwKind(obj.k); if(!p || !K) return;
  const E = _dwE, d = E && E.d, items = (d && d.items) || [];
  if(K.pole){
    if(f === "p.pt"){
      _DW_PO_KEYS.forEach(k => delete p[k]);
      const T = DW_PO_TYPES[val];
      if(!T){ delete p.pt; ["lr", "jb", "earth", "rods", "rodl", "ohm", "cond", "condd", "conc", "wind", "kg", "jbw", "jbhh", "jbd", "jbh", "jbip"].forEach(k => delete p[k]);
        Object.keys(_DW_PO_OLD).forEach(k => { const v = _DW_PO_OLD[k]; p[k] = Array.isArray(v) ? v.slice() : v; });
        items.forEach(x => { if(x.p && x.p.pole === obj.id) x.p.h = p.ph; }); return; }
      p.ph = T.def.ph; if(p.lr == null) p.lr = 0.5;
      if(!T.lat && !T.wall && p.jb == null) p.jb = true;
      items.forEach(x => { if(x.p && x.p.pole === obj.id) x.p.h = p.ph; });
      _dwPoBoxSync(obj, items);      // v342
      if(typeof toast === "function") toast("Sizes set to the usual ones for this height — change any of them below");
      return;
    }
    // v370: the cameras of a square pole are on its head: a height typed here left them at the old one, over the
    // top of a lower pole and halfway up a higher one, while the pole's detail sheet (28) took them along
    if(!dwPoIs(obj)){ if(f === "p.ph" && Number(p.ph) > 0) items.forEach(x => { if(x.p && x.p.pole === obj.id) x.p.h = Number(p.ph); }); return; }
    const rng = (k, a, b, msg) => { if(f !== "p." + k || p[k] == null) return; const v = Number(p[k]); if(!(v >= a && v <= b)){ delete p[k]; if(typeof toast === "function") toast(msg || `Enter a value between ${a} and ${b}`); } };
    rng("ph", 1, 60, "Enter a height between 1 and 60 m");
    ["dt", "db", "wt", "wb", "leg", "plate", "fw", "fl", "fd", "bl", "condd", "jbw", "jbhh", "jbd"].forEach(k => rng(k, 20, 20000, "Enter a size between 20 and 20000 mm"));
    rng("t", 1, 40); rng("plateT", 4, 80); rng("lr", 0, 3); rng("ml", 0.5, 20); rng("hinge", 0.3, 10); rng("wind", 10, 80); rng("rods", 1, 6); rng("rodl", 0.5, 12); rng("ohm", 0.5, 100); rng("cond", 0, 8); rng("jbh", 0.3, 20); rng("kg", 1, 100000);
    if(f === "p.ph"){ const top = dwPoGeo(obj).ph; items.forEach(x => { if(x.p && x.p.pole === obj.id && !(Number(x.p.h) <= top)) x.p.h = top; }); }
    _dwPoBoxSync(obj, items);      // v342: the clamps of a box follow a change of the pole's size
  }
  if(K.rack){
    if(f === "p.onpole"){
      const P = items.find(x => x.id === val && dwKind(x.k) && dwKind(x.k).pole);
      if(P){ p.mount = "pole"; if(p.bh == null) p.bh = 1.2; const u = dwUpm(d) || 1; obj.x = Number(P.x) + 0.8 * u; obj.y = Number(P.y); if(dwPoIs(P)) p.pole = _dwPoBoxD(P, p.bh); }
      else delete p.onpole;
    }
    if(f === "p.bh" && p.onpole){ const P = items.find(x => x.id === p.onpole); if(p.bh != null && !(Number(p.bh) >= 0.2 && Number(p.bh) <= 60)) delete p.bh; if(P && dwPoIs(P)) p.pole = _dwPoBoxD(P, p.bh); }
    if(f === "p.rt" && p.onpole){ const P = items.find(x => x.id === p.onpole); if(P && dwPoIs(P)) p.pole = _dwPoBoxD(P, p.bh); }      // v342
  }
}
// v342: what is on a pole moves with it. An outdoor box on the pole, with its
// cables, stayed behind, so their lengths in the bill of quantities were wrong.
// The pole's cameras and their cables are moved in _dwDragTo itself (28).
if(typeof _dwDragTo === "function"){
  const _dwPoDrag = _dwDragTo;
  _dwDragTo = function(g, w){
    const d = _dwE && _dwE.d, it = d && g && g.hit && g.hit.t === "item" ? d.items.find(x => x.id === g.hit.id) : null;
    if(!it || !(dwKind(it.k) || {}).pole) return _dwPoDrag(g, w);
    const x0 = Number(it.x) || 0, y0 = Number(it.y) || 0;
    _dwPoDrag(g, w);
    const dx = it.x - x0, dy = it.y - y0;
    if(!dx && !dy) return;
    const mv = d.items.filter(x => x !== it && !(x.p && x.p.pole === it.id) && _dwPoBoxOn(x, it.id));
    if(!mv.length) return;
    mv.forEach(x => {
      x.x = dwRound((Number(x.x) || 0) + dx, 4); x.y = dwRound((Number(x.y) || 0) + dy, 4);
      (d.cables || []).forEach(c => {
        const p = c.pts; if(!p || p.length < 4) return;
        const n = p.length;
        if(c.from === x.id){ p[0] = dwRound(p[0] + dx, 4); p[1] = dwRound(p[1] + dy, 4); }
        if(c.to === x.id){ p[n - 2] = dwRound(p[n - 2] + dx, 4); p[n - 1] = dwRound(p[n - 1] + dy, 4); }
      });
    });
    dwEdRenderContent();
  };
}
// Camera on a v310 pole: arm length and sensor (added to the Camera section).
function dwPoCamFld(it){
  const E = _dwE, p = it.p || {}, P = p.pole && E.d.items.find(x => x.id === p.pole);
  if(!dwPoIs(P)) return "";
  return _dwFld("Arm length (m)", _dwEnNum("p.arm", p.arm, String(DW_PO_CAM[_dwPoCamKind(it)].arm))) + _dwFld("Sensor", _dwSel("p.thermal", p.thermal || "", Object.keys(DW_PO_SENSOR).map(k => [k, DW_PO_SENSOR[k]])));
}
// Outdoor box mounted on a pole: which drawn pole, at what height.
function dwPoBoxFld(it){
  const E = _dwE, p = it.p || {}, poles = E.d.items.filter(x => dwKind(x.k) && dwKind(x.k).pole);
  if(!poles.length) return "";
  return `<div class="dw-grid2">${_dwFld("On pole", _dwSel("p.onpole", p.onpole || "", [["", "— not on a drawn pole"]].concat(poles.map(x => [x.id, x.tag])), true))}
    ${p.onpole ? _dwFld("Centre height (m)", _dwEnNum("p.bh", p.bh, "1.2")) : ""}</div>`;
}
// Pole detail sheet: the elevation and what is mounted on the pole.
window.dwPoOpen = function(id){
  const E = _dwE, it = E && E.d.items.find(x => x.id === id); if(!it) return;
  E.poleId = id;
  const d = E.d, poles = d.items.filter(x => dwKind(x.k) && dwKind(x.k).pole);
  dwSheet(`${dwSheetHead("Pole detail", `${it.tag || "Pole"} · ${dwPoTitle(it)}`)}
  <div class="dw-body dw-rack">
    ${poles.length > 1 ? `<select onchange="dwPoleOpen(this.value)">${poles.map(r => `<option value="${_dwEsc(r.id)}" ${r.id === id ? "selected" : ""}>${_dwEsc(r.tag)}</option>`).join("")}</select>` : ""}
    <div class="dw-rack-w"><div class="dw-rack-v" id="dwPoleV"></div>
    <div class="dw-rack-l"><div id="dwPoSum" class="dw-note"></div><div id="dwPoRows"></div>
      <div class="dw-note">Heights in m from the ground, bearings in degrees as on the plan. Sizes of the pole itself are in its panel. Drop a camera on the pole to add it; set an outdoor box's mounting to Pole and pick this pole.</div></div></div>
  </div>`, {wide:true});
  dwPoPaint();
};
function dwPoPaint(){
  const E = _dwE, it = E && E.d.items.find(x => x.id === E.poleId); if(!it) return;
  const d = E.d, M = dwPoMounts(it, d), L = dwPoLoads(it, d, M), ed = E.canEdit;
  const v = document.getElementById("dwPoleV"); if(v) v.innerHTML = dwPoSVG(it, d, {w:300});
  const sum = document.getElementById("dwPoSum");
  if(sum) sum.innerHTML = `${_dwEsc(dwPoTitle(it))} · ${L.wall ? "wind force" : "base shear"} about ${(Math.round(L.V * 100) / 100).toFixed(2)} kN, moment ${L.wall ? "at the upper bracket " : ""}about ${_dwPoKnm(L.M)} kN·m (information only)`
    + (M.G.warn.length ? `<br><b style="color:var(--danger)">⚠ ${_dwEsc(M.G.warn.join("; "))}</b>` : "");
  const inp = (x, k, val, lb, ph) => `<label>${lb}<input type="number" step="any" value="${_dwEsc(val == null ? "" : val)}"${ph != null ? ` placeholder="${_dwEsc(ph)}"` : ""} ${ed ? `onchange="dwPoMSet(${jsArg(x.id)},${jsArg(k)},this.value)"` : "disabled"}></label>`;
  const rows = document.getElementById("dwPoRows");
  if(rows) rows.innerHTML = M.cams.map(c => `<div class="dw-eq"><div class="dw-eq-a">${inp(c.it, "h", c.it.p.h, "Height m")}${inp(c.it, "arm", c.it.p.arm, "Arm m", c.W.arm)}${inp(c.it, "a", Number(c.it.a) || 0, "Bearing °")}</div>
    <div class="dw-eq-b"><b>${_dwEsc(c.it.tag || "")}</b> ${_dwEsc((c.sensor ? DW_PO_SENSOR[c.sensor] + " " : "") + _dwPoLc(c.W.lb))}</div></div>`).join("")
    + M.boxes.filter(b => b.it).map(b => `<div class="dw-eq"><div class="dw-eq-a">${inp(b.it, "bh", b.it.p.bh, "Centre m", 1.2)}</div><div class="dw-eq-b"><b>${_dwEsc(b.it.tag || "")}</b> box ${b.W} × ${b.H} × ${b.D} mm</div></div>`).join("")
    || `<div class="dw-note">Nothing mounted yet.</div>`;
}
window.dwPoMSet = function(id, k, v){
  const E = _dwE, x = E && E.d.items.find(q => q.id === id); if(!x || !E.canEdit) return;
  dwEdBegin();
  const s = String(v == null ? "" : v).trim(), n = parseFloat(s.replace(",", "."));
  x.p = x.p || {};
  if(k === "a"){ if(isFinite(n)) x.a = Math.round((((n % 360) + 360) % 360) * 10) / 10; }
  else if(s === "") delete x.p[k];
  else if(isFinite(n) && n >= 0) x.p[k] = Math.round(n * 1000) / 1000;
  if(k === "bh" && x.p.onpole){ const P = E.d.items.find(q => q.id === x.p.onpole); if(dwPoIs(P)) x.p.pole = _dwPoBoxD(P, x.p.bh); }
  dwEdChanged(); dwPoPaint();
};

// ════════════════════════════════════════════════════════════════════════════
//  3D — a tapered shaft or a lattice tower, arms, air terminal, junction box
// ════════════════════════════════════════════════════════════════════════════
function dw3PoMesh(it, d, mat){
  if(typeof THREE === "undefined" || typeof _dw3MdKit !== "function") return null;
  const K = _dw3MdKit(mat), T = THREE, g = new T.Group(), M = dwPoMounts(it, d), G = M.G;
  // v370: a square pole with no type chosen is drawn here too (32), but it has no door and no air terminal, and its cameras
  // sit on short round mounts: an arm of 0.6 m stuck out past each of them
  const o0 = d && (d.items || []).find(x => x.id === it.id), sq = !!(o0 && !dwPoIs(o0)); if(sq){ G.door = false; G.lr = 0; }
  const col = G.fin && /white|9016|9010/i.test(G.fin) ? "#F2F2F0" : "#B9C0C7", zb = (G.grout + G.plateT) / 1000, pl = G.plate / 1000;
  const rodTo = (a, b, r, c) => { const v = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(v[0], v[1], v[2]); if(L > 0.001) K.rod(g, a, v.map(q => q / L), L, r, c); };
  if(G.lat){
    const L = _dwPoLegs(G).map(q => [q[0] / 1000, q[1] / 1000]), k = G.wt / G.wb, n = Math.max(3, Math.round(G.ph / 1.5));
    const at = (q, z) => { const t = (z - zb) / Math.max(0.01, G.ph - zb), s = 1 - (1 - k) * t; return [q[0] * s, q[1] * s, z]; };
    L.forEach(q => { K.box(g, q[0], q[1], 0, pl, pl, zb, "#9AA3AD"); rodTo(at(q, zb), at(q, G.ph), Math.max(0.02, G.leg / 2000), col); });
    for(let i = 0; i <= n; i++){
      const za = zb + (G.ph - zb) * i / n, zc = zb + (G.ph - zb) * (i + 1) / n;
      L.forEach((q, j) => { const q2 = L[(j + 1) % L.length]; rodTo(at(q, za), at(q2, za), 0.012, col); if(i < n){ rodTo(at(q, za), at(q2, zc), 0.01, col); rodTo(at(q2, za), at(q, zc), 0.01, col); } });
    }
  } else {
    const Lh = G.ph - G.z0, m = new T.Mesh(new T.CylinderGeometry(G.dt / 2000, G.db / 2000, Lh, G.sh === "oct" ? 8 : 24), K.M(col));
    m.rotation.x = Math.PI / 2; m.position.set(0, 0, G.z0 + Lh / 2); m.castShadow = true; m.receiveShadow = true; g.add(m);
    if(G.wall){ const wx = G.dt / 2000 + G.wgap / 1000; [G.z0 + 0.15, G.z0 + G.ml * 0.55].forEach(z => K.box(g, -wx / 2 - G.dt / 4000, 0, z - 0.03, wx, 0.06, 0.06, "#9AA3AD")); }
    else K.box(g, 0, 0, 0, pl, pl, zb, "#9AA3AD");
    if(G.door) K.box(g, G.rAt(0.7) / 1000 + 0.002, 0, 0.5, 0.006, 0.1, 0.4, "#9AA3AD");
  }
  if(G.lr) K.cyl(g, 0, 0, G.ph, 0.008, G.lr, "#8A9097", "z");
  M.cams.forEach(c => { const a = c.a * Math.PI / 180, v = [Math.cos(a), Math.sin(a), 0], rs = G.rAt(c.h) / 1000; K.rod(g, [v[0] * rs, v[1] * rs, c.h], v, sq ? Math.max(0.04, 0.12 - rs) : Math.max(0.04, c.arm), 0.025, col); });
  M.boxes.filter(b => !b.it).forEach(b => { const rs = G.rAt(b.h) / 1000 + 0.06; K.box(g, rs + b.D / 2000, 0, b.h - b.H / 2000, b.D / 1000, b.W / 1000, b.H / 1000, "#C9CED4"); });
  return g;
}
// v370: where a box on a drawn pole hangs (drawing units): against the shaft, on the side it faces, as in the top
// view of the pole's sheet. In 3D it stood where its symbol is on the plan, half a metre from the pole, in the air.
function dwPoBoxAt(it, d){
  const p = (it && it.p) || {}, P = p.onpole && d && (d.items || []).find(x => x.id === p.onpole);
  if(!P || !_dwPoBoxOn(it, P.id)) return null;
  const G = dwPoIs(P) ? dwPoGeo(P) : null, r = G ? G.rAt(_dwEnN(p.bh, 1.2)) : _dwEnN((P.p || {}).sec, 114) / 2, a = (Number(it.a) || 0) * Math.PI / 180;
  const off = (r + 60 + dwEnGeo(it).D / 2) / 1000 * (dwUpm(d) || 1);
  return [(Number(P.x) || 0) + Math.cos(a) * off, (Number(P.y) || 0) + Math.sin(a) * off];
}
if(typeof dw3MdItem === "function"){
  const _dwPoMdItem = dw3MdItem;
  dw3MdItem = function(root, it, X, Y, mat){
    const n0 = root.children.length, r = _dwPoMdItem(root, it, X, Y, mat), q = r && it && it.p && it.p.onpole && typeof _dw3 !== "undefined" && _dw3 ? dwPoBoxAt(it, _dw3.d) : null;
    if(q && root.children.length > n0){ const g = root.children[root.children.length - 1]; g.position.x = X(q[0]); g.position.y = Y(q[1]); }
    return r;
  };
}
// How far a camera on a v310 pole sits from the pole's axis (m), for 3D.
function dwPoCamOff(cam, d){
  const p = (cam && cam.p) || {}, P = p.pole && d && (d.items || []).find(x => x.id === p.pole);
  if(!dwPoIs(P)) return 0.12;
  const G = dwPoGeo(P), h = Number(p.h) > 0 ? Number(p.h) : G.ph, arm = _dwPoNum(p.arm) == null ? DW_PO_CAM[_dwPoCamKind(cam)].arm : Number(p.arm);
  return G.rAt(h) / 1000 + Math.max(0.04, arm) + 0.06;
}
Object.assign(window, {dwPoOpen:window.dwPoOpen, dwPoMSet:window.dwPoMSet});
