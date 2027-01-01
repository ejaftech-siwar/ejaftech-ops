// ════════════════════════════════════════════════════════════════════════════
//  50 · GAS DISCHARGE PIPE NETWORK: FITTINGS, ACCESSORIES, NOZZLES (v316)
//       and FIRE-RATED DOORS for data centres and gas-protected rooms
//  Fittings come from the shape of the pipe: a 90° or 45° elbow at each
//  corner, a tee where a pipe ends on another or three ends meet, a reducing tee or a reducer
//  where sizes change, a coupling where two pipes meet end to end or every
//  6 m of stock pipe, a cap on an open end, a union (flange above DN50) at
//  the cylinder. Every count can be changed on the pipe.
//  Accessories: a flexible discharge hose for each cylinder; with two or
//  more in a bank, a check valve each and its manifold; selector valves where one
//  bank serves several rooms; hangers by size and next to each nozzle.
//  Nozzles: joined to the pipe end or to a run (with its tee), pendent,
//  upright or sidewall, 180° or 360°, with its drop nipple, in the plan and
//  in 3D. A pipe end that stops near a nozzle or the cylinder joins it; the
//  pipe tool snaps to nozzles, the cylinder and other pipes; loose ends can
//  be joined with one tap, and anything left open is a warning.
//  Hooks: 47 calls dw3GpFit / skips nozzle drops; 46 and 47 hooks are
//  wrapped here. Fittings ride on the per-link accessory list of 45.
// ════════════════════════════════════════════════════════════════════════════

const DW_GP_OR = {pd:"Pendent (down)", up:"Upright (up)", sw:"Sidewall"};
const DW_GP_NODE = new Set(["sup_cyl", "dc_fm200", "sup_noz"]);
const DW_GP_STOCK = 6;                                          // m, a length of stock pipe

function dwGpIsPipe(c){ return !!(c && (DW_CABLES[c.t] || {}).pipe); }
function dwGpDn(c){ return (DW_CABLES[c.t] || {}).dn || 25; }
function dwGpNozOpts(it){
  const p = (it && it.p) || {}, dr = Number(p.drop);
  return {or:DW_GP_OR[p.or] ? p.or : "pd", deg:String(p.deg) === "180" ? 180 : 360, drop:dr > 0 ? Math.min(2000, Math.round(dr)) : 150};
}
function _dwGpTol(d){ return dwSymR(d) * 1.5; }                    // a pipe end inside the symbol, or just outside it
function _dwGpProj(px, py, ax, ay, bx, by){
  const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy;
  let t = l2 > 0 ? ((px - ax) * dx + (py - ay) * dy) / l2 : 0;
  t = Math.max(0, Math.min(1, t));
  const x = ax + t * dx, y = ay + t * dy;
  return {x, y, t, dist:Math.hypot(px - x, py - y)};
}
// The nearest point of a pipe's route to (x, y).
function _dwGpNear(c, x, y){
  const p = c.pts || []; let best = null;
  for(let i = 2; i < p.length; i += 2){
    const q = _dwGpProj(x, y, p[i - 2], p[i - 1], p[i], p[i + 1]);
    if(!best || q.dist < best.dist){ best = q; best.seg = i; }
  }
  return best;
}
function _dwGpEndPt(c, e){ const p = c.pts || [], n = p.length; return e ? [p[n - 2], p[n - 1]] : [p[0], p[1]]; }

// ── The network: what every pipe end and every nozzle is joined to ──────────
let _dwGpMemo = {sig:"", net:null};
function dwGpNet(d){
  const pipes = (d.cables || []).filter(c => dwGpIsPipe(c) && (c.pts || []).length >= 4);
  const nodes = (d.items || []).filter(it => DW_GP_NODE.has(it.k));
  const sig = dwSymR(d) + "|" + pipes.map(c => [c.id, c.t, c.from, c.to, (c.pts || []).join(",")].join("~")).join(";")
    + "|" + nodes.map(it => [it.id, it.k, it.x, it.y, JSON.stringify(it.p || {})].join("~")).join(";");
  if(_dwGpMemo.d === d && _dwGpMemo.sig === sig) return _dwGpMemo.net;
  const tol = _dwGpTol(d), byId = {}, idx = {};
  nodes.forEach(it => { byId[it.id] = it; });
  pipes.forEach((c, i) => { idx[c.id] = i; });
  const ends = {}, noz = {}, warn = [];
  pipes.forEach(c => {
    ends[c.id] = [0, 1].map(e => {
      const pt = _dwGpEndPt(c, e), id = e ? c.to : c.from;
      if(id && byId[id]) return {kind:"item", it:byId[id], pt, gap:Math.hypot(pt[0] - byId[id].x, pt[1] - byId[id].y)};
      let bi = null, bd = Infinity;
      nodes.forEach(it => { const dd = Math.hypot(pt[0] - (Number(it.x) || 0), pt[1] - (Number(it.y) || 0)); if(dd < tol && dd < bd){ bd = dd; bi = it; } });
      if(bi) return {kind:"item", it:bi, pt, gap:bd, loose:true};
      let bo = null;
      pipes.forEach(o => {
        if(o === c) return;
        const q = _dwGpNear(o, pt[0], pt[1]);
        if(q && q.dist < tol * 0.4 && (!bo || q.dist < bo.q.dist)) bo = {o, q};
      });
      if(bo){
        const o = bo.o, a = _dwGpEndPt(o, 0), b = _dwGpEndPt(o, 1);
        const da = Math.hypot(pt[0] - a[0], pt[1] - a[1]), db = Math.hypot(pt[0] - b[0], pt[1] - b[1]);
        if(Math.min(da, db) < tol * 0.4) return {kind:"end", o, oe:da <= db ? 0 : 1, pt, gap:Math.min(da, db)};
        return {kind:"run", o, pt, at:[bo.q.x, bo.q.y], gap:bo.q.dist};
      }
      return {kind:"open", pt};
    });
  });
  // v342: ends that meet at one point are one joint. Two make a coupling, or an
  // elbow where the pipe turns; three make a tee (the usual way to draw a main that
  // splits into two branches), which was counted as two couplings or reducers.
  const par2 = {}, key = (c, e) => c.id + "|" + e, root = k => { while(par2[k] != null && par2[k] !== k) k = par2[k]; return k; }, joints = {};
  pipes.forEach(c => ends[c.id].forEach((E, e) => { if(E.kind === "end"){ const a = root(key(c, e)), b = root(key(E.o, E.oe)); par2[a] = b; par2[b] = b; } }));
  pipes.forEach((c, i) => [0, 1].forEach(e => {
    const k = key(c, e); if(par2[k] == null) return;
    const r = root(k), p = c.pts, n = p.length, dx = e ? p[n - 4] - p[n - 2] : p[2] - p[0], dy = e ? p[n - 3] - p[n - 1] : p[3] - p[1];
    (joints[r] = joints[r] || []).push({c, i, dn:dwGpDn(c), a:Math.atan2(dy, dx)});
  }));
  // nozzles: by a pipe end first, then on a run
  nodes.filter(it => it.k === "sup_noz").forEach(it => {
    const J = [];
    pipes.forEach(c => ends[c.id].forEach((E, e) => { if(E.kind === "item" && E.it === it) J.push({c, e, pt:E.pt}); }));
    if(J.length){ noz[it.id] = {it, ends:J, c:J[0].c, pt:J[0].pt, run:false}; return; }
    let best = null;
    pipes.forEach(c => { const q = _dwGpNear(c, Number(it.x) || 0, Number(it.y) || 0); if(q && q.dist < tol && (!best || q.dist < best.q.dist)) best = {c, q}; });
    if(best) noz[it.id] = {it, ends:[], c:best.c, pt:[best.q.x, best.q.y], run:true};
  });
  // which pipes reach a cylinder: join pipes that meet, then look for one
  const par = pipes.map((c, i) => i), find = i => par[i] === i ? i : (par[i] = find(par[i])), uni = (a, b) => { par[find(a)] = find(b); };
  const cylOf = {};
  pipes.forEach((c, i) => ends[c.id].forEach(E => {
    if(E.kind === "end" || E.kind === "run") uni(i, idx[E.o.id]);
    if(E.kind === "item" && E.it.k !== "sup_noz") cylOf[i] = true;
    if(E.kind === "item" && E.it.k === "sup_noz"){ const N = noz[E.it.id]; if(N && N.c !== c) uni(i, idx[N.c.id]); }
  }));
  const hasCyl = {}; Object.keys(cylOf).forEach(i => { hasCyl[find(Number(i))] = true; });
  const cylinders = nodes.filter(it => it.k !== "sup_noz").length;
  pipes.forEach((c, i) => {
    const tag = c.tag || "Pipe";
    ends[c.id].forEach(E => { if(E.kind === "open") warn.push({c, t:`${tag}: an end is open (counted with a cap). Join it to a nozzle, the cylinder or another pipe if it should not end there.`}); });
    if(cylinders && !hasCyl[find(i)]) warn.push({c, t:`${tag} is not joined to a cylinder through the pipe.`});
  });
  nodes.filter(it => it.k === "sup_noz" && !noz[it.id]).forEach(it => warn.push({c:null, it, t:`${it.tag || "Nozzle"} is not joined to a discharge pipe.`}));
  const net = {pipes, ends, noz, warn, idx, tol, joints:Object.keys(joints).map(k => joints[k]).filter(J => J.length > 1)};
  _dwGpMemo = {d, sig, net};
  return net;
}
function dwGpLoose(d){
  const N = dwGpNet(d); let n = 0;
  N.pipes.forEach(c => N.ends[c.id].forEach(E => { if((E.kind === "item" && E.loose && E.gap > 1e-6) || ((E.kind === "run" || E.kind === "end") && E.gap > 1e-6)) n++; }));
  return n;
}

// ── Fittings on each pipe (the per-link accessory list of 45) ──────────────
function _dwGpG(c){ return (c && c.pm === "a53") ? "|g" : ""; }
function dwGpFit(c, d, put){
  const N = dwGpNet(d), E2 = N.ends[c.id]; if(!E2) return;
  const dn = dwGpDn(c), g = _dwGpG(c), p = c.pts || [], i0 = N.idx[c.id];
  // corners
  for(let i = 2; i + 2 < p.length; i += 2){
    const ax = p[i] - p[i - 2], ay = p[i + 1] - p[i - 1], bx = p[i + 2] - p[i], by = p[i + 3] - p[i + 1];
    const la = Math.hypot(ax, ay), lb = Math.hypot(bx, by); if(!(la > 0 && lb > 0)) continue;
    const th = Math.acos(Math.max(-1, Math.min(1, (ax * bx + ay * by) / (la * lb)))) * 180 / Math.PI;
    if(th < 10) continue;
    put(`gp${th <= 60 ? 45 : 90}|${dn}${g}`, 1);
  }
  // ends
  E2.forEach(E => {
    if(E.kind === "item" && E.it.k !== "sup_noz"){
      put(`${dn > 50 ? "gpfl" : "gpun"}|${dn}${g}`, 1);         // at the cylinder valve / manifold
      put(`gp90|${dn}${g}`, 1);                                  // the top of the riser
    } else if(E.kind === "run"){
      const on = dwGpDn(E.o);
      put(on === dn ? `gpt|${dn}${g}` : `gprt|${on}|${dn}${g}`, 1);
    } else if(E.kind === "open") put(`gpcap|${dn}${g}`, 1);
  });
  // joints of pipe ends, counted once, on the last pipe drawn to each
  (N.joints || []).forEach(J => {
    if(Math.max.apply(null, J.map(j => j.i)) !== i0) return;
    const S = J.map(j => j.dn).sort((a, b) => b - a), n = S.length;
    if(n === 2){
      let t = Math.abs(J[0].a - J[1].a) * 180 / Math.PI; if(t > 180) t = 360 - t;
      const turn = 180 - t;                                      // 0: straight on
      if(turn >= 10) put(`gp${turn <= 60 ? 45 : 90}|${S[0]}${g}`, 1);
      if(S[0] !== S[1]) put(`gprd|${S[0]}|${S[1]}${g}`, 1); else if(turn < 10) put(`gpcp|${S[0]}${g}`, 1);
      return;
    }
    for(let k = 2; k < n; k++) put(S[k] === S[0] ? `gpt|${S[0]}${g}` : `gprt|${S[0]}|${S[k]}${g}`, 1);
    if(S[1] !== S[0] && S[1] !== S[n - 1]) put(`gprd|${S[0]}|${S[1]}${g}`, 1);
  });
  // nozzles this pipe carries
  let nzHere = 0;
  Object.keys(N.noz).forEach(id => {
    const Z = N.noz[id]; if(Z.c !== c) return;
    const O = dwGpNozOpts(Z.it); nzHere++;
    if(Z.run) put(`gptn|${dn}${g}`, 1);
    else if(Z.ends.length >= 2){
      const big = Math.max.apply(null, Z.ends.map(j => dwGpDn(j.c)));
      put(`gptn|${big}${g}`, Z.ends.length - 1);
      const small = Math.min.apply(null, Z.ends.map(j => dwGpDn(j.c)));
      if(small !== big) put(`gprd|${big}|${small}${g}`, 1);
    } else if(O.or !== "sw") put(`gp90|${dn}${g}`, 1);
    put(`gpnp|${dn}|${O.drop}${g}`, 1);
  });
  // stock lengths and hangers
  const L = dwCableLen(c, d);
  if(L.ok){
    const tot = L.plan + L.vert;
    const cp = Math.max(0, Math.ceil(tot / DW_GP_STOCK) - 1); if(cp) put(`gpcp|${dn}${g}`, cp);
    const sp = dn <= 25 ? 2.1 : dn <= 50 ? 3.0 : dn <= 80 ? 3.7 : 4.3;
    put(`gsh|${dn}`, Math.ceil(tot / sp) + 1 + nzHere);
  } else if(nzHere) put(`gsh|${dn}`, nzHere);
}
dwGsAcc = function(c, d, put){ if(dwGpIsPipe(c)) dwGpFit(c, d, put); };

function _dwGpGrade(dn, gal){
  const s = dn <= 50 ? "threaded, 3000 lb forged steel (ASME B16.11)" : "butt-weld, ASTM A234 WPB (ASME B16.9)";
  return gal ? s.replace("forged steel", "forged steel, galvanised").replace("WPB", "WPB, galvanised") : s;
}
const _dwGpAccLb = dwCbAccLb;
dwCbAccLb = function(k, d){
  const own = ((d && d.cat) || {})[k];
  if(own && own.lb) return own.lb;
  const p = k.split("|"), gal = p[p.length - 1] === "g", a = Number(p[1]), b = Number(p[2]);
  switch(p[0]){
    case "gp90": return `Elbow 90° DN${a}, ${_dwGpGrade(a, gal)}`;
    case "gp45": return `Elbow 45° DN${a}, ${_dwGpGrade(a, gal)}`;
    case "gpt": return `Equal tee DN${a}, ${_dwGpGrade(a, gal)}`;
    case "gprt": return `Reducing tee DN${a} × DN${b}, ${_dwGpGrade(a, gal)}`;
    case "gptn": return `Tee DN${a} for a nozzle drop (branch size by the hydraulic calculation), ${_dwGpGrade(a, gal)}`;
    case "gprd": return `Concentric reducer DN${a} × DN${b}, ${_dwGpGrade(a, gal)}`;
    case "gpcp": return `Coupling DN${a}, ${_dwGpGrade(a, gal)}`;
    case "gpcap": return `Cap DN${a}, ${_dwGpGrade(a, gal)}`;
    case "gpun": return `Union DN${a} at the cylinder, ${_dwGpGrade(a, gal)}`;
    case "gpfl": return `Flange pair DN${a} at the cylinder, ASME B16.5 Class 300, gasket and bolts`;
    case "gpnp": return `Nozzle drop nipple DN${a} × ${b} mm, Sch 80${gal ? ", galvanised" : ""}`;
    case "gsh": return `Pipe hanger DN${a} (spacing per ASME B31.1, and one within 300 mm of each nozzle)`;
  }
  return _dwGpAccLb(k, d);
};

// ── Accessories at the cylinders (the whole drawing) ───────────────────────
function dwGpCyls(d){ return (d.items || []).filter(it => it.k === "sup_cyl" || it.k === "dc_fm200"); }
function dwGpSysAuto(d){
  const C = dwGpCyls(d), n = C.length, rooms = typeof dwGsRooms === "function" ? dwGsRooms(d) : [];
  if(!n) return {hose:0, cv:0, man:0, sel:0, n:0};
  // v347: a bank is the cylinders of one room, or those that stand outside the rooms. Two
  // rooms with a cylinder each were given a manifold and two check valves they do not have.
  const bank = {};
  C.forEach(it => { const z = rooms.find(r => dwGsInRoom(it, r, d)), k = z ? z.id : ""; bank[k] = (bank[k] || 0) + 1; });
  const B = Object.keys(bank).map(k => bank[k]).filter(v => v > 1), none = rooms.filter(z => !bank[z.id]).length;
  return {hose:n, cv:B.reduce((a, v) => a + v, 0), man:B.length, sel:!none || rooms.length < 2 ? 0 : !bank[""] ? rooms.length : none > 1 ? none : 0, n};
}
function dwGpSys(d){
  const A = dwGpSysAuto(d), X = d.gpX || {}, o = {};
  ["hose", "cv", "man", "sel"].forEach(k => { o[k] = X[k] != null ? Math.max(0, Number(X[k]) || 0) : A[k]; });
  o.n = A.n; o.auto = A;
  return o;
}
const DW_GP_SYS_LB = {
  hose:"Flexible discharge hose, cylinder valve to pipe / manifold (maker's)",
  cv:"Check valve at the manifold inlet, one per cylinder (maker's)",
  man:"Discharge manifold with safety outlet, for the cylinder bank (maker's)",
  sel:"Selector valve with actuator, one per protected room on a shared bank (maker's)"};
const _dwGpGsBoq = dwGsBoq;
dwGsBoq = function(d, add){
  _dwGpGsBoq(d, add);
  const S = dwGpSys(d);
  Object.keys(DW_GP_SYS_LB).forEach(k => { if(S[k] > 0) add("gpsys|" + k, ["", DW_GP_SYS_LB[k], "", DW_SYS.sup.lb, "No.", S[k]]); });
};
window.dwGpSetX = function(k, v){
  const E = _dwE; if(!E || !E.canEdit || !DW_GP_SYS_LB[k]) return;
  dwEdBegin();
  const d = E.d, X = Object.assign({}, d.gpX || {});
  if(v === "" || v == null) delete X[k]; else X[k] = Math.max(0, Math.round(Number(v) || 0));
  if(Object.keys(X).length) d.gpX = X; else delete d.gpX;
  dwEdChanged(); dwEdPanel();
};

// ── Joining loose ends (only when the user taps the button) ────────────────
function _dwGpJoin(d){
  const N = dwGpNet(d); let n = 0;
  N.pipes.forEach(c => N.ends[c.id].forEach((E, e) => {
    const p = c.pts, k = e ? p.length - 2 : 0;
    if(E.kind === "item" && E.loose){
      p[k] = dwRound(Number(E.it.x) || 0, 4); p[k + 1] = dwRound(Number(E.it.y) || 0, 4);
      if(e) c.to = E.it.id; else c.from = E.it.id; n++;
    } else if(E.kind === "run" && E.gap > 1e-6){ p[k] = dwRound(E.at[0], 4); p[k + 1] = dwRound(E.at[1], 4); n++; }
    else if(E.kind === "end" && E.gap > 1e-6){ const q = _dwGpEndPt(E.o, E.oe); p[k] = q[0]; p[k + 1] = q[1]; n++; }
  }));
  return n;
}
window.dwGpJoinAll = function(){
  const E = _dwE; if(!E || !E.canEdit) return;
  if(!dwGpLoose(E.d)) return typeof saveToast === "function" && saveToast("Every pipe end is already joined");
  dwEdBegin();
  const n = _dwGpJoin(E.d);
  dwEdChanged(); dwEdPanel();
  if(typeof saveToast === "function") saveToast(`${n} pipe end${n === 1 ? "" : "s"} joined ✓`);
};
// A new pipe whose end stops near a nozzle or the cylinder joins it.
const _dwGpCbOnNew = dwCbOnNew;
dwCbOnNew = function(c, d){
  const w = _dwGpCbOnNew(c, d);
  if(dwGpIsPipe(c) && (c.pts || []).length >= 4){
    const tol = _dwGpTol(d), nodes = (d.items || []).filter(it => DW_GP_NODE.has(it.k));
    [0, 1].forEach(e => {
      if(e ? c.to : c.from) return;
      const pt = _dwGpEndPt(c, e); let bi = null, bd = Infinity;
      nodes.forEach(it => { const dd = Math.hypot(pt[0] - (Number(it.x) || 0), pt[1] - (Number(it.y) || 0)); if(dd < tol && dd < bd){ bd = dd; bi = it; } });
      if(!bi) return;
      const k = e ? c.pts.length - 2 : 0;
      c.pts[k] = dwRound(Number(bi.x) || 0, 4); c.pts[k + 1] = dwRound(Number(bi.y) || 0, 4);
      if(e) c.to = bi.id; else c.from = bi.id;
    });
  }
  return w;
};
// The pipe tool snaps wider to nozzles and the cylinder, and onto other pipes.
const _dwGpSnap = _dwSnapItem;
_dwSnapItem = function(w){
  const E = _dwE, s = _dwGpSnap(w);
  if(!E || !E.d) return s;
  const sel = E.sel && E.sel.t === "cable" ? (E.d.cables || []).find(x => x.id === E.sel.id) : null;
  const pipe = (E.mode === "cable" && (E.rtPipe || dwGpIsPipe({t:E.cableType}))) || (E.mode !== "cable" && dwGpIsPipe(sel));
  if(!pipe) return s;
  if(s && DW_GP_NODE.has(((E.d.items || []).find(x => x.id === s.id) || {}).k)) return s;
  const R = _dwRb(), tolN = Math.max(R * 2.6, 30 / E.s), tolP = Math.max(R * 1.3, 16 / E.s);
  let best = null, bd = Infinity;
  (E.d.items || []).forEach(it => {
    if(!DW_GP_NODE.has(it.k)) return;
    const dd = Math.hypot(w[0] - (Number(it.x) || 0), w[1] - (Number(it.y) || 0));
    if(dd < tolN && dd < bd){ bd = dd; best = {id:it.id, pos:[Number(it.x) || 0, Number(it.y) || 0]}; }
  });
  if(best) return best;
  if(s) return s;
  (E.d.cables || []).forEach(c => {
    if(!dwGpIsPipe(c) || c === sel) return;
    const p = c.pts || [];
    for(let i = 0; i < p.length; i += 2){ const dd = Math.hypot(w[0] - p[i], w[1] - p[i + 1]); if(dd < tolP && dd < bd){ bd = dd; best = {id:"", pos:[p[i], p[i + 1]]}; } }
    if(best) return;
    const q = _dwGpNear(c, w[0], w[1]);
    if(q && q.dist < tolP && q.dist < bd){ bd = q.dist; best = {id:"", pos:[q.x, q.y]}; }
  });
  return best;
};

// ── Checks ──────────────────────────────────────────────────────────────────
const DW_GP_STD = "NFPA 2001 / ISO 14520, maker's design manual";
const _dwGpChecks = dwCbChecks;
dwCbChecks = function(c, d){
  const out = _dwGpChecks(c, d);
  if(d && dwGpIsPipe(c)) dwGpNet(d).warn.filter(w => w.c === c).forEach(w => out.push({t:w.t, std:DW_GP_STD}));
  return out;
};
const _dwGpAllChecks = dwCbAllChecks;
dwCbAllChecks = function(d){
  const out = _dwGpAllChecks(d);
  dwGpNet(d).warn.filter(w => !w.c).forEach(w => out.push({c:null, lb:(w.it && w.it.tag) || "NOZZLE", w:{t:w.t, std:DW_GP_STD}}));
  return out;
};
const _dwGpGsCalc = dwGsCalc;
dwGsCalc = function(z, d){
  const G = _dwGpGsCalc(z, d);
  const N = dwGpNet(d), loose = (G.items || []).filter(it => it.k === "sup_noz" && !N.noz[it.id]).length;
  if(loose) G.warn.push(`${loose} nozzle${loose === 1 ? " is" : "s are"} not joined to the discharge pipe.`);
  return G;
};

// ── The plan: joins, tees and caps ──────────────────────────────────────────
const _dwGpCablePrims = dwCablePrims;
dwCablePrims = function(c, d, opt){
  const out = _dwGpCablePrims(c, d, opt);
  if(!d || !dwGpIsPipe(c) || (c.pts || []).length < 4) return out;
  const N = dwGpNet(d), T = DW_CABLES[c.t], col = (opt && opt.color) || T.c, R = dwSymR(d), E2 = N.ends[c.id] || [];
  E2.forEach((E, e) => {
    if(E.kind === "item" && E.gap > R * 0.05) out.push({t:"p", pts:[E.pt[0], E.pt[1], Number(E.it.x) || 0, Number(E.it.y) || 0], z:false, st:col, lw:0.6});
    else if(E.kind === "run"){
      if(E.gap > R * 0.05) out.push({t:"p", pts:[E.pt[0], E.pt[1], E.at[0], E.at[1]], z:false, st:col, lw:0.6});
      out.push({t:"c", x:E.at[0], y:E.at[1], r:R * 0.16, st:col, fi:col, lw:0.3});
    } else if(E.kind === "open"){
      const p = c.pts, n = p.length, ax = e ? p[n - 4] : p[2], ay = e ? p[n - 3] : p[3], L = Math.hypot(E.pt[0] - ax, E.pt[1] - ay) || 1;
      const nx = -(E.pt[1] - ay) / L * R * 0.3, ny = (E.pt[0] - ax) / L * R * 0.3;
      out.push({t:"p", pts:[E.pt[0] - nx, E.pt[1] - ny, E.pt[0] + nx, E.pt[1] + ny], z:false, st:col, lw:0.6});
    }
  });
  Object.keys(N.noz).forEach(id => {
    const Z = N.noz[id]; if(Z.c !== c || !Z.run) return;
    const x = Number(Z.it.x) || 0, y = Number(Z.it.y) || 0;
    if(Math.hypot(x - Z.pt[0], y - Z.pt[1]) > R * 0.05) out.push({t:"p", pts:[Z.pt[0], Z.pt[1], x, y], z:false, st:col, lw:0.6});
    out.push({t:"c", x:Z.pt[0], y:Z.pt[1], r:R * 0.16, st:col, fi:col, lw:0.3});
  });
  return out;
};

// ── Panels ──────────────────────────────────────────────────────────────────
function dwGpNozHTML(it){
  const E = _dwE, d = E.d, O = dwGpNozOpts(it), N = dwGpNet(d), Z = N.noz[it.id], p = it.p || {};
  const st = Z ? (Z.run ? `On the run of ${_dwEsc(Z.c.tag || "the pipe")}, with a tee` : `At the end of ${_dwEsc(Z.ends.map(j => j.c.tag || "a pipe").join(", "))}`) : "";
  return `<div class="dw-sec"><div class="dw-sh">Nozzle on the pipe</div><div class="dw-grid2">
    ${_dwFld("Direction", _dwSel("p.or", O.or, Object.keys(DW_GP_OR).map(k => [k, DW_GP_OR[k]]), true))}
    ${_dwFld("Drop nipple (mm)", _dwInp("p.drop", p.drop, "number", `placeholder="150"`))}</div>
    ${Z ? `<div class="dw-note">✓ ${st}.</div>` : `<div class="dw-warn">⚠ Not joined to a discharge pipe. Draw the pipe to it, or move its end onto it.</div>`}
    ${E.canEdit && dwGpLoose(d) ? `<div class="dw-acts"><button type="button" class="btn btn-sm btn-secondary" onclick="dwGpJoinAll()">🔗 Join loose pipe ends</button></div>` : ""}</div>`;
}
function dwGpCylHTML(it){
  const E = _dwE, d = E.d, S = dwGpSys(d), A = S.auto, X = d.gpX || {}, ro = !E.canEdit;
  const f = (k, lb) => _dwFld(lb, `<input type="number" min="0" step="1" value="${X[k] != null ? _dwEsc(X[k]) : ""}" placeholder="${A[k]}" ${ro ? "disabled" : `onchange="dwGpSetX(${jsArg(k)},this.value)"`}>`);
  void it;
  return `<div class="dw-sec"><div class="dw-sh">Connection to the pipe (all cylinders)</div><div class="dw-grid2">
    ${f("hose", "Discharge hoses")}${f("cv", "Check valves")}${f("man", "Manifolds")}${f("sel", "Selector valves")}</div>
    <div class="dw-note">Worked out from ${S.n} cylinder${S.n === 1 ? "" : "s"}: a hose each; where two or more stand together for a room, a check valve each and a manifold; a selector valve per room when one bank serves several rooms. Type a number to change it, clear it to go back.</div></div>`;
}
const _dwGpItemHTML = dwGsItemHTML;
dwGsItemHTML = function(it){
  const h = _dwGpItemHTML(it);
  if(it.k === "sup_noz") return h + dwGpNozHTML(it);
  if(it.k === "sup_cyl" || it.k === "dc_fm200") return h + dwGpCylHTML(it);
  return h;
};
const _dwGpRtCable = dwRtCableHTML;
dwRtCableHTML = function(c){
  const h = _dwGpRtCable(c);
  if(!dwGpIsPipe(c)) return h;
  const E = _dwE, d = E.d, N = dwGpNet(d), E2 = N.ends[c.id] || [];
  const one = x => x.kind === "item" ? (x.it.k === "sup_noz" ? `nozzle ${_dwEsc(x.it.tag || "")}` : `cylinder ${_dwEsc(x.it.tag || "")}`) + (x.loose ? " (near, not joined)" : "")
    : x.kind === "run" ? `a tee on ${_dwEsc(x.o.tag || "a pipe")}` : x.kind === "end" ? `${_dwEsc(x.o.tag || "a pipe")}, end to end` : "open (cap)";
  return h + `<div class="dw-sec"><div class="dw-sh">Joints</div><div class="dw-kv"><div><span>Start</span><b>${E2[0] ? one(E2[0]) : "—"}</b></div><div><span>End</span><b>${E2[1] ? one(E2[1]) : "—"}</b></div></div>
    <div class="dw-note">Elbows, tees, reducers, couplings, caps, the union at the cylinder, nozzle nipples and hangers are counted from the route in Accessories below; any count can be changed.</div>
    ${E.canEdit && dwGpLoose(d) ? `<div class="dw-acts"><button type="button" class="btn btn-sm btn-secondary" onclick="dwGpJoinAll()">🔗 Join loose pipe ends</button></div>` : ""}</div>`;
};
const _dwGpItemBoq = dwGsItemBoq;
dwGsItemBoq = function(it, d, add){
  if(it.k === "sup_noz"){
    const O = dwGpNozOpts(it), m = (it.p || {}).m || "", sp = (it.p || {}).sp || "";
    add(`sup_noz|${O.deg}|${O.or}|${m}${sp ? "|" + sp : ""}`, ["", `Discharge nozzle ${O.deg}° ${DW_GP_OR[O.or].replace(/ \(.*\)/, "").toLowerCase()}${sp === "cv" ? ", over the false ceiling" : sp === "fv" ? ", under the raised floor" : ""}, orifice by hydraulic calculation`, m, DW_SYS.sup.lb, "No.", 1]);
    return true;
  }
  return _dwGpItemBoq(it, d, add);
};
const _dwGpGsOnSet = dwGsOnSet;
dwGsOnSet = function(f, obj, val){
  _dwGpGsOnSet(f, obj, val);
  if(obj && obj.k === "sup_noz" && obj.p){
    if(obj.p.or === "pd") delete obj.p.or;
    if(obj.p.drop != null && !(Number(obj.p.drop) > 0)) delete obj.p.drop;
  }
};

// ── Fittings schedule: PDF sheet, Excel ─────────────────────────────────────
function dwGpRows(d){
  const W = [0.12, 0.1, 0.62, 0.16], rows = [];
  const pipes = (d.cables || []).filter(dwGpIsPipe);
  if(!pipes.length) return {w:W, rows};
  rows.push({hd:["PIPE", "SIZE", "FITTINGS AND ACCESSORIES", "QTY"]});
  pipes.forEach(c => {
    const A = dwCbAcc(c, d).rows.filter(r => r.q > 0);
    if(!A.length) rows.push([c.tag || "", "DN" + dwGpDn(c), "—", ""]);
    A.forEach((r, i) => rows.push([i ? "" : c.tag || "", i ? "" : "DN" + dwGpDn(c), dwCbAccLb(r.k, d) + (r.set ? " (set by hand)" : ""), String(r.q)]));
  });
  const S = dwGpSys(d);
  Object.keys(DW_GP_SYS_LB).forEach(k => { if(S[k] > 0) rows.push(["SYSTEM", "", DW_GP_SYS_LB[k], String(S[k])]); });
  _dwCbLines("Fittings are counted from the drawn route. Pipe and nozzle sizes, and the final fittings list, come from the maker's certified hydraulic calculation.").forEach(t => rows.push(["NOTE", t, "", ""]));
  return {w:W, rows};
}
if(typeof DW_MEP_SHEETS !== "undefined") DW_MEP_SHEETS.gpf = {lb:"Gas pipe fittings", table:true, ck:"Gas pipe fittings"};
const _dwGpSheetPages = dwGsSheetPages;
dwGsSheetPages = function(d, kind, per){
  if(kind === "gpf"){ const R = dwGpRows(d).rows; return R.length ? dwMepChunks(R, per) : []; }
  return _dwGpSheetPages(d, kind, per);
};
const _dwGpPaint = dwGsPaint;
dwGsPaint = function(P, d, kind, chunk, A, f){ if(kind === "gpf") dwMepTable(P, dwGpRows(d).w, chunk, A, f); else _dwGpPaint(P, d, kind, chunk, A, f); };
const _dwGpEmpty = dwGsEmptyNote;
dwGsEmptyNote = function(kind){ return kind === "gpf" ? "No discharge pipe yet. Draw one from the cylinder with the red pipe tool." : _dwGpEmpty(kind); };
const _dwGpMenu = dwGsMenuItems;
dwGsMenuItems = function(d, ed){
  const out = _dwGpMenu(d, ed), n = (d.cables || []).filter(dwGpIsPipe).length;
  if(n) out.push({v:"cb_gpf", label:`⊥ Gas pipe fittings (${n} pipe${n === 1 ? "" : "s"})`});
  return out;
};
const _dwGpSheets = dwGsSheets;
dwGsSheets = function(d, sheet){
  _dwGpSheets(d, sheet);
  const tot = {};
  (d.cables || []).filter(dwGpIsPipe).forEach(c => dwCbAcc(c, d).rows.forEach(r => { if(r.q > 0) tot[r.k] = (tot[r.k] || 0) + r.q; }));
  const S = dwGpSys(d), rows = Object.keys(tot).sort().map(k => [dwCbAccLb(k, d), tot[k]]);
  Object.keys(DW_GP_SYS_LB).forEach(k => { if(S[k] > 0) rows.push([DW_GP_SYS_LB[k], S[k]]); });
  sheet("Pipe fittings", "Gas discharge pipe fittings and accessories (from the drawn route)", ["Item", "Qty"], rows);
};

// ════════════════════════════════════════════════════════════════════════════
//  3D: nozzles on their drops, tees, caps, the hose at the cylinder
// ════════════════════════════════════════════════════════════════════════════
function _dw3GpMaps(d){
  const trays = {}, items = {};
  (d.trays || []).forEach(t => { trays[t.id] = t; });
  (d.items || []).forEach(it => { items[it.id] = it; });
  return {trays, items};
}
function _dw3GpZ(c, d, ceilOf){ const M = _dw3GpMaps(d); return _dw3RtCabZ(c, DW_CABLES[c.t], M.trays, M.items, {}, ceilOf); }
function _dw3GpR(c){ const P = dwRtPipe(c); return Math.max(P ? P.od / 2000 : 0.017, 0.015); }
function dw3GpNoz(root, it, col, X, Y, mat, ceilOf){
  if(typeof _dw3MdKit !== "function" || typeof _dw3 === "undefined" || !_dw3 || !_dw3.d) return false;
  const d = _dw3.d, Z = dwGpNet(d).noz[it.id]; if(!Z) return false;
  const K = _dw3MdKit(mat), O = dwGpNozOpts(it), zp = _dw3GpZ(Z.c, d, ceilOf), r = _dw3GpR(Z.c), red = DW_CABLES[Z.c.t].c;
  if(_dw3.opt && _dw3.opt.cut && zc > (typeof dw3CutH === "function" ? dw3CutH() : 1.2)) return true;
  const nx = X(Number(it.x) || 0), ny = Y(Number(it.y) || 0), jx = X(Z.pt[0]), jy = Y(Z.pt[1]), gap = Math.hypot(nx - jx, ny - jy); let dr = O.drop / 1000, zc = zp;
  // v382: over the false ceiling the nozzle stays over it, under the raised floor it goes down into that space (155)
  const sp = typeof ceSp === "function" ? ceSp(it) : "", slab = sp === "cv" ? ceSlab(d, Number(it.x) || 0, Number(it.y) || 0) : 0, un = sp === "fv" ? dw3pVoid(d, Number(it.x) || 0, Number(it.y) || 0) : 0;
  if(slab){ const h = ceilOf(Number(it.x) || 0, Number(it.y) || 0), lo = h + 0.11 + 0.04; if(zp > h) dr = Math.max(0.03, Math.min(dr, zp - lo)); else { O.or = "up"; dr = Math.max(0.05, Math.min(h + (slab - h) * 0.45, slab - 0.2) - zp); } }
  else if(un > 0){ O.or = "pd"; dr = Math.max(0.05, zp - Math.max(0.16, un * 0.55)); }
  if(gap > 0.01) K.rod(root, [jx, jy, zc], [(nx - jx) / gap, (ny - jy) / gap, 0], gap, r, red);
  if(Z.run) K.sph(root, jx, jy, zc, r * 1.35, red);                       // the tee
  K.sph(root, nx, ny, zc, r * 1.25, red);                                  // the elbow or tee at the drop
  const g = new THREE.Group(), nr = Math.min(r, 0.016);
  const head = () => { K.cyl(g, 0, 0, -0.04, 0.012, 0.04, "#B08D57"); K.cyl(g, 0, 0, -0.1, 0.022, 0.06, "#B08D57"); K.cyl(g, 0, 0, -0.112, 0.048, 0.012, "#B08D57"); };
  if(O.or === "sw"){
    const a = (Number(it.a) || 0) * Math.PI / 180, vx = Math.cos(a), vy = Math.sin(a);
    K.rod(root, [nx, ny, zc], [vx, vy, 0], dr, nr, red);
    head();
    g.rotation.y = -Math.PI / 2;
    const h = new THREE.Group(); h.add(g); h.rotation.z = a;
    h.position.set(nx + vx * dr, ny + vy * dr, zc); root.add(h);
  } else {
    const up = O.or === "up", z1 = up ? zc + dr : zc - dr;
    K.rod(root, [nx, ny, zc], [0, 0, up ? 1 : -1], dr, nr, red);
    head();
    if(up) g.rotation.x = Math.PI;
    g.position.set(nx, ny, z1); root.add(g);
  }
  void col;
  return true;
}
const _dw3GpRtItem = dw3RtItem;
dw3RtItem = function(root, it, col, X, Y, mat, z, ceilOf){
  if(it.k === "sup_noz" && dw3GpNoz(root, it, col, X, Y, mat, ceilOf)) return true;
  return _dw3GpRtItem(root, it, col, X, Y, mat, z, ceilOf);
};
// Called from 47 after the cables: tees, caps and the hose at the cylinder.
function dw3GpFit(root, X, Y, mat, ceilOf){
  if(typeof _dw3MdKit !== "function") return;
  const d = _dw3.d, N = dwGpNet(d), K = _dw3MdKit(mat), cut = (typeof dw3CutH === "function" ? dw3CutH() : (_dw3.opt && _dw3.opt.cut ? 1.2 : Infinity));
  N.pipes.forEach(c => {
    const zc = _dw3GpZ(c, d, ceilOf); if(zc > cut) return;
    const r = _dw3GpR(c), red = DW_CABLES[c.t].c;
    (N.ends[c.id] || []).forEach(E => {
      if(E.kind === "run" || E.kind === "end"){
        const at = E.kind === "run" ? E.at : _dwGpEndPt(E.o, E.oe), ax = X(at[0]), ay = Y(at[1]), px = X(E.pt[0]), py = Y(E.pt[1]), L = Math.hypot(ax - px, ay - py);
        if(L > 0.01) K.rod(root, [px, py, zc], [(ax - px) / L, (ay - py) / L, 0], L, r, red);
        K.sph(root, ax, ay, zc, r * 1.35, red);
      } else if(E.kind === "open"){
        K.sph(root, X(E.pt[0]), Y(E.pt[1]), zc, r * 1.2, "#7F1D1D");
      } else if(E.kind === "item" && E.it.k !== "sup_noz"){
        const x = X(Number(E.it.x) || 0), y = Y(Number(E.it.y) || 0), ez = _dw3RtEndZ(E.it, ceilOf);
        if(E.loose && E.gap > 1e-6){ const px = X(E.pt[0]), py = Y(E.pt[1]), L = Math.hypot(x - px, y - py); if(L > 0.01) K.rod(root, [px, py, zc], [(x - px) / L, (y - py) / L, 0], L, r, red); }
        if(E.loose && ez != null && ez < zc - 0.05) K.rod(root, [x, y, zc], [0, 0, -1], zc - ez, r, red);    // the riser 47 draws only for a linked end
        K.sph(root, x, y, zc, r * 1.25, red);                               // the elbow at the top of the riser
        if(ez != null && ez < zc){
          K.rod(root, [x, y, ez], [0, 0, 1], Math.min(0.45, zc - ez), r * 1.15, "#263238");   // flexible hose
          K.box(root, x, y, ez + 0.45 < zc ? ez + 0.45 : ez, 0.07, 0.07, 0.06, "#455A64");      // union / check valve
        }
      }
    });
  });
}

// ════════════════════════════════════════════════════════════════════════════
//  FIRE-RATED DOORS (v316): data centre and gas-protected rooms
//  A door with a fire rating is a fire door set: its standard (EN 1634-1 or
//  UL 10C / NFPA 80), leaf, frame and hardware are counted, and a door into
//  a gas-protected room gets an automatic drop seal so the room holds the
//  agent. Nothing is stored until the user changes an option.
// ════════════════════════════════════════════════════════════════════════════
if(typeof DW_FIRE !== "undefined" && !DW_FIRE.some(f => f[0] === "180")) DW_FIRE.push(["180", "EI 180"]);
const DW_FD_STD = {en:"EN 1634-1 (EI)", ul:"UL 10C / NFPA 80"};
const DW_FD_MAT = {steel:"Steel", timber:"Timber", glazed:"Steel with fire-rated glass"};
const DW_FD_EXIT = {lever:"Lever handle, emergency exit (EN 179)", panic:"Panic bar (EN 1125)"};
const DW_FD_UL = {"30":"½ h (30 min)", "60":"1 h (60 min)", "90":"1½ h (90 min)", "120":"2 h (120 min)", "180":"3 h (180 min)"};
const DW_FD_SYS = "Fire-rated doors";
function dwFdRating(o){
  if(!o || !o.fr) return "";
  return o.fs === "ul" ? `${DW_FD_UL[o.fr] || o.fr + " min"}, UL 10C` : `EI ${o.fr}`;
}
// The gas-protected room a door opens into, if any.
function dwFdGasRoom(o, d, oi){ return dwFdGasRooms(o, d, oi)[0] || null; }
// v347: both of them for a door between two such rooms: only the first was told that it is not fire-rated
function dwFdGasRooms(o, d, oi){
  if(typeof dwGsRooms !== "function") return [];
  const rooms = dwGsRooms(d); if(!rooms.length) return [];
  oi = oi || dwArchModel(d).O.get(o.id); if(!oi) return [];
  const r = oi.r, u = dwUpm(d) || 1, off = 0.3 * u;
  const pts = [_dwaPt(r, oi.at, r.L + off), _dwaPt(r, oi.at, -r.R - off)];
  return rooms.filter(z => pts.some(p => _dwInPoly(p[0], p[1], z.pts || [])));
}
function dwFdOpts(o, d, oi){
  const st = o.st || "single", swing = st === "single" || st === "double", leaves = st === "double" ? 2 : 1;
  const gas = dwFdGasRoom(o, d, oi), ht = Number(o.ht) > 0 ? Number(o.ht) : 2.1;
  return {on:!!o.fr && st !== "open", std:o.fs === "ul" ? "ul" : "en", mat:DW_FD_MAT[o.fm] ? o.fm : "steel",
    exit:DW_FD_EXIT[o.fx] ? o.fx : (leaves === 2 ? "panic" : "lever"), ds:o.fds != null ? !!o.fds : !!gas, vp:!!o.fvp, ho:!!o.fho,
    swing, leaves, hinges:swing ? leaves * (ht > 2.1 ? 4 : 3) : 0, gas, ht};
}
// The parts of one fire door: [key, label, qty].
function dwFdBom(o, d, oi){
  const O = dwFdOpts(o, d, oi); if(!O.on) return [];
  const out = [], put = (k, lb, n) => { if(n > 0) out.push([k, lb, n]); };
  if(O.swing){
    put("fd|hinge", "Fire-rated hinge, stainless steel (EN 1935, CE marked)", O.hinges);
    put("fd|closer", "Overhead door closer, sized to the leaf (EN 1154)", O.leaves);
    if(O.leaves === 2) put("fd|coord", "Door coordinator for the pair, closes the leaves in order (EN 1158)", 1);
    if(O.exit === "panic") put("fd|panic", "Panic exit bar (EN 1125)", O.leaves);
    else { put("fd|lever", "Lever handle emergency exit device (EN 179)", 1); if(O.leaves === 2) put("fd|bolt", "Flush bolts for the inactive leaf", 1); }
    if(O.ho) put("fd|hold", "Electromagnetic hold-open, released by the fire alarm (EN 1155)", O.leaves);
  } else put("fd|rel", "Release on fire alarm with fusible link, for the sliding or rolling fire door", 1);
  put("fd|seal", "Intumescent and smoke seal set to the frame (Sa)", 1);
  if(O.ds) put("fd|drop", "Automatic drop seal at the threshold (gas-tight, for the protected room)", O.leaves);
  if(O.vp) put("fd|vp", "Fire-rated vision panel, same rating as the door", O.leaves);
  put(O.ho ? "fd|sgnA" : "fd|sgn", O.ho ? "\"Automatic fire door — keep clear\" sign (ISO 7010 / BS 5499)" : "\"Fire door — keep shut\" sign (ISO 7010 / BS 5499)", 2);
  return out;
}
function dwFdSetLb(o, O){
  const st = (DW_DOOR_ST[o.st] || DW_DOOR_ST.single).lb.toLowerCase(), wd = Math.round((Number(o.wd) || 0.9) * 1000), ht = Math.round(O.ht * 1000);
  const fin = typeof dwDoorColName === "function" ? `, finish ${dwDoorColName(o)}` : "";                 // v317: the door's colour
  return `Fire-rated ${DW_FD_MAT[O.mat].toLowerCase()} door set, ${st}, ${dwFdRating(o)}${O.std === "en" ? " (EN 1634-1)" : ""}, ${wd} × ${ht} mm, with frame${fin}`;
}
function dwFdList(d){
  if(!(d.opens || []).length || typeof dwArchModel !== "function") return [];
  const m = dwArchModel(d);
  return (d.opens || []).filter(o => o.k !== "win" && o.fr && o.st !== "open").map(o => ({o, oi:m.O.get(o.id)})).filter(x => x.oi);
}
function dwFdBoq(d, add){
  _dwFdHook();
  dwFdList(d).forEach(({o, oi}) => {
    const O = dwFdOpts(o, d, oi);
    add(`fd|set|${o.st || "single"}|${o.fr}|${O.std}|${O.mat}|${o.wd || 0.9}|${O.ht}|${o.col || ""}`, ["", dwFdSetLb(o, O), "", DW_FD_SYS, "Set", 1]);
    dwFdBom(o, d, oi).forEach(r => add(r[0], ["", r[1], "", DW_FD_SYS, "No.", r[2]]));
  });
}
const _dwFdGsBoq = dwGsBoq;
dwGsBoq = function(d, add){ _dwFdGsBoq(d, add); dwFdBoq(d, add); };
// The door schedule and the door panel live in the Building files (30, 31).
// They are hooked once those files are there, so a Building file that has
// to be fetched again after a dropped connection still gets the hooks and
// this file never stops at load.
let _dwFdOpenRows = null;
let _dwFdArchProps = null;
function _dwFdHook(){
  if(!_dwFdOpenRows && typeof dwOpenRows === "function"){
    _dwFdOpenRows = dwOpenRows;
    // Door schedules show the rating in its own standard.
    dwOpenRows = function(d, kind){
      const R = _dwFdOpenRows(d, kind);
      if(kind !== "win") R.forEach(x => { if(x.o && x.o.fr) x.fire = dwFdRating(x.o); });
      return R;
    };
  }
  if(!_dwFdArchProps && typeof dwArchPropsHTML === "function"){
    _dwFdArchProps = dwArchPropsHTML;
    dwArchPropsHTML = function(obj){
      const h = _dwFdArchProps(obj), E = _dwE;
      if(!E || !E.sel || E.sel.t !== "open" || !obj || obj.k === "win") return h;
      const mark = `<div class="dw-sec"><div class="dw-sh">Position</div>`, add = dwFdHTML(obj);
      return add && h.includes(mark) ? h.replace(mark, add + mark) : h;
    };
  }
}
// Fire door schedule (PDF and Excel).
function dwFdRows(d){
  const W = [0.08, 0.16, 0.12, 0.13, 0.15, 0.36], rows = [], L = dwFdList(d);
  if(!L.length) return {w:W, rows};
  rows.push({hd:["MARK", "TYPE", "SIZE (mm)", "RATING", "ROOMS", "HARDWARE"]});
  _dwFdHook();
  const R = _dwFdOpenRows ? _dwFdOpenRows(d, "door") : [];
  L.forEach(({o, oi}) => {
    const O = dwFdOpts(o, d, oi), x = R.find(r => r.o === o) || {};
    const hw = dwFdBom(o, d, oi).map(b => `${b[2]} × ${b[1].replace(/ \(.*?\)/g, "").replace(/,.*$/, "")}`).join("; ");
    _dwCbLines(hw, 70).forEach((t, i) => rows.push(i ? ["", "", "", "", "", t] : [o.tag || "", `${DW_FD_MAT[O.mat]}, ${(DW_DOOR_ST[o.st] || DW_DOOR_ST.single).lb.toLowerCase()}`,
      `${Math.round((Number(o.wd) || 0.9) * 1000)} × ${Math.round(O.ht * 1000)}`, dwFdRating(o), x.rooms || "", t]));
  });
  _dwCbLines("Door, frame, glass and hardware are one certified set: use only parts listed on the door maker's fire test certificate. Doors into a gas-protected room must be tight enough to pass the room integrity test.").forEach(t => rows.push(["NOTE", t, "", "", "", ""]));
  return {w:W, rows};
}
if(typeof DW_MEP_SHEETS !== "undefined") DW_MEP_SHEETS.fds = {lb:"Fire door schedule", table:true, ck:"Fire door schedule"};
const _dwFdSheetPages = dwGsSheetPages;
dwGsSheetPages = function(d, kind, per){
  if(kind === "fds"){ const R = dwFdRows(d).rows; return R.length ? dwMepChunks(R, per) : []; }
  return _dwFdSheetPages(d, kind, per);
};
const _dwFdPaint = dwGsPaint;
dwGsPaint = function(P, d, kind, chunk, A, f){ if(kind === "fds") dwMepTable(P, dwFdRows(d).w, chunk, A, f); else _dwFdPaint(P, d, kind, chunk, A, f); };
const _dwFdEmpty = dwGsEmptyNote;
dwGsEmptyNote = function(kind){ return kind === "fds" ? "No fire-rated door yet. Give a door a fire rating in the Build tools." : _dwFdEmpty(kind); };
const _dwFdMenu = dwGsMenuItems;
dwGsMenuItems = function(d, ed){
  const out = _dwFdMenu(d, ed), n = dwFdList(d).length;
  if(n) out.push({v:"cb_fds", label:`🚪 Fire door schedule (${n})`});
  return out;
};
const _dwFdSheets = dwGsSheets;
dwGsSheets = function(d, sheet){
  _dwFdSheets(d, sheet);
  sheet("Fire doors", "Fire-rated doors and their hardware", ["Mark", "Type", "Width (mm)", "Height (mm)", "Rating", "Standard", "Rooms", "Gas room", "Hardware"],
    dwFdList(d).map(({o, oi}) => { const O = dwFdOpts(o, d, oi), x = _dwFdOpenRows(d, "door").find(r => r.o === o) || {};
      return [o.tag || "", `${DW_FD_MAT[O.mat]}, ${(DW_DOOR_ST[o.st] || DW_DOOR_ST.single).lb.toLowerCase()}`, Math.round((Number(o.wd) || 0.9) * 1000), Math.round(O.ht * 1000),
        dwFdRating(o), DW_FD_STD[O.std], x.rooms || "", O.gas ? (O.gas.lb || "Yes") : "", dwFdBom(o, d, oi).map(b => `${b[2]} × ${b[1]}`).join("; ")]; }));
};
// Gas room check: its doors are fire-rated and sealed.
const _dwFdGsCalc = dwGsCalc;
dwGsCalc = function(z, d){
  const G = _dwFdGsCalc(z, d);
  if(typeof dwArchModel !== "function" || !(d.opens || []).length) return G;
  const m = dwArchModel(d);
  (d.opens || []).forEach(o => {
    if(o.k === "win" || o.st === "open") return;
    const oi = m.O.get(o.id); if(!oi) return;
    if(!dwFdGasRooms(o, d, oi).some(g => g.id === z.id)) return;
    const tag = o.tag || "A door";
    if(!o.fr) G.warn.push(`${tag} into this room is not fire-rated.`);
    else if(!dwFdOpts(o, d, oi).ds) G.warn.push(`${tag} has no drop seal: the room has to hold the agent (room integrity test, NFPA 2001 / ISO 14520).`);
  });
  return G;
};
// The door panel: fire door options under the rating.
function dwFdHTML(o){
  const E = _dwE, d = E.d, ed = E.canEdit, oi = dwArchModel(d).O.get(o.id), O = dwFdOpts(o, d, oi);
  const sel = (f, v, M) => `<select ${ed ? `onchange="dwFdSet(${jsArg(f)},this.value)"` : "disabled"}>${Object.keys(M).map(k => `<option value="${k}" ${k === v ? "selected" : ""}>${_dwEsc(M[k])}</option>`).join("")}</select>`;
  const chk = (f, v, lb) => `<label class="dw-tg"><input type="checkbox" ${v ? "checked" : ""} ${ed ? `onchange="dwFdSet(${jsArg(f)},this.checked)"` : "disabled"}><span>${lb}</span></label>`;
  if(!O.on) return O.gas && o.st !== "open" ? `<div class="dw-sec"><div class="dw-warn">⚠ This door opens into the gas-protected room ${_dwEsc(O.gas.lb || "")}: give it a fire rating so its seals are counted.</div></div>` : "";
  const bom = dwFdBom(o, d, oi);
  return `<div class="dw-sec"><div class="dw-sh">Fire door ${_dwEsc(dwFdRating(o))}</div><div class="dw-grid2">
    ${_dwFld("Standard", sel("fs", O.std, DW_FD_STD))}${_dwFld("Door", sel("fm", O.mat, DW_FD_MAT))}
    ${O.swing ? _dwFld("Exit device", sel("fx", O.exit, DW_FD_EXIT)) : ""}</div>
    <div class="dw-tgs">${chk("fds", O.ds, "Drop seal (gas-tight)")}${chk("fvp", O.vp, "Vision panel")}${O.swing ? chk("fho", O.ho, "Hold open, release on fire alarm") : ""}</div>
    ${O.gas ? `<div class="dw-note">Opens into the gas-protected room ${_dwEsc(O.gas.lb || "")}${O.ds ? ", so it has a drop seal" : ""}.</div>` : ""}
    <div class="dw-note">${_dwEsc(bom.map(b => `${b[2]} × ${b[1]}`).join("; "))}. Use only hardware listed on the door maker's fire certificate.</div></div>`;
}
_dwFdHook();
if(typeof dwPropsHTML === "function"){
  const _dwFdProps = dwPropsHTML;
  dwPropsHTML = function(){ _dwFdHook(); return _dwFdProps.apply(this, arguments); };
}
window.dwFdSet = function(f, v){
  const E = _dwE, o = _dwSelObj(); if(!E || !E.canEdit || !o || E.sel.t !== "open" || !/^(fs|fm|fx|fds|fvp|fho)$/.test(f)) return;
  dwEdBegin();
  const def = dwFdOpts(Object.assign({}, o, {fs:undefined, fm:undefined, fx:undefined, fds:undefined, fvp:undefined, fho:undefined}), E.d);
  const want = f === "fs" ? v : f === "fm" ? v : f === "fx" ? v : !!v;
  const dv = {fs:def.std, fm:def.mat, fx:def.exit, fds:def.ds, fvp:def.vp, fho:def.ho}[f];
  if(want === dv) delete o[f]; else o[f] = want;
  dwEdChanged(); dwEdPanel();
};

// The last function of this file: APP_PARTS waits for it.
function _dwGpReady(){ return true; }
Object.assign(window, {dwGpSetX:window.dwGpSetX, dwGpJoinAll:window.dwGpJoinAll, dwFdSet:window.dwFdSet});
