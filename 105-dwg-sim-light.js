// Girêk — ELV Drawings (v365) · lamps, switches, sensors, lighting control and emergency lights at work
// ════════════════════════════════════════════════════════════════════════════
//  v365 · LIGHT (part 5 of 6, with 104, 106 and 107)
//  1. Each lamp of the drawing has its own supply, its switch and its level, and
//     gives its own light to its room. A room without fittings on the drawing has
//     the plain lamps of the walk. A room whose lamps are off gets dark, as far as
//     no daylight comes in, and the cameras in it go over to infrared.
//  2. Switches with one and two gangs, two-way, dimmer; the occupancy sensor with
//     its delay and daylight; the photocell of the lamps outside.
//  3. The lighting control panel: scenes, rooms, daylight, times of the day, the
//     failures its bus (DALI) reports; without its bus every lamp burns fully.
//  4. Emergency lights after EN 50172 and EN 62034: on their battery when the
//     supply is lost, 3 h; the function test and the 3 h test, and the light of
//     the self-test as the Fagerhult guide has it.
//  Batteries and delays run 20 times faster, the 3 h test takes 40 s.
//  Nothing is switched anywhere but in the walk.
// ════════════════════════════════════════════════════════════════════════════
const LT_FT = /^lt_(fit|pan|lin|down)$/, LT_OUT = /^lt_(flood|post|pole)$/, LT_SW = {lt_sw1:1, lt_sw2:2, lt_sw2w:1, lt_dim:1};
const LT_SC = {work:["Working hours", 100], eve:["Evening", 50], night:["Night", 15], off:["All off", 0]}, LT_BY = {morning:"work", noon:"work", sunset:"eve", night:"night"};
function _ltM(S){ const M = S.sm; return M.lt || (M.lt = {g:new Map(), l:new Map(), o:new Map(), e:new Map(), p:new Map(), ph:{mode:"auto", cov:false}, em:{sil:"", lamp:0, last:"", nx:Date.now() + 26 * 864e5}, find:null, tm:""}); }
const _ltDay = S => /morning|noon/.test(dvS(S).tm || "noon");
// The fittings of the drawing in the rooms of the walk (metres): asked for while the ceilings are made (93)
function ltOwn(S, d, X){
  const M = new Map(), L = (dsW(S).R || []).map(r => { const P = []; for(let i = 0; i < r.poly.length; i += 2) P.push(X.X(r.poly[i]), X.Y(r.poly[i + 1])); return {r, P}; }).sort((a, b) => a.r.area - b.r.area);
  (d.items || []).forEach(it => { if(!LT_FT.test(it.k)) return; const x = X.X(Number(it.x)), y = X.Y(Number(it.y)), q = L.find(q => _dwkIn(x, y, q.P)); if(q) _faGet(M, q.r, () => []).push({x, y, w:Math.max(3, dwMepLoadW(it) || 20), it}); }); return M;
}
function ltInit(S, F){
  const Z = _ltM(S), d = F.d, L = F.lt = {R:[], by:new Map(), G:new Map(), sw:new Map(), os:[], em:[], out:[], lcp:null, dk:0, root:null}, win = new Set(), X = F.X, at = (x, y) => daRoomAt(S, x, y, F), I = d.items || [];
  try{ dwArchModel(d).O.forEach(oi => { if(oi.o.k !== "win") return; const g = s => { const p = _dwaPt(oi.r, s, (oi.r.L - oi.r.R) / 2); return [X.X(p[0]), X.Y(p[1])]; }, a = g(oi.s0), b = g(oi.s1), dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], p = at(m[0] - dy / l * 0.45, m[1] + dx / l * 0.45), q = at(m[0] + dy / l * 0.45, m[1] - dx / l * 0.45); if(p === F.rm0) win.add(q); if(q === F.rm0) win.add(p); }); }catch(e){}
  F.rm.forEach(q => L.R.push({q, key:q.key, nm:q.name, r:q.r, win:win.has(q), L:[], g:[], os:[], em:[], lv:1, sig:"", ly:new Map()})); const room = it => { const q = daRoomOf(S, it, F); return L.R.find(o => o.q === q) || null; };
  const gang = (key, nm, o) => _faGet(L.G, key, () => ({key, nm, o, L:[], s:_faGet(Z.g, key, () => ({on:true, lv:100}))}));
  I.forEach(it => { const n = LT_SW[it.k]; if(!n) return; const o = room(it), q = {it, id:it.id, nm:dyNm(it), o, g:[]}; if(it.k === "lt_sw2w") q.g.push(gang("2w|" + (o ? o.key : it.id), "", o)); else for(let i = 1; i <= n; i++) q.g.push(gang(it.id + "|" + i, "", o)); L.sw.set(it.id, q); q.g.forEach((g, i) => { g.nm = g.nm ? `${g.nm} and ${q.nm}` : n > 1 ? `${q.nm} ${i ? "right" : "left"}` : q.nm; if(it.k === "lt_dim") g.dim = true; if(o && !o.g.includes(g)) o.g.push(g); }); });
  I.forEach(it => {
    const k = it.k, c = dyXY(F, it), b = {it, id:it.id, nm:dyNm(it), x:c[0], y:c[1]};
    if(LT_FT.test(k) || LT_OUT.test(k)){ const l = Object.assign(b, {o:room(it), w:Math.max(3, dwMepLoadW(it) || 20), out:LT_OUT.test(k), s:_faGet(Z.l, it.id, () => ({bad:false})), lv:-1}); L.by.set(it.id, l); if(l.out) L.out.push(l); else if(l.o) l.o.L.push(l); }
    else if(k === "lt_em" || k === "lt_exit"){ const e = Object.assign(b, {k, o:room(it), key:"I:" + it.id, s:_faGet(Z.e, it.id, () => ({chg:100, f:{}, r:{}, test:null, lit:false, last:""}))}); L.em.push(e); if(e.o) e.o.em.push(e); }
    else if(k === "lt_os"){ const o = room(it), fresh = !Z.o.has(it.id), q = Object.assign(b, {o, s:_faGet(Z.o, it.id, () => ({occ:false, at:0, dl:20, mode:"auto", day:true, f:{}}))}); q.fresh = fresh; L.os.push(q); if(o) o.os.push(q); }
    else if(k === "lt_lcp" && !L.lcp) L.lcp = Object.assign(b, {key:"I:" + it.id, s:_faGet(Z.p, it.id, () => ({sc:"", time:false, day:false, f:{}, sil:"", lamp:0}))});
  });
  // the lamps of a room go to its switches: from one end of the room to the other, unless the drawing names the switch
  L.R.forEach(o => {
    if(!o.g.length) o.g.push(Object.assign(gang("rm|" + o.key, `Light of ${o.nm}`, o), {none:true})); const P = o.q.P, b = [Infinity, -Infinity, Infinity, -Infinity]; for(let i = 0; i < P.length; i += 2){ b[0] = Math.min(b[0], P[i]); b[1] = Math.max(b[1], P[i]); b[2] = Math.min(b[2], P[i + 1]); b[3] = Math.max(b[3], P[i + 1]); } const ax = b[1] - b[0] >= b[3] - b[2], n = o.g.length; o.at = (x, y) => o.g[Math.max(0, Math.min(n - 1, Math.floor(((ax ? x - b[0] : y - b[2]) / ((ax ? b[1] - b[0] : b[3] - b[2]) || 1)) * n)))];
    const A = o.L.filter(l => !_ltNamed(L, l)).sort((p, q) => ax ? p.x - q.x : p.y - q.y); A.forEach((l, i) => { l.g = o.g[Math.floor(i * n / A.length)]; l.g.L.push(l); });
  });
  L.by.forEach(l => { const g = _ltNamed(L, l); if(g && g !== "none"){ l.g = g; g.L.push(l); } else if(g) l.g = null; else if(!l.o && !l.out) l.g = null; });
  if(F.el){ const B = F.el.bd.filter(b => !b.n._s.some(s => F.el.bd.some(q => q.key === s))).sort((a, b) => (b.B.inc || 0) - (a.B.inc || 0))[0]; L.root = B || null; }
  L.os.forEach(q => { if(q.fresh && q.o){ const W = dsW(S), in1 = at(W.x, W.y) === q.o.q; q.s.occ = in1; q.s.at = Date.now(); if(!in1) q.o.g.forEach(g => { g.s.on = false; }); } });
  ltBind(S);
}
function _ltNamed(L, l){ const v = String((l.it.p || {}).lsw || ""); if(!v) return null; if(v === "none") return "none"; const [id, n] = v.split("|"), q = L.sw.get(id); return q ? q.g[Math.min(q.g.length, Number(n) || 1) - 1] : null; }
// The plain lamps of the walk and the fittings are joined to the rooms: called when the ceilings are made and when the systems start
function ltBind(S){
  const F = S.sm && S.sm.f, L = F && F.lt, V = dvS(S); if(!L || !dsW(S) || F.k !== dsW(S).k) return; L.R.forEach(o => { o.V = (V.lamps || []).filter(l => l.r === o.r).map(l => ({v:l, l:l.it ? L.by.get(l.it.id) : null, g:l.it ? null : o.at(l.x, l.y)})); o.em.forEach(e => { if(e.k === "lt_em") o.V.push({v:{x:e.x, y:e.y, z:(dsW(S).z || 0) + (o.r.top || 3) - 1, k:0.22}, e}); }); o.sig = ""; o.ly.clear(); o.tx = null; }); if(F.R) ltPaint(S);
}

// ── Which lamp burns, and how much ──────────────────────────────────────────
function ltPow(S, it){ const F = S.sm.f, s = it ? dsSt(S, it) : ""; if(it && s && s !== "unk") return !_dsDead(s) && !(s === "batt" && /^lt_(em|exit)$/.test(it.k)); const B = F.lt.root; if(B && F.R) return F.R.R.v[B.key] > 0; return !S.sm.city || _dsGen(S); }
const _ltBus = (S, L) => { const P = L.lcp; return !!P && (!!P.s.f.bus || !ltPow(S, P.it)); };      // the bus is dead: DALI lamps go to 100%
const ltDusk = S => { const p = _ltM(S).ph; return p.mode === "on" || (p.mode === "auto" && (p.cov || !_ltDay(S))); };
function _ltGv(S, L, g, o){ if(!g) return 1; const day = L.lcp && L.lcp.s.day && o && o.win && _ltDay(S) ? 0.4 : 1; return _ltBus(S, L) ? 1 : g.s.on ? Math.min(g.s.lv / 100, day) : 0; }
function ltLv(S, l){ const L = S.sm.f.lt; if(l.s.bad || !ltPow(S, l.it)) return 0; if(l.out && !l.g) return ltDusk(S) ? 1 : 0; return _ltGv(S, L, l.g, l.o); }
function ltW(S, it){ const L = S.sm.f.lt, l = L && L.by.get(it.id); if(l) return l.lv > 0 ? l.w * (0.08 + 0.92 * l.lv) : 0; return /^lt_(em|exit)$/.test(it.k) ? 5 : dwMepLoadW(it); }
function ltGlow(F, id){ const L = F.lt; return !!L && (L.by.has(id) || L.em.some(e => e.id === id)); }
function ltPaint(S){
  const F = S.sm.f, L = F.lt, V = dvS(S), Z = _ltM(S); if(!L || !F.R) return; const hide = (id, off) => (F.glow.get(id) || []).forEach(t => dsHide(t, off)); let ch = false, map = false;
  L.by.forEach(l => { const v = +ltLv(S, l).toFixed(2); if(v !== l.lv){ l.lv = v; ch = true; } hide(l.id, !(v > 0)); }); L.em.forEach(e => { const on = emLit(S, e); if(on !== e.s.lit){ e.s.lit = on; ch = true; } hide(e.id, !on); });
  const pw = ltPow(S, null), dk = {}; let nd = 0; L.R.forEach(o => {
    const A = o.V || []; A.forEach(a => { a.lv = a.e ? a.e.s.lit ? 1 : 0 : a.l ? a.l.lv : pw ? _ltGv(S, L, a.g, o) : 0; }); let k = 0, q = 0; A.forEach(a => { if(a.e) return; k += a.v.k; q += a.v.k * a.lv; }); o.lv = k ? q / k : o.L.length ? o.L.reduce((z, l) => z + l.lv, 0) / o.L.length : pw ? o.g.reduce((z, g) => z + _ltGv(S, L, g, o), 0) / o.g.length : 0; const em = A.some(a => a.e && a.lv); if(o.lv < 0.08 && (!o.win || V.tm === "night")){ dk[o.key] = 1; nd++; }
    const sig = A.map(a => a.lv.toFixed(2)).join() + "|" + o.g.map(g => _ltGv(S, L, g, o).toFixed(2)).join() + pw; if(sig === o.sig) return; o.sig = sig; ch = true; if(_ltRoom(o, V, em)) map = true;
    if(V.lmI && V.sp && THREE.Color){ const c = new THREE.Color(); V.sp.forEach((p, i) => { if(p[4] !== o.r) return; const v = pw ? _ltGv(S, L, o.at(p[0], p[1]), o) : 0; c.set(v > 0 ? 0xFFFFFF : 0x5B6066); if(v > 0 && v < 1) c.multiplyScalar(0.72 + 0.28 * v); V.lmI.setColorAt(i, c); }); if(V.lmI.instanceColor){ V.lmI.instanceColor.needsUpdate = true; V.lm.needsUpdate = !V.lmC; V.lmC = 1; } }
  }); L.dk = nd ? dk : 0; if(map){ V.lt.needsUpdate = true; V.ld.needsUpdate = true; } ltPools(S, F); if(ch && !dsW(S).raf) _dw3Need(); return ch;
}
function ltDk(S){ const L = S.sm.f && S.sm.f.lt; return L ? L.dk : 0; }
// The light map of one room (93) for the levels its lamps have now
function _ltRoom(o, V, em){
  const B = V.lB, D = B && V.lt && V.lt.image.data, E = V.ld && V.ld.image.data; if(!D || !E) return false; const ri = B.rs.indexOf(o.r); if(ri < 0) return false; if(!o.tx || o.tB !== B){ const T = [], P = [], ix = new Map(); for(let k = 0; k < B.id.length; k++) if(B.id[k] === ri){ ix.set(k, T.length); T.push(k); } for(let k = 0; k < B.sr.length; k++) if(B.sr[k] !== k && B.sr[k] >= 0 && B.id[B.sr[k]] === ri) P.push(k, ix.get(B.sr[k])); o.tx = T; o.px = P; o.tB = B; o.ly.clear(); }
  const T = o.tx, n = T.length, A = new Float32Array(n * 4), by = new Map(), real = o.V.filter(a => !a.e), H = THREE.DataUtils.toHalfFloat; o.V.forEach(a => { if(a.lv > 0) _faGet(by, a.lv, () => []).push(a); });
  by.forEach((L, lv) => {
    let y; const all = L.length === real.length && L.every(a => !a.e), key = all ? "*" : L.map(a => o.V.indexOf(a)).join(); y = o.ly.get(key); if(!y){ y = new Float32Array(n * 4); if(all) for(let i = 0; i < n; i++){ const k = T[i] * 4, s = B.D[k + 3]; y[i * 4] = B.D[k] * s; y[i * 4 + 1] = B.D[k + 1] * s; y[i * 4 + 2] = B.D[k + 2] * s; y[i * 4 + 3] = s; } else { const P = L.map(a => a.v), z = o.V[0].v.z - 0.6; for(let i = 0; i < n; i++){ const k = T[i], g = dvLampAt(P, B.x0 + (k % B.w + 0.5) * B.c, B.y0 + (Math.floor(k / B.w) + 0.5) * B.c, z); y[i * 4] = g.x; y[i * 4 + 1] = g.y; y[i * 4 + 2] = g.z; y[i * 4 + 3] = g.s; } } if(o.ly.size > 7) o.ly.delete(o.ly.keys().next().value); o.ly.set(key, y); }
    for(let i = 0; i < n * 4; i++) A[i] += y[i] * lv;
  });
  const f = Math.round(255 * Math.min(1, Math.max(o.lv, em ? 0.14 : 0))), w = o.win ? 255 : 0, put = (k, i) => { const s = A[i * 4 + 3], q = s || 1; k *= 4; D[k] = H(A[i * 4] / q); D[k + 1] = H(A[i * 4 + 1] / q); D[k + 2] = H(A[i * 4 + 2] / q); D[k + 3] = H(s); E[k] = f; E[k + 1] = w; }; for(let i = 0; i < n; i++) put(T[i], i); for(let i = 0; i < o.px.length; i += 2) put(o.px[i], o.px[i + 1]); return true;
}
// Outside, in the evening and at night: the light of a lamp on the ground
let _ltTx = null;
function ltPools(S, F){
  const L = F.lt, V = dvS(S), T = THREE; if(!S.scene || S.headless || !T.CanvasTexture || typeof document === "undefined") return; const Z = _ltM(S), dk = !_ltDay(S); if(Z.G && (Z.G.userData.F !== F || Z.G.parent !== S.scene)) ltPoolFree(S); if(!L.out.length || (!dk && !Z.G)) return;
  if(!Z.G){
    if(!_ltTx){ const c = document.createElement("canvas"); c.width = c.height = 128; const g = c.getContext("2d"), q = g.createRadialGradient(64, 64, 0, 64, 64, 64); q.addColorStop(0, "rgba(255,226,178,1)"); q.addColorStop(0.35, "rgba(255,222,170,.55)"); q.addColorStop(0.7, "rgba(255,216,160,.16)"); q.addColorStop(1, "rgba(255,216,160,0)"); g.fillStyle = q; g.fillRect(0, 0, 128, 128); _ltTx = new T.CanvasTexture(c); }
    Z.G = new T.Group(); Z.G.userData.F = F; const geo = new T.PlaneGeometry(1, 1), mat = new T.MeshBasicMaterial({map:_ltTx, transparent:true, depthWrite:false, toneMapped:false, blending:T.AdditiveBlending, opacity:0.5}); Z.G.userData.m = mat;
    L.out.forEach(l => { const a = (Number(l.it.a) || 0) * Math.PI / 180, z = dwMdSize(l.it) || {}, o = z.o || {}, h = l.it.k === "lt_pole" ? (z.H || 8000) / 1000 : l.it.k === "lt_flood" ? 4 : 1, r = l.it.k === "lt_pole" ? h * 1.7 : l.it.k === "lt_flood" ? 5.5 : 2.6, off = l.it.k === "lt_flood" ? 4 : l.it.k === "lt_pole" ? Number(o.arm) || 0 : 0, m = new T.Mesh(geo, mat); m.position.set(l.x + Math.cos(a) * off, l.y + Math.sin(a) * off, (dsW(S) ? dsW(S).z : 0) + 0.035); m.scale.set(r * 2 * (l.it.k === "lt_flood" ? 1.25 : 1), r * 2, 1); m.rotation.z = a; m.renderOrder = 2; l.pool = m; Z.G.add(m); }); S.scene.add(Z.G);
  }
  Z.G.visible = dk; Z.G.userData.m.opacity = V.tm === "night" ? 0.55 : 0.3; L.out.forEach(l => { if(l.pool) l.pool.visible = l.lv > 0; });
}
function ltPoolFree(S){ const Z = S.sm && S.sm.lt; if(!Z || !Z.G) return; if(Z.G.parent) Z.G.parent.remove(Z.G); const m = Z.G.children[0]; if(m) m.geometry.dispose(); Z.G.userData.m.dispose(); Z.G = null; }

// ── Emergency lights ────────────────────────────────────────────────────────
const EM_H = 3, EM_T = {fn:6, dur:40};
const emBat = e => !e.s.f.dis && e.s.chg > 0;
function emLit(S, e){ if(e.s.f.lamp) return false; const p = ltPow(S, e.it); return e.s.test ? emBat(e) : p ? e.k === "lt_exit" : emBat(e); }
// the small light of the self-test, as in the Fagerhult guide: green all right, quick green function test, slow green 3 h test, red lamp, slow red battery, quick red no charge
function emLed(S, e, now){ const s = e.s; if(!ltPow(S, e.it) || (s.f.dis && s.test)) return ["", DS_C.off, "On its battery"]; if(s.test) return s.test.k === "fn" ? ["f", now % 200 < 100 ? DS_C.ok : DS_C.dim, "Function test"] : ["s", now % 2000 < 1000 ? DS_C.ok : DS_C.dim, "3 h test"]; if(s.f.dis) return ["q", now % 200 < 100 ? DS_C.bad : DS_C.dim, "Battery is not charged"]; if(s.r.lamp) return ["r", DS_C.bad, "Lamp failure"]; if(s.r.bat) return ["b", now % 2000 < 1000 ? DS_C.bad : DS_C.dim, "Battery failure"]; return ["g", DS_C.ok, s.chg < 99 ? "Charging" : "All right"]; }
function emTest(S, k, L){ let n = 0; L.forEach(e => { if(e.s.test || !ltPow(S, e.it)) return; if(k === "dur" && e.s.chg < 95) return; e.s.test = {k, t:0}; n++; }); return n; }
function emEnd(S, e, bad, t){ const s = e.s, k = s.test.k; s.test = null; s.r = Object.assign({}, s.r, k === "fn" ? {lamp:bad === "lamp", bat:bad === "bat" || (s.r.bat && !!s.f.weak)} : {lamp:bad === "lamp", bat:bad === "bat"}); s.last = `${k === "fn" ? "Function" : "3 h"} test ${bad ? "failed" : "passed"}, ${t}`; if(bad){ _ltM(S).em.sil = ""; _elSay(S, "em", e.nm, `${k === "fn" ? "function" : "3 h"} test failed: ${t}`, "bad"); } }
function emTick(S, e, dt){
  const s = e.s, p = ltPow(S, e.it), h = s.f.weak ? 0.8 : EM_H; if(s.test){ const q = s.test, T = EM_T[q.k]; q.t += dt; if(!p) s.test = null; else if(s.f.lamp && q.t > 1) emEnd(S, e, "lamp", "the lamp does not light"); else if(s.f.dis) emEnd(S, e, "bat", "no battery"); else { if(q.k === "dur") s.chg = Math.max(0, s.chg - 100 * dt / T * (EM_H * 0.92 / h)); const m = Math.round(q.t / T * EM_H * 60); if(s.chg <= 0) emEnd(S, e, "bat", `empty after ${Math.floor(m / 60)} h ${String(m % 60).padStart(2, "0")} min`); else if(q.t >= T) emEnd(S, e, "", q.k === "fn" ? "30 s on its battery" : "3 h 00 min on its battery"); } }
  else if(!p && !s.f.dis){ const c = s.chg; s.chg = Math.max(0, s.chg - 100 * dt * DS_FAST / (h * 3600)); if(c > 0 && !s.chg) _elSay(S, "em", e.nm, "its battery is empty", "warn"); } else if(p && !s.f.dis && s.chg < 100) s.chg = Math.min(100, s.chg + dt * 0.35);
}
function emAl(S){ const L = S.sm.f.lt, A = []; L.em.forEach(e => { if(e.s.r.lamp) A.push([`${e.nm}: lamp failure`, "bad"]); if(e.s.r.bat) A.push([`${e.nm}: battery failure`, "bad"]); if(e.s.f.dis && ltPow(S, e.it)) A.push([`${e.nm}: battery not charged`, "bad"]); }); if(L.em.some(e => !ltPow(S, e.it))) A.push(["Emergency lights are on their batteries", "warn"]); return A; }

// ── Time: sensors, tests, times of the day ──────────────────────────────────
function ltScene(S, k, why){ const L = S.sm.f.lt, q = LT_SC[k], P = L.lcp; L.G.forEach(g => { g.s.on = q[1] > 0; if(q[1]) g.s.lv = q[1]; }); if(P) P.s.sc = k; _elSay(S, P ? "lt:" + P.id : "lt", P ? P.nm : "Light", `scene ${q[0]}${why ? `, ${why}` : ""}`, "ok", !!why); }
function ltTick(S, dt){
  const M = S.sm, F = M.f, L = F.lt, Z = _ltM(S), W = dsW(S), now = Date.now(), tm = dvS(S).tm || "noon"; if(!L || !F.R) return; let ch = false;
  if(Z.tm !== tm){ if(Z.tm && L.lcp && L.lcp.s.time && !_ltBus(S, L)) ltScene(S, LT_BY[tm] || "work", "by the time of day"); Z.tm = tm; ch = true; }
  const mv = Math.hypot(W.x - (L.wx || 0), W.y - (L.wy || 0)) > 0.03 || Math.abs(W.a - (L.wa || 0)) > 0.04; if(mv){ L.wx = W.x; L.wy = W.y; L.wa = W.a; } const here = daRoomAt(S, W.x, W.y);
  L.os.forEach(q => {
    const s = q.s, G = q.o ? q.o.g : []; if(!ltPow(S, q.it)) return; const sees = (s.f.hot || (mv && !s.f.cov && (q.o ? here === q.o.q : true) && dyDist(S, q.x, q.y) < 8)), set = on => { if(!G.some(g => g.s.on !== on)) return; G.forEach(g => { g.s.on = on; if(on && g.s.lv < 100 && !g.dim) g.s.lv = 100; }); ch = true; };
    if(sees){ s.at = now; if(!s.occ){ s.occ = true; if(s.mode !== "auto") _elSay(S, "lt:" + q.id, q.nm, "movement, the light is switched on by hand", "", true); else if(s.day && q.o && q.o.win && _ltDay(S)) _elSay(S, "lt:" + q.id, q.nm, "movement, but the daylight is enough", "", true); else { set(true); _elSay(S, "lt:" + q.id, q.nm, `movement, light on in ${q.o ? q.o.nm : "its area"}`, "ok", true); } } }
    else if(s.occ && now - s.at > s.dl * 60000 / DS_FAST){ s.occ = false; if(G.some(g => g.s.on)) _elSay(S, "lt:" + q.id, q.nm, `no movement for ${s.dl} minutes, light off`, "", !(q.o && here === q.o.q)); set(false); }
  });
  L.em.forEach(e => emTick(S, e, dt)); if(L.em.some(e => emLit(S, e) !== e.s.lit)) ch = true;
  if(Z.find){ const l = L.by.get(Z.find.id), on = now < Z.find.t, h = on && now % 700 < 350; if(l && Z.find.h !== h){ Z.find.h = h; (F.glow.get(l.id) || []).forEach(t => dsHide(t, on ? h : !(l.lv > 0))); if(!W.raf) _dw3Need(); } if(!on) Z.find = null; }
  if(ch) ltPaint(S);
}
function ltAct(S, g, on, nm){ g.s.on = on; if(on && !g.s.lv) g.s.lv = 100; if(S.sm.f.lt.lcp) S.sm.f.lt.lcp.s.sc = ""; _dsBeep(S, "clack"); ltPaint(S); _elSay(S, "lt:" + g.key, nm || g.nm, on ? "light on" : "light off", ""); }

// ── The panels ──────────────────────────────────────────────────────────────
function ltAl(S, P){ const L = S.sm.f.lt, A = [], s = P.s; if(s.f.bus) A.push(["Bus lost: all lamps burn fully, switches have no effect", "bad"]); let n = 0; if(!s.f.bus) L.by.forEach(l => { if(l.s.bad && ltPow(S, l.it) && n++ < 4) A.push([`${l.nm}: lamp failure`, "bad"]); }); if(n > 4) A.push([`${n - 4} more lamp failures`, "bad"]); const p = _ltM(S).ph; if(p.mode !== "auto") A.push([`Lamps outside by hand, ${p.mode}`, "warn"]); if(p.cov) A.push(["The photocell is dark by day", "warn"]); return A.concat(emAl(S)); }
function ltPnL(S, P){
  const L = S.sm.f.lt, s = P.s, Z = _ltM(S), dead = !ltPow(S, P.it), bus = _ltBus(S, L), R = L.R.filter(o => o.V && o.V.length), cur = R.find(o => S.sm.pn && o.key === S.sm.pn.q) || R[0], A = [...L.by.values()], on = A.filter(l => l.lv > 0).length, kw = A.reduce((a, l) => a + ltW(S, l.it), 0) / 1000, lit = R.filter(o => o.lv > 0.01).length, pc = o => `${Math.round(o.lv * 100)}%`, G = cur ? cur.g : [];
  return {nm:P.nm, kind:"Lighting control panel", dead, al:dead ? [["No power: all lamps burn fully", "bad"]] : ltAl(S, P), led:[["Power", dead ? DS_NO : DS_ON], ["Bus", bus ? DS_RD : DS_ON], ["Schedule", s.time ? DS_ON : DS_NO], ["Daylight", s.day ? DS_ON : DS_NO], ["Lamp failure", A.some(l => l.s.bad) ? DS_RD : DS_NO]], scr:`<div class="v3-md" style="color:${bus ? DS_RD : DS_ON}">${bus ? "No bus" : s.sc ? LT_SC[s.sc][0] : "By switches and sensors"}</div>${_dsKv([["Rooms lit", `${lit} of ${R.length}`], ["Lamps on the drawing", `${on} of ${A.length} on`], ["Their load", `${kw.toFixed(2)} kW`]])}`,
    tabs:{
      Scenes:_dsRow(Object.keys(LT_SC).map(k => _dsB(LT_SC[k][0], "sc", k, s.sc === k, bus))) + _dsT("Scenes by the time of day", "time", "", s.time) + _dsT("Less light where the sun helps", "day", "", s.day) + _dsP("Working hours by day, Evening at sunset, Night in the night. With daylight, rooms with a window go down to 40% in the morning and at noon."),
      Rooms:cur ? _dyPick(R, cur) + _dsKv([["Light", pc(cur), cur.lv > 0 ? DS_ON : ""], ["Window", cur.win ? "Yes" : "No"], ["Sensor", cur.os.length ? cur.os.map(q => `${q.nm}, ${q.s.occ ? "movement" : "quiet"}`).join("; ") : "None"]]) + G.map(g => _dsH(g.nm) + _dsRow([_dsB(g.s.on ? "Off" : "On", "g", g.key, g.s.on, bus)]) + dyPm("Level", `lv:${g.key}`, g.s.lv, "%", 10, 100, 10)).join("") + (cur.L.length ? _dsH("Its lamps") + _dsKv(cur.L.slice(0, 24).map(l => [`A${[...L.by.keys()].indexOf(l.id)} ${l.nm}`, l.s.bad ? "Lamp failure" : l.lv ? `${Math.round(l.lv * 100)}%` : "Off", l.s.bad ? DS_RD : ""])) + _dsRow(cur.L.slice(0, 8).map(l => _dsB(`Find ${l.nm}`, "find", l.id, 0, bus))) : _dsP("No fittings are drawn in this room, the walk shows plain lamps.")) : _dsP("No rooms on the drawing."),
      Outside:_dsRow([["auto", "Photocell"], ["on", "On"], ["off", "Off"]].map(m => _dsB(m[1], "ph", m[0], Z.ph.mode === m[0]))) + _dsKv([["Photocell", ltDusk(S) && Z.ph.mode === "auto" ? "Dark, lamps on" : "Light, lamps off"], ...L.out.slice(0, 20).map(l => [l.nm, l.s.bad ? "Lamp failure" : l.lv ? "On" : "Off", l.s.bad ? DS_RD : l.lv ? DS_ON : ""])]) + (L.out.length ? "" : _dsP("No lamps outside on the drawing.")),
      Emergency:_dsKv([["Emergency lights", String(L.em.length)], ["Faults", String(emAl(S).filter(a => a[1] === "bad").length)]]) + (L.em.length ? _dsRow([_dsB("Open their list", "em", "", 1)]) : ""),
      Faults:_dsT("The bus is cut", "f", "bus", s.f.bus) + _dsT("The photocell is covered", "cov", "", Z.ph.cov) + _dsP("A lamp is made to fail on its own card: touch it in the walk."), Events:_dsLogH(S, e => /^(lt|em)/.test(e.src) || e.src === "*")}, foot:"Lamps, switches and sensors share one bus. When it is lost every lamp goes to 100%, so that nobody stands in the dark."};
}
function emPn(S){
  const L = S.sm.f.lt, Z = _ltM(S), now = Date.now(), E = L.em, cur = E.find(e => S.sm.pn && e.key === S.sm.pn.q) || E[0], al = emAl(S), t = E.find(e => e.s.test), bad = al.filter(a => a[1] === "bad").length, s = cur && cur.s, q = cur && emLed(S, cur, now), h = e => { const m = Math.round(e.s.chg / 100 * (e.s.f.weak ? 0.8 : EM_H) * 60 / 5) * 5; return `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, "0")} min`; };
  return {nm:"Emergency lights", kind:"Test and list, EN 62034", al, dead:false, led:[["Mains", E.some(e => !ltPow(S, e.it)) ? DS_AM : DS_ON], ["Test", t ? DS_ON : DS_NO], ["Fault", bad ? DS_RD : DS_NO]], scr:`<div class="v3-md" style="color:${bad ? DS_RD : t ? DS_AM : DS_ON}">${t ? t.s.test.k === "fn" ? "Function test" : `3 h test, ${_elMin(t.s.test.t / EM_T.dur * EM_H * 3600).replace(/:\d\d$/, "")} min` : bad ? `${bad} fault${bad > 1 ? "s" : ""}` : "All right"}</div>${_dsKv([["Lights", String(E.length)], ["Lit now", String(E.filter(e => e.s.lit).length)], ["Next function test", new Date(Z.em.nx).toLocaleDateString("en-GB")]])}`,
    tabs:{List:_dsKv(E.map(e => [`${e.nm}${e.o ? `, ${e.o.nm}` : ""}`, emLed(S, e, now)[2], /failure|not charged/.test(emLed(S, e, now)[2]) ? DS_RD : ""])) || _dsP("None."),
      Light:cur ? _dyPick(E, cur) + _dsKv([["State", cur.s.lit ? ltPow(S, cur.it) && !s.test ? "Lit from the mains" : "Lit from its battery" : "Not lit", cur.s.lit ? DS_ON : ""], ["Its small light", q[2]], ["Battery", s.f.dis ? "Disconnected" : `${Math.round(s.chg)}%, about ${h(cur)}`], ["Kind", cur.k === "lt_exit" ? "Always lit" : "Lit only without mains"], ["Last test", s.last || "-"]]) + _dsRow([_dsB("Function test", "one", "fn", 1, !!s.test), _dsB("3 h test", "one", "dur", 0, !!s.test)]) : "",
      Tests:_dsRow([_dsB("Function test of all", "all", "fn", 1, !!t), _dsB("3 h test, every second one", "all", "dur", 0, !!t), _dsB("Stop the test", "stop", "", 0, !t)]) + _dsP("Each month 30 seconds on the battery, each year the full 3 hours. The long test takes every second light, so that the way out is not without light while the batteries charge again.") + _dsKv(E.filter(e => e.s.last).map(e => [e.nm, e.s.last, /failed/.test(e.s.last) ? DS_RD : DS_ON])),
      Faults:cur ? _dyPick(E, cur) + _dsT("Lamp does not light", "f", "lamp", s.f.lamp) + _dsT("Battery old, holds 48 minutes", "f", "weak", s.f.weak) + _dsT("Battery disconnected", "f", "dis", s.f.dis) + _dsP("A dead lamp or an old battery is seen only by a test.") : "", Events:_dsLogH(S, e => e.src === "em" || e.src === "*")}, foot:"The 3 h test takes 40 seconds here. Without mains the batteries run down 20 times faster."};
}

dsSys({key:"lt", init:ltInit, run:ltPaint, tick:ltTick,
  own(S, id){ const L = S.sm.f.lt; return !L ? null : id === "em:~" ? L.em.length ? {em:1, s:_ltM(S).em} : null : L.lcp && L.lcp.key === id ? L.lcp : null; }, st:(S, o) => o.s, src:(S, o) => o.em ? "em" : "lt:" + o.id, pn:(S, o) => o.em ? emPn(S) : ltPnL(S, o),
  act(S, o, act, x, h){
    const L = S.sm.f.lt, Z = _ltM(S), s = o.s; if(o.em){
      const e = L.em.find(q => q.key === S.sm.pn.q) || L.em[0]; if(act === "one"){ if(!emTest(S, x, [e])) return h.no(ltPow(S, e.it) ? "its battery has to be charged first" : "it is on its battery now"); h.say(`${x === "fn" ? "function" : "3 h"} test of ${e.nm} started`); } else if(act === "all"){ const A = x === "fn" ? L.em : L.em.filter((q, i) => i % 2 === (Z.em.odd || 0)); if(x === "dur" && L.em.length > 1) Z.em.odd = 1 - (Z.em.odd || 0); const n = emTest(S, x, A); if(!n) return h.no("no light is ready for a test"); if(x === "fn") Z.em.nx = h.now + 30 * 864e5; h.say(`${x === "fn" ? "function" : "3 h"} test of ${n} light${n > 1 ? "s" : ""} started`); } else if(act === "stop"){ L.em.forEach(q => { q.s.test = null; }); h.say("test stopped"); }
      else if(act === "f"){ e.s.f[x] = !e.s.f[x]; if(!e.s.f[x]){ if(x === "lamp") e.s.r.lamp = false; else { e.s.r.bat = false; e.s.chg = 60; } } h.say(`${e.nm}: ${{lamp:"lamp does not light", weak:"battery old", dis:"battery disconnected"}[x]}${e.s.f[x] ? "" : ", repaired"}`, e.s.f[x] ? "warn" : "ok"); } ltPaint(S); return;
    }
    const lv = /^lv:(.+)$/.exec(act); if(lv){ const g = L.G.get(lv[1]); if(g){ g.s.lv = Number(x); s.sc = ""; ltPaint(S); } return; }
    if(act === "sc") ltScene(S, x); else if(act === "time"){ s.time = !s.time; h.say(s.time ? "scenes follow the time of day" : "scenes by hand", "ok"); if(s.time) ltScene(S, LT_BY[dvS(S).tm] || "work", "by the time of day"); } else if(act === "day"){ s.day = !s.day; h.say(s.day ? "daylight control on" : "daylight control off", "ok"); } else if(act === "g"){ const g = L.G.get(x); if(g) ltAct(S, g, !g.s.on); } else if(act === "ph"){ Z.ph.mode = x; h.say(x === "auto" ? "lamps outside follow the photocell" : `lamps outside ${x}, by hand`, x === "auto" ? "ok" : "warn"); }
    else if(act === "cov"){ Z.ph.cov = !Z.ph.cov; h.say(Z.ph.cov ? "photocell covered, the lamps outside go on" : "photocell clean", Z.ph.cov ? "warn" : "ok"); } else if(act === "f"){ s.f[x] = !s.f[x]; h.say(s.f[x] ? "bus lost, all lamps go to 100%" : "bus is back", s.f[x] ? "bad" : "ok"); } else if(act === "find"){ Z.find = {id:x, t:h.now + 9000}; const l = L.by.get(x); h.say(`${l ? l.nm : "the lamp"} blinks for 9 seconds`); } else if(act === "em"){ dsPnOpen("em:~"); return; } ltPaint(S);
  },
  acts(S, p, r){
    const L = S.sm.f.lt, it = p.it, k = it.k; if(!L || !/^lt_/.test(k) || k === "lt_lcp") return; const b = (t, a, x, on) => r.B.unshift([t, "sy:lt:" + a, x == null ? "" : x, on]), bus = _ltBus(S, L); r.B = r.B.filter(x => x[1] !== "fail");
    const l = L.by.get(it.id), q = L.sw.get(it.id), e = L.em.find(z => z.id === it.id), o = L.os.find(z => z.id === it.id), P = L.lcp;
    if(l){ const g = l.g, pw = ltPow(S, it); r.L.push([l.s.bad ? "Its lamp has failed" : !pw ? "No power" : l.lv ? l.lv < 1 ? `On, ${Math.round(l.lv * 100)}%` : "On" : l.out && !g ? "Off, it is light outside" : "Off", l.s.bad ? DS_C.bad : l.lv ? DS_C.ok : DS_C.off]); r.L.push([bus ? "The lighting bus is lost: 100%" : g ? g.none ? "No switch in this room on the drawing" : `Switch ${g.nm}` : l.out ? "By the photocell" : "No switch: always on", bus ? DS_C.warn : ""]); b(l.s.bad ? "Put in a new lamp" : "Let its lamp fail", "bad"); if(g && !bus) b(g.s.on ? "Light off" : "Light on", "g", g.key, 1); }
    else if(q){ q.g.slice().reverse().forEach(g => { const n = g.L.length, nm = q.g.length > 1 ? g.nm.split(" ").pop() : ""; r.L.unshift([`${nm ? nm[0].toUpperCase() + nm.slice(1) + ": " : ""}${n ? `${n} lamp${n > 1 ? "s" : ""}` : g.o ? `light of ${g.o.nm}` : "no lamp"}, ${g.s.on ? g.s.lv < 100 ? `${g.s.lv}%` : "on" : "off"}`, g.s.on ? DS_C.ok : DS_C.off]); if(g.dim){ b("Brighter", "dim", g.key + "|20"); b("Darker", "dim", g.key + "|-20"); } b(q.g.length > 1 ? `${nm[0].toUpperCase() + nm.slice(1)}: ${g.s.on ? "off" : "on"}` : g.s.on ? "Light off" : "Light on", "g", g.key, 1); }); if(k === "lt_sw2w") r.L.push([`Works together with ${q.g[0].nm.split(" and ").filter(x => x !== q.nm).join(", ") || "no other: a second one is needed"}`, ""]); if(bus) r.L.push(["The lighting bus is lost: no effect", DS_C.warn]); if(q.g.some(g => g.o && g.o.V && !g.o.L.length && !g.L.length)) r.L.push(["No fittings are drawn in this room", ""]); }
    else if(e){ const z = emLed(S, e, Date.now()); r.L.push([e.s.lit ? ltPow(S, it) && !e.s.test ? "Lit from the mains" : "Lit from its battery" : ltPow(S, it) ? "Ready, lit only without mains" : "Not lit", e.s.lit ? DS_C.ok : /failure/.test(z[2]) ? DS_C.bad : ""], [`${z[2]}, battery ${e.s.f.dis ? "off" : `${Math.round(e.s.chg)}%`}`, /failure|not/.test(z[2]) ? DS_C.bad : ""]); b("All emergency lights", "list"); b("Function test", "fn", "", 1); }
    else if(o){ const s = o.s; r.L.push([!ltPow(S, it) ? "No power" : s.occ ? "Sees movement" : "Quiet", s.occ ? DS_C.ok : DS_C.off], [`${s.mode === "auto" ? "On and off by itself" : "On by hand, off by itself"}, off after ${s.dl} min${s.day ? ", watches the daylight" : ""}`, ""]); b(s.f.hot ? "Close the air grille" : "Warm air blows at it", "os", "hot"); b(s.f.cov ? "Take the cover off" : "Cover it", "os", "cov"); b(s.day ? "Do not watch the daylight" : "Watch the daylight", "os", "day"); b(s.mode === "auto" ? "Light on only by hand" : "Light on by itself", "os", "mode"); b(`Off after ${s.dl >= 30 ? 5 : s.dl + (s.dl < 10 ? 5 : 10)} min`, "os", "dl"); }
    if(P && !e) r.B.push([`Open ${P.nm}`, "panel", P.key]);
  },
  do(S, act, x, it){
    const L = S.sm.f.lt; if(act === "pn"){ dsPnOpen(L.lcp ? L.lcp.key : "em:~"); return; } if(!it) return; const l = L.by.get(it.id), e = L.em.find(z => z.id === it.id), o = L.os.find(z => z.id === it.id), nm = dyNm(it);
    if(act === "g"){ const g = L.G.get(x), q = L.sw.get(it.id); if(_ltBus(S, L)){ _dsBeep(S, "clack"); _elSay(S, "lt:" + it.id, nm, "no effect, the lighting bus is lost", "warn"); } else if(g) ltAct(S, g, !g.s.on, q ? q.g.length > 1 ? g.nm : nm : nm); } else if(act === "dim"){ const i = x.lastIndexOf("|"), g = L.G.get(x.slice(0, i)); if(g){ g.s.lv = Math.max(10, Math.min(100, g.s.lv + Number(x.slice(i + 1)))); g.s.on = true; ltPaint(S); _elSay(S, "lt:" + g.key, nm, `${g.s.lv}%`, "", true); } }
    else if(act === "bad" && l){ l.s.bad = !l.s.bad; _elSay(S, "lt:" + l.id, nm, l.s.bad ? "its lamp has failed" : "new lamp", l.s.bad ? "bad" : "ok"); if(L.lcp && l.s.bad) L.lcp.s.sil = ""; ltPaint(S); } else if(act === "fn" && e){ if(!emTest(S, "fn", [e])) _elSay(S, "em", nm, "it is on its battery now", "warn"); else { _elSay(S, "em", nm, "function test, 30 seconds on its battery"); ltPaint(S); } } else if(act === "list") dsPnOpen("em:~");
    else if(act === "os" && o){ const s = o.s; if(x === "dl") s.dl = s.dl >= 30 ? 5 : s.dl + (s.dl < 10 ? 5 : 10); else if(x === "mode") s.mode = s.mode === "auto" ? "semi" : "auto"; else if(x === "day") s.day = !s.day; else s.f[x] = !s.f[x]; _elSay(S, "lt:" + o.id, nm, x === "dl" ? `off after ${s.dl} minutes` : x === "mode" ? s.mode === "auto" ? "switches on and off by itself" : "only switches off by itself" : x === "day" ? s.day ? "leaves the light off when the daylight is enough" : "does not watch the daylight" : x === "cov" ? s.f.cov ? "covered, it sees nobody: the light goes off" : "sees again" : s.f.hot ? "warm air looks like movement: the light stays on" : "no warm air any more", s.f[x] ? "warn" : "ok"); }
  },
  bar:(S, b) => { const L = S.sm.f.lt; if(L && (L.lcp || L.em.length)) b("sy:lt:pn", "", L.lcp ? "\uD83D\uDCA1 Lights" : "\uD83D\uDCA1 Emergency lights", !!L.lcp && ltAl(S, L.lcp).length > 0); },
  buzz(S){ const L = S.sm.f.lt; return L && L.lcp && dyWatched(S, L.lcp.key, L.lcp.it) && ltAl(S, L.lcp).some(a => a[1] === "bad") && L.lcp.s.sil !== _dsSig(ltAl(S, L.lcp)) ? "buz" : ""; },
  led(S, it, ds, now){ const L = S.sm.f.lt; if(!L) return ""; if(it.k === "lt_em" || it.k === "lt_exit"){ const e = L.em.find(q => q.id === it.id); return e ? emLed(S, e, now)[1] : ""; } if(it.k === "lt_lcp") return !L.lcp || !ltPow(S, it) ? DS_C.off : ltAl(S, L.lcp).some(a => a[1] === "bad") ? DS_C.bad : DS_C.ok; if(it.k === "lt_os"){ const o = L.os.find(q => q.id === it.id); return !o || !ltPow(S, it) ? DS_C.off : o.s.occ && now - o.s.at < 1500 ? DS_C.bad : DS_C.off; } return ""; },
  free:ltPoolFree, reset(S){ ltPoolFree(S); S.sm.lt = null; if(S.sm.f) ltInit(S, S.sm.f); }});
const _ltOth0 = bmOther; bmOther = window.bmOther = function(S){ const L = _ltOth0(S), Q = S.sm.f.lt; if(!Q) return L; const n = [...Q.by.values()].filter(l => l.s.bad).length, e = emAl(S).filter(a => a[1] === "bad").length; if(Q.lcp) L.push(["Lighting", n ? `${n} lamp failure${n > 1 ? "s" : ""}` : _ltBus(S, Q) ? "Bus lost" : "Normal", n || _ltBus(S, Q) ? "bad" : ""]); if(Q.em.length) L.push(["Emergency lights", e ? `${e} fault${e > 1 ? "s" : ""}` : Q.em.some(q => q.s.test) ? "Test" : "Normal", e ? "bad" : ""]); return L; };

// ── The drawing: which switch a lamp belongs to ─────────────────────────────
const _ltHTML0 = dwMepItemHTML; dwMepItemHTML = window.dwMepItemHTML = function(it){
  const h = _ltHTML0(it), d = _dwE && _dwE.d; if(!d || !it || !(LT_FT.test(it.k) || LT_OUT.test(it.k))) return h; const O = [["", LT_OUT.test(it.k) ? "The photocell" : "The switch of its room"], ["none", "No switch, always on"]]; (d.items || []).forEach(q => { const n = LT_SW[q.k]; if(!n) return; for(let i = 1; i <= n; i++) O.push([n > 1 ? `${q.id}|${i}` : q.id, `${dyNm(q)}${n > 1 ? i > 1 ? ", right" : ", left" : ""}`]); }); return h + `<div class="dw-sec"><div class="dw-sh">Switch</div><div class="dw-grid2">${_dwFld("Switched by", _dwSel("p.lsw", (it.p || {}).lsw || "", O, true))}</div></div>`;
};
Object.assign(window, {ltOwn, ltInit, ltBind, ltPaint, ltTick, ltLv, ltW, ltPow, ltDk, emLit, emTest, emLed, ltAl});
