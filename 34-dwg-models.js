// ════════════════════════════════════════════════════════════════════════════
//  34-dwg-models.js — real-size equipment for the drawings (v297)
//
//  Loads after 27–33. It gives the big equipment a real size:
//    • a catalogue of typical sizes (generators and transformers by kVA, UPS,
//      boards, cooling, gas cylinders, turnstiles, barriers);
//    • on a scaled plan the item is drawn at its true footprint, with its
//      maintenance clearance dashed around it (own DXF layer, *-CLR);
//    • sizes and weights in the properties, the BOQ and the device schedule;
//    • detailed 3D models drawn in code: canopy generators with louvres and
//      exhaust, transformers with fins and bushings, UPS and board sections,
//      racks with glass doors, equipment and PDUs, cooling units, cameras on
//      brackets, readers, turnstiles and barriers.
//  The sizes are typical, for planning: the maker's data sheet decides.
//
//  Item fields (it.p): sz  — option id, "" = auto (from the rating),
//                           "c" = custom, "sym" = symbol only
//                      mw, md, mh, kg — custom width / depth / height (mm), kg
//                      noclr — hide the clearance
//  Local axes, as for racks: x = depth (front at +x), y = width, z = up.
// ════════════════════════════════════════════════════════════════════════════

// D = along local x (front at +x), W = along local y, H = height, mm.
// clr = maintenance clearance [front, back, sides] in mm.
// len: the long side is the length (written L × W × H), otherwise W × D × H.
// wall: hung on a wall — a symbol on the plan, a box at its height in 3D.
const DW_MODEL = {
  pw_gen:{st:"gen", len:1, by:"kva", def:"g100", clr:[1500, 1000, 1000], ops:[
    {id:"g20",   lb:"20 kVA",   kva:20,   D:1800,  W:950,  H:1300, kg:750},
    {id:"g50",   lb:"50 kVA",   kva:50,   D:2400,  W:1100, H:1500, kg:1300},
    {id:"g100",  lb:"100 kVA",  kva:100,  D:3000,  W:1150, H:1750, kg:2000},
    {id:"g200",  lb:"200 kVA",  kva:200,  D:3800,  W:1300, H:2000, kg:3200},
    {id:"g500",  lb:"500 kVA",  kva:500,  D:5500,  W:1800, H:2500, kg:6500},
    {id:"g1000", lb:"1000 kVA", kva:1000, D:7000,  W:2300, H:2900, kg:11000},
    {id:"g2000", lb:"2000 kVA (container)", kva:2000, D:12200, W:2440, H:2900, kg:25000}]},
  pw_tx:{st:"tx", len:1, by:"kva", def:"t630", clr:[1000, 1000, 1000], ops:[
    {id:"t250",  lb:"250 kVA",  kva:250,  D:1400, W:900,  H:1500, kg:1200},
    {id:"t500",  lb:"500 kVA",  kva:500,  D:1650, W:1000, H:1650, kg:1900},
    {id:"t630",  lb:"630 kVA",  kva:630,  D:1750, W:1050, H:1700, kg:2200},
    {id:"t1000", lb:"1000 kVA", kva:1000, D:1950, W:1200, H:1850, kg:3000},
    {id:"t1600", lb:"1600 kVA", kva:1600, D:2150, W:1350, H:2050, kg:4200}]},
  dc_ups:{st:"ups", by:"kva", def:"u40", clr:[1000, 500, 0], ops:[
    {id:"u10",  lb:"10 kVA tower",  kva:10,  W:350,  D:800, H:900,  kg:110},
    {id:"u20",  lb:"20 kVA tower",  kva:20,  W:350,  D:800, H:900,  kg:160},
    {id:"u40",  lb:"40 kVA",        kva:40,  W:600,  D:900, H:1900, kg:400},
    {id:"u100", lb:"100 kVA",       kva:100, W:800,  D:900, H:1900, kg:700},
    {id:"u200", lb:"200 kVA",       kva:200, W:1200, D:900, H:1900, kg:1200},
    {id:"u400", lb:"400 kVA",       kva:400, W:2000, D:900, H:1900, kg:2400}]},
  pw_mdb:{st:"panel", def:"s2", clr:[1000, 0, 0], ops:[1, 2, 3, 4, 5].map(n =>
    ({id:"s" + n, lb:n + " section" + (n > 1 ? "s" : "") + " (" + n * 800 + " mm)", W:n * 800, D:600, H:2200, kg:300 * n}))},
  pw_smdb:{st:"panel", def:"a800", clr:[1000, 0, 0], ops:[
    {id:"a600",  lb:"600 mm wide",  W:600,  D:400, H:2000, kg:150},
    {id:"a800",  lb:"800 mm wide",  W:800,  D:400, H:2000, kg:180},
    {id:"a1200", lb:"1200 mm wide", W:1200, D:400, H:2000, kg:260}]},
  pw_mcc:{st:"panel", def:"m1", clr:[1000, 0, 0], ops:[
    {id:"m1", lb:"1 section (800 mm)",  W:800,  D:600, H:2000, kg:250},
    {id:"m2", lb:"2 sections (1600 mm)", W:1600, D:600, H:2000, kg:480},
    {id:"m3", lb:"3 sections (2400 mm)", W:2400, D:600, H:2000, kg:700}]},
  pw_ats:{st:"panel", def:"f800", clr:[1000, 0, 0], ops:[
    {id:"w600", lb:"Wall cabinet 600 × 800", W:600, D:300, H:800, kg:60, wall:1},
    {id:"f800", lb:"Floor cabinet 800 mm",  W:800, D:600, H:2000, kg:250}]},
  pw_db:{st:"db", def:"w24", clr:[1000, 0, 0], ops:[
    {id:"w12", lb:"12-way", W:350, D:100, H:450, kg:8,  wall:1},
    {id:"w24", lb:"24-way", W:450, D:120, H:650, kg:14, wall:1},
    {id:"w36", lb:"36-way", W:450, D:120, H:850, kg:19, wall:1},
    {id:"f48", lb:"Floor-standing, 48-way", W:600, D:250, H:1600, kg:60}]},
  dc_pdu:{st:"panel", dark:1, def:"p600", clr:[1000, 0, 0], ops:[
    {id:"p600", lb:"600 × 800 cabinet", W:600, D:800, H:2000, kg:300},
    {id:"p800", lb:"800 × 900 cabinet", W:800, D:900, H:2000, kg:420}]},
  dc_sts:{st:"panel", dark:1, def:"x600", clr:[1000, 0, 0], ops:[
    {id:"x600", lb:"600 × 800 cabinet", W:600, D:800, H:2000, kg:250}]},
  dc_crac:{st:"crac", by:"kw", def:"ir600", clr:[1200, 1000, 0], ops:[
    {id:"ir300",  lb:"In-row 300 mm (≈ 20 kW)",     kw:20, W:300,  D:1200, H:2000, kg:250, row:1},
    {id:"ir600",  lb:"In-row 600 mm (≈ 40 kW)",     kw:40, W:600,  D:1200, H:2000, kg:380, row:1},
    {id:"pm1750", lb:"Perimeter 1750 mm (≈ 50 kW)", kw:50, W:1750, D:900,  H:1950, kg:550, clr:[1000, 0, 600]},
    {id:"pm2550", lb:"Perimeter 2550 mm (≈ 90 kW)", kw:90, W:2550, D:900,  H:1950, kg:800, clr:[1000, 0, 600]}]},
  dc_fm200:{st:"cyl", round:1, def:"c120", ops:[
    {id:"c80",  lb:"80 L cylinder",  W:350, D:350, H:1100, kg:130},
    {id:"c120", lb:"120 L cylinder", W:400, D:400, H:1500, kg:190},
    {id:"c180", lb:"180 L cylinder", W:400, D:400, H:1900, kg:270}]},
  acs_turn:{st:"turn", len:1, def:"tri", ops:[
    {id:"tri", lb:"Tripod turnstile",      D:1200, W:280,  H:1000, kg:60,  v:"tri"},
    {id:"sg",  lb:"Speed gate, one lane",  D:1400, W:1300, H:1000, kg:150, v:"sg"},
    {id:"fh",  lb:"Full-height turnstile", D:1500, W:1400, H:2300, kg:350, v:"fh"}]},
  acs_barrier:{st:"bar", def:"b4", ops:[3, 4, 5, 6].map(m =>
    ({id:"b" + m, lb:m + " m boom", D:300, W:350, H:1000, kg:55 + m * 5, boom:m * 1000}))}
};
function dwMdOf(k){ return DW_MODEL[k] || null; }
// The size an item has now: its option, or the custom size on top of it.
function dwMdSize(it){
  const M = it && DW_MODEL[it.k]; if(!M) return null;
  const p = it.p || {}, sz = p.sz || "";
  let o = sz && sz !== "c" && sz !== "sym" ? M.ops.find(x => x.id === sz) : null;
  if(!o && sz === "c" && p.szo) o = M.ops.find(x => x.id === p.szo);      // v342: the kind a custom size was opened from
  if(!o && M.by){
    const v = Number(p[M.by]);
    if(v > 0) o = M.ops.find(x => x[M.by] >= v) || M.ops[M.ops.length - 1];
  }
  if(!o && M.pick) o = M.pick(it);      // v368
  if(!o) o = M.ops.find(x => x.id === M.def) || M.ops[0];
  const S = {o, M, W:o.W, D:o.D, H:o.H, kg:o.kg, wall:!!o.wall, sym:sz === "sym", custom:sz === "c", clr:o.clr || M.clr || null};
  if(S.custom){
    const n = v => { const x = Number(v); return x > 0 ? x : null; };
    if(n(p.mw)) S.W = n(p.mw); if(n(p.md)) S.D = n(p.md); if(n(p.mh)) S.H = n(p.mh); if(n(p.kg)) S.kg = n(p.kg);
    if(n(p.mw) || n(p.md) || n(p.mh)) S.wall = false;
  }
  if(M.fin) M.fin(S, it);
  return S;
}
// "L 3000 × W 1150 × H 1750" or "W 800 × D 600 × H 2200"
function dwMdDims(S){
  if(!S) return "";
  const f = v => Math.round(v).toLocaleString("en-GB");
  return S.M.len ? `L ${f(S.D)} × W ${f(S.W)} × H ${f(S.H)}` : `W ${f(S.W)} × D ${f(S.D)} × H ${f(S.H)}`;
}
// The footprint an item is drawn at, in drawing units, or null for a symbol.
function dwMdFoot(it, d){
  const S = dwMdSize(it); if(!S || S.wall || S.sym) return null;
  const u = dwUpm(d); if(!u) return null;
  return {x:Number(it.x) || 0, y:Number(it.y) || 0, a:Number(it.a) || 0, hd:S.D / 2000 * u, hw:S.W / 2000 * u, S, u};
}

// ── The plan: footprint, clearance, tag ─────────────────────────────────────
// Draws into out and answers true, or answers false to leave it a symbol.
function dwMdPrims(it, d, o, col, out){
  if(!it || !it.id || (o && o.sym)) return false;
  const F = dwMdFoot(it, d); if(!F) return false;
  const S = F.S, u = F.u, R = dwSymR(d), x = F.x, y = F.y, hd = F.hd, hw = F.hw;
  const ca = Math.cos(F.a * Math.PI / 180), sa = Math.sin(F.a * Math.PI / 180);
  const X = (px, py) => x + px * ca - py * sa, Y = (px, py) => y + px * sa + py * ca;
  const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].flatMap(q => [X(q[0], q[1]), Y(q[0], q[1])]);
  const line = (x0, y0, x1, y1, lw, dash) => out.push({t:"p", pts:[X(x0, y0), Y(x0, y0), X(x1, y1), Y(x1, y1)], z:false, st:col, lw, dash:dash || null});
  const fill = dwHexMix(col, 0.9), v = S.o.v;
  // the clearance first, so the body sits on top of it
  const p = it.p || {};
  if(S.clr && !p.noclr){
    const c = S.clr.map(m => (Number(m) || 0) / 1000 * u);
    if(c[0] || c[1] || c[2]) out.push({t:"p", pts:rect(-hd - c[1], -hw - c[2], hd + c[0], hw + c[2]), z:true, st:"#78909C", lw:0.18, dash:[2, 1.2], ly:"clr"});
  }
  if(S.M.round){
    out.push({t:"c", x, y, r:Math.min(hd, hw), st:col, fi:fill, lw:0.3});
  } else if(v === "sg"){
    // two pedestals with the lane between them, and the glass flaps
    const pw = Math.min(hw * 0.32, 0.2 * u);
    out.push({t:"p", pts:rect(-hd, -hw, hd, -hw + pw), z:true, st:col, fi:fill, lw:0.3});
    out.push({t:"p", pts:rect(-hd, hw - pw, hd, hw), z:true, st:col, fi:fill, lw:0.3});
    line(0, -hw + pw, 0, -pw * 0.15, 0.25); line(0, hw - pw, 0, pw * 0.15, 0.25);
  } else {
    out.push({t:"p", pts:rect(-hd, -hw, hd, hw), z:true, st:col, fi:fill, lw:0.3});
    if(S.M.st === "mh"){                                                // v314: chamber wall, its cover with the cross
      const k = 0.72; out.push({t:"p", pts:rect(-hd * k, -hw * k, hd * k, hw * k), z:true, st:col, fi:null, lw:0.2});
      line(-hd * k, -hw * k, hd * k, hw * k, 0.12); line(-hd * k, hw * k, hd * k, -hw * k, 0.12);
    } else if(v !== "fh") line(hd, -hw, hd, hw, 0.6);                   // the front, heavier
  }
  if(v === "tri") line(0, hw, 0, hw + 0.5 * u, 0.3);                  // the arm across the lane
  if(v === "fh"){ const r = Math.min(hd, hw) * 0.8; out.push({t:"c", x, y, r, st:col, fi:null, lw:0.2}); line(-r, 0, r, 0, 0.2); line(0, -r, 0, r, 0.2); }
  if(S.o.boom){                                                       // the boom, closed across the road
    const b = S.o.boom / 1000 * u;
    out.push({t:"p", pts:rect(-0.05 * u, hw, 0.05 * u, hw + b), z:true, st:col, fi:"#FFFFFF", lw:0.25});
    for(let i = 0; i < b / (0.5 * u) - 1; i += 2) out.push({t:"p", pts:rect(-0.05 * u, hw + i * 0.5 * u, 0.05 * u, hw + (i + 1) * 0.5 * u), z:true, st:col, fi:"#E53935", lw:0.1});
  }
  // the symbol inside, if there is room for it
  const mn = Math.min(hd, hw), Rg = Math.min(R, mn * 0.7);
  const th = dwTxtH(d), tag = (o && o.label === false) ? "" : (it.tag || "");
  const tw = s => s.length * th * 0.62;
  const roomTxt = tag && tw(tag) <= 2 * mn * 0.92 && th * 2.4 <= 2 * mn;
  const sub = S.custom ? `${dwRound(S.D / 1000, 2)} × ${dwRound(S.W / 1000, 2)} m` : S.o.lb.replace(/ \(.*\)$/, "");
  if(roomTxt){
    out.push({t:"x", s:tag, x, y:y + th * 0.55, h:th, r:0, al:"c", va:"m", co:col, b:true});
    if(tw(sub) * 0.8 <= 2 * Math.max(hd, hw) * 0.9) out.push({t:"x", s:sub, x, y:y - th * 0.6, h:th * 0.8, r:0, al:"c", va:"m", co:col, b:false});
  } else if(Rg >= R * 0.35 && !v && !S.o.boom){
    dwSymPrims(it.k, x, y, Rg, F.a, col, out, {lw:0.2});
  }
  if(tag && !roomTxt){
    // beside the footprint, on the side the label asks for
    const L = DW_LABEL_POS[it.lp] || DW_LABEL_POS.br;
    const ex = Math.abs(hd * ca) + Math.abs(hw * sa), ey = Math.abs(hd * sa) + Math.abs(hw * ca), gap = R * 0.15;
    out.push({t:"x", s:tag, x:x + Math.sign(L[0]) * (ex + gap), y:y + Math.sign(L[1]) * (ey + gap), h:th, r:0, al:L[2], va:L[3], co:col, b:true});
  }
  return true;
}
// For the BOQ and the schedules: " — W 800 × D 600 × H 2200 mm, about 300 kg"
function dwMdBoqNote(it){
  const S = dwMdSize(it); if(!S) return "";
  const p = it.p || {}, rate = S.M.by === "kva" && !(Number(p.kva) > 0) && S.o.kva && !S.custom ? `, ${S.o.kva} kVA` : S.M.by ? "" : `, ${S.o.lb}`;
  return `${S.custom ? "" : rate} — ${dwMdDims(S)} mm${S.kg ? `, about ${S.kg >= 1 ? Math.round(S.kg).toLocaleString("en-GB") : Math.max(0.1, Math.round(S.kg * 10) / 10)} kg` : ""}`;
}

// ── Properties ──────────────────────────────────────────────────────────────
function dwMdHTML(it){
  const E = _dwE, S = dwMdSize(it); if(!S) return "";
  const M = S.M, p = it.p || {}, ed = E.canEdit, ro = ed ? "" : "disabled";
  const auto = M.by ? M.ops.find(x => x[M.by] >= Number(p[M.by])) : null;
  const opts = (M.by ? [["", `Auto, from the rating${Number(p[M.by]) > 0 ? ` (${(auto || M.ops[M.ops.length - 1]).lb})` : ` (${M.ops.find(x => x.id === M.def).lb})`}`]] : M.auto && M.auto(it) ? [["", `As the room needs (${M.pick(it).lb.replace(" cylinder", "")})`]] : [])
    .concat(M.ops.map(o => [o.id, o.lb]), [["c", "Custom size"], ["sym", "Symbol only, no real size"]]);
  const cur = p.sz || (M.by || (M.auto && M.auto(it)) ? "" : M.def);
  const num = (f, lb, v, ph) => _dwFld(lb, `<input type="number" inputmode="decimal" step="any" value="${_dwEsc(v == null ? "" : v)}" placeholder="${_dwEsc(ph)}" ${ed ? `onchange="dwSetP(${jsArg(f)},this.value,1,1)"` : "disabled"}>`);
  const c = S.clr, cl = c && (c[0] || c[1] || c[2]) ? [c[0] ? `${dwRound(c[0] / 1000, 2)} m in front` : "", c[1] ? `${dwRound(c[1] / 1000, 2)} m behind` : "", c[2] ? `${dwRound(c[2] / 1000, 2)} m at each side` : ""].filter(Boolean).join(", ") : "";
  const f = v => Math.round(v).toLocaleString("en-GB");
  return `<div class="dw-sec"><div class="dw-sh">Size and weight</div>
    <div class="dw-grid2">${_dwFld("Size", _dwSel("p.sz", cur, opts, true), "w")}
    ${S.custom ? num("p." + (M.len ? "md" : "mw"), M.len ? "Length (mm)" : "Width (mm)", M.len ? p.md : p.mw, M.len ? S.o.D : S.o.W)
      + num("p." + (M.len ? "mw" : "md"), M.len ? "Width (mm)" : "Depth (mm)", M.len ? p.mw : p.md, M.len ? S.o.W : S.o.D)
      + num("p.mh", "Height (mm)", p.mh, S.o.H) + num("p.kg", "Weight (kg)", p.kg, S.o.kg) : ""}</div>
    <div class="dw-kv">${M.len ? `<div><span>Length</span><b>${f(S.D)} mm</b></div><div><span>Width</span><b>${f(S.W)} mm</b></div>`
      : `<div><span>Width</span><b>${f(S.W)} mm</b></div><div><span>Depth</span><b>${f(S.D)} mm</b></div>`}
      <div><span>Height</span><b>${f(S.H)} mm</b></div><div><span>Weight</span><b>${S.kg ? "≈ " + f(S.kg) + " kg" : "—"}</b></div></div>
    ${cl && !S.wall && !S.sym ? `<label class="dw-tg"><input type="checkbox" ${p.noclr ? "" : "checked"} ${ro || `onchange="dwSetP('p.noclr',!this.checked,2,1)"`}><span>Show the maintenance clearance (${_dwEsc(cl)})</span></label>` : ""}
    <div class="dw-note">${S.sym ? "Shown as a symbol." : S.wall ? "Wall-mounted: a symbol on the plan, its real size in 3D." : dwUpm(E.d) ? (S.M.st === "mh" ? "Drawn at its real size, inside dimensions." : "Drawn at its real size; the heavy edge is its front.") : "Set the drawing's scale to see it at its real size."}
    Typical sizes for planning: check the maker's data sheet before you build.</div></div>`;
}

// ════════════════════════════════════════════════════════════════════════════
//  3D — models drawn in code (three.js, loaded with the 3D view)
// ════════════════════════════════════════════════════════════════════════════
let _dw3MdK = null;
// A kit of shared geometries and materials for one build of the 3D view.
function _dw3MdKit(mat){
  if(_dw3MdK && _dw3MdK.mat === mat) return _dw3MdK;
  const T = THREE, gc = {}, mc = {}, r3 = v => Math.round(v * 1000) / 1000;
  const M = (c, o) => { const k = c + "|" + (o ? (o.op || "") + (o.glow ? "g" : "") : ""); if(mc[k]) return mc[k];
    const x = {}; if(o && o.op != null){ x.transparent = true; x.opacity = o.op; x.depthWrite = false; } if(o && o.glow){ x.emissive = new T.Color(c); x.emissiveIntensity = 0.9; }
    return (mc[k] = mat(c, x)); };
  const mesh = (geo, c, o, g) => { const m = new T.Mesh(geo, typeof c === "string" ? M(c, o) : c); m.castShadow = !(o && o.op != null); m.receiveShadow = true; g.add(m); return m; };
  const K = {mat, M};
  // a box, its bottom at z
  K.box = (g, x, y, z, dx, dy, dz, c, o) => {
    if(!(dx > 0 && dy > 0 && dz > 0)) return null;
    const k = "b" + r3(dx) + "," + r3(dy) + "," + r3(dz), geo = gc[k] || (gc[k] = new T.BoxGeometry(dx, dy, dz));
    const m = mesh(geo, c, o, g); m.position.set(x, y, z + dz / 2); return m;
  };
  // a cylinder: ax "z" stands on z; "x" and "y" lie with their axis at height z
  K.cyl = (g, x, y, z, r, len, c, ax, o) => {
    if(!(r > 0 && len > 0)) return null;
    const k = "c" + r3(r) + "," + r3(len), geo = gc[k] || (gc[k] = new T.CylinderGeometry(r, r, len, 20));
    const m = mesh(geo, c, o, g);
    if(ax === "x"){ m.rotation.z = Math.PI / 2; m.position.set(x, y, z); }
    else if(ax === "y") m.position.set(x, y, z);
    else { m.rotation.x = Math.PI / 2; m.position.set(x, y, z + len / 2); }
    return m;
  };
  // a sphere, or its lower ("lo") or upper ("up") half
  K.sph = (g, x, y, z, r, c, half, o) => {
    const k = "s" + r3(r) + (half || ""), geo = gc[k] || (gc[k] = half === "lo" ? new T.SphereGeometry(r, 20, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2)
      : half === "up" ? new T.SphereGeometry(r, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2) : new T.SphereGeometry(r, 20, 14));
    const m = mesh(geo, c, o, g);
    // three's spheres are y-up; the drawing is z-up
    m.rotation.x = Math.PI / 2; m.position.set(x, y, z); return m;
  };
  // a rod from p along the unit direction v
  K.rod = (g, p, v, len, r, c) => {
    const m = K.cyl(g, 0, 0, 0, r, len, c, "y"); if(!m) return null;
    m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), new T.Vector3(v[0], v[1], v[2]).normalize());
    m.position.set(p[0] + v[0] * len / 2, p[1] + v[1] * len / 2, p[2] + v[2] * len / 2);
    return m;
  };
  // horizontal slats over a face: louvres and vents
  K.slats = (g, x, y, z, ax, wid, ht, n, c, depth) => {
    for(let i = 0; i < n; i++){
      const zz = z + ht * (i + 0.5) / n - 0.009;
      if(ax === "x") K.box(g, x, y, zz, depth || 0.012, wid, 0.018, c); else K.box(g, x, y, zz, wid, depth || 0.012, 0.018, c);
    }
  };
  return (_dw3MdK = Object.assign(K, {mat}));
}

// Generator in a sound-proof canopy: base tank, doors, louvres, exhaust.
function _dw3MdGen(K, L, W, H){
  const g = new THREE.Group(), sk = Math.max(0.1, H * 0.09), ch = H - sk, can = "#DCD8C8", dark = "#3B4046";
  K.box(g, 0, 0, 0, L, W, sk, "#2E3338");                                       // fuel tank / base frame
  K.box(g, 0, 0, sk, L - 0.02, W - 0.02, ch - 0.03, can);                         // canopy
  K.box(g, 0, 0, H - 0.03, L, W, 0.03, "#CFCAB8");                               // roof lip
  // the radiator outlet at the front (+x), the air intake at the back
  [[1, 0.8, 0.72], [-1, 0.6, 0.45]].forEach(([s, fw, fh]) => {
    const w = W * fw, h = ch * fh, z = sk + ch * 0.12;
    K.box(g, s * L / 2, 0, z, 0.02, w, h, dark);
    K.slats(g, s * (L / 2 + 0.012), 0, z, "x", w - 0.03, h, Math.max(5, Math.round(h / 0.07)), "#B5B19F");
  });
  // service doors down each side, with handles and upper vents
  const nd = Math.max(2, Math.round(L / 1.1)), dl = L * 0.84 / nd;
  [-1, 1].forEach(s => {
    for(let i = 0; i < nd; i++){
      const xc = -L * 0.42 + dl * (i + 0.5);
      K.box(g, xc, s * (W / 2 - 0.004), sk + ch * 0.07, dl - 0.05, 0.016, ch * 0.82, "#D2CDBB");
      K.box(g, xc + dl * 0.36, s * (W / 2 + 0.01), sk + ch * 0.44, 0.03, 0.02, 0.13, "#22262B");
      K.slats(g, xc, s * (W / 2 + 0.007), sk + ch * 0.62, "y", dl * 0.62, ch * 0.18, 4, "#7C7B70", 0.01);
    }
  });
  // the control panel window and the emergency stop
  K.box(g, L * 0.28, W / 2 + 0.012, sk + ch * 0.42, 0.34, 0.008, 0.24, "#1C2A38");
  K.cyl(g, L * 0.28 + 0.26, W / 2 + 0.02, sk + ch * 0.52, 0.03, 0.02, "#D32F2F", "y");
  // the exhaust: silencer on the roof, the stack and its rain cap
  const er = Math.max(0.05, Math.min(0.2, W * 0.06));
  K.cyl(g, -L * 0.15, 0, H + er * 1.6, er * 1.6, L * 0.38, "#80858A", "x");
  K.box(g, -L * 0.15 - L * 0.12, 0, H, 0.06, er * 2.4, er * 0.8, "#6B7075");
  K.box(g, -L * 0.15 + L * 0.12, 0, H, 0.06, er * 2.4, er * 0.8, "#6B7075");
  K.cyl(g, -L * 0.36, 0, H + er * 1.6, er, 0.5, "#6B7075");
  K.box(g, -L * 0.36, 0, H + er * 1.6 + 0.5, er * 2.6, er * 2.6, 0.015, "#55595E");
  // lifting eyes
  [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, b]) => K.box(g, a * (L / 2 - 0.12), b * (W / 2 - 0.12), H, 0.06, 0.02, 0.06, "#3E4348"));
  return g;
}
// Oil transformer: tank, radiator fins, conservator, HV and LV bushings.
function _dw3MdTx(K, L, W, H){
  const g = new THREE.Group(), grey = "#7C868C", tL = L * 0.62, tW = W * 0.62, tH = H * 0.66, base = 0.12;
  K.box(g, 0, 0, 0, L * 0.7, tW * 0.9, base, "#3A3F45");                           // skid
  K.box(g, 0, 0, base, tL, tW, tH, grey);                                          // tank
  K.box(g, 0, 0, base + tH, tL + 0.04, tW + 0.04, 0.04, "#6D777D");               // cover
  const fd = (W - tW) / 2 - 0.02, nf = Math.max(6, Math.floor(tL / 0.07));
  [-1, 1].forEach(s => { for(let i = 0; i < nf; i++) K.box(g, -tL / 2 + tL * (i + 0.5) / nf, s * (tW / 2 + fd / 2), base + tH * 0.08, 0.008, fd, tH * 0.8, "#88939A"); });
  [-1, 1].forEach(s => { const nb = Math.max(4, Math.floor(tW / 0.08)); for(let i = 0; i < nb; i++) K.box(g, s * (tL / 2 + (L - tL) / 4), -tW / 2 + tW * (i + 0.5) / nb, base + tH * 0.08, (L - tL) / 2 - 0.04, 0.008, tH * 0.8, "#88939A"); });
  const top = base + tH + 0.04, cr = Math.min(0.18, W * 0.1);
  K.box(g, -tL * 0.3, 0, top, 0.05, 0.05, H - top - cr * 2, "#5B646A");
  K.box(g, tL * 0.3, 0, top, 0.05, 0.05, H - top - cr * 2, "#5B646A");
  K.cyl(g, 0, 0, H - cr, cr, tL * 0.8, "#7C868C", "x");                          // conservator
  [-1, 0, 1].forEach(i => { K.cyl(g, tL * 0.22, i * tW * 0.28, top, 0.045, H * 0.2, "#8D5A3B"); K.cyl(g, tL * 0.22, i * tW * 0.28, top + H * 0.2, 0.06, 0.02, "#A06A45"); });
  [-1.5, -0.5, 0.5, 1.5].forEach(i => K.cyl(g, -tL * 0.25, i * tW * 0.2, top, 0.03, H * 0.1, "#9B6A48"));
  K.box(g, tL / 2 + 0.002, 0, base + tH * 0.55, 0.01, 0.22, 0.14, "#E8E8E2");     // rating plate
  return g;
}
// Floor cabinets in sections: boards, MCC, ATS, PDU, STS, UPS.
function _dw3MdCab(K, D, W, H, o){
  const g = new THREE.Group(), body = o.dark ? "#2B3037" : "#D4D8DC", door = o.dark ? "#353B43" : "#DCE0E4", pl = Math.min(0.1, H * 0.05);
  const n = Math.max(1, Math.round(W / (o.sw || 0.8))), sw = W / n, ch = H - pl;
  K.box(g, 0, 0, 0, D, W, pl, "#22262B");
  K.box(g, -0.01, 0, pl, D - 0.02, W, ch, body);
  for(let i = 0; i < n; i++){
    const yc = -W / 2 + sw * (i + 0.5);
    K.box(g, D / 2 - 0.006, yc, pl + 0.01, 0.02, sw - 0.012, ch - 0.02, door);
    K.box(g, D / 2 + 0.012, yc + sw * 0.38, pl + ch * 0.42, 0.02, 0.025, 0.16, "#2A2E33");           // handle
    if(o.ups){
      K.slats(g, D / 2 + 0.006, yc, pl + ch * 0.1, "x", sw * 0.7, ch * 0.5, 10, "#20242A");
      if(i === 0){ K.box(g, D / 2 + 0.006, yc - sw * 0.1, pl + ch * 0.72, 0.008, Math.min(0.18, sw * 0.5), 0.11, "#5FC3F2", {glow:1}); K.box(g, D / 2 + 0.008, yc + sw * 0.2, pl + ch * 0.74, 0.008, 0.012, 0.012, "#43A047", {glow:1}); }
    } else {
      // meters and pilot lamps on the first sections
      if(i < 2) [-1, 1].forEach(s => K.box(g, D / 2 + 0.008, yc + s * sw * 0.16, pl + ch * 0.74, 0.008, Math.min(0.1, sw * 0.18), 0.1, "#1F2B36"));
      if(i === 0) ["#E53935", "#FDD835", "#1E88E5"].forEach((c, j) => K.cyl(g, D / 2 + 0.014, yc + (j - 1) * Math.min(0.06, sw * 0.12), pl + ch * 0.64, 0.012, 0.012, c, "x", {glow:1}));
      K.box(g, D / 2 + 0.008, yc, pl + ch * 0.9, 0.006, Math.min(0.2, sw * 0.4), 0.04, "#F5F5F0");    // label plate
      if(!o.dark) K.slats(g, D / 2 + 0.006, yc, pl + ch * 0.06, "x", sw * 0.5, ch * 0.08, 3, "#9AA1A8");
    }
  }
  return g;
}
// Wall distribution board: enclosure, door, handle.
function _dw3MdDb(K, D, W, H){
  const g = new THREE.Group();
  K.box(g, 0, 0, 0, D, W, H, "#E4E6E8");
  K.box(g, D / 2 + 0.002, 0, 0.01, 0.006, W - 0.02, H - 0.02, "#EEF0F2");
  K.box(g, D / 2 + 0.008, W * 0.38, H * 0.45, 0.012, 0.02, 0.07, "#3A3F45");
  K.box(g, D / 2 + 0.006, 0, H * 0.86, 0.004, W * 0.5, 0.03, "#C62828");
  return g;
}
// Cooling: in-row (slim, perforated doors) or perimeter (doors and return grille).
function _dw3MdCrac(K, D, W, H, row){
  const g = new THREE.Group(), pl = 0.06;
  K.box(g, 0, 0, 0, D, W, pl, "#22262B");
  if(row){
    K.box(g, 0, 0, pl, D - 0.02, W, H - pl, "#2A2F36");
    [-1, 1].forEach(s => { K.box(g, s * (D / 2 - 0.004), 0, pl + 0.01, 0.012, W - 0.02, H - pl - 0.02, "#38404A"); K.slats(g, s * (D / 2 + 0.004), 0, pl + 0.05, "x", W - 0.08, H - pl - 0.12, 26, "#1B1F24", 0.008); });
    if(!K.rl) K.box(g, D / 2 + 0.01, 0, H * 0.78, 0.008, Math.min(0.12, W * 0.4), 0.08, "#5FC3F2", {glow:1});
  } else {
    K.box(g, 0, 0, pl, D - 0.02, W, H - pl, "#D9DCDF");
    const n = Math.max(2, Math.round(W / 0.85)), sw = W / n;
    for(let i = 0; i < n; i++){ const yc = -W / 2 + sw * (i + 0.5); K.box(g, D / 2 - 0.004, yc, pl + 0.01, 0.014, sw - 0.012, H - pl - 0.02, "#E2E5E8"); K.box(g, D / 2 + 0.008, yc + sw * 0.4, pl + H * 0.45, 0.01, 0.02, 0.12, "#3A3F45"); }
    const nt = Math.max(6, Math.round(W / 0.06)); for(let i = 0; i < nt; i++) K.box(g, 0, -W / 2 + W * (i + 0.5) / nt, H, D * 0.8, 0.012, 0.012, "#5E656C");
    if(!K.rl) K.box(g, D / 2 + 0.008, -W / 2 + sw * 0.5, pl + H * 0.7, 0.008, 0.16, 0.1, "#5FC3F2", {glow:1});
  }
  return g;
}
// Gas suppression cylinder: body, dome, valve, gauge, strap.
function _dw3MdCyl(K, D, W, H){
  const g = new THREE.Group(), r = Math.min(D, W) / 2, bh = Math.max(H * 0.5, H - 0.1 - r * 0.55);      // v368: the dome stays inside the height, a short wide one had it above
  K.cyl(g, 0, 0, 0, r, bh, "#C62828"); { const m = K.sph(g, 0, 0, bh, r, "#C62828", "up"); m.scale.y = 0.55; }
  K.cyl(g, 0, 0, bh + r * 0.5, 0.032, H - bh - r * 0.5, "#B08A3E"); K.cyl(g, 0.05, 0, H - 0.04, 0.02, 0.03, "#ECECEC", "x"); K.cyl(g, 0, 0, H - 0.01, 0.02, 0.05, "#9E9E9E");
  K.box(g, -r - 0.01, 0, bh * 0.55, 0.02, r * 2.1, 0.05, "#424242"); K.box(g, r * 0.98, 0, bh * 0.5, 0.004, r * 0.8, Math.min(0.22, bh * 0.4), "#F5F5F0");
  return g;
}
// Turnstiles: tripod, speed gate, full height.
function _dw3MdTurn(K, D, W, H, v){
  const g = new THREE.Group(), ss = "#B9C0C6", top = "#2E3338";
  if(v === "sg"){
    const pw = Math.min(0.2, W * 0.16);
    [-1, 1].forEach(s => {
      const y = s * (W / 2 - pw / 2);
      K.box(g, 0, y, 0, D, pw, H - 0.03, ss); K.box(g, 0, y, H - 0.03, D, pw, 0.03, top);
      K.box(g, 0, y - s * pw * 0.45, H - 0.06, D * 0.9, 0.006, 0.02, "#43A047", {glow:1});
      K.box(g, 0, s * (W / 2 - pw - (W / 2 - pw) * 0.42), H * 0.25, 0.012, (W / 2 - pw) * 0.82, H * 0.62, "#A9D6F5", {op:0.4});
    });
  } else if(v === "fh"){
    K.box(g, 0, 0, 0, D, W, 0.03, "#5B636B");
    K.box(g, 0, 0, H - 0.1, D, W, 0.1, "#4A5259");
    [-1, 1].forEach(s => K.box(g, s * (D / 2 - 0.04), -W / 2 + 0.04, 0, 0.06, 0.06, H - 0.1, "#4A5259"));
    const r = Math.min(D, W) * 0.42; K.cyl(g, 0, 0, 0.03, 0.04, H - 0.13, "#5B636B");
    for(let k = 0; k < 3; k++){ const an = k * 2 * Math.PI / 3, v2 = [Math.cos(an), Math.sin(an), 0]; for(let j = 0; j < 9; j++) { const m = K.rod(g, [0, 0, 0.15 + j * (H - 0.4) / 8], v2, r, 0.014, "#8A9299"); if(m) m.userData.mv = "rot"; } }
    for(let j = 0; j < 12; j++){ const an = Math.PI * (0.25 + 0.5 * j / 11) + Math.PI; K.cyl(g, Math.cos(an) * (r + 0.06), Math.sin(an) * (r + 0.06), 0.03, 0.014, H - 0.13, "#8A9299"); }
  } else {
    K.box(g, 0, 0, 0, D, W, H - 0.04, ss);
    K.box(g, 0, 0, H - 0.04, D, W, 0.04, top);
    K.box(g, D * 0.3, 0, H - 0.04, 0.12, W * 0.6, 0.042, "#43A047", {glow:1});
    // the arms: one across the lane, the hub's axis leaning along the passage
    const hub = [0, W / 2 + 0.04, H * 0.86], c = Math.SQRT1_2, s = Math.SQRT1_2;
    K.cyl(g, 0, W / 2 + 0.02, H * 0.86, 0.06, 0.08, "#8A9299", "y");
    [0, 2 * Math.PI / 3, 4 * Math.PI / 3].forEach(t => { const ct = Math.cos(t), st = Math.sin(t); K.rod(g, hub, [-c * st, ct, s * st], 0.5, 0.018, "#C9CFD4"); });
  }
  return g;
}
// Vehicle barrier: cabinet and the striped boom, closed across the road.
function _dw3MdBar(K, D, W, H, boom){
  const g = new THREE.Group();
  K.box(g, 0, 0, 0, D, W, H - 0.05, "#E8B923");
  K.box(g, 0, 0, H - 0.05, D + 0.02, W + 0.02, 0.05, "#2E3338");
  K.box(g, D / 2 + 0.002, 0, H * 0.3, 0.004, W * 0.6, H * 0.35, "#D9A817");
  const b = (boom || 4000) / 1000, z = H * 0.82, n = Math.max(2, Math.round(b / 0.5));
  K.cyl(g, 0, W / 2 + 0.03, z + 0.05, 0.06, 0.06, "#2E3338", "y");
  for(let i = 0; i < n; i++) K.box(g, 0, W / 2 + 0.06 + b * i / n, z, 0.05, b / n, 0.1, i % 2 ? "#E53935" : "#F7F7F5");
  K.box(g, 0, W / 2 + 0.06 + b - 0.05, 0, 0.04, 0.04, z, "#2E3338");          // rest post at the far end
  return g;
}
// Rack: frame, glass front door, the equipment from its elevation, two PDUs.
// v375: where U1 of a rack begins in the 3D view, metres above its foot. At 0.18 the highest unit stood behind the head of the door
const DW3_RK_Z0 = 0.13;
// v384: the leaves of a door across the width w of a rack, seen from the side s (1 the front, -1 the rear): where each
// begins and ends across, the side its hinges are on and whether it has the handle
function rkdLeaves(q, w, s){ return q.two ? [{y0:-w / 2, y1:0, hinge:-1, lock:s > 0}, {y0:0, y1:w / 2, hinge:1, lock:s < 0}] : [{y0:-w / 2, y1:w / 2, hinge:-s, lock:true}]; }
function _dw3MdRack(K, it){
  const g = new THREE.Group(), p = it.p || {}, U = Number(p.u) || 42, h = U * 0.0445 + 0.2, w = (Number(p.w) || 600) / 1000, dp = (Number(p.d) || 1000) / 1000;
  const fr = "#1F252C", base = 0.1, rt = typeof dwEnType === "function" ? dwEnType(it) : "floor", open = rt === "open2" || rt === "open4";
  K.box(g, 0, 0, 0, dp, w, base, "#15191E");
  if(open) [-1, 1].forEach(sx => [-1, 1].forEach(sy => { if(rt === "open2" && sx < 0) return; K.box(g, rt === "open2" ? 0 : sx * (dp / 2 - 0.02), sy * (w / 2 - 0.02), base, 0.04, 0.04, h - base - 0.04, fr); }));   // v340: open frames are posts only
  else {
    [-1, 1].forEach(s => K.box(g, 0, s * (w / 2 - 0.01), base, dp - 0.04, 0.02, h - base - 0.04, fr));     // side panels
  }
  K.box(g, 0, 0, h - 0.04, dp, w, 0.04, fr);                                                                // roof
  K.box(g, -dp * 0.2, 0, h, dp * 0.3, w * 0.5, 0.004, "#0E1013");                                         // cable entry
  // the equipment, where the elevation puts it
  const z0 = DW3_RK_Z0, eqD = Math.min(dp - 0.18, 0.8), ex = dp / 2 - 0.08 - eqD / 2;
  (p.eq || []).forEach(q => {
    const u0 = Math.max(1, Number(q.u) || 1), uh = Math.max(1, Number(q.h) || 1); if(u0 + uh - 1 > U) return;
    const Q = DW_EQ[q.t] || DW_EQ.other, zb = z0 + (u0 - 1) * 0.0445;
    // v336: a unit on the rear rails sits at the back, its face to the rear
    const rr = q.sd === "r", qD = rr ? Math.min(eqD, (typeof dwRkDepOf === "function" ? dwRkDepOf(q) : 400) / 1000) : eqD;
    const qx = rr ? -dp / 2 + 0.08 + qD / 2 : ex, fx = rr ? -dp / 2 + 0.075 : dp / 2 - 0.075, fx2 = rr ? -dp / 2 + 0.077 : dp / 2 - 0.077;
    K.box(g, qx, 0, zb + 0.001, qD, w - 0.12, uh * 0.0445 - 0.002, Q.c);
    if(q.t !== "blank" && q.t !== "cm" && q.t !== "shelf"){
      const led = K.box(g, fx, w / 2 - 0.1, zb + uh * 0.0445 * 0.4, 0.004, 0.01, 0.01, "#66BB6A", {glow:1}), qi = p.eq.indexOf(q); if(led) led.userData.ds = [qi, -1];      // v360
      // v307: the real port count (up to 24 shown), fibre panels and routers too
      if(q.t === "switch" || q.t === "patch" || q.t === "odf" || q.t === "router"){ const np = Math.max(1, Math.min(24, typeof dwRkPortsOf === "function" ? dwRkPortsOf(q) : Number(q.ports) / 2 || 12)); for(let i = 0; i < np; i++){ const pt = K.box(g, fx2, -w / 2 + 0.1 + (w - 0.26) * (i + 0.5) / np, zb + 0.012, 0.003, Math.min(0.012, (w - 0.26) / np * 0.7), 0.01, q.t === "odf" ? "#0B6B73" : "#101418"); if(pt && (q.t === "switch" || q.t === "router")) pt.userData.ds = [qi, i, np, rr ? -1 : 1]; } }
    }
  });
  // PDU strips at the back corners: A red, B blue
  if(!open) [["#C62828", -1], ["#1565C0", 1]].forEach(([c, s]) => K.box(g, -dp / 2 + 0.08, s * (w / 2 - 0.05), base + 0.1, 0.05, 0.05, h - base - 0.3, c));
  if(open) return {g, h};
  // v384: the doors that were chosen, front and rear; a wall cabinet has its back there
  const Dr = rkdOf(it); if(!Dr) return {g, h};
  if(!Dr.r) K.box(g, -dp / 2 + 0.01, 0, base, 0.02, w - 0.04, h - base - 0.04, fr);
  [[Dr.f, 1], [Dr.r, -1]].forEach(([q, s]) => {
    if(!q) return; const z = base, l = h - base - 0.04; if(q.k === "none"){ [-1, 1].forEach(b => K.box(g, s * (dp / 2 - 0.02), b * (w / 2 - 0.02), z, 0.04, 0.04, l, fr)); return; }
    if(q.k === "cool"){ const t = q.d / 1000, x = -dp / 2 - t / 2; K.box(g, x, 0, z, t, w, l, fr); K.box(g, x - t / 2 - 0.001, 0, z + 0.06, 0.004, w - 0.1, l - 0.12, "#6F8A96"); return; }
    rkdLeaves(q, w, s).forEach(v => { const x = s * (dp / 2 - 0.01), c = (v.y0 + v.y1) / 2, b = v.y1 - v.y0, e = v.hinge < 0 ? v.y1 - 0.05 : v.y0 + 0.05;
      if(q.k === "solid") K.box(g, x, c, z, 0.02, b - 0.004, l, fr);
      else { K.box(g, x, c, z, 0.02, b, 0.03, fr); K.box(g, x, c, z + l - 0.03, 0.02, b, 0.03, fr); [v.y0 + 0.015, v.y1 - 0.015].forEach(y => K.box(g, x, y, z, 0.02, 0.03, l, fr)); K.box(g, x, c, z + 0.03, 0.006, b - 0.06, l - 0.06, q.k === "glass" ? "#30404F" : "#3C444D", {op:q.k === "glass" ? 0.35 : 0.72}); }
      if(v.lock) K.box(g, s * (dp / 2 + 0.008), e, h * 0.48, 0.02, 0.02, 0.18, "#B0B6BC"); });
  });
  return {g, h};
}
// Cameras: bullet and ANPR on a wall bracket, dome, PTZ on an arm, fisheye.
const _dwWm = g => g.children.forEach(m => { m.userData.wm = 1; });      // v375: the parts so far are its wall mount; a camera under a ceiling has none (88)
function dw3MdCam(it, K0, col, mat){
  const K = _dw3MdKit(mat), g = new THREE.Group(), wh = "#EEEEEA", gl = "#1A222C", k = it.k;
  if(K0.cam === "ptz"){
    K.box(g, -0.36, 0, 0.02, 0.02, 0.12, 0.16, wh);                          // wall plate
    K.box(g, -0.18, 0, 0.1, 0.36, 0.06, 0.05, wh); _dwWm(g);                 // arm
    K.cyl(g, 0, 0, -0.1, 0.09, 0.2, wh);                                      // housing
    K.cyl(g, 0, 0, 0.09, 0.092, 0.01, col);
    K.sph(g, 0, 0, -0.1, 0.085, gl, "lo", {op:0.85});
  } else if(K0.cam === "fish"){
    K.cyl(g, 0, 0, -0.04, 0.08, 0.04, wh);
    K.cyl(g, 0, 0, -0.005, 0.082, 0.006, col);
    K.sph(g, 0, 0, -0.04, 0.035, gl, "lo");
  } else if(k === "cam_dome"){
    K.cyl(g, -0.1, 0, 0.03, 0.06, 0.02, wh, "x");
    K.box(g, -0.05, 0, 0.01, 0.1, 0.05, 0.03, wh); _dwWm(g);
    K.cyl(g, 0, 0, -0.03, 0.07, 0.04, wh);
    K.cyl(g, 0, 0, 0.005, 0.072, 0.006, col);
    K.sph(g, 0, 0, -0.03, 0.055, gl, "lo", {op:0.8});
  } else {
    const big = k === "cam_anpr" ? 1.3 : 1, r = 0.045 * big, L = 0.26 * big;
    K.box(g, -0.2, 0, -0.06, 0.012, 0.09, 0.12, wh);                         // wall plate
    K.rod(g, [-0.2, 0, 0], [0.75, 0, 0.66], 0.15, 0.015, wh); _dwWm(g);     // bracket
    const h = new THREE.Group(); h.position.set(0, 0, 0.1); h.rotation.y = 0.18; g.add(h);
    K.cyl(h, 0, 0, 0, r, L, wh, "x");
    K.box(h, 0.01, 0, r * 0.9, L + 0.04, r * 2.4, 0.008, wh);              // sun shield
    K.cyl(h, L / 2 + 0.002, 0, 0, r * 0.8, 0.006, gl, "x");                  // lens window
    K.cyl(h, -L / 2 - 0.004, 0, 0, r * 0.7, 0.01, col, "x");
    if(k === "cam_anpr") K.box(h, L / 2 - 0.03, 0, -r * 1.6, 0.03, r * 2, r * 0.6, "#7E2E2E", {glow:1});
  }
  return g;
}
// Small wall devices: readers, buttons, keypads, call points, locks.
function dw3MdSmall(k, col, mat){
  const DIM = {acs_reader:[0.02, 0.08, 0.12, "#2B2F36"], acs_bio:[0.04, 0.09, 0.17, "#1F2329"], acs_rex:[0.02, 0.086, 0.086, "#F2F2EE"],
    acs_bg:[0.03, 0.086, 0.086, "#2E7D32"], acs_icom:[0.03, 0.11, 0.19, "#2B2F36"], ids_kp:[0.025, 0.14, 0.1, "#F2F2EE"],
    fa_mcp:[0.055, 0.087, 0.087, "#D32F2F"], acs_lock:[0.04, 0.25, 0.03, "#B0B6BC"], acs_dc:[0.012, 0.03, 0.08, "#F2F2EE"]};
  const s = DIM[k]; if(!s) return null;
  const K = _dw3MdKit(mat), g = new THREE.Group();
  K.box(g, 0, 0, -s[2] / 2, s[0], s[1], s[2], s[3]);
  const fx = s[0] / 2 + 0.002;
  if(k === "acs_reader" || k === "acs_icom") K.box(g, fx, 0, s[2] * 0.3, 0.004, s[1] * 0.6, 0.008, "#66BB6A", {glow:1});
  if(k === "acs_bio"){ K.box(g, fx, 0, 0.0, 0.004, 0.07, 0.05, "#5FC3F2", {glow:1}); K.box(g, fx, 0, -0.06, 0.006, 0.03, 0.03, "#5A5F66"); }
  if(k === "acs_icom") K.cyl(g, fx, 0, s[2] * 0.15, 0.01, 0.006, "#0E1013", "x");
  if(k === "acs_rex") K.cyl(g, fx, 0, 0, 0.026, 0.01, "#43A047", "x", {glow:1});
  if(k === "acs_bg" || k === "fa_mcp") K.box(g, fx, 0, -0.025, 0.004, s[1] * 0.62, s[2] * 0.56, "#F5F5F0");
  if(k === "acs_lock"){   // v325: maglock body with its mounting bracket, armature plate, cable gland and status LED
    K.box(g, -s[0] / 2 - 0.006, 0, 0.012, 0.012, s[1] + 0.02, 0.012, "#8C9298"); K.box(g, fx + 0.006, 0, -s[2] / 2, 0.012, s[1] * 0.88, s[2] * 0.9, "#9EA4AA");
    K.cyl(g, 0, s[1] / 2 + 0.008, -s[2] / 2, 0.006, 0.016, "#2B2F36", "y"); K.box(g, fx, -s[1] * 0.42, -0.006, 0.004, 0.008, 0.008, "#E53935", {glow:1});
  }
  if(k === "acs_dc"){   // v325: two-part door contact: the switch on the frame and the magnet on the door, with its lead
    K.box(g, fx + 0.006, 0, -s[2] / 2, 0.01, s[1] * 0.9, s[2] * 0.85, "#E5E5E0"); K.cyl(g, -s[0] / 2, 0, 0.004, 0.0025, 0.03, "#ECEDEA", "z");
  }
  if(k === "ids_kp") for(let i = 0; i < 12; i++) K.box(g, fx, -0.03 + (i % 3) * 0.03, -0.04 + Math.floor(i / 3) * 0.022, 0.004, 0.018, 0.014, "#9AA1A8");
  return g;
}
// The 3D view asks here first for each item; true means it is drawn.
function dw3MdItem(root, it, X, Y, mat){
  const Kd = dwKind(it.k); if(!Kd) return false;
  const K = _dw3MdKit(mat), x = Number(it.x) || 0, y = Number(it.y) || 0, a = (Number(it.a) || 0) * Math.PI / 180;
  let g = null, z0 = 0;
  if(Kd.rack){
    if(typeof _dw3EnBox === "function" && typeof dwEnIsBox === "function" && dwEnIsBox(it)) g = _dw3EnBox(K, it);
    else {
      const R = _dw3MdRack(K, it); g = R.g;
      // v340: a wall-mount cabinet hangs on the wall (its middle at 1.6 m, or the height typed), not on the floor
      if(typeof dwEnType === "function" && dwEnType(it) === "wall"){ const bh = Number((it.p || {}).bh); z0 = Math.max(0.3, (bh > 0 ? bh : 1.6) - R.h / 2); }
    }
  }
  else {
    const S = dwMdSize(it);
    if(S){
      const D = S.D / 1000, W = S.W / 1000, H = S.H / 1000, st = S.M.st;
      g = st === "gen" ? _dw3MdGen(K, D, W, H) : st === "tx" ? _dw3MdTx(K, D, W, H) : st === "crac" ? _dw3MdCrac(K, D, W, H, !!S.o.row)
        : st === "mh" && typeof dw3RtMh === "function" ? dw3RtMh(K, D, W, H, it)
        : st === "cyl" ? _dw3MdCyl(K, D, W, H, it) : st === "turn" ? _dw3MdTurn(K, D, W, H, S.o.v) : st === "bar" ? _dw3MdBar(K, D, W, H, S.o.boom)
        : S.wall || st === "db" && S.o.wall ? _dw3MdDb(K, D, W, H) : _dw3MdCab(K, D, W, H, {dark:S.M.dark, ups:st === "ups", scr:it.k === "pw_ats", sw:st === "ups" ? 0.6 : 0.8});
      // v347: a wall board with its own size typed stays on the wall: it stood on the floor
      if(S.wall || (S.custom && S.o.wall && H <= 1.2 && D <= 0.4)){ const c = typeof DW3_WALL !== "undefined" && DW3_WALL[it.k] != null ? DW3_WALL[it.k] : 1.6; z0 = Math.max(0.3, c - H / 2); }
    } else {
      const sm = typeof DW3_WALL !== "undefined" && DW3_WALL[it.k] != null ? dw3MdSmall(it.k, DW_SYS[Kd.sys].c, mat) : null;
      if(sm){ g = sm; z0 = DW3_WALL[it.k]; }
    }
  }
  if(!g) return false;
  g.position.set(X(x), Y(y), z0); g.rotation.z = a;
  root.add(g);
  return true;
}
