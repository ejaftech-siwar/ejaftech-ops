// Girêk — ELV Drawings (v363) · smoke, heat and gas in the rooms, and what the systems share
// ════════════════════════════════════════════════════════════════════════════
//  v363 · THE AIR OF THE ROOMS (part 3 of 6, with 100)
//  1. dsSys: a system joins the walk here once: what it owns, its panel, what its
//     buttons do, its lights, its time. Parts 3 to 6 use it instead of wrapping
//     the functions of 96 and 97 again and again.
//  2. The air: each room has its smoke (% of light lost per metre), warmth and
//     gas (% of volume). It goes through open doors, and slowly through shut ones.
//     Under a ceiling the warmth over a fire follows Alpert (1972): the hot layer
//     is 16.9 Q^2/3 / H^5/3 above the room near the flame, 5.38 (Q/r)^2/3 / H away.
//  3. Smoke, flames, gas and the light of beacons that one sees: one mesh of
//     small soft squares, drawn once; none of it is there while all is quiet.
//  4. The sounds of sounders, near and far, and the live screens of panels.
//  A simulation: the numbers show how systems behave and prove no design.
// ════════════════════════════════════════════════════════════════════════════
const DS_SY = [];
// o: {key, init(S,F), tick(S,dt), run(S), own(S,id), st(S,o,id), pn(S,o,id), act(S,o,act,x,h), acts(S,p,r), do(S,act,x,it), buzz(S), reset(S), free(S), bar(S,b), sig(S)}
function dsSys(o){ DS_SY.push(o); return o; }
function _dyEach(k, f){ DS_SY.forEach(y => { if(!y[k]) return; try{ f(y); }catch(e){ if(!y.er || y.er !== k){ y.er = k; console.warn("sim " + y.key + " " + k, e); } } }); }
function dyOwn(S, id){ if(!S.sm || !S.sm.f || !id) return null; for(const y of DS_SY){ const o = y.own && y.own(S, id); if(o) return {y, o}; } return null; }
const _dyInit0 = dsInit; dsInit = window.dsInit = function(S, F){ _dyInit0(S, F); _dyEach("init", y => y.init(S, F)); F.lcdL = (F.d.items || []).filter(it => DS_SY.some(y => y.lcdK && y.lcdK.test(it.k))); };
const _dyRun0 = dsRun; dsRun = window.dsRun = function(S, still){ _dyRun0(S, still); if(S.sm && S.sm.f && S.sm.f.W) _dyEach("run", y => y.run(S)); };
const _dyTick0 = dsTick; dsTick = window.dsTick = function(S){ const M = S.sm, n = Date.now(), dt = Math.min(1, (n - (M && M.yat || n)) / 1000); _dyTick0(S); if(!M || !M.f || !dsW(S)) return; M.yat = n; if(dt > 0) _dyEach("tick", y => y.tick(S, dt)); };
const _dyOf0 = dsPnOf; dsPnOf = window.dsPnOf = function(S, id){ const q = dyOwn(S, id); return q && q.y.pn ? () => q.y.pn(S, q.o, id) : _dyOf0(S, id); };
const _dySt0 = dsPnSt; dsPnSt = window.dsPnSt = function(S, id){ const q = dyOwn(S, id); return q && q.y.pn ? (q.y.st ? q.y.st(S, q.o, id) : q.o) : _dySt0(S, id); };
const _dyPn0 = window.dsPn; dsPn = window.dsPn = function(act, x){
  const S = _dw3, M = S && S.sm, P = M && M.pn, q = P && M.f && dsW(S) ? dyOwn(S, P.id) : null; if(!q || !q.y.pn) return _dyPn0(act, x); const F = M.f, n = F.W && F.W.N[P.id], X = dsPnOf(S, P.id)(), o = dsPnSt(S, P.id); M.ver++;
  if(act === "tab"){ P.tab = x; const b = document.getElementById("dsPb"); if(b) b.scrollTop = 0; dsPnUp(S); return; } if(act === "q"){ P.q = x; dsPnUp(S); return; } if((act === "mains" || act === "pow") && n) return _dyPn0(act, x);
  const src = q.y.src ? q.y.src(S, q.o, P.id) : P.id, say = (t, c, quiet) => { dsLog(S, src, `${X.nm}: ${t}`, c); if(!quiet) dsSay(S, `${X.nm}: ${t}`, c); }, no = t => { _dsBeep(S, "no"); say(t, "warn"); };
  if(act === "sil"){ if(o) o.sil = _dsSig(X.al); say("buzzer silenced", "", true); } else if(act === "lamp"){ if(o) o.lamp = Date.now() + 3600; _dsBeep(S, "buz"); say("test of lights and buzzer", "", true); } else q.y.act(S, q.o, act, x, {say, no, src, P, nm:X.nm, now:Date.now(), dead:!!X.dead});
  dsPaint(S); dsPnUp(S);
};
const _dyActs0 = dsActs; dsActs = window.dsActs = function(S, p){ let r = _dyActs0(S, p); if(p.k !== dsW(S).k) return r; const q = r || {B:[], L:[]}; _dyEach("acts", y => y.acts(S, p, q)); return q.B.length || q.L.length ? q : r; };
const _dyDo0 = window.dsDo; dsDo = window.dsDo = function(act, x){
  const S = _dw3, M = S && S.sm, m = /^sy:(\w+):(.+)$/.exec(act); if(!m) return _dyDo0(act, x); if(!M || !M.f || !dsW(S) || dsW(S).mr) return; const y = DS_SY.find(q => q.key === m[1]), c = dvS(S).card, it = c && (M.f.d.items || []).find(q => q.id === c.id); M.ver++; if(y) y.do(S, m[2], x, it); dsPaint(S); dsCardUp(S); dsPnUp(S);
};
const _dyBuzz0 = dsBuzz; dsBuzz = window.dsBuzz = function(S){ let k = _dyBuzz0(S); if(!k) _dyEach("buzz", y => { if(!k) k = y.buzz(S) || ""; }); return k; };
const _dyRst0 = dsReset; dsReset = window.dsReset = function(S){ _dyEach("reset", y => y.reset(S)); _dyRst0(S); };
const _dyFree0 = _dwWkFree; _dwWkFree = function(S){ if(S.sm && !S.smK) _dyEach("free", y => y.free(S)); _dyFree0(S); };
const _dyBar0 = dvBarMore; dvBarMore = window.dvBarMore = function(S, put, btn, tx){ _dyBar0(S, put, btn, tx); const M = S.sm; if(dsW(S) && M && M.f) _dyEach("bar", y => (y.key !== "dr" || S.walk) && y.bar(S, (act, x, t, on) => put("sim", btn(!!on, `dsDo(${jsArg(act)},${jsArg(String(x))})`, t, {off:!!dsW(S).mr})))); };
// A small light of a device: the model says where it is (userData.ds = [role, number], 74), the system its colour
const DS_LZ = {dt:[0.007, 0.007, 0.004], bc:[0.02, 0.02, 0.028]};
_dsLed = (S, it, ds, c, a, put) => { const r = ds[3] || 0.003, L = {it, ds, r:"dy"}; L.f = now => { for(const y of DS_SY){ const q = y.led && y.led(S, it, ds, now); if(q) return q; } return _dsDead(dsSt(S, it)) ? DS_C.off : ds[2]; }; put(c[0], c[1], c[2], a, DS_LZ[ds[0]] || [0.005, r * 2, r * 2], L); };
const _dyCol0 = _dsCol; _dsCol = function(S, l, now){ return l.f ? l.f(now) : _dyCol0(S, l, now); };

// The supply of a panel with its own battery: o = {n: its place in what feeds what (64), or none, s: its state}
function dyDead(S, o){ if(o.n){ const q = S.sm.f.R && S.sm.f.R.st[o.n.id]; return q === "off" || q === "fail"; } return !!o.s.f.mains && (!!o.s.f.bat || o.s.chg <= 0); }
function dyMains(S, o){ return o.n ? !(S.sm.f.R && S.sm.f.R.st[o.n.id] === "batt") && !dyDead(S, o) : !o.s.f.mains; }
function dyCharge(S, o, dt, h){ const s = o.s, c = s.chg; if(!dyMains(S, o)) s.chg = Math.max(0, c - 100 * dt * DS_FAST / (h * 3600)); else if(!s.f.bat && c < 100) s.chg = Math.min(100, c + dt * 0.8); if((c > 0) !== (s.chg > 0) && o.n) dsRun(S); }
function dyBatt(o){ if(o.n) o.n.bt = () => !o.s.f.bat && o.s.chg > 0; }
const dyMainsT = (S, o) => (o.n ? _dsT("Mains lost", "mains", "", S.sm.cut.has(o.n.id)) : _dsT("Mains lost", "f", "mains", o.s.f.mains)) + _dsT("Battery disconnected", "f", "bat", o.s.f.bat);

// ── The rooms of a floor and their air ──────────────────────────────────────
const DA_T0 = 24, DA_TURB = 0.35;      // °C of a quiet room; m/s of air through an open door
function _daM(S){ const M = S.sm; return M.air || (M.air = {src:[], n:0, rm:new Map(), fan:new Map()}); }
function daInit(S, F){
  const X = F.X, W = dsW(S), A = _daM(S), L = F.rm = []; (W.R || []).forEach((r, i) => { const P = []; for(let j = 0; j < r.poly.length; j += 2) P.push(X.X(r.poly[j]), X.Y(r.poly[j + 1])); L.push(_daRoom(A, F.k + "|" + i, r.name, P, r.area, r.h > 1.8 ? r.h : 3, r)); });
  L.sort((a, b) => a.area - b.area); F.rm0 = _daRoom(A, F.k + "|~", "Outside the rooms", null, 400, 3, null); F.lk = [];
  const at = (x, y) => daRoomAt(S, x, y, F), add = (a, b, D, w) => { if(a !== b) F.lk.push({a, b, D, w}); }; F.doors.forEach(D => { if(!D.seg) return; const dx = D.b[0] - D.a[0], dy = D.b[1] - D.a[1], l = Math.hypot(dx, dy) || 1, n = [-dy / l * 0.45, dx / l * 0.45]; D.ra = at(D.x + n[0], D.y + n[1]); D.rb = at(D.x - n[0], D.y - n[1]); add(D.ra, D.rb, D, l); });
  try{ const A2 = dwArchModel(F.d); A2.O.forEach(oi => { if(oi.o.st !== "open" || oi.o.k === "win") return; const g = s => { const p = _dwaPt(oi.r, s, (oi.r.L - oi.r.R) / 2); return [X.X(p[0]), X.Y(p[1])]; }, a = g(oi.s0), b = g(oi.s1), dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; add(at(m[0] - dy / l * 0.45, m[1] + dx / l * 0.45), at(m[0] + dy / l * 0.45, m[1] - dx / l * 0.45), null, l); }); }catch(e){}
}
function _daRoom(A, key, name, P, area, h, r){ let q = A.rm.get(key); if(!q) A.rm.set(key, q = {key, s:0, t:DA_T0, g:0, fog:0, wet:0}); Object.assign(q, {name, P, area:Math.max(1, area || 1), h, r}); q.V = q.area * h; if(P){ let x = 0, y = 0, n = P.length / 2; for(let i = 0; i < P.length; i += 2){ x += P[i] / n; y += P[i + 1] / n; } q.x = r ? r.x : x; q.y = r ? r.y : y; } return q; }
function daRoomAt(S, x, y, F){ F = F || S.sm.f; return F.rm.find(r => _dwkIn(x, y, r.P)) || F.rm0; }
function daRoomOf(S, it, F){ F = F || S.sm.f; const X = F.X, x = X.X(Number(it.x)), y = X.Y(Number(it.y)), r = daRoomAt(S, x, y, F); if(r !== F.rm0) return r; const a = (Number(it.a) || 0) * Math.PI / 180, q = daRoomAt(S, x + Math.cos(a) * 0.35, y + Math.sin(a) * 0.35, F); if(q !== F.rm0) return q; let b = F.rm0; [[0.35, 0], [-0.35, 0], [0, 0.35], [0, -0.35]].forEach(o => { if(b === F.rm0) b = daRoomAt(S, x + o[0], y + o[1], F); }); return b; }

// ── What makes smoke and heat ───────────────────────────────────────────────
// kw and smoke at full size, s: seconds until it is that big, col: the colour of its smoke
const DA_SRC = {
  cable:{lb:"Smouldering cable", d:"Much smoke, hardly any heat", kw:0.6, sm:7, s:12, col:[0.78, 0.78, 0.8], fl:0},
  bin:{lb:"Burning bin", d:"Smoke and flames, warm", kw:130, sm:16, s:45, col:[0.5, 0.5, 0.52], fl:0.55},
  fire:{lb:"Open fire", d:"Dark smoke and great heat", kw:900, sm:42, s:70, col:[0.2, 0.2, 0.21], fl:1.15}
};
function daAdd(S, k, x, y, o){ const A = _daM(S), D = DA_SRC[k], r = daRoomAt(S, x, y), s = Object.assign({id:++A.n, k, x, y, r, f:S.sm.f.k, lv:0, out:0, t:0, at:Date.now()}, o || {}); A.src.push(s); if(A.src.length > 6) A.src.shift(); dsLog(S, "X:air", `${D.lb} in ${r.name}`, "bad"); fxGo(S); return s; }
function daQ(s){ return DA_SRC[s.k].kw * s.lv * s.lv; }
function daSm(s){ return DA_SRC[s.k].sm * Math.pow(s.lv, 1.4) * (s.out ? 1.6 : 1); }
// Smoke (%/m), warmth (°C) and gas (%) at a place under the ceiling, h: its height above the floor
function daAt(S, x, y, r){
  const A = _daM(S), F = S.sm.f; r = r || daRoomAt(S, x, y); let s = r.s, t = r.t; A.src.forEach(q => { if(q.r !== r || q.f !== F.k || (q.lv <= 0)) return; const d = Math.hypot(q.x - x, q.y - y), H = Math.max(1, r.h - 0.3), Q = daQ(q); s += daSm(q) * 1.5 / (1 + d * d * 0.55); if(Q > 0) t += Math.min(700, d / H <= 0.18 ? 16.9 * Math.pow(Q, 2 / 3) / Math.pow(H, 5 / 3) : 5.38 * Math.pow(Q / d, 2 / 3) / H); }); return {s, t, g:r.g, r};
}
function daMix(S, dt){      // through the doors, out of the building, and into the walls
  const F = S.sm.f, A = _daM(S); F.lk.forEach(l => { const q = l.D ? l.D.q : 1, w = (q > 0.03 ? q * l.w * 2 * DA_TURB : 0.01) * dt, f = k => { const d = l.b[k] - l.a[k]; if(Math.abs(d) < 1e-4) return; const m = d * Math.min(0.45 * Math.min(l.a.V, l.b.V), w); l.a[k] += m / l.a.V; l.b[k] -= m / l.b.V; }; f("s"); f("t"); f("g"); });
  F.rm0.s *= Math.exp(-dt / 6); F.rm0.g *= Math.exp(-dt / 4); F.rm0.t += (DA_T0 - F.rm0.t) * Math.min(1, dt / 5); F.rm.forEach(r => { const fan = A.fan.get(r.key) ? 1 / 9 : 0; r.s *= Math.exp(-dt * (1 / 150 + fan)); if(r.s < 1e-5) r.s = 0; r.g *= Math.exp(-dt * ((r.lk || 0) + fan)); if(r.g < 0.02) r.g = 0; r.t += (DA_T0 + (r.hot || 0) - r.t) * Math.min(1, dt * (1 / 90 + fan)); r.fog *= Math.exp(-dt / 14); if(r.fog < 0.01) r.fog = 0; });
}
function daTick(S, dt){
  const A = _daM(S), F = S.sm.f; A.src.forEach(q => { const D = DA_SRC[q.k]; q.t += dt; if(q.out){ q.lv = Math.max(0, q.lv - dt / (q.out === 2 ? 3 : 6)); } else q.lv = Math.min(1, q.lv + dt / D.s); if(q.f !== F.k) return; q.r.s += daSm(q) * dt / q.r.V; q.r.t = Math.min(650, q.r.t + daQ(q) * 0.5 * dt / (1.2 * q.r.V)); if(!q.out && q.need && q.r.g >= q.need){ q.gt = (q.gt || 0) + dt; } });
  const n = A.src.length; A.src = A.src.filter(q => q.lv > 0 || !q.out); if(n !== A.src.length) dsLog(S, "X:air", "The fire is out", "ok"); daMix(S, dt); daHaze(S); dsTones(S); fxTick(S); dsLcds(S); if(A.src.length) fxGo(S);
}
function daOut(S, q, how){ if(q.out) return; q.out = how || 1; dsLog(S, "X:air", `${DA_SRC[q.k].lb} in ${q.r.name}: ${how === 2 ? "put out by the gas" : "put out"}`, "ok"); }
// Where a new fire stands: before the walker, on the floor, on this side of the wall
function daAhead(S){ const W = dsW(S); if(W.px) return W.px; const B = W.B, c = Math.cos(W.a), s = Math.sin(W.a); let d = 0.7; while(d < 2.4 && dwWkFree(B, W.x + c * (d + 0.35), W.y + s * (d + 0.35), 0.1)) d += 0.15; return [W.x + c * d, W.y + s * d]; }

// ── What one sees in smoke or in the fog of the gas ─────────────────────────
function daHaze(S){
  const st = document.getElementById && document.getElementById("dw3st"), M = S.sm, A = _daM(S), W = dsW(S); if(!st || !st.appendChild) return; let el = M.hz; const r = daRoomAt(S, W.x, W.y), s = 1 - Math.exp(-r.s * 0.028), g = Math.min(0.88, r.fog), a = Math.min(0.9, Math.max(s, g));
  if(a < 0.01 && !el) return; if(!el || !el.isConnected){ el = M.hz = document.createElement("div"); el.className = "v3-hz"; const cv = document.getElementById("dw3cv"); if(cv && cv.nextSibling) st.insertBefore(el, cv.nextSibling); else st.appendChild(el); } const c = g > s ? "236,240,243" : "74,74,76", k = c + a.toFixed(2); if(M.hzk === k) return; M.hzk = k; el.style.backgroundColor = `rgb(${c})`; el.style.opacity = a.toFixed(2); void A;
}

// ── Smoke, flames, gas jets and beacons: soft squares that face the eye ─────
const FX_N = 420;
function _fxPuff(){ const c = document.createElement("canvas"); c.width = c.height = 64; const g = c.getContext("2d"), d = (x, y, r, a) => { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(255,255,255,${a})`); q.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = q; g.fillRect(0, 0, 64, 64); }; d(32, 32, 30, 0.55); for(let i = 0; i < 9; i++){ const a = i * 2.4, r = 4 + (i * 7) % 13; d(32 + Math.cos(a) * r, 32 + Math.sin(a) * r, 13, 0.32); } return c; }
function fxOf(S){
  const M = S.sm; if(M.fx) return M.fx; const T = THREE, g = new T.InstancedBufferGeometry(), at = (n, k) => { const a = new T.InstancedBufferAttribute(new Float32Array(FX_N * n), n); a.setUsage(T.DynamicDrawUsage); g.setAttribute(k, a); return a; }; g.setAttribute("position", new T.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  const map = new T.CanvasTexture(_fxPuff()), mt = new T.ShaderMaterial({transparent:true, depthWrite:false, uniforms:{map:{value:map}}, vertexShader:"precision highp float; attribute vec4 a; attribute vec4 c; varying vec2 u; varying vec4 k; void main(){ vec4 m = modelViewMatrix * vec4(a.xyz, 1.0); u = position.xy * 0.5 + 0.5; m.xy += position.xy * a.w; k = vec4(c.rgb, c.a * smoothstep(0.25, 1.3, -m.z)); vec4 p = projectionMatrix * m, q = projectionMatrix * vec4(m.xy, min(-0.05, m.z + min(0.16, a.w * 0.6)), 1.0); p.z = q.z / q.w * p.w; gl_Position = p; }", fragmentShader:"precision highp float; uniform sampler2D map; varying vec2 u; varying vec4 k; void main(){ float t = texture2D(map, u).a * k.a; if(t < 0.004) discard; gl_FragColor = vec4(k.rgb, t); }"});
  const m = new T.Mesh(g, mt); m.frustumCulled = false; m.renderOrder = 6; m.userData.smk = 1; m.visible = false; S.scene.add(m); return (M.fx = {m, g, P:at(4, "a"), C:at(4, "c"), L:[], map, raf:0, e:0});
}
function fxNew(X, p){ if(X.L.length >= 200) X.L.shift(); X.L.push(p); }
const _fxR = a => (Math.random() * 2 - 1) * a;
function fxStep(S, dt){
  const X = S.sm.fx, A = _daM(S), F = S.sm.f, z0 = dsW(S).z, far = (x, y) => dyEar(S, x, y) > 32;
  A.src.forEach(q => { if(q.f !== F.k || q.lv < 0.03 || far(q.x, q.y)) return; const D = DA_SRC[q.k], top = z0 + q.r.h - 0.12; q.e = (q.e || 0) + dt * (7 + 13 * q.lv); while(q.e > 1){ q.e--; fxNew(X, {x:q.x + _fxR(0.08), y:q.y + _fxR(0.08), z:z0 + 0.25 + (D.fl || 0) * q.lv * 0.8, vx:_fxR(0.12), vy:_fxR(0.12), vz:0.9 + 0.5 * q.lv, t:0, T:5.5 + Math.random() * 3, s0:0.1 + 0.1 * q.lv, s1:0.55 + 0.6 * q.lv, c:D.col, a:0.2 + 0.24 * q.lv, top, r:q.r, k:"s"}); } });
  _dyEach("fx", y => y.fx(S, X, dt));
  X.L = X.L.filter(p => { p.t += dt; if(p.t >= p.T) return false; if(p.k === "s"){ if(p.z >= p.top){ if(!p.hit){ p.hit = 1; const a = Math.random() * 6.283, v = 0.35 + Math.random() * 0.5; p.vx = Math.cos(a) * v; p.vy = Math.sin(a) * v; p.vz = 0; } p.vx *= 1 - dt * 0.25; p.vy *= 1 - dt * 0.25; } } else if(p.k === "w") p.vz -= 8 * dt; else if(p.k === "g"){ const f = 1 - dt * 1.9; p.vx *= f; p.vy *= f; p.vz = p.vz * f - dt * 0.35; if(p.z < p.lo && p.vz < 0) p.vz = 0; } const x = p.x + p.vx * dt, y = p.y + p.vy * dt; if(p.r && p.r.P && !_dwkIn(x, y, p.r.P)){ p.vx *= -0.4; p.vy *= -0.4; } else { p.x = x; p.y = y; } p.z = Math.min(p.top || 1e9, p.z + p.vz * dt); return true; });
}
function fxDraw(S){
  const X = S.sm.fx, H = [], a = X.P.array, c = X.C.array; let n = 0; const put = (x, y, z, s, k, al) => { if(n >= FX_N) return; a[n * 4] = x; a[n * 4 + 1] = y; a[n * 4 + 2] = z; a[n * 4 + 3] = s; c[n * 4] = k[0]; c[n * 4 + 1] = k[1]; c[n * 4 + 2] = k[2]; c[n * 4 + 3] = al; n++; };
  _daM(S).src.forEach(q => {      // flames: tongues that flicker, yellow below and red above
    const f = DA_SRC[q.k].fl * q.lv, t = Date.now() / 1000, z0 = dsW(S).z; if(q.f !== S.sm.f.k || f < 0.02) return; put(q.x, q.y, z0 + 0.12 + f * 0.25, 0.25 + f * 0.7, [1, 0.5, 0.15], 0.16 + 0.05 * Math.sin(t * 17)); const m = 4 + Math.round(f * 4);
    for(let i = 0; i < m; i++){ const a = i * 2.4 + q.id, r = (0.04 + 0.2 * f) * Math.sqrt(i / m), h = f * (0.55 + 0.45 * Math.sin(t * (5 + i % 3) + i * 1.9)) * (1 - 0.4 * i / m) + 0.1; for(let j = 0; j < 6; j++){ const u = j / 5; put(q.x + Math.cos(a) * r * (1 - u * 0.6) + Math.sin(t * 6 + i + u * 3) * 0.03 * u, q.y + Math.sin(a) * r * (1 - u * 0.6) + Math.cos(t * 5 + i + u * 3) * 0.03 * u, z0 + 0.05 + h * u, (0.07 + 0.11 * f) * (1 - u * 0.75), [1, 0.86 - u * 0.55, 0.35 - u * 0.28], 0.62 * (1 - u * 0.55)); } }
  });
  X.L.forEach(p => { const q = p.t / p.T, f = Math.min(1, q * 6) * (1 - q); put(p.x, p.y, p.z, p.s0 + (p.s1 - p.s0) * Math.sqrt(q), p.c, p.a * f); }); _dyEach("halo", y => y.halo(S, H)); H.sort((p, q) => p.d - q.d); H.slice(0, 24).forEach(h => put(h.x, h.y, h.z, h.s, h.c, h.a)); X.g.instanceCount = n; X.m.visible = n > 0; if(n){ X.P.needsUpdate = X.C.needsUpdate = true; } return n;
}
function _fxLive(S){ const X = S.sm.fx, A = _daM(S); if(X && X.L.length) return true; if(A.src.some(q => q.f === S.sm.f.k && q.lv > 0)) return true; let on = false; _dyEach("fxOn", y => { if(y.fxOn(S)) on = true; }); return on; }
// Runs only while something moves
function fxGo(S){
  const M = S.sm; if(!S.R || !S.scene || S.headless || typeof requestAnimationFrame !== "function") return; const X = fxOf(S); if(X.raf || document.hidden) return; let t0 = 0; const f = t => { X.raf = 0; if(!_dsLive(S, M) || M.fx !== X || document.hidden) return; if(t0 && t - t0 < 26){ X.raf = requestAnimationFrame(f); return; } const dt = t0 ? Math.min(0.12, (t - t0) / 1000) : 0.03; t0 = t; fxStep(S, dt); fxDraw(S); if(!dsW(S).raf) _dw3Need(); if(_fxLive(S)) X.raf = requestAnimationFrame(f); }; X.raf = requestAnimationFrame(f);
}
function fxTick(S){ const X = S.sm.fx, H = []; if(X && X.raf) return; _dyEach("halo", y => y.halo(S, H)); if(!H.length && !(X && X.m.visible)) return; if(!S.R || !S.scene || S.headless) return; fxOf(S); fxDraw(S); if(!dsW(S).raf) _dw3Need(); }

// ── Sounders: a tone that goes on, louder when one is near ──────────────────
// each: [wave, Hz, Hz it swings to, swings a second, shape of the swing, seconds on, seconds off]
const DS_TONE = {evac:["square", 820, 970, 1, "square", 0, 0], alert:["square", 970, 970, 0, "", 1, 1], bell:["triangle", 1460, 1500, 14, "square", 0, 0], sweep:["sawtooth", 800, 1000, 7, "sawtooth", 0, 0], pulse:["sawtooth", 800, 1000, 7, "sawtooth", 1, 2], siren:["sawtooth", 1400, 1900, 2.5, "sine", 0, 0], beep:["square", 2400, 2400, 0, "", 0.25, 0.75], soft:["sine", 620, 620, 0, "", 0.4, 1.6]};
function dsTones(S){
  const M = S.sm, W = dsW(S), L = [], V = M.tn || (M.tn = new Map()); if(!M.snd || document.hidden){ V.forEach(_dsToneOff); V.clear(); return; } _dyEach("tone", y => y.tone(S, (k, x, y2, v) => L.push([k, x, y2, v == null ? 1 : v]))); const best = new Map(); L.forEach(([k, x, y, v]) => { const d = dyEar(S, x, y), a = v * 0.085 / (1 + Math.max(0, d - 2) * 0.22); if(!best.has(k) || best.get(k) < a) best.set(k, a); }); const top = [...best].sort((a, b) => b[1] - a[1]).slice(0, 2), keep = new Set(top.map(q => q[0]));
  V.forEach((v, k) => { if(!keep.has(k)){ _dsToneOff(v); V.delete(k); } }); if(!top.length) return; let A; try{ A = _dsAc || (_dsAc = new (window.AudioContext || window.webkitAudioContext)()); if(A.state === "suspended") A.resume(); }catch(e){ return; }
  top.forEach(([k, a]) => { const q = DS_TONE[k]; if(!q) return; let v = V.get(k); if(!v){ try{ const nz = q[0] === "noise", o = nz ? A.createBufferSource() : A.createOscillator(), g = A.createGain(), l = q[3] ? A.createOscillator() : null, h = l && A.createGain(); if(nz){ o.buffer = _dsNz(A, q[1]); o.loop = true; } else { o.type = q[0]; o.frequency.value = l ? (q[1] + q[2]) / 2 : q[1]; } if(l){ l.type = q[4]; l.frequency.value = q[3]; h.gain.value = (q[2] - q[1]) / 2; l.connect(h).connect(o.frequency); l.start(); } g.gain.value = 0; o.connect(g).connect(A.destination); o.start(); V.set(k, v = {o, l, g, t:Date.now()}); }catch(e){ return; } } const on = !q[5] || ((Date.now() - v.t) / 1000) % (q[5] + q[6]) < q[5]; v.g.gain.setTargetAtTime(on ? a : 0, A.currentTime, 0.02); });
}
// v366: two seconds of noise, softer above f Hz: rain, falling water, a blower, thunder
const _dsNzB = new Map();
function _dsNz(A, f){ let b = _dsNzB.get(f); if(b && b.sampleRate === A.sampleRate) return b; const n = Math.floor(A.sampleRate * 2), k = Math.min(1, 6.283 * f / A.sampleRate); b = A.createBuffer(1, n, A.sampleRate); const d = b.getChannelData(0); let v = 0, m = 0; for(let i = 0; i < n; i++){ v += (Math.random() * 2 - 1 - v) * k; d[i] = v; m = Math.max(m, Math.abs(v)); } const e = Math.min(2000, n >> 2); for(let i = 0; i < e; i++){ const u = i / e; d[i] = d[i] * u + d[n - e + i] * (1 - u); } for(let i = 0; i < n; i++) d[i] /= m || 1; _dsNzB.set(f, b); return b; }
function _dsToneOff(v){ try{ v.g.gain.setTargetAtTime(0, v.g.context.currentTime, 0.02); v.o.stop(v.g.context.currentTime + 0.1); if(v.l) v.l.stop(v.g.context.currentTime + 0.1); }catch(e){} }

// ── The screens of the panels on the walls, alive when one stands before them ──
// lcd(S, it): {bg, L:[[text, colour, size]]} or null; the screen of the model is changed for one of its own
function dsLcds(S){
  const M = S.sm, F = M.f, W = dsW(S), X = F.X, V = M.lcd || (M.lcd = new Map()); if(!S.R || S.headless || !F.lcdL) return; F.lcdL.forEach(it => {
    const p = dvOf(S, it.id, F.k), d = W.out && p && S.cam ? p.b.distanceTo(S.cam.position) : Math.hypot(X.X(Number(it.x)) - W.x, X.Y(Number(it.y)) - W.y), k = F.k + "|" + it.id, far = /^dt_(menu|pre|spk|ocd|tmr)$/.test(it.k) ? 14 : 6; let v = V.get(k); if(d > far && !v) return; if(d > far * 1.5) return;      /* v366: the boards of a drive-thru are read from farther away */ if(!v){ const O = []; (F.glow.get(it.id) || []).forEach(t => t.O.forEach(o => { const m = [].concat(o.material)[0]; if(m && m.isMeshBasicMaterial && m.map) O.push(o); })); V.set(k, v = {O, m0:new Map()}); if(O.length){ const g = O[0].geometry; g.computeBoundingBox(); const s = g.boundingBox.getSize(new THREE.Vector3()), w = Math.max(s.x, s.y), h = s.z || w / 3; v.cv = document.createElement("canvas"); v.cv.width = 384; v.cv.height = Math.max(60, Math.round(384 * h / w)); v.tx = new THREE.CanvasTexture(v.cv); v.tx.encoding = THREE.sRGBEncoding; v.mt = new THREE.MeshBasicMaterial({map:v.tx, toneMapped:false}); v.mt.name = "Screen"; } }
    if(!v.O.length) return; v.O.forEach(o => { if(o.material !== v.mt && !(v.px && v.px.some(p => p.mt === o.material))){ v.m0.set(o, o.material); o.material = v.mt; } }); let q = null; for(const y of DS_SY){ q = y.lcd && y.lcd(S, it); if(q) break; } if(!q) return; if(q.P && v.O.length > 1) _dsLcdP(v, q); const s = JSON.stringify(q); if(s === v.s) return; v.s = s; _dsLcdT(v.cv, q); v.tx.needsUpdate = true; if(!W.raf) _dw3Need(); });
}
// v366: a board of several screens, each with its own page (q.P)
function _dsLcdP(v, q){
  if(!v.px) v.px = v.O.map(o => { const c = document.createElement("canvas"); c.width = v.cv.width; c.height = v.cv.height; const tx = new THREE.CanvasTexture(c); tx.encoding = THREE.sRGBEncoding; const mt = new THREE.MeshBasicMaterial({map:tx, toneMapped:false}); mt.name = "Screen"; o.material = mt; return {c, tx, mt, s:""}; });
  v.px.forEach((p, i) => { const k = q.P[i % q.P.length], s = JSON.stringify(k); if(p.s === s) return; p.s = s; _dsLcdT(p.c, k); p.tx.needsUpdate = true; });
}
function _dsLcdT(cv, q){ const g = cv.getContext("2d"), w = cv.width, h = cv.height; g.fillStyle = q.bg || "#0B1E33"; g.fillRect(0, 0, w, h); const n = q.L.length, r = h / Math.max(3, n); if(q.mono){ const c = (w - 16) / 20; g.textBaseline = "middle"; g.textAlign = "center"; g.font = `700 ${Math.min(r * 0.86, c * 1.6)}px "Courier New", monospace`; q.L.forEach((l, i) => { g.fillStyle = l[1]; for(let k = 0; k < l[0].length; k++) if(l[0][k] !== " ") g.fillText(l[0][k], 8 + c * (k + 0.5), r * (i + 0.5)); }); g.textAlign = "left"; return; }      /* v367: a character screen */ q.L.forEach((l, i) => { let z = Math.min(r * 0.74, 40) * (l[2] || 1); g.font = `600 ${z}px Inter, Arial, sans-serif`; while(z > 9 && g.measureText(l[0]).width > w - 20){ z -= 1; g.font = `600 ${z}px Inter, Arial, sans-serif`; } g.fillStyle = l[1] || "#DCEBFF"; g.textBaseline = "middle"; g.fillText(l[0], 10, r * (i + 0.5) + (h - r * n) / 2); }); }
function _dsLcdOff(S){ const V = S.sm.lcd; if(!V) return; V.forEach(v => { if(v.px) v.px.forEach(p => { p.tx.dispose(); p.mt.dispose(); }); v.m0.forEach((m, o) => { o.material = m; }); if(v.tx) v.tx.dispose(); if(v.mt) v.mt.dispose(); }); S.sm.lcd = null; }

// ── The panel with which one makes a fire ───────────────────────────────────
function _daPn(S){
  const M = S.sm, A = _daM(S), F = M.f, W = dsW(S), r = W.px ? daRoomAt(S, W.px[0], W.px[1]) : daRoomAt(S, W.x, W.y), L = A.src.filter(q => q.f === F.k), lv = (r.s > 0.05 ? r.s < 1 ? `${r.s.toFixed(2)} %/m` : `${r.s.toFixed(1)} %/m` : "None"), hot = F.rm.filter(q => q !== r && (q.s > 0.3 || q.t > DA_T0 + 6 || q.g > 0.1)).slice(0, 6);
  return {nm:"Smoke, fire, water", kind:"Try the systems", al:[], led:[["Burning", L.some(q => !q.out) ? DS_RD : DS_NO], ["Smoke here", r.s > 3 ? DS_RD : r.s > 0.2 ? DS_AM : DS_NO], ["Gas here", r.g > 0.1 ? DS_AM : DS_NO]], scr:`<div class="v3-md">${_dwEsc(r.name)}</div>${_dsKv([["Smoke in the room", lv], ["Warmth of the air", `${Math.round(r.t)} \u00B0C`], ["Extinguishing gas", r.g > 0.05 ? `${r.g.toFixed(1)}%` : "None"], ...hot.map(q => [q.name, [q.s > 0.3 ? `${q.s.toFixed(1)} %/m` : "", q.t > DA_T0 + 6 ? `${Math.round(q.t)} \u00B0C` : "", q.g > 0.1 ? `gas ${q.g.toFixed(1)}%` : ""].filter(Boolean).join(", ")])])}`,
    tabs:{Fire:_dsH(W.out ? "Choose one, then touch the place" : "Start it before you, on the floor") + Object.keys(DA_SRC).map(k => `${_dsRow([_dsB(DA_SRC[k].lb, "add", k, 1)])}${_dsP(`${DA_SRC[k].d}. It is at its full size after ${DA_SRC[k].s} seconds.`)}`).join("") + (L.length ? _dsH("Burning now") + _dsRow(L.map(q => _dsB(`Put out: ${DA_SRC[q.k].lb.toLowerCase()}, ${q.r.name}`, "out", q.id, 0, !!q.out))) : "") + _dsRow([_dsB("Clear the air at once", "air", "")]), "Water and gas":_dsH(W.out ? "Choose one, then touch the place" : "Before you, on the floor") + _dsRow([_dsB("Burst pipe", "wat", "burst", 1), _dsB("Bucket of water", "wat", "spill")]) + _dsP("Water spreads as far as the walls let it. A pipe runs until its valve is shut.") + _dsRow([_dsB("Gas leak", "wat", "gas", 1)]) + _dsP(`Gas for burning fills the room. Here now: ${Math.round(r.lel || 0)}% of the lower explosive limit.`) + (S.sm.cl.wt.some(w => w.f === F.k) ? _dsH("Now") + _dsRow(S.sm.cl.wt.filter(w => w.f === F.k).map(w => _dsB(`${w.k === "gas" ? "Stop" : "Dry"}: ${LK_SRC[w.k][0].toLowerCase()}, ${w.r.name}`, "dry", w.id))) : ""), Events:_dsLogH(S, e => /^(X:air|fa:|gs:|\*)/.test(e.src))},
    foot:"Smoke goes through open doors. A smoke detector gives its alarm at about 3.5% of light lost per metre, a heat detector at 58 \u00B0C or when it gets warm very fast. A fire here grows faster than a real one."};
}
dsSys({key:"air", init:(S, F) => daInit(S, F), tick:daTick, own:(S, id) => id === "X:air" ? _daM(S) : null, src:() => "X:air", pn:S => _daPn(S),
  act(S, A, act, x, h){ if((act === "add" || act === "wat") && typeof tvAsk === "function" && tvAsk(S, act === "add" ? `${DA_SRC[x].lb}: touch where it burns` : `${LK_SRC[x][0]}: touch the place`, () => dsPnDo("X:air", act, x))) return; if(act === "add"){ const p = daAhead(S); daAdd(S, x, p[0], p[1]); dsSay(S, `${DA_SRC[x].lb} in ${daRoomAt(S, p[0], p[1]).name}. Step back and watch the detectors`, "bad"); } else if(act === "out"){ const q = A.src.find(z => String(z.id) === x); if(q){ daOut(S, q); h.say("put out by hand", "ok"); } } else if(act === "wat"){ const p = daAhead(S); lkPour(S, x, p[0], p[1]); dsSay(S, `${LK_SRC[x][0]} in ${daRoomAt(S, p[0], p[1]).name}`, "bad"); fxGo(S); } else if(act === "dry"){ const w = S.sm.cl.wt.find(q => String(q.id) === x); if(w){ if(w.k === "gas") w.r.lel *= 0.5; lkDry(S, w); h.say(w.k === "gas" ? "the gas leak is closed, open the doors to air the room" : "the floor is dry", "ok"); } } else if(act === "air"){ daClear(S); h.say("the air is clean again", "ok"); } },
  do(S, act){ if(act === "open") dsPnOpen("X:air"); }, bar:(S, b) => b("sy:air:open", "", "\u{1F525} Smoke, fire, water", _daM(S).src.length > 0 || S.sm.cl.wt.length > 0), reset:S => { daClear(S); _daM(S).src = []; },
  free(S){ const M = S.sm, X = M.fx; if(X){ if(X.raf) cancelAnimationFrame(X.raf); S.scene.remove(X.m); X.g.dispose(); X.m.material.dispose(); X.map.dispose(); M.fx = null; } if(M.tn){ M.tn.forEach(_dsToneOff); M.tn = null; } if(M.hz){ M.hz.remove(); M.hz = null; } _dsLcdOff(S); M.air = null; }});
function daClear(S){ const A = _daM(S); A.rm.forEach(r => { r.s = r.g = r.fog = 0; r.lel = 0; r.t = DA_T0 + (r.hot || 0); }); if(S.sm.fx) S.sm.fx.L = []; daHaze(S); }
// Smoke is seen by the cameras too (98 leaves out what is see-through, but not this)
Object.assign(window, {dsSys, dyOwn, dyDead, dyMains, daAdd, daAt, daTick, daMix, daRoomAt, daRoomOf, daInit, daOut, daClear, fxGo, fxNew, dsTones, DS_SY, DA_SRC});
