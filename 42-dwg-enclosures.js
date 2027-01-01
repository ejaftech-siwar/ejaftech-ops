// ════════════════════════════════════════════════════════════════════════════
//  42 · RACKS AND ENCLOSURES (v309)
//  Rack types at any size in mm, outdoor specs (IEC 60529 IP, IEC 62262 IK),
//  a detail sheet per rack or box drawn to a real scale (ISO 5455) with
//  dimensions (ISO 129-1), box mounting plates with DIN rails, a heat check
//  (DIN VDE 0660-500 / IEC TR 60890 effective surface) and a bill of materials.
//  Every field here is optional: a rack saved before v309 has no p.rt and is
//  read as the floor-standing 19" cabinet it always was.
// ════════════════════════════════════════════════════════════════════════════
const DW_EN_TYPES = {
  floor:{lb:"Floor-standing cabinet (19\")", u19:1, out:0, def:{u:42, w:600, d:1000}},
  wall:{lb:"Wall-mount cabinet (19\")", u19:1, out:0, def:{u:12, w:600, d:450}},
  open2:{lb:"Open frame, 2-post (19\")", u19:1, out:0, def:{u:42, w:520, d:400}},
  open4:{lb:"Open frame, 4-post (19\")", u19:1, out:0, def:{u:42, w:600, d:1000}},
  out19:{lb:"Outdoor cabinet (19\")", u19:1, out:1, def:{u:24, w:800, d:800}},
  box:{lb:"Outdoor box (mounting plate)", u19:0, out:1, def:{w:400, hmm:500, d:300}}
};
// usual sizes per type (W × D for 19" types, W × H × D for boxes)
const DW_EN_SIZES = {
  floor:[[600,600],[600,800],[600,1000],[600,1200],[800,800],[800,1000],[800,1200]],
  wall:[[600,350],[600,450],[600,500],[600,600]],
  open2:[[520,400],[600,400]],
  open4:[[600,600],[600,800],[600,1000],[600,1200]],
  out19:[[650,650],[800,800],[800,1000]],
  box:[[300,400,200],[400,500,300],[400,600,250],[500,700,300],[600,800,300],[800,1000,300]]
};
// extra height above the 19" space (plinth, roof, frame), mm
const DW_EN_HADD = {floor:190, wall:100, open2:90, open4:90, out19:260};
const DW_EN_MAT = {galv:["Galvanized steel", 5.5], steel:["Powder-coated steel", 5.5], ss304:["Stainless steel 304", 4.5], ss316:["Stainless steel 316", 4.5],
  alu:["Aluminium", 12], grp:["GRP / polycarbonate", 3.5]};
const DW_EN_MOUNT = {floor:"Floor", wall:"Wall", pole:"Pole", fence:"Fence / T-wall", ground:"Ground plinth"};
const DW_EN_LOCK = {cam:"Cam lock with wing knob", key:"Key lock", "3pt":"3-point swing handle", pad:"Padlock hasp"};
const DW_EN_IP = ["IP20", "IP31", "IP54", "IP55", "IP65", "IP66", "IP67"];
const DW_EN_IK = ["IK07", "IK08", "IK09", "IK10"];
// cable glands: hole Ø (mm) and the cable range they seal
const DW_EN_GL = {PG7:[12.5, "3–6.5"], PG9:[15.2, "4–8"], PG11:[18.6, "5–10"], PG13:[20.4, "6–12"], PG16:[22.5, "10–14"], PG21:[28.3, "13–18"],
  M16:[16, "4–8"], M20:[20, "6–12"], M25:[25, "13–18"], M32:[32, "18–25"], M40:[40, "22–32"]};
// devices on a box's mounting plate: width × height (mm), heat (W)
const DW_EN_PL = {
  psu:{lb:"DIN power supply 24 V DC", s:"PSU", w:53, h:90, W:8, c:"#E65100"},
  sw:{lb:"Industrial PoE switch (DIN)", s:"SW", w:65, h:135, W:15, c:"#1565C0"},
  mc:{lb:"Fibre media converter", s:"MC", w:35, h:110, W:4, c:"#00838F"},
  odf:{lb:"Fibre splice box / ODF", s:"ODF", w:120, h:140, W:0, c:"#6A1B9A"},
  mcb:{lb:"MCB breaker", s:"MCB", w:18, h:85, W:1, c:"#455A64"},
  rcbo:{lb:"RCBO", s:"RCBO", w:36, h:85, W:1, c:"#455A64"},
  spd:{lb:"Surge protector (SPD)", s:"SPD", w:36, h:90, W:0, c:"#C62828"},
  term:{lb:"Terminal blocks", s:"X", w:60, h:48, W:0, c:"#2E7D32"},
  sock:{lb:"DIN socket outlet", s:"SKT", w:45, h:85, W:0, c:"#5D4037"},
  poe:{lb:"PoE injector", s:"PoE", w:60, h:100, W:6, c:"#1565C0"},
  ups:{lb:"DIN UPS / battery module", s:"UPS", w:110, h:120, W:12, c:"#F9A825"},
  rtr:{lb:"Router / 4G modem", s:"RTR", w:70, h:120, W:8, c:"#283593"},
  other:{lb:"Other", s:"DEV", w:50, h:90, W:0, c:"#78909C"}
};
const DW_EN_SCALES = [1, 2, 5, 10, 20, 50, 100, 200];
const DW_EN_OUTDEF = {
  out19:{ipr:"IP55", ik:"IK10", mat:"galv", th:1.5, roof:true, mount:"ground", fans:2, fanm3:160, thermo:true, filter:true, gl:"M25", gls:6, lock:"3pt", tamb:50, tmax:45, sun:true},
  box:{ipr:"IP55", ik:"IK10", mat:"galv", th:1.2, roof:true, mount:"pole", pole:114, fans:2, fanm3:50, thermo:true, filter:true, gl:"PG16", gls:4, lock:"cam", tamb:50, tmax:60, sun:true}
};
function _dwEnN(v, def){ const n = Number(v); return isFinite(n) && n > 0 ? n : def; }
function dwEnType(it){ const t = ((it && it.p) || {}).rt; return DW_EN_TYPES[t] ? t : "floor"; }
function dwEnIsBox(it){ return dwEnType(it) === "box"; }
// Real geometry of a rack or box, all in mm.
function dwEnGeo(it){
  const p = (it && it.p) || {}, rt = dwEnType(it), T = DW_EN_TYPES[rt];
  const W = _dwEnN(p.w, T.def.w), D = _dwEnN(p.d, T.def.d);
  const U = T.u19 ? Math.max(1, Math.min(60, Math.round(_dwEnN(p.u, T.def.u)))) : 0;
  const H = _dwEnN(p.hmm, T.u19 ? Math.round(U * 44.45 + DW_EN_HADD[rt]) : T.def.hmm);
  const out = !!T.out, roof = out && !!p.roof, mount = DW_EN_MOUNT[p.mount] ? p.mount : (rt === "wall" ? "wall" : rt === "box" ? "pole" : rt === "out19" ? "ground" : "floor");
  const base = rt === "floor" || (rt === "out19" && mount === "ground") ? 100 : 0;
  const uSpace = U * 44.45, warn = [];
  if(T.u19 && uSpace > H - base - 20) warn.push(`${U} U (${Math.round(uSpace)} mm) does not fit inside ${Math.round(H)} mm`);
  if(T.u19 && W < 500) warn.push(`${W} mm is narrower than a 19" panel (483 mm) and its frame`);
  const uBot = base + Math.max(0, H - base - uSpace) / 2;
  return {rt, T, W, H, D, U, uBot, uSpace, out, roof, roofH:roof ? 50 : 0, roofO:roof ? 20 : 0, base, mount, poleD:_dwEnN(p.pole, mount === "fence" ? 60 : 114), warn};
}
function dwEnSizeText(it){
  const G = dwEnGeo(it);
  return G.T.u19 ? `${G.U} U · ${G.W} × ${Math.round(G.H)} × ${G.D} mm` : `${G.W} × ${Math.round(G.H)} × ${G.D} mm`;
}
// ── v384: the doors of a cabinet ────────────────────────────────────────────
//  p.drf, p.drr   the front and the rear door: mesh, glass, solid, none; at
//                 the rear also cool, a door with a water coil in it
//  p.drfs, p.drrs 1: that door is divided in two leaves
//  p.drd, p.drk   a cooling door: its depth in mm and what it takes off in kW
//  Nothing chosen (every drawing made before v384): the cabinet is shown with
//  the doors usual for its type, and nothing is said of them on the sheets.
const RKD_K = {
  mesh:{lb:"Mesh", say:"mesh, perforated sheet steel"}, glass:{lb:"Glass", say:"glass in a metal frame"},
  solid:{lb:"Solid sheet", say:"solid sheet steel"}, none:{lb:"No door", say:"no door"},
  cool:{lb:"Cooling door", say:"cooling door with a water coil"}
};
const RKD_T = {
  floor:{f:["mesh", "glass", "solid", "none"], r:["mesh", "glass", "solid", "cool", "none"], u:{f:"mesh", r:"mesh"}, two:1},
  wall:{f:["glass", "mesh", "solid", "none"], r:null, u:{f:"glass"}},
  out19:{f:["solid", "glass"], r:["solid", "glass"], u:{f:"solid", r:"solid"}, two:1}
};
const RKD_COOL_D = 143;      // mm: the depth of IBM's rear door heat exchanger (142.6), where no other is typed
const RKD_SIDE = {f:["drf", "drfs", "Front door"], r:["drr", "drrs", "Rear door"]};
// The doors of an item: {f:{k, two, set}, r:… or null, set} — null for an open frame and a box
function rkdOf(it){
  const p = (it && it.p) || {}, T = RKD_T[dwEnType(it)]; if(!T) return null;
  const one = s => { if(!T[s]) return null; const [a, b] = RKD_SIDE[s], set = T[s].includes(p[a]), k = set ? p[a] : T.u[s], o = {k, two:!!(set && T.two && p[b] && k !== "none" && k !== "cool"), set}; if(k === "cool"){ o.d = _dwEnN(p.drd, RKD_COOL_D); o.kw = _dwEnN(p.drk, 0); } return o; };
  const f = one("f"), r = one("r"); return {f, r, set:!!(f && f.set || r && r.set)};
}
function rkdWord(q, short){ return q.k === "none" ? "no door" : short ? RKD_K[q.k].lb.toLowerCase() + (q.two ? " in two leaves" : "") : RKD_K[q.k].say + (q.two ? ", in two leaves" : "") + (q.k === "cool" ? `, ${Math.round(q.d)} mm deep${q.kw ? `, up to ${q.kw} kW` : ""}` : ""); }
// In one line: "front mesh, rear mesh in two leaves"
function rkdSay(it){ const D = rkdOf(it); return !D ? "" : D.r ? `front ${rkdWord(D.f, 1)}, rear ${rkdWord(D.r, 1)}` : rkdWord(D.f, 1) + (D.f.k === "none" ? "" : " door"); }
// Chosen doors that let the air of the room through, in at the front and out at the back
function rkdThru(it){ const D = rkdOf(it); return !!(D && D.set && D.r && /^(mesh|none)$/.test(D.f.k) && /^(mesh|none|cool)$/.test(D.r.k)); }
// What a cooling door takes of the heat of this rack, in kW (0 where its capacity is not typed)
function rkdKw(it, kw){ const D = rkdOf(it); return D && D.r && D.r.k === "cool" && D.r.kw ? Math.min(D.r.kw, Math.max(0, kw)) : 0; }
// Keeps the fields in order after one was changed: one door chosen, the other is said too, as it is shown
function rkdTidy(p, f){
  const it = {p}, T = RKD_T[dwEnType(it)], F = ["drf", "drr", "drfs", "drrs", "drd", "drk"]; if(!T){ F.forEach(k => delete p[k]); return p; }
  ["f", "r"].forEach(s => { const [a, b] = RKD_SIDE[s]; if(!T[s] || p[a] != null && !T[s].includes(p[a])){ delete p[a]; delete p[b]; } });
  if(p.drf != null || p.drr != null || p.drfs || p.drrs) ["f", "r"].forEach(s => { if(T[s] && p[RKD_SIDE[s][0]] == null) p[RKD_SIDE[s][0]] = T.u[s]; });
  ["f", "r"].forEach(s => { const [a, b] = RKD_SIDE[s]; if(p[b] && T.two && p[a] !== "none" && p[a] !== "cool") p[b] = 1; else delete p[b]; });
  if(p.drr !== "cool"){ delete p.drd; delete p.drk; }
  if(p.drd != null){ const n = Math.round(Number(p.drd)); if(n >= 40 && n <= 600) p.drd = n; else { delete p.drd; if(f === "drd") toast("Enter a depth between 40 and 600 mm"); } }
  if(p.drk != null){ const n = Number(p.drk); if(n > 0 && n <= 500) p.drk = dwRound(n, 1); else delete p.drk; }
  return p;
}
// The same doors for another rack of the same kind
function rkdCopy(a, b){ ["drf", "drr", "drfs", "drrs", "drd", "drk"].forEach(k => { if(a[k] != null) b[k] = a[k]; else delete b[k]; }); return b; }
// The racks that stand in one row with this one, side to side, also past a cooling unit or a battery cabinet between them
function rkdRow(d, it){
  const u = dwUpm(d), t = dwEnType(it); if(!(u > 0) || !RKD_T[t] || t === "wall") return [it];
  const L = (d.items || []).map(q => { const rk = (dwKind(q.k) || {}).rack; let w, l; if(rk){ if(/^(wall|box)$/.test(dwEnType(q))) return null; const G = dwEnGeo(q); w = G.W / 1000; l = G.D / 1000; } else if(/^(dc_crac|dc_ups|pw_batt)$/.test(q.k)){ const S = dwMdSize(q); if(!S || S.wall) return null; w = S.W / 1000; l = S.D / 1000; } else return null; const a = (Number(q.a) || 0) * Math.PI / 180; return {it:q, rk, w, l, x:q.x / u, y:q.y / u, a, c:Math.cos(a), s:Math.sin(a)}; }).filter(Boolean);
  const a = L.find(q => q.it === it), got = new Set(); if(!a) return [it]; const go = [a]; got.add(a);
  while(go.length){ const q = go.pop(); L.forEach(z => { if(got.has(z)) return; const da = Math.cos(z.a - q.a); if(da < 0.999) return; const dx = z.x - q.x, dy = z.y - q.y, f = dx * q.c + dy * q.s, t = -dx * q.s + dy * q.c; if(Math.abs(Math.abs(t) - (q.w + z.w) / 2) < 0.08 && Math.abs(f) < 0.3 + Math.abs(q.l - z.l) / 2){ got.add(z); go.push(z); } }); }
  return [...got].filter(q => q.rk && dwEnType(q.it) === t).map(q => q.it);
}
function rkdLike(d, it){ const t = dwEnType(it); return (d.items || []).filter(q => (dwKind(q.k) || {}).rack && dwEnType(q) === t); }
// A door drawn small: kind and leaves, for the buttons
function rkdSVG(k, two, px){
  const L = [], R = (x, y, w, h, o) => L.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" ${o}/>`), leaf = (x, w, left) => {
    if(k === "mesh"){ R(x, 3, w, 34, 'rx="1" fill="none" stroke="currentColor" stroke-width="1.6"'); for(let r = 0; r < 9; r++) for(let c = 0; c < Math.floor((w - 3) / 3.2); c++) L.push(`<circle cx="${(x + 3.1 + c * 3.2 + (r % 2 ? 1 : 0)).toFixed(1)}" cy="${(6.6 + r * 3.35).toFixed(1)}" r="1" fill="currentColor"/>`); }
    else if(k === "glass"){ R(x, 3, w, 34, 'rx="1" fill="#5DA9E0" fill-opacity=".28" stroke="currentColor" stroke-width="1.6"'); L.push(`<path d="M${x + 2.5} ${w > 12 ? 20 : 16} L${x + w * 0.62} 6 M${x + 2.5} ${w > 12 ? 29 : 24} L${x + w - 2.5} ${w > 12 ? 9 : 12}" stroke="currentColor" stroke-width="1.1" opacity=".55"/>`); }
    else if(k === "solid"){ R(x, 3, w, 34, 'rx="1" fill="currentColor" fill-opacity=".34" stroke="currentColor" stroke-width="1.6"'); }
    R(left ? x + w - 3 : x + 1.4, 17, 1.6, 7, 'fill="currentColor"');
  };
  if(k === "none") R(5, 3, 20, 34, 'rx="1" fill="none" stroke="currentColor" stroke-width="1.5" stroke-dasharray="3 2.4" opacity=".7"');
  else if(k === "cool"){ R(4, 3, 22, 34, 'rx="1.5" fill="none" stroke="currentColor" stroke-width="2.4"'); for(let i = 0; i < 6; i++) L.push(`<path d="M8 ${8 + i * 4.9} q1.75 -3 3.5 0 t3.5 0 t3.5 0 t3.5 0" fill="none" stroke="#2E9BB5" stroke-width="1.5"/>`); }
  else if(two){ leaf(4, 10.6, 1); leaf(15.4, 10.6, 0); } else leaf(5, 20, 1);
  return `<svg viewBox="0 0 30 40" width="${px}" height="${Math.round(px * 4 / 3)}" aria-hidden="true">${L.join("")}</svg>`;
}
// The choice of one door: its kinds, and one or two leaves. set(name of the field, value) is what a tap calls
function rkdPickHTML(t, s, q, set, ro){
  const T = RKD_T[t], [a, b, lb] = RKD_SIDE[s], dis = ro ? " disabled" : "", leaf = T.two && q.k !== "none" && q.k !== "cool";
  return `<div class="rk-dh"><span>${T.r ? lb : "Door"}</span>${leaf ? `<span class="rk-lv" role="group" aria-label="${lb}: leaves">${[["", "One leaf"], ["1", "Two leaves"]].map(v => `<button type="button" class="${q.two === !!v[0] ? "on" : ""}" aria-pressed="${q.two === !!v[0]}" onclick="${set}('${b}','${v[0]}')"${dis}>${v[1]}</button>`).join("")}</span>` : ""}</div>
    <div class="rk-dr" role="group" aria-label="${T.r ? lb : "Door"}">${T[s].map(k => `<button type="button" class="${q.k === k ? "on" : ""}${q.set ? "" : " us"}" aria-pressed="${q.k === k}" onclick="${set}('${a}','${k}')"${dis}>${rkdSVG(k, leaf && q.two, 27)}<span>${RKD_K[k].lb}</span></button>`).join("")}</div>`;
}
// What the chosen doors mean for the air, from the makers' own words (CHANGELOG, v384)
function rkdNote(it){
  const D = rkdOf(it); if(!D || !D.r) return ""; if(!D.set) return "No door is chosen yet: it is shown with the usual ones, and its heat is reckoned for a closed cabinet.";
  if(dwEnType(it) !== "floor") return ""; const F = D.f.k, R = D.r.k, L = [], shut = k => k === "glass" || k === "solid";
  if(rkdThru(it)) L.push("The air goes in through the front and out at the back, moved by the fans of the equipment, so walls and fans of the cabinet are not checked." + (F === "mesh" && R === "mesh" ? " HPE asks for 64 % open area in both doors for its servers: compare the sheet of the door." : ""));
  if(shut(F)) L.push(`A ${F === "glass" ? "glass" : "solid"} front door keeps the air of the room out: IBM advises against solid doors and doors with much glass for its servers.`);
  else if(shut(R)) L.push(`A ${R === "glass" ? "glass" : "solid"} rear door keeps the warm air in: it has to leave through the roof.`);
  if(R === "cool") L.push("It is hung in place of the rear door and needs chilled water. Depth and kW are on the maker's sheet.");
  return L.join(" ");
}
// The doors in the panel of a rack
function rkdSecHTML(it){
  const D = rkdOf(it); if(!D) return ""; const E = _dwE, ro = !E.canEdit, t = dwEnType(it), p = it.p || {}, n = rkdNote(it), row = rkdRow(E.d, it).length, all = rkdLike(E.d, it).length;
  return `<div class="dw-sh">Doors</div>${rkdPickHTML(t, "f", D.f, "rkdSet", ro)}${D.r ? rkdPickHTML(t, "r", D.r, "rkdSet", ro) : ""}
    ${D.r && D.r.k === "cool" ? `<div class="dw-grid2">${_dwFld("Cooling door, depth (mm)", _dwEnNum("p.drd", p.drd, String(RKD_COOL_D)))}${_dwFld("It takes off up to (kW)", _dwEnNum("p.drk", p.drk, ""))}</div>` : ""}
    ${n ? `<div class="dw-note">${n}</div>` : ""}${ro || all < 2 ? "" : `<div class="rk-da">${row > 1 ? `<button type="button" class="btn btn-sm btn-secondary" onclick="rkdTo('row')">Same doors on its row (${row})</button>` : ""}${all > row ? `<button type="button" class="btn btn-sm btn-secondary" onclick="rkdTo('all')">On all ${all} of this type</button>` : ""}</div>`}`;
}
window.rkdSet = function(f, v){ dwSetP("p." + f, v === "1" ? 1 : v, 0, 1); };
window.rkdTo = function(w){
  const E = _dwE, it = E && E.canEdit && E.sel && E.d.items.find(x => x.id === E.sel.id), D = it && rkdOf(it); if(!D) return; const L = (w === "row" ? rkdRow : rkdLike)(E.d, it);
  dwEdBegin(); if(!D.set){ it.p.drf = D.f.k; } rkdTidy(it.p); let n = 0; L.forEach(q => { q.p = q.p || {}; const k = JSON.stringify(rkdCopy(q.p, {})); rkdCopy(it.p, q.p); if(JSON.stringify(rkdCopy(q.p, {})) !== k) n++; }); dwEdChanged(); dwEdPanel();
  toast(n ? `${n} rack${n === 1 ? "" : "s"} changed: ${rkdSay(it)}. Undo takes it back` : `All ${L.length} had these doors already`);
};
Object.assign(window, {rkdOf, rkdSay, rkdRow, rkdLike, rkdTidy, rkdThru, rkdKw, rkdSVG});
// ── Mounting plate of a box ─────────────────────────────────────────────────
function dwEnPlate(it){
  const G = dwEnGeo(it), p = it.p || {}, pl = Array.isArray(p.pl) ? p.pl : [];
  const PW = Math.max(60, G.W - 50), PH = Math.max(60, G.H - 60);
  const nR = Math.max(1, Math.min(8, pl.reduce((a, q) => Math.max(a, Math.round(Number(q.row)) || 1), 0) || Math.max(1, Math.floor(PH / 220))));
  const band = PH / nR, rails = [], devs = [];
  for(let r = 0; r < nR; r++) rails.push(PH - band * (r + 0.5));     // row 1 at the top
  const cur = new Array(nR).fill(10);
  let over = 0;
  pl.forEach((q, i) => {
    const C = DW_EN_PL[q.t] || DW_EN_PL.other, r = Math.max(1, Math.min(nR, Math.round(Number(q.row)) || 1)) - 1;
    const w = _dwEnN(q.dw, C.w), h = _dwEnN(q.dh, C.h), x = cur[r];
    const bad = x + w > PW - 10 || h > band - 10;
    if(bad) over++;
    devs.push({q, i, C, x, y:rails[r], w, h, row:r + 1, bad});
    cur[r] = x + w + (q.t === "mcb" || q.t === "rcbo" || q.t === "spd" ? 0.5 : 4);
  });
  return {PW, PH, ox:(G.W - PW) / 2, oy:(G.H - PH) / 2, rails, band, devs, over, used:cur.map(v => Math.max(0, v - 10))};
}
function dwEnPlTag(it, dv){
  const p = it.p || {}, pl = p.pl || [], same = pl.filter(q => q.t === dv.q.t);
  return dv.C.s + (same.length > 1 ? same.indexOf(dv.q) + 1 : "");
}
// ── Heat check ──────────────────────────────────────────────────────────────
// Required airflow V = 3.1 · (Qv + Qs − k·A·ΔT) / ΔT  (m³/h, W, K) — the
// usual enclosure-cooling method; A is the effective surface for how it is
// mounted (DIN VDE 0660-500 / IEC TR 60890).
function dwEnHeat(it){
  const G = dwEnGeo(it), p = it.p || {};
  if(G.rt === "open2" || G.rt === "open4") return null;      // v342: an open frame has no walls to hold the heat
  if(rkdThru(it)) return null;                                // v384: nor do mesh doors in front and behind
  const Qv = G.T.u19 ? (p.eq || []).reduce((a, q) => a + (Number(q.w) || 0), 0)
    : (p.pl || []).reduce((a, q) => a + (q.hw != null && q.hw !== "" ? Number(q.hw) || 0 : (DW_EN_PL[q.t] || DW_EN_PL.other).W), 0);
  if(!G.out && !Qv) return null;
  const W = G.W / 1000, H = G.H / 1000, D = G.D / 1000;
  const wallBack = G.mount === "wall" || G.mount === "fence" || G.rt === "wall";
  const A = wallBack ? 1.4 * W * (H + D) + 1.8 * D * H : 1.8 * H * (W + D) + 1.4 * W * D;
  const mat = DW_EN_MAT[p.mat] || DW_EN_MAT.steel, k = mat[1];
  const ta = p.tamb != null && p.tamb !== "" && isFinite(Number(p.tamb)) ? Number(p.tamb) : (G.out ? 50 : 25);
  const tm = p.tmax != null && p.tmax !== "" && isFinite(Number(p.tmax)) ? Number(p.tmax) : (G.out ? (G.rt === "box" ? 60 : 45) : 35);
  const sun = G.out && p.sun !== false;
  const Qs = sun ? Math.round(0.4 * 800 * (W * H + (G.roof ? 0 : W * D))) : 0;
  const dT = tm - ta, Qp = k * A * dT;
  const fans = Math.max(0, Math.round(Number(p.fans) || 0)), fm3 = Number(p.fanm3) || 0, eff = fans * fm3 * (p.filter ? 0.6 : 1);
  const ac = Number(p.ac) || 0;
  const R = {Qv, Qs, A, k, mat:mat[0], ta, tm, dT, Qp, fans, fm3, eff, ac, filter:!!p.filter};
  if(dT <= 0){
    R.need = Math.ceil(Qv + Qs + k * A * (ta - tm));
    R.res = ac >= R.need ? "ok" : "ac";
    R.msg = ac >= R.need ? `Air conditioner ${ac} W covers the ${R.need} W needed` : `Outside air (${ta} °C) is hotter than the ${tm} °C allowed inside, so fans cannot cool it: fit an air conditioner of at least ${R.need} W`;
    return R;
  }
  const Qf = Qv + Qs - Qp;
  if(Qf <= 0){ R.res = "ok"; R.V = 0; R.msg = "The walls give off all the heat; no fan needed"; return R; }
  R.V = Math.ceil(3.1 * Qf / dT);
  if(ac && ac >= Qf){ R.res = "ok"; R.msg = `Air conditioner ${ac} W covers the ${Math.ceil(Qf)} W`; return R; }
  R.res = eff >= R.V ? "ok" : "fan";
  R.msg = eff >= R.V ? `Fans give ${Math.round(eff)} m³/h${R.filter ? " through the filter" : ""}, ${R.V} m³/h needed`
    : `${R.V} m³/h of airflow needed; ${eff ? "the fans give only " + Math.round(eff) + " m³/h" + (R.filter ? " through the filter" : "") : "no fan is fitted"}`;
  return R;
}
// ── Rows for the tables and the bill of materials ───────────────────────────
function dwEnSpecRows(it){
  const G = dwEnGeo(it), p = it.p || {}, rows = [];
  rows.push(["Type", G.T.lb]);
  rows.push(["External size W × H × D", `${G.W} × ${Math.round(G.H)} × ${G.D} mm${G.roof ? ` (+${G.roofH} mm canopy)` : ""}`]);
  if(G.T.u19){ rows.push(["Usable height", `${G.U} U (${Math.round(G.uSpace)} mm)`]); rows.push(["Mounting standard", "19\" EIA-310-E / IEC 60297-3-100"]); }
  else { const P = dwEnPlate(it); rows.push(["Mounting plate", `${Math.round(P.PW)} × ${Math.round(P.PH)} mm, ${P.rails.length} × DIN rail TS35 (IEC 60715)`]); }
  { const D = rkdOf(it), c = s => s.charAt(0).toUpperCase() + s.slice(1); if(D && D.set){ rows.push([D.r ? "Front door" : "Door", c(rkdWord(D.f))]); if(D.r) rows.push(["Rear door", c(rkdWord(D.r))]); } }      // v384
  const mat = DW_EN_MAT[p.mat];
  if(mat || p.th) rows.push(["Material", [mat ? mat[0] : "", p.th ? p.th + " mm" : ""].filter(Boolean).join(", ")]);
  if(p.ral) rows.push(["Finish", String(p.ral)]);
  if(p.ipr) rows.push(["Protection", p.ipr + " (IEC 60529)"]);
  if(p.ik) rows.push(["Impact", p.ik + " (IEC 62262)"]);
  if(G.roof) rows.push(["Canopy", "Rain canopy, 20 mm overhang"]);
  if(G.out || p.mount) rows.push(["Mounting", (DW_EN_MOUNT[G.mount] || "") + (G.mount === "pole" ? `, Ø ${G.poleD} mm pole` : G.mount === "fence" ? `, ${G.poleD} mm post` : "")]);
  if(DW_EN_LOCK[p.lock]) rows.push(["Lock", DW_EN_LOCK[p.lock]]);
  if(Number(p.fans) > 0) rows.push(["Ventilation", `${p.fans} × fan${Number(p.fanm3) ? " " + p.fanm3 + " m³/h" : ""}${p.thermo ? ", thermostat" : ""}${p.filter ? ", filter louvre" : ""}`]);
  else if(p.filter) rows.push(["Ventilation", "Filter louvre"]);
  if(p.heater) rows.push(["Heater", "Anti-condensation heater with hygrostat"]);
  if(Number(p.ac) > 0) rows.push(["Air conditioner", p.ac + " W"]);
  if(p.gl && Number(p.gls) > 0) rows.push(["Cable entry", `${p.gls} × ${p.gl} gland (cable ${(DW_EN_GL[p.gl] || ["", ""])[1]} mm) on a removable gland plate`]);
  if(Number(p.maxkg) > 0) rows.push(["Load rating", p.maxkg + " kg"]);
  return rows;
}
function dwEnHeatRows(it){
  const R = dwEnHeat(it); if(!R) return null;
  const f = v => Math.round(v).toLocaleString("en-GB");
  const rows = [["Heat from equipment", f(R.Qv) + " W"]];
  if(R.Qs) rows.push(["Sun on the box (estimate)", f(R.Qs) + " W"]);
  rows.push(["Effective surface A", R.A.toFixed(2) + " m² (IEC TR 60890)"]);
  rows.push(["Wall k (" + R.mat.toLowerCase() + ")", R.k + " W/m²K"]);
  rows.push(["Outside / inside max", `${R.ta} °C / ${R.tm} °C`]);
  if(R.dT > 0) rows.push(["Given off by the walls", f(R.Qp) + " W"]);
  if(R.V) rows.push(["Airflow needed", R.V + " m³/h"]);
  if(R.fans) rows.push(["Fans fitted", `${R.fans} × ${R.fm3 || "?"} m³/h${R.filter ? " × 0.6 filter" : ""} = ${Math.round(R.eff)} m³/h`]);
  rows.push([R.res === "ok" ? "Result: OK" : "Result: NOT ENOUGH", R.msg]);
  return rows;
}
// v384: the doors in the words of an order, where they were chosen; a cooling door is an article of its own
function _rkdBuy(it){ const D = rkdOf(it); if(!D || !D.set) return ""; const w = q => q.k === "cool" ? "none (cooling door)" : rkdWord(q, 1); return D.r ? `, doors: front ${w(D.f).replace("no door", "none")}, rear ${w(D.r).replace("no door", "none")}` : D.f.k === "none" ? ", without a door" : `, ${rkdWord(D.f, 1)} door`; }
function _rkdCool(it){ const D = rkdOf(it); return D && D.r && D.r.k === "cool" ? [[`Rear door with a water coil for a rack of ${dwEnGeo(it).W} mm, ${dwEnGeo(it).U} U${D.r.kw ? `, up to ${D.r.kw} kW` : ""}`, "", 1]] : []; }
// Bill of materials of one rack or box: [description, model, qty]
function dwEnBomRows(it){
  const G = dwEnGeo(it), p = it.p || {}, rows = [];
  const desc = G.T.lb + ", " + (G.T.u19 ? `${G.U} U, ` : "") + `${G.W} × ${Math.round(G.H)} × ${G.D} mm` + (p.ipr ? ", " + p.ipr : "") + (p.ik ? ", " + p.ik : "")
    + (DW_EN_MAT[p.mat] ? ", " + DW_EN_MAT[p.mat][0].toLowerCase() + (p.th ? " " + p.th + " mm" : "") : "") + (G.roof ? ", with canopy" : "")
    + _rkdBuy(it);
  rows.push([desc, p.model || "", 1]); _rkdCool(it).forEach(r => rows.push(r));
  if(G.T.u19){
    const m = new Map();
    (p.eq || []).forEach(q => { const k = q.t + "|" + (q.m || "") + "|" + (q.ports || "") + "|" + (q.h || 1), lb = (DW_EQ[q.t] || DW_EQ.other).lb + (q.ports ? ` ${q.ports}-port` : "") + (Number(q.h) > 1 ? ` (${q.h} U)` : "");
      const r = m.get(k); if(r) r[2]++; else m.set(k, [lb, q.m || "", 1]); });
    rows.push(...m.values());
  } else {
    const m = new Map();
    (p.pl || []).forEach(q => { const C = DW_EN_PL[q.t] || DW_EN_PL.other, k = q.t + "|" + (q.m || "") + "|" + (q.n || ""), lb = q.n ? `${C.lb} — ${q.n}` : C.lb;
      const r = m.get(k); if(r) r[2]++; else m.set(k, [lb, q.m || "", 1]); });
    rows.push(...m.values());
    const P = dwEnPlate(it);
    rows.push([`DIN rail TS35, ${Math.round(P.PW - 20)} mm`, "", P.rails.length]);
  }
  if(Number(p.fans) > 0) rows.push([`Cooling fan${Number(p.fanm3) ? " " + p.fanm3 + " m³/h" : ""}`, "", Math.round(Number(p.fans))]);
  if(p.thermo) rows.push(["Fan thermostat", "", 1]);
  if(p.filter) rows.push(["Filter louvre with mat", "", Math.max(1, Math.round(Number(p.fans) || 1))]);
  if(p.heater) rows.push(["Anti-condensation heater + hygrostat", "", 1]);
  if(Number(p.ac) > 0) rows.push([`Enclosure air conditioner ${p.ac} W`, "", 1]);
  if(p.gl && Number(p.gls) > 0) rows.push([`Cable gland ${p.gl} with lock nut, ${p.ipr || "IP68"}`, "", Math.round(Number(p.gls))]);
  if(G.out && G.mount === "pole") rows.push([`Pole mounting kit Ø ${G.poleD} mm (2 brackets + 2 band clamps)`, "", 1]);
  if(G.out && G.mount === "fence") rows.push([`Post mounting kit ${G.poleD} mm (2 brackets + U-bolts)`, "", 1]);
  if((G.out || G.rt === "wall") && G.mount === "wall") rows.push(["Wall brackets with M8 anchors", "", 1]);
  if(G.out && G.mount === "ground") rows.push(["Plinth with M12 anchors to concrete base", "", 1]);
  return rows;
}
// For the drawing's bill of quantities: same keys as before v309 for a plain
// floor cabinet, so an old drawing's BOQ does not change.
function dwEnBoq(it, add){
  const p = it.p || {};
  if(!p.rt){
    const bd = _rkdBuy(it);
    add("rack|" + (p.u || 42) + "|" + (p.w || 600) + "x" + (p.d || 1000) + bd, ["", `Rack ${p.u || 42} U, ${p.w || 600} × ${p.d || 1000} mm${bd}`, "", DW_SYS.dc.lb, "No.", 1]);
    _rkdCool(it).forEach(r => add("encp|" + r[0], ["", r[0], r[1], DW_SYS.dc.lb, "No.", r[2]]));
    // v347: units of different heights are different lines (blanking panels of 5, 1 and 3 U were three of 5 U), and
    // the fans and the air conditioner given to the cabinet are bought too
    (p.eq || []).forEach(q => add("eq|" + q.t + "|" + (q.m || "") + "|" + (q.ports || "") + "|" + Math.max(1, Number(q.h) || 1), ["", (DW_EQ[q.t] || DW_EQ.other).lb + (q.ports ? ` ${q.ports}-port` : "") + (Number(q.h) > 1 ? ` (${q.h} U)` : ""), q.m || "", DW_SYS.dc.lb, "No.", 1]));
    if(Number(p.fans) > 0 || Number(p.ac) > 0) dwEnBomRows(it).filter(r => /^(Cooling fan|Enclosure air conditioner)/.test(r[0])).forEach(r => add("encp|" + r[0] + "|" + r[1], ["", r[0], r[1], DW_SYS.dc.lb, "No.", r[2]]));
    return;
  }
  dwEnBomRows(it).forEach((r, i) => {
    if(i === 0) return add("enc|" + r[0] + "|" + r[1], ["", r[0], r[1], DW_SYS.dc.lb, "No.", 1]);
    for(let n = 0; n < r[2]; n++) add("encp|" + r[0] + "|" + r[1], ["", r[0], r[1], DW_SYS.dc.lb, "No.", 1]);
  });
}
// Excel: plate contents (only when a box has a plate).
function dwEnXlsx(racks, sheet){
  const rows = [], dr = racks.map(it => [it, rkdOf(it)]).filter(q => q[1] && q[1].set), lv = q => !q || q.k === "none" ? "" : q.two ? 2 : 1, kd = q => q ? RKD_K[q.k].lb : "";
  if(dr.length) sheet("Rack doors", "Doors of the racks", ["Rack", "Type", "Size", "Front door", "Leaves", "Rear door", "Leaves", "Cooling door (kW)"], dr.map(([it, D]) => [it.tag || "", DW_EN_TYPES[dwEnType(it)].lb, dwEnSizeText(it), kd(D.f), lv(D.f), kd(D.r), lv(D.r), D.r && D.r.kw || ""]));      // v384
  racks.filter(dwEnIsBox).forEach(it => dwEnPlate(it).devs.forEach(dv => rows.push([it.tag || "", dv.row, dwEnPlTag(it, dv), dv.C.lb, dv.q.n || "", dv.q.m || "", Math.round(dv.w), dv.q.hw != null && dv.q.hw !== "" ? Number(dv.q.hw) || 0 : dv.C.W])));
  if(rows.length) sheet("Box plates", "Mounting plates (DIN rail row 1 at the top)", ["Box", "Rail", "Tag", "Device", "Name", "Model", "Width (mm)", "Heat (W)"], rows);
  const H = racks.map(it => { const R = dwEnHeat(it); return R ? [it.tag || "", dwEnSizeText(it), Math.round(R.Qv), R.Qs || "", dwRound(R.A, 2), R.ta, R.tm, R.V || "", R.eff ? Math.round(R.eff) : "", R.res === "ok" ? "OK" : "NOT ENOUGH", R.msg] : null; }).filter(Boolean);
  if(H.length) sheet("Heat check", "Heat check (IEC TR 60890 surface; V = 3.1 × (Q − k·A·ΔT) / ΔT)", ["Rack / box", "Size", "Equipment (W)", "Sun (W)", "Surface (m²)", "Outside (°C)", "Inside max (°C)", "Airflow needed (m³/h)", "Fans give (m³/h)", "Result", "Note"], H);
}

// ════════════════════════════════════════════════════════════════════════════
//  DRAWING — views at a real scale, ISO 129-1 dimensions
// ════════════════════════════════════════════════════════════════════════════
// A linear dimension: extension lines with a small gap, a dimension line with
// filled arrowheads, the value above the line (vertical: read from the right).
function _dwEnDim(P, x1, y1, x2, y2, off, txt, f){
  const lwT = 0.13, ar = 2.2 * f, gap = 0.8 * f, ext = 1.6 * f, ts = Math.max(1.6, 2.2 * f);
  P.style({stroke:DW_INK, lw:lwT});
  if(y1 === y2){
    const y = y1 + off, sg = Math.sign(off) || 1, a = Math.min(x1, x2), b = Math.max(x1, x2);
    P.path([[a, y1 + sg * gap, a, y + sg * ext], [b, y1 + sg * gap, b, y + sg * ext]], false);
    P.path([[a, y, b, y]], false);
    const fit = b - a > 2.6 * ar;
    P.style({stroke:DW_INK, fill:DW_INK, lw:0.05});
    if(fit) P.path([[a, y, a + ar, y + ar * 0.27, a + ar, y - ar * 0.27], [b, y, b - ar, y + ar * 0.27, b - ar, y - ar * 0.27]], true);
    else P.path([[a, y, a - ar, y + ar * 0.27, a - ar, y - ar * 0.27], [b, y, b + ar, y + ar * 0.27, b + ar, y - ar * 0.27]], true);
    P.text(txt, (a + b) / 2, y + 0.7 * f, {size:ts, al:"c", color:DW_INK});
  } else {
    const x = x1 + off, sg = Math.sign(off) || 1, a = Math.min(y1, y2), b = Math.max(y1, y2);
    P.path([[x1 + sg * gap, a, x + sg * ext, a], [x1 + sg * gap, b, x + sg * ext, b]], false);
    P.path([[x, a, x, b]], false);
    const fit = b - a > 2.6 * ar;
    P.style({stroke:DW_INK, fill:DW_INK, lw:0.05});
    if(fit) P.path([[x, a, x + ar * 0.27, a + ar, x - ar * 0.27, a + ar], [x, b, x + ar * 0.27, b - ar, x - ar * 0.27, b - ar]], true);
    else P.path([[x, a, x + ar * 0.27, a - ar, x - ar * 0.27, a - ar], [x, b, x + ar * 0.27, b + ar, x - ar * 0.27, b + ar]], true);
    P.text(txt, x - 0.7 * f, (a + b) / 2, {size:ts, al:"c", rot:90, color:DW_INK});
  }
}
function _dwEnRect(P, x, y, w, h, st){ P.style(st); P.path([[x, y, x + w, y, x + w, y + h, x, y + h]], true); }
function _dwEnHatch(P, x0, y0, w, h, step){ if(typeof _dwHatch === "function") _dwHatch(P, x0, y0, w, h, step, "#8D99A6"); }
const _DW_EN_THK = {stroke:DW_INK, lw:0.5}, _DW_EN_THN = {stroke:DW_INK, lw:0.25};
// Each view: its real bounding box (mm), where the body sits in it, and how
// to paint it with the box's bottom-left at (ox, oy) on the sheet.
function dwEnViews(it, d, compact){
  const G = dwEnGeo(it), p = it.p || {}, V = [];
  const ro = G.roofO, rh = G.roofH;
  // what sits behind the body in the side view
  const poleM = G.out && (G.mount === "pole" || G.mount === "fence");
  const back = poleM ? 60 + G.poleD : G.out && G.mount === "wall" ? 100 : G.rt === "wall" ? 60 : 0;
  const under = G.out && G.mount === "ground" ? 150 : 0, padY = poleM ? 100 : back ? 80 : 0, slab = under ? 60 : 0;
  const fx = Math.max(ro, slab);
  if(G.T.u19) V.push({name:"FRONT VIEW" + (G.rt === "open2" || G.rt === "open4" ? "" : " (door removed)"), bx:fx, by:under, w:G.W + 2 * fx, h:G.H + rh + under, dimL:2, dimR:1, back:0,
    paint:(P, ox, oy, s, f) => _dwEnFront19(P, it, d, G, ox, oy, s, f)});
  else V.push({name:"FRONT VIEW (door removed)", bx:ro, by:0, w:G.W + 2 * ro, h:G.H + rh, dimL:2, dimR:1, back:0, paint:(P, ox, oy, s, f) => _dwEnFrontBox(P, it, G, ox, oy, s, f)});
  const sx = Math.max(back, ro, slab), sr = Math.max(ro, slab);
  // v336: units on the rear rails get a rear view of their own (full sheet only)
  const rearV = G.T.u19 && !compact && (p.eq || []).some(q => q.sd === "r") ? {name:"REAR VIEW" + (G.rt === "open2" || G.rt === "open4" ? "" : " (door removed)"), bx:fx, by:under, w:G.W + 2 * fx, h:G.H + rh + under, dimL:2, dimR:1, back:0, rear:true,
    paint:(P, ox, oy, s, f) => _dwEnFront19(P, it, d, G, ox, oy, s, f, "r")} : null;
  V.push({name:"SIDE VIEW", bx:sx, by:under + padY, w:sx + G.D + sr, h:G.H + rh + under + 2 * padY, dimL:1, dimR:0, back,
    paint:(P, ox, oy, s, f) => _dwEnSide(P, it, G, ox, oy, s, f, back)});
  if(compact) return V;
  if(rearV) V.push(rearV);
  if(G.out) V.push({name:"BOTTOM VIEW (gland plate)", bx:0, by:0, w:G.W, h:G.D, dimL:1, dimR:0, back:0, paint:(P, ox, oy, s, f) => _dwEnBottom(P, it, G, ox, oy, s, f)});
  else { const sw = _rkdSwing(it, G); V.push({name:sw ? "TOP VIEW, doors open" : "TOP VIEW", bx:0, by:sw ? sw.f : 0, w:G.W, h:G.D + (sw ? sw.f + sw.r : 0), dimL:1, dimR:0, back:0, sw, paint:(P, ox, oy, s, f) => { _dwEnTop(P, it, G, ox, oy, s, f); if(sw) _rkdTop(P, it, G, ox, oy, s, f); }}); }
  return V;
}
function _dwEnFront19(P, it, d, G, ox0, oy0, s, f, side){
  const p = it.p || {}, X = v => ox0 + v * s, Y = v => oy0 + v * s, W = G.W, H = G.H;
  const sd = side || "f", hasRear = (p.eq || []).some(q => q.sd === "r");      // v336
  const open = G.rt === "open2" || G.rt === "open4";
  if(G.out && G.mount === "ground"){ _dwEnRect(P, X(-60), Y(-150), (W + 120) * s, 150 * s, {stroke:DW_INK, lw:0.25}); _dwEnHatch(P, X(-60), Y(-150), (W + 120) * s, 150 * s, 1.6); }
  if(open){
    const up = Math.max(25, (W - 450.85) / 2);
    _dwEnRect(P, X(0), Y(0), W * s, 60 * s, {stroke:DW_INK, fill:"#DDE3EA", lw:0.5});
    _dwEnRect(P, X(0), Y(H - 40), W * s, 40 * s, {stroke:DW_INK, fill:"#DDE3EA", lw:0.5});
    _dwEnRect(P, X(0), Y(0), up * s, H * s, {stroke:DW_INK, fill:"#EEF1F4", lw:0.5});
    _dwEnRect(P, X(W - up), Y(0), up * s, H * s, {stroke:DW_INK, fill:"#EEF1F4", lw:0.5});
  } else {
    _dwEnRect(P, X(0), Y(0), W * s, H * s, {stroke:DW_INK, fill:"#F4F6F9", lw:0.5});
    if(G.base){ _dwEnRect(P, X(0), Y(0), W * s, G.base * s, {stroke:DW_INK, fill:"#DDE3EA", lw:0.25}); }
    // frame and the 19" opening
    _dwEnRect(P, X(25), Y(G.base + 15), (W - 50) * s, (H - G.base - 40) * s, _DW_EN_THN);
  }
  if(G.roof){ _dwEnRect(P, X(-G.roofO), Y(H), (W + 2 * G.roofO) * s, G.roofH * s, {stroke:DW_INK, fill:"#E3E8EE", lw:0.5}); }
  const pl = (W - 482.6) / 2, rl = (W - 450.85) / 2;
  _dwEnRect(P, X(pl), Y(G.uBot), 15.875 * s, G.uSpace * s, {stroke:"#7A8899", fill:"#D5DCE4", lw:0.15});
  _dwEnRect(P, X(W - pl - 15.875), Y(G.uBot), 15.875 * s, G.uSpace * s, {stroke:"#7A8899", fill:"#D5DCE4", lw:0.15});
  _dwEnRect(P, X(rl), Y(G.uBot), 450.85 * s, G.uSpace * s, {stroke:"#7A8899", fill:"#FFFFFF", lw:0.15});
  const uh = 44.45 * s, step = uh >= 2.4 ? 1 : uh >= 1.2 ? 2 : uh >= 0.5 ? 5 : 10;
  for(let u = 1; u <= G.U; u++){
    const yy = Y(G.uBot + (u - 1) * 44.45);
    if(u > 1){ P.style({stroke:"#C5CED8", lw:0.06}); P.path([[X(rl), yy, X(W - rl), yy]], false); }
    if(u % step === 0 || u === 1) P.text(String(u), X(pl) - 0.6, yy + uh / 2, {size:Math.max(0.8, Math.min(2.8 * f, uh * 0.64 * step)), bold:u % 5 === 0, al:"r", va:"m", color:u % 5 === 0 ? DW_NAVY : DW_INK});
  }
  const RM = typeof dwRkModel === "function" ? dwRkModel(d) : null;
  (p.eq || []).forEach((q, i) => {
    const u0 = Math.max(1, Number(q.u) || 1), hh = Math.max(1, Number(q.h) || 1), Q = DW_EQ[q.t] || DW_EQ.other;
    if(u0 > G.U) return;
    const y0 = Y(G.uBot + (u0 - 1) * 44.45), y1 = Y(G.uBot + Math.min(G.U, u0 + hh - 1) * 44.45), x0 = X(pl), x1 = X(W - pl);
    // v336: a unit on the other rails shows as a dashed outline
    if(hasRear && (q.sd === "r" ? "r" : "f") !== sd){ P.style({stroke:"#8D99A6", lw:0.12, dash:[0.8, 0.5]}); P.path([[x0 + 0.1, y0 + 0.08, x1 - 0.1, y0 + 0.08, x1 - 0.1, y1 - 0.08, x0 + 0.1, y1 - 0.08]], true); return; }
    P.style({stroke:Q.c, fill:dwHexMix(Q.c, 0.78), lw:0.2}); P.path([[x0 + 0.1, y0 + 0.08, x1 - 0.1, y0 + 0.08, x1 - 0.1, y1 - 0.08, x0 + 0.1, y1 - 0.08]], true);
    const RE = RM ? RM.eqs[it.id + ":" + (q.id || "#" + i)] : null, rw = x1 - x0;
    const faced = RE && uh >= 1.2 && typeof dwRkFace === "function" && dwRkFace(P, q, x0 + rw * 0.36, y0 + 0.25, x1 - 0.5, y1 - 0.25, typeof dwRkUsedPorts === "function" ? dwRkUsedPorts(RM, RE) : new Set(), uh);
    const sz = Math.max(0.7, Math.min(3.2 * f, (y1 - y0) * 0.6)), N1 = typeof dwRkNameOn === "function" ? dwRkNameOn(q, RE, faced ? rw * 0.34 - 1 : rw - 2, sz) : [dwFitText(q.n || Q.lb, faced ? rw * 0.34 - 1 : rw - 2, sz, true), sz];
    P.text(N1[0], x0 + 1, (y0 + y1) / 2, {size:N1[1], bold:true, va:"m", color:DW_INK});
  });
  if(!open){ _dwEnRect(P, X(W - 20), Y(H * 0.48), 8 * s, 120 * s, {stroke:DW_INK, fill:"#8D99A6", lw:0.15}); }
}
function _dwEnFrontBox(P, it, G, ox0, oy0, s, f){
  const X = v => ox0 + v * s, Y = v => oy0 + v * s, W = G.W, H = G.H;
  _dwEnRect(P, X(0), Y(0), W * s, H * s, {stroke:DW_INK, fill:"#F4F6F9", lw:0.5});
  _dwEnRect(P, X(15), Y(15), (W - 30) * s, (H - 30) * s, _DW_EN_THN);
  if(G.roof) _dwEnRect(P, X(-G.roofO), Y(H), (W + 2 * G.roofO) * s, G.roofH * s, {stroke:DW_INK, fill:"#E3E8EE", lw:0.5});
  const PL = dwEnPlate(it);
  _dwEnRect(P, X(PL.ox), Y(PL.oy), PL.PW * s, PL.PH * s, {stroke:"#5F6E82", fill:"#E8ECF1", lw:0.25});
  // fixing holes of the plate
  P.style({stroke:"#5F6E82", lw:0.13});
  [[12, 12], [PL.PW - 12, 12], [12, PL.PH - 12], [PL.PW - 12, PL.PH - 12]].forEach(c => P.circle(X(PL.ox + c[0]), Y(PL.oy + c[1]), Math.max(0.3, 3.5 * s)));
  PL.rails.forEach((ry, r) => {
    // wire duct above each rail when the row has room
    const top = ry + PL.band / 2;
    if(PL.band > 200){
      const dh = 40, dy = top - dh - 5;
      _dwEnRect(P, X(PL.ox + 10), Y(PL.oy + dy), (PL.PW - 20) * s, dh * s, {stroke:"#90A4AE", fill:"#F5F7F9", lw:0.13});
      P.style({stroke:"#B0BEC5", lw:0.06});
      const slots = []; for(let sx = 25; sx < PL.PW - 20; sx += 12) slots.push([X(PL.ox + sx), Y(PL.oy + dy + 4), X(PL.ox + sx), Y(PL.oy + dy + dh - 4)]);
      if(slots.length) P.path(slots, false);
    }
    _dwEnRect(P, X(PL.ox + 10), Y(PL.oy + ry - 17.5), (PL.PW - 20) * s, 35 * s, {stroke:"#7A8899", fill:"#CFD8DC", lw:0.13});
    P.text("TS35-" + (r + 1), X(PL.ox + PL.PW - 11), Y(PL.oy + ry + 18.5), {size:Math.max(0.8, 1.4 * f), al:"r", color:DW_MUTE});
  });
  PL.devs.forEach(dv => {
    const x0 = X(PL.ox + dv.x), y0 = Y(PL.oy + dv.y - dv.h / 2), w = dv.w * s, h = dv.h * s;
    _dwEnRect(P, x0, y0, w, h, {stroke:dv.bad ? "#C62828" : dv.C.c, fill:dwHexMix(dv.C.c, 0.8), lw:dv.bad ? 0.35 : 0.2});
    const tag = dwEnPlTag(it, dv), sz = Math.max(0.7, Math.min(1.9 * f, w * 0.32, h * 0.18));
    P.text(dwFitText(tag, w - 0.4, sz, true), x0 + w / 2, y0 + h * 0.62, {size:sz, bold:true, al:"c", va:"m", color:DW_INK});
    if(h > 6 * sz && dv.q.n) P.text(dwFitText(dv.q.n, w - 0.4, sz * 0.8, false), x0 + w / 2, y0 + h * 0.35, {size:sz * 0.8, al:"c", va:"m", color:DW_MUTE});
  });
  _dwEnRect(P, X(W - 9), Y(H / 2 - 15), 6 * s, 30 * s, {stroke:DW_INK, fill:"#8D99A6", lw:0.13});
}
function _dwEnSide(P, it, G, ox0, oy0, s, f, back){
  const p = it.p || {}, X = v => ox0 + v * s, Y = v => oy0 + v * s, D = G.D, H = G.H;
  if(G.out && G.mount === "ground"){ _dwEnRect(P, X(-60), Y(-150), (D + 120) * s, 150 * s, {stroke:DW_INK, lw:0.25}); _dwEnHatch(P, X(-60), Y(-150), (D + 120) * s, 150 * s, 1.6); }
  if(back && G.out && (G.mount === "pole" || G.mount === "fence")){
    const pd = G.poleD, x0 = -60 - pd, top = H + G.roofH + 100, bot = -100;
    _dwEnRect(P, X(x0), Y(bot), pd * s, (top - bot) * s, {stroke:DW_INK, fill:"#E3E8EE", lw:0.35});
    P.style({stroke:DW_INK, lw:0.2});
    // break lines at both ends of the pole
    [bot, top].forEach(yy => P.path([[X(x0 - 3), Y(yy), X(x0 + pd * 0.35), Y(yy + 12), X(x0 + pd * 0.65), Y(yy - 12), X(x0 + pd + 3), Y(yy)]], false));
    [H * 0.2, H * 0.8].forEach(yy => {
      _dwEnRect(P, X(-60), Y(yy - 20), 60 * s, 40 * s, {stroke:DW_INK, fill:"#B0BAC6", lw:0.25});
      _dwEnRect(P, X(x0 - 6), Y(yy - 15), (pd + 12) * s, 30 * s, {stroke:DW_INK, fill:"#CFD8DC", lw:0.2});
    });
    P.text((G.mount === "pole" ? "Ø" : "") + pd + (G.mount === "pole" ? " POLE" : " POST"), X(x0 + pd / 2), Y(top) + 1.5 * f, {size:Math.max(1.2, 1.8 * f), al:"c", color:DW_MUTE});
  } else if(back){
    const t = 40;
    _dwEnRect(P, X(-back), Y(-80), t * s, (H + G.roofH + 160) * s, {stroke:DW_INK, lw:0.35});
    _dwEnHatch(P, X(-back), Y(-80), t * s, (H + G.roofH + 160) * s, 1.2);
    [H * 0.15, H * 0.85].forEach(yy => _dwEnRect(P, X(-back + t), Y(yy - 15), (back - t) * s, 30 * s, {stroke:DW_INK, fill:"#B0BAC6", lw:0.25}));
    P.text("WALL", X(-back + t / 2), Y(H + G.roofH + 80) + 1.5 * f, {size:Math.max(1.2, 1.8 * f), al:"c", color:DW_MUTE});
  }
  _dwEnRect(P, X(0), Y(0), D * s, H * s, {stroke:DW_INK, fill:"#F4F6F9", lw:0.5});
  if(G.base) _dwEnRect(P, X(0), Y(0), D * s, G.base * s, {stroke:DW_INK, fill:"#DDE3EA", lw:0.25});
  if(G.roof) _dwEnRect(P, X(-G.roofO), Y(H), (D + 2 * G.roofO) * s, G.roofH * s, {stroke:DW_INK, fill:"#E3E8EE", lw:0.5});
  // door at the front (right-hand side of this view), hidden rails dashed
  P.style({stroke:DW_INK, lw:0.25}); P.path([[X(D - 22), Y(G.base), X(D - 22), Y(H)]], false);
  if(G.T.u19){
    P.style({stroke:"#5F6E82", lw:0.18, dash:[1.6, 0.8]});
    const fr = D - 100, rr = G.rt === "open2" ? null : Math.max(120, Math.min(D - 160, 100));
    P.path([[X(fr), Y(G.uBot), X(fr), Y(G.uBot + G.uSpace)]], false);
    if(rr != null && D > 300) P.path([[X(rr), Y(G.uBot), X(rr), Y(G.uBot + G.uSpace)]], false);
  } else {
    P.style({stroke:"#5F6E82", lw:0.18, dash:[1.6, 0.8]});
    P.path([[X(25), Y(30), X(25), Y(H - 30)]], false);                 // mounting plate behind
  }
  P.text("FRONT", X(D) + 1.2 * f, Y(H * 0.5), {size:Math.max(1, 1.5 * f), rot:90, al:"c", color:DW_MUTE});
  // ventilation on the side panel: filter louvre low, fans high
  if(p.filter){
    const fw = G.rt === "box" ? 150 : 250, fx = (D - fw) / 2, fy = G.base + 60;
    if(fw < D - 30 && fy + fw < H * 0.5){
      _dwEnRect(P, X(fx), Y(fy), fw * s, fw * s, {stroke:DW_INK, fill:"#FFFFFF", lw:0.25});
      P.style({stroke:"#7A8899", lw:0.1});
      const L = []; for(let yy = fy + 12; yy < fy + fw - 6; yy += 14) L.push([X(fx + 10), Y(yy), X(fx + fw - 10), Y(yy)]);
      if(L.length) P.path(L, false);
    }
  }
  const n = G.out ? Math.max(0, Math.min(4, Math.round(Number(p.fans) || 0))) : 0;      // v342: an indoor cabinet has them in its roof
  if(n){
    const fs = G.rt === "box" ? 92 : 120, gap = 14, tw = n * fs + (n - 1) * gap;
    if(tw < D - 30){
      const fx0 = (D - tw) / 2, fy = H - fs - 60;
      for(let i = 0; i < n; i++){
        const fx = fx0 + i * (fs + gap);
        _dwEnRect(P, X(fx), Y(fy), fs * s, fs * s, {stroke:DW_INK, fill:"#FFFFFF", lw:0.25});
        P.style({stroke:DW_INK, lw:0.18}); P.circle(X(fx + fs / 2), Y(fy + fs / 2), fs * 0.45 * s);
        P.path([[X(fx + fs * 0.2), Y(fy + fs * 0.2), X(fx + fs * 0.8), Y(fy + fs * 0.8)], [X(fx + fs * 0.2), Y(fy + fs * 0.8), X(fx + fs * 0.8), Y(fy + fs * 0.2)]], false);
      }
    }
  }
}
function _dwEnTop(P, it, G, ox0, oy0, s, f){
  const X = v => ox0 + v * s, Y = v => oy0 + v * s, W = G.W, D = G.D;
  _dwEnRect(P, X(0), Y(0), W * s, D * s, {stroke:DW_INK, fill:"#F4F6F9", lw:0.5});
  P.style({stroke:DW_INK, lw:0.25}); P.path([[X(0), Y(22), X(W), Y(22)]], false);
  if(G.rt !== "open2" && G.rt !== "open4"){
    const cw = Math.min(200, W * 0.4), ch = Math.min(100, D * 0.15);
    _dwEnRect(P, X((W - cw) / 2), Y(D - ch - 40), cw * s, ch * s, {stroke:DW_INK, fill:"#FFFFFF", lw:0.25});
    P.text("CABLE ENTRY", X(W / 2), Y(D - ch / 2 - 40), {size:Math.max(0.8, Math.min(1.6 * f, ch * s * 0.4)), al:"c", va:"m", color:DW_MUTE});
  }
  P.text("FRONT", X(W / 2), Y(0) + 1 * f, {size:Math.max(1, 1.5 * f), al:"c", color:DW_MUTE});
}
// v384: how far the doors reach in front and behind when they stand open at a right angle, in mm; null while none is chosen
function _rkdSwing(it, G){ const D = rkdOf(it); if(!D || !D.set) return null; const a = q => !q || q.k === "none" ? 0 : q.two ? G.W / 2 : G.W, c = D.r && D.r.k === "cool" ? D.r.d : 0; return a(D.f) || a(D.r) ? {f:a(D.f), r:a(D.r) + c, c} : null; }
function _rkdTop(P, it, G, ox0, oy0, s, f){
  const D = rkdOf(it), W = G.W, X = v => ox0 + v * s, Y = v => oy0 + v * s;
  [[D.f, 0, -1], [D.r, G.D, 1]].forEach(([q, y0, dir]) => {
    if(!q || q.k === "none") return; if(q.k === "cool"){ _dwEnRect(P, X(0), Y(y0), W * s, q.d * s, {stroke:DW_INK, fill:"#DCEFF4", lw:0.35}); y0 += q.d; P.text("COOLING DOOR", X(W / 2), Y(y0 - q.d / 2), {size:Math.max(0.8, Math.min(1.5 * f, q.d * s * 0.5)), al:"c", va:"m", color:DW_MUTE}); }
    const leaf = (hx, sg, r) => { const t = 18, arc = []; _dwEnRect(P, X(Math.min(hx, hx + sg * t)), Y(dir < 0 ? y0 - r : y0), t * s, r * s, {stroke:DW_INK, fill:"#FFFFFF", lw:0.25}); for(let i = 0; i <= 12; i++){ const a = i / 12 * Math.PI / 2; arc.push(X(hx + sg * r * Math.sin(a)), Y(y0 + dir * r * Math.cos(a))); } P.style({stroke:DW_MUTE, lw:0.13, dash:[1.2, 0.8]}); P.path([arc], false); P.style({}); };
    if(q.two){ leaf(0, 1, W / 2); leaf(W, -1, W / 2); } else leaf(dir < 0 ? 0 : W, dir < 0 ? 1 : -1, W);
  });
}
function _dwEnBottom(P, it, G, ox0, oy0, s, f){
  const p = it.p || {}, X = v => ox0 + v * s, Y = v => oy0 + v * s, W = G.W, D = G.D;
  _dwEnRect(P, X(0), Y(0), W * s, D * s, {stroke:DW_INK, fill:"#F4F6F9", lw:0.5});
  const gx = 30, gy = 30, gw = W - 60, gd = D - 60;
  _dwEnRect(P, X(gx), Y(gy), gw * s, gd * s, {stroke:DW_INK, fill:"#FFFFFF", lw:0.25});
  P.style({stroke:DW_INK, lw:0.13});
  [[gx + 8, gy + 8], [gx + gw - 8, gy + 8], [gx + 8, gy + gd - 8], [gx + gw - 8, gy + gd - 8]].forEach(c => P.circle(X(c[0]), Y(c[1]), Math.max(0.25, 2.5 * s)));
  const n = Math.max(0, Math.min(40, Math.round(Number(p.gls) || 0))), Gd = (DW_EN_GL[p.gl] || [20])[0];
  if(n){
    const pitch = Gd * 1.9, perRow = Math.max(1, Math.floor((gw - 30) / pitch)), rows = Math.ceil(n / perRow);
    const used = Math.min(n, perRow);
    for(let i = 0; i < n; i++){
      const r = Math.floor(i / perRow), c = i % perRow, inRow = r === rows - 1 ? n - r * perRow : used;
      const cx = gx + gw / 2 + (c - (inRow - 1) / 2) * pitch, cy = gy + gd / 2 + ((rows - 1) / 2 - r) * pitch;
      if(cy < gy + Gd / 2 || cy > gy + gd - Gd / 2) continue;
      P.style({stroke:DW_INK, fill:"#E3E8EE", lw:0.18}); P.circle(X(cx), Y(cy), Gd * 0.5 * s);
      P.style({stroke:DW_INK, lw:0.1}); P.circle(X(cx), Y(cy), Gd * 0.28 * s);
    }
    P.text(`${n} × ${p.gl || "gland"}`, X(W / 2), Y(gy + gd) + 0.8 * f, {size:Math.max(1, 1.6 * f), al:"c", color:DW_MUTE});
  }
  P.text("FRONT", X(W / 2), Y(0) + 1 * f, {size:Math.max(1, 1.5 * f), al:"c", color:DW_MUTE});
}
// Dimensions of each view, drawn after it.
function _dwEnDims(P, it, v, k, ox, oy, s, f){
  const G = dwEnGeo(it), m = Math.round, o1 = 7 * f, o2 = 13 * f;
  const bx = ox + v.bx * s, by = oy + v.by * s;          // body origin on the sheet
  if(k === 0 || v.rear){      // v342: the rear view is an elevation too (it was dimensioned like the plan: the depth as its height)
    _dwEnDim(P, bx, oy, bx + G.W * s, oy, -o1, String(G.W), f);
    _dwEnDim(P, ox, by, ox, by + G.H * s, -o1, String(m(G.H)), f);
    if(G.roof) _dwEnDim(P, ox, by, ox, by + (G.H + G.roofH) * s, -o2, String(m(G.H + G.roofH)), f);
    if(G.T.u19) _dwEnDim(P, ox + v.w * s, by + G.uBot * s, ox + v.w * s, by + (G.uBot + G.uSpace) * s, o1 * 0.9, `${G.U} U = ${m(G.uSpace)}`, f);
    else { const PL = dwEnPlate(it); _dwEnDim(P, ox + v.w * s, by + PL.oy * s, ox + v.w * s, by + (PL.oy + PL.PH) * s, o1 * 0.9, String(m(PL.PH)), f); }
  } else if(k === 1){
    _dwEnDim(P, bx, oy, bx + G.D * s, oy, -o1, String(G.D), f);
    if(v.back > 0) _dwEnDim(P, bx - v.back * s, oy, bx + G.D * s, oy, -o2, String(m(v.back + G.D)), f);
    _dwEnDim(P, ox, by, ox, by + G.H * s, -o1, String(m(G.H)), f);
  } else {
    _dwEnDim(P, ox, oy, ox + G.W * s, oy, -o1, String(G.W), f);
    _dwEnDim(P, ox, by, ox, by + G.D * s, -o1, String(G.D), f);
    if(v.sw){ if(v.sw.f) _dwEnDim(P, ox, oy, ox, by, -o1, String(m(v.sw.f)), f); if(v.sw.r) _dwEnDim(P, ox, by + G.D * s, ox, by + (G.D + v.sw.r) * s, -o1, String(m(v.sw.r)), f); }      // v384: the room its doors take
  }
}
// Margins round a view on the sheet (dimensions left, below, right; name below).
function _dwEnMar(v, f){ return {l:(v.dimL >= 2 ? 17 : 11) * f, r:(v.dimR ? 12 : 3) * f, b:(v.back > 0 ? 17 : 11) * f + 6 * f, t:4 * f}; }
function _dwEnRowSize(V, s, f){
  let w = 0, h = 0;
  V.forEach(v => { const M = _dwEnMar(v, f); w += v.w * s + M.l + M.r; h = Math.max(h, v.h * s + M.b + M.t); });
  return {w:w + Math.max(0, V.length - 1) * 4 * f, h};
}
function _dwEnPickScale(V, aw, ah, f){
  for(const N of DW_EN_SCALES){ const S = _dwEnRowSize(V, 1 / N, f); if(S.w <= aw && S.h <= ah) return N; }
  return 0;
}
// Paint a row of views at 1:N, centred in the box (x, y, w, h).
function _dwEnPaintRow(P, it, V, N, x, y, w, h, f, letters, top, lab){
  const s = N ? 1 / N : (() => { const S1 = _dwEnRowSize(V, 1, 0); return Math.min(w / S1.w, h / S1.h) * 0.8; })();
  const S = _dwEnRowSize(V, s, f);
  let cx = x + Math.max(0, (w - S.w) / 2);
  const base = y + Math.max(0, top ? h - S.h : (h - S.h) / 2);
  V.forEach((v, k) => {
    const M = _dwEnMar(v, f), ox = cx + M.l, oy = base + M.b;
    v.paint(P, ox + v.bx * s, oy + v.by * s, s, f);
    P.style({}); _dwEnDims(P, it, v, k, ox, oy, s, f);
    const lb = lab || ((letters ? String.fromCharCode(65 + k) + "  " : "") + v.name);
    P.text(dwFitText(lb, v.w * s + M.l + M.r, 2.2 * f, true), ox + v.w * s / 2, base + 1.2 * f, {size:2.2 * f, bold:true, al:"c", color:DW_NAVY});
    cx += v.w * s + M.l + M.r + 4 * f;
  });
  return s;
}
// A titled table; long cells wrap to three lines. Returns its height.
function _dwEnCells(r, w, f, cols){
  const cw = cols || [0.42, 0.58], ts = 1.9 * f;
  return r.map((c, j) => dwWrap(String(c == null ? "" : c), w * cw[j] - 1.5 * f, ts, j === 0 && !cols, cols && j === r.length - 1 ? 1 : 3));
}
function _dwEnTable(P, x, yTop, w, title, rows, f, cols){
  const rh = 4.2 * f, lh = 2.5 * f, ts = 1.9 * f;
  let y = yTop;
  P.text(title, x, y - 3.2 * f, {size:2.4 * f, bold:true, color:DW_NAVY});
  y -= 5 * f;
  P.style({stroke:DW_LINE, lw:0.18}); P.path([[x, y, x + w, y]], false);
  const cw = cols || [0.42, 0.58];
  rows.forEach(r => {
    const L = _dwEnCells(r, w, f, cols), n = Math.max(1, ...L.map(l => l.length)), hh = rh + (n - 1) * lh;
    let cx = x;
    L.forEach((lines, j) => {
      const ww = w * cw[j], al = cols && j === r.length - 1 ? "r" : "l";
      lines.forEach((ln, k) => P.text(ln, al === "r" ? cx + ww - 0.8 * f : cx + 0.8 * f, y - rh + 1.3 * f - k * lh,
        {size:ts, bold:j === 0 && !cols, al, color:/NOT ENOUGH/.test(r[0]) ? "#C62828" : DW_INK}));
      cx += ww;
    });
    y -= hh;
    P.style({stroke:"#D5DCE4", lw:0.08}); P.path([[x, y, x + w, y]], false);
  });
  return yTop - y + 2 * f;
}
function _dwEnTabH(t, w, f){
  return 5 * f + 2 * f + t.r.reduce((a, r) => a + 4.2 * f + (Math.max(1, ..._dwEnCells(r, w, f, t.cols).map(l => l.length)) - 1) * 2.5 * f, 0);
}
function _dwEnTables(it){
  const T = [{t:"SPECIFICATION", r:dwEnSpecRows(it)}];
  const H = dwEnHeatRows(it); if(H) T.push({t:"HEAT CHECK", r:H});
  const B = dwEnBomRows(it).map((r, i) => [i + 1 + ". " + r[0] + (r[1] ? " — " + r[1] : ""), r[2]]);
  T.push({t:"BILL OF MATERIALS", r:B, cols:[0.86, 0.14]});
  return T;
}
// What dwComposeExtra needs for a rack/box page: the title block's scale and
// a painter for the drawing area.
function dwEnPlan(d, chunk, G){
  const f = G.f, A = G.area, R = {x:A.x + 4, y:A.y + 10 * f, w:A.w - 8, h:A.h - 7 - 19 * f};
  if(chunk.length === 1){
    const it = chunk[0], V = dwEnViews(it, d, false), T = _dwEnTables(it);
    // a: tables in a column on the right; b: tables side by side underneath
    const tw = Math.max(70 * f, Math.min(115 * f, R.w * 0.36)), twB = (R.w - (T.length - 1) * 5 * f) / T.length;
    const heights = T.map(t => _dwEnTabH(t, tw, f)), heightsB = T.map(t => _dwEnTabH(t, twB, f));
    const fitA = heights.reduce((a, b) => a + b + 4 * f, 0) <= R.h, nA = fitA ? _dwEnPickScale(V, R.w - tw - 6 * f, R.h, f) : 0;
    const thB = Math.max(...heightsB), nB = thB < R.h * 0.6 ? _dwEnPickScale(V, R.w, R.h - thB - 6 * f, f) : 0;
    const useA = nA && (!nB || nA <= nB), N = useA ? nA : nB;
    // ISO 128 detail view: the front view again at a larger standard scale
    // when the main views leave the lower part of the page empty
    let DT = null;
    const DL = String.fromCharCode(65 + V.length);      // v342: the letter after the last view (a rear view takes C)
    if(useA && N){
      const dw = R.w - tw - 6 * f, dh = R.h - _dwEnRowSize(V, 1 / N, f).h - 4 * f;
      const nD = dh > 40 * f ? _dwEnPickScale([V[0]], dw, dh, f) : 0;
      if(nD && nD < N) DT = {n:nD, w:dw, h:dh};
    }
    return {title:"Rack & enclosure detail", scaleText:N ? "1 : " + N : "NOT TO SCALE", paint:(P) => {
      const s = useA ? _dwEnPaintRow(P, it, V, N, R.x, R.y, R.w - tw - 6 * f, R.h, f, true, true) : _dwEnPaintRow(P, it, V, N, R.x, R.y + thB + 6 * f, R.w, R.h - thB - 6 * f, f, true, true);
      P.text(dwFitText(`${it.tag || "Rack"} — ${dwEnType(it) === "box" ? "enclosure" : "rack"} ${dwEnSizeText(it)}`, R.w * 0.6, 3.2 * f, true), R.x, A.y + A.h - 7 - 5.5 * f, {size:3.2 * f, bold:true, color:DW_INK});
      if(useA){ let y = R.y + R.h; T.forEach((t, i) => { y -= _dwEnTable(P, R.x + R.w - tw, y, tw, t.t, t.r, f, t.cols) + 4 * f; }); }
      else { const n = T.length, w = (R.w - (n - 1) * 5 * f) / n; T.forEach((t, i) => _dwEnTable(P, R.x + i * (w + 5 * f), R.y + thB, w, t.t, t.r, f, t.cols)); }
      if(DT) _dwEnPaintRow(P, it, [V[0]], DT.n, R.x, R.y, DT.w, DT.h, f, false, false, `${DL}  DETAIL — ${dwEnIsBox(it) ? "MOUNTING PLATE" : "FRONT ELEVATION"} (1 : ${DT.n})`);
      const G2 = dwEnGeo(it);
      const notes = ["Dimensions in mm (ISO 129-1)", "General tolerances ISO 2768-mK", N ? "Scale 1 : " + N + (DT ? `, detail ${DL} 1 : ` + DT.n : "") + " (ISO 5455)" : "Not to scale", "Views labelled (ISO 128-30)", "Line widths ISO 128-20"].concat(G2.warn.map(w => "⚠ " + w));
      P.text(dwFitText(notes.join(" · "), A.w - 8, 1.7 * f, false), R.x, A.y + 2.5 * f, {size:1.7 * f, color:G2.warn.length ? "#C62828" : DW_MUTE});
      return s;
    }};
  }
  // four to a page: each with front and side views at its own scale
  return {title:"Racks & enclosures", scaleText:"AS SHOWN", paint:(P) => {
    const cw = R.w / 2, ch = R.h / 2;
    chunk.forEach((it, i) => {
      const cx = R.x + (i % 2) * cw, cy = R.y + (1 - Math.floor(i / 2)) * ch, V = dwEnViews(it, d, true);
      const spec = dwEnSpecRows(it).filter(r => /^(External size.*|Protection|Mounting|Usable height|(Front |Rear )?[Dd]oor)$/.test(r[0])).map(r => r[0] + ": " + r[1]);
      const lh = 3 * f, top = cy + ch - 2 * f;
      P.style({stroke:"#D5DCE4", lw:0.1}); P.path([[cx + 1, cy + 1, cx + cw - 1, cy + 1, cx + cw - 1, cy + ch - 1, cx + 1, cy + ch - 1]], true);
      P.text(dwFitText(`${it.tag || "Rack"} — ${DW_EN_TYPES[dwEnType(it)].lb}`, cw - 6 * f, 2.8 * f, true), cx + 3 * f, top - 3 * f, {size:2.8 * f, bold:true, color:DW_NAVY});
      spec.forEach((s2, j) => P.text(dwFitText(s2, cw - 6 * f, 1.8 * f, false), cx + 3 * f, cy + 3 * f + (spec.length - 1 - j) * lh, {size:1.8 * f, color:DW_INK}));
      const vy = cy + 4 * f + spec.length * lh, vh = top - 6 * f - vy;
      const N = _dwEnPickScale(V, cw - 4 * f, vh, f);
      _dwEnPaintRow(P, it, V, N, cx + 2 * f, vy, cw - 4 * f, vh, f, false);
      P.text(N ? "1 : " + N : "NTS", cx + cw - 3 * f, top - 3 * f, {size:2.2 * f, bold:true, al:"r", color:DW_INK});
    });
    P.text("Dimensions in mm (ISO 129-1) · each detail at the scale shown (ISO 5455) · general tolerances ISO 2768-mK", R.x, A.y + 2.5 * f, {size:1.7 * f, color:DW_MUTE});
  }};
}
// Preview in the app (the box layout sheet and the rack elevation sheet).
function dwEnDetailSVG(it, d, opt){
  const P = new DwSvg(), V = dwEnViews(it, d, !!(opt && opt.compact));
  const f = 0.9, S1 = _dwEnRowSize(V, 1 / 10, f), W = Math.max(120, S1.w + 8), H = Math.max(70, S1.h + 8);
  P.page(W, H);
  _dwEnPaintRow(P, it, V, 10, 2, 2, W - 4, H - 4, f, false);
  return P.end({px:(opt && opt.w) || 340, cls:"dw-prev"});
}

// ════════════════════════════════════════════════════════════════════════════
//  EDITOR
// ════════════════════════════════════════════════════════════════════════════
function _dwEnNum(f, v, ph, extra){
  const ro = !_dwE.canEdit;
  return `<input type="number" inputmode="decimal" step="any" value="${_dwEsc(v == null ? "" : v)}"${ph ? ` placeholder="${_dwEsc(ph)}"` : ""} ${ro ? "disabled" : `onchange="dwSetP(${jsArg(f)},this.value,1,1)"`} ${extra || ""}>`;
}
// The Rack section of the properties panel (replaces the pre-v309 one).
function dwEnRackSecHTML(it){
  const p = it.p || {}, G = dwEnGeo(it), rt = G.rt, T = G.T;
  const used = typeof dwRkSpace === "function" ? dwRkSpace(it).used : (p.eq || []).reduce((a, q) => a + (Number(q.h) || 0), 0), w = (p.eq || []).reduce((a, q) => a + (Number(q.w) || 0), 0);
  const sizes = DW_EN_SIZES[rt] || [];
  const cur = T.u19 ? `${G.W}x${G.D}` : `${G.W}x${Math.round(G.H)}x${G.D}`;
  const sizeOpts = [["", "Choose…"]].concat(sizes.map(s => [s.join("x"), s.join(" × ")]));
  const parts = [];
  parts.push(`<div class="dw-grid2">${_dwFld("Type", _dwSel("p.rt", rt, Object.keys(DW_EN_TYPES).map(k => [k, DW_EN_TYPES[k].lb]), true))}
    ${_dwFld(T.u19 ? "Usual sizes (W × D)" : "Usual sizes (W × H × D)", _dwSel("p.esize", sizes.some(s => s.join("x") === cur) ? cur : "", sizeOpts, true))}</div>`);
  parts.push(`<div class="dw-grid2">${T.u19 ? _dwFld("Height (U)", _dwEnNum("p.u", G.U, "", `min="1" max="60"`)) : _dwFld("Height (mm)", _dwEnNum("p.hmm", p.hmm, String(T.def.hmm)))}
    ${_dwFld("Width (mm)", _dwEnNum("p.w", p.w, String(T.def.w)))}</div>
    <div class="dw-grid2">${_dwFld("Depth (mm)", _dwEnNum("p.d", p.d, String(T.def.d)))}
    ${T.u19 ? _dwFld("External height (mm)", _dwEnNum("p.hmm", p.hmm, String(Math.round(G.U * 44.45 + DW_EN_HADD[rt])))) : _dwFld("Model / part no.", _dwInp("p.model", p.model, "text"))}</div>`);
  if(G.out){
    parts.push(`<div class="dw-sh">Outdoor</div>
    <div class="dw-grid2">${_dwFld("Protection (IEC 60529)", _dwSel("p.ipr", p.ipr || "", [["", "—"]].concat(DW_EN_IP.map(v => [v, v]))))}
      ${_dwFld("Impact (IEC 62262)", _dwSel("p.ik", p.ik || "", [["", "—"]].concat(DW_EN_IK.map(v => [v, v]))))}</div>
    <div class="dw-grid2">${_dwFld("Material", _dwSel("p.mat", p.mat || "", [["", "—"]].concat(Object.keys(DW_EN_MAT).map(k => [k, DW_EN_MAT[k][0]]))))}
      ${_dwFld("Sheet thickness (mm)", _dwEnNum("p.th", p.th, "1.2"))}</div>
    <div class="dw-grid2">${_dwFld("Mounting", _dwSel("p.mount", G.mount, Object.keys(DW_EN_MOUNT).filter(k => k !== "floor").map(k => [k, DW_EN_MOUNT[k]]), true))}
      ${G.mount === "pole" || G.mount === "fence" ? _dwFld(G.mount === "pole" ? "Pole Ø (mm)" : "Post size (mm)", _dwEnNum("p.pole", p.pole, String(G.poleD))) : _dwFld("Finish / RAL", _dwInp("p.ral", p.ral, "text", `placeholder="RAL 7035"`))}</div>
    <div class="dw-grid2">${_dwFld("Lock", _dwSel("p.lock", p.lock || "", [["", "—"]].concat(Object.keys(DW_EN_LOCK).map(k => [k, DW_EN_LOCK[k]]))))}
      ${_dwFld("Cable glands", _dwSel("p.gl", p.gl || "", [["", "—"]].concat(Object.keys(DW_EN_GL).map(k => [k, `${k} (${DW_EN_GL[k][1]} mm)`])), true))}</div>
    <div class="dw-grid2">${_dwFld("Number of glands", _dwEnNum("p.gls", p.gls, "4"))}
      ${_dwFld("Fans", _dwEnNum("p.fans", p.fans, "0"))}</div>
    <div class="dw-grid2">${_dwFld("Airflow per fan (m³/h)", _dwEnNum("p.fanm3", p.fanm3, "50"))}
      ${_dwFld("Air conditioner (W)", _dwEnNum("p.ac", p.ac, "0"))}</div>
    <div class="dw-grid2">${_dwFld("Outside max (°C)", _dwEnNum("p.tamb", p.tamb, "50"))}
      ${_dwFld("Inside max (°C)", _dwEnNum("p.tmax", p.tmax, rt === "box" ? "60" : "45"))}</div>
    <div class="dw-tgs">${_dwChkF("p.roof", p.roof, "Rain canopy")}${_dwChkF("p.thermo", p.thermo, "Thermostat")}${_dwChkF("p.filter", p.filter, "Filter louvre")}${_dwChkF("p.heater", p.heater, "Heater")}${_dwChkF("p.sun", p.sun !== false, "In the sun")}</div>`);
  }
  if(RKD_T[rt]) parts.push(rkdSecHTML(it));      // v384
  // v342: the heat check of an indoor cabinet said "no fan is fitted" with no place to enter one
  if(rt === "floor" || rt === "wall"){
    parts.push(`<div class="dw-sh">Cooling</div>
    <div class="dw-grid2">${_dwFld("Fans", _dwEnNum("p.fans", p.fans, "0"))}
      ${_dwFld("Airflow per fan (m³/h)", _dwEnNum("p.fanm3", p.fanm3, "160"))}</div>
    <div class="dw-grid2">${_dwFld("Room max (°C)", _dwEnNum("p.tamb", p.tamb, "25"))}
      ${_dwFld("Inside max (°C)", _dwEnNum("p.tmax", p.tmax, "35"))}</div>
    <div class="dw-grid2">${_dwFld("Air conditioner (W)", _dwEnNum("p.ac", p.ac, "0"))}</div>`);
  }
  if(G.out && G.mount === "pole" && typeof dwPoBoxFld === "function") parts.push(dwPoBoxFld(it));      // v310: on a drawn pole
  const R = dwEnHeat(it);
  const heat = R ? `<div class="dw-note"${R.res === "ok" ? "" : ` style="color:var(--danger)"`}>Heat: ${_dwEsc(R.msg)}</div>` : "";
  const warn = G.warn.length ? `<div class="dw-note" style="color:var(--danger)">⚠ ${_dwEsc(G.warn.join("; "))}</div>` : "";
  const note = T.u19 ? `<div class="dw-note">${used} of ${G.U} U used · ${w ? w.toLocaleString("en-GB") + " W" : "no power entered"}</div>`
    : `<div class="dw-note">${((p.pl || []).length)} device${(p.pl || []).length === 1 ? "" : "s"} on the mounting plate</div>`;
  const btn = T.u19 ? `<button type="button" class="btn btn-sm btn-secondary" onclick="dwRackOpen(${jsArg(it.id)})">▤ Rack elevation</button>`
    : `<button type="button" class="btn btn-sm btn-secondary" onclick="dwEnBoxOpen(${jsArg(it.id)})">▦ Box layout</button>`;
  return `<div class="dw-sec"><div class="dw-sh">${rt === "box" ? "Enclosure" : "Rack"}</div>${parts.join("")}${note}${warn}${heat}${btn}</div>`;
}
// Called by dwSetP after a field changes, for what depends on it.
function dwEnOnSet(f, obj, val){
  const p = obj && obj.p; if(!p || !(dwKind(obj.k) || {}).rack) return;      // v310: racks only (a camera's p.pole is a pole id)
  if(f === "p.rt"){
    const T = DW_EN_TYPES[val]; if(!T){ delete p.rt; return; }
    delete p.hmm;
    if(T.u19) p.u = T.def.u; else { p.hmm = T.def.hmm; delete p.u; }
    p.w = T.def.w; p.d = T.def.d;
    if(!T.u19 && !Array.isArray(p.pl)) p.pl = [];
    // v347: the units of a rack made a box step aside, and come back with a 19" type: a box has no U, but they stayed
    // on its load, its budget sheet and its labels
    if(!T.u19 && (p.eq || []).length){ p.eqx = p.eq; p.eq = []; }
    else if(T.u19 && p.eqx){ if(!(p.eq || []).length) p.eq = p.eqx; delete p.eqx; }
    const O = DW_EN_OUTDEF[val];
    if(O) Object.keys(O).forEach(k => { p[k] = O[k]; });
    else if(val === "wall") p.mount = "wall";
    else if(p.mount && p.mount !== "wall") delete p.mount;
    if(!T.out){ ["ipr", "ik", "roof", "fans", "fanm3", "thermo", "filter", "heater", "gl", "gls", "lock", "tamb", "tmax", "sun", "ac", "pole"].forEach(k => delete p[k]); if(val !== "wall") delete p.mount; }
    toast(O ? "Size and outdoor details set to the usual ones for this type — change them below" : "Size set to the usual one for this type — change it below");
  }
  if(f === "p.rt" || /^p\.dr/.test(f)) rkdTidy(p, f.slice(2));      // v384
  if(f === "p.esize"){
    const m = String(val || "").split("x").map(Number); delete p.esize;
    if(m.length === 2 && m.every(v => v > 0)){ p.w = m[0]; p.d = m[1]; delete p.hmm; }
    else if(m.length === 3 && m.every(v => v > 0)){ p.w = m[0]; p.hmm = m[1]; p.d = m[2]; }
  }
  if(f === "p.u" && p.u != null) p.u = Math.max(1, Math.min(60, Math.round(Number(p.u)) || 42));
  ["p.w", "p.d", "p.hmm", "p.pole"].forEach(k => { if(f === k){ const key = k.slice(2); if(p[key] != null){ const n = Number(p[key]); if(!(n >= 20 && n <= 5000)){ delete p[key]; toast("Enter a size between 20 and 5000 mm"); } else p[key] = Math.round(n); } } });
  // v342: a box taken off its pole mounting (or made another type) leaves the drawn pole
  if((f === "p.mount" || f === "p.rt") && p.onpole && dwEnGeo(obj).mount !== "pole"){ delete p.onpole; delete p.bh; delete p.pole; }
  if(f === "p.fans" && p.fans != null) p.fans = Math.max(0, Math.min(8, Math.round(Number(p.fans)) || 0));
  if(f === "p.gls" && p.gls != null) p.gls = Math.max(0, Math.min(40, Math.round(Number(p.gls)) || 0));
}
// ── Box layout sheet: the devices on the mounting plate ─────────────────────
window.dwEnBoxOpen = function(id){
  const E = _dwE, it = E && E.d.items.find(x => x.id === id); if(!it) return;
  E.boxId = id;
  const d = E.d, boxes = d.items.filter(x => dwKind(x.k) && dwKind(x.k).rack && dwEnIsBox(x)), ed = E.canEdit;
  dwSheet(`${dwSheetHead("Box layout", `${it.tag || "Box"} · ${dwEnSizeText(it)}`)}
  <div class="dw-body dw-rack">
    ${boxes.length > 1 ? `<select onchange="dwEnBoxOpen(this.value)">${boxes.map(r => `<option value="${_dwEsc(r.id)}" ${r.id === id ? "selected" : ""}>${_dwEsc(r.tag)}</option>`).join("")}</select>` : ""}
    <div class="dw-rack-w"><div class="dw-rack-v" id="dwEnV"></div>
    <div class="dw-rack-l"><div id="dwEnSum" class="dw-note"></div>
      <div id="dwEnRows"></div>
      ${ed ? `<button type="button" class="btn btn-sm btn-secondary" onclick="dwEnBoxAdd()">+ Add device</button>
      <button type="button" class="btn btn-sm btn-secondary" onclick="dwEnBoxKit()">+ Typical ELV set</button>` : ""}
      <div class="dw-note">Row 1 is the top DIN rail. Devices fill each rail from the left; one in red does not fit.</div>
    </div></div>
  </div>`, {wide:true});
  dwEnBoxPaint();
};
function dwEnBoxPaint(){
  const E = _dwE, it = E && E.d.items.find(x => x.id === E.boxId); if(!it) return;
  const p = it.p || {}, pl = p.pl || [], ed = E.canEdit, PL = dwEnPlate(it), R = dwEnHeat(it);
  const v = document.getElementById("dwEnV");
  if(v) v.innerHTML = dwEnDetailSVG(it, E.d, {w:320, compact:true});
  const sum = document.getElementById("dwEnSum");
  if(sum) sum.innerHTML = `Plate ${Math.round(PL.PW)} × ${Math.round(PL.PH)} mm · ${PL.rails.length} DIN rail${PL.rails.length === 1 ? "" : "s"}`
    + (PL.over ? ` · <b style="color:var(--danger)">⚠ ${PL.over} device${PL.over === 1 ? "" : "s"} do not fit</b>` : "")
    + (R ? `<br>${R.res === "ok" ? "" : `<b style="color:var(--danger)">`}Heat: ${_dwEsc(R.msg)}${R.res === "ok" ? "" : "</b>"}` : "");
  const rows = document.getElementById("dwEnRows");
  if(rows) rows.innerHTML = pl.map((q, i) => {
    const C = DW_EN_PL[q.t] || DW_EN_PL.other, dv = PL.devs[i];
    return `<div class="dw-eq${dv && dv.bad ? " bad" : ""}">
    <div class="dw-eq-a"><label>Rail<input type="number" min="1" max="8" value="${_dwEsc(q.row || 1)}" ${ed ? `onchange="dwEnBoxSet(${i},'row',this.value,1)"` : "disabled"}></label>
      <label>Width mm<input type="number" min="9" max="600" value="${_dwEsc(q.dw == null ? "" : q.dw)}" placeholder="${C.w}" ${ed ? `onchange="dwEnBoxSet(${i},'dw',this.value,1)"` : "disabled"}></label>
      <label>Heat W<input type="number" min="0" value="${_dwEsc(q.hw == null ? "" : q.hw)}" placeholder="${C.W}" ${ed ? `onchange="dwEnBoxSet(${i},'hw',this.value,1)"` : "disabled"}></label></div>
    <div class="dw-eq-b"><input placeholder="Name" value="${_dwEsc(q.n || "")}" ${ed ? `onchange="dwEnBoxSet(${i},'n',this.value)"` : "disabled"}>
      <select ${ed ? `onchange="dwEnBoxSet(${i},'t',this.value)"` : "disabled"}>${Object.keys(DW_EN_PL).map(k => `<option value="${k}" ${k === q.t ? "selected" : ""}>${_dwEsc(DW_EN_PL[k].lb)}</option>`).join("")}</select>
      <input placeholder="Model" value="${_dwEsc(q.m || "")}" ${ed ? `onchange="dwEnBoxSet(${i},'m',this.value)"` : "disabled"}>
      ${ed ? `<button type="button" class="dw-x sm" aria-label="Remove" onclick="dwEnBoxDel(${i})">✕</button>` : ""}</div></div>`;
  }).join("") || `<div class="dw-note">No devices yet.</div>`;
}
window.dwEnBoxAdd = function(t){
  const E = _dwE, it = E && E.d.items.find(x => x.id === E.boxId); if(!it || !E.canEdit) return;
  dwEdBegin();
  const p = it.p = it.p || {}, pl = p.pl = Array.isArray(p.pl) ? p.pl : [];
  const last = pl.length ? Number(pl[pl.length - 1].row) || 1 : 1;
  pl.push({id:dwId("pl"), t:DW_EN_PL[t] ? t : "psu", n:"", m:"", row:last});
  dwEdChanged({noRender:true}); dwEnBoxPaint();
};
window.dwEnBoxKit = function(){
  const E = _dwE, it = E && E.d.items.find(x => x.id === E.boxId); if(!it || !E.canEdit) return;
  dwEdBegin();
  const p = it.p = it.p || {}, pl = p.pl = Array.isArray(p.pl) ? p.pl : [];
  const row1 = pl.length ? Math.max(...pl.map(q => Number(q.row) || 1)) + 1 : 1;
  [["mcb", 1, "Main"], ["mcb", 1, "Devices"], ["spd", 1, ""], ["psu", 1, ""], ["term", 1, ""], ["sw", 2, ""], ["mc", 2, ""], ["odf", 2, ""]]
    .forEach(k => pl.push({id:dwId("pl"), t:k[0], n:k[2], m:"", row:Math.min(8, row1 + k[1] - 1)}));
  dwEdChanged({noRender:true}); dwEnBoxPaint();
};
window.dwEnBoxSet = function(i, k, v, num){
  const E = _dwE, it = E && E.d.items.find(x => x.id === E.boxId); if(!it || !E.canEdit || !it.p || !it.p.pl || !it.p.pl[i]) return;
  dwEdBegin();
  const q = it.p.pl[i];
  if(num){ const s = String(v).trim(), n = parseFloat(s.replace(",", ".")); if(s === "" || !isFinite(n)) delete q[k]; else q[k] = k === "row" ? Math.max(1, Math.min(8, Math.round(n))) : Math.max(0, n); }
  else { const s = String(v || "").trim(); if(s) q[k] = s; else delete q[k]; }
  dwEdChanged({noRender:true}); dwEnBoxPaint();
};
window.dwEnBoxDel = function(i){
  const E = _dwE, it = E && E.d.items.find(x => x.id === E.boxId); if(!it || !E.canEdit || !it.p || !it.p.pl) return;
  dwEdBegin(); it.p.pl.splice(i, 1);
  dwEdChanged({noRender:true}); dwEnBoxPaint();
};

// ════════════════════════════════════════════════════════════════════════════
//  3D — an outdoor box with its canopy, on a pole, a wall or a stand
// ════════════════════════════════════════════════════════════════════════════
// The bottom and the top (m) in 3D of a box, or of a cabinet on the wall (as 34 hangs it); null for what stands on the floor.
function dwEnZ(it){
  const G = dwEnGeo(it), p = it.p || {}, H = G.rt === "wall" ? (Number(p.u) || 42) * 0.0445 + 0.2 : G.H / 1000;
  const z = G.rt === "wall" ? Math.max(0.3, _dwEnN(p.bh, 1.6) - H / 2) : G.rt !== "box" ? null : p.onpole ? Math.max(0.2, _dwEnN(p.bh, 1.2) - H / 2) : G.mount === "ground" ? 0.6 : 1.2;     // v310: on a drawn pole
  return z == null ? null : [z, z + H];
}
function _dw3EnBox(K, it){
  const g = new THREE.Group(), G = dwEnGeo(it), W = G.W / 1000, H = G.H / 1000, D = G.D / 1000;
  const onp = !!(it.p && it.p.onpole), zb = dwEnZ(it)[0], body = "#C9CED4";
  K.box(g, 0, 0, zb, D, W, H, body);
  K.box(g, D / 2 + 0.002, 0, zb + 0.02, 0.004, W - 0.04, H - 0.04, "#BCC2C9");     // door
  K.box(g, D / 2 + 0.008, W / 2 - 0.04, zb + H / 2 - 0.02, 0.012, 0.02, 0.04, "#2E3338");   // lock
  if(G.roof) K.box(g, 0.0, 0, zb + H, D + 0.04, W + 0.04, 0.05, "#B4BAC2");
  if(G.mount === "pole" || G.mount === "fence"){
    const r = G.poleD / 2000, px = -D / 2 - 0.06 - r;
    if(G.mount === "pole"){ if(!onp) K.cyl(g, px, 0, 0, r, zb + H + 0.5, "#9AA3AD", "z"); } else K.box(g, px, 0, 0, r * 2, r * 2, zb + H + 0.5, "#9AA3AD");
    [0.2, 0.8].forEach(t => K.box(g, -D / 2 - 0.03, 0, zb + H * t - 0.02, 0.06, 0.08, 0.04, "#7A8590"));
  } else if(G.mount === "ground"){
    [-1, 1].forEach(sx => [-1, 1].forEach(sy => K.box(g, sx * (D / 2 - 0.03), sy * (W / 2 - 0.03), 0, 0.04, 0.04, zb, "#5F6770")));
  } else {
    [0.15, 0.85].forEach(t => K.box(g, -D / 2 - 0.015, 0, zb + H * t - 0.015, 0.03, W * 0.8, 0.03, "#7A8590"));
  }
  return g;
}
