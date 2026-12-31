// ════════════════════════════════════════════════════════════════════════════
//  v377 · THE RAISED FLOOR BY REQUEST, AND ITS ORDER LIST
//  · Each way onto it, steps or a ramp, has its own window: length or slope,
//    width, landing, risers and treads, handrails or none, material and surface,
//    with its picture from the side and from above, to scale.
//  · A gas cylinder, a cooling unit, a UPS or a rack stands on the panels, on a
//    steel stand from the slab, or on the slab with the floor cut out round it.
//  · The order list: every panel, pedestal, strip, step, ramp, stand and accessory
//    of a raised floor with its quantity, in the app, as a PDF on A4 with a picture
//    of each way for the workshop, and as an Excel file. The bill of quantities
//    counts the same.
//  Fields, on the area: z.af.wy (see 137) and
//    z.af.ac {sp: spare panels %, pp: spare pedestals %, br: cable cut-outs with
//             brushes, li: panel lifters, gl: adhesive in g a pedestal, an: floor
//             anchors a pedestal, be: an earth clamp at every n-th pedestal each
//             way, es: a strip against the walls 1, sk: a skirting 1}
//  None of them is chosen by itself: a figure nobody stated is not ordered.
// ════════════════════════════════════════════════════════════════════════════

// ── A way onto it, as a picture ─────────────────────────────────────────────
// From the side and, under it, from above, in mm: x runs from where one sets out, y from the slab. o: {th: the height of its letters, dw: how wide its door is, in metres}. Answers {P: what to draw, b: [x0, y0, x1, y1]}
const _roX0 = th => Math.max(260, th * 2.2); const _roX1 = th => Math.max(650, th * 4.4);
function dwAfWayPic(q, z, o){
  if(q.sg) return _rpPic(q, z, o); if(q.fx) q = Object.assign({}, q, {out:true});      // v378: a way in parts (142); one placed by hand begins at no door
  const th = o && o.th || 100, O = dwAfO(z), H = q.h * 1000, B = q.b * 1000, R = H - B, ld = q.ld * 1000, run = q.run * 1000, e = ld + run, w = q.w * 1000, st = q.k === "steps", pt = Math.min(H * 0.4, O.th || 36), P = [], INK = "#1A1A2E", LN = "#455A64", FL = "#CBD3D9";
  const mt = DW_AF_MT[q.mt], fin = z.af && z.af.fc || (DW_AF_FIN[O.fin] || DW_AF_FIN.hpl)[1], me = !!(mt && mt[1]), body = dwHexMix(me ? mt[1] : q.mt === "ow" || q.sf === "fl" ? fin : "#AEB7BE", 0.42), on = q.rs.some(Boolean), x0 = -_roX0(th), x1 = e + _roX1(th), ys = -Math.max(70, th * 0.7), yt = Math.max(H + th * 1.5, on ? H + 900 + th * 0.5 : 0);
  const poly = (pts, fi, sc, lw) => P.push({t:"p", pts, z:true, fi, st:sc || null, lw:lw || 0.2, op:1}), rect = (a, b, c, d, fi, sc, lw) => poly([a, b, c, b, c, d, a, d], fi, sc, lw), path = (pts, sc, lw) => P.push({t:"p", pts, z:false, st:sc, lw}), line = (segs, sc, lw, dash) => { if(segs.length > 3) P.push({t:"l", segs, st:sc || INK, lw:lw || 0.2, dash:dash || null}); }, text = (s, x, y, h, al, va, x2) => P.push(Object.assign({t:"x", s, x, y, h, r:0, al:al || "c", va:va || "m", co:INK}, x2));
  const seg = [], tk = (x, y) => [x - th * 0.2, y - th * 0.2, x + th * 0.2, y + th * 0.2], mm = v => String(Math.round(v)), dh = (a, b, y, s) => { if(b - a < 1) return; seg.push(a, y, b, y, ...tk(a, y), ...tk(b, y)); text(s, (a + b) / 2, y + th * 0.2, Math.max(th * 0.62, Math.min(th * 0.92, (b - a) / Math.max(0.5, dwTextEm(s, false) * 1.1))), "c", "b"); }, dv = (a, b, x, s) => { seg.push(x, a, x, b, ...tk(x, a), ...tk(x, b)); text(s, x + th * 0.45, (a + b) / 2, th * 0.92, "l", "m"); };
  const ped = (x, top) => { if(top < 40) return; rect(x - 50, 0, x + 50, 14, "#8E979D"); rect(x - 13, 14, x + 13, top - 12, "#8E979D"); rect(x - 45, top - 12, x + 45, top, "#8E979D"); };
  // ── from the side: the slab, the door it begins at, the floor beside it
  rect(x0, ys, x1, 0, "#DDDAD2"); { const L = [], s = Math.max(70, th * 0.9); for(let x = x0 + s; x < x1; x += s) L.push(x, 0, Math.max(x0, x + ys), Math.max(ys, x0 - x)); line(L, "#A9A497", 0.1); }
  if(!q.out){ rect(0, B, e, H, "#F1F4F5"); line([0, H, e, H], "#90A0AA", 0.2, [1.4, 1]); rect(x0, B, 0, yt, "#E9EDEF", "#AEB8BF", 0.15); if(q.tag) text(q.tag, x0 / 2, (B + yt) / 2, Math.min(th * 0.92, (yt - B) / Math.max(1, dwTextEm(q.tag, true) * 1.2)), "c", "m", {r:90, b:true}); }
  if(B > 1){ rect(x0, B - pt, ld, B, FL, LN, 0.2); if(ld > 260) ped(ld / 2, B - pt); }
  line([x0, 0, x1, 0], INK, 0.35);
  // the way
  if(st){ const r = R / q.n, g = q.go * 1000, p = [ld, B]; for(let i = 0; i < q.n; i++){ p.push(ld + i * g, B + (i + 1) * r); if(i < q.n - 1) p.push(ld + (i + 1) * g, B + (i + 1) * r); } p.push(e, B); poly(p, body, LN, 0.3); const N = []; for(let i = 0; i < q.n; i++) N.push(ld + i * g, B + (i + 1) * r, ld + i * g + Math.min(60, g * 0.3), B + (i + 1) * r); line(N, "#22262A", 0.7); }
  else if(me && q.out && R > 160){ const f = 100, k = run / R; poly([ld, B, e, H, e, H - f, ld + f * k, B], body, LN, 0.3); const n = Math.max(1, Math.ceil(run / 1200)); for(let i = 1; i <= n; i++){ const t = Math.min(run - 40, run * i / n), y = B + R * t / run - f; if(y < 50) continue; rect(ld + t - 25, 10, ld + t + 25, y, body, LN, 0.2); rect(ld + t - 60, 0, ld + t + 60, 10, LN); } }
  else poly([ld, B, e, H, e, B], body, LN, 0.3);
  if(!st){ line([ld, B, e, H], "#22262A", 0.55, q.sf === "gr" ? [1.1, 0.7] : null); if(q.kb) line([ld, B + 50, e, H + 50], LN, 0.25); const a = Math.atan2(R, run), s = `1 : ${dwRound(q.sl, 1)}  (${dwRound(a * 180 / Math.PI, 1)}\u00B0)`, t = th * 0.45 + (q.kb ? 60 : 0), l = dwTextEm(s, true) * th; if(!(me && q.out && R > 160) && R * (run - l * 1.12 - th * 0.3) / run > th * 1.45) text(s, e - th * 0.3, B + th * 0.62, th * 0.95, "r", "m", {b:true}); else text(s, ld + run / 2 - Math.sin(a) * t, B + R / 2 + Math.cos(a) * t, Math.min(th * 0.95, run / Math.max(1, dwTextEm(s, true) * 1.15)), "c", "b", {r:dwRound(a * 180 / Math.PI, 1), b:true, halo:true}); }
  // the floor it leads to
  rect(e, H - pt, x1, H, FL, LN, 0.25); if(q.out) rect(e, 0, e + Math.max(12, th * 0.08), H - pt, "#AEB7BE", LN, 0.1); for(let x = e + 75; x < x1 - 60; x += Number(z.ts) || 600) ped(x, H - pt);
  // its handrail
  if(on){ const z0 = B + 900 + (st ? R / q.n : 0), z1 = H + 900; path([ld, B, ld, z0, e, z1, e + 300, z1, e + 300, H], "#37474F", 0.6); path([ld, z0 - 420, e, z1 - 420, e + 300, z1 - 420], "#37474F", 0.3); const n = Math.ceil(run / 1300); for(let i = 1; i < n; i++){ const f = i / n; line([ld + run * f, B + R * f, ld + run * f, z0 + (z1 - z0) * f], "#37474F", 0.35); } }
  // the dimensions
  const y1 = ys - th * 1.5; if(ld > 1) dh(0, ld, y1, mm(ld)); dh(ld, e, y1, st && q.n > 1 ? `${q.n - 1} \u00D7 ${mm(q.go * 1000)}` : mm(run)); let yp = y1 - th * 1.5; if(ld > 1 && run > 1 || st && q.n > 2){ dh(0, e, yp, mm(e)); yp -= th * 1.2; }
  seg.push(...[0, ld, e].filter((v, i, a) => a.indexOf(v) === i).flatMap(v => [v, ys - th * 0.15, v, v && v < e ? y1 - th * 0.2 : yp + th])); const xd = x1 + th * 0.9; dv(B, H, xd, st ? `${q.n} \u00D7 ${mm(R / q.n)}` : mm(R)); seg.push(x1 + th * 0.2, H, xd + th * 0.2, H, x1 + th * 0.2, B, xd + th * 0.2, B);
  // ── from above
  const g = Math.max(140, th * 0.9), top = yp - g, bot = top - w, my = (top + bot) / 2, ts = Number(z.ts) || 600; rect(q.out ? e : 0, bot - g, x1, top + g, "#E8ECEF"); { const L = []; for(let x = e + ts; x < x1; x += ts) L.push(x, bot - g, x, top + g); for(let y = my + ts / 2; y < top + g; y += ts) L.push(e, y, x1, y); for(let y = my - ts / 2; y > bot - g; y -= ts) L.push(e, y, x1, y); line(L, "#BCC6CC", 0.12); }
  if(!q.out){ const T = Math.max(60, (q.bk - 0.02) * 2000), W = Math.min(w, (o && o.dw ? o.dw : q.w - 0.2) * 1000); rect(-T, my + W / 2, 0, top + g, "#8D979E"); rect(-T, bot - g, 0, my - W / 2, "#8D979E"); if(ld > 1) rect(0, bot, ld, top, "#FFFFFF", LN, 0.15); }
  rect(ld, bot, e, top, body, LN, 0.3);
  if(st){ const L = []; for(let i = 0; i < q.n; i++) L.push(ld + i * q.go * 1000, bot, ld + i * q.go * 1000, top); line(L, LN, 0.3); }
  else { const L = [], A = run * w, s = Math.max(q.sf === "gr" ? 70 : 110, th * 0.5, Math.sqrt(A / 420)); if(q.sf === "gr"){ for(let x = ld + s; x < e; x += s) L.push(x, bot, x, top); for(let y = bot + s; y < top; y += s) L.push(ld, y, e, y); } else if(q.sf === "cq" || me && !q.sf){ let j = 0; for(let y = bot + s * 0.6; y < top - s * 0.3; y += s, j++){ let i = j % 2; for(let x = ld + s * 0.6; x < e - s * 0.3; x += s, i++){ const d = s * 0.2, k = i % 2 ? -1 : 1; L.push(x - d, y - d * k, x + d, y + d * k); } } } else for(let x = ld + (q.mt === "ow" || q.sf === "fl" ? ts : 300); x < e - 20; x += q.mt === "ow" || q.sf === "fl" ? ts : 300) L.push(x, bot, x, top); line(L, dwHexMix(LN, 0.35), 0.13); }
  if(q.kb && !st) line([ld, top, e, top, ld, bot, e, bot], "#22262A", 0.6); q.rs.forEach((v, i) => { if(!v) return; const y = my + (i ? -1 : 1) * (w / 2 - 45); line([ld, y + 16, e + 300, y + 16, ld, y - 16, e + 300, y - 16, e + 300, y - 16, e + 300, y + 16], "#37474F", 0.3); });
  { const a = ld + Math.min(run * 0.12, th), b = e - Math.min(run * 0.1, th * 0.8), k = Math.min(th * 0.5, w * 0.16); if(b - a > th){ line([a, my, b, my, b, my, b - k, my + k * 0.6, b, my, b - k, my - k * 0.6], INK, 0.3); text("UP", (a + b) / 2, my + th * 0.25, th * 0.92, "c", "b", {b:true, halo:true}); } }
  if(ld > th * 3.4) text("landing", ld / 2, my, Math.min(th * 0.8, ld / 4), "c", "m"); dv(bot, top, xd, mm(w)); seg.push(x1 + th * 0.2, top, xd + th * 0.2, top, x1 + th * 0.2, bot, xd + th * 0.2, bot); line(seg, INK, 0.15);
  return {P, b:[x0 - th * 0.1, bot - g - th * 0.2, xd + th * 4.1, yt + th * 0.2]};
}
// The height of its letters for a picture PX pixels wide, for letters of px pixels
function _roTh(q, PX, px){ let th = 80; const e = _rpLen(q) * 1000; for(let i = 0; i < 8; i++) th = px / PX * (e + _roX0(th) + _roX1(th) + th * 5.1); return th; }
// How wide the door of a way is, in metres
function _roDoor(q, d){ const oi = q.id && dwArchModel(d).O.get(q.id); return oi ? (oi.s1 - oi.s0) / dwUpm(d) : 0; }
function _roWall(q, d){ const oi = q.id && dwArchModel(d).O.get(q.id); return oi ? oi.r.T / dwUpm(d) : 0; }

// ── Its window ──────────────────────────────────────────────────────────────
// A window that is written anew at each change without closing: what one reads stays where it is
function _roShow(tag, html, opt){ const o = document.getElementById("dwSheet"), b = o && o.dataset.ro === tag ? o.querySelector(".dw-box") : null; if(!b){ const v = dwSheet(html, opt); if(v && v.dataset) v.dataset.ro = tag; return; } const s = (b.querySelector(".dw-body") || {}).scrollTop || 0; b.innerHTML = html; const n = b.querySelector(".dw-body"); if(n) n.scrollTop = s; }
function _roZone(id){ const E = _dwE, d = E && E.d; return d && (d.zones || []).find(q => q.id === id && dwAfOk(q)) || null; }
// The lines under the measures of a way: what is worked out, and what is worth knowing
function dwAfWayNotes(q){
  const H = q.h - q.b, L = []; if(q.k === "ramp"){ L.push(`It rises ${Math.round(H * 1000)} mm, the height of the floor. Type its length or its slope: the other follows.`); if(q.sl < 11.9) L.push("People in a wheelchair need 1 : 12 or flatter; moving equipment, 8\u00B0 at the most (BICSI 002)."); if(q.k === "ramp" && q.id && !q.ou && q.ld < 0.05) L.push("It begins at the door: the level floor before the door is its landing, and ADA 405.7 asks for 1525 mm there."); if(q.sg || q.fx) L.push(..._rpNotes(q)); }
  else L.push(`It rises ${Math.round(H * 1000)} mm in ${q.n} step${q.n === 1 ? "" : "s"} of ${Math.round(H * 1000 / q.n)} mm.`); return L;
}
function dwAfWayHTML(z, q, d, ed){
  const O = dwAfO(z), y = dwAfWy(z, q.key), raw = Object.assign({}, ((z.af || {}).wy || {})[q.key], q.fx ? {l:q.run, w:q.w, n:q.n} : null), st = q.k === "steps", num = (f, lb, v, ph) => _dwFld(lb, `<input type="number" inputmode="decimal" step="any" value="${v == null ? "" : _dwEsc(v)}" placeholder="${_dwEsc(ph)}" ${ed ? `onchange="dwAfWaySet(${jsArg(z.id)},${jsArg(q.key)},${jsArg(f)},this.value)"` : "disabled"}>`), sel = (f, v, L) => `<select ${ed ? `onchange="dwAfWaySet(${jsArg(z.id)},${jsArg(q.key)},${jsArg(f)},this.value)"` : "disabled"}>${L.map(k => `<option value="${_dwEsc(k[0])}" ${k[0] === v ? "selected" : ""}>${_dwEsc(k[1])}</option>`).join("")}</select>`, keys = (T, first) => [["", first]].concat(Object.keys(T).map(k => [k, Array.isArray(T[k]) ? T[k][0] : T[k]]));
  const PX = Math.min(680, Math.max(280, (typeof window !== "undefined" && window.innerWidth || 420) - 60)), r = dwAfWayPic(q, z, {th:_roTh(q, PX, PX > 500 ? 12.5 : 10.5), dw:_roDoor(q, d), wt:_roWall(q, d), u:dwUpm(d)}), use = q.k === "steps" && q.n >= 3 && q.w > 0.75, kinds = _afKinds(q, q.ex ? "" : q.id ? `As the others: ${DW_AF_EN[O.en] ? DW_AF_EN[O.en][0] : "not chosen"}` : ""), L = [q.tight, q.short ? dwAfShort(q) : "", ...(q.sg || q.fx ? [dwAfInWay(q, z, d)].filter(v => v.length).map(v => `In its way: ${v.join(", ")}.`) : [])].filter(Boolean);
  return `${_tnSvg(r, dwAfWayTx(q).join(", "))}${L.map(t => `<div class="dw-warn">\u26A0 ${_dwEsc(t)}</div>`).join("")}
  <div class="dw-sec"><div class="dw-sh">Its measures</div><div class="dw-grid2">${_dwFld("Steps or a ramp", q.fx ? `<select disabled><option>${st ? "Steps" : "Ramp"}, placed by hand</option></select>` : sel("en", q.ask ? "=" : q.ex ? q.en : q.id ? ((z.af || {}).dr || {})[q.id] || "" : O.en, kinds), "w")}
    ${st ? num("n", "Risers", raw.n, q.n) + num("go", "Tread (mm)", y.go ? dwRound(y.go * 1000, 0) : "", Math.round(q.go * 1000)) : num("l", "Length (m)", raw.l, dwRound(q.run, 2)) + num("s", "Slope, 1 :", raw.s, dwRound(q.sl, 1))}
    ${num("w", "Width (m)", raw.w, dwRound(q.w, 2))}${q.fx ? "" : q.id ? num("ld", q.ou ? "Platform before the door (m)" : "Landing at the door (m)", raw.ld, dwRound(q.ld, 2)) : num("sh", "Moved along the edge (m)", raw.sh, 0)}</div>
    <div class="dw-note">${dwAfWayNotes(q).map(_dwEsc).join(" ")}</div></div>
  ${_rpPlaceHTML(z, q, d, ed, sel, num, raw, y)}
  <div class="dw-sec"><div class="dw-sh">How it is made</div><div class="dw-grid2">${_dwFld("Handrails", sel("rl", y.rl, keys(DW_AF_RL, `As usual: ${use ? "on both sides" : "none"}`)), "w")}${_dwFld("Material", sel("mt", y.mt, keys(DW_AF_MT, "Not stated")))}${_dwFld("Surface", sel("sf", y.sf, keys(DW_AF_SF, "Not stated")))}</div>
    ${st ? "" : `<div class="dw-tgs"><label class="dw-tg"><input type="checkbox" ${y.kb ? "checked" : ""} ${ed ? `onchange="dwAfWaySet(${jsArg(z.id)},${jsArg(q.key)},'kb',this.checked)"` : "disabled"}><span>Raised edges, so that a trolley cannot roll off</span></label></div>`}
    <div class="dw-note">${st ? "Handrails are as usual where nothing is chosen: beside steps from three risers on, not where a wall is." : "A ramp has no handrails unless you choose them. ADA 405.8 asks for them on both sides of a public ramp that rises more than 150 mm."}</div></div>`;
}
window.dwAfWay = function(id, key){
  const E = _dwE, z = _roZone(id); if(!z || !(dwUpm(E.d) > 0)) return; const W = dwAfWays(z, E.d), q = W.find(w => w.key === key); if(!q) return dwSheetClose(); const t = dwAfWayTx(q), ed = E.canEdit, wy = (z.af || {}).wy || {}, own = Object.keys(wy[key] || {}).length > 0, L = W.filter(w => !w.hid && w.key !== key), more = L.some(w => ["rl", "mt", "sf", "kb"].some(k => ((wy[key] || {})[k] || "") !== ((wy[w.key] || {})[k] || ""))) ? L.length : 0;
  _roShow("way|" + id + "|" + key, `${dwSheetHead(q.hid ? `${q.tag || "Open edge"}: no way` : t[0], q.hid ? "Nothing leads onto the floor here" : t[1])}<div class="dw-body">${q.hid ? `<div class="dw-sec"><div class="dw-grid2">${_dwFld("Steps or a ramp", `<select ${ed ? `onchange="dwAfWaySet(${jsArg(id)},${jsArg(key)},'en',this.value)"` : "disabled"}>${(q.id ? [["", `As the others: ${(DW_AF_EN[dwAfO(z).en] || ["not chosen"])[0]}`]] : []).concat(Object.keys(DW_AF_EN).map(k => [k, DW_AF_EN[k][0]])).map(k => `<option value="${k[0]}" ${k[0] === (q.id ? ((z.af || {}).dr || {})[q.id] || "" : dwAfO(z).en) ? "selected" : ""}>${_dwEsc(k[1])}</option>`).join("")}</select>`, "w")}</div></div>` : dwAfWayHTML(z, q, E.d, ed)}</div>
  <div class="dw-ft dw-ft-wrap">${ed && (q.ex || q.fx) ? `<button class="btn btn-secondary" onclick="dwAfWayDel(${jsArg(id)},${jsArg(key)})">Remove</button>` : ed && own ? `<button class="btn btn-secondary" onclick="dwAfWaySet(${jsArg(id)},${jsArg(key)},'clear')">Clear</button>` : ""}${ed && more && !q.hid ? `<button class="btn btn-secondary" onclick="dwAfWaySame(${jsArg(id)},${jsArg(key)})">Same make for the ${more === 1 ? "other one" : "others"}</button>` : ""}<button class="btn btn-primary" onclick="dwSheetClose()">Done</button></div>`, {wide:true});
};
// One field of a way. "" is as usual again; the last word counts: a length typed takes the slope's place, a slope typed the length's, and what is chosen from the list that of both. 100 or more in a field of metres is taken as mm, a tread under 10 as metres
window.dwAfWaySet = function(id, key, f, v){
  const E = _dwE, z = E && E.canEdit && _roZone(id); if(!z) return; const edge = key === "edge", more = !edge && ((z.af || {}).mr || {})[key], fx = /^fx_/.test(key) && (E.d.fx || []).find(q => "fx_" + q.id === key && q.p && q.p.af); if(!edge && !more && !fx && !(E.d.opens || []).some(o => o.id === key)) return;
  if(f === "en" && fx || f === "en" && v === "=") return dwAfWay(id, key);
  if(f === "en" && more){ if(v === "none") return dwAfWayDel(id, key); if(!DW_AF_EN[v]) return; dwEdBegin(); z.af = Object.assign({}, z.af, {mr:Object.assign({}, z.af.mr, {[key]:Object.assign({}, more, {k:v})})}); _afKind(z.af, key); dwEdChanged(); dwEdPanelSoon(); return dwAfWay(id, key); }
  if(fx && /^(w|l|s|n)$/.test(f)){ const m = DW_AF_LIM[f]; let n = parseFloat(String(v).replace(",", ".")); if(/^(w|l)$/.test(f) && n >= 100) n /= 1000; if(!(n > 0)) return dwAfWay(id, key); n = Math.max(m[0], Math.min(m[1], n)); dwEdBegin(); if(f === "w") fx.w = dwRound(n, 3); else if(f === "n") fx.p = Object.assign({}, fx.p, {n:Math.max(2, Math.round(n))}); else { const l = dwRound(f === "s" ? n * dwAfHt(z) : n, 3), o = Number(fx.dp) || l, a = (Number(fx.a) || 0) * Math.PI / 180 + Math.PI / 2, u = dwUpm(E.d); fx.x += Math.cos(a) * (o - l) / 2 * u; fx.y += Math.sin(a) * (o - l) / 2 * u; fx.dp = l; } dwEdChanged(); dwEdPanelSoon(); return dwAfWay(id, key); }
  if(f === "en"){ if(!edge) dwAfDr(id, key, v); else if(DW_AF_EN[v]){ dwEdBegin(); z.af = Object.assign({}, z.af, {en:v}); _afKind(z.af, key); dwEdChanged(); dwEdPanelSoon(); } return dwAfWay(id, key); }
  const T = {rl:DW_AF_RL, mt:DW_AF_MT, sf:DW_AF_SF}[f], W = Object.assign({}, (z.af || {}).wy), q = f === "clear" ? {} : Object.assign({}, W[key]);
  if(f === "kb" || f === "ou"){ if(v) q[f] = 1; else delete q[f]; }
  else if(f === "to" || f === "tn"){ if((f === "to" ? DW_AF_TO : DW_AF_TN)[v]) q[f] = v; else { delete q[f]; if(f === "tn"){ delete q.t1; delete q.tl; } } }
  else if(T){ if(T[v]) q[f] = v; else delete q[f]; if(f === "mt" && T[v] && T[v][1] && !q.sf) q.sf = "cq"; }
  else if(f !== "clear"){ const m = DW_AF_LIM[f]; if(!m && f !== "sh") return; let n = parseFloat(String(v).replace(",", ".")); if(f === "go" ? n >= 10 : /^(w|l|ld|sh|t1|tl)$/.test(f) && Math.abs(n) >= 100) n /= 1000; if(isFinite(n) && (n > 0 || f === "ld" && n === 0 || f === "sh" && n)) q[f] = dwRound(m ? Math.max(m[0], Math.min(m[1], f === "n" ? Math.round(n) : n)) : n, 4); else delete q[f]; if(q[f] != null && f === "l") delete q.s; if(q[f] != null && f === "s") delete q.l; }
  dwEdBegin(); if(Object.keys(q).length) W[key] = q; else delete W[key]; const a = Object.assign({}, z.af); if(Object.keys(W).length) a.wy = W; else delete a.wy; z.af = a; dwEdChanged(); dwEdPanelSoon(); dwAfWay(id, key);
};
// Handrails, material, surface and raised edges of one way at every other one of this floor
window.dwAfWaySame = function(id, key){
  const E = _dwE, z = E && E.canEdit && _roZone(id); if(!z) return; const W = Object.assign({}, (z.af || {}).wy), me = W[key] || {}, L = dwAfWays(z, E.d).filter(q => !q.hid && q.key !== key); if(!L.length) return; dwEdBegin();
  L.forEach(q => { const o = Object.assign({}, W[q.key]); ["rl", "mt", "sf", "kb"].forEach(k => { if(me[k] != null) o[k] = me[k]; else delete o[k]; }); if(Object.keys(o).length) W[q.key] = o; else delete W[q.key]; }); const a = Object.assign({}, z.af); if(Object.keys(W).length) a.wy = W; else delete a.wy; z.af = a; dwEdChanged(); dwEdPanelSoon(); saveToast(`The same make at ${L.length === 1 ? "the other way" : L.length + " others"} \u2713`); dwAfWay(id, key);
};

// ── What a device stands on ─────────────────────────────────────────────────
function dwAfSitHTML(it){
  const E = _dwE, d = E.d; if(!it || !(dwUpm(d) > 0) || !dwAfSits(it)) return ""; const z = dw3pRfAt(d, it.x, it.y); if(!z || !dwAfOk(z)) return "";
  const p = it.p || {}, on = dwAfSit(it), o = dwAfOpens(z, d).find(q => q.it === it), fh = Math.round(dwAfHt(z) * 1000), mm = v => Math.round(v * 1000), box = (a, b) => `${mm(b)} \u00D7 ${mm(a)} mm`, num = (f, lb, ph) => _dwFld(lb, _dwInp("p." + f, p[f], "number", `placeholder="${ph}" min="0"`)), ld = on ? null : dwAfLoads(z, d).find(q => q.tag === (it.tag || dwKind(it.k).lb)), O = dwAfO(z);
  const say = on === "sl" ? o ? `It stands on the slab, ${fh} mm lower than the panels. The floor is cut out round it: ${box(o.l, o.w)}, with an edge trim.` : "" : on === "st" ? o ? `A steel stand of ${box(o.sl, o.sw)}, ${fh} mm high, level with the panels. It carries the load to the slab.` : "" : `It stands on the panels, ${fh} mm over the slab.${ld && ld.feet === 1 ? ` ${_dwmFmt(Math.round(ld.kg))} kg press on one panel${O.wl ? `, which carries ${_dwmFmt(Math.round(O.wl / 9.81))} kg` : ""}.` : ""}`;
  const same = (d.items || []).filter(q => q !== it && q.k === it.k && dwAfSits(q) && dw3pRfAt(d, q.x, q.y) === z && (dwAfSit(q) !== on || ["sitc", "sitw", "sitl"].some(k => ((q.p || {})[k] || "") !== (p[k] || ""))));
  return `<div class="dw-sec"><div class="dw-sh">On the raised floor</div>${_dwFld("Stands on", _dwSel("p.sit", on, Object.keys(DW_AF_SIT).map(k => [k, DW_AF_SIT[k]]), true), "w")}
    ${on === "sl" ? `<div class="dw-grid2">${num("sitc", "Gap round it (mm)", mm(DW_AF_GAP.sl))}</div>` : on === "st" ? `<div class="dw-grid2">${num("sitw", "Stand, width (mm)", o ? mm(o.sw) : "")}${num("sitl", "Stand, depth (mm)", o ? mm(o.sl) : "")}</div>` : ""}
    <div class="dw-note">${_dwEsc(say)}</div>${same.length && E.canEdit ? `<div class="dw-acts"><button type="button" class="btn btn-sm btn-secondary" onclick="dwAfSitAll(${jsArg(it.id)})">The same for ${same.length === 1 ? `${_dwEsc(same[0].tag || "the other one")}` : `the ${same.length} others of this kind`}</button></div>` : ""}</div>`;
}
const _roMd0 = dwMdHTML; dwMdHTML = window.dwMdHTML = function(it){ const h = _roMd0(it); try{ return h + dwAfSitHTML(it); }catch(e){ console.warn("on the raised floor", e); return h; } };
const _roSet0 = window.dwSetP; window.dwSetP = function(f, v, kind, rerender){ return _roSet0(f, v, kind, rerender || /^p\.sit/.test(f)); };
window.dwAfSitAll = function(id){
  const E = _dwE, d = E && E.canEdit && E.d, it = d && (d.items || []).find(q => q.id === id), z = it && dw3pRfAt(d, it.x, it.y); if(!z) return; const L = (d.items || []).filter(q => q !== it && q.k === it.k && dwAfSits(q) && dw3pRfAt(d, q.x, q.y) === z); if(!L.length) return; dwEdBegin();
  L.forEach(q => { const p = q.p || (q.p = {}); ["sit", "sitc", "sitw", "sitl"].forEach(k => { const v = (it.p || {})[k]; if(v != null && v !== "") p[k] = v; else delete p[k]; }); }); dwEdChanged(); dwEdPanelSoon(); saveToast(`${L.length + 1} stand alike \u2713`);
};

// ── What its order holds ────────────────────────────────────────────────────
// The accessories, chosen by hand: [words, the most of it, a hint for the empty field]. Without a second figure it is a tick
const DW_AF_AC = {sp:["Spare panels (%)", 100, "none"], pp:["Spare pedestals (%)", 100, "none"], br:["Cable cut-outs with brushes", 999, "none"], li:["Panel lifters", 99, "none"], gl:["Adhesive a pedestal (g)", 5000, "none"], an:["Floor anchors a pedestal", 8, "none"], be:["Earth clamp: every \u2026 pedestal", 20, "none"], es:["Strip where it meets the walls"], sk:["Skirting along the walls"]};
const DW_AF_GR = ["Panels", "Under them", "Edges and cut-outs", "The way onto it", "Equipment", "Earthing", "Tools"];
function dwAfAc(z){ const a = (z.af || {}).ac || {}, o = {}; Object.keys(DW_AF_AC).forEach(k => { const m = DW_AF_AC[k][1], n = Number(a[k]); o[k] = !m ? !!a[k] : n > 0 && isFinite(n) ? Math.min(m, /^(sp|pp|gl)$/.test(k) ? n : Math.max(1, Math.round(n))) : 0; }); return o; }
// Where a raised floor meets walls, metres: not in their doors and not where a way takes its place
function dwAfWallLen(z, d){
  const u = dwUpm(d); if(!(u > 0) || !dwAfOk(z)) return 0; const m = dwArchModel(d), p = z.pts, s = _afSign(p), H = dwAfO(z).on ? dwAfWays(z, d).filter(q => !q.out && !q.hid).flatMap(q => _afHoles(q, u).map(h => h.flat())) : [], D = []; m.O.forEach(oi => { if(oi.o.k !== "win") D.push(oi); }); let l = 0;
  for(let i = 0; i < p.length; i += 2){ const a = [p[i], p[i + 1]], b = [p[(i + 2) % p.length], p[(i + 3) % p.length]], L = Math.hypot(b[0] - a[0], b[1] - a[1]) / u, n = Math.max(1, Math.round(L / 0.05)); if(!(L > 0)) continue; const nx = (b[1] - a[1]) / L * s, ny = -(b[0] - a[0]) / L * s;
    for(let k = 0; k < n; k++){ const f = (k + 0.5) / n, X = a[0] + (b[0] - a[0]) * f, Y = a[1] + (b[1] - a[1]) * f, x = X + nx * 0.06, y = Y + ny * 0.06; if(!_afWall(m, u, x, y, 0.06) || H.some(h => _dwmIn(X - nx * 0.02, Y - ny * 0.02, h))) continue; if(D.some(oi => { const r = oi.r, vx = x - r.w.a[0], vy = y - r.w.a[1], t = vx * r.dir[0] + vy * r.dir[1], v = vx * r.nrm[0] + vy * r.nrm[1]; return t > oi.s0 && t < oi.s1 && v > -r.R - 0.07 * u && v < r.L + 0.07 * u; })) continue; l += L / n; } }
  return l;
}
// Earthing: a clamp at every n-th pedestal each way, and the conductor from one to the next: {n, m}
function dwAfEarth(z, d, F, n){
  F = F || dwMepFloor(z, d); if(!F || F.big || !(n > 0)) return {n:0, m:0}; const S = new Set(), G = F.nodes.map(p => [(p[0] - F.ox) / F.ts, (p[1] - F.oy) / F.ts]).filter(p => Math.abs(p[0] - Math.round(p[0])) < 0.02 && Math.abs(p[1] - Math.round(p[1])) < 0.02).map(p => p.map(Math.round)); if(!G.length) return {n:0, m:0};
  const i0 = Math.min(...G.map(p => p[0])), j0 = Math.min(...G.map(p => p[1])); G.forEach(p => { if((p[0] - i0) % n === 0 && (p[1] - j0) % n === 0) S.add((p[0] - i0) / n + "," + (p[1] - j0) / n); }); let k = 0; S.forEach(q => { const [i, j] = q.split(",").map(Number); if(S.has(i + 1 + "," + j)) k++; if(S.has(i + "," + (j + 1))) k++; }); return {n:S.size, m:k * n * F.ts / (dwUpm(d) || 1)};
}
const _roOrd = n => n + (n % 10 === 1 && n % 100 !== 11 ? "st" : n % 10 === 2 && n % 100 !== 12 ? "nd" : n % 10 === 3 && n % 100 !== 13 ? "rd" : "th");
// What one walks on and holds at a way: {area m², rail m}
function dwAfWayM(q){ const H = q.h - q.b, s = Math.hypot(q.run, H);
  if(q.sg){ let a = 0, r = 0; q.sg.forEach(p => { if(p.run > 0){ const h = p.h - p.b, l = Math.hypot(p.run, h); a += p.w * (p.k === "ramp" ? l : (p.n - 1) * p.go + h); r += (p.rs || []).filter(Boolean).length * l; } }); _afFlats(q).forEach(p => { a += p.w * p.ld; }); (q.gd || []).forEach(g => { r += g.l; }); return {area:a, rail:r > 0 ? r + (q.ou ? 0 : q.rs.filter(Boolean).length * 0.3) : 0}; }      // v378: a way in parts, with its landings
  return {area:q.w * (q.k === "ramp" ? s : (q.n - 1) * q.go + H), rail:q.rs.filter(Boolean).length * (s + 0.3)}; }
// The chosen accessories of a floor, and the panels for a way made of them: [{g: its group, k: its row in the bill, lb, un, q, nt}]
function dwAfExtra(z, d, F){
  F = F || dwMepFloor(z, d); const L = []; if(!F || F.big) return L; const A = dwAfAc(z), O = dwAfO(z), ts = Number(z.ts) || 600, fh = Math.round(dwAfHt(z) * 1000), K = dwAfKey(z), pn = dwAfLb(z).replace(" (full + cut)", ""), put = (g, k, lb, un, q, nt) => { if(q > 0) L.push({g, k:"rfx|" + k, lb, un, q, nt:nt || ""}); };
  if(A.sp) put("Panels", `sp|${ts}|${fh}${K}`, `${pn}, spare`, "No.", Math.ceil((F.full + F.cut) * A.sp / 100 - 1e-9), `${dwRound(A.sp, 1)}% of the panels`);
  if(A.pp) put("Under them", `pp|${ts}|${fh}${K}`, `${dwAfPed(z, fh)}, spare`, "No.", Math.ceil(F.ped * A.pp / 100 - 1e-9), `${dwRound(A.pp, 1)}% of the pedestals`);
  if(A.gl) put("Under them", "gl", "Adhesive for the pedestals of the raised floor", "kg", Math.ceil(F.ped * A.gl / 100 - 1e-9) / 10, `${dwRound(A.gl, 0)} g a pedestal`); if(A.an) put("Under them", "an", "Floor anchor for the pedestals of the raised floor", "No.", F.ped * A.an, `${A.an} a pedestal`);
  const wl = A.es || A.sk ? dwAfWallLen(z, d) : 0; if(A.es) put("Edges and cut-outs", "es", "Strip where the raised floor meets the walls", "m", wl); if(A.sk) put("Edges and cut-outs", "sk", "Skirting along the walls, over the raised floor", "m", wl); if(A.br) put("Edges and cut-outs", "br", "Cable cut-out with a brush grommet in a floor panel", "No.", A.br);
  if(O.on) dwAfWays(z, d).forEach(q => { if(q.hid || q.mt !== "ow") return; const s = ts / 1000; if(q.sg) return put("The way onto it", `wp|${ts}|${fh}${K}`, `${pn}, for the ramps and the steps`, "No.", q.sg.filter(p => p.run > 0).concat(_afFlats(q)).reduce((n, p) => n + Math.ceil((p.run > 0 ? p.k === "ramp" ? Math.hypot(p.run, p.h - p.b) : (p.n - 1) * p.go + p.h - p.b : p.ld) / s - 1e-6) * Math.ceil(p.w / s - 1e-6), 0), q.fx ? "for the one placed by hand" : `at ${q.tag || "the open edge"}`); const l = q.k === "ramp" ? Math.hypot(q.run, q.h - q.b) : (q.n - 1) * q.go + q.h - q.b; put("The way onto it", `wp|${ts}|${fh}${K}`, `${pn}, for the ramps and the steps`, "No.", Math.ceil(l / s - 1e-6) * Math.ceil(q.w / s - 1e-6), q.fx ? "for the one placed by hand" : `at ${q.tag || "the open edge"}`); });
  if(A.be){ const B = dwAfEarth(z, d, F, A.be); put("Earthing", "be", "Earthing clamp for a pedestal of the raised floor", "No.", B.n, `at every ${_roOrd(A.be)} pedestal each way`); put("Earthing", "bc", "Bonding conductor from clamp to clamp, under the raised floor", "m", B.m, "without the lead to the earth bar"); }
  if(A.li) put("Tools", "li", "Panel lifter for the raised floor", "No.", A.li); return L;
}
// The order of one raised floor: the same rows, with where each is and how it is made. Lines alike are one
function dwAfOrder(z, d){
  const F = dwMepFloor(z, d), M = new Map(); if(!F || F.big) return []; const O = dwAfO(z), h = dwAfHt(z), fh = Math.round(h * 1000), ts = Number(z.ts) || 600, K = `${ts}|${fh}${dwAfKey(z)}`, own = (k, s) => _dwCbLbOv(d, k) || s, pn = own("rft|" + K, dwAfLb(z)).replace(" (full + cut)", ""), pm = _dwCbModel(d, "rft|" + K) || O.mdl;
  const put = (g, k, lb, un, q, nt, m) => { if(!(q > 0)) return; const o = M.get(k); if(o){ o.q += q; if(nt && !o.nt.includes(nt)) o.nt.push(nt); } else M.set(k, {g, k, lb, un, q, nt:nt ? [nt] : [], m:m == null ? _dwCbModel(d, k) : m}); };
  put("Panels", `rft|${K}|f`, `${pn}, whole`, "No.", F.full, "", pm); put("Panels", `rft|${K}|c`, `${pn}, to be cut`, "No.", F.cut, "one whole panel for each, cut on site", pm);
  (d.items || []).forEach(it => { if(it.k === "dc_tile" && _dwmIn(Number(it.x), Number(it.y), z.pts)) put("Panels", "dc_tile|" + ((it.p || {}).m || ""), own("dc_tile|" + ((it.p || {}).m || ""), dwKind("dc_tile").lb), "No.", 1, "", (it.p || {}).m || ""); });
  put("Under them", "rfp|" + K, own("rfp|" + K, dwAfPed(z, fh)), "No.", F.ped, O.sure && fh - O.th > 0 ? `${dwRound(fh - O.th, 1)} mm from the slab to the panel` : ""); if(O.st) put("Under them", "rfs|" + ts, own("rfs|" + ts, `Stringer for a ${ts} mm grid`), "No.", dwAfStr(z, d, F));
  put("Edges and cut-outs", "rfc", own("rfc", "Edge trim round the openings in the raised floor"), "m", dwAfTrim(z, d));
  if(O.on){ put("Edges and cut-outs", "rff|" + fh, own("rff|" + fh, `Closing panel at the open edges of the raised floor, ${fh} mm high`), "m", dwAfEdge(z, d));
    dwAfWays(z, d).forEach(q => { if(q.hid) return; const k = dwAfWayKey(q), m = dwAfWayM(q); put("The way onto it", k, own(k, dwAfWayLb(q)), "set", 1, `${q.fx ? "where it is placed on the plan" : q.tag ? "at " + q.tag : q.out && !q.id ? "at the open edge" : ""}${q.sg && dwAfWhere(q) ? ", " + dwAfWhere(q) : ""}${q.k === "ramp" ? `, 1 : ${dwRound(q.sl, 1)}` : ""}, surface ${dwRound(m.area, 1)} m\u00B2${m.rail > 0 ? `, handrails ${dwRound(m.rail, 1)} m` : ""}`.replace(/^, /, "")); }); }
  dwAfOpens(z, d).forEach(o => { if(o.on !== "st") return; const k = `rfu|${Math.round(Math.max(o.sl, o.sw) * 1000)}|${Math.round(Math.min(o.sl, o.sw) * 1000)}|${fh}`; put("Equipment", k, own(k, dwAfStandLb(o)), "No.", 1, o.it.tag ? "for " + o.it.tag : ""); });
  dwAfExtra(z, d, F).forEach(q => put(q.g, q.k, own(q.k, q.lb), q.un, q.q, q.nt)); return [...M.values()].sort((a, b) => DW_AF_GR.indexOf(a.g) - DW_AF_GR.indexOf(b.g));
}
// All raised floors of a drawing, or one (id), or what they come to together: [{z, nm, L, F, area, wall, open, kg, big}]
function dwAfOrders(d, id){ return dwUpm(d) > 0 ? (d.zones || []).filter(z => dwAfOk(z) && (!id || z.id === id)).map((z, i) => { const F = dwMepFloor(z, d), O = dwAfO(z), area = F && F.area || (F ? Math.abs(slArea(z.pts.reduce((a, v, k) => { if(k % 2) a[a.length - 1].push(v); else a.push([v]); return a; }, []))) / Math.pow(dwUpm(d), 2) : 0); return {z, nm:z.lb || `Raised floor ${i + 1}`, L:dwAfOrder(z, d), F, area, wall:dwAfWallLen(z, d), open:dwAfEdge(z, d), kg:O.kg ? area * O.kg : 0, about:O.about, big:!F || !!F.big}; }) : []; }
function dwAfOrderSum(T){ const M = new Map(); T.forEach(t => t.L.forEach(r => { const o = M.get(r.k); if(o){ o.q += r.q; o.at.push([t.nm, r.q]); } else M.set(r.k, Object.assign({}, r, {nt:r.nt.slice(), at:[[t.nm, r.q]]})); })); return [...M.values()].sort((a, b) => DW_AF_GR.indexOf(a.g) - DW_AF_GR.indexOf(b.g)); }
const _roQ = r => r.un === "m" ? dwCeilM(r.q) : dwRound(r.q, 1);
// The panels to buy, whole and cut, perforated and spare, and those for the ramps
function dwAfPanels(L){ return L.filter(r => /^(rft|dc_tile)\||^rfx\|(sp|wp)\|/.test(r.k)).reduce((s, r) => s + r.q, 0); }
function _roAbout(t){ const O = dwAfO(t.z), X = [`${dwFmtLen(t.area)} m\u00B2`, `${Math.round(dwAfHt(t.z) * 1000)} mm high`]; if(O.t) X.push(O.T.lb); if(O.cl) X.push("class " + O.cl); return X.join(", "); }
function _roFacts(t){ const X = [], on = dwAfO(t.z).on; if(t.wall > 0.05 || t.open > 0.05) X.push([t.wall > 0.05 ? `It meets walls along ${dwFmtLen(t.wall)} m.` : "", t.open > 0.05 ? `Its open edges${on ? ", with the sides of its steps and ramps," : ""} are ${dwFmtLen(t.open)} m long.` : ""].filter(Boolean).join(" ")); if(t.kg > 0) X.push(`The system weighs ${t.about ? "about " : ""}${_dwmFmt(Math.round(t.kg / 10) * 10)} kg${t.about ? ", without covering" : ""}.`); return X; }

// ── In the bill of quantities ───────────────────────────────────────────────
const _roBoq0 = dwMepBoq; dwMepBoq = window.dwMepBoq = function(d, add){
  _roBoq0(d, add); if(!(dwUpm(d) > 0)) return; const S = new Map(); (d.zones || []).filter(z => dwAfOk(z) && z.af).forEach(z => dwAfExtra(z, d).forEach(r => { const o = S.get(r.k); if(o) o.q += r.q; else S.set(r.k, Object.assign({}, r)); }));
  S.forEach((r, k) => add(k, ["", _dwCbLbOv(d, k) || r.lb, _dwCbModel(d, k), DW_SYS.dc.lb, r.un, r.un === "m" ? dwCeilM(r.q) : r.q]));
};

// ── As a sheet: A4 for the supplier, or with the other sheets of the drawing ─
// Rows for the table: {sec}, {gr: a group}, [no., what, model, unit, quantity, where and how], {nt: a line of words}, {ck: a check}
function dwAfOrderRows(d, id){
  const T = dwAfOrders(d, id), out = []; let n = 0; const put = (L, sum) => { let g = ""; n = 0; L.forEach(r => { if(r.g !== g){ g = r.g; out.push({gr:g}); } out.push([++n, r.lb, r.m || "", r.un, _roQ(r), sum && r.at.length > 0 ? r.at.map(a => `${a[0]}: ${r.un === "m" ? dwCeilM(a[1]) : dwRound(a[1], 1)}`).join(", ") : r.nt.join("; ")]); }); };
  if(T.filter(t => t.L.length).length > 1){ const S = dwAfOrderSum(T), m = T.reduce((s, t) => s + t.area, 0); out.push({sec:`All raised floors together: ${dwFmtLen(m)} m\u00B2, ${_dwmFmt(dwAfPanels(S))} panels`}); put(S, true); }
  T.forEach(t => { if(!t.L.length && !t.big) return; out.push({sec:`${t.nm}: ${_roAbout(t)}${t.big ? "" : `, ${_dwmFmt(dwAfPanels(t.L))} panels`}`}); if(t.big){ out.push({nt:"Too large to count panel by panel: divide the area."}); return; } put(t.L); _roFacts(t).forEach(s => out.push({nt:s})); dwAfChecks(t.z, d).forEach(s => out.push({ck:s})); });
  return out;
}
const DW_RO_W = [0.045, 0.45, 0.14, 0.05, 0.07, 0.245], DW_RO_H = ["NO.", "WHAT TO ORDER", "MODEL", "UNIT", "QTY", "WHERE, HOW"];
const _roF = f => Math.max(f, 0.92);
// The table laid out for a width: every row with its lines and its height. md: there are models to show
function _roLay(rows, W, f, md){
  const F = _roF(f), sz = 2.15 * F, keep = DW_RO_W.map((_, i) => i !== 2 || md), tot = DW_RO_W.reduce((s, v, i) => s + (keep[i] ? v : 0), 0), cw = DW_RO_W.map((v, i) => keep[i] ? v / tot * W : 0), lh = sz * 1.28;
  return {cw, sz, lh, F, R:rows.map(r => { if(r.sec != null){ const L = dwWrap(r.sec, W - 2, 2.7 * F, true, 2); return {r, L, h:L.length * 2.7 * F * 1.25 + 6.6 * F}; } if(r.gr) return {r, h:5.4 * F}; if(r.nt || r.ck){ const L = dwWrap(r.nt || "\u26A0 " + r.ck, W - 3, sz, false, 4); return {r, L, h:L.length * lh + 1.9 * F}; } const L = r.map((v, i) => cw[i] > 0 ? dwWrap(v == null ? "" : String(v), cw[i] - 2.2, sz, i === 4, 5) : []); return {r, L, h:Math.max(1, ...L.map(q => q.length)) * lh + 2 * F}; })};
}
const _roTop = f => 12 * Math.max(f, 0.8);
// The rows cut into pages of a height; a heading never stands alone at the foot, and is said again on the next page
function _roPages(rows, W, H, f, md){
  const Y = _roLay(rows, W, f, md), out = []; let cur = [], h = 0, sec = null, gr = null; const push = i => { cur.push(rows[i]); h += Y.R[i].h; }, at = r => Y.R[rows.indexOf(r)].h; rows.forEach((r, i) => { let need = Y.R[i].h; for(let k = i; k < rows.length - 1 && (rows[k].sec != null || rows[k].gr); k++) need += Y.R[k + 1].h;
    if(cur.length && h + need > H){ out.push(cur); cur = []; h = 0; if(r.sec == null){ if(sec){ const s = {sec:sec.sec + " (continued)"}; cur.push(s); h += at(sec); } if(gr && !r.gr && Array.isArray(r)){ cur.push(gr); h += at(gr); } } } if(r.sec != null){ sec = r; gr = null; } if(r.gr) gr = r; push(i); }); if(cur.length) out.push(cur); return out;
}
function _roTable(P, rows, A, f, md){
  const W = A.w - 8, x0 = A.x + 4, Y = _roLay(rows, W, f, md), {cw, sz, lh, F} = Y; let y = A.y + A.h - _roTop(f), z = 0;
  const cols = (L, yy, o) => { let x = x0; L.forEach((q, i) => { if(!(cw[i] > 0)) return; const r = i === 4; (q || []).forEach((s, k) => P.text(s, r ? x + cw[i] - 2 : x + 1.1, yy - 1 * F - sz * 0.8 - k * lh, {size:o && o.sz || sz, bold:!!(o && o.b) || r, al:r ? "r" : "l", color:o && o.co || DW_INK})); x += cw[i]; }); };
  Y.R.forEach(q => { const r = q.r; if(r.sec != null){ const s = 2.7 * F; q.L.forEach((t, k) => P.text(t, x0 + 1, y - s * 1.1 - k * s * 1.25, {size:s, bold:true, color:DW_NAVY})); const yb = y - q.L.length * s * 1.25 - 1.2 * F; P.style({fill:"#E6EDF7", stroke:null}); P.path([[x0, yb - 4.6 * F, x0 + W, yb - 4.6 * F, x0 + W, yb, x0, yb]], true); cols(DW_RO_H.map(t => [t]), yb + 0.4 * F, {sz:1.75 * F, b:true, co:DW_NAVY}); y -= q.h; z = 0; return; }
    if(r.gr){ P.text(r.gr, x0 + 1.1, y - 3.9 * F, {size:2.05 * F, bold:true, color:"#7A5B12"}); P.style({stroke:"#C9A84C", lw:0.25}); P.path([[x0, y - q.h + 0.5 * F, x0 + W, y - q.h + 0.5 * F]], false); y -= q.h; z = 0; return; }
    if(r.nt || r.ck){ if(r.ck){ P.style({fill:"#FFF4E5", stroke:null}); P.path([[x0, y - q.h, x0 + W, y - q.h, x0 + W, y, x0, y]], true); } q.L.forEach((t, k) => P.text(t, x0 + 1.1, y - 1 * F - sz * 0.8 - k * lh, {size:sz, color:r.ck ? "#B45309" : "#5F6E82"})); y -= q.h; return; }
    if(z++ % 2){ P.style({fill:"#F6F8FB", stroke:null}); P.path([[x0, y - q.h, x0 + W, y - q.h, x0 + W, y, x0, y]], true); } cols(q.L, y); y -= q.h; });
}
// The ways of the floors, as many on a page as fit well: each with its picture to scale
const DW_RO_SC = [5, 10, 15, 20, 25, 30, 40, 50, 75, 100, 150, 200];
function dwAfOrderWays(d, id){ return dwUpm(d) > 0 ? (d.zones || []).filter(z => dwAfOk(z) && dwAfO(z).on && (!id || z.id === id)).flatMap(z => dwAfWays(z, d).filter(q => !q.hid).map(q => ({z:z.id, k:q.key}))) : []; }
function _roPaintWays(P, d, L, A, f){
  const F = _roF(f), n = L.length, nc = A.w > 300 && n > 1 ? 2 : 1, nr = Math.ceil(n / nc), W = (A.w - 8) / nc, H = (A.h - _roTop(f)) / nr;
  L.forEach((v, i) => { const z = (d.zones || []).find(q => q.id === v.z), q = z && dwAfWays(z, d).find(w => w.key === v.k); if(!q) return; const X = A.x + 4 + (i % nc) * W, Y = A.y + A.h - _roTop(f) - Math.floor(i / nc) * H, t = dwAfWayTx(q), nm = (d.zones || []).filter(dwAfOk).length > 1 && z.lb ? ", " + z.lb : "", dw = _roDoor(q, d), wt = _roWall(q, d), wd = W - 6, sub = dwWrap(t[1], wd, 2.15 * F, false, 2), hd = 5.4 * F + sub.length * 2.8 * F, hg = H - hd - 5 * F; let r = null, s = DW_RO_SC[DW_RO_SC.length - 1]; for(const k of DW_RO_SC){ r = dwAfWayPic(q, z, {th:2.15 * F * k, dw, wt, u:dwUpm(d)}); if((r.b[2] - r.b[0]) / k <= wd && (r.b[3] - r.b[1]) / k <= hg){ s = k; break; } }
    if(i >= nc){ P.style({stroke:"#CBD5E1", lw:0.2}); P.path([[X, Y + 1.4 * F, X + W - 4, Y + 1.4 * F]], false); } P.text(dwFitText(t[0].replace(/^./, c => c.toUpperCase()) + nm, wd, 3 * F, true), X, Y - 3.6 * F, {size:3 * F, bold:true, color:DW_NAVY}); sub.forEach((c, k) => P.text(c, X, Y - 7.4 * F - k * 2.8 * F, {size:2.15 * F, color:"#5F6E82"}));
    const w = (r.b[2] - r.b[0]) / s, h = (r.b[3] - r.b[1]) / s, ox = X + Math.max(0, (wd - w) / 2) - r.b[0] / s, oy = Y - hd - Math.max(0, (hg - h) / 2) - r.b[3] / s; dwPaintPrims(P, r.P, {k:1 / s, X:x => ox + x / s, Y:y => oy + y / s}); P.text(`Scale 1:${s}, measures in mm`, X, Y - H + 2.2 * F, {size:1.9 * F, color:"#5F6E82"}); });
}
// What it takes to print it on a paper: pages of {t: "tab", rows} and {t: "way", L}
function dwAfOrderPages(d, paper, id){ const rows = dwAfOrderRows(d, id), G = dwSheetGeom(d, paper), A = G.area, L = dwAfOrderWays(d, id), md = rows.some(r => Array.isArray(r) && !!r[2]), out = rows.length ? _roPages(rows, A.w - 8, A.h - _roTop(G.f) - 4, G.f, md).map(r => ({t:"tab", rows:r, md})) : [], n = A.w > 300 ? 4 : 2; if(rows.length) for(let i = 0; i < L.length; i += n) out.push({t:"way", L:L.slice(i, i + n)}); return out; }
DW_MEP_SHEETS.rfo = {lb:"Raised floor order list", table:true, ck:"Raised floor order list", off:true};
{ const pg = dwGsSheetPages, pt = dwGsPaint, em = dwGsEmptyNote, mi = dwGsMenuItems, sh = dwGsSheets, op = window.dwMepSheetOpen, has = d => dwUpm(d) > 0 && (d.zones || []).some(dwAfOk);
  // the paper is known by how many plain rows a page of it holds
  dwGsSheetPages = window.dwGsSheetPages = function(d, kind, per){ return kind === "rfo" ? has(d) ? dwAfOrderPages(d, Object.keys(DW_PAPER).find(p => dwMepPer(d, p) === per) || "A3") : [] : pg(d, kind, per); };
  dwGsPaint = window.dwGsPaint = function(P, d, kind, chunk, A, f){ if(kind !== "rfo") return pt(P, d, kind, chunk, A, f); if(chunk.t === "way") _roPaintWays(P, d, chunk.L, A, f); else _roTable(P, chunk.rows, A, f, chunk.md); };
  dwGsEmptyNote = window.dwGsEmptyNote = function(kind){ return kind === "rfo" ? "No raised floor yet: draw an area and choose \u201CRaised floor\u201D for it. The drawing needs its scale." : em(kind); };
  dwGsMenuItems = window.dwGsMenuItems = function(d, ed){ const out = mi(d, ed), n = has(d) ? (d.zones || []).filter(dwAfOk).length : 0; if(n) out.push({v:"cb_rfo", label:`\u2630 Raised floor: order list${n > 1 ? ` (${n} floors)` : ""}`}); return out; };
  dwGsSheets = window.dwGsSheets = function(d, sheet){ sh(d, sheet); if(has(d) && (d.zones || []).some(z => dwAfOk(z) && z.af)) _roXl(d, sheet, "", "Raised floor order"); };
  window.dwMepSheetOpen = function(kind){ return kind === "rfo" && has(_dwE && _dwE.d || {}) ? dwAfOrderOpen() : op(kind); }; }
function _roXl(d, sheet, id, nm){ const R = []; let at = "", g = "", n = 0; dwAfOrderRows(d, id).forEach(r => { if(r.sec != null){ at = r.sec.replace(/: .*$/, ""); g = ""; n = 0; } else if(r.gr) g = r.gr; else if(Array.isArray(r)) R.push([++n, at, g].concat(r.slice(1))); else if(r.ck) R.push(["CHECK", at, "", r.ck, "", "", "", ""]); }); sheet(nm, "Raised floor: order list", ["No.", "Floor", "Part", "What to order", "Model", "Unit", "Qty", "Where, how"], R); }
window.dwAfOrderPdf = async function(id){
  const E = _dwE; if(!E) return; const d = E.d, paper = "A4", L = dwAfOrderPages(d, paper, id || ""); if(!L.length) return toast("Nothing to order yet"); const P = new DwPdf(), z = id && _roZone(id), nm = DW_MEP_SHEETS.rfo.lb + (z && z.lb ? " " + z.lb : "");
  L.forEach((c, i) => dwComposeExtra(P, d, "rfo", c, {paper, sheet:`${i + 1} / ${L.length}`})); const data = await P.end({title:[d.sheetNo, nm].filter(Boolean).join(" \u2014 "), author:dwMe(), subject:[d.project, "Rev " + (d.rev || "0")].filter(Boolean).join(" \u00B7 ")}); dwDownload(data, (dwFileBase(d) + " " + nm).replace(/[^\p{L}\p{N} ._-]+/gu, " ").replace(/\s+/g, " ") + ".pdf", "application/pdf"); saveToast(`Order list exported \u2713${L.length > 1 ? ` \u2014 ${L.length} pages` : ""}`);
};
window.dwAfOrderXls = async function(id){ const E = _dwE; if(!E) return; const z = id && _roZone(id); if(await dwExcel(E.d, `${dwFileBase(E.d)} Raised floor order list${z && z.lb ? " " + z.lb : ""}.xlsx`.replace(/[^\p{L}\p{N} ._-]+/gu, " ").replace(/\s+/g, " "), sheet => _roXl(E.d, sheet, id || "", "Order list"))) saveToast("Order list exported \u2713"); };

// ── In the app ──────────────────────────────────────────────────────────────
// The racks on a floor that get cables from under it: so many cut-outs are likely
function dwAfFed(z, d){ const uf = new Set((d.trays || []).filter(t => t.lv === "uf").map(t => t.id)), S = new Set(); (d.cables || []).forEach(c => { if(c.lv === "uf" || (c.tr || []).some(id => uf.has(id))){ S.add(c.from); S.add(c.to); } }); return (d.items || []).filter(it => (dwKind(it.k) || {}).rack && S.has(it.id) && _dwmIn(Number(it.x), Number(it.y), z.pts)).length; }
function dwAfOrderHTML(d, id, ed){
  const T = dwAfOrders(d, id), one = T.length === 1 ? T[0] : null, S = one ? one.L : dwAfOrderSum(T), kv = (a, b) => `<div><span>${a}</span><b>${b}</b></div>`, m2 = T.reduce((s, t) => s + t.area, 0), kg = T.every(t => t.kg > 0) ? T.reduce((s, t) => s + t.kg, 0) : 0; let g = "", h = "";
  S.forEach(r => { if(r.g !== g){ g = r.g; h += `<tr class="g"><th colspan="2">${_dwEsc(g)}</th></tr>`; } const nt = [r.m ? r.m : "", one ? r.nt.join("; ") : r.at.map(a => `${a[0]}: ${r.un === "m" ? dwCeilM(a[1]) : dwRound(a[1], 1)}`).join(", ")].filter(Boolean).join(" \u00B7 "); h += `<tr><td>${_dwEsc(r.lb)}${nt ? `<span>${_dwEsc(nt)}</span>` : ""}</td><td>${_dwmFmt(_roQ(r), r.un === "kg" ? 1 : 0)}<span>${_dwEsc(r.un)}</span></td></tr>`; });
  const ck = T.flatMap(t => dwAfChecks(t.z, d).map(s => (one ? "" : t.nm + ": ") + s)); let ac = "";
  if(one && !one.big){ const z = one.z, A = dwAfAc(z), a = (z.af || {}).ac || {}, fed = dwAfFed(z, d), num = Object.keys(DW_AF_AC).filter(k => DW_AF_AC[k][1]), tick = Object.keys(DW_AF_AC).filter(k => !DW_AF_AC[k][1]);
    ac = `<div class="dw-sec"><div class="dw-sh">Accessories: what is chosen here is in the list and in the BOQ</div><div class="dw-grid2">${num.map(k => _dwFld(DW_AF_AC[k][0], `<input type="number" inputmode="decimal" step="any" min="0" value="${a[k] == null ? "" : _dwEsc(a[k])}" placeholder="${DW_AF_AC[k][2]}" ${ed ? `onchange="dwAfAcSet(${jsArg(z.id)},${jsArg(k)},this.value)"` : "disabled"}>`)).join("")}</div>
      <div class="dw-tgs">${tick.map(k => `<label class="dw-tg"><input type="checkbox" ${A[k] ? "checked" : ""} ${ed ? `onchange="dwAfAcSet(${jsArg(z.id)},${jsArg(k)},this.checked)"` : "disabled"}><span>${DW_AF_AC[k][0]} (${dwFmtLen(one.wall)} m)</span></label>`).join("")}</div>
      <div class="dw-note">${fed ? `${fed} rack${fed === 1 ? " has its cables" : "s have their cables"} from under this floor. ` : ""}Drafts of TIA-607-B bond every 4th to 6th pedestal each way.</div></div>`; }
  return `${T.some(t => t.big) ? `<div class="dw-note">${_dwEsc(T.filter(t => t.big).map(t => t.nm).join(", "))}: too large to count panel by panel.</div>` : ""}${S.length ? `<div class="dw-kv">${kv("Area", dwFmtLen(m2) + " m\u00B2")}${kv("Panels in all", _dwmFmt(dwAfPanels(S)))}${kv("Pedestals", _dwmFmt(S.filter(r => /^rfp\||^rfx\|pp\|/.test(r.k)).reduce((s, r) => s + r.q, 0)))}${kg ? kv("Weight", `\u2248 ${_dwmFmt(Math.round(kg / 10) * 10)} kg`) : ""}</div>
    <table class="dw-tbl af-o"><tbody>${h}</tbody></table>${one ? _roFacts(one).slice(0, 1).map(s => `<div class="dw-note">${_dwEsc(s)}</div>`).join("") : ""}` : ""}${ck.length ? `<div class="dw-warn">${ck.map(_dwEsc).join("<br>")}</div>` : ""}${ac}`;
}
window.dwAfOrderOpen = function(id){
  const E = _dwE, d = E && E.d; if(!d) return; const Z = (d.zones || []).filter(dwAfOk); if(!Z.length || !(dwUpm(d) > 0)) return toast(dwGsEmptyNote("rfo")); if(Z.length === 1) id = Z[0].id; if(id && !Z.some(z => z.id === id)) id = ""; const all = dwAfOrders(d), z = Z.find(q => q.id === id), has = dwAfOrderRows(d, id || "").length > 0;
  _roShow("order", `${dwSheetHead("Raised floor: order list", z ? all.find(t => t.z === z).nm + ", " + _roAbout({z, area:all.find(t => t.z === z).area}) : `${Z.length} raised floors`)}<div class="dw-body">${Z.length > 1 ? `<div class="dw-sec">${_dwFld("Floor", `<select onchange="dwAfOrderOpen(this.value)">${[["", "All of them together"]].concat(all.map(t => [t.z.id, t.nm])).map(o => `<option value="${_dwEsc(o[0])}" ${o[0] === (id || "") ? "selected" : ""}>${_dwEsc(o[1])}</option>`).join("")}</select>`, "w")}</div>` : ""}${dwAfOrderHTML(d, id || "", E.canEdit)}</div>
  <div class="dw-ft dw-ft-wrap"><button class="btn btn-secondary" onclick="dwSheetClose()">Close</button>${has ? `<button class="btn btn-secondary" onclick="dwAfOrderCopy(${jsArg(id || "")})">Copy</button><button class="btn btn-secondary" onclick="dwAfOrderXls(${jsArg(id || "")})">Excel</button><button class="btn btn-primary" onclick="dwAfOrderPdf(${jsArg(id || "")})">\u2B07 PDF, A4</button>` : ""}</div>`, {wide:true});
};
// As plain words, to be sent as a message
function dwAfOrderText(d, id){ const out = [[d.sheetNo, dwTitleOf(d)].filter(Boolean).join(", ")]; dwAfOrderRows(d, id).forEach(r => { if(r.sec != null) out.push("", r.sec); else if(r.gr) out.push("", r.gr); else if(Array.isArray(r)) out.push(`\u2022 ${r[4]} ${r[3]}: ${r[1]}${r[2] ? `, ${r[2]}` : ""}${r[5] ? ` (${r[5]})` : ""}`); }); return out.join("\n").trim(); }
window.dwAfOrderCopy = function(id){ const E = _dwE; if(E) return copyValue(dwAfOrderText(E.d, id || ""), "Order list"); };
window.dwAfAcSet = function(id, k, v){
  const E = _dwE, z = E && E.canEdit && _roZone(id), D = DW_AF_AC[k]; if(!z || !D) return; const c = Object.assign({}, (z.af || {}).ac); if(!D[1]){ if(v) c[k] = 1; else delete c[k]; } else { const n = parseFloat(String(v).replace(",", ".")); if(n > 0) c[k] = Math.min(D[1], /^(sp|pp|gl)$/.test(k) ? n : Math.max(1, Math.round(n))); else delete c[k]; }
  dwEdBegin(); const a = Object.assign({}, z.af); if(Object.keys(c).length) a.ac = c; else delete a.ac; z.af = a; if(!Object.keys(a).length) delete z.af; dwEdChanged(); dwEdPanelSoon(); dwAfOrderOpen(id);
};
Object.assign(window, {DW_AF_AC, dwAfWayPic, dwAfWayHTML, dwAfWayNotes, dwAfSitHTML, dwAfAc, dwAfWallLen, dwAfEarth, dwAfWayM, dwAfExtra, dwAfOrder, dwAfOrders, dwAfOrderSum, dwAfPanels, dwAfOrderRows, dwAfOrderWays, dwAfOrderPages, dwAfFed, dwAfOrderHTML, dwAfOrderText});
