// Girêk — ELV Drawings (v371) · a film of the 3D view, with motion blur
// ═══════════════════════════════════════════════════════════════════════════
//  The quick videos of 92 and 94 record the screen while it runs: on a phone
//  that draws twelve pictures a second, the video has twelve. This film draws
//  every one of its thirty pictures in full, however long each takes.
//  Motion blur belongs to a film: each picture holds what moved while the
//  shutter was open. In the view one turns by hand it would only smear what
//  one is looking for and cost several frames for each, so it isn't there, nor
//  on a plan, where nothing moves.
//  · Outside: once round the model, down to the view as it stands, or through
//    the views saved with the drawing (94), on a smooth curve.
//  · Inside: the tour through the rooms (92). The clock of the page runs with
//    the film, so doors, gates and cars (96, 109) move at their true speed.
//  · Every picture is drawn one to sixteen times within the time the shutter
//    is open, as fast as things move on it.
//  · MP4 (H.264) where the browser can, for WhatsApp; WebM otherwise. The file
//    is written here, on the phone: nothing is sent anywhere.
// ═══════════════════════════════════════════════════════════════════════════
const DW_MV = {fps:30, shutter:0.5, max:16, rate:6e6}, DW_MV_SHAPE = {wide:[1280, 720, "Wide"], tall:[720, 1280, "Tall"], sq:[960, 960, "Square"]};
const _dwMvO = {};     // the choices of each drawing, until the app is closed
function dwMvO(S){ const k = S.bl ? "b" + S.bl.F[0].bld.id : S.d.id || "d"; return _dwMvO[k] || (_dwMvO[k] = {path:"around", secs:10, shape:S.cam && S.cam.aspect < 1 ? "tall" : "wide", blur:true}); }

// ── Where the camera is at u (0…1) ──────────────────────────────────────────
function dwMvNow(S){ return {t:S.tgt.toArray(), r:S.rad, th:S.th, ph:S.ph}; }
const _dwMvPol = (t, r, th, ph) => ({p:[t[0] + r * Math.sin(ph) * Math.cos(th), t[1] + r * Math.sin(ph) * Math.sin(th), t[2] + r * Math.cos(ph)], t});
// The views saved from outside, as places of the camera
function dwMvViews(S){ const u = S.bl ? 1 : dwUpm(S.d) || 1; return dvViews(S).filter(v => v.o && !v.o.s).map(v => _dwMvPol([(v.o.x - S.cx) / u, (v.o.y - S.cy) / u, v.o.z], v.o.r, v.o.th, v.o.ph)); }
function dwMvAt(O, H, u){
  if(O.path === "down"){ const e = 1 - Math.pow(1 - u, 3); return _dwMvPol(H.t, H.r * (1 + 1.5 * (1 - e)), H.th - 1.25 * (1 - e), H.ph * (0.55 + 0.45 * e)); }
  if(O.path === "views" && H.V && H.V.length > 1){
    const V = H.V, n = V.length, K = [0]; for(let i = 1; i < n; i++) K.push(K[i - 1] + Math.max(0.3, Math.sqrt(Math.hypot(...V[i].p.map((v, k) => v - V[i - 1].p[k])) + 0.5 * Math.hypot(...V[i].t.map((v, k) => v - V[i - 1].t[k])))));
    // gently off and gently to a stand, even in between
    const a = Math.min(0.2, 0.9 / Math.max(3, O.secs)), w = 1 / (1 - a), e = u < a ? w * u * u / (2 * a) : u > 1 - a ? 1 - w * (1 - u) * (1 - u) / (2 * a) : w * (u - a / 2), T = e * K[n - 1]; let i = 0; while(i < n - 2 && T > K[i + 1]) i++;
    const g = (f, k) => { const P = j => j < 0 ? 2 * V[0][f][k] - V[1][f][k] : j >= n ? 2 * V[n - 1][f][k] - V[n - 2][f][k] : V[j][f][k], Q = j => j < 0 ? 2 * K[0] - K[1] : j >= n ? 2 * K[n - 1] - K[n - 2] : K[j], h = K[i + 1] - K[i], s = (T - K[i]) / h, m = j => (P(j + 1) - P(j - 1)) / (Q(j + 1) - Q(j - 1)) * h; return (1 + 2 * s) * (1 - s) * (1 - s) * P(i) + s * (1 - s) * (1 - s) * m(i) + s * s * (3 - 2 * s) * P(i + 1) + s * s * (s - 1) * m(i + 1); };
    return {p:[0, 1, 2].map(k => g("p", k)), t:[0, 1, 2].map(k => g("t", k))};
  }
  return _dwMvPol(H.t, H.r, H.th + 2 * Math.PI * u, H.ph);
}
function _dwMvPut(S, c){
  if(c.q){ S.cam.position.set(...c.p); S.cam.quaternion.copy(c.q); S.cam.updateMatrixWorld(true); return; }
  const d = Math.hypot(...c.p.map((v, k) => v - c.t[k])) || 1; S.cam.position.set(...c.p); S.cam.near = Math.max(0.02, d / 400); S.cam.far = d + S.size * 30; S.cam.updateProjectionMatrix(); S.cam.lookAt(...c.t); S.cam.updateMatrixWorld(true);
}
const _dwMvSee = c => { if(c.q){ const v = new THREE.Vector3(0, 0, -1).applyQuaternion(c.q); return [[v.x, v.y, v.z], 3]; } const v = c.t.map((x, k) => x - c.p[k]), l = Math.hypot(...v) || 1; return [v.map(x => x / l), l]; };
// How far things move on the picture between two places of the camera, in points
function _dwMvMove(S, a, b, h){ const [u, l] = _dwMvSee(a), [v] = _dwMvSee(b), f = h / 2 / Math.tan(S.cam.fov * Math.PI / 360), mv = Math.hypot(...a.p.map((x, k) => x - b.p[k])); return (Math.acos(Math.max(-1, Math.min(1, u[0] * v[0] + u[1] * v[1] + u[2] * v[2]))) + mv / Math.max(1, l) * 0.6) * f; }
// One picture of the film onto cx: at(q) is the place of the camera while the shutter is open, q from 0 to 1
function dwMvFrame(S, at, blur, cx, w, h){
  const n = blur ? Math.max(1, Math.min(DW_MV.max, Math.ceil(_dwMvMove(S, at(0), at(1), h) / 2.5))) : 1, V = dvS(S); _dwMvPut(S, at(0)); dwFrSteps(S, 8);
  for(let j = 0; j < n; j++){ if(j) _dwMvPut(S, at(j / n)); S.still = true; const b = V.busy; V.busy = true; try{ V.r0(S.scene, S.cam); dvPost(S, V.r0); } finally { V.busy = b; } cx.globalAlpha = 1 / (j + 1); cx.drawImage(S.R.domElement, 0, 0, w, h); }
  cx.globalAlpha = 1; return n;
}

// ── The file ────────────────────────────────────────────────────────────────
const _dwMvJoin = L => { let n = 0; L.forEach(a => { n += a.length; }); const o = new Uint8Array(n); n = 0; L.forEach(a => { o.set(a, n); n += a.length; }); return o; };
const _dwMvBE = (v, n) => { const o = new Uint8Array(n); for(let i = n - 1; i >= 0; i--){ o[i] = v % 256; v = Math.floor(v / 256); } return o; };
const _dwMvS = s => Uint8Array.from(s, c => c.charCodeAt(0));
// f = {w, h, fps, desc (avcC), color, L:[{b, key, ts}]}: one track, one block of pictures
function dwMvMp4(f){
  const u32 = v => _dwMvBE(v < 0 ? v + 4294967296 : v, 4), u16 = v => _dwMvBE(v, 2), box = (t, ...a) => { const b = _dwMvJoin(a.map(x => typeof x === "string" ? _dwMvS(x) : x instanceof Uint8Array ? x : Uint8Array.from(x))); return _dwMvJoin([u32(b.length + 8), _dwMvS(t), b]); }, full = (t, v, fl, ...a) => box(t, [v, fl >> 16 & 255, fl >> 8 & 255, fl & 255], ...a), z = n => new Uint8Array(n);
  const n = f.L.length, D = 1000, ts = D * f.fps, dur = n * D, ms = Math.round(n / f.fps * 1000), mx = [65536, 0, 0, 0, 65536, 0, 0, 0, 1073741824].map(u32), off = f.L.map((c, i) => Math.round(c.ts * f.fps / 1e6 - i) * D), late = off.some(v => v), col = f.color, C = {pr:{bt709:1, bt470bg:5, smpte170m:6}, tr:{bt709:1, smpte170m:6, "iec61966-2-1":13}, mt:{rgb:0, bt709:1, bt470bg:5, smpte170m:6}};
  const nclx = col && C.mt[col.matrix] != null ? box("colr", "nclx", u16(C.pr[col.primaries] || 1), u16(C.tr[col.transfer] || 1), u16(C.mt[col.matrix]), [col.fullRange ? 128 : 0]) : z(0);
  const avc1 = box("avc1", z(6), u16(1), z(16), u16(f.w), u16(f.h), u32(4718592), u32(4718592), z(4), u16(1), z(32), u16(24), [255, 255], box("avcC", f.desc), nclx);
  const ftyp = box("ftyp", "isom", u32(512), "isomiso2avc1mp41"), moov = at => box("moov",
    full("mvhd", 0, 0, z(8), u32(1000), u32(ms), u32(65536), u16(256), z(10), ...mx, z(24), u32(2)),
    box("trak", full("tkhd", 0, 3, z(8), u32(1), z(4), u32(ms), z(8), z(8), ...mx, u32(f.w * 65536), u32(f.h * 65536)),
      box("mdia", full("mdhd", 0, 0, z(8), u32(ts), u32(dur), u16(21956), z(2)), full("hdlr", 0, 0, z(4), "vide", z(12), "Video\0"),
        box("minf", full("vmhd", 0, 1, z(8)), box("dinf", full("dref", 0, 0, u32(1), full("url ", 0, 1))), box("stbl", full("stsd", 0, 0, u32(1), avc1), full("stts", 0, 0, u32(1), u32(n), u32(D)),
          late ? full("ctts", 1, 0, u32(n), ..._dwMvPairs(off, u32)) : z(0), full("stss", 0, 0, u32(f.L.filter(c => c.key).length), ...f.L.map((c, i) => c.key ? u32(i + 1) : z(0))), full("stsc", 0, 0, u32(1), u32(1), u32(n), u32(1)), full("stsz", 0, 0, u32(0), u32(n), ...f.L.map(c => u32(c.b.length))), full("stco", 0, 0, u32(1), u32(at)))))));
  const head = ftyp.length + moov(0).length + 8; let sz = 8; f.L.forEach(c => { sz += c.b.length; }); return [ftyp, moov(head), u32(sz), _dwMvS("mdat"), ...f.L.map(c => c.b)];
}
const _dwMvPairs = (off, u32) => { const o = []; off.forEach(v => o.push(u32(1), u32(v))); return o; };
function dwMvWebm(f){
  const vi = n => n < 127 ? [128 | n] : n < 16383 ? [64 | n >> 8, n & 255] : n < 2097151 ? [32 | n >> 16, n >> 8 & 255, n & 255] : [16 | n >> 24, n >> 16 & 255, n >> 8 & 255, n & 255], hx = s => s.match(/../g).map(x => parseInt(x, 16)), el = (id, ...a) => { const b = _dwMvJoin(a.map(x => typeof x === "string" ? _dwMvS(x) : x instanceof Uint8Array ? x : Uint8Array.from(x))); return _dwMvJoin([Uint8Array.from(hx(id)), Uint8Array.from(vi(b.length)), b]); };
  const num = v => { let n = 1; while(v >= Math.pow(256, n)) n++; return _dwMvBE(v, n); }, dbl = v => { const o = new Uint8Array(8); new DataView(o.buffer).setFloat64(0, v); return o; }, ms = f.L.length / f.fps * 1000;
  const cl = []; let cur = null; f.L.forEach(c => { const t = Math.round(c.ts / 1000); if(!cur || c.key || t - cur.t > 20000){ cur = {t, L:[]}; cl.push(cur); } const r = t - cur.t; cur.L.push(el("a3", [129, r >> 8 & 255, r & 255, c.key ? 128 : 0], c.b)); });
  return [el("1a45dfa3", el("4286", [1]), el("42f7", [1]), el("42f2", [4]), el("42f3", [8]), el("4282", "webm"), el("4287", [4]), el("4285", [2])),
    el("18538067", el("1549a966", el("2ad7b1", num(1000000)), el("4d80", "Girek"), el("5741", "Girek"), el("4489", dbl(ms))), el("1654ae6b", el("ae", el("d7", [1]), el("73c5", [1]), el("9c", [0]), el("83", [1]), el("86", f.id), el("23e383", num(Math.round(1e9 / f.fps))), el("e0", el("b0", num(f.w)), el("ba", num(f.h))))), ...cl.map(c => el("1f43b675", el("e7", num(c.t)), ...c.L)))];
}
// What this browser can write: MP4 first
async function dwMvCan(w, h){
  if(typeof VideoEncoder === "undefined" || typeof VideoFrame === "undefined") return null;
  for(const [k, codec, id] of [["mp4", "avc1.4d0028"], ["mp4", "avc1.42e028"], ["mp4", "avc1.42001f"], ["webm", "vp09.00.40.08", "V_VP9"], ["webm", "vp8", "V_VP8"]]){ const c = {codec, width:w, height:h, bitrate:DW_MV.rate, framerate:DW_MV.fps}; if(k === "mp4") c.avc = {format:"avc"}; try{ const r = await VideoEncoder.isConfigSupported(c); if(r && r.supported) return {k, c, id}; }catch(e){} } return null;
}

// ── The clock of the page, one picture of the film at a time ────────────────
// Doors, gates and cars move by the time between two frames of the screen. While the tour is filmed that time is the film's.
let _dwMvOff = 0;      // so far the page's clock stands ahead after a film that was made faster than it runs
const _dwMvRaf = typeof window !== "undefined" && window.requestAnimationFrame ? window.requestAnimationFrame.bind(window) : null;
const _dwMvCaf = _dwMvRaf ? window.cancelAnimationFrame.bind(window) : null;
const _dwMvT = typeof performance !== "undefined" ? performance.now.bind(performance) : Date.now;
function _dwMvSet(raf, caf, now){ window.requestAnimationFrame = raf; window.cancelAnimationFrame = caf; performance.now = now; }
function dwMvClock(){
  let t = _dwMvT() + _dwMvOff, id = 9e8; const Q = new Map(); _dwMvSet(f => { Q.set(++id, f); return id; }, i => { if(!Q.delete(i)) _dwMvCaf(i); }, () => t);
  return {go(ms){ t += ms; const L = [...Q.values()]; Q.clear(); L.forEach(f => { try{ f(t); }catch(e){ console.warn("film clock", e); } }); },
    end(){ _dwMvOff = Math.max(0, t - _dwMvT()); if(_dwMvOff > 0) _dwMvSet(f => _dwMvRaf(n => f(n + _dwMvOff)), _dwMvCaf, () => _dwMvT() + _dwMvOff); else { window.requestAnimationFrame = _dwMvRaf; window.cancelAnimationFrame = _dwMvCaf; performance.now = _dwMvT; } Q.forEach(f => window.requestAnimationFrame(f)); Q.clear(); }};
}

// ── Making it ───────────────────────────────────────────────────────────────
const _dwMvNeed0 = _dw3Need;
const _dwMvSize0 = _dw3Size;
const _dwMvFine0 = dvFine;
const _dwMvSharp0 = dvSharp;
_dw3Need = function(){ if(_dw3 && _dw3.mv) return; return _dwMvNeed0(); };
_dw3Size = function(){ if(_dw3 && _dw3.mv) return; return _dwMvSize0(); };
dvFine = function(S){ return S.mv ? 1 : _dwMvFine0(S); };
dvSharp = function(S, dt){ if(S.mv) return; return _dwMvSharp0(S, dt); };
window.dwMvMake = async function(){
  const S = _dw3; if(!S || !S.R || S.mv || S.lite) return; const V = dvS(S), O = dwMvO(S), tour = !!S.walk, H = tour ? null : dwMvNow(S); if(V.show || V.rec || tour && S.walk.mr) return; if(!_dvMayOut(S)) return; if(H) H.V = O.path === "views" ? dwMvViews(S) : null;
  if(H && O.path === "views" && H.V.length < 2) return toast("Save two views or more from outside first: turn the model, then Present › Save this view");
  const [w, h] = DW_MV_SHAPE[O.shape] || DW_MV_SHAPE.wide, can = await dwMvCan(w, h); if(_dw3 !== S || S.mv || !!S.walk !== tour) return; if(!can) return toast("This browser cannot make a video. Chrome on a phone or a computer can");
  dwSheetClose(); dvHalt(S); dvCardShut(); if(V.ms) dvMeasure(); if(tour && S.walk.tour) _dwWkStop(S); V.out = null; dvOutBox(S);
  const L = [], rest = ms => new Promise(r => setTimeout(r, ms)), pr = S.R.getPixelRatio(), W0 = S.cv.clientWidth, H0 = S.cv.clientHeight, as = S.cam.aspect, hid = [], real = S.R.render, wq = S.wkQ; let M = null, C = null, desc = null, color = null, err = null, enc = null, wake = null, rl = null, N = Math.max(2, Math.round(O.secs * DW_MV.fps));
  try{
    if(tour){ C = dwMvClock(); S.walk.F = null; if(dwWalkTour() !== true) return; N = Math.max(2, Math.ceil(S.walk.F.secs * DW_MV.fps)); }
    M = S.mv = V.show = {stop:false}; S.ov.classList.add("v3-play"); _dw3Bar(); _dwMvBox(S, N);
    try{ if(navigator.wakeLock) wake = await navigator.wakeLock.request("screen"); }catch(e){}
    enc = new VideoEncoder({output:(c, m) => { const b = new Uint8Array(c.byteLength); c.copyTo(b); L.push({b, key:c.type === "key", ts:c.timestamp}); const dc = m && m.decoderConfig; if(dc){ if(dc.description && !desc) desc = new Uint8Array(dc.description.buffer ? dc.description.buffer.slice(dc.description.byteOffset, dc.description.byteOffset + dc.description.byteLength) : dc.description.slice(0)); if(dc.colorSpace) color = dc.colorSpace; } }, error:e => { err = e; }}); enc.configure(can.c);
    S.R.setPixelRatio(1); S.R.setSize(w, h, false); S.cam.aspect = w / h; S.cam.updateProjectionMatrix(); S.cv.style.objectFit = "contain"; rl = S.rlQ; S.rlQ = 1; S.scene.traverse(o => { if((o.isSprite || o.userData.lb) && o.visible){ o.visible = false; hid.push(o); } }); if(S.R.shadowMap) S.R.shadowMap.needsUpdate = true;
    S.R.render = function(sc, cam){ if(cam === S.cam && !S.R.getRenderTarget()) return; return real.apply(S.R, arguments); };      // the walk only says where one stands, and what was asked for before waits: the film draws
    const cv = document.createElement("canvas"); cv.width = w; cv.height = h; const cx = cv.getContext("2d", {alpha:false}), t0 = _dwMvT(), T = THREE; let away = 0, was = null, i = 0; const pose = () => { S.cam.updateMatrixWorld(); return {p:S.cam.position.toArray(), q:S.cam.quaternion.clone()}; }, sz = v => { const f = S.R.getDrawingBufferSize(new T.Vector2()); if(f.x !== w || f.y !== h){ S.R.setPixelRatio(1); S.R.setSize(w, h, false); } return v; };
    if(tour){ C.go(1000 / DW_MV.fps); was = pose(); }
    for(; (tour ? S.walk && S.walk.tour && i < N * 1.5 : i < N) && !M.stop && !err && _dw3 === S; i++){
      while(document.hidden && !M.stop && _dw3 === S){ await rest(300); away += 300; }
      if(S.R.getContext().isContextLost()) throw new Error("the phone needed its memory for something else. Close other apps, or choose a shorter film");
      if(tour){ C.go(1000 / DW_MV.fps); if(!S.walk) break; const a = was, b = was = pose(), q = new T.Quaternion(), P = k => ({p:a.p.map((x, j) => x + (b.p[j] - x) * k), q:q.clone().slerpQuaternions(a.q, b.q, k)}); dwMvFrame(S, sz(k => P(k * DW_MV.shutter)), O.blur, cx, w, h); _dwMvPut(S, b); }
      else { const n1 = O.path === "around" ? N : N - 1, u = i / n1; dwMvFrame(S, sz(k => dwMvAt(O, H, Math.min(1, u + k * DW_MV.shutter / n1))), O.blur, cx, w, h); }
      const f = new VideoFrame(cv, {timestamp:Math.round(i * 1e6 / DW_MV.fps), duration:Math.round(1e6 / DW_MV.fps)}); try{ enc.encode(f, {keyFrame:i % 60 === 0}); } finally { f.close(); }
      while(enc.encodeQueueSize > 4 && !err) await rest(8);
      if(i % 5 === 0 || i === N - 1) _dwMvProg(S, i + 1, N, _dwMvT() - t0 - away); await rest(0);
    }
    if(err) throw err; if(!M.stop && _dw3 === S){ await enc.flush(); if(err) throw err; if(!L.length || can.k === "mp4" && !desc) throw new Error("the browser gave no pictures back"); }
    if(!M.stop && _dw3 === S){ const f = {w, h, fps:DW_MV.fps, desc, color, id:can.id, L}, mp4 = can.k === "mp4", type = mp4 ? "video/mp4" : "video/webm", blob = new Blob(mp4 ? dwMvMp4(f) : dwMvWebm(f), {type}); V.out = {blob, type, name:`${S.bl ? _dwBFile(S.bl.F) : dwFileBase(S.d)} ${tour ? "tour" : "3D"} film.${can.k}`}; }
  }catch(e){ console.warn("3d film", e); if(_dw3 === S) toast("The film could not be made: " + ((e && e.message) || e)); }
  finally{
    try{ if(enc && enc.state !== "closed") enc.close(); }catch(e){} try{ if(wake) wake.release(); }catch(e){} if(S.R) S.R.render = real; if(C) C.end(); hid.forEach(o => { o.visible = true; });
    S.mv = null; if(V.show === M) V.show = null; if(rl != null) S.rlQ = rl; S.wkQ = wq;
    if(_dw3 === S && S.R){ if(S.walk && S.walk.tour) _dwWkStop(S); S.ov.classList.remove("v3-play"); const e = document.getElementById("dwMvB"); if(e) e.remove(); S.cv.style.objectFit = ""; S.R.setPixelRatio(pr); S.R.setSize(W0, H0, false); S.cam.aspect = as; if(S.R.shadowMap) S.R.shadowMap.needsUpdate = true; _dw3Bar(); _dw3Size(); _dw3Apply(); _dvRest(S); if(V.out) dvOutBox(S); }
  }
};
window.dwMvStop = function(){ if(_dw3 && _dw3.mv) _dw3.mv.stop = true; };
function _dwMvProg(S, i, n, ms){ const b = document.getElementById("dwMvI"), t = document.getElementById("dwMvN"), s = Math.round(ms / i * Math.max(0, n - i) / 1000); if(b) b.style.width = Math.min(100, Math.round(i * 100 / n)) + "%"; if(t) t.textContent = `Picture ${Math.min(i, n)} of ${n}${i >= 15 && i < n ? s >= 90 ? ` \u00B7 about ${Math.round(s / 60)} min left` : ` \u00B7 about ${Math.max(1, s)} s left` : ""}. Keep this screen open.`; }
// Lies over the picture while the film is made: nothing under it takes a touch
function _dwMvBox(S, n){ let e = document.getElementById("dwMvB"); if(!e){ e = document.createElement("div"); e.id = "dwMvB"; e.className = "mv-b"; document.getElementById("dw3st").appendChild(e); } e.innerHTML = `<div class="film-rec" role="status"><b>Making the film</b><div class="mv-p"><i id="dwMvI"></i></div><div class="dw-note" id="dwMvN">${n} pictures. Keep this screen open.</div><div class="dwx-btns"><button type="button" class="btn btn-sm btn-secondary" onclick="dwMvStop()">\u25A0 Stop</button></div></div>`; }

// ── The choices ─────────────────────────────────────────────────────────────
window.dwMvSet = function(k, v){ const S = _dw3; if(!S || S.mv) return; const O = dwMvO(S); if(k === "secs") O.secs = Math.max(4, Math.min(30, Number(v) || 10)); else if(k === "blur") O.blur = !!v; else O[k] = v; dwMvOpen(); };
window.dwMvOpen = function(){
  const S = _dw3; if(!S || !S.R || S.mv) return; if(S.lite) return toast("Put Look on Realistic first"); const O = dwMvO(S), can = typeof VideoEncoder !== "undefined", W = !!S.walk, nv = W ? 0 : dwMvViews(S).length, op = (k, L) => `<select onchange="dwMvSet('${k}',this.value)">${L.map(([v, t]) => `<option value="${v}" ${String(O[k]) === String(v) ? "selected" : ""}>${t}</option>`).join("")}</select>`;
  dwSheet(`${dwSheetHead("Film", W ? "The tour through the rooms" : "The model from outside")}<div class="dw-body">
    ${W ? `<div class="dw-note">From where you stand through every room marked on the plan. Doors, gates and cars move as in the walk.</div>` : _dwFld("The way", op("path", [["around", "Once round"], ["down", "Down to this view"], ["views", `Through the saved views (${nv})`]])) + (O.path === "views" && nv < 2 ? `<div class="dw-note">Save two views or more from outside first: turn the model, then Present \u203A Save this view.</div>` : "") + _dwFld("Length", op("secs", [5, 8, 10, 15, 20, 30].map(s => [s, s + " seconds"])))}
    ${_dwFld("Shape", op("shape", Object.keys(DW_MV_SHAPE).map(k => [k, `${DW_MV_SHAPE[k][2]}, ${DW_MV_SHAPE[k][0]} \u00D7 ${DW_MV_SHAPE[k][1]}`])))}
    <div class="dw-tgs"><label class="dw-tg"><input type="checkbox" ${O.blur ? "checked" : ""} onchange="dwMvSet('blur',this.checked)"> <span>Motion blur</span></label></div>
    <div class="dw-note">${can ? `Each of its ${DW_MV.fps} pictures a second is drawn in full, so the film runs smoothly even where the view on this phone does not. It takes longer than the film lasts; the time left is shown.` : "This browser cannot make a film. Chrome on a phone or a computer can."}</div>
  </div><div class="dw-ft"><button type="button" class="btn btn-secondary" onclick="dwSheetClose()">Close</button>${can ? `<button type="button" class="btn btn-primary" onclick="dwMvMake()">Make the film</button>` : ""}</div>`);
};
const _dwMvMore0 = dvBarMore; dvBarMore = window.dvBarMore = function(S, put, btn, tx){ _dwMvMore0(S, put, btn, tx); const V = dvS(S); if(S.lite || V.show || V.rec) return; const W = S.walk; if(W && !(W.R || []).length) return; put("pres", btn(false, "dwMvOpen()", "\u{1F3AC} Film", {off:!!(W && W.mr)})); };
// nothing may change the model or take the hand while a film is being made
["dw3dOpt", "dw3dView", "dw3dLook", "dvLook", "dvTime", "dvSec", "dwLtSet", "dw3dZoom", "dw3dPng", "dw3dExport", "dw3dCutH", "dwWalkOn", "dwWalkOff", "dwWalkFloor", "dvFull"].forEach(k => { const f = window[k]; if(typeof f === "function") window[k] = function(){ if(_dw3 && _dw3.mv) return toast("A film is being made. Stop it first"); return f.apply(this, arguments); }; });
const _dwMvDown0 = _dw3Down;
const _dwMvWheel0 = _dw3Wheel;
const _dwMvClose0 = window.dw3dClose;
_dw3Down = function(ev){ if(_dw3 && _dw3.mv) return; return _dwMvDown0(ev); };
_dw3Wheel = function(ev){ if(_dw3 && _dw3.mv){ ev.preventDefault(); return; } return _dwMvWheel0(ev); };
window.dw3dClose = function(b){ const S = _dw3; if(S && S.mv) S.mv.stop = true; return _dwMvClose0(b); };
dw3dClose = window.dw3dClose;
Object.assign(window, {dwMvAt, dwMvO, dwMvFrame, dwMvMp4, dwMvWebm, dwMvCan, dwMvClock, dwMvViews});
