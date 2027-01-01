// Girêk — ELV Drawings (v368) · one sees oneself in the walk
// ═══════════════════════════════════════════════════════════════════════════
//  The walk inside 3D (92, 93) has a camera at the eyes. Here it may also stand
//  behind the walker (whole body, or from the waist up) or in front of them.
//  The figure of 115 walks as far as the walker does, reaches for what is
//  touched, and is what the cameras of the drawing see. How it looks is chosen
//  in a window of its own and kept on this phone only: nothing of it is written
//  in the drawing or sent anywhere.
//  S.mw: the figure in the walk. ob: how far round the camera has gone from
//  behind, td: how far away, d: the way that walls leave free behind.
// ═══════════════════════════════════════════════════════════════════════════
const MW_VW = {eyes:["My eyes", 0, 0, 0], full:["Whole body", 2.85, 1.3, 0.14], waist:["Waist up", 1.12, 1.74, 0.24], front:["From the front", 1.9, 1.4, 0]};      // name, metres away, height of what it turns round, to the side
const MW_KEY = "girek-walker", MW_L = 3;      // the figure is on this layer, so that the walker's own eyes do not see it
function mwLoad(){
  let q = null; try{ q = JSON.parse(localStorage.getItem(MW_KEY) || "null"); }catch(e){} if(!q || typeof q !== "object") q = {}; const P = (typeof state !== "undefined" && state.profile) || {}, c = meCfg(q.c); if(!c.nm && !(q.c && q.c.nm === "")) c.nm = String(P.name || P.employeeName || "").trim().slice(0, 40); return {c, vw:MW_VW[q.vw] ? q.vw : "eyes", tag:q.tag !== false, had:!!q.c};
}
function mwSave(Q){ try{ localStorage.setItem(MW_KEY, JSON.stringify({c:Q.c, vw:Q.vw, tag:Q.tag})); }catch(e){} }
const mwOut = S => !!(S && S.walk && S.mw && S.mw.me && S.mw.vw !== "eyes" && !(dvS(S).show) && !S.mw.off);      // the camera is out of the head
const _mwCl = (v, a, b) => Math.max(a, Math.min(b, v));

// ── The figure comes and goes ───────────────────────────────────────────────
function _mwShade(){ const c = document.createElement("canvas"); c.width = c.height = 64; const g = c.getContext("2d"), q = g.createRadialGradient(32, 32, 2, 32, 32, 32); q.addColorStop(0, "rgba(0,0,0,.62)"); q.addColorStop(0.45, "rgba(0,0,0,.3)"); q.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = q; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); }
function _mwTag(nm){
  const T = THREE, c = document.createElement("canvas"), g = c.getContext("2d"), f = `700 44px "IBM Plex Sans Arabic", Inter, Arial, sans-serif`; g.font = f; const w = Math.min(620, Math.ceil(g.measureText(nm).width)) + 56; c.width = w; c.height = 76; g.font = f; g.fillStyle = "rgba(20,34,60,.78)"; g.beginPath(); if(g.roundRect) g.roundRect(0, 0, w, 76, 38); else g.rect(0, 0, w, 76); g.fill(); g.fillStyle = "#fff"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(nm, w / 2, 40, w - 44);
  const s = new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(c), transparent:true, depthWrite:false, toneMapped:false})); s.scale.set(0.105 * w / 76, 0.105, 1); return s;
}
function mwMake(S){      // builds the figure anew, as Q.c says
  const Q = S.mw, T = THREE, old = Q.me, lite = !!S.lite, lin = h => { const c = new T.Color(h); if(!lite) c.convertSRGBToLinear(); return [c.r, c.g, c.b]; }; let me; try{ me = meBuild(Q.c, lin, {max:S.R.capabilities.getMaxAnisotropy(), lite}); }catch(e){ console.warn("walker", e); Q.vw = "eyes"; return null; }
  me.lite = lite; if(old){ me.ph = old.ph; me.w = old.w; me.run = old.run; meFree(old); if(old.tag){ S.scene.remove(old.tag); old.tag.material.map.dispose(); old.tag.material.dispose(); } }
  if(!Q.sh && me.bars && !lite){ Q.sh = frFloor(); Q.sh.userData.fr = 1; S.scene.add(Q.sh); } else if(!Q.sh){ Q.sh = new T.Mesh(new T.PlaneGeometry(0.9, 0.8), new T.MeshBasicMaterial({map:_mwShade(), transparent:true, depthWrite:false, toneMapped:false, opacity:0.62})); Q.sh.renderOrder = 1; S.scene.add(Q.sh); } if(Q.tag && Q.c.nm){ me.tag = _mwTag(Q.c.nm); S.scene.add(me.tag); }
  me.g.traverse(o => { o.layers.set(MW_L); if(o.isMesh) o.receiveShadow = true; }); [Q.sh, me.tag].forEach(o => o && o.layers.set(MW_L)); Q.me = me; S.scene.add(me.g); mwLight(S); return me;
}
function mwLight(S){ const Q = S && S.mw, me = Q && Q.me; if(!me) return; const K = DV_TIME[dvS(S).tm] || DV_TIME.noon; Object.values(me.M).forEach(m => { if(!me.lite) dvLampMat(m); m.envMapIntensity = K.env * 0.8; }); }
const _mwLt0 = dvLight; dvLight = window.dvLight = function(S){ _mwLt0(S); mwLight(S); };
function mwOff(S){ const Q = S && S.mw; if(!Q) return; const me = Q.me; if(me){ if(me.tag){ S.scene.remove(me.tag); me.tag.material.map.dispose(); me.tag.material.dispose(); } meFree(me); } if(Q.sh){ S.scene.remove(Q.sh); Q.sh.geometry.dispose(); if(Q.sh.material.map) Q.sh.material.map.dispose(); Q.sh.material.dispose(); } if(Q.pf){ Q.pf.geometry.dispose(); Q.pf.material.dispose(); } if(S.cam) S.cam.layers.disable(MW_L); S.mw = null; }
const _mwOn0 = window.dwWalkOn; dwWalkOn = window.dwWalkOn = function(){
  _mwOn0(); const S = _dw3; if(!S || !S.walk || !S.R || S.headless || S.mw) return; const q = mwLoad(); S.mw = {c:q.c, vw:q.vw, tag:q.tag, ob:q.vw === "front" ? Math.PI : 0, td:1, d:0, so:0, v:0, yw:0, still:performance.now(), t:0, x:null, y:0, wa:0, me:null}; if(q.had || q.vw !== "eyes"){ mwMake(S); _dwWkGo(S); } _dw3Bar();
};
const _mwFree0 = _dwWkFree; _dwWkFree = function(S){ mwOff(S); _mwFree0(S); };

// ── Moving ──────────────────────────────────────────────────────────────────
function mwMove(S){
  const W = dsW(S), Q = S.mw, me = Q.me, now = performance.now(), dt = Q.t ? Math.min(0.1, (now - Q.t) / 1000) : 0; Q.t = now; const x0 = Q.x == null ? W.x : Q.x, y0 = Q.x == null ? W.y : Q.y, dx = W.x - x0, dy = W.y - y0, l = Math.hypot(dx, dy), jump = Q.x == null || l > 1.5, da = jump ? 0 : _dvTurn(Q.wa, W.a), e = k => 1 - Math.exp(-dt * k); Q.x = W.x; Q.y = W.y; Q.wa = W.a;
  if(jump){ Q.v = 0; me.w = 0; Q.yw = 0; } else if(dt > 0) Q.v += (l / dt - Q.v) * e(11); let yw = 0, sg = 1; const A = Q.act; if(l > 2e-4 && !jump){ const r = _dvTurn(W.a, Math.atan2(dy, dx)); if(Math.abs(r) > 2){ sg = -1; yw = _mwCl(_dvTurn(Math.PI, r), -0.9, 0.9); } else yw = _mwCl(r, -0.95, 0.95); Q.still = now; } if(A){ yw = _mwCl(_dvTurn(W.a, Math.atan2(A.y - W.y, A.x - W.x)), -1.3, 1.3); Q.still = now; } Q.yw += (yw - Q.yw) * e(8);
  const tn = dt > 0 ? Math.abs(da) / dt : 0; if(tn > 0.02) Q.still = now; if(!jump) me.ph += sg * l / ((0.7 + 0.53 * Math.min(3.2, Q.v)) * me.k) + (l < 2e-4 ? Math.abs(da) * 0.17 : 0); me.ph -= Math.floor(me.ph); me.w += (Math.max(Math.min(1, Q.v / 0.75), l < 2e-4 && tn > 0.35 ? 0.34 : 0) - me.w) * e(9); if(me.w < 0.004) me.w = 0; me.run += (_meS(1.85, 2.7, Q.v) - me.run) * e(6); me.t += dt;
  const br = 1, st = Q.sit ? Q.sit.po ? Q.sit.po(Q.sit.st || 0, me.t, S) : _meSit(Q.sit.st || 0) : _meStand(me.t, br); let P = me.w > 0 && !Q.sit ? _meMix(st, _meGait(me.ph, me.run), me.w) : st;
  if(A){ A.t += dt; const k = _meS(0, 0.3, A.t) * (1 - _meS(0.75, 1.15, A.t)); if(k > 0) P = _meMix(P, _mePress(P, A.z / me.k), k); if(A.t > 1.15) Q.act = null; }
  // the head: where one looks, and to whoever looks at one from the front
  const cam = _dvTurn(Q.yw, Q.ob + Math.PI), face = mwOut(S) && Math.abs(cam) < 1.45 && !Q.sit, hy = face ? cam * 0.62 : _mwCl((W.va || 0) * 0.22, -0.5, 0.5) - Q.yw * 0.4, hp = face ? _mwCl(W.p * 0.55 + 0.02, -0.35, 0.3) : _mwCl(-W.p * 0.55, -0.45, 0.5); Q.hy = (Q.hy || 0) + (hy - (Q.hy || 0)) * e(6); Q.hp = (Q.hp || 0) + (hp - (Q.hp || 0)) * e(6); P.head[2] += Q.hy * 0.62; P.neck[2] += Q.hy * 0.38; P.head[1] += Q.hp * 0.6; P.neck[1] += Q.hp * 0.4; if(!Q.sit) P.chest[2] -= Q.yw * 0.35;
  mePose(me, P, !!Q.sit); const bl = me.t % 3.7, sh = Math.max(bl < 0.16 ? Math.sin(bl / 0.16 * Math.PI) : 0, bl > 2.1 && bl < 2.24 && me.t % 11 > 7 ? Math.sin((bl - 2.1) / 0.14 * Math.PI) : 0); me.H.lids.forEach(o => { o.rotation.y = sh * 0.74; }); me.H.eyes.forEach(o => { o.rotation.z = (o.userData.z0 == null ? (o.userData.z0 = o.rotation.z) : o.userData.z0) + (face ? cam * 0.2 : 0); });
  if(Q.sit && Q.sit.at) Q.sit.at(me); else { me.g.position.set(W.x, W.y, W.z); me.g.rotation.set(0, 0, W.a + Q.yw); } Q.sh.visible = !Q.sit; if(Q.sh.userData.fr){ frFloorAt(Q.sh, S, W.x, W.y, W.z + 0.014); Q.sh.onBeforeRender = me.bars || (() => {}); } else { Q.sh.position.set(W.x, W.y, W.z + 0.014); Q.sh.rotation.z = W.a + Q.yw; } if(me.tag){ me.tag.visible = !Q.sit && Q.vw !== "waist"; me.tag.position.set(W.x, W.y, W.z + 1.99 * me.k + (Q.c.hat === "none" ? 0 : 0.05)); }
}
// Where the camera stands: behind along its own line of sight, as far as walls and the ceiling leave room
// v382: the free length behind the figure was looked for in steps of 6 cm and the picture jumped by them along every wall. It is now
// found to the millimetre, felt a little to both sides too, so that the camera comes nearer before a wall is there and not at once when it is
const _mwFree = (ok, x, y, dx, dy, want, st) => { let a = 0, s = Math.min(st, want); for(; s < want + st; s += st){ const q = Math.min(s, want); if(!ok(x + dx * q, y + dy * q)){ let b = q; for(let i = 0; i < 6; i++){ const m = (a + b) / 2; if(ok(x + dx * m, y + dy * m)) a = m; else b = m; } return a; } a = q; if(q >= want) break; } return a; };
function mwCam(S){
  const W = S.walk, Q = S.mw, k = Q.me.k, V = MW_VW[Q.vw], fr = Q.vw === "front", hd = W.a + Q.ob, p = _mwCl(W.p + (fr || Q.vw === "waist" ? 0 : -0.09), -1.15, 0.5), c = Math.cos(p), D = [Math.cos(hd) * c, Math.sin(hd) * c, Math.sin(p)], top = W.room && W.room.top, now = performance.now(), snap = !Q.ct || now - Q.ct > 400, dt = Q.ct ? Math.min(0.1, (now - Q.ct) / 1000) : 1, e = t => snap ? 1 : 1 - Math.exp(-dt / t); Q.ct = now;
  const ok = (x, y) => dwWkFree(W.B, x, y, 0.13), sx = Math.sin(hd), sy = -Math.cos(hd), so = V[3] > 0.02 ? _mwFree(ok, W.x, W.y, sx, sy, V[3], 0.06) : V[3]; if(Q.so == null || snap) Q.so = so; else Q.so += (so - Q.so) * e(so < Q.so ? 0.07 : 0.3); if(Q.so > so) Q.so = Math.max(so, Q.so - dt * 2.5); const px = W.x + sx * Q.so, py = W.y + sy * Q.so, want = V[1] * k * Q.td;
  const a = _mwFree(ok, px, py, -D[0], -D[1], want, 0.08); let to = a; if(!snap) for(const w of [-0.24, -0.11, 0.11, 0.24]){ const h = hd + w, l = _mwFree(ok, px, py, -Math.cos(h) * c, -Math.sin(h) * c, want, 0.16) + Math.abs(w) * 2.4; if(l < to) to = l; }
  if(Q.d == null || snap) Q.d = a; else Q.d = Math.min(a, Q.d + (to - Q.d) * e(to < Q.d ? 0.09 : 0.28)); Q.in = Q.d < (Q.in ? 0.62 : 0.46);
  // where there is no room behind the figure one looks out of its eyes: the camera goes there and back, it does not jump
  Q.bl = Q.bl == null || snap ? (Q.in ? 0 : 1) : Q.in ? Math.max(0, Q.bl - dt * 5) : Math.min(1, Q.bl + dt * 4); if(Q.bl <= 0){ S.cam.layers.disable(MW_L); return false; } const E = Q.bl < 1 ? [S.cam.position.clone(), S.cam.quaternion.clone()] : null;
  const lim = top ? W.z + top - 0.16 : W.z + 6; Q.lm = Q.lm == null || snap || Math.abs(lim - Q.lm) > 9 ? lim : Q.lm + (lim - Q.lm) * e(0.12); let z = W.z + V[2] * k - D[2] * Q.d; z = Math.max(W.z + 0.14, Math.min(Q.lm, z)); S.cam.position.set(px - D[0] * Q.d, py - D[1] * Q.d, z); S.cam.lookAt(new THREE.Vector3(px + D[0], py + D[1], z + D[2] * (1 + Q.d))); if(E){ const b = Q.bl * Q.bl * (3 - 2 * Q.bl), p1 = S.cam.position.clone(), q1 = S.cam.quaternion.clone(); S.cam.position.copy(E[0]).lerp(p1, b); S.cam.quaternion.copy(E[1]).slerp(q1, b); S.cam.updateMatrixWorld(); if(b < 0.8){ S.cam.layers.disable(MW_L); return true; } } S.cam.layers.enable(MW_L); return true;
}
const _mwCam0 = _dwWkCam; _dwWkCam = function(S){
  _mwCam0(S); const Q = S.mw; if(!Q || !Q.me || Q.hold){ if(S.cam && !Q) S.cam.layers.disable(MW_L); return; } if(Q.me.lite !== !!S.lite) mwMake(S); if(!Q.me) return; mwMove(S); if(!mwOut(S)){ S.cam.layers.disable(MW_L); return; } if(mwCam(S)) dvMark(S);
};
const _mwBusy = S => { const Q = S.mw; return mwOut(S) && (!!Q.act || Q.goal != null || S.mw.me.w > 0 || (!_dvCalm() && performance.now() - Q.still < 6500)); };      // some breaths after the last step, then the picture rests
const _mwStep0 = _dwWkStep; _dwWkStep = function(S, dt){
  const W = S.walk, Q = S.mw; if(!mwOut(S)) return _mwStep0(S, dt); const hand = !!(W.key.size || W.jx || W.jy), fr = Q.vw === "front", to = fr ? Math.PI : 0;
  if(hand && !fr && !Q.sit){ const d = _dvTurn(0, Q.ob) * Math.min(1, dt * 7); W.a += d; Q.ob = _dvTurn(0, Q.ob) - d; Q.goal = null; } else if(hand || W.tour || W.go) Q.goal = to;      // the figure turns to where the camera looks; on a way by itself the camera goes back to its place
  if(Q.goal != null){ const d = _dvTurn(Q.ob, Q.goal); Q.ob += d * Math.min(1, dt * 4.5); if(Math.abs(d) < 0.01){ Q.ob = Q.goal; Q.goal = null; } }
  const j = W.jx; if(fr && !Q.sit) W.jx = -j; let on = false; try{ on = _mwStep0(S, dt); } finally { if(S.walk === W) W.jx = j; } return on || (_dw3 === S && S.walk === W && _mwBusy(S));
};
// A finger turns the camera round the figure while it stands
const _mwDrag0 = _dw3Move; _dw3Move = function(ev){
  const S = _dw3, W = S && S.walk, Q = S && S.mw; if(!mwOut(S) || W.mr || !S.ptr.has(ev.pointerId)) return _mwDrag0(ev); const a = W.a; Q.hold = true; try{ _mwDrag0(ev); } finally { Q.hold = false; } if(_dw3 !== S || S.walk !== W) return; const d = _dvTurn(a, W.a);
  if(d && (Q.sit || !(W.key.size || W.jx || W.jy))){ W.a = a; Q.ob = _dvTurn(0, Q.ob + d); Q.goal = null; } Q.still = performance.now(); _dw3Apply(); _dwWkGo(S);
};
// Two fingers or the wheel: nearer and further, then the lens
function _mwFar(S, k){ const Q = S.mw, W = S.walk; if((k < 1 && Q.td > 0.62) || (k > 1 && (W.zm || 1) <= 1.001)){ Q.td = _mwCl(Q.td * k, 0.6, 2.4); Q.still = performance.now(); return true; } return false; }
const _mwZoom0 = dvZoomIn; dvZoomIn = window.dvZoomIn = function(S, z, x, y){ if(mwOut(S) && !S.walk.mr && x != null){ const k = (S.walk.zm || 1) / Math.max(0.01, z); if(_mwFar(S, k)) return; } return _mwZoom0(S, z, x, y); };
const _mwBtn0 = window.dw3dZoom; window.dw3dZoom = function(k){ const S = _dw3; if(mwOut(S) && !S.walk.mr && _mwFar(S, k)){ _dw3Apply(); _dwWkGo(S); return; } return _mwBtn0(k); };

// ── Reaching for what is touched ────────────────────────────────────────────
function mwPress(S, p){ const W = S.walk, Q = S.mw; if(!mwOut(S) || Q.sit || !p || Math.hypot(p.x - W.x, p.y - W.y) > 2.6) return; Q.act = {t:0, x:p.x, y:p.y, z:_mwCl(p.z - W.z, 0.6, 2.2)}; Q.still = performance.now(); _dwWkGo(S); }
const _mwTap0 = dvTap; dvTap = window.dvTap = function(S, x, y){
  const M = S.sm, V = dvS(S), t = M && M.tap, c = V.card; if(!mwOut(S) || V.ms) return _mwTap0(S, x, y); let h = null; try{ h = dvHit(S, x, y); }catch(e){} const r = _mwTap0(S, x, y); if(h && h.p && ((M && M.tap !== t) || (V.card && V.card !== c))) mwPress(S, h.p); return r;
};

// ── What the cameras of the drawing see is this figure ──────────────────────
const _mwMan0 = _dcMan; _dcMan = function(S){ const Q = S.mw, cc = dcS(S); if(!Q || !Q.me || !cc.lens) return _mwMan0(S); cc.lens.layers.enable(MW_L); if(cc.man) cc.man.visible = false; if(!Q.sit) return Q.me.g; const no = {position:{set(){}}, rotation:{}, visible:true}; return no; };
const _mwShot0 = dcShot; dcShot = function(S, ...a){ const Q = S.mw, g = Q && Q.me && Q.me.g, tg = g && Q.me.tag; if(!g) return _mwShot0(S, ...a); const st = [g.visible, g.position.clone(), g.rotation.z, tg && tg.visible]; if(!mwOut(S) && !Q.sit && Q.me.t === 0) mwMove(S); try{ return _mwShot0(S, ...a); } finally { g.visible = st[0]; g.position.copy(st[1]); g.rotation.z = st[2]; if(tg) tg.visible = st[3]; } };

// ── The bar and the window of the character ─────────────────────────────────
window.mwView = function(k){
  const S = _dw3, W = S && S.walk; if(!W || !S.mw || !MW_VW[k] || W.mr) return; const Q = S.mw; if(k !== "eyes" && !Q.me && !mwMake(S)) return toast("The figure could not be drawn on this phone"); const was = mwOut(S); Q.vw = k; Q.td = 1; Q.goal = k === "front" ? Math.PI : 0; if(!was && k !== "eyes"){ Q.d = 0.5; Q.x = null; } Q.still = performance.now(); W.zm = 1; if(k !== "eyes" && dvS(S).eye !== "stand") dvS(S).eye = "stand"; mwSave(Q); _dw3Bar(); _dw3Apply(); _dwWkGo(S);
};
const _mwBar0 = dvBarMore; dvBarMore = window.dvBarMore = function(S, put, btn, tx){
  _mwBar0(S, put, btn, tx); if(!S.walk || !S.mw) return; const off = !!S.walk.mr, Q = S.mw; Object.keys(MW_VW).forEach(k => put("me", btn(Q.vw === k, `mwView('${k}')`, MW_VW[k][0], {off}))); put("me", btn(false, "mwPanel()", "\u{1F455} My character", {off}));
};
const _MW_ROWS = [["hair", "Hair", "hairC"], ["beard", "Beard", ""], ["gl", "Glasses", ""], ["vest", "Vest", "vestC"], ["top", "Shirt", "topC"], ["pants", "Trousers", "pantsC"], ["shoe", "Shoes", "shoeC"], ["hat", "On the head", "hatC"]], _MW_CK = {hairC:"hair", vestC:"vest", topC:"top", pantsC:"pants", shoeC:"shoe", hatC:"hat", skin:"skin"};
function _mwForm(Q){
  const c = Q.c, sw = (k, lb) => `<div class="mw-sw" role="group" aria-label="${lb}">${ME_COL[_MW_CK[k]].map(([id, h]) => `<button type="button" class="${c[k] === id ? "on" : ""}" style="background:${h}" aria-label="${lb}: ${id}" aria-pressed="${c[k] === id}" onclick="mwPut('${k}','${id}')"></button>`).join("")}</div>`, chk = (k, on, t) => `<label class="mw-ck"><input type="checkbox" ${on ? "checked" : ""} onchange="mwPut('${k}',this.checked)"><span>${t}</span></label>`;
  return _MW_ROWS.map(([k, t, ck]) => `<div class="mw-r"><b>${t}</b><div class="mw-k">${ME_KIND[k].map(([id, n]) => `<button type="button" class="${c[k] === id ? "on" : ""}" aria-pressed="${c[k] === id}" onclick="mwPut('${k}','${id}')">${n}</button>`).join("")}</div>${ck && c[k] !== "none" ? sw(ck, t + " colour") : ""}</div>`).join("") + `<div class="mw-r"><b>Skin</b>${sw("skin", "Skin")}</div><div class="mw-r"><b>Height</b><div class="mw-h"><input type="range" min="150" max="200" step="1" value="${Math.round(c.h * 100)}" aria-label="Height" oninput="this.nextElementSibling.textContent=(this.value/100).toFixed(2)+' m'" onchange="mwPut('h',this.value/100)"><span>${c.h.toFixed(2)} m</span></div></div>
    <div class="mw-r"><b>Name</b><input type="text" maxlength="40" dir="auto" value="${escapeHtml(c.nm)}" aria-label="Name" onchange="mwPut('nm',this.value)"></div><div class="mw-r">${chk("logo", c.logo, "EJAF logo on the clothes")}${chk("bdg", c.bdg, "Name on the chest")}${chk("tag", Q.tag, "Name over the head")}</div>`;
}
window.mwPanel = function(){
  const S = _dw3; if(!S || !S.walk || !S.mw || S.walk.mr) return; const Q = S.mw; if(!Q.me && !mwMake(S)) return toast("The figure could not be drawn on this phone"); Q.pa = -0.45; Q.pz = "all";
  dwSheet(`${dwSheetHead("My character", "Kept on this phone only")}<div class="mw-pv"><canvas id="mwPv" aria-label="The character. Drag to turn it"></canvas><div class="mw-pz"><button type="button" onclick="mwNear('all')">Whole</button><button type="button" onclick="mwNear('face')">Face</button><button type="button" onclick="mwNear('back')">Back</button></div></div><div class="dw-body" id="mwBd">${_mwForm(Q)}<div class="dwx-btns"><button type="button" class="btn btn-sm btn-primary" onclick="dwSheetClose();${Q.vw === "eyes" ? "mwView('full')" : ""}">Done</button><button type="button" class="btn btn-sm btn-secondary" onclick="mwPut('reset',1)">As at first</button></div></div>`);
  const cv = document.getElementById("mwPv"); let px = null; cv.addEventListener("pointerdown", e => { px = e.clientX; try{ cv.setPointerCapture(e.pointerId); }catch(x){} }); cv.addEventListener("pointermove", e => { if(px == null) return; Q.pa += (e.clientX - px) * 0.012; px = e.clientX; if(!Q.pr) Q.pr = requestAnimationFrame(() => { Q.pr = 0; mwShow(S); }); }); ["pointerup", "pointercancel"].forEach(n => cv.addEventListener(n, () => { px = null; })); mwShow(S);
};
window.mwNear = function(k){ const S = _dw3, Q = S && S.mw; if(!Q) return; Q.pa = k === "back" ? Math.PI - 0.3 : k === "face" ? -0.35 : -0.45; Q.pz = k === "face" ? "face" : "all"; mwShow(S); };
window.mwPut = function(k, v){
  const S = _dw3, Q = S && S.mw; if(!Q || !Q.me) return; const c0 = Q.c; if(k === "tag") Q.tag = !!v; else if(k === "reset"){ const n = c0.nm; Q.c = meCfg({nm:n}); Q.tag = true; } else Q.c = meCfg(Object.assign({}, c0, {[k]:v})); mwSave(Q); mwMake(S); Q.still = performance.now(); const b = document.getElementById("mwBd"); if(b && k !== "nm" && k !== "h" && k !== "tag" && k !== "logo" && k !== "bdg"){ const t = b.scrollTop, end = b.querySelector(".dwx-btns"); b.innerHTML = _mwForm(Q); b.appendChild(end); b.scrollTop = t; } mwShow(S); _dwWkGo(S);
};
// The picture in the window: drawn on the same chip, copied, and the walk drawn over it again
function mwShow(S){
  const cv = document.getElementById("mwPv"), Q = S && S.mw, me = Q && Q.me; if(!cv || !me || !S.R || _dw3 !== S || !S.walk) return; const T = THREE, R = S.R, V = dvS(S), pr = R.getPixelRatio(), w = Math.floor(Math.min(cv.clientWidth || 300, S.cv.clientWidth)), h = Math.floor(Math.min(cv.clientHeight || 260, S.cv.clientHeight)); if(w < 20 || h < 20) return;
  if(!Q.ps){ const s = Q.ps = new T.Scene(), c = x => S.lite ? new T.Color(x) : new T.Color(x).convertSRGBToLinear(); s.background = c("#D5DCE4"); const a = new T.DirectionalLight(0xFFF4E6, 1.15), b = new T.DirectionalLight(0xCFE0FF, 0.45); a.position.set(2.2, 2.4, 3.4); b.position.set(-3, -2, 2); s.add(a, b, new T.HemisphereLight(0xEAF1FA, 0x8C8378, 0.4)); const f = new T.Mesh(new T.CircleGeometry(0.62, 48), new T.MeshStandardMaterial({color:c("#B7C1CC"), roughness:0.9})); s.add(f); Q.pc = new T.PerspectiveCamera(24, 1, 0.05, 30); Q.pc.up.set(0, 0, 1); Q.pc.layers.enable(MW_L); if(me.bars && !S.lite){ Q.pf = frFloor(); s.add(Q.pf); } } Q.ps.environment = S.scene.environment; if(Q.pf){ frFloorAt(Q.pf, null, 0, 0, 0.004); Q.pf.onBeforeRender = me.bars || (() => {}); Q.pf.visible = !!me.bars; }
  const face = Q.pz === "face", k = me.k, tz = (face ? 1.645 : 0.93) * k, d = (face ? 1.05 : 4.75) * k * Math.max(1, face ? 0.6 * h / w : 0.42 * h / w), g = me.g, at = [g.position.clone(), g.rotation.z], u = _dvLm(), lk = u.dvLk.value, sh = R.shadowMap.needsUpdate, ev = Object.values(me.M).map(m => m.envMapIntensity); Q.pc.aspect = w / h; Q.pc.position.set(d, 0, tz + (face ? 0.02 : 0.25)); Q.pc.lookAt(0, 0, tz); Q.pc.updateProjectionMatrix(); Q.pc.updateMatrixWorld();
  try{ mePose(me, _meStand(me.t, 1)); me.H.lids.forEach(o => { o.rotation.y = 0; }); Q.ps.add(g); g.position.set(0, 0, 0); g.rotation.z = Q.pa; Object.values(me.M).forEach(m => { m.envMapIntensity = 0.8; }); u.dvLk.value = 0; R.shadowMap.needsUpdate = false; R.setViewport(0, 0, w, h); V.r0(Q.ps, Q.pc); cv.width = Math.floor(w * pr); cv.height = Math.floor(h * pr); cv.getContext("2d").drawImage(S.cv, 0, S.cv.height - cv.height, cv.width, cv.height, 0, 0, cv.width, cv.height); }
  finally { S.scene.add(g); g.position.copy(at[0]); g.rotation.z = at[1]; Object.values(me.M).forEach((m, i) => { m.envMapIntensity = ev[i]; }); u.dvLk.value = lk; R.shadowMap.needsUpdate = sh; R.setViewport(0, 0, S.cv.clientWidth, S.cv.clientHeight); _dwWkCam(S); R.render(S.scene, S.cam); }
}
Object.assign(window, {mwLoad, mwOut, mwMake, mwCam, mwMove, mwPress, mwShow, meCfg, meBuild, mePose});
// Answers when this file has loaded.
function _dwMeReady(){ return true; }
