// ═══════════════════════════════════════════════════════════════════════════
//  GIRÊK · DRAWINGS — a slot sawn in the asphalt (v377)
//
//  A line under a road is not always dug for: where the surface is asphalt or concrete, a
//  micro-duct, a fibre cable or a loop wire lies in a narrow slot that is sawn into it and
//  filled again. The road stays open and nothing is broken out.
//   · It is a trench (139) with mk:"slot": drawn with the same tool, with its section, its line
//     in the schedule and in the BOQ. The section has a scale of its own, 1:1 to 1:10.
//   · What lies in it stands one over the other, side by side when the slot is wide enough.
//   · Its width and its depth follow from what lies in it and from a rule; both can be typed.
//     The checks say when it is too wide, too shallow, or deeper than the asphalt.
//   · In 3D its filling is a dark line on the road; with "Hidden parts" the slot stands open.
//
//  Data (a run of d.trays with t:"trench", mk:"slot"): w, dp, cv, s1, s2 in mm as for a trench ·
//  st: its rule (DW_TSL_ST) · fw: what it is filled with, in words.
//  Where the plan shows no surface it is taken to be in asphalt.
// ═══════════════════════════════════════════════════════════════════════════

// none: drawn for a micro-duct of so much when nothing lies in it, or for as much as a narrower slot takes · clr: clear on both sides of it · gap: between two things · step: widths and depths go by so much
const DW_TSL = {none:14, clr:2, gap:1, step:5};
// The rules. cov: over what lies in it (mm), for DW_TN_CL: green, foot, road, farm · wmax: no wider · in: not deeper than the asphalt itself
// Toronto: Micro-trenching guidelines, Appendix X of the city's street work requirements, April 2018 · UK: Specification for the Reinstatement of Openings in Highways, 4th edition, S6.6
const DW_TSL_ST = {
  "": {lb:"Inside the asphalt (Toronto guideline)", wmax:25, in:1, cov:[55, 55, 55, 55], std:"City of Toronto, micro-trenching guidelines", say:"Toronto guideline: 25 mm wide at the most, 55 mm or more over what lies in it, not deeper than the asphalt"},
  uk: {lb:"Micro-trench, UK (SROH)", wmax:60, cov:[100, 100, 175, 175], std:"SROH, 4th edition, S6.6", say:"UK SROH, 4th edition: 60 mm wide at the most, 100 mm over what lies in it in a footway, 175 mm in a road"},
  own:{lb:"By the project, no rule checked", free:1, cov:[55, 55, 55, 55], std:"", say:"by the project, no rule is checked"}
};
const DW_TSL_SC = [1, 2, 5, 10], DW_TSL_PS = [1, 2, 5, 10];      // 1 to …: on the sheet with the sections, as a picture on the plan
const _tslIs = t => !!t && t.t === "trench" && t.mk === "slot";
function dwTnSlotFill(t){ return String(t && t.fw || "").trim() || "bitumen sealant"; }
// The filling in the picture: bitumen is black, grout and concrete are grey
const _tslCol = t => /grout|cement|concrete|mortar|epoxy/i.test(dwTnSlotFill(t)) ? "#B4B9BB" : "#1F2225";

// The rule of a slot, in the form of the rules of a trench. Power is asked for as deep as in a trench: a slot is not made for it
const _tslRu0 = dwTnRule; dwTnRule = function(t){ if(!_tslIs(t)) return _tslRu0(t); const R = DW_TSL_ST[t.st] || DW_TSL_ST[""], P = DW_TN_ST[""]; return Object.assign({}, R, {lv:P.lv, hv:P.hv, tc:R.cov, bd:0, cs:0, tp:0}); };

// ── Its measures ────────────────────────────────────────────────────────────
// As dwTnFit (139) answers for a trench, with slot: 1 · gm: so much of the road beside it in its picture · fk: what its bottom is in · big: the widest thing in it
function dwTnSlotFit(q){
  const t = q.t, R = dwTnRule(t), Z = DW_TSL, typ = _tnN(t.w) > 0 ? Number(t.w) : null, I = q.C, kd = h => h.l.g === "pw" ? "pw" : "tc", E = I.slice().sort((a, b) => b.off - a.off).flatMap(h => Array.from({length:h.l.n}, (_, i) => ({h, i, D:h.l.D, H:h.l.H}))); if(!E.length){ const v = typ != null ? Math.max(3, Math.min(Z.none, typ - 2 * Z.clr)) : Z.none; E.push({h:null, i:0, D:v, H:v}); }
  const big = Math.max(...E.map(e => e.D)), wn = _tnUp(big + 2 * Z.clr, Z.step), w = typ != null ? typ : wn, rows = [], S = []; E.map((e, i) => [e, i]).sort((a, b) => b[0].D - a[0].D || a[1] - b[1]).forEach(([e]) => { const r = rows.find(r => r.w + Z.gap + e.D <= w - 2); if(r){ r.L.push(e); r.w += Z.gap + e.D; r.h = Math.max(r.h, e.H); } else rows.push({L:[e], w:e.D, h:e.H}); });
  let y = 0; rows.forEach(r => { let x = -r.w / 2; r.L.forEach(e => { S.push(Object.assign(e, {x:x + e.D / 2, y})); x += e.D + Z.gap; }); y += r.h + Z.gap; }); const H = dwRound(y - Z.gap, 1);
  const L = _tnLay(q), sf = L.reduce((s, l) => s + l.h, 0), l0 = (L[0] || {h:0}).h, cvn = R.tc[Math.max(0, DW_TN_CL.indexOf(q.cl))], dpn = _tnUp(cvn + H, Z.step), dpt = _tnN(t.dp) > 0 ? Number(t.dp) : null, dep = dpt != null ? Math.max(dpt, H) : _tnN(t.cv) > 0 ? dwRound(Number(t.cv) + H, 1) : dpn, cv = dwRound(dep - H, 1);
  const K = ["pw", "tc"].map(k => ({k, I:I.filter(h => kd(h) === k)})).filter(k => k.I.length); if(!K.length) K.push({k:"tc", I:[], none:1}); K.forEach(k => { k.S = S.filter(e => k.none || e.h && kd(e.h) === k.k); k.w = w; k.h = Math.max(...k.S.map(e => e.y + e.H)); k.x = 0; k.y = 0; k.tile = false; k.dir = k.S.some(e => e.h && e.h.l.k === "c"); k.need = dwTnNeed(t, k.k, !k.dir, q.cl); k.top = dwRound(dep - k.h, 1); });
  return {slot:1, w, wn, typ, big, cv, cvn, H, bd:0, bdn:0, lo:0, cs:0, tp:0, sf, st:Math.min(sf, dep), L, T:L, S, K, over:false, con:false, side:Z.clr, dep, dpt, dpn, bnd:_tnBnd(q.su), sx:0, need:Math.max(...K.map(k => k.need)), none:!I.length, sand:0, tapes:[], fk:dep <= l0 + 0.5 ? (L[0] || {k:"g1"}).k : dep <= sf ? "base" : "g1", gm:Math.max(45, Math.min(110, w * 2.6), (Math.max(dep, l0) * 1.05 - w) / 2)};
}

// ── Its section ─────────────────────────────────────────────────────────────
// What lies in it, in one word
const _tslWhat = V => { const S = V.S.filter(e => e.h && !e.i), du = S.some(e => e.h.l.k !== "c"), ca = S.some(e => e.h.l.k === "c"), n = V.S.length; return !S.length || du && !ca ? n > 1 ? "ducts" : "duct" : ca && !du ? n > 1 ? "cables" : "cable" : "ducts and cables"; };
// As dwTnSec (139), with the same o and the same answer
function dwTnSlotSec(q, d, o){
  o = o || {}; const V = q.V, th = o.th || 5, P = [], C = [], w = V.w, xl = -w / 2, xr = w / 2, gl = xl - V.gm, gr = xr + V.gm, yb = -V.dep, l0 = (V.L[0] || {h:0}).h, yg = -Math.max(V.dep, l0) - th * 2.2, INK = "#1A1A2E", fc = _tslCol(q.t), fw = dwTnSlotFill(q.t);
  let sd = 11; const rnd = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; }, rect = (x0, y0, x1, y1, fi) => P.push({t:"p", pts:[x0, y0, x1, y0, x1, y1, x0, y1], z:true, fi, st:null, lw:0.1, op:1}), line = (segs, st, lw) => { if(segs.length > 3) P.push({t:"l", segs, st, lw}); };
  // stones in a layer: one for so many mm², each of r0 to r1
  const grain = (y0, y1, a, r0, r1, fi, st) => { const sub = [], K = [], n = Math.min(320, Math.round((gr - gl) * (y0 - y1) / a)); for(let i = 0; i < n; i++){ const r = r0 + rnd() * (r1 - r0), x = gl + r + rnd() * (gr - gl - 2 * r), y = y1 + r + rnd() * (y0 - y1 - 2 * r), g = rnd() * 6.3, p = []; if(y0 - y1 < 2 * r || x > xl - r && x < xr + r && y > yb - r || K.some(k => Math.hypot(k[0] - x, k[1] - y) < k[2] + r)) continue; K.push([x, y, r]); for(let k = 0; k < 5; k++){ const z = g + k * 1.2566, m = r * (0.7 + 0.4 * rnd()); p.push(x + Math.cos(z) * m, y + Math.sin(z) * m * 0.85); } sub.push(p); } if(sub.length) P.push({t:"m", sub, fi, st:st || null, lw:0.05, op:1}); };
  // the road, from the top down, as far as the picture goes
  let y = 0; V.L.forEach((l, i) => { if(l.h <= 0 || y <= yg) return; const y1 = Math.max(yg, y - l.h); rect(gl, y1, gr, y, DW_TN_KC[l.k] || DW_TN_KC.base); if(l.k === "asph") grain(y, y1, 62, 1.1, 4, "#85898E"); else if(l.k === "conc"){ grain(y, y1, 95, 0.8, 1.6, "#8D979C"); grain(y, y1, 260, 3, 6.5, "#C2C9CB", "#8D979C"); } else if(l.k === "bed") grain(y, y1, 40, 0.6, 1.2, "#D8BE6E"); else grain(y, y1, 120, 2.5, 7, "#A8A296", "#7F7A6F");
    if(y1 > yg) line([gl, y1, gr, y1], "#6B6154", 0.2); C.push({k:l.k, x:xr + V.gm * (0.42 + 0.14 * i), y:(y + y1) / 2, s:`${l.lb} ${_tnMm(l.h)} mm${l.k === "base" ? ", compacted" : ""}`}); y = y1; });
  if(y > yg){ rect(gl, yg, gr, y, DW_TN_KC.soil0); C.push({k:"soil0", x:xr + V.gm * 0.5, y:(y + yg) / 2, s:"Undisturbed ground"}); }
  // the slot, what lies in it, its filling
  rect(xl, yb, xr, 0, fc); P.push({t:"p", pts:[xl, 0, xl, yb, xr, yb, xr, 0], z:false, st:INK, lw:0.35}); line([gl, 0, gr, 0], INK, 0.4);
  // the numbers stand beside the slot: what lies in it is too small to write on
  const N = _tnNos(V), NO = () => { const at = {}; N.forEach(e => { const s = e.x > 0.5 ? 1 : -1, h = th * 0.86, r = h * 0.72, cy = yb + e.y + e.H / 2, x = s * (w / 2 + r * 1.9), y = Math.max(cy, at[s] == null ? -1e9 : at[s] + r * 2.2); at[s] = y; P.push({t:"l", segs:[x, y, e.x + s * e.D * 0.36, cy], st:"#FFFFFF", lw:0.42}, {t:"l", segs:[x, y, e.x + s * e.D * 0.36, cy], st:INK, lw:0.16}, {t:"c", x, y, r, fi:"#FFFFFF", st:INK, lw:0.18}, {t:"x", s:String(e.no), x, y, h:h * 0.92, r:0, al:"c", va:"m", co:INK, b:true}); }); }; V.S.forEach(e => _tnThing(P, e, yb + e.y + e.H / 2)); if(o.bare){ NO(); return {P, b:[gl, yg, gr, 0], N}; }
  C.push({k:"seal", c:[fc], x:xr - w * 0.22, y:-Math.max(V.cv * 0.4, th * 0.3), s:`Slot sawn, cleaned and dried, filled with ${fw}: ${_tnMm(V.cv)} mm over the ${_tslWhat(V)}`});
  return _tnSecOut(q, d, o, P, C, {gl, gr, xl, xr, yb, yg, N, NO, Y:[0, -V.cv, yb], top:th * 0.5, yt:th * 0.45, none:`Nothing lies in it yet: drawn for one ${V.big < 7 ? "wire" : "micro-duct"} of ${_tnMm(V.big)} mm.`});
}

// ── Quantities, checks ──────────────────────────────────────────────────────
// As dwTnQty (139), and fill: its filling in litres
function dwTnSlotQty(q){ const V = q.V, full = V.S.reduce((s, e) => s + (e.h ? e.h.l.k === "b" ? e.D * e.H : Math.PI * e.D * e.D / 4 : 0), 0), dig = V.w * V.dep / 1e6 * q.L; return {L:q.L, dig, sand:0, con:0, back:0, sur:dig, tape:new Map(), tile:0, su:new Map(), fill:Math.max(0, V.w * V.dep - full) * q.L / 1000}; }
function dwTnSlotBoq(q, Q, up){ const V = q.V, m = /^conc/.test((V.L[0] || {}).k || "") ? "concrete" : "asphalt", fw = dwTnSlotFill(q.t); up(`tnk|${m}|${_tnMm(V.w)}|${_tnMm(V.dep)}`, `Slot sawn in the ${m}, ${_tnMm(V.w)} mm wide, ${_tnMm(V.dep)} mm deep, cleaned and dried`, "m", Q.L); up("tnf|" + fw, `Filling of slots in the road: ${fw}`, "L", Q.fill); }
function dwTnSlotWarn(q, d){
  const V = q.V, t = q.t, R = dwTnRule(t), W = [], m = v => `${dwRound(v, 1)} mm`, std = R.std, S = DW_TN_SU[t.su] ? [{su:t.su, a:0, b:q.L}] : q.S, bad = S.filter(s => !_tnBnd(s.su)), l = bad.reduce((s, z) => s + z.b - z.a, 0), wh = _tslWhat(V), one = V.S.length < 2;
  if(l >= 0.6 || l >= q.L - 0.01) W.push(Object.assign({t:`${l >= q.L - 0.01 ? "It lies" : dwFmtLen(l) + " m of it lie"} under ${_tnAnd([...new Set(bad.map(s => DW_TN_SU[s.su].lb.toLowerCase()))])}: a slot is sawn in asphalt or concrete.`, std:""}, l < q.L - 0.6 ? {fix:["Dig a trench for that part", `dwTnSplitOf(${jsArg(t.id)})`]} : {fix:["Make it an open trench", `dwTnSet('mk','')`]}));
  if(!V.none && V.big > V.w) W.push({t:`${m(V.w)} is too narrow for what lies in it: ${m(V.wn)} are needed.`, std:""});
  if(R.wmax && V.w > R.wmax) W.push({t:`${m(V.w)} wide: this rule allows ${R.wmax} mm.${!V.none && V.big + 2 * DW_TSL.clr > R.wmax ? " Take a smaller duct, or dig an open trench." : ""}`, std});
  if(V.dpt != null && V.dpt < V.H + 5 && !V.none) W.push({t:`${m(V.dpt)} deep is not enough for the ${wh} in it, ${m(V.H)} high.`, std:""});
  V.K.forEach(k => { if(V.none) return; if(k.k === "pw") W.push({t:"A power cable lies in it. A slot is for low current only: power goes in an open trench.", std:""}); else if(!R.free && k.top < k.need - 1) W.push({t:`${m(k.top)} over the ${wh}, ${m(k.need)} are asked for here.`, std}); });
  if(!R.free && !DW_TN_SU[t.su]){ const r = q.S.filter(s => _tnBnd(s.su) && R.tc[DW_TN_CL.indexOf(DW_TN_SU[s.su].cl)] > V.cv + 1 && DW_TN_SU[s.su].cl !== q.cl), n = r.reduce((s, z) => s + z.b - z.a, 0); if(n >= 0.6) W.push({t:`${dwFmtLen(n)} m of it lie under ${_tnAnd([...new Set(r.map(s => DW_TN_SU[s.su].lb.toLowerCase()))])}, where it has to be deeper.`, std}); }
  if(R.in && V.L.length && _tnBnd(q.su) && V.dep > V.L[0].h + 0.5) W.push({t:`${m(V.dep)} deep in ${m(V.L[0].h)} of ${V.L[0].k === "asph" ? "asphalt" : "concrete"}: ${one ? "it has" : "they have"} to stay inside it.`, std});
  W.push(..._tnFull(q, d)); if(q.off0) W.push({t:"Nothing lies in it where its section is cut: the fullest place is drawn.", std:""}); return W;
}

// ── In its panel ────────────────────────────────────────────────────────────
// The measures that only a slot has. num: a field of the panel of a trench (139)
function dwTnSlotHTML(q, num, ed){
  const V = q.V, t = q.t, L0 = DW_TN_SU[q.su].L;
  return `<div class="dw-sec"><div class="dw-sh">Its other measures (mm)</div><div class="dw-grid2">${num("cv", `Filling over the ${_tslWhat(V)}`, V.dpt != null ? V.cv : V.cvn)}${L0.length ? num("s1", `${L0[0][1]}, how thick`, L0[0][2]) : ""}${L0.length > 1 ? num("s2", L0[L0.length - 1][1], L0[L0.length - 1][2]) : ""}</div>
    ${_dwFld("Filled with", `<input type="text" value="${_dwEsc(t.fw || "")}" placeholder="bitumen sealant" ${ed ? `onchange="dwSetP('fw',this.value,0,1)"` : "disabled"}>`, "w")}<div class="dw-note">For micro-ducts, fibre cables and loop wires. The road is not dug up: the slot is sawn, blown clean, filled and level again.</div></div>`;
}

// ── In 3D ───────────────────────────────────────────────────────────────────
// The filling, a dark line on the road. Where the ground is opened (139) the slot stands open instead
function _tslSeal(S, root, X, Y, mat){
  const d = S && S.d; if(!d || !(d.trays || []).some(_tslIs) || !dwUpm(d) || typeof _dwTsSoup !== "function" || (typeof dwHdOn === "function" ? dwHdOn(S) : 0) === 1) return;
  const M = dwTnModel(d), B = _dwTsSoup(), K = _dw3MdKit(mat), top = _tnTop(S, d, M.u), x0 = X(0), y0 = Y(0), n0 = root.children.length; let n = 0;
  M.T.forEach(q => { if(!q.V.slot) return; const h = Math.max(8, q.V.w) / 2000, key = _tslCol(q.t); q.G.forEach(g => { const c = Math.max(1, Math.min(200, Math.ceil(g.L / 2))); for(let i = 0; i < c; i++){ const a = g.s0 + g.L * i / c, b = g.s0 + g.L * (i + 1) / c, z = top(_tnPt(q, a, 0), _tnPt(q, b, 0)) + 0.006, at = (s, x) => { const p = _tnPt(q, s, x); return [p[0] + x0, p[1] + y0, z]; }; B.quad(key, at(a, h), at(b, h), at(b, -h), at(a, -h), [0, 0], [1, 0], [1, 1], [0, 1]); n++; } }); }); if(!n) return;
  B.build(root, K, k => { const m = mat(k); m.name = "Filled slot"; m.side = THREE.DoubleSide; m.polygonOffset = true; m.polygonOffsetFactor = -2; m.polygonOffsetUnits = -4; m.userData = Object.assign(m.userData || {}, {rl:{m:"rubber"}, dv:1}); return m; });
  for(let i = n0; i < root.children.length; i++){ const o = root.children[i]; o.castShadow = false; o.receiveShadow = true; }
}
if(typeof _dw3Devices === "function"){ const _tslDv0 = _dw3Devices; _dw3Devices = function(root, X, Y, mat){ const r = _tslDv0(root, X, Y, mat); try{ _tslSeal(_dw3, root, X, Y, mat); }catch(e){ console.warn("3d slot", e); } return r; }; }

Object.assign(window, {dwTnRule, dwTnSlotFill, dwTnSlotFit, dwTnSlotSec, dwTnSlotQty, dwTnSlotBoq, dwTnSlotWarn, dwTnSlotHTML});

window._dwNetReady = _dwNetReady;
// The mark that every drawing file has arrived (01-core waits for it): it stands in the last one
function _dwNetReady(){ return true; }
