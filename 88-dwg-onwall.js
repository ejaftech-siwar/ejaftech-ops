// ═══════════════════════════════════════════════════════════════════════════
//  GIRÊK · DRAWINGS — devices on their wall, in 3D (v353)
//
//  A reader, an exit button, a controller or a camera is placed with a finger
//  beside its wall, clear of the lines, and seldom turned to face the room. On
//  the plan that reads well; in 3D it hung in the air, half a metre from the
//  wall and seen from its edge. Here every device that lives on a wall is put
//  on the face of the wall it stands beside, turned to the room, beside the
//  opening when it was drawn across one, a lock and a contact at the head of
//  their door. A camera keeps its place and its view: an arm joins it to the
//  wall. The drawing itself is not changed.
//
//  Used by 32 (devices), 47 (ends of the cables) and 28 (a word in the panel
//  of a device that nothing holds).
// ═══════════════════════════════════════════════════════════════════════════
const DW_OW_ALSO = new Set(["acs_ctrl", "ids_panel", "fa_panel", "fa_mod", "pa_horn", "pw_ev", "tv_amp", "tv_spl", "tv_tap", "nc_ctrl", "bms_io", "bms_mtr", "er_bond", "lp_cnt", "ftth_fdb", "ftth_fat", "ftth_atb", "ftth_ont", "net_cab"]);
const DW_OW_NOT = new Set(["net_dp", "net_mu", "nc_desk", "pa_mic", "lk_spot", "env_rpdu", "ids_beam", "dt_win"]);      // outlets have their own (84); the rest stand on a desk or the floor
const DW_OW_HALF = {acs_reader:0.06, acs_bio:0.085, acs_rex:0.043, acs_bg:0.043, acs_icom:0.095, ids_kp:0.05, fa_mcp:0.05};      // half its height: the cable reaches its top edge
const _dwOwN = v => Number(v) || 0;

function dwOwIs(it){
  const K = it && dwKind(it.k); if(!K || K.cam || K.door || K.rack || K.pole || DW_OW_NOT.has(it.k) || (it.p || {}).onRoof) return false;
  if(typeof DW3P_RACKU !== "undefined" && DW3P_RACKU[it.k]) return false;
  if(DW_OW_ALSO.has(it.k)) return true;
  const S = typeof dwMdSize === "function" ? dwMdSize(it) : null;
  if(S) return !!((S.wall || S.custom && S.o.wall && S.H <= 1200 && S.D <= 400) && !S.o.u);
  return DW3_WALL[it.k] != null;
}
function _dwOwTol(it, d, u){ const R = typeof dwItR === "function" ? dwItR(it, d) : dwSymR(d); return Math.max(0.6 * u, Math.min(1.5 * u, R * 1.3)); }
// The wall a point stands beside: {r, t along it, s across it, dd to its face, side, n outwards on that side}
function _dwOwWall(d, x, y, a, tol, zNeed){
  if(!(d.walls || []).length || typeof dwArchModel !== "function") return null; let b = null;
  dwArchModel(d).recs.forEach(r => {
    const wh = _dwOwN(r.w.h) > 0 ? _dwOwN(r.w.h) : 3; if(zNeed && wh < zNeed) return;
    const vx = x - r.w.a[0], vy = y - r.w.a[1], t = vx * r.dir[0] + vy * r.dir[1], s = vx * r.nrm[0] + vy * r.nrm[1];
    const dd = Math.hypot(s > r.L ? s - r.L : s < -r.R ? -r.R - s : 0, t < r.ta ? r.ta - t : t > r.tb ? t - r.tb : 0);
    if(dd <= tol && (!b || dd < b.dd - 1e-9)) b = {r, t:Math.max(r.ta, Math.min(r.tb, t)), s, dd};
  });
  if(!b) return null; const r = b.r;
  if(b.s > r.L) b.side = 1; else if(b.s < -r.R) b.side = -1;
  else {      // drawn on the wall itself: the side it looks to, else the side that has a room, else the nearer face
    const c = Math.cos(a) * r.nrm[0] + Math.sin(a) * r.nrm[1], rm = q => typeof dwRoomOfPt === "function" && dwRoomOfPt(d, x + r.nrm[0] * q, y + r.nrm[1] * q) ? 1 : 0, e = r.T * 1.1, p = rm(e), m = rm(-e);
    b.side = Math.abs(c) > 0.35 ? (c > 0 ? 1 : -1) : p !== m ? (p ? 1 : -1) : b.s >= (r.L - r.R) / 2 ? 1 : -1;
  }
  b.n = [r.nrm[0] * b.side, r.nrm[1] * b.side]; b.v = b.side > 0 ? r.L : -r.R; b.a = Math.atan2(b.n[1], b.n[0]);
  return b;
}
// Where a device of a wall hangs in 3D: {x, y on the face, a in degrees, z when the door decides it}; null: as it is drawn
function dwOwFit(it, d){
  const u = d && dwUpm(d); if(!(u > 0) || !dwOwIs(it)) return null;
  const x = _dwOwN(it.x), y = _dwOwN(it.y), a = _dwOwN(it.a) * Math.PI / 180, W = _dwOwWall(d, x, y, a, _dwOwTol(it, d, u), 0); if(!W) return null;
  const r = W.r, ops = []; for(const o of dwArchModel(d).O.values()) if(o.r === r) ops.push(o);
  // a lock or a contact beside a door goes to the head of that door, as in a door set
  if(/^(acs_lock|acs_dc|ids_mag)$/.test(it.k) && typeof dwDoorSetFit === "function"){
    const near = ops.filter(o => o.o.k !== "win").map(o => [o, W.t < o.s0 ? o.s0 - W.t : W.t > o.s1 ? W.t - o.s1 : 0]).sort((p, q) => p[1] - q[1])[0];
    if(near && near[1] <= u){
      const F = dwDoorSetFit({id:"ow", k:"acs_door", x, y, a:0, p:{host:near[0].o.id, rOut:false, rIn:false, rex:false, bg:false, lock:true, dc:true}}, d), q = F && F.parts.find(p => p.k === (it.k === "acs_lock" ? "acs_lock" : "acs_dc"));
      if(q) return {x:q.x, y:q.y, a:q.rot * 180 / Math.PI, z:q.z, W, door:near[0].o};
    }
  }
  const S = typeof dwMdSize === "function" ? dwMdSize(it) : null, hw = (S && S.W ? S.W / 2000 : 0.06) * u, z = DW3_WALL[it.k] != null ? DW3_WALL[it.k] : 1.5;
  let t = W.t;
  ops.forEach(o => {      // across an opening: beside it, on the nearer side
    const lo = o.o.k === "win" ? _dwOwN(o.o.sill) : 0, hi = lo + (_dwOwN(o.o.ht) || 2.1), m = hw + 0.08 * u; if(z < lo - 0.1 || z > hi + 0.1 || t <= o.s0 - m || t >= o.s1 + m) return;
    const l = o.s0 - m, h = o.s1 + m, okL = l > r.ta, okH = h < r.tb; if(okL && (!okH || t - l <= h - t)) t = l; else if(okH) t = h;
  });
  const P = _dwaPt(r, t, W.v); return {x:P[0], y:P[1], a:W.a * 180 / Math.PI, W};
}
// After its model is made: its back on the wall, whatever the depth of the model
function dwOwSeat(root, n0, F){
  if(F.door) { for(let i = n0; i < root.children.length; i++) root.children[i].position.z = F.z; return; }
  const c = Math.cos(F.a * Math.PI / 180), s = Math.sin(F.a * Math.PI / 180);
  for(let i = n0; i < root.children.length; i++){
    const g = root.children[i]; let b = null; try{ b = typeof _dwRdBox === "function" ? _dwRdBox(g) : null; }catch(e){ b = null; } if(!b || !isFinite(b.x0) || Math.abs(b.x0) > 1) continue;
    const k = 0.001 - b.x0 * (g.scale ? g.scale.x : 1); g.position.x += c * k; g.position.y += s * k;
  }
}

// ── Cameras ─────────────────────────────────────────────────────────────────
function dwOwCam(it, d){
  const K = it && dwKind(it.k), p = (it && it.p) || {}, u = d && dwUpm(d); if(!K || !K.cam || K.cam === "fish" || p.pole || p.cpcol || p.onRoof || !(u > 0)) return null;
  const x = _dwOwN(it.x), y = _dwOwN(it.y), h = _dwOwN(p.h) > 0 ? _dwOwN(p.h) : 3, W = _dwOwWall(d, x, y, _dwOwN(it.a) * Math.PI / 180, Math.max(0.6 * u, Math.min(1.5 * u, dwSymR(d) * 1.2)), h - 0.05); if(!W) return null;
  if(it.k === "cam_dome"){ const r = typeof dwRoomOfPt === "function" ? dwRoomOfPt(d, x, y) : null; if(r && _dwOwN(r.h) > 0 && h > _dwOwN(r.h) - 0.12) return null; }      // right under the ceiling: it is on the ceiling
  const P = _dwaPt(W.r, W.t, W.v); W.x = P[0]; W.y = P[1]; W.dm = Math.max(0, (x - P[0]) * W.n[0] + (y - P[1]) * W.n[1]) / u; W.lx = ((x - P[0]) * W.r.dir[0] + (y - P[1]) * W.r.dir[1]) / u; return W;
}
// v375: a camera in the middle of a room hangs from its ceiling; the plate and the arm of its wall mount stood in the air behind it. v376: a fisheye too: it was 3 m up, also where the ceiling is lower
function _dwOwHang(g, it, d, X, Y, mat){
  const p = it.p || {}, K0 = dwKind(it.k), x = _dwOwN(it.x), y = _dwOwN(it.y), fish = K0.cam === "fish", M = g.children.filter(m => m.userData && m.userData.wm); if(!M.length && !fish || p.pole || p.cpcol || p.onRoof || typeof dwRoomOfPt !== "function" || typeof dw3pCeil !== "function" || !dwRoomOfPt(d, x, y)) return false;
  const K = _dw3MdKit(mat), dome = it.k === "cam_dome" || fish, top = fish ? 0 : dome ? 0.019 : K0.cam === "ptz" ? 0.1 : 0.14, c = dw3pCeil(d, x, y) - 0.012, z0 = g.position.z, z = dome && c - z0 - top < 0.3 ? c - top : Math.min(z0, c - top - (dome ? 0 : 0.06)), h = c - z - top;
  M.forEach(m => g.remove(m)); g.position.set(X(x), Y(y), z); if(h > 0.004){ K.cyl(g, 0, 0, top - 0.006, 0.016, h + 0.006, "#ECECE8"); K.cyl(g, 0, 0, top + h - 0.014, 0.05, 0.014, "#ECECE8"); } return true;
}
function dwOwCam3(root, g, it, d, X, Y, mat){
  if(typeof _dw3MdKit !== "function") return false; const W = dwOwCam(it, d); if(!W) return _dwOwHang(g, it, d, X, Y, mat);
  const K = _dw3MdKit(mat), c = Math.cos(W.a), s = Math.sin(W.a), fx = X(W.x), fy = Y(W.y), z = g.position.z, arm = (L, zc, w, h) => {
    if(L < 0.012) return; const q = new THREE.Group(); K.box(q, L / 2, 0, 0, L, w, h, "#ECECE8"); K.box(q, 0.006, 0, 0, 0.012, w * 2.2, h * 2.6, "#ECECE8"); q.position.set(fx, fy, z + zc); q.rotation.z = W.a; root.add(q); };
  if(it.k === "cam_dome" || it.k === "cam_ptz"){      // the dome turns inside: its arm goes straight to the wall
    const b = _dwRdBox(g), re = b ? -b.x0 : 0.12, D = Math.max(W.dm, re + 0.002); g.rotation.z = W.a; g.position.x = fx + c * D; g.position.y = fy + s * D; arm(D - re, it.k === "cam_ptz" ? 0.08 : 0.03, 0.05, 0.04); return true;
  }
  const a = _dwOwN(it.a) * Math.PI / 180, cf = Math.cos(a - W.a), B = 0.2075, need = cf > 0.9 ? 0.002 : 0.08 + 0.33 * Math.max(0, -cf);      // how far its base must stand from the wall for the body to clear it
  const bn = Math.max(need, W.dm - (B - 0.12) * cf); g.rotation.z = a; g.position.x = fx + c * bn + Math.cos(a) * B; g.position.y = fy + s * bn + Math.sin(a) * B; arm(bn - (cf > 0.9 ? 0 : 0.01), typeof dwRlOk === "function" && dwRlOk() ? 0 : -0.06, 0.05, 0.05);
  return true;
}

// ── Cables ──────────────────────────────────────────────────────────────────
// The end of a cable at a device of a wall: down the wall to it, not beside it
function dwOwEnd(it, d){
  const K = it && dwKind(it.k); if(!K) return null; const W = K.cam ? dwOwCam(it, d) : null, F = W || dwOwFit(it, d); if(!F) return null;
  const n = (W || F.W).n, u = dwUpm(d) || 1; return [F.x + n[0] * 0.02 * u, F.y + n[1] * 0.02 * u];
}

// ── A word on the plan ──────────────────────────────────────────────────────
function dwOwHTML(it){
  const E = _dwE, d = E && E.d, K = it && dwKind(it.k), u = d && dwUpm(d); if(!K || !(u > 0) || !(d.walls || []).length) return "";
  const p = it.p || {}, cam = !!K.cam; if(cam ? p.pole || p.cpcol || p.onRoof : !dwOwIs(it)) return "";
  const x = _dwOwN(it.x), y = _dwOwN(it.y), tol = cam ? Math.max(0.6 * u, Math.min(1.5 * u, dwSymR(d) * 1.2)) : _dwOwTol(it, d, u);
  if(_dwOwWall(d, x, y, 0, tol, 0) || (cam && typeof dwRoomOfPt === "function" && dwRoomOfPt(d, x, y))) return "";
  const po = cam && d.items.some(q => dwKind(q.k) && dwKind(q.k).pole);
  return `<div class="dw-sec"><div class="dw-warn">Nothing holds it here: there is no wall ${cam ? "or ceiling" : "within " + dwRound(tol / u, 1) + " m"}. ${cam ? (po ? "Choose its pole under On pole, or move it to a wall." : "Move it to a wall, or place a pole and tap the camera onto it.") : "Move it beside its wall and 3D puts it on it."}</div></div>`;
}

Object.assign(window, {dwOwIs, dwOwFit, dwOwCam, dwOwEnd, dwOwHTML});
