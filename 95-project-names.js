// ═══════════════════════════════════════════════════════════════════════════
//  95-project-names.js  (v359)
//  RENAME A PROJECT
//
//  Every record names its project as plain text, so changing the name in the
//  project alone cut its history off. Since v339 the app refused the change
//  instead. Now the records move with it, as 66-places.js does for areas.
//
//  The order matters, because it can stop after any step (no signal, app closed):
//    1. a client of the project is given the NEW name beside the old one, on its
//       record and its account: rules v74 show a client only the names it holds;
//    2. the project takes the new name in one transaction, REMEMBERS the old one
//       (`was`) and is marked `moving`;
//    3. the records change, each write confirmed by the server, and the server is
//       asked again what still carries the old name;
//    4. only when nothing does, the client's old name and the mark go.
//  `moving` or a record with a former name shows "Finish" in Projects and in the
//  admin's bell; finishing runs 1, 3 and 4 again and touches only what is left.
//
//  A record that arrives later with a former name (a phone that was offline, a
//  draft, a file, the Recycle Bin, a backup) gets the present one as it is saved.
//  A present name always wins over a former one.
//
//  Approved and issued records move too: the project's totals and lists are found
//  by this name. Documents already exported are files, and stay as they were.
//  No new rules: an admin may write every collection listed here (v73 and v74).
// ═══════════════════════════════════════════════════════════════════════════

// list: the record may hold several projects in `projects`. live: always on this phone.
const PRJ_COLS = [
  {col:"daily",                 key:"daily",                 lb:"Daily Log", list:true, win:true},
  {col:"overtime",              key:"overtime",              lb:"Overtime", list:true, win:true},
  {col:"travel",                key:"travel",                lb:"Travel", list:true, win:true},
  {col:"devices",               key:"devices",               lb:"Assets", live:true},
  {col:"pmSchedules",           key:"pmSchedules",           lb:"Maintenance schedules", live:true},
  {col:"incidents",             key:"incidents",             lb:"Incidents", live:true},
  {col:"clientRequests",        key:"clientRequests",        lb:"Client requests", live:true},
  {col:"deviceEditSuggestions", key:"deviceEditSuggestions", lb:"Device suggestions", live:true},
  {col:"quotes",                key:"quotes",                lb:"Quotations", live:true},
  {col:"variations",            key:"variations",            lb:"Variations", live:true},
  {col:"invoices",              key:"invoices",              lb:"Invoices", live:true},
  {col:"expenses",              key:"expenses",              lb:"Expenses", live:true},
  {col:"advances",              key:"advances",              lb:"Advances", list:true, live:true},
  {col:"expenseReports",        key:"expenseReports",        lb:"Expense claims", list:true, live:true},
  {col:"risks",                 key:"risks",                 lb:"Risks", live:true},
  {col:"savedReports",          key:"savedReports",          lb:"Saved reports", live:true, inside:true},
  {col:"drawings",              key:"drawings",              lb:"Drawings"},
  {col:"qhse",                  key:"qhse",                  lb:"QHSE"},
  {col:"materialRequests",      key:"matReqs",               lb:"Material requests"},
  {col:"reportLog",             key:"",                      lb:"List of issued documents"}];
const PRJ_WAS_MAX = 20, PRJ_WAIT_MS = 20000;
const _prjN = v => String(v == null ? "" : v).trim();
const _prjUniq = l => l.filter((x, i) => l.indexOf(x) === i);
const _prjObj = v => !!v && typeof v === "object" && !Array.isArray(v);

// ── Former name → present name ──────────────────────────────────────────────
let _prjWasMemo = null;
function prjFormer(){
  const L = state.projects || [];
  if(_prjWasMemo && _prjWasMemo.L === L) return _prjWasMemo.m;
  const now = new Set(L.map(p => _prjN(p && p.name))), m = new Map(), two = new Set();
  L.forEach(p => (p && Array.isArray(p.was) ? p.was : []).map(_prjN).forEach(w => {
    if(!w || now.has(w)) return;
    if(m.has(w) && m.get(w) !== _prjN(p.name)) two.add(w); else m.set(w, _prjN(p.name));
  }));
  two.forEach(w => m.delete(w));                       // two projects had it: nobody can say which was meant
  _prjWasMemo = {L, m};
  return m;
}
function prjNow(name){ const n = _prjN(name); return prjFormer().get(n) || n; }
// By name whatever the capitals; a former name finds the project it became. For the imports.
function prjFind(name){
  const k = _prjN(name).toLowerCase(), L = state.projects || []; if(!k) return null;
  const now = L.find(p => _prjN(p.name).toLowerCase() === k); if(now) return now;
  const was = L.filter(p => (Array.isArray(p.was) ? p.was : []).some(w => _prjN(w).toLowerCase() === k));
  return was.length === 1 ? was[0] : null;
}

// ── One record ──────────────────────────────────────────────────────────────
function _prjKeys(o, to, add){
  const out = {}; let ch = false;
  Object.keys(o).forEach(k => {
    const n = to(k) || k; if(n !== k) ch = true;
    out[n] = n in out && add ? (allocNum(out[n]) || 0) + (allocNum(o[k]) || 0) : n in out && !out[n] ? o[k] : n in out ? out[n] : o[k];
  });
  return ch ? out : null;
}
// The fields that change (null = none). `to` gives the present name of a name.
function prjPatch(col, d, to){
  if(!d) return null;
  const p = {}, one = _prjN(d.project), list = Array.isArray(d.projects) ? d.projects.map(_prjN).filter(Boolean) : [];
  if(col === "savedReports"){                          // the name is inside the report's form, and in front of its title
    Object.keys(_prjObj(d.state) ? d.state : {}).forEach(k => {
      const s = d.state[k], n = _prjObj(s) && typeof s.project === "string" ? _prjN(s.project) : "";
      if(!n || to(n) === n || !/^\w+$/.test(k)) return;
      p[`state.${k}.project`] = to(n);
      const t = String(d.title || "");
      if(!p.title && (t === n || t.startsWith(n + " \u2014 "))) p.title = to(n) + t.slice(n.length);
    });
    return Object.keys(p).length ? p : null;
  }
  if(list.length){
    const next = _prjUniq(list.map(to));
    if(next.join("\n") !== list.join("\n")){
      p.projects = next;
      if(typeof d.project === "string") p.project = one === list.join(" \u00b7 ") && list.length > 1 ? next.join(" \u00b7 ") : one === list.join(", ") ? next.join(", ") : to(one);
      if(next.length < 2 && list.length > 1){          // it named this project twice, once by each name
        const c = _prjObj(d.projectCodes) ? Object.values(d.projectCodes).filter(Boolean)[0] : "";
        if(d.projectAlloc) p.projectAlloc = {};
        if(d.projectCodes){ p.projectCodes = {}; if(c) p.projectCode = c; }
      }
    } else if(one && to(one) !== one) p.project = to(one);
  } else if(one && to(one) !== one) p.project = to(one);
  if(!p.projectAlloc && _prjObj(d.projectAlloc)){ const m = _prjKeys(d.projectAlloc, to, true); if(m) p.projectAlloc = m; }
  if(!p.projectCodes && _prjObj(d.projectCodes)){ const m = _prjKeys(d.projectCodes, to); if(m) p.projectCodes = m; }
  if(Array.isArray(d.lines) && d.lines.some(l => l && typeof l.project === "string" && _prjN(l.project) && to(_prjN(l.project)) !== _prjN(l.project)))
    p.lines = d.lines.map(l => l && typeof l.project === "string" && _prjN(l.project) ? {...l, project:to(_prjN(l.project))} : l);
  return Object.keys(p).length ? p : null;
}

// ── Writing: former names never go back in ──────────────────────────────────
// fbSave() and putBack() pass every record through here before it is written.
function prjOnSave(col, id, data){
  try{
    const m = prjFormer(); if(!data || !m.size) return data;
    if(col === "projects"){                            // an older copy of a project that has been renamed since
      const cur = id && (state.projects || []).find(p => p.id === id), n = _prjN(data.name);
      if(!cur || n === _prjN(cur.name) || !(cur.was || []).map(_prjN).includes(n)) return data;
      const out = {...data, name:cur.name, was:cur.was}; if(cur.moving) out.moving = true;
      return out;
    }
    if(col === "clients"){
      if(!Array.isArray(data.projects) || !data.projects.some(p => m.has(_prjN(p)))) return data;
      const going = n => (state.projects || []).some(p => p.moving && _prjN(p.name) === n);
      return {...data, projects:_prjUniq(data.projects.flatMap(p => { const n = m.get(_prjN(p)); return !n ? [p] : going(n) ? [p, n] : [n]; }))};
    }
    if(!PRJ_COLS.some(c => c.col === col)) return data;
    const p = prjPatch(col, data, prjNow); if(!p) return data;
    if(col !== "savedReports") return {...data, ...p};
    const out = {...data, state:{...data.state}};
    Object.keys(p).forEach(k => { const q = k.split("."); if(q.length === 3) out.state[q[1]] = {...out.state[q[1]], project:p[k]}; else out[k] = p[k]; });
    return out;
  }catch(e){ console.warn("project names:", e); return data; }
}
// A form on screen, or a draft brought back (placeFixForm calls it on every paint).
function prjFixForm(f){
  if(!f || typeof f !== "object" || !prjFormer().size) return f;
  const p = prjPatch("form", f, prjNow); if(p) Object.assign(f, p);
  ["projBlocks", "_allocTyped"].forEach(k => { if(_prjObj(f[k])){ const m = _prjKeys(f[k], prjNow); if(m) f[k] = m; } });
  return f;
}
// Filters and report set-ups open on this phone follow the new name.
let _prjSeen = "";
function prjOnProjects(){
  try{
    const m = prjFormer(), sig = JSON.stringify([...m]); if(sig === _prjSeen) return; _prjSeen = sig;
    const fix = o => { if(_prjObj(o) && typeof o.project === "string" && m.has(_prjN(o.project))) o.project = m.get(_prjN(o.project)); };
    if(m.has(_prjN(state.globalProjectFilter))) state.globalProjectFilter = prjNow(state.globalProjectFilter);
    fix(state.reportFilter);
    Object.keys(window).forEach(k => { if(!/^_[a-z]/i.test(k)) return; const o = window[k]; if(_prjObj(o) && Object.getPrototypeOf(o) === Object.prototype) fix(o); });
    if(window._qh){ fix(window._qh.filter); fix(window._qh.rec); }
  }catch(e){ console.warn("project names:", e); }
}

// ── The records of a rename ─────────────────────────────────────────────────
// The answer of the server, or an error: _ackWrite is content with this phone's copy.
function _prjSure(p){ return Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error("no answer from the server")), PRJ_WAIT_MS))]); }
async function _prjServer(col, conds){
  const F = window.__fb, m = new Map();
  for(const w of conds) (await _prjSure(F.getDocsFromServer(F.query(F.collection(F.db, col), F.where(...w))))).forEach(d => m.set(d.id, {id:d.id, ...d.data()}));
  return [...m.values()];
}
// What the server holds under these names. Lists that are live here are asked only
// for the last check (`all`); the work logs can be a day behind, so always.
async function _prjRead(names, all){
  const out = {}, L = _prjUniq(names).slice(0, 30);
  await Promise.all(PRJ_COLS.filter(c => !c.inside && (all || !c.live)).map(async c => {
    out[c.col] = await _prjServer(c.col, [["project", "in", L]].concat(c.list ? [["projects", "array-contains-any", L]] : []));
  }));
  return out;
}
// `names`: former names; `name`: the one they become.
function prjJobs(names, name, read){
  const S = new Set(names.map(_prjN)), to = n => S.has(n) ? name : n, jobs = [], by = [];
  PRJ_COLS.forEach(C => {
    const here = Array.isArray(state[C.key]) ? state[C.key] : [], srv = read && read[C.col];
    let rows = srv || here;
    if(srv){                                           // a name stored with spaces, or on a line of a claim, is not found by the question
      const ids = new Set(srv.map(r => r.id));
      rows = srv.concat(here.filter(r => r && !ids.has(r.id) && (C.live ? Array.isArray(r.lines) || r.project !== _prjN(r.project) : r.project != null && r.project !== _prjN(r.project))));
    }
    let n = 0;
    rows.forEach(r => { const p = r && r.id && prjPatch(C.col, r, to); if(p){ jobs.push({col:C.col, id:r.id, patch:p}); n++; } });
    if(n) by.push({lb:C.lb, n});
  });
  return {jobs, by};
}
// The clients of a project, on their records and their accounts. keep = the old name stays beside the new one.
async function _prjClients(names, name, keep){
  const F = window.__fb, S = new Set(names.map(_prjN)), rows = async c => { const o = []; (await _prjSure(F.getDocsFromServer(F.collection(F.db, c)))).forEach(d => o.push({id:d.id, ...d.data()})); return o; };
  let C = await rows("clients"), n = 0;
  for(const c of C){
    const L = Array.isArray(c.projects) ? c.projects : []; if(!L.some(p => S.has(_prjN(p)))) continue;
    const next = _prjUniq(L.flatMap(p => S.has(_prjN(p)) ? (keep ? [p, name] : [name]) : [p]));
    n++;
    if(next.join("\n") !== L.join("\n")) await _prjSure(F.updateDoc(F.doc(F.db, "clients", c.id), {projects:next}));
    c.projects = next;
  }
  if(n) for(const w of clientAccessWants(await rows("users"), C)) await _prjSure(F.updateDoc(F.doc(F.db, "users", w.id), w.patch));
  return n;
}
function _prjNotReady(){
  if(isOffline()) return "Connect to the internet first \u2014 a rename changes the records of everyone";
  const seen = window._loadedCols;
  if(typeof winAllLoaded === "function" && !winAllLoaded() || seen && ["projects", "clients", "users"].concat(PRJ_COLS.filter(c => c.live || c.win).map(c => c.col)).some(c => !seen.has(c)))
    return "\u26a0 The records are still loading on this phone \u2014 try again in a moment";
  return "";
}
function _prjLocal(id, ch){
  state.projects = (state.projects || []).map(p => { if(p.id !== id) return p; const q = {...p, ...ch}; if(ch.moving === null) delete q.moving; return q; });
}

let _prjBusy = false;
// Steps 1, 3 and 4 for a project that already has its new name. Gives {done, left}.
async function _prjMove(id){
  const p0 = (state.projects || []).find(x => x.id === id), name = _prjN(p0.name);
  const now = new Set((state.projects || []).map(x => _prjN(x.name))), names = (p0.was || []).filter(w => _prjN(w) && !now.has(_prjN(w)));
  const {db, doc, updateDoc, deleteField} = window.__fb; let done = 0, left = 0;
  if(names.length){
    await _prjClients(names, name, true);
    // The rows are read here, not taken from the count: the question may have stood open for minutes.
    let cut = false;                                   // the connection went: the rest is not tried, or each would wait in turn
    const put = async j => { if(cut) throw new Error("no connection"); try{ await _prjSure(updateDoc(doc(db, j.col, j.id), j.patch)); }catch(e){ if(/no answer/.test((e && e.message) || "")) cut = true; throw e; } };
    for(let turn = 0; turn < 3; turn++){
      const J = prjJobs(names, name, await _prjRead(names, turn > 0)).jobs;
      left = J.length; if(!left) break;
      if(turn === 2) break;                            // what the server still shows after two rounds waits for "Finish"
      const r = await runBulk("prj-rename", J, put, "Updating");
      if(!r) throw new Error("another update is running");
      done += r.done;
      if(r.failed){ left = r.failed; break; }
    }
    if(left) return {done, left};
    await _prjClients(names, name, false);
  }
  await _prjSure(updateDoc(doc(db, "projects", id), {moving:deleteField()}));
  _prjLocal(id, {moving:null});
  return {done, left:0};
}
const _prjRecs = n => `${n} record${n === 1 ? "" : "s"}`;

// A name another project had: its late records would no longer find their way.
async function _prjTake(name, id){
  const had = (state.projects || []).filter(p => p.id !== id && (p.was || []).map(_prjN).includes(name));
  if(!had.length) return true;
  const why = _prjNotReady(); if(why){ toast(why); return false; }
  const Y = had[0], n = prjJobs([name], _prjN(Y.name), await _prjRead([name], true)).jobs.length;
  if(Y.moving || n){ toast(`\u26a0 ${_plcQ(name)} is the former name of ${_plcQ(Y.name)}, and ${n ? _prjRecs(n) + " still carr" + (n === 1 ? "ies" : "y") + " it" : "its rename is not finished"}. Press \u201cFinish\u201d in Projects first.`, 9000); return false; }
  if(!await uiConfirm(`${_plcQ(name)} is the former name of ${_plcQ(Y.name)}\n\nUse it for another project? Records that still arrive with this name, from a phone that was offline for example, will then belong to the new one.`, {okText:"Use it", danger:false})) return false;
  const {db, doc, updateDoc} = window.__fb;
  for(const y of had){ const was = y.was.filter(w => _prjN(w) !== name); await _prjSure(updateDoc(doc(db, "projects", y.id), {was})); _prjLocal(y.id, {was}); }
  return true;
}
// Before a NEW project is saved.
async function projNameFree(name){
  try{ return await _prjTake(_prjN(name), null); }
  catch(e){ console.warn("project name:", e); toast("\u26a0 The name could not be checked \u2014 try again when the connection is better"); return false; }
}
// Called by saveProj(). Gives null (nothing was renamed) or {done, left}.
async function projRename(id, newName){
  if(!isAdmin()){ toast("Admin only"); return null; }
  if(_prjBusy){ toast("Already working on it, please wait"); return null; }
  const why = _prjNotReady(); if(why){ toast(why); return null; }
  const p0 = (state.projects || []).find(p => p.id === id), name = _prjN(newName), old = p0 && _prjN(p0.name);
  if(!p0 || !name || name === old) return null;
  const F = window.__fb, names = _prjUniq([p0.name, old].concat(p0.was || []).filter(w => _prjN(w) && _prjN(w) !== name));
  _prjBusy = true;
  try{
    let J, own;
    try{
      if(!await _prjTake(name, id)) return null;
      toast("Counting the records\u2026");
      if((await _prjServer("projects", [["name", "==", name]])).some(p => p.id !== id)){ toast("\u26a0 A project with this name already exists"); return null; }
      const others = new Set((state.projects || []).filter(p => p.id !== id).map(p => _prjN(p.name)));
      J = prjJobs(names.filter(w => !others.has(_prjN(w))), name, await _prjRead(names));
      own = (p0.was || []).map(_prjN).includes(name) ? 0 : prjJobs([name], name + "\u0001", await _prjRead([name])).jobs.length;
    }catch(e){ console.warn("rename:", e); toast("\u26a0 The records could not be read \u2014 check the connection and try again. Nothing was changed."); return null; }
    const n = J.jobs.length, cl = (state.clients || []).filter(c => (c.projects || []).map(_prjN).includes(old));
    const msg = `Rename ${_plcQ(old)} to ${_plcQ(name)}?\n\n` + (n ? `${_prjRecs(n)} will carry the new name, approved and issued ones too:\n${J.by.map(b => `\u00b7 ${b.lb}: ${b.n}`).join("\n")}` : "No record uses the old name yet.")
      + (cl.length ? `\n\nThe client keeps the project: ${cl.map(c => _plcQ(c.name)).join(", ")}` : "")
      + (own ? `\n\n${_prjRecs(own)} already carr${own === 1 ? "ies" : "y"} the name ${_plcQ(name)} and will belong to this project too. They cannot be told apart afterwards.` : "")
      + "\n\nDocuments already exported (PDF, Word, Excel) stay as they are." + (n ? " Keep the app open until it says it is done." : "");
    if(!await uiConfirm(msg, {okText:"Rename", danger:false})) return null;
    toast("Renaming\u2026", 6000);
    let was;
    try{
      await _prjClients([p0.name, old], name, true);
      const ref = F.doc(F.db, "projects", id);
      await _prjSure(F.runTransaction(F.db, async tx => {
        const s = await tx.get(ref), d = s.exists() ? s.data() : null;
        if(!d || _prjN(d.name) !== old) throw new Error("changed");
        was = _prjUniq((Array.isArray(d.was) ? d.was : []).map(_prjN).concat([old], d.name !== old ? [d.name] : [])).filter(w => w && w !== name).slice(-PRJ_WAS_MAX);
        tx.update(ref, {name, was, moving:true});
      }));
    }catch(e){
      console.warn("rename:", e);
      // Did it go through all the same? If not, the client's list goes back as it was.
      try{
        const s = await _prjSure(F.getDoc(F.doc(F.db, "projects", id)));
        if(s.exists() && _prjN(s.data().name) !== name) await _prjClients([name], old, false);
      }catch(_){}
      toast(e && e.message === "changed" ? "\u26a0 Someone else changed this project meanwhile \u2014 nothing was renamed. Try again." : "\u26a0 The new name could not be saved, so no record was changed: " + ((e && e.message) || e), 8000);
      return null;
    }
    _prjLocal(id, {name, was, moving:true}); prjOnProjects();
    let r; try{ r = await _prjMove(id); }catch(e){ console.warn("rename:", e); r = {done:0, left:-1}; }
    return r;
  } finally { _prjBusy = false; }
}
// "Finish": a rename cut short, or records a phone sent in later.
window.projFinish = async function(id){
  if(!isAdmin()) return toast("Admin only");
  if(_prjBusy) return toast("Already working on it, please wait");
  const why = _prjNotReady(); if(why) return toast(why);
  const p = (state.projects || []).find(x => x.id === id); if(!p) return;
  _prjBusy = true; toast("Updating the records\u2026", 6000);
  let r; try{ r = await _prjMove(id); }catch(e){ console.warn("rename:", e); r = {done:0, left:-1}; } finally { _prjBusy = false; }
  prjSay(p.name, r); render();
};
function prjSay(name, r){
  if(r.left) toast(`\u26a0 ${_plcQ(name)} is saved, but ${r.left > 0 ? _prjRecs(r.left) + " could not be updated" : "the connection was lost on the way"}. Press \u201cFinish\u201d at the top of Projects.`, 9000);
  else saveToast(`${_plcQ(name)} \u2713${r.done ? ` \u2014 ${_prjRecs(r.done)} updated` : ""}`);
}

// Projects whose rename is not finished, or whose records still carry a former name.
let _prjLeftMemo = null;
function prjLeft(){
  if(!isAdmin()) return [];
  const src = PRJ_COLS.filter(c => c.key).map(c => state[c.key]).concat([state.projects, state.clients]);
  if(_prjLeftMemo && src.every((x, i) => x === _prjLeftMemo.src[i])) return _prjLeftMemo.out;
  const m = prjFormer(), out = [];
  (state.projects || []).forEach(p => {
    const names = (p.was || []).map(_prjN).filter(w => m.get(w) === _prjN(p.name));
    if(!names.length && !p.moving) return;
    const n = names.length ? prjJobs(names, _prjN(p.name)).jobs.length + (state.clients || []).filter(c => (c.projects || []).some(x => names.includes(_prjN(x)))).length : 0;
    if(n || p.moving) out.push({p, n});
  });
  _prjLeftMemo = {src, out};
  return out;
}
function prjLeftBar(){
  let L = []; try{ L = _prjBusy ? [] : prjLeft(); }catch(e){}
  return L.map(x => `<div class="plc-left"><span>\u26a0 <b>${escapeHtml(x.p.name)}</b>: ${x.n ? `${_prjRecs(x.n)} still carr${x.n === 1 ? "ies" : "y"} its former name.` : "its rename is not finished."}</span><button type="button" class="btn btn-sm" onclick="projFinish(${jsArg(x.p.id)})">Finish</button></div>`).join("");
}
Object.assign(window, {PRJ_COLS, prjFormer, prjNow, prjFind, prjPatch, prjOnSave, prjFixForm, prjOnProjects, prjJobs, projNameFree, projRename, prjSay, prjLeft, prjLeftBar});
