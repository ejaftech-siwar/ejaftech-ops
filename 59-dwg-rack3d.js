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
  iso:{lb:"3D view", f:" 3D view", dir:[1, 0.42, 0.05]},
  front:{lb:"Front", f:" front", dir:[1, 0, 0]},
  rear:{lb:"Rear", f:" rear", dir:[-1, 0, 0]},
  side:{lb:"Right side", f:" side", dir:[0, 1, 0]},
  isor:{lb:"Iso view from the rear", f:" iso rear", dir:[-1, -0.4, 0.42]},
  close:{lb:"The patched units", f:" patching", dir:[1, 0, 0], part:1},                       // v375: near enough to read every port
  near:{lb:"The patching, seen from the left", f:" patching close", dir:[1, -0.46, 0.09], part:1, persp:1}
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
// ── The front of one unit, as it is made (v375): a dark panel, steel jacks with their numbers on a white strip, and on
// the left a white plate with the unit's short name in large letters, so that it is read at a glance. The rack's own tag is
// on the rack, not repeated on every unit. Millimetres, from the left and the bottom of the panel.
const DW_RK3_X0 = 145, DW_RK3_X1 = 463;      // where the ports of a face begin and end (86 puts the plugs there)
function dwRk3X0(t, lbl){ return lbl && t !== "blank" && t !== "cm" ? DW_RK3_X0 : DW_RK3_EAR + 4; }
const _DW_RK3_SKIN = {patch:["#3A424A", "#282E34"], odf:["#3A424A", "#282E34"], switch:["#4B5865", "#36414C"], router:["#4A5169", "#333A4E"], server:["#32383F", "#20252A"], nvr:["#32383F", "#20252A"], storage:["#32383F", "#20252A"],
  ups:["#30363C", "#1E2226"], pdu:["#30363C", "#1E2226"], cm:["#20252A", "#171B1F"], shelf:["#4F565E", "#3A4047"], blank:["#3D444B", "#31373D"], other:["#48515A", "#343B43"]};
// The lines of the plate: the short name, then what the unit is
function dwRk3Lines(R){
  const nm = String(R.q.n || "").trim(), cd = R.code || nm || R.name, own = nm && nm !== cd;
  return [cd, own ? nm : R.model || R.Q.lb, own ? R.model || R.Q.lb : R.model ? R.Q.lb : ""];
}
// What these pictures are drawn with, in millimetres from the left and the bottom
function _dwRk3Pen(cx, K, Hmm){
  const X = v => v * K, Y = v => (Hmm - v) * K;
  // f: a colour, or [top, bottom] of a shade; r: rounded corners
  const box = (a, b, c, d, r, f, st, lw) => {
    let g = f; if(Array.isArray(f)){ g = cx.createLinearGradient(0, Y(d), 0, Y(b)); g.addColorStop(0, f[0]); g.addColorStop(1, f[1]); }
    cx.beginPath(); if(r && cx.roundRect) cx.roundRect(X(a), Y(d), (c - a) * K, (d - b) * K, r * K); else cx.rect(X(a), Y(d), (c - a) * K, (d - b) * K);
    if(f){ cx.fillStyle = g; cx.fill(); } if(st){ cx.strokeStyle = st; cx.lineWidth = Math.max(0.5, (lw || 0.4) * K); cx.stroke(); }
  };
  const dot = (x, y, r, c) => { cx.beginPath(); cx.arc(X(x), Y(y), r * K, 0, 7); cx.fillStyle = c; cx.fill(); };
  const line = (a, b, c, d, w, col) => { cx.beginPath(); cx.moveTo(X(a), Y(b)); cx.lineTo(X(c), Y(d)); cx.strokeStyle = col; cx.lineWidth = Math.max(0.5, w * K); cx.stroke(); };
  const font = (z, b) => { cx.font = `${b === false ? 500 : 700} ${z * K}px Inter, "IBM Plex Sans Arabic", Arial, sans-serif`; };
  const tx = (s, x, y, z, col, al, b) => { font(z, b); cx.fillStyle = col; cx.textAlign = al || "center"; cx.textBaseline = "middle"; cx.fillText(s, X(x), Y(y) + z * K * 0.05); };
  // the largest size from z down to z1 at which s fits in w, then cut
  const fit = (s, w, z, z1, b) => { font(100, b); const e = cx.measureText(s).width / K / 100 || 1, q = Math.max(z1, Math.min(z, w / e)); if(e * q > w + 0.01){ let n = s.length; while(n > 1 && cx.measureText(s.slice(0, n) + "…").width / K / 100 * q > w) n--; s = s.slice(0, n).trimEnd() + "…"; } return [s, q]; };
  return {box, dot, line, tx, fit, cx, K, X, Y};
}
// The plate: the short name large, under it what the unit is, the colour of its kind on the edge. m: its middle, ph: its height
function _dwRk3PlateOn(N, R, m, ph){
  const {box, tx, fit, cx, K, X, Y} = N, L = dwRk3Lines(R), a = DW_RK3_EAR + 4, b = DW_RK3_X0 - 5, w = b - a - 11.5, tall = R.h > 1 && !!L[2];
  box(a, m - ph / 2, b, m + ph / 2, 2, ["#FFFFFF", "#F3F5F7"], "rgba(0,0,0,0.5)", 0.5);
  cx.save(); cx.beginPath(); if(cx.roundRect) cx.roundRect(X(a), Y(m + ph / 2), (b - a) * K, ph * K, 2 * K); else cx.rect(X(a), Y(m + ph / 2), (b - a) * K, ph * K); cx.clip(); box(a, m - ph / 2, a + 5.5, m + ph / 2, 0, R.Q.c); cx.restore();
  const n1 = fit(L[0], w, R.h > 1 ? 25 : 20.5, 10, true), z2 = R.h > 1 ? 10.5 : 9.6, n2 = fit(L[1] || "", w, z2, z2 * 0.78, true);
  tx(n1[0], a + 8.5, m + (tall ? ph * 0.23 : ph * 0.16), n1[1], "#0B0F13", "left"); tx(n2[0], a + 8.5, m - (tall ? ph * 0.1 : ph * 0.3), n2[1], "#2E3A44", "left");
  if(tall){ const n3 = fit(L[2], w, z2 * 0.9, z2 * 0.7, false); tx(n3[0], a + 8.5, m - ph * 0.34, n3[1], "#4C5963", "left"); }
}
const _dwRk3PlateH = h => Math.min(h * DW_RK3_U - 6.8, h > 1 ? 62 : 37.5);
// The plates of a rack by themselves, under one another on one picture (the walk, 86): {cv, w, at: [[unit, foot, top (parts of
// the picture's height), its height in mm]…]}
function dwRk3Plates(Rs, k){
  const L = Rs.filter(R => !R.out && R.q.t !== "blank" && R.q.t !== "cm"), w = DW_RK3_X0 - DW_RK3_EAR - 9, gap = 3, H = L.reduce((a, R) => a + _dwRk3PlateH(R.h) + gap, gap); if(!L.length) return null;
  const C = _dwRk3Canvas(w, H, k), at = []; if(!C.cx) return null; let y = H - gap; C.cx.translate(-(DW_RK3_EAR + 4) * C.k, 0); const N = _dwRk3Pen(C.cx, C.k, H);
  L.forEach(R => { const h = _dwRk3PlateH(R.h); _dwRk3PlateOn(N, R, y - h / 2, h); at.push([R, (y - h) / H, y / H, h]); y -= h + gap; }); return {cv:C.cv, w, at};
}
// lbl 2: the room for the plate is kept, without the plate, and the small lights are dark (the walk has its own)
function dwRk3FaceCanvas(R, lbl, k){
  const t = R.q.t, plain = t === "blank" || t === "cm", Hmm = R.h * DW_RK3_U - 0.8, Wmm = DW_RK3_FACE, C = _dwRk3Canvas(Wmm, Hmm, plain ? Math.min(1.6, k || 3) : k || 3), cx = C.cx;
  if(!cx) return C.cv;
  const K = C.k, ear = DW_RK3_EAR, sk = _DW_RK3_SKIN[t] || _DW_RK3_SKIN.other, {box, dot, line, tx} = _dwRk3Pen(cx, K, Hmm);
  // folded sheet steel, lighter on its upper edge, and the ears with their slots and screws
  box(0, 0, Wmm, Hmm, 0, sk); line(0, Hmm - 0.4, Wmm, Hmm - 0.4, 0.9, "rgba(255,255,255,0.30)"); line(0, 0.4, Wmm, 0.4, 0.9, "rgba(0,0,0,0.45)");
  [ear, Wmm - ear].forEach(x => { line(x, 1, x, Hmm - 1, 0.35, "rgba(0,0,0,0.35)"); line(x + 0.4, 1, x + 0.4, Hmm - 1, 0.3, "rgba(255,255,255,0.12)"); });
  for(let u = 0; u < R.h; u++) if(R.h < 3 || !u || u === R.h - 1) [6.35, 38.1].forEach(z => [ear / 2 + 0.4, Wmm - ear / 2 - 0.4].forEach(x => {
    const y = u * DW_RK3_U + z; box(x - 5, y - 3.1, x + 5, y + 3.1, 3.1, "#0C0E10"); dot(x, y, 3.3, "#9AA3AB"); dot(x - 0.5, y + 0.5, 2.6, "#D3D9DE"); line(x - 1.7, y - 1.7, x + 1.7, y + 1.7, 0.75, "#3B4248"); line(x - 1.7, y + 1.7, x + 1.7, y - 1.7, 0.75, "#3B4248"); }));
  const y1 = Hmm - 2.5, H = y1 - 2.5; if(lbl && lbl !== 2 && !plain) _dwRk3PlateOn(_dwRk3Pen(cx, K, Hmm), R, Hmm / 2, _dwRk3PlateH(R.h));
  const x0 = dwRk3X0(t, lbl), x1 = DW_RK3_X1, W = x1 - x0, at = id => dwPcFace(R.q, id, x0, 2.5, x1, y1, DW_RK3_U, 1), us = R.used, col = id => us && us.has(id) ? us.col && us.col.get(id) || "#43A047" : "";
  const jack = (x, y, w, h) => {
    box(x - w / 2, y - h / 2, x + w / 2, y + h / 2, 0.7, ["#DDE2E6", "#949DA4"], "rgba(0,0,0,0.55)", 0.3); const a = w * 0.39, b = h * 0.37; box(x - a, y - b, x + a, y + b, 0.3, ["#050607", "#15181B"]); box(x - a * 0.42, y - b - h * 0.07, x + a * 0.42, y - b + 0.2, 0, "#0A0C0E");
    if(K > 1.9) for(let i = 0; i < 8; i++) line(x - a * 0.72 + i * a * 1.44 / 7, y + b * 0.92, x - a * 0.72 + i * a * 1.44 / 7, y + b * 0.3, a * 0.09, "#C9A24B");
  };
  // Two rows of ports with cords: these leave over one of the rows and cover its numbers. Both numbers of a column then stand on
  // the free side, first the upper port on white, then the lower one on dark, each with the colour of its cord.
  const pair = (ids, pos, w, h, zs) => {
    const dn = !!R.under, k = Math.min(zs, (dy * 0.94 - 1.6) / 2.6), bh = k * 1.34; pos.forEach((p, i) => {
      const j = pos.findIndex((q, n) => n !== i && Math.abs(q[0] - p[0]) < 1 && q[1] < p[1] - 1); if(j < 0) return; const y = dn ? pos[j][1] - h / 2 - 1 - bh : p[1] + h / 2 + 1, e = dy * 0.47;
      [[ids[i], -e, 0, "#F6F8F9", "#0B0F13"], [ids[j], 0, e, "#1B3A6B", "#FFFFFF"]].forEach(([s, a, b, bg, fg]) => { box(p[0] + a, y, p[0] + b, y + bh, 0.5, bg); tx(s, p[0] + (a + b) / 2, y + bh * 0.48, k, fg); const c = col(s); if(c) box(p[0] + a, dn ? y - 1.3 : y + bh, p[0] + b, dn ? y : y + bh + 1.3, 0, c); });
    });
  };
  const led = (x, y, c, r) => { if(lbl === 2) return dot(x, y, r || 1.2, "#1B2126"); dot(x, y, (r || 1.2) * 1.7, c + "44"); dot(x, y, r || 1.2, c); };
  // how far apart the ports are: the next one in the row, or the row below
  const ids = dwRkPatchable(R.q) ? dwRkPortIds(R.q).filter(i => !/^S/.test(i)) : [], pos = ids.map(at), dy = pos.length > 1 ? Math.min(...pos.slice(1).map((p, i) => Math.abs(p[0] - pos[i][0]) > 1 ? Math.abs(p[0] - pos[i][0]) : 99)) : 20, rows = new Set(pos.map(p => Math.round(p[1]))).size || 1, rh = H / rows;
  if(t === "patch" || t === "odf"){
    // over the ports, or under them where the cords leave upwards and would lie over the numbers
    const w = Math.min(dy * 0.88, 15), h = Math.min(rh * 0.5, t === "odf" ? 9.6 : 12), sh = Math.min(8.6, rh * 0.3), z = Math.min(7, sh * 0.82, dy * 0.56), un = R.under && rows === 1, up = y => un ? y - h / 2 - 1.2 - sh : y + h / 2 + 1.2;
    // fibre adapters take the colour of their fibre: aqua for multimode, blue for single mode
    const cs = us && us.col ? [...us.col.values()] : [], ad = cs.includes("#17B3B5") ? "#159AA3" : cs.includes("#7E4FC0") ? "#7E4FC0" : cs.includes("#A8CF38") ? "#8FB52C" : cs.includes("#F07A1A") ? "#CDBF9B" : "#1F6FD0";
    // the white strip with the numbers, broken where the ports are in groups of six
    const two = rows === 2 && dy >= 12 && us && ids.some(k => us.has(k)); if(two) pair(ids, pos, w, h, 7); let a0 = 0; if(!two) pos.forEach((p, i) => { const q = pos[i + 1]; if(!q || Math.abs(q[1] - p[1]) > 1 || q[0] - p[0] > dy * 1.2){ box(pos[a0][0] - dy * 0.47, up(p[1]), p[0] + dy * 0.47, up(p[1]) + sh, 0.8, "#F6F8F9"); a0 = i + 1; } });
    pos.forEach((p, i) => {
      if(!two){ const c = col(ids[i]), y = up(p[1]); if(c) box(p[0] - dy * 0.42, un ? y + sh * 0.8 : y, p[0] + dy * 0.42, un ? y + sh : y + sh * 0.2, 0, c); tx(ids[i], p[0], y + sh * (un ? 0.42 : 0.58), z, "#0B0F13"); }
      if(t === "patch") return jack(p[0], p[1], w, h);
      box(p[0] - w / 2, p[1] - h / 2, p[0] + w / 2, p[1] + h / 2, 0.7, ad, "rgba(0,0,0,0.5)", 0.3); [-1, 1].forEach(s => { box(p[0] + s * w * 0.23 - w * 0.19, p[1] - h * 0.32, p[0] + s * w * 0.23 + w * 0.19, p[1] + h * 0.32, 0.3, "#07090A"); dot(p[0] + s * w * 0.23, p[1], w * 0.055, "#E9ECEF"); });
    });
  } else if(t === "switch" || t === "router"){
    const w = Math.min(dy * 0.82, 15.5), h = Math.min(rh * 0.62, 12.4), z = Math.min(5.6, dy * 0.46, (rh - h) * 0.74);
    const two = rows === 2 && dy >= 12 && us && ids.some(k => us.has(k)); if(two) pair(ids, pos, w, h, Math.min(5.2, (rh - h) * 0.6));
    pos.forEach((p, i) => { const on = us && us.has(ids[i]), upper = rows === 1 || i % 2 === 0, yn = upper ? p[1] + h / 2 + z * 0.6 : p[1] - h / 2 - z * 0.6; jack(p[0], p[1], w, h); if(!two) tx(ids[i], p[0], yn, z, "#FFFFFF"); if(dy > 14 && !(two && upper !== !!R.under)) [-1, 1].forEach(s => dot(p[0] + s * w * 0.4, yn, 1, on ? "#55E07F" : "#1B2126")); });
    const sf = dwRkSfpOf(R.q); for(let i = 1; i <= sf; i++){ const p = at("S" + i), g = i > 2 ? Math.abs(p[0] - at("S" + (i - 2))[0]) : 22, w2 = Math.min(g * 0.8, 15.5) / 2, hs = Math.min(5.4, H * 0.14); box(p[0] - w2, p[1] - hs, p[0] + w2, p[1] + hs, 0.5, ["#E3E7EA", "#A3ABB2"], "rgba(0,0,0,0.5)", 0.3); box(p[0] - w2 + 1.1, p[1] - hs + 1.3, p[0] + w2 - 1.1, p[1] + hs - 1.3, 0.2, ["#050607", "#1A1E22"]); if(g > 9) tx("S" + i, p[0], i % 2 ? p[1] + hs + 2.7 : p[1] - hs - 2.7, Math.min(4.6, g * 0.3), "#FFFFFF"); }
  } else if(t === "server" || t === "nvr" || t === "storage"){
    // drive bays: carriers with a vent, a handle and two lights
    const n = t === "server" ? (R.h >= 2 ? 12 : 8) : t === "storage" ? (R.h >= 2 ? 12 : 4) : R.h >= 2 ? 8 : 4, r2 = R.h >= 2 ? Math.min(3, R.h) : 1, cols = Math.ceil(n / r2), a = x0 + 2, b = x1 - 34, cw = (b - a) / cols, bh = H / r2;
    for(let i = 0; i < n; i++){ const p = a + (i % cols) * cw, q = y1 - (Math.floor(i / cols) + 1) * bh, w = cw - 2.4, h = bh - 2.4; box(p, q + 1.2, p + w, q + 1.2 + h, 1, ["#5C666F", "#40474F"], "#0C0E10", 0.5); for(let j = 0; j < Math.floor((w - 16) / 3.4); j++) box(p + 4 + j * 3.4, q + 1.2 + h * 0.2, p + 5.9 + j * 3.4, q + 1.2 + h * 0.8, 0.8, "#15191D"); box(p + w - 9.5, q + 1.2 + h * 0.14, p + w - 6, q + 1.2 + h * 0.86, 1, ["#9FA8B0", "#6E7880"]); led(p + w - 2.8, q + 1.2 + h * 0.74, "#4FC3F7", 0.9); dot(p + w - 2.8, q + 1.2 + h * 0.5, 0.9, "#55E07F"); }
    const m = Hmm / 2; dot(x1 - 20, m + 5, 5.2, "#0C0E10"); dot(x1 - 20, m + 5, 4.1, "#3E464E"); led(x1 - 20, m + 5, "#55E07F", 1.1); [0, 1].forEach(i => box(x1 - 10, m - 9 + i * 10, x1 - 5.4, m - 2.5 + i * 10, 0.3, "#0A0C0E", "#8F989F", 0.4));
  } else if(t === "ups"){
    const m = Hmm / 2, dh = Math.min(Hmm - 12, 46), a = x0 + 6; box(a, m - dh / 2, a + 74, m + dh / 2, 2, "#0A0C0E", "#59626B", 0.6); box(a + 4, m - dh / 2 + 4, a + 56, m + dh / 2 - 4, 1, ["#14527E", "#0B3352"]);
    tx("ONLINE", a + 8, m + dh * 0.2, Math.min(8.5, dh * 0.24), "#CFEFFF", "left"); for(let i = 0; i < 5; i++) box(a + 8 + i * 8.4, m - dh * 0.24, a + 14.6 + i * 8.4, m - dh * 0.05, 0.4, i < 4 ? "#6FE39A" : "#2B5F7C"); [0.24, 0, -0.24].forEach((q, i) => { dot(a + 65, m + dh * q, Math.min(3.2, dh * 0.1), "#4A535B"); if(!i) led(a + 65, m + dh * q, "#55E07F", 1.1); });
    for(let y = 7; y < Hmm - 6; y += 5.2) box(a + 90, y, x1 - 4, y + 2.3, 1.1, "#0B0D0F");
  } else if(t === "pdu"){
    const n = Math.max(1, dwRkPortsOf(R.q)), a = x0 + 30, cw = (x1 - 2 - a) / n, w = Math.min(cw * 0.84, 28), m = Hmm / 2; box(x0 + 3, m - 9, x0 + 20, m + 9, 1, "#0C0E10", "#59626B", 0.4); box(x0 + 6, m - 6, x0 + 17, m + 6, 1, ["#E5484D", "#A3191E"]);
    for(let i = 0; i < n; i++){ const p = a + cw * (i + 0.5); box(p - w / 2, m - Math.min(11, w * 0.42), p + w / 2, m + Math.min(11, w * 0.42), 1.2, "#0A0C0E", "#6E7880", 0.5); [-0.26, 0, 0.26].forEach((q, j) => box(p + q * w - w * 0.035, m + (j === 1 ? w * 0.02 : -w * 0.14), p + q * w + w * 0.035, m + (j === 1 ? w * 0.22 : w * 0.06), 0, "#8F989F")); }
  } else if(t === "blank"){
    for(let u = 0; u < R.h; u++){ const y = (u + 0.5) * DW_RK3_U; if(u) line(ear + 1, u * DW_RK3_U, Wmm - ear - 1, u * DW_RK3_U, 0.5, "rgba(0,0,0,0.4)"); [-9, 0, 9].forEach(q => line(ear + 30, y + q, Wmm - ear - 30, y + q, 1.2, "rgba(0,0,0,0.2)")); }
  } else if(t !== "cm"){
    for(let i = 0; i < 26; i++) box(x0 + W * 0.3 + i * W * 0.024, Hmm * 0.24, x0 + W * 0.3 + i * W * 0.024 + 3, Hmm * 0.76, 1.4, "#14181C"); led(x1 - 6, Hmm / 2, "#55E07F", 1.4);
  }
  return C.cv;
}
// A 19" rail with its square holes, three in each U.
function dwRk3RailCanvas(U, k){
  const Wmm = 22, Hmm = U * DW_RK3_U, C = _dwRk3Canvas(Wmm, Hmm, k || 2), cx = C.cx;
  if(!cx) return C.cv;
  const P = new DwCvPaint(cx, C.k, Hmm);
  P.style({fill:"#AEB6BD"}); P.path([[0, 0, Wmm, 0, Wmm, Hmm, 0, Hmm]], true);
  for(let u = 0; u < U; u++){
    [6.35, 22.225, 38.1].forEach(z => { const y = u * DW_RK3_U + z; P.style({fill:"#2B3036"}); P.path([[6.25, y - 4.75, 15.75, y - 4.75, 15.75, y + 4.75, 6.25, y + 4.75]], true); });
    P.style({stroke:"#7D8790", lw:0.35}); P.path([[0, u * DW_RK3_U, Wmm, u * DW_RK3_U]], false);
  }
  return C.cv;
}
// The U numbers, n of them from u0 up, on the strip that is stuck on the frame beside the rails: there no ear and no cord
// covers them. Every fifth is dark, to count by.
function dwRk3StripCanvas(u0, n, wmm, k){
  const Hmm = n * DW_RK3_U, C = _dwRk3Canvas(wmm, Hmm, k || 4), cx = C.cx;
  if(!cx) return C.cv;
  const K = C.k, z = Math.min(22, wmm * 0.68);
  cx.fillStyle = "#F7F9FA"; cx.fillRect(0, 0, C.cv.width, C.cv.height); cx.textAlign = "center"; cx.textBaseline = "middle"; cx.font = `700 ${z * K}px Inter, Arial, sans-serif`;
  for(let i = 0; i < n; i++){
    const u = u0 + i, y = (Hmm - (i + 1) * DW_RK3_U) * K, five = u % 5 === 0;
    if(five){ cx.fillStyle = "#1B3A6B"; cx.fillRect(0, y, wmm * K, DW_RK3_U * K); }
    cx.fillStyle = "#7D8790"; cx.fillRect(0, y - 0.4 * K, wmm * K, 0.8 * K);
    cx.fillStyle = five ? "#FFFFFF" : "#0B0F13"; cx.fillText(String(u), wmm / 2 * K, y + (DW_RK3_U / 2 + z * 0.05) * K);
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
// Where the strip with the U numbers stands: y = its middle, w = its width, mm. On the corner posts of the frame, or
// beside the units on a two-post rack.
function dwRk3Strip(G){ return G.rt === "open2" ? {y:268, w:32} : {y:G.W / 2 - 17.5, w:33}; }
// o: {door:"open"|"closed"|"hidden", sides:true, lbl:true, sideOff:false, k: pixels per mm of the fronts}
function dwRk3Model(it, d, o){
  const T = THREE, O = Object.assign({door:"open", sides:true, lbl:true, sideOff:false, k:3}, o || {});
  const G = _dwRk3Geo(it), p = it.p || {}, rt = G.rt, U = G.U || 42;
  const W = G.W / 1000, D = G.D / 1000, H = G.H / 1000, base = (G.base || 0) / 1000, uBot = G.uBot / 1000, us = DW_RK3_U / 1000;
  const mat = (c, x) => { const m = new T.MeshLambertMaterial(Object.assign({color:new T.Color(c)}, x || {})); return m; };
  const K = _dw3MdKit(mat), g = new T.Group();
  g.name = _dwRk3Name(it);
  const out = rt === "out19", open2 = rt === "open2", open4 = rt === "open4", wall = rt === "wall", frame = out ? "#AEB5BD" : "#1E2328";
  const panelC = out ? "#C9CED4" : "#262B31", cl = U * us;
  // v375: what stands above or in front of the units and would throw its shadow over their names
  const lit = m => { if(m) m.userData.lit = 1; return m; };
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
    [-1, 1].forEach(sx => [-1, 1].forEach(sy => lit(K.box(g, sx * (D / 2 - post / 2), sy * (W / 2 - post / 2), base, post, post, H - base - 0.04, frame))));
    lit(K.box(g, 0, 0, H - 0.04, D, W, 0.04, frame));                                      // top frame
    if(!open4){
      // roof panel with the cable entry brush and two fans
      K.box(g, 0, 0, H - 0.004, D - 0.02, W - 0.02, 0.004, panelC);
      K.box(g, -D * 0.22, 0, H, D * 0.26, W * 0.55, 0.006, "#0E1013");
      if(!wall) [-1, 1].forEach(s => { K.cyl(g, D * 0.18, s * W * 0.2, H, 0.07, 0.006, "#3B4248", "z"); K.cyl(g, D * 0.18, s * W * 0.2, H + 0.006, 0.02, 0.004, "#15191E", "z"); });
      if(O.sides) [-1, 1].forEach(s => { if(O.sideOff && s > 0) return; K.box(g, 0, s * (W / 2 - 0.008), Math.max(0, base - 0.008), D - 0.07, 0.012, H - Math.max(0, base - 0.008) - 0.03, panelC); });
      // seen from the front: the dark inside of the cabinet, and the covers from the rails to its sides
      const m = new T.MeshBasicMaterial({color:new T.Color("#14181C")}); m.name = "rk_in"; const y = W / 2 - 0.02, yr = DW_RK3_RAIL / 1000 + 0.008;
      const zl = Math.max(0.001, base - 0.004), zh = H - 0.02; _dwRk3Quad(g, [[-D / 2 + 0.03, -y, zl], [-D / 2 + 0.03, y, zl], [-D / 2 + 0.03, y, zh], [-D / 2 + 0.03, -y, zh]], m);
      if(!wall){ const b = xf - 0.013; _dwRk3Quad(g, [[b, yr, zl], [b, -yr, zl], [b, -yr, zh], [b, yr, zh]], m); }      // and from behind
      if(!wall && y - yr > 0.02) [-1, 1].forEach(s => K.box(g, xf - 0.012, s * (yr + y) / 2, zl, 0.0016, y - yr, zh - zl, "#2A3036"));
      if(wall){ K.box(g, -D / 2 + 0.006, 0, base + 0.01, 0.012, W - 0.07, H - base - 0.06, panelC); [0.15, 0.85].forEach(t => K.box(g, -D / 2 - 0.012, 0, H * t, 0.024, W * 0.7, 0.03, "#6B747D")); }
      if(out && G.roof) K.box(g, 0, 0, H, D + 0.04, W + 0.04, 0.05, "#B4BAC2");
      if(out) [-1, 1].forEach(s => { if(O.sides && !(O.sideOff && s > 0)) K.slats(g, D * 0.1, s * (W / 2 + 0.002), H * 0.55, "y", D * 0.4, H * 0.18, 8, "#9AA2AA", 0.006); });
    } else {
      K.box(g, 0, 0, base, D, W, 0.04, frame);                                              // bottom frame
    }
  }
  // ── 19" rails, with holes and U numbers ──
  const z0 = uBot, z1 = uBot + cl, ry = DW_RK3_RAIL / 1000, rw = 0.022;
  const rails = open2 ? [[xf, false]] : [[xf, false], [xr, true]], rcv = dwRk3RailCanvas(U, Math.min(2, O.k));
  rails.forEach(([x, rear], ri) => {
    [-1, 1].forEach(s => {
      K.box(g, x - (rear ? -0.008 : 0.008), s * ry, z0, 0.016, 0.0159, cl, "#8E979F");
      _dwRk3Pic(g, rcv, `rk_rail${ri}${s < 0 ? "L" : "R"}`, x + (rear ? -0.0005 : 0.0005), s * ry - rw / 2, s * ry + rw / 2, z0, z1, rear);
    });
  });
  // v375: the U numbers beside the rails, on the frame, on both sides, front and rear
  if(O.lbl){
    const N = dwRk3Strip(G), px = open2 ? 0.0358 : D / 2 + 0.0008, n = 14;
    for(let u = 1; u <= U; u += n){
      const m = Math.min(n, U - u + 1), cv = dwRk3StripCanvas(u, m, N.w, Math.min(5, O.k + 1)), a = z0 + (u - 1) * us, b = a + m * us;
      [-1, 1].forEach(s => (open2 ? [0] : [0, 1]).forEach(r => { const y = s * N.y / 1000, w = N.w / 2000; _dwRk3Pic(g, cv, `rk_u${u}`, r ? -px : px, y - w, y + w, a, b, !!r); }));
    }
  }
  // ── the units ──
  const Rs = dwRk3Units(it, d), inner = Math.max(0.1, (open2 ? Math.max(0.36, D) : xf - xr) + (open2 ? 0 : 0.02));
  Rs.forEach(R => {
    if(R.out) return;
    const zb = uBot + (R.u0 - 1) * us + 0.0004, hh = R.h * us - 0.0008, rear = R.rear;
    const dq = Math.max(0.02, Math.min(inner - 0.01, R.dep / 1000)), fx = rear ? xr : xf;
    const bc = _DW_RK3_BODYC[R.q.t] || _DW_RK3_BODYC.other; R.under = !!(O.under && O.under[R.E ? R.E.key : "#" + R.i]);
    if(R.q.t !== "blank" && R.q.t !== "cm") K.box(g, rear ? fx + dq / 2 : fx - dq / 2, 0, zb + 0.001, dq, DW_RK3_BODY / 1000, hh - 0.002, bc);
    else K.box(g, rear ? fx + 0.01 : fx - 0.01, 0, zb, 0.02, DW_RK3_BODY / 1000, hh, bc);
    // the panel: a thin plate in front of the rails, its picture on the face
    const fw = DW_RK3_FACE / 1000, px = rear ? fx - 0.0032 : fx + 0.0032;
    K.box(g, rear ? fx - 0.0015 : fx + 0.0015, 0, zb, 0.003, fw, hh, "#59626B");
    _dwRk3Pic(g, dwRk3FaceCanvas(R, O.lbl, O.k), `rk_f${R.i + 1}${O.lbl ? "" : "n"}`, px, -fw / 2, fw / 2, zb, zb + hh, rear);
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
  const Dr = rkdOf(it);      // v384: the kind of each door, one or two leaves (42)
  if(Dr && O.door !== "hidden"){
    const ang = O.door === "open" ? -100 * Math.PI / 180 : 0, dh = H - base - 0.05, dz = base + 0.005;
    const mkDoor = (hx, hy, dirY, rearDoor, q, lock) => {
      const turn = ang * dirY * (rearDoor ? -1 : 1);
      const pv = new T.Group(); pv.position.set(hx, hy - (ang ? dirY * 0.024 : 0), 0); pv.rotation.z = turn; g.add(pv);      // an open door stands clear of the post beside it
      const sx = rearDoor ? 0.011 : -0.011, Wd = (q.two ? W / 2 : W) - 0.006, yc = dirY * Wd / 2;
      // frame bars
      K.box(pv, sx, yc, dz, 0.022, Wd, 0.03, frame); K.box(pv, sx, yc, dz + dh - 0.03, 0.022, Wd, 0.03, frame);
      K.box(pv, sx, dirY * 0.015, dz, 0.022, 0.03, dh, frame); K.box(pv, sx, dirY * (Wd - 0.015), dz, 0.022, 0.03, dh, frame);
      if(q.k === "solid") K.box(pv, sx, yc, dz + 0.03, 0.018, Wd - 0.06, dh - 0.06, out ? "#BCC2C9" : "#3A424A");
      else if(q.k === "glass") K.box(pv, sx, yc, dz + 0.03, 0.006, Wd - 0.06, dh - 0.06, "#30404F", {op:0.3});      // smoked glass
      else { const m = K.box(pv, sx, yc, dz + 0.03, 0.004, Wd - 0.06, dh - 0.06, "#2B3036", {op:0.55}), tx = _dwRk3Mesh(Wd - 0.06, dh - 0.06); if(m && tx) m.material = tx; }      // perforated steel
      // handle and lock on the free edge
      const hxo = rearDoor ? -0.026 : 0.026;
      if(lock) K.box(pv, sx + hxo, dirY * (Wd - 0.05), dz + dh * 0.46, 0.02, 0.022, 0.18, "#B0B6BC"); if(ang) pv.traverse(lit);      // v375: an open door throws no shadow over the names
    };
    [[Dr.f, 1], [Dr.r, -1]].forEach(([q, s]) => {
      if(!q || q.k === "none") return;
      if(q.k === "cool"){      // a door with a water coil: its case behind the rack, fins, two hoses
        const t = q.d / 1000, x = -D / 2 - t / 2; [-1, 1].forEach(b => K.box(g, x, b * (W / 2 - 0.025), dz, t, 0.05, dh, frame)); K.box(g, x, 0, dz, t, W - 0.1, 0.07, frame); K.box(g, x, 0, dz + dh - 0.05, t, W - 0.1, 0.05, frame); K.box(g, x, 0, dz + 0.07, 0.04, W - 0.1, dh - 0.12, "#98A3AB");
        for(let i = 1; i < 24; i++) K.box(g, x - 0.022, 0, dz + 0.07 + (dh - 0.12) * i / 24, 0.004, W - 0.1, 0.004, "#5E6A73"); [["#1565C0", 0.07], ["#C62828", 0.14]].forEach(([c, o]) => { K.cyl(g, -D / 2 - t - 0.03, W / 2 - o, dz + 0.05, 0.016, 0.06, c, "x"); K.cyl(g, -D / 2 - t - 0.06, W / 2 - o, 0, 0.016, dz + 0.06, "#20262C", "z"); }); return;
      }
      rkdLeaves(q, W, s).forEach(v => mkDoor(s * D / 2, v.hinge * W / 2, -v.hinge, s < 0, q, v.lock));      // one leaf: hinged on the left as one stands before it
    });
  }
  g.traverse(m => { if(m.isMesh){ m.castShadow = !m.userData.lit && !(m.material && (m.material.transparent || m.material.name === "rk_in")); m.receiveShadow = true; } });
  return {g, G, W, D, H, units:Rs};
}

// v384: round holes in sheet steel, for a door of that width and height; they can be seen through
let _dwRk3Ms = null;
function _dwRk3Mesh(w, h){
  const T = THREE; if(typeof document === "undefined") return null; if(!_dwRk3Ms){ const c = document.createElement("canvas"); c.width = c.height = 64; const x = c.getContext && c.getContext("2d"); if(!x || !x.createRadialGradient) return null; x.fillStyle = "#2B3036"; x.fillRect(0, 0, 64, 64); x.globalCompositeOperation = "destination-out"; [[16, 16], [48, 16], [0, 48], [32, 48], [64, 48]].forEach(([a, b]) => { x.beginPath(); x.arc(a, b, 12.5, 0, 6.3); x.fill(); }); x.globalCompositeOperation = "source-over"; _dwRk3Ms = c; }
  const t = new T.CanvasTexture(_dwRk3Ms); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(Math.max(1, Math.round(w / 0.022)), Math.max(1, Math.round(h / 0.022))); t.anisotropy = 8; const m = new T.MeshLambertMaterial({map:t, transparent:true, opacity:0.98, side:T.DoubleSide, depthWrite:false}); m.name = "Perforated door"; return m;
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
function _dwRk3Cam(S, view, aspect, o){
  const T = THREE, V = DW_RK3_VIEWS[view] || DW_RK3_VIEWS.iso;
  if(V.part) return _dwRk3CamPart(S, V, aspect, o);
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
  const m = 0.022 * Math.max(x1 - x0, y1 - y0), w = x1 - x0 + 2 * m, h = y1 - y0 + 2 * m, own = w / h;
  const a = aspect || own, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  const hw = a >= own ? h * a / 2 : w / 2, hh = a >= own ? h / 2 : w / a / 2;
  cam.left = cx - hw; cam.right = cx + hw; cam.top = cy + hh; cam.bottom = cy - hh;
  cam.updateProjectionMatrix();
  _dwRk3Sun(S, dir, c, R, Math.max(sz.x, sz.y, sz.z) * 1.2);
  return {cam, aspect:own};
}
// The light comes from beside the eye, a little from the left and above: v375, from high above, every unit lay in the shadow
// of the one over it and of the frame, and its name was grey on grey.
function _dwRk3Sun(S, dir, c, R, r){
  const T = THREE, h = Math.hypot(dir.x, dir.y) || 1, x = dir.x / h, y = dir.y / h, sd = new T.Vector3(x * 0.94 + 0.3 * y, y * 0.94 - 0.3 * x, 0.42).normalize();
  S.sun.position.copy(c).addScaledVector(sd, R); S.sun.target.position.copy(c); S.sun.target.updateMatrixWorld();
  const sc = S.sun.shadow.camera; sc.left = -r; sc.right = r; sc.top = r; sc.bottom = -r; sc.near = 0.05; sc.far = R * 3; sc.updateProjectionMatrix();
}
// v375: near to a part of the rack: o.u = [the lowest U, the highest U] in the picture (else the patched units). Straight from
// the front the whole width is in it; from the left it is seen as by somebody standing before the rack.
function _dwRk3CamPart(S, V, aspect, o){
  const T = THREE, M = S.Mo, G = M.G, us = DW_RK3_U / 1000, u = o && o.u || M.near || [1, G.U], z0 = G.uBot / 1000 + (u[0] - 1) * us - 0.005, z1 = G.uBot / 1000 + u[1] * us + 0.005, h = z1 - z0; let zc = (z0 + z1) / 2;
  const wide = G.rt === "open2" ? Math.max(M.W, 0.76) : M.W, own = V.persp ? 1.3 : wide / h, a = aspect || own, dir = new T.Vector3(V.dir[0], V.dir[1], V.dir[2]).normalize(), xf = M.D / 2 - 0.1; let cam;
  if(V.persp){
    const f = 24, w = Math.min(0.78, wide), hh = Math.max(h, w / a) / 2; zc = hh * 2 > M.H + 0.06 ? M.H / 2 : Math.max(hh - 0.03, Math.min(M.H + 0.035 - hh, zc)); const dist = hh / Math.tan(f * Math.PI / 360) + 0.1; cam = new T.PerspectiveCamera(f, a, 0.02, 30); cam.up.set(0, 0, 1); const c = new T.Vector3(xf, -0.015, zc); cam.position.copy(c).addScaledVector(dir, dist); cam.lookAt(c);
  } else {
    const hw = a >= own ? h * a / 2 : wide / 2, hh = hw / a; cam = new T.OrthographicCamera(-hw, hw, hh, -hh, 0.01, 12); cam.up.set(0, 0, 1); cam.position.set(M.D / 2 + 4, 0, zc); cam.lookAt(0, 0, zc);
  }
  cam.updateMatrixWorld(true); cam.updateProjectionMatrix(); _dwRk3Sun(S, dir, new T.Vector3(xf, 0, zc), 4, Math.max(M.W, h) * 0.75); return {cam, aspect:own};
}
// The aspect each view would have, with no WebGL needed.
function _dwRk3Aspect(S, view, o){ return _dwRk3Cam(S, view, 0, o).aspect; }
// Can this device draw WebGL at all?
let _dwRk3GL = null;
function dwRk3CanGL(){
  if(_dwRk3GL != null) return _dwRk3GL;
  try{ const cv = document.createElement("canvas"); const gl = cv.getContext("webgl2") || cv.getContext("webgl") || cv.getContext("experimental-webgl"); _dwRk3GL = !!gl; }catch(e){ _dwRk3GL = false; }
  return _dwRk3GL;
}
// v375: what is written keeps its own black and white. As a real surface it took the shine of the room, and black letters came
// out grey. Half of its brightness is its own, half is the light, so a cord still throws its shadow on it.
function _dwRk3Plain(S){
  const T = THREE, C = S.plain || (S.plain = new Map());
  S.scene.traverse(m => { const x = m.isMesh && m.material; if(!x || !x.map || !/^rk_(f|u|tag)/.test(x.name) || x.isMeshLambertMaterial) return; if(!C.has(x)){ const n = new T.MeshLambertMaterial({color:new T.Color(0.5, 0.5, 0.5), map:x.map, emissive:new T.Color(1, 1, 1), emissiveMap:x.map, emissiveIntensity:0.5}); n.name = x.name; C.set(x, n); } m.material = C.get(x); });
}
// A picture of the model: a data URL, PNG or (o.jpg) JPEG for a sheet, or "" when there is no WebGL.
function _dwRk3Shot(S, view, w, h, o){
  if(!dwRk3CanGL()) return "";
  const T = THREE, cv = document.createElement("canvas");
  cv.width = w; cv.height = h;
  let Rn;
  try{ Rn = new T.WebGLRenderer({canvas:cv, antialias:true, preserveDrawingBuffer:true}); }catch(e){ return ""; }
  try{
    Rn.setPixelRatio(1); Rn.setSize(w, h, false);
    Rn.shadowMap.enabled = true; Rn.shadowMap.type = T.PCFSoftShadowMap;
    S.sun.castShadow = true; S.sun.shadow.mapSize.set(2048, 2048); S.sun.shadow.bias = -0.0005;
    const C = _dwRk3Cam(S, view, w / h, o);
    // v348: steel that shines and a softer light
    if(typeof dwRlDress === "function" && dwRlOk()) try{ S.hemi = S.hemi || S.scene.children.find(o => o.isHemisphereLight); S.size = 3; if(dwRlDress(S, Rn, {sky:false, keepSun:1, sun:1.0})){ Rn.toneMapping = T.NoToneMapping; if(!S.rlC){ S.ground.material.dispose(); S.ground.material = new T.ShadowMaterial({opacity:0.1}); S.scene.children.forEach(o => { if(o.isAmbientLight) o.intensity = 0.05; }); } S.rlC = dwRlSkin(S.scene, S.rlC); S.sun.color.set("#FFFFFF"); _dwRk3Plain(S); } }catch(e){ console.warn("rack picture", e); }
    Rn.render(S.scene, C.cam);
    return o && o.jpg ? cv.toDataURL("image/jpeg", 0.92) : cv.toDataURL("image/png");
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
// The doors in a view: from the side an open one would hide the rack, and before the patching it stands in the way
function _dwRk3DoorIn(view, door){ return (DW_RK3_VIEWS[view] || {}).part ? "hidden" : view === "side" && door === "open" ? "closed" : door; }
function _dwRk3Base(it, d){ return (dwFileBase(d) + " " + _dwRk3Name(it)).replace(/[\\/:*?"<>|]+/g, "-").trim(); }
// kind: "png" | "glb" | "obj" | "pdf". Returns {data, name, mime} or throws.
async function dwRk3Make(it, d, kind, X){
  // the PDF is made even without the 3D library (its 2D views and list need none)
  if(kind === "pdf") return dwRk3Pdf(it, d, X);
  if(!await needLib("THREE", "the rack 3D")) return null;
  const O = _dwRk3Opts(X), base = _dwRk3Base(it, d) + " 3D";
  const Mo = dwRk3Model(it, d, {door:kind === "png" ? _dwRk3DoorIn(X && X.view, O.door) : O.door, sides:O.sides, lbl:O.lbl, k:kind === "png" ? 4 : 3});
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
//  THE PDF SHEETS (v375)
//  One thing to a sheet, as large as the sheet lets it be. Before, the elevations, the pictures, the list and the budget
//  shared one page, and its letters were 1.2 to 2.7 mm high. On an A3 nothing that has to be read is now under 2.4 mm.
//    front   the front elevation to scale, and beside each unit its own line of the list
//    rear    the same for the rear, when something stands there
//    3d      the rack in 3D and its budget
//    patch   the patched units from close by, each port with its number and its cord
//    cords   the cords, port to port (a few of them stand under the pictures of "patch")
// ════════════════════════════════════════════════════════════════════════════
const DW_RK3_SCALES = [1, 2, 5, 10, 15, 20, 25, 50, 100];
// The sheet: z makes the letters grow with the paper; x0, x1, bot and top are the room under the heading
function _dwRk3Sheet(d, paper){
  const Gs = dwSheetGeom(Object.assign({}, d, {paper}), paper), A = Gs.area, z = Math.pow(Gs.W / 420, 0.6), x0 = A.x + 3 * z, x1 = A.x + A.w - 3 * z;
  return {Gs, A, z, x0, x1, w:x1 - x0, top:A.y + A.h - 19 * z, bot:A.y + 6 * z};
}
// The elevation's sheet: the largest usual scale at which the rack and its list stand side by side
function dwRk3Layout(it, d, paper){
  const S = _dwRk3Sheet(d, paper), G = _dwRk3Geo(it), z = S.z, H = S.top - S.bot - 10 * z, N = DW_RK3_SCALES.find(n => G.H / n <= H && G.W / n + 134 * z <= S.w) || 100;
  const s = 1 / N, ex = S.x0 + 9 * z, ew = G.W * s, lx = ex + ew + 7 * z; return Object.assign(S, {G, N, s, ex, ew, ey:S.top - G.H * s, us:DW_RK3_U * s, lx, lw:Math.min(S.x1 - lx, 260 * z)});
}
// Lines beside the units: each as near to its unit as the others let it be. want: their heights from the top down, p: how far
// apart they stand, lo and hi: the room
function _dwRk3Spread(want, p, lo, hi){
  const B = [], out = [], t0 = lo + (want.length - 1) * p; want.forEach((y, i) => { B.push([y + i * p, 1]); while(B.length > 1 && B[B.length - 1][0] > B[B.length - 2][0]){ const b = B.pop(), a = B[B.length - 1]; a[0] = (a[0] * a[1] + b[0] * b[1]) / (a[1] + b[1]); a[1] += b[1]; } });
  B.forEach(([t, n]) => { for(let k = 0; k < n; k++) out.push(Math.max(t0, Math.min(hi, t)) - out.length * p); }); return out;
}
// A text as large as fits: from size a down to b of it, then cut
function _dwRk3Fit(P, s, x, y, w, a, o, b){ s = String(s == null ? "" : s); if(!s.trim()) return 0; const e = dwTextEm(s, o && o.bold), q = Math.max(a * (b || 0.72), Math.min(a, w / Math.max(0.01, e))); P.text(dwFitText(s, w + 0.02, q, o && o.bold), x, y, Object.assign({size:q}, o)); return q; }
function _dwRk3Box(P, a, b, c, e, st){ P.style(st); P.path([[a, b, c, b, c, e, a, e]], true); }
// The words of a unit: its short name (as on its plate and in the list), what it is, its model
function _dwRk3Words(R){ const nm = String(R.q.n || "").trim(), code = R.code || nm || R.name; return {code, kind:R.Q.lb + (nm && nm !== code ? ", " + nm : ""), own:nm && nm !== code ? nm : "", model:R.model}; }
function _dwRk3Used(R){ const u = R.used, n = p => u ? [...u].filter(x => /^S/.test(x) === p).length : 0; return R.q.t === "pdu" ? R.np ? R.np + " outlets" : "" : [R.np ? `${n(false)}/${R.np}` : "", R.sfp ? `${n(true)}/${R.sfp} SFP` : ""].filter(Boolean).join(" + "); }

// The elevation of one side, to scale: cabinet, U numbers on both sides, each unit with its name and its real front, the
// other side's units dashed, what is free. (x, y): the lower left of the cabinet; s: sheet mm for a real one; z: how large the
// letters are; o.dim: with its dimensions
function dwRk3Elev(P, it, d, side, x, y, s, z, lbl, o){
  const G = _dwRk3Geo(it), W = G.W * s, H = G.H * s, U = G.U, us = DW_RK3_U * s, rb = y + G.uBot * s, cx = x + W / 2, fw = DW_RK3_FACE * s, f0 = cx - fw / 2, f1 = cx + fw / 2, two = G.rt === "open2", Rs = dwRk3Units(it, d), mine = R => two || (R.rear ? "r" : "f") === side;
  _dwRk3Box(P, x, y, x + W, y + H, {stroke:DW_INK, fill:"#EEF1F5", lw:0.5});
  if(G.base) _dwRk3Box(P, x, y, x + W, y + G.base * s, {stroke:DW_INK, fill:"#D5DBE2", lw:0.25});
  _dwRk3Box(P, x, y + H - 40 * s, x + W, y + H, {stroke:DW_INK, fill:"#D5DBE2", lw:0.25});
  _dwRk3Box(P, f0, rb, f1, rb + U * us, {stroke:"#5C6875", fill:"#FFFFFF", lw:0.25});
  // the U numbers, every fifth on dark, so that a U is found at a glance
  const sw = Math.min((W - fw) / 2 - 0.3, 5.4 * z), step = us >= 2 ? 1 : us >= 1 ? 2 : 5, nz = Math.min(2.8 * z, us * step * 0.68, sw / 1.22);
  const L = []; for(let u = 1; u < U; u++) L.push([f0, rb + us * u, f1, rb + us * u]); P.style({stroke:"#D3DAE1", lw:0.08}); P.path(L, false);
  if(lbl !== false && sw > 1.2) [f0 - 0.15 - sw, f1 + 0.15].forEach(a => {
    _dwRk3Box(P, a, rb, a + sw, rb + U * us, {stroke:"#5C6875", fill:"#FFFFFF", lw:0.15}); const T = []; for(let u = 1; u < U; u++) T.push([a, rb + us * u, a + sw, rb + us * u]); P.style({stroke:"#C3CBD4", lw:0.08}); P.path(T, false);
    for(let u = 1; u <= U; u++){ const five = u % 5 === 0; if(five) _dwRk3Box(P, a, rb + us * (u - 1), a + sw, rb + us * u, {stroke:null, fill:DW_NAVY}); if(u % step === 0 || u === 1) P.text(String(u), a + sw / 2, rb + us * (u - 0.5), {size:nz, bold:true, al:"c", va:"m", color:five ? "#FFFFFF" : DW_INK}); }
  });
  const occ = new Array(U + 2).fill(0); Rs.forEach(R => { if(!R.out && mine(R)) for(let u = R.u0; u <= R.top; u++) occ[u] = 1; });
  Rs.forEach(R => {
    if(R.out || mine(R)) return; let all = true; for(let u = R.u0; u <= R.top; u++) if(occ[u]) all = false; const a = rb + (R.u0 - 1) * us, b = a + R.h * us; if(!all) return; P.style({stroke:"#7D8A97", fill:"#F7F9FB", lw:0.18, dash:[1.2, 0.8]});
    P.path([[f0 + 0.4, a + 0.15, f1 - 0.4, a + 0.15, f1 - 0.4, b - 0.15, f0 + 0.4, b - 0.15]], true); for(let u = R.u0; u <= R.top; u++) occ[u] = 2;
    if(lbl !== false) _dwRk3Fit(P, `${_dwRk3Words(R).code} at the ${side === "f" ? "rear" : "front"}`, cx, (a + b) / 2, fw * 0.9, Math.min(2.5 * z, us * 0.6), {al:"c", va:"m", color:DW_MUTE});
  });
  Rs.forEach(R => {
    if(R.out || !mine(R)) return; const t = R.q.t, dull = t === "cm" || t === "blank", a = rb + (R.u0 - 1) * us + 0.06, b = a + R.h * us - 0.12, m = (a + b) / 2, T = _dwRk3Words(R);
    _dwRk3Box(P, f0, a, f1, b, {stroke:dwHexMix(R.Q.c, 0.1), fill:dwHexMix(R.Q.c, dull ? 0.86 : 0.84), lw:0.25});
    const lw = fw * 0.34, plate = f0 + lw; let face = false; if(!dull) _dwRk3Box(P, f0, a, f0 + 1.1 * Math.min(1.4, z), b, {stroke:null, fill:R.Q.c});
    if(t === "cm"){ const n = Math.max(12, Math.round(fw / 1.3)), p = fw / n, S = [], h = (b - a) * 0.16; for(let i = 1; i < n; i++) S.push([f0 + i * p, a, f0 + i * p, a + h], [f0 + i * p, b - h, f0 + i * p, b]); P.style({stroke:"#5C6875", lw:0.12}); P.path(S, false); }
    else if(t !== "blank") try{ face = typeof dwRkFace === "function" && dwRkFace(P, R.q, plate, a + 0.2, f1 - 0.6, b - 0.2, R.used, us); }catch(e){ face = false; }
    if(lbl === false) return; const x0 = f0 + (dull ? 1.6 : 2) * Math.min(1.4, z), w = (face ? plate - 0.6 : f1 - 1) - x0;
    if(dull) return void _dwRk3Fit(P, t === "blank" ? `Blank, ${R.h} U` : "Cable manager", cx, m, fw * 0.8, Math.min(2.4 * z, us * 0.52), {al:"c", va:"m", color:DW_MUTE});
    const n1 = Math.min((R.h > 1 ? 4 : 3.4) * z, (b - a) * 0.62), n2 = Math.min(2.4 * z, n1 * 0.78), sub = T.own || T.model || R.Q.lb, both = b - a > n1 + n2 * 1.7 + 0.6;
    _dwRk3Fit(P, T.code, x0, m + (both ? n2 * 0.72 : 0), w, n1, {bold:true, va:"m", color:DW_INK}, 0.6); if(both) _dwRk3Fit(P, sub, x0, m - n1 * 0.62, w, n2, {va:"m", color:"#3F4C59"}, 0.75);
  });
  if(lbl !== false) for(let u = 1; u <= U; u++){ if(occ[u]) continue; let v = u; while(v < U && !occ[v + 1]) v++; _dwRk3Fit(P, `${v - u + 1} U free`, cx, rb + us * (Math.ceil((u + v) / 2) - 0.5), fw * 0.8, Math.min(2.6 * z, us * 0.6), {al:"c", va:"m", color:"#8793A0"}); u = v; }
  if(side === "r" && !two && G.rt !== "wall") [["pdua", "#C62828", x + 0.6], ["pdub", "#1565C0", x + W - 0.6 - 55 * s]].forEach(([k, c, a]) => { if(!(it.p || {})[k] || (W - fw) / 2 - 0.3 - sw < 55 * s + 0.6) return; _dwRk3Box(P, a, rb, a + 55 * s, rb + Math.min(U * us, 1800 * s), {stroke:c, fill:dwHexMix(c, 0.7), lw:0.25}); P.text(k === "pdua" ? "PDU A" : "PDU B", a + 27.5 * s, rb + U * us / 2, {size:Math.min(2.4 * z, 40 * s), al:"c", va:"m", rot:90, bold:true, color:c}); });
  if(o && o.dim && typeof _dwEnDim === "function"){ _dwEnDim(P, x, y, x + W, y, -5 * z, String(Math.round(G.W)), 1.15 * z); _dwEnDim(P, x, y, x, y + H, -5 * z, String(Math.round(G.H)), 1.15 * z); }
}
// The elevation on the screen (28 · dwRackPaint), to be read as it is: a U is 20 to 30 px high, not 10. w: the room, px.
// Gives {f, r}: the front and, when something stands there, the rear. b and u: where U1 begins and how high a U is, in
// parts of the picture's height, so that a tap finds its unit
function dwRk3Screen(it, d, w){
  const G = _dwRk3Geo(it), rear = ((it.p || {}).eq || []).some(q => q.sd === "r") && G.rt !== "open2", us = Math.min((w - 6) * DW_RK3_U / G.W, G.U > 24 ? 25 : 31) / 3, s = us / DW_RK3_U, pw = G.W * s + 2, z = Math.max(1.05, Math.min(1.42, us / 5.2)), cut = Math.max(0, G.base * s - 5);
  const one = side => {
    const P = new DwSvg(), H = G.H * s - cut + (rear ? 7 : 2); P.page(pw, H); dwRk3Elev(P, it, d, side, 1, 1 - cut, s, z, true); if(cut) _dwRk3Box(P, 0, 0, pw, 0.6, {stroke:null, fill:"#FFFFFF"});
    if(rear) P.text(side === "r" ? "REAR" : "FRONT", pw / 2, H - 5, {size:4, bold:true, al:"c", color:DW_NAVY});
    return `<div class="dw-rk-el" data-b="${dwRound((1 - cut + G.uBot * s) / H, 5)}" data-u="${dwRound(us / H, 6)}" onclick="dwRackTap(event,'${side}')">${P.end({px:Math.round(pw * 3), cls:"dw-prev"})}</div>`;
  };
  return one("f") + (rear ? one("r") : "");
}
// A tap on a unit of the elevation: its line in the list
window.dwRackTap = function(ev, side){
  const E = _dwE, it = E && E.d.items.find(x => x.id === E.rackId), box = ev.currentTarget, r = box && box.querySelector("svg").getBoundingClientRect(); if(!it || !r || !r.height) return;
  const u = Math.floor(((r.bottom - ev.clientY) / r.height - Number(box.dataset.b)) / Number(box.dataset.u)) + 1, eq = (it.p || {}).eq || [], has = q => u >= (Number(q.u) || 1) && u < (Number(q.u) || 1) + Math.max(1, Number(q.h) || 1), i = Math.max(eq.findIndex(q => (q.sd === "r" ? "r" : "f") === side && has(q)), -1), k = i >= 0 ? i : eq.findIndex(has), row = document.getElementById("dwEq" + k); if(k < 0 || !row) return;
  document.querySelectorAll("#dwRackRows .dw-eq.at").forEach(x => x.classList.remove("at")); row.classList.add("at"); row.scrollIntoView({block:"center", behavior:"smooth"});
};
// Placeholder for a picture that this device could not draw.
function _dwRk3NoPic(P, x, y, w, h, z, msg){
  P.style({stroke:"#C5CED8", fill:"#F7F9FB", lw:0.2, dash:[1, 0.6]}); P.path([[x, y, x + w, y, x + w, y + h, x, y + h]], true); const L = dwWrap(msg, w - 8 * z, 2.8 * z, false, 6);
  L.forEach((l, i) => P.text(l, x + w / 2, y + h / 2 + (L.length / 2 - i - 0.5) * 4 * z, {size:2.8 * z, al:"c", va:"m", color:DW_MUTE}));
}
// A table: C [[title, share of the width, "r"]], rows of texts or {t, b: bold, c: colour, sw: a colour to show before it}
function _dwRk3Table(P, C, rows, x, yTop, w, rh, z){
  const th = Math.max(5.4 * z, rh), sz = Math.min(2.6 * z, rh * 0.6), X = []; let a = x; C.forEach(c => { X.push(a); a += c[1] * w; });
  _dwRk3Box(P, x, yTop - th, x + w, yTop, {stroke:null, fill:DW_NAVY}); C.forEach((c, i) => _dwRk3Fit(P, c[0], c[2] === "r" ? X[i] + c[1] * w - 1.2 * z : X[i] + 1.2 * z, yTop - th / 2, c[1] * w - 2 * z, 2.2 * z, {bold:true, va:"m", al:c[2] || "l", color:"#FFFFFF"}, 0.7));
  let y = yTop - th; rows.forEach((r, i) => {
    if(i % 2) _dwRk3Box(P, x, y - rh, x + w, y, {stroke:null, fill:"#F3F6FA"});
    r.forEach((v, k) => { const q = v && typeof v === "object" ? v : {t:v}, al = C[k][2] || "l"; let a = X[k] + 1.2 * z, tw = C[k][1] * w; for(let j = k + 1; al === "l" && j < C.length && (r[j] == null || r[j] === ""); j++) tw += C[j][1] * w; let cw = tw - 2 * z; if(q.sw){ _dwRk3Box(P, a, y - rh / 2 - sz * 0.42, a + sz * 1.5, y - rh / 2 + sz * 0.42, {stroke:"#5C6875", fill:q.sw, lw:0.12}); a += sz * 1.9; cw -= sz * 1.9; } _dwRk3Fit(P, q.t, al === "r" ? X[k] + C[k][1] * w - 1.2 * z : a, y - rh / 2, cw, sz, {bold:!!q.b, va:"m", al, color:q.c || DW_INK}); });
    y -= rh; P.style({stroke:"#D5DCE4", lw:0.08}); P.path([[x, y, x + w, y]], false);
  });
  P.style({stroke:DW_NAVY, lw:0.3}); P.path([[x, y, x + w, y]], false); return y;
}
// The rack's budget (41 · dwRkBudgetRows) for this rack alone: {rows: its lines, say: what to check and to know}
function _dwRk3Budget(it, d){
  if(typeof dwRkBudgetRows !== "function") return {rows:[], say:[]};
  try{
    const R = dwRkBudgetRows(Object.assign({}, d, {items:(d.items || []).filter(x => x === it || !(dwKind(x.k) || {}).rack)})).rows.filter(r => Array.isArray(r)), bad = v => v && !/^(OK|rough|fit blanking|counted at)/.test(v);
    return {rows:R.filter(r => !/^(CHECK|NOTE)$/.test(r[0])).map(r => [{t:r[0], b:1}, r[1], r[2], r[3], {t:r[4], c:bad(r[4]) ? "#C62828" : r[4] === "OK" ? "#1B7F3B" : DW_INK, b:r[4] === "OK" || bad(r[4])}]), say:R.filter(r => /^(CHECK|NOTE)$/.test(r[0])).map(r => [r[0] === "CHECK", String(r[1])])};
  }catch(e){ return {rows:[], say:[]}; }
}
const DW_RK3_BCOLS = [["ITEM", 0.14], ["VALUE", 0.42], ["LIMIT", 0.15], ["USE", 0.08, "r"], ["CHECK", 0.21]];
// The cords that have an end in this rack, from the top of the rack down: {L: [dwPcLink], wins: the parts of its front with patched units}
function _dwRk3Cords(it, d){
  const o = {L:[], wins:[]}; if(typeof dwPcLink !== "function" || typeof dwPcOwn !== "function" || !(d.plinks || []).length) return o; const M = dwRkModel(d), own = X => X.E && X.E.rack.id === it.id;
  M.links.forEach(l => { if(!dwPcOwn(d, l)) return; const q = dwPcLink(d, M, l); if(!own(q.A) && !own(q.B)) return; const p = X => X.E && (X.E.q.t === "patch" || X.E.q.t === "odf"), sw = !own(q.A) || own(q.B) && (p(q.B) && !p(q.A) || p(q.A) === p(q.B) && (Number(q.B.E.q.u) || 0) > (Number(q.A.E.q.u) || 0)); o.L.push(sw ? Object.assign({}, q, {A:q.B, B:q.A}) : q); });
  const at = X => X.E ? [-(Number(X.E.q.u) || 0), /^S/.test(X.port) ? 1 : 0, Number(String(X.port).replace("S", "")) || 0] : [0, 0, 0]; o.L.sort((a, b) => { const p = at(a.A), q = at(b.A); return p[0] - q[0] || p[1] - q[1] || p[2] - q[2]; });
  if(o.L.length && typeof _dwPcRack === "function") try{ o.wins = _dwPcRack(it, d, true).wins; }catch(e){ o.wins = []; } return o;
}
function _dwRk3End(X, it){ return !X.E ? X.label : X.E.rack.id === it.id ? `${X.E.code} · ${_dwrkPad(X.port)}` : X.label; }
const DW_RK3_CCOLS = [["", 0.04, "r"], ["FROM", 0.115], ["TO", 0.115], ["CORD", 0.15], ["CONNECTORS", 0.165], ["COLOUR", 0.095], ["SERVES", 0.115], ["LENGTH", 0.065, "r"], ["CHECK", 0.14]];
function _dwRk3CordRows(it, L){ return L.map((q, i) => [{t:String(i + 1), c:DW_MUTE}, {t:_dwRk3End(q.A, it), b:1}, {t:_dwRk3End(q.B, it), b:1}, q.S.type, q.S.con, {t:DW_PC_COL[q.S.col][0], sw:q.S.hex}, q.dv ? q.dv.it.tag || "" : q.use && q.use !== "oth" && DW_PC_USE[q.use] ? DW_PC_USE[q.use][0] : "—", dwRound(q.S.len, 2) + " m", q.warn.length ? {t:q.warn.join("; "), c:"#C62828", b:1} : {t:"OK", c:"#1B7F3B", b:1}]); }
// Has the rear anything to show?
function _dwRk3HasRear(it, d){ const G = _dwRk3Geo(it), p = it.p || {}; return G.rt !== "open2" && ((p.eq || []).some(q => q.sd === "r") || G.rt !== "wall" && !!(p.pdua || p.pdub)); }
function _dwRk3SheetViews(it, d, X){ return ["iso", "front"].concat(X && X.rearPdf === false || !_dwRk3HasRear(it, d) ? [] : ["rear"]); }
// The sheets of one rack: [{it, k, …}]. pre: its pictures, when they are made already
function dwRk3PageList(it, d, paper, X, pre){
  const S = _dwRk3Sheet(d, paper), O = _dwRk3Opts(X), C = _dwRk3Cords(it, d), out = [{k:"front"}], per = Math.max(8, Math.floor((S.top - S.bot - 7 * S.z) / (4.7 * S.z))), gl = pre ? !pre.noGL : dwRk3CanGL();
  if(O.rearPdf && _dwRk3HasRear(it, d)) out.push({k:"rear"}); out.push({k:"3d"}); const PL = gl && C.wins.length ? _dwRk3Places(it, d, paper, X, _dwRk3Asp(it, d, pre)) : null; if(PL) PL.wins.forEach((w, i) => out.push({k:"patch", w, i}));
  if(C.L.length){ const R = _dwRk3CordRows(it, C.L), one = PL && PL.list ? out.find(p => p.k === "patch") : null; if(one) one.rows = R; else for(let i = 0; i < R.length; i += per) out.push({k:"cords", rows:R.slice(i, i + per), from:i, all:R.length}); }
  out.forEach((pg, i) => Object.assign(pg, {it, part:i, n:out.length})); return out;
}
// Where the pictures lie: {name of the picture: [view, options, x, y, w, h]}. asp(view, options) = width by height
function _dwRk3Places(it, d, paper, X, asp){
  const S = _dwRk3Sheet(d, paper), z = S.z, O = _dwRk3Opts(X), B = _dwRk3Budget(it, d), out = {}, gap = 7 * z, V = _dwRk3SheetViews(it, d, O), A = V.map(v => asp(v)), sum = A.reduce((a, b) => a + b, 0);
  const rh = 4.6 * z, two = B.rows.length > 5, n = two ? Math.ceil(B.rows.length / 2) : B.rows.length, say = []; B.say.forEach(([bad, t]) => dwWrap(t, S.w - 5 * z, 2.6 * z, false, 3).forEach((l, i) => say.push([bad, l, !i]))); let bh = n ? 14 * z + n * rh : 0; const room = S.top - S.bot - 7 * z, most = Math.max(0, Math.floor((room * 0.42 - bh) / (3.9 * z))), cut = say.slice(0, Math.max(most, 2)); bh += cut.length ? cut.length * 3.9 * z + 2 * z : 0;
  const h = Math.min(room - bh, (S.w - gap * (V.length - 1)) / sum), tw = sum * h + gap * (V.length - 1); let x = S.x0 + (S.w - tw) / 2; V.forEach((v, i) => { out[v] = [v, null, x, S.top - h, A[i] * h, h]; x += A[i] * h + gap; });
  // the patched units, as wide as the sheet. The first ones have a sheet of their own, with a picture from the side and, when they are
  // few, all the cords under it; the others share the next sheets
  const C = _dwRk3Cords(it, d), wins = []; let list = 0, y = S.top; C.wins.forEach((u, i) => {
    const a = asp("close", {u}), H = Math.min(S.top - S.bot - 7 * z, S.w / a), w = H * a; if(!i || i === 1 || y - H - 7 * z < S.bot){ wins.push([]); y = S.top; } wins[wins.length - 1].push([u, i]); out["close" + i] = ["close", {u}, S.x0 + (S.w - w) / 2, y - H, w, H]; y -= H + 14 * z;
  });
  wins.forEach((L, k) => {
    if(L.length > 1) return; const [u, i] = L[0], y1 = out["close" + i][3] - 14 * z, left = y1 - S.bot; if(left <= 62 * z) return;
    const an = 1.32, need = 17 * z + C.L.length * 4.7 * z, room = !k && left - need >= 62 * z, h2 = Math.min(room ? left - need : left, S.w * 0.6 / an); out["near" + i] = ["near", {u}, S.x0, y1 - h2, h2 * an, h2]; if(room) list = y1 - h2 - 11 * z;
  });
  return {S, B, say:cut, more:say.length - cut.length, two, n, rh, bh, pics:out, h, list, wins};
}
// One sheet. pg: from dwRk3PageList; o.pre: {ims, asp, noGL, noLib} from dwRk3SheetPics
function dwRk3Compose(P, d, pg, opt){
  const o = opt || {}, paper = o.paper || "A3", it = pg.it, X = _dwRk3Opts(o.X), L = dwRk3Layout(it, d, paper), z = L.z, A = L.A, G = L.G, dd = Object.assign({}, d, {paper}), tag = _dwRk3Name(it), pre = o.pre || {ims:{}, noGL:true}, ims = pre.ims || {}, asp = _dwRk3Asp(it, d, pre);
  const HD = {front:["FRONT ELEVATION", "front elevation", `1 : ${L.N}`], rear:["REAR ELEVATION", "rear elevation", `1 : ${L.N}`], "3d":["3D VIEWS AND BUDGET", "3D views and budget", "NOT TO SCALE"], patch:["PATCHING, SEEN FROM CLOSE BY", "patching", "NOT TO SCALE"], cords:["PATCH CORDS", "patch cords", "—"]}[pg.k];
  P.page(L.Gs.W, L.Gs.H); dwFrame(P, dd, L.Gs, {sheet:o.sheet, scaleText:HD[2], title:`${dwTitleOf(d)} — ${tag} ${HD[1]}`, notes:false, rk:it.id});
  const t1 = `${tag}`, w1 = dwTextEm(t1, true) * 5.4 * z; P.text(dwFitText(t1, L.w * 0.5, 5.4 * z, true), L.x0, A.y + A.h - 7.6 * z, {size:5.4 * z, bold:true, color:DW_NAVY}); _dwRk3Fit(P, HD[0], L.x0 + Math.min(w1, L.w * 0.5) + 4 * z, A.y + A.h - 7.6 * z, L.w - Math.min(w1, L.w * 0.5) - 6 * z, 4.2 * z, {bold:true, color:DW_MUTE});
  _dwRk3Fit(P, [typeof DW_EN_TYPES !== "undefined" && DW_EN_TYPES[G.rt] ? DW_EN_TYPES[G.rt].lb : "19\" rack", typeof dwEnSizeText === "function" ? dwEnSizeText(it) : `${G.U} U`].filter(Boolean).join(" · "), L.x0, A.y + A.h - 13.4 * z, L.w, 3 * z, {color:DW_INK});
  const foot = t => _dwRk3Fit(P, t, L.x0, A.y + 2 * z, L.w, 2.3 * z, {color:DW_MUTE}, 0.8), H3 = (t, x, y) => P.text(t, x, y, {size:3.4 * z, bold:true, color:DW_NAVY});
  const why = pre.noLib ? "The 3D library is not on this device yet. Connect once and it is kept. The elevations, the lists and the budget are complete." : "This device's browser has no WebGL, so it could not draw the 3D pictures. The elevations, the lists and the budget are complete.";
  const pic = (k, lb) => { const q = PL.pics[k]; if(!q) return; const [, , x, y, w, h] = q; if(ims[k] && typeof P.image === "function") P.image({url:ims[k].url, w:ims[k].w, h:ims[k].h}, x, y, w, h); P.style({stroke:"#9AA6B2", lw:0.2}); P.path([[x, y, x + w, y, x + w, y + h, x, y + h]], true); if(lb) _dwRk3Fit(P, lb, x + w / 2, y - 4.6 * z, w, 3 * z, {bold:true, al:"c", color:DW_NAVY}); };
  let PL = null;
  if(pg.k === "front" || pg.k === "rear"){
    const sd = pg.k === "rear" ? "r" : "f", two = G.rt === "open2", Rs = dwRk3Units(it, d), mine = Rs.filter(R => !R.out && (two || (R.rear ? "r" : "f") === sd)), out = Rs.filter(R => R.out);
    dwRk3Elev(P, it, d, sd, L.ex, L.ey, L.s, z, X.lbl, {dim:1});
    // the rack in numbers, and what to put right, at the foot of the list
    let B = null; try{ B = typeof dwRkBudget === "function" ? dwRkBudget(it, d) : null; }catch(e){ B = null; } const N = v => Math.round(v).toLocaleString("en-GB"), used = B && B.S ? B.S.used : mine.reduce((a, R) => a + R.h, 0), p = it.p || {}, bl = mine.reduce((a, R) => a + (R.q.t === "blank" ? R.h : 0), 0);
    const cells = (sd === "f" ? [["SPACE", `${used} of ${G.U} U used${bl ? `, ${bl} of them blank` : ""}`]] : [["AT THE REAR", `${mine.length} unit${mine.length === 1 ? "" : "s"}`], p.pdua ? ["PDU A", p.pdua + " kW"] : 0, p.pdub ? ["PDU B", p.pdub + " kW"] : 0]).concat(B && B.W ? [["POWER", N(B.W) + " W"], ["HEAT", N(B.btu) + " BTU/h"]] : [], B && B.kg ? [["WEIGHT", `${dwRound(B.kg, 1)} kg${B.maxkg ? " of " + B.maxkg : ""}`]] : [], B && B.deep ? [["DEEPEST UNIT", `${N(B.deep.dep)} of ${N(B.rd)} mm`]] : []).filter(Boolean);
    const bad = (B && B.warn || []).concat(out.map(R => `${_dwRk3Words(R).code} at ${_dwRk3URange(R)} is outside the rack`)), say = []; if(sd === "f") bad.forEach(t => dwWrap(t.charAt(0).toUpperCase() + t.slice(1), L.lw - 5 * z, 2.6 * z, false, 3).forEach((l, i) => say.push([l, !i]))); const show = say.slice(0, 7), ch = 10.5 * z, sh = ch + (show.length ? show.length * 3.9 * z + 2.5 * z : 0), cy = L.bot + sh;
    const cw = L.lw / cells.length; cells.forEach(([k, v], i) => { const x = L.lx + i * cw; _dwRk3Box(P, x, cy - ch, x + cw, cy, {stroke:"#9AA6B2", fill:"#F3F6FA", lw:0.2}); P.text(k, x + 1.8 * z, cy - 3.9 * z, {size:2.1 * z, bold:true, color:DW_MUTE}); _dwRk3Fit(P, v, x + 1.8 * z, cy - 8.4 * z, cw - 3 * z, 3.3 * z, {bold:true, color:DW_INK}, 0.6); });
    show.forEach(([l, one], i) => { const y = cy - ch - 2.5 * z - (i + 0.5) * 3.9 * z; if(one){ P.style({fill:"#C62828", stroke:null}); P.circle(L.lx + 1.4 * z, y, 0.75 * z); } P.text(i === 6 && say.length > 7 ? dwFitText(l + " …", L.lw - 5 * z, 2.6 * z) : l, L.lx + 4 * z, y, {size:2.6 * z, va:"m", color:"#C62828"}); });
    // the list: the line of a unit stands at the height of the unit
    const C = [["U", 0.095], ["NAME", 0.145], ["EQUIPMENT", 0.265], ["MODEL", 0.18], ["PORTS IN USE", 0.14], ["W", 0.055, "r"], ["KG", 0.055, "r"], ["DEPTH", 0.065, "r"]], Xc = []; let a = L.lx; C.forEach(c => { Xc.push(a); a += c[1] * L.lw; });
    const hy = L.top - 3.4 * z, hi = hy - 0.6 * z, lo = cy + 3 * z, n = mine.length, pt = Math.min(L.us > 4.1 * z ? L.us : 4.6 * z, n ? (hi - lo) / n : 9), sz = Math.min(2.7 * z, pt * 0.62), cyU = R => L.ey + (G.uBot + (R.u0 - 1 + R.h / 2) * DW_RK3_U) * L.s, Y = _dwRk3Spread(mine.map(cyU), pt, lo + pt / 2, hi - pt / 2);
    _dwRk3Box(P, L.lx, hy, L.lx + L.lw, hy + 5.6 * z, {stroke:null, fill:DW_NAVY}); C.forEach((c, i) => _dwRk3Fit(P, c[0], c[2] ? Xc[i] + c[1] * L.lw - 1 * z : Xc[i] + (i ? 1 : 2.6) * z, hy + 2.8 * z, c[1] * L.lw - 1.6 * z, 2.2 * z, {bold:true, va:"m", al:c[2] || "l", color:"#FFFFFF"}, 0.7));
    mine.forEach((R, i) => {
      const y = Y[i], h = pt * 0.45, T = _dwRk3Words(R), dull = R.q.t === "cm" || R.q.t === "blank", xe = L.ex + L.ew, yu = cyU(R), col = dull ? DW_MUTE : DW_INK, V = [_dwRk3URange(R), dull ? "" : T.code, T.kind, T.model, _dwRk3Used(R), R.w ? N(R.w) : "", R.kg != null ? dwRound(R.kg, 1) : "", dull || !R.dep ? "" : N(R.dep)];
      P.style({stroke:"#9AA6B2", lw:0.15}); P.path([[xe + 0.6 * z, yu, xe + 2 * z, yu, L.lx - 1.8 * z, y, L.lx, y]], false); _dwRk3Box(P, L.lx, y - h, L.lx + L.lw, y + h, {stroke:null, fill:i % 2 ? "#EAEFF5" : "#F5F7FA"}); _dwRk3Box(P, L.lx, y - h, L.lx + 1.3 * z, y + h, {stroke:null, fill:R.Q.c});
      V.forEach((v, k) => _dwRk3Fit(P, v, C[k][2] ? Xc[k] + C[k][1] * L.lw - 1 * z : Xc[k] + (k ? 1 : 2.6) * z, y, C[k][1] * L.lw - (k ? 1.6 : 3) * z, k === 1 ? sz * 1.12 : sz, {bold:k < 2, va:"m", al:C[k][2] || "l", color:col}, 0.72));
    });
    if(!n) P.text(sd === "f" ? "No equipment in this rack yet." : "No unit on the rear rails.", L.lx + 2 * z, hy - 6 * z, {size:3 * z, color:DW_MUTE});
    foot(`Scale 1 : ${L.N}, dimensions in mm. 1 U = 44.45 mm (EIA-310-E). Label of a unit: rack and name, for example ${tag}-${mine.length && _dwRk3Words(mine[0]).code || "PP1"} (TIA-606).${mine.some(R => R.np) ? " Port filled: in use, in the colour of its cord." : ""}`);
  } else if(pg.k === "3d"){
    PL = _dwRk3Places(it, d, paper, X, asp); if(pre.noGL) _dwRk3NoPic(P, L.x0, L.top - 40 * z, L.w, 40 * z, z, why); else Object.keys(PL.pics).filter(k => DW_RK3_VIEWS[k] && !DW_RK3_VIEWS[k].part).forEach(k => pic(k, k === "iso" ? "SEEN FROM THE RIGHT" : DW_RK3_VIEWS[k].lb.toUpperCase()));
    let y = (pre.noGL ? L.top - 40 * z : L.top - PL.h - 7 * z) - 4.5 * z; const R = PL.B.rows, cw = PL.two ? (L.w - 6 * z) / 2 : L.w;
    if(R.length){ H3("RACK BUDGET", L.x0, y); y -= 2 * z; const e = _dwRk3Table(P, DW_RK3_BCOLS, R.slice(0, PL.n), L.x0, y, cw, PL.rh, z); if(PL.two) _dwRk3Table(P, DW_RK3_BCOLS, R.slice(PL.n), L.x0 + cw + 6 * z, y, cw, PL.rh, z); y = e - 2 * z; }
    PL.say.forEach(([bad, l, one], i) => { const v = y - (i + 0.5) * 3.9 * z, c = bad ? "#C62828" : DW_MUTE; if(one){ P.style({fill:c, stroke:null}); P.circle(L.x0 + 1.4 * z, v, 0.75 * z); } P.text(PL.more && i === PL.say.length - 1 ? dwFitText(l + " …", L.w - 5 * z, 2.6 * z) : l, L.x0 + 4 * z, v, {size:2.6 * z, va:"m", color:c}); });
    foot(`Pictures not to scale, ${DW_RK3_DOOR[X.door].toLowerCase()}${(D => D && D.set ? ` (${rkdSay(it)})` : "")(rkdOf(it))}. Every unit with its real front, every cord where it is plugged.`);
  } else if(pg.k === "patch"){
    PL = _dwRk3Places(it, d, paper, X, asp); pg.w.forEach(([u, i]) => { pic("close" + i, `U${u[0]} TO U${u[1]}, STRAIGHT FROM THE FRONT`); pic("near" + i, ""); });
    if(!pg.i){
      // what the cords are, counted
      const Cd = _dwRk3Cords(it, d).L, by = {}, q = PL.pics.close0, nr = PL.pics.near0, x = nr ? nr[2] + nr[4] + 7 * z : L.x0, y0 = q ? q[3] - 12 * z : L.top; Cd.forEach(c => { const g = by[c.S.key] || (by[c.S.key] = {S:c.S, n:0}); g.n++; });
      const rows = Object.values(by).sort((a, b) => b.n - a.n), rh = 5 * z, yb = pg.rows ? PL.list + 6 * z : L.bot, fit = Math.floor((y0 - 13 * z - yb) / rh), w = L.x1 - x; if(fit >= 2){
        H3("CORDS OF THIS RACK", x, y0 - 3 * z); let y = _dwRk3Table(P, [["NO.", 0.11, "r"], ["CORD", 0.34], ["CONNECTORS", 0.2], ["COLOUR", 0.21], ["LENGTH", 0.14, "r"]].map(c => w < 90 * z && c[0] === "CONNECTORS" ? ["PLUGS", c[1]] : c), (rows.length > fit ? rows.slice(0, fit - 1) : rows).map(g => [{t:String(g.n), b:1}, g.S.type, w < 90 * z ? g.S.con.replace(/ to .*/, "") : g.S.con, {t:DW_PC_COL[g.S.col][0], sw:g.S.hex}, {t:dwRound(g.S.len, 2) + " m", b:1}]), x, y0 - 5.4 * z, w, rh, z);
        const tie = DW_PC_TIE[String((it.p || {}).tie || "")] || DW_PC_TIE[""], say = [rows.length > fit ? `and ${rows.length - fit + 1} more kinds, all in the list on the next sheet` : "", tie[1] ? `Bundles held by: ${tie[0]}, ${Math.round(tie[2] * 1000)} mm.` : "", "Fibre and copper in bundles of their own.", "Bends no tighter than 4 times the cord for copper, 30 mm for fibre."].filter(Boolean);
        y -= 5 * z; say.forEach(t => dwWrap(t, w, 2.6 * z, false, 2).forEach(l => { if(y > yb){ P.text(l, x, y, {size:2.6 * z, color:DW_INK}); y -= 4 * z; } }));
      }
    }
    if(pg.rows){ H3("PORT TO PORT", L.x0, PL.list + 1.6 * z); _dwRk3Table(P, DW_RK3_CCOLS, pg.rows, L.x0, PL.list, L.w, 4.7 * z, z); }
    foot(`Not to scale. The mark at a port's number has the colour of the cord plugged there. Two numbers at one column: on white the upper port, on dark the lower one.${pg.rows ? ` A name without a rack belongs to ${tag}.` : ""}`);
  } else {
    const e = _dwRk3Table(P, DW_RK3_CCOLS, pg.rows, L.x0, L.top, L.w, 4.7 * z, z); if(pg.all > pg.rows.length) P.text(`${pg.from + 1} to ${pg.from + pg.rows.length} of ${pg.all} cords`, L.x1, Math.max(e - 4 * z, A.y + 5.4 * z), {size:2.6 * z, al:"r", color:DW_MUTE});
    foot(`A name without a rack belongs to ${tag}. Lengths follow the way of the cord: along its unit, down the side and in again.`);
  }
  return L.Gs;
}
// Width by height of each picture, from those already made, else what they usually are
function _dwRk3Asp(it, d, pre){ const G = _dwRk3Geo(it), A = pre && pre.asp || {}; return (v, o) => { const k = v + (o && o.u ? o.u.join("-") : ""); if(A[k]) return A[k]; return v === "close" && o && o.u ? ((G.rt === "open2" ? Math.max(G.W, 760) : G.W) / 1000) / ((o.u[1] - o.u[0] + 1) * 0.04445 + 0.01) : v === "iso" ? 0.56 : G.W / G.H; }; }
// Its pictures: {asp: {view: width by height}, ims: {name: {url, w, h}}, noGL, noLib}. part: how fine they are, 1 for one rack
async function dwRk3SheetPics(it, d, X, paper, part){
  const O = _dwRk3Opts(X); if(!await needLib("THREE", "the rack 3D")) return {asp:{}, ims:{}, noGL:true, noLib:true}; if(!dwRk3CanGL()) return {asp:{}, ims:{}, noGL:true};
  const ims = {}, asp = {}, C = _dwRk3Cords(it, d), make = door => { const Mo = dwRk3Model(it, d, {door, sides:O.sides, lbl:O.lbl, k:4}); return _dwRk3Scene(Mo); }; let S = make(O.door), S2 = null;
  try{
    _dwRk3SheetViews(it, d, O).forEach(v => { asp[v] = _dwRk3Aspect(S, v); }); C.wins.forEach(u => { asp["close" + u.join("-")] = _dwRk3Aspect(S, "close", {u}); }); const PL = _dwRk3Places(it, d, paper || "A3", O, _dwRk3Asp(it, d, {asp})), big = Math.max(900, 3200 * (part || 1));
    for(const k of Object.keys(PL.pics)){
      const [v, o, , , w, h] = PL.pics[k], q = Math.min(12, big / Math.max(w, h)), near = DW_RK3_VIEWS[v].part; if(near && O.door !== "hidden" && !S2){ _dwRk3Free(S); S = null; S2 = make("hidden"); } 
      for(const f of [1, 0.6, 0.36]){ const pw = Math.max(200, Math.round(w * q * f)), ph = Math.max(200, Math.round(h * q * f)), url = _dwRk3Shot(near && S2 || S, v, pw, ph, Object.assign({jpg:1}, o)); if(url){ ims[k] = {url, w:pw, h:ph}; break; } }
      await new Promise(r => setTimeout(r, 0));
    }
    return {asp, ims, noGL:!Object.keys(ims).length};
  } finally { if(S) _dwRk3Free(S); if(S2) _dwRk3Free(S2); }
}
async function dwRk3Pdf(it, d, X){
  const paper = DW_PAPER[X && X.paper] ? X.paper : "A3", O = _dwRk3Opts(X), pre = await dwRk3SheetPics(it, d, O, paper), pages = dwRk3PageList(it, d, paper, O, pre), P = new DwPdf();
  pages.forEach((pg, i) => dwRk3Compose(P, d, pg, {paper, sheet:`${i + 1} / ${pages.length}`, pre, X:O}));
  const data = await P.end({title:[d.sheetNo, _dwRk3Name(it) + " rack elevation & 3D"].filter(Boolean).join(" — "), author:dwMe(), subject:[d.project, "Rev " + (d.rev || "0")].filter(Boolean).join(" · ")});
  return {data, name:_dwRk3Base(it, d) + " rack elevation & 3D.pdf", mime:"application/pdf", pages:pages.length, noGL:pre.noGL};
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
    return [].concat(..._dwRk3Filled(d).map(r => dwRk3PageList(r, d, paper, window._dwEx, pre[r.id])));
  };
}
if(typeof dwComposeExtra === "function"){
  const _dwRk3CE = dwComposeExtra;
  dwComposeExtra = function(P, d, kind, chunk, opt){
    if(kind !== "rk3") return _dwRk3CE(P, d, kind, chunk, opt);
    return dwRk3Compose(P, d, chunk, Object.assign({}, opt, {paper:(opt && opt.paper) || d.paper || "A1", pre:(window._dwRk3Pre || {})[chunk.it.id], X:window._dwEx}));
  };
}
if(typeof dwBuildExport === "function"){
  const _dwRk3BE = dwBuildExport;
  dwBuildExport = async function(d, bg, X){
    const on = X && X.f === "pdf" && X.mep_rk3 === true && _dwRk3Filled(d).length;
    if(!on) return _dwRk3BE(d, bg, X);
    // the more racks, the smaller each file of a picture, so that the PDF can still be sent
    const pre = {}, paper = X.paper || d.paper || "A1", L = _dwRk3Filled(d), part = L.length > 12 ? 0.45 : L.length > 4 ? 0.62 : 1;
    for(const r of L){ try{ if(typeof dwBusyMsg === "function") dwBusyMsg(`Drawing ${_dwRk3Name(r)} in 3D…`); pre[r.id] = await dwRk3SheetPics(r, d, X, paper, part); }catch(e){ console.warn(e); } }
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
  const n = ((it.p || {}).eq || []).length, pat = _dwRk3Cords(it, E.d).wins.length; if(!pat && (DW_RK3_VIEWS[X.view] || {}).part) X.view = "iso"; E.rk3Big = 0;
  dwSheet(`${dwSheetHead("🧊 Rack in 3D", `${_dwRk3Name(it)}${typeof dwEnSizeText === "function" ? " · " + dwEnSizeText(it) : ""}`)}
  <div class="dw-body">
    ${racks.length > 1 ? `<select onchange="dwRk3Open(this.value)">${racks.map(x => `<option value="${_dwEsc(x.id)}" ${x.id === it.id ? "selected" : ""}>${_dwEsc(_dwRk3Name(x))}</option>`).join("")}</select>` : ""}
    <div class="dw-rk3-prev" id="dwRk3Prev"><div class="dw-note">Drawing the rack…</div></div>
    <div class="dw-sh">View</div>
    <div class="dw-tgs">${r("view", "iso", "3D")}${r("view", "front", "Front")}${pat ? r("view", "close", "Patching") + r("view", "near", "Patching, from the left") : ""}${r("view", "rear", "Rear")}${r("view", "side", "Side")}${r("view", "isor", "3D from the rear")}</div>
    <div class="dw-sh">Doors</div>
    <div class="dw-tgs">${r("door", "open", "Open")}${r("door", "closed", "Closed")}${r("door", "hidden", "Hidden")}</div>
    <div class="dw-tgs">${c("sides", "Side panels")}${c("lbl", "Labels", "unit names, U numbers, rack tag")}${c("rearPdf", "Rear views in the PDF", "when something is at the rear")}</div>
    <div class="dw-2"><div><label class="dw-lbl">PDF paper</label><select onchange="window._dwRk3.paper=this.value">${DW_RK3_PAPERS.map(pp => `<option ${pp === X.paper ? "selected" : ""}>${pp}</option>`).join("")}</select></div><div></div></div>
    <div class="dw-note">${n ? `${n} unit${n === 1 ? "" : "s"} from the rack's elevation, each with its real face.` : "This rack has no equipment yet: the files show the empty rack."} The PDF has a sheet for each thing, large enough to read: the elevation to scale with the list beside it, the 3D views with the budget${pat ? ", the patched units from close by and the cords port to port" : ""}. GLB and OBJ hold the rack alone, in metres. Made on this device, nothing is uploaded.</div>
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
  const v = DW_RK3_VIEWS[X.view] ? X.view : "iso", part = DW_RK3_VIEWS[v].part, out = [], zoom = E.rk3Big, big = Math.round(Math.max(900, Math.min(zoom ? 2600 : 1700, box.clientWidth * Math.min(3, window.devicePixelRatio || 1) * (zoom ? 2.2 : 1))));
  const S = _dwRk3Scene(dwRk3Model(it, E.d, {door:_dwRk3DoorIn(v, X.door), sides:X.sides !== false, lbl:X.lbl !== false, k:part ? 4 : 3}));
  try{
    // the patched units: one picture for each part of the rack that has some
    for(const u of part ? _dwRk3Cords(it, E.d).wins.slice(0, 4) : [null]){ const o = u ? {u} : null, a = _dwRk3Aspect(S, v, o), url = _dwRk3Shot(S, v, Math.round(a >= 1 ? big : big * a), Math.round(a >= 1 ? big / a : big), Object.assign({jpg:1}, o)); if(url) out.push([url, u]); }
  } catch(e){ console.warn(e); }
  finally { _dwRk3Free(S); }
  if(my !== _dwRk3PrevN || !document.getElementById("dwRk3Prev")) return;
  box.classList.toggle("big", !!zoom); box.innerHTML = out.length ? out.map(([url, u]) => `<img src="${url}" alt="The rack in 3D${u ? `, U${u[0]} to U${u[1]}` : ""}" onclick="dwRk3Zoom()">`).join("") + `<button type="button" class="dw-rk3-z" onclick="dwRk3Zoom()" aria-label="${zoom ? "Smaller" : "Larger"}">${zoom ? "−" : "＋"}</button>` : `<div class="dw-note">⚠ The 3D picture could not be drawn on this device. GLB, OBJ and the PDF still work.</div>`;
};
// Larger, to read the ports; then it is moved with the finger
window.dwRk3Zoom = function(){ const E = _dwE; if(!E) return; E.rk3Big = E.rk3Big ? 0 : 1; dwRk3Prev(); };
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
Object.assign(window, {DW_RK3_VIEWS, DwCvPaint, dwRk3Racks, dwRk3Units, dwRk3FaceCanvas, dwRk3Plates, dwRk3RailCanvas, dwRk3Model, dwRk3Make, dwRk3Pdf, dwRk3Layout,
  dwRk3PageList, dwRk3Elev, dwRk3Screen, dwRk3Compose, dwRk3SheetPics, dwRk3CanGL, _dwRack3dReady});
