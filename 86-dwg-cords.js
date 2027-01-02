// ════════════════════════════════════════════════════════════════════════════
//  86 · PATCH CORDS (v352)
//  The short cords at both ends of a link: from the patch panel to the switch
//  in the rack, and from the outlet to the computer, phone or access point.
//  Copper (Cat5e to Cat8, screened or not, 24, 26 or slim 28 AWG), fibre (OM1
//  to OS2, LC, SC, ST or FC, UPC or APC, duplex or simplex) and SFP+ direct
//  attach cables, each with its length, jacket colour and jacket material.
//
//  In the rack a cord IS the connection between two ports (d.plinks, 41): its
//  own details stand on it as l.co, and what is not set there is worked out:
//  the category and the fibre from the cable behind the panel, the length from
//  where the two ports are, the colour from what the port serves. At an outlet
//  the details stand on the outlet (it.p.co). The usual cord of the drawing
//  is d.pcd = {r:{…}, u:{…}, f:{…}, use:{…}}.
//
//  Counted once. A cable to a patch panel has always counted one cord at the
//  rack side (45). A cord plugged in the port map takes the place of one of
//  those; what is left stays as it was. A drawing made before v352 has no
//  l.co and no d.pcd: its cords count and print as they did.
//
//  Sizes. Cat6A S/FTP 26 AWG cords in 0.5 to 25 m and ten jacket colours:
//  Corning data sheet. Fibre jackets (OM1 and OM2 orange, OM3 and OM4 aqua,
//  OM5 lime, OS2 yellow) and connector colours (UPC blue, APC green): TIA-598,
//  FOA. Channel with thin cords: C × (1 + D) + H ≤ 105 m, D 0.2 for 24 AWG,
//  0.5 for 26 and 0.95 for 28: TIA-568.2, Belden. Fibre and DAC lengths are
//  the usual ones on the market.
// ════════════════════════════════════════════════════════════════════════════

const DW_PC_COL = {gr:["Grey", "#8A939B"], bl:["Blue", "#1F6FD0"], gn:["Green", "#2E9E52"], ye:["Yellow", "#F2C200"], rd:["Red", "#D32F2F"], or:["Orange", "#F07A1A"], wh:["White", "#F4F5F3"], bk:["Black", "#23272B"], vi:["Violet", "#7E4FC0"], aq:["Aqua", "#17B3B5"], li:["Lime", "#A8CF38"]};
const DW_PC_LEN = {cu:[0.25, 0.5, 1, 1.5, 2, 2.5, 3, 4, 5, 6, 7, 7.5, 8, 10, 15, 20, 25], fib:[0.5, 1, 2, 3, 5, 7, 10, 15, 20, 25, 30, 50], dac:[0.5, 1, 2, 3, 5, 7]};
const DW_PC_AWG = {24:["24 AWG", 0.2], 26:["26 AWG", 0.5], 28:["28 AWG, slim", 0.95]};
const DW_PC_JK = {lz:"LSZH", pvc:"PVC"};
const DW_PC_FJ = {OM1:"or", OM2:"or", OM3:"aq", OM4:"aq", OM5:"li", OS2:"ye"};
const DW_PC_K = {cu:"Copper", fib:"Fibre", dac:"Direct attach (DAC)"};
// What a port serves, and the colour of its cord
const DW_PC_USE = {pc:["Computer", "bl"], tel:["Phone", "gn"], prn:["Printer", "gr"], ap:["Wi-Fi access point", "vi"], cam:["Camera", "or"], acs:["Access control", "bk"], tv:["TV and meeting room", "wh"], iot:["Sensors and other systems", "ye"], up:["Between switches", "rd"], oth:["Not known", "gr"]};
const DW_PC_ULEN = {wall:3, floor:3, ceil:1, desk:2, mu:5};

// ── The usual cord, and one cord ────────────────────────────────────────────
function dwPcOwn(d, l){ return !!(l && (l.co || d && d.pcd) && String(l.a).indexOf("E:") === 0 && String(l.b).indexOf("E:") === 0); }
// The first cable or cord of a drawing: from here on every cord has a length
function dwPcStart(d){ if(d && !d.pcd && !(d.cables || []).length && !(d.plinks || []).length && !(d.cat && Object.keys(d.cat).some(k => /^f?pc\|/.test(k)))) d.pcd = {}; }
const _dwPcN = v => { const n = Number(v); return n > 0 && n <= 200 ? n : 0; };
function _dwPcUp(L, k){ return DW_PC_LEN[k].find(v => v >= L - 1e-6) || Math.ceil(L); }
function _dwPcHex(c){ return (DW_PC_COL[c] || DW_PC_COL.gr)[1]; }
function _dwPcUseCol(d, u){ const o = d && d.pcd && d.pcd.use || {}, k = DW_PC_USE[u] ? u : "oth"; return DW_PC_COL[o[k]] ? o[k] : DW_PC_USE[k][1]; }
// o: what is set on the cord · D: the usual one · c: what is known around it {cat, sh, use, len, m, cn, pol, cn2, pol2, dx}
function dwPcSpec(d, kind, o, D, c){
  o = o || {}; D = D || {}; c = c || {}; const k = DW_PC_K[kind] ? kind : "cu", S = {k, len:_dwPcN(o.len) || _dwPcN(D.len) || c.len || (k === "cu" ? 1 : 2)}; S.auto = !_dwPcN(o.len) && !_dwPcN(D.len);
  if(k === "cu"){
    const Q = dwCbCatOf(o.cat || D.cat || c.cat || "6"); let cat = Q.cat, sh = o.cat || D.cat ? (o.sh || (o.cat ? "u" : D.sh) || "u") : o.sh || D.sh || c.sh || "u"; if(!Q.jc && !o.cat && !D.cat && _dwCbRjFor(cat)) cat = _dwCbRjFor(cat); if(/^[78]/.test(cat) || (!o.cat && !D.cat && _dwCbRjFor(dwCbCatOf(c.cat).cat))) sh = "s";      // an RJ45 cord on a Cat7 link is Cat6A
    S.cat = cat; S.sh = sh; S.awg = DW_PC_AWG[o.awg] ? Number(o.awg) : DW_PC_AWG[D.awg] ? Number(D.awg) : /^(5e|6)$/.test(cat) ? 24 : 26; S.jk = DW_PC_JK[o.jk] ? o.jk : DW_PC_JK[D.jk] ? D.jk : "lz";
    S.col = DW_PC_COL[o.col] ? o.col : DW_PC_COL[D.col] ? D.col : _dwPcUseCol(d, c.use); S.jc = Q.jc; S.con = Q.jc ? `${DW_CB_JC[Q.jc][1]} to RJ45` : "RJ45 to RJ45"; S.type = `Cat${cat} ${sh === "s" ? "S/FTP" : "U/UTP"}`;
    S.key = `pc2|${cat + Q.jc}|${sh}|${S.awg}|${S.jk}|${S.len}|${S.col}`;
  } else if(k === "fib"){
    S.m = DW_PC_FJ[o.m] ? o.m : DW_PC_FJ[D.m] ? D.m : DW_PC_FJ[c.m] ? c.m : "OM4"; const sm = S.m === "OS2", pl = v => v === "APC" && sm ? "APC" : "UPC";
    S.cn = o.cn || c.cn || "LC"; S.cn2 = o.cn2 || c.cn2 || "LC"; S.pol = pl(o.pol || c.pol); S.pol2 = pl(o.pol2 || c.pol2); S.dx = o.dx || c.dx || "d"; S.jk = "lz"; S.col = DW_PC_COL[o.col] ? o.col : DW_PC_FJ[S.m];
    S.con = `${S.cn}/${S.pol} to ${S.cn2}/${S.pol2}`; S.type = `${S.m} fibre, ${S.dx === "s" ? "simplex" : "duplex"}`; S.key = `fp2|${S.m}|${S.cn}/${S.pol}-${S.cn2}/${S.pol2}|${S.dx}|${S.len}|${S.col}`;
  } else { S.col = "bk"; S.con = "SFP+ to SFP+"; S.type = "10G direct attach"; S.key = `dac|10|${S.len}`; }
  S.hex = _dwPcHex(S.col); return S;
}
function dwPcKeyLb(k){
  const p = k.split("|"), col = c => (DW_PC_COL[c] || DW_PC_COL.gr)[0].toLowerCase(), m = v => `${dwRound(Number(v), 2)} m`;
  if(p[0] === "pc2") return `Patch cord Cat${dwCbCatOf(p[1]).cat} ${p[2] === "s" ? "S/FTP" : "U/UTP"}${dwCbCatOf(p[1]).jc ? `, ${DW_CB_JC[dwCbCatOf(p[1]).jc][1]} to RJ45` : _dwCbRjFor(p[1]) ? ", RJ45" : ""}, ${m(p[5])}, ${col(p[6])}, ${(DW_PC_AWG[p[3]] || DW_PC_AWG[26])[0]}, ${DW_PC_JK[p[4]] || "LSZH"}`;
  if(p[0] === "fp2"){ const q = p[2].split("-"); return `Fibre patch cord ${p[1]}, ${q[0]} to ${q[1]}, ${p[3] === "s" ? "simplex" : "duplex"}, ${m(p[4])}, ${col(p[5])}`; }
  if(p[0] === "dac") return `SFP+ direct attach cable 10G, ${m(p[2])}`;
  return "";
}

// ── Where the ports are, and how long the cord has to be ────────────────────
// Middle of a port on the front of its unit, as the elevation draws it (41 · dwRkFace)
// (pic: on the picture of its front, in real millimetres, where an SFP cage has its own width: 59 · dwRk3FaceCanvas)
function dwPcFace(q, port, x0, y0, x1, y1, uh, pic){
  const W = x1 - x0, H = y1 - y0, hh = Math.max(1, Math.round(H / uh)), n = dwRkPortsOf(q), s = dwRkSfpOf(q), sf = /^S\d+$/.test(port), i = Number(String(port).replace("S", "")) - 1;
  const put = (nn, rows, ax, bx, zig) => { const cols = Math.ceil(nn / rows), gw = 0.45, cw = (bx - ax) / (cols + Math.floor((cols - 1) / 6) * gw), rh = H / rows, r = rows === 2 && zig ? i % 2 : Math.floor(i / cols), c = rows === 2 && zig ? Math.floor(i / 2) : i % cols; return [ax + (c + Math.floor(c / 6) * gw) * cw + cw / 2, y1 - rh * r - rh / 2]; };
  if(q.t === "patch" || q.t === "odf") return put(n, Math.min(hh * 2, Math.max(1, Math.ceil(n / 24 / hh) * hh)), x0 + 0.4, x1 - 0.4, false);
  const sw = s ? Math.min(W * (pic ? 0.42 : 0.28), (s / 2) * (pic ? 20 : 2.2) + (pic ? 10 : 1)) : 0; if(sf){ const cw = sw / Math.ceil(s / 2), c = Math.floor(i / 2); return [x1 - sw - 0.2 + c * cw + cw / 2, y1 - H / 2 * (i % 2) - H / 4]; }
  return put(n, n > 12 || hh > 1 ? 2 : 1, x0 + 0.4, x1 - sw - 0.6, true);
}
const _dwPcPos = X => { const q = X.E.q, h = Math.max(1, Number(q.h) || 1), y0 = ((Number(q.u) || 1) - 1) * 44.45, f = dwPcFace(q, String(X.port), 145, 2.5, 463, h * 44.45 - 3.3, 44.45); return [f[0], y0 + f[1]]; };
// Metres of cord between two ports: along the unit to the nearer side, down the side, back in
function dwPcNeed(d, A, B){
  if(!A.E || !B.E) return 0; let a, b; try{ a = _dwPcPos(A); b = _dwPcPos(B); }catch(e){ return 0; } if(!a.concat(b).every(isFinite)) return 0;
  if(A.E.rack === B.E.rack) return (Math.min(a[0] + b[0], 965 - a[0] - b[0]) + Math.abs(a[1] - b[1])) / 1000 + 0.3;
  const u = dwUpm(d) || 1, r = A.E.rack, t = B.E.rack, top = x => { const G = typeof dwEnGeo === "function" ? dwEnGeo(x) : null; return G ? G.uSpace / 1000 : 2; };
  return Math.hypot((r.x - t.x) / u, (r.y - t.y) / u) + (top(r) - a[1] / 1000) + (top(t) - b[1] / 1000) + (Math.min(a[0], 482 - a[0]) + Math.min(b[0], 482 - b[0])) / 1000 + 1.2;
}

// ── What the port serves ────────────────────────────────────────────────────
function _dwPcUseOf(M, it, ep){
  if(!it) return "oth"; const K = dwKind(it.k) || {}; if(typeof dwNtIs === "function" && dwNtIs(it) && dwNtOn(it)){ const x = dwNtWired(it).find(w => w.ep === ep), u = x && x.q.u; return u === "mr" ? "tv" : DW_PC_USE[u] ? u : "pc"; }
  void M; return K.cam ? "cam" : it.k === "net_ap" ? "ap" : it.k === "net_dp" ? "pc" : it.k === "net_sw" ? "up" : K.sys === "acs" ? "acs" : K.sys === "net" ? "pc" : "iot";
}
// The device behind a port of the rack, on this side of the cord
function _dwPcBehind(M, ep){ const l = (M.at[ep] || []).find(q => _dwrkOther(q, ep).indexOf("D:") === 0); if(!l) return null; const o = _dwrkOther(l, ep), X = dwRkEp(M, o); return X.it ? {it:X.it, ep:o} : null; }
function _dwPcRackCab(d, rack, fam){ return (d.cables || []).find(c => (c.from === rack.id || c.to === rack.id) && dwCbFam(c.t) === fam) || null; }
function _dwPcKind(A, B, o){
  if(o && DW_PC_K[o.k]) return o.k; const od = X => X.E && X.E.q.t === "odf", sf = X => /^S\d+$/.test(String(X.port)); return od(A) || od(B) || sf(A) && sf(B) ? "fib" : "cu";
}
// One cord of the rack: {S, A, B, use, need, warn[]}
function dwPcLink(d, M, l){
  const A = dwRkEp(M, l.a), B = dwRkEp(M, l.b), o = l.co || {}, kind = _dwPcKind(A, B, o), dv = _dwPcBehind(M, l.a) || _dwPcBehind(M, l.b), P = [A, B].find(X => X.E && (X.E.q.t === "patch" || X.E.q.t === "odf")), D = d.pcd || {}, sw = [A, B].every(X => X.E && (X.E.q.t === "switch" || X.E.q.t === "router"));
  const use = dv ? _dwPcUseOf(M, dv.it, dv.ep) : sw ? "up" : "oth", need = dwPcNeed(d, A, B), ctx = {use, len:need ? _dwPcUp(need, kind) : kind === "cu" ? 1 : 2}, warn = []; let C = null;
  if(P){ C = dv ? _dwrkCable(d, dv.it, P.E.rack) : null; if(!C || dwCbFam(C.t) !== kind) C = _dwPcRackCab(d, P.E.rack, kind) || C; }
  if(kind === "cu" && dv && !(C && (DW_CABLES[C.t] || {}).cu && _dwrkCable(d, dv.it, P && P.E.rack)) && typeof dwNtIs === "function" && dwNtIs(dv.it) && dwNtOn(dv.it)){ const q = dwNtCat(dv.it, d); ctx.cat = q.k; ctx.sh = q.s; }
  else if(kind === "cu"){ const T = C && DW_CABLES[C.t] && DW_CABLES[C.t].cu ? DW_CABLES[C.t] : (d.cables || []).map(c => DW_CABLES[c.t]).find(t => t && t.cu) || null; if(T){ ctx.cat = T.cu + (C && DW_CABLES[C.t] === T ? dwCbJc(C) : ""); ctx.sh = T.sh ? "s" : "u"; } }
  else if(kind === "fib"){ const F = C && dwCbFam(C.t) === "fib" ? dwCbFib(C, d) : (d.cables || []).map(c => dwCbFam(c.t) === "fib" ? dwCbFib(c, d) : null).find(Boolean); if(F){ const odA = A.E && A.E.q.t === "odf", odB = B.E && B.E.q.t === "odf", pn = [F.con === "mpo" ? "LC" : F.cn, F.pol], eq = [F.cn2, F.pol2], e1 = odA ? pn : eq, e2 = odB ? pn : eq; ctx.m = F.m; [ctx.cn, ctx.pol] = e1; [ctx.cn2, ctx.pol2] = e2; } }
  const S = dwPcSpec(d, kind, o, kind === "cu" ? D.r : kind === "fib" ? D.f : null, ctx);
  if(need && S.len < need - 0.05) warn.push(`about ${dwRound(need, 1)} m is needed, the cord is ${S.len} m`);
  if(kind === "fib" && ctx.m && S.m !== ctx.m) warn.push(`${S.m} cord on an ${ctx.m} link`);
  if(kind === "fib" && ctx.pol && (S.pol !== (S.m === "OS2" ? ctx.pol : "UPC") || S.pol2 !== (S.m === "OS2" ? ctx.pol2 : "UPC"))) warn.push("APC and UPC must not be joined");
  if(kind === "cu" && ctx.cat){
    const Q = dwCbCatOf(ctx.cat); if(_dwPcRank(S.cat) < _dwPcRank(_dwCbRjFor(Q.cat) || Q.cat)) warn.push(`Cat${S.cat} cord on a Cat${Q.cat} link`);
    if(Q.jc === "t" && S.jc !== "t") warn.push(`${S.jc ? "a GG45" : "an RJ45"} plug does not fit a TERA jack`); if(S.jc && !Q.jc) warn.push(`${DW_CB_JC[S.jc][1]} does not fit the RJ45 jacks of this link`); if(Q.jc === "g" && S.jc === "t") warn.push("TERA does not fit a GG45 jack");      // v353
  }
  if(kind === "dac" && S.len > 7) warn.push("a passive direct attach cable is 7 m at most");
  return {l, A, B, S, use, need, warn, dv};
}
const _dwPcRank = c => ["5e", "6", "6A", "7", "7A", "8", "8.2"].indexOf(String(c));
function dwPcRowOf(d, M, l){ const q = dwPcLink(d, M, l); return {type:q.S.type, con:q.S.con, col:DW_PC_COL[q.S.col][0], len:q.S.len, warn:q.warn}; }

// ── At the outlet ───────────────────────────────────────────────────────────
function dwPcUser(it, d, x, C){
  const p = it.p || {}, D = d && d.pcd || {}, N = typeof DW_NT !== "undefined" && DW_NT[it.k], at = it.k === "net_mu" ? "mu" : N ? N.at : "floor", len = DW_PC_ULEN[at] || 3, use = x.q.u === "mr" ? "tv" : DW_PC_USE[x.q.u] ? x.q.u : "pc";
  if(x.f !== "fib"){ C = C || dwNtCat(it, d); return dwPcSpec(d, "cu", p.co, D.u, {cat:C.k, sh:C.s, use, len}); }
  const c = (d && d.cables || []).find(q => (q.from === it.id || q.to === it.id) && dwCbFam(q.t) === "fib"), F = c ? dwCbFib(c, d) : null, cn = DW_NT_JK[x.q.t].cn;
  return dwPcSpec(d, "fib", p.co ? {len:p.co.len} : null, D.f, {m:F ? F.m : "OM4", cn, pol:F ? F.pol : "UPC", cn2:"LC", pol2:"UPC", dx:cn === "SC" ? "s" : "d", len});
}
function dwPcUserKey(it, d, x, C){ return dwPcUser(it, d, x, C).key; }

// ── The count ───────────────────────────────────────────────────────────────
// How many cords in a rack stand in the port map between a panel and another unit
function _dwPcPlugged(d, M, rid){ const o = {cu:0, fib:0}; M.links.forEach(l => { if(!dwPcOwn(d, l)) return; const A = dwRkEp(M, l.a), B = dwRkEp(M, l.b), pn = X => X.E && (X.E.q.t === "patch" || X.E.q.t === "odf"); if(pn(A) === pn(B)) return; const P = pn(A) ? A : B; if(P.E.rack.id === rid) o[_dwPcKind(A, B, l.co) === "fib" ? "fib" : "cu"]++; }); return o; }
// d.cables' rack-side cords by rack: what is left after the cords of the port map
function dwPcPool(d, S){
  const M = dwRkModel(d), left = {}, pool = {}, take = (rid, f, k, n) => { const R = pool[rid] || (pool[rid] = {cu:[], fib:[]}); R[f].push([k, n]); }, keep = (k, n) => { if(n > 0) left[k] = (left[k] || 0) + n; }, seen = {};
  S.per.forEach(({c, rows}) => rows.forEach(r => {
    const f = /^pc\|.*\|r$/.test(r.k) ? "cu" : /^fpc\|/.test(r.k) ? "fib" : ""; if(!f || !(r.q > 0)) return; let q = r.q; const ends = [_dwCbEnd(c, d, c.from), _dwCbFar(c, d)], drop = f === "fib" && (dwCbFib(c, d) || {}).con === "drop", E = ends.filter(e => e.role === "panel" ? e.it.k !== "ftth_clo" : f === "fib" && e.role !== "none" && e.it.k !== "ftth_clo" && !(drop && e.role === "dev") && !(e.role === "outlet" && dwNtOn(e.it))), each = E.length ? r.auto / E.length : 0;
    E.forEach(e => { const n = Math.min(q, Math.round(each)); if(e.role !== "panel" || n <= 0) return; q -= n; if(!e.far) return take(e.it.id, f, r.k, n);
      // a riser: its cord on the other floor is plugged there
      const z = dwBldXfOf(c, d), o = z && z.o; if(!o) return keep(r.k, n); const id = o.id + "|" + e.it.id + "|" + f; if(seen[id] == null){ const Mo = dwRkModel(o), own = (o.cables || []).filter(x => (x.from === e.it.id || x.to === e.it.id) && dwCbFam(x.t) === f).reduce((a, x) => a + dwCbNq(x), 0); seen[id] = Math.max(0, _dwPcPlugged(o, Mo, e.it.id)[f] - own); }
      const t = Math.min(seen[id], n); seen[id] -= t; keep(r.k, n - t); });
    keep(r.k, q);
  }));
  Object.keys(pool).forEach(rid => { const n = _dwPcPlugged(d, M, rid); ["cu", "fib"].forEach(f => { let t = n[f]; pool[rid][f].forEach(([k, q]) => { const x = Math.min(t, q); t -= x; keep(k, q - x); }); }); });
  return left;
}
// The specification of a cord nobody has plugged yet (only with d.pcd)
function _dwPcFree(d, k){
  const p = k.split("|"), D = d.pcd || {}; if(p[0] === "pc") return dwPcSpec(d, "cu", null, p[2] === "u" ? D.u : D.r, {cat:p[1], sh:(d.cables || []).some(c => { const T = DW_CABLES[c.t] || {}; return String(T.cu) === dwCbCatOf(p[1]).cat && T.sh; }) ? "s" : "u", use:p[2] === "u" ? "pc" : "oth", len:p[2] === "u" ? 3 : 1});
  const q = p[2].split("-").map(x => x.split("/")); return dwPcSpec(d, "fib", null, D.f, {m:p[1], cn:q[0][0], pol:q[0][1], cn2:q[1][0], pol2:q[1][1], dx:p[3], len:2});
}
function dwPcCount(d, S){
  const M = dwRkModel(d), own = M.links.filter(l => dwPcOwn(d, l)), out = {plug:[], free:[]}; if(!own.length && !d.pcd) return null;
  const left = dwPcPool(d, S); own.forEach(l => out.plug.push(dwPcLink(d, M, l)));
  const u = {}; (S.per || []).forEach(({rows}) => rows.forEach(r => { if(/^pc\|.*\|u$/.test(r.k) && r.q > 0) u[r.k] = (u[r.k] || 0) + r.q; }));
  Object.keys(left).forEach(k => out.free.push({k, q:left[k], S:d.pcd ? _dwPcFree(d, k) : null})); if(d.pcd) Object.keys(u).forEach(k => out.free.push({k, q:u[k], S:_dwPcFree(d, k), u:1}));
  return out;
}
if(typeof dwCbAccAll === "function"){
  const _dwPcAll = dwCbAccAll;
  dwCbAccAll = function(d){
    const S = _dwPcAll(d), C = dwPcCount(d, S); if(!C) return S; const T = S.tot, had = {};
    S.per.forEach(({rows}) => rows.forEach(r => { if((/^pc\|.*\|r$/.test(r.k) || /^fpc\|/.test(r.k) || d.pcd && /^pc\|.*\|u$/.test(r.k)) && r.q > 0) had[r.k] = (had[r.k] || 0) + r.q; }));
    Object.keys(had).forEach(k => { T[k] = (T[k] || 0) - had[k]; if(!(T[k] > 0)) delete T[k]; });
    C.free.forEach(x => { const k = x.S ? x.S.key : x.k; T[k] = (T[k] || 0) + x.q; }); C.plug.forEach(x => { T[x.S.key] = (T[x.S.key] || 0) + 1; });
    return _dwPcSort(S);
  };
}
function _dwPcSort(S){
  const ord = ["rj45", "ks", "nfp", "fp", "nbx", "nfpl", "nmod", "nsk", "nclp", "pc", "pc2", "pp", "spd", "jb", "pig", "adp", "fpc", "fp2", "dac", "slv", "tray", "odfp", "ftb", "mpoc", "fcon", "clo", "gland", "lug", "clip", "opt", "x"], at = k => { const i = ord.indexOf(k.split("|")[0]); return i < 0 ? 99 : i; };
  S.keys = Object.keys(S.tot).filter(k => S.tot[k] > 0).sort((a, b) => at(a) - at(b) || a.localeCompare(b, undefined, {numeric:true})); return S;
}
if(typeof dwCbAccLb === "function"){ const _dwPcLb = dwCbAccLb; dwCbAccLb = function(k, d){ if(/^(pc2|fp2|dac)\|/.test(k)) return _dwCbLbOv(d, k) || dwPcKeyLb(k); return _dwPcLb(k, d); }; }
// The colour of the cord in each port, for the elevation (41) and the rack in 3D (59)
if(typeof dwRkUsedPorts === "function"){
  const _dwPcUsed = dwRkUsedPorts;
  dwRkUsedPorts = function(M, E){
    const s = _dwPcUsed(M, E); if(!s.size || !M.links.some(l => dwPcOwn(M.d, l))) return s;
    if(!M.pcc){ M.pcc = {}; M.links.forEach(l => { if(dwPcOwn(M.d, l)){ const h = dwPcLink(M.d, M, l).S.hex; M.pcc[l.a] = M.pcc[l.b] = h; } }); }
    const pre = "E:" + E.rack.id + ":" + E.qid + ":"; s.col = new Map(); s.forEach(p => { if(M.pcc[pre + p]) s.col.set(p, M.pcc[pre + p]); }); return s;
  };
}

// ── Checks ──────────────────────────────────────────────────────────────────
function dwPcChecks(d){
  const out = [], M = dwRkModel(d), D = {}; M.links.forEach(l => { if(!dwPcOwn(d, l)) return; const q = dwPcLink(d, M, l); q.warn.forEach(w => out.push({c:null, lb:"Cord", w:{t:`${q.A.label} to ${q.B.label}: ${w}.`, std:""}})); if(q.dv && q.S.k === "cu") D[q.dv.ep] = q; });
  // the whole channel: cable and both cords, with what thinner cords cost
  M.items.forEach(it => { if(typeof dwNtIs !== "function" || !dwNtIs(it) || !dwNtOn(it) || it.k === "net_cp") return; const c = (d.cables || []).find(q => (q.from === it.id || q.to === it.id) && dwCbFam(q.t) === "cu"), L = c ? dwCableLen(c, d) : null; if(!L || !L.ok) return; const H = L.plan + L.vert; let bad = null;
    dwNtWired(it).forEach(x => { if(bad || x.f !== "cu" || x.q.u === "sp" || (it.p || {}).noc) return; const U = dwPcUser(it, d, x), r = D[x.ep], e = (U.len + 0) * (1 + DW_PC_AWG[U.awg][1]) + (r ? r.S.len * (1 + DW_PC_AWG[r.S.awg][1]) : 1.2); if(H <= 90 && H + e > 105) bad = {m:U.len + (r ? r.S.len : 1), awg:Math.max(U.awg, r ? r.S.awg : 0)}; });
    if(bad) out.push({c:null, lb:"Cord", w:{t:`${it.tag || "Outlet"}: ${dwFmtLen(H)} m of cable with ${dwRound(bad.m, 1)} m of ${bad.awg} AWG cords is over the channel limit. Use shorter or thicker cords.`, std:"TIA-568.2"}}); });
  return out;
}
if(typeof dwCbAllChecks === "function"){ const _dwPcChk = dwCbAllChecks; dwCbAllChecks = function(d){ return _dwPcChk(d).concat(dwPcChecks(d)); }; }

// ── Schedule and Excel ──────────────────────────────────────────────────────
function dwPcList(d){
  const S = dwCbAccAll(d), M = dwRkModel(d), C = dwPcCount(d, Object.assign({}, S)) || {plug:[], free:[]}, O = [];
  M.items.filter(it => typeof dwNtIs === "function" && dwNtIs(it) && dwNtOn(it) && it.k !== "net_cp" && !(it.p || {}).noc && !(dwNtV(it) || {}).plug).sort((a, b) => _dwrkCmp(a.tag, b.tag)).forEach(it => { const P = dwNtPorts(it); dwNtWired(it).forEach(x => { if(x.q.u !== "sp") O.push({it, lb:dwNtLb(it, x.i, P), use:DW_NT_US[x.q.u] || "Device", S:dwPcUser(it, d, x)}); }); });
  C.plug.sort((a, b) => _dwrkCmp(a.A.label, b.A.label)); return {plug:C.plug, free:C.free, out:O, tot:S.keys.filter(k => /^(f?pc|pc2|fp2|dac)\|/.test(k)).map(k => ({k, q:S.tot[k], lb:dwCbAccLb(k, d), m:_dwCbModel(d, k)}))};
}
// The same words, cell by cell
function _dwPcCells(k){
  const p = k.split("|"), c = v => (DW_PC_COL[v] || DW_PC_COL.gr)[0];
  if(p[0] === "pc2"){ const q = dwCbCatOf(p[1]); return ["Copper", `Cat${q.cat} ${p[2] === "s" ? "S/FTP" : "U/UTP"}, ${p[3]} AWG`, q.jc ? `${DW_CB_JC[q.jc][1]} to RJ45` : "RJ45 to RJ45", c(p[6])]; }
  if(p[0] === "fp2") return ["Fibre", `${p[1]}, ${p[3] === "s" ? "simplex" : "duplex"}`, p[2].replace("-", " to "), c(p[5])];
  if(p[0] === "dac") return ["Direct attach", "10G", "SFP+ to SFP+", c("bk")];
  return p[0] === "pc" ? ["Copper", dwCbCatLb(p[1]), p[2] === "u" ? "Outlet to device" : "Panel to switch", ""] : ["Fibre", `${p[1]}, ${p[3] === "s" ? "simplex" : "duplex"}`, (p[2] || "").replace("-", " to "), ""];
}
function _dwPcCellL(k){ const p = k.split("|"); return p[0] === "pc2" ? Number(p[5]) : p[0] === "fp2" ? Number(p[4]) : p[0] === "dac" ? Number(p[2]) : p[0] === "fpc" ? 2 : ""; }
function dwPcRows(d){
  const L = dwPcList(d), rows = [], col = S => DW_PC_COL[S.col][0]; if(!L.tot.length) return {w:[1], rows};
  rows.push({sec:"Cords to order"}); rows.push({hd:["ITEM", "KIND", "CORD", "CONNECTORS", "COLOUR", "MODEL", "LENGTH (M)", "QUANTITY"]}); L.tot.forEach((t, i) => rows.push([i + 1].concat(_dwPcCells(t.k), [t.m, _dwPcCellL(t.k), t.q])));
  if(L.plug.length){ rows.push({sec:"In the racks, port to port"}); rows.push({hd:["FROM", "TO", "CORD", "CONNECTORS", "COLOUR", "SERVES", "LENGTH (M)", "CHECK"]}); L.plug.forEach(q => rows.push([q.A.label, q.B.label, q.S.type, q.S.con, col(q.S), q.dv ? q.dv.it.tag || "" : (DW_PC_USE[q.use] || ["", ""])[0], q.S.len, q.warn.length ? "⚠ " + q.warn.join("; ") : "OK"])); }
  if(L.out.length){ rows.push({sec:"At the outlets"}); rows.push({hd:["PORT", "SERVES", "CORD", "CONNECTORS", "COLOUR", "ROOM", "LENGTH (M)", ""]}); L.out.forEach(q => rows.push([q.lb, q.use, q.S.type, q.S.con, col(q.S), _dwrkRoom(d, q.it), q.S.len, ""])); }
  const n = L.free.filter(x => !x.u).reduce((a, x) => a + x.q, 0); if(n) rows.push(["NOTE", `${n} rack-side cord${n === 1 ? " is" : "s are"} counted from the cables and not plugged in the port map yet${d.pcd ? "" : ", so without a length"}.`, "", "", "", "", "", ""]);
  return {w:[0.13, 0.15, 0.14, 0.17, 0.09, 0.13, 0.08, 0.11], rows};
}
if(typeof DW_MEP_SHEETS !== "undefined") DW_MEP_SHEETS.pcs = {lb:"Patch cords", table:true, ck:"Patch cords", off:true};
if(typeof dwGsSheetPages === "function"){
  const pg = dwGsSheetPages, pt = dwGsPaint, em = dwGsEmptyNote, mi = dwGsMenuItems, sh = dwGsSheets, md = typeof dwGsMenuDo === "function" ? dwGsMenuDo : null;
  dwGsSheetPages = function(d, kind, per){ return kind === "pcs" ? dwMepChunks(dwPcRows(d).rows, per) : pg(d, kind, per); };
  dwGsPaint = function(P, d, kind, chunk, A, f){ if(kind === "pcs") dwMepTable(P, dwPcRows(d).w, chunk, A, f); else pt(P, d, kind, chunk, A, f); };
  dwGsEmptyNote = function(kind){ return kind === "pcs" ? "No patch cord yet. Join an outlet to a rack, or connect two ports in a rack." : em(kind); };
  dwGsMenuItems = function(d, ed){ const out = mi(d, ed), n = _dwPcN2(d); if(n) out.push({v:"cb_pcord", label:`∿ Patch cords (${n})`}); return out; };
  dwGsMenuDo = function(v){ if(v === "cb_pcord"){ dwPcOpen(); return true; } return md ? md(v) : false; };
  dwGsSheets = function(d, sheet){
    sh(d, sheet); if(!_dwPcN2(d)) return; const L = dwPcList(d), r = S => [S.type, S.k === "cu" ? DW_PC_AWG[S.awg][0] : "", S.k === "dac" ? "" : DW_PC_JK[S.jk] || "", S.con, S.len, DW_PC_COL[S.col][0]];
    if(L.plug.length + L.out.length) sheet("Patch cords", "Every patch cord", ["From", "To", "Where", "Serves", "Type", "Wire", "Jacket", "Connectors", "Length (m)", "Colour", "Length set", "Check"], L.plug.map(q => [q.A.label, q.B.label, "Rack", q.dv ? q.dv.it.tag || "" : (DW_PC_USE[q.use] || [""])[0]].concat(r(q.S), [q.S.auto ? "worked out" : "by hand", q.warn.join("; ")])).concat(L.out.map(q => [q.lb, q.use, "Outlet", q.use].concat(r(q.S), [q.S.auto ? "usual" : "by hand", ""]))));
    sheet("Patch cords to order", "Patch cords to order", ["Item", "Cord", "Model", "Qty"], L.tot.map((t, i) => [i + 1, t.lb, t.m, t.q]));
  };
}
function _dwPcN2(d){ const S = dwCbAccAll(d); return S.keys.filter(k => /^(f?pc|pc2|fp2|dac)\|/.test(k)).reduce((a, k) => a + S.tot[k], 0); }

// ════════════════════════════════════════════════════════════════════════════
//  EDITOR
// ════════════════════════════════════════════════════════════════════════════
function _dwPcSw(S){ return `<i class="dw-pc-c" style="--c:${S.hex}"></i>`; }
function _dwPcOpt(L, v){ return L.map(o => `<option value="${_dwEsc(o[0])}" ${String(o[0]) === String(v == null ? "" : v) ? "selected" : ""}>${_dwEsc(o[1])}</option>`).join(""); }
function _dwPcCols(none){ return (none ? [["", none]] : []).concat(Object.keys(DW_PC_COL).map(k => [k, DW_PC_COL[k][0]])); }
function _dwPcLens(k, none, v){ return [["", none]].concat((v && DW_PC_LEN[k].indexOf(Number(v)) < 0 ? DW_PC_LEN[k].concat(Number(v)).sort((a, b) => a - b) : DW_PC_LEN[k]).map(n => [n, n + " m"])); }
function _dwPcCats(none){ const hi = (c, r) => [[c, `Cat${c} S/FTP, RJ45 plugs (works as Cat${r})`], [c + "g", `Cat${c}, GG45 to RJ45`], [c + "t", `Cat${c}, TERA to RJ45`]]; return [["", none], ["5e", "Cat5e"], ["6", "Cat6"], ["6A", "Cat6A"]].concat(hi("7", "6A"), hi("7A", "6A"), [["8", "Cat8 (8.1, RJ45)"], ["8.2g", "Cat8.2, GG45 to RJ45"], ["8.2t", "Cat8.2, TERA to RJ45"]]); }
// The fields of one cord; call(f) gives the handler's text for a field
function _dwPcFields(kind, o, S, call, none){
  const sel = (lb, f, L, v) => { const h = call(f); return _dwFld(lb, `<select ${_dwE.canEdit ? `onchange="${h}"` : "disabled"}>${_dwPcOpt(L, v)}</select>`); }, au = none || {}, g = [];
  if(kind === "cu"){ g.push(sel("Category", "cat", _dwPcCats(au.cat || `As the cable (Cat${S.cat})`), o.cat)); g.push(sel("Screen", "sh", [["", o.cat ? "Unscreened (U/UTP)" : au.sh || `As the cable (${S.sh === "s" ? "S/FTP" : "U/UTP"})`], ["u", "Unscreened (U/UTP)"], ["s", "Screened (S/FTP)"]], o.sh)); }
  if(kind === "fib"){ g.push(sel("Fibre", "m", [["", au.m || `As the cable (${S.m})`]].concat(Object.keys(DW_PC_FJ).map(k => [k, k])), o.m)); if(!au.m){ g.push(sel("One end", "cn", [["", S.cn], ["LC", "LC"], ["SC", "SC"], ["ST", "ST"], ["FC", "FC"]], o.cn)); g.push(sel("Other end", "cn2", [["", S.cn2], ["LC", "LC"], ["SC", "SC"], ["ST", "ST"], ["FC", "FC"]], o.cn2)); g.push(sel("Fibres", "dx", [["", S.dx === "s" ? "Simplex" : "Duplex"], ["d", "Duplex"], ["s", "Simplex"]], o.dx)); if(S.m === "OS2"){ const P = v => [["", v], ["UPC", "UPC (blue)"], ["APC", "APC (green)"]]; g.push(sel("Polish, one end", "pol", P(S.pol), o.pol)); g.push(sel("Polish, other end", "pol2", P(S.pol2), o.pol2)); } } }
  g.push(sel("Length", "len", _dwPcLens(kind, au.len || `Worked out (${S.len} m)`, o.len), o.len));
  if(kind !== "dac" && !(kind === "fib" && au.m)) g.push(sel("Jacket colour", "col", _dwPcCols(kind === "fib" ? `By the fibre (${DW_PC_COL[DW_PC_FJ[S.m]][0].toLowerCase()})` : au.col || `By what it serves (${DW_PC_COL[S.col][0].toLowerCase()})`), o.col));
  if(kind === "cu"){ g.push(sel("Wire", "awg", [["", au.awg || `Usual (${S.awg} AWG)`]].concat(Object.keys(DW_PC_AWG).map(k => [k, DW_PC_AWG[k][0]])), o.awg)); g.push(sel("Jacket", "jk", [["", "LSZH"], ["pvc", "PVC"]], o.jk === "lz" ? "" : o.jk)); }
  return `<div class="dw-grid2">${g.join("")}</div>`;
}
// In the port map: the cord in a port
function dwPcPortHTML(d, M, ep){
  const l = (M.at[ep] || []).find(q => dwPcOwn(d, q)); if(!l) return ""; const q = dwPcLink(d, M, l);
  return ` <button type="button" class="dw-pc-b${q.warn.length ? " bad" : ""}" onclick="dwPcEdit(${jsArg(l.id)},1)" aria-label="Cord ${_dwEsc(q.S.type)}, ${q.S.len} m, ${DW_PC_COL[q.S.col][0].toLowerCase()}">${_dwPcSw(q.S)}${q.S.len} m</button>`;
}
window.dwPcEdit = function(id, map){
  const E = _dwE, l = E && (E.d.plinks || []).find(x => x.id === id); if(!l) return; if(map != null) E.pcMap = map;
  const d = E.d, M = dwRkModel(d), q = dwPcLink(d, M, l), S = q.S, o = l.co || {}, od = X => X.E && X.E.q.t === "odf", ks = Object.keys(DW_PC_K).filter(k => k !== "dac" || !od(q.A) && !od(q.B)), sib = q.A.E && q.B.E ? M.links.filter(x => x !== l && dwPcOwn(d, x) && [q.A.E.key + q.B.E.key, q.B.E.key + q.A.E.key].indexOf(((dwRkEp(M, x.a).E || {}).key || "") + ((dwRkEp(M, x.b).E || {}).key || "")) >= 0).length : 0;
  dwSheet(`${dwSheetHead("Patch cord", `${q.A.label} to ${q.B.label}`)}
  <div class="dw-body"><div class="dw-pc-h">${_dwPcSw(S)}<b>${_dwEsc(dwPcKeyLb(S.key))}</b></div>
    <div class="dw-grid2">${_dwFld("Kind", `<select ${E.canEdit ? `onchange="dwPcSet(${jsArg(id)},'k',this.value)"` : "disabled"}>${_dwPcOpt(ks.map(k => [k, DW_PC_K[k]]), S.k)}</select>`, "w")}</div>
    ${_dwPcFields(S.k, o, S, f => `dwPcSet(${jsArg(id)},'${f}',this.value)`)}
    ${_dwPcModelFld(d, S.key)}
    <div class="dw-note">${q.need ? `About ${dwRound(q.need, 1)} m between the two ports, along the unit to the side and back in. ` : ""}${q.dv ? `It serves ${_dwEsc(q.dv.it.tag || "a device")}.` : ""}</div>
    ${q.warn.length ? `<div class="dw-warn">${q.warn.map(w => "⚠ " + _dwEsc(w.charAt(0).toUpperCase() + w.slice(1))).join("<br>")}</div>` : ""}
    ${E.canEdit && sib ? `<button type="button" class="btn btn-sm btn-secondary" onclick="dwPcSame(${jsArg(id)})">Same for the other ${sib} between these two units</button>` : ""}</div>
  <div class="dw-ft"><button class="btn btn-secondary" data-gb onclick="${E.pcMap ? "_dwPcBack()" : "dwPcOpen()"}">Back</button></div>`, {wide:true});
};
function _dwPcModelFld(d, key){ return _dwFld("Maker and model", `<input value="${_dwEsc(((d.cat || {})[key] || {}).m || "")}" placeholder="e.g. maker and code, for every cord like this" ${_dwE.canEdit ? `onchange="dwPcModel(${jsArg(key)},this.value)"` : "disabled"}>`, "w"); }
window._dwPcBack = function(){ const E = _dwE; if(E && E.rkPorts) dwRkPortsOpen(E.rkPorts.rackId, E.rkPorts.i); else dwPcOpen(); };
window.dwPcModel = function(key, v){ const E = _dwE; if(!E || !E.canEdit) return; dwEdBegin(); const d = E.d, s = String(v || "").trim(), c = d.cat = d.cat || {}, o = c[key] = c[key] || {}; if(s) o.m = s; else delete o.m; if(!Object.keys(o).length) delete c[key]; if(!Object.keys(c).length) delete d.cat; dwEdChanged({noRender:true}); };
function _dwPcPut(o, f, v){ const s = String(v == null ? "" : v).trim(); if(f === "k"){ Object.keys(o).forEach(k => delete o[k]); o.k = s; } else if(!s) delete o[f]; else o[f] = f === "len" || f === "awg" ? Number(s) : s; }
window.dwPcSet = function(id, f, v){ const E = _dwE, l = E && E.canEdit && (E.d.plinks || []).find(x => x.id === id); if(!l) return; dwEdBegin(); l.co = l.co || {}; _dwPcPut(l.co, f, v); dwEdChanged({noRender:true}); dwPcEdit(id); };
window.dwPcSame = function(id){
  const E = _dwE, l = E && E.canEdit && (E.d.plinks || []).find(x => x.id === id); if(!l) return; const d = E.d, M = dwRkModel(d), k = x => [dwRkEp(M, x.a).E, dwRkEp(M, x.b).E].map(e => e ? e.key : "").sort().join("|"), me = k(l), L = (d.plinks || []).filter(x => x !== l && dwPcOwn(d, x) && k(x) === me); if(!L.length) return;
  dwEdBegin(); L.forEach(x => { x.co = Object.assign({}, l.co || {}); }); dwEdChanged({noRender:true}); dwPcEdit(id); toast(`${L.length} cord${L.length === 1 ? "" : "s"} changed ✓`);
};
// The usual cords, what to order and the list
window.dwPcOpen = function(){
  const E = _dwE; if(!E) return; const d = E.d, ed = E.canEdit, L = dwPcList(d), D = d.pcd || {}, n = L.tot.reduce((a, t) => a + t.q, 0), dis = ed ? "" : "disabled", old = !d.pcd && (L.free.length || (d.plinks || []).some(l => !l.co && String(l.a).indexOf("E:") === 0 && String(l.b).indexOf("E:") === 0) || L.tot.some(t => /^f?pc\|/.test(t.k)));
  const ds = (k, kind, none) => _dwPcFields(kind, D[k] || {}, dwPcSpec(d, kind, null, D[k], {}), f => `dwPcDef('${k}','${f}',this.value)`, none), uses = Object.keys(DW_PC_USE).map(u => _dwFld(_dwEsc(DW_PC_USE[u][0]), `<select ${ed ? `onchange="dwPcDef('use','${u}',this.value)"` : "disabled"}>${_dwPcOpt(_dwPcCols(), _dwPcUseCol(d, u))}</select>`)).join("");
  dwSheet(`${dwSheetHead("Patch cords", `${n} on this drawing`)}
  <div class="dw-body dw-rack">
    ${old ? `<div class="dw-note">This drawing counts its cords without a length or a colour, as before.</div>${ed ? `<button type="button" class="btn btn-sm btn-secondary" onclick="dwPcAll()">Give every cord a length and a colour</button>` : ""}` : ""}
    <div class="dw-sh">To order</div>${L.tot.map(t => { const p = t.k.split("|"), c = p[0] === "pc2" ? p[6] : p[0] === "fp2" ? p[5] : p[0] === "dac" ? "bk" : ""; return `<div class="dw-cat"><div class="dw-cat-l">${c ? `<i class="dw-pc-c" style="--c:${_dwPcHex(c)}"></i>` : ""}<span><b>${t.q} ×</b> ${_dwEsc(t.lb)}</span></div><div class="dw-cat-r"><input value="${_dwEsc(((d.cat || {})[t.k] || {}).m || "")}" placeholder="Maker and model" ${ed ? `onchange="dwPcModel(${jsArg(t.k)},this.value)"` : dis}></div></div>`; }).join("") || `<div class="dw-note">None yet. Join an outlet to a rack, or connect two ports in a rack.</div>`}
    ${L.plug.length ? `<div class="dw-sh">In the racks, port to port</div>${L.plug.slice(0, 300).map(q => `<button type="button" class="dw-li dw-pc-l${q.warn.length ? " bad" : ""}" onclick="dwPcEdit(${jsArg(q.l.id)},0)">${_dwPcSw(q.S)}<b>${_dwEsc(q.A.label)}</b><span>${_dwEsc(q.B.label)}${q.dv ? " · " + _dwEsc(q.dv.it.tag || "") : ""}${q.warn.length ? " ⚠" : ""}</span><em>${q.S.len} m</em></button>`).join("")}` : ""}
    <details class="dw-pc-d"><summary>The usual cord in the rack</summary>${ds("r", "cu", {cat:"As the cable", sh:"As the cable", len:"Worked out from the ports", col:"By what it serves", awg:"Usual for the category"})}</details>
    <details class="dw-pc-d"><summary>The usual cord at the outlet</summary>${ds("u", "cu", {cat:"As the jack", sh:"As the jack", len:"By the place: wall and floor 3 m, desk 2 m, ceiling 1 m", col:"By what it serves", awg:"Usual for the category"})}</details>
    <details class="dw-pc-d"><summary>The usual fibre cord</summary>${ds("f", "fib", {m:"As the cable", len:"Worked out from the ports"})}</details>
    <details class="dw-pc-d"><summary>Colour by what it serves</summary><div class="dw-grid2">${uses}</div></details>
    <div class="dw-note">A cord plugged in the port map of a rack takes the place of the one its cable counts, so each is counted once. Tap a cord to change it.</div></div>
  <div class="dw-ft"><button class="btn btn-secondary" onclick="dwMepSheetOpen('pcs')">Schedule</button><button class="btn btn-primary" onclick="dwSheetClose()">Done</button></div>`, {wide:true});
  (E.pcDet || []).forEach(i => { const x = document.querySelectorAll(".dw-pc-d")[i]; if(x) x.open = true; });
};
const _dwPcKeep = () => { const E = _dwE; if(E) E.pcDet = [...document.querySelectorAll(".dw-pc-d")].map((x, i) => x.open ? i : -1).filter(i => i >= 0); };
window.dwPcDef = function(k, f, v){ const E = _dwE; if(!E || !E.canEdit) return; _dwPcKeep(); dwEdBegin(); const D = E.d.pcd = E.d.pcd || {}, o = D[k] = D[k] || {}; if(k === "use"){ if(DW_PC_USE[f] && DW_PC_USE[f][1] === v) delete o[f]; else o[f] = v; } else _dwPcPut(o, f, v); if(!Object.keys(o).length) delete D[k]; dwEdChanged({noRender:true}); dwPcOpen(); };
window.dwPcAll = function(){ const E = _dwE; if(!E || !E.canEdit) return; dwEdBegin(); E.d.pcd = E.d.pcd || {}; dwEdChanged({noRender:true}); dwPcOpen(); };

// ── The outlet's panel, and the cables of a new line ────────────────────────
if(typeof dwNtHTML === "function"){
  const _dwPcNt = dwNtHTML;
  dwNtHTML = function(it){
    const h = _dwPcNt(it); if(!h || !dwNtOn(it) || it.k === "net_cp" || (dwNtV(it) || {}).plug) return h; const d = _dwE.d, p = it.p || {}, W = dwNtWired(it).filter(x => x.q.u !== "sp"), cu = W.find(x => x.f === "cu"), S = cu ? dwPcUser(it, d, cu) : W.length ? dwPcUser(it, d, W[0]) : null; if(!S) return h;
    const g = {}; W.forEach(x => { const q = dwPcUser(it, d, x); g[q.key] = g[q.key] || {q, n:0}; g[q.key].n++; });
    return h + `<div class="dw-sec"><div class="dw-sh">Cords to the devices</div>${p.noc ? `<div class="dw-note">None counted here.</div>` : Object.keys(g).map(k => `<div class="dw-pc-h">${_dwPcSw(g[k].q)}<span>${g[k].n} × ${_dwEsc(dwPcKeyLb(k))}</span></div>`).join("")}
      ${p.noc ? "" : S.k === "cu" ? _dwPcFields("cu", p.co || {}, S, f => `dwSetP('p.co.${f}',this.value,${f === "len" || f === "awg" ? 1 : 0},1)`, {len:`Usual here (${S.len} m)`}) : `<div class="dw-grid2">${_dwFld("Length", _dwSel("p.co.len", (p.co || {}).len, _dwPcLens("fib", `Usual (${S.len} m)`, (p.co || {}).len), true))}</div>`}
      ${_dwE.canEdit ? `<label class="dw-tg"><input type="checkbox" ${p.noc ? "" : "checked"} onchange="dwSetP('p.noc',this.checked?'':1,1,1)"><span>Count a cord for each port in use</span></label>` : ""}</div>`;
  };
}
if(typeof dwCbOnNew === "function"){
  const _dwPcNew = dwCbOnNew;
  dwCbOnNew = function(c, d){
    dwPcStart(d); let w = _dwPcNew(c, d);
    // drawn along a tray with real pieces, it lies in it
    if(!(c.tr || []).length && typeof dwTsAny === "function" && dwTsAny(d) && typeof dwMepAutoTray === "function"){ dwMepAutoTray(Object.assign({}, d, {cables:[c], trays:d.trays.filter(t => dwTsOn(t, d) && (typeof dwHdTakesC !== "function" || dwHdTakesC(t, c, d)))})); if((c.tr || []).length) w = ` It lies in ${c.tr.slice(0, 3).map(id => (d.trays.find(t => t.id === id) || {}).tag || "a tray").join(", ")}.` + w; }
    const it = [c.from, c.to].map(id => (d.items || []).find(x => x.id === id)).find(x => x && typeof dwNtIs === "function" && dwNtIs(x) && dwNtOn(x) && x.k !== "net_cp"), f = dwCbFam(c.t); if(!it || f !== "cu" && f !== "fib") return w;
    let lv = ""; if(!c.lv && (DW_NT[it.k] ? DW_NT[it.k].at === "floor" : it.k === "pw_fb") && typeof dw3pRfAt === "function" && dw3pRfAt(d, it.x, it.y)){ c.lv = "uf"; const t = (c.tr || []).filter(id => (d.trays || []).some(q => q.id === id && q.lv === "uf")); if(t.length) c.tr = t; else { delete c.tr; w = w.replace(/^ It lies in [^.]*\./, ""); } lv = " It runs under the raised floor."; }
    const n = dwNtWired(it).filter(x => x.f === f).length - _dwNtCabs(it, d).filter(q => q !== c && dwCbFam(q.t) === f).reduce((a, q) => a + dwCbNq(q), 0); if(f === "cu" && n > 1){ c.nq = Math.min(96, n); return ` ${n} cables, one for each port.` + lv + w; } return lv + w;
  };
}
// An outlet with more ports in use than cables
if(typeof dwNtChecks === "function"){
  const _dwPcNtChk = dwNtChecks;
  dwNtChecks = function(it, d){
    const out = _dwPcNtChk(it, d); if(!dwNtOn(it) || it.k === "net_cp" || !d) return out; const cb = _dwNtCabs(it, d); if(!cb.length) return out;
    [["cu", "RJ45 port"], ["fib", "fibre port"]].forEach(([f, lb]) => { const w = dwNtWired(it).filter(x => x.f === f && x.q.u !== "sp").length, L = cb.filter(c => dwCbFam(c.t) === f), n = f === "fib" ? L.length ? w : 0 : L.reduce((a, c) => a + dwCbNq(c), 0); if(w > n) out.push({t:`${it.tag || "Outlet"}: ${w} ${lb}${w === 1 ? "" : "s"} in use and ${n ? n + " cable" + (n === 1 ? "" : "s") : "no cable for " + (w === 1 ? "it" : "them")}. Set "Cables in this line" on its cable, or mark a port as spare.`, std:""}); });
    return out;
  };
}

// What holds the bundles together in a rack (p.tie): the words, the colour, the width in metres, lapped or not
const DW_PC_TIE = {"":["Velcro tape, black", "#1B1E23", 0.016, 1], vbl:["Velcro tape, blue", "#1E5AA8", 0.016, 1], vrd:["Velcro tape, red", "#C62828", 0.016, 1], vye:["Velcro tape, yellow", "#F2B600", 0.016, 1], vgn:["Velcro tape, green", "#2E8B45", 0.016, 1], zip:["Nylon cable ties", "#ECEFF1", 0.0045, 0], no:["Nothing", "", 0, 0]};
// ── The cords of a rack, dressed (v374, v375) ───────────────────────────────
// As an installer lays them. Out of the port, straight down (or up) into the cable manager beside the unit, along inside it
// to the side, down the side in one round bundle on the rail, and in again the same way. Every piece is upright or level:
// no cord runs slanting over the front of a unit. Where there is no manager the cords lie side by side along the edge of
// their unit. Copper and fibre lie apart, each held by its own straps. Two units that touch, or share one manager, are
// joined straight through it. In the side bundle the cord with the longest way lies outermost, so none has to cross.
// C: [{a:{y, z, k}, b:{y, z, k}, r, fb}], k the key of the unit. F: the front of the rack, metres: x0 the face, x1 as far
// as a cord may come forward, out the length of a plug, ye the side edge of the units, ch the channel on the side
// {y0, y1, x0, x1}, units {key:{z0, z1, cm}}. Gives {P:[path of each cord], ties:[[x0, x1, y0, y1, z0, z1, along 1 y or 2 z, the places it goes round, their radius]], rings:[[side, z, how far out]]}
function dwPcDress(C, F){
  const U = Object.keys(F.units).map(k => Object.assign({k}, F.units[k])), by = {}, tch = (a, b) => Math.abs(a - b) < 0.006; U.forEach(u => { by[u.k] = u; });
  U.forEach(u => { u.dn = U.find(v => v !== u && tch(v.z1, u.z0)); u.up = U.find(v => v !== u && tch(v.z0, u.z1)); });
  // the cable manager a unit can use on either side: the one that touches it, or one with no more than 2 empty U between
  const nx = (u, s) => { const v = U.filter(v => v !== u && (s < 0 ? v.z1 <= u.z0 + 0.006 : v.z0 >= u.z1 - 0.006)).sort((a, b) => s < 0 ? b.z1 - a.z1 : a.z0 - b.z0)[0]; return v && v.cm && (s < 0 ? u.z0 - v.z1 : v.z0 - u.z1) < 0.095 ? v : null; };
  U.forEach(u => { u.cd = nx(u, -1); u.cu = nx(u, 1); });
  const cmL = u => ({id:"c" + u.k, z:(u.z0 + u.z1) / 2, h:u.z1 - u.z0 - 0.014, cm:1}), dd = dwPcDd(F), edL = z => { const over = U.some(v => v.z0 < z + 0.012 && v.z1 > z + 0.004), under = U.some(v => v.z1 > z - 0.012 && v.z0 < z - 0.004); return {id:"e" + Math.round(z * 200), z:over === under ? z : z + (over ? -1 : 1) * 0.0098, h:0.0175}; }, cms = u => [u.cd, u.cu].filter(v => v);
  const lane = (u, below) => { const L = below ? [u.cd, u.cu] : [u.cu, u.cd], c = L.find(v => v && (v === u.dn || v === u.up)) || L.find(v => v); return c ? cmL(c) : edL(below ? u.z0 : u.z1); };
  const Q = C.map(c => {
    const a = by[c.a.k], b = by[c.b.k], q = {c, s:c.a.y + c.b.y >= 0 ? 1 : -1, at:{}, d:{}}, com = cms(a).find(v => cms(b).indexOf(v) >= 0);
    if(a === b) q.la = q.lb = lane(a, true); else if(com) q.la = q.lb = cmL(com); else if(a.dn === b || b.dn === a) q.la = q.lb = edL(a.dn === b ? a.z0 : b.z0); else { q.la = lane(a, b.z0 < a.z0); q.lb = lane(b, a.z0 < b.z0); }
    q.dir = q.la.id === q.lb.id; return q;
  });
  const fam = L => [L.filter(q => q.c.fb), L.filter(q => !q.c.fb)].filter(x => x.length), pit = L => Math.max(...L.map(q => q.c.r)) * 2.06, ties = [], rings = [], lanes = {}, cols = {};
  // where a cord comes down in front of its unit: straight under its port. Two from one column (the two rows of a switch) lie
  // side by side, the one from further off a little further out
  Q.forEach(q => [["a", q.la], ["b", q.lb]].forEach(([e, l]) => { const p = q.c[e], g = p.k + (l.z > p.z ? "u" : "d") + Math.round(p.y * 250); (cols[g] = cols[g] || []).push({q, e, h:Math.abs(l.z - p.z)}); }));
  Object.values(cols).forEach(L => { L.sort((a, b) => a.h - b.h); L.forEach((m, i) => { const r = m.q.c.r, n = L.length, w = Math.min(2.15 * r, 0.013 / n); m.q.d[m.e] = [Math.min(F.x1 - r, F.x0 + F.out + 0.012 + i * 2.2 * r), m.q.c[m.e].y + (i - (n - 1) / 2) * w]; }); });
  // places in a lane: rows above one another, the rest behind, closer together when the room is short
  const pack = (n, p, across, deep) => { const m = Math.max(1, Math.min(Math.floor(across / p + 0.01), n)), k = Math.ceil(n / m), pd = Math.min(p, deep / k); return {m, k, pd, at:i => [(i % m - (Math.min(m, n) - 1) / 2) * p, (Math.floor(i / m) + 0.5) * pd]}; };
  Q.forEach(q => { [["a", q.la], ["b", q.lb]].forEach(([e, l], i) => { if(q.dir && i) return; const g = l.id + "|" + (q.dir ? "d" : q.s), ya = q.d.a[1], yb = q.d.b[1]; (lanes[g] = lanes[g] || {l, s:q.dir ? 0 : q.s, L:[]}).L.push({q, e, c:q.c, y:q.dir ? Math.min(ya, yb) : q.s * q.d[e][1], y2:q.dir ? Math.max(ya, yb) : F.ye}); }); });
  const tie = (L, y, w, pos) => { if(L.length < 2) return; const X = L.map(m => pos(m)), r = Math.max(...L.map(m => m.c.r)) + 0.0009; ties.push([Math.min(...X.map(p => p[0])) - r, Math.max(...X.map(p => p[0])) + r, y - w / 2, y + w / 2, Math.min(...X.map(p => p[1])) - r, Math.max(...X.map(p => p[1])) + r, 1, X, r]); };
  // along the units. The cord that comes from furthest lies at the back, so none crosses another on its way in. Between two
  // units joined straight, cords whose ways do not overlap share one place
  Object.keys(lanes).sort((a, b) => (/d$/.test(b) ? 1 : 0) - (/d$/.test(a) ? 1 : 0)).forEach(g => {
    const {l, s, L} = lanes[g], xs = F.x0 + 0.008, xe = l.cm ? F.x0 + dd - 0.007 : F.x1 - 0.004, had = s && lanes[l.id + "|d"] ? lanes[l.id + "|d"].w || 0 : 0; let x = xs + had;
    fam(L).forEach(M => {
      const p = pit(M); M.sort((a, b) => a.y - b.y || a.y2 - b.y2); let n = M.length; if(!s){ const end = []; M.forEach(m => { let t = end.findIndex(e => e + p * 1.4 < m.y); if(t < 0) t = end.length; end[t] = m.y2; m.t = t; }); n = end.length; } else M.forEach((m, i) => { m.t = i; });
      const K = pack(n, p, l.h, Math.max(0.004, (xe - x) * (M.length / L.length) * (s ? 1 : 0.6))); M.forEach(m => { const t = K.at(m.t); m.q.at[m.e] = [x + t[1], l.z + t[0]]; if(m.q.dir) m.q.at.b = m.q.at.a; }); x += K.k * K.pd + 0.001; });
    lanes[g].w = x - xs; const pos = m => m.q.at[m.e]; if(!s) return;
    if(!l.cm) fam(L).forEach(M => [F.ye - 0.014, F.ye * 0.45].forEach((y, i) => { if(!i || M.length > 3) tie(M.filter(m => m.y < y - 0.03), s * y, 0.01, pos); }));
  });
  // how many places p apart a honeycomb has inside w x h
  const room = (p, w, h) => { let n = 0; const m = Math.ceil(Math.max(w, h) / p) + 1; for(let j = -m; j <= m; j++) for(let i = -2 * m; i <= 2 * m; i++) if(Math.abs((i + (j & 1) / 2) * p) <= (w - p) / 2 + 1e-9 && Math.abs(j * p * 0.866) <= (h - p) / 2 + 1e-9) n++; return n; };
  // a round bundle: n places on a honeycomb inside w x h, the nearest to its middle first, then in order from the rail outwards
  const comb = (n, p, w, h) => { let L = []; for(let k = p; k > p * 0.2; k *= 0.94){ const m = Math.ceil(Math.max(w, h) / k) + 1; L = []; for(let j = -m; j <= m; j++) for(let i = -2 * m; i <= 2 * m; i++){ const x = (i + (j & 1) / 2) * k, y = j * k * 0.866; if(Math.abs(x) <= (w - k) / 2 + 1e-9 && Math.abs(y) <= (h - k) / 2 + 1e-9) L.push([x, y]); } if(L.length >= n) break; } const q = Math.max(w, h) > 0 ? Math.max(1, Math.sqrt(n) * p / Math.max(0.001, Math.min(w, h))) : 1, ax = w > h ? q : 1, ay = h > w ? q : 1; return L.sort((a, b) => Math.hypot(a[0] / ax, a[1] / ay) - Math.hypot(b[0] / ax, b[1] / ay) || a[1] - b[1] || a[0] - b[0]).slice(0, n).sort((a, b) => a[1] - b[1] || a[0] - b[0]); };
  // down the sides
  [-1, 1].forEach(s => {
    const L = Q.filter(q => !q.dir && q.s === s), H = F.ch; if(!L.length) return; let y = H.y0; const wide = H.y1 - H.y0, Fm = fam(L).map(M => { const p = pit(M); let w = p * (Math.sqrt(M.length * 1.12) + 0.45); while(w < 0.3 && room(p, Math.min(w, H.x1 - H.x0), w) < M.length) w *= 1.03; return {M, p, w}; }), sum = Fm.reduce((a, f) => a + f.w, 0) + 0.003 * (Fm.length - 1), len = q => Math.abs(q.la.z - q.lb.z);
    Fm.forEach(f => { const w = sum <= wide ? f.w : (wide - 0.003 * (Fm.length - 1)) * f.w / Math.max(1e-6, sum - 0.003 * (Fm.length - 1)), K = comb(f.M.length, f.p, sum <= wide ? Math.min(f.w, H.x1 - H.x0) : H.x1 - H.x0, w); f.M.sort((a, b) => len(a) - len(b) || Math.max(b.la.z, b.lb.z) - Math.max(a.la.z, a.lb.z) || a.at.a[0] - b.at.a[0]).forEach((q, i) => { const t = K[i] || [0, 0]; q.v = [(H.x0 + H.x1) / 2 + t[0], s * (y + w / 2 + t[1])]; }); y += w + 0.003; });
    const lo = Math.min(...L.map(q => Math.min(q.la.z, q.lb.z))), hi = Math.max(...L.map(q => Math.max(q.la.z, q.lb.z))), n = Math.max(1, Math.round((hi - lo) / 0.2)); if(hi - lo < 0.07) return;
    for(let i = 0; i < n; i++){ const z = lo + (hi - lo) * (i + 0.5) / n; const in1 = L.filter(q => Math.min(q.la.z, q.lb.z) < z && Math.max(q.la.z, q.lb.z) > z); if(in1.length) rings.push([s, z, Math.min(H.y1, Math.max(...in1.map(q => Math.abs(q.v[1]) + q.c.r)) + 0.003)]); const z2 = z + Math.min(0.05, (hi - lo) / n * 0.3); Fm.forEach(f => { const T = f.M.filter(q => Math.min(q.la.z, q.lb.z) < z2 - 0.02 && Math.max(q.la.z, q.lb.z) > z2 + 0.02); if(T.length < 2) return; const r = Math.max(...T.map(q => q.c.r)) + 0.0009, X = T.map(q => q.v[0]), Y = T.map(q => q.v[1]); ties.push([Math.min(...X) - r, Math.max(...X) + r, Math.min(...Y) - r, Math.max(...Y) + r, z2 - 0.005, z2 + 0.005, 2, T.map(q => q.v), r]); }); }
  });
  // a fourth number is the size of the bend there: in a cable manager a cord turns inside it, so that outside it comes down straight
  const P = Q.map(q => {
    const {a, b} = q.c, p0 = p => [F.x0 + 0.006, p.y, p.z], [da, ya] = q.d.a, [db, yb] = q.d.b, at = (l, p, x, y, z) => l.cm ? [x, y, z, Math.max(0.003, Math.min(0.02, l.h / 2 + 0.002 + (p.z > z ? l.z - z : z - l.z)))] : [x, y, z];
    if(q.dir && a.k !== b.k && !q.la.cm && Math.abs(ya - yb) < 2.5 * q.c.r){ const e = Math.sign(a.z - b.z) * 0.007; return [p0(a), [da, ya, a.z], [da, ya, q.la.z + e, 0.006], [db, yb, q.la.z - e, 0.006], [db, yb, b.z], p0(b)]; }
    const [xa, za] = q.at.a, [xb, zb] = q.at.b, A = at(q.la, a, xa, ya, za), E = at(q.lb, b, xb, yb, zb); if(q.dir) return [p0(a), [da, ya, a.z], A, E, [db, yb, b.z], p0(b)];
    const ye = q.s * F.ye, [vx, vy] = q.v; return [p0(a), [da, ya, a.z], A, [xa, ye, za], [vx, vy, za], [vx, vy, zb], [xb, ye, zb], E, [db, yb, b.z], p0(b)];
  });
  return {P, ties, rings};
}
// How far the cover of a cable manager stands in front of the units
function dwPcDd(F){ return Math.min(0.056, F.x1 - F.x0 - 0.005); }
// Corners rounded as far as the pieces beside them allow; the first and the last piece have only one corner to share with
function dwPcRound(P, rad, n){
  const V = P.filter((p, i) => !i || Math.hypot(p[0] - P[i - 1][0], p[1] - P[i - 1][1], p[2] - P[i - 1][2]) > 0.0008), out = [V[0].slice(0, 3)], mix = (a, b, t) => [0, 1, 2].map(i => a[i] + (b[i] - a[i]) * t), far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), room = (l, q, end) => end ? l * 0.96 : q[3] != null ? Math.max(l * 0.49, l * 0.96 - q[3]) : l * 0.49;
  for(let i = 1; i < V.length - 1; i++){ const A = V[i - 1], B = V[i], C = V[i + 1], da = far(A, B), dc = far(B, C), t = Math.min(B[3] != null ? B[3] : rad, room(da, A, i === 1), room(dc, C, i === V.length - 2)), s = mix(B, A, t / da), e = mix(B, C, t / dc); for(let k = 0; k <= n; k++) out.push(mix(mix(s, B, k / n), mix(B, e, k / n), k / n)); }
  out.push(V[V.length - 1].slice(0, 3)); return out;
}
// One mesh of many tubes and boxes of one colour
class DwPcBuf {
  constructor(){ this.p = []; this.n = []; this.ix = []; }
  tube(P, r, seg){
    const o = this.p.length / 3, N = P.length; let u = null;
    for(let i = 0; i < N; i++){
      const A = P[Math.max(0, i - 1)], B = P[Math.min(N - 1, i + 1)], l = Math.hypot(B[0] - A[0], B[1] - A[1], B[2] - A[2]) || 1, t = [(B[0] - A[0]) / l, (B[1] - A[1]) / l, (B[2] - A[2]) / l];
      if(!u) u = Math.abs(t[2]) < 0.9 ? [0, 0, 1] : [0, 1, 0]; const d = u[0] * t[0] + u[1] * t[1] + u[2] * t[2]; u = [u[0] - d * t[0], u[1] - d * t[1], u[2] - d * t[2]]; const m = Math.hypot(...u) || 1; u = u.map(x => x / m); const w = [t[1] * u[2] - t[2] * u[1], t[2] * u[0] - t[0] * u[2], t[0] * u[1] - t[1] * u[0]];
      for(let k = 0; k < seg; k++){ const a = k / seg * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), q = [0, 1, 2].map(j => u[j] * c + w[j] * s); this.n.push(...q); this.p.push(P[i][0] + q[0] * r, P[i][1] + q[1] * r, P[i][2] + q[2] * r); if(i) { const x = o + (i - 1) * seg, k2 = (k + 1) % seg; this.ix.push(x + k, x + k2, x + seg + k, x + k2, x + seg + k2, x + seg + k); } }
    }
  }
  quad(a, b, c, d, n){ const o = this.p.length / 3; [a, b, c, d].forEach(v => { this.p.push(...v); this.n.push(...n); }); this.ix.push(o, o + 1, o + 2, o, o + 2, o + 3); }
  box(x0, x1, y0, y1, z0, z1){
    [[[1, 0, 0], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]], [[-1, 0, 0], [x0, y1, z0], [x0, y0, z0], [x0, y0, z1], [x0, y1, z1]], [[0, 1, 0], [x1, y1, z0], [x0, y1, z0], [x0, y1, z1], [x1, y1, z1]], [[0, -1, 0], [x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], [[0, 0, 1], [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], [[0, 0, -1], [x0, y1, z0], [x1, y1, z0], [x1, y0, z0], [x0, y0, z0]]]
      .forEach(([n, ...q]) => this.quad(...q, n));
  }
  // a bar along y: Z = its outline [x, z] seen from the left, going round from the back over the top to the front
  bar(Z, y0, y1){
    const n = Z.length; for(let i = 0; i < n; i++){ const a = Z[i], b = Z[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; this.quad([a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]], [-(b[1] - a[1]) / l, 0, (b[0] - a[0]) / l]); }
    [[y0, -1], [y1, 1]].forEach(([y, s]) => { const o = this.p.length / 3; Z.forEach(q => { this.p.push(q[0], y, q[1]); this.n.push(0, s, 0); }); for(let i = 1; i < n - 1; i++) this.ix.push(...(s < 0 ? [o, o + i + 1, o + i] : [o, o + i, o + i + 1])); });
  }
  // a plug or its boot, going out along x: S = [[x, half width, half height]], its corners cut
  plug(y, z, S){
    const ring = ([x, a, b]) => { const c = Math.min(a, b) * 0.42; return [[x, y + a, z + b - c], [x, y + a - c, z + b], [x, y - a + c, z + b], [x, y - a, z + b - c], [x, y - a, z - b + c], [x, y - a + c, z - b], [x, y + a - c, z - b], [x, y + a, z - b + c]]; };
    for(let i = 0; i < S.length - 1; i++){ const A = ring(S[i]), B = ring(S[i + 1]); for(let k = 0; k < 8; k++){ const k2 = (k + 1) % 8, m = [0, (A[k][1] + A[k2][1]) / 2 - y, (A[k][2] + A[k2][2]) / 2 - z], l = Math.hypot(m[1], m[2]) || 1; this.quad(A[k], B[k], B[k2], A[k2], [0, m[1] / l, m[2] / l]); } }
    const o = this.p.length / 3, E = ring(S[S.length - 1]); E.forEach(q => { this.p.push(...q); this.n.push(1, 0, 0); }); for(let i = 1; i < 7; i++) this.ix.push(o, o + i, o + i + 1);
  }
  // a strap drawn tight round a bundle, w wide along it. X: the places of its cords across it, r their radius with the strap;
  // for Velcro its end lies over the front
  band([x0, x1, y0, y1, z0, z1, ax, X, r], w, lap){
    const m = ax === 2 ? (z0 + z1) / 2 : (y0 + y1) / 2, cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), V = (X || [[x0, ax === 2 ? y0 : z0], [x1, ax === 2 ? y1 : z1]]).slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]), half = L => { const H = []; L.forEach(p => { while(H.length > 1 && cr(H[H.length - 2], H[H.length - 1], p) <= 1e-12) H.pop(); H.push(p); }); H.pop(); return H; };
    let H = half(V).concat(half(V.slice().reverse())); if(!H.length) H = [V[0]]; const R = r || 0.003, ang = H.map((p, i) => { const q = H[(i + 1) % H.length]; return Math.atan2(-(q[0] - p[0]), q[1] - p[1]); });
    const ring = e => { const Q = []; H.forEach((p, i) => { let a = ang[(i - 1 + H.length) % H.length], b = ang[i]; if(H.length === 1){ a = 0; b = Math.PI * 2 - 0.4; } while(b < a) b += Math.PI * 2; const n = Math.max(1, Math.ceil((b - a) / 0.42)); for(let k = 0; k <= n; k++){ const t = a + (b - a) * k / n; Q.push([p[0] + (R + e) * Math.cos(t), p[1] + (R + e) * Math.sin(t), Math.cos(t), Math.sin(t)]); } }); return Q; };
    const at = (q, s, w2) => ax === 2 ? [q[0], q[1], m + s * w2 / 2] : [q[0], m + s * w2 / 2, q[1]], nn = q => ax === 2 ? [q[2], q[3], 0] : [q[2], 0, q[3]];
    const put = (Q, w2, ok) => { const n = Q.length; for(let i = 0; i < n; i++){ const p = Q[i], q = Q[(i + 1) % n]; if(ok && !(ok(p) && ok(q))) continue; const o = this.p.length / 3; [[p, -1], [q, -1], [q, 1], [p, 1]].forEach(([v, s]) => { this.p.push(...at(v, s, w2)); this.n.push(...nn(v)); }); this.ix.push(...(ax === 2 ? [o, o + 1, o + 2, o, o + 2, o + 3] : [o, o + 2, o + 1, o, o + 3, o + 2])); } };
    const Q = ring(0.0004); put(Q, w); [-1, 1].forEach(s => { const o = this.p.length / 3, N = ax === 2 ? [0, 0, s] : [0, s, 0]; Q.forEach(q => { this.p.push(...at(q, s, w)); this.n.push(...N); }); for(let i = 1; i < Q.length - 1; i++) this.ix.push(...((s > 0) === (ax === 2) ? [o, o + i, o + i + 1] : [o, o + i + 1, o + i])); });
    if(lap){ const c = Q.reduce((a, q) => [a[0] + q[0] / Q.length, a[1] + q[1] / Q.length], [0, 0]); put(ring(0.0016), w * 0.94, q => q[2] > 0.25 && q[1] - c[1] < 0.007); }
  }
  geo(){ const G = new THREE.BufferGeometry(); G.setAttribute("position", new THREE.Float32BufferAttribute(this.p, 3)); G.setAttribute("normal", new THREE.Float32BufferAttribute(this.n, 3)); G.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array(this.p.length / 3 * 2), 2)); G.setIndex(this.ix); return G; }
}
// A cable manager: a duct as wide as the units, fingers above and below with the cords coming in between them, and its
// cover in front, held by the tips of the fingers. u {z0, z1} its place, x0 the face, xd how far the cover stands in front of
// it, ye half its width
function dwPcDuct(B, x0, xd, u, ye){
  const a = u.z0 + 0.0028, b = u.z1 - 0.0028, n = Math.round(ye * 2 / 0.0147), p = ye * 2 / n, c = 0.003, e = 0.0062, F = B("#1B1F23"), side = v => Math.max(-ye, Math.min(ye, v));
  for(let i = 0; i <= n; i++){ const y = -ye + i * p; [[a, a + 0.0016, a, a + e], [b - 0.0016, b, b - e, b]].forEach(([z0, z1, t0, t1]) => { F.box(x0, xd - 0.002, side(y - 0.0028), side(y + 0.0028), z0, z1); F.box(xd - 0.0042, xd - 0.0016, side(y - 0.0047), side(y + 0.0047), t0, t1); }); }
  F.box(x0 - 0.001, x0 + 0.0014, -ye, ye, a, b); const z0 = a + 0.0022, z1 = b - 0.0022;
  B("#2B3138").bar([[xd - 0.008, z0], [xd - 0.008, z1], [xd - c, z1], [xd, z1 - c], [xd, z0 + c], [xd - c, z0]], -ye, ye);
}
// Draws them: L [{q (dwPcLink), a, b}], F as above. put(name, colour, geometry) makes the mesh
function dwPcDraw(L, F, seg, put){
  const buf = {}, B = c => buf[c] || (buf[c] = new DwPcBuf()), way = new Set(["#1B1F23", "#2B3138", "#12161A"]), many = L.length > 160, xd = F.x0 + dwPcDd(F);
  if(F.rings) Object.keys(F.units).forEach(k => { if(F.units[k].cm) dwPcDuct(B, F.x0, xd, F.units[k], F.ye - 0.005); });
  if(L.length){
    const C = L.map(({q, a, b}) => ({a, b, fb:q.S.k === "fib", r:q.S.k === "fib" ? 0.0015 : q.S.k === "dac" ? 0.0022 : q.S.awg === 28 ? 0.0019 : 0.0028})), D = dwPcDress(C, F), H = F.ch;
    D.P.forEach((P, i) => {
      const S = L[i].q.S, fb = C[i].fb, r = C[i].r, e = F.x0 + F.out * 0.82, sf = X => X && /^S\d/.test(String(X.port)), W = P.slice(); W[0] = [e - 0.002, P[0][1], P[0][2]]; W[W.length - 1] = [e - 0.002, P[P.length - 1][1], P[P.length - 1][2]]; B(S.hex).tube(dwPcRound(W, fb ? 0.028 : 0.022, many ? 3 : 6), r, many ? Math.min(5, seg) : seg);
      // the plugs: RJ45 with its boot, LC duplex with one boot for both fibres, the metal shell of a direct attach cable
      [[C[i].a, S.pol, L[i].q.A], [C[i].b, S.pol2, L[i].q.B]].forEach(([p, pol, X]) => {
        const x = F.x0, m = x + F.out * 0.34; if(sf(X)) B("#B4BCC3").plug(p.y, p.z, [[x - 0.002, 0.0067, 0.0042], [S.k === "dac" ? e - 0.006 : x + 0.004, 0.0067, 0.0042]]);
        if(S.k === "dac") return B("#2A2E33").plug(p.y, p.z, [[e - 0.006, 0.0042, 0.0034], [e, 0.0028, 0.0026]]);
        if(!fb){ B("#C3CACF").plug(p.y, p.z, [[x - 0.002, 0.0057, 0.0041], [m, 0.0057, 0.0041]]); return B(S.hex).plug(p.y, p.z, [[m - 0.0006, 0.0061, 0.0047], [m + (e - m) * 0.45, 0.0055, 0.0044], [e, r * 1.35, r * 1.35]]); }
        const c = pol === "APC" ? "#2E9E52" : S.m === "OS2" ? "#1F6FD0" : S.hex; [-1, 1].forEach(s => B(c).plug(p.y + s * 0.0031, p.z, [[x - 0.002, 0.0023, 0.0036], [m + 0.003, 0.0023, 0.0036]])); B("#E8ECEF").plug(p.y, p.z, [[m + 0.0024, 0.0054, 0.0031], [m + (e - m) * 0.55, 0.0036, 0.0026], [e, r * 1.4, r * 1.4]]);
      });
    });
    const V = DW_PC_TIE[F.tie] || DW_PC_TIE[""]; if(V[1]){ way.add(V[1]); D.ties.forEach(t => B(V[1]).band(t, t[6] === 1 ? Math.min(V[2], 0.0125) : V[2], V[3])); }
    // the rings on the rail that hold the bundle at the side
    D.rings.forEach(([s, z, ye]) => { const y0 = s * (H.y0 - 0.003), y1 = s * (ye + 0.003), a = H.x0 - 0.002, b = H.x1 + 0.003; B("#12161A").tube(dwPcRound([[a, y0, z], [b, y0, z], [b, y1, z], [a, y1, z]], 0.009, 3), 0.0021, 8); });
  }
  Object.keys(buf).forEach(c => put((way.has(c) ? "cordways_" : "cords_") + c.slice(1), c, buf[c].geo()));
}
function _dwPcOf(M, d, at){ const L = []; M.links.forEach(l => { if(L.length >= 400 || !dwPcOwn(d, l)) return; const q = dwPcLink(d, M, l), a = at(q.A), b = a && at(q.B); if(a && b) L.push({q, a, b}); }); return L; }

// The rack by itself (59)
if(typeof dwRk3Model === "function"){
  const _dwPcRk3 = dwRk3Model;
  dwRk3Model = function(it, d, o){
    let C = null; try{ if(!(o && o.cords === false)) C = _dwPcRack(it, d, !(o && o.lbl === false)); }catch(e){ console.warn("3d cords", e); }
    const R = _dwPcRk3(it, d, C ? Object.assign({}, o, {under:C.under}) : o); if(!C) return R; if(C.wins.length) R.near = C.wins[0];
    try{ dwPcDraw(C.L, C.F, 10, (name, c, geo) => { const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({color:new THREE.Color(c)})); m.name = name; m.castShadow = /^cords/.test(name); m.receiveShadow = true; R.g.add(m); }); }catch(e){ console.warn("3d cords", e); }
    return R;
  };
}
// Its cords and where they run: {L, F, D: how they lie, under: the units whose cords leave upwards, wins: the parts of the rack with patched units, [lowest U, highest U]}
function _dwPcRack(it, d, lbl){
  const M = dwRkModel(d), G = _dwRk3Geo(it), Rs = dwRk3Units(it, d), W = G.W / 1000, D = G.D / 1000, us = 0.04445, o2 = G.rt === "open2", xf = o2 ? 0.035 : D / 2 - Math.min(0.12, D * 0.12), gap = D / 2 - xf - 0.02, room = o2 || G.rt === "open4" ? 0.075 : Math.min(0.075, gap > 0.024 ? gap : 0.05), x0 = xf + 0.0034, by = {}, units = {};
  Rs.forEach(u => { if(u.out || u.rear) return; const k = u.E ? u.E.key : "#" + u.i, z = G.uBot / 1000 + (u.u0 - 1) * us; by[k] = u; units[k] = {z0:z, z1:z + u.h * us, cm:u.q.t === "cm"}; });
  const at = X => { const u = X.E && by[X.E.key]; if(!u) return null; const h = u.h * 44.45 - 0.8, c = dwPcFace(u.q, String(X.port), dwRk3X0(u.q.t, lbl), 2.5, DW_RK3_X1, h - 2.5, 44.45, 1); return {k:X.E.key, y:-0.2413 + c[0] / 1000, z:G.uBot / 1000 + (u.u0 - 1) * us + c[1] / 1000}; };
  const tie = String((it.p || {}).tie || ""), y1 = Math.max(0.275, Math.min(0.335, W / 2 - 0.02)), F = {x0, x1:x0 + room, out:Math.min(0.03, room * 0.5), ye:0.226, rings:1, tie, units, ch:o2 ? {y0:0.305, y1:0.365, x0:x0 + 0.002, x1:x0 + 0.06} : {y0:0.248, y1, x0:x0 + 0.002, x1:x0 + Math.min(room, 0.06)}};
  const L = _dwPcOf(M, d, at), under = {}, wins = [], cn = {}; if(L.length){ const Dr = dwPcDress(L.map(({q, a, b}) => ({a, b, fb:q.S.k === "fib", r:0.0028})), F); Dr.P.forEach((P, i) => [[L[i].a.k, P[2][2] - P[1][2]], [L[i].b.k, P[P.length - 3][2] - P[P.length - 2][2]]].forEach(([k, v]) => { cn[k] = (cn[k] || 0) + (v > 0 ? 1 : -1); })); }
  Object.keys(cn).forEach(k => { if(cn[k] > 0) under[k] = 1; });
  // the parts to be seen close: patched units with the managers beside them, no more than 14 U in one picture
  const on = Rs.filter(u => !u.out && !u.rear && cn[u.E ? u.E.key : "#" + u.i] != null), near = Rs.filter(u => on.indexOf(u) >= 0 || u.q.t === "cm" && !u.out && !u.rear && on.some(v => v.u0 === u.top + 1 || v.top === u.u0 - 1));
  near.forEach(u => { const w = wins[wins.length - 1]; if(w && w[0] - u.top <= 4 && w[1] - u.u0 < 14) w[0] = u.u0; else wins.push([u.u0, u.top]); });
  return {L, F, under, wins};
}
// The rack that stands in the 3D view and the walk (74): the same cords on the ports drawn there
if(typeof _dw3MdRack === "function" && typeof _dwRdUnit === "function"){
  const _dwPcRk0 = _dw3MdRack;
  _dw3MdRack = function(K, it){
    const near = K.rl && K.det() > 1; K.pcf = {}; if(near){ K.pcd = 1; try{ dwRk3Units(it, _dwPcIn(it)).forEach(R => { const c = R.q.t === "odf" && R.used && R.used.col && [...R.used.col.values()][0]; if(c) K.pcf[R.i] = c; }); }catch(e){} }
    let R; try{ R = _dwPcRk0(K, it); } finally { K.pcd = 0; }
    if(near) [_dwPcWalk, _dwPcNames].forEach(f => { try{ f(K, R.g, it, R.h); }catch(e){ console.warn("3d cords", e); } }); return R;
  };
}
// The drawing the rack stands in, or the rack alone
function _dwPcIn(it){ const S = typeof _dw3 !== "undefined" && _dw3, has = d => d && (d.items || []).some(x => x.id === it.id); return S && [S.d, S.E && S.E.d].find(has) || {items:[it], plinks:[]}; }
function _dwPcWalk(K, g, it){
  const d = _dwPcIn(it), p = it.p || {}, U = Number(p.u) || 42, w = (Number(p.w) || 600) / 1000, dp = (Number(p.d) || 1000) / 1000, z0 = DW3_RK_Z0, iw = Math.min(w - 0.12, 0.48), W = iw - 0.03, rt = typeof dwEnType === "function" ? dwEnType(it) : "floor", open = rt === "open2" || rt === "open4", M = dwRkModel(d), units = {}, eq = {};
  M.eqList.filter(E => E.rack.id === it.id && E.q.sd !== "r").forEach(E => { const u0 = Math.max(1, Number(E.q.u) || 1), h = Math.max(1, Number(E.q.h) || 1), z = z0 + (u0 - 1) * 0.0445; if(u0 + h - 1 > U) return; eq[E.key] = E; units[E.key] = {z0:z, z1:z + h * 0.0445, cm:E.q.t === "cm"}; });
  const at = X => { const u = X.E && eq[X.E.key] && units[X.E.key]; if(!u || !dwRkPatchable(X.E.q)) return null; const c = _dwRdAt(X.E.q, W, u.z1 - u.z0 - 0.002, 1, 2).at(X.port); return {k:X.E.key, y:c[0], z:u.z0 + 0.001 + c[1]}; };
  const x0 = dp / 2 - 0.067, x1 = open ? x0 + 0.075 : dp / 2 - 0.02, F = {tie:String(p.tie || ""), x0, x1, out:open ? 0.03 : 0.022, ye:W / 2 - 0.004, rings:1, units, ch:{y0:w > 0.66 ? iw / 2 + 0.022 : iw / 2 - 0.012, y1:w / 2 - 0.041, x0:x0 + 0.002, x1:Math.min(x1, x0 + 0.05)}};
  dwPcDraw(_dwPcOf(M, d, at), F, 5, (name, c, geo) => { const m = new THREE.Mesh(geo, K.F(c, "plastic", "", "Patch cords")); m.name = name; m.castShadow = m.receiveShadow = true; g.add(m); });
}
// v375: what is written on a rack in the walk: the name of each unit on its plate, the U numbers on the rails, the rack's own
// tag on its top frame. A picture is kept for the next time the view is built
const _dwPcTx = new Map();
function _dwPcPic(k, f){
  let q = _dwPcTx.get(k); if(q) return q; q = f(); if(!q || !q.cv || !q.cv.width) return null; if(_dwPcTx.size > 150){ const a = _dwPcTx.keys().next().value; _dwPcTx.get(a).tx.dispose(); _dwPcTx.delete(a); }
  const t = new THREE.CanvasTexture(q.cv); t.name = "gk-rkl-" + (_dwPcPic.n = (_dwPcPic.n || 0) + 1); t.userData = {keep:1}; if(THREE.sRGBEncoding) t.encoding = THREE.sRGBEncoding; t.anisotropy = 8; q.tx = t; _dwPcTx.set(k, q); return q;
}
function _dwPcNames(K, g, it, h){
  if(!THREE.CanvasTexture || typeof document === "undefined" || typeof dwRk3Plates !== "function") return; const d = _dwPcIn(it), p = it.p || {}, U = Number(p.u) || 42, w = (Number(p.w) || 600) / 1000, dp = (Number(p.d) || 1000) / 1000, z0 = DW3_RK_Z0, iw = Math.min(w - 0.12, 0.48), W = iw - 0.03, k1 = (W + 0.03) / 482.6, two = typeof dwEnType === "function" && dwEnType(it) === "open2";
  const n = (d.items || []).filter(x => (dwKind(x.k) || {}).rack).length, px = n <= 8 ? 2.4 : n <= 30 ? 1.7 : 1.1, Rs = dwRk3Units(it, d).filter(R => !R.out && R.q.t !== "blank" && R.q.t !== "cm"), Q = Rs.length && _dwPcPic("n" + px + "|" + Rs.map(R => [R.q.t, R.h].concat(dwRk3Lines(R)).join("~")).join("|"), () => dwRk3Plates(Rs, px));
  if(Q) Q.at.forEach(([, a, b, ph], i) => { const R = Rs[i]; if(!R) return; const s = R.rear ? -1 : 1, H = R.h * 0.0445 - 0.002, A = _dwRdAt(R.q, W, H, s, 2); _dwRdQuad(K, g, Q.tx, s * (dp / 2 - 0.0684), A.y(DW_RK3_EAR + 4 + Q.w / 2), z0 + (R.u0 - 1) * 0.0445 + 0.001 + (A.hm - ph) / 2 * A.kz, Q.w * k1, ph * A.kz, s, "Rack labels", [a, b]); });
  for(let u = 1; u <= U; u += 14){ const m = Math.min(14, U - u + 1), t = _dwPcPic("u" + u + "|" + m, () => ({cv:dwRk3StripCanvas(u, m, 17, 2)})); if(t) (two ? [1] : [1, -1]).forEach(s => [-1, 1].forEach(e => _dwRdQuad(K, g, t.tx, s * (dp / 2 - 0.0696), e * (iw / 2 + 0.0085), z0 + (u - 1) * 0.0445, 0.017, m * 0.0445, s, "Rack labels"))); }
  const nm = _dwRk3Name(it), t = _dwPcPic("t" + nm, () => ({cv:dwRk3TagCanvas(nm, 130, 14)})), tw = Math.min(0.28, w - 0.16); if(t) _dwRdQuad(K, g, t.tx, dp / 2 + 0.0007, 0, (h || U * 0.0445 + 0.2) - 0.018 - tw * 14 / 260, tw, tw * 14 / 130, 1, "Rack labels");
}
Object.assign(window, {dwPcLink, dwPcSpec, dwPcList, dwPcRows, dwPcCount, dwPcNeed, dwPcKeyLb, dwPcUser, dwPcStart});
