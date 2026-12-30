// ═════════════════════════════════════════════════════════════════════
//  BOARD — one Kanban for work items, client requests and tasks (v277)
// ═════════════════════════════════════════════════════════════════════
// Columns are the company's own status lists; cards are the live records.
// The board keeps no status of its own:
//   • a work item sits in the column of its latest visit, or of its latest
//     move made here — recorded on the item's last entry (`wiMoves`), so the
//     job's history shows the move and no hours are invented;
//   • a client request sits in the column of its status;
//   • a task sits in Awaiting confirm / Confirmed / In progress / Done.
// Tap a card to see what can be done with it; on a desktop, drag it.
// Who may move what is the same rule as everywhere else: managers move
// requests, the people on a job (or a manager) move the job, and a task
// follows its own lifecycle rules (taskCanMove).

const BD_STALL_DAYS = 14;     // the dashboard's "stalled" threshold
const BD_COL_CAP    = 30;     // cards drawn per column before "Show all"

window._bdSrc  = window._bdSrc  || "";
window._bdF    = window._bdF    || {mine:false, late:false, project:"", person:"", q:""};
window._bdOpen = window._bdOpen || {};     // closed columns unfolded by the user
window._bdAll  = window._bdAll  || {};     // columns showing every card

function _bdDayNum(ymd){
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(ymd || ""));
  return m ? Math.round(Date.UTC(+m[1], +m[2] - 1, +m[3]) / 864e5) : null;
}
function _bdAge(ymd){
  const a = _bdDayNum(ymd), b = _bdDayNum(today());
  return (a === null || b === null) ? null : Math.max(0, b - a);
}
function _bdMe(){ return (state.profile && (state.profile.employeeName || state.profile.name)) || ""; }
function _bdInit(n){
  const p = String(n || "").trim().split(/\s+/).filter(Boolean);
  return ((p[0] || "?")[0] + (p.length > 1 ? p[p.length - 1][0] : "")).toUpperCase();
}
// One colour per kind of status, whatever the company named it.
// v339: the shared status set (statusKind / statusColor, 01-core.js), so a
// column reads the same colour as the same status on every other screen.
function _bdTone(name){ return statusColor(statusKind(name)); }
function bdSources(){
  const out = [{id:"work", ic:"\u{1F9F5}", lb:"Work items"}];
  if(isHR()) out.push({id:"req", ic:"\u{1F4E8}", lb:"Requests"});
  out.push({id:"task", ic:"\u{1F4CB}", lb:"Tasks"});
  return out;
}
// Columns in the company's order with the open ones first. A status found on
// a record but missing from the list still gets a column, so nothing hides.
function _bdCols(names, cards, isClosed){
  const canon = Object.create(null);
  names.forEach(n => { canon[String(n).trim().toLowerCase()] = n; });
  cards.forEach(c => { const k = String(c.col || "").trim().toLowerCase(); if(canon[k]) c.col = canon[k]; });
  const all = names.slice();
  cards.forEach(c => { if(!all.includes(c.col)) all.push(c.col); });
  const open = all.filter(n => !isClosed(n)), closed = all.filter(n => isClosed(n));
  return open.concat(closed).map(n => ({key:n, label:n, closed:!!isClosed(n)}));
}
function _bdIndex(rows, key){
  const m = Object.create(null);
  (rows || []).forEach(r => { const k = r && r[key]; if(k) (m[k] = m[k] || []).push(r); });
  return m;
}
const _bdSum = list => (list || []).reduce((a, x) => a + (Number(x && x.duration) || 0), 0);

// ── Sources ──────────────────────────────────────────────────────────────
function _bdWork(){
  const me = _bdMe();
  const items = buildWorkItems(visibleRows(state.daily || []));
  const cards = []; let quiet = 0;
  items.forEach(w => {
    if(w.unclassified){ quiet++; return; }
    const age = _bdAge(w.lastDate);
    const reqId = w.entries.map(e => e.requestId).filter(Boolean).pop() || "";
    cards.push({src:"work", id:w.key, col:w.status, title:w.title, sub:w.scopeLabel,
      project:String(w.project || "").trim(), projects:[...new Set([].concat(...w.entries.map(projectList)))], people:w.employees, mine:w.employees.includes(me),
      hours:w.hours, visits:w.visits, date:w.lastDate, age,
      stalled:!w.closed && age !== null && age >= BD_STALL_DAYS, overdue:false, risk:false,
      moved:!!w.moved, reqId, raw:w});
  });
  return {cols:_bdCols(getTaskStatuses(), cards, isClosedStatus), cards,
    note: quiet ? `${quiet} older entr${quiet === 1 ? "y has" : "ies have"} no task status, so ${quiet === 1 ? "it is" : "they are"} not on the board.` : ""};
}
function _bdReq(){
  const uid = state.profile && state.profile.uid;
  const tIdx = _bdIndex(state.tasks, "requestId"), vIdx = _bdIndex(state.daily, "requestId");
  const list = getReqStatusList();
  const lbl = Object.create(null); list.forEach(o => { lbl[o.value] = o.label; });
  const init = reqInitialStatus();
  const cards = (state.clientRequests || []).map(r => {
    const e = slaEval(r);
    const ts = tIdx[r.id] || [], vs = vIdx[r.id] || [];
    const made = tsDay(r.createdAt);
    return {src:"req", id:r.id, col:String(r.status || init), title:r.title || "Request",
      sub:[r.clientName, r.project, r.site].filter(Boolean).join(" › "),
      project:String(r.project || "").trim(), people:[...new Set(ts.map(t => t.assignedTo).filter(Boolean))],
      mine:ts.some(t => t.assignedToUid === uid), hours:_bdSum(vs), visits:vs.length,
      date:made, age:_bdAge(made), stalled:false,
      overdue:!!(e && e.open && e.level === "breached"), risk:!!(e && e.open && e.level === "atRisk"),
      moved:false, raw:r};
  });
  const cols = _bdCols(list.map(o => o.value), cards, s => REQ_FINAL_RE.test(String(s || "")));
  cols.forEach(c => { c.label = lbl[c.key] || prettyStatus(c.key); });
  return {cols, cards, note:""};
}
function _bdTask(){
  const uid = state.profile && state.profile.uid;
  const all = isHR() ? (state.tasks || []) : (state.tasks || []).filter(t => t.assignedToUid === uid || t.assignedByUid === uid);
  const vIdx = _bdIndex(state.daily, "taskId");
  const rq = Object.create(null); (state.clientRequests || []).forEach(r => { rq[r.id] = r; });
  const cards = all.map(t => {
    const st = taskStatusOf(t), r = t.requestId ? rq[t.requestId] : null;
    const vs = vIdx[t.id] || [];
    const age = _bdAge(tsDay(t.startedAt || t.confirmedAt || t.createdAt));
    // v370: idle since its last visit. A task worked on every day read "Idle 21 d", three weeks after its start
    const seen = _bdAge(vs.reduce((a, x) => String(x.date || "") > a ? String(x.date) : a, "")), idle = seen === null || age === null ? age : Math.min(age, seen);
    const e = r ? slaEval(r) : null;
    return {src:"task", id:t.id, col:st, title:t.title || "Task",
      sub:[t.clientName, t.assignedTo ? "→ " + t.assignedTo : ""].filter(Boolean).join(" · "),
      project:r ? String(r.project || "").trim() : "", people:[t.assignedTo].filter(Boolean),
      mine:t.assignedToUid === uid, hours:_bdSum(vs), visits:vs.length,
      date:tsDay(t.createdAt), age, idle,
      stalled:st !== "done" && idle !== null && idle >= BD_STALL_DAYS,
      overdue:!!(st !== "done" && e && e.open && e.level === "breached"), risk:false, moved:false, raw:t};
  });
  return {cols:TASK_FLOW.map(f => ({key:f.v, label:f.lb, closed:f.v === "done"})), cards, note:""};
}

// ── Filters ──────────────────────────────────────────────────────────────
// v370: a job shared between projects ("A, B") is on the board of each one; it stood under a project named "A, B" only
function _bdProjs(c){ return c.projects || [c.project].filter(Boolean); }
function _bdPass(c, F, q){
  if(F.mine && !c.mine) return false;
  if(F.late && !(c.overdue || c.stalled)) return false;
  if(F.project && !_bdProjs(c).includes(F.project)) return false;
  if(F.person && !(c.people || []).includes(F.person)) return false;
  if(q && !`${c.title} ${c.sub} ${(c.people || []).join(" ")}`.toLowerCase().includes(q)) return false;
  return true;
}
window.bdSet = function(k, v){ window._bdF[k] = v; render(); };
window.bdSrc = function(id){
  window._bdSrc = id;
  window._bdF.project = ""; window._bdF.person = "";
  window.__navFade = true;
  render();
};
window.bdClear = function(){ window._bdF = {mine:false, late:false, project:"", person:"", q:""}; render(); };
window.bdToggleCol = function(j){
  const c = (window._bdColIdx || [])[j]; if(!c) return;
  const k = window._bdSrc + "|" + c.key;
  window._bdOpen[k] = !window._bdOpen[k];
  render();
};
window.bdShowAll = function(j){
  const c = (window._bdColIdx || [])[j]; if(!c) return;
  window._bdAll[window._bdSrc + "|" + c.key] = true;
  render();
};
window.bdJump = function(j){
  const el = document.querySelector(`[data-bdcol="${j}"]`);
  if(el) el.scrollIntoView({behavior:"smooth", block:"nearest", inline:"start"});
};

// ── Drawing ──────────────────────────────────────────────────────────────
function _bdAgeLabel(c){
  if(c.age === null || c.age === undefined) return "";
  if(c.src === "work") return c.age === 0 ? "today" : c.age === 1 ? "yesterday" : c.age + " d ago";
  return c.age === 0 ? "new today" : c.age + " d old";
}
function _bdCard(c, dnd){
  const i = window._bdIdx.push(c) - 1;
  const ppl = (c.people || []);
  const av = ppl.slice(0, 3).map(n => `<span class="bd-av" title="${escapeHtml(n)}">${escapeHtml(_bdInit(n))}</span>`).join("")
           + (ppl.length > 3 ? `<span class="bd-av bd-av-more">+${ppl.length - 3}</span>` : "");
  const meta = [c.visits ? `\u{1F527} ${c.visits}` : "", c.hours ? fmtHM(c.hours) : "", _bdAgeLabel(c)].filter(Boolean).join(" · ");
  const flags = [
    // A request card already carries the SLA chip; the flag would say it twice.
    (c.overdue && c.src !== "req") ? `<span class="bd-flag late">${c.src === "task" ? "Request past SLA" : "SLA breached"}</span>` : "",
    (!c.overdue && c.risk && c.src !== "req") ? `<span class="bd-flag risk">At risk</span>` : "",
    c.stalled ? `<span class="bd-flag stall">Idle ${c.idle == null ? c.age : c.idle} d</span>` : "",
    c.moved ? `<span class="bd-flag moved" title="Moved on the board, not by a visit">Moved</span>` : "",
    (c.src === "work" && c.reqId) ? `<span class="bd-flag req" title="Work for a client request">\u{1F4E8} Request</span>` : "",
  ].join("");
  return `<article class="bd-card${c.overdue ? " is-late" : c.stalled ? " is-stall" : ""}" ${dnd ? `draggable="true" ondragstart="bdDrag(event,${i})"` : ""} onclick="bdOpen(${i})" tabindex="0" role="button" onkeydown="if(event.key==='Enter'){event.preventDefault();bdOpen(${i})}">
    <div class="bd-card-t">${escapeHtml(c.title)}</div>
    ${c.sub ? `<div class="bd-card-s">${escapeHtml(c.sub)}</div>` : ""}
    ${c.src === "req" ? `<div class="bd-card-sla">${slaChip(c.raw)}</div>` : ""}
    <div class="bd-card-m"><span class="bd-ppl">${av}</span><span class="bd-meta">${meta}</span></div>
    ${flags ? `<div class="bd-flags">${flags}</div>` : ""}
  </article>`;
}
function renderBoard(){
  const srcs = bdSources();
  if(!srcs.some(s => s.id === window._bdSrc)) window._bdSrc = srcs[0].id;
  const src = window._bdSrc, F = window._bdF;
  let data;
  try{ data = src === "req" ? _bdReq() : src === "task" ? _bdTask() : _bdWork(); }
  catch(e){
    console.error("Board:", e);
    return `<div class="card"><div class="empty">The board could not be drawn: ${escapeHtml((e && e.message) || String(e))}</div></div>`;
  }
  const q = String(F.q || "").trim().toLowerCase();
  const shown = data.cards.filter(c => _bdPass(c, F, q));
  const byCol = Object.create(null);
  data.cols.forEach(c => { byCol[c.key] = []; });
  shown.forEach(c => { (byCol[c.col] = byCol[c.col] || []).push(c); });
  data.cols.forEach(col => {
    (byCol[col.key] || []).sort((a, b) => col.closed
      ? String(b.date).localeCompare(String(a.date))
      : ((b.overdue - a.overdue) || (b.stalled - a.stalled) || (b.risk - a.risk) || String(b.date).localeCompare(String(a.date))));
  });
  window._bdIdx = [];
  window._bdColIdx = data.cols;
  const dnd = !!(window.matchMedia && window.matchMedia("(pointer:fine)").matches);
  const closedKey = Object.create(null); data.cols.forEach(c => { closedKey[c.key] = c.closed; });
  const openN = shown.filter(c => !closedKey[c.col]).length;
  const lateN = shown.filter(c => !closedKey[c.col] && (c.overdue || c.stalled)).length;
  const hrs = shown.reduce((a, c) => a + (Number(c.hours) || 0), 0);
  const projects = [...new Set([].concat(...data.cards.map(_bdProjs)))].sort();
  const people = [...new Set([].concat(...data.cards.map(c => c.people || [])).filter(Boolean))].sort();
  const filtered = F.mine || F.late || F.project || F.person || q;
  const showMine = isHR() || src === "task";
  const lateLb = src === "req" ? "SLA breached" : "Late / idle";

  const head = `<div class="card bd-head">
    <div class="bd-title">
      <span class="bd-h1">\u{1F5C2}️ Board</span>
      <span class="bd-sum">${openN} open${lateN ? ` · <b class="bd-sum-late">${lateN} ${src === "req" ? "breached" : "late or idle"}</b>` : ""}${hrs ? ` · ${escapeHtml(fmtHM(hrs))} logged` : ""}</span>
    </div>
    <div class="bd-seg" role="tablist">${srcs.map(s => `<button role="tab" aria-selected="${s.id === src}" class="${s.id === src ? "on" : ""}" onclick="bdSrc('${s.id}')">${s.ic} ${s.lb}</button>`).join("")}</div>
    <div class="bd-filters">
      ${showMine ? `<button class="bd-chip${F.mine ? " on" : ""}" onclick="bdSet('mine',${!F.mine})">\u{1F464} Mine</button>` : ""}
      <button class="bd-chip${F.late ? " on" : ""}" onclick="bdSet('late',${!F.late})">⏰ ${lateLb}</button>
      ${projects.length > 1 ? `<select class="bd-sel" onchange="bdSet('project',this.value)" aria-label="Project"><option value="">All projects</option>${projects.map(p => `<option value="${escapeHtml(p)}" ${p === F.project ? "selected" : ""}>${escapeHtml(p)}</option>`).join("")}</select>` : ""}
      ${(isHR() && people.length > 1) ? `<select class="bd-sel" onchange="bdSet('person',this.value)" aria-label="Engineer"><option value="">Everyone</option>${people.map(p => `<option value="${escapeHtml(p)}" ${p === F.person ? "selected" : ""}>${escapeHtml(p)}</option>`).join("")}</select>` : ""}
      <input class="bd-q" type="search" placeholder="Search…" value="${escapeHtml(F.q || "")}" onchange="bdSet('q',this.value)" aria-label="Search the board">
      ${filtered ? `<button class="bd-chip bd-clear" onclick="bdClear()">✕ Clear</button>` : ""}
    </div>
    ${data.note ? `<div class="bd-note">${escapeHtml(data.note)}</div>` : ""}
  </div>`;

  if(!data.cards.length){
    const what = src === "req" ? "client requests" : src === "task" ? "tasks" : "work items";
    return head + `<div class="card"><div class="empty empty2"><span class="e-ic">\u{1F5C2}️</span><div class="e-t">No ${what} yet</div><div class="e-m">${src === "work" ? "Work items appear here as soon as a Daily Log entry carries a task status." : src === "task" ? "Tasks assigned to you, or by you, appear here." : "Requests clients raise appear here."}</div></div></div>`;
  }

  const jump = `<div class="bd-jump no-swipe">${data.cols.map((col, j) => {
    const n = (byCol[col.key] || []).length;
    return `<button onclick="bdJump(${j})" style="--c:${_bdTone(col.key)}"><i></i>${escapeHtml(col.label)} <b>${n}</b></button>`;
  }).join("")}</div>`;

  const cols = data.cols.map((col, j) => {
    const list = byCol[col.key] || [];
    const k = src + "|" + col.key;
    const tone = _bdTone(col.key);
    const drop = dnd ? `ondragover="bdOver(event)" ondragleave="bdLeave(event)" ondrop="bdDrop(event,${j})"` : "";
    if(col.closed && !window._bdOpen[k]){
      return `<section class="bd-col bd-col-x" data-bdcol="${j}" style="--c:${tone}" ${drop}>
        <button class="bd-col-xb" onclick="bdToggleCol(${j})" title="Show ${escapeHtml(col.label)}"><b>${list.length}</b><span>${escapeHtml(col.label)}</span></button>
      </section>`;
    }
    const cap = window._bdAll[k] ? list.length : BD_COL_CAP;
    const colHrs = list.reduce((a, c) => a + (Number(c.hours) || 0), 0);
    return `<section class="bd-col" data-bdcol="${j}" style="--c:${tone}" ${drop}>
      <header class="bd-col-h">
        <span class="bd-col-t">${escapeHtml(col.label)}</span><span class="bd-col-n">${list.length}</span>
        ${colHrs ? `<span class="bd-col-hrs">${escapeHtml(fmtHM(colHrs))}</span>` : ""}
        ${col.closed ? `<button class="bd-col-c" onclick="bdToggleCol(${j})" title="Fold this column" aria-label="Fold">‹</button>` : ""}
      </header>
      <div class="bd-col-b">
        ${list.length ? list.slice(0, cap).map(c => _bdCard(c, dnd)).join("") : `<div class="bd-empty">${filtered ? "Nothing matches" : "Nothing here"}</div>`}
        ${list.length > cap ? `<button class="bd-more" onclick="bdShowAll(${j})">Show all ${list.length}</button>` : ""}
      </div>
    </section>`;
  }).join("");

  return head + jump + `<div class="bd-wrap"><div class="bd-cols no-swipe" id="bdCols" data-keepx="bd-${src}">${cols}</div></div>`;
}

// ── Acting on a card ─────────────────────────────────────────────────────
function _bdCanMoveWork(w){
  if(isHR()) return true;
  const me = _bdMe();
  return !!me && (w.employees || []).includes(me);
}
// The columns this card may go to, for this user.
function _bdTargets(c){
  const cols = window._bdColIdx || [];
  if(c.src === "task") return cols.filter(x => x.key !== c.col && taskCanMove(c.raw, x.key));
  if(c.src === "req")  return isHR() ? cols.filter(x => x.key !== c.col) : [];
  return _bdCanMoveWork(c.raw) ? cols.filter(x => x.key !== c.col) : [];
}
function _bdColLabel(key){ const c = (window._bdColIdx || []).find(x => x.key === key); return c ? c.label : key; }
function _bdDesc(c){
  const lines = [];
  if(c.sub) lines.push(c.sub);
  const st = _bdColLabel(c.col);
  if(c.src === "work"){
    lines.push(`${st} · ${c.visits} visit${c.visits === 1 ? "" : "s"} · ${fmtHM(c.hours)}`);
    lines.push(`Last visit ${fmtDate(c.date)}${(c.people || []).length ? " · " + c.people.join(", ") : ""}`);
  } else if(c.src === "req"){
    lines.push(`${st} · raised ${fmtDate(c.date)}`);
    if((c.people || []).length) lines.push("Assigned: " + c.people.join(", "));
    if(c.visits) lines.push(`${c.visits} visit${c.visits === 1 ? "" : "s"} · ${fmtHM(c.hours)}`);
  } else {
    lines.push(`${st} · given ${fmtDate(c.date)}${c.raw.assignedBy ? " by " + c.raw.assignedBy : ""}`);
    if(c.visits) lines.push(`${c.visits} visit${c.visits === 1 ? "" : "s"} · ${fmtHM(c.hours)}`);
  }
  return lines.join("\n");
}
window.bdOpen = async function(i){
  const c = (window._bdIdx || [])[i];
  if(!c) return;
  const targets = _bdTargets(c);
  const closed = !!((window._bdColIdx || []).find(x => x.key === c.col) || {}).closed;
  const acts = [];
  if(c.src === "task"){
    targets.forEach(x => acts.push({v:"mv:" + x.key, label:"→ " + x.label, primary:!x.closed && x.key !== "pending"}));
    if(!targets.length) acts.push({v:"none", label:"⇄ Move", disabled:true, note:"Only the person given the task, whoever assigned it, or an admin"});
  } else {
    acts.push({v:"move", label:"⇄ Move to…", primary:true, disabled:!targets.length,
      note:targets.length ? "" : (c.src === "req" ? "Managers move requests" : "Only the people on this job, or a manager")});
  }
  if(c.src === "req" && !closed && !(state.tasks || []).some(t => t.requestId === c.id) && canAssignTasks())
    acts.push({v:"assign", label:"\u{1F464} Assign an engineer"});
  const canLog = c.src !== "task" || c.raw.assignedToUid === (state.profile && state.profile.uid) || isHR();
  if(canLog && !closed && typeof dailyStartFrom === "function") acts.push({v:"visit", label:"\u{1F527} Log a visit"});
  acts.push({v:"open", label:c.src === "work" ? "\u{1F4C4} Open its entries" : c.src === "req" ? "\u{1F4E8} Open in Requests" : "\u{1F4CB} Open in My Tasks"});
  const v = await uiChoose(_bdDesc(c), acts, {title:c.title});
  if(!v || v === "none") return;
  if(v === "move"){
    const to = await uiChoose(`Now in: ${_bdColLabel(c.col)}`, targets.map(x => ({v:x.key, label:x.label})), {title:"Move to"});
    if(to) await bdMove(c, to);
  }
  else if(v.indexOf("mv:") === 0) await bdMove(c, v.slice(3));
  else if(v === "assign") openAssignTask(c.id);
  else if(v === "visit") _bdLogVisit(c);
  else if(v === "open") _bdOpenRecord(c);
};
async function bdMove(c, to){
  if(!c || !to || to === c.col) return;
  if(!_bdTargets(c).some(x => x.key === to)) return toast("⚠ This card can't be moved there by you");
  if(c.src === "task") return taskSetStatus(c.id, to);
  if(c.src === "req"){
    if(!(await updateRequestStatus(c.id, to))) return;   // v342: refused — the card stays where it is
    const r = (state.clientRequests || []).find(x => x.id === c.id);
    if(r) r.status = to;                       // shown now; the snapshot confirms it
    render();
    return;
  }
  return bdMoveWork(c.raw, to);
}
// A job moved without a visit: the move is written on its last entry.
async function bdMoveWork(w, to){
  if(!_bdCanMoveWork(w)) return toast("⚠ Only the people on this job, or a manager, can move it");
  const last = w.entries[w.entries.length - 1];
  if(!last || !last.id) return toast("⚠ This job has no saved entry to record the move on");
  if(to === w.status) return;
  const mv = {to, from:w.status, base:String(last.taskStatus || ""), at:appNow().toISOString(),
              by:_bdMe(), byUid:(state.profile && state.profile.uid) || ""};
  const list = wiMovesOf(last).concat([mv]).slice(-20);
  try{
    const {db, doc, updateDoc} = window.__fb;
    await _ackWrite(updateDoc(doc(db, "daily", last.id), {wiMoves:list}));
  }catch(e){ return toast("Move failed: " + ((e && e.message) || e)); }
  last.wiMoves = list;
  window._wiRev = (window._wiRev || 0) + 1;
  saveToast(`\u{1F9F5} ${w.title} → ${to}`);
  render();
}
function _bdLogVisit(c){
  if(typeof dailyStartFrom !== "function") return;
  if(c.src === "task") return dailyStartFrom({taskId:c.id, employee:c.raw.assignedTo || ""});
  if(c.src === "req")  return dailyStartFrom({requestId:c.id, employee:(c.people || [])[0] || ""});
  const w = c.raw, last = w.entries[w.entries.length - 1] || {};
  // A job done for a client request carries on as that request's job.
  const open = c.reqId && (state.clientRequests || []).some(r => r.id === c.reqId && !REQ_FINAL_RE.test(String(r.status || "")));
  if(open) return dailyStartFrom({requestId:c.reqId});
  return dailyStartFrom({entryId:last.id, threadId:String(w.key).indexOf("sig:") === 0 ? "" : w.key});
}
function _bdOpenRecord(c){
  if(c.src === "work"){
    const w = c.raw;
    if(typeof dashClearJumps === "function") dashClearJumps();
    window._logWiIds = w.entries.map(e => e.id).filter(Boolean);
    window._logWiLabel = [w.title, w.scopeLabel].filter(Boolean).join(" · ");
    window._logEmpFilter = ""; window._logProjFilter = "";
    switchTab("Daily Log");
    setTimeout(() => { const el = document.getElementById("dailyListTop"); if(el) el.scrollIntoView({behavior:"smooth", block:"start"}); }, 300);
    return;
  }
  if(c.src === "req"){
    if(typeof listShowAll === "function") listShowAll("requests");
    switchTab("Requests");
    setTimeout(() => {
      const el = document.getElementById("rq_" + c.id);
      if(el){ el.scrollIntoView({behavior:"smooth", block:"center"}); el.classList.add("bd-flash"); setTimeout(() => el.classList.remove("bd-flash"), 1800); }
    }, 300);
    return;
  }
  window._myTasksView = (c.raw.assignedToUid === (state.profile && state.profile.uid)) ? "inbox" : "assigned";
  switchTab("My Tasks");
}

// ── Drag and drop (desktop pointers only) ────────────────────────────────
window.bdDrag = function(ev, i){
  window._bdDragC = (window._bdIdx || [])[i];   // v347: the card itself: a redraw during the drag gives its number to another card
  try{ ev.dataTransfer.setData("text/plain", String(i)); ev.dataTransfer.effectAllowed = "move"; }catch(e){}
};
window.bdOver = function(ev){
  ev.preventDefault();
  try{ ev.dataTransfer.dropEffect = "move"; }catch(e){}
  ev.currentTarget.classList.add("bd-over");
};
window.bdLeave = function(ev){
  if(!ev.currentTarget.contains(ev.relatedTarget)) ev.currentTarget.classList.remove("bd-over");
};
window.bdDrop = async function(ev, j){
  ev.preventDefault();
  ev.currentTarget.classList.remove("bd-over");
  const c = window._bdDragC;
  window._bdDragC = null;
  const col = (window._bdColIdx || [])[j];
  if(!c || !col || col.key === c.col) return;
  await bdMove(c, col.key);
};

Object.assign(window, {renderBoard, bdSources, bdMove, bdMoveWork, _bdWork, _bdReq, _bdTask, _bdTargets, BD_STALL_DAYS});
