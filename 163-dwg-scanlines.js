// ═══════════════════════════════════════════════════════════════════════════
// 163 · DRAWINGS — THE LINES IN A SCANNED PLAN (v385)
// A scanned plan, or a photo of one, holds no lines, only dark points on light
// paper. Here the points are followed: thin strokes become lines and arcs along
// their middle, black walls become their outlines. That is enough for the walls
// (78) to be read and shown over the picture, where they are checked by hand.
//
//   ink         what is darker than the paper around it (shadows do not count)
//   specks, letters and dashes, which hang on nothing, are left out
//   solids      what is much thicker than the pen: its outline
//   strokes     thinned to one point, followed from crossing to crossing
//   straightened: a line is fitted through its points, lines of one direction
//               and one place are laid on each other, ends meet where they met
//
// It gives what it sees and no more: a line too faint in the scan is not there,
// a letter that touches a wall stays as a line. All on plain numbers, in a worker.
// ═══════════════════════════════════════════════════════════════════════════

// px: the brightness of each point (0 black … 255), w by h, rows from the top.
// o: {mm: points for a millimetre of paper when it is known, letters: keep the small pieces}
// gives {seg: [[x0, y0, x1, y1]], arc: [[x, y, r, a0, sweep]], sol: [outlines], col: [columns in black walls], pen, skew (degrees), ink (share of the page)}, in points, y downwards
function _sknRead(px, w, h, o){
  o = o || {}; var n = w * h, i, j, k, x, y;
  // ── ink ──
  var bs = Math.max(16, Math.round(Math.max(w, h) / 110)), bw = Math.ceil(w / bs), bh = Math.ceil(h / bs), bg = new Float32Array(bw * bh), hist = new Int32Array(256);
  for(j = 0; j < bh; j++) for(i = 0; i < bw; i++){ hist.fill(0); var c = 0, y1 = Math.min(h, (j + 1) * bs), x1 = Math.min(w, (i + 1) * bs); for(y = j * bs; y < y1; y += 2) for(x = i * bs; x < x1; x += 2){ hist[px[y * w + x]]++; c++; } var q = 0; for(k = 255; k > 0; k--){ q += hist[k]; if(q >= 0.2 * c) break; } bg[j * bw + i] = k; }
  function spread(A, f){ var B = new Float32Array(A.length); for(var j = 0; j < bh; j++) for(var i = 0; i < bw; i++){ var m = 0, s = 0, c = 0; for(var b = -2; b <= 2; b++) for(var a = -2; a <= 2; a++){ var X = i + a, Y = j + b; if(X < 0 || Y < 0 || X >= bw || Y >= bh) continue; var v = A[Y * bw + X]; if(v > m) m = v; s += v; c++; } B[j * bw + i] = f ? m : s / c; } return B; }
  bg = spread(spread(bg, true), false);
  function paper(x, y){ var fx = Math.max(0, Math.min(bw - 1.001, (x + 0.5) / bs - 0.5)), fy = Math.max(0, Math.min(bh - 1.001, (y + 0.5) / bs - 0.5)), a = fx | 0, b = fy | 0, u = fx - a, v = fy - b, r = bw > 1 ? 1 : 0, d = bh > 1 ? bw : 0, p = b * bw + a; return (bg[p] * (1 - u) + bg[p + r] * u) * (1 - v) + (bg[p + d] * (1 - u) + bg[p + d + r] * u) * v; }
  var D = new Uint8Array(n); hist.fill(0);
  for(y = 0; y < h; y++){ var P0 = 0, P1 = 0; for(x = 0; x < w; x++){ if((x & 15) === 0){ P0 = paper(x, y); P1 = paper(Math.min(w - 1, x + 16), y); } var p = P0 + (P1 - P0) * (x & 15) / 16, d = p > 20 ? (p - px[y * w + x]) * 255 / p : 0; d = d < 0 ? 0 : d > 255 ? 255 : d | 0; D[y * w + x] = d; hist[d]++; } }
  // between paper and ink (Otsu), not so low that the grain of the paper comes in
  var tot = 0, sum = 0; for(k = 8; k < 256; k++){ tot += hist[k]; sum += k * hist[k]; } var wB = 0, sB = 0, best = 0, th = 70; for(k = 8; k < 255; k++){ wB += hist[k]; if(!wB) continue; var wF = tot - wB; if(!wF) break; sB += k * hist[k]; var mB = sB / wB, mF = (sum - sB) / wF, v2 = wB * wF * (mB - mF) * (mB - mF); if(v2 > best){ best = v2; th = k; } } th = Math.max(34, Math.min(112, th * 0.86));
  var B = new Uint8Array(n), ink = 0, Q0 = [], grain = 0, gc = 0; for(k = 0; k < 256; k++){ gc += hist[k]; if(gc >= 0.9 * n){ grain = k; break; } } var weak = Math.max(24, 0.58 * th, Math.min(0.9 * th, 2.3 * grain)); for(y = 1; y < h - 1; y++) for(x = 1; x < w - 1; x++){ i = y * w + x; if(D[i] > th){ B[i] = 1; ink++; if(D[i - 1] <= th || D[i + 1] <= th || D[i - w] <= th || D[i + w] <= th) Q0.push(i); } }
  // a stroke that fades goes on where it is fainter, as long as it hangs on what is plain to see
  function ridge(i, x){ var d = 0.72 * D[i], y = (i / w) | 0; for(var s = 3; s < 7; s += 3){ var l = x - s, r = x + s, u = y - s, v = y + s; if(l < 0 || u < 0 || r >= w || v >= h) return false; var a = i - s * w, b = i + s * w; if((D[i - s] < d && D[i + s] < d) || (D[a] < d && D[b] < d) || (D[a - s] < d && D[b + s] < d) || (D[a + s] < d && D[b - s] < d)) return true; } return false; }      // darker than both its sides: a shaded area is not a stroke
  while(Q0.length){ i = Q0.pop(); for(j = -1; j <= 1; j++) for(k = -1; k <= 1; k++){ var i3 = i + j * w + k; if(B[i3] || D[i3] <= weak) continue; x = i3 % w; if(x < 1 || x > w - 2 || i3 < w || i3 >= n - w) continue; var c3 = (D[i3 - 1] > weak) + (D[i3 + 1] > weak) + (D[i3 - w] > weak) + (D[i3 + w] > weak) + (D[i3 - w - 1] > weak) + (D[i3 - w + 1] > weak) + (D[i3 + w - 1] > weak) + (D[i3 + w + 1] > weak); if(c3 < 2 || !ridge(i3, x)) continue; B[i3] = 1; ink++; Q0.push(i3); } }
  // a hole of one point in a stroke is closed, a point by itself goes
  for(y = 1; y < h - 1; y++) for(x = 1; x < w - 1; x++){ i = y * w + x; if(!B[i]){ if((B[i - 1] && B[i + 1]) && (B[i - w] && B[i + w])) B[i] = 1; } }

  // ── pieces that hang together ──
  function pieces(M){ // {n, lab: Int32Array of runs, R: runs [y, x0, x1], box, area}
    var ry = [], ra = [], rb = [], up = [], row = new Int32Array(h + 1), find = function(a){ while(up[a] !== a){ up[a] = up[up[a]]; a = up[a]; } return a; };
    for(var y = 0; y < h; y++){ row[y] = ry.length; var x = 0, o0 = y * w; while(x < w){ if(!M[o0 + x]){ x++; continue; } var s = x; while(x < w && M[o0 + x]) x++; up.push(ry.length); ry.push(y); ra.push(s); rb.push(x - 1); } if(y){ var a = row[y - 1], b = row[y]; while(a < row[y] && b < ry.length){ if(rb[a] + 1 < ra[b]){ a++; continue; } if(rb[b] + 1 < ra[a]){ b++; continue; } var p = find(a), q = find(b); if(p !== q) up[Math.max(p, q)] = Math.min(p, q); if(rb[a] < rb[b]) a++; else b++; } } }
    row[h] = ry.length; var C = new Map(); for(var i = 0; i < ry.length; i++){ var r = find(i), c = C.get(r); if(!c) C.set(r, c = {x0:w, y0:h, x1:0, y1:0, n:0, R:[]}); c.R.push(i); c.n += rb[i] - ra[i] + 1; if(ra[i] < c.x0) c.x0 = ra[i]; if(rb[i] > c.x1) c.x1 = rb[i]; if(ry[i] < c.y0) c.y0 = ry[i]; if(ry[i] > c.y1) c.y1 = ry[i]; }
    return {C:[...C.values()], pts:function(c, fn){ c.R.forEach(function(i){ fn(ra[i], ry[i]); fn(rb[i], ry[i]); }); }, wipe:function(c, M2){ c.R.forEach(function(i){ var o1 = ry[i] * w; for(var x = ra[i]; x <= rb[i]; x++) M2[o1 + x] = 0; }); }};
  }
  // how thick the pen is: the run that is met most often across the strokes
  var RH = new Int32Array(64); for(y = 2; y < h; y += 3){ k = 0; for(x = 0; x < w; x++){ if(B[y * w + x]) k++; else { if(k && k < 64) RH[k]++; k = 0; } } } for(x = 2; x < w; x += 3){ k = 0; for(y = 0; y < h; y++){ if(B[y * w + x]) k++; else { if(k && k < 64) RH[k]++; k = 0; } } }
  var pen = 2, pm = 0; for(k = 1; k < 40; k++){ var s1 = RH[k] + 0.6 * (RH[k - 1] || 0) + 0.6 * (RH[k + 1] || 0); if(s1 > pm){ pm = s1; pen = k; } }
  var P1c = pieces(B), small = o.mm > 0 ? 4.6 * o.mm : 0.0095 * Math.max(w, h);
  // a small black square that stands alone is a column, and stays
  P1c.C.forEach(function(c){ var W = c.x1 - c.x0 + 1, H = c.y1 - c.y0 + 1, L = Math.max(W, H); if(c.n < 2.5 * pen || L < 2.2 * pen + 2){ P1c.wipe(c, B); return; } if(o.letters || (Math.min(W, H) > Math.max(3.5 * pen, 0.3 * small) && c.n > 0.8 * W * H)) return; if(L < small || (L < 1.9 * small && Math.min(W, H) < 1.6 * pen + 2)) P1c.wipe(c, B); });

  // ── what is much thicker than the pen ──
  // A bold line of a plan is up to 0.7 mm thick, a wall drawn black from about 1 mm on (10 cm at 1:100).
  var thick = Math.max(o.mm > 0 ? Math.min(0.86 * o.mm, 6 * pen + 3) : 2.7 * pen + 1.5, 1.6 * pen + 1.4), r0 = thick / 2 + 0.3, INF = 1e6;
  function dist(M, val){ // how far each point is from the nearest one that is not val (3-4 steps, in thirds of a point)
    var T = new Int32Array(n), i, x, y; for(i = 0; i < n; i++) T[i] = M[i] === val ? INF : 0;
    for(y = 0; y < h; y++) for(x = 0; x < w; x++){ i = y * w + x; var t = T[i]; if(!t) continue; if(x && T[i - 1] + 3 < t) t = T[i - 1] + 3; if(y){ if(T[i - w] + 3 < t) t = T[i - w] + 3; if(x && T[i - w - 1] + 4 < t) t = T[i - w - 1] + 4; if(x < w - 1 && T[i - w + 1] + 4 < t) t = T[i - w + 1] + 4; } T[i] = t; }
    for(y = h - 1; y >= 0; y--) for(x = w - 1; x >= 0; x--){ i = y * w + x; var t2 = T[i]; if(!t2) continue; if(x < w - 1 && T[i + 1] + 3 < t2) t2 = T[i + 1] + 3; if(y < h - 1){ if(T[i + w] + 3 < t2) t2 = T[i + w] + 3; if(x && T[i + w - 1] + 4 < t2) t2 = T[i + w - 1] + 4; if(x < w - 1 && T[i + w + 1] + 4 < t2) t2 = T[i + w + 1] + 4; } T[i] = t2; }
    return T;
  }
  var T1 = dist(B, 1), core = new Uint8Array(n), any = 0, rt = Math.ceil(r0 * 3); for(i = 0; i < n; i++) if(T1[i] > rt){ core[i] = 1; any++; }
  var S = new Uint8Array(n), sol = [], lump = [], lumpW = 0;
  if(any > 20){
    var PC = pieces(core); PC.C.forEach(function(c){ if(Math.max(c.x1 - c.x0, c.y1 - c.y0) < 2.2 * pen + 1 && c.n < 6 * pen * pen) PC.wipe(c, core); });      // where strokes cross or an arrow ends
    var T2 = dist(core, 0); for(i = 0; i < n; i++) if(B[i] && T2[i] <= rt + 1) S[i] = 1; T2 = null;
    var PS = pieces(S); PS.C.forEach(function(c){ if(c.n < 30 || Math.max(c.x1 - c.x0, c.y1 - c.y0) < 3 * pen){ PS.wipe(c, S); } });
    // columns in black walls: where the black is much wider than any wall is thick
    // (how thick they are is told by the middle line of the black: long for a wall, a point for a column)
    var RW = new Int32Array(800), wm = 0, tW = 0; for(y = 1; y < h - 1; y++) for(x = 1; x < w - 1; x++){ i = y * w + x; var t0 = T1[i]; if(!S[i] || t0 < 6) continue; if((t0 >= T1[i - 1] && t0 >= T1[i + 1]) && (t0 >= T1[i - w] && t0 >= T1[i + w])) RW[Math.min(799, Math.round(2 * t0 / 3) - 1)]++; }
    for(k = 1; k < 799; k++) wm = Math.max(wm, RW[k - 1] + RW[k] + RW[k + 1]); for(k = 798; k > 0 && !tW; k--) if(RW[k - 1] + RW[k] + RW[k + 1] > Math.max(0.08 * wm, 12 * k)) tW = k;
    lumpW = tW; if(tW){ var rc = 0.75 * tW, C2 = new Uint8Array(n), m2 = 0; for(i = 0; i < n; i++) if(S[i] && T1[i] > 3 * rc){ C2[i] = 1; m2++; } if(m2){ var PL = pieces(C2); PL.C.forEach(function(c){ var v = []; if(c.n > 8){ PL.pts(c, function(x, y){ v.push(x, y); }); lump.push({v:v, r:rc}); } }); } C2 = null; }
    outlines(S).forEach(function(v){ var q = tidy(v, true); if(q.length >= 6) sol.push(q); });
  }
  core = T1 = null;
  // the outlines of a mask, along the edges of its points: [x, y, …], closed
  function outlines(M){
    var out = [], seen = new Uint8Array(n), x, y; // an edge above a point of the mask, walked with the mask to the right
    for(y = 1; y < h - 1; y++) for(x = 1; x < w - 1; x++){
      var i0 = y * w + x; if(!M[i0] || M[i0 - w] || seen[i0] & 1) continue; var X = x, Y = y, d = 0, v = [], c = 0; // d: 0 right along the top, 1 down the right side, 2 left along the bottom, 3 up the left side
      do {
        var q = Y * w + X; if(d === 0) seen[q] |= 1; v.push(d === 1 || d === 2 ? X + 1 : X, d === 2 || d === 3 ? Y + 1 : Y);
        var fx = [1, 0, -1, 0][d], fy = [0, 1, 0, -1][d], ox = [0, 1, 0, -1][d], oy = [-1, 0, 1, 0][d];
        if(M[(Y + fy + oy) * w + X + fx + ox]){ X += fx + ox; Y += fy + oy; d = (d + 3) & 3; } else if(M[(Y + fy) * w + X + fx]){ X += fx; Y += fy; } else d = (d + 1) & 3;
      } while(!(X === x && Y === y && d === 0) && ++c < 4e6);
      if(v.length >= 24) out.push(v);
    }
    return out;
  }

  // ── thin strokes: down to one point, then followed ──
  var K = new Uint8Array(n), list = [], grow = new Uint8Array(n);
  if(any > 20){ for(y = 1; y < h - 1; y++) for(x = 1; x < w - 1; x++){ i = y * w + x; if(S[i]) for(j = -1; j <= 1; j++) for(k = -1; k <= 1; k++) grow[i + j * w + k] = 1; } }
  for(i = 0; i < n; i++) if(B[i] && !grow[i]){ K[i] = 1; list.push(i); } grow = null;
  (function(){
    var nb = [-w, -w + 1, 1, w + 1, w, w - 1, -1, -w - 1], L = list, change = true, turn = 0;
    while(change && turn++ < 60){ change = false;
      for(var s = 0; s < 2; s++){ var del = [], keep = [];
        for(var q = 0; q < L.length; q++){ var i = L[q], a = 0, c = 0, p = [], z; for(z = 0; z < 8; z++) p.push(K[i + nb[z]]); for(z = 0; z < 8; z++){ a += p[z]; if(!p[z] && p[(z + 1) & 7]) c++; }
          if(a >= 2 && a <= 6 && c === 1 && (s ? !(p[0] && p[2] && p[6]) && !(p[0] && p[4] && p[6]) : !(p[0] && p[2] && p[4]) && !(p[2] && p[4] && p[6]))) del.push(i); else keep.push(i); }
        for(q = 0; q < del.length; q++) K[del[q]] = 0; if(del.length) change = true; L = keep; }
    }
    // corners of a staircase are not needed
    for(var q2 = 0; q2 < L.length; q2++){ var i2 = L[q2], N = K[i2 - w], E = K[i2 + 1], U = K[i2 + w], W = K[i2 - 1]; if((N && E && !K[i2 + w - 1]) || (E && U && !K[i2 - w - 1]) || (U && W && !K[i2 - w + 1]) || (W && N && !K[i2 + w + 1])) if(!(N && U) && !(E && W)) K[i2] = 0; }
    list = L.filter(function(i){ return K[i]; });
  })();
  var NB = [-w, 1, w, -1, -w + 1, w + 1, w - 1, -w - 1], deg = function(i){ var c = 0; for(var z = 0; z < 8; z++) c += K[i + NB[z]]; return c; }, node = new Uint8Array(n), nodes = [];
  list.forEach(function(i){ var d = deg(i); if(d !== 2){ node[i] = 1; nodes.push(i); } });
  var used = new Uint8Array(n), chains = [];
  function follow(a, b){ // from the node a over b to the next node
    var c = [a, b], p = a, q = b; while(!node[q]){ used[q] = 1; var nx = -1; for(var z = 0; z < 8; z++){ var t = q + NB[z]; if(!K[t] || t === p || (used[t] && !node[t]) || (c.length < 4 && t === a && !node[t])) continue; if(node[t] && t === a && c.length < 3) continue; nx = t; if(node[t]) break; if(z < 4) break; } if(nx < 0) break; c.push(nx); p = q; q = nx; } return c;
  }
  nodes.forEach(function(a){ for(var z = 0; z < 8; z++){ var b = a + NB[z]; if(!K[b] || used[b]) continue; if(node[b]){ if(a < b) chains.push([a, b]); continue; } chains.push(follow(a, b)); } });
  list.forEach(function(i){ if(used[i] || node[i]) return; node[i] = 1; for(var z = 0; z < 8; z++){ var b = i + NB[z]; if(K[b] && !used[b]){ chains.push(follow(i, b)); break; } } });
  // short hairs at the side of a stroke come from the thinning
  var ends = new Map(); chains.forEach(function(c){ [c[0], c[c.length - 1]].forEach(function(e){ ends.set(e, (ends.get(e) || 0) + 1); }); });
  chains = chains.filter(function(c){ if(c.length < 3) return false; var a = ends.get(c[0]), b = ends.get(c[c.length - 1]); return c.length > 1.6 * pen + 2 || (a > 1 && b > 1) || (a < 2 && b < 2 && c.length > 6); });
  // the middle of a stroke at a point of it, finer than the points themselves
  function mid(i, flat){ var x = i % w, y = (i / w) | 0, a = 0, b = 0, m = thick + 2, st = flat ? w : 1; while(a < m && B[i - (a + 1) * st]) a++; while(b < m && B[i + (b + 1) * st]) b++; if(a + b + 1 > thick + 1.5) return null; return flat ? [x + 0.5, y + 0.5 + (b - a) / 2] : [x + 0.5 + (b - a) / 2, y + 0.5]; }

  // ── straight pieces and arcs along a chain of points ──
  function dp(v, tol){ var m = v.length >> 1, keep = new Uint8Array(m), st = [0, m - 1]; keep[0] = keep[m - 1] = 1; while(st.length){ var b = st.pop(), a = st.pop(), ax = v[2 * a], ay = v[2 * a + 1], dx = v[2 * b] - ax, dy = v[2 * b + 1] - ay, L = Math.hypot(dx, dy), md = tol, mi = -1; for(var i = a + 1; i < b; i++){ var e = L > 1e-9 ? Math.abs((v[2 * i] - ax) * dy - (v[2 * i + 1] - ay) * dx) / L : Math.hypot(v[2 * i] - ax, v[2 * i + 1] - ay); if(e > md){ md = e; mi = i; } } if(mi > 0){ keep[mi] = 1; st.push(a, mi, mi, b); } } var out = []; for(var q = 0; q < m; q++) if(keep[q]) out.push(q); return out; }
  function fit(v, a, b){ // the line through the points a … b: [x, y, ux, uy]
    var m = b - a + 1, cut = m > 14 ? 2 : m > 8 ? 1 : 0, mx = 0, my = 0, c = 0, i; for(i = a + cut; i <= b - cut; i++){ mx += v[2 * i]; my += v[2 * i + 1]; c++; } mx /= c; my /= c; var xx = 0, xy = 0, yy = 0; for(i = a + cut; i <= b - cut; i++){ var dx = v[2 * i] - mx, dy = v[2 * i + 1] - my; xx += dx * dx; xy += dx * dy; yy += dy * dy; } var t = 0.5 * Math.atan2(2 * xy, xx - yy); return [mx, my, Math.cos(t), Math.sin(t)];
  }
  function meet(p, q){ var d = p[2] * q[3] - p[3] * q[2]; if(Math.abs(d) < 0.12) return null; var t = ((q[0] - p[0]) * q[3] - (q[1] - p[1]) * q[2]) / d; return [p[0] + p[2] * t, p[1] + p[3] * t]; }
  function drop(p, x, y){ var t = (x - p[0]) * p[2] + (y - p[1]) * p[3]; return [p[0] + p[2] * t, p[1] + p[3] * t]; }
  function tidy(v, closed){ // an outline: its corners where the lines through its sides meet
    var m = v.length >> 1; if(closed){ var far = 0, fd = 0; for(var i = 0; i < m; i++){ var d = Math.hypot(v[2 * i] - v[0], v[2 * i + 1] - v[1]); if(d > fd){ fd = d; far = i; } } var r = v.slice(2 * far).concat(v.slice(0, 2 * far)); v = r.concat([r[0], r[1]]); }
    var I = dp(v, Math.max(1.15, 0.28 * pen)), L = []; for(var q = 0; q + 1 < I.length; q++) if(I[q + 1] - I[q] >= 5) L.push(fit(v, I[q], I[q + 1]).concat([I[q], I[q + 1]])); if(L.length < 3) return [];
    var out = []; for(q = 0; q < L.length; q++){ var A = L[q], C = L[(q + 1) % L.length], M = meet(A, C), e = [v[2 * A[5]], v[2 * A[5] + 1]], s = [v[2 * C[4]], v[2 * C[4] + 1]]; if(M && Math.hypot(M[0] - e[0], M[1] - e[1]) < 4 * pen + 6 && Math.hypot(M[0] - s[0], M[1] - s[1]) < 4 * pen + 6) out.push(M[0], M[1]); else { var a = drop(A, e[0], e[1]), b = drop(C, s[0], s[1]); out.push(a[0], a[1], b[0], b[1]); } } return out;
  }
  function circle(v, a, b){ var m = b - a + 1, mx = 0, my = 0, q; for(q = a; q <= b; q++){ mx += v[2 * q]; my += v[2 * q + 1]; } mx /= m; my /= m; var uu = 0, uv = 0, vv = 0, u3 = 0, v3 = 0, uvv = 0, vuu = 0; for(q = a; q <= b; q++){ var s = v[2 * q] - mx, t = v[2 * q + 1] - my; uu += s * s; uv += s * t; vv += t * t; u3 += s * s * s; v3 += t * t * t; uvv += s * t * t; vuu += t * s * s; } var d = 2 * (uu * vv - uv * uv); if(Math.abs(d) < 1e-6) return null; var uc = (vv * (u3 + uvv) - uv * (v3 + vuu)) / d, vc = (uu * (v3 + vuu) - uv * (u3 + uvv)) / d; return [mx + uc, my + vc, Math.sqrt(uc * uc + vc * vc + (uu + vv) / m)]; }
  function off(v, a, b, C){ var m = 0; for(var q = a; q <= b; q++) m = Math.max(m, Math.abs(Math.hypot(v[2 * q] - C[0], v[2 * q + 1] - C[1]) - C[2])); return m; }
  var seg = [], arc = [], tolA = Math.max(1.1, 0.35 * pen);
  chains.forEach(function(c){
    var lone = (ends.get(c[0]) || 0) < 2 && (ends.get(c[c.length - 1]) || 0) < 2, m = c.length, v = new Array(2 * m), i; for(i = 0; i < m; i++){ var a = c[Math.max(0, i - 4)], b = c[Math.min(m - 1, i + 4)], dx = Math.abs(b % w - a % w), dy = Math.abs(((b / w) | 0) - ((a / w) | 0)), z = mid(c[i], dx >= dy) || [c[i] % w + 0.5, ((c[i] / w) | 0) + 0.5]; v[2 * i] = z[0]; v[2 * i + 1] = z[1]; }
    var I = dp(v, Math.max(1.05, 0.3 * pen)), A = [], s = 0;
    // pieces that bend one way, step by step
    while(s + 2 < I.length){
      var turn = function(q){ var ax = v[2 * I[q + 1]] - v[2 * I[q]], ay = v[2 * I[q + 1] + 1] - v[2 * I[q] + 1], bx = v[2 * I[q + 2]] - v[2 * I[q + 1]], by = v[2 * I[q + 2] + 1] - v[2 * I[q + 1] + 1]; return Math.atan2(ax * by - ay * bx, ax * bx + ay * by); }, t = turn(s), sg = Math.sign(t); if(!(Math.abs(t) > 0.05 && Math.abs(t) < 1)){ s++; continue; }
      var e = s + 2; while(e + 1 < I.length){ var t2 = turn(e - 1); if(t2 * sg < 0.03 || Math.abs(t2) > 1) break; e++; }
      if(e - s >= 2){ var a0 = 0, b0 = 0, C = null, okk = false;
        // the longest part of it that lies on one circle: a door's swing often runs on into the side of its opening
        for(var ln = e - s; ln >= 2 && !okk; ln--) for(var q0 = s; q0 + ln <= e && !okk; q0++){ var K1 = circle(v, I[q0], I[q0 + ln]); if(K1 && off(v, I[q0], I[q0 + ln], K1) <= tolA + 0.004 * K1[2]){ okk = true; C = K1; a0 = I[q0]; b0 = I[q0 + ln]; } }
        if(okk && C[2] > 2.5 * pen && C[2] < 0.5 * Math.max(w, h)){
          // as far as it stays on the circle
          while(a0 > 0 && Math.abs(Math.hypot(v[2 * a0 - 2] - C[0], v[2 * a0 - 1] - C[1]) - C[2]) < 0.8) a0--; while(b0 < m - 1 && Math.abs(Math.hypot(v[2 * b0 + 2] - C[0], v[2 * b0 + 3] - C[1]) - C[2]) < 0.8) b0++;
          var sw = 0; for(i = a0; i < b0; i++){ var d1 = Math.atan2(v[2 * i + 3] - C[1], v[2 * i + 2] - C[0]) - Math.atan2(v[2 * i + 1] - C[1], v[2 * i] - C[0]); while(d1 > Math.PI) d1 -= 2 * Math.PI; while(d1 < -Math.PI) d1 += 2 * Math.PI; sw += d1; }
          if(Math.abs(sw) > 0.55 && Math.abs(sw) * C[2] > 7 * pen && C[2] * (1 - Math.cos(Math.min(Math.PI, Math.abs(sw) / 2))) > Math.max(3, 1.4 * pen)) A.push([a0, b0, C, sw]); } }
      s = Math.max(s + 1, e - 1);
    }
    A.forEach(function(q){ arc.push([q[2][0], q[2][1], q[2][2], Math.atan2(v[2 * q[0] + 1] - q[2][1], v[2 * q[0]] - q[2][0]), q[3]]); });
    for(s = 0; s + 1 < I.length; s++){ var p = I[s], r = I[s + 1]; if(A.some(function(q){ return Math.min(r, q[1]) - Math.max(p, q[0]) > 0.5 * (r - p); })) continue; A.forEach(function(q){ if(q[0] > p && q[0] < r) r = q[0]; if(q[1] > p && q[1] < r) p = q[1]; }); if(r - p < 3) continue; var F = r - p >= 5 ? fit(v, p, r) : null, a1 = [v[2 * p], v[2 * p + 1]], b1 = [v[2 * r], v[2 * r + 1]]; if(F){ a1 = drop(F, a1[0], a1[1]); b1 = drop(F, b1[0], b1[1]); } seg.push([a1[0], a1[1], b1[0], b1[1], lone && p === I[0] && r === I[I.length - 1] ? 1 : 0]); }
  });

  // a short stroke has to stand out from both its sides as the long ones do: the grain of a shaded wall does not
  (function(){
    var at = function(x, y){ x = x | 0; y = y | 0; return x < 0 || y < 0 || x >= w || y >= h ? 0 : D[y * w + x]; }, see = function(q){ var L = Math.hypot(q[2] - q[0], q[3] - q[1]), ux = (q[2] - q[0]) / L, uy = (q[3] - q[1]) / L, m = Math.max(3, Math.min(60, L / 1.5)) | 0, c = 0, a = 0, b = 0, g = pen / 2 + 2.6; for(var i = 0; i < m; i++){ var t = L * (i + 0.5) / m, x = q[0] + ux * t, y = q[1] + uy * t; c += Math.max(at(x, y), at(x - uy * 0.8, y + ux * 0.8), at(x + uy * 0.8, y - ux * 0.8)); a += at(x - uy * g, y + ux * g); b += at(x + uy * g, y - ux * g); } return [L, (c - Math.max(a, b)) / m]; };
    var V = seg.map(see), R = V.filter(function(v){ return v[0] > 15 * pen; }).map(function(v){ return v[1]; }).sort(function(a, b){ return a - b; }), ref = R.length ? R[R.length >> 1] : 0, K = 15 * pen;
    if(ref > 0) seg = seg.filter(function(q, i){ return V[i][0] >= K || V[i][1] > 0.42 * ref; });
  })(); D = null;

  // ── straightened ──
  function add(H, t, L){ var z = ((t % 90) + 90) % 90, b = Math.round(z * 10) % 900; H[b] += L; }
  var HA = new Float64Array(900), all = seg.slice(); sol.forEach(function(v){ var m = v.length >> 1; for(var i = 0; i < m; i++){ var j = (i + 1) % m; all.push([v[2 * i], v[2 * i + 1], v[2 * j], v[2 * j + 1]]); } });
  all.forEach(function(q){ var L = Math.hypot(q[2] - q[0], q[3] - q[1]); if(L > 12 * pen) add(HA, Math.atan2(q[3] - q[1], q[2] - q[0]) * 180 / Math.PI, L); });
  var sk = 0, sm = 0; for(k = 0; k < 900; k++){ var t4 = 0; for(j = -6; j <= 6; j++) t4 += HA[(k + j + 900) % 900] * (1 - Math.abs(j) / 8); if(t4 > sm){ sm = t4; sk = k; } } var z0 = 0, z1 = 0; for(j = -8; j <= 8; j++){ var hv = HA[(sk + j + 900) % 900]; z0 += hv; z1 += hv * j; } sk = sk / 10 + (z0 ? z1 / z0 / 10 : 0); if(sk > 45) sk -= 90;
  var R0 = sk * Math.PI / 180, cs = Math.cos(R0), sn = Math.sin(R0), HL = [], VL = [], rest = [];
  // an arc goes on as far as there is ink on its circle, to where it stands along or across the walls: a door's swing ends
  // there, and the side of its opening runs on from it. Pieces of one circle are one arc.
  function inkAt(x, y){ var X = x | 0, Y = y | 0; if(X < 1 || Y < 1 || X > w - 2 || Y > h - 2) return 0; var i = Y * w + X; return B[i] || B[i - 1] || B[i + 1] || B[i - w] || B[i + w]; }
  arc.forEach(function(q){
    var sg = Math.sign(q[4]) || 1, st = 0.8 / q[2], full = 2 * Math.PI, past = function(a, d){ var z = ((a - R0) * d) % (Math.PI / 2); return (z + Math.PI / 2) % (Math.PI / 2); }; // how far a is past the last quarter, going the way of d
    [1, 0].forEach(function(e){
      var d = e ? sg : -sg, a = e ? q[3] + q[4] : q[3], b = past(a, d), grow = 0;
      if(b < 0.26 && Math.abs(q[4]) - b > 0.9) grow = -b; else for(var t = st; t < Math.PI / 4 && Math.abs(q[4]) + t < full; t += st){ if(!inkAt(q[0] + q[2] * Math.cos(a + d * t), q[1] + q[2] * Math.sin(a + d * t))) break; grow = t; if(past(a + d * t, d) < st){ break; } }
      if(!e) q[3] += d * grow; q[4] += sg * grow;
    });
  });
  arc.sort(function(p, q){ return Math.abs(q[4]) * q[2] - Math.abs(p[4]) * p[2]; });
  arc = arc.filter(function(q, z){ var lim = Math.max(2, pen); for(var i = 0; i < z; i++){ var p = arc[i]; if(p.off || Math.abs(p[0] - q[0]) > p[2] || Math.abs(p[1] - q[1]) > p[2]) continue; var n2 = 0; for(var k = 0; k <= 4; k++){ var a = q[3] + q[4] * k / 4, x = q[0] + q[2] * Math.cos(a) - p[0], y = q[1] + q[2] * Math.sin(a) - p[1], t = (Math.atan2(y, x) - p[3]) * Math.sign(p[4]); t = ((t % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI); if(Math.abs(Math.hypot(x, y) - p[2]) < lim && (t <= Math.abs(p[4]) + 0.1 || t > 2 * Math.PI - 0.1)) n2++; } if(n2 > 3){ q.off = 1; return false; } } return true; });

  function turnTo(q, lim){ var t = Math.atan2(q[3] - q[1], q[2] - q[0]) * 180 / Math.PI - sk, a = ((t % 90) + 135) % 90 - 45, L = Math.hypot(q[2] - q[0], q[3] - q[1]); return Math.abs(a) <= lim || Math.abs(Math.sin(a * Math.PI / 180)) * L < 1.5 ? (Math.round((t - a) / 90) & 1 ? 2 : 1) : 0; }
  function inA(q){ return [q[0] * cs + q[1] * sn, -q[0] * sn + q[1] * cs, q[2] * cs + q[3] * sn, -q[2] * sn + q[3] * cs]; }
  seg.forEach(function(q){ var L = Math.hypot(q[2] - q[0], q[3] - q[1]), t = L > 3 ? turnTo(q, L > 60 ? 1.2 : 3) : 0, a = inA(q); if(t === 1) HL.push({c:(a[1] + a[3]) / 2, a:Math.min(a[0], a[2]), b:Math.max(a[0], a[2]), k:0, f:q[4]}); else if(t === 2) VL.push({c:(a[0] + a[2]) / 2, a:Math.min(a[1], a[3]), b:Math.max(a[1], a[3]), k:0, f:q[4]}); else rest.push(a); });
  var SV = []; sol.forEach(function(v, z){ var m = v.length >> 1, P = []; for(var i = 0; i < m; i++) P.push(v[2 * i] * cs + v[2 * i + 1] * sn, -v[2 * i] * sn + v[2 * i + 1] * cs); SV.push(P); for(i = 0; i < m; i++){ var j = (i + 1) % m, q = [v[2 * i], v[2 * i + 1], v[2 * j], v[2 * j + 1]], t = turnTo(q, 1.5); if(t === 1) HL.push({c:(P[2 * i + 1] + P[2 * j + 1]) / 2, a:Math.min(P[2 * i], P[2 * j]), b:Math.max(P[2 * i], P[2 * j]), k:1, z:z, i:i, j:j, v:1}); else if(t === 2) VL.push({c:(P[2 * i] + P[2 * j]) / 2, a:Math.min(P[2 * i + 1], P[2 * j + 1]), b:Math.max(P[2 * i + 1], P[2 * j + 1]), k:1, z:z, i:i, j:j, v:0}); } });
  // lines of one direction that lie in one place get one place
  var near = Math.max(1.3, 0.45 * pen); function level(L){ L.sort(function(p, q){ return p.c - q.c; }); for(var s = 0; s < L.length;){ var e = s + 1, c0 = L[s].c; while(e < L.length && L[e].c - L[e - 1].c < 0.75 && L[e].c - c0 < 2 * near) e++; var m = 0, W = 0; for(var i = s; i < e; i++){ var l = L[i].b - L[i].a; m += L[i].c * l * l; W += l * l; } if(W) for(i = s; i < e; i++) L[i].c = m / W; s = e; } }
  level(HL); level(VL);
  // the strokes of an axis or a hidden line, one after the other: no wall
  function dashes(L){ var F = L.filter(function(q){ return q.f && q.b - q.a < (o.mm > 0 ? 16 * o.mm : 0.032 * Math.max(w, h)); }).sort(function(p, q){ return p.a - q.a; }), g = o.mm > 0 ? 8 * o.mm : 0.018 * Math.max(w, h); F.forEach(function(q){ if(q.off) return; var R = [q], e = q; for(;;){ var z = null; F.forEach(function(t){ if(t !== e && Math.abs(t.c - e.c) < near + 0.5 && t.a > e.b && t.a - e.b < g && (!z || t.a < z.a)) z = t; }); if(!z) break; R.push(z); e = z; } if(R.length > 2) R.forEach(function(t){ t.off = 1; }); }); return L.filter(function(q){ return !q.off; }); }
  HL = dashes(HL); VL = dashes(VL);
  // is there ink under the middle of a stroke, from a to b along it: the share of its points
  function under(q, a, b, v){ var c = 0, m = 0; for(var t = a; t <= b; t += 0.8){ var x = v ? q.c : t, y = v ? t : q.c, X = (x * cs - y * sn) | 0, Y = (x * sn + y * cs) | 0; m++; if(X < 1 || Y < 1 || X > w - 2 || Y > h - 2) continue; var i = Y * w + X; if(B[i] || B[v ? i - 1 : i - w] || B[v ? i + 1 : i + w]) c++; } return m ? c / m : 1; }
  function black(c, t, v){ var x = v ? c : t, y = v ? t : c, X = (x * cs - y * sn) | 0, Y = (x * sn + y * cs) | 0; return X > 0 && Y > 0 && X < w && Y < h && S[Y * w + X]; }
  function glue(L, v){ var M = new Map(), out = []; L.forEach(function(q){ if(q.k) return; var k1 = q.c.toFixed(4); if(!M.has(k1)) M.set(k1, []); M.get(k1).push(q); }); M.forEach(function(A){ A.sort(function(p, q){ return p.a - q.a; }); var cur = null; A.forEach(function(q){ if(cur && (q.a - cur.b < 2.2 * pen + 3 || (q.a - cur.b < 60 * pen && under(q, cur.b, q.a, v) > 0.9))) cur.b = Math.max(cur.b, q.b); else out.push(cur = {c:q.c, a:q.a, b:q.b}); }); });
    // and on to where the ink ends: at a crossing the thinned stroke stops short
    out.forEach(function(q){ for(var t = 0; t < 12 * pen && under(q, q.b + 0.8, q.b + 0.8, v) && !black(q.c, q.b + 0.8, v); t++) q.b += 0.8; for(t = 0; t < 12 * pen && under(q, q.a - 0.8, q.a - 0.8, v) && !black(q.c, q.a - 0.8, v); t++) q.a -= 0.8; }); return out; }
  var H1 = glue(HL, false), V1 = glue(VL, true), min = 3.2 * pen + 3; HL.concat(VL).forEach(function(q){ if(q.k){ SV[q.z][2 * q.i + q.v] = q.c; SV[q.z][2 * q.j + q.v] = q.c; } });
  // an end that comes near a line across it reaches it
  function reach(A, C, solA){ var S1 = C.slice().sort(function(p, q){ return p.c - q.c; }), cs1 = S1.map(function(q){ return q.c; }), g = 1.9 * pen + 2.5; function low(t){ var a = 0, b = cs1.length; while(a < b){ var m = (a + b) >> 1; if(cs1[m] < t) a = m + 1; else b = m; } return a; }
    A.forEach(function(q){ ["a", "b"].forEach(function(e){ var s = q[e], best = null, bd = g; for(var i = low(s - g); i < S1.length && S1[i].c <= s + g; i++){ var l = S1[i]; if(q.c < l.a - g || q.c > l.b + g) continue; var d = Math.abs(l.c - s); if(d < bd){ bd = d; best = l; } } if(best && (e === "a" ? q.b - best.c : best.c - q.a) > 1) q[e] = best.c; }); }); }
  var VS = VL.filter(function(q){ return q.k; }), HS = HL.filter(function(q){ return q.k; }); reach(H1, V1.concat(VS)); reach(V1, H1.concat(HS));
  // a short piece that hangs on a line by one end: what is left of a letter that touches it
  if(!o.letters){ var spur = function(A, C, CS){ var g = 1.9 * pen + 2.5; return A.filter(function(q){ if(q.b - q.a > 0.9 * small) return true; var tied = function(s){ return C.concat(CS).some(function(l){ return Math.abs(l.c - s) < g && q.c > l.a - g && q.c < l.b + g; }) || A.some(function(l){ return l !== q && Math.abs(l.c - q.c) < 1 && (Math.abs(l.a - s) < g || Math.abs(l.b - s) < g); }); }; return tied(q.a) && tied(q.b); }); }, H2 = spur(H1, V1, VS), V2 = spur(V1, H1, HS); H1 = H2; V1 = V2; }
  var back = function(x, y){ return [x * cs - y * sn, x * sn + y * cs]; }, lo = o.letters ? min : 1.5 * pen + 2, out = [];      // what is short and still there runs from line to line: the side of an opening
  H1.forEach(function(q){ if(q.b - q.a >= lo) out.push([...back(q.a, q.c), ...back(q.b, q.c)]); }); V1.forEach(function(q){ if(q.b - q.a >= lo) out.push([...back(q.c, q.a), ...back(q.c, q.b)]); }); rest.forEach(function(a){ if(Math.hypot(a[2] - a[0], a[3] - a[1]) >= min) out.push([...back(a[0], a[1]), ...back(a[2], a[3])]); });
  // corners that the scan has rounded off become corners again, steps of a point go
  function square(P){
    var V = [], i, go = true, turns = 0, lim = Math.max(5, 0.5 * (lumpW || thick)); for(i = 0; i < P.length; i += 2) V.push([P[i], P[i + 1]]);
    var ty = function(a, b){ return Math.abs(a[1] - b[1]) < 1e-6 ? 1 : Math.abs(a[0] - b[0]) < 1e-6 ? 2 : 0; }, ln = function(a, b){ return Math.hypot(a[0] - b[0], a[1] - b[1]); };
    while(go && V.length > 3 && turns++ < 4000){ go = false;
      for(i = 0; i < V.length && !go; i++){ var m = V.length, A = V[(i + m - 1) % m], a = V[i], b = V[(i + 1) % m], C = V[(i + 2) % m], t = ty(a, b), l = ln(a, b), t0 = ty(A, a), t1 = ty(b, C);
        if(l < 1e-6 || (t && t === t0)){ V.splice(i, 1); go = true; break; }
        if(t0 && t1 && t0 !== t1 && !t && l < lim){ var M = t0 === 1 ? [b[0], a[1]] : [a[0], b[1]]; a[0] = M[0]; a[1] = M[1]; V.splice((i + 1) % m, 1); go = true; break; }
        if(t0 && t0 === t1 && !t && l < 1.4 * lumpW && Math.abs(t0 === 1 ? a[0] - b[0] : a[1] - b[1]) < 0.4 * l){ var z2 = t0 === 1 ? 0 : 1; a[z2] = b[z2] = (a[z2] + b[z2]) / 2; go = true; break; }      // the end of a wall
        if(t0 && !t && !t1){ var Dv = V[(i + 3) % m], t2 = ty(C, Dv), cd = ln(a, C); if(t2 === t0 && cd < 1.4 * lumpW && Math.abs((b[0] - a[0]) * (C[1] - a[1]) - (b[1] - a[1]) * (C[0] - a[0])) / (cd || 1) < 0.35 * lumpW){ V.splice((i + 1) % m, 1); go = true; break; } }
        if(t0 && t0 === t1 && t !== t0 && l < (t ? 1.7 : lim) && Math.abs(t0 === 1 ? a[1] - b[1] : a[0] - b[0]) < 1.7){ var z = t0 === 1 ? 1 : 0; if(ln(A, a) > ln(b, C)){ b[z] = C[z] = a[z]; } else { A[z] = a[z] = b[z]; } go = true; break; }
      } }
    var o3 = []; V.forEach(function(q){ o3.push(q[0], q[1]); }); return o3;
  }
  SV = SV.map(square);
  // a black piece that is all but a rectangle is a column, or a piece of wall
  SV = SV.map(function(P){ var b = [Infinity, Infinity, -Infinity, -Infinity], A = 0; for(var i = 0, j = P.length - 2; i < P.length; j = i, i += 2){ b[0] = Math.min(b[0], P[i]); b[2] = Math.max(b[2], P[i]); b[1] = Math.min(b[1], P[i + 1]); b[3] = Math.max(b[3], P[i + 1]); A += P[j] * P[i + 1] - P[i] * P[j + 1]; } A = Math.abs(A) / 2; if(!(A > (P.length === 8 ? 0.84 : 0.9) * (b[2] - b[0]) * (b[3] - b[1]))) return P; if(P.length === 8){ var xs = [P[0], P[2], P[4], P[6]].sort(function(a, b){ return a - b; }), ys = [P[1], P[3], P[5], P[7]].sort(function(a, b){ return a - b; }); b = [(xs[0] + xs[1]) / 2, (ys[0] + ys[1]) / 2, (xs[2] + xs[3]) / 2, (ys[2] + ys[3]) / 2]; } return [b[0], b[1], b[2], b[1], b[2], b[3], b[0], b[3]]; });
  var col = []; lump.forEach(function(q){ var b = [Infinity, Infinity, -Infinity, -Infinity]; for(var i = 0; i < q.v.length; i += 2){ var x = q.v[i] + 0.5, y = q.v[i + 1] + 0.5, X = x * cs + y * sn, Y = -x * sn + y * cs; if(X < b[0]) b[0] = X; if(X > b[2]) b[2] = X; if(Y < b[1]) b[1] = Y; if(Y > b[3]) b[3] = Y; } b[0] -= q.r; b[1] -= q.r; b[2] += q.r; b[3] += q.r; var W = b[2] - b[0], H = b[3] - b[1], mx = (b[0] + b[2]) / 2, my = (b[1] + b[3]) / 2;
    if(Math.max(W, H) > 5 * Math.min(W, H) || SV.some(function(P){ return P.length === 8 && mx > Math.min(P[0], P[4]) && mx < Math.max(P[0], P[4]) && my > Math.min(P[1], P[5]) && my < Math.max(P[1], P[5]); })) return; col.push([...back(b[0], b[1]), ...back(b[2], b[1]), ...back(b[2], b[3]), ...back(b[0], b[3])]); });
  sol = SV.map(function(P){ var v = []; for(var i = 0; i < P.length; i += 2) v.push(...back(P[i], P[i + 1])); return v; });
  return {seg:out, arc:arc, sol:sol, col:col, pen:pen, skew:sk, ink:ink / n, w:w, h:h};
}
// Off the main thread when possible.
function sknRead(px, w, h, o){
  return new Promise((res, rej) => {
    let wk = null, url = null; const here = p => { try{ res(_sknRead(p, w, h, o)); }catch(e){ rej(e); } };
    try{ url = URL.createObjectURL(new Blob(["var core=" + _sknRead.toString() + ";self.onmessage=function(e){try{self.postMessage({ok:1,r:core(e.data.px,e.data.w,e.data.h,e.data.o)});}catch(x){self.postMessage({err:String(x&&x.message||x)});}};"], {type:"text/javascript"})); wk = new Worker(url); }catch(e){ wk = null; }
    const end = () => { try{ wk.terminate(); }catch(e){} try{ URL.revokeObjectURL(url); }catch(e){} };
    if(!wk){ try{ URL.revokeObjectURL(url); }catch(e){} return here(px); }
    wk.onmessage = e => { end(); if(e.data && e.data.ok) res(e.data.r); else rej(new Error((e.data && e.data.err) || "the picture could not be read")); };
    wk.onerror = e => { try{ e.preventDefault(); }catch(_){} end(); rej(new Error("the picture could not be read on this device")); };
    wk.postMessage({px, w, h, o:o || {}});
  });
}
// The brightness of each point of a canvas.
function sknGray(cv){
  const w = cv.width, h = cv.height, cx = cv.getContext("2d", {willReadFrequently:true}), out = new Uint8Array(w * h), step = 256;
  for(let y = 0; y < h; y += step){ const n = Math.min(step, h - y), d = cx.getImageData(0, y, w, n).data; for(let i = 0, j = y * w, m = w * n; i < m; i++, j++){ const a = d[4 * i + 3]; out[j] = a < 255 ? 255 - (255 - (0.299 * d[4 * i] + 0.587 * d[4 * i + 1] + 0.114 * d[4 * i + 2])) * a / 255 : 0.299 * d[4 * i] + 0.587 * d[4 * i + 1] + 0.114 * d[4 * i + 2]; } }
  return out;
}
// What was read, as the background that the wall reader (78) takes: in the units of the picture, y upwards from its top edge.
// Four lines that meet at their ends are one closed shape: a desk, a shaft, a cabinet.
// f: points of the stored picture for a point that was read; at: where that picture lies, {k: units for a point, x, y: its upper left corner}
function sknBg(R, f, at){
  const s = (f || 1) * (at && at.k > 0 ? at.k : 1), ox = (at && at.x) || 0, oy = (at && at.y) || 0;
  const P = (v, z, f) => { const p = new Float64Array(v.length); for(let i = 0; i < v.length; i += 2){ p[i] = v[i] * s; p[i + 1] = -v[i + 1] * s; } const g = {z:z ? 1 : 0, p}; if(f) g.f = f; return g; };
  const S = R.seg, EM = new Map(), K = (x, y) => Math.round(x) * 8191 + Math.round(y), near = (x, y) => { const o = []; for(let a = -1; a < 2; a++) for(let b = -1; b < 2; b++) (EM.get(K(x + a, y + b)) || []).forEach(q => { if(Math.hypot(S[q[0]][2 * q[1]] - x, S[q[0]][2 * q[1] + 1] - y) < 1.2) o.push(q); }); return o; };
  S.forEach((q, i) => [0, 1].forEach(e => { const k = K(q[2 * e], q[2 * e + 1]); if(!EM.has(k)) EM.set(k, []); EM.get(k).push([i, e]); }));
  const used = new Uint8Array(S.length), quad = [], end = (i, e) => [S[i][2 * e], S[i][2 * e + 1]];
  S.forEach((q, i) => {
    if(used[i]) return; const go = (i, e) => { const p = end(i, e), d = end(i, 1 - e), L = Math.hypot(p[0] - d[0], p[1] - d[1]); return near(p[0], p[1]).filter(n => { if(n[0] === i || used[n[0]]) return false; const a = end(n[0], n[1]), b = end(n[0], 1 - n[1]), l = Math.hypot(b[0] - a[0], b[1] - a[1]); return Math.abs((p[0] - d[0]) * (b[0] - a[0]) + (p[1] - d[1]) * (b[1] - a[1])) < 0.06 * L * l; }); };
    for(const b of go(i, 1)) for(const c of go(b[0], 1 - b[1])) for(const d of go(c[0], 1 - c[1])){ if(new Set([i, b[0], c[0], d[0]]).size < 4) continue; const z = end(d[0], 1 - d[1]), o = end(i, 0); if(Math.hypot(z[0] - o[0], z[1] - o[1]) > 1.5) continue; [i, b[0], c[0], d[0]].forEach(x => used[x] = 1); quad.push([o[0], o[1], q[2], q[3], ...end(b[0], 1 - b[1]), ...end(c[0], 1 - c[1])]); return; }
  });
  const L = S.filter((q, i) => !used[i]).map(q => P(q.slice(0, 4), 0)).concat(quad.map(v => P(v, 1)));
  R.arc.forEach(q => { const n = Math.max(6, Math.ceil(Math.abs(q[4]) / (Math.PI / 24))), v = []; for(let i = 0; i <= n; i++){ const a = q[3] + q[4] * i / n; v.push(q[0] + q[2] * Math.cos(a), q[1] + q[2] * Math.sin(a)); } L.push(P(v, 0)); });
  const ly = [{n:"Scan lines", c:7, polys:L, texts:[]}, {n:"Scan solid", c:8, polys:R.sol.map(v => P(v, 1, 1)), texts:[]}]; if(R.col && R.col.length) ly.push({n:"Scan columns", c:6, polys:R.col.map(v => P(v, 1, 1)), texts:[]});
  return {kind:"dxf", o:[ox, oy], scan:1, ext:{minX:ox, minY:oy - R.h * s, maxX:ox + R.w * s, maxY:oy}, layers:ly};
}

Object.assign(window, {sknRead, _sknRead, sknGray, sknBg});
