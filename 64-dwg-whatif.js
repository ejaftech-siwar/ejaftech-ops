// Girêk — ELV Drawings (v341) · what if it fails?
// ═══════════════════════════════════════════════════════════════════════════
//  WHAT IF IT FAILS?
//  Pick a UPS, a board, a switch, a recorder, a rack or a controller, or the
//  city power, and the plan shows what stops with it: red for no power, orange
//  for powered but cut off or not recorded, blue for running on a battery.
//  Every single failure is also tried in turn, and the worst come first.
//
//  Nothing new is typed for it. It follows what the drawing already says:
//    power    the board fields (Fed from, Feed A, Feed B), drawn power cables,
//             the rack's UPS and PDUs, the PoE switch of a device
//    network  the patching, the Switch field, rack uplinks and drawn cables
//    head end the controller, panel, amplifier and recorder of a device
//  What the drawing does not say is counted and named, never guessed as safe.
//
//  Also here: the plan view (dwPv…) that this tool and the installation film
//  share. Nothing on the drawing is changed.
// ═══════════════════════════════════════════════════════════════════════════

// ── The model: what each thing needs ────────────────────────────────────────
const _DW_WF_DEAD = /^(patch|odf|blank|cm|shelf)$/;                         // rack units without power
const _DW_WF_OUT = new Set(["net_dp", "net_odf"]);                          // points on the plan without power
const _DW_WF_BATT = new Set(["fa_panel", "ids_panel", "lt_em", "lt_exit"]); // their own battery is part of them
const _DW_WF_HEAD = {acs:["ctrl", ["acs_ctrl"]], fa:["pnl", ["fa_panel"]], ids:["pnl", ["ids_panel"]], pa:["amp", ["pa_amp"]]};
const _DW_WF_ROLE = {dc_ups:"ups", net_ups:"ups", pw_gen:"gen", net_sw:"sw", nvr:"nvr", acs_ctrl:"head", fa_panel:"head", ids_panel:"head", pa_amp:"head"};
const DW_WF_CITY = "*city";
function dwWfModel(d){
  const M = dwRkModel(d), N = {}, list = [], W = {d, M, N, list, notes:[], adj:{}};
  const add = n => { n.src = []; n.net = []; N[n.id] = n; list.push(n); return n; };
  const has = id => !!(id && N[id]), pwC = c => !!(DW_CABLES[c.t] || {}).pw;
  const cab = {}; (d.cables || []).forEach(c => { if(!c.from || !c.to || c.from === c.to) return; (cab[c.from] = cab[c.from] || []).push({o:c.to, pw:pwC(c), t:c.t}); (cab[c.to] = cab[c.to] || []).push({o:c.from, pw:pwC(c), t:c.t}); });
  const isSrc = it => !!it && (dwMepIsPanel(it) || it.k === "net_ups" || !!(dwKind(it.k) || {}).rack);
  // 1 · everything on the plan that has power or a network
  M.items.forEach(it => {
    const K = dwKind(it.k), p = it.p || {}; if(!K) return;
    if(K.rack){ add({id:"I:" + it.id, it, role:"rack", name:it.tag || "Rack", lb:"Rack"}); return; }
    const pan = dwMepIsPanel(it), known = pan || it.k === "net_ups" || K.cam || dwRkNeedsPort(it) || DW_RK_POE[it.k] || _DW_WF_HEAD[K.sys] || it.k === "mon"
      || p.db || p.db2 || (cab[it.id] || []).some(c => c.pw && isSrc(M.byId[c.o]));
    if(!known || it.k === "net_odf") return;
    add({id:"I:" + it.id, it, role:_DW_WF_ROLE[it.k] || (pan ? "board" : "dev"), name:it.tag || K.lb, lb:K.lb, cam:!!K.cam, batt:it.k === "dc_ups" || it.k === "net_ups" || _DW_WF_BATT.has(it.k), out:_DW_WF_OUT.has(it.k)});
  });
  // 2 · inside the racks: feed → UPS → PDU → equipment, side A and side B
  M.racks.forEach(r => {
    const R = N["I:" + r.id], p = r.p || {}, L = M.eqList.filter(E => E.rack === r), ups = L.filter(E => E.q.t === "ups"), pdu = L.filter(E => E.q.t === "pdu");
    const hasB = !!(p.db2 && M.byId[p.db2]) || pdu.length > 1 || L.some(E => E.q.pf === "B" || E.q.pf === "AB");
    const hid = (id, name) => { const n = add({id, role:"feed", hide:true, name, rack:R.id}); return n; };
    const fa = hid("F:" + r.id + ":A", `supply of ${R.name}`), fb = hasB ? hid("F:" + r.id + ":B", `feed B of ${R.name}`) : null;
    W.feeds = W.feeds || []; W.feeds.push({r, R, fa, fb, p});
    const side = (l, E, i) => E.q.pf === "B" ? "B" : E.q.pf === "A" || E.q.pf === "AB" ? "A" : l.length > 1 && i > 0 && hasB ? "B" : "A";
    const at = {A:{f:fa, u:[], d:[]}, B:{f:fb, u:[], d:[]}};
    ups.forEach((E, i) => { const n = add({id:"Q:" + E.key, E, rack:R.id, it:r, role:"ups", name:E.name, lb:"UPS in a rack", batt:true}), s = side(ups, E, i); n.src.push(at[s].f ? at[s].f.id : fa.id); at[at[s].f ? s : "A"].u.push(n); });
    pdu.forEach((E, i) => { const n = add({id:"Q:" + E.key, E, rack:R.id, it:r, role:"pdu", name:E.name, lb:"Rack PDU"}), s = side(pdu, E, i); at[at[s].f ? s : "A"].d.push(n); });
    const end = {};
    ["A", "B"].forEach(s => {
      const X = at[s]; if(!X.f) return;
      const up = X.u.length ? X.u.map(n => n.id) : [X.f.id];
      X.d.forEach(n => { n.src = up.slice(); });
      // with several PDUs on a side the drawing does not say which one a unit is on
      const o = hid("S:" + r.id + ":" + s, `side ${s} of ${R.name}`); o.src = X.d.length === 1 ? [X.d[0].id] : up.slice(); end[s] = o.id;
      if(X.d.length > 1) W.notes.push(`${R.name} has ${X.d.length} PDUs on side ${s}; a single one failing is not followed to its units.`);
    });
    R.out = end.A; R.src = [end.A].concat(end.B ? [end.B] : []);
    if(ups.length === 1 && hasB && !ups[0].q.pf) W.notes.push(`${ups[0].name} has no side set, so it is taken on side A.`);
    let loose = 0;
    L.forEach(E => {
      if(E.q.t === "ups" || E.q.t === "pdu" || _DW_WF_DEAD.test(E.q.t)) return;
      const t = E.q.t, n = add({id:"Q:" + E.key, E, rack:R.id, it:r, role:t === "switch" || t === "router" ? "sw" : t === "nvr" ? "nvr" : "unit", name:E.name, lb:({switch:"Switch", router:"Router", nvr:"NVR / recorder", server:"Server", storage:"Storage"})[t] || "Rack equipment", core:t === "router" || t === "server" || t === "nvr" || t === "storage"});
      n.src = E.q.pf === "AB" && end.B ? [end.A, end.B] : E.q.pf === "B" && end.B ? [end.B] : [end.A];
      if(hasB && !E.q.pf) loose++;
    });
    if(loose) W.notes.push(`${loose} unit${loose === 1 ? "" : "s"} in ${R.name} ${loose === 1 ? "has" : "have"} no PSU feed set and ${loose === 1 ? "is" : "are"} taken on side A.`);
  });
  // 3 · the supply of each thing
  const srcOf = id => { const x = M.byId[id]; if(!x) return null; const n = N["I:" + id]; return !n ? null : n.role === "rack" ? n.out : n.id; };
  const feedBy = it => (cab[it.id] || []).filter(c => c.pw && isSrc(M.byId[c.o])).map(c => c.o);
  (W.feeds || []).forEach(({r, R, fa, fb, p}) => {
    const a = p.db ? srcOf(p.db) : null, b = p.db2 ? srcOf(p.db2) : null, cs = feedBy(r).filter(o => !(dwKind(M.byId[o].k) || {}).rack).map(srcOf).filter(Boolean);
    fa.src = a ? [a] : cs.length ? [cs[0]] : b ? [b] : []; if(!fa.src.length){ fa.ext = true; R.ext = true; }
    if(fb){ fb.src = b ? [b] : cs.length > 1 ? [cs[1]] : fa.src.slice(); if(!fb.src.length) fb.ext = true; }
  });
  const rackSw = rid => M.sws.filter(s => s.E && s.E.rack.id === rid).map(s => s.key), swSet = it => {
    const S = dwRkDevSw(M, it); if(S.sw) return {ids:[S.sw.key], how:"set"};
    const pp = S.T && S.T.path.find(X => X.E); if(pp){ const L = rackSw(pp.E.rack.id); if(L.length) return {ids:L, how:"panel", rack:pp.E.rack}; }
    if(S.name) return {ids:[], how:"lost", name:S.name};
    const dc = (cab[it.id] || []).filter(c => !c.pw && !/^(alm|fire|spk)/.test(c.t || "")).map(c => M.byId[c.o]).filter(Boolean);
    const sw = dc.find(x => x.k === "net_sw"); if(sw) return {ids:["I:" + sw.id], how:"cable"};
    const rk = dc.find(x => (dwKind(x.k) || {}).rack); if(rk){ const L = rackSw(rk.id); if(L.length) return {ids:L, how:"cable", rack:rk}; }
    return {ids:[], how:""};
  };
  let many = 0, own = 0;
  list.forEach(n => {
    if(n.hide || n.role === "rack" || n.E) return;
    const it = n.it, p = it.p || {}, K = dwKind(it.k), pan = dwMepIsPanel(it), poe = dwRkPoe(it).w > 0;
    const S = n.role === "sw" ? {ids:[]} : swSet(it); n.net = S.ids.filter(has); if(S.ids.length > 1) many++;
    if(n.out){ n.free = true; return; }
    if(pan){
      n.src = [p.fed, p.fed2].map(srcOf).filter(x => x && x !== n.id); if(!n.src.length){ if(n.role === "gen") n.free = true; else { const c = feedBy(it).filter(o => o !== it.id && M.byId[o].k === "pw_gen").map(srcOf); n.src = c.filter(Boolean); if(!n.src.length) n.ext = true; } }
      return;
    }
    n.src = [p.db, p.db2].map(x => x ? srcOf(x) : null).filter((x, i, a) => x && a.indexOf(x) === i);
    if(!n.src.length) n.src = feedBy(it).map(srcOf).filter(x => x && x !== n.id).slice(0, 1);
    if(n.src.length) return;
    if(n.role === "ups"){ n.ext = true; return; }
    if(poe && n.net.length){ n.src = n.net.slice(); n.via = "poe"; return; }
    const H = _DW_WF_HEAD[K.sys]; if(H && H[1].indexOf(it.k) < 0){ const h = _dwrkHeadOf(M, it, H[0], H[1]).h; if(h && has("I:" + h.id)){ n.src = ["I:" + h.id]; n.via = "head"; return; } }
    n.unk = true; if(n.batt) own++;
  });
  if(many) W.notes.push(`${many} device${many === 1 ? " is" : "s are"} joined to a rack with several switches but not to a port, so ${many === 1 ? "it stops" : "they stop"} only when all of them do. Patch ${many === 1 ? "it" : "them"} for the exact answer.`);
  // 4 · recorders of cameras, and the network of what sits in a rack
  list.forEach(n => {
    if(n.cam){ const R = dwRkNvrOf(M, n.it); if(R.N && N[R.N.key]) n.rec = R.N.key; }
    if(n.E && n.role !== "sw" && n.role !== "ups" && n.role !== "pdu") n.net = rackSw(n.it.id).filter(has);
  });
  // 5 · links between switches
  const A = W.adj, link = (a, b) => { if(!has(a) || !has(b) || a === b) return false; (A[a] = A[a] || new Set()).add(b); (A[b] = A[b] || new Set()).add(a); return true; }, own2 = {};
  M.sws.forEach(s => {
    if(s.it){ const S = swSet(s.it); if(S.how === "set" && link(s.key, S.ids[0])) own2[s.key] = own2[S.ids[0]] = true; return; }
    Object.keys(M.at).forEach(ep => {
      if(ep.indexOf("E:" + s.E.rack.id + ":" + s.E.qid + ":") !== 0) return;
      let at = ep, prev = null, k = 0;
      while(k++ < 7){
        const l = (M.at[at] || []).find(x => x !== prev && _dwrkOther(x, at).indexOf("E:") === 0); if(!l) break;
        prev = l; at = _dwrkOther(l, at); const X = dwRkEp(M, at); if(!X.E) break;
        if(X.E.q.t === "switch" || X.E.q.t === "router"){ if(link(s.key, "Q:" + X.E.key)) own2[s.key] = own2["Q:" + X.E.key] = true; break; }
      }
    });
  });
  const joined = (a, b) => a.some(x => b.some(y => A[x] && A[x].has(y)));
  let mesh = 0;
  M.racks.forEach(r => { const L = rackSw(r.id); for(let i = 0; i < L.length; i++) for(let j = i + 1; j < L.length; j++) if(!own2[L[i]] || !own2[L[j]]){ if(link(L[i], L[j])) mesh++; } });
  if(mesh) W.notes.push("Switches in one rack with no patch lead drawn between them are taken as joined to each other.");
  M.racks.forEach(r => {
    const a = rackSw(r.id), u = _dwrkNorm((r.p || {}).up), t = u && M.racks.find(x => x !== r && _dwrkNorm(x.tag) === u); if(!t) return;
    const b = rackSw(t.id); if(!joined(a, b)) a.forEach(x => b.forEach(y => link(x, y)));
  });
  (d.cables || []).forEach(c => {
    if(pwC(c) || !c.from || !c.to) return; const S = id => { const x = M.byId[id], K = x && dwKind(x.k); return !K ? [] : x.k === "net_sw" ? ["I:" + id] : K.rack ? rackSw(id) : []; }, a = S(c.from), b = S(c.to);
    if(a.length && b.length && !joined(a, b)) a.forEach(x => b.forEach(y => link(x, y)));
  });
  // the middle of the network: racks with servers, recorders or a router, else the rack the others go up to
  const mid = new Set(); list.forEach(n => { if(n.core) (n.role === "sw" ? [n.id] : n.net).forEach(x => mid.add(x)); if(n.role === "nvr" && !n.E) n.net.forEach(x => mid.add(x)); });
  if(!mid.size) M.racks.forEach(r => { if(!(r.p || {}).up && M.racks.some(x => _dwrkNorm((x.p || {}).up) === _dwrkNorm(r.tag) && x !== r)) rackSw(r.id).forEach(x => mid.add(x)); });
  W.mid = mid;
  W.parts = list.filter(n => !n.hide && /^(ups|board|gen|sw|nvr|rack|pdu|head)$/.test(n.role) || n.role === "unit" && n.core);
  // v342: boards set as fed from each other had no power at all, and what hangs
  // on them was left out without a word. One of them counts as fed from outside.
  for(let k = 0; k < 50; k++){
    const v = dwWfLevels(W, {dead:true}).v, seen = []; let n = list.find(x => !v[x.id] && x.src.length); if(!n) break;
    while(n && !seen.includes(n)){ seen.push(n); n = N[n.src[0]]; } if(!n) break;
    const L = seen.slice(seen.indexOf(n)), t = L.find(x => x.role === "board") || L.find(x => !x.hide) || n, nm = L.filter(x => !x.hide && x !== t).map(x => x.name);
    t.src = []; t.ext = true; if(t.role === "rack") t.ext = false;
    W.notes.push(nm.length ? `${t.name} and ${nm.join(", ")} are set as fed from each other, so ${t.name} is taken as fed from the city power. Correct "Fed from".` : `${t.name} is set as fed from itself, so it is taken as fed from the city power. Correct "Fed from".`);
  }
  W.base = dwWfLevels(W, {}); W.unk = list.filter(n => n.unk); W.ownB = own;
  // v342: what gets its power only through something with an unknown supply is unknown too, not "keeps working"
  { const v = dwWfLevels(W, {dead:true, unk0:true}).v; list.forEach(n => { if(!n.unk && !n.free && !v[n.id]) n.unkUp = true; }); }
  W.unkUp = list.filter(n => n.unkUp && !n.hide && n.role !== "rack");
  return W;
}
// ── One failure ─────────────────────────────────────────────────────────────
// Power of every node: 2 normal, 1 from a battery, 0 none. sc: {fail:[ids],
// city, dead (batteries empty)}
function dwWfLevels(W, sc){
  const F = new Set(sc.fail || []), v = {}, L = W.list; L.forEach(n => { v[n.id] = 0; });
  for(let k = 0, ch = true; ch && k < L.length + 2; k++){
    ch = false;
    for(const n of L){
      if(F.has(n.id) || (n.rack && F.has(n.rack))) continue;
      let x = 0; if(n.src.length){ for(const s of n.src) if(v[s] > x) x = v[s]; } else if(n.free || (n.unk && !sc.unk0) || (n.ext && !sc.city)) x = 2;
      if(!x && n.batt && !sc.dead) x = 1;
      if(x > v[n.id]){ v[n.id] = x; ch = true; }
    }
  }
  // which switches still reach each other
  const g = {}; let c = 0;
  L.forEach(n => { if(n.role !== "sw" || !v[n.id] || g[n.id]) return; c++; const q = [n.id]; g[n.id] = c; while(q.length){ const a = q.pop(); (W.adj[a] || []).forEach(b => { if(v[b] && !g[b]){ g[b] = c; q.push(b); } }); } });
  return {v, g};
}
function _dwWfMeet(R, a, b){ return a.some(x => R.g[x] && b.some(y => R.g[y] === R.g[x])); }
// st: "fail" itself · "off" no power · "cut" no network · "rec" not recorded ·
// "batt" on a battery · "ok" · "unk" its supply is not on the drawing
function dwWfRun(W, sc){
  const R = dwWfLevels(W, sc), B = W.base, F = new Set(sc.fail || []), st = {}, why = {}, mid = Array.from(W.mid || []);
  const nm = id => (W.N[id] || {}).name || "", cause = n => { let c = n, k = 0; while(k++ < 12){ if(F.has(c.id)) return c.name; if(c.rack && F.has(c.rack)) return nm(c.rack); const s = c.src.find(x => !R.v[x]); if(!s) return c.ext ? "the city power" : c.name; c = W.N[s]; if(!c.hide) return c.name; } return ""; };
  W.list.forEach(n => {
    if(n.hide) return; const id = n.id, v = R.v[id];
    if(F.has(id)){ st[id] = "fail"; return; }
    if(!v){ if(B.v[id]){ st[id] = "off"; why[id] = n.via === "poe" ? `PoE from ${cause(n)}` : n.via === "head" ? `through ${cause(n)}` : F.has(n.rack) ? `inside ${nm(n.rack)}` : `fed from ${cause(n) === n.name ? "the city power" : cause(n)}`; } else st[id] = "unk"; return; }
    if(n.net.length && n.net.some(x => B.g[x])){
      if(!n.net.some(x => R.g[x])){ st[id] = "cut"; why[id] = `its switch ${n.net.map(nm)[0]} is off`; return; }
      if(!n.rec && mid.length && _dwWfMeet(B, n.net, mid) && !_dwWfMeet(R, n.net, mid)){ st[id] = "cut"; why[id] = "the way to the main rack is cut"; return; }
    }
    if(n.rec){
      const rv = R.v[n.rec], rn = W.N[n.rec];
      if(!rv && B.v[n.rec]){ st[id] = "rec"; why[id] = `${rn.name} is off`; return; }
      if(rn.net.length && n.net.length && _dwWfMeet(B, n.net, rn.net) && !_dwWfMeet(R, n.net, rn.net)){ st[id] = "rec"; why[id] = `the way to ${rn.name} is cut`; return; }
    }
    st[id] = v === 1 && !n.free ? "batt" : n.unk || n.unkUp ? "unk" : "ok";
  });
  // a rack is only as well as what is in it
  W.list.forEach(n => {
    if(n.role !== "rack" || st[n.id] === "fail") return;
    const L = W.list.filter(x => x.rack === n.id && !x.hide), off = L.filter(x => st[x.id] === "off" || st[x.id] === "fail").length, any = L.filter(x => st[x.id] === "cut" || st[x.id] === "rec").length;
    if(L.length) st[n.id] = off === L.length ? "off" : off || any ? "part" : L.some(x => st[x.id] === "batt") ? "batt" : "ok"; if(off) why[n.id] = `${off} of ${L.length} units off`;
  });
  const G = {off:[], cut:[], batt:[], unk:[]};
  W.list.forEach(n => { if(n.hide || n.role === "rack") return; const s = st[n.id]; if(s === "off") G.off.push(n); else if(s === "cut" || s === "rec") G.cut.push(n); else if(s === "batt") G.batt.push(n); else if(s === "unk") G.unk.push(n); });
  const locks = G.off.filter(n => n.it && !n.E && (n.it.k === "acs_door" ? dwDoorOpts(n.it).lock !== false && dwDoorOpts(n.it).lockType === "Maglock" : n.it.k === "acs_lock" && /mag/i.test((n.it.p || {}).m || "")));
  return {R, st, why, G, locks, score:G.off.length * 2 + G.cut.length};
}
// Every single failure in turn, the worst first
function dwWfRank(W){
  return W.parts.map(n => { const R = dwWfRun(W, {fail:[n.id]}); return {n, off:R.G.off.length, cut:R.G.cut.length, score:R.score}; }).filter(x => x.score).sort((a, b) => b.score - a.score || _dwrkCmp(a.n.name, b.n.name));
}
// "10 cameras, 2 card readers"
function dwWfSum(L){
  const by = {}; L.forEach(n => { by[n.lb] = (by[n.lb] || 0) + 1; });
  return Object.keys(by).sort((a, b) => by[b] - by[a]).map(k => `${by[k]} \u00D7 ${k}`).join(", ");
}

// ════════════════════════════════════════════════════════════════════════════
//  THE PLAN VIEW: a canvas with the plan, one finger to move, two to zoom
// ════════════════════════════════════════════════════════════════════════════
const _dwPvIm = {};
function _dwPvImg(url, cb){
  const c = _dwPvIm.url === url ? _dwPvIm : null; if(c) { if(!c.ok) c.cb.push(cb); return c.ok ? c.im : null; }
  const im = new Image(); Object.assign(_dwPvIm, {url, im, ok:false, cb:[cb]}); im.onload = () => { if(_dwPvIm.im === im){ _dwPvIm.ok = true; _dwPvIm.cb.splice(0).forEach(f => f()); } }; im.src = url; return null;
}
class DwPvPaint extends DwCvPaint {
  constructor(cx, k, H, need){ super(cx, k, H); this.need = need; }
  style(o){ const s = Object.assign({}, o); s.lw = (s.lw || 0.25) * 2.4; if(s.dash) s.dash = s.dash.map(v => v * 2.4); super.style(s); }
  image(src, x, y, w, h){ const im = src && src.url && _dwPvImg(src.url, () => this.need && this.need()); if(im) try{ this.c.drawImage(im, this.X(x), this.Y(y + h), w * this.k, h * this.k); }catch(e){} }
  clip(x, y, w, h){ this.c.save(); this.c.beginPath(); this.c.rect(this.X(x), this.Y(y + h), w * this.k, h * this.k); this.c.clip(); }
  unclip(){ this.c.restore(); }
}
// Where to look: the devices, with some of the plan around them
function dwPvExt(d, items){
  const u = dwUpm(d) || 0, b = {minX:1e99, minY:1e99, maxX:-1e99, maxY:-1e99}; (items || []).forEach(it => { const c = dwItemCenter(it, d); b.minX = Math.min(b.minX, c[0]); b.maxX = Math.max(b.maxX, c[0]); b.minY = Math.min(b.minY, c[1]); b.maxY = Math.max(b.maxY, c[1]); });
  const e = dwRefExt(d); if(b.minX > b.maxX) return e;
  const m = Math.max((b.maxX - b.minX) * 0.14, (b.maxY - b.minY) * 0.14, u ? 3 * u : (e.maxX - e.minX) * 0.06);
  return {minX:b.minX - m, minY:b.minY - m, maxX:b.maxX + m, maxY:b.maxY + m};
}
// The painting itself, on any canvas. o: {d, bg, lay, items (drawn by the
// caller), px (smallest symbol radius on screen), paint(P, db, view)}
function dwPvKit(o){
  const pv = {o, d:o.d, base:null, need:() => {}}, lo = o.px || 7;
  const mine = new Set((o.items || []).map(x => x.id)), rest = Object.assign({}, o.d, {items:(o.d.items || []).filter(x => !mine.has(x.id))});
  pv.xf = (S, cx, cy, W, H) => ({k:S, X:x => W / 2 + (x - cx) * S, Y:y => H / 2 + (y - cy) * S});
  pv.boost = S => { const px = dwSymR(pv.d) * S; return px >= lo ? 1 : Math.min(128, lo / Math.max(1e-9, px)); };
  pv.dbOf = S => { const b = pv.boost(S); return b === 1 ? pv.d : Object.assign({}, pv.d, {sym:(Number(pv.d.sym) || 6) * b, txt:(Number(pv.d.txt) || 2.2) * b}); };
  // the quiet part: building, plan and cables, faded so that the devices stand out
  pv.paintBase = (g, k, S, cx, cy, W, H, fade) => {
    const P = new DwPvPaint(g, k, H, () => { pv.base = null; pv.need(); }), xf = pv.xf(S, cx, cy, W, H), V = {sys:null, notes:false, zones:true, tray:true, lay:pv.o.lay || null};
    g.fillStyle = "#fff"; g.fillRect(0, 0, W * k, H * k);
    try{ dwPaintPlan(P, rest, o.bg, xf, {x:0, y:0, w:W, h:H}, {view:V, cov:false, cab:false, lbl:false}); }catch(e){ console.warn("plan", e); }
    const db = pv.dbOf(S); (pv.d.cables || []).forEach(c => { try{ dwPaintPrims(P, dwCablePrims(c, db, {label:false}), xf); }catch(e){} });
    if(fade !== 0){ g.fillStyle = `rgba(255,255,255,${fade == null ? 0.45 : fade})`; g.fillRect(0, 0, W * k, H * k); }
  };
  pv.paintTop = (g, k, S, cx, cy, W, H) => { const P = new DwPvPaint(g, k, H), xf = pv.xf(S, cx, cy, W, H); o.paint(P, pv.dbOf(S), {xf, S, W, H, g, k, boost:pv.boost(S)}); };
  return pv;
}
// The same in a screen area, moved and zoomed by hand. o also has tap(item).
function dwPvNew(stage, o){
  const cv = document.createElement("canvas"); cv.className = "pv-cv"; stage.insertBefore(cv, stage.firstChild);
  const pv = Object.assign(dwPvKit(o), {cv, S:1, cx:0, cy:0, W:300, H:200, k:Math.min(2.5, window.devicePixelRatio || 1), ptr:new Map(), dead:false});
  pv.size = () => {
    const W = Math.max(50, stage.clientWidth), H = Math.max(50, stage.clientHeight); if(W === pv.W && H === pv.H && cv.width) return;
    pv.W = W; pv.H = H; cv.width = Math.round(W * pv.k); cv.height = Math.round(H * pv.k); cv.style.width = W + "px"; cv.style.height = H + "px"; pv.base = null; pv.fit();
  };
  pv.fit = () => { const e = dwPvExt(pv.d, o.items); pv.S = Math.min(pv.W / Math.max(1e-9, e.maxX - e.minX), pv.H / Math.max(1e-9, e.maxY - e.minY)); pv.S0 = pv.S; pv.cx = (e.minX + e.maxX) / 2; pv.cy = (e.minY + e.maxY) / 2; pv.base = null; pv.need(); };
  pv.need = () => { if(pv.raf || pv.dead) return; pv.raf = requestAnimationFrame(() => { pv.raf = 0; if(!pv.dead) pv.draw(); }); };
  pv.draw = () => {
    const g = cv.getContext("2d"), k = pv.k, B = pv.base, same = B && B.S === pv.S && B.cx === pv.cx && B.cy === pv.cy;
    if(!B || (!same && !pv.moving)){
      const c = B ? B.c : document.createElement("canvas"); c.width = cv.width; c.height = cv.height; pv.paintBase(c.getContext("2d"), k, pv.S, pv.cx, pv.cy, pv.W, pv.H, o.fade); pv.base = {c, S:pv.S, cx:pv.cx, cy:pv.cy};
      g.drawImage(c, 0, 0);
    } else if(same) g.drawImage(B.c, 0, 0);
    else { const r = pv.S / B.S, x = pv.W / 2 + (B.cx - pv.cx) * pv.S - pv.W / 2 * r, y = pv.H / 2 - (B.cy - pv.cy) * pv.S - pv.H / 2 * r; g.fillStyle = "#fff"; g.fillRect(0, 0, cv.width, cv.height); g.drawImage(B.c, x * k, y * k, cv.width * r, cv.height * r); }
    pv.paintTop(g, k, pv.S, pv.cx, pv.cy, pv.W, pv.H);
  };
  pv.go = (it, z) => { const c = dwItemCenter(it, pv.d); pv.cx = c[0]; pv.cy = c[1]; if(z) pv.S = Math.max(pv.S, pv.S0 * z); pv.need(); };
  pv.zoom = (f, sx, sy) => { const S = Math.max(pv.S0 * 0.3, Math.min(pv.S0 * 80, pv.S * f)), x = sx == null ? pv.W / 2 : sx, y = sy == null ? pv.H / 2 : sy, wx = pv.cx + (x - pv.W / 2) / pv.S, wy = pv.cy - (y - pv.H / 2) / pv.S; pv.S = S; pv.cx = wx - (x - pv.W / 2) / S; pv.cy = wy + (y - pv.H / 2) / S; pv.need(); };
  pv.settle = () => { clearTimeout(pv.st); pv.st = setTimeout(() => { pv.moving = false; pv.need(); }, 140); };
  pv.free = () => { pv.dead = true; if(pv.raf) cancelAnimationFrame(pv.raf); clearTimeout(pv.st); pv.base = null; cv.remove(); };
  const at = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  cv.addEventListener("pointerdown", e => { try{ cv.setPointerCapture(e.pointerId); }catch(x){} pv.ptr.set(e.pointerId, at(e)); if(pv.ptr.size === 1){ pv.p0 = at(e); pv.far = false; } else pv.far = true; });
  cv.addEventListener("pointermove", e => {
    const a = pv.ptr.get(e.pointerId); if(!a) return; const b = at(e), L = Array.from(pv.ptr.entries());
    if(L.length === 1){ if(!pv.far && Math.hypot(b[0] - pv.p0[0], b[1] - pv.p0[1]) < 7) return; pv.far = true; pv.moving = true; pv.cx -= (b[0] - a[0]) / pv.S; pv.cy += (b[1] - a[1]) / pv.S; }
    else { const q = L.find(x => x[0] !== e.pointerId)[1], d0 = Math.hypot(a[0] - q[0], a[1] - q[1]), d1 = Math.hypot(b[0] - q[0], b[1] - q[1]); pv.moving = true; pv.cx -= (b[0] - a[0]) / 2 / pv.S; pv.cy += (b[1] - a[1]) / 2 / pv.S; if(d0 > 8) pv.zoom(d1 / d0, (b[0] + q[0]) / 2, (b[1] + q[1]) / 2); }
    pv.ptr.set(e.pointerId, b); pv.need(); pv.settle();
  });
  const up = e => {
    const was = pv.ptr.size; pv.ptr.delete(e.pointerId); if(e.type !== "pointerup" || was !== 1 || pv.far || !o.tap) return;
    const p = at(e), db = pv.dbOf(pv.S), xf = pv.xf(pv.S, pv.cx, pv.cy, pv.W, pv.H), R = dwSymR(db); let best = null, bd = 26;
    (o.items || []).forEach(it => { const c = _dwPvAt(it, db, R), q = Math.hypot(xf.X(c[0]) - p[0], pv.H - xf.Y(c[1]) - p[1]); if(q < bd){ bd = q; best = it; } }); o.tap(best);
  };
  cv.addEventListener("pointerup", up); cv.addEventListener("pointercancel", up);
  cv.addEventListener("wheel", e => { e.preventDefault(); const p = at(e); pv.moving = true; pv.zoom(Math.exp(-e.deltaY * 0.0015), p[0], p[1]); pv.settle(); }, {passive:false});
  pv.size(); return pv;
}
// The drawn place of a symbol (a camera on a pole stands beside it)
function _dwPvAt(it, d, R){ const c = dwItemCenter(it, d); if(!(it.p && it.p.pole)) return c; R = dwItR(it, d); const a = (Number(it.a) || 0) * Math.PI / 180; return [c[0] + 1.35 * R * Math.cos(a), c[1] + 1.35 * R * Math.sin(a)]; }
// A name beside a symbol, on a white edge so that it reads over the plan. It
// takes the first side with room (V.lb keeps the places taken), else it is
// left out: zooming in brings it back.
function _dwPvTag(V, s, x, y, r, col, bold, must){
  const g = V.g, px = 11 * V.k; if(!s) return; g.save(); g.font = `${bold ? 700 : 600} ${px}px Inter, "IBM Plex Sans Arabic", Arial, sans-serif`;
  const w = g.measureText(s).width / V.k, T = V.lb || (V.lb = []), hit = b => T.some(q => b[0] < q[2] && b[2] > q[0] && b[1] < q[3] && b[3] > q[1]);
  const p = [[x + r, y], [x - r - w, y], [x - w / 2, y - r - 5], [x - w / 2, y + r + 7]].map(q => [q[0], q[1] - 6, q[0] + w, q[1] + 6]).find(b => !hit(b)) || (must ? [x + r, y - 6, x + r + w, y + 6] : null);
  if(!p){ g.restore(); return; } T.push(p); x = p[0]; y = p[1] + 6; g.textBaseline = "middle"; g.lineJoin = "round"; g.lineWidth = 3.2 * V.k; g.strokeStyle = "rgba(255,255,255,.95)"; g.fillStyle = col; g.strokeText(s, x * V.k, (V.H - y) * V.k); g.fillText(s, x * V.k, (V.H - y) * V.k); g.restore();
}

// ════════════════════════════════════════════════════════════════════════════
//  THE SCREEN
// ════════════════════════════════════════════════════════════════════════════
const DW_WF_C = {fail:"#111827", off:"#C62828", cut:"#B45309", rec:"#B45309", part:"#B45309", batt:"#1565C0", ok:"#8A97A6", unk:"#8A97A6"};
const DW_WF_LB = {fail:"Failed", off:"Stops", cut:"Cut off", rec:"Not recorded", part:"Partly off", batt:"On battery", ok:"Keeps working", unk:"Supply not on the drawing"};
let _wf = null;
function dwWfOpen(id){
  const E = _dwE; if(!E) return; const d = E.d, W = dwWfModel(d);
  if(!W.parts.length) return toast("Nothing here feeds or connects anything yet. Draw a UPS, a board, a switch or a rack first");
  const items = Array.from(new Set(W.list.filter(n => !n.hide && n.it).map(n => n.it)));
  const L = dwLayOpen("dwWf", "What if it fails?", [d.sheetNo, dwTitleOf(d)].filter(Boolean).join(" \u00B7 "), {cls:"wf", act:`<button type="button" class="dw-save" onclick="dwWfPdf()">\u2B07 PDF</button>`,
    stage:`<div class="dw-zm"><button type="button" aria-label="Zoom in" onclick="dwWfZoom(1.5)">+</button><button type="button" aria-label="Zoom out" onclick="dwWfZoom(1/1.5)">\u2212</button><button type="button" aria-label="Fit" onclick="dwWfZoom(0)">\u2922</button></div>`,
    onSize:() => { if(_wf) _wf.pv.size(); }, onClose:() => { const V = _wf; _wf = null; if(V) V.pv.free(); }});
  const V = _wf = {E, d, W, L, a:"", b:"", two:false, dead:false, open:{}, rank:dwWfRank(W)};
  V.pv = dwPvNew(L.stage, {d, bg:E.bg, lay:E.view.lay, items, paint:(P, db, X) => _wfPaint(V, P, db, X), tap:it => _wfTap(it)});
  const want = id && (W.N["I:" + id] || W.N[id]); V.a = want && W.parts.includes(want) ? want.id : V.rank.length ? V.rank[0].n.id : W.parts[0].id;
  _wfGo();
}
function _wfSc(V){ const f = [V.a, V.two ? V.b : ""].filter(Boolean); return {fail:f.filter(x => x !== DW_WF_CITY), city:f.includes(DW_WF_CITY), dead:V.dead}; }
function _wfGo(){ const V = _wf; if(!V) return; V.X = dwWfRun(V.W, _wfSc(V)); _wfCtl(); V.pv.need(); }
function dwWfSet(k, v){ const V = _wf; if(!V) return; V[k] = v; if(k === "a") V.dead = false; V.hit = null; V.say = ""; _wfGo(); }      // v347: the line about the device tapped before stayed, with its state from the failure before
function dwWfOne(id){ const V = _wf; if(!V) return; V.two = false; dwWfSet("a", id); }
function dwWfZoom(f){ const V = _wf; if(!V) return; if(f) V.pv.zoom(f); else V.pv.fit(); }
function dwWfMore(k){ const V = _wf; if(!V) return; V.open[k] = !V.open[k]; _wfCtl(); }
function dwWfFind(id){ const V = _wf, n = V && V.W.N[id]; if(!n || !n.it) return; V.hit = n.it.id; V.say = _wfSay(V, n); const e = document.getElementById("wfSay"); if(e){ e.innerHTML = V.say; e.style.display = ""; } V.pv.go(n.it, 2.5); }
function _wfTap(it){ const V = _wf; if(!V) return; V.hit = it ? it.id : null; const n = it && V.W.N["I:" + it.id]; V.say = n ? _wfSay(V, n) : ""; const e = document.getElementById("wfSay"); if(e){ e.innerHTML = V.say; e.style.display = V.say ? "" : "none"; } V.pv.need(); }
function _wfSay(V, n){
  const s = V.X.st[n.id], can = V.W.parts.includes(n) && s !== "fail";
  return `<b>${_dwEsc(n.name)}</b> \u00B7 ${_dwEsc(n.lb)} \u00B7 <span class="wf-${s}">${DW_WF_LB[s] || ""}</span>${V.X.why[n.id] ? ` (${_dwEsc(V.X.why[n.id])})` : ""}${can ? ` <button type="button" class="btn btn-sm btn-secondary" onclick="dwWfSet('a',${jsArg(n.id)})">Fail this one</button>` : ""}`;
}
const _DW_WF_GR = [["ups", "UPS"], ["board", "Boards and transformers"], ["gen", "Generators"], ["rack", "Whole racks"], ["pdu", "Rack PDUs"], ["sw", "Switches and routers"], ["nvr", "Recorders"], ["unit", "Servers and storage"], ["head", "Controllers and panels"]];
function _wfOpts(V, cur, none){
  return (none ? `<option value="">${none}</option>` : "") + `<option value="${DW_WF_CITY}" ${cur === DW_WF_CITY ? "selected" : ""}>City power, everywhere</option>` + _DW_WF_GR.map(([k, lb]) => {
    const L = V.W.parts.filter(n => n.role === k).sort((a, b) => _dwrkCmp(a.name, b.name)); return L.length ? `<optgroup label="${lb}">${L.map(n => `<option value="${_dwEsc(n.id)}" ${n.id === cur ? "selected" : ""}>${_dwEsc(n.name)}</option>`).join("")}</optgroup>` : ""; }).join("");
}
function _wfList(V, k, L, title, cls){
  if(!L.length) return ""; const all = V.open[k], n = all ? L.length : 6;
  return `<div class="wf-g"><div class="wf-gh"><i class="wf-dot ${cls}"></i><b>${L.length}</b> ${title}</div><div class="dwx-n">${_dwEsc(dwWfSum(L))}</div>
    <div class="wf-l">${L.slice(0, n).map(x => `<button type="button" onclick="dwWfFind(${jsArg(x.id)})"><b>${_dwEsc(x.name)}</b><span>${_dwEsc(V.X.why[x.id] || (V.X.st[x.id] === "batt" ? "still on, from a battery" : x.lb))}</span></button>`).join("")}</div>
    ${L.length > 6 ? `<button type="button" class="btn btn-sm btn-ghost" onclick="dwWfMore('${k}')">${all ? "Show fewer" : `Show all ${L.length}`}</button>` : ""}</div>`;
}
function dwWfHead(V){
  const X = V.X, nm = [V.a, V.two ? V.b : ""].filter(Boolean).map(id => id === DW_WF_CITY ? "the city power" : (V.W.N[id] || {}).name).join(" and "), n = X.G.off.length, c = X.G.cut.length, b = X.G.batt.length;
  const s = n ? `${n} ${n === 1 ? "thing stops" : "things stop"}` : c ? "Nothing loses its power" : b ? "Nothing stops while the batteries last" : "Nothing else stops";
  return {nm, s, t:[c ? `${c} cut off or not recorded` : "", n || c ? b ? `${b} running on a battery` : "" : ""].filter(Boolean).join(", ")};
}
function _wfCtl(){
  const V = _wf; if(!V) return; const X = V.X, H = dwWfHead(V), W = V.W, keep = V.L.ctl.scrollTop, hasB = X.G.batt.length || V.dead;
  V.L.ctl.innerHTML = `
    <label class="dwx-f"><span>What fails</span><select id="wfA" onchange="dwWfSet('a',this.value)">${_wfOpts(V, V.a)}</select></label>
    ${V.two ? `<label class="dwx-f"><span>And at the same time</span><select id="wfB" onchange="dwWfSet('b',this.value)">${_wfOpts(V, V.b, "Choose the second one")}</select></label>` : `<div class="dwx-btns"><button type="button" class="btn btn-sm btn-ghost" onclick="dwWfSet('two',true)">\uFF0B Another one at the same time</button></div>`}
    ${hasB ? `<label class="wf-ck"><input type="checkbox" ${V.dead ? "checked" : ""} onchange="dwWfSet('dead',this.checked)"> After the batteries are empty</label>` : ""}
    <div class="wf-sum ${X.G.off.length ? "bad" : X.G.cut.length ? "mid" : "good"}" role="status"><b>${H.s}</b>${H.t ? `<span>${H.t}</span>` : ""}</div>
    <div class="dwx-n" id="wfSay" ${V.say ? "" : `style="display:none"`}>${V.say || ""}</div>
    ${_wfList(V, "off", X.G.off, "stop", "off")}${_wfList(V, "cut", X.G.cut, "powered, but cut off or not recorded", "cut")}${_wfList(V, "batt", X.G.batt, "still on, from a battery", "batt")}
    ${X.locks.length ? `<div class="wf-warn">\u{1F513} A maglock lets go when its power stops: ${_dwEsc(X.locks.slice(0, 8).map(n => (n.it.p || {}).dname || n.name).join(", "))}${X.locks.length > 8 ? ` and ${X.locks.length - 8} more` : ""} would be unlocked, unless the lock has its own battery.</div>` : ""}
    ${V.rank.length ? `<div class="dwx-h">Worst single failures</div><div class="wf-r">${V.rank.slice(0, V.open.rank ? 40 : 6).map(r => `<button type="button" class="${r.n.id === V.a && !V.two ? "on" : ""}" onclick="dwWfOne(${jsArg(r.n.id)})"><b>${_dwEsc(r.n.name)}</b><span class="wf-bar"><i style="width:${Math.max(3, Math.round(r.score * 100 / V.rank[0].score))}%"></i></span><span>${r.off}${r.cut ? ` + ${r.cut}` : ""}</span></button>`).join("")}</div>
      ${V.rank.length > 6 ? `<button type="button" class="btn btn-sm btn-ghost" onclick="dwWfMore('rank')">${V.open.rank ? "Show fewer" : `Show ${Math.min(40, V.rank.length)}`}</button>` : ""}<div class="dwx-n">Stopped + cut off, when that one alone fails.</div>` : ""}
    ${_wfNotes(V)}`;
  V.L.ctl.scrollTop = keep;
}
function _wfNoteList(V){
  const W = V.W, out = [], U = W.unk;
  if(U.length) out.push(`${U.length} device${U.length === 1 ? " has" : "s have"} no supply on the drawing, so ${U.length === 1 ? "it is" : "they are"} left out: ${U.slice(0, 10).map(n => n.name).join(", ")}${U.length > 10 ? " and " + (U.length - 10) + " more" : ""}. Set "Fed from", patch ${U.length === 1 ? "it" : "them"} to a switch or draw a power cable.${(W.unkUp || []).length ? ` What gets its power through ${U.length === 1 ? "it" : "them"} is not known either: ${W.unkUp.slice(0, 10).map(n => n.name).join(", ")}${W.unkUp.length > 10 ? " and " + (W.unkUp.length - 10) + " more" : ""}.` : ""}`);
  const ex = W.list.filter(n => n.role === "rack" && n.ext).map(n => n.name); if(ex.length) out.push(`${ex.join(", ")}: the board that feeds ${ex.length === 1 ? "it" : "them"} is not set, so ${ex.length === 1 ? "it counts" : "they count"} as fed straight from the city power.`);
  // v347: a board fed from another floor was taken as fed from the city power without a word, even when a UPS there feeds it
  const fl = W.list.filter(n => n.ext && n.it && !n.E && n.role !== "rack" && !(n.it.p || {}).fed && (n.it.p || {}).fedTag); if(fl.length) out.push(`${fl.map(n => `${n.name} is fed from ${n.it.p.fedTag}`).join(", ")} on another floor, which is not on this plan, so ${fl.length === 1 ? "it counts" : "they count"} as fed from the city power here.`);
  return out.concat(W.notes, ["A failed UPS gives nothing out, not even through its bypass. How long a battery lasts is not worked out here."]);
}
function _wfNotes(V){ return `<details class="wf-n"><summary>What this rests on</summary><ul>${_wfNoteList(V).map(t => `<li>${_dwEsc(t)}</li>`).join("")}</ul></details>`; }
// The devices in their colours, and a line from each to what let it down
function _wfPaint(V, P, db, X){
  const S = V.X.st, W = V.W, R = dwSymR(db), xf = X.xf, list = V.pv.o.items, at = it => _dwPvAt(it, db, R);
  const stOf = it => { const a = S["I:" + it.id]; if((dwKind(it.k) || {}).rack && a !== "fail" && W.list.some(n => n.rack === "I:" + it.id && S[n.id] === "fail")) return "fail"; return a || "ok"; };
  const ord = {ok:0, unk:0, batt:1, cut:2, rec:2, part:2, off:3, fail:4}, L = list.map(it => ({it, s:stOf(it)})).sort((a, b) => ord[a.s] - ord[b.s]);
  const bad = L.filter(x => ord[x.s] >= 1), names = bad.length <= 40 || X.S > V.pv.S0 * 2;
  L.forEach(x => {                                              // the lines, under everything
    if(ord[x.s] < 2 || x.s === "fail") return; const n = W.N["I:" + x.it.id]; if(!n || n.role === "rack") return;
    const s = n.src.concat(n.net, n.rec ? [n.rec] : []).map(i => W.N[i]).find(m => m && m.it && m.it !== x.it && S[m.id] && ord[S[m.id]] >= 2) || (n.src[0] && W.N[n.src[0]] && W.N[n.src[0]].it !== x.it ? W.N[n.src[0]] : null); if(!s || !s.it) return;
    const a = at(x.it), b = at(s.it); P.style({stroke:dwHexMix(DW_WF_C[x.s], 0.45), lw:0.45, dash:x.s === "off" ? null : [1.6, 1.4]}); P.path([[xf.X(a[0]), xf.Y(a[1]), xf.X(b[0]), xf.Y(b[1])]], false);
  });
  L.forEach(x => {
    const c = at(x.it), sx = xf.X(c[0]), sy = xf.Y(c[1]), r = Math.max(7, R * X.S), col = DW_WF_C[x.s], big = dwFoot(x.it, db), rr = big ? Math.max(r, Math.max(big.hd, big.hw) * X.S) : r;
    if(sx < -60 || sx > X.W + 60 || sy < -60 || sy > X.H + 60) return;
    if(ord[x.s]){ P.style({stroke:col, fill:dwHexMix(col, x.s === "fail" ? 0.7 : 0.8), lw:0.7}); P.circle(sx, sy, rr * 1.35); }
    if(V.hit === x.it.id){ P.style({stroke:"#C9A84C", lw:1.3}); P.circle(sx, sy, rr * 1.7); }
    try{ dwPaintPrims(P, dwItemPrims(x.it, db, {color:col, label:false}), xf); }catch(e){}
    if(ord[x.s] >= 1){                                           // a sign as well as a colour
      const bx = sx + rr * 1.05, by = sy + rr * 1.05, q = 5.2; P.style({stroke:"#fff", fill:col, lw:0.5}); P.circle(bx, by, q + 1);
      P.style({stroke:"#fff", lw:0.75});
      if(x.s === "off" || x.s === "fail") P.path([[bx - 2.4, by - 2.4, bx + 2.4, by + 2.4], [bx - 2.4, by + 2.4, bx + 2.4, by - 2.4]], false);
      else if(x.s === "batt") P.path([[bx + 1, by + 3.4, bx - 1.8, by - 0.3, bx + 1.6, by + 0.3, bx - 1, by - 3.4]], false);
      else { P.path([[bx, by + 3.2, bx, by - 0.6]], false); P.style({fill:"#fff"}); P.circle(bx, by - 2.8, 0.8); }
    }
    X.lb = X.lb || []; X.lb.push([sx - rr, sy - rr, sx + rr, sy + rr]); x.at = [sx, sy, rr * 1.35 + 6, col];
  });
  L.slice().reverse().forEach(x => { if(x.at && ((ord[x.s] && names) || V.hit === x.it.id)) _dwPvTag(X, x.it.tag || "", x.at[0], x.at[1] - 1, x.at[2], ord[x.s] ? x.at[3] : "#1A1A2E", x.s === "fail", x.s === "fail" || V.hit === x.it.id); });
}
// ── The answer on paper: the plan, the lists and the worst failures (A4) ────
async function dwWfPdf(){
  const V = _wf; if(!V) return;
  if(!(V.E.canEdit || (typeof hasCap === "function" && hasCap("canExport")))) return toast("Exporting drawings needs the Export or Edit drawings permission");
  try{
    const d = V.d, H = dwWfHead(V), G = V.X.G, P = new DwPdf(), W = 210, HH = 297, M = 14, iw = W - 2 * M;
    // the plan as it stands on the screen: same middle, the page's own shape
    const pw = 1500, ph = 900, c = document.createElement("canvas"), k = 2, w = pw / k, h = ph / k; c.width = pw; c.height = ph;
    const e = dwPvExt(d, V.pv.o.items), S = V.pv.S === V.pv.S0 ? Math.min(w / (e.maxX - e.minX), h / (e.maxY - e.minY)) : V.pv.S * Math.min(w / V.pv.W, h / V.pv.H), g = c.getContext("2d"); V.pv.paintBase(g, k, S, V.pv.cx, V.pv.cy, w, h); V.pv.paintTop(g, k, S, V.pv.cx, V.pv.cy, w, h);
    let brand = "EJAF Technology"; try{ brand = reportBrandName() || brand; }catch(e){} let logo = EJAF_LOGO_IMG, col = DW_NAVY; try{ const I = prjIdent(d.project); if(I){ if(I.logo) logo = I.logo; if(I.own) col = I.color; } }catch(e){}
    let y = 0, page = 0; const id = prjLogoBox(logo, d.project);
    const head = () => {
      P.page(W, HH); page++; y = HH - M; try{ P.image({url:logo, w:id.w, h:id.h}, M, y - 14, 14 * Math.min(1, id.w / id.h), 14 * Math.min(1, id.h / id.w)); }catch(e){}
      P.text(String(brand).toUpperCase(), M + 17, y - 6, {size:4, bold:true, color:col}); P.text("WHAT IF IT FAILS", W - M, y - 6, {size:4.6, bold:true, al:"r", color:col});
      P.text(dwFitText([d.project, d.sheetNo ? `${d.sheetNo} Rev ${d.rev || "0"}` : "", dwTitleOf(d)].filter(Boolean).join(" \u00B7 "), iw - 17, 2.8), M + 17, y - 12, {size:2.8, color:DW_MUTE});
      P.style({stroke:col, lw:0.5}); P.path([[M, y - 17, W - M, y - 17]], false); y -= 24; P.text(`${dwToday()} \u00B7 page ${page}`, W - M, M - 6, {size:2.2, al:"r", color:DW_MUTE});
    }, room = n => { if(y - n < M) head(); };
    head();
    const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
    dwWrap(`${cap(H.nm)}: ${H.s.charAt(0).toLowerCase() + H.s.slice(1)}${H.t ? ", " + H.t : ""}${V.dead ? ", with the batteries empty" : ""}`, iw, 4.4, true, 3).forEach(t => { P.text(t, M, y, {size:4.4, bold:true, color:DW_INK}); y -= 6; });
    y -= 1; const ih = iw * ph / pw; P.image({url:c.toDataURL("image/jpeg", 0.9), w:pw, h:ph}, M, y - ih, iw, ih); P.style({stroke:"#B8C2CE", lw:0.2}); P.path([[M, y - ih, W - M, y - ih, W - M, y, M, y]], true); y -= ih + 5;
    let x = M; [["fail", "Failed"], ["off", "Stops"], ["cut", "Cut off / not recorded"], ["batt", "On a battery"]].forEach(([s, t]) => { P.style({fill:DW_WF_C[s]}); P.circle(x + 1.4, y + 0.9, 1.4); P.text(t, x + 4, y, {size:2.6}); x += 9 + dwTextEm(t) * 2.6; }); y -= 8;
    const table = (title, L, why) => {
      if(!L.length) return; room(20); P.text(title, M, y, {size:3.4, bold:true, color:col}); y -= 5.5;
      L.forEach((n, i) => { room(6); if(i % 2 === 0){ P.style({fill:"#F4F6F9"}); P.path([[M, y - 1.4, W - M, y - 1.4, W - M, y + 3.4, M, y + 3.4]], true); } P.text(dwFitText(n.name, 48, 2.7, true), M + 1.5, y, {size:2.7, bold:true}); P.text(dwFitText(n.lb, 52, 2.7), M + 52, y, {size:2.7}); P.text(dwFitText(why(n), iw - 108, 2.7), M + 106, y, {size:2.7}); y -= 4.8; }); y -= 4;
    };
    table(`Stops (${G.off.length})`, G.off, n => V.X.why[n.id] || ""); table(`Powered, but cut off or not recorded (${G.cut.length})`, G.cut, n => V.X.why[n.id] || ""); table(`On a battery (${G.batt.length})`, G.batt, () => "while the battery lasts");
    if(V.X.locks.length){ room(14); dwWrap(`Doors whose maglock lets go with the power: ${V.X.locks.map(n => (n.it.p || {}).dname || n.name).join(", ")}`, iw, 2.8, true, 6).forEach(t => { P.text(t, M, y, {size:2.8, bold:true, color:"#C62828"}); y -= 4.2; }); y -= 3; }
    if(V.rank.length){ table("Worst single failures", V.rank.slice(0, 12).map(r => ({name:r.n.name, lb:r.n.lb, r})), n => `${n.r.off} stop${n.r.cut ? `, ${n.r.cut} cut off or not recorded` : ""}`); }
    room(16); P.text("What this rests on", M, y, {size:3.4, bold:true, color:col}); y -= 5; _wfNoteList(V).forEach(t => dwWrap("\u2022 " + t, iw, 2.6, false, 8).forEach(s => { room(5); P.text(s, M, y, {size:2.6}); y -= 3.9; }));
    const data = await P.end({title:"What if it fails: " + H.nm, author:dwMe(), subject:d.project || ""});
    dwDownload(data, `${dwFileBase(d)} if ${H.nm} fails.pdf`.replace(/[\\/:*?"<>|]+/g, "-"), "application/pdf"); saveToast("PDF saved \u2713");
  }catch(e){ console.error(e); toast("Could not build the PDF: " + ((e && e.message) || e)); }
}
// A logo's own proportions (a project's logo keeps its size with it)
function prjLogoBox(logo, project){ try{ const I = prjIdent(project); if(I && I.logo === logo && I.w > 0 && I.h > 0) return {w:I.w, h:I.h}; }catch(e){} return {w:192, h:192}; }

// ── Where it is found: the device's panel and the drawing's ⋯ menu ─────────
if(typeof dwMdHTML === "function"){
  const _dwWfMd = dwMdHTML;
  dwMdHTML = function(it){
    const base = _dwWfMd(it) || "";
    try{ const K = dwKind(it.k); if(!K || !(K.rack || K.panel || _DW_WF_ROLE[it.k])) return base;
      return base + `<div class="dw-sec eye-sec"><button type="button" class="btn btn-sm btn-secondary" onclick="dwWfOpen(${jsArg(it.id)})">\u26A0\uFE0F What if it fails?</button><span class="dw-note">What on the plan stops with it.</span></div>`;
    }catch(e){ return base; }
  };
}
if(typeof dwRkMenuItems === "function"){
  const _dw341MI = dwRkMenuItems;
  const _dw341MD = dwRkMenuDo;
  dwRkMenuItems = function(d, ed){
    const out = _dw341MI(d, ed), L = d.items || [], has = f => L.some(it => { const K = dwKind(it.k); return !!K && f(it, K); });
    if(has((it, K) => K.cam)) out.push({v:"v341_eye", label:"\u{1F441} What a camera sees, and its sun"});
    if(has((it, K) => K.pole || K.rack)) out.push({v:"v341_ons", label:"\u{1F5BC} Put a pole or rack on a site photo"});
    if(has((it, K) => K.rack || K.panel || _DW_WF_ROLE[it.k])) out.push({v:"v341_wf", label:"\u26A0\uFE0F What if it fails?"});
    if(L.length && typeof dwFilmOpen === "function") out.push({v:"v341_film", label:"\u{1F3AC} Installation film"});
    return out;
  };
  dwRkMenuDo = function(v){
    if(v === "v341_eye"){ dwEyeOpen(); return true; }
    if(v === "v341_ons"){ const it = (_dwE.d.items || []).find(x => { const K = dwKind(x.k); return K && K.pole; }) || (_dwE.d.items || []).find(x => { const K = dwKind(x.k); return K && K.rack; }); if(it) dwOnsOpen(it.id); return true; }
    if(v === "v341_wf"){ dwWfOpen(); return true; }
    if(v === "v341_film"){ dwFilmOpen(); return true; }
    return _dw341MD(v);
  };
}
Object.assign(window, {dwWfModel, dwWfLevels, dwWfRun, dwWfRank, dwWfSum, dwWfOpen, dwWfSet, dwWfOne, dwWfZoom, dwWfMore, dwWfFind, dwWfPdf, dwPvKit, dwPvNew, dwPvExt, DwPvPaint});
