// ═══════════════════════════════════════════════════════════════════════════
// 166 · DRAWINGS — THE PAGES OF A PDF (v388)
// A PDF from a design office holds many sheets: a site, the floors of a building,
// details, each at a scale of its own. This file is the way from such a file to
// drawings:
//
//   the pages    shown as small pictures with their names, to see which is which
//                before anything is chosen
//   the list     what was chosen: each page a drawing of its own, with its own
//                scale, or all of them the floors of one building (80)
//   the scale    many sheets say none. Two points are marked on the page itself,
//                on the ends of its lines, and the length between them is typed.
//                Two pages that show the same plan can share it
//
// window._dwImp is what is chosen (164). vw: which of the windows is open.
// ═══════════════════════════════════════════════════════════════════════════

// ── 1 · Names ───────────────────────────────────────────────────────────────
// What the file itself calls its pages: [{full, sh}], sh the part that tells them apart. AutoCAD writes the names of the sheets into the bookmarks and
// into the labels of the pages.
async function dwPdNames(pdf, n){
  const full = new Array(n).fill(""), clean = s => String(s || "").replace(/[\u0000-\u001F\u007F]/g, "").replace(/^\[\d+\]\s*/, "").replace(/\s+/g, " ").trim();
  try{
    const walk = async (L, d) => { for(const o of (L || []).slice(0, 400)){
      let D = o.dest; if(typeof D === "string") D = await pdf.getDestination(D); const r = D && D[0], i = r == null ? -1 : typeof r === "number" ? r : await pdf.getPageIndex(r).catch(() => -1), t = clean(o.title);
      if(i >= 0 && i < n && !full[i] && t && !/^(model|layout ?\d*|page ?\d+|layers|sheets and views)$/i.test(t)) full[i] = t; if(d < 2 && o.items) await walk(o.items, d + 1); } };
    await walk(await pdf.getOutline(), 0);
  }catch(e){}
  try{ const L = await pdf.getPageLabels(); if(L) L.slice(0, n).forEach((t, i) => { t = clean(t); if(!full[i] && t && !/^([ivxlc]+|\d+|model|layout ?\d*)$/i.test(t)) full[i] = t; }); }catch(e){}
  // the beginning that all of them share says nothing about any of them
  const A = full.filter(Boolean); let p = A.length > 2 ? A.reduce((a, b) => { let i = 0; while(i < a.length && a[i] === b[i]) i++; return a.slice(0, i); }) : ""; p = p.replace(/[^\s\-_./]*$/, "");
  return full.map(t => ({full:t, sh:t ? p.length > 3 && t.length > p.length ? t.slice(p.length) : t : ""}));
}
function dwPdNm(I, no){ const q = (I.names || [])[no - 1] || {full:"", sh:""}; return {full:q.full, sh:q.sh || `Page ${no}`}; }

const _dwPdIc = d => `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;

// ── 2 · The pages, to choose among ──────────────────────────────────────────
function dwPdPages(){
  const I = window._dwImp; if(!I || !I.pdf) return; I.vw = "pages"; I.th = I.th || new Map(); I.pick = I.pick || new Set(); dwSheet(`<div id="dwPd"></div>`, {sticky:true, wide:true}); dwPdPagesDraw(); dwPdThumbs(I);
}
// The drawings that have pages of this file already: page → their numbers.
function _dwPdHave(I){
  const M = new Map(); if(I.fp) (state.drawings || []).forEach(d => { const p = d.bg && d.bg.pdf; if(p && p.f === I.fp && p.p){ const L = M.get(p.p) || []; L.push(d); M.set(p.p, L); } }); return M;
}
function dwPdPagesDraw(){
  const el = document.getElementById("dwPd"), I = window._dwImp; if(!el || !I || I.vw !== "pages" || uiHeld(dwPdPagesDraw)) return; const n = I.pick.size, have = _dwPdHave(I);
  const card = no => { const m = dwPdNm(I, no), on = I.pick.has(no), t = I.th.get(no), h = have.get(no); return `<div class="pd-c${on ? " on" : ""}"><button type="button" class="pd-cb" role="checkbox" aria-checked="${on}" onclick="dwPdPick(${no})"><span class="pd-th" id="pdT${no}">${t ? `<img src="${t}" alt="">` : t === "" ? "<i>No picture</i>" : `<i class="dw-spin"></i>`}<span class="pd-ck" aria-hidden="true"></span></span><b>${escapeHtml(m.sh)}</b><em>${m.full ? `Page ${no}` : ""}${h ? `${m.full ? " \u00B7 " : ""}in ${escapeHtml(h.map(d => d.sheetNo || d.title).slice(0, 2).join(", "))}` : ""}</em></button><button type="button" class="pd-lk" aria-label="Look at page ${no} closely" onclick="dwPdLook(${no})">${_dwPdIc("M10.5 4a6.5 6.5 0 1 0 0 13a6.5 6.5 0 0 0 0 -13M15.5 15.5L20.5 20.5")}</button></div>`; };
  uiPatch(el, `${dwSheetHead(`Choose from ${I.n} pages`, I.name)}
  <div class="dw-body"><div class="pd-hint">Tap the pages that you want. Each comes in as a drawing of its own, with its own scale. Several can also become the floors of one building.</div>
    <div class="pd-all"><button type="button" onclick="dwPdPick('all')">All</button><button type="button" onclick="dwPdPick('none')">None</button></div>
    <div class="pd-grid">${Array.from({length:I.n}, (_, i) => card(i + 1)).join("")}</div></div>
  <div class="dw-ft"><button type="button" class="btn btn-secondary" onclick="dwImpCancel()">Cancel</button><button type="button" class="btn btn-primary" onclick="dwPdOn()">${n ? `Next: ${_dwPdPl(n, "page")}` : "Next"}</button></div>`);
}
window.dwPdPick = function(no){ const I = window._dwImp; if(!I || !I.pick) return; if(no === "all") for(let i = 1; i <= Math.min(I.n, 60); i++) I.pick.add(i); else if(no === "none") I.pick.clear(); else if(I.pick.has(no)) I.pick.delete(no); else I.pick.add(no); if(no === "all" && I.n > 60) toast("The first 60 pages are chosen: more at once is too much for a phone"); dwPdPagesDraw(); };
// Their pictures, one after the other while one looks at them.
async function dwPdThumbs(I){
  if(I.thOn) return; I.thOn = true;
  try{ for(let no = 1; no <= I.n; no++){
    if(window._dwImp !== I || I.vw !== "pages" || !document.getElementById("dwPd")) break; if(I.th.has(no)) continue; let u = "";
    try{ const page = await I.pdf.getPage(no), cv = await dwPdCanvas(I, no, Math.round(360 * Math.min(1, (v => v.width / v.height)(page.getViewport({scale:1})) * 1.3))); u = cv.toDataURL("image/jpeg", 0.72); if(page.cleanup) page.cleanup(); }catch(e){} I.th.set(no, u); const e = document.getElementById("pdT" + no), i = e && e.querySelector && e.querySelector("i"); if(i && window._dwImp === I && I.vw === "pages"){ if(u){ const g = document.createElement("img"); g.src = u; g.alt = ""; i.replaceWith(g); } else { i.className = ""; i.textContent = "No picture"; } } await new Promise(r => setTimeout(r, 15));
  } }finally{ I.thOn = false; }
}
// The chosen pages are read, then shown: one in its own window (164), several in a list.
window.dwPdOn = async function(){
  const I = window._dwImp; if(!I || !I.pick) return; const L = [...I.pick].sort((a, b) => a - b); if(!L.length) return toast("Tap the pages that you want first"); I.vw = "";
  if(L.length === 1) return dwPdGo(L[0]); dwBusy("Import PDF", "Reading the pages\u2026"); const open = document.getElementById("dwSheet");
  for(let i = 0; i < L.length; i++){
    dwBusyMsg(`Reading page ${i + 1} of ${L.length}\u2026`);
    if(!I.pg.has(L[i])) try{ await dwPdRead(I, L[i], true); }catch(e){ console.warn("PDF page", L[i], e); I.pg.set(L[i], {no:L[i], k:"none", n:0, share:0, px:0, w:1, h:1, left:{}, R:null, S:[], cnt:0, txt:0, pic:I.th.get(L[i]) || "", off:null}); }
    if(window._dwImp !== I) return; if(document.getElementById("dwSheet") !== open){ window._dwImp = null; return; }      // closed meanwhile
  }
  dwPdList();
};

// ── 3 · What was chosen ─────────────────────────────────────────────────────
function dwPdList(){ const I = window._dwImp; if(!I || !I.pick) return; I.vw = "list"; I.way = I.way || "own"; dwSheet(`<div id="dwPd"></div>`, {sticky:true, wide:true}); dwPdListDraw(); }
// The scale of a chosen page: {N, ok: it does not rest on a guess, s: in words}
function dwPdSc(I, no){
  const P = dwPdUse(I, no), N = dwPdScale(I), q = typeof I.N === "number" ? P.S[I.N] : null, g = P.S.find(z => z.by === "doors");
  if(!N) return {N:0, ok:false, s:P.S.length && !g ? "Measured on the drawing, after the import" : `No scale is written on it${g ? `. Its doors suggest about ${_dwPdNn(g.N)}` : ""}`}; const L = q ? P.S.filter(z => Math.abs(z.N / q.N - 1) < 0.004).map(z => z.by) : [];
  const dw = P.dr > 0 ? P.dr * N / 1000 : 0, odd = q && dw && (dw < 0.55 || dw > 1.35) && !["you", "twin", "dims"].some(k => L.includes(k)) ? `. Its doors would be ${dwFmtM(dwRound(dw, 2))} m wide, so it was probably printed at another size` : "";      // a sheet of A1 on paper of A3 keeps the words of its title block
  return {N, ok:!odd && (!q || q.by !== "doors"), s:`${_dwPdNn(N)} \u2014 ${!q ? "chosen by you" : L.includes("you") ? "measured by you" : q.by === "twin" ? `as page ${q.of}, the same plan` : L.includes("bar") ? "from its scale bar" : L.includes("dims") ? "from its dimensions" : L.includes("text") ? "written on the page" : "a guess, from its doors"}${odd}`};
}
const _dwPdCan = P => P.k === "lines" || P.k === "both";
function dwPdListDraw(){
  const el = document.getElementById("dwPd"), I = window._dwImp; if(!el || !I || I.vw !== "list" || uiHeld(dwPdListDraw)) return; const L = [...I.pick].sort((a, b) => a - b), fl = I.way === "floors", H = dwPdHost(I.did), free = dwPdFree(H);
  const Q = L.map(no => { const P = I.pg.get(no); return {no, P, sc:P.k === "none" ? null : dwPdSc(I, no), m:dwPdNm(I, no), out:P.k === "none" || (fl && !_dwPdCan(P))}; }), go = Q.filter(q => !q.out), no = go.filter(q => !q.sc.N), way = (v, t, s) => `<button type="button" class="sh-row sh-pick${I.way === v ? " on" : ""}" role="radio" aria-checked="${I.way === v}" onclick="dwPdSet('way','${v}')"><span class="pd-dot" aria-hidden="true"></span><span class="sh-m"><b>${t}</b><em class="pd-s">${s}</em></span></button>`;
  const row = q => `<div class="pd-row${q.out ? " out" : ""}"><button type="button" class="pd-rm" ${q.out ? "disabled" : `onclick="dwPdOnly(${q.no})"`}><span class="pd-rt">${q.P.pic || I.th.get(q.no) ? `<img src="${q.P.pic || I.th.get(q.no)}" alt="">` : ""}</span><span class="pd-rs"><b>${escapeHtml(q.m.sh)}</b><em class="${q.out || q.sc.ok ? "" : "ask"}">${q.P.k === "none" ? "Nothing to read on this page" : q.out ? "A scan: left out of a building" : escapeHtml(q.sc.s)}</em><i>${q.P.k === "scan" ? "A scan" : q.P.k === "none" ? "" : `${_dwPdPl(q.P.cnt, "line or shape", "lines and shapes")}${I.pg.get(q.no).set && I.pg.get(q.no).set.how === "pic" ? ", as a picture" : ""}`}</i></span></button>${q.out || !q.P.pic || q.sc.ok ? "" : `<button type="button" class="btn btn-secondary pd-rb" onclick="dwPdLook(${q.no},1)">Measure</button>`}</div>`;
  uiPatch(el, `${dwSheetHead(`${_dwPdPl(L.length, "page")}`, I.name)}
  <div class="dw-body"><div class="sh-fl" role="radiogroup" aria-label="What to make of them">${way("own", "Each page a drawing of its own", free ? "The first goes onto this drawing, which is empty" : "This drawing stays as it is")}${way("floors", "The floors of one building", "One over the other. In the next window you say which page is which floor")}</div>
    <div class="dw-lbl">Pages and their scales</div>${Q.map(row).join("")}
    ${no.length ? `<div class="dw-note">${fl ? "The floors of a building need their size now: measure a length on the pages that say none." : `${no.length === go.length ? "None of them says a scale" : `${_dwPdPl(no.length, "page")} ${no.length === 1 ? "has" : "have"} no scale yet`}. Measure a length on ${no.length === 1 ? "it" : "one"} now, or later on the drawing.${no.length > 1 ? " Pages that show the same plan get theirs with it." : ""}`}</div>` : ""}${dwPdColHTML(I)}</div>
  <div class="dw-ft"><button type="button" class="btn btn-secondary" data-gb onclick="dwPdPages()">Back</button><button type="button" class="btn btn-primary" onclick="dwPdAll()">${fl ? "Next: the floors" : `Import ${_dwPdPl(go.length, "page")}`}</button></div>`);
}
window.dwPdOnly = function(no){ const I = window._dwImp; if(!I) return; dwPdUse(I, no); I.vw = "page"; dwSheet(`<div id="dwPd"></div>`, {sticky:true, wide:true}); dwPdDraw(); };
// Nothing is drawn on it and no plan lies under it: a page can go onto it.
function dwPdFree(H){ const d = H.d; return !!d && !d.bg && !(d.cad && (d.cad.add || []).length) && !H.has && (typeof _dwShFree !== "function" || _dwShFree(d)); }

// ── 4 · A page seen closely, and a length measured on it ────────────────────
// Dragged with one finger, made larger with two; drawn sharp again where one stops. Its small picture is there at once, the page itself when it is drawn. A tap marks a point: it goes to the end of a line near it.
// On a whole sheet a finger covers several lines, so each point is shown in a glass of its own, and a point that is dragged moves slower than the finger.
const DW_PD_BASE = 1600;
window.dwPdLook = async function(no, ms){
  const I = window._dwImp; if(!I || !I.pdf) return; if(I.vw !== "look") I.from = I.vw || "page"; let P = I.pg.get(no);
  if(ms && !P){ dwBusy("Import PDF", "Reading the page\u2026"); try{ P = await dwPdRead(I, no); }catch(e){ return _dwPdFail(e); } if(window._dwImp !== I) return; }
  const V = I.view = {I, no, P, ms:!!ms, pts:[], on:new Map(), z:0, x:0, y:0, std:null}; I.vw = "look"; const m = dwPdNm(I, no);
  dwSheet(`<div id="dwPd">${dwSheetHead(ms ? "Measure a length" : m.sh, ms ? `${m.sh} \u00B7 page ${no}` : `Page ${no} of ${I.n}`)}<div class="dw-body pd-vb"><div class="pd-vw" id="pdVw"><canvas id="pdCv"></canvas><div class="pd-zm"><button type="button" aria-label="Larger" onclick="dwPdZoom(1.6)">${_dwPdIc("M12 5v14M5 12h14")}</button><button type="button" aria-label="Smaller" onclick="dwPdZoom(0.625)">${_dwPdIc("M5 12h14")}</button><button type="button" aria-label="The whole page" onclick="dwPdZoom(0)">${_dwPdIc("M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5")}</button></div><span class="pd-bu" id="pdBu"></span></div><div id="pdMs"></div></div><div class="dw-ft" id="pdFt"></div></div>`, {sticky:true, wide:true});
  dwPdMsDraw(); const cv = document.getElementById("pdCv"), box = document.getElementById("pdVw"); if(!cv || !cv.addEventListener || !box) return; V.cv = cv; V.box = box;
  try{ const page = V.page = await I.pdf.getPage(no), b = page.getViewport({scale:1}); V.w = b.width * 25.4 / 72; V.h = b.height * 25.4 / 72; _dwPdFitV(V); _dwPdHands(V); _dwPdShow(V); const say = t => { const q = document.getElementById("pdBu"); if(q && I.view === V) q.textContent = t; }, soon = (P && P.pic) || (I.th && I.th.get(no)); if(soon){ const im = new Image(); im.onload = () => { if(I.view === V && !V.bmp){ V.bmp = im; V.bz = im.width / V.w; _dwPdShow(V); } }; im.src = soon; } else say("Drawing the page\u2026"); if(typeof ResizeObserver !== "undefined") (V.ro = new ResizeObserver(() => { if(I.view === V) _dwPdShow(V, true); })).observe(box); const big = await dwPdCanvas(I, no, V.w >= V.h ? DW_PD_BASE : Math.round(DW_PD_BASE * V.w / V.h)); if(I.view === V){ V.bmp = big; V.bz = big.width / V.w; V.full = true; say(""); _dwPdShow(V, true); } }catch(e){ const q = document.getElementById("pdBu"); if(q && I.view === V && !V.bmp) q.textContent = "This page could not be drawn"; }
};
function _dwPdFitV(V){ const W = V.box.clientWidth || 360, H = V.box.clientHeight || 400; V.z = Math.min(W / V.w, H / V.h) * 0.96; V.z0 = V.z; V.x = (V.w - W / V.z) / 2; V.y = (V.h - H / V.z) / 2; }
window.dwPdZoom = function(f){ const V = window._dwImp && window._dwImp.view; if(!V || !V.box || !V.w) return; if(!f) _dwPdFitV(V); else _dwPdZ(V, f, V.box.clientWidth / 2, V.box.clientHeight / 2); _dwPdShow(V, true); };
function _dwPdZ(V, f, px, py){ const z = Math.max(V.z0 * 0.6, Math.min(Math.max(60, V.z0 * 40), V.z * f)), ax = V.x + px / V.z, ay = V.y + py / V.z; V.z = z; V.x = ax - px / z; V.y = ay - py / z; }
// What is seen: the picture of the page, a sharp piece of it over that, the points. rest: the hands rest, so the sharp piece is made.
function _dwPdShow(V, rest){
  const cv = V.cv, r = Math.min(2.5, window.devicePixelRatio || 1), W = V.box.clientWidth, H = V.box.clientHeight; if(!W || !H || !V.w) return; if(cv.width !== Math.round(W * r) || cv.height !== Math.round(H * r)){ cv.width = Math.round(W * r); cv.height = Math.round(H * r); cv.style.width = W + "px"; cv.style.height = H + "px"; }
  // the page does not leave the window
  const vw = W / V.z, vh = H / V.z, m = 0.35; V.x = Math.max(-m * vw, Math.min(V.w - (1 - m) * vw, V.x)); V.y = Math.max(-m * vh, Math.min(V.h - (1 - m) * vh, V.y)); if(vw > V.w) V.x = (V.w - vw) / 2; if(vh > V.h) V.y = (V.h - vh) / 2;
  const c = cv.getContext("2d"), X = x => (x - V.x) * V.z, Y = y => (y - V.y) * V.z; c.setTransform(r, 0, 0, r, 0, 0); c.clearRect(0, 0, W, H); c.fillStyle = "#FFFFFF"; c.fillRect(X(0), Y(0), V.w * V.z, V.h * V.z); c.imageSmoothingQuality = "high"; if(V.bmp) c.drawImage(V.bmp, X(0), Y(0), V.w * V.z, V.h * V.z); const s = V.sharp; if(s && s.z > V.bz && V.z > 0.4 * s.z) c.drawImage(s.cv, X(s.x), Y(s.y), s.w * V.z, s.h * V.z);
  const p = V.pts.map(q => [X(q[0]), Y(q[1]), q[2]]); if(p.length === 2){ c.strokeStyle = "#FFFFFF"; c.lineWidth = 5; c.beginPath(); c.moveTo(p[0][0], p[0][1]); c.lineTo(p[1][0], p[1][1]); c.stroke(); c.strokeStyle = "#C62828"; c.lineWidth = 2.2; c.stroke(); } p.forEach(q => { c.beginPath(); if(q[2]) c.rect(q[0] - 7, q[1] - 7, 14, 14); else c.arc(q[0], q[1], 7, 0, 7); c.strokeStyle = "#FFFFFF"; c.lineWidth = 5; c.stroke(); c.strokeStyle = "#C62828"; c.lineWidth = 2.4; c.stroke(); c.fillStyle = "#C62828"; c.fillRect(q[0] - 1, q[1] - 1, 2, 2); });
  const G = _dwPdGlassAt(V, p, W, H); G.forEach(g => _dwPdGlass(V, c, g)); if(!rest) return; clearTimeout(V.tm); V.tm = setTimeout(() => _dwPdSharp(V).then(() => _dwPdGlassSharp(V, G)), 160);
}
const DW_PD_GL = 46;
// Where the glasses stand: in the upper corners, the point further left in the left one; below when a point lies there. None where the page is large enough already.
function _dwPdGlassAt(V, p, W, H){
  if(!V.ms || !p.length || V.z > 11 || W < 260 || H < 220) return []; const R = DW_PD_GL, m = R + 8, near = y => p.some(q => Math.abs(q[1] - y) < R + 16 && (q[0] < 2 * m + 12 || q[0] > W - 2 * m - 12)), y = near(m) && !near(H - m) ? H - m : m, z = Math.min(60, Math.max(V.z * 5, 4.5)), L = p.map((q, i) => ({i, px:q[0], z, y})).sort((a, b) => a.px - b.px);
  L.forEach((g, k) => { g.x = (L.length > 1 ? k : g.px > W / 2) ? W - m - (y > H / 2 ? 52 : 0) : m; }); return L;
}
function _dwPdGlass(V, c, g){
  const q = V.pts[g.i], R = DW_PD_GL, z = g.z, X = x => g.x + (x - q[0]) * z, Y = y => g.y + (y - q[1]) * z, s = (V.gl || [])[g.i]; c.save(); c.beginPath(); c.arc(g.x, g.y, R, 0, 7); c.fillStyle = "#DDE3EA"; c.fill(); c.clip(); c.fillStyle = "#FFFFFF"; c.fillRect(X(0), Y(0), V.w * z, V.h * z);
  if(s && s.z === z && Math.hypot(s.at[0] - q[0], s.at[1] - q[1]) < 0.01) c.drawImage(s.cv, g.x - R, g.y - R, 2 * R, 2 * R); else if(V.bmp) c.drawImage(V.bmp, X(0), Y(0), V.w * z, V.h * z);
  c.strokeStyle = "#C62828"; c.lineWidth = 1.2; c.beginPath(); [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([a, b]) => { c.moveTo(g.x + a * 6, g.y + b * 6); c.lineTo(g.x + a * R, g.y + b * R); }); c.stroke(); c.lineWidth = 1.8; c.beginPath(); if(q[2]) c.rect(g.x - 5, g.y - 5, 10, 10); else c.arc(g.x, g.y, 5, 0, 7); c.stroke(); c.restore();
  c.beginPath(); c.arc(g.x, g.y, R, 0, 7); c.strokeStyle = "#FFFFFF"; c.lineWidth = 5; c.stroke(); c.strokeStyle = "#1B3A6B"; c.lineWidth = 2; c.stroke();
}
// What the glasses show, drawn sharp from the page itself once the hands rest.
async function _dwPdGlassSharp(V, G){
  const r = Math.min(2.5, window.devicePixelRatio || 1), R = DW_PD_GL; V.gl = V.gl || []; for(const g of G){
    const q = V.pts[g.i], s = V.gl[g.i]; if(V.I.view !== V || !V.page || !V.full || V.on.size || !q) return; if(V.bz >= g.z * r || (s && s.z === g.z && Math.hypot(s.at[0] - q[0], s.at[1] - q[1]) < 0.01)) continue;
    const cv = document.createElement("canvas"), n = Math.round(2 * R * r), k = g.z * n / (2 * R); cv.width = cv.height = n; const c = cv.getContext("2d"), x = q[0] - R / g.z, y = q[1] - R / g.z; c.fillStyle = "#FFFFFF"; c.fillRect(0, 0, n, n);
    try{ await V.page.render({canvasContext:c, viewport:V.page.getViewport({scale:k * 25.4 / 72, offsetX:-x * k, offsetY:-y * k})}).promise; }catch(e){ return; } if(V.I.view !== V) return; V.gl[g.i] = {cv, z:g.z, at:[q[0], q[1]]}; _dwPdShow(V);
  }
}
async function _dwPdSharp(V){
  if(V.I.view !== V || !V.page || !V.full || V.on.size) return; const r = Math.min(2.5, window.devicePixelRatio || 1), W = V.box.clientWidth, H = V.box.clientHeight, z = V.z * r; if(!V.bz || z < V.bz * 1.15 || (V.sharp && V.sharp.k === [V.z, V.x, V.y, W, H].join())) return; if(V.task) try{ V.task.cancel(); }catch(e){}
  const k = [V.z, V.x, V.y, W, H].join(), q = {k, z, x:V.x, y:V.y, w:W / V.z, h:H / V.z, cv:document.createElement("canvas")}; q.cv.width = Math.round(W * r); q.cv.height = Math.round(H * r); const c = q.cv.getContext("2d"); c.fillStyle = "#FFFFFF"; c.fillRect(0, 0, q.cv.width, q.cv.height);
  try{ V.task = V.page.render({canvasContext:c, viewport:V.page.getViewport({scale:z * 25.4 / 72, offsetX:-q.x * z, offsetY:-q.y * z})}); await V.task.promise; V.task = null; if(V.I.view === V){ V.sharp = q; _dwPdShow(V); } }catch(e){}
}
function _dwPdHands(V){
  const cv = V.cv, at = e => { const b = cv.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; }; let t0 = 0, mv = 0, d0 = 0, had2 = false;
  cv.addEventListener("pointerdown", e => { e.preventDefault(); try{ cv.setPointerCapture(e.pointerId); }catch(x){} V.on.set(e.pointerId, at(e)); if(V.on.size === 1){ t0 = Date.now(); mv = 0; had2 = false; V.dr = dwPdGrab(V, ...at(e)); } else { had2 = true; V.dr = null; const [a, b] = [...V.on.values()]; d0 = Math.hypot(a[0] - b[0], a[1] - b[1]); } });
  cv.addEventListener("pointermove", e => { const o = V.on.get(e.pointerId); if(!o) return; const p = at(e); if(V.on.size === 1 && V.dr){ if(dwPdDrag(V, p[0], p[1])) mv = 99; return; } if(V.on.size === 1){ mv += Math.hypot(p[0] - o[0], p[1] - o[1]); if(mv > 7){ V.x -= (p[0] - o[0]) / V.z; V.y -= (p[1] - o[1]) / V.z; V.on.set(e.pointerId, p); _dwPdShow(V); } else return; } else { const k = [...V.on.keys()], A = k.map(i => V.on.get(i)), c0 = [(A[0][0] + A[1][0]) / 2, (A[0][1] + A[1][1]) / 2]; V.on.set(e.pointerId, p); const B = k.map(i => V.on.get(i)), c1 = [(B[0][0] + B[1][0]) / 2, (B[0][1] + B[1][1]) / 2], d = Math.hypot(B[0][0] - B[1][0], B[0][1] - B[1][1]); V.x -= (c1[0] - c0[0]) / V.z; V.y -= (c1[1] - c0[1]) / V.z; if(d0 > 0 && d > 0) _dwPdZ(V, d / d0, c1[0], c1[1]); d0 = d; _dwPdShow(V); } });
  const up = e => { if(!V.on.has(e.pointerId)) return; const p = at(e); V.on.delete(e.pointerId); if(V.on.size) return; const dr = V.dr; V.dr = null; if(dr && dr.go) return dwPdMsDraw(); if(e.type === "pointerup" && !had2 && mv <= 7 && Date.now() - t0 < 700) dwPdTapV(V, p[0], p[1]); _dwPdShow(V, true); };
  cv.addEventListener("pointerup", up); cv.addEventListener("pointercancel", up); cv.addEventListener("wheel", e => { e.preventDefault(); const p = at(e); _dwPdZ(V, Math.exp(-e.deltaY * 0.0016), p[0], p[1]); _dwPdShow(V, true); }, {passive:false});
}
// A point under the finger, to be moved: {i, its place, where the finger is}, or null. It moves two fifths as far as the finger, and goes to the end of a line next to it.
function dwPdGrab(V, px, py){ if(!V.ms) return null; let b = null, d = 24; V.pts.forEach((q, i) => { const l = Math.hypot((q[0] - V.x) * V.z - px, (q[1] - V.y) * V.z - py); if(l < d){ d = l; b = {i, x:q[0], y:q[1], px, py, go:false}; } }); return b; }
function dwPdDrag(V, px, py){
  const g = V.dr, dx = px - g.px, dy = py - g.py; if(!g.go && Math.hypot(dx, dy) < 3) return false; g.go = true; const x = g.x + dx * 0.4 / V.z, y = g.y + dy * 0.4 / V.z, s = _dwPdEnd(V, x, y, 10 / V.z); V.pts[g.i] = s ? [s[0], s[1], 1] : [x, y, 0]; _dwPdShow(V); return true;
}
// A tap at a place of the window: where nothing is measured it makes the page larger there.
function dwPdTapV(V, px, py){
  if(!V.ms){ if(Date.now() - (V.tap || 0) < 350){ _dwPdZ(V, V.z > V.z0 * 6 ? V.z0 / V.z : 2.5, px, py); V.tap = 0; } else V.tap = Date.now(); return; }
  const x = V.x + px / V.z, y = V.y + py / V.z, s = _dwPdEnd(V, x, y, 18 / V.z), q = s ? [s[0], s[1], 1] : [x, y, 0]; if(V.pts.length < 2) V.pts.push(q); else { const d = V.pts.map(p => Math.hypot(p[0] - x, p[1] - y)); V.pts[d[0] < d[1] ? 0 : 1] = q; }
  if(V.pts.length === 2 && Math.hypot(V.pts[0][0] - V.pts[1][0], V.pts[0][1] - V.pts[1][1]) < 0.3){ V.pts.pop(); toast("Pick two different points"); } dwPdMsDraw();
}
// The end of a line, a corner or the middle of a circle next to a place; the page is measured from its upper left corner.
function _dwPdEnd(V, x, y, r){
  const R = V.P && V.P.R; if(!R) return null; if(!V.ends){ const A = [], put = (a, b) => A.push(a, V.P.h - b); R.E.forEach(e => { if(e.t === "L" || e.t === "B") put(e.v[0], e.v[1]), put(e.v[2], e.v[3]); else if(e.t === "P"){ for(let i = 0; i < e.v.length; i += 2) put(e.v[i], e.v[i + 1]); } else if(e.t === "F") e.V.forEach(v => { if(v.length <= 24) for(let i = 0; i < v.length; i += 2) put(v[i], v[i + 1]); }); else if(e.t === "C") put(e.x, e.y); else if(e.t === "A") [e.a0, e.a1].forEach(a => put(e.x + e.r * Math.cos(a * Math.PI / 180), e.y + e.r * Math.sin(a * Math.PI / 180))); }); V.ends = Float32Array.from(A); }
  let b = null, d = r; for(let i = 0; i < V.ends.length; i += 2){ const q = Math.hypot(V.ends[i] - x, V.ends[i + 1] - y); if(q < d){ d = q; b = [V.ends[i], V.ends[i + 1]]; } } return b;
}
// What the two points and the typed length come to: {N: 1 to N, st: a usual scale close to it, or 0, far: it is more than 0.7% away: offered, and not taken unless one says so}
const DW_PD_ST = [1, 2, 5, 10, 20, 25, 50, 75, 100, 125, 150, 200, 250, 300, 400, 500, 600, 750, 1000, 1250, 1500, 2000, 2500, 5000];
function dwPdMsN(mm, m){ const N = mm > 0 && m > 0 ? 1000 * m / mm : 0; if(!(N >= 0.5 && N <= 50000)) return {N:0, st:0, far:false}; const st = DW_PD_ST.reduce((a, b) => Math.abs(b / N - 1) < Math.abs(a / N - 1) ? b : a); const d = Math.abs(st / N - 1); return {N:dwRound(N, 3), st:d < 0.02 && d > 1e-5 ? st : 0, far:d < 0.02 && d >= 0.007}; }
const _dwPdRnd = N => { const st = DW_PD_ST.reduce((a, b) => Math.abs(b / N - 1) < Math.abs(a / N - 1) ? b : a); return Math.abs(st / N - 1) < 0.0008 ? st : dwRound(N, 3); };      // worked out from another sheet: as exact as its lines are written
function _dwPdMsNow(V){ const p = V.pts, mm = p.length === 2 ? Math.hypot(p[0][0] - p[1][0], p[0][1] - p[1][1]) : 0, t = String(V.txt || ""), m = parseFloat((typeof _digitsAscii === "function" ? _digitsAscii(t) : t).replace(",", ".")), q = dwPdMsN(mm, m); const std = V.std == null ? !q.far : V.std; return Object.assign(q, {mm, m, std, use:q.st && std ? q.st : q.N}); }
function dwPdMsNote(V){
  const q = _dwPdMsNow(V); if(!q.N) return V.txt && String(V.txt).trim() && !(q.m > 0) ? "Type a number of metres, for example 6.5" : "The glasses show where the two points are. Drag a point to move it a little."; const dw = V.P && V.P.dr ? V.P.dr * q.use / 1000 : 0;
  return `The page is at <b>${_dwPdNn(q.use)}</b>${V.w ? `, ${dwFmtLen(V.w * q.use / 1000)} \u00D7 ${dwFmtLen(V.h * q.use / 1000)} m` : ""}.${dw ? ` Its doors come out ${dwFmtM(dwRound(dw, 2))} m wide${dw < 0.55 || dw > 1.35 ? ", which is unusual: check the length" : ""}.` : ""}`;
}
function dwPdMsDraw(){
  const I = window._dwImp, V = I && I.view, el = document.getElementById("pdMs"), ft = document.getElementById("pdFt"); if(!V || !el || !ft) return; const n = V.pts.length, in2 = V.ms && n === 2, btn = (t, f, c, x) => `<button type="button" class="btn ${c ? "btn-primary" : "btn-secondary"}"${x || ""} onclick="${f}">${t}</button>`;
  uiPatch(el, !V.ms ? "" : n < 2 ? `<div class="pd-say"><b>${n + 1}.</b> ${n ? "Tap its other end. A long one is more exact than a short one." : "Tap one end of a length that you know: a wall, a door, a dimension. Two fingers make the page larger."}</div>` : `<label class="dw-lbl" for="pdMm">Real length between the two points, in metres</label><input id="pdMm" type="text" inputmode="decimal" autocomplete="off" placeholder="e.g. 6.5" value="${escapeHtml(V.txt || "")}" oninput="dwPdMsSet('txt',this.value)" onkeydown="if(event.key==='Enter')dwPdMsGo()"><div class="dw-note" id="pdMn">${dwPdMsNote(V)}</div><label class="dw-chk" id="pdSt" style="display:none"><input type="checkbox" onchange="dwPdMsSet('std',this.checked)"> <span></span></label>`);
  uiPatch(ft, `${btn("Back", "dwPdLookBack()", 0, " data-gb")}${V.ms ? (n ? btn("Again", "dwPdMsSet('pts')") : "") + (in2 ? btn("Set the scale", "dwPdMsGo()", 1) : "") : I.from === "pages" && I.pick ? btn(I.pick.has(V.no) ? "Leave it out" : "Take this page", `dwPdPick(${V.no});dwPdLookBack()`, 1) : btn("Measure a length", `dwPdLook(${V.no},1)`, 1)}`);
  if(in2) _dwPdStd(V); if(V.box) _dwPdShow(V, true);
}
function _dwPdStd(V){ const e = document.getElementById("pdSt"), q = _dwPdMsNow(V); if(!e || !e.style) return; e.style.display = q.st ? "" : "none"; const s = e.querySelector("span"), b = e.querySelector("input"); if(b) b.checked = !!q.std; if(s && q.st) s.textContent = q.far ? `Take it as ${_dwPdNn(q.st)}. A usual scale is that close, so a point may lie beside its end: look at the glasses` : `Take it as ${_dwPdNn(q.st)}, the usual scale next to ${_dwPdNn(q.N)}`; }
window.dwPdMsSet = function(f, v){ const V = window._dwImp && window._dwImp.view; if(!V) return; if(f === "pts"){ V.pts = []; V.std = null; return dwPdMsDraw(); } if(f === "txt") V.std = null; V[f] = v; const e = document.getElementById("pdMn"); if(e) e.innerHTML = dwPdMsNote(V); _dwPdStd(V); };
window.dwPdLookBack = function(){ const I = window._dwImp; if(!I) return; const V = I.view; I.view = null; if(V){ clearTimeout(V.tm); if(V.task) try{ V.task.cancel(); }catch(e){} if(V.ro) V.ro.disconnect(); } if(I.from === "pages") dwPdPages(); else if(I.from === "list") dwPdList(); else { I.vw = "page"; dwSheet(`<div id="dwPd"></div>`, {sticky:true, wide:true}); dwPdDraw(); } };
window.dwPdMsGo = async function(){
  const I = window._dwImp, V = I && I.view; if(!V || V.pts.length < 2) return; const q = _dwPdMsNow(V); if(!q.N){ toast(V.txt && q.m > 0 ? "That length gives no scale a plan can have: check the two points and the number" : "Type the real length in metres"); const e = document.getElementById("pdMm"); if(e && e.focus) e.focus(); return; }
  dwPdYou(I, V.no, q.use); let other = [];
  if(I.pick && I.pick.size > 1){ const need = [...I.pick].filter(n => n !== V.no && I.pg.has(n) && I.pg.get(n).k !== "none" && !dwPdSc(I, n).ok).sort((a, b) => a - b), tw = need.map(n => ({n, f:dwPdTwin(I, V.no, n)})).filter(z => z.f).map(z => ({n:z.n, N:_dwPdRnd(q.use / z.f)})), L = tw.length || I.way !== "floors" ? tw : need.map(n => ({n, N:q.use}));
    if(L.length){ const nm = L.slice(0, 8).map(z => `${dwPdNm(I, z.n).sh} (${_dwPdNn(z.N)})`).join(", ") + (L.length > 8 ? ` and ${L.length - 8} more` : ""), r = await uiChoose(tw.length ? `${nm} ${L.length === 1 ? "shows" : "show"} the same plan as ${dwPdNm(I, V.no).sh}, so this length gives ${L.length === 1 ? "its scale" : "their scales"} as well.` : `The floors of one building are often plotted at one scale. Use ${_dwPdNn(q.use)} for the others too: ${nm}?`, [{v:"y", label:L.length === 1 ? "Set it there too" : "Set them all", primary:true}, {v:"n", label:"Only this page"}], {title:tw.length ? "The same plan" : "The same scale"}); if(window._dwImp !== I) return; if(r === "y") other = L; } }
  other.forEach(z => dwPdYou(I, z.n, z.N, V.no)); dwPdUse(I, V.no); dwPdLookBack(); toast(other.length ? `The scale is set on ${_dwPdPl(other.length + 1, "page")} \u2713` : `Scale ${_dwPdNn(q.use)} \u2713`);
};
// A page gets the scale that was measured on it, or on page `of`, which shows the same.
function dwPdYou(I, no, N, of){ const P = I.pg.get(no), nts = P.S.nts, door = P.dr ? P.dr * N / 1000 : 0; P.S = [Object.assign({N, by:of ? "twin" : "you", door}, of ? {of} : {})].concat(P.S.filter(z => z.by !== "you" && z.by !== "twin")); if(nts) P.S.nts = nts; dwPdUse(I, no); I.N = 0; P.hand = true; dwPdKeep(I); }

// ── 5 · Pages that show the same plan ───────────────────────────────────────
// Design offices put one plan on several sheets, one for each system, and often each at another size. A length measured on one of them is then known on
// the others as well. What a page is known by: its longest lines, [x0, y0, x1, y1, …] in twentieths of a millimetre on the paper, the longest first.
const DW_PD_SIG = 64;
function dwPdSig(R){
  const A = [], put = (a, b, c, d) => { const l = Math.hypot(c - a, d - b); if(l < 4 || Math.abs(c - a) > 0.8 * R.w || Math.abs(d - b) > 0.8 * R.h) return; A.push(c < a || (c === a && d < b) ? [l, c, d, a, b] : [l, a, b, c, d]); };
  R.E.forEach(e => { if(e.t === "L") put(...e.v); else if(e.t === "P" && e.v.length <= 200){ const v = e.v, n = v.length >> 1, m = e.z ? n : n - 1; for(let i = 0; i < m; i++){ const j = (i + 1) % n; if(!(e.u && e.u[i])) put(v[2 * i], v[2 * i + 1], v[2 * j], v[2 * j + 1]); } } });
  const out = [], seen = new Set(); A.sort((p, q) => q[0] - p[0]); for(const q of A){ const k = q.slice(1).map(v => Math.round(v * 2)).join(); if(seen.has(k)) continue; seen.add(k); out.push(...q.slice(1).map(v => Math.round(v * 20))); if(out.length >= 4 * DW_PD_SIG) break; } return out;
}
const _dwPdKey = (s, i) => [s[i], s[i + 1], s[i + 2], s[i + 3]].map(v => Math.round(v / 10)).join();
// The lines that stand in one place on most sheets of a file: its title block. They say nothing about what a sheet shows.
function _dwPdSkip(L){
  if(L.length < 4) return null; const C = new Map(), S = new Set(); L.forEach(s => { const u = new Set(); for(let i = 0; i + 3 < s.length; i += 4) u.add(_dwPdKey(s, i)); u.forEach(k => C.set(k, (C.get(k) || 0) + 1)); }); C.forEach((n, k) => { if(n > L.length / 2) S.add(k); }); return S.size ? S : null;
}
// Do two pages show one plan? The lines of one are laid over those of the other, at any size: {s: the part of them that meets, f: how much larger the
// second is}, or null. Two sheets of one plan meet in more than half of their longest lines, others in less than a quarter.
function dwPdLike(a, b, skip){
  const seg = (s, sk) => { const L = []; for(let i = 0; i + 3 < (s || []).length; i += 4){ if(sk && sk.has(_dwPdKey(s, i))) continue; const dx = s[i + 2] - s[i], dy = s[i + 3] - s[i + 1]; L.push({l:Math.hypot(dx, dy), a:Math.atan2(dy, dx), x:(s[i] + s[i + 2]) / 2, y:(s[i + 1] + s[i + 3]) / 2}); } return L; };
  let A = seg(a, skip), B = seg(b, skip); if(skip && (A.length < 8 || B.length < 8)){ A = seg(a); B = seg(b); } if(A.length < 8 || B.length < 8) return null;      // one plan on most of the sheets: then those lines are the plan
  const par = (p, q) => { const d = Math.abs(p.a - q.a); return Math.min(d, Math.PI - d) < 0.01; }, C = new Map(); A.forEach(p => B.forEach(q => { if(par(p, q)){ const k = Math.round(Math.log(q.l / p.l) / 0.004); C.set(k, (C.get(k) || 0) + Math.min(p.l, q.l)); } })); let best = null;
  [...C].map(([k, v]) => [k, v + (C.get(k - 1) || 0) + (C.get(k + 1) || 0)]).sort((p, q) => q[1] - p[1]).slice(0, 16).forEach(([k]) => {
    const f = Math.exp(k * 0.004), T = new Map(); A.forEach((p, i) => B.forEach((q, j) => { if(!par(p, q) || Math.abs(q.l / p.l / f - 1) > 0.008 + 3 / q.l) return; const t = Math.round((q.x - f * p.x) / 24) + "|" + Math.round((q.y - f * p.y) / 24), L = T.get(t); if(L) L.push([i, j]); else T.set(t, [[i, j]]); }));
    T.forEach((L, t) => { const [x, y] = t.split("|").map(Number), M = []; for(let i = -1; i <= 1; i++) for(let j = -1; j <= 1; j++) M.push(...(T.get((x + i) + "|" + (y + j)) || [])); const n = Math.min(new Set(M.map(m => m[0])).size, new Set(M.map(m => m[1])).size); if(!best || n > best.n) best = {n, f:M.reduce((z, m) => z + B[m[1]].l, 0) / M.reduce((z, m) => z + A[m[0]].l, 0), s:n / Math.min(A.length, B.length)}; });
  }); return best;
}
const _dwPdSame = q => q && q.s >= 0.5 ? q.f : 0;
// How much larger page b shows the plan of page a; 0 when it shows another.
function dwPdTwin(I, a, b){ const A = I.pg.get(a), B = I.pg.get(b); if(!A || !B || !A.sg || !B.sg) return 0; if(!I.skip || I.skip.n !== I.pg.size){ const L = []; I.pg.forEach(p => { if(p.sg) L.push(p.sg); }); I.skip = {n:I.pg.size, S:_dwPdSkip(L)}; } return _dwPdSame(dwPdLike(A.sg, B.sg, I.skip.S)); }

// ── 6 · The import of several pages ─────────────────────────────────────────
window.dwPdAll = async function(){
  const I = window._dwImp; if(!I || I.busy || !I.pick) return; const fl = I.way === "floors", all = [...I.pick].sort((a, b) => a - b), L = all.filter(no => { const P = I.pg.get(no); return P.k !== "none" && !(fl && !_dwPdCan(P)); }); if(!L.length) return toast("There is nothing to read on these pages");
  if(fl){
    const q = L.find(no => !dwPdSc(I, no).N); if(q){ toast(`The floors need their size first: measure a length on ${dwPdNm(I, q).sh}`, 5000); return dwPdLook(q, 1); }
    I.busy = true; dwBusy("Importing " + I.name, "Preparing\u2026"); await new Promise(r => setTimeout(r, 30)); try{ I.many = new Set(L); dwPdUse(I, L[0]); await dwPdFloors(I, dwPdScale(I)); }catch(e){ if(window._dwImp === I || !window._dwImp) _dwPdFail(e); } finally { I.busy = false; } return;
  }
  if(!(state.drawings || []).some(d => d.id === I.did) && !(_dwE && _dwE.id === I.did)) return toast("The drawing was not found");
  I.busy = true; I.vw = ""; dwBusy("Importing " + I.name, "Preparing\u2026"); const open = document.getElementById("dwSheet"), host = dwPdHost(I.did).d, free = dwPdFree(dwPdHost(I.did)), made = [], bad = all.filter(no => !L.includes(no)).map(no => ({no, why:"nothing to read on it"})); await new Promise(r => setTimeout(r, 30));
  for(let i = 0; i < L.length; i++){
    const no = L[i], P = I.pg.get(no); if(document.getElementById("dwSheet") !== open){ bad.push(...L.slice(i).map(n => ({no:n, why:"the import was stopped"}))); break; } dwBusyMsg(`Page ${i + 1} of ${L.length}: ${dwPdNm(I, no).sh}\u2026`); await new Promise(r => setTimeout(r, 20));
    dwPdUse(I, no); const first = free && !made.length, rec = dwPdRec(host, dwPdNm(I, no).full || `${I.name.replace(/\.pdf$/i, "")} \u2014 page ${no}`), J = Object.assign({}, I, P.set, {no, rec, did:rec.id}), N = dwPdScale(J), H = dwPdTo(J); let note = "";
    try{
      if(J.how === "lines") try{ await dwPdLines(J, P, H, N); }catch(e){ if(e.dw !== "big") throw e; note = "too much for objects, so it came in as a picture"; J.how = "pic"; await dwPdPicture(J, P, H, N); } else await dwPdPicture(J, P, H, N);
      if(first){ rec.id = I.did; await dwApplyBg(I.did, rec.bg, {org:rec.org, upm:rec.upm, units:rec.units, bgMode:I.col}); }
      else { rec.sheetNo = await dwAutoNumber(rec); let how = null; try{ how = await fbSave("drawings", rec); }catch(e){} if(!how) throw new Error("the drawing could not be saved"); dwStatePut("drawings", rec); }
      made.push({no, id:rec.id, t:first && host.title ? host.title : rec.title, no2:first ? host.sheetNo : rec.sheetNo, N, note});
    }catch(e){ console.warn("PDF page", no, e); if(rec.bg) try{ dwFileDel(rec.bg.fid, rec.bg.parts); }catch(x){} bad.push({no, why:(e && e.message) || String(e)}); }
  }
  I.busy = false; if(window._dwImp === I) window._dwImp = null; dwPdMade(I, made, bad); if(typeof render === "function") try{ render(); }catch(e){}
};
// A drawing for one page: of the project of the drawing the import was started from, with its settings.
function dwPdRec(h, title){
  const now = dwNow(), me = dwMe(), d = {id:dwId("dwg"), v:1, title, sheetNo:"", rev:"0", status:"draft", project:"", client:"", area:"", site:"", lvl:"", paper:"A1", scale:-1, sym:6, txt:2.2, north:0, upm:0, units:"px", org:[0, 0], bg:null, covStd:"iec2025", covShow:DW_COV_STD.iec2025.def.slice(), covTh:1.6, slack:10, bgMode:"color", items:[], cables:[], zones:[], notes:[], revs:[], createdAt:now, createdBy:me, updatedAt:now, updatedBy:me};
  if(h) ["project", "client", "area", "site", "paper", "covStd", "covShow", "covTh", "slack"].forEach(k => { if(h[k] !== undefined) d[k] = dwClone(h[k]); }); return d;
}
function dwPdMade(I, made, bad){
  if(!made.length) return dwSheet(`${dwSheetHead("Import failed", I.name)}<div class="dw-body">${bad.map(b => `<p class="dw-p">${escapeHtml(dwPdNm(I, b.no).sh)}: ${escapeHtml(b.why)}</p>`).join("")}</div><div class="dw-ft"><button class="btn btn-primary" onclick="dwSheetClose()">OK</button></div>`);
  const un = made.filter(q => !q.N), pic = no => { const P = I.pg.get(no); return (P && P.pic) || (I.th && I.th.get(no)) || ""; };
  dwSheet(`${dwSheetHead(`${_dwPdPl(made.length, "drawing")} made`, I.name)}<div class="dw-body">${un.length ? `<div class="dw-warn">${un.length === made.length && un.length > 1 ? "None of them has a scale yet" : `${_dwPdPl(un.length, "drawing")} ${un.length === 1 ? "has" : "have"} no scale yet`}. Nothing can be measured there, and no cable counted, before two points are marked.</div>` : ""}
    ${made.map(q => `<div class="pd-row"><button type="button" class="pd-rm" onclick="dwPdOpenD('${q.id}')"><span class="pd-rt">${pic(q.no) ? `<img src="${pic(q.no)}" alt="">` : ""}</span><span class="pd-rs"><b>${escapeHtml(q.t || "")}</b><em class="${q.N ? "" : "ask"}">${q.N ? _dwPdNn(q.N) : "No scale yet"}${q.note ? `. ${escapeHtml(q.note)}` : ""}</em><i>${[q.no2, `page ${q.no}`].filter(Boolean).map(escapeHtml).join(" \u00B7 ")}</i></span></button>${q.N ? "" : `<button type="button" class="btn btn-secondary pd-rb" onclick="dwPdOpenD('${q.id}',1)">Set the scale</button>`}</div>`).join("")}
    ${bad.map(b => `<div class="dw-warn">${escapeHtml(dwPdNm(I, b.no).sh)}, page ${b.no}, was left out: ${escapeHtml(b.why)}.</div>`).join("")}<div class="dw-note">You find them in the list of drawings too.</div></div>
    <div class="dw-ft"><button type="button" class="btn btn-secondary" onclick="dwSheetClose()">Done</button><button type="button" class="btn btn-primary" onclick="dwPdOpenD('${made[0].id}')">Open the first</button></div>`, {sticky:true, wide:true});
}
window.dwPdOpenD = async function(id, cal){
  dwSheetClose(); if(!_dwE || _dwE.id !== id) await dwOpen(id, _dwE ? {swap:true} : undefined); const E = _dwE; if(!E || E.id !== id || !E.canEdit || !E.d.bg) return;
  for(let i = 0; i < 200 && _dwE === E && !E.bg; i++) await new Promise(r => setTimeout(r, 50)); if(_dwE !== E || !E.bg) return; if(cal) dwSetMode("cal"); else if(typeof dwWlOffer === "function"){ dwWlOffer(id); dwPdNext(E); }
};

// ── 7 · The scale set on the drawing ────────────────────────────────────────
// A tap while the scale is set goes to the end of a line of the plan next to it.
function dwPdCalAt(w){ const E = _dwE; return E && E.bg && E.bg.kind === "dxf" && E.bg.cad && typeof dwPdSnap === "function" ? dwPdSnap(w, true) : w; }
// How the page was plotted, by the length that was typed: 1 to N; a usual scale very close to it is offered. Gives the metres to go by.
async function dwPdCalM(E, L, m){
  const p = E.d.bg && E.d.bg.pdf; if(!p || !(p.k > 0)) return m; const q = dwPdMsN(L / p.k, m); if(!q.st) return m;
  const r = await uiChoose(`That makes the plan ${_dwPdNn(q.N)}. Plans are usually plotted at ${_dwPdNn(q.st)}, very close to it.`, [{v:"s", label:`Take it as ${_dwPdNn(q.st)}`, primary:true}, {v:"n", label:`Keep ${_dwPdNn(q.N)}`}], {title:"The scale"}); return r === "s" ? L / p.k * q.st / 1000 : m;
}
// Said after it: the scale, how wide the doors come out, and other drawings of the same file that show the same plan.
async function dwPdCalDone(E){
  const p = E.d.bg && E.d.bg.pdf, u = dwUpm(E.d); if(!p || !(p.k > 0) || !(u > 0)) return; const N = 1000 * p.k / u, dw = p.dr > 0 ? p.dr * N / 1000 : 0; saveToast(`Scale set \u2014 ${_dwPdNn(N)}${dw ? `. Doors come out ${dwFmtM(dwRound(dw, 2))} m wide` : ""}`); p.N = dwRound(N, 3); E.d.bg.plot = p.N;
  if(!p.f || !p.sg || p.sg.length < 8) return; const same = (state.drawings || []).filter(d => d.bg && d.bg.pdf && d.bg.pdf.f === p.f), K = _dwPdSkip(same.map(d => d.bg.pdf.sg || [])), L = same.filter(d => d.id !== E.id && !(dwUpm(d) > 0) && d.bg.pdf.k > 0).map(d => ({d, f:_dwPdSame(dwPdLike(p.sg, d.bg.pdf.sg, K))})).filter(z => z.f).map(z => ({d:z.d, N:_dwPdRnd(N / z.f)})); if(!L.length) return;
  const nm = L.slice(0, 6).map(z => `${z.d.title} (${_dwPdNn(z.N)})`).join(", ") + (L.length > 6 ? ` and ${L.length - 6} more` : ""), r = await uiChoose(`${nm} ${L.length === 1 ? "shows" : "show"} the same plan, without a scale yet. This length gives ${L.length === 1 ? "its scale" : "their scales"} as well.`, [{v:"y", label:L.length === 1 ? "Set it there too" : "Set them all", primary:true}, {v:"n", label:"Only here"}], {title:"The same plan"}); if(r !== "y") return;
  const R = await dwBldPatch(L.map(z => ({id:z.d.id, mut:q => { q.upm = 1000 * q.bg.pdf.k / z.N; if(!q.units) q.units = "px"; delete q.cal; q.bg.pdf.N = z.N; q.bg.plot = z.N; }})), "Saving the scale"); if(R && R.bad) toast(`${_dwPdPl(R.bad, "drawing")} could not be saved`, 5000); else saveToast(`The scale is set on ${_dwPdPl(L.length + 1, "drawing")} \u2713`);
}

// ── 8 · The floors of a building, from pages ────────────────────────────────
// The objects of a floor straight from its pages, as they were plotted, and not by way of a DXF, which knows neither their colours nor how wide their
// lines are. L: the parts of the floor, [{o:{a: where it stands in the file}, dx, dy, ex}]. Gives what the reader of large files gives, or null for its own way.
async function dwPdFloorLoad(B, L){
  const X = B.x && B.x.pages; if(!X || !L.length || B.unit !== "mm") return null; const keep = B.keep; let M = null; const seen = new Set();
  for(const q of L){
    const a = q.o.a, cx = (a[0] + a[2]) / 2, cy = (a[1] + a[3]) / 2, g = X.find(p => cx >= p.f[0] && cx <= p.f[2] && cy >= p.f[1] && cy <= p.f[3]); if(!g) return null; if(!L[0].pg) L[0].pg = {p:g.no, N:g.N, f:B.x.fp || ""}; const m = pdlModel([{R:g.R, k:g.k, x:g.x, y:g.y, N:g.N}], {texts:B.texts !== false}), tol = 0.5 * g.k, wh = Math.max(a[2] - a[0], a[3] - a[1]) * 0.01, ok = [];
    m.ents.forEach(e => { if(!keep.has(e.l)) return; const b = _dwPdBox(e); if(!b) return; const x = (b[0] + b[2]) / 2, y = (b[1] + b[3]) / 2; if(x < a[0] - wh || x > a[2] + wh || y < a[1] - wh || y > a[3] + wh) return; const n = q.dx || q.dy ? dwCadXform(e, [1, 0, 0, 1, q.dx, q.dy]) || e : e, r = f => [e.t, f((x + q.dx) / tol), f((y + q.dy) / tol), f((b[2] - b[0]) / tol), f((b[3] - b[1]) / tol), e.s || ""].join(); if(M && (seen.has(r(Math.floor)) || seen.has(r(Math.round)))) return; ok.push(n); [Math.floor, Math.round].forEach(f => seen.add(r(f))); });
    if(!M){ M = m; M.ents = ok; } else { const h = new Set(M.layers.map(l => l.n)); m.layers.forEach(l => { if(!h.has(l.n)) M.layers.push(l); }); M.ents = M.ents.concat(ok); }
  }
  if(!M || !M.ents.length) return {none:1}; M.ents.forEach((e, i) => { e.id = "p" + i.toString(36); }); M.layers.forEach(l => { l.on = true; });
  const e = M.ents.reduce((z, q) => { const b = _dwPdBox(q); return b ? [Math.min(z[0], b[0]), Math.min(z[1], b[1]), Math.max(z[2], b[2]), Math.max(z[3], b[3])] : z; }, [Infinity, Infinity, -Infinity, -Infinity]), ext = {minX:e[0], minY:e[1], maxX:e[2], maxY:e[3]}, org = [e[0], e[1]], enc = dwCadEncode(M, null, org, ext), json = _dwCadJson(enc), gz = await dwGzip(json), data = gz || json; if(data.length > DW_CAD_MAXFILE) return null;
  return {data, enc:gz ? "gz" : "txt", ext:enc.ext, L:enc.L, o:org, mode:"cad", n:enc.E.length, nv:0, full:false, hdr:{ver:""}, pg:L[0].pg};
}
// Where an object of a page stands.
function _dwPdBox(e){
  const v = e.v || e.p || (e.lp ? [].concat(...e.lp) : null); if(v && v.length){ const b = [Infinity, Infinity, -Infinity, -Infinity]; for(let i = 0; i < v.length; i += 2){ b[0] = Math.min(b[0], v[i]); b[2] = Math.max(b[2], v[i]); b[1] = Math.min(b[1], v[i + 1]); b[3] = Math.max(b[3], v[i + 1]); } return b; }
  if(e.r > 0 && e.t !== "T") return [e.x - e.r, e.y - e.r, e.x + e.r, e.y + e.r]; return e.x != null ? [e.x, e.y, e.x, e.y] : null;
}

Object.assign(window, {dwPdNames, dwPdNm, dwPdPages, dwPdPagesDraw, dwPdList, dwPdListDraw, dwPdSc, dwPdFree, dwPdTapV, dwPdMsN, dwPdMsNote, dwPdYou, dwPdSig, _dwPdSkip, dwPdLike, dwPdTwin, dwPdRec, dwPdMade, dwPdCalAt, dwPdCalM, dwPdCalDone, dwPdFloorLoad});
window._dwNetReady = _dwNetReady;
// The mark that every drawing file has arrived (01-core waits for it): it stands in the last one
function _dwNetReady(){ return true; }
