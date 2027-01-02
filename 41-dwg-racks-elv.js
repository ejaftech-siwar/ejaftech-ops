/* ═══════════════════════════════════════════════════════════════════════════
   GIRÊK · 41-dwg-racks-elv.js  (v307, rack planner v336)
   Racks and ELV systems, the way a network or security design is checked:

   1. Front panels   Each piece of rack equipment is drawn with its real face:
                     ports in their groups, SFP cages, fibre adaptors, drive
                     bays, a UPS display, PDU outlets, cable-manager fingers.
                     Patched ports are drawn filled. Same painter for the
                     preview, the PDF and the DXF (it only uses P.path/P.text).
   2. Rack budget    Space (overlaps, free U, blanking panels), power per PDU
                     when the other feed fails, heat in BTU/h, weight against
                     the rack's rating, equipment depth against the rack.
   3. Patching       Device → patch panel port → switch port, kept in
                     d.plinks as pairs of end points. TIA-606 style labels
                     (Rack-Panel:Port), a cable schedule with the drawn cable
                     length, ports used twice, ports that do not exist.
   4. Network        IP / VLAN / switch / port table, duplicate and invalid IP
                     addresses, PoE budget per switch, NVR channels.
   5. Single-line    CCTV, access control, fire alarm, PA, intrusion and the
                     network between racks, drawn from what is on the drawing.

   Everything here is OPTIONAL data on the drawing: an old drawing keeps all
   it had. What it gains on its own is the face of each unit in the rack
   elevations; the four new sheets are added to a PDF only when ticked.
   Nothing changes a drawing by itself — every action is a tap, with Undo.
   No library, no database rule change.

   v336 — rack planner. Ideas taken from RackArchitect MCP (MIT licence,
   © 2026 AlexB & RackArchitect MCP Contributors); no code was copied, the
   checks are written here for Girêk's own data:
     · units mounted from the rear (q.sd = "r"), with a rear view
     · airflow of each unit (q.af) and fans that blow against each other
     · balance: centre of weight and heavy units high in a free-standing rack
     · hot spots: passive units of 35 W or more stacked on each other
     · UPS load and a rough backup time (q.va, q.wcap, q.bwh)
     · PoE drawn by a switch counted in the rack's power
     · PDU outlets against the power cords
     · a catalogue of typical units (typical figures, not a datasheet)
     · cable and equipment labels to print (PDF sheet "lbl")
     · the rack as plain text, to paste into a chat with Claude
   Every new field is optional: a rack without them gives the same results
   and drawings as before.

   End points:  "D:<itemId>"                    a device on the plan
                "E:<rackId>:<eqId>:<port>"      a port of rack equipment
                                                 (port "1".."n", SFP "S1".."Sn")
   ═══════════════════════════════════════════════════════════════════════════ */

// ── Ports ───────────────────────────────────────────────────────────────────
// Kinds on the plan that need a network or patch port of their own.
const DW_RK_PORTED = new Set(["nvr", "acs_ctrl", "acs_icom", "ids_panel", "fa_panel", "pa_amp", "net_ap", "net_dp", "net_tel", "net_sw"]);
// Default port counts (a typical 1U unit); the person types the real one.
const DW_RK_PDEF = {patch:24, odf:24, switch:24, router:8, pdu:8};
// Short codes for labels, numbered from the top of the rack down.
const DW_RK_PREF = {patch:"PP", odf:"FP", switch:"SW", router:"RT", server:"SRV", nvr:"NVR", storage:"ST", ups:"UPS", pdu:"PDU", cm:"CM", shelf:"SH", blank:"BP", other:"EQ"};
// PoE at the switch when the device's own figure is not typed: the IEEE 802.3
// class maximum for that kind of device (a budget, not a measurement).
const DW_RK_POE = {cam_bullet:[15.4, "802.3af"], cam_dome:[15.4, "802.3af"], cam_fish:[15.4, "802.3af"], cam_anpr:[30, "802.3at"],
  cam_ptz:[60, "802.3bt type 3"], net_ap:[30, "802.3at"], net_tel:[7, "802.3af class 2"], acs_icom:[15.4, "802.3af"]};

// v336: typical depth of a unit when none is typed (mm), used only to see
// whether a front and a rear unit fit in the same U.
const DW_RK_DEPDEF = {patch:120, odf:250, switch:300, router:300, server:700, nvr:420, storage:600, ups:600, pdu:60, cm:80, shelf:450, blank:20, other:400};
const DW_RK_AF = {fb:"Front → rear", bf:"Rear → front", ss:"Side → side", pa:"Passive (no fan)"};
function dwRkRear(q){ return !!q && q.sd === "r"; }
function dwRkDepOf(q){ const n = _dwrkNum(q && q.dep); return n != null && n > 0 ? n : (DW_RK_DEPDEF[q && q.t] || 400); }
// v352: the end points of a device: one, or one for each wired port of a network outlet (84)
function dwRkEpsOf(it){ return typeof dwNtEps === "function" ? dwNtEps(it) : ["D:" + it.id]; }
function _dwrkLoose(M){ return [].concat(...M.items.filter(dwRkNeedsPort).map(it => dwRkEpsOf(it).filter(ep => !(M.at[ep] || []).length).map(ep => ({it, ep, fib:typeof dwNtEpFib === "function" && dwNtEpFib(it, ep), tag:dwRkEp(M, ep).label})))).sort((a, b) => _dwrkCmp(a.tag, b.tag)); }
function dwRkNeedsPort(it){ const K = it && dwKind(it.k); return !!K && (!!K.cam || DW_RK_PORTED.has(it.k)); }
function dwRkPortsOf(q){
  if(!q || !(q.t in DW_RK_PDEF)) return 0;
  const n = Math.round(Number(q.ports));
  return n > 0 ? Math.min(144, n) : DW_RK_PDEF[q.t];
}
function dwRkSfpOf(q){ return q && (q.t === "switch" || q.t === "router") ? Math.max(0, Math.min(16, Math.round(Number(q.sfp)) || 0)) : 0; }
function dwRkPatchable(q){ return !!q && (q.t === "patch" || q.t === "odf" || q.t === "switch" || q.t === "router"); }
function dwRkPortIds(q){
  if(!dwRkPatchable(q)) return [];
  const o = [];
  for(let i = 1; i <= dwRkPortsOf(q); i++) o.push(String(i));
  for(let i = 1; i <= dwRkSfpOf(q); i++) o.push("S" + i);
  return o;
}
function _dwrkPad(port){ return /^\d+$/.test(String(port)) ? String(port).padStart(2, "0") : String(port); }
function _dwrkNum(v){ if(v == null || String(v).trim() === "") return null; const n = Number(String(v).replace(",", ".")); return isFinite(n) ? n : null; }
function _dwrkFmt(v, dp){ return v == null ? "" : Number(dwRound(v, dp == null ? 0 : dp)).toLocaleString("en-GB"); }
function _dwrkNorm(s){ return String(s == null ? "" : s).toUpperCase().replace(/\s+/g, ""); }
function _dwrkCmp(a, b){ return String(a || "").localeCompare(String(b || ""), undefined, {numeric:true}); }

// ── The model: racks, equipment, links, switches, recorders ─────────────────
// Built fresh for each sheet or panel (drawings are small enough).
function dwRkModel(d){
  const items = d.items || [], byId = {};
  items.forEach(it => { byId[it.id] = it; });
  const racks = items.filter(it => (dwKind(it.k) || {}).rack);
  const eqs = {}, eqList = [];
  racks.forEach(r => {
    const eq = (r.p && r.p.eq) || [], seen = {}, ord = {};
    eq.map((q, i) => [q, i]).sort((a, b) => (Number(b[0].u) || 0) - (Number(a[0].u) || 0) || a[1] - b[1]).forEach(([q, i]) => {
      const pre = DW_RK_PREF[q.t] || "EQ";
      seen[pre] = (seen[pre] || 0) + 1; ord[i] = pre + seen[pre];
    });
    eq.forEach((q, i) => {
      const nm = String(q.n || "").trim(), code = nm && nm.length <= 12 && !/\s/.test(nm) ? nm : ord[i];
      const qid = q.id || "#" + i, E = {key:r.id + ":" + qid, rack:r, q, i, qid, code, name:(r.tag || "RK") + "-" + code};
      eqs[E.key] = E; eqList.push(E);
    });
  });
  const links = (Array.isArray(d.plinks) ? d.plinks : []).filter(l => l && typeof l.a === "string" && typeof l.b === "string" && l.a !== l.b);
  const at = {};
  links.forEach(l => { (at[l.a] = at[l.a] || []).push(l); (at[l.b] = at[l.b] || []).push(l); });
  const M = {d, items, byId, racks, eqs, eqList, links, at};
  // switches: rack switches/routers and switches drawn on the plan
  M.sws = eqList.filter(E => E.q.t === "switch" || E.q.t === "router").map(E => ({key:"Q:" + E.key, E, name:E.name, ports:dwRkPortIds(E.q).length,
    poe:_dwrkNum(E.q.poe), alias:[E.name, E.code, E.q.n].filter(Boolean).map(_dwrkNorm)}))
    .concat(items.filter(it => it.k === "net_sw").map(it => ({key:"I:" + it.id, it, name:it.tag || "SW", ports:Math.max(0, Math.round(Number((it.p || {}).ports)) || 0),
      poe:_dwrkNum((it.p || {}).poeb), alias:[_dwrkNorm(it.tag)]})));
  // recorders: NVRs on the plan and in racks
  M.nvrs = items.filter(it => it.k === "nvr").map(it => ({key:"I:" + it.id, it, name:it.tag || "NVR", chn:_dwrkNum((it.p || {}).chn)}))
    .concat(eqList.filter(E => E.q.t === "nvr").map(E => ({key:"Q:" + E.key, E, name:E.name, chn:_dwrkNum(E.q.chn)})));
  return M;
}
// What an end point is
function dwRkEp(M, ep){
  const s = String(ep || "").split(":");
  if(s[0] === "D"){ const it = M.byId[s[1]]; return {t:"D", ep, it, ok:!!it, label:it ? (it.tag || "—") : "removed device"}; }
  if(s[0] === "E" && s.length >= 4){
    const E = M.eqs[s[1] + ":" + s[2]], port = s.slice(3).join(":");
    if(!E) return {t:"E", ep, ok:false, port, label:"removed equipment"};
    const has = dwRkPortIds(E.q).indexOf(port) >= 0;
    return {t:"E", ep, E, port, ok:has, bad:has ? "" : "no port " + port + " on " + E.name, label:E.name + ":" + _dwrkPad(port)};
  }
  return {t:"?", ep, ok:false, label:String(ep || "")};
}
function dwRkEpKey(E, port){ return "E:" + E.rack.id + ":" + E.qid + ":" + port; }
function dwRkLabel(E, port){ return E.name + ":" + _dwrkPad(port); }
function _dwrkOther(l, ep){ return l.a === ep ? l.b : l.a; }
// How many links an end point takes: a device one; a switch port one; a
// panel port two (the cable behind it and the patch cord in front).
function _dwrkCap(M, ep){
  if(String(ep).indexOf("E:") !== 0) return 1;
  const X = dwRkEp(M, ep);
  return X.E && (X.E.q.t === "patch" || X.E.q.t === "odf") ? 2 : 1;
}
function _dwrkHasDev(M, ep){ return (M.at[ep] || []).some(l => _dwrkOther(l, ep).indexOf("D:") === 0); }
// Free to take a device / another port
function dwRkFreeForDev(M, ep){ return (M.at[ep] || []).length < _dwrkCap(M, ep) && !_dwrkHasDev(M, ep); }
function dwRkFreeForPort(M, ep){ return (M.at[ep] || []).length < _dwrkCap(M, ep); }
// Follow a device to its panel port and on to a switch port (at most 4 hops).
function dwRkTrace(M, itemId){
  const start = "D:" + itemId, first = (M.at[start] || [])[0];
  const R = {links:(M.at[start] || []).length, path:[]};
  if(!first) return R;
  let ep = _dwrkOther(first, start), prev = first, guard = 0;
  while(ep && guard++ < 4){
    const X = dwRkEp(M, ep); R.path.push(X);
    if(X.t !== "E" || !X.E) break;
    if(X.E.q.t === "switch" || X.E.q.t === "router"){ R.sw = X; break; }
    if(!R.pp) R.pp = X;
    const nx = (M.at[ep] || []).find(l => l !== prev && _dwrkOther(l, ep).indexOf("E:") === 0);
    if(!nx) break;
    prev = nx; ep = _dwrkOther(nx, ep);
  }
  return R;
}
// The switch of a device: from the patching, else the Switch field.
function dwRkDevSw(M, it){
  const T = dwRkTrace(M, it.id), p = it.p || {};
  if(T.sw) return {sw:M.sws.find(s => s.E === T.sw.E) || null, name:T.sw.E.name, port:T.sw.port, src:"patch", T};
  // v342: a switch and port written here from the patching (p.swa) go with it:
  // an unpatched device no longer counts on that switch
  const nm = p.swa ? "" : _dwrkNorm(p.sw);
  if(nm) return {sw:M.sws.find(s => s.alias.indexOf(nm) >= 0) || null, name:String(p.sw), port:p.port || "", src:"field", T};
  return {sw:null, name:"", port:"", src:"", T};
}
function dwRkPoe(it){
  const p = it.p || {}, v = _dwrkNum(p.poe);
  if(v != null) return {w:Math.max(0, v), est:false};
  const D = DW_RK_POE[it.k];
  return D ? {w:D[0], est:true, std:D[1]} : {w:0, est:false};
}
function dwRkIpOk(s){
  const m = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})(?:\/(\d{1,2}))?$/.exec(String(s || "").trim());
  return !!m && [1, 2, 3, 4].every(i => Number(m[i]) <= 255) && (m[5] == null || Number(m[5]) <= 32);
}
function _dwrkIpHost(s){ return String(s || "").trim().split("/")[0]; }
function _dwrkIpSort(s){ return _dwrkIpHost(s).split(".").map(x => String(x).padStart(3, "0")).join("."); }
// The recorder of a camera: its own choice, or the only recorder there is.
function dwRkNvrOf(M, it){
  const k = (it.p || {}).nvr;
  if(k){ const N = M.nvrs.find(n => n.key === k); return N ? {N, src:"set"} : {N:null, src:"lost"}; }
  return M.nvrs.length === 1 ? {N:M.nvrs[0], src:"only"} : {N:null, src:""};
}
// A head end (controller, panel, amplifier) chosen in a field, else a drawn
// cable to one, else the only one on the drawing.
function _dwrkHeadOf(M, it, field, kinds){
  const p = it.p || {}, heads = M.items.filter(x => kinds.indexOf(x.k) >= 0);
  if(p[field]){ const h = M.byId[p[field]]; return h && kinds.indexOf(h.k) >= 0 ? {h, src:"set"} : {h:null, src:"lost"}; }
  const c = (M.d.cables || []).find(c => (c.from === it.id && heads.some(h => h.id === c.to)) || (c.to === it.id && heads.some(h => h.id === c.from)));
  if(c) return {h:M.byId[c.from === it.id ? c.to : c.from], src:"cable"};
  return heads.length === 1 ? {h:heads[0], src:"only"} : {h:null, src:""};
}

// ═══════════════════════════════════════════════════════════════════════════
//  1 · FRONT PANELS
// ═══════════════════════════════════════════════════════════════════════════
// Ports in use on one piece of equipment (port ids).
function dwRkUsedPorts(M, E){
  const out = new Set(), pre = "E:" + E.rack.id + ":" + E.qid + ":";
  M.links.forEach(l => { [l.a, l.b].forEach(ep => { if(ep.indexOf(pre) === 0) out.add(ep.slice(pre.length)); }); });
  return out;
}
// v375: what to write on a unit in an elevation, and how large: the name as typed when it fits, else its short name (PP1, SW2…).
// A long name was written small and cut, and nobody could read it. w: the room, sz: the size wanted
function dwRkNameOn(q, E, w, sz){
  const nm = String(q.n || "").trim(), lb = (DW_EQ[q.t] || DW_EQ.other).lb, code = (E && E.code) || "", fit = t => t && dwTextEm(t, true) * sz * 0.8 <= w, t = fit(nm) ? nm : code || (fit(lb) ? lb : nm || lb), k = Math.max(0.7, Math.min(1, w / Math.max(0.01, dwTextEm(t, true) * sz)));
  return [dwFitText(t, w + 0.02, sz * k, true), sz * k];
}
// Draw the face of one unit inside [x0..x1] × [y0..y1] (sheet units, y up).
// Returns false when too small to read (the caller keeps the plain box).
function dwRkFace(P, q, x0, y0, x1, y1, used, uh){
  if(uh < 1.15 || x1 - x0 < 6) return false;
  const W = x1 - x0, H = y1 - y0, hh = Math.max(1, Math.round(H / uh)), ink = "#37474F";
  const rect = (a, b, c, e, fill, lw) => { P.style({stroke:ink, fill:fill || null, lw:lw || 0.07}); P.path([[a, b, c, b, c, e, a, e]], true); };
  // ports in groups of six columns; rowsPerU: 1 (panels) or 2 (switches)
  const ports = (n, rows, ax, bx, shape, numOf) => {
    if(n <= 0) return;
    const cols = Math.ceil(n / rows), gaps = Math.floor((cols - 1) / 6), gw = 0.45;
    const cw = (bx - ax) / (cols + gaps * gw), rh = H / rows;
    const pw = Math.min(cw * 0.8, rh * 0.82), ph = shape === "lc" ? pw : pw * 0.78;
    if(pw < 0.28) return;
    for(let i = 0; i < n; i++){
      const r = rows === 2 && numOf === "zig" ? i % 2 : Math.floor(i / cols), c = rows === 2 && numOf === "zig" ? Math.floor(i / 2) : i % cols;
      const cx = ax + (c + Math.floor(c / 6) * gw) * cw + cw / 2, cy = y1 - rh * r - rh / 2;
      const on = used && used.has(String(i + 1));
      const oc = on ? used.col && used.col.get(String(i + 1)) || "#263238" : "#FFFFFF";      // v352: the colour of the cord in it
      if(shape === "lc"){ P.style({stroke:ink, fill:oc, lw:0.07}); P.circle(cx, cy, pw / 2); }
      else rect(cx - pw / 2, cy - ph / 2, cx + pw / 2, cy + ph / 2, oc);
      if(ph >= 2.4 && (i === 0 || i === n - 1 || (i + 1) % 6 === 0)) P.text(String(i + 1), cx, cy - ph / 2 - 0.15, {size:Math.min(1, ph * 0.32), al:"c", va:"t", color:DW_MUTE});
    }
  };
  const t = q.t;
  if(t === "patch" || t === "odf"){
    const n = dwRkPortsOf(q), rows = Math.min(hh * 2, Math.max(1, Math.ceil(n / 24 / hh) * hh));
    ports(n, rows, x0 + 0.4, x1 - 0.4, t === "odf" ? "lc" : "rj", "row");
    return true;
  }
  if(t === "switch" || t === "router"){
    const n = dwRkPortsOf(q), s = dwRkSfpOf(q), sw = s ? Math.min(W * 0.28, (s / 2) * 2.2 + 1) : 0;
    ports(n, n > 12 || hh > 1 ? 2 : 1, x0 + 0.4, x1 - sw - 0.6, "rj", "zig");
    if(s){
      const ax = x1 - sw - 0.2, cols = Math.ceil(s / 2), cw = sw / cols, rh = H / 2;
      for(let i = 0; i < s; i++){
        const c = Math.floor(i / 2), r = i % 2, on = used && used.has("S" + (i + 1));
        const cx = ax + c * cw + cw / 2, cy = y1 - rh * r - rh / 2, w2 = Math.min(cw * 0.42, rh * 0.5), h2 = Math.min(rh * 0.3, w2 * 0.6);
        rect(cx - w2, cy - h2, cx + w2, cy + h2, on ? used.col && used.col.get("S" + (i + 1)) || "#263238" : "#ECEFF1");
      }
    }
    P.style({stroke:null, fill:"#66BB6A"}); P.circle(x0 + 0.25, y1 - Math.min(0.5, H * 0.2), Math.min(0.18, H * 0.08));
    return true;
  }
  if(t === "server" || t === "nvr" || t === "storage"){
    const bays = t === "server" ? (hh >= 2 ? 12 : 8) : t === "storage" ? (hh >= 2 ? 12 : 4) : (hh >= 2 ? 8 : 4);
    const rows = hh >= 2 ? Math.min(3, hh) : 1, cols = Math.ceil(bays / rows), bx = x0 + W * 0.08, ex = x1 - W * 0.06;
    const cw = (ex - bx) / cols, rh = H / rows;
    for(let i = 0; i < bays; i++){
      const c = i % cols, r = Math.floor(i / cols), a = bx + c * cw + cw * 0.08, b = y1 - (r + 1) * rh + rh * 0.15;
      rect(a, b, a + cw * 0.84, b + rh * 0.7, "#ECEFF1");
    }
    P.style({stroke:null, fill:"#42A5F5"}); P.circle(x0 + W * 0.04, y0 + H / 2, Math.min(0.3, H * 0.12));
    return true;
  }
  if(t === "ups"){
    rect(x0 + W * 0.05, y0 + H * 0.25, x0 + W * 0.3, y1 - H * 0.25, "#1E3A5F");
    for(let i = 0; i < 3; i++){ P.style({stroke:ink, fill:"#FFFFFF", lw:0.06}); P.circle(x0 + W * (0.36 + i * 0.06), y0 + H / 2, Math.min(0.35, H * 0.15)); }
    P.style({stroke:"#90A4AE", lw:0.12});
    for(let x = x0 + W * 0.58; x < x1 - 0.4; x += Math.max(0.6, W * 0.025)) P.path([[x, y0 + H * 0.2, x, y1 - H * 0.2]], false);
    return true;
  }
  if(t === "pdu"){
    const n = dwRkPortsOf(q), cw = (W - 3) / n, s = Math.min(cw * 0.6, H * 0.55);
    rect(x0 + 0.4, y0 + H * 0.3, x0 + 1.8, y1 - H * 0.3, "#C62828");                    // breaker
    for(let i = 0; i < n; i++){ const cx = x0 + 2.4 + cw * i + cw / 2; rect(cx - s / 2, y0 + H / 2 - s / 2, cx + s / 2, y0 + H / 2 + s / 2, "#263238"); }
    return true;
  }
  if(t === "cm"){
    P.style({stroke:"#616161", lw:0.12});
    const n = Math.max(8, Math.round(W / 2.2));
    for(let i = 1; i < n; i++){ const x = x0 + W * i / n; P.path([[x, y0 + H * 0.12, x, y1 - H * 0.12]], false); }
    return true;
  }
  if(t === "blank"){
    P.style({stroke:"#9E9E9E", lw:0.1});
    for(let u = 0; u < hh; u++){ const yy = y0 + H * (u + 0.5) / hh; P.path([[x0 + W * 0.15, yy, x1 - W * 0.15, yy]], false); }
    return true;
  }
  if(t === "shelf"){
    P.style({stroke:"#6D4C41", lw:0.2}); P.path([[x0 + 0.4, y0 + H * 0.3, x1 - 0.4, y0 + H * 0.3]], false);
    return true;
  }
  return false;
}
// Free U ranges, overlaps and units outside the rack.
// v336: a unit mounted from the rear (q.sd = "r") takes the U on the rear
// rails only. A front and a rear unit may share a U when both fit in the
// rack's depth with 100 mm left between them; otherwise they clash. With no
// rear unit the result is the same as before.
function _dwrkFreeRanges(U, taken){
  const free = [];
  for(let u = U; u >= 1; u--){
    if(taken(u)) continue;
    let a = u; while(a - 1 >= 1 && !taken(a - 1)) a--;
    free.push([a, u]); u = a;
  }
  return free;
}
function dwRkSpace(rack){
  const p = rack.p || {}, eq = p.eq || [], U = Number(p.u) || 42, rd = Number(p.d) || 1000;
  const occF = new Array(U + 2).fill(0), occR = new Array(U + 2).fill(0), bad = new Set(), out = new Set(), clash = new Set();
  eq.forEach((q, i) => {
    const u0 = Number(q.u) || 1, h = Math.max(1, Number(q.h) || 1), occ = dwRkRear(q) ? occR : occF;
    if(u0 < 1 || u0 + h - 1 > U) out.add(i);
    for(let k = u0; k < u0 + h; k++) if(k >= 1 && k <= U){ if(occ[k]){ bad.add(i); bad.add(occ[k] - 1); } occ[k] = i + 1; }
  });
  for(let k = 1; k <= U; k++) if(occF[k] && occR[k]){
    const a = occF[k] - 1, b = occR[k] - 1;
    if(dwRkDepOf(eq[a]) + dwRkDepOf(eq[b]) > rd - 100){ clash.add(a); clash.add(b); }
  }
  const free = _dwrkFreeRanges(U, k => occF[k] || occR[k]);
  const freeF = _dwrkFreeRanges(U, k => occF[k]);
  let used = 0, usedF = 0, rearN = 0;
  for(let k = 1; k <= U; k++){ if(occF[k] || occR[k]) used++; if(occF[k]) usedF++; }
  eq.forEach(q => { if(dwRkRear(q)) rearN++; });
  return {U, used, free, freeU:U - used, bad, out, clash, freeF, freeFU:U - usedF, rearN, occF, occR};
}
function _dwrkRanges(free){ return free.map(r => r[0] === r[1] ? "U" + r[0] : `U${r[0]}–${r[1]}`).join(", "); }

// ═══════════════════════════════════════════════════════════════════════════
//  2 · RACK BUDGET
// ═══════════════════════════════════════════════════════════════════════════
function dwRkBudget(rack, d, N){
  const p = rack.p || {}, eq = p.eq || [], S = dwRkSpace(rack), warn = [], note = [];
  let W = 0, wA = 0, wB = 0, wAB = 0, wN = 0, kg = 0, noKg = 0, deep = null;
  const add = (q, w) => { W += w; if(q.pf === "A") wA += w; else if(q.pf === "B") wB += w; else if(q.pf === "AB") wAB += w; else wN += w; };
  eq.forEach(q => {
    add(q, Number(q.w) || 0);
    const k = _dwrkNum(q.kg); if(k != null) kg += k; else if(q.t !== "blank" && q.t !== "cm") noKg++;
    const dp = _dwrkNum(q.dep); if(dp != null && (!deep || dp > deep.dep)) deep = {dep:dp, q};
  });
  // v336: a switch's PoE leaves through its power supply. When the watts
  // typed for a switch are below the PoE it gives (÷ 0.88 for the supply),
  // the power and heat count the PoE figure instead.
  const poe = [];
  if(d){
    let net = N; try{ if(!net) net = dwRkNet(d); }catch(e){ net = null; }
    ((net && net.sws) || []).forEach(X => {
      const E = X.s.E; if(!E || E.rack !== rack || !(X.load > 0)) return;
      const need = X.load / 0.88, typed = Number(E.q.w) || 0;
      poe.push({name:E.name, load:X.load, typed, est:X.est});
      if(typed < need){ add(E.q, need - typed); warn.push(`${E.name}: ${_dwrkFmt(typed)} W typed, but its PoE (${_dwrkFmt(X.load, 1)} W) needs about ${_dwrkFmt(need)} W — that figure is used`); }
    });
  }
  // if B fails, PDU A carries its own units, the dual-fed ones, and the ones
  // whose feed is not set (they are counted on both sides, to be safe)
  const needA = wA + wAB + wN, needB = wB + wAB + wN;
  const kw = _dwrkNum(p.kw), pa = _dwrkNum(p.pdua), pb = _dwrkNum(p.pdub), maxkg = _dwrkNum(p.maxkg), rd = Number(p.d) || 1000;
  if(S.bad.size) warn.push(`${S.bad.size} unit${S.bad.size === 1 ? "" : "s"} overlap`);
  if(S.out.size) warn.push(`${S.out.size} unit${S.out.size === 1 ? "" : "s"} outside the ${S.U} U`);
  if(S.clash.size) warn.push(`Front and rear units share a U but do not fit the ${rd} mm depth (100 mm kept between them)`);
  if(kw && W > kw * 1000) warn.push(`Equipment ${_dwrkFmt(W)} W is above the design ${kw} kW`);
  if(pa != null && needA > pa * 1000) warn.push(`PDU A ${pa} kW cannot carry ${_dwrkFmt(needA)} W if B fails`);
  if(pb != null && needB > pb * 1000) warn.push(`PDU B ${pb} kW cannot carry ${_dwrkFmt(needB)} W if A fails`);
  if(maxkg && kg > maxkg) warn.push(`Weight ${_dwrkFmt(kg, 1)} kg is above the rack's ${_dwrkFmt(maxkg)} kg`);
  else if(maxkg && kg > maxkg * 0.9) warn.push("Weight above 90% of the rack's rating");
  if(deep && deep.dep > rd) warn.push(`${deep.q.n || (DW_EQ[deep.q.t] || DW_EQ.other).lb} (${deep.dep} mm) is deeper than the ${rd} mm rack`);
  else if(deep && deep.dep > rd - 150) warn.push(`${deep.q.n || (DW_EQ[deep.q.t] || DW_EQ.other).lb} leaves less than 150 mm behind it for cables`);
  const X = _dwrkPlan(rack, eq, S, W, kg, warn, note);
  return Object.assign({S, W, wA, wB, wAB, wN, needA, needB, kw, pa, pb, btu:W * 3.412, kg, noKg, maxkg, deep, rd, warn, note, poe}, X);
}
// v347: the watts the PoE of a rack's switches adds to what is typed for them, by rack (33 needs it for the load schedules)
function dwRkPoeExtra(d){
  const out = {};
  if(!(d.items || []).some(it => (dwKind(it.k) || {}).rack && ((it.p || {}).eq || []).some(q => q.t === "switch" || q.t === "router"))) return out;
  dwRkNet(d).sws.forEach(X => { const E = X.s.E; if(!E || !(X.load > 0)) return; const x = X.load / 0.88 - (Number(E.q.w) || 0); if(x > 0) out[E.rack.id] = (out[E.rack.id] || 0) + x; });
  return out;
}
// v336: the rack planner checks (ideas from RackArchitect MCP, MIT).
function _dwrkNm(q){ return q.n || (DW_EQ[q.t] || DW_EQ.other).lb; }
function _dwrkRt(rack){ try{ return typeof dwEnType === "function" ? dwEnType(rack) : "floor"; }catch(e){ return "floor"; } }
function _dwrkPlan(rack, eq, S, W, kg, warn, note){
  const U = S.U, rt = _dwrkRt(rack), R = {};
  // UPS: what it carries (the rest of the rack) and a rough backup time
  const ups = eq.filter(q => q.t === "ups"), loads = eq.filter(q => q.t !== "ups").reduce((a, q) => a + (Number(q.w) || 0), 0) + Math.max(0, W - eq.reduce((a, q) => a + (Number(q.w) || 0), 0));
  if(ups.length){
    let cap = 0, wh = 0, known = 0;
    ups.forEach(q => { const wc = _dwrkNum(q.wcap), va = _dwrkNum(q.va), c = wc != null && wc > 0 ? wc : va != null && va > 0 ? va * 0.9 : 0; if(c){ cap += c; known++; } const b = _dwrkNum(q.bwh); if(b) wh += b; });
    if(known){
      R.ups = {n:ups.length, cap, load:loads, pct:cap ? loads * 100 / cap : 0, wh, all:known === ups.length};
      if(loads > cap) warn.push(`UPS: ${_dwrkFmt(loads)} W on ${_dwrkFmt(cap)} W — overloaded`);
      else if(loads > cap * 0.8) warn.push(`UPS load ${Math.round(loads * 100 / cap)}% — above 80% of its rating`);
      if(wh && loads > 0){
        R.ups.min = wh * 0.92 * 0.8 * 0.8 / loads * 60;
        if(R.ups.min < 10) note.push(`Backup about ${_dwrkFmt(R.ups.min)} min at this load — enough to shut down, not to ride a long outage`);
      }
      if(ups.length > 1) note.push(`${ups.length} UPS: the load is shared between them in this check`);
    } else note.push("Type the UPS rating (VA or W) in More to check its load and backup time");
  }
  // balance: centre of weight, heavy units high up (free-standing racks)
  let m = 0, mk = 0;
  const heavy = [];
  eq.forEach(q => {
    const k = _dwrkNum(q.kg); if(k == null || k <= 0) return;
    const u0 = Number(q.u) || 1, h = Math.max(1, Number(q.h) || 1);
    m += k * (u0 - 1 + h / 2); mk += k;
    if((k >= 25 || (q.t === "ups" && k >= 15)) && u0 > Math.ceil(U / 3)) heavy.push(`${_dwrkNm(q)} (${_dwrkFmt(k, 1)} kg) at U${u0}`);
  });
  const stand = rt === "floor" || rt === "open2" || rt === "open4";
  if(mk){
    R.cog = m / mk / U;
    if(stand && mk >= 40 && R.cog > 0.55) warn.push(`Top-heavy: the centre of weight is at ${Math.round(R.cog * 100)}% of the height — move heavy units down`);
  }
  if(heavy.length) warn.push(`Heavy units go in the lower third (U1–U${Math.ceil(U / 3)}): ${heavy.join(", ")}`);
  // airflow
  const af = {fb:[], bf:[], ss:[], pa:[]};
  eq.forEach(q => { if(DW_RK_AF[q.af]) af[q.af].push(q); });
  if(af.fb.length || af.bf.length || af.ss.length || af.pa.length) R.af = af;
  if(af.fb.length && af.bf.length) warn.push(`Airflow: ${af.bf.map(_dwrkNm).join(", ")} blow${af.bf.length === 1 ? "s" : ""} rear → front against ${af.fb.length} unit${af.fb.length === 1 ? "" : "s"} blowing front → rear — turn one way (reverse-airflow model or fan kit)`);
  if(af.ss.length && (rt === "floor" || rt === "wall" || rt === "out19")) note.push(`${af.ss.map(_dwrkNm).join(", ")}: side → side airflow in a closed cabinet needs side baffles or space at the sides`);
  // hot spot: passive units of 35 W or more on top of each other
  const hot = eq.filter(q => q.af === "pa" && (Number(q.w) || 0) >= 35);
  for(let i = 0; i < hot.length; i++) for(let j = i + 1; j < hot.length; j++){
    const A = hot[i], B = hot[j]; if(dwRkRear(A) !== dwRkRear(B)) continue;
    const a0 = Number(A.u) || 1, a1 = a0 + Math.max(1, Number(A.h) || 1), b0 = Number(B.u) || 1, b1 = b0 + Math.max(1, Number(B.h) || 1);
    if(a1 === b0 || b1 === a0) warn.push(`Hot spot: ${_dwrkNm(A)} and ${_dwrkNm(B)} have no fan, give ${_dwrkFmt(A.w)} W and ${_dwrkFmt(B.w)} W, and sit on each other — leave 1 U or a vented panel between`);
  }
  if(W > 5000 && rt !== "box") note.push(`${_dwrkFmt(W / 1000, 1)} kW in one rack: check the room's cooling (hot and cold aisles, containment)`);
  // v384: a closed front door before equipment that draws its air from the front
  { const D = typeof rkdOf === "function" ? rkdOf(rack) : null; if(D && D.set && D.r && rt === "floor" && W > 0 && /^(glass|solid)$/.test(D.f.k)) note.push(`${D.f.k === "glass" ? "Glass" : "Solid"} front door: the equipment draws its air through the front. IBM advises against solid doors and doors with much glass for its servers`); if(D && D.r && D.r.k === "cool" && D.r.kw && W > D.r.kw * 1000) note.push(`The cooling door takes off ${D.r.kw} kW of ${_dwrkFmt(W / 1000, 1)} kW: the room has to cool the rest`); }
  // PDU outlets against power cords
  const pdus = eq.filter(q => q.t === "pdu");
  if(pdus.length){
    const outl = pdus.reduce((a, q) => a + dwRkPortsOf(q), 0);
    const cords = eq.filter(q => !/^(patch|odf|blank|cm|shelf|pdu)$/.test(q.t) && ((Number(q.w) || 0) > 0 || q.pf)).reduce((a, q) => a + (q.pf === "AB" ? 2 : 1), 0);
    R.outl = {outl, cords};
    if(cords > outl) warn.push(`${cords} power cords on ${outl} PDU outlets — add a PDU or a bigger one`);
  }
  return R;
}
function dwRkBudgetRows(d){
  const M = dwRkModel(d), rows = [];
  let N = null; try{ N = dwRkNet(d); }catch(e){}
  M.racks.slice().sort((a, b) => _dwrkCmp(a.tag, b.tag)).forEach(r => {
    const B = dwRkBudget(r, d, N), p = r.p || {};
    if(!(p.eq || []).length) return;
    rows.push({sec:`${r.tag || "Rack"} · ${B.S.U} U · ${p.w || 600} × ${B.rd} mm`});
    rows.push({hd:["ITEM", "VALUE", "LIMIT", "USE", "CHECK"]});
    rows.push(["Space", `${B.S.used} U used, ${B.S.freeU} U free`, B.S.U + " U", Math.round(B.S.used * 100 / B.S.U) + "%", B.S.bad.size || B.S.out.size ? "overlap or outside the rack" : "OK"]);
    if(B.S.free.length) rows.push(["Free U", _dwrkRanges(B.S.free), "", "", "fit blanking panels (airflow)"]);
    if(B.W) rows.push(["Power", `${_dwrkFmt(B.W)} W`, B.kw ? B.kw + " kW design" : "", B.kw ? Math.round(B.W / (B.kw * 10)) + "%" : "", B.kw && B.W > B.kw * 1000 ? "above design" : "OK"]);
    if(B.W) rows.push(["PDU A", `${_dwrkFmt(B.needA)} W if B fails`, B.pa != null ? B.pa + " kW" : "", B.pa ? Math.round(B.needA / (B.pa * 10)) + "%" : "", B.pa != null ? (B.needA > B.pa * 1000 ? "too small" : "OK") : ""]);
    if(B.W) rows.push(["PDU B", `${_dwrkFmt(B.needB)} W if A fails`, B.pb != null ? B.pb + " kW" : "", B.pb ? Math.round(B.needB / (B.pb * 10)) + "%" : "", B.pb != null ? (B.needB > B.pb * 1000 ? "too small" : "OK") : ""]);
    if(B.W && B.wN) rows.push(["Feeds", `${_dwrkFmt(B.wN)} W with no PSU feed set (counted on A and B)`, "", "", ""]);
    if(B.W) rows.push(["Heat", `${_dwrkFmt(B.btu)} BTU/h`, "", "", ""]);
    if(B.kg) rows.push(["Weight", `${_dwrkFmt(B.kg, 1)} kg${B.noKg ? ` (${B.noKg} without a weight)` : ""}`, B.maxkg ? _dwrkFmt(B.maxkg) + " kg" : "", B.maxkg ? Math.round(B.kg * 100 / B.maxkg) + "%" : "", B.maxkg ? (B.kg > B.maxkg ? "too heavy" : "OK") : ""]);
    if(B.deep) rows.push(["Depth", `${B.deep.dep} mm · ${B.deep.q.n || (DW_EQ[B.deep.q.t] || DW_EQ.other).lb}`, B.rd + " mm rack", "", B.deep.dep > B.rd ? "too deep" : B.deep.dep > B.rd - 150 ? "under 150 mm behind" : "OK"]);
    // v336
    if(B.S.rearN) rows.push(["Rear", `${B.S.rearN} unit${B.S.rearN === 1 ? "" : "s"} on the rear rails`, "", "", B.S.clash.size ? "front and rear clash" : "OK"]);
    B.poe.forEach(x => rows.push(["PoE", `${x.name} gives ${_dwrkFmt(x.load, 1)} W${x.est ? " (class maximum)" : ""}`, x.typed ? _dwrkFmt(x.typed) + " W typed" : "", "", x.typed >= x.load / 0.88 ? "OK" : "counted at " + _dwrkFmt(x.load / 0.88) + " W"]));
    if(B.ups) rows.push(["UPS", `${_dwrkFmt(B.ups.load)} W on ${_dwrkFmt(B.ups.cap)} W${B.ups.n > 1 ? ` (${B.ups.n} units)` : ""}`, _dwrkFmt(B.ups.cap) + " W", Math.round(B.ups.pct) + "%", B.ups.load > B.ups.cap ? "overloaded" : B.ups.pct > 80 ? "above 80%" : "OK"]);
    if(B.ups && B.ups.min != null) rows.push(["Backup", `about ${_dwrkFmt(B.ups.min)} min at this load`, _dwrkFmt(B.ups.wh) + " Wh", "", "rough: 92% × 80% depth × 80% ageing"]);
    if(B.cog != null) rows.push(["Balance", `centre of weight at ${Math.round(B.cog * 100)}% of the height`, "55%", "", B.kg >= 40 && B.cog > 0.55 && /^(floor|open2|open4)$/.test(_dwrkRt(r)) ? "top-heavy" : "OK"]);
    if(B.af) rows.push(["Airflow", Object.keys(DW_RK_AF).filter(k => B.af[k].length).map(k => `${B.af[k].length} ${DW_RK_AF[k].toLowerCase()}`).join(", "), "", "", B.af.fb.length && B.af.bf.length ? "against each other" : "OK"]);
    if(B.outl) rows.push(["Outlets", `${B.outl.cords} power cords`, `${B.outl.outl} outlets`, B.outl.outl ? Math.round(B.outl.cords * 100 / B.outl.outl) + "%" : "", B.outl.cords > B.outl.outl ? "too few outlets" : "OK"]);
    B.warn.forEach(w => rows.push(["CHECK", w, "", "", ""]));
    B.note.forEach(w => rows.push(["NOTE", w, "", "", ""]));
  });
  return {w:[0.12, 0.38, 0.14, 0.08, 0.28], rows};
}

// ═══════════════════════════════════════════════════════════════════════════
//  3 · PATCHING
// ═══════════════════════════════════════════════════════════════════════════
// Every problem with the links, keyed by end point and by link.
function dwRkChecks(M){
  const epBad = {}, add = (ep, s) => { (epBad[ep] = epBad[ep] || []).indexOf(s) < 0 && epBad[ep].push(s); };
  Object.keys(M.at).forEach(ep => {
    if(M.at[ep].length > _dwrkCap(M, ep)) add(ep, ep.indexOf("D:") === 0 ? "patched twice" : "port used twice");
    if(M.at[ep].filter(l => _dwrkOther(l, ep).indexOf("D:") === 0).length > 1) add(ep, "two devices on one port");
  });
  M.links.forEach(l => [l.a, l.b].forEach(ep => { const X = dwRkEp(M, ep); if(!X.ok) add(ep, X.bad || X.label); }));
  return epBad;
}
function _dwrkRoom(d, it){
  if(typeof dwRoomOfItem !== "function") return "";
  try{ const r = dwRoomOfItem(it, d); return r ? dwRoomLabel(r) : ""; }catch(e){ return ""; }
}
// The drawn cable between a device and a rack, if there is one.
function _dwrkCable(d, it, rack){
  if(!rack) return null;
  return (d.cables || []).find(c => (c.from === it.id && c.to === rack.id) || (c.to === it.id && c.from === rack.id)) || null;
}
function dwRkPatchRows(d){
  const M = dwRkModel(d), bad = dwRkChecks(M), rows = [], cab = [], cords = [];
  M.links.forEach(l => {
    const A = dwRkEp(M, l.a), B = dwRkEp(M, l.b);
    if(A.t === "D" || B.t === "D") cab.push(A.t === "D" ? [A, B, l] : [B, A, l]);
    else cords.push([A, B, l]);
  });
  if(cab.length){
    rows.push({sec:"Horizontal links — device to rack (cable ID = panel port)"});
    rows.push({hd:["CABLE ID", "DEVICE", "TYPE", "ROOM", "TO PANEL PORT", "PATCH CORD TO", "CABLE", "LENGTH (M)", "CHECK"]});
    cab.sort((a, b) => _dwrkCmp(a[1].label, b[1].label)).forEach(([D, X]) => {
      const T = D.it ? dwRkTrace(M, D.ep.slice(2)) : {}, C = D.it && X.E ? _dwrkCable(d, D.it, X.E.rack) : null, L = C && typeof dwCableLen === "function" ? dwCableLen(C, d) : null;
      const chk = [].concat(bad[D.ep] || [], bad[X.ep] || []);
      rows.push([X.ok ? X.label : "", D.label, D.it ? (dwKind(D.it.k) || {}).lb || "" : "", D.it ? _dwrkRoom(d, D.it) : "", X.label,
        T.sw && T.sw !== X ? T.sw.label : X.E && (X.E.q.t === "switch" || X.E.q.t === "router") ? "(straight to the switch)" : "",
        C ? (DW_CABLES[C.t] || DW_CABLES.cat6).lb : "", L && L.ok ? dwCeilM(L.total) : "", chk.join("; ") || (T.sw ? "OK" : "no switch port yet")]);
    });
  }
  if(cords.length){
    rows.push({sec:"Patch cords and trunks — port to port"});
    const pc = typeof dwPcRowOf === "function" && cords.some(q => dwPcOwn(d, q[2])) ? l => dwPcRowOf(d, M, l) : null;      // v352: what the cord is
    rows.push({hd:pc ? ["FROM", "TO", "CORD", "", "CONNECTORS", "COLOUR", "", "LENGTH (M)", "CHECK"] : ["FROM", "TO", "", "", "", "", "", "", "CHECK"]});
    cords.sort((a, b) => _dwrkCmp(a[0].label, b[0].label)).forEach(([A, B, l]) => { const q = pc && pc(l), w = [].concat(bad[A.ep] || [], bad[B.ep] || [], q ? q.warn : []).join("; ") || "OK"; rows.push(q ? [A.label, B.label, q.type, "", q.con, q.col, "", q.len, w] : [A.label, B.label, "", "", "", "", "", "", w]); });
  }
  const loose = _dwrkLoose(M);
  if(loose.length && (M.links.length || M.eqList.some(E => E.q.t === "patch"))){
    rows.push({sec:`Not patched yet (${loose.length})`});
    rows.push({hd:["DEVICE", "TYPE", "ROOM", "SWITCH FIELD", "PORT FIELD", "", "", "", ""]});
    loose.forEach(({it, tag}) => rows.push([tag === "—" ? "" : tag, (dwKind(it.k) || {}).lb || "", _dwrkRoom(d, it), (it.p || {}).sw || "", (it.p || {}).port || "", "", "", "", ""]));
  }
  const pe = M.eqList.filter(E => dwRkPatchable(E.q));
  if(pe.length && M.links.length){
    rows.push({sec:"Ports in use"});
    rows.push({hd:["EQUIPMENT", "TYPE", "PORTS", "USED", "FREE", "", "", "", "CHECK"]});
    pe.sort((a, b) => _dwrkCmp(a.name, b.name)).forEach(E => {
      const ids = dwRkPortIds(E.q), u = dwRkUsedPorts(M, E), inPorts = ids.filter(x => u.has(x)).length;
      rows.push([E.name, (DW_EQ[E.q.t] || DW_EQ.other).lb, ids.length, inPorts, ids.length - inPorts, "", "", "", u.size > inPorts ? "links to ports it does not have" : inPorts === ids.length ? "full" : "OK"]);
    });
  }
  return {w:[0.12, 0.11, 0.12, 0.12, 0.12, 0.12, 0.08, 0.07, 0.14], rows};
}

// ═══════════════════════════════════════════════════════════════════════════
//  4 · IP, VLAN, POE, RECORDERS
// ═══════════════════════════════════════════════════════════════════════════
function dwRkNet(d){
  const M = dwRkModel(d), devs = [], ipAt = {};
  M.items.forEach(it => {
    const p = it.p || {}, K = dwKind(it.k); if(!K || K.rack) return;
    if(!p.ip && !dwRkNeedsPort(it)) return;
    const S = dwRkDevSw(M, it), poe = dwRkPoe(it), nv = K.cam ? dwRkNvrOf(M, it) : null;
    const D = {it, tag:it.tag || "", lb:K.lb, ip:p.ip || "", vlan:p.vlan || "", S, poe, nv, ch:p.ch != null && p.ch !== "" ? String(p.ch) : "", warn:[]};
    if(D.ip && !dwRkIpOk(D.ip)) D.warn.push("not a valid IPv4 address");
    if(D.ip) (ipAt[_dwrkIpHost(D.ip)] = ipAt[_dwrkIpHost(D.ip)] || []).push(D);
    devs.push(D);
  });
  // rack equipment with an address (switches, NVRs, servers …)
  M.eqList.forEach(E => {
    if(!E.q.ip) return;
    const D = {E, tag:E.name, lb:(DW_EQ[E.q.t] || DW_EQ.other).lb, ip:String(E.q.ip), vlan:E.q.vlan || "", S:{name:"", port:""}, poe:{w:0}, warn:[]};
    if(!dwRkIpOk(D.ip)) D.warn.push("not a valid IPv4 address");
    (ipAt[_dwrkIpHost(D.ip)] = ipAt[_dwrkIpHost(D.ip)] || []).push(D);
    devs.push(D);
  });
  Object.keys(ipAt).forEach(ip => { if(ipAt[ip].length > 1) ipAt[ip].forEach(D => D.warn.push("same IP as " + ipAt[ip].filter(x => x !== D).map(x => x.tag).join(", "))); });
  // switch ports and PoE
  const sws = M.sws.map(s => ({s, devs:[], load:0, est:false, ports:{}, warn:[]}));
  devs.forEach(D => {
    if(!D.S || !D.S.sw) return;
    const X = sws.find(x => x.s === D.S.sw); X.devs.push(D);
    if(D.poe.w){ X.load += D.poe.w; if(D.poe.est) X.est = true; }
    if(D.S.port){ const k = String(D.S.port).trim(); (X.ports[k] = X.ports[k] || []).push(D); }
  });
  sws.forEach(X => {
    Object.keys(X.ports).forEach(k => { if(X.ports[k].length > 1){ X.warn.push(`port ${k} given to ${X.ports[k].map(D => D.tag).join(", ")}`); X.ports[k].forEach(D => D.warn.push(`port ${k} of ${X.s.name} shared`)); } });
    if(X.s.ports && X.devs.length > X.s.ports) X.warn.push(`${X.devs.length} devices on ${X.s.ports} ports`);
    if(X.s.poe != null && X.load > X.s.poe) X.warn.push(`PoE ${_dwrkFmt(X.load, 1)} W is above the ${X.s.poe} W budget`);
    else if(X.s.poe && X.load > X.s.poe * 0.8) X.warn.push("PoE above 80% of the budget");
  });
  // recorders
  const nvrs = M.nvrs.map(N => ({N, cams:[], warn:[]}));
  devs.forEach(D => { if(D.nv && D.nv.N){ nvrs.find(x => x.N === D.nv.N).cams.push(D); } else if(D.nv && D.nv.src === "lost") D.warn.push("its recorder was removed"); });
  nvrs.forEach(X => {
    const ch = {};
    X.cams.forEach(D => { if(D.ch){ (ch[D.ch] = ch[D.ch] || []).push(D); if(X.N.chn && Number(D.ch) > X.N.chn) D.warn.push(`channel ${D.ch} is above the ${X.N.chn} channels`); } });
    Object.keys(ch).forEach(k => { if(ch[k].length > 1){ X.warn.push(`channel ${k} given to ${ch[k].map(D => D.tag).join(", ")}`); ch[k].forEach(D => D.warn.push("channel " + k + " shared")); } });
    if(X.N.chn && X.cams.length > X.N.chn) X.warn.push(`${X.cams.length} cameras on ${X.N.chn} channels`);
  });
  const dupIp = Object.keys(ipAt).filter(ip => ipAt[ip].length > 1).length, badIp = devs.filter(D => D.ip && !dwRkIpOk(D.ip)).length;
  return {M, devs, sws, nvrs, dupIp, badIp};
}
function dwRkNetRows(d){
  const N = dwRkNet(d), rows = [];
  const shown = N.devs.filter(D => D.ip || D.vlan || D.S.name || D.poe.w || D.ch || D.warn.length);
  if(shown.length){
    rows.push({sec:"IP addresses, VLANs and switch ports"});
    rows.push({hd:["TAG", "TYPE", "IP ADDRESS", "VLAN", "SWITCH", "PORT", "POE (W)", "NVR / CH", "CHECK"]});
    shown.sort((a, b) => (a.ip ? 0 : 1) - (b.ip ? 0 : 1) || _dwrkIpSort(a.ip).localeCompare(_dwrkIpSort(b.ip)) || _dwrkCmp(a.tag, b.tag)).forEach(D => rows.push([D.tag, D.lb, D.ip, D.vlan,
      D.S.name, D.S.port, D.poe.w ? _dwrkFmt(D.poe.w, 1) + (D.poe.est ? "*" : "") : "", D.nv && D.nv.N ? D.nv.N.name + (D.ch ? " / " + D.ch : "") : D.ch ? "ch " + D.ch : "", D.warn.join("; ") || (D.ip ? "OK" : "")]));
    if(shown.some(D => D.poe.est)) rows.push(["NOTE", "* the IEEE 802.3 class maximum for the device type, until its own figure is typed", "", "", "", "", "", "", ""]);
  }
  const sw = N.sws.filter(X => X.devs.length || X.s.poe != null);
  if(sw.length){
    rows.push({sec:"Switches — ports and PoE budget"});
    rows.push({hd:["SWITCH", "PORTS", "DEVICES", "POE DEVICES", "POE LOAD (W)", "BUDGET (W)", "USE", "", "CHECK"]});
    sw.forEach(X => rows.push([X.s.name, X.s.ports || "", X.devs.length, X.devs.filter(D => D.poe.w).length, X.load ? _dwrkFmt(X.load, 1) + (X.est ? "*" : "") : "",
      X.s.poe != null ? _dwrkFmt(X.s.poe) : "", X.s.poe ? Math.round(X.load * 100 / X.s.poe) + "%" : "", "", X.warn.join("; ") || (X.s.poe != null ? "OK" : "")]));
  }
  if(N.nvrs.length && N.nvrs.some(X => X.cams.length || X.N.chn)){
    rows.push({sec:"Recorders — channels"});
    rows.push({hd:["NVR", "CHANNELS", "CAMERAS", "FREE", "", "", "", "", "CHECK"]});
    N.nvrs.forEach(X => rows.push([X.N.name, X.N.chn || "", X.cams.length, X.N.chn ? Math.max(0, X.N.chn - X.cams.length) : "", "", "", "", "", X.warn.join("; ") || (X.N.chn ? "OK" : "")]));
  }
  const vl = {};
  N.devs.forEach(D => { if(D.vlan){ const v = vl[D.vlan] = vl[D.vlan] || {n:0, nets:new Set()}; v.n++; if(dwRkIpOk(D.ip)) v.nets.add(_dwrkIpHost(D.ip).split(".").slice(0, 3).join(".") + ".x"); } });
  const vk = Object.keys(vl).sort(_dwrkCmp);
  if(vk.length){
    rows.push({sec:"VLANs"});
    rows.push({hd:["VLAN", "DEVICES", "ADDRESSES", "", "", "", "", "", ""]});
    vk.forEach(v => rows.push([v, vl[v].n, Array.from(vl[v].nets).sort().join(", "), "", "", "", "", "", ""]));
  }
  if(N.dupIp || N.badIp) rows.push(["CHECK", [N.dupIp ? `${N.dupIp} IP address${N.dupIp === 1 ? " is" : "es are"} used twice` : "", N.badIp ? `${N.badIp} not valid` : ""].filter(Boolean).join(" · "), "", "", "", "", "", "", ""]);
  return {w:[0.11, 0.14, 0.11, 0.06, 0.11, 0.06, 0.07, 0.1, 0.24], rows};
}

// ═══════════════════════════════════════════════════════════════════════════
//  5 · ELV SINGLE-LINE DIAGRAMS
// ═══════════════════════════════════════════════════════════════════════════
// A tree: root (the head end) → groups → devices. Built from the patching,
// the device fields and drawn cables.
function dwElvTrees(d){
  const M = dwRkModel(d), N = dwRkNet(d), trees = [], sysC = s => (DW_SYS[s] || {}).c || DW_NAVY;
  const byTag = (a, b) => _dwrkCmp(a.tag, b.tag), K = it => dwKind(it.k) || {};
  const grp = (list, keyOf, lbOf) => { const g = {}, order = []; list.forEach(x => { const k = keyOf(x); if(!g[k]){ g[k] = []; order.push(k); } g[k].push(x); }); return order.sort(_dwrkCmp).map(k => ({k, lb:lbOf(k, g[k]), list:g[k]})); };
  // CCTV: recorder → switch → cameras
  const cams = N.devs.filter(D => D.it && K(D.it).cam);
  if(cams.length){
    const heads = N.nvrs.map(X => ({N:X.N, list:X.cams, warn:X.warn})).filter(x => x.list.length);
    const none = cams.filter(D => !(D.nv && D.nv.N));
    if(none.length) heads.push({N:null, list:none, warn:[]});
    heads.forEach(H => trees.push({sys:"cctv", c:sysC("cctv"), title:"CCTV",
      root:{lb:H.N ? H.N.name : "No recorder set", sub:H.N ? `Recorder${H.N.chn ? " · " + H.N.chn + " ch" : ""} · ${H.list.length} camera${H.list.length === 1 ? "" : "s"}` : "Choose the NVR in each camera", warn:H.warn.join("; ")},
      // v347: by the switch found, not by the words typed: "SW-01" and "RK-01-SW-01" were two boxes, one without its ports, PoE and warnings
      groups:grp(H.list, D => (D.S.sw || D.S).name || "~", (k, L) => k === "~" ? "Switch not set" : k).map(G => {
        const X = N.sws.find(x => x.s.name === G.k);
        return {lb:G.lb, sub:X ? [X.s.ports ? X.devs.length + " / " + X.s.ports + " ports" : "", X.load ? "PoE " + _dwrkFmt(X.load) + (X.s.poe ? " / " + X.s.poe : "") + " W" : ""].filter(Boolean).join(" · ") : "", warn:X ? X.warn.join("; ") : "",
          leaves:G.list.sort((a, b) => _dwrkCmp(a.tag, b.tag)).map(D => ({lb:[D.tag, D.ch ? "ch " + D.ch : "", D.ip, D.S.port ? "p " + D.S.port : ""].filter(Boolean).join(" · "), warn:D.warn.length > 0}))};
      })}));
  }
  // Access control: controller → doors → their parts; loose devices
  const acs = M.items.filter(it => K(it).sys === "acs" && it.k !== "acs_ctrl");
  if(acs.length){
    const by = {};
    acs.forEach(it => { const H = _dwrkHeadOf(M, it, "ctrl", ["acs_ctrl"]); const k = H.h ? H.h.id : "~"; (by[k] = by[k] || []).push(it); });
    Object.keys(by).sort((a, b) => _dwrkCmp(a === "~" ? "~" : (M.byId[a] || {}).tag, b === "~" ? "~" : (M.byId[b] || {}).tag)).forEach(k => {
      const h = M.byId[k], L = by[k].sort(byTag), doors = L.filter(it => K(it).door), loose = L.filter(it => !K(it).door), cap = h ? _dwrkNum((h.p || {}).drs) : null;
      const groups = doors.map(it => ({lb:it.tag + ((it.p || {}).dname ? " · " + it.p.dname : ""), sub:"Door",
        leaves:typeof dwDoorBom === "function" ? Object.entries(dwDoorBom(it)).map(([kk, n]) => ({lb:(DW_KINDS[kk] || {}).lb + (n > 1 ? " ×" + n : "")})) : []}));
      if(loose.length) groups.push({lb:doors.length ? "Other devices" : "Devices", sub:"", leaves:loose.map(it => ({lb:[it.tag, K(it).lb].filter(Boolean).join(" · ")}))});
      trees.push({sys:"acs", c:sysC("acs"), title:"Access control", root:{lb:h ? h.tag : "No controller set", sub:h ? `Door controller${cap ? " · " + cap + " doors" : ""} · ${doors.length} door${doors.length === 1 ? "" : "s"}` : "Choose the controller in each device",
        warn:cap && doors.length > cap ? `${doors.length} doors on a ${cap}-door controller` : ""}, groups});
    });
  }
  // Fire alarm and intrusion: panel → loop / zone → devices
  [["fa", "fa_panel", "loop", "Fire alarm", "Loop", "lpn"], ["ids", "ids_panel", "z", "Intrusion", "Zone", ""]].forEach(([sys, pk, gk, title, glb, capK]) => {
    const devs = M.items.filter(it => K(it).sys === sys && it.k !== pk);
    if(!devs.length) return;
    const by = {};
    devs.forEach(it => { const H = _dwrkHeadOf(M, it, "pnl", [pk]); const k = H.h ? H.h.id : "~"; (by[k] = by[k] || []).push(it); });
    Object.keys(by).forEach(k => {
      const h = M.byId[k], cap = h && capK ? _dwrkNum((h.p || {})[capK]) : null, warn = [];
      const groups = grp(by[k], it => String((it.p || {})[gk] || "~"), kk => kk === "~" ? glb + " not set" : glb + " " + kk).map(G => {
        const addr = {}, L = G.list.slice().sort((a, b) => (Number((a.p || {}).addr) || 1e9) - (Number((b.p || {}).addr) || 1e9) || byTag(a, b));
        if(sys === "fa") L.forEach(it => { const a = (it.p || {}).addr; if(a != null && a !== "") (addr[a] = addr[a] || []).push(it); });
        const dup = Object.keys(addr).filter(a => addr[a].length > 1);
        if(dup.length) warn.push(`${G.lb}: address ${dup.join(", ")} used twice`);
        if(cap && G.k !== "~" && Number(G.k) > cap) warn.push(`${G.lb} is above the panel's ${cap} loops`);
        return {lb:G.lb, sub:`${L.length} device${L.length === 1 ? "" : "s"}`, warn:dup.length ? "address used twice" : "",
          leaves:L.map(it => { const p = it.p || {}; return {lb:[it.tag, sys === "fa" && p.addr != null && p.addr !== "" ? "addr " + p.addr : "", K(it).lb].filter(Boolean).join(" · "), warn:sys === "fa" && addr[p.addr] && addr[p.addr].length > 1}; })};
      });
      trees.push({sys, c:sysC(sys), title, root:{lb:h ? h.tag : "No panel set", sub:h ? K(h).lb + (cap ? ` · ${cap} loops` : "") : "Choose the panel in each device", warn:warn.join("; ")}, groups});
    });
  });
  // PA: amplifier → zone → speakers, with the tap load against the rating
  const pa = M.items.filter(it => K(it).sys === "pa" && it.k !== "pa_amp");
  if(pa.length){
    const by = {};
    pa.forEach(it => { const H = _dwrkHeadOf(M, it, "amp", ["pa_amp"]); const k = H.h ? H.h.id : "~"; (by[k] = by[k] || []).push(it); });
    Object.keys(by).forEach(k => {
      const h = M.byId[k], L = by[k], load = L.reduce((a, it) => a + (Number((it.p || {}).tap) || 0), 0), rate = h ? _dwrkNum((h.p || {}).apw) : null;
      trees.push({sys:"pa", c:sysC("pa"), title:"Public address", root:{lb:h ? h.tag : "No amplifier set", sub:(h ? "Amplifier" + (rate ? " · " + rate + " W" : "") : "Choose the amplifier in each speaker") + (load ? ` · load ${_dwrkFmt(load, 1)} W` : ""),
        warn:rate && load > rate ? "speaker load above the amplifier" : rate && load > rate * 0.8 ? "load above 80% of the amplifier (keep 20% spare)" : ""},
        groups:grp(L, it => String((it.p || {}).zone || "~"), kk => kk === "~" ? "Zone not set" : "Zone " + kk).map(G => {
          const w = G.list.reduce((a, it) => a + (Number((it.p || {}).tap) || 0), 0);
          return {lb:G.lb, sub:`${G.list.length} item${G.list.length === 1 ? "" : "s"}${w ? " · " + _dwrkFmt(w, 1) + " W" : ""}`, leaves:G.list.sort(byTag).map(it => ({lb:[it.tag, (it.p || {}).tap ? it.p.tap + " W" : "", K(it).lb].filter(Boolean).join(" · ")}))};
        })});
    });
  }
  // Network between racks: rack → racks fed from it (by the uplink field)
  const racks = M.racks.filter(r => ((r.p || {}).eq || []).length || (r.p || {}).up);
  if(racks.length >= 2 || (racks.length && M.sws.some(s => s.E))){
    const tagN = r => _dwrkNorm(r.tag), upOf = r => { const u = _dwrkNorm((r.p || {}).up); return u ? racks.find(x => x !== r && tagN(x) === u) : null; };
    const swLine = r => M.sws.filter(s => s.E && s.E.rack === r).map(s => s.name + (s.ports ? ` (${s.ports} ports)` : ""));
    // v347: racks that name each other as uplink were on no diagram: the first of them stands as the root
    const roots = racks.filter(r => !upOf(r)), met = new Set(), mark = r => { if(met.has(r)) return; met.add(r); racks.filter(y => upOf(y) === r).forEach(mark); };
    roots.forEach(mark); racks.slice().sort(byTag).forEach(r => { if(!met.has(r)){ roots.push(r); mark(r); } });
    roots.sort(byTag).forEach(root => {
      const kids = racks.filter(r => upOf(r) === root && r !== root).sort(byTag);
      const below = r => { const out = [], seen = new Set([root]); const walk = (x, depth) => racks.filter(y => upOf(y) === x && !seen.has(y)).forEach(y => { seen.add(y); out.push("↳ " + y.tag + (depth ? " (via " + x.tag + ")" : "")); walk(y, depth + 1); }); walk(r, 0); return out; };
      const groups = [{lb:(root.tag || "Rack") + " (this rack)", sub:"Core", leaves:swLine(root).map(s => ({lb:s}))}].concat(kids.map(r => ({lb:r.tag, sub:(DW_CABLES[(r.p || {}).upc] || {}).lb || "uplink",
        leaves:swLine(r).map(s => ({lb:s})).concat(below(r).map(s => ({lb:s})))})));
      trees.push({sys:"net", c:sysC("net"), title:"Network", root:{lb:root.tag || "Rack", sub:`${kids.length} rack${kids.length === 1 ? "" : "s"} fed from it`}, groups});
    });
  }
  return trees;
}
// Pages: trees split into columns, packed side by side while they fit.
function dwElvPages(d, per){
  const trees = dwElvTrees(d), Lc = Math.max(5, per - 9), cpp = Math.max(3, Math.floor(((per + 1) * 5.2 + 40) * 1.05 / 42));
  const pages = [];
  let cur = [], used = 0;
  trees.forEach(T => {
    const cols = [];
    T.groups.forEach(G => {
      const n = Math.max(1, Math.ceil(G.leaves.length / Lc));
      for(let i = 0; i < n; i++) cols.push({G, leaves:G.leaves.slice(i * Lc, (i + 1) * Lc), cont:i > 0});
    });
    if(!cols.length) cols.push({G:{lb:"", sub:"", leaves:[]}, leaves:[], cont:false, empty:true});
    for(let i = 0; i < cols.length; i += cpp){
      const seg = {T, cols:cols.slice(i, i + cpp), cont:i > 0}, need = seg.cols.length + (used ? 1 : 0);
      if(used && used + need > cpp){ pages.push(cur); cur = []; used = 0; }
      used += seg.cols.length + (cur.length ? 1 : 0); cur.push(seg);
    }
  });
  if(cur.length) pages.push(cur);
  return pages;
}
function dwElvPaint(P, d, chunk, A, f){
  const units = chunk.reduce((a, s, i) => a + s.cols.length + (i ? 1 : 0), 0);
  const colW = Math.min(44 * f, (A.w - 8) / Math.max(units, 1)), bw = colW * 0.88, x0 = A.x + 4;
  const top = A.y + A.h - 10 - 6 * f, rbh = 9 * f, gbh = 8.5 * f, lp = 5.2 * f, lh = 4.2 * f, sz = Math.min(1.9 * f, bw / 14);
  const box = (x, y, w, h, c, fill, lb, sub, warn, bold) => {
    P.style({stroke:c, fill, lw:0.3}); P.path([[x, y - h, x + w, y - h, x + w, y, x, y]], true);
    P.text(dwFitText(lb || "", w - 2, sz * (bold ? 1.12 : 1), true), x + w / 2, y - h * (sub || warn ? 0.36 : 0.52), {size:sz * (bold ? 1.12 : 1), bold:true, al:"c", va:"m", color:DW_INK});
    if(sub || warn) P.text(dwFitText(warn ? "⚠ " + warn : sub, w - 2, sz * 0.82, false), x + w / 2, y - h * 0.74, {size:sz * 0.82, al:"c", va:"m", color:warn ? "#B45309" : DW_MUTE});
  };
  let ux = 0;
  chunk.forEach((seg, si) => {
    if(si) ux += 1;
    const T = seg.T, sx = x0 + ux * colW, sw = seg.cols.length * colW;
    P.text(dwFitText((T.title + (seg.cont ? " (continued)" : "")).toUpperCase(), sw - 2, 2.2 * f, true), sx + 1, top + 3.2 * f, {size:2.2 * f, bold:true, color:T.c});
    const rw = Math.min(sw - colW * 0.12, Math.max(bw, 60 * f)), rx = sx + (sw - rw) / 2;
    box(rx, top, rw, rbh, T.c, dwHexMix(T.c, 0.82), T.root.lb, T.root.sub, T.root.warn, true);
    const gy = top - rbh - 9 * f, busY = top - rbh - 4.5 * f;
    const cxs = seg.cols.map((c, i) => sx + i * colW + bw / 2);
    P.style({stroke:T.c, lw:0.35});
    P.path([[rx + rw / 2, top - rbh, rx + rw / 2, busY]], false);
    const bx0 = Math.min(rx + rw / 2, ...cxs), bx1 = Math.max(rx + rw / 2, ...cxs);      // v347: with one group too: its line stopped beside the head end's
    if(bx1 > bx0 && !seg.cols[0].empty) P.path([[bx0, busY, bx1, busY]], false);
    seg.cols.forEach((C, i) => {
      const gx = sx + i * colW;
      if(C.empty) return;
      P.style({stroke:T.c, lw:0.35}); P.path([[cxs[i], busY, cxs[i], gy]], false);
      box(gx, gy, bw, gbh, T.c, dwHexMix(T.c, 0.92), C.G.lb + (C.cont ? " (cont.)" : ""), C.cont ? "" : C.G.sub, C.cont ? "" : C.G.warn, false);
      const bx = gx + 2 * f;
      let y = gy - gbh - 1.4 * f;
      if(C.leaves.length){ P.style({stroke:"#90A4AE", lw:0.2}); P.path([[bx, gy - gbh, bx, y - (C.leaves.length - 1) * lp - lh / 2]], false); }
      C.leaves.forEach(L => {
        const ly = y - lh / 2;
        P.style({stroke:"#90A4AE", lw:0.2}); P.path([[bx, ly, bx + 1.6 * f, ly]], false);
        P.style({stroke:L.warn ? "#E65100" : "#B0BAC6", fill:"#FFFFFF", lw:0.15}); P.path([[bx + 1.6 * f, y - lh, gx + bw, y - lh, gx + bw, y, bx + 1.6 * f, y]], true);
        P.text(dwFitText(L.lb, gx + bw - bx - 2.6 * f, sz * 0.9, false), bx + 2.2 * f, ly, {size:sz * 0.9, va:"m", color:L.warn ? "#B45309" : DW_INK});
        y -= lp;
      });
    });
    ux += seg.cols.length;
  });
  P.text("Drawn from the drawing: the patching, the device fields (recorder, controller, panel, amplifier, loop, zone) and drawn cables.", x0, A.y + 4 * f, {size:1.7 * f, color:DW_MUTE});
}

// ═══════════════════════════════════════════════════════════════════════════
//  SHEETS (PDF, preview), EXCEL, MENU
// ═══════════════════════════════════════════════════════════════════════════
// Registered with the MEP sheets so the export panel, the PDF and the preview
// treat them alike. "off": not ticked in the export panel until chosen, so an
// existing drawing's PDF keeps the pages it had.
if(typeof DW_MEP_SHEETS !== "undefined"){
  DW_MEP_SHEETS.rkb  = {lb:"Rack budget and space",           table:true, ck:"Rack budget and space", off:true};
  DW_MEP_SHEETS.ptch = {lb:"Patching and cable schedule",     table:true, ck:"Patching and cable schedule", off:true};
  DW_MEP_SHEETS.ipt  = {lb:"IP, VLAN, PoE and NVR channels",  table:true, ck:"IP, VLAN, PoE and NVR channels", off:true};
  DW_MEP_SHEETS.elv  = {lb:"ELV single-line diagrams",        ck:"ELV single-line diagrams", off:true};
  DW_MEP_SHEETS.lbl  = {lb:"Cable and equipment labels",      ck:"Cable and equipment labels", off:true};      // v336
}
const DW_RK_KINDS = ["rkb", "ptch", "ipt", "elv", "lbl"];
function dwRkSheetPages(d, kind, per){
  if(kind === "rkb") return dwMepChunks(dwRkBudgetRows(d).rows, per);
  if(kind === "ptch") return dwMepChunks(dwRkPatchRows(d).rows, per);
  if(kind === "ipt") return dwMepChunks(dwRkNetRows(d).rows, per);
  if(kind === "elv") return dwElvPages(d, per);
  if(kind === "lbl"){ const L = dwRkLabelList(d), n = 4 * Math.max(1, Math.floor((per - 1) / 2)), out = []; for(let i = 0; i < L.length; i += n) out.push(L.slice(i, i + n)); return out; }
  return typeof dwCbSheetPages === "function" ? dwCbSheetPages(d, kind, per) : [];      // v313
}
function dwRkPaint(P, d, kind, chunk, A, f){
  if(kind === "rkb") dwMepTable(P, dwRkBudgetRows(d).w, chunk, A, f);
  else if(kind === "ptch") dwMepTable(P, dwRkPatchRows(d).w, chunk, A, f);
  else if(kind === "ipt") dwMepTable(P, dwRkNetRows(d).w, chunk, A, f);
  else if(kind === "elv") dwElvPaint(P, d, chunk, A, f);
  else if(kind === "lbl") dwRkLabelPaint(P, chunk, A, f);
  else if(typeof dwCbPaint === "function") dwCbPaint(P, d, kind, chunk, A, f);           // v313
}
function dwRkEmptyNote(kind){
  return {rkb:"No rack has equipment yet. Open a rack's elevation and add what goes in it.",
    ptch:"Nothing is patched yet. Open a rack, tap ⇄ Ports on a patch panel or switch, or use the actions below.",
    ipt:"No device has an IP address, a switch or a recorder yet.",
    elv:"No CCTV, access, fire alarm, PA, intrusion or racks on this drawing yet.",
    lbl:"No rack equipment or patching yet, so there are no labels to print."}[kind] || (typeof dwCbEmptyNote === "function" ? dwCbEmptyNote(kind) : "");
}
// Preview with the actions for that sheet.
window.dwRkSheetOpen = function(kind){
  const E = _dwE; if(!E || DW_RK_KINDS.indexOf(kind) < 0) return;
  const d = E.d, list = dwRkSheetPages(d, kind, dwMepPer(d, "A3")), ed = E.canEdit;
  const P = new DwSvg();
  if(list.length) dwComposeExtra(P, d, kind, list[0], {paper:"A3", sheet:`1 / ${list.length}`});
  const acts = !ed ? [] : kind === "rkb" ? [["dwRkBlankAll()", "Fill free U with blanking panels"]]
    : kind === "ptch" ? [["dwRkAutoCords()", "Connect patch panels to switches, port by port"], ["dwRkAutoPatch()", "Patch unpatched devices to free panel ports"], ["dwRkWriteSw()", "Write switch and port into the devices"]]
    : kind === "ipt" ? [["dwRkAutoCh()", "Number NVR channels"], ["dwRkFillIp()", "Fill missing IP addresses…"]] : [];
  dwSheet(`${dwSheetHead(DW_MEP_SHEETS[kind].lb, list.length > 1 ? `${list.length} sheets at A3 — the first one here` : dwTitleOf(d))}
  <div class="dw-body">${list.length ? `<div class="dw-mep-prev">${P.end({px:1200, cls:"dw-prev"})}</div>` : `<div class="dw-note">${_dwEsc(dwRkEmptyNote(kind))}</div>`}
  ${acts.length ? `<div class="dw-acts" style="flex-wrap:wrap">${acts.map(a => `<button type="button" class="btn btn-sm btn-secondary" onclick="${a[0]}">${_dwEsc(a[1])}</button>`).join("")}</div>` : ""}</div>
  <div class="dw-ft"><button class="btn btn-secondary" onclick="dwSheetClose()">Close</button>${list.length ? `<button class="btn btn-primary" onclick="dwMepSheetPdf('${kind}')">⬇ PDF</button>` : ""}</div>`, {wide:true});
};
function dwRkMenuItems(d, ed){
  const M = dwRkModel(d), out = [], filled = M.racks.filter(r => ((r.p || {}).eq || []).length).length;
  const net = (d.items || []).some(it => (it.p || {}).ip || dwRkNeedsPort(it));
  if(filled) out.push({v:"rk_rkb", label:`▤ Rack budget — power, heat, weight, U space (${filled})`});
  if(M.links.length || (ed && filled && net)) out.push({v:"rk_ptch", label:`⇄ Patching and cable schedule${M.links.length ? " (" + M.links.length + ")" : ""}`});
  if(net) out.push({v:"rk_ipt", label:"🌐 IP, VLAN, PoE and NVR channels"});
  if(dwElvTrees(d).length) out.push({v:"rk_elv", label:"⚡ ELV single-line diagrams"});
  if(filled){ const nL = dwRkLabelList(d).length; if(nL) out.push({v:"rk_lbl", label:`🏷 Cable and equipment labels to print (${nL})`}); }
  return out;
}
function dwRkMenuDo(v){
  if(!/^rk_/.test(v || "")) return false;
  dwRkSheetOpen(v.slice(3));
  return true;
}
// Excel: added after the MEP sheets.
function dwRkSheets(d, sheet){
  const M = dwRkModel(d);
  let N0 = null; try{ N0 = dwRkNet(d); }catch(e){}
  // v336: the planner's columns are added after "Check", so the old columns keep their place
  sheet("Rack budget", "Racks: space, power, heat, weight, depth, UPS, balance, airflow", ["Rack", "U", "U used", "U free", "Free U", "Power (W)", "Design kW", "PDU A needs (W)", "PDU A kW", "PDU B needs (W)", "PDU B kW", "Heat (BTU/h)", "Weight (kg)", "Max load (kg)", "Deepest (mm)", "Rack depth (mm)", "Check",
    "Rear units", "UPS load (W)", "UPS rating (W)", "UPS load %", "Backup (min, rough)", "Centre of weight (% of height)", "Airflow", "Power cords", "PDU outlets", "Notes"],
    M.racks.filter(r => ((r.p || {}).eq || []).length).map(r => { const B = dwRkBudget(r, d, N0);
      return [r.tag || "", B.S.U, B.S.used, B.S.freeU, _dwrkRanges(B.S.free), B.W ? Math.round(B.W) : "", B.kw || "", B.W ? Math.round(B.needA) : "", B.pa != null ? B.pa : "", B.W ? Math.round(B.needB) : "", B.pb != null ? B.pb : "",
        B.W ? Math.round(B.btu) : "", B.kg ? dwRound(B.kg, 1) : "", B.maxkg || "", B.deep ? B.deep.dep : "", B.rd, B.warn.join("; "),
        B.S.rearN || "", B.ups ? Math.round(B.ups.load) : "", B.ups ? Math.round(B.ups.cap) : "", B.ups ? Math.round(B.ups.pct) : "", B.ups && B.ups.min != null ? Math.round(B.ups.min) : "",
        B.cog != null ? Math.round(B.cog * 100) : "", B.af ? Object.keys(DW_RK_AF).filter(k => B.af[k].length).map(k => `${B.af[k].length} ${DW_RK_AF[k].toLowerCase()}`).join(", ") : "",
        B.outl ? B.outl.cords : "", B.outl ? B.outl.outl : "", B.note.join("; ")]; }));
  const bad = dwRkChecks(M), pr = [];
  M.links.forEach(l => {
    const A = dwRkEp(M, l.a), B = dwRkEp(M, l.b), D = A.t === "D" ? A : B.t === "D" ? B : null, X = D === A ? B : D === B ? A : null;
    if(D){ const T = D.it ? dwRkTrace(M, D.ep.slice(2)) : {}, C = D.it && X.E ? _dwrkCable(d, D.it, X.E.rack) : null, L = C && typeof dwCableLen === "function" ? dwCableLen(C, d) : null;
      pr.push([X.ok ? X.label : "", D.label, D.it ? (dwKind(D.it.k) || {}).lb : "", D.it ? _dwrkRoom(d, D.it) : "", X.label, T.sw ? T.sw.E.name : "", T.sw ? T.sw.port : "", C ? (DW_CABLES[C.t] || DW_CABLES.cat6).lb : "", L && L.ok ? dwCeilM(L.total) : "", [].concat(bad[D.ep] || [], bad[X.ep] || []).join("; ")]); }
    else { const q = typeof dwPcRowOf === "function" && dwPcOwn(d, l) ? dwPcRowOf(d, M, l) : null; pr.push(["", "", "Patch cord / trunk", "", A.label + " ↔ " + B.label, "", "", q ? [q.type, q.con, q.col].filter(Boolean).join(", ") : "", q ? q.len : "", [].concat(bad[A.ep] || [], bad[B.ep] || []).join("; ")]); }
  });
  sheet("Patching", "Patching: horizontal links (cable ID = panel port) and patch cords", ["Cable ID", "Device", "Type", "Room", "Panel port", "Switch", "Switch port", "Cable", "Length (m)", "Check"], pr.sort((a, b) => _dwrkCmp(a[0] || a[4], b[0] || b[4])));
  const pm = [];
  M.eqList.filter(E => dwRkPatchable(E.q)).forEach(E => dwRkPortIds(E.q).forEach(port => {
    const ep = dwRkEpKey(E, port), L = M.at[ep] || [];
    pm.push([E.rack.tag || "", E.name, (DW_EQ[E.q.t] || DW_EQ.other).lb, port, dwRkLabel(E, port), L.map(l => dwRkEp(M, _dwrkOther(l, ep)).label).join(", "), (bad[ep] || []).join("; ")]);
  }));
  if(M.links.length) sheet("Port map", "Every port of the patch panels and switches", ["Rack", "Equipment", "Type", "Port", "Label", "Connected to", "Check"], pm);
  const N = dwRkNet(d);
  sheet("Network", "IP, VLAN, switch port, PoE and NVR channel", ["Tag", "Type", "IP address", "VLAN", "Switch", "Port", "From", "PoE (W)", "PoE figure", "NVR", "Channel", "Check"],
    N.devs.filter(D => D.ip || D.vlan || D.S.name || D.poe.w || D.ch).sort((a, b) => _dwrkIpSort(a.ip).localeCompare(_dwrkIpSort(b.ip)) || _dwrkCmp(a.tag, b.tag)).map(D => [D.tag, D.lb, D.ip, D.vlan, D.S.name, D.S.port,
      D.S.src === "patch" ? "patching" : D.S.src === "field" ? "device field" : "", D.poe.w ? dwRound(D.poe.w, 1) : "", D.poe.w ? (D.poe.est ? "class maximum (" + D.poe.std + ")" : "entered") : "", D.nv && D.nv.N ? D.nv.N.name : "", D.ch, D.warn.join("; ")]));
  sheet("PoE budget", "Switches: ports and PoE budget", ["Switch", "Ports", "Devices", "PoE devices", "PoE load (W)", "Budget (W)", "Use %", "Check"],
    N.sws.filter(X => X.devs.length || X.s.poe != null).map(X => [X.s.name, X.s.ports || "", X.devs.length, X.devs.filter(D => D.poe.w).length, dwRound(X.load, 1), X.s.poe != null ? X.s.poe : "", X.s.poe ? Math.round(X.load * 100 / X.s.poe) : "", X.warn.join("; ")]));
  const nc = [];
  N.nvrs.forEach(X => X.cams.slice().sort((a, b) => (Number(a.ch) || 1e9) - (Number(b.ch) || 1e9) || _dwrkCmp(a.tag, b.tag)).forEach(D => nc.push([X.N.name, X.N.chn || "", D.ch, D.tag, D.ip, D.warn.join("; ")])));
  sheet("NVR channels", "Recorders: which camera on which channel", ["NVR", "Channels", "Channel", "Camera", "IP address", "Check"], nc);
  const sl = [];
  dwElvTrees(d).forEach(T => T.groups.forEach(G => (G.leaves.length ? G.leaves : [{lb:""}]).forEach(L => sl.push([T.title, T.root.lb, G.lb, L.lb, [T.root.warn, G.warn].filter(Boolean).join("; ")]))));
  sheet("ELV single-line", "ELV single-line diagrams as a list", ["System", "Head end", "Group", "Device", "Check"], sl);
  // v336: the labels to print, one row a label (for a label printer's import)
  const LL = dwRkLabelList(d);
  if(LL.length) sheet("Labels to print", "Cable and equipment labels (TIA-606: the same ID at both ends of a cable)", ["Label", "Kind", "Where / to", "Copies"],
    LL.map(L => [L.id, L.k === "rack" ? "Rack" : L.k === "eq" ? "Equipment" : "Cable", L.sub, 1]));
}
// The Labels sheet of the Excel export: every panel port with its label and
// what it is patched to.
function dwRkLabelRows(d){
  const M = dwRkModel(d), out = [];
  M.eqList.filter(E => E.q.t === "patch" || E.q.t === "odf").forEach(E => dwRkPortIds(E.q).forEach(port => {
    const ep = dwRkEpKey(E, port);
    out.push([E.rack.tag || "", E.code, port, dwRkLabel(E, port), (M.at[ep] || []).map(l => dwRkEp(M, _dwrkOther(l, ep)).label).join(", ")]);
  }));
  return out;
}

// v336: labels to print — the rack, each unit, and each cable twice (one at
// each end, the same ID, TIA-606). A patch cord carries both of its ends.
function dwRkLabelList(d){
  const M = dwRkModel(d), out = [];
  M.racks.filter(r => ((r.p || {}).eq || []).length).slice().sort((a, b) => _dwrkCmp(a.tag, b.tag)).forEach(r => {
    const p = r.p || {};
    out.push({k:"rack", id:r.tag || "RACK", sub:`Rack · ${Number(p.u) || 42} U`});
    M.eqList.filter(E => E.rack === r && E.q.t !== "blank" && E.q.t !== "cm").sort((a, b) => (Number(b.q.u) || 0) - (Number(a.q.u) || 0)).forEach(E =>
      out.push({k:"eq", id:E.name, sub:`${(DW_EQ[E.q.t] || DW_EQ.other).lb} · U${Number(E.q.u) || 1}${dwRkRear(E.q) ? " rear" : ""}`}));
  });
  const cab = [];
  M.links.forEach(l => {
    const A = dwRkEp(M, l.a), B = dwRkEp(M, l.b);
    if(!A.ok || !B.ok) return;
    const D = A.t === "D" ? A : B.t === "D" ? B : null, X = D === A ? B : D === B ? A : null;
    if(D && X){ cab.push({k:"cab", id:X.label, sub:`Panel end → ${D.label}`}, {k:"cab", id:X.label, sub:`Device end · ${D.label}`}); }
    else if(!D){ const id = A.label + " / " + B.label; cab.push({k:"cab", id, sub:"Patch cord · end 1"}, {k:"cab", id, sub:"Patch cord · end 2"}); }
  });
  cab.sort((a, b) => _dwrkCmp(a.id, b.id));
  return out.concat(cab);
}
function dwRkLabelPaint(P, chunk, A, f){
  const x0 = A.x + 4, W = A.w - 8, cols = 4, cw = W / cols, lh = 2 * 5.2 * f;
  let y = A.y + A.h - 14;
  P.text("Print at 100%, cut on the dashed lines. A cable has the same ID at both ends (TIA-606).", x0 + 1, y - 3.4 * f, {size:1.8 * f, color:DW_MUTE});
  y -= 5.2 * f;
  const col = {rack:DW_NAVY, eq:"#2E7D32", cab:"#1565C0"};
  (chunk || []).forEach((L, i) => {
    const cx = x0 + (i % cols) * cw, cy = y - Math.floor(i / cols) * lh;
    P.style({stroke:"#9AA7B8", lw:0.15, dash:[1, 0.6]}); P.path([[cx + 0.6, cy - lh + 0.6, cx + cw - 0.6, cy - lh + 0.6, cx + cw - 0.6, cy - 0.6, cx + 0.6, cy - 0.6]], true);
    P.style({fill:col[L.k] || DW_INK, stroke:null}); P.path([[cx + 0.6, cy - lh + 0.6, cx + 0.6 + 1.4 * f, cy - lh + 0.6, cx + 0.6 + 1.4 * f, cy - 0.6, cx + 0.6, cy - 0.6]], true);
    P.text(dwFitText(String(L.id || ""), cw - 4 * f, 2.6 * f, true), cx + 2.8 * f, cy - 4.2 * f, {size:2.6 * f, bold:true, color:DW_INK});
    P.text(dwFitText(String(L.sub || ""), cw - 4 * f, 1.6 * f, false), cx + 2.8 * f, cy - 7.8 * f, {size:1.6 * f, color:DW_MUTE});
  });
}

// ═══════════════════════════════════════════════════════════════════════════
//  EDITING: rack sheet, port map, device panel, actions
// ═══════════════════════════════════════════════════════════════════════════
function _dwrkRack(){ const E = _dwE; return E && E.d.items.find(x => x.id === E.rackId); }
// Summary line under the rack sheet's title: free U and the budget.
function dwRkSumHTML(it){
  const B = dwRkBudget(it, _dwE && _dwE.d), bits = [];
  if(B.S.free.length) bits.push(`Free: ${_dwEsc(_dwrkRanges(B.S.free))}`);
  if(B.W) bits.push(`${_dwrkFmt(B.btu)} BTU/h`);
  if(B.kg) bits.push(`${_dwrkFmt(B.kg, 1)} kg${B.maxkg ? " of " + _dwrkFmt(B.maxkg) : ""}`);
  if(B.S.rearN) bits.push(`${B.S.rearN} on the rear rails`);                                   // v336
  if(B.ups) bits.push(`UPS ${Math.round(B.ups.pct)}%${B.ups.min != null ? ", about " + _dwrkFmt(B.ups.min) + " min" : ""}`);
  const w = B.warn.filter(x => !/overlap|outside the/.test(x));
  return (bits.length ? `<div>${bits.join(" · ")}</div>` : "") + w.map(x => `<div style="color:var(--danger)">⚠ ${_dwEsc(x)}</div>`).join("")
    + B.note.map(x => `<div>ⓘ ${_dwEsc(x)}</div>`).join("");
}
// The rack's own fields and actions, under the equipment list.
function dwRkRackToolsHTML(it, ed){
  const p = it.p || {}, B = dwRkBudget(it, _dwE && _dwE.d);
  const cm = dwRkCmNeed(it, _dwE && _dwE.d);
  return `<div class="dw-rk-b">${ed ? `<button type="button" class="btn btn-sm btn-secondary" onclick="dwRkCatAdd()">+ From the catalogue (typical figures)</button>` : ""}<button type="button" class="btn btn-sm btn-secondary" onclick="dwRkCopyText()">📋 Copy the rack as text</button>${ed && cm.put.length ? `<button type="button" class="btn btn-sm btn-secondary" onclick="dwRkCmAdd()">+ ${cm.put.length} cable manager${cm.put.length === 1 ? "" : "s"} beside the patched units</button>` : ""}</div>
    ${cm.n ? `<div class="dw-note">${cm.n} patched unit${cm.n === 1 ? " has" : "s have"} no cable manager beside ${cm.n === 1 ? "it" : "them"}${cm.n > cm.fit ? `, and ${cm.n - cm.fit === 1 ? "one has" : cm.n - cm.fit + " have"} no free U for it. Leave 1 U between the panel and its switch` : ""}. In 3D the cords then run along the edge of the unit.</div>` : ""}
    ${typeof DW_PC_TIE !== "undefined" ? `<label class="dw-lbl">Patch cords held together by</label><select ${ed ? `onchange="dwRkTie(this.value)"` : "disabled"}>${Object.keys(DW_PC_TIE).map(k => `<option value="${k}" ${String(p.tie || "") === k ? "selected" : ""}>${DW_PC_TIE[k][0]}</option>`).join("")}</select>` : ""}
    <div class="dw-sh" style="margin-top:12px">Budget</div>
    <div class="dw-2"><div><label class="dw-lbl">Max load (kg)</label><input type="number" min="0" inputmode="decimal" value="${_dwEsc(p.maxkg == null ? "" : p.maxkg)}" ${ed ? `onchange="dwRkRackSet('maxkg',this.value)"` : "disabled"} placeholder="e.g. 800"></div>
    <div><label class="dw-lbl">Design kW</label><input type="number" min="0" step="any" inputmode="decimal" value="${_dwEsc(p.kw == null ? "" : p.kw)}" ${ed ? `onchange="dwRkRackSet('kw',this.value)"` : "disabled"}></div></div>
    ${ed && B.S.freeF.length ? `<div class="dw-rk-b"><button type="button" class="btn btn-sm btn-secondary" onclick="dwRkBlank()">Fill ${B.S.freeFU} free U with blanking panels</button></div>` : ""}`;
}
window.dwRkRackSet = function(k, v){
  const it = _dwrkRack(); if(!it || !_dwE.canEdit) return;
  dwEdBegin();
  const n = _dwrkNum(v); it.p = it.p || {};
  if(n == null || n < 0) delete it.p[k]; else it.p[k] = n;
  dwEdChanged({noRender:true}); dwRackPaint();
};
// Extra fields of one unit, folded away so the row stays short on a phone.
function dwRkEqMoreHTML(it, q, i, ed){
  const t = q.t, inp = (k, lb, type, ph) => `<label>${lb}<input ${type === "number" ? `type="number" min="0" step="any" inputmode="decimal"` : ""} value="${_dwEsc(q[k] == null ? "" : q[k])}" placeholder="${_dwEsc(ph || "")}" ${ed ? `onchange="dwRkEqSet(${i},'${k}',this.value,${type === "number" ? 1 : 0})"` : "disabled"}></label>`;
  const f = [];
  if(t === "switch" || t === "router") f.push(inp("sfp", "SFP ports", "number", "0"));
  if(t === "switch") f.push(inp("poe", "PoE budget (W)", "number", "e.g. 370"));
  if(t === "nvr") f.push(inp("chn", "Channels", "number", "e.g. 32"));
  if(t !== "blank" && t !== "cm" && t !== "shelf" && t !== "patch" && t !== "odf") f.push(inp("ip", "IP address", "text", "10.0.0.2"));
  if(t !== "blank" && t !== "cm") f.push(inp("kg", "Weight (kg)", "number"), inp("dep", "Depth (mm)", "number"));
  // v336: rear mounting, airflow, UPS rating and battery
  const sel = (k, lb, opts) => `<label>${lb}<select ${ed ? `onchange="dwRkEqSet(${i},'${k}',this.value,0)"` : "disabled"}>${opts.map(o => `<option value="${o[0]}" ${String(q[k] || "") === o[0] ? "selected" : ""}>${o[1]}</option>`).join("")}</select></label>`;
  f.push(sel("sd", "Mounted on", [["", "Front rails"], ["r", "Rear rails"]]));
  if(t !== "blank" && t !== "cm" && t !== "shelf" && t !== "patch" && t !== "odf") f.push(sel("af", "Airflow", [["", "Not set"]].concat(Object.keys(DW_RK_AF).map(k => [k, DW_RK_AF[k]]))));
  if(t === "ups") f.push(inp("va", "Rating (VA)", "number", "e.g. 3000"), inp("wcap", "Rating (W)", "number", "e.g. 2700"), inp("bwh", "Battery (Wh)", "number", "e.g. 860"));
  if(t !== "blank" && t !== "cm" && t !== "shelf" && t !== "patch" && t !== "odf") f.push(`<label>PSU feed<select ${ed ? `onchange="dwRkEqSet(${i},'pf',this.value,0)"` : "disabled"}>${[["", "Not set"], ["A", "PDU A"], ["B", "PDU B"], ["AB", "A + B (dual)"]].map(o => `<option value="${o[0]}" ${String(q.pf || "") === o[0] ? "selected" : ""}>${o[1]}</option>`).join("")}</select></label>`);
  const ports = dwRkPatchable(q) ? `<button type="button" class="btn btn-sm btn-secondary" onclick="dwRkPortsOpen(${jsArg(it.id)},${i})">⇄ Ports</button>` : "";
  if(!f.length && !ports) return "";
  // v342: stays open while its fields are filled in (each change paints the list again)
  const ok = q.id || "#" + i, op = _dwE && _dwE.eqOpen && _dwE.eqOpen[ok];
  return `<details class="dw-eq-m"${op ? " open" : ""} ontoggle="dwRkEqOpen(${jsArg(ok)},this.open)"><summary>More</summary><div class="dw-eq-a">${f.join("")}</div></details>${ports}`;
}
window.dwRkEqOpen = function(k, on){ const E = _dwE; if(E){ E.eqOpen = E.eqOpen || {}; E.eqOpen[k] = !!on; } };
window.dwRkEqSet = function(i, k, v, num){
  const it = _dwrkRack(); if(!it || !_dwE.canEdit || !it.p || !it.p.eq || !it.p.eq[i]) return;
  dwEdBegin();
  const q = it.p.eq[i];
  if(num){ const n = _dwrkNum(v); if(n == null || n < 0) delete q[k]; else q[k] = n; }
  else { const s = (k === "ip" ? _digitsAscii(v || "") : String(v || "")).trim(); if(s) q[k] = s; else delete q[k]; }      // v342: an address typed in Arabic digits
  dwEdChanged({noRender:true}); dwRackPaint();
};
// v374: patched units with no cable manager beside them, and the free U where one would serve them
function dwRkCmNeed(it, d){
  const p = it && it.p || {}, eq = p.eq || [], out = {n:0, fit:0, put:[]}; if(!d || !eq.length) return out;
  const S = dwRkSpace(it), M = dwRkModel(d), on = {}, cm = {}; eq.forEach(q => { if(q.t === "cm" && !dwRkRear(q)) for(let k = 0; k < Math.max(1, Number(q.h) || 1); k++) cm[(Number(q.u) || 1) + k] = 1; });
  M.links.forEach(l => { if(String(l.a).indexOf("E:") || String(l.b).indexOf("E:")) return; [l.a, l.b].forEach(e => { const X = dwRkEp(M, e); if(X.E && X.E.rack.id === it.id && !dwRkRear(X.E.q)) on[X.E.i] = X.E.q; }); });
  const L = Object.values(on).map(q => { const u = Number(q.u) || 1; return [u - 1, u + Math.max(1, Number(q.h) || 1)]; }).filter(b => !b.some((u, s) => { for(let k = 0; k < 3; k++, u += s ? 1 : -1){ if(cm[u]) return true; if(u < 1 || u > S.U || S.occF[u]) return false; } return false; })), free = u => u >= 1 && u <= S.U && !S.occF[u] && !S.occR[u], cnt = {};
  out.n = L.length; L.forEach(b => b.filter(free).forEach(u => { cnt[u] = (cnt[u] || 0) + 1; })); let left = L.slice();
  Object.keys(cnt).map(Number).sort((a, b) => cnt[b] - cnt[a] || b - a).forEach(u => { const n = left.filter(b => b.indexOf(u) >= 0).length; if(!n) return; out.put.push(u); out.fit += n; left = left.filter(b => b.indexOf(u) < 0); });
  return out;
}
window.dwRkTie = function(v){ const it = _dwrkRack(); if(!it || !_dwE.canEdit || !DW_PC_TIE[v]) return; dwEdBegin(); it.p = it.p || {}; if(v) it.p.tie = v; else delete it.p.tie; dwEdChanged({noRender:true}); dwRackPaint(); };
window.dwRkCmAdd = function(){
  const it = _dwrkRack(); if(!it || !_dwE.canEdit) return; const c = dwRkCmNeed(it, _dwE.d), C = DW_RK_CAT.find(x => x.id === "cm1"); if(!c.put.length) return;
  dwEdBegin(); c.put.forEach(u => it.p.eq.push(Object.assign({id:dwId("q"), u, n:"", m:"Cable manager 1U"}, C.q))); dwEdChanged({noRender:true}); dwRackPaint();
  saveToast(`${c.put.length} cable manager${c.put.length === 1 ? "" : "s"} added ✓`);
};
// v374: what is wrong with each unit marked red, and what puts it right
function dwRkWhy(it){
  const eq = (it.p || {}).eq || [], S = dwRkSpace(it), U = S.U, nm = q => String(q.n || "").trim() || (DW_EQ[q.t] || DW_EQ.other).lb, u0 = q => Number(q.u) || 1, h = q => Math.max(1, Number(q.h) || 1), top = q => u0(q) + h(q) - 1, L = [];
  S.out.forEach(i => { const q = eq[i], u = u0(q); if(u < 1) return L.push(`${nm(q)}: U${u} is below the rack. The lowest is U1.`); if(u > U) return L.push(`${nm(q)}: U${u} is above the rack. The highest is U${U}.`);
    const r = U - u + 1, low = U - h(q) + 1; L.push(`${nm(q)} starts at U${u} and is ${h(q)} U high, so it goes out of the top of the rack (U${U}). Set its height to ${r === 1 ? "1" : r + " or less"}${h(q) < U / 2 && low >= 1 ? `, or its U to ${low}` : ""}.`); });
  for(let i = 0; i < eq.length; i++) for(let j = i + 1; j < eq.length; j++){ const a = eq[i], b = eq[j], lo = Math.max(u0(a), u0(b)), hi = Math.min(top(a), top(b), U); if(hi < lo || S.out.has(i) && S.out.has(j)) continue; const at = lo === hi ? "U" + lo : `U${lo} to U${hi}`; if(dwRkRear(a) === dwRkRear(b)) L.push(`${nm(a)} and ${nm(b)} are both at ${at}. Move one of them.`); else if(S.clash.has(i) && S.clash.has(j)) L.push(`${nm(a)} and ${nm(b)}, one on the front and one on the rear rails, are too deep together at ${at}.`); }
  return L.length > 6 ? L.slice(0, 6).concat(`and ${L.length - 6} more`) : L;
}
window.dwRkBlank = function(){
  const it = _dwrkRack(); if(!it || !_dwE.canEdit) return;
  const S = dwRkSpace(it); if(!S.freeF.length) return toast("No free U in this rack");
  dwEdBegin();
  it.p.eq = it.p.eq || [];
  S.freeF.forEach(r => it.p.eq.push({id:dwId("q"), u:r[0], h:r[1] - r[0] + 1, n:"", t:"blank", m:"", w:0}));
  dwEdChanged({noRender:true}); dwRackPaint();
  saveToast(`${S.freeFU} U filled with blanking panels ✓`);
};
window.dwRkBlankAll = function(){
  const E = _dwE; if(!E || !E.canEdit) return;
  const racks = E.d.items.filter(x => (dwKind(x.k) || {}).rack && ((x.p || {}).eq || []).length);
  let n = 0;
  dwEdBegin();
  racks.forEach(r => { const S = dwRkSpace(r); S.freeF.forEach(x => { r.p.eq.push({id:dwId("q"), u:x[0], h:x[1] - x[0] + 1, n:"", t:"blank", m:"", w:0}); n += x[1] - x[0] + 1; }); });
  if(!n){ E.undo.pop(); return toast("No free U in any rack"); }
  dwEdChanged(); dwRkSheetOpen("rkb");
  saveToast(`${n} U filled with blanking panels ✓`);
};
// ── v336: catalogue of typical units ──
// Typical figures of common models of each kind, rounded; not one maker's
// datasheet. The model box gets the description, the name stays empty.
const DW_RK_CAT = [
  {id:"pp24", g:"Patch panels", lb:"Patch panel 24 × Cat6, 1U", q:{t:"patch", h:1, w:0, kg:1.2, dep:120, ports:24, af:"pa"}},
  {id:"pp48", g:"Patch panels", lb:"Patch panel 48 × Cat6, 2U", q:{t:"patch", h:2, w:0, kg:2.3, dep:120, ports:48, af:"pa"}},
  {id:"pp24a", g:"Patch panels", lb:"Patch panel 24 × Cat6A shielded, 1U", q:{t:"patch", h:1, w:0, kg:1.6, dep:150, ports:24, af:"pa"}},
  {id:"pp48a", g:"Patch panels", lb:"Patch panel 48 × Cat6A shielded, 2U", q:{t:"patch", h:2, w:0, kg:3, dep:150, ports:48, af:"pa"}},
  {id:"pp24g", g:"Patch panels", lb:"Patch panel 24 × Cat7A GG45, 1U", q:{t:"patch", h:1, w:0, kg:1.8, dep:150, ports:24, af:"pa"}},
  {id:"pp24t", g:"Patch panels", lb:"Patch panel 24 × Cat7A TERA, 1U", q:{t:"patch", h:1, w:0, kg:1.8, dep:150, ports:24, af:"pa"}},
  {id:"pp24e", g:"Patch panels", lb:"Patch panel 24 × Cat8.1 shielded RJ45, 1U", q:{t:"patch", h:1, w:0, kg:1.8, dep:150, ports:24, af:"pa"}},
  {id:"fp24", g:"Patch panels", lb:"Fibre panel 24 × LC duplex, 1U", q:{t:"odf", h:1, w:0, kg:2.5, dep:250, ports:24, af:"pa"}},
  {id:"fp48", g:"Patch panels", lb:"Fibre panel 48 × LC duplex, 2U", q:{t:"odf", h:2, w:0, kg:4, dep:250, ports:48, af:"pa"}},
  {id:"sw24", g:"Switches and routers", lb:"Switch 24 × 1G, 4 SFP, no PoE, 1U", q:{t:"switch", h:1, w:35, kg:3, dep:250, ports:24, sfp:4, af:"pa"}},
  {id:"sw24p", g:"Switches and routers", lb:"Switch 24 × 1G PoE+ (370 W), 4 SFP, 1U", q:{t:"switch", h:1, w:450, kg:4.5, dep:350, ports:24, sfp:4, poe:370, af:"ss"}},
  {id:"sw48p", g:"Switches and routers", lb:"Switch 48 × 1G PoE+ (740 W), 4 SFP+, 1U", q:{t:"switch", h:1, w:880, kg:6, dep:440, ports:48, sfp:4, poe:740, af:"fb"}},
  {id:"sw10g", g:"Switches and routers", lb:"Aggregation switch 16 × 10G SFP+, 1U", q:{t:"switch", h:1, w:150, kg:5, dep:400, ports:4, sfp:16, af:"fb"}},
  {id:"rt1", g:"Switches and routers", lb:"Router / firewall 8 × 1G, 2 SFP, 1U", q:{t:"router", h:1, w:60, kg:4, dep:300, ports:8, sfp:2, af:"fb"}},
  {id:"nvr32", g:"Recorders and servers", lb:"NVR 32 channels, 8 bays, 2U", q:{t:"nvr", h:2, w:150, kg:12, dep:500, chn:32, af:"fb"}},
  {id:"nvr64", g:"Recorders and servers", lb:"NVR 64 channels, 16 bays, 3U", q:{t:"nvr", h:3, w:250, kg:20, dep:600, chn:64, af:"fb"}},
  {id:"srv1", g:"Recorders and servers", lb:"Server 1U", q:{t:"server", h:1, w:350, kg:16, dep:750, af:"fb"}},
  {id:"srv2", g:"Recorders and servers", lb:"Server 2U", q:{t:"server", h:2, w:500, kg:25, dep:750, af:"fb"}},
  {id:"st12", g:"Recorders and servers", lb:"Storage 12 bays, 2U", q:{t:"storage", h:2, w:300, kg:25, dep:650, af:"fb"}},
  {id:"ups15", g:"Power", lb:"UPS 1.5 kVA / 1350 W, 2U", q:{t:"ups", h:2, w:60, kg:25, dep:480, va:1500, wcap:1350, bwh:400, af:"fb"}},
  {id:"ups3", g:"Power", lb:"UPS 3 kVA / 2700 W, 2U", q:{t:"ups", h:2, w:150, kg:40, dep:650, va:3000, wcap:2700, bwh:860, af:"fb"}},
  {id:"ups6", g:"Power", lb:"UPS 6 kVA / 5400 W online, 3U", q:{t:"ups", h:3, w:300, kg:60, dep:680, va:6000, wcap:5400, bwh:1000, af:"fb"}},
  {id:"pdu8", g:"Power", lb:"PDU 8 outlets, 1U", q:{t:"pdu", h:1, w:0, kg:1.5, dep:60, ports:8, af:"pa"}},
  {id:"pdu12", g:"Power", lb:"PDU 12 outlets with meter, 1U", q:{t:"pdu", h:1, w:5, kg:2, dep:150, ports:12, af:"pa"}},
  {id:"cm1", g:"Accessories", lb:"Cable manager 1U", q:{t:"cm", h:1, w:0, kg:0.8, dep:80}},
  {id:"cm2", g:"Accessories", lb:"Cable manager 2U", q:{t:"cm", h:2, w:0, kg:1.5, dep:80}},
  {id:"sh1", g:"Accessories", lb:"Fixed shelf 1U", q:{t:"shelf", h:1, w:0, kg:3, dep:450}},
  {id:"sh2", g:"Accessories", lb:"Cantilever shelf 2U", q:{t:"shelf", h:2, w:0, kg:4, dep:350}},
  {id:"bp1", g:"Accessories", lb:"Blanking panel 1U", q:{t:"blank", h:1, w:0, kg:0.3, dep:20}}
];
function _dwrkCatNote(c){
  const q = c.q, b = [];
  if(q.w) b.push(q.w + " W"); if(q.kg) b.push(q.kg + " kg"); if(q.dep) b.push(q.dep + " mm deep");
  if(q.poe) b.push("PoE " + q.poe + " W"); if(q.bwh) b.push(q.bwh + " Wh battery");
  return b.join(" · ");
}
// The lowest U (heavy units) or the highest U where h U are free on the
// front rails, and a rear unit there, if any, leaves room for the depth.
function _dwrkFit(rack, S, q){
  const h = Math.max(1, Number(q.h) || 1), U = S.U, rd = Number((rack.p || {}).d) || 1000, eq = (rack.p || {}).eq || [];
  const ok = u0 => { for(let k = u0; k < u0 + h; k++){ if(S.occF[k]) return false; if(S.occR[k] && dwRkDepOf(q) + dwRkDepOf(eq[S.occR[k] - 1]) > rd - 100) return false; } return true; };
  if((Number(q.kg) || 0) >= 15){ for(let u = 1; u + h - 1 <= U; u++) if(ok(u)) return u; }
  else { for(let u = U - h + 1; u >= 1; u--) if(ok(u)) return u; }
  return null;
}
window.dwRkCatAdd = async function(){
  const it0 = _dwrkRack(); if(!it0 || !_dwE.canEdit || typeof uiChoose !== "function") return;
  const groups = DW_RK_CAT.map(c => c.g).filter((g, i, a) => a.indexOf(g) === i);
  const g = await uiChoose("Typical figures of common models, rounded. Check the watts, weight and depth against the datasheet of the unit you fit.", groups.map(x => ({label:x, v:x})), {title:"Add from the catalogue"});
  if(!g) return;
  const id = await uiChoose("", DW_RK_CAT.filter(c => c.g === g).map(c => ({label:c.lb, note:_dwrkCatNote(c), v:c.id})), {title:g});
  const c = DW_RK_CAT.find(x => x.id === id), it = _dwrkRack();
  if(!c || !it || !_dwE.canEdit) return;
  const q = Object.assign({id:dwId("q"), u:1, n:"", m:c.lb}, JSON.parse(JSON.stringify(c.q)), {cat:c.id});
  const u = _dwrkFit(it, dwRkSpace(it), q);
  if(u == null) return toast(`No ${q.h} U free on the front of this rack`);
  q.u = u;
  dwEdBegin();
  it.p = it.p || {}; it.p.eq = it.p.eq || [];
  const was = _dwrkNames(_dwE.d);
  it.p.eq.push(q);
  _dwrkNamesTo(_dwE.d, was);
  dwEdChanged({noRender:true}); dwRackPaint();
  saveToast(`${c.lb} added at U${u}${q.h > 1 ? "–" + (u + q.h - 1) : ""} ✓`);
};
// ── v336: the rack as plain text (to paste into a chat with Claude, a mail or a
// rack-as-code tool). Only what is typed on the drawing.
function dwRkRackText(it, d){
  const p = it.p || {}, B = dwRkBudget(it, d), L = [];
  L.push(`Rack ${it.tag || ""}: ${B.S.U} U, ${p.w || 600} × ${B.rd} mm${B.maxkg ? `, max load ${B.maxkg} kg` : ""}${B.kw ? `, design ${B.kw} kW` : ""}`);
  L.push("Units, top to bottom:");
  (p.eq || []).slice().sort((a, b) => (Number(b.u) || 0) - (Number(a.u) || 0)).forEach(q => {
    const u0 = Number(q.u) || 1, h = Math.max(1, Number(q.h) || 1), b = [];
    b.push(`U${u0}${h > 1 ? "–" + (u0 + h - 1) : ""}`, dwRkRear(q) ? "rear" : "front", (DW_EQ[q.t] || DW_EQ.other).lb);
    if(q.n) b.push(q.n); if(q.m) b.push(q.m);
    if(Number(q.w)) b.push(q.w + " W"); if(_dwrkNum(q.kg) != null) b.push(q.kg + " kg"); if(_dwrkNum(q.dep) != null) b.push(q.dep + " mm deep");
    if(dwRkPortsOf(q)) b.push(dwRkPortsOf(q) + (q.t === "pdu" ? " outlets" : " ports")); if(dwRkSfpOf(q)) b.push(dwRkSfpOf(q) + " SFP");
    if(_dwrkNum(q.poe) != null) b.push("PoE budget " + q.poe + " W"); if(_dwrkNum(q.chn) != null) b.push(q.chn + " channels");
    if(_dwrkNum(q.va) != null) b.push(q.va + " VA"); if(_dwrkNum(q.wcap) != null) b.push(q.wcap + " W rating"); if(_dwrkNum(q.bwh) != null) b.push(q.bwh + " Wh battery");
    if(DW_RK_AF[q.af]) b.push("airflow " + DW_RK_AF[q.af].toLowerCase()); if(q.pf) b.push("feed " + q.pf); if(q.ip) b.push("IP " + q.ip);
    L.push("- " + b.join(", "));
  });
  L.push(`Totals: ${B.S.used} of ${B.S.U} U used, ${_dwrkFmt(B.W)} W, ${_dwrkFmt(B.btu)} BTU/h, ${_dwrkFmt(B.kg, 1)} kg`);
  B.warn.forEach(w => L.push("Check: " + w));
  B.note.forEach(w => L.push("Note: " + w));
  return L.join("\n");
}
window.dwRkCopyText = function(){
  const it = _dwrkRack(); if(!it || typeof copyValue !== "function") return;
  copyValue(dwRkRackText(it, _dwE.d), "Rack");
};
// ── Links ──
function _dwrkLinks(d){ if(!Array.isArray(d.plinks)) d.plinks = []; return d.plinks; }
function _dwrkEnsureId(rack, i){ const q = rack.p.eq[i]; if(!q.id) q.id = dwId("q"); return q; }
function dwRkLink(d, a, b){
  const L = _dwrkLinks(d), M = dwRkModel(d);
  if(a === b || L.some(l => (l.a === a && l.b === b) || (l.a === b && l.b === a))) return false;
  const ok = (ep, other) => other.indexOf("D:") === 0 ? dwRkFreeForDev(M, ep) : dwRkFreeForPort(M, ep);
  if(!ok(a, b) || !ok(b, a)) return false;
  const l = {id:dwId("l"), a, b}; if(typeof dwPcStart === "function" && a.indexOf("E:") === 0 && b.indexOf("E:") === 0){ l.co = {}; dwPcStart(d); }      // v352: a new cord has its own length, colour and connectors (86)
  L.push(l);
  return true;
}
function dwRkUnlinkEp(d, ep){ const L = _dwrkLinks(d), n = L.length; d.plinks = L.filter(l => l.a !== ep && l.b !== ep); if(n > d.plinks.length) _dwrkSwaSync(d); return n - d.plinks.length; }
// v342: after links go, the switch and port that "Write switch and port" put
// into the devices follow the patching: moved on, or taken out again. What a
// person typed (no p.swa) is never touched.
function _dwrkSwaSync(d){
  if(!(d.items || []).some(it => it.p && it.p.swa)) return;
  const M = dwRkModel(d);
  M.items.forEach(it => {
    const p = it.p; if(!p || !p.swa) return;
    const T = dwRkTrace(M, it.id);
    if(T.sw){ p.sw = T.sw.E.name; p.port = T.sw.port; } else { delete p.sw; delete p.port; delete p.swa; }
  });
}
// v347: devices name their switch by "rack-unit". A unit renamed, moved or added above another (the unnamed
// ones are numbered from the top) takes its new name into them: they stayed on a switch that was not there.
// Units of racks drawn before v307 have no id: what is patched to them, or recorded on them, went by their place in the
// list, and by the place of another unit once one above them was removed.
function _dwrkIds(d, rackId){
  const r = (d.items || []).find(x => x.id === rackId);
  ((r && r.p && r.p.eq) || []).forEach((q, i) => {
    if(q.id) return; q.id = dwId("q");
    const old = rackId + ":#" + i, now = rackId + ":" + q.id;
    (d.items || []).forEach(x => { if(x.p && x.p.nvr === "Q:" + old) x.p.nvr = "Q:" + now; });
    (Array.isArray(d.plinks) ? d.plinks : []).forEach(l => ["a", "b"].forEach(k => { if(String(l[k]).indexOf("E:" + old + ":") === 0) l[k] = "E:" + now + l[k].slice(old.length + 2); }));
  });
}
function _dwrkNames(d){ const o = {}; dwRkModel(d).eqList.forEach(E => { if(E.q.id && (E.q.t === "switch" || E.q.t === "router")) o[E.key] = E.name; }); return o; }
function _dwrkNamesTo(d, was){
  const now = _dwrkNames(d), pairs = Object.keys(now).filter(k => was[k] && was[k] !== now[k]).map(k => [was[k], now[k]]);
  if(!pairs.length || !(d.items || []).some(it => it.p && it.p.sw)) return;
  dwTagsMoved(d, pairs);
}
["dwRackAdd", "dwRackSet", "dwRackDel"].forEach(k => {
  const f = window[k]; if(typeof f !== "function") return;
  window[k] = function(){ const E = _dwE; if(E && E.canEdit) _dwrkIds(E.d, E.rackId); const was = E && E.canEdit ? _dwrkNames(E.d) : null, r = f.apply(this, arguments); if(was) _dwrkNamesTo(E.d, was); return r; };
});
// v342: a copy of a patched device is not patched, so it starts without the
// switch and port that were written from the patching.
if(typeof window.dwDupSel === "function"){
  const _dwRkDup = window.dwDupSel;
  window.dwDupSel = function(){
    const r = _dwRkDup.apply(this, arguments), c = typeof _dwSelObj === "function" ? _dwSelObj() : null;
    if(c && c.p && c.p.swa){ delete c.p.sw; delete c.p.port; delete c.p.swa; dwEdPanel(); }
    return r;
  };
}
// Port map of one unit: what each port goes to, connect and disconnect.
window.dwRkPortsOpen = function(rackId, i){
  const E = _dwE, rack = E && E.d.items.find(x => x.id === rackId); if(!rack || !rack.p || !rack.p.eq || !rack.p.eq[i]) return;
  E.rkPorts = {rackId, i};
  const M = dwRkModel(E.d), qid = rack.p.eq[i].id || "#" + i, X = M.eqs[rack.id + ":" + qid], bad = dwRkChecks(M), ed = E.canEdit;
  const rows = dwRkPortIds(X.q).map(port => {
    const ep = dwRkEpKey(X, port), L = M.at[ep] || [], to = L.map(l => dwRkEp(M, _dwrkOther(l, ep)).label).join(", "), b = bad[ep];
    return `<div class="dw-eq dw-port${b ? " bad" : ""}"><b>${_dwEsc(dwRkLabel(X, port))}</b>
      <span>${to ? _dwEsc(to) : `<span class="dw-note">free</span>`}${typeof dwPcPortHTML === "function" ? dwPcPortHTML(E.d, M, ep) : ""}${b ? ` <span style="color:var(--danger)">⚠ ${_dwEsc(b.join("; "))}</span>` : ""}</span>
      ${ed ? (dwRkFreeForPort(M, ep) ? `<button type="button" class="btn btn-sm btn-secondary" onclick="dwRkPatchPort(${jsArg(ep)})">Connect</button>` : "") + (L.length ? `<button type="button" class="dw-x sm" aria-label="Disconnect" onclick="dwRkUnpatch(${jsArg(ep)})">✕</button>` : "") : ""}</div>`;
  }).join("");
  dwSheet(`${dwSheetHead("Ports — " + X.name, `${(DW_EQ[X.q.t] || DW_EQ.other).lb} · ${dwRkPortIds(X.q).length} ports · ${dwRkUsedPorts(M, X).size} in use`)}
  <div class="dw-body"><div class="dw-note">Labels follow TIA-606: rack-panel:port. A device's cable ID is its panel port.</div>${rows}</div>
  <div class="dw-ft"><button class="btn btn-secondary" data-gb onclick="dwRackOpen(${jsArg(rack.id)})">Back to the rack</button></div>`, {wide:true});
};
function _dwrkReopen(){ const E = _dwE; if(E && E.rkPorts) dwRkPortsOpen(E.rkPorts.rackId, E.rkPorts.i); }
window.dwRkUnpatch = function(ep){
  const E = _dwE; if(!E || !E.canEdit) return;
  dwEdBegin();
  if(!dwRkUnlinkEp(E.d, ep)){ E.undo.pop(); return; }
  dwEdChanged({noRender:true}); _dwrkReopen();
};
// Connect a port: to a device not yet patched, or to a free port of another unit.
window.dwRkPatchPort = async function(ep){
  const E = _dwE; if(!E || !E.canEdit) return;
  const M = dwRkModel(E.d), X = dwRkEp(M, ep); if(!X.E) return;
  const devs = dwRkFreeForDev(M, ep) ? _dwrkLoose(M) : [];
  const others = M.eqList.filter(Q => Q !== X.E && dwRkPatchable(Q.q) && dwRkPortIds(Q.q).some(pt => dwRkFreeForPort(M, dwRkEpKey(Q, pt))));
  const list = devs.map(({it, ep:de, tag}) => ({v:de, label:`${tag} · ${(dwKind(it.k) || {}).lb || ""}`}))
    .concat(others.map(Q => ({v:"Q:" + Q.key, label:`⇄ A port of ${Q.name} (${(DW_EQ[Q.q.t] || DW_EQ.other).lb})`})));
  if(!list.length) return toast("Nothing free to connect");
  const v = await uiChoose("Connect " + X.label, list, {title:"Connect to"});
  if(!v) return;
  let to = v;
  if(v.indexOf("Q:") === 0){
    const Q = M.eqs[v.slice(2)]; if(!Q) return;
    const free = dwRkPortIds(Q.q).filter(pt => dwRkFreeForPort(M, dwRkEpKey(Q, pt)));
    const pt = await uiChoose("Which port of " + Q.name + "?", free.map(pt => ({v:pt, label:dwRkLabel(Q, pt)})), {title:"Port"});
    if(!pt) return;
    to = dwRkEpKey(Q, pt);
  }
  dwEdBegin();
  // a unit with no id gets one now (the port key needs it)
  [ep, to].forEach(e => { const s = e.split(":"); if(s[0] === "E" && s[2].indexOf("#") === 0){ const r = E.d.items.find(x => x.id === s[1]); if(r) _dwrkEnsureId(r, Number(s[2].slice(1))); } });
  const fix = e => { const s = e.split(":"); if(s[0] !== "E" || s[2].indexOf("#") !== 0) return e; const r = E.d.items.find(x => x.id === s[1]); return "E:" + s[1] + ":" + r.p.eq[Number(s[2].slice(1))].id + ":" + s.slice(3).join(":"); };
  if(!dwRkLink(E.d, fix(ep), fix(to))){ E.undo.pop(); return toast("One of the two has no room for another connection"); }
  dwEdChanged({noRender:true}); _dwrkReopen();
};
// Device panel: patch from the device side.
window.dwRkPatchDev = async function(id){
  const E = _dwE; if(!E || !E.canEdit) return;
  const M = dwRkModel(E.d), it = M.byId[String(id).split(":")[0]]; if(!it) return;      // v352: "item:2" is an outlet's second port
  const units = M.eqList.filter(Q => dwRkPatchable(Q.q) && dwRkPortIds(Q.q).some(pt => dwRkFreeForDev(M, dwRkEpKey(Q, pt))));
  if(!units.length) return toast("No free port: add a patch panel or a switch to a rack first");
  const k = units.length === 1 ? units[0].key : await uiChoose("Patch " + (it.tag ? dwRkEp(M, "D:" + id).label : "the device"), units.map(Q => ({v:Q.key, label:`${Q.name} · ${(DW_EQ[Q.q.t] || DW_EQ.other).lb}`})), {title:"Which panel or switch?"});
  const Q = M.eqs[k]; if(!Q) return;
  const free = dwRkPortIds(Q.q).filter(pt => dwRkFreeForDev(M, dwRkEpKey(Q, pt)));
  const pt = await uiChoose("Which port of " + Q.name + "?", free.map(p2 => ({v:p2, label:dwRkLabel(Q, p2)})), {title:"Port"});
  if(!pt) return;
  dwEdBegin();
  if(!Q.q.id) _dwrkEnsureId(Q.rack, Q.i);
  if(!dwRkLink(E.d, "D:" + id, "E:" + Q.rack.id + ":" + Q.q.id + ":" + pt)){ E.undo.pop(); return toast("Already patched"); }
  dwEdChanged(); dwEdPanel();
};
window.dwRkUnpatchDev = function(id){
  const E = _dwE; if(!E || !E.canEdit) return;
  dwEdBegin();
  if(!dwRkUnlinkEp(E.d, "D:" + id)){ E.undo.pop(); return; }
  dwEdChanged(); dwEdPanel();
};
// ── Actions (each one is one Undo) ──
// Patch panel ports to switch ports in order: PP1 1..n → SW1, then on.
window.dwRkAutoCords = function(){
  const E = _dwE; if(!E || !E.canEdit) return;
  dwEdBegin();
  let n = 0;
  E.d.items.filter(x => (dwKind(x.k) || {}).rack).forEach(r => {
    (r.p.eq || []).forEach((q, i) => { if(dwRkPatchable(q) && !q.id) _dwrkEnsureId(r, i); });
    const M = dwRkModel(E.d), mine = M.eqList.filter(Q => Q.rack.id === r.id).sort((a, b) => (Number(b.q.u) || 0) - (Number(a.q.u) || 0));
    const copper = Q => dwRkPortIds(Q.q).filter(pt => /^\d+$/.test(pt)).map(pt => dwRkEpKey(Q, pt));
    const pp = [].concat(...mine.filter(Q => Q.q.t === "patch").map(copper)).filter(ep => dwRkFreeForPort(M, ep) && !(M.at[ep] || []).some(l => _dwrkOther(l, ep).indexOf("E:") === 0));
    const sw = [].concat(...mine.filter(Q => Q.q.t === "switch").map(copper)).filter(ep => !(M.at[ep] || []).length);
    for(let k = 0; k < Math.min(pp.length, sw.length); k++){ if(dwRkLink(E.d, pp[k], sw[k])) n++; }
  });
  if(!n){ E.undo.pop(); return toast("No free panel port and switch port to pair in the same rack"); }
  dwEdChanged(); dwRkSheetOpen("ptch");
  saveToast(`${n} patch cord${n === 1 ? "" : "s"} added ✓`);
};
// Devices not patched: to a free panel port in the rack their drawn cable
// goes to, else the nearest rack with a free panel port.
window.dwRkAutoPatch = function(){
  const E = _dwE; if(!E || !E.canEdit) return;
  dwEdBegin();
  const d = E.d;
  d.items.filter(x => (dwKind(x.k) || {}).rack).forEach(r => (r.p.eq || []).forEach((q, i) => { if((q.t === "patch" || q.t === "odf") && !q.id) _dwrkEnsureId(r, i); }));
  let n = 0;
  const M0 = dwRkModel(d), devs = _dwrkLoose(M0);
  devs.forEach(({it, ep:de, fib}) => {
    const M = dwRkModel(d), c0 = typeof dwItemCenter === "function" ? dwItemCenter(it, d) : [it.x, it.y];
    const freeIn = r => { for(const Q of M.eqList.filter(Q => Q.rack === r && Q.q.t === (fib ? "odf" : "patch")).sort((a, b) => (Number(b.q.u) || 0) - (Number(a.q.u) || 0))){ const pt = dwRkPortIds(Q.q).find(p2 => dwRkFreeForDev(M, dwRkEpKey(Q, p2))); if(pt) return dwRkEpKey(Q, pt); } return null; };
    const cab = (d.cables || []).find(c => (c.from === it.id && M.racks.some(r => r.id === c.to)) || (c.to === it.id && M.racks.some(r => r.id === c.from)));
    const order = M.racks.slice().sort((a, b) => Math.hypot(a.x - c0[0], a.y - c0[1]) - Math.hypot(b.x - c0[0], b.y - c0[1]));
    if(cab){ const r = M.byId[cab.from === it.id ? cab.to : cab.from]; order.splice(order.indexOf(r), 1); order.unshift(r); }
    for(const r of order){ const ep = freeIn(r); if(ep){ if(dwRkLink(d, de, ep)) n++; break; } }
  });
  if(!n){ E.undo.pop(); return toast(devs.length ? "No free patch panel port" : "Every device is already patched"); }
  dwEdChanged(); dwRkSheetOpen("ptch");
  saveToast(`${n} device${n === 1 ? "" : "s"} patched ✓${devs.length > n ? " — " + (devs.length - n) + " left without a free port" : ""}`);
};
// Switch and Port fields of the devices from the patching. A field someone
// typed is kept unless it was written here before (p.swa marks that).
window.dwRkWriteSw = function(){
  const E = _dwE; if(!E || !E.canEdit) return;
  dwEdBegin();
  const M = dwRkModel(E.d);
  let n = 0, kept = 0;
  M.items.forEach(it => {
    const T = dwRkTrace(M, it.id); if(!T.sw) return;
    const p = it.p = it.p || {}, sw = T.sw.E.name, pt = T.sw.port;
    if(p.sw === sw && String(p.port || "") === pt) return;
    if((p.sw || p.port) && !p.swa){ kept++; return; }
    p.sw = sw; p.port = pt; p.swa = 1; n++;
  });
  if(!n){ E.undo.pop(); return toast(kept ? `${kept} device${kept === 1 ? " has" : "s have"} a switch typed in by hand — left as they are` : "Nothing to write: patch devices through to a switch first"); }
  dwEdChanged(); dwRkSheetOpen("ptch");
  saveToast(`Switch and port written into ${n} device${n === 1 ? "" : "s"} ✓${kept ? " — " + kept + " typed by hand kept" : ""}`);
};
// NVR channels: cameras without one get the next free channel of their NVR.
window.dwRkAutoCh = function(){
  const E = _dwE; if(!E || !E.canEdit) return;
  const M = dwRkModel(E.d);
  if(!M.nvrs.length) return toast("Add an NVR first (on the plan, or in a rack)");
  dwEdBegin();
  let n = 0, noNvr = 0;
  const used = {};
  M.items.forEach(it => { const p = it.p || {}; if((dwKind(it.k) || {}).cam && p.ch != null && p.ch !== ""){ const N = dwRkNvrOf(M, it).N; if(N) (used[N.key] = used[N.key] || new Set()).add(Number(p.ch)); } });
  M.items.filter(it => (dwKind(it.k) || {}).cam).sort((a, b) => _dwrkCmp(a.tag, b.tag)).forEach(it => {
    const p = it.p = it.p || {}; if(p.ch != null && p.ch !== "") return;
    const N = dwRkNvrOf(M, it).N; if(!N){ noNvr++; return; }
    const u = used[N.key] = used[N.key] || new Set();
    let c = 1; while(u.has(c)) c++;
    u.add(c); p.ch = c; n++;
  });
  if(!n){ E.undo.pop(); return toast(noNvr ? `Choose the NVR in ${noNvr} camera${noNvr === 1 ? "" : "s"} first (there is more than one)` : "Every camera already has a channel"); }
  dwEdChanged(); dwRkSheetOpen("ipt");
  saveToast(`${n} camera${n === 1 ? "" : "s"} given a channel ✓`);
};
// IP addresses in sequence for devices that have none, skipping used ones.
window.dwRkFillIp = async function(){
  const E = _dwE; if(!E || !E.canEdit) return;
  const M = dwRkModel(E.d), want = M.items.filter(it => dwRkNeedsPort(it) && !DW_NO_IP.has(it.k) && !(it.p || {}).ip);
  if(!want.length) return toast("Every networked device already has an IP address");
  const sys = Array.from(new Set(want.map(it => dwSysOf(it))));
  const which = sys.length === 1 ? sys[0] : await uiChoose("Fill IP addresses", sys.map(s => ({v:s, label:`${(DW_SYS[s] || {}).lb || s} (${want.filter(it => dwSysOf(it) === s).length})`})).concat([{v:"_all", label:`All of them (${want.length})`}]), {title:"Which devices?"});
  if(!which) return;
  const list = want.filter(it => which === "_all" || dwSysOf(it) === which).sort((a, b) => _dwrkCmp(a.tag, b.tag));
  const first = await uiPrompt(`First address for ${list.length} device${list.length === 1 ? "" : "s"} (the ones in use are skipped)`, "", {title:"Fill IP addresses", placeholder:"10.0.20.11"});
  if(first == null) return;
  const m = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(_digitsAscii(first).trim());
  if(!m || [1, 2, 3, 4].some(i => Number(m[i]) > 255)) return toast("Type an address like 10.0.20.11");
  const taken = new Set();
  M.items.forEach(it => { if((it.p || {}).ip) taken.add(_dwrkIpHost(it.p.ip)); });
  M.eqList.forEach(Q => { if(Q.q.ip) taken.add(_dwrkIpHost(Q.q.ip)); });
  const base = m.slice(1, 4).join(".");
  let h = Number(m[4]), n = 0;
  dwEdBegin();
  for(const it of list){
    while(h <= 254 && taken.has(base + "." + h)) h++;
    if(h > 254) break;
    it.p = it.p || {}; it.p.ip = base + "." + h; taken.add(it.p.ip); h++; n++;
  }
  if(!n){ E.undo.pop(); return toast("No free address left in " + base + ".x"); }
  dwEdChanged(); dwRkSheetOpen("ipt");
  saveToast(`${n} IP address${n === 1 ? "" : "es"} filled ✓${list.length > n ? " — " + (list.length - n) + " did not fit in " + base + ".x" : ""}`);
};
// ── Device panel section ──
function dwRkItemHTML(it){
  const E = _dwE, d = E.d, K = dwKind(it.k), p = it.p || {}, ed = E.canEdit; if(!K) return "";
  const M = dwRkModel(d), f = [], heads = (kinds, field, none) => {
    const H = M.items.filter(x => kinds.indexOf(x.k) >= 0).sort((a, b) => _dwrkCmp(a.tag, b.tag));
    if(!H.length) return "";
    const R = _dwrkHeadOf(M, it, field, kinds);
    return _dwSel("p." + field, p[field] || "", [["", R.src === "only" ? `Automatic (${R.h.tag}, the only one)` : R.src === "cable" ? `By the drawn cable (${R.h.tag})` : none]].concat(H.map(h => [h.id, h.tag || "—"])), true);
  };
  if(K.cam && M.nvrs.length){
    const R = dwRkNvrOf(M, it);
    f.push(_dwFld("Recorder (NVR)", _dwSel("p.nvr", p.nvr || "", [["", R.src === "only" ? `Automatic (${M.nvrs[0].name})` : "Not set"]].concat(M.nvrs.map(N => [N.key, N.name])), true)));
  }
  if(it.k === "mon"){      // v362: what a screen shows, seen at work in the 3D walk
    if(M.nvrs.length) f.push(_dwFld("Recorder it shows", _dwSel("p.nvr", p.nvr || "", [["", M.nvrs.length === 1 ? `Automatic (${M.nvrs[0].name})` : `The first (${M.nvrs[0].name})`]].concat(M.nvrs.map(N => [N.key, N.name])), true)));
    f.push(_dwFld("Cameras it shows", _dwInp("p.mch", p.mch, "text", `placeholder="All. Or channels: 1-4, 9"`)));
  }
  if(K.cam) f.push(_dwFld("NVR channel", _dwInp("p.ch", p.ch, "number")));
  if(K.sys === "acs" && it.k !== "acs_ctrl"){ const h = heads(["acs_ctrl"], "ctrl", "Not set"); if(h) f.push(_dwFld("Controller", h)); }
  if(K.sys === "fa" && it.k !== "fa_panel"){ const h = heads(["fa_panel"], "pnl", "Not set"); if(h) f.push(_dwFld("Fire alarm panel", h)); }
  if(K.sys === "ids" && it.k !== "ids_panel"){ const h = heads(["ids_panel"], "pnl", "Not set"); if(h) f.push(_dwFld("Intrusion panel", h)); }
  if(K.sys === "pa" && it.k !== "pa_amp"){ const h = heads(["pa_amp"], "amp", "Not set"); if(h) f.push(_dwFld("Amplifier", h)); }
  if(it.k === "nvr") f.push(_dwFld("Channels", _dwInp("p.chn", p.chn, "number", `placeholder="e.g. 32"`)));
  if(it.k === "acs_ctrl") f.push(_dwFld("Doors it takes", _dwInp("p.drs", p.drs, "number", `placeholder="e.g. 4"`)));
  if(it.k === "fa_panel"){ f.push(_dwFld("Loops", _dwInp("p.lpn", p.lpn, "number", `placeholder="e.g. 2"`))); f.push(_dwFld("Devices on a loop", _dwInp("p.lmx", p.lmx, "number", `placeholder="e.g. 126"`))); }      // v375: the most it takes
  if(it.k === "pa_amp") f.push(_dwFld("Amplifier power (W)", _dwInp("p.apw", p.apw, "number", `placeholder="e.g. 240"`)));
  if(it.k === "net_sw"){ f.push(_dwFld("Ports", _dwInp("p.ports", p.ports, "number"))); f.push(_dwFld("PoE budget (W)", _dwInp("p.poeb", p.poeb, "number"))); }
  if(K.rack) f.push(_dwFld("Max load (kg)", _dwInp("p.maxkg", p.maxkg, "number")));
  const D = DW_RK_POE[it.k];
  if(D || (dwRkNeedsPort(it) && !DW_NO_IP.has(it.k) && it.k !== "net_sw")) f.push(_dwFld("PoE (W)", _dwInp("p.poe", p.poe, "number", `placeholder="${D ? D[0] + " — " + D[1] + " maximum" : "0 if not PoE"}"`)));
  let link = "";
  if(dwRkNeedsPort(it)){
    const T = dwRkTrace(M, it.id), bad = dwRkChecks(M)["D:" + it.id];
    const txt = T.path.length ? T.path.map(X => X.label).join(" → ") : "";
    link = `<div class="dw-note">${txt ? "Patched: <b>" + _dwEsc(txt) + "</b>" + (T.pp ? ` · cable ID <b>${_dwEsc(T.pp.label)}</b>` : "") : "Not patched to a rack yet"}${bad ? ` <span style="color:var(--danger)">⚠ ${_dwEsc(bad.join("; "))}</span>` : ""}</div>
      ${ed ? (T.links ? `<button type="button" class="btn btn-sm btn-secondary" onclick="dwRkUnpatchDev(${jsArg(it.id)})">✕ Unpatch</button>` : M.eqList.some(Q => dwRkPatchable(Q.q)) ? `<button type="button" class="btn btn-sm btn-secondary" onclick="dwRkPatchDev(${jsArg(it.id)})">⇄ Patch to a rack port</button>` : "") : ""}`;
  }
  if(!f.length && !link) return "";
  return `<div class="dw-sec"><div class="dw-sh">Connections</div>${link}${f.length ? `<div class="dw-grid2">${f.join("")}</div>` : ""}</div>`;
}
// When a symbol goes: its links, and fields that pointed at it.
function dwRkOnItemDelete(d, id){
  if(Array.isArray(d.plinks)) d.plinks = d.plinks.filter(l => !(l.a === "D:" + id || l.b === "D:" + id || String(l.a).indexOf("E:" + id + ":") === 0 || String(l.b).indexOf("E:" + id + ":") === 0));
  (d.items || []).forEach(x => {
    const p = x.p; if(!p) return;
    ["ctrl", "pnl", "amp"].forEach(k => { if(p[k] === id) delete p[k]; });
    if(p.nvr === "I:" + id || String(p.nvr || "").indexOf("Q:" + id + ":") === 0){ delete p.nvr; }
  });
  _dwrkSwaSync(d);      // v342
}
// When a unit leaves a rack: its links, and cameras recorded on it.
function dwRkOnEqDelete(d, rackId, q){
  if(!q || !q.id) return;
  const pre = "E:" + rackId + ":" + q.id + ":";
  if(Array.isArray(d.plinks)) d.plinks = d.plinks.filter(l => String(l.a).indexOf(pre) !== 0 && String(l.b).indexOf(pre) !== 0);
  (d.items || []).forEach(x => { if(x.p && x.p.nvr === "Q:" + rackId + ":" + q.id) delete x.p.nvr; });
  _dwrkSwaSync(d);      // v342
}
