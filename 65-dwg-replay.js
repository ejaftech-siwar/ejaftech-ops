// Girêk — ELV Drawings (v341) · the installation film
// ═══════════════════════════════════════════════════════════════════════════
//  INSTALLATION FILM
//  Every time a device is marked cabled, installed or commissioned, the app
//  keeps the date (drawingMarks, field "hist"). This file plays those dates
//  back on the plan, day by day, with the progress under it and the site
//  photos of the day in the corner, and records it as a video for the client.
//
//  Days with work get their time on screen, days without pass quickly. The
//  picture on the screen is the picture in the video. Nothing is uploaded:
//  the video is made on the phone and saved or shared from there.
//  This is the last drawing file: _dwReplayReady answers when it has loaded.
// ═══════════════════════════════════════════════════════════════════════════

// ── The days ────────────────────────────────────────────────────────────────
function _filmDay(at){ const t = new Date(at); return isNaN(t) ? "" : `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, "0")}-${String(t.getDate()).padStart(2, "0")}`; }
function _filmNum(day){ const p = day.split("-").map(Number); return Math.round(Date.UTC(p[0], p[1] - 1, p[2]) / 86400000); }
function _filmOf(n){ return new Date(n * 86400000).toISOString().slice(0, 10); }
// ev: [{u, day, iid, st}] in order, u is the place of the event in the film
// (0 to 1); days: [{day, n, a, b}] with the part of the film each one takes.
function dwFilmModel(d, marks){
  const items = (d.items || []).filter(it => { const K = dwKind(it.k); return K && !K.under && dwCountable(it); }), ids = new Set(items.map(x => x.id)), raw = [], ph = [];
  (marks || []).forEach(m => {
    if(!m || m.did !== d.id || !ids.has(m.iid)) return;
    let h = (Array.isArray(m.hist) ? m.hist : []).filter(x => x && DW_MARK[x.st] && _filmDay(x.at));
    if(!h.length && DW_MARK[m.st] && m.st !== "planned" && _filmDay(m.at)) h = [{st:m.st, at:m.at}];
    let was = "planned"; h.slice().sort((a, b) => a.at < b.at ? -1 : 1).forEach(x => { if(x.st === was) return; was = x.st; raw.push({at:String(x.at), day:_filmDay(x.at), iid:m.iid, st:x.st}); });
    (m.ph || []).forEach(x => { if(x && x.fid && _filmDay(x.at)) ph.push({at:String(x.at), day:_filmDay(x.at), fid:x.fid, parts:x.parts || 1, iid:m.iid, cap:phCap(x)}); });
  });
  if(!raw.length) return {items, ev:[], days:[], ph:[], marked:0};
  raw.sort((a, b) => a.at < b.at ? -1 : a.at > b.at ? 1 : 0);
  const by = {}; raw.forEach(e => { (by[e.day] = by[e.day] || []).push(e); });
  const keys = Object.keys(by).sort(), days = []; let w = 0;
  keys.forEach((k, i) => {
    if(i){ const gap = _filmNum(k) - _filmNum(keys[i - 1]) - 1; if(gap > 0){ const gw = Math.min(1.2, gap * 0.15); days.push({gap, from:_filmNum(keys[i - 1]) + 1, a:w, b:w + gw}); w += gw; } }
    const x = Math.min(2.5, 1 + by[k].length / 25); days.push({day:k, n:by[k].length, a:w, b:w + x}); w += x;
  });
  days.forEach(x => { x.a /= w; x.b /= w; });
  days.filter(x => x.day).forEach(x => by[x.day].forEach((e, i) => { e.u = x.a + (x.b - x.a) * (i + 0.5) / by[x.day].length * 0.92; }));
  ph.forEach(p => { const x = days.find(q => q.day === p.day) || days.filter(q => q.day && q.day <= p.day).pop() || days[0], L = ph.filter(q => q.day === p.day).sort((a, b) => a.at < b.at ? -1 : 1); p.u = x.a + (x.b - x.a) * L.indexOf(p) / Math.max(1, L.length); });
  ph.sort((a, b) => a.u - b.u);
  return {items, ev:raw, days, ph, marked:new Set(raw.map(e => e.iid)).size, work:keys.length, first:keys[0], last:keys[keys.length - 1], best:days.filter(x => x.day).reduce((a, x) => x.n > a.n ? x : a, {n:0})};
}
function dwFilmDay(M, u){ const x = M.days.find(q => u < q.b) || M.days[M.days.length - 1]; if(!x) return ""; return x.day || _filmOf(x.from + Math.min(x.gap - 1, Math.floor((u - x.a) / Math.max(1e-9, x.b - x.a) * x.gap))); }
// The state of the job at a point of the film
function dwFilmAt(M, u){
  const st = {}, n = {planned:0, cabled:0, installed:0, commissioned:0}; let k = 0;
  while(k < M.ev.length && M.ev[k].u <= u){ st[M.ev[k].iid] = M.ev[k].st; k++; }
  let w = 0; M.items.forEach(it => { const s = st[it.id] || "planned"; n[s]++; w += DW_MARK[s].w; });
  return {k, st, n, pct:M.items.length ? Math.round(w * 100 / M.items.length) : 0, day:dwFilmDay(M, u)};
}

// ── The picture ─────────────────────────────────────────────────────────────
const DW_FILM_SHAPE = {wide:[1280, 720, "Wide"], tall:[720, 1280, "Tall, for a phone"], sq:[1080, 1080, "Square"]};
const _FILM_MON = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
function _filmDate(day){ const p = day.split("-").map(Number); return day ? `${p[2]} ${_FILM_MON[p[1] - 1]} ${p[0]}` : ""; }
let _film = null;
async function dwFilmOpen(){
  const E = _dwE; if(!E) return; const d = E.d, M = dwFilmModel(d, state.drawingMarks);
  if(!M.ev.length) return toast("No device here has a status yet. Mark devices Cabled, Installed or Commissioned and the film makes itself from the dates");
  const L = dwLayOpen("dwFilm", "Installation film", [d.sheetNo, dwTitleOf(d)].filter(Boolean).join(" \u00B7 "), {cls:"film", act:`<button type="button" class="dw-save" id="filmRec" onclick="dwFilmRecord()">\u23FA Video</button>`,
    stage:`<canvas id="filmCv"></canvas>`, onSize:() => _filmSize(), onClose:() => { const V = _film; _film = null; if(V){ if(V.raf) cancelAnimationFrame(V.raf); if(V.mr && V.mr.state !== "inactive"){ V.drop = true; try{ V.mr.stop(); }catch(e){} } if(V.url) URL.revokeObjectURL(V.url); } }});
  const e = dwPvExt(d, M.items), V = _film = {E, d, M, L, u:0, secs:Math.max(8, Math.min(30, Math.round(M.days.filter(x => x.day).length * 0.9 + 5))), shape:(e.maxX - e.minX) >= (e.maxY - e.minY) * 0.9 ? "wide" : "tall", photos:M.ph.length > 0, im:{}, on:false, t0:0};
  V.kit = dwPvKit({d, bg:E.bg, lay:E.view.lay, items:M.items, px:8, paint:() => {}}); V.kit.need = () => { V.base = null; _filmNeed(); };
  let brand = "EJAF Technology"; try{ brand = reportBrandName() || brand; }catch(x){} V.brand = brand; V.col = "#1B3A6B"; let logo = EJAF_LOGO_IMG;
  try{ const I = prjIdent(d.project); if(I){ if(I.logo) logo = I.logo; if(I.own) V.col = I.color; } }catch(x){}
  V.logo = new Image(); V.logo.onload = _filmNeed; V.logo.src = logo;
  _filmShape(); _filmCtl(); _filmPhotos(V); setTimeout(() => { if(_film === V) dwFilmPlay(true); }, 350);
}
// The site photos of the marks, a few at a time, from the phone or the database
async function _filmPhotos(V){
  const all = V.M.ph, step = Math.max(1, Math.ceil(all.length / 30)), L = V.phs = all.filter((_, i) => i % step === 0);
  for(const p of L){
    if(_film !== V) return; if(V.im[p.fid]) continue;
    try{ const u = await dwFileGet(p.fid, p.parts), im = new Image(); await new Promise((ok, no) => { im.onload = ok; im.onerror = no; im.src = u; }); V.im[p.fid] = im; _filmNeed(); }catch(e){ V.im[p.fid] = 0; }
    const s = document.getElementById("filmPh"); if(s) s.textContent = `${L.filter(x => V.im[x.fid]).length} of ${L.length} ready`;
  }
}
function _filmShape(){
  const V = _film, S = DW_FILM_SHAPE[V.shape], W = V.W = S[0], H = V.H = S[1], tall = H > W, cv = document.getElementById("filmCv"); cv.width = W; cv.height = H;
  V.top = 78; V.bot = tall ? 236 : 128; V.pw = W; V.ph = H - V.top - V.bot;
  const e = dwPvExt(V.d, V.M.items); V.S = Math.min(V.pw / Math.max(1e-9, e.maxX - e.minX), V.ph / Math.max(1e-9, e.maxY - e.minY)); V.cx = (e.minX + e.maxX) / 2; V.cy = (e.minY + e.maxY) / 2; V.base = null; V.lay = null; _filmSize();
}
function _filmSize(){ const V = _film; if(!V) return; const st = V.L.stage, cv = document.getElementById("filmCv"), k = Math.min(st.clientWidth / V.W, st.clientHeight / V.H); cv.style.width = Math.round(V.W * k) + "px"; cv.style.height = Math.round(V.H * k) + "px"; _filmNeed(); }
function _filmNeed(){ const V = _film; if(!V || V.on || V.need) return; V.need = true; requestAnimationFrame(() => { V.need = false; if(_film === V && !V.on) _filmDraw(V); }); }
// One device in its status, on the layer of the devices
function _filmDev(V, P, db, xf, it, s){
  const R = dwItR(it, db), c = _dwPvAt(it, db, R), col = s === "planned" ? "#A9B3BF" : DW_MARK[s].c, F = dwFoot(it, db), r = Math.max(8, R * V.S, F ? Math.max(F.hd, F.hw) * V.S : 0), x = xf.X(c[0]), y = xf.Y(c[1]);
  if(s !== "planned"){ P.style({fill:"#fff"}); P.circle(x, y, r * 1.3); P.style({stroke:col, fill:dwHexMix(col, 0.72), lw:0.8}); P.circle(x, y, r * 1.28); }
  try{ dwPaintPrims(P, dwItemPrims(it, db, {color:col, label:false}), xf); }catch(e){}
  return [x, y, r];
}
function _filmLayer(V, A){
  const db = V.kit.dbOf(V.S), xf = V.kit.xf(V.S, V.cx, V.cy, V.pw, V.ph);
  if(!V.base){ const c = V.base = document.createElement("canvas"); c.width = V.pw; c.height = V.ph; V.kit.paintBase(c.getContext("2d"), 1, V.S, V.cx, V.cy, V.pw, V.ph, 0.5); V.lay = null; }
  const cab = (P, id) => (V.d.cables || []).forEach(c => { if(c.from !== id && c.to !== id) return; const o = c.from === id ? c.to : c.from, so = A.st[o] || "planned", K = dwKind((V.M.items.find(x => x.id === o) || {}).k); if(so === "planned" && !(K && (K.rack || K.panel))) return; try{ dwPaintPrims(P, dwCablePrims(c, db, {label:false}), xf); }catch(e){} });
  if(!V.lay || V.layK > A.k || V.M.ev.slice(V.layK, A.k).some(e => e.st === "planned")){      // from the start, or scrubbed back (v347: or a device put back to Planned, which kept its coloured ring)
    const c = V.lay = V.lay || document.createElement("canvas"); c.width = V.pw; c.height = V.ph; const g = c.getContext("2d"); g.drawImage(V.base, 0, 0);
    const P = new DwPvPaint(g, 1, V.ph); V.M.items.filter(it => A.st[it.id] && A.st[it.id] !== "planned").forEach(it => cab(P, it.id)); V.M.items.forEach(it => _filmDev(V, P, db, xf, it, A.st[it.id] || "planned"));
  } else if(V.layK < A.k){
    const P = new DwPvPaint(V.lay.getContext("2d"), 1, V.ph), L = V.M.ev.slice(V.layK, A.k); L.forEach(e => cab(P, e.iid)); L.forEach(e => { const it = V.M.items.find(x => x.id === e.iid); if(it) _filmDev(V, P, db, xf, it, e.st); });
  }
  V.layK = A.k; return {db, xf};
}
function _filmTxt(g, s, x, y, px, w, col, al, max){ let q = px; do{ g.font = `${w} ${q}px Inter, "IBM Plex Sans Arabic", Arial, sans-serif`; q--; }while(max && g.measureText(s).width > max && q > 9); g.fillStyle = col; g.textAlign = al || "left"; g.textBaseline = "middle"; g.fillText(s, x, y); return g.measureText(s).width; }
function _filmDraw(V){
  const cv = document.getElementById("filmCv"); if(!cv) return; const g = cv.getContext("2d"), W = V.W, H = V.H, A = dwFilmAt(V.M, V.u), X = _filmLayer(V, A), tall = H > W;
  g.fillStyle = "#fff"; g.fillRect(0, 0, W, H); g.drawImage(V.lay, 0, V.top);
  // what has just changed: a ring that opens
  const P = new DwPvPaint(g, 1, V.ph); g.save(); g.translate(0, V.top); g.beginPath(); g.rect(0, 0, V.pw, V.ph); g.clip();
  for(let i = A.k - 1; i >= 0; i--){
    const e = V.M.ev[i], age = (V.u - e.u) * V.secs; if(age > 0.8) break; const it = V.M.items.find(x => x.id === e.iid); if(!it) continue;
    const R = dwItR(it, X.db), c = _dwPvAt(it, X.db, R), r = Math.max(8, R * V.S), t = age / 0.8; g.globalAlpha = 1 - t; g.strokeStyle = DW_MARK[e.st].c; g.lineWidth = 5 * (1 - t) + 1; g.beginPath(); g.arc(X.xf.X(c[0]), V.ph - X.xf.Y(c[1]), r * (1.4 + 3 * t), 0, Math.PI * 2); g.stroke(); g.globalAlpha = 1;
  }
  g.restore();
  // the heading
  g.fillStyle = V.col; g.fillRect(0, 0, W, V.top); let x = 18;
  if(V.logo.complete && V.logo.naturalWidth){ const k = Math.min(50 / V.logo.naturalHeight, 90 / V.logo.naturalWidth), w = V.logo.naturalWidth * k, h = V.logo.naturalHeight * k; g.fillStyle = "#fff"; g.beginPath(); if(g.roundRect) g.roundRect(x, 11, w + 8, 56, 8); else g.rect(x, 11, w + 8, 56); g.fill(); g.drawImage(V.logo, x + 4, 39 - h / 2, w, h); x += w + 24; }
  const ink = _filmInk(V.col); _filmTxt(g, V.d.project || dwTitleOf(V.d), x, 29, 25, 700, ink, "left", W - x - (tall ? 18 : 260)); _filmTxt(g, [V.d.site || V.d.area, V.d.project ? dwTitleOf(V.d) : "", V.d.sheetNo].filter(Boolean).join("  \u00B7  "), x, 57, 16, 500, ink, "left", W - x - (tall ? 18 : 260));
  if(!tall) _filmTxt(g, V.brand, W - 18, 39, 17, 600, ink, "right", 230);
  // the foot: date, bar and counts
  const y0 = H - V.bot; g.fillStyle = "#F3F6FA"; g.fillRect(0, y0, W, V.bot); g.fillStyle = V.col; g.fillRect(0, y0, W, 3);
  const n = V.M.items.length, seg = (bx, by, bw, bh) => { let q = bx; g.fillStyle = "#D7DEE7"; g.fillRect(bx, by, bw, bh); ["commissioned", "installed", "cabled"].forEach(s => { const w = bw * A.n[s] / Math.max(1, n); g.fillStyle = DW_MARK[s].c; g.fillRect(q, by, w, bh); q += w; }); };
  const lg = (bx, by, px, gap) => ["commissioned", "installed", "cabled", "planned"].forEach(s => { g.fillStyle = s === "planned" ? "#A9B3BF" : DW_MARK[s].c; g.beginPath(); g.arc(bx + px * 0.4, by, px * 0.38, 0, 7); g.fill(); bx += px * 1.1; bx += _filmTxt(g, `${DW_MARK[s].lb} ${A.n[s]}`, bx, by, px, 600, "#33404F") + gap; });
  if(tall){ _filmTxt(g, _filmDate(A.day), 24, y0 + 46, 38, 700, "#1A2433"); _filmTxt(g, A.pct + "%", W - 24, y0 + 46, 46, 800, V.col, "right"); seg(24, y0 + 84, W - 48, 24); lg(24, y0 + 140, 19, 16); _filmTxt(g, V.brand, W / 2, y0 + 196, 19, 600, "#5F6E82", "center", W - 48); }
  else { _filmTxt(g, _filmDate(A.day), 24, y0 + 40, 34, 700, "#1A2433"); _filmTxt(g, A.pct + "%", W - 24, y0 + 40, 42, 800, V.col, "right"); seg(24, y0 + 72, W - 48, 16); lg(24, y0 + 108, 18, 26); }
  // the site photo of these days
  if(V.photos && V.phs){
    let p = null; for(const q of V.phs) if(q.u <= V.u && V.im[q.fid]) p = q; const age = p ? (V.u - p.u) * V.secs : 9;
    if(p && age < 2.2){ const im = V.im[p.fid], bw = Math.min(W * 0.34, 330), bh = Math.min(bw * im.naturalHeight / im.naturalWidth, V.ph * 0.6), w = bh * im.naturalWidth / im.naturalHeight, it = V.M.items.find(q => q.id === p.iid), a = Math.min(1, age / 0.2, (2.2 - age) / 0.3);
      g.globalAlpha = Math.max(0, a); g.fillStyle = "#fff"; g.shadowColor = "rgba(0,0,0,.35)"; g.shadowBlur = 14; const cf = '500 14px Inter, "IBM Plex Sans Arabic", Arial, sans-serif', cl = p.cap ? phCapLines(g, p.cap, w - 6, cf, 2) : [];       // v348: its comment, two lines at most
      g.fillRect(W - w - 30, V.top + 16, w + 12, bh + 36 + (cl.length ? cl.length * 19 + 2 : 0)); g.shadowBlur = 0; g.drawImage(im, W - w - 24, V.top + 22, w, bh); _filmTxt(g, (it && it.tag) || "", W - w - 22, V.top + bh + 38, 16, 700, "#1A2433", "left", w - 8); phCapDraw(g, cl, W - w - 22, V.top + bh + 64, w - 6, 19, cf, "#33404F"); g.globalAlpha = 1; }
  }
  const s = document.getElementById("filmU"); if(s && document.activeElement !== s) s.value = Math.round(V.u * 1000); const t = document.getElementById("filmD"); if(t) t.textContent = `${_filmDate(A.day)}, ${A.pct}%`;
}
function _filmInk(c){ const p = [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255).map(v => v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)); return 0.2126 * p[0] + 0.7152 * p[1] + 0.0722 * p[2] > 0.36 ? "#111827" : "#FFFFFF"; }

// ── Playing ─────────────────────────────────────────────────────────────────
// The film ends on the last picture, which stays for two seconds.
function dwFilmPlay(on, done){
  const V = _film; if(!V) return; if(V.raf) cancelAnimationFrame(V.raf); V.raf = 0; const go = on == null ? !V.on : !!on; V.on = go; _filmBtn(); if(!go) return;
  if(V.u >= 1) V.u = 0; let last = performance.now(), hold = 0;
  const step = now => {
    if(_film !== V || !V.on) return; const dt = Math.min(0.25, (now - last) / 1000); last = now;
    if(V.u < 1) V.u = Math.min(1, V.u + dt / V.secs); else hold += dt;
    _filmDraw(V); if(V.u >= 1 && hold >= (done ? 2 : 0)){ V.on = false; V.raf = 0; _filmBtn(); if(done) done(); return; }
    V.raf = requestAnimationFrame(step);
  };
  V.raf = requestAnimationFrame(step);
}
function _filmBtn(){ const V = _film, b = document.getElementById("filmPlay"); if(b) b.textContent = V.on ? "\u275A\u275A Pause" : "\u25B6 Play"; }
function dwFilmSet(k, v){
  const V = _film; if(!V || V.mr) return;
  if(k === "u"){ dwFilmPlay(false); V.u = Number(v) / 1000; } else if(k === "secs"){ V.secs = Number(v) || 15; const e = document.getElementById("filmS"); if(e) e.textContent = V.secs + " s"; } else if(k === "shape"){ V.shape = v; _filmShape(); } else V[k] = v;
  _filmNeed();
}
function dwFilmGo(i){ const V = _film; if(!V || V.mr) return; const x = V.M.days[i]; dwFilmPlay(false); V.u = x.b * 0.9999; _filmNeed(); }
function dwFilmCan(){
  if(typeof MediaRecorder === "undefined" || !HTMLCanvasElement.prototype.captureStream) return "";
  return ["video/mp4;codecs=avc1.42E01F", "video/mp4;codecs=avc1", "video/mp4", "video/webm;codecs=vp9", "video/webm;codecs=vp8", "video/webm"].find(m => { try{ return MediaRecorder.isTypeSupported(m); }catch(e){ return false; } }) || "";
}
function _filmCtl(){
  const V = _film; if(!V) return; const M = V.M, d = V.d, can = dwFilmCan(), none = M.items.length - M.marked, most = Math.max(1, ...M.days.filter(x => x.day).map(x => x.n));
  V.L.ctl.innerHTML = `
    <div id="filmOut"></div>
    <div class="dwx-row"><button type="button" class="btn btn-sm btn-secondary" id="filmPlay" onclick="dwFilmPlay()">\u25B6 Play</button><label class="dwx-f" style="flex:1 1 200px"><span><b id="filmD"></b></span><input type="range" id="filmU" min="0" max="1000" value="0" oninput="dwFilmSet('u',this.value)"></label></div>
    <div class="dwx-row"><label class="dwx-f"><span>Shape</span><select onchange="dwFilmSet('shape',this.value)">${Object.keys(DW_FILM_SHAPE).map(k => `<option value="${k}" ${k === V.shape ? "selected" : ""}>${DW_FILM_SHAPE[k][2]}</option>`).join("")}</select></label>
      <label class="dwx-f"><span>Length <b id="filmS">${V.secs} s</b></span><input type="range" min="6" max="60" value="${V.secs}" oninput="dwFilmSet('secs',this.value)"></label></div>
    ${M.ph.length ? `<label class="wf-ck"><input type="checkbox" checked onchange="dwFilmSet('photos',this.checked)"> Site photos in the corner <span class="dwx-n" id="filmPh"></span></label>` : ""}
    <div class="film-st"><div><b>${_filmDate(M.first)}</b><span>first day</span></div><div><b>${M.work}</b><span>${M.work === 1 ? "day" : "days"} with work</span></div><div><b>${M.best.n}</b><span>most in a day</span></div></div>
    <div class="dwx-h">Day by day</div><div class="film-d">${M.days.map((x, i) => x.day ? `<button type="button" onclick="dwFilmGo(${i})"><span>${x.day}</span><span class="wf-bar"><i style="width:${Math.max(4, Math.round(x.n * 100 / most))}%"></i></span><span>${x.n}</span></button>` : `<div class="dwx-n">${x.gap} day${x.gap === 1 ? "" : "s"} without a change</div>`).join("")}</div>
    <div class="dwx-btns"><button type="button" class="btn btn-sm btn-secondary" onclick="dwFilmPic()">\u2B07 This picture</button></div>
    <div class="dwx-n">${none ? `${none} of ${M.items.length} devices have no status yet and stay grey. ` : ""}The dates are the days on which each status was set in the app.${can ? ` The video is made here on this device (${/mp4/.test(can) ? "MP4" : "WebM, which WhatsApp may not play inside the chat"}), in the time it takes to play.` : " This browser cannot record a video; the picture still works."}</div>`;
  const r = document.getElementById("filmRec"); if(r && !can) r.style.display = "none"; _filmBtn(); _filmNeed();
}
function _filmMayExport(V){ return V.E.canEdit || (typeof hasCap === "function" && hasCap("canExport")); }
// ── The video ───────────────────────────────────────────────────────────────
function dwFilmRecord(){
  const V = _film; if(!V) return;
  if(V.mr){ V.drop = true; try{ V.mr.stop(); }catch(e){} return; }
  if(!_filmMayExport(V)) return toast("Exporting drawings needs the Export or Edit drawings permission");
  const mime = dwFilmCan(), cv = document.getElementById("filmCv"), b = document.getElementById("filmRec"); if(!mime) return toast("This browser cannot record a video. Chrome on a phone or a computer can");
  let mr; try{ mr = new MediaRecorder(cv.captureStream(30), {mimeType:mime, videoBitsPerSecond:6e6}); }catch(e){ console.warn(e); return toast("The video could not be started: " + ((e && e.message) || e)); }
  const parts = []; V.drop = false; V.mr = mr; V.L.ov.classList.add("rec"); b.textContent = "\u25A0 Stop"; document.getElementById("filmOut").innerHTML = `<div class="film-rec"><span class="film-dot"></span>Recording. Keep this screen open until the end.</div>`;
  let wake = null; try{ navigator.wakeLock && navigator.wakeLock.request("screen").then(w => { wake = w; if(!V.mr) w.release(); }).catch(() => {}); }catch(e){}
  const hid = () => { if(document.hidden && V.mr){ V.drop = true; V.why = "The recording stopped because the screen was left. Record it again and keep the film open"; try{ V.mr.stop(); }catch(e){} } }; document.addEventListener("visibilitychange", hid);
  mr.ondataavailable = e => { if(e.data && e.data.size) parts.push(e.data); };
  mr.onerror = () => { V.drop = true; V.why = "The video could not be recorded on this device"; try{ mr.stop(); }catch(e){} };
  mr.onstop = () => {
    document.removeEventListener("visibilitychange", hid); try{ if(wake) wake.release(); }catch(e){} V.mr = null; try{ mr.stream.getTracks().forEach(t => t.stop()); }catch(e){}
    if(_film !== V) return; V.L.ov.classList.remove("rec"); b.textContent = "\u23FA Video"; const out = document.getElementById("filmOut"); if(!out) return; dwFilmPlay(false);
    if(V.drop || !parts.length){ out.innerHTML = ""; toast(V.why || "Recording stopped"); V.why = ""; return; }
    const type = mime.split(";")[0], blob = new Blob(parts, {type}), name = `${dwFileBase(V.d)} installation film.${/mp4/.test(type) ? "mp4" : "webm"}`; V.file = {blob, name, type};
    let sh = false; try{ sh = !!(navigator.canShare && navigator.canShare({files:[new File([blob], name, {type})]})); }catch(e){}
    out.innerHTML = `<div class="film-ok"><b>The video is ready</b><span>${(blob.size / 1048576).toFixed(1)} MB \u00B7 ${/mp4/.test(type) ? "MP4" : "WebM"}</span><div class="dwx-btns"><button type="button" class="btn btn-sm btn-primary" onclick="dwFilmSave()">\u2B07 Save</button>${sh ? `<button type="button" class="btn btn-sm btn-secondary" onclick="dwFilmShare()">Share\u2026</button>` : ""}</div></div>`;
    V.L.ctl.scrollTop = 0;
  };
  V.u = 0; V.lay = null; _filmDraw(V); mr.start(1000); dwFilmPlay(true, () => { try{ if(mr.state !== "inactive") mr.stop(); }catch(e){} });
}
function dwFilmSave(){ const V = _film; if(!V || !V.file) return; dwDownload(V.file.blob, V.file.name, V.file.type); saveToast("Video saved \u2713"); }
async function dwFilmShare(){ const V = _film; if(!V || !V.file) return; try{ await navigator.share({files:[new File([V.file.blob], V.file.name, {type:V.file.type})], title:V.file.name}); }catch(e){ if(e && e.name !== "AbortError") toast("Sharing did not work here. Save the video, then send it from the gallery"); } }
function dwFilmPic(){
  const V = _film; if(!V) return; if(!_filmMayExport(V)) return toast("Exporting drawings needs the Export or Edit drawings permission"); _filmDraw(V);
  document.getElementById("filmCv").toBlob(b => { if(!b) return toast("The picture could not be saved"); dwDownload(b, `${dwFileBase(V.d)} progress ${dwFilmDay(V.M, V.u)}.png`, "image/png"); saveToast("Picture saved \u2713"); }, "image/png");
}
// Answers when this file, the last of the drawing files, has loaded.
function _dwReplayReady(){ return true; }
Object.assign(window, {dwFilmModel, dwFilmAt, dwFilmDay, dwFilmOpen, dwFilmPlay, dwFilmSet, dwFilmGo, dwFilmCan, dwFilmRecord, dwFilmSave, dwFilmShare, dwFilmPic, _dwReplayReady});
