// Girêk — ELV Drawings (v299) · CAD: an imported AutoCAD drawing you can edit
// ═══════════════════════════════════════════════════════════════════════════
//  CAD
//  Until v298 an imported DXF was a locked picture: its lines were flattened
//  into one outline per layer, good to draw over and nothing more. Here every
//  line, polyline, arc, circle, ellipse, spline, text, multiline text, point
//  and block reference stays the object it was in AutoCAD — with its layer,
//  colour and linetype — so it can be picked, moved, copied, turned, scaled,
//  deleted, put on another layer or re-coloured, and written back to a DXF
//  as the same kind of object.
//
//  How it is kept: the drawing as imported is one compressed file (the same
//  chunked store as before); what you change is a short list of edits inside
//  the drawing itself (d.cad), so a duplicate of the drawing never changes
//  with it and an edit costs a few bytes, not a re-upload. When the list grows
//  large, Save folds it into a new copy of the file.
//
//  Dimensions, hatches and tables are kept and shown, and can be deleted,
//  re-layered and re-coloured; turning them into full objects is the next
//  stage. Nothing here touches the ELV or Build content.
// ═══════════════════════════════════════════════════════════════════════════

// ── The reader ───────────────────────────────────────────────────────────────
// Self-contained: it runs in a Web Worker built from its own source text, so it
// must not use anything outside itself. ASCII DXF R12 … 2018, model space.
function _dwCadCore(input, opt){
  opt = opt || {};
  var MAXE = opt.maxEnts || 600000;
  // v349: the file as pairs of a code and a value (_dwDxfPairs in 27, or the reader of large files in 77)
  var Q = input && input.pairs ? input : _dwDxfPairs(input), i;
  if(Q.err) return {ok:false, err:Q.err};
  var N = Q.n, C = Q.C, Sx = Q.S, Fx = Q.F;
  function vt(x){ return Sx(x).trim(); }
  function fl(x){ var f = Fx(x); return f === f ? f : 0; }
  function it(x){ return parseInt(Sx(x), 10) || 0; }

  var hdr = {ins:0, ver:"", cp:""}, layers = [], lmap = {}, ltypes = {}, styles = {}, blocks = {}, entS = -1, entE = -1;
  var bh = {}, dyn = {}, dims = {}, obj = opt.obj || null;                     // v350: blocks by their handle, arrow sizes of dimension styles, the OBJECTS part (79)
  var p = 0;
  while(p < N){
    if(C[p] === 0 && vt(p) === "SECTION" && p + 1 < N && C[p + 1] === 2){
      var sec = vt(p + 1), q = p + 2, e = q;
      while(e < N && !(C[e] === 0 && vt(e) === "ENDSEC")) e++;
      if(sec === "HEADER") readHeader(q, e);
      else if(sec === "TABLES") readTables(q, e);
      else if(sec === "BLOCKS") readBlocks(q, e);
      else if(sec === "ENTITIES"){ entS = q; entE = e; }
      else if(sec === "OBJECTS") obj = _dwCxObjs(C, Sx, q, e, obj);
      p = e + 1;
    } else p++;
  }
  if(entS < 0) return {ok:false, err:"noentities"};

  function readHeader(s, e){
    var name = "";
    for(var x = s; x < e; x++){
      if(C[x] === 9){ name = vt(x); continue; }
      if(name === "$INSUNITS" && C[x] === 70) hdr.ins = it(x);
      else if(name === "$ACADVER" && C[x] === 1) hdr.ver = vt(x);
      else if(name === "$DWGCODEPAGE" && C[x] === 3) hdr.cp = vt(x);
      else if(name === "$LTSCALE" && C[x] === 40) hdr.lts = fl(x);
    }
  }
  function readTables(s, e){
    for(var x = s; x < e; x++){
      if(C[x] !== 0) continue;
      var t = vt(x);
      if(t === "BLOCK_RECORD" || t === "DIMSTYLE"){                       // v350
        var h1 = "", n1 = "", D1 = {}, z1 = x + 1, rep = false, h2 = "";
        for(; z1 < e && C[z1] !== 0; z1++){ if(C[z1] === 1001) rep = vt(z1) === "AcDbBlockRepBTag"; else if(rep && C[z1] === 1005 && !h2) h2 = vt(z1).toUpperCase(); else if(C[z1] === 5 && !h1) h1 = vt(z1).toUpperCase(); else if(C[z1] === 2 && !n1) n1 = vt(z1); else if((C[z1] === 40 || C[z1] === 41) && D1[C[z1]] === undefined) D1[C[z1]] = fl(z1); }
        if(t === "DIMSTYLE"){ if(n1) dims[n1.toUpperCase()] = (D1[41] || 0.18) * (D1[40] || 1); } else if(h1 && n1){ bh[h1] = n1; if(h2) dyn[n1] = h2; }      // one state of a dynamic block (*U12) says which block it is
        x = z1 - 1; continue;
      }
      if(t !== "LAYER" && t !== "LTYPE" && t !== "STYLE") continue;
      var y = x + 1, R = {};
      var pat = [];
      for(; y < e && C[y] !== 0; y++){
        var c = C[y];
        if(c === 49) pat.push(fl(y));
        else if(R[c] === undefined) R[c] = Sx(y);
      }
      var nm = R[2] !== undefined ? String(R[2]).trim() : null;
      if(nm !== null && nm !== ""){
        if(t === "LAYER"){
          var col = parseInt(R[62], 10); if(!(col === col)) col = 7;
          var f70 = parseInt(R[70], 10) || 0;
          if(lmap[nm] === undefined){
            lmap[nm] = layers.length;
            layers.push({n:nm, c:Math.abs(col) || 7, on:col >= 0 && !(f70 & 1), lock:!!(f70 & 4), lt:R[6] !== undefined ? String(R[6]).trim() : "", tc:R[420] !== undefined ? parseInt(R[420], 10) || 0 : 0});
          }
        } else if(t === "LTYPE"){
          if(!/^(BYLAYER|BYBLOCK|CONTINUOUS)$/i.test(nm)) ltypes[nm] = {d:R[3] !== undefined ? String(R[3]) : "", p:pat.slice(0, 12)};
        } else if(t === "STYLE"){
          styles[nm] = {f:R[3] !== undefined ? String(R[3]).trim() : "", w:parseFloat(R[41]) || 1};
        }
      }
      x = y - 1;
    }
  }
  function readBlocks(s, e){
    var x = s;
    while(x < e){
      if(C[x] === 0 && vt(x) === "BLOCK"){
        var nm = "", bx = 0, by = 0, f = 0, y = x + 1, xp = "";
        for(; y < e && C[y] !== 0; y++){
          if(C[y] === 2) nm = vt(y);
          else if(C[y] === 1) xp = vt(y);
          else if(C[y] === 10) bx = fl(y);
          else if(C[y] === 20) by = fl(y);
          else if(C[y] === 70) f = it(y);
        }
        var z = y;
        while(z < e && !(C[z] === 0 && vt(z) === "ENDBLK")) z++;
        if(nm && !/^\*(MODEL|PAPER)_SPACE/i.test(nm)) blocks[nm] = {bx:bx, by:by, f:f, s:y, e:z, xp:xp};
        x = z + 1;
      } else x++;
    }
  }
  // records; POLYLINE and INSERT carry their VERTEX / ATTRIB children
  function recs(s, e){
    var out = [], j = s;
    while(j < e){
      if(C[j] !== 0){ j++; continue; }
      var t = vt(j), a = j + 1, b = a;
      while(b < e && C[b] !== 0) b++;
      var r = {t:t, a:a, b:b};
      j = b;
      if(t === "POLYLINE" || (t === "INSERT" && follows(a, b))){
        r.ch = [];
        while(j < e && C[j] === 0){
          var t2 = vt(j);
          if(t2 === "SEQEND"){ var b2 = j + 1; while(b2 < e && C[b2] !== 0) b2++; j = b2; break; }
          if(t2 !== "VERTEX" && t2 !== "ATTRIB") break;
          var a2 = j + 1, bb = a2;
          while(bb < e && C[bb] !== 0) bb++;
          r.ch.push({t:t2, a:a2, b:bb});
          j = bb;
        }
      }
      out.push(r);
    }
    return out;
  }
  function follows(a, b){ for(var x = a; x < b; x++) if(C[x] === 66) return parseInt(Sx(x), 10) === 1; return false; }
  function gv(r, c){ for(var x = r.a; x < r.b; x++) if(C[x] === c) return Sx(x); return null; }
  function gn(r, c, d){ for(var x = r.a; x < r.b; x++) if(C[x] === c){ var f = Fx(x); return f === f ? f : d; } return d; }
  function gs(r, c, d){ var v = gv(r, c); return v === null ? d : v; }

  var nEnt = 0, cut = false, skipped = {}, seq = 0, used = {};
  function useLayer(n){
    if(lmap[n] === undefined){ lmap[n] = layers.length; layers.push({n:n, c:7, on:true, lock:false, lt:"", tc:0}); }
    used[n] = 1;
  }
  // the things every entity carries
  function common(r, t){
    var o = {t:t}, h = gv(r, 5);
    o.id = h !== null && String(h).trim() ? String(h).trim() : "e" + (++seq);
    var l = gs(r, 8, "0").trim() || "0";
    o.l = l; useLayer(l);
    var c = gv(r, 62); if(c !== null){ var ci = parseInt(c, 10); if(ci !== 256 && ci === ci) o.c = ci; }
    var tc = gv(r, 420); if(tc !== null){ var tci = parseInt(tc, 10); if(tci === tci) o.tc = tci; }
    var lt = gv(r, 6); if(lt !== null && String(lt).trim() && !/^BYLAYER$/i.test(String(lt).trim())) o.lt = String(lt).trim();
    var lw = gv(r, 370); if(lw !== null){ var lwi = parseInt(lw, 10); if(lwi >= 0) o.lw = lwi; }
    var ls = gv(r, 48); if(ls !== null){ var lsf = parseFloat(ls); if(lsf > 0 && lsf !== 1) o.ls = lsf; }
    return o;
  }
  // Object coordinates: a plan entity extruded along −Z (mirrored in AutoCAD)
  // has its X axis reversed; it is turned into plain world coordinates here.
  function neg(r){ return gn(r, 230, 1) < 0; }
  function raw(r){
    var g = [], v = [];
    for(var x = r.a; x < r.b; x++){ g.push(C[x]); v.push(Sx(x)); }
    (r.ch || []).forEach(function(c){ g.push(0); v.push(c.t); for(var x2 = c.a; x2 < c.b; x2++){ g.push(C[x2]); v.push(Sx(x2)); } });
    return {g:g, v:v};
  }
  function textOf(r, o, isAttr){
    var x = gn(r, 10, 0), y = gn(r, 20, 0), al = gn(r, 72, 0) | 0, va = gn(r, isAttr ? 74 : 73, 0) | 0;
    var nx = neg(r);
    o.x = nx ? -x : x; o.y = y; o.h = gn(r, 40, 0); o.s = gs(r, 1, "");
    if(isAttr && o.s.indexOf("\\P") >= 0) o.s = o.s.replace(/\\P/g, " ");
    var rot = gn(r, 50, 0); o.r = rot;
    var x2 = gv(r, 11), y2 = gv(r, 21);
    if((al || va) && x2 !== null && y2 !== null){ o.ax = nx ? -parseFloat(x2) : parseFloat(x2); o.ay = parseFloat(y2); }
    // v370: seen from behind (extrusion −1) its letters run the other way in the same box. It was turned by 180° instead
    // and stood one text height too low: kept as a text that is read normally, left and right changed over
    if(nx){ o.r = -rot; if(al === 0 || al === 2){ if(o.ax === undefined){ o.ax = o.x; o.ay = o.y; } o.x = o.ax; o.y = o.ay; al = 2 - al; if(!al && !va){ delete o.ax; delete o.ay; } } }
    if(al) o.al = al; if(va) o.va = va;
    var wf = gn(r, 41, 1); if(wf !== 1 && wf > 0) o.wf = wf;
    var ob = gn(r, 51, 0); if(ob) o.ob = ob;
    var st = gv(r, 7); if(st !== null && String(st).trim()) o.st = String(st).trim();
    var g71 = gn(r, 71, 0) | 0; if(g71 && !isAttr) o.gf = g71;      // backwards / upside down
    return o;
  }
  // HATCH: its boundary loops (edges joined into closed outlines) and its
  // pattern lines, which AutoCAD stores already scaled and turned.
  function hatchOf(r){
    var x = r.a, b = r.b, lp = [], fm = [], spl = false, MAXP = 20000, tot = 0;
    var o = common(r, "H");
    var pn = "", solid = 0, pa = 0, ps = 1, grad = false;
    function arcPts(cx, cy, rad, a0, a1, ccw, out){
      var s = a0, e = a1;
      if(!ccw){ s = -a0; e = -a1; if(e > s) e -= 360; }
      else if(e < s) e += 360;
      var sw = e - s, n = Math.max(2, Math.min(180, Math.ceil(Math.abs(sw) / 6)));
      for(var i = 0; i <= n; i++){ var a = (s + sw * i / n) * Math.PI / 180; out.push(cx + rad * Math.cos(a), cy + rad * Math.sin(a)); }
      return out;
    }
    function ellPts(cx, cy, mx, my, ra, a0, a1, ccw, out){
      var s = a0, e = a1;
      if(!ccw){ s = -a0; e = -a1; if(e > s) e -= 360; }
      else if(e < s) e += 360;
      var sw = e - s, n = Math.max(4, Math.min(180, Math.ceil(Math.abs(sw) / 6)));
      for(var i = 0; i <= n; i++){ var a = (s + sw * i / n) * Math.PI / 180, c = Math.cos(a), sn = Math.sin(a); out.push(cx + mx * c - my * ra * sn, cy + my * c + mx * ra * sn); }
      return out;
    }
    // walk the groups in order: the same codes mean different things in turn
    while(x < b && C[x] !== 91){
      if(C[x] === 2) pn = vt(x); else if(C[x] === 70) solid = it(x) & 1; else if(C[x] === 450 && it(x)) grad = true;
      x++;
    }
    if(x >= b) return null;
    var nl = it(x); x++;
    for(var L = 0; L < nl && x < b; L++){
      while(x < b && C[x] !== 92) x++;
      if(x >= b) break;
      var pf = it(x); x++;
      var pts = [];
      if(pf & 2){
        var hb = 0, nv = 0;
        while(x < b && C[x] !== 93){ if(C[x] === 72) hb = it(x); x++; }
        nv = it(x); x++;
        var vx = [], vb = [];
        for(var k = 0; k < nv && x < b; k++){
          while(x < b && C[x] !== 10) x++;
          var px = fl(x); x++;
          var py = C[x] === 20 ? fl(x) : 0; x++;
          var bu = 0; if(hb && C[x] === 42){ bu = fl(x); x++; }
          vx.push(px, py); vb.push(bu);
        }
        for(var k2 = 0; k2 < vb.length; k2++){
          var ax = vx[2 * k2], ay = vx[2 * k2 + 1], j2 = (k2 + 1) % vb.length, bx = vx[2 * j2], by = vx[2 * j2 + 1], bg = vb[k2];
          pts.push(ax, ay);
          if(bg){
            // a bulge: the arc's angle is 4 atan(bulge)
            var th = 4 * Math.atan(bg), ch = Math.hypot(bx - ax, by - ay);
            if(ch > 1e-12){
              var rad = ch / (2 * Math.sin(Math.abs(th) / 2)), mx2 = (ax + bx) / 2, my2 = (ay + by) / 2, dd = rad * Math.cos(th / 2);
              var ux = (bx - ax) / ch, uy = (by - ay) / ch, sg = bg > 0 ? 1 : -1;
              var ccx = mx2 - uy * dd * sg, ccy = my2 + ux * dd * sg;
              var aa0 = Math.atan2(ay - ccy, ax - ccx), n2 = Math.max(2, Math.min(90, Math.ceil(Math.abs(th) * 180 / Math.PI / 6)));
              for(var q = 1; q < n2; q++){ var aq = aa0 + th * q / n2; pts.push(ccx + Math.abs(rad) * Math.cos(aq), ccy + Math.abs(rad) * Math.sin(aq)); }
            }
          }
        }
      } else {
        while(x < b && C[x] !== 93) x++;
        var ne = it(x); x++;
        for(var E2 = 0; E2 < ne && x < b; E2++){
          while(x < b && C[x] !== 72) x++;
          var et = it(x); x++;
          var seg = [];
          if(et === 1){
            var l = {}; while(x < b && C[x] !== 72 && C[x] !== 92 && C[x] !== 97){ l[C[x]] = fl(x); x++; if(C[x - 1] === 21) break; }
            seg = [l[10] || 0, l[20] || 0, l[11] || 0, l[21] || 0];
          } else if(et === 2){
            var a = {}; while(x < b && C[x] !== 72 && C[x] !== 92 && C[x] !== 97){ a[C[x]] = fl(x); x++; if(C[x - 1] === 73) break; }
            arcPts(a[10] || 0, a[20] || 0, a[40] || 0, a[50] || 0, a[51] == null ? 360 : a[51], a[73] == null ? 1 : a[73], seg);
          } else if(et === 3){
            var el = {}; while(x < b && C[x] !== 72 && C[x] !== 92 && C[x] !== 97){ el[C[x]] = fl(x); x++; if(C[x - 1] === 73) break; }
            ellPts(el[10] || 0, el[20] || 0, el[11] || 1, el[21] || 0, el[40] || 1, el[50] || 0, el[51] == null ? 360 : el[51], el[73] == null ? 1 : el[73], seg);
          } else if(et === 4){
            spl = true;
            var cpx = [], fpx = [], lx = 0, fxx = 0;
            while(x < b && C[x] !== 72 && C[x] !== 92 && C[x] !== 97){
              var cc = C[x];
              if(cc === 10) lx = fl(x); else if(cc === 20) cpx.push(lx, fl(x));
              else if(cc === 11) fxx = fl(x); else if(cc === 21) fpx.push(fxx, fl(x));
              x++;
              if(cc === 23) break;
            }
            seg = fpx.length >= 4 ? fpx : cpx;
          } else break;
          if(seg.length < 4) continue;
          if(pts.length){
            var ex = pts[pts.length - 2], ey = pts[pts.length - 1];
            var d0 = Math.hypot(seg[0] - ex, seg[1] - ey), d1 = Math.hypot(seg[seg.length - 2] - ex, seg[seg.length - 1] - ey);
            if(d1 < d0){ var rv = []; for(var z2 = seg.length - 2; z2 >= 0; z2 -= 2) rv.push(seg[z2], seg[z2 + 1]); seg = rv; }
            if(Math.hypot(seg[0] - ex, seg[1] - ey) < 1e-9) seg = seg.slice(2);
          }
          for(var z3 = 0; z3 < seg.length; z3++) pts.push(seg[z3]);
        }
        if(pts.length >= 4 && Math.hypot(pts[0] - pts[pts.length - 2], pts[1] - pts[pts.length - 1]) < 1e-9) pts.length -= 2;
      }
      if(pts.length >= 6 && tot + pts.length <= MAXP * 2){ lp.push(pts); tot += pts.length; }
    }
    // the pattern
    while(x < b){
      var c4 = C[x];
      if(c4 === 52) pa = fl(x);
      else if(c4 === 41) ps = fl(x) || 1;
      else if(c4 === 450 && it(x)) grad = true;
      else if(c4 === 78){
        var nf = it(x); x++;
        for(var f2 = 0; f2 < nf && x < b; f2++){
          while(x < b && C[x] !== 53) x++;
          if(x >= b) break;
          var F = {a:fl(x), x:0, y:0, ox:0, oy:0, d:[]}; x++;
          while(x < b && C[x] !== 53 && C[x] !== 47 && C[x] !== 98 && C[x] !== 450){
            var c5 = C[x];
            if(c5 === 43) F.x = fl(x); else if(c5 === 44) F.y = fl(x); else if(c5 === 45) F.ox = fl(x); else if(c5 === 46) F.oy = fl(x); else if(c5 === 49) F.d.push(fl(x));
            x++;
          }
          fm.push(F);
        }
        continue;
      }
      x++;
    }
    if(!lp.length) return null;
    if(neg(r)){
      lp.forEach(function(p){ for(var i = 0; i < p.length; i += 2) p[i] = -p[i]; });
      fm.forEach(function(F){ F.a = 180 - F.a; F.x = -F.x; F.ox = -F.ox; });
      pa = 180 - pa;
    }
    o.lp = lp; o.pn = pn; o.sf = solid || grad || /^SOLID$/i.test(pn) ? 1 : 0; o.ps = ps; o.pa = pa;
    if(fm.length && !o.sf) o.fm = fm;
    if(grad) o.gr = 1;
    if(spl) o.sa = 1;
    return o;
  }
  // v347: a polyline whose width changes along it (AutoCAD's arrows and north signs)
  // keeps the width at the start and end of each piece; the DXF written back had lost
  // it, and the arrow heads with it
  function widths(o, W){
    var any = false, same = true;
    for(var i = 0; i < W.length; i++){ if(W[i] > 0) any = true; if(W[i] !== W[0]) same = false; }
    if(!any) return;
    if(same) o.w = W[0]; else { delete o.w; o.ww = W; }
  }
  function ent(r){
    var t = r.t, o;
    switch(t){
      case "LINE":
        o = common(r, "L"); o.p = [gn(r, 10, 0), gn(r, 20, 0), gn(r, 11, 0), gn(r, 21, 0)]; break;
      case "LWPOLYLINE": {
        o = common(r, "P");
        var vs = [], bs = [], anyB = false, cur = -1, nx = neg(r), ws = [], cw = gn(r, 43, 0);
        for(var x = r.a; x < r.b; x++){
          var c = C[x];
          if(c === 10){ vs.push(nx ? -fl(x) : fl(x), 0); bs.push(0); ws.push(cw, cw); cur = bs.length - 1; }
          else if(c === 20 && cur >= 0) vs[2 * cur + 1] = fl(x);
          else if((c === 40 || c === 41) && cur >= 0) ws[2 * cur + c - 40] = fl(x);
          else if(c === 42 && cur >= 0){ var bv = fl(x); bs[cur] = nx ? -bv : bv; if(bv) anyB = true; }
        }
        if(vs.length < 4) return null;
        o.v = vs; if(anyB) o.b = bs;
        if(gn(r, 70, 0) & 1) o.z = 1;
        widths(o, ws);
        break;
      }
      case "POLYLINE": {
        var f = gn(r, 70, 0) | 0;
        if(f & 16 || f & 64){                                                 // v350: the edges of a mesh
          o = common(r, "X"); o.et = "MESH";
          o.it = _dwCxMesh(f, (r.ch || []).filter(function(v){ return v.t === "VERTEX"; }).map(function(v){ return {f:gn(v, 70, 0) | 0, x:gn(v, 10, 0), y:gn(v, 20, 0), a:[gn(v, 71, 0) | 0, gn(v, 72, 0) | 0, gn(v, 73, 0) | 0, gn(v, 74, 0) | 0]}; }), gn(r, 73, 0) | 0 || gn(r, 71, 0) | 0, gn(r, 74, 0) | 0 || gn(r, 72, 0) | 0);
          if(!o.it.length){ skipped["3D mesh"] = (skipped["3D mesh"] || 0) + 1; return null; }
          break;
        }
        o = common(r, "P");
        var vs2 = [], bs2 = [], anyB2 = false, nx2 = !(f & 8) && neg(r), ws2 = [], cs = gn(r, 40, 0), ce = gn(r, 41, 0);
        (r.ch || []).forEach(function(v){
          if(v.t !== "VERTEX") return;
          if((gn(v, 70, 0) | 0) & 16) return;          // spline frame control point
          var b = gn(v, 42, 0);
          vs2.push(nx2 ? -gn(v, 10, 0) : gn(v, 10, 0), gn(v, 20, 0)); bs2.push(nx2 ? -b : b); if(b) anyB2 = true;
          ws2.push(gn(v, 40, cs), gn(v, 41, ce));
        });
        if(vs2.length < 4) return null;
        o.v = vs2; if(anyB2) o.b = bs2;
        if(f & 1) o.z = 1;
        widths(o, ws2);
        break;
      }
      case "CIRCLE":
        o = common(r, "C"); o.x = neg(r) ? -gn(r, 10, 0) : gn(r, 10, 0); o.y = gn(r, 20, 0); o.r = gn(r, 40, 0);
        if(!(o.r > 0)) return null;
        break;
      case "ARC": {
        o = common(r, "A"); var a0 = gn(r, 50, 0), a1 = gn(r, 51, 360);
        if(neg(r)){ o.x = -gn(r, 10, 0); o.a0 = 180 - a1; o.a1 = 180 - a0; }
        else { o.x = gn(r, 10, 0); o.a0 = a0; o.a1 = a1; }
        o.y = gn(r, 20, 0); o.r = gn(r, 40, 0);
        if(!(o.r > 0)) return null;
        break;
      }
      case "ELLIPSE": {
        o = common(r, "E");
        o.x = gn(r, 10, 0); o.y = gn(r, 20, 0); o.mx = gn(r, 11, 1); o.my = gn(r, 21, 0); o.ra = gn(r, 40, 1);
        var t0 = gn(r, 41, 0), t1 = gn(r, 42, 2 * Math.PI);
        if(neg(r)){ o.t0 = -t1; o.t1 = -t0; } else { o.t0 = t0; o.t1 = t1; }
        break;
      }
      case "SPLINE": {
        o = common(r, "S");
        var kn = [], cp = [], wt = [], fp = [], cx = 0, fx = 0;
        for(var x3 = r.a; x3 < r.b; x3++){
          var c3 = C[x3];
          if(c3 === 40) kn.push(fl(x3));
          else if(c3 === 41) wt.push(fl(x3));
          else if(c3 === 10) cx = fl(x3);
          else if(c3 === 20) cp.push(cx, fl(x3));
          else if(c3 === 11) fx = fl(x3);
          else if(c3 === 21) fp.push(fx, fl(x3));
        }
        o.dg = gn(r, 71, 3) | 0; o.kn = kn; o.cp = cp; if(wt.length) o.wt = wt; if(fp.length) o.fp = fp;
        var sf = gn(r, 70, 0) | 0; if(sf) o.f = sf;
        if(cp.length < 4 && fp.length < 4) return null;
        break;
      }
      case "TEXT":
        o = textOf(r, common(r, "T"), false);
        if(!String(o.s).trim() || !(o.h > 0)) return null;
        break;
      case "MTEXT": {
        o = common(r, "M");
        // v347: AutoCAD 2018 and later put the text's columns after the text itself, in an
        // "Embedded Object" whose codes mean other things: its insertion point was read as
        // the text's direction, and notes stood at a slant
        var mc = null;
        for(var x5 = r.a; x5 < r.b; x5++) if(C[x5] === 101){ mc = columns({a:x5 + 1, b:r.b}); r = {t:r.t, a:r.a, b:x5}; break; }
        var parts = [], last = "";
        for(var x4 = r.a; x4 < r.b; x4++){ if(C[x4] === 3) parts.push(Sx(x4)); else if(C[x4] === 1) last = Sx(x4); }
        o.s = parts.join("") + last;
        o.x = gn(r, 10, 0); o.y = gn(r, 20, 0); o.h = gn(r, 40, 0);
        var rot = gn(r, 50, 0), dx = gv(r, 11), dy = gv(r, 21);
        if(dx !== null && dy !== null && (parseFloat(dx) || parseFloat(dy))) rot = Math.atan2(parseFloat(dy), parseFloat(dx)) * 180 / Math.PI;
        o.r = rot; o.at = gn(r, 71, 1) | 0;
        var wd = gn(r, 41, 0); if(wd > 0) o.wd = wd;
        var ls = gn(r, 44, 0); if(ls > 0 && ls !== 1) o.lsf = ls;
        var bf = gn(r, 90, 0) | 0; if(bf & 19) o.bk = [bf & 19, gn(r, 45, 1.5)];                      // v350: a mask or a frame around the text
        if(mc) o.cl = mc;
        var st2 = gv(r, 7); if(st2 !== null && String(st2).trim()) o.st = String(st2).trim();
        if(!String(o.s).trim() || !(o.h > 0)) return null;
        break;
      }
      case "INSERT": {
        o = common(r, "I");
        o.n = gs(r, 2, "").trim();
        if(!o.n) return null;
        var nx5 = neg(r), ix = gn(r, 10, 0), sx = gn(r, 41, 1), rr = gn(r, 50, 0);
        o.x = nx5 ? -ix : ix; o.y = gn(r, 20, 0);
        o.sx = nx5 ? -sx : sx; o.sy = gn(r, 42, 1); o.r = nx5 ? -rr : rr;
        var nc = gn(r, 70, 1) | 0, nr = gn(r, 71, 1) | 0;
        if(nc > 1 || nr > 1){ o.nc = Math.max(1, Math.min(nc, 500)); o.nr = Math.max(1, Math.min(nr, 500)); o.cs = (nx5 ? -1 : 1) * gn(r, 44, 0); o.rs = gn(r, 45, 0); }      // v370: the columns of a mirrored array run the other way too
        var at = [];
        (r.ch || []).forEach(function(a){
          if(a.t !== "ATTRIB") return;
          var A = textOf(a, {}, true);
          A.tg = gs(a, 2, "").trim();
          var al2 = gs(a, 8, "").trim(); if(al2 && al2 !== o.l){ A.l = al2; useLayer(al2); }
          var ac = gv(a, 62); if(ac !== null){ var aci = parseInt(ac, 10); if(aci !== 256 && aci === aci) A.c = aci; }
          if((gn(a, 70, 0) | 0) & 1) A.inv = 1;
          at.push(A);
        });
        if(at.length) o.at = at;
        break;
      }
      case "ATTDEF": {
        o = textOf(r, common(r, "AD"), true);
        o.tg = gs(r, 2, "").trim(); o.pr = gs(r, 3, "");
        var af = gn(r, 70, 0) | 0; if(af) o.f = af;
        break;
      }
      case "POINT":
        o = common(r, "O"); o.x = gn(r, 10, 0); o.y = gn(r, 20, 0); break;
      case "SOLID": case "TRACE": case "3DFACE": {
        o = common(r, "D"); o.k = t;
        var nx6 = t !== "3DFACE" && neg(r), s6 = nx6 ? -1 : 1;
        o.p = [s6 * gn(r, 10, 0), gn(r, 20, 0), s6 * gn(r, 11, 0), gn(r, 21, 0), s6 * gn(r, 12, 0), gn(r, 22, 0), s6 * gn(r, 13, 0), gn(r, 23, 0)];
        break;
      }
      case "LEADER": {
        o = common(r, "R"); var lp = [], lx = 0;
        for(var x7 = r.a; x7 < r.b; x7++){ if(C[x7] === 10) lx = fl(x7); else if(C[x7] === 20) lp.push(lx, fl(x7)); }
        if(lp.length < 4) return null;
        o.v = lp; if((gn(r, 71, 1) | 0) === 1){ o.ar = 1; var az = dims[gs(r, 3, "").trim().toUpperCase()]; if(az > 0) o.az = az; }      // v350: how long its arrow is
        break;
      }
      case "DIMENSION": {
        // linear, aligned, radius and diameter become dimensions of their own;
        // angular and ordinate ones are kept as read (below)
        var dk = (gn(r, 70, 0) | 0) & 7;
        if((dk === 0 || dk === 1 || dk === 3 || dk === 4) && !neg(r)){
          o = common(r, "DM"); o.k = dk;
          var dbn = gs(r, 2, "").trim(); if(dbn) o.bn = dbn;
          o.p10 = [gn(r, 10, 0), gn(r, 20, 0)]; o.p11 = [gn(r, 11, 0), gn(r, 21, 0)];
          if(dk <= 1){ o.p13 = [gn(r, 13, 0), gn(r, 23, 0)]; o.p14 = [gn(r, 14, 0), gn(r, 24, 0)]; if(dk === 0) o.ra = gn(r, 50, 0); }
          else o.p15 = [gn(r, 15, 0), gn(r, 25, 0)];
          var dsv = gv(r, 1); if(dsv !== null && dsv !== "") o.s = dsv;
          var dm = gv(r, 42); if(dm !== null && parseFloat(dm) > 0) o.m = parseFloat(dm);
          var dds = gv(r, 3); if(dds !== null && String(dds).trim()) o.ds = String(dds).trim();
          break;
        }
        o = common(r, "X"); o.et = t;
        var bn0 = gs(r, 2, "").trim(); if(bn0) o.bn = bn0;
        var R1 = raw(r); o.g = R1.g; o.v = R1.v;
        break;
      }
      case "HATCH": {
        o = hatchOf(r);
        if(o) break;
        o = common(r, "X"); o.et = t;
        var R2 = raw(r); o.g = R2.g; o.v = R2.v;
        break;
      }
      case "MULTILEADER": case "MLEADER": case "MLINE": case "WIPEOUT": case "IMAGE": case "XLINE": case "RAY": case "OLE2FRAME": {
        // v350: kept whole and drawn (79)
        o = common(r, "X"); o.et = t;
        var R3 = raw(r); o.g = R3.g; o.v = R3.v;
        if(t === "MULTILEADER" || t === "MLEADER"){
          for(var x8 = 0; x8 < o.g.length; x8++) if(o.g[x8] >= 341 && o.g[x8] <= 345 && o.g[x8] !== 343){ var h8 = String(o.v[x8]).trim().toUpperCase(); if(bh[h8]) (o.hb = o.hb || {})[h8] = bh[h8]; }
        } else if(t === "MLINE"){ var cp = obj && obj.ml[gs(r, 2, "").trim().toUpperCase()]; if(cp) o.cp = cp; }
        if(t === "IMAGE" || t === "OLE2FRAME") skipped[t] = (skipped[t] || 0) + 1;                   // its frame shows, what is in it does not
        break;
      }
      case "ACAD_TABLE": {
        // kept whole; dimensions and tables draw from the block AutoCAD made for them
        o = common(r, "X"); o.et = t;
        var bn = t === "ACAD_TABLE" ? gs(r, 2, "").trim() : "";
        if(bn) o.bn = bn;
        var R0 = raw(r); o.g = R0.g; o.v = R0.v;
        break;
      }
      case "SEQEND": case "VERTEX": case "ENDBLK": case "ATTRIB": return null;
      case "VIEWPORT": skipped["viewport"] = (skipped["viewport"] || 0) + 1; return null;
      default: {
        // v350: an object of another program shows with the picture AutoCAD keeps with it
        var hx = _dwCxHex(r.b - r.a, function(i){ return C[r.a + i]; }, function(i){ return Sx(r.a + i); }), px = hx ? _dwCxProxy(hx) : [];
        if(!px.length){ skipped[t] = (skipped[t] || 0) + 1; return null; }
        o = common(r, "X"); o.et = t; o.it = px;
      }
    }
    if(gn(r, 60, 0) === 1) o.inv = 1;
    return o;
  }

  // v350: a text in columns (AutoCAD 2018 and later): [columns, width, gap, height, …heights of their own]
  function columns(r){
    var n = gn(r, 72, 0) | 0, w = gn(r, 44, 0), H = []; if(!(n > 1) || !(w > 0) || !(gn(r, 71, 0) > 0)) return null;
    for(var x = r.a; x < r.b; x++) if(C[x] === 46) H.push(fl(x));
    return [n, w, gn(r, 45, 0), gn(r, 41, 0)].concat(H);
  }
  function refs(o){ if(o.hb) Object.keys(o.hb).forEach(function(h){ need(o.hb[h]); }); }
  var need = null;
  var ents = [];
  // the objects of the sheet, all at once or (v349, a large file) some at a time
  function take(s, e){
    C = Q.C;
    var tops = recs(s, e);
    for(var i = 0; i < tops.length; i++){
      var r0 = tops[i];
      if(gn(r0, 67, 0) === 1){ skipped["paper space"] = (skipped["paper space"] || 0) + 1; continue; }
      var o0 = ent(r0);
      if(!o0) continue;
      if(o0.t === "AD") continue;
      ents.push(o0); nEnt++;
      if(opt.tag) opt.tag(r0.a - 1, o0);                                    // v350: of a file of several drawings, which of them it belongs to (77)
      if(nEnt >= MAXE){ cut = true; break; }
    }
  }
  take(entS, entE);
  if(opt.open) return {ok:true, take:take, end:end, ents:ents, cut:function(){ return cut; }};
  return end();
  function end(){
    // blocks: only those used, followed through nesting
    var B = {}, want = [];
    var asked = {}, xrf = {};
    need = function(n){ if(n && blocks[n] && !B[n] && !asked[n]){ asked[n] = 1; want.push(n); } };
    ents.forEach(function(o){ if(o.t === "I") need(o.n); else if(o.bn) need(o.bn); refs(o); });
    while(want.length){
      var bn2 = want.shift(), bk = blocks[bn2];
      if(B[bn2]) continue;
      var be = [];
      var br = recs(bk.s, bk.e);
      for(var j = 0; j < br.length; j++){
        var ob = ent(br[j]);
        if(!ob) continue;
        be.push(ob);
        if(ob.t === "I") need(ob.n); else if(ob.bn) need(ob.bn);
        refs(ob);
      }
      if(obj) _dwCxSort(be, obj.ord, function(q){ return q.id; });
      if(!be.length && (bk.f & 12)) xrf[bn2] = bk.xp || bn2;        // v350: a linked drawing is not in the file (one that is there, is drawn: it was left out)
      B[bn2] = {bx:bk.bx, by:bk.by, f:bk.f, e:be}; if(dyn[bn2] && bh[dyn[bn2]]) B[bn2].on = bh[dyn[bn2]];
    }
    var L = layers.filter(function(l){ return used[l.n]; });
    if(!ents.length) return {ok:false, err:"empty"};
    if(obj) _dwCxSort(ents, obj.ord, function(q){ return q.id; });
    return {ok:true, hdr:hdr, layers:L, ltypes:ltypes, styles:styles, blocks:B, ents:ents, nEnt:nEnt, cut:cut, skipped:skipped, so:1, xref:xrf, img:obj ? obj.img : []};
  }
}

// Run the reader off the main thread when possible.
function dwCadParse(buf, opt){
  return new Promise((resolve, reject) => {
    let w = null, url = null;
    const copy = buf.slice(0);
    try{
      const src = _dwCxSrc() + _dwDxfPairs.toString() + ";" + _dwDxfVals.toString() + ";var core=" + _dwCadCore.toString() +
        ";self.onmessage=function(e){try{self.postMessage(core(e.data.buf,e.data.opt));}catch(err){self.postMessage({ok:false,err:String(err&&err.message||err)});}};";
      url = URL.createObjectURL(new Blob([src], {type:"text/javascript"}));
      w = new Worker(url);
    }catch(e){ w = null; }
    const local = () => { try{ resolve(_dwCadCore(copy, opt)); }catch(e){ reject(e); } };
    if(!w){ try{ URL.revokeObjectURL(url); }catch(e){} return local(); }
    const done = () => { try{ w.terminate(); }catch(e){} try{ URL.revokeObjectURL(url); }catch(e){} };
    w.onmessage = e => { done(); resolve(e.data); };
    w.onerror = e => { try{ e.preventDefault(); }catch(_){} done(); local(); };
    try{ w.postMessage({buf, opt}, [buf]); }catch(e){ done(); local(); }
  });
}

// ── Storing it ───────────────────────────────────────────────────────────────
// Ten significant digits: a millimetre on a 1,000 km site grid.
function _dwCadR(v){ return v === 0 || !isFinite(v) ? 0 : +v.toPrecision(10); }
function _dwCadJson(o){ return JSON.stringify(o, (k, v) => typeof v === "number" ? _dwCadR(v) : v); }
// The kept layers only (all when keep is null), the blocks they use, layer
// names as numbers. An object on layer 0 inside a block takes the layer of the
// block reference, so layer 0 always stays for blocks.
function dwCadEncode(m, keep, org, ext){
  const L = [], li = {};
  const addL = n => {
    if(li[n] !== undefined) return li[n];
    const l = m.layers.find(x => x.n === n) || {n, c:7, on:true, lock:false, lt:"", tc:0};
    li[n] = L.length; L.push([l.n, l.c, (l.on === false ? 1 : 0) | (l.lock ? 4 : 0), l.lt || "", l.tc || 0]);
    return li[n];
  };
  // v349: a block reference stays when its own layer is kept, or when something inside the block is on a kept
  // layer. Only its own layer was asked: a floor put in as one block (a bound xref), or a door drawn on its own
  // layers, went without a word, because a layer that holds nothing but references is not even in the list.
  const kept = n => !keep || keep.has(n), refN = e => e.t === "I" ? e.n : e.bn || "", hold = new Map(), zero = new Map();
  const memo = (M, n, f) => { if(M.has(n)) return M.get(n); M.set(n, false); const b = m.blocks[n], r = !!b && b.e.some(f); M.set(n, r); return r; };
  const holds = n => memo(hold, n, e => !e.inv && e.t !== "AD" && ((e.l !== "0" && keep.has(e.l)) || (!!refN(e) && holds(refN(e)))));      // something of a kept layer
  const has0 = n => memo(zero, n, e => e.l === "0" && (!refN(e) || has0(refN(e))));                            // something that takes the reference's own layer
  const ids = new Set(), usedB = new Set(), want = [], alias = {};
  // what does not belong to the kept layers is left out of a copy of the block, made for such references
  const other = n => { if(!alias[n]){ let a = n + "-K", k = 2; while(m.blocks[a]) a = n + "-K" + (k++); alias[n] = a; } return alias[n]; };
  const needB = (n, own) => { if(!n || !m.blocks[n]) return n; const a = own || !has0(n) ? n : other(n); if(!usedB.has(a)){ usedB.add(a); want.push([n, a]); } return a; };
  // e as it is stored, or null when nothing of it is kept; own: the layer of the reference around it is kept
  const pack = (e, isTop, own) => {
    const mine = e.l === "0" && !isTop ? own : kept(e.l), r = refN(e);
    if(!mine && !(r && !e.inv && holds(r))) return null;
    const o = Object.assign({}, e);
    o.l = addL(e.l);
    if(isTop){ let id = String(e.id), k = 2; while(ids.has(id)) id = e.id + "_" + (k++); ids.add(id); o.id = id; }
    if(e.t === "I" && Array.isArray(e.at)){ if(!mine) o.at = e.at.filter(a => a.l && a.l !== "0" && kept(a.l)); (o.at || []).forEach(a => { if(a.l) addL(a.l); }); if(!mine && !o.at.length) delete o.at; }
    if(r){ const a = needB(r, mine); if(e.t === "I") o.n = a; else o.bn = a; }
    if(e.hb) Object.keys(e.hb).forEach(h => needB(e.hb[h], true));        // v350: the arrow and the block of a multileader
    return o;
  };
  const E = [];
  m.ents.forEach(e => { const o = pack(e, true, true); if(o) E.push(o); });
  const B = {};
  while(want.length){
    const [n, a] = want.shift(), b = m.blocks[n];
    B[a] = [b.bx, b.by, b.f, b.e.map(e => pack(e, false, a === n)).filter(Boolean)]; if(b.on) B[a].push(b.on);
  }
  addL("0");
  const LT = {}, ST = {};
  Object.keys(m.ltypes || {}).forEach(n => { LT[n] = m.ltypes[n]; });
  Object.keys(m.styles || {}).forEach(n => { ST[n] = m.styles[n]; });
  const h = m.hdr || {};
  const out = {v:2, o:org, ext, ins:h.ins || m.ins || 0, ver:h.ver || m.ver || "", lts:h.lts || m.lts || 1, L, LT, ST, B, E};
  if(m.pl > 0) out.pl = m.pl;                                             // v388: a page of a PDF: drawn as it was plotted (39)
  if(m.so) out.so = 1;                                                    // v350: its objects stand in the order they lie over each other
  return out;
}
function dwCadDecode(enc){
  const names = enc.L.map(l => l[0]);
  const un = e => { e.l = names[e.l] != null ? names[e.l] : "0"; return e; };
  const blocks = {};
  Object.keys(enc.B || {}).forEach(n => { const b = enc.B[n]; blocks[n] = {bx:b[0], by:b[1], f:b[2], e:b[3].map(un)}; if(b[4]) blocks[n].on = b[4]; });
  return {v:2, o:enc.o, ext:enc.ext, ins:enc.ins || 0, ver:enc.ver || "", lts:enc.lts || 1, so:enc.so ? 1 : 0, pl:enc.pl || 0,
    layers:enc.L.map(l => ({n:l[0], c:l[1], on:!(l[2] & 1), lock:!!(l[2] & 4), lt:l[3] || "", tc:l[4] || 0})),
    ltypes:enc.LT || {}, styles:enc.ST || {}, blocks, ents:enc.E.map(un)};
}
// The edits as they stand, folded into a model of their own (for a new file):
// renamed layers take their new names everywhere.
function dwCadBake(base, cad){
  const V = dwCadEnts(base, cad), lay = dwCadLayers(base, cad), nm = {};
  lay.forEach(l => { nm[l.k] = l.n; });
  const ren = e => { const n = nm[e.l]; if(n == null || n === e.l) return e; const o = Object.assign({}, e, {l:n}); return o; };
  const renAt = e => {
    if(e.t !== "I" || !Array.isArray(e.at) || !e.at.some(a => a.l && nm[a.l] != null && nm[a.l] !== a.l)) return e;
    return Object.assign({}, e, {at:e.at.map(a => a.l && nm[a.l] != null ? Object.assign({}, a, {l:nm[a.l]}) : a)});
  };
  const blocks = {};
  Object.keys(base.blocks).forEach(n => { const b = base.blocks[n]; blocks[n] = {bx:b.bx, by:b.by, f:b.f, e:b.e.map(e => renAt(ren(e)))}; if(b.on) blocks[n].on = b.on; });
  return {o:base.o, ext:base.ext, ins:base.ins, ver:base.ver, lts:base.lts, so:base.so ? 1 : 0, pl:base.pl || 0,
    layers:lay.map(l => ({n:l.n, c:l.c, on:l.on, lock:l.lock, lt:l.lt, tc:l.tc || 0})), ltypes:base.ltypes, styles:base.styles, blocks, ents:V.ents.map(e => renAt(ren(e)))};
}

// ── Edits on top of the file ─────────────────────────────────────────────────
function dwCadOf(d){
  if(!d.cad || typeof d.cad !== "object") d.cad = {v:1, k:"", del:[], mod:{}, add:[], lay:{}, nl:[], cur:"0"};
  const c = d.cad;
  if(!Array.isArray(c.del)) c.del = [];
  if(!c.mod || typeof c.mod !== "object") c.mod = {};
  if(!Array.isArray(c.add)) c.add = [];
  if(!c.lay || typeof c.lay !== "object") c.lay = {};
  if(!Array.isArray(c.nl)) c.nl = [];
  return c;
}
// The entities as they are now: the file, less what was deleted, with what was
// changed, then what was added.
// Blocks made in the app live in the edits until Save folds them into the file.
function _dwCBlocks(base, c){
  const bk = (c && c.bk) || {}, B = base.blocks || (base.blocks = {});
  Object.keys(B).forEach(n => { if(B[n]._u && !bk[n]) delete B[n]; });
  Object.keys(bk).forEach(n => { if(!B[n] || B[n]._u) B[n] = Object.assign({}, bk[n], {_u:1}); });
}
function dwCadEnts(base, cad){
  _dwCBlocks(base, cad);
  const c = cad || {}, del = new Set(c.del || []), mod = c.mod || {}, out = [], src = new Map();
  for(const e of base.ents){
    if(del.has(e.id)) continue;
    const m = mod[e.id];
    out.push(m || e); src.set(e.id, "b");
  }
  for(const e of (c.add || [])){ out.push(e); src.set(e.id, "a"); }
  return {ents:out, src};
}
// Layers: the file's, then new ones; each with what was changed.
function dwCadLayers(base, cad){
  const c = cad || {}, ov = c.lay || {}, out = [];
  const one = (l, isNew) => {
    const o = ov[l.n] || {};
    if(o.gone) return;
    out.push({k:l.n, n:o.nm || l.nm || l.n, c:o.c != null ? o.c : l.c, on:l.on !== false, lock:o.lock != null ? !!o.lock : !!l.lock, lt:o.lt != null ? o.lt : (l.lt || ""), tc:o.c != null ? 0 : (l.tc || 0), isNew:!!isNew});
  };
  base.layers.forEach(l => one(l, false));
  (c.nl || []).forEach(l => { if(!base.layers.some(x => x.n === l.n)) one(l, true); });
  return out;
}

// ── Geometry ─────────────────────────────────────────────────────────────────
function _dwCArc(cx, cy, r, a0, a1, out, pl){
  let sw = a1 - a0;
  while(sw <= 0) sw += 360;
  const n = Math.max(2, Math.ceil(sw / (pl > 0 ? Math.max(1.2, Math.min(7.5, 2 * Math.acos(Math.max(0, 1 - 0.03 * pl / r)) * 180 / Math.PI)) : 7.5)));      // v388: of a plotted page, within three hundredths of a millimetre on the paper
  for(let x = 0; x <= n; x++){ const a = (a0 + sw * x / n) * Math.PI / 180; out.push(cx + r * Math.cos(a), cy + r * Math.sin(a)); }
  return out;
}
function _dwCBulge(x1, y1, x2, y2, b, out, pl){
  if(!b || Math.abs(b) < 1e-9){ out.push(x2, y2); return; }
  const th = 4 * Math.atan(b), dx = x2 - x1, dy = y2 - y1, c = Math.hypot(dx, dy);
  if(c < 1e-12){ out.push(x2, y2); return; }
  const rad = c / (2 * Math.sin(th / 2)), h = rad * Math.cos(th / 2);
  const cx = (x1 + x2) / 2 - dy / c * h, cy = (y1 + y2) / 2 + dx / c * h;
  const a1 = Math.atan2(y1 - cy, x1 - cx), R = Math.abs(rad), n = Math.max(2, Math.ceil(Math.abs(th) / (pl > 0 ? Math.max(0.021, Math.min(Math.PI / 24, 2 * Math.acos(Math.max(0, 1 - 0.03 * pl / R)))) : Math.PI / 24)));
  for(let x = 1; x <= n; x++){ const a = a1 + th * x / n; out.push(cx + R * Math.cos(a), cy + R * Math.sin(a)); }
}
function _dwCPline(v, b, z, pl){
  const n = v.length / 2, pts = [v[0], v[1]];
  for(let j = 0; j + 1 < n; j++) _dwCBulge(v[2 * j], v[2 * j + 1], v[2 * j + 2], v[2 * j + 3], b ? b[j] : 0, pts, pl);
  if(z && b && b[n - 1]){ _dwCBulge(v[2 * n - 2], v[2 * n - 1], v[0], v[1], b[n - 1], pts, pl); pts.length -= 2; }
  return pts;
}
function _dwCDeBoor(deg, U, P, W, t){
  const n = P.length / 2;
  let kk = deg;
  while(kk < n - 1 && t >= U[kk + 1]) kk++;
  const d = [];
  for(let j = 0; j <= deg; j++){ const ix = kk - deg + j, w = W && W.length === n ? W[ix] : 1; d.push([P[2 * ix] * w, P[2 * ix + 1] * w, w]); }
  for(let r = 1; r <= deg; r++){
    for(let j2 = deg; j2 >= r; j2--){
      const i0 = kk - deg + j2, den = U[i0 + deg - r + 1] - U[i0], al = den === 0 ? 0 : (t - U[i0]) / den;
      d[j2] = [(1 - al) * d[j2 - 1][0] + al * d[j2][0], (1 - al) * d[j2 - 1][1] + al * d[j2][1], (1 - al) * d[j2 - 1][2] + al * d[j2][2]];
    }
  }
  const q = d[deg];
  return q[2] ? [q[0] / q[2], q[1] / q[2]] : [q[0], q[1]];
}
function _dwCSpline(e){
  const deg = e.dg || 3, U = e.kn || [], P = e.cp || [], ncp = P.length / 2;
  if(ncp >= 2 && deg >= 1 && U.length === ncp + deg + 1){
    const t0 = U[deg], t1 = U[ncp];
    if(!(t1 > t0)) return P.slice();
    const out = [], steps = Math.min(400, Math.max(8, ncp * 8));
    for(let s = 0; s <= steps; s++){
      const t = s === steps ? t1 - (t1 - t0) * 1e-9 : t0 + (t1 - t0) * s / steps;
      const pt = _dwCDeBoor(deg, U, P, e.wt, t); out.push(pt[0], pt[1]);
    }
    return out;
  }
  return (e.fp && e.fp.length >= 4) ? e.fp.slice() : P.slice();
}
function _dwCEllipse(e){
  const mx = e.mx, my = e.my, nx = -my * e.ra, ny = mx * e.ra;
  let t0 = e.t0 || 0, t1 = e.t1 == null ? 2 * Math.PI : e.t1;
  while(t1 <= t0) t1 += 2 * Math.PI;
  const full = t1 - t0 >= 2 * Math.PI - 1e-6, n = Math.max(4, Math.ceil((t1 - t0) / (2 * Math.PI) * 64)), p = [];
  for(let s = 0; s <= n; s++){ if(full && s === n) break; const t = t0 + (t1 - t0) * s / n; p.push(e.x + Math.cos(t) * mx + Math.sin(t) * nx, e.y + Math.cos(t) * my + Math.sin(t) * ny); }
  return {p, z:full};
}
// Text as AutoCAD lays it out: TEXT by its justification, MTEXT line by line.
function _dwCPct(s){
  return String(s || "").replace(/%%[cC]/g, "Ø").replace(/%%[dD]/g, "°").replace(/%%[pP]/g, "±")
    .replace(/%%[uUoOkK]/g, "").replace(/%%(\d{3})/g, (m, n) => String.fromCharCode(+n)).replace(/%%%/g, "%")
    .replace(/\\U\+([0-9A-Fa-f]{4})/g, (m, h) => String.fromCharCode(parseInt(h, 16)));
}
function dwCadMtextPlain(s){
  s = String(s || "").replace(/\\\\/g, "\u0001").replace(/\\\{/g, "\u0002").replace(/\\\}/g, "\u0003");
  s = s.replace(/\\P/g, "\n").replace(/\\~/g, " ").replace(/\t/g, " ");   // v304: a tab stop shows as a space
  s = s.replace(/\\S([^;]*?)[\^\/#]([^;]*);/g, "$1/$2");
  s = s.replace(/\\[ACcFfHhQTWp][^;]*;/g, "").replace(/\\[LlOoKkNnX]/g, "");
  s = s.replace(/\^[IM]/g, " ").replace(/\^J/g, "\n").replace(/\^ /g, "^");   // v347: "^I" is how AutoCAD writes a tab (numbered notes read "1.^ICABLES")
  s = s.replace(/[{}]/g, "").replace(/\u0001/g, "\\").replace(/\u0002/g, "{").replace(/\u0003/g, "}");
  return _dwCPct(s);
}
const _DWC_AL = {0:"l", 1:"c", 2:"r", 3:"c", 4:"c", 5:"c"}, _DWC_VA = {0:"b", 1:"b", 2:"m", 3:"t"};
function _dwCText(e){
  let x = e.x, y = e.y;
  const h72 = e.al | 0, v73 = e.va | 0;
  if((h72 || v73) && e.ax != null){
    if(h72 === 3 || h72 === 5){ x = (x + e.ax) / 2; y = (y + e.ay) / 2; }
    else { x = e.ax; y = e.ay; }
  }
  return {x, y, h:e.h, r:e.r || 0, al:_DWC_AL[h72] || "l", va:h72 === 4 ? "m" : (_DWC_VA[v73] || "b"), s:_dwCPct(e.s).trim().slice(0, 240)};
}
function _dwCMtext(e){
  if(e.cl) return _dwCxCols(e);                                           // v350: a text in columns
  const s = dwCadMtextPlain(e.s), h = e.h, rot = e.r || 0, att = e.at || 1, col = (att - 1) % 3, row = Math.floor((att - 1) / 3);
  const rows = _dwCWrap(s, h, e.wd).slice(0, 300);
  const lh = h * 1.66 * (e.lsf || 1), H = (rows.length - 1) * lh + h;
  const first = row === 0 ? -h : row === 1 ? H / 2 - h : (rows.length - 1) * lh;
  const al = col === 0 ? "l" : col === 1 ? "c" : "r";
  const cr = Math.cos(rot * Math.PI / 180), sr = Math.sin(rot * Math.PI / 180);
  return rows.map((t, j) => { const oy = first - j * lh; return {x:e.x - oy * sr, y:e.y + oy * cr, h, r:rot, al, va:"b", s:t}; });
}
// v342: AutoCAD wraps a multiline text at its box's width (wd). It was drawn, and
// written back to DXF, as one endless line cut at 240 letters. Letter widths are
// Arial's; a line is only broken when it is clearly wider than the box, because
// the drawing's own font may be narrower.
function _dwCWrap(s, h, wd){
  // v347: an empty line keeps its place, as in AutoCAD: what followed it moved up
  const out = [], em = h / 0.72, W = t => typeof dwTextEm === "function" ? dwTextEm(t, false) * em : t.length * h * 0.7, max = wd > 0 ? wd * 1.1 : 0;
  s.split("\n").forEach(t => {
    if(t.trim() === ""){ out.push(""); return; }
    if(!(max ? W(t) > max * 1.05 : t.length > 240)){ out.push(t); return; }
    let ln = "";
    t.split(/\s+/).filter(Boolean).forEach(q => { const n = ln ? ln + " " + q : q; if(ln && (max ? W(n) > max : n.length > 240)){ out.push(ln); ln = q; } else ln = n; });
    if(ln) out.push(ln);
  });
  while(out.length && !out[out.length - 1]) out.pop();
  return out;
}
// 2D affine matrices [a b c d e f]: x' = a x + c y + e, y' = b x + d y + f
function _dwCMul(A, B){
  return [A[0] * B[0] + A[2] * B[1], A[1] * B[0] + A[3] * B[1], A[0] * B[2] + A[2] * B[3], A[1] * B[2] + A[3] * B[3],
          A[0] * B[4] + A[2] * B[5] + A[4], A[1] * B[4] + A[3] * B[5] + A[5]];
}
function _dwCInsM(e, B, cc, rr){
  const rot = (e.r || 0) * Math.PI / 180, cr = Math.cos(rot), sr = Math.sin(rot), sx = e.sx == null ? 1 : e.sx, sy = e.sy == null ? 1 : e.sy;
  const ox = (cc || 0) * (e.cs || 0), oy = (rr || 0) * (e.rs || 0);
  const tx = e.x + ox * cr - oy * sr, ty = e.y + ox * sr + oy * cr;
  return _dwCMul([cr * sx, sr * sx, -sr * sy, cr * sy, tx, ty], [1, 0, 0, 1, -(B ? B.bx : 0), -(B ? B.by : 0)]);
}
function _dwCApplyP(M, pts){
  const o = new Array(pts.length);
  for(let i = 0; i < pts.length; i += 2){ const x = pts[i], y = pts[i + 1]; o[i] = M[0] * x + M[2] * y + M[4]; o[i + 1] = M[1] * x + M[3] * y + M[5]; }
  return o;
}
function _dwCApplyT(M, t){
  const X = M[0] * t.x + M[2] * t.y + M[4], Y = M[1] * t.x + M[3] * t.y + M[5];
  const sy = Math.hypot(M[2], M[3]), ang = Math.atan2(M[1], M[0]) * 180 / Math.PI, det = M[0] * M[3] - M[1] * M[2];
  return Object.assign({}, t, {x:X, y:Y, h:t.h * sy, r:(det < 0 ? -t.r : t.r) + ang});
}
// v347: lettering that ends up upside down is turned to be read, about its own box: its
// top and bottom change over too (they did not, and the words of a block turned by 180°
// or mirrored top to bottom stood one text height from their place). mir: M mirrors.
function _dwCRead(t, mir){
  let r = (((t.r || 0) % 360) + 360) % 360, al = t.al, va = t.va;
  const tb = () => { va = va === "b" ? "t" : va === "t" ? "b" : va; };
  if(mir) tb();
  if(r > 90.5 && r <= 270.5){ r = (r + 180) % 360; al = al === "l" ? "r" : al === "r" ? "l" : al; tb(); }
  return Object.assign(t, {r, al, va});
}
// The lines of a paragraph turned like that, from the top down again.
function _dwCRows(X, n0){
  const n = X.length - n0; if(n < 2) return;
  const a = X[n0], b = X[X.length - 1], r = (a.r || 0) * Math.PI / 180;
  if((b.y - a.y) * Math.cos(r) - (b.x - a.x) * Math.sin(r) > 1e-9){ const S = X.slice(n0).map(t => t.s).reverse(); for(let i = 0; i < n; i++) X[n0 + i].s = S[i]; }
}
// A table is a block reference: AutoCAD keeps its lines and words in a block drawn
// from 0,0, and the table says where that stands (read again from what was kept, so
// drawings imported before v347 are right too).
function _dwCTabAt(e){
  if(e.et !== "ACAD_TABLE") return null;
  if(e._at) return e._at;
  const g = e.g || [], one = c => { const i = g.indexOf(c); return i < 0 ? 0 : parseFloat(e.v[i]) || 0; }, dx = one(11), dy = one(21);
  const at = {x:one(10), y:one(20), r:dx || dy ? Math.atan2(dy, dx) * 180 / Math.PI : 0};
  Object.defineProperty(e, "_at", {value:at, configurable:true});
  return at;
}

// The shapes one entity draws: polylines and texts, in world units. Parts of a
// block on layer 0 take the layer of the block reference (l left empty), and
// BYBLOCK colours take its colour.
const _dwCTessW = new WeakMap();
let _dwCHid = null;                                       // v350: parts of a block that are not drawn, as they stand as devices (81)
function dwCadTess(e, base, hid){
  let T = hid ? null : _dwCTessW.get(e);
  if(T) return T;
  const P = [], X = [];
  _dwCHid = hid ? {S:hid, at:String(e.id)} : null;
  _dwCTessInto(e, base, P, X, [1, 0, 0, 1, 0, 0], [], null, null);
  _dwCHid = null;
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for(const g of P){ const p = g.p; for(let i = 0; i < p.length; i += 2){ const x = p[i], y = p[i + 1]; if(x < x0) x0 = x; if(x > x1) x1 = x; if(y < y0) y0 = y; if(y > y1) y1 = y; } }
  for(const t of X){
    const w = t.h * 0.62 * Math.max(1, t.s.length);
    const r = (t.r || 0) * Math.PI / 180, ex = Math.cos(r) * w, ey = Math.sin(r) * w;
    [[t.x, t.y], [t.x + ex, t.y + ey], [t.x - ex, t.y - ey], [t.x, t.y + t.h], [t.x, t.y - t.h]].forEach(([x, y]) => { if(x < x0) x0 = x; if(x > x1) x1 = x; if(y < y0) y0 = y; if(y > y1) y1 = y; });
  }
  T = {P, X, bb:isFinite(x0) ? [x0, y0, x1, y1] : null};
  if(P.mk) T.mk = P.mk;                                                   // v350: what it covers
  if(!hid) _dwCTessW.set(e, T);
  return T;
}
function _dwCTessInto(e, base, P, X, M, stack, pl, pc){
  if(e.inv) return;
  // the layer and colour this part shows in
  const lay = pl != null && e.l === "0" ? pl : (pl != null ? e.l : null);
  const col = e.c === 0 ? pc : e.c != null ? e.c : (pl != null && e.l === "0" ? pc : null);
  const push = (pts, z, f) => { if(pts && pts.length >= 4){ const g = {p:M === null ? pts : _dwCApplyP(M, pts), z:z ? 1 : 0, l:lay, c:col}; if(f) g.f = f; P.push(g); } };
  const mir = !!M && M[0] * M[3] - M[1] * M[2] < 0;      // v347
  const pushT = t => { if(t && t.s && t.h > 0) X.push(Object.assign(_dwCRead(_dwCApplyT(M, t), mir), {l:lay, c:col})); };
  switch(e.t){
    case "L": push(e.p, 0); break;
    case "P": push(_dwCPline(e.v, e.b, e.z, base && base.pl), e.z); if((e.w || e.ww) && typeof _dwCxBand === "function") _dwCxBand(e, base, M, p => P.push({p, z:1, l:lay, c:col, f:1, w:1})); break;      // v350: as wide as in AutoCAD
    case "C": { const p = _dwCArc(e.x, e.y, e.r, 0, 360, [], base && base.pl); p.length -= 2; push(p, 1); break; }
    case "A": push(_dwCArc(e.x, e.y, e.r, e.a0, e.a1, [], base && base.pl), 0); break;
    case "E": { const q = _dwCEllipse(e); push(q.p, q.z); break; }
    case "S": push(_dwCSpline(e), (e.f & 1) === 1); break;
    case "T": pushT(_dwCText(e)); break;
    case "M": { if(e.bk) _dwCxBack(e, P, X, M, lay, col); const n0 = X.length; _dwCMtext(e).forEach(pushT); if(!e.cl) _dwCRows(X, n0); break; }
    case "AD": if(pl != null && (e.f & 3) === 2) pushT(_dwCText(e)); break;      // v350: a constant attribute shows its text
    case "O": {
      // v308: a point is a small cross of one fixed size on the sheet. Only its
      // centre follows the block it sits in; before, the cross was scaled with the
      // block too, so a camera symbol placed at 1000x drew crosses kilometres long.
      const s = Math.max(1e-6, (base && base._ptSz) || 0), q = M === null ? [e.x, e.y] : _dwCApplyP(M, [e.x, e.y]);
      if(s){ P.push({p:[q[0] - s, q[1], q[0] + s, q[1]], z:0, l:lay, c:col}); P.push({p:[q[0], q[1] - s, q[0], q[1] + s], z:0, l:lay, c:col}); }
      break;
    }
    case "D": { const p = e.p; push(e.k === "3DFACE" ? p : [p[0], p[1], p[2], p[3], p[6], p[7], p[4], p[5]], 1); break; }
    case "R": push(e.v, 0); if(e.ar && e.az > 0 && e.v.length >= 4){ const v = e.v, L = Math.hypot(v[2] - v[0], v[3] - v[1]); if(L > 2 * e.az){ const ux = (v[0] - v[2]) / L, uy = (v[1] - v[3]) / L, a = e.az; push([v[0], v[1], v[0] - a * ux - a / 6 * uy, v[1] - a * uy + a / 6 * ux, v[0] - a * ux + a / 6 * uy, v[1] - a * uy - a / 6 * ux], 1, 1); } } break;      // v350: its arrow
    case "I": {
      const B = base && base.blocks[e.n];
      if(B && stack.indexOf(e.n) < 0 && stack.length < 12){
        const nc = e.nc || 1, nr = e.nr || 1, lim = Math.min(nc * nr, 2500);
        const myL = lay == null ? e.l : lay, myC = e.c != null ? e.c : col;
        let n = 0;
        for(let rr = 0; rr < nr && n < lim; rr++) for(let cc = 0; cc < nc && n < lim; cc++, n++){
          const Mi = _dwCMul(M, _dwCInsM(e, B, cc, rr)), st = stack.concat([e.n]), at0 = _dwCHid ? _dwCHid.at : "";
          for(let k = 0; k < B.e.length; k++){
            if(_dwCHid){ const key = at0 + ">" + k + (n ? "#" + n : ""); if(_dwCHid.S.has(key)) continue; _dwCHid.at = key; }
            _dwCTessInto(B.e[k], base, P, X, Mi, st, myL, myC);
          }
          if(_dwCHid) _dwCHid.at = at0;
        }
      }
      (e.at || []).forEach(a => {
        if(a.inv) return;
        const t = _dwCText(a), al = a.l && a.l !== "0" ? a.l : lay;
        X.push(Object.assign(_dwCRead(_dwCApplyT(M, t), mir), {l:al, c:a.c != null ? a.c : col}));
      });
      break;
    }
    case "DM": if(typeof _dwDmTess === "function") _dwDmTess(e, base, push, pushT, P, X, M, stack, lay, col); break;
    case "H": if(typeof _dwHTess === "function") _dwHTess(e, push); break;
    case "X": {
      const B = e.bn && base && base.blocks[e.bn], Mx = e.mx ? _dwCMul(M, e.mx) : M;      // v350: moved or turned since it was read
      if(B && stack.indexOf(e.bn) < 0){
        const myL = lay == null ? e.l : lay, myC = e.c != null ? e.c : col, at = _dwCTabAt(e), Mt = at ? _dwCMul(Mx, _dwCInsM(at, B)) : Mx;      // v347
        for(const s of B.e) _dwCTessInto(s, base, P, X, Mt, stack.concat([e.bn]), myL, myC);
      } else if(e.it || DW_CX[e.et]) _dwCxTess(e, base, P, X, Mx, stack, pl, pc, lay, col);      // v350
      break;
    }
  }
}

// ── The background as it is drawn ────────────────────────────────────────────
// The same shape the plain background has (layers of polylines and texts,
// relative to its origin), so printing, exporting and snapping read it the
// same way; plus the entities, for picking and editing.
// v388: of a page of a PDF each shape also keeps how it was plotted: its own colour (tc), the width of its line on the paper (lw, in hundredths of
// a millimetre), how much it covers (op) and its place among all of them (n). What was drawn or coloured here since then has none of its own colour.
function _dwCPlot(q, e, c, L, n){
  const tc = c != null && c !== e.c ? null : e.tc != null ? e.tc : e.c == null && L.tc ? L.tc : null; if(tc !== null) q.tc = tc; q.n = n; if(e.op > 0) q.op = e.op; if(e.mu) q.mu = 1; return q;
}
function _dwCPlotT(q, e, t, L, n){ _dwCPlot(q, e, t.c, L, n); if(e.t === "T"){ if(!e.al && !e.va){ q.x += e.x - t.x; q.y += e.y - t.y; q.r = e.r || 0; q.al = "l"; q.va = "b"; } if(e.tw > 0) q.w = e.tw * q.h * q.s.length; if(e.pf) q.pf = e.pf; } }
function dwCadView(base, cad){
  const V = dwCadEnts(base, cad), lays = dwCadLayers(base, cad), o = base.o || [0, 0];
  const byK = new Map(), layers = [];
  lays.forEach(l => { const L = {n:l.n, k:l.k, c:l.c, tc:l.tc || 0, lock:l.lock, lt:l.lt, isNew:l.isNew, polys:[], texts:[], ents:0}; byK.set(l.k, L); layers.push(L); });
  const getL = k => { let L = byK.get(k); if(!L){ L = {n:k, k, c:7, lock:false, lt:"", polys:[], texts:[], ents:0}; byK.set(k, L); layers.push(L); } return L; };
  const byId = new Map();
  // a point's cross is a small share of the drawing
  if(base.ext && !base._ptSz) base._ptSz = Math.max(base.ext.maxX - base.ext.minX, base.ext.maxY - base.ext.minY) / 800;
  // v350: what lies under a wipeout or a text's mask is left out; objects that became devices are not drawn twice
  const HD = _dwCxHidden(cad), mk = _dwCxMasks(V.ents, base, HD);
  V.ents.forEach((e, n) => {
    byId.set(e.id, e);
    getL(e.l).ents++;
    if(HD && HD.has(String(e.id)) === true && !HD.get(String(e.id))) return;
    const T = _dwCxOf(e, base, HD, mk, n);
    for(const g of T.P){
      const L = getL(g.l || e.l), p = g.p, q = new Array(p.length);
      for(let i = 0; i < p.length; i += 2){ q[i] = p[i] - o[0]; q[i + 1] = p[i + 1] - o[1]; }
      const pg = {z:g.z, p:q, c:g.c, id:e.id}; if(g.f) pg.f = g.f; if(g.w) pg.w = 1; if(base.pl){ _dwCPlot(pg, e, g.c, L, n); if(e.lw > 0 && !g.f) pg.lw = e.lw; }
      L.polys.push(pg);
    }
    for(const t of T.X){ const L = getL(t.l || e.l), q = {x:t.x - o[0], y:t.y - o[1], h:t.h, r:t.r, al:t.al, va:t.va, s:t.s, c:t.c, id:e.id}; if(base.pl) _dwCPlotT(q, e, t, L, n); L.texts.push(q); }
  });
  return {kind:"dxf", o, ext:base.ext, layers, pl:base.pl || 0, cad:{base, ents:V.ents, src:V.src, byId, lays, bks:JSON.stringify((cad && cad.bk) || null), hd:HD, hk:_dwCxHk(cad), mk}};
}

// One view per base file and edit state, shared by the editor, printing and export.
function dwCadViewOf(base, d){
  const k = (d && d.cad && d.cad.k) || "";
  if(base._v && base._vk === k) return base._v;
  const v = dwCadView(base, d && d.cad);
  v.cad.k = k;
  base._v = v; base._vk = k;
  return v;
}
// After an edit, undo or redo the background is drawn again from the edits.
function dwCadSync(){
  const E = _dwE; if(!E || !E.bg || !E.bg.cad) return;
  const k = (E.d.cad && E.d.cad.k) || "";
  if(E.bg.cad.k === k) return;
  // v302: after an edit only the changed objects are worked out and drawn again
  const old = E.bg, base = old.cad.base;
  let r = null;
  if(typeof dwCadViewPatch === "function" && !(base._v && base._vk === k)){
    try{ r = dwCadViewPatch(old, base, E.d.cad); }catch(e){ r = null; }
    if(r){ r.v.cad.k = k; base._v = r.v; base._vk = k; }
  }
  E.bg = r ? r.v : dwCadViewOf(base, E.d);
  if(E.cs) E.cs = E.cs.filter(id => E.bg.cad.byId.has(id));
  if(r && typeof dwSpPatch === "function"){ try{ if(dwSpPatch(old, E.bg, r)) return; }catch(e){} }
  dwEdRenderBg();
}
function dwCadTouch(c){ c.k = Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
function dwCadNewId(){ return "n" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
const DW_CAD_BAKE = 120000;          // edits kept in the drawing before Save folds them into the file
const DW_CAD_MAXFILE = 20 * 1048576; // larger than this compressed, the import falls back to a plain background

// ── Drawing it on screen ─────────────────────────────────────────────────────
// One path per layer and colour; texts as AutoCAD places them.
function dwCadRenderBg(g, bg, d, o){
  if(typeof dwSpRender === "function") return dwSpRender(g, bg, d, o);   // v302: drawn in tiles
  const E = _dwE, gray = d.bgMode !== "color", parts = [], hs = [], hid = E.view.lay || {};
  bg.layers.forEach(L => { if(hid[L.n] !== false) L.texts.forEach(t => hs.push(t.h)); }); if(hs.length){ hs.sort((a, b) => a - b); E.bgTxtH = hs[Math.floor(hs.length / 2)]; }
  for(const L of bg.layers){
    if(hid[L.n] === false) continue;
    const lc = gray ? "#8D99A6" : dwAci(L.c), by = new Map(), fill = new Map();
    for(const g2 of L.polys){
      if(g2.f === 2) continue;            // a hatch's boundary: picked, not drawn
      const col = gray || g2.c == null ? lc : dwAci(g2.c === 0 ? 7 : g2.c);
      const tgt = g2.f === 1 ? fill : by;
      let a = tgt.get(col); if(!a){ a = []; tgt.set(col, a); }
      const p = g2.p;
      let s = "M" + _dwN(p[0]) + " " + _dwN(p[1]);
      for(let j = 2; j < p.length; j += 2) s += "L" + _dwN(p[j]) + " " + _dwN(p[j + 1]);
      if(g2.z) s += "Z";
      a.push(s);
    }
    const dim = L.lock ? ` opacity=".5"` : "";
    fill.forEach((a, col) => parts.push(`<path d="${a.join("")}" fill="${col}" fill-opacity=".55" fill-rule="evenodd" stroke="${col}" stroke-width="0.5" vector-effect="non-scaling-stroke"${dim}/>`));
    by.forEach((a, col) => parts.push(`<path d="${a.join("")}" fill="none" stroke="${col}" stroke-width="0.8" vector-effect="non-scaling-stroke" stroke-linejoin="round"${dim}/>`));
    if(L.texts.length){
      const tl = [];
      for(const t of L.texts){
        let r = t.r || 0, al = t.al;
        r = ((r % 360) + 360) % 360;
        if(r > 90.5 && r <= 270.5){ r -= 180; al = al === "l" ? "r" : al === "r" ? "l" : al; }
        tl.push([t.h, _dwTextSVG(t.s, t.x, t.y, t.h, r, al, t.va, gray ? "#6B7785" : (t.c != null ? dwAci(t.c === 0 ? 7 : t.c) : lc), false)]);
      }
      parts.push(_dwTxGroups(tl, dim));
    }
  }
  g.innerHTML = parts.join("");
  if(o && bg.o && (Math.abs(bg.o[0] - o[0]) > 1e-6 || Math.abs(bg.o[1] - o[1]) > 1e-6)) g.setAttribute("transform", `translate(${_dwN(bg.o[0] - o[0])} ${_dwN(bg.o[1] - o[1])})`);
  else g.removeAttribute("transform");
  dwEdApplyView();
}

// ── Finding what was tapped ──────────────────────────────────────────────────
// A coarse grid of each object's box; an object that spans much of the
// drawing is checked every time instead.
function _dwCGrid(V){
  const C = V.cad;
  if(C.grid) return C.grid;
  const items = [];
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for(const e of C.ents){
    if(C.hd && C.hd.has(String(e.id)) && !C.hd.get(String(e.id))) continue;      // v350: it shows as the device it became
    const bb = dwCadTess(e, C.base).bb;
    if(!bb) continue;
    items.push(e.id, bb);
    if(bb[0] < x0) x0 = bb[0]; if(bb[1] < y0) y0 = bb[1]; if(bb[2] > x1) x1 = bb[2]; if(bb[3] > y1) y1 = bb[3];
  }
  const cell = (Math.max(x1 - x0, y1 - y0) || 1) / 128, map = new Map(), big = [];
  for(let n = 0; n < items.length; n += 2){
    const id = items[n], bb = items[n + 1];
    const i0 = Math.floor((bb[0] - x0) / cell), i1 = Math.floor((bb[2] - x0) / cell), j0 = Math.floor((bb[1] - y0) / cell), j1 = Math.floor((bb[3] - y0) / cell);
    if((i1 - i0 + 1) * (j1 - j0 + 1) > 256){ big.push(id); continue; }
    for(let i = i0; i <= i1; i++) for(let j = j0; j <= j1; j++){ const key = i * 4096 + j; let a = map.get(key); if(!a){ a = []; map.set(key, a); } a.push(id); }
  }
  C.grid = {x0, y0, cell, map, big};
  return C.grid;
}
// Layers whose objects can be picked: shown and not locked.
function _dwCLayOK(V){
  const E = _dwE, hid = E.view.lay || {}, ok = new Map();
  V.cad.lays.forEach(l => ok.set(l.k, hid[l.n] !== false && !l.lock));
  return k => ok.get(k) !== false;
}
function _dwCTextBox(t){
  const W = t.h * 0.62 * Math.max(1, t.s.length), h = t.h;
  const xs = t.al === "c" ? [-W / 2, W / 2] : t.al === "r" ? [-W, 0] : [0, W];
  const ys = t.va === "m" ? [-0.6 * h, 0.6 * h] : t.va === "t" ? [-1.2 * h, 0] : [-0.25 * h, 1.05 * h];
  return {xs, ys};
}
function _dwCTextDist(t, x, y){
  const r = -(t.r || 0) * Math.PI / 180, dx = x - t.x, dy = y - t.y;
  const lx = dx * Math.cos(r) - dy * Math.sin(r), ly = dx * Math.sin(r) + dy * Math.cos(r), B = _dwCTextBox(t);
  const ox = lx < B.xs[0] ? B.xs[0] - lx : lx > B.xs[1] ? lx - B.xs[1] : 0, oy = ly < B.ys[0] ? B.ys[0] - ly : ly > B.ys[1] ? ly - B.ys[1] : 0;
  return Math.hypot(ox, oy);
}
function _dwCDist(T, x, y){
  let best = Infinity;
  for(const g of T.P){
    const p = g.p, n = p.length;
    for(let i = 2; i < n; i += 2){ const dd = _dwSegDist(x, y, p[i - 2], p[i - 1], p[i], p[i + 1]); if(dd < best) best = dd; }
    if(g.z && n >= 6){ const dd = _dwSegDist(x, y, p[n - 2], p[n - 1], p[0], p[1]); if(dd < best) best = dd; }
  }
  for(const t of T.X){ const dd = _dwCTextDist(t, x, y); if(dd < best) best = dd; }
  return best;
}
// w is a point in drawing (world) coordinates.
function dwCadHit(w, tolPx){
  const E = _dwE, V = E.bg;
  if(!V || !V.cad) return null;
  const C = V.cad, G = _dwCGrid(V), tol = (tolPx || 14) / E.s, ok = _dwCLayOK(V);
  const ids = new Set(G.big);
  const i0 = Math.floor((w[0] - tol - G.x0) / G.cell), i1 = Math.floor((w[0] + tol - G.x0) / G.cell);
  const j0 = Math.floor((w[1] - tol - G.y0) / G.cell), j1 = Math.floor((w[1] + tol - G.y0) / G.cell);
  for(let i = i0; i <= i1; i++) for(let j = j0; j <= j1; j++){ const a = G.map.get(i * 4096 + j); if(a) a.forEach(id => ids.add(id)); }
  let best = null, bd = Infinity;
  for(const id of ids){
    const e = C.byId.get(id);
    if(!e || !ok(e.l)) continue;
    const T = dwCadTess(e, C.base), bb = T.bb;
    if(!bb || w[0] < bb[0] - tol || w[0] > bb[2] + tol || w[1] < bb[1] - tol || w[1] > bb[3] + tol) continue;
    let dd = _dwCDist(T, w[0], w[1]);
    if(e.t === "H" && dd > tol * 0.95 && typeof dwHatchInside === "function" && dwHatchInside(e, w[0], w[1])) dd = tol * 0.95;
    if(dd <= tol && dd <= bd){ bd = dd; best = id; }
  }
  return best;
}
// Window (dragged left to right): what lies wholly inside. Crossing (right to
// left): whatever it touches.
function dwCadBoxPick(a, b, crossing){
  const E = _dwE, V = E.bg;
  if(!V || !V.cad) return [];
  const C = V.cad, ok = _dwCLayOK(V), x0 = Math.min(a[0], b[0]), x1 = Math.max(a[0], b[0]), y0 = Math.min(a[1], b[1]), y1 = Math.max(a[1], b[1]);
  const out = [];
  for(const e of C.ents){
    if(!ok(e.l)) continue;
    const T = dwCadTess(e, C.base), bb = T.bb;
    if(!bb) continue;
    if(bb[0] >= x0 && bb[2] <= x1 && bb[1] >= y0 && bb[3] <= y1){ out.push(e.id); continue; }
    if(!crossing || bb[2] < x0 || bb[0] > x1 || bb[3] < y0 || bb[1] > y1) continue;
    let hit = false;
    for(const g of T.P){
      const p = g.p;
      for(let i = 0; i < p.length && !hit; i += 2) if(p[i] >= x0 && p[i] <= x1 && p[i + 1] >= y0 && p[i + 1] <= y1) hit = true;
      for(let i = 2; i < p.length && !hit; i += 2) hit = _dwCSegBox(p[i - 2], p[i - 1], p[i], p[i + 1], x0, y0, x1, y1);
      if(hit) break;
    }
    if(!hit) for(const t of T.X) if(t.x >= x0 && t.x <= x1 && t.y >= y0 && t.y <= y1){ hit = true; break; }
    if(hit) out.push(e.id);
  }
  return out;
}
function _dwCSegBox(ax, ay, bx, by, x0, y0, x1, y1){
  // Liang–Barsky: does the segment reach into the box?
  let t0 = 0, t1 = 1;
  const dx = bx - ax, dy = by - ay, P = [-dx, dx, -dy, dy], Q = [ax - x0, x1 - ax, ay - y0, y1 - ay];
  for(let i = 0; i < 4; i++){
    if(P[i] === 0){ if(Q[i] < 0) return false; continue; }
    const r = Q[i] / P[i];
    if(P[i] < 0){ if(r > t1) return false; if(r > t0) t0 = r; }
    else { if(r < t0) return false; if(r < t1) t1 = r; }
  }
  return true;
}

// ── Changing objects ─────────────────────────────────────────────────────────
// 2D affine matrices as in _dwCMul.
function _dwCMT(dx, dy){ return [1, 0, 0, 1, dx, dy]; }
function _dwCMR(cx, cy, deg){ const a = deg * Math.PI / 180, c = Math.cos(a), s = Math.sin(a); return [c, s, -s, c, cx - c * cx + s * cy, cy - s * cx - c * cy]; }
function _dwCMS(cx, cy, k){ return [k, 0, 0, k, cx - k * cx, cy - k * cy]; }
function _dwCAng(a){ a = a % 360; return a < 0 ? a + 360 : a; }
// The object moved, turned or scaled as a whole (a new object, same id).
// Dimensions, hatches and tables (kept as read) do not move yet: null.
function dwCadXform(e, M){
  const n = JSON.parse(JSON.stringify(e));
  if(e.t === "X"){ n.mx = e.mx ? _dwCMul(M, e.mx) : M.slice(); return n; }      // v350: a multileader, a table and the like keep their codes and go with it
  if(e.t === "DM" || e.t === "H") return typeof dwCadObjXform === "function" ? dwCadObjXform(n, M) : null;
  const s = Math.hypot(M[0], M[1]), rot = Math.atan2(M[1], M[0]) * 180 / Math.PI;
  const P = (x, y) => [M[0] * x + M[2] * y + M[4], M[1] * x + M[3] * y + M[5]];
  const pts = a => { for(let i = 0; i + 1 < a.length; i += 2){ const q = P(a[i], a[i + 1]); a[i] = q[0]; a[i + 1] = q[1]; } };
  const txt = o => {
    const q = P(o.x, o.y); o.x = q[0]; o.y = q[1];
    if(o.ax != null){ const q2 = P(o.ax, o.ay); o.ax = q2[0]; o.ay = q2[1]; }
    o.h *= s; o.r = _dwCAng((o.r || 0) + rot);
  };
  switch(n.t){
    case "L": pts(n.p); break;
    case "P": pts(n.v); if(n.w) n.w *= s; if(n.ww) n.ww = n.ww.map(x => x * s); break;
    case "C": { const q = P(n.x, n.y); n.x = q[0]; n.y = q[1]; n.r *= s; break; }
    case "A": { const q = P(n.x, n.y); n.x = q[0]; n.y = q[1]; n.r *= s; n.a0 = _dwCAng(n.a0 + rot); n.a1 = _dwCAng(n.a1 + rot); break; }
    case "E": { const q = P(n.x, n.y); n.x = q[0]; n.y = q[1]; const mx = M[0] * n.mx + M[2] * n.my, my = M[1] * n.mx + M[3] * n.my; n.mx = mx; n.my = my; break; }
    case "S": pts(n.cp); if(n.fp) pts(n.fp); break;
    case "T": case "AD": txt(n); break;
    case "M": { const q = P(n.x, n.y); n.x = q[0]; n.y = q[1]; n.h *= s; if(n.wd) n.wd *= s; n.r = _dwCAng((n.r || 0) + rot); break; }
    case "I": {
      const q = P(n.x, n.y); n.x = q[0]; n.y = q[1];
      n.r = _dwCAng((n.r || 0) + rot); n.sx = (n.sx == null ? 1 : n.sx) * s; n.sy = (n.sy == null ? 1 : n.sy) * s;
      if(n.cs) n.cs *= s; if(n.rs) n.rs *= s;
      (n.at || []).forEach(txt);
      break;
    }
    case "O": { const q = P(n.x, n.y); n.x = q[0]; n.y = q[1]; break; }
    case "D": pts(n.p); break;
    case "R": pts(n.v); break;
    default: return null;
  }
  return n;
}
// The object as it stands now: an edit made since the view was last built counts.
function _dwCCur(c, C, id){
  if(c.mod[id]) return c.mod[id];
  if(C.src.get(id) !== "b"){ const x = c.add.find(y => y.id === id); if(x) return x; }
  return C.byId.get(id);
}
function _dwCPut(c, C, n){
  const i = C.src.get(n.id) === "b" ? -1 : c.add.findIndex(x => x.id === n.id);
  if(i >= 0) c.add[i] = n; else c.mod[n.id] = n;
}
// Move, turn or scale (copy: as new objects). Returns the ids that changed.
function dwCadApply(ids, M, copy){
  const E = _dwE, C = E.bg.cad, c = dwCadOf(E.d), out = [];
  let kept = 0;
  for(const id of ids){
    const e = _dwCCur(c, C, id); if(!e) continue;
    const n = dwCadXform(e, M);
    if(!n){ kept++; continue; }
    if(copy){ n.id = dwCadNewId(); c.add.push(n); }
    else _dwCPut(c, C, n);
    out.push(n.id);
  }
  dwCadTouch(c);
  return {ids:out, kept};
}
function dwCadEraseIds(ids){
  const E = _dwE, C = E.bg.cad, c = dwCadOf(E.d), del = new Set(c.del), gone = new Set(ids);
  ids.forEach(id => { if(C.src.get(id) === "a") return; del.add(id); delete c.mod[id]; });
  c.add = c.add.filter(x => !gone.has(x.id));
  c.del = [...del];
  dwCadTouch(c);
}
// Change one property of each selected object (layer, colour, text …).
function dwCadEach(ids, fn){
  const E = _dwE, C = E.bg.cad, c = dwCadOf(E.d);
  let n = 0;
  ids.forEach(id => { const e = _dwCCur(c, C, id); if(!e) return; const x = JSON.parse(JSON.stringify(e)); if(fn(x) !== false){ _dwCPut(c, C, x); n++; } });
  dwCadTouch(c);
  return n;
}

// ════════════════════════════════════════════════════════════════════════════
//  THE CAD TOOL BAR
//  Same pattern as Build: the editor asks these hooks when E.tb === "cad".
//  E.cs  — the ids picked (in order)
//  E.ct  — the command under way: {k, stage, base, hover, M, …}
// ════════════════════════════════════════════════════════════════════════════
const DW_CMODES = new Set(["cselect", "cmove", "ccopy", "crot", "cscale"]);
const _DWC_KIND = {L:"Line", P:"Polyline", C:"Circle", A:"Arc", E:"Ellipse", S:"Spline", T:"Text", M:"Multiline text", I:"Block",
  AD:"Attribute definition", O:"Point", D:"Solid", R:"Leader", DM:"Dimension", H:"Hatch"};
function _dwCKind(e){
  if(e.t === "X") return e.et === "ACAD_TABLE" ? "Table" : e.et.charAt(0) + e.et.slice(1).toLowerCase();
  if(e.t === "D") return e.k === "3DFACE" ? "3D face" : e.k === "TRACE" ? "Trace" : "Solid";
  return _DWC_KIND[e.t] || e.t;
}
function dwCadReady(){ const E = _dwE; return !!(E && E.bg && E.bg.cad); }
function dwCadSwitchHTML(){
  const E = _dwE;
  if(!E || !E.canEdit || !E.d.bg || E.d.bg.kind !== "dxf") return "";
  return `<button type="button" class="dw-tb sw" onclick="dwCadSwitch()" title="Edit the AutoCAD drawing: pick, move, copy, turn, layers"><span>✎</span><b>CAD</b></button>`;
}
function dwCadToolsHTML(){
  const E = _dwE, n = (E.cs || []).length;
  // v300: the drawing and shape tools join the bar; the rest wait under More
  const tools = typeof dwCadMore === "function";
  const T = tools ? [["cselect", "Select", "csel"], ["cline", "Line", "line"], ["cmove", "Move", "move"], ["ccopy", "Copy", "copy"], ["ctrim", "Trim", "trim"], ["coff", "Offset", "offset"]]
    : [["cselect", "Select", "csel"], ["cmove", "Move", "move"], ["ccopy", "Copy", "copy"], ["crot", "Rotate", "turn"], ["cscale", "Scale", "scale"]];
  const inMore = tools && ["crot", "cscale", "cmir", "carr", "cext", "cfil", "ccha", "ccirc"].includes(E.mode);
  return `<button type="button" class="dw-tb sw" onclick="dwCadSwitch()" title="Back to the ELV design"><span>${dwAIcon("elv")}</span><b>ELV</b></button>` +
    T.map(([m, lb, ic]) => `<button type="button" class="dw-tb${E.mode === m ? " on" : ""}" onclick="dwSetMode('${m}')"><span>${dwAIcon(ic)}</span><b>${lb}</b></button>`).join("") +
    (tools ? `<button type="button" class="dw-tb${inMore ? " on" : ""}" onclick="dwCadMore()"><span>${dwAIcon("more")}</span><b>${inMore ? _dwEsc({crot:"Rotate", cscale:"Scale", cmir:"Mirror", carr:"Array", cext:"Extend", cfil:"Fillet", ccha:"Chamfer", ccirc:"Circle"}[E.mode]) : "More"}</b></button>`
      : `<button type="button" class="dw-tb" onclick="dwCadEraseSel()"${n ? "" : " disabled"}><span>${dwAIcon("erase")}</span><b>Erase</b></button>`) +
    `<button type="button" class="dw-tb" onclick="dwCadLayersOpen()"><span>${dwAIcon("layers")}</span><b>Layers</b></button>`;
}
window.dwCadSwitch = async function(){
  const E = _dwE; if(!E || !E.canEdit) return;
  if(E.tb === "cad"){
    E.tb = E.view.tb = "elv"; E.cs = []; E.ct = null; E.cbox = false; E.mode = "select";
    dwEdKeepView(); dwEdTools(); dwEdRenderSel(); dwEdRenderTmp(); dwEdModeHint(); dwEdPanel();
    return;
  }
  if(!E.d.bg || E.d.bg.kind !== "dxf") return toast("Import an AutoCAD drawing (DXF) as the background first");
  if(!E.bg){ return toast(E.bgErr ? "⚠ The background did not load: " + E.bgErr : "The background is still loading — try again in a moment"); }
  if(!E.bg.cad){
    const ok = await uiConfirm("Edit the AutoCAD background\n\nThis background was imported before v299, as outlines only. Make it editable here?\n\nEach outline becomes a polyline and each text a text, on the same layers. Arcs, blocks and dimensions of the original file are not recovered: to get those, import the DXF again (Settings › Replace the background).", {okText:"Make editable", title:"Edit the AutoCAD background", danger:false});
    if(!ok || !await dwCadFromV1()) return;
  }
  E.tb = E.view.tb = "cad"; E.tmp = null; E.sel = null; E.mode = "cselect"; E.cs = []; E.ct = null; E.cbox = false;
  dwEdKeepView(); dwEdTools(); dwEdRenderSel(); dwEdRenderTmp(); dwEdModeHint(); dwEdPanel();
};
// A new mode starts its command afresh; a command with nothing picked asks for a pick first.
function dwCadOnMode(m){
  const E = _dwE; if(!E) return;
  if(typeof dwCadKOnMode === "function") dwCadKOnMode(m);   // v300 tools keep their own state
  if(typeof dwCadOOnMode === "function") dwCadOOnMode(m);   // v301 dimension, hatch and block tools
  if((typeof DW_KMODES !== "undefined" && DW_KMODES.has(m)) || (typeof DW_OMODES !== "undefined" && DW_OMODES.has(m))){ E.ct = null; E.cbox = false; return; }
  if(!DW_CMODES.has(m)){ E.ct = null; E.cbox = false; return; }
  E.ct = m === "cselect" ? null : {k:m, stage:(E.cs || []).length ? "base" : "pick"};
  if(m !== "cselect") E.cbox = false;
}
function _dwCSnap(w){
  if(typeof dwCadSnapP === "function"){ try{ const s = dwCadSnapP(w, 14, _dwE && _dwE.ct && _dwE.ct.base); if(s && s.k !== "Nea") return {p:s.p, k:s.k}; }catch(e){} }
  if(typeof dwASnap === "function"){ try{ const s = dwASnap(w, {px:14, bg:false}); if(s) return {p:s.p, k:s.k}; }catch(e){} }      // v347: bg:false: the drawing's own points are found above; a list of all of them was made anew after every edit
  return {p:w, k:""};
}
function _dwCSelBox(){
  const E = _dwE, C = E.bg.cad;
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  (E.cs || []).forEach(id => { const e = C.byId.get(id); const bb = e && dwCadTess(e, C.base).bb; if(bb){ x0 = Math.min(x0, bb[0]); y0 = Math.min(y0, bb[1]); x1 = Math.max(x1, bb[2]); y1 = Math.max(y1, bb[3]); } });
  return isFinite(x0) ? [x0, y0, x1, y1] : null;
}
function _dwCCentre(){ const b = _dwCSelBox(); return b ? [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2] : [0, 0]; }
// The matrix the command would apply with the pointer at w.
function _dwCPreview(ct, w){
  if(!ct || !ct.base || !w) return null;
  const b = ct.base;
  if(ct.k === "cmove" || ct.k === "ccopy") return _dwCMT(w[0] - b[0], w[1] - b[1]);
  if(ct.k === "crot"){ const a = Math.atan2(w[1] - b[1], w[0] - b[0]) * 180 / Math.PI; return _dwCMR(b[0], b[1], ct.fine ? a : Math.round(a / 15) * 15); }
  return null;
}

// ── Pointer hooks ──
function dwCadDown(g, p, w){
  const E = _dwE; if(!dwCadReady()) return;
  if(E.mode !== "cselect") return;
  if(E.cbox){ g.k = "cbox"; return; }
  const id = dwCadHit(w, g.mouse ? 10 : 14);
  if(id && ((E.cs || []).includes(id) || g.mouse)){ g.k = "cdrag"; g.cid = id; }
}
function dwCadDragStart(g){
  const E = _dwE;
  if(!(E.cs || []).includes(g.cid)){ E.cs = [g.cid]; dwEdRenderSel(); }
  const s = _dwCSnap(g.w);
  E.ct = {k:"drag", base:g.w, snapK:s.k};
}
function dwCadDragTo(g, w){
  const E = _dwE; if(!E.ct) return;
  E.ct.hover = w; E.ct.M = _dwCMT(w[0] - g.w[0], w[1] - g.w[1]);
  dwEdRenderTmp();
}
function dwCadDragEnd(g){
  const E = _dwE, M = E.ct && E.ct.M;
  E.ct = null;
  if(M && (M[4] || M[5])){ const r = dwCadApply(E.cs, M, false); _dwCKeptHint(r.kept); }
  dwEdRenderTmp();
}
function dwCadBoxTo(g, w){ const E = _dwE; E.ct = {k:"box", a:g.w, b:w}; dwEdRenderTmp(); }
function dwCadBoxEnd(g){
  const E = _dwE, ct = E.ct;
  E.ct = null;
  if(ct && ct.k === "box"){
    const ids = dwCadBoxPick(ct.a, ct.b, ct.b[0] < ct.a[0]), have = new Set(E.cs || []);
    ids.forEach(id => have.add(id));
    E.cs = [...have];
  }
  dwEdRenderTmp(); dwEdRenderSel(); dwEdPanel(); dwEdModeHint(); dwEdTools();
}
function dwCadWantsHover(){ const E = _dwE; return !!(E && E.tb === "cad" && ((E.ct && E.ct.base) || (typeof dwCadKWantsHover === "function" && dwCadKWantsHover()) || (typeof dwCadOWantsHover === "function" && dwCadOWantsHover()))); }
function dwCadHover(w){ const E = _dwE; if(typeof dwCadKWantsHover === "function" && dwCadKWantsHover()) return dwCadKHover(w); if(typeof dwCadOWantsHover === "function" && dwCadOWantsHover()) return dwCadOHover(w); if(!E.ct) return; const s = _dwCSnap(w); E.ct.hover = s.p; E.ct.snapK = s.k; E.ct.M = _dwCPreview(E.ct, s.p); dwEdRenderTmp(); }
function _dwCKeptHint(kept){
  if(kept) dwEdHint(`<span>${kept} table or similar object${kept === 1 ? "" : "s"} kept as AutoCAD wrote ${kept === 1 ? "it stayed where it was" : "them stayed where they were"} — explode ${kept === 1 ? "it" : "them"} first to move ${kept === 1 ? "it" : "them"}</span>`, 4500);
}
// A tap: pick objects, or the next point of the command.
function dwCadTap(g, dbl){
  const E = _dwE;
  if(!dwCadReady()) return true;
  if(typeof dwCadKTap === "function" && dwCadKTap(g, dbl)) return true;   // v300
  if(typeof dwCadOTap === "function" && dwCadOTap(g, dbl)) return true;   // v301
  const ct = E.ct, w = g.w;
  const pick = () => {
    const id = dwCadHit(w, g.mouse ? 10 : 14);
    if(!id){ if(E.mode === "cselect") E.cs = []; }
    else if((E.cs || []).includes(id)) E.cs = E.cs.filter(x => x !== id);
    else E.cs = (E.cs || []).concat([id]);
    if(dbl && id){
      const e = E.bg.cad.byId.get(id);
      if(e && (e.t === "T" || e.t === "M")){ E.cs = [id]; dwEdRenderSel(); dwEdPanel(); dwCadEditText(); return; }
    }
    dwEdRenderSel(); dwEdPanel(); dwEdModeHint(); dwEdTools();
  };
  if(E.mode === "cselect" || !ct || ct.stage === "pick") return pick(), true;
  const s = _dwCSnap(w);
  if(ct.stage === "base"){
    ct.base = s.p; ct.stage = ct.k === "cscale" ? "factor" : "to";
    dwEdRenderTmp(); dwEdModeHint();
    return true;
  }
  if(ct.stage === "to"){
    const M = _dwCPreview(ct, s.p);
    if(!M) return true;
    dwEdBegin();
    const r = dwCadApply(E.cs, M, ct.k === "ccopy");
    dwEdChanged(); dwEdPanel();
    _dwCKeptHint(r.kept);
    if(ct.k === "ccopy"){ ct.n = (ct.n || 0) + r.ids.length; ct.hover = null; ct.M = null; dwEdRenderTmp(); if(!r.kept) dwEdModeHint(); }
    else { E.ct = null; E.mode = "cselect"; dwEdTools(); dwEdPanel(); dwEdRenderTmp(); if(!r.kept) dwEdModeHint(); }
    return true;
  }
  return true;
}
// Typed values from the hint bar: a distance, an angle, a factor.
function _dwCNum(id){ const el = document.getElementById(id); const v = el ? parseFloat(String(el.value).replace(",", ".")) : NaN; return isFinite(v) ? v : null; }
function _dwCUnit(){ const u = dwUpm(_dwE.d); return u ? {k:u, lb:"m"} : {k:1, lb:_dwE.d.units || "units"}; }
window.dwCadTyped = function(){
  const E = _dwE; if(!E || !dwCadReady() || !(E.cs || []).length) return;
  const ct = E.ct || {k:"cmove"}, U = _dwCUnit();
  let M = null;
  if(ct.k === "cmove" || ct.k === "ccopy"){
    const dx = _dwCNum("dwCdx"), dy = _dwCNum("dwCdy");
    if(dx === null && dy === null) return toast("Type how far to move");
    M = _dwCMT((dx || 0) * U.k, (dy || 0) * U.k);
  } else if(ct.k === "crot"){
    const a = _dwCNum("dwCang"); if(a === null) return toast("Type the angle in degrees (anticlockwise)");
    const b = ct.base || _dwCCentre(); M = _dwCMR(b[0], b[1], a);
  } else if(ct.k === "cscale"){
    const f = _dwCNum("dwCfac"); if(!(f > 0)) return toast("Type a factor above 0 (2 doubles, 0.5 halves)");
    const b = ct.base || _dwCCentre(); M = _dwCMS(b[0], b[1], f);
  }
  if(!M) return;
  dwEdBegin();
  const r = dwCadApply(E.cs, M, ct.k === "ccopy");
  dwEdChanged(); dwEdPanel();
  _dwCKeptHint(r.kept);
  if(ct.k !== "ccopy"){ E.ct = null; E.mode = "cselect"; dwEdTools(); dwEdPanel(); }
  dwEdRenderTmp(); if(!r.kept) dwEdModeHint();
};
window.dwCadNext = function(){ const E = _dwE; if(!E || !E.ct) return; if(!(E.cs || []).length) return toast("Pick at least one object first"); E.ct.stage = "base"; dwEdModeHint(); };
window.dwCadCentre = function(){ const E = _dwE; if(!E || !E.ct) return; E.ct.base = _dwCCentre(); E.ct.stage = E.ct.k === "cscale" ? "factor" : "to"; dwEdRenderTmp(); dwEdModeHint(); };
window.dwCadBoxToggle = function(){ const E = _dwE; if(!E) return; E.cbox = !E.cbox; dwEdModeHint(); };
window.dwCadClear = function(){ const E = _dwE; if(!E) return; E.cs = []; E.ct = E.mode === "cselect" ? null : {k:E.mode, stage:"pick"}; dwEdRenderSel(); dwEdRenderTmp(); dwEdPanel(); dwEdModeHint(); dwEdTools(); };
window.dwCadSelectAll = function(layerKey){
  const E = _dwE; if(!E || !dwCadReady()) return;
  const C = E.bg.cad, ok = _dwCLayOK(E.bg);
  E.cs = C.ents.filter(e => ok(e.l) && (layerKey == null || e.l === layerKey) && !(C.hd && C.hd.has(String(e.id)) && !C.hd.get(String(e.id)))).map(e => e.id);
  if(E.tb !== "cad"){ E.tb = E.view.tb = "cad"; dwEdKeepView(); }
  E.mode = "cselect"; E.ct = null;
  dwEdTools(); dwEdRenderSel(); dwEdRenderTmp(); dwEdPanel(); dwEdModeHint();
};
window.dwCadEraseSel = function(){
  const E = _dwE; if(!E || !dwCadReady() || !(E.cs || []).length) return;
  const n = E.cs.length;
  dwEdBegin();
  dwCadEraseIds(E.cs);
  E.cs = []; E.ct = E.mode === "cselect" ? null : {k:E.mode, stage:"pick"};
  dwEdChanged(); dwEdPanel(); dwEdTools();
  dwEdHint(`<span>${n} object${n === 1 ? "" : "s"} erased — Undo brings ${n === 1 ? "it" : "them"} back</span>`, 3000);
};
function dwCadKey(ev, mod){
  const E = _dwE;
  if(E.tb !== "cad") return false;
  if(typeof dwCadKKey === "function" && dwCadKKey(ev)) { ev.preventDefault(); return true; }   // v300
  if(typeof dwCadOKey === "function" && dwCadOKey(ev)) { ev.preventDefault(); return true; }   // v301
  if(mod && ev.key.toLowerCase() === "a"){ ev.preventDefault(); dwCadSelectAll(); return true; }
  if((ev.key === "Delete" || ev.key === "Backspace") && (E.cs || []).length){ ev.preventDefault(); dwCadEraseSel(); return true; }
  if(ev.key === "Escape"){
    if(document.getElementById("dwSheet")) return false;
    if(E.ct && E.ct.k !== "drag"){ E.ct = null; E.mode = "cselect"; dwEdTools(); dwEdPanel(); dwEdRenderTmp(); dwEdModeHint(); return true; }
    if((E.cs || []).length){ dwCadClear(); return true; }
  }
  if(ev.key === "Enter" && E.ct && E.ct.stage === "pick"){ ev.preventDefault(); dwCadNext(); return true; }
  return false;
}

// ── What the screen shows of a command ──
function dwCadModeHint(){
  const E = _dwE, n = (E.cs || []).length, ct = E.ct, U = dwCadReady() ? _dwCUnit() : {lb:""};
  const btn = (lb, fn, cls) => `<button type="button"${cls ? ` class="${cls}"` : ""} onclick="${fn}">${lb}</button>`;
  const inp = (id, ph, lb) => `<label class="dw-num">${lb}<input id="${id}" type="text" inputmode="decimal" placeholder="${ph}" onkeydown="if(event.key==='Enter')dwCadTyped()"></label>`;
  if(!dwCadReady()){ dwEdHint(E.bgErr ? `<span>⚠ The background did not load: ${_dwEsc(E.bgErr)}</span>` : `<span>Loading the ${E.d.bg && E.d.bg.pdf ? "plan" : "AutoCAD drawing"}…</span>`); return; }
  if(typeof dwCadKHint === "function" && dwCadKHint()) return;   // v300
  if(typeof dwCadOHint === "function" && dwCadOHint()) return;   // v301
  const picked = n ? `<span><b>${n}</b> picked</span>` : "";
  if(E.mode === "cselect"){
    dwEdHint(`${picked || `<span>${E.cbox ? "Drag across an area: left to right takes what is inside, right to left what it touches" : "Tap objects to pick them · double-tap a text to change it"}</span>`}
      ${btn(E.cbox ? "▭ Area: on" : "▭ Area", "dwCadBoxToggle()", E.cbox ? "pri" : "")}${n ? btn("Clear", "dwCadClear()") : btn("All", "dwCadSelectAll()")}`);
    return;
  }
  const name = {cmove:"Move", ccopy:"Copy", crot:"Rotate", cscale:"Scale"}[E.mode];
  if(!ct || ct.stage === "pick"){
    dwEdHint(`<span><b>${name}:</b> ${n ? n + " picked — tap more, or Next" : "tap the objects to " + name.toLowerCase()}</span>${n ? btn("Next", "dwCadNext()", "pri") : ""}${btn("Cancel", "dwSetMode('cselect')")}`);
    return;
  }
  if(ct.stage === "base"){
    dwEdHint(`<span><b>${name}:</b> tap the ${E.mode === "crot" ? "point to turn about" : "base point"}</span>${E.mode === "crot" || E.mode === "cscale" ? btn("Centre", "dwCadCentre()") : ""}
      ${E.mode === "cmove" || E.mode === "ccopy" ? inp("dwCdx", "0", "X") + inp("dwCdy", "0", "Y") + `<span style="flex:0 0 auto;min-width:0">${_dwEsc(U.lb)}</span>` + btn("Apply", "dwCadTyped()") : ""}
      ${E.mode === "crot" ? inp("dwCang", "90", "°") + btn("Apply", "dwCadTyped()") : ""}${E.mode === "cscale" ? inp("dwCfac", "2", "×") + btn("Apply", "dwCadTyped()") : ""}
      ${btn("Cancel", "dwSetMode('cselect')")}`);
    return;
  }
  if(ct.stage === "to"){
    dwEdHint(`<span><b>${name}:</b> ${E.mode === "crot" ? "tap the new direction (steps of 15°)" : E.mode === "ccopy" ? `tap each place for a copy${ct.n ? ` · ${ct.n} made` : ""}` : "tap where it goes"}</span>
      ${E.mode === "crot" ? inp("dwCang", "90", "°") : inp("dwCdx", "0", "X") + inp("dwCdy", "0", "Y") + `<span style="flex:0 0 auto;min-width:0">${_dwEsc(U.lb)}</span>`}${btn("Apply", "dwCadTyped()")}
      ${btn(E.mode === "ccopy" && ct.n ? "Done" : "Cancel", "dwSetMode('cselect')", E.mode === "ccopy" && ct.n ? "pri" : "")}`);
    return;
  }
  if(ct.stage === "factor") dwEdHint(`<span><b>Scale:</b> how many times bigger?</span>${inp("dwCfac", "2", "×")}${btn("Apply", "dwCadTyped()", "pri")}${btn("Cancel", "dwSetMode('cselect')")}`);
}
function _dwCPathOf(T, M, o){
  let dd = "";
  for(const g of T.P){
    const p = M ? _dwCApplyP(M, g.p) : g.p;
    dd += "M" + _dwN(p[0] - o[0]) + " " + _dwN(p[1] - o[1]);
    for(let i = 2; i < p.length; i += 2) dd += "L" + _dwN(p[i] - o[0]) + " " + _dwN(p[i + 1] - o[1]);
    if(g.z) dd += "Z";
  }
  return dd;
}
function _dwCTextRect(t, o){
  const B = _dwCTextBox(t);
  return `<rect x="${_dwN(t.x - o[0] + B.xs[0])}" y="${_dwN(t.y - o[1] + B.ys[0])}" width="${_dwN(B.xs[1] - B.xs[0])}" height="${_dwN(B.ys[1] - B.ys[0])}" transform="rotate(${_dwN(t.r || 0)} ${_dwN(t.x - o[0])} ${_dwN(t.y - o[1])})" fill="none"/>`;
}
// Picked objects stand out in gold.
function dwCadSelSVG(){
  const E = _dwE;
  if(!dwCadReady() || !(E.cs || []).length) return "";
  const C = E.bg.cad, o = dwOrigin(E.d);
  let dd = "", n = 0;
  const rects = [];
  for(const id of E.cs){
    const e = C.byId.get(id); if(!e) continue;
    const T = dwCadTess(e, C.base);
    if(n < 4000){ dd += _dwCPathOf(T, null, o); n += T.P.length; }
    if(rects.length < 400) T.X.forEach(t => rects.push(_dwCTextRect(t, o)));
  }
  return `<path d="${dd}" fill="none" stroke="#C9A84C" stroke-width="5" stroke-opacity=".55" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke"/>` +
    (rects.length ? `<g stroke="#C9A84C" stroke-width="2" stroke-dasharray="5 3" vector-effect="non-scaling-stroke">${rects.join("")}</g>` : "");
}
// The command as it would land: a ghost of the picked objects, the base
// point, the snap, the area being dragged.
function dwCadTmpSVG(){
  const E = _dwE, ct = E.ct;
  const kt = (dwCadReady() && typeof dwCadKTmpSVG === "function" ? dwCadKTmpSVG() : "") + (dwCadReady() && typeof dwCadOTmpSVG === "function" ? dwCadOTmpSVG() : "");   // v300, v301
  if(!ct || !dwCadReady()) return kt;
  const o = dwOrigin(E.d), px = 1 / E.s, parts = [];
  if(ct.k === "box"){
    const cr = ct.b[0] < ct.a[0], x = Math.min(ct.a[0], ct.b[0]) - o[0], y = Math.min(ct.a[1], ct.b[1]) - o[1];
    parts.push(`<rect x="${_dwN(x)}" y="${_dwN(y)}" width="${_dwN(Math.abs(ct.b[0] - ct.a[0]))}" height="${_dwN(Math.abs(ct.b[1] - ct.a[1]))}" fill="${cr ? "rgba(46,125,50,.10)" : "rgba(21,101,192,.10)"}" stroke="${cr ? "#2E7D32" : "#1565C0"}" stroke-width="1.5"${cr ? ` stroke-dasharray="7 4"` : ""} vector-effect="non-scaling-stroke"/>`);
    return parts.join("") + kt;
  }
  if(ct.M){
    const C = E.bg.cad;
    let dd = "", n = 0;
    for(const id of E.cs || []){ const e = C.byId.get(id); if(!e || e.t === "X") continue; const T = dwCadTess(e, C.base); dd += _dwCPathOf(T, ct.M, o); T.X.forEach(t => { const q = _dwCRead(_dwCApplyT(ct.M, t)); if(n < 300){ parts.push(`<g stroke="#C62828" stroke-width="1.5" vector-effect="non-scaling-stroke">${_dwCTextRect(q, o)}</g>`); n++; } }); if(dd.length > 600000) break; }
    parts.unshift(`<path d="${dd}" fill="none" stroke="#C62828" stroke-width="1.5" stroke-dasharray="6 4" vector-effect="non-scaling-stroke" stroke-linejoin="round"/>`);
  }
  if(ct.base){
    const b = ct.base;
    parts.push(`<circle cx="${_dwN(b[0] - o[0])}" cy="${_dwN(b[1] - o[1])}" r="${_dwN(5 * px)}" fill="#C62828" stroke="#FFFFFF" stroke-width="1.5" vector-effect="non-scaling-stroke"/>`);
    if(ct.hover && ct.k !== "drag") parts.push(`<line x1="${_dwN(b[0] - o[0])}" y1="${_dwN(b[1] - o[1])}" x2="${_dwN(ct.hover[0] - o[0])}" y2="${_dwN(ct.hover[1] - o[1])}" stroke="#C62828" stroke-width="1" stroke-dasharray="4 3" vector-effect="non-scaling-stroke"/>`);
  }
  if(ct.hover && ct.snapK && ct.k !== "drag"){
    const h = ct.hover, r = 7 * px;
    const mk = typeof _dwKMarkSVG === "function" ? _dwKMarkSVG(h, ct.snapK, o) : "";
    if(mk) parts.push(mk);
    else parts.push(`<rect x="${_dwN(h[0] - o[0] - r)}" y="${_dwN(h[1] - o[1] - r)}" width="${_dwN(2 * r)}" height="${_dwN(2 * r)}" fill="none" stroke="#2E7D32" stroke-width="2" vector-effect="non-scaling-stroke"/>`);
  }
  return parts.join("") + kt;
}

// ── The panel for what is picked ──
const DW_CAD_COLS = [[256, "By layer"], [0, "By block"], [1, "Red"], [2, "Yellow"], [3, "Green"], [4, "Cyan"], [5, "Blue"], [6, "Magenta"],
  [7, "White / black"], [8, "Grey"], [9, "Light grey"], [30, "Orange"], [40, "Amber"], [150, "Sky blue"], [250, "Dark grey"]];
function _dwCColOpts(cur){
  const list = DW_CAD_COLS.slice();
  if(cur !== "" && cur != null && !list.some(c => c[0] === cur)) list.push([cur, "Colour " + cur]);
  return list.map(([v, lb]) => `<option value="${v}" ${String(v) === String(cur) ? "selected" : ""}>${_dwEsc(lb)}</option>`).join("");
}
function dwCadPanelHTML(){
  const E = _dwE;
  // v347: only while picking: under a command it lay over the hint's own buttons (Keep
  // originals, Apply, Done) and over the place to tap, and its ✕ dropped what was picked
  if(!dwCadReady() || !(E.cs || []).length || E.mode !== "cselect") return "";
  const C = E.bg.cad, sel = E.cs.map(id => C.byId.get(id)).filter(Boolean);
  if(!sel.length) return "";
  const kinds = {};
  sel.forEach(e => { const k = e.t === "I" ? "Block " + e.n : _dwCKind(e); kinds[k] = (kinds[k] || 0) + 1; });
  const ks = Object.keys(kinds), one = sel.length === 1 ? sel[0] : null;
  const cv = e => e.c == null ? 256 : e.c;
  const sameL = sel.every(e => e.l === sel[0].l) ? sel[0].l : "";
  const sameC = sel.every(e => cv(e) === cv(sel[0])) ? cv(sel[0]) : "";
  const kept = sel.filter(e => e.t === "X").length;
  const title = one ? (one.t === "I" ? "Block " + one.n : _dwCKind(one)) : sel.length + " objects";
  const sub = one ? "" : ks.slice(0, 4).map(k => `${kinds[k]} ${k.toLowerCase()}`).join(" · ") + (ks.length > 4 ? " …" : "");
  let body = `<div class="dw-sec"><div class="dw-grid2">
    ${_dwFld("Layer", `<select onchange="dwCadSetLayer(this.value)">${sameL ? "" : `<option value="" selected>— several —</option>`}${C.lays.map(l => `<option value="${_dwEsc(l.k)}" ${l.k === sameL ? "selected" : ""}>${_dwEsc(l.n)}${l.lock ? " 🔒" : ""}</option>`).join("")}</select>`)}
    ${_dwFld("Colour", `<select onchange="dwCadSetColour(this.value)">${sameC === "" ? `<option value="" selected>— several —</option>` : ""}${_dwCColOpts(sameC)}</select>`)}
  </div></div>`;
  if(one && (one.t === "T" || one.t === "M")){
    const U = _dwE.d.units || "units";
    body += `<div class="dw-sec">${_dwFld("Text", `<textarea id="dwCTxt" rows="${one.t === "M" ? 4 : 2}">${_dwEsc(one.t === "M" ? dwCadMtextPlain(one.s) : _dwCPct(one.s))}</textarea>`, "w")}
      <div class="dw-grid2">${_dwFld("Height (" + _dwEsc(U) + ")", `<input id="dwCTh" type="text" inputmode="decimal" value="${dwRound(one.h, 4)}">`)}
      ${_dwFld("Angle (°)", `<input id="dwCTr" type="text" inputmode="decimal" value="${dwRound(one.r || 0, 2)}">`)}</div>
      ${one.t === "M" && /\\[A-Za-z]|[{}]/.test(one.s) ? `<div class="dw-note">This text has formatting inside it (fonts, colours, stacking). Changing the words keeps them plain.</div>` : ""}
      <div class="dw-acts"><button type="button" class="btn btn-sm btn-primary" onclick="dwCadTextApply()">Apply</button></div></div>`;
  }
  if(one && one.t === "I"){
    const B = C.base.blocks[one.n];
    body += `<div class="dw-sec"><div class="dw-note">At ${dwRound(one.x, 3)}, ${dwRound(one.y, 3)} · turned ${dwRound(one.r || 0, 2)}° · scale ${dwRound(one.sx == null ? 1 : one.sx, 4)}${(one.sy != null && one.sy !== one.sx) ? " × " + dwRound(one.sy, 4) : ""}${one.nc > 1 || one.nr > 1 ? ` · array ${one.nc || 1} × ${one.nr || 1}` : ""}${B ? "" : " · the block's drawing is not in the file (an external reference)"}</div>
      ${(one.at || []).length ? (one.at || []).map((a, i) => _dwFld(_dwEsc(a.tg || "Attribute " + (i + 1)), `<input type="text" data-i="${i}" class="dwCAtt" value="${_dwEsc(_dwCPct(a.s))}">`)).join("") +
        `<div class="dw-acts"><button type="button" class="btn btn-sm btn-primary" onclick="dwCadAttApply()">Apply</button></div>` : ""}</div>`;
  }
  if(one && (one.t === "DM" || one.t === "H") && typeof dwCadObjPanel === "function") body += dwCadObjPanel(one);
  if(kept) body += `<div class="dw-sec"><div class="dw-note">${kept === sel.length ? "This is kept exactly as AutoCAD wrote it" : kept + " of these are kept exactly as AutoCAD wrote them"} (tables, multileaders, angular and ordinate dimensions and the like). They can be erased, put on another layer, re-coloured, or exploded into lines and texts; they cannot be moved as they are.</div></div>`;
  const canX = typeof dwCadExplode === "function" && sel.some(e => e.t === "I" || e.t === "DM" || e.t === "X" || (e.t === "H" && !e.sf));
  body += `<div class="dw-acts">
    <button type="button" class="btn btn-sm btn-secondary" onclick="dwSetMode('cmove')">Move</button>
    <button type="button" class="btn btn-sm btn-secondary" onclick="dwSetMode('ccopy')">Copy</button>
    <button type="button" class="btn btn-sm btn-secondary" onclick="dwSetMode('crot')">Rotate</button>
    <button type="button" class="btn btn-sm btn-secondary" onclick="dwSetMode('cscale')">Scale</button>
    ${typeof dwCadArrayOpen === "function" ? `<button type="button" class="btn btn-sm btn-secondary" onclick="dwSetMode('cmir')">Mirror</button>
    <button type="button" class="btn btn-sm btn-secondary" onclick="dwSetMode('carr')">Array</button>` : ""}
    ${typeof dwCadMakeBlock === "function" ? `<button type="button" class="btn btn-sm btn-secondary" onclick="dwCadMakeBlock()">Make block</button>` : ""}
    ${canX ? `<button type="button" class="btn btn-sm btn-secondary" onclick="dwCadExplode()">Explode</button>` : ""}
    <button type="button" class="btn btn-sm btn-danger" onclick="dwCadEraseSel()">Erase</button></div>`;
  return `<div class="dw-ph"><div class="dw-pht"><b>${_dwEsc(title)}</b>${sub ? `<span>${_dwEsc(sub)}</span>` : ""}</div><button type="button" class="dw-x sm" aria-label="Close" onclick="dwCadClear()">✕</button></div>
    <div class="dw-pb">${body}</div>`;
}
window.dwCadSetLayer = function(k){
  const E = _dwE; if(!E || !dwCadReady() || !k) return;
  dwEdBegin();
  const n = dwCadEach(E.cs, x => { if(x.l === k) return false; x.l = k; });
  dwEdChanged(); dwEdPanel();
  const L = E.bg.cad.lays.find(l => l.k === k);
  if(n) dwEdHint(`<span>${n} object${n === 1 ? "" : "s"} now on ${_dwEsc(L ? L.n : k)}</span>`, 2500);
};
window.dwCadSetColour = function(v){
  const E = _dwE; if(!E || !dwCadReady() || v === "") return;
  const c = parseInt(v, 10);
  dwEdBegin();
  dwCadEach(E.cs, x => { if(c === 256) delete x.c; else x.c = c; delete x.tc; });
  dwEdChanged(); dwEdPanel();
};
window.dwCadTextApply = function(){
  const E = _dwE; if(!E || !dwCadReady() || (E.cs || []).length !== 1) return;
  const el = document.getElementById("dwCTxt"), s = el ? String(el.value) : "";
  if(!s.trim()) return toast("A text needs some words — Erase removes it");
  const h = _dwCNum("dwCTh"), r = _dwCNum("dwCTr");
  dwEdBegin();
  dwCadEach(E.cs, x => {
    if(x.t === "M"){ if(s !== dwCadMtextPlain(x.s)) x.s = s.replace(/\\/g, "\\\\").replace(/\{/g, "\\{").replace(/\}/g, "\\}").replace(/\r?\n/g, "\\P"); }
    else if(x.t === "T"){ if(s !== _dwCPct(x.s)) x.s = s.replace(/\r?\n/g, " "); }
    else return false;
    if(h > 0) x.h = h;
    if(r !== null){ x.r = _dwCAng(r); }
  });
  dwEdChanged(); dwEdPanel();
  dwEdHint("<span>Text changed</span>", 2000);
};
window.dwCadAttApply = function(){
  const E = _dwE; if(!E || !dwCadReady() || (E.cs || []).length !== 1) return;
  const vals = {};
  document.querySelectorAll("#dwPanel .dwCAtt").forEach(i => { vals[i.getAttribute("data-i")] = String(i.value); });
  dwEdBegin();
  dwCadEach(E.cs, x => { if(x.t !== "I") return false; (x.at || []).forEach((a, i) => { if(vals[i] != null && vals[i] !== _dwCPct(a.s)) a.s = vals[i]; }); });
  dwEdChanged(); dwEdPanel();
  dwEdHint("<span>Attributes changed</span>", 2000);
};
// Double-tap on a text: change its words straight away.
async function dwCadEditText(){
  const E = _dwE; if(!E || !dwCadReady() || (E.cs || []).length !== 1) return;
  const e = E.bg.cad.byId.get(E.cs[0]); if(!e || (e.t !== "T" && e.t !== "M")) return;
  const cur = e.t === "M" ? dwCadMtextPlain(e.s) : _dwCPct(e.s);
  if(e.t === "M" && cur.indexOf("\n") >= 0) return;          // several lines: the panel's box
  const v = await uiPrompt("The words of this text", cur, {title:"Change the text", okText:"Apply"});
  if(v == null || v === cur || !String(v).trim() || _dwE !== E) return;
  dwEdBegin();
  dwCadEach(E.cs, x => { x.s = x.t === "M" ? String(v).replace(/\\/g, "\\\\").replace(/\{/g, "\\{").replace(/\}/g, "\\}") : String(v); });
  dwEdChanged(); dwEdPanel();
}

// ── Layers ───────────────────────────────────────────────────────────────────
// Shown or hidden is how this device looks at the drawing (it also decides
// what an export includes). Colour, lock, line type, name and new layers are
// part of the drawing and are saved with it.
window.dwCadLayersOpen = function(){
  const E = _dwE; if(!E) return;
  if(!dwCadReady()) return dwLayersOpen();
  const C = E.bg.cad, hid = E.view.lay || {}, cnt = {};
  C.ents.forEach(e => { cnt[e.l] = (cnt[e.l] || 0) + 1; });
  const lts = ["", ...Object.keys(C.base.ltypes || {})];
  const ed = E.canEdit;
  dwSheet(`${dwSheetHead(E.d.bg && E.d.bg.pdf ? "Layers of the plan" : "AutoCAD layers", C.lays.length + " layer" + (C.lays.length === 1 ? "" : "s"))}<div class="dw-body" id="dwCLayBox">
    <div class="dw-note">Tick to show. 🔒 locks a layer: you see it but cannot pick it. Colour, line type and names are saved with the drawing and go into the DXF.</div>
    <div class="dw-clays">${C.lays.map(l => {
      const kk = jsArg(l.k), n = cnt[l.k] || 0;
      return `<div class="dw-clay">
        <input type="checkbox" title="Show" ${hid[l.n] !== false ? "checked" : ""} onchange="dwToggleLay(${jsArg(l.n)});dwCadLayersOpen()">
        <button type="button" class="dw-clk${l.lock ? " on" : ""}" title="${l.lock ? "Unlock" : "Lock"}" ${ed ? `onclick="dwCadLayLock(${kk})"` : "disabled"}>${l.lock ? "🔒" : "🔓"}</button>
        <select title="Colour" class="dw-ccol" style="border-left:6px solid ${dwAci(l.c)}" ${ed ? `onchange="dwCadLaySet(${kk},'c',this.value)"` : "disabled"}>${_dwCColOpts(l.c).replace(/<option value="(256|0)"[^>]*>[^<]*<\/option>/g, "")}</select>
        <input class="dw-cnm" type="text" value="${_dwEsc(l.n)}" ${ed && l.k !== "0" ? `onchange="dwCadLayRename(${kk},this.value)"` : "disabled"}>
        <span class="dw-lc">${n ? n.toLocaleString("en-GB") : "empty"}</span>
        ${lts.length > 1 ? `<select title="Line type" class="dw-clt" ${ed ? `onchange="dwCadLaySet(${kk},'lt',this.value)"` : "disabled"}>${lts.map(t => `<option value="${_dwEsc(t)}" ${t === (l.lt || "") || (!t && /^continuous$/i.test(l.lt || "")) ? "selected" : ""}>${_dwEsc(t || "Continuous")}</option>`).join("")}</select>` : ""}
        ${n ? `<button type="button" class="btn btn-sm btn-secondary" onclick="dwSheetClose();dwCadSelectAll(${kk})">Pick all</button>` : ""}
        ${ed && !n && l.k !== "0" ? `<button type="button" class="btn btn-sm btn-secondary" onclick="dwCadLayDel(${kk})">Delete</button>` : ""}
      </div>`; }).join("")}</div>
    ${ed ? `<div class="dw-acts"><button type="button" class="btn btn-sm btn-primary" onclick="dwCadLayNew()">+ New layer</button>
      ${(E.cs || []).length ? `<span class="dw-note" style="margin:0">Picked objects go to a layer from their panel.</span>` : ""}</div>` : ""}
  </div>`, {wide:true});
};
function _dwCLayEdit(k, fn){
  const E = _dwE; if(!E || !E.canEdit || !dwCadReady()) return;
  dwEdBegin();
  const c = dwCadOf(E.d);
  c.lay[k] = Object.assign({}, c.lay[k] || {});
  if(fn(c.lay[k], c) === false){ E.undo.pop(); return; }
  if(!Object.keys(c.lay[k]).length) delete c.lay[k];
  dwCadTouch(c);
  dwEdChanged(); dwEdRenderSel(); dwEdPanel();
  if(document.getElementById("dwCLayBox")) dwCadLayersOpen();
}
window.dwCadLayLock = function(k){
  const L = _dwE && dwCadReady() && _dwE.bg.cad.lays.find(l => l.k === k); if(!L) return;
  _dwCLayEdit(k, o => { o.lock = !L.lock; });
  const E = _dwE;
  if(!L.lock && E.cs) E.cs = E.cs.filter(id => { const e = E.bg.cad.byId.get(id); return e && e.l !== k; });
  dwEdRenderSel(); dwEdPanel();
};
window.dwCadLaySet = function(k, f, v){
  if(f === "c"){ const c = parseInt(v, 10); if(!(c >= 1 && c <= 255)) return; _dwCLayEdit(k, o => { o.c = c; }); }
  else if(f === "lt") _dwCLayEdit(k, o => { o.lt = String(v || ""); });
};
const _DWC_BADNAME = /[<>\/\\":;?*|=`]/;
window.dwCadLayRename = function(k, v){
  const E = _dwE; if(!E || !dwCadReady()) return;
  const nm = String(v || "").trim(), L = E.bg.cad.lays.find(l => l.k === k);
  if(!L) return;
  if(!nm || nm.length > 255 || _DWC_BADNAME.test(nm)){ toast("A layer name cannot be empty or use < > / \\ \" : ; ? * | = `"); return dwCadLayersOpen(); }
  if(E.bg.cad.lays.some(l => l.k !== k && l.n.toLowerCase() === nm.toLowerCase())){ toast("There is already a layer called " + nm); return dwCadLayersOpen(); }
  if(nm === L.n) return;
  const was = L.n;
  _dwCLayEdit(k, o => { o.nm = nm; });
  // shown or hidden follows the layer to its new name
  if(E.view.lay && E.view.lay[was] === false){ delete E.view.lay[was]; E.view.lay[nm] = false; dwEdKeepView(); dwEdRenderBg(); }
};
window.dwCadLayNew = async function(){
  const E = _dwE; if(!E || !dwCadReady()) return;
  const nm = String(await uiPrompt("Name of the new layer", "", {title:"New layer", okText:"Create"}) || "").trim();
  if(!nm || _dwE !== E) return dwCadLayersOpen();
  if(nm.length > 255 || _DWC_BADNAME.test(nm)){ toast("A layer name cannot use < > / \\ \" : ; ? * | = `"); return dwCadLayersOpen(); }
  if(E.bg.cad.lays.some(l => l.n.toLowerCase() === nm.toLowerCase())){ toast("There is already a layer called " + nm); return dwCadLayersOpen(); }
  dwEdBegin();
  const c = dwCadOf(E.d);
  // v347: a layer of the file that was deleted here comes back under its name; "Create" did nothing
  const was = E.bg.cad.base.layers.find(l => l.n.toLowerCase() === nm.toLowerCase());
  if(was && (c.lay[was.n] || {}).gone){
    c.lay[was.n] = nm === was.n ? {} : {nm};
    dwCadTouch(c);
    dwEdChanged();
    dwCadLayersOpen();
    return;
  }
  let key = nm, i = 2;
  while(E.bg.cad.lays.some(l => l.k === key)) key = nm + "~" + (i++);
  c.nl.push({n:key, c:7, lt:""});
  if(key !== nm) c.lay[key] = {nm};
  dwCadTouch(c);
  dwEdChanged();
  dwCadLayersOpen();
};
window.dwCadLayDel = function(k){
  const E = _dwE; if(!E || !dwCadReady()) return;
  const B = E.bg.cad.base.blocks;
  if(E.bg.cad.ents.some(e => e.l === k) || Object.keys(B).some(n => B[n].e.some(e => e.l === k))) return toast("Only an empty layer can be deleted (a block may still use it)");
  const c = dwCadOf(E.d), isNew = c.nl.some(l => l.n === k);
  dwEdBegin();
  if(isNew){ c.nl = c.nl.filter(l => l.n !== k); delete c.lay[k]; }
  else { c.lay[k] = Object.assign({}, c.lay[k] || {}, {gone:1}); }
  dwCadTouch(c);
  dwEdChanged();
  dwCadLayersOpen();
};

// ════════════════════════════════════════════════════════════════════════════
//  IMPORT, SAVE
// ════════════════════════════════════════════════════════════════════════════
// The base model of a stored v2 background, from the file's JSON.
function dwCadBaseOf(json){ return dwCadDecode(typeof json === "string" ? JSON.parse(json) : json); }
async function _dwCPutModel(enc, did, onMsg){
  const json = _dwCadJson(enc);
  if(onMsg) onMsg("Compressing…");
  const gz = await dwGzip(json), data = gz || json;
  if(data.length > DW_CAD_MAXFILE) return {tooBig:true, size:data.length};
  if(onMsg) onMsg(`Saving ${(data.length / 1048576).toFixed(1)} MB…`);
  const f = await dwFilePut(data, {did, kind:"bg", enc:gz ? "gz" : "txt", onProgress:(a, n) => onMsg && onMsg(n > 1 ? `Saving part ${a} of ${n}…` : "Saving…")});
  const base = dwCadBaseOf(json);
  _dwBgCache.set(f.fid, {kind:"cadbase", base});
  return {f, base};
}
// The import panel's "Editable in CAD": read the file again, object by object.
// Returns false when the drawing is too large to keep as objects (the caller
// then imports it as a plain background).
async function dwCadImportGo(I, keep, opt){
  const o = opt || {};
  dwBusy("Importing " + I.name, "Reading each object…");
  await new Promise(r => setTimeout(r, 30));
  try{
    const m = await dwCadParse(await I.file.arrayBuffer(), {});
    if(!m || !m.ok) throw new Error({binary:"This is a binary DXF. In AutoCAD save it again as an ASCII DXF.", notdxf:"This file is not a readable DXF.",
      noentities:"The DXF has no drawing in it.", empty:"Nothing could be read from this DXF's model space."}[m && m.err] || ("The DXF could not be read: " + ((m && m.err) || "unknown error")));
    if(m.cut) return false;
    if(o.texts === false) m.ents = m.ents.filter(e => e.t !== "T" && e.t !== "M" && !(e.t === "X" && /LEADER/.test(e.et)));
    const ext = I.ext || I.res.ext, org = [ext.minX, ext.minY];
    const enc = dwCadEncode(m, keep, org, {minX:ext.minX, minY:ext.minY, maxX:ext.maxX, maxY:ext.maxY});
    if(!enc.E.length) throw new Error("the chosen layers hold nothing to draw");
    const put = await _dwCPutModel(enc, I.did, dwBusyMsg);
    if(put.tooBig) return false;
    const f = put.f;
    const bg = {kind:"dxf", cad:2, fid:f.fid, parts:f.parts, enc:f.enc, bytes:f.bytes, name:I.name, ext:enc.ext,
      layers:enc.L.map(l => ({n:l[0], c:l[1]})), units:I.unit, ver:(m.hdr && m.hdr.ver) || "", n:enc.E.length, at:dwNow(), by:dwMe()};
    if(typeof dwMissOf === "function"){ const ms = dwMissOf(m); if(ms.length) bg.miss = _dwShMiss(ms); }      // v350
    await dwApplyBg(I.did, bg, {org, upm:DW_UNITS[I.unit].upm, units:I.unit, bgMode:I.col});
    window._dwImp = null;
    dwSheetClose();
    saveToast(`Background imported ✓ — ${enc.E.length.toLocaleString("en-GB")} objects you can edit (CAD in the tool bar)`);
    return true;
  }catch(e){
    dwSheet(`${dwSheetHead("Import failed")}<div class="dw-body"><p class="dw-p">${escapeHtml((e && e.message) || String(e))}</p></div>
      <div class="dw-ft"><button class="btn btn-primary" onclick="dwSheetClose()">OK</button></div>`);
    return true;
  }
}
// A background imported before v299 (outlines only) made editable.
async function dwCadFromV1(){
  const E = _dwE, bg = E && E.bg;
  if(!E || !bg || bg.kind !== "dxf" || bg.cad) return false;
  const o = bg.o || [0, 0], layers = [], ents = [];
  let n = 0;
  bg.layers.forEach(L => {
    layers.push({n:L.n, c:L.c || 7, on:true, lock:false, lt:"", tc:0});
    L.polys.forEach(g => { const v = new Array(g.p.length); for(let i = 0; i < g.p.length; i++) v[i] = g.p[i] + o[i & 1]; const e = {t:"P", id:"v" + (++n), l:L.n, v}; if(g.z) e.z = 1; ents.push(e); });
    L.texts.forEach(t => {
      const e = {t:"T", id:"v" + (++n), l:L.n, x:t.x + o[0], y:t.y + o[1], h:t.h, s:t.s, r:t.r || 0};
      const al = {c:1, r:2}[t.al] || 0, va = {m:2, t:3}[t.va] || 0;
      if(al) e.al = al; if(va) e.va = va; if(al || va){ e.ax = e.x; e.ay = e.y; }
      ents.push(e);
    });
  });
  if(!ents.length){ toast("The background has nothing to edit"); return false; }
  dwBusy("Making the background editable", "Preparing…");
  try{
    const enc = dwCadEncode({layers, ents, blocks:{}, ltypes:{}, styles:{}, hdr:{ins:0, ver:E.d.bg.ver || ""}}, null, o, bg.ext);
    const put = await _dwCPutModel(enc, E.id, dwBusyMsg);
    if(put.tooBig) throw new Error("the background is too large to keep as separate objects");
    if(_dwE !== E) return false;
    const old = E.d.bg;
    E.d.bg = Object.assign({}, old, {cad:2, fid:put.f.fid, parts:put.f.parts, enc:put.f.enc, bytes:put.f.bytes, n:enc.E.length, at:dwNow(), by:dwMe()});
    delete E.d.cad;
    E.bg = dwCadViewOf(put.base, E.d);
    E.undo = []; E.redo = [];       // undo must not lead back to the file this replaces
    E.cadOld = {fid:old.fid, parts:old.parts};
    E.dirty = true;
    dwEdSaveState(); dwEdRenderAll();
    dwSheetClose();
    const ok = await dwSave(true);
    if(ok) saveToast(`Background is editable ✓ — ${enc.E.length.toLocaleString("en-GB")} objects`);
    return true;
  }catch(e){
    dwSheet(`${dwSheetHead("Could not make it editable")}<div class="dw-body"><p class="dw-p">${escapeHtml((e && e.message) || String(e))}</p></div>
      <div class="dw-ft"><button class="btn btn-primary" onclick="dwSheetClose()">OK</button></div>`);
    return false;
  }
}
// Before a save: when the edits have grown large, fold them into a new copy
// of the file, so the drawing itself stays small.
async function dwCadBeforeSave(E){
  const c = E.d.cad;
  if(!c || !E.d.bg || E.d.bg.kind !== "dxf" || !E.bg || !E.bg.cad || E._baking) return true;
  if(JSON.stringify(c.hd ? Object.assign({}, c, {hd:0}) : c).length <= DW_CAD_BAKE) return true;
  E._baking = true;
  try{
    dwEdHint("<span>Folding your CAD changes into the drawing file…</span>");
    const base = E.bg.cad.base, m = dwCadBake(base, c), at0 = JSON.stringify(c);
    const enc = dwCadEncode(m, null, base.o, base.ext);
    const put = await _dwCPutModel(enc, E.id, msg => dwEdHint(`<span>${_dwEsc(msg)}</span>`));
    if(put.tooBig) return true;                         // the size check that follows explains
    // v347: what was drawn while the file was on its way is not in it, and was thrown
    // away with the list: the list is saved as it stands, and folded at the next save
    if(JSON.stringify(E.d.cad || null) !== at0){ dwFileDel(put.f.fid, put.f.parts); return true; }
    const old = E.d.bg;
    E.d.bg = Object.assign({}, old, {fid:put.f.fid, parts:put.f.parts, enc:put.f.enc, bytes:put.f.bytes, n:enc.E.length,
      layers:enc.L.map(l => ({n:l[0], c:l[1]})), at:dwNow(), by:dwMe()});
    delete E.d.cad;
    if(c.hd && c.hd.length){ const n = dwCadOf(E.d); n.hd = c.hd; if(c.hv) n.hv = 1; dwCadTouch(n); }      // v350: the symbols that became devices stay hidden (objects keep their ids)
    E.bg = dwCadViewOf(put.base, E.d);
    E.cs = [];
    E.undo = []; E.redo = [];
    E.cadOld = {fid:old.fid, parts:old.parts};
    dwEdRenderBg(); dwEdRenderSel(); dwEdPanel();
    dwEdHint("<span>Changes folded into the file — Undo starts again from here</span>", 3500);
    return true;
  } finally { E._baking = false; }
}
function dwCadAfterSave(E){
  const o = E.cadOld;
  if(!o) return;
  E.cadOld = null;
  if(o.fid && o.fid !== (E.d.bg && E.d.bg.fid) && !dwFileInUse(o.fid, E.id)) dwFileDel(o.fid, o.parts);
}
// ════════════════════════════════════════════════════════════════════════════
//  BACK TO DXF
//  Each object goes back as the same kind of object, on its layer, with its
//  colour, line type and text style, and blocks go back as blocks (with their
//  attributes). The file is R12, which every CAD program opens; what R12 has
//  no object for goes as the nearest one it has: ellipses, splines and
//  leaders as polylines, multiline text as lines of text, dimensions and
//  tables as the block AutoCAD drew them with. Hatches wait for the next
//  update. Returns what could not be written.
// ════════════════════════════════════════════════════════════════════════════
function dwCadDxfInto(W, V, hid, names){
  const C = V.cad, base = C.base, g = DwDxf.g, N = DwDxf.num, T = s => DwDxf.txt(s);
  const left = {}, LN = new Map(), taken = new Set(), BN = new Map(), bTaken = new Set(W.blocks.keys());
  const layOf = new Map(C.lays.map(l => [l.k, l]));
  const ltName = lt => {
    if(!lt || /^(continuous|bylayer|byblock)$/i.test(lt)) return "";
    const L = base.ltypes && base.ltypes[lt];
    if(!L || !L.p || !L.p.length) return "";
    // v347: the file is written with a line type scale of 1, so the original's goes into
    // the dashes: in a drawing in mm they came out too small to see, as full lines
    const k = Number(base.lts) > 0 ? Number(base.lts) : 1;
    return W.ltype(lt, L.p.map(v => v * k));
  };
  const lname = key => {
    if(LN.has(key)) return LN.get(key);
    const L = layOf.get(key) || {n:key, c:7, lt:"", lock:false};
    let s = dwDxfName(L.n), i = 2;
    while(taken.has(s)) s = dwDxfName(L.n).slice(0, 27) + "_" + (i++);
    taken.add(s);
    if(names) names.add(s);
    const had = W.layers.has(s) && s !== "0";
    const got = W.layer(s, L.c || 7, ltName(L.lt) || "CONTINUOUS");
    const rec = W.layers.get(got);
    if(rec && !had){ rec.aci = L.c || 7; if(L.lock) rec.fl = 4; }
    LN.set(key, got);
    return got;
  };
  const stName = st => {
    if(!st || /^standard$/i.test(st)) return "STANDARD";
    const s = dwDxfName(st);
    if(!W.styles.has(s)) W.styles.set(s, (base.styles && base.styles[st]) || {f:"", w:1});
    return s;
  };
  const colOf = e => e.c != null ? e.c : (e.tc ? dwNearestAci("#" + (e.tc & 0xFFFFFF).toString(16).padStart(6, "0")) : null);
  const head = (a, type, e) => {
    g(a, 0, type); g(a, 8, lname(e.l));
    const lt = e.lt ? ltName(e.lt) : ""; if(lt) g(a, 6, lt);
    const c = colOf(e); if(c != null) g(a, 62, c);
  };
  const pline = (a, e, pts, closed, bul, wd, ww) => {
    head(a, "POLYLINE", e); g(a, 66, 1); g(a, 10, "0.0"); g(a, 20, "0.0"); g(a, 30, "0.0"); g(a, 70, closed ? 1 : 0);
    if(wd){ g(a, 40, N(wd)); g(a, 41, N(wd)); }
    const L = lname(e.l);
    for(let i = 0, j = 0; i + 1 < pts.length; i += 2, j++){
      g(a, 0, "VERTEX"); g(a, 8, L); g(a, 10, N(pts[i])); g(a, 20, N(pts[i + 1])); g(a, 30, "0.0");
      if(ww && ww.length === pts.length && (ww[i] || ww[i + 1])){ g(a, 40, N(ww[i])); g(a, 41, N(ww[i + 1])); }
      if(bul && bul[j]) g(a, 42, N(bul[j]));
    }
    g(a, 0, "SEQEND"); g(a, 8, L);
  };
  const textBody = (a, o, isAttr) => {
    g(a, 10, N(o.x)); g(a, 20, N(o.y)); g(a, 30, "0.0"); g(a, 40, N(Math.max(1e-9, o.h)));
  };
  const textTail = (a, o, vcode) => {
    if(o.r) g(a, 50, N(o.r));
    if(o.wf && o.wf !== 1) g(a, 41, N(o.wf));
    if(o.ob) g(a, 51, N(o.ob));
    g(a, 7, stName(o.st));
    if(o.gf) g(a, 71, o.gf);
    if(o.al) g(a, 72, o.al);
    if(o.al || o.va){ g(a, 11, N(o.ax != null ? o.ax : o.x)); g(a, 21, N(o.ay != null ? o.ay : o.y)); g(a, 31, "0.0"); }
    if(o.va) g(a, vcode, o.va);
  };
  // v370: hs, at: the parts of a block that became devices (81), and the way to it: a floor put in as one block goes out as a
  // copy without them (they stood in the DXF twice, as AutoCAD's symbol and as the device)
  const bname = (n, hs, at) => {
    if(!hs && BN.has(n)) return BN.get(n);
    let s = dwDxfName(n.replace(/^\*/, "_")), i = 2;
    while(bTaken.has(s)) s = dwDxfName(n.replace(/^\*/, "_")).slice(0, 27) + "_" + (i++);
    bTaken.add(s); if(!hs) BN.set(n, s);
    const B = base.blocks[n], body = [];
    W.blocks.set(s, body);                               // before its contents: a block that refers to itself stops here
    if(B){
      W.bbase.set(s, [B.bx || 0, B.by || 0]);
      if(B.e.some(e => e.t === "AD")) W.bflag.set(s, 2);
      B.e.forEach((e, k) => { const key = at + ">" + k; if(!hs) one(body, e); else if(!hs.has(key)) one(body, e, e.t === "I" && [...hs].some(q => q.startsWith(key + ">")) ? hs : null, key); });
    }
    return s;
  };
  function one(a, e, hs, way){
    if(e.inv) return false;      // v347: what AutoCAD hides (a dynamic block's other states) is not on the screen, and came out visible in the DXF
    switch(e.t){
      case "L": head(a, "LINE", e); g(a, 10, N(e.p[0])); g(a, 20, N(e.p[1])); g(a, 30, "0.0"); g(a, 11, N(e.p[2])); g(a, 21, N(e.p[3])); g(a, 31, "0.0"); return true;
      case "P": pline(a, e, e.v, e.z, e.b, e.w, e.ww); return true;
      case "C": head(a, "CIRCLE", e); g(a, 10, N(e.x)); g(a, 20, N(e.y)); g(a, 30, "0.0"); g(a, 40, N(e.r)); return true;
      case "A": head(a, "ARC", e); g(a, 10, N(e.x)); g(a, 20, N(e.y)); g(a, 30, "0.0"); g(a, 40, N(e.r)); g(a, 50, N(e.a0)); g(a, 51, N(e.a1)); return true;
      case "E": { const q = _dwCEllipse(e); pline(a, e, q.p, q.z); return true; }
      case "S": pline(a, e, _dwCSpline(e), (e.f & 1) === 1); return true;
      case "R": pline(a, e, e.v, false); return true;
      case "T": head(a, "TEXT", e); textBody(a, e); g(a, 1, T(e.s)); textTail(a, e, 73); return true;
      case "AD":
        head(a, "ATTDEF", e); textBody(a, e); g(a, 1, T(e.s)); g(a, 3, T(e.pr || e.tg || "")); g(a, 2, dwDxfName(e.tg || "TAG")); g(a, 70, e.f || 0);
        textTail(a, e, 74); return true;
      case "M":
        _dwCMtext(e).forEach(t => {
          if(!t.s) return;
          const o = {x:t.x, y:t.y, h:t.h, r:t.r, st:e.st, al:t.al === "c" ? 1 : t.al === "r" ? 2 : 0};
          head(a, "TEXT", e); textBody(a, o); g(a, 1, T(t.s)); textTail(a, o, 73);
        });
        return true;
      case "I": {
        const bn = bname(e.n, hs, way), at = (e.at || []).filter(x => x.tg);
        head(a, "INSERT", e); if(at.length) g(a, 66, 1); g(a, 2, bn);
        g(a, 10, N(e.x)); g(a, 20, N(e.y)); g(a, 30, "0.0");
        const sx = e.sx == null ? 1 : e.sx, sy = e.sy == null ? 1 : e.sy;
        if(sx !== 1) g(a, 41, N(sx)); if(sy !== 1) g(a, 42, N(sy));
        if(e.r) g(a, 50, N(e.r));
        if((e.nc || 1) > 1 || (e.nr || 1) > 1){ g(a, 70, e.nc || 1); g(a, 71, e.nr || 1); g(a, 44, N(e.cs || 0)); g(a, 45, N(e.rs || 0)); }
        if(at.length){
          at.forEach(x => {
            g(a, 0, "ATTRIB"); g(a, 8, lname(x.l || e.l)); if(x.c != null) g(a, 62, x.c);
            textBody(a, x); g(a, 1, T(x.s)); g(a, 2, dwDxfName(x.tg)); g(a, 70, x.inv ? 1 : 0);
            textTail(a, x, 74);
          });
          g(a, 0, "SEQEND"); g(a, 8, lname(e.l));
        }
        return true;
      }
      case "O": head(a, "POINT", e); g(a, 10, N(e.x)); g(a, 20, N(e.y)); g(a, 30, "0.0"); return true;
      case "D": head(a, e.k === "TRACE" || e.k === "3DFACE" ? e.k : "SOLID", e); for(let k = 0; k < 4; k++){ g(a, 10 + k, N(e.p[2 * k])); g(a, 20 + k, N(e.p[2 * k + 1])); g(a, 30 + k, "0.0"); } return true;
      case "DM": case "H":
        if(typeof dwCadObjDxf === "function" && dwCadObjDxf(a, e, {W, g, N, T, head, one, base})) return true;
        left[_dwCKind(e)] = (left[_dwCKind(e)] || 0) + 1;
        return false;
      case "X":
        if(e.bn && base.blocks[e.bn]){
          let at = _dwCTabAt(e) || {x:0, y:0, r:0}, sc = 1;
          if(e.mx){ const w = at.r * Math.PI / 180, A = _dwCMul(e.mx, [Math.cos(w), Math.sin(w), -Math.sin(w), Math.cos(w), at.x, at.y]); at = {x:A[4], y:A[5], r:Math.atan2(A[1], A[0]) * 180 / Math.PI}; sc = Math.hypot(A[0], A[1]); }
          head(a, "INSERT", e); g(a, 2, bname(e.bn)); g(a, 10, N(at.x)); g(a, 20, N(at.y)); g(a, 30, "0.0"); if(Math.abs(sc - 1) > 1e-9){ g(a, 41, N(sc)); g(a, 42, N(sc)); } if(at.r) g(a, 50, N(at.r)); return true;
        }
        // v350: a multileader and the like go out as their lines, fills and texts: DXF R12 knows none of them
        if(e.it || DW_CX[e.et]){ const L = typeof dwCadExplodeOne === "function" ? dwCadExplodeOne(e, base) : null; if(L && L.length){ L.forEach(q => one(a, q)); return true; } if(e.et === "WIPEOUT") return false; }
        left[_dwCKind(e)] = (left[_dwCKind(e)] || 0) + 1;
        return false;
    }
    return false;
  }
  lname("0");
  for(const e of C.ents){
    const L = layOf.get(e.l);
    if(L && hid[L.n] === false) continue;
    if(C.hd && C.hd.has(String(e.id)) && !C.hd.get(String(e.id))) continue;      // v350: it goes out as the device it became
    const bb = dwCadTess(e, base).bb;
    // written now, so its layers, line types, styles and blocks are in the tables written before it
    const buf = [];
    if(!one(buf, e, (C.hd && C.hd.get(String(e.id))) || null, String(e.id))) continue;
    W.ents.push(a => { for(let i = 0; i < buf.length; i++) a.push(buf[i]); });
    if(bb){ W.grow(bb[0], bb[1]); W.grow(bb[2], bb[3]); }
  }
  return left;
}
