// ════════════════════════════════════════════════════════════════════════════
//  58 · DESIGN CHECKS ON THE SHEET (v339)
//  Built on what Drawings already had (coverage bands by IEC 62676-4 since
//  v292, cable lengths with slack since v292, legend of what is drawn,
//  revision table and revision clouds since v323). This file adds:
//   • DORI check at a target: lens and sensor give the horizontal field of
//     view; a target distance gives the pixel density there, the level it
//     reaches and whether it meets the level the camera is asked to deliver.
//     The target shows on the plan, in a PDF sheet and in Excel.
//   • Cable lengths: an allowance at each connected end (termination and
//     service loop) and, when asked, the vertical rise from the cable route
//     height to each device, both counted in "to order", the BOQ and the
//     schedules.
//   • Revisions: issuing a revision marks the revision clouds that carry no
//     revision yet with it; the PDF can show only the clouds of the latest
//     revision.
//   • v346: heights of cameras — a new one starts near the top of its wall, and
//     one button changes the height of all of them.
//   • Black & white sheets (PDF, SVG, PNG, JPG) for monochrome printers, with
//     the coverage bands as an ordered grey ramp.
//  Loads with Drawings, after 57. Old drawings open and count as before:
//  every new setting starts off or at zero.
// ════════════════════════════════════════════════════════════════════════════

// ── v346 · Heights of cameras ───────────────────────────────────────────────
// A camera on or near a wall starts near the top of that wall (0.3 m under it,
// or under the ceiling of the room it hangs in when that is lower), instead of
// 3 m for every wall. A camera that is already on a drawing never moves by
// itself. p.hw marks a height taken from the wall: such a camera, dragged to
// another wall, takes the new wall's height until its height is typed by hand.
// On a pole, on a carport's column and on the roof a camera keeps their own
// rules, and a fisheye (ceiling) keeps its own. Heights count from the floor
// of the drawing, so each floor of a building has its own.
const DW_CAM_DROP = 0.3, DW_CAM_LOWWALL = 2.4;
const _dwCamHN = v => String(dwRound(Number(v) || 0, 2));
function _dwCamWallOk(it){ const K = it && dwKind(it.k), p = (it && it.p) || {}; return !!(K && K.cam && K.cam !== "fish" && !p.pole && !p.cpcol && !p.onRoof); }
// The wall a camera hangs on: {h, top, ceil} in metres, or null when there is
// no scale, no wall within reach, or only a low one (a parapet, a fence).
function dwCamWallH(d, it){
  try{
    const u = dwUpm(d) || 0; if(!(u > 0) || !(d.walls || []).length || typeof dwArchModel !== "function") return null;
    const x = Number(it.x) || 0, y = Number(it.y) || 0, tol = Math.max(0.6 * u, Math.min(1.5 * u, dwSymR(d) * 1.2));
    let best = null;
    dwArchModel(d).recs.forEach(r => {
      const wh = Number(r.w.h) > 0 ? Number(r.w.h) : 3; if(wh < DW_CAM_LOWWALL) return;
      const vx = x - r.w.a[0], vy = y - r.w.a[1], t = vx * r.dir[0] + vy * r.dir[1], s = vx * r.nrm[0] + vy * r.nrm[1];
      const dd = Math.hypot(s > r.L ? s - r.L : s < -r.R ? -r.R - s : 0, t < r.ta ? r.ta - t : t > r.tb ? t - r.tb : 0);
      if(dd > tol) return;
      // in a corner both walls are as near: the higher one carries it
      if(!best || dd < best.dd - 0.15 * u || (dd < best.dd + 0.15 * u && wh > best.wh)) best = {dd, wh, r};
    });
    if(!best) return null;
    let top = best.wh, ceil = false;
    // drawn on the wall itself: the room is on the side it looks at
    const a = (Number(it.a) || 0) * Math.PI / 180, off = best.dd > 0 ? 0 : best.r.T + 0.3 * u;
    const rm = typeof dwRoomOfPt === "function" ? dwRoomOfPt(d, x + Math.cos(a) * off, y + Math.sin(a) * off) : null, rh = rm ? Number(rm.h) : 0;
    if(rh > 0 && rh < top - 0.01){ top = rh; ceil = true; }
    if(top < DW_CAM_LOWWALL) return null;
    return {h:dwRound(Math.max(2.2, Math.round((top - DW_CAM_DROP) * 20) / 20), 2), top:dwRound(top, 2), ceil};
  }catch(e){ console.warn("camera height", e); return null; }
}
const _dwCamHWhy = W => W.ceil ? `under the ${_dwCamHN(W.top)} m ceiling` : `near the top of the ${_dwCamHN(W.top)} m wall`;
// A new camera; the words for the hint, or "".
function dwCamHNew(it, d){
  if(!_dwCamWallOk(it)) return "";
  const W = dwCamWallH(d, it); if(!W) return "";
  it.p.h = W.h; it.p.hw = 1;
  return ` at ${_dwCamHN(W.h)} m, ${_dwCamHWhy(W)}`;
}
// Dragged: one whose height came from a wall takes it from the wall it is on now.
function dwCamHMoved(it, d){
  if(!it || !it.p || !it.p.hw || !_dwCamWallOk(it)) return;
  const W = dwCamWallH(d, it); if(!W || Math.abs(W.h - Number(it.p.h)) < 0.005) return;
  it.p.h = W.h; toast(`${it.tag || "Camera"}: ${_dwCamHN(W.h)} m, ${_dwCamHWhy(W)}`);
}
// Typed by hand: it is theirs from now on. Ticked On the roof: heights count
// from the roof there, so a height taken from the wall under it would be wrong.
function dwCamHSet(f, it, val){
  if(!it || !it.p || !it.p.hw) return;
  if(f === "p.h" || f === "p.pole") delete it.p.hw;
  else if(f === "p.onRoof" && val){ it.p.h = 3; delete it.p.hw; }
}
// A floor copied with walls of another height: its copies follow its walls.
function dwCamHRefit(d){ (d.items || []).forEach(it => { if(it.p && it.p.hw && _dwCamWallOk(it)){ const W = dwCamWallH(d, it); if(W) it.p.h = W.h; } }); }
// The levels shown on this drawing that a camera cannot reach any more, even
// right under it, because it hangs too high above the target.
function dwCamTooHigh(it, d){
  const K = dwKind(it.k); if(!K || !K.cam) return [];
  return dwCovLevels(d).levels.filter(l => !(dwCovDist(it, l.ppm, d).plan > 0) && dwCovDist(it, l.ppm, Object.assign({}, d, {covTh:1e6})).plan > 0);
}
// Where each camera is fixed: what the button changes and what it leaves.
function _dwCamAt(it, d){
  const p = it.p || {};
  if(p.pole && (d.items || []).some(x => x.id === p.pole)) return "pole";
  if(p.cpcol) return "col";
  if(p.onRoof) return "roof";
  return "wall";
}
const DW_CAM_AT = {pole:["on a pole", "on poles"], col:["on a carport column", "on carport columns"], roof:["on the roof", "on the roof"]};
function _dwCamsOf(d){ return (d.items || []).filter(it => { const K = dwKind(it.k); return K && K.cam; }).sort((a, b) => String(a.tag || "").localeCompare(String(b.tag || ""), undefined, {numeric:true})); }
// What the button would do: one row per camera, {it, at, was, h, why, bad}
function dwCamHPlan(d, o){
  return _dwCamsOf(d).map(it => {
    const at = _dwCamAt(it, d), was = dwCamParams(it).h, R = {it, at, was, h:was, why:"", bad:""};
    if(at !== "wall" && !(o.also || {})[at]){ R.why = `${DW_CAM_AT[at][0]}: left as it is`; R.skip = true; return R; }
    if(o.by === "wall"){
      if(at !== "wall"){ R.why = "not on a wall: left as it is"; R.skip = true; return R; }
      if(dwKind(it.k).cam === "fish"){
        const rm = typeof dwRoomOfPt === "function" ? dwRoomOfPt(d, Number(it.x) || 0, Number(it.y) || 0) : null, rh = rm ? Number(rm.h) > 0 ? Number(rm.h) : typeof dw3pCeil === "function" ? dw3pCeil(d, Number(it.x) || 0, Number(it.y) || 0) : 0 : 0;
        if(rh > 0){ R.h = dwRound(rh, 2); R.why = `on the ${_dwCamHN(rh)} m ceiling`; } else { R.why = "no ceiling height here: left as it is"; R.skip = true; }
        return R;
      }
      const W = dwCamWallH(d, it);
      if(W){ R.h = W.h; R.hw = 1; R.why = _dwCamHWhy(W); } else { R.why = "no wall beside it: left as it is"; R.skip = true; }
      return R;
    }
    if(!(o.h > 0)){ R.skip = true; return R; }
    R.h = o.h;
    if(at === "pole"){
      const P = d.items.find(x => x.id === it.p.pole), ph = typeof dwPoGeo === "function" && P.p && P.p.pt ? dwPoGeo(P).ph : Number((P.p || {}).ph) || 3.3;
      if(R.h > ph + 1e-6){ R.h = dwRound(ph, 2); R.why = `the top of ${P.tag || "its pole"}`; }
    } else if(at === "col"){
      const m = /^(.*):(\d+)$/.exec(String(it.p.cpcol)), C = m && d.items.find(x => x.id === m[1]), q = C && typeof dwPkColPts === "function" ? dwPkColPts(C, d)[Number(m[2])] : null;
      if(q && R.h > q.top + 1e-6){ R.h = dwRound(q.top, 2); R.why = `the top of its column`; }
    } else if(at === "wall"){
      const W = dwCamWallH(d, it), rm = !W && typeof dwRoomOfPt === "function" ? dwRoomOfPt(d, Number(it.x) || 0, Number(it.y) || 0) : null, top = W ? W.top : rm ? Number(rm.h) : 0;
      if(top > 0 && R.h > top + 1e-6) R.bad = W && !W.ceil ? `above its ${_dwCamHN(top)} m wall` : `above the ${_dwCamHN(top)} m ceiling`;
    }
    return R;
  });
}
let _dwCamH = null;
window.dwCamHOpen = function(){
  const E = _dwE; if(!E || !E.canEdit) return;
  const d = E.d, L = _dwCamsOf(d); if(!L.length) return toast("There is no camera on this drawing yet");
  const n = {}, at = {}; L.forEach(it => { const a = _dwCamAt(it, d); at[a] = (at[a] || 0) + 1; if(a === "wall"){ const h = _dwCamHN(dwCamParams(it).h); n[h] = (n[h] || 0) + 1; } });
  const most = Object.keys(n).sort((a, b) => n[b] - n[a])[0] || "3";
  _dwCamH = {by:"one", v:most, also:{}, at};
  const tk = Object.keys(DW_CAM_AT).filter(k => at[k]);
  if(!at.wall && tk.length === 1) _dwCamH.also[tk[0]] = true;
  dwSheet(`${dwSheetHead("Height of all cameras", `${L.length} camera${L.length === 1 ? "" : "s"} on this drawing${d.bld ? ` \u00B7 this floor only, from its own floor` : ""}`)}
  <div class="dw-body">
    <div class="dw-tgs col">
      <label class="dw-tg"><input type="radio" name="dwCamHBy" checked onchange="dwCamHBy('one')"><span>One height for all</span></label>
      <div class="dw-camh-n" id="dwCamHOne"><input id="dwCamHV" type="text" inputmode="decimal" value="${_dwEsc(most)}" aria-label="Height in metres" oninput="dwCamHPaint()"><span>m</span></div>
      <label class="dw-tg"><input type="radio" name="dwCamHBy" onchange="dwCamHBy('wall')"><span>Each from its own wall, ${_dwCamHN(DW_CAM_DROP)} m under the top</span></label>
    </div>
    ${tk.length ? `<div class="dw-tgs col" id="dwCamHAlso">${tk.map(k => `<label class="dw-tg"><input type="checkbox" ${_dwCamH.also[k] ? "checked" : ""} onchange="dwCamHAlso('${k}',this.checked)"><span>${at[k] === 1 ? "Also the camera " + DW_CAM_AT[k][0] : `Also the ${at[k]} cameras ${DW_CAM_AT[k][1]}`}</span></label>`).join("")}</div>` : ""}
    <div id="dwCamHWarn"></div>
    <div class="dw-camh" id="dwCamHList"></div>
    <div class="dw-note">Only the height changes: resolution, field of view, direction and names stay as they are.</div>
  </div>
  <div class="dw-ft"><button class="btn btn-secondary" onclick="dwSheetClose()">Cancel</button><button class="btn btn-primary" id="dwCamHGo" onclick="dwCamHRun()">Set the height</button></div>`, {wide:true});
  dwCamHPaint();
};
window.dwCamHBy = function(v){ if(!_dwCamH) return; _dwCamH.by = v; const o = document.getElementById("dwCamHOne"), a = document.getElementById("dwCamHAlso"); if(o) o.style.display = v === "one" ? "" : "none"; if(a) a.style.display = v === "one" ? "" : "none"; dwCamHPaint(); };
window.dwCamHAlso = function(k, on){ if(!_dwCamH) return; _dwCamH.also[k] = !!on; dwCamHPaint(); };
function _dwCamHNow(){
  const S = _dwCamH, i = document.getElementById("dwCamHV"); if(i) S.v = i.value;
  const m = /^\s*(\d+(?:\.\d+)?|\.\d+)\s*m?\s*$/i.exec(_digitsAscii(String(S.v || "")).replace(/[\u066B,]/g, ".")), h = m ? Number(m[1]) : 0;
  return {by:S.by, also:S.also, h:h > 0 && h <= 100 ? dwRound(h, 2) : 0};
}
window.dwCamHPaint = function(){
  const E = _dwE, el = document.getElementById("dwCamHList"); if(!E || !_dwCamH || !el) return;
  const d = E.d, o = _dwCamHNow(), L = dwCamHPlan(d, o), ch = L.filter(r => !r.skip && Math.abs(r.h - r.was) > 0.004);
  el.innerHTML = L.map(r => { const go = !r.skip && Math.abs(r.h - r.was) > 0.004;
    return `<div class="${go ? "on" : ""}"><b>${_dwEsc(r.it.tag || dwKind(r.it.k).lb)}</b><span>${go ? `${_dwCamHN(r.was)} \u2192 <b>${_dwCamHN(r.h)} m</b>` : `${_dwCamHN(r.was)} m`}</span><em class="${r.bad ? "bad" : ""}">${_dwEsc(r.bad || r.why)}</em></div>`; }).join("");
  // what the new heights cost: levels a camera cannot reach any more
  const lost = new Map(); let nl = 0;
  ch.forEach(r => { const t = Object.assign({}, r.it, {p:Object.assign({}, r.it.p, {h:r.h})}), was = new Set(dwCamTooHigh(r.it, d).map(l => l.k)), f = dwUpm(d) ? dwCamTooHigh(t, d).filter(l => !was.has(l.k)) : []; if(f.length) nl++; f.forEach(l => lost.set(l.k, l)); });
  const bad = ch.filter(r => r.bad).length, W = [];
  if(o.by === "one" && !o.h) W.push("Type a height in metres, up to 100.");
  if(bad) W.push(`${bad} camera${bad === 1 ? " would be" : "s would be"} above the wall or the ceiling where ${bad === 1 ? "it hangs" : "they hang"}.`);
  if(nl) W.push(`So high, ${nl} camera${nl === 1 ? "" : "s"} can no longer reach ${[...lost.values()].map(l => `${_dwEsc(l.lb)} (${l.ppm} px/m)`).join(", ")}, even right below. More pixels or a narrower field of view gets it back.`);
  document.getElementById("dwCamHWarn").innerHTML = W.map(x => `<div class="dw-warn">${x}</div>`).join("");
  const b = document.getElementById("dwCamHGo"); b.disabled = !ch.length; b.textContent = ch.length ? `Set ${ch.length} camera${ch.length === 1 ? "" : "s"}` : "Nothing to change";
};
window.dwCamHRun = function(){
  const E = _dwE; if(!E || !E.canEdit || !_dwCamH) return;
  const o = _dwCamHNow(), ch = dwCamHPlan(E.d, o).filter(r => !r.skip && Math.abs(r.h - r.was) > 0.004); if(!ch.length) return;
  dwEdBegin();
  ch.forEach(r => { r.it.p = r.it.p || {}; r.it.p.h = r.h; if(r.hw) r.it.p.hw = 1; else delete r.it.p.hw; });
  _dwCamH = null; dwSheetClose(); dwEdChanged(); dwEdPanel();
  toast(`${ch.length} camera${ch.length === 1 ? "" : "s"} ${o.by === "wall" ? "set from their walls" : `set to ${_dwCamHN(o.h)} m`} \u2014 \u21B6 takes it back`, 5000);
};
// One camera to the top of its wall, from its panel.
window.dwCamHToWall = function(){
  const E = _dwE, it = _dwSelObj(); if(!E || !E.canEdit || !it || !_dwCamWallOk(it)) return;
  const W = dwCamWallH(E.d, it); if(!W) return;
  dwEdBegin(); it.p = it.p || {}; it.p.h = W.h; it.p.hw = 1; dwEdChanged(); dwEdPanel();
};
if(typeof dwCamHTML === "function"){
  const _dwHCam = dwCamHTML;
  dwCamHTML = function(it){
    const base = _dwHCam(it);
    try{
      const E = _dwE, d = E.d, p = it.p || {}, C = dwCamParams(it), W = _dwCamWallOk(it) ? dwCamWallH(d, it) : null, n = _dwCamsOf(d).length;
      const over = W && C.h > W.top + 1e-6, lost = dwUpm(d) ? dwCamTooHigh(it, d) : [], bt = [];
      if(E.canEdit && W && Math.abs(W.h - C.h) > 0.004) bt.push(`<button type="button" class="btn btn-sm btn-secondary" onclick="dwCamHToWall()">\u21A5 To the top of its wall, ${_dwCamHN(W.h)} m</button>`);
      if(E.canEdit && n > 1) bt.push(`<button type="button" class="btn btn-sm btn-secondary" onclick="dwCamHOpen()">\u2195 Height of all ${n} cameras</button>`);
      const note = W && Math.abs(W.h - C.h) <= 0.004 ? `<div class="dw-note">Mount height: ${_dwCamHWhy(W)}.</div>` : "";
      const w1 = over ? `<div class="dw-warn">At ${_dwCamHN(C.h)} m it is above ${W.ceil ? `the ${_dwCamHN(W.top)} m ceiling of its room` : `its ${_dwCamHN(W.top)} m wall`}.</div>` : "";
      const w2 = lost.length ? `<div class="dw-warn">Too high for ${lost.map(l => `${_dwEsc(l.lb)} (${l.ppm} px/m)`).join(", ")}, even right below it: it hangs ${_dwCamHN(C.h + (typeof dwOnRoofZ === "function" ? dwOnRoofZ(it, d) || 0 : 0) - (Number(d.covTh) >= 0 ? Number(d.covTh) : 1.6))} m above the target. More pixels, a narrower field of view or a lower height gets it back.</div>` : "";
      if(!note && !w1 && !w2 && !bt.length) return base;
      return base + `<div class="dw-camh-p">${note}${w1}${w2}${bt.length ? `<div class="dw-acts">${bt.join("")}</div>` : ""}</div>`;
    }catch(e){ console.warn("camera height panel", e); return base; }
  };
}
Object.assign(window, {dwCamWallH, dwCamHNew, dwCamHMoved, dwCamHSet, dwCamHRefit, dwCamTooHigh, dwCamHPlan});

// ── DORI at a target ────────────────────────────────────────────────────────
// Typical active widths of the usual sensor formats (mm). A datasheet's own
// horizontal field of view always wins: the lens button only fills it in.
const DW_SENSORS = [["1/4\"", 3.6], ["1/3\"", 4.8], ["1/2.9\"", 5.1], ["1/2.8\"", 5.6], ["1/2.7\"", 5.9], ["1/2.5\"", 5.8],
  ["1/2\"", 6.4], ["1/1.8\"", 7.2], ["2/3\"", 8.8], ["1/1.2\"", 11.1], ["1\"", 12.8]];
function dwSensorW(p){ const s = DW_SENSORS.find(x => x[0] === (p && p.snr)); return s ? s[1] : (Number(p && p.snrW) > 0 ? Number(p.snrW) : 0); }
// HFOV = 2·atan(sensor width / (2·focal length))
function dwLensFov(f, w){ f = Number(f); w = Number(w); return f > 0 && w > 0 ? 2 * Math.atan(w / (2 * f)) * 180 / Math.PI : 0; }
// Every level of the drawing's standard, not only the bands shown.
function dwDoriLevels(d){ const std = DW_COV_STD[(d && d.covStd) || "iec2025"] || DW_COV_STD.iec2025; return std.levels.slice().sort((a, b) => a.ppm - b.ppm); }
// Pixel density on a target `D` metres away on plan, at the drawing's target height.
function dwDoriAt(it, d, D){
  const C = dwCamParams(it), th = Number(d && d.covTh) >= 0 ? Number(d.covTh) : 1.6;
  const rz = d && typeof dwOnRoofZ === "function" ? dwOnRoofZ(it, d) : 0;
  const dh = Math.max(0, C.h + rz - th), slant = Math.hypot(Math.max(0, Number(D) || 0), dh);
  if(!(slant > 0)) return null;
  const ppm = C.type === "fish" ? C.circ / (Math.PI * slant) : C.hpx / (slant * dwFovW(C.hfov));
  const L = dwDoriLevels(d);
  let lvl = null; L.forEach(l => { if(ppm >= l.ppm) lvl = l; });
  return {ppm, slant, lvl, beyond:C.rng > 0 && D > C.rng};
}
// The check of one camera: null when no target distance is set.
function dwDoriCheck(it, d){
  const K = dwKind(it.k), p = it.p || {};
  if(!K || !K.cam || !(Number(p.tgtD) > 0)) return null;
  const R = dwDoriAt(it, d, Number(p.tgtD)); if(!R) return null;
  const L = dwDoriLevels(d), req = L.find(l => l.k === p.req) || null;
  const ok = req ? R.ppm >= req.ppm && !R.beyond : null;
  return Object.assign(R, {D:Number(p.tgtD), req, ok});
}
function dwDoriText(R){
  if(!R) return "";
  return `${Math.round(R.ppm)} px/m — ${R.lvl ? R.lvl.lb : "below " + dwDoriLevels(_dwE ? _dwE.d : null)[0].lb}`
    + (R.req ? (R.ok ? ` · meets ${R.req.lb}` : ` · does NOT meet ${R.req.lb} (${R.req.ppm} px/m)`) : "")
    + (R.beyond ? " · beyond the camera's maximum distance" : "");
}
// Panel: added under the camera's own fields.
if(typeof dwCamHTML === "function"){
  const _dwDgCam = dwCamHTML;
  dwCamHTML = function(it){
    const base = _dwDgCam(it);
    try{
      const E = _dwE, d = E.d, K = dwKind(it.k), p = it.p || {}, u = dwUpm(d);
      const L = dwDoriLevels(d), w = dwSensorW(p), fov = dwLensFov(p.lens, w);
      const R = dwDoriCheck(it, d);
      const lens = K.cam === "fish" ? "" : `${_dwFld("Lens focal length (mm)", _dwInp("p.lens", p.lens, "number", `placeholder="e.g. 4"`))}
        ${_dwFld("Sensor", _dwSel("p.snr", p.snr || "", [["", "—"]].concat(DW_SENSORS.map(s => [s[0], `${s[0]} · about ${s[1]} mm wide`])), true))}`;
      const fovBtn = fov && E.canEdit && Math.abs(fov - (Number(p.fov) || 0)) > 0.05
        ? `<button type="button" class="btn btn-sm btn-secondary" onclick="dwDoriLensSet()">Set the field of view to ${dwRound(fov, 1)}° from the lens</button>` : "";
      const res = R ? `<div class="dw-dori ${R.ok === false ? "bad" : R.ok ? "ok" : ""}"><i style="background:${R.lvl ? R.lvl.c : "#9E9E9E"}"></i><span>At ${dwRound(R.D, 1)} m: ${_dwEsc(dwDoriText(R))}</span></div>`
        : `<div class="dw-note">Give a target distance to check the pixel density there${u ? "" : " (no scale is needed for this check)"}.</div>`;
      return base + `<div class="dw-sec"><div class="dw-sh">DORI check at the target</div><div class="dw-grid2">
        ${lens}
        ${_dwFld("Target distance (m)", _dwInp("p.tgtD", p.tgtD, "number", `placeholder="on plan, from the camera"`))}
        ${_dwFld("Required level", _dwSel("p.req", p.req || "", [["", "— no requirement"]].concat(L.map(l => [l.k, `${l.lb} (${l.ppm} px/m)`])), true))}</div>
        ${fovBtn}${res}
        <div class="dw-note">Pixel density = horizontal pixels ÷ width of the scene at the target; the target is at the drawing's target height. ${_dwEsc((DW_COV_STD[d.covStd] || DW_COV_STD.iec2025).lb)}.</div></div>`;
    }catch(e){ console.warn("DORI panel", e); return base; }
  };
}
window.dwDoriLensSet = function(){
  const it = _dwSelObj(); if(!it) return;
  const p = it.p || {}, fov = dwLensFov(p.lens, dwSensorW(p));
  if(!fov) return toast("Give the lens focal length and the sensor first");
  dwSetP("p.fov", String(Math.round(fov * 10) / 10), 1, 1);
};
// A darker shade of a level's colour, readable as a thin line on white.
function dwDgDark(hex){ const n = parseInt(String(hex || "#777777").replace("#", ""), 16) || 0; return "#" + [n >> 16, (n >> 8) & 255, n & 255].map(v => Math.round(v * 0.62).toString(16).padStart(2, "0")).join(""); }
// Plan: the target as a small cross in the camera's direction, coloured by
// the level it reaches (red when it fails the requirement).
if(typeof dwCovPrims === "function"){
  const _dwDgCov = dwCovPrims;
  dwCovPrims = function(it, d){
    const out = _dwDgCov(it, d);
    try{
      const R = dwDoriCheck(it, d), u = dwUpm(d);
      if(!R || !u) return out;
      const c = dwItemCenter(it, d), a = (Number(it.a) || 0) * Math.PI / 180, r = R.D * u;
      const x = c[0] + r * Math.cos(a), y = c[1] + r * Math.sin(a), s = dwTxtH(d) * 1.1;
      const col = R.ok === false ? "#D50000" : R.lvl ? dwDgDark(R.lvl.c) : "#616161";
      const ring = []; for(let k = 0; k <= 16; k++){ const t = k / 16 * 2 * Math.PI; ring.push(x + s * Math.cos(t), y + s * Math.sin(t)); }
      out.push({t:"p", pts:ring, z:true, st:col, fi:"#FFFFFF", op:1, lw:0.3});
      out.push({t:"p", pts:[x - s * 1.6, y, x + s * 1.6, y], z:false, st:col, lw:0.3});
      out.push({t:"p", pts:[x, y - s * 1.6, x, y + s * 1.6], z:false, st:col, lw:0.3});
      const lb = `${it.tag ? it.tag + " " : ""}${Math.round(R.ppm)} px/m ${R.lvl ? R.lvl.lb : ""}${R.req ? (R.ok ? " pass" : " FAIL") : ""}`;
      out.push({t:"x", s:lb, x:x + s * 1.9, y:y, h:dwTxtH(d) * 0.75, r:0, al:"l", va:"m", co:col, b:R.ok === false, halo:true});
    }catch(e){ console.warn("DORI target", e); }
    return out;
  };
}
// Rows for the PDF sheet and Excel.
function dwDoriRows(d){
  const cams = (d.items || []).filter(it => dwKind(it.k) && dwKind(it.k).cam && Number((it.p || {}).tgtD) > 0)
    .sort((a, b) => String(a.tag || "").localeCompare(String(b.tag || ""), undefined, {numeric:true}));
  const rows = cams.length ? [{hd:["CAMERA", "TYPE", "PIXELS", "HFOV", "HEIGHT", "TARGET", "PX/M", "LEVEL REACHED", "REQUIRED", "RESULT"]}] : [];
  const data = [];
  cams.forEach(it => {
    const C = dwCamParams(it), R = dwDoriCheck(it, d); if(!R) return;
    const r = [it.tag || "", dwKind(it.k).lb, C.type === "fish" ? C.circ + " (circle)" : String(C.hpx), C.type === "fish" ? "360°" : dwRound(C.hfov, 1) + "°",
      dwRound(C.h, 2) + " m", dwRound(R.D, 1) + " m", String(Math.round(R.ppm)), R.lvl ? R.lvl.lb : "below " + dwDoriLevels(d)[0].lb,
      R.req ? `${R.req.lb} ${R.req.ppm}` : "—", R.req ? (R.ok ? "Pass" : "FAIL") + (R.beyond ? " (beyond max. distance)" : "") : (R.beyond ? "Beyond max. distance" : "—")];
    rows.push(r); data.push({it, R, r});
  });
  return {w:[0.09, 0.14, 0.08, 0.06, 0.07, 0.07, 0.07, 0.14, 0.13, 0.15], rows, data};
}
if(typeof DW_MEP_SHEETS !== "undefined"){
  DW_MEP_SHEETS.dori = {lb:"Camera DORI check", table:true, ck:"Camera DORI check"};
  if(typeof dwMepSheetPages === "function"){
    const _dwDgPages = dwMepSheetPages;
    dwMepSheetPages = function(d, kind, per){ return kind === "dori" ? dwMepChunks(dwDoriRows(d).rows, per) : _dwDgPages(d, kind, per); };
  }
  if(typeof dwMepPaint === "function"){
    const _dwDgPaint = dwMepPaint;
    dwMepPaint = function(P, d, kind, chunk, A, f){ return kind === "dori" ? dwMepTable(P, dwDoriRows(d).w, chunk, A, f) : _dwDgPaint(P, d, kind, chunk, A, f); };
  }
}

// ── Cable lengths: end allowance and vertical rise ─────────────────────────
// Height of a device above the floor (m), to work out the rise from the cable
// route. A camera has its mount height; otherwise the usual height of that kind
// of device. Ceiling devices sit at the route.
// v342: "p.mh" is the height in mm of a device given its own size (34), so a
// 1900 mm UPS counted as 1900 m up. It is the top of the unit, in metres now.
const DW_DG_H_LOW = /^(acs_reader|acs_bio|acs_rex|acs_bg|acs_icom|fa_mcp|ids_kp|ids_panic|net_tel)$/;
const DW_DG_H_PANEL = /^(acs_ctrl|fa_panel|ids_panel|pa_amp|nvr|net_sw|net_cab|net_odf|net_ups|mon)$/;
function dwDgEndH(it, d){
  const p = it.p || {}, K = dwKind(it.k) || {}, rH = dwDgRouteH(d);
  if(p.sz === "c" && Number(p.mh) > 0) return Math.min(rH, Number(p.mh) / 1000);
  if(K.cam) return dwCamParams(it).h + (typeof dwOnRoofZ === "function" ? dwOnRoofZ(it, d) : 0);
  if(K.rack) return 2.0;
  if(K.door || DW_DG_H_LOW.test(it.k)) return 1.2;
  if(DW_DG_H_PANEL.test(it.k)) return 1.5;
  if(it.k === "net_dp") return 0.3;
  return rH;
}
function dwDgRouteH(d){ const h = Number(d && d.routeH); return h > 0 ? h : 3; }
// v375: how high the route of a cable is at one of its ends: as the run it lies in there when that run has a place of its own, else the route height of the drawing
function dwDgRouteAt(c, d, x, y){
  if(c.lv === "uf") return 0; const L = (c.tr || []).map(id => (d.trays || []).find(t => t.id === id)).filter(t => t && (t.pts || []).length >= 4); if(!L.some(t => t.lv)) return dwDgRouteH(d);
  let b = null; L.forEach(t => { const e = _dwmPolyD(x, y, t.pts); if(!b || e < b.e) b = {e, t}; }); return b.t.lv === "uf" ? 0 : b.t.lv === "wl" ? dwTrayZ(b.t) : dwDgRouteH(d);
}
function dwDgEndA(d){ const v = Number(d && d.endA); return v > 0 ? v : 0; }
// v342: every cable drawn starts with 3 m of vertical runs, and that counted as "typed on
// the cable", so the rise was never worked out. Only a length somebody typed (c.vt, or any
// other than those 3 m) wins over it.
// v347: a 0 somebody typed is a length too (a cable that stays at one height)
function dwDgAutoV(c){ if(c && c.vt && c.vert != null) return false; const v = Number(c && c.vert) || 0; return !(v > 0) || v === 3; }
if(typeof dwCableLen === "function"){
  const _dwDgLen = dwCableLen;
  dwCableLen = function(c, d){
    const L = _dwDgLen(c, d);
    try{
      if(!d || !c || L.byHand || (DW_CABLES[c.t] || {}).pipe) return L;
      const ends = [c.from, c.to].map(id => (d.items || []).find(x => x.id === id)).filter(Boolean);
      let add = 0;
      if(d.autoRise && dwDgAutoV(c) && ends.length){
        // v370: under the raised floor the route is at the floor: from there up to a rack, not down from 3 m to a floor box
        // v375: in a run on a wall or under the floor, from the height of that run; and between two runs at different heights
        const uf = c.lv === "uf", rH = dwDgRouteH(d), p = c.pts || [], n = p.length, lv = [dwDgRouteAt(c, d, p[0], p[1]), dwDgRouteAt(c, d, p[n - 2], p[n - 1])], up = it => { const h = dwDgEndH(it, d); return h >= rH && !(dwKind(it.k) || {}).cam ? (uf || typeof DW3_CEIL === "undefined" || !DW3_CEIL.has(it.k) ? 0 : h) : h; };
        const rise = ends.reduce((s, it) => { const z = lv[it.id === c.from ? 0 : 1]; return s + (z === 0 ? up(it) : Math.abs(z - dwDgEndH(it, d))); }, 0) + Math.abs(lv[0] - lv[1]), v0 = L.vert;
        L.vert = 0;
        if(rise > 0){ L.rise = Math.round(rise * 100) / 100; L.vert = L.rise; }
        if(L.vert !== v0) L.total = (L.plan + L.vert) * (1 + L.slack / 100);
      }
      const ea = dwDgEndA(d);
      if(ea > 0 && ends.length){ L.ends = Math.round(ea * ends.length * 100) / 100; add += L.ends; }
      if(L.rise || L.ends) L.total = (L.plan + L.vert + add) * (1 + L.slack / 100);
    }catch(e){ console.warn("cable allowance", e); }
    return L;
  };
}
// The cable panel says what the length includes.
if(typeof dwPropsCableHTML === "function"){
  const _dwDgCabP = dwPropsCableHTML;
  dwPropsCableHTML = function(c){
    // v342: with the automatic rise the box is empty until a length is typed there
    const auto = _dwE.d.autoRise && dwDgAutoV(c) && Number(c.vert) > 0 && [c.from, c.to].some(id => _dwE.d.items.some(x => x.id === id));
    let h = _dwDgCabP(auto ? Object.assign({}, c, {vert:null}) : c);
    try{
      const L = dwCableLen(c, _dwE.d), bits = [];
      if(L.rise) bits.push(`vertical rise ${dwFmtLen(L.rise)} m (route ${c.lv === "uf" ? "under the raised floor" : (c.tr || []).some(id => (_dwE.d.trays || []).some(t => t.id === id && (t.lv || t.t === "trench"))) ? "at the height of its runs" : `at ${dwRound(dwDgRouteH(_dwE.d), 2)} m`} to each device)`);
      if(L.ends) bits.push(`end allowance ${dwFmtLen(L.ends)} m`);
      if(L.ok && bits.length) h = h.replace(`<div class="dw-note">Drag a point`, `<div class="dw-note">To order includes ${bits.join(" and ")} — set in Drawing settings.</div><div class="dw-note">Drag a point`);
    }catch(e){}
    return h;
  };
}
// Drawing settings: the cable allowances, after the building's settings.
if(typeof dwArchSettingsHTML === "function"){
  const _dwDgSetH = dwArchSettingsHTML;
  dwArchSettingsHTML = function(d){
    return _dwDgSetH(d) + `<div class="dw-sh" style="margin-top:12px">Cable lengths</div>
      <div class="dw-2"><div><label class="dw-lbl">Allowance at each connected end (m)</label><input id="dwSEndA" type="number" step="0.1" min="0" value="${dwDgEndA(d) || ""}" placeholder="0 — e.g. 1 for termination and service loop"></div>
        <div><label class="dw-lbl">Cable route height (m)</label><input id="dwSRouteH" type="number" step="0.1" min="0" value="${dwDgRouteH(d)}"></div></div>
      <label class="dw-tg"><input type="checkbox" id="dwSRise" ${d.autoRise ? "checked" : ""}><span>Add the vertical rise from the route to each device<em>cameras use their mount height, other devices the usual height of their kind (readers 1.2 m, panels 1.5 m, racks 2 m, data points 0.3 m, ceiling devices at the route). A vertical length typed on a cable wins.</em></span></label>`;
  };
}
if(typeof dwArchSettingsApply === "function"){
  const _dwDgSetA = dwArchSettingsApply;
  dwArchSettingsApply = function(d){
    _dwDgSetA(d);
    const v = id => { const el = document.getElementById(id); return el ? el : null; };
    const ea = v("dwSEndA"), rh = v("dwSRouteH"), ar = v("dwSRise");
    if(ea){ const n = parseFloat(String(ea.value).replace(",", ".")); if(isFinite(n) && n > 0) d.endA = Math.min(50, n); else delete d.endA; }
    if(rh){ const n = parseFloat(String(rh.value).replace(",", ".")); if(isFinite(n) && n > 0) d.routeH = Math.min(100, n); else delete d.routeH; }
    if(ar){ if(ar.checked) d.autoRise = true; else delete d.autoRise; }
  };
}

// ── Revisions and their clouds ──────────────────────────────────────────────
// A cloud with no revision of its own belongs to the revision about to be
// issued: issuing it writes the letter on those clouds (dwRevIssue, 28).
function dwRclOpen(d){ return (d.zones || []).filter(z => z.t === "rcl" && !String(z.lb || "").trim()); }
function dwRclRev(z, d){ return String(z.lb || "").trim() || String(d.rev || ""); }
if(typeof dwZonePrims === "function"){
  const _dwDgZone = dwZonePrims;
  dwZonePrims = function(z, d){
    if(window._dwRclLast && z && z.t === "rcl" && d && dwRclRev(z, d) !== String(d.rev || "")) return [];
    return _dwDgZone(z, d);
  };
}

// ── Black & white sheets ────────────────────────────────────────────────────
// Colours become greys of the same lightness; lines and text are kept dark
// enough to print; coverage bands become an ordered grey ramp, lighter far
// away and darker close in, so their order still reads without colour.
function dwBwGrey(hex, kind){
  const m = /^#?([0-9a-f]{6})$/i.exec(String(hex || "").trim()); if(!m) return hex;
  const n = parseInt(m[1], 16), lin = v => { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
  const Y = 0.2126 * lin(n >> 16) + 0.7152 * lin((n >> 8) & 255) + 0.0722 * lin(n & 255);
  let g = Y <= 0.0031308 ? 12.92 * Y : 1.055 * Math.pow(Y, 1 / 2.4) - 0.055;
  // lines and text: dark enough to print. v342: white stays white — it is the lettering
  // on a filled symbol (FACP, MDB, UPS…) or the gap round a text, and came out dark on dark
  if(kind === "ink") g = g > 0.93 ? g : Math.min(g, 0.3);
  const v = Math.round(Math.max(0, Math.min(1, g)) * 255).toString(16).padStart(2, "0");
  return "#" + v + v + v;
}
function _dwBwWrap(C){
  if(!C || !C.prototype || C.prototype._dwBw) return;
  const st = C.prototype.style, tx = C.prototype.text;
  C.prototype.style = function(o){
    if(window._dwBW && o){ o = Object.assign({}, o); if(o.stroke) o.stroke = dwBwGrey(o.stroke, "ink"); if(o.fill) o.fill = dwBwGrey(o.fill, "fill"); }
    return st.call(this, o);
  };
  C.prototype.text = function(s, x, y, o){
    if(window._dwBW && o && o.color){ o = Object.assign({}, o, {color:dwBwGrey(o.color, "ink")}); }
    return tx.call(this, s, x, y, o);
  };
  C.prototype._dwBw = true;
}
if(typeof DwPdf !== "undefined") _dwBwWrap(DwPdf);
if(typeof DwSvg !== "undefined") _dwBwWrap(DwSvg);
if(typeof dwCovPrims === "function"){
  const _dwBwCov = dwCovPrims;
  dwCovPrims = function(it, d){
    const out = _dwBwCov(it, d);
    if(!window._dwBW) return out;
    const bands = out.filter(P => P.t === "m"), n = bands.length;
    bands.forEach((P, i) => { P.fi = dwBwRamp(i, n); P.op = 0.22; P.st = "#666666"; });
    return out;
  };
}
// The legend's coverage swatches follow the same grey ramp as the bands.
function dwBwRamp(i, n){ const g = Math.round(225 - (n > 1 ? 120 * i / (n - 1) : 60)).toString(16).padStart(2, "0"); return "#" + g + g + g; }
if(typeof dwLegendRows === "function"){
  const _dwBwLeg = dwLegendRows;
  dwLegendRows = function(d, opt){
    const rows = _dwBwLeg(d, opt);
    if(!window._dwBW) return rows;
    const cov = rows.filter(r => r.t === "cov" && !r.solid);
    cov.forEach((r, i) => { r.c = dwBwRamp(i, cov.length); });
    return rows;
  };
}
// Export: the two options, and the flags set only while a sheet is built.
if(typeof dwExportOpts === "function"){
  const _dwDgOpts = dwExportOpts;
  dwExportOpts = function(){
    let h = _dwDgOpts();
    try{
      const X = window._dwEx, d = _dwE.d;
      if(["pdf", "svg", "png", "jpg"].indexOf(X.f) < 0) return h;
      const ck = (k, lb, note) => `<label class="dw-tg"><input type="checkbox" ${X[k] ? "checked" : ""} onchange="window._dwEx.${k}=this.checked"><span>${lb}${note ? `<em>${note}</em>` : ""}</span></label>`;
      const clouds = (d.zones || []).filter(z => z.t === "rcl");
      const older = clouds.filter(z => dwRclRev(z, d) !== String(d.rev || "")).length;
      h += `<div class="dw-tgs">${ck("bw", "Black & white", "for monochrome printers")}${older ? ck("rclLast", "Only the clouds of the latest revision", `Rev ${_dwEsc(d.rev || "0")} — hides ${older} older`) : ""}</div>`;
    }catch(e){}
    return h;
  };
}
if(typeof dwBuildExport === "function"){
  const _dwDgBuild = dwBuildExport;
  dwBuildExport = async function(d, bg, X){
    const sheet = X && ["pdf", "svg", "png", "jpg"].indexOf(X.f) >= 0;
    window._dwBW = !!(sheet && X.bw); window._dwRclLast = !!(sheet && X.rclLast);
    try{ return await _dwDgBuild(d, bg, X); }
    finally{ window._dwBW = false; window._dwRclLast = false; }
  };
}

// ── v342: the figures in the panel follow what is typed ─────────────────────
// A number typed in the panel (room height, load, slack, target distance…) was
// kept, but the results under it still showed the old value until the item was
// opened again. The panel is brought up to date piece by piece, not built again,
// so the box tapped next keeps its cursor and the keyboard stays up.
function _dwDgSync(a, b){                                   // a: on the screen, b: how it should read now
  if(a.nodeType !== b.nodeType || a.nodeName !== b.nodeName){ a.replaceWith(b); return; }
  if(a.nodeType !== 1){ if(a.nodeValue !== b.nodeValue) a.nodeValue = b.nodeValue; return; }
  if(a === document.activeElement || (a.nodeName === "IMG" && a.getAttribute("data-fid") === b.getAttribute("data-fid"))) return;
  Array.from(b.attributes).forEach(t => { if(a.getAttribute(t.name) !== t.value) a.setAttribute(t.name, t.value); });
  Array.from(a.attributes).forEach(t => { if(!b.hasAttribute(t.name) && !(a.nodeName === "DETAILS" && t.name === "open")) a.removeAttribute(t.name); });
  const A = Array.from(a.childNodes), B = Array.from(b.childNodes), same = (x, y) => x.nodeName === y.nodeName && x.className === y.className;
  let i = 0, j = 0;                                         // how many match from the start and from the end
  if(A.length === B.length) i = A.length;
  else {
    while(i < A.length && i < B.length && same(A[i], B[i])) i++;
    while(j < A.length - i && j < B.length - i && same(A[A.length - 1 - j], B[B.length - 1 - j])) j++;
  }
  for(let k = 0; k < i; k++) _dwDgSync(A[k], B[k]);
  const at = j ? A[A.length - j] : null;
  A.slice(i, A.length - j).forEach(x => x.remove());
  B.slice(i, B.length - j).forEach(x => a.insertBefore(x, at));
  for(let k = 1; k <= j; k++) _dwDgSync(A[A.length - k], B[B.length - k]);
  if(a.nodeName === "INPUT" && a.type === "checkbox"){ if(a.checked !== b.checked) a.checked = b.checked; }
  else if(/^(INPUT|SELECT|TEXTAREA)$/.test(a.nodeName) && a.type !== "file" && a.value !== b.value) a.value = b.value;
}
function dwPanelFresh(id){
  const E = _dwE; if(!E || !E.els || !E.els.panel || E.tb === "cad" || E.mode !== "select" || !E.sel || E.sel.id !== id || !_dwSelObj()) return;
  const t = document.createElement("div");
  t.innerHTML = dwPropsHTML();
  const el = E.els.panel, y = el.scrollTop;
  if(!el.childNodes.length) return dwEdPanel();
  const w = el.cloneNode(false); while(t.firstChild) w.appendChild(t.firstChild);
  _dwDgSync(el, w);
  if(el.scrollTop !== y) el.scrollTop = y;
  if(el.querySelector("img[data-fid]:not([src])") && typeof dwEdPanelAfter === "function") dwEdPanelAfter();
}
if(typeof window.dwSetP === "function"){
  const _dwDgSetP = window.dwSetP;
  window.dwSetP = function(f, v, kind, rerender){
    const r = _dwDgSetP(f, v, kind, rerender), id = _dwE && _dwE.sel && _dwE.sel.id;
    if(!rerender && f !== "tag" && id) setTimeout(() => dwPanelFresh(id), 0);
    return r;
  };
}

// Answers when this file has loaded.
function _dwDesignReady(){ return true; }
Object.assign(window, {DW_SENSORS, dwSensorW, dwLensFov, dwDoriLevels, dwDoriAt, dwDoriCheck, dwDoriText, dwDoriRows,
  dwDgDark, dwDgAutoV, dwDgEndH, dwDgRouteH, dwDgEndA, dwRclOpen, dwRclRev, dwBwGrey, dwBwRamp, dwPanelFresh, _dwDesignReady});
