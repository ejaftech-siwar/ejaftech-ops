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
function dwPcFace(q, port, x0, y0, x1, y1, uh){
  const W = x1 - x0, H = y1 - y0, hh = Math.max(1, Math.round(H / uh)), n = dwRkPortsOf(q), s = dwRkSfpOf(q), sf = /^S\d+$/.test(port), i = Number(String(port).replace("S", "")) - 1;
  const put = (nn, rows, ax, bx, zig) => { const cols = Math.ceil(nn / rows), gw = 0.45, cw = (bx - ax) / (cols + Math.floor((cols - 1) / 6) * gw), rh = H / rows, r = rows === 2 && zig ? i % 2 : Math.floor(i / cols), c = rows === 2 && zig ? Math.floor(i / 2) : i % cols; return [ax + (c + Math.floor(c / 6) * gw) * cw + cw / 2, y1 - rh * r - rh / 2]; };
  if(q.t === "patch" || q.t === "odf") return put(n, Math.min(hh * 2, Math.max(1, Math.ceil(n / 24 / hh) * hh)), x0 + 0.4, x1 - 0.4, false);
  const sw = s ? Math.min(W * 0.28, (s / 2) * 2.2 + 1) : 0; if(sf){ const cw = sw / Math.ceil(s / 2), c = Math.floor(i / 2); return [x1 - sw - 0.2 + c * cw + cw / 2, y1 - H / 2 * (i % 2) - H / 4]; }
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
  <div class="dw-ft"><button class="btn btn-secondary" onclick="${E.pcMap ? "_dwPcBack()" : "dwPcOpen()"}">Back</button></div>`, {wide:true});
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
    if(c.lv !== "uf" && !(c.tr || []).length && typeof dwTsAny === "function" && dwTsAny(d) && typeof dwMepAutoTray === "function"){ dwMepAutoTray(Object.assign({}, d, {cables:[c], trays:d.trays.filter(t => dwTsOn(t, d))})); if((c.tr || []).length) w = ` It lies in ${c.tr.slice(0, 3).map(id => (d.trays.find(t => t.id === id) || {}).tag || "a tray").join(", ")}.` + w; }
    const it = [c.from, c.to].map(id => (d.items || []).find(x => x.id === id)).find(x => x && typeof dwNtIs === "function" && dwNtIs(x) && dwNtOn(x) && x.k !== "net_cp"), f = dwCbFam(c.t); if(!it || f !== "cu" && f !== "fib") return w;
    let lv = ""; if(!c.lv && (DW_NT[it.k] ? DW_NT[it.k].at === "floor" : it.k === "pw_fb") && typeof dw3pRfAt === "function" && dw3pRfAt(d, it.x, it.y)){ c.lv = "uf"; delete c.tr; w = w.replace(/^ It lies in [^.]*\./, ""); lv = " It runs under the raised floor."; }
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

// ── The rack in 3D (59): the cords between its units ────────────────────────
if(typeof dwRk3Model === "function"){
  const _dwPcRk3 = dwRk3Model;
  dwRk3Model = function(it, d, o){
    const R = _dwPcRk3(it, d, o); try{ if(!(o && o.cords === false)) _dwPcCords3(R, it, d, !(o && o.lbl === false)); }catch(e){ console.warn("3d cords", e); } return R;
  };
}
function _dwPcCords3(R, it, d, lbl){
  const M = dwRkModel(d), L = M.links.filter(l => dwPcOwn(d, l)), T = THREE, G = R.G, rt = G.rt, us = 0.04445, xf = rt === "open2" ? 0.035 : R.D / 2 - Math.min(0.12, R.D * 0.12), mt = {}, mat = (c, r) => mt[c + r] || (mt[c + r] = new T.MeshLambertMaterial({color:new T.Color(c)})), by = {}; if(!L.length) return; R.units.forEach(u => { if(u.E && !u.out && !u.rear) by[u.E.key] = u; });
  const at = X => { const u = X.E && by[X.E.key]; if(!u) return null; const h = u.h * 44.45 - 0.8, c = dwPcFace(u.q, String(X.port), lbl ? 145 : 20, 2.5, 463, h - 2.5, 44.45); return {y:-0.2413 + c[0] / 1000, z:G.uBot / 1000 + (u.u0 - 1) * us + c[1] / 1000}; };
  const tubes = {}, room = Math.min(0.085, R.D / 2 - xf - 0.02 > 0.03 ? R.D / 2 - xf - 0.02 : 0.06); let n = 0;
  L.forEach(l => {
    if(n > 400) return; const q = dwPcLink(d, M, l), a = at(q.A), b = at(q.B); if(!a || !b) return; const i = n++, r = q.S.k === "fib" ? 0.0012 : q.S.k === "dac" ? 0.0022 : q.S.awg === 28 ? 0.0019 : 0.0028, x0 = xf + 0.0034, s = a.y + b.y >= 0 ? 1 : -1, o = x0 + 0.03 + (i % 7) / 7 * (room - 0.035), ys = s * (0.225 + (i % 5) * 0.0055), V = (x, y, z) => new T.Vector3(x, y, z), sag = 0.012 + (i % 3) * 0.004;
    const near = Math.abs(a.y - b.y) < 0.05 && Math.abs(a.z - b.z) < 0.07, z1 = Math.min(a.z, b.z), P = near ? [V(x0 + 0.012, a.y, a.z), V(x0 + 0.035, a.y, a.z), V(o + 0.008, (a.y + b.y) / 2, (a.z + b.z) / 2), V(x0 + 0.035, b.y, b.z), V(x0 + 0.012, b.y, b.z)] : [V(x0 + 0.012, a.y, a.z), V(x0 + 0.034, a.y, a.z - 0.002), V(o, a.y + s * 0.03, a.z - sag), V(o, ys - s * 0.03, a.z - sag * 1.2), V(o - 0.004, ys, (a.z + b.z) / 2), V(o, ys - s * 0.03, b.z - sag * 1.2), V(o, b.y + s * 0.03, b.z - sag), V(x0 + 0.034, b.y, b.z - 0.002), V(x0 + 0.012, b.y, b.z)];
    void z1; const g = new T.TubeGeometry(new T.CatmullRomCurve3(P, false, "centripetal"), near ? 20 : 44, r, 6, false); (tubes[q.S.hex] = tubes[q.S.hex] || []).push(g);
    [[a, q.S.pol], [b, q.S.pol2]].forEach(([p, pol]) => { const fb = q.S.k === "fib", c = fb ? pol === "APC" ? "#2E9E52" : q.S.m === "OS2" ? "#1F6FD0" : "#D8CDB4" : q.S.k === "dac" ? "#A9B1B8" : q.S.hex, w = fb ? 0.0115 : q.S.k === "dac" ? 0.0135 : 0.0115, B = new T.BoxGeometry(fb ? 0.018 : 0.02, w, fb ? 0.008 : 0.009); B.translate(x0 + 0.008, p.y, p.z); (tubes[c] = tubes[c] || []).push(B); });
  });
  Object.keys(tubes).forEach(c => { const m = new T.Mesh(_dwPcMerge(tubes[c]), mat(c, "")); m.name = "cords_" + c.slice(1); m.castShadow = true; R.g.add(m); });
}
function _dwPcMerge(L){
  const p = [], n = [], ix = []; let o = 0; L.forEach(g => { const a = g.attributes.position.array, b = g.attributes.normal.array, k = g.index.array; for(let i = 0; i < a.length; i++){ p.push(a[i]); n.push(b[i]); } for(let i = 0; i < k.length; i++) ix.push(k[i] + o); o += a.length / 3; g.dispose(); });
  const G = new THREE.BufferGeometry(); G.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); G.setAttribute("normal", new THREE.Float32BufferAttribute(n, 3)); G.setIndex(ix); return G;
}
Object.assign(window, {dwPcLink, dwPcSpec, dwPcList, dwPcRows, dwPcCount, dwPcNeed, dwPcKeyLb, dwPcUser, dwPcStart});
