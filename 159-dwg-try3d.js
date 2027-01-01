// Girêk — ELV Drawings (v382) · every system tried from the general view of the 3D
// ═══════════════════════════════════════════════════════════════════════════
//  Until now the systems (96 to 114) worked only while one walked. Here they work in
//  the view from outside too, with the same panels, controls, faults, tests and log:
//   · "Try the systems" in the bar, or "Try it" on the card of a device, starts it.
//     Nothing of it runs before, so the general view stays as quick as it was;
//   · touch a door, a reader, a detector, a rack; or take it from the list "Devices",
//     which goes there, opens the floor it is on and shows its card;
//   · smoke, fire, water and a gas leak start at the place one touches. In a room full
//     of smoke or gas the air is seen as such from above, and a room without light is dark;
//   · what depends on somebody standing there (a movement detector, a light that comes
//     on by itself, a camera that follows, a car that stops, a door held open) has nobody
//     there until one puts a person in. It is the figure of "My character"; a touch on the
//     floor sends it there through the doors, which open or refuse as they would;
//   · from here into the walk and back a running test goes on: S.sm stays.
//  In a building one floor is worked at a time, as in the walk; the others wait as they
//  were. Sounds are as loud as they would be at the point one looks at.
//
//  S.tv stands in for the walker (dsW, 92): {k floor, x, y, away: nobody is there,
//  px: the place touched last, ask: what the next touch is for, go: the way of the person}
// ═══════════════════════════════════════════════════════════════════════════
const _TV_NO = 1e6;      // where nobody is: too far for any sensor
const _tvNew = k => ({out:true, away:true, k, x:_TV_NO, y:_TV_NO, z:0, a:0, p:0, key:new Set(), jx:0, jy:0, t:0, zm:1, raf:0, rf:0, px:null, ask:null, go:null, air:new Map()});
function tvOn(S){ return !!(S && S.tv && !S.walk); }
function _tvCan(S){ return !!(S && S.R && !S.headless && dwRlOk() && (S.bl ? S.bl.F : [S.d]).some(d => (d.items || []).length || (d.opens || []).some(o => o.k !== "win"))); }
function _tvFirst(S){ if(!S.bl) return 0; const F = S.bl.F; let k = F.findIndex(d => d.id === S.opt.fl); if(k < 0) k = F.findIndex(d => (Number(d.bld.i) || 0) >= 0 && ((d.items || []).length || (d.walls || []).length)); return Math.max(0, k); }
// The floor the systems are worked on: its walls, its rooms
function _tvGround(S, k){ const W = S.tv; W.k = k; const d = _dwWkFloor(S); W.B = dwWkSolid(d, _dwWkXf(S, d)); W.R = _dwWkRoomList(S); W.G = null; W.z = S.bl ? dwBldLevels(S.bl.F)[k] : 0; W.px = null; }
function tvFloor(S, k){ const W = S.tv; if(!W || W.k === k || !S.bl || !S.bl.F[k]) return; tvMan(S, null); _tvAirOff(S); _tvGround(S, k); try{ dsFloor(S); }catch(e){ console.warn("sim", e); S.sm.f = null; } tvUi(S); }
function _tvClock(S){ const M = S.sm; if(!M.iv) M.iv = setInterval(() => { if(_dsLive(S, M)) dsTick(S); else clearInterval(M.iv); }, 250); }
function tvStart(S, k){
  if(!_tvCan(S) || S.walk) return false; S.tv = _tvNew(k == null ? _tvFirst(S) : k); _tvOpen(S, S.opt, S.tv.k); S.sm = S.sm || dsState(); S.sm.trace = ""; _tvGround(S, S.tv.k); _dw3Build(); if(!S.sm.f || S.sm.f.k !== S.tv.k) try{ dsFloor(S); }catch(e){ console.warn("sim", e); } _tvClock(S); tvUi(S); return true;
}
// What lies over the floor is taken off for the trial: the roof, or the floors above it. The fields of view too. At the end it is as it was
function _tvOpen(S, o, k){ const now = S.bl ? {fl:S.bl.F[k].id} : {roof:false, cov:false}; if(S.tvW) return Object.assign(o, now); S.tvW = {was:{}, now}; Object.keys(now).forEach(q => { S.tvW.was[q] = o[q]; o[q] = now[q]; }); }
function tvStop(S, bye){
  if(!S || !S.tv) return; tvListShut(); tvMan(S, null); _tvAirOff(S); dvCardShut(); _dwWkFree(S); S.tv = null; const e = document.getElementById("tvSi"); if(e) e.remove(); const o = S.tvW; S.tvW = null; if(o) Object.keys(o.now).forEach(q => { if(S.opt[q] === o.now[q]) S.opt[q] = o.was[q]; }); if(bye) return; _dw3Build(); dvLight(S); _dw3Bar(); _dw3Need(); _dvRest(S);
}
// on: true starts it, "card" starts it from the card of a device, nothing: the other way round
window.tvTry = function(on){
  const S = _dw3; if(!S || S.walk || !S.R) return; if(S.tv && on === undefined) return tvStop(S); if(S.tv) return; if(!_tvCan(S)) return toast("There is nothing to try here yet: put in doors or devices first");
  const c = on === "card" && dvS(S).card, p = c && dvOf(S, c.id, c.k), id = p && p.it.id, k = p ? p.k : null; dvCardShut(); if(!tvStart(S, k)) return toast("The systems could not be started on this device"); if(!on || on === true) dvS(S).tab = "sim"; _dw3Bar(); if(id) dvCard(id, k);
  const F = S.sm.f, n = F ? [...F.doors.values()].filter(D => D.acs).length : 0; if(!id) dsSay(S, `Touch a door or a device to try it${n ? `. ${n} door${n === 1 ? " has" : "s have"} access control` : ""}`);
};

// ── The line at the top: that it is a trial, the floor, what the next touch is for ──
function tvUi(S){
  const st = document.getElementById("dw3st"), W = S.tv; if(!st || !W) return; let e = document.getElementById("tvSi"); if(!e){ e = document.createElement("div"); e.id = "tvSi"; e.className = "v3-si tv-si"; e.innerHTML = `<div class="tv-h" id="tvHd"></div><span class="v3-ev" id="dsEv" role="status" aria-live="polite"></span><div class="tv-a" id="tvAsk" hidden></div>`; st.appendChild(e); }
  const F = S.bl && S.bl.F, h = `<span class="v3-sb">Simulation, not connected to real systems</span>${F && F.length > 1 ? `<label class="tv-f"><span>On</span><select aria-label="Floor the systems are tried on" onchange="tvGoFloor(this.value)">${F.map((d, i) => `<option value="${i}" ${i === W.k ? "selected" : ""}>${_dwEsc(dwBldLb(d))}</option>`).join("")}</select></label>` : ""}`; const H = document.getElementById("tvHd"); if(H && W.hh !== h){ W.hh = h; H.innerHTML = h; }
  const a = document.getElementById("tvAsk"); if(a){ a.hidden = !W.ask; a.innerHTML = W.ask ? `<span>${_dwEsc(W.ask.t)}</span><button type="button" onclick="tvAskNo()">Cancel</button>` : ""; }
}
window.tvGoFloor = function(k){ const S = _dw3; if(!tvOn(S)) return; k = Number(k); _tvShow(S, k); tvFloor(S, k); _dw3Need(); };
// A floor below others is covered by them: the building is opened down to it
function _tvShow(S, k){ if(!S.bl || k === S.bl.F.length - 1 && S.opt.fl == null || S.opt.fl === S.bl.F[k].id) return; S.opt.fl = S.bl.F[k].id; if(S.tvW) S.tvW.now.fl = S.opt.fl; if(S.tv && S.tv.k !== k){ tvMan(S, null); _tvAirOff(S); _tvGround(S, k); } _dw3Build(); _dw3Bar(); tvUi(S); }

// The other floors stand as they were left; a door with access control that nobody has tried is shut
function _tvOthers(S){
  if(!S.bl || !S.sm) return; (S.pkF || []).forEach(f => { if(f.k === S.tv.k) return; const old = S.sm.F.get(f.k), d = S.bl.F[f.k]; let ac = null; (f.M.sm || []).forEach(t => { if(!t.o || !/^(leaf|slide|roll)$/.test(t.t)) return; const D = old && old.doors.get(t.o); if(D) return dsLeaf(t, D.q); if(!ac){ ac = new Set(); (d.items || []).forEach(it => { if(it.k !== "acs_door") return; try{ const h = dwDoorSetHost(it, d); if(h) ac.add(h.o.id); }catch(e){} }); } if(ac.has(t.o)) dsLeaf(t, 0); }); });
}
const _tvBuild0 = _dw3Build; _dw3Build = function(){ _tvBuild0(); const S = _dw3; if(tvOn(S)) try{ _tvOthers(S); }catch(e){ console.warn("sim floors", e); } };

// ── The next touch is a place ───────────────────────────────────────────────
// Answers true when it waits for one: what was asked for is done then
function tvAsk(S, t, f){ const W = S && S.tv; if(!tvOn(S) || W.now) return false; dsPnShut(); dvCardShut(); tvListShut(); W.ask = {t, f}; tvUi(S); return true; }
window.tvAsk = tvAsk; window.tvAskNo = function(){ const S = _dw3; if(S && S.tv){ S.tv.ask = null; tvUi(S); } };
function dsPnDo(id, act, x){ const S = _dw3; if(!S || !S.sm) return; S.sm.pn = {id, tab:"", q:""}; dsPn(act, x); if(!document.getElementById("dsPnl") && S.sm) S.sm.pn = null; }
// The floor and the place under a touch: {k, x, y}, or null
function _tvAt(S, x, y){
  const h = dvHit(S, x, y); if(!h) return null; const n = h.n; let a = h.p.x, b = h.p.y, k = 0; if(Math.abs(n.z) < 0.7){ a += n.x * 0.4; b += n.y * 0.4; }
  if(S.bl){ const gs = S.root.children.filter(g => g.isGroup); let bz = -Infinity; k = S.tv.k; (S.pkF || []).forEach((f, i) => { const g = gs[i]; if(g && g.position.z <= h.p.z + 0.25 && g.position.z > bz){ bz = g.position.z; k = f.k; } }); } return {k, x:a, y:b, h};
}

// ── A person ────────────────────────────────────────────────────────────────
// p: [x, y] in the scene's metres, or null: nobody
function tvMan(S, p){
  const W = S.tv; if(!W) return false; if(!p){ if(W.rf) cancelAnimationFrame(W.rf); W.rf = 0; W.go = null; if(W.away) return false; W.away = true; W.x = W.y = _TV_NO; mwOff(S); _dw3Need(); return false; }
  const G = _dwWkGrid(S), c = G.at(p[0], p[1]); if(c < 0) return false; const q = G.P(c); W.x = q[0]; W.y = q[1]; if(W.away){ W.a = _dwWkLook(W.B, W.x, W.y); const c0 = mwLoad(); S.mw = {c:c0.c, vw:"full", tag:c0.tag, ob:0, td:1, d:0, so:0, v:0, yw:0, still:performance.now(), t:0, x:null, y:0, wa:0, me:null}; W.away = false; if(!mwMake(S)){ W.away = true; W.x = W.y = _TV_NO; S.mw = null; toast("The figure could not be drawn on this phone"); return false; } } W.me = null; _tvStand(S); return true;
}
function _tvStand(S){ const Q = S.mw, W = S.tv; if(!Q || !Q.me || !W || W.away) return; S.cam.layers.enable(MW_L); slStep(S); W.gs = W.gs == null || !W.go ? W.gz || 0 : W.gs + ((W.gz || 0) - W.gs) * 0.25; W.gj = false; if(Q.me !== W.me){ W.me = Q.me; Q.x = null; } mwMove(S); _dw3Need(); }
window.tvPerson = function(){ const S = _dw3, W = S && S.tv; if(!tvOn(S)) return; if(!W.away){ tvMan(S, null); dsSay(S, "Nobody is in the building now"); _dw3Bar(); return; } tvAsk(S, "Touch the floor where the person stands", at => { if(tvMan(S, [at.x, at.y])) dsSay(S, "Touch the floor to send the person there. Sensors, lights and cameras notice them", "ok"); else if(W.away) toast("There is no room to stand there"); _dw3Bar(); }); };
// To a place, through the doors
function tvWalk(S, x, y){
  const W = S.tv, P = dvWay(S, x, y); if(!P) return toast("No way through the doors leads there"); if(P.length < 2) return; const L = [0]; for(let i = 1; i < P.length; i++) L.push(L[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); const len = L[L.length - 1]; if(len < 0.1) return; W.go = {P, L, len, t:0, T:len / 1.35 + 0.5}; _tvGo(S);
}
function _tvGo(S){
  const W = S.tv; if(W.rf) return; let t0 = 0, end = 0; const f = t => {
    W.rf = 0; if(_dw3 !== S || S.tv !== W || S.walk || W.away) return; const dt = t0 ? Math.min(0.1, (t - t0) / 1000) : 0.016; t0 = t; const g = W.go;
    if(g){ if(S.sm && S.sm.f) dsAhead(S); if(W.go === g){ g.t += dt; const q = Math.min(1, g.t / g.T), s = _dvEase(q) * g.len, p = _dvAlong(g, s), n = _dvAlong(g, Math.min(g.len, s + 0.6)); W.x = p[0]; W.y = p[1]; if(Math.hypot(n[0] - p[0], n[1] - p[1]) > 0.1) W.a += _dvTurn(W.a, Math.atan2(n[1] - p[1], n[0] - p[0])) * Math.min(1, dt * 6); if(q >= 1) W.go = null; } end = t; }
    _tvStand(S); if(W.go || t - end < 900) W.rf = requestAnimationFrame(f); else _dvRest(S);
  }; W.rf = requestAnimationFrame(f);
}

// ── What is in the air, and the dark ────────────────────────────────────────
// In the walk the smoke lies over the whole picture of whoever stands in it. From outside each room shows its own
function _tvAir(S){
  const F = S.sm && S.sm.f, W = S.tv; if(!F || !F.rm || !S.scene) return; const T = THREE, nt = dvS(S).tm === "night", dk = F.lt && F.lt.dk || {}; let ch = false;
  F.rm.forEach(r => {
    if(!r.P || r.P.length < 6) return; const s = 1 - Math.exp(-r.s * 0.05), g = Math.min(1, r.fog), a = Math.max(s, g) * 0.72, d = dk[r.key] ? nt ? 0.34 : 0.5 : 0, al = Math.round(Math.max(a, d) * 40) / 40, c = a >= d ? (g > s ? 0xEEF2F5 : 0x6A6A6C) : 0x070A10; let m = W.air.get(r.key);
    if(al < 0.03){ if(m && m.visible){ m.visible = false; ch = true; } return; }
    if(!m || m.parent !== S.scene){ if(m){ m.geometry.dispose(); m.material.dispose(); } const sh = new T.Shape(); for(let i = 0; i < r.P.length; i += 2) i ? sh.lineTo(r.P[i], r.P[i + 1]) : sh.moveTo(r.P[0], r.P[1]); m = new T.Mesh(new T.ExtrudeGeometry(sh, {depth:Math.max(1, r.h - 0.06), bevelEnabled:false}), new T.MeshBasicMaterial({transparent:true, depthWrite:false, toneMapped:false, fog:false})); m.position.z = W.z + 0.03; m.renderOrder = 5; m.raycast = () => {}; m.userData.smk = 1; W.air.set(r.key, m); S.scene.add(m); ch = true; }
    if(m.material.opacity !== al || m.userData.c !== c || !m.visible){ m.material.opacity = al; m.userData.c = c; m.material.color.setHex(c); if(!S.lite) m.material.color.convertSRGBToLinear(); m.visible = true; ch = true; }
  }); if(ch) _dw3Need();
}
function _tvAirOff(S){ const W = S.tv; if(!W) return; W.air.forEach(m => { if(m.parent) m.parent.remove(m); m.geometry.dispose(); m.material.dispose(); }); W.air.clear(); }
const _tvTick0 = dsTick; dsTick = window.dsTick = function(S){ _tvTick0(S); if(!tvOn(S) || !S.sm || !S.sm.f) return; _tvAir(S); if(!S.tv.away && S.mw && S.mw.me !== S.tv.me) _tvStand(S); };

// ── A touch ─────────────────────────────────────────────────────────────────
const _tvTap0 = dvTap; dvTap = window.dvTap = function(S, x, y){
  const W = S && S.tv, V = S && dvS(S); if(!tvOn(S) || V.ms || V.show || S.ceM || !S.sm.f) return _tvTap0(S, x, y); const at = _tvAt(S, x, y);
  if(W.ask){ if(!at) return toast("Touch a place in the building"); const q = W.ask; W.ask = null; if(at.k !== W.k) tvFloor(S, at.k); W.px = [at.x, at.y]; W.now = true; try{ q.f(at); } finally { W.now = false; } tvUi(S); return; }
  if(at && at.k !== W.k) tvFloor(S, at.k); const M = S.sm, t = M.tap, c = V.card; _tvTap0(S, x, y); if(_dw3 !== S || !tvOn(S)) return; if(!W.away && at && M.tap === t && (!V.card || V.card === c) && at.h.n.z > 0.7 && !dvPickAt(S, x, y, at.h)) tvWalk(S, at.x, at.y);
};
// The card of a device of another floor; and where nothing is tried yet, the button that starts it
const _tvCard0 = window.dvCard; window.dvCard = function(id, k){
  const S = _dw3; if(tvOn(S) && S.bl){ const p = dvOf(S, id, k); if(p && p.k !== S.tv.k) tvFloor(S, p.k); } _tvCard0(id, k); if(!S || S.walk || S.tv || !_tvCan(S)) return; const b = document.querySelector("#dvCard .dwx-btns"), p = dvOf(S, id, k); if(!b || !p || !_tvKind(p.it.k)) return; const e = document.createElement("button"); e.type = "button"; e.className = "btn btn-sm btn-secondary"; e.textContent = "▶ Try it"; e.onclick = () => tvTry("card"); b.appendChild(e);
}; dvCard = window.dvCard;

// ── The list ────────────────────────────────────────────────────────────────
// Small devices are hard to touch on a phone: each can be taken from here
const _tvSys = it => (dwKind(it.k) || {}).sys || "", _TV_SKIP = /^(furn|arch|land|site|san)$/;
function _tvKind(k){ const K = dwKind(k); return !!K && !K.furn && !_TV_SKIP.test(K.sys || "") && !/^(fu_|ln_|sn_|tr_|an_)/.test(k); }
function _tvRows(S){ const L = []; (S.bl ? S.bl.F : [S.d]).forEach((d, k) => (d.items || []).forEach(it => { if(_tvKind(it.k)) L.push({it, k, d}); })); return L; }
function tvListShut(){ const e = document.getElementById("tvL"); if(e) e.remove(); } window.tvListShut = tvListShut;
window.tvList = function(){ const S = _dw3; if(!tvOn(S)) return; if(document.getElementById("tvL")) return tvListShut(); dsPnShut(); dvCardShut(); const e = document.createElement("div"); e.id = "tvL"; e.className = "v3-pn tv-l"; e.setAttribute("role", "dialog"); e.setAttribute("aria-label", "Devices to try"); document.getElementById("dw3st").appendChild(e); S.tv.q = S.tv.q || {s:"", t:""}; e.innerHTML = `<div class="v3-ph"><div><b>Devices</b><span>Touch one to go there and try it</span></div><button type="button" class="v3-x" aria-label="Close" onclick="tvListShut()">✕</button></div><div class="tv-q"><input type="search" id="tvQ" placeholder="Name, kind or room" aria-label="Search" value="${_dwEsc(S.tv.q.t)}" oninput="tvFind(null,this.value)"></div><div class="tv-c" id="tvC"></div><div class="tv-r" id="tvR"></div>`; _tvFill(S); };
window.tvFind = function(s, t){ const S = _dw3; if(!tvOn(S)) return; const q = S.tv.q; if(s != null) q.s = q.s === s ? "" : s; if(t != null) q.t = t; _tvFill(S); };
function _tvFill(S){
  const C = document.getElementById("tvC"), R = document.getElementById("tvR"), q = S.tv.q; if(!C || !R) return; const A = _tvRows(S), by = new Map(); A.forEach(r => by.set(_tvSys(r.it), (by.get(_tvSys(r.it)) || 0) + 1)); if(q.s && !by.has(q.s)) q.s = "";
  C.innerHTML = [...by].map(([s, n]) => `<button type="button" class="${q.s === s ? "on" : ""}" aria-pressed="${q.s === s}" onclick="tvFind(${jsArg(s)})"><i style="background:${(DW_SYS[s] || {}).c || "#2E5FA3"}"></i>${_dwEsc((DW_SYS[s] || {}).lb || s || "Other")} ${n}</button>`).join("");
  const t = q.t.trim().toLowerCase(), rm = r => { const o = dwRoomOfPt(r.d, Number(r.it.x), Number(r.it.y)); return o ? dwRoomLabel(o) : ""; }, L = A.filter(r => !q.s || _tvSys(r.it) === q.s).map(r => { const K = dwKind(r.it.k); return Object.assign(r, {nm:r.it.tag || K.lb, sb:[r.it.tag ? K.lb : "", rm(r), S.bl ? dwBldLb(r.d) : ""].filter(Boolean).join(" · ")}); }).filter(r => !t || (r.nm + " " + r.sb).toLowerCase().includes(t)).sort((a, b) => b.k - a.k || String(a.nm).localeCompare(String(b.nm), undefined, {numeric:true})), F = S.sm.f;
  R.innerHTML = L.slice(0, 250).map(r => { const st = F && r.k === F.k ? dsSt(S, r.it) : "", c = st ? (DS_ST[st] || DS_ST.ok)[1] : "#B8C2CC"; return `<button type="button" onclick="tvGoTo(${jsArg(r.it.id)},${r.k})"><i style="background:${c}"></i><span><b>${_dwEsc(r.nm)}</b><em>${_dwEsc(r.sb)}</em></span></button>`; }).join("") + (L.length > 250 ? `<div class="dw-note">${L.length - 250} more. Type a name or a room</div>` : "") || `<div class="dw-note">Nothing like that is on the drawing</div>`;
}
// Goes there: opens what covers it, flies near and shows its card
window.tvGoTo = function(id, k){
  const S = _dw3; if(!tvOn(S)) return; tvListShut(); _tvShow(S, k); if(!S.bl && S.opt.roof && !S.ceM && !(S.sm.f.d.items.find(q => q.id === id) || {p:{}}).p.sp){ S.opt.roof = false; _dw3Build(); _dw3Bar(); } if(S.tv.k !== k) tvFloor(S, k); let p = dvOf(S, id, k); if(!p && S.opt.dev === false){ S.opt.dev = true; _dw3Build(); _dw3Bar(); p = dvOf(S, id, k); }
  if(!p){ const d = _dwWkFloor(S), it = (d.items || []).find(q => q.id === id); return dsSay(S, `${it && it.tag || "It"} has no body in the 3D view. Its panel is in the bar, under Systems`, "warn"); } dvStand(id, k); dvCard(id, k);
};

// ── The bar ─────────────────────────────────────────────────────────────────
const _tvBar0 = dvBarMore; dvBarMore = window.dvBarMore = function(S, put, btn, tx){
  if(!S.walk && !S.headless && _tvCan(S)){ if(!S.tv){ put("sim", btn(false, "tvTry(true)", "▶ Try the systems")); put("sim", tx("Doors, fire, gas, cameras, power, light")); } else { put("sim", btn(true, "tvTry()", "■ End the trial")); put("sim", btn(false, "tvList()", "☰ Devices")); put("sim", btn(!S.tv.away, "tvPerson()", S.tv.away ? "\u{1F9CD} Put a person in" : "\u{1F9CD} Person out")); } } _tvBar0(S, put, btn, tx);
};

// ── Into the walk and back, and the end ─────────────────────────────────────
const _tvBusy = S => { const M = S.sm; return !!(M && M.ver !== (M.v0 || 0)); };
const _tvRst0 = dsReset; dsReset = window.dsReset = function(S){ _tvRst0(S); if(S.sm) S.sm.v0 = S.sm.ver; if(tvOn(S)) _tvAir(S); };
const _tvFree0 = _dwWkFree; _dwWkFree = function(S){ const k = S.walk ? S.walk.k : 0; _tvFree0(S); if(S.smK && !S.walk && S.sm){ S.tv = _tvNew(k); _tvGround(S, k); } };
const _tvOn0 = window.dwWalkOn; dwWalkOn = window.dwWalkOn = function(){
  const S = _dw3, W = S && S.tv; if(!S || S.walk || !W) return _tvOn0(); const man = W.away ? null : [W.x, W.y, W.a]; tvListShut(); dvCardShut(); dsPnShut(); tvMan(S, null); _tvAirOff(S); const e = document.getElementById("tvSi"); if(e) e.remove(); S.tv = null; const fl = S.opt.fl; if(S.bl) S.opt.fl = S.bl.F[W.k].id; _tvOn0(); const N = S.walk;
  if(!N){ S.opt.fl = fl; S.tv = W; tvUi(S); return; } N.was.opt.fl = fl; S.tvB = true; if(S.bl && N.k !== W.k) dwWalkFloor(W.k); if(man){ N.x = man[0]; N.y = man[1]; N.a = man[2]; } _dw3Apply();
};
const _tvOff0 = window.dwWalkOff; dwWalkOff = window.dwWalkOff = function(){
  const S = _dw3, W = S && S.walk, M = S && S.sm; if(!W || !M || !M.f) return _tvOff0(); const keep = (S.tvB || _tvBusy(S)) && !dvS(S).show; S.tvB = false; if(!keep) return _tvOff0(); _tvOpen(S, W.was.opt, W.k); if(M.dr && typeof drOut === "function") drOut(S, 1); dsPnShut(); S.smK = true; try{ _tvOff0(); } finally { S.smK = false; } if(!S.tv) return; S.tv.hh = ""; _tvClock(S); tvUi(S); _dw3Bar(); _tvAir(S); dsSay(S, "What you tried goes on here", "ok");
};
const _tvFl0 = window.dwBld3Floor; if(_tvFl0) window.dwBld3Floor = function(id){ _tvFl0(id); const S = _dw3; if(!tvOn(S)) return; const k = S.bl.F.findIndex(d => d.id === id); if(k >= 0) tvFloor(S, k); };
const _tvShut0 = window.dw3dClose; dw3dClose = window.dw3dClose = function(fromBack){ const S = _dw3; if(S && S.tv) tvStop(S, true); return _tvShut0(fromBack); };
Object.assign(window, {tvOn, tvStart, tvStop, tvFloor, tvMan, tvWalk, dsPnDo});
