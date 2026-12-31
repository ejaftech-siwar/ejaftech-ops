function canAssignTasks(){
  return isAdmin() || !!(state.profile && state.profile.canAssignTasks);
}

// Badge counts shown on tabs/groups (Requests kept + new My Tasks)
function tabBadgeCount(t){
  if(t==="Requests") return pendingRequestCount();
  if(t==="My Tasks") return myPendingTaskCount();
  return 0;
}
function myPendingTaskCount(){
  const uid = state.profile && state.profile.uid;
  if(!uid) return 0;
  return (state.tasks||[]).filter(t=>t.assignedToUid===uid && t.status==="pending").length;
}

// ── Notifications core ──
function myNotifications(){
  const uid = state.profile && state.profile.uid;
  return (state.notifications||[]).filter(n=>n.toUid===uid)
    .sort((a,b)=>(b.createdAt||"").localeCompare(a.createdAt||""));
}
function unreadNotifCount(){ return myNotifications().filter(n=>!n.read).length; }

async function pushNotification(toUid, type, title, body, refId){
  if(!toUid) return;
  await fbSave("notifications",{
    toUid, type, title, body, refId: refId||"",
    read:false,
    fromName:(state.profile && (state.profile.name||state.profile.employeeName))||"",
    createdAt:new Date().toISOString(),
  });
}

// Live-refresh the header bell badge without rebuilding the shell.
function updateNotifBell(){
  const b=document.getElementById("notifBellBadge");
  if(!b) return;
  // v347: notices and alerts, as the shell counts them. With the notices alone, 15 became
  // 1, or the badge went away, each time a notice came or was read.
  const n=typeof bellCount==="function"?bellCount():unreadNotifCount();
  if(n>0){ b.style.display="flex"; b.textContent=n>99?"99+":String(n); }
  else{ b.style.display="none"; }
  const bell=document.getElementById("notifBell"); if(bell) bell.classList.toggle("ring", n>0);
}

// ── Notifications panel (bell click) ──
window.openNotifPanel=function(){
  try{
  const list=myNotifications();
  let ov=document.getElementById("notifOverlay");
  if(!ov){ ov=document.createElement("div"); ov.id="notifOverlay"; document.body.appendChild(ov); }
  ov.style.cssText="position:fixed;inset:0;background:rgba(0,0,0,0.45);z-index:9990;display:flex;align-items:flex-start;justify-content:center;padding:60px 12px 12px";
  ov.onclick=(e)=>{ if(e.target===ov) closeNotifPanel(); };
  const items = list.length ? list.map(n=>`
    <div onclick="openNotif('${n.id}')" style="padding:10px 12px;border-bottom:1px solid #eee;cursor:pointer;background:${n.read?'#fff':'var(--tEEF4FF,#EEF4FF)'}">
      <div style="display:flex;justify-content:space-between;gap:8px">
        <strong style="font-size:12px;color:var(--t03308B,#03308B)">${n.read?'':'🔵 '}${escapeHtml(n.title||'')}</strong>
        <span style="display:flex;align-items:center;gap:6px;white-space:nowrap"><span style="font-size:10px;color:#999">${escapeHtml(fmtLastSeen(n.createdAt)||'')}</span><button onclick="event.stopPropagation();deleteNotif('${n.id}')" title="Delete" style="background:#FFEBEE;color:#C62828;border:none;width:18px;height:18px;border-radius:8px;font-size:10px;font-weight:700;cursor:pointer;line-height:1">${ICN.x}</button></span>
      </div>
      <div style="font-size:11px;color:#444;margin-top:3px;line-height:1.5">${escapeHtml(n.body||'')}</div>

    </div>`).join("") : `<div style="padding:26px;text-align:center;color:#999;font-style:italic;font-size:12px">No notifications yet</div>`;
  ov.innerHTML=`<div style="background:var(--card);border-radius:12px;max-width:420px;width:100%;max-height:75vh;display:flex;flex-direction:column;overflow:hidden;box-shadow:0 10px 40px rgba(0,0,0,0.3)">
    <div style="background:linear-gradient(135deg,var(--t03308B,#03308B),var(--t2E5FA3,#2E5FA3));color:#fff;padding:12px 14px;display:flex;justify-content:space-between;align-items:center">
      <strong style="font-size:14px">🔔 Notifications & Alerts${unreadNotifCount()?` <span style="background:#C62828;padding:1px 8px;border-radius:12px;font-size:11px">${unreadNotifCount()}</span>`:''}</strong>
      <div style="display:flex;gap:6px">
        ${unreadNotifCount()?`<button onclick="markAllNotifsRead()" style="background:rgba(255,255,255,0.15);color:#fff;border:none;padding:4px 10px;border-radius:8px;font-size:10px;font-weight:700;cursor:pointer">Mark all read</button>`:''}
        ${list.length?`<button onclick="clearAllNotifs()" style="background:rgba(198,40,40,0.9);color:#fff;border:none;padding:4px 10px;border-radius:8px;font-size:10px;font-weight:700;cursor:pointer">🗑 Clear all</button>`:''}
        <button aria-label="Close" onclick="closeNotifPanel()" style="background:rgba(255,255,255,0.15);color:#fff;border:none;width:26px;height:26px;border-radius:8px;font-weight:700;cursor:pointer">${ICN.x}</button>
      </div>
    </div>
    <div style="overflow-y:auto">${(typeof alertsHTML==="function"?alertsHTML():"")}${items}</div>
  </div>`;
  }catch(err){ console.error("Notif panel error:",err); toast("Could not open notifications"); }
};
window.closeNotifPanel=function(){ const ov=document.getElementById("notifOverlay"); if(ov) ov.remove(); };

window.markNotifRead=async function(id){
  const n=(state.notifications||[]).find(x=>x.id===id);
  if(!n||n.read) return;
  n.read=true;                                   // optimistic local
  try{
    const{db,doc,updateDoc}=window.__fb;
    updateDoc(doc(db,"notifications",id),{read:true}).catch(e=>console.error(e));   // v339: not awaited (offline)
  }catch(e){ console.error(e); }
  updateNotifBell(); openNotifPanel();
};
// Tap on a notification: mark it read, then jump straight to the right tab
// (no button needed). Types without a destination just get marked read.
window.openNotif=async function(id){
  const n=(state.notifications||[]).find(x=>x.id===id);
  if(!n) return;
  if(!n.read){
    n.read=true;                                  // optimistic
    try{
      const{db,doc,updateDoc}=window.__fb;
      updateDoc(doc(db,"notifications",id),{read:true}).catch(e=>console.error(e));   // v339: not awaited (offline)
    }catch(e){ console.error(e); }
    updateNotifBell();
  }
  // Task events reach the person who assigned the task: they land on the
  // tasks they assigned, not on the inbox of tasks given to them.
  // v288: an evaluation notice opens the evaluation or the self-assessment
  if(n.type==="evaluation" && typeof evFromNotif==="function"){ closeNotifPanel(); evFromNotif(n.refId); return; }
  // v340: a material request notice opens that request
  if(n.type==="mat_request" && typeof mrOpen==="function"){ closeNotifPanel(); mrOpen(n.refId || ""); return; }
  if(n.type==="dwg_note" && typeof dwNoteFromNotif==="function"){ closeNotifPanel(); dwNoteFromNotif(n.refId); return; }      // v355
  if(/^claim_/.test(n.type||"")) window._finRepView = "claims";      // v342
  // v342: a confirmation too; it opened Requests, which an assigner who is an
  // employee cannot see, and where a manual task is not listed anyway.
  if(n.type==="task_done"||n.type==="task_confirmed") window._myTasksView = "assigned";
  if(n.type==="task_reopened") window._myTasksView = "inbox";
  if(n.type==="task_assigned") window._myTasksView = "inbox";
  const tab = (n.type==="task_assigned"||n.type==="task_done"||n.type==="task_reopened"||n.type==="task_confirmed") ? "My Tasks"
            : (n.type==="new_request") ? "Requests"
            : (n.type==="entry_approved"||n.type==="entry_returned") ? "Daily Log"      // v339
            : /^claim_/.test(n.type||"") ? "Finance Report"      // v342: an approved, returned or settled claim
            : null;
  if(tab){ closeNotifPanel(); switchTab(tab); }
  else { openNotifPanel(); }                      // just refresh the panel
};

window.markAllNotifsRead=async function(){
  const un=myNotifications().filter(n=>!n.read);
  try{
    const{db,doc,updateDoc}=window.__fb;
    for(const n of un){ n.read=true; updateDoc(doc(db,"notifications",n.id),{read:true}).catch(e=>console.error(e)); }   // v339: not awaited
  }catch(e){ console.error(e); }
  updateNotifBell(); openNotifPanel();
};
window.deleteNotif=async function(id){
  const n=(state.notifications||[]).find(x=>x.id===id);
  if(!n) return;
  state.notifications=(state.notifications||[]).filter(x=>x.id!==id);   // optimistic
  try{ await fbDelete("notifications", id); }catch(e){ console.error(e); }
  updateNotifBell(); openNotifPanel();
};
window.clearAllNotifs=async function(){
  const mine=myNotifications();
  if(!mine.length) return;
  if(!await uiConfirm(`Delete all ${mine.length} notification(s)?`)) return;
  const ids=mine.map(n=>n.id);
  state.notifications=(state.notifications||[]).filter(x=>!ids.includes(x.id));  // optimistic
  await runBulk("notifs-clear", ids, id => bulkMust(fbDelete("notifications", id)), "Deleting");
  updateNotifBell(); openNotifPanel();
};

// ── Task e-mails (reuses the app's EmailJS settings; fails silently) ──
async function _sendTaskEmail(toEmail, subject, message){
  try{
    const s=emailGetSettings();
    if(!s.enabled) return false;   // v342: "Service OFF" stops these too; they went on using the budget
    if(!s.serviceId||!s.templateId||!s.publicKey) return false;
    if(!toEmail) return false;
    try{ if(typeof emailjs==="undefined") await loadLib("emailjs"); }catch(e){ return false; }
    emailjs.init({publicKey:s.publicKey});
    await emailjs.send(s.serviceId, s.templateId, { subject, message, to_email: toEmail });
    return true;
  }catch(e){ console.error("Task email failed:", e); return false; }
}

// ── Employee directory for the cascading pickers (users with accounts) ──
// branch from user doc; dept from user doc (userDept) or matching nametag entry.
function _empDirectory(){
  const tags=state.nametagEmployees||[];
  return (state.users||[]).filter(u=>(u.role||"")!=="client").map(u=>{
    const nm=(u.employeeName||u.name||u.email||"").trim();
    const tag=tags.find(t=>(t.name||"").trim().toLowerCase()===nm.toLowerCase());
    return {
      uid:u.id, name:nm, email:u.email||"",
      branch:((u.branch||(tag&&tag.branch))||"").trim(),
      dept:((u.userDept||(tag&&tag.dept))||"").trim(),
    };
  }).filter(e=>e.name && (typeof empOnRoll!=="function" || empOnRoll(e.name)));   // v347: not someone past their last working day
}

// ── Assign-task modal (cascading Branch → Department → Employee) ──
window.openAssignTask=function(requestId){
  if(!canAssignTasks()) return toast("You don't have permission to assign tasks");
  window._assignCtx={ requestId:requestId||"", branch:"", dept:"", uid:"", desc:"", title:"" };
  _renderAssignModal();
};
window._assignSet=function(field,val){
  const c=window._assignCtx; if(!c) return;
  c[field]=val;
  if(field==="branch"){ c.dept=""; c.uid=""; }
  if(field==="dept"){ c.uid=""; }
  _renderAssignModal();
};
function _renderAssignModal(){
  const c=window._assignCtx; if(!c) return;
  const dir=_empDirectory();
  const req=c.requestId ? (state.clientRequests||[]).find(r=>r.id===c.requestId) : null;
  const branches=[...new Set(dir.map(e=>e.branch).filter(Boolean))].sort();
  const inBranch=dir.filter(e=>!c.branch||e.branch===c.branch);
  const depts=[...new Set(inBranch.map(e=>e.dept).filter(Boolean))].sort();
  const emps=inBranch.filter(e=>!c.dept||e.dept===c.dept).sort((a,b)=>a.name.localeCompare(b.name));
  let ov=document.getElementById("assignOverlay");
  if(!ov){ ov=document.createElement("div"); ov.id="assignOverlay"; document.body.appendChild(ov); }
  ov.style.cssText="position:fixed;inset:0;background:rgba(0,0,0,0.5);z-index:9991;display:flex;align-items:center;justify-content:center;padding:16px";
  ov.onclick=(e)=>{ if(e.target===ov) closeAssignModal(); };
  const inp="width:100%;padding:9px 10px;border:1px solid var(--line);border-radius:8px;font-size:13px;background:var(--card);box-sizing:border-box";
  ov.innerHTML=`<div style="background:var(--card);border-radius:12px;max-width:420px;width:100%;max-height:85vh;overflow-y:auto;box-shadow:0 10px 40px rgba(0,0,0,0.3)">
    <div style="background:linear-gradient(135deg,var(--t03308B,#03308B),var(--t2E5FA3,#2E5FA3));color:#fff;padding:12px 14px;display:flex;justify-content:space-between;align-items:center;border-radius:12px 12px 0 0">
      <strong style="font-size:14px">👤 Assign Task</strong>
      <button aria-label="Close" onclick="closeAssignModal()" style="background:rgba(255,255,255,0.15);color:#fff;border:none;width:26px;height:26px;border-radius:8px;font-weight:700;cursor:pointer">${ICN.x}</button>
    </div>
    <div style="padding:14px;display:flex;flex-direction:column;gap:10px">
      ${req
        ? `<div style="background:var(--tF0F4FF,#F0F4FF);border:1px solid var(--tB8CCE0,#B8CCE0);border-radius:8px;padding:9px 11px;font-size:12px;line-height:1.5"><strong style="color:var(--t03308B,#03308B)">🤝 ${escapeHtml(req.clientName||"")}</strong> — ${escapeHtml(req.title||"")}</div>`
        : `<div><label style="font-size:11px;font-weight:700;color:#555">📌 Task Title *</label><input value="${escapeHtml(c.title||"")}" oninput="window._assignCtx.title=this.value" placeholder="e.g. Check Gate 3 camera" style="${inp}"></div>`}
      <div><label style="font-size:11px;font-weight:700;color:#555">🏢 Branch</label>
        <select onchange="_assignSet('branch',this.value)" style="${inp}">
          <option value="">— All branches —</option>
          ${branches.map(b=>`<option value="${escapeHtml(b)}" ${b===c.branch?"selected":""}>${escapeHtml(b)}</option>`).join("")}
        </select></div>
      <div><label style="font-size:11px;font-weight:700;color:#555">🏛️ Department</label>
        <select onchange="_assignSet('dept',this.value)" style="${inp}">
          <option value="">— All departments —</option>
          ${depts.map(d=>`<option value="${escapeHtml(d)}" ${d===c.dept?"selected":""}>${escapeHtml(d)}</option>`).join("")}
        </select></div>
      <div><label style="font-size:11px;font-weight:700;color:#555">👤 Employee *</label>
        <select onchange="window._assignCtx.uid=this.value" style="${inp}">
          <option value="">— Select employee —</option>
          ${emps.map(e=>`<option value="${e.uid}" ${e.uid===c.uid?"selected":""}>${escapeHtml(e.name)}${e.dept?` · ${escapeHtml(e.dept)}`:""}${e.branch?` (${escapeHtml(e.branch)})`:""}</option>`).join("")}
        </select></div>
      <div><label style="font-size:11px;font-weight:700;color:#555">📝 Task Description *</label>
        <textarea oninput="window._assignCtx.desc=this.value" rows="3" placeholder="Describe what the employee should do..." style="${inp};resize:vertical">${escapeHtml(c.desc||"")}</textarea></div>
      <button onclick="confirmAssignTask()" style="background:var(--t03308B,#03308B);color:var(--acc,#C9A84C);border:none;padding:11px;border-radius:8px;font-weight:700;font-size:13px;cursor:pointer">👤 Assign Task</button>
    </div>
  </div>`;
}
window.closeAssignModal=function(){ const ov=document.getElementById("assignOverlay"); if(ov) ov.remove(); window._assignCtx=null; };

window.confirmAssignTask=async function(){
  const c=window._assignCtx; if(!c) return;
  const req=c.requestId ? (state.clientRequests||[]).find(r=>r.id===c.requestId) : null;
  const title=(req ? (req.title||"") : (c.title||"")).trim();
  if(!title) return toast("Task title is required");
  if(!c.uid) return toast("Please select an employee");
  if(!(c.desc||"").trim()) return toast("Task description is required");
  const emp=_empDirectory().find(e=>e.uid===c.uid);
  if(!emp) return toast("Employee not found");
  const myName=(state.profile&&(state.profile.name||state.profile.employeeName))||"Admin";
  const tid="tsk"+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
  const task={
    id:tid,
    source:req?"request":"manual",
    requestId:c.requestId||"",
    clientName:(req&&req.clientName)||"",
    title,
    description:c.desc.trim(),
    branch:emp.branch||"", dept:emp.dept||"",
    assignedTo:emp.name, assignedToUid:emp.uid,
    assignedBy:myName, assignedByUid:state.profile.uid,
    status:"pending",
    createdAt:new Date().toISOString(),
    confirmedAt:"",
  };
  if(!(await fbSave("tasks", task))) return;
  await pushNotification(emp.uid,"task_assigned","📋 New Task Assigned",
    `You have been assigned a task: "${title}" — by ${myName}`, tid);
  const emailed=await _sendTaskEmail(emp.email,
    `📋 New Task Assigned — ${title}`,
    `Hello ${emp.name},\n\nYou have been assigned a new task in Girêk:\n\nTask: ${title}\nDescription: ${task.description}\n${task.clientName?`Client: ${task.clientName}\n`:""}Assigned by: ${myName}\n\nPlease open Girêk → My Tasks and confirm the task.\n\n— EJAF Technology · Girêk`);
  closeAssignModal();
  toast(emailed ? `✓ Assigned to ${emp.name} — notified + emailed` : `✓ Assigned to ${emp.name} — in-app notification sent`);
  render();
};

// ── Employee confirms a task → notify + email the assigner ──
window.confirmTask=async function(id){
  const t=(state.tasks||[]).find(x=>x.id===id);
  if(!t) return;
  const uid=state.profile&&state.profile.uid;
  if(t.assignedToUid!==uid) return toast("Only the assigned employee can confirm");
  if(taskStatusOf(t)!=="pending") return;
  try{
    const{db,doc,updateDoc}=window.__fb;
    // Acknowledged like every other write: offline, the confirmation waits in
    // the local queue instead of holding the screen until a signal returns.
    await _ackWrite(updateDoc(doc(db,"tasks",id),{status:"confirmed",confirmedAt:new Date().toISOString()}));
  }catch(e){ return toast("Confirm failed: "+e.message); }
  const myName=(state.profile&&(state.profile.name||state.profile.employeeName))||"";
  await pushNotification(t.assignedByUid,"task_confirmed","✅ Task Confirmed",
    `${myName} confirmed the task: "${t.title}"`, id);
  const assigner=(state.users||[]).find(u=>u.id===t.assignedByUid);
  if(assigner&&assigner.email){
    await _sendTaskEmail(assigner.email,
      `✅ Task Confirmed — ${t.title}`,
      `Hello ${t.assignedBy},\n\n${myName} has CONFIRMED the task:\n\nTask: ${t.title}\n${t.clientName?`Client: ${t.clientName}\n`:""}\n— EJAF Technology · Girêk`);
  }
  toast("✓ Task confirmed");
  render();
};

// ── Delete a task: only its assigner or an admin. Assigned employee is told. ──
window.deleteTask=async function(id){
  const t=(state.tasks||[]).find(x=>x.id===id);
  if(!t) return;
  const uid=state.profile&&state.profile.uid;
  if(!(isAdmin()||t.assignedByUid===uid)) return toast("Only the assigner or an admin can delete this task");
  if(!await uiConfirm(`Delete task "${t.title}"?`)) return;
  // v347: the request was answered when an engineer took this task. The SLA read
  // that from the task alone, so tidying away a finished one turned "SLA met"
  // into "response late"; the request now keeps the time itself.
  const rq = t.requestId && t.createdAt && taskStatusOf(t)!=="pending" ? (state.clientRequests||[]).find(x=>x.id===t.requestId) : null;
  if(rq && !(rq.respondedAt && rq.respondedAt <= t.createdAt)){
    try{ const {db,doc,updateDoc} = window.__fb; await _ackWrite(updateDoc(doc(db,"clientRequests",rq.id), {respondedAt:t.createdAt})); }
    catch(e){ return toast("Delete failed: "+((e&&e.message)||e)); }
  }
  if(!(await fbDelete("tasks", id))) return;
  const myName=(state.profile&&(state.profile.name||state.profile.employeeName))||"";
  if(t.assignedToUid && t.assignedToUid!==uid){
    await pushNotification(t.assignedToUid,"task_cancelled","🗑 Task Cancelled",
      `The task "${t.title}" was cancelled by ${myName}`, "");
  }
  toast("✓ Task deleted");
  render();
};

// ── Assignment info block shown on each client-request card (staff view) ──
function miniAvatar(uid, nameFallback){
  const u=(state.users||[]).find(x=>x.id===uid);
  const nm=(u&&(u.employeeName||u.name||u.email))||nameFallback||"?";
  const ph=u&&u.photoData;
  if(ph) return `<img src="${ph}" alt="" style="width:18px;height:18px;border-radius:50%;object-fit:cover;vertical-align:-4px;margin-right:3px;border:1px solid var(--line)">`;
  return `<span style="display:inline-flex;width:18px;height:18px;border-radius:50%;background:var(--navy);color:var(--gold);font-size:9px;font-weight:700;align-items:center;justify-content:center;vertical-align:-4px;margin-right:3px">${escapeHtml(nm.charAt(0).toUpperCase())}</span>`;
}

// ═══ TASK LIFECYCLE (v277) ═══════════════════════════════════════════════
// A task used to stop at "confirmed": nobody could tell whether the work had
// started or was finished. It now runs Pending → Confirmed → In progress →
// Done. The assignee moves it on; the assigner or an admin may too, and may
// reopen it. A visit logged against the task in the Daily Log moves it by
// itself (dailyLinkSync, below).
// v339: colours from the shared status set (statusStyle, 01-core.js).
const TASK_FLOW = [
  {v:"pending",     lb:"Awaiting confirm", ic:"\u23F3",       ...statusStyle("pending")},
  {v:"confirmed",   lb:"Confirmed",        ic:"\u2705",       ...statusStyle("open")},
  {v:"in_progress", lb:"In progress",      ic:"\u2699\uFE0F", ...statusStyle("progress")},
  {v:"done",        lb:"Done",             ic:"\u{1F3C1}",    ...statusStyle("done")},
].map(f => ({...f, bar:f.fg}));
function taskStatusOf(t){
  const s = String((t && t.status) || "pending");
  return TASK_FLOW.some(x=>x.v===s) ? s : "pending";
}
function taskFlowOf(t){ const s = taskStatusOf(t); return TASK_FLOW.find(x=>x.v===s); }
function taskStatusChip(t){
  const f = taskFlowOf(t);
  return `<span style="background:${f.bg};color:${f.fg};padding:3px 10px;border-radius:12px;font-size:10px;font-weight:700;white-space:nowrap">${f.ic} ${f.lb.toUpperCase()}</span>`;
}
// Who may move a task where. Only the person given the task accepts it;
// starting, finishing and reopening are open to them, to whoever assigned it
// and to an admin; only the assigner or an admin sends it back to the start.
function taskCanMove(t, to){
  const uid = state.profile && state.profile.uid;
  const cur = taskStatusOf(t);
  if(!t || to===cur || !TASK_FLOW.some(x=>x.v===to)) return false;
  const assignee = !!uid && t.assignedToUid===uid;
  const boss = isAdmin() || (!!uid && t.assignedByUid===uid);
  if(to==="confirmed") return (assignee && cur==="pending") || (boss && cur!=="pending" && !!t.confirmedAt);
  if(to==="pending")   return boss;
  return assignee || boss;
}
async function taskSetStatus(id, to, opts){
  const o = opts || {};
  const t = (state.tasks||[]).find(x=>x.id===id);
  if(!t) return false;
  const cur = taskStatusOf(t);
  if(to===cur) return true;
  if(!o.auto && !taskCanMove(t, to)){ toast("\u26A0 You can't move this task there"); return false; }
  // Accepting a task keeps its own flow: the assigner is told and e-mailed.
  if(to==="confirmed" && cur==="pending" && !o.auto){ await confirmTask(id); return true; }
  const now = new Date().toISOString();
  const patch = {status:to, statusUpdatedAt:now, statusUpdatedBy:(state.profile&&state.profile.uid)||""};
  if(to==="in_progress"){
    if(!t.startedAt) patch.startedAt = o.at || now;
    if(!t.confirmedAt) patch.confirmedAt = o.at || now;     // starting the work accepts it
    if(t.doneAt) patch.doneAt = "";                          // reopened
  }
  if(to==="done"){
    patch.doneAt = o.at || now;
    if(!t.startedAt)   patch.startedAt   = o.startAt || o.at || now;
    if(!t.confirmedAt) patch.confirmedAt = o.startAt || o.at || now;
  }
  if(to==="confirmed"){ patch.startedAt = ""; patch.doneAt = ""; if(!t.confirmedAt) patch.confirmedAt = now; }
  if(to==="pending"){ patch.confirmedAt = ""; patch.startedAt = ""; patch.doneAt = ""; }
  try{
    const {db,doc,updateDoc} = window.__fb;
    await _ackWrite(updateDoc(doc(db,"tasks",id), patch));
  }catch(e){ toast("Task update failed: " + ((e&&e.message)||e)); return false; }
  Object.assign(t, patch);                                   // the snapshot confirms it
  const uid = state.profile && state.profile.uid;
  const myName = (state.profile&&(state.profile.name||state.profile.employeeName))||"";
  try{
    if(to==="done" && t.assignedByUid && t.assignedByUid!==uid){
      await pushNotification(t.assignedByUid,"task_done","\u{1F3C1} Task Done",
        `${o.byName||myName} finished the task: "${t.title}"`, id);
    } else if(to==="in_progress" && cur==="done" && t.assignedToUid && t.assignedToUid!==uid){
      await pushNotification(t.assignedToUid,"task_reopened","\u21A9 Task Reopened",
        `${myName} reopened the task: "${t.title}"`, id);
    }
  }catch(e){ console.error("task notification:", e); }
  const f = TASK_FLOW.find(x=>x.v===to);
  if(!o.quiet) toast(`${f.ic} ${t.title||"Task"} \u2192 ${f.lb}`);
  if(!o.noRender) render();
  return true;
}
window.taskMove   = (id,to)=>taskSetStatus(id,to);
window.startTask  = (id)=>taskSetStatus(id,"in_progress");
window.finishTask = (id)=>taskSetStatus(id,"done");
window.reopenTask = (id)=>taskSetStatus(id,"in_progress");
// Visits logged against a task, for the card: how much work it has had.
function taskVisits(t){
  // v347: from the index of visits. Reading the whole log for every card took a
  // third of a second at each redraw with some hundreds of tasks.
  const own = _visitIdx("taskId")[t.id] || [];
  return !t.requestId ? own : own.concat((_visitIdx("requestId")[t.requestId]||[]).filter(e=>e.employee===t.assignedTo && e.taskId!==t.id));
}
function taskAssignBlockHTML(r){
  const t=(state.tasks||[]).find(x=>x.requestId===r.id);
  if(t){
    return `<div style="margin-top:8px;background:#F0F7F0;border:1px solid #C8E6C9;border-radius:8px;padding:7px 10px;font-size:11px;display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap">
      <span>👤 Assigned to <strong>${escapeHtml(t.assignedTo||"")}</strong> · by ${escapeHtml(t.assignedBy||"")}</span><span style="display:flex;gap:5px;align-items:center">${taskStatusChip(t)}${(isAdmin()||t.assignedByUid===(state.profile&&state.profile.uid))?`<button onclick="deleteTask('${t.id}')" title="Delete task" style="background:#FFEBEE;color:#C62828;border:none;width:22px;height:22px;border-radius:12px;font-weight:700;cursor:pointer;font-size:11px">${ICN.del}</button>`:""}</span></div>`;
  }
  if(canAssignTasks()){
    return `<div style="margin-top:8px"><button onclick="openAssignTask('${r.id}')" style="background:var(--t03308B,#03308B);color:var(--acc,#C9A84C);border:none;padding:7px 14px;border-radius:8px;font-weight:700;font-size:11px;cursor:pointer">👤 Assign Task</button></div>`;
  }
  return "";
}

// ── Admin: grant/revoke "can assign tasks" (Users tab toggle) ──
window.toggleCanAssign=async function(userId){
  if(!isAdmin()) return toast("Admin only");
  const u=(state.users||[]).find(x=>x.id===userId); if(!u) return;
  const nv=!u.canAssignTasks;
  try{
    const{db,doc,updateDoc}=window.__fb;
    await _ackWrite(updateDoc(doc(db,"users",userId),{canAssignTasks:nv}));   // v342: answers without a connection too (and below)
    toast(nv?"✓ Can now assign tasks":"Assign-tasks permission removed");
  }catch(e){ toast("Failed: "+e.message); }
};

// ── Admin: grant/revoke "view reports" for an employee (Users tab toggle) ──
window.toggleViewReports=async function(userId){
  if(!isAdmin()) return toast("Admin only");
  const u=(state.users||[]).find(x=>x.id===userId); if(!u) return;
  const nv=!u.canViewReports;
  try{
    const{db,doc,updateDoc}=window.__fb;
    await _ackWrite(updateDoc(doc(db,"users",userId),{canViewReports:nv}));
    toast(nv?"✓ Employee can now view Reports":"Reports access removed");
  }catch(e){ toast("Failed: "+e.message); }
};

// ── Admin: show/hide operational alerts on an employee's dashboard ──
window.toggleOpsAlerts=async function(userId){
  if(!isAdmin()) return toast("Admin only");
  const u=(state.users||[]).find(x=>x.id===userId); if(!u) return;
  const nv=!u.canOpsAlerts;
  try{
    const{db,doc,updateDoc}=window.__fb;
    await _ackWrite(updateDoc(doc(db,"users",userId),{canOpsAlerts:nv}));
    toast(nv?"✓ Ops alerts now shown for this employee":"Ops alerts hidden for this employee");
  }catch(e){ toast("Failed: "+e.message); }
};

// ── My Tasks tab ──
// v292: a task raised from a client request points at the request's device on its drawing
function _taskDwChip(t){
  try{
    if(typeof dwDeviceChip!=="function") return "";
    const rq = t.requestId ? (state.clientRequests||[]).find(r=>r.id===t.requestId) : null;
    const ref = t.deviceSerial || (rq && rq.deviceSerial) || "";
    return ref ? dwDeviceChip(ref) : "";
  }catch(e){ return ""; }
}
function _taskCard(t, mineView){
  const _st = taskStatusOf(t), _fl = taskFlowOf(t);
  const _vs = taskVisits(t), _vh = _vs.reduce((a,e)=>a+Number(e.duration||0),0);
  const _uid = state.profile && state.profile.uid;
  const _boss = isAdmin() || t.assignedByUid===_uid;
  const _b = (fn,lb,bg,fg,bd)=>`<button onclick="${fn}('${t.id}')" style="background:${bg};color:${fg};border:${bd||"none"};padding:8px 14px;border-radius:8px;font-weight:700;font-size:12px;cursor:pointer">${lb}</button>`;
  const _life = [
    (_st==="confirmed" && taskCanMove(t,"in_progress")) ? _b("startTask","\u25B6 Start","#E65100","#fff") : "",
    ((_st==="in_progress" || (_st==="confirmed" && _boss && !mineView)) && taskCanMove(t,"done")) ? _b("finishTask","\u{1F3C1} Done","#1565C0","#fff") : "",
    (_st==="done" && taskCanMove(t,"in_progress")) ? _b("reopenTask","\u21A9 Reopen","var(--card)","#1565C0","1px solid var(--t90CAF9,#90CAF9)") : "",
    (_st!=="done" && (mineView || isHR()) && typeof dailyStartFrom==="function") ? `<button onclick="dailyStartFrom({taskId:'${t.id}'})" title="Open the Daily Log with this task linked" style="background:#FFF8E1;color:#7F6000;border:1px solid #C9A84C;padding:8px 12px;border-radius:8px;font-weight:700;font-size:12px;cursor:pointer">\u{1F527} Log visit</button>` : "",
  ].join("");
  return `<div class="card" style="border-left:4px solid ${_fl.bar};padding:12px 14px">
    <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;flex-wrap:wrap">
      <strong style="font-size:13px;color:var(--t03308B,#03308B)">${escapeHtml(t.title||"")}</strong>
      ${taskStatusChip(t)}
    </div>
    ${t.clientName
      ? `<div style="font-size:11px;color:#6A1B9A;font-weight:700;margin-top:3px">🤝 ${escapeHtml(t.clientName)}${t.source==="request"?" · from client request":""}</div>`
      : (t.source==="manual" ? `<div style="font-size:10px;color:#888;margin-top:3px">✍️ Manual task</div>` : "")}
    <div style="font-size:12px;color:#333;margin-top:6px;line-height:1.6;background:var(--tF8FAFF,#F8FAFF);border:1px solid var(--tE3ECF7,#E3ECF7);border-radius:8px;padding:8px 10px">${escapeHtml(t.description||"")}</div>
    ${_taskDwChip(t)}
    <div style="display:flex;justify-content:space-between;align-items:center;margin-top:8px;flex-wrap:wrap;gap:6px">
      <span style="font-size:10px;color:#666">${mineView
        ? `${miniAvatar(t.assignedByUid,t.assignedBy)} By: <strong>${escapeHtml(t.assignedBy||"")}</strong>`
        : `${miniAvatar(t.assignedToUid,t.assignedTo)} To: <strong>${escapeHtml(t.assignedTo||"")}</strong>`} · 📅 ${escapeHtml(fmtDate(tsDay(t.createdAt)))}${(_st!=="pending"&&t.confirmedAt)?` · ✅ ${escapeHtml(fmtLastSeen(t.confirmedAt)||"")}`:""}${(_st!=="pending"&&_st!=="confirmed"&&t.startedAt)?` · \u25B6 ${escapeHtml(fmtDate(tsDay(t.startedAt)))}`:""}${(_st==="done"&&t.doneAt)?` · \u{1F3C1} ${escapeHtml(fmtDate(tsDay(t.doneAt)))}`:""}${_vs.length?` · \u{1F527} ${_vs.length} visit${_vs.length>1?"s":""} \u00B7 ${escapeHtml(fmtHM(_vh))}`:""}</span>
      <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;justify-content:flex-end">
        ${(mineView&&t.status==="pending")?`<button onclick="confirmTask('${t.id}')" style="background:#2E7D32;color:#fff;border:none;padding:8px 18px;border-radius:8px;font-weight:700;font-size:12px;cursor:pointer">✅ Confirm</button>`:""}
        ${_life}
        ${(isAdmin()||t.assignedByUid===(state.profile&&state.profile.uid))?`<button onclick="deleteTask('${t.id}')" title="Delete task" style="background:#FFEBEE;color:#C62828;border:1px solid #EF9A9A;padding:8px 12px;border-radius:8px;font-weight:700;font-size:12px;cursor:pointer">${ICN.del}</button>`:""}
      </div>
    </div>
  </div>`;
}
function renderMyTasks(){
  const uid=state.profile&&state.profile.uid;
  const byDate=(a,b)=>(b.createdAt||"").localeCompare(a.createdAt||"");
  const _openFirst=(a,b)=>((taskStatusOf(a)==="done")-(taskStatusOf(b)==="done")) || byDate(a,b);
  const mine=(state.tasks||[]).filter(t=>t.assignedToUid===uid).sort(_openFirst);
  const pend=mine.filter(t=>t.status==="pending").length;
  const canAsg=canAssignTasks();
  const byMe=canAsg?(state.tasks||[]).filter(t=>t.assignedByUid===uid).sort(_openFirst):[];
  const runMine=mine.filter(t=>taskStatusOf(t)==="in_progress").length;
  const pendBy=byMe.filter(t=>t.status==="pending").length;
  const mv=canAsg?(window._myTasksView||"inbox"):"inbox";
  let h=`<div class="card" style="background:linear-gradient(135deg,var(--t03308B,#03308B),var(--t2E5FA3,#2E5FA3));color:#fff;padding:14px 16px">
    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
      <div><strong style="font-size:14px">📋 My Tasks</strong>
        <div style="font-size:11px;opacity:0.85;margin-top:2px">${mv==="assigned"
          ? `${byMe.length} assigned by you${pendBy?` · ${pendBy} awaiting confirmation`:""}`
          : `${mine.length} task(s)${pend?` · ${pend} awaiting your confirmation`:""}${runMine?` · ${runMine} in progress`:""}`}</div></div>
      ${canAsg?`<button onclick="openAssignTask('')" style="background:var(--acc,#C9A84C);color:var(--acc-on,#03308B);border:none;padding:9px 14px;border-radius:8px;font-weight:700;font-size:12px;cursor:pointer">➕ New Task</button>`:""}
    </div></div>`;
  if(canAsg) h += _pills('_myTasksView',[{id:"inbox",ic:"📥",lb:`Inbox${pend?` (${pend})`:""}`},{id:"assigned",ic:"📤",lb:`Assigned by Me${pendBy?` (${pendBy})`:""}`}]);
  if(mv==="inbox"){
    h += mine.length ? mine.map(t=>_taskCard(t,true)).join("") : `<div class="card"><div class="empty empty2"><span class="e-ic">✅</span><div class="e-t">Nothing assigned to you</div><div class="e-m">New task assignments will land here — with a bell notification</div></div></div>`;
  } else {
    h += byMe.length ? byMe.map(t=>_taskCard(t,false)).join("") : `<div class="card"><div class="empty">You haven't assigned any tasks yet</div></div>`;
  }
  return h;
}
// ── SLA chip: live countdown / breach / met-badge for a request ──
// The countdown / verdict chip comes from the one SLA engine in 01-core.js
// (v276), so this card, the bell, the Executive view and the Handover dossier
// always agree — and a project's own contract terms are honoured here too.
function slaChip(r){
  try{ return (typeof slaChipHTML==="function") ? slaChipHTML(r) : ""; }catch(e){ return ""; }
}
function renderRequests(){
  if(requestForm) placeFixForm(requestForm);   // v343: a renamed area or site
  // CLIENT VIEW: submit + track own requests
  if(isClient()){
    const c = getMyClientRecord();
    if(!c) return `<div class="card"><div class="empty">Account not linked to a client</div></div>`;
    if(!requestForm) requestForm={title:"",description:"",project:(c.projects||[])[0]||"",projectCode:"",area:"",site:"",deviceSerial:""};
    const perms = getClientPermissions(c.id);
    const myReqs = (state.clientRequests||[])
      .filter(r=>r.clientId===c.id)
      .sort((a,b)=>(b.createdAt||"").localeCompare(a.createdAt||""));

    // Cascading detail pickers (only when admin enabled Project Details)
    let detailFields = "";
    if(perms.projectDetails){
      const proj = (state.projects||[]).find(p=>p.name===requestForm.project);
      const pCodes = proj ? (proj.codes||[]) : [];   // projects store an ARRAY of codes
      const areas = proj ? (proj.areas||[]).filter(a=>a.active!==false) : [];   // v347: an area switched off was still offered
      const areaObj = areas.find(a=>a.name===requestForm.area);
      const sites = areaObj ? (areaObj.sites||[]).filter(s=>s.active!==false) : [];
      const devices = (state.devices||[]).filter(d=>
        d.project===requestForm.project &&
        (!requestForm.area || d.area===requestForm.area) &&
        (!requestForm.site || d.site===requestForm.site)
      );
      detailFields = `
        <div class="field"><label>🔌 Project Code</label>
          ${pCodes.length
            ? `<select onchange="window.requestForm.projectCode=this.value">
                <option value="">${pCodes.length>1?"— Select —":"— Optional —"}</option>
                ${pCodes.map(code=>`<option value="${escapeHtml(code)}" ${code===requestForm.projectCode?"selected":""}>${escapeHtml(code)}</option>`).join("")}
              </select>`
            : `<input value="" disabled placeholder="No codes for this project" style="background:var(--tF5F7FA,#F5F7FA);color:#999">`}
        </div>
        <div class="field"><label>🗺️ Area</label>
          <select onchange="window.requestForm.area=this.value;window.requestForm.site='';window.requestForm.deviceSerial='';render()">
            <option value="">— Optional —</option>
            ${areas.map(a=>`<option value="${escapeHtml(a.name)}" ${a.name===requestForm.area?"selected":""}>${escapeHtml(a.name)}</option>`).join("")}
          </select></div>
        <div class="field"><label>📍 Site</label>
          <select onchange="window.requestForm.site=this.value;window.requestForm.deviceSerial='';render()" ${!requestForm.area?"disabled":""}>
            <option value="">${requestForm.area?"— Optional —":"Pick area first"}</option>
            ${sites.map(s=>`<option value="${escapeHtml(s.name)}" ${s.name===requestForm.site?"selected":""}>${escapeHtml(s.name)}</option>`).join("")}
          </select></div>
        <div class="field"><label>📟 Device</label>
          <select onchange="window.requestForm.deviceSerial=this.value">
            <option value="">— Optional —</option>
            ${devices.map(d=>{const lbl=[d.deviceName||d.model||"Device",d.serialNumber?`SN:${d.serialNumber}`:"",d.site||""].filter(Boolean).join(" · ");const val=d.serialNumber||("id:"+d.id);return `<option value="${escapeHtml(val)}" ${val===requestForm.deviceSerial?"selected":""}>${escapeHtml(lbl)}</option>`;}).join("")}
          </select></div>`;
    }

    return `<div class="card" style="border-left:4px solid var(--acc,#C9A84C)">
      <div class="card-title">📨 Request New Task</div>
      <div class="form-grid">
        <div class="field full"><label>Task Title <span class="req">*</span></label>
          <input value="${escapeHtml(requestForm.title||"")}" oninput="window.requestForm.title=this.value" placeholder="e.g., Install additional camera at gate 3"></div>
        <div class="field ${perms.projectDetails?"":"full"}"><label>Project</label>
          <select onchange="window.requestForm.project=this.value;window.requestForm.projectCode='';window.requestForm.area='';window.requestForm.site='';window.requestForm.deviceSerial='';${perms.projectDetails?"render()":""}">
            ${(c.projects||[]).map(p=>`<option value="${escapeHtml(p)}" ${p===requestForm.project?"selected":""}>${escapeHtml(p)}</option>`).join("")}
          </select></div>
        ${detailFields}
        <div class="field full"><label>Description <span class="req">*</span></label>
          <textarea rows="3" oninput="window.requestForm.description=this.value" placeholder="Describe what you need...">${escapeHtml(requestForm.description||"")}</textarea></div>
      </div>
      <button class="btn btn-primary" style="margin-top:10px" onclick="submitClientRequest()">📨 Submit Request</button>
    </div>

    <div class="card">
      <div class="filter-row"><span class="card-title" style="margin:0">My Requests</span><span class="count-pill">${myReqs.length}</span></div>
      ${myReqs.length===0?`<div class="empty empty2"><span class="e-ic">📨</span><div class="e-t">No requests yet</div><div class="e-m">Submit your first request above — we track it against our SLA</div></div>`:
      `<div style="display:flex;flex-direction:column;gap:8px">
        ${myReqs.map(r=>`<div style="border:1px solid var(--line);border-left:4px solid ${reqStatusColor(r.status)};border-radius:8px;padding:12px">
          <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;flex-wrap:wrap">
            <div style="flex:1;min-width:180px">
              <div style="font-weight:700;font-size:14px;color:var(--t1A202C,#1A202C)">${escapeHtml(r.title)}</div>
              <div style="font-size:11px;color:var(--muted);margin-top:2px">${escapeHtml(r.project||"")} · ${fmtDate(tsDay(r.createdAt))}</div>
              ${(r.projectCode||r.area||r.site||r.deviceSerial)?`<div style="font-size:11px;color:var(--t03308B,#03308B);margin-top:3px">${[r.projectCode&&`🔌 ${escapeHtml(r.projectCode)}`,r.area&&`🗺️ ${escapeHtml(r.area)}`,r.site&&`📍 ${escapeHtml(r.site)}`,r.deviceSerial&&`📟 ${escapeHtml(r.deviceSerial)}`].filter(Boolean).join(" · ")}</div>`:""}
              <div style="font-size:12px;color:#555;margin-top:6px;line-height:1.5">${escapeHtml(r.description||"")}</div>
              ${reqVisitLine(r, false)}
            </div>
            ${reqStatusBadge(r.status)} ${slaChip(r)}
          </div>
        </div>`).join("")}
      </div>`}
    </div>`;
  }

  // ADMIN/HR/SUPPORT VIEW: manage all requests
  if(!canSeeReports()) return `<div class="card"><div class="empty">Access denied</div></div>`;
  const reqs = (state.clientRequests||[]).sort((a,b)=>(b.createdAt||"").localeCompare(a.createdAt||""));
  const newCount = reqs.filter(reqIsNew).length;

  const _sla=getSLA();
  return `${renderDeviceSuggestionsAdmin()}${isAdmin()?`<div class="card" style="border-left:4px solid var(--acc,#C9A84C)">
    <div style="display:flex;align-items:center;gap:8px;margin-bottom:4px">
      <span style="font-size:14px;font-weight:700;color:var(--text)">⏱ Service-Level Targets (SLA)</span>
      <span style="font-size:10px;color:var(--muted)">— your time promise to clients</span>
    </div>
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:10px;margin-top:8px">
      <div style="border:1px solid var(--line);border-radius:12px;padding:10px 12px">
        <div style="font-weight:700;font-size:12px;color:var(--s1565C0,#1565C0)">🫱 First Response</div>
        <div style="font-size:10px;color:var(--muted);margin:3px 0 8px;line-height:1.45">Max time to REACT to a new request: its status leaves "New", or an engineer is assigned to it. Answers the client's "did they even see it?"</div>
        <div style="display:flex;align-items:center;gap:8px">
          <input type="number" min="1" value="${_sla.responseHrs}" style="width:76px;padding:7px 9px;border:1.5px solid var(--line);border-radius:8px;font-weight:700;font-size:14px" onchange="saveSLA('responseHrs',this.value)">
          <span style="font-size:12px;font-weight:700">hours</span>
          <span style="font-size:10px;color:var(--muted)">≈ ${(Math.round(_sla.responseHrs/24*10)/10)} day(s)</span>
        </div>
      </div>
      <div style="border:1px solid var(--line);border-radius:12px;padding:10px 12px">
        <div style="font-weight:700;font-size:12px;color:#2E7D32">🏁 Completion</div>
        <div style="font-size:10px;color:var(--muted);margin:3px 0 8px;line-height:1.45">Max time to fully CLOSE the request (status becomes Completed). Your delivery promise.</div>
        <div style="display:flex;align-items:center;gap:8px">
          <input type="number" min="1" value="${_sla.completeHrs}" style="width:76px;padding:7px 9px;border:1.5px solid var(--line);border-radius:8px;font-weight:700;font-size:14px" onchange="saveSLA('completeHrs',this.value)">
          <span style="font-size:12px;font-weight:700">hours</span>
          <span style="font-size:10px;color:var(--muted)">≈ ${(Math.round(_sla.completeHrs/24*10)/10)} day(s)</span>
        </div>
      </div>
    </div>
    <div style="margin-top:10px;padding:8px 12px;background:var(--line);border-radius:8px;font-size:10px;color:var(--muted);line-height:1.5">
      ⚙️ Both timers start when a request is created. A project's own contract terms (Database → Projects) replace these two numbers for that project's requests. Every request card shows a live countdown chip: 🔵 on time → 🟠 &lt;25% left → 🔴 breached — and freezes on ✔/✖ when closed. Breaches also ring the 🔔 bell, and monthly compliance % appears in Analytics.
    </div>
  </div>`:''}<div class="card">
    <div class="filter-row">
      <span class="card-title" style="margin:0">📨 Client Task Requests</span>
      <span class="count-pill">${reqs.length}</span>
      ${newCount?`<span style="background:#C62828;color:white;padding:3px 10px;border-radius:12px;font-size:11px;font-weight:700">${newCount} NEW</span>`:""}
      ${/* v342: a manager approves material requests but may have no Drawings tab, where their list is */
        /^(admin|owner|manager)$/.test(String((state.profile||{}).role||"").toLowerCase().trim())&&typeof mrOpen==="function"?`<button class="btn btn-sm btn-secondary" style="margin-left:auto" onclick="mrOpen()">📦 Material requests</button>`:""}
    </div>
    ${reqs.length===0?`<div class="empty">No client requests yet</div>`:
    `<div style="display:flex;flex-direction:column;gap:10px">
      ${listSlice("requests",reqs).map(r=>{
        const client = (state.clients||[]).find(c=>c.id===r.clientId);
        return `<div id="rq_${escapeHtml(r.id)}" style="border:1px solid var(--line);border-left:4px solid ${reqStatusColor(r.status)};border-radius:12px;padding:14px">
          <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;flex-wrap:wrap">
            <div style="flex:1;min-width:200px">
              <div style="font-weight:700;font-size:14px;color:var(--t1A202C,#1A202C)">${escapeHtml(r.title)}</div>
              <div style="font-size:11px;color:var(--muted);margin-top:3px">
                🏢 ${escapeHtml(client?.name||"Unknown client")} · 📁 ${escapeHtml(r.project||"—")} · ${fmtDate(tsDay(r.createdAt))}
              </div>
              ${(r.projectCode||r.area||r.site||r.deviceSerial)?`<div style="font-size:11px;color:var(--t03308B,#03308B);margin-top:3px;font-weight:600">${[r.projectCode&&`🔌 ${escapeHtml(r.projectCode)}`,r.area&&`🗺️ ${escapeHtml(r.area)}`,r.site&&`📍 ${escapeHtml(r.site)}`,r.deviceSerial&&`📟 ${escapeHtml(r.deviceSerial)}`].filter(Boolean).join(" · ")}</div>`:""}
              ${r.deviceSerial&&typeof dwDeviceChip==="function"?dwDeviceChip(r.deviceSerial):""}
              <div style="font-size:13px;color:#444;margin-top:8px;line-height:1.6">${escapeHtml(r.description||"")}</div>
              ${taskAssignBlockHTML(r)}
              ${reqVisitLine(r, true)}
            </div>
            <div class="rq-act" style="display:flex;flex-direction:column;gap:6px;align-items:flex-end">
              ${reqStatusBadge(r.status)} ${slaChip(r)}
              ${isAdmin()||isHR()?`<select onchange="updateRequestStatus('${r.id}',this.value)" style="padding:5px 10px;border:1px solid var(--line);border-radius:8px;font-size:12px;font-weight:600">
                ${(()=>{const opts=getReqStatusList();const has=opts.some(o=>o.value===r.status);const all=has?opts:[{value:r.status,label:prettyStatus(r.status)},...opts];return all.map(o=>`<option value="${escapeHtml(o.value)}" ${r.status===o.value?"selected":""}>${escapeHtml(o.label)}</option>`).join("");})()}
              </select>`:""}
              ${isAdmin()?`<button aria-label="Delete" class="btn btn-sm btn-danger" onclick="delRequest('${r.id}')">${ICN.del}</button>`:""}
              ${canUseWhatsApp() && (waGetSettings().triggers||[]).includes("clientRequests")?`<button class="btn btn-sm" style="background:#25D366;color:white;border:none;font-weight:700" onclick='openWaShare(${escapeHtml(JSON.stringify({client:r.clientName,site:[r.area,r.site].filter(Boolean).join(" › "),project:r.project,date:tsDay(r.createdAt),resolutionText:[r.title,r.description].filter(Boolean).join(" — "),description:[r.title,r.description].filter(Boolean).join(" — ")}))})'>📲</button>`:""}${canUseEmail() && (emailGetSettings().triggers||[]).includes("clientRequests")?`<button class="btn btn-sm" style="background:var(--t03308B,#03308B);color:white;border:none;font-weight:700" onclick='openEmailShare(${escapeHtml(JSON.stringify({client:r.clientName,site:[r.area,r.site].filter(Boolean).join(" › "),project:r.project,date:tsDay(r.createdAt),resolutionText:[r.title,r.description].filter(Boolean).join(" — "),description:[r.title,r.description].filter(Boolean).join(" — ")}))})'>📧</button>`:""}
            </div>
          </div>
        </div>`;
      }).join("")}
    </div>${listMoreBar("requests",reqs.length)}`}
  </div>`;
}

// The work done on a request (v277): visits logged against it, and when an
// engineer first arrived. A client sees the arrival only; staff see the work.
let _reqVisMemo = {};
function _visitIdx(key){                      // v347: by request or by task
  const src = state.daily || [], m = _reqVisMemo[key];
  if(m && m.src === src && m.n === src.length) return m.idx;
  const idx = Object.create(null);
  src.forEach(e => { if(e && e[key]) (idx[e[key]] = idx[e[key]] || []).push(e); });
  _reqVisMemo[key] = {src, n:src.length, idx};
  return idx;
}
function _reqVisitIdx(){ return _visitIdx("requestId"); }
function reqVisitLine(r, staff){
  if(!r) return "";
  const arr = r.arrivedAt ? new Date(r.arrivedAt) : null;
  const okArr = arr && !isNaN(arr.getTime());
  const at = okArr ? `${fmtDate(tsDay(r.arrivedAt))} ${String(arr.getHours()).padStart(2,"0")}:${String(arr.getMinutes()).padStart(2,"0")}` : "";
  if(!staff) return okArr ? `<div style="margin-top:6px;font-size:11px;color:var(--ok);font-weight:700">\u{1F697} Engineer on site ${escapeHtml(at)}</div>` : "";
  const vs = _reqVisitIdx()[r.id] || [];
  if(!vs.length && !okArr) return "";
  const h = vs.reduce((a,e)=>a+Number(e.duration||0),0);
  const who = [...new Set(vs.map(e=>e.employee).filter(Boolean))];
  return `<div style="margin-top:6px;font-size:11px;color:var(--muted)">\u{1F527} ${vs.length} visit${vs.length===1?"":"s"}${h?` \u00B7 ${escapeHtml(fmtHM(h))}`:""}${who.length?` \u00B7 ${escapeHtml(who.join(", "))}`:""}${okArr?` \u00B7 first on site ${escapeHtml(at)}`:""}</div>`;
}
// v339: the shared status set; a custom admin-defined status gets the kind
// its name reads as (statusKind), open when it names none.
function reqStatusColor(s){ return statusColor(statusKind(s)); }
function prettyStatus(s){ return String(s||"").replace(/_/g," ").replace(/\b\w/g,c=>c.toUpperCase()); }
// Custom request-status options (Technical Classifications → Client Request Entry).
// Empty list → the built-in trio. Old requests keep their status even if removed (Choice 1).
function getReqStatusList(){
  const custom=(state.requestStatuses||[]).slice().sort((a,b)=>(a.order||0)-(b.order||0)).map(x=>x.name).filter(Boolean);
  if(custom.length) return custom.map(n=>({value:n,label:n}));
  return [{value:"new",label:"🆕 New"},{value:"in_progress",label:"⚙️ In Progress"},{value:"completed",label:"✅ Completed"}];
}
function reqInitialStatus(){ return getReqStatusList()[0].value; }
function getProjStatusList(){
  const custom=(state.projectStatuses||[]).slice().sort((a,b)=>(a.order||0)-(b.order||0)).map(x=>x.name).filter(Boolean);
  return custom.length?custom:["Active","On Hold","Completed"];
}
function reqStatusBadge(s){
  const lb = {new:"🆕 NEW", in_progress:"⚙️ IN PROGRESS", completed:"✅ COMPLETED"}[s] || `📌 ${escapeHtml(prettyStatus(s)).toUpperCase()}`;
  return `<span style="background:${statusBg(statusKind(s))};color:${statusColor(statusKind(s))};padding:4px 12px;border-radius:12px;font-size:11px;font-weight:700;white-space:nowrap">${lb}</span>`;
}

async function submitClientRequest(){
  const c = getMyClientRecord();
  if(!c) return toast("Account not linked to a client");
  const title=(requestForm.title||"").trim();
  const desc=(requestForm.description||"").trim();
  if(!title) return toast("Task title is required");
  if(!desc) return toast("Description is required");
  const savedRequest = {
    clientId: c.id,
    clientName: c.name,
    project: requestForm.project||"",
    projectCode: requestForm.projectCode||"",
    area: requestForm.area||"",
    site: requestForm.site||"",
    deviceSerial: requestForm.deviceSerial||"",
    title, description: desc,
    status: reqInitialStatus(),
    createdAt: new Date().toISOString(),
  };
  if(!(await fbSave("clientRequests",{
    id: undefined,
    ..._withoutId(savedRequest),
    createdBy: state.profile.uid,
  }))) return;
  requestForm=null; render();   // v345: the sent words stayed in the boxes, and typing in them did nothing
  toast("Request submitted ✓ — our team will review it");
  // Bell 🔔 notification to everyone who can access the Requests tab.
  notifyRequestStaff(savedRequest);
  // Auto-email the admin-specified recipients about this new request.
  autoSendRequestEmail(savedRequest);
}

// Fan-out an in-app bell 🔔 notification about a NEW client request to all
// staff roles that can open the Requests tab (admin / owner / hr / support).
async function notifyRequestStaff(req){
  try{
    const staff=(state.users||[]).filter(u=>["admin","owner","hr","manager","support"].includes((u.role||"").toLowerCase().trim()));   // v342: a manager opens Requests too, and was not told
    const me=state.profile&&state.profile.uid;
    for(const s of staff){
      if(s.id===me) continue;
      await pushNotification(s.id,"new_request","📨 New Client Request",
        `${req.clientName||"A client"} submitted: "${req.title}"${req.project?` — ${req.project}`:""}`, "");
    }
  }catch(e){ console.error("notifyRequestStaff:", e); }
}

// Silent auto-email for a NEW client request → goes to the request-notification
// recipients the admin configured (falls back to the main email recipients).
async function autoSendRequestEmail(req){
  const s = emailGetSettings();
  if(!s.enabled) return;                                    // master off
  if(!(s.triggers||[]).includes("clientRequests")) return;  // trigger off
  if(!s.serviceId || !s.templateId || !s.publicKey) return; // not configured
  // v342: the e-mail library loads on first use (below); stopping here because it is not loaded yet meant no e-mail ever left.
  // Use dedicated request recipients if set, else fall back to all email recipients
  let recipients = [];
  const reqList = s.requestRecipients || [];
  if(reqList.length > 0){
    recipients = reqList.filter(e=>e && e.includes("@")).map(e=>({name:e, email:e}));
  } else {
    recipients = resolveEmailRecipients();
  }
  if(recipients.length === 0) return;
  const detailLine = [req.projectCode&&`Code: ${req.projectCode}`, req.area&&`Area: ${req.area}`, req.site&&`Site: ${req.site}`, req.deviceSerial&&`Device: ${req.deviceSerial}`].filter(Boolean).join("\n");
  const body =
    `🔔 New Client Request\n\n` +
    `Client: ${req.clientName||"—"}\n` +
    `Project: ${req.project||"—"}\n` +
    (detailLine?detailLine+"\n":"") +
    `Title: ${req.title||"—"}\n` +
    `Description: ${req.description||"—"}\n` +
    `Submitted: ${fmtDate(tsDay(req.createdAt))}`;
  try{
    if(typeof emailjs==="undefined") await loadLib("emailjs");
    emailjs.init({publicKey:s.publicKey});
    let sent = 0;
    for(const r of recipients){
      await emailjs.send(s.serviceId, s.templateId, {
        subject: (s.subject||"EJAF Operations") + " — New Client Request",
        message: body,
        to_email: r.email,
      });
      sent++;
    }
    toast(`📧 Request notification sent to ${sent} recipient${sent>1?'s':''}`);
  }catch(e){
    toast("Request email failed: " + (e.text||e.message||"check setup"));
  }
}
window.autoSendRequestEmail = autoSendRequestEmail;
async function updateRequestStatus(id, status){
  if(!isAdmin() && !isHR()) return toast("Not allowed");
  const r=(state.clientRequests||[]).find(x=>x.id===id);
  if(!r) return;
  const patch={status, statusUpdatedAt:new Date().toISOString(), statusUpdatedBy:state.profile.uid};
  // SLA milestones (stamped once)
  if(!r.respondedAt && reqIsNew(r) && !reqIsNew({status})) patch.respondedAt=new Date().toISOString();
  if(REQ_FINAL_RE.test(status||"") && !r.completedAt) patch.completedAt=new Date().toISOString();
  // v342: reopened: the next completion gets its own time, not the first one's
  if(!REQ_FINAL_RE.test(status||"") && r.completedAt) patch.completedAt="";
  // v370: only the status and its times. The whole request went back as this phone had it: changed on a phone
  // without signal, it took away the arrival an engineer's visit had recorded meanwhile, and the SLA with it.
  try{ const {db,doc,updateDoc}=window.__fb; await _ackWrite(updateDoc(doc(db,"clientRequests",id),patch)); }
  catch(e){ window._saveFailAt=Date.now(); toast("Save failed: "+((e&&e.message)||e)); render(); return false; }   // v342: a refused move is not "✓", and its list goes back
  toast(`Status → ${prettyStatus(status)} ✓`);
  return true;
}
async function delRequest(id){
  if(!isAdmin()) return;
  if(!await uiConfirm("Delete this request?"))return;
  if(await fbDelete("clientRequests",id)) toast("Request deleted");
}
Object.assign(window,{submitClientRequest,updateRequestStatus,delRequest});

// ═══ A VISIT MOVES ITS REQUEST AND ITS TASK ON (v277) ════════════════════
// A Daily Log entry may name the client request or the task it served. When
// it is saved:
//   • the request records when the engineer ARRIVED (the visit's start, or
//     the moment "Start" was tapped) — the SLA response counts from there;
//   • a request still in its first status moves to the working status;
//   • a visit that closes the job (Resolved / Closed / Done) completes the
//     request, timed at the visit's end;
//   • the task moves to In progress, or to Done on a closing visit.
// Moves only go forward. A closed or cancelled request, or a finished task,
// is never reopened by a visit, and cancelling one's own work never cancels
// the client's request. Status lists are the company's own (Technical
// Classifications); the built-in New / In Progress / Completed otherwise.
function _visitAt(date, hm, nextDay){
  const m = /^(\d{1,2}):(\d{2})/.exec(String(hm||""));
  if(!date || !m) return null;
  const d = new Date(`${date}T${m[1].padStart(2,"0")}:${m[2]}:00`);
  if(isNaN(d.getTime())) return null;
  if(nextDay) d.setDate(d.getDate()+1);
  return d;
}
function _ymdLocal(d){ return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`; }
// When the engineer arrived / left. A tapped stamp wins while it still
// belongs to the entry's own day; otherwise the typed start / end time.
function visitArrival(rec){
  if(!rec) return null;
  if(rec.arrivedAt){ const d = new Date(rec.arrivedAt); if(!isNaN(d.getTime()) && _ymdLocal(d)===rec.date) return d; }
  return _visitAt(rec.date, rec.start, false);
}
function visitFinish(rec){
  if(!rec) return null;
  if(rec.finishedAt){
    const d = new Date(rec.finishedAt);
    if(!isNaN(d.getTime()) && (_ymdLocal(d)===rec.date || _ymdLocal(d)===_dateAdd(rec.date,1))) return d;
  }
  return _visitAt(rec.date, rec.end, isOvernight(rec));
}
function _reqWorkingStatus(){
  const init = reqInitialStatus();
  const mid = getReqStatusList().map(x=>x.value).filter(v=>v!==init && !REQ_FINAL_RE.test(v));
  return mid.find(v=>/progress|work|start|ongoing|on.?site/i.test(v)) || mid[0] || null;
}
function _reqDoneStatus(){
  return getReqStatusList().map(x=>x.value).find(v=>REQ_FINAL_RE.test(v) && !REQ_VOID_RE.test(v)) || null;
}
function _visitCloses(rec){
  const s = String((rec && rec.taskStatus) || "");
  return isClosedStatus(s) && !/cancel/i.test(s);
}
async function reqSyncFromVisits(reqId, first, last){
  const r = (state.clientRequests||[]).find(x=>x.id===reqId);
  if(!r) return null;
  const init = reqInitialStatus();
  const cur = reqIsNew(r) ? init : String(r.status);      // v347: "new" from before the company's own list is its first status
  if(REQ_FINAL_RE.test(cur)) return null;                // closed or void: left alone
  const created = Date.parse(r.createdAt || "");
  const now = Date.now();
  const patch = {};
  const arr = visitArrival(first);
  if(!r.arrivedAt && arr && (isNaN(created) || arr.getTime() >= created) && arr.getTime() <= now + 5*60000)
    patch.arrivedAt = arr.toISOString();
  const to = _visitCloses(last) ? _reqDoneStatus() : (cur===init ? _reqWorkingStatus() : null);
  if(to && to !== cur){
    const stamp = new Date().toISOString();
    patch.status = to; patch.statusUpdatedAt = stamp; patch.statusVia = "visit";
    patch.statusUpdatedBy = (state.profile && state.profile.uid) || "";
    if(!r.respondedAt && cur === init) patch.respondedAt = stamp;
    if(REQ_FINAL_RE.test(to) && !r.completedAt){
      const fin = visitFinish(last);
      let at = fin ? fin.getTime() : now;
      if(at > now) at = now;
      if(!isNaN(created) && at < created) at = now;
      patch.completedAt = new Date(at).toISOString();
    }
  }
  if(!Object.keys(patch).length) return null;
  try{
    const {db,doc,updateDoc} = window.__fb;
    await _ackWrite(updateDoc(doc(db,"clientRequests",reqId), patch));
  }catch(e){ console.error("request sync:", e); return null; }
  Object.assign(r, patch);                               // the snapshot confirms it
  return patch.status || (patch.arrivedAt ? "arrived" : null);
}
async function taskSyncFromVisits(taskId, first, last){
  const t = (state.tasks||[]).find(x=>x.id===taskId);
  if(!t) return null;
  const cur = taskStatusOf(t);
  if(cur === "done") return null;
  const now = Date.now();
  const iso = d => d ? new Date(Math.min(d.getTime(), now)).toISOString() : undefined;
  const by = (first && first.employee) || "";
  if(_visitCloses(last)){
    const ok = await taskSetStatus(taskId, "done", {auto:true, quiet:true, noRender:true,
      at:iso(visitFinish(last)), startAt:iso(visitArrival(first)), byName:by});
    return ok ? "done" : null;
  }
  if(cur === "pending" || cur === "confirmed"){
    const ok = await taskSetStatus(taskId, "in_progress", {auto:true, quiet:true, noRender:true,
      at:iso(visitArrival(first)), byName:by});
    return ok ? "in_progress" : null;
  }
  return null;
}
// Called after any Daily Log save with the records just written (one, or the
// pieces of a split entry). Never throws: the entry is already safe.
async function dailyLinkSync(records){
  const recs = (records||[]).filter(r => r && (r.requestId || r.taskId));
  if(!recs.length) return;
  const ord = r => `${r.date||""} ${r.start||""}`;
  const groupBy = key => { const m = {}; recs.forEach(r=>{ const k = r[key]; if(k) (m[k] = m[k] || []).push(r); }); return m; };
  const said = [];
  try{
    const byReq = groupBy("requestId");
    for(const id of Object.keys(byReq)){
      const l = byReq[id].slice().sort((a,b)=>ord(a).localeCompare(ord(b)));
      const res = await reqSyncFromVisits(id, l[0], l[l.length-1]);
      if(res && res !== "arrived") said.push("request \u2192 " + prettyStatus(res));
    }
    const byTask = groupBy("taskId");
    for(const id of Object.keys(byTask)){
      const l = byTask[id].slice().sort((a,b)=>ord(a).localeCompare(ord(b)));
      const res = await taskSyncFromVisits(id, l[0], l[l.length-1]);
      if(res) said.push("task \u2192 " + ((TASK_FLOW.find(x=>x.v===res)||{}).lb || res));
    }
  }catch(e){ console.error("dailyLinkSync:", e); }
  if(said.length){
    setTimeout(()=>toast("\u{1F517} " + said.join(" \u00B7 ")), 1900);
    try{ render(); }catch(e){}
  }
}
Object.assign(window,{TASK_FLOW, taskStatusOf, taskFlowOf, taskCanMove, taskSetStatus, taskVisits,
  visitArrival, visitFinish, reqSyncFromVisits, taskSyncFromVisits, dailyLinkSync,
  _reqWorkingStatus, _reqDoneStatus});
Object.defineProperty(window,'requestForm',{get:()=>requestForm,set:v=>requestForm=v,configurable:true});

// ═══════════════════════════════════════════════════════════════════════
//  CASCADE RENAME — Departments, Locations (Admin); projects: 95-project-names.js
// ═══════════════════════════════════════════════════════════════════════
// v342: one list of what a rename moves and one way to write it: a few records
// at a time, queued when offline, and a failure is counted and said instead of
// stopping the rest half way. Each job is {col, id, patch}.
async function _renameRun(jobs){
  const {db, doc, updateDoc} = window.__fb;
  let done = 0, failed = 0;
  for(let i = 0; i < jobs.length; i += 15){
    await Promise.all(jobs.slice(i, i + 15).map(async j => {
      try{ await _ackWrite(updateDoc(doc(db, j.col, j.id), j.patch)); done++; }
      catch(e){ failed++; console.warn("rename", j.col, j.id, e); }
    }));
  }
  window._cascadeFailed = failed;
  if(failed) toast(`\u26a0 ${failed} record(s) kept the old name \u2014 try again when online`);
  return done;
}
function _fieldJobs(list, oldName, newName){
  const jobs = [];
  list.forEach(([col, field]) => (state[col]||[]).forEach(r => { if(r && r.id && String(r[field]||"")===oldName) jobs.push({col, id:r.id, patch:{[field]:newName}}); }));
  return jobs;
}
// The scheduled-report groups are filtered by branch and department name.
function _schedGroupJobs(field, oldName, newName){
  const g = (state.scheduledReports && state.scheduledReports.groups) || [];
  if(!isAdmin() || !Array.isArray(g) || !g.some(x => x && x[field]===oldName)) return [];
  return [{col:"settings", id:"scheduledReports", patch:{groups:g.map(x => x && x[field]===oldName ? {...x, [field]:newName} : x)}}];
}
function deptRenameJobs(oldName, newName){
  // v370: a trip shared between projects of two departments is stored as "Security, Enterprise".
  // It kept the old name in it, and was then in no report of the renamed department.
  const shared = ["daily","overtime","travel"].flatMap(col => (state[col]||[])
    .filter(r => r && r.id && r.dept && r.dept!==oldName && (", "+r.dept+", ").includes(", "+oldName+", "))
    .map(r => ({col, id:r.id, patch:{dept:(", "+r.dept+", ").replace(", "+oldName+", ", () => ", "+newName+", ").slice(2,-2)}})));
  return _fieldJobs([["daily","dept"],["overtime","dept"],["travel","dept"],["projects","dept"],
    ["users","userDept"],["nametagEmployees","dept"],["vehicles","department"]], oldName, newName).concat(shared, _schedGroupJobs("dept", oldName, newName));
}
function branchRenameJobs(oldName, newName){
  return _fieldJobs([["users","branch"],["nametagEmployees","branch"],["vehicles","branch"]], oldName, newName).concat(_schedGroupJobs("branch", oldName, newName));
}
async function cascadeRenameDepartment(oldName, newName){ return _renameRun(deptRenameJobs(oldName, newName)); }
// A visit to several cities keeps them in a list beside the text: both change.
async function cascadeRenameLocation(oldName, newName){
  const jobs = [];
  ["daily","overtime","travel"].forEach(col => (state[col]||[]).forEach(r => {
    if(!r || !r.id || !hasPlace(r, "location", oldName)) return;
    const patch = {};
    if(Array.isArray(r.locations) && r.locations.length) setPlaces(patch, "location", placeList(r, "location").map(x => x===oldName ? newName : x));
    else patch.location = newName;
    jobs.push({col, id:r.id, patch});
  }));
  return _renameRun(jobs);
}
Object.assign(window,{deptRenameJobs, branchRenameJobs});
window.cascadeRenameDepartment=cascadeRenameDepartment;
window.cascadeRenameLocation=cascadeRenameLocation;

// ═══ RENAME A PERSON (v290) ══════════════════════════════════════════════════════════
// Girêk links a person to their records by name. Renaming them used to carry
// only the Daily Log, Overtime, Travel and Leaves across; their advances,
// expense reports, tasks, vehicle, evaluations, team (as a supervisor), entry
// permissions and schedule, and their place on the dispatch board stayed with
// the old name. Every place that holds the name is listed here once, so the
// question shows exactly what will move and the rename moves all of it.
const EMP_NAME_FIELDS = [
  {col:"daily",          field:"employee",       lb:"Daily Log"},
  {col:"overtime",       field:"employee",       lb:"Overtime"},
  {col:"travel",         field:"employee",       lb:"Travel"},
  {col:"leaves",         field:"employee",       lb:"Leaves"},
  {col:"advances",       field:"employee",       lb:"Advances"},
  {col:"expenseReports", field:"employee",       lb:"Expense reports"},
  {col:"expenseReports", field:"manager",        lb:"Expense reports (as manager)"},
  {col:"tasks",          field:"assignedTo",     lb:"Tasks"},
  {col:"vehicles",       field:"driver",         lb:"Vehicles (as driver)"},
  {col:"evaluations",    field:"employee",       lb:"Evaluations"},
  {col:"evaluations",    field:"evaluator",      lb:"Evaluations (as evaluator)"},
  {col:"evalSelf",       field:"employee",       lb:"Self-assessments"},
  {col:"evalSelf",       field:"evaluator",      lb:"Self-assessments (as evaluator)"},
  {col:"users",          field:"supervisorName", lb:"Team members (as supervisor)"},
  {col:"risks",          field:"owner",          lb:"Risks (as owner)"}];   // v342
const _empNm = v => String(v == null ? "" : v).trim();
// What a rename of `oldName` would change: [{lb, n}] plus the two settings it
// moves. Nothing is written.
function employeeRenameImpact(oldName){
  const o = _empNm(oldName);
  const rows = [];
  if(!o) return {rows, total:0, perms:false, dispatch:false};
  EMP_NAME_FIELDS.forEach(f => {
    const n = (state[f.col] || []).filter(r => r && r.id && _empNm(r[f.field]) === o).length;
    if(n) rows.push({lb:f.lb, n});
  });
  const perms = (state.employeePermissions || []).some(x => x && (x.id === o || _empNm(x.employee) === o));
  const d = (state.settingsDocs || []).find(x => x.id === "dispatch") || {};
  const dispatch = Array.isArray(d.people) && d.people.some(x => _empNm(x) === o);
  const both = (state.users || []).some(u => _empNm(u.employeeName) === o) && !!_ntOf(o);   // v370
  return {rows, total:rows.reduce((a, r) => a + r.n, 0) + (perms ? 1 : 0) + (dispatch ? 1 : 0) + (both ? 1 : 0), perms, dispatch, both};
}
// The question asked before a rename (it never says Delete: see uiConfirm).
// mode "move" (v291): records left under a name nobody has, moved to a person.
function employeeRenameMessage(oldName, newName, imp, mode){
  const lines = imp.rows.map(r => `\u00b7 ${r.lb}: ${r.n}`);
  if(imp.perms) lines.push("\u00b7 Entry permissions and own schedule");
  if(imp.dispatch) lines.push("\u00b7 Place on the dispatch board");
  if(imp.both) lines.push("\u00b7 Both their nametag and their sign-in account");
  const mine = employeeRenameImpact(newName);
  const merge = mine.total ? `\n\n"${newName}" already has records of its own; these will join them.` : "";
  if(mode === "move")
    return `Move everything under "${oldName}" to "${newName}"?\n\nNothing is deleted \u2014 these will carry "${newName}":\n${lines.join("\n")}${merge}\n\nThere is no Undo.`;
  return `Rename "${oldName}" \u2192 "${newName}"?\n\nEverything that carries the name moves to the new one \u2014 nothing is deleted:\n${lines.join("\n")}${merge}\n\nThere is no Undo; to go back, rename again.`;
}
// Moves every record and setting from oldName to newName. Returns how many
// records were updated. Writes run a few at a time; a failure is reported and
// the rest carry on, so a retry finishes the job (it only touches what still
// carries the old name).
async function cascadeRenameEmployee(oldName, newName){
  const o = _empNm(oldName), nn = _empNm(newName);
  if(!o || !nn || o === nn) return 0;
  const {db, doc, updateDoc, setDoc, deleteDoc} = window.__fb;
  const jobs = [];
  EMP_NAME_FIELDS.forEach(f => (state[f.col] || []).forEach(r => {
    if(r && r.id && _empNm(r[f.field]) === o) jobs.push({col:f.col, id:r.id, patch:{[f.field]:nn}, rec:r, field:f.field});
  }));
  let done = 0, failed = 0;
  for(let i = 0; i < jobs.length; i += 15){
    await Promise.all(jobs.slice(i, i + 15).map(async j => {
      try{ await _ackWrite(updateDoc(doc(db, j.col, j.id), j.patch)); j.rec[j.field] = nn; done++; }
      catch(e){ failed++; console.warn("rename", j.col, j.id, e); }
    }));
  }
  // v370: a person can have a nametag AND a sign-in account of the same name. Only the one
  // being edited got the new name: with the nametag renamed, all their records moved away from
  // their account and they saw none of their own entries; with the account renamed, the old
  // name stayed in every list as a second person.
  for(const [col, f] of [["users", "employeeName"], ["nametagEmployees", "name"]]){
    if(col === "nametagEmployees" && _ntOf(nn)) continue;                  // the new name has a nametag already
    for(const r of (state[col] || []).filter(x => x && x.id && _empNm(x[f]) === o)){
      try{ await _ackWrite(updateDoc(doc(db, col, r.id), {[f]:nn, formerNames:_withFormer(r.formerNames, o)})); r[f] = nn; done++; }
      catch(e){ failed++; console.warn("rename", col, r.id, e); }
    }
  }
  if((state.globalEmployeeFilter || []).some(x => _empNm(x) === o))        // the report filter was left on a name nobody has
    state.globalEmployeeFilter = [...new Set(state.globalEmployeeFilter.map(x => _empNm(x) === o ? nn : x))];
  // Entry permissions and the person's own schedule live in a document named
  // after them: it moves to the new name (one already there is kept).
  const pOld = (state.employeePermissions || []).find(x => x && (x.id === o || _empNm(x.employee) === o));
  if(pOld){
    const pNew = (state.employeePermissions || []).find(x => x && (x.id === nn || _empNm(x.employee) === nn));
    try{
      if(!pNew){
        const {id:_pid, ...data} = pOld;
        await _ackWrite(setDoc(doc(db, "employeePermissions", nn), {...data, employee:nn,
          updatedBy:(state.profile && state.profile.uid) || "", updatedAt:new Date().toISOString()}));
        // v296: by id — the live listener may already hold the new record
        const _pn = {...data, id:nn, employee:nn}, _pl = state.employeePermissions = state.employeePermissions || [];
        const _pi = _pl.findIndex(x => x && x.id === nn); if(_pi >= 0) _pl[_pi] = _pn; else _pl.push(_pn);
      }
      await _ackWrite(deleteDoc(doc(db, "employeePermissions", pOld.id)));
      state.employeePermissions = state.employeePermissions.filter(x => x !== pOld);
      done++;
    }catch(e){ failed++; console.warn("rename permissions", e); }
  }
  // The people the dispatch board tracks.
  const d = (state.settingsDocs || []).find(x => x.id === "dispatch");
  if(d && Array.isArray(d.people) && d.people.some(x => _empNm(x) === o)){
    const people = [...new Set(d.people.map(x => _empNm(x) === o ? nn : x))];
    try{ await _ackWrite(updateDoc(doc(db, "settings", "dispatch"), {people})); d.people = people; done++; }
    catch(e){ failed++; console.warn("rename dispatch", e); }
  }
  // v342: the right to manage the scheduled reports is kept by name as well.
  const sr = state.scheduledReports || {};
  if(Array.isArray(sr.managers) && sr.managers.some(x => _empNm(x) === o)){
    try{ await _ackWrite(updateDoc(doc(db, "settings", "scheduledReports"), {managers:[...new Set(sr.managers.map(x => _empNm(x) === o ? nn : x))]})); done++; }
    catch(e){ failed++; console.warn("rename schedule managers", e); }
  }
  try{ if(typeof _empCache !== "undefined") _empCache = null; }catch(e){}
  window._cascadeFailed = failed;   // v339: callers keep this warning on screen instead of a success toast
  if(failed) toast(`\u26a0 ${failed} record(s) kept the old name \u2014 rename again to finish`);
  return done;
}
// v291: a renamed person keeps the names they were known by, so a starter
// name (EMPLOYEES_DEFAULT) they were renamed from never comes back as a
// second person (see defaultNamesInUse in 01-core.js).
function _withFormer(list, name){
  const out = (Array.isArray(list) ? list : []).filter(Boolean);
  const k = _nmKey(name);
  if(k && !out.some(x => _nmKey(x) === k)) out.push(_empNm(name));
  return out.slice(-10);
}
async function _rememberFormerName(person, former){
  const p = _empNm(person), f = _empNm(former);
  if(!p || !f || _nmKey(p) === _nmKey(f)) return;
  const {db, doc, updateDoc} = window.__fb;
  const tag = (state.nametagEmployees || []).find(e => _empNm(e.name) === p);
  const acc = tag ? null : (state.users || []).find(u => _empNm(u.employeeName) === p);
  const rec = tag || acc; if(!rec) return;
  const formerNames = _withFormer(rec.formerNames, f);
  try{ await _ackWrite(updateDoc(doc(db, tag ? "nametagEmployees" : "users", rec.id), {formerNames})); rec.formerNames = formerNames; }
  catch(e){ console.warn("formerNames", e); }
}
// v291: names that entries carry but no account or nametag has — left
// behind by a rename made before v290, or never set up as a person. Counted
// on the person's own records (not where they appear as a manager, an
// evaluator, a driver or an assignee).
const _ORPHAN_FIELDS = [["daily","employee"],["overtime","employee"],["travel","employee"],["leaves","employee"],
  ["advances","employee"],["expenseReports","employee"],["evaluations","employee"]];
function orphanEmployeeNames(){
  const known = new Set();
  (state.nametagEmployees || []).forEach(e => { const k = _nmKey(e.name); if(k) known.add(k); });
  (state.users || []).forEach(u => [u.employeeName, u.name].forEach(n => { const k = _nmKey(n); if(k) known.add(k); }));
  const seen = new Set();
  _ORPHAN_FIELDS.forEach(([c, f]) => (state[c] || []).forEach(r => { const n = _empNm(r && r[f]); if(n && !known.has(_nmKey(n))) seen.add(n); }));
  (state.employeePermissions || []).forEach(x => { const n = _empNm(x && (x.employee || x.id)); if(n && !known.has(_nmKey(n))) seen.add(n); });
  return [...seen].sort((a, b) => a.localeCompare(b)).map(name => ({name, imp:employeeRenameImpact(name)}));
}
// Everyone a left-behind name can be given to.
function _orphanTargets(){
  const set = new Set(allEmployees());
  (state.nametagEmployees || []).forEach(e => { const n = _empNm(e.name); if(n) set.add(n); });
  (state.users || []).forEach(u => { const n = _empNm(u.employeeName); if(n) set.add(n); });
  return [...set].sort((a, b) => a.localeCompare(b));
}
function orphanNamesCard(){
  if(!isAdmin()) return "";
  const list = orphanEmployeeNames();
  if(!list.length) return "";
  const targets = _orphanTargets().filter(n => !list.some(o => o.name === n));
  return `<div class="card orph-card">
    <div class="card-title" style="margin-bottom:2px">\u{1F9E9} Names without a person \u00b7 ${list.length}</div>
    <p class="orph-note">Entries carry these names, but no account or nametag has them \u2014 usually left behind by a rename.
      Move each one to the person it belongs to; nothing is deleted.</p>
    ${list.map((o, i) => `<div class="orph-row">
      <div class="orph-who"><strong>${escapeHtml(o.name)}</strong>
        <span>${escapeHtml(o.imp.rows.map(r => `${r.lb} ${r.n}`).concat(o.imp.perms ? ["Entry permissions"] : []).join(" \u00b7 "))}</span></div>
      <div class="orph-act">
        <select id="orphTo_${i}" aria-label="Move ${escapeHtml(o.name)} to"><option value="">\u2014 Move to\u2026 \u2014</option>
          ${targets.map(t => `<option value="${escapeHtml(t)}">${escapeHtml(t)}</option>`).join("")}</select>
        <button type="button" class="btn btn-sm btn-primary" onclick="orphanMove(${jsArg(o.name)},${i})">Move</button>
      </div>
    </div>`).join("")}
  </div>`;
}
window.orphanMove = async function(name, i){
  if(!isAdmin()) return toast("Admin only");
  const o = orphanEmployeeNames().find(x => x.name === name);
  if(!o) return toast("Already moved");
  const sel = document.getElementById("orphTo_" + i), to = _empNm(sel && sel.value);
  if(!to) return toast("Choose who these records belong to");
  if(!await uiConfirm(employeeRenameMessage(o.name, to, o.imp, "move"), {okText:"Move", danger:false})) return;
  const n = await cascadeRenameEmployee(o.name, to);
  await _rememberFormerName(to, o.name);
  toast(`\u2713 Moved ${n} record(s): ${o.name} \u2192 ${to}`);
  render();
};
Object.assign(window, {EMP_NAME_FIELDS, employeeRenameImpact, employeeRenameMessage, cascadeRenameEmployee,
  orphanEmployeeNames, orphanNamesCard, _withFormer, _rememberFormerName});


// ═══════════════════════════════════════════════════════════════════════
//  WHATSAPP MODULE — contacts, settings, and share button
// ═══════════════════════════════════════════════════════════════════════
/* wa state hoisted to top (TDZ fix) */

// Available message fields the admin can toggle
const WA_FIELDS = [
  {id:"entryNo",        label:"Entry #",        icon:"#️⃣"},
  {id:"employee",       label:"Employee",       icon:"👤"},
  {id:"date",           label:"Date",           icon:"📅"},
  {id:"project",        label:"Project",        icon:"📁"},
  {id:"dept",           label:"Department",     icon:"🏢"},
  {id:"location",       label:"Location",       icon:"📍"},
  {id:"duration",       label:"Duration/Hours", icon:"⏱️"},
  {id:"resolutionText", label:"Description",    icon:"📝"},
  {id:"notes",          label:"Notes",          icon:"🗒️"},
];


window.saveSLA=async function(k,v){
  if(!isAdmin()) return toast("Admin only");
  const cur=getSLA();
  if(await fbSave("settings",{id:"sla",..._withoutId(cur),[k]:Math.max(1,Number(v)||cur[k])})) saveToast("⏱ SLA target saved ✓");
};
// v324: one save at a time (see oneSaveWrap in 01-core.js)
oneSaveWrap(["submitClientRequest"]);
oneSaveWrap(["confirmAssignTask"]);   // v342: the e-mail makes it slow, and a second tap made a second task

// ═══ v339 · PUSH NOTIFICATIONS (Firebase Cloud Messaging) ══════════════════
// The bell and the device notifications (v148) only reach a phone while the
// app is open or in the background. Push reaches it when the app is closed:
//   1. this phone asks for a push token (getToken, with the company's public
//      "web push" key the admin pastes once in Settings › This Device) and
//      keeps it in pushTokens/{uid} — rules v71 let each person write only
//      their own document;
//   2. a Cloud Function (girek-push-kit, deployed once by the admin, Blaze
//      plan) runs whenever a notification document is created and sends it
//      to the tokens of the person it is for;
//   3. sw.js shows it and, on a tap, opens the app on that notification.
// Every in-app notification takes this path: tasks assigned, confirmed, done,
// reopened, cancelled; new client requests; evaluations; and from v339 the
// approval of Daily Log entries and expense claims. Nothing here runs until
// someone turns push on, and a phone with rules v70 or no function simply
// keeps the in-app notifications it always had.
function uidOfEmployee(name){
  const n = String(name || "").trim().toLowerCase(); if(!n) return "";
  const u = (state.users || []).find(x => String(x.employeeName || "").trim().toLowerCase() === n)
         || (state.users || []).find(x => String(x.name || "").trim().toLowerCase() === n);
  return u ? (u.id || u.uid || "") : "";
}
// A notification to the account of an employee, never to oneself.
async function notifyEmployee(name, type, title, body, refId){
  try{
    const uid = uidOfEmployee(name), me = state.profile && state.profile.uid;
    if(uid && uid !== me) await pushNotification(uid, type, title, body, refId);
  }catch(e){ console.warn("notifyEmployee", e); }
}
function pushVapid(){ const s = (state.settingsDocs || []).find(x => x.id === "push") || {}; return String(s.vapidKey || "").trim(); }
function pushSupported(){ try{ return "serviceWorker" in navigator && "PushManager" in window && typeof Notification !== "undefined"; }catch(e){ return false; } }
function pushOn(){ try{ return localStorage.getItem("girek-push") === "on" && Notification.permission === "granted"; }catch(e){ return false; } }
function _pushKey(t){ let h = 0; for(let i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) | 0; return "k" + (h >>> 0).toString(36) + t.length.toString(36); }
let _pushMod = null;
async function _pushMessaging(){
  if(!_pushMod) _pushMod = await import(new URL("sdk/firebase-messaging.js", location.href).href);
  return _pushMod.getMessaging(window.__fb.app);
}
// Turn push on for this phone (or refresh its token, quietly, at start).
async function pushRegister(quiet){
  const say = m => { if(!quiet) toast(m); };
  try{
    if(!pushSupported()) return say("\u26a0 This browser cannot receive push notifications"), false;
    const F = window.__fb || {}, uid = state.profile && state.profile.uid;
    if(!F.app || !uid) return say("\u26a0 Sign in first"), false;
    const vapid = pushVapid();
    if(!vapid) return say(isAdmin() ? "Paste the web push key first (Settings \u203a This Device \u203a Push)" : "\u26a0 Push is not set up yet \u2014 ask the admin"), false;
    const perm = Notification.permission === "granted" ? "granted" : await Notification.requestPermission();
    if(perm !== "granted") return say("\u26a0 Notifications are blocked for this app in the phone's settings"), false;
    const reg = await bootRace(navigator.serviceWorker.ready, 8000, null);
    if(!reg) return say("\u26a0 The app's service worker is not ready \u2014 reopen the app and try again"), false;
    const m = await _pushMessaging();
    const token = await _pushMod.getToken(m, {vapidKey:vapid, serviceWorkerRegistration:reg});
    if(!token) return say("\u26a0 No push token was given \u2014 try again online"), false;
    const key = _pushKey(token), prev = localStorage.getItem("girek-push-key");
    const entry = {t:token, at:new Date().toISOString(), ua:String(navigator.userAgent || "").slice(0, 120), build:(typeof APP_BUILD !== "undefined" ? APP_BUILD : "")};
    const data = {uid, tokens:{[key]:entry}};
    const {db, doc, setDoc} = F;
    try{ await bootRace(setDoc(doc(db, "pushTokens", uid), data, {merge:true}), 10000, null); }
    catch(e){
      if(/permission/i.test(String(e && (e.code || e.message)))) return say("\u26a0 The server refused the push token: publish Firestore rules v71 (in the package) first"), false;
      throw e;
    }
    if(prev && prev !== key){ try{ const {updateDoc, deleteField} = F; updateDoc(doc(db, "pushTokens", uid), {["tokens." + prev]:deleteField()}).catch(() => {}); }catch(e){} }
    localStorage.setItem("girek-push", "on"); localStorage.setItem("girek-push-key", key); localStorage.setItem("girek-push-uid", uid);
    say("\u{1F4F2} Push notifications are on for this phone \u2713");
    return true;
  }catch(e){ console.warn("push", e); say("\u26a0 Push could not be turned on: " + ((e && e.message) || e)); return false; }
}
// Forget this phone's token (turning push off, or signing out: the next
// person on the phone must not receive the last one's notifications).
async function pushForget(){
  try{
    const key = localStorage.getItem("girek-push-key"), uid = localStorage.getItem("girek-push-uid");
    const F = window.__fb || {};
    if(key && uid && F.updateDoc && F.deleteField) await F.updateDoc(F.doc(F.db, "pushTokens", uid), {["tokens." + key]:F.deleteField()}).catch(() => {});
    if(_pushMod && F.app){ try{ await _pushMod.deleteToken(_pushMod.getMessaging(F.app)); }catch(e){} }
  }catch(e){}
  try{ localStorage.removeItem("girek-push-key"); localStorage.removeItem("girek-push-uid"); }catch(e){}
}
window.pushEnable = async function(){ await pushRegister(false); render(); };
window.pushDisable = async function(){
  await bootRace(pushForget(), 5000, null);
  try{ localStorage.setItem("girek-push", "off"); }catch(e){}
  toast("Push notifications are off for this phone"); render();
};
window.pushSaveKey = async function(){
  if(!isAdmin()) return toast("Admin only");
  const el = document.getElementById("pushVapidIn"), v = String((el && el.value) || "").trim();
  if(v && !/^[A-Za-z0-9_-]{60,120}$/.test(v)) return toast("\u26a0 That does not look like a web push key (about 87 letters and digits, from Firebase \u203a Cloud Messaging \u203a Web Push certificates)");
  if(await fbSave("settings", {id:"push", vapidKey:v, by:(state.profile && (state.profile.name || state.profile.email)) || "", at:new Date().toISOString()})) saveToast(v ? "Web push key saved \u2713" : "Web push key removed");
  render();
};
// A tap on a pushed notification opens the app on that notification.
function _pushOpen(id){
  if(!id) return;
  const n = (state.notifications || []).find(x => x.id === id);
  if(n && typeof openNotif === "function"){ window._pushPending = ""; openNotif(id); }
  else window._pushPending = id;          // not synced yet: opened when it arrives
}
try{
  if(navigator.serviceWorker) navigator.serviceWorker.addEventListener("message", e => { const m = e && e.data; if(m && m.type === "girek-open-notif") _pushOpen(m.id); });
  const q = new URLSearchParams(location.search).get("notif"); if(q) window._pushPending = q;
}catch(e){}
// Quietly refresh the token at start (tokens change) and open a notification
// a tap launched the app for, once the data is in.
let _pushBooted = false;
setInterval(() => {
  try{
    if(!state.initialized || !state.profile) return;
    if(window._pushPending && (state.notifications || []).some(x => x.id === window._pushPending)) _pushOpen(window._pushPending);
    if(!_pushBooted){ _pushBooted = true; if(pushOn() && pushVapid()) pushRegister(true); }
  }catch(e){}
}, 2500);
Object.assign(window, {uidOfEmployee, notifyEmployee, pushVapid, pushSupported, pushOn, pushRegister, pushForget});
