// ════════════════════════════════════════════════════════════════════════════
//  84 · NETWORK OUTLETS (v352)
//  Every place a network cable can end for a user, each with its own symbol,
//  its real parts in 3D and its count: the wall, the floor, the ceiling, the
//  desk and the meeting table, with the consolidation point and the multi-user
//  outlet on the way to open offices.
//
//  An outlet has PORTS (it.p.pt = [{t, u, n, vl}]): the jack (RJ45, LC or SC
//  fibre, HDMI, USB-C …), what it serves (computer, phone, access point …),
//  its own label and VLAN. The box and the multi-user outlet have a number of
//  equal ports instead (p.np). Each wired port has its own place in the
//  patching: port 1 is "D:<item>" as before, port 2 "D:<item>:2" and so on.
//
//  What an outlet is made of (faceplate, back box, jacks, blanks, floor-box
//  plates, socket modules) is counted here, once, from the outlet itself; its
//  cables then count only their far end (45). A Data point or a Floor box
//  drawn before v352 has no p.pt: it looks, counts and prints as it did until
//  somebody gives it ports.
//
//  Sizes. Back boxes 72 × 72 and 132 × 72 mm, 35 or 47 mm deep: ABB flush
//  boxes to BS 4662. Service floor boxes 350 × 218 mm, cut-out 332 × 200 mm,
//  85 mm deep, three plates of 100 × 175 or four of 75 × 175 mm: CMD. Desk
//  units of 3, 4, 6 and 8 modules, 120 × 120 to 120 × 275 mm: Legrand
//  pop-up. Table box 141 × 150 × 128 mm: Clevertouch. Consolidation point at
//  least 15 m from the rack, a multi-user outlet for up to 12 work areas and
//  its longest cord C = (102 − H) / 1.2: TIA-568. A plug on the cable's own end
//  at a ceiling device (MPTL): TIA-568.2-D. Sizes marked "typical" follow
//  common products; the maker's own sheet decides.
//
//  Hooks: dwItemPrims, dwDefaultProps (27, 28), dw3MdItem, _dw3RtEndZ,
//  dwDgEndH, dwBldItZ (3D and heights), dwRk* (41), dwCbAccAll, dwCbAccLb,
//  dwGs* (45, 46), dwMdHTML (34), dwPlaceAt (28).
// ════════════════════════════════════════════════════════════════════════════

// ── Jacks and what they serve ───────────────────────────────────────────────
// f: "cu" a copper cable, "fib" fibre, "" no network cable of its own
const DW_NT_JK = {
  rj:{lb:"RJ45 jack",             sh:"RJ45",  f:"cu"},
  lc:{lb:"LC duplex (fibre)",     sh:"LC",    f:"fib", cn:"LC"},
  sc:{lb:"SC simplex (fibre)",    sh:"SC",    f:"fib", cn:"SC"},
  hd:{lb:"HDMI coupler",          sh:"HDMI",  f:""},
  uc:{lb:"USB-C",                 sh:"USB-C", f:""},
  ua:{lb:"USB-A",                 sh:"USB-A", f:""},
  au:{lb:"3.5 mm audio",          sh:"Audio", f:""},
  cx:{lb:"TV coaxial (F-type)",   sh:"TV",    f:""},
  bl:{lb:"Blank insert",          sh:"Blank", f:""}
};
const DW_NT_US = {pc:"Computer", tel:"Phone", prn:"Printer", ap:"Wi-Fi access point", cam:"Camera", tv:"TV / screen", mr:"Meeting room system", iot:"Sensor / control", sp:"Spare"};
// ── Faceplates ──────────────────────────────────────────────────────────────
const DW_NT_PL = {
  "86": {lb:"86 × 86 mm, single",            W:86,  H:86,  max:4,  box:"72 × 72 × 47 mm", g:1},
  "146":{lb:"146 × 86 mm, double",           W:146, H:86,  max:6,  box:"132 × 72 × 47 mm", g:2},
  "80": {lb:"80 × 80 mm, round 60 mm box (typical)", W:80, H:80, max:2, box:"Ø 60 × 61 mm", g:1, rd:1},
  "120":{lb:"120 × 80 mm, 3 modules (typical)", W:120, H:80, max:3, box:"3-module, 53 mm deep", g:1},
  "us1":{lb:"70 × 114 mm, US single gang (typical)", W:70, H:114, max:6, box:"US 1-gang, 54 mm deep", g:1},
  "us2":{lb:"114 × 114 mm, US double gang (typical)", W:114, H:114, max:12, box:"US 2-gang, 54 mm deep", g:2}
};
const DW_NT_MT = {fl:"Flush in the wall", db:"Flush in plasterboard", su:"Surface box on the wall", tr:"In wall trunking"};
const DW_NT_FIN = {wht:["White", "wht"], blk:["Black", "blk"], steel:["Stainless steel", "steel"], brass:["Brass", "brass"]};

// ── The kinds ───────────────────────────────────────────────────────────────
// at: where it sits · v: the versions it comes in (size, places for ports or
// modules) · def: the ports a new one starts with
const DW_NT = {
  net_dp:{at:"wall", h:0.3, def:["rj", "rj"], pre:"DP", lb:"Data point, wall"},
  net_fp:{at:"floor", h:0, def:["rj", "rj", "rj", "rj"], lb:"Data point, floor", v:{
    sb3:{lb:"Service floor box, 3 plates, 350 × 218 mm", W:350, D:218, dep:85, comp:3, per:4, max:12, cut:"332 × 200 mm"},
    sb4:{lb:"Service floor box, 4 plates, 350 × 218 mm", W:350, D:218, dep:85, comp:4, per:3, max:12, cut:"332 × 200 mm"},
    pop:{lb:"Pop-up floor outlet, 120 × 120 mm (typical)", W:120, D:120, dep:65, max:4},
    gr: {lb:"Round floor outlet, Ø 130 mm (typical)", W:130, D:130, dep:90, max:4, rd:1},
    pd: {lb:"Floor pedestal, two sides (typical)", W:150, D:110, dep:0, H:110, max:8}}},
  net_cl:{at:"ceil", h:0, def:["rj"], lb:"Data point, ceiling", v:{
    pl:{lb:"Plate flush in the ceiling, 86 × 86 mm", W:86, D:86, max:4},
    bx:{lb:"Surface box on the ceiling (typical)", W:86, D:86, H:45, max:2},
    mp:{lb:"Plug on the cable, no outlet (MPTL)", W:20, D:20, max:1, plug:1}}},
  net_dk:{at:"desk", h:0.75, def:["rj", "rj"], sk:2, lb:"Data point, desk", v:{
    p4:{lb:"Pop-up in the desk, 4 modules, 120 × 142.5 mm", W:142.5, D:120, mod:4, cut:"108 × 131 mm"},
    p6:{lb:"Pop-up in the desk, 6 modules, 120 × 230 mm", W:230, D:120, mod:6, cut:"108 × 218 mm"},
    p8:{lb:"Pop-up in the desk, 8 modules, 120 × 275 mm", W:275, D:120, mod:8, cut:"108 × 263 mm"},
    cl:{lb:"Unit clamped on the desk edge (typical)", W:320, D:62, H:62, mod:8},
    ud:{lb:"Unit under the desk (typical)", W:320, D:62, H:62, mod:8, under:1}}},
  net_mt:{at:"desk", h:0.75, def:["rj", "rj", "hd", "uc"], sk:1, lb:"Data point, meeting table", v:{
    tb:{lb:"Table box with a lid, 141 × 150 mm", W:150, D:141, dep:128, max:8, cut:"Ø 115 mm"},
    lg:{lb:"Pop-up in the table, 8 modules, 120 × 275 mm", W:275, D:120, mod:8, cut:"108 × 263 mm"},
    gr:{lb:"Round cable outlet, Ø 80 mm (typical)", W:80, D:80, max:4, rd:1}}},
  net_mu:{at:"wall", h:0.6, np:12, nps:[6, 8, 12, 16, 24], lb:"Multi-user outlet (MUTOA)", v:{
    bx:{lb:"Surface box (typical)", W:260, H:170, D:55}}},
  net_cp:{at:"ceil", h:0, np:24, nps:[6, 12, 24, 48], mid:1, lb:"Consolidation point (CP)", v:{
    ab:{lb:"Zone box above the ceiling (typical)", W:400, D:300, H:80},
    uf:{lb:"Zone box under the raised floor (typical)", W:400, D:300, H:80, uf:1},
    wl:{lb:"Zone box on the wall (typical)", W:400, D:80, H:300, wall:1}}}
};
const _dwNtTri = (o, s, l) => [["p", [-0.62 * s, -0.5 * s + o, 0.62 * s, -0.5 * s + o, 0, 0.6 * s + o], 1, 1], ["t", l, 0, -0.16 * s + o, 0.42 * s]];
Object.assign(DW_KINDS, {
  net_fp:{sys:"net", lb:"Data point, floor",         pre:"FDP", g:[_dwR(-0.85, -0.85, 0.85, 0.85, 1)].concat(_dwNtTri(-0.03, 1.05, "D"))},
  net_cl:{sys:"net", lb:"Data point, ceiling",       pre:"CDP", g:[["c", 0, 0, 0.92, 1]].concat(_dwNtTri(0.02, 1, "D"))},
  net_dk:{sys:"net", lb:"Data point, desk",          pre:"DDP", g:_dwNtTri(0.16, 1.1, "D").concat([_dwR(-0.92, -0.78, 0.92, -0.56, 2)])},
  net_mt:{sys:"net", lb:"Data point, meeting table", pre:"TDP", g:[["p", [-0.95, -0.4, -0.65, -0.72, 0.65, -0.72, 0.95, -0.4, 0.95, 0.4, 0.65, 0.72, -0.65, 0.72, -0.95, 0.4], 1, 1]].concat(_dwNtTri(0, 0.92, "D"))},
  net_mu:{sys:"net", lb:"Multi-user outlet (MUTOA)", pre:"MU",  g:[_dwR(-0.95, -0.55, 0.95, 0.55, 1), ["p", [-0.95, -0.55, -0.35, -0.55, -0.65, 0.2], 1, 2], ["p", [0.35, -0.55, 0.95, -0.55, 0.65, 0.2], 1, 2], ["t", "MU", 0, 0.08, 0.44]]},
  net_cp:{sys:"net", lb:"Consolidation point (CP)",  pre:"CP",  g:[_dwR(-0.8, -0.8, 0.8, 0.8, 1), ["p", [-0.8, -0.8, 0.8, -0.8, -0.8, 0.8], 1, 3], ["t", "CP", 0, 0, 0.56]]}
});
// in the Add list the points stand together, after the Data point
["net_sw", "net_cab", "net_odf", "net_ups", "net_tel"].forEach(k => { const v = DW_KINDS[k]; if(v){ delete DW_KINDS[k]; DW_KINDS[k] = v; } });
if(typeof DW_NO_IP !== "undefined") ["net_fp", "net_cl", "net_dk", "net_mt", "net_mu", "net_cp"].forEach(k => DW_NO_IP.add(k));
if(typeof DW_RK_PORTED !== "undefined") ["net_fp", "net_cl", "net_dk", "net_mt", "net_mu"].forEach(k => DW_RK_PORTED.add(k));
if(typeof DW3_CEIL !== "undefined") DW3_CEIL.add("net_cl");
if(typeof DW3_WALL !== "undefined") DW3_WALL.net_mu = 0.6;
if(typeof _DW_WF_OUT !== "undefined") ["net_fp", "net_cl", "net_dk", "net_mt", "net_mu", "net_cp"].forEach(k => _DW_WF_OUT.add(k));
// v370: a power floor box with data ports is offered in the rack and patched like the others
if(typeof dwRkNeedsPort === "function"){ const _dwNtNeeds = dwRkNeedsPort; dwRkNeedsPort = function(it){ return _dwNtNeeds(it) || !!it && it.k === "pw_fb" && dwNtOn(it); }; }

// and what an AutoCAD plan calls them (81): the first words that fit count, so these come before the plain data point
if(typeof DW_DV_RE !== "undefined") DW_DV_RE.unshift(
  ["net_cp", /consolidation\s*point|\bzone\s*box\b/], ["net_mu", /\bmutoa\b|multi\s*user\s*(tele\w*\s*)?outlet/],
  ["net_mt", /(table|conference|meeting)\s*(table\s*)?(data|outlet|box|grommet)/], ["net_dk", /(desk|work\s*station)\s*(data|outlet|box|grommet)/],
  ["net_cl", /ceiling\s*(mounted\s*)?(data|outlet|rj)|data\s*(point|outlet)\s*(in\s*)?ceiling/],
  ["net_fp", /floor\s*(mounted\s*)?((data|tel\w*)\s*(point|outlet|box|socket|jack)|outlet|rj)|floor\s*box(?!.*\bpower\b)|data\s*(point|outlet)\s*(in\s*)?floor|poke\s*through/]);

// ── Reading an outlet ───────────────────────────────────────────────────────
function dwNtIs(it){ return !!(it && (DW_NT[it.k] || (it.k === "pw_fb" && it.p && Array.isArray(it.p.pt)))); }
// Has it ports of its own (new), or is it a point as before v352?
function dwNtOn(it){ if(!it) return false; const p = it.p || {}; return Array.isArray(p.pt) || (it.k !== "net_dp" && !!DW_NT[it.k]); }
function dwNtV(it){ const N = DW_NT[it.k]; if(!N || !N.v) return null; const v = (it.p || {}).v, V = N.v[v] || N.v[Object.keys(N.v)[0]]; return (it.p || {}).sz === "c" && !V.plug ? _dwNtCus(it.p, V) : V; }
// v353: a size typed in for a product that is not in the list: p.sz "c", p.mw × p.md × p.mh (mm), p.mx how many places it has.
// W along its front, D from front to back (into the room, or up the ceiling plate), H how high it stands, dep how deep it goes into the floor or the table.
const DW_NT_CZ = {W:[20, 2000], D:[10, 2000], H:[5, 1000], mx:[1, 96]};
function _dwNtNum(v, L, def){ const n = Number(v); return n > 0 ? Math.max(L[0], Math.min(L[1], n)) : def; }
const _dwNtName = s => String(s).replace(/ \((typical)\)/g, "").replace(/,? (Ø )?\d+(\.\d+)?( × \d+(\.\d+)?)* mm/, "");
function _dwNtCus(p, V){
  const C = Object.assign({}, V, {cus:1, W:_dwNtNum(p.mw, DW_NT_CZ.W, V.W), D:_dwNtNum(V.rd ? p.mw : p.md, DW_NT_CZ.D, V.D), cut:""}), z = V.H ? "H" : V.dep ? "dep" : "";
  if(z) C[z] = _dwNtNum(p.mh, DW_NT_CZ.H, V[z]); const m = _dwNtNum(p.mx, DW_NT_CZ.mx, 0); if(m) C[V.mod ? "mod" : "max"] = Math.round(m);
  C.lb = `${_dwNtName(V.lb)}, ${V.rd ? `Ø ${dwRound(C.W, 1)}` : `${dwRound(C.W, 1)} × ${dwRound(C.D, 1)}`}${z ? ` × ${dwRound(C[z], 1)}` : ""} mm`; return C;
}
// The faceplate of a wall point: one of the list, or its own
function dwNtPlO(it){
  const p = it.p || {}, L = DW_NT_PL[dwNtPl(it)]; if(p.sz !== "c") return L; const W = _dwNtNum(p.mw, DW_NT_CZ.W, L.W), H = _dwNtNum(p.md, DW_NT_CZ.D, L.H), m = _dwNtNum(p.mx, DW_NT_CZ.mx, 0);
  return Object.assign({}, L, {cus:1, W, H, rd:0, lb:`${dwRound(W, 1)} × ${dwRound(H, 1)} mm`, max:m ? Math.round(m) : L.max});
}
function _dwNtCzKey(it){ const p = it.p || {}; if(p.sz !== "c" || !DW_NT[it.k]) return ""; if(it.k === "net_dp"){ const L = dwNtPlO(it); return `|${L.W}x${L.H}`; } const V = dwNtV(it); return V && V.cus ? `|${V.W}x${V.D}` : ""; }
// "350 × 218 × 85 mm" of a point, for the lists; "" for a plug
function dwNtDims(it){ if(it.k === "net_dp") return dwNtOn(it) ? `${dwRound(dwNtPlO(it).W, 1)} × ${dwRound(dwNtPlO(it).H, 1)}` : ""; const V = dwNtV(it); return !V || V.plug ? "" : (V.rd ? `Ø ${dwRound(V.W, 1)}` : `${dwRound(V.W, 1)} × ${dwRound(V.D, 1)}`) + (V.H || V.dep ? ` × ${dwRound(V.H || V.dep, 1)}` : ""); }
function dwNtVk(it){ const N = DW_NT[it.k]; if(!N || !N.v) return ""; const v = (it.p || {}).v; return N.v[v] ? v : Object.keys(N.v)[0]; }
function dwNtPorts(it){
  const p = it.p || {}, N = DW_NT[it.k] || {};
  if(Array.isArray(p.pt)) return p.pt.filter(q => q && DW_NT_JK[q.t]);
  if(N.np){ const n = Math.max(1, Math.min(96, Math.round(Number(p.np)) || N.np)); return Array.from({length:n}, () => ({t:"rj", u:""})); }
  return it.k === "net_dp" ? [{t:"rj", u:""}] : (N.def || []).map(t => ({t, u:""}));
}
function dwNtSk(it){ const p = it.p || {}, N = DW_NT[it.k] || {}; if(!N.sk) return 0; const n = p.sk == null || p.sk === "" ? N.sk : Math.round(Number(p.sk)) || 0; return Math.max(0, Math.min(8, n)); }
function dwNtPl(it){ const k = String((it.p || {}).pl || "86"); return DW_NT_PL[k] ? k : "86"; }
// How many ports (or modules) fit, and how many it has: {n, max, w}
function dwNtRoom(it){
  const P = dwNtPorts(it), V = dwNtV(it), n = P.length;
  if(!DW_NT[it.k] || DW_NT[it.k].np) return {n, max:Infinity, w:"ports"};
  if(V && V.mod) return {n:n + dwNtSk(it) * 2, max:V.mod, w:"modules"};
  return {n, max:V ? V.max : dwNtPlO(it).max, w:"ports"};
}
// A port's label: its own, else the outlet's tag and its number.
function dwNtLb(it, i, P){ const L = P || dwNtPorts(it), q = L[i] || {}; return q.n ? String(q.n) : L.length > 1 || i > 0 ? `${it.tag || ""}/${i + 1}` : it.tag || ""; }
// The wired ports: their number (from 1) and their end point in the patching.
function dwNtWired(it){ return dwNtPorts(it).map((q, i) => ({q, i, no:i + 1, f:DW_NT_JK[q.t].f, ep:i ? `D:${it.id}:${i + 1}` : "D:" + it.id})).filter(x => x.f); }
function dwNtEps(it){ return !dwNtOn(it) || !dwNtIs(it) ? (it.k === "pw_fb" ? [] : ["D:" + it.id]) : it.k === "net_cp" ? [] : dwNtWired(it).map(x => x.ep); }
function dwNtEpFib(it, ep){ if(!dwNtIs(it) || !dwNtOn(it)) return false; const x = dwNtWired(it).find(w => w.ep === ep); return !!x && x.f === "fib"; }
// Category and screen of its jacks: typed, else those of a cable that ends on it.
function dwNtCat(it, d){
  const p = it.p || {}, c = (d && d.cables || []).find(q => (q.from === it.id || q.to === it.id) && (DW_CABLES[q.t] || {}).cu), T = c ? DW_CABLES[c.t] : null;
  const q = dwCbCatOf(p.cat || (T ? T.cu + dwCbJc(c) : "6")), s = p.cat ? (p.csh || /^[78]/.test(q.cat) ? "s" : "u") : T && T.sh ? "s" : "u";
  return {cat:q.cat, jc:q.jc, k:q.cat + q.jc, s};      // v353: k is the category with its connector, as in the keys of the parts
}
// The desk or table under a point: its height, and its name
const _DW_NT_TOP = /^(desk|table|rtable|meet|counter)$/;
function dwNtTop(it, d){
  const u = dwUpm(d) || 1, x = Number(it.x) || 0, y = Number(it.y) || 0;
  let best = null;
  (d && d.fx || []).forEach(f => { if(!_DW_NT_TOP.test(f.k) || typeof dwFxPoly !== "function") return; if(_dwaInPoly(x, y, dwFxPoly(f, u))) best = f; });
  return best;
}
function dwNtDeskH(f){ return Number(f && f.h) > 0 ? Number(f.h) : ((typeof DW_FX !== "undefined" && f && DW_FX[f.k]) || {}).h3 || 0.75; }
// Height of the middle of an outlet above the floor (m); null: at the ceiling
function dwNtH(it, d){
  const N = DW_NT[it.k], p = it.p || {}, V = dwNtV(it), t = Number(p.h);
  if(!N) return null;
  if(p.h != null && p.h !== "" && isFinite(t) && t >= 0 && N.at !== "floor") return t;
  if(N.at === "ceil") return V && V.uf ? 0.05 : V && V.wall ? 1.6 : null;
  if(N.at === "desk"){ const f = d ? dwNtTop(it, d) : null; return f ? dwNtDeskH(f) : N.h; }
  if(N.at === "wall" && p.mt === "tr" && it.k === "net_dp") return 1.0;
  return N.h;
}

// ── On the plan ─────────────────────────────────────────────────────────────
// The number of wired ports beside the triangle: 2, 2F for fibre, 2+1F for both.
function dwNtMark(it){
  if(!dwNtIs(it) || !dwNtOn(it) || it.k === "pw_fb") return "";
  const W = dwNtWired(it), c = W.filter(x => x.f === "cu").length, f = W.length - c;
  return c && f ? `${c}+${f}F` : f ? f + "F" : c ? String(c) : "";
}
// A wall outlet seated on its wall (p.wf) points into the room: its symbol is drawn a quarter turn back.
function dwNtA(it){ return (Number(it.a) || 0) - (it.p && it.p.wf && DW_NT[it.k] ? 90 : 0); }
const _DW_NT_MK = {net_dp:[0.42, 0.42, "l"], net_fp:[0.95, 0.72, "l"], net_cl:[0.78, 0.78, "l"], net_dk:[0.5, 0.52, "l"], net_mt:[0.98, 0.72, "l"], net_mu:[1.02, 0.4, "l"], net_cp:[0.88, 0.66, "l"]};
function dwNtMarkPrim(it, d, R, col){
  const s = dwNtMark(it), Q = _DW_NT_MK[it.k]; if(!s || !Q) return null;
  let x = d.szr ? 1.06 : Q[0], y = d.szr ? 0.95 : Q[1], al = Q[2]; const a = d.szr ? 0 : dwNtA(it) * Math.PI / 180, ca = Math.cos(a), sa = Math.sin(a);
  if(a){ const X = x * ca - y * sa, Y = x * sa + y * ca; x = X; y = Y; al = X < -0.2 ? "r" : X > 0.2 ? "l" : "c"; }
  return {t:"x", s, x:(Number(it.x) || 0) + x * R, y:(Number(it.y) || 0) + y * R, h:R * 0.5, r:0, al, va:"m", co:col, b:true, nt:1, lb:{p:0}};
}
if(typeof dwItemPrims === "function"){
  const _dwNtPrims = dwItemPrims;
  dwItemPrims = function(it, d, opt){
    let out = _dwNtPrims(it && it.p && it.p.wf && DW_NT[it.k] ? Object.assign({}, it, {a:dwNtA(it)}) : it, d, opt);
    if(!it || !it.id || !DW_NT[it.k]) return out;                 // icons and the legend draw the bare symbol
    const e = dwSzD(it, d), col = (opt && opt.color) || DW_SYS.net.c; if(e.szr && typeof dwSzRealPrims === "function") out = dwSzRealPrims(it, e, col).concat(out.filter(P => P.lb && P.lb.p === 1));      // v353
    const m = dwNtMarkPrim(it, e, dwSymR(e), col); if(m) out.push(m);
    return out;
  };
}

// ── A new one ───────────────────────────────────────────────────────────────
if(typeof dwDefaultProps === "function"){
  const _dwNtDef = dwDefaultProps;
  dwDefaultProps = function(k){
    const p = _dwNtDef(k), N = DW_NT[k]; if(!N) return p;
    if(N.def) p.pt = N.def.map((t, i) => ({t, u:k === "net_cl" ? "ap" : k === "net_mt" ? (t === "rj" ? "mr" : "") : t === "rj" ? (i % 2 ? "tel" : "pc") : ""}));
    if(N.v) p.v = Object.keys(N.v)[0];
    if(N.np) p.np = N.np;
    if(N.sk) p.sk = N.sk;
    if(k === "net_dp"){ p.pl = "86"; p.mt = "fl"; }
    return p;
  };
}
// A wall outlet put close to a wall goes onto its face and looks into the room.
function dwNtSeat(it, d){
  const N = DW_NT[it.k]; if(!N || typeof dwArchModel !== "function" || !(d.walls || []).length) return false;
  const V = dwNtV(it); if(N.at !== "wall" && !(V && V.wall)) return false;
  const u = dwUpm(d) || 1, x = Number(it.x) || 0, y = Number(it.y) || 0; let b = null;
  dwArchModel(d).recs.forEach(r => {
    const vx = x - r.w.a[0], vy = y - r.w.a[1], t = vx * r.dir[0] + vy * r.dir[1], s = vx * r.nrm[0] + vy * r.nrm[1];
    if(t < r.ta - 1e-6 || t > r.tb + 1e-6) return;
    const side = s >= (r.L - r.R) / 2 ? 1 : -1, q = side > 0 ? s - r.L : -r.R - s, a = Math.abs(q);
    if(a <= 0.45 * u && (!b || a < b.a)) b = {a, q, n:[r.nrm[0] * side, r.nrm[1] * side]};
  });
  if(!b) return false;
  it.x = dwRound(x - b.n[0] * b.q, 4); it.y = dwRound(y - b.n[1] * b.q, 4);
  it.a = dwRound(((Math.atan2(b.n[1], b.n[0]) * 180 / Math.PI) + 360) % 360, 1); it.p = it.p || {}; it.p.wf = 1;
  return true;
}
if(typeof dwPlaceAt === "function"){
  const _dwNtPlace = dwPlaceAt;
  dwPlaceAt = function(w){
    const E = _dwE, k = E && E.place && E.place.k;
    if(!E || !DW_NT[k]) return _dwNtPlace(w);
    const n0 = (E.d.items || []).length; _dwNtPlace(w);
    const it = E.d.items[E.d.items.length - 1]; if(E.d.items.length !== n0 + 1 || !it || it.k !== k) return;
    const wall = dwNtSeat(it, E.d), N = DW_NT[k], f = N.at === "desk" ? dwNtTop(it, E.d) : null, say = wall ? " on the wall" : f ? ` on the ${DW_FX[f.k].lb.split(",")[0].toLowerCase()}` : "";
    if(f){ it.a = dwRound((Number(f.a) || 0) % 360, 1); }
    if(wall || f){ dwEdChanged(); dwEdHint(`<b>${_dwEsc(it.tag)}</b> placed${say} — tap again for another, or <button type="button" onclick="dwSetMode('select');dwEdPanel()">Done</button>`); }
  };
}
// v370: an outlet dragged along its wall or to another one sits on it as when it was placed (it stayed off the wall, turned as on the first)
if(typeof dwCamHMoved === "function"){
  const _dwNtMoved = dwCamHMoved;
  dwCamHMoved = function(it, d){ _dwNtMoved(it, d); if(it && it.p && it.p.wf && DW_NT[it.k] && dwNtSeat(it, d)) _dwCabFollow(d, new Set([it.id]), it.x, it.y); };
}

// ── Heights: cable ends, building sections ──────────────────────────────────
if(typeof _dw3RtEndZ === "function"){
  const _dwNtEndZ = _dw3RtEndZ;
  _dw3RtEndZ = function(it, ceilOf){
    if(!it || !DW_NT[it.k] || !dwNtOn(it)) return _dwNtEndZ(it, ceilOf);
    const d = typeof _dw3 !== "undefined" && _dw3 ? _dw3.d : null, h = dwNtH(it, d), lift = d && typeof dw3pLift === "function" && DW_NT[it.k].at === "floor" ? dw3pLift(it, d) : 0;
    if(h != null && it.k === "net_dp") return h + dwNtPlO(it).H / 2000 + 0.004;      // the cable goes into the wall over the plate, not across its jacks
    return h == null ? ceilOf(Number(it.x) || 0, Number(it.y) || 0) - 0.06 : dwNtV(it) && dwNtV(it).uf ? h : h + lift;
  };
}
if(typeof dwDgEndH === "function"){
  const _dwNtDgH = dwDgEndH;
  dwDgEndH = function(it, d){ if(!it || !DW_NT[it.k] || !dwNtOn(it)) return _dwNtDgH(it, d); const h = dwNtH(it, d); return h == null ? dwDgRouteH(d) : Math.min(h, dwDgRouteH(d)); };
}
if(typeof dwBldItZ === "function"){
  const _dwNtBz = dwBldItZ;
  dwBldItZ = function(it, d, clear){ if(!it || !DW_NT[it.k] || !dwNtOn(it)) return _dwNtBz(it, d, clear); const h = dwNtH(it, d); return h == null ? _dwNtBz(it, d, clear) : Math.min(clear, h); };
}
if(typeof dwMepCanFeed === "function"){
  const _dwNtFeed = dwMepCanFeed;
  dwMepCanFeed = function(it){ return it && /^net_(fp|cl|mu|cp)$/.test(it.k) ? false : it && /^net_(dk|mt)$/.test(it.k) && !dwNtSk(it) ? false : _dwNtFeed(it); };
}

// ── Patching, port by port ──────────────────────────────────────────────────
// "D:<item>:2" is the outlet's second port (41 reads it as the item).
if(typeof dwRkEp === "function"){
  const _dwNtEp = dwRkEp;
  dwRkEp = function(M, ep){
    const X = _dwNtEp(M, ep); if(X.t !== "D" || !X.it || !dwNtIs(X.it) || !dwNtOn(X.it)) return X;
    const no = Number(String(ep).split(":")[2]) || 1, P = dwNtPorts(X.it), q = P[no - 1];
    X.no = no; X.label = dwNtLb(X.it, no - 1, P);
    if(!q || !DW_NT_JK[q.t].f || X.it.k === "net_cp"){ X.ok = false; X.bad = `no wired port ${no} on ${X.it.tag || "the outlet"}`; }
    return X;
  };
}
if(typeof dwRkOnItemDelete === "function"){
  const _dwNtDel = dwRkOnItemDelete;
  dwRkOnItemDelete = function(d, id){
    if(Array.isArray(d.plinks)) d.plinks = d.plinks.filter(l => String(l.a).indexOf("D:" + id + ":") !== 0 && String(l.b).indexOf("D:" + id + ":") !== 0);
    return _dwNtDel(d, id);
  };
}
// When ports go, their links go with them.
function _dwNtTrim(d, it){
  if(!Array.isArray(d.plinks)) return;
  const ok = new Set(dwNtEps(it)), mine = ep => ep === "D:" + it.id || String(ep).indexOf("D:" + it.id + ":") === 0, n = d.plinks.length;
  d.plinks = d.plinks.filter(l => !(mine(l.a) && !ok.has(l.a)) && !(mine(l.b) && !ok.has(l.b)));
  if(n > d.plinks.length && typeof _dwrkSwaSync === "function") _dwrkSwaSync(d);
}
// v370: a copy of an outlet has its own port labels, from its own number
function dwNtUnlb(p){ if(p && Array.isArray(p.pt)) p.pt.forEach(q => { delete q.n; }); }
// v370: Match properties (52): the faceplate goes with the ports (it stayed, "pl" is also a box's own list), how an outlet
// sits on its wall and the labels typed for its ports stay its own, and the links of ports that went go
function dwNtMatched(d, it, was, src){
  if(!DW_NT[it.k] && it.k !== "pw_fb") return; const p = it.p, s = src.p || {};
  if(DW_NT[it.k]) [["pl", s], ["wf", was]].forEach(([k, o]) => { if(o[k] == null) delete p[k]; else p[k] = o[k]; });
  if(Array.isArray(p.pt)) p.pt.forEach((q, i) => { const n = ((was.pt || [])[i] || {}).n; if(n) q.n = n; else delete q.n; });
  _dwNtTrim(d, it);
}

// ── What an outlet is made of ───────────────────────────────────────────────
// Keys go with the cabling accessories (45), so a maker and model can be typed
// for each in "Cables, accessories and models".
function dwNtParts(it, d){
  const o = {}, put = (k, n) => { if(n > 0) o[k] = (o[k] || 0) + n; };
  if(!dwNtIs(it) || !dwNtOn(it)) return o;
  const p = it.p || {}, N = DW_NT[it.k], V = dwNtV(it), vk = dwNtVk(it), P = dwNtPorts(it), C = dwNtCat(it, d), cnt = t => P.filter(q => q.t === t).length, n = P.length;
  const cz = _dwNtCzKey(it), rj = cnt("rj"), plug = V && V.plug, fin = DW_NT_FIN[p.fin] ? p.fin : "wht";
  if(plug) put(`rj45|${C.k}|${C.s}`, rj); else put(`ks|${C.k}|${C.s}`, rj);
  put("adp|LC|UPC|d", cnt("lc")); put("adp|SC|UPC|s", cnt("sc"));
  ["hd", "uc", "ua", "au", "cx", "bl"].forEach(t => put("nmod|" + t, cnt(t)));
  if(it.k === "net_dp"){ const pl = dwNtPl(it), mt = DW_NT_MT[p.mt] ? p.mt : "fl"; put(`nfp|${pl}|${n}|${fin}${cz}`, 1); put(`nbx|${pl}|${mt}${cz}`, 1); }
  else if(it.k === "net_cl"){ if(vk === "pl"){ put(`nfp|86|${n}|${fin}${cz}`, 1); put("nbx|86|cl" + cz, 1); } }
  else if(it.k === "net_fp" && V.comp){ const q = Math.max(1, Math.min(V.comp, Math.ceil(n / V.per))); put(`nfpl|${vk}|d${cz}`, q); put(`nfpl|${vk}|b${cz}`, V.comp - q); }
  else if(it.k === "pw_fb") put("nfpl|fb|d", Math.max(1, Math.ceil(n / 4)));
  if(N && N.sk) put("nsk", dwNtSk(it));
  if(V && V.mod) put("nmod|bl", Math.max(0, V.mod - n - dwNtSk(it) * 2));
  if(it.k === "net_dk" && vk === "cl") put("nclp", 1);
  // user side cords: one for each port in use (86 gives them a length, a colour and connectors)
  if(!plug && it.k !== "net_cp" && !p.noc) dwNtWired(it).forEach(x => { if(x.q.u === "sp") return; if(x.f === "cu") put(typeof dwPcUserKey === "function" ? dwPcUserKey(it, d, x, C) : `pc|${_dwCbPcOf(C.k)}|u`, 1); else if(typeof dwPcUserKey === "function") put(dwPcUserKey(it, d, x, C), 1); else put(`fpc|OM4|${DW_NT_JK[x.q.t].cn}/UPC-LC/UPC|d`, 1); });
  return o;
}
function dwNtPartLb(k){
  const p = k.split("|"), fin = f => f && f !== "wht" && DW_NT_FIN[f] ? ", " + DW_NT_FIN[f][0].toLowerCase() : "";
  switch(p[0]){
    case "nfp": { const L = DW_NT_PL[p[1]] || DW_NT_PL["86"]; return `Faceplate ${p[4] ? p[4].replace("x", " × ") + " mm" : L.lb.split(",")[0].replace(" (typical)", "")}, ${p[2]}-port, with shutters and label window${fin(p[3])}`; }
    case "nbx": { const L = DW_NT_PL[p[1]] || DW_NT_PL["86"];
      if(p[3]) return `${p[2] === "su" ? "Surface back box" : p[2] === "tr" ? "Trunking outlet frame" : p[2] === "db" ? "Plasterboard box" : p[2] === "cl" ? "Ceiling back box" : "Flush back box, with fixing screws,"} to suit a ${p[3].replace("x", " × ")} mm faceplate`;
      return p[2] === "su" ? `Surface back box for ${L.W} × ${L.H} mm faceplate, 45 mm deep` : p[2] === "tr" ? `Trunking outlet frame for ${L.W} × ${L.H} mm faceplate` : p[2] === "db" ? `Plasterboard box for ${L.W} × ${L.H} mm faceplate, 47 mm deep`
        : p[2] === "cl" ? "Ceiling back box for 86 × 86 mm faceplate" : `Flush back box ${L.box}${L.rd ? "" : ", galvanised steel"}, with fixing screws`; }
    case "nfpl": if(p[3]) return `${p[2] === "b" ? "Blank" : "Data"} plate for a ${p[3].replace("x", " × ")} mm floor box`; return p[1] === "fb" ? "Data plate for floor box, up to 4 jacks" : p[2] === "b" ? `Blank plate for floor box, ${p[1] === "sb4" ? "75" : "100"} × 175 mm` : `Data plate for floor box, ${p[1] === "sb4" ? "75 × 175 mm, up to 3 jacks" : "100 × 175 mm, up to 4 jacks"}`;
    case "nmod": return {hd:"HDMI coupler module", uc:"USB-C module", ua:"USB-A module", au:"3.5 mm audio module", cx:"TV coaxial module (F-type)", bl:"Blank insert"}[p[1]] || "Module";
    case "nsk": return "Power socket module, 45 × 45 mm, for desk or table unit";
    case "nclp": return "Desk edge clamps for the unit (pair)";
    default: return "";
  }
}
if(typeof dwCbAccLb === "function"){
  const _dwNtAccLb = dwCbAccLb;
  dwCbAccLb = function(k, d){ if(/^n(fp|bx|fpl|mod|sk|clp)(\||$)/.test(k)){ const own = _dwCbLbOv(d, k); return own || dwNtPartLb(k); } return _dwNtAccLb(k, d); };
}
// The outlet counts its jacks, plate and cords itself: its cables leave them out at that end.
if(typeof dwCbAccAll === "function"){
  const _dwNtAll = dwCbAccAll;
  dwCbAccAll = function(d){
    const S = _dwNtAll(d), L = (d && d.items || []).filter(it => dwNtIs(it) && dwNtOn(it)); if(!L.length) return S;
    L.forEach(it => { const o = dwNtParts(it, d); Object.keys(o).forEach(k => { S.tot[k] = (S.tot[k] || 0) + o[k]; }); });
    const ord = ["rj45", "ks", "nfp", "fp", "nbx", "nfpl", "nmod", "nsk", "nclp", "pc", "pp", "spd", "jb", "pig", "adp", "fpc", "slv", "tray", "odfp", "ftb", "mpoc", "fcon", "clo", "gland", "lug", "clip", "opt", "x"], at = k => { const i = ord.indexOf(k.split("|")[0]); return i < 0 ? 99 : i; };
    S.keys = Object.keys(S.tot).filter(k => S.tot[k] > 0).sort((a, b) => at(a) - at(b) || a.localeCompare(b));
    return S;
  };
}
// v353: the copper jack by its name: RJ45, GG45 or TERA
function dwNtRjSh(C){ return C && C.jc ? DW_CB_JC[C.jc][1] : "RJ45"; }
const _dwNtJkSh = (x, d) => x.q.t === "rj" ? dwNtRjSh(dwNtCat(x.it, d)) : DW_NT_JK[x.q.t].sh;
// The words of an outlet in the BOQ and the schedules
function dwNtWhat(it, d){
  const P = dwNtPorts(it), C = dwNtCat(it, d), g = {}, V = dwNtV(it), N = DW_NT[it.k];
  P.forEach(q => { g[q.t] = (g[q.t] || 0) + 1; });
  const s = Object.keys(DW_NT_JK).filter(t => g[t] && t !== "bl").map(t => `${g[t]} × ${t === "rj" ? dwNtRjSh(C) + " Cat" + C.cat : DW_NT_JK[t].sh}`), sk = dwNtSk(it);
  if(sk) s.push(`${sk} × power socket`);
  return {lb:(N ? N.lb : "Floor box") + (V ? " · " + V.lb.replace(" (typical)", "") : ""), has:s.join(", ")};
}
if(typeof dwGsItemBoq === "function"){
  const _dwNtBoq = dwGsItemBoq;
  dwGsItemBoq = function(it, d, add){
    if(!it || !DW_NT[it.k] || !dwNtOn(it)) return _dwNtBoq(it, d, add);
    const w = dwNtWhat(it, d), p = it.p || {}, pt = it.k === "net_dp" || it.k === "net_cl";      // these are made of the parts listed with the accessories
    add(it.k + "|" + w.lb + "|" + w.has + "|" + (p.m || ""), ["", `${w.lb}, ${w.has}`, p.m || "", DW_SYS.net.lb, pt ? "Point" : "No.", 1]);
    return true;
  };
}

// ── Checks (warnings, never a block) ────────────────────────────────────────
function _dwNtCabs(it, d){ return (d.cables || []).filter(c => c.from === it.id || c.to === it.id); }
function _dwNtFarK(c, it, d){ const o = (d.items || []).find(x => x.id === (c.from === it.id ? c.to : c.from)); return o ? dwKind(o.k) && dwKind(o.k).rack || /^net_(cab|odf|sw)$/.test(o.k) ? "rack" : o.k : ""; }
function _dwNtM(c, d){ const L = dwCableLen(c, d); return L.ok ? L.plan + L.vert : null; }
// The longest cord a multi-user outlet may have, for a horizontal cable of H metres (24 AWG)
function dwNtMuCord(H){ return Math.max(0, Math.min(22, (102 - Math.max(0, H)) / 1.2 - 5)); }
function dwNtChecks(it, d){
  const out = [], R = dwNtRoom(it), tg = it.tag || (DW_KINDS[it.k] || {}).lb;
  if(!dwNtOn(it)) return out;
  if(R.n > R.max) out.push({t:`${tg}: ${R.n} ${R.w} in a unit for ${R.max}. Choose a larger one or take some out.`, std:""});
  if(it.k === "net_cp"){
    const cb = _dwNtCabs(it, d), up = cb.filter(c => _dwNtFarK(c, it, d) === "rack"), dn = cb.filter(c => up.indexOf(c) < 0), q = c => Math.max(1, Number(c.nq) || 1);
    const H = up.map(c => _dwNtM(c, d)).filter(v => v != null), h = H.length ? Math.min(...H) : null, hx = H.length ? Math.max(...H) : null;
    if(h != null && h < 15) out.push({t:`${tg}: ${dwFmtLen(h)} m from the rack. Keep a consolidation point 15 m or more away.`, std:"TIA-568"});
    if(hx != null) dn.forEach(c => { const m = _dwNtM(c, d); if(m != null && hx + m > 90) out.push({t:`${tg}: ${c.tag || "a cable"} makes a permanent link of about ${dwFmtLen(hx + m)} m through it, over 90 m.`, std:"TIA-568, ISO/IEC 11801-1"}); });
    const n = dwNtPorts(it).length, used = dn.reduce((a, c) => a + q(c), 0); if(used > n) out.push({t:`${tg}: ${used} cables on ${n} ports.`, std:""});
  }
  if(d && (it.p || {}).cat){      // v353: the jacks were chosen by hand
    const C = dwNtCat(it, d); _dwNtCabs(it, d).forEach(c => { const T = DW_CABLES[c.t] || {}, K = DW_CB_CAT[T.cu]; if(!K || out.some(o => o.jk)) return; const j = dwCbJc(c), a = dwCbLinkOf(C.cat, C.jc), b = dwCbLinkOf(T.cu, j);
      if(C.jc !== j && (C.jc || j)) out.push({jk:1, t:`${tg}: ${dwNtRjSh(C)} jacks here and ${j ? DW_CB_JC[j][1] : "RJ45"} at the other end of ${c.tag || "its cable"}: choose the same connector on both.`, std:"ISO/IEC 11801-1"});
      else if(a && b && a.mhz < b.mhz) out.push({jk:1, t:`${tg}: Cat${C.cat} jacks on a Cat${T.cu} cable: the link is ${a.cls}.`, std:"ISO/IEC 11801-1"}); });
  }
  if(it.k === "net_mu" && dwNtPorts(it).length > 24) out.push({t:`${tg}: more ports than 12 work areas need.`, std:"TIA-568"});
  return out;
}
if(typeof dwCbAllChecks === "function"){
  const _dwNtChk = dwCbAllChecks;
  dwCbAllChecks = function(d){ const out = _dwNtChk(d); (d.items || []).forEach(it => { if(dwNtIs(it)) dwNtChecks(it, d).forEach(w => out.push({c:null, lb:"Outlet", w})); }); return out; };
}

// ── Schedule: every outlet, port by port ────────────────────────────────────
function _dwNtPlace(it, d){
  const N = DW_NT[it.k], h = dwNtH(it, d), p = it.p || {}, V = dwNtV(it);
  if(!N) return "Floor";
  if(N.at === "floor") return typeof dw3pRfAt === "function" && dw3pRfAt(d, it.x, it.y) ? "Raised floor" : "Floor";
  if(h == null) return "Ceiling";
  if(V && V.uf) return "Floor void";
  if(N.at === "desk"){ const f = dwNtTop(it, d); return `${f ? DW_FX[f.k].lb.split(",")[0] : it.k === "net_mt" ? "Table" : "Desk"}, ${dwRound(h, 2).toFixed(2)} m`; }
  return `${p.mt === "tr" ? "Wall trunking" : "Wall"}, ${dwRound(h, 2).toFixed(2)} m`;
}
function dwNtList(d){ return (d.items || []).filter(it => dwNtIs(it)).sort((a, b) => _dwrkCmp(a.tag, b.tag)); }
// One entry a port: {it, i, q, lb, cab, pp, sw}
function dwNtPortList(d){
  const M = dwRkModel(d), out = [];
  dwNtList(d).forEach(it => {
    if(it.k === "net_cp"){ out.push({it, i:0, q:{t:"rj"}, w:null, lb:it.tag || "", c:null, pp:"", sw:"", box:dwNtPorts(it).length}); return; }      // a joint, not an end: one line
    const P = dwNtPorts(it), W = dwNtOn(it) ? dwNtWired(it) : [{q:P[0], i:0, no:1, f:"cu", ep:"D:" + it.id}], cb = [];
    _dwNtCabs(it, d).sort((a, b) => _dwrkCmp(a.tag, b.tag)).forEach(c => { for(let k = 0; k < Math.max(1, Math.min(96, Number(c.nq) || 1)); k++) cb.push({c, f:dwCbFam(c.t)}); });
    P.forEach((q, i) => {
      const w = W.find(x => x.i === i); let c = null;
      if(w){ const j = cb.findIndex(x => (x.f === "fib") === (w.f === "fib")); if(j >= 0) c = cb.splice(j, 1)[0].c; }
      const T = w && it.k !== "net_cp" ? dwRkTrace(M, w.ep.slice(2)) : {}, sw = T.sw ? T.sw.label : "", pp = T.pp ? T.pp.label : "";
      out.push({it, i, q, w, lb:dwNtLb(it, i, P), c, pp, sw});
    });
  });
  return out;
}
function dwNtRows(d){
  const L = dwNtPortList(d), rows = [], tg = id => { const x = (d.items || []).find(y => y.id === id); return x ? x.tag || "" : ""; }; let last = null;
  if(!L.length) return {w:[1], rows};
  rows.push({hd:["PORT", "OUTLET", "PLACE", "ROOM", "JACK", "SERVES", "CABLE", "PANEL PORT", "SWITCH PORT", "VLAN", "CHECK"]});
  L.forEach(x => {
    const nw = x.it !== last; last = x.it; const w = nw ? dwNtWhat(x.it, d) : null, N = DW_NT[x.it.k], ck = nw ? dwNtChecks(x.it, d).map(q => q.t.replace(/^[^:]*: /, "")).join(" ") : "";
    rows.push([x.lb, nw ? (dwNtOn(x.it) ? w.lb : (N ? N.lb : "")) : "", nw ? _dwNtPlace(x.it, d) : "", nw ? _dwrkRoom(d, x.it) : "", (x.box ? x.box + " × " : "") + _dwNtJkSh(x, d), DW_NT_US[x.q.u] || x.q.u || "", x.c ? x.c.tag || (DW_CABLES[x.c.t] || {}).lb || "" : "", x.pp, x.sw, x.q.vl || (x.i === 0 ? (x.it.p || {}).vlan || "" : ""), ck ? "⚠ " + ck : ""]);
  });
  void tg;
  return {w:[0.11, 0.2, 0.1, 0.09, 0.06, 0.1, 0.07, 0.1, 0.1, 0.05, 0.14], rows};
}
if(typeof DW_MEP_SHEETS !== "undefined") DW_MEP_SHEETS.ntp = {lb:"Network outlets and ports", table:true, ck:"Network outlets and ports", off:true};
if(typeof dwGsSheetPages === "function"){
  const pg = dwGsSheetPages, pt = dwGsPaint, em = dwGsEmptyNote, mi = dwGsMenuItems, sh = dwGsSheets;
  dwGsSheetPages = function(d, kind, per){ return kind === "ntp" ? (dwNtList(d).length ? dwMepChunks(dwNtRows(d).rows, per) : []) : pg(d, kind, per); };
  dwGsPaint = function(P, d, kind, chunk, A, f){ if(kind === "ntp") dwMepTable(P, dwNtRows(d).w, chunk, A, f); else pt(P, d, kind, chunk, A, f); };
  dwGsEmptyNote = function(kind){ return kind === "ntp" ? "No network outlet yet. Add one from the Network tab." : em(kind); };
  dwGsMenuItems = function(d, ed){ const out = mi(d, ed), n = dwNtList(d).length; if(n) out.push({v:"cb_ntp", label:`▤ Network outlets and ports (${n})`}); return out; };
  dwGsSheets = function(d, sheet){
    sh(d, sheet);
    const L = dwNtList(d); if(!L.length) return;
    sheet("Outlets", "Network outlets: type, place, ports and parts", ["Tag", "Type", "Place", "Height (m)", "Room", "Ports", "Jacks", "Category", "Model", "Finish", "Own size (mm)", "Notes", "Check"],
      L.map(it => { const w = dwNtWhat(it, d), C = dwNtCat(it, d), h = dwNtH(it, d), p = it.p || {}; return [it.tag || "", dwNtOn(it) ? w.lb : (DW_NT[it.k] || {}).lb || DW_KINDS[it.k].lb, _dwNtPlace(it, d), h == null ? "" : dwRound(h, 2), _dwrkRoom(d, it), dwNtPorts(it).length, w.has, "Cat" + C.cat + (C.s === "s" ? " shielded" : ""), p.m || "", DW_NT_FIN[p.fin] ? DW_NT_FIN[p.fin][0] : "", p.sz === "c" ? dwNtDims(it) : "", p.note || "", dwNtChecks(it, d).map(q => q.t).join(" ")]; }));
    sheet("Outlet ports", "Every port of the network outlets", ["Port", "Outlet", "Jack", "Serves", "VLAN", "Cable", "Cable type", "Panel port", "Switch port", "Room"],
      dwNtPortList(d).map(x => [x.lb, x.it.tag || "", (x.box ? x.box + " × " : "") + _dwNtJkSh(x, d), DW_NT_US[x.q.u] || x.q.u || "", x.q.vl || "", x.c ? x.c.tag || "" : "", x.c ? dwCbLabel(x.c) : "", x.pp, x.sw, _dwrkRoom(d, x.it)]));
  };
}

// ════════════════════════════════════════════════════════════════════════════
//  3D: every outlet with its own plate, jacks, lid and box
// ════════════════════════════════════════════════════════════════════════════
function dwNtOpen(it){ const o = (it.p || {}).op; return o === "1" || o === 1 ? true : o === "0" || o === 0 ? false : it.k === "net_mt"; }
// n places in a face of w × h millimetres: [[across, up] …] in metres from its middle
function _dwNtGrid(n, w, h){
  const mc = Math.max(1, Math.floor((w - 8) / 25.5)), mr = Math.max(1, Math.floor((h - 14) / 32)); let r = 1; while(r < mr && Math.ceil(n / r) > mc) r++;
  const c = Math.ceil(n / r), px = Math.min(36, (w - 8) / c), pz = Math.min(36, (h - 12) / r), o = [];
  for(let i = 0; i < n; i++){ const R = Math.floor(i / c), k = R === r - 1 ? n - c * (r - 1) : c; o.push([((i % c) - (k - 1) / 2) * px / 1000, ((r - 1) / 2 - R) * pz / 1000]); }
  return o;
}
// One jack on a face looking along +x
function _dwNtJack(H, x, y, z, t){
  const K = H.K;
  if(t === "rj"){ _dwRdJack(H, x, y, z); return; }
  H.pl(x - 0.001, x + 0.003, y, z, 0.024, 0.03, 0.002, t === "bl" ? "wht" : "lamg", {b:0.001}); const f = x + 0.003;
  if(t === "lc" || t === "sc"){ const c = K.F(t === "lc" ? "#1E88E5" : "#2E9E52", "plastic", "", t === "lc" ? "LC adapter" : "SC adapter"); H.pl(f - 0.001, f + 0.006, y, z - 0.001, 0.0135, 0.013, 0.001, c, {b:0.0006}); (t === "lc" ? [-1, 1] : [0]).forEach(s => H.pl(f + 0.0055, f + 0.0064, y + s * 0.0031, z - 0.001, t === "lc" ? 0.0048 : 0.0085, 0.0085, 0.0006, "blk", {b:0})); }
  else if(t === "hd"){ H.pl(f - 0.0005, f + 0.0012, y, z, 0.0165, 0.0072, 0.0012, "steel", {b:0.0003}); H.pl(f + 0.0008, f + 0.0016, y, z, 0.0145, 0.0052, 0.001, "blk", {b:0}); }
  else if(t === "uc"){ H.pl(f - 0.0005, f + 0.0012, y, z, 0.0105, 0.0046, 0.0022, "steel", {b:0.0002}); H.pl(f + 0.0008, f + 0.0016, y, z, 0.0085, 0.0028, 0.0013, "blk", {b:0}); }
  else if(t === "ua"){ H.pl(f - 0.0005, f + 0.0012, y, z, 0.0142, 0.0068, 0.0006, "steel", {b:0.0002}); H.pl(f + 0.0008, f + 0.0016, y, z, 0.0122, 0.0048, 0.0004, "blk", {b:0}); H.pl(f + 0.0012, f + 0.002, y, z + 0.0012, 0.011, 0.0016, 0.0002, "wht", {b:0}); }
  else if(t === "au"){ H.disc(f - 0.0005, f + 0.0016, y, z, 0.0045, "steel"); H.disc(f + 0.001, f + 0.002, y, z, 0.002, "blk"); }
  else if(t === "cx"){ H.disc(f - 0.0005, f + 0.0015, y, z, 0.0065, "brass"); H.disc(f, f + 0.009, y, z, 0.0047, "brass"); H.disc(f + 0.0085, f + 0.0094, y, z, 0.0012, "blk"); }
}
const _dwNtBox0 = (w, h, d) => ({x0:0, x1:d, y0:-w / 2, y1:w / 2, z0:-h / 2, z1:h / 2});
// A faceplate looking along +x, its back at x0: plate, label window, screws, jacks
function _dwNtFace(K, g, x0, W, H0, P, c, round){
  const H = _dwRdKit(K, g, _dwNtBox0(W / 1000, H0 / 1000, 0.012)), w = W / 1000, h = H0 / 1000, xf = x0 + 0.009, pos = _dwNtGrid(P.length, W, H0), one = pos.every(q => Math.abs(q[1]) < 1e-6);
  H.pl(x0, xf, 0, 0, w, h, round ? w / 2 : 0.006, c, {b:0.003});
  pos.forEach((q, i) => _dwNtJack(H, xf, q[0], q[1] - (one ? 0.004 : 0), P[i].t));
  if(one && !round && h > 0.07) H.pl(xf - 0.0004, xf + 0.0008, 0, h / 2 - 0.014, Math.min(0.05, w * 0.6), 0.008, 0.001, "lamg", {b:0});
  if(!round && w > 0.1) [-1, 1].forEach(s => H.scr(xf + 0.0006, s * (w / 2 - 0.0065), 0, 0.003));
  return xf;
}
// A row of 22.5 mm modules looking along +x: sockets (two modules) then jacks, blanks to fill it
function _dwNtMods(H, x, W, z, P, sk, max){
  let y = -W / 2; const pit = Math.min(0.0225, W / Math.max(1, max)), n = P.length + sk * 2; y = -pit * Math.max(n, max) / 2;
  for(let i = 0; i < sk; i++){ _dwRdSock(H, x + 0.0005, y + pit, z); y += pit * 2; }
  P.forEach(q => { _dwNtJack(H, x, y + pit / 2, z, q.t); y += pit; });
  for(let i = n; i < max; i++){ H.pl(x - 0.0005, x + 0.0015, y + pit / 2, z, pit - 0.001, 0.045, 0.001, "wht", {b:0.0003}); y += pit; }
}
// The model with its front along +x (wall), up (floor, desk) or down (ceiling); its origin is the outlet's point on its surface.
function _dwNtModel(K, it, d){
  const T = THREE, g = new T.Group(), p = it.p || {}, m5 = v => Math.round(v * 1e5) / 1e5, P = dwNtPorts(it), fb = it.k === "pw_fb", V = fb ? DW_NT.net_fp.v.sb3 : dwNtV(it), vk = dwNtVk(it), sk = dwNtSk(it), fin = (DW_NT_FIN[p.fin] || DW_NT_FIN.wht)[1], open = dwNtOpen(it);
  const up = q => { q.rotation.y = -Math.PI / 2; g.add(q); return q; }, dn = q => { q.rotation.y = Math.PI / 2; g.add(q); return q; }, G = () => new T.Group();
  if(!K.rl || K.det() < 1){      // the light model: a plate or a box of the right size
    const pl = dwNtPlO(it);
    if(it.k === "net_dp"){ const D = p.mt === "su" || p.mt === "tr" ? 0.054 : 0.012; K.box(g, D / 2, 0, -pl.H / 2000, D, pl.W / 1000, pl.H / 1000, "#F4F4F0"); _dwNtGrid(P.length, pl.W, pl.H).forEach(q => K.box(g, D + 0.001, q[0], q[1] - 0.007, 0.002, 0.016, 0.014, "#1A1E23")); }
    else if(V){ const h = (V.H || 12) / 1000, w = V.W / 1000, D = V.D / 1000; if(it.k === "net_mu" || V.wall) K.box(g, D / 2, 0, -h / 2, D, w, h, "#D9DCDD"); else if(!fb && DW_NT[it.k].at === "ceil") K.box(g, 0, 0, -h, D, w, h, "#D9DCDD"); else K.box(g, 0, 0, V.under ? -h - 0.03 : 0, D, w, V.mod && !V.H ? 0.07 : h, "#8D949B"); }
    return g;
  }
  if(it.k === "net_dp"){
    const pl = dwNtPlO(it), D = p.mt === "su" ? 0.045 : p.mt === "tr" ? 0.05 : 0;
    if(D){ const H = _dwRdKit(K, g, _dwNtBox0(pl.W / 1000, pl.H / 1000, D)); H.pl(0, D, 0, 0, pl.W / 1000 - 0.001, pl.H / 1000 - 0.001, 0.005, "wht", {b:0.002}); if(p.mt === "su") K.ext(g, D * 0.45, 0, pl.H / 2000, _rlRect(0.026, 0.026, 0.003, 2), 0, 0.12, "wht"); else K.ext(g, D / 2 - 0.004, 0, 0, _rlRect(D - 0.008, 0.1, 0.004, 2), -pl.W / 2000 - 0.12, pl.W / 2000 + 0.12, "wht", {ax:"y"}); }
    _dwNtFace(K, g, D, pl.W, pl.H, P, fin, false); return g;
  }
  if(it.k === "net_cl"){
    const q = G(); if(vk === "pl") _dwNtFace(K, q, -0.002, V.W, V.D, P, fin, false);
    else if(vk === "bx"){ const w = V.W / 1000, h = V.D / 1000, H = _dwRdKit(K, q, _dwNtBox0(w, h, V.H / 1000)); H.pl(0, m5(V.H / 1000 - 0.009), 0, 0, w, h, 0.005, "wht", {b:0.002}); _dwNtFace(K, q, m5(V.H / 1000 - 0.009), V.W, V.D, P, fin, false); }
    else { K.tube(g, [[0, 0, 0], [0, 0, -0.05], [0.05, 0, -0.12], [0.02, 0.05, -0.16], [-0.04, 0.0, -0.12], [0, 0, -0.2]], 0.0032, K.F("#1565C0", "plastic", "", "Data cable"), {bend:0.03}); const c = K.F("#DCE6EC", "glass", "", "RJ45 plug"); K.ext(g, 0, 0, -0.232, _rlRect(0.0117, 0.0085, 0.001, 2), 0, 0.022, c); K.ext(g, 0, 0, -0.212, _rlRect(0.0125, 0.0095, 0.002, 2), 0, 0.022, "blk"); K.lathe(g, 0, 0, -0.006, [[0, 0], [0.012, 0], [0.016, 0.004], [0, 0.006]], "wht"); return g; }
    return dn(q), g;
  }
  if(it.k === "net_cp"){
    const W = V.W / 1000, D = V.D / 1000, h = V.H / 1000, c = K.F("#D3D7D9", "paint", "", "Zone box"), n = P.length, q = G();
    const face = _dwRdKit(K, q, _dwNtBox0(W, h, 0.02)), row = Math.ceil(n / Math.ceil(n / 12)), rows = Math.ceil(n / row);
    if(V.wall){ const E0 = _dwRdKit(K, g, _dwNtBox0(W, h, D)); E0.encl({c, glands:4}); K.box(g, D + 0.0005, 0, 0.02, 0.001, 0.12, 0.03, "wht"); return g; }
    const zb = V.uf ? 0 : -h - 0.03; K.ext(g, 0, 0, zb, _rlRect(D, W, 0.008, 3), 0, h, c, {b:0.002});
    q.position.set(D / 2 - 0.001, 0, zb + h / 2); g.add(q); face.pl(0, 0.002, 0, 0, W - 0.02, h - 0.012, 0.002, "blk", {b:0});
    for(let i = 0; i < n; i++){ const r = Math.floor(i / row), k = i % row, pw = (W - 0.03) / row, s = Math.min(1, pw / 0.026, (h - 0.012) / rows / 0.03), j = G(); j.scale.set(1, s, s); j.position.set(0, ((k + 0.5) - row / 2) * pw, ((rows - 1) / 2 - r) * (h - 0.012) / rows); q.add(j); _dwRdJack(_dwRdKit(K, j, _dwNtBox0(0.024, 0.03, 0.01)), 0.002, 0, 0); }
    K.ext(g, 0, 0, zb + h, _rlRect(D - 0.03, W - 0.03, 0.006, 3), 0, 0.002, c); if(!V.uf) [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, b]) => { K.box(g, a * (D / 2 - 0.02), b * (W / 2 + 0.012), zb + h - 0.004, 0.03, 0.026, 0.004, "galv"); K.cyl(g, a * (D / 2 - 0.02), b * (W / 2 + 0.014), zb + h - 0.02, 0.004, 0.05 + 0.02, "galv"); });
    for(let i = 0, s = V.cus ? Math.min(1, W / 0.4) : 1; i < 5; i++) K.tube(g, [[-D / 2 + 0.01, (-0.12 + i * 0.06) * s, zb + h / 2], [-D / 2 - 0.05, (-0.12 + i * 0.06) * s, zb + h / 2], [-D / 2 - 0.09, (-0.06 + i * 0.03) * s, zb + h * 0.8]], 0.0036, K.F("#1565C0", "plastic", "", "Data cable"), {bend:0.03});
    return g;
  }
  if(it.k === "net_mu"){
    const w = V.W / 1000, h = V.H / 1000, D = m5(V.D / 1000 - 0.005), H = _dwRdKit(K, g, _dwNtBox0(w, h, V.D / 1000)); H.pl(0, D, 0, 0, w, h, 0.01, "wht", {b:0.004}); H.pl(m5(D - 0.0005), m5(D + 0.003), 0, 0.006, m5(w - 0.016), m5(h - 0.028), 0.006, "wht", {b:0.0015});
    _dwNtGrid(P.length, V.W - 16, V.H - 24).forEach((q, i) => _dwNtJack(H, m5(D + 0.003), q[0], q[1] + 0.004, P[i].t)); H.pl(m5(D + 0.0028), m5(D + 0.0038), 0, m5(0.011 - h / 2), Math.min(0.1, m5(w * 0.5)), 0.008, 0.001, "lamg", {b:0}); return g;
  }
  if(it.k === "net_fp" || fb){      // fb: a power floor box with data ports, its sockets on the first plate
    const lid = p.lid === "st" ? "steel" : p.lid === "br" ? "brass" : "", ins = K.F("#59636E", "fabric", "fabric", "Carpet insert");
    if(V.comp){
      const bw = V.W / 1000, bd = V.D / 1000, q = up(G()), H = _dwRdKit(K, q, _dwNtBox0(bw, bd, 0.09)), fr = lid === "brass" ? "brass" : "alu", ey = m5(bd / 2 - 0.0045), ex = m5(bw / 2 - 0.0045), iw = m5(bw - 0.018), id = m5(bd - 0.018);
      [[0, ey, bw, 0.009], [0, -ey, bw, 0.009], [ex, 0, 0.009, id], [-ex, 0, 0.009, id]].forEach(a => H.pl(0, 0.007, a[0], a[1], a[2], a[3], 0.003, fr, {b:0.002}));
      const n = V.comp, cw = iw / n, s0 = fb ? 1 : 0, D = Math.max(1, Math.min(n - s0, Math.ceil(P.length / V.per)));
      if(open){ H.pl(0, 0.0008, 0, 0, iw, id, 0.002, "blk", {b:0}); for(let i = 0; i < n; i++){ const y = (i - (n - 1) / 2) * cw, j = i - s0, L = j >= 0 && j < D ? P.slice(j * V.per, j === D - 1 ? P.length : (j + 1) * V.per) : []; H.pl(0.0006, 0.0024, y, 0, cw - 0.006, m5(bd - 0.043), 0.002, "wht", {b:0.0005}); [-1, 1].forEach(s => H.scr(0.0026, y, s * m5(bd / 2 - 0.03), 0.003)); if(fb && !i) [-1, 1].forEach(s => _dwRdSock(H, 0.0024, y, s * 0.036));
          _dwNtGrid(Math.max(1, L.length), Math.min(cw * 1000 - 4, 60), V.D - 58).forEach((a, k) => { if(L[k]) _dwNtJack(H, 0.0022, y + a[0], a[1], L[k].t); }); } }
      const l = G(); l.position.set(open ? 0.006 : 0.0008, 0, id / 2); if(open) l.rotation.y = -Math.PI * 0.56; q.add(l); const lw = m5(bw - 0.02), ld = m5(bd - 0.02), L = _dwRdKit(K, l, _dwNtBox0(lw, ld, 0.012));
      L.pl(0, 0.005, 0, -id / 2, lw, ld, 0.003, lid || "alu", {b:0.001}); if(!lid) L.pl(0.0045, 0.0062, 0, -m5((bd - 0.026) / 2), m5(bw - 0.04), m5(bd - 0.048), 0.002, ins, {b:0}); L.pl(0.0048, 0.0072, 0, -m5(bd - 0.031), Math.min(0.07, m5(bw * 0.3)), 0.014, 0.004, "blk", {b:0.0008});      // the lid, hinged on the far edge, with its handle
      [-1, 1].forEach(s => L.pl(0.0048, 0.0066, s * m5(bw * 0.3), -m5(bd - 0.028), Math.min(0.06, m5(bw * 0.2)), 0.012, 0.002, "gry", {b:0})); return g;
    }
    if(vk === "pd"){ const D = V.D / 1000, W = V.W / 1000, h = V.H / 1000, L0 = P.slice(0, Math.ceil(P.length / 2)), L1 = P.slice(Math.ceil(P.length / 2)); K.ext(g, 0, 0, 0, _rlRect(D + 0.04, W + 0.04, 0.012, 4), 0, 0.006, "alu", {b:0.002}); K.ext(g, 0, 0, 0.006, _rlRect(D, W, 0.012, 4), 0, h - 0.006, "alu", {b:0.006}); [[0, L0], [Math.PI, L1]].forEach(([a, L]) => { if(!L.length) return; const q = G(); q.rotation.z = a; q.position.z = h * 0.52; g.add(q); const o = G(); o.position.x = D / 2 - 0.007; q.add(o); _dwNtFace(K, o, 0, V.W - 20, V.H - 28, L, "wht", false); }); return g; }
    if(V.cus) g.scale.set(V.D / (vk === "gr" ? 130 : 120), V.W / (vk === "gr" ? 130 : 120), 1);      // its own size
    if(vk === "gr"){ const c = lid || "anth"; K.lathe(g, 0, 0, 0, [[0.045, 0], [0.065, 0], [0.065, 0.003], [0.06, 0.007], [0.047, 0.007], [0.045, 0.005]], c, {seg:40}); K.lathe(g, 0, 0, 0, [[0, 0], [0.045, 0], [0.045, 0.002], [0, 0.002]], "blk"); const q = up(G()), H = _dwRdKit(K, q, _dwNtBox0(0.09, 0.09, 0.01)); _dwNtGrid(P.length, 66, 70).forEach((a, i) => _dwNtJack(H, 0.002, a[0], a[1], P[i].t)); return g; }
    // pop-up: frame, and the block standing out of it, its face tilted
    const c = lid || "steel", q = up(G()), H = _dwRdKit(K, q, _dwNtBox0(0.12, 0.12, 0.01)); H.pl(0, 0.004, 0, 0, 0.12, 0.12, 0.004, c, {b:0.0015}); H.pl(0.0038, 0.0046, 0, 0, 0.096, 0.096, 0.003, "blk", {b:0}); [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, b]) => H.scr(0.0044, a * 0.053, b * 0.053, 0.003));
    const o = G(); o.position.set(0.032, 0, 0.004); o.rotation.y = -Math.PI * 0.28; g.add(o); K.ext(g, 0, 0, 0.004, _rlRect(0.09, 0.09, 0.003, 2), 0, 0.012, c, {b:0.001}); K.box(g, -0.02, 0, 0.012, 0.045, 0.088, 0.05, c, {r:0.003}); const F = _dwRdKit(K, o, _dwNtBox0(0.088, 0.075, 0.006)); F.pl(-0.03, 0.002, 0, 0.034, 0.088, 0.072, 0.003, c, {b:0.0015}); _dwNtGrid(P.length, 88, 78).forEach((a, i) => _dwNtJack(F, 0.002, a[0], a[1] + 0.034, P[i].t));
    return g;
  }
  // desk and meeting table: the user sits on the -y side of the desk, so the front (+x) is turned to it by the placing
  if(V.mod){
    const W = V.W / 1000, mw = V.mod * 0.0225, bar = !!V.H;
    if(bar){ const D = V.D / 1000, h = V.H / 1000, z = V.under ? -0.03 - h : 0.012, x = V.under ? 0.06 : 0.0; K.ext(g, x, 0, z, _rlRect(D, W, 0.008, 4), 0, h, V.under ? "anth" : "alu", {b:0.004}); const q = G(); q.position.set(x + D / 2 - 0.001, 0, z + h / 2); g.add(q); const H = _dwRdKit(K, q, _dwNtBox0(W, h, 0.01)); H.pl(0, 0.002, 0, 0, W - 0.03, m5(h - 0.012), 0.003, "wht", {b:0.0006}); _dwNtMods(H, 0.002, mw, 0, P, sk, V.mod);
      if(V.under) [-1, 1].forEach(s => K.box(g, x, s * (W / 2 - 0.05), -0.032, 0.05, 0.03, 0.005, "galv")); else [-1, 1].forEach(s => { K.box(g, x, s * (W / 2 - 0.045), 0, 0.05, 0.03, 0.012, "galv", {r:0.002}); K.box(g, x - 0.03, s * (W / 2 - 0.045), -0.05, 0.006, 0.03, 0.06, "galv", {r:0.002}); }); K.tube(g, [[x, -W / 2 + 0.01, z + 0.03], [x, -W / 2 - 0.04, z + 0.03], [x - 0.05, -W / 2 - 0.06, z - 0.02], [x - 0.06, -W / 2 - 0.05, z - 0.2]], 0.005, "blk", {bend:0.03}); return g; }
    const c = K.F("#C9CED2", "alu", "brush", "Brushed aluminium"); K.ext(g, 0, 0, 0, _rlRect(V.D / 1000, W, 0.006, 4), 0, 0.004, c, {b:0.0015}); K.ext(g, 0, 0, 0.0035, _rlRect(m5(V.D / 1000 - 0.016), W - 0.014, 0.004, 3), 0, 0.001, "blk"); K.ext(g, -0.012, 0, 0.004, _rlRect(0.055, W - 0.02, 0.004, 3), 0, 0.066, c, {b:0.002}); const q = G(); q.position.set(0.0148, 0, 0.037); g.add(q); const H = _dwRdKit(K, q, _dwNtBox0(W, 0.06, 0.01)); H.pl(0, 0.0015, 0, 0, W - 0.03, 0.054, 0.003, "blk", {b:0.0004}); _dwNtMods(H, 0.0015, mw, 0, P, sk, V.mod); K.ext(g, -0.012, 0, 0.07, _rlRect(0.055, W - 0.02, 0.004, 3), 0, 0.004, c, {b:0.0015});
    return g;
  }
  if(V.cus && vk === "gr") g.scale.set(V.W / 80, V.W / 80, 1);
  if(vk === "gr"){ K.lathe(g, 0, 0, 0, [[0.03, -0.01], [0.034, -0.01], [0.034, 0], [0.04, 0], [0.04, 0.003], [0.037, 0.005], [0.03, 0.005]], "anth", {seg:36}); K.lathe(g, 0, 0, -0.002, [[0, 0], [0.03, 0], [0.03, 0.004], [0, 0.004]], "blk"); const cs = {rj:"#1565C0", hd:"#22262B", uc:"#ECEFF1", ua:"#ECEFF1", au:"#22262B", lc:"#26A69A", sc:"#26A69A", cx:"#22262B"}; P.filter(q => q.t !== "bl").forEach((q, i, L) => { const a = (i - (L.length - 1) / 2) * 0.5; K.tube(g, [[(i % 2) * 0.012 - 0.006, (i - (L.length - 1) / 2) * 0.012, 0], [0.01, (i - (L.length - 1) / 2) * 0.014, 0.05], [0.09 * Math.cos(a), 0.09 * Math.sin(a), 0.012], [0.16 * Math.cos(a), 0.16 * Math.sin(a), 0.004]], q.t === "hd" ? 0.0036 : 0.0028, K.F(cs[q.t] || "#22262B", "plastic", "", "Cable"), {bend:0.03}); K.ext(g, 0.165 * Math.cos(a), 0.165 * Math.sin(a), 0, _rlRect(0.03, 0.013, 0.003, 2), 0, 0.009, "blk", {b:0.001}).rotation.z = a; }); return g; }
  // table box: a frame, a lid on the far side and the jacks on a sloping panel
  const c = K.F("#2B3036", "alu", "", "Black anodised aluminium"), W = V.W / 1000, D = V.D / 1000, ph = Math.min(0.1, m5(D - 0.035)); K.ext(g, 0, 0, 0, _rlRect(D, W, 0.01, 4), 0, 0.004, c, {b:0.0015});
  if(open){ K.ext(g, 0, 0, 0.0038, _rlRect(D - 0.02, W - 0.016, 0.004, 3), 0, 0.0008, "blk"); const q = G(); q.position.set(0, 0, 0.012); q.rotation.y = -Math.PI * 0.4; g.add(q); const H = _dwRdKit(K, q, _dwNtBox0(W, 0.1, 0.01)); H.pl(-0.004, 0.001, 0, 0.008, W - 0.02, ph, 0.003, "anth", {b:0.0006}); const L = P.slice(0, 8), s = sk ? 0.052 : 0; if(sk) _dwRdSock(H, 0.001, -0.04, 0.008); _dwNtGrid(Math.max(1, L.length), W * 1000 - 20 - s * 1000, ph * 1000 - 8).forEach((a, i) => { if(L[i]) _dwNtJack(H, 0.0012, a[0] + s / 2, a[1] + 0.006, L[i].t); });
    const l = G(); l.position.set(-D / 2 + 0.012, 0, 0.004); l.rotation.y = -Math.PI * 0.62; g.add(l); K.ext(l, V.cus ? (D - 0.021) / 2 : 0.06, 0, 0, _rlRect(m5(D - 0.023), W - 0.018, 0.006, 3), 0, 0.004, c, {b:0.0012}); }
  else { K.ext(g, 0, 0, 0.004, _rlRect(D - 0.022, W - 0.018, 0.006, 3), 0, 0.002, c, {b:0.0008}); K.box(g, D / 2 - 0.018, 0, 0.0055, 0.006, 0.05, 0.001, "blk"); }
  return g;
}
// Its height and turn: {z, a}
function _dwNtPose(it, d, ce){
  const N = DW_NT[it.k] || DW_NT.net_fp, V = dwNtV(it), h = dwNtH(it, d), a = (Number(it.a) || 0) * Math.PI / 180, lift = typeof dw3pLift === "function" ? dw3pLift(it, d) : 0;
  if(N.at === "floor") return {z:lift, a};
  if(h == null) return {z:ce, a};
  if(V && V.uf) return {z:0.05, a};
  if(N.at === "desk") return {z:h, a:a - Math.PI / 2};      // as the furniture, which stands on the slab in 3D
  return {z:h, a};
}
if(typeof dw3MdItem === "function"){
  const _dwNt3 = dw3MdItem;
  dw3MdItem = function(root, it, X, Y, mat){
    const d = typeof _dw3 !== "undefined" && _dw3 ? _dw3.d : null;
    if(!d || !it || !dwNtIs(it) || !dwNtOn(it) || typeof _dw3MdKit !== "function") return _dwNt3(root, it, X, Y, mat);
    const K = _dw3MdKit(mat), C = K.ntc || (K.ntc = new Map()), p = it.p || {}, key = JSON.stringify([it.k, K.rl && K.det ? K.det() : 0, p.v, p.pl, p.mt, p.fin, p.lid, p.op, p.np, p.sk, dwNtPorts(it).map(q => q.t).join()].concat(p.sz === "c" ? [p.mw, p.md, p.mh, p.mx] : []));
    let q = C.get(key); if(!q){ try{ q = _dwNtModel(K, it, d); }catch(e){ console.warn("3d outlet", it.k, e); return _dwNt3(root, it, X, Y, mat); } C.set(key, q); }
    const x = Number(it.x) || 0, y = Number(it.y) || 0, S = _dwNtPose(it, d, typeof dw3pCeil === "function" ? dw3pCeil(d, x, y) : 3), g = new THREE.Group(); g.add(q.clone());
    g.position.set(X(x), Y(y), S.z); g.rotation.z = S.a; root.add(g); return true;
  };
}
// ════════════════════════════════════════════════════════════════════════════
//  EDITOR
// ════════════════════════════════════════════════════════════════════════════
function _dwNtSet(f){ const E = _dwE, it = typeof _dwSelObj === "function" ? _dwSelObj() : null; if(!E || !E.canEdit || !it || !dwNtIs(it) && it.k !== "pw_fb") return; dwEdBegin(); f(it, E.d); _dwNtTrim(E.d, it); dwEdChanged(); dwEdPanel(); }
window.dwNtOnSet = function(){ _dwNtSet(it => { const p = it.p = it.p || {}; if(Array.isArray(p.pt)) return; p.pt = it.k === "pw_fb" ? [{t:"rj", u:"pc"}, {t:"rj", u:"tel"}] : [{t:"rj", u:""}]; if(it.k === "net_dp"){ p.pl = p.pl || "86"; p.mt = p.mt || "fl"; } }); };
window.dwNtOffSet = function(){ _dwNtSet(it => { delete it.p.pt; }); };
window.dwNtAdd = function(t){ if(!DW_NT_JK[t]) return; _dwNtSet(it => { const p = it.p = it.p || {}; p.pt = dwNtPorts(it).map(q => Object.assign({}, q)); if(p.pt.length < 48) p.pt.push({t, u:""}); }); };
window.dwNtPort = function(i, f, v){ _dwNtSet(it => { const p = it.p; if(!Array.isArray(p.pt)) p.pt = dwNtPorts(it).map(q => Object.assign({}, q)); const q = p.pt[i]; if(!q) return; const s = String(v == null ? "" : v).trim(); if(f === "t"){ if(DW_NT_JK[s]) q.t = s; if(!DW_NT_JK[q.t].f) delete q.vl; } else if(s) q[f] = s.slice(0, 40); else delete q[f]; }); };
// A port taken out: the ones after it move up, and so do their links
window.dwNtDel = function(i){ _dwNtSet((it, d) => {
  const p = it.p; if(!Array.isArray(p.pt) || p.pt.length < 2) return; p.pt.splice(i, 1);
  const ep = n => n > 1 ? `D:${it.id}:${n}` : "D:" + it.id, gone = ep(i + 1);
  if(Array.isArray(d.plinks)){ d.plinks = d.plinks.filter(l => l.a !== gone && l.b !== gone); for(let n = i + 2; n <= p.pt.length + 1; n++) d.plinks.forEach(l => { if(l.a === ep(n)) l.a = ep(n - 1); if(l.b === ep(n)) l.b = ep(n - 1); }); if(typeof _dwrkSwaSync === "function") _dwrkSwaSync(d); }      // v370: the switch port written on the device follows too
}); };
// v353: the whole family. Cat7 and above have connectors of their own; "7" is the RJ45 jack that suits their cable
function dwNtCatOpts(it, d){
  const A = dwNtCat(Object.assign({}, it, {p:Object.assign({}, it.p, {cat:""})}), d), nm = C => `Cat${C.cat}${C.jc ? ", " + DW_CB_JC[C.jc][0] : _dwCbRjFor(C.cat) ? `, RJ45 Cat${_dwCbRjFor(C.cat)} shielded` : C.s === "s" ? " shielded" : ""}`, hi = c => [[c, `Cat${c} cable on RJ45 (Cat${_dwCbRjFor(c)} shielded jack)`], [c + "g", `Cat${c}, GG45 / ARJ45`], [c + "t", `Cat${c}, TERA`]];
  return [["", `As the cable (${nm(A)})`], ["5e", "Cat5e"], ["6", "Cat6"], ["6A", "Cat6A"]].concat(hi("7"), hi("7A"), [["8", "Cat8 (8.1, RJ45)"]], hi("8.2"));
}
function dwNtHTML(it){
  const E = _dwE, d = E.d, ed = E.canEdit, p = it.p || {}, N = DW_NT[it.k], g = [];
  if(!dwNtOn(it)){
    if(it.k !== "net_dp" && it.k !== "pw_fb") return "";
    return `<div class="dw-sec"><div class="dw-sh">${it.k === "pw_fb" ? "Data ports" : "Outlet"}</div><div class="dw-note">${it.k === "pw_fb" ? "Power only. Add data ports to have network jacks in the same floor box." : "Counted as one jack for each cable that ends on it. Set its ports to choose the faceplate, the back box and what each jack serves."}</div>
      ${ed ? `<button type="button" class="btn btn-sm btn-secondary" onclick="dwNtOnSet()">${it.k === "pw_fb" ? "+ Add data ports" : "Set ports and faceplate"}</button>` : ""}</div>`;
  }
  const P = dwNtPorts(it), V = dwNtV(it), R = dwNtRoom(it), h = N ? dwNtH(it, d) : null, C = dwNtCat(it, d), W = dwNtChecks(it, d);
  if(N && N.v) g.push(_dwFld("Type", _dwSel("p.v", dwNtVk(it), Object.keys(N.v).map(k => [k, N.v[k].lb]), true), "w"));
  if(it.k === "net_dp"){ g.push(_dwFld("Faceplate", _dwSel("p.pl", dwNtPl(it), Object.keys(DW_NT_PL).map(k => [k, `${DW_NT_PL[k].lb} · up to ${DW_NT_PL[k].max}`]), true), "w")); g.push(_dwFld("Fixed", _dwSel("p.mt", DW_NT_MT[p.mt] ? p.mt : "fl", Object.keys(DW_NT_MT).map(k => [k, DW_NT_MT[k]]), true))); }
  if(N && !(V && V.plug)){      // v353: a product that is not in the list
    const cu = p.sz === "c", L0 = it.k === "net_dp" ? DW_NT_PL[dwNtPl(it)] : N.v[dwNtVk(it)], rd = !!(V && V.rd), z = V ? (V.H ? ["Height", V.H] : V.dep ? ["Depth", V.dep] : null) : null, mm = (lb, k, v) => _dwFld(lb, _dwInp("p." + k, p[k], "number", `placeholder="${dwRound(v, 1)}"`));
    g.push(_dwFld("Size", _dwSel("p.sz", cu ? "c" : "", [["", (t => `As listed${/\d × \d/.test(t) ? "" : `, ${dwNtDims(Object.assign({}, it, {p:Object.assign({}, p, {sz:""})}))} mm`}`)(it.k === "net_dp" ? DW_NT_PL[dwNtPl(it)].lb : (DW_NT[it.k].v[dwNtVk(it)] || {}).lb || "")], ["c", "Custom size"]], true), "w"));
    if(cu){ g.push(mm(rd ? "Diameter (mm)" : "Width (mm)", "mw", L0.W)); if(!rd) g.push(mm(it.k === "net_dp" ? "Height (mm)" : "Depth (mm)", "md", it.k === "net_dp" ? L0.H : L0.D)); if(z) g.push(mm(z[0] === "Depth" ? "Into the " + (it.k === "net_mt" || it.k === "net_dk" ? "table" : "floor") + " (mm)" : "Height (mm)", "mh", L0[V.H ? "H" : "dep"])); if(!N.np) g.push(_dwFld(V && V.mod ? "Modules it holds" : "Ports it holds", _dwInp("p.mx", p.mx, "number", `placeholder="${L0.mod || L0.max}"`))); }
  }
  if(N && N.nps) g.push(_dwFld("Ports", _dwSel("p.np", P.length, (N.nps.indexOf(P.length) < 0 ? N.nps.concat(P.length).sort((a, b) => a - b) : N.nps).map(n => [n, `${n} × RJ45`]), true)));
  if(N && N.sk) g.push(_dwFld("Power sockets", _dwInp("p.sk", dwNtSk(it), "number", `min="0" max="8"`)));
  if(N && N.at !== "floor" && !(V && (V.plug || V.uf))) g.push(_dwFld("Height (m)", _dwInp("p.h", p.h, "number", `placeholder="${h == null ? "at the ceiling" : dwRound(h, 2)}"`)));
  if(it.k !== "net_cp") g.push(_dwFld("Jacks", _dwSel("p.cat", p.cat || "", dwNtCatOpts(it, d), true), "w"));
  if(N && /^net_(dp|cl)$/.test(it.k) && !(V && V.plug)) g.push(_dwFld("Finish", _dwSel("p.fin", DW_NT_FIN[p.fin] ? p.fin : "wht", Object.keys(DW_NT_FIN).map(k => [k, DW_NT_FIN[k][0]]), true)));
  if(it.k === "net_fp") g.push(_dwFld("Lid", _dwSel("p.lid", p.lid || "cp", [["cp", "Carpet or tile insert"], ["st", "Stainless steel"], ["br", "Brass"]], true)));
  if(V && (V.comp || dwNtVk(it) === "tb")) g.push(_dwFld("In 3D", _dwSel("p.op", dwNtOpen(it) ? "1" : "0", [["0", "Lid closed"], ["1", "Lid open"]], true)));
  const nm = N && N.nps ? "" : `<div class="dw-sh">Ports <em class="dw-nt-n${R.n > R.max ? " bad" : ""}">${R.max === Infinity ? P.length : `${R.n} of ${R.max} ${R.w}`}</em></div>${P.map((q, i) => { const J = DW_NT_JK[q.t], opt = (o, v) => Object.keys(o).map(k => `<option value="${k}" ${k === v ? "selected" : ""}>${_dwEsc(k === "rj" && o === DW_NT_JK ? dwNtRjSh(C) : o[k].sh || o[k])}</option>`).join("");
    return `<div class="dw-nt"><b>${i + 1}</b><select aria-label="Jack of port ${i + 1}" ${ed ? `onchange="dwNtPort(${i},'t',this.value)"` : "disabled"}>${opt(DW_NT_JK, q.t)}</select>
      <select aria-label="Port ${i + 1} serves" ${ed && q.t !== "bl" ? `onchange="dwNtPort(${i},'u',this.value)"` : "disabled"}><option value="">Serves…</option>${opt(DW_NT_US, q.u)}</select>
      ${ed && P.length > 1 ? `<button type="button" class="dw-x sm" aria-label="Remove port ${i + 1}" onclick="dwNtDel(${i})">✕</button>` : ""}
      ${J.f ? `<input aria-label="Label of port ${i + 1}" placeholder="${_dwEsc(dwNtLb(it, i, P.map((x, j) => j === i ? {} : x)))}" value="${_dwEsc(q.n || "")}" ${ed ? `onchange="dwNtPort(${i},'n',this.value)"` : "disabled"}><input aria-label="VLAN of port ${i + 1}" placeholder="VLAN" value="${_dwEsc(q.vl || "")}" ${ed ? `onchange="dwNtPort(${i},'vl',this.value)"` : "disabled"}>` : ""}</div>`; }).join("")}
    ${ed ? `<label class="dw-f dw-nt-a"><select aria-label="Add a port" onchange="if(this.value)dwNtAdd(this.value)"><option value="">+ Add a port…</option>${Object.keys(DW_NT_JK).map(t => `<option value="${t}">${_dwEsc(DW_NT_JK[t].lb)}</option>`).join("")}</select></label>` : ""}`;
  let say = "";
  if(V && V.cut) say += `Cut-out ${V.cut}${V.dep ? `, ${V.dep} mm deep` : ""}. `;
  if(N && N.at === "desk"){ const f = dwNtTop(it, d); say += f ? `On the ${DW_FX[f.k].lb.split(",")[0].toLowerCase()} under it. ` : "No desk or table under it: drawn at 0.75 m. "; }
  if(it.k === "net_fp" && typeof dw3pRfAt === "function") say += dw3pRfAt(d, it.x, it.y) ? "In the raised floor. " : "In the screed. ";
  if(it.k === "net_fp") say += "For power in the same box, use Power › Floor box and add data ports to it. ";
  if(V && V.plug) say += "The cable ends in a plug that goes straight into the device (MPTL, TIA-568.2-D): no jack, plate or cord. ";
  if(it.k === "net_mu"){ const H = _dwNtCabs(it, d).map(c => _dwNtM(c, d)).filter(v => v != null), m = H.length ? Math.max(...H) : null; say += m == null ? "Up to 12 work areas. Join it to the rack to see the longest cord allowed. " : `Longest cord to a desk: ${Math.floor(dwNtMuCord(m))} m for a ${dwFmtLen(m)} m cable (TIA-568, 24 AWG). `; }
  if(it.k === "net_cp") say += "A passive joint between the rack and the outlets, 15 m or more from the rack, with no patch cords in it. ";
  return `<div class="dw-sec"><div class="dw-sh">${it.k === "pw_fb" ? "Data ports" : N && N.mid ? "Box" : "Outlet"}</div>${g.length ? `<div class="dw-grid2">${g.join("")}</div>` : ""}
    ${say ? `<div class="dw-note">${_dwEsc(say.trim())}</div>` : ""}${nm}
    ${W.length ? `<div class="dw-warn">${W.map(w => "⚠ " + _dwEsc(w.t) + (w.std ? ` <em>(${_dwEsc(w.std)})</em>` : "")).join("<br>")}</div>` : ""}
    ${ed && it.k === "pw_fb" ? `<button type="button" class="btn btn-sm btn-secondary" onclick="dwNtOffSet()">Take the data ports out</button>` : ""}</div>`;
}
if(typeof dwMdHTML === "function"){ const _dwNtMd = dwMdHTML; dwMdHTML = function(it){ return (DW_NT[it.k] || it.k === "pw_fb" ? dwNtHTML(it) : "") + _dwNtMd(it); }; }
if(typeof dwGsOnSet === "function"){
  const _dwNtGs = dwGsOnSet;
  dwGsOnSet = function(f, obj, val){
    _dwNtGs(f, obj, val);
    if(!obj || !obj.k || !DW_NT[obj.k] || !obj.p) return; const p = obj.p, V = dwNtV(obj);
    if(f === "p.v" && V && V.plug && Array.isArray(p.pt)) p.pt = [Object.assign({t:"rj", u:"ap"}, p.pt.find(q => q.t === "rj") || {})];
    if(f === "p.sk"){ const n = Math.round(Number(p.sk)); if(p.sk == null || !isFinite(n)) p.sk = 0; else p.sk = Math.max(0, Math.min(8, n)); }
    if(f === "p.fin" && val === "wht") delete p.fin;
    if(f === "p.sz" && val !== "c") ["mw", "md", "mh", "mx", "szo"].forEach(k => { delete p[k]; });      // v353: back to the maker's list
    if(f === "p.v" && p.sz === "c") ["mw", "md", "mh", "mx"].forEach(k => { delete p[k]; });
    if(/^p\.m[wdh]$/.test(f) && p[f.slice(2)] != null){ const L = DW_NT_CZ[{mw:"W", md:"D", mh:"H"}[f.slice(2)]], n = Number(p[f.slice(2)]); if(!(n > 0)) delete p[f.slice(2)]; else p[f.slice(2)] = dwRound(Math.max(L[0], Math.min(L[1], n)), 1); }
    if(f === "p.mx" && p.mx != null){ const n = Math.round(Number(p.mx)); if(n > 0) p.mx = Math.min(96, n); else delete p.mx; }
    if(f === "p.np"){ const n = Math.round(Number(p.np)); if(n > 0) p.np = Math.min(96, n); else delete p.np; }
    if((f === "p.np" || f === "p.v") && _dwE && _dwE.d) _dwNtTrim(_dwE.d, obj);
  };
}
if(typeof dwOnRoofHTML === "function"){ const _dwNtRoof = dwOnRoofHTML; dwOnRoofHTML = function(it){ return it && DW_NT[it.k] && dwNtOn(it) && !(it.p || {}).roof ? "" : _dwNtRoof(it); }; }
// Patching of an outlet with several ports: one line a port.
if(typeof dwRkItemHTML === "function"){
  const _dwNtRkHTML = dwRkItemHTML;
  dwRkItemHTML = function(it){
    const eps = it && dwNtIs(it) && dwNtOn(it) && it.k !== "net_cp" ? dwNtEps(it) : null; if(!eps || !eps.length) return it && it.k === "net_cp" ? "" : _dwNtRkHTML(it);
    const E = _dwE, M = dwRkModel(E.d), bad = dwRkChecks(M), W = dwNtWired(it), P = dwNtPorts(it), can = M.eqList.some(Q => dwRkPatchable(Q.q)), big = W.length > 12;
    const row = x => { const key = x.ep.slice(2), T = dwRkTrace(M, key), b = bad[x.ep], to = T.path.map(q => q.label).join(" → ");
      return `<div class="dw-nt-l"><b>${_dwEsc(dwNtLb(it, x.i, P))}</b><span>${to ? _dwEsc(to) : `<span class="dw-note">not patched</span>`}${b ? ` <span style="color:var(--danger)">⚠ ${_dwEsc(b.join("; "))}</span>` : ""}</span>${E.canEdit ? T.links ? `<button type="button" class="dw-x sm" aria-label="Unpatch" onclick="dwRkUnpatchDev(${jsArg(key)})">✕</button>` : can ? `<button type="button" class="btn btn-sm btn-secondary" onclick="dwRkPatchDev(${jsArg(key)})">⇄ Patch</button>` : "" : ""}</div>`; };
    const on = W.filter(x => (M.at[x.ep] || []).length).length;
    return `<div class="dw-sec"><div class="dw-sh">Connections <em class="dw-nt-n">${on} of ${W.length} patched</em></div>${big ? `<details><summary class="dw-note">Show the ${W.length} ports</summary>${W.map(row).join("")}</details>` : W.map(row).join("")}
      ${can ? "" : `<div class="dw-note">Add a patch panel or a switch to a rack to patch these ports.</div>`}</div>`;
  };
}
Object.assign(window, {dwNtIs, dwNtOn, dwNtPorts, dwNtEps, dwNtParts, dwNtRows, dwNtPortList, dwNtH, dwNtChecks});
