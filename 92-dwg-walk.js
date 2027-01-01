// ════════════════════════════════════════════════════════════════════════════
//  v355 · A WALK INSIDE THE BUILDING
//  In the 3D view the eye goes down to 1.6 m and walks: a stick or the arrow
//  keys move, a finger or the mouse turns the head. Walls, windows and columns
//  stop, doors let through. "Tour" walks from room to room by itself, and
//  "Video" records the tour on this device, with the room's name on it.
//  Nothing is written in the drawing. How the walker looks (lens, zoom, height,
//  map, light) and follows a touched floor is in 93-dwg-view3.js.
// ════════════════════════════════════════════════════════════════════════════
const DW_WK = {eye:1.6, r:0.22, v:1.5, fov:68};
// v382: the systems (96 to 112) are tried by the walker, and from the general view too (159). Then S.tv stands in for the walker:
// it has a floor, its walls and rooms, and a place only when a person was put in
function dsW(S){ return S.walk || S.tv || null; }
// From where one sees and hears: the walker's eyes, or outside the point one looks at. How far a place is from there, as it seems: seen from afar everything is near
function dsEar(S){ const W = S.walk; return W ? {x:W.x, y:W.y} : S.tgt ? {x:S.tgt.x, y:S.tgt.y} : {x:0, y:0}; }
function dyEar(S, x, y){ const e = dsEar(S), d = Math.hypot(x - e.x, y - e.y); return S.walk ? d : d / Math.max(1, (S.rad || 12) / 12); }
function _dwWkFloor(S){ if(!S.bl) return S.d; const F = S.bl.F, W = dsW(S); return F[Math.max(0, Math.min(F.length - 1, W ? W.k : 0))]; }
// Metres of the scene for a point of the drawing, and back
function _dwWkXf(S, d){
  if(S.bl){ const X = dwBldXf(d); return {X:x => X.X(x) - S.cx, Y:y => X.Y(y) - S.cy, u:X.u}; }
  const u = dwUpm(d) || 1; return {X:x => (x - S.cx) / u, Y:y => (y - S.cy) / u, u};
}
// What stops a walker, as edges in the scene's metres; kept in squares of 1 m
function dwWkSolid(d, X){
  const m = dwArchModel(d), seg = [], poly = [], put = p => { const q = []; for(let i = 0; i + 1 < p.length; i += 2) q.push(X.X(p[i]), X.Y(p[i + 1])); if(q.length < 6) return; poly.push(q); for(let i = 0; i < q.length; i += 2){ const j = (i + 2) % q.length; seg.push([q[i], q[i + 1], q[j], q[j + 1]]); } };
  m.pieces.forEach(p => put(p.poly)); m.O.forEach(o => { if(o.o.k === "win") o.slice.forEach(put); });
  (d.cols || []).forEach(c => { const w = (Number(c.w) || 0.4) / 2 * X.u, h = (Number(c.dp) || Number(c.w) || 0.4) / 2 * X.u, a = (Number(c.a) || 0) * Math.PI / 180, ca = Math.cos(a), sa = Math.sin(a), x = Number(c.x), y = Number(c.y); if(isFinite(x) && isFinite(y)) put([[-w, -h], [w, -h], [w, h], [-w, h]].reduce((o, q) => o.concat(x + q[0] * ca - q[1] * sa, y + q[0] * sa + q[1] * ca), [])); });
  const G = new Map(); seg.forEach(s => { for(let i = Math.floor(Math.min(s[0], s[2]) - 0.5); i <= Math.floor(Math.max(s[0], s[2]) + 0.5); i++) for(let j = Math.floor(Math.min(s[1], s[3]) - 0.5); j <= Math.floor(Math.max(s[1], s[3]) + 0.5); j++){ const k = i + "," + j; let L = G.get(k); if(!L) G.set(k, L = []); L.push(s); } });
  return {seg, poly, G};
}
function _dwWkSegD(x, y, s){ const dx = s[2] - s[0], dy = s[3] - s[1], l = dx * dx + dy * dy, t = l ? Math.max(0, Math.min(1, ((x - s[0]) * dx + (y - s[1]) * dy) / l)) : 0; return [x - s[0] - t * dx, y - s[1] - t * dy]; }
function dwWkFree(B, x, y, r){ const L = B.G.get(Math.floor(x) + "," + Math.floor(y)) || []; for(const s of L){ const q = _dwWkSegD(x, y, s); if(q[0] * q[0] + q[1] * q[1] < r * r) return false; } return !B.poly.some(p => _dwkIn(x, y, p)); }
// One step: what is left of it after the walls have pushed back (sliding along them)
function dwWkMove(B, x, y, dx, dy, r){
  r = r || DW_WK.r; const n = Math.max(1, Math.ceil(Math.hypot(dx, dy) / (r * 0.5)));
  for(let i = 0; i < n; i++){
    let nx = x + dx / n, ny = y + dy / n;
    for(let k = 0; k < 3; k++) for(const s of B.G.get(Math.floor(nx) + "," + Math.floor(ny)) || []){ const q = _dwWkSegD(nx, ny, s), l = Math.hypot(q[0], q[1]); if(l < r && l > 1e-9){ nx += q[0] / l * (r - l); ny += q[1] / l * (r - l); } }
    if(!dwWkFree(B, nx, ny, r * 0.9)) break;
    if((nx - x) * dx + (ny - y) * dy <= 1e-4 * r * Math.hypot(dx, dy) && dwWkFree(B, x, y, r * 0.9)) break;      // v361: in a corner the walls pushed one back and forth by up to a centimetre at every picture: the view shook
    x = nx; y = ny;
  } return [x, y];
}
// ── The way through the rooms ───────────────────────────────────────────────
// A grid of 20 cm where a person fits; the shortest way from square to square.
function dwWkGrid(B, bb){
  let c = 0.2; const w = bb.x1 - bb.x0 + 5, h = bb.y1 - bb.y0 + 5; while((w / c) * (h / c) > 260000) c *= 1.2; const nx = Math.ceil(w / c), ny = Math.ceil(h / c), x0 = bb.x0 - 2.5, y0 = bb.y0 - 2.5, ok = new Uint8Array(nx * ny).fill(1), r = Math.max(DW_WK.r + 0.03, c * 0.75);
  B.seg.forEach(s => { const i0 = Math.max(0, Math.floor((Math.min(s[0], s[2]) - r - x0) / c)), i1 = Math.min(nx - 1, Math.ceil((Math.max(s[0], s[2]) + r - x0) / c)), j0 = Math.max(0, Math.floor((Math.min(s[1], s[3]) - r - y0) / c)), j1 = Math.min(ny - 1, Math.ceil((Math.max(s[1], s[3]) + r - y0) / c)); for(let j = j0; j <= j1; j++) for(let i = i0; i <= i1; i++){ const q = _dwWkSegD(x0 + (i + 0.5) * c, y0 + (j + 0.5) * c, s); if(q[0] * q[0] + q[1] * q[1] < r * r) ok[j * nx + i] = 0; } });
  const at = (x, y) => { let I = Math.floor((x - x0) / c), J = Math.floor((y - y0) / c), best = -1, bd = 1e9; for(let k = 0; k <= 12 && best < 0; k++) for(let j = J - k; j <= J + k; j++) for(let i = I - k; i <= I + k; i++){ if(i < 0 || j < 0 || i >= nx || j >= ny || !ok[j * nx + i] || Math.max(Math.abs(i - I), Math.abs(j - J)) !== k) continue; const q = Math.hypot(i - I, j - J); if(q < bd){ bd = q; best = j * nx + i; } } return best; };
  return {c, nx, ny, x0, y0, ok, at, P:k => [x0 + (k % nx + 0.5) * c, y0 + (Math.floor(k / nx) + 0.5) * c]};
}
function _dwWkFlood(G, from){
  const N = G.nx * G.ny, D = new Float32Array(N).fill(Infinity), U = new Int32Array(N).fill(-1), Q = [[from]]; D[from] = 0; const st = [[1, 0, 2], [-1, 0, 2], [0, 1, 2], [0, -1, 2], [1, 1, 3], [1, -1, 3], [-1, 1, 3], [-1, -1, 3]];
  for(let d = 0; d < Q.length; d++){ const L = Q[d]; if(!L) continue; for(const k of L){ if(D[k] !== d) continue; const i = k % G.nx, j = (k - i) / G.nx; for(const s of st){ const a = i + s[0], b = j + s[1]; if(a < 0 || b < 0 || a >= G.nx || b >= G.ny) continue; const q = b * G.nx + a; if(!G.ok[q] || (s[2] === 3 && (!G.ok[j * G.nx + a] || !G.ok[b * G.nx + i])) || D[q] <= d + s[2]) continue; D[q] = d + s[2]; U[q] = k; (Q[d + s[2]] = Q[d + s[2]] || []).push(q); } } Q[d] = null; }
  return {D, U};
}
function _dwWkClear(G, a, b){ const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(L / (G.c * 0.4)); for(let i = 0; i <= n; i++){ const x = a[0] + (b[0] - a[0]) * i / (n || 1), y = a[1] + (b[1] - a[1]) * i / (n || 1); if(!G.ok[Math.floor((y - G.y0) / G.c) * G.nx + Math.floor((x - G.x0) / G.c)]) return false; } return true; }
// rooms: [{x, y, name, area}] in the scene's metres. Nearest unseen room next.
function dwWkTour(G, rooms, start){
  const legs = [], left = rooms.map(r => ({r, k:G.at(r.x, r.y)})).filter(q => q.k >= 0); let k = G.at(start[0], start[1]), lost = rooms.length - left.length; if(k < 0) return {legs, lost:rooms.length};
  while(left.length){
    const F = _dwWkFlood(G, k); left.sort((a, b) => F.D[a.k] - F.D[b.k]); const n = left.shift(); if(F.D[n.k] === Infinity){ lost += left.length + 1; break; }
    const P = []; for(let q = n.k; q >= 0; q = F.U[q]) P.push(G.P(q)); P.reverse(); const path = [P[0]]; let i = 0; while(i < P.length - 1){ let j = Math.min(P.length - 1, i + 120); while(j > i + 1 && !_dwWkClear(G, P[i], P[j])) j--; path.push(P[j]); i = j; }
    legs.push({room:n.r, path}); k = n.k;
  } return {legs, lost};
}
// The tour as moments: {t, x, y, a (heading), name}. 1.3 m a second, a slow look round in each room.
function dwWkFilm(T, heading){
  const K = []; let t = 0, a = heading || 0; const turn = (to, sp) => { const d = ((to - a) % (2 * Math.PI) + 3 * Math.PI) % (2 * Math.PI) - Math.PI; const q = Math.abs(d) / (sp || 1.6); a += d; return q; };
  T.legs.forEach((g, i) => {
    const P = g.path; if(!K.length) K.push({t:0, x:P[0][0], y:P[0][1], a, name:g.room.name});
    for(let j = 1; j < P.length; j++){ const dx = P[j][0] - P[j - 1][0], dy = P[j][1] - P[j - 1][1], L = Math.hypot(dx, dy); if(L < 0.02) continue; const w = turn(Math.atan2(dy, dx)); if(w > 0.05){ t += w; K.push({t, x:P[j - 1][0], y:P[j - 1][1], a, name:g.room.name}); } t += L / 1.3; K.push({t, x:P[j][0], y:P[j][1], a, name:g.room.name}); }
    const e = P[P.length - 1], big = (g.room.area || 0) > 6, sw = big ? 1.75 * Math.PI : 0.9 * Math.PI, d = i % 2 ? -1 : 1; for(let q = 1; q <= 4; q++){ a += d * sw / 4; t += sw / 4 / 0.8; K.push({t, x:e[0], y:e[1], a, name:g.room.name}); }
  }); return {K, secs:t};
}
function dwWkAt(F, t){ const K = F.K; let i = 1; while(i < K.length - 1 && K[i].t < t) i++; const p = K[i - 1] || K[0], q = K[i] || p, l = q.t - p.t, s = l > 0 ? Math.max(0, Math.min(1, (t - p.t) / l)) : 1, e = Math.abs(q.a - p.a) > 0.01 && Math.hypot(q.x - p.x, q.y - p.y) < 0.01 ? s * s * (3 - 2 * s) : s; return {x:p.x + (q.x - p.x) * s, y:p.y + (q.y - p.y) * s, a:p.a + (q.a - p.a) * e, name:q.name}; }

// ── In the 3D view ──────────────────────────────────────────────────────────
window.dwWalkOpen = async function(){
  if(!document.getElementById("dw3d")) await dw3dOpen(); if(_dw3 && _dw3.R) dwWalkOn();
};
function _dwWkRoomList(S){
  const d = _dwWkFloor(S), X = _dwWkXf(S, d), out = []; try{ dwRoomInfo(d).forEach(q => { if(!q.poly || q.dup) return; const P = _dwkPolyOf(q.poly); let x = X.X(Number(q.r.x)), y = X.Y(Number(q.r.y)); const c = dwBlLabelAt({t:"", poly:P}); if(_dwkIn(c[0], c[1], P) && !(q.holes || []).some(h => _dwkIn(c[0], c[1], _dwkPolyOf(h)))){ x = X.X(c[0]); y = X.Y(c[1]); } out.push({x, y, name:dwRoomLabel(q.r) || "Room", area:q.area, poly:P, h:Number(q.r.h)}); }); }catch(e){ console.warn("walk", e); } return out;
}
function _dwWkEnter(S, place){      // the floor the walker stands on
  const W = S.walk, d = _dwWkFloor(S), X = _dwWkXf(S, d); W.B = dwWkSolid(d, X); W.R = _dwWkRoomList(S); W.G = null; W.z = S.bl ? dwBldLevels(S.bl.F)[W.k] : 0; W.F = null; W.tour = false;
  if(place){ const G = _dwWkGrid(S), big = W.R.slice().sort((a, b) => b.area - a.area)[0], bb = S.bb, p = big ? [big.x, big.y] : [(bb.x0 + bb.x1) / 2, (bb.y0 + bb.y1) / 2], k = G.at(p[0], p[1]), q = k >= 0 ? G.P(k) : p; W.x = q[0]; W.y = q[1]; W.a = _dwWkLook(W.B, W.x, W.y); W.p = -0.04; }
}
// The longest view from a point, so the walk does not start with a wall in the face
function _dwWkLook(B, x, y){ let best = 0, bd = -1; for(let i = 0; i < 24; i++){ const a = i * Math.PI / 12, c = Math.cos(a), s = Math.sin(a); let t = 0.3; while(t < 25 && dwWkFree(B, x + c * t, y + s * t, 0.05)) t += 0.3; if(t > bd){ bd = t; best = a; } } return best; }
function _dwWkGrid(S){ const W = dsW(S); if(!W.G){ const b = {x0:Infinity, y0:Infinity, x1:-Infinity, y1:-Infinity}; W.B.seg.forEach(s => { b.x0 = Math.min(b.x0, s[0], s[2]); b.x1 = Math.max(b.x1, s[0], s[2]); b.y0 = Math.min(b.y0, s[1], s[3]); b.y1 = Math.max(b.y1, s[1], s[3]); }); W.G = dwWkGrid(W.B, isFinite(b.x0) ? b : S.bb); } return W.G; }
// v369: roads, bays, gates and vehicles are a place to walk too, without any wall
function _dwWkCan(S){ return (S.bl ? S.bl.F : [S.d]).some(d => (d.walls || []).some(w => w.ty !== "sep") || (d.items || []).some(it => /^(rd_|pk_|dt_lane|site_|veh_|acs_barrier)/.test(it.k))); }
function dwWalkOn(){
  const S = _dw3; if(!S || S.walk || !S.R) return;
  if(!_dwWkCan(S)) return toast("Draw the walls or the site first \u2014 there is nothing to walk in yet");
  const o = S.opt, F = S.bl && S.bl.F; let k = 0; if(F){ k = F.findIndex(d => d.id === o.fl); if(k < 0) k = F.findIndex(d => (Number(d.bld.i) || 0) >= 0 && (d.walls || []).length); if(k < 0) k = 0; }
  S.walk = {k, x:0, y:0, z:0, a:0, p:0, key:new Set(), jx:0, jy:0, t:0, was:{opt:Object.assign({}, o), th:S.th, ph:S.ph, rad:S.rad, tgt:S.tgt.clone(), fov:S.cam.fov}};
  if(F) Object.assign(o, {fl:null, only:false, ex:false, slab:true}); else Object.assign(o, {cov:false, cut:false, lbl:false, roof:true});
  _dw3Build(); _dwWkEnter(S, true); S.cam.fov = DW_WK.fov; S.ov.classList.add("walk"); const T = S.ov.querySelector(".dw-t1"); if(T) T.textContent = "Walk inside";
  const el = document.createElement("div"); el.id = "dwWk"; el.className = "wk"; el.innerHTML = `<div class="wk-nm" id="wkNm"></div><div class="wk-st" id="wkSt" aria-label="Walk"><i></i></div><div class="wk-out" id="wkOut"></div>`; document.getElementById("dw3st").appendChild(el);
  const st = el.querySelector("#wkSt"), kn = st.querySelector("i"), W = S.walk, mv = e => { const r = st.getBoundingClientRect(), R = r.width / 2; let x = (e.clientX - r.left - R) / R, y = (e.clientY - r.top - R) / R; const l = Math.hypot(x, y); if(l > 1){ x /= l; y /= l; } W.jx = x; W.jy = -y; kn.style.transform = `translate(${x * R * 0.6}px,${y * R * 0.6}px)`; _dwWkGo(S); }, up = () => { W.jx = W.jy = 0; kn.style.transform = ""; };
  st.addEventListener("pointerdown", e => { e.preventDefault(); e.stopPropagation(); try{ st.setPointerCapture(e.pointerId); }catch(x){} _dwWkStop(S); W.jid = e.pointerId; mv(e); }); st.addEventListener("pointermove", e => { if(W.jid === e.pointerId) mv(e); }); ["pointerup", "pointercancel"].forEach(n => st.addEventListener(n, e => { if(W.jid === e.pointerId){ W.jid = null; up(); } }));
  W.kd = e => { const k = _dwWkKey(e); if(!k || /^(input|select|textarea)$/i.test((e.target || {}).tagName || "") || document.getElementById("dwSheet")) return; e.preventDefault(); W.fast = e.shiftKey; W.key.add(k); _dwWkStop(S); _dwWkGo(S); }; W.ku = e => { const k = _dwWkKey(e); if(k) W.key.delete(k); W.fast = e.shiftKey; }; W.bl = () => W.key.clear();
  window.addEventListener("keydown", W.kd); window.addEventListener("keyup", W.ku); window.addEventListener("blur", W.bl);
  _dw3Bar(); _dw3Size(); _dw3Apply();
}
function _dwWkKey(e){ return {ArrowUp:"f", KeyW:"f", ArrowDown:"b", KeyS:"b", ArrowLeft:"l", ArrowRight:"r", KeyA:"sl", KeyD:"sr"}[e.code] || ""; }
function _dwWkFree(S){ const W = S.walk; if(!W) return; W.dead = true; if(W.mr){ W.drop = true; try{ W.mr.stop(); }catch(e){} } window.removeEventListener("keydown", W.kd); window.removeEventListener("keyup", W.ku); window.removeEventListener("blur", W.bl); if(W.raf) cancelAnimationFrame(W.raf); const e = document.getElementById("dwWk"); if(e) e.remove(); S.walk = null; }
window.dwWalkOff = function(){
  const S = _dw3, W = S && S.walk; if(!W) return; const w = W.was; _dwWkFree(S); S.ov.classList.remove("walk"); const T = S.ov.querySelector(".dw-t1"); if(T) T.textContent = "3D view";
  Object.assign(S.opt, w.opt); S.th = w.th; S.ph = w.ph; S.rad = w.rad; S.tgt.copy(w.tgt); S.cam.fov = w.fov; _dw3Build(); _dw3Bar(); _dw3Size(); _dw3Apply();
};
window.dwWalkFloor = function(k){ const S = _dw3, W = S && S.walk; if(!W || !S.bl || W.mr) return; k = Number(k); if(!(S.bl.F[k].walls || []).length) return toast("This floor has no walls yet"); W.k = k; _dwWkEnter(S, true); _dw3Bar(); _dw3Apply(); };
window.dwWalkTo = function(i){ const S = _dw3, W = S && S.walk, r = W && W.R[Number(i)]; if(!r || W.mr) return; _dwWkStop(S); const G = _dwWkGrid(S), k = G.at(r.x, r.y); if(k < 0) return toast("There is no room to stand there"); const p = G.P(k); W.x = p[0]; W.y = p[1]; W.a = _dwWkLook(W.B, W.x, W.y); W.p = -0.04; _dw3Apply(); };
function _dwWkStop(S){ const W = S.walk; if(!W || !W.tour) return; if(W.mr){ W.drop = true; W.why = "The recording stopped because the tour was interrupted"; try{ W.mr.stop(); }catch(e){} } W.tour = false; _dw3Bar(); }
window.dwWalkTour = function(){
  const S = _dw3, W = S && S.walk; if(!W) return; if(W.tour){ _dwWkStop(S); return; }
  if(!W.R.length){ toast("The tour goes from room to room. Mark the rooms first: Build, then Room"); return false; }
  if(!W.F || W.ft >= W.F.secs - 0.05){ const T = dwWkTour(_dwWkGrid(S), W.R, [W.x, W.y]); if(!T.legs.length){ toast("No way was found from here to a room"); return false; } W.F = dwWkFilm(T, W.a); W.ft = 0; if(T.lost) toast(`${T.lost} room${T.lost === 1 ? " has" : "s have"} no door to reach ${T.lost === 1 ? "it" : "them"} by and ${T.lost === 1 ? "is" : "are"} left out`, 5000); }
  W.tour = true; W.t = 0; _dw3Bar(); _dwWkGo(S); return true;
};
function _dwWkGo(S){ const W = S.walk; if(!W || W.raf) return; W.t = 0; const f = now => { W.raf = 0; if(_dw3 !== S || S.walk !== W) return; if(W.t && now - W.t < 10){ W.raf = requestAnimationFrame(f); return; }      // v361: on a 120 Hz screen every second picture: an even pace, not a race that stumbles
    const dt = W.t ? Math.min(0.1, (now - W.t) / 1000) : 0.016; W.t = now; if(_dwWkStep(S, dt)) W.raf = requestAnimationFrame(f); }; W.raf = requestAnimationFrame(f); }
function _dwWkStep(S, dt){
  const W = S.walk; let on = false;
  if(W.tour){ W.ft += dt; const q = dwWkAt(W.F, W.ft); W.x = q.x; W.y = q.y; W.a = q.a; W.p += (-0.05 - W.p) * Math.min(1, dt * 2); on = true; if(W.ft >= W.F.secs){ W.tour = false; W.F = null; on = false; _dw3Bar(); if(W.mr && !W.end) W.end = setTimeout(() => { try{ if(W.mr) W.mr.stop(); }catch(e){} }, 400); } }
  else {
    const k = n => W.key.has(n) ? 1 : 0, v = DW_WK.v * (W.fast ? 2 : 1); W.a += ((k("l") - k("r")) * 1.7 - (Math.abs(W.jx) > 0.15 ? W.jx * 1.3 : 0)) * dt; const f = k("f") - k("b") + W.jy, s = k("sr") - k("sl");
    if(f || s){ const c = Math.cos(W.a), n = Math.sin(W.a), q = dwWkMove(W.B, W.x, W.y, (c * f + n * s) * v * dt, (n * f - c * s) * v * dt, DW_WK.r); W.x = q[0]; W.y = q[1]; } on = !!(f || s || W.jx || W.key.size); if(on) W.F = null;
  }
  _dwWkCam(S); S.R.render(S.scene, S.cam); _dwWkFrame(S); if(!on) _dw3Need(); return on || !!W.mr;
}
function _dwWkCam(S){
  const W = S.walk, T = THREE, e = W.z + DW_WK.eye, c = Math.cos(W.p); S.cam.position.set(W.x, W.y, e); S.cam.near = 0.06; S.cam.far = Math.max(200, S.size * 30); S.cam.updateProjectionMatrix(); S.cam.lookAt(new T.Vector3(W.x + Math.cos(W.a) * c, W.y + Math.sin(W.a) * c, e + Math.sin(W.p)));
  let nm = ""; const d = _dwWkFloor(S), X = _dwWkXf(S, d), px = S.bl ? dwBldXf(d).IX(W.x + S.cx) : W.x * X.u + S.cx, py = S.bl ? dwBldXf(d).IY(W.y + S.cy) : W.y * X.u + S.cy, r = W.R.find(q => _dwkIn(px, py, q.poly)); nm = r ? r.name : ""; if(nm !== W.nm){ W.nm = nm; const el = document.getElementById("wkNm"); if(el) el.textContent = nm; }
}
// ── The video of the tour ───────────────────────────────────────────────────
function _dwWkFrame(S){
  const W = S.walk, V = W && W.rec; if(!V) return; const g = V.g, w = V.cv.width, h = V.cv.height, a = S.cv, k = Math.max(w / a.width, h / a.height), sw = w / k, sh = h / k; g.drawImage(a, (a.width - sw) / 2, (a.height - sh) / 2, sw, sh, 0, 0, w, h);
  const z = Math.round(Math.min(w, h) / 24), T = [W.nm, S.bl ? dwBldLb(_dwWkFloor(S)) : ""].filter(Boolean).join(" \u00B7 "); g.textBaseline = "middle"; g.font = `700 ${z}px "IBM Plex Sans Arabic", Inter, Arial, sans-serif`; if(T){ const tw = g.measureText(T).width; g.fillStyle = "rgba(27,58,107,.82)"; g.fillRect(z, h - z * 3, tw + z * 1.4, z * 1.9); g.fillStyle = "#fff"; g.textAlign = "left"; g.fillText(T, z * 1.7, h - z * 2.02); }
  g.font = `600 ${Math.round(z * 0.62)}px Inter, Arial, sans-serif`; g.textAlign = "right"; g.fillStyle = "rgba(20,30,50,.75)"; g.fillText(V.nm, w - z, h - z * 1.3); g.textAlign = "left";
}
window.dwWalkVideo = function(){
  const S = _dw3, W = S && S.walk; if(!W) return; if(W.mr){ W.drop = true; W.why = "Recording stopped"; try{ W.mr.stop(); }catch(e){} return; }
  if(!(S.E.canEdit || (typeof hasCap === "function" && hasCap("canExport")))) return toast("Exporting needs the Export or Edit drawings permission");
  const mime = dwFilmCan(); if(!mime) return toast("This browser cannot record a video. Chrome on a phone or a computer can"); if(W.tour) _dwWkStop(S); W.F = null;
  const cv = document.createElement("canvas"), as = S.cv.width / Math.max(1, S.cv.height), wide = as >= 1; cv.width = wide ? 1280 : Math.max(480, Math.round(1280 * as / 2) * 2); cv.height = wide ? Math.max(480, Math.round(1280 / as / 2) * 2) : 1280; let nm = dwTitleOf(S.d); try{ nm = `${reportBrandName()} \u00B7 ${nm}`; }catch(e){}
  W.rec = {cv, g:cv.getContext("2d"), nm}; _dwWkCam(S); S.R.render(S.scene, S.cam); _dwWkFrame(S); let mr; try{ mr = new MediaRecorder(cv.captureStream(30), {mimeType:mime, videoBitsPerSecond:6e6}); }catch(e){ W.rec = null; return toast("The video could not be started: " + ((e && e.message) || e)); }
  if(dwWalkTour() !== true){ W.rec = null; return; } const parts = [], out = () => document.getElementById("wkOut"); W.mr = mr; W.drop = false; W.why = ""; W.end = 0; if(out()) out().innerHTML = `<div class="film-rec"><span class="film-dot"></span>Recording the tour, about ${Math.round(W.F.secs)} seconds. Keep this screen open.</div>`;
  let wake = null; try{ navigator.wakeLock && navigator.wakeLock.request("screen").then(w => { wake = w; if(!W.mr) w.release(); }).catch(() => {}); }catch(e){}
  const hid = () => { if(document.hidden && W.mr){ W.drop = true; W.why = "The recording stopped because the screen was left. Record it again and keep it open"; try{ W.mr.stop(); }catch(e){} } }; document.addEventListener("visibilitychange", hid);
  mr.ondataavailable = e => { if(e.data && e.data.size) parts.push(e.data); }; mr.onerror = () => { W.drop = true; W.why = "The video could not be recorded on this device"; try{ mr.stop(); }catch(e){} };
  mr.onstop = () => {
    document.removeEventListener("visibilitychange", hid); try{ if(wake) wake.release(); }catch(e){} clearTimeout(W.end); W.mr = null; W.rec = null; W.tour = false; try{ mr.stream.getTracks().forEach(t => t.stop()); }catch(e){} if(W.dead || _dw3 !== S) return; _dw3Bar(); const o = out(); if(!o) return;
    if(W.drop || !parts.length){ o.innerHTML = ""; toast(W.why || "Recording stopped"); return; }
    const type = mime.split(";")[0], blob = new Blob(parts, {type}), name = `${dwFileBase(S.d)} walk.${/mp4/.test(type) ? "mp4" : "webm"}`; W.file = {blob, name, type}; let sh = false; try{ sh = !!(navigator.canShare && navigator.canShare({files:[new File([blob], name, {type})]})); }catch(e){}
    o.innerHTML = `<div class="film-ok"><b>The video is ready</b><span>${(blob.size / 1048576).toFixed(1)} MB \u00B7 ${/mp4/.test(type) ? "MP4" : "WebM, which WhatsApp may not play inside the chat"}</span><div class="dwx-btns"><button type="button" class="btn btn-sm btn-primary" onclick="dwWalkSave()">\u2B07 Save</button>${sh ? `<button type="button" class="btn btn-sm btn-secondary" onclick="dwWalkShare()">Share\u2026</button>` : ""}<button type="button" class="btn btn-sm btn-secondary" onclick="document.getElementById('wkOut').innerHTML=''">Close</button></div></div>`;
  };
  mr.start(1000); _dw3Bar();
};
window.dwWalkSave = function(){ const W = _dw3 && _dw3.walk; if(!W || !W.file) return; dwDownload(W.file.blob, W.file.name, W.file.type); saveToast("Video saved \u2713"); };
window.dwWalkShare = async function(){ const W = _dw3 && _dw3.walk, f = W && W.file; if(!f) return; try{ await navigator.share({files:[new File([f.blob], f.name, {type:f.type})], title:f.name}); }catch(e){ if(e && e.name !== "AbortError") toast("Sharing did not work here. Save the video, then send it from the gallery"); } };

// ── The 3D view knows about the walker ──────────────────────────────────────
const _dwWkApply0 = _dw3Apply; _dw3Apply = function(){ const S = _dw3; if(S && S.walk && S.cam){ _dwWkCam(S); _dw3Need(); return; } _dwWkApply0(); };
const _dwWkMove0 = _dw3Move;
_dw3Move = function(ev){
  const S = _dw3, W = S && S.walk; if(!W) return _dwWkMove0(ev); if(!S.ptr.has(ev.pointerId)) return; const p = S.ptr.get(ev.pointerId), c = [ev.clientX, ev.clientY]; S.ptr.set(ev.pointerId, c); if(W.mr) return;
  if(W.tour) _dwWkStop(S); W.a -= (c[0] - p[0]) * 0.0055; W.p = Math.max(-1.2, Math.min(1.2, W.p - (c[1] - p[1]) * 0.0045));      // v361: the view goes where the thumb goes, as with the round stick
  W.F = null; _dw3Apply();
};
const _dwWkWheel0 = _dw3Wheel;
_dw3Wheel = function(ev){ const S = _dw3, W = S && S.walk; if(!W) return _dwWkWheel0(ev); ev.preventDefault(); if(W.mr) return; if(W.tour) _dwWkStop(S); const s = -Math.max(-1, Math.min(1, ev.deltaY / 100)) * 0.5, q = dwWkMove(W.B, W.x, W.y, Math.cos(W.a) * s, Math.sin(W.a) * s, DW_WK.r); W.x = q[0]; W.y = q[1]; W.F = null; _dw3Apply(); };
const _dwWkBar0 = _dw3Bar;
_dw3Bar = function(){
  const S = _dw3, b = document.getElementById("dw3bar"), W = S && S.walk; if(!S || !b) return;
  if(!W){ _dwWkBar0(); if(S.R && _dwWkCan(S)) b.insertAdjacentHTML("afterbegin", `<button type="button" class="wk-b" onclick="dwWalkOn()">\u{1F6B6} Walk inside</button><span class="dw3-sep"></span>`); return; }
  const rec = !!W.mr; b.innerHTML = `<button type="button" onclick="dwWalkOff()">\u2190 Leave the walk</button>${S.bl ? `<select aria-label="Floor" onchange="dwWalkFloor(this.value)" ${rec ? "disabled" : ""}>${S.bl.F.map((d, i) => `<option value="${i}" ${i === W.k ? "selected" : ""}>${_dwEsc(dwBldLb(d))}</option>`).join("")}</select>` : ""}
    ${W.R.length ? `<select aria-label="Go to a room" onchange="dwWalkTo(this.value);this.value=''" ${rec ? "disabled" : ""}><option value="">Go to a room\u2026</option>${W.R.map((r, i) => `<option value="${i}">${_dwEsc(r.name)}</option>`).join("")}</select>` : ""}
    <button type="button" class="${W.tour && !rec ? "on" : ""}" onclick="dwWalkTour()" ${rec ? "disabled" : ""}>${W.tour && !rec ? "\u25A0 Stop" : "\u25B6 Tour"}</button>${dwFilmCan() ? `<button type="button" class="${rec ? "on" : ""}" onclick="dwWalkVideo()">${rec ? "\u25A0 Stop" : "\u23FA Video of the tour"}</button>` : ""}`;
};
// v357: the ceilings and their lamps are in 93-dwg-view3.js
const _dwWkClose0 = window.dw3dClose; window.dw3dClose = function(fromBack){ const S = _dw3; if(S && S.walk) _dwWkFree(S); return _dwWkClose0(fromBack); };

Object.assign(window, {dsW, dsEar, dyEar, dwWkSolid, dwWkFree, dwWkMove, dwWkGrid, dwWkTour, dwWkFilm, dwWkAt, dwWalkOn});
