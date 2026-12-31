// ═══════════════════════════════════════════════════════════════════════════
// 79 · DRAWINGS — ALL THAT AUTOCAD SHOWS (v350)
// Until v349 a multileader (the label with an arrow, "CAM-12"), a multiline, a
// wipeout, a picture's frame, a construction line and every object of another
// program (Architecture, MEP, Civil 3D) were kept as read and never drawn.
// Here they are worked out from the codes that were kept, so drawings imported
// before show them too, without a new import.
//   _dwCxDec    one such object as lines, fills, texts and blocks
//   _dwCxProxy  the picture that AutoCAD keeps with objects of other programs
//   _dwCxObjs   the OBJECTS part of the file: what lies over what, line ends
//               of multilines, names of pictures
//   _dwCxHide   what a wipeout or a text's mask covers
//   dwMiss…     what cannot be shown, with its count and what to do in AutoCAD
// The functions up to "ON SCREEN" also run in the workers (27, 35, 77).
// ═══════════════════════════════════════════════════════════════════════════

// Kinds kept with their codes (t "X") that _dwCxDec draws.
var DW_CX = {MULTILEADER:1, MLEADER:1, MLINE:1, WIPEOUT:1, IMAGE:1, XLINE:1, RAY:1, OLE2FRAME:1};

// What a kept object draws: {k:"p"} a line (f 1 filled, 3 covers what lies under it), {k:"m"} a text of several
// lines as t "M", {k:"t"} one line of text, {k:"i"} a block, {k:"x"} a line without an end. tb: {n:{e:[…]}} the
// blocks, to find one by its attributes where only their handles are known.
function _dwCxDec(e, blocks){
  if(e.it) return e.it;                                             // worked out when it was read (_dwCxProxy)
  var g = e.g || [], v = e.v || [], F = function(i){ var n = parseFloat(v[i]); return n === n && isFinite(n) ? n : 0; };
  switch(e.et){
    case "MULTILEADER": case "MLEADER": return _dwCxMl(g, v, e.hb || {}, blocks);
    case "MLINE": return _dwCxMline(g, v, e.cp | 0);
    case "WIPEOUT": case "IMAGE": return _dwCxClip(g, v, e.et);
    case "XLINE": case "RAY": {
      var x = {k:"x", x:0, y:0, dx:0, dy:0, ray:e.et === "RAY" ? 1 : 0};
      for(var i = 0; i < g.length; i++){ if(g[i] === 10) x.x = F(i); else if(g[i] === 20) x.y = F(i); else if(g[i] === 11) x.dx = F(i); else if(g[i] === 21) x.dy = F(i); }
      return x.dx || x.dy ? [x] : [];
    }
    case "OLE2FRAME": {
      var c = {}; for(var j = 0; j < g.length; j++) if((g[j] === 10 || g[j] === 20 || g[j] === 11 || g[j] === 21) && c[g[j]] === undefined) c[g[j]] = F(j);
      return c[10] !== undefined && c[11] !== undefined ? [{k:"p", p:[c[10], c[20], c[11], c[20], c[11], c[21], c[10], c[21]], z:1, f:0}] : [];
    }
  }
  return [];
}
// AutoCAD's colour in one number: by layer null, by block 0, else its index (a true colour: the nearest)
function _dwCxCol(s){
  var n = parseInt(s, 10) >>> 0, t = n >>> 24;
  if(t === 0xC1) return 0; if(t === 0xC3) return (n & 255) === 256 ? null : (n & 255); if(t === 0xC2) return _dwCxAci(n & 0xFFFFFF);
  return null;
}
function _dwCxAci(rgb){
  var r = rgb >> 16 & 255, g = rgb >> 8 & 255, b = rgb & 255, best = 7, bd = Infinity, t = function(i, R, G, B){ var d = (R - r) * (R - r) + (G - g) * (G - g) + (B - b) * (B - b); if(d < bd){ bd = d; best = i; } };
  [[1, 255, 0, 0], [2, 255, 255, 0], [3, 0, 255, 0], [4, 0, 255, 255], [5, 0, 0, 255], [6, 255, 0, 255], [7, 255, 255, 255], [7, 0, 0, 0], [8, 128, 128, 128], [9, 192, 192, 192], [250, 51, 51, 51], [251, 80, 80, 80], [252, 105, 105, 105], [253, 130, 130, 130], [254, 190, 190, 190]].forEach(function(q){ t(q[0], q[1], q[2], q[3]); });
  for(var i = 10; i < 250; i++){
    var h = Math.floor((i - 10) / 10) * 15, j = (i - 10) % 10, V = [1, 1, 0.8, 0.8, 0.6, 0.6, 0.5, 0.5, 0.3, 0.3][j], S = j % 2 ? 0.5 : 1, f = function(n){ var k = (n + h / 60) % 6; return 255 * (V - V * S * Math.max(0, Math.min(k, 4 - k, 1))); };
    t(i, f(5), f(3), f(1));
  }
  return best;
}
// ── The multileader: its text or block, each arrow with its line, and the landing ──
function _dwCxMl(g, v, hb, blocks){
  var F = function(i){ var n = parseFloat(v[i]); return n === n && isFinite(n) ? n : 0; }, I = function(i){ return parseInt(v[i], 10) || 0; }, H = function(i){ return String(v[i] || "").trim().toUpperCase(); };
  var C = {h:0, as:0, gap:0, sc:1, m:null, b:null, L:[], w:0, dir:[1, 0]}, O = {ty:1, dog:1, arr:"", fr:0, at:{}, la:1, ra:1, co:null, ah:{}, bb:""}, at = 0, past = false, L = null, W = null, tx = 0, ty = 0, in_ = "", ai = 0, bh = "", i, c;
  for(i = 0; i < g.length; i++){
    c = g[i];
    if(c >= 300 && c < 306){
      var s = String(v[i] || "").trim();
      if(c === 300 && s.slice(0, 12) === "CONTEXT_DATA"){ at = 1; continue; }
      if(c === 302 && at === 1 && s.slice(0, 7) === "LEADER{"){ L = {W:[], x:0, y:0, dx:0, dy:0, l:0, has:0, v:0}; at = 2; in_ = ""; continue; }
      if(c === 304 && at === 2 && s.slice(0, 11) === "LEADER_LINE"){ W = {p:[], i:0, co:null, ty:null, as:0, ah:""}; at = 3; continue; }
      if(c === 305 && at === 3){ L.W.push(W); at = 2; continue; }
      if(c === 303 && at === 2){ C.L.push(L); at = 1; continue; }
      if(c === 301 && at === 1){ at = 0; past = true; continue; }
    }
    if(at === 3){
      if(c === 10) tx = F(i); else if(c === 20) W.p.push(tx, F(i)); else if(c === 91) W.i = I(i); else if(c === 92) W.co = _dwCxCol(v[i]); else if(c === 170) W.ty = I(i); else if(c === 40) W.as = F(i); else if(c === 341) W.ah = H(i); else if(c === 93) W.fl = I(i);
    } else if(at === 2){
      if(c === 10) L.x = F(i); else if(c === 20) L.y = F(i); else if(c === 11) L.dx = F(i); else if(c === 21) L.dy = F(i); else if(c === 40) L.l = F(i); else if(c === 290) L.has = I(i); else if(c === 271) L.v = I(i);
    } else if(at === 1){
      if(c === 290 && !in_){ if(I(i)){ in_ = "m"; C.m = {s:"", x:0, y:0, dx:1, dy:0, r:0, wd:0, ls:1, al:1, c:null, bg:0, bs:1.5}; } }
      else if(c === 296){ if(I(i)){ in_ = "b"; C.b = {h:"", x:0, y:0, sx:1, sy:1, r:0, c:null}; } else in_ = "x"; }
      else if(in_ === "m"){
        var M = C.m;
        if(c === 304) M.s += v[i]; else if(c === 12) M.x = F(i); else if(c === 22) M.y = F(i); else if(c === 13) M.dx = F(i); else if(c === 23) M.dy = F(i); else if(c === 43) M.wd = F(i); else if(c === 45) M.ls = F(i) || 1;
        else if(c === 171) M.al = I(i); else if(c === 90) M.c = _dwCxCol(v[i]); else if(c === 292) M.bg = I(i); else if(c === 141) M.bs = F(i) || 1.5;
      } else if(in_ === "b"){
        var K = C.b;
        if(c === 341) K.h = H(i); else if(c === 15) K.x = F(i); else if(c === 25) K.y = F(i); else if(c === 16) K.sx = F(i) || 1; else if(c === 26) K.sy = F(i) || 1; else if(c === 46) K.r = F(i); else if(c === 93) K.c = _dwCxCol(v[i]);
        else if(c === 110) in_ = "x";
      } else if(!in_){ if(c === 40) C.sc = F(i) || 1; else if(c === 41) C.h = F(i); else if(c === 140) C.as = F(i); else if(c === 145) C.gap = F(i); }
    } else if(past){
      if(c === 170) O.ty = I(i); else if(c === 91) O.co = _dwCxCol(v[i]); else if(c === 291) O.dog = I(i); else if(c === 342) O.arr = H(i); else if(c === 292) O.fr = I(i); else if(c === 173) O.la = I(i); else if(c === 95) O.ra = I(i);
      else if(c === 344) O.bb = H(i); else if(c === 94) ai = I(i); else if(c === 345) O.ah[ai] = H(i); else if(c === 330) bh = H(i); else if(c === 302 && bh) O.at[bh] = String(v[i] || "");
    }
  }
  var out = [], line = function(p, co, z, f){ if(p.length >= 4) out.push({k:"p", p:p, z:z ? 1 : 0, f:f || 0, c:co}); }, T = null;
  // the text, with its mask and frame
  if(C.m && C.m.s.trim() && C.h > 0){
    var m = C.m, r = Math.atan2(m.dy, m.dx) * 180 / Math.PI;
    T = {s:m.s, x:m.x, y:m.y, h:C.h, r:r, at:m.al >= 1 && m.al <= 3 ? m.al : 1, lsf:m.ls};
    if(m.wd > 0) T.wd = m.wd * C.sc;
    if(m.bg || O.fr){ var q = _dwCxBox(T, m.bg ? (m.bs - 1) * C.h : 0), q2 = O.fr ? _dwCxBox(T, C.gap || 0.4 * C.h) : null; if(m.bg) out.push({k:"p", p:q2 || q, z:1, f:3, c:null, x:1}); if(q2) line(q2, O.co, 1); }
  }
  C.L.forEach(function(l){
    var d = Math.hypot(l.dx, l.dy), land = l.v ? null : d > 0 && l.l > 0 ? [l.x + l.dx / d * l.l, l.y + l.dy / d * l.l] : null;
    l.W.forEach(function(w){
      var ty = w.ty !== null && (w.fl & 1) ? w.ty : O.ty; if(!ty) return;
      var p = w.p.slice(), co = w.co === 0 || w.co === null ? O.co : w.co, as = (w.fl & 16) && w.as > 0 ? w.as * C.sc : C.as; if(p.length < 2) return;
      if(land && !(O.dog && ty === 1)) p.push(land[0], land[1]); else { p.push(l.x, l.y); if(land) p.push(land[0], land[1]); }
      for(var k = p.length - 2; k >= 2; k -= 2) if(Math.hypot(p[k] - p[k - 2], p[k + 1] - p[k - 1]) < 1e-9) p.splice(k, 2);
      if(p.length < 4) return;
      var L1 = Math.hypot(p[2] - p[0], p[3] - p[1]), ah = O.ah[w.i] || O.arr, an = ah && ah !== "0" ? hb[ah] : "", ux = (p[0] - p[2]) / L1, uy = (p[1] - p[3]) / L1;
      if(as > 0 && L1 > 2 * as){
        if(an && !(blocks && !blocks[an]) && !/^_?none$/i.test(an)) out.push({k:"i", n:an, x:p[0], y:p[1], sx:as, sy:as, r:Math.atan2(uy, ux) * 180 / Math.PI, c:co});
        else if(!/^_?none$/i.test(an || "")) out.push({k:"p", p:[p[0], p[1], p[0] - as * ux - as / 6 * uy, p[1] - as * uy + as / 6 * ux, p[0] - as * ux + as / 6 * uy, p[1] - as * uy - as / 6 * ux], z:1, f:1, c:co});
        if(!/^_?(none|oblique|archtick|small|dotsmall|integral)$/i.test(an || "")){ p[0] -= as * ux; p[1] -= as * uy; }
      }
      line(ty === 2 && p.length > 4 ? _dwCxCurve(p) : p, co, 0);
    });
    // "underline the text": the landing runs on under it
    if(T && land){
      var b = _dwCxBox(T, 0), left = (T.x - land[0]) * l.dx + (T.y - land[1]) * l.dy >= 0 || T.at !== 1, ul = l.dx > 0 ? O.la : O.ra, w = Math.hypot(b[2] - b[0], b[3] - b[1]);
      if(ul === 5 || ul === 6 || ul === 8) line([land[0], land[1], land[0] + l.dx / d * (w + C.gap), land[1] + l.dy / d * (w + C.gap)], O.co, 0);
    }
  });
  if(T) out.push({k:"m", e:T, c:C.m.c});
  // the block with its attributes ("camera number in a circle")
  if(C.b){
    var h = C.b.h && C.b.h !== "0" ? C.b.h : O.bb, n = hb[h] || "", ids = Object.keys(O.at);
    if(!n && blocks && ids.length) for(var bn in blocks) if(blocks[bn].e && blocks[bn].e.some(function(q){ return q.t === "AD" && ids.indexOf(String(q.id).toUpperCase()) >= 0; })){ n = bn; break; }
    if(n) out.push({k:"i", n:n, x:C.b.x, y:C.b.y, sx:C.b.sx, sy:C.b.sy, r:C.b.r * 180 / Math.PI, c:C.b.c, av:O.at});
    else ids.forEach(function(id, k){ if(O.at[id].trim()) out.push({k:"t", x:C.b.x, y:C.b.y - k * 1.6 * (C.h || C.as || 1), h:C.h || C.as || 1, r:0, al:"c", va:"m", s:O.at[id], c:null}); });
  }
  return out;
}
// The four corners around a text of several lines, d wider on each side.
function _dwCxBox(T, d){
  var R = _dwCMtext({t:"M", s:T.s, x:0, y:0, h:T.h, r:0, at:T.at, wd:T.wd, lsf:T.lsf}), x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity, em = T.h / 0.72;
  R.forEach(function(t){ var w = typeof dwTextEm === "function" ? dwTextEm(t.s, false) * em : t.s.length * T.h * 0.7, x = t.al === "l" ? 0 : t.al === "c" ? -w / 2 : -w; x0 = Math.min(x0, x); x1 = Math.max(x1, x + w); y0 = Math.min(y0, t.y - T.h * 0.25); y1 = Math.max(y1, t.y + T.h * 1.02); });
  if(!isFinite(x0)) x0 = x1 = y0 = y1 = 0;
  x0 -= d; y0 -= d; x1 += d; y1 += d;
  var a = (T.r || 0) * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), P = function(x, y){ return [T.x + x * c - y * s, T.y + x * s + y * c]; };
  return P(x0, y0).concat(P(x1, y0), P(x1, y1), P(x0, y1));
}
// A smooth line through points, for multileaders with curved lines.
function _dwCxCurve(p){
  var o = [p[0], p[1]], n = p.length / 2, X = function(i){ return p[2 * Math.max(0, Math.min(n - 1, i))]; }, Y = function(i){ return p[2 * Math.max(0, Math.min(n - 1, i)) + 1]; };
  for(var i = 0; i + 1 < n; i++) for(var k = 1; k <= 10; k++){ var t = k / 10, a = t * t, b = a * t, f = function(P){ return 0.5 * (2 * P(i) + (P(i + 1) - P(i - 1)) * t + (2 * P(i - 1) - 5 * P(i) + 4 * P(i + 1) - P(i + 2)) * a + (3 * P(i) - P(i - 1) - 3 * P(i + 1) + P(i + 2)) * b); }; o.push(f(X), f(Y)); }
  return o;
}
// ── The multiline: every element between its corners, with the pieces that were cut out left open ──
// cp: AutoCAD's flags of its style (16 and 256 square ends, 64 and 1024 round ones, 2 joints shown)
function _dwCxMline(g, v, cp){
  var F = function(i){ var n = parseFloat(v[i]); return n === n && isFinite(n) ? n : 0; }, V = [], q = null, fl = 0, need = 0, i, c;
  for(i = 0; i < g.length; i++){
    c = g[i];
    if(c === 71 && !q) fl = parseInt(v[i], 10) || 0;
    else if(c === 11){ q = {x:F(i), y:0, dx:1, dy:0, mx:0, my:1, e:[]}; V.push(q); need = 0; }
    else if(!q) continue;
    else if(c === 21) q.y = F(i); else if(c === 12) q.dx = F(i); else if(c === 22) q.dy = F(i); else if(c === 13) q.mx = F(i); else if(c === 23) q.my = F(i);
    else if(c === 74){ need = parseInt(v[i], 10) || 0; q.e.push([]); }
    else if(c === 41 && need > 0){ q.e[q.e.length - 1].push(F(i)); need--; }
  }
  var out = [], n = V.length, ne = n ? V[0].e.length : 0, z = (fl & 2) && n > 2, P = function(a, k){ var o = a.e[k] && a.e[k].length ? a.e[k][0] : 0; return [a.x + a.mx * o, a.y + a.my * o]; }, lo = 0, hi = 0;
  if(n < 2 || !ne) return out;
  for(var k = 0; k < ne; k++){
    var o0 = (V[0].e[k] || [0])[0] || 0; if(o0 < ((V[0].e[lo] || [0])[0] || 0)) lo = k; if(o0 > ((V[0].e[hi] || [0])[0] || 0)) hi = k;
    var run = [];
    for(i = 0; i < (z ? n : n - 1); i++){
      var a = V[i], b = V[(i + 1) % n], A = P(a, k), B = P(b, k), E = a.e[k] || [], L = Math.hypot(B[0] - A[0], B[1] - A[1]), at = function(s){ return [A[0] + (B[0] - A[0]) * s / L, A[1] + (B[1] - A[1]) * s / L]; };
      if(!(L > 0)) continue;
      // E: [distance across, start, cut, start again, cut …] along this piece
      var S = E.slice(1), t = 0; if(!S.length) S = [0]; if(S.length < 2 && Math.abs(S[0]) < 1e-9) S = [0];
      for(var j = 0; j < S.length; j += 2){
        var s0 = Math.max(0, S[j]), s1 = j + 1 < S.length ? Math.min(L, S[j + 1]) : L; if(!(s1 > s0 + 1e-9)) continue;
        var p0 = at(s0), p1 = at(s1);
        if(run.length && s0 < 1e-9 && Math.hypot(run[run.length - 2] - p0[0], run[run.length - 1] - p0[1]) < 1e-6 * L) run.push(p1[0], p1[1]);
        else { if(run.length >= 4) out.push({k:"p", p:run, z:0, f:0, c:null}); run = [p0[0], p0[1], p1[0], p1[1]]; }
        t = s1;
      }
      if(t < L - 1e-6 * L){ if(run.length >= 4) out.push({k:"p", p:run, z:0, f:0, c:null}); run = []; }
    }
    if(run.length >= 4){
      var m = run.length, all = z && Math.hypot(run[0] - run[m - 2], run[1] - run[m - 1]) < 1e-9 * (1 + Math.abs(run[0]) + Math.abs(run[1]));
      if(all) run.length = m - 2;
      out.push({k:"p", p:run, z:all ? 1 : 0, f:0, c:null});
    }
  }
  if(ne > 1){
    var cap = function(q, r, dir){ var A = P(q, lo), B = P(q, hi); if(!r) out.push({k:"p", p:[A[0], A[1], B[0], B[1]], z:0, f:0, c:null}); else { var cx = (A[0] + B[0]) / 2, cy = (A[1] + B[1]) / 2, ux = (A[0] - cx), uy = (A[1] - cy), R = Math.hypot(ux, uy), s = ux * q.dy - uy * q.dx > 0 ? 1 : -1, p = []; for(var h = 0; h <= 12; h++){ var w = Math.PI * h / 12, co = Math.cos(w), si = Math.sin(w); p.push(cx + ux * co + dir * R * q.dx * si, cy + uy * co + dir * R * q.dy * si); } out.push({k:"p", p:p, z:0, f:0, c:null}); } };
    if(!z){
      if(!(fl & 4)){ if(cp & 16) cap(V[0], 0); if(cp & 64) cap(V[0], 1, -1); }
      if(!(fl & 8)){ var e = V[n - 1]; e.dx = V[n - 2].dx; e.dy = V[n - 2].dy; if(cp & 256) cap(e, 0); if(cp & 1024) cap(e, 1, 1); }
    }
    if(cp & 2) for(i = z ? 0 : 1; i < (z ? n : n - 1); i++) cap(V[i], 0);
  }
  return out;
}
// ── The outline of a wipeout or a picture ──
function _dwCxClip(g, v, et){
  var F = function(i){ var n = parseFloat(v[i]); return n === n && isFinite(n) ? n : 0; }, c = {}, P = [], ty = 1, x = 0, on = 0, i, k;
  for(i = 0; i < g.length; i++){
    k = g[i];
    if(k === 14) x = F(i); else if(k === 24) P.push(x, F(i)); else if(k === 71) ty = parseInt(v[i], 10) || 1; else if(k === 280) on = parseInt(v[i], 10) || 0;
    else if((k >= 10 && k <= 13 || k >= 20 && k <= 23) && c[k] === undefined) c[k] = F(i);
  }
  var ux = c[11] || 0, uy = c[21] || 0, wx = c[12] || 0, wy = c[22] || 0, w = c[13] || 1, h = c[23] || 1;
  if(P.length < 4 || (et === "IMAGE" && !on)) P = [-0.5, -0.5, w - 0.5, h - 0.5];
  if(P.length === 4) P = [P[0], P[1], P[2], P[1], P[2], P[3], P[0], P[3]];
  var n = P.length; if(n > 6 && Math.abs(P[0] - P[n - 2]) < 1e-9 && Math.abs(P[1] - P[n - 1]) < 1e-9) P.length = n - 2;
  var o = []; for(i = 0; i < P.length; i += 2){ var a = P[i] + 0.5, b = h - P[i + 1] - 0.5; o.push((c[10] || 0) + ux * a + wx * b, (c[20] || 0) + uy * a + wy * b); }
  return [{k:"p", p:o, z:1, f:et === "WIPEOUT" ? 3 : 0, c:null}];
}

// ── The picture AutoCAD keeps with an object of another program ──
// The bytes that belong to the picture (codes 310 after a length in 160 or 92), as text of hexadecimal digits.
function _dwCxHex(n, code, val){
  var s = "", left = 0;
  for(var i = 0; i < n; i++){
    var c = code(i);
    if(c === 160 || c === 92){ if(s) break; left = (parseInt(val(i), 10) || 0) * 2; }
    else if(c === 310 && left > 0){ var t = String(val(i)).trim(); if(t.length > left) t = t.slice(0, left); s += t; left -= t.length; }
  }
  return s;
}
function _dwCxProxy(hex){
  var n = hex.length >> 1, B = new Uint8Array(n), i, out = [];
  for(i = 0; i < n; i++) B[i] = parseInt(hex.substr(2 * i, 2), 16);
  var D = new DataView(B.buffer), p = 8, M = [], col = null, fill = false;
  var tr = function(x, y, z){ for(var k = M.length - 1; k >= 0; k--){ var m = M[k], X = m[0] * x + m[1] * y + m[2] * z + m[3], Y = m[4] * x + m[5] * y + m[6] * z + m[7], Z = m[8] * x + m[9] * y + m[10] * z + m[11]; x = X; y = Y; z = Z; } return [x, y]; };
  var put = function(P, z, f){ var o = []; for(var k = 0; k + 2 < P.length + 0; k += 3){ var q = tr(P[k], P[k + 1], P[k + 2]), m = o.length; if(!(isFinite(q[0]) && isFinite(q[1]))) continue; if(m && Math.abs(o[m - 2] - q[0]) < 1e-12 && Math.abs(o[m - 1] - q[1]) < 1e-12) continue; o.push(q[0], q[1]); } if(o.length >= 4) out.push({k:"p", p:o, z:z ? 1 : 0, f:f ? 1 : 0, c:col}); };
  while(p + 8 <= n && out.length < 20000){
    var sz = D.getUint32(p, true), ty = D.getUint32(p + 4, true), a = p + 8, e = p + sz;
    if(sz < 8 || e > n) break;
    var f = function(){ var x = D.getFloat64(a, true); a += 8; return x; }, u = function(){ var x = D.getUint32(a, true); a += 4; return x; }, V = function(k){ var P = []; while(k-- > 0) P.push(f(), f(), f()); return P; };
    // a circle or an arc in its own plane: centre, radius, the plane's upward line, where it starts, how far it turns
    var round = function(c, r, N, S, sw, z, r2){
      var l = Math.hypot(N[0], N[1], N[2]) || 1, W = [N[0] / l, N[1] / l, N[2] / l], s = S; if(!s){ s = Math.abs(W[2]) > 0.9 ? [1, 0, 0] : [-W[1], W[0], 0]; } l = Math.hypot(s[0], s[1], s[2]) || 1; s = [s[0] / l, s[1] / l, s[2] / l];
      var t = [W[1] * s[2] - W[2] * s[1], W[2] * s[0] - W[0] * s[2], W[0] * s[1] - W[1] * s[0]], k = Math.max(2, Math.min(96, Math.ceil(Math.abs(sw) / (Math.PI / 24)))), P = []; if(r2 === undefined) r2 = r;
      for(var j = 0; j < (z ? k : k + 1); j++){ var w = sw * j / k, co = r * Math.cos(w), si = r2 * Math.sin(w); P.push(c[0] + s[0] * co + t[0] * si, c[1] + s[1] * co + t[1] * si, c[2] + s[2] * co + t[2] * si); } put(P, z, fill && z);
    };
    var three = function(P, arc){
      var x1 = P[0], y1 = P[1], x2 = P[3], y2 = P[4], x3 = P[6], y3 = P[7], d = 2 * (x1 * (y2 - y3) + x2 * (y3 - y1) + x3 * (y1 - y2)); if(Math.abs(d) < 1e-12) return arc ? put(P, 0) : null;
      var s1 = x1 * x1 + y1 * y1, s2 = x2 * x2 + y2 * y2, s3 = x3 * x3 + y3 * y3, cx = (s1 * (y2 - y3) + s2 * (y3 - y1) + s3 * (y1 - y2)) / d, cy = (s1 * (x3 - x2) + s2 * (x1 - x3) + s3 * (x2 - x1)) / d, r = Math.hypot(x1 - cx, y1 - cy);
      if(!arc) return round([cx, cy, P[2]], r, [0, 0, 1], null, 2 * Math.PI, 1);
      var a0 = Math.atan2(y1 - cy, x1 - cx), a1 = Math.atan2(y3 - cy, x3 - cx), s = d > 0 ? 1 : -1, sw = s * (a1 - a0); while(sw <= 0) sw += 2 * Math.PI; round([cx, cy, P[2]], r, [0, 0, s], [Math.cos(a0), Math.sin(a0), 0], sw, 0);
    };
    var str = function(wide){ var s = "", b = a; if(wide){ while(b + 1 < e){ var c = B[b] | B[b + 1] << 8; b += 2; if(!c) break; s += String.fromCharCode(c); } } else { while(b < e && B[b]) s += String.fromCharCode(B[b++]); b++; try{ s = new TextDecoder("utf-8", {fatal:true}).decode(Uint8Array.from(s, function(c){ return c.charCodeAt(0); })); }catch(x){} } a = p + 8 + Math.ceil((b - p - 8) / 4) * 4; return s; };
    var text = function(o, dir, s, h){ if(!String(s).trim() || !(h > 0)) return; var A = tr(o[0], o[1], o[2]), Q = tr(o[0] + dir[0] * h, o[1] + dir[1] * h, o[2] + dir[2] * h), L = Math.hypot(Q[0] - A[0], Q[1] - A[1]); if(!(L > 0)) return; out.push({k:"t", x:A[0], y:A[1], h:M.length ? L / (Math.hypot(dir[0], dir[1], dir[2]) || 1) : h, r:Math.atan2(Q[1] - A[1], Q[0] - A[0]) * 180 / Math.PI, al:"l", va:"b", s:s, c:col}); };
    try{
      var P, c, r, N, S, j, k;
      switch(ty){
        case 2: c = V(1); r = f(); N = V(1); round(c, r, N, null, 2 * Math.PI, 1); fill = false; break;
        case 3: three(V(3), false); fill = false; break;
        case 4: c = V(1); r = f(); N = V(1); S = V(1); round(c, r, N, S, f(), 0); fill = false; break;
        case 5: three(V(3), true); fill = false; break;
        case 6: put(V(Math.min(u(), (e - a) / 24)), 0); fill = false; break;
        case 32: put(V(Math.min(u(), (e - a) / 24)), 0); fill = false; break;
        case 7: put(V(Math.min(u(), (e - a) / 24)), 1, fill); fill = false; break;
        case 8: { var R = u(), Cn = u(); if(R * Cn > 40000 || R * Cn * 24 > e - a) break; P = V(R * Cn); for(j = 0; j < R; j++) put(P.slice(3 * j * Cn, 3 * (j + 1) * Cn), 0); for(k = 0; k < Cn; k++){ var q = []; for(j = 0; j < R; j++) q.push(P[3 * (j * Cn + k)], P[3 * (j * Cn + k) + 1], P[3 * (j * Cn + k) + 2]); put(q, 0); } break; }
        case 9: {
          var nv = u(); if(nv * 24 > e - a) break; P = V(nv); var nf = u(), seen = {}, rd = 0;
          while(rd < nf && a + 4 <= e){ var m = Math.abs(D.getInt32(a, true)); a += 4; rd += 1 + m; if(a + 4 * m > e) break; var X = []; for(j = 0; j < m; j++) X.push(u()); for(j = 0; j < m; j++){ var A1 = X[j], B1 = X[(j + 1) % m], ky = Math.min(A1, B1) * 1048576 + Math.max(A1, B1); if(seen[ky] || A1 >= nv || B1 >= nv) continue; seen[ky] = 1; put([P[3 * A1], P[3 * A1 + 1], P[3 * A1 + 2], P[3 * B1], P[3 * B1 + 1], P[3 * B1 + 2]], 0); } }
          break;
        }
        case 10: case 36: { var o1 = V(1); V(1); var d1 = V(1), h1 = f(); f(); f(); text(o1, d1, str(ty === 36), h1); break; }
        case 11: case 38: { var o2 = V(1); V(1); var d2 = V(1), s2 = str(ty === 38); u(); u(); text(o2, d2, s2, f()); break; }
        case 14: col = u(); if(col >= 256) col = null; break;
        case 20: fill = !!u(); break;
        case 22: col = _dwCxCol(String(u())); break;
        case 29: case 30: { var m4 = []; for(j = 0; j < 16; j++) m4.push(f()); M.push(m4); break; }
        case 31: M.pop(); break;
        case 33: _dwCxLwp(B, a, e, function(v, b, w, z){ var q = _dwCxPl(v, b, z), o = [], j2; for(j2 = 0; j2 < q.length; j2 += 2){ var t = tr(q[j2], q[j2 + 1], 0); o.push(t[0], t[1]); } if(o.length >= 4) out.push({k:"p", p:o, z:z ? 1 : 0, f:0, c:col}); }); break;
        case 44: { c = V(1); N = V(1); var r1 = f(), r2 = f(), t0 = f(), t1 = f(), ax = f(); var sw = t1 - t0; while(sw <= 0) sw += 2 * Math.PI; var Q2 = []; for(j = 0; j <= 48; j++){ var w2 = t0 + sw * j / 48, x2 = r1 * Math.cos(w2), y2 = r2 * Math.sin(w2); Q2.push(c[0] + x2 * Math.cos(ax) - y2 * Math.sin(ax), c[1] + x2 * Math.sin(ax) + y2 * Math.cos(ax), c[2]); } put(Q2, 0); break; }
      }
    }catch(x){}
    p = e;
  }
  return out;
}
function _dwCxPl(v, b, z){
  var n = v.length / 2, o = [v[0], v[1]], one = function(x1, y1, x2, y2, u){
    if(!u){ o.push(x2, y2); return; }
    var th = 4 * Math.atan(u), dx = x2 - x1, dy = y2 - y1, c = Math.hypot(dx, dy); if(!(c > 1e-12)){ o.push(x2, y2); return; }
    var R = c / (2 * Math.sin(th / 2)), h = R * Math.cos(th / 2), cx = (x1 + x2) / 2 - dy / c * h, cy = (y1 + y2) / 2 + dx / c * h, a = Math.atan2(y1 - cy, x1 - cx), k = Math.max(2, Math.ceil(Math.abs(th) / (Math.PI / 24)));
    for(var j = 1; j <= k; j++) o.push(cx + Math.abs(R) * Math.cos(a + th * j / k), cy + Math.abs(R) * Math.sin(a + th * j / k));
  };
  for(var i = 0; i + 1 < n; i++) one(v[2 * i], v[2 * i + 1], v[2 * i + 2], v[2 * i + 3], b[i]);
  if(z && b[n - 1]){ one(v[2 * n - 2], v[2 * n - 1], v[0], v[1], b[n - 1]); o.length -= 2; }
  return o;
}
// A polyline as DWG packs it, bit by bit.
function _dwCxLwp(B, a, e, done){
  var at = a * 8, bit = function(){ if(at >> 3 >= e) throw new Error("end"); var x = B[at >> 3] >> (7 - (at & 7)) & 1; at++; return x; }, bits = function(n){ var x = 0; while(n-- > 0) x = x * 2 + bit(); return x; }, by = function(){ return bits(8); };
  var T = new DataView(new ArrayBuffer(8)), rd = function(){ for(var i = 0; i < 8; i++) T.setUint8(i, by()); return T.getFloat64(0, true); }, rl = function(){ var x = by(); x += by() * 256; x += by() * 65536; x += by() * 16777216; return x; };
  var bs = function(){ var c = bits(2); return c === 0 ? by() + by() * 256 : c === 1 ? by() : c === 2 ? 0 : 256; }, bl = function(){ var c = bits(2); return c === 0 ? rl() : c === 1 ? by() : c === 2 ? 0 : 256; }, bd = function(){ var c = bits(2); return c === 0 ? rd() : c === 1 ? 1 : 0; };
  var dd = function(d){ var c = bits(2), i; if(c === 0) return d; if(c === 3) return rd(); T.setFloat64(0, d, true); if(c === 1) for(i = 0; i < 4; i++) T.setUint8(i, by()); else [4, 5, 0, 1, 2, 3].forEach(function(k){ T.setUint8(k, by()); }); return T.getFloat64(0, true); };
  rl(); var fl = bs(), w = 0; if(fl & 4) w = bd(); if(fl & 8) bd(); if(fl & 2) bd(); if(fl & 1){ bd(); bd(); bd(); }
  var n = bl(), nb = 0, ni = 0, nw = 0, i; if(!(n > 0) || n > 200000) return; if(fl & 16) nb = bl(); if(fl & 1024) ni = bl(); if(fl & 32) nw = bl();
  var v = [rd(), rd()]; for(i = 1; i < n; i++){ v.push(dd(v[2 * i - 2])); v.push(dd(v[2 * i - 1])); }
  var b = []; for(i = 0; i < n; i++) b.push(i < nb ? bd() : 0);
  done(v, b, w, !!(fl & 512));
}

// ── The OBJECTS part: C, Sx as in the readers; from s to e ──
// ord: the place of an object in what lies over what (only where it is not the place of its handle)
function _dwCxObjs(C, Sx, s, e, R){
  R = R || {ord:null, ml:{}, img:[], n:0};
  for(var x = s; x < e; x++){
    if(C[x] !== 0) continue;
    var t = Sx(x).trim(); if(t !== "SORTENTSTABLE" && t !== "MLINESTYLE" && t !== "IMAGEDEF") continue;
    var y = x + 1, h = "", nm = null, f = 0;
    for(; y < e && C[y] !== 0; y++){
      var c = C[y];
      if(t === "SORTENTSTABLE"){ if(c === 331) h = Sx(y).trim().toUpperCase(); else if(c === 5 && h){ var k = Sx(y).trim().toUpperCase(); if(k !== h && R.n < 600000){ if(!R.ord) R.ord = new Map(); R.ord.set(h, parseInt(k, 16) || 0); R.n++; } h = ""; } }
      else if(t === "MLINESTYLE"){ if(c === 2 && nm === null) nm = Sx(y).trim(); else if(c === 70 && !f) f = parseInt(Sx(y), 10) || 0; }
      else if(c === 1 && nm === null) nm = Sx(y).trim();
    }
    if(t === "MLINESTYLE" && nm) R.ml[nm.toUpperCase()] = f; else if(t === "IMAGEDEF" && nm) R.img.push(nm);
    x = y - 1;
  }
  return R;
}
// Objects in the order they lie over each other. id: gives an object's handle.
function _dwCxSort(L, ord, id){
  if(!ord || !ord.size || L.length < 2) return L;
  var K = L.map(function(o, i){ var h = String(id(o) || "").toUpperCase(), k = ord.get(h); return {o:o, i:i, k:k !== undefined ? k : (/^[0-9A-F]+$/.test(h) ? parseInt(h, 16) : NaN)}; });
  for(var i = 0, last = 0; i < K.length; i++){ if(K[i].k !== K[i].k) K[i].k = last; else last = K[i].k; }
  K.sort(function(a, b){ return a.k - b.k || a.i - b.i; });
  for(i = 0; i < K.length; i++) L[i] = K[i].o;
  return L;
}

// ── What a wipeout or a mask covers ──
// p: a line; Z: the shapes over it [{p, b:[x0,y0,x1,y1]}]. The parts that stay, or p itself when nothing of it is covered.
function _dwCxCut(p, z, Z){
  var x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity, i, n = p.length;
  for(i = 0; i < n; i += 2){ if(p[i] < x0) x0 = p[i]; if(p[i] > x1) x1 = p[i]; if(p[i + 1] < y0) y0 = p[i + 1]; if(p[i + 1] > y1) y1 = p[i + 1]; }
  var H = Z.filter(function(m){ return m.b[2] >= x0 && m.b[0] <= x1 && m.b[3] >= y0 && m.b[1] <= y1; }); if(!H.length) return p;
  var out = [], run = null, any = false;
  for(i = 0; i < n - (z ? 0 : 2); i += 2){
    var j = (i + 2) % n, ax = p[i], ay = p[i + 1], dx = p[j] - ax, dy = p[j + 1] - ay, T = [0, 1], q, k;
    for(q = 0; q < H.length; q++){ var P = H[q].p, m = P.length; for(k = 0; k < m; k += 2){ var l = (k + 2) % m, ex = P[l] - P[k], ey = P[l + 1] - P[k + 1], d = dx * ey - dy * ex; if(Math.abs(d) < 1e-300) continue; var t = ((P[k] - ax) * ey - (P[k + 1] - ay) * ex) / d, s = ((P[k] - ax) * dy - (P[k + 1] - ay) * dx) / d; if(t > 0 && t < 1 && s >= -1e-9 && s <= 1 + 1e-9) T.push(t); } }
    T.sort(function(a, b){ return a - b; });
    for(k = 0; k + 1 < T.length; k++){
      if(!(T[k + 1] - T[k] > 1e-9)) continue;
      var c = (T[k] + T[k + 1]) / 2, X = ax + dx * c, Y = ay + dy * c, hid = false; for(q = 0; q < H.length && !hid; q++) hid = _dwCxIn(H[q], X, Y);
      if(hid){ any = true; run = null; continue; }
      var a0 = ax + dx * T[k], b0 = ay + dy * T[k], a1 = T[k + 1] === 1 ? p[j] : ax + dx * T[k + 1], b1 = T[k + 1] === 1 ? p[j + 1] : ay + dy * T[k + 1];
      if(!run) out.push(run = [a0, b0, a1, b1]); else if(k && run.at === i){ run[run.length - 2] = a1; run[run.length - 1] = b1; } else run.push(a1, b1);
      run.at = i;
    }
  }
  return any ? out.filter(function(r){ return r.length >= 4; }) : p;
}
// Inside, and not on the edge itself: a frame drawn along the edge of a wipeout stays.
function _dwCxIn(m, x, y){
  var b = m.b; if(x <= b[0] || x >= b[2] || y <= b[1] || y >= b[3]) return false;
  var P = m.p, n = P.length, on = false, eps = 1e-4 * Math.min(b[2] - b[0], b[3] - b[1]);
  for(var i = 0, j = n - 2; i < n; j = i, i += 2){
    var xi = P[i], yi = P[i + 1], xj = P[j], yj = P[j + 1], dx = xj - xi, dy = yj - yi, L = dx * dx + dy * dy, t = L > 0 ? Math.max(0, Math.min(1, ((x - xi) * dx + (y - yi) * dy) / L)) : 0;
    if(Math.hypot(x - xi - t * dx, y - yi - t * dy) <= eps) return false;
    if((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) on = !on;
  }
  return on;
}
function _dwCxShape(p){ var b = [Infinity, Infinity, -Infinity, -Infinity]; for(var i = 0; i < p.length; i += 2){ if(p[i] < b[0]) b[0] = p[i]; if(p[i] > b[2]) b[2] = p[i]; if(p[i + 1] < b[1]) b[1] = p[i + 1]; if(p[i + 1] > b[3]) b[3] = p[i + 1]; } return {p:p, b:b}; }
// Is a text covered: its middle and both its ends lie under one shape.
function _dwCxUnder(t, Z){
  var w = 0.62 * t.h * Math.max(1, String(t.s).length), a = (t.r || 0) * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), o = t.al === "c" ? -w / 2 : t.al === "r" ? -w : 0, u = t.va === "m" ? 0 : t.va === "t" ? -t.h / 2 : t.h / 2;
  return Z.some(function(m){ return [0.08, 0.5, 0.92].every(function(f){ var x = o + w * f; return _dwCxIn(m, t.x + x * c - u * s, t.y + x * s + u * c); }); });
}
// The shapes that lie over a box, quickly found among many. M: [{p, b, …}]
function _dwCxGrid(M){
  if(M.length < 24) return function(){ return M; };
  var x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity; M.forEach(function(m){ if(m.b[0] < x0) x0 = m.b[0]; if(m.b[1] < y0) y0 = m.b[1]; if(m.b[2] > x1) x1 = m.b[2]; if(m.b[3] > y1) y1 = m.b[3]; });
  var n = Math.min(64, Math.ceil(Math.sqrt(M.length)) * 2), cw = (x1 - x0) / n || 1, ch = (y1 - y0) / n || 1, G = new Map(), at = function(v, o, c){ return Math.max(0, Math.min(n - 1, Math.floor((v - o) / c))); };
  M.forEach(function(m, i){ for(var a = at(m.b[0], x0, cw); a <= at(m.b[2], x0, cw); a++) for(var b = at(m.b[1], y0, ch); b <= at(m.b[3], y0, ch); b++){ var k = a * 64 + b, L = G.get(k); if(!L) G.set(k, L = []); L.push(i); } });
  return function(b){
    if(b[2] < x0 || b[0] > x1 || b[3] < y0 || b[1] > y1) return [];
    var S = new Set(); for(var i = at(b[0], x0, cw); i <= at(b[2], x0, cw); i++) for(var j = at(b[1], y0, ch); j <= at(b[3], y0, ch); j++){ var L = G.get(i * 64 + j); if(L) L.forEach(function(k){ S.add(k); }); }
    return Array.from(S).sort(function(p, q){ return p - q; }).map(function(k){ return M[k]; });
  };
}
function _dwCxPB(p){ var b = [Infinity, Infinity, -Infinity, -Infinity]; for(var i = 0; i < p.length; i += 2){ if(p[i] < b[0]) b[0] = p[i]; if(p[i] > b[2]) b[2] = p[i]; if(p[i + 1] < b[1]) b[1] = p[i + 1]; if(p[i + 1] > b[3]) b[3] = p[i + 1]; } return b; }
// The outlines of the kept layers without what their wipeouts and masks cover. One on a layer that is not kept covers nothing.
function _dwCxApply(res, K, texts){
  var Z = [], P2 = [], T2 = [], ORD = false;
  res.P.forEach(function(g, i){ if(g.f === 3 && K.has(g.l) && !(g.x && texts === false)){ var m = _dwCxShape(g.p); m.i = i; m.t = g.t; m.o = g.o; Z.push(m); } });
  if(res.T.length && res.T[0].n !== undefined) ORD = true;
  var near = Z.length ? _dwCxGrid(Z) : function(){ return Z; };
  res.P.forEach(function(g, i){
    if(g.f === 3 || !K.has(g.l) || (g.x && texts === false)) return;
    var N = Z.length ? near(_dwCxPB(g.p)).filter(function(m){ return m.i > i; }) : Z, c = N.length ? _dwCxCut(g.p, g.z, N) : g.p;
    if(c === g.p) P2.push(g); else c.forEach(function(p){ P2.push({l:g.l, z:0, p:p}); });
  });
  res.T.forEach(function(t, i){
    if(!K.has(t.l)) return; var w = t.h * String(t.s).length, N = Z.length ? near([t.x - w, t.y - w, t.x + w, t.y + w]).filter(function(m){ return ORD ? m.o > t.o || (m.o === t.o && m.t > t.n) : m.t > i; }) : Z;
    if(!N.length || !_dwCxUnder(t, N)) T2.push(t);
  });
  return Object.assign({}, res, {P:P2, T:T2, covers:0});
}
// A line without an end, up to the edges of the drawing.
function _dwCxEnds(x, E){
  var L = Math.hypot(x.dx, x.dy), ux = x.dx / L, uy = x.dy / L, a = x.ray ? 0 : -Infinity, b = Infinity;
  if(!(L > 0) || !E) return null;
  var w = (E.maxX - E.minX) * 0.02, h = (E.maxY - E.minY) * 0.02, Q = [[ux, x.x, E.minX - w, E.maxX + w], [uy, x.y, E.minY - h, E.maxY + h]];
  for(var i = 0; i < 2; i++){ var q = Q[i]; if(Math.abs(q[0]) < 1e-12){ if(q[1] < q[2] || q[1] > q[3]) return null; continue; } var s = (q[2] - q[1]) / q[0], t = (q[3] - q[1]) / q[0]; a = Math.max(a, Math.min(s, t)); b = Math.min(b, Math.max(s, t)); }
  return b > a && isFinite(a) && isFinite(b) ? [x.x + ux * a, x.y + uy * a, x.x + ux * b, x.y + uy * b] : null;
}
// The faces of a mesh or a polyface (a camera or a cabinet drawn in 3D) as lines, each edge once.
// f: AutoCAD's flags of the polyline; V: its corners [{f, x, y, a:[71…74]}], m, n its rows and columns
function _dwCxMesh(f, V, m, n){
  var out = [], seen = new Set(), P = [], line = function(a, b){ if(!a || !b || seen.size > 30000) return; var k = [a.x, a.y, b.x, b.y].map(function(q){ return q.toPrecision(9); }), s = k[0] + k[1] < k[2] + k[3] ? k.join() : [k[2], k[3], k[0], k[1]].join(); if(seen.has(s) || (a.x === b.x && a.y === b.y)) return; seen.add(s); out.push({k:"p", p:[a.x, a.y, b.x, b.y], z:0, f:0, c:null}); };
  if(f & 64){
    V.forEach(function(q){ if(q.f & 64) P.push(q); });
    V.forEach(function(q){ if((q.f & 64) || !(q.f & 128)) return; var A = q.a.filter(function(i){ return i; }); A.forEach(function(i, k){ if(i > 0) line(P[Math.abs(i) - 1], P[Math.abs(A[(k + 1) % A.length]) - 1]); }); });
  } else {
    P = V.filter(function(q){ return !(q.f & 16) || !(f & 4); });
    if(f & 4 && P.length > m * n) P = P.slice(0, m * n);
    for(var i = 0; i < m; i++) for(var j = 0; j < n; j++){ if(j + 1 < n || (f & 32)) line(P[i * n + j], P[i * n + (j + 1) % n]); if(i + 1 < m || (f & 1)) line(P[i * n + j], P[((i + 1) % m) * n + j]); }
  }
  return out;
}
// A text in columns, as AutoCAD 2018 and later keep it: cl = [columns, width, gap, height, …heights of their own]
function _dwCxCols(e){
  var c = e.cl, R = _dwCMtext({t:"M", s:e.s, x:0, y:0, h:e.h, r:0, at:1, wd:c[1], lsf:e.lsf}), lh = e.h * 1.66 * (e.lsf || 1), out = [], a = (e.r || 0) * Math.PI / 180, co = Math.cos(a), si = Math.sin(a), k = 0, n = 0;
  var W = c[0] * c[1] + (c[0] - 1) * c[2], col = ((e.at || 1) - 1) % 3, row = Math.floor(((e.at || 1) - 1) / 3), own = c.slice(4), room = function(i){ var H = own.length ? own[i] || 0 : c[3]; return H > e.h ? Math.max(1, Math.floor((H - e.h) / lh + 1.05)) : Infinity; }, max = 0;
  var P = R.map(function(t){ if(n >= room(k) && k + 1 < c[0]){ k++; n = 0; while(k + 1 < c[0] && room(k) === 0) k++; } var q = {k:k, n:n++, s:t.s}; if(n > max) max = n; return q; });
  var H = (max - 1) * lh + e.h, x0 = col === 0 ? 0 : col === 1 ? -W / 2 : -W, y0 = row === 0 ? 0 : row === 1 ? H / 2 : H;
  P.forEach(function(q){ var x = x0 + q.k * (c[1] + c[2]), y = y0 - e.h - q.n * lh; out.push({x:e.x + x * co - y * si, y:e.y + x * si + y * co, h:e.h, r:e.r || 0, al:"l", va:"b", s:q.s}); });
  return out;
}
// The functions the workers take along.
function _dwCxFns(){ return [_dwCxDec, _dwCxCol, _dwCxAci, _dwCxMl, _dwCxBox, _dwCxCurve, _dwCxMline, _dwCxClip, _dwCxHex, _dwCxProxy, _dwCxPl, _dwCxLwp, _dwCxObjs, _dwCxSort, _dwCxCut, _dwCxIn, _dwCxShape, _dwCxUnder, _dwCxGrid, _dwCxPB, _dwCxApply, _dwCxEnds, _dwCxMesh, _dwCxCols, _dwCMtext, _dwCWrap, _dwCPct, dwCadMtextPlain]; }
function _dwCxSrc(){ return "var DW_CX=" + JSON.stringify(DW_CX) + ";" + _dwCxFns().map(function(f){ return f.toString(); }).join("\n;\n") + "\n;"; }

// ════════════════════════════════════════════════════════════════════════════
//  ON SCREEN
// ════════════════════════════════════════════════════════════════════════════
// One kept object into the lines and texts of the plan (from _dwCTessInto, 35).
function _dwCxTess(e, base, P, X, M, stack, pl, pc, lay, col){
  const mir = M[0] * M[3] - M[1] * M[2] < 0, C = c => c == null || c === 0 ? col : c;
  for(const q of _dwCxDec(e, base && base.blocks)){
    if(q.k === "p"){
      if(q.f === 3){ const p = _dwCApplyP(M, q.p); (P.mk || (P.mk = [])).push({i:P.length, j:X.length, p}); P.push({p, z:1, l:lay, c:col, f:2}); }
      else { const g = {p:_dwCApplyP(M, q.p), z:q.z ? 1 : 0, l:lay, c:C(q.c)}; if(q.f) g.f = q.f; P.push(g); }
    } else if(q.k === "m"){
      const n0 = X.length; _dwCMtext(Object.assign({t:"M"}, q.e)).forEach(t => { if(t.s && t.h > 0) X.push(Object.assign(_dwCRead(_dwCApplyT(M, t), mir), {l:lay, c:C(q.c)})); }); _dwCRows(X, n0);
    } else if(q.k === "t"){ if(q.s && q.h > 0) X.push(Object.assign(_dwCRead(_dwCApplyT(M, {x:q.x, y:q.y, h:q.h, r:q.r || 0, al:q.al, va:q.va, s:String(q.s).slice(0, 240)}), mir), {l:lay, c:C(q.c)})); }
    else if(q.k === "x"){ const p = _dwCxEnds(q, base && base.ext); if(p) P.push({p:_dwCApplyP(M, p), z:0, l:lay, c:col}); }
    else if(q.k === "i"){
      const B = base && base.blocks[q.n]; if(!B || stack.indexOf(q.n) >= 0) continue;
      const I = {t:"I", n:q.n, x:q.x, y:q.y, sx:q.sx, sy:q.sy, r:q.r, l:e.l}; if(q.c != null && q.c !== 0) I.c = q.c; else if(e.c != null) I.c = e.c;
      _dwCTessInto(I, base, P, X, M, stack, pl, pc);
      if(q.av){ const Mi = _dwCMul(M, _dwCInsM(I, B)), V = {}; Object.keys(q.av).forEach(k => { V[k.toUpperCase()] = q.av[k]; });
        B.e.forEach(d => { if(d.t !== "AD" || (d.f & 3)) return; const s = V[String(d.id).toUpperCase()]; const t = _dwCText(Object.assign({}, d, {s:s != null ? s : d.s})); if(t.s && t.h > 0) X.push(Object.assign(_dwCRead(_dwCApplyT(Mi, t), Mi[0] * Mi[3] - Mi[1] * Mi[2] < 0), {l:d.l && d.l !== "0" ? d.l : lay, c:d.c != null && d.c !== 0 ? d.c : I.c != null ? I.c : col})); }); }
    }
  }
}
// The mask and the frame around a text of several lines.
function _dwCxBack(e, P, X, M, lay, col){
  const p = _dwCApplyP(M, _dwCxBox({s:e.s, x:e.x, y:e.y, h:e.h, r:e.r || 0, at:e.at || 1, wd:e.wd, lsf:e.lsf}, Math.max(0, (e.bk[1] || 1.5) - 1) * e.h));
  if(e.bk[0] & 3) (P.mk || (P.mk = [])).push({i:P.length, j:X.length, p});
  if(e.bk[0] & 16) P.push({p, z:1, l:lay, c:col});
}
// The width of a polyline: its body as one shape, or piece by piece where the width changes (arrows, north signs).
function _dwCxBand(e, base, M, put){
  const n = e.v.length / 2, m = e.z ? n : n - 1, ext = base && base.ext, k = Math.hypot(M[0], M[1]), top = e.ww ? Math.max.apply(null, e.ww) : e.w;
  if(ext && top * k < Math.max(ext.maxX - ext.minX, ext.maxY - ext.minY) / 5000) return;            // no wider than a line on the screen
  if(e.ww){
    for(let i = 0; i < m; i++){
      const a = e.ww[2 * i] / 2, b = e.ww[2 * i + 1] / 2, j = (i + 1) % n; if(!(a > 0 || b > 0)) continue;
      const q = [e.v[2 * i], e.v[2 * i + 1]]; _dwCBulge(q[0], q[1], e.v[2 * j], e.v[2 * j + 1], e.b ? e.b[i] : 0, q);
      const c = _dwCxOff(q, false, t => a + (b - a) * t); if(c) put(_dwCApplyP(M, c));
    }
    return;
  }
  const q = _dwCPline(e.v, e.b, e.z); if(q.length > 4000) return;
  const c = _dwCxOff(q, !!e.z, () => e.w / 2); if(c) put(_dwCApplyP(M, c));
}
function _dwCxOff(p, z, w){
  const Q = []; for(let i = 0; i < p.length; i += 2) if(!Q.length || Math.hypot(Q[Q.length - 1][0] - p[i], Q[Q.length - 1][1] - p[i + 1]) > 1e-12) Q.push([p[i], p[i + 1]]);
  if(z && Q.length > 2 && Math.hypot(Q[0][0] - Q[Q.length - 1][0], Q[0][1] - Q[Q.length - 1][1]) < 1e-12) Q.pop();
  const n = Q.length; if(n < 2) return null;
  const S = [0]; for(let i = 1; i < n; i++) S.push(S[i - 1] + Math.hypot(Q[i][0] - Q[i - 1][0], Q[i][1] - Q[i - 1][1]));
  const A = [], B = [], dir = (a, b) => { const x = b[0] - a[0], y = b[1] - a[1], L = Math.hypot(x, y) || 1; return [x / L, y / L]; };
  for(let i = 0; i < n; i++){
    const d0 = i ? dir(Q[i - 1], Q[i]) : z ? dir(Q[n - 1], Q[0]) : null, d1 = i < n - 1 ? dir(Q[i], Q[i + 1]) : z ? dir(Q[n - 1], Q[0]) : null, u = d0 || d1, v = d1 || d0, h = w(S[n - 1] > 0 ? S[i] / S[n - 1] : 0);
    let nx = -(u[1] + v[1]), ny = u[0] + v[0]; const L = Math.hypot(nx, ny); if(L < 0.3){ nx = -v[1]; ny = v[0]; } else { const c = 2 / (L * L); nx *= c; ny *= c; }
    A.push(Q[i][0] + nx * h, Q[i][1] + ny * h); B.push(Q[i][0] - nx * h, Q[i][1] - ny * h);
  }
  if(z){ A.push(A[0], A[1]); B.push(B[0], B[1]); }
  for(let i = B.length - 2; i >= 0; i -= 2) A.push(B[i], B[i + 1]);
  return A;
}
// Objects that became devices: their id, or the way to them inside blocks ("2F1>14"). For each object on the sheet
// null when all of it is hidden, or the set of its hidden parts.
function _dwCxHidden(cad){
  const L = cad && !cad.hv && cad.hd; if(!L || !L.length) return null;                 // hv: they are shown all the same
  const H = new Map(); L.forEach(k => { const i = String(k).indexOf(">"), id = i < 0 ? String(k) : String(k).slice(0, i); if(i < 0) H.set(id, null); else if(!H.has(id)) H.set(id, new Set([String(k)])); else if(H.get(id)) H.get(id).add(String(k)); });
  return H;
}
const _dwCxHk = cad => JSON.stringify((cad && !cad.hv && cad.hd) || null);
// Every wipeout and mask with its place in the order, and over(n, box): those over object n.
function _dwCxMasks(ents, base, HD){
  if(!base.so) return null;
  const M = [];
  ents.forEach((e, n) => { const id = String(e.id); if(HD && HD.has(id) && !HD.get(id)) return; const T = dwCadTess(e, base); if(T.mk) T.mk.forEach(m => M.push(Object.assign(_dwCxShape(m.p), {n, i:m.i, j:m.j, id:e.id}))); });
  return M.length ? _dwCxMaskOf(M) : null;
}
function _dwCxMaskOf(M){
  const near = _dwCxGrid(M);
  return {M, over:(n, bb) => near(bb).filter(m => m.n >= n), again:ents => { const at = new Map(ents.map((e, i) => [e.id, i])); return _dwCxMaskOf(M.map(m => Object.assign({}, m, {n:at.get(m.id)}))); }};
}
// The lines and texts of one object as they can be seen.
function _dwCxOf(e, base, HD, mk, n){
  const hid = HD && HD.get(String(e.id)), T = hid ? dwCadTess(e, base, hid) : dwCadTess(e, base);
  if(!mk || !T.bb) return T;
  const Z = mk.over(n, T.bb); if(!Z.length) return T;
  const P = [], X = [];
  T.P.forEach((g, i) => {
    const L = g.f === 2 ? [] : Z.filter(m => m.n > n || m.i > i); if(!L.length){ P.push(g); return; }
    if(g.f){ const p = g.p; if(!L.some(m => { for(let k = 0; k < p.length; k += 2) if(!_dwCxIn(m, p[k], p[k + 1])) return false; return true; })) P.push(g); return; }
    const c = _dwCxCut(g.p, g.z, L); if(c === g.p) P.push(g); else c.forEach(p => P.push({p, z:0, l:g.l, c:g.c}));
  });
  T.X.forEach((t, j) => { const L = Z.filter(m => m.n > n || m.j > j); if(!L.length || !_dwCxUnder(t, L)) X.push(t); });
  return {P, X, bb:T.bb};
}

// ── What cannot be shown ─────────────────────────────────────────────────────
// Each kind with what it is and what to do in AutoCAD. The first that fits counts.
const DW_MISS = [
  ["xref", /^xref$/, "Linked drawings (xref)", "They are not inside this file. In AutoCAD: XREF, right-click the drawing, Bind, Insert. Then save the DXF again."],
  ["paper", /^paper space$/, "Objects on the layout tabs", "Only the Model tab is read. In AutoCAD, EXPORTLAYOUT brings a layout into the model space of a new drawing."],
  ["pic", /^IMAGE$/, "Pictures", "A DXF holds only their frame, which is shown. Add the picture itself as a photo or as another plan."],
  ["ole", /^OLE2FRAME$/, "Excel and Word objects", "Only their frame is shown. In AutoCAD paste them again with PASTESPEC, as AutoCAD Entities."],
  ["pdf", /UNDERLAY$/, "PDF, DWF and DGN underlays", "They are files of their own. In AutoCAD, PDFIMPORT turns a PDF into lines."],
  ["solid", /^(3DSOLID|REGION|BODY|.*SURFACE|MESH)$/, "3D solids and regions", "In AutoCAD, FLATSHOT makes a flat drawing of 3D solids, and EXPLODE turns a region into lines."],
  ["block", /^missing block$/, "Blocks that are not in the file", "In AutoCAD: AUDIT, then save the DXF again."],
  ["other", /^(ACAD_PROXY_ENTITY|AEC.*|AECC.*|ACDB.*PROXY.*)$/, "Objects of another program (Architecture, MEP, Civil 3D)", "This file holds no picture of them. In that program: EXPORTTOAUTOCAD, or set PROXYGRAPHICS to 1 and save again."],
  ["rest", /./, "Other objects", "In AutoCAD: EXPLODE them, then save the DXF again."]
];
// o: {skipped, xref, img}. Rows [kind, count, names] in the order of the list above; what is only kept out of the outlines does not count.
function dwMissOf(o){
  const M = new Map(), add = (k, n, nm) => { const r = M.get(k) || [k, 0, []]; r[1] += n; if(nm && !r[2].includes(nm) && r[2].length < 12) r[2].push(nm); M.set(k, r); };
  const file = s => String(s || "").split(/[\\/]/).pop().slice(0, 60);
  Object.keys(o.xref || {}).forEach(n => add("xref", o.xref[n].k || 1, file(o.xref[n].p) || n));
  Object.keys(o.skipped || {}).forEach(t => { if(/^(HATCH|POINT|VIEWPORT|viewport)$/.test(t)) return; const q = DW_MISS.find(m => m[1].test(t)); add(q[0], o.skipped[t], q[0] === "rest" || q[0] === "other" ? t.toLowerCase().replace(/^acad_/, "") : ""); });
  if(M.has("pic")) (o.img || []).forEach(n => add("pic", 0, file(n)));
  return DW_MISS.map(m => M.get(m[0])).filter(Boolean);
}
function dwMissHTML(R, open){
  if(!R || !R.length) return "";
  const n = R.reduce((s, r) => s + r[1], 0);
  return `<details class="ms-box"${open ? " open" : ""}><summary><b>Not shown from this file</b><span>${n.toLocaleString("en-GB")}</span></summary>${R.map(r => { const m = DW_MISS.find(q => q[0] === r[0]) || DW_MISS[DW_MISS.length - 1]; return `<div class="ms-row"><div class="ms-t"><b>${m[2]}</b><span>×${Number(r[1]).toLocaleString("en-GB")}</span></div>${r[2] && r[2].length ? `<div class="ms-n">${r[2].map(x => escapeHtml(x)).join(" · ")}</div>` : ""}<div class="ms-h">${m[3]}</div></div>`; }).join("")}</details>`;
}
// From the drawing's menu.
window.dwMissOpen = function(){
  const E = _dwE, R = ((E && E.d.bg && E.d.bg.miss) || []).map(q => [q.k, q.n, q.s || []]); if(!R.length) return toast("Everything in the AutoCAD file is shown");
  dwSheet(`${dwSheetHead("What is not shown", E.d.bg.name || "")}<div class="dw-body">${dwMissHTML(R, true)}</div><div class="dw-ft"><button class="btn btn-primary" onclick="dwSheetClose()">OK</button></div>`);
};

// ════════════════════════════════════════════════════════════════════════════
//  TEXTS THAT CAN BE READ, AT ANY ZOOM
// ════════════════════════════════════════════════════════════════════════════
// The plan's own texts have the size they have in AutoCAD. They were hidden all together while the middle one was too small,
// so big titles vanished with the small notes. Now each size appears as soon as it can be seen.
const DW_TX_N = 12;
function _dwTxB(h){ const E = _dwE, m = E.bgTxtH || (E.bgTxtH = h); return Math.max(0, Math.min(DW_TX_N - 1, Math.round(Math.log(h / m) / Math.log(1.5)) + 6)); };
function _dwTxGroups(T, at){ // T: [[height, svg]] of one layer, in order
  const by = new Map(); T.forEach(q => { const b = _dwTxB(q[0]); let a = by.get(b); if(!a){ a = []; by.set(b, a); } a.push(q[1]); });
  return [...by].sort((a, b) => a[0] - b[0]).map(([b, a]) => `<g class="${"dw-bgtxt dw-t" + b}"${at || ""}>${a.join("")}</g>`).join("");
}
function dwTxShow(){
  const E = _dwE, g = E && E.els && E.els.bg; if(!g || !g.classList || !(E.bgTxtH > 0)) return; let k = 0;
  for(let i = 0; i < DW_TX_N; i++){ const off = E.s * E.bgTxtH * Math.pow(1.5, i - 6) < 3; if(off) k = i + 1; g.classList.toggle("dw-x" + i, off); }
  const few = k >= 6 && E.view.bg && E.bg && E.bg.kind === "dxf"; if(few !== !!E.txFew){ E.txFew = few; if(typeof dwEdScaleBar === "function") dwEdScaleBar(); }
}
// Girêk's own texts (device numbers, room names, door and window marks, cable labels) never lie on each other: one that has no
// room is moved beside its device, drawn smaller, or waits until the plan is zoomed in.
// data-b on a text: rank, x, y, height, turn, across, up, width in heights, [the device's middle and radius, 1: two lines + 2: its place was chosen by hand + 4: the device has a small mark at its upper left], or for the name of a room or an area [how far it reaches up, down, left, right, 1: two lines (v376)], or for the words of a cable or a run [the length they may slide along, how far they are from it, and forward and back]
function _dwLbEm(P){ const em = s => typeof dwTextEm === "function" ? dwTextEm(s, !!P.b) : String(s).length * 0.6; return P.s2 ? Math.max(em(P.s), 0.86 * em(P.s2)) : em(P.s); }      // v375: s2, a second line under it
function _dwLbData(P, o){ const L = P.lb; return [L.p, P.x - o[0], P.y - o[1], P.h, P.r || 0, P.al || "l", P.va || "b", _dwLbEm(P)].concat(L.R ? [L.x - o[0], L.y - o[1], L.R].concat(P.s2 || L.u || L.mk ? [(P.s2 ? 1 : 0) + (L.u ? 2 : 0) + (L.mk ? 4 : 0)] : []) : L.p >= 4.5 && (L.L > 0 || L.fb) ? [L.L || 0, L.o || 0].concat(L.fb || []) : L.in ? P.s2 ? L.in.concat(1) : L.in : []).map(v => typeof v === "number" ? Number(v.toPrecision(10)) : v).join("|"); }
function _dwLbBox(x, y, h, r, al, va, em, l2){
  const w = em * h, e2 = l2 ? 0.98 * h : 0, x0 = (al === "c" ? -w / 2 : al === "r" ? -w : 0) - 0.18 * h, y0 = (va === "m" ? -h * 0.5 : va === "t" ? -h : -h * 0.12) - (va === "t" ? e2 : va === "m" ? e2 / 2 : 0), x1 = x0 + w + 0.36 * h, y1 = y0 + h * 0.98 + e2; if(!r) return [x + x0, y + y0, x + x1, y + y1];
  const c = Math.cos(r * Math.PI / 180), s = Math.sin(r * Math.PI / 180), X = [x0, x1, x1, x0].map((a, i) => x + a * c - (i < 2 ? y0 : y1) * s), Y = [x0, x1, x1, x0].map((a, i) => y + a * s + (i < 2 ? y0 : y1) * c); return [Math.min(...X), Math.min(...Y), Math.max(...X), Math.max(...Y)];
}
const DW_LB_BY = [[1.2, 0.22, "l", "b"], [1.2, -0.22, "l", "t"], [-1.2, 0.22, "r", "b"], [-1.2, -0.22, "r", "t"], [0.3, 1.2, "l", "b"], [0.3, -1.2, "l", "t"], [-0.3, 1.2, "r", "b"], [-0.3, -1.2, "r", "t"]];      // v375: beside a cable that leaves a device: over it, under it, left or right of it
const DW_LB_EM = 1.18;      // v351: the screen's letters (Inter) are that much wider than the print's (Helvetica), which dwTextEm measures
// The places for the texts, worked out without the screen: T [{p, x, y, h, r, al, va, em, cx, cy, R}], s: pixels in a unit → what each becomes: null (waits) or {x, y, h, al, va}
// Where the name of a room may stand (v375): up, down, right and left of its place, further and further, as long as it stays in the room; both: then to the corners of the room too
function _dwLbNameAt(t, h, both){
  if(!t.in) return [1.6, -1.6, 2.4, -2.4, 3.2, -3.2, 4.2, -4.2].map(k => [0, k * t.h]); const w = t.em * h / 2 + 0.4 * h, e = t.l2 ? 0.49 * h : 0, L = [t.in[0] - 1.3 * h - e, t.in[1] - 1.1 * h - e, t.in[3] - w, t.in[2] - w], S = L.map(v => Math.max(0.45 * h, v / 12)), out = [];
  for(let i = 1; i < 14; i++) [[0, 1], [0, -1], [1, 0], [-1, 0]].forEach((v, k) => { const s = Math.min(i * S[k], L[k]); if(s > 0 && s > (i - 1) * S[k]) out.push([v[0] * s, v[1] * s]); });
  if(both){ const Q = []; for(const [k, v] of [[0, 1], [1, -1]]) for(const [m, w2] of [[2, 1], [3, -1]]) if(L[k] > 0 && L[m] > 0) for(let i = 1; i < 6; i++) for(let j = 1; j < 6; j++) Q.push([w2 * L[m] * j / 5, v * L[k] * i / 5, i + j]); Q.sort((a, b) => a[2] - b[2]).forEach(q => out.push(q)); } return out;
}
// What stands on the plan at its real size (v375): a rack, a board, a unit. Its sides and its two diagonals, in one line
function _dwLbBody(it, d){
  const K = dwKind(it.k), p = it.p || {}; if(!K || K.under) return null; let F = null;
  if(K.rack){ const u = dwUpm(d) || dwSymR(d) / 0.3; F = {x:Number(it.x) || 0, y:Number(it.y) || 0, a:Number(it.a) || 0, hd:(Number(p.d) || 1000) / 2000 * u, hw:(Number(p.w) || 600) / 2000 * u}; } else if(typeof dwMdFoot === "function") F = dwMdFoot(it, d);
  if(!F) return null; const c = Math.cos(F.a * Math.PI / 180), s = Math.sin(F.a * Math.PI / 180);
  return [[-1, -1], [1, -1], [1, 1], [-1, 1], [-1, -1], [1, 1], [-1, 1], [1, -1]].flatMap(q => [F.x + q[0] * F.hd * c - q[1] * F.hw * s, F.y + q[0] * F.hd * s + q[1] * F.hw * c]);
}
// Ln (v375): the cables, the conduits, the trays, the faces of the walls and what stands on the plan at its real size [x1, y1, x2, y2, …]: a number, a name or the words of a cable go beside them where there is room
function dwLbLines(d, V, cab, tray, arch){
  const L = c => (c.pts || []).length > 3, W = arch && !(V && V.arch && V.arch.walls === false) && (d.walls || []).length && d.walls.length < 1500 && typeof dwArchModel === "function" ? dwArchModel(d).recs : [];
  return (cab ? (d.cables || []).filter(c => L(c) && dwCabOn(c, d, V)) : []).concat(tray ? (d.trays || []).filter(t => L(t) && dwTrayOn(t, V)).flatMap(t => { if(t.t === "conduit") return [t]; const h = _dwmHalf(t, d); return h > 0 ? [t, {pts:_dwmOffset(t.pts, h)}, {pts:_dwmOffset(t.pts, -h)}] : [t]; }) : []).map(c => c.pts).concat(W.flatMap(r => [r.L, -r.R].map(k => [r.w.a[0] + r.nrm[0] * k, r.w.a[1] + r.nrm[1] * k, r.w.b[0] + r.nrm[0] * k, r.w.b[1] + r.nrm[1] * k]))).concat((d.items || []).length < 3000 ? (d.items || []).filter(it => !(V && V.sys && V.sys[dwSysOf(it)] === false)).map(it => _dwLbBody(it, d)).filter(Boolean) : []);
}
function dwLbPlace(T, s, far, Zs, Ln){
  const N = T.length, out = new Array(N).fill(null), M = new Map(), hs = T.map(t => t.h).sort((a, b) => a - b), cell = Math.max(1e-9, (hs[N >> 1] || 1) * 5), key = (i, j) => i * 73856093 ^ j * 19349663;
  const put = (b, id) => { for(let i = Math.floor(b[0] / cell); i <= Math.floor(b[2] / cell); i++) for(let j = Math.floor(b[1] / cell); j <= Math.floor(b[3] / cell); j++){ const k = key(i, j); let a = M.get(k); if(!a){ a = []; M.set(k, a); } a.push([b, id]); } };
  const free = (b, me, sym) => { for(let i = Math.floor(b[0] / cell); i <= Math.floor(b[2] / cell); i++) for(let j = Math.floor(b[1] / cell); j <= Math.floor(b[3] / cell); j++){ const a = M.get(key(i, j)); if(a) for(const q of a){ if(q[1] < -1 ? sym !== 2 : q[1] >= 0 && (!sym || q[1] === me)) continue; const c = q[0]; if(c[0] < b[2] && c[2] > b[0] && c[1] < b[3] && c[3] > b[1]) return false; } } return true; };
  const over = (b, nm) => { let v = 0; const w = b[2] - b[0], h = b[3] - b[1]; for(let i = Math.floor(b[0] / cell); i <= Math.floor(b[2] / cell); i++) for(let j = Math.floor(b[1] / cell); j <= Math.floor(b[3] / cell); j++){ const a = M.get(key(i, j)); if(a) for(const q of a){ if(q[1] !== -2 && !(nm && q[1] === -3)) continue; const c = q[0], x = Math.min(c[2], b[2], (i + 1) * cell) - Math.max(c[0], b[0], i * cell), y = Math.min(c[3], b[3], (j + 1) * cell) - Math.max(c[1], b[1], j * cell); if(x >= 0 && y >= 0) v += x / w + y / h; } } return v; };      // v375: how much of a cable runs through it
  T.forEach((t, i) => { if(t.R) put([t.cx - t.R * 0.85, t.cy - t.R * 0.85, t.cx + t.R * 0.85, t.cy + t.R * 0.85], i); });
  T.forEach(t => { if(t.mk) put([t.cx - 1.42 * t.R, t.cy + 0.6 * t.R, t.cx - 0.62 * t.R, t.cy + 1.38 * t.R], -1); });      // v375
  if(Ln) for(const p of Ln) for(let i = 2; i < p.length; i += 2){ const x = p[i] - p[i - 2], y = p[i + 1] - p[i - 1], n = Math.min(Math.abs(x), Math.abs(y)) < cell * 0.02 ? 1 : Math.min(200, Math.ceil(Math.max(Math.abs(x), Math.abs(y)) / cell * 4)); for(let j = 0; j < n; j++){ const a = p[i - 2] + x * j / n, b = p[i - 1] + y * j / n, c = a + x / n, e = b + y / n; put([Math.min(a, c), Math.min(b, e), Math.max(a, c), Math.max(b, e)], p.nm ? -3 : -2); } }      // v376: nm: a line that counts for names and numbers, not for words along a line
  const Z = Zs || [1, 0.8, 0.62, 0.48], order = T.map((t, i) => i).sort((a, b) => T[a].p - T[b].p || a - b), alt = typeof DW_LABEL_POS === "object" ? ["r", "tr", "br", "bl", "tl", "l", "b", "t"].map(k => DW_LABEL_POS[k]) : [];
  const nm = new Map();      // v352: the name of a room and the line under it (ranks 2 and 2.5, on paper 0.5 and 0.6) go together, a little higher or lower when a device stands there
  const pair = i => { const a = T[i], b = T[i + 1]; return (a.p === 2 || a.p === 0.5) && b && (b.p === 2.5 || b.p === 0.6) && b.x === a.x ? b : null; };
  // v375: on the screen a name is drawn a little smaller, or stands without the line under it, before a cable, a wall or a rack runs through it (stage 3: alone)
  for(const i of order){
    const t = T[i]; if(t.p === 0){ out[i] = t; put(_dwLbBox(t.x, t.y, t.h, t.r, t.al, t.va, t.em, t.l2), -1); continue; } if(t.p > 1 && t.h * s < 6 || nm.has(i) && !nm.get(i)) continue; let got = null; const h = (t.p <= 1 && !Zs ? Math.max(t.h, 8 / s) : t.h) * (nm.has(i) ? nm.get(i)[2] : 1), two = pair(i);      // a device's number is never too small to read
    for(const st of Ln && t.p <= 4 && !t.u ? t.p === 2 && two ? [2, 3, true, false] : [2, true, false] : [true, false]){ const sym = st === 3 ? 2 : st, u = st === 3 ? null : two; for(const z of Z){ if(z < 1 && (sym === 2 && !(t.p === 2 && z > 0.6) || h * z * s < 8)) break;
        const C = [[t.x, t.y, t.al, t.va]]; if(t.R && !t.r) alt.concat(sym === 2 ? DW_LB_BY : []).forEach(L => C.push([t.cx + L[0] * t.R, t.cy + L[1] * t.R, L[2], L[3]])); if(t.alt) (typeof t.alt === "function" ? t.alt() : t.alt).forEach(q => C.push([q[0], q[1], t.al, t.va])); if(t.p === 2 || t.p === 0.5 || t.p === 4 && t.in) _dwLbNameAt(t, h * z, sym === 2).forEach(q => C.push([t.x + q[0], t.y + q[1], t.al, t.va])); if(nm.has(i)){ const q = nm.get(i); C[0] = [t.x + q[0], t.y + q[1], t.al, t.va]; } if(t.p === 4 && !t.R && !t.r && !t.in) [1.5, -1.5, 3, -3].forEach(k => C.push([t.x, t.y + k * t.h, t.al, t.va]));      // the name of an area: a line higher or lower (v352)
        let low = Infinity; for(const c of C){ const b = _dwLbBox(c[0], c[1], h * z, t.r, c[2], c[3], t.em, t.l2); const b2 = u && _dwLbBox(c[0], c[1] + (u.y - t.y), u.h * z, u.r, u.al, u.va, u.em); if(free(b, i, sym) && !(b2 && !free(b2, i + 1, sym))){ const v = sym !== 2 && Ln && !t.u && (t.p <= 4 || t.alt) ? over(b, t.p <= 4) + (b2 ? over(b2, true) : 0) : 0; if(v >= low) continue; low = v; if(two) nm.set(i + 1, u ? [c[0] - t.x, c[1] - t.y, z] : null); got = {x:c[0], y:c[1], h:h * z, al:c[2], va:c[3], b}; if(!v) break; } } if(got) break; } if(got || sym !== 2 && ((t.p > 1 && !Zs) || far)) break; }
    if(got){ out[i] = got; put(got.b, -1); }
  }
  return out;
}
function dwLbFit(){
  const E = _dwE; if(!E || !E.els || !E.els.items || typeof E.els.items.querySelectorAll !== "function") return; E._lbT = 0; E._lbS = E.s;
  const els = [], T = [], rd = (g, one) => { if(g && g.querySelectorAll) g.querySelectorAll("text[data-b]").forEach(e => { const v = e.getAttribute("data-b").split("|"), n = v.map(Number); if(one && n[0] !== one) return; els.push(e); const nm = (n[0] === 2 || n[0] === 4) && n.length > 11, nr = nm || n[0] === 2 || n[0] >= 4.5, t = {p:n[0], x:n[1], y:n[2], h:n[3], r:n[4], al:v[5], va:v[6], em:n[7] * DW_LB_EM, cx:n[8], cy:n[9], R:nr ? 0 : n[10] || 0, l2:nm ? n[12] || 0 : nr ? 0 : (n[11] || 0) & 1, u:nr ? 0 : (n[11] || 0) & 2, mk:nr ? 0 : (n[11] || 0) & 4, in:nm ? n.slice(8, 12) : null}; if(n[0] >= 4.5 && n.length > 9 && typeof _dwHeldAlt === "function") t.alt = () => _dwHeldAlt({x:t.x, y:t.y, h:t.h, r:t.r, lb:{L:n[8], o:n[9], fb:n.length > 11 ? [n[10], n[11]] : null}}, t.em); T.push(t); }); };
  if(!E.els.items.classList.contains("dw-nolbl")) rd(E.els.items); if(E.els.under && !E.els.under.classList.contains("dw-nolbl")) rd(E.els.under); rd(E.els.arch); rd(E.els.names); rd(E.els.cab); rd(E.els.tray); rd(E.els.zones); if(T.length > 6000) return;
  const o = dwOrigin(E.d), Ln = (E.d.cables || []).length < 3000 ? dwLbLines(E.d, E.view, E.view.cab, E.view.tray !== false, true).map(p => { const q = p.map((v, i) => v - o[i % 2]); if(p.nm) q.nm = 1; return q; }) : null, R = dwLbPlace(T, E.s, (E.boost || 1) > 1.5, null, Ln);
  els.forEach((e, i) => { const t = T[i], r = R[i], was = e._lb || ""; if(!r){ if(was !== "-"){ e.setAttribute("display", "none"); e._lb = "-"; } return; }
    const k = r === t || (r.x === t.x && r.y === t.y && r.h === t.h) ? "" : [r.x, r.y, r.h, r.al, r.va].join("|"); if(k === was) return; if(was === "-") e.removeAttribute("display"); e._lb = k;
    e.setAttribute("transform", `translate(${_dwN(r.x)} ${_dwN(r.y)}) scale(1 -1)${t.r ? ` rotate(${_dwN(-t.r)})` : ""}`); e.setAttribute("font-size", _dwN(r.h)); e.setAttribute("text-anchor", r.al === "c" ? "middle" : r.al === "r" ? "end" : "start"); e.setAttribute("dominant-baseline", r.va === "m" ? "central" : r.va === "t" ? "hanging" : "auto"); if(t.l2 && e.firstElementChild) e.firstElementChild.setAttribute("dy", _dwS2Dy(r.va)); });
}
// now: the texts were just drawn again, so they are placed before the screen shows them
function dwLbSoon(now){
  const E = _dwE; if(!E || !E.els || typeof requestAnimationFrame !== "function") return; if(!now && E._lbS && Math.abs(Math.log(E.s / E._lbS)) < 0.02) return;
  if(now){ if(E._lbR) return; E._lbR = 1; requestAnimationFrame(() => { E._lbR = 0; if(_dwE === E) try{ dwLbFit(); }catch(e){ console.warn("labels", e); } }); return; }
  clearTimeout(E._lbT); E._lbT = setTimeout(() => { if(_dwE === E) try{ dwLbFit(); }catch(e){ console.warn("labels", e); } }, 90);
}
