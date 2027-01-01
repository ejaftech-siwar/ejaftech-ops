// Girêk — ELV Drawings (v382) · a 3D view that does not shake
// ═══════════════════════════════════════════════════════════════════════════
//  What shook the picture, and what was done about it:
//   · A finger sends its places when it likes, not when the screen draws: the view was moved at
//     every one of them, once, three times or not at all between two pictures, and the figure with
//     it. Now a finger only says where the look goes; the picture goes there by itself, a part of
//     the way with every frame, in less than a tenth of a second.
//   · The time from frame to frame is never quite even on a phone, and every step was as long as
//     its own frame. Now it is as long as the last few were on the average.
//   · The camera behind the figure jumped along walls in steps of 6 cm (116).
//   · Surfaces in the same place flickered through each other, and fine patterns crawled far away
//     (below, and 71).
//  The general view turns and comes nearer in the same calm way.
// ═══════════════════════════════════════════════════════════════════════════
const CM_T = {look:0.05, pos:0.045, orb:0.055};      // seconds in which two thirds of the way are done
const _cmOn = S => !!(S && S.R && S.cam && !S.headless && !_dvCalm());
const _cmE = (dt, t) => 1 - Math.exp(-dt / t);

// ── Walking: one place where the picture moves, the loop of the walk ────────
const _cmGo0 = _dwWkGo;
_dwWkGo = function(S){
  const W = S.walk; if(!W || W.raf) return; if(!_cmOn(S)) return _cmGo0(S); W.t = 0; W.dtl = [];
  const f = now => { W.raf = 0; if(_dw3 !== S || S.walk !== W) return; if(W.t && now - W.t < 10){ W.raf = requestAnimationFrame(f); return; }      // v361: on a 120 Hz screen every second picture
    const raw = W.t ? Math.min(0.1, (now - W.t) / 1000) : 0.016, L = W.dtl; L.push(raw); if(L.length > 6) L.shift(); const m = L.reduce((a, v) => a + v, 0) / L.length, dt = raw > m * 2.2 ? raw : m; W.t = now; W.lp = true; let on = false; try{ on = _dwWkStep(S, dt); } finally { W.lp = false; } if(on && _dw3 === S && S.walk === W) W.raf = requestAnimationFrame(f); }; W.raf = requestAnimationFrame(f);
};
// Where the picture looks from and to: C follows what W says
function _cmFollow(S, W){
  const Q = S.mw, ob = Q ? Q.ob : 0, now = performance.now(), C = W.cm || (W.cm = {a:W.a, p:W.p, x:W.x, y:W.y, o:ob, t:now}), dt = Math.max(0, Math.min(0.05, (now - C.t) / 1000)), k = _cmE(dt, CM_T.look), q = _cmE(dt, CM_T.pos); C.t = now;
  if(!W.lp || W.mr || Math.hypot(W.x - C.x, W.y - C.y) > 0.6 || Math.abs(_dvTurn(C.a, W.a)) > 2.2){ C.a = W.a; C.p = W.p; C.x = W.x; C.y = W.y; C.o = ob; return C; }
  C.a += _dvTurn(C.a, W.a) * k; C.p += (W.p - C.p) * k; C.o += _dvTurn(C.o, ob) * k; C.x += (W.x - C.x) * q; C.y += (W.y - C.y) * q; return C;
}
const _cmFar = (S, W) => { const C = W.cm, Q = S.mw; return !!C && (Math.abs(_dvTurn(C.a, W.a)) > 0.0007 || Math.abs(W.p - C.p) > 0.0007 || Math.hypot(W.x - C.x, W.y - C.y) > 0.0015 || !!Q && Math.abs(_dvTurn(C.o, Q.ob)) > 0.0007); };
const _cmCam0 = _dwWkCam; _dwWkCam = function(S){
  const W = S.walk; if(!W || !_cmOn(S) || typeof drOf === "function" && drOf(S)) { if(W) W.cm = null; return _cmCam0(S); } const Q = S.mw, K = [W.a, W.p, W.x, W.y, Q && Q.ob], C = _cmFollow(S, W); W.a = C.a; W.p = C.p; W.x = C.x; W.y = C.y; if(Q) Q.ob = C.o;
  try{ _cmCam0(S); } finally { if(S.walk === W){ W.a = K[0]; W.p = K[1]; W.x = K[2]; W.y = K[3]; if(Q && S.mw === Q) Q.ob = K[4]; } }
};
const _cmStep0 = _dwWkStep; _dwWkStep = function(S, dt){ const W = S.walk; if(!W || !W.lp) return _cmStep0(S, dt); W.soft = _cmFar(S, W); const on = _cmStep0(S, dt); if(_dw3 !== S || S.walk !== W) return on; W.soft = _cmFar(S, W); return on || W.soft; };
const _cmMoving0 = dvMoving; dvMoving = window.dvMoving = S => _cmMoving0(S) || !!(S.walk && S.walk.soft);
// A finger or the wheel has moved the look: the loop takes it up with its next frame
const _cmApply0 = _dw3Apply; _dw3Apply = function(){ const S = _dw3, W = S && S.walk; if(W && _cmOn(S) && !W.mr && !(typeof drOf === "function" && drOf(S))){ if(W.raf) return; if(W.cm && (S.ptr && S.ptr.size || W.zq)){ _dwWkGo(S); return; } W.cm = null; } _cmApply0(); };

// ── The general view: turned, moved and brought nearer by fingers ───────────
function _cmView(S){
  const V = dvS(S), mx = V.ortho ? 1.5707 : 1.5; S.ph = Math.max(0.012, Math.min(mx, S.ph)); S.rad = Math.max(0.3, Math.min(S.size * 12 + 20, S.rad)); const C = S.cmv; if(!C || C.raf) return; C.t = 0;
  const f = now => { C.raf = 0; if(_dw3 !== S || S.cmv !== C || S.walk || V.an || V.spin) { S.cmv = null; return; } const dt = C.t ? Math.min(0.05, (now - C.t) / 1000) : 0.016, k = _cmE(dt, CM_T.orb), g = S.tgt; C.t = now; C.th += (S.th - C.th) * k; C.ph += (S.ph - C.ph) * k; C.rad *= Math.pow(S.rad / C.rad, k); C.x += (g.x - C.x) * k; C.y += (g.y - C.y) * k; C.z += (g.z - C.z) * k;
    const far = Math.abs(S.th - C.th) > 0.0006 || Math.abs(S.ph - C.ph) > 0.0006 || Math.abs(Math.log(S.rad / C.rad)) > 0.0008 || Math.hypot(g.x - C.x, g.y - C.y, g.z - C.z) > S.rad * 0.0006, K = [S.th, S.ph, S.rad, g.x, g.y, g.z]; if(far){ S.th = C.th; S.ph = C.ph; S.rad = C.rad; g.set(C.x, C.y, C.z); } S.cmi = true; try{ _dw3Apply(); } finally { S.cmi = false; if(far){ S.th = K[0]; S.ph = K[1]; S.rad = K[2]; g.set(K[3], K[4], K[5]); } } if(far || S.ptr && S.ptr.size) C.raf = requestAnimationFrame(f); else S.cmv = null; }; C.raf = requestAnimationFrame(f);
}
const _cmApply1 = _dw3Apply; _dw3Apply = function(){
  const S = _dw3; if(!S || S.walk || S.cmi || !_cmOn(S)) return _cmApply1(); const V = dvS(S), g = S.tgt; if(!(S.ptr && S.ptr.size) && !(S.cmv && S.cmv.raf) || V.an || V.spin || S.mv || !g){ S.cmv = null; return _cmApply1(); }
  if(!S.cmv) S.cmv = S.cm1 && S.cm1.S === S ? {th:S.cm1.th, ph:S.cm1.ph, rad:S.cm1.rad, x:S.cm1.x, y:S.cm1.y, z:S.cm1.z} : {th:S.th, ph:S.ph, rad:S.rad, x:g.x, y:g.y, z:g.z}; _cmView(S);
};
// Where the picture stood when the finger came down: from there it goes
const _cmDown0 = _dw3Down; _dw3Down = function(ev){ const S = _dw3; _cmDown0(ev); if(S && !S.walk && S.tgt && !S.cmv) S.cm1 = {S, th:S.th, ph:S.ph, rad:S.rad, x:S.tgt.x, y:S.tgt.y, z:S.tgt.z}; };
