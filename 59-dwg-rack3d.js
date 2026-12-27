// ════════════════════════════════════════════════════════════════════════════
//  59-dwg-rack3d.js — v340: ONE RACK ON ITS OWN, IN 3D
//
//  The whole-drawing 3D export (37) needs walls and writes the room. This
//  writes one 19" rack by itself, as it is in its elevation, and needs no
//  walls and no drawing scale:
//    Pictures   iso, front, rear and side views as high-resolution PNG
//    PDF        a rack elevation sheet: the front and rear elevations to
//               scale (ISO 5455), the 3D views beside them, the unit list
//               (U, device, model, ports, power, weight), the budget and
//               the drawing's own title block; continuation sheets when
//               the unit list is long
//    GLB, OBJ   the rack alone, in metres, with each unit's face as a
//               picture on its front (Blender, 3ds Max, Windows 3D Viewer,
//               Android and web viewers)
//  Options: the doors open, closed or hidden, side panels, labels (unit
//  names, U numbers, the rack's tag), and the rear view in the PDF.
//
//  The model is drawn from the rack's real data: its type (floor, wall,
//  open frame 2- or 4-post, outdoor cabinet), size and U count (42 · dwEnGeo),
//  each unit at its U on the front or rear rails at its depth, and each
//  unit's face painted by the same painter as the 2D elevation (41 ·
//  dwRkFace), so patched ports are filled in 3D as on paper. PDU strips
//  appear only when the rack has PDU A / B set.
//
//  Without WebGL (some phones) the pictures cannot be drawn: the PDF still
//  carries the 2D elevations, the unit list and the budget, with a note in
//  place of each 3D view, and GLB / OBJ still work (they need no WebGL).
//  Nothing is saved on the drawing and nothing is sent anywhere.
// ════════════════════════════════════════════════════════════════════════════

const DW_RK3_U = 44.45;                 // mm, one rack unit (EIA-310-E / IEC 60297-3-100)
const DW_RK3_FACE = 482.6;              // mm, a 19" front panel with its ears
const DW_RK3_EAR = 15.9;                // mm, each mounting ear
const DW_RK3_BODY = 440;                // mm, the box behind the panel
const DW_RK3_RAIL = 233.3;              // mm, rail centre from the middle (465.1 / 2)
const DW_RK3_VIEWS = {
  iso:{lb:"Iso view", f:" iso", dir:[1, 0.4, 0.42]},
  front:{lb:"Front", f:" front", dir:[1, 0, 0]},
  rear:{lb:"Rear", f:" rear", dir:[-1, 0, 0]},
  side:{lb:"Right side", f:" side", dir:[0, 1, 0]},
  isor:{lb:"Iso view from the rear", f:" iso rear", dir:[-1, -0.4, 0.42]}
};
const DW_RK3_DOOR = {open:"Doors open", closed:"Doors closed", hidden:"Doors hidden"};
const DW_RK3_PAPERS = ["A3", "A2", "A1", "A4"];
// Face colours: the unit's own colour, light enough to read the ports on.
const _DW_RK3_BODYC = {patch:"#2D3339", odf:"#2D3339", switch:"#2F3A46", router:"#2B3242", server:"#2A2F35", nvr:"#2A2F35", storage:"#2A2F35",
  ups:"#202428", pdu:"#202428", cm:"#2A2E33", shelf:"#3A3F45", blank:"#2A2E33", other:"#33383F"};

// The racks a drawing has that can be drawn this way (19", not boxes).
function dwRk3Racks(d){
  return ((d && d.items) || []).filter(it => (dwKind(it.k) || {}).rack && !(typeof dwEnIsBox === "function" && dwEnIsBox(it)));
}
function _dwRk3Geo(it){
  if(typeof dwEnGeo === "function") return dwEnGeo(it);
  const p = it.p || {}, U = Math.max(1, Math.min(60, Math.round(Number(p.u) || 42))), W = Number(p.w) || 600, D = Number(p.d) || 1000, H = U * DW_RK3_U + 190;
  return {rt:"floor", T:{u19:1}, W, D, H, U, base:100, uSpace:U * DW_RK3_U, uBot:100 + (H - 100 - U * DW_RK3_U) / 2, out:false, roof:false, roofH:0, warn:[]};
}
function _dwRk3Name(it){ return String(it.tag || "Rack").trim() || "Rack"; }

// ── The units, top to bottom, with what the PDF and the faces need ──────────
function dwRk3Units(it, d){
  const p = it.p || {}, eq = Array.isArray(p.eq) ? p.eq : [], G = _dwRk3Geo(it), U = G.U;
  let RM = null; try{ RM = typeof dwRkModel === "function" ? dwRkModel(d) : null; }catch(e){ RM = null; }
  const two = G.rt === "open2";
  return eq.map((q, i) => {
    const u0 = Math.max(1, Math.round(Number(q.u)) || 1), h = Math.max(1, Math.round(Number(q.h)) || 1), Q = DW_EQ[q.t] || DW_EQ.other;
    const E = RM ? RM.eqs[it.id + ":" + (q.id || "#" + i)] : null;
    let used = null; try{ used = E && typeof dwRkUsedPorts === "function" ? dwRkUsedPorts(RM, E) : null; }catch(e){ used = null; }
    const np = typeof dwRkPortsOf === "function" && (q.t === "patch" || q.t === "odf" || q.t === "switch" || q.t === "router" || q.t === "pdu") ? dwRkPortsOf(q) : (Number(q.ports) || 0);
    const sfp = typeof dwRkSfpOf === "function" ? dwRkSfpOf(q) : 0;
    const kg = Number(String(q.kg == null ? "" : q.kg).replace(",", ".")), w = Number(q.w) || 0;
    const dep = typeof dwRkDepOf === "function" ? dwRkDepOf(q) : 400;
    return {q, i, E, used, u0, h, top:u0 + h - 1, rear:!two && q.sd === "r", out:u0 + h - 1 > U, Q, np, sfp, w, kg:isFinite(kg) && kg > 0 ? kg : null, dep,
      tag:E ? E.name : "", code:E ? E.code : "", name:String(q.n || "").trim() || Q.lb, model:String(q.m || "").trim()};
  }).sort((a, b) => b.u0 - a.u0 || a.i - b.i);
}
function _dwRk3Ports(R){
  if(R.q.t === "pdu") return R.np ? R.np + " outlets" : "";
  return [R.np ? R.np + (R.q.t === "odf" ? " LC" : "") : "", R.sfp ? R.sfp + " SFP" : ""].filter(Boolean).join(" + ");
}
function _dwRk3URange(R){ return R.h > 1 ? `U${R.u0}–${R.top}` : `U${R.u0}`; }

// ════════════════════════════════════════════════════════════════════════════
//  CANVAS PAINTER — the sheet painters' calls (style, path, circle, text) on
//  a 2D canvas, in millimetres with y up, so the 2D face painter (41) can
//  draw each unit's front as a picture for the 3D model.
// ════════════════════════════════════════════════════════════════════════════
class DwCvPaint {
  constructor(cx, k, Hmm){ this.c = cx; this.k = k; this.H = Hmm; this.st = {}; this.kind = "cv"; }
  page(){}
  style(o){ this.st = Object.assign({stroke:null, fill:null, lw:0.25, dash:null, op:1, eo:false}, o || {}); }
  X(x){ return x * this.k; }
  Y(y){ return (this.H - y) * this.k; }
  fin(){
    const s = this.st, c = this.c;
    if(s.fill){ c.globalAlpha = s.op != null && s.op < 1 ? Math.max(0.02, s.op) : 1; c.fillStyle = s.fill; c.fill(s.eo ? "evenodd" : "nonzero"); c.globalAlpha = 1; }
    if(s.stroke){ c.lineWidth = Math.max(0.6, (s.lw || 0.25) * this.k); c.strokeStyle = s.stroke; c.setLineDash(s.dash && s.dash.length ? s.dash.map(v => v * this.k) : []); c.lineJoin = "round"; c.lineCap = "round"; c.stroke(); c.setLineDash([]); }
  }
  path(subs, closed){
    const list = (subs || []).filter(p => p && p.length >= 4), s = this.st;
    if(!list.length || (!s.stroke && !s.fill)) return;
    const c = this.c;
    c.beginPath();
    list.forEach((p, n) => {
      c.moveTo(this.X(p[0]), this.Y(p[1]));
      for(let i = 2; i < p.length; i += 2) c.lineTo(this.X(p[i]), this.Y(p[i + 1]));
      if(Array.isArray(closed) ? closed[n] : closed) c.closePath();
    });
    this.fin();
  }
  circle(cx, cy, r){
    if(!this.st.stroke && !this.st.fill) return;
    this.c.beginPath(); this.c.arc(this.X(cx), this.Y(cy), Math.max(0.5, r * this.k), 0, Math.PI * 2); this.fin();
  }
  text(s, x, y, o){
    s = String(s == null ? "" : s);
    if(!s.trim()) return;
    const O = Object.assign({size:2.5, bold:false, al:"l", va:"b", rot:0, color:"#1A1A2E"}, o || {}), c = this.c;
    const px = Math.max(6, O.size * this.k);
    c.save();
    c.font = `${O.bold ? 700 : 500} ${px}px Inter, "IBM Plex Sans Arabic", Arial, sans-serif`;
    c.fillStyle = O.color || "#1A1A2E";
    c.textAlign = O.al === "c" ? "center" : O.al === "r" ? "right" : "left";
    c.textBaseline = O.va === "m" ? "middle" : O.va === "t" ? "top" : "alphabetic";
    c.translate(this.X(x), this.Y(y));
    if(O.rot) c.rotate(-O.rot * Math.PI / 180);
    c.fillText(s, 0, 0);
    c.restore();
  }
  image(){}
  clip(){}
  unclip(){}
}

// ── Pictures for the faces, the rails and the tag plate ─────────────────────
// k = pixels per millimetre. A phone's graphics may not take a picture
// larger than 4096 px a side, so every picture stays under it.
function _dwRk3Canvas(wmm, hmm, k){
  const kk = Math.max(0.6, Math.min(k, 4000 / Math.max(wmm, hmm)));
  const cv = document.createElement("canvas");
  cv.width = Math.max(4, Math.round(wmm * kk)); cv.height = Math.max(4, Math.round(hmm * kk));
  return {cv, cx:cv.getContext("2d"), k:kk};
}
// The front of one unit: ears with their screws, the panel, the label plate
// and the face itself (ports, bays, display) from the 2D painter.
function dwRk3FaceCanvas(R, lbl, k){
  const Hmm = R.h * DW_RK3_U - 0.8, Wmm = DW_RK3_FACE, C = _dwRk3Canvas(Wmm, Hmm, k || 3), cx = C.cx;
  if(!cx) return C.cv;
  const P = new DwCvPaint(cx, C.k, Hmm), t = R.q.t, ear = DW_RK3_EAR;
  const panel = t === "blank" || t === "cm" ? "#3A3F45" : dwHexMix(R.Q.c, 0.7);
  // ears: brushed steel, two screws per U
  P.style({fill:"#8C96A0"}); P.path([[0, 0, ear, 0, ear, Hmm, 0, Hmm], [Wmm - ear, 0, Wmm, 0, Wmm, Hmm, Wmm - ear, Hmm]], true);
  for(let u = 0; u < R.h; u++) [6.35, 38.1].forEach(z => [ear / 2, Wmm - ear / 2].forEach(x => { P.style({fill:"#3B4248"}); P.circle(x, u * DW_RK3_U + z, 2.6); P.style({stroke:"#C9D0D6", lw:0.5}); P.path([[x - 1.6, u * DW_RK3_U + z, x + 1.6, u * DW_RK3_U + z]], false); }));
  // the panel, lighter at the top edge like folded sheet steel
  P.style({fill:panel}); P.path([[ear, 0, Wmm - ear, 0, Wmm - ear, Hmm, ear, Hmm]], true);
  P.style({fill:"rgba(255,255,255,0.28)"}); P.path([[ear, Hmm - 1.2, Wmm - ear, Hmm - 1.2, Wmm - ear, Hmm, ear, Hmm]], true);
  P.style({fill:"rgba(0,0,0,0.22)"}); P.path([[ear, 0, Wmm - ear, 0, Wmm - ear, 1, ear, 1]], true);
  // label plate on the left of the panel
  let x0 = ear + 4;
  const named = lbl && t !== "blank" && t !== "cm";
  if(named){
    const lw = Math.min(120, Wmm * 0.25), lh = Math.min(Hmm - 6, 30), ly = (Hmm - lh) / 2;
    P.style({fill:"#FFFFFF", stroke:"#90A4AE", lw:0.3}); P.path([[x0, ly, x0 + lw, ly, x0 + lw, ly + lh, x0, ly + lh]], true);
    const sz = Math.min(8, lh * 0.36), two = R.model && lh >= 16;
    P.text(dwFitText(R.tag || R.name, lw - 4, sz, true), x0 + 2, ly + lh / 2 + (two ? sz * 0.55 : -sz * 0.36), {size:sz, bold:true, color:"#1A1A2E"});
    if(two) P.text(dwFitText(R.model, lw - 4, sz * 0.78, false), x0 + 2, ly + lh / 2 - sz * 0.95, {size:sz * 0.78, color:"#37474F"});
    x0 += lw + 5;
  }
  let drawn = false;
  try{ drawn = typeof dwRkFace === "function" && dwRkFace(P, R.q, x0, 2.5, Wmm - ear - 4, Hmm - 2.5, R.used, DW_RK3_U); }catch(e){ drawn = false; }
  if(!drawn && t !== "blank" && t !== "cm"){
    // equipment with no drawn face: vents and a status light
    P.style({stroke:"rgba(0,0,0,0.35)", lw:0.6});
    for(let x = Wmm * 0.55; x < Wmm - ear - 10; x += 4) P.path([[x, Hmm * 0.25, x, Hmm * 0.75]], false);
    P.style({fill:"#66BB6A"}); P.circle(Wmm - ear - 7, Hmm / 2, 1.6);
    if(!named && lbl) P.text(dwFitText(R.name, Wmm * 0.4, Math.min(8, Hmm * 0.35), true), x0 + 2, Hmm / 2, {size:Math.min(8, Hmm * 0.35), bold:true, va:"m", color:"#1A1A2E"});
  }
  return C.cv;
}
// A 19" rail with its square holes (three per U) and, on the left rail, the
// U numbers beside them.
function dwRk3RailCanvas(U, nums, k){
  const Wmm = 22, Hmm = U * DW_RK3_U, C = _dwRk3Canvas(Wmm, Hmm, k || 2.4), cx = C.cx;
  if(!cx) return C.cv;
  const P = new DwCvPaint(cx, C.k, Hmm);
  P.style({fill:"#B9C0C7"}); P.path([[0, 0, Wmm, 0, Wmm, Hmm, 0, Hmm]], true);
  const hx = nums ? 15 : 11;
  for(let u = 0; u < U; u++){
    [6.35, 22.225, 38.1].forEach(z => { const y = u * DW_RK3_U + z; P.style({fill:"#2B3036"}); P.path([[hx - 4.75, y - 4.75, hx + 4.75, y - 4.75, hx + 4.75, y + 4.75, hx - 4.75, y + 4.75]], true); });
    P.style({stroke:"#7D8790", lw:0.35}); P.path([[0, u * DW_RK3_U, Wmm, u * DW_RK3_U]], false);
    if(nums) P.text(String(u + 1), 5, u * DW_RK3_U + DW_RK3_U / 2, {size:6.5, bold:true, al:"c", va:"m", color:"#1A1A2E"});
  }
  return C.cv;
}
function dwRk3TagCanvas(text, wmm, hmm){
  const C = _dwRk3Canvas(wmm, hmm, 4), cx = C.cx;
  if(!cx) return C.cv;
  const P = new DwCvPaint(cx, C.k, hmm);
  P.style({fill:"#1B3A6B"}); P.path([[0, 0, wmm, 0, wmm, hmm, 0, hmm]], true);
  P.text(dwFitText(text, wmm - 6, hmm * 0.62, true), wmm / 2, hmm / 2, {size:hmm * 0.62, bold:true, al:"c", va:"m", color:"#FFFFFF"});
  return C.cv;
}

// ════════════════════════════════════════════════════════════════════════════
//  THE MODEL — local axes as in the plan's 3D: x = depth (front at +x),
//  y = width, z = up; metres; the floor at z = 0, the rack centred on x, y.
// ════════════════════════════════════════════════════════════════════════════
function _dwRk3Quad(g, pts, mtl){
  const T = THREE, geo = new T.BufferGeometry(), a = pts[0], b = pts[1], c = pts[2], d = pts[3];
  const pos = [].concat(a, b, c, a, c, d);
  const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2];
  let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
  const nl = Math.hypot(nx, ny, nz) || 1; nx /= nl; ny /= nl; nz /= nl;
  geo.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  geo.setAttribute("normal", new T.Float32BufferAttribute([nx, ny, nz, nx, ny, nz, nx, ny, nz, nx, ny, nz, nx, ny, nz, nx, ny, nz], 3));
  geo.setAttribute("uv", new T.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1], 2));
  const m = new T.Mesh(geo, mtl); m.receiveShadow = true; g.add(m);
  return m;
}
// A picture on a face: front (+x) or rear (−x), [y0..y1] × [z0..z1] as seen.
function _dwRk3Pic(g, cv, name, x, y0, y1, z0, z1, rear){
  const T = THREE, tx = new T.CanvasTexture(cv);
  tx.name = name; tx.anisotropy = 4;
  const m = new T.MeshLambertMaterial({color:new T.Color("#FFFFFF"), map:tx});
  m.name = name;
  return rear ? _dwRk3Quad(g, [[x, y1, z0], [x, y0, z0], [x, y0, z1], [x, y1, z1]], m)
              : _dwRk3Quad(g, [[x, y0, z0], [x, y1, z0], [x, y1, z1], [x, y0, z1]], m);
}
// o: {door:"open"|"closed"|"hidden", sides:true, lbl:true, sideOff:false, pv:true}
function dwRk3Model(it, d, o){
  const T = THREE, O = Object.assign({door:"open", sides:true, lbl:true, sideOff:false}, o || {});
  const G = _dwRk3Geo(it), p = it.p || {}, rt = G.rt, U = G.U || 42;
  const W = G.W / 1000, D = G.D / 1000, H = G.H / 1000, base = (G.base || 0) / 1000, uBot = G.uBot / 1000, us = DW_RK3_U / 1000;
  const mat = (c, x) => { const m = new T.MeshLambertMaterial(Object.assign({color:new T.Color(c)}, x || {})); return m; };
  const K = _dw3MdKit(mat), g = new T.Group();
  g.name = _dwRk3Name(it);
  const out = rt === "out19", open2 = rt === "open2", open4 = rt === "open4", wall = rt === "wall", frame = out ? "#AEB5BD" : "#1E2328";
  const panelC = out ? "#C9CED4" : "#262B31", cl = U * us;
  // where the front and rear rails stand
  const xf = open2 ? 0.035 : D / 2 - Math.min(0.12, D * 0.12), xr = open2 ? 0.0 : -D / 2 + Math.min(0.1, D * 0.1);
  // ── the frame ──
  if(open2){
    K.box(g, 0, 0, 0, Math.max(0.36, D), 0.62, 0.03, "#1E2328");                       // base plate
    [-1, 1].forEach(s => { K.box(g, 0, s * 0.265, 0.03, 0.07, 0.07, H - 0.07, frame); });
    K.box(g, 0, 0, H - 0.04, 0.07, 0.6, 0.04, frame);
  } else {
    if(base > 0) K.box(g, 0, 0, 0, D - 0.02, W - 0.02, base, "#14181C");                  // plinth
    const post = 0.035;
    [-1, 1].forEach(sx => [-1, 1].forEach(sy => K.box(g, sx * (D / 2 - post / 2), sy * (W / 2 - post / 2), base, post, post, H - base - 0.04, frame)));
    K.box(g, 0, 0, H - 0.04, D, W, 0.04, frame);                                           // top frame
    if(!open4){
      // roof panel with the cable entry brush and two fans
      K.box(g, 0, 0, H - 0.004, D - 0.02, W - 0.02, 0.004, panelC);
      K.box(g, -D * 0.22, 0, H, D * 0.26, W * 0.55, 0.006, "#0E1013");
      if(!wall) [-1, 1].forEach(s => { K.cyl(g, D * 0.18, s * W * 0.2, H, 0.07, 0.006, "#3B4248", "z"); K.cyl(g, D * 0.18, s * W * 0.2, H + 0.006, 0.02, 0.004, "#15191E", "z"); });
      if(O.sides) [-1, 1].forEach(s => { if(O.sideOff && s > 0) return; K.box(g, 0, s * (W / 2 - 0.008), base + 0.01, D - 0.07, 0.012, H - base - 0.06, panelC); });
      if(wall){ K.box(g, -D / 2 + 0.006, 0, base + 0.01, 0.012, W - 0.07, H - base - 0.06, panelC); [0.15, 0.85].forEach(t => K.box(g, -D / 2 - 0.012, 0, H * t, 0.024, W * 0.7, 0.03, "#6B747D")); }
      if(out && G.roof) K.box(g, 0, 0, H, D + 0.04, W + 0.04, 0.05, "#B4BAC2");
      if(out) [-1, 1].forEach(s => { if(O.sides && !(O.sideOff && s > 0)) K.slats(g, D * 0.1, s * (W / 2 + 0.002), H * 0.55, "y", D * 0.4, H * 0.18, 8, "#9AA2AA", 0.006); });
    } else {
      K.box(g, 0, 0, base, D, W, 0.04, frame);                                              // bottom frame
    }
  }
  // ── 19" rails, with holes and U numbers ──
  const z0 = uBot, z1 = uBot + cl, ry = DW_RK3_RAIL / 1000, rw = 0.022;
  const rails = open2 ? [[xf, false]] : [[xf, false], [xr, true]];
  rails.forEach(([x, rear], ri) => {
    [-1, 1].forEach(s => {
      K.box(g, x - (rear ? -0.008 : 0.008), s * ry, z0, 0.016, 0.0159, cl, "#8E979F");
      const nums = O.lbl && ((!rear && s < 0) || (rear && s > 0));
      const cv = dwRk3RailCanvas(U, nums, 2.4), y0 = s * ry - rw / 2, y1 = s * ry + rw / 2;
      _dwRk3Pic(g, cv, `rk_rail${ri}${s < 0 ? "L" : "R"}${nums ? "n" : ""}`, x + (rear ? -0.0005 : 0.0005), y0, y1, z0, z1, rear);
    });
  });
  // ── the units ──
  const Rs = dwRk3Units(it, d), inner = Math.max(0.1, (open2 ? Math.max(0.36, D) : xf - xr) + (open2 ? 0 : 0.02));
  Rs.forEach(R => {
    if(R.out) return;
    const zb = uBot + (R.u0 - 1) * us + 0.0004, hh = R.h * us - 0.0008, rear = R.rear;
    const dq = Math.max(0.02, Math.min(inner - 0.01, R.dep / 1000)), fx = rear ? xr : xf;
    const bc = _DW_RK3_BODYC[R.q.t] || _DW_RK3_BODYC.other;
    if(R.q.t !== "blank" && R.q.t !== "cm") K.box(g, rear ? fx + dq / 2 : fx - dq / 2, 0, zb + 0.001, dq, DW_RK3_BODY / 1000, hh - 0.002, bc);
    else K.box(g, rear ? fx + 0.01 : fx - 0.01, 0, zb, 0.02, DW_RK3_BODY / 1000, hh, bc);
    // the panel: a thin plate in front of the rails, its picture on the face
    const fw = DW_RK3_FACE / 1000, px = rear ? fx - 0.0032 : fx + 0.0032;
    K.box(g, rear ? fx - 0.0015 : fx + 0.0015, 0, zb, 0.003, fw, hh, "#59626B");
    _dwRk3Pic(g, dwRk3FaceCanvas(R, O.lbl, 3), `rk_u${R.i + 1}${O.lbl ? "" : "n"}`, px, -fw / 2, fw / 2, zb, zb + hh, rear);
  });
  // ── PDU strips (0 U) at the back corners, when the rack has PDU A / B ──
  if(!open2 && !wall && (p.pdua || p.pdub)){
    [["#C62828", -1, p.pdua], ["#1565C0", 1, p.pdub]].forEach(([c, s, on]) => {
      if(!on) return;
      const x = xr - 0.05, y = s * (W / 2 - 0.06), zt = Math.min(H - 0.15, z1), zbP = Math.max(base + 0.1, z0);
      K.box(g, x, y, zbP, 0.045, 0.055, zt - zbP, c);
      for(let z = zbP + 0.08; z < zt - 0.05; z += 0.09) K.box(g, x + 0.0228, y, z, 0.002, 0.035, 0.04, "#101418");
    });
  }
  // ── the tag plate on the top of the front frame ──
  if(O.lbl && !open2){
    const tw = Math.min(W - 0.12, 0.36), th = 0.03, cv = dwRk3TagCanvas(g.name, tw * 1000, th * 1000);
    _dwRk3Pic(g, cv, "rk_tag", D / 2 + 0.0015, -tw / 2, tw / 2, H - 0.037, H - 0.037 + th, false);
  } else if(O.lbl && open2){
    const tw = 0.3, th = 0.03, cv = dwRk3TagCanvas(g.name, tw * 1000, th * 1000);
    _dwRk3Pic(g, cv, "rk_tag", xf + 0.0015, -tw / 2, tw / 2, H - 0.037, H - 0.037 + th, false);
  }
  // ── doors ──
  if(!open2 && !open4 && O.door !== "hidden"){
    const ang = O.door === "open" ? -100 * Math.PI / 180 : 0, dh = H - base - 0.05, dz = base + 0.005;
    const mkDoor = (hx, hy, dirY, rearDoor) => {
      const pv = new T.Group(); pv.position.set(hx, hy, 0); pv.rotation.z = ang * (rearDoor ? 1 : 1); g.add(pv);
      const sx = rearDoor ? 0.011 : -0.011, Wd = W - 0.006, yc = dirY * Wd / 2;
      // frame bars
      K.box(pv, sx, yc, dz, 0.022, Wd, 0.03, frame); K.box(pv, sx, yc, dz + dh - 0.03, 0.022, Wd, 0.03, frame);
      K.box(pv, sx, dirY * 0.015, dz, 0.022, 0.03, dh, frame); K.box(pv, sx, dirY * (Wd - 0.015), dz, 0.022, 0.03, dh, frame);
      if(out) K.box(pv, sx, yc, dz + 0.03, 0.018, Wd - 0.06, dh - 0.06, "#BCC2C9");
      else if(rearDoor) K.box(pv, sx, yc, dz + 0.03, 0.006, Wd - 0.06, dh - 0.06, "#2B3036", {op:0.55});       // perforated steel
      else K.box(pv, sx, yc, dz + 0.03, 0.006, Wd - 0.06, dh - 0.06, "#30404F", {op:0.3});                     // smoked glass
      // handle and lock on the free edge
      const hxo = rearDoor ? -0.026 : 0.026;
      K.box(pv, sx + hxo, dirY * (Wd - 0.05), dz + dh * 0.46, 0.02, 0.022, 0.18, "#B0B6BC");
    };
    mkDoor(D / 2, -W / 2, 1, false);                                                         // front, hinged on the left
    if(!wall) mkDoor(-D / 2, W / 2, -1, true);                                               // rear, hinged on its left
  }
  g.traverse(m => { if(m.isMesh){ m.castShadow = !(m.material && m.material.transparent); m.receiveShadow = true; } });
  return {g, G, W, D, H, units:Rs};
}

// ── A scene to photograph the model in, without the 3D view ─────────────────
function _dwRk3Scene(Mo){
  const T = THREE, scene = new T.Scene();
  scene.background = new T.Color("#FFFFFF");
  const hemi = new T.HemisphereLight(0xffffff, 0xc3cbd3, 0.78); scene.add(hemi);
  const amb = new T.AmbientLight(0xffffff, 0.12); scene.add(amb);
  const sun = new T.DirectionalLight(0xffffff, 0.42); scene.add(sun); scene.add(sun.target);
  scene.add(Mo.g);
  const ground = new T.Mesh(new T.PlaneGeometry(40, 40), new T.MeshLambertMaterial({color:new T.Color("#F1F3F5")}));
  ground.receiveShadow = true; ground.position.z = -0.0005; scene.add(ground);
  Mo.g.updateMatrixWorld(true);
  return {scene, sun, ground, Mo};
}
function _dwRk3Free(S){
  try{ if(S && S.Mo && S.Mo.g) _dw3Dispose(S.Mo.g); }catch(e){}
  try{ if(S && S.ground){ S.ground.geometry.dispose(); S.ground.material.dispose(); } }catch(e){}
}
// An orthographic camera for a view, fitted to the model; returns its
// aspect (width / height of what it sees) too.
function _dwRk3Cam(S, view, aspect){
  const T = THREE, V = DW_RK3_VIEWS[view] || DW_RK3_VIEWS.iso;
  const box = new T.Box3().setFromObject(S.Mo.g), c = box.getCenter(new T.Vector3()), sz = box.getSize(new T.Vector3());
  const dir = new T.Vector3(V.dir[0], V.dir[1], V.dir[2]).normalize(), R = Math.max(sz.x, sz.y, sz.z) * 3 + 2;
  const cam = new T.OrthographicCamera(-1, 1, 1, -1, 0.01, R * 3);
  cam.up.set(0, 0, 1);
  cam.position.copy(c).addScaledVector(dir, R);
  cam.lookAt(c); cam.updateMatrixWorld(true);
  // the box's corners in the camera's frame give what it has to take in
  const inv = cam.matrixWorldInverse, v = new T.Vector3();
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  for(let i = 0; i < 8; i++){
    v.set(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z).applyMatrix4(inv);
    x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y);
  }
  const m = 0.06 * Math.max(x1 - x0, y1 - y0), w = x1 - x0 + 2 * m, h = y1 - y0 + 2 * m, own = w / h;
  const a = aspect || own, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  const hw = a >= own ? h * a / 2 : w / 2, hh = a >= own ? h / 2 : w / a / 2;
  cam.left = cx - hw; cam.right = cx + hw; cam.top = cy + hh; cam.bottom = cy - hh;
  cam.updateProjectionMatrix();
  // the sun from the front, up and to the left of the camera
  const sd = new T.Vector3(dir.x * 0.8 - 0.4 * dir.y, dir.y * 0.8 + 0.4 * dir.x, 1.1).normalize();
  S.sun.position.copy(c).addScaledVector(sd, R); S.sun.target.position.copy(c); S.sun.target.updateMatrixWorld();
  const sc = S.sun.shadow.camera, r = Math.max(sz.x, sz.y, sz.z) * 1.2;
  sc.left = -r; sc.right = r; sc.top = r; sc.bottom = -r; sc.near = 0.05; sc.far = R * 3; sc.updateProjectionMatrix();
  return {cam, aspect:own};
}
// The aspect each view would have, with no WebGL needed.
function _dwRk3Aspect(S, view){ return _dwRk3Cam(S, view).aspect; }
// Can this device draw WebGL at all?
let _dwRk3GL = null;
function dwRk3CanGL(){
  if(_dwRk3GL != null) return _dwRk3GL;
  try{ const cv = document.createElement("canvas"); const gl = cv.getContext("webgl2") || cv.getContext("webgl") || cv.getContext("experimental-webgl"); _dwRk3GL = !!gl; }catch(e){ _dwRk3GL = false; }
  return _dwRk3GL;
}
// A picture of the model: a PNG data URL, or "" when there is no WebGL.
function _dwRk3Shot(S, view, w, h){
  if(!dwRk3CanGL()) return "";
  const T = THREE, cv = document.createElement("canvas");
  cv.width = w; cv.height = h;
  let Rn;
  try{ Rn = new T.WebGLRenderer({canvas:cv, antialias:true, preserveDrawingBuffer:true}); }catch(e){ return ""; }
  try{
    Rn.setPixelRatio(1); Rn.setSize(w, h, false);
    Rn.shadowMap.enabled = true; Rn.shadowMap.type = T.PCFSoftShadowMap;
    S.sun.castShadow = true; S.sun.shadow.mapSize.set(2048, 2048); S.sun.shadow.bias = -0.0005;
    const C = _dwRk3Cam(S, view, w / h);
    // v348: steel that shines and a softer light
    if(typeof dwRlDress === "function" && dwRlOk()) try{ S.hemi = S.hemi || S.scene.children.find(o => o.isHemisphereLight); S.size = 3; if(dwRlDress(S, Rn, {sky:false, keepSun:1, sun:1.0})){ Rn.toneMapping = T.NoToneMapping; if(!S.rlC){ S.ground.material.dispose(); S.ground.material = new T.ShadowMaterial({opacity:0.2}); S.scene.children.forEach(o => { if(o.isAmbientLight) o.intensity = 0.05; }); } S.rlC = dwRlSkin(S.scene, S.rlC); } }catch(e){ console.warn("rack picture", e); }
    Rn.render(S.scene, C.cam);
    return cv.toDataURL("image/png");
  }catch(e){ return ""; }
  finally{ try{ Rn.dispose(); Rn.forceContextLoss(); }catch(e){} }
}

// ════════════════════════════════════════════════════════════════════════════
//  FILES
// ════════════════════════════════════════════════════════════════════════════
function _dwRk3Opts(X){
  const o = X || {};
  return {door:DW_RK3_DOOR[o.door] ? o.door : "open", sides:o.sides !== false, lbl:o.lbl !== false, rearPdf:o.rearPdf !== false};
}
function _dwRk3Base(it, d){ return (dwFileBase(d) + " " + _dwRk3Name(it)).replace(/[\\/:*?"<>|]+/g, "-").trim(); }
// kind: "png" | "glb" | "obj" | "pdf". Returns {data, name, mime} or throws.
async function dwRk3Make(it, d, kind, X){
  // the PDF is made even without the 3D library (its 2D views and list need none)
  if(kind === "pdf") return dwRk3Pdf(it, d, X);
  if(!await needLib("THREE", "the rack 3D")) return null;
  const O = _dwRk3Opts(X), base = _dwRk3Base(it, d) + " 3D";
  const side = kind === "png" && X && X.view === "side";
  const Mo = dwRk3Model(it, d, {door:side && O.door === "open" ? "closed" : O.door, sides:O.sides, lbl:O.lbl});
  const S = _dwRk3Scene(Mo);
  try{
    if(kind === "png"){
      if(!dwRk3CanGL()) throw new Error("This device's browser does not offer WebGL, so it cannot draw the 3D picture. The PDF (2D elevations and unit list), GLB and OBJ still work here.");
      const vw = DW_RK3_VIEWS[X && X.view] ? X.view : "iso", a = _dwRk3Aspect(S, vw), big = Math.max(800, Math.min(4000, Number(X && X.px) || 2400));
      const w = Math.round(a >= 1 ? big : big * a), h = Math.round(a >= 1 ? big / a : big);
      const url = _dwRk3Shot(S, vw, w, h);
      if(!url) throw new Error("The 3D picture could not be drawn on this device (its graphics refused). Try again with fewer apps open, or use GLB / OBJ.");
      return {data:new Blob([_dwUnB64(url.split(",")[1] || "")], {type:"image/png"}), name:base + DW_RK3_VIEWS[vw].f + ".png", mime:"image/png", w, h};
    }
    const M = _dw3xTris({root:Mo.g});
    if(!M.groups.length) throw new Error("The rack's 3D model is empty");
    const nm = (dwFileBase(d) + " " + _dwRk3Name(it)).replace(/[^\w\- ]+/g, "_").trim() || "rack";
    if(kind === "glb") return {data:new Blob([dw3xGlb(M, _dwRk3Name(it))], {type:"model/gltf-binary"}), name:base + ".glb", mime:"model/gltf-binary", tris:M.verts / 3, M};
    if(kind === "obj"){
      const F = dw3xObj(M, nm);
      return {data:new Blob([dw3xZip([{name:nm + ".obj", data:F.obj}, {name:nm + ".mtl", data:F.mtl}].concat(F.tex || []))], {type:"application/zip"}), name:base + " OBJ.zip", mime:"application/zip", tris:M.verts / 3, M};
    }
    return null;
  } finally { _dwRk3Free(S); }
}

// ════════════════════════════════════════════════════════════════════════════
//  THE PDF SHEET
// ════════════════════════════════════════════════════════════════════════════
const DW_RK3_COLS = [["U", 0.09], ["SIDE", 0.07], ["TAG", 0.15], ["DEVICE", 0.2], ["MODEL", 0.17], ["PORTS", 0.11], ["POWER W", 0.08], ["KG", 0.06], ["DEPTH", 0.07]];
function _dwRk3Rows(it, d){
  return dwRk3Units(it, d).map(R => [_dwRk3URange(R) + (R.out ? " ⚠" : ""), R.rear ? "Rear" : "Front", R.tag, R.name, R.model, _dwRk3Ports(R), R.w ? Math.round(R.w).toLocaleString("en-GB") : "", R.kg != null ? dwRound(R.kg, 1) : "", R.q.t === "blank" || R.q.t === "cm" ? "" : String(R.dep)]);
}
// The page plan of one rack: how big the elevations are drawn, where the 3D
// views go, and how many unit rows fit on the first page and on the next.
function dwRk3Layout(it, d, paper, asp){
  const dd = Object.assign({}, d, {paper}), Gs = dwSheetGeom(dd, paper), A = Gs.area, f = Gs.f, G = _dwRk3Geo(it);
  const hd = 19 * f, foot = 7 * f, x0 = A.x + 4, y0 = A.y + foot, top = A.y + A.h - hd, H = top - y0;
  const mL = 16 * f, gap = 18 * f, labH = 14 * f;
  // the largest standard scale (ISO 5455) at which both elevations fit
  const scales = [5, 10, 20, 25, 50, 100];
  let N = 100;
  for(const n of scales){ const w = 2 * G.W / n + gap + mL * 2, h = G.H / n + labH + 6 * f; if(w <= A.w * 0.48 && h <= H){ N = n; break; } }
  const eW = 2 * G.W / N + gap + mL * 2, R = {x:x0 + eW + 6 * f, y:y0, w:A.x + A.w - 4 - (x0 + eW + 6 * f), top};
  // the 3D views in one row: their heights equal, their widths from the aspects
  const views = asp.map(a => a.v), gapI = 5 * f, sumA = asp.reduce((s, a) => s + a.a, 0);
  const imH = Math.max(30 * f, Math.min(H * 0.52, (R.w - gapI * (asp.length - 1)) / Math.max(0.2, sumA)));
  const imY = top - imH;
  const rh = Math.max(3.2, 4.2 * f), th = 6 * f;
  const sumH = 16 * f;                                      // budget lines under the table
  const tTop = imY - 9 * f, avail1 = tTop - th - (y0 + sumH);
  const rows1 = Math.max(0, Math.floor(avail1 / rh));
  const rowsN = Math.max(8, Math.floor((A.h - hd - foot - th - 8 * f) / rh));
  return {A, f, G, N, x0, y0, top, hd, eW, mL, gap, labH, R, views, asp, gapI, imH, imY, rh, th, tTop, rows1, rowsN, sumH, Gs};
}
// One rack's pages: [{it, part:0, rows:[…]}, {it, part:1, rows:[…]}…]
function dwRk3PageList(it, d, paper, asp){
  const L = dwRk3Layout(it, d, paper, asp), rows = _dwRk3Rows(it, d), out = [{it, part:0, rows:rows.slice(0, L.rows1), asp}];
  for(let i = L.rows1; i < rows.length; i += L.rowsN) out.push({it, part:out.length, rows:rows.slice(i, i + L.rowsN), from:i, asp});
  out.forEach(pg => { pg.n = out.length; });
  return out;
}
// The 2D elevation of one side, to scale: cabinet outline, 19" rails, U
// numbers, each unit with its face, the other side's units dashed, and the
// dimensions. (x, y) is the bottom-left of the cabinet; s = sheet mm per mm.
function dwRk3Elev(P, it, d, side, x, y, s, f, lbl){
  const G = _dwRk3Geo(it), W = G.W * s, H = G.H * s, U = G.U, us = DW_RK3_U * s, rb = y + G.uBot * s, cx = x + W / 2;
  const fw = DW_RK3_FACE * s, ry = DW_RK3_RAIL * s, rw = 15.9 * s, Rs = dwRk3Units(it, d), two = G.rt === "open2";
  // the cabinet
  P.style({stroke:DW_INK, fill:"#F4F6F9", lw:0.5}); P.path([[x, y, x + W, y, x + W, y + H, x, y + H]], true);
  if(G.base) { P.style({stroke:DW_INK, fill:"#DDE2E8", lw:0.25}); P.path([[x, y, x + W, y, x + W, y + G.base * s, x, y + G.base * s]], true); }
  P.style({stroke:DW_INK, lw:0.25}); P.path([[x, y + H - 40 * s, x + W, y + H - 40 * s]], false);
  // rails
  [-1, 1].forEach(k => { P.style({stroke:"#7A8899", fill:"#E3E8EE", lw:0.2}); P.path([[cx + k * ry - rw / 2, rb, cx + k * ry + rw / 2, rb, cx + k * ry + rw / 2, rb + U * us, cx + k * ry - rw / 2, rb + U * us]], true); });
  const step = us >= 2.4 ? 1 : us >= 1.2 ? 2 : 5;
  for(let u = 1; u <= U; u++){
    const yy = rb + us * (u - 1);
    P.style({stroke:"#C5CED8", lw:0.06}); P.path([[cx - ry, yy, cx + ry, yy]], false);
    if(lbl !== false && (u % step === 0 || u === 1)) P.text(String(u), cx - ry - rw / 2 - 0.8, yy + us / 2, {size:Math.min(2, Math.max(1, us * 0.62)), al:"r", va:"m", color:DW_MUTE});
  }
  // units: this side drawn, the other side dashed
  Rs.forEach(R => {
    if(R.out) return;
    const mine = two || (R.rear ? "r" : "f") === side, y0 = rb + (R.u0 - 1) * us, y1 = y0 + R.h * us;
    if(!mine){ P.style({stroke:"#8D99A6", lw:0.15, dash:[0.8, 0.5]}); P.path([[cx - fw / 2 + 0.3, y0 + 0.1, cx + fw / 2 - 0.3, y0 + 0.1, cx + fw / 2 - 0.3, y1 - 0.1, cx - fw / 2 + 0.3, y1 - 0.1]], true); return; }
    P.style({stroke:R.Q.c, fill:dwHexMix(R.Q.c, 0.8), lw:0.22}); P.path([[cx - fw / 2, y0 + 0.08, cx + fw / 2, y0 + 0.08, cx + fw / 2, y1 - 0.08, cx - fw / 2, y1 - 0.08]], true);
    const lw = fw * 0.34, sz = Math.min(2.1, (y1 - y0) * 0.55, Math.max(0.9, us * 0.72));
    let face = false;
    try{ face = typeof dwRkFace === "function" && dwRkFace(P, R.q, cx - fw / 2 + lw, y0 + 0.3, cx + fw / 2 - 0.6, y1 - 0.3, R.used, us); }catch(e){ face = false; }
    if(lbl !== false){
      const two2 = R.h >= 2 && R.model, ww = face ? lw - 1.6 : fw - 3;
      P.text(dwFitText(R.code || R.name, ww, sz, true), cx - fw / 2 + 1.2, (y0 + y1) / 2 + (two2 ? sz * 0.55 : 0), {size:sz, bold:true, va:"m", color:DW_INK});
      if(two2) P.text(dwFitText(R.model, ww, sz * 0.82, false), cx - fw / 2 + 1.2, (y0 + y1) / 2 - sz * 0.6, {size:sz * 0.82, va:"m", color:DW_MUTE});
    }
  });
  // dimensions: height on the left, width below, the U space on the right
  if(typeof _dwEnDim === "function"){
    _dwEnDim(P, x, y, x + W, y, -6 * f, String(Math.round(G.W)), f);
    if(side === "f") _dwEnDim(P, x, y, x, y + H, -6 * f, String(Math.round(G.H)), f);
    else _dwEnDim(P, x + W, rb, x + W, rb + U * us, 6 * f, `${U} U = ${Math.round(G.uSpace || U * DW_RK3_U)}`, f);
  }
}
// Placeholder for a 3D view that this device could not draw.
function _dwRk3NoPic(P, x, y, w, h, f, msg){
  P.style({stroke:"#C5CED8", fill:"#F7F9FB", lw:0.2, dash:[1, 0.6]}); P.path([[x, y, x + w, y, x + w, y + h, x, y + h]], true);
  const lines = dwWrap(msg, w - 6 * f, 2 * f, false, 6);
  lines.forEach((l, i) => P.text(l, x + w / 2, y + h / 2 + (lines.length / 2 - i - 0.5) * 2.9 * f, {size:2 * f, al:"c", color:DW_MUTE}));
}
function _dwRk3Table(P, rows, x, yTop, w, rh, th, f, cols){
  const C = cols || DW_RK3_COLS, num = cols ? -1 : 6, sz = Math.max(1.6, Math.min(2.3, rh * 0.52));
  P.style({fill:"#EEF3FB", stroke:null}); P.path([[x, yTop - th, x + w, yTop - th, x + w, yTop, x, yTop]], true);
  let cx = x;
  // v342: on a small sheet a text is drawn a little smaller before it is cut: "100%" read "10…",
  // and every tag "RK-01-…"
  const fitZ = (s, m, z, b) => { const e = dwTextEm(String(s), b); return e > 0 ? Math.max(z * 0.68, Math.min(z, m / e)) : z; };
  C.forEach(c => { P.text(c[0], cx + 1, yTop - th + 1.8 * f, {size:fitZ(c[0], c[1] * w - 1.4, Math.max(1.5, 1.8 * f), true), bold:true, color:DW_NAVY}); cx += c[1] * w; });
  let y = yTop - th;
  rows.forEach((r, i) => {
    if(i % 2){ P.style({fill:"#F7F9FC", stroke:null}); P.path([[x, y - rh, x + w, y - rh, x + w, y, x, y]], true); }
    let xx = x;
    r.forEach((v, k) => {
      const cw = C[k][1] * w, al = num >= 0 && k >= num ? "r" : "l", bold = cols ? k === 0 : k === 2;
      // v342: a text runs on over the empty cells after it (a CHECK was cut to one narrow column, its unit's name lost)
      let tw = cw; if(cols && k) for(let j = k + 1; j < r.length && (r[j] == null || r[j] === ""); j++) tw += C[j][1] * w;
      const bad = /⚠/.test(String(v)) || (cols && /^(CHECK)$/.test(String(r[0]))) || (cols && k === r.length - 1 && v && !/^OK$/.test(String(v)) && !/^rough/.test(String(v)));
      const s = String(v == null ? "" : v), z = fitZ(s, tw - 2, sz, bold);
      P.text(dwFitText(s, tw - 1.98, z, bold), al === "r" ? xx + cw - 1 : xx + 1, y - rh + (rh - sz) / 2 + 0.25 * sz, {size:z, bold, al, color:bad ? "#C62828" : DW_INK});
      xx += cw;
    });
    y -= rh;
    P.style({stroke:"#D5DCE4", lw:0.08}); P.path([[x, y, x + w, y]], false);
  });
  P.style({stroke:DW_LINE, lw:0.2}); P.path([[x, yTop, x + w, yTop], [x, y, x + w, y]], false);
  return y;
}
// One page of the rack's sheet. pg: {it, part, n, rows, asp}; ims: {view:{url,w,h}}.
function dwRk3Compose(P, d, pg, opt){
  const o = opt || {}, paper = o.paper || "A3", it = pg.it, X = _dwRk3Opts(o.X);
  const L = dwRk3Layout(it, d, paper, pg.asp || []), G = L.G, f = L.f, A = L.A, dd = Object.assign({}, d, {paper});
  P.page(L.Gs.W, L.Gs.H);
  const tag = _dwRk3Name(it);
  dwFrame(P, dd, L.Gs, {sheet:o.sheet, scaleText:pg.part ? "—" : `1 : ${L.N} (2D) · 3D NTS`, title:`${dwTitleOf(d)} — ${tag} rack elevation & 3D`, notes:false});
  P.text((pg.part ? `${tag} — UNIT LIST (CONTINUED)` : `${tag} — RACK ELEVATION & 3D VIEWS`), A.x + 4, A.y + A.h - 7, {size:4.2 * f, bold:true, color:DW_NAVY});
  const sub = [typeof DW_EN_TYPES !== "undefined" && DW_EN_TYPES[G.rt] ? DW_EN_TYPES[G.rt].lb : "19\" rack", typeof dwEnSizeText === "function" ? dwEnSizeText(it) : `${G.U} U`].filter(Boolean).join(" · ");
  P.text(dwFitText(sub, A.w * 0.7, 2.4 * f, false), A.x + 4, A.y + A.h - 7 - 6.2 * f, {size:2.4 * f, color:DW_MUTE});
  if(pg.part){
    _dwRk3Table(P, pg.rows, A.x + 4, A.y + A.h - L.hd - 2 * f, A.w - 8, L.rh, L.th, f);
    P.text(`Rows ${pg.from + 1}–${pg.from + pg.rows.length} of the unit list · front and rear views on sheet 1 of this rack.`, A.x + 4, A.y + 2.5 * f, {size:1.7 * f, color:DW_MUTE});
    return L.Gs;
  }
  // ── A, B: the 2D elevations to scale ──
  const s = 1 / L.N, eh = G.H * s, ew = G.W * s, ey = L.y0 + L.labH, ex = L.x0 + L.mL;
  const sides = G.rt === "open2" ? ["f"] : ["f", "r"];
  sides.forEach((sd, i) => {
    const x = ex + i * (ew + L.gap);
    const by = L.top - eh - 2 * f;
    dwRk3Elev(P, it, d, sd, x, by, s, f, X.lbl);
    const lab = `${String.fromCharCode(65 + i)}  ${sides.length === 1 ? "FRONT VIEW" : sd === "f" ? "FRONT" : "REAR"}${sides.length === 1 ? "" : " ELEVATION"}`;
    P.text(lab, x + ew / 2, by - 10.5 * f, {size:2.5 * f, bold:true, al:"c", color:DW_NAVY});
    P.text(`1 : ${L.N}`, x + ew / 2, by - 13.5 * f, {size:2 * f, al:"c", color:DW_MUTE});
  });
  // ── C…: the 3D views ──
  const ims = o.ims || {};
  let ix = L.R.x;
  (pg.asp || []).forEach((a, i) => {
    const w = a.a * L.imH, im = ims[a.v], lt = String.fromCharCode(65 + sides.length + i);
    if(im && im.url && typeof P.image === "function") P.image({url:im.url}, ix, L.imY, w, L.imH);
    else _dwRk3NoPic(P, ix, L.imY, w, L.imH, f, o.noLib ? "3D view: the 3D library is not on this phone yet (connect once and it is kept). The elevations, unit list and budget are complete." : o.noGL ? "3D view: this device's browser has no WebGL, so it could not draw it. The elevations, unit list and budget are complete." : "3D view in the PDF");
    P.style({stroke:"#C5CED8", lw:0.15}); P.path([[ix, L.imY, ix + w, L.imY, ix + w, L.imY + L.imH, ix, L.imY + L.imH]], true);
    P.text(dwFitText(`${lt}  ${DW_RK3_VIEWS[a.v].lb.toUpperCase()}`, w, 2.3 * f, true), ix + w / 2, L.imY - 3.4 * f, {size:2.3 * f, bold:true, al:"c", color:DW_NAVY});
    ix += w + L.gapI;
  });
  // ── the unit list and the budget ──
  const tw = L.R.w;
  P.text("UNIT LIST", L.R.x, L.tTop + 1.6 * f, {size:2.5 * f, bold:true, color:DW_NAVY});
  const all = _dwRk3Rows(it, d);
  const yEnd = _dwRk3Table(P, pg.rows, L.R.x, L.tTop, tw, L.rh, L.th, f);
  if(pg.n > 1) P.text(`+ ${all.length - pg.rows.length} more on the next sheet${pg.n > 2 ? "s" : ""}`, L.R.x + tw, yEnd - 3 * f, {size:1.8 * f, al:"r", color:DW_MUTE});
  if(!all.length) P.text("No equipment in this rack yet.", L.R.x + 1, L.tTop - L.th - 4 * f, {size:2.2 * f, color:DW_MUTE});
  let B = null; try{ B = typeof dwRkBudget === "function" ? dwRkBudget(it, d) : null; }catch(e){ B = null; }
  const used = B && B.S ? B.S.used : all.length, U = G.U;
  const line1 = [`${used} / ${U} U used (${Math.round(used * 100 / Math.max(1, U))}%)`, B && B.W ? `${Math.round(B.W).toLocaleString("en-GB")} W` : "", B && B.W ? `${Math.round(B.btu).toLocaleString("en-GB")} BTU/h` : "",
    B && B.kg ? `${dwRound(B.kg, 1)} kg${B.maxkg ? " of " + B.maxkg + " kg" : ""}` : "", B && B.deep ? `deepest ${B.deep.dep} mm in ${B.rd} mm` : ""].filter(Boolean).join(" · ");
  const warn = B && B.warn && B.warn.length ? "⚠ " + B.warn.join(" · ") : "";
  // the budget as a table: under the elevations, else under the unit list, else one line
  const BR = _dwRk3Budget(it, d), bh = L.th + BR.length * L.rh + 6 * f;
  const leftTop = L.top - G.H / L.N - 2 * f - L.labH - 3 * f, leftRoom = leftTop - L.y0, rightRoom = yEnd - 6 * f - L.y0;
  let placed = false;
  if(BR.length && leftRoom >= bh && L.eW - 4 >= 70 * f){ P.text("RACK BUDGET", L.x0, leftTop + 1.6 * f, {size:2.5 * f, bold:true, color:DW_NAVY}); _dwRk3Table(P, BR, L.x0, leftTop, L.eW - 4, L.rh, L.th, f, DW_RK3_BCOLS); placed = true; }
  else if(BR.length && rightRoom >= bh){ const t = yEnd - 7 * f; P.text("RACK BUDGET", L.R.x, t + 1.6 * f, {size:2.5 * f, bold:true, color:DW_NAVY}); _dwRk3Table(P, BR, L.R.x, t, tw, L.rh, L.th, f, DW_RK3_BCOLS); placed = true; }
  if(!placed){
    P.text(dwFitText(line1, tw, 2.2 * f, true), L.R.x, L.y0 + 9.5 * f, {size:2.2 * f, bold:true, color:DW_INK});
    if(warn) P.text(dwFitText(warn, tw, 1.9 * f, false), L.R.x, L.y0 + 5.6 * f, {size:1.9 * f, color:"#C62828"});
  }
  const notes = [`Elevations 1 : ${L.N} (ISO 5455), mm`, "1 U = 44.45 mm (EIA-310-E)", `3D views not to scale, ${DW_RK3_DOOR[X.door].toLowerCase()}`, "Labels TIA-606", "■ patched □ free port"];
  P.text(dwFitText(notes.join(" · "), A.w - 8, 1.7 * f, false), A.x + 4, A.y + 2.5 * f, {size:1.7 * f, color:DW_MUTE});
  return L.Gs;
}
// The rack's budget (41 · dwRkBudgetRows) for this rack alone.
const DW_RK3_BCOLS = [["ITEM", 0.13], ["VALUE", 0.42], ["LIMIT", 0.15], ["USE", 0.08], ["CHECK", 0.22]];
function _dwRk3Budget(it, d){
  if(typeof dwRkBudgetRows !== "function") return [];
  try{
    const dd = Object.assign({}, d, {items:(d.items || []).filter(x => x === it || !(dwKind(x.k) || {}).rack)});
    return dwRkBudgetRows(dd).rows.filter(r => Array.isArray(r));
  }catch(e){ return []; }
}
// The 3D views of the sheet: iso, then front and side (or front and rear).
function _dwRk3SheetViews(X){ return X && X.rearPdf === false ? ["iso", "front", "side"] : ["iso", "front", "rear"]; }
// Build the pictures for the sheet: {asp:[{v,a}], ims:{v:{url,w,h}}, noGL}
async function dwRk3SheetPics(it, d, X, paper){
  const O = _dwRk3Opts(X), views = _dwRk3SheetViews(O);
  if(!await needLib("THREE", "the rack 3D")) return {asp:views.map(v => ({v, a:v === "iso" ? 0.75 : 0.45})), ims:{}, noGL:true, noLib:true};
  const Mo = dwRk3Model(it, d, {door:O.door, sides:O.sides, lbl:O.lbl}), S = _dwRk3Scene(Mo);
  try{
    const asp = views.map(v => ({v, a:_dwRk3Aspect(S, v)})), ims = {}, gl = dwRk3CanGL();
    if(gl){
      const L = dwRk3Layout(it, d, paper || "A3", asp), pxmm = 12;
      for(const a of asp){
        const hmm = L.imH, wmm = a.a * hmm, k = Math.min(pxmm, 2400 / Math.max(wmm, hmm));
        const w = Math.max(200, Math.round(wmm * k)), h = Math.max(200, Math.round(hmm * k));
        const url = _dwRk3Shot(S, a.v, w, h);
        if(url) ims[a.v] = {url, w, h};
      }
    }
    return {asp, ims, noGL:!gl};
  } finally { _dwRk3Free(S); }
}
async function dwRk3Pdf(it, d, X){
  const paper = DW_PAPER[X && X.paper] ? X.paper : "A3", O = _dwRk3Opts(X);
  const pics = await dwRk3SheetPics(it, d, O, paper);
  const pages = dwRk3PageList(it, d, paper, pics.asp), P = new DwPdf();
  pages.forEach((pg, i) => dwRk3Compose(P, d, pg, {paper, sheet:`${i + 1} / ${pages.length}`, ims:pics.ims, noGL:pics.noGL, noLib:pics.noLib, X:O}));
  const data = await P.end({title:[d.sheetNo, _dwRk3Name(it) + " rack elevation & 3D"].filter(Boolean).join(" — "), author:dwMe(), subject:[d.project, "Rev " + (d.rev || "0")].filter(Boolean).join(" · ")});
  return {data, name:_dwRk3Base(it, d) + " rack elevation & 3D.pdf", mime:"application/pdf", pages:pages.length, noGL:pics.noGL};
}

// ════════════════════════════════════════════════════════════════════════════
//  IN THE DRAWING'S PDF: "Rack elevation and 3D views", one sheet set per rack
//  with equipment (ticked in the export panel like the other extra sheets).
// ════════════════════════════════════════════════════════════════════════════
window._dwRk3Pre = null;
if(typeof DW_MEP_SHEETS !== "undefined") DW_MEP_SHEETS.rk3 = {lb:"Rack elevation and 3D views", ck:"Rack elevation and 3D views", off:true};
function _dwRk3Filled(d){ return dwRk3Racks(d).filter(r => ((r.p || {}).eq || []).length); }
if(typeof dwMepSheetPages === "function"){
  const _dwRk3MSP = dwMepSheetPages;
  dwMepSheetPages = function(d, kind, per){
    if(kind !== "rk3") return _dwRk3MSP(d, kind, per);
    const paper = (window._dwEx && window._dwEx.paper) || d.paper || "A1", pre = window._dwRk3Pre || {};
    const out = [];
    _dwRk3Filled(d).forEach(r => { const pc = pre[r.id]; dwRk3PageList(r, d, paper, pc ? pc.asp : _dwRk3SheetViews().map(v => ({v, a:v === "iso" ? 0.75 : 0.4}))).forEach(pg => out.push(pg)); });
    return out;
  };
}
if(typeof dwComposeExtra === "function"){
  const _dwRk3CE = dwComposeExtra;
  dwComposeExtra = function(P, d, kind, chunk, opt){
    if(kind !== "rk3") return _dwRk3CE(P, d, kind, chunk, opt);
    const pc = (window._dwRk3Pre || {})[chunk.it.id] || {};
    return dwRk3Compose(P, d, chunk, Object.assign({}, opt, {paper:(opt && opt.paper) || d.paper || "A1", ims:pc.ims || {}, noGL:pc.noGL, noLib:pc.noLib, X:window._dwEx}));
  };
}
if(typeof dwBuildExport === "function"){
  const _dwRk3BE = dwBuildExport;
  dwBuildExport = async function(d, bg, X){
    const on = X && X.f === "pdf" && X.mep_rk3 === true && _dwRk3Filled(d).length;
    if(!on) return _dwRk3BE(d, bg, X);
    const pre = {}, paper = X.paper || d.paper || "A1";
    for(const r of _dwRk3Filled(d)){ try{ if(typeof dwBusyMsg === "function") dwBusyMsg(`Drawing ${_dwRk3Name(r)} in 3D…`); pre[r.id] = await dwRk3SheetPics(r, d, X, paper); }catch(e){ console.warn(e); } }
    window._dwRk3Pre = pre;
    try{ return await _dwRk3BE(d, bg, X); }
    finally { window._dwRk3Pre = null; }
  };
}

// ════════════════════════════════════════════════════════════════════════════
//  THE PANEL (from a rack's elevation, or Drawings ⋯ › Rack in 3D)
// ════════════════════════════════════════════════════════════════════════════
window._dwRk3 = window._dwRk3 || {view:"iso", door:"open", sides:true, lbl:true, rearPdf:true, paper:"A3"};
function _dwRk3MayExport(){
  const E = _dwE;
  return !!E && (E.canEdit || (typeof hasCap === "function" && hasCap("canExport")));
}
window.dwRk3Open = async function(id){
  const E = _dwE; if(!E) return;
  const racks = dwRk3Racks(E.d);
  const it = racks.find(r => r.id === id) || racks.find(r => r.id === E.rackId) || racks[0];
  if(!it) return toast("This drawing has no 19\" rack yet");
  E.rk3Id = it.id;
  const X = window._dwRk3, may = _dwRk3MayExport();
  const r = (k, v, lb) => `<label class="dw-tg"><input type="radio" name="dwRk3${k}" ${X[k] === v ? "checked" : ""} onchange="window._dwRk3.${k}='${v}';dwRk3Prev()"><span>${lb}</span></label>`;
  const c = (k, lb, note) => `<label class="dw-tg"><input type="checkbox" ${X[k] !== false ? "checked" : ""} onchange="window._dwRk3.${k}=this.checked;dwRk3Prev()"><span>${lb}${note ? `<em>${note}</em>` : ""}</span></label>`;
  const n = ((it.p || {}).eq || []).length;
  dwSheet(`${dwSheetHead("🧊 Rack in 3D", `${_dwRk3Name(it)}${typeof dwEnSizeText === "function" ? " · " + dwEnSizeText(it) : ""}`)}
  <div class="dw-body">
    ${racks.length > 1 ? `<select onchange="dwRk3Open(this.value)">${racks.map(x => `<option value="${_dwEsc(x.id)}" ${x.id === it.id ? "selected" : ""}>${_dwEsc(_dwRk3Name(x))}</option>`).join("")}</select>` : ""}
    <div class="dw-rk3-prev" id="dwRk3Prev"><div class="dw-note">Drawing the rack…</div></div>
    <div class="dw-sh">View</div>
    <div class="dw-tgs">${r("view", "iso", "Iso")}${r("view", "front", "Front")}${r("view", "rear", "Rear")}${r("view", "side", "Side")}${r("view", "isor", "Iso rear")}</div>
    <div class="dw-sh">Doors</div>
    <div class="dw-tgs">${r("door", "open", "Open")}${r("door", "closed", "Closed")}${r("door", "hidden", "Hidden")}</div>
    <div class="dw-tgs">${c("sides", "Side panels")}${c("lbl", "Labels", "unit names, U numbers, rack tag")}${c("rearPdf", "Rear view in the PDF", "else the right side")}</div>
    <div class="dw-2"><div><label class="dw-lbl">PDF paper</label><select onchange="window._dwRk3.paper=this.value">${DW_RK3_PAPERS.map(pp => `<option ${pp === X.paper ? "selected" : ""}>${pp}</option>`).join("")}</select></div><div></div></div>
    <div class="dw-note">${n ? `${n} unit${n === 1 ? "" : "s"} from the rack's elevation, each with its real face.` : "This rack has no equipment yet: the files show the empty rack."} The PDF has the front and rear elevations to scale, the 3D views, the unit list and the budget. GLB and OBJ hold the rack alone, in metres. Made on this device, nothing is uploaded.</div>
  </div>
  <div class="dw-ft dw-ft-wrap"><button class="btn btn-secondary" onclick="dwSheetClose()">Close</button>
    ${may ? `<button class="btn btn-secondary" onclick="dwRk3Run('png')">⬇ PNG</button><button class="btn btn-secondary" onclick="dwRk3Run('glb')">⬇ GLB</button><button class="btn btn-secondary" onclick="dwRk3Run('obj')">⬇ OBJ</button><button class="btn btn-primary" onclick="dwRk3Run('pdf')">⬇ PDF sheet</button>` : `<span class="dw-note" style="margin:0">Exporting needs the Export or Edit drawings permission.</span>`}</div>`, {wide:true});
  dwRk3Prev();
};
let _dwRk3PrevN = 0;
window.dwRk3Prev = async function(){
  const E = _dwE, box = document.getElementById("dwRk3Prev"); if(!E || !box) return;
  const it = dwRk3Racks(E.d).find(r => r.id === E.rk3Id); if(!it) return;
  const my = ++_dwRk3PrevN, X = window._dwRk3;
  if(!await needLib("THREE", "the rack 3D")){ box.innerHTML = `<div class="dw-note">The 3D library is not on this device yet — connect once and it is saved for good.</div>`; return; }
  if(my !== _dwRk3PrevN) return;
  if(!dwRk3CanGL()){ box.innerHTML = `<div class="dw-note">⚠ This device's browser does not offer WebGL, so the 3D picture cannot be drawn here. The PDF (front and rear elevations, unit list, budget), GLB and OBJ still work.</div>`; return; }
  let url = "";
  const v0 = DW_RK3_VIEWS[X.view] ? X.view : "iso";
  const Mo = dwRk3Model(it, E.d, {door:v0 === "side" && X.door === "open" ? "closed" : X.door, sides:X.sides !== false, lbl:X.lbl !== false}), S = _dwRk3Scene(Mo);
  try{
    const v = v0, a = _dwRk3Aspect(S, v), big = 900;
    url = _dwRk3Shot(S, v, Math.round(a >= 1 ? big : big * a), Math.round(a >= 1 ? big / a : big));
  } catch(e){ console.warn(e); url = ""; }
  finally { _dwRk3Free(S); }
  if(my !== _dwRk3PrevN || !document.getElementById("dwRk3Prev")) return;
  box.innerHTML = url ? `<img src="${url}" alt="The rack in 3D">` : `<div class="dw-note">⚠ The 3D picture could not be drawn on this device. GLB, OBJ and the PDF still work.</div>`;
};
window.dwRk3Run = async function(kind){
  const E = _dwE; if(!E) return;
  if(!_dwRk3MayExport()) return toast("Exporting needs the Export or Edit drawings permission");
  const it = dwRk3Racks(E.d).find(r => r.id === E.rk3Id); if(!it) return;
  const X = Object.assign({}, window._dwRk3), back = () => dwRk3Open(it.id);
  dwBusy("Rack in 3D", kind === "pdf" ? "Drawing the sheet…" : "Building the model…");
  let out = null;
  try{
    await new Promise(r => setTimeout(r, 30));
    out = await dwRk3Make(it, E.d, kind, X);
  } catch(e){
    console.error(e);
    dwSheet(`${dwSheetHead("Rack 3D export")}<div class="dw-body"><p class="dw-p">${escapeHtml((e && e.message) || String(e))}</p></div><div class="dw-ft"><button class="btn btn-primary" onclick="dwRk3Open(${jsArg(it.id)})">OK</button></div>`);
    return;
  }
  if(!out){ back(); return; }
  dwDownload(out.data, out.name, out.mime);
  back();
  saveToast(kind === "pdf" ? `Rack sheet exported ✓${out.pages > 1 ? " — " + out.pages + " sheets" : ""}${out.noGL ? " (no 3D pictures on this device)" : ""}` : `Rack ${kind.toUpperCase()} exported ✓`);
};
// A button in the rack's elevation, and a line in Drawings ⋯.
if(typeof dwRkRackToolsHTML === "function"){
  const _dwRk3Tools = dwRkRackToolsHTML;
  dwRkRackToolsHTML = function(it, ed){
    const h = _dwRk3Tools(it, ed);
    if(typeof dwEnIsBox === "function" && dwEnIsBox(it)) return h;
    return `<button type="button" class="btn btn-sm btn-secondary dw-rk3-btn" onclick="dwRk3Open(${jsArg(it.id)})">🧊 Rack in 3D — pictures, PDF, GLB, OBJ</button>` + h;
  };
}
if(typeof dwRkMenuItems === "function"){
  const _dwRk3MI = dwRkMenuItems;
  const _dwRk3MD = dwRkMenuDo;
  dwRkMenuItems = function(d, ed){
    const out = _dwRk3MI(d, ed);
    if(dwRk3Racks(d).length) out.push({v:"rk3_open", label:"🧊 Rack in 3D — pictures, PDF sheet, GLB, OBJ"});
    return out;
  };
  dwRkMenuDo = function(v){
    if(v === "rk3_open"){ dwRk3Open(); return true; }
    return _dwRk3MD(v);
  };
}

// Answers when this file has loaded.
function _dwRack3dReady(){ return true; }
Object.assign(window, {DW_RK3_VIEWS, DwCvPaint, dwRk3Racks, dwRk3Units, dwRk3FaceCanvas, dwRk3RailCanvas, dwRk3Model, dwRk3Make, dwRk3Pdf, dwRk3Layout,
  dwRk3PageList, dwRk3Elev, dwRk3Compose, dwRk3SheetPics, dwRk3CanGL, _dwRack3dReady});
