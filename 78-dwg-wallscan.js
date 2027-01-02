// ═══════════════════════════════════════════════════════════════════════════
// 78 · DRAWINGS — WALLS FROM AN AUTOCAD PLAN (v349)
// The walls of an imported plan are only lines: two faces a wall's thickness
// apart, broken where a door stands and where another wall joins. Here they are
// read back into Girêk's own walls, with their real thickness, and shown over
// the plan before anything is kept.
//
//   lines of the chosen layers → faces → strips between two faces → walls whose
//   ends meet, with the doors and windows that the plan really shows.
//
// Nothing is invented: a gap without a door's arc or a window's lines stays a gap
// unless the person asks for more, and what could not be read is said on screen.
// _dwWlRead works in metres on plain numbers, so it can be tried by itself.
// ═══════════════════════════════════════════════════════════════════════════

function _dwWlRead(In, o){
  var S = In.S, F = In.F, TMIN = o.tmin || 0.05, TMAX = o.tmax || 0.45, PI = Math.PI, i, j, k, work = 0;
  var SKIP = 0.012;                                                   // two faces this near are one face
  function tick(n){ work += n; if(work > (o.work || 6e7)){ var e = new Error("dense"); e.dense = 1; throw e; } }

  // ── 1. the lines, gathered by direction ──
  var G = [], tot = 0;
  for(i = 0; i < F.length; i++){
    if(!(F[i] & 1)) continue;
    var dx = S[4 * i + 2] - S[4 * i], dy = S[4 * i + 3] - S[4 * i + 1], len = Math.hypot(dx, dy);
    if(!(len > 0.002)) continue;
    var th = Math.atan2(dy, dx); if(th < 0) th += PI; if(th >= PI - 1e-7) th -= PI;
    G.push({i:i, th:th, len:len, cv:F[i] & 2 ? 1 : 0, cl:-1, x:(S[4 * i] + S[4 * i + 2]) / 2, y:(S[4 * i + 1] + S[4 * i + 3]) / 2}); tot += len;
  }
  var byT = G.slice().sort(function(a, b){ return a.th - b.th; }), byL = G.slice().sort(function(a, b){ return b.len - a.len; }), cls = [];
  function low(t){ var a = 0, b = byT.length; while(a < b){ var m = (a + b) >> 1; if(byT[m].th < t) a = m + 1; else b = m; } return a; }
  byL.forEach(function(g){
    if(g.cl >= 0) return;
    var C = {id:cls.length, th:g.th, ux:Math.cos(g.th), uy:Math.sin(g.th), g:[]}; cls.push(C);
    [[g.th - 0.014, g.th + 0.014], [g.th - 0.014 + PI, g.th + 0.014 + PI], [g.th - 0.014 - PI, g.th + 0.014 - PI]].forEach(function(w){
      for(var q = low(w[0]); q < byT.length && byT[q].th <= w[1]; q++){
        var h = byT[q]; if(h.cl >= 0) continue;
        var d = Math.abs(h.th - g.th); d = Math.min(d, PI - d);
        if(d * h.len / 2 < 0.0025){ h.cl = C.id; C.g.push(h); }
      }
      tick(1);
    });
  });
  cls.forEach(function(C){
    C.g.forEach(function(h){
      var a = S[4 * h.i] * C.ux + S[4 * h.i + 1] * C.uy, b = S[4 * h.i + 2] * C.ux + S[4 * h.i + 3] * C.uy;
      h.a = Math.min(a, b); h.b = Math.max(a, b); h.c = -h.x * C.uy + h.y * C.ux;
    });
    C.g.sort(function(p, q){ return p.c - q.c || p.a - q.a; });
  });

  // ── 2. stairs, hatching and grids: many lines the same step apart are not walls ──
  var even = 0, treads = [];
  cls.forEach(function(C){
    var A = C.g, n = A.length, nx = new Int32Array(n), run = new Int32Array(n), i, j, hn = 0, hm = 0;
    if(n < 4) return;
    for(i = n - 1; i >= 0; i--){
      nx[i] = -1; run[i] = 1; if(A[i].cv) continue;
      for(j = i + 1; j < n && j < i + 400; j++){
        var d = A[j].c - A[i].c; if(d > 0.37) break; if(d < 0.012 || A[j].cv) continue;
        var ov = Math.min(A[i].b, A[j].b) - Math.max(A[i].a, A[j].a); tick(1);
        if(ov < 0.5 * Math.min(A[i].len, A[j].len) || ov < 0.02) continue;
        if(d > 0.2 && Math.abs(A[i].len - A[j].len) > 0.08 * A[i].len) continue;
        nx[i] = j; var g2 = nx[j] >= 0 ? A[nx[j]].c - A[j].c : -1;
        run[i] = g2 > 0 && Math.abs(g2 - d) <= Math.max(0.004, 0.04 * d) ? run[j] + 1 : 2;
        break;
      }
    }
    var seen = new Uint8Array(n);
    for(i = 0; i < n; i++){
      if(seen[i] || nx[i] < 0) continue;
      var step = A[nx[i]].c - A[i].c, R = [i]; for(j = i; R.length < run[i] && nx[j] >= 0; j = nx[j]) R.push(nx[j]);
      if(R.length < (step <= 0.2 ? 5 : 4)) continue;
      var span = A[R[R.length - 1]].c - A[i].c, L = 0; R.forEach(function(q){ seen[q] = 1; L += A[q].len / R.length; });
      // courses drawn along a wall, from face to face: the two faces stay
      var keep = span <= TMAX + 0.02 && span >= TMIN && L > 2.5 * span;
      if(step <= 0.2 && !keep) R.forEach(function(q){ hn++; hm = Math.max(hm, A[q].len); });
      R.forEach(function(q, z){ if(keep && (z === 0 || z === R.length - 1)) return; A[q].out = 1; even++; if(!keep) treads.push(A[q].i); });
    }
    // the same hatching where a corner cuts it into fewer lines
    if(hn >= 10 && hn > 0.4 * n && hm < 1.2) A.forEach(function(q){ if(!q.out && q.len <= hm + 0.01){ q.out = 1; even++; } });
  });

  // ── 3. faces: what lies on one line, joined ──
  cls.forEach(function(C){
    var L = [], cur = null;
    C.g.forEach(function(h){
      if(h.out) return;
      if(!cur || h.c - cur.c0 > 0.003 || h.c - cur.c > 0.0015){ cur = {c:h.c, c0:h.c, w:0, iv:[], cv:1}; L.push(cur); }
      cur.c = (cur.c * cur.w + h.c * h.len) / (cur.w + h.len); cur.w += h.len; cur.iv.push([h.a, h.b]); if(!h.cv) cur.cv = 0;
    });
    function join(l){ l.iv.sort(function(p, q){ return p[0] - q[0]; }); var o2 = []; l.iv.forEach(function(v){ var z = o2[o2.length - 1]; if(z && v[0] <= z[1] + 0.003) z[1] = Math.max(z[1], v[1]); else o2.push(v.slice()); }); l.iv = o2; }
    L.forEach(join);
    // a face drawn twice, a few millimetres apart
    for(var a = 0; a + 1 < L.length; a++){
      var p = L[a], q = L[a + 1]; if(!p || !q || q.c - p.c > 0.008) continue;
      var ov = 0, i0 = 0, j0 = 0, lp = 0, lq = 0; p.iv.forEach(function(v){ lp += v[1] - v[0]; }); q.iv.forEach(function(v){ lq += v[1] - v[0]; });
      while(i0 < p.iv.length && j0 < q.iv.length){ ov += Math.max(0, Math.min(p.iv[i0][1], q.iv[j0][1]) - Math.max(p.iv[i0][0], q.iv[j0][0])); if(p.iv[i0][1] < q.iv[j0][1]) i0++; else j0++; }
      if(ov < 0.5 * Math.min(lp, lq)) continue;
      var m = lp >= lq ? p : q; m.iv = p.iv.concat(q.iv); m.w = p.w + q.w; m.cv = p.cv && q.cv; join(m); L[a + 1] = m; L[a] = null;
    }
    C.L = L.filter(Boolean); C.L.forEach(function(l, z){ l.z = z; }); C.g = null;
  });

  // ── 4. where two faces run side by side: what thicknesses there are, then which pairs are walls ──
  function sweep(C, each){
    // each(lines side by side here, from, to), for every stretch along which they do not change
    var L = C.L, s0 = 0;
    for(var e = 1; e <= L.length; e++){
      if(e < L.length && L[e].c - L[e - 1].c <= TMAX) continue;
      if(e - s0 >= 2){
        var ev = []; for(var q = s0; q < e; q++) L[q].iv.forEach(function(v){ ev.push([v[0], 1, q], [v[1], 0, q]); });
        ev.sort(function(p, r){ return p[0] - r[0] || p[1] - r[1]; });
        var act = [], at = 0;
        for(var x = 0; x < ev.length;){
          var pos = ev[x][0];
          if(act.length > 1 && pos - at > 0.001){ tick(act.length); for(var g0 = 0, g = 1; g <= act.length; g++) if(g === act.length || L[act[g]].c - L[act[g - 1]].c > TMAX){ if(g - g0 >= 2) each(act.slice(g0, g), at, pos); g0 = g; } }
          for(; x < ev.length && ev[x][0] - pos <= 0.001; x++){ var id = ev[x][2]; if(ev[x][1]){ var y = 0; while(y < act.length && act[y] < id) y++; act.splice(y, 0, id); } else { var w = act.indexOf(id); if(w >= 0) act.splice(w, 1); } }
          at = pos;
        }
      }
      s0 = e;
    }
  }
  // of the lines p…q, those between the first and the last: finishes, a cavity, two leaves, or something else
  function inner(L, A, p, q){
    var m = q - p - 1; if(!m) return 0;
    var a = L[A[p]].c, b = L[A[q]].c, fin = true; for(var z = p + 1; z < q; z++){ var c = L[A[z]].c; if(c - a > 0.045 && b - c > 0.045) fin = false; }
    if(fin) return m > 1 && L[A[p + 1]].c - a <= 0.045 && b - L[A[q - 1]].c <= 0.045 ? 1 : 5;          // plastered on both sides, or a line beside one
    if(m === 2){ var c1 = L[A[p + 1]].c, c2 = L[A[p + 2]].c; if(c2 - c1 <= 0.08 && c1 - a >= 0.05 && b - c2 >= 0.05) return 2; }
    return m === 1 ? 3 : 4;
  }
  var H = new Float64Array(Math.ceil((TMAX + 0.05) / 0.005) + 4);
  function bin(t){ return Math.round(t / 0.005); }
  cls.forEach(function(C){ sweep(C, function(A, s0, s1){
    for(var p = 0; p < A.length; p++) for(var q = p + 1; q < A.length && q < p + 6; q++){ var t = C.L[A[q]].c - C.L[A[p]].c; if(t > TMAX) break; if(t < TMIN) continue; var k = inner(C.L, A, p, q); if(k < 4 || k === 5) H[bin(t)] += (s1 - s0) * (k ? 0.9 : 1); }
  }); });
  var hMax = 0; for(i = 0; i < H.length; i++) hMax = Math.max(hMax, 0.4 * (H[i - 1] || 0) + H[i] + 0.4 * (H[i + 1] || 0));
  function pop(t){ var b = bin(t); return hMax ? (0.4 * (H[b - 1] || 0) + H[b] + 0.4 * (H[b + 1] || 0)) / hMax : 0; }
  function leaf(t){ return 1 + 0.6 * pop(t) - 0.58 * t; }               // how much a pair this far apart looks like a wall of this plan; two leaves of a cavity wall count as both
  var W = [];                                                          // the strips: {C, c0, c1, a, b}
  function runs(l, a, b){ return !!l && l.iv.some(function(v){ return v[0] <= a + 0.004 && v[1] >= b - 0.004; }); }
  function whole(C, c, a, b){ var L = C.L || []; for(var z = 0; z < L.length; z++) if(Math.abs(L[z].c - c) <= SKIP && runs(L[z], a, b)) return true; return false; }
  // Beside a window's lines, or a line that runs through the wall, a thinner or thicker piece may have been read.
  // Where both faces of the wall next to it run on, it is that wall.
  function settle(C){
    var L = C.W.sort(function(p, q){ return p.a - q.a; }), again = true, turns = 0;
    while(again && turns++ < 6){ again = false;
      var end = new Map(), beg = new Map(), key = function(s){ return Math.round(s / 0.01); };
      L.forEach(function(v){ if(v.off) return; [end, beg].forEach(function(M, q){ var k = key(q ? v.a : v.b); if(!M.has(k)) M.set(k, []); M.get(k).push(v); }); });
      L.forEach(function(v){
        if(v.off) return; tick(1);
        var N = []; [-1, 0, 1].forEach(function(d){ (end.get(key(v.a) + d) || []).forEach(function(w){ if(w !== v && !w.off && Math.abs(w.b - v.a) < 0.004) N.push(w); }); (beg.get(key(v.b) + d) || []).forEach(function(w){ if(w !== v && !w.off && Math.abs(w.a - v.b) < 0.004) N.push(w); }); });
        var lv = v.b - v.a, n = N.filter(function(w){ var lw = w.b - w.a, two = 0; N.forEach(function(q){ if(q !== w && (q.a < v.a) !== (w.a < v.a) && Math.abs(q.c0 - w.c0) <= SKIP && Math.abs(q.c1 - w.c1) <= SKIP) two = q.b - q.a; });
          var out = w.c0 <= v.c0 + SKIP && w.c1 >= v.c1 - SKIP; return (out ? two || lw > lv : two ? lw + two > 2 * lv : lw > 3 * lv) && Math.min(w.c1, v.c1) - Math.max(w.c0, v.c0) > 0.02 && (Math.abs(w.c0 - v.c0) > SKIP || Math.abs(w.c1 - v.c1) > SKIP) && whole(C, w.c0, v.a, v.b) && whole(C, w.c1, v.a, v.b); }).sort(function(p, q){ return (q.b - q.a) - (p.b - p.a); })[0];
        if(!n || L.some(function(w){ return w !== v && !w.off && w.a < v.b - 0.01 && w.b > v.a + 0.01 && w.c0 < n.c1 - 0.01 && w.c1 > n.c0 + 0.01 && !(w.c0 >= n.c0 - SKIP && w.c1 <= n.c1 + SKIP); })) return;
        L.forEach(function(w){ if(w !== v && !w.off && w.a >= v.a - 0.004 && w.b <= v.b + 0.004 && w.c0 >= n.c0 - SKIP && w.c1 <= n.c1 + SKIP) w.off = "in"; });
        n.a = Math.min(n.a, v.a); n.b = Math.max(n.b, v.b); v.off = "in"; again = true;
        L.forEach(function(w){ if(w !== n && !w.off && Math.abs(w.c0 - n.c0) <= SKIP && Math.abs(w.c1 - n.c1) <= SKIP && (Math.abs(w.a - n.b) < 0.004 || Math.abs(w.b - n.a) < 0.004)){ n.a = Math.min(n.a, w.a); n.b = Math.max(n.b, w.b); w.off = "in"; } });
      });
    }
    C.W = L.filter(function(v){ return !v.off; });
  }
  cls.forEach(function(C){
    var L = C.L, open = new Map(), out = [];
    sweep(C, function(A, s0, s1){
      var n = A.length, f = [0], from = [0], z, p;
      for(z = 1; z <= n; z++){
        f[z] = f[z - 1] - 0.25; from[z] = -1;
        for(p = z - 1; p >= 1; p--){
          var t = L[A[z - 1]].c - L[A[p - 1]].c; if(t > TMAX + 1e-4) break; if(t < TMIN - 1e-4) continue;
          var m = z - 1 - p, k = inner(L, A, p - 1, z - 1), w = leaf(t);
          w = !k ? w : k === 2 ? leaf(L[A[p]].c - L[A[p - 1]].c) + leaf(L[A[z - 1]].c - L[A[z - 2]].c) + 0.1 : k === 1 ? w * (1 + m / 2 * Math.min(1, 2.5 * pop(t))) - 0.02 * m : k === 3 ? w - 0.05 : k === 5 ? w - 0.3 : w - 0.12 * m;
          if(f[p - 1] + w > f[z]){ f[z] = f[p - 1] + w; from[z] = p; }
        }
      }
      for(z = n; z > 0;){ if(from[z] < 0){ z--; continue; } p = from[z]; var a = A[p - 1], b = A[z - 1], key = a * 65536 + b, v = open.get(key); if(v && s0 - v.b < 0.0015) v.b = s1; else { v = {C:C, p:a, q:b, c0:L[a].c, c1:L[b].c, a:s0, b:s1, cv:L[a].cv && L[b].cv}; open.set(key, v); out.push(v); } z = p - 1; }
    });
    // the same wall read from faces that differ by a few millimetres, end to end
    out.sort(function(p, q){ return p.a - q.a; });
    var by = [];
    out.forEach(function(v){
      for(var z = by.length - 1, n = 0; z >= 0 && n < 400; z--, n++){ var w = by[z]; tick(1); if(v.a - w.b > 0.004 || v.a - w.b < -0.004) continue; if(Math.abs(w.c0 - v.c0) <= SKIP && Math.abs(w.c1 - v.c1) <= SKIP){ var l1 = w.b - w.a, l2 = v.b - v.a; if(l2 > l1){ w.c0 = v.c0; w.c1 = v.c1; w.p = v.p; w.q = v.q; } w.b = v.b; return; } }
      by.push(v);
    });
    C.W = by; settle(C); C.W.forEach(function(v){ W.push(v); });
  });
  // a small closed shape in a room (a table, a cupboard) can stand as near a wall as another face would. A shaft
  // has a wall on every side of it; what has one on two sides at most is taken away, and the lines are read again.
  // So is a long line that a wall runs beside for a small part of its way only: a grid line, a section line, a border.
  if(!o.again){
    var drop = [], reread = function(flag){ var F2 = Uint8Array.from(F); drop.forEach(function(q){ q.forEach(function(i){ F2[i] = 0; }); }); var o3 = {}, I2 = {}; for(k in o) o3[k] = o[k]; o3[flag] = 1; for(k in In) I2[k] = In[k]; I2.F = F2; return _dwWlRead(I2, o3); };
    // first a line that runs between the two faces of a wall and on past its end, an axis: it hid the real pair
    if(!o.ax){
      G.forEach(function(g){
        if(g.out || g.cv || g.len < 2.5) return; var C = cls[g.cl], P = [], Q = [], on = false;
        C.W.forEach(function(v){ if(Math.abs(v.c0 - g.c) < 0.004 || Math.abs(v.c1 - g.c) < 0.004) on = true; }); if(!on) return;
        C.L.forEach(function(l){ var d = l.c - g.c; if(Math.abs(d) < SKIP || Math.abs(d) > TMAX) return; tick(l.iv.length); var L = 0, a = Infinity, b = -Infinity; l.iv.forEach(function(v){ var x = Math.max(v[0], g.a), y = Math.min(v[1], g.b); if(y > x){ L += y - x; a = Math.min(a, v[0]); b = Math.max(b, v[1]); } }); if(L > 0.4 * g.len) (d < 0 ? P : Q).push({d:d, a:a, b:b}); });
        if(P.some(function(p){ return Q.some(function(q){ return q.d - p.d <= TMAX && q.d - p.d >= TMIN && (g.a < Math.min(p.a, q.a) - 0.3 || g.b > Math.max(p.b, q.b) + 0.3) && Math.abs(p.a - q.a) < 0.7 && Math.abs(p.b - q.b) < 0.7; }); })) drop.push([g.i]);
      });
      if(drop.length) return reread("ax");
    }
    if(!(o.single > 0)) G.forEach(function(g){
      if(g.out || g.cv || g.len < 2.5) return; var m = 0, f = 0, lo = Infinity, hi = -Infinity, C = cls[g.cl];
      C.W.forEach(function(v){ if(Math.abs(v.c0 - g.c) < 0.004 || Math.abs(v.c1 - g.c) < 0.004) m += Math.max(0, Math.min(v.b, g.b) - Math.max(v.a, g.a)); else if(g.c > v.c0 && g.c < v.c1 && Math.min(g.c - v.c0, v.c1 - g.c) <= 0.045 && Math.min(v.b, g.b) > Math.max(v.a, g.a)){ f += Math.min(v.b, g.b) - Math.max(v.a, g.a); lo = Math.min(lo, v.a); hi = Math.max(hi, v.b); } }); tick(C.W.length);
      if(f > 0.3 * g.len && g.a > lo - 0.6 && g.b < hi + 0.6) return;                             // plaster, along the wall and no further
      if(m > 0.01 && m < 0.4 * g.len) drop.push([g.i]);
    });
    (In.small || []).forEach(function(q){
      var n = 0; q.forEach(function(i){
        var g = G.find(function(h){ return h.i === i; }); if(!g || g.out) return; var C = cls[g.cl], m = 0;
        C.W.forEach(function(v){ if(Math.abs(v.c0 - g.c) < 0.004 || Math.abs(v.c1 - g.c) < 0.004) m += Math.max(0, Math.min(v.b, g.b) - Math.max(v.a, g.a)); }); if(m > 0.5 * g.len) n++;
      });
      if(n < 3) drop.push(q);
    });
    if(drop.length) return reread("again");
  }
  (In.wide || []).forEach(function(w){                                 // a polyline drawn as wide as the wall
    var dx = w[2] - w[0], dy = w[3] - w[1], len = Math.hypot(dx, dy); if(!(len > 0.02) || w[4] < TMIN || w[4] > TMAX) return;
    var th = Math.atan2(dy, dx); if(th < 0) th += PI; if(th >= PI - 1e-7) th -= PI;
    var C = cls.find(function(c){ var d = Math.abs(c.th - th); return Math.min(d, PI - d) * len / 2 < 0.0025; });
    if(!C){ C = {id:cls.length, th:th, ux:Math.cos(th), uy:Math.sin(th), L:[], W:[]}; cls.push(C); }
    var a = w[0] * C.ux + w[1] * C.uy, b = w[2] * C.ux + w[3] * C.uy, c = -(w[0] + w[2]) / 2 * C.uy + (w[1] + w[3]) / 2 * C.ux, v = {C:C, p:-1, q:-1, c0:c - w[4] / 2, c1:c + w[4] / 2, a:Math.min(a, b), b:Math.max(a, b), wd:1};
    C.W.push(v); W.push(v);
  });
  if(o.noT && o.noT.length) W = W.filter(function(v){ return !o.noT.some(function(t){ return Math.abs(t - (v.c1 - v.c0)) <= 0.0151; }); });
  // lines without a partner, taken as walls of a thickness of their own
  var spare = [];
  cls.forEach(function(C){
    if(!C.L) return;
    var cov = C.L.map(function(){ return []; }); C.W.forEach(function(v){ if(v.p >= 0){ cov[v.p].push([v.a, v.b]); cov[v.q].push([v.a, v.b]); } });
    C.L.forEach(function(l, z){
      var R = l.iv.map(function(v){ return v.slice(); });
      cov[z].forEach(function(c){ var N = []; R.forEach(function(v){ if(c[1] <= v[0] || c[0] >= v[1]){ N.push(v); return; } if(c[0] - v[0] > 0.005) N.push([v[0], c[0]]); if(v[1] - c[1] > 0.005) N.push([c[1], v[1]]); }); R = N; });
      R.forEach(function(v){ if(v[1] - v[0] > 0.02) spare.push({C:C, c:l.c, a:v[0], b:v[1], cv:l.cv}); });
    });
  });

  // ── a grid to find what is near ──
  function pt(C, s, c){ return [C.ux * s - C.uy * c, C.uy * s + C.ux * c]; }
  function Near(cell){
    var M = new Map();
    function cells(x0, y0, x1, y1, fn){ var a = Math.floor(x0 / cell), b = Math.floor(x1 / cell), c = Math.floor(y0 / cell), d = Math.floor(y1 / cell); for(var i = a; i <= b; i++) for(var j = c; j <= d; j++) fn(i * 100003 + j); }
    return {
      put:function(v, x0, y0, x1, y1, pad){ // along the line, so that a slanting wall does not fill its whole box
        var n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / cell)); for(var i = 0; i < n; i++){ var ax = x0 + (x1 - x0) * i / n, ay = y0 + (y1 - y0) * i / n, bx = x0 + (x1 - x0) * (i + 1) / n, by = y0 + (y1 - y0) * (i + 1) / n; cells(Math.min(ax, bx) - pad, Math.min(ay, by) - pad, Math.max(ax, bx) + pad, Math.max(ay, by) + pad, function(k){ var L = M.get(k); if(!L) M.set(k, L = []); if(L[L.length - 1] !== v) L.push(v); }); } },
      at:function(x, y, r){ var o2 = new Set(); cells(x - r, y - r, x + r, y + r, function(k){ var L = M.get(k); if(L) L.forEach(function(v){ o2.add(v); }); }); tick(1 + o2.size); return o2; }};
  }
  function index(L){ var N = Near(1); L.forEach(function(v){ var p = pt(v.C, v.a, (v.c0 + v.c1) / 2), q = pt(v.C, v.b, (v.c0 + v.c1) / 2); N.put(v, p[0], p[1], q[0], q[1], (v.c1 - v.c0) / 2 + 0.05); }); return N; }
  function inW(v, x, y, pad){ var s = x * v.C.ux + y * v.C.uy, c = -x * v.C.uy + y * v.C.ux; return s >= v.a - pad && s <= v.b + pad && c >= v.c0 - pad && c <= v.c1 + pad; }
  function mid(v){ return pt(v.C, (v.a + v.b) / 2, (v.c0 + v.c1) / 2); }
  var IX = index(W);

  // ── 5. a strip that lies across a wall is only that wall's end, or the space between two ends ──
  function stumps(n){
    var L0 = W.filter(function(v){ return !v.cv && !v.wd && !v.off && v.b - v.a <= 1.35 * (v.c1 - v.c0); });
    // a short piece that goes on, past an opening, in a wall with the same two faces is that wall's
    function kin(v){ return v.C.W && v.C.W.some(function(w){ return w !== v && w.off !== "end" && Math.abs(w.c0 - v.c0) <= SKIP && Math.abs(w.c1 - v.c1) <= SKIP && w.a - v.b < 4 && v.a - w.b < 4 && w.b - w.a > 1.35 * (w.c1 - w.c0); }) ? 2 : 0; }
    // the same small rectangle read both ways: it is a piece of the wall that goes on
    if(n < 2) L0.forEach(function(v){
      if(v.off || !kin(v)) return; var m = mid(v); IX.at(m[0], m[1], 0.05).forEach(function(w){ if(w === v || w.off || w.C === v.C || w.cv || w.wd || !inW(w, m[0], m[1], 0.005)) return; if(Math.abs((w.b - w.a) - (v.c1 - v.c0)) < 0.03 && Math.abs((w.c1 - w.c0) - (v.b - v.a)) < 0.03 && !kin(w)) w.off = "end"; });
    });
    if(n > 1) L0.forEach(function(v){ v.kin = kin(v); if(!v.kin && v.b - v.a < 0.75 * (v.c1 - v.c0)) v.off = "end"; });
    [0, 1].slice(0, n).forEach(function(last){ L0.forEach(function(v){ // first against whole walls, then what is left against each other
      if(v.off) return; var m = mid(v), r = (v.b - v.a) / (v.c1 - v.c0);
      IX.at(m[0], m[1], 0.05).forEach(function(w){ if(w === v || w.off || !inW(w, m[0], m[1], 0.005)) return; var q = (w.b - w.a) / (w.c1 - w.c0); if(last === 1 ? q + (w.kin || 0) > r + (v.kin || 0) + 1e-6 && w.C !== v.C : q > 1.35 || w.cv || w.wd) v.off = "end"; });
    }); });
  }
  stumps(1);
  // columns that are closed rectangles or circles
  var cols = [], colAt = Near(1);
  // on the walls' own layer a closed square is a column when a wall touches it, or when several are alike; otherwise it is a table
  var CL = (In.cols || []).filter(function(c, z, A){
    if(c.own !== 0) return true; if(Math.max(c.w, c.dp) > 0.92) return false; var hit = false, n = 0;
    IX.at(c.x, c.y, Math.max(c.w, c.dp) / 2 + 0.05).forEach(function(v){ var s = c.x * v.C.ux + c.y * v.C.uy, d = -c.x * v.C.uy + c.y * v.C.ux, h = Math.min(c.w, c.dp) / 2 + 0.01; if(s > v.a - h && s < v.b + h && d > v.c0 - h && d < v.c1 + h) hit = true; });
    if(hit) return true; A.forEach(function(q){ if(Math.abs(q.w - c.w) < 0.011 && Math.abs(q.dp - c.dp) < 0.011 || Math.abs(q.w - c.dp) < 0.011 && Math.abs(q.dp - c.w) < 0.011) n++; }); return n > 3;
  });
  CL.forEach(function(c){ if(cols.some(function(q){ return Math.hypot(q.x - c.x, q.y - c.y) < 0.02 && Math.abs(q.w - c.w) < 0.02; })) return; cols.push(c); colAt.put(c, c.x, c.y, c.x, c.y, Math.max(c.w, c.dp) / 2); });
  function onCol(x, y){ return !!colOf(x, y); }
  function colOf(x, y){ var r = null; colAt.at(x, y, 0.02).forEach(function(c){ var a = -(c.a || 0) * PI / 180, dx = x - c.x, dy = y - c.y, X = dx * Math.cos(a) - dy * Math.sin(a), Y = dx * Math.sin(a) + dy * Math.cos(a); if(c.sh === "c" ? Math.hypot(X, Y) <= c.w / 2 + 0.03 : Math.abs(X) <= c.w / 2 + 0.03 && Math.abs(Y) <= c.dp / 2 + 0.03) r = c; }); return r; }
  W = W.filter(function(v){ return !v.off; });

  // a wall that ends partly behind a column leaves a thin strip beside that column: it is the wall's own end
  if(cols.length) W.forEach(function(v){
    if(v.off || v.cv || v.wd || v.b - v.a > 0.8) return; var m = mid(v), hit = false;
    colAt.at(m[0], m[1], 0.4).forEach(function(k){
      var lo = Infinity, hi = -Infinity, s0 = Infinity, s1 = -Infinity, a = (k.a || 0) * PI / 180; if(k.sh === "c") return;
      [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(function(q){ var x = k.x + q[0] * k.w / 2 * Math.cos(a) - q[1] * k.dp / 2 * Math.sin(a), y = k.y + q[0] * k.w / 2 * Math.sin(a) + q[1] * k.dp / 2 * Math.cos(a), c = -x * v.C.uy + y * v.C.ux, z = x * v.C.ux + y * v.C.uy; lo = Math.min(lo, c); hi = Math.max(hi, c); s0 = Math.min(s0, z); s1 = Math.max(s1, z); });
      if((Math.abs(hi - v.c0) < 0.01 || Math.abs(lo - v.c1) < 0.01) && Math.min(s1, v.b) - Math.max(s0, v.a) > 0.5 * (v.b - v.a)) hit = true;
    });
    if(!hit) return;
    var w = v.C.W.find(function(w){ return w !== v && !w.off && w.c0 <= v.c0 + SKIP && w.c1 >= v.c1 - SKIP && w.c1 - w.c0 > v.c1 - v.c0 + SKIP && (Math.abs(w.b - v.a) < 0.06 || Math.abs(v.b - w.a) < 0.06); });
    if(!w) return; if(w.a < v.a) w.b = Math.max(w.b, v.b); else w.a = Math.min(w.a, v.a); v.off = "end";
  });
  W = W.filter(function(v){ return !v.off; }); if(cols.length) IX = index(W);

  // ── 6. along one line: the same wall goes on past a joining wall, or past a column ──
  function sameLine(C){ // groups of strips with the same two faces, in order
    var L = W.filter(function(v){ return v.C === C && !v.off; }).sort(function(p, q){ return p.a - q.a; }), R = [];
    L.forEach(function(v){ var g = R.find(function(r){ tick(1); var z = r[r.length - 1]; return Math.abs(z.c0 - v.c0) <= SKIP && Math.abs(z.c1 - v.c1) <= SKIP; }); if(g) g.push(v); else R.push([v]); }); return R;
  }
  function weld(v, w){ if(w.b - w.a > v.b - v.a){ v.c0 = w.c0; v.c1 = w.c1; v.p = w.p; v.q = w.q; } v.b = w.b; v.eb = w.eb; w.off = "joined"; w.into = v; }
  cls.forEach(function(C){
    if(!C.W || !C.W.length) return;
    sameLine(C).forEach(function(g){
      var v = g[0];
      for(var z = 1; z < g.length; z++){
        var w = g[z], d = w.a - v.b, t = v.c1 - v.c0, go = false;
        if(d <= TMAX + 0.12){
          if(whole(C, v.c0, v.b, w.a) || whole(C, v.c1, v.b, w.a)) go = true;                     // one face runs through: a wall joins from the other side
          else { // both are broken. Walls from both sides, each ending here: this one goes through
            var p = pt(C, (v.b + w.a) / 2, v.c0 - 0.03), q = pt(C, (v.b + w.a) / 2, v.c1 + 0.03), A = null, B = null;
            IX.at(p[0], p[1], 0.05).forEach(function(h){ if(h.C !== C && !h.off && inW(h, p[0], p[1], 0.01)) A = h; }); IX.at(q[0], q[1], 0.05).forEach(function(h){ if(h.C !== C && !h.off && inW(h, q[0], q[1], 0.01)) B = h; });
            if(A && B && A !== B) go = true;
          }
        }
        if(!go && d <= 1.6){ var c = pt(C, (v.b + w.a) / 2, (v.c0 + v.c1) / 2), e1 = pt(C, v.b + 0.03, (v.c0 + v.c1) / 2), e2 = pt(C, w.a - 0.03, (v.c0 + v.c1) / 2); if(onCol(c[0], c[1]) && onCol(e1[0], e1[1]) && onCol(e2[0], e2[1])) go = true;
          // the space is taken up by a column and the wall that joins beside it
          if(!go && cols.length && d <= 1.3){ var all = true, any = false, nn = Math.ceil(d / 0.03); for(var f = 0; f < nn && all; f++){ var P1 = pt(C, v.b + d * (f + 0.5) / nn, (v.c0 + v.c1) / 2); if(onCol(P1[0], P1[1])){ any = true; continue; } var q0 = v.b + d * (f + 0.3) / nn, q1 = v.b + d * (f + 0.7) / nn; if(whole(C, v.c0, q0, q1) || whole(C, v.c1, q0, q1)) continue; var h1 = false; IX.at(P1[0], P1[1], 0.05).forEach(function(h){ if(h.C !== C && !h.off && inW(h, P1[0], P1[1], 0.004)) h1 = true; }); if(!h1) all = false; } if(all && any) go = true; } }
        if(go) weld(v, w); else v = w;
      }
    });
  });
  // a wall's thickness and the end of a short return beside it can look like one thick stump
  W = W.filter(function(v){ return !v.off; }); IX = index(W); stumps(2); W = W.filter(function(v){ return !v.off; });

  // a wall that stops at a column reaches the column's middle
  W.forEach(function(v){ [0, 1].forEach(function(e){ var s = e ? v.b : v.a, P = pt(v.C, s + (e ? 0.03 : -0.03), (v.c0 + v.c1) / 2), k = colOf(P[0], P[1]); if(!k) return; var m = k.x * v.C.ux + k.y * v.C.uy, P2 = pt(v.C, s + (e ? -0.07 : 0.07), (v.c0 + v.c1) / 2); if(colOf(P2[0], P2[1]) === k) return; if(e ? m > s : m < s){ if(e) v.b = m; else v.a = m; } }); });

  if(o.single > 0){
    IX = index(W); var t1 = o.single;
    // pieces of one line broken by a joining line are one again
    spare.sort(function(p, q){ return p.C.id - q.C.id || p.c - q.c || p.a - q.a; });
    spare.forEach(function(s){
      if(s.b - s.a < 0.06) return;
      var ins = 0; [0.25, 0.5, 0.75].forEach(function(f){ var m = pt(s.C, s.a + (s.b - s.a) * f, s.c), hit = false; IX.at(m[0], m[1], 0.05).forEach(function(w){ if(inW(w, m[0], m[1], 0.02)) hit = true; }); if(hit) ins++; });
      if(ins > 1) return;
      s.used = 1; W.push({C:s.C, p:-1, q:-1, c0:s.c - t1 / 2, c1:s.c + t1 / 2, a:s.a, b:s.b, sg:1, cv:s.cv});
    });
  }

  function axis(v){ return (v.c0 + v.c1) / 2; }
  // walls that the person has left out: what lies on them is no wall, and nothing is carried to them
  (o.skip || []).forEach(function(q){
    var dx = q[2] - q[0], dy = q[3] - q[1], L = Math.hypot(dx, dy) || 1; dx /= L; dy /= L;
    W.forEach(function(v){
      if(v.off || Math.abs(dx * v.C.uy - dy * v.C.ux) > 0.03 || Math.abs(v.c1 - v.c0 - q[4]) > 0.013) return; var p = pt(v.C, v.a, axis(v)), r = pt(v.C, v.b, axis(v)), m = pt(v.C, (v.a + v.b) / 2, axis(v));
      if(Math.abs((m[0] - q[0]) * dy - (m[1] - q[1]) * dx) > 0.03) return; var a = (p[0] - q[0]) * dx + (p[1] - q[1]) * dy, b = (r[0] - q[0]) * dx + (r[1] - q[1]) * dy, lo = Math.max(0, Math.min(a, b)), hi = Math.min(L, Math.max(a, b)); if(hi - lo > 0.6 * (v.b - v.a)) v.off = "skip";
    });
  });
  W = W.filter(function(v){ return !v.off; });

  // ── 7. ends that meet another wall go to its middle line ──
  IX = index(W);
  function cross(v, w){ // where the middle lines meet: how far along each
    var d = v.C.ux * w.C.uy - v.C.uy * w.C.ux; if(Math.abs(d) < 0.03) return null;
    var p = pt(v.C, 0, axis(v)), q = pt(w.C, 0, axis(w)), x = q[0] - p[0], y = q[1] - p[1];
    return {s:(x * w.C.uy - y * w.C.ux) / d, r:(x * v.C.uy - y * v.C.ux) / d, sn:Math.abs(d), cs:Math.sqrt(Math.max(0, 1 - d * d))};
  }
  function host(v, e){
    var s = e ? v.b : v.a, P = pt(v.C, s, axis(v)), t = v.c1 - v.c0, best = null;
    IX.at(P[0], P[1], TMAX + 0.3).forEach(function(w){
      if(w === v || w.C === v.C || w.off) return;
      var X = cross(v, w); if(!X) return;
      var tw = w.c1 - w.c0, k = (X.s - s) * (e ? 1 : -1);
      if(X.sn < 0.17){ // nearly in line: the next piece of a curve
        var near = Math.min(Math.abs(X.r - w.a), Math.abs(X.r - w.b)); if(Math.abs(k) > t * 0.6 + 0.03 || near > t * 0.6 + 0.03 || !(v.cv || w.cv)) return;
      } else {
        var reach = tw / 2 / X.sn + t / 2 * X.cs / X.sn + 0.045, side = t / 2 / X.sn + tw / 2 * X.cs / X.sn + 0.045;
        if(k > reach || k < -reach || X.r < w.a - side || X.r > w.b + side) return;
      }
      if(!best || Math.abs(k) < Math.abs(best.k)) best = {w:w, k:k, s:X.s, r:X.r, o:X.sn < 0.17 ? 0 : tw / 2 / X.sn};
    });
    return best;
  }
  W.forEach(function(v){ v.ea = host(v, 0); v.eb = host(v, 1); });
  function stretch(){ // the ends are moved, and a corner is closed on both sides
    var ext = [];
    W.forEach(function(v){ [["ea", 0], ["eb", 1]].forEach(function(q){ var h = v[q[0]]; if(!h) return; ext.push([v, q[1], h.s]); if(h.r < h.w.a || h.r > h.w.b) ext.push([h.w, h.r > h.w.b ? 1 : 0, h.r, 1]); }); });
    ext.forEach(function(x){ var v = x[0]; if(x[3]){ if(x[1]){ if(!(v.xb >= x[2])) v.xb = x[2]; } else if(!(v.xa <= x[2])) v.xa = x[2]; } });
    ext.forEach(function(x){ var v = x[0]; if(!x[3]){ if(x[1]) v.xb = x[2]; else v.xa = x[2]; } });
  }

  // ── 8. doors and windows: only where the plan shows one ──
  var opens = [], gaps = [], usedArc = new Set();
  var arcs = (In.arcs || []).map(function(q, z){ return {z:z, x:q[0], y:q[1], r:q[2], e:[[q[0] + q[2] * Math.cos(q[3]), q[1] + q[2] * Math.sin(q[3])], [q[0] + q[2] * Math.cos(q[3] + q[4]), q[1] + q[2] * Math.sin(q[3] + q[4])]]}; });
  var AX = Near(1); arcs.forEach(function(a){ AX.put(a, a.x, a.y, a.x, a.y, 0.05); });
  // an arc that turns about (s, c) of a wall's own line and closes along it: {r, dir, sw}
  function swing(a, v){
    var C = v.C, s = a.x * C.ux + a.y * C.uy, c = -a.x * C.uy + a.y * C.ux - axis(v), best = null;
    for(var q = 0; q < 2; q++){
      var e = a.e[q], f = a.e[1 - q], es = (e[0] - a.x) * C.ux + (e[1] - a.y) * C.uy, ec = -(e[0] - a.x) * C.uy + (e[1] - a.y) * C.ux, fc = -(f[0] - a.x) * C.uy + (f[1] - a.y) * C.ux, fs = (f[0] - a.x) * C.ux + (f[1] - a.y) * C.uy;
      if(Math.abs(ec) > 0.16 * a.r || Math.abs(fc) < 0.55 * a.r) continue;                 // one end closes along the wall, the other stands off it
      if(!best || Math.abs(ec) < best.d) best = {s:s, c:c, r:a.r, dir:es > 0 ? 1 : -1, sw:fc > 0 ? 1 : -1, d:Math.abs(ec), a:a, fs:fs};
    }
    return best;
  }
  function doorIn(v, s0, s1){ // the door that closes the stretch s0…s1 of this wall's line
    var g = s1 - s0, t = v.c1 - v.c0, L = [], R = [];
    [s0, s1].forEach(function(s, right){ var P = pt(v.C, s, axis(v)); AX.at(P[0], P[1], t / 2 + 0.3).forEach(function(a){ if(usedArc.has(a.z)) return; var q = swing(a, v); if(!q || Math.abs(q.s - s) > 0.16 || Math.abs(q.c) > t / 2 + 0.1 || q.dir !== (right ? -1 : 1)) return; q.o = Math.abs(q.s - s) + Math.max(0, Math.abs(q.c) - t / 2) + q.d / 4; (right ? R : L).push(q); }); });
    var best = null, fit = 0.08 + 0.1 * g;
    L.concat(R).forEach(function(q){ var d = Math.abs(q.r - g); if(d <= fit && (d += q.o, !best || d < best.d)) best = {d:d, st:"single", hg:q.dir > 0 ? "a" : "b", sw:q.sw, u:[q.a.z], r:q.r}; });
    L.forEach(function(p){ R.forEach(function(q){ if(p.sw !== q.sw) return; var d = Math.abs(p.r + q.r - g); if(d <= fit && (d += (p.o + q.o) / 2, !best || d < best.d)) best = {d:d, st:"double", hg:"a", sw:p.sw, u:[p.a.z, q.a.z]}; }); });
    return best;
  }
  // v351: a door drawn as a leaf alone, standing open at some angle, with no arc: its hinge is at one side of the gap, it is as long
  // as the gap is wide, and its other end stands clear of the wall
  var LX = Near(1), leaves = (In.leaf || []).map(function(q, z){ var l = {z:z, e:[[q[0], q[1]], [q[2], q[3]]], r:Math.hypot(q[2] - q[0], q[3] - q[1]), t:q[4], w:q[5]}; l.e.forEach(function(p){ LX.put(l, p[0], p[1], p[0], p[1], 0.05); }); return l; }), usedLeaf = new Set();
  function leafIn(v, s0, s1){
    var g = s1 - s0, t = v.c1 - v.c0, C = v.C, L = [], R = [], best = null; if(g < 0.5 || g > 3.3 || !leaves.length) return null;
    [s0, s1].forEach(function(s, right){ var P = pt(C, s, axis(v)); LX.at(P[0], P[1], t / 2 + 0.25).forEach(function(l){ if(usedLeaf.has(l.z)) return; [0, 1].forEach(function(e){
      var a = l.e[e], b = l.e[1 - e], as = a[0] * C.ux + a[1] * C.uy, ac = -a[0] * C.uy + a[1] * C.ux - axis(v), bs = b[0] * C.ux + b[1] * C.uy, bc = -b[0] * C.uy + b[1] * C.ux - axis(v), dir = right ? -1 : 1;
      if(Math.abs(as - s) > 0.12 || Math.abs(ac) > t / 2 + 0.1 || (bs - as) * dir < -0.12 * l.r) return;                   // the hinge at the jamb, the leaf over the gap or straight out
      if(l.w && !l.t && (Math.abs(bs - as) < 0.14 * l.r)) return;                                                            // a line of the walls' own, square to this one, is another wall's face
      var off = Math.abs(bc) - t / 2; if(off < 0.25 * l.r || (Math.abs(bc - ac) < 0.3 * l.r)) return;                      // open: it stands off the wall
      (right ? R : L).push({l:l, r:l.r, hg:right ? "b" : "a", sw:bc > 0 ? 1 : -1, o:Math.abs(as - s) + Math.max(0, Math.abs(ac) - t / 2), th:l.t}); }); }); });
    var fit = 0.05 + 0.08 * g, say = function(d, q){ if(!best || d < best.d) best = Object.assign({d:d}, q); };
    L.concat(R).forEach(function(q){ var d = Math.abs(q.r - g); if(d <= fit) say(d + q.o + (q.th ? 0 : 0.05), {st:"single", hg:q.hg, sw:q.sw, lf:[q.l.z], r:q.r}); });
    L.forEach(function(p){ R.forEach(function(q){ if(p.l === q.l) return; var d = Math.abs(p.r + q.r - g); if(p.sw === q.sw && d <= fit) say(d + (p.o + q.o) / 2, {st:"double", hg:"a", sw:p.sw, lf:[p.l.z, q.l.z]}); }); });
    return best;
  }
  // lines of the other layers, and lines of the walls' own that are not faces, to know a window by
  var EV = Near(1), evN = 0;
  for(i = 0; i < F.length; i++){
    var ln = Math.hypot(S[4 * i + 2] - S[4 * i], S[4 * i + 3] - S[4 * i + 1]); if(!(ln > 0.03) || ln > 9 || (F[i] & 2)) continue;
    EV.put(i, S[4 * i], S[4 * i + 1], S[4 * i + 2], S[4 * i + 3], 0.01); evN++;
  }
  // what lies within the wall's own thickness between s0 and s1: lines along it, and lines across it
  function inside(v, s0, s1){
    var o2 = {along:[], over:[], glass:0, door:0}, seen = new Set(), C = v.C, n = Math.max(1, Math.ceil(s1 - s0));
    for(var z = 0; z <= n; z++){ var P = pt(C, s0 + (s1 - s0) * z / n, axis(v)); EV.at(P[0], P[1], 0.7).forEach(function(i){ seen.add(i); }); }
    seen.forEach(function(i){
      var x0 = S[4 * i], y0 = S[4 * i + 1], x1 = S[4 * i + 2], y1 = S[4 * i + 3], a = x0 * C.ux + y0 * C.uy, b = x1 * C.ux + y1 * C.uy, c = -x0 * C.uy + y0 * C.ux, d = -x1 * C.uy + y1 * C.ux;
      if(Math.min(c, d) < v.c0 - 0.03 || Math.max(c, d) > v.c1 + 0.03 || Math.max(a, b) < s0 - 0.06 || Math.min(a, b) > s1 + 0.06) return;
      if(Math.abs(c - d) < 0.006){ var m = (c + d) / 2; if((F[i] & 1) && W.some(function(w){ return w !== v && w.C === C && !w.off && (Math.abs(w.c0 - m) < 0.004 || Math.abs(w.c1 - m) < 0.004) && Math.min(w.b, Math.max(a, b)) - Math.max(w.a, Math.min(a, b)) > 0.5 * Math.abs(a - b); })) return; o2.along.push({a:Math.min(a, b), b:Math.max(a, b), c:m, in:m > v.c0 + 0.015 && m < v.c1 - 0.015, f:F[i]}); }
      else if(Math.abs(a - b) < (In.scan ? 0.03 : 0.01) && Math.abs(c - d) > 0.6 * (v.c1 - v.c0)) o2.over.push({s:(a + b) / 2, w:F[i] & 1});
    });
    return o2;
  }
  function fills(L, s0, s1){ var g = s1 - s0, R = L.map(function(q){ return [Math.max(s0, q.a), Math.min(s1, q.b)]; }).filter(function(q){ return q[1] > q[0]; }).sort(function(p, q){ return p[0] - q[0]; }), e = s0, m = 0; R.forEach(function(q){ if(q[1] > e){ m += q[1] - Math.max(e, q[0]); e = q[1]; } }); return m / g; }
  function winIn(v, s0, s1){
    var I = inside(v, s0, s1), mid = I.along.filter(function(q){ return q.in; }), gl = I.along.filter(function(q){ return q.f & 4; }), dr = I.along.filter(function(q){ return q.f & 8; });
    if(gl.length && fills(gl, s0, s1) > 0.7) return {k:"win"};
    if(dr.length && fills(dr, s0, s1) > 0.7 && s1 - s0 > 0.6 && dr.some(function(q){ return q.in; })) return {k:"door", st:"slide"};
    if(!mid.length || fills(mid, s0, s1) < 0.75) return null;
    return mid.some(function(q){ return !(q.f & 8); }) ? {k:"win"} : null;
  }
  function between(v, s0, s1){ // the first wall that crosses the line on the way
    var best = null, d = s1 > s0 ? 1 : -1, n = Math.ceil(Math.abs(s1 - s0)) + 1, seen = new Set();
    for(var z = 0; z <= n; z++){ var P = pt(v.C, s0 + (s1 - s0) * z / n, axis(v)); IX.at(P[0], P[1], 0.6).forEach(function(w){ while(w.into) w = w.into; seen.add(w); }); }
    seen.forEach(function(w){ if(w === v || w.C === v.C || w.off) return; var X = cross(v, w); if(!X || X.sn < 0.3) return; var side = 0.06 + (v.c1 - v.c0) / 2; if(X.r < w.a - side || X.r > w.b + side) return; var f = X.s - d * (w.c1 - w.c0) / 2 / X.sn, k = (f - s0) * d; if(k < 0.02 || (s1 - f) * d < -0.02) return; if(!best || k < best.k) best = {w:w, k:k, f:f, s:X.s, r:X.r}; });
    return best;
  }
  // The end of a short return beside the door, where the leaf stops, is the opening's true edge.
  function add(v, s0, s1, q){
    if(q.r && s1 - s0 - q.r > 0.045){ var E = inside(v, s0, s1).over.filter(function(x){ return x.w && x.s > s0 + 0.03 && x.s < s1 - 0.03; }), far = q.hg === "a" ? s0 + q.r : s1 - q.r, at = E.filter(function(x){ return Math.abs(x.s - far) < 0.04; })[0]; if(at){ if(q.hg === "a") s1 = at.s; else s0 = at.s; } }
    opens.push({v:v, s0:s0, s1:s1, k:q.k || "door", st:q.st || (q.k === "win" ? "fixed" : "single"), hg:q.hg || "a", sw:q.sw || 1}); (q.u || []).forEach(function(z){ usedArc.add(z); }); (q.lf || []).forEach(function(z){ usedLeaf.add(z); });
  }
  cls.forEach(function(C){
    sameLine(C).forEach(function(g){
      var v = g[0];
      for(var z = 1; z < g.length; z++){
        var w = g[z], s0 = v.b, s1 = w.a, d; if(v.eb) s0 = Math.max(s0, v.eb.s + v.eb.o); if(w.ea) s1 = Math.min(s1, w.ea.s - w.ea.o); d = s1 - s0;
        if(!(v.eb && w.ea) && d > 0.3 && d <= 6.5){
          var X = between(v, s0, s1); if(X && ((v.eb && X.w === v.eb.w) || (w.ea && X.w === w.ea.w))) X = null;
          if(!X){
            var q = !v.sg && d > 3.6 ? null : doorIn(v, s0, s1); if(!q && !(v.eb || w.ea)) q = winIn(v, s0, s1); if(!q || (q.k === "win" && d < 3.3)) q = leafIn(v, s0, s1) || q;
            v.xg = w.xg = 1;
            if(q){ weld(v, w); add(v, s0, s1, q); opens.forEach(function(x){ if(x.v === w) x.v = v; }); continue; }
            if(!v.eb && !w.ea) gaps.push({v:v, w:w, s0:v.b, s1:w.a});
          }
        } else if(!v.eb && !w.ea && d <= 0.3 && d > 0.004 && !between(v, v.b, w.a)) gaps.push({v:v, w:w, s0:v.b, s1:w.a, sm:1});
        v = w;
      }
    });
  });
  W = W.filter(function(v){ return !v.off; });
  IX = index(W);
  // a door between a wall's free end and the wall it would run into
  W.forEach(function(v){ [0, 1].forEach(function(e){
    if(e ? v.eb : v.ea) return; var s = e ? v.b : v.a, X = between(v, s, s + (e ? 3.2 : -3.2)); if(!X || X.k < 0.4) return;
    var q = e ? doorIn(v, s, X.f) : doorIn(v, X.f, s); if(!q){ var w = X.k < 3.2 && e ? winIn(v, s, X.f) : winIn(v, X.f, s); if(w && w.k === "win") q = w; } if(!q || q.k === "win") q = (e ? leafIn(v, s, X.f) : leafIn(v, X.f, s)) || q; if(!q) return;
    if(gaps.some(function(p){ return (p.v === v && e) || (p.w === v && !e); })) gaps = gaps.filter(function(p){ return !((p.v === v && e) || (p.w === v && !e)); });
    add(v, e ? s : X.f, e ? X.f : s, q); var h = {w:X.w, k:X.k, s:X.s, r:X.r, o:Math.abs(X.s - X.f)}; if(e){ v.b = X.f; v.eb = h; } else { v.a = X.f; v.ea = h; }
  }); });
  // a door drawn over a wall whose faces run on, and a window drawn inside it
  IX = index(W);
  arcs.forEach(function(a){
    if(usedArc.has(a.z) || a.r < 0.5 || a.r > 1.7) return;
    var best = null; IX.at(a.x, a.y, 0.35).forEach(function(v){ if(v.off) return; var q = swing(a, v), t = v.c1 - v.c0; if(!q || Math.abs(q.c) > t / 2 + 0.12) return; if(Math.abs(q.c) > t / 2 + 0.06 && !(q.d < 0.02)) return; var s0 = q.dir > 0 ? q.s : q.s - q.r, s1 = s0 + q.r; if(s0 < v.a - 0.02 || s1 > v.b + 0.02) return; if(!best || Math.abs(q.c) < best.c) best = {v:v, q:q, s0:s0, s1:s1, c:Math.abs(q.c)}; });
    if(!best || usedArc.has(a.z)) return;
    var mate = null; arcs.forEach(function(b){ if(b === a || usedArc.has(b.z) || Math.abs(b.r - a.r) > 0.05 || Math.hypot(b.x - a.x, b.y - a.y) > 2.2 * a.r + 0.1) return; var q = swing(b, best.v); if(q && q.dir === -best.q.dir && q.sw === best.q.sw && Math.abs(Math.abs(q.s - best.q.s) - a.r - b.r) < 0.12) mate = q; });
    if(mate){ var x0 = Math.min(mate.s, best.q.s), x1 = Math.max(mate.s, best.q.s); if(x0 >= best.v.a - 0.02 && x1 <= best.v.b + 0.02){ add(best.v, x0, x1, {st:"double", sw:best.q.sw, u:[a.z, mate.a.z]}); return; } }
    add(best.v, best.s0, best.s1, {st:"single", hg:best.q.dir > 0 ? "a" : "b", sw:best.q.sw, u:[a.z]});
  });
  // v385: in a scan the faces run on past a window, and its glass line and an axis are one stroke. Two strokes across the
  // wall with a full line between them, which stops there or goes on in dashes, are a window.
  if(In.scan) W.forEach(function(v){
    if(v.sg || v.b - v.a < 0.8) return; var I = inside(v, v.a, v.b), M = I.along.filter(function(q){ return q.in; }), X = []; if(!M.length) return;
    I.over.map(function(x){ return x.s; }).concat(v.ea ? [] : [v.a], v.eb ? [] : [v.b]).sort(function(p, q){ return p - q; }).forEach(function(s){ var l = X[X.length - 1]; if(l && s - l[1] < 0.07) l[1] = s; else X.push([s, s]); });
    for(var i = 0; i < X.length; i++) for(var j = i + 1; j < X.length; j++){ var s0 = X[i][1], s1 = X[j][0], g = s1 - s0; if(g < 0.4) continue; if(g > 5) break; if(fills(M, s0 + 0.03, s1 - 0.03) < 0.93) break;
      var A0 = X[i][0] - 0.02, B0 = X[j][1] + 0.02; if((fills(M, A0 - 1, A0) > 0.9 && fills(M, B0, B0 + 1) > 0.9) || fills(M, A0 - 1.7, A0) > 0.95 || fills(M, B0, B0 + 1.7) > 0.95) continue; if(opens.some(function(x){ return x.v === v && s1 > x.s0 + 0.02 && s0 < x.s1 - 0.02; })) break;
      add(v, X[i][0], X[j][1], {k:"win"}); i = j - 1; break; }
  });
  W.forEach(function(v){
    if(v.sg || v.b - v.a < 0.5) return;
    var I = inside(v, v.a, v.b), L = I.along.filter(function(q){ var l = q.b - q.a; return q.in && l > 0.35 && l < 6.5 && l < 0.97 * (v.b - v.a) && q.a > v.a - 0.05 && q.b < v.b + 0.05; }), done = [];                 // v351: within this wall, not in the next one
    L.sort(function(p, q){ return (q.b - q.a) - (p.b - p.a); }).forEach(function(q){
      if(done.some(function(d){ return q.b > d[0] - 0.05 && q.a < d[1] + 0.05; }) || opens.some(function(x){ return x.v === v && q.b > x.s0 - 0.02 && q.a < x.s1 + 0.02; })) return;
      var a = I.over.map(function(x){ return x.s; }).filter(function(s){ return Math.abs(s - q.a) < 0.08; }), b = I.over.map(function(x){ return x.s; }).filter(function(s){ return Math.abs(s - q.b) < 0.08; });
      if(!(a.length && b.length) && !(q.f & 4)) return; if(q.f & 8) return;
      done.push([q.a, q.b]); add(v, a.length ? Math.min.apply(null, a) : q.a, b.length ? Math.max.apply(null, b) : q.b, {k:"win"});
    });
  });

  // ── 9. gaps that show nothing: left as they are, or as the person asked ──
  gaps.forEach(function(g){
    var d = g.s1 - g.s0, v = g.v; while(v.into) v = v.into; if(g.w.off || v.off || v === g.w) return;
    if(g.sm){ if(d < 0.06){ weld(v, g.w); opens.forEach(function(x){ if(x.v === g.w) x.v = v; }); g.done = 1; } return; }
    var P = pt(v.C, (g.s0 + g.s1) / 2, axis(v)), say = null; (o.gapAt || []).forEach(function(q){ if(Math.hypot(q[0] - P[0], q[1] - P[1]) < 0.06) say = q[2]; });
    if(say){ g.said = 1; if(say === "leave") return; weld(v, g.w); opens.forEach(function(x){ if(x.v === g.w) x.v = v; }); add(v, g.s0, g.s1, say === "open" ? {st:"open"} : say === "win" ? {k:"win"} : {st:d > 1.35 ? "double" : "single"}); g.done = 1; return; }
    if(d > 3.6 || !o.gap || o.gap === "leave" || (o.gap === "door" && (d < 0.6 || d > 2.4))) return;
    weld(v, g.w); opens.forEach(function(x){ if(x.v === g.w) x.v = v; }); add(v, g.s0, g.s1, o.gap === "open" ? {st:"open"} : {st:d > 1.35 ? "double" : "single"}); g.done = 1;
  });
  W = W.filter(function(v){ return !v.off; });
  gaps = gaps.filter(function(g){ return !g.done && !g.sm; });
  stretch();

  // the narrow space between two flights of stairs is not a wall: the treads of both end on it, and it joins nothing
  if(treads.length > 3){ var TM = Near(1); treads.forEach(function(i){ TM.put(i, S[4 * i], S[4 * i + 1], S[4 * i + 2], S[4 * i + 3], 0.02); });      // v351: a handrail drawn over the treads
    W.forEach(function(v){
      if(v.wd || v.c1 - v.c0 > 0.35 || v.b - v.a > 9) return; var all = new Set(), n = 0; for(var s = v.a; s < v.b + 1; s += 1){ var P = pt(v.C, Math.min(s, v.b), axis(v)); TM.at(P[0], P[1], 0.3).forEach(function(i){ all.add(i); }); }
      all.forEach(function(i){ var s0 = S[4 * i] * v.C.ux + S[4 * i + 1] * v.C.uy, s1 = S[4 * i + 2] * v.C.ux + S[4 * i + 3] * v.C.uy, c0 = -S[4 * i] * v.C.uy + S[4 * i + 1] * v.C.ux, c1 = -S[4 * i + 2] * v.C.uy + S[4 * i + 3] * v.C.ux; if(Math.abs(s1 - s0) > 0.1 || (s0 + s1) / 2 < v.a - 0.02 || (s0 + s1) / 2 > v.b + 0.02) return; if(Math.min(c0, c1) < v.c0 - 0.15 && Math.max(c0, c1) > v.c1 + 0.15) n++; });
      if(n > 3 && n > 1.6 * (v.b - v.a)) v.off = "small";
    });
    W = W.filter(function(v){ return !v.off; });
  }
  if(treads.length > 7){ var TX = Near(1); treads.forEach(function(i){ [0, 2].forEach(function(e){ var x = S[4 * i + e], y = S[4 * i + e + 1]; TX.put([x, y], x, y, x, y, 0); }); });
    W.forEach(function(v){
      if(v.ea && v.eb || v.wd || v.c1 - v.c0 > 0.31) return; var lo = 0, hi = 0, all = new Set();
      for(var s = v.a; s < v.b + 1; s += 1){ var P = pt(v.C, Math.min(s, v.b), axis(v)); TX.at(P[0], P[1], 0.7).forEach(function(q){ all.add(q); }); }
      all.forEach(function(q){ var s = q[0] * v.C.ux + q[1] * v.C.uy, c = -q[0] * v.C.uy + q[1] * v.C.ux; if(s < v.a - 0.02 || s > v.b + 0.02) return; if(Math.abs(c - v.c0) < 0.02) lo++; if(Math.abs(c - v.c1) < 0.02) hi++; });
      if(lo > 3 && hi > 3){ v.off = "small"; return; }
      // v351: the rail between two flights, its lines a little inside the treads' ends, or the two lines of a handrail on them
      var L1 = 0, L2 = 0, on = 0; all.forEach(function(q){ var s = q[0] * v.C.ux + q[1] * v.C.uy, c = -q[0] * v.C.uy + q[1] * v.C.ux; if(s < v.a - 0.3 || s > v.b + 0.3) return; if(c > v.c0 + 0.015 && c < v.c1 - 0.015) on++; if(c < v.c0 + 0.02 && c > v.c0 - 0.2) L1++; if(c > v.c1 - 0.02 && c < v.c1 + 0.2) L2++; });
      if((L1 > 3 && L2 > 3 && v.c1 - v.c0 < 0.3) || (on > 3 && v.c1 - v.c0 < 0.15)) v.off = "small";
    });
    W = W.filter(function(v){ return !v.off; });
  }

  // ── 10. small shapes that belong to nothing are left out; what is unusual is marked ──
  var par = new Map(); function root(v){ while(par.get(v) && par.get(v) !== v) v = par.get(v); return v; } function tie(a, b){ a = root(a); b = root(b); if(a !== b) par.set(a, b); }
  function live(w){ while(w && w.into) w = w.into; return w; }
  W.forEach(function(v){ [v.ea, v.eb].forEach(function(h){ if(h && live(h.w)) tie(v, live(h.w)); }); });
  gaps.forEach(function(g){ var a = live(g.v), b = live(g.w); if(a && b) tie(a, b); });
  var comp = new Map(), tw = new Map(), sum = 0; W.forEach(function(v){ var r = root(v), L = v.b - v.a, c = comp.get(r) || {L:0, n:0, m:0}; c.L += L; c.n++; c.m = Math.max(c.m, L); comp.set(r, c); });
  // v351: what is joined to nothing, closed all round and has no way in (a cable tray's ring, a desk, a cabinet) is not a room
  var mainR = null, mL = 0; comp.forEach(function(c, r){ if(c.L > mL){ mL = c.L; mainR = r; } }); var way = new Set(); opens.forEach(function(x){ var w = live(x.v); if(w) way.add(root(w)); }); gaps.forEach(function(g){ var w = live(g.v); if(w && g.s1 - g.s0 > 0.55 && !g.sm) way.add(root(w)); });
  var CW = new Map(); W.forEach(function(v){ var r = root(v); if(!CW.has(r)) CW.set(r, []); CW.get(r).push(v); });
  comp.forEach(function(c, r){
    if(r === mainR || way.has(r) || c.n < 3) return; var A = CW.get(r), x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity, free = 0, th = 0;
    A.forEach(function(v){ [v.a, v.b].forEach(function(s){ var P = pt(v.C, s, axis(v)); x0 = Math.min(x0, P[0]); x1 = Math.max(x1, P[0]); y0 = Math.min(y0, P[1]); y1 = Math.max(y1, P[1]); }); free += (v.ea ? 0 : 1) + (v.eb ? 0 : 1); th = Math.max(th, v.c1 - v.c0); });
    if(free > 0.2 * c.n || A.some(function(v){ return v.wd || v.sg || v.cv; })) return;
    var big = Math.max(x1 - x0, y1 - y0), same = 0; CW.get(mainR).forEach(function(v){ if(Math.abs(v.c1 - v.c0 - th) < 0.012) same += v.b - v.a; });
    if(th < 0.085 && big < 5 || mL > 1.5 * c.L && (big > 4.5 || same < 0.03 * mL)) c.tight = 1;
  });
  W.forEach(function(v){
    var L = v.b - v.a, t = v.c1 - v.c0, c = comp.get(root(v));
    if(v.cv) return;
    if(c.L < 1.6 || (c.n <= 4 && c.m < 1.2 && c.L < 3.2)) v.off = "small";
    else if(c.tight && root(v) !== mainR) v.off = "small";
    else if((L < 1.2 * t && !v.ea && !v.eb) || (v.sg && L < 0.4 && !(v.ea && v.eb) && !v.xg)) v.off = "small";
  });
  W.forEach(function(v){ if(v.off) return; var k = Math.round((v.c1 - v.c0) / 0.01), L = v.b - v.a; tw.set(k, (tw.get(k) || 0) + L); sum += L; });
  var walls = [], id = new Map(), cid = new Map();
  W.forEach(function(v){
    var t = v.c1 - v.c0, s0 = v.xa != null ? v.xa : v.a, s1 = v.xb != null ? v.xb : v.b; if(!(s1 - s0 > 0.03)){ v.off = v.off || "small"; if(!(s1 > s0)) return; }
    var k = Math.round(t / 0.01), g = (tw.get(k) || 0) + (tw.get(k - 1) || 0) + (tw.get(k + 1) || 0), c = axis(v), rt = Math.round(t / 0.005) * 0.005;
    var w = {a:pt(v.C, s0, c), b:pt(v.C, s1, c), t:Math.abs(rt - t) <= 0.0016 ? rt : t, L:v.b - v.a, off:v.off || "", q:!v.off && !v.sg && !v.wd && !v.cv && (g < 0.02 * sum || g < 1.2) ? 1 : 0, sg:v.sg || 0, cv:v.cv || 0, ea:v.ea ? 1 : 0, eb:v.eb ? 1 : 0};
    var r0 = root(v); if(!cid.has(r0)) cid.set(r0, cid.size); w.cp = cid.get(r0);
    id.set(v, walls.length); walls.push(w);
    w.s = s0; w.C = [v.C.ux, v.C.uy];
  });
  var ops = [], got = new Map(); opens.sort(function(p, q){ return (p.k === "win" ? 1 : 0) - (q.k === "win" ? 1 : 0); });
  opens.forEach(function(x){ var v = live(x.v), z = id.get(v); if(z === undefined) return; var G2 = got.get(z); if(!G2) got.set(z, G2 = []); if(G2.some(function(q){ return x.s0 < q.s1 - 0.02 && x.s1 > q.s0 + 0.02; })) return; G2.push(x); ops.push({w:z, at:(x.s0 + x.s1) / 2 - walls[z].s, wd:x.s1 - x.s0, k:x.k, st:x.st, hg:x.hg, sw:x.sw}); });
  // lines that were not used: what is left when faces and wall ends are taken away
  W.forEach(function(v){ var h = (v.c1 - v.c0) / 2 + 0.02; v.xs = [Math.min(v.a, v.xa != null ? v.xa - h : v.a), Math.max(v.b, v.xb != null ? v.xb + h : v.b)]; });
  IX = index(W); var left = [], lost = 0;
  spare.forEach(function(s){ if(s.used || s.b - s.a < 0.25) return; var n = 0; [0.2, 0.5, 0.8].forEach(function(f){ var m = pt(s.C, s.a + (s.b - s.a) * f, s.c), hit = false; IX.at(m[0], m[1], TMAX / 2).forEach(function(w){ if(!w.off && inW(w, m[0], m[1], 0.02) || !w.off && w.xs && m[0] * w.C.ux + m[1] * w.C.uy > w.xs[0] && m[0] * w.C.ux + m[1] * w.C.uy < w.xs[1] && Math.abs(-m[0] * w.C.uy + m[1] * w.C.ux - axis(w)) < (w.c1 - w.c0) / 2 + 0.02) hit = true; }); if(hit) n++; }); if(n > 1) return; var p = pt(s.C, s.a, s.c), q = pt(s.C, s.b, s.c); left.push([p[0], p[1], q[0], q[1]]); lost += s.b - s.a; });
  var th = []; tw.forEach(function(L, k){ th.push([k / 100, L]); }); th.sort(function(a, b){ return b[1] - a[1]; });
  return {walls:walls, opens:ops, cols:cols, gaps:gaps.map(function(g){ var v = live(g.v), a = pt(v.C, g.s0, axis(v)), b = pt(v.C, g.s1, axis(v)); return [a[0], a[1], b[0], b[1], g.said || 0]; }), left:left, lost:lost, tot:tot, even:even, th:th, arcs:arcs.length - usedArc.size, work:work};
}

// ── from the plan on screen to plain lines in metres ─────────────────────────
const DW_WL_RE = {wall:/wall|mur|wand|parti|partition|block ?work|masonry|brick|جدار|جدران|حائط|حوائط|بلوك|دیوار|duvar/i, notwall:/patt|hatch|htch|fill|iden|text|txt|anno|dim|ceil|clng|tile|floor|fire|light|elev|sect|tray|trunk|raceway|conduit|cable|rack|socket/i,
  // v351: where no layer is called a wall, these are not even tried
  never:/tray|ladder|trunk|raceway|conduit|cable|wire|rack|cabinet|furn|equip|device|duct|pipe|hvac|mech|plumb|sanit|grid|axis|axes|cctv|camera|cam$|acs|access|alarm|title|border|frame|viewport|vport|defpoints|stair|step|lift|landsc|tree|road|site|park|cop(y|ies)|logo|symbol|legend|حامل|كابل|كيبل|درج|سلم|مصعد|أثاث|اثاث|كاميرا/i,
  col:/(^|[^a-z])(col|cols|column|columns|pillar|clmn)([^a-z]|$)|s-col|عمود|أعمدة|اعمدة|ستون/i, glass:/win|wdw|glaz|glass|شباك|شبابيك|نافذة|نوافذ|زجاج|پەنجەر/i, door:/door|dr(?=$|[^a-z])|باب|أبواب|ابواب|دەرگا/i};
// The bends of a line: which of its pieces are a drawn curve, and the arcs they make.
function _dwWlBends(p, n, z, tol){
  const m = z ? n : n - 1, cv = new Uint8Array(m), arcs = []; if(m < 3) return {cv, arcs};
  const X = i => p[2 * (i % n)], Y = i => p[2 * (i % n) + 1], dir = [], len = [];
  for(let i = 0; i < m; i++){ const dx = X(i + 1) - X(i), dy = Y(i + 1) - Y(i); len.push(Math.hypot(dx, dy)); dir.push(Math.atan2(dy, dx)); }
  const turn = i => { let d = dir[(i + 1) % m] - dir[i]; while(d > Math.PI) d -= 2 * Math.PI; while(d < -Math.PI) d += 2 * Math.PI; return d; };       // from piece i to the next
  for(let i = 0; i < m - 1;){
    const t = turn(i), s = Math.sign(t); if(!(Math.abs(t) > 0.008 && Math.abs(t) < 0.75)){ i++; continue; }
    let j = i + 1; while(j < m - 1){ const q = turn(j); if(Math.sign(q) !== s || Math.abs(q) < 0.008 || Math.abs(q) > 0.75) break; j++; }
    // pieces i … j bend one way; a long straight piece at either end is not of the curve
    let a = i, b = j; const mid = len.slice(i, j + 1).sort((x, y) => x - y)[(j - i) >> 1];
    while(b - a >= 2 && len[a] > 1.7 * mid) a++; while(b - a >= 2 && len[b] > 1.7 * mid) b--;
    if(b - a >= 2){
      const k = (a + b + 1) >> 1, x1 = X(a), y1 = Y(a), x2 = X(k), y2 = Y(k), x3 = X(b + 1), y3 = Y(b + 1);
      const full = Math.hypot(x3 - x1, y3 - y1) < 1e-6, xe = full ? X(a + Math.max(1, (b - a) >> 2)) : x3, ye = full ? Y(a + Math.max(1, (b - a) >> 2)) : y3;
      const d = 2 * (x1 * (y2 - ye) + x2 * (ye - y1) + xe * (y1 - y2));
      if(Math.abs(d) > 1e-12){
        const A = x1 * x1 + y1 * y1, B = x2 * x2 + y2 * y2, C = xe * xe + ye * ye, cx = (A * (y2 - ye) + B * (ye - y1) + C * (y1 - y2)) / d, cy = (A * (xe - x2) + B * (x1 - xe) + C * (x2 - x1)) / d, r = Math.hypot(x1 - cx, y1 - cy);
        let bad = !(r < 200) || r < 0.02; const e = Math.max(0.004, 0.02 * Math.min(r, 3), tol); for(let q = a; q <= b + 1 && !bad; q++) if(Math.abs(Math.hypot(X(q) - cx, Y(q) - cy) - r) > e) bad = true;
        if(!bad){ let sw = 0; for(let q = a; q <= b; q++){ let w = Math.atan2(Y(q + 1) - cy, X(q + 1) - cx) - Math.atan2(Y(q) - cy, X(q) - cx); while(w > Math.PI) w -= 2 * Math.PI; while(w < -Math.PI) w += 2 * Math.PI; sw += w; cv[q] = 1; } arcs.push({x:cx, y:cy, r, a0:Math.atan2(y1 - cy, x1 - cx), sw, a, b}); }
      }
    }
    i = Math.max(j, i + 1);
  }
  return {cv, arcs};
}
// v351: a layer that holds several colours is several sets of lines ("0" drawn white for the walls, blue for the cable trays):
// each colour can be chosen by itself. A choice is the layer's name, or the name and the colour with DW_WL_SEP between.
const DW_WL_SEP = "\u0001";
function _dwWlKey(n, c){ return n + DW_WL_SEP + c; }
const DW_WL_COL = {1:"red", 2:"yellow", 3:"green", 4:"cyan", 5:"blue", 6:"magenta", 7:"white", 8:"grey", 9:"light grey"};
function dwWlNm(k){ const i = String(k).indexOf(DW_WL_SEP); if(i < 0) return k; const c = Number(k.slice(i + 1)); return k.slice(0, i) + " \u00B7 " + (DW_WL_COL[c] || (c === 256 || c === 0 ? "white" : "colour " + c)); }
function _dwWlKeyNm(k){ const i = String(k).indexOf(DW_WL_SEP); return i < 0 ? k : k.slice(0, i); }
// Rectangles of one size that stand side by side, or many times over the plan with a second one inside: cabinets, desks, beds.
// L: [x0, y0, x1, y1, index] of upright rectangles, in metres. Gives the set of indices that are no walls, and those that are columns:
// alike, far from each other, on common lines.
function _dwWlSz(v){ return Math.floor((v + 0.0071) / 0.02); }
function _dwWlFurn(L){
  const out = new Set(), col = new Set(), by = new Map(), lo = q => Math.min(q[2] - q[0], q[3] - q[1]), hi = q => Math.max(q[2] - q[0], q[3] - q[1]);
  L.forEach(q => { const a = lo(q), b = hi(q); if(a < 0.18 || a > 1.5 || b > 3.4) return; const k = _dwWlSz(a) + "," + _dwWlSz(b); if(!by.has(k)) by.set(k, []); by.get(k).push(q); });
  by.forEach(A => {
    if(A.length < 3) return; const S = A.slice().sort((p, q) => p[0] - q[0] || p[1] - q[1]); let near = new Map(); const on = q => { near.set(q, (near.get(q) || 0) + 1); };
    for(let i = 0; i < S.length; i++) for(let j = i + 1; j < S.length && S[j][0] <= S[i][2] + 0.035; j++){
      const p = S[i], q = S[j]; if(Math.abs(p[0] - q[0]) < 0.01 && Math.abs(p[1] - q[1]) < 0.01) continue;              // the same one drawn twice
      const side = Math.abs(q[0] - p[2]) <= 0.035 && Math.abs(p[1] - q[1]) < 0.02 && Math.abs(p[3] - q[3]) < 0.02, over = (Math.abs(q[1] - p[3]) <= 0.035 || Math.abs(p[1] - q[3]) <= 0.035) && Math.abs(p[0] - q[0]) < 0.02 && Math.abs(p[2] - q[2]) < 0.02;
      if(side || over){ on(p); on(q); }
    }
    const row = [...near.keys()]; if(row.length >= 3) row.forEach(q => out.add(q[4]));
    // the ones that stand apart: columns of a grid, or units of equipment one after the other
    const B = A.filter(q => !near.has(q)).filter((q, i, Z) => !Z.slice(0, i).some(p => Math.abs(p[0] - q[0]) < 0.02 && Math.abs(p[1] - q[1]) < 0.02)), n = B.length; if(n < 4) return;
    const a = lo(B[0]), b = hi(B[0]), cx = q => (q[0] + q[2]) / 2, cy = q => (q[1] + q[3]) / 2; let far = 0, line = 0, stall = 0;
    B.forEach(p => { let d = Infinity, x = 0, y = 0, w = 0; B.forEach(q => { if(q === p) return; const dx = Math.abs(cx(p) - cx(q)), dy = Math.abs(cy(p) - cy(q)); d = Math.min(d, Math.hypot(dx, dy)); if(dx < 0.12) y = 1; if(dy < 0.12) x = 1; const gx = Math.max(p[0], q[0]) - Math.min(p[2], q[2]), gy = Math.max(p[1], q[1]) - Math.min(p[3], q[3]); if((gx > 0.045 && gx < 0.26 && dy < 0.05) || (gy > 0.045 && gy < 0.26 && dx < 0.05)) w = 1; }); if(d > 2.3) far++; if(x && y) line++; stall += w; });
    if(b <= 1.25 && a >= 0.2 && b / a <= 4 && n >= 6 && far > 0.8 * n && line > 0.8 * n) return B.forEach(q => col.add(q[4]));
    if(stall > 0.5 * n || b < 0.5) return;                                                                                     // small rooms side by side, a wall between them
    if(b > 1.25 || a < 0.2) B.forEach(q => out.add(q[4]));
  });
  // a rectangle with another just inside it, several times: the inner one is a panel's or a door's line
  const T = L.slice().sort((p, q) => p[0] - q[0]), pairs = new Map();
  for(let i = 0; i < T.length; i++){ const p = T[i]; if(lo(p) < 0.25 || hi(p) > 3.6) continue; for(let j = i + 1; j < T.length && T[j][0] < p[0] + 0.2; j++){ const q = T[j], d = [q[0] - p[0], q[1] - p[1], p[2] - q[2], p[3] - q[3]]; if(Math.min(...d) > 0.015 && Math.max(...d) < 0.2){ const k = _dwWlSz(lo(p)) + "," + _dwWlSz(hi(p)); if(!pairs.has(k)) pairs.set(k, []); pairs.get(k).push(p[4], q[4]); } } }
  // one pair may be a small shaft with its walls: thinner than a wall of blocks, or repeated, it is not
  pairs.forEach(v => { if(v.length >= 8) v.forEach(i => out.add(i)); });
  // the others of the same size stand by themselves, turned or at the end of a row
  const sz = new Set(); L.forEach(q => { if(col.has(q[4])) out.delete(q[4]); }); L.forEach(q => { if(out.has(q[4])) sz.add(_dwWlSz(lo(q)) + "," + _dwWlSz(hi(q))); });
  L.forEach(q => { if(sz.has(_dwWlSz(lo(q)) + "," + _dwWlSz(hi(q))) && !col.has(q[4])) out.add(q[4]); });
  return {out, col};
}
// opt: {walls:Set of layers (or of colours of a layer), cols:Set or null, area:[x0,y0,x1,y1] in the drawing's units or null}
function _dwWlFeed(bg, u, opt){
  const W = opt.walls, K = opt.cols, A = opt.area, o = bg.o || [0, 0], e = bg.ext || {minX:0, minY:0, maxX:0, maxY:0}, tol = (e.maxX - e.minX + e.maxY - e.minY) / 2 / u / 15000;
  const cx = A ? (A[0] + A[2]) / 2 : (e.minX + e.maxX) / 2, cy = A ? (A[1] + A[3]) / 2 : (e.minY + e.maxY) / 2, S = [], F = [], arcs = [], cols = [], wide = [], small = [], leaf = [], byId = bg.cad && bg.cad.byId;
  const hx = A ? (A[2] - A[0]) / 2 / u : Infinity, hy = A ? (A[3] - A[1]) / 2 / u : Infinity;
  // v351: of one drawing among several, a line that runs on far outside it (a sheet's border, a divider) is not its own
  const far = (x0, y0, x1, y1) => { const ax = Math.min(x0, x1), bx = Math.max(x0, x1), ay = Math.min(y0, y1), by = Math.max(y0, y1); if(bx < -hx || ax > hx || by < -hy || ay > hy) return true; const L = Math.max(bx - ax, by - ay), out = Math.max(-hx - ax, 0) + Math.max(bx - hx, 0) + Math.max(-hy - ay, 0) + Math.max(by - hy, 0); return out > 0.4 * L && out > 1; };
  const put = (x0, y0, x1, y1, f) => { if(A && far(x0, y0, x1, y1)) return; S.push(x0, y0, x1, y1); F.push(f); };
  const nearW = Math.max(3, Math.min(hx, hy));
  // v351: cabinets in rows, desks and the like, and all that is drawn inside them
  const rect = p => { let n = p.length >> 1; if(n === 5 && Math.hypot(p[0] - p[8], p[1] - p[9]) < 1e-6 * Math.max(1, Math.abs(p[0]))) n = 4; if(n !== 4) return null; const x0 = Math.min(p[0], p[4]), x1 = Math.max(p[0], p[4]), y0 = Math.min(p[1], p[5]), y1 = Math.max(p[1], p[5]), e = 0.004 * u; for(let i = 0; i < 4; i++){ const x = p[2 * i], y = p[2 * i + 1]; if(Math.min(Math.abs(x - x0), Math.abs(x - x1)) > e || Math.min(Math.abs(y - y0), Math.abs(y - y1)) > e) return null; } return x1 - x0 > e && y1 - y0 > e ? [(x0 + o[0] - cx) / u, (y0 + o[1] - cy) / u, (x1 + o[0] - cx) / u, (y1 + o[1] - cy) / u] : null; };
  const wC = [...W].some(k => k.includes(DW_WL_SEP)), wk = (L, g) => W.has(L.n) || (wC && W.has(_dwWlKey(L.n, g.c != null ? g.c : L.c))), RC = [], RG = [];
  bg.layers.forEach(L => { if(K && K.has(L.n)) return; L.polys.forEach(g => { if((g.p.length !== 8 && g.p.length !== 10) || g.f || g.w || !wk(L, g)) return; if(!g.z && g.p.length === 8) return; const q = rect(g.p); if(!q || q[2] < -hx || q[0] > hx || q[3] < -hy || q[1] > hy) return; q.push(RG.length); RC.push(q); RG.push(g); }); });
  const FC = RC.length > 2 ? _dwWlFurn(RC) : {out:new Set(), col:new Set()}, FN = FC.out, FK = new Set([...FC.col].map(i => RG[i])), FG = new Set(), FX = new Map(); FN.forEach(i => { const q = RC[i]; FG.add(RG[i]); for(let x = Math.floor(q[0]); x <= Math.floor(q[2]); x++) for(let y = Math.floor(q[1]); y <= Math.floor(q[3]); y++){ const k = x * 100003 + y; if(!FX.has(k)) FX.set(k, []); FX.get(k).push(q); } });
  const inFn = (x0, y0, x1, y1) => { const T = FX.get(Math.floor((x0 + x1) / 2) * 100003 + Math.floor((y0 + y1) / 2)); return !!T && T.some(q => x0 > q[0] - 0.02 && x1 < q[2] + 0.02 && y0 > q[1] - 0.02 && y1 < q[3] + 0.02); };
  bg.layers.forEach(L => {
    const wAll = W.has(L.n), k = !!(K && K.has(L.n)), base = (DW_WL_RE.glass.test(L.n) ? 4 : 0) | (DW_WL_RE.door.test(L.n) ? 8 : 0);
    L.polys.forEach(g => {
      const src = g.p, n = src.length >> 1; if(n < 2 || g.f === 2) return;
      const w = wAll || (wC && W.has(_dwWlKey(L.n, g.c != null ? g.c : L.c)));
      const ent = byId && g.id != null ? byId.get(g.id) : null, t = ent ? ent.t : "";
      if(g.w) return;                                                                                                // v350: the band of a wide line; the line itself is read
      if(t === "O" || t === "DM" || t === "R" || (t === "X" && ent.et !== "MLINE" && ent.et !== "AEC_WALL") || (t === "H" && !g.f) || (g.f && !w && !k)) return;       // points, dimensions, leaders, tables and hatch lines
      const p = new Float64Array(2 * n); let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
      for(let i = 0; i < n; i++){ const x = p[2 * i] = (src[2 * i] + o[0] - cx) / u, y = p[2 * i + 1] = (src[2 * i + 1] + o[1] - cy) / u; if(x < x0) x0 = x; if(x > x1) x1 = x; if(y < y0) y0 = y; if(y > y1) y1 = y; }
      if(x1 < -hx || x0 > hx || y1 < -hy || y0 > hy) return;
      if(w && FN.size && (FG.has(g) || inFn(x0, y0, x1, y1))) return;
      if(!g.f && Math.max(x1 - x0, y1 - y0) < 1.7 && Math.hypot(x1 - x0, y1 - y0) > 0.5){                            // v351: a door's leaf: a line, or a thin plate, as long as a door is wide
        const q = _dwWlLeaf(p, n, !!g.z); if(q){ q.push(w ? 1 : 0); leaf.push(q); if(w && q[4] > 0 && Math.abs(q[2] - q[0]) > 0.03 && Math.abs(q[3] - q[1]) > 0.03) return; }
      }
      if(w && t === "P" && ent.w > 0 && ent.w / u >= 0.05){ for(let i = 0; i + 1 < n + (g.z ? 1 : 0); i++){ const j = (i + 1) % n; if(A && far(p[2 * i], p[2 * i + 1], p[2 * j], p[2 * j + 1])) continue; wide.push([p[2 * i], p[2 * i + 1], p[2 * j], p[2 * j + 1], ent.w / u]); } return; }
      if(k || w){ // a closed square, rectangle or circle of a column's size
        const B = x1 - x0, H = y1 - y0;      // v385: in a scan a black block that stands alone is a column too
        if(Math.max(B, H) <= 2.2 && Math.min(B, H) >= (bg.scan ? 0.18 : 0.12)){ const kk = k || FK.has(g), c = _dwWlCol(p, n, g.z || (n > 3 && Math.hypot(p[0] - p[2 * n - 2], p[1] - p[2 * n - 1]) < 0.002), kk); if(c){ c.own = kk || (bg.scan && g.f && Math.max(c.w, c.dp) <= 1.1 && Math.max(c.w, c.dp) <= 2.2 * Math.min(c.w, c.dp)) ? 1 : 0; cols.push(c); return; } }
      }
      if(n === 2){ put(p[0], p[1], p[2], p[3], (w ? 1 : 0) | base); return; }
      const z = !!g.z, R = _dwWlBends(p, n, z, tol), m = z ? n : n - 1;
      R.arcs.forEach(q => { const sw = Math.abs(q.sw) * 180 / Math.PI; if(q.r >= 0.35 && q.r <= 1.8 && sw >= 35 && sw <= 135){ arcs.push([q.x, q.y, q.r, q.a0, q.sw]); for(let i = q.a; i <= q.b; i++) R.cv[i] = 2; } else if(q.r < 0.9 && sw > 200) for(let i = q.a; i <= q.b; i++) R.cv[i] = 2; });
      if(!w && Math.max(x1 - x0, y1 - y0) < 0.25) return;
      if(w && n === 4 && z && (e => Math.min(e[0], e[1]) >= 0.4 && Math.max(e[0], e[1]) <= 4)([Math.hypot(p[2] - p[0], p[3] - p[1]), Math.hypot(p[4] - p[2], p[5] - p[3])])) small.push([F.length, F.length + 1, F.length + 2, F.length + 3]);
      for(let i = 0; i < m; i++){ if(R.cv[i] === 2) continue; const j = (i + 1) % n; put(p[2 * i], p[2 * i + 1], p[2 * j], p[2 * j + 1], (w ? 1 : 0) | (R.cv[i] ? 2 : 0) | base); }
    });
  });
  return {S:Float64Array.from(S), F:Uint8Array.from(F), arcs, cols, wide, small, leaf:_dwWlTreads(leaf), cx, cy, scan:bg.scan ? 1 : 0};
}
// The treads of a stair are as long as a door is wide: lines of one length, each a step from the next, are no leaves.
function _dwWlTreads(L){
  const M = new Map(), k = (x, y, l) => Math.round(x / 0.5) + "|" + Math.round(y / 0.5) + "|" + Math.round(l / 0.02), P = L.map(q => { let a = Math.atan2(q[3] - q[1], q[2] - q[0]); if(a < 0) a += Math.PI; return {q, x:(q[0] + q[2]) / 2, y:(q[1] + q[3]) / 2, l:Math.hypot(q[2] - q[0], q[3] - q[1]), a}; });
  P.forEach(p => { const K = k(p.x, p.y, p.l); if(!M.has(K)) M.set(K, []); M.get(K).push(p); });
  const step = p => { let lo = 0, hi = 0; const c = Math.cos(p.a), s = Math.sin(p.a); for(let i = -1; i < 2; i++) for(let j = -1; j < 2; j++) for(let e = -1; e < 2; e++) (M.get((Math.round(p.x / 0.5) + i) + "|" + (Math.round(p.y / 0.5) + j) + "|" + (Math.round(p.l / 0.02) + e)) || []).forEach(o => { if(o === p) return; const d = Math.abs(o.a - p.a); if(Math.min(d, Math.PI - d) > 0.01 || Math.abs(o.l - p.l) > 0.02) return; const x = o.x - p.x, y = o.y - p.y, v = -x * s + y * c; if(Math.abs(x * c + y * s) > 0.03 || Math.abs(v) < 0.2 || Math.abs(v) > 0.42) return; if(v > 0) hi = 1; else lo = 1; }); return lo + hi; };
  P.forEach(p => { p.n = step(p); }); const T = P.filter(p => p.n > 1); if(T.length < 2) return L;                                     // one with a step on both sides, and those beside it
  return P.filter(p => p.n < 1 || !(p.n > 1 || T.some(t => Math.hypot(t.x - p.x, t.y - p.y) < 0.45 && Math.abs(t.l - p.l) < 0.02))).map(p => p.q);
}
// A leaf as [x, y at one end, x, y at the other, thickness (0: a single line)].
function _dwWlLeaf(p, n, z){
  if(n === 2){ const l = Math.hypot(p[2] - p[0], p[3] - p[1]); return l > 0.5 && l < 1.6 ? [p[0], p[1], p[2], p[3], 0] : null; }
  if(!z && n === 5 && Math.hypot(p[0] - p[8], p[1] - p[9]) < 0.002) n = 4; else if(!z) return null; else if(n === 5 && Math.hypot(p[0] - p[8], p[1] - p[9]) < 0.002) n = 4;
  if(n !== 4) return null;
  const e = [0, 1, 2, 3].map(i => Math.hypot(p[2 * ((i + 1) % 4)] - p[2 * i], p[2 * ((i + 1) % 4) + 1] - p[2 * i + 1])), a = e[0] > e[1] ? 0 : 1, l = (e[a] + e[a + 2]) / 2, t = (e[1 - a] + e[(3 - a) % 4]) / 2;
  if(!(l > 0.5 && l < 1.6 && t > 0.015 && t < 0.085 && l > 8 * t) || Math.abs(e[a] - e[a + 2]) > 0.04) return null;
  const q = i => { i = (i + 4) % 4; return [p[2 * i], p[2 * i + 1]]; }, A = q(a), B = q(a + 1), C = q(a + 2), D = q(a + 3); return [(A[0] + D[0]) / 2, (A[1] + D[1]) / 2, (B[0] + C[0]) / 2, (B[1] + C[1]) / 2, t];
}
function _dwWlCol(p, n, z, own){
  if(!z) return null; if(n > 4 && Math.hypot(p[0] - p[2 * n - 2], p[1] - p[2 * n - 1]) < 0.002) n--;
  let x = 0, y = 0; for(let i = 0; i < n; i++){ x += p[2 * i] / n; y += p[2 * i + 1] / n; }
  if(n >= 8){ let r = 0; for(let i = 0; i < n; i++) r += Math.hypot(p[2 * i] - x, p[2 * i + 1] - y) / n; for(let i = 0; i < n; i++) if(Math.abs(Math.hypot(p[2 * i] - x, p[2 * i + 1] - y) - r) > 0.03 * r) return null; return own && r >= 0.08 && r <= 0.8 ? {x, y, w:2 * r, dp:2 * r, a:0, sh:"c"} : null; }
  if(n !== 4) return null;
  const e = [0, 1, 2, 3].map(i => [p[2 * ((i + 1) % 4)] - p[2 * i], p[2 * ((i + 1) % 4) + 1] - p[2 * i + 1]]), l = e.map(v => Math.hypot(v[0], v[1])), dot = (a, b) => Math.abs(a[0] * b[0] + a[1] * b[1]);
  if(l.some(v => !(v > 0.1)) || Math.abs(l[0] - l[2]) > 0.01 || Math.abs(l[1] - l[3]) > 0.01 || dot(e[0], e[1]) > 0.03 * l[0] * l[1]) return null;
  const lo = Math.min(l[0], l[1]), hi = Math.max(l[0], l[1]); if(own ? hi > 1.6 || hi / lo > 6 || lo < 0.12 : hi > 1.21 || hi / lo > 1.7 || lo < 0.2) return null;
  let a = Math.atan2(e[0][1], e[0][0]) * 180 / Math.PI; a = ((a % 180) + 180) % 180; let w = l[0], dp = l[1]; if(a >= 90 - 1e-6){ a -= 90; w = l[1]; dp = l[0]; } if(Math.abs(a) < 1e-4 || Math.abs(a - 90) < 1e-4) a = Math.round(a);
  return {x, y, w, dp, a, sh:"r"};
}

// ═══════════════════════════════════════════════════════════════════════════
//  THE REVIEW: what was read lies over the plan, and nothing is kept before Keep
// ═══════════════════════════════════════════════════════════════════════════
// E.wl = {fid, u, L:the layers, o:the choices, sk:walls left out (world), ga:answers for single gaps (world),
//         In, R:what was read, M:the walls, doors and columns as they would be kept, ck:the place looked at}
const DW_WL_C = {o:"#1565C0", i:"#00897B", q:"#EF6C00", x:"#8D99A6", l:"#F57C00"};
let _dwWlMem = null;                                                  // a review that was put away goes on where it was
function dwWlCan(E){ return !!(E && E.canEdit && E.bg && (E.bg.kind === "dxf" || (E.bg.kind === "img" && typeof dwPdTraced === "function"))); }
// v385: what the walls are read from: the lines of the plan, or those that were followed in a picture (163, 164)
function _dwWlBg(E){ const b = E.bg, r = E.d.bg; if(!b) return null; if(b.kind !== "dxf") return typeof dwPdTrBg === "function" ? dwPdTrBg(E) : null; if(r && r.scan) b.scan = 1; return b; }
// v351: how much what was read looks like the walls of a building: joined, of a wall's thickness, and broken by doors.
// Rows of cabinets, cable trays and furniture run in pairs too, but nobody walks through them.
function _dwWlLike(R){
  const C = new Map(); R.walls.forEach((w, z) => { if(w.off || w.t < 0.06) return; let c = C.get(w.cp); if(!c) C.set(w.cp, c = {L:0, n:0, j:0, o:0, x0:Infinity, y0:Infinity, x1:-Infinity, y1:-Infinity, w:[]}); c.L += w.L * (w.t > 0.36 ? 0.5 : 1); c.n++; c.j += (w.ea ? 1 : 0) + (w.eb ? 1 : 0); c.w.push(z); [w.a, w.b].forEach(p => { c.x0 = Math.min(c.x0, p[0]); c.x1 = Math.max(c.x1, p[0]); c.y0 = Math.min(c.y0, p[1]); c.y1 = Math.max(c.y1, p[1]); }); });
  const by = new Map(); C.forEach(c => c.w.forEach(z => by.set(z, c))); R.opens.forEach(q => { const c = by.get(q.w); if(c) c.o++; });
  R.gaps.forEach(g => { const m = [(g[0] + g[2]) / 2, (g[1] + g[3]) / 2]; for(const c of C.values()) if(m[0] > c.x0 - 0.1 && m[0] < c.x1 + 0.1 && m[1] > c.y0 - 0.1 && m[1] < c.y1 + 0.1 && c.n > 2){ c.o += 0.5; break; } });
  let L = 0, o = 0, n = 0, all = 0; C.forEach(c => { all += c.L; if(c.n < 3 || c.L < 5 || c.j < c.n) return; L += c.L; n += c.n; o += c.o; });
  // walls cut at every column join nothing until the columns are known: their doors and windows still speak for them
  const O = R.opens.length + 0.5 * R.gaps.filter(g => Math.hypot(g[2] - g[0], g[3] - g[1]) > 0.55).length, sg = 0.5 * Math.max(0, all - L) * Math.min(1, O / Math.max(2, all / 25)) * (O > 2 ? 1 : 0);
  return {L, n, o:Math.max(o, sg > L ? O : 0), all, sc:L * (0.35 + 0.65 * Math.min(1, o / Math.max(2, L / 30))) + sg};
}
// Do the walls of A end at the walls of B (walls of the same building), or run across them (a tray, a pipe)?
function _dwWlJoins(A, B){
  let end = 0, over = 0, len = 0; const Q = B.walls.filter(w => !w.off);
  A.walls.forEach(w => {
    if(w.off) return; const L = Math.hypot(w.b[0] - w.a[0], w.b[1] - w.a[1]); if(L < 0.3) return; const ux = (w.b[0] - w.a[0]) / L, uy = (w.b[1] - w.a[1]) / L; let e = 0, x = 0;
    Q.forEach(v => { const l = Math.hypot(v.b[0] - v.a[0], v.b[1] - v.a[1]), vx = (v.b[0] - v.a[0]) / l, vy = (v.b[1] - v.a[1]) / l, d = ux * vy - uy * vx; if(Math.abs(d) < 0.3) return; const px = v.a[0] - w.a[0], py = v.a[1] - w.a[1], s = (px * vy - py * vx) / d, r = (px * uy - py * ux) / d; if(r < -0.25 || r > l + 0.25) return; const m = v.t / 2 + 0.12; if(Math.abs(s) < m || Math.abs(s - L) < m) e++; else if(s > m && s < L - m) x++; });
    len += L; if(e > x) end += L; else if(x) over += L;
  });
  return {end:len ? end / len : 0, over:len ? over / len : 0};
}
// How much each layer looks like walls: by its name, or by what can be read from it.
function dwWlGuess(bg, u, quick, area){
  const mk = (n, c, ps) => { let len = 0, k = 0, long = 0; ps.forEach(g => { if(g.f === 2) return; k++; const p = g.p; for(let i = 2; i < p.length; i += 2){ const l = Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]) / u; len += l; if(l > 1.5) long += l; } }); return {n, c, len, long, cnt:k, nm:0, sc:0}; };
  const inA = !area ? null : (() => { const o = bg.o || [0, 0]; return g => { const p = g.p; for(let i = 0; i < p.length; i += 2){ const x = p[i] + o[0], y = p[i + 1] + o[1]; if(x >= area[0] && x <= area[2] && y >= area[1] && y <= area[3]) return true; } return false; }; })();
  const P = new Map(bg.layers.map(L => [L.n, inA ? L.polys.filter(inA) : L.polys])), rows = bg.layers.map(L => mk(L.n, L.c, P.get(L.n))).filter(r => r.cnt);
  if(bg.scan) return {rows, walls:new Set(rows.filter(r => r.n !== "Scan columns").map(r => r.n)), cols:new Set(bg.layers.some(L => L.n === "Scan columns") ? ["Scan columns"] : []), by:"scan"};      // v385: the lines of a scanned plan: thin ones and black walls together
  const W = new Set(), K = new Set(), rd = (S, w) => { try{ return _dwWlRead(_dwWlFeed(bg, u, {walls:S, cols:null, area:area || null}), {work:w || 6e7}); }catch(e){ return null; } }, read = S => { const R = rd(S); let L = 0, n = 0; if(R) R.walls.forEach(w => { if(w.off || w.t < 0.06) return; if(w.ea || w.eb){ L += w.L; n++; } }); return {L, n}; };
  rows.forEach(r => { r.nm = DW_WL_RE.wall.test(r.n) && !DW_WL_RE.notwall.test(r.n) ? 1 : 0; r.col = DW_WL_RE.col.test(r.n) && !DW_WL_RE.notwall.test(r.n) ? 1 : 0; if(r.nm) W.add(r.n); else if(r.col) K.add(r.n); });
  if(quick) return {rows, walls:W, cols:K, by:"name"};
  // v351: a layer that holds little but rectangles of one size, far from each other and on common lines, is the columns'
  const colLike = r => {
    const solid = /^PDF solid /.test(r.n); if(r.n.includes(DW_WL_SEP) || r.cnt < (solid ? 2 : 6) || r.cnt > 3000 || DW_WL_RE.never.test(r.n)) return 0; if(r.ck != null) return r.ck; const L = [];
    (P.get(r.n) || []).forEach(g => { if((g.f && !solid) || g.w || !(g.p.length === 8 && g.z || g.p.length === 10)) return; let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity; const p = g.p; for(let i = 0; i < p.length; i += 2){ x0 = Math.min(x0, p[i]); x1 = Math.max(x1, p[i]); y0 = Math.min(y0, p[i + 1]); y1 = Math.max(y1, p[i + 1]); } for(let i = 0; i < 8; i += 2) if(Math.min(p[i] - x0, x1 - p[i]) > 0.004 * u || Math.min(p[i + 1] - y0, y1 - p[i + 1]) > 0.004 * u) return; L.push([x0 / u, y0 / u, x1 / u, y1 / u, L.length]); });
    // v385: in a PDF without layers what is filled black, square and of a column's size is a column, two of them are enough
    if(solid){ const q = L.filter(b => { const w = b[2] - b[0], h = b[3] - b[1]; return Math.min(w, h) >= 0.18 && Math.max(w, h) <= 1.21 && Math.max(w, h) <= 1.7 * Math.min(w, h); }).length; if(q >= 2 && q >= 0.45 * r.cnt) return r.ck = q; }
    if(L.length < 6 || L.length < 0.45 * r.cnt) return r.ck = 0; const k = _dwWlFurn(L).col.size; return r.ck = k >= 6 && k > 0.6 * L.length ? k : 0;
  };
  let by = "name";
  if(!W.size || read(W).n < 3){
    // no layer is called a wall: the ones whose lines run in pairs, meet, and have doors in them. v351: a layer of several colours is tried
    // colour by colour, and what is only cabinets, trays or borders does not count
    const t0 = Date.now(), T = [];
    rows.filter(r => !r.nm && !r.col && !DW_WL_RE.notwall.test(r.n) && !DW_WL_RE.never.test(r.n) && !DW_WL_RE.door.test(r.n) && !DW_WL_RE.glass.test(r.n) && r.len > 6).forEach(r => {
      const C = new Map(); (P.get(r.n) || []).forEach(g => { if(g.f === 2) return; const c = g.c != null ? g.c : r.c; if(!C.has(c)) C.set(c, []); C.get(c).push(g); });
      const S = [...C].map(([c, ps]) => Object.assign(mk(_dwWlKey(r.n, c), c, ps), {of:r.n})).filter(q => q.len > 6 && (q.len > 0.02 * r.len || q.long > 6)).sort((a, b) => b.long - a.long).slice(0, 16);
      if(C.size > 1 && S.length) T.push(...S); else T.push(r);
    });
    T.sort((a, b) => b.long - a.long); const M = T.slice(0, 18);
    M.forEach(r => { if(Date.now() - t0 > 3500) return; const R = rd(new Set([r.n]), 1.5e7), q = R && _dwWlLike(R); if(!q) return; r.R = R; r.lk = q; r.sc = q.n >= 3 || q.sc > 10 ? q.sc : 0; r.sh = Math.min(1, 2 * Math.max(q.L, q.sc) / Math.max(r.len, 1)); r.v = r.sc * (0.4 + 0.6 * r.sh); });
    const best = M.reduce((a, b) => ((b.v || 0) > (a ? a.v || 0 : 0) ? b : a), null);
    if(best && best.v > 0){
      if(!W.size || read(W).n < 1) W.clear(); by = "lines"; W.add(best.n);
      M.forEach(r => { if(r === best || !r.R || !(r.lk.all > 2) || colLike(r)) return; const j = _dwWlJoins(r.R, best.R); r.jn = j;
        const t0 = best.R.th.slice(0, 5).filter(q => q[1] > 0.06 * best.lk.all).map(q => q[0]), t1 = r.R.walls.filter(w => !w.off), same = t1.length > 1 && t1.every(w => t0.some(t => Math.abs(t - w.t) < 0.012));
        if((r.v >= 0.35 * best.v && r.lk.o >= 2 && j.over < 0.2) || (j.end > 0.45 && j.over < 0.15 && r.sh > 0.12 && r.R.opens.length + r.R.gaps.length > 0) || (same && j.end > 0.7 && j.over < 0.1)) W.add(r.n); });
      // every colour of a layer that was taken: the layer itself
      const by0 = new Map(); M.forEach(r => { if(r.of && W.has(r.n)) by0.set(r.of, (by0.get(r.of) || 0) + 1); });
      by0.forEach((k, n) => { const all = T.filter(q => q.of === n); if(k === all.length) { all.forEach(q => W.delete(q.n)); W.add(n); } else all.forEach(q => rows.push(q)); });
      T.forEach(r => { delete r.R; });
    }
  }
  if(!K.size && W.size){ let best = null; rows.forEach(r => { if(W.has(r.n)) return; const k = colLike(r); if(k && (!best || k > best.k)) best = {k, n:r.n}; }); if(best) K.add(best.n); }
  return {rows, walls:W, cols:K, by};
}
// Which walls stand outside: the plan is filled with squares, and the open air runs in from its edges as far as walls let it.
function _dwWlOut(W, gaps){
  const out = new Uint8Array(W.length); let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  W.forEach(w => [w.a, w.b].forEach(p => { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); })); if(!(x1 >= x0)) return out;
  const c = Math.max(0.12, Math.sqrt((x1 - x0 + 3) * (y1 - y0 + 3) / 900000)), ox = x0 - 1.5, oy = y0 - 1.5, nx = Math.ceil((x1 - x0 + 3) / c) + 1, ny = Math.ceil((y1 - y0 + 3) / c) + 1, G = new Uint8Array(nx * ny);
  const at = (x, y) => { const i = Math.floor((x - ox) / c), j = Math.floor((y - oy) / c); return i < 0 || j < 0 || i >= nx || j >= ny ? -1 : j * nx + i; };
  const line = (ax, ay, bx, by) => { const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / c * 4)); for(let i = 0; i <= n; i++){ const k = at(ax + (bx - ax) * i / n, ay + (by - ay) * i / n); if(k >= 0) G[k] = 1; } };
  W.forEach(w => { const dx = w.b[0] - w.a[0], dy = w.b[1] - w.a[1], L = Math.hypot(dx, dy) || 1, m = Math.max(0, Math.ceil(w.t / c)); for(let i = 0; i <= m; i++){ const f = m ? (i / m - 0.5) * w.t : 0, X = -dy / L * f, Y = dx / L * f; line(w.a[0] + X, w.a[1] + Y, w.b[0] + X, w.b[1] + Y); } });
  (gaps || []).forEach(g => line(g[0], g[1], g[2], g[3]));
  const S = [0]; G[0] = 2; while(S.length){ const k = S.pop(), i = k % nx; if(i > 0 && !G[k - 1]){ G[k - 1] = 2; S.push(k - 1); } if(i < nx - 1 && !G[k + 1]){ G[k + 1] = 2; S.push(k + 1); } if(k >= nx && !G[k - nx]){ G[k - nx] = 2; S.push(k - nx); } if(k < nx * (ny - 1) && !G[k + nx]){ G[k + nx] = 2; S.push(k + nx); } }
  const air = (x, y) => { const k = at(x, y); return k < 0 || G[k] === 2; };
  const far = (x, y, dx, dy) => { for(let i = 0; i < 4000; i++){ x += dx * c * 0.7; y += dy * c * 0.7; const k = at(x, y); if(k < 0) return true; if(G[k] === 1) return false; } return true; };
  W.forEach((w, z) => {
    const dx = w.b[0] - w.a[0], dy = w.b[1] - w.a[1], L = Math.hypot(dx, dy) || 1, n = [-dy / L, dx / L], d = w.t / 2 + 1.6 * c, s = [0, 0], r = [0, 0], F = [0.12, 0.3, 0.5, 0.7, 0.88];
    F.forEach(f => { const x = w.a[0] + dx * f, y = w.a[1] + dy * f; [1, -1].forEach((q, e) => { const X = x + n[0] * d * q, Y = y + n[1] * d * q; if(air(X, Y)){ s[e]++; if(far(X, Y, n[0] * q, n[1] * q)) r[e]++; } }); });
    const a = s[0] > 1, b = s[1] > 1;
    out[z] = a !== b ? 1 : a && b && (r[0] > 2 || r[1] > 2) ? 1 : 0;         // open on both sides (the outline is not closed): by what can be seen from it
  });
  return out;
}
function dwWlOpen(){
  const E = _dwE; if(!dwWlCan(E)) return toast(E && E.bgErr ? "The plan is not loaded" : "This needs a plan under the drawing: a DWG, a DXF, a PDF or a picture");
  const u = dwUpm(E.d); if(!(u > 0)){ dwEdHint(`<span>The walls need the plan's scale first: tap two points a known distance apart.</span><button type="button" onclick="dwSetMode('cal')">Calibrate</button>`, 7000); return; }
  if(E.tb === "cad") dwCadSwitch();
  if(E.wl) dwWlAway();      // v370: chosen again from the menu in the middle of a review: it goes on, with its answers
  dwSheetClose();
  if(!_dwWlBg(E)){ // v385: a picture: its lines are followed first
    if(E.trOn) return; E.trOn = true; dwEdHint("Looking for the walls in the picture… this can take a little while");
    return dwPdTraced(E).then(b => { E.trOn = false; if(_dwE === E && b && dwWlCan(E) && dwUpm(E.d) === u) _dwGuard(() => _dwWlStart(E, u), "wlrev"); }, e => { E.trOn = false; if(_dwE === E) dwEdHint(`⚠ The picture could not be read: ${_dwEsc((e && e.message) || e)}`, 7000); });
  }
  dwEdHint("Reading the walls of the plan…");
  setTimeout(() => { if(_dwE !== E || !dwWlCan(E)) return; _dwGuard(() => _dwWlStart(E, u), "wlrev"); }, 40);
}
// v350: a plan that holds several drawings side by side gives the walls of one of them, never of all without a question.
function _dwWlWhich(E, L, u, dv){
  const at = d => { const b = d.bld, k = b ? L.findIndex(q => q.k === (Number(b.i) || 0) || (b.rf && q.k === "r")) : -1; return k < 0 ? 0 : k; }, n0 = at(E.d);
  dwSheet(`${dwSheetHead(`This plan holds ${L.length} drawings`, dwTitleOf(E.d))}<div class="dw-body"><p class="dw-p">${dv ? "Devices" : "Walls"} are read from one of them. Which?</p>
    <div class="sh-fl">${L.map((q, i) => `<button type="button" class="sh-row sh-pick${i === n0 ? " on" : ""}" onclick="dwWlFrom(${i}${dv ? ",1" : ""})">${q.svg}<span class="sh-m"><b>${escapeHtml(q.nm || "Drawing " + (i + 1))}</b><span>${escapeHtml([q.k !== "" && q.k !== "t" ? dwShFloorNm(q.k) : "", q.sys ? dwShSys(q.sys) : ""].filter(Boolean).join(" \u00B7 ") || "No title found")}</span></span></button>`).join("")}</div>
    <div class="dw-note">To have every floor over the other as one building, import the file again and choose <b>A building</b>: each drawing then becomes its own floor.</div>
    <div class="bg-acts"><button type="button" class="btn btn-secondary" onclick="dwSheetClose();dwPickPlan(dwPlanChosen)">Import it as a building</button><button type="button" class="btn btn-secondary" onclick="dwWlFrom(-1${dv ? ",1" : ""})">All of them as one plan</button></div></div>
    <div class="dw-ft"><button class="btn btn-secondary" onclick="dwSheetClose()">Cancel</button></div>`, {wide:true});
}
window.dwWlFrom = function(i, dv){ const E = _dwE, q = E && dwShOfBg(E.bg, E.d)[i]; dwSheetClose(); if(!E) return; if(dv) return dwDvOpen(q ? q.a.slice() : 0); const u = dwUpm(E.d); dwEdHint("Reading the walls of the plan\u2026"); setTimeout(() => { if(_dwE === E && dwWlCan(E)) _dwGuard(() => _dwWlStart(E, u, q ? q.a.slice() : 0), "wlrev"); }, 40); };
function _dwWlStart(E, u, area){
  const fid = (E.d.bg && E.d.bg.fid) || "", key = E.id + "|" + fid + "|" + u, old = _dwWlMem && _dwWlMem.key === key ? _dwWlMem : null;
  if(!old && area === undefined && typeof dwShOfBg === "function"){ const L = dwShOfBg(E.bg, E.d); if(L.length > 1){ dwEdHint(""); return _dwWlWhich(E, L, u); } }
  if(old && area === undefined) E.wl = Object.assign({}, old, {bg:null, In:null, ck:null});
  else {
    const g = dwWlGuess(_dwWlBg(E), u, false, area), H = {}; (E.d.walls || []).forEach(w => { if(w.ty !== "sep" && w.h > 0) H[w.h] = (H[w.h] || 0) + 1; });
    const top = Object.keys(H).sort((a, b) => H[b] - H[a])[0], h = E.d.bld && typeof dwBldHt === "function" ? dwRound(dwBldHt(E.d) - dwBldSlab(E.d), 2) : top ? Number(top) : 3;
    E.wl = {key, fid, u, L:g.rows.sort((a, b) => (g.walls.has(b.n) - g.walls.has(a.n)) || (b.col - a.col) || b.sc - a.sc || b.len - a.len), by:g.by,
      o:{walls:g.walls, cols:g.cols, area:area || null, noT:[], single:0, gap:"leave", h, tyO:"ext", tyI:"int", col:!(E.d.bld && E.d.bld.rf), rp:E.d.bld && E.d.bld.rf && h > 1.4 ? 1.1 : 0}, sk:[], ga:[], hist:[]};
  }
  _dwWlRead1(E);
  // a plan drawn with one line for each wall
  const R = E.wl.R; if((!old || area !== undefined) && !R.err && R.walls.filter(w => !w.off).length < 3 && R.lost > 8 && E.wl.o.walls.size){ E.wl.o.single = 0.15; _dwWlRead1(E); if(E.wl.R.err || E.wl.R.walls.filter(w => !w.off).length < 3){ E.wl.o.single = 0; _dwWlRead1(E); } }
  E.sel = null; E.tmp = null; E.tb = E.view.tb = "arch"; E.mode = "wlrev"; if(!E.view.bg){ E.view.bg = true; dwEdRenderBg(); }
  dwEdTools(); dwEdRenderSel(); dwEdPanel(); _dwWlFit(E); dwWlShow();
}
// The walls, whole, in the part of the screen that the panel leaves free.
function _dwWlFit(E){ const X = E.wl, m = X && X.M && X.M.m; let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity; if(m) m.recs.forEach(r => [r.w.a, r.w.b].forEach(p => { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); })); if(!(x1 > x0) && !(y1 > y0)) return dwEdFit(); _dwWlTo((x0 + x1) / 2, (y0 + y1) / 2, (x1 - x0) * 1.12, (y1 - y0) * 1.12); }
function _dwWlTo(x, y, w, h){
  const E = _dwE, [W, H] = dwEdSize(), R = E.els.svg.getBoundingClientRect(), Q = E.els.panel.getBoundingClientRect(), hint = 52, wide = Q.width > 0 && Q.left > R.left + 100 && Q.top < R.bottom - 40 ? Q.left - R.left : W, o = dwOrigin(E.d);
  E.s = Math.min((wide - 24) / Math.max(w, 1e-9), (H - hint - 16) / Math.max(h, 1e-9)); E.tx = wide / 2 - E.s * (x - o[0]); E.ty = hint + (H - hint) / 2 + E.s * (y - o[1]); dwEdApplyView();
}
// The walls are read again whenever a choice changes.
function _dwWlRead1(E){
  const X = E.wl, u = X.u, o = X.o; X.svg = "";
  const src = _dwWlBg(E); if(!X.In || X.bg !== src){ X.bg = src; X.In = _dwWlFeed(src, u, {walls:o.walls, cols:o.cols, area:o.area}); }
  const I = X.In, m = (x, y) => [(x - I.cx) / u, (y - I.cy) / u];
  const P = {single:o.single, gap:o.gap, noT:o.noT, skip:X.sk.map(q => [...m(q[0], q[1]), ...m(q[2], q[3]), q[4]]), gapAt:X.ga.map(q => [...m(q[0], q[1]), q[2]])};
  try{
    X.R = _dwWlRead(I, P);
    if(!o.single && X.R.lost > 0.2 * X.R.tot && X.R.lost > 6){ const T = _dwWlRead(I, Object.assign({}, P, {tmax:0.75})); if(T.lost < 0.5 * X.R.lost) X.R = T; }      // old stone walls, thicker than 45 cm
  }
  catch(e){ if(!e || !e.dense) throw e; X.R = {err:1, walls:[], opens:[], cols:[], gaps:[], left:[], lost:0, th:[], even:0}; }
  if(typeof dwVtOf === "function") try{ dwVtOf(E, X); }catch(e){ console.warn("stairs", e); X.V = []; }                            // v351: stairs and lifts, between these walls
  X.M = _dwWlMake(E.d, X); X.ckl = _dwWlChecks(X);
}
// v370: the wall as it was read that a wall of the review stands for: "n12", or "n12g3" for a piece that closes a gap of a wall drawn before
const _dwWlZ = w => parseInt(w.id.slice(1), 10);
// What was read, as the walls, openings and columns of a drawing.
function _dwWlMake(d, X){
  const u = X.u, R = X.R, I = X.In, o = X.o, P = p => [dwRound(p[0] * u + I.cx, 4), dwRound(p[1] * u + I.cy, 4)];
  const on = R.walls.map((w, z) => z).filter(z => !R.walls[z].off), out = _dwWlOut(on.map(z => R.walls[z]), R.gaps.concat(X.sk.map(q => [(q[0] - I.cx) / u, (q[1] - I.cy) / u, (q[2] - I.cx) / u, (q[3] - I.cy) / u])));
  const old = dwArchModel(d).recs, walls = [], opens = [], cols = [], id = new Map(); let had = 0;
  const isOld = (a, b, t) => { let n = 0; const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, dx = (b[0] - a[0]) / L, dy = (b[1] - a[1]) / L; [0.15, 0.5, 0.85].forEach(f => { const x = a[0] + (b[0] - a[0]) * f, y = a[1] + (b[1] - a[1]) * f; if(old.some(r => { if(Math.abs(r.dir[0] * dy - r.dir[1] * dx) > 0.05) return false; const vx = x - r.w.a[0], vy = y - r.w.a[1], s = vx * r.nrm[0] + vy * r.nrm[1], q = vx * r.dir[0] + vy * r.dir[1]; return s <= r.L + 0.02 * u && s >= -r.R - 0.02 * u && q > -0.05 * u && q < r.len + 0.05 * u; })) n++; }); return n > 1; };
  const was = new Set(), onOld = p => old.find(r => { const vx = p[0] - r.w.a[0], vy = p[1] - r.w.a[1], s = vx * r.nrm[0] + vy * r.nrm[1], q = vx * r.dir[0] + vy * r.dir[1]; return s <= r.L + 0.02 * u && s >= -r.R - 0.02 * u && q > r.ta - 0.01 * u && q < r.tb + 0.01 * u; });
  on.forEach((z, k) => {
    const w = R.walls[z], a = P(w.a), b = P(w.b); if(old.length && isOld(a, b, w.t)){ had++; was.add(z); return; }
    const v = {id:"n" + z, a, b, ty:out[k] ? o.tyO : o.tyI, t:dwRound(w.t, 4), h:o.h, j:"c"}; id.set(z, v); walls.push(v);
  });
  R.opens.forEach((x, z) => {
    let w = id.get(x.w), at = x.at * u;
    // v370: a gap between two walls that are drawn already, answered now: the answer was taken and nothing was added. A piece as wide as the gap closes it
    if(!w && was.has(x.w)){ const s = R.walls[x.w], a = P(s.a), b = P(s.b), L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, h = x.wd * u / 2, pt = q => [a[0] + (b[0] - a[0]) * (at + q) / L, a[1] + (b[1] - a[1]) * (at + q) / L], r = onOld(pt(-h - 0.05 * u));
      if(!r || !onOld(pt(h + 0.05 * u)) || [-0.8, 0, 0.8].some(f => onOld(pt(h * f)))) return; const p = pt(-h), q = pt(h);
      w = {id:"n" + x.w + "g" + z, a:[dwRound(p[0], 4), dwRound(p[1], 4)], b:[dwRound(q[0], 4), dwRound(q[1], 4)], ty:r.w.ty, t:dwRound(s.t, 4), h:Number(r.w.h) > 0 ? Number(r.w.h) : o.h, j:"c"}; walls.push(w); at = h; }
    if(!w) return; if(X.noO){ const L = Math.hypot(w.b[0] - w.a[0], w.b[1] - w.a[1]) || 1, f = at / L, px = w.a[0] + (w.b[0] - w.a[0]) * f, py = w.a[1] + (w.b[1] - w.a[1]) * f; if(X.noO.some(q => Math.hypot(q[0] - px, q[1] - py) < 0.05 * u)) return; } const k = x.k === "win" ? "win" : "door", q = {id:"p" + z, w:w.id, at:dwRound(at, 4), k, st:x.st, wd:dwRound(x.wd, 3)};
    if(k === "win"){ q.sill = 0.9; q.ht = Math.max(0.3, Math.min(1.2, dwRound(w.h - 1, 2))); if(q.sill + q.ht > w.h) q.sill = Math.max(0, dwRound(w.h - q.ht, 2)); } else { q.ht = Math.min(2.1, w.h); q.sw = x.sw < 0 ? -1 : 1; if(x.hg === "b") q.hg = "b"; }
    opens.push(q);
  });
  if(o.col) R.cols.forEach((c, z) => { const p = P([c.x, c.y]); if((d.cols || []).some(q => Math.hypot(q.x - p[0], q.y - p[1]) < 0.06 * u)) return; const q = {id:"c" + z, x:p[0], y:p[1], w:dwRound(c.w, 3), dp:dwRound(c.sh === "c" ? c.w : c.dp, 3), a:dwRound(c.a || 0, 2)}; if(c.sh === "c") q.sh = "c"; cols.push(q); });
  const m = _dwaBuild(walls, opens, u);
  return {walls, opens, cols, m, had, nOld:old.length, shut:g => old.length > 0 && !!onOld(P([(g[0] + g[2]) / 2, (g[1] + g[3]) / 2])), fx:(X.V || []).filter(v => v.on && !v.had)};
}
// The places worth a look, the ones that matter most first.
function _dwWlChecks(X){
  const u = X.u, I = X.In, R = X.R, W = p => [p[0] * u + I.cx, p[1] * u + I.cy], L = [];
  X.M.m.O.forEach(q => { if(!q.ok){ const p = _dwaPt(q.r, q.at, 0); if((X.okO || []).some(c => Math.hypot(c[0] - p[0], c[1] - p[1]) < 0.05 * u)) return; L.push({k:"red", q, at:p, r:Math.max(1.2, q.o.wd)}); } });
  R.gaps.forEach(g => { if(g[4] || X.M.shut(g)) return; const a = W([g[0], g[1]]), b = W([g[2], g[3]]), wd = Math.hypot(b[0] - a[0], b[1] - a[1]) / u; if(wd <= 3.6) L.push({k:"gap", at:[(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], r:wd, wd, seg:[a, b]}); });
  X.M.walls.forEach(w => { const s = R.walls[_dwWlZ(w)]; if(s.q && !w.id.includes("g") && !(X.okq || []).some(q => Math.hypot(q[0] - w.a[0], q[1] - w.a[1]) < 0.05 * u)) L.push({k:"thick", w, at:[(w.a[0] + w.b[0]) / 2, (w.a[1] + w.b[1]) / 2], r:Math.min(5, s.L / 2 + 0.6)}); });
  (X.V || []).forEach(v => { if(v.on && v.ask && !v.had && !v.seen) L.push({k:"vt", v, at:[v.x, v.y], r:Math.max(v.w, v.dp) / 2 + 0.8}); });
  return L;
}
// ── what lies over the plan ──
function dwWlPaint(g){
  const E = _dwE, X = E.wl; if(!X || !X.M){ g.innerHTML = ""; return; }
  const key = X.svg ? X.svgK === E.s ? 1 : 0 : 0; if(key && g._wl === X.svg) return;
  const o = dwOrigin(E.d), u = X.u, I = X.In, N = (x, y) => _dwN(x - o[0]) + " " + _dwN(y - o[1]), out = [], M = X.M, m = M.m, px = 1 / E.s;
  const by = {o:"", i:"", q:""}, line = (a, b) => `M${N(a[0], a[1])}L${N(b[0], b[1])}`, path = p => { let s = ""; for(let i = 0; i < p.length; i += 2) s += (i ? "L" : "M") + N(p[i], p[i + 1]); return s + "Z"; };
  m.pieces.forEach(p => { const s = X.R.walls[_dwWlZ(p.r)]; by[s.q ? "q" : p.r.w.ty === X.o.tyO && X.o.tyO !== X.o.tyI ? "o" : "i"] += path(p.poly); });
  ["i", "o", "q"].forEach(k => { if(by[k]) out.push(`<path d="${by[k]}" fill="${DW_WL_C[k]}" fill-opacity=".62" stroke="${DW_WL_C[k]}" stroke-width="1.4" vector-effect="non-scaling-stroke" stroke-linejoin="round"/>`); });
  const dd = {t:"", w:"", r:""};
  m.O.forEach(q => { // the opening itself, drawn plainly: a leaf and its swing, or the glass
    const r = q.r, s0 = q.s0, s1 = q.s1, w = q.o, k = !q.ok ? "r" : w.k === "win" ? "w" : "t", A = _dwaPt(r, s0, r.L), B = _dwaPt(r, s1, r.L), C = _dwaPt(r, s1, -r.R), D = _dwaPt(r, s0, -r.R), c = (r.L - r.R) / 2; let s = `M${N(A[0], A[1])}L${N(B[0], B[1])}L${N(C[0], C[1])}L${N(D[0], D[1])}Z`;
    if(w.k === "win") s += line(_dwaPt(r, s0, c), _dwaPt(r, s1, c));
    else if(w.st === "single" || w.st === "double"){
      const sd = w.sw > 0 ? 1 : -1, f = sd > 0 ? r.L : -r.R, leaf = (h, e, L) => { const H = _dwaPt(r, h, f), T = _dwaPt(r, h, f + sd * L), S = _dwaPt(r, e, f), n = 8, a0 = Math.atan2(T[1] - H[1], T[0] - H[0]); let a1 = Math.atan2(S[1] - H[1], S[0] - H[0]) - a0; while(a1 > Math.PI) a1 -= 2 * Math.PI; while(a1 < -Math.PI) a1 += 2 * Math.PI; let z = line(H, T); for(let i = 1; i <= n; i++) z += "L" + N(H[0] + L * Math.cos(a0 + a1 * i / n), H[1] + L * Math.sin(a0 + a1 * i / n)); return z; };
      if(w.st === "double"){ const h = (s1 - s0) / 2; s += leaf(s0, s0 + h, h) + leaf(s1, s1 - h, h); } else s += w.hg === "b" ? leaf(s1, s0, s1 - s0) : leaf(s0, s1, s1 - s0);
    } else if(w.st !== "open") s += line(_dwaPt(r, s0, c), _dwaPt(r, s1, c));
    dd[k] += s;
  });
  if(dd.t) out.push(`<path d="${dd.t}" fill="none" stroke="#AD1457" stroke-width="1.6" vector-effect="non-scaling-stroke"/>`);
  if(dd.w) out.push(`<path d="${dd.w}" fill="none" stroke="#0277BD" stroke-width="1.6" vector-effect="non-scaling-stroke"/>`);
  if(dd.r) out.push(`<path d="${dd.r}" fill="none" stroke="#D50000" stroke-width="2.4" vector-effect="non-scaling-stroke"/>`);
  let cs = ""; M.cols.forEach(c => { if(c.sh === "c"){ const r = c.w * u / 2; for(let i = 0; i < 20; i++) cs += (i ? "L" : "M") + N(c.x + r * Math.cos(i * Math.PI / 10), c.y + r * Math.sin(i * Math.PI / 10)); cs += "Z"; return; } const a = c.a * Math.PI / 180, q = (x, y) => N(c.x + (x * Math.cos(a) - y * Math.sin(a)) * u, c.y + (x * Math.sin(a) + y * Math.cos(a)) * u), w = c.w / 2, h = c.dp / 2; cs += `M${q(-w, -h)}L${q(w, -h)}L${q(w, h)}L${q(-w, h)}Z`; });
  if(cs) out.push(`<path d="${cs}" fill="#5E35B1" fill-opacity=".65" stroke="#5E35B1" stroke-width="1.4" vector-effect="non-scaling-stroke"/>`);
  if(typeof dwVtPaint === "function") out.push(dwVtPaint(E, X, N));
  let l = ""; X.R.left.forEach(q => { l += line([q[0] * u + I.cx, q[1] * u + I.cy], [q[2] * u + I.cx, q[3] * u + I.cy]); });
  if(l) out.push(`<path d="${l}" fill="none" stroke="${DW_WL_C.l}" stroke-width="2" stroke-dasharray="2 4" stroke-linecap="round" vector-effect="non-scaling-stroke"/>`);
  let s = ""; X.sk.forEach(q => { const L = Math.hypot(q[2] - q[0], q[3] - q[1]) || 1, x = -(q[3] - q[1]) / L * q[4] * u / 2, y = (q[2] - q[0]) / L * q[4] * u / 2; s += `M${N(q[0] + x, q[1] + y)}L${N(q[2] + x, q[3] + y)}L${N(q[2] - x, q[3] - y)}L${N(q[0] - x, q[1] - y)}Z`; });
  if(s) out.push(`<path d="${s}" fill="${DW_WL_C.x}" fill-opacity=".18" stroke="${DW_WL_C.x}" stroke-width="1.6" stroke-dasharray="5 4" vector-effect="non-scaling-stroke"/>`);
  if(X.ck){ const c = X.ck, r = Math.max(26 * px, c.r * u * 0.75); out.push(`<circle cx="${_dwN(c.at[0] - o[0])}" cy="${_dwN(c.at[1] - o[1])}" r="${_dwN(r)}" fill="none" stroke="#C62828" stroke-width="3" vector-effect="non-scaling-stroke"/>`); if(c.seg) out.push(`<path d="${line(c.seg[0], c.seg[1])}" stroke="#C62828" stroke-width="3" stroke-dasharray="6 5" vector-effect="non-scaling-stroke"/>`); }
  X.svg = out.join(""); X.svgK = E.s; g.innerHTML = X.svg; g._wl = X.svg;
}
function dwWlShow(){ const E = _dwE; if(!E || !E.wl) return; E.wl.svg = ""; dwEdRenderTmp(); dwEdPanel(); dwEdModeHint(); }
// ── the panel, within reach of a thumb ──
function dwWlPanelHTML(){
  const E = _dwE, X = E.wl; if(!X) return "";
  const R = X.R, M = X.M, o = X.o, nd = M.opens.filter(q => q.k !== "win").length, nw = M.opens.length - nd, pl = (n, a, b) => `${n} ${n === 1 ? a : b || a + "s"}`, len = R.walls.reduce((s, w) => s + (w.off ? 0 : w.L), 0), cm = t => dwRound(t * 100, 1);
  const foot = (a, b) => `<div class="wl-ft">${a}${b}</div>`, btn = (lb, fn, cls, dis) => `<button type="button" class="btn ${cls}" ${dis ? "disabled" : ""} onclick="${fn}">${lb}</button>`;
  if(X.ck){
    const c = X.ck, n = X.ckl.length, i = X.ckl.indexOf(c), T = {red:["A door or window that does not fit", "It touches a wall that joins here. It can stay and be moved later, or be left out."],
      gap:[`The wall is broken over ${dwFmtM(c.wd || 0)} m`, "The plan shows no door or window here."], thick:[`A wall ${cm(c.w ? c.w.t : 0)} cm thick, unlike the others`, "It may be furniture, a counter or a shaft."], vt:c.v ? dwVtAsk(c.v) : ["", ""]}[c.k];
    const A = c.k === "gap" ? [["Leave it open", "leave"], ["Opening", "open"], ["Door", "door"], ["Window", "win"]] : c.k === "vt" ? dwVtSays(c.v) : c.k === "red" ? [["Keep it", "ok"], ["Leave it out", "out"]] : [["It is a wall", "ok"], ["Leave it out", "out"]];
    return `<div class="dw-ph"><b>${i + 1} of ${n} · ${T[0]}</b><button type="button" class="dw-x sm" aria-label="Back to the walls" onclick="dwWlCk(-1)">✕</button></div><div class="dw-pb"><div class="dw-note">${T[1]}</div><div class="wl-two">${A.map(a => btn(a[0], `dwWlSay('${a[1]}')`, "btn-secondary")).join("")}</div></div>` +
      foot(btn("Back", "dwWlCk(-1)", "btn-secondary"), btn(n > 1 ? "Next ›" : "Done", n > 1 ? "dwWlCk('next')" : "dwWlCk(-1)", "btn-primary"));
  }
  const shs = typeof dwShOfBg === "function" ? dwShOfBg(E.bg, E.d) : [];
  const chips = (L, cls) => `<div class="dw-chx ${cls || ""}">${L.join("")}</div>`, chip = (on, lb, fn, col) => `<button type="button" class="${on ? "on" : ""}" aria-pressed="${!!on}" onclick="${fn}">${col ? `<i style="background:${col}"></i>` : ""}${lb}</button>`;
  const Ls = X.L.filter((r, i) => o.walls.has(r.n) || o.cols.has(r.n) || i < 8).slice(0, 14), th = R.th.filter(t => t[1] > 0.3).slice(0, 8), sum = [nd ? pl(nd, "door") : "", nw ? pl(nw, "window") : "", M.cols.length ? pl(M.cols.length, "column") : "", M.fx.length ? dwVtSum(M.fx) : ""].filter(Boolean).join(" · ");
  const sel = (f, v) => `<select onchange="dwWlSet('${f}',this.value)">${DW_WALL_ORDER.filter(k => k !== "sep").map(k => `<option value="${k}" ${k === v ? "selected" : ""}>${DW_WALL[k].lb}</option>`).join("")}</select>`;
  const ng = R.gaps.filter(g => !g[4] && !M.shut(g)).length, notes = [E.d.bld && E.d.bld.rf && o.rp > 0 && o.rp < o.h && M.walls.length ? `A roof: walls round the stair, the lift and closed rooms are ${dwFmtM(o.h)} m high, the walls at the edge ${dwFmtM(o.rp)} m. With 0 they are all of one height.` : "", M.had ? `${pl(M.had, "wall")} of the plan ${M.had === 1 ? "is" : "are"} already drawn and will not be added again.` : "", R.left.length ? `${pl(R.left.length, "line")} (${Math.round(R.lost)} m) ${R.left.length === 1 ? "has" : "have"} no second face and ${R.left.length === 1 ? "is" : "are"} not used: dotted orange on the plan.` : "",
    X.sk.length ? `${pl(X.sk.length, "wall")} left out by you: grey on the plan. Tap one to take it back.` : "", R.even ? "Stairs and hatching in these layers were left out." : "", ng && o.gap === "leave" ? `${pl(ng, "place")} where a wall is broken and no door is drawn ${ng === 1 ? "stays" : "stay"} open.` : ""].filter(Boolean);
  const none = !M.walls.length && !M.fx.length, keep = M.walls.length ? `Keep ${pl(M.walls.length, "wall")}` : `Keep ${dwVtSum(M.fx) || "nothing"}`;
  const head = `<div class="dw-ph"><b>${R.err ? "Too many lines to read at once" : none || !M.walls.length ? (M.had ? "These walls are already drawn" : "No walls found yet") + (M.fx.length ? `<span class="wl-sub">${dwVtSum(M.fx)}</span>` : "") : pl(M.walls.length, "wall") + (sum ? `<span class="wl-sub">${sum}</span>` : "")}</b>${X.ckl.length ? `<button type="button" class="wl-ck" onclick="dwWlCk('next')">Check ${X.ckl.length}</button>` : ""}<button type="button" class="dw-x sm" aria-label="${X.min ? "Show the choices" : "Show more of the plan"}" aria-expanded="${!X.min}" onclick="dwWlMin()">${X.min ? "▴" : "▾"}</button><button type="button" class="dw-x sm" aria-label="Close without keeping" onclick="dwWlCancel()">✕</button></div>`;
  if(X.min) return head + foot(btn("Cancel", "dwWlCancel()", "btn-secondary"), none && !M.had && E.d.bld && E.d.bg && E.d.bg.nw && typeof dwFlSeen === "function" ? btn("No walls on this floor", "dwWlCancel();dwFlSeen('walls')", "btn-secondary") : btn(none ? "Nothing to keep" : keep, "dwWlKeep()", "btn-primary", none));
  return head + `<div class="dw-pb">
    ${R.err || (none && !M.had) ? `<div class="dw-note">${R.err ? "Choose fewer layers, or zoom to one floor and tap Part on screen." : o.walls.size ? "Try another layer: the one that holds the two faces of the walls." : "Choose the layer that holds the walls."}</div>` : ""}
    ${typeof dwVtChips === "function" ? dwVtChips(X, chip, chips) : ""}<div class="dw-sh">Wall layers</div>${chips(Ls.map(r => chip(o.walls.has(r.n), _dwEsc(dwWlNm(r.n)), `dwWlLayer(${jsArg(r.n)})`, dwAci(r.c))).concat(X.L.length > 1 ? chip(false, `All ${X.L.length} layers…`, "dwWlLayers()") : ""))}
    <div class="dw-sh">Read</div>${chips((shs.length > 1 ? shs.map((q, i) => chip(!!o.area && String(q.a) === String(o.area), _dwEsc(q.nm || "Drawing " + (i + 1)), `dwWlFrom(${i})`)) : []).concat([chip(!o.area, "The whole plan", "dwWlArea(0)"), chip(!!o.area && !shs.some(q => String(q.a) === String(o.area)), o.area && !shs.some(q => String(q.a) === String(o.area)) ? "Part on screen ✓ (tap to renew)" : "Part on screen", "dwWlArea(1)")]))}
    ${th.length > 1 || o.noT.length ? `<div class="dw-sh">Thicknesses found</div>${chips(th.map(t => chip(true, `${cm(t[0])} cm · ${Math.round(t[1])} m`, `dwWlTh(${t[0]})`)).concat(o.noT.map(t => chip(false, `${cm(t)} cm`, `dwWlTh(${t})`))))}` : ""}
    <div class="dw-grid2">${_dwFld("Height (m)", `<input type="number" inputmode="decimal" step="any" value="${o.h}" onchange="dwWlSet('h',this.value)">`)}${E.d.bld && E.d.bld.rf ? _dwFld("Edge of the roof (m)", `<input type="number" inputmode="decimal" step="any" value="${o.rp || 0}" aria-describedby="wlRp" onchange="dwWlSet('rp',this.value)">`) : ""}${_dwFld("Walls drawn as one line", `<select onchange="dwWlSet('single',this.value)">${[[0, "Not used"], [0.1, "10 cm thick"], [0.15, "15 cm thick"], [0.2, "20 cm thick"], [0.25, "25 cm thick"], [0.3, "30 cm thick"]].map(a => `<option value="${a[0]}" ${a[0] === o.single ? "selected" : ""}>${a[1]}</option>`).join("")}</select>`)}
      ${_dwFld(`<i class="dw-dot" style="margin-right:6px;background:${DW_WL_C.o}"></i>Outside walls`, sel("tyO", o.tyO))}${_dwFld(`<i class="dw-dot" style="margin-right:6px;background:${DW_WL_C.i}"></i>Inside walls`, sel("tyI", o.tyI))}
      ${_dwFld("Gaps with no door drawn", `<select onchange="dwWlSet('gap',this.value)">${[["leave", "Stay open"], ["open", "Become openings"], ["door", "Become doors"]].map(a => `<option value="${a[0]}" ${a[0] === o.gap ? "selected" : ""}>${a[1]}</option>`).join("")}</select>`)}${R.cols.length ? _dwFld("Columns", `<select onchange="dwWlSet('col',this.value)"><option value="1" ${o.col ? "selected" : ""}>Add ${R.cols.length}</option><option value="0" ${o.col ? "" : "selected"}>Leave out</option></select>`) : ""}</div>
    ${notes.length ? `<div class="dw-note">${notes.join("<br>")}</div>` : ""}</div>` +
    foot(btn("Cancel", "dwWlCancel()", "btn-secondary"), none && !M.had && E.d.bld && E.d.bg && E.d.bg.nw && typeof dwFlSeen === "function" ? btn("No walls on this floor", "dwWlCancel();dwFlSeen('walls')", "btn-secondary") : btn(none ? "Nothing to keep" : keep, "dwWlKeep()", "btn-primary", none));
}
function dwWlHint(){
  const E = _dwE, X = E.wl; if(!X) return dwEdHint("");
  if(X.said) return dwEdHint(X.said);
  dwEdHint(X.ck ? "" : X.M.walls.length ? `<span>Check it over the plan. Tap a wall to leave it out.</span>` : "");
}
function _dwWlAgain(keepCk){ const E = _dwE; _dwWlRead1(E); if(!keepCk) E.wl.ck = null; dwWlShow(); }
function _dwWlPast(){ const X = _dwE.wl; X.said = ""; X.hist.push(JSON.stringify({sk:X.sk, ga:X.ga, okq:X.okq || [], okO:X.okO || [], noO:X.noO || [], noT:X.o.noT, vo:X.vo || []})); if(X.hist.length > 60) X.hist.shift(); }
window.dwWlBack = function(){ // the Undo button, while the walls are being looked over
  const E = _dwE, X = E && E.wl; if(!X || !X.hist.length) return toast("Nothing to undo");
  X.said = ""; const s = JSON.parse(X.hist.pop()); X.sk = s.sk; X.ga = s.ga; X.okq = s.okq; X.okO = s.okO; X.noO = s.noO; X.o.noT = s.noT; X.vo = s.vo || []; _dwWlAgain();
};
window.dwWlLayer = function(n){ const X = _dwE.wl; X.said = ""; const W = X.o.walls, own = _dwWlKeyNm(n), of = q => q.n !== own && _dwWlKeyNm(q.n) === own;
  // v351: a colour of a layer and the layer itself: one leaves the other's place
  if(n !== own && W.has(own)){ W.delete(own); X.L.filter(of).forEach(q => { if(q.n !== n) W.add(q.n); }); }
  else if(W.has(n)) W.delete(n); else { if(n === own) X.L.filter(of).forEach(q => W.delete(q.n)); W.add(n); X.o.cols.delete(n); } X.In = null; X.o.noT = []; _dwWlAgain(); };
window.dwWlTh = function(t){ const X = _dwE.wl, L = X.o.noT, i = L.findIndex(q => Math.abs(q - t) < 0.005); _dwWlPast(); if(i >= 0) X.o.noT = L.filter((q, z) => z !== i); else X.o.noT = L.concat(t); _dwWlAgain(); };
window.dwWlArea = function(on){
  const E = _dwE, X = E.wl; X.said = ""; if(on){ const [W, H] = dwEdSize(), a = dwS2W(0, H), b = dwS2W(W, 0); X.o.area = [a[0], a[1], b[0], b[1]]; } else X.o.area = null; X.In = null; _dwWlAgain();
};
window.dwWlSet = function(f, v){
  const X = _dwE.wl, o = X.o; X.said = "";
  if(f === "rp"){ const n = Number(String(v).replace(",", ".")); if(!(n >= 0 && n <= 5)){ toast("Between 0 and 5 m"); return dwEdPanel(); } o.rp = dwRound(n, 3); }
  else if(f === "h"){ const n = Number(String(v).replace(",", ".")); if(!(n >= 0.3 && n <= 40)){ toast("Between 0.3 and 40 m"); return dwEdPanel(); } o.h = dwRound(n, 3); }
  else if(f === "single") o.single = Number(v) || 0; else if(f === "col") o.col = v === "1"; else o[f] = v;
  _dwWlAgain();
};
window.dwWlMin = function(){ const E = _dwE, X = E && E.wl; if(!X) return; X.min = !X.min; dwEdPanel(); _dwWlFit(E); dwWlShow(); };
window.dwWlLayers = function(){
  const X = _dwE.wl, o = X.o;
  dwSheet(`${dwSheetHead("Which layers hold the walls?", "Doors and windows are recognised from every layer")}<div class="dw-body">
    ${X.L.map((r, i) => `<div class="wl-lay"><span><i class="dw-dot" style="margin-right:6px;background:${dwAci(r.c)}"></i>${_dwEsc(dwWlNm(r.n))}<em>${r.cnt} line${r.cnt === 1 ? "" : "s"} · ${Math.round(r.len)} m</em></span><select aria-label="${_dwEsc(dwWlNm(r.n))}" onchange="dwWlLayerAs(${i},this.value)"><option value="">Not used</option><option value="w" ${o.walls.has(r.n) ? "selected" : ""}>Walls</option><option value="c" ${o.cols.has(r.n) ? "selected" : ""}>Columns</option></select></div>`).join("")}
  </div><div class="dw-ft"><button type="button" class="btn btn-primary" onclick="dwSheetClose()">Done</button></div>`, {wide:true});
};
window.dwWlLayerAs = function(i, v){ const X = _dwE.wl; X.said = ""; const n = X.L[i].n, o = X.o; o.walls.delete(n); o.cols.delete(n); if(v === "w") o.walls.add(n); else if(v === "c") o.cols.add(n); X.In = null; o.noT = []; _dwWlAgain(); };
// ── a tap on the plan ──
function _dwWlHitSk(x, y, tol){ const X = _dwE.wl, u = X.u; return X.sk.findIndex(q => { const dx = q[2] - q[0], dy = q[3] - q[1], L = Math.hypot(dx, dy) || 1, s = ((x - q[0]) * dx + (y - q[1]) * dy) / L, c = Math.abs((x - q[0]) * dy - (y - q[1]) * dx) / L; return s > -tol && s < L + tol && c < q[4] * u / 2 + tol; }); }
function _dwWlSeg(w){ const X = _dwE.wl, s = X.R.walls[_dwWlZ(w)]; return [w.a[0], w.a[1], w.b[0], w.b[1], s.t]; }
function dwWlTap(g){
  const E = _dwE, X = E.wl; if(!X) return; const x = g.w[0], y = g.w[1], tol = (g.mouse ? 6 : 14) / E.s;
  const m = X.M.m; let best = null, bd = Infinity;
  m.recs.forEach(r => { const vx = x - r.w.a[0], vy = y - r.w.a[1], s = vx * r.dir[0] + vy * r.dir[1], c = vx * r.nrm[0] + vy * r.nrm[1], d = Math.max(0, c - r.L, -r.R - c, r.ta - s, s - r.tb); if(d < bd){ bd = d; best = r; } });
  if(typeof dwVtTap === "function" && bd > 0 && dwVtTap(E, X, x, y)) return;
  const k = _dwWlHitSk(x, y, bd <= 0 ? -1 : tol);
  if(k >= 0 && bd > 0){ _dwWlPast(); X.sk.splice(k, 1); X.said = "The wall is back"; return _dwWlAgain(); }
  if(!best || bd > tol){ X.said = ""; return dwEdModeHint(); }
  if(best.w.id.includes("g")){ _dwWlPast(); X.ga.push([(best.w.a[0] + best.w.b[0]) / 2, (best.w.a[1] + best.w.b[1]) / 2, "leave"]); X.said = `<span>The gap stays open</span><button type="button" onclick="dwWlBack()">Undo</button>`; return _dwWlAgain(); }      // v370
  const w = best.w, s = X.R.walls[_dwWlZ(w)], n = X.R.walls.filter(q => !q.off && q.cp === s.cp).length;
  _dwWlPast(); X.sk.push(_dwWlSeg(w)); X.lastCp = X.M.walls.filter(q => q !== w && X.R.walls[_dwWlZ(q)].cp === s.cp).map(_dwWlSeg);
  X.said = `<span>Left out: ${dwFmtM(s.L)} m, ${dwRound(s.t * 100, 1)} cm thick</span>${n > 1 && n <= 60 && n < 0.7 * X.M.walls.length ? `<button type="button" onclick="dwWlGroup()">And the ${n - 1} joined to it</button>` : ""}<button type="button" onclick="dwWlBack()">Undo</button>`;
  _dwWlAgain();
}
window.dwWlGroup = function(){ const X = _dwE.wl, L = X.lastCp || []; if(!L.length) return; X.sk = X.sk.concat(L); X.lastCp = null; X.said = `<span>${L.length + 1} walls left out</span><button type="button" onclick="dwWlBack()">Undo</button>`; _dwWlAgain(); };
// ── from one place to check to the next ──
function _dwWlSee(c){ const r = Math.max(4, c.r * 3.4) * _dwE.wl.u; _dwWlTo(c.at[0], c.at[1], r, r); }
window.dwWlCk = function(k){
  const E = _dwE, X = E.wl; if(!X) return; X.said = "";
  if(k === -1 || !X.ckl.length){ X.ck = null; dwWlShow(); _dwWlFit(E); return dwWlShow(); }
  const i = X.ck ? X.ckl.indexOf(X.ck) : -1; X.ck = X.ckl[(i + 1) % X.ckl.length]; dwWlShow(); _dwWlSee(X.ck); dwWlShow();
};
window.dwWlSay = function(v){
  const E = _dwE, X = E.wl, c = X && X.ck; if(!c) return; const i = X.ckl.indexOf(c); _dwWlPast();
  if(c.k === "vt") dwVtSay(X, c.v, v); else if(c.k === "gap") X.ga.push([c.at[0], c.at[1], v]); else if(c.k === "thick"){ if(v === "ok") X.okq = (X.okq || []).concat([c.w.a.slice()]); else X.sk.push(_dwWlSeg(c.w)); }
  else if(v === "out") X.noO = (X.noO || []).concat([c.at.slice()]); else X.okO = (X.okO || []).concat([c.at.slice()]);
  if(c.k === "gap"){ const n = X.ckl.filter(q => q.k === "gap" && q !== c && (v !== "door" || q.wd >= 0.6 && q.wd <= 2.4)).length; if(n > 1) X.said = `<button type="button" class="pri" onclick="dwWlSame('${v}')">${{leave:"Leave the other", open:"Openings in the other", door:"Doors in the other", win:"Windows in the other"}[v]} ${n} gaps too</button>`; }
  _dwWlRead1(E); X.ck = X.ckl.length ? X.ckl[Math.min(i, X.ckl.length - 1)] : null; if(!X.ck){ X.said = "Everything has been looked at ✓"; } dwWlShow(); if(!X.ck) _dwWlFit(E); if(X.ck){ _dwWlSee(X.ck); dwWlShow(); }
};
window.dwWlSame = function(v){ const E = _dwE, X = E && E.wl; if(!X) return; _dwWlPast(); X.ckl.forEach(q => { if(q.k === "gap" && (v !== "door" || q.wd >= 0.6 && q.wd <= 2.4)) X.ga.push([q.at[0], q.at[1], v]); }); X.ck = null; X.said = `<span>Done</span><button type="button" onclick="dwWlBack()">Undo</button>`; _dwWlRead1(E); dwWlShow(); _dwWlFit(E); };
// A floor of a building whose plan has other co-ordinates than the floors already drawn is put over them, or its walls would
// stand far away in the building's 3D: by a grid crossing, a stair or lift, or the outside corner (69).
function _dwWlOver(d){
  if(!d.bld || typeof dwBldFloors !== "function" || typeof dwBldAutoOff !== "function") return "";
  const F = dwBldFloors(d.bld.id).filter(x => x.id !== d.id && dwUpm(x) && (x.walls || []).length); if(!F.length) return "";
  const ref = F.find(x => (Number(x.bld.i) || 0) === 0) || F[0], a = dwBldExt(ref), b = dwBldExt(d); if(!a || !b || (b.x0 < a.x1 && b.x1 > a.x0 && b.y0 < a.y1 && b.y1 > a.y0)) return "";
  const o = dwBldAutoOff(ref, d); d.bld = Object.assign({}, d.bld); if(o.ox) d.bld.ox = o.ox; else delete d.bld.ox; if(o.oy) d.bld.oy = o.oy; else delete d.bld.oy; return ` Placed over ${dwBldLb(ref)} by ${o.by}.`;
}
// ── putting it away, or keeping it ──
function dwWlAway(){ const E = _dwE, X = E && E.wl; if(!X) return; _dwWlMem = Object.assign({}, X, {In:null, bg:null, gBg:null, G:null, V:null, R:null, M:null, ckl:null, ck:null, svg:""}); E.wl = null; }      // v370: the plan itself is not held with it
window.dwWlCancel = function(){ if(!_dwE || !_dwE.wl) return; dwWlAway(); dwSetMode("select"); };
window.dwWlKeep = async function(){
  const E = _dwE, X = E && E.wl; if(!X || !X.M || !(X.M.walls.length || X.M.fx.length)) return;
  if(!E.d.bg || E.d.bg.fid !== X.fid || dwUpm(E.d) !== X.u){ toast("The plan under the drawing has changed: read the walls again"); return dwWlCancel(); }
  X.M = _dwWlMake(E.d, X); const M = X.M, bad = [...M.m.O.values()].filter(q => !q.ok).length; if(!M.walls.length && !M.fx.length) return dwWlShow();
  const n = JSON.parse(JSON.stringify({walls:M.walls, opens:M.opens, cols:M.cols, fx:M.fx.length ? dwVtFx(M.fx) : []})), id = new Map();
  n.walls.forEach(w => { const v = dwId("w"); id.set(w.id, v); w.id = v; }); n.opens.forEach(q => { q.id = dwId("o"); q.w = id.get(q.w); }); n.cols.forEach(c => { c.id = dwId("cl"); });
  if(X.o.rp > 0 && X.o.rp < X.o.h && typeof dwRfWalls === "function") try{ dwRfWalls(n, X.u, X.o.rp, X.R.gaps.map(g => [g[0] * X.u + X.In.cx, g[1] * X.u + X.In.cy, g[2] * X.u + X.In.cx, g[3] * X.u + X.In.cy]), E.d.fx); }catch(e){ console.warn("roof", e); }      // v351: an open roof has a low wall round it
  const size = dwDocBytes(E.d) + dwDocBytes(n) + 24 * n.opens.length; if(size > 960000){ return uiChoose(`These ${n.walls.length} walls are more than one drawing can hold (${Math.round(size / 1024)} KB of 976). Zoom to one floor and tap Part on screen, or choose fewer layers, and keep the rest in another drawing.`, [{v:"ok", label:"OK", primary:true}], {title:"Too much for one drawing"}); }
  dwEdBegin();
  E.d.walls = (E.d.walls || []).concat(n.walls); E.d.cols = (E.d.cols || []).concat(n.cols); E.d.opens = E.d.opens || [];
  if(n.fx.length) E.d.fx = (E.d.fx || []).concat(n.fx.map(f => Object.assign({id:dwId("f")}, f)));
  n.opens.forEach(q => { q.tag = dwANextTag(q.k); E.d.opens.push(q); });
  if(E.view.arch) ["walls", "opens", "cols", "stairs"].forEach(k => { if(E.view.arch[k] === false) delete E.view.arch[k]; });
  const over = _dwWlOver(E.d);
  E.wl = null; _dwWlMem = null; E.sel = null; dwSetMode("select"); dwEdChanged(); dwEdFit(); dwEdApplyView();
  const dv = typeof _dwDvAny === "function" ? _dwDvAny(E) : 0, no = !dv && typeof dwFlSeen === "function" && E.d.bld && E.d.bg && E.d.bg.nw && E.bg && E.bg.cad && !_dwDvKinds(E, null).some(g => g.k || g.rk === 1);
  let nx = ""; if(!dv && typeof _dwDvNextBtn === "function"){ const b = E.d.bld; if(no) E.d.bld = Object.assign({}, b, {rv:String(b.rv || "") + "d"}); try{ nx = _dwDvNextBtn(E); } finally { if(no) E.d.bld = b; } }      // v370: a floor without devices leads to the next floor: "Next: its devices" found nothing
  if(no) dwFlSeen("devices", true);      // v351: nothing on it to look at      // v350
  dwEdHint(`<span>${n.walls.length ? `${n.walls.length} wall${n.walls.length === 1 ? "" : "s"} added${n.opens.length ? ` with ${n.opens.length} opening${n.opens.length === 1 ? "" : "s"}` : ""}${n.fx.length ? `, and ${dwVtSum(n.fx)}` : ""}` : `${dwVtSum(n.fx)} added`}${bad ? `. ${bad} in red need${bad === 1 ? "s" : ""} moving` : ""}.${_dwEsc(over)}</span>${dv ? `<button type="button" class="pri" onclick="dwDvOpen()">Now its ${dv} devices</button><button type="button" onclick="dw3dOpen()">3D</button>` : `<button type="button" class="pri" onclick="dw3dOpen()">See it in 3D</button>${nx}`}<button type="button" onclick="dwUndo();dwEdModeHint()">Undo</button>`, 15000);
};
// ── after an import: the walls are offered once ──
function dwWlOffer(did){ const E = _dwE; if(E && E.id === did && E.d.bg) E.wlAsk = E.d.bg.fid; }
function dwWlLoaded(){
  if(typeof dwDvLoaded === "function") return dwDvLoaded();                    // v350: the walls and the devices together (81)
  const E = _dwE; if(!E || !E.wlAsk || !dwWlCan(E) || !E.d.bg || E.wlAsk !== E.d.bg.fid) return; E.wlAsk = "";
  const u = dwUpm(E.d); if(!(u > 0) || (E.d.walls || []).length) return; const g = dwWlGuess(E.bg, u, true); if(!g.walls.size) return;
  dwEdHint(`<span>Girêk can turn this plan's walls into its own, seen in 3D. You check them first.</span><button type="button" class="pri" onclick="dwWlOpen()">Show me</button><button type="button" onclick="dwEdModeHint()">Not now</button>`);
}
Object.assign(window, {dwWlOpen, dwWlOffer, dwWlLoaded, dwWlCan, dwWlPanelHTML, dwWlHint, dwWlTap, dwWlPaint, dwWlGuess, dwWlAway});
