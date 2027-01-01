// ════════════════════════════════════════════════════════════════════════════
//  v360 · THE SYSTEMS WORK WHILE ONE WALKS (part 1 of 6)
//  Doors open, close and stop the walker; a card is granted or refused at the
//  reader and the lock answers; exit button, break glass, turnstile, barrier,
//  mantrap and intercom; the lights of switches and racks; the way of a cable to
//  its switch. Power, UPS, STS, PDU, emergency power off and the panels: 97.
//  It is a simulation from the drawing: nothing real is reached and nothing is
//  written in the drawing. What fails with what is worked out by 64.
//  What moves is noted while the model is joined (dsTag, 72): the points of a
//  door are turned inside the joined part, so it costs no part of its own.
//  S.sm is kept from "Walk" to "Leave".
// ════════════════════════════════════════════════════════════════════════════
const DS_NEAR = 9, DS_SHUT = 3500;            // metres within which lights blink; ms a door with a closer stays open
const DS_C = {ok:"#4BE08A", warn:"#FFB300", bad:"#FF3B30", idle:"#5AA9FF", off:"#0B0E11", dim:"#1A2026"};

// ── What the model tells while it is built ──────────────────────────────────
const _dsAt0 = dwRlAt; dwRlAt = window.dwRlAt = function(it, f){
  const r = _dsRec && _dw3 && _dw3.root; if(!r) return _dsAt0(it, f); const n = r.children.length, v = _dsAt0(it, f), glow = [], mv = {};
  for(let i = n; i < r.children.length; i++){ const g = r.children[i]; g.traverse(o => {
    if(!o.isMesh) return; const u = o.userData, m = [].concat(o.material)[0]; if(u.ds) dsTag(r, [o], {t:"led", it:it.id, ds:u.ds}); else if(u.mv) (mv[u.mv] = mv[u.mv] || {g, L:[]}).L.push(o);
    else if(m && (m.name === "Screen" || (m.emissive && m.emissive.getHex() && m.emissiveIntensity > 0.5))) glow.push(o); }); }
  if(glow.length) dsTag(r, glow, {t:"glow", it:it.id}); Object.keys(mv).forEach(k => dsTag(r, mv[k].L, {t:"mv", k, it:it.id, g:mv[k].g})); return v;
};
const _dsFl0 = _dwB3Floor; _dwB3Floor = function(F, k, o){ return _dsFl0(F, k, _dsRec ? Object.assign({}, o, {sim:1}) : o); };
const _dsBuild0 = _dw3Build; _dw3Build = function(){
  const S = _dw3; if(!S || S.headless || !S.R || !dsW(S) || !dwRlOk()) return _dsBuild0(); const rec = _dsRec = []; S.smT = null;
  try{ _dsBuild0(); } finally { _dsRec = null; } S.smT = S.bl ? null : rec.filter(t => t.root === S.root); if(S.sm && dsW(S).B) dsFloor(S);
};

// ── Moving points inside a joined part ──────────────────────────────────────
function _dsCap(t){ t.R.forEach(e => { if(e.p || !e.m) return; const g = e.m.geometry, A = g.attributes; e.p = A.position.array.slice(e.v * 3, (e.v + e.n) * 3); e.q = A.normal.array.slice(e.v * 3, (e.v + e.n) * 3); if(!g._ds){ g._ds = 1; g.computeBoundingSphere(); g.boundingSphere.radius += 2; g.boundingBox = null; } }); }
function _dsTouch(a, o, n){ const u = a.updateRange; if(u.count < 0){ u.offset = o; u.count = n; } else { const b = Math.max(u.offset + u.count, o + n); u.offset = Math.min(u.offset, o); u.count = b - u.offset; } a.needsUpdate = true; }
// f(p, n): changes one point and its direction, both [x, y, z]
function dsPut(t, f){
  _dsCap(t); const p = [0, 0, 0], n = [0, 0, 0]; t.R.forEach(e => { if(!e.p) return; const A = e.m.geometry.attributes, P = A.position.array, N = A.normal.array, o = e.v * 3; for(let i = 0; i < e.p.length; i += 3){ for(let j = 0; j < 3; j++){ p[j] = e.p[i + j]; n[j] = e.q[i + j]; } f(p, n); for(let j = 0; j < 3; j++){ P[o + i + j] = p[j]; N[o + i + j] = n[j]; } } _dsTouch(A.position, o, e.p.length); _dsTouch(A.normal, o, e.p.length); });
}
function _dsMid(t){ _dsCap(t); const c = [0, 0, 0]; let n = 0; t.R.forEach(e => { if(!e.p) return; for(let i = 0; i < e.p.length; i += 3){ c[0] += e.p[i]; c[1] += e.p[i + 1]; c[2] += e.p[i + 2]; n++; } }); return n ? c.map(v => v / n) : null; }
function dsHide(t, on){ if(!!t.hid === !!on) return; t.hid = !!on; const c = on ? _dsMid(t) : null; if(on && c) dsPut(t, p => { p[0] = c[0]; p[1] = c[1]; p[2] = c[2]; }); else if(!on) dsPut(t, () => {}); t.O.forEach(o => { o.visible = !on; }); }
// A leaf at q (0 closed, 1 open): turned on its hinges, slid along, or rolled up
function dsOpenAng(t){ return t.a0 > 0.35 ? t.a0 : Math.PI / 2; }
function dsLeaf(t, q){
  if(t.t === "leaf"){ const d = t.A(dsOpenAng(t) * q) - t.A(t.a0), c = Math.cos(d), s = Math.sin(d); return dsPut(t, (p, n) => { const x = p[0] - t.x, y = p[1] - t.y, a = n[0], b = n[1]; p[0] = t.x + x * c - y * s; p[1] = t.y + x * s + y * c; n[0] = a * c - b * s; n[1] = a * s + b * c; }); }
  if(t.t === "slide") return dsPut(t, p => { p[0] += t.dx * q; p[1] += t.dy * q; }); if(t.t === "roll") return dsPut(t, p => { p[2] = Math.min(t.top, p[2] + t.h * q); });
}
// Parts of a device, in its own axes: x the way through, y across, z up
function dsPart(t, q){
  if(!t.M){ t.M = t.g.matrixWorld.clone(); t.I = t.M.clone().invert(); _dsCap(t); const v = new THREE.Vector3(); t.y0 = Infinity; t.y1 = -Infinity; t.z0 = Infinity; t.z1 = -Infinity; t.R.forEach(e => { for(let i = 0; e.p && i < e.p.length; i += 3){ v.set(e.p[i], e.p[i + 1], e.p[i + 2]).applyMatrix4(t.I); t.y0 = Math.min(t.y0, v.y); t.y1 = Math.max(t.y1, v.y); t.xm = Math.min(t.xm == null ? Infinity : t.xm, v.x); t.z0 = Math.min(t.z0, v.z); t.z1 = Math.max(t.z1, v.z); } }); }
  const T = THREE, v = new T.Vector3(), w = new T.Vector3(), o = new T.Vector3(), k = t.k; let f;
  if(k === "rkd" || k === "rkd2"){ const o2 = k === "rkd2", an = (o2 ? 1 : -1) * q * 1.9, y0 = o2 ? t.y1 : t.y0, z = new T.Vector3(0, 0, 1); f = () => { v.y -= y0; v.x -= t.xm; v.applyAxisAngle(z, an); v.y += y0; v.x += t.xm; w.applyAxisAngle(z, an); }; }      // v384: rkd2 is the second leaf of a door, hinged on the other side
  else if(k === "ptz"){ const z = new T.Vector3(0, 0, 1); f = () => { v.applyAxisAngle(z, q); w.applyAxisAngle(z, q); }; }      // v362: the head of a PTZ camera, turned by q radians
  else if(k === "boom" || k === "rot" || k === "arm"){ const ax = k === "boom" ? new T.Vector3(1, 0, 0) : k === "rot" ? new T.Vector3(0, 0, 1) : new T.Vector3(0, 0.92, -0.39).normalize(), an = q * (k === "boom" ? 1.4 : Math.PI * 2 / 3); if(k === "boom") o.set(0, 0.02, 0.86); if(k === "arm") o.set(0.05, t.y0, 0.86); f = () => { v.sub(o).applyAxisAngle(ax, an).add(o); w.applyAxisAngle(ax, an); }; }
  else if(/^vent/.test(k)){ const ax = new T.Vector3(0, 1, 0), c = _dsMid(t); o.set(c[0], c[1], c[2]).applyMatrix4(t.I); f = () => { v.sub(o).applyAxisAngle(ax, -q).add(o); w.applyAxisAngle(ax, -q); }; }      // v363: a blade of a vent, turned by q radians
  else if(/^vlv/.test(k)){ const ax = new T.Vector3(0, 0, 1), c = _dsMid(t); o.set(c[0], c[1], c[2]).applyMatrix4(t.I); f = () => { v.sub(o).applyAxisAngle(ax, q * Math.PI / 2).add(o); w.applyAxisAngle(ax, q * Math.PI / 2); }; }      // v364: the pointer of a valve, a quarter turn
  else if(/^(gsl|wsl)/.test(k)) f = () => { v.y += k === "wsl" ? -q : q; };      // v366: a leaf that slides, by q metres
  else if(/^gsw/.test(k)){ const z = new T.Vector3(0, 0, 1), s = k === "gsw1" ? -1 : 1; o.set(0, s < 0 ? t.y1 : t.y0, 0); f = () => { v.sub(o).applyAxisAngle(z, q * s).add(o); w.applyAxisAngle(z, q * s); }; }      // the leaf of a gate on its hinges, by q radians
  else if(/^jet/.test(k)) f = () => { v.z = t.z0 + (v.z - t.z0) * q; };      // the jet of a fountain
  else if(k === "cov") f = () => { v.x += q; v.z += Math.min(q, 0.03); };      // the cover of a manhole, moved aside by q metres
  else if(k === "hbar"){ const y = new T.Vector3(0, 1, 0); o.set(0, 0, t.z1); f = () => { v.sub(o).applyAxisAngle(y, q).add(o); w.applyAxisAngle(y, q); }; }      // a bar that hangs from its beam
  else { const e = k === "wing-1" ? t.y0 : t.y1; f = () => { v.y = e + (v.y - e) * (1 - 0.9 * q); }; }
  dsPut(t, (p, n) => { v.set(p[0], p[1], p[2]).applyMatrix4(t.I); w.set(n[0], n[1], n[2]).transformDirection(t.I); f(); v.applyMatrix4(t.M); w.transformDirection(t.M); p[0] = v.x; p[1] = v.y; p[2] = v.z; n[0] = w.x; n[1] = w.y; n[2] = w.z; });
}

// ── A floor: its doors, their card readers, its lights and its power ────────
function dsFloor(S){
  const M = S.sm, W = dsW(S), d = _dwWkFloor(S), X = _dwWkXf(S, d), u = S.bl ? 1 : dwUpm(d) || 1, old = M.F.get(W.k), F = {k:W.k, d, doors:new Map(), sets:new Map(), led:[], glow:new Map(), mv:new Map(), parts:[]}; F.off = [0, 0, 0]; F.X = X;
  F.B = W.B; if(old && old.B === W.B) old.doors.forEach(D => { const q = D.q; D.q = 1; _dsBlock(S, D); D.q = q; });      // built again on the same floor: the old doors leave the way
  let T = S.smT || []; if(S.bl){ const i = (S.pkF || []).findIndex(q => q.k === W.k), g = S.root.children.filter(q => q.isGroup)[i]; T = i >= 0 && S.pkF[i].M.sm || []; if(g) F.off = [g.position.x, g.position.y, g.position.z]; if(W.out && g) W.z = g.position.z; } F.T = T;
  const by = new Map(); T.forEach(t => { if(t.o){ if(!by.has(t.o)) by.set(t.o, []); by.get(t.o).push(t); } else if(t.t === "glow"){ if(!F.glow.has(t.it)) F.glow.set(t.it, []); F.glow.get(t.it).push(t); } else if(t.t === "mv"){ if(!F.mv.has(t.it)) F.mv.set(t.it, []); F.mv.get(t.it).push(t); } });
  const A = dwArchModel(d), P = (r, s) => { const p = _dwaPt(r, s, (r.L - r.R) / 2); return [X.X(p[0]), X.Y(p[1])]; };
  A.O.forEach(oi => { const o = oi.o; if(o.k === "win" || o.st === "open") return; const a = P(oi.r, oi.s0), b = P(oi.r, oi.s1), L = by.get(o.id) || []; F.doors.set(o.id, {id:o.id, o, a, b, x:(a[0] + b[0]) / 2, y:(a[1] + b[1]) / 2, ht:Number(o.ht) > 0 ? Number(o.ht) : 2.1, st:o.st || "single", L, seg:[a[0], a[1], b[0], b[1]], x1:[], nm:String(o.tag || o.nm || ""), start:L.some(t => t.t !== "slide" && (t.t === "roll" ? dwDoorOpenAng(o, d) > 20 : t.a0 > 0.35)) ? 1 : 0}); });
  // the access control of each door: a set, or single devices within 2 m
  const near = it => { let D = null, m = 2; const x = X.X(Number(it.x)), y = X.Y(Number(it.y)); F.doors.forEach(q => { const e = q.seg ? Math.hypot(...(_dwWkSegD(x, y, q.seg))) : Math.hypot(x - q.x, y - q.y); if(e < m){ m = e; D = q; } }); return D; }, ctl = D => { D.acs = true; D.lock = D.lock || ""; };
  (d.items || []).forEach(it => {
    if(it.k === "acs_door"){ const h = dwDoorSetHost(it, d), o = dwDoorOpts(it); let D = h && F.doors.get(h.o.id); if(!D){ D = {id:"v" + it.id, x:X.X(Number(it.x)), y:X.Y(Number(it.y)), ht:2.1, L:[], x1:[], start:0, st:"single"}; F.doors.set(D.id, D); } ctl(D); D.set = it; D.nm = it.tag || D.nm; if(o.lock !== false) D.lock = o.lockType || "Maglock"; F.sets.set(it.id, D); const ft = dwDoorSetFit(it, d); D.ht = ft && ft.ht || D.ht; ((ft && ft.parts) || []).forEach(q => F.parts.push({k:q.k, D, it, x:X.X(q.x), y:X.Y(q.y), z:q.z, a:q.rot})); }
    else if(/^acs_(reader|bio|rex|bg|lock|dc|icom)$/.test(it.k)){ const D = near(it); F.parts.push({k:it.k, D, it, x:X.X(Number(it.x)), y:X.Y(Number(it.y)), z:DW3_WALL[it.k] || 1.2, a:(Number(it.a) || 0) * Math.PI / 180, own:1}); if(!D) return; F.sets.set(it.id, D); D.x1.push(it); if(it.k !== "acs_dc" && it.k !== "acs_icom") ctl(D); if(it.k === "acs_lock") D.lock = (it.p || {}).m && /strike|bolt|motor/i.test(it.p.m) ? "Electric strike" : "Maglock"; if(!D.nm) D.nm = it.tag || ""; }
  });
  F.doors.forEach(D => { if(D.acs && !D.lock && D.x1.some(i => /reader|bio/.test(i.k)) && !D.set) D.lock = "Maglock"; const p = old && old.doors.get(D.id); if(p) Object.assign(D, {q:p.q, to:p.to, rel:p.rel, hold:p.hold, forced:p.forced, f:p.f, unl:0}); else { D.q = D.to = D.acs ? 0 : D.start; D.f = {}; } if(!D.nm) D.nm = _dsDoorNm(F, D); });
  (d.items || []).filter(it => it.k === "acs_mantrap").forEach(it => { const o = dwMtOpts(it), a = F.sets.get(o.da), b = F.sets.get(o.db); if(a && b && a !== b){ a.mt = {it, D:b}; b.mt = {it, D:a}; } });
  try{ F.W = dwWfModel(d); }catch(e){ console.warn("sim", e); F.W = null; } M.F.set(W.k, F); M.f = F; dsInit(S, F); dsLeds(S, F); F.doors.forEach(D => { _dsPose(D); D.shut = null; _dsBlock(S, D); }); dsRun(S); return F;
}
function _dsDoorNm(F, D){ const f = s => { if(!D.seg) return ""; const n = [-(D.b[1] - D.a[1]), D.b[0] - D.a[0]], l = Math.hypot(n[0], n[1]) || 1, X = F.X, x = D.x + n[0] / l * 0.5 * s, y = D.y + n[1] / l * 0.5 * s, r = dsW(_dw3).R.find(q => { const P = []; for(let i = 0; i < q.poly.length; i += 2) P.push(X.X(q.poly[i]), X.Y(q.poly[i + 1])); return _dwkIn(x, y, P); }); return r ? r.name : ""; }, a = f(1), b = f(-1); return a && b && a !== b ? `Door ${a} / ${b}` : a || b ? `Door of ${a || b}` : "Door"; }
function _dsPose(D){ D.L.forEach(t => dsLeaf(t, D.q)); }
// A closed door stands in the walker's way like a wall
function _dsBlock(S, D){
  const on = !!(D.seg && D.L.length && D.q < 0.5); if(D.shut === on) return; D.shut = on; const G = dsW(S).B.G, s = D.seg; if(!s) return;
  for(let i = Math.floor(Math.min(s[0], s[2]) - 0.5); i <= Math.floor(Math.max(s[0], s[2]) + 0.5); i++) for(let j = Math.floor(Math.min(s[1], s[3]) - 0.5); j <= Math.floor(Math.max(s[1], s[3]) + 0.5); j++){ const k = i + "," + j; let L = G.get(k); if(on){ if(!L) G.set(k, L = []); if(!L.includes(s)) L.push(s); } else if(L){ const q = L.indexOf(s); if(q >= 0) L.splice(q, 1); } }
}

// ── Time: doors and parts that move, and what happens by itself ─────────────
function _dsLive(S, M){ return _dw3 === S && dsW(S) && S.sm === M; }
function dsGo(S){
  const M = S.sm; if(!M || M.raf) return; let t0 = 0, n = 0; const f = t => {
    M.raf = 0; if(!_dsLive(S, M)) return; const dt = t0 ? Math.min(0.1, (t - t0) / 1000) : 0.016; t0 = t; let on = false, end = false;
    M.f.doors.forEach(D => { if(D.q === D.to) return; if(D.to < D.q && _dsIn(S, D)){ on = true; return; } const v = dt / (D.st === "roller" ? 3 : D.to > D.q ? 0.7 : 1.1); D.q = D.to > D.q ? Math.min(D.to, D.q + v) : Math.max(D.to, D.q - v); const e = D.q; D.L.forEach(q => dsLeaf(q, e * e * (3 - 2 * e))); _dsBlock(S, D); if(D.q === D.to){ end = true; if(!D.q){ const al = D.al; D.t1 = D.unl = 0; D.al = false; dsNote(S, D, `closed${dsLocked(S, D) ? " and locked" : ""}${al ? ", the alarm of the open door is over" : ""}`); _dsBeep(S, "clack"); dsCardUp(S); } } else on = true; });
    M.an = M.an.filter(a => { a.q = Math.min(1, a.q + dt / a.T); a.f(a.q); if(a.q < 1) return (on = true); end = true; a.ok(true); return false; });
    if(end || !(++n % 6)) S.R.shadowMap.needsUpdate = true; if(!dsW(S).raf) _dw3Need(); dsPaint(S); if(on) M.raf = requestAnimationFrame(f); else _dvRest(S);
  }; M.raf = requestAnimationFrame(f);
}
function _dsIn(S, D){ const W = dsW(S); if(!D.seg) return false; const q = _dwWkSegD(W.x, W.y, D.seg); return Math.hypot(q[0], q[1]) < 0.42; }
function dsAnim(S, T, f){ const M = S.sm; return new Promise(ok => { M.an.push({q:0, T:_dvCalm() ? 0.05 : T, f, ok}); dsGo(S); }); }
function dsWait(S, ms){ const M = S.sm, r = M.gen; return new Promise(ok => setTimeout(() => ok(_dsLive(S, M) && M.gen === r), ms)); }
function dsTick(S){
  const M = S.sm, W = dsW(S), now = Date.now(); if(!M || !M.f || !W) return;
  M.f.doors.forEach(D => {
    if(!D.acs) return; if(D.unl && now >= D.unl && D.to === 0){ D.unl = 0; dsNote(S, D, "not opened in time, locked again"); _dsBeep(S, "clack"); dsCardUp(S); }
    if(!D.L.length || D.to < 1 || D.q < 1) return; if(!D.t1) D.t1 = now; const far = Math.hypot(W.x - D.x, W.y - D.y) > 1, held = now - D.t1, free = D.rel && D.rel !== "power", c = dsCtl(S, D);
    if(!free && !D.al && !D.forced && !D.f.dc && held > c.held * 1000){ D.al = true; dsNote(S, D, "held open too long, alarm", "bad"); } if(!free && !D.hold && far && held > DS_SHUT) dsMove(S, D, 0);
  });
  dsPwTick(S, Math.min(1, (now - (M.at || now)) / 1000)); M.at = now; if(!document.hidden) dsPaint(S);
}
function dsMove(S, D, to){ if(D.to === to) return; D.to = to; if(to) D.t1 = 0; if(_dvCalm()){ D.q = to; _dsPose(D); _dsBlock(S, D); S.R.shadowMap.needsUpdate = true; } dsGo(S); if(_dvCalm()) _dw3Need(); }

// ── Access control ──────────────────────────────────────────────────────────
// As a door controller does it: a card or the exit button frees the lock for a
// few seconds; a door not opened in time, or closed again, is locked at once. A
// door opened without a release is "forced" and stays in alarm until it is reset
// at the panel; one that stands open too long is "held open" until it closes.
const DS_CARD = {unk:["card not known", "Unknown card"], exp:["card expired", "Expired card"], time:["card outside its hours", "Card outside its hours"], apb:["card already inside (anti-passback)", ""], lock:["lockdown, no card is accepted", ""]};
function _dsNode(F, id){ return F.W && F.W.N["I:" + id] || null; }
function dsSt(S, it){ const F = S.sm.f, R = F.R; return R && R.st["I:" + it.id] || ""; }
function _dsDead(s){ return s === "off" || s === "fail" || s === "boot"; }
function dsPowered(S, D){ const L = D.set ? [D.set] : D.x1; return !L.length || !L.every(it => _dsDead(dsSt(S, it))); }
function dsSafe(D){ return /mag/i.test(D.lock || ""); }      // a maglock lets go without power, a strike stays shut
function dsNote(S, D, t, c){ dsSay(S, `${D.nm}: ${t}`, c); dsLog(S, "ac:" + (D.ctl || ""), `${D.nm}: ${t}`, c); }
function dsLocked(S, D){ if(!D.lock) return false; if(D.f.wire || !dsPowered(S, D)) return !dsSafe(D); return !D.rel && !(Date.now() < (D.unl || 0)); }
// k: "ok" a good card, "rex" the exit button, "icom" the intercom, else why it is refused
function dsCard(S, D, k){
  const c = dsCtl(S, D), now = Date.now(), card = k !== "rex" && k !== "icom", no = t => { D.no = now + 1800; dsNote(S, D, t, "bad"); _dsBeep(S, "no"); dsPaint(S); return false; };
  if(!dsPowered(S, D)){ dsNote(S, D, `the reader has no power${D.lock ? dsSafe(D) ? ", and the magnetic lock has let the door go" : `. The ${D.lock.toLowerCase()} stays locked` : ""}`, "warn"); return false; }
  if(card && D.f.rdr){ dsNote(S, D, "the reader is offline and does not answer", "warn"); return false; } const out = k === "out"; if(out) k = "ok";
  if(card){ if(k === "ok" && c.down) k = "lock"; if(k === "ok" && c.apb && D.two){ if(!out && c.inn.has(D.id)) k = "apb"; else if(out) c.inn.delete(D.id); else c.inn.add(D.id); } if(k !== "ok") return no(`${DS_CARD[k][0]}, refused`); }
  const m = D.mt && D.mt.D; if(m && (m.q > 0 || m.to > 0)) return no(`refused by the mantrap, ${m.nm} is still open`);
  if(D.lock) D.unl = now + c.rel * 1000; D.yes = now + (D.lock ? c.rel * 1000 : 1500); dsNote(S, D, `${card ? "card accepted" : k === "rex" ? "exit button pressed" : "opened from the intercom"}${D.f.wire ? ", but the lock does not answer (its cable is cut)" : D.rel ? `, but the door is free anyway: ${D.rel === "glass" ? "the break glass is pressed" : D.rel === "fire" ? "there is a fire alarm" : "it was set free from the panel"}` : D.lock ? `, the lock is free for ${c.rel} seconds` : ""}`, "ok"); _dsBeep(S, "yes"); if(D.lock) setTimeout(() => _dsBeep(S, "clack"), 180); dsPaint(S); return true;
}
function dsBreak(S, D){ if(D.rel === "glass"){ D.rel = ""; dsNote(S, D, "break glass reset with its key", "ok"); if(D.to > 0 && !D.hold) dsMove(S, D, 0); } else { D.rel = "glass"; dsNote(S, D, "break glass pressed, the power of the lock is cut and the door is free", "bad"); _dsBeep(S, "no"); } dsPaint(S); dsCardUp(S); }
function dsForce(S, D){ if(!D.L.length || D.to > 0) return; const lk = dsLocked(S, D); if(lk){ if(D.f.dc) dsNote(S, D, "opened by force, but its contact is broken and nobody is told", "warn"); else { D.forced = true; dsNote(S, D, "forced open, alarm", "bad"); } } _dsBeep(S, "clack"); dsMove(S, D, 1); }
function dsDoor(S, D){
  if(D.to > 0){ D.hold = false; return dsMove(S, D, 0); }
  if(dsLocked(S, D)){ D.no = Date.now() + 1200; dsSay(S, `${D.nm}: locked. Use a card at the reader${D.set && dwDoorOpts(D.set).rex !== false || D.x1.some(i => i.k === "acs_rex") ? " or the exit button" : ""}`, "warn"); _dsBeep(S, "clack"); dsPaint(S); const it = D.set || D.x1[0], p = it && dvOf(S, it.id, dsW(S).k); if(p) dvCard(it.id, p.k); return; }
  dsMove(S, D, 1); if(D.acs) dsNote(S, D, "opened"); else dsSay(S, `${D.nm}: opened`);
}
// Walking against a closed door that is not locked pushes it open
function dsPush(S){ const W = dsW(S), k = n => W.key.has(n) ? 1 : 0, f = k("f") - k("b") + (W.jy || 0); if(Math.abs(f) < 0.2) return; const c = Math.cos(W.a) * Math.sign(f), s = Math.sin(W.a) * Math.sign(f); S.sm.f.doors.forEach(D => { if(!D.shut || D.to > 0) return; const q = _dwWkSegD(W.x, W.y, D.seg), x = q[0], y = q[1], l = Math.hypot(x, y); if(l < 0.5 && (D.x - W.x) * c + (D.y - W.y) * s > 0 && !dsLocked(S, D)) dsDoor(S, D); }); }
// Walking by itself (a tour, or to a touched place), the walker opens the doors on the way
function dsAhead(S){
  const M = S.sm, W = dsW(S), F = M && M.f; if(!F) return; const L = [...F.doors.values()].filter(D => D.shut && D.to < 1 && Math.hypot(D.x - W.x, D.y - W.y) < 2.6); if(!L.length) return; const P = [[W.x, W.y]];
  if(W.tour && W.F) for(let i = 1; i < 8; i++){ const q = dwWkAt(W.F, W.ft + i * 0.25); P.push([q.x, q.y]); } else if(W.go){ const s = _dvEase(Math.min(1, W.go.t / W.go.T)) * W.go.len; for(let i = 1; i < 8; i++) P.push(_dvAlong(W.go, Math.min(W.go.len, s + i * 0.3))); } else return;
  L.forEach(D => { for(let i = 1; i < P.length; i++) if(_dsCross(P[i - 1], P[i], D.a, D.b)){ if(!W.tour && dsLocked(S, D) && !dsCard(S, D, dsCtl(S, D).apb ? "rex" : "ok")){ W.go = null; return; } return dsMove(S, D, 1); } });
}
function _dsCross(p, q, a, b){ const s = (u, v, w) => (v[0] - u[0]) * (w[1] - u[1]) - (v[1] - u[1]) * (w[0] - u[0]); return s(p, q, a) * s(p, q, b) <= 0 && s(a, b, p) * s(a, b, q) <= 0 && Math.hypot(q[0] - p[0], q[1] - p[1]) > 1e-6; }
const _dsStep0 = _dwWkStep; _dwWkStep = function(S, dt){ if(S.sm && S.sm.f){ if(dsW(S).tour || dsW(S).go) dsAhead(S); else dsPush(S); } return _dsStep0(S, dt); };
function _dsParts(S, it, re){ return (S.sm.f.mv.get(it.id) || []).filter(t => re.test(t.k)); }
async function dsPass(S, it, ok){      // turnstile
  const M = S.sm, nm = it.tag || "Turnstile"; if(M.busy.has(it.id)) return; if(_dsDead(dsSt(S, it))) return dsSay(S, `${nm}: no power`, "warn"); if(!ok){ _dsBeep(S, "no"); return dsSay(S, `${nm}: card refused, the way stays shut`, "bad"); }
  M.busy.add(it.id); _dsBeep(S, "yes"); dsSay(S, `${nm}: card accepted, one person may pass`, "ok"); const g = M.gen, L = _dsParts(S, it, /arm|rot|wing/), w = L.some(t => /wing/.test(t.k));
  await dsAnim(S, w ? 0.6 : 1.2, q => L.forEach(t => dsPart(t, w ? q : q % 1))); if(w && await dsWait(S, 2200)) await dsAnim(S, 0.6, q => L.forEach(t => dsPart(t, 1 - q))); M.busy.delete(it.id); if(_dsLive(S, M) && M.gen === g) dsSay(S, `${nm}: shut again after one person`);
}
function dsRkDoor(S, it){ const M = S.sm, L = _dsParts(S, it, /rkd/), up = !M.up.has(it.id); if(M.busy.has(it.id) || !L.length) return; M.busy.add(it.id); if(up) M.up.add(it.id); else M.up.delete(it.id); _dsBeep(S, "clack"); dsSay(S, `${it.tag || "Rack"}: door ${up ? "open" : "closed"}`); dsAnim(S, 0.9, q => L.forEach(t => dsPart(t, _dvEase(up ? q : 1 - q)))).then(() => { M.busy.delete(it.id); dsCardUp(S); }); }
async function dsBoom(S, it, up){
  const M = S.sm, L = _dsParts(S, it, /boom/), nm = it.tag || "Barrier"; if(M.busy.has(it.id) || !!M.up.has(it.id) === up) return; if(_dsDead(dsSt(S, it))) return dsSay(S, `${nm}: no power, the boom is moved by hand`, "warn"); M.busy.add(it.id); _dsBeep(S, "yes"); dsSay(S, up ? `${nm}: opening for a vehicle` : `${nm}: closing`, up ? "ok" : ""); await dsAnim(S, 2, q => L.forEach(t => dsPart(t, _dvEase(up ? q : 1 - q)))); M.busy.delete(it.id); if(up) M.up.add(it.id); else M.up.delete(it.id); dsCardUp(S);
}
// The mantrap: the outer door, one person inside, then the inner door. Never both.
async function dsTrap(S, it, two){
  const M = S.sm, F = M.f, o = dwMtOpts(it), A = F.sets.get(o.da), B = F.sets.get(o.db), nm = it.tag || "Mantrap", own = s => _dsParts(S, it, s > 0 ? /trap1$/ : /trap-1$/); if(M.busy.has(it.id)) return; if(_dsDead(dsSt(S, it))) return dsSay(S, `${nm}: no power, its doors are ${o.ps === "safe" ? "free" : "locked"}`, "warn"); M.busy.add(it.id);
  const door = (s, open) => { const D = s > 0 ? A : B, L = own(s), w = []; if(A && B && D){ if(open) D.unl = Date.now() + 4000; dsMove(S, D, open ? 1 : 0); } if(L.length) w.push(dsAnim(S, 0.8, q => L.forEach(t => dsPart(t, open ? q : 1 - q)))); else w.push(dsWait(S, 1100)); return Promise.all(w); }, a = A ? A.nm : "Outer door", b = B ? B.nm : "Inner door";
  try{
    if([A, B].some(D => D && D.to > 0)){ [A, B].forEach(D => D && dsMove(S, D, 0)); if(!await dsWait(S, 1400)) return; } _dsBeep(S, "yes"); dsSay(S, `${nm}: ${a} opens, ${b} is held locked`, "ok"); await door(1, true); if(!await dsWait(S, 1800)) return; await door(1, false); if(!await dsWait(S, 500)) return;
    if(two && o.atg !== "none"){ dsSay(S, `${nm}: two people found inside. ${b} stays locked, ${a} opens for the way out, the guard is called`, "bad"); _dsBeep(S, "no"); await door(1, true); if(!await dsWait(S, 2500)) return; await door(1, false); return; }
    dsSay(S, `${nm}: ${a} is locked${o.atg !== "none" ? ", one person inside" : two ? ", there is no sensor to count two people" : ""}. Now ${b} opens`, "ok"); _dsBeep(S, "yes"); await door(-1, true); if(!await dsWait(S, 1800)) return; await door(-1, false); dsSay(S, `${nm}: both doors closed and locked`);
  } finally { M.busy.delete(it.id); }
}

// ── The small lights ────────────────────────────────────────────────────────
let _dsLed = () => {};      // v363: the light of a device that is not in a rack (99)
function dsLeds(S, F){
  const M = S.sm, T = THREE, L = F.led = [], W = F.W, o = F.off, rot = it => (Number((F.d.items.find(x => x.id === it) || {}).a) || 0) * Math.PI / 180, idx = new Map((F.d.items || []).map(it => [it.id, it])), use = new Map(), put = (x, y, z, a, s, r) => L.push(Object.assign({x, y, z, a, s}, r));
  if(M.I){ S.scene.remove(M.I); M.I.geometry.dispose(); M.I.material.dispose(); M.I.dispose(); M.I = null; }
  const RM = W && W.M; if(RM) RM.items.forEach(it => { let q = null; try{ q = dwRkDevSw(RM, it); }catch(e){} if(q && q.sw && q.port !== "") use.set(q.sw.key + "|" + q.port, "I:" + it.id); });
  const eq = new Map(); F.T.forEach(t => {
    if(t.t !== "led") return; const it = idx.get(t.it); if(typeof t.ds[0] === "string"){ const c = it && _dsMid(t); if(c){ t.hid = false; dsHide(t, true); _dsLed(S, it, t.ds, [c[0] + o[0], c[1] + o[1], c[2] + o[2]], rot(t.it), put); } return; } const q = it && ((it.p || {}).eq || [])[t.ds[0]], c = _dsMid(t); if(!q || !c) return; const E = RM && RM.eqs[it.id + ":" + (q.id || "#" + t.ds[0])], n = E ? "Q:" + E.key : "", a = rot(t.it), x = c[0] + o[0], y = c[1] + o[1], z = c[2] + o[2]; if(t.ds[1] === -1){ t.hid = false; dsHide(t, true); return put(x, y, z, a, [0.004, 0.0055, 0.0055], {r:"eq", n}); }      // v375: only the light of the unit itself; the front of a switch stays
    let U = eq.get(n); if(!U){ const ids = E ? dwRkPortIds(E.q) : [], used = E ? dwRkUsedPorts(RM, E) : new Set(); eq.set(n, U = {ids, used}); } const np = t.ds[2], at = t.ds[1] === -3 && t.ds[4]; (at ? at.map((_, i) => i) : [t.ds[1]]).forEach(i => { const w = at ? at[i][0] : 0, v = at ? at[i][1] : 0, b = U.ids.slice(Math.floor(i * U.ids.length / np), Math.max(Math.floor(i * U.ids.length / np) + 1, Math.floor((i + 1) * U.ids.length / np))).filter(p => U.used.has(p) || use.has(n + "|" + p)); if(b.length) put(x - Math.sin(a) * w, y + Math.cos(a) * w, z + v + 0.009, a, [0.007, at ? t.ds[5] : 0.01, at ? 0.0032 : 0.005], {r:"pt", n, pt:b[0], to:use.get(n + "|" + b[0]) || "", sd:L.length * 7.31}); });
  });
  F.parts.forEach(p => { const f = (d, dy, dz, s, r) => put(p.x + Math.cos(p.a) * d - Math.sin(p.a) * dy, p.y + Math.sin(p.a) * d + Math.cos(p.a) * dy, p.z + dz + o[2], p.a, s, Object.assign({D:p.D, it:p.it}, r)); if(p.k === "acs_reader") f(0.011, 0, 0.043, [0.004, 0.054, 0.008], {r:"rd"}); else if(p.k === "acs_bio") f(0.02, 0, 0.079, [0.004, 0.05, 0.006], {r:"rd"}); else if(p.k === "acs_lock") f(0.045, -0.09, 0.004, [0.006, 0.014, 0.014], {r:"lk"}); });
  if(!L.length) return; const I = M.I = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), new T.MeshBasicMaterial({color:0xffffff, toneMapped:false}), L.length), m = new T.Matrix4(), q = new T.Quaternion(), up = new T.Vector3(0, 0, 1), c = new T.Color(0); I.frustumCulled = false; I.castShadow = I.receiveShadow = false;
  L.forEach((l, i) => { m.compose(new T.Vector3(l.x, l.y, l.z), q.setFromAxisAngle(up, l.a), new T.Vector3(...l.s)); I.setMatrixAt(i, m); I.setColorAt(i, c); l.c = ""; }); S.scene.add(I);
}
function _dsCol(S, l, now){
  const F = S.sm.f, st = F.R ? F.R.st : {}, s = st[l.n]; if(l.r === "eq") return s === "boot" ? (now % 700 < 350 ? DS_C.warn : DS_C.dim) : _dsDead(s) ? DS_C.off : s === "batt" ? DS_C.warn : s === "cut" ? (now % 1000 < 500 ? DS_C.warn : DS_C.dim) : DS_C.ok;
  if(l.r === "pt"){ if(_dsDead(s) || S.sm.pd.has(l.n + "|" + l.pt) || (l.to && _dsDead(st[l.to]))) return DS_C.off; if(S.sm.trace && l.to === S.sm.trace) return now % 500 < 250 ? "#FFFFFF" : DS_C.idle; if(_dvCalm()) return DS_C.ok; const v = Math.sin(now * 0.0021 + l.sd) + Math.sin(now * 0.0057 + l.sd * 3.7) + Math.sin(now * 0.011 + l.sd * 1.9); return v > 0.25 ? DS_C.ok : "#1E6B3F"; }
  const D = l.D; if(l.r === "rd"){ if(_dsDead(st["I:" + l.it.id])) return DS_C.off; if(!D) return DS_C.idle; const c = dsCtl(S, D); if(c.lamp > now) return [DS_C.bad, DS_C.ok, DS_C.idle][Math.floor(now / 400) % 3]; if(D.f.rdr) return DS_C.off; if(D.forced) return now % 500 < 250 ? DS_C.bad : DS_C.dim; if(c.down) return DS_C.bad; if(D.no > now) return now % 400 < 220 ? DS_C.bad : DS_C.dim; if(D.yes > now || (D.rel && D.rel !== "power")) return DS_C.ok; if(D.al) return now % 700 < 350 ? DS_C.bad : DS_C.dim; return DS_C.idle; }
  if(l.r === "lk"){ if(D && !dsPowered(S, D)) return DS_C.off; return D && dsLocked(S, D) ? DS_C.bad : DS_C.ok; } return DS_C.off;
}
const _dsRgb = {};
function dsPaint(S){
  const M = S.sm, F = M && M.f, W = dsW(S), I = M && M.I; if(!I || !F) return; const now = Date.now(), c = Math.cos(W.a), s = Math.sin(W.a), e = W.out && S.cam ? S.cam.position : null; let any = false, see = false;
  F.led.forEach((l, i) => { const x = l.x - (e ? e.x : W.x), y = l.y - (e ? e.y : W.y), z = e ? l.z - e.z : 0, near = x * x + y * y + z * z < DS_NEAR * DS_NEAR; if(l.r === "pt" && l.c && !near && l.v === M.ver) return; const h = _dsCol(S, l, now); l.v = M.ver; if(h === l.c) return; l.c = h; const C = _dsRgb[h] || (_dsRgb[h] = S.lite ? new THREE.Color(h) : new THREE.Color(h).convertSRGBToLinear()); I.setColorAt(i, C); any = true; if(near && (e || x * c + y * s > -0.3)) see = true; }); if(any){ I.instanceColor.needsUpdate = true; if(see && !W.raf && !M.raf) _dw3Need(); }
}

// ── The way of a cable to its switch ────────────────────────────────────────
// v375: the cables of a device, in a building also those that come to it from another floor. f: the floor a cable is drawn on, g: the one it goes to
function _dsCabs(S, it){ const d = S.sm.f.d, B = S.bl ? S.bl.F : [d], G = _dsLoop(S, it), to = c => c.xf && c.xf.d ? B.find(q => q.id === c.xf.d) : null; if(G) return G.legs.concat(G.sp).map(l => ({c:l.c, f:d, g:to(l.c)})); const L = []; B.forEach(f => (f.cables || []).forEach(c => { if((DW_CABLES[c.t] || {}).pw || (c.pts || []).length < 4) return; const x = c.xf || {}; if(f === d ? c.from === it.id || c.to === it.id : x.d === d.id && x.it === it.id) L.push({c, f, g:to(c)}); })); return L; }
// The pieces of a cable (133 dwCkPath) as light lines, a metre at a time: a long one with an end behind the eye was not drawn
function dsCabSeg(Q, seg){ Q.forEach(R => R.forEach((q, i) => { if(!i) return; const o = R[i - 1], n = Math.max(1, Math.ceil(Math.hypot(q[0] - o[0], q[1] - o[1], q[2] - o[2]))), at = k => new THREE.Vector3(...q.map((e, j) => o[j] + (e - o[j]) * k / n)); for(let k = 0; k < n; k++) seg.push(at(k), at(k + 1)); })); }
// The light on them (v375): a line alone is one point wide on every screen and can hardly be seen on a phone, so there is a strip 18 mm thick on it. Near by it covers the cable, far away the line still shows
function dsCabLit(S, seg, col){
  _dvLine(S, seg, col, "sim"); const T = THREE, r = 0.009, V = [], I = [], u = new T.Vector3(), a = new T.Vector3(), b = new T.Vector3();
  for(let i = 0; i + 1 < seg.length; i += 2){ const p = seg[i], q = seg[i + 1]; if(u.subVectors(q, p).lengthSq() < 1e-8) continue; u.normalize(); a.set(Math.abs(u.z) > 0.9 ? 1 : 0, 0, Math.abs(u.z) > 0.9 ? 0 : 1).cross(u).normalize().multiplyScalar(r); b.crossVectors(u, a); const n = V.length / 3;
    [p, q].forEach(e => [[1, 0], [0, 1], [-1, 0], [0, -1]].forEach(([s, t]) => V.push(e.x + a.x * s + b.x * t, e.y + a.y * s + b.y * t, e.z + a.z * s + b.z * t))); for(let j = 0; j < 4; j++){ const k = (j + 1) % 4; I.push(n + j, n + k, n + 4 + j, n + k, n + 4 + k, n + 4 + j); } }
  if(!I.length) return; const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(V, 3)); g.setIndex(I); const m = new T.Mesh(g, new T.MeshBasicMaterial({color:col, depthTest:false, depthWrite:false, transparent:true, toneMapped:false, fog:false, side:T.DoubleSide})); m.renderOrder = 19; m.name = "sim"; m.raycast = () => {}; _dvOver(S).add(m);
}
// The loop, or the line, of the fire alarm panel on which a device is (134)
function _dsLoop(S, it){ return /^fa_/.test(it.k) && it.k !== "fa_panel" && typeof dwFlModel === "function" ? dwFlModel(S.sm.f.d).L.find(g => g.D.includes(it.id) || g.sp.some(q => q.b === it.id)) || null : null; }
function dsTrace(S, it){
  const M = S.sm, F = M.f, d = F.d, X = F.X, T = THREE, id = "I:" + it.id; _dvWipe(S, "sim"); if(M.trace === id){ M.trace = ""; dsSay(S, ""); dsCardUp(S); return; } M.trace = id; const seg = [], z0 = dsW(S).z, up = z0 + Math.min(2.7, (dsW(S).room && dsW(S).room.top || 3) - 0.15), L = _dsCabs(S, it), B = S.bl ? S.bl.F : [d], v = (x, y, z) => new T.Vector3(x, y, z);
  let way = null; try{ way = dwCwLay(d); }catch(e){} const G = _dsLoop(S, it); (G ? L : L.slice(0, 6)).forEach(({c, f, g}) => { const on = (e, q) => q && typeof dwCkPath === "function" && dwCkPath(S, e, B.indexOf(q)) || [], Q = on(c.id, f).concat(on(c.id + "~" + f.id, g)); if(Q.length) return dsCabSeg(Q, seg);      // v375: on the cable itself, along the ceiling and down the wall
    if(f !== d) return; const w = way && way.get(c), P = w ? w.P.flat() : c.pts, n = P.length; for(let i = 0; i + 3 < n; i += 2) seg.push(v(X.X(P[i]), X.Y(P[i + 1]), up), v(X.X(P[i + 2]), X.Y(P[i + 3]), up)); [[c.from, 0], [c.to, n - 2]].forEach(([e, i]) => { const q = e && dvOf(S, e, dsW(S).k), a = v(X.X(P[i]), X.Y(P[i + 1]), up); seg.push(a, q ? v(q.b.x, q.b.y, Math.min(up, q.b.z + (q.h.z > 0.6 ? q.h.z : 0))) : v(a.x, a.y, z0 + 0.3)); }); });
  if(seg.length) dsCabLit(S, seg, 0x00B7FF); let q = null; try{ q = dwRkDevSw(F.W.M, it); }catch(e){} const nm = it.tag || dwKind(it.k).lb, l = L[0], o = l && [[l.c.from, l.f], [l.c.to, l.f], [l.c.xf && l.c.xf.it, l.g]].map(([e, f]) => e && f && !(f === d && e === it.id) ? {i:(f.items || []).find(x => x.id === e), f} : null).find(q => q && q.i);
  if(!seg.length && !(q && q.name)) M.trace = ""; dsSay(S, G ? `${nm} is on ${G.n ? "" : "a "}${G.closed ? "loop" : "line"}${G.n ? " " + G.n : ""}${dwFlAdr(it, d) ? `, address ${dwFlAdr(it, d)}` : ""}. ${G.D.length} device${G.D.length === 1 ? "" : "s"} on it, ${G.pn ? `from ${G.pn.it.tag || "the panel"}${G.closed ? " and back" : ""}` : "no panel at its end"}` : q && q.name ? `${nm} is on ${q.name}${q.port !== "" ? `, port ${q.port}. Its light flashes white` : ""}${seg.length ? "" : ". Its cable is not drawn"}` : o ? `${nm}: the cable goes to ${o.i.tag || dwKind(o.i.k).lb}${o.f === d ? "" : ` on ${o.f.bld && o.f.bld.lb || "another floor"}`}. No switch port is set in the drawing` : seg.length ? `${nm}: its cable is shown` : `${nm}: no cable and no switch port are drawn`, q && q.name || seg.length ? "ok" : "warn"); dsCardUp(S); _dw3Need();
}

// ── What a device can do: the buttons of its card ───────────────────────────
const DS_ST = {ok:["Working", DS_C.ok], batt:["On battery", DS_C.warn], off:["No power", "#8A939C"], fail:["Switched off", "#8A939C"], cut:["No network", DS_C.warn], rec:["Works, but is not recorded", DS_C.warn], unk:["Working. Its power supply is not on the drawing", DS_C.ok], boot:["Starting", DS_C.warn], part:["Some of it is off", DS_C.warn]};
// v361: the state of a door in one sentence that also says why, and what ends it
function dsWhy(S, D){
  const m = dsSafe(D), left = Math.ceil(((D.unl || 0) - Date.now()) / 1000), w = {glass:"the break glass is pressed. It stays so until the break glass is reset", fire:"the fire alarm lets everybody out", ctrl:"it was set free from the panel of its controller"}[D.rel], o = D.to ? "Open" : "Closed";
  if(!D.lock) return [`${o}. It has no electric lock`, D.to ? DS_C.warn : DS_C.ok]; if(!dsPowered(S, D)) return [`${o}. ${m ? "Not locked: the magnetic lock has no power" : "Locked: this lock stays shut without power"}`, m ? DS_C.warn : DS_C.bad];
  if(D.f.wire) return [`${o}. ${m ? "Not locked: the cable of the lock is cut" : "Locked: the cable of the lock is cut, no card opens it"}`, m ? DS_C.warn : DS_C.bad]; if(w) return [`${o} and not locked: ${w}`, DS_C.warn];
  if(D.to) return [D.hold ? "Open: you hold it open. Touch \"Let it close\" to end that" : "Open. It closes and locks by itself behind you", DS_C.warn]; return dsLocked(S, D) ? ["Closed and locked. A good card or the exit button opens it", DS_C.bad] : [`Not locked for ${left > 0 ? `${left} more second${left === 1 ? "" : "s"}` : "a moment"}: go through now`, DS_C.ok];
}
function dsActs(S, p){
  const M = S.sm, F = M.f, it = p.it, k = it.k, K = dwKind(k), D = F.sets.get(it.id), B = [], L = [], pn = dsPnOf(S, "I:" + it.id), n = _dsNode(F, it.id), st = dsSt(S, it), b = (t, a, x, on) => B.push([t, a, x == null ? "" : x, on]), hd = t => B.push([t, "#", ""]); if(p.k !== dsW(S).k) return null;
  if(pn){ const al = pn().al; if(st && k !== "dc_epo") L.push([(DS_ST[st] || DS_ST.ok)[0], (DS_ST[st] || DS_ST.ok)[1]]); al.slice(0, 3).forEach(a => L.push([a[0], a[1] === "bad" ? DS_C.bad : DS_C.warn])); return {B:[["Open its panel", "panel", "I:" + it.id, 1], ...(n && k !== "dc_epo" ? [[M.trace === "I:" + it.id ? "Hide its cable" : "Show its cable", "trace", ""]] : [])], L}; }
  if(st && !/^acs_(rex|bg|dc|lock)$/.test(k) && !(D && st === "unk")){ const q = DS_ST[st] || DS_ST.ok, w = F.R.why[n.id]; L.push([q[0] + (w ? ` \u00B7 ${w}` : ""), q[1]]); }
  if(D){
    const lk = dsLocked(S, D); L.push(dsWhy(S, D)); if(D.forced) L.push(["Alarm: door forced", DS_C.bad]); if(D.al) L.push(["Alarm: held open too long", DS_C.bad]); const o = D.set ? dwDoorOpts(D.set) : {}, has = r => D.x1.some(i => r.test(i.k));
    if(k !== "acs_rex" && k !== "acs_bg" && k !== "acs_icom" && (o.rOut || o.rIn || has(/reader|bio/))){ const f = o.bio || k === "acs_bio"; hd("At the reader, try"); b(f ? "Known finger" : "Good card", "card", "ok", 1); if(D.two && dsCtl(S, D).apb) b("Good card, way out", "card", "out"); b(f ? "Unknown finger" : "Unknown card", "card", "unk"); if(!f){ b("Expired card", "card", "exp"); b("Card outside its hours", "card", "time"); } } if(o.rex || o.bg || /^acs_(rex|bg)$/.test(k) || (D.set && has(/rex|bg/))) hd("Inside, by the door"); if(o.rex || k === "acs_rex" || (D.set && has(/rex/))) b("Exit button", "rex", "", k === "acs_rex"); if(o.bg || k === "acs_bg" || has(/bg/)) b(D.rel === "glass" ? "Reset the break glass, lock again" : "Press the break glass", "bg", "", D.rel === "glass"); if(D.L.length){ hd("The door"); b(D.to ? "Close the door" : "Open the door", "door"); if(D.to && D.acs) b(D.hold ? "Let it close" : "Hold it open", "hold"); if(!D.to && lk) b("Force it open", "force"); } if(D.mt) b("Try the mantrap", "trap2", D.mt.it.id); if(D.ctl && !D.L.length) hd("More"); if(D.ctl) b("Panel of its controller", "panel", "I:" + D.ctl);
  } else if(/^acs_(reader|bio|lock|rex|bg|dc)$/.test(k)) L.push(["No door is drawn within 2 m of it", "#8A939C"]);
  if(F.mv.get(it.id) && F.mv.get(it.id).some(t => t.k === "rkd")) b(M.up.has(it.id) ? "Close its door" : "Open its door", "rkd", "", 1);
  if(k === "acs_icom"){ b("Ring", "ring", "", 1); if(D) b("Answer and open", "answer"); }
  if(k === "acs_turn"){ b("Valid card", "pass", 1, 1); b("Wrong card", "pass", 0); } if(k === "acs_barrier") b(M.up.has(it.id) ? "Close the barrier" : "Open the barrier", "boom", "", 1); if(k === "acs_mantrap"){ b("One person", "trap", 0, 1); b("Two people on one card", "trap", 1); }
  if(k === "net_tel") b("Ring", "ring", "", 1);
  if(K.rack && F.W){ const E = F.W.M.eqList.filter(e => e.rack === it && F.W.N["Q:" + e.key]); if(E.length) { L.push(["Touch a unit: a switch or UPS opens its panel, others go off or on", "", E.map(e => [e.name, "Q:" + e.key, (DS_ST[F.R.st["Q:" + e.key]] || DS_ST.ok)[1]])]); } else L.push(["No equipment is drawn in this rack", DS_C.warn]); }
  if(n && k !== "acs_door" && !/^acs_(rex|bg|dc|lock)$/.test(k) && !n.free) b(M.fail.has(n.id) ? "Switch it on" : "Switch it off", "fail", n.id); const G = _dsLoop(S, it); if((/^net_/.test(k) || K.cam || dwRkNeedsPort(it) || G || /^fa_/.test(k) && k !== "fa_panel" && _dsCabs(S, it).length) && !K.rack) b(`${M.trace === "I:" + it.id ? "Hide" : "Show"} its ${G && G.closed ? "loop" : "cable"}`, "trace");
  return B.length || L.length ? {B, L} : null;
}
function dsCardUp(S){
  const V = dvS(S), c = V.card, el = document.getElementById("dvCard"), p = c && el && S.sm && dsW(S) && dvOf(S, c.id, c.k); if(!p) return; let x = null; try{ x = dsActs(S, p); }catch(e){ console.warn("sim card", e); } let h = el.querySelector(".v3-sim"); if(!x){ if(h) h.remove(); return; } if(!h){ h = document.createElement("div"); h.className = "v3-sim"; const at = el.querySelector("#dvEyeBox"); el.insertBefore(h, at || null); }
  const y = h.scrollTop; h.innerHTML = `<b class="v3-sh">Simulation</b>${x.L.map(([t, c, u]) => `<div class="v3-sl">${c ? `<i style="background:${c}"></i>` : ""}<span>${_dwEsc(t)}</span></div>${u ? `<div class="v3-su">${u.map(q => `<button type="button" onclick="dsDo('unit',${jsArg(q[1])})"><i style="background:${q[2]}"></i>${_dwEsc(q[0])}</button>`).join("")}</div>` : ""}`).join("")}<div class="dwx-btns">${x.B.map(q => q[1] === "#" ? `<span class="v3-gh">${_dwEsc(q[0])}</span>` : `<button type="button" class="btn btn-sm ${q[3] ? "btn-primary" : "btn-secondary"}" onclick="dsDo(${jsArg(q[1])},${jsArg(String(q[2]))})">${_dwEsc(q[0])}</button>`).join("")}</div>`; h.scrollTop = y;
}
const _dsCard0 = window.dvCard; window.dvCard = function(id, k){ _dsCard0(id, k); const S = _dw3; if(S && S.sm && dsW(S)) dsCardUp(S); }; dvCard = window.dvCard;
window.dsDo = function(act, x){
  const S = _dw3, M = S && S.sm; if(!M || !M.f || !dsW(S) || dsW(S).mr) return; const F = M.f, c = dvS(S).card, it = c && (F.d.items || []).find(q => q.id === c.id), D = it && F.sets.get(it.id), on = x === "1"; M.ver++;
  if(act === "reset") dsReset(S); else if(act === "city") dsCity(S); else if(act === "dead") dsEmpty(S); else if(act === "panel"){ dsPnOpen(x); return; } else if(act === "snd"){ M.snd = !M.snd; _dw3Bar(); } else if(act === "doors") F.doors.forEach(q => { if(!q.acs || !dsLocked(S, q)) dsMove(S, q, on ? 1 : 0); });
  else if(act === "unit"){ if(dsPnOf(S, x)) return dsPnOpen(x); const n = F.W && F.W.N[x]; if(n) dsFail(S, x, n.name); } else if(act === "fail"){ const n = F.W && F.W.N[x]; if(n) dsFail(S, x, n.name); }
  else if(!it) return; else if(act === "card" && D) dsCard(S, D, x); else if(act === "rex" && D) dsCard(S, D, "rex"); else if(act === "force" && D) dsForce(S, D); else if(act === "rkd") dsRkDoor(S, it); else if(act === "bg" && D) dsBreak(S, D); else if(act === "door" && D) dsDoor(S, D); else if(act === "hold" && D) dsHold(S, D);
  else if(act === "pass") dsPass(S, it, on); else if(act === "boom") dsBoom(S, it, !M.up.has(it.id)); else if(act === "trap") dsTrap(S, it, on); else if(act === "trap2"){ const t = F.d.items.find(q => q.id === x); if(t) dsTrap(S, t, false); } else if(act === "trace") dsTrace(S, it);
  else if(act === "ring"){ if(_dsDead(dsSt(S, it))) dsSay(S, `${it.tag || dwKind(it.k).lb}: no power, it does not ring`, "warn"); else { dsSay(S, `${it.tag || dwKind(it.k).lb}: ringing`, "ok"); _dsBeep(S, "ring"); } } else if(act === "answer" && D) dsCard(S, D, "icom");
  dsPaint(S); dsCardUp(S);
};
function dsReset(S){
  const M = S.sm, W = dsW(S); M.gen++; M.ver++; M.an = []; ["fail", "cut", "epo", "busy", "up", "brk", "pd", "boot", "pw", "u", "x", "ac"].forEach(k => M[k].clear()); dsLog(S, "*", "Everything put back to normal", "ok"); M.city = M.dead = false; M.trace = ""; _dvWipe(S, "sim");
  M.F.forEach((F, k) => { F.mv.forEach(L => L.forEach(t => dsPart(t, 0))); F.doors.forEach(D => { Object.assign(D, {rel:"", hold:false, al:false, forced:false, f:{}, unl:0, no:0, yes:0, t1:0, q:D.acs ? 0 : D.start}); D.to = D.q; _dsPose(D); if(k === W.k) _dsBlock(S, D); }); }); dsRun(S); S.R.shadowMap.needsUpdate = true; dsSay(S, "Everything is back to normal", "ok"); _dw3Bar(); _dw3Need();
}

// ── The line on the screen, and the sounds ──────────────────────────────────
function dsSay(S, t, c){ const M = S.sm, L = ["dsEv", "dsPm"].map(i => document.getElementById(i)).filter(Boolean); if(!L.length || !M) return; clearTimeout(M.say); L.forEach(el => { el.textContent = t || ""; el.className = "v3-ev" + (c ? " " + c : ""); }); if(t) M.say = setTimeout(() => { if(_dsLive(S, M)) ["dsEv", "dsPm"].forEach(i => { const el = document.getElementById(i); if(el) el.textContent = ""; }); }, 5200 + t.length * 25); }
let _dsAc = null;
function _dsBeep(S, k){
  if(!S.sm || !S.sm.snd) return; try{ const A = _dsAc || (_dsAc = new (window.AudioContext || window.webkitAudioContext)()); if(A.state === "suspended") A.resume(); const t = A.currentTime + 0.01, tone = (f, a, l, v, ty) => { const o = A.createOscillator(), g = A.createGain(); o.type = ty || "sine"; o.frequency.value = f; g.gain.setValueAtTime(0, t + a); g.gain.linearRampToValueAtTime(v || 0.08, t + a + 0.008); g.gain.setValueAtTime(v || 0.08, t + a + l - 0.02); g.gain.linearRampToValueAtTime(0, t + a + l); o.connect(g).connect(A.destination); o.start(t + a); o.stop(t + a + l + 0.02); };
    if(k === "yes") tone(1760, 0, 0.16); else if(k === "no"){ [0, 0.2, 0.4].forEach(a => tone(420, a, 0.13, 0.07, "square")); } else if(k === "clack"){ tone(150, 0, 0.05, 0.12, "triangle"); tone(90, 0.03, 0.07, 0.12, "triangle"); } else if(k === "door"){ for(let i = 0; i < 6; i++) tone(i % 2 ? 2400 : 1900, i * 0.12, 0.12, 0.07, "square"); } else if(k === "buz") tone(2700, 0, 0.35, 0.05, "square"); else if(k === "ring"){ [0, 1.2].forEach(b => { for(let i = 0; i < 12; i++) tone(i % 2 ? 950 : 760, b + i * 0.05, 0.05, 0.06); }); } }catch(e){}
}

// ── Touch ───────────────────────────────────────────────────────────────────
// Where the ray meets a door's leaf as it stands now: the distance, or Infinity
function _dsRayDoor(S, D, R){
  const z0 = S.sm.f.off[2], o = R.ray.origin, d = R.ray.direction; let best = Infinity; const quad = (a, b, lo, hi) => { const ex = b[0] - a[0], ey = b[1] - a[1], l = Math.hypot(ex, ey) || 1, nx = -ey / l, ny = ex / l, w = d.x * nx + d.y * ny; if(Math.abs(w) < 1e-6) return; const t = ((a[0] - o.x) * nx + (a[1] - o.y) * ny) / w; if(!(t > 0.05) || t >= best) return; const s = ((o.x + d.x * t - a[0]) * ex + (o.y + d.y * t - a[1]) * ey) / l, z = o.z + d.z * t - z0; if(s >= -0.03 && s <= l + 0.03 && z >= lo && z <= hi) best = t; };
  const f = S.sm.f.off; D.L.forEach(t => { if(t.t === "leaf"){ const a = t.A(dsOpenAng(t) * D.q), x = t.x + f[0], y = t.y + f[1]; quad([x, y], [x + Math.cos(a) * t.len, y + Math.sin(a) * t.len], 0, D.ht); } else if(t.t === "roll") quad(D.a, D.b, (D.ht - 0.35) * D.q, D.ht + 0.3); else { quad(D.q < 0.5 ? D.a : [D.x, D.y], D.b, 0, D.ht); if(D.q >= 0.5){ quad([D.a[0] + (D.b[0] - D.a[0]) * 0.4, D.a[1] + (D.b[1] - D.a[1]) * 0.4], D.b, 0, D.ht); } } }); return best;
}
const _dsTap0 = dvTap; dvTap = window.dvTap = function(S, x, y){
  const M = S.sm, W = dsW(S), V = dvS(S); if(!M || !M.f || !W || V.ms || V.show || W.mr || W.tour) return _dsTap0(S, x, y); const R = dvRay(S, x, y), h = dvHit(S, x, y, R), far = (h ? h.d : Infinity) + 0.12, F = M.f, z = F.off[2], tan = _dvTan(S.cam.fov) * 2 / Math.max(1, S.cv.clientHeight) * 18, q = new THREE.Vector3(); let P = null, pd = Infinity, D = null, dd = far;
  F.parts.forEach(p => { q.set(p.x, p.y, p.z + z); const t = q.distanceTo(R.ray.origin); if(t > far + 0.1 || (t > 12 && !W.out)) return; const e = R.ray.distanceToPoint(q), r = Math.max(0.09, Math.min(W.out ? 1.2 : 0.3, tan * t)); if(e < r && e < pd){ pd = e; P = p; } }); if(!P) F.doors.forEach(o => { const t = _dsRayDoor(S, o, R); if(t < dd && (t < 14 || W.out)){ dd = t; D = o; } });
  const now = Date.now(); if((P || D) && M.tap && now - M.tap < 350) return; if(P){ M.tap = now; M.ver++; if(P.D && P.k === "acs_rex"){ dsCard(S, P.D, "rex"); return; } if(P.k === "acs_bg" && P.D){ dsBreak(S, P.D); return; } if(dvOf(S, P.it.id, W.k)) return dvCard(P.it.id, W.k); }
  if(D){ const p = dvPickAt(S, x, y, h); if(!p || p.it.k === "acs_door" || p.b.distanceTo(R.ray.origin) > dd){ M.tap = now; M.ver++; return dsDoor(S, D); } } return _dsTap0(S, x, y);
};

// ── In and out ──────────────────────────────────────────────────────────────
const _dsEnter0 = _dwWkEnter; _dwWkEnter = function(S, place){
  _dsEnter0(S, place); if(!S.R || S.headless || !dwRlOk()) return; const M = S.sm || (S.sm = dsState()); M.trace = ""; _dvWipe(S, "sim");
  try{ dsFloor(S); }catch(e){ console.warn("sim", e); M.f = null; } if(!M.iv) M.iv = setInterval(() => { if(_dsLive(S, M)) dsTick(S); else clearInterval(M.iv); }, 250);
};
const _dsOn0 = window.dwWalkOn; dwWalkOn = window.dwWalkOn = function(){
  _dsOn0(); const S = _dw3, el = document.getElementById("dwWk"); if(!S || !S.sm || !dsW(S) || !el || el.querySelector(".v3-si")) return; const b = document.createElement("div"); b.className = "v3-si"; b.innerHTML = `<span class="v3-sb">Simulation, not connected to real systems</span><span class="v3-ev" id="dsEv" role="status" aria-live="polite"></span>`; el.appendChild(b); const F = S.sm.f, n = F ? [...F.doors.values()].filter(D => D.acs).length : 0; dsSay(S, n ? `Touch a door, a card reader or a rack to try it. ${n} door${n === 1 ? " has" : "s have"} access control` : "Touch a door or a device to try it");
};
const _dsFree0 = _dwWkFree; _dwWkFree = function(S){ const M = S.sm; if(M && !S.smK){ dsPnShut(); clearInterval(M.iv); clearTimeout(M.say); if(M.raf) cancelAnimationFrame(M.raf); if(M.I){ S.scene.remove(M.I); M.I.geometry.dispose(); M.I.material.dispose(); M.I.dispose(); } _dvWipe(S, "sim"); S.sm = null; S.smT = null; } _dsFree0(S); };
const _dsMore0 = dvBarMore; dvBarMore = window.dvBarMore = function(S, put, btn, tx){
  _dsMore0(S, put, btn, tx); const M = S.sm, W = dsW(S); if(!W || !M || !M.f) return; const off = !!W.mr, b = (on, a, x, t) => put("sim", btn(on, `dsDo('${a}','${x}')`, t, {off})); b(M.city, "city", "", M.city ? "\u26A1 City power back" : "\u26A1 Cut city power"); if(M.city || M.cut.size) b(M.dead, "dead", "", M.dead ? "Charge the batteries" : "Empty the batteries"); b(false, "doors", "1", "Open the doors"); b(false, "doors", "0", "Close the doors"); b(!!M.snd, "snd", "", M.snd ? "\u{1F50A} Sound" : "\u{1F507} Sound"); b(false, "reset", "", "\u21BA Reset everything");
};
Object.assign(window, {dsFloor, dsMove, dsDoor, dsCard, dsLocked, dsActs, dsReset, dsPut, dsLeaf, dsPart, dsTrap, dsForce, _dsCross});
