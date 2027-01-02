// ═══════════════════════════════════════════════════════════════════════════
// 164 · DRAWINGS — A PDF BECOMES A PLAN THAT CAN BE EDITED (v385)
// The window that brings a PDF onto a drawing. It says plainly which of the two
// kinds a page is:
//
//   real lines   printed from AutoCAD, Revit and the like: the lines, arcs, texts
//                and layers come in as objects (162), as from a DWG. The walls (78)
//                and the CAD tools (36) then work on them
//   a scan       only a picture. Its walls, doors and windows are looked for in
//                the picture (163) and checked over it; the rest stays a picture
//
// The scale is worked out from the page itself, with what it rests on. What is
// drawn already is never touched: the plan comes in under it, in its units.
// ═══════════════════════════════════════════════════════════════════════════

const _dwPdN = v => Number(v).toLocaleString("en-GB");
function _dwPdPl(n, a, b){ return `${_dwPdN(n)} ${n === 1 ? a : b || a + "s"}`; }
// The drawing a plan goes onto: {d, has: something is drawn, upm, ext}
function dwPdHost(did){
  const d = _dwE && _dwE.id === did ? _dwE.d : (state.drawings || []).find(x => x.id === did); if(!d) return {d:null, has:false, upm:0};
  const has = (d.items || []).length + (d.cables || []).length + (d.zones || []).length + (d.notes || []).length > 0 || dwHasArch(d);
  const own = dwPdOwn(did); return {d, has:has || !!(own && own.ents.length), own:own ? own.ents.length : 0, upm:dwUpm(d) || 0, bg:d.bg && d.bg.fid ? d.bg : null};
}
// What a person added with the CAD tools to the plan that lies there now: {ents, m: the plan they stand in}. It is theirs, not the plan's, and stays.
let _dwPdOwnC = null;
function dwPdOwn(did){
  const E = _dwE && _dwE.id === did ? _dwE : null, I = window._dwImp, d = E ? E.d : (state.drawings || []).find(x => x.id === did), base = E && E.bg && E.bg.cad ? E.bg.cad.base : I && I.did === did ? I.base : null; if(!base || !d) return null;
  const c = d.cad, k = (c && c.k) || ""; if(_dwPdOwnC && _dwPdOwnC.base === base && _dwPdOwnC.k === k) return _dwPdOwnC; const m = dwCadBake(base, c); return _dwPdOwnC = {base, k, m, ents:m.ents.filter(e => /^n[0-9a-z]{9,}(_\d+)?$/.test(String(e.id)))};      // the ids that dwCadNewId gives (35)
}
// A picture of w by h points that comes under what is drawn: over the picture of the same shape that lies there now, or round the middle of it, in the drawing's own units.
function dwPdUnder(did, w, h){
  const H = dwPdHost(did), b = H.bg; if(!H.d || !H.has) return null; const e = b && b.ext, old = b && (b.kind === "img" || b.kind === "pdf") && e && Math.abs(b.w / b.h / (w / h) - 1) < 0.004; if(!old && !H.upm) return null;
  const g = {upm:H.upm, units:H.d.units || "px", org:H.d.org || [0, 0]}; if(old) return Object.assign(g, {px:{k:(e.maxX - e.minX) / w, x:e.minX, y:e.maxY}});
  const c = dwContentExt(H.d, true), W = c.maxX - c.minX, D = c.maxY - c.minY, k = Math.max(W / w, D / h, 4 * H.upm / w) * 1.35; return Object.assign(g, {px:{k, x:dwRound((c.minX + c.maxX) / 2 - w * k / 2, 4), y:dwRound((c.minY + c.maxY) / 2 + h * k / 2, 4)}, off:true});
}
// Is this page the one that lies under the drawing now, or one of the same size in the same place? Then it goes exactly there.
// Gives {k: units of the drawing for a millimetre of the page, x, y: its lower left corner}, or null.
function dwPdSame(H, R){
  const b = H.bg; if(!b || !R) return null;
  if(b.pdf && b.pdf.k > 0 && Math.abs(b.pdf.w - R.w) < 1 && Math.abs(b.pdf.h - R.h) < 1) return {k:b.pdf.k, x:b.pdf.x || 0, y:b.pdf.y || 0, sk:b.sk || 0};
  const q = b.px || {k:1, x:0, y:0}; if(b.kind === "pdf" && b.w > 0 && b.h > 0 && Math.abs(b.w / b.h / (R.w / R.h) - 1) < 0.006) return {k:b.w * q.k / R.w, x:q.x, y:q.y - b.h * q.k, sk:b.sk || 0};
  return null;
}
// v388: the drawing the chosen page goes onto. Of several pages each makes a drawing of its own, and finds it empty.
function dwPdTo(I){ const H = dwPdHost(I.did); return I.rec ? {d:I.rec, has:false, own:0, upm:0, bg:null} : I.to === "new" || (I.pick && I.pick.size > 1) ? {d:H.d, has:false, own:0, upm:0, bg:null, many:1} : H; }
// What a page starts with: how it comes in, its scale, how sharp. What is chosen for it is kept with it (P.set).
function dwPdDef(I, P){
  const H = dwPdTo(I), same = H.has ? dwPdSame(H, P) : null, best = P.S.find(q => q.by !== "doors"), s = {how:P.k === "lines" || P.k === "both" ? "lines" : "walls", N:same && H.upm ? "keep" : best ? P.S.indexOf(best) : "cal", own:"", texts:true, str:true, res:P.k === "scan" && P.px ? Math.max(1600, Math.min(4096, P.px)) : 3072};      // a scan keeps its own points: drawn again with more or fewer of them its thin lines fade
  if(H.has && !same && H.upm && s.N === "cal" && P.S.length) s.N = 0; return s;
}
// The drawing holds another page of the same file already: {p: which one}. Then this page is meant for a drawing of its own, unless one says otherwise.
function dwPdOther(I, no){ const b = dwPdHost(I.did).bg, p = b && b.pdf; return p && p.f && p.f === I.fp && p.p && p.p !== no ? p : null; }
const DW_PD_SET = ["how", "N", "own", "texts", "str", "res"];
function dwPdKeep(I){ const P = I.pg.get(I.no); if(!P) return; P.set = P.set || {}; DW_PD_SET.forEach(k => { P.set[k] = I[k]; }); }
function dwPdUse(I, no){
  const P = I.pg.get(no); I.no = no; if(!P.set || !P.hand || (P.set.N === "keep" && dwPdTo(I).many)) P.set = Object.assign({}, P.hand ? P.set : null, P.hand ? {N:dwPdDef(I, P).N} : dwPdDef(I, P)); Object.assign(I, P.set); return P;
}
async function dwPdOpen(did, file, pdf){
  const I = window._dwImp = {did, name:file.name, file, pdf, n:pdf.numPages, no:1, pg:new Map(), many:null, N:null, own:"", texts:true, col:"color", res:3072, str:true, how:""};
  // objects added by hand to the plan that lies there now: read them too when the drawing is not open
  const E = _dwE && _dwE.id === did ? _dwE : null, d = E ? E.d : (state.drawings || []).find(x => x.id === did); if(d && d.cad && (d.cad.add || []).length && d.bg && d.bg.fid && !(E && E.bg)) try{ const b = await dwBgLoad(d); I.base = b && b.cad ? b.cad.base : null; if(!I.base) I.lost = d.cad.add.length; }catch(e){ I.lost = d.cad.add.length; } if(window._dwImp !== I) return I;
  I.fp = String((pdf.fingerprints && pdf.fingerprints[0]) || pdf.fingerprint || "").slice(0, 16); I.names = typeof dwPdNames === "function" ? await dwPdNames(pdf, I.n) : []; if(window._dwImp !== I) return I;      // v388
  if(I.n > 1 && typeof dwPdPages === "function"){ dwPdPages(); return I; } await dwPdGo(1); return I;
}
// One page is read: its lines and texts, its kind, its scale and a small picture of it.
async function dwPdRead(I, no, quiet){
  if(I.pg.has(no)) return I.pg.get(no); const say = quiet ? () => {} : dwBusyMsg;
  say(I.n > 1 ? `Reading page ${no} of ${I.n}…` : "Reading the page…"); await new Promise(r => setTimeout(r, 20));
  const lib = await _planLib(), D = await pdlPage(lib, I.pdf, no, say), K = pdlKind(D); let sh = null;
  if(D.G.some(g => g.tint)){ say("Reading its colours\u2026"); try{ sh = await dwPdCanvas(I, no, 1600); }catch(e){} let px = null; try{ px = sh && {w:sh.width, h:sh.height, d:sh.getContext("2d").getImageData(0, 0, sh.width, sh.height).data}; }catch(e){} pdlTint(D, px && px.d ? px : null); }      // v388: areas with a pattern or a gradient
  const P = {no, k:K.k, n:K.n, share:K.share, px:K.px, w:D.w, h:D.h, left:D.left || {}, R:null, S:[], off:null};
  if(K.k === "lines" || K.k === "both"){
    say("Putting the lines together…"); P.R = await pdlTidy(D, {}); P.S = _pdlScale(P.R); P.cnt = P.R.E.length; P.txt = P.R.T.length; P.dr = P.S[0] && P.S[0].door && P.S[0].N ? 1000 * P.S[0].door / P.S[0].N : 0; if(typeof dwPdSig === "function") P.sg = dwPdSig(P.R);      // v388: how wide its doors are on the paper, and what the page is known by
    if(!P.cnt) P.k = K.share > 0.15 ? "scan" : "none";
  }
  // letters that a scanner has put unseen over its picture can name the scale
  if(P.k === "scan" && D.T.length) P.S = _pdlScale({w:D.w, h:D.h, E:[], T:D.T.map(t => Object.assign({}, t, {hid:0}))}).filter(q => q.by === "text");
  if(sh) try{ const f = Math.min(1, 720 / Math.max(sh.width, sh.height)), cv = document.createElement("canvas"); cv.width = Math.round(sh.width * f); cv.height = Math.round(sh.height * f); const cx = cv.getContext("2d"); cx.imageSmoothingQuality = "high"; cx.drawImage(sh, 0, 0, cv.width, cv.height); P.pic = cv.toDataURL("image/jpeg", 0.75); }catch(e){ P.pic = ""; }
  else try{ const page = await I.pdf.getPage(no), v1 = page.getViewport({scale:1}), vp = page.getViewport({scale:Math.min(4, 720 / Math.max(v1.width, v1.height))}), cv = document.createElement("canvas"); cv.width = Math.max(1, Math.round(vp.width)); cv.height = Math.max(1, Math.round(vp.height)); const cx = cv.getContext("2d"); cx.fillStyle = "#FFFFFF"; cx.fillRect(0, 0, cv.width, cv.height); await page.render({canvasContext:cx, viewport:vp}).promise; P.pic = cv.toDataURL("image/jpeg", 0.75); }catch(e){ P.pic = ""; }
  I.pg.set(no, P); return P;
}
async function dwPdGo(no){
  const I = window._dwImp; if(!I || !I.pdf) return; dwBusy("Import PDF", "Reading the page…");
  let P; try{ P = await dwPdRead(I, no); }catch(e){ if(window._dwImp === I) _dwPdFail(e); return; }
  if(window._dwImp !== I) return; if(!document.getElementById("dwSheet")){ window._dwImp = null; return; }      // v388: closed while it was read
  I.to = !(I.pick && I.pick.size > 1) && typeof dwPdAll === "function" && dwPdOther(I, no) ? "new" : ""; dwPdUse(I, no); I.vw = "page";
  dwSheet(`<div id="dwPd"></div>`, {sticky:true, wide:true}); dwPdDraw();
}
function _dwPdFail(e){ window._dwImp = null; console.warn("PDF import:", e); dwSheet(`${dwSheetHead("Import failed")}<div class="dw-body"><p class="dw-p">${escapeHtml((e && e.message) || "The page could not be read")}</p></div><div class="dw-ft"><button class="btn btn-primary" onclick="dwSheetClose()">OK</button></div>`); }
// The scale that is chosen: 1:N, or 0 when it is measured on the plan afterwards.
function dwPdScale(I){
  const P = I.pg.get(I.no), H = dwPdTo(I); if(I.N === "cal") return 0;
  if(I.N === "keep"){ const s = dwPdSame(H, P); return s && H.upm ? 1000 * s.k / H.upm : 0; }
  if(I.N === "own"){ const v = parseFloat(String(typeof _digitsAscii === "function" ? _digitsAscii(I.own) : I.own).replace(",", ".")); return v >= 0.5 && v <= 50000 ? v : 0; }
  if(typeof I.N === "string" && I.N[0] === "s") return Number(I.N.slice(1)) || 0;
  const q = P.S[I.N]; return q ? q.N : 0;
}
const _dwPdNn = N => "1:" + (Math.abs(N - Math.round(N)) < 0.005 ? Math.round(N) : dwRound(N, 1));
// What the page is, in plain words.
function _dwPdKind(P){
  const pc = Math.round(100 * P.share), what = `${_dwPdPl(P.cnt, "line or shape", "lines and shapes")}${P.txt ? ` and ${_dwPdPl(P.txt, "text")}` : ""}`;
  if(P.k === "lines") return ["ok", "Real lines", `${what} ${P.cnt + P.txt === 1 ? "was" : "were"} read from this page. They come in as objects that you can change, as from a DWG.${P.txt ? "" : " Its texts, if it shows any, are only lines."}`];
  if(P.k === "both") return ["ok", "Real lines, over a picture", `${what} can be changed after the import. The picture, ${pc}% of the page, does not come in with them: if it is the plan itself, choose the picture below.`];
  if(P.k === "scan") return ["ask", "A scan: only a picture", `This page holds no lines, only dots${P.px ? ` (${_dwPdN(P.px)} across)` : ""}. Gir\u00EAk can look for the walls, columns, doors and windows in it. Check them well: there is more to correct by hand than with real lines. Texts and furniture stay a picture.`];
  return ["ask", "Nothing to read on this page", "There are no lines and no picture on it that could be a plan."];
}
const _DW_PD_MISS = {pattern:["area filled with a pattern", "areas filled with a pattern"], shade:["area with a colour gradient", "areas with a colour gradient"], pic:["picture", "pictures"], glyph:["letter of a font that says nothing about its letters", "letters of a font that says nothing about its letters"]};
function dwPdMiss(P){
  const n = P.R && P.R.I ? P.R.I.length : 0, left = n ? Object.assign({pic:n}, P.left) : P.left, L = Object.keys(left).filter(k => left[k] > 0 && _DW_PD_MISS[k]).map(k => `${_dwPdN(left[k])} ${_DW_PD_MISS[k][left[k] === 1 ? 0 : 1]}`); return L.length ? `Not taken over: ${L.join(", ")}.` : "";
}
function dwPdScaleHTML(I, P, H, same){
  const N = dwPdScale(I), uq = P.S.filter((q, i) => !P.S.some((z, j) => j < i && Math.abs(z.N / q.N - 1) < 0.004)), why = q => { const L = P.S.filter(z => Math.abs(z.N / q.N - 1) < 0.004), d = L.find(z => z.by === "dims"), t = L.find(z => z.by === "text"), y = L.find(z => z.by === "you"), w = L.find(z => z.by === "twin"), b = L.find(z => z.by === "bar"); return y ? "measured by you" : w ? `as page ${w.of}, the same plan` : b ? "from its scale bar" : d ? `from ${_dwPdPl(d.n, "dimension")}${t ? " and its title" : ""}` : t ? "written on the page" : "a guess, from its doors"; }, std = [20, 25, 50, 75, 100, 125, 150, 200, 250, 300, 400, 500, 1000], op = (v, t) => `<option value="${v}" ${String(v) === String(I.N) ? "selected" : ""}>${t}</option>`;
  const L = (same && H.upm ? [op("keep", `As the drawing is now: ${_dwPdNn(1000 * same.k / H.upm)}`)] : []).concat(uq.map(q => op(P.S.indexOf(q), `${_dwPdNn(q.N)} \u2014 ${why(q)}`)), [op("cal", "I will measure it on the plan")], std.filter(n => !P.S.some(q => Math.abs(q.N / n - 1) < 0.004)).map(n => op("s" + n, "1:" + n)), [op("own", "Another scale\u2026")]), out = [];
  const q = typeof I.N === "number" ? P.S[I.N] : null, dim = P.S.find(z => z.by === "dims"), say = P.S.find(z => z.by === "text" && z.key) || P.S.find(z => z.by === "text"), dr = P.dr > 0 ? P.dr / 1000 : P.S.length && P.S[0].door && P.S[0].N ? P.S[0].door / P.S[0].N : 0, dw = dr * N;
  if(N) out.push(`At ${_dwPdNn(N)} the page is ${dwFmtLen(P.w * N / 1000)} \u00D7 ${dwFmtLen(P.h * N / 1000)} m${dw ? `, and its doors are about ${dwFmtM(dwRound(dw, 2))} m wide` : ""}.`);
  else if(I.N === "own") out.push("Type the second number of the scale."); else if(H.has && H.upm && !same) out.push(""); else if(!P.S.some(z => z.by !== "doors")) out.push(`<b>No scale is written on this page${P.S.nts ? ": it says that it is not to scale" : ""}.</b> Measure a length that you know: a wall, a door, a dimension.${P.S.length ? ` Its doors suggest about ${_dwPdNn(P.S[0].N)}, which is only a guess.` : ""}`); else out.push("After the import, mark two points whose distance you know.");
  const warn = []; if(P.S.nts && (N || P.S.some(z => z.by !== "doors")) && !(q && (q.by === "you" || q.by === "twin"))) warn.push("The page says that it is not to scale. Check a length that you know after the import.");
  if(dim && say && Math.abs(dim.N / say.N - 1) > 0.02) warn.push(`The page says ${escapeHtml(say.s)}, but its dimensions fit ${_dwPdNn(dim.N)}. It was probably printed at another size${q === dim ? ", so the dimensions are used" : ""}.`);
  if(N && dw && (dw < 0.55 || dw > 1.35) && !(dim && q === dim)) warn.push(`Doors about ${dwFmtM(dwRound(dw, 2))} m wide are unusual: the page may have been printed at another size. Check a length that you know.`);
  if(q && P.k === "scan") warn.push("A scan is often a little larger or smaller than the paper was. Check a length that you know after the import.");
  if(q && q.by === "doors") warn.push("This scale is only a guess. Check a length that you know after the import.");
  if(I.N !== "keep" && same && H.upm && N && Math.abs(1000 * same.k / H.upm / N - 1) > 0.01) warn.push(`The drawing is at ${_dwPdNn(1000 * same.k / H.upm)} now. With ${_dwPdNn(N)} everything stays where it is on the plan, and its lengths in metres change.`);
  if(I.N === "keep" && dim && Math.abs(N / dim.N - 1) > 0.01) warn.push(`The dimensions on the page fit ${_dwPdNn(dim.N)}, a little off from the drawing. Choose it if the drawing was measured by eye.`);
  const own = L.length && typeof dwPdLook === "function" && P.pic && I.N !== "keep" ? `<button type="button" class="btn btn-secondary pd-mb" onclick="dwPdLook(${P.no},1)">${q && q.by === "you" ? "Measure it again" : "Measure a length on the page"}</button>` : "";      // v388
  return `<label class="dw-lbl" for="dwPdScale">Scale</label><select id="dwPdScale" onchange="dwPdSet('N',this.value)">${L.join("")}</select>${I.N === "own" ? `<div class="dw-inl"><span>1 :</span><input id="dwPdOwn" type="text" inputmode="decimal" value="${escapeHtml(I.own)}" placeholder="e.g. 100" onchange="dwPdSet('own',this.value)"></div>` : ""}${out.filter(Boolean).length ? `<div class="dw-note">${out.join(" ")}</div>` : ""}${own}${warn.map(w => `<div class="dw-warn">${w}</div>`).join("")}`;
}
const dwPdColHTML = I => `<label class="dw-lbl" for="dwPdCol">Colours</label><select id="dwPdCol" onchange="dwPdSet('col',this.value)"><option value="color" ${I.col === "color" ? "selected" : ""}>As in the PDF</option><option value="gray" ${I.col === "gray" ? "selected" : ""}>Grey, so devices stand out</option></select>`;
function dwPdDraw(){
  const el = document.getElementById("dwPd"), I = window._dwImp; if(!el || !I || !I.pdf || uiHeld(dwPdDraw)) return;
  const P = I.pg.get(I.no), H = dwPdTo(I), same = H.has ? dwPdSame(H, P) : null, K = _dwPdKind(P), N = dwPdScale(I), lines = I.how === "lines", pic = (v, t, s) => `<button type="button" class="sh-row sh-pick${I.how === v ? " on" : ""}" role="radio" aria-checked="${I.how === v}" onclick="dwPdSet('how','${v}')"><span class="pd-dot" aria-hidden="true"></span><span class="sh-m"><b>${t}</b><em class="pd-s">${s}</em></span></button>`;
  const can = P.k === "lines" || P.k === "both", ways = can ? [pic("lines", "Lines that can be edited", "Walls, doors, texts and symbols, each an object"), pic("pic", "A picture under the drawing", "Nothing in it can be changed")] : [pic("walls", "The picture, and its walls read from it", "You check the walls, doors and windows before they are kept"), pic("trace", "Rough lines traced from the picture", "Lines and arcs as objects that can be moved and erased. No texts, and faint lines are missing"), pic("pic", "The picture only", "To draw over it")];
  const more = !!(I.pick && I.pick.size > 1), pages = I.n > 1 ? `<div class="pd-no"><b>${escapeHtml(dwPdNm(I, I.no).sh)}</b><span>Page ${I.no} of ${I.n}${dwPdNm(I, I.no).full ? ` \u00B7 ${escapeHtml(dwPdNm(I, I.no).full)}` : ""}</span></div>` : "";      // v388: the page is chosen among their pictures (166)
  const lays = lines && P.R ? pdlLayers(P.R, N || 100) : [], off = P.off || (P.off = new Set(lays.filter(l => !l.on).map(l => l.n)));
  const miss = lines ? dwPdMiss(P) : "", up = H.has ? `<div class="dw-note pd-keep">${same ? "What is drawn already stays as it is. The page goes exactly where the plan lies now." : `What is drawn already stays as it is. The plan goes under it, in the middle${H.upm && N ? ", at the scale of the drawing" : ""}. You can move it into its place afterwards.`}${H.own && (lines || I.how === "trace") ? ` ${_dwPdPl(H.own, "object")} that you added to the plan with the CAD tools stay${H.own === 1 ? "s" : ""} too. Changes to the old plan's own lines go with it.` : ""}</div>${I.lost ? `<div class="dw-warn">What you added to the old plan with the CAD tools (${_dwPdPl(I.lost, "object")}) could not be loaded now, and would go with that plan. Open the drawing first and import from there.</div>` : ""}${H.own && !lines && I.how !== "trace" ? `<div class="dw-warn">${_dwPdPl(H.own, "object")} that you added to the plan with the CAD tools cannot lie on a picture, and go${H.own === 1 ? "es" : ""} with the old plan. To keep ${H.own === 1 ? "it" : "them"}, choose the lines.</div>` : ""}` : "";
  const oth = more ? null : dwPdOther(I, I.no), put = (v, t, s) => `<button type="button" class="sh-row sh-pick${(I.to || "here") === v ? " on" : ""}" role="radio" aria-checked="${(I.to || "here") === v}" onclick="dwPdSet('to','${v}')"><span class="pd-dot" aria-hidden="true"></span><span class="sh-m"><b>${t}</b><em class="pd-s">${s}</em></span></button>`, to = oth ? `<div class="dw-lbl">Where it goes</div><div class="sh-fl" role="radiogroup" aria-label="Where it goes">${put("new", "A drawing of its own", `This drawing keeps page ${oth.p}`)}${put("here", "This drawing", `In the place of page ${oth.p}, whose plan goes. What you drew stays`)}</div>` : "";      // v388
  uiPatch(el, `${dwSheetHead(more ? "This page" : "Import PDF", I.name)}
  <div class="dw-body">
    ${pages}
    <div class="pd-top">${P.pic ? typeof dwPdLook === "function" ? `<button type="button" class="pd-big" aria-label="Look at page ${P.no} closely" onclick="dwPdLook(${P.no})"><img class="pd-pic" src="${P.pic}" alt="Page ${P.no}"><span>Look closely</span></button>` : `<img class="pd-pic" src="${P.pic}" alt="Page ${P.no}">` : ""}<div class="pd-kind ${K[0]}"><b>${K[1]}</b><span>${K[2]}</span></div></div>
    ${P.k === "none" ? "" : `<div class="dw-lbl">Bring it in as</div><div class="sh-fl" role="radiogroup" aria-label="Bring it in as">${ways.join("")}</div>
    ${to}${up}${dwPdScaleHTML(I, P, H, same)}
    ${lines ? `<label class="dw-chk"><input type="checkbox" ${I.texts ? "checked" : ""} onchange="dwPdSet('texts',this.checked)"> Keep texts (room names, labels)</label>
    ${lays.length > 1 ? `<details class="sh-more"><summary>${lays[0].own || lays.some(l => l.own) ? "Layers" : "Layers, by colour and line width"} (${lays.filter(l => !off.has(l.n)).length} of ${lays.length})</summary><div class="dw-layers">${lays.slice().sort((a, b) => b.k + b.t - a.k - a.t).map(l => `<label class="dw-lay"><input type="checkbox" ${off.has(l.n) ? "" : "checked"} onchange="dwPdLayer(${jsArg(l.n)},this.checked)"><span class="dw-dot" style="background:${_pdlHex(l.c)}"></span><span class="dw-ln">${escapeHtml(l.n)}</span><span class="dw-lc">${l.k ? _dwPdPl(l.k, "line") : ""}${l.k && l.t ? " \u00B7 " : ""}${l.t ? _dwPdPl(l.t, "text") : ""}${l.on ? "" : " \u00B7 off"}</span></label>`).join("")}</div></details>` : ""}
    ${more ? "" : dwPdColHTML(I)}${miss ? `<div class="dw-note">${miss}</div>` : ""}` : `
    <label class="dw-lbl" for="dwPdRes">Sharpness</label><select id="dwPdRes" onchange="dwPdSet('res',this.value)">${(P.k === "scan" && P.px ? [[Math.max(1600, Math.min(4096, P.px)), P.px > 4096 ? "Very high" : "As it was scanned"]] : []).concat([[2048, "Standard"], [3072, "High"], [4096, "Very high"]]).filter((a, i, L) => L.findIndex(z => z[0] === a[0]) === i).map(a => `<option value="${a[0]}" ${a[0] === I.res ? "selected" : ""}>${a[1]} (${a[0]} px)</option>`).join("")}</select>
    ${P.k === "scan" && !H.has ? `<label class="dw-chk"><input type="checkbox" ${I.str ? "checked" : ""} onchange="dwPdSet('str',this.checked)"> Straighten it if it was scanned askew</label>` : ""}`}`}
  </div>
  <div class="dw-ft">${more ? `<button type="button" class="btn btn-primary" data-gb onclick="dwPdList()">Done</button>` : `${I.n > 1 && typeof dwPdPages === "function" ? `<button type="button" class="btn btn-secondary" data-gb onclick="dwPdPages()">Other pages</button>` : `<button type="button" class="btn btn-secondary" onclick="dwImpCancel()">Cancel</button>`}<button type="button" class="btn btn-primary" onclick="dwPdImport()">Import</button>`}</div>`);
}
window.dwPdSet = function(f, v){
  const I = window._dwImp; if(!I || !I.pdf) return;
  if(f === "no"){ dwPdGo(Number(v) || 1); return; }
  if(f === "to"){ I.to = v === "new" ? "new" : ""; const P = I.pg.get(I.no); if(P.set && P.set.N === "keep") P.hand = false; dwPdUse(I, I.no); dwPdDraw(); return; }
  if(f === "N") I.N = /^\d+$/.test(v) ? Number(v) : v; else if(f === "res") I.res = Number(v) || 3072; else I[f] = v;
  const P = I.pg && I.pg.get(I.no); if(P && DW_PD_SET.includes(f)){ P.hand = true; dwPdKeep(I); }      // v388: kept with the page
  if(I.vw === "list" && typeof dwPdListDraw === "function") return dwPdListDraw(); dwPdDraw(); if(f === "N" && v === "own"){ const e = document.getElementById("dwPdOwn"); if(e) e.focus(); }
};
window.dwPdLayer = function(n, on){ const I = window._dwImp, P = I && I.pg && I.pg.get(I.no); if(!P) return; if(on) P.off.delete(n); else P.off.add(n); dwPdDraw(); };

// Where the page goes on the drawing: {k, x, y, upm, units, N, off: true when it may have to be moved into its place}
function dwPdPlace(H, P, N){
  const same = H.has ? dwPdSame(H, P) : null, u0 = (H.d && H.d.units) || "";
  if(same) return {k:same.k, x:same.x, y:same.y, upm:N ? 1000 * same.k / N : H.upm, units:u0 || "px", N, sk:same.sk, off:!!same.sk && P.k !== "scan"};
  if(!H.has) return N ? {k:N, x:0, y:0, upm:1000, units:"mm", N} : {k:1, x:0, y:0, upm:0, units:"px", N:0};
  const o = H.bg && H.bg.ext, c = o && o.maxX > o.minX ? o : dwContentExt(H.d, true) || {minX:0, minY:0, maxX:0, maxY:0}, w = Math.max(c.maxX - c.minX, 1e-9), h = Math.max(c.maxY - c.minY, 1e-9);
  const k = H.upm && N ? H.upm * N / 1000 : H.bg && H.bg.ext && H.bg.ext.maxX > H.bg.ext.minX ? (H.bg.ext.maxX - H.bg.ext.minX) / P.w : Math.max(w / P.w, h / P.h) * 1.6, g = dwPdMid(P);      // the middle of what is drawn on the page over the middle of the plan before it, or of what is drawn here
  return {k, x:dwRound((c.minX + c.maxX) / 2 - g[0] * k, 4), y:dwRound((c.minY + c.maxY) / 2 - g[1] * k, 4), upm:H.upm || (N ? 1000 * k / N : 0), units:u0 || "px", N:H.upm ? 1000 * k / H.upm : N, off:true};
}
// The middle of the drawing on a page, its frame and title block aside.
function dwPdMid(P){
  const X = [], Y = []; if(P.R) P.R.E.forEach(e => { const b = e.b; if(!b || b[2] - b[0] > 0.55 * P.w || b[3] - b[1] > 0.55 * P.h) return; X.push((b[0] + b[2]) / 2); Y.push((b[1] + b[3]) / 2); });
  if(X.length < 8) return [P.w / 2, P.h / 2]; X.sort((a, b) => a - b); Y.sort((a, b) => a - b); const q = (A, f) => A[Math.min(A.length - 1, Math.floor(A.length * f))]; return [(q(X, 0.05) + q(X, 0.95)) / 2, (q(Y, 0.05) + q(Y, 0.95)) / 2];
}
window.dwPdImport = async function(){
  const I = window._dwImp; if(!I || !I.pdf || I.busy) return; const P = I.pg.get(I.no), H = dwPdTo(I), N = dwPdScale(I); if(P.k === "none") return toast("There is nothing to read on this page"); if(!H.d) return toast("The drawing was not found");
  if(I.N === "own" && !N){ toast("Type the scale: the number after 1 :"); const e = document.getElementById("dwPdOwn"); if(e) e.focus(); return; }
  if(I.to === "new"){ I.pick = new Set([I.no]); I.way = "own"; return dwPdAll(); }
  I.busy = true; dwBusy("Importing " + I.name, "Preparing\u2026"); await new Promise(r => setTimeout(r, 30));
  try{
    if(I.how === "lines") await dwPdLines(I, P, H, N);
    else await dwPdPicture(I, P, H, N);
  }catch(e){ if(window._dwImp === I || !window._dwImp) _dwPdFail(e); } finally { I.busy = false; }
};
// One page of real lines, onto the drawing.
async function dwPdLines(I, P, H, N){
  const A = dwPdPlace(H, P, N), off = P.off || new Set(pdlLayers(P.R, N || 100).filter(l => !l.on).map(l => l.n)), keep = new Set(pdlLayers(P.R, N || 100).filter(l => !off.has(l.n)).map(l => l.n)); if(!keep.size) throw new Error("Keep at least one layer");
  const m = pdlModel([{R:P.R, k:A.k, x:A.x, y:A.y, N:N || 100}], {texts:I.texts, keep}); m.layers.forEach(l => { l.on = true; }); if(!m.ents.length) throw new Error("The chosen layers hold nothing to draw");
  const ext = {minX:A.x, minY:A.y, maxX:dwRound(A.x + P.w * A.k, 4), maxY:dwRound(A.y + P.h * A.k, 4)};
  await dwPdPut(I, m, ext, A, {p:P.no, n:I.n, w:dwRound(P.w, 2), h:dwRound(P.h, 2), N:dwRound(A.N || 0, 3), k:A.k, x:A.x, y:A.y, f:I.fp || "", dr:dwRound(P.dr || 0, 2), sg:P.sg || []}, 0);      // v388: f: which file, dr: a door on the paper, sg: what the page is known by (166)
}
// The objects are stored and put under the drawing. scan: they were traced from a picture.
async function dwPdPut(I, m, ext, A, pdf, scan){
  const own = dwPdOwn(I.did); if(own && own.ents.length){ // what was added by hand to the plan before this one
    const has = new Set(m.layers.map(l => l.n)); own.m.layers.forEach(l => { if(!has.has(l.n)) m.layers.push(l); }); m.blocks = Object.assign({}, own.m.blocks, m.blocks); m.ltypes = Object.assign({}, own.m.ltypes, m.ltypes); m.styles = Object.assign({}, own.m.styles, m.styles); m.ents = m.ents.concat(own.ents);
  }
  const org = [ext.minX, ext.minY], enc = dwCadEncode(m, null, org, ext), put = await _dwCPutModel(enc, I.did, dwBusyMsg);
  if(put.tooBig && I.rec) throw Object.assign(new Error("It holds too much to keep as objects at once"), {dw:"big"});
  if(put.tooBig){ // too much for objects in one drawing: the reader of large files takes a part of it, or fewer layers
    const blob = new Blob([pdlDxf(m)], {type:"application/dxf"}); window._dwImp = null; toast("This page holds too much to keep as objects at once: choose a part of it, or fewer layers", 6000); return dwBigOpen(I.did, {file:blob}, {name:I.name, fromPdf:1});
  }
  const f = put.f, bg = {kind:"dxf", cad:2, fid:f.fid, parts:f.parts, enc:f.enc, bytes:f.bytes, name:I.name, ext:enc.ext, layers:enc.L.map(l => ({n:l[0], c:l[1]})), units:A.units, ver:"", n:enc.E.length, page:pdf.p, plot:pdf.N || 0, pdf, at:dwNow(), by:dwMe()}; if(scan) bg.scan = 1;
  if(I.rec){ Object.assign(I.rec, {bg, org, upm:A.upm || 0, units:A.units || "px", bgMode:I.col}); return; }      // v388: one of several pages, stored with its drawing (166)
  if(_dwE && _dwE.id === I.did) _dwE.pdOff = A.off ? f.fid : "";
  await dwApplyBg(I.did, bg, {org, upm:A.upm, units:A.units, bgMode:I.col});
  window._dwImp = null; dwSheetClose(); saveToast(`Plan imported \u2713 \u2014 ${_dwPdPl(enc.E.length, "object")} you can edit (CAD in the tool bar)`);
}
// Several pages: each a floor, side by side in one file, for the window that puts floors over each other (80).
async function dwPdFloors(I, N){
  const L = [...I.many].sort((a, b) => a - b); if(!L.length) throw new Error("Choose at least one page"); const ok = [], keep = window._dwImp; let was = 0;
  for(const no of L){ const P = await dwPdRead(I, no); if(window._dwImp !== keep) return; if(P.R && P.cnt) ok.push(P); else was++; }
  if(!ok.length) throw new Error("None of these pages has real lines"); if(ok.length === 1){ I.no = ok[0].no; return dwPdLines(I, ok[0], dwPdHost(I.did), N); }
  // each page at its own scale where it says one; the chosen scale for the others
  const Nof = P => { if(P.hand || (P.set && typeof P.set.N === "number")){ const n = dwPdScale(Object.assign({}, I, P.set, {no:P.no, rec:{}})); if(n) return n; } const q = P.no === I.no ? null : P.S.find(z => z.by === "dims") || P.S.find(z => z.by === "text" && z.key); return q ? q.N : N || 100; }, M = [], F = []; let x = 0;
  ok.forEach(P => { const k = Nof(P); M.push({R:P.R, k, x, y:0, N:k}); F.push([x, 0, x + P.w * k, P.h * k]); x += P.w * k * 1.25 + 5000; });
  dwBusyMsg("Putting the pages side by side\u2026"); await new Promise(r => setTimeout(r, 20)); const m = pdlModel(M, {texts:true}); m.layers.forEach(l => { l.on = true; }); const blob = new Blob([pdlDxf(m, F)], {type:"application/dxf"}); window._dwImp = null; if(was) toast(`${_dwPdPl(was, "page")} without real lines left out`, 5000);
  return dwBigOpen(I.did, {file:blob}, {name:I.name, fromPdf:ok.length, pages:M.map((q, i) => Object.assign({f:F[i], no:ok[i].no}, q)), fp:I.fp || ""});      // v388: pages: their own objects, for the floors (166)
}
// A page as a picture, w points wide.
async function dwPdCanvas(I, no, w){
  const page = await I.pdf.getPage(no), b = page.getViewport({scale:1}), s = Math.max(0.1, w / b.width), vp = page.getViewport({scale:s * Math.min(1, Math.sqrt(16.7e6 / (w * w * b.height / b.width)))}), cv = document.createElement("canvas"); cv.width = Math.round(vp.width); cv.height = Math.round(vp.height); const cx = cv.getContext("2d"); cx.fillStyle = "#FFFFFF"; cx.fillRect(0, 0, cv.width, cv.height); await page.render({canvasContext:cx, viewport:vp}).promise; return cv;
}
// The same picture turned by a few degrees about its middle, on paper of the same size. The corners that come free get the tone of the
// paper there: white beside grey paper would be read as an edge.
function _dwPdTurn(cv, deg){
  const c = document.createElement("canvas"), t = document.createElement("canvas"); c.width = cv.width; c.height = cv.height; t.width = 12; t.height = 12; const z = t.getContext("2d"); z.imageSmoothingQuality = "high"; z.drawImage(cv, 0, 0, 12, 12);
  const x = c.getContext("2d"); x.fillStyle = "#FFFFFF"; x.fillRect(0, 0, c.width, c.height); x.drawImage(t, 0, 0, c.width, c.height); x.translate(c.width / 2, c.height / 2); x.rotate(deg * Math.PI / 180); x.drawImage(cv, -cv.width / 2, -cv.height / 2); return c;
}
// A picture of a plan is read: smaller where it holds more points than a phone can go through at once. f: points of the picture for a point read.
async function dwPdTrace(cv, mm, o){
  const f = Math.max(1, Math.sqrt(cv.width * cv.height / 11.9e6)); let c = cv; if(f > 1.02){ c = document.createElement("canvas"); c.width = Math.round(cv.width / f); c.height = Math.round(cv.height / f); const x = c.getContext("2d"); x.imageSmoothingQuality = "high"; x.drawImage(cv, 0, 0, c.width, c.height); }
  const R = await sknRead(sknGray(c), c.width, c.height, Object.assign({mm:mm > 0 ? mm * c.width / cv.width : 0}, o || {})); R.f = cv.width / c.width; return R;
}
async function dwPdPicture(I, P, H, N){
  const same = H.has ? dwPdSame(H, P) : null, scan = P.k === "scan";
  dwBusyMsg("Drawing the page\u2026"); let cv = await dwPdCanvas(I, P.no, I.res), tr = null, sk = same && same.sk && scan ? same.sk : 0; if(sk) cv = _dwPdTurn(cv, sk); const mm = cv.width / P.w;
  if(scan && I.how !== "pic"){
    dwBusyMsg("Looking for lines in the picture\u2026 this can take a little while"); await new Promise(r => setTimeout(r, 30));
    tr = await dwPdTrace(cv, mm, {}); if(!H.has && I.str && Math.abs(tr.skew) > 0.12 && Math.abs(tr.skew) < 8){ sk = dwRound(-tr.skew, 3); cv = _dwPdTurn(cv, sk); dwBusyMsg("Straightening it\u2026"); tr = await dwPdTrace(cv, mm, {}); }
  }
  const pdf = A => ({p:P.no, n:I.n, w:dwRound(P.w, 2), h:dwRound(P.h, 2), N:dwRound(A.N || 0, 3), k:A.k, x:A.x, y:A.y, f:I.fp || "", dr:dwRound(P.dr || 0, 2), sg:P.sg || []});
  if(I.how === "trace"){
    const R = dwPdRough(tr, mm, P), A = dwPdPlace(H, Object.assign({}, P, {R}), N), m = pdlModel([{R, k:A.k, x:A.x, y:A.y, N:N || 100}], {}); if(!m.ents.length) throw new Error("No lines were found in this picture");
    return dwPdPut(I, m, {minX:A.x, minY:A.y, maxX:A.x + P.w * A.k, maxY:A.y + P.h * A.k}, A, pdf(A), 1);
  }
  // under what is drawn: in its units, where it belongs. On an empty drawing the units are the points of the picture, as before
  const A = H.has ? dwPdPlace(H, tr ? Object.assign({}, P, {R:dwPdRough(tr, mm, P)}) : P, N) : {k:mm, x:0, y:-cv.height, upm:N ? mm * 1000 / N : 0, N}; if(H.has){ A.px = {k:A.k / mm, x:A.x, y:dwRound(A.y + P.h * A.k, 6)}; A.org = H.d.org || [0, 0]; }
  if(tr){ const E = _dwE; if(E && E.id === I.did) E.trNew = tr; }
  await dwSaveRaster(I.did, cv.toDataURL("image/jpeg", 0.82), cv.width, cv.height, {kind:"pdf", name:I.name, page:P.no, upm:A.upm, plot:N || 0, scan:scan ? 1 : 0, sk, pdf:pdf(A), place:H.has ? A : null, rec:I.rec || null, col:I.col});
}
// What was followed in a scan, as the lines of a page (162): millimetres, y upwards.
function dwPdRough(T, mm, P){
  const q = T.f / mm, X = v => v * q, Y = v => P.h - v * q, w = dwRound(Math.max(0.13, T.pen * q * 0.8), 2), E = [], D = 180 / Math.PI, box = v => { const b = [Infinity, Infinity, -Infinity, -Infinity]; for(let i = 0; i < v.length; i += 2){ b[0] = Math.min(b[0], v[i]); b[2] = Math.max(b[2], v[i]); b[1] = Math.min(b[1], v[i + 1]); b[3] = Math.max(b[3], v[i + 1]); } return b; }, ln = v => { const a = []; for(let i = 0; i < v.length; i += 2) a.push(X(v[i]), Y(v[i + 1])); return a; };
  T.seg.forEach(s => { const v = ln(s.slice(0, 4)); E.push({t:"L", v, b:box(v), l:-1, c:0, w}); });
  T.arc.forEach(a => { const x = X(a[0]), y = Y(a[1]), r = a[2] * q, full = Math.abs(a[4]) > 6.1; if(full) E.push({t:"C", x, y, r, b:[x - r, y - r, x + r, y + r], l:-1, c:0, w}); else { let s = -a[3], e = -(a[3] + a[4]); if(a[4] > 0){ const z = s; s = e; e = z; } const n = v => ((v * D) % 360 + 360) % 360; E.push({t:"A", x, y, r, a0:n(s), a1:n(e), sw:Math.abs(a[4]), b:[x - r, y - r, x + r, y + r], l:-1, c:0, w}); } });
  T.sol.forEach(s => { const v = ln(s); E.push({t:"F", V:[v], b:box(v), l:-1, c:0, w:0}); });
  return {w:P.w, h:P.h, E, T:[], L:[], I:[], left:{}, info:{}};
}

// ── After the import ─────────────────────────────────────────────────────────
// What comes next is said over the plan as it opens: its place, its scale, then its walls. True when something was said (81 then leaves its own).
function dwPdNext(E){
  const b = E && E.canEdit && E.d.bg; if(E && E.trNew){ if(b) E.tr = {fid:b.fid, T:E.trNew}; E.trNew = null; } if(!b || E.wl || E.dv || E.mode === "pdfit" || !E.bg) return false; const u = dwUpm(E.d);
  if(E.pdOff && E.pdOff === b.fid){ E.pdOff = ""; dwEdHint(`<span>The plan lies under what you drew. Is it in its place?</span><button type="button" class="pri" onclick="dwPdFit()">Move it into place</button><button type="button" onclick="dwEdModeHint();dwPdOfferW()">It is right</button>`); return true; }
  if(E.wlAsk !== b.fid) return false;
  if(!(u > 0) && (b.pdf || b.scan)){ E.wlAsk = ""; dwEdHint(`<span>How large is it? Tap two points whose distance you know: a wall, a door, a dimension.</span><button type="button" class="pri" onclick="dwSetMode('cal')">Set the scale</button><button type="button" onclick="dwEdModeHint()">Later</button>`); return true; }
  return b.kind !== "dxf" ? dwPdOfferW() : false;
}
// The walls of a scan are offered once, like those of a DWG.
window.dwPdOfferW = function(){
  const E = _dwE; if(!E || !E.d.bg) return false; if(E.d.bg.kind === "dxf"){ E.wlAsk = E.d.bg.fid; dwWlLoaded(); return true; }
  E.wlAsk = ""; if(!E.d.bg.scan || !(dwUpm(E.d) > 0) || (E.d.walls || []).length) return false;
  dwEdHint(`<span>Gir\u00EAk can look for the walls, doors and windows in this scan. You check them first.</span><button type="button" class="pri" onclick="dwWlOpen()">Show me</button><button type="button" onclick="dwEdModeHint()">Not now</button>`); return true;
};
// The lines of the picture under the drawing, for the wall reader (78): followed once for each picture, laid where the picture lies.
function dwPdTrBg(E){
  const b = E.d.bg, t = E.tr; if(!b || !t || t.fid !== b.fid) return null; const q = b.px || null, k = q ? [q.k, q.x, q.y].join() : ""; if(!t.bg || t.at !== k){ t.at = k; t.bg = sknBg(t.T, t.T.f, q); } return t.bg;
}
async function dwPdTraced(E){
  const b = E.d.bg; if(!b) return null; const had = dwPdTrBg(E); if(had) return had;
  const url = E.bg && E.bg.url; if(!url) throw new Error("the picture is not loaded"); const im = await dwPdImg(url);
  const cv = document.createElement("canvas"); cv.width = E.bg.w || im.naturalWidth; cv.height = E.bg.h || im.naturalHeight; cv.getContext("2d").drawImage(im, 0, 0, cv.width, cv.height);
  const T = await dwPdTrace(cv, b.pdf && b.pdf.w > 0 ? cv.width / b.pdf.w : 0, {}); if(_dwE !== E || !E.d.bg || E.d.bg.fid !== b.fid) return null; E.tr = {fid:b.fid, T}; return dwPdTrBg(E);
}
const dwPdImg = url => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error("the picture could not be opened")); i.src = url; });

// ── A plan moved into its place under what is drawn ──────────────────────────
// A point of the plan, then where it belongs; a second pair turns it and sets its size.
window.dwPdFit = function(){ const E = _dwE; if(!E || !E.canEdit) return; if(!E.d.bg || !E.bg) return toast("There is no plan under this drawing"); if(E.bg.kind === "dxf" && !E.bg.cad) return toast("This plan was imported as outlines. Make it editable first: Edit the AutoCAD background", 6000); if(E.tb === "cad") dwCadSwitch(); dwSetMode("pdfit"); };
function dwPdSnap(w, plan){
  const E = _dwE; try{ if(plan){ const s = dwCadSnapP(w, 14, null); if(s && s.k !== "Nea") return s.p; } else { const s = dwASnap(w, {px:14, bg:false}); if(s) return s.p; const r = 16 / E.s, it = (E.d.items || []).map(i => [Math.hypot(i.x - w[0], i.y - w[1]), i]).sort((a, b) => a[0] - b[0])[0]; if(it && it[0] < r) return [it[1].x, it[1].y]; } }catch(e){} return w;
}
function dwPdTap(w){
  const E = _dwE, n = E.tmp && E.tmp.kind === "pdfit" ? E.tmp.pts.length : 0; if(n >= 8) return; dwAddTmpPoint("pdfit", dwPdSnap(w, n % 4 === 0), true);
}
function dwPdHint(){
  const E = _dwE, T = E.tmp && E.tmp.kind === "pdfit" ? E.tmp : null, n = T ? T.pts.length / 2 : 0, btn = (t, f, c) => `<button type="button"${c ? ` class="${c}"` : ""} onclick="${f}">${t}</button>`;
  dwEdHint(`<span>${["<b>1.</b> Tap a corner on the <b>plan</b>", "<b>2.</b> Tap where that corner belongs on what you drew", "Move it so? Or tap a second corner on the plan, far from the first, to turn it too", "Tap where the second corner belongs", "Move and turn it so?"][n]}</span>${n === 2 || n === 4 ? btn("Move it", "dwPdFitGo()", "pri") : ""}${n ? btn("Back", "dwPdFitBack()") : ""}${btn("Cancel", "dwSetMode('select')")}`);
}
window.dwPdFitBack = function(){ const E = _dwE; if(!E || !E.tmp || E.tmp.kind !== "pdfit") return; E.tmp.pts.splice(-2, 2); if(!E.tmp.pts.length) E.tmp = null; dwEdRenderTmp(); dwEdModeHint(); };
function dwPdTmpSVG(T, o, px){
  const p = T.pts, c = ["#1565C0", "#C62828"], N = _dwN, out = []; for(let i = 0; i < p.length; i += 2){ const x = N(p[i] - o[0]), y = N(p[i + 1] - o[1]), to = (i / 2) % 2; if(to) out.push(`<path d="M${N(p[i - 2] - o[0])} ${N(p[i - 1] - o[1])}L${x} ${y}" fill="none" stroke="${c[1]}" stroke-width="2" stroke-dasharray="7 5" vector-effect="non-scaling-stroke"/>`); out.push(`<circle cx="${x}" cy="${y}" r="${N(6 * px)}" fill="${to ? c[1] : "#FFFFFF"}" stroke="${c[to]}" stroke-width="2.5" vector-effect="non-scaling-stroke"/>`); } return out.join("");
}
// The move the points ask for: [a, b, c, d, e, f] as the CAD tools take it. The size changes only when the two distances differ by more than a hair.
function dwPdMatrix(p, upm){
  if(p.length < 8) return _dwCMT(p[2] - p[0], p[3] - p[1]); const ax = p[4] - p[0], ay = p[5] - p[1], bx = p[6] - p[2], by = p[7] - p[3], A = Math.hypot(ax, ay), B = Math.hypot(bx, by); if(!(A > 0 && B > 0)) return null;
  let s = B / A; if(Math.abs(s - 1) < 0.004) s = 1; let t = Math.atan2(by, bx) - Math.atan2(ay, ax); const q = Math.round(t / (Math.PI / 2)) * Math.PI / 2; if(Math.abs(t - q) < 0.0035) t = q; const c = s * Math.cos(t), n = s * Math.sin(t); return [c, n, -n, c, p[2] - c * p[0] + n * p[1], p[3] - n * p[0] - c * p[1]];
}
window.dwPdFitGo = async function(){
  const E = _dwE, T = E && E.tmp; if(!T || T.kind !== "pdfit" || T.pts.length < 4 || E.pdBusy || !E.bg) return; let M = dwPdMatrix(T.pts.length >= 8 ? T.pts : T.pts.slice(0, 4)); if(!M) return toast("The two corners are in one place"); const s = Math.hypot(M[0], M[1]);
  if(Math.abs(s - 1) > 0.004){ const ok = await uiChoose(`The two distances differ: the plan would become ${dwRound(100 * s, 1)}% of its size. What you drew keeps its size.`, [{v:"s", label:"Move it and change its size", primary:true}, {v:"n", label:"Move it, keep its size"}, {v:"", label:"Back"}], {title:"Another size"}); if(!ok || _dwE !== E || E.tmp !== T) return; if(ok === "n"){ const p = T.pts; M = dwPdMatrix(p.slice(0, 6).concat([p[2] + (p[6] - p[2]) / s, p[3] + (p[7] - p[3]) / s])); } }
  E.pdBusy = true; dwEdHint("<span>Moving the plan\u2026</span>"); await new Promise(r => setTimeout(r, 30));
  try{ if(E.bg.kind === "img") await _dwPdMovePic(E, M); else await _dwPdMoveLines(E, M); }
  catch(e){ if(_dwE === E){ toast("The plan was not moved: " + ((e && e.message) || e), 6000); dwEdModeHint(); } } finally { E.pdBusy = false; }
};
const _dwPdAt = M => (x, y) => [M[0] * x + M[2] * y + M[4], M[1] * x + M[3] * y + M[5]];
// The place of the page after a move; turned, it is no longer the page as it was printed.
function _dwPdMoved(bg, M){ if(!bg.pdf || !bg.pdf.k) return; if(Math.abs(M[1]) > 1e-9){ delete bg.pdf; return; } const p = _dwPdAt(M)(bg.pdf.x, bg.pdf.y); bg.pdf = Object.assign({}, bg.pdf, {k:bg.pdf.k * M[0], x:p[0], y:p[1]}); }
async function _dwPdMoveLines(E, M){
  const z = Math.hypot(M[0], M[1]), base = E.bg.cad.base, m = dwCadBake(base, E.d.cad), P = _dwPdAt(M), e = base.ext, C = [P(e.minX, e.minY), P(e.maxX, e.minY), P(e.maxX, e.maxY), P(e.minX, e.maxY)], ext = {minX:Math.min(...C.map(p => p[0])), minY:Math.min(...C.map(p => p[1])), maxX:Math.max(...C.map(p => p[0])), maxY:Math.max(...C.map(p => p[1]))}; let left = 0;
  m.ents = m.ents.map(q => { const n = dwCadXform(q, M); if(!n) left++; return n || q; }); if(z !== 1 && m.pl > 0) m.pl *= z; if(z !== 1) Object.keys(m.ltypes).forEach(k => { const l = m.ltypes[k]; if(l && l.p) m.ltypes[k] = Object.assign({}, l, {p:l.p.map(v => v * z)}); });
  const org = [ext.minX, ext.minY], enc = dwCadEncode(m, null, org, ext), put = await _dwCPutModel(enc, E.id, t => dwEdHint(`<span>${_dwEsc(t)}</span>`)); if(put.tooBig) throw new Error("it is too large"); if(_dwE !== E) return;
  const hd = E.d.cad && E.d.cad.hd, bg = Object.assign({}, E.d.bg, {fid:put.f.fid, parts:put.f.parts, enc:put.f.enc, bytes:put.f.bytes, ext:enc.ext, n:enc.E.length, layers:enc.L.map(l => ({n:l[0], c:l[1]})), at:dwNow(), by:dwMe()}); _dwPdMoved(bg, M); let cad = null; if(hd && hd.length){ const q = {}; cad = dwCadOf(q); cad.hd = hd; dwCadTouch(cad); }
  E.tmp = null; dwSetMode("select"); dwEdApplyBg(E.id, bg, {org, upm:dwUpm(E.d), units:E.d.units, cad}); saveToast(`The plan was moved \u2713${left ? ` \u2014 ${left} objects could not be moved` : ""}`);
}
async function _dwPdMovePic(E, M){
  const b = E.d.bg, q = b.px || {k:1, x:0, y:0}, w = b.w, h = b.h, z = Math.hypot(M[0], M[1]), t = Math.atan2(M[1], M[0]), c = _dwPdAt(M)(q.x + w * q.k / 2, q.y - h * q.k / 2), bg = Object.assign({}, b, {at:dwNow(), by:dwMe()}), put = (w2, h2, k) => { bg.px = {k, x:c[0] - w2 * k / 2, y:c[1] + h2 * k / 2}; bg.ext = {minX:bg.px.x, minY:bg.px.y - h2 * k, maxX:bg.px.x + w2 * k, maxY:bg.px.y}; };
  if(Math.abs(t) < 0.0004) put(w, h, q.k * z);
  else { // turned: the picture is drawn again on a sheet that holds it whole
    const im = await dwPdImg(E.bg.url), W = Math.abs(w * Math.cos(t)) + Math.abs(h * Math.sin(t)), D = Math.abs(w * Math.sin(t)) + Math.abs(h * Math.cos(t)), f = Math.min(1, 4096 / Math.max(W, D), Math.sqrt(16.7e6 / (W * D))), cv = document.createElement("canvas"); cv.width = Math.round(W * f); cv.height = Math.round(D * f); const x = cv.getContext("2d"); x.fillStyle = "#FFFFFF"; x.fillRect(0, 0, cv.width, cv.height); x.translate(cv.width / 2, cv.height / 2); x.rotate(-t); x.scale(f, f); x.drawImage(im, -w / 2, -h / 2, w, h);
    const url = cv.toDataURL("image/jpeg", 0.85), F = await dwFilePut(url, {did:E.id, kind:"bg", enc:"url", onProgress:(a, n) => dwEdHint(`<span>${n > 1 ? `Saving part ${a} of ${n}\u2026` : "Saving\u2026"}</span>`)}); if(_dwE !== E) return; Object.assign(bg, {fid:F.fid, parts:F.parts, enc:"url", bytes:F.bytes, w:cv.width, h:cv.height}); delete bg.sk; put(cv.width, cv.height, q.k * z / f);
    _dwBgCache.set(F.fid, dwBgImg(bg, url));
  }
  _dwPdMoved(bg, M); if(bg.fid === b.fid) _dwBgCache.set(b.fid, dwBgImg(bg, E.bg.url)); E.tmp = null; dwSetMode("select"); dwEdApplyBg(E.id, bg, {org:E.d.org, upm:dwUpm(E.d), units:E.d.units}); saveToast("The plan was moved \u2713");
}
Object.assign(window, {dwPdOpen, dwPdDraw, dwPdHost, dwPdOwn, dwPdSame, dwPdScale, dwPdPlace, dwPdPicture, dwPdTraced, dwPdTrBg, dwPdUnder, dwPdNext, dwPdTap, dwPdHint, dwPdTmpSVG, dwPdMatrix, dwPdRough, dwPdFloors, dwPdLines, dwPdRead, dwPdGo});

