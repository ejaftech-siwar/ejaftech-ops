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
  "fed", "fed2", "fcct", "sw", "swa", "port", "ports", "nvr", "ch", "chn", "zn", "zone", "z", "tap", "addr", "dname", "upc", "link"]);
function dwMatchBtn(it){
  const d = _dwE && _dwE.d; if(!d) return "";
  const n = (d.items || []).filter(x => x.k === it.k && x.id !== it.id).length;
  return n ? `<button type="button" class="btn btn-sm btn-secondary" onclick="dwMatchOpen(${jsArg(it.id)})">⇉ Match properties</button>` : "";
}
function _dwMatchCopy(src){
  const out = {};
  Object.keys(src.p || {}).forEach(k => { if(!DW_MATCH_KEEP.has(k)) out[k] = JSON.parse(JSON.stringify(src.p[k])); });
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
    <div class="dw-note">The settings of <b>${_dwEsc(src.tag || K.lb)}</b> go to the ${_dwEsc(K.lb)} devices you tick${keys.length ? "" : " (it has no settings of its own yet, so theirs are cleared to the defaults)"}. Their tags, addresses, circuits, ports, recorder channels, hosts and positions stay as they are.</div>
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
    Object.keys(t.p || {}).forEach(k => { if(DW_MATCH_KEEP.has(k)) keep[k] = t.p[k]; });
    t.p = Object.assign(_dwMatchCopy(src), keep);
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
function _dwcN(v, def){ const x = parseFloat(String(v == null ? "" : v).replace(",", ".")); return isFinite(x) ? x : def; }
function _dwcFmt(v, dp){ return isFinite(v) ? Number(v).toLocaleString("en-GB", {maximumFractionDigits:dp == null ? 1 : dp}) : "—"; }
// What the drawing suggests, before anyone types.
function dwCalcDefaults(d){
  const cams = (d.items || []).filter(it => { const K = dwKind(it.k); return K && K.cam; });
  let mb = 0;
  cams.forEach(it => {
    const w = Number(it.p && it.p.hpx) || 1920;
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
  (d.items || []).forEach(it => { const K = dwKind(it.k); if(K && K.rack && typeof dwRkBudget === "function"){ try{ W += Number(dwRkBudget(it).W) || 0; }catch(e){} } });
  return {
    nvr:{cams:cams.length, mbps:cams.length ? dwRound(mb / cams.length, 1) : 4, hrs:24, days:30, act:100, raid:"r5", disk:8, spare:10},
    fa:{rows, t1:24, t2:0.5},
    ups:{w:Math.round(W) || 1000, v:12, n:4, ah:9, str:1, eff:92, dod:80, age:80, want:30}};
}
function dwCalcState(d){
  const D = dwCalcDefaults(d), C = d.calc || {};
  const out = {nvr:Object.assign({}, D.nvr, C.nvr || {}), ups:Object.assign({}, D.ups, C.ups || {}), fa:Object.assign({}, D.fa, C.fa || {})};
  if(!(C.fa && Array.isArray(C.fa.rows))) out.fa.rows = D.fa.rows;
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
  if(N.raid === "r5") disks = Math.max(3, disks);
  if(N.raid === "r6") disks = Math.max(4, disks);
  if(!(need > 0)) disks = 0;
  return {tb, need, disks, raw:disks * disk, inMbps:cams * mbps, perDayGB:cams * mbps * 3600 * hrs * act / 8 / 1000};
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
  const w = Math.max(0, _dwcN(U.w, 0)), V = Math.max(0, _dwcN(U.v, 12)) * Math.max(1, _dwcN(U.n, 1)), ah = Math.max(0, _dwcN(U.ah, 0)), str = Math.max(1, _dwcN(U.str, 1));
  const k = Math.max(0, _dwcN(U.eff, 92)) / 100 * Math.max(0, _dwcN(U.dod, 80)) / 100 * Math.max(0, _dwcN(U.age, 80)) / 100;
  const wh = V * ah * str, usable = wh * k;
  const hrs = w > 0 ? usable / w : 0, want = Math.max(0, _dwcN(U.want, 0)) / 60;
  const ahNeed = V > 0 && k > 0 ? w * want / (V * k * str) : 0;
  return {w, V, wh, usable, min:hrs * 60, ahNeed, va:w / 0.9, vaRec:w / 0.9 * 1.25};
}
// The rows of the "ELV calculations" sheet.
function dwCalcRows(d){
  const rows = [], S = dwCalcState(d), C = d.calc || {};
  if(C.nvr){
    const N = S.nvr, R = dwCalcNvr(N);
    rows.push({sec:"NVR storage"}, {hd:["ITEM", "VALUE", "BASIS"]});
    rows.push(["Cameras", String(N.cams), "Placed on this drawing, or entered"]);
    rows.push(["Average bitrate", `${_dwcFmt(N.mbps)} Mbps per camera`, "H.265, 25 fps, from the data sheet or the recorder's calculator"]);
    rows.push(["Recording", `${_dwcFmt(N.hrs)} h a day, ${_dwcFmt(N.act, 0)} % of the time, kept ${_dwcFmt(N.days, 0)} days`, ""]);
    rows.push(["Recorded per day", `${_dwcFmt(R.perDayGB, 0)} GB`, "Cameras × bitrate × hours ÷ 8"]);
    rows.push(["Storage needed", `${_dwcFmt(R.tb, 2)} TB (${_dwcFmt(R.need, 2)} TB with ${_dwcFmt(N.spare, 0)} % spare)`, "Decimal TB, as disks are sold"]);
    rows.push(["Disks", `${R.disks} × ${_dwcFmt(N.disk, 0)} TB (${{none:"no RAID", r1:"RAID 1", r5:"RAID 5", r6:"RAID 6", r10:"RAID 10"}[N.raid] || "RAID 5"})`, `Recorder bandwidth in: ${_dwcFmt(R.inMbps, 0)} Mbps`]);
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
  }
  if(C.ups){
    const U = S.ups, R = dwCalcUps(U);
    rows.push({sec:"UPS backup time"}, {hd:["ITEM", "VALUE", "BASIS"]});
    rows.push(["Load", `${_dwcFmt(R.w, 0)} W`, "Racks on this drawing, or entered"]);
    rows.push(["Battery bank", `${U.n} × ${U.v} V ${U.ah} Ah × ${U.str} string${Number(U.str) === 1 ? "" : "s"} = ${_dwcFmt(R.wh / 1000, 2)} kWh`, ""]);
    rows.push(["Usable", `${_dwcFmt(R.usable / 1000, 2)} kWh`, `Inverter ${U.eff} %, depth of discharge ${U.dod} %, ageing ${U.age} %`]);
    rows.push(["Backup time", `${_dwcFmt(R.min, 0)} min`, "Estimate: the UPS maker's runtime chart governs, above all under 1 hour"]);
    if(Number(U.want) > 0) rows.push([`For ${U.want} min`, `${_dwcFmt(R.ahNeed, 1)} Ah per string`, "Same bank voltage and factors"]);
    rows.push(["UPS size", `at least ${_dwcFmt(R.va / 1000, 2)} kVA, ${_dwcFmt(R.vaRec / 1000, 2)} kVA with 25 % room`, "Power factor 0.9"]);
  }
  return {w:[34, 60, 66], rows};
}
window.dwCalcOpen = function(tab){
  const E = _dwE; if(!E) return;
  const d = E.d, S = window._dwCalcS = dwCalcState(d), T = window._dwCalcTab = tab || window._dwCalcTab || "nvr";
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
  } else {
    const U = S.ups;
    body = `<div class="dw-2">${inp("ups", "w", "Load (W)", U.w)}${inp("ups", "want", "Wanted backup (min)", U.want)}</div>
      <div class="dw-2">${inp("ups", "v", "Battery block (V)", U.v)}${inp("ups", "n", "Blocks in series", U.n)}</div>
      <div class="dw-2">${inp("ups", "ah", "Block capacity (Ah)", U.ah)}${inp("ups", "str", "Strings in parallel", U.str)}</div>
      <div class="dw-2">${inp("ups", "eff", "Inverter efficiency %", U.eff)}${inp("ups", "dod", "Usable depth %", U.dod)}</div>
      <div class="dw-2">${inp("ups", "age", "Ageing % (end of life)", U.age)}<div></div></div>
      <div class="dw-note">The load starts from the racks' equipment on this drawing. Lead-acid batteries give less at a high rate: for under an hour, the UPS maker's runtime chart governs.</div>`;
  }
  const tabs = [["nvr", "NVR storage"], ["fa", "Fire alarm battery"], ["ups", "UPS time"]];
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
    return li("Recorded per day", _dwcFmt(R.perDayGB, 0) + " GB") + li("Storage needed", `${_dwcFmt(R.tb, 2)} TB`) + li(`With ${_dwcFmt(S.nvr.spare, 0)} % spare`, `${_dwcFmt(R.need, 2)} TB`)
      + li("Disks", R.disks ? `${R.disks} × ${_dwcFmt(S.nvr.disk, 0)} TB` : "—") + li("Recorder bandwidth in", `${_dwcFmt(R.inMbps, 0)} Mbps`);
  }
  if(T === "fa"){
    const R = dwCalcFa(S.fa);
    return li("Standby current", `${_dwcFmt(R.I1 * 1000, 1)} mA`) + li("Alarm current", `${_dwcFmt(R.I2 * 1000, 1)} mA`) + li("Battery needed", `${_dwcFmt(R.C, 2)} Ah`)
      + li("Battery to fit", R.batt ? `${R.batt} Ah` : "over 200 Ah") + li("Charger (EN 54-4)", `≥ ${_dwcFmt(R.chg, 2)} A`)
      + (R.noPanel ? `<div class="dw-warn">Put in the panel's own standby and alarm current: it is often the largest load.</div>` : "");
  }
  const R = dwCalcUps(S.ups);
  return li("Battery energy", `${_dwcFmt(R.wh / 1000, 2)} kWh`) + li("Usable", `${_dwcFmt(R.usable / 1000, 2)} kWh`) + li("Backup time", `${_dwcFmt(R.min, 0)} min`)
    + (Number(S.ups.want) > 0 ? li(`For ${S.ups.want} min`, `${_dwcFmt(R.ahNeed, 1)} Ah per string`) : "") + li("UPS size", `≥ ${_dwcFmt(R.vaRec / 1000, 2)} kVA`);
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
  return {rev:d.rev || (cur && cur.r) || "0", date:(cur && cur.d) || String(d.updatedAt || "").slice(0, 10), desc:(cur && cur.desc) || ""};
}
function dwRegList(project){
  return (state.drawings || []).filter(d => !project || (d.project || "") === project)
    .slice().sort((a, b) => String(a.sheetNo || "").localeCompare(String(b.sheetNo || ""), undefined, {numeric:true}) || dwTitleOf(a).localeCompare(dwTitleOf(b)));
}
window._dwReg = window._dwReg || {project:"", pick:null, to:"", attn:"", purpose:"For approval", fmt:"PDF", copies:"1", no:"", notes:""};
window.dwRegOpen = function(){
  const R = window._dwReg, all = state.drawings || [];
  if(R.project == null || (R.project && !all.some(d => d.project === R.project))) R.project = "";
  if(!R.project && window._dwF && window._dwF.project) R.project = window._dwF.project;
  const projects = [...new Set(all.map(d => d.project).filter(Boolean))].sort();
  const list = dwRegList(R.project);
  if(!R.pick || R.pickFor !== R.project){ R.pick = new Set(list.map(d => d.id)); R.pickFor = R.project; }
  if(!R.no) R.no = "TR-" + dwToday().replace(/-/g, "");
  const f = (k, lb, ph) => `<div><label class="dw-lbl">${lb}</label><input value="${_dwEsc(R[k] || "")}" placeholder="${_dwEsc(ph || "")}" oninput="window._dwReg.${k}=this.value"></div>`;
  const s = (k, lb, opts) => `<div><label class="dw-lbl">${lb}</label><select onchange="window._dwReg.${k}=this.value">${opts.map(o => `<option ${o === R[k] ? "selected" : ""}>${_dwEsc(o)}</option>`).join("")}</select></div>`;
  dwSheet(`${dwSheetHead("☰ Drawing register & transmittal", R.project || "All projects")}
  <div class="dw-body">
    <label class="dw-lbl">Project</label><select onchange="window._dwReg.project=this.value;dwRegOpen()"><option value="">All projects</option>${projects.map(p => `<option ${p === R.project ? "selected" : ""}>${_dwEsc(p)}</option>`).join("")}</select>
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
    if(page === 1){
      for(let i = 0; i < meta.length; i += 2){
        [meta[i], meta[i + 1]].forEach((m, j) => { if(!m) return; const x = M + j * (W - 2 * M) / 2;
          P.text(m[0], x, y, {size:2.4, color:"#5B6C86"}); P.text(dwFitText(String(m[1] || ""), (W - 2 * M) / 2 - 30, 3, true), x + 28, y, {size:3, bold:true}); });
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
    cells.forEach((c, k) => { P.text(dwFitText(String(c), cols[k][1] - 3, 2.8, k === 1), x + 1.5, y, {size:2.8, bold:k === 1}); x += cols[k][1]; });
    line(M, y - 2.6, W - M, y - 2.6);
    y -= rh; row++;
  });
  if(!list.length){ P.text("No drawing ticked.", M, y, {size:3, color:"#5B6C86"}); y -= rh; }
  if(tr){
    y -= 4;
    if(R.notes){ P.text("Remarks", M, y, {size:2.6, bold:true, color:DW_NAVY}); P.text(dwFitText(R.notes, W - 2 * M - 22, 2.8, false), M + 22, y, {size:2.8}); y -= 10; }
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
