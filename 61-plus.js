// Girêk — v341 · four things that belong to the whole app
// ═══════════════════════════════════════════════════════════════════════════
//  1 · PHOTOS APART FROM THE ENTRY   the Daily Log keeps a small picture; the
//      full one is a document of its own, read when someone opens it
//  2 · COLOURS THAT FOLLOW THE SUN   Outdoor by day, Sand at sunset, Dark at night
//  3 · WHERE I AM                    the Dashboard opens on the site around you
//  4 · A PROJECT'S OWN IDENTITY      colour and logo on cards, lists and reports
//
//  Loaded at startup, after 27-drawings.js. Every hook in the older modules is
//  guarded (typeof …), so the app still runs if this file is missing.
// ═══════════════════════════════════════════════════════════════════════════

// ═══════════════════════════════════════════════════════════════════════════
//  1 · PHOTOS APART FROM THE ENTRY
// ═══════════════════════════════════════════════════════════════════════════
// Until v340 the pictures of a Daily Log entry were written inside the entry
// itself: up to 0.6 MB each, read by every phone with the list, whether anyone
// looked at them or not, and three large ones could pass Firestore's 1 MB
// limit for one record.
// Now the entry keeps {data: small picture, pid, sizeKB, addedAt}. The full
// picture is a document "ph_<pid>" in reportAssets (staff write, signed-in
// users read since rules v66, so no new rules), read only when it is opened
// and then kept by the phone's own Firestore copy for offline use.
// `data` is still a picture everywhere it was one, so every older screen, and a
// phone still on an older version, keeps showing something.
// An entry saved before v341 keeps its full pictures inside; opening them is
// unchanged, offline too. Admin can move them out (Settings, Photo storage).
const PH_COL = "reportAssets", PH_THUMB = 320, PH_THUMB_Q = 0.56, PH_MIN = 60 * 1024;
function phIsPic(s){ return typeof s === "string" && /^data:image\/(jpeg|jpg|png|webp|gif|avif|bmp|heic);base64,[A-Za-z0-9+/=]+$/i.test(s); }
function phSrc(img){ const s = img && (img.data || (typeof img === "string" ? img : "")); return phIsPic(s) || /^(https:|blob:)/.test(s || "") ? s : ""; }
function phNewId(){ return Date.now().toString(36) + Math.random().toString(36).slice(2, 10); }
// The pictures of an entry whose full copy is a document of its own
function phPidsOf(rec){ return ((rec && rec.resolutionImages) || []).map(i => i && i.pid).filter(Boolean); }

// ── the phone's own copy, until the server has the picture ──
let _phDbP = null;
function _phDb(){
  if(!_phDbP) _phDbP = new Promise((res, rej) => {
    let r; try{ r = indexedDB.open("girek-photos", 1); }catch(e){ return rej(e); }
    r.onupgradeneeded = () => { r.result.createObjectStore("p", {keyPath:"id"}); };
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error || new Error("no storage"));
  }).catch(e => { _phDbP = null; throw e; });
  return _phDbP;
}
function _phIdb(mode, fn){
  return _phDb().then(db => new Promise((res, rej) => {
    const t = db.transaction("p", mode), rq = fn(t.objectStore("p"));
    t.oncomplete = () => res(rq && rq.result); t.onerror = t.onabort = () => rej(t.error || new Error("storage"));
  }));
}
const phLocalPut = row => _phIdb("readwrite", s => s.put(row));
const phLocalGet = id => _phIdb("readonly", s => s.get(id)).catch(() => null);
const phLocalDel = id => _phIdb("readwrite", s => s.delete(id)).catch(() => {});
const phLocalAll = () => _phIdb("readonly", s => s.getAll()).catch(() => []);

function _phLoadImg(src){ return new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error("picture")); i.src = src; }); }
async function phThumb(data, max, q){
  const im = await _phLoadImg(data), W = im.naturalWidth || im.width, H = im.naturalHeight || im.height;
  if(!W || !H) throw new Error("picture");
  const k = Math.min(1, (max || PH_THUMB) / Math.max(W, H));
  const c = document.createElement("canvas"); c.width = Math.max(1, Math.round(W * k)); c.height = Math.max(1, Math.round(H * k));
  const g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height);
  g.imageSmoothingQuality = "high"; g.drawImage(im, 0, 0, c.width, c.height);
  return c.toDataURL("image/jpeg", q || PH_THUMB_Q);
}
// Write one full picture. Resolves true when the phone holds it safely and the
// write is on its way (or done), false when it was refused at once.
async function phPut(pid, data, meta){
  const row = Object.assign({type:"photo", col:"daily", data, by:(state.profile && state.profile.uid) || "", at:new Date().toISOString()}, meta || {});
  let kept = false;
  try{ await phLocalPut({id:pid, row, at:Date.now()}); kept = true; }catch(e){}
  try{
    const {db, doc, setDoc} = window.__fb, w = setDoc(doc(db, PH_COL, "ph_" + pid), row);
    w.then(() => phLocalDel(pid), () => {});         // the server has it: the extra copy goes
    const how = await _ackWrite(w);
    // Not confirmed yet and nowhere to keep the extra copy: better inside the entry
    return how === "synced" || kept;
  }catch(e){ phLocalDel(pid); return false; }
}
// Take the full pictures out of a list of images, in place. Two images with
// the same content (one photo on several people's entries) become one document.
async function phSplitList(lists, seen, o){
  const done = seen || new Map(), opt = o || {};
  const all = []; (lists || []).forEach(L => (L || []).forEach(im => { if(im && !im.pid && phIsPic(im.data) && im.data.length > PH_MIN) all.push(im); }));
  const by = new Map(); all.forEach(im => { if(!by.has(im.data)) by.set(im.data, []); by.get(im.data).push(im); });
  let moved = 0;
  await Promise.all([...by].map(async ([data, ims]) => {
    let r = done.get(data);
    if(!r){
      try{
        const small = await phThumb(data);
        if(small.length > data.length * 0.7) return;                   // nothing to gain
        const pid = phNewId();
        if(!(await (opt.put || phPut)(pid, data, opt.meta))) return;     // refused: the entry keeps the full picture
        r = {pid, small}; done.set(data, r);
      }catch(e){ return; }
    }
    ims.forEach(im => { if(!im.sizeKB) im.sizeKB = base64SizeKB(data); im.data = r.small; im.pid = r.pid; moved++; });
  }));
  return moved;
}
// Before a Daily Log form is written: every resolution on it (one per project,
// or per code). Never stops a save: what cannot be moved stays inside the entry.
async function phSplitForm(f){
  if(!f) return 0;
  try{
    // the open resolution's pictures and its stashed copy are separate objects
    // the form's own list is copied: it may still be the saved record's list
    if(Array.isArray(f.resolutionImages)) f.resolutionImages = f.resolutionImages.map(i => i && typeof i === "object" ? {...i} : i);
    const lists = [f.resolutionImages];
    if(f.projRes) Object.keys(f.projRes).forEach(k => { const r = f.projRes[k]; if(r && Array.isArray(r.resolutionImages)) lists.push(r.resolutionImages); });
    return await phSplitList(lists);
  }catch(e){ console.warn("photos stay in the entry:", e); return 0; }
}
// The full picture: from the phone's copy, else the entry's document.
const _phMem = new Map();
async function phFull(img){
  if(!img) return "";
  if(!img.pid) return phSrc(img);
  if(_phMem.has(img.pid)) return _phMem.get(img.pid);
  const keep = d => { _phMem.set(img.pid, d); while(_phMem.size > 12) _phMem.delete(_phMem.keys().next().value); return d; };
  const L = await phLocalGet(img.pid);
  if(L && L.row && phIsPic(L.row.data)) return keep(L.row.data);
  const {db, doc, getDoc, getDocFromCache} = window.__fb, ref = doc(db, PH_COL, "ph_" + img.pid);
  if(isOffline() && getDocFromCache){ const s = await getDocFromCache(ref); return s.exists() && phIsPic(s.data().data) ? keep(s.data().data) : ""; }
  const s = await getDoc(ref);
  return s.exists() && phIsPic(s.data().data) ? keep(s.data().data) : "";
}
// Pictures still waiting for the server (closed too early, or refused later)
let _phFlushing = false;
async function phFlush(){
  if(_phFlushing || isOffline() || !state.profile || !window.__fb || !window.__fb.db) return;
  _phFlushing = true;
  try{
    const {db, doc, setDoc} = window.__fb;
    for(const r of await phLocalAll()){
      if(!r || !r.row || Date.now() - (r.at || 0) < 60000) continue;      // its own write is still on the way
      try{ await Promise.race([setDoc(doc(db, PH_COL, "ph_" + r.id), r.row), new Promise((_, n) => setTimeout(() => n(new Error("slow")), 20000))]); await phLocalDel(r.id); }
      catch(e){ break; }
    }
  }catch(e){} finally{ _phFlushing = false; }
}
try{ window.addEventListener("online", () => setTimeout(phFlush, 4000)); setTimeout(phFlush, 45000); }catch(e){}

// ── removing: a full picture goes when nothing uses it any more ──
// (an entry, or a copy of one in the Recycle Bin, may still need it)
async function phDrop(pids, skipIds){
  const want = [...new Set((pids || []).filter(Boolean))];
  if(!want.length || !isAdmin()) return 0;
  if(typeof winAllLoaded === "function" && !winAllLoaded()) return 0;      // older entries unknown yet: leave it
  const skip = new Set(skipIds || []), used = new Set();
  (state.daily || []).forEach(r => { if(!skip.has(r.id)) phPidsOf(r).forEach(p => used.add(p)); });
  (state.trash || []).forEach(t => { if(t.origCol === "daily" && !skip.has(t.id)) phPidsOf(t.data).forEach(p => used.add(p)); });
  const go = want.filter(p => !used.has(p));
  const {db, doc, deleteDoc} = window.__fb;
  for(const p of go){ try{ _phMem.delete(p); phLocalDel(p); await _ackWrite(deleteDoc(doc(db, PH_COL, "ph_" + p))); }catch(e){} }
  return go.length;
}
// After an edit: the pictures the entry had and has no more
function phAfterEdit(prev, recs){
  const had = phPidsOf(prev); if(!had.length) return;
  const has = new Set(); (recs || []).forEach(r => phPidsOf(r).forEach(p => has.add(p)));
  const gone = had.filter(p => !has.has(p));
  if(gone.length) phDrop(gone, [prev.id]);
}
// A deleted entry purged from the Recycle Bin takes its pictures with it
if(typeof dwAfterPurge === "function"){
  const _dwAfterPurge341 = dwAfterPurge;
  dwAfterPurge = async function(t){
    const r = await _dwAfterPurge341(t);
    try{ if(t && t.origCol === "daily") await phDrop(phPidsOf(t.data), [t.id]); }catch(e){}
    return r;
  };
  window.dwAfterPurge = dwAfterPurge;
}

// ── the viewer ──
let _phV = null;
function phClose(){
  if(!_phV) return;
  const V = _phV; _phV = null;
  document.removeEventListener("keydown", V.key, true);
  V.el.remove();
  if(V.back && V.back.focus) try{ V.back.focus(); }catch(e){}
}
function phOpen(imgs, i, o){
  const all = (imgs || []).map(x => typeof x === "string" ? {data:x} : x), list = all.filter(x => phSrc(x) || (x && x.get));     // v343: or one that is fetched when it is opened
  i = Math.max(0, list.indexOf(all[Number(i) || 0]));               // v347: the photo that was tapped, also when an unreadable one before it is left out
  if(!list.length) return toast("This photo could not be read");
  phClose();
  const el = document.createElement("div");
  el.className = "phv"; el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true"); el.setAttribute("aria-label", "Photo");
  el.innerHTML = `<div class="phv-top"><div class="phv-t"><b></b><span></span></div>
      <button type="button" class="phv-b" data-a="save" aria-label="Save the photo">\u2B07</button>
      <button type="button" class="phv-b" data-a="share" aria-label="Share the photo">\u2197</button>
      <button type="button" class="phv-b" data-a="close" aria-label="Close">\u2715</button></div>
    <div class="phv-mid"><img alt=""></div><div class="phv-cap" hidden></div>
    <div class="phv-bot"><button type="button" class="phv-b" data-a="prev" aria-label="Previous photo">\u2039</button><span class="phv-n"></span>
      <button type="button" class="phv-b" data-a="next" aria-label="Next photo">\u203A</button></div>`;
  document.body.appendChild(el);
  const V = _phV = {el, list, i:Math.max(0, Math.min(list.length - 1, Number(i) || 0)), o:o || {}, src:"", full:false, back:document.activeElement};
  V.key = e => {
    if(_phV !== V) return;
    if(e.key === "Escape"){ e.preventDefault(); e.stopPropagation(); phClose(); }
    else if(e.key === "ArrowRight") _phGo(1); else if(e.key === "ArrowLeft") _phGo(-1);
  };
  document.addEventListener("keydown", V.key, true);
  el.addEventListener("click", e => {
    const b = e.target.closest("[data-a]"), a = b && b.getAttribute("data-a");
    if(a === "close") phClose(); else if(a === "prev") _phGo(-1); else if(a === "next") _phGo(1);
    else if(a === "save") _phSave(); else if(a === "share") _phShare();
    else if(e.target.tagName === "IMG") e.target.classList.toggle("big");
    else if(e.target.classList.contains("phv-mid")) phClose();
  });
  // a swipe left or right turns the page (not while the picture is enlarged)
  const mid = el.querySelector(".phv-mid"); let x0 = null;
  mid.addEventListener("touchstart", e => { x0 = e.touches.length === 1 && !mid.querySelector("img.big") ? e.touches[0].clientX : null; }, {passive:true});
  mid.addEventListener("touchend", e => { if(x0 == null) return; const dx = e.changedTouches[0].clientX - x0; x0 = null; if(Math.abs(dx) > 50) _phGo(dx < 0 ? 1 : -1); }, {passive:true});
  const cl = el.querySelector('[data-a="close"]'); if(cl) cl.focus();
  _phPaint();
}
function _phGo(d){ const V = _phV; if(!V || V.list.length < 2) return; V.i = (V.i + d + V.list.length) % V.list.length; _phPaint(); }
async function _phPaint(){
  const V = _phV; if(!V) return;
  const im = V.list[V.i], q = s => V.el.querySelector(s), pic = q(".phv-mid img"), n = V.i, C = im.cap && typeof im.cap === "object" ? im.cap : V.o, out = im.pid || im.get;    // v343: photos of several records, each with its own words
  pic.className = ""; V.src = phSrc(im); V.full = !out; if(V.src) pic.src = V.src; else pic.removeAttribute("src");
  pic.alt = `Photo ${n + 1} of ${V.list.length}`;
  q(".phv-t b").textContent = C.title || "Photo";
  const cm = phCap(im), ce = q(".phv-cap"); ce.hidden = !cm; ce.textContent = cm; ce.dir = textIsRtl(cm) ? "rtl" : "ltr";    // v348: what was written under it
  q(".phv-n").textContent = V.list.length > 1 ? `${n + 1} / ${V.list.length}` : "";
  V.el.classList.toggle("one", V.list.length < 2);
  const say = t => { q(".phv-t span").textContent = t; };
  const kb = im.sizeKB ? `${im.sizeKB} KB` : "";
  if(!out){ say([C.sub, kb].filter(Boolean).join(" \u00B7 ")); return; }
  say("Loading the full photo\u2026"); pic.classList.add("wait");
  let full = "";
  try{ full = im.get ? await im.get() : await phFull(im); }catch(e){}
  if(_phV !== V || V.i !== n) return;
  pic.classList.remove("wait");
  if(full){ pic.src = V.src = full; V.full = true; say([C.sub, kb].filter(Boolean).join(" \u00B7 ")); }
  else if(!V.src) say(isOffline() ? "This phone has not opened this photo yet; it opens when you are online" : "This photo could not be read");
  else say(isOffline() ? "Small copy \u2014 this phone has not opened the full photo yet; it opens when you are online" : "Small copy \u2014 the full photo is not on the server");
}
function _phName(){ const V = _phV; return String(((typeof V.list[V.i].cap === "object" && V.list[V.i].cap || V.o).file || "girek-photo") + (V.list.length > 1 ? "-" + (V.i + 1) : "")).replace(/[^\w.\-]+/g, "_").slice(0, 80) + ".jpg"; }
function _phBlob(src){ const m = /^data:([^;,]+);base64,(.*)$/.exec(src || ""); if(!m) return null; const b = atob(m[2]), u = new Uint8Array(b.length); for(let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return new Blob([u], {type:m[1]}); }
function _phSave(){
  const V = _phV; if(!V) return; const b = _phBlob(V.src); if(!b) return toast("This photo could not be saved");
  const a = document.createElement("a"), u = URL.createObjectURL(b); a.href = u; a.download = _phName();
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 8000);
}
async function _phShare(){
  const V = _phV; if(!V) return; const b = _phBlob(V.src); if(!b) return;
  try{
    const f = new File([b], _phName(), {type:b.type});
    if(navigator.canShare && navigator.canShare({files:[f]})) return await navigator.share({files:[f]});
  }catch(e){ if(e && e.name === "AbortError") return; }
  _phSave();
}
// The pictures of a saved Daily Log entry
function phOpenDaily(id, i){
  const r = (state.daily || []).find(x => x.id === id); if(!r) return toast("Record not found");
  phOpen(r.resolutionImages || [], i, {title:[r.project, r.site || r.area].filter(Boolean).join(" \u00B7 ") || "Daily Log", sub:[r.employee, fmtDate(r.date)].filter(Boolean).join(" \u00B7 "),
    file:["girek", r.project, r.date].filter(Boolean).join("-")});
}
function phOpenForm(i){ const f = window.dailyForm; if(f) phOpen(f.resolutionImages || [], i, {title:"Resolution photo", sub:f.project || ""}); }

// ── Photo storage (Settings, admin): move the pictures of older entries out ──
function phInside(){
  let n = 0, pics = 0, bytes = 0; const list = [];
  (state.daily || []).forEach(r => {
    const im = (r.resolutionImages || []).filter(x => x && !x.pid && phIsPic(x.data) && x.data.length > PH_MIN);
    if(im.length){ n++; pics += im.length; im.forEach(x => { bytes += x.data.length; }); list.push(r); }
  });
  return {n, pics, bytes, list};
}
function phStorageHTML(){
  if(!isAdmin()) return "";
  const S = phInside(), out = (state.daily || []).reduce((a, r) => a + phPidsOf(r).length, 0), mb = b => (b / 1048576).toFixed(b > 10485760 ? 0 : 1) + " MB";
  const wait = typeof winAllLoaded === "function" && !winAllLoaded();
  return `<div class="card" id="phStoreCard" style="border-left:4px solid var(--brand-acc,#C9A84C)">
    <div class="sec-hdr">\u{1F4F7} Photo storage</div>
    <p style="font-size:12px;color:var(--muted);margin:6px 0 10px;line-height:1.65">New photos are kept apart from the entry: the list carries a small picture and the full one opens on a tap, so every phone loads the Daily Log faster. ${out ? `<b>${out}</b> photo${out === 1 ? " is" : "s are"} kept this way.` : ""}</p>
    ${wait ? `<div style="font-size:12px;color:var(--muted)">Older records are still loading\u2026</div>`
      : S.n ? `<div style="font-size:12px;line-height:1.65;margin-bottom:10px"><b>${S.n}</b> older entr${S.n === 1 ? "y holds" : "ies hold"} <b>${S.pics}</b> full photo${S.pics === 1 ? "" : "s"} inside, about <b>${mb(S.bytes)}</b> that every phone downloads with the list.</div>
        <button type="button" class="btn btn-sm btn-primary" onclick="phMoveOld()">Move them out</button>
        <div style="font-size:11px;color:var(--muted);margin-top:8px;line-height:1.6">Nothing is lost and nothing gets smaller: the full photos move to their own place. Afterwards a phone with no connection shows the small picture, unless it has opened the full one before.</div>`
      : `<div style="font-size:12px;color:var(--ok);font-weight:700">\u2713 No entry carries full photos inside.</div>`}
  </div>`;
}
async function phMoveOld(){
  if(!isAdmin()) return toast("Admin only");
  if(isOffline()) return toast("Connect to the internet first \u2014 the photos are moved on the server");
  const S = phInside(); if(!S.n) return toast("Nothing to move");
  // Each photo and each entry is one write; the free plan allows 20,000 a day
  const MAX = 1500, part = S.list.slice(0, MAX);
  if(!await uiConfirm(`Move the photos of ${part.length} entr${part.length === 1 ? "y" : "ies"} out of the list?\n\nThe full photos stay on the server in their own place and open with a tap. Take a backup first if you have not taken one lately. Keep the app open until it finishes; if it stops, run it again and it continues.${S.list.length > MAX ? `\n\n${S.list.length - MAX} more stay for the next run (the free plan's daily limit).` : ""}`, {okText:"Move the photos", danger:false, title:"Photo storage"})) return;
  const {db, doc, setDoc, updateDoc} = window.__fb, seen = new Map();
  const sure = p => Promise.race([p, new Promise((_, n) => setTimeout(() => n(new Error("no answer from the server")), 45000))]);
  // here the server must have the picture BEFORE the entry gives it up
  const put = async (pid, data) => { await sure(setDoc(doc(db, PH_COL, "ph_" + pid), {type:"photo", col:"daily", data, by:(state.profile && state.profile.uid) || "", at:new Date().toISOString()})); return true; };
  const r = await runBulk("photos-out", part, async rec => {
    const now = (state.daily || []).find(x => x.id === rec.id); if(!now) return;
    const list = (now.resolutionImages || []).map(x => x && typeof x === "object" ? {...x} : x);
    const want = list.filter(x => x && !x.pid && phIsPic(x.data) && x.data.length > PH_MIN).length;
    const n = await phSplitList([list], seen, {put});
    if(n < want && !n) throw new Error("photo not moved");
    if(n) await sure(updateDoc(doc(db, "daily", rec.id), {resolutionImages:list}));
  }, "Moving photos");
  if(!r) return;
  toast(`\u2713 ${r.done} entr${r.done === 1 ? "y" : "ies"} lighter` + (r.failed ? ` \u00B7 ${r.failed} not moved, run it again` : ""));
  render();
}

// ── Backup: the full pictures travel with the entries ──
function phBackupList(){
  const by = new Map();
  const add = r => (r && r.resolutionImages || []).forEach(i => { if(i && i.pid && !by.has(i.pid)) by.set(i.pid, Number(i.sizeKB) || 0); });
  (state.daily || []).forEach(add); (state.trash || []).forEach(t => { if(t.origCol === "daily") add(t.data); });
  return by;
}
async function phBackupRows(say){
  const ids = [...phBackupList().keys()], rows = []; let miss = 0;
  for(let i = 0; i < ids.length; i += 8){
    const got = await Promise.all(ids.slice(i, i + 8).map(p => phFull({pid:p}).catch(() => "")));
    got.forEach((data, k) => { if(data) rows.push({id:"ph_" + ids[i + k], type:"photo", col:"daily", data}); else miss++; });
    if(say && ids.length > 16) say(Math.min(i + 8, ids.length), ids.length);
  }
  _phMem.clear();
  return {rows, miss};
}
Object.assign(window, {phOpen, phClose, phOpenDaily, phOpenForm, phMoveOld, phStorageHTML, phSplitForm, phAfterEdit, phDrop, phPidsOf, phFull, phFlush, phBackupList, phBackupRows, phSrc, phThumb});

// ═══════════════════════════════════════════════════════════════════════════
//  2 · COLOURS THAT FOLLOW THE SUN
// ═══════════════════════════════════════════════════════════════════════════
// A fourth choice beside Light, Dark and Auto. While the sun is up the app is
// in Outdoor (white page, black text, firm edges); around sunset and sunrise it
// turns to the warm Sand surface; after dark it is Dark. The sun is worked out
// on the phone from the date, the clock and a position (the last GPS fix, else
// Erbil), so it needs no service and no signal. index.html holds the same sums
// for the first paint; the audit compares the two.
const SUN_DAY = 8, SUN_NIGHT = -4;            // degrees above the horizon
// Height above the horizon and direction (degrees clockwise from north), from
// the Astronomical Almanac's low-precision formulas: right to about 0.01°
// between 1950 and 2050. Refraction is added near the horizon.
function sunAt(when, lat, lng){
  const R = Math.PI / 180, n = (Number(when) / 864e5) - 10957.5;          // days since 2000-01-01 12:00 UTC
  const L = 280.46 + 0.9856474 * n, g = (357.528 + 0.9856003 * n) * R;
  const lam = (L + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * R, eps = (23.439 - 4e-7 * n) * R;
  const ra = Math.atan2(Math.cos(eps) * Math.sin(lam), Math.cos(lam)), dec = Math.asin(Math.sin(eps) * Math.sin(lam));
  const st = (6.697375 + 0.0657098242 * n + ((Number(when) / 36e5) % 24 + 24) % 24) * 15 + lng;
  const H = st * R - ra, la = lat * R;
  let alt = Math.asin(Math.sin(la) * Math.sin(dec) + Math.cos(la) * Math.cos(dec) * Math.cos(H)) / R;
  const az = (Math.atan2(-Math.sin(H), Math.tan(dec) * Math.cos(la) - Math.sin(la) * Math.cos(H)) / R + 360) % 360;
  if(alt > -1) alt += 1.02 / Math.tan((alt + 10.3 / (alt + 5.11)) * R) / 60;
  return {alt, az};
}
function sunPos(){
  try{ const p = JSON.parse(localStorage.getItem("girek-sunpos") || "null"); if(p && isFinite(p.lat) && isFinite(p.lng) && Math.abs(p.lat) <= 66) return {lat:+p.lat, lng:+p.lng, own:true}; }catch(e){}
  return {lat:36.191, lng:44.009, own:false};       // Erbil
}
// Kept to about 1 km: enough for the sun, and no record of where someone stood
function sunPosSet(lat, lng){
  if(!isFinite(lat) || !isFinite(lng)) return;
  try{ localStorage.setItem("girek-sunpos", JSON.stringify({lat:Math.round(lat * 100) / 100, lng:Math.round(lng * 100) / 100})); }catch(e){}
}
function sunPhaseOf(alt){ return alt >= SUN_DAY ? "day" : alt >= SUN_NIGHT ? "warm" : "night"; }
function sunPhaseNow(t){ const p = sunPos(); return sunPhaseOf(sunAt(t || Date.now(), p.lat, p.lng).alt); }
// Sunrise and sunset of the day holding `t`, by the phone's clock (null where the sun does not cross)
function sunTimes(t, lat, lng){
  const d = new Date(t || Date.now()); d.setHours(0, 0, 0, 0);
  const f = x => sunAt(x, lat, lng).alt + 0.27;      // the upper edge of the sun
  const out = {rise:null, set:null}; let a = d.getTime(), va = f(a);
  for(let i = 1; i <= 144; i++){
    const b = d.getTime() + i * 6e5, vb = f(b);
    if((va < 0) !== (vb < 0)){ let x = a, y = b; for(let k = 0; k < 12; k++){ const m = (x + y) / 2; if((f(m) < 0) === (va < 0)) x = m; else y = m; } out[va < 0 ? "rise" : "set"] = Math.round(y / 6e4) * 6e4; }
    a = b; va = vb;
  }
  return out;
}
const SUN_WORDS = {day:"day \u2014 Outdoor, for bright light", warm:"sunset colours \u2014 warm and softer", night:"night \u2014 Dark"};
function sunThemeNote(){
  const p = sunPos(), t = sunTimes(Date.now(), p.lat, p.lng), hm = x => x ? new Date(x).toLocaleTimeString("en-GB", {hour:"2-digit", minute:"2-digit"}) : "\u2014";
  return `Now: ${SUN_WORDS[sunPhaseNow()]}. Sunrise ${hm(t.rise)}, sunset ${hm(t.set)} ${p.own ? "at your last known position" : "in Erbil, until this phone has a position"}.`;
}
let _sunLast = "";
function sunTick(){
  try{
    if(typeof themePref !== "function" || themePref() !== "sun"){ _sunLast = ""; return; }
    const ph = sunPhaseNow(); if(ph === _sunLast) return;
    const first = !_sunLast; _sunLast = ph;
    applyThemePref(); applyDisplayPrefs();
    if(!first && typeof scheduleRender === "function") scheduleRender();
  }catch(e){}
}
Object.assign(window, {sunAt, sunPos, sunPosSet, sunPhaseOf, sunPhaseNow, sunTimes, sunThemeNote, sunTick});
sunTick();
try{ setInterval(sunTick, 60000); document.addEventListener("visibilitychange", () => { if(!document.hidden) sunTick(); }); }catch(e){}

// ═══════════════════════════════════════════════════════════════════════════
//  3 · WHERE I AM
// ═══════════════════════════════════════════════════════════════════════════
// Every site with a position (Projects, Sites) already has a circle around it
// for the check-in. When the phone is inside one, the Dashboard opens with that
// site: its open jobs, requests, drawings, devices and maintenance, and an
// entry form that already knows the place. The position is read on the phone,
// compared on the phone and not stored or sent. Nothing asks for permission by
// itself: the first time it is a button; once allowed, it looks when the app
// is opened or comes back.
const PL_OFF = "girek-place-off", PL_EVERY = 4 * 60 * 1000;
const _pl = {at:0, busy:false, here:null, near:null, ask:false, acc:0};
function plOff(){ try{ return localStorage.getItem(PL_OFF) === "1"; }catch(e){ return false; } }
function plSet(on){ try{ if(on) localStorage.removeItem(PL_OFF); else localStorage.setItem(PL_OFF, "1"); }catch(e){} _pl.here = _pl.near = null; _pl.at = 0; if(on) plLook(true); render(); }
function plReady(){ return !!(state.profile && typeof _dlFences === "function" && _plCan("Daily Log") && _dlFences().length); }   // v342: not for IT, who has no Daily Log: every button of the card led nowhere
// The site around a position. A weak fix may stand a little outside the circle:
// half its own error is allowed, up to 100 m.
function plFind(lat, lng, acc, fences){
  let best = null;
  (fences || _dlFences()).forEach(x => {
    const m = geoDistanceM(lat, lng, x.lat, x.lng), slack = Math.min(100, (Number(acc) || 0) / 2), inside = m <= x.radius + slack;
    const score = inside ? m / Math.max(1, x.radius) : 1e3 + m;
    if(!best || score < best.score) best = {project:x.project, area:x.area, site:x.site, lat:x.lat, lng:x.lng, m:Math.round(m), inside, score};
  });
  return best;
}
function _plPerm(){
  try{ return navigator.permissions.query({name:"geolocation"}).then(p => p.state, () => "prompt"); }catch(e){ return Promise.resolve("prompt"); }
}
async function plLook(force){
  if(_pl.busy || !plReady() || plOff() || !navigator.geolocation) return;
  if(!force && Date.now() - _pl.at < PL_EVERY) return;
  _pl.busy = true; const was = _pl.here ? _pl.here.project + "|" + _pl.here.area + "|" + _pl.here.site : "", wasAsk = _pl.ask;
  try{
    const st = await _plPerm();
    if(st !== "granted" && force !== "tap"){ _pl.ask = st === "prompt"; _pl.at = Date.now(); return; }
    _pl.ask = false;
    const g = await new Promise(res => navigator.geolocation.getCurrentPosition(
      p => res({lat:p.coords.latitude, lng:p.coords.longitude, acc:p.coords.accuracy}), e => res({err:e && e.code}),
      {enableHighAccuracy:true, timeout:15000, maximumAge:90000}));
    _pl.at = Date.now();
    if(g.err !== undefined){
      if(force === "tap") toast(g.err === 1 ? "Location is off for Gir\u00eak \u2014 allow it in the phone's settings" : "No position yet \u2014 try again in the open");
      return;
    }
    sunPosSet(g.lat, g.lng);
    const b = plFind(g.lat, g.lng, g.acc); _pl.acc = g.acc;
    _pl.here = b && b.inside ? b : null; _pl.near = b && !b.inside ? b : null;
    if(force === "tap" && !_pl.here) toast(b ? `No registered site here \u2014 the nearest is ${b.site} (${_dlDist(b.m)})` : "No registered site here");
  }finally{
    _pl.busy = false;
    const now = _pl.here ? _pl.here.project + "|" + _pl.here.area + "|" + _pl.here.site : "";
    if((now !== was || wasAsk !== _pl.ask) && state.tab === "Dashboard" && typeof scheduleRender === "function") scheduleRender();
  }
}
try{
  document.addEventListener("visibilitychange", () => { if(!document.hidden) setTimeout(() => plLook(false), 400); });
  setInterval(() => { if(!document.hidden && state.tab === "Dashboard") plLook(false); }, 60000);
}catch(e){}
// Everything the app knows about one site. Kept until the data or the place
// changes: the Dashboard is drawn often, and grouping the visits into jobs
// would each time push the whole company's groups out of their own memory.
let _plMemo = null;
function plGather(H){
  const k = [state.daily, state.clientRequests, state.drawings, state.devices, state.pmSchedules, state.tasks, H.project + "|" + H.area + "|" + H.site, today(), window._wiRev || 0], n = [state.daily, state.devices, state.drawings].map(x => (x || []).length).join();
  if(_plMemo && _plMemo.n === n && _plMemo.k.every((x, i) => x === k[i])) return _plMemo.g;
  const keep = typeof _wiCache !== "undefined" ? _wiCache : undefined, g = _plGather(H);
  if(keep !== undefined) _wiCache = keep;
  _plMemo = {k, n, g}; return g;
}
function _plGather(H){
  const same = (a, b) => String(a || "").trim() === String(b || "").trim();
  const at = r => { try{ return projectList(r).includes(H.project) && placeList(r, "site").some(s => same(s, H.site)) && (!placeList(r, "area").length || placeList(r, "area").some(a => same(a, H.area))); }catch(e){ return false; } };
  const rows = (state.daily || []).filter(at);
  let jobs = [];
  try{ jobs = buildWorkItems(rows).filter(w => !w.closed && !w.unclassified).slice(0, 4); }catch(e){}
  const dwOK = typeof dwCanView === "function" && dwCanView();
  // The site's own drawings first, then those of its area; a drawing with no place named belongs to the project
  const rank = d => !same(d.project, H.project) ? 0 : same(d.site, H.site) && (!d.area || same(d.area, H.area)) ? 3 : !d.site && same(d.area, H.area) ? 2 : !d.site && !d.area ? 1 : 0;
  const draws = !dwOK ? [] : (state.drawings || []).map(d => ({d, k:rank(d)})).filter(x => x.k).sort((a, b) => b.k - a.k || String(a.d.sheetNo || "").localeCompare(String(b.d.sheetNo || ""), undefined, {numeric:true})).map(x => x.d);
  const devs = (state.devices || []).filter(d => same(d.project, H.project) && same(d.site, H.site) && (!d.area || same(d.area, H.area)));
  const bad = devs.filter(d => /faulty|repair|inactive/i.test(String(d.status || "")));
  // v347: this very site. "Room 1" also took the requests of "Room 10", and those of a site of the same name in another area.
  const atSite = t => same(t, H.site) || String(t || "").split(/[,\u203a]/).some(x => same(x, H.site));
  const role = getUserRole(), seeReq = role !== "employee" && role !== "it";
  const reqs = !seeReq ? [] : (state.clientRequests || []).filter(r => same(r.project, H.project) && atSite(r.site) && (!r.area || same(r.area, H.area)) && !(typeof REQ_FINAL_RE !== "undefined" && REQ_FINAL_RE.test(String(r.status || ""))));
  let pm = [];
  try{ pm = (state.pmSchedules || []).filter(s => s.active !== false && same(s.project, H.project) && _pmScopeMatch(s, {project:s.project, area:H.area, site:H.site, deviceSerial:s.deviceSerial}))
    .map(s => ({s, n:pmDaysLeft(s)})).filter(x => x.n <= 14).sort((a, b) => a.n - b.n); }catch(e){}
  const last = rows.reduce((a, r) => !a || String(r.date || "") > String(a.date || "") ? r : a, null);
  return {rows, jobs, draws, devs, bad, reqs, pm, last};
}
function _plCan(tab){ try{ return getTabs().includes(tab); }catch(e){ return false; } }
function placeCardHTML(){
  if(!plReady() || plOff()) return "";
  if(!_pl.at && !_pl.busy) setTimeout(() => plLook(false), 300);
  const H = _pl.here;
  if(!H){
    if(!_pl.ask) return "";
    return `<div class="card pl-ask"><span class="pl-ic" aria-hidden="true">\u{1F4CD}</span><div><b>Open on the site you are at</b><span>Gir\u00eak can start with the jobs, drawings and devices around you. Your position stays on this phone.</span></div>
      <div class="pl-askb"><button type="button" class="btn btn-sm btn-primary" onclick="plLook('tap')">Use my location</button><button type="button" class="btn btn-sm btn-ghost" onclick="plSet(false)">Not now</button></div></div>`;
  }
  const G = plGather(H), I = typeof prjIdent === "function" ? prjIdent(H.project) : null;
  const row = (ic, t, m, go, c) => `<button type="button" class="pl-row" onclick="${go}"><span class="pl-ri" aria-hidden="true">${ic}</span><span class="pl-rt"><b>${escapeHtml(t)}</b>${m ? `<span${c ? ` style="color:${c}"` : ""}>${escapeHtml(m)}</span>` : ""}</span><span class="pl-go" aria-hidden="true">\u203A</span></button>`;
  const sec = (lb, n, body) => body ? `<div class="pl-sec"><div class="pl-sh">${lb}${n ? ` <i>${n}</i>` : ""}</div>${body}</div>` : "";
  const jobs = G.jobs.map((w, i) => row("\u{1F9F5}", w.title, `${w.status} \u00B7 ${w.visits} visit${w.visits === 1 ? "" : "s"} \u00B7 last ${fmtDate(w.lastDate)}`, `plJob(${i})`)).join("");
  const reqs = G.reqs.slice(0, 3).map(r => row("\u{1F4E8}", r.title || "Request", prettyStatus(r.status), "switchTab('Requests')")).join("");
  const pm = G.pm.slice(0, 3).map(x => row("\u{1F6E0}\uFE0F", x.s.title || "Maintenance", x.n < 0 ? `${-x.n} day${x.n === -1 ? "" : "s"} overdue` : x.n === 0 ? "due today" : `due in ${x.n} day${x.n === 1 ? "" : "s"}`,
    _plCan("Maintenance") ? "switchTab('Maintenance')" : "plStart()", x.n < 0 ? "var(--danger)" : "")).join("");
  const dws = G.draws.slice(0, 3).map(d => row("\u{1F4D0}", dwTitleOf(d), [d.sheetNo, d.lvl ? "Level " + d.lvl : "", d.rev ? "Rev " + d.rev : ""].filter(Boolean).join(" \u00B7 "), `dwOpen(${jsArg(d.id)})`)).join("")
    + (G.draws.length > 3 ? row("\u22EF", `All ${G.draws.length} drawings`, "", "plDrawings()") : "");
  const devs = G.devs.length ? row("\u{1F4DF}", `${G.devs.length} device${G.devs.length === 1 ? "" : "s"} here`, G.bad.length ? `${G.bad.length} not working: ${G.bad.slice(0, 3).map(d => d.deviceName || d.serialNumber || "device").join(", ")}` : "none marked faulty", "plDevices()", G.bad.length ? "var(--danger)" : "") : "";
  const nPh = typeof galCount === "function" ? galCount(H.project, H.site, _plTwinArea(H)) : 0;     // v343
  const pics = nPh ? row("\u{1F4F7}", `${nPh} photo${nPh === 1 ? "" : "s"} of this site`, nPh > 1 ? "by date, before and after" : "", "plPhotos()") : "";
  const any = jobs || reqs || pm || dws || devs || pics;
  return `<div class="card pl-card"${I ? ` style="--pc:${I.color}"` : ""}>
    <div class="pl-top">${I && I.logo ? `<img class="pl-logo" src="${I.logo}" alt="">` : `<span class="pl-ic" aria-hidden="true">\u{1F4CD}</span>`}
      <div class="pl-h"><span>You are at</span><b>${escapeHtml(H.site)}</b><em>${escapeHtml([H.project, H.area].filter(Boolean).join(" \u203A "))}</em></div>
      <button type="button" class="pl-x" onclick="plHide()" aria-label="Hide for now">\u2715</button></div>
    <button type="button" class="btn btn-primary pl-start" onclick="plStart()">\uFF0B Start an entry here</button>
    ${any ? `<div class="pl-body">${sec("Open jobs", G.jobs.length, jobs)}${sec("Requests", G.reqs.length, reqs)}${sec("Maintenance", G.pm.length, pm)}${sec("Drawings", G.draws.length, dws)}${sec("Devices", 0, devs)}${sec("Photos", 0, pics)}</div>`
      : `<div class="pl-none">Nothing is recorded for this site yet.</div>`}
    ${G.last ? `<div class="pl-last">Last visit ${fmtDate(G.last.date)}${getUserRole() !== "employee" && G.last.employee ? ` \u00B7 ${escapeHtml(G.last.employee)}` : ""}</div>` : ""}
  </div>`;
}
function plHide(){ _pl.here = null; _pl.at = Date.now() + 30 * 60 * 1000; render(); }       // half an hour, then it may look again
function plStart(){ const H = _pl.here; if(H) dailyStartFrom({place:{project:H.project, area:H.area, site:H.site}}); }
function plJob(i){
  const H = _pl.here; if(!H) return; const w = plGather(H).jobs[i]; if(!w) return;
  const last = w.entries[w.entries.length - 1];
  dailyStartFrom({entryId:last.id, threadId:String(w.key).indexOf("sig:") === 0 ? "" : w.key});
}
function plDrawings(){ const H = _pl.here; if(!H) return; window._dwF = Object.assign({q:"", project:"", sys:"", st:""}, window._dwF || {}, {project:H.project, q:"", sys:"", st:""}); switchTab("Drawings"); }
// v347: the area of this site when another area of the project has a site of the
// same name ("Server Room" in each tower), else "": the photos of both were one.
function _plTwinArea(H){
  const n = v => String(v || "").trim(), p = (state.projects || []).find(x => n(x.name) === n(H.project));
  return p && getProjectAreas(p).some(a => n(a.name) !== n(H.area) && (a.sites || []).some(s => n(s.name) === n(H.site))) ? H.area : "";
}
function plPhotos(){ const H = _pl.here; if(H) galOpen({project:H.project, area:_plTwinArea(H), site:H.site}); }
function plDevices(){
  const H = _pl.here; if(!H) return;
  if(_plCan("Assets")){ window.assetFilterProject = H.project; window.assetSearch = H.site; return switchTab("Assets"); }
  // no Assets screen for this person: the list itself, and a tap starts an entry on that device
  uiChoose("Tap a device to start an entry on it", plGather(H).devs.slice(0, 80).map(d => ({v:d.id, label:`${d.deviceName || d.model || "Device"} \u2014 ${[d.serialNumber, d.status || "Active"].filter(Boolean).join(" \u00B7 ")}`})), {title:`Devices at ${H.site}`})
    .then(id => { if(id) dailyStartFrom({deviceId:id}); });
}
Object.assign(window, {plLook, plSet, plOff, plFind, plHide, plStart, plJob, plDrawings, plDevices, plPhotos, placeCardHTML, plGather, _pl});

// ═══════════════════════════════════════════════════════════════════════════
//  4 · A PROJECT'S OWN IDENTITY
// ═══════════════════════════════════════════════════════════════════════════
// Two fields on the project: `color` and a small `logo`. They mark its name in
// lists and cards, and stand on a report or a drawing sheet that is about that
// project alone, beside the EJAF header, which stays as it is.
const PRJ_COLORS = ["#1565C0", "#00838F", "#2E7D32", "#7A8B00", "#B26A00", "#D84315", "#C2185B", "#7B1FA2", "#4527A0", "#5D4037", "#455A64", "#00796B"];
const PRJ_LOGO_MAX = 60 * 1024;
function prjHex(c){ const s = String(c || "").trim().toUpperCase(); return /^#[0-9A-F]{6}$/.test(s) ? s : ""; }
let _prjMemo = null;
function prjIdent(name){
  const src = state.projects || [];
  if(!_prjMemo || _prjMemo.src !== src){
    const m = new Map();
    src.forEach(p => { const c = prjHex(p.color), l = phIsPic(p.logo) ? p.logo : ""; if(c || l) m.set(String(p.name || "").trim(), {name:String(p.name || "").trim(), color:c || "#1B3A6B", own:!!c, logo:l, w:Number(p.logoW) || 100, h:Number(p.logoH) || 100}); });
    _prjMemo = {src, m};
  }
  return _prjMemo.m.get(String(name || "").trim()) || null;
}
// The mark before a project's name. Empty for a project with no identity, so
// nothing changes on screen until one is given.
function prjMark(name, px){
  const I = prjIdent(name); if(!I) return ""; const s = px || 14;
  return I.logo ? `<img class="prj-lg" src="${I.logo}" alt="" style="width:${s + 4}px;height:${s + 4}px">` : `<i class="prj-dot" style="background:${I.color}" aria-hidden="true"></i>`;
}
// The one project a list of records is about, or "" when there are several
function prjOnly(rows){
  let one = "";
  for(const r of rows || []){ const L = typeof projectList === "function" ? projectList(r) : [r.project]; if(L.length !== 1) return ""; const n = String(L[0] || "").trim(); if(!n || (one && n !== one)) return ""; one = n; }
  return one;
}
function prjFormHTML(){
  const f = window.projForm || {}, c = prjHex(f.color), used = {};
  (state.projects || []).forEach(p => { const h = prjHex(p.color); if(h && p.id !== f.id) used[h] = p.name; });
  return `<div class="field prj-id" style="grid-column:1/-1"><label>Identity <span style="font-size:var(--f-2xs);color:var(--muted)">(colour and logo on its cards, lists, reports and drawing sheets)</span></label>
    <div class="prj-sw" role="radiogroup" aria-label="Project colour">
      <button type="button" class="prj-c none${c ? "" : " on"}" role="radio" aria-checked="${!c}" onclick="prjSetColor('')" title="No colour" aria-label="No colour">\u2715</button>
      ${PRJ_COLORS.map(x => `<button type="button" class="prj-c${c === x ? " on" : ""}" role="radio" aria-checked="${c === x}" style="background:${x}" onclick="prjSetColor('${x}')" title="${used[x] ? "Used by " + escapeHtml(used[x]) : x}" aria-label="Colour ${x}${used[x] ? ", used by " + escapeHtml(used[x]) : ""}">${used[x] ? "<i></i>" : ""}</button>`).join("")}
      <label class="prj-c any${c && !PRJ_COLORS.includes(c) ? " on" : ""}" title="Any colour" ${c && !PRJ_COLORS.includes(c) ? `style="background:${c}"` : ""}>+<input type="color" value="${c || "#1565C0"}" onchange="prjSetColor(this.value)" aria-label="Any colour"></label></div>
    <div class="prj-lr">${phIsPic(f.logo) ? `<img src="${f.logo}" alt="Project logo"><button type="button" class="btn btn-sm btn-ghost" onclick="prjLogoDel()">Remove logo</button>` : ""}
      <label class="btn btn-sm btn-secondary" style="cursor:pointer">${phIsPic(f.logo) ? "Change logo" : "\u{1F5BC} Add a logo"}<input type="file" accept="image/*" style="display:none" onchange="prjLogoSet(this)"></label></div>
    ${Object.keys(used).length && used[c] ? `<div style="font-size:11px;color:var(--warn);margin-top:6px">This colour is also used by ${escapeHtml(used[c])}.</div>` : ""}</div>`;
}
function prjSetColor(c){ if(window.projForm){ window.projForm.color = prjHex(c); render(); } }
function prjLogoDel(){ if(window.projForm){ window.projForm.logo = ""; render(); } }
// The logo at 240 px: PNG keeps a transparent background when it is small
// enough, else JPEG on white. The empty edge around the artwork is cut off.
async function prjLogoSet(input){
  const f = input && input.files && input.files[0]; if(input) input.value = ""; if(!f) return;
  if(!/^image\//.test(f.type)) return toast("Choose a picture file");
  try{
    const url = URL.createObjectURL(f); let im;
    try{ im = await _phLoadImg(url); }finally{ setTimeout(() => URL.revokeObjectURL(url), 5000); }
    const W0 = im.naturalWidth || 300, H0 = im.naturalHeight || 300, k0 = Math.min(1, 900 / Math.max(W0, H0));
    const c = document.createElement("canvas"); c.width = Math.max(1, Math.round(W0 * k0)); c.height = Math.max(1, Math.round(H0 * k0));
    const g = c.getContext("2d", {willReadFrequently:true}); g.drawImage(im, 0, 0, c.width, c.height);
    const B = _prjTrim(g.getImageData(0, 0, c.width, c.height));
    const out = (max, png, q) => {
      const k = Math.min(1, max / Math.max(B.w, B.h)), o = document.createElement("canvas"); o.width = Math.max(1, Math.round(B.w * k)); o.height = Math.max(1, Math.round(B.h * k));
      const x = o.getContext("2d"); if(!png){ x.fillStyle = "#fff"; x.fillRect(0, 0, o.width, o.height); }
      x.imageSmoothingQuality = "high"; x.drawImage(c, B.x, B.y, B.w, B.h, 0, 0, o.width, o.height);
      window.projForm.logoW = o.width; window.projForm.logoH = o.height;
      return o.toDataURL(png ? "image/png" : "image/jpeg", q);
    };
    if(!window.projForm) return;
    let d = out(240, true); if(d.length > PRJ_LOGO_MAX) d = out(240, false, 0.86); if(d.length > PRJ_LOGO_MAX) d = out(180, false, 0.75);
    window.projForm.logo = d; render();
  }catch(e){ toast("This picture could not be opened"); }
}
function _prjTrim(I){
  const {data:D, width:W, height:H} = I, bg = [D[0], D[1], D[2], D[3]];
  const same = i => D[i + 3] < 12 && bg[3] < 12 || Math.abs(D[i] - bg[0]) + Math.abs(D[i + 1] - bg[1]) + Math.abs(D[i + 2] - bg[2]) + Math.abs(D[i + 3] - bg[3]) < 24;
  let x0 = W, y0 = H, x1 = -1, y1 = -1;
  for(let y = 0; y < H; y++) for(let x = 0; x < W; x++) if(!same((y * W + x) * 4)){ if(x < x0) x0 = x; if(x > x1) x1 = x; if(y < y0) y0 = y; if(y > y1) y1 = y; }
  if(x1 < x0 || y1 < y0) return {x:0, y:0, w:W, h:H};
  const p = Math.round(Math.max(x1 - x0, y1 - y0) * 0.03);
  x0 = Math.max(0, x0 - p); y0 = Math.max(0, y0 - p); x1 = Math.min(W - 1, x1 + p); y1 = Math.min(H - 1, y1 + p);
  return {x:x0, y:y0, w:x1 - x0 + 1, h:y1 - y0 + 1};
}
// A colour for every project that has none, the least used first
async function prjColorAll(){
  if(!isAdmin()) return toast("Admin only");
  const L = (state.projects || []).filter(p => !prjHex(p.color)); if(!L.length) return toast("Every project has a colour");
  if(!await uiConfirm(`Give ${L.length} project${L.length === 1 ? "" : "s"} a colour?\n\nEach gets the colour used least so far. You can change any of them in the project's own form.`, {okText:"Give colours", danger:false, title:"Project colours"})) return;
  const n = {}; PRJ_COLORS.forEach(c => { n[c] = 0; }); (state.projects || []).forEach(p => { const c = prjHex(p.color); if(c in n) n[c]++; });
  const jobs = L.map(p => { const c = PRJ_COLORS.reduce((a, b) => n[b] < n[a] ? b : a); n[c]++; return {p, c}; });
  const {db, doc, updateDoc} = window.__fb;
  const r = await runBulk("prj-colors", jobs, j => _ackWrite(updateDoc(doc(db, "projects", j.p.id), {color:j.c})), "Colours");
  if(r) toast(r.failed ? `\u26a0 ${r.failed} could not be saved` : `\u2713 ${r.done} project${r.done === 1 ? "" : "s"} coloured`);
}
// ── on a report about one project ──
// PDF: the logo on a white plate and the project's name under the header, and
// the divider in its colour. Word: a line of its own under the header.
function prjReportBar(name){
  const I = prjIdent(name); if(!I) return "";
  return `<div class="rpj" style="border-left-color:${I.color}">${I.logo ? `<span class="rpjl"><img src="${I.logo}" alt=""></span>` : ""}<span class="rpjt"><small>Project</small><b>${escapeHtml(I.name)}</b></span></div>`;
}
Object.assign(window, {PRJ_COLORS, prjHex, prjIdent, prjMark, prjOnly, prjFormHTML, prjSetColor, prjLogoSet, prjLogoDel, prjColorAll, prjReportBar});
