// ════════════════════════════════════════════════════════════════════════════
//  GIRÊK · DRAWINGS — data centres and power rooms side by side (v380)
//
//  A ground floor that holds one, two, three or more data centres with their
//  power rooms between them is laid out from a list of rooms, each as wide, as
//  high and as equipped as it was asked for:
//   · the plan: rooms in one row (two with a corridor between them), their
//     walls, doors, windows and the openings for cables from one to the next.
//     It is a kind of ready-made plan (68) of its own; offices or any other
//     kind can stand on top of it;
//   · what stands in a room: rows of racks facing a cold aisle, cooling in the
//     rows or along a wall, raised floor, gas with its cylinders in the power
//     room, detectors, lights, door sets; and in a power room for each source a
//     main board, UPS, batteries and a board that feeds the racks;
//   · who feeds whom: source, main board, UPS, distribution board and the two
//     feeds of every rack, on circuits.
//  The same fitting out works in any room that is drawn (144).
//
//  Data: o.sp of a ready-made plan {rows:[{D, R:[room]}], cor:{on, w}, ext:{ty,
//  t}, wi:{ty, t}, src:[{id, nm, c}], up}. A room: {id, k, nm, w (net, null: it
//  shares what is left), hc ceiling over the slab, cl, rf raised floor in mm, wy
//  the way onto it, fr, dr:[{at, w, st, ou, ac}], nx what leads to the next room,
//  and what it is fitted with}. In the drawing a room keeps `use` (dc, pw …) and
//  `fo`, what it was fitted out with, so that it can be done again.
//
//  Lengths of a spec are metres, sizes of equipment millimetres. No size of a
//  maker stands here: those of batteries and modular data centres name their
//  source where they are (DW_MODEL.pw_batt below, 147).
// ════════════════════════════════════════════════════════════════════════════

// ── The battery cabinet ─────────────────────────────────────────────────────
// Sizes from the makers' own sheets, named in CHANGELOG (v380). kg: empty where the sheet says so (e:1)
Object.assign(DW_KINDS, {
  pw_batt:{sys:"dc", lb:"Battery cabinet / rack", pre:"BAT", lay:"E-POWR-EQPM",
    g:[_dwR(-1, -0.62, 1, 0.62, 1), ["l", -0.55, -0.38, -0.55, 0.38], ["l", -0.3, -0.2, -0.3, 0.2], ["l", 0.05, -0.38, 0.05, 0.38], ["l", 0.3, -0.2, 0.3, 0.2], ["l", -0.9, 0, -0.55, 0], ["l", -0.3, 0, 0.05, 0], ["l", 0.3, 0, 0.9, 0]]}
});
DW_MODEL.pw_batt = {st:"batt", def:"vc8", clr:[1000, 0, 0], ops:[
  {id:"vc8",  lb:"Cabinet 800 × 900 (Vertiv)",             W:800,  D:900,  H:2000},
  {id:"hc6",  lb:"Cabinet 600 × 1100 (Huawei)",            W:600,  D:1100, H:2000},
  {id:"lg8",  lb:"Cabinet 800 × 900 (Legrand)",            W:800,  D:900,  H:1900, kg:253, e:1},
  {id:"lg12", lb:"Cabinet 1200 × 900 (Legrand)",           W:1200, D:900,  H:1900, kg:333, e:1},
  {id:"lg14", lb:"Cabinet 1400 × 900 (Legrand)",           W:1400, D:900,  H:1900, kg:385, e:1},
  {id:"li",   lb:"Lithium-ion, 512 V 80 Ah (Huawei SmartLi)", W:600, D:850, H:2000, kg:800, kwh:40.96, li:1},
  {id:"rk",   lb:"Open rack (Vertiv NetSure)",             W:645,  D:572,  H:2134, kg:227, e:1, rack:1}]};
const DW_BT = {vrla:"Lead-acid, sealed (VRLA)", vent:"Lead-acid, vented", nicd:"Nickel-cadmium", li:"Lithium-ion"};
// What is known of a battery: {kwh its energy, how: where that comes from, kg its weight with the blocks when they were typed}
function dwBtOf(it){
  const p = it.p || {}, S = dwMdSize(it), o = S && S.o || {}, n = Math.max(0, Number(p.bn) || 0), v = Number(p.bv) > 0 ? Number(p.bv) : 12, ah = Number(p.ah) || 0, own = n * v * ah / 1000, li = p.bt ? p.bt === "li" : !!o.li;
  return {t:DW_BT[p.bt] ? p.bt : li ? "li" : "vrla", li, n, v, ah, kwh:own > 0 ? dwRound(own, 2) : o.kwh || 0, how:own > 0 ? "typed" : o.kwh ? "maker" : "", kg:n > 0 && Number(p.bkg) > 0 && !o.li ? dwRound((S && S.kg || 0) + n * Number(p.bkg), 0) : S && S.kg || 0, e:!!o.e && !(n > 0 && Number(p.bkg) > 0), min:Number(p.bm) || 0};
}
{ const f0 = dwMepCanFeed; dwMepCanFeed = function(it){ return it && it.k === "pw_batt" ? false : f0(it); }; }
{ const md0 = dwMdHTML; dwMdHTML = function(it){
  const h = md0(it); if(!it || it.k !== "pw_batt") return h;
  const p = it.p || {}, B = dwBtOf(it), ups = (_dwE && _dwE.d.items || []).filter(x => x.k === "dc_ups" || x.k === "net_ups").map(x => [x.id, x.tag || "UPS"]);
  return h + `<div class="dw-sec"><div class="dw-sh">Battery</div><div class="dw-grid2">
    ${_dwFld("Kind", _dwSel("p.bt", B.t, Object.keys(DW_BT).map(k => [k, DW_BT[k]]), true))}${_dwFld("Serves the UPS", _dwSel("p.bu", p.bu || "", [["", "— not chosen"]].concat(ups), true))}
    ${_dwFld("Blocks in it", _dwInp("p.bn", p.bn, "number", `placeholder="0"`))}${_dwFld("Volts a block", _dwInp("p.bv", p.bv, "number", `placeholder="12"`))}
    ${_dwFld("Capacity (Ah)", _dwInp("p.ah", p.ah, "number"))}${_dwFld("Weight of a block (kg)", _dwInp("p.bkg", p.bkg, "number"))}
    ${_dwFld("Backup time (minutes)", _dwInp("p.bm", p.bm, "number"))}</div>
    <div class="dw-note">${B.kwh ? `${dwRound(B.kwh, 1)} kWh ${B.how === "maker" ? "by its maker's sheet" : "from what was typed"}. ` : ""}${B.kg ? `${Math.round(B.kg)} kg${B.e ? " empty, without the blocks" : ""}. ` : ""}The backup time comes from the maker's discharge table: type it here.</div></div>`;
}; }

// ── Kinds of room ───────────────────────────────────────────────────────────
// lb name · w width it starts with · hc ceiling · cl false ceiling · rf raised floor · dr its doors · win windows · fx furniture of 68 · s: it can have a share of what is left
const SP_K = {
  dc:  {lb:"Data centre",       ic:"\u{1F5C4}", c:"#DCEBFA", w:7.2, hc:3.4, cl:"tile", rf:300, wt:"int", fr:"120", d:"Racks, cooling, raised floor, gas"},
  pw:  {lb:"Power room",        ic:"⚡", c:"#FFF1CC", w:5.0, hc:3.6, cl:"", rf:0, wt:"int", fr:"120", d:"Main boards, UPS, batteries, gas cylinders"},
  bat: {lb:"Battery room",      ic:"\u{1F50B}", c:"#FFF1CC", w:3.6, hc:3.6, cl:"", rf:0, wt:"int", fr:"120", d:"Batteries on their own"},
  gas: {lb:"Gas cylinder room", ic:"\u{1F9EF}", c:"#FBE2DA", w:2.8, hc:3.6, cl:"", rf:0, wt:"int", fr:"60", d:"The cylinders of every room with gas"},
  mmr: {lb:"Telecom room (MMR)", ic:"\u{1F310}", c:"#FADDE8", w:3.6, hc:3.4, cl:"tile", rf:0, wt:"int", fr:"60", d:"The lines of the providers and the main racks"},
  noc: {lb:"Control room (NOC)", ic:"\u{1F5A5}", c:"#FADDE8", w:6.0, hc:3.0, cl:"tile", rf:0, win:[1.8, 1.6, 0.9], fx:"noc"},
  gen: {lb:"Generator room",    ic:"⚙️", c:"#FFF1CC", w:6.0, hc:3.9, cl:"", rf:0, wt:"int", fr:"120", d:"One generator for each source"},
  tx:  {lb:"Transformer room",  ic:"\u{1F50C}", c:"#FFF1CC", w:5.6, hc:3.9, cl:"", rf:0, wt:"int", fr:"120", d:"One transformer for each source"},
  sec: {lb:"Security room",     ic:"\u{1F6E1}", c:"#FADDE8", w:3.0, hc:3.0, cl:"tile", rf:0, win:[1.2, 1.2, 1.1], fx:"noc"},
  lob: {lb:"Entrance lobby",    ic:"\u{1F6AA}", c:"#DFF2E1", w:4.0, hc:3.4, cl:"gyp", rf:0, fx:"lob"},
  off: {lb:"Office",            ic:"\u{1FA91}", c:"#DCEBFA", w:3.6, hc:3.0, cl:"tile", rf:0, win:[1.8, 1.6, 0.9], fx:"off"},
  meet:{lb:"Meeting room",      ic:"\u{1F465}", c:"#E6E0F5", w:4.8, hc:3.0, cl:"gyp", rf:0, win:[2.1, 1.6, 0.9], fx:"meet"},
  sto: {lb:"Store / staging",   ic:"\u{1F4E6}", c:"#EAF3D9", w:3.6, hc:3.6, cl:"", rf:0, wt:"int", fx:"sto"},
  wc:  {lb:"WC",                ic:"\u{1F6BB}", c:"#D6F1F4", w:2.2, hc:2.8, cl:"gyp", rf:0, win:[0.6, 0.6, 1.9], fx:"wcm", wt:"int"},
  oth: {lb:"Other room",        ic:"◻️", c:"#EDEFF2", w:3.6, hc:3.0, cl:"", rf:0}
};
const SP_K_ORDER = ["dc", "pw", "bat", "gas", "mmr", "noc", "gen", "tx", "sec", "lob", "off", "meet", "sto", "wc", "oth"];
// What a door can be: [style, widths]
const SP_DR = {dc:["double", 1.6], pw:["double", 1.8], gen:["double", 2.4], tx:["double", 2.4], bat:["single", 1.2], gas:["single", 1.0], mmr:["single", 1.2], lob:["slide", 1.8], sto:["double", 1.6], wc:["single", 0.8]};
const SP_WY = {r7:"Ramp, 8°", r8:"Ramp 1 : 8", r12:"Ramp 1 : 12", steps:"Steps", none:"Level with the floor outside"};
const SP_NX = {"":"A closed wall", cab:"Opening for cables, sealed", win:"Fixed window", door:"Door", open:"Open passage"};
const SP_WALLS = {ext:["ext", "stone", "conc", "sand"], wi:["int", "conc", "part", "sand", "stone"]};
const SP_SRC = [["Source A", "#C62828"], ["Source B", "#1565C0"], ["Source C", "#2E7D32"], ["Source D", "#6A1B9A"], ["Source E", "#EF6C00"], ["Source F", "#00838F"]];
const SP_UP = {off:"Offices", tel:"Telecom", bank:"Bank", hosp:"Hospital", apt:"Apartments", shell:"Empty floors"};
const _spId = p => p + Math.random().toString(36).slice(2, 7);
const _spR = v => Math.round(v * 1000) / 1000;
const _spN = (v, def, lo, hi) => { const n = v === "" || v == null ? NaN : Number(v); return Math.max(lo, Math.min(hi, isFinite(n) ? n : def)); };

// A room of a kind as it starts
function spRoom(k, o){
  const K = SP_K[k] ? k : "oth", T = SP_K[K], D = SP_DR[K] || ["single", 1.0], r = {id:_spId("s"), k:K, nm:"", w:null, hc:T.hc, cl:T.cl, rf:T.rf, fr:T.fr || "", dr:[{at:"", w:D[1], st:D[0], ou:/^(dc|pw|bat|gas|gen|tx|mmr)$/.test(K) ? 1 : 0, ac:/^(dc|pw|mmr|noc|sec)$/.test(K) ? 1 : 0}]};
  if(K === "dc") Object.assign(r, {wy:"r7", rk:1, rw:600, rd:1200, ru:42, drf:"mesh", drr:"mesh", kw:5, rows:0, per:0, dir:"", cold:1.2, hot:1.0, cont:"cold", cool:"row", cu:"", n1:1, nc:0, net:1, f1:{s:0, p:""}, f2:{s:1, p:""}, rpp:"pw", gas:"hfc227", gz:"", lit:1, tray:1, cam:1, env:1});
  if(K === "pw") Object.assign(r, {src:null, ups:0, bat:1, bz:"vc8", tray:1, lit:1, cam:1, gas:""});
  if(K === "bat") Object.assign(r, {bz:"vc8", lit:1});
  if(K === "mmr") Object.assign(r, {rk:1, rw:800, rd:1000, ru:42, drf:"mesh", drr:"mesh", kw:2, rows:1, per:3, dir:"", cold:1.2, hot:0.9, cont:"", cool:"", net:3, f1:{s:0, p:""}, f2:{s:1, p:""}, lit:1, cam:1, gas:""});
  if(/^(gen|tx|gas|noc|sec|lob|off|meet|sto|wc|oth)$/.test(K)) r.lit = 1;
  return Object.assign(r, o || {});
}
// The order of rooms for so many data centres and power rooms: a power room between two data centres first, then in the other gaps, then at the ends
function spOrder(nd, np){
  const g = new Array(nd + 1).fill(0), prime = [], inn = [], ends = nd ? [nd, 0] : [0]; for(let i = 1; i < nd; i++) (i % 2 ? prime : inn).push(i);
  let left = np; const go = L => { for(const i of L){ if(!left) return; g[i]++; left--; } }; go(prime); go(inn); if(nd === 1 || !prime.length) go(ends); else { go(prime); go(ends); } while(left) go(prime.length ? prime.concat(ends) : ends);
  const O = []; for(let i = 0; i <= nd; i++){ for(let k = 0; k < g[i]; k++) O.push("pw"); if(i < nd) O.push("dc"); } return O;
}
function spAll(sp){ return (sp && sp.rows || []).flatMap(q => q.R || []); }
function spName(sp, r){ if(r.nm) return r.nm; const L = spAll(sp).filter(q => q.k === r.k); return SP_K[r.k].lb + (L.length > 1 ? " " + (L.indexOf(r) + 1) : ""); }
function spNew(nd, np, rest){
  const sp = Object.assign({rows:[{D:null, R:spOrder(nd, np).map(k => spRoom(k))}], cor:{on:0, w:1.8}, ext:{ty:"ext", t:0.25}, wi:{ty:"int", t:0.2}, src:[0, 1].map(i => ({id:"s" + "ab"[i], nm:SP_SRC[i][0], c:SP_SRC[i][1]})), up:"off"}, rest || {}); return spNorm(sp);
}
// How many data centres and power rooms are asked for: rooms that are there stay as they were set, the new ones take their place among them
function spCount(sp, nd, np){
  const L = sp.rows[0].R, own = {dc:L.filter(r => r.k === "dc"), pw:L.filter(r => r.k === "pw")}, more = {dc:sp.rows.slice(1).flatMap(q => q.R).filter(r => r.k === "dc").length, pw:sp.rows.slice(1).flatMap(q => q.R).filter(r => r.k === "pw").length}, a = Math.max(0, nd - more.dc), b = Math.max(0, np - more.pw);
  const make = (k, n) => { const Q = own[k].slice(0, n), last = Q[Q.length - 1]; while(Q.length < n) Q.push(last ? Object.assign(JSON.parse(JSON.stringify(last)), {id:_spId("s"), nm:""}) : spRoom(k)); return Q; }, D = make("dc", a), P = make("pw", b);
  if(own.dc.length === a && own.pw.length === b) return sp; const oth = L.filter(r => r.k !== "dc" && r.k !== "pw"); sp.rows[0].R = spOrder(a, b).map(k => (k === "dc" ? D : P).shift()).concat(oth); return spNorm(sp);
}
// Every field within what can be built, and what one does not say filled in
function spNorm(sp){
  if(!sp || !Array.isArray(sp.rows) || !sp.rows.length) return spNew(2, 1); sp.rows = sp.rows.slice(0, 2).map(q => ({D:q.D == null || q.D === "" ? null : _spN(q.D, 7, 2.4, 40), R:(q.R || []).filter(r => r && SP_K[r.k]).slice(0, 24)})); if(!sp.rows[0].R.length) sp.rows[0].R.push(spRoom("dc"));
  sp.cor = Object.assign({on:0, w:1.8}, sp.cor); sp.cor.w = _spN(sp.cor.w, 1.8, 1.1, 5); if(sp.rows.length > 1) sp.cor.on = 1;
  ["ext", "wi"].forEach(k => { const q = sp[k] || {}, ty = SP_WALLS[k].includes(q.ty) ? q.ty : SP_WALLS[k][0]; sp[k] = {ty, t:_spN(q.t, DW_WALL[ty].t, 0.05, 0.6)}; });
  sp.src = (Array.isArray(sp.src) && sp.src.length ? sp.src : SP_SRC.slice(0, 2).map(q => ({nm:q[0], c:q[1]}))).slice(0, 6).map((q, i) => ({id:q.id || "s" + "abcdef"[i], nm:String(q.nm || SP_SRC[i][0]).slice(0, 30), c:/^#[0-9A-Fa-f]{6}$/.test(q.c || "") ? q.c : SP_SRC[i][1]})); if(!SP_UP[sp.up]) sp.up = "off";
  const A = spAll(sp), ids = new Set(), nS = sp.src.length, pws = A.filter(r => r.k === "pw");
  A.forEach(r => {
    if(!r.id || ids.has(r.id)) r.id = _spId("s"); ids.add(r.id); if(r.w != null && r.w !== "") r.w = _spN(r.w, SP_K[r.k].w, 1.0, 60); else r.w = null; r.hc = _spN(r.hc, SP_K[r.k].hc, 2.0, 12); r.rf = _spN(r.rf, 0, 0, 2000); if(!Array.isArray(r.dr)) r.dr = [];
    ["f1", "f2"].forEach(f => { const q = r[f]; if(!q) return; if(q.s != null && q.s !== "" && !(Number(q.s) < nS)) q.s = f === "f1" ? 0 : nS > 1 ? 1 : ""; if(q.p && !pws.some(x => x.id === q.p)) q.p = ""; }); if(r.src) { r.src = r.src.filter(i => i < nS); if(!r.src.length) r.src = null; } if(r.gz && r.gz !== "in" && !ids.has(r.gz) && !A.some(q => q.id === r.gz)) r.gz = "";
  });
  return sp;
}
// The sources a power room holds: those that were chosen, else all of them, or one each where there are as many power rooms as sources
function spSrcOf(sp, r){ if(r.src && r.src.length) return r.src.slice(); const P = spAll(sp).filter(q => q.k === "pw"), n = sp.src.length; if(P.length < 2 || P.length < n) return sp.src.map((_, i) => i); return [P.indexOf(r) % n]; }
// The power room a feed comes from: the one that was chosen, else the nearest that holds the source
function spPwOf(sp, r, f){
  const q = r[f]; if(!q || q.s === "" || q.s == null) return null; const s = Number(q.s), P = spAll(sp).filter(x => x.k === "pw"), own = q.p && P.find(x => x.id === q.p); if(own) return {s, r:own};
  const at = x => { for(let i = 0; i < sp.rows.length; i++){ const j = sp.rows[i].R.indexOf(x); if(j >= 0) return [i, j]; } return [0, 0]; }, a = at(r), L = P.filter(x => spSrcOf(sp, x).includes(s)).sort((x, y) => { const p = at(x), z = at(y); return Math.abs(p[1] - a[1]) + Math.abs(p[0] - a[0]) * 2 - Math.abs(z[1] - a[1]) - Math.abs(z[0] - a[0]) * 2; }); return L.length ? {s, r:L[0]} : null;
}

// ── The sizes of the building ───────────────────────────────────────────────
// From the options of a ready-made plan: the net width of every room and what the building comes to. L and W were typed: rooms with no width of their own share what is left
function spOpts(R, x){
  const sp = R.sp = spNorm(x.sp ? JSON.parse(JSON.stringify(x.sp)) : null), te = sp.ext.t, ti = sp.wi.t; R.nb = 0; if(R.nf > 1){ sp.cor.on = 1; if(sp.rows.length < 2) sp.rows.push({D:null, R:[]}); }
  const typed = v => v != null && v !== "" && Number(v) > 0, sum = (q, ex) => 2 * te + q.R.reduce((s, r) => s + (r.w || (ex ? 0 : SP_K[r.k].w)), 0) + Math.max(0, q.R.length - 1) * ti;
  // the stairs, the lifts and the riser of the floors above stand at the right end of the back row, a second stair at its left end
  let core = 0; const stair = L => { if(R.nf < 2) return 0; const nS = R.stairs > 0 ? Math.min(2, R.stairs) : L < 20 ? 1 : 2, nL = R.lifts >= 0 ? R.lifts : R.nf < 3 ? 0 : L < 30 ? 1 : 2; R.stairs = nS; R.lifts = nL; return nS * 2.9 + nL * 2.3 + 1.6 + (L * 12 < 260 ? 2.2 : 5.2); };
  let L = 0; for(let i = 0; i < 4; i++){ core = stair(L || sum(sp.rows[0])); L = Math.max(...sp.rows.map((q, k) => sum(q) + (k ? core : 0))); } if(typed(x.L)) L = Math.max(4, Math.min(300, Number(x.L)));
  sp.rows.forEach((q, k) => { const fix = sum(q, 1) + (k ? core : 0), A = q.R.filter(r => !r.w), free = L - fix, want = A.reduce((s, r) => s + SP_K[r.k].w, 0); A.forEach(r => { r._w = Math.max(1.5, free * SP_K[r.k].w / want); }); q.R.forEach(r => { if(r.w) r._w = r.w; }); });
  L = Math.max(4, ...sp.rows.map((q, k) => 2 * te + q.R.reduce((s, r) => s + r._w, 0) + Math.max(0, q.R.length - 1) * ti + (k ? core : 0)));
  const cor = sp.cor.on ? sp.cor.w + ti * 0 : 0, two = sp.rows.length > 1, auto = [7.0, R.nf > 1 ? 6.4 : 6.0], net = W => W - 2 * te - (cor ? cor + (two ? ti : ti / 2) : 0); let D = sp.rows.map((q, i) => q.D || auto[i]);
  if(typed(x.W)){ const free = net(Math.max(3, Math.min(200, Number(x.W)))) - sp.rows.reduce((s, q) => s + (q.D || 0), 0), n = sp.rows.filter(q => !q.D).length, w = sp.rows.reduce((s, q, i) => s + (q.D ? 0 : auto[i]), 0); if(n) D = sp.rows.map((q, i) => q.D || Math.max(2.4, free * auto[i] / w)); }
  sp.rows.forEach((q, i) => { q._D = _spR(D[i]); }); R.L = _tpC(L); R.W = _tpC(2 * te + D.reduce((s, v) => s + v, 0) + (cor ? cor + (two ? ti : ti / 2) : 0)); R.cw = sp.cor.w; R.sp = sp; return R;
}
// The strips, the corridor and the lines of the columns of a suite: what _tpCtx (68) keeps of a building
function spStrips(c){
  const sp = c.o.sp, ti = sp.wi.t, a = c.v0, D0 = sp.rows[0]._D; c.sp = sp;
  if(sp.cor.on){ const b = _tpR(a + c.tx / 2 + D0 + ti / 2), e = sp.rows.length > 1 ? _tpR(c.v1 - c.tx / 2 - sp.rows[1]._D - ti / 2) : c.v1; c.strips.push({v0:a, v1:b, ci:0, s:1, ext:1, front:1}); c.cors.push([b, e]); if(sp.rows.length > 1) c.strips.push({v0:e, v1:c.v1, ci:0, s:-1, ext:1, back:1}); else c.one = 1; }
  else { c.strips.push({v0:a, v1:c.v1, ci:0, s:1, ext:1, front:1}); c.one = 1; }
  // walls between rooms, on their middle lines
  c.spU = sp.rows.map(q => { let u = c.u0 + c.tx / 2; const L = [c.u0]; q.R.forEach((r, i) => { u += r._w; L.push(_tpR(u + ti / 2)); u += ti; }); return L; });
  if(sp.rows[0].R.length) c.spU[0][c.spU[0].length - 1] = c.u1;
  const g = [c.u0]; c.spU[0].slice(1, -1).forEach(u => { if(u - g[g.length - 1] >= 3 && c.u1 - u >= 3) g.push(u); }); g.push(c.u1); c.gu = g.flatMap((u, i) => { if(!i) return [u]; const p = g[i - 1], n = Math.max(1, Math.round((u - p) / Math.max(c.o.bay, 5))); return Array.from({length:n}, (_, k) => _tpR(p + (u - p) * (k + 1) / n)); });
}
// The rooms of the ground floor as rectangles
function spRects(c, f){
  const sp = c.sp, R = [], add = (u0, u1, v0, v1, r) => { R.push(Object.assign({u0:_tpR(u0), u1:_tpR(u1), v0:_tpR(v0), v1:_tpR(v1)}, r)); };
  c.cors.forEach(q => add(c.u0, c.u1, q[0], q[1], {n:"Corridor", k:"cor", g:"cor"}));
  sp.rows.forEach((q, k) => {
    const s = c.strips[k], U = c.spU[k], busy = k ? c.core.filter(x => x.si === k).map(x => [x.u0, x.u1]) : []; if(!s) return;
    // the back row: its rooms fill what the stairs and lifts leave
    let L = q.R.map((r, i) => [U[i], U[i + 1], r]); if(k && busy.length){ const a = Math.max(c.u0, ...busy.filter(b => b[0] < c.u0 + 0.05).map(b => b[1])), b = Math.min(c.u1, ...busy.filter(z => z[0] > a + 0.05).map(z => z[0])), W = b - a, tot = q.R.reduce((n, r) => n + r._w, 0) || 1; let u = a; L = q.R.map((r, i) => { const e = i === q.R.length - 1 ? b : _tpR(u + W * r._w / tot), z = [u, e, r]; u = e; return z; }); if(!q.R.length && W > 0.8) add(a, b, s.v0, s.v1, {n:"Store", k:"sto"}); }
    L.forEach(([a, b, r], i) => {
      const T = SP_K[r.k], KK = {c:T.c, cl:r.cl || "", wt:T.wt, fr:r.fr || "", win:r.win === 0 ? null : r.win && !T.win ? [1.5, 1.4, 1.1] : T.win, fx:T.fx, noC:r.k === "dc" || r.k === "pw" ? 1 : 0}, cor = sp.cor.on ? k ? "f" : "b" : "", out = k ? "b" : "f";
      const drs = r.dr.map(q => Object.assign({}, q, {at:q.at === "out" ? out : q.at === "back" ? (cor || (k ? "f" : "b")) : q.at || cor || out})), prev = L[i - 1] && L[i - 1][2], nx = i < L.length - 1 ? spNx(sp, r, L[i + 1][2]) : "";
      add(a, b, s.v0, s.v1, {n:spName(sp, r), k:"sp_" + r.k, KK, sk:r.id, use:r.k, hc:r.hc, cl:r.cl || "", drs, spn:nx, spr:r, ext:0, nofx:/^(dc|pw|bat|gas|mmr|gen|tx|oth)$/.test(r.k) ? 1 : 0, prev:prev ? prev.id : ""});
    });
  });
  c.core.forEach(q => { if(sp.rows.length > 1 || c.tot > 1) add(q.u0, q.u1, q.v0, q.v1, Object.assign({}, q)); });
  return R;
}
// What leads from a room to the next one: what was chosen, else an opening for cables beside a power room
function spNx(sp, r, n){ if(r.nx != null) return r.nx; const P = /^(pw|bat)$/, D = /^(dc|mmr|pw|bat)$/; return n && (P.test(r.k) && D.test(n.k) || P.test(n.k) && D.test(r.k)) ? "cab" : ""; }
function spWall(c, P, q, hOf){
  const sp = c.sp, h = Math.max(hOf(P), q ? hOf(q) : 0); if(!q) return P.sk || P.k === "cor" ? {ty:sp.ext.ty, t:sp.ext.t, h, ext:1} : null; if(!P.sk && !q.sk) return null;
  if(P.K.stair || P.K.lift || P.K.void || q.K.stair || q.K.lift || q.K.void) return null; return {ty:sp.wi.ty, t:sp.wi.t, h};
}
function spDoors(r, E, oth, putDoor, opens, book){
  const b = r.rc[0], at = {f:e => e.hor && Math.abs(e.p - b.y0) < 0.01, b:e => e.hor && Math.abs(e.p - b.y1) < 0.01, l:e => !e.hor && Math.abs(e.p - b.x0) < 0.01, r:e => !e.hor && Math.abs(e.p - b.x1) < 0.01}, len = e => e.b - e.a, side = k => E.filter(at[k] || at.f).sort((p, q) => len(q) - len(p));
  r.drs.forEach((q, i) => {
    const e = side(q.at)[0]; if(!e) return; const n = r.drs.filter(z => z.at === q.at).length, k = r.drs.slice(0, i).filter(z => z.at === q.at).length, pos = q.pos != null && q.pos !== "" ? Number(q.pos) : n > 1 ? (k + 0.5) / n : 0.5, into = q.ou ? oth(e, r) : r, w = Number(q.w) || 1.0, op = {fr:oth(e, r) || r.KK.fr ? r.KK.fr : "", at:pos};
    const d = putDoor(e, w, q.st || "single", into, 0, op) || putDoor(e, Math.min(1.0, w), "single", into, 0, op) || putDoor(e, 0.8, "single", into, 0, op); if(d){ r.doors++; if(q.ac) d.ac = q.ac; }
  });
  if(r.spn){ const e = side("r").find(x => oth(x, r) && oth(x, r).sk); if(e){
    const l = len(e); if(r.spn === "door" || r.spn === "open") putDoor(e, r.spn === "open" ? 1.8 : 1.2, r.spn === "open" ? "open" : "single", r, 0, {at:0.5, fr:r.spn === "door" ? r.KK.fr : ""});
    else if(r.spn === "win"){ const w = Math.min(2.4, l - 1.2); if(w > 0.5){ const c = (e.a + e.b) / 2; opens.push({w:e.w, c:_tpR(c), k:"win", st:"fixed", wd:_tpC(w), ht:1.2, sill:1.0}); book(e, c - w / 2, c + w / 2); } }
    else { const w = Math.min(1.2, l - 0.8), g = spCabZ(r.spr); if(w > 0.3){ const c = e.a + l * 0.5; opens.push({w:e.w, c:_tpR(c), k:"win", st:"cable", wd:_tpC(w), ht:0.4, sill:g}); book(e, c - w / 2, c + w / 2); } }
  } }
}
function spCabZ(r){ const h = Math.max(2.3, Math.min(r.hc - 0.6, 2.75 + (r.rf || 0) / 1000)); return _tpC(h); }
// The other floors of such a building: those of an office, a bank … on the same strips
function spUpper(c){ if(c._up) return c._up; const k = c.sp.up, T = Object.assign({}, DW_TPL[k] || DW_TPL.off); return c._up = Object.assign({}, c, {T, o:Object.assign({}, c.o, {ty:k, park:false}), sp:null}); }
{ const a0 = _tpFloorRects; _tpFloorRects = function(c, f){ return c.sp && f.i === 0 ? (f.base = null, spRects(c, f)) : a0(c, f); };
  const p0 = _tpPlan; _tpPlan = function(c, f){ return p0(c.sp && f.i !== 0 ? spUpper(c) : c, f); }; }

// ════════════════════════════════════════════════════════════════════════════
//  WHAT STANDS IN A ROOM
// ════════════════════════════════════════════════════════════════════════════
// The largest upright rectangle in a room, in metres: a room is mostly one already
function spRect(poly, u){
  const X = [], Y = []; for(let i = 0; i < poly.length; i += 2){ X.push(poly[i] / u); Y.push(poly[i + 1] / u); } const uq = L => [...new Set(L.map(v => Math.round(v * 200) / 200))].sort((a, b) => a - b), x = uq(X), y = uq(Y); if(x.length < 2 || y.length < 2) return null;
  if(x.length === 2 && y.length === 2) return [Math.min(...X), Math.min(...Y), Math.max(...X), Math.max(...Y)]; if(x.length > 40 || y.length > 40){ const f = L => L.filter((_, i) => i % Math.ceil(L.length / 40) === 0); X.length = 0; x.splice(0, x.length, ...f(x)); y.splice(0, y.length, ...f(y)); }
  const nx = x.length - 1, ny = y.length - 1, In = (i, j) => _dwInPoly((x[i] + x[i + 1]) / 2 * u, (y[j] + y[j + 1]) / 2 * u, poly), G = Array.from({length:nx}, (_, i) => Array.from({length:ny}, (_, j) => In(i, j))); let best = null;
  for(let i = 0; i < nx; i++) for(let j = 0; j < ny; j++){ if(!G[i][j]) continue; let m = ny; for(let k = i; k < nx && G[k][j]; k++){ let q = j; while(q < m && G[k][q]) q++; m = q; const w = x[k + 1] - x[i], h = y[m] - y[j], s = w * h * Math.min(1, Math.min(w, h) / 2.4); if(!best || s > best.s) best = {s, r:[x[i], y[j], x[k + 1], y[m]]}; } }
  return best && best.r;
}
// A room as it is drawn: {r, R its rectangle in metres, w, h, u, doors:[{o, side, c, W, inw, x, y, nx, ny}], obs:[[x0, y0, x1, y1]] what must stay free or is taken, cols}
function spGeo(d, room, poly){
  const u = dwUpm(d) || 1; if(!poly){ const q = dwRoomInfo(d).get(room.id); poly = q && q.poly; } if(!poly) return null; const R = spRect(poly, u); if(!R || R[2] - R[0] < 1 || R[3] - R[1] < 1) return null;
  const G = {r:room, poly, R, w:R[2] - R[0], h:R[3] - R[1], u, doors:[], obs:[], cols:[], area:_dwArea(poly) / (u * u)}, m = dwArchModel(d), near = 0.75;
  m.O.forEach(oi => {
    const o = oi.o, r = oi.r, P = _dwaPt(r, (oi.s0 + oi.s1) / 2, (r.L - r.R) / 2), x = P[0] / u, y = P[1] / u, ver = Math.abs(r.dir[0]) < 0.3, hor = Math.abs(r.dir[1]) < 0.3; if(!ver && !hor) return;
    const s = ver && y > R[1] - 0.05 && y < R[3] + 0.05 ? Math.abs(x - R[0]) < near ? "w" : Math.abs(x - R[2]) < near ? "e" : "" : hor && x > R[0] - 0.05 && x < R[2] + 0.05 ? Math.abs(y - R[1]) < near ? "s" : Math.abs(y - R[3]) < near ? "n" : "" : ""; if(!s) return;
    const N = {w:[1, 0], e:[-1, 0], s:[0, 1], n:[0, -1]}[s], W = (oi.s1 - oi.s0) / u, face = {w:R[0], e:R[2], s:R[1], n:R[3]}[s], q = {o, side:s, c:ver ? y : x, W, x:ver ? face : x, y:ver ? y : face, nx:N[0], ny:N[1], inw:(r.nrm[0] * N[0] + r.nrm[1] * N[1]) * (Number(o.sw) === -1 ? -1 : 1) > 0};
    if(o.k === "win"){ if(Number(o.sill) < 1.9 && o.st !== "cable") G.obs.push(_spBox(q, W / 2, 0.05, 1)); (G.wins = G.wins || []).push(q); return; }
    G.doors.push(q); const leaf = o.st === "single" ? W : o.st === "double" ? W / 2 : 0.5; G.obs.push(_spBox(q, W / 2 + 0.08, Math.max(1.0, q.inw ? leaf + 0.15 : 0)));
  });
  (d.cols || []).forEach(c => { const x = c.x / u, y = c.y / u, w = (Number(c.w) || 0.4) / 2, l = (Number(c.dp) || Number(c.w) || 0.4) / 2, a = Math.abs((Number(c.a) || 0) % 180) === 90, q = [x - (a ? l : w) - 0.03, y - (a ? w : l) - 0.03, x + (a ? l : w) + 0.03, y + (a ? w : l) + 0.03]; if(q[2] > R[0] && q[0] < R[2] && q[3] > R[1] && q[1] < R[3]) G.cols.push(q); });
  // what stands there already
  (d.items || []).forEach(it => { const F = _spFoot(it, d); if(F && F[2] > R[0] && F[0] < R[2] && F[3] > R[1] && F[1] < R[3]) G.obs.push(F); });
  G.doors.sort((a, b) => b.W - a.W); return G;
}
function _spBox(q, hw, dp, o){ const a = [q.x - q.ny * hw, q.y - q.nx * hw], b = [q.x + q.ny * hw + q.nx * dp, q.y + q.nx * hw + q.ny * dp]; return [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[0], b[0]), Math.max(a[1], b[1])]; }
function _spFoot(it, d){ const u = dwUpm(d) || 1, K = dwKind(it.k) || {}; let w, l; if(K.rack){ const p = it.p || {}; l = (Number(p.d) || 1000) / 1000; w = (Number(p.w) || 600) / 1000; } else { const F = typeof dwMdFoot === "function" ? dwMdFoot(it, d) : null; if(!F || F.S.wall) return null; l = F.hd * 2 / u; w = F.hw * 2 / u; }
  const a = (Number(it.a) || 0) * Math.PI / 180, c = Math.abs(Math.cos(a)), s = Math.abs(Math.sin(a)), x = it.x / u, y = it.y / u, X = (l * c + w * s) / 2, Y = (l * s + w * c) / 2; return [x - X, y - Y, x + X, y + Y]; }
const _spHit = (a, b, m) => a[0] < b[2] + (m || 0) - 1e-6 && a[2] > b[0] - (m || 0) + 1e-6 && a[1] < b[3] + (m || 0) - 1e-6 && a[3] > b[1] - (m || 0) + 1e-6;

// ── Rows of racks ───────────────────────────────────────────────────────────
// S as in spRoom. The way with the most racks is taken unless the number of rows or their direction was typed: {racks:[{x, y, a, row, i}], cools, cold:[rect], hot:[rect], rows, kw, need, ask}
function spRackPlan(G, S){
  const rw = (Number(S.rw) || 600) / 1000, rd = (Number(S.rd) || 1200) / 1000, cold = _spN(S.cold, 1.2, 0.6, 4), hot = _spN(S.hot, 1.0, 0.5, 4), kw = _spN(S.kw, 0, 0, 200), C = DW_MODEL.dc_crac.ops, inrow = S.cool === "row", cu = C.find(o => o.id === S.cu && !!o.row === inrow) || C.find(o => o.id === (inrow ? "ir300" : "pm1750")), cw = cu.W / 1000, out = [];
  const dirs = S.dir === "x" || S.dir === "y" ? [S.dir] : ["y", "x"], ends = 0.95;
  dirs.forEach(dir => {
    const B = dir === "y" ? G.w : G.h, L = dir === "y" ? G.h : G.w, T = q => dir === "y" ? [q[0] - G.R[0], q[1] - G.R[1], q[2] - G.R[0], q[3] - G.R[1]] : [q[1] - G.R[1], q[0] - G.R[0], q[3] - G.R[1], q[2] - G.R[0]], obs = G.obs.concat(G.ways || []).map(T), cols = G.cols.map(T);
    let need0 = 0, far = 0; const peri = S.cool === "room" ? cu : null, main = G.doors[0], mv = main && (dir === "y" ? main.side === "s" ? 0 : main.side === "n" ? L : null : main.side === "w" ? 0 : main.side === "e" ? L : null), end = mv != null && mv > L / 2 ? 0 : 1;      // the units along a wall stand at the end away from the door
    for(let nR = 1; nR <= 24; nR++){
      if(Number(S.rows) > 0 && nR !== Number(S.rows)) continue; const side = Math.max(hot, 0.8), odd = nR % 2, tot = side + nR * rd + Math.ceil((nR - 1) / 2) * cold + Math.floor((nR - 1) / 2) * hot + (odd ? cold : side); if(tot > B + 1e-6) break;
      const slack = B - tot, V = []; let v = side + slack / 2; for(let i = 0; i < nR; i++){ V.push({v0:v, v1:v + rd, s:i % 2 ? -1 : 1}); v += rd + (i % 2 ? hot : cold); }
      const groups = []; for(let i = 0; i < nR; i += 2) groups.push([V[i], V[i + 1]].filter(Boolean)); let lo0 = ends, hi0 = L - ends, pu = [];
      const base = kwT => peri ? Math.max(1, Number(S.nc) || Math.ceil(kwT / cu.kw - 1e-9) + (S.n1 !== 0 ? 1 : 0)) : 0;
      const run = (nc) => {      // one try with so many coolers in each row
        let lo = lo0, hi = hi0; if(peri){ const dz = cu.D / 1000 + 1.0; if(end) hi = L - dz; else lo = dz; }
        groups.forEach(g => { const a = g[0].v0 - 0.6, b = (g[1] || g[0]).v1 + (g[1] ? 0.6 : cold * 0.8); let F = [[lo, hi]]; obs.forEach(q => { if(q[2] > a && q[0] < b) F = F.flatMap(([p, r]) => q[3] <= p || q[1] >= r ? [[p, r]] : [[p, q[1] - 0.05], [q[3] + 0.05, r]]).filter(z => z[1] - z[0] > rw); }); F.sort((p, q) => q[1] - q[0] - p[1] + p[0]); g.f = F[0] || null; });
        let N = 0; groups.forEach(g => { g.n = g.f ? Math.max(0, Math.floor((g.f[1] - g.f[0] - nc * cw + 1e-6) / rw)) : 0; if(Number(S.per) > 0) g.n = Math.min(g.n, Number(S.per)); N += g.n * g.length; }); return N;
      };
      let nc = 0, N = run(0), need = 0; if(inrow && kw > 0 || inrow && Number(S.nc) > 0){ for(nc = 1; nc < 12; nc++){ N = run(nc); need = Number(S.nc) || Math.ceil(N * kw / cu.kw - 1e-9) + (S.n1 !== 0 ? 1 : 0); if(nc * nR >= need) break; } } else need = base(N * kw);
      if(!(N > 0)) continue; const P = {dir, nR, N, need, cu:S.cool ? cu : null, racks:[], cools:[], cold:[], hot:[], rows:[], lost:0}, XY = (a, l) => dir === "y" ? [G.R[0] + a, G.R[1] + l] : [G.R[0] + l, G.R[1] + a], box = (a0, l0, a1, l1) => { const p = XY(a0, l0), q = XY(a1, l1); return [Math.min(p[0], q[0]), Math.min(p[1], q[1]), Math.max(p[0], q[0]), Math.max(p[1], q[1])]; };
      let left = !inrow ? 0 : Number(S.nc) > 0 ? need : nc * nR; groups.forEach((g, gi) => {
        const n = g.n; if(!n) return; const nr = Math.max(0, nc), used = n * rw + nr * cw, l0 = g.f[0] + (g.f[1] - g.f[0] - used) / 2;
        g.forEach((q, k) => {
          let l = l0, j = 0; const row = P.rows.length, mid = (q.v0 + q.v1) / 2, a = dir === "y" ? (q.s > 0 ? 0 : 180) : (q.s > 0 ? 90 : 270); P.rows.push({v0:q.v0, v1:q.v1, a:l0, b:l0 + used, s:q.s, box:box(q.v0, l0, q.v1, l0 + used)});
          for(let i = 0; i <= n; i++){ while(j < nr && i === Math.round((j + 1) * n / (nr + 1))){ const z = XY(mid, l + cw / 2); if(left > 0){ P.cools.push({x:z[0], y:z[1], a, row}); left--; l += cw; } j++; } if(i === n) break; const b = [q.v0, l, q.v1, l + rw], z = XY(mid, l + rw / 2); if(cols.some(c => _spHit(b, c))) P.lost++; else P.racks.push({x:z[0], y:z[1], a, row, i}); l += rw; }
        });
        if(g[1]) P.cold.push(box(g[0].v1, l0, g[1].v0, l0 + used)); else P.cold.push(box(g[0].v1, l0, Math.min(B, g[0].v1 + cold), l0 + used));
        const nx = groups[gi + 1], hz = (a, b) => P.hot.push(box(Math.max(0, a), l0, Math.min(B, b), l0 + used)); if(!gi) hz(g[0].v0 - side, g[0].v0); if(g[1]) hz(g[1].v1, nx && nx.n ? nx[0].v0 : g[1].v1 + side);
      });
      if(peri){ const W = cu.W / 1000, D = cu.D / 1000, n = Math.min(need, Math.floor((B - 0.6) / (W + 0.3))), st = B / Math.max(1, n); for(let i = 0; i < n; i++){ const a = (i + 0.5) * st, l = end ? L - D / 2 - 0.05 : D / 2 + 0.05, z = XY(a, l), b = [a - W / 2, l - D / 2, a + W / 2, l + D / 2]; if(obs.some(q => _spHit(b, q)) || cols.some(q => _spHit(b, q))) continue; P.cools.push({x:z[0], y:z[1], a:dir === "y" ? (end ? 270 : 90) : (end ? 180 : 0), row:-1}); } }
      P.kw = P.racks.length * kw; P.ck = P.cools.length * (S.cool ? cu.kw : 0); P.sc = P.racks.length + (nR % 2 ? -0.5 : 0) - (P.cools.length < need ? 3 : 0); out.push(P);
    }
  });
  out.sort((a, b) => b.sc - a.sc || a.nR - b.nR); return out[0] || null;
}

// ── Equipment along the walls ───────────────────────────────────────────────
// L: [{k, W, D, back, front, wall, pref:[sides]}] in millimetres; answers where each one stands and leaves out what has no place
function spWallPlan(G, L){
  const used = G.obs.concat(G.cols, G.ways || []), clr = [], out = [], miss = [];
  L.forEach(q => {
    const W = q.W / 1000, D = q.D / 1000, back = (q.back || 0) / 1000 + 0.02, fr = (q.front == null ? 1000 : q.front) / 1000, gap = q.gap == null ? 0.04 : q.gap; let hit = null;
    for(const s of q.pref){
      const ver = s === "w" || s === "e", len = ver ? G.h : G.w, dep = ver ? G.w : G.h, z = q.wall ? 0.12 : D + back; if(z + Math.min(fr, 0.8) > dep || W > len) continue; const rev = q.rev ? 1 : 0;
      const sd = q.side || 0.05; for(let t = sd; t + W <= len - sd + 1e-6; t += 0.05){
        const a = rev ? len - t - W : t, mk = (n0, n1) => s === "w" ? [G.R[0] + n0, G.R[1] + a, G.R[0] + n1, G.R[1] + a + W] : s === "e" ? [G.R[2] - n1, G.R[1] + a, G.R[2] - n0, G.R[1] + a + W] : s === "s" ? [G.R[0] + a, G.R[1] + n0, G.R[0] + a + W, G.R[1] + n1] : [G.R[0] + a, G.R[3] - n1, G.R[0] + a + W, G.R[3] - n0];
        const b = mk(0, z), body = mk(back, z), c = mk(z, z + fr); if(used.some(o => _spHit(b, o, gap)) || clr.some(o => _spHit(body, o))) continue; if(out.some(o => _spHit(c, o.b)) || c[0] < G.R[0] - 1e-6 || c[1] < G.R[1] - 1e-6 || c[2] > G.R[2] + 1e-6 || c[3] > G.R[3] + 1e-6) continue;
        hit = {q, s, b, c, x:(body[0] + body[2]) / 2, y:(body[1] + body[3]) / 2, a:{w:0, e:180, s:90, n:270}[s]}; if(q.wall){ const f = {w:[G.R[0] + 0.08, hit.y], e:[G.R[2] - 0.08, hit.y], s:[hit.x, G.R[1] + 0.08], n:[hit.x, G.R[3] - 0.08]}[s]; hit.x = f[0]; hit.y = f[1]; } break;
      }
      if(hit) break;
    }
    if(hit){ out.push(hit); used.push(hit.b); clr.push(hit.c); } else miss.push(q);
  });
  return {out, miss};
}

// ── Fitting out ─────────────────────────────────────────────────────────────
// A builder of items for a drawing: metres in, drawing units out, tags that go on from what is there
function spBuilder(d, lv){
  const u = dwUpm(d) || 1, n = {}, has = new Set((d.items || []).map(it => it.tag)), B = {d, u, lv, miss:[], info:{}, made:[]};
  B.tag = (k, own) => { const pre = (dwKind(k) || {}).pre || "X"; if(own && !has.has(own)){ has.add(own); return own; } let t; do { n[k] = (n[k] || 0) + 1; t = `${pre}-${lv}-${String(n[k]).padStart(2, "0")}`; } while(has.has(t)); has.add(t); return t; };
  B.add = (k, x, y, a, p, tag) => { const it = {id:dwId("i"), k, x:dwRound(x * u, 4), y:dwRound(y * u, 4), a:((a || 0) % 360 + 360) % 360, tag:B.tag(k, tag), p:Object.assign(dwDefaultProps(k), p || {})}, z = p && p.gz && (d.zones || []).find(q => q.id === p.gz); if(z && z.fo || B.room) it.fo = z && z.fo || B.room; d.items.push(it); B.made.push(it.id); return it; };
  B.zone = (t, r, o) => { const z = Object.assign({id:dwId("z"), t, pts:(r.length === 4 ? [r[0], r[1], r[2], r[1], r[2], r[3], r[0], r[3]] : r).map(v => dwRound(v * u, 4))}, B.room ? {fo:B.room} : null, o || {}); (d.zones = d.zones || []).push(z); return z; };
  B.tray = (t, pts, w, h, o) => { const T = DW_TRAY[t], L = d.trays = d.trays || []; let i = 1, tag; const S = new Set(L.map(q => q.tag)); do { tag = `${T.pre}-${lv}-${String(i++).padStart(2, "0")}`; } while(S.has(tag)); const q = Object.assign({id:dwId("t"), t, w, h, pts:pts.map(v => dwRound(v * u, 4)), tag}, B.room ? {fo:B.room} : null, o || {}); L.push(q); return q; };
  return B;
}
// Beside a door: k places along the wall from its edge, out: on the other side of the wall
function _spBy(q, left, out, th, G){ const s = left ? -1 : 1, k = (left ? "l" : "r") + (out ? "o" : ""), N = q.n = q.n || {}, n = out ? -((th || 0.2) + 0.08) : 0.08; let i = N[k] || 0, p; do { const t = q.W / 2 + 0.22 + i++ * 0.24; p = [q.x + Math.abs(q.ny) * s * t + q.nx * n, q.y + Math.abs(q.nx) * s * t + q.ny * n]; } while(i < 24 && !out && G && G.cols.some(c => p[0] > c[0] - 0.1 && p[0] < c[2] + 0.1 && p[1] > c[1] - 0.1 && p[1] < c[3] + 0.1)); N[k] = i; return p; }
function _spInside(G, p, m){ return p[0] > G.R[0] + m && p[0] < G.R[2] - m && p[1] > G.R[1] + m && p[1] < G.R[3] - m; }
// Points spread evenly over a room, no farther than r from any place in it
function _spGrid(G, r, min){ const c = r * Math.SQRT2; let a = Math.max(1, Math.ceil(G.w / c)), b = Math.max(1, Math.ceil(G.h / c)); while(a * b < (min || 1)){ if(G.w / a >= G.h / b) a++; else b++; } const O = []; for(let j = 0; j < b; j++) for(let i = 0; i < a; i++) O.push([G.R[0] + G.w * (i + 0.5) / a, G.R[1] + G.h * (j + 0.5) / b]); return O; }

function spFitDc(B, G, S, X){
  const d = B.d, r = G.r, hc = Number(S.hc) || Number(r.h) || 3, rf = Number(S.rf) || 0, no = X.no, I = {racks:[], cools:[], kw:0}; B.room = r.id;
  if(rf > 0){ const z = dwAfNew(B.zone("rf", G.poly.map(v => v / G.u), {ts:600, fh:rf, lb:"Raised floor, " + (r.nm || "")})); z.af = Object.assign({}, z.af, {en:DW_AF_EN[S.wy] ? S.wy : "r7", ld:0, ffl:1}); z.sp = 1; I.rf = z;
    // the ramp or the steps at its doors take their place before the racks do
    try{ G.ways = dwAfWays(z, d).filter(q => !q.hid && !q.out).flatMap(q => _afSg(q).filter(s => !s.thr).map(s => { const p = dwAfBox(s, G.u, 0, s.ld + s.run).flat(), x = p.filter((_, i) => i % 2 === 0), y = p.filter((_, i) => i % 2); return [Math.min(...x) / G.u, Math.min(...y) / G.u, Math.max(...x) / G.u, Math.max(...y) / G.u]; })); }catch(e){ console.warn("ways", e); } }
  const P = S.rk !== 0 ? spRackPlan(G, S) : null; if(S.rk !== 0 && !P) B.miss.push([r.nm, "racks: the room is too small for a row with its aisles"]);
  if(P){
    const kw = _spN(S.kw, 0, 0, 200), pd = spPdu(kw), nets = Math.max(0, Math.round(Number(S.net) || 0)), rows = {}; let k = 0; P.racks.forEach(q => { (rows[q.row] = rows[q.row] || []).push(q); });
    P.racks.forEach(q => { k++; const L = rows[q.row], j = L.indexOf(q), net = j >= L.length - nets, p = {u:Number(S.ru) || 42, w:Number(S.rw) || 600, d:Number(S.rd) || 1200, eq:[]}; if(!S.mo && (S.drf || S.drr)) rkdTidy(rkdCopy(S, p)); if(kw > 0) p.kw = kw; if(pd){ p.pdua = pd.kw; p.pdub = pd.kw; if(pd.ph) p.ph = "3"; }
      const it = B.add("dc_rack", q.x, q.y, q.a, p, `RK-${B.lv}-${no}${String(k).padStart(2, "0")}`); if(q.a % 180) it.lr = 1; it._row = q.row; if(net){ p.net = 1; } I.racks.push(it); });
    I.racks.forEach(it => { if((it.p || {}).net) return; const n = I.racks.filter(q => q._row === it._row && q.p.net)[0]; if(n){ it.p.up = n.tag; it.p.upc = "cat6a"; } });
    I.racks.filter(q => q.p.net).forEach(it => { it.p.eq = spNetEq(it.p.u, I.racks.filter(q => q._row === it._row && !q.p.net).length); }); if(S.fill) I.racks.forEach(it => { if(!it.p.net) it.p.eq = spFillEq(it.p.u); }); I.racks.forEach(it => { delete it._row; });
    P.cools.forEach((q, i) => I.cools.push(B.add("dc_crac", q.x, q.y, q.a, {sz:P.cu.id, kw:P.cu.kw, ph:"3"}, `AC-${B.lv}-${no}${String(i + 1).padStart(2, "0")}`)));
    P.cold.forEach((q, i) => B.zone("cold", q, Object.assign({lb:"Cold aisle"}, S.cont === "cold" ? {cont:true} : null))); P.hot.forEach(q => B.zone("hot", q, Object.assign({lb:"Hot aisle"}, S.cont === "hot" ? {cont:true} : null)));
    if(S.cool === "room" && rf > 0) P.racks.forEach(q => { const t = (Number(S.rd) || 1200) / 2000 + 0.3, a = q.a * Math.PI / 180; B.add("dc_tile", q.x + Math.cos(a) * t, q.y + Math.sin(a) * t, 0, {}); });
    if(P.cools.length < P.need) B.miss.push([r.nm, `${P.need - P.cools.length} of ${P.need} cooling units`]); I.kw = P.racks.length * kw; I.plan = P; I.ck = P.ck; I.need = P.need;
    if(S.tray) spTrays(B, G, S, P, I, X);
  }
  if(S.lit) spLights(B, G, S, P, I); if(DW_GS_AGENT[S.gas]) spGas(B, G, S, I, X); spSafe(B, G, S, I, P); return I;
}
// The rating of a rack's two PDUs: the smallest that carries the whole rack at 80 % when the other feed is lost. 230 V, 1-phase or 3-phase
function spPdu(kw){ if(!(kw > 0)) return null; const L = [[3.7, 0], [7.4, 0], [11, 1], [22, 1], [43, 1]], q = L.find(z => kw <= z[0] * 0.8 + 1e-9) || L[L.length - 1]; return {kw:q[0], ph:q[1]}; }
// The network rack of a row: a patch panel and two switches, so that each rack has a line to both
function spNetEq(U, n){ const p = n * 2 > 24 ? 48 : 24, L = [["odf", 24, "Fibre to the main rack"], ["patch", p, "To the racks of this row"], ["cm", 0, ""], ["switch", 48, "Access switch 1"], ["cm", 0, ""], ["switch", 48, "Access switch 2"]]; let k = 0; return L.map((q, i) => Object.assign({id:dwId("q"), u:U - i, h:1, n:q[2], t:q[0], m:"", w:0}, q[1] ? {ports:q[1]} : null, q[0] === "switch" ? {pf:"AB"[k++]} : null)); }
// Servers to show what a rack will look like: no power, no weight and no maker is said of them
function spFillEq(U){ return Array.from({length:8}, (_, i) => ({id:dwId("q"), u:3 + i * 2, h:2, n:"", t:"server", m:"", w:0, pf:"AB"})).concat([{id:dwId("q"), u:U - 1, h:1, n:"", t:"patch", m:"", w:0, ports:24}]); }
// Containment over the racks: a ladder for power over the backs, a basket for data over the fronts, both to the wall of the power room or of the door
function spTrays(B, G, S, P, I, X){
  const top = (Number(S.rf) || 0) / 1000 + (Number(S.ru) || 42) * 0.04445 + 0.15, z = dwRound(Math.min(top + 0.35, (Number(S.hc) || 3.4) - 0.2), 2), rd = (Number(S.rd) || 1200) / 1000, y = P.dir === "y"; if(!P.rows.length) return;
  const q0 = (G.wins || []).find(w => w.o.st === "cable"), hd = q0 ? {x:q0.x, y:q0.y, s:q0.side} : null, sideA = hd && (y ? /[we]/.test(hd.s) : /[sn]/.test(hd.s)), all = P.rows.map(r => r.box), lo = Math.min(...all.map(b => y ? b[1] : b[0])), hi = Math.max(...all.map(b => y ? b[3] : b[2])), end = hd ? (y ? hd.y : hd.x) < (lo + hi) / 2 ? 0 : 1 : 1;
  [["ladder", 300, 100, "pwr", -0.28, 0], ["basket", 200, 60, "elv", 0.28, 0.25]].forEach(([t, w, h, svc, off, up]) => {
    const T = DW_TRAY[t] ? t : "tray", hy = (sideA ? (y ? hd.y : hd.x) + off * 0.8 : end ? hi + 0.35 + (off > 0 ? 0.45 : 0) : lo - 0.35 - (off > 0 ? 0.45 : 0)), H = Math.max((y ? G.R[1] : G.R[0]) + 0.2, Math.min((y ? G.R[3] : G.R[2]) - 0.2, hy)), at = P.rows.map(r => (y ? (r.box[0] + r.box[2]) / 2 : (r.box[1] + r.box[3]) / 2) + r.s * off * rd), pt = (a, l) => y ? [a, l] : [l, a];
    P.rows.forEach((r, i) => { const a = at[i], b0 = y ? r.box[1] : r.box[0], b1 = y ? r.box[3] : r.box[2], p = H < b0 ? [...pt(a, H), ...pt(a, b1)] : H > b1 ? [...pt(a, H), ...pt(a, b0)] : [...pt(a, b0), ...pt(a, b1)]; B.tray(T, p, w, h, {z:z + up, svc}); });
    const A = Math.min(...at), Z = Math.max(...at), wl = hd && sideA ? (hd.s === (y ? "w" : "s") ? (y ? G.R[0] : G.R[1]) : (y ? G.R[2] : G.R[3])) : null, a = wl != null ? Math.min(A, wl) : A, b = wl != null ? Math.max(Z, wl) : Z; if(b - a > 0.3) B.tray(T, [...pt(a, H), ...pt(b, H)], w, h, {z:z + up, svc}); if(svc === "pwr") I.hd = {x:pt(wl != null ? wl : (a + b) / 2, H), z:z};
  });
}
function spLights(B, G, S, P, I){
  const h = dwRound(Math.max(2.2, (Number(S.hc) || Number(G.r.h) || 3) - 0.06), 2), free = (x, y) => !(I.racks || []).some(it => Math.abs(it.x / G.u - x) < 0.35 && Math.abs(it.y / G.u - y) < 0.35);
  if(P && P.rows.length){ const L = P.cold.concat(P.hot), y = P.dir === "y"; L.forEach(b => { const l = y ? b[3] - b[1] : b[2] - b[0], n = Math.max(1, Math.round(l / 2.4)); for(let i = 0; i < n; i++){ const t = (i + 0.5) / n, x = y ? (b[0] + b[2]) / 2 : b[0] + l * t, v = y ? b[1] + l * t : (b[1] + b[3]) / 2; B.add("lt_lin", x, v, y ? 90 : 0, {h}); } }); }
  else { const a = Math.max(1, Math.round(G.w / 2.4)), b = Math.max(1, Math.round(G.h / 2.4)); for(let j = 0; j < b; j++) for(let i = 0; i < a; i++) B.add(S.cl === "tile" ? "lt_pan" : "lt_lin", G.R[0] + G.w * (i + 0.5) / a, G.R[1] + G.h * (j + 0.5) / b, 0, {h}); }
  const q = G.doors[0]; if(q){ const p = [q.x + q.nx * 0.08, q.y + q.ny * 0.08]; B.add("lt_exit", p[0], p[1], Math.atan2(q.ny, q.nx) * 180 / Math.PI, {}); const e = [(G.R[0] + G.R[2]) / 2, (G.R[1] + G.R[3]) / 2]; if(free(e[0], e[1])) B.add("lt_em", e[0], e[1] + 0.3, 0, {h}); const s = _spBy(q, 0, 0, 0, G); B.add("lt_sw1", s[0], s[1], 0, {}); }
}
// Gas: the protected room, its detectors in two zones, nozzles, the panel and what belongs at the door. Its cylinders come later, once every room has its place (spCyls)
function spGas(B, G, S, I, X){
  const d = B.d, z = B.zone("gas", G.poly.map(v => v / G.u), {ag:S.gas, lb:G.r.nm || "Data centre", occ:false}); if(Number(S.rf) > 0) z.rf = Number(S.rf) / 1000; if(S.cl && X.hs > (Number(S.hc) || 0) + 0.05 && S.gcv) z.cv = dwRound(X.hs - S.hc, 2); I.gas = z;
  const C = dwGsCalc(z, d), pts = _spGrid(G, 7.5, G.area > 30 ? 2 : 1); pts.forEach(p => { const v = G.w >= G.h ? [0.55, 0] : [0, 0.55]; B.add("sup_det", p[0] - v[0], p[1] - v[1], 0, {zn:"A", gz:z.id}); B.add("sup_det", p[0] + v[0], p[1] + v[1], 0, {zn:"B", gz:z.id}); });
  const n = Math.max(1, C.nR); _spGrid(G, 9.75, n).slice(0, Math.max(n, 1)).forEach(p => B.add("sup_noz", p[0], p[1], 0, {gz:z.id})); for(let i = 0; i < C.nF; i++) B.add("sup_noz", G.R[0] + G.w * (i + 0.5) / C.nF, G.R[1] + 0.5, 0, {gz:z.id, sp:"fv"});
  const q = G.doors[0]; if(q){ const g = {gz:z.id}, th = X.th || 0.2, put = (k, o) => { const p = _spBy(q, 1, o, th, G); return B.add(k, p[0], p[1], 0, g); }; put("sup_snd"); put("sup_mr"); put("sup_abt"); put("sup_pnl"); const s = [q.x - q.nx * (th + 0.08), q.y - q.ny * (th + 0.08)]; B.add("sup_sgn", s[0], s[1], 0, g); put("sup_snd", 1); }
  // the relief vent on the wall that has the most free length, high up
  const f = [["n", (G.R[0] + G.R[2]) / 2 + G.w * 0.28, G.R[3] - 0.06], ["s", (G.R[0] + G.R[2]) / 2 + G.w * 0.28, G.R[1] + 0.06], ["w", G.R[0] + 0.06, G.R[1] + G.h * 0.8], ["e", G.R[2] - 0.06, G.R[1] + G.h * 0.8]].filter(v => !G.doors.some(q => q.side === v[0]) && !(G.wins || []).some(q => q.side === v[0])); const v = f.find(v => X.out && X.out.includes(v[0])) || f[0]; if(v) B.add("sup_prv", v[1], v[2], 0, {gz:z.id});
}
// The discharge pipe: from the cylinders to the nozzles of the room, one after the other, along the lines of the building. Its size is what the pipe tool starts with until the maker's flow calculation gives it
function spPipes(B, z){
  const d = B.d, of = k => d.items.filter(it => it.k === k && (it.p || {}).gz === z.id), C = of("sup_cyl"), N = of("sup_noz"); if(!C.length || !N.length) return; const t = DW_CABLE_BY_SYS.sup; let n = 1; const S = new Set((d.cables || []).map(c => c.tag)); d.cables = d.cables || [];
  const put = (a, b) => { const p = Math.abs(a.x - b.x) < 1e-6 || Math.abs(a.y - b.y) < 1e-6 ? [a.x, a.y, b.x, b.y] : a.k === "sup_cyl" ? [a.x, a.y, b.x, a.y, b.x, b.y] : [a.x, a.y, a.x, b.y, b.x, b.y]; let tag; do { tag = "GP-" + String(n++).padStart(2, "0"); } while(S.has(tag)); d.cables.push(Object.assign({id:dwId("c"), t, tag, from:a.id, to:b.id, pts:p.map(v => dwRound(v, 4))}, z.fo ? {fo:z.fo} : null)); };
  C.forEach((c, i) => { if(i) put(c, C[i - 1]); }); let at = C[0]; const L = N.slice(); while(L.length){ L.sort((a, b) => Math.hypot(a.x - at.x, a.y - at.y) - Math.hypot(b.x - at.x, b.y - at.y)); const q = L.shift(); put(at, q); at = q; }
}
// Cameras, sensors, emergency power off, door sets
function spSafe(B, G, S, I, P){
  const d = B.d, q = G.doors[0], h = dwRound((Number(S.hc) || Number(G.r.h) || 3) - 0.05, 2); if(S.cam){ const c = [(G.R[0] + G.R[2]) / 2, (G.R[1] + G.R[3]) / 2], L = [[G.R[0] + 0.35, G.R[1] + 0.35], [G.R[2] - 0.35, G.R[3] - 0.35]].slice(0, G.area > 20 ? 2 : 1); L.forEach(p => B.add("cam_dome", p[0], p[1], Math.atan2(c[1] - p[1], c[0] - p[0]) * 180 / Math.PI, {h})); }
  if(S.env && P){ P.cold.forEach(b => B.add("env_th", (b[0] + b[2]) / 2, (b[1] + b[3]) / 2, 0, {})); I.cools.forEach(it => { const a = it.a * Math.PI / 180; B.add("lk_spot", it.x / B.u - Math.cos(a) * 0.35, it.y / B.u - Math.sin(a) * 0.35, 0, {}); }); }
  if(q && /^(dc|pw)$/.test(G.r.use || "")){ const p = _spBy(q, 0, 0, 0, G); B.add("dc_epo", p[0], p[1], 0, {}); }
  G.doors.forEach(q => { const o = q.o; if(!o._ac || o.acs) return; const it = B.add("acs_door", q.x, q.y, 0, {host:o.id, dname:G.r.nm || ""}); o.acs = it.id; delete o._ac; });
}

// ── The power room ──────────────────────────────────────────────────────────
const SP_UPSK = [10, 20, 40, 100, 200, 400];
// need: [{s source, dcs:[{name, kw, no, id}], cool kW of cooling, kind}] for this room. Answers the boards that were made: {s: {mdb, ups:[], pdu:{no: item}, bat:[]}}
function spFitPw(B, G, S, need, X){
  const d = B.d, r = G.r, L = [], ver = G.h >= G.w, big = ver ? ["w", "e"] : ["s", "n"], small = ver ? ["n", "s"] : ["e", "w"], one = need.length < 2, out = {}, I = {boards:[]}; B.room = r.id;
  const eq = (k, o, q) => { const it = {k, p:Object.assign(dwDefaultProps(k), o)}, Z = dwMdSize(it); return Object.assign({k, p:o, W:Z.W, D:Z.D, back:(Z.clr || [])[1] || 0, front:(Z.clr || [1000])[0], wall:Z.wall}, q); };
  need.forEach((n, i) => {
    const kw = n.dcs.reduce((a, q) => a + q.kw, 0), kva = kw / 0.9 / 0.8, big2 = X.solo ? null : i % 2 ? [big[1], small[1], small[0], big[0]] : [big[0], small[0], small[1], big[1]], pref = one ? [big[0], big[1], small[0], small[1]] : big2, t = X.letter(n.s), Q = {s:n.s, t, ups:[], pdu:{}, bat:[], kw};
    const nu = Number(S.un) > 0 ? Number(S.un) : Math.max(1, Math.ceil(kva / 400 - 1e-9)), uk = Number(S.ups) > 0 ? Number(S.ups) : kw > 0 ? SP_UPSK.find(v => v >= kva / nu - 1e-6) || 400 : 0, I1 = (kw / 0.95 + n.cool / 3) * 1000 / (Math.sqrt(3) * 400 * 0.9), sec = I1 > 1000 ? 3 : I1 > 250 ? 2 : 1;
    L.push(eq("pw_mdb", {sz:"s" + (Number(S.ms) > 0 ? Math.min(5, S.ms) : sec), src:X.src[n.s].id}, {pref, tag:`MDB-${B.lv}-${t}`, to:it => { Q.mdb = it; }}));
    if(uk) for(let j = 0; j < nu; j++){ L.push(eq("dc_ups", {kva:uk}, {pref, tag:`UPS-${B.lv}-${t}${j + 1}`, up:Q, to:it => { Q.ups.push(it); }})); if(!X.batRoom) for(let b = 0; b < _spN(S.bat, 1, 0, 12); b++) L.push(eq("pw_batt", {sz:S.bz || "vc8"}, {pref, tag:`BAT-${B.lv}-${t}${j + 1}${"abcdefghijkl"[b]}`, bat:[Q, j], to:it => { Q.bat.push([it, j]); }})); }
    n.dcs.forEach(q => { if(q.rpp !== "dc") L.push(eq("dc_pdu", {}, {pref, tag:`PDU-${B.lv}-${t}${q.no}`, to:it => { Q.pdu[q.id] = it; }})); }); out[n.s] = Q; I.boards.push(Q);
  });
  if(X.db) L.push(eq("pw_db", {sz:"w24"}, {pref:[small[1], small[0], big[1], big[0]], tag:`DB-${B.lv}-01`, front:800, to:it => { I.db = it; }}));
  (X.cyl || []).forEach(c => { for(let i = 0; i < c.n; i++) L.push({k:"sup_cyl", p:{gz:c.z.id}, W:c.w, D:c.w, back:40, front:700, gap:0.06, rev:1, pref:[small[1], small[0], big[0], big[1]], to:() => {}}); });
  const W = spWallPlan(G, L); W.out.forEach(h => { const it = B.add(h.q.k, h.x, h.y, h.a, h.q.p, h.q.tag); h.q.to(it); }); W.miss.forEach(q => B.miss.push([r.nm, q.tag || (q.k === "sup_cyl" ? "a gas cylinder" : dwKind(q.k).lb)])); I.need = need;
  if(S.tray && W.out.length){ const o = (G.wins || []).find(w => w.o.st === "cable"), z = dwRound(Math.min(2.6, (Number(S.hc) || 3) - 0.3), 2); need.forEach((n, i) => { const H = W.out.filter(h => (h.q.pref[0] === (i % 2 ? big[1] : big[0]) || one) && h.q.k !== "sup_cyl" && !h.q.wall && h.s === h.q.pref[0]); if(H.length < 2) return; const s = H[0].s, v = s === "w" || s === "e", c = v ? H[0].x : H[0].y, a = Math.min(...H.map(h => v ? h.b[1] : h.b[0])), b = Math.max(...H.map(h => v ? h.b[3] : h.b[2])); B.tray("ladder", v ? [c, a, c, b] : [a, c, b, c], 400, 100, {z, svc:"pwr"}); }); }
  if(S.lit) spLights(B, G, S, null, {}); if(DW_GS_AGENT[S.gas]) spGas(B, G, S, I, X); spSafe(B, G, S, I, null); return Object.assign(I, {by:out});
}

// ── A whole floor of a suite ────────────────────────────────────────────────
// Fills the drawing of the ground floor: rooms carry the id of what was asked for in _sk, see 68. Answers what was put in, room by room, and what had no place
function spFill(d, o){
  const sp = o.sp, A = spAll(sp), lv = d.lvl || "GF", B = spBuilder(d, lv), byId = {}, hs = (o.hG || 4.5) - (o.st || 0.25), geo = new Map(), info = {}; if(!d.items) d.items = [];
  d.rooms.forEach(r => { const q = r._sk && A.find(z => z.id === r._sk); delete r._sk; if(!q) return; r.fo = spKeep(q); byId[q.id] = r; const G = spGeo(d, r); if(G) geo.set(q.id, G); });
  d.psrc = sp.src.map(q => ({id:q.id, nm:q.nm, c:q.c}));
  if(o.racks === false && o.furn === false){ d.opens.forEach(q => { delete q._ac; }); return {info, miss:[]}; }
  const DC = A.filter(q => q.k === "dc" || q.k === "mmr"), PW = A.filter(q => q.k === "pw"), letter = i => { const m = /([A-Za-z0-9])\s*$/.exec(sp.src[i].nm), L = sp.src.map(q => (/([A-Za-z0-9])\s*$/.exec(q.nm) || ["", ""])[1].toUpperCase()); return m && new Set(L).size === L.length ? m[1].toUpperCase() : "ABCDEF"[i]; };
  const outs = (q) => { const i = sp.rows.findIndex(z => z.R.includes(q)), n = sp.rows[i].R.indexOf(q), L = [i ? "n" : "s"]; if(!sp.cor.on) L.push("n"); if(!n) L.push("w"); if(n === sp.rows[i].R.length - 1 && !(i && o.nf > 1)) L.push("e"); return L; };
  // the data centres
  DC.forEach((q, i) => { const G = geo.get(q.id); if(!G) return; info[q.id] = spFitDc(B, G, q, {no:i + 1, hs, th:sp.ext.t, out:outs(q)}); });
  // the gas of every room that has it, and where its cylinders stand
  const PG = PW.filter(q => geo.has(q.id)), gasR = A.find(q => q.k === "gas" && geo.has(q.id)), cylTo = {}, cylOf = z => { const C = dwGsCalc(z, d), S = dwMdSize({k:"sup_cyl", p:{}}) || {W:400}; return {z, n:C.ncyl, w:S.W, C}; };
  DC.concat(PW).forEach(q => { const z = info[q.id] && info[q.id].gas; if(!z) return; const c = cylOf(z), near = PG.slice().sort((a, b) => Math.abs(A.indexOf(a) - A.indexOf(q)) - Math.abs(A.indexOf(b) - A.indexOf(q)))[0], to = q.gz === "in" ? q : q.gz && A.find(x => x.id === q.gz && geo.has(x.id)) || gasR || near || q; (cylTo[to.id] = cylTo[to.id] || []).push(c); info[q.id].cyl = {n:c.n, L:c.C.cyl, kg:c.C.ck, W:c.C.W, to:to.id}; });
  // what each power room has to give: by source, the data centres it feeds
  const need = {}; DC.forEach((q, i) => { const I = info[q.id]; if(!I) return; ["f1", "f2"].forEach(f => { const p = spPwOf(sp, q, f); I[f] = p; if(!p || f === "f2" && I.f1 && I.f1.s === p.s && I.f1.r === p.r) { if(f === "f2" && p) I.f2 = null; return; } const N = need[p.r.id] = need[p.r.id] || {}; (N[p.s] = N[p.s] || {s:p.s, dcs:[], cool:0}).dcs.push({id:q.id, no:i + 1, kw:I.kw, rpp:q.rpp, f}); }); I.cools.forEach((it, k) => { const p = I.f2 && k % 2 ? I.f2 : I.f1; if(p) need[p.r.id][p.s].cool += Number(it.p.kw) || 0; }); });
  const batR = A.find(q => q.k === "bat" && geo.has(q.id)), boards = [];
  PW.forEach((q, i) => { const G = geo.get(q.id); if(!G) return; const N = spSrcOf(sp, q).map(s => (need[q.id] || {})[s] || {s, dcs:[], cool:0}); Object.values(need[q.id] || {}).forEach(n => { if(!N.includes(n)) N.push(n); });
    const I = info[q.id] = spFitPw(B, G, q, N, {src:sp.src, letter:s => letter(s) + (PW.length > 1 && PW.filter(z => z !== q && spSrcOf(sp, z).includes(s)).length ? "P" + (i + 1) + "-" : ""), db:!i, batRoom:!!batR, cyl:cylTo[q.id], hs, th:sp.ext.t, out:outs(q)}); I.boards.forEach(b => boards.push(Object.assign(b, {pw:q.id}))); });
  // rooms for batteries, cylinders, generators and transformers, and the plain ones
  A.forEach(q => { const G = geo.get(q.id); if(!G || info[q.id]) return; B.room = byId[q.id].id; const I = info[q.id] = {}, big = G.h >= G.w ? ["w", "e", "n", "s"] : ["s", "n", "w", "e"]; let L = [];
    const eq = (k, p, x) => { const Z = dwMdSize({k, p}); return Object.assign({k, p, W:Z.W, D:Z.D, back:(Z.clr || [])[1] || 0, front:(Z.clr || [1000])[0], pref:big}, x); };
    if(q === batR) boards.forEach((b, j) => b.ups.forEach((U, m) => { const n = PW.find(z => z.id === b.pw); for(let k = 0; k < _spN(n && n.bat, 1, 0, 12); k++) L.push(eq("pw_batt", {sz:q.bz || "vc8"}, {pref:j % 2 ? [big[1], big[2], big[3], big[0]] : [big[0], big[2], big[3], big[1]], tag:U.tag.replace("UPS", "BAT") + "abcdefghijkl"[k], to:it => { b.bat.push([it, m]); }})); }));
    if(q.k === "gen" || q.k === "tx"){ const k = q.k === "gen" ? "pw_gen" : "pw_tx", O = DW_MODEL[k].ops; sp.src.forEach((s, j) => { const kva = boards.filter(b => b.s === j).reduce((a, b) => a + b.kw / 0.9 / 0.9 + ((need[b.pw] || {})[b.s] || {cool:0}).cool / 3 / 0.9, 0) / 0.8, op = Number(q.kva) > 0 ? O.find(z => z.kva >= q.kva) || O[O.length - 1] : O.find(z => z.kva >= kva - 1e-6) || O[O.length - 1], Z = {W:op.W, D:op.D}, along = G.h >= G.w;
      L.push({k, p:{kva:op.kva}, W:Z.W, D:Z.D, back:1000, front:1000, side:1, gap:1, pref:along ? ["s", "n", "w", "e"] : ["w", "e", "s", "n"], tag:`${q.k === "gen" ? "GEN" : "TR"}-${lv}-${letter(j)}`, to:it => { it.p.src = s.id; boards.filter(b => b.s === j && b.mdb).forEach(b => { if(q.k === "tx") b.mdb.p.fed = it.id; else b.gen = it; }); }}); }); }
    (cylTo[q.id] || []).forEach(c => { for(let i = 0; i < c.n; i++) L.push({k:"sup_cyl", p:{gz:c.z.id}, W:c.w, D:c.w, back:40, front:700, gap:0.06, pref:big, to:() => {}}); });
    if(L.length){ const W = spWallPlan(G, L); W.out.forEach(h => h.q.to(B.add(h.q.k, h.x, h.y, h.a, h.q.p, h.q.tag))); W.miss.forEach(z => B.miss.push([byId[q.id].nm, z.tag || (z.k === "sup_cyl" ? "a gas cylinder" : dwKind(z.k).lb)])); }
    if(q.lit) spLights(B, G, q, null, {}); G.doors.forEach(z => { const o = z.o; if(!o._ac || o.acs) return; const it = B.add("acs_door", z.x, z.y, 0, {host:o.id, dname:byId[q.id].nm}); o.acs = it.id; delete o._ac; }); });
  DC.forEach(q => { const G = geo.get(q.id), L = cylTo[q.id]; if(!G || !L) return; const G2 = spGeo(d, G.r), big = G.h >= G.w ? ["n", "s", "w", "e"] : ["w", "e", "s", "n"], W = G2 && spWallPlan(Object.assign(G2, {ways:G.ways}), L.flatMap(c => Array.from({length:c.n}, () => ({k:"sup_cyl", p:{gz:c.z.id}, W:c.w, D:c.w, back:40, front:600, gap:0.06, pref:big})))); if(W){ W.out.forEach(h => B.add("sup_cyl", h.x, h.y, h.a, h.q.p)); W.miss.forEach(() => B.miss.push([G.r.nm, "a gas cylinder"])); } });
  dwGsRooms(d).forEach(z => spPipes(B, z)); spWire(d, B, {sp, DC, info, boards, geo, letter}); d.opens.forEach(q => { delete q._ac; }); if(typeof dwArchSync === "function") dwArchSync(d);
  return {info, miss:B.miss, boards, byId};
}
// What of a room's spec the drawing keeps, so that it can be fitted out again
function spKeep(q){ const o = {}; Object.keys(q).forEach(k => { if(!/^(_|id$|nm$|dr$|w$)/.test(k) && q[k] !== "" && q[k] != null) o[k] = q[k]; }); return JSON.parse(JSON.stringify(o)); }
// Who feeds whom, and the circuits
function spWire(d, B, W){
  const find = (p) => p && W.boards.find(b => b.pw === p.r.id && b.s === p.s);
  W.boards.forEach(b => { if(b.gen && b.mdb) b.mdb.p.fed2 = b.gen.id; b.ups.forEach(U => { if(b.mdb) U.p.fed = b.mdb.id; }); b.bat.forEach(([it, j]) => { if(b.ups[j]) it.p.bu = b.ups[j].id; }); });
  W.DC.forEach(q => {
    const I = W.info[q.id]; if(!I) return; const F = [find(I.f1), find(I.f2)];
    // a board that stands in the data centre itself, at the end of the rows
    F.forEach((b, i) => { if(!b || b.pdu[q.id]) return; if(q.rpp === "dc"){ const G = spGeo(d, W.geo.get(q.id).r), Z = dwMdSize({k:"dc_pdu", p:{}}), big = I.plan && I.plan.dir === "x" ? i ? ["n", "e", "w", "s"] : ["s", "w", "e", "n"] : i ? ["e", "n", "s", "w"] : ["w", "s", "n", "e"], P = G && spWallPlan(Object.assign(G, {ways:W.geo.get(q.id).ways}), [{k:"dc_pdu", W:Z.W, D:Z.D, back:0, front:700, pref:big}]); B.room = G ? G.r.id : ""; if(P && P.out[0]) b.pdu[q.id] = B.add("dc_pdu", P.out[0].x, P.out[0].y, P.out[0].a, {}, `PDU-${B.lv}-${b.t}${W.DC.indexOf(q) + 1}`); else B.miss.push([G ? G.r.nm : "", `PDU-${B.lv}-${b.t}${W.DC.indexOf(q) + 1}`]); } });
    F.forEach(b => { if(!b) return; const P = b.pdu[q.id], U = b.ups.length ? b.ups[(b.k = (b.k || 0) + 1, b.k - 1) % b.ups.length] : b.mdb; if(P && U) P.p.fed = U.id; });
    const on = b => b && (b.pdu[q.id] || b.ups[0] || b.mdb) || null, a = on(F[0]), c = on(F[1]); I.racks.forEach(it => { if(a) it.p.db = a.id; if(c && c !== a) it.p.db2 = c.id; });
    I.cools.forEach((it, k) => { const m = F[1] && k % 2 ? F[1] : F[0]; if(m && m.mdb) it.p.db = m.mdb.id; });
  });
  const pw = Object.values(W.info).find(I => I && I.db), db = pw && pw.db; if(db){ const m = W.boards.find(b => b.mdb); if(m) db.p.fed = m.mdb.id; const S = new Set(B.made); d.items.forEach(it => { if(S.has(it.id) && /^lt_(lin|pan|exit|em|fit|down)$/.test(it.k)) it.p.db = db.id; }); }
  dwMepPanels(d).forEach(it => { dwMepAutoCircuits(d, it.id); });
}
{ const doc0 = _dwTpDoc; _dwTpDoc = function(f, o){ const d = doc0(f, o); if(!o.sp || f.i !== 0){ (d.rooms || []).forEach(r => { delete r._sk; }); return d; } d.rooms = d.rooms.map(r => Object.assign({}, r)); d.opens = d.opens.map(q => Object.assign({}, q)); d.items = (d.items || []).slice(); d.trays = []; d.zones = []; d.plinks = [];
  let R = null; try{ R = spFill(d, o); }catch(e){ console.warn("suite", e); d.opens.forEach(q => { delete q._ac; }); d.rooms.forEach(r => { delete r._sk; }); } window._spLast = R; return d; }; }

Object.assign(window, {SP_K, spNew, spNorm, spCount, spOrder, spRoom, spOpts, spAll, spName, dwBtOf, DW_BT});
