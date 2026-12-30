// ════════════════════════════════════════════════════════════════════════════
//  52-dwg-calc.js — v323: ELV calculators, drawing register and transmittal,
//  revision clouds and Match properties
//  • Calculators (drawing menu › 🧮 ELV calculators), filled from the drawing
//    and changed by hand:
//      NVR storage   cameras × bitrate × hours × days, with RAID and spare room
//      Fire alarm    standby battery, C = 1.25 × (T1·I1 + 1.75 × T2·I2)
//                    (BS 5839-1 method, EN 54-4 power supplies), and the
//                    charger current EN 54-4 needs (80 % back in 24 h)
//      UPS           backup time of a battery bank for the racks' load, and
//                    the Ah needed for a wanted time
//    "Keep on the drawing" stores the inputs (d.calc) so the results print as
//    an "ELV calculations" sheet in the PDF. Nothing is stored until then.
//  • Drawing register and transmittal (Drawings › ☰ Register): the drawings
//    of a project with their revision, date and status, as an A4 PDF; and a
//    transmittal of the ones picked, to whom, why, in which format. Neither is
//    stored; the PDF is the record.
//  • Revision cloud: a kind of area. Drawn with the Area tool, it is a
//    scalloped red outline with the revision in a triangle.
//  • Match properties: a device's settings copied to other devices of the
//    same kind, never their tag, address, circuit, port, host or position.
//  Loads with Drawings, after 51. Old drawings open and count as before.
// ════════════════════════════════════════════════════════════════════════════

// ── Revision cloud ──────────────────────────────────────────────────────────
DW_ZONE_KIND.rcl = {lb:"Revision cloud", c:"#D50000", fill:1};
function dwRcPrims(z, d){
  const P = z.pts || [], n = P.length / 2;
  if(n < 3) return [];
  let A = 0, cx = 0, cy = 0;
  for(let i = 0; i < n; i++){
    const j = (i + 1) % n;
    A += P[2 * i] * P[2 * j + 1] - P[2 * j] * P[2 * i + 1];
    cx += P[2 * i]; cy += P[2 * i + 1];
  }
  cx /= n; cy /= n;
  const sgn = A >= 0 ? 1 : -1, th = dwTxtH(d), ch = Math.max(th * 2.2, 1e-9);
  const line = [];
  for(let i = 0; i < n; i++){
    const j = (i + 1) % n, x0 = P[2 * i], y0 = P[2 * i + 1], x1 = P[2 * j], y1 = P[2 * j + 1];
    const L = Math.hypot(x1 - x0, y1 - y0);
    if(L < 1e-9) continue;
    const m = Math.max(1, Math.round(L / ch)), nx = sgn * (y1 - y0) / L, ny = -sgn * (x1 - x0) / L;
    for(let k = 0; k < m; k++){
      const ax = x0 + (x1 - x0) * k / m, ay = y0 + (y1 - y0) * k / m, bx = x0 + (x1 - x0) * (k + 1) / m, by = y0 + (y1 - y0) * (k + 1) / m;
      const c = L / m, s = c * 0.32, r = (c * c / 4 + s * s) / (2 * s);
      const mx = (ax + bx) / 2, my = (ay + by) / 2, ox = mx + nx * (s - r), oy = my + ny * (s - r);
      const ua = [ax - ox, ay - oy], ub = [bx - ox, by - oy];
      const t = Math.atan2(ua[0] * ub[1] - ua[1] * ub[0], ua[0] * ub[0] + ua[1] * ub[1]);
      const a0 = Math.atan2(ua[1], ua[0]);
      for(let q = (line.length ? 1 : 0); q <= 6; q++){ const a = a0 + t * q / 6; line.push(ox + r * Math.cos(a), oy + r * Math.sin(a)); }
    }
  }
  const out = [{t:"p", pts:line, z:true, st:DW_ZONE_KIND.rcl.c, lw:0.45}];
  const lb = String(z.lb || d.rev || "").trim();
  if(lb){
    // the revision in a triangle, just outside the first corner
    let ux = P[0] - cx, uy = P[1] - cy; const ul = Math.hypot(ux, uy) || 1; ux /= ul; uy /= ul;
    const tx = P[0] + ux * th * 2.6, ty = P[1] + uy * th * 2.6, R = th * 1.5;
    const tri = [];
    for(let k = 0; k < 3; k++){ const a = Math.PI / 2 + k * 2 * Math.PI / 3; tri.push(tx + R * Math.cos(a), ty + R * Math.sin(a)); }
    out.push({t:"p", pts:tri, z:true, st:DW_ZONE_KIND.rcl.c, fi:"#FFFFFF", lw:0.35});
    out.push({t:"x", s:lb, x:tx, y:ty, h:th * 0.9, r:0, al:"c", va:"m", co:DW_ZONE_KIND.rcl.c, b:true});
  }
  return out;
}
const _dwRcZonePrims = dwZonePrims;
dwZonePrims = function(z, d){ return z && z.t === "rcl" ? dwRcPrims(z, d) : _dwRcZonePrims(z, d); };

// ── Match properties ────────────────────────────────────────────────────────
// What belongs to one device alone and is never copied: its links to other
// things (host door or pole, rack, circuit, switch port, recorder channel,
// loop address) and its identity (address, name).
const DW_MATCH_KEEP = new Set(["pole", "host", "onpole", "eq", "ip", "mac", "sn", "serial", "asset", "assetId", "db", "cct", "db2", "cct2",
  "fed", "fed2", "fcct", "sw", "swa", "port", "ports", "nvr", "ch", "chn", "zn", "zone", "z", "tap", "addr", "dname", "upc", "link", "cpcol",
  // v347: also one device's own: its note, its loop number (half of its address), what is mounted in a box,
  // its feed from another floor and that feeder, a rack's uplink, a mantrap's two doors. They were written over,
  // or wiped, without a word.
  "note", "loop", "pl", "fedTag", "fcab", "up", "da",
  // v370: and the gas room it is set to: a nozzle given another one's settings counted in that one's room
  "gz"]);
// v347: "db" is the feeding board or a door, but on a pole it is the base diameter, a setting like the others
// v370: "ch" is a recorder channel, but the lowest edge of a solar array and the clear height of a carport; "ports" of a fibre box is its size
function _dwMatchKeeps(k, kind){ return DW_MATCH_KEEP.has(k) && !(k === "db" && (dwKind(kind) || {}).pole) && !(k === "ch" && /^(pv_arr|pk_cp)$/.test(kind)) && !(k === "ports" && /^ftth_/.test(kind)); }
function dwMatchBtn(it){
  const d = _dwE && _dwE.d; if(!d) return "";
  const n = (d.items || []).filter(x => x.k === it.k && x.id !== it.id).length;
  return n ? `<button type="button" class="btn btn-sm btn-secondary" onclick="dwMatchOpen(${jsArg(it.id)})">⇉ Match properties</button>` : "";
}
function _dwMatchCopy(src){
  const out = {};
  Object.keys(src.p || {}).forEach(k => { if(!_dwMatchKeeps(k, src.k)) out[k] = JSON.parse(JSON.stringify(src.p[k])); });
  return out;
}
window.dwMatchOpen = function(id){
  const E = _dwE; if(!E || !E.canEdit) return;
  const d = E.d, src = (d.items || []).find(x => x.id === id); if(!src) return;
  const K = dwKind(src.k) || {lb:"device"}, list = d.items.filter(x => x.k === src.k && x.id !== src.id);
  const keys = Object.keys(_dwMatchCopy(src));
  window._dwMatch = {src:id, pick:new Set()};
  dwSheet(`${dwSheetHead("Match properties", (src.tag || "") + " · " + K.lb)}
  <div class="dw-body">
    <div class="dw-note">The settings of <b>${_dwEsc(src.tag || K.lb)}</b> go to the ${_dwEsc(K.lb)} devices you tick${keys.length ? "" : " (it has no settings of its own yet, so theirs are cleared to the defaults)"}. Their tags, addresses, circuits, ports, recorder channels, hosts, notes and positions stay as they are.</div>
    <div class="dw-acts"><button type="button" class="btn btn-sm btn-secondary" onclick="dwMatchAll(true)">Tick all ${list.length}</button><button type="button" class="btn btn-sm btn-secondary" onclick="dwMatchAll(false)">Clear</button></div>
    <div class="dw-tgs col" id="dwMatchList">${list.map(x => `<label class="dw-tg"><input type="checkbox" data-id="${_dwEsc(x.id)}" onchange="dwMatchTick(this)"><span>${_dwEsc(x.tag || K.lb)}${x.p && x.p.m ? `<em>${_dwEsc(String(x.p.m))}</em>` : ""}</span></label>`).join("")}</div>
  </div>
  <div class="dw-ft"><button class="btn btn-secondary" onclick="dwSheetClose()">Cancel</button><button class="btn btn-primary" id="dwMatchGo" onclick="dwMatchRun()">Apply to 0</button></div>`, {wide:true});
};
window.dwMatchTick = function(el){
  const M = window._dwMatch; if(!M) return;
  const id = el.getAttribute("data-id");
  if(el.checked) M.pick.add(id); else M.pick.delete(id);
  const b = document.getElementById("dwMatchGo"); if(b) b.textContent = "Apply to " + M.pick.size;
};
window.dwMatchAll = function(on){
  const box = document.getElementById("dwMatchList"); if(!box) return;
  box.querySelectorAll("input[type=checkbox]").forEach(el => { el.checked = !!on; dwMatchTick(el); });
};
window.dwMatchRun = function(){
  const E = _dwE, M = window._dwMatch; if(!E || !E.canEdit || !M) return;
  const d = E.d, src = d.items.find(x => x.id === M.src);
  if(!src) return dwSheetClose();
  const ids = [...M.pick].filter(id => d.items.some(x => x.id === id && x.k === src.k));
  if(!ids.length) return toast("Tick the devices to change");
  dwEdBegin();
  ids.forEach(id => {
    const t = d.items.find(x => x.id === id), keep = {};
    Object.keys(t.p || {}).forEach(k => { if(_dwMatchKeeps(k, t.k)) keep[k] = t.p[k]; });
    // v370: what hangs on it goes with its new size, as when it is typed: a carport's cameras stayed in the air
    // where its columns had been, cameras stayed above the top of a lower pole, and boxes kept clamps of the old size
    const L = t.k === "pk_cp" && typeof _dwsColLinks === "function" ? _dwsColLinks(d, t) : [];
    const was = t.p || {}; t.p = Object.assign(_dwMatchCopy(src), keep);
    if(L.length) _dwsColFollow(d, t, L, true);
    if((dwKind(t.k) || {}).pole && typeof dwPoGeo === "function"){
      const top = dwPoIs(t) ? dwPoGeo(t).ph : Number(t.p.ph) || 3.3;
      d.items.forEach(x => { if(x.p && x.p.pole === t.id && (dwKind(x.k) || {}).cam && Number(x.p.h) > top) x.p.h = top; });
      _dwPoBoxSync(t, d.items);
    }
    if(typeof dwNtMatched === "function") dwNtMatched(d, t, was, src);      // v370
    ["zs", "zt"].forEach(k => { if(src[k] != null) t[k] = src[k]; });      // v353: its size on the plan
  });
  window._dwMatch = null;
  dwSheetClose();
  dwEdChanged();
  toast(`Settings of ${src.tag || "the device"} copied to ${ids.length} device${ids.length === 1 ? "" : "s"}`);
};

// ── ELV calculators ─────────────────────────────────────────────────────────
// Typical H.265 bitrates at 25 fps, by the width of the picture (Mbps). They
// only start the sum: the recorder's own calculator or the camera's data
// sheet gives the real figure for a scene.
const DW_CALC_MBPS = [[1920, 2], [2560, 3], [2592, 3], [3072, 4], [3840, 6], [4000, 8]];
const DW_CALC_BATT = [1.2, 2.1, 3.2, 7, 12, 17, 18, 24, 26, 33, 38, 40, 45, 55, 65, 75, 100, 120, 150, 200];
// v342: "1,500" (as the app itself writes it) and "1 500" are fifteen hundred; "4,5" is still four and a half.
function _dwcN(v, def){
  let s = String(v == null ? "" : v).replace(/\s+/g, "");
  s = /^-?[1-9]\d{0,2}(,\d{3})+(\.\d+)?$/.test(s) ? s.replace(/,/g, "") : s.replace(",", ".");
  const x = parseFloat(s); return isFinite(x) ? x : def;
}
function _dwcFmt(v, dp){ return isFinite(v) ? Number(v).toLocaleString("en-GB", {maximumFractionDigits:dp == null ? 1 : dp}) : "—"; }
// What the drawing suggests, before anyone types.
function dwCalcDefaults(d){
  const cams = (d.items || []).filter(it => { const K = dwKind(it.k); return K && K.cam; });
  let mb = 0;
  cams.forEach(it => {
    // v347: the width the rest of the app takes: a camera with none typed counted as 2 MP here and 4 MP in its
    // coverage, and so did every fisheye (its circle of 2,048 px comes from a picture about 2,560 px wide)
    const C = dwCamParams(it), w = C.type === "fish" ? C.circ * 1.25 : C.hpx;
    const row = DW_CALC_MBPS.find(r => w <= r[0]) || DW_CALC_MBPS[DW_CALC_MBPS.length - 1];
    mb += row[1];
  });
  const fa = {};
  (d.items || []).forEach(it => {
    if(dwSysOf(it) !== "fa") return;
    const K = dwKind(it.k); if(!K || K.rack || K.pole) return;
    fa[it.k] = (fa[it.k] || 0) + 1;
  });
  const typ = lb => {
    const s = String(lb).toLowerCase();
    if(/sounder|bell|horn|beacon|strobe|siren|speaker/.test(s)) return [0.3, 15];
    if(/call point|mcp|break glass|manual/.test(s)) return [0.1, 0.1];
    if(/module|interface|input|output|relay/.test(s)) return [0.5, 5];
    if(/panel|repeater|annunciator/.test(s)) return [0, 0];
    return [0.25, 0.5];
  };
  const rows = [{lb:"Control panel itself (its data sheet)", q:1, sb:0, al:0}].concat(Object.keys(fa).map(k => {
    const lb = (DW_KINDS[k] || {}).lb || k, t = typ(lb);
    return {k, lb, q:fa[k], sb:t[0], al:t[1]};
  }));
  let W = 0;
  (d.items || []).forEach(it => { const K = dwKind(it.k); if(K && K.rack && typeof dwRkBudget === "function"){ try{ W += Number(dwRkBudget(it, d).W) || 0; }catch(e){} } });
  return {
    nvr:{cams:cams.length, mbps:cams.length ? dwRound(mb / cams.length, 1) : 4, hrs:24, days:30, act:100, raid:"r5", disk:8, spare:10},
    fa:{rows, t1:24, t2:0.5},
    ups:{w:Math.round(W) || 1000, v:12, n:4, ah:9, str:1, eff:92, dod:80, age:80, want:30}};
}
// v342: "Keep on the drawing" also froze what comes from the drawing: with ten detectors or cameras more,
// the sheet still printed the old count as "Placed on this drawing". A box typed by hand is kept as text,
// one never touched as a number, so the untouched ones follow the drawing again.
function _dwcKept(D, C, keys){
  const o = Object.assign({}, D, C || {});
  keys.forEach(k => { if(typeof o[k] === "number" && D[k] != null) o[k] = D[k]; });
  return o;
}
function dwCalcState(d){
  const D = dwCalcDefaults(d), C = d.calc || {};
  const out = {nvr:_dwcKept(D.nvr, C.nvr, ["cams", "mbps"]), ups:_dwcKept(D.ups, C.ups, ["w"]), fa:Object.assign({}, D.fa, C.fa || {})};
  if(!(C.fa && Array.isArray(C.fa.rows))) out.fa.rows = D.fa.rows;
  else {
    const now = {}; D.fa.rows.forEach(r => { if(r.k) now[r.k] = r; });
    out.fa.rows = C.fa.rows.map(r => r && r.k && typeof r.q === "number" ? Object.assign({}, r, {q:now[r.k] ? now[r.k].q : 0}) : r)
      .filter(r => r && !(r.k && r.q === 0)).concat(D.fa.rows.filter(r => r.k && !C.fa.rows.some(x => x && x.k === r.k)));
  }
  if(typeof dwPvCalcDefaults === "function") out.pv = _dwcKept(dwPvCalcDefaults(d), C.pv, ["kwp"]);               // v326: solar PV
  if(typeof dwDtCalcDefaults === "function") out.dt = _dwcKept(dwDtCalcDefaults(d), C.dt, ["ln", "sp", "av"]);    // v327: drive-thru
  return out;
}
// The sums, plain numbers in, plain numbers out (also used by the tests).
function dwCalcNvr(N){
  const cams = Math.max(0, _dwcN(N.cams, 0)), mbps = Math.max(0, _dwcN(N.mbps, 0)), hrs = Math.min(24, Math.max(0, _dwcN(N.hrs, 24)));
  const days = Math.max(0, _dwcN(N.days, 30)), act = Math.min(100, Math.max(0, _dwcN(N.act, 100))) / 100, disk = Math.max(0.5, _dwcN(N.disk, 8)), spare = Math.max(0, _dwcN(N.spare, 10)) / 100;
  const tb = cams * mbps * 3600 * hrs * days * act / 8 / 1e6;               // decimal TB, as disks are sold
  const need = tb * (1 + spare);
  const par = {none:0, r1:0, r5:1, r6:2, r10:0}[N.raid] != null ? {none:0, r1:0, r5:1, r6:2, r10:0}[N.raid] : 1;
  let disks = Math.ceil(need / disk) + par;
  if(N.raid === "r1" || N.raid === "r10") disks = Math.max(2, Math.ceil(need / disk) * 2);
  if(N.raid === "r10") disks = Math.max(4, disks);                           // v347: RAID 10 starts at four disks: a small system was given two
  if(N.raid === "r5") disks = Math.max(3, disks);
  if(N.raid === "r6") disks = Math.max(4, disks);
  if(!(need > 0)) disks = 0;
  return {tb, need, disks, raw:disks * disk, inMbps:cams * mbps, perDayGB:cams * mbps * 3600 * hrs * act / 8 / 1000,
    cams, mbps, hrs, days, act:act * 100, disk, spare:spare * 100};          // v342: the figures used, for the sheet
}
function dwCalcFa(F){
  const rows = (F.rows || []).map(r => ({...r, q:Math.max(0, _dwcN(r.q, 0)), sb:Math.max(0, _dwcN(r.sb, 0)), al:Math.max(0, _dwcN(r.al, 0))}));
  const I1 = rows.reduce((s, r) => s + r.q * r.sb, 0) / 1000, I2 = rows.reduce((s, r) => s + r.q * r.al, 0) / 1000;
  const T1 = Math.max(0, _dwcN(F.t1, 24)), T2 = Math.max(0, _dwcN(F.t2, 0.5));
  const C = 1.25 * (T1 * I1 + 1.75 * T2 * I2);
  const batt = DW_CALC_BATT.find(b => b >= C - 1e-9) || null;
  const chg = (batt || C) * 0.8 / 24;                                        // EN 54-4: 80 % back within 24 h
  const panel = rows[0] && rows[0].lb && /panel/i.test(rows[0].lb) ? rows[0] : null;
  return {rows, I1, I2, T1, T2, C, batt, chg, noPanel:!!panel && !(panel.sb > 0)};
}
function dwCalcUps(U){
  const v = Math.max(0, _dwcN(U.v, 12)), n = Math.max(1, _dwcN(U.n, 1)), eff = Math.max(0, _dwcN(U.eff, 92)), dod = Math.max(0, _dwcN(U.dod, 80)), age = Math.max(0, _dwcN(U.age, 80));
  const w = Math.max(0, _dwcN(U.w, 0)), V = v * n, ah = Math.max(0, _dwcN(U.ah, 0)), str = Math.max(1, _dwcN(U.str, 1));
  const k = eff / 100 * dod / 100 * age / 100;
  const wh = V * ah * str, usable = wh * k;
  const hrs = w > 0 ? usable / w : 0, want = Math.max(0, _dwcN(U.want, 0)) / 60;
  const ahNeed = V > 0 && k > 0 ? w * want / (V * k * str) : 0;
  return {w, V, wh, usable, min:hrs * 60, ahNeed, va:w / 0.9, vaRec:w / 0.9 * 1.25, v, n, ah, str, eff, dod, age, want:want * 60};
}
// The rows of the "ELV calculations" sheet.
function dwCalcRows(d){
  const rows = [], S = dwCalcState(d), C = d.calc || {};
  if(C.nvr){
    const N = S.nvr, R = dwCalcNvr(N);
    rows.push({sec:"NVR storage"}, {hd:["ITEM", "VALUE", "BASIS"]});
    // v342: the sheet writes the figures the sum used: an emptied box printed "kept 0 days", "4,5" printed "—"
    rows.push(["Cameras", _dwcFmt(R.cams, 0), "Placed on this drawing, or entered"]);
    rows.push(["Average bitrate", `${_dwcFmt(R.mbps)} Mbps per camera`, "H.265, 25 fps, from the data sheet or the recorder's calculator"]);
    rows.push(["Recording", `${_dwcFmt(R.hrs)} h a day, ${_dwcFmt(R.act, 0)} % of the time, kept ${_dwcFmt(R.days, 0)} days`, ""]);
    rows.push(["Recorded per day", `${_dwcFmt(R.perDayGB, 0)} GB`, "Cameras × bitrate × hours ÷ 8"]);
    rows.push(["Storage needed", `${_dwcFmt(R.tb, 2)} TB (${_dwcFmt(R.need, 2)} TB with ${_dwcFmt(R.spare, 0)} % spare)`, "Decimal TB, as disks are sold"]);
    rows.push(["Disks", `${R.disks} × ${_dwcFmt(R.disk, 2)} TB (${{none:"no RAID", r1:"RAID 1", r5:"RAID 5", r6:"RAID 6", r10:"RAID 10"}[N.raid] || "RAID 5"})`, `Recorder bandwidth in: ${_dwcFmt(R.inMbps, 0)} Mbps`]);
  }
  if(C.fa){
    const R = dwCalcFa(S.fa);
    rows.push({sec:"Fire alarm standby battery"}, {hd:["ITEM", "VALUE", "BASIS"]});
    R.rows.filter(r => r.q > 0).forEach(r => rows.push([r.lb, `${r.q} × ${_dwcFmt(r.sb, 2)} mA standby, ${_dwcFmt(r.al, 2)} mA alarm`, "Data sheet"]));
    rows.push(["Standby current I1", `${_dwcFmt(R.I1 * 1000, 1)} mA for ${_dwcFmt(R.T1, 0)} h`, ""]);
    rows.push(["Alarm current I2", `${_dwcFmt(R.I2 * 1000, 1)} mA for ${_dwcFmt(R.T2 * 60, 0)} min`, ""]);
    rows.push(["Battery needed", `${_dwcFmt(R.C, 2)} Ah`, "C = 1.25 × (T1·I1 + 1.75 × T2·I2), BS 5839-1"]);
    rows.push(["Battery to fit", R.batt ? `${R.batt} Ah (2 × 12 V in series)` : "Larger than 200 Ah: split the load", "Next standard size"]);
    rows.push(["Charger", `at least ${_dwcFmt(R.chg, 2)} A`, "EN 54-4: 80 % of capacity back within 24 h"]);
    // v342: the screen warned of this, the printed sheet did not
    if(R.noPanel) rows.push(["Still open", "The panel's own standby and alarm current is not in the sum: the battery must be larger than this", "Its data sheet"]);
  }
  if(C.ups){
    const R = dwCalcUps(S.ups), f = _dwcFmt;
    rows.push({sec:"UPS backup time"}, {hd:["ITEM", "VALUE", "BASIS"]});
    rows.push(["Load", `${_dwcFmt(R.w, 0)} W`, "Racks on this drawing, or entered"]);
    rows.push(["Battery bank", `${f(R.n)} × ${f(R.v)} V ${f(R.ah)} Ah × ${f(R.str)} string${R.str === 1 ? "" : "s"} = ${f(R.wh / 1000, 2)} kWh`, ""]);
    rows.push(["Usable", `${_dwcFmt(R.usable / 1000, 2)} kWh`, `Inverter ${f(R.eff)} %, depth of discharge ${f(R.dod)} %, ageing ${f(R.age)} %`]);
    rows.push(["Backup time", `${_dwcFmt(R.min, 0)} min`, "Estimate: the UPS maker's runtime chart governs, above all under 1 hour"]);
    if(R.want > 0) rows.push([`For ${f(R.want)} min`, `${_dwcFmt(R.ahNeed, 1)} Ah per string`, "Same bank voltage and factors"]);
    rows.push(["UPS size", `at least ${_dwcFmt(R.va / 1000, 2)} kVA, ${_dwcFmt(R.vaRec / 1000, 2)} kVA with 25 % room`, "Power factor 0.9"]);
  }
  if(C.pv && S.pv && typeof dwPvCalcRows === "function") dwPvCalcRows(S.pv, rows);                                 // v326: solar PV
  if(C.dt && S.dt && typeof dwDtCalcRows === "function") dwDtCalcRows(S.dt, rows);                                 // v327: drive-thru
  return {w:[34, 60, 66], rows};
}
window.dwCalcOpen = function(tab){
  const E = _dwE; if(!E) return;
  // v342: going to another tab of the open calculators keeps what was typed in this one
  const d = E.d, S = tab && window._dwCalcS && window._dwCalcD === d && document.getElementById("dwCalcR") ? window._dwCalcS : dwCalcState(d), T = window._dwCalcTab = tab || window._dwCalcTab || "nvr";
  window._dwCalcS = S; window._dwCalcD = d;
  const inp = (grp, k, lb, v, extra) => `<div><label class="dw-lbl">${lb}</label><input type="text" inputmode="decimal" value="${_dwEsc(String(v == null ? "" : v))}" oninput="dwCalcSet('${grp}','${k}',this.value)"${extra || ""}></div>`;
  const sel = (grp, k, lb, v, opts) => `<div><label class="dw-lbl">${lb}</label><select onchange="dwCalcSet('${grp}','${k}',this.value)">${opts.map(o => `<option value="${o[0]}" ${String(o[0]) === String(v) ? "selected" : ""}>${o[1]}</option>`).join("")}</select></div>`;
  let body = "";
  if(T === "nvr"){
    const N = S.nvr;
    body = `<div class="dw-2">${inp("nvr", "cams", "Cameras", N.cams)}${inp("nvr", "mbps", "Bitrate per camera (Mbps)", N.mbps)}</div>
      <div class="dw-2">${inp("nvr", "hrs", "Recording hours a day", N.hrs)}${inp("nvr", "act", "Recording % (100 = always, less for motion)", N.act)}</div>
      <div class="dw-2">${inp("nvr", "days", "Days kept", N.days)}${inp("nvr", "spare", "Spare room %", N.spare)}</div>
      <div class="dw-2">${sel("nvr", "raid", "Disks", N.raid, [["none", "No RAID"], ["r1", "RAID 1 (mirror)"], ["r5", "RAID 5 (one disk spare)"], ["r6", "RAID 6 (two disks spare)"], ["r10", "RAID 10"]])}${inp("nvr", "disk", "Disk size (TB)", N.disk)}</div>
      <div class="dw-note">The bitrate starts from the cameras' resolution (typical H.265 at 25 fps). Use the camera data sheet or the recorder maker's calculator for the scene.</div>`;
  } else if(T === "fa"){
    const F = S.fa;
    body = `<div class="dw-2">${sel("fa", "t1", "Standby time", F.t1, [[24, "24 hours"], [72, "72 hours (building left empty)"]])}${sel("fa", "t2", "Alarm time", F.t2, [[0.5, "30 minutes"], [1, "60 minutes"]])}</div>
      <table class="dw-tbl dw-calc-t"><thead><tr><th>Device</th><th>Qty</th><th>Standby mA</th><th>Alarm mA</th></tr></thead><tbody>
      ${F.rows.map((r, i) => `<tr><td>${_dwEsc(r.lb)}</td><td><input type="text" inputmode="decimal" value="${_dwEsc(String(r.q))}" oninput="dwCalcRow(${i},'q',this.value)"></td>
        <td><input type="text" inputmode="decimal" value="${_dwEsc(String(r.sb))}" oninput="dwCalcRow(${i},'sb',this.value)"></td><td><input type="text" inputmode="decimal" value="${_dwEsc(String(r.al))}" oninput="dwCalcRow(${i},'al',this.value)"></td></tr>`).join("")}</tbody></table>
      <div class="dw-note">Counts come from the drawing. The currents are typical values to start from: put in each maker's data sheet figure, and the panel's own standby and alarm current.</div>`;
  } else if(T === "pv" && S.pv && typeof dwPvCalcBody === "function"){
    body = dwPvCalcBody(S.pv, inp, sel);                                                                              // v326: solar PV
  } else if(T === "dt" && S.dt && typeof dwDtCalcBody === "function"){
    body = dwDtCalcBody(S.dt, inp, sel);                                                                              // v327: drive-thru
  } else {
    const U = S.ups;
    body = `<div class="dw-2">${inp("ups", "w", "Load (W)", U.w)}${inp("ups", "want", "Wanted backup (min)", U.want)}</div>
      <div class="dw-2">${inp("ups", "v", "Battery block (V)", U.v)}${inp("ups", "n", "Blocks in series", U.n)}</div>
      <div class="dw-2">${inp("ups", "ah", "Block capacity (Ah)", U.ah)}${inp("ups", "str", "Strings in parallel", U.str)}</div>
      <div class="dw-2">${inp("ups", "eff", "Inverter efficiency %", U.eff)}${inp("ups", "dod", "Usable depth %", U.dod)}</div>
      <div class="dw-2">${inp("ups", "age", "Ageing % (end of life)", U.age)}<div></div></div>
      <div class="dw-note">The load starts from the racks' equipment on this drawing. Lead-acid batteries give less at a high rate: for under an hour, the UPS maker's runtime chart governs.</div>`;
  }
  const tabs = [["nvr", "NVR storage"], ["fa", "Fire alarm battery"], ["ups", "UPS time"]].concat(S.pv ? [["pv", "Solar PV"]] : []).concat(S.dt ? [["dt", "Drive-thru"]] : []);
  dwSheet(`${dwSheetHead("🧮 ELV calculators", dwTitleOf(d))}
  <div class="dw-body"><div class="dw-fmts">${tabs.map(t => `<button type="button" class="${T === t[0] ? "on" : ""}" onclick="dwCalcOpen('${t[0]}')">${t[1]}</button>`).join("")}</div>
    ${body}<div class="dw-calc-r" id="dwCalcR">${dwCalcResultHTML(T)}</div></div>
  <div class="dw-ft"><button class="btn btn-secondary" onclick="dwSheetClose()">Close</button>${E.canEdit ? `<button class="btn btn-primary" onclick="dwCalcKeep()">Keep on the drawing</button>` : ""}</div>`, {wide:true});
};
function dwCalcResultHTML(T){
  const S = window._dwCalcS; if(!S) return "";
  const li = (k, v) => `<div><span>${k}</span><b>${v}</b></div>`;
  if(T === "nvr"){
    const R = dwCalcNvr(S.nvr);
    return li("Recorded per day", _dwcFmt(R.perDayGB, 0) + " GB") + li("Storage needed", `${_dwcFmt(R.tb, 2)} TB`) + li(`With ${_dwcFmt(R.spare, 0)} % spare`, `${_dwcFmt(R.need, 2)} TB`)
      + li("Disks", R.disks ? `${R.disks} × ${_dwcFmt(R.disk, 2)} TB` : "—") + li("Recorder bandwidth in", `${_dwcFmt(R.inMbps, 0)} Mbps`);
  }
  if(T === "fa"){
    const R = dwCalcFa(S.fa);
    return li("Standby current", `${_dwcFmt(R.I1 * 1000, 1)} mA`) + li("Alarm current", `${_dwcFmt(R.I2 * 1000, 1)} mA`) + li("Battery needed", `${_dwcFmt(R.C, 2)} Ah`)
      + li("Battery to fit", R.batt ? `${R.batt} Ah` : "over 200 Ah") + li("Charger (EN 54-4)", `≥ ${_dwcFmt(R.chg, 2)} A`)
      + (R.noPanel ? `<div class="dw-warn">Put in the panel's own standby and alarm current: it is often the largest load.</div>` : "");
  }
  if(T === "pv" && S.pv && typeof dwPvCalcResult === "function") return dwPvCalcResult(S.pv, li);                // v326: solar PV
  if(T === "dt" && S.dt && typeof dwDtCalcResult === "function") return dwDtCalcResult(S.dt, li);                // v327: drive-thru
  const R = dwCalcUps(S.ups);
  return li("Battery energy", `${_dwcFmt(R.wh / 1000, 2)} kWh`) + li("Usable", `${_dwcFmt(R.usable / 1000, 2)} kWh`) + li("Backup time", `${_dwcFmt(R.min, 0)} min`)
    + (R.want > 0 ? li(`For ${_dwcFmt(R.want)} min`, `${_dwcFmt(R.ahNeed, 1)} Ah per string`) : "") + li("UPS size", `≥ ${_dwcFmt(R.vaRec / 1000, 2)} kVA`);
}
window.dwCalcSet = function(g, k, v){
  const S = window._dwCalcS; if(!S || !S[g]) return;
  S[g][k] = v;
  const el = document.getElementById("dwCalcR"); if(el) el.innerHTML = dwCalcResultHTML(window._dwCalcTab);
};
window.dwCalcRow = function(i, k, v){
  const S = window._dwCalcS; if(!S || !S.fa.rows[i]) return;
  S.fa.rows[i] = Object.assign({}, S.fa.rows[i], {[k]:v});
  const el = document.getElementById("dwCalcR"); if(el) el.innerHTML = dwCalcResultHTML("fa");
};
window.dwCalcKeep = function(){
  const E = _dwE, S = window._dwCalcS; if(!E || !E.canEdit || !S) return;
  const T = window._dwCalcTab || "nvr";
  dwEdBegin();
  const c = Object.assign({}, E.d.calc || {});
  c[T] = JSON.parse(JSON.stringify(S[T]));
  E.d.calc = c;
  dwEdChanged({noRender:true});
  toast("Kept on the drawing — it prints as the ELV calculations sheet");
};
// The sheet in the PDF: one more link in the chain of table sheets.
if(typeof DW_MEP_SHEETS !== "undefined") DW_MEP_SHEETS.calc = {lb:"ELV calculations", table:true, ck:"ELV calculations"};
const _dwCalcSheetPages = dwGsSheetPages;
const _dwCalcPaint = dwGsPaint;
dwGsSheetPages = function(d, kind, per){
  if(kind === "calc") return d.calc && Object.keys(d.calc).length ? dwMepChunks(dwCalcRows(d).rows, per) : [];
  return _dwCalcSheetPages(d, kind, per);
};
dwGsPaint = function(P, d, kind, chunk, A, f){
  if(kind === "calc") return dwMepTable(P, dwCalcRows(d).w, chunk, A, f);
  return _dwCalcPaint(P, d, kind, chunk, A, f);
};

// ── Drawing register and transmittal ────────────────────────────────────────
function _dwRegRev(d){
  const R = (d.revs || []).slice(), cur = R.filter(r => r.r === d.rev).pop() || R[R.length - 1];
  return {rev:d.rev || (cur && cur.r) || "0", date:(cur && cur.d) || tsDay(d.updatedAt), desc:(cur && cur.desc) || ""};
}
function dwRegList(project){
  const no = d => String(d.bld && d.bld.no || d.sheetNo || "");
  return (state.drawings || []).filter(d => !project || (d.project || "") === project)
    .slice().sort((a, b) => a.bld && b.bld && a.bld.id === b.bld.id ? (Number(a.bld.i) || 0) - (Number(b.bld.i) || 0)          // v345: a building's floors from the bottom up
      : no(a).localeCompare(no(b), undefined, {numeric:true}) || dwTitleOf(a).localeCompare(dwTitleOf(b)));
}
window._dwReg = window._dwReg || {project:"", pick:null, to:"", attn:"", purpose:"For approval", fmt:"PDF", copies:"1", no:"", notes:""};
window.dwRegOpen = function(){
  const R = window._dwReg, all = state.drawings || [];
  if(R.project == null || (R.project && !all.some(d => d.project === R.project))) R.project = "";
  // v347: with a project chosen on the Drawings page, "All projects" here jumped back to that project
  if(!R.project && window._dwF && window._dwF.project && R.any !== window._dwF.project) R.project = window._dwF.project;
  const projects = [...new Set(all.map(d => d.project).filter(Boolean))].sort();
  const list = dwRegList(R.project);
  if(!R.pick || R.pickFor !== R.project){ R.pick = new Set(list.map(d => d.id)); R.pickFor = R.project; }
  else if(R.known) list.forEach(d => { if(!R.known.has(d.id)) R.pick.add(d.id); });      // v347: a drawing made since the last time was left out of the register, unticked
  R.known = new Set(list.map(d => d.id));
  if(!R.no || R.no === R.noA) R.no = R.noA = "TR-" + dwToday().replace(/-/g, "");      // v347: the number of the day the app was opened stayed on, beside today's date
  const f = (k, lb, ph) => `<div><label class="dw-lbl">${lb}</label><input value="${_dwEsc(R[k] || "")}" placeholder="${_dwEsc(ph || "")}" oninput="window._dwReg.${k}=this.value"></div>`;
  const s = (k, lb, opts) => `<div><label class="dw-lbl">${lb}</label><select onchange="window._dwReg.${k}=this.value">${opts.map(o => `<option ${o === R[k] ? "selected" : ""}>${_dwEsc(o)}</option>`).join("")}</select></div>`;
  dwSheet(`${dwSheetHead("☰ Drawing register & transmittal", R.project || "All projects")}
  <div class="dw-body">
    <label class="dw-lbl">Project</label><select onchange="window._dwReg.project=this.value;window._dwReg.any=this.value?'':(window._dwF||{}).project||'';dwRegOpen()"><option value="">All projects</option>${projects.map(p => `<option value="${_dwEsc(p)}" ${p === R.project ? "selected" : ""}>${_dwEsc(p)}</option>`).join("")}</select>
    <div class="dw-sh" style="margin-top:12px">Drawings <button type="button" class="dw-only" onclick="dwRegAll(true)">All</button><button type="button" class="dw-only" onclick="dwRegAll(false)">None</button></div>
    <div class="dw-tgs col" id="dwRegList">${list.length ? list.map(d => { const v = _dwRegRev(d); return `<label class="dw-tg"><input type="checkbox" data-id="${_dwEsc(d.id)}" ${R.pick.has(d.id) ? "checked" : ""} onchange="dwRegTick(this)"><span>${_dwEsc((d.sheetNo || "—") + " · " + dwTitleOf(d))}<em>Rev ${_dwEsc(v.rev)} · ${_dwEsc((DW_STATUS[d.status || "draft"] || DW_STATUS.draft).lb)}</em></span></label>`; }).join("") : `<div class="dw-note">No drawings in this project.</div>`}</div>
    <div class="dw-sh" style="margin-top:12px">Transmittal</div>
    <div class="dw-2">${f("no", "Transmittal No.")}${f("to", "To (company)", "Client or consultant")}</div>
    <div class="dw-2">${f("attn", "Attention", "Name")}${s("purpose", "Purpose", ["For approval", "For construction", "For information", "For tender", "For comment", "As-built record"])}</div>
    <div class="dw-2">${s("fmt", "Sent as", ["PDF", "PDF + DXF", "DXF", "Printed copies", "PDF + printed copies"])}${f("copies", "Copies", "1")}</div>
    <label class="dw-lbl">Remarks</label><input value="${_dwEsc(R.notes || "")}" oninput="window._dwReg.notes=this.value">
    <div class="dw-note">The register lists every ticked drawing with its number, title, revision, date and status. The transmittal adds who it goes to and why, with lines for the sender and the receiver to sign on paper. Nothing here is stored or sent: you download the PDF.</div>
  </div>
  <div class="dw-ft"><button class="btn btn-secondary" onclick="dwSheetClose()">Close</button><button class="btn btn-secondary" onclick="dwRegPdf('reg')">⬇ Register PDF</button><button class="btn btn-primary" onclick="dwRegPdf('tr')">⬇ Transmittal PDF</button></div>`, {wide:true});
};
window.dwRegTick = function(el){
  const R = window._dwReg, id = el.getAttribute("data-id");
  if(el.checked) R.pick.add(id); else R.pick.delete(id);
};
window.dwRegAll = function(on){
  const box = document.getElementById("dwRegList"); if(!box) return;
  box.querySelectorAll("input[type=checkbox]").forEach(el => { el.checked = !!on; dwRegTick(el); });
};
// The A4 pages, built as a plain list of drawn lines and texts.
function dwRegBuild(kind, R){
  const list = dwRegList(R.project).filter(d => R.pick.has(d.id));
  const P = new DwPdf(), W = 210, H = 297, M = 14, f = 1;
  let company = ""; try{ company = typeof reportBrandName === "function" ? String(reportBrandName() || "") : ""; }catch(e){}
  const tr = kind === "tr";
  const cols = tr ? [["No.", 10], ["Drawing No.", 34], ["Title", 76], ["Rev", 14], ["Format", 30], ["Copies", 18]]
                  : [["No.", 10], ["Drawing No.", 34], ["Title", 70], ["Rev", 12], ["Date", 22], ["Status", 34]];
  // v347: a text is drawn a little smaller before it is cut (a drawing's title of 50 letters lost its end), and what is not known is left out
  const fit = (s, x, yy, m, z, b) => { const e = dwTextEm(s, b), q = e > 0 ? Math.max(z * 0.62, Math.min(z, m / e)) : z; P.text(dwFitText(s, m + 0.01, q, b), x, yy, {size:q, bold:b}); };
  const line = (x0, y0, x1, y1, c, lw) => { P.style({stroke:c || "#9AA5B8", lw:lw || 0.2}); P.path([[x0, y0, x1, y1]], false); };
  const rh = 7;
  let page = 0, y = 0, row = 0;
  const head = () => {
    P.page(W, H); page++;
    y = H - M;
    P.text(tr ? "DRAWING TRANSMITTAL" : "DRAWING REGISTER", M, y - 6, {size:5, bold:true, color:DW_NAVY});
    if(company) P.text(company, W - M, y - 6, {size:3, bold:true, al:"r", color:DW_NAVY});
    y -= 10; line(M, y, W - M, y, DW_NAVY, 0.5); y -= 6;
    const meta = tr ? [["Transmittal No.", R.no], ["Date", dwToday()], ["Project", R.project || "—"], ["From", dwMe()], ["To", R.to || "—"], ["Attention", R.attn || "—"], ["Purpose", R.purpose], ["Sent as", R.fmt]]
                    : [["Project", R.project || "All projects"], ["Date", dwToday()], ["Drawings", String(list.length)], ["Issued by", dwMe()]];
    for(let i = meta.length - 1; i >= 0; i--) if(!meta[i][1] || meta[i][1] === "—") meta.splice(i, 1);
    if(page === 1){
      for(let i = 0; i < meta.length; i += 2){
        [meta[i], meta[i + 1]].forEach((m, j) => { if(!m) return; const x = M + j * (W - 2 * M) / 2;
          P.text(m[0], x, y, {size:2.4, color:"#5B6C86"}); fit(String(m[1]), x + 28, y, (W - 2 * M) / 2 - 30, 3, true); });
        y -= 6;
      }
      y -= 2;
    }
    let x = M;
    P.style({fill:"#EEF2F8"}); P.path([[M, y - 2, W - M, y - 2, W - M, y + 5, M, y + 5]], true);
    cols.forEach(c => { P.text(c[0], x + 1.5, y, {size:2.6, bold:true, color:DW_NAVY}); x += c[1]; });
    y -= rh;
  };
  head();
  list.forEach((d, i) => {
    if(y < M + (tr ? 60 : 20)){ P.text(`Page ${page} — continued`, W - M, M, {size:2.2, al:"r", color:"#5B6C86"}); head(); }
    const v = _dwRegRev(d), st = (DW_STATUS[d.status || "draft"] || DW_STATUS.draft).lb;
    const cells = tr ? [String(i + 1), d.sheetNo || "—", dwTitleOf(d), v.rev, R.fmt, String(R.copies || "1")]
                     : [String(i + 1), d.sheetNo || "—", dwTitleOf(d), v.rev, v.date ? fmtDate(v.date) : "—", st];
    let x = M;
    cells.forEach((c, k) => { fit(String(c), x + 1.5, y, cols[k][1] - 3, 2.8, k === 1); x += cols[k][1]; });
    line(M, y - 2.6, W - M, y - 2.6);
    y -= rh; row++;
  });
  if(!list.length){ P.text("No drawing ticked.", M, y, {size:3, color:"#5B6C86"}); y -= rh; }
  if(tr){
    y -= 4;
    if(R.notes){ P.text("Remarks", M, y, {size:2.6, bold:true, color:DW_NAVY}); fit(R.notes, M + 22, y, W - 2 * M - 22, 2.8, false); y -= 10; }
    const sig = (lb, x) => { P.text(lb, x, y, {size:2.6, bold:true, color:DW_NAVY}); line(x, y - 12, x + 78, y - 12, "#1A1A2E", 0.3); P.text("Name, signature and date", x, y - 16, {size:2.2, color:"#5B6C86"}); };
    sig("Sent by", M); sig("Received by", W / 2 + 4);
  }
  P.text(`Girêk · ${tr ? "Transmittal " + (R.no || "") : "Drawing register"} · page ${page}`, M, M - 6, {size:2.2, color:"#5B6C86"});
  return {P, n:list.length};
}
window.dwRegPdf = async function(kind){
  const R = window._dwReg;
  if(!R || !R.pick || !R.pick.size) return toast("Tick at least one drawing");
  try{
    const B = dwRegBuild(kind, R);
    const data = await B.P.end({title:kind === "tr" ? "Transmittal " + R.no : "Drawing register", author:dwMe(), subject:R.project || ""});
    const base = (kind === "tr" ? "Transmittal " + (R.no || "") : "Drawing register") + (R.project ? " " + R.project : "");
    dwDownload(data, base.replace(/[\\/:*?"<>|]+/g, "-").trim() + ".pdf", "application/pdf");
    saveToast((kind === "tr" ? "Transmittal" : "Register") + ` PDF ✓ — ${B.n} drawing${B.n === 1 ? "" : "s"}`);
  }catch(e){ console.error(e); toast("Could not build the PDF: " + ((e && e.message) || e)); }
};

function _dwCalcReady(){ return true; }
Object.assign(window, {dwMatchBtn, dwCalcRows, dwCalcNvr, dwCalcFa, dwCalcUps, dwCalcDefaults, dwRcPrims, dwRegBuild, dwRegList});

// ════════════════════════════════════════════════════════════════════════════
//  v325 · DESIGN CHECKS ON THE PLAN
//  • Detector coverage (Layers & view › Detector coverage): a circle of the
//    radius each smoke or heat detector covers under a flat ceiling, after
//    BS 5839-1 (7.5 m smoke, 5.3 m heat; a detector's own radius can be typed
//    for a sloping or obstructed ceiling). With rooms drawn, the spots of a
//    room no detector of that room reaches are marked, the share covered is
//    listed per room, and a ceiling above the limit for the detector type
//    (10.5 m smoke, 7.5 m heat) is a warning. Off until switched on.
//  • Fill on the plan: a containment run's label carries its fill, and a run
//    over its fill limit is drawn in red with ⚠ (the figures were already in
//    its panel and the containment schedule).
//  • Clash check (Layers & view › Clash check, and ⚠ Clash check in the
//    drawing menu):
//      – containment runs and pipes that cross or overlap on the plan at
//        heights that overlap (a typed height, or the 2.7 m / under-ceiling
//        default, which is reported as "check" rather than a clash);
//      – copper data cables running beside power cables closer than the
//        separation guideline (200 mm both unscreened, 100 mm one screened or
//        armoured, 50 mm both) for a metre or more, away from their ends;
//      – power and data sharing a run with no divider.
//    These are design-review flags: nothing on the drawing is changed, and the
//    project's own specification decides.
//  Nothing is stored except a detector's typed radius (p.dr) and the two view
//  switches on this phone. Old drawings open and print as before.
// ════════════════════════════════════════════════════════════════════════════
const DW_DET = {fa_smoke:{r:7.5, hmax:10.5, lb:"Smoke"}, fa_heat:{r:5.3, hmax:7.5, lb:"Heat"}};
function dwDetR(it){
  const D = DW_DET[it && it.k]; if(!D) return 0;
  const o = Number(it.p && it.p.dr);
  return o > 0 ? Math.min(o, 20) : D.r;
}
function _dwkCircle(x, y, r, n){
  const pts = []; n = n || 64;
  for(let i = 0; i < n; i++){ const a = i * 2 * Math.PI / n; pts.push(x + r * Math.cos(a), y + r * Math.sin(a)); }
  return pts;
}
function dwDetCovPrims(it, d){
  const u = dwUpm(d); if(!u || !DW_DET[it.k] || (it.p && it.p.nocov)) return [];
  const r = dwDetR(it) * u, x = Number(it.x) || 0, y = Number(it.y) || 0;
  return [{t:"p", pts:_dwkCircle(x, y, r), z:true, st:"#C62828", fi:"#EF5350", op:0.07, lw:0.15, dash:[1.4, 0.9]}];
}
function _dwkIn(x, y, poly){
  let c = false;
  for(let i = 0, j = poly.length / 2 - 1; i < poly.length / 2; j = i++){
    const xi = poly[2 * i], yi = poly[2 * i + 1], xj = poly[2 * j], yj = poly[2 * j + 1];
    if(((yi > y) !== (yj > y)) && x < (xj - xi) * (y - yi) / ((yj - yi) || 1e-12) + xi) c = !c;
  }
  return c;
}
function _dwkPolyOf(P){ return Array.isArray(P) && Array.isArray(P[0]) ? [].concat(...P) : P; }
// Per room: the share of its floor the room's own detectors reach.
function dwDetRooms(d){
  const u = dwUpm(d), dets = (d.items || []).filter(it => DW_DET[it.k]);
  if(!u || !dets.length || !(d.rooms || []).length || typeof dwRoomInfo !== "function") return null;
  const out = [];
  let info; try{ info = dwRoomInfo(d); }catch(e){ return null; }
  for(const [, R] of info){
    if(!R.poly || R.dup) continue;
    const poly = _dwkPolyOf(R.poly), holes = (R.holes || []).map(_dwkPolyOf);
    const mine = dets.filter(it => _dwkIn(Number(it.x) || 0, Number(it.y) || 0, poly) && !holes.some(h => _dwkIn(Number(it.x) || 0, Number(it.y) || 0, h)));
    const row = {r:R.r, name:(typeof dwRoomLabel === "function" ? dwRoomLabel(R.r) : "") || "Room", area:R.area, n:mine.length, pct:null, gaps:[], warn:[]};
    const h = Number(R.r && R.r.h);
    mine.forEach(it => { const D = DW_DET[it.k]; if(h > D.hmax && row.warn.indexOf(D.lb) < 0) row.warn.push(D.lb); });
    if(mine.length){
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
      for(let i = 0; i < poly.length; i += 2){ x0 = Math.min(x0, poly[i]); x1 = Math.max(x1, poly[i]); y0 = Math.min(y0, poly[i + 1]); y1 = Math.max(y1, poly[i + 1]); }
      let step = 0.5 * u;
      while(((x1 - x0) / step) * ((y1 - y0) / step) > 6000) step *= 1.5;
      let tot = 0, cov = 0;
      for(let x = x0 + step / 2; x < x1; x += step) for(let y = y0 + step / 2; y < y1; y += step){
        if(!_dwkIn(x, y, poly) || holes.some(q => _dwkIn(x, y, q))) continue;
        tot++;
        const ok = mine.some(it => { const r = dwDetR(it) * u; return Math.hypot(x - (Number(it.x) || 0), y - (Number(it.y) || 0)) <= r; });
        if(ok) cov++; else if(row.gaps.length < 400) row.gaps.push(x, y, step);
      }
      row.pct = tot ? cov * 100 / tot : 100;
    }
    out.push(row);
  }
  return out;
}
function dwDetGapPrims(d){
  const R = dwDetRooms(d); if(!R) return [];
  const out = [];
  R.forEach(r => { for(let i = 0; i < r.gaps.length; i += 3){ const x = r.gaps[i], y = r.gaps[i + 1], s = r.gaps[i + 2] * 0.22;
    out.push({t:"l", segs:[x - s, y - s, x + s, y + s, x - s, y + s, x + s, y - s], st:"#D50000", lw:0.25}); } });
  return out;
}

// ── Clash check ─────────────────────────────────────────────────────────────
function _dwkPS(px, py, ax, ay, bx, by){
  const dx = bx - ax, dy = by - ay, L = dx * dx + dy * dy;
  const k = L ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / L)) : 0;
  const x = ax + k * dx, y = ay + k * dy;
  return {d:Math.hypot(px - x, py - y), x, y};
}
// Closest approach of two segments: distance and the point between them.
function _dwkSS(a, b, c, e){
  const [ax, ay] = a, [bx, by] = b, [cx, cy] = c, [ex, ey] = e;
  const d1 = (ex - cx) * (ay - cy) - (ey - cy) * (ax - cx), d2 = (ex - cx) * (by - cy) - (ey - cy) * (bx - cx);
  const d3 = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax), d4 = (bx - ax) * (ey - ay) - (by - ay) * (ex - ax);
  if(((d1 > 0 && d2 < 0) || (d1 < 0 && d2 > 0)) && ((d3 > 0 && d4 < 0) || (d3 < 0 && d4 > 0))){
    const t = d1 / (d1 - d2);
    return {d:0, x:ax + t * (bx - ax), y:ay + t * (by - ay)};
  }
  const c1 = _dwkPS(ax, ay, cx, cy, ex, ey), c2 = _dwkPS(bx, by, cx, cy, ex, ey);
  const c3 = _dwkPS(cx, cy, ax, ay, bx, by), c4 = _dwkPS(ex, ey, ax, ay, bx, by);
  const m = [[c1, ax, ay], [c2, bx, by], [c3, cx, cy], [c4, ex, ey]].sort((p, q) => p[0].d - q[0].d)[0];
  return {d:m[0].d, x:(m[0].x + m[1]) / 2, y:(m[0].y + m[2]) / 2};
}
function _dwkTyped(v){ const z = Number(v); return v != null && v !== "" && isFinite(z) && z !== 0 ? (z < 0 ? 0.03 : z) : null; }
// A run on the plan with its half width (world) and its height band (m).
function _dwkRuns(d){
  const u = dwUpm(d) || 1, out = [];
  (d.trays || []).forEach(t => {
    if((t.pts || []).length < 4 || t.t === "trench" || t.lv === "sl" || t.dn === "in" && t.lv === "wl") return;      // v376: in the slab or in a wall nothing meets it
    const T = DW_TRAY[t.t] || DW_TRAY.tray, z = _dwkTyped(t.z), zz = z == null ? dwTrayZ(t) : z;
    const hh = (t.t === "conduit" ? (Number(t.w) || T.dw) : (Number(t.h) || T.dh)) / 1000;
    out.push({k:"tray", o:t, id:t.id, tag:t.tag || T.lb, lb:T.lb, pts:t.pts, half:Math.max((Number(t.w) || T.dw) / 2000 * u, dwWpm(d) * 0.2), z0:zz, z1:zz + hh, typed:z != null || t.lv === "uf" || t.lv === "wl", uf:t.lv === "uf"});
  });
  (d.cables || []).forEach(c => {
    const C = DW_CABLES[c.t] || {}; if(!C.pipe || (c.pts || []).length < 4) return;
    const z = _dwkTyped(c.z), od = (Number(C.od) || 33) / 1000;
    const zz = z != null ? z : c.lv === "uf" && typeof dw3pUfZ === "function" ? dw3pUfZ(d, c.pts[0], c.pts[1], true) : 3;      // v375: halfway up the floor void, where 3D has it: runs are there too now
    out.push({k:"pipe", o:c, id:c.id, tag:c.tag || C.lb, lb:C.lb, pts:c.pts, half:Math.max(od / 2 * u, dwWpm(d) * 0.15), z0:zz - od / 2, z1:zz + od / 2, typed:z != null, uf:c.lv === "uf"});
  });
  return out;
}
function _dwkNearEnd(R, x, y, tol){
  const p = R.pts, n = p.length;
  return Math.hypot(x - p[0], y - p[1]) <= tol || Math.hypot(x - p[n - 2], y - p[n - 1]) <= tol;
}
function _dwkIsPwr(c){ const C = DW_CABLES[c.t] || {}; return !!C.pw || /^pwr?\d/.test(String(c.t || "")); }
function _dwkIsCu(c){
  const C = DW_CABLES[c.t] || {}, k = String(c.t || "");
  if(C.pw || C.er || C.pipe) return false;
  return !!C.cu || ["cat6", "cat6a", "cat6o", "coax", "rg6", "rg11"].indexOf(k) >= 0;
}
function _dwkScreened(c){ const C = DW_CABLES[c.t] || {}; return !!C.sh || /F\/|S\/F|SWA|screened|armour/i.test(C.lb || ""); }
function _dwkCabZ(c, d){
  const z = _dwkTyped(c.z); if(z != null) return z;
  if(c.lv === "uf") return 0.05;
  const tr = (c.tr || []).map(id => (d.trays || []).find(t => t.id === id)).find(Boolean);
  if(tr){ const tz = _dwkTyped(tr.z); return tz == null ? dwTrayZ(tr) : tz; }
  return null;
}
function dwClashes(d){
  const u = dwUpm(d); if(!u) return [];
  const out = [], runs = _dwkRuns(d), endTol = Math.max(dwSymR(d) * 1.2, 0.4 * u);
  // 1. containment and pipes that cross at the same height
  for(let i = 0; i < runs.length; i++) for(let j = i + 1; j < runs.length; j++){
    const A = runs[i], B = runs[j];
    if(A.k === "pipe" && B.k === "pipe") continue;            // a pipe network meets itself on purpose
    if(!!A.uf !== !!B.uf) continue;
    const gap = Math.max(A.z0, B.z0) - Math.min(A.z1, B.z1);
    if(gap >= 0.05) continue;                                 // one passes over the other
    let best = null;
    for(let a = 2; a < A.pts.length; a += 2) for(let b = 2; b < B.pts.length; b += 2){
      const r = _dwkSS([A.pts[a - 2], A.pts[a - 1]], [A.pts[a], A.pts[a + 1]], [B.pts[b - 2], B.pts[b - 1]], [B.pts[b], B.pts[b + 1]]);
      if(r.d < A.half + B.half && (!best || r.d < best.d)) best = r;
    }
    if(!best || _dwkNearEnd(A, best.x, best.y, endTol) || _dwkNearEnd(B, best.x, best.y, endTol)) continue;
    const sure = A.typed && B.typed;
    out.push({k:sure ? "clash" : "check", x:best.x, y:best.y, ids:[A.id, B.id],
      t:`${A.tag} and ${B.tag} cross at the same height`,
      m:sure ? `${dwRound(A.z0, 2)}–${dwRound(A.z1, 2)} m and ${dwRound(B.z0, 2)}–${dwRound(B.z1, 2)} m overlap: raise one, or reroute.`
             : `Their heights are not both typed (taken as ${dwRound(A.z0, 2)} m and ${dwRound(B.z0, 2)} m). Type the real heights, or change one.`});
  }
  // 2. copper data beside power
  const cabs = (d.cables || []).filter(c => (c.pts || []).length >= 4);
  const pw = cabs.filter(_dwkIsPwr), cu = cabs.filter(_dwkIsCu);
  const step = 0.25 * u;
  cu.forEach(D => pw.forEach(Pw => {
    const shared = (D.tr || []).filter(id => (Pw.tr || []).includes(id));
    if(shared.length){
      const t = (d.trays || []).find(x => x.id === shared[0] && x.t !== "trench");      // v376: in a trench they lie apart (139)
      if(t && !t.div) out.push({k:"clash", x:(D.pts[0] + D.pts[2]) / 2, y:(D.pts[1] + D.pts[3]) / 2, ids:[D.id, Pw.id],
        t:`${D.tag || "Data cable"} and ${Pw.tag || "power cable"} share ${t.tag || "a run"} with no divider`,
        m:"Add a divider to the run, or put the power cable in its own run."});
      return;
    }
    const zD = _dwkCabZ(D, d), zP = _dwkCabZ(Pw, d);
    if(zD != null && zP != null && Math.abs(zD - zP) > 0.3) return;
    const ns = (_dwkScreened(D) ? 1 : 0) + (_dwkScreened(Pw) ? 1 : 0), sep = (ns === 2 ? 0.05 : ns === 1 ? 0.1 : 0.2);
    const lim = sep * u, p = D.pts, q = Pw.pts, endF = 1.5 * u;
    const e = [p[0], p[1], p[p.length - 2], p[p.length - 1], q[0], q[1], q[q.length - 2], q[q.length - 1]];
    let near = 0, sx = 0, sy = 0, cnt = 0;
    for(let i = 2; i < p.length; i += 2){
      const ax = p[i - 2], ay = p[i - 1], bx = p[i], by = p[i + 1], L = Math.hypot(bx - ax, by - ay);
      for(let s = step / 2; s < L; s += step){
        const x = ax + (bx - ax) * s / L, y = ay + (by - ay) * s / L;
        let fe = false; for(let k = 0; k < 8; k += 2) if(Math.hypot(x - e[k], y - e[k + 1]) < endF){ fe = true; break; }
        if(fe) continue;
        let m = Infinity; for(let j = 2; j < q.length; j += 2) m = Math.min(m, _dwkPS(x, y, q[j - 2], q[j - 1], q[j], q[j + 1]).d);
        if(m < lim){ near += step; sx += x; sy += y; cnt++; }
      }
    }
    if(near >= u) out.push({k:"clash", x:sx / cnt, y:sy / cnt, ids:[D.id, Pw.id],
      t:`${D.tag || "Data cable"} runs ${dwRound(near / u, 1)} m beside ${Pw.tag || "a power cable"}`,
      m:`Closer than ${Math.round(sep * 1000)} mm (separation guideline, EN 50174-2 / TIA-569 practice). Move it apart, use a divided run, or a screened cable.`});
  }));
  // tags for the plan
  out.forEach((c, i) => { c.n = i + 1; try{ const r = typeof dwRoomOfPt === "function" ? dwRoomOfPt(d, c.x, c.y) : null; c.room = r ? dwRoomLabel(r) : ""; }catch(e){ c.room = ""; } });
  return out;
}
function dwClashPrims(d, list){
  const L = list || dwClashes(d), R = dwSymR(d) * 1.3, th = dwTxtH(d);
  const out = [];
  L.forEach(c => {
    const col = c.k === "clash" ? "#D50000" : "#EF6C00";
    out.push({t:"p", pts:_dwkCircle(c.x, c.y, R, 32), z:true, st:col, fi:col, op:0.12, lw:0.45});
    out.push({t:"x", s:"⚠" + c.n, x:c.x + R * 0.9, y:c.y + R * 0.9, h:th * 0.9, al:"l", va:"b", co:col, b:true, halo:true});
  });
  return out;
}
function dwCkRender(){
  const E = _dwE; if(!E || !E.els) return;
  const d = E.d, V = E.view, o = dwOrigin(d), K = 2.6;
  let extra = "";
  if(V.det && dwUpm(d) && _dwSysOn("fa")){
    extra += d.items.filter(it => DW_DET[it.k]).map(it => dwDetCovPrims(it, d).map(P => _dwPrimSVG(P, o, K)).join("")).join("");
    extra += dwDetGapPrims(d).map(P => _dwPrimSVG(P, o, K)).join("");
  }
  if(extra) E.els.cov.insertAdjacentHTML("beforeend", extra);
  if(V.clash && E.els.notes){
    E._clash = dwClashes(d);
    E.els.notes.insertAdjacentHTML("beforeend", dwClashPrims(d, E._clash).map(P => _dwPrimSVG(P, o, K)).join(""));
  }
}
// Device panel: a detector's coverage.
function dwCkItemHTML(it){
  const D = DW_DET[it && it.k]; if(!D) return "";
  const E = _dwE, d = E.d, p = it.p || {}, r = dwDetR(it);
  let room = null; try{ room = typeof dwRoomOfPt === "function" ? dwRoomOfPt(d, Number(it.x) || 0, Number(it.y) || 0) : null; }catch(e){}
  const h = Number(room && room.h);
  return `<div class="dw-sec"><div class="dw-sh">Detector coverage</div><div class="dw-grid2">
    ${_dwFld("Radius covered (m)", _dwInp("p.dr", p.dr, "number", `placeholder="${D.r} (BS 5839-1, flat ceiling)"`))}</div>
    <div class="dw-tgs">${_dwChkF("p.nocov", !!p.nocov, "Hide coverage")}</div>
    <div class="dw-note">${D.lb} detector: ${dwRound(r, 2)} m radius${Number(p.dr) > 0 ? " (typed)" : ""}, ceiling up to ${D.hmax} m. Lower the radius for a pitched or obstructed ceiling or a corridor rule of your specification.</div>
    ${h > D.hmax ? `<div class="dw-warn">The room's ceiling is ${dwRound(h, 2)} m, above the ${D.hmax} m limit for ${D.lb.toLowerCase()} detectors: consider beam or aspirating detection.</div>` : ""}
    ${E.view.det ? "" : `<button type="button" class="btn btn-sm btn-secondary" onclick="dwToggleView('det')">Show detector coverage</button>`}</div>`;
}
// The checks sheet: detector coverage by room and the clash list.
window.dwCheckOpen = function(){
  const E = _dwE; if(!E) return;
  const d = E.d, u = dwUpm(d);
  if(!u){ dwSheet(`${dwSheetHead("⚠ Design checks", dwTitleOf(d))}<div class="dw-body"><div class="dw-note">The checks measure distances, so the drawing needs a scale first.</div>
    ${E.canEdit ? `<button type="button" class="btn btn-sm btn-secondary" onclick="dwSheetClose&&dwSheetClose();dwSetMode('cal')">↦ Calibrate the scale</button>` : ""}</div>`); return; }
  const C = dwClashes(d); E._clash = C;
  const dets = d.items.filter(it => DW_DET[it.k]), R = dwDetRooms(d);
  const nC = C.filter(c => c.k === "clash").length, nK = C.length - nC;
  const row = c => `<button type="button" class="dw-ckrow" onclick="dwCheckGo(${c.n})"><b style="color:${c.k === "clash" ? "#D50000" : "#EF6C00"}">⚠${c.n}</b>
    <span><b>${_dwEsc(c.t)}</b>${c.room ? ` · ${_dwEsc(c.room)}` : ""}<br><span class="dw-note" style="margin:0">${_dwEsc(c.m)}</span></span></button>`;
  const detHTML = !dets.length ? `<div class="dw-note">No smoke or heat detectors on this drawing.</div>`
    : !R ? `<div class="dw-note">${dets.length} detector(s). Draw the rooms (🏗 Draw the building) to check coverage room by room; the circles show on the plan meanwhile.</div>`
    : `<table class="dw-cov"><tbody><tr><th>Room</th><th>Detectors</th><th>Covered</th></tr>${R.map(r => `<tr><td>${_dwEsc(r.name)}</td><td>${r.n || "—"}</td>
        <td style="color:${r.pct == null ? "inherit" : r.pct >= 99.5 ? "#2E7D32" : "#C62828"};font-weight:700">${r.pct == null ? "no detector" : Math.round(r.pct) + "%"}${r.warn.length ? ` · ceiling too high for ${r.warn.join(", ").toLowerCase()}` : ""}</td></tr>`).join("")}</tbody></table>
      <div class="dw-note">Rooms with no detector are listed for review only: a room may be left out on purpose. A share below 100% is marked with red crosses on the plan.</div>`;
  dwSheet(`${dwSheetHead("⚠ Design checks", dwTitleOf(d))}<div class="dw-body">
    <div class="dw-sh">Detector coverage</div>${detHTML}
    <div class="dw-tgs">${`<label class="dw-tg"><input type="checkbox" ${E.view.det ? "checked" : ""} onchange="dwToggleView('det')"><span>Show detector coverage on the plan</span></label>`}</div>
    <div class="dw-sh">Clash check${C.length ? ` <em>${nC} clash${nC === 1 ? "" : "es"}${nK ? `, ${nK} to check` : ""}</em>` : ""}</div>
    ${C.length ? `<div class="dw-cklist">${C.map(row).join("")}</div>` : `<div class="dw-note">No clashes found between containment, pipes and cables.</div>`}
    <div class="dw-tgs"><label class="dw-tg"><input type="checkbox" ${E.view.clash ? "checked" : ""} onchange="dwToggleView('clash')"><span>Show clash flags on the plan</span></label></div>
    <div class="dw-note">Design-review flags only: nothing on the drawing is changed. Heights come from the Height boxes of runs, pipes and cables; where none is typed, 2.7 m for containment and under the ceiling for pipes are assumed and the item is listed "to check". Separation of power and data follows the common guideline (EN 50174-2 / TIA-569 practice); your project's specification decides.</div>
  </div>`);
};
window.dwCheckGo = function(n){
  const E = _dwE; if(!E) return;
  const c = (E._clash || []).find(x => x.n === n); if(!c) return;
  if(!E.view.clash){ E.view.clash = true; dwEdKeepView(); }
  if(typeof dwSheetClose === "function") dwSheetClose();
  const [W, H] = dwEdSize(), u = dwUpm(E.d), o = dwOrigin(E.d);
  if(u) E.s = Math.max(E.s, Math.min(W, H) / (10 * u));
  E.tx = W / 2 - E.s * (c.x - o[0]); E.ty = H / 2 + E.s * (c.y - o[1]);
  dwEdApplyView(); dwEdKeepView(); dwEdRenderContent();
};
Object.assign(window, {DW_DET, dwDetR, dwDetCovPrims, dwDetRooms, dwDetGapPrims, dwClashes, dwClashPrims, dwCkRender, dwCkItemHTML});
