// ═══════════════════════════════════════════════════════════════════════════
// 77 · DRAWINGS — LARGE AUTOCAD FILES AND ZIP (v349)
// Until v348 a DXF was taken into the phone's memory whole, as text, and one
// over 90 MB was refused. Here a large one is read in pieces, twice:
//
//   1 · the file is gone through once and nothing of it is kept but its layers,
//       how much each holds, where its separate drawings lie, and a small
//       picture of it. The person ticks the layers and taps the floor wanted.
//   2 · it is gone through again, and only what was chosen is kept.
//
// The shapes still come from the two readers of 27 and 35 (_dwDxfCore and
// _dwCadCore), which are given the chosen objects some at a time, so a large
// file comes out exactly as a small one does. A DXF or a DWG inside a ZIP is
// opened from the ZIP itself. Everything runs in a worker; Cancel ends it.
// ═══════════════════════════════════════════════════════════════════════════

const DW_BIG_FROM = 24 * 1048576;        // a DXF larger than this is read in pieces
const DW_BIG_MAXV = 1500000;             // points on screen: above this nothing is imported, a lighter choice is offered
const DW_BIG_OKV = 500000;               // up to this a phone moves it smoothly
const DW_BIG_LIGHT = 500000;             // light outlines never come to more than this: smaller things are left out until they fit
const DW_BIG_MAXE = 250000;              // objects that can stay editable
const DW_BIG_OKE = 100000;

// ════════════════════════════════════════════════════════════════════════════
//  THE READER (runs in the worker; it uses only what _dwBigSrc sends with it)
// ════════════════════════════════════════════════════════════════════════════
function _dwBigEng(say){
  var PIECE = 4 * 1048576, IX = null, SRC = null;
  var KIND = {LINE:1, LWPOLYLINE:2, POLYLINE:3, VERTEX:4, SEQEND:5, CIRCLE:6, ARC:7, ELLIPSE:8, SPLINE:9, TEXT:10, MTEXT:11, ATTRIB:12, INSERT:13,
    DIMENSION:14, ACAD_TABLE:15, LEADER:16, SOLID:17, TRACE:17, "3DFACE":18, HATCH:19, POINT:20, ATTDEF:21, MULTILEADER:22, MLEADER:22, VIEWPORT:23, MLINE:25, WIPEOUT:26, IMAGE:26, OLE2FRAME:26, XLINE:27, RAY:27};      // v350: 24 is an object of another program, with a picture of its own
  var NOOCS = {1:1, 8:1, 9:1, 11:1, 14:1, 16:1, 18:1};              // these are not mirrored by an extrusion of −1
  var P10 = [1]; for(var q0 = 1; q0 < 23; q0++) P10[q0] = P10[q0 - 1] * 10;
  function fail(code, msg){ var e = new Error(msg || code); e.dw = code; return e; }

  // ── the bytes, piece by piece, from the file or from one file inside a ZIP ──
  async function pieces(from, to, each){
    var f = SRC.file, z = SRC.zip;
    if(!z || z.m === 0){
      var o = z ? z.at : 0, next = null, p = from, get = function(a){ return a < to ? f.slice(o + a, o + Math.min(to, a + PIECE)).arrayBuffer() : null; };
      next = get(p);
      while(p < to){
        var ab = await next; p += PIECE; next = get(p);            // the next piece is on its way while this one is read
        if(next && next.catch) next.catch(function(){});
        if(!ab.byteLength && p < to) throw fail("read");
        if(await each(new Uint8Array(ab), p >= to)) return;
      }
      return;
    }
    var st;
    try{ st = f.slice(z.at, z.at + z.c).stream().pipeThrough(new DecompressionStream("deflate-raw")); }catch(e){ throw fail("nozip"); }
    var R = st.getReader(), W = new Uint8Array(1048576), n = 0, seen = 0, stop = false;
    try{
      for(;;){
        var r; try{ r = await R.read(); }catch(e){ throw fail("zipbad"); }
        if(r.done) break;
        var u = r.value, a0 = seen; seen += u.length;
        if(seen <= from) continue;
        if(a0 < from) u = u.subarray(from - a0);
        if(seen > to) u = u.subarray(0, Math.max(0, u.length - (seen - to)));
        for(var k = 0; k < u.length;){
          var m = Math.min(u.length - k, W.length - n); W.set(u.subarray(k, k + m), n); n += m; k += m;
          if(n === W.length){ if(await each(W, false)){ stop = true; break; } n = 0; }
        }
        if(stop || seen >= to) break;
      }
      if(!stop) await each(W.subarray(0, n), true);
    } finally { try{ R.cancel().catch(function(){}); }catch(e){} }
  }
  // ── pairs of a code and a value out of the pieces ──
  // on(code, bytes, start, end, where): true ends the reading. A line ends at \r\n, \n or \r.
  async function pairs(from, to, on, first){
    var W = new Uint8Array(PIECE + 65536), n = 0, base = from, t = 0, end = false;
    await pieces(from, to, async function(u, last){
      if(n + u.length > W.length){ var W2 = new Uint8Array((n + u.length) * 1.25 | 0); W2.set(W.subarray(0, n)); W = W2; }
      W.set(u, n); n += u.length;
      var p = 0;
      if(first){ if(n < 200000 && !last) return false; p = first(W, n); first = null; }
      for(;;){
        var s0 = p, q = p, e0, s1, e1;
        while(q < n && W[q] !== 10 && W[q] !== 13) q++;
        if(q >= n) break;                                           // the line goes on in the next piece, or the file ends in a code without a value
        e0 = q; if(W[q] === 13){ if(q + 1 >= n && !last) break; if(q + 1 < n && W[q + 1] === 10) q++; } q++;
        s1 = q; while(q < n && W[q] !== 10 && W[q] !== 13) q++;
        if(q >= n && !last) break;
        e1 = q; if(q < n){ if(W[q] === 13){ if(q + 1 >= n && !last) break; if(q + 1 < n && W[q + 1] === 10) q++; } q++; }
        var x = s0, neg, any = false, v = 0;
        while(x < e0 && (W[x] === 32 || W[x] === 9)) x++;
        neg = W[x] === 45; if(neg || W[x] === 43) x++;
        while(x < e0 && W[x] >= 48 && W[x] <= 57){ any = true; v = v * 10 + W[x] - 48; x++; }
        if(!any){ v = parseInt(IX.dec.decode(W.subarray(s0, e0)), 10); if(v !== v) throw fail("notdxf"); neg = false; }
        if(on(neg ? -v : v, W, s1, e1, base + s0)){ end = true; return true; }
        p = q;
      }
      if(p){ W.copyWithin(0, p, n); n -= p; base += p; }
      var now = Date.now(); if(now - t > 120){ t = now; say({k:"at", at:base}); }
      return false;
    });
    return end;
  }
  function num(b, s, e){
    var i = s, c, neg = false, m = 0, nd = 0, dp = 0, dot = false, any = false;
    while(i < e && (b[i] === 32 || b[i] === 9)) i++;
    c = b[i]; if(i < e && c === 45){ neg = true; i++; } else if(i < e && c === 43) i++;
    for(; i < e; i++){
      c = b[i];
      if(c >= 48 && c <= 57){ any = true; if(nd < 15){ m = m * 10 + c - 48; if(m > 0) nd++; if(dot) dp++; } else if(c !== 48 || !dot) return parseFloat(IX.dec.decode(b.subarray(s, e))); }
      else if(c === 46 && !dot) dot = true;
      else if(c === 69 || c === 101) return parseFloat(IX.dec.decode(b.subarray(s, e)));
      else break;
    }
    if(!any || dp > 22) return parseFloat(IX.dec.decode(b.subarray(s, e)));
    if(dp) m = m / P10[dp];
    return neg ? -m : m;
  }
  function word(b, s, e){ return IX.dec.decode(b.subarray(s, e)); }
  // Names (layers, blocks, kinds of object) as numbers: each is made into text once.
  function Names(esc){
    var L = [], M = new Map(), K = 1024, cb = new Array(K), ci = new Int32Array(K);
    return {L:L, id:function(n){ var i = M.get(n); if(i === undefined){ i = L.length; L.push(n); M.set(n, i); } return i; }, has:function(n){ return M.has(n) ? M.get(n) : -1; },
      get:function(b, s, e){
        var n = e - s, h = n, i, c;
        for(i = s; i < e; i++) h = (h * 31 + b[i]) | 0;
        h = (h ^ (h >>> 10)) & (K - 1); c = cb[h];
        if(c && c.length === n){ for(i = 0; i < n && c[i] === b[s + i]; i++); if(i === n) return ci[h]; }
        var t = word(b, s, e);
        if(esc && t.indexOf("\\U+") >= 0) t = t.replace(/\\U\+([0-9A-Fa-f]{4})/g, function(m, x){ return String.fromCharCode(parseInt(x, 16)); });
        i = this.id(t.trim()); cb[h] = b.slice(s, e); ci[h] = i; return i;
      }};
  }

  // ── one object as it goes by: its layer, its points, its box ──
  var kind = 0, lay = -1, ps = 0, inv = 0, np = 0, cv = 0, bx0, by0, bx1, by1, px = [0, 0, 0, 0], has = new Uint8Array(80), val = new Float64Array(80), tl = new Int32Array(80), tn = 0,
    nm2 = -1, neg = false, h72 = 0, hN = 0, emb = false, mh = null, gl = 0, gx = "", gt = null, m15 = 0, m25 = 0, m16 = 1, m26 = 1, m46 = 0, fx = 0, fy = 0, lx = 0, ly = 0, tx = null, segs = null, bu = 0, ncp = 0, nfp = 0, nkn = 0, tLen = 0, tPar = 0;
  function start(k){
    kind = k; lay = -1; ps = 0; inv = 0; np = 0; cv = 0; bx0 = by0 = Infinity; bx1 = by1 = -Infinity; nm2 = -1; neg = false; h72 = 0; hN = 0; emb = false; mh = null; gl = 0; gx = ""; gt = null; m15 = m25 = m46 = 0; m16 = m26 = 1; tx = null; bu = 0; ncp = nfp = nkn = tLen = tPar = 0;
    while(tn) has[tl[--tn]] = 0;
    if(segs) segs.length = 0;
  }
  function grow(x, y){ if(x < bx0) bx0 = x; if(x > bx1) bx1 = x; if(y < by0) by0 = y; if(y > by1) by1 = y; }
  function arcBox(x0, y0, x1, y1, b){ var d = Math.hypot(x1 - x0, y1 - y0) * Math.max(1, Math.abs(b)) / 2, x = (x0 + x1) / 2, y = (y0 + y1) / 2; grow(x - d, y - d); grow(x + d, y + d); }
  function vtx(x, y){
    if(np){ if(segs) segs.push(lx, ly, x, y); if(bu){ cv += Math.max(2, Math.ceil(Math.abs(4 * Math.atan(bu)) / (Math.PI / 24))) - 1; arcBox(lx, ly, x, y, bu); } }
    else { fx = x; fy = y; }
    lx = x; ly = y; np++; bu = 0; grow(x, y);
  }
  var V = function(c, d){ return has[c] ? val[c] : d; };
  // a pair of the object's own; wantT: its text is wanted
  function part(c, b, s, e, wantT){
    if(emb) return;
    var y;
    if(kind === 22){ if(c === 301){ gl = -1; return; } if(gl < 0 && c >= 10 && c <= 23) return; }      // after its content a multileader holds sizes (10: the scale of its block), no places
    if(c >= 10 && c <= 13){ px[c - 10] = num(b, s, e); return; }
    // v350: the picture of an object of another program; the blocks and the place of a multileader
    if(kind === 0 || kind === 24){ if(c === 160 || c === 92){ if(!gx) gl = 2 * (num(b, s, e) || 0); return; } if(c === 310 && gl > 0){ var hx = word(b, s, e).trim().slice(0, gl); gx += hx; gl -= hx.length; kind = 24; return; } }
    if(kind === 22){
      if(c >= 341 && c <= 345 && c !== 343){ var h = word(b, s, e).trim().toUpperCase(); if(h && h !== "0") (mh || (mh = {}))[c === 344 ? "b" + h : h] = 1; return; }
      if(c === 15) m15 = num(b, s, e); else if(c === 25) m25 = num(b, s, e); else if(c === 16) m16 = num(b, s, e) || 1; else if(c === 26) m26 = num(b, s, e) || 1; else if(c === 46) m46 = num(b, s, e) || 0;
    }
    if(c >= 20 && c <= 23){
      var k = c - 20, x = px[k]; y = num(b, s, e);
      if(x !== x) x = 0; if(y !== y) y = 0;
      if(kind === 2 || kind === 16){ if(k === 0) vtx(x, y); return; }
      if(kind === 9){ if(k === 0){ vtx(x, y); ncp++; } else if(k === 1) nfp++; return; }
      if(kind === 19){ if(k === 0){ if(hN++) grow(x, y); } else if(k === 1 && h72 !== 3) grow(x, y); return; }
      if(kind === 25){ if(k === 1) vtx(x, y); return; }                       // a multiline goes through its codes 11
      if(kind === 26 && k === 2){ if(!has[12]){ has[12] = has[22] = 1; tl[tn++] = 12; tl[tn++] = 22; val[12] = x; val[22] = y; } return; }
      if(kind === 26 && k === 3){ if(!has[13]){ has[13] = has[23] = 1; tl[tn++] = 13; tl[tn++] = 23; val[13] = x; val[23] = y; } return; }
      if(k && (kind === 8 || kind === 11 || kind === 15 || kind === 22 || kind === 13 || kind === 26 || kind === 27)){ if(k === 1 && !has[21]){ has[21] = 1; tl[tn++] = 21; val[21] = y; has[11] = 1; tl[tn++] = 11; val[11] = x; } return; }
      if(k === 2 && kind === 14) return;
      if(kind === 0 || kind === 3 || kind === 24) return;
      if(kind === 1 && k === 1 && np){ if(segs) segs.push(lx, ly, x, y); }
      if((kind === 17 || kind === 18) && k && segs) segs.push(lx, ly, x, y);
      if(!np){ fx = x; fy = y; }
      lx = x; ly = y; np++; grow(x, y); return;
    }
    if(c === 8){ if(lay < 0) lay = IX.lay.get(b, s, e); return; }
    if(c === 2){ if(nm2 < 0) nm2 = IX.blk.get(b, s, e); return; }
    if(c === 230){ neg = num(b, s, e) < 0; return; }
    if(c === 101 && kind === 11){ emb = true; return; }
    if((c === 1 || c === 3) && kind === 11) for(tLen += e - s, y = s + 1; y < e; y++) if(b[y] === 80 && b[y - 1] === 92) tPar++;
    if((c === 1 || c === 3) && wantT){ if(!tx || c === 1) tx = (tx && c === 1 ? tx : "") + word(b, s, Math.min(e, s + 400)); return; }
    if(c === 42 && kind === 2){ bu = num(b, s, e); return; }
    if(c === 40 && kind === 9){ nkn++; return; }
    if(c === 72 && kind === 19){ h72 = num(b, s, e); return; }
    if(c >= 40 && c < 80 && !has[c]){ has[c] = 1; tl[tn++] = c; val[c] = num(b, s, e); }
  }
  // the object is complete: its box, and how many points it draws (as _dwDxfCore would count them)
  function close(){
    var n = 0, r, a0, a1, i, a;
    ps = V(67, 0) === 1 ? 1 : 0; inv = V(60, 0) === 1 ? 1 : 0;
    switch(kind){
      case 1: n = 2; break;
      case 2: if(np > 1){ n = np + cv; if((V(70, 0) & 1) && segs) segs.push(lx, ly, fx, fy); if(bu && (V(70, 0) & 1)) arcBox(lx, ly, fx, fy, bu); } break;
      case 6: case 7: r = Math.abs(V(40, 0)); if(!(r > 0)) break;
        a0 = kind === 7 ? V(50, 0) : 0; a1 = kind === 7 ? V(51, 360) : 360; while(a1 <= a0) a1 += 360;
        n = kind === 6 ? 48 : Math.max(2, Math.ceil((a1 - a0) / 7.5)) + 1;
        grow(fx - r, fy - r); grow(fx + r, fy + r);
        if(segs) for(i = 0; i < 6; i++){ a = (a0 + (a1 - a0) * i / 6) * Math.PI / 180; r0 = (a0 + (a1 - a0) * (i + 1) / 6) * Math.PI / 180; segs.push(fx + r * Math.cos(a), fy + r * Math.sin(a), fx + r * Math.cos(r0), fy + r * Math.sin(r0)); }
        var r0; break;
      case 8: r = Math.hypot(V(11, 1), V(21, 0)); n = 64; grow(fx - r, fy - r); grow(fx + r, fy + r); if(segs) segs.push(fx - V(11, 0), fy - V(21, 0), fx + V(11, 0), fy + V(21, 0)); break;
      case 9: n = ncp >= 2 ? (nkn === ncp + V(71, 3) + 1 ? Math.min(400, Math.max(8, ncp * 8)) + 1 : ncp) : nfp; break;
      case 11: if(np){ r = V(40, 0) * 1.7 * (2 + tPar + (V(41, 0) > 0 ? tLen * V(40, 0) / V(41, 0) : 0)) + Math.max(0, V(41, 0)); grow(fx - r, fy - r); grow(fx + r, fy + r); } break;      // about the room its lines take
      case 16: n = np; break;
      case 17: case 18: n = 4; break;
      // v350
      case 22: n = np + 5; r = 0; if(np) for(i = 0; i < 1; i++) grow(fx, fy); if(m15 || m25) grow(m15, m25); break;
      case 24: if(!gt) gt = _dwCxProxy(gx); gt.forEach(function(q){ var p = q.p, j; if(!p){ if(!np){ fx = q.x; fy = q.y; np = 1; } grow(q.x, q.y); return; } n += p.length / 2; if(!np){ fx = p[0]; fy = p[1]; np = 1; } for(j = 0; j < p.length; j += 2){ grow(p[j], p[j + 1]); if(segs && j) segs.push(p[j - 2], p[j - 1], p[j], p[j + 1]); } if(segs && q.z) segs.push(p[p.length - 2], p[p.length - 1], p[0], p[1]); }); break;
      case 25: n = np * 2; break;
      case 26: if(np){ var w1 = V(13, 1), h1 = V(23, 1); if(tyNow === "OLE2FRAME") grow(V(11, fx), V(21, fy)); else for(i = 0; i < 4; i++) grow(fx + V(11, 0) * w1 * (i & 1) + V(12, 0) * h1 * (i >> 1), fy + V(21, 0) * w1 * (i & 1) + V(22, 0) * h1 * (i >> 1)); n = 5; } break;
      case 27: n = 2; break;
    }
    if(neg && !NOOCS[kind] && bx1 >= bx0){ i = bx0; bx0 = -bx1; bx1 = -i; fx = -fx; if(segs) for(i = 0; i < segs.length; i += 2) segs[i] = -segs[i]; }
    return n;
  }

  // ── what a look through the file leaves: counts and a sample of its lines ──
  // Lines are sampled by their length, so that the few long ones (walls, frames) are all there and the many
  // short ones stand for the rest; w says how many each stands for.
  function Sample(K){
    var B = [], seed = 0x2545F491;
    return {B:B, add:function(x0, y0, x1, y1, l, k){
      var d = Math.hypot(x1 - x0, y1 - y0); if(!(d > 0) || d === Infinity) return;
      var i = Math.max(0, Math.min(79, Math.floor(Math.log2(d)) + 40)), b = B[i], j;
      if(!b) b = B[i] = {n:0, m:0, s:new Float64Array(64 * 4), l:new Int32Array(64), k:new Int32Array(64)};
      b.n++;
      if(b.m < K){
        j = b.m++;
        if(j >= b.l.length){ var c = Math.min(K, b.l.length * 2), s2 = new Float64Array(c * 4), l2 = new Int32Array(c), k2 = new Int32Array(c); s2.set(b.s); l2.set(b.l); k2.set(b.k); b.s = s2; b.l = l2; b.k = k2; }
      } else { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; j = (seed >>> 0) % b.n; if(j >= K) return; }
      b.s[4 * j] = x0; b.s[4 * j + 1] = y0; b.s[4 * j + 2] = x1; b.s[4 * j + 3] = y1; b.l[j] = l; b.k[j] = k;
    }};
  }
  function Tall(){ return {L:[], min:0, add:function(o){ if(o.h <= this.min || !(o.h > 0)) return; this.L.push(o); if(this.L.length > 600){ this.L.sort(function(a, b){ return b.h - a.h; }); this.L.length = 300; this.min = this.L[299].h; } }}; }
  function tal(T, l){ var t = T[l]; if(!t) t = T[l] = {e:0, v:0, t:0, h:0, o:0, b:0}; return t; }

  var tyNow = "";                                                             // the kind of the object, as the file names it
  // ── first look ──
  async function scan(src, LK){                                                // LK (v351): a closer look, see look()
    SRC = src;
    var size = src.zip ? src.zip.u : src.file.size, t0 = Date.now();
    IX = {dec:new TextDecoder("utf-8", {ignoreBOM:true}), hdr:{ins:0, ver:"", cp:"", lts:1}, lay:Names(true), blk:Names(true), typ:Names(false), layT:{}, B:[], size:size, secs:{}, skip:{}, top:new Map(), topI:new Set(), nEnt:0, bh:{}, xref:{}, obj:null, mk:0};
    var K = [], S = LK ? LK.top : Sample(5000), SB = LK ? LK.blk : Sample(3000), TT = Tall(), TB = Tall(), NM = [], own = [], refs = [], nref = 0, REF = LK ? 500000 : 60000, sec = "", want = 0, hv = "", cur = null, tab = "", lr = null, L0 = IX.lay.id("0"), par = null, seed = 88172645;
    segs = [];
    function flush(){
      // the object before this one is done
      if(kind < 0) return;
      var k = kind, B = cur ? cur : null;
      if(k === 4){ if(par && !(V(70, 0) & 16)){ vtxOf(); } start(-1); return; }
      if(k === 5){ endPoly(); start(-1); return; }
      if(par) endPoly();
      if(k === 3){ par = {l:lay < 0 ? L0 : lay, ps:V(67, 0) === 1, inv:V(60, 0) === 1, f:V(70, 0) | 0, neg:neg && !(V(70, 0) & 8), n:0, c:0, s:[], b:[Infinity, Infinity, -Infinity, -Infinity], lx:0, ly:0, fx:0, fy:0, bu:0}; start(-1); return; }
      var n = close(), l = lay < 0 ? L0 : lay;
      if(B ? false : ps){ IX.skip["paper space"] = (IX.skip["paper space"] || 0) + 1; start(-1); return; }
      if(inv || k === 21){ if((k === 13 || k === 14 || k === 15) && nm2 >= 0) (B ? B.ci : IX.topI).add(nm2 * 65536 + l); if(k === 22 && mh) for(var mi in mh){ var iv = IX.bh[mi.charAt(0) === "b" ? mi.slice(1) : mi]; if(iv !== undefined) (B ? B.ci : IX.topI).add(iv * 65536 + l); } start(-1); return; }      // out of sight, but the editable drawing keeps it, with its block
      count(k, l, n, B);
      if(k === 13 || k === 14 || k === 15) ref(k, l, B);
      if(k === 26 || k === 25) IX.mk++;                                       // the OBJECTS part is wanted: what lies over what, line ends, names of pictures
      if(k === 11 && (V90 & 3)) IX.mk++;
      // v350: the arrow and the block of a multileader
      if(k === 22 && mh) for(var mk in mh){ var id = IX.bh[mk.charAt(0) === "b" && IX.bh[mk] === undefined ? mk.slice(1) : mk]; if(id === undefined) continue; if(mk.charAt(0) === "b" && (m15 || m25)){ nm2 = id; ref(22, l, B); } else { var am = B ? B.c : IX.top, ak = id * 65536 + l; am.set(ak, (am.get(ak) || 0) + 1); } }
      if(B){ if(bx1 >= bx0){ if(bx0 < B.b[0]) B.b[0] = bx0; if(by0 < B.b[1]) B.b[1] = by0; if(bx1 > B.b[2]) B.b[2] = bx1; if(by1 > B.b[3]) B.b[3] = by1; } }
      if(LK) LK.obj(k, l, B ? B.id : -1, fx, fy, V(40, 0), tx, V(50, 0), V(51, 360));
      if(k !== 19 && k !== 14 && !(LK && (k === 6 || k === 7))) for(var i = 0; i < segs.length; i += 4) (B ? SB : S).add(segs[i], segs[i + 1], segs[i + 2], segs[i + 3], l, B ? B.id : -1);
      if((k === 10 || k === 11 || k === 12) && tx && V(40, 0) > 0) (B ? TB : TT).add({x:fx, y:fy, h:V(40, 0), s:tx.slice(0, 160), l:l, b:B ? B.id : -1, m:k === 11});
      // v350: words that name a drawing ("GROUND FLOOR PLAN"), of whatever height: a title block's are no larger than its other texts
      if((k === 10 || k === 11 || k === 12) && tx && tx.length < 140 && NM.length < 12000 && _dwShWord(tx)) NM.push({x:fx, y:fy, h:V(40, 0) || 0, s:tx, b:B ? B.id : -1, m:k === 11});
      start(-1);
    }
    function vtxOf(){
      var P = par, x = P.neg ? -fx : fx, y = fy, b = V(42, 0);
      if(!np || ((V(70, 0) & 192) === 128)) return;                              // v350: the faces of a mesh have no place of their own
      if(P.n && !(P.f & 80)){ P.s.push(P.lx, P.ly, x, y); if(P.bu) wide(P, x, y); if(P.bu) P.c += Math.max(2, Math.ceil(Math.abs(4 * Math.atan(P.bu)) / (Math.PI / 24))) - 1; } else if(!P.n){ P.fx = x; P.fy = y; }
      if(x < P.b[0]) P.b[0] = x; if(y < P.b[1]) P.b[1] = y; if(x > P.b[2]) P.b[2] = x; if(y > P.b[3]) P.b[3] = y;
      P.lx = x; P.ly = y; P.n++; P.bu = b;
      if(P.s.length > 40000){ for(var i = 0; i < P.s.length; i += 4) (cur ? SB : S).add(P.s[i], P.s[i + 1], P.s[i + 2], P.s[i + 3], P.l, cur ? cur.id : -1); P.s.length = 0; }
    }
    function wide(P, x, y){ var k = [bx0, by0, bx1, by1]; bx0 = P.b[0]; by0 = P.b[1]; bx1 = P.b[2]; by1 = P.b[3]; arcBox(P.lx, P.ly, x, y, P.bu); P.b = [bx0, by0, bx1, by1]; bx0 = k[0]; by0 = k[1]; bx1 = k[2]; by1 = k[3]; }
    function endPoly(){
      var P = par; par = null; if(!P || P.inv) return;
      if(P.ps && !cur){ IX.skip["paper space"] = (IX.skip["paper space"] || 0) + 1; return; }
      if(P.f & 80){ if(!P.n) return; P.c = P.n; P.f &= ~1; P.bu = 0; }                // v350: a mesh is drawn as its edges
      if(P.f & 1){ P.s.push(P.lx, P.ly, P.fx, P.fy); if(P.bu) wide(P, P.fx, P.fy); }
      count(2, P.l, P.n > 1 ? P.n + P.c : 0, cur);
      for(var i = 0; i < P.s.length; i += 4) (cur ? SB : S).add(P.s[i], P.s[i + 1], P.s[i + 2], P.s[i + 3], P.l, cur ? cur.id : -1);
      if(cur && P.n){ var b = cur.b; if(P.b[0] < b[0]) b[0] = P.b[0]; if(P.b[1] < b[1]) b[1] = P.b[1]; if(P.b[2] > b[2]) b[2] = P.b[2]; if(P.b[3] > b[3]) b[3] = P.b[3]; }
    }
    function count(k, l, n, B){
      var t = tal(B ? B.t : own, l), K0 = B ? B.sk || (B.sk = {}) : IX.skip;
      if(k === 23) return;
      if(k === 0 || (k === 24 && !gt.length)){ K0[tyName] = (K0[tyName] || 0) + 1; return; }
      if(k === 26 && tyName !== "WIPEOUT") K0[tyName] = (K0[tyName] || 0) + 1;      // its frame shows, what is in it does not
      t.e++; t.v += n; if(k === 10 || k === 11 || k === 12 || k === 22) t.t++; else if(k === 19) t.h++; else if(k === 20) t.o++;
      if(k === 13 || k === 14 || k === 15) t.b++;
      if(!B) IX.nEnt++;
    }
    function ref(k, l, B){
      if(nm2 < 0 || !IX.blk.L[nm2]) return;
      var cols = 1, rows = 1, R;
      if(k === 13){ cols = Math.min(200, Math.max(1, V(70, 1) | 0)); rows = Math.min(200, Math.max(1, V(71, 1) | 0)); }
      var key = nm2 * 65536 + l, M = B ? B.c : IX.top;
      M.set(key, (M.get(key) || 0) + cols * rows);
      if(k === 14){ R = [nm2, l, 0, 0, 1, 1, 0, 0, 1, 1, 0, 0, 1]; }
      else if(k === 15) R = [nm2, l, fx, fy, 1, 1, Math.atan2(V(21, 0), V(11, 1)), 0, 1, 1, 0, 0, 0];
      else if(k === 22) R = [nm2, l, m15, m25, m16, m26, m46, 0, 1, 1, 0, 0, 0];
      else R = [nm2, l, fx, fy, V(41, 1), V(42, 1), V(50, 0) * Math.PI / 180, neg ? 1 : 0, cols, rows, V(44, 0), V(45, 0), 0];
      if(B){ if(B.r.length < 4000) B.r.push(R); return; }
      nref++;
      if(refs.length < REF) refs.push(R); else { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; var j = (seed >>> 0) % nref; if(j < REF) refs[j] = R; }
    }
    var tyName = "", V90 = 0, br = null, OB = null, obE = 0;
    start(-1); kind = -1;
    await pairs(0, size, function(c, b, s, e, at){
      if(sec === "OBJECTS"){                                                   // v350
        if(c === 0){ var on = word(b, s, e).trim(); objDone(); if(on === "ENDSEC" || on === "EOF" || at - obE > 100663296) return true; OB = on === "SORTENTSTABLE" || on === "MLINESTYLE" || on === "IMAGEDEF" ? {C:[0], S:[on]} : null; return false; }
        if(OB && (c === 331 || c === 5 || c === 2 || c === 70 || c === 1)){ OB.C.push(c); OB.S.push(word(b, s, e)); }
        return false;
      }
      if(c === 0){
        var ty = IX.typ.get(b, s, e), nm = IX.typ.L[ty];
        if(sec === "BLOCKS" || sec === "ENTITIES"){ flush(); V90 = 0; }
        else if(lr){ layDone(); }
        else if(br){ recDone(); }
        if(nm === "SECTION"){ want = 1; return false; }
        if(nm === "ENDSEC"){ if(sec === "ENTITIES" || sec === "BLOCKS"){ if(par) endPoly(); } if(sec) IX.secs[sec].e = at; sec = ""; if(IX.secs.ENTITIES && IX.mk && at < size - 40){ kind = -1; obE = at; return false; } return IX.secs.ENTITIES ? true : false; }
        if(nm === "EOF") return true;
        if(sec === "TABLES"){ if(nm === "LAYER") lr = {n:null, c:7, f:0}; else if(nm === "BLOCK_RECORD") br = {h:"", n:null}; return false; }
        if(sec === "BLOCKS"){
          if(nm === "BLOCK"){ cur = {id:-1, bx:0, by:0, f:0, h:true, a:at, z:0, t:[], c:new Map(), ci:new Set(), r:[], b:[Infinity, Infinity, -Infinity, -Infinity]}; return false; }
          if(nm === "ENDBLK"){ if(par) endPoly(); if(cur){ cur.z = at; if(cur.id >= 0) IX.B[cur.id] = cur; } cur = null; kind = -1; return false; }
          if(cur) cur.h = false; else return false;
          cur.k = (cur.k || 0) + 1;
        }
        if(sec === "BLOCKS" || sec === "ENTITIES"){ if(K[ty] === undefined) K[ty] = KIND[nm] || 0; tyName = tyNow = nm; start(K[ty]); }
        return false;
      }
      if(want === 1){ want = 0; sec = c === 2 ? word(b, s, e).trim() : ""; if(sec) IX.secs[sec] = {a:at, e:size}; return false; }
      if(c === 90 && kind === 11 && !emb) V90 = num(b, s, e) | 0;
      if(sec === "ENTITIES"){ if(kind >= 0) part(c, b, s, e, true); return false; }
      if(sec === "BLOCKS"){
        if(cur && cur.h){ if(c === 2) cur.id = IX.blk.get(b, s, e); else if(c === 10) cur.bx = num(b, s, e) || 0; else if(c === 20) cur.by = num(b, s, e) || 0; else if(c === 70) cur.f = num(b, s, e) | 0; else if(c === 1 && !cur.xp) cur.xp = word(b, s, e).trim(); return false; }
        if(cur && kind >= 0) part(c, b, s, e, true);
        return false;
      }
      if(sec === "TABLES" && br){ if(c === 5 && !br.h) br.h = word(b, s, e).trim().toUpperCase(); else if(c === 2 && br.n === null) br.n = IX.blk.get(b, s, e); return false; }
      if(sec === "TABLES"){ if(lr){ if(c === 2) lr.n = IX.lay.L[IX.lay.get(b, s, e)]; else if(c === 62) lr.c = parseInt(word(b, s, e), 10) || 7; else if(c === 70) lr.f = parseInt(word(b, s, e), 10) || 0; } return false; }
      if(sec === "HEADER"){
        if(c === 9){ hv = word(b, s, e).trim(); return false; }
        if(hv === "$INSUNITS" && c === 70) IX.hdr.ins = parseInt(word(b, s, e), 10) || 0;
        else if(hv === "$ACADVER" && c === 1) IX.hdr.ver = word(b, s, e).trim();
        else if(hv === "$DWGCODEPAGE" && c === 3) IX.hdr.cp = word(b, s, e).trim();
        else if(hv === "$LTSCALE" && c === 40) IX.hdr.lts = num(b, s, e) || 1;
      }
      return false;
    }, function(W, n){
      var h = "", i; for(i = 0; i < Math.min(22, n); i++) h += String.fromCharCode(W[i]);
      if(h.indexOf("AutoCAD Binary DXF") === 0) throw fail("binary");
      if(/^AC10\d\d/.test(h)) throw fail("isdwg");
      var top = IX.dec.decode(W.subarray(0, Math.min(n, 160000))).slice(0, 40000);
      var vm = /\$ACADVER\s*\r?\n\s*1\s*\r?\n\s*(AC\d+)/.exec(top), cpm = /\$DWGCODEPAGE\s*\r?\n\s*3\s*\r?\n\s*ANSI_(\d+)/i.exec(top);
      if(vm && vm[1] < "AC1021" && cpm){ try{ IX.dec = new TextDecoder("windows-" + cpm[1]); }catch(e){} }
      return W[0] === 0xEF && W[1] === 0xBB && W[2] === 0xBF ? 3 : 0;
    });
    if(sec === "ENTITIES"){ IX.short = 1; flush(); if(par) endPoly(); }                       // a file cut short: what is there counts
    objDone();
    function objDone(){ if(!OB) return; var o = OB; OB = null; IX.obj = _dwCxObjs(o.C, function(i){ return o.S[i]; }, 0, o.C.length, IX.obj); }
    function recDone(){ if(br.h && br.n !== null) IX.bh[br.h] = br.n; br = null; }
    function layDone(){ if(lr.n !== null) IX.layT[lr.n] = {c:Math.abs(lr.c) || 7, on:lr.c >= 0 && !(lr.f & 1)}; lr = null; }
    if(!IX.secs.ENTITIES) throw fail(Object.keys(IX.secs).length ? "noentities" : "notdxf");
    segs = null;
    if(LK) return LK.end(refs, L0, t0);
    return summary(S, SB, TT, TB, own, refs, nref, L0, Date.now() - t0, NM);
  }
  // A block's box, layers and parts, with the blocks inside it. "0" stands for the layer the block is put on.
  function blkOf(id, stack){
    var B = IX.B[id]; if(!B || ((B.f & 12) && !B.k)) return null;             // v350: a linked drawing whose objects are in the file is drawn
    if(B.all) return B;
    if(stack.indexOf(id) >= 0 || stack.length > 12) return null;
    var st = stack.concat([id]), L0 = 0, all = [];
    B.t.forEach(function(t, l){ all[l] = {e:t.e, v:t.v, t:t.t, h:t.h, o:t.o, b:t.b}; });
    B.sa = Object.assign({}, B.sk); B.xa = {};
    B.c.forEach(function(n, key){
      var ci = Math.floor(key / 65536), c = blkOf(ci, st), l = key % 65536; if(!c){ if(IX.B[ci] && (IX.B[ci].f & 12)) B.xa[ci] = (B.xa[ci] || 0) + n; return; }
      Object.keys(c.sa).forEach(function(q){ B.sa[q] = (B.sa[q] || 0) + c.sa[q] * n; }); Object.keys(c.xa).forEach(function(q){ B.xa[q] = (B.xa[q] || 0) + c.xa[q] * n; });
      c.all.forEach(function(t, k){ var q = tal(all, k === L0 ? l : k); q.e += t.e * n; q.v += t.v * n; q.t += t.t * n; q.h += t.h * n; q.o += t.o * n; q.b += t.b * n; });
    });
    B.box = B.b.slice();
    B.r.forEach(function(R){ var x = refBox(R, st); if(x) for(var i = 0; i < 4; i++) B.box[i] = i < 2 ? Math.min(B.box[i], x[i]) : Math.max(B.box[i], x[i]); });
    B.all = all;
    return B;
  }
  function refM(R){ // [a b c d e f]: a point of the block to where it is drawn
    var B = IX.B[R[0]]; if(R[12]) return [1, 0, 0, 1, 0, 0];
    var c = Math.cos(R[6]), s = Math.sin(R[6]), g = R[7] ? -1 : 1;
    var a = g * c * R[4], b = s * R[4], d = -g * s * R[5], e = c * R[5];
    return [a, b, d, e, R[2] - a * B.bx - d * B.by, R[3] - b * B.bx - e * B.by];
  }
  function refBox(R, st){
    var B = blkOf(R[0], st || []); if(!B || !(B.box[2] >= B.box[0])) return null;
    var M = refM(R), b = B.box, o = [Infinity, Infinity, -Infinity, -Infinity], c = Math.cos(R[6]), s = Math.sin(R[6]), g = R[7] ? -1 : 1;
    [[b[0], b[1]], [b[2], b[1]], [b[0], b[3]], [b[2], b[3]]].forEach(function(p){
      [[0, 0], [(R[8] - 1) * R[10], (R[9] - 1) * R[11]]].forEach(function(q){
        var x = M[0] * p[0] + M[2] * p[1] + M[4] + g * (q[0] * c - q[1] * s), y = M[1] * p[0] + M[3] * p[1] + M[5] + q[0] * s + q[1] * c;
        if(x < o[0]) o[0] = x; if(x > o[2]) o[2] = x; if(y < o[1]) o[1] = y; if(y > o[3]) o[3] = y;
      });
    });
    return o;
  }
  function summary(S, SB, TT, TB, own, refs, nref, L0, ms, NM){
    var n = IX.lay.L.length, T = [], i;
    own.forEach(function(t, l){ T[l] = {e:t.e, v:t.v, t:t.t, h:t.h, o:t.o, b:t.b, m:t.e}; });
    var used = new Set(), bobj = 0;
    IX.top.forEach(function(c, key){
      var id = Math.floor(key / 65536), l = key % 65536, B = blkOf(id, []), linked = function(q, k){ var X = IX.B[q], n = IX.blk.L[q]; if(!IX.xref[n]) IX.xref[n] = {p:X.xp || "", k:0}; IX.xref[n].k += k; };
      if(!B){ if(IX.B[id] && (IX.B[id].f & 12)) linked(id, c); else IX.skip["missing block"] = (IX.skip["missing block"] || 0) + (IX.B[id] ? 0 : c); return; }
      Object.keys(B.sa).forEach(function(q){ IX.skip[q] = (IX.skip[q] || 0) + B.sa[q] * c; }); Object.keys(B.xa).forEach(function(q){ linked(q, B.xa[q] * c); });
      B.all.forEach(function(t, k){ var q = T[k === L0 ? l : k]; if(!q) q = T[k === L0 ? l : k] = {e:0, v:0, t:0, h:0, o:0, b:0, m:0}; q.e += t.e * c; q.v += t.v * c; q.t += t.t * c; q.h += t.h * c; q.o += t.o * c; });
      var go = function(b){ if(used.has(b)) return; used.add(b); var Q = IX.B[b]; if(!Q) return; Q.t.forEach(function(t){ bobj += t.e; }); Q.c.forEach(function(v, k){ go(Math.floor(k / 65536)); }); }; go(id);
    });
    if(!IX.skip["missing block"]) delete IX.skip["missing block"];
    // the picture: the sampled lines of the sheet, and of the blocks where they stand
    var seg = [], lay = [], wt = [], tall = TT.L.slice(), byB = new Map();
    S.B.forEach(function(b){ var w = b.n / b.m; for(var j = 0; j < b.m; j++){ seg.push(b.s[4 * j], b.s[4 * j + 1], b.s[4 * j + 2], b.s[4 * j + 3]); lay.push(b.l[j]); wt.push(w); } });
    SB.B.forEach(function(b){ var w = b.n / b.m; for(var j = 0; j < b.m; j++){ var a = byB.get(b.k[j]); if(!a){ a = []; byB.set(b.k[j], a); } a.push([b.s[4 * j], b.s[4 * j + 1], b.s[4 * j + 2], b.s[4 * j + 3], b.l[j], w]); } });
    byB.forEach(function(a){ a.sort(function(p, q){ return Math.hypot(q[2] - q[0], q[3] - q[1]) - Math.hypot(p[2] - p[0], p[3] - p[1]); }); });
    var tallB = new Map(); TB.L.forEach(function(t){ var a = tallB.get(t.b); if(!a){ a = []; tallB.set(t.b, a); } if(a.length < 40) a.push(t); });
    var names = [], nmB = new Map(); NM.forEach(function(t){ if(t.b < 0) names.push(t); else { var a = nmB.get(t.b); if(!a){ a = []; nmB.set(t.b, a); } if(a.length < 60) a.push(t); } });
    var budget = 190000, rw = refs.length ? nref / refs.length : 1;
    // the longest-reaching references first, so that a floor kept in one block is drawn before its chairs
    var order = refs.map(function(R){ var B = blkOf(R[0], []); return [R, B && B.box[2] >= B.box[0] ? Math.hypot((B.box[2] - B.box[0]) * R[4], (B.box[3] - B.box[1]) * R[5]) : -1]; }).filter(function(q){ return q[1] >= 0; }).sort(function(a, b){ return b[1] - a[1]; });
    function put(id, M, l, w, depth, cap){
      var A = byB.get(id), B = IX.B[id], k = 0;
      if(A) for(; k < A.length && k < cap && budget > 0; k++){ var a = A[k]; budget--; seg.push(M[0] * a[0] + M[2] * a[1] + M[4], M[1] * a[0] + M[3] * a[1] + M[5], M[0] * a[2] + M[2] * a[3] + M[4], M[1] * a[2] + M[3] * a[3] + M[5]); lay.push(a[4] === L0 ? l : a[4]); wt.push(a[5] * w * A.length / Math.min(A.length, cap)); }
      var nr = B ? Math.min(B.r.length, cap) : 0, up = nr ? B.r.length / nr : 1;      // some of many, spread over them, each standing for its neighbours
      if(depth < 4 && B) for(k = 0; k < nr && budget > 0; k++){ var R = B.r[Math.floor(k * up)], m = IX.B[R[0]] ? refM(R) : null; if(m && blkOf(R[0], [])) put(R[0], [M[0] * m[0] + M[2] * m[1], M[1] * m[0] + M[3] * m[1], M[0] * m[2] + M[2] * m[3], M[1] * m[2] + M[3] * m[3], M[0] * m[4] + M[2] * m[5] + M[4], M[1] * m[4] + M[3] * m[5] + M[5]], R[1] === L0 ? l : R[1], w * up * R[8] * R[9], depth + 1, Math.max(4, cap >> 2)); }
      var nb = nmB.get(id); if(nb && names.length < 20000) nb.forEach(function(t){ names.push({x:M[0] * t.x + M[2] * t.y + M[4], y:M[1] * t.x + M[3] * t.y + M[5], h:t.h * Math.hypot(M[2], M[3]), s:t.s, m:t.m}); });
      var tb = tallB.get(id); if(tb && tall.length < 1500) tb.forEach(function(t){ tall.push({x:M[0] * t.x + M[2] * t.y + M[4], y:M[1] * t.x + M[3] * t.y + M[5], h:t.h * Math.hypot(M[2], M[3]), s:t.s, l:t.l === L0 ? l : t.l, m:t.m}); });
    }
    // every reference has its share, or what each part of the sheet holds would be judged wrong; the largest have more, for the picture
    var c0 = Math.max(2, Math.floor(90000 / Math.max(1, order.length))), c1 = Math.floor(90000 / Math.max(1, Math.min(order.length, 300)));
    order.forEach(function(q, j){ if(budget <= 0) return; put(q[0][0], refM(q[0]), q[0][1], rw * q[0][8] * q[0][9], 0, Math.min(20000, c0 + (j < 300 ? c1 : 0))); });
    var ox = Infinity, oy = Infinity, xs = [], ys = [], st = Math.max(1, Math.floor(seg.length / 4 / 60000));
    for(i = 0; i < seg.length; i += 4){ if(seg[i] < ox) ox = seg[i]; if(seg[i + 1] < oy) oy = seg[i + 1]; if((i / 4) % st === 0){ xs.push(seg[i], seg[i + 2]); ys.push(seg[i + 1], seg[i + 3]); } }
    if(!xs.length) tall.forEach(function(t){ xs.push(t.x); ys.push(t.y); });
    if(!xs.length) refs.forEach(function(R){ xs.push(R[2]); ys.push(R[3]); });
    if(!isFinite(ox)){ ox = xs.length ? Math.min.apply(null, xs.slice(0, 50000)) : 0; oy = ys.length ? Math.min.apply(null, ys.slice(0, 50000)) : 0; }
    var F = new Float32Array(seg.length); for(i = 0; i < seg.length; i += 4){ F[i] = seg[i] - ox; F[i + 1] = seg[i + 1] - oy; F[i + 2] = seg[i + 2] - ox; F[i + 3] = seg[i + 3] - oy; }
    tall.sort(function(a, b){ return b.h - a.h; });
    var layers = []; T.forEach(function(t, l){ var d = IX.layT[IX.lay.L[l]] || {c:7, on:true}; layers.push({n:IX.lay.L[l], i:l, c:d.c, on:d.on, e:t.e, v:t.v, t:t.t, h:t.h, o:t.o, m:t.m, b:t.b}); });
    if(!layers.length) throw fail("empty");
    return {hdr:IX.hdr, layers:layers, seg:F, lay:Uint32Array.from(lay), wt:Float32Array.from(wt), ox:ox, oy:oy, xs:Float64Array.from(xs), ys:Float64Array.from(ys),
      tall:tall.slice(0, 400), names:names, nEnt:IX.nEnt, short:IX.short || 0, skipped:IX.skip, xref:IX.xref, img:IX.obj ? IX.obj.img.slice(0, 200) : [], size:IX.size, blocks:used.size, blkObj:bobj, nref:nref, ms:ms};
  }

  // v351: a closer look at each drawing of a file: all of its lines, where the first look has a sample of them. From these come the
  // drawing's true edges, and what floors are laid over each other by: the lift, the stairs, the columns, the walls (_dwShGeo in 80).
  // o: {areas:[{a, p: a with room round it, fr}], u: units in a metre, keep: names of layers}
  async function look(o){
    var MAX = 3e6, tot = 0, BX = new Map(), keep = new Set(o.keep), A = o.areas, long = [], wide = Math.min.apply(null, A.map(function(q){ return Math.min(q.a[2] - q.a[0], q.a[3] - q.a[1]); })) * 0.6;
    function Buf(F){ return {n:0, m:1024, s:new F(4096), l:new Int32Array(1024), t:[], c:[], F:F}; }
    function push(b, x0, y0, x1, y1, l){
      if(b.n === b.m){ if(tot > MAX) return; var s = new b.F(b.m * 8), k = new Int32Array(b.m * 2); s.set(b.s); k.set(b.l); b.s = s; b.l = k; b.m *= 2; }
      var i = 4 * b.n; b.s[i] = x0; b.s[i + 1] = y0; b.s[i + 2] = x1; b.s[i + 3] = y1; b.l[b.n++] = l; tot++;
    }
    var P = A.map(function(q){ var b = Buf(Float32Array); b.x = q.p[0]; b.y = q.p[1]; return b; }), KL = [], last = 0;
    function on(l){ var k = KL[l]; return k === undefined ? (KL[l] = keep.has(IX.lay.L[l])) : k; }
    function In(p, x, y){ return x >= p[0] && x <= p[2] && y >= p[1] && y <= p[3]; }
    function at(x, y){ if(In(A[last].a, x, y)) return last; var i, w = -1; for(i = 0; i < A.length; i++){ if(In(A[i].a, x, y)) return (last = i); if(w < 0 && In(A[i].p, x, y)) w = i; } return w; }
    function line(x0, y0, x1, y1, l){
      var d = Math.hypot(x1 - x0, y1 - y0); if(!(d > 0) || d === Infinity) return;
      if(d > wide && long.length < 40000) long.push([x0, y0, x1, y1]);
      var i = at((x0 + x1) / 2, (y0 + y1) / 2); if(i >= 0) push(P[i], x0 - P[i].x, y0 - P[i].y, x1 - P[i].x, y1 - P[i].y, l);
    }
    function blk(id){ var b = BX.get(id); if(!b) BX.set(id, b = Buf(Float64Array)); return b; }
    var LK = {top:{add:function(x0, y0, x1, y1, l){ if(on(l)) line(x0, y0, x1, y1, l); }}, blk:{add:function(x0, y0, x1, y1, l, k){ if(Math.hypot(x1 - x0, y1 - y0) > 0) push(blk(k), x0, y0, x1, y1, l); }},
      obj:function(k, l, b, x, y, h, tx, a0, a1){
        var T = tx && (k === 10 || k === 11 || k === 12), C = (k === 6 || (k === 7 && ((a1 - a0) % 360 + 360) % 360 > 300)) && h > 0; if(!T && !C) return; if(T && tx.length > 60) return;
        var B, i; if(b >= 0) B = blk(b); else { if(C && !on(l)) return; i = at(x, y); if(i < 0) return; B = P[i]; x -= B.x; y -= B.y; }
        if(T){ if(B.t.length < 5000) B.t.push([x, y, h, tx, l]); } else if(B.c.length < 20000) B.c.push([x, y, h, l]);
      },
      end:function(refs, L0, t0){
        function put(id, M, l, d){
          var b = BX.get(id), B = IX.B[id], i, s, sc = Math.hypot(M[0], M[1]);
          if(b){
            for(i = 0; i < b.n && tot < MAX; i++){ s = b.l[i] === L0 ? l : b.l[i]; if(!on(s)) continue; var q = 4 * i, u = b.s; line(M[0] * u[q] + M[2] * u[q + 1] + M[4], M[1] * u[q] + M[3] * u[q + 1] + M[5], M[0] * u[q + 2] + M[2] * u[q + 3] + M[4], M[1] * u[q + 2] + M[3] * u[q + 3] + M[5], s); }
            b.t.forEach(function(t){ var x = M[0] * t[0] + M[2] * t[1] + M[4], y = M[1] * t[0] + M[3] * t[1] + M[5], k = at(x, y); if(k >= 0 && P[k].t.length < 5000) P[k].t.push([x - P[k].x, y - P[k].y, t[2] * sc, t[3], t[4]]); });
            b.c.forEach(function(t){ s = t[3] === L0 ? l : t[3]; if(!on(s)) return; var x = M[0] * t[0] + M[2] * t[1] + M[4], y = M[1] * t[0] + M[3] * t[1] + M[5], k = at(x, y); if(k >= 0 && P[k].c.length < 20000) P[k].c.push([x - P[k].x, y - P[k].y, t[2] * sc, s]); });
          }
          if(B && d < 6) B.r.forEach(function(R){ if(IX.B[R[0]] && blkOf(R[0], [])) each(R, function(m){ put(R[0], [M[0] * m[0] + M[2] * m[1], M[1] * m[0] + M[3] * m[1], M[0] * m[2] + M[2] * m[3], M[1] * m[2] + M[3] * m[3], M[0] * m[4] + M[2] * m[5] + M[4], M[1] * m[4] + M[3] * m[5] + M[5]], R[1] === L0 ? l : R[1], d + 1); }); });
        }
        function each(R, fn){ var m = refM(R), c = Math.cos(R[6]), s = Math.sin(R[6]), i, j; for(i = 0; i < Math.min(R[8], 60); i++) for(j = 0; j < Math.min(R[9], 60); j++){ var x = i * R[10], y = j * R[11]; fn([m[0], m[1], m[2], m[3], m[4] + (x * c - y * s), m[5] + (x * s + y * c)]); } }
        refs.forEach(function(R){
          if(tot > MAX || !IX.B[R[0]] || !blkOf(R[0], [])) return; var x = refBox(R); if(!x || !A.some(function(q){ return x[2] >= q.p[0] && x[0] <= q.p[2] && x[3] >= q.p[1] && x[1] <= q.p[3]; })) return;
          each(R, function(m){ put(R[0], m, R[1], 0); });
        });
        BX = null; var T = _dwShThru(long, A);
        return {ok:1, full:tot > MAX, ms:Date.now() - t0, thru:T, geo:P.map(function(b, i){ var g = null; try{ g = _dwShGeo(b, A[i], T, o.u); }catch(e){ g = {err:String(e && e.message || e)}; } P[i] = null; return g; })};
      }};
    return scan(SRC, LK);
  }

  // ── second look: only what was chosen ──
  // o: {keep:[layer names], area:[x0,y0,x1,y1] or null, mode:"cad"|"out"|"light", texts, hatch, fine, maxV, maxE, tol, min, clip: outlines end at the area, goal: points for light outlines, top: the largest thing they may leave out}
  // v350: areas:[{a, dx, dy, drop:[layer names], ex}] in place of area: one floor out of a file that holds several, and what lies over it: the
  // others are moved by dx, dy; what they have in common with the first comes in once (_dwShJoin in 80). ex: it makes the sheet larger
  async function load(o){
    var AA = o.areas || null, tag = new Map(), whose = new WeakMap(), wide = 0, drop = AA && AA.map(function(q){ var s = new Set(q.drop || []); return IX.lay.L.map(function(n){ return s.has(n); }); });
    var keep = new Set(o.keep), KL = IX.lay.L.map(function(n){ return keep.has(n); }), L0 = 0, cad = o.mode === "cad", A = AA ? AA[0].a : o.area, t0 = Date.now();
    // the blocks that are needed: those of a chosen layer, and those that hold something of a chosen layer
    var hold = new Map(), need = new Set();
    function holds(id){ if(hold.has(id)) return hold.get(id); hold.set(id, false); var B = blkOf(id, []), r = !!B && B.all.some(function(t, l){ return l !== L0 && KL[l]; }); hold.set(id, r); return r; }
    function take(id){ if(need.has(id) || !IX.B[id]) return; need.add(id); var f = function(k){ take(Math.floor(k / 65536)); }; IX.B[id].c.forEach(function(n, k){ f(k); }); IX.B[id].ci.forEach(f); }
    IX.topI.forEach(function(k){ if(KL[k % 65536]) take(Math.floor(k / 65536)); });
    IX.top.forEach(function(n, k){ var id = Math.floor(k / 65536); if(KL[k % 65536] || holds(id)) take(id); });
    // the pairs kept: codes, where each value starts, and the bytes
    var Q = {pairs:1, n:0, C:new Int32Array(1 << 18), A:new Uint32Array(1 << 18), E:null, b:new Uint8Array(1 << 22), dec:IX.dec}, bn = 0;
    _dwDxfVals(Q);
    var enc = new TextEncoder(), utf = new TextDecoder("utf-8", {ignoreBOM:true});
    function room(n){
      if(Q.n + 2 > Q.C.length){ var c = new Int32Array(Q.C.length * 2), a = new Uint32Array(Q.C.length * 2); c.set(Q.C); a.set(Q.A); Q.C = c; Q.A = a; }
      if(bn + n > Q.b.length){ var L = Math.max(Q.b.length * 2, bn + n + 1048576); if(L > 1.2e9) throw fail("mem"); var b2 = new Uint8Array(L); b2.set(Q.b.subarray(0, bn)); Q.b = b2; }
    }
    function add(c, b, s, e){ var n = e - s; room(n); Q.C[Q.n] = c; Q.A[Q.n] = bn; if(n) Q.b.set(n < b.length || s ? b.subarray(s, e) : b, bn); bn += n; Q.n++; Q.A[Q.n] = bn; }
    function addT(c, t){ var u = enc.encode(t); add(c, u, 0, u.length); }
    var JUNK = function(c){ return c === 100 || c === 102 || c === 330 || c === 360 || c === 347 || c === 390 || c >= 999; }, RAW = {14:1, 15:1, 19:1, 22:1, 0:1, 24:1, 25:1, 26:1, 27:1};
    addT(0, "SECTION"); addT(2, "HEADER"); addT(9, "$ACADVER"); addT(1, IX.hdr.ver); addT(9, "$DWGCODEPAGE"); addT(3, IX.hdr.cp); addT(9, "$INSUNITS"); addT(70, String(IX.hdr.ins)); addT(9, "$LTSCALE"); addT(40, String(IX.hdr.lts)); addT(0, "ENDSEC");
    var all = SRC.zip && SRC.zip.m !== 0, sT = IX.secs.TABLES, sB = IX.secs.BLOCKS, sE = IX.secs.ENTITIES, K = [], typ = IX.typ;
    if(sT){ addT(0, "SECTION"); addT(2, "TABLES"); await pairs(sT.a, sT.e, function(c, b, s, e, at){ if(at > sT.a && (!JUNK(c) || c === 1001 || c === 1005)) add(c, b, s, e); return false; }); addT(0, "ENDSEC"); }
    if(sB && need.size){
      addT(0, "SECTION"); addT(2, "BLOCKS");
      // the ranges of the needed blocks, near ones read in one go
      var R = []; need.forEach(function(id){ R.push([IX.B[id].a, IX.B[id].z, id]); }); R.sort(function(a, b){ return a[0] - b[0]; });
      var G = []; R.forEach(function(r){ var g = G[G.length - 1]; if(g && (all || r[0] - g.z < 1048576)){ g.z = r[1]; g.L.push(r); } else G.push({a:r[0], z:r[1], L:[r]}); });
      for(var gi = 0; gi < G.length; gi++){
        var g = G[gi], j = 0, k = 0, on = false;
        await pairs(g.a, g.z, function(c, b, s, e, at){
          if(on && at >= g.L[j][1]){ addT(0, "ENDBLK"); on = false; j++; }
          if(j >= g.L.length) return true;
          if(at < g.L[j][0]) return false;
          on = true;
          if(c === 0){ var ty = typ.get(b, s, e); if(K[ty] === undefined) K[ty] = KIND[typ.L[ty]] || 0; k = K[ty]; }
          if(!JUNK(c) || RAW[k]) add(c, b, s, e);
          return false;
        });
        if(on) addT(0, "ENDBLK");
        if(bn > o.maxB) throw fail("toomuch");
      }
      addT(0, "ENDSEC");
    }
    addT(0, "SECTION"); addT(2, "ENTITIES"); addT(0, "ENDSEC");
    // names of layers go through as text: which are kept is decided by name in the reader
    // light outlines: what is small is left out as it comes, and a little more of it each time there is too much for a phone
    var goal = o.goal / (AA ? AA.length : 1), Thin = o.mode !== "light" ? null : function(){ return {min:o.min, tol:o.tol, one:function(a){
        var X0 = Infinity, Y0 = Infinity, X1 = -Infinity, Y1 = -Infinity, k;
        for(k = 0; k < a.length; k += 2){ if(a[k] < X0) X0 = a[k]; if(a[k] > X1) X1 = a[k]; if(a[k + 1] < Y0) Y0 = a[k + 1]; if(a[k + 1] > Y1) Y1 = a[k + 1]; }
        if(Math.max(X1 - X0, Y1 - Y0) < this.min) return null;
        return a.length > 6 ? dwSimplify(a, this.tol) : a;
      }, more:function(P, L, less){
        for(var go = 0; go < 12; go++){
          if(this.min * 1.5 > Math.max(o.top || 0, o.min * 3)) return false;      // without what is that large it is no drawing any more
          this.min *= 1.5; this.tol *= 1.5;
          for(var i = 0, m = 0, n = 0, all = 0; i < P.length; i++){ var g = P[i], b = g.p.length / 2; if(g.f === 3){ P[m++] = g; continue; } var a = this.one(g.p); L[g.l].verts -= b; n -= b; if(!a) continue; g.p = a; b = a.length / 2; L[g.l].verts += b; n += b; all += b; P[m++] = g; }
          P.length = m; less(n); if(all <= goal * 0.8) return true;
        }
        return false;
      }}; }, thin = null, cores = (AA || [{a:A}]).map(function(q, i){
        var h = Thin && Thin(); if(h && !thin) thin = h;
        return _dwDxfCore(Q, {open:1, keep:keep, area:q.a, clip:o.clip, obj:IX.obj, maxVerts:cad ? 1e12 : h ? goal : o.maxV * 6, thin:h, mine:AA && function(n){ var t = tag.get(n); return !!t && t.i === i; }}); }),
      cc = cad ? _dwCadCore(Q, {open:1, obj:IX.obj, maxEnts:o.maxE * (AA ? 2 : 1) + 1, tag:AA && function(n, e){ whose.set(e, tag.get(n) || {i:0}); }}) : null, no = cores.find(function(c){ return !c.ok; }) || (cc && !cc.ok ? cc : null);
    if(no) throw fail(no.err || "read");
    var n0 = Q.n, b0 = bn, gs = n0, gb = b0, head = -1, hLay = -1, ch = false, hBox = null, hName = -1, hPs = 0, hArr = null, kept = 0, seen = 0, nv = 0, hl = 0, full = false;
    var xs = [], ys = [], stp = 1, cnt = 0, tb = [Infinity, Infinity, -Infinity, -Infinity], tnT = 0;
    segs = null;
    function sample(x, y){ if((cnt++ % stp) === 0){ xs.push(x); ys.push(y); if(xs.length > 300000){ var i, m = xs.length >> 1; for(i = 0; i < m; i++){ xs[i] = xs[2 * i]; ys[i] = ys[2 * i]; } xs.length = ys.length = m; stp *= 2; } } }
    function group(){
      // what came since the last object with a place of its own is complete: keep it or let it go
      if(head < 0) return;
      close();
      if(kind !== 4 && kind !== 5 && kind !== 12) grab(); else if(kind === 4 && np && (V(70, 0) & 192) !== 128){ var x = hNeg ? -fx : fx, y = fy, b = V(42, 0); bx0 = hBox[0]; by0 = hBox[1]; bx1 = hBox[2]; by1 = hBox[3]; grow(x, y); if(hP){ if(hP[2]) arcBox(hP[0], hP[1], x, y, hP[2]); if(b) arcBox(x, y, hP[3], hP[4], b); } hBox = [bx0, by0, bx1, by1]; hP = [x, y, b, hP ? hP[3] : x, hP ? hP[4] : y]; } else if(kind === 12 && !inv){ if(lay >= 0 && KL[lay]) ch = true; if(hArr && bx1 >= bx0){ if(!hAt) hAt = [Infinity, Infinity, -Infinity, -Infinity]; hAt = [Math.min(hAt[0], bx0), Math.min(hAt[1], by0), Math.max(hAt[2], bx1), Math.max(hAt[3], by1)]; } }
    }
    var gtN = 0, hNeg = false, hP = null, hAt = null;                                  // of a POLYLINE: its last corner with its arc, and the first
    function grab(){ gtN = gt ? gt.length : 0; if(kind === 24) head = 24; if(kind === 22 && mh){ hArr = null; for(var q in mh) if(q.charAt(0) === "b" && IX.bh[q] === undefined && IX.bh[q.slice(1)] !== undefined && (m15 || m25)) hArr = [IX.bh[q.slice(1)], lay < 0 ? L0 : lay, m15, m25, m16, m26, m46, 0, 1, 1, 0, 0, 0]; }
      hLay = lay < 0 ? L0 : lay; hBox = [bx0, by0, bx1, by1]; hPs = ps; hName = nm2; hNeg = neg && !(kind === 3 && (V(70, 0) & 8)); hP = null; hAt = null;
      if((head === 13 || head === 14 || head === 15) && nm2 >= 0 && IX.B[nm2]) hArr = head === 14 ? [nm2, hLay, 0, 0, 1, 1, 0, 0, 1, 1, 0, 0, 1] : head === 15 ? [nm2, hLay, fx, fy, 1, 1, Math.atan2(V(21, 0), V(11, 1)), 0, 1, 1, 0, 0, 0] : [nm2, hLay, fx, fy, V(41, 1), V(42, 1), V(50, 0) * Math.PI / 180, neg ? 1 : 0, Math.min(200, Math.max(1, V(70, 1) | 0)), Math.min(200, Math.max(1, V(71, 1) | 0)), V(44, 0), V(45, 0), 0]; }
    function settle(){
      if(head < 0) return;
      var ok = !hPs && (KL[hLay] || (cad ? false : ch) || ((head === 13 || head === 14 || head === 15) && hName >= 0 && holds(hName)));
      if(ok && cad && head === 19 && o.hatch === false) ok = false;
      if(ok && !cad && (head === 19 || head === 20)) ok = false;
      if(ok && (head === 0 || (head === 24 && !(gtN > 0)))) ok = false;
      if(ok && o.texts === false && (head === 10 || head === 11 || (head === 22 && cad))) ok = false;
      if(ok && A && head !== 27){
        var x = hBox;
        if(hArr){ var rb = refBox(hArr); if(rb) x = [Math.min(rb[0], hBox[0]), Math.min(rb[1], hBox[1]), Math.max(rb[2], hBox[2]), Math.max(rb[3], hBox[3])]; } if(hAt) x = [Math.min(x[0], hAt[0]), Math.min(x[1], hAt[1]), Math.max(x[2], hAt[2]), Math.max(x[3], hAt[3])];
        if(!AA) ok = x[2] >= A[0] && x[0] <= A[2] && x[3] >= A[1] && x[1] <= A[3];
        else {
          // of several drawings, the one its middle lies in; a frame around a whole row, or a road through all of them, is cut to the first it touches
          var mx = (x[0] + x[2]) / 2, my = (x[1] + x[3]) / 2, at = -1, q, z, i;
          for(i = 0; i < AA.length; i++){ q = AA[i].a; if(mx >= q[0] && mx <= q[2] && my >= q[1] && my <= q[3]){ at = i; break; } }
          for(i = 0; i < AA.length && at < 0; i++){ q = AA[i].a; if(x[2] >= q[0] && x[0] <= q[2] && x[3] >= q[1] && x[1] <= q[3]) at = i; }
          // v351: what only touches a floor, with its middle outside, belongs to the drawing beside it. A long line is cut below; a label with its arrow stays
          if(at >= 0 && AA[at].dv && (head < 10 || head > 18 || head === 13) && !(mx >= q[0] && mx <= q[2] && my >= q[1] && my <= q[3])){ q = AA[at].a; if(!(mx >= q[0] && mx <= q[2] && my >= q[1] && my <= q[3]) && Math.max(q[0] - x[0], q[1] - x[1], x[2] - q[2], x[3] - q[3]) <= 0.15 * Math.max(q[2] - q[0], q[3] - q[1])) at = -1; }
          ok = at >= 0 && !(drop[at][hLay] && !hArr);
          if(ok){
            q = AA[at].a; z = Math.max(q[2] - q[0], q[3] - q[1]); var out = Math.max(q[0] - x[0], q[1] - x[1], x[2] - q[2], x[3] - q[3]);
            if(at && hArr && out < 0.02 * z && x[2] - x[0] > 0.8 * (q[2] - q[0]) && x[3] - x[1] > 0.8 * (q[3] - q[1]) && drop[at].length && hName >= 0 && blkOf(hName, []) && blkOf(hName, []).all.reduce(function(n, t){ return n + t.e; }, 0) < 400) ok = false;      // the border as one block
            if(ok && hArr && out > 0.35 * z){ var wb = hName >= 0 ? blkOf(hName, []) : null, wn = 0; if(wb) wb.all.forEach(function(t){ wn += t.e + t.t; }); if(cad && wn < 400) ok = false; else wide++; }      // a frame around several sheets, put in as one block; or the whole file as one block
            if(ok && AA[at].dv && !hArr && ((x[2] - x[0] < 0.002 * z && x[1] < q[1] - 0.02 * z && x[3] > q[3] + 0.02 * z) || (x[3] - x[1] < 0.002 * z && x[0] < q[0] - 0.02 * z && x[2] > q[2] + 0.02 * z))) ok = false;      // v351: a straight line right through the drawing and out of it at both ends is the edge of a cell of the page
            if(ok) tag.set(gs, {i:at, over:out > 0.15 * z ? 1 : 0});
          }
        }
      } else if(ok && AA) tag.set(gs, {i:0});
      if(ok){ kept++; gs = Q.n; gb = bn; } else { Q.n = gs; bn = gb; Q.A[Q.n] = bn; }
      head = -1; ch = false; hArr = null;
    }
    function batch(){
      if(Q.n > n0){
        cores.forEach(function(c){ c.take(n0, Q.n); });
        var i, m = 0;
        if(cad){
          cores.forEach(function(core, k){ var P = core.P, dx = AA ? AA[k].dx || 0 : 0, dy = AA ? AA[k].dy || 0 : 0, own = !k || (AA && AA[k].ex);
            for(i = 0; i < P.length; i++){ if(P[i].f === 3) continue; var p = P[i].p; nv += p.length / 2; if(own) for(m = 0; m < p.length; m += 2) sample(p[m] + dx, p[m + 1] + dy); }
            P.length = 0; if(own) core.T.forEach(function(t){ tb[0] = Math.min(tb[0], t.x + dx); tb[1] = Math.min(tb[1], t.y + dy); tb[2] = Math.max(tb[2], t.x + dx); tb[3] = Math.max(tb[3], t.y + dy); }); tnT += core.T.length; core.T.length = 0; });
          var e0 = cc.ents.length; cc.take(n0, Q.n);
          for(i = e0; i < cc.ents.length; i++) if(cc.ents[i].t === "H" && !cc.ents[i].sf){ var H = dwHatchLines(cc.ents[i]); hl += H ? H.length / 2 : 0; _dwHLine.delete(cc.ents[i]); }
          if(cc.cut() || nv + hl > o.maxV * 4) full = true;
        } else {
          nv = 0; cores.forEach(function(c){ nv += c.points(0); if(c.cut()) full = true; });
          if(nv > o.maxV * (AA ? 1.5 * AA.length : 1.5)) full = true;
        }
      }
      Q.n = n0; bn = b0; Q.A[n0] = b0; gs = n0; gb = b0; tag.clear();
    }
    start(-1); kind = -1;
    await pairs(sE.a, sE.e, function(c, b, s, e, at){
      if(at <= sE.a) return false;
      if(c === 0){
        group();
        var ty = typ.get(b, s, e); if(K[ty] === undefined) K[ty] = KIND[typ.L[ty]] || 0;
        var k = K[ty];
        if((k === 4 && head === 3) || (k === 12 && head === 13) || (k === 5 && (head === 3 || head === 13))){ add(c, b, s, e); start(k); return false; }
        settle(); seen++;
        if(Q.n - n0 > 150000 || bn - b0 > 6000000){ batch(); if(full) return true; }
        if(typ.L[ty] === "EOF" || typ.L[ty] === "ENDSEC"){ head = -1; return true; }
        head = k; tyNow = typ.L[ty]; add(c, b, s, e); start(k); return false;
      }
      if(head >= 0){ add(c, b, s, e); part(c, b, s, e, false); }
      return false;
    });
    if(!full){ group(); settle(); batch(); }
    if(full) return {full:true, nv:Math.round(nv + hl), nObj:cad ? cc.ents.length : 0, hatch:hl, mode:o.mode, ms:Date.now() - t0};
    say({k:"pack"});
    var out, dup = 0;
    if(cad){
      var m = cc.end(); if(!m.ok) return {none:true};
      if(AA){ dup = _dwShJoin(m, AA, whose, o.step); if(!m.ents.length) return {none:true}; }
      var R1 = xs.length > 1 ? dwRobustExt({sample:{xs:xs, ys:ys}}, null) : null, ext = R1 ? R1.ext : isFinite(tb[0]) && tb[2] > tb[0] ? {minX:tb[0], minY:tb[1], maxX:tb[2], maxY:tb[3]} : null;
      if(ext && A && o.clip && !(AA && AA.some(function(q){ return q.ex; }))){ var e1 = {minX:Math.max(ext.minX, A[0]), minY:Math.max(ext.minY, A[1]), maxX:Math.min(ext.maxX, A[2]), maxY:Math.min(ext.maxY, A[3])}; if(e1.maxX > e1.minX && e1.maxY > e1.minY) ext = e1; }      // objects stay whole; the sheet is laid on the chosen part
      if(!ext){ var c0 = m.ents[0], z = [c0.x || 0, c0.y || 0]; ext = {minX:z[0] - 1, minY:z[1] - 1, maxX:z[0] + 1, maxY:z[1] + 1}; }
      if(o.texts === false) m.ents = m.ents.filter(function(e){ return e.t !== "T" && e.t !== "M" && !(e.t === "X" && /LEADER/.test(e.et)); });
      if(o.hatch === false) Object.keys(m.blocks).forEach(function(k){ m.blocks[k].e = m.blocks[k].e.filter(function(e){ return e.t !== "H"; }); });
      // the pattern lines of hatches inside blocks, as often as each block is drawn
      var HL = {}, hb = function(n, d){ if(HL[n] !== undefined || d > 12) return HL[n] || 0; HL[n] = 0; var b = m.blocks[n], k = 0; if(b) b.e.forEach(function(e){ if(e.t === "H" && !e.sf){ var H = dwHatchLines(e); k += H ? H.length / 2 : 0; _dwHLine.delete(e); } else if(e.t === "I") k += hb(e.n, d + 1) * (e.nc || 1) * (e.nr || 1); }); return HL[n] = k; };
      m.ents.forEach(function(e){ if(e.t === "I") hl += hb(e.n, 0) * (e.nc || 1) * (e.nr || 1); });
      out = dwCadEncode(m, keep, [ext.minX, ext.minY], ext);
      if(!out.E.length) return {none:true};
      m = null; cc = null; cores = null; Q.b = Q.C = Q.A = null;
      return pack(_dwCadJson(out), {mode:"cad", o:out.o, ext:ext, L:out.L.map(function(l){ return [l[0], l[1]]; }), n:out.E.length, dup:dup, wide:wide, nv:Math.round(nv + hl), hatch:Math.round(hl), nt:tnT, outliers:!!(R1 && R1.outliers), hdr:IX.hdr, ms:Date.now() - t0});
    }
    var res; if(!AA) res = cores[0].end(); else { var RR = cores.map(function(c){ return c.end(); }); res = RR[0]; if(res.ok && RR.length > 1) dup = _dwShJoinOut(RR, AA, o.step); } if(!res.ok) return {none:true};
    cores = null; Q.b = Q.C = Q.A = null;
    out = dwBgEncode(res, keep, {texts:o.texts, fine:o.fine});
    if(!out || (!out.P.length && !out.T.length)) return {none:true};
    res = null;
    return pack(JSON.stringify(out), {mode:o.mode, o:out.o, ext:out.ext, L:out.L, n:0, dup:dup, nv:out.nv, min:thin ? thin.min : 0, hatch:0, nt:out.T.length, outliers:!!out.outliers, hdr:IX.hdr, ms:Date.now() - t0});
  }
  async function pack(json, info){ var gz = await dwGzip(json); info.data = gz || json; info.enc = gz ? "gz" : "txt"; info.ok = true; return info; }
  return {scan:scan, look:look, load:load};
}
// What the worker runs: it answers {k, id, a} and says how far it is on the way.
function _dwBigMain(){
  var E = _dwBigEng(function(m){ self.postMessage(m); });
  self.postMessage({k:"up"});
  self.onmessage = function(ev){
    var d = ev.data;
    E[d.k](d.a).then(function(r){ var t = ["seg", "lay", "wt", "xs", "ys"].map(function(k){ return r[k] && r[k].buffer; }).filter(Boolean); self.postMessage({k:"ok", id:d.id, r:r}, t); },
      function(er){ self.postMessage({k:"no", id:d.id, err:(er && er.dw) || "", msg:String((er && er.message) || er)}); });
  };
}
function _dwBigSrc(){
  return "var DW_HATCH_PAT=" + JSON.stringify(DW_HATCH_PAT) + ",_dwHLine=new WeakMap();\n" + _dwCxSrc() + [_dwShWord, _dwShIsTi, _dwShTiK, _dwShGeo, _dwShThru, _dwShJoin, _dwShJoinOut, _dwShKey, _dwShMove, _dwShCut].map(f => f.toString()).join(";\n") + ";\n" +
    [_dwDxfPairs, _dwDxfVals, _dwDxfCore, _dwCadCore, dwRound, dwRobustExt, dwSimplify, dwBgEncode, dwCadEncode, _dwCadR, _dwCadJson, _dwB64, dwGzip, dwHatchFamilies, dwHatchLines, _dwBigEng, _dwBigMain]
      .map(f => f.toString()).join("\n;\n") + "\n;_dwBigMain();";
}
// One worker for one file: it remembers between the two looks what it found in the first.
function dwBigSession(say0){
  const me = {say:say0}, onSay = m => me.say && me.say(m);              // v350: a small file is looked through before its window opens
  let w = null, url = null, eng = null, up = false, id = 0, over = false;
  const wait = new Map();
  const drop = er => { wait.forEach(p => p.no(er)); wait.clear(); };
  const err = (dw, msg) => { const e = new Error(msg || dw); e.dw = dw; return e; };
  const end = why => { if(over) return; over = true; try{ if(w) w.terminate(); }catch(e){} try{ if(url) URL.revokeObjectURL(url); }catch(e){} w = null; eng = null; drop(err(why || "cancel")); };
  // on the page itself, where workers are not available: the file still comes in pieces, so the screen keeps answering
  const here = () => { if(!eng) eng = _dwBigEng(m => { if(!over) onSay(m); }); return eng; };
  const local = (k, a) => new Promise((ok, no) => { const p = {ok, no}; wait.set(p, p); here()[k](a).then(r => { wait.delete(p); if(!over) ok(r); }, e => { wait.delete(p); if(!over) no(e); }); });
  try{
    url = URL.createObjectURL(new Blob([_dwBigSrc()], {type:"text/javascript"}));
    w = new Worker(url);
    w.onmessage = ev => {
      const d = ev.data || {};
      if(d.k === "up"){ up = true; return; }
      if(d.k === "ok" || d.k === "no"){ const p = wait.get(d.id); wait.delete(d.id); if(p) d.k === "ok" ? p.ok(d.r) : p.no(err(d.err, d.msg)); return; }
      onSay(d);
    };
    w.onerror = ev => {
      try{ ev.preventDefault(); }catch(e){}
      const m = String((ev && ev.message) || "");
      if(!up && !over){ const L = [...wait.values()]; wait.clear(); try{ w.terminate(); }catch(e){} w = null; L.forEach(p => local(p.k, p.a).then(p.ok, p.no)); return; }
      drop(err(/memory|alloc|Array buffer/i.test(m) || !m ? "mem" : "", m));
    };
  }catch(e){ w = null; }
  Object.defineProperty(me, "over", {get:() => over});
  return Object.assign(me, {end,
    run(k, a){ if(over) return Promise.reject(err("cancel")); if(!w) return local(k, a); return new Promise((ok, no) => { const i = ++id; wait.set(i, {ok, no, k, a}); try{ w.postMessage({k, id:i, a}); }catch(e){ wait.delete(i); no(e); } }); }});
}

// ════════════════════════════════════════════════════════════════════════════
//  ON SCREEN
// ════════════════════════════════════════════════════════════════════════════
let _dwBig = null;                     // the file being opened: {did, name, S, sc, …}
const DW_BIG_MARK = "girek-dw-big";    // left while a large file is being read: found at the next opening, the phone had closed the app
const _dwMB = n => n >= 104857600 ? String(Math.round(n / 1048576)) : (n / 1048576).toFixed(1);
const _dwK = n => { n = Math.round(n); return n >= 1e6 ? (n / 1e6).toFixed(n >= 1e7 ? 0 : 1) + " million" : n >= 10000 ? Math.round(n / 1000).toLocaleString("en-GB") + ",000" : n.toLocaleString("en-GB"); };
function _dwBigWhy(e){
  const c = (e && e.dw) || "", m = String((e && e.message) || "");
  if(c === "binary") return "This is a binary DXF. In AutoCAD save it again as an ASCII DXF.";
  if(c === "isdwg") return "This file is a DWG with the name of a DXF. Change its ending to .dwg and open it again.";
  if(c === "notdxf") return "This file is not a readable DXF.";
  if(c === "noentities") return "The DXF has no drawing in it.";
  if(c === "empty") return "Nothing could be drawn from this DXF's model space.";
  if(c === "nozip") return "This phone's browser is too old to open a ZIP here. Update Chrome, or take the drawing out of the ZIP first.";
  if(c === "zipbad") return "The ZIP is damaged or was not downloaded whole. Copy it again and try once more.";
  if(c === "mem" || c === "toomuch" || /memory|alloc|Array buffer|Invalid (array|typed array) length|string longer/i.test(m)) return "This is more than the phone's memory can hold. Choose one drawing on the map, keep fewer layers, or take Light outlines. Closing other apps helps too.";
  if(c === "read" || (e && /NotReadable|NotFound/.test(e.name || ""))) return "The file could not be read to its end. If it is in Google Drive or on a memory card, copy it to the phone's own storage and open it from there.";
  return "The file could not be read" + (m ? ": " + m.slice(0, 160) : "") + ".";
}
function _dwBigFail(e, back){
  dwSheet(`${dwSheetHead("Import failed", _dwBig ? _dwBig.name : "")}<div class="dw-body"><p class="dw-p">${escapeHtml(_dwBigWhy(e))}</p></div>
    <div class="dw-ft">${back ? `<button class="btn btn-secondary" onclick="dwBigDrop()">Cancel</button><button class="btn btn-primary" data-gb onclick="dwBigPanel()">Choose again</button>` : `<button class="btn btn-primary" onclick="dwSheetClose()">OK</button>`}</div>`, {sticky:true});
}
window.dwBigDrop = function(){ const B = _dwBig; _dwBig = null; if(B) B.S.end(); try{ localStorage.removeItem(DW_BIG_MARK); }catch(e){} dwSheetClose(); };
// The bar while the file is read; Cancel, and the phone's Back, end it.
function _dwBigBar(title, sub){
  dwSheet(`${dwSheetHead(title, sub)}<div class="dw-body"><div class="bg-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" id="bgBar"><i></i></div><div class="dw-note" id="bgMsg" aria-live="polite">Starting…</div></div>
    <div class="dw-ft"><button class="btn btn-secondary" onclick="dwBigDrop()">Cancel</button></div>`, {sticky:true});
  const x = document.querySelector("#dwSheet .dw-x"); if(x) x.setAttribute("onclick", "dwBigDrop()");
}
function _dwBigSay(m){
  const B = _dwBig; if(!B) return;
  const bar = document.getElementById("bgBar"), t = document.getElementById("bgMsg");
  if(!bar){ if(B.busy) dwBigDrop(); return; }                 // the sheet was closed with Back
  if(m.k === "pack"){ bar.firstChild.style.width = "100%"; t.textContent = "Packing what was kept…"; return; }
  const p = Math.max(0, Math.min(1, m.at / (B.size || 1)));
  bar.firstChild.style.width = (p * 100).toFixed(1) + "%"; bar.setAttribute("aria-valuenow", Math.round(p * 100));
  t.textContent = `${B.stage}: ${_dwMB(m.at)} of ${_dwMB(B.size)} MB`;
}
const _dwBigKind = x => x.fromDwg ? "Import DWG" : x.fromPdf ? "Import PDF" : "Import DXF";      // v385: the pages of a PDF
// A large DXF: {file, zip} as the reader takes it; x: {name, fromDwg, warn}.
async function dwBigOpen(did, src, x){
  if(_dwBig) dwBigDrop();
  const B = _dwBig = {did, name:x.name, src, size:src.zip ? src.zip.u : src.file.size, x, busy:true, stage:"Looking through the file", S:null, mode:"", area:null, pick:-1, off:null};
  B.S = x.S || dwBigSession(_dwBigSay); if(x.S) x.S.say = _dwBigSay;
  try{ B.crash = localStorage.getItem(DW_BIG_MARK) === x.name + "|" + B.size; }catch(e){}
  _dwBigBar(_dwBigKind(x), x.name);
  let sc = x.sc || null; x.S = x.sc = null;
  try{ if(!sc) sc = await B.S.run("scan", src); }
  catch(e){ if(_dwBig !== B) return; B.S.end(); _dwBigFail(e); _dwBig = null; return; }
  if(_dwBig !== B) return;
  B.busy = false; B.sc = sc;
  const on = l => l.on && !/^(defpoints|viewport|vports?)$/i.test(l.n);
  sc.layers = sc.layers.filter(l => l.v > 0 || l.t > 0 || l.h > 0 || l.o > 0).sort((a, b) => b.v - a.v || b.t - a.t);
  B.keep = new Set(sc.layers.filter(on).map(l => l.n));
  if(!B.keep.size) B.keep = new Set(sc.layers.map(l => l.n));
  B.idx = new Map(sc.layers.map(l => [l.i, l]));
  B.ext = _dwBigExt(B);
  const span = B.ext ? Math.max(B.ext[2] - B.ext[0], B.ext[3] - B.ext[1]) : 0;
  B.unit = DW_INSUNITS[sc.hdr.ins] || (span >= 5000 ? "mm" : span >= 400 ? "cm" : "m");
  dwShInit(B); if(x.fromPdf) B.keep.delete("PDF page edge");      // v385: the edges of the pages say where each drawing ends, and stay out
  if(B.fl){                                                             // v351: each drawing looked at whole: where it ends, its lift, stairs and columns
    B.busy = true; B.stage = `Looking at the ${B.fl.length} drawings`;
    try{ await dwShFine(B.S, B.fl, [...B.keep], (DW_UNITS[B.unit] || DW_UNITS.mm).upm); }catch(e){ if(_dwBig !== B) return; }
    if(_dwBig !== B) return; B.busy = false;
  }
  B.sheets = B.fl ? B.fl.map(o => ({a:o.a.slice(), nm:[o.k !== "" && o.k !== "x" ? dwShFloorNm(o.k) : "", o.sys ? dwShSys(o.sys) : ""].filter(Boolean).join(", ") || o.nm})) : _dwBigSheets(B);
  B.texts = true; B.hatch = true; B.col = "color";
  dwBigPanel();
}
// The part of the sheet that the ticked layers (or the chosen part) cover, stray far-away lines left out.
function _dwBigExt(B, all){
  const sc = B.sc, A = B.area; if(A && !all) return A;
  const xs = [], ys = [], n = sc.lay.length, st = Math.max(1, Math.floor(n / 40000));
  for(let i = 0; i < n; i += st){ const l = B.idx.get(sc.lay[i]); if(!l || !B.keep.has(l.n)) continue; xs.push(sc.seg[4 * i], sc.seg[4 * i + 2]); ys.push(sc.seg[4 * i + 1], sc.seg[4 * i + 3]); }
  if(xs.length < 4){ sc.xs.forEach((v, i) => { xs.push(v - sc.ox); ys.push(sc.ys[i] - sc.oy); }); }
  const R = dwRobustExt({sample:{xs, ys}}, null); if(!R) return null;
  return [R.ext.minX + sc.ox, R.ext.minY + sc.oy, R.ext.maxX + sc.ox, R.ext.maxY + sc.oy];
}
// The separate drawings of the sheet: many files hold every floor side by side. A coarse map of the lines,
// thickened a little; what hangs together is one drawing, and its title is the tallest lettering in or under it.
function _dwBigSheets(B){
  const L = _dwBigParts(B, null); if(L.length) return L;
  // contours, a grid or a frame may run under all of them: looked at again without the layers that reach furthest
  const sc = B.sc, E = _dwBigExt(B, true); if(!E) return L;
  const M = new Map(), W = (E[2] - E[0]) / 48 || 1, H = (E[3] - E[1]) / 48 || 1, S = sc.seg;
  for(let i = 0; i < sc.lay.length; i++){
    const l = B.idx.get(sc.lay[i]); if(!l || !B.keep.has(l.n)) continue;
    let c = M.get(l.i); if(!c) M.set(l.i, c = new Set());
    const x0 = (S[4 * i] + sc.ox - E[0]) / W, y0 = (S[4 * i + 1] + sc.oy - E[1]) / H, x1 = (S[4 * i + 2] + sc.ox - E[0]) / W, y1 = (S[4 * i + 3] + sc.oy - E[1]) / H, k = Math.min(48, Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0))));
    for(let j = 0; j <= k; j++) c.add(Math.floor(x0 + (x1 - x0) * j / k) + 64 * Math.floor(y0 + (y1 - y0) * j / k));
  }
  const far = [...M].sort((a, b) => b[1].size - a[1].size), wall = l => _dwBigWallish(B.idx.get(l).n);
  const out = new Set(); for(const [l, c] of far.slice(0, 4)){ if(wall(l) || c.size < 300) continue; out.add(l); const R = _dwBigParts(B, out); if(R.length) return R; }
  return [];
}
const _dwBigWallish = n => /wall|mur|wand|parti|partition|block ?work|masonry|جدار|جدران|حائط|حوائط|بلوك|دیوار/i.test(n);
function _dwBigParts(B, less){
  const sc = B.sc, E = _dwBigExt(B, true); if(!E) return [];
  const N = 220, W = E[2] - E[0], H = E[3] - E[1], sz = Math.max(W, H) || 1, c = sz / N, nx = Math.max(1, Math.ceil(W / c)) + 4, ny = Math.max(1, Math.ceil(H / c)) + 4, g = new Uint8Array(nx * ny), wt = new Float64Array(nx * ny);
  const ax = E[0] - sc.ox, ay = E[1] - sc.oy, S = sc.seg, long = sz * 0.55;
  for(let i = 0; i < sc.lay.length; i++){
    const l = B.idx.get(sc.lay[i]); if(!l || !B.keep.has(l.n) || (less && less.has(l.i))) continue;
    const x0 = (S[4 * i] - ax) / c + 2, y0 = (S[4 * i + 1] - ay) / c + 2, x1 = (S[4 * i + 2] - ax) / c + 2, y1 = (S[4 * i + 3] - ay) / c + 2, d = Math.hypot(x1 - x0, y1 - y0);
    if(d * c > long) continue;                                   // a line across several drawings does not join them
    const k = Math.max(1, Math.ceil(d));
    for(let j = 0; j <= k; j++){ const x = Math.floor(x0 + (x1 - x0) * j / k), y = Math.floor(y0 + (y1 - y0) * j / k); if(x >= 0 && y >= 0 && x < nx && y < ny){ g[y * nx + x] = 1; if(!j) wt[y * nx + x] += sc.wt[i]; } }
  }
  const lb = new Int32Array(nx * ny), out = [], r = 2;
  for(let s = 0; s < g.length; s++){
    if(!g[s] || lb[s]) continue;
    const st = [s], b = [nx, ny, 0, 0]; let w = 0; lb[s] = out.length + 1;
    while(st.length){ const q = st.pop(), x = q % nx, y = (q / nx) | 0; w += wt[q]; if(x < b[0]) b[0] = x; if(y < b[1]) b[1] = y; if(x > b[2]) b[2] = x; if(y > b[3]) b[3] = y;
      for(let dy = -r; dy <= r; dy++) for(let dx = -r; dx <= r; dx++){ const X = x + dx, Y = y + dy, k = Y * nx + X; if(X < 0 || Y < 0 || X >= nx || Y >= ny || !g[k] || lb[k]) continue; lb[k] = out.length + 1; st.push(k); } }
    out.push({b, w});
  }
  // a small piece inside or beside a large one belongs to it
  const tot = out.reduce((s, o) => s + o.w, 0) || 1, big = out.filter(o => o.w > tot * 0.015 && Math.max(o.b[2] - o.b[0], o.b[3] - o.b[1]) > 8);
  let L = big.map(o => ({w:o.w, x0:o.b[0], y0:o.b[1], x1:o.b[2] + 1, y1:o.b[3] + 1}));
  for(let again = true; again;){ again = false;
    for(let i = 0; i < L.length && !again; i++) for(let j = i + 1; j < L.length; j++){ const a = L[i], b = L[j], ix = Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0), iy = Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0); if(ix > 0 && iy > 0 && ix * iy > 0.25 * Math.min((a.x1 - a.x0) * (a.y1 - a.y0), (b.x1 - b.x0) * (b.y1 - b.y0))){ L[i] = {w:a.w + b.w, x0:Math.min(a.x0, b.x0), y0:Math.min(a.y0, b.y0), x1:Math.max(a.x1, b.x1), y1:Math.max(a.y1, b.y1)}; L.splice(j, 1); again = true; break; } } }
  if(L.length < 2 || L.length > 40) return [];
  L = L.map(o => ({w:o.w / tot, a:[(o.x0 - 2) * c + E[0], (o.y0 - 2) * c + E[1], (o.x1 - 2) * c + E[0], (o.y1 - 2) * c + E[1]]})).sort((p, q) => q.w - p.w).slice(0, 16);
  const pad = c * 1.2; L.forEach(o => { o.a = [o.a[0] - pad, o.a[1] - pad, o.a[2] + pad, o.a[3] + pad]; });
  // reading order: rows from the top, left to right
  const hh = Math.max(...L.map(o => o.a[3] - o.a[1])); L.sort((p, q) => Math.abs((p.a[1] + p.a[3]) - (q.a[1] + q.a[3])) / 2 > hh * 0.5 ? (q.a[1] + q.a[3]) - (p.a[1] + p.a[3]) : p.a[0] - q.a[0]);
  L.forEach(o => {
    const h = o.a[3] - o.a[1], w = o.a[2] - o.a[0]; let best = null, bs = 0;
    sc.tall.forEach(t => { const s = _dwBigTxt(t); if(s.length < 4 || !/\p{L}{3}/u.test(s)) return; const tw = t.h * s.length * 0.35, x = t.x + tw; if(x < o.a[0] - w * 0.05 || x > o.a[2] + w * 0.05 || t.y < o.a[1] - h * 0.3 || t.y > o.a[3] + h * 0.12) return;
      const k = t.h * (/plan|floor|level|basement|roof|ground|elevation|section|layout|مخطط|طابق|الطابق|سرداب|سطح|ارضي|أرضي|واجهة|مقطع/i.test(s) ? 2 : 1) * (t.y < o.a[1] + h * 0.15 ? 1.4 : 1); if(k > bs){ bs = k; best = s; } });
    o.nm = best ? best.slice(0, 60) : "";
  });
  return L;
}
function _dwBigTxt(t){
  const s = t.m && typeof dwCadMtextPlain === "function" ? dwCadMtextPlain(t.s) : typeof _dwCPct === "function" ? _dwCPct(t.s) : t.s;
  return String(s).replace(/\s+/g, " ").trim();
}
// What would be kept: points, objects and size, from the counts of the ticked layers and, for a part of the
// sheet, from the share of the sampled lines that lie in it.
function _dwBigEst(B){
  const sc = B.sc, A = B.area, E = B.ext, span = E ? Math.max(E[2] - E[0], E[3] - E[1]) : 1, U = DW_UNITS[B.unit] || DW_UNITS.mm;
  B.min = span / 1500; B.tol = span / 9000;
  const all = new Map(), inn = new Map(), lng = new Map(), S = sc.seg, a = A ? [A[0] - sc.ox, A[1] - sc.oy, A[2] - sc.ox, A[3] - sc.oy] : null, add = (M, k, v) => M.set(k, (M.get(k) || 0) + v);
  for(let i = 0; i < sc.lay.length; i++){
    const l = sc.lay[i], w = sc.wt[i], x0 = S[4 * i], y0 = S[4 * i + 1], x1 = S[4 * i + 2], y1 = S[4 * i + 3]; add(all, l, w);
    if(a && (Math.max(x0, x1) < a[0] || Math.min(x0, x1) > a[2] || Math.max(y0, y1) < a[1] || Math.min(y0, y1) > a[3])) continue;
    add(inn, l, w); if(Math.hypot(x1 - x0, y1 - y0) >= B.min) add(lng, l, w);
  }
  const mean = (() => { let p = 0, q = 0; all.forEach((v, k) => { p += v; q += inn.get(k) || 0; }); return p ? q / p : 1; })();
  let v = 0, vl = 0, o = 0, t = 0, h = 0, nl = 0;
  sc.layers.forEach(l => { if(!B.keep.has(l.n)) return; nl++; const p = all.get(l.i) || 0, f = A ? (p ? (inn.get(l.i) || 0) / p : mean) : 1; v += l.v * f; vl += l.v * (p ? (lng.get(l.i) || 0) / p : f); o += l.m * f; t += l.t * f; h += l.h * f; });
  const ho = B.hatch ? h * 90 : 0, bl = Math.min(sc.blkObj, sc.blkObj * Math.min(1, mean * 2));
  return {nl, v, vl, o:o + bl, t:B.texts ? t : 0, h, min:B.min / U.upm,
    m:{cad:{v:v + ho, n:o + bl, mb:(o + bl) * 70 + v + (B.texts ? t * 14 : 0)}, out:{v, n:0, mb:v * 6.3 + (B.texts ? t * 22 : 0)}, light:{v:Math.min(vl, DW_BIG_LIGHT), n:0, mb:Math.min(vl, DW_BIG_LIGHT) * 6.3 + (B.texts ? t * 22 : 0)}}};
}
// 0: smooth on a phone · 1: opens, slowly · 2: too much
function _dwBigRank(m, e){ const c = m === "cad"; return e.v > DW_BIG_MAXV || (c && e.n > DW_BIG_MAXE) || e.mb > (c ? DW_CAD_MAXFILE : 24 * 1048576) ? 2 : e.v > DW_BIG_OKV || (c && e.n > DW_BIG_OKE) ? 1 : 0; }
function _dwBigBest(B, E){ const R = {}; ["cad", "out", "light"].forEach(m => { R[m] = _dwBigRank(m, E.m[m]); }); if(E.vl > DW_BIG_LIGHT * 3) R.light = Math.max(R.light, E.vl > DW_BIG_LIGHT * 12 ? 2 : 1);      // it would lose too much to be read
  const min = Math.min(R.cad, R.out, R.light); return {R, best:B.crash ? "light" : R.cad === min ? "cad" : R.out === min ? "out" : "light"}; }

function _dwBigLayHTML(B){ const L = B.sc.layers; return `    <div class="dw-row2"><label class="dw-lbl" style="margin:0">Layers to keep</label>
      <span><button type="button" class="btn btn-sm btn-secondary" onclick="dwBigAll(true)">All</button> <button type="button" class="btn btn-sm btn-secondary" onclick="dwBigAll(false)">None</button></span></div>
    ${L.length > 12 ? `<input type="search" id="bgFind" class="bg-find" placeholder="Find a layer, e.g. wall" oninput="dwBigFind(this.value)" autocomplete="off">` : ""}
    <div class="dw-layers" id="bgLayers">${L.map((l, i) => `<label class="dw-lay" data-s="${escapeHtml(l.n.toLowerCase())}"><input type="checkbox" data-i="${i}" ${B.keep.has(l.n) ? "checked" : ""} onchange="dwBigTick(this)">
      <span class="dw-dot" style="background:${dwAci(l.c)}"></span><span class="dw-ln">${escapeHtml(l.n)}</span>
      <span class="dw-lc">${[l.v ? _dwK(l.v) + " pts" : "", l.t ? _dwK(l.t) + " txt" : "", !l.v && l.h ? _dwK(l.h) + " hatches" : "", l.on ? "" : "off"].filter(Boolean).join(" · ")}</span></label>`).join("")}</div>`; }
window.dwBigPanel = function(){
  const B = _dwBig; if(!B || !B.sc) return dwSheetClose();
  B.busy = false;
  if(B.fl && B.what === "bld") return dwShPanel();              // v350: a building, one drawing for each floor (80)
  const sc = B.sc, L = sc.layers, U = Object.keys(DW_UNITS), hat = L.some(l => l.h > 0);
  dwSheet(`${dwSheetHead(_dwBigKind(B.x), B.name)}
  <div class="dw-body" id="bgBody">
    ${_dwShSeg(B)}
    <div class="dw-kv">
      <div><span>File</span><b>${_dwMB(B.size)} MB</b></div><div><span>Objects</span><b>${sc.nEnt.toLocaleString("en-GB")}</b></div>
      <div><span>Layers</span><b>${L.length}</b></div><div><span>Version</span><b>${escapeHtml(sc.hdr.ver || "—")}</b></div>
    </div>
    ${B.crash ? `<div class="dw-warn">The app closed the last time this file was read: the phone had run out of memory. Light outlines are chosen this time; choosing one drawing on the map helps too.</div>` : ""}
    ${sc.short ? `<div class="dw-warn">This file ends in the middle: it was not saved or copied to its end, so part of the drawing is missing. Copy it to the phone again if you can.</div>` : ""}
    ${B.x.warn ? `<div class="dw-note">The DWG reader noted small problems in this file (code ${B.x.warn}); check the drawing after importing it.</div>` : ""}
    <label class="dw-lbl">What to bring in</label>
    <canvas id="bgMap" class="bg-map" role="img" aria-label="Map of the file"></canvas>
    <div class="bg-chips" id="bgChips"></div>
    <div class="dw-note" id="bgSize"></div>
    <label class="dw-lbl">Drawing units</label>
    <select id="bgUnit" onchange="_dwBigSet('unit',this.value)">${U.map(u => `<option value="${u}" ${u === B.unit ? "selected" : ""}>${DW_UNITS[u].lb}</option>`).join("")}</select>
    ${_dwBigLayHTML(B)}
    <label class="dw-lbl">How to keep it</label>
    <div class="bg-modes" id="bgModes" role="radiogroup"></div>
    <label class="dw-chk"><input type="checkbox" ${B.texts ? "checked" : ""} onchange="_dwBigSet('texts',this.checked)"> Keep texts (room names, labels)</label>
    ${hat ? `<label class="dw-chk" id="bgHat"><input type="checkbox" ${B.hatch ? "checked" : ""} onchange="_dwBigSet('hatch',this.checked)"> Keep hatches (editable objects only)</label>` : ""}
    <label class="dw-lbl">Colours</label>
    <select onchange="_dwBigSet('col',this.value)"><option value="color" ${B.col === "color" ? "selected" : ""}>AutoCAD colours, as in the file</option><option value="gray" ${B.col === "gray" ? "selected" : ""}>Grey, so devices stand out</option></select>
    ${dwMissHTML(dwMissOf(sc))}
  </div>
  <div class="bg-verdict" id="bgVerdict" aria-live="polite"></div>
  <div class="dw-ft"><button class="btn btn-secondary" onclick="dwBigDrop()">Cancel</button><button class="btn btn-primary" id="bgGo" onclick="dwBigGo()">Import</button></div>`, {sticky:true, wide:true});
  const x = document.querySelector("#dwSheet .dw-x"); if(x) x.setAttribute("onclick", "dwBigDrop()");
  _dwBigMapOn(); _dwBigFresh();
};
window._dwBigSet = function(k, v){ const B = _dwBig; if(!B) return; B[k] = v; if(k === "mode") B.own = true; _dwBigFresh(); };
window.dwBigTick = function(el){ const B = _dwBig, l = B && B.sc.layers[+el.dataset.i]; if(!l) return; if(el.checked) B.keep.add(l.n); else B.keep.delete(l.n); clearTimeout(B.tk); B.tk = setTimeout(() => { if(_dwBig === B) _dwBigRe(B); }, 60); };
// All and None work on what the search shows.
window.dwBigAll = function(on){ const B = _dwBig; if(!B) return; document.querySelectorAll("#bgLayers .dw-lay").forEach(r => { if(r.style.display === "none") return; const c = r.querySelector("input"), l = B.sc.layers[+c.dataset.i]; c.checked = on; if(on) B.keep.add(l.n); else B.keep.delete(l.n); }); _dwBigRe(B); };
// Other layers: the separate drawings are looked for again; the one chosen stays chosen.
function _dwBigRe(B){
  if(B.fl){ B.idxOn = null; B.fl.forEach(o => { o.mv = null; }); return _dwBigFresh(); }              // v350: the drawings of the file stay as they were found
  B.sheets = B.keep.size ? _dwBigSheets(B) : [];
  if(B.area && B.pick >= 0){ const a = B.area, ar = q => (q[2] - q[0]) * (q[3] - q[1]); B.pick = B.sheets.findIndex(s => { const q = s.a, w = Math.min(a[2], q[2]) - Math.max(a[0], q[0]), h = Math.min(a[3], q[3]) - Math.max(a[1], q[1]); return w > 0 && h > 0 && w * h > 0.75 * Math.max(ar(a), ar(q)); }); if(B.pick >= 0) B.area = B.sheets[B.pick].a.slice(); }
  _dwBigFresh();
}
window.dwBigFind = function(v){ const q = String(v || "").trim().toLowerCase(); document.querySelectorAll("#bgLayers .dw-lay").forEach(r => { r.style.display = !q || r.dataset.s.includes(q) ? "" : "none"; }); };
window.dwBigPick = function(i){ const B = _dwBig; if(!B) return; B.pick = i; B.box = false; B.area = i >= 0 ? B.sheets[i].a.slice() : null; _dwBigFresh(); };
window.dwBigBox = function(){ const B = _dwBig; if(!B) return; B.box = !B.box; _dwBigFresh(); };
const _dwBigLen = m => m >= 1 ? dwFmtLen(m) + " m" : Math.max(1, Math.round(m * 100)) + " cm";
function _dwBigFresh(){
  const B = _dwBig; if(!B || !document.getElementById("bgBody")) return;
  if(B.fl && B.what === "bld") return dwShFresh();
  B.ext = _dwBigExt(B);
  const E = B.est = _dwBigEst(B), R = _dwBigBest(B, E), U = DW_UNITS[B.unit] || DW_UNITS.mm;
  if(!B.own) B.mode = R.best;
  const lb = {cad:["Objects you can edit", `each line, text and block stays an object · about ${_dwK(E.m.cad.n)}`], out:["Outlines", "to draw over, lighter on the phone"], light:["Light outlines", E.vl > DW_BIG_LIGHT ? "the smallest detail is left out until a phone moves it smoothly" : `without detail smaller than ${_dwBigLen(E.min)}`]};
  document.getElementById("bgModes").innerHTML = ["cad", "out", "light"].map(m => `<label class="bg-mode${B.mode === m ? " on" : ""}"><input type="radio" name="bgMode" ${B.mode === m ? "checked" : ""} onchange="_dwBigSet('mode','${m}')"><span><b>${lb[m][0]}</b>${m === R.best ? `<i>Suggested</i>` : ""}<em>${lb[m][1]}</em></span><u class="r${R.R[m]}">${["smooth", m === "light" ? "coarse" : "slow", "too much"][R.R[m]]}</u></label>`).join("");
  const w = B.ext ? (B.ext[2] - B.ext[0]) / U.upm : 0, h = B.ext ? (B.ext[3] - B.ext[1]) / U.upm : 0;
  document.getElementById("bgSize").textContent = `In ${U.lb.toLowerCase()} ${B.area ? "this part" : "the drawing"} is about ${dwFmtLen(w)} × ${dwFmtLen(h)} m.` + (w > 3000 || h > 3000 ? " That is very large, check the units." : w < 2 && h < 2 ? " That is very small, check the units." : "");
  document.getElementById("bgChips").innerHTML = `<button type="button" class="${!B.area && !B.box ? "on" : ""}" onclick="dwBigPick(-1)">Whole file</button>` +
    B.sheets.map((s, i) => `<button type="button" class="${B.pick === i && B.area ? "on" : ""}" onclick="dwBigPick(${i})">${i + 1}${s.nm ? " · " + escapeHtml(s.nm) : ""}</button>`).join("") +
    `<button type="button" class="${B.box || (B.area && B.pick < 0) ? "on" : ""}" onclick="dwBigBox()">${B.box ? "Drag on the map…" : "Draw a box"}</button>`;
  const e = E.m[B.mode], r = R.R[B.mode], V = document.getElementById("bgVerdict"), go = document.getElementById("bgGo");
  const n = `About ${_dwK(e.v)} points, ${_dwMB(Math.max(e.mb, 52429))} MB to save. `;
  V.className = "bg-verdict r" + r;
  V.textContent = !E.nl ? "Keep at least one layer." : n + (r === 0 ? "A phone moves this smoothly." : r === 1 ? (B.mode === "light" ? "Much small detail will be left out: " + (B.sheets.length && !B.area ? "one drawing on the map keeps more of it." : "a smaller box or fewer layers keep more of it.") : "It opens, but moves slowly on a phone.") : "Too much for a phone: ") + (r === 2 ? (B.sheets.length && !B.area ? "tap one drawing on the map, or keep fewer layers." : "draw a smaller box, keep fewer layers, or take a lighter way.") : "");
  go.disabled = !E.nl || (r === 2 && (B.mode === "light" || e.v > DW_BIG_MAXV * 2.5));
  _dwBigMapDraw();
}
// ── the map ──
function _dwBigView(B, cv){
  const all = B.allExt || (B.allExt = _dwBigExt({...B, keep:new Set(B.sc.layers.map(l => l.n)), area:null}, true) || [0, 0, 1, 1]), w = cv.clientWidth || 300, h = cv.clientHeight || 220, W = all[2] - all[0] || 1, H = all[3] - all[1] || 1, k = Math.min((w - 16) / W, (h - 16) / H);
  return {w, h, k, x:w / 2 - k * (all[0] + all[2]) / 2, y:h / 2 + k * (all[1] + all[3]) / 2};
}
// The lines of the map, put on it point by point: a canvas needs seconds for two hundred thousand strokes on a phone.
function _dwBigPic(B, v, cv, dpr){
  const sc = B.sc, S = sc.seg, W = cv.width, H = cv.height, im = document.createElement("canvas"); im.width = W; im.height = H;
  const q = im.getContext("2d"), pic = q.createImageData(W, H), px = pic.data, on = new Uint8Array(W * H), off = new Uint8Array(W * H), k = v.k * dpr;
  const rgb = c => { q.fillStyle = c; q.fillRect(0, 0, 1, 1); const d = q.getImageData(0, 0, 1, 1).data; q.clearRect(0, 0, 1, 1); return d; }, cs = getComputedStyle(cv), ink = rgb(cs.color), dim = rgb(cs.borderTopColor);
  for(let i = 0; i < sc.lay.length; i++){
    const l = B.idx.get(sc.lay[i]), g = l && B.keep.has(l.n) ? on : off;
    let x0 = (S[4 * i] + sc.ox) * k + v.x * dpr, y0 = v.y * dpr - (S[4 * i + 1] + sc.oy) * k, x1 = (S[4 * i + 2] + sc.ox) * k + v.x * dpr, y1 = v.y * dpr - (S[4 * i + 3] + sc.oy) * k;
    // cut to the map first: a line that runs far outside would take for ever
    let a = 0, b = 1, dx = x1 - x0, dy = y1 - y0, no = false;
    for(const [p, d] of [[-dx, x0], [dx, W - 1 - x0], [-dy, y0], [dy, H - 1 - y0]]){ if(p === 0){ if(d < 0) no = true; } else { const r = d / p; if(p < 0){ if(r > a) a = r; } else if(r < b) b = r; } }
    if(no || a > b) continue;
    x1 = x0 + dx * b; y1 = y0 + dy * b; x0 += dx * a; y0 += dy * a;
    const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)))); dx = (x1 - x0) / n; dy = (y1 - y0) / n;
    for(let j = 0; j <= n; j++){ const o = ((y0 + dy * j) | 0) * W + ((x0 + dx * j) | 0); if(g[o] < 4) g[o]++; }
  }
  const A = [0, 150, 205, 235, 255];
  for(let i = 0, o = 0; i < on.length; i++, o += 4){ const c = on[i] ? ink : off[i] ? dim : null; if(!c) continue; px[o] = c[0]; px[o + 1] = c[1]; px[o + 2] = c[2]; px[o + 3] = on[i] ? A[on[i]] : 150; }
  q.putImageData(pic, 0, 0); return im;
}
function _dwBigMapDraw(){
  const B = _dwBig, cv = document.getElementById("bgMap"); if(!B || !cv) return;
  const v = _dwBigView(B, cv), dpr = Math.min(3, window.devicePixelRatio || 1), sc = B.sc;
  if(cv.width !== Math.round(v.w * dpr) || cv.height !== Math.round(v.h * dpr)){ cv.width = Math.round(v.w * dpr); cv.height = Math.round(v.h * dpr); }
  const g = cv.getContext("2d"); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, v.w, v.h);
  const key = [...B.keep].length + "|" + sc.layers.map(l => B.keep.has(l.n) ? 1 : 0).join("") + v.w + v.h;
  if(B.mapKey !== key){
    B.mapKey = key; B.mapIm = _dwBigPic(B, v, cv, dpr);
  }
  g.drawImage(B.mapIm, 0, 0, v.w, v.h);
  const box = (a, on, t, c) => { const x = a[0] * v.k + v.x, y = v.y - a[3] * v.k, w = (a[2] - a[0]) * v.k, h = (a[3] - a[1]) * v.k, col = c || (on ? "#E65100" : "#1565C0"); g.lineWidth = on ? 2.5 : 1.2; g.strokeStyle = col; g.fillStyle = col; g.globalAlpha = on ? 0.14 : 0.05; g.fillRect(x, y, w, h); g.globalAlpha = 1; g.strokeRect(x, y, w, h); if(t){ g.font = `700 ${c && w < 60 ? 9 : 12}px Inter, sans-serif`; if(c && g.measureText(t).width + 6 > w) t = t.split(" · ")[1] || t; const tw = Math.min(w, g.measureText(t).width + (c && w < 60 ? 4 : 10)), th = c && w < 60 ? 13 : 18; if(c && tw < g.measureText(t).width) return; g.fillRect(x, y, tw, th); g.fillStyle = "#FFFFFF"; g.textBaseline = "middle"; g.fillText(t, x + (c && w < 60 ? 2 : 5), y + th / 2 + 0.5); } };
  if(B.fl && B.what === "bld") B.fl.forEach(o => { const c = o.k === "" ? _dwShC.q : _dwShC[o.role]; box(o.a, B.bd.at === o.no, o.k === "" ? o.no + " ?" : o.k === "x" ? String(o.no) : o.no + " · " + (typeof o.k === "number" || o.k === "r" || o.k === "o" ? dwShFloorLb(o.k) : o.k), c); });
  else B.sheets.forEach((s, i) => { if(!(B.pick === i && B.area)) box(s.a, false, String(i + 1)); });
  if(B.area && B.what !== "bld") box(B.area, true, B.pick >= 0 ? String(B.pick + 1) : "");
  if(B.drag) box(B.drag, true, "");
  cv.style.touchAction = B.box ? "none" : "auto";
}
function _dwBigMapOn(){
  const cv = document.getElementById("bgMap"); if(!cv) return;
  const at = ev => { const r = cv.getBoundingClientRect(), v = _dwBigView(_dwBig, cv); return [(ev.clientX - r.left - v.x) / v.k, (v.y - (ev.clientY - r.top)) / v.k]; };
  let p0 = null, s0 = null;
  cv.onpointerdown = ev => { if(!_dwBig) return; p0 = at(ev); s0 = [ev.clientX, ev.clientY]; if(_dwBig.box){ ev.preventDefault(); try{ cv.setPointerCapture(ev.pointerId); }catch(e){} } };
  cv.onpointermove = ev => { const B = _dwBig; if(!B || !B.box || !p0) return; const p = at(ev); B.drag = [Math.min(p0[0], p[0]), Math.min(p0[1], p[1]), Math.max(p0[0], p[0]), Math.max(p0[1], p[1])]; _dwBigMapDraw(); };
  cv.onpointerup = ev => {
    const B = _dwBig, a = p0; p0 = null; if(!B || !a) return;
    const far = Math.hypot(ev.clientX - s0[0], ev.clientY - s0[1]), d = B.drag; B.drag = null;
    if(B.box){ if(d && far > 12){ B.area = d; B.pick = -1; B.box = false; } _dwBigFresh(); return; }
    if(far > 10) return;
    let k = -1, ks = Infinity; B.sheets.forEach((s, i) => { const q = s.a, ar = (q[2] - q[0]) * (q[3] - q[1]); if(a[0] >= q[0] && a[0] <= q[2] && a[1] >= q[1] && a[1] <= q[3] && ar < ks){ k = i; ks = ar; } });
    if(k >= 0) B.fl && B.what === "bld" ? dwShTap(k) : dwBigPick(k);
  };
  cv.onpointercancel = () => { p0 = null; if(_dwBig){ _dwBig.drag = null; _dwBigMapDraw(); } };
}

// ── second look, and saving ──
window.dwBigGo = async function(mode){
  const B = _dwBig; if(!B || B.busy) return;
  if(!B.keep.size) return toast("Keep at least one layer");
  if(mode){ B.mode = mode; B.own = true; B.est = _dwBigEst(B); }
  B.busy = true; B.stage = "Reading what you chose";
  try{ localStorage.setItem(DW_BIG_MARK, B.name + "|" + B.size); }catch(e){}
  _dwBigBar(_dwBigKind(B.x), B.name);
  let r;
  try{ r = await B.S.run("load", {keep:[...B.keep], area:B.area, mode:B.mode, texts:B.texts, hatch:B.hatch, fine:false, maxV:DW_BIG_MAXV, maxE:DW_BIG_MAXE, maxB:3e8, tol:B.tol, min:B.min, goal:DW_BIG_LIGHT, clip:true, top:(DW_UNITS[B.unit] || DW_UNITS.mm).upm * 1.2}); }
  catch(e){ if(_dwBig !== B) return; B.busy = false; try{ localStorage.removeItem(DW_BIG_MARK); }catch(x){} return _dwBigFail(e, !B.S.over && (e.dw !== "mem")); }
  if(_dwBig !== B) return;
  B.busy = false;
  try{ localStorage.removeItem(DW_BIG_MARK); }catch(e){}
  if(r.none) return _dwBigAsk("Nothing to bring in", "The chosen layers hold nothing to draw" + (B.area ? " in this part of the sheet." : "."), false);
  const big = r.ok ? r.data.length : 0, rank = r.full ? 2 : _dwBigRank(r.mode, {v:r.nv, n:r.n, mb:big}), lighter = B.mode === "cad" ? "out" : B.mode === "out" ? "light" : "";
  if(rank === 2) return _dwBigAsk("Too much for a phone", `${r.full ? `Reading stopped after ${_dwK(r.nv)} points${r.nObj ? ` and ${_dwK(r.nObj)} objects` : ""}` : `What was chosen comes to ${_dwK(r.nv)} points and ${_dwMB(big)} MB`}${r.hatch > 100000 ? `, ${_dwK(r.hatch)} of them in hatches` : ""}. Nothing was imported. ${B.area ? "Draw a smaller box, keep fewer layers" : B.sheets.length ? "Tap one drawing on the map, keep fewer layers" : "Draw a box round the part you need, keep fewer layers"}${lighter ? ", or take a lighter way" : ""}.`, lighter);
  B.res = r;
  const lo = r.mode === "light" && r.min > B.min * 1.01 ? r.min / (DW_UNITS[B.unit] || DW_UNITS.mm).upm : 0; r.lost = lo ? _dwBigLen(lo) : "";
  if(lo > 0.3) return _dwBigAsk("Small detail was left out", `To stay under ${_dwK(DW_BIG_LIGHT)} points, which a phone moves smoothly, everything smaller than ${r.lost} was left out. ${B.area ? "A smaller box or fewer layers keep more of it." : B.sheets.length ? "One drawing on the map or fewer layers keep more of it." : "A box round the part you need or fewer layers keep more of it."}`, "", true);
  if(rank === 1) return _dwBigAsk("It will open, but slowly", `${_dwK(r.nv)} points${r.n ? ` in ${_dwK(r.n)} objects` : ""}, ${_dwMB(big)} MB to save. A phone needs some seconds to open this and moves it slowly. A computer does not mind.`, lighter, true);
  return dwBigSave();
};
function _dwBigAsk(title, msg, lighter, may){
  const lb = {out:"Outlines instead", light:"Light outlines instead"}[lighter];
  dwSheet(`${dwSheetHead(title, _dwBig.name)}<div class="dw-body"><p class="dw-p">${escapeHtml(msg)}</p>
    <div class="bg-acts">${may ? `<button type="button" class="btn btn-primary" onclick="dwBigSave()">Import it as it is</button>` : ""}${lb ? `<button type="button" class="btn ${may ? "btn-secondary" : "btn-primary"}" onclick="dwBigGo('${lighter}')">${lb}</button>` : ""}<button type="button" class="btn btn-secondary" onclick="dwBigPanel()">Choose less</button></div></div>
    <div class="dw-ft"><button class="btn btn-secondary" onclick="dwBigDrop()">Cancel</button></div>`, {sticky:true});
  const x = document.querySelector("#dwSheet .dw-x"); if(x) x.setAttribute("onclick", "dwBigDrop()");
}
window.dwBigSave = async function(){
  const B = _dwBig, r = B && B.res; if(!r || !r.ok) return;
  B.S.end();                                                        // the worker's memory goes before the file is saved and drawn
  dwBusy("Importing " + B.name, `Saving ${_dwMB(r.data.length)} MB…`);
  try{
    const f = await dwFilePut(r.data, {did:B.did, kind:"bg", enc:r.enc, onProgress:(a, n) => dwBusyMsg(n > 1 ? `Saving part ${a} of ${n}…` : "Saving…")});
    const bg = {kind:"dxf", fid:f.fid, parts:f.parts, enc:f.enc, bytes:f.bytes, name:B.name, ext:r.ext, layers:r.L.map(l => ({n:l[0], c:l[1]})), units:B.unit, ver:r.hdr.ver || "", at:dwNow(), by:dwMe()};
    if(r.mode === "cad"){ bg.cad = 2; bg.n = r.n; } if(B.x && B.x.fromPdf) bg.pdf = {n:B.x.fromPdf};
    const ms = dwMissOf(B.sc); if(ms.length) bg.miss = _dwShMiss(ms);              // v350: also said later, from the drawing's menu
    if(!B.area && B.sheets.length > 1) bg.many = B.sheets.length;                   // and that it holds several drawings side by side
    B.res = null; r.data = "";
    await dwApplyBg(B.did, bg, {org:r.o, upm:DW_UNITS[B.unit].upm, units:B.unit, bgMode:B.col, many:bg.many && typeof dwShShare === "function" ? dwShShare(B.sheets, r.ext) : 0});
    if(_dwBig === B) _dwBig = null;
    dwSheetClose();
    saveToast(`Background imported ✓ — ${r.mode === "cad" ? r.n.toLocaleString("en-GB") + " objects you can edit" : _dwK(r.nv) + " points as outlines" + (r.lost ? `, without detail smaller than ${r.lost}` : "")}${r.outliers ? " (far-away objects ignored for the view)" : ""}`);
  }catch(e){ if(_dwBig === B) _dwBig = null; _dwBigFail(e); }
};

// ════════════════════════════════════════════════════════════════════════════
//  ZIP
// ════════════════════════════════════════════════════════════════════════════
// The files in a ZIP, from the list at its end: {name, m (0 stored, 8 deflated), c, u (sizes), at (where its bytes start)}.
async function dwZipList(file){
  const sz = file.size, tail = new DataView(await file.slice(Math.max(0, sz - 66000)).arrayBuffer()), t0 = Math.max(0, sz - 66000);
  let p = tail.byteLength - 22; while(p >= 0 && tail.getUint32(p, true) !== 0x06054b50) p--;
  if(p < 0) throw Object.assign(new Error("zip"), {dw:"zipbad"});
  let n = tail.getUint16(p + 10, true), len = tail.getUint32(p + 12, true), at = tail.getUint32(p + 16, true);
  const u64 = (d, o) => d.getUint32(o, true) + d.getUint32(o + 4, true) * 4294967296;
  if((n === 0xFFFF || at === 0xFFFFFFFF || len === 0xFFFFFFFF) && p >= 20 && tail.getUint32(p - 20, true) === 0x07064b50){
    const q = new DataView(await file.slice(u64(tail, p - 12), u64(tail, p - 12) + 56).arrayBuffer()); n = u64(q, 32); len = u64(q, 40); at = u64(q, 48);
  }
  const d = new DataView(await file.slice(at, at + len).arrayBuffer()), out = [];
  for(let o = 0; o + 46 <= d.byteLength && out.length < 5000 && d.getUint32(o, true) === 0x02014b50;){
    const fl = d.getUint16(o + 8, true), m = d.getUint16(o + 10, true), nl = d.getUint16(o + 28, true), xl = d.getUint16(o + 30, true), cl = d.getUint16(o + 32, true), raw = new Uint8Array(d.buffer, o + 46, nl);
    let c = d.getUint32(o + 20, true), u = d.getUint32(o + 24, true), lo = d.getUint32(o + 42, true), nm;
    try{ nm = new TextDecoder("utf-8", {fatal:true}).decode(raw); }catch(e){ nm = new TextDecoder("windows-1256").decode(raw); }
    for(let x = o + 46 + nl, xe = x + xl; x + 4 <= xe;){ const id = d.getUint16(x, true), l = d.getUint16(x + 2, true); if(id === 1){ let y = x + 4; if(u === 0xFFFFFFFF){ u = u64(d, y); y += 8; } if(c === 0xFFFFFFFF){ c = u64(d, y); y += 8; } if(lo === 0xFFFFFFFF) lo = u64(d, y); } x += 4 + l; }
    if(!/\/$/.test(nm)) out.push({name:nm, m, c, u, lo, enc:!!(fl & 1)});
    o += 46 + nl + xl + cl;
  }
  return out;
}
async function dwImportZip(did, file){
  dwBusy("Opening " + file.name, "Looking into the ZIP…");
  let L;
  try{ L = await dwZipList(file); }catch(e){ return _dwZipFail(file.name, "This ZIP could not be opened. It is damaged, or it was not downloaded whole."); }
  const ok = L.filter(z => /\.(dxf|dwg|pdf|png|jpe?g|webp)$/i.test(z.name) && !/(^|\/)(__MACOSX\/|\._)/.test(z.name)), cad = ok.filter(z => /\.(dxf|dwg)$/i.test(z.name)), C = cad.length ? cad : ok;
  if(!C.length) return _dwZipFail(file.name, "There is no drawing in this ZIP. It can hold a DXF, a DWG, a PDF or a picture.");
  dwSheetClose();
  const nm = z => z.name.split("/").pop();
  let z = C[0];
  if(C.length > 1){
    const i = await uiChoose("Which drawing?", C.slice(0, 60).map((q, k) => ({v:String(k), label:nm(q), note:_dwMB(q.u) + " MB" + (q.name.includes("/") ? " · " + q.name.split("/").slice(0, -1).join("/") : "")})), {title:file.name});
    if(i == null) return; z = C[Number(i)];
  }
  if(z.enc) return _dwZipFail(file.name, "This ZIP is locked with a password. Take the drawing out of it first.");
  if(z.m !== 0 && z.m !== 8) return _dwZipFail(file.name, "This ZIP was packed in a way that cannot be opened here. Pack the drawing again as an ordinary ZIP.");
  try{
    const h = new DataView(await file.slice(z.lo, z.lo + 30).arrayBuffer());
    if(h.byteLength < 30 || h.getUint32(0, true) !== 0x04034b50) throw new Error("zip");
    z.at = z.lo + 30 + h.getUint16(26, true) + h.getUint16(28, true);
    if(/\.dxf$/i.test(z.name) && z.u > DW_BIG_FROM) return await dwBigOpen(did, {file, zip:{m:z.m, at:z.at, c:z.c, u:z.u}}, {name:nm(z)});
    dwBusy("Opening " + nm(z), "Taking it out of the ZIP…");
    const part = file.slice(z.at, z.at + z.c), blob = z.m === 0 ? part : await new Response(part.stream().pipeThrough(new DecompressionStream("deflate-raw"))).blob();
    if(blob.size !== z.u) throw new Error("zip");
    const ext = z.name.split(".").pop().toLowerCase(), type = {pdf:"application/pdf", png:"image/png", jpg:"image/jpeg", jpeg:"image/jpeg", webp:"image/webp"}[ext] || "";
    return await dwImportFile(did, new File([blob], nm(z), {type}));
  }catch(e){ return _dwZipFail(file.name, typeof DecompressionStream === "undefined" ? _dwBigWhy({dw:"nozip"}) : "The drawing could not be taken out of this ZIP. It is damaged, or it was not downloaded whole."); }
}
function _dwZipFail(name, why){
  dwSheet(`${dwSheetHead("ZIP not opened", name)}<div class="dw-body"><p class="dw-p">${escapeHtml(why)}</p></div><div class="dw-ft"><button class="btn btn-primary" onclick="dwSheetClose()">OK</button></div>`);
}
Object.assign(window, {dwBigOpen, dwBigSession, dwImportZip, dwZipList, _dwBigEng, _dwBigSrc, _dwBigSheets, _dwBigEst});
function _dwBigReady(){ return true; }
