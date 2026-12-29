// ═══════════════════════════════════════════════════════════════════════════
//  66-places.js  (v343)
//  RENAME AN AREA OR A SITE
//
//  Areas and sites live inside their project (project.areas[].sites[]) and every
//  record names them as plain text. Changing the name in the project alone cut
//  the old records off, so there was no rename at all: the way round was a second
//  area with the right name, and the history split in two.
//
//  A rename here does three things:
//    1. the project gets the new name and REMEMBERS the old one beside it
//       (areas[].was, areas[].sites[].was) with its GPS, radius and status kept;
//    2. every record of that project that carries the old name is changed to the
//       new one, only in its area and site fields;
//    3. whatever turns up later with the old name (an entry written on a phone
//       that was offline, a draft, a CSV file, the Recycle Bin, a backup) is
//       given the present name when it is saved. That is what `was` is for, and
//       it is also how a rename cut short is found and finished.
//
//  Left as they are, because they are documents already issued: saved reports,
//  and QHSE records that were submitted or approved.
//
//  No new rules: a rename is the admin's, and rules v72 let the admin write
//  every collection listed below.
// ═══════════════════════════════════════════════════════════════════════════

const PLACE_COLS = [
  {col:"daily",            key:"daily",          lb:"Daily Log"},
  {col:"devices",          key:"devices",        lb:"Assets"},
  {col:"pmSchedules",      key:"pmSchedules",    lb:"Maintenance schedules"},
  {col:"clientRequests",   key:"clientRequests", lb:"Client requests"},
  {col:"incidents",        key:"incidents",      lb:"Incidents"},
  {col:"drawings",         key:"drawings",       lb:"Drawings"},
  {col:"materialRequests", key:"matReqs",        lb:"Material requests"},
  {col:"qhse",             key:"qhse",           lb:"QHSE drafts"}];
const PLACE_WAS_MAX = 20;
const _plcN = v => String(v == null ? "" : v).trim();
const _plcK = v => _plcN(v).toLowerCase();
const _plcQ = v => "\u201c\u2068" + _plcN(v) + "\u2069\u201d";      // a name in a sentence: Arabic or English, each keeps its own direction

// ── Reading: which present name does a stored name stand for? ──────────────
// One small index per areas list; the list is replaced, never edited in place.
const _plcMemo = new WeakMap();
function _plcIdx(areas){
  const L = Array.isArray(areas) ? areas : [];
  let x = _plcMemo.get(L);
  if(x) return x;
  const one = o => ({n:_plcN(o && o.name), w:(o && Array.isArray(o.was) ? o.was : []).map(_plcK).filter(Boolean)});
  x = {areas:L.map(a => ({...one(a), sites:((a && a.sites) || []).map(one)}))};
  x.any = x.areas.some(a => a.w.length || a.sites.some(s => s.w.length));
  _plcMemo.set(L, x);
  return x;
}
// `list` = [{n, w}]. A present name always wins over a former one. When the name
// belongs to one place now and to another before (or to two before), nobody can
// say which was meant: it is kept, and `both` says so.
function _plcHit(list, v){
  const n = _plcN(v); if(!n) return {v:""};
  const k = _plcK(n), now = list.some(x => x.n === n), to = [];
  list.forEach(x => { if(x.n !== n && x.w.includes(k) && !to.includes(x.n)) to.push(x.n); });
  if(now) return {v:n, both:to.length > 0};
  return to.length === 1 ? {v:to[0]} : {v:n, both:to.length > 1};
}
function _plcAreasOf(project){
  const w = _plcN(project), p = w && (state.projects || []).find(x => _plcN(x.name) === w);
  return p ? getProjectAreas(p) : null;
}
// What would change on this record (null = nothing). `of` gives the areas of a
// project by name: the present ones, or the ones a rename is about to write.
function placePatch(col, d, of){
  if(!d) return null;
  if(col === "qhse" && _plcN(d.status || "draft") !== "draft") return null;
  const names = (typeof projectList === "function" ? projectList(d) : []).slice();
  if(!names.length && _plcN(d.project)) names.push(_plcN(d.project));
  const idx = names.map(of || _plcAreasOf).filter(Boolean).map(_plcIdx);
  if(!idx.some(x => x.any)) return null;
  const A = [].concat(...idx.map(x => x.areas)), patch = {};
  let both = false;
  const via = (list, count) => v => { const h = _plcHit(list, v); if(h.both && count) both = true; return h.v; };
  const uniq = l => l.filter((x, i) => l.indexOf(x) === i);
  // One field, kept as it is stored: a list with its text beside it, or one name.
  const field = (f, map) => {
    const list = Array.isArray(d[f + "s"]) ? d[f + "s"].map(_plcN).filter(Boolean) : [], one = _plcN(d[f]);
    if(list.length){
      const next = uniq(list.map(map));
      if(next.join("\n") !== list.join("\n")){
        patch[f + "s"] = next;
        if(one) patch[f] = one === placeText(list) ? placeText(next) : map(one);
      } else if(one && one !== placeText(list)){ const v = map(one); if(v !== one) patch[f] = v; }
      return next;
    }
    if(!one) return [];
    const v = map(one);
    if(v !== one) patch[f] = v;
    return [v];
  };
  if(col === "qhse"){                                    // one typed line: a site, an area, or "Area › Site"
    const t = _plcText(A, d.site);
    if(t.v !== _plcN(d.site)) patch.site = t.v;
    both = t.both;
  } else {
    const areas = field("area", via(A, true));
    const pool = A.filter(a => areas.includes(a.n));
    const S = [].concat(...(pool.length ? pool : A).map(a => a.sites));
    const sites = field("site", via(S, true));
    if(col === "pmSchedules"){                           // the places a round has covered, and its history
      const unit = via(sites.length ? S : A, false);
      const rd = (d.roundDone || []).map(_plcN), rn = uniq(rd.map(unit));
      if(rn.join("\n") !== rd.join("\n")) patch.roundDone = rn;
      let ch = false;
      const h = (d.history || []).map(x => {
        if(!x || !Array.isArray(x.sites) || !x.sites.length) return x;
        const o = x.sites.map(_plcN), n = uniq(o.map(unit));
        if(n.join("\n") === o.join("\n")) return x;
        ch = true; return {...x, sites:n};
      });
      if(ch) patch.history = h;
    }
  }
  return Object.keys(patch).length ? {patch, both} : (both ? {patch:null, both} : null);
}
// A typed or chosen line of text: "Area", "Site" or "Area › Site".
function _plcText(A, t){
  const s = _plcN(t), i = s.indexOf(" \u203a ");
  if(!s) return {v:"", both:false};
  if(i > 0){
    const a = _plcHit(A, s.slice(0, i)), pool = A.filter(x => x.n === a.v);
    const b = _plcHit([].concat(...(pool.length ? pool : A).map(x => x.sites)), s.slice(i + 3));
    return {v:a.v + " \u203a " + b.v, both:!!(a.both || b.both)};
  }
  const S = [].concat(...A.map(x => x.sites));
  if(A.some(x => x.n === s) || S.some(x => x.n === s)) return {v:s, both:false};
  const a = _plcHit(A, s); if(a.v !== s || a.both) return {v:a.v, both:!!a.both};
  const b = _plcHit(S, s); return {v:b.v, both:!!b.both};
}
// The present name of a place written as text (used where two texts are compared).
function placeNow(project, text){
  const L = _plcAreasOf(project); if(!L) return _plcN(text);
  const x = _plcIdx(L); return x.any ? _plcText(x.areas, text).v : _plcN(text);
}
// By name in a list of areas or of sites, whatever the capitals; a former name
// finds the place it became. Used by the imports.
function placeFind(list, name){
  const k = _plcK(name); if(!k) return null;
  return (list || []).find(x => _plcK(x.name) === k) || (list || []).find(x => Array.isArray(x.was) && x.was.some(w => _plcK(w) === k)) || null;
}

// ── Writing: old names never go back in ─────────────────────────────────────
// fbSave() passes every record through here just before it is written.
function placeOnSave(col, data){
  try{
    if(!data || !PLACE_COLS.some(c => c.col === col)) return data;
    const p = placePatch(col, data);
    return p && p.patch ? Object.assign({}, data, p.patch) : data;
  }catch(e){ console.warn("places:", e); return data; }
}
// Recycle Bin and backups. A project copied before a rename must not bring the
// old names back while its records already carry the new ones.
function placeOnPutBack(col, id, data){
  try{
    if(col !== "projects") return placeOnSave(col, data);
    const cur = (state.projects || []).find(p => p.id === id); if(!cur || !data) return data;
    const C = getProjectAreas(cur); if(!_plcIdx(C).any || !(Array.isArray(data.areas) || Array.isArray(data.sites))) return data;
    const L = [];
    getProjectAreas(data).forEach(a => {
      const T = placeFind(C, a.name), na = {...a, sites:[]};
      if(T){ na.name = T.name; na.was = _plcWas(T.name, a.was, T.was); }
      const at = L.find(x => _plcK(x.name) === _plcK(na.name)) || (L.push(na), na);
      (a.sites || []).forEach(s => {
        const t = T && placeFind(T.sites, s.name), ns = {...s};
        if(t){ ns.name = t.name; ns.was = _plcWas(t.name, s.was, t.was); }
        const twin = at.sites.find(x => _plcK(x.name) === _plcK(ns.name));
        if(twin) _plcJoinSite(twin, ns); else at.sites.push(ns);
      });
    });
    return Object.assign({}, data, {areas:placeTidy(L)});
  }catch(e){ console.warn("places:", e); return data; }
}
// A form on screen (or a draft just brought back) that still holds an old name.
// Only the area and site fields change, so it is safe to call on every paint.
function placeFixForm(f){
  try{
    if(!f || typeof f !== "object") return f;
    if(typeof prjFixForm === "function") prjFixForm(f);      // v359: the project first, its areas are found by it
    const p = placePatch("form", f);
    if(p && p.patch) Object.assign(f, p.patch);
    if(f.projBlocks && typeof f.projBlocks === "object") Object.keys(f.projBlocks).forEach(n => {
      const b = f.projBlocks[n]; if(!b) return;
      const q = placePatch("form", {project:n, areas:b.areas || [], sites:b.sites || []});
      if(q && q.patch){ if(q.patch.areas) b.areas = q.patch.areas; if(q.patch.sites) b.sites = q.patch.sites; }
    });
  }catch(e){ console.warn("places:", e); }
  return f;
}
// The same for the copies kept to compare an edit with, so the rename does not
// read as a change made on this form.
function placeFixEdit(col, form){
  placeFixForm(form);
  try{
    const b = typeof _editBase !== "undefined" && _editBase[col]; if(b){ placeFixForm(b.rec); placeFixForm(b.form); }
    const w = typeof _edWas !== "undefined" && _edWas[col]; if(w){ placeFixForm(w.raw); placeFixForm(w.shown); }
  }catch(e){}
  return form;
}

// ── The new list of areas ───────────────────────────────────────────────────
function _plcWas(name, ...lists){
  const out = [];
  [].concat(...lists.map(l => Array.isArray(l) ? l : [])).map(_plcN).forEach(w => { if(w && w !== name && !out.includes(w)) out.push(w); });
  return out.slice(-PLACE_WAS_MAX);
}
function _plcJoinSite(T, s){
  T.was = _plcWas(T.name, T.was, [s.name], s.was);
  const has = x => x.lat != null && x.lat !== "" && x.lng != null && x.lng !== "";
  if(!has(T) && has(s)){ T.lat = s.lat; T.lng = s.lng; if(s.radius != null) T.radius = s.radius; }
}
// A name in use now belongs to the place that has it, not to one that had it.
function placeTidy(areas){
  const clean = L => L.forEach((x, i) => {
    if(!Array.isArray(x.was)) return;
    x.was = x.was.filter(w => _plcN(w) !== _plcN(x.name) && !L.some((y, j) => j !== i && _plcK(y.name) === _plcK(w)));
    if(!x.was.length) delete x.was;
  });
  clean(areas); areas.forEach(a => { if(Array.isArray(a.sites)) clean(a.sites); });
  return areas;
}
// Areas with place `ai` (or its site `si`) called `name`. A name another area, or
// another site of the same area, already has joins the two. Pure: a new list.
function placeRenamed(areas, ai, si, name){
  const L = areas.map(a => ({...a, sites:(a.sites || []).map(s => ({...s}))})), a = L[ai], nm = _plcN(name);
  if(!a || !nm) return null;
  if(si == null){
    const t = L.findIndex((x, i) => i !== ai && _plcK(x.name) === _plcK(nm));
    if(t < 0){ a.was = _plcWas(nm, a.was, [a.name]); a.name = nm; }
    else {
      const T = L[t]; T.was = _plcWas(T.name, T.was, a.was, [a.name]);
      a.sites.forEach(s => { const m = T.sites.find(y => _plcK(y.name) === _plcK(s.name)); if(m) _plcJoinSite(m, s); else T.sites.push(s); });
      L.splice(ai, 1);
    }
  } else {
    const s = a.sites[si]; if(!s) return null;
    const t = a.sites.findIndex((x, i) => i !== si && _plcK(x.name) === _plcK(nm));
    if(t < 0){ s.was = _plcWas(nm, s.was, [s.name]); s.name = nm; }
    else { _plcJoinSite(a.sites[t], s); a.sites.splice(si, 1); }
  }
  return placeTidy(L);
}

// ── The records ─────────────────────────────────────────────────────────────
// Everything of this project that would still carry an old name with `areas` as
// its list. `extra` = rows read for the rename (collections no screen has open).
function placeJobs(name, areas, extra){
  const w = _plcN(name), of = p => _plcN(p) === w ? areas : _plcAreasOf(p), out = {jobs:[], by:[], both:0};
  if(!_plcIdx(areas).any) return out;
  PLACE_COLS.forEach(C => {
    const rows = (extra && extra[C.col]) || state[C.key]; let n = 0;
    (Array.isArray(rows) ? rows : []).forEach(r => {
      if(!r || !r.id) return;
      const has = (typeof projectList === "function" && projectList(r).includes(w)) || _plcN(r.project) === w;
      const p = has && placePatch(C.col, r, of); if(!p) return;
      if(p.both) out.both++;
      if(p.patch){ out.jobs.push({col:C.col, id:r.id, patch:p.patch}); n++; }
    });
    if(n) out.by.push({lb:C.lb, n});
  });
  return out;
}
// How many records name this place now (for the question before a delete).
function placeUse(proj, area, site){
  const w = _plcN(proj.name); let n = 0;
  PLACE_COLS.forEach(C => (state[C.key] || []).forEach(r => {
    if(!r || !(projectList(r).includes(w) || _plcN(r.project) === w)) return;
    const list = f => { const l = Array.isArray(r[f + "s"]) ? r[f + "s"].map(_plcN).filter(Boolean) : [], one = _plcN(r[f]); return l.length ? l : one ? [one] : []; };
    const A = list("area"), S = list("site");
    if(site == null ? A.includes(_plcN(area)) : S.includes(_plcN(site)) && (!A.length || A.includes(_plcN(area)))) n++;
  }));
  return n;
}
// Collections that load with their own screen are read here, this project only.
async function _plcRead(raw){
  const name = _plcN(raw), extra = {}, F = window.__fb;
  for(const c of ["drawings", "materialRequests", "qhse"]){
    const key = PLACE_COLS.find(x => x.col === c).key;
    if(c === "drawings" && (state.drawings || []).length) continue;
    if(c !== "drawings" && (state[key] || []).length && (state.unsubs || []).includes(c === "qhse" ? window._qhSub : window._mrSub)) continue;
    const rows = [], q = F.query(F.collection(F.db, c), F.where("project", "in", [...new Set([name, raw])]));
    (await F.getDocs(q)).forEach(d => rows.push({id:d.id, ...d.data()}));
    extra[c] = rows;
  }
  return extra;
}
function _plcNotReady(){
  if(isOffline()) return "Connect to the internet first \u2014 a rename changes the records of everyone";
  if(typeof winAllLoaded === "function" && !winAllLoaded()) return "\u26a0 The older records are still loading on this phone \u2014 try again in a moment";
  const seen = window._loadedCols;
  if(seen && ["projects", "daily", "devices", "pmSchedules", "clientRequests", "incidents"].some(c => !seen.has(c))) return "\u26a0 The records are still loading \u2014 try again in a moment";
  return "";
}
async function _plcWrite(jobs){
  const {db, doc, updateDoc} = window.__fb;
  return runBulk("place-rename", jobs, j => _ackWrite(updateDoc(doc(db, j.col, j.id), j.patch)), "Updating");
}

let _plcBusy = false;
window.renamePlace = async function(ai, si){
  if(!isAdmin()) return toast("Admin only");
  if(placeListStale()) return;
  if(_plcBusy) return toast("Already working on it, please wait");
  const pid = sitesModalProjId, live = () => (state.projects || []).find(p => p.id === pid);
  let proj = live(); if(!proj) return;
  const isSite = si != null, a0 = getProjectAreas(proj)[ai], s0 = isSite && a0 ? (a0.sites || [])[si] : null, it = isSite ? s0 : a0;
  if(!it) return;
  const why = _plcNotReady(); if(why) return toast(why);
  const old = _plcN(it.name), kind = isSite ? "site" : "area";
  const typed = await uiPrompt(isSite ? `The new name of this site in ${a0.name}. Its GPS position and its status stay.` : "The new name of this area. Its sites, their GPS positions and its status stay.",
    old, {title:isSite ? "Edit site name" : "Edit area name", okText:"Next"});
  if(typed === null || typed === undefined) return;
  const name = _plcN(typed);
  if(!name) return toast("Enter a name");
  if(name === old) return;
  _plcBusy = true;
  try{
    // An earlier rename cut short is finished first: its records carry a name
    // this one may be about to give to another place.
    if(placeJobs(proj.name, getProjectAreas(proj)).jobs.length && !await placeFinish(true)) return;
    toast("Counting the records\u2026");
    let extra; try{ extra = await _plcRead(proj.name); }
    catch(e){ console.warn("rename:", e); return toast("\u26a0 The records could not be read \u2014 check the connection and try again. Nothing was changed."); }
    proj = live(); if(!proj) return;
    const at = _plcAt(getProjectAreas(proj), a0.name, isSite ? s0.name : null);
    if(!at) return toast("\u26a0 Someone else changed this list meanwhile \u2014 nothing was changed. Try again.");
    const areas = getProjectAreas(proj), next = placeRenamed(areas, at.ai, at.si, name);
    const twin = isSite ? (areas[at.ai].sites || []).find((x, i) => i !== at.si && _plcK(x.name) === _plcK(name)) : areas.find((x, i) => i !== at.ai && _plcK(x.name) === _plcK(name));
    const J = placeJobs(proj.name, next, extra), n = J.jobs.length;
    const keep = J.both - placeJobs(proj.name, areas, extra).both;
    const lines = J.by.map(b => `\u00b7 ${b.lb}: ${b.n}`).join("\n");
    const recs = `${n} record${n === 1 ? "" : "s"}`;
    const msg = (twin
        ? `Join ${_plcQ(old)} with ${_plcQ(twin.name)}?\n\n${_plcQ(twin.name)} is already in this ${isSite ? "area" : "project"}. ${_plcQ(old)} leaves the list${isSite ? "" : " and its sites move over"}${n ? `, and ${recs} move to ${_plcQ(twin.name)}:\n${lines}` : ". No record uses it."}\n\nThe two cannot be separated again afterwards.`
        : `Rename ${_plcQ(old)} to ${_plcQ(name)}?\n\n${n ? `${recs} will carry the new name:\n${lines}` : "No record uses the old name yet."}`)
      + (keep > 0 ? `\n\n${keep} record${keep === 1 ? " names" : "s name"} it together with another place of the same name, so ${keep === 1 ? "it stays" : "they stay"} as written.` : "")
      + (n ? `\n\nReports already saved and QHSE records already submitted keep the old name.` : "");
    if(!await uiConfirm(msg, {okText:twin ? "Join" : "Rename", danger:!!twin})) return;
    // The project first, from the server's own copy, so nobody else's change to
    // this list is overwritten and nothing moves if it cannot be saved.
    let saved = null;
    try{
      const F = window.__fb, ref = F.doc(F.db, "projects", pid);
      await Promise.race([F.runTransaction(F.db, async tx => {
        const s = await tx.get(ref), d = s.exists() ? s.data() : null, L = d && getProjectAreas(d);
        const q = L && _plcAt(L, a0.name, isSite ? s0.name : null);
        if(!q) throw new Error("changed");
        saved = placeRenamed(L, q.ai, q.si, name);
        tx.update(ref, {areas:saved});
      }), new Promise((_, no) => setTimeout(() => no(new Error("timeout")), 15000))]);
    }catch(e){
      console.warn("rename:", e);
      showSitesModal();
      return toast(e && e.message === "changed" ? "\u26a0 Someone else changed this list meanwhile \u2014 nothing was changed. Try again."
        : "\u26a0 The new name could not be saved, so no record was changed" + (e && e.message === "timeout" ? " (no answer from the server)" : ": " + ((e && e.message) || e)));
    }
    proj = live(); if(proj) proj.areas = saved;          // the snapshot brings the same a moment later
    showSitesModal();
    const todo = placeJobs(_plcN((proj || {}).name), saved, extra).jobs, r = todo.length ? await _plcWrite(todo) : {done:0, failed:0};
    placeAfter(_plcN((proj || {}).name));
    if(!r) return;
    const to = twin ? twin.name : name;
    if(r.failed) toast(`\u26a0 ${_plcQ(to)} is saved, but ${r.failed} record${r.failed === 1 ? "" : "s"} could not be updated. Press \u201cUpdate them\u201d at the top of this list.`, 9000);
    else saveToast(`${twin ? "Joined with" : "Renamed to"} ${_plcQ(to)} \u2713${r.done ? ` \u2014 ${r.done} record${r.done === 1 ? "" : "s"} updated` : ""}`);
  } finally { _plcBusy = false; }
};
function _plcAt(areas, area, site){
  const ai = areas.findIndex(a => _plcN(a.name) === _plcN(area)); if(ai < 0) return null;
  if(site == null) return {ai, si:null};
  const si = (areas[ai].sites || []).findIndex(s => _plcN(s.name) === _plcN(site));
  return si < 0 ? null : {ai, si};
}
// The open project's list as it stands now, to change it after a question: the
// place is found again by name, whatever happened while the question was open.
function placeAt(area, site){
  const proj = (state.projects || []).find(p => p.id === sitesModalProjId), L = proj ? getProjectAreas(proj) : [], q = _plcAt(L, area, site == null ? null : site);
  if(!q){ showSitesModal(); toast("\u26a0 Someone else changed this list meanwhile \u2014 nothing was changed."); return null; }
  return {proj, ai:q.ai, si:q.si, areas:L.map(a => ({...a, sites:(a.sites || []).map(s => ({...s}))}))};
}
// Records left with an old name: a rename cut short, or a record a phone sent in
// later with an older version of the app.
window.placeFinish = async function(quiet){
  if(!isAdmin()) return toast("Admin only");
  const proj = (state.projects || []).find(p => p.id === sitesModalProjId); if(!proj) return false;
  const why = _plcNotReady(); if(why){ toast(why); return false; }
  let extra = null; try{ extra = await _plcRead(proj.name); }catch(e){}
  const jobs = placeJobs(proj.name, getProjectAreas(proj), extra).jobs;
  const r = jobs.length ? await _plcWrite(jobs) : {done:0, failed:0};
  if(!r) return false;
  placeAfter(_plcN(proj.name));
  if(r.failed){ toast(`\u26a0 ${r.failed} record${r.failed === 1 ? "" : "s"} could not be updated \u2014 try again when the connection is better`); return false; }
  if(quiet !== true) saveToast(`${r.done} record${r.done === 1 ? "" : "s"} updated \u2713`);
  return true;
};
// Forms, filters and report set-ups open on this phone follow the new name.
function placeAfter(project){
  try{
    if(window._cpf) placeFixForm(window._cpf);
    if(window._incMan && !window._incMan.siteOther && !window._incMan.areaOther) placeFixForm(window._incMan);
    [["_ppr", "ppr"], ["_prj", "project"], ["_fm", "fm200"], ["_sr", "system"], ["_pr", "progress"], ["_pmx", "pmx"], ["_trg", "trg"]].forEach(([k]) => {
      const m = window[k]; if(!m || m.siteOther || _plcN(m.project) !== project || window._srEditId) return;
      if(_plcN(m.site)) m.site = placeNow(project, m.site);
    });
  }catch(e){ console.warn("places:", e); }
  setTimeout(() => { try{ if(document.getElementById("sitesOverlay") && !_plcTyping()) showSitesModal(); render(); }catch(e){} }, 900);
}

// ── The Areas & Sites list ──────────────────────────────────────────────────
// Its buttons say "the 2nd site of the 1st area". When someone else has renamed,
// joined or deleted one meanwhile, the 2nd is no longer the one on screen.
let _plcShown = "";
function _plcSig(p){ return p ? p.id + "|" + JSON.stringify([getProjectAreas(p).map(a => [a.name, (a.sites || []).map(s => s.name)]), p.codes || []]) : ""; }
function placeListShown(p){ _plcShown = _plcSig(p); }
function _plcTyping(){ const e = document.activeElement; return !!(e && e.closest && e.closest("#sitesOverlay") && /^(INPUT|TEXTAREA|SELECT)$/.test(e.tagName) && e.type !== "checkbox"); }
function placeListStale(){
  const p = (state.projects || []).find(x => x.id === sitesModalProjId);
  if(!p || _plcSig(p) === _plcShown) return false;
  showSitesModal();
  toast("This list had changed \u2014 it is up to date now. Please tap again.");
  return true;
}
// Called when the projects arrive: the open list follows them.
function placeOnProjects(){
  try{
    if(!document.getElementById("sitesOverlay") || _plcBusy || _plcTyping() || document.querySelector(".ui-dlg-wrap.in")) return;
    const p = (state.projects || []).find(x => x.id === sitesModalProjId);
    if(!p || _plcSig(p) !== _plcShown) showSitesModal();
  }catch(e){}
}
// Projects whose records still carry a former name (for the admin's bell): a
// phone that was offline during the rename sent its entries in afterwards.
let _plcLeftMemo = null;
function placeLeft(){
  if(!isAdmin()) return [];
  const src = PLACE_COLS.map(c => state[c.key]).concat([state.projects]);
  if(_plcLeftMemo && src.every((x, i) => x === _plcLeftMemo.src[i])) return _plcLeftMemo.out;
  const out = (state.projects || []).map(p => { const L = getProjectAreas(p); return {p, n:_plcIdx(L).any ? placeJobs(p.name, L).jobs.length : 0}; }).filter(x => x.n);
  _plcLeftMemo = {src, out};
  return out;
}
function placeLeftBar(proj){
  let n = 0; try{ n = isAdmin() ? placeJobs(proj.name, getProjectAreas(proj)).jobs.length : 0; }catch(e){}
  return n && !_plcBusy ? `<div class="plc-left"><span>\u26a0 <b>${n} record${n === 1 ? "" : "s"}</b> still carr${n === 1 ? "ies" : "y"} a former name.</span><button type="button" class="btn btn-sm" onclick="placeFinish()">Update them</button></div>` : "";
}
function placeWasNote(x){
  const w = (x && Array.isArray(x.was) ? x.was : []).filter(Boolean);
  return w.length ? `<span class="plc-was">formerly ${escapeHtml(w.slice(-2).reverse().join(", "))}</span>` : "";
}
// The question before a place leaves the list.
async function placeAskDelete(proj, area, site){
  const isSite = site != null, n = placeUse(proj, area.name, isSite ? site.name : null), k = (area.sites || []).length;
  const gps = isSite ? site.lat != null && site.lat !== "" : (area.sites || []).some(s => s.lat != null && s.lat !== "");
  return uiConfirm(`Delete the ${isSite ? "site" : "area"} ${_plcQ(isSite ? site.name : area.name)}${!isSite && k ? ` and its ${k} site${k === 1 ? "" : "s"}` : ""}?\n\n`
    + (n ? `${n} record${n === 1 ? " carries" : "s carry"} this name and keep${n === 1 ? "s" : ""} it, but it leaves every list.` : "No record uses it.")
    + (gps ? ` Its GPS position is lost.` : "")
    + (n || gps ? `\n\nTo hide it from the entry forms and keep everything, tap \u25cf Active instead.` : ""), {okText:"Delete", danger:true});
}
Object.assign(window, {PLACE_COLS, placePatch, placeNow, placeFind, placeOnSave, placeOnPutBack, placeFixForm, placeFixEdit, placeTidy, placeRenamed,
  placeJobs, placeUse, placeAfter, placeListShown, placeListStale, placeOnProjects, placeLeftBar, placeWasNote, placeAskDelete, placeAt, placeLeft});
