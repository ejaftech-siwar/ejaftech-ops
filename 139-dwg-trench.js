// ═══════════════════════════════════════════════════════════════════════════
//  GIRÊK · DRAWINGS — cables in the ground: the trench and its section (v376)
//
//  Between poles, buildings and towers the cables lie in the ground. Until v375 a
//  buried duct was a line on the plan and lay on the grass in 3D, and nothing said
//  how it is laid.
//   · A trench is drawn like a run of containment (33): its line, its surface, its
//     rule. Its depth, its width and its layers follow from what lies in it and
//     from the rule; every figure can be typed.
//   · Its section is a drawing to scale: what is over it, the soil put back in
//     layers, the warning tape, the tiles, the sand round the cables, the ducts
//     with the cables in them, the bed, with dimensions and the words for each.
//     It is on the sheet "Trench sections" and, with one button, a picture on the
//     plan. Trenches that are made alike share one section.
//   · The trenches of the ducts and buried cables of a drawing are dug with one
//     button. "In the ground" is one of the ways a system is installed (138).
//   · The 3D view shows the ground whole, as on the site. With "Hidden parts" the
//     trench stands open: its layers, the ducts and the cables in their places.
//
//  Data: a run of d.trays with t:"trench". z is below 0 for every reader that asks
//  whether a run is in the ground; the true depth comes from here (dwTnModel).
//  su: the surface over it ("" as the plan shows it) · st: the rule · hv: its power
//  cables are high voltage · in mm, only when typed: cv: from the ground to the
//  highest top, w, bd: the bed, cs: the sand over the top, tp: the tape over the
//  top, s1, s2: the surface and its base · nc: ducts in a row · ov: "side"|"over" ·
//  tl: "y"|"n" tiles · sr: "conc" · tw: the words on the tape · sa: where the
//  section is cut (0 to 1 of its length).
//  The picture of a section on the plan is a note with tn: the trench, sc: 1 to …
//
//  Figures and where they come from: see DW_TN_ST, DW_TN_SU and DW_TN. Where no
//  source was found the words say "usual practice".
// ═══════════════════════════════════════════════════════════════════════════

// ── The figures ─────────────────────────────────────────────────────────────
// side: clear beside what lies in it · wmin: no trench is dug narrower (National Grid CA6A/7) · gap: between ducts, and between cables side by side (EMSD CoP 2020: 50 mm between low voltage circuits) ·
// apart: power to low current, high voltage to others (EMSD CoP 2020) · conc: concrete round the ducts on every side (75 to 76 mm, duct bank specifications) · lift: the soil goes back in layers of so much ·
// tape: how wide a warning tape is · tile: how thick a cable tile is · deep: from here the sides must be held (OSHA 1926.652: 5 ft) · reach: what is so near beside a trench lies in it (m)
const DW_TN = {side:75, wmin:300, step:50, gap:50, apart:300, conc:75, lift:150, tape:150, tile:50, deep:1500, reach:0.4, ang:0.26, piece:0.5, none:110, z:-0.6};
const DW_TN_CL = ["green", "foot", "road", "farm"];
// What is over a trench. cl: the class the rules go by · L: from the top down [what it is, its words, mm]; the first and the last thickness can be typed. Paving: Bracknell Forest, Oxfordshire and Milton Keynes standard drawings;
// asphalt: Hertfordshire (footway), Southwark and Scotland's S6 (carriageway). Topsoil, gravel, concrete and the base under a road: usual practice
const DW_TN_SU = {
  bare: {lb:"Soil or sand, nothing on it", cl:"green", L:[]},
  grass:{lb:"Grass or planting", cl:"green", L:[["soil", "Topsoil", 150]]},
  grav: {lb:"Gravel", cl:"green", L:[["grav", "Gravel", 75]]},
  farm: {lb:"Farm land, ploughed", cl:"farm", L:[["soil", "Topsoil", 300]]},
  pave: {lb:"Footpath, interlock paving", cl:"foot", L:[["pave", "Paving blocks", 60], ["bed", "Sand bed", 30], ["base", "Sub-base", 150]]},
  asf:  {lb:"Footpath, asphalt", cl:"foot", L:[["asph", "Asphalt", 80], ["base", "Sub-base", 150]]},
  pvr:  {lb:"Drive or car park, interlock paving", cl:"road", L:[["pave", "Paving blocks", 80], ["bed", "Sand bed", 30], ["base", "Sub-base", 200]]},
  asph: {lb:"Road or car park, asphalt", cl:"road", L:[["asph", "Asphalt", 100], ["base", "Sub-base", 200]]},
  conc: {lb:"Concrete yard", cl:"road", L:[["conc", "Concrete", 150], ["base", "Sub-base", 150]]},
  slab: {lb:"Floor slab of a building", cl:"foot", L:[["conc", "Floor slab", 150], ["base", "Sub-base", 150]]}
};
// The depth to the highest top (mm), for DW_TN_CL: lv: power to 1000 V · hv: high voltage · tc: low current only · dc: power in a duct · bd, cs: sand under and over · tp: the tape over the top · ye: electricity is yellow with black words
const DW_TN_ST = {
  "": {lb:"Usual practice", lv:[600, 600, 800, 1000], hv:[750, 750, 800, 1000], bd:100, cs:100, tp:300, say:"usual practice: 600 mm, 800 mm under traffic (German guides to DIN VDE 0100-520), 1000 mm in farm land (SSEN)"},
  uk: {lb:"UK (SSEN, Openreach)", lv:[450, 450, 600, 1000], hv:[600, 600, 750, 1000], tc:[450, 350, 450, 1000], bd:75, cs:75, tp:150, ye:1, say:"SSEN cable laying guide; telecom ducts: Openreach duct laying guide"},
  nec:{lb:"USA (NEC Table 300.5)", lv:[600, 600, 600, 600], dc:[450, 450, 600, 450], hv:[750, 750, 800, 1000], bd:100, cs:100, tp:300, say:"NEC Table 300.5, for up to 1000 V", hvs:"over 1000 V is not in NEC Table 300.5: usual practice"},
  hk: {lb:"Hong Kong (EMSD code)", lv:[450, 450, 450, 450], hv:[750, 750, 750, 750], bd:100, cs:100, tp:300, say:"EMSD code of practice for the electricity (wiring) regulations, 2020"}
};
// Warning tape: electricity red, communication orange (APWA colour code); in the UK electricity yellow with black words (Street Works UK volume 1)
const DW_TN_TAPE = {pw:{c:"#D32F2F", i:"#FFFFFF", lb:"CAUTION: ELECTRIC CABLE BELOW"}, tc:{c:"#F57C00", i:"#FFFFFF", lb:"CAUTION: COMMUNICATION CABLE BELOW"}, ye:{c:"#FFD21F", i:"#1A1A2E"}};

// The colour of each layer in the section and in the list beside it
const DW_TN_KC = {soil:"#9A7B5B", grav:"#C9C4B9", base:"#C9C4B9", asph:"#55595E", pave:"#C9A389", bed:"#F8EBBE", sand:"#F8EBBE", conc:"#D5D9DA", fill:"#D2B98C", tile:"#B9573F", soil0:"#E3D3B2"};

// ── Its own numbers, and what it stands for ─────────────────────────────────
const _tnIs = t => !!t && t.t === "trench";
const _tnN = v => v == null || v === "" || !isFinite(Number(v)) || Number(v) < 0 ? null : Number(v);
const _tnUp = (v, s) => Math.ceil((v - 1e-6) / s) * s;
// Half its width as far as it is known before anything is laid in it (m)
function dwTnHalf(t){ return (_tnN(t.w) >= 100 ? Number(t.w) : DW_TN.wmin) / 2000; }
const _tnBur = t => !!t && !_tnIs(t) && (Number(t.z) < 0 || t.t === "conduit" && t.mat === "hdpe");
function dwTnRule(t){ return DW_TN_ST[t && t.st] || DW_TN_ST[""]; }
// How deep the top of such a thing has to lie. g: "pw" | "hv" | "tc", duct: it lies in one, cl: the class of the surface
function dwTnNeed(t, g, duct, cl){ const R = dwTnRule(t), i = Math.max(0, DW_TN_CL.indexOf(cl)); return (g === "hv" ? R.hv : g === "tc" ? R.tc || (duct && R.dc) || R.lv : duct && R.dc || R.lv)[i]; }

// ── What is over it on the plan ─────────────────────────────────────────────
const _TN_AREA = {grass:"grass", soil:"grass", farm:"farm", orch:"farm", sand:"bare", gravel:"grav", asph:"asph", pave:"pave", conc:"conc", path:"pave"};
// The surface at a point of the plan: a key of DW_TN_SU
function dwTnSurfAt(d, x, y, A){
  if(typeof dwRoomOfPt === "function" && (d.rooms || []).length && dwRoomOfPt(d, x, y)) return "slab"; const h = typeof dwRdTopAt === "function" && (d.items || []).some(i => typeof dwRdBig === "function" && dwRdBig(i)) ? dwRdTopAt(d, x, y) : 0; if(h > 0 && typeof DW_RD_Z !== "undefined") return h > (typeof _dwrGz0 === "function" ? _dwrGz0({x, y}, d) : 0) + DW_RD_Z + 0.03 ? "pave" : "asph";
  let s = "bare"; (A || _tnAreas(d)).forEach(q => { if(_dwInPoly(x, y, q.p)) s = q.s; }); return s;
}
function _tnAreas(d){
  return (d.items || []).filter(i => i.k === "site_area" || i.k === "pk_bays").map(i => { const p = i.p || {}; if(p.ty === "bnd") return null; let s = _TN_AREA[p.ty || "grass"]; if(i.k === "pk_bays"){ const f = typeof dwPkBays === "function" ? dwPkBays(i).surf : "asph"; s = f === "none" ? null : f === "pave" ? "pvr" : f === "grav" ? "grav" : "asph"; } const c = dwItemCorners(i, d); return s && c.length > 2 ? {s, p:c.flat()} : null; }).filter(Boolean);
}
// Along a trench: [{su, a, b}], each stretch of one surface, in metres along it. What is shorter than 0.6 m goes to the one before it
function dwTnSurfs(d, G, A){
  A = A || _tnAreas(d); const u = dwUpm(d) || 1, out = []; G.forEach(g => { const n = Math.max(1, Math.min(600, Math.ceil(g.L / 0.25))); for(let i = 0; i < n; i++){ const m = g.L * (i + 0.5) / n, s = dwTnSurfAt(d, (g.a[0] + g.ux * m) * u, (g.a[1] + g.uy * m) * u, A), l = out[out.length - 1], a = g.s0 + g.L * i / n, b = g.s0 + g.L * (i + 1) / n; if(l && l.su === s) l.b = b; else out.push({su:s, a, b}); } });
  for(let i = 0; i < out.length && out.length > 1;){ if(out[i].b - out[i].a >= 0.6){ i++; continue; } if(i){ out[i - 1].b = out[i].b; out.splice(i, 1); } else { out[1].a = out[0].a; out.splice(0, 1); } if(i && i < out.length && out[i - 1].su === out[i].su){ out[i - 1].b = out[i].b; out.splice(i, 1); } } return out;
}

// ── What lies in the ground ─────────────────────────────────────────────────
// Every line in the ground: {k: "d" a duct | "b" a run with straight sides | "c" a cable, o: the run or the cable, P, G: its points and legs (m), D, H: its outside (mm), n: so many side by side, g: "pw" | "tc", in: the cables in it, bur: all of it is in the ground, iv: where it lies in which trench}
function _tnLines(d, X){
  const u = X.u, R = new Map((d.trays || []).map(t => [t.id, t])), IN = new Map(), it = new Map((d.items || []).map(i => [i.id, i])), out = [], leg = P => { let s = 0; return _dwTpLegs(P).map(g => { const q = Object.assign(g, {s0:s}); s += g.L; return q; }); };
  X.cab.forEach(c => (c.tr || []).forEach(id => { if(!IN.has(id)) IN.set(id, []); IN.get(id).push(c); })); const kind = c => { const k = dwHdKind(c, dwHdSys(c, d, it)); return k === "pwr" ? "pw" : "tc"; };
  (d.trays || []).forEach(t => {
    if(!_tnBur(t) || (t.pts || []).length < 4) return; const P = _dwTpPts(t, u), G = leg(P), L = IN.get(t.id) || [], T = DW_TRAY[t.t] || DW_TRAY.conduit, w = Number(t.w) || T.dw, cd = t.t === "conduit"; if(!G.length) return;
    out.push({k:cd ? "d" : "b", o:t, P, G, D:w, H:cd ? w : Number(t.h) || T.dh, n:1, in:L, g:L.length ? L.some(c => kind(c) === "pw") ? "pw" : "tc" : t.svc === "pwr" || /^(pwr|lit)$/.test(t.sys || "") ? "pw" : "tc", bur:true, iv:[]});
  });
  X.cab.forEach(c => {
    const T = DW_CABLES[c.t] || {}; if((c.pts || []).length < 4 || c.fl || T.pipe || /^(fadss|ffig8)$/.test(c.t)) return; const own = c.cd && typeof dwCdOf === "function" ? dwCdOf(c) : null, tr = (c.tr || []).map(id => R.get(id)).filter(Boolean), z = Number(c.z), typed = c.z != null && c.z !== "" && isFinite(z) && z !== 0;
    const bur = typed ? z < 0 : !!(own && c.cd.m === "hdpe") || (tr.length ? tr.every(t => _tnIs(t) || _tnBur(t)) && _tnOut(d, c) : [c.from, c.to].some(id => /^ugr_/.test((it.get(id) || {}).k || ""))); if(!bur && !tr.some(t => _tnIs(t) || _tnBur(t))) return;
    const P = _dwTpPts(c, u), G = leg(P), od = _dwmOd(c), n = Math.max(1, typeof dwCbNq === "function" ? dwCbNq(c) : 1), D = own && own.r ? own.r * 2000 : od; if(G.length) out.push({k:own && own.r ? "d" : "c", c, o:c, P, G, D, H:D, n:own && own.r ? 1 : n, in:own && own.r ? [c] : [], g:kind(c), own:!!(own && own.r), bur, tr, iv:[]});
  }); return out;
}
// No point of a cable is in a room: all of it is outside
function _tnOut(d, c){ const p = c.pts || []; if(!(d.rooms || []).length) return true; for(let i = 0; i + 1 < p.length; i += 2) if(dwRoomOfPt(d, p[i], p[i + 1])) return false; return true; }
// Beside which trenches a line lies, and from where to where: s0, s1 along the trench, a, b along the line, off: how far to the left of the trench's middle (m)
function _tnBeside(l, T){
  const H = l.G.map(() => []); T.forEach(q => { const ok = l.k !== "c" && !l.c || l.bur || l.tr.some(t => t.id === q.t.id || q.duct && q.duct.has(t.id)); if(!ok) return; const r = q.half + DW_TN.reach, mine = l.c && l.tr.some(t => t.id === q.t.id);
    l.G.forEach((s, i) => q.G.forEach(g => {
      const dt = s.ux * g.ux + s.uy * g.uy; if(Math.abs(s.ux * g.uy - s.uy * g.ux) > DW_TN.ang) return; const at = (s.a[0] - g.a[0]) * g.ux + (s.a[1] - g.a[1]) * g.uy, a = Math.max(0, Math.min(at, at + s.L * dt)), z = Math.min(g.L, Math.max(at, at + s.L * dt)); if(z - a < 0.05) return;
      const O = [a, z].map(v => { const f = (v - at) / dt; return (s.a[1] + s.uy * f - g.a[1]) * g.ux - (s.a[0] + s.ux * f - g.a[0]) * g.uy; }); if(Math.max(Math.abs(O[0]), Math.abs(O[1])) > r + (mine ? 0.3 : 0)) return; const f0 = (a - at) / dt, f1 = (z - at) / dt; H[i].push({q, off:(O[0] + O[1]) / 2, f0:Math.min(f0, f1), f1:Math.max(f0, f1), at, dt, g, mine:mine ? 0 : 1});
    })); });
  const out = []; H.forEach((L, i) => { const F = [], s = l.G[i]; L.sort((a, b) => a.mine - b.mine || Math.abs(a.off) - a.q.half - (Math.abs(b.off) - b.q.half)).forEach(h => { let K = [[h.f0, h.f1]]; F.forEach(q => { K = K.flatMap(([a, b]) => q.f1 <= a || q.f0 >= b ? [[a, b]] : [[a, q.f0], [q.f1, b]]); }); K.forEach(([a, b]) => { if(b - a >= 0.05) F.push(Object.assign({}, h, {f0:a, f1:b})); }); });
    F.sort((a, b) => a.f0 - b.f0).forEach(h => { const v = f => h.g.s0 + h.at + f * h.dt; out.push({q:h.q, a:s.s0 + h.f0, b:s.s0 + h.f1, s0:Math.min(v(h.f0), v(h.f1)), s1:Math.max(v(h.f0), v(h.f1)), off:h.off, rev:h.dt < 0, l}); }); });
  // one leg after the other in the same trench is one stretch
  const J = []; out.forEach(h => { const p = J[J.length - 1]; if(p && p.q === h.q && Math.abs(h.a - p.b) < 0.6 && p.rev === h.rev && Math.abs(p.rev ? p.s0 - h.s1 : h.s0 - p.s1) < 0.8){ const k = (p.b - p.a) / ((p.b - p.a) + (h.b - h.a) || 1); p.off = p.off * k + h.off * (1 - k); p.b = h.b; p.s0 = Math.min(p.s0, h.s0); p.s1 = Math.max(p.s1, h.s1); } else J.push(h); }); return J;
}

// ════════════════════════════════════════════════════════════════════════════
//  THE TRENCHES OF A DRAWING, READ ONCE
// ════════════════════════════════════════════════════════════════════════════
// T: [{t, P, G, L: its length (m), su: its surface, cl, half, I: what lies in it [{l, s0, s1, off}], C: what is at its section, sec: where that is (m), V: its measures (dwTnFit)}], by: the same by id, lines: every line in the ground
// extra: trenches that are not in the drawing (the 3D view digs them for what has none)
let _tnMd = null, _tnBusy = false;
const _tnV = new WeakMap();      // trench → its measures, as worked out last
function dwTnModel(d, extra){
  const u = dwUpm(d), key = extra ? "" : [u, (d.trays || []).length, (d.cables || []).length, _tnSig(d)].join("|"); if(!extra && _tnMd && _tnMd.d === d && _tnMd.key === key) return _tnMd.M; const M = {u, T:[], by:new Map(), lines:[]}; if(!u) return M;
  const TR = (d.trays || []).filter(t => _tnIs(t) && (t.pts || []).length >= 4).concat(extra || []); let cab = d.cables || []; _tnBusy = true; try{ const Y = dwHdLay(d); if(Y.size) cab = cab.map(c => Y.get(c) || c); }catch(e){ console.warn("cables in the ground", e); } finally { _tnBusy = false; }      // as they lie in their runs
  M.lines = _tnLines(d, {u, cab}); const A = TR.length ? _tnAreas(d) : [];
  M.T = TR.map(t => { const P = _dwTpPts(t, u); let s = 0; const G = _dwTpLegs(P).map(g => { g.s0 = s; s += g.L; return g; }), q = {t, P, G, L:s, half:dwTnHalf(t), I:[], S:dwTnSurfs(d, G, A)}; const m = new Map(); q.S.forEach(z => m.set(z.su, (m.get(z.su) || 0) + z.b - z.a)); q.su = DW_TN_SU[t.su] ? t.su : [...m].sort((a, b) => b[1] - a[1]).map(z => z[0])[0] || "bare"; q.cl = DW_TN_SU[q.su].cl; return q; }).filter(q => q.G.length); M.T.forEach(q => M.by.set(q.t.id, q));
  const du = M.lines.filter(l => l.k !== "c" && !l.c), rest = M.lines.filter(l => l.c); du.forEach(l => { l.iv = _tnBeside(l, M.T); l.iv.forEach(h => { (h.q.duct = h.q.duct || new Set()).add(l.o.id); }); });
  rest.forEach(l => {      // a cable is in its duct where the two lie together; the rest of it lies in the trench by itself
    const D = du.filter(q => (l.o.tr || []).includes(q.o.id)); l.iv = _tnBeside(l, M.T).flatMap(h => { let K = [[h.s0, h.s1, null]]; D.forEach(q => q.iv.forEach(i => { if(i.q !== h.q) return; K = K.flatMap(k => k[2] || i.s1 <= k[0] || i.s0 >= k[1] ? [k] : [[k[0], i.s0, null], [Math.max(k[0], i.s0), Math.min(k[1], i.s1), q], [i.s1, k[1], null]].filter(z => z[1] - z[0] > 0.02)); })); return K.map(k => Object.assign({}, h, {s0:k[0], s1:k[1], du:k[2], a:h.rev ? h.a + h.s1 - k[1] : h.a + k[0] - h.s0, b:h.rev ? h.b - (k[0] - h.s0) : h.b - (h.s1 - k[1])})); }).filter(h => h.du || l.bur || l.tr.some(t => t.id === h.q.t.id)).sort((a, b) => a.a - b.a);
    l.iv = l.iv.filter(h => h.du || h.s1 - h.s0 >= DW_TN.piece || !l.iv.some(k => k.du)); });
  M.lines.forEach(l => l.iv.forEach(h => { if(!h.du && h.s1 - h.s0 >= Math.min(DW_TN.piece, h.q.L * 0.5)) h.q.I.push(h); })); M.T.forEach(q => { _tnCut(q); _tnV.set(q.t, q.V); }); if(!extra){ _tnMd = {d, key, M}; Promise.resolve().then(() => { _tnMd = null; }); } return M;
}
function _tnSig(d){ let h = 0; const s = JSON.stringify(d.trays || []); for(let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; let k = 0; (d.cables || []).forEach(c => { const p = c.pts || [], q = `${c.id}|${c.t}|${c.z}|${(c.tr || []).join()}|${p.length}|${p[0]}|${p[1]}|${p[2]}|${p[p.length - 1]}|${c.cd ? c.cd.m + c.cd.w : ""}`; for(let i = 0; i < q.length; i++) k = (k * 31 + q.charCodeAt(i)) | 0; }); return h + "|" + k + "|" + (d.items || []).length; }
// Where the section is cut: on the stretch with most in it, or where the user put it. Then its measures
function _tnCut(q){
  const t = q.t, E = [...new Set([0, q.L].concat(q.I.flatMap(h => [h.s0, h.s1])).map(v => dwRound(Math.max(0, Math.min(q.L, v)), 3)))].sort((a, b) => a - b), at = s => q.I.filter(h => h.s0 <= s && h.s1 >= s); let b = null;
  for(let i = 1; i < E.length; i++){ const l = E[i] - E[i - 1]; if(l < 0.05) continue; const m = (E[i] + E[i - 1]) / 2, w = at(m).reduce((s, h) => s + (h.l.D + DW_TN.gap) * h.l.n, 0) * (l < 0.6 ? 0.5 : 1); if(!b || w > b.w + 1 || Math.abs(w - b.w) <= 1 && l > b.l) b = {w, l, s:E[i - 1] + l * 0.36}; }
  const f = _tnN(t.sa); q.sec = f != null && f <= 1 ? f * q.L : b ? b.s : q.L * 0.36; q.C = at(q.sec); if(!q.C.length && f != null && q.I.length){ q.off0 = true; q.C = b ? at(b.s) : []; } q.V = dwTnFit(q);
}
// ── How it is laid out ──────────────────────────────────────────────────────
// The rows and the blocks of what lies in a trench, and all its measures in mm: {w, cv, dep, H, bd, lo: the bed as it is dug, cs, tp, sf: the surface with its base, L: its layers, S: [{h, x: to the right of its middle, y: over the lowest bottom, D, H, i: which of n}], K: its groups, need, wn: the width it needs, over, …}
function dwTnFit(q){
  const t = q.t, R = dwTnRule(t), Z = DW_TN, con = t.sr === "conc", typ = _tnN(t.w), I = q.C.length ? q.C : [], g = h => h.l.g === "pw" ? (t.hv ? "hv" : "pw") : "tc", nc0 = Math.round(_tnN(t.nc) || 0);
  const K = ["hv", "pw", "tc"].map(k => ({k, I:I.filter(h => g(h) === k)})).filter(k => k.I.length); if(!K.length) K.push({k:"tc", I:[], none:1});
  const left = (a, b) => b.off - a.off;      // from the left as one looks along the trench
  K.forEach(k => {
    const du = [], ca = [], B = []; k.I.slice().sort(left).forEach(h => { for(let i = 0; i < h.l.n; i++) (h.l.k === "c" ? ca : du).push({h, i, D:h.l.D, H:h.l.H}); }); if(k.none) du.push({h:null, i:0, D:Z.none, H:Z.none});
    if(du.length){ const n = du.length, nc = nc0 > 0 ? nc0 : n <= 3 ? n : n === 4 ? 2 : n <= 9 ? 3 : 4, W = du.map((x, i) => [x, i]).sort((a, b) => b[0].D - a[0].D || a[1] - b[1]), rows = []; for(let i = 0; i < n; i += nc) rows.push(W.slice(i, i + nc).sort((a, b) => a[1] - b[1]).map(x => x[0])); let y = 0, w = 0; const S = []; rows.forEach(r => { const rw = r.reduce((s, x) => s + x.D, 0) + Z.gap * (r.length - 1); w = Math.max(w, rw); let x = -rw / 2; r.forEach(e => { S.push(Object.assign(e, {x:x + e.D / 2, y})); x += e.D + Z.gap; }); y += Math.max(...r.map(e => e.H)) + Z.gap; }); B.push({w, h:y - Z.gap, S, rows:rows.length}); }
    if(ca.length){ let x = 0; const S = []; ca.forEach((e, i) => { if(i) x += Math.max(Z.gap, ca[i - 1].D, e.D); S.push(Object.assign(e, {x:x + e.D / 2, y:0})); x += e.D; }); S.forEach(e => { e.x -= x / 2; }); B.push({w:x, h:Math.max(...S.map(e => e.H)), S, dir:1}); }
    k.w = B.reduce((s, b) => s + b.w, 0) + (B.length - 1) * 2 * Z.gap; k.h = Math.max(...B.map(b => b.h)); let x = -k.w / 2; k.S = B.flatMap(b => { const o = x + b.w / 2; x += b.w + 2 * Z.gap; return b.S.map(e => Object.assign(e, {x:e.x + o, k})); }); k.dir = B.some(b => b.dir);
  });
  const side = con ? Z.conc : Z.side, W1 = K.reduce((s, k) => s + k.w, 0) + Z.apart * (K.length - 1) + 2 * side, over = K.length > 1 && (t.ov === "over" || t.ov !== "side" && typ != null && typ < W1 - 1), W2 = Math.max(...K.map(k => k.w)) + 2 * side; let H = 0;
  if(over){ let y = 0; K.forEach(k => { k.y = y; k.x = 0; y += k.h + Z.apart; }); H = y - Z.apart; } else { const mean = k => k.I.reduce((s, h) => s + h.off, 0) / (k.I.length || 1); let x = -(W1 - 2 * side) / 2; K.slice().sort((a, b) => mean(b) - mean(a)).forEach(k => { k.y = 0; k.x = x + k.w / 2; x += k.w + Z.apart; }); H = Math.max(...K.map(k => k.h)); }
  const wn = Math.max(Z.wmin, _tnUp(over ? W2 : W1, Z.step)), w = typ != null && typ >= 100 ? typ : wn, S = K.flatMap(k => k.S.map(e => Object.assign(e, {x:e.x + k.x, y:e.y + k.y})));
  const L = DW_TN_SU[q.su].L.map(l => ({k:l[0], lb:l[1], h:l[2]})), s1 = _tnN(t.s1), s2 = _tnN(t.s2); if(L.length && s1 != null) L[0].h = s1; if(L.length > 1 && s2 != null) L[L.length - 1].h = s2; const sf = L.reduce((s, l) => s + l.h, 0);
  // the highest top lies so deep that every group has the depth the rule asks for
  K.forEach(k => { k.need = dwTnNeed(t, k.k, !k.dir, q.cl); }); const cvn = Math.max(...K.map(k => k.need - (H - k.y - k.h))), cv = _tnN(t.cv) != null && Number(t.cv) > 0 ? Number(t.cv) : cvn, bd = con ? Z.conc : _tnN(t.bd) != null ? Number(t.bd) : R.bd, cs = con ? Z.conc : _tnN(t.cs) != null ? Number(t.cs) : R.cs;
  K.forEach(k => { k.tile = t.tl === "n" ? false : t.tl === "y" ? k.k !== "tc" || K.length === 1 : k.k !== "tc" && k.dir && !con; k.top = cv + H - k.y - k.h; });
  const tl = K.some(k => k.tile && k.y + k.h > H - 1) ? Z.tile : 0, lo = cs + tl + 20, hi = cv - sf - 20, tp = _tnN(t.tp) != null && Number(t.tp) > 0 ? Number(t.tp) : Math.round((hi < lo ? Math.max(20, hi) : Math.max(lo, Math.min(hi, R.tp, cv / 2))) / 10) * 10;
  const dep = _tnUp(cv + H + bd, 10), V = {w, wn, typ, cv, cvn, H, bd, lo:dep - cv - H, cs, tp, sf, L, S, K, over, con, side, dep, need:Math.max(...K.map(k => k.need)), none:!I.length, sand:dep - cv + cs};
  V.tapes = K.map(k => ({k, g:k.k === "tc" ? "tc" : "pw", d:over && k !== K[K.length - 1] ? k.top - Math.min(150, Z.apart / 2) : cv - tp, x:k.x, n:Math.max(1, Math.round(k.w / 500))})); return V;
}

// ════════════════════════════════════════════════════════════════════════════
//  THE SECTION, AS A DRAWING
// ════════════════════════════════════════════════════════════════════════════
// The cables inside a round duct, lying on its bottom: [{x, y, r, c}] from its middle; those with no room left are left out
function _tnPack(L, R){
  const out = []; L.slice().sort((a, b) => b.r - a.r).forEach(q => { let b = null; const m = R - q.r; if(m <= 0) return; for(let i = -24; i <= 24; i++){ const x = m * i / 24, e = Math.sqrt(Math.max(0, m * m - x * x)); let y = -e; out.forEach(o => { const h = q.r + o.r, dx = x - o.x; if(Math.abs(dx) < h) y = Math.max(y, o.y + Math.sqrt(h * h - dx * dx)); }); if(y <= e + 1e-6 && (!b || y < b.y - 1e-6 || y < b.y + 1e-6 && Math.abs(x) < Math.abs(b.x))) b = {x, y}; } if(b) out.push({x:b.x, y:b.y, r:q.r, c:q.c}); }); return out;
}
// Words beside a drawing, each as near to its place as the others let it: [{y, h}] → their middles
function _tnSpread(L, gap){ const B = []; L.forEach(q => { let b = {n:1, h:q.h, c:q.y, L:[q]}; B.push(b); while(B.length > 1){ const a = B[B.length - 2]; b = B[B.length - 1]; if(a.c - a.h / 2 - gap >= b.c + b.h / 2) break; const h = a.h + gap + b.h, top = (a.n * (a.c + a.h / 2) + b.n * (b.c + b.h / 2 + a.h + gap)) / (a.n + b.n); B.splice(B.length - 2, 2, {n:a.n + b.n, h, c:top - h / 2, L:a.L.concat(b.L)}); } }); B.forEach(b => { let y = b.c + b.h / 2; b.L.forEach(q => { q.at = y - q.h / 2; y -= q.h + gap; }); }); return L; }
const _tnMm = v => String(Math.round(v)), _tnM3 = v => dwRound(v, v < 10 ? 2 : 1);
// What one thing in the trench is, in words. sh: short
function dwTnWhat(h, d){
  const l = h.l, o = l.o; if(l.k === "c"){ const T = DW_CABLES[o.t] || {}; return `${l.n > 1 ? l.n + " \u00D7 " : ""}${T.lb || "Cable"}, laid in the ground`; }
  if(l.k === "b") return `${(DW_TRAY[o.t] || {}).lb || "Run"} ${dwMepTraySize(o)} mm`; const m = l.own ? DW_RT_CMAT[o.cd.m] : DW_RT_CMAT[o.mat]; return `${m ? m.sh : "Conduit"} ${m && m.sh === "HDPE" ? "duct " : ""}\u00D8${Math.round(l.D)} mm`;
}
function _tnTags(L, n){ const a = L.map(c => c.tag || "").filter(Boolean); return a.length > n ? a.slice(0, n).join(", ") + ` and ${a.length - n} more` : a.join(", "); }
// The things of a section with their numbers: from the left to the right, the upper row first
function _tnNos(V){ const S = V.S.filter(e => e.h && !e.i).sort((a, b) => Math.abs(a.y - b.y) > 20 ? b.y - a.y : a.x - b.x); S.forEach((e, i) => { e.no = i + 1; }); V.S.forEach(e => { if(e.i) e.no = (S.find(q => q.h === e.h) || {}).no; }); return S; }
// q: a trench of the model. o: {th: the height of its letters, in mm of the ground, ttl: its title, sub: the line under it, list: with what lies in it, bare: the picture alone}.
// panel: with its dimensions only, typ: it stands for several trenches. Answers {P: what to draw, in mm of the ground, 0 on its surface in the middle of the trench, b: [x0, y0, x1, y1], N: its numbers, W: its words}
function dwTnSec(q, d, o){
  o = o || {}; const V = q.V, t = q.t, th = o.th || 40, P = [], w = V.w, xl = -w / 2, xr = w / 2, gm = Math.max(170, Math.min(340, w * 0.45)), gl = xl - gm, gr = xr + gm, yb = -V.dep, yg = yb - Math.max(110, th * 2.4), ys = -(V.cv - V.cs), INK = "#1A1A2E", MU = "#5F6E82";
  let sd = 7; const rnd = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
  const poly = (pts, fi, st, lw, op) => P.push({t:"p", pts, z:true, fi, st, lw:lw || 0.1, op:op == null ? 1 : op}), rect = (x0, y0, x1, y1, fi, st, lw, op) => poly([x0, y0, x1, y0, x1, y1, x0, y1], fi, st, lw, op), line = (segs, st, lw, dash) => { if(segs.length > 3) P.push({t:"l", segs, st, lw, dash}); }, text = (s, x, y, h, al, va, x2) => P.push(Object.assign({t:"x", s, x, y, h, r:0, al:al || "l", va:va || "m", co:INK}, x2));
  const inDu = (x, y, m) => V.S.some(e => Math.abs(x - e.x) < e.D / 2 + m && Math.abs(y - (yb + V.lo + e.y + e.H / 2)) < e.H / 2 + m);
  // stones, grains: so many in a box, each of r0 to r1; n: how many corners
  const grain = (x0, y0, x1, y1, a, r0, r1, n, fi, st, op) => { const sub = [], K = [], N = Math.min(150, Math.round((x1 - x0) * (y0 - y1) / a)); for(let i = 0; i < N; i++){ const r = r0 + rnd() * (r1 - r0), x = x0 + r + rnd() * Math.max(0, x1 - x0 - 2 * r), y = y1 + r + rnd() * Math.max(0, y0 - y1 - 2 * r), g = rnd() * 6.3, p = []; if(y0 - y1 < 2 * r || inDu(x, y, r + 4) || K.some(k => Math.hypot(k[0] - x, k[1] - y) < (k[2] + r) * 1.15)) continue; K.push([x, y, r]); for(let k = 0; k < n; k++){ const z = g + k * 6.2832 / n, m = r * (0.72 + 0.4 * rnd()); p.push(x + Math.cos(z) * m, y + Math.sin(z) * m * 0.85); } sub.push(p); } if(sub.length) P.push({t:"m", sub, fi, st:st || null, lw:0.05, op:op == null ? 1 : op}); };
  const hatch = (x0, y0, x1, y1, s) => { const L = []; for(let c = x0 - y0 - ((x0 - y0) % s + s) % s; c < x1 - y1 + s; c += s){ let a = Math.max(x0, c + y1), b = Math.min(x1, c + y0); if(b - a > 4) L.push(a, a - c, b, b - c); } return L; };      // y = x − c, y0 over y1
  // the ground as it is
  poly([gl, -V.sf, xl, -V.sf, xl, yb, xr, yb, xr, -V.sf, gr, -V.sf, gr, yg, gl, yg], DW_TN_KC.soil0); const hs = Math.max(48, th * 1.15); line(hatch(gl, -V.sf, xl, yb, hs).concat(hatch(xr, -V.sf, gr, yb, hs), hatch(gl, yb, gr, yg, hs)), "#BFA778", 0.1);
  // what was put back, in its layers
  if(ys < -V.sf){ rect(xl, ys, xr, -V.sf, DW_TN_KC.fill); grain(xl, -V.sf, xr, ys, 4200, 5, 15, 6, "#B4976A", "#8F7448"); const L = []; for(let y = ys + DW_TN.lift; y < -V.sf - 40; y += DW_TN.lift) L.push(xl, y, xr, y); line(L, "#8F7448", 0.12, [1.6, 1]); }
  if(V.con){ rect(xl, yb, xr, Math.min(ys, -V.sf), DW_TN_KC.conc); grain(xl, Math.min(ys, -V.sf), xr, yb, 1500, 2, 4, 4, "#8D979C"); grain(xl, Math.min(ys, -V.sf), xr, yb, 6500, 9, 15, 3, "#C2C9CB", "#8D979C"); }
  else { rect(xl, yb, xr, Math.min(ys, -V.sf), DW_TN_KC.sand); grain(xl, Math.min(ys, -V.sf), xr, yb, 900, 1.8, 3.4, 4, "#D8BE6E"); }
  // its surface, over the ground on both sides too
  let y = 0; V.L.forEach(l => { const y1 = y - l.h; if(l.h <= 0) return;
    if(l.k === "asph"){ rect(gl, y1, gr, y, DW_TN_KC.asph); grain(gl, y, gr, y1, 1500, 2, 5, 5, "#8A8F94"); }
    else if(l.k === "conc"){ rect(gl, y1, gr, y, DW_TN_KC.conc); grain(gl, y, gr, y1, 1700, 2, 4, 4, "#8D979C"); grain(gl, y, gr, y1, 7000, 8, 14, 3, "#C2C9CB", "#8D979C"); }
    else if(l.k === "pave"){ rect(gl, y1, gr, y, DW_TN_KC.pave); const J = []; for(let x = gl + 100 - ((gl + 100) % 200 + 200) % 200; x < gr; x += 200) if(x > gl) J.push(x, y1, x, y); line(J, "#7C5A45", 0.2); }
    else if(l.k === "bed"){ rect(gl, y1, gr, y, DW_TN_KC.bed); grain(gl, y, gr, y1, 700, 1.5, 3, 4, "#D8BE6E"); }
    else if(l.k === "soil"){ rect(gl, y1, gr, y, DW_TN_KC.soil); grain(gl, y, gr, y1, 2600, 2, 7, 5, "#7A5E42"); }
    else { rect(gl, y1, gr, y, DW_TN_KC.base); grain(gl, y, gr, y1, 1100, 6, 13, 5, "#A8A296", "#7F7A6F"); }
    line([gl, y1, gr, y1], "#6B6154", 0.14); y = y1; });
  if(q.su === "grass"){ const L = []; for(let x = gl + 6; x < gr - 6; x += 15 + rnd() * 10){ const h = 22 + rnd() * 26; L.push(x, 0, x - 6 - rnd() * 8, h, x, 0, x + 2, h * 1.15, x, 0, x + 8 + rnd() * 6, h * 0.9); } line(L, "#5C9440", 0.16); }
  line([gl, 0, gr, 0], INK, 0.4); if(!V.L.length){ const L = []; for(let x = gl + 20; x < gr - 40; x += 150) L.push(x, 0, x - 26, -26, x + 18, 0, x - 8, -26, x + 36, 0, x + 10, -26); line(L, "#7A6A4A", 0.14); }
  P.push({t:"p", pts:[xl, 0, xl, yb, xr, yb, xr, 0], z:false, st:"#4E3F28", lw:0.35});
  // tiles, tape
  const C = []; V.K.forEach(k => { if(!k.tile) return; const y0 = -(k.top - V.cs), a = Math.max(xl + 5, k.x - k.w / 2 - 50), b = Math.min(xr - 5, k.x + k.w / 2 + 50), n = Math.max(1, Math.round((b - a) / 250)); rect(a, y0, b, y0 + DW_TN.tile, DW_TN_KC.tile, "#6E2C1D", 0.2); const J = []; for(let i = 1; i < n; i++) J.push(a + (b - a) * i / n, y0, a + (b - a) * i / n, y0 + DW_TN.tile); line(J, "#6E2C1D", 0.2); C.push({k:"tile", x:b - 12, y:y0 + DW_TN.tile / 2, s:"Cable protection tiles over the power cables"}); });
  const tt = Math.max(13, th * 0.34), TP = []; V.tapes.slice().sort((a, b) => a.x - b.x).forEach(e => { const Tp = dwTnTape(t, e.g), W = Math.min(DW_TN.tape, w / e.n - 20), y0 = -e.d; let end = 0; for(let i = 0; i < e.n; i++){ const cx = e.x + (i - (e.n - 1) / 2) * Math.max(W + 60, e.k.w / e.n), a = Math.max(xl + 6, cx - W / 2), b = Math.min(xr - 6, cx + W / 2); rect(a, y0 - tt / 2, b, y0 + tt / 2, Tp.c, "#5B1A14", 0.12); const J = []; for(let x = a + 10; x < b - tt; x += 24) J.push(x, y0 - tt / 2, x + tt * 0.7, y0 + tt / 2); line(J, Tp.i, 0.3); end = b - 4; } TP.push({x:end, y:y0, e, Tp}); });
  const _on = k => k.dir && !k.S.some(z => z.h && z.h.l.k !== "c") ? "cables" : "ducts"; if(TP.length > 1 && !V.over && TP.every(q => Math.abs(q.y - TP[0].y) < 1)){ const l = TP[TP.length - 1]; C.push({k:"tape", c:TP.map(q => q.Tp.c), x:l.x, y:l.y, more:TP.slice(0, -1).map(q => q.x), s:`Warning tapes ${_tnMm(V.tp)} mm over them: ${TP.map(q => `\u201C${q.Tp.lb}\u201D`).join(" and ")}`}); }
  else TP.forEach(q => C.push({k:"tape", c:[q.Tp.c], x:q.x, y:q.y, s:`Warning tape: \u201C${q.Tp.lb}\u201D${V.over && q.e.k !== V.K[V.K.length - 1] ? "" : `, ${_tnMm(V.tp)} mm over the ${_on(q.e.k)}`}`}));
  // the ducts and the cables
  const N = _tnNos(V); V.S.forEach(e => {
    const cy = yb + V.lo + e.y + e.H / 2, r = e.D / 2, l = e.h && e.h.l; if(!l){ P.push({t:"p", z:true, pts:_tnRound(e.x, cy, r, 40), st:MU, lw:0.25, fi:"#FFFFFF", op:0.6, dash:[1.2, 0.8]}); return; }
    if(l.k === "c"){ _tnCable(P, l.o, e.x, cy, r); return; }
    if(l.k === "b"){ rect(e.x - r, cy - e.H / 2, e.x + r, cy + e.H / 2, "#F4F6F7", l.o.t === "trunk" ? "#6B747B" : "#8E979E", 0.5); let x = e.x - r + 6; l.in.forEach(c => { const z = _dwmOd(c) / 2; if(x + 2 * z > e.x + r - 4) return; _tnCable(P, c, x + z, cy - e.H / 2 + 4 + z, z); x += 2 * z + 3; }); return; }
    const m = l.own ? l.o.cd.m : l.o.mat, wall = Math.max(2.4, e.D * (/^(gi|emt|imc)$/.test(m || "") ? 0.045 : 0.062)); P.push({t:"c", x:e.x, y:cy, r, fi:m === "hdpe" ? "#33373B" : /^(gi|emt|imc)$/.test(m || "") ? "#A9B1B7" : "#C9CFD3", st:"#1E2124", lw:0.15}, {t:"c", x:e.x, y:cy, r:r - wall, fi:"#FBFCFC", st:"#1E2124", lw:0.08});
    const pk = _tnPack(l.in.flatMap(c => Array.from({length:Math.min(12, dwCbNq(c))}, () => ({r:_dwmOd(c) / 2, c}))).slice(0, 60), r - wall - 0.5); pk.forEach(c => _tnCable(P, c.c, e.x + c.x, cy + c.y, c.r)); e.pile = pk.reduce((s, c) => Math.max(s, c.y + c.r), -r + wall); e.in = r - wall;
  });
  const NO = () => N.forEach(e => { const cy = yb + V.lo + e.y + e.H / 2, h = th * 0.92, l = e.h.l, free = e.in ? e.in - e.pile : 0, top = !V.S.some(z => z !== e && z.y > e.y + 5 && z.y - e.y - e.H < h * 1.8 && Math.abs(z.x - e.x) < (z.D + e.D) / 2), up = cy + e.H / 2; if(free > h * 1.15 && l.k === "d") text(String(e.no), e.x, cy + (e.pile + e.in) / 2, h, "c", "m", {b:true}); else if(top){ const by = up + h * 0.95, br = h * 0.72; P.push({t:"c", x:e.x, y:by, r:br, fi:"#FFFFFF", st:INK, lw:0.18}); text(String(e.no), e.x, by, h * 0.9, "c", "m", {b:true}); } else text(String(e.no), e.x, cy, h, "c", "m", {b:true, halo:true}); });
  if(o.bare){ NO(); return {P, b:[gl, yg, gr, q.su === "grass" ? 55 : 0], N}; }
  // ── the words on the right
  { let y0 = 0; V.L.forEach((l, i) => { if(l.h > 0) C.push({k:l.k, x:xr + gm * (0.3 + 0.12 * i), y:y0 - l.h / 2, s:`${l.lb} ${_tnMm(l.h)} mm${l.k === "base" ? ", compacted" : ""}`}); y0 -= l.h; }); if(ys < -V.sf - 30) C.push({k:"fill", x:xr - w * 0.1, y:Math.max(ys + 6, Math.min(-V.sf - 6, (ys - V.sf) / 2 + (V.tapes.some(e => Math.abs(-e.d - (ys - V.sf) / 2) < th * 0.6) ? th * 1.1 : 0))), s:`Backfill: dug soil without stones, compacted in layers of ${DW_TN.lift} mm`});
    if(V.con) C.push({k:"conc", x:xr - 12, y:(ys + yb) / 2 + V.H * 0.25, s:`Concrete round the ducts, ${DW_TN.conc} mm on every side, with spacers`}); else { C.push({k:"sand", x:xr - 12, y:ys - Math.min(V.cs, V.cs + V.H) * 0.45, s:`Fine sand without stones, ${_tnMm(V.cs)} mm over the ${V.K.every(k => k.dir) ? "cables" : "ducts"}`}); if(V.bd > 0) C.push({k:"sand", x:xr - 12, y:yb + V.lo * 0.45, s:`Sand bed ${_tnMm(V.bd)} mm`}); }
    C.push({k:"soil0", x:xr + gm * 0.55, y:(yb + yg) / 2, s:"Undisturbed ground"}); }
  const tx = gr + th * 1.3, cw = o.cw || th * 15, fs = th * 0.92; C.sort((a, b) => b.y - a.y); let x1 = gr; if(!o.panel){ C.forEach(c => { c.L = dwWrap(c.s, cw, fs, false, 5); c.h = c.L.length * fs * 1.22; }); _tnSpread(C, th * 0.42); x1 = tx; C.forEach(c => { P.push({t:"p", pts:[Math.min(c.x, ...(c.more || [])), c.y, gr + th * 0.25, c.y, tx - th * 0.3, c.at], z:false, st:INK, lw:0.13}); [c.x].concat(c.more || []).forEach(x => P.push({t:"c", x, y:c.y, r:th * 0.11, fi:INK, st:null})); c.L.forEach((s, i) => { text(s, tx, c.at + c.h / 2 - fs * 1.22 * (i + 0.5), fs, "l", "m"); x1 = Math.max(x1, tx + dwTextEm(s, false) * fs); }); }); } NO();
  // ── the dimensions on the left and under it
  const tk = (x, y) => [x - th * 0.2, y - th * 0.2, x + th * 0.2, y + th * 0.2], Y = [0, -V.sf, ys, -V.cv, -(V.cv + V.H), yb].filter((v, i, a) => !i || a[i - 1] - v > 0.5), xa = gl - th * 1.1, xb = xa - th * 3.4, xc = xb - th * 1.9, seg = [xa, 0, xa, yb]; Y.forEach(v => seg.push(...tk(xa, v), xa - th * 0.35, v, gl - th * 0.15, v)); const M = []; for(let i = 1; i < Y.length; i++) M.push({y:(Y[i] + Y[i - 1]) / 2, h:fs, s:_tnMm(i === Y.length - 1 && Math.abs(Y[i] + Y[i - 1] + 2 * V.dep - V.lo) < 1 ? V.bd : Y[i - 1] - Y[i])}); _tnSpread(M, th * 0.1); M.forEach(m => text(m.s, xa - th * 0.5, m.at, fs, "r", "m"));
  [[xb, -V.cv, `${_tnMm(V.cv)} to the top`], [xc, yb, `${_tnMm(V.dep)} deep`]].forEach(([x, e, s]) => { seg.push(x, 0, x, e, ...tk(x, 0), ...tk(x, e), x - th * 0.3, 0, x + th * 0.6, 0, x - th * 0.3, e, x + th * 0.6, e); const sz = Math.min(fs, -e / Math.max(1, dwTextEm(s, false)) * 0.94); text(s, x - th * 0.22, e / 2, sz, "c", "b", {r:90}); });
  const yd = yg - th * 1.2; seg.push(xl, yd, xr, yd, ...tk(xl, yd), ...tk(xr, yd), xl, yb - th * 0.2, xl, yd - th * 0.3, xr, yb - th * 0.2, xr, yd - th * 0.3); text(`${_tnMm(w)} wide`, 0, yd - th * 0.28, fs, "c", "t");
  if(!V.over) V.K.slice().sort((a, b) => a.x - b.x).forEach((k, i, L) => { const p = L[i - 1]; if(!p) return; const a = p.x + p.w / 2, b = k.x - k.w / 2, z = -V.cv - V.H + Math.min(p.h, k.h) / 2; seg.push(a, z, b, z, ...tk(a, z), ...tk(b, z)); text(_tnMm(b - a), (a + b) / 2, z + th * 0.2, fs * 0.9, "c", "b", {halo:true}); });
  line(seg, INK, 0.15); const x0 = xc - th * 1.5, W = C.map(c => ({k:c.k, c:c.c, s:c.s})); let yt = 55 + th * 0.4, yl = yd - th * 1.9; if(o.panel) return {P, b:[x0, yd - th * 1.4, x1 + th * 0.3, q.su === "grass" ? 55 : th * 0.5], N, W};
  if(o.sub){ dwWrap(o.sub, x1 - x0, fs, false, 2).reverse().forEach(s => { text(s, x0, yt, fs, "l", "b", {co:MU}); yt += fs * 1.25; }); } if(o.ttl){ text(o.ttl, x0, yt + th * 0.15, th * 1.35, "l", "b", {b:true}); yt += th * 1.75; }
  // ── what lies in it
  if(o.list !== false){ const put = (s, a, x) => { text(s, x0 + (a || 0), yl, fs, "l", "t", x); yl -= fs * 1.28; }; if(N.length){ N.slice(0, 10).forEach(e => { const l = e.h.l, own = l.own || l.k === "c" ? [] : l.in, tg = l.k === "c" || l.own ? l.o.tag : l.o.tag, F = l.k !== "c" && !l.own ? dwMepTrayFill(l.o, Object.assign({}, d, {cables:own})) : null, s = o.typ ? dwTnWhat(e.h, d) : `${dwTnWhat(e.h, d)}${tg ? ", " + tg : ""}${own.length ? `: ${_tnTags(own, 6) || own.length + " cables"}${F && F.n ? `, ${Math.round(F.pct)}% full` : ""}` : l.k !== "c" && !l.own ? ": empty" : ""}`; dwWrap(s, x1 - x0 - th * 1.6, fs, false, 3).forEach((z, i) => { if(!i) text(String(e.no), x0, yl, fs, "l", "t", {b:true}); put(z, th * 1.6); }); }); if(N.length > 10) put(`and ${N.length - 10} more: see the trench schedule`, th * 1.6); }
    else put("Nothing lies in it yet: drawn for one duct of 110 mm."); if(o.typ && N.length) put("What lies in each of them: see the trench schedule."); yl -= fs * 0.2; dwWrap(_tnSay(q), x1 - x0, fs * 0.88, false, 3).forEach(s => { text(s, x0, yl, fs * 0.88, "l", "t", {co:MU}); yl -= fs * 1.15; }); }
  return {P, b:[x0, yl, x1, yt], N, W};
}
function _tnRound(x, y, r, n){ const p = []; for(let i = 0; i < n; i++){ const a = i / n * 6.283185; p.push(x + Math.cos(a) * r, y + Math.sin(a) * r); } return p; }
// One cable cut across: a power cable with its armour and its cores, any other in the colour it has on the plan
function _tnCable(P, c, x, y, r){
  const T = DW_CABLES[c.t] || DW_CABLES.cat6, w = typeof DW_CB_PWR !== "undefined" && DW_CB_PWR[c.t]; if(!w || r < 6){ P.push({t:"c", x, y, r, fi:T.c, st:"#14171A", lw:0.07}); if(r > 3) P.push({t:"c", x, y, r:r * 0.45, fi:dwHexMix(T.c, 0.55), st:null}); return; }
  const n = w[1], sw = /SWA/.test(T.lb || ""), co = n === 3 ? ["#6D4326", "#1F5FAF", "#6FA22E"] : ["#6D4326", "#22262A", "#8C949A", "#1F5FAF"]; P.push({t:"c", x, y, r, fi:"#262A2E", st:"#0E1012", lw:0.08}); if(sw) P.push({t:"c", x, y, r:r * 0.86, fi:"#B4BBC1", st:"#6C757C", lw:0.05}, {t:"c", x, y, r:r * 0.72, fi:"#3A3F44", st:null});
  const R = r * (sw ? 0.68 : 0.84), k = n === 3 ? 0.4 : 0.36; for(let i = 0; i < n; i++){ const a = (i + 0.5) / n * 6.2832 + 0.5; P.push({t:"c", x:x + Math.cos(a) * R * 0.55, y:y + Math.sin(a) * R * 0.55, r:R * k, fi:co[i % co.length], st:null}, {t:"c", x:x + Math.cos(a) * R * 0.55, y:y + Math.sin(a) * R * 0.55, r:R * k * 0.6, fi:"#D08A4E", st:null}); }
}
function dwTnTape(t, g){ const R = dwTnRule(t), T = Object.assign({}, DW_TN_TAPE[g], g === "pw" && R.ye ? {c:DW_TN_TAPE.ye.c, i:DW_TN_TAPE.ye.i} : {}); const s = String(t.tw || "").trim(); if(s) T.lb = s; return T; }
// Where its depth comes from, in words
function _tnSay(q){ const V = q.V, R = dwTnRule(q.t), typed = _tnN(q.t.cv) > 0, hv = V.K.some(k => k.k === "hv"), N = V.K.slice().sort((a, b) => b.need - a.need), two = N.length > 1 && N[0].need !== N[N.length - 1].need, w = {hv:"high voltage", pw:"power", tc:"low current"}; return `Depth to the highest top ${_tnMm(V.cv)} mm${typed ? " as typed" : ""}; asked for: ${two ? N.map(k => `${_tnMm(k.need)} mm for ${w[k.k]}`).join(", ") : _tnMm(V.need) + " mm"}, ${hv && R.hvs ? R.hvs : R.say}.`; }
// The same picture at another place: k: units of the drawing for one mm of the ground, x, y: where its 0 comes
function _tnAt(P, k, x, y){ const f = p => { const o = new Array(p.length); for(let i = 0; i < p.length; i += 2){ o[i] = p[i] * k + x; o[i + 1] = p[i + 1] * k + y; } return o; }; return P.map(p => p.t === "p" ? Object.assign({}, p, {pts:f(p.pts)}) : p.t === "m" ? Object.assign({}, p, {sub:p.sub.map(f)}) : p.t === "l" ? Object.assign({}, p, {segs:f(p.segs)}) : p.t === "c" ? Object.assign({}, p, {x:p.x * k + x, y:p.y * k + y, r:p.r * k}) : Object.assign({}, p, {x:p.x * k + x, y:p.y * k + y, h:p.h * k})); }

// ════════════════════════════════════════════════════════════════════════════
//  THE TRENCH AS A RUN OF THE DRAWING
// ════════════════════════════════════════════════════════════════════════════
// Its layer by the National CAD Standard: electrical, site, trench
DW_TRAY.trench = {lb:"Trench", c:"#8A5A2B", pre:"TN", fill:100, W:[300, 400, 450, 500, 600, 750, 900, 1000, 1200], H:[600, 800, 1000, 1200], dw:300, dh:800, piece:6, sup:1, ncs:"E-SITE-TRNC"};
// A new one: in the ground, everything else by what comes to lie in it, by the rule of the one before
function dwTnNew(t, d){
  const E = _dwE, L = (d.trays || []).filter(x => x !== t && _tnIs(x)).pop(), st = E && E.tnSt != null ? E.tnSt : L ? L.st || "" : ""; delete t.w; delete t.h; t.z = DW_TN.z; if(DW_TN_ST[st] && st) t.st = st; else delete t.st; if(L && L.tw) t.tw = L.tw; return t;
}
// Trenches stand before the other runs, so that what lies in them is drawn over them and is found first under a tap
function _tnPut(d, t){ const L = d.trays = (d.trays || []).filter(x => x !== t), i = L.findIndex(x => !_tnIs(x)); L.splice(i < 0 ? L.length : i, 0, t); return t; }
const _tnQ = (t, d) => dwTnModel(d).by.get(t.id), _tnW = (t, d) => { if(_tnBusy) return dwTnHalf(t) * 2000; const V = _tnV.get(t) || d && (_tnQ(t, d) || {}).V; return V ? V.w : dwTnHalf(t) * 2000; };
const _tnSz0 = dwMepTraySize; dwMepTraySize = function(t){ if(!_tnIs(t)) return _tnSz0(t); const V = _tnV.get(t); return V ? `${_tnMm(V.w)} \u00D7 ${_tnMm(V.dep)}` : String(Math.round(dwTnHalf(t) * 2000)); };
const _tnFl0 = dwMepTrayFill; dwMepTrayFill = function(t, d){ if(!_tnIs(t)) return _tnFl0(t, d); const cabs = (d.cables || []).filter(c => (c.tr || []).includes(t.id)); return {cabs, n:cabs.reduce((s, c) => s + dwCbNq(c), 0), A:0, cap:0, pct:0, lim:100, over:false, mix:false, pw:false, elv:false}; };
const _tnHf0 = _dwmHalf; _dwmHalf = function(t, d){ return _tnIs(t) ? Math.max((dwUpm(d) || 0) * _tnW(t, d) / 2000, dwWpm(d) * 0.45) : _tnHf0(t, d); };

// ── The letters of the sections ─────────────────────────────────────────────
// Trenches that are made alike share one section. {l: its letter, Q: the trenches it stands for}; the letters go by the order the trenches were drawn in, without I and O
const _tnLet = i => { const A = "ABCDEFGHJKLMNPQRSTUVWXYZ"; return i < 24 ? A[i] : A[i % 24] + Math.floor(i / 24); };
function _tnKey(q){ const V = q.V, r = Math.round, t = q.t; return JSON.stringify([q.su, V.L.map(l => l.h), r(V.w), r(V.cv), _tnN(t.cv) > 0, V.bd, V.cs, V.tp, V.con, V.over, t.st || "", t.tw || "", V.K.map(k => [k.k, !!k.tile, r(k.x), r(k.y)]), V.S.map(e => [e.h ? dwTnWhat(e.h) : "", r(e.x), r(e.y)])]); }
function dwTnLetters(d){ const M = dwTnModel(d); if(M.L) return M.L; const K = new Map(), L = new Map(); M.T.forEach(q => { const k = _tnKey(q); let g = K.get(k); if(!g) K.set(k, g = {l:_tnLet(K.size), Q:[]}); g.Q.push(q); L.set(q.t.id, g); }); M.G = [...K.values()]; return M.L = L; }
const _tnAnd = (L, n) => L.length > (n || 6) ? L.slice(0, n || 6).join(", ") + ` and ${L.length - (n || 6)} more` : L.length > 1 ? L.slice(0, -1).join(", ") + " and " + L[L.length - 1] : L[0] || "";
// The section of one letter as a drawing (dwTnSec) with its title. o.N: the scale it is drawn at
function dwTnSecOf(g, d, o){ const n = g.Q.length, tg = g.Q.map(q => q.t.tag || "").filter(Boolean); return dwTnSec(g.Q[0], d, Object.assign({ttl:`SECTION ${g.l}\u2013${g.l}`, sub:[n > 1 ? "Typical for " + _tnAnd(tg, 8) : tg[0] || "", o && o.N ? "scale 1:" + o.N : ""].filter(Boolean).join(" \u00B7 "), typ:n > 1}, o)); }

// ── On the plan ─────────────────────────────────────────────────────────────
// A point of a trench so many metres along it
function _tnAtS(q, s){ const g = q.G.find(z => s <= z.s0 + z.L + 1e-6) || q.G[q.G.length - 1], k = Math.max(0, Math.min(g.L, s - g.s0)); return {x:g.a[0] + g.ux * k, y:g.a[1] + g.uy * k, ux:g.ux, uy:g.uy, g}; }
const _tnPr0 = dwMepTrayPrims; dwMepTrayPrims = function(t, d, opt){
  if(!_tnIs(t)) return _tnPr0(t, d, opt); const o = opt || {}, pts = t.pts || [], out = [], col = o.color || DW_TRAY.trench.c, wpm = dwWpm(d); if(pts.length < 4) return out;
  const q = _tnQ(t, d), h = _dwmHalf(t, d), A = _dwmOffset(pts, h), B = _dwmOffset(pts, -h), ring = A.slice(), n = A.length, dash = [2.6, 1.1]; for(let i = B.length - 2; i >= 0; i -= 2) ring.push(B[i], B[i + 1]);
  out.push({t:"p", pts:ring, z:true, st:null, fi:dwHexMix(col, 0.72), op:0.4}, {t:"p", pts:A, z:false, st:col, lw:0.3, dash}, {t:"p", pts:B, z:false, st:col, lw:0.3, dash}, {t:"l", segs:[A[0], A[1], B[0], B[1], A[n - 2], A[n - 1], B[n - 2], B[n - 1]], st:col, lw:0.3});
  { const S = [], st = Math.max(7 * wpm, h * 2.2); for(let i = 2; i < pts.length; i += 2){ const x = pts[i] - pts[i - 2], y = pts[i + 1] - pts[i - 1], L = Math.hypot(x, y), ux = x / L, uy = y / L; if(L > 0) for(let s = st / 2; s < L - h * 0.6 && S.length < 3200; s += st){ if(s < h * 0.6) continue; const cx = pts[i - 2] + ux * s, cy = pts[i - 1] + uy * s, k = h * 0.6; S.push(cx - ux * k - uy * h * 0.86, cy - uy * k + ux * h * 0.86, cx + ux * k + uy * h * 0.86, cy + uy * k - ux * h * 0.86); } } if(S.length) out.push({t:"l", segs:S, st:col, lw:0.12}); }      // dug ground: a stroke across it now and then
  if(o.label === false) return out; const th = dwTxtH(d); { let b = 2, bl = -1; for(let i = 2; i < pts.length; i += 2){ const l = Math.hypot(pts[i] - pts[i - 2], pts[i + 1] - pts[i - 1]); if(l > bl){ bl = l; b = i; } } let ang = Math.atan2(pts[b + 1] - pts[b - 1], pts[b] - pts[b - 2]) * 180 / Math.PI; if(ang > 90) ang -= 180; if(ang < -90) ang += 180; const a = ang * Math.PI / 180, off = h + th * 0.35, W = q ? dwTnWarn(q, d) : [];
    out.push({t:"x", s:[(W.length ? "\u26A0 " : "") + (t.tag || ""), q ? `${_tnMm(q.V.w)} \u00D7 ${_tnMm(q.V.dep)} mm` : ""].filter(Boolean).join(" \u00B7 "), x:(pts[b] + pts[b - 2]) / 2 - Math.sin(a) * off, y:(pts[b + 1] + pts[b - 1]) / 2 + Math.cos(a) * off, h:th * 0.8, r:ang, al:"c", va:"b", co:col, b:true, halo:true, lb:{p:5, L:bl, o:off}}); }
  // where its section is cut: a heavy stroke on both sides, the arrows the way one looks, the letter of the section
  const g = q && dwTnLetters(d).get(t.id); if(g){ const u = dwUpm(d), c = _tnAtS(q, q.sec), x = c.x * u, y = c.y * u, a = h + 0.7 * wpm, b = a + 3.6 * wpm, r = 1.9 * wpm; [1, -1].forEach(s => { const nx = -c.uy * s, ny = c.ux * s, px = x + nx * b, py = y + ny * b, e = b + th * 0.95; out.push({t:"l", segs:[x + nx * a, y + ny * a, px, py], st:DW_INK, lw:0.55}, {t:"p", pts:[px, py, px + c.ux * r - nx * r * 0.42, py + c.uy * r - ny * r * 0.42, px + c.ux * r * 0.12 - nx * r * 0.9, py + c.uy * r * 0.12 - ny * r * 0.9], z:true, fi:DW_INK, st:null}, {t:"x", s:g.l, x:x + nx * e, y:y + ny * e, h:th * 1.15, r:0, al:"c", va:"m", co:DW_INK, b:true, halo:true, lb:{p:0}}); }); }
  return out;
};
const _tnLg0 = dwMepLegend; dwMepLegend = function(d, rows, o){
  _tnLg0(d, rows, o); if(o && o.cab === false) return; const T = (d.trays || []).filter(t => _tnIs(t) && dwTrayOn(t, o && o.view) && (t.pts || []).length >= 4); if(!T.length) return; const u = dwUpm(d), S = new Map();
  T.forEach(t => { const q = _tnQ(t, d), k = q ? `${_tnMm(q.V.w)} mm wide` : "", r = S.get(k) || {t:"tray", k:"trench", lv:"", lb:`Trench for cables${k ? ", " + k : ""}`, len:0, c:DW_TRAY.trench.c}; r.len += u ? dwPolyLen(t.pts) / u : 0; S.set(k, r); }); S.forEach(r => { r.n = u ? dwCeilM(r.len) + " m" : ""; rows.push(r); });
};
const _tnLs0 = dwMepLegendSym; dwMepLegendSym = function(P, r, x, cy, f){
  if(r.k !== "trench") return _tnLs0(P, r, x, cy, f); const h = 1.2 * f, c = DW_TRAY.trench.c; P.style({stroke:null, fill:dwHexMix(c, 0.84)}); P.path([[x, cy - h, x + 9 * f, cy - h, x + 9 * f, cy + h, x, cy + h]], true); P.style({stroke:c, lw:0.3, dash:[1.6, 0.8]}); P.path([[x, cy - h, x + 9 * f, cy - h], [x, cy + h, x + 9 * f, cy + h]], false); P.style({stroke:c, lw:0.12}); P.path([1.6, 4.2, 6.8].map(k => [x + k * f, cy + h * 0.9, x + (k + 0.9) * f, cy - h * 0.9]), false);
};

// ════════════════════════════════════════════════════════════════════════════
//  QUANTITIES, CHECKS, SHEETS
// ════════════════════════════════════════════════════════════════════════════
// What a trench takes, for its whole length as at its section: m³ in the ground as it lies, m, m²
function dwTnQty(q){
  const V = q.V, L = q.L, w = V.w / 1000, sf = Math.min(V.sf, V.dep) / 1000, z = Math.min(V.sand / 1000, V.dep / 1000 - sf), full = V.S.reduce((s, e) => s + (e.h ? e.h.l.k === "b" ? e.D * e.H : Math.PI * e.D * e.D / 4 : 0), 0) / 1e6, fill = Math.max(0, w * z - full) * L, back = w * Math.max(0, V.dep / 1000 - sf - z) * L, S = new Map(), T = new Map();
  (DW_TN_SU[q.t.su] ? [{su:q.su, a:0, b:L}] : q.S).forEach(s => { if(DW_TN_SU[s.su].L.length) S.set(s.su, (S.get(s.su) || 0) + (s.b - s.a) * w); }); V.tapes.forEach(e => { const k = dwTnTape(q.t, e.g).lb; T.set(k, {n:(T.get(k) || {n:0}).n + e.n * L, g:e.g, t:q.t}); });
  return {L, dig:w * V.dep / 1000 * L, sand:V.con ? 0 : fill, con:V.con ? fill : 0, back, sur:Math.max(0, w * (V.dep / 1000 - sf) * L - back), tape:T, tile:V.K.filter(k => k.tile).length * L, su:S};
}
// What is not right with a trench: [{t: in words, std, fix: a button}]
function dwTnWarn(q, d){
  if(q.W) return q.W; const V = q.V, t = q.t, R = dwTnRule(t), W = [], nm = {hv:"high voltage", pw:"power", tc:"low current"}, src = {"":"usual practice, German guides to DIN VDE 0100-520", uk:"SSEN, Openreach", nec:"NEC Table 300.5", hk:"EMSD code of practice 2020"}[t.st || ""], m = v => _tnMm(v) + " mm";
  V.K.forEach(k => { if(k.top < k.need - 1 && !V.none) W.push({t:`The top of the ${nm[k.k]} ${k.dir ? "cables" : "ducts"} is ${m(k.top)} deep, ${m(k.need)} are asked for here.`, std:src}); });
  if(!V.none && V.w < V.wn - 1) W.push({t:`${m(V.w)} is too narrow for what lies in it: ${m(V.wn)} are needed${!V.over && V.K.length > 1 ? `, with ${DW_TN.apart} mm between power and low current` : ""}.`, std:V.K.length > 1 ? "EMSD code of practice 2020" : ""});
  if(!DW_TN_SU[t.su]){ const r = q.S.filter(s => Math.max(...V.K.map(k => dwTnNeed(t, k.k, !k.dir, DW_TN_SU[s.su].cl) - (V.H - k.y - k.h))) > V.cv + 1), l = r.reduce((s, z) => s + z.b - z.a, 0); if(l >= 0.6) W.push({t:`${dwFmtLen(l)} m of it lie under ${_tnAnd([...new Set(r.map(s => DW_TN_SU[s.su].lb.toLowerCase()))])}, where it has to be deeper.`, std:src, fix:["Make that part a trench of its own", `dwTnSplitOf(${jsArg(t.id)})`]}); }
  const I = q.I.filter(h => h.l.k === "c"), bare = [...new Set(I.map(h => h.l.o))].filter(c => !_tnTough(c)); if(bare.length) W.push({t:`${_tnTags(bare, 4) || "A cable"} ${bare.length === 1 ? "is" : "are"} laid in the ground without a duct and not made for it: take an armoured or outdoor type, or a duct.`, std:"IEC 60364-5-52"});
  if(V.con && I.length) W.push({t:"Cables lie in the concrete without a duct: they could never be changed.", std:""});
  if(V.tapes.some(e => e.d < V.sf) && V.sf > 0) W.push({t:"The warning tape lies in the base of the surface: it would be torn up with it.", std:""}); if(V.dep >= DW_TN.deep) W.push({t:`${m(V.dep)} deep: from ${dwRound(DW_TN.deep / 1000, 1)} m on its sides have to be held or cut back.`, std:"OSHA 1926.652"});
  if(q.off0) W.push({t:"Nothing lies in it where its section is cut: the fullest place is drawn.", std:""}); return q.W = W;
}
// Made to lie in the ground: armoured, or outdoor with a sheath of polyethylene
function _tnTough(c){ const T = DW_CABLES[c.t] || {}, p = typeof DW_CB_PWR !== "undefined" && DW_CB_PWR[c.t]; return !!(T.out || T.sw || T.er || (c.fb || {}).con === "arm" || (T.fib || {}).con === "arm" || /SWA|armour|direct burial|outdoor/i.test(T.lb || "") || p && p[0] >= 25 && /XLPE/.test(T.lb || "")); }
function dwTnChecks(d){ return (d.trays || []).some(_tnIs) ? dwTnModel(d).T.flatMap(q => dwTnWarn(q, d).map(w => ({id:q.t.id, lb:q.t.tag || "Trench", w}))) : []; }
if(typeof dwCbAllChecks === "function"){ const _tnCk0 = dwCbAllChecks; dwCbAllChecks = function(d){ return _tnCk0(d).concat(dwTnChecks(d).map(c => ({c:null, lb:c.lb, w:c.w}))); }; }
// The bill: the digging by the metre with filling back, what goes into it, the surface that is broken out. A duct that lies in a trench has its tape there
let _tnBq = null;
const _tnBo0 = dwMepBoq; dwMepBoq = function(d, add){ const T = (d.trays || []).some(_tnIs); if(!T) return _tnBo0(d, add); const M = dwTnModel(d), in_ = new Map(); M.lines.forEach(l => { if(l.k === "d" && !l.c) in_.set(l.o.id, l.iv.reduce((s, h) => s + h.b - h.a, 0)); }); _tnBq = in_; try{ return _tnBo0(d, add); } finally { _tnBq = null; } };
const _tnCb0 = dwRtCondBoq; dwRtCondBoq = function(t, Q, sz, add, red){ const m = _tnBq && _tnBq.get(t.id); if(!m) return _tnCb0(t, Q, sz, add, red); return _tnCb0(t, Q, sz, (k, r) => { if(/^rtw\|/.test(k)){ const l = Q.len - m; if(l < 0.5) return; r = r.slice(); r[5] = Math.ceil(l); } add(k, r); }, red); };
const _tnBg0 = dwGsBoq; dwGsBoq = function(d, add){
  _tnBg0(d, add); if(!dwUpm(d) || !(d.trays || []).some(_tnIs)) return; const M = dwTnModel(d), S = new Map(), up = (k, lb, u, n) => { if(!(n > 0)) return; const r = S.get(k) || {lb, u, n:0}; r.n += n; S.set(k, r); };
  M.T.forEach(q => { const V = q.V, Q = dwTnQty(q); up(`tn|${_tnMm(V.w)}|${_tnMm(V.dep)}`, `Trench ${_tnMm(V.w)} mm wide, ${_tnMm(V.dep)} mm deep: dug, filled back in layers of ${DW_TN.lift} mm and compacted`, "m", Q.L); up("tns", "Fine sand without stones round cables and ducts in the ground", "m\u00B3", Q.sand); up("tnc", "Concrete round cable ducts in the ground, with spacers", "m\u00B3", Q.con); Q.tape.forEach((e, s) => { const c = dwTnTape(e.t, e.g); up(`tnt|${e.g}|${c.c}|${s}`, `Warning tape \u201C${s}\u201D, ${DW_TN.tape} mm wide, ${{"#D32F2F":"red", "#F57C00":"orange", "#FFD21F":"yellow"}[c.c] || ""}`, "m", e.n); }); up("tnp", "Cable protection tiles or covers over power cables in the ground", "m", Q.tile); Q.su.forEach((m, s) => up("tnu|" + s, `${DW_TN_SU[s].lb}: broken out over a trench and made good as it was`, "m\u00B2", m)); });
  S.forEach((r, k) => add(k, ["", _dwCbLbOv(d, k) || r.lb, _dwCbModel(d, k), "Cable trenches", r.u, r.u === "m" ? dwCeilM(r.n) : dwRound(Math.ceil(r.n * 10 - 1e-6) / 10, 1)]));
};

// ── The schedule ────────────────────────────────────────────────────────────
const _tnIn = q => { const N = _tnNos(q.V), L = N.map(e => e.h.l), du = L.filter(l => l.k === "d").length, b = L.filter(l => l.k === "b").length, c = N.filter(e => e.h.l.k === "c").reduce((s, e) => s + e.h.l.n, 0); return [du ? `${du} duct${du === 1 ? "" : "s"}` : "", b ? `${b} run${b === 1 ? "" : "s"}` : "", c ? `${c} cable${c === 1 ? "" : "s"}` : ""].filter(Boolean).join(", ") || "Nothing yet"; };
function dwTnRows(d){
  const M = dwTnModel(d), L = dwTnLetters(d), n = v => v ? _tnM3(v).toLocaleString("en-GB") : "", rows = [{hd:["TRENCH", "SECTION", "SURFACE", "LENGTH (M)", "WIDTH (MM)", "DEPTH (MM)", "TO THE TOP (MM)", "IN IT AT THE SECTION", "DUG (M\u00B3)", "SAND (M\u00B3)", "CONCRETE (M\u00B3)", "BACKFILL (M\u00B3)", "SURPLUS (M\u00B3)"]}], T = {L:0, dig:0, sand:0, con:0, back:0, sur:0};
  M.T.forEach(q => { const V = q.V, Q = dwTnQty(q); Object.keys(T).forEach(k => { T[k] += Q[k]; }); rows.push([q.t.tag || "", (L.get(q.t.id) || {}).l || "", DW_TN_SU[q.su].lb + (!DW_TN_SU[q.t.su] && q.S.some(s => s.su !== q.su) ? " and more" : ""), dwFmtLen(q.L), _tnMm(V.w), _tnMm(V.dep), _tnMm(V.cv), _tnIn(q), n(Q.dig), n(Q.sand), n(Q.con), n(Q.back), n(Q.sur)]); });
  if(M.T.length > 1) rows.push(["TOTAL", "", "", dwFmtLen(T.L), "", "", "", "", n(T.dig), n(T.sand), n(T.con), n(T.back), n(T.sur)]);
  if(M.T.length){ const I = []; M.T.forEach(q => _tnNos(q.V).forEach(e => { const l = e.h.l, own = l.k === "c" || l.own ? [l.o] : l.in; I.push([q.t.tag || "", String(e.no), dwTnWhat(e.h, d), "", "", "", "", [l.k === "c" ? "" : l.o.tag || "", _tnTags(own, 12)].filter((s, i, a) => s && a.indexOf(s) === i).join(": ") || (l.k === "c" ? "" : "empty")]); })); if(I.length) rows.push({sec:"What lies in each, with its number in the section"}, {hd:["TRENCH", "NO.", "WHAT", "", "", "", "", "TAG AND CABLES"]}, ...I); }
  dwTnChecks(d).forEach(c => rows.push(["CHECK", `${c.lb}: ${c.w.t}`])); if(M.T.length) rows.push(["NOTE", "Volumes as they lie in the ground, for the whole length as at the section: soil that is dug up takes more room. The surface is in the depth."]);
  return {w:[0.1, 0.06, 0.17, 0.07, 0.07, 0.07, 0.08, 0.17, 0.06, 0.06, 0.07, 0.07, 0.07], rows:M.T.length ? rows : []};
}
// ── The sheet with the sections ─────────────────────────────────────────────
// All of them at one scale: the largest at which each takes half the width of the sheet at the most
const DW_TN_SC = [5, 10, 20, 25, 50, 100];
function dwTnPages(d, per){
  if(!dwUpm(d) || !(d.trays || []).some(_tnIs)) return []; const M = dwTnModel(d); dwTnLetters(d); if(!(M.G || []).length) return []; M.pg = M.pg || {}; if(M.pg[per]) return M.pg[per]; const pap = Object.keys(DW_PAPER).find(p => dwMepPer(d, p) === per) || d.paper || "A3", G = dwSheetGeom(d, pap), W = G.area.w - 8, H = G.area.h - 22, gp = 9 * G.f, th = 2.3 * G.f, box = (g, N) => { const b = dwTnSecOf(g, d, {th:th * N, N}).b; return {g, w:(b[2] - b[0]) / N, h:(b[3] - b[1]) / N}; };
  let N = 0, B = []; for(N of DW_TN_SC){ B = M.G.map(g => box(g, N)); if(B.every(b => b.w <= (W - gp) / 2 && b.h <= H * (M.G.length > 2 ? 0.52 : 0.72))) break; }
  const out = [], put = r => { const x = r.reduce((s, b) => s + b.w, 0), k = Math.min(gp * 3, r.length > 1 ? (W - x) / (r.length - 1) : 0); let at = 0; r.forEach(b => { b.x = at; at += b.w + k; }); return Math.max(...r.map(b => b.h)); }; let P = [], y = 0, R = [], rw = 0; const row = () => { if(!R.length) return; const h = put(R); if(P.length && y + h > H){ out.push(P); P = []; y = 0; } R.forEach(b => { b.y = y; P.push(b); }); y += h + gp; R = []; rw = 0; };
  B.forEach(b => { if(R.length && rw + b.w > W) row(); R.push(b); rw += b.w + gp; }); row(); if(P.length) out.push(P); return M.pg[per] = out.map(L => ({N, th, W, H, L:L.map(b => ({id:b.g.Q[0].t.id, x:b.x, y:b.y}))}));
}
function dwTnPaint(P, d, c, A, f){
  const L = dwTnLetters(d), k = Math.min(1, (A.w - 8) / c.W, (A.h - 22) / c.H); c.L.forEach(b => { const g = L.get(b.id); if(!g) return; const r = dwTnSecOf(g, d, {th:c.th * c.N, N:c.N}), s = k / c.N, x = A.x + 4 + b.x * k - r.b[0] * s, y = A.y + A.h - 14 * f - 4 - b.y * k - r.b[3] * s; dwPaintPrims(P, r.P, {k:s, X:v => x + v * s, Y:v => y + v * s}); });
}
DW_MEP_SHEETS.tnx = {lb:"Trench sections", ck:"Trench sections", sc:"AS SHOWN"}; DW_MEP_SHEETS.tns = {lb:"Trench schedule", table:true, ck:"Trench schedule"};
{
  const pg = dwGsSheetPages, pt = dwGsPaint, em = dwGsEmptyNote, mi = dwGsMenuItems, sh = dwGsSheets, has = d => !!dwUpm(d) && (d.trays || []).some(t => _tnIs(t) && (t.pts || []).length >= 4);
  dwGsSheetPages = function(d, kind, per){ return kind === "tnx" ? dwTnPages(d, per) : kind === "tns" ? has(d) ? dwMepChunks(dwTnRows(d).rows, per) : [] : pg(d, kind, per); };
  dwGsPaint = function(P, d, kind, chunk, A, f){ if(kind === "tnx") dwTnPaint(P, d, chunk, A, f); else if(kind === "tns") dwMepTable(P, dwTnRows(d).w, chunk, A, f); else pt(P, d, kind, chunk, A, f); };
  dwGsEmptyNote = function(kind){ return kind === "tnx" || kind === "tns" ? "No trench drawn yet. Take Tray in the tool bar and choose Trench, or let the app dig for the ducts and cables that are in the ground." : em(kind); };
  dwGsMenuItems = function(d, ed){ const out = mi(d, ed), n = has(d) ? dwTnModel(d).T.length : 0; if(n){ dwTnLetters(d); out.push({v:"cb_tnx", label:`\u25A4 Trench sections (${dwTnModel(d).G.length || dwTnLetters(d).size})`}, {v:"cb_tns", label:`\u25A4 Trench schedule (${n})`}); } return out; };
  dwGsSheets = function(d, sheet){
    sh(d, sheet); if(!has(d)) return; const M = dwTnModel(d), L = dwTnLetters(d), r = v => dwRound(v, 2);
    sheet("Trenches", "Cable trenches: size, depth and quantities (volumes as they lie in the ground)", ["Trench", "Section", "Surface", "Rule", "Length (m)", "Width (mm)", "Depth (mm)", "To the top (mm)", "Asked for (mm)", "Bed (mm)", "Cover of sand (mm)", "Tape over the top (mm)", "Dug (m\u00B3)", "Sand (m\u00B3)", "Concrete (m\u00B3)", "Backfill (m\u00B3)", "Surplus (m\u00B3)", "Warning tape (m)", "Tiles (m)", "Surface (m\u00B2)", "Checks"], M.T.map(q => { const V = q.V, Q = dwTnQty(q); return [q.t.tag || "", (L.get(q.t.id) || {}).l || "", DW_TN_SU[q.su].lb, dwTnRule(q.t).lb, r(q.L), Math.round(V.w), Math.round(V.dep), Math.round(V.cv), Math.round(V.need), V.bd, V.cs, V.tp, r(Q.dig), r(Q.sand), r(Q.con), r(Q.back), r(Q.sur), r([...Q.tape.values()].reduce((s, e) => s + e.n, 0)), r(Q.tile), r([...Q.su.values()].reduce((s, v) => s + v, 0)), dwTnWarn(q, d).map(w => w.t).join(" ")]; }));
    sheet("In the trenches", "What lies in each trench at its section", ["Trench", "No.", "What", "Tag", "Outside (mm)", "Cables", "Fill (%)"], M.T.flatMap(q => _tnNos(q.V).map(e => { const l = e.h.l, own = l.k === "c" || l.own ? [l.o] : l.in, F = l.k === "d" && !l.own ? dwMepTrayFill(l.o, Object.assign({}, d, {cables:own})) : null; return [q.t.tag || "", e.no, dwTnWhat(e.h, d), l.o.tag || "", dwRound(l.D, 1), own.map(c => c.tag || "").filter(Boolean).join(", "), F && F.n ? Math.round(F.pct) : ""]; })));
  };
}

// ════════════════════════════════════════════════════════════════════════════
//  DIGGING FOR WHAT IS IN THE GROUND
// ════════════════════════════════════════════════════════════════════════════
const _tnQof = (P, t) => { let s = 0; const G = _dwTpLegs(P).map(g => { g.s0 = s; s += g.L; return g; }); return {t:t || {id:"", t:"trench"}, P, G, L:s, half:DW_TN.wmin / 2000, I:[], S:[]}; };
// The points of a line between a and b metres along it
function _tnSub(G, a, b){ const P = [], at = (g, s) => [g.a[0] + g.ux * (s - g.s0), g.a[1] + g.uy * (s - g.s0)], put = q => { const l = P[P.length - 1]; if(!l || Math.hypot(l[0] - q[0], l[1] - q[1]) > 0.002) P.push(q); }; G.forEach(g => { const x = Math.max(a, g.s0), y = Math.min(b, g.s0 + g.L); if(y - x > 1e-6){ put(at(g, x)); put(at(g, y)); } }); return P; }
// The stretches of a line that lie in no trench of T: [[a, b]] in metres along it. A cable is dug for only outside the rooms and where it is not in a duct of its own
function _tnGaps(l, T, M, d){
  const n = l.G.reduce((s, g) => s + g.L, 0); let K = [[0, n]]; const cut = (a, b) => { K = K.flatMap(([x, y]) => b <= x || a >= y ? [[x, y]] : [[x, a], [b, y]].filter(z => z[1] - z[0] > 0.02)); }; _tnBeside(l, T).forEach(h => cut(h.a - 0.05, h.b + 0.05));
  if(l.c){ const D = M.lines.filter(q => q.k !== "c" && !q.c && (l.o.tr || []).includes(q.o.id)).map(q => ({t:q.o, G:q.G, half:0.05})); if(D.length) _tnBeside(l, D).forEach(h => cut(h.a - 0.05, h.b + 0.05)); if((d.rooms || []).length && K.length){ const m = Math.min(2000, Math.max(1, Math.ceil(n / 0.2))); for(let i = 0; i < m; i++){ const s = n * (i + 0.5) / m, g = l.G.find(g => s <= g.s0 + g.L + 1e-6) || l.G[l.G.length - 1], x = (g.a[0] + g.ux * (s - g.s0)) * M.u, y = (g.a[1] + g.uy * (s - g.s0)) * M.u; if(dwRoomOfPt(d, x, y)) cut(n * i / m - 1e-6, n * (i + 1) / m + 1e-6); } } }
  return K;
}
// Where a trench is made in another way: [{a, b, su}] by the surface over it, what is shorter than 1 m goes with its neighbour. Under a road it reaches half a metre further on both sides
function _tnParts(q){
  const S = []; if(DW_TN_SU[q.t.su]) return [{a:0, b:q.L, su:q.su}]; q.S.forEach(s => { const p = S[S.length - 1]; if(p && (p.su === s.su || s.b - s.a < 1)) p.b = s.b; else if(p && p.b - p.a < 1 && S.length === 1){ p.su = s.su; p.b = s.b; } else S.push({a:s.a, b:s.b, su:s.su}); });
  S.forEach((s, i) => { if(DW_TN_SU[s.su].cl !== "road") return; [[S[i - 1], -1], [S[i + 1], 1]].forEach(([p, k]) => { if(!p || DW_TN_SU[p.su].cl === "road") return; const v = Math.min(0.5, (p.b - p.a) / 2); if(k < 0){ p.b -= v; s.a -= v; } else { p.a += v; s.b += v; } }); }); return S;
}
// The trenches for what lies in the ground without one, not yet in the drawing. The longest line first: what lies beside it goes with it. ids: for these runs and cables only
function dwTnDig(d, ids){
  const M = dwTnModel(d), u = M.u, T = M.T.slice(), N = []; if(!u) return []; const len = l => l.G.reduce((s, g) => s + g.L, 0), A = _tnAreas(d);
  M.lines.filter(l => (l.k !== "c" && !l.c || l.bur) && (!ids || ids.includes(l.o.id))).sort((a, b) => (a.c ? 1 : 0) - (b.c ? 1 : 0) || len(b) - len(a)).forEach(l => _tnGaps(l, T, M, d).forEach(([a, b]) => { if(b - a < DW_TN.piece) return; const q = _tnQof(_tnSub(l.G, a, b)); if(q.G.length){ T.push(q); N.push(q); } }));
  const out = []; N.forEach(q => {
    // its line in the middle of what lies in it
    let w = 0, s = 0; const B = M.lines.filter(l => l.k !== "c" && !l.c || l.bur).flatMap(l => _tnBeside(l, [q]).map(h => ({a:h.s0, b:h.s1, lo:h.off - l.D / 2000, hi:h.off + l.D / 2000}))), E = [...new Set(B.flatMap(h => [h.a, h.b]))].sort((a, b) => a - b); for(let i = 1; i < E.length; i++){ const m = (E[i] + E[i - 1]) / 2, k = E[i] - E[i - 1], I = B.filter(h => h.a <= m && h.b >= m); if(I.length){ w += k; s += k * (Math.min(...I.map(h => h.lo)) + Math.max(...I.map(h => h.hi))) / 2; } }
    const off = w > 0 ? s / w : 0, P = Math.abs(off) > 0.02 ? _dwTpPts({pts:_dwmOffset(q.P.flatMap(p => [p[0] * u, p[1] * u]), off * u)}, u) : q.P, r = _tnQof(P); if(!r.G.length) return; r.S = dwTnSurfs(d, r.G, A);
    _tnParts(r).forEach(z => { const p = _tnSub(r.G, z.a, z.b).flatMap(v => [dwRound(v[0] * u, 4), dwRound(v[1] * u, 4)]); if(p.length >= 4) out.push({id:dwId("t"), t:"trench", z:DW_TN.z, pts:p}); });
  }); return out;
}
window.dwTnDigRun = function(ids){
  const E = _dwE; if(!E || !E.canEdit) return; const d = E.d; if(!dwUpm(d)) return toast("Calibrate the drawing first: a trench needs its length"); const N = dwTnDig(d, ids || null); if(!N.length) return toast(ids ? "It lies in a trench already" : dwTnModel(d).lines.length ? "All that is in the ground lies in a trench already" : "Nothing on this drawing is in the ground yet");
  dwEdBegin(); N.forEach(t => { t.tag = dwMepNextTrayTag(d, "trench"); dwTnNew(t, d); _tnPut(d, t); }); dwEdChanged(); if(E.sel) dwEdPanel(); const M = dwTnModel(d), l = N.reduce((s, t) => s + ((M.by.get(t.id) || {}).L || 0), 0); dwEdHint(`<b>${N.length === 1 ? _dwEsc(N[0].tag) : N.length + " trenches"}</b> dug, ${dwFmtLen(l)} m. <button type="button" class="pri" onclick="dwMepSheetOpen('tnx')">Trench sections</button>`, 9000);
};
// One trench for each surface: the first part keeps its number, the cables in it go with the parts they lie in
function dwTnSplit(d, q, S){
  const t = q.t, u = dwUpm(d), M = dwTnModel(d), at = q.sec, L = M.lines.filter(l => l.c && (l.o.tr || []).includes(t.id)).map(l => l.c), N = S.map((z, i) => { const pts = _tnSub(q.G, z.a, z.b).flatMap(v => [dwRound(v[0] * u, 4), dwRound(v[1] * u, 4)]); if(!i) return {t, pts, z}; const c = Object.assign({}, t, {id:dwId("t")}); delete c.sa; delete c.note; return {t:c, pts, z}; }).filter(n => n.pts.length >= 4);
  delete t.sa; N.forEach((n, i) => { n.t.pts = n.pts; if(i){ n.t.tag = dwMepNextTrayTag(d, "trench"); d.trays.splice(d.trays.indexOf(N[i - 1].t) + 1, 0, n.t); } }); const H = N.find(n => at >= n.z.a && at <= n.z.b); if(H && H.t !== t) (d.notes || []).forEach(n => { if(n.tn === t.id) n.tn = H.t.id; });
  const Q = N.map(n => _tnQof(_dwTpPts(n.t, u), n.t)); L.forEach(c => { const l = {k:"c", c, o:c, G:_tnQof(_dwTpPts(c, u)).G, bur:true, tr:[]}, I = Q.filter(r => _tnBeside(l, [r]).some(h => h.b - h.a > 0.3)).map(r => r.t.id), o = d.cables.find(x => x.id === c.id) || c; if(I.length) o.tr = (o.tr || []).flatMap(x => x === t.id ? I : [x]); }); return N.map(n => n.t);
}
window.dwTnSplitOf = function(id){ const E = _dwE, t = E && (E.d.trays || []).find(x => x.id === id); if(!t || !E.canEdit) return; const q = _tnQ(t, E.d), S = q ? _tnParts(q) : []; if(S.length < 2) return toast("One surface lies over all of it"); dwEdBegin(); const N = dwTnSplit(E.d, q, S); dwEdChanged(); dwEdPanel(); toast(`${N.length} trenches now, each for its own surface: ${N.map(n => n.tag).join(", ")}`); };

// ── A trench drawn by hand ──────────────────────────────────────────────────
const _tnNw0 = dwMepNewTray; dwMepNewTray = function(pts){
  const E = _dwE, d = E.d, n = (d.trays || []).length, r = _tnNw0(pts), t = (d.trays || [])[n]; if(!_tnIs(t) || d.trays.length !== n + 1) return r;
  try{ _tnPut(d, t); if(!dwUpm(d)){ dwEdChanged(); return r; } dwHdJoinRun(t, d, true); dwEdChanged(); const q = _tnQ(t, d); if(!q) return r; const W = dwTnWarn(q, d), g = dwTnLetters(d).get(t.id);
    dwEdHint(`<b>${_dwEsc(t.tag)}</b> ${dwFmtLen(q.L)} m, ${_tnMm(q.V.w)} \u00D7 ${_tnMm(q.V.dep)} mm, ${_tnIn(q).toLowerCase()} in it. ${W.length ? "\u26A0 " + _dwEsc(W[0].t) + " " : ""}<button type="button" class="pri" onclick="dwTnPut(${jsArg(t.id)})">Put section ${g ? g.l + "\u2013" + g.l : ""} on the plan</button> Tap to start the next one.`, 12000);
  }catch(e){ console.warn("trench", e); } return r;
};
const _tnHn0 = dwMepTrayHint; dwMepTrayHint = function(T){
  const E = _dwE; if(E.trayType !== "trench") return _tnHn0(T); const d = E.d, u = dwUpm(d), btn = (lb, fn, cls) => `<button type="button"${cls ? ` class="${cls}"` : ""} onclick="${fn}">${lb}</button>`, L = T && T.pts.length >= 4 ? dwPolyLen(T.pts) : 0, st = E.tnSt != null ? E.tnSt : ((d.trays || []).filter(_tnIs).pop() || {}).st || "", loose = !T && u ? _tnLoose(d) : 0;
  return `<select class="sc-w" onchange="_dwE.trayType=this.value;_dwE.traySize=0;dwEdModeHint();dwEdRenderTmp()">${Object.keys(DW_TRAY).map(k => `<option value="${k}" ${k === "trench" ? "selected" : ""}>${DW_TRAY[k].lb}</option>`).join("")}</select>
    <select class="sc-w" aria-label="Rule for the depth" onchange="_dwE.tnSt=this.value">${Object.keys(DW_TN_ST).map(k => `<option value="${k}" ${k === st ? "selected" : ""}>${DW_TN_ST[k].lb}</option>`).join("")}</select>
    ${T && T.pts.length ? `<span>${T.pts.length / 2} pt${L && u ? " \u00B7 " + dwFmtLen(L / u) + " m" : ""}</span>${typeof dwTmpLenHTML === "function" ? dwTmpLenHTML(T) : ""}` : `<span>Tap along the ducts or cables, or where they will lie</span>${loose ? btn(`Dig for what is in the ground (${loose})`, "dwTnDigRun()", "pri") : ""}`}
    ${typeof dwAngSel === "function" ? dwAngSel() : ""}${T && T.pts.length ? btn("\u21B6 Point", "dwUndoPoint()") : ""}${T && T.pts.length >= 4 ? btn("Finish", "dwFinishTmp()", "pri") : ""}${btn(T ? "Cancel" : "Done", T ? "dwEdCancelTmp()" : "dwSetMode('select')")}`;
};
// How many ducts and cables are in the ground without a trench
function _tnLoose(d){ const M = dwTnModel(d); return M.lines.filter(l => (l.k !== "c" && !l.c || l.bur) && _tnGaps(l, M.T, M, d).some(g => g[1] - g[0] >= DW_TN.piece)).length; }
const _tnDl0 = dwMepOnTrayDelete; dwMepOnTrayDelete = function(d, id){ _tnDl0(d, id); if((d.notes || []).some(n => n.tn === id)) d.notes = d.notes.filter(n => n.tn !== id); };
// After every change: the sign of its depth for the older readers, and how large its picture is on the paper
const _tnCh0 = dwEdChanged; dwEdChanged = function(o){ const E = _dwE; if(E && E.d && E.canEdit) try{ dwTnTend(E.d); }catch(e){ console.warn("trenches", e); } return _tnCh0(o); };
function dwTnTend(d){ if(!(d.trays || []).some(_tnIs) || !dwUpm(d)) return; dwTnModel(d).T.forEach(q => { const z = -dwRound(q.V.cv / 1000, 3); if(q.t.z !== z) q.t.z = z; }); (d.notes || []).forEach(n => { if(n.tn){ const b = _tnBx(n, d); if(b && JSON.stringify(b) !== JSON.stringify(n.bx)) n.bx = b; } }); }

// ════════════════════════════════════════════════════════════════════════════
//  ITS SECTION AS A PICTURE ON THE PLAN
// ════════════════════════════════════════════════════════════════════════════
const DW_TN_PS = [10, 20, 25, 50];
function _tnPic(n, d){ const q = dwTnModel(d).by.get(n.tn); if(!q) return null; const g = dwTnLetters(d).get(n.tn), N = Number(n.sc) || 20, th = Math.max(1.5, (Number(d.txt) || 2.2) * 0.8) * N; return Object.assign(dwTnSecOf(g, d, {th, N}), {N, g}); }
// Its box in mm of the paper, from its place
function _tnBx(n, d){ const r = _tnPic(n, d); return r && r.b.map(v => dwRound(v / r.N, 1)); }
function dwTnBox(n, d){ const W = dwWpm(d), h = dwTxtH(d), b = n.bx || _tnBx(n, d); return b && dwTnModel(d).by.get(n.tn) ? [n.x + b[0] * W, n.y + b[1] * W, n.x + b[2] * W, n.y + b[3] * W] : [n.x, n.y - h, n.x + h * 18, n.y + h * 1.4]; }
const _tnNt0 = dwNotePrims; dwNotePrims = function(n, d){ if(!n.tn) return _tnNt0(n, d); const r = _tnPic(n, d); return r ? _tnAt(r.P, dwWpm(d) / r.N, Number(n.x) || 0, Number(n.y) || 0) : [{t:"x", s:"The section of a trench that is not here", x:n.x, y:n.y, h:dwTxtH(d), r:0, al:"l", va:"b", co:"#8A5A2B"}]; };
// Does a segment reach into a box
function _tnIn2(a, b, B){ let t0 = 0, t1 = 1; const dx = b[0] - a[0], dy = b[1] - a[1]; for(const [p, q] of [[-dx, a[0] - B[0]], [dx, B[2] - a[0]], [-dy, a[1] - B[1]], [dy, B[3] - a[1]]]){ if(Math.abs(p) < 1e-12){ if(q < 0) return false; continue; } const r = q / p; if(p < 0) t0 = Math.max(t0, r); else t1 = Math.min(t1, r); if(t0 > t1) return false; } return true; }
// A free place for a picture near a point: clear of the walls, the rooms, the lines, the devices, the words and the other pictures; not over a road or a lawn when there is a place beside them
function _tnSpot(d, b, x, y){
  const W = dwWpm(d), h = dwTxtH(d), S = [], B = [], U = [], seg = p => { for(let i = 2; i < (p || []).length; i += 2) S.push([[p[i - 2], p[i - 1]], [p[i], p[i + 1]]]); }, box = c => [Math.min(...c.map(p => p[0])), Math.min(...c.map(p => p[1])), Math.max(...c.map(p => p[0])), Math.max(...c.map(p => p[1]))];
  (d.walls || []).forEach(w => S.push([w.a, w.b])); (d.dims || []).forEach(q => { if(q.a && q.b) S.push([q.a, q.b]); }); (d.cables || []).concat(d.trays || []).forEach(c => seg(c.pts)); (d.zones || []).forEach(z => { if((z.pts || []).length > 5) seg(z.pts.concat(z.pts.slice(0, 2))); }); (d.notes || []).forEach(n => { if(n.tn) B.push(dwTnBox(n, d)); else { const L = String(n.s || "").split("\n"), z = h * (Number(n.sz) || 1); B.push([n.x, n.y - z * 1.45 * L.length, n.x + z * 0.6 * Math.max(...L.map(s => s.length)), n.y + z]); } });
  (d.items || []).forEach(i => { const c = dwItemCorners(i, d), K = dwKind(i.k) || {}, r = dwItR(i, d); if(K.under || i.k === "site_area"){ if(c.length > 2) U.push(box(c)); return; } B.push(c.length > 2 ? box(c) : [i.x - r, i.y - r * 2, i.x + r * 2, i.y + r * 1.6]); });
  const bw = b[2] - b[0], bh = b[3] - b[1], m = 5 * W, on = (p, q) => p[0] < q[2] && p[2] > q[0] && p[1] < q[3] && p[3] > q[1]; let best = null; for(let k = 1; k < 40 && !(best && best.v < k * bh * 0.2); k++) for(let i = 0; i < 24; i++){ const a = i / 24 * 6.2832, R = k * Math.min(bw, bh) * 0.2, cx = x + Math.cos(a) * (R + bw * 0.5), cy = y + Math.sin(a) * (R + bh * 0.5), q = [cx - bw / 2 - m, cy - bh / 2 - m, cx + bw / 2 + m, cy + bh / 2 + m]; if(B.some(p => on(p, q)) || S.some(s => _tnIn2(s[0], s[1], q)) || (d.rooms || []).length && dwRoomOfPt(d, cx, cy)) continue; const v = Math.hypot(cx - x, cy - y) + (U.some(p => on(p, q)) ? bh * 1.2 : 0); if(!best || v < best.v) best = {v, x:cx, y:cy}; }
  const e = dwRefExt(d), c = best || {x:e.maxX + bw / 2 + m, y:(e.minY + e.maxY) / 2}; return [c.x - (b[0] + b[2]) / 2, c.y - (b[1] + b[3]) / 2];
}
window.dwTnPut = function(id){
  const E = _dwE, d = E && E.d, t = d && (d.trays || []).find(x => x.id === id); if(!t) return; const q = _tnQ(t, d); if(!q) return toast("Calibrate the drawing first"); const go = n => { E.sel = {t:"note", id:n.id}; dwEdChanged(); dwSetMode("select"); E.sel = {t:"note", id:n.id}; _tnShow(n); dwEdRenderSel(); dwEdPanel(); };
  const G = dwTnLetters(d).get(id), old = (d.notes || []).find(n => n.tn && G && G.Q.some(z => z.t.id === n.tn)); if(old){ E.view.notes = true; E.sel = {t:"note", id:old.id}; dwSetMode("select"); E.sel = {t:"note", id:old.id}; _tnShow(old); dwEdRenderContent(); dwEdRenderSel(); dwEdPanel(); return toast("It is on the plan already"); } if(!E.canEdit) return;
  // the largest scale at which it takes less than about a third of the sheet
  const A = dwSheetArea(d.paper || "A1"), W = dwWpm(d), n = {id:dwId("n"), tn:id, x:0, y:0}; for(const s of DW_TN_PS){ n.sc = s; const b = _tnBx(n, d); if(!b || b[2] - b[0] <= Math.max(95, A.w * 0.3) && b[3] - b[1] <= Math.max(80, A.h * 0.4)) break; } n.bx = _tnBx(n, d); const c = _tnAtS(q, q.sec), u = dwUpm(d), p = _tnSpot(d, n.bx.map(v => v * W), c.x * u, c.y * u); n.x = dwRound(p[0], 4); n.y = dwRound(p[1], 4); dwEdBegin(); (d.notes = d.notes || []).push(n); E.view.notes = true; go(n); toast(`Section ${G.l}\u2013${G.l} is on the plan: drag it to its place`);
};
// The view moves so far that the picture is on the screen
function _tnShow(n){ const E = _dwE; try{ const b = dwTnBox(n, E.d), o = dwOrigin(E.d), [w, h] = dwEdSize(), s = Math.min(w * 0.86 / (b[2] - b[0]), h * 0.62 / (b[3] - b[1]), Math.max(E.s, 1e-9) * 40), P = b.slice(0, 2).concat(b.slice(2)); const a = dwW2S(P[0], P[1]), z = dwW2S(P[2], P[3]); if(Math.min(a[0], z[0]) > 8 && Math.max(a[0], z[0]) < w - 8 && Math.min(a[1], z[1]) > 8 && Math.max(a[1], z[1]) < h * 0.9 && Math.abs(z[0] - a[0]) > w * 0.35) return; E.s = s; E.tx = w / 2 - s * ((b[0] + b[2]) / 2 - o[0]); E.ty = h * 0.42 + s * ((b[1] + b[3]) / 2 - o[1]); dwEdApplyView(); }catch(e){ console.warn("view", e); } }

// ════════════════════════════════════════════════════════════════════════════
//  THE PANELS
// ════════════════════════════════════════════════════════════════════════════
// A section as an SVG for the screen, and the height of its letters in mm of the ground so that they are px high on a picture PX wide (k: how many letter heights stand beside the trench)
const _tnSvg = (r, lb) => { const b = r.b, w = b[2] - b[0], h = b[3] - b[1]; return `<div class="tn-pic"><svg viewBox="${dwRound(b[0], 1)} ${dwRound(-b[3], 1)} ${dwRound(w, 1)} ${dwRound(h, 1)}" role="img" aria-label="${_dwEsc(lb)}"><g transform="scale(1,-1)">${r.P.map(p => _dwPrimSVG(p, [0, 0], 2.6)).join("")}</g></svg></div>`; };
const _tnTh = (q, PX, px, k) => { const w = q.V.w, W = w + 2 * Math.max(170, Math.min(340, w * 0.45)); return Math.max(12, px * W / Math.max(40, PX - k * px)); };
const _tnKv = L => `<div class="dw-kv dw-kv3">${L.filter(x => x[1] !== "").map(x => `<div><span>${x[0]}</span><b>${x[1]}</b></div>`).join("")}</div>`;
function dwTnHTML(t){
  const E = _dwE, d = E.d, ed = E.canEdit, q = _tnQ(t, d), hd = `<div class="dw-ph"><span class="dw-cabsw" style="--c:${DW_TRAY.trench.c}"></span><div class="dw-pht"><input class="dw-tag" value="${_dwEsc(t.tag || "")}" ${ed ? `onchange="dwSetP('tag',this.value)"` : "disabled"} aria-label="Trench tag"><span>Trench${q ? ` \u00B7 ${_dwEsc(dwMepTraySize(t))} mm \u00B7 ${dwFmtLen(q.L)} m` : ""}</span></div><button type="button" class="dw-x sm" aria-label="Close" onclick="dwPanelClose()">\u2715</button></div>`, del = `<button type="button" class="btn btn-sm btn-danger" onclick="dwDeleteSel()">Delete</button>`;
  if(!q) return `${hd}<div class="dw-pb"><div class="dw-note">Calibrate the drawing: a trench needs its true size.</div>${ed ? `<div class="dw-acts">${del}</div>` : ""}</div>`;
  const V = q.V, R = dwTnRule(t), Q = dwTnQty(q), W = dwTnWarn(q, d), G = dwTnLetters(d).get(t.id), r = dwTnSec(q, d, {th:_tnTh(q, 350, 10.5, 8), panel:true}), A = _tnParts(q), num = (f, lb, ph) => _dwFld(lb, `<input type="number" inputmode="decimal" step="any" min="0" value="${t[f] == null ? "" : _dwEsc(t[f])}" placeholder="${_tnMm(ph)}" ${ed ? `onchange="dwSetP('${f}',this.value,1,1)"` : "disabled"}>`), sel = (f, L) => _dwSel(f, t[f] || "", L, true), L0 = DW_TN_SU[q.su].L, pic = (d.notes || []).some(n => n.tn && G.Q.some(z => z.t.id === n.tn)), here = new Set(r.N.map(e => e.h.l)), more = [...new Set(q.I.map(h => h.l))].filter(l => !here.has(l));
  const chip = c => `<span class="dw-chip" style="--c:${(DW_CABLES[c.t] || DW_CABLES.cat6).c}"><i></i>${_dwEsc(c.tag || "")}${ed && (c.tr || []).includes(t.id) ? ` <button type="button" aria-label="Take ${_dwEsc(c.tag || "it")} out" onclick="dwMepCabTray(${jsArg(c.id)},${jsArg(t.id)},0)">\u2715</button>` : ""}</span>`, line = (l, h, no) => { const own = l.k === "c" || l.own ? [l.o] : l.in; return `<div class="tn-i"><b>${no}</b><div>${_dwEsc(dwTnWhat(h, d))}${l.k === "c" ? "" : `<em>${_dwEsc(l.o.tag || "")}</em>`}<div class="dw-chips">${own.slice(0, 14).map(chip).join("") || `<span class="dw-note">empty</span>`}${own.length > 14 ? `<span class="dw-note">and ${own.length - 14} more</span>` : ""}</div></div></div>`; };
  return `${hd}<div class="dw-pb"><div class="dw-sec">${_tnSvg(r, `Section ${G.l}: ${_tnMm(V.w)} mm wide, ${_tnMm(V.dep)} mm deep`)}
    <div class="tn-ls">${r.W.map(w => `<div>${(w.c || [DW_TN_KC[w.k]]).map(c => `<i style="--c:${c}"></i>`).join("")}<span>${_dwEsc(w.s)}</span></div>`).join("")}</div>
    ${W.map(w => `<div class="dw-warn">\u26A0 ${_dwEsc(w.t)}${w.fix && ed ? ` <button type="button" class="btn btn-sm btn-secondary" onclick="${w.fix[1]}">${w.fix[0]}</button>` : ""}</div>`).join("")}
    <div class="dw-acts"><button type="button" class="btn btn-sm btn-primary" onclick="dwTnOpen(${jsArg(t.id)})">\u25A4 Section ${G.l}\u2013${G.l}</button>${pic || ed ? `<button type="button" class="btn btn-sm btn-secondary" onclick="dwTnPut(${jsArg(t.id)})">${pic ? "Show it on the plan" : "Put it on the plan"}</button>` : ""}</div></div>
  <div class="dw-sec"><div class="dw-sh">What is over it, and the rule</div>${_dwFld("Surface", sel("su", [["", "As on the plan: " + DW_TN_SU[q.su].lb.toLowerCase()]].concat(Object.keys(DW_TN_SU).map(k => [k, DW_TN_SU[k].lb]))), "w")}${_dwFld("Rule for the depth", sel("st", Object.keys(DW_TN_ST).map(k => [k, DW_TN_ST[k].lb])), "w")}${V.K.some(k => k.k !== "tc") ? `<div class="dw-tgs">${_dwChkF("hv", !!t.hv, "Its power cables are high voltage")}</div>` : ""}<div class="dw-note">${_dwEsc(_tnSay(q))}</div></div>
  <div class="dw-sec"><div class="dw-sh">Its measures (mm)</div><div class="dw-grid2">${num("cv", "Down to the highest top", V.cvn)}${num("w", "Width", V.wn)}${V.con ? "" : num("bd", "Sand bed", R.bd) + num("cs", "Sand over the top", R.cs)}${num("tp", "Warning tape over the top", V.tp)}${L0.length ? num("s1", L0[0][1], L0[0][2]) : ""}${L0.length > 1 ? num("s2", L0[L0.length - 1][1], L0[L0.length - 1][2]) : ""}
    ${V.S.filter(e => e.h && e.h.l.k !== "c").length > 1 ? num("nc", "Ducts in a row", V.S.filter(e => e.y < 1 && e.h && e.h.l.k !== "c").length) : ""}${V.K.length > 1 ? _dwFld("Power and low current", sel("ov", [["", V.over ? "One over the other" : "Side by side"], ["side", "Always side by side"], ["over", "Always one over the other"]])) : ""}
    ${_dwFld("Cable tiles", sel("tl", [["", V.K.some(k => k.tile) && t.tl !== "y" ? "Over the power cables" : "As needed: none"], ["y", "Yes"], ["n", "No"]]))}${_dwFld("Round them", sel("sr", [["", "Fine sand"], ["conc", "Concrete (duct bank)"]]))}</div>
    ${_dwFld("Words on the tape", `<input type="text" value="${_dwEsc(t.tw || "")}" placeholder="${_dwEsc(dwTnTape(Object.assign({}, t, {tw:""}), V.tapes[0].g).lb)}" ${ed ? `onchange="dwSetP('tw',this.value,0,1)"` : "disabled"}>`, "w")}
    ${ed ? _dwFld(`Section cut ${dwFmtLen(q.sec)} m along it${t.sa == null ? "" : ` <button type="button" class="tn-au" onclick="dwSetP('sa','',0,1)">Fullest place</button>`}`, `<input type="range" min="0" max="1" step="0.01" value="${dwRound(q.sec / (q.L || 1), 2)}" onchange="dwSetP('sa',this.value,1,1)" aria-label="Where the section is cut">`, "w") : ""}</div>
  <div class="dw-sec"><div class="dw-sh">What lies in it</div>${r.N.map(e => line(e.h.l, e.h, e.no)).join("") || `<div class="dw-note">Nothing yet. A duct or a cable in the ground that runs along it lies in it by itself.</div>`}${more.length ? `<div class="dw-note">Elsewhere along it</div>${more.map(l => line(l, q.I.find(h => h.l === l), "")).join("")}` : ""}
    ${ed ? `<div class="dw-acts"><button type="button" class="btn btn-sm btn-secondary" onclick="dwMepAutoTrayRun({trays:[${jsArg(t.id)}]})">\u229F Put the cables along it in</button>${A.length > 1 ? `<button type="button" class="btn btn-sm btn-secondary" onclick="dwTnSplitOf(${jsArg(t.id)})">Split it where the surface changes (${A.length})</button>` : ""}</div>` : ""}</div>
  <div class="dw-sec"><div class="dw-sh">Quantities</div>${_tnKv([["Dug", _tnM3(Q.dig) + " m\u00B3"], ["Sand", Q.sand ? _tnM3(Q.sand) + " m\u00B3" : ""], ["Concrete", Q.con ? _tnM3(Q.con) + " m\u00B3" : ""], ["Filled back", _tnM3(Q.back) + " m\u00B3"], ["Left over", _tnM3(Q.sur) + " m\u00B3"], ["Tape", dwFmtLen([...Q.tape.values()].reduce((s, e) => s + e.n, 0)) + " m"], ["Tiles", Q.tile ? dwFmtLen(Q.tile) + " m" : ""], ["Surface", Q.su.size ? dwFmtLen([...Q.su.values()].reduce((s, v) => s + v, 0)) + " m\u00B2" : ""]])}<div class="dw-note">As they lie in the ground, for its whole length as at the section.</div>${_dwFld("Note", _dwInp("note", t.note, "text"), "w")}</div>
  ${ed ? `<div class="dw-acts">${del}</div>` : ""}</div>`;
}
const _tnHt0 = dwMepTrayHTML; dwMepTrayHTML = function(t){ return _tnIs(t) ? dwTnHTML(t) : _tnHt0(t); };
// The whole section in a window of its own
window.dwTnOpen = function(id){
  const E = _dwE, d = E && E.d, q = d && dwTnModel(d).by.get(id), g = q && dwTnLetters(d).get(id); if(!g) return; const PX = Math.min(1000, Math.max(300, (window.innerWidth || 1000) - 44)), r = dwTnSecOf(Object.assign({}, g, {Q:[q].concat(g.Q.filter(z => z !== q))}), d, {th:_tnTh(q, PX, PX > 700 ? 12 : 9.2, 25)}), pic = (d.notes || []).some(n => n.tn && g.Q.some(z => z.t.id === n.tn));
  dwSheet(`${dwSheetHead(`Section ${g.l}\u2013${g.l}`, g.Q.map(z => z.t.tag || "").filter(Boolean).join(", "))}<div class="dw-body">${_tnSvg(r, `Section ${g.l}`)}</div><div class="dw-ft"><button class="btn btn-secondary" onclick="dwSheetClose()">Close</button>${E.canEdit || pic ? `<button class="btn btn-secondary" onclick="dwSheetClose();dwTnPut(${jsArg(id)})">${pic ? "Show it on the plan" : "Put it on the plan"}</button>` : ""}<button class="btn btn-primary" onclick="dwMepSheetPdf('tnx')">\u2B07 PDF, all sections</button></div>`, {wide:true});
};
const _tnNh0 = dwPropsNoteHTML; dwPropsNoteHTML = function(n){
  if(!n.tn) return _tnNh0(n); const E = _dwE, d = E.d, ed = E.canEdit, q = dwTnModel(d).by.get(n.tn), g = q && dwTnLetters(d).get(n.tn), t = q && q.t;
  return `<div class="dw-ph"><span class="dw-cabsw" style="--c:${DW_TRAY.trench.c}"></span><div class="dw-pht"><b>${g ? `Section ${g.l}\u2013${g.l}` : "Section of a trench"}</b><span>${g ? _dwEsc(_tnAnd(g.Q.map(z => z.t.tag || "").filter(Boolean), 4)) : "The trench is not on this drawing"}</span></div><button type="button" class="dw-x sm" aria-label="Close" onclick="dwPanelClose()">\u2715</button></div>
  <div class="dw-pb"><div class="dw-sec">${q ? `${_dwFld("Scale of the picture", `<select ${ed ? `onchange="dwSetP('sc',Number(this.value),0,1)"` : "disabled"}>${[...new Set(DW_TN_PS.concat(5, 100, Number(n.sc) || 20))].sort((a, b) => a - b).map(s => `<option value="${s}" ${s === (Number(n.sc) || 20) ? "selected" : ""}>1:${s}</option>`).join("")}</select>`, "w")}<div class="dw-note">It follows the trench: what you change there changes here. Drag it to its place. It is drawn on the PDF, the DXF and the big sheets too.</div>` : `<div class="dw-note">Delete this picture, or bring the trench back with Undo.</div>`}</div>
  <div class="dw-acts">${q ? `<button type="button" class="btn btn-sm btn-primary" onclick="dwTnOpen(${jsArg(t.id)})">\u25A4 Open the section</button><button type="button" class="btn btn-sm btn-secondary" onclick="dwTnSel(${jsArg(t.id)})">The trench and its measures</button>` : ""}${ed ? `<button type="button" class="btn btn-sm btn-danger" onclick="dwDeleteSel()">Delete</button>` : ""}</div></div>`;
};
window.dwTnSel = function(id){ const E = _dwE; if(!E) return; E.view.tray = true; E.sel = {t:"tray", id}; dwEdRenderContent(); dwEdRenderSel(); dwEdPanel(); };
Object.assign(window, {dwTnHalf, dwTnModel, dwTnSec, dwTnBox, dwTnChecks, dwTnDig, dwTnQty, dwMepNewTray, dwMepTrayHint, dwMepTrayHTML, dwMepTrayPrims, dwMepTraySize, dwMepTrayFill, dwMepLegend, dwMepLegendSym, dwMepBoq, dwMepOnTrayDelete, dwNotePrims, dwPropsNoteHTML, dwEdChanged, dwRtCondBoq, dwGsBoq, dwGsSheetPages, dwGsPaint, dwGsEmptyNote, dwGsMenuItems, dwGsSheets});

window._dwNetReady = _dwNetReady;
// The mark that every drawing file has arrived (01-core waits for it): it stands in the last one
function _dwNetReady(){ return true; }
