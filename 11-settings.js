const TZ_GROUPS=[
  ["🕌 Middle East",[
    ["Asia/Baghdad","🇮🇶 Iraq / Kurdistan Region — Baghdad (UTC+3)"],
    ["Asia/Damascus","🇸🇾 Syria — Damascus (UTC+3)"],
    ["Asia/Riyadh","🇸🇦 Saudi Arabia — Riyadh (UTC+3)"],
    ["Asia/Kuwait","🇰🇼 Kuwait (UTC+3)"],
    ["Asia/Dubai","🇦🇪 UAE — Dubai (UTC+4)"],
    ["Asia/Amman","🇯🇴 Jordan — Amman (UTC+3/+2)"],
    ["Asia/Beirut","🇱🇧 Lebanon — Beirut (UTC+3/+2)"],
    ["Europe/Istanbul","🇹🇷 Turkey — Istanbul (UTC+3)"],
  ]],
  ["🌎 Americas",[
    ["America/New_York","🇺🇸 USA — New York, Eastern (UTC-5/-4)"],
    ["America/Chicago","🇺🇸 USA — Chicago, Central (UTC-6/-5)"],
    ["America/Denver","🇺🇸 USA — Denver, Mountain (UTC-7/-6)"],
    ["America/Los_Angeles","🇺🇸 USA — Los Angeles, Pacific (UTC-8/-7)"],
  ]],
  ["🌍 Europe",[
    ["Europe/London","🇬🇧 UK — London"],
    ["Europe/Paris","🇫🇷 France / Central Europe — Paris"],
  ]],
  ["🌏 Asia-Pacific & World",[
    ["Asia/Kolkata","🇮🇳 India — Kolkata"],
    ["Asia/Shanghai","🇨🇳 China — Shanghai"],
    ["Asia/Tokyo","🇯🇵 Japan — Tokyo"],
    ["Australia/Sydney","🇦🇺 Australia — Sydney"],
    ["UTC","🌐 UTC — Coordinated Universal Time"],
  ]],
];
window.saveAppTZ=async function(tz){
  if(await fbSave("settings",{..._dtDoc(),id:"dateTime",tz})) saveToast("🌍 Timezone updated ✓");   // merge: keep manual mode/offset
};
window.applyManualDT=async function(){
  const el=document.getElementById("dtManual");
  if(!el||!el.value) return toast("⚠ Pick a date & time first");
  const chosen=new Date(el.value);
  if(isNaN(chosen)) return toast("⚠ Invalid date/time");
  if(!(await fbSave("settings",{..._dtDoc(),id:"dateTime",mode:"manual",offsetMs:chosen.getTime()-Date.now()}))) return;
  window._dtMan=false;
  toast("🕐 Manual date & time applied ✓");
};
window.clearManualDT=async function(){
  if(!isAdmin()) return toast("Only an admin can change the app clock");
  if(!(await fbSave("settings",{..._dtDoc(),id:"dateTime",mode:"auto",offsetMs:0}))) return;
  window._dtMan=false; render();
  toast("🕐 Back to automatic time ✓");
};
// ── Dedicated Date & Time tab (Settings) ──────────────────────────────
// ═══ v285 · Weekends & holidays (admin) ═══════════════════════════════════
// The work calendar behind overtime: which weekdays are the weekly rest days,
// New Year's Day, and dated holidays (each Eid — its dates change every year —
// and any day the management declares). Stored in settings/workCalendar.
function _wcDoc(){ return (state.settingsDocs||[]).find(x=>x.id==="workCalendar") || null; }
async function _wcSave(patch){
  if(!isAdmin()) return toast("Admin only");
  const docs = state.settingsDocs || (state.settingsDocs = []);
  const cur = _wcDoc(), c = workCal();
  // v286: keep every stored field (working hours, periods) — a patch changes only its own.
  const next = {...(cur||{}), id:"workCalendar", weekend:c.weekend.slice(), newYear:c.newYear, holidays:c.holidays.map(h=>({...h})),
    workStart:c.workStart, workEnd:c.workEnd, periods:c.periods.map(x=>({...x})),
    ...patch, updatedAt:new Date().toISOString(), updatedBy:(state.profile&&state.profile.uid)||""};
  // A new object, so every cached reading of the calendar is refreshed.
  if(cur) docs.splice(docs.indexOf(cur), 1, next); else docs.push(next);
  _wcCache = {src:null, cal:null};
  render();
  try{ if(await fbSave("settings", next)) saveToast("Work calendar saved \u2713"); }
  catch(e){ toast("\u26a0 Could not save the work calendar"); }
}
window.wcToggleWeekend = function(dow){
  const w = workCal().weekend.slice(), i = w.indexOf(dow);
  if(i>=0) w.splice(i,1); else w.push(dow);
  _wcSave({weekend:w.sort((a,b)=>a-b)});
};
window.wcToggleNewYear = function(){ _wcSave({newYear:!workCal().newYear}); };
// v286: the company's working hours — what is regular time on a working day.
window.wcSetHours = function(){
  const v = id => { const el=document.getElementById(id); return el ? String(el.value||"").trim() : ""; };
  const st = v("wcStart"), en = v("wcEnd");
  if(!st && !en) return _wcSave({workStart:"", workEnd:""});
  if(!/^([01]\d|2[0-3]):[0-5]\d$/.test(st) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(en) || st===en) return toast("Enter a start and an end time");
  _wcSave({workStart:st, workEnd:en});
};
// v286: hours that apply for a stretch of dates (Ramadan, summer…), to everyone.
window.wcAddPeriod = function(){
  const v = id => { const el=document.getElementById(id); return el ? String(el.value||"").trim() : ""; };
  const name = v("wpName"), from = v("wpFrom"), to = v("wpTo") || from, st = v("wpStart"), en = v("wpEnd");
  if(!name) return toast("Name the period \u2014 e.g. Ramadan 2027");
  if(!/^\d{4}-\d{2}-\d{2}$/.test(from)) return toast("Choose the first day");
  if(to < from) return toast("The last day is before the first day");
  if(!/^([01]\d|2[0-3]):[0-5]\d$/.test(st) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(en) || st===en) return toast("Enter the working hours for the period");
  const id = Date.now().toString(36) + Math.random().toString(36).slice(2,5);
  _wcSave({periods:workCal().periods.map(x=>({...x})).concat([{id, name, from, to, start:st, end:en}]).sort((a,b)=>a.from.localeCompare(b.from))});
};
window.wcDelPeriod = async function(id){
  const x = workCal().periods.find(p=>p.id===id); if(!x) return;
  if(!(await uiConfirm(`Remove "${x.name}" (${x.start}\u2013${x.end})?`, {okText:"Remove", danger:true}))) return;
  _wcSave({periods:workCal().periods.filter(p=>p.id!==id)});
};
window.wcAddHoliday = function(){
  const v = id => { const el=document.getElementById(id); return el ? String(el.value||"").trim() : ""; };
  const name = v("wcName"), from = v("wcFrom"), to = v("wcTo") || from;
  if(!name) return toast("Name the holiday \u2014 e.g. Eid al-Fitr");
  if(!/^\d{4}-\d{2}-\d{2}$/.test(from)) return toast("Choose the first day");
  if(to < from) return toast("The last day is before the first day");
  const id = Date.now().toString(36) + Math.random().toString(36).slice(2,5);
  const hol = workCal().holidays.map(h=>({...h})).concat([{id, name, from, to}]).sort((a,b)=>a.from.localeCompare(b.from));
  _wcSave({holidays:hol});
};
window.wcDelHoliday = async function(id){
  const h = workCal().holidays.find(x=>x.id===id); if(!h) return;
  if(!(await uiConfirm(`Remove "${h.name}" (${fmtDate(h.from)}${h.to!==h.from?" \u2013 "+fmtDate(h.to):""})?\n\nOvertime on those days goes back to being weekend or working-day overtime.`, {okText:"Remove", danger:true}))) return;
  _wcSave({holidays:workCal().holidays.filter(x=>x.id!==id)});
};
function workCalendarCard(){
  const c = workCal();
  const days = [6,0,1,2,3,4,5];   // Saturday first, as the Iraqi week runs
  const span = h => h.to!==h.from ? `${fmtDate(h.from)} \u2013 ${fmtDate(h.to)}` : fmtDate(h.from);
  const nDays = h => Math.round((new Date(h.to+"T00:00:00") - new Date(h.from+"T00:00:00"))/864e5) + 1;
  const byYear = {};
  c.holidays.forEach(h=>{ (byYear[h.from.slice(0,4)] = byYear[h.from.slice(0,4)] || []).push(h); });
  const years = Object.keys(byYear).sort().reverse();
  return `<div class="card">
    <div class="card-title">\u{1F5D3}\uFE0F Working hours, weekends &amp; holidays</div>
    <p style="font-size:12px;color:var(--muted);line-height:1.6;margin:6px 0 12px">The company calendar. It tells the app what is regular time and what is overtime: time outside the working hours, the weekly rest days and the holidays. Rates are set in Finance. Each employee can have their own hours and rest days, and who is paid overtime on which days, in Entry Manage \u203a Employees.</p>
    <div style="font-size:11px;font-weight:700;color:var(--muted);text-transform:uppercase;letter-spacing:.6px;margin-bottom:6px">Weekly rest days</div>
    <div role="group" aria-label="Weekly rest days" style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:12px">
      ${days.map(d=>{ const on=c.weekend.includes(d);
        return `<button type="button" class="btn btn-sm ${on?"btn-primary":"btn-ghost"}" aria-pressed="${on}" onclick="wcToggleWeekend(${d})">${on?"\u2713 ":""}${WEEKDAY_NAMES[d]}</button>`; }).join("")}
    </div>
    <label style="display:flex;align-items:center;gap:8px;font-size:13px;cursor:pointer;margin-bottom:14px">
      <input type="checkbox" ${c.newYear?"checked":""} onchange="wcToggleNewYear()" style="width:18px;height:18px">
      New Year's Day (1 January) is a holiday every year
    </label>
    <div style="font-size:11px;font-weight:700;color:var(--muted);text-transform:uppercase;letter-spacing:.6px;margin-bottom:6px">Working hours</div>
    <div style="display:flex;gap:8px;align-items:flex-end;flex-wrap:wrap;margin-bottom:6px">
      <div class="field" style="margin:0"><label>From</label><input type="time" id="wcStart" value="${escapeHtml(c.workStart)}"></div>
      <div class="field" style="margin:0"><label>To</label><input type="time" id="wcEnd" value="${escapeHtml(c.workEnd)}"></div>
      <button type="button" class="btn btn-sm btn-primary" onclick="wcSetHours()">Save hours</button>
    </div>
    <div style="font-size:11px;color:var(--muted);line-height:1.6;margin-bottom:12px">${c.workStart
      ? `On a working day, time outside ${escapeHtml(c.workStart)}\u2013${escapeHtml(c.workEnd)} is overtime; overtime logged inside it is flagged in Data health.`
      : `Not set: the app cannot yet tell regular time from overtime on a working day.`} A night shift can end after midnight. People with other hours get their own in Entry Manage \u203a Employees.</div>
    <div style="font-size:11px;font-weight:700;color:var(--muted);text-transform:uppercase;letter-spacing:.6px;margin-bottom:6px">Hours for a period</div>
    ${c.periods.length ? c.periods.map(x=>`<div style="display:flex;align-items:center;gap:10px;padding:8px 10px;border:1px solid var(--line);border-radius:10px;margin-bottom:6px">
        <div style="flex:1;min-width:0"><div style="font-weight:700;font-size:13px">\u{1F552} ${escapeHtml(x.name)} \u00b7 ${escapeHtml(x.start)}\u2013${escapeHtml(x.end)}</div>
          <div style="font-size:11px;color:var(--muted)">${span(x)}</div></div>
        <button type="button" class="btn btn-sm btn-ghost" onclick="wcDelPeriod(${jsArg(x.id)})" aria-label="Remove ${escapeHtml(x.name)}">Remove</button>
      </div>`).join("") : `<div style="font-size:12px;color:var(--muted);margin-bottom:6px">None. Add one for Ramadan or any stretch of dates with different hours.</div>`}
    <details style="margin:4px 0 14px"><summary style="cursor:pointer;font-size:12px;font-weight:700;color:var(--ink-brand)">+ Add hours for a period</summary>
      <div class="form-grid" style="margin-top:8px">
        <div class="field full"><label>Name</label><input id="wpName" list="wpNames" placeholder="Ramadan 2027, summer hours…">
          <datalist id="wpNames"><option value="Ramadan"><option value="Summer hours"><option value="Winter hours"></datalist></div>
        <div class="field"><label>First day</label><input type="date" id="wpFrom"></div>
        <div class="field"><label>Last day</label><input type="date" id="wpTo"></div>
        <div class="field"><label>From</label><input type="time" id="wpStart"></div>
        <div class="field"><label>To</label><input type="time" id="wpEnd"></div>
      </div>
      <div class="btn-row"><button type="button" class="btn btn-primary" onclick="wcAddPeriod()">+ Add period</button></div>
    </details>
    <div style="font-size:11px;font-weight:700;color:var(--muted);text-transform:uppercase;letter-spacing:.6px;margin-bottom:6px">Holidays</div>
    ${years.length ? years.map(y=>`<div style="margin-bottom:10px">
        <div style="font-size:12px;font-weight:800;color:var(--ink-brand);margin:4px 0">${y}</div>
        ${byYear[y].map(h=>`<div style="display:flex;align-items:center;gap:10px;padding:8px 10px;border:1px solid var(--line);border-radius:10px;margin-bottom:6px">
          <div style="flex:1;min-width:0"><div style="font-weight:700;font-size:13px">\u{1F389} ${escapeHtml(h.name)}</div>
            <div style="font-size:11px;color:var(--muted)">${span(h)} \u00b7 ${nDays(h)} day${nDays(h)===1?"":"s"}</div></div>
          <button type="button" class="btn btn-sm btn-ghost" onclick="wcDelHoliday(${jsArg(h.id)})" aria-label="Remove ${escapeHtml(h.name)}">Remove</button>
        </div>`).join("")}
      </div>`).join("")
    : `<div class="empty" style="padding:10px">No dated holidays yet. Add each Eid when its dates are announced, and any day the management declares a holiday.</div>`}
    <div style="border-top:1px solid var(--line);margin-top:10px;padding-top:12px">
      <div style="font-size:12px;font-weight:700;margin-bottom:8px">Add a holiday</div>
      <div class="form-grid">
        <div class="field full"><label>Name</label>
          <input id="wcName" list="wcNames" placeholder="Eid al-Fitr, Eid al-Adha, management decision…">
          <datalist id="wcNames"><option value="Eid al-Fitr"><option value="Eid al-Adha"><option value="Management decision"></datalist></div>
        <div class="field"><label>First day</label><input type="date" id="wcFrom"></div>
        <div class="field"><label>Last day</label><input type="date" id="wcTo"></div>
      </div>
      <div class="btn-row"><button type="button" class="btn btn-primary" onclick="wcAddHoliday()">+ Add holiday</button></div>
      <div style="font-size:11px;color:var(--muted);margin-top:6px;line-height:1.6">Leave the last day empty for a one-day holiday. A holiday that falls on a weekend counts as a holiday.</div>
    </div>
  </div>`;
}
Object.assign(window,{workCalendarCard});

function renderDateTime(){
  if(!isAdmin()) return `<div class="card"><div class="empty">Admin only.</div></div>`;
  const tz=getAppTZ();
  return `
  <div class="card" style="background:linear-gradient(135deg,var(--t1B3A6B,#1B3A6B) 0%,var(--t2E5FA3,#2E5FA3) 100%);color:#fff;text-align:center;padding:28px 16px">
    <div style="font-size:10px;letter-spacing:1.5px;opacity:.75;text-transform:uppercase">Business Time</div>
    <div id="dtClock" style="font-family:'DM Serif Display',serif;font-size:28px;font-weight:700;color:var(--acc,#C9A84C);margin:8px 0 4px;letter-spacing:1px;line-height:1">--:--:--</div>
    <div id="dtDate" style="font-size:13px;opacity:.9">—</div>
    <div style="font-size:10px;opacity:.65;margin-top:8px">${escapeHtml(tz)}${_dtDoc().mode==="manual"?' · <span style="color:#F0D68A;font-weight:700">MANUAL</span>':''}</div>
  </div>

  <div class="card">
    <div class="card-title">🕐 Set Date & Time</div>
    <div style="display:flex;gap:6px;margin:10px 0 12px">
      <button class="btn ${_dtDoc().mode!=="manual"?"btn-primary":"btn-secondary"}" style="flex:1" onclick="clearManualDT()">⚡ Automatic</button>
      <button class="btn ${_dtDoc().mode==="manual"?"btn-primary":"btn-secondary"}" style="flex:1" onclick="window._dtMan=true;render()">✍️ Manual</button>
    </div>
    <div id="dtManualRow" style="display:${_dtDoc().mode==="manual"||window._dtMan/* v347: kept when the screen is drawn again */?"flex":"none"};gap:8px;flex-wrap:wrap;align-items:center">
      <input type="datetime-local" id="dtManual" value="${(()=>{const n=appNow();return `${n.getFullYear()}-${String(n.getMonth()+1).padStart(2,"0")}-${String(n.getDate()).padStart(2,"0")}T${String(n.getHours()).padStart(2,"0")}:${String(n.getMinutes()).padStart(2,"0")}`})()}" style="flex:1;min-width:190px;padding:9px 10px;border:1.5px solid var(--line);border-radius:8px;font-size:13px;background:var(--card,#fff);color:var(--text)">
      <button class="btn btn-primary" onclick="applyManualDT()">Apply</button>
    </div>
  </div>

  ${workCalendarCard()}

  <div class="card">
    <div class="card-title">🌍 Timezone</div>
    ${TZ_GROUPS.map(([region,list])=>`
      <div style="margin-bottom:16px">
        <div style="font-size:10px;font-weight:700;color:var(--muted);letter-spacing:.6px;text-transform:uppercase;margin-bottom:7px">${region}</div>
        <div style="display:grid;gap:6px">
          ${list.map(([v,l])=>`<label style="display:flex;align-items:center;gap:10px;padding:10px 12px;border:1.5px solid ${tz===v?'#C9A84C':'var(--line)'};border-radius:8px;cursor:pointer;background:${tz===v?'#FFF8E1':'transparent'}">
            <input type="radio" name="dtTz" value="${v}" ${tz===v?"checked":""} onchange="saveAppTZ(this.value)" style="width:16px;height:16px;accent-color:var(--acc,#C9A84C);flex:0 0 auto">
            <span style="font-size:13px;font-weight:${tz===v?'800':'500'};color:${tz===v?'var(--ink-brand)':'var(--text)'}">${l}</span>
          </label>`).join("")}
        </div>
      </div>`).join("")}
  </div>`;
}
// Ticking clock — updates two DOM nodes directly (not a full re-render) once a
// second while this tab is open, and stops itself the moment it isn't.
window._dtInit=function(){
  clearInterval(window._dtClockTimer);
  function tick(){
    if(state.tab!=="Date & Time"){ clearInterval(window._dtClockTimer); return; }
    const timeEl=document.getElementById('dtClock'), dateEl=document.getElementById('dtDate');
    if(!timeEl){ clearInterval(window._dtClockTimer); return; }
    try{
      const tz=getAppTZ(), now=appNow();
      timeEl.textContent=new Intl.DateTimeFormat('en-GB',{timeZone:tz,hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:false}).format(now);
      dateEl.textContent=new Intl.DateTimeFormat('en-GB',{timeZone:tz,weekday:'long',day:'numeric',month:'long',year:'numeric'}).format(now);
    }catch(e){}
  }
  tick();
  window._dtClockTimer=setInterval(tick,1000);
};
// Retyping a password rebuilt the entire Profile screen on every character.
// Only two indicators depend on the value, so only those are refreshed.
window.pwSet = function(k, v){
  window.profileForm[k] = v;
  const f = window.profileForm;
  const s = document.getElementById("pwStrength");
  if(s) s.innerHTML = f.newPass ? passwordStrengthBar(f.newPass) : "";
  // v342: the button was drawn disabled and nothing switched it on while typing,
  // so a password could not be changed from here at all.
  const g = document.getElementById("pwGo");
  if(g) g.disabled = !f.current || !f.newPass || f.newPass!==f.confirm || f.newPass.length<6;
  const m = document.getElementById("pwMatch");
  if(m){
    const both = f.newPass && f.confirm;
    const ok = f.newPass === f.confirm;
    m.innerHTML = both
      ? `<div class="field full" style="padding:8px 12px;border-radius:8px;background:${ok?"#E8F5E9":"#FDECEA"};color:${ok?"#2E7D32":"#C62828"};font-size:12px;font-weight:700">${ok?"\u2713 Passwords match":"\u2717 Passwords do not match"}</div>`
      : "";
  }
};

function renderProfile(){
  const p = state.profile || {};
  const u = state.user || {};
  const role = (p.role || 'employee').toUpperCase();
  const roleColor = role === 'ADMIN' ? '#7A5D12' : role === 'HR' ? '#2E5FA3' : '#2E7D32';

  // Last sign-in info
  const lastSignIn = u.metadata?.lastSignInTime ? new Date(u.metadata.lastSignInTime).toLocaleString('en-GB') : 'Unknown';
  const accountCreated = u.metadata?.creationTime ? new Date(u.metadata.creationTime).toLocaleString('en-GB') : 'Unknown';

  if(!profileForm) profileForm = { current:"", newPass:"", confirm:"", showOldPass:false, showNewPass:false };

  const _sn=(typeof sysNotifEnabled==="function")&&sysNotifEnabled();
  return `

<div class="card" style="background:linear-gradient(135deg,var(--t1B3A6B,#1B3A6B) 0%,var(--t2E5FA3,#2E5FA3) 100%);color:white;border:2px solid var(--acc,#C9A84C)">
    <div style="display:flex;align-items:center;gap:14px">
      <div onclick="document.getElementById('profilePhotoInput').click()" title="Tap to change photo" style="position:relative;width:64px;height:64px;border:2px solid var(--acc,#C9A84C);border-radius:12px;display:flex;align-items:center;justify-content:center;background:var(--t1B3A6B,#1B3A6B);flex-shrink:0;cursor:pointer;overflow:hidden">
        ${p.photoData?`<img src="${p.photoData}" alt="Profile photo" style="width:100%;height:100%;object-fit:cover">`:`<span style="font-family:'DM Serif Display',serif;font-size:18px;color:var(--acc,#C9A84C);font-weight:700">${escapeHtml((p.name||'?').charAt(0).toUpperCase())}</span>`}
        <span style="position:absolute;right:-1px;bottom:-1px;width:22px;height:22px;background:var(--acc,#C9A84C);color:var(--acc-on,#1B3A6B);border-radius:12px 0 10px 0;display:flex;align-items:center;justify-content:center;font-size:12px;box-shadow:0 0 0 2px var(--t1B3A6B,#1B3A6B)">📷</span>
      </div>
      <input type="file" id="profilePhotoInput" accept="image/*" onchange="uploadProfilePhoto(this)" style="display:none">
      <div style="flex:1;min-width:0">
        <h2 style="font-family:'DM Serif Display',serif;font-size:22px;color:white;margin:0;line-height:1.2">${escapeHtml(p.name || 'User')}</h2>
        <div style="font-size:12px;color:var(--tB8CFE8,#B8CFE8);margin-top:4px">${escapeHtml(p.email || '')}</div>
        <div style="margin-top:8px;display:flex;align-items:center;gap:10px;flex-wrap:wrap">
          <span class="role-b" style="--rc:${roleColor}">${role}</span>
          ${p.photoData
            ? `<button onclick="removeProfilePhoto()" style="background:rgba(255,255,255,0.15);color:#fff;border:none;font-size:11px;padding:4px 10px;border-radius:12px;cursor:pointer;font-family:inherit">Remove photo</button>`
            : `<button onclick="document.getElementById('profilePhotoInput').click()" style="background:rgba(255,255,255,0.15);color:#fff;border:none;font-size:11px;padding:4px 10px;border-radius:12px;cursor:pointer;font-family:inherit">📷 Add photo</button>`}
        </div>
      </div>
    </div>
  </div>

  ${typeof evProfileCard==="function" ? evProfileCard() : ""}

  <div class="card">
    <div class="sec-hdr" style="display:flex;align-items:center;gap:8px"><span style="background:var(--acc,#C9A84C);color:var(--acc-on,#1B3A6B);font-size:11px;padding:2px 8px;border-radius:12px;font-weight:700">01</span> Account Information</div>
    <div style="display:grid;gap:10px;margin-top:10px">
      <div style="display:flex;justify-content:space-between;padding:10px 14px;border:1px solid var(--line);border-radius:8px;background:var(--card)">
        <span style="color:var(--muted);font-size:12px">Email</span>
        <strong style="color:var(--t1B3A6B,#1B3A6B)">${escapeHtml(p.email || 'N/A')}</strong>
      </div>
      <div style="display:flex;justify-content:space-between;padding:10px 14px;border:1px solid var(--line);border-radius:8px;background:var(--card)">
        <span style="color:var(--muted);font-size:12px">Full Name</span>
        <strong style="color:var(--t1B3A6B,#1B3A6B)">${escapeHtml(p.name || 'N/A')}</strong>
      </div>
      ${p.employeeName ? `<div style="display:flex;justify-content:space-between;padding:10px 14px;border:1px solid var(--line);border-radius:8px;background:var(--card)">
        <span style="color:var(--muted);font-size:12px">Tracked As</span>
        <strong style="color:var(--t1B3A6B,#1B3A6B)">${escapeHtml(p.employeeName)}</strong>
      </div>` : ''}
      <div style="display:flex;justify-content:space-between;padding:10px 14px;border:1px solid var(--line);border-radius:8px;background:var(--card)">
        <span style="color:var(--muted);font-size:12px">Role</span>
        <span class="role-b" style="--rc:${roleColor}">${role}</span>
      </div>
      <div style="display:flex;justify-content:space-between;padding:10px 14px;border:1px solid var(--line);border-radius:8px;background:var(--card)">
        <span style="color:var(--muted);font-size:12px">Last Sign In</span>
        <span style="color:var(--t1B3A6B,#1B3A6B);font-size:12px">${lastSignIn}</span>
      </div>
      <div style="display:flex;justify-content:space-between;padding:10px 14px;border:1px solid var(--line);border-radius:8px;background:var(--card)">
        <span style="color:var(--muted);font-size:12px">Account Created</span>
        <span style="color:var(--t1B3A6B,#1B3A6B);font-size:12px">${accountCreated}</span>
      </div>
    </div>
  </div>

  <div class="card">
    <div class="sec-hdr" style="display:flex;align-items:center;gap:8px"><span style="background:var(--acc,#C9A84C);color:var(--acc-on,#1B3A6B);font-size:11px;padding:2px 8px;border-radius:12px;font-weight:700">02</span> 🔒 Change Password</div>
    <p style="font-size:12px;color:var(--muted);margin:0 0 12px">Keep your account safe by using a strong password. Minimum 6 characters.</p>

    <div class="form-grid">
      <div class="field full"><label>Current Password <span class="req">*</span></label>
        <div style="position:relative">
          <input type="${profileForm.showOldPass?'text':'password'}" id="profCurrent" value="${escapeHtml(profileForm.current)}" oninput="pwSet('current',this.value)" placeholder="Enter your current password" autocomplete="current-password" style="padding-right:42px">
          <button type="button" onclick="window.profileForm.showOldPass=!window.profileForm.showOldPass;render()" style="position:absolute;right:8px;top:50%;transform:translateY(-50%);background:transparent;border:none;cursor:pointer;font-size:16px;color:var(--muted)">${profileForm.showOldPass?'🙈':'👁'}</button>
        </div>
      </div>
      <div class="field"><label>New Password <span class="req">*</span></label>
        <div style="position:relative">
          <input type="${profileForm.showNewPass?'text':'password'}" id="profNew" value="${escapeHtml(profileForm.newPass)}" oninput="pwSet('newPass',this.value)" placeholder="At least 6 characters" autocomplete="new-password" style="padding-right:42px">
          <button type="button" onclick="window.profileForm.showNewPass=!window.profileForm.showNewPass;render()" style="position:absolute;right:8px;top:50%;transform:translateY(-50%);background:transparent;border:none;cursor:pointer;font-size:16px;color:var(--muted)">${profileForm.showNewPass?'🙈':'👁'}</button>
        </div>
      </div>
      <div class="field"><label>Confirm Password <span class="req">*</span></label>
        <input type="password" value="${escapeHtml(profileForm.confirm)}" oninput="pwSet('confirm',this.value)" placeholder="Repeat new password" autocomplete="new-password">
      </div>
      <div class="field full" id="pwStrength">${profileForm.newPass ? passwordStrengthBar(profileForm.newPass) : ''}</div>
      <div class="field full" id="pwMatch">${profileForm.newPass && profileForm.confirm ? `<div class="field full" style="padding:8px 12px;border-radius:8px;background:${profileForm.newPass===profileForm.confirm ? '#E8F5E9' : '#FFEBEE'};border:1px solid ${profileForm.newPass===profileForm.confirm ? '#A5D6A7' : '#EF9A9A'};font-size:12px;color:${profileForm.newPass===profileForm.confirm ? '#2E7D32' : '#C62828'};font-weight:600">
        ${profileForm.newPass===profileForm.confirm ? '✓ Passwords match' : '✗ Passwords do not match'}
      </div>` : ''}</div>
    </div>
    <div class="btn-row" style="margin-top:14px">
      <button class="btn btn-primary" id="pwGo" onclick="changeMyPassword()" ${(!profileForm.current||!profileForm.newPass||profileForm.newPass!==profileForm.confirm||profileForm.newPass.length<6)?'disabled':''}>🔐 Update Password</button>
      <button class="btn btn-ghost" onclick="window.profileForm={current:'',newPass:'',confirm:'',showOldPass:false,showNewPass:false};render()">Clear</button>
    </div>
  </div>

  <div class="card">
    <div class="sec-hdr" style="display:flex;align-items:center;gap:8px"><span style="background:var(--acc,#C9A84C);color:var(--acc-on,#1B3A6B);font-size:11px;padding:2px 8px;border-radius:12px;font-weight:700">03</span> 🔑 Forgot Password?</div>
    <p style="font-size:12px;color:var(--muted);margin:0 0 12px">If you can't remember your current password, click below to receive a reset link via email.</p>
    <button class="btn btn-ghost" style="background:#FFF8E1;border:1px solid #C9A84C;color:#7F6000" onclick="requestPasswordReset()">📧 Send Reset Link to ${escapeHtml(p.email || '')}</button>
  </div>

  <div class="card">
    <div class="sec-hdr" style="display:flex;align-items:center;gap:8px"><span style="background:var(--acc,#C9A84C);color:var(--acc-on,#1B3A6B);font-size:11px;padding:2px 8px;border-radius:12px;font-weight:700">04</span> 🚪 Sign Out</div>
    <p style="font-size:12px;color:var(--muted);margin:0 0 12px">Sign out from this device. You'll need to enter your credentials again to sign back in.</p>
    <button class="btn btn-danger" onclick="uiConfirm('Sign out from this device?').then(ok=>{if(ok)doSignOut()})">Sign Out</button>
  </div>


  <div class="card" style="background:var(--tF5F8FC,#F5F8FC);border:1px dashed var(--line)">
    <div style="font-size:12px;color:var(--muted);text-align:center;line-height:1.6">
      <strong style="color:var(--t1B3A6B,#1B3A6B)">EjafTech Girêk</strong><br>
      Account managed via Firebase Authentication · Your data is encrypted and secure<br><span style="font-size:10px;font-style:italic;letter-spacing:0.6px;color:var(--muted)">Powered by Siwar</span>
    </div>
  </div>`;
}

// ═══ v286 · Each employee's own working schedule ══════════════════════════
// Working hours, weekly rest days and date-ranged hours for one person, when
// they differ from the company calendar (Settings › Date & Time). Edited in
// place in Entry Manage › Employees; saved with that person's permissions.
const _DOW_ORDER = [6,0,1,2,3,4,5];   // Saturday first, as the Iraqi week runs
function _schedSummary(emp){
  const e = empSched(emp), c = workCal();
  const rd = restDaysFor(emp).slice().sort((a,b)=>_DOW_ORDER.indexOf(a)-_DOW_ORDER.indexOf(b)).map(d=>WEEKDAY_NAMES[d].slice(0,3)).join(", ") || "none";
  const hrs = e && e.start ? `${e.start}\u2013${e.end}` : c.workStart ? `${c.workStart}\u2013${c.workEnd}` : "hours not set";
  const per = e && e.periods.length ? ` \u00b7 ${e.periods.length} own period${e.periods.length>1?"s":""}` : "";
  return `${e ? "Own" : "Company"} \u00b7 ${hrs} \u00b7 rest ${rd}${per}`;
}
function schedRowHTML(emp){
  const open = window._schedEdit === emp;
  const head = `<div style="flex-basis:100%;display:flex;gap:10px;align-items:center;flex-wrap:wrap;border-top:1px dashed var(--tE2E8F0,#E2E8F0);padding-top:8px">
    <span style="font-size:12px;font-weight:700;color:var(--c-hours)">\u{1F552} Schedule</span>
    <span style="font-size:12px;flex:1;min-width:160px">${escapeHtml(_schedSummary(emp))}</span>
    <button type="button" class="btn btn-sm ${open?"btn-ghost":"btn-secondary"}" onclick="schedEditOpen(${jsArg(emp)})">${open?"Close":"Edit"}</button></div>`;
  if(!open) return head;
  const d = window._schedDraft || {};
  const c = workCal();
  const per = (d.periods||[]);
  return head + `<div class="sched-ed" style="flex-basis:100%">
    <label style="display:flex;align-items:center;gap:8px;font-size:13px;font-weight:700;cursor:pointer;margin:4px 0 10px">
      <input type="checkbox" ${d.own?"checked":""} onchange="schedDraftSet('own',this.checked)" style="width:18px;height:18px">
      ${escapeHtml(emp)} has their own schedule
    </label>
    ${!d.own ? `<div style="font-size:12px;color:var(--muted);line-height:1.6">Follows the company calendar: ${escapeHtml(c.workStart?c.workStart+"\u2013"+c.workEnd:"hours not set")}, rest days ${escapeHtml(c.weekend.map(x=>WEEKDAY_NAMES[x].slice(0,3)).join(", ")||"none")}, and its periods.</div>` : `
    <div style="display:flex;gap:8px;align-items:flex-end;flex-wrap:wrap;margin-bottom:8px">
      <div class="field" style="margin:0"><label>Working from</label><input type="time" value="${escapeHtml(d.start||"")}" onchange="schedDraftSet('start',this.value)"></div>
      <div class="field" style="margin:0"><label>To</label><input type="time" value="${escapeHtml(d.end||"")}" onchange="schedDraftSet('end',this.value)"></div>
    </div>
    <div style="font-size:11px;font-weight:700;color:var(--muted);text-transform:uppercase;letter-spacing:.6px;margin:6px 0">Weekly rest days</div>
    <div role="group" aria-label="Rest days for ${escapeHtml(emp)}" style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px">
      ${_DOW_ORDER.map(x=>{ const on=(d.restDays||[]).includes(x);
        return `<button type="button" class="btn btn-sm ${on?"btn-primary":"btn-ghost"}" aria-pressed="${on}" onclick="schedDraftRest(${x})">${on?"\u2713 ":""}${WEEKDAY_NAMES[x].slice(0,3)}</button>`; }).join("")}
    </div>
    <div style="font-size:11px;font-weight:700;color:var(--muted);text-transform:uppercase;letter-spacing:.6px;margin:6px 0">Own hours for a period</div>
    ${per.length ? per.map((x,i)=>`<div style="display:flex;align-items:center;gap:8px;padding:6px 8px;border:1px solid var(--line);border-radius:8px;margin-bottom:6px;font-size:12px">
        <span style="flex:1;min-width:0">\u{1F552} <b>${escapeHtml(x.name)}</b> \u00b7 ${escapeHtml(x.start)}\u2013${escapeHtml(x.end)} \u00b7 ${fmtDate(x.from)}${x.to!==x.from?" \u2013 "+fmtDate(x.to):""}</span>
        <button type="button" class="btn btn-sm btn-ghost" onclick="schedDraftDelPeriod(${i})">Remove</button></div>`).join("") : `<div style="font-size:12px;color:var(--muted);margin-bottom:6px">None \u2014 company periods (e.g. Ramadan) still apply.</div>`}
    <div class="form-grid">
      <div class="field full"><label>Period name</label><input id="spName" placeholder="Night shift, project hours…"></div>
      <div class="field"><label>First day</label><input type="date" id="spFrom"></div>
      <div class="field"><label>Last day</label><input type="date" id="spTo"></div>
      <div class="field"><label>From</label><input type="time" id="spStart"></div>
      <div class="field"><label>To</label><input type="time" id="spEnd"></div>
    </div>
    <div class="btn-row"><button type="button" class="btn btn-sm btn-secondary" onclick="schedDraftAddPeriod()">+ Add period</button></div>`}
    <div class="btn-row" style="margin-top:10px">
      <button type="button" class="btn btn-primary" onclick="schedSave(${jsArg(emp)})">Save schedule</button>
      <button type="button" class="btn btn-ghost" onclick="schedEditOpen(null)">Cancel</button>
    </div>
  </div>`;
}
window.schedEditOpen = function(emp){
  if(!emp || window._schedEdit === emp){ window._schedEdit = null; window._schedDraft = null; render(); return; }
  const e = empSched(emp), c = workCal();
  // Start from what applies today, so ticking "own schedule" begins from the company's.
  window._schedDraft = e
    ? {own:true, start:e.start, end:e.end, restDays:(e.restDays||c.weekend).slice(), periods:e.periods.map(x=>({...x}))}
    : {own:false, start:c.workStart, end:c.workEnd, restDays:c.weekend.slice(), periods:[]};
  window._schedEdit = emp;
  render();
};
window.schedDraftSet = function(k, v){ if(!window._schedDraft) return; window._schedDraft[k] = v; if(k==="own") render(); };
window.schedDraftRest = function(x){
  const d = window._schedDraft; if(!d) return;
  const r = (d.restDays||[]).slice(), i = r.indexOf(x);
  if(i>=0) r.splice(i,1); else r.push(x);
  d.restDays = r; render();
};
window.schedDraftAddPeriod = function(){
  const d = window._schedDraft; if(!d) return;
  const v = id => { const el=document.getElementById(id); return el ? String(el.value||"").trim() : ""; };
  const name = v("spName"), from = v("spFrom"), to = v("spTo") || from, st = v("spStart"), en = v("spEnd");
  if(!name) return toast("Name the period");
  if(!/^\d{4}-\d{2}-\d{2}$/.test(from)) return toast("Choose the first day");
  if(to < from) return toast("The last day is before the first day");
  if(!/^([01]\d|2[0-3]):[0-5]\d$/.test(st) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(en) || st===en) return toast("Enter the working hours for the period");
  d.periods = (d.periods||[]).concat([{id:Date.now().toString(36)+Math.random().toString(36).slice(2,5), name, from, to, start:st, end:en}])
    .sort((a,b)=>a.from.localeCompare(b.from));
  render();
};
window.schedDraftDelPeriod = function(i){ const d = window._schedDraft; if(!d) return; d.periods.splice(i,1); render(); };
window.schedSave = async function(emp){
  const d = window._schedDraft; if(!d) return;
  // v347: a period filled in without "+ Add period" was left out, under "Schedule saved ✓"
  if(d.own && ["spName","spFrom","spStart","spEnd"].some(id => { const el = document.getElementById(id); return el && el.value; })){
    const n = (d.periods||[]).length; window.schedDraftAddPeriod(); if((d.periods||[]).length === n) return;
  }
  if(await saveEmpSchedule(emp, d)){ window._schedEdit = null; window._schedDraft = null; render(); }
};

// v347: the counters and the report log vanished from the screen each time a
// record came in from another phone; they stay until they are closed or the
// person leaves the screen.
function _emBox(id, html){
  (window._emBoxes = window._emBoxes || {})[id] = html;
  const el = document.getElementById(id);
  if(el){ el.style.display = html ? "block" : "none"; el.innerHTML = html; }
}
function _emBoxHTML(id){ const h = (window._emBoxes||{})[id] || ""; return `<div id="${id}" style="margin-top:10px;font-size:12px;display:${h?"block":"none"}">${h}</div>`; }
// v347: without a connection these two lists are not on the phone: "No counters
// yet" and "No reports logged yet" were not true.
async function _emDocs(col){
  if(isOffline()) throw new Error("this needs an internet connection");
  const {db, collection, getDocs} = window.__fb, snap = await getDocs(collection(db, col));
  if(snap.metadata && snap.metadata.fromCache) throw new Error("the server did not answer, try again on a better signal");
  return snap;
}
function renderEntryManage(){
  if(window._lastViewTab!==state.tab || window.__navFade) window._emBoxes = {};
  if(!isAdmin()) return `<div class="card"><p style="text-align:center;color:var(--muted);padding:20px">Admin only.</p></div>`;
  const projects = [...new Set(state.daily.map(r=>r.project).filter(Boolean))].sort();
  const emv = window._emView || "counters";
  let h = _pills('_emView',[{id:"counters",ic:"🔢",lb:"Counters"},{id:"employees",ic:"👷",lb:"Employees"},{id:"clients",ic:"🤝",lb:"Clients"},{id:"requests",ic:"📨",lb:"Requests"}]);
  if(emv==="counters") h += `
  <div class="card" style="border-left:4px solid var(--acc,#C9A84C)">
    <div class="sec-hdr" style="display:flex;align-items:center;gap:8px">
      <span style="background:var(--acc,#C9A84C);color:var(--acc-on,#1B3A6B);font-size:11px;padding:2px 8px;border-radius:12px;font-weight:700">⚙</span>
      Report Counter Management
    </div>
    <p style="font-size:12px;color:var(--muted);margin-bottom:12px;line-height:1.6">
      Every report family runs its <strong>own sequence</strong>: HR-2026-0001 · DL- · TR- · RPT- · PM- · INC- · FMR- · FMT-…<br>
      Reset zeroes <strong>all sequences</strong> for the current year so each family restarts from 0001.
    </p>
    <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center">
      <button class="btn btn-secondary" onclick="viewReportCounter()" style="font-size:12px">👁 View All Counters</button>
      <button class="btn btn-danger" onclick="resetReportCounter()" style="font-size:12px">🔄 Reset ALL to 0001</button>
      <button class="btn btn-secondary" onclick="viewReportLog()" style="font-size:12px">📜 Report Log</button>
    </div>
    ${_emBoxHTML("counterStatus")}
    ${_emBoxHTML("reportLogBox")}
  </div>

  <div class="card" style="border-left:4px solid #2E7D32">
    <div class="sec-hdr" style="display:flex;align-items:center;gap:8px">
      <span style="background:#2E7D32;color:white;font-size:11px;padding:2px 8px;border-radius:12px;font-weight:700">📋</span>
      Daily Log Entry Numbering
    </div>
    <p style="font-size:12px;color:var(--muted);margin-bottom:12px;line-height:1.6">
      Each Daily Log entry gets a unique sequential number (001, 002, 003...).<br>
      Use <strong>Assign Numbers</strong> to number your existing entries by date order.<br>
      New entries will auto-number from that point forward.
    </p>
    <div style="background:#f0fff4;border:1px solid #a5d6a7;border-radius:8px;padding:10px;margin-bottom:12px;font-size:12px;color:#2E7D32">
      📊 Current entries: <strong>${state.daily.length}</strong> total · 
      <strong>${state.daily.filter(r=>r.entryNo).length}</strong> numbered · 
      <strong>${state.daily.filter(r=>!r.entryNo).length}</strong> without number
    </div>
    <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center">
      <button class="btn btn-primary" onclick="assignDailyNumbers()" style="font-size:12px;background:#2E7D32;border-color:#2E7D32">
        ✅ Assign Numbers to Existing Entries
      </button>
      <button class="btn btn-danger" onclick="resetDailyNumbers()" style="font-size:12px">
        🔄 Reset All Numbers
      </button>
    </div>
  </div>

  ${typeof phStorageHTML==="function"?phStorageHTML():""}
  <div class="card" style="border-left:4px solid var(--acc,#C9A84C);background:#FEF3C7">
    <div class="sec-hdr" style="display:flex;align-items:center;gap:8px">
      <span style="background:var(--acc,#C9A84C);color:var(--acc-on,#1B3A6B);font-size:11px;padding:2px 8px;border-radius:12px;font-weight:700">🧹</span>
      Storage Cleanup
    </div>
    <p style="font-size:12px;color:#7F6000;margin-bottom:12px;line-height:1.6">
      Deletes photos only from Daily Log entries matching BOTH the date range AND project. Text descriptions are preserved.
    </p>
    <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:flex-end">
      <div>
        <label style="font-size:10px;color:#7F6000;display:block;margin-bottom:2px">From Date</label>
        <input type="date" id="purgeFrom" style="padding:6px 10px;border:1px solid var(--acc,#C9A84C);border-radius:8px;font-size:12px">
      </div>
      <div>
        <label style="font-size:10px;color:#7F6000;display:block;margin-bottom:2px">To Date</label>
        <input type="date" id="purgeTo" style="padding:6px 10px;border:1px solid var(--acc,#C9A84C);border-radius:8px;font-size:12px">
      </div>
      <div>
        <label style="font-size:10px;color:#7F6000;display:block;margin-bottom:2px">Project</label>
        <select id="purgeProject" style="padding:6px 10px;border:1px solid var(--acc,#C9A84C);border-radius:8px;font-size:12px;max-width:170px">
          <option value="">All Projects</option>
          ${projects.map(p=>`<option value="${escapeHtml(p)}">${escapeHtml(p)}</option>`).join("")}
        </select>
      </div>
      <button class="btn btn-sm" style="background:#C62828;border:none;color:white;font-weight:700;padding:8px 16px;border-radius:8px" onclick="purgeResolutionImagesCustom()">🗑️ Purge Images</button>
    </div>
  </div>`;
  if(emv==="employees") h += `  <!-- ═══ PER-EMPLOYEE ENTRY PERMISSIONS (Admin) ═══ -->
  <div class="card" style="border-left:4px solid var(--s0277BD,#0277BD)">
    <div class="sec-hdr" style="display:flex;align-items:center;gap:8px">
      <span style="background:var(--s0277BD,#0277BD);color:white;font-size:11px;padding:2px 8px;border-radius:12px;font-weight:700">🔐</span>
      Entry Permissions per Employee
    </div>
    <p style="font-size:12px;color:var(--muted);margin-bottom:12px;line-height:1.6">
      Control what each employee must provide when adding a Daily Log entry.<br>
      <strong>GPS Required:</strong> employee location captured automatically on save (entry still saves if denied, marked "GPS denied").<br>
      <strong>Resolution Required:</strong> description text + at least 1 photo mandatory.<br>
      <strong>Area/Site Required:</strong> employee must pick an Area + Site (only for projects that have areas).<br>
      <strong>Device Tracking:</strong> shows a Device picker in Daily Log; employee can update device Status + Install Date (syncs centrally).<br>
      <strong>Full Device Edit:</strong> employee can edit ALL device fields from Daily Log (IP, model, vendor…). Requires Device Tracking.<br>
      <strong>Overtime:</strong> the kinds of day this employee is paid overtime on — working days, weekends, holidays. Overtime cannot be logged for the others, and Data health flags any already logged.<br>
      <strong>Schedule:</strong> the employee's working hours and weekly rest days, and hours for a period of dates. Time outside the hours is overtime. Without their own schedule they follow the company calendar in Date &amp; Time.
    </p>
    <div style="display:flex;flex-direction:column;gap:6px">
      ${allEmployees().map(emp => {
        const p = getEmpPermissions(emp);
        return `<div style="display:flex;align-items:center;justify-content:space-between;padding:9px 14px;background:var(--tF7FAFC,#F7FAFC);border:1px solid var(--tE2E8F0,#E2E8F0);border-radius:8px;gap:10px;flex-wrap:wrap">
          <div style="font-weight:700;color:var(--t1A202C,#1A202C);font-size:13px;min-width:140px">${employeeBadge(emp)}${empStatusLine(emp)?`<div class="emp-left-tag">${escapeHtml(empStatusLine(emp))}</div>`:""}</div>
          <div style="display:flex;gap:14px;align-items:center;flex-wrap:wrap">
            <label style="display:flex;align-items:center;gap:6px;cursor:pointer;font-size:12px;user-select:none">
              <input type="checkbox" ${p.gpsRequired?"checked":""} onchange="toggleEmpPerm(${jsArg(emp)},'gpsRequired')" style="width:16px;height:16px;cursor:pointer">
              <span style="color:${p.gpsRequired?'#2E7D32':'#999'};font-weight:600">🛰️ GPS Required</span>
            </label>
            <label style="display:flex;align-items:center;gap:6px;cursor:pointer;font-size:12px;user-select:none">
              <input type="checkbox" ${p.resolutionRequired?"checked":""} onchange="toggleEmpPerm(${jsArg(emp)},'resolutionRequired')" style="width:16px;height:16px;cursor:pointer">
              <span style="color:${p.resolutionRequired?'var(--t03308B,#03308B)':'#999'};font-weight:600">📸 Resolution Required</span>
            </label>
            <label style="display:flex;align-items:center;gap:6px;cursor:pointer;font-size:12px;user-select:none">
              <input type="checkbox" ${p.equipmentRequired?"checked":""} onchange="toggleEmpPerm(${jsArg(emp)},'equipmentRequired')" style="width:16px;height:16px;cursor:pointer">
              <span style="color:${p.equipmentRequired?'#6A1B9A':'#999'};font-weight:600">🗺️ Area/Site Required</span>
            </label>
            <label style="display:flex;align-items:center;gap:6px;cursor:pointer;font-size:12px;user-select:none">
              <input type="checkbox" ${p.deviceTracking?"checked":""} onchange="toggleEmpPerm(${jsArg(emp)},'deviceTracking')" style="width:16px;height:16px;cursor:pointer">
              <span style="color:${p.deviceTracking?'#00897B':'#999'};font-weight:600">📟 Device Tracking</span>
            </label>
            <label style="display:flex;align-items:center;gap:6px;cursor:pointer;font-size:12px;user-select:none">
              <input type="checkbox" ${p.fullDeviceEdit?"checked":""} onchange="toggleEmpPerm(${jsArg(emp)},'fullDeviceEdit')" style="width:16px;height:16px;cursor:pointer">
              <span style="color:${p.fullDeviceEdit?'#E65100':'#999'};font-weight:600">🔧 Full Device Edit</span>
            </label>
          </div>
          <div style="flex-basis:100%;display:flex;gap:14px;align-items:center;flex-wrap:wrap;border-top:1px dashed var(--tE2E8F0,#E2E8F0);padding-top:8px">
            <span style="font-size:12px;font-weight:700;color:var(--c-ot)">\u23F1 Overtime on</span>
            ${[["otWork","Working days"],["otWeekend","Weekends"],["otHoliday","Holidays"]].map(([k,lb])=>`<label style="display:flex;align-items:center;gap:6px;cursor:pointer;font-size:12px;user-select:none">
              <input type="checkbox" ${p[k]?"checked":""} onchange="toggleEmpPerm(${jsArg(emp)},'${k}')" style="width:16px;height:16px;cursor:pointer">
              <span style="font-weight:600">${lb}</span></label>`).join("")}
          </div>
          ${schedRowHTML(emp)}
        </div>`;
      }).join("")}
    </div>
  </div>`;
  if(emv==="clients") h += `  <!-- ═══ ENTRY PERMISSION PER CLIENT (Admin) ═══ -->
  <div class="card" style="border-left:4px solid var(--acc,#C9A84C)">
    <div class="sec-hdr" style="display:flex;align-items:center;gap:8px">
      <span style="background:var(--acc,#C9A84C);color:var(--acc-on,#1B3A6B);font-size:11px;padding:2px 8px;border-radius:12px;font-weight:700">🤝</span>
      Entry Permission per Client
    </div>
    <p style="font-size:12px;color:var(--muted);margin-bottom:12px;line-height:1.6">
      Control what each client can see and do in their portal.<br>
      <strong>Project Details:</strong> client can pick Project → Project Code → Area → Site → Device when submitting a Request (pinpoints exactly what they need).<br>
      <strong>Suggest Device Edits:</strong> client can propose changes to device details — saved as suggestions for your approval, never written directly.<br>
      <strong>Portal Filters:</strong> filter bar in the client portal (Project · Code · Area · Site · Device · Serial · Model).<br>
      <strong>Reports Export:</strong> client can generate branded PDF / Excel reports of their own projects.
    </p>
    ${(state.clients||[]).length===0?`<div class="empty" style="padding:14px">No clients yet — add them in the Clients tab.</div>`:`
    <div style="display:flex;flex-direction:column;gap:6px">
      ${(state.clients||[]).map(c => {
        const p = getClientPermissions(c.id);
        const linked = !!(c.linkedUserEmail || c.linkedUserUid);
        return `<div style="display:flex;align-items:center;justify-content:space-between;padding:9px 14px;background:#FFFDF5;border:1px solid #EADFC0;border-radius:8px;gap:10px;flex-wrap:wrap">
          <div style="min-width:150px">
            <div style="font-weight:700;color:var(--t1A202C,#1A202C);font-size:13px">🤝 ${escapeHtml(c.name)}</div>
            <div style="font-size:10px;color:${linked?'#2E7D32':'#C62828'}">${linked?`👤 ${escapeHtml(linkedClientLabel(c)||'linked')}`:'No login linked'}</div>
          </div>
          <div style="display:flex;gap:14px;align-items:center;flex-wrap:wrap">
            <label style="display:flex;align-items:center;gap:6px;cursor:pointer;font-size:12px;user-select:none">
              <input type="checkbox" ${p.projectDetails?"checked":""} onchange="toggleClientPerm('${escapeHtml(c.id)}','projectDetails')" style="width:16px;height:16px;cursor:pointer">
              <span style="color:${p.projectDetails?'var(--t03308B,#03308B)':'#999'};font-weight:600">🗂️ Project Details</span>
            </label>
            <label style="display:flex;align-items:center;gap:6px;cursor:pointer;font-size:12px;user-select:none">
              <input type="checkbox" ${p.deviceEditSuggest?"checked":""} onchange="toggleClientPerm('${escapeHtml(c.id)}','deviceEditSuggest')" style="width:16px;height:16px;cursor:pointer">
              <span style="color:${p.deviceEditSuggest?'#E65100':'#999'};font-weight:600">✏️ Suggest Device Edits</span>
            </label>
            <label style="display:flex;align-items:center;gap:6px;cursor:pointer;font-size:12px;user-select:none">
              <input type="checkbox" ${p.portalFilters?"checked":""} onchange="toggleClientPerm('${escapeHtml(c.id)}','portalFilters')" style="width:16px;height:16px;cursor:pointer">
              <span style="color:${p.portalFilters?'#6A1B9A':'#999'};font-weight:600">🔎 Portal Filters</span>
            </label>
            <label style="display:flex;align-items:center;gap:6px;cursor:pointer;font-size:12px;user-select:none">
              <input type="checkbox" ${p.reportsExport?"checked":""} onchange="toggleClientPerm('${escapeHtml(c.id)}','reportsExport')" style="width:16px;height:16px;cursor:pointer">
              <span style="color:${p.reportsExport?'#00897B':'#999'};font-weight:600">📊 Reports Export</span>
            </label>
          </div>
          ${p.reportsExport?`<div style="width:100%;display:flex;gap:12px;align-items:center;flex-wrap:wrap;padding:6px 0 0 8px;border-top:1px dashed #EADFC0;margin-top:4px">
            <span style="font-size:10px;color:#7F6000;font-weight:700">Report includes:</span>
            ${[["repSummary","Summary"],["repWorkLog","Work Log"],["repDevices","Devices"],["repRequests","Requests"]].map(([k,l])=>`
            <label style="display:flex;align-items:center;gap:4px;cursor:pointer;font-size:11px;user-select:none">
              <input type="checkbox" ${p[k]?"checked":""} onchange="toggleClientPerm('${escapeHtml(c.id)}','${k}')" style="width:13px;height:13px;cursor:pointer">
              <span style="color:${p[k]?'#00897B':'#999'}">${l}</span>
            </label>`).join("")}
          </div>`:""}
        </div>`;
      }).join("")}
    </div>`}
  </div>`;
  if(emv==="requests"){
    const rss=(state.requestStatuses||[]).slice().sort((a,b)=>(a.order||0)-(b.order||0));
    const pss=(state.projectStatuses||[]).slice().sort((a,b)=>(a.order||0)-(b.order||0));
    h += `
    <div class="card" style="border:2px solid var(--acc,#C9A84C)">
      <div class="card-title" style="color:#7F6000">📨 Client Request Entry</div>
      <p style="font-size:12px;color:var(--muted);margin-bottom:14px;line-height:1.6">
        Options used in the client <strong>Requests</strong> workflow. Leave a list empty to keep the built-in defaults.<br>
        ✎ renames the option <strong>and migrates every record using it</strong>. Deleting leaves records holding the old text — the option simply disappears from pickers, so rename when you want them updated.
      </p>
      <div style="margin-bottom:18px">
        <div style="font-weight:700;color:#B8860B;font-size:13px;margin-bottom:8px">🔖 Request Statuses <span style="font-weight:400;color:#999;font-size:11px">(defaults: New · In Progress · Completed)</span></div>
        <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px">
          ${rss.length===0?`<span style="font-size:12px;color:#999">Using built-in defaults</span>`:rss.map(w=>`
            <span style="display:inline-flex;align-items:center;gap:5px;background:#FFF8E1;color:#7F6000;padding:5px 8px 5px 12px;border-radius:16px;font-size:12px;font-weight:600">
              ${escapeHtml(w.name)}
              <button onclick="renameTechItem('requestStatuses','${w.id}',{col:'clientRequests',field:'status',label:'client request'})" title="Rename" style="background:#F5E3B0;border:none;color:#7F6000;width:18px;height:18px;border-radius:50%;cursor:pointer;font-size:10px;line-height:1">✎</button><button onclick="delTechItem('requestStatuses','${w.id}',{col:'clientRequests',field:'status',label:'client request'})" style="background:#F5E3B0;border:none;color:#7F6000;width:18px;height:18px;border-radius:50%;cursor:pointer;font-weight:700;font-size:11px">×</button>
            </span>`).join("")}
        </div>
        <div style="display:flex;gap:6px">
          <input id="newReqStatus" placeholder="Add request status (e.g. Waiting Parts)" style="flex:1;padding:7px 10px;border:1px solid var(--line);border-radius:8px;font-size:12px">
          <button class="btn btn-sm" style="background:#B8860B;color:white;border:none;font-weight:700" onclick="addTechItem('requestStatuses','newReqStatus',${rss.length})">+ Add</button>
        </div>
        <div style="font-size:10px;color:#999;margin-top:5px">💡 The <strong>first</strong> status in this list is what new client requests start as.</div>
      </div>
      <div>
        <div style="font-weight:700;color:#00695C;font-size:13px;margin-bottom:8px">🏗️ Project Statuses <span style="font-weight:400;color:#999;font-size:11px">(defaults: Active · On Hold · Completed)</span></div>
        <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px">
          ${pss.length===0?`<span style="font-size:12px;color:#999">Using built-in defaults</span>`:pss.map(w=>`
            <span style="display:inline-flex;align-items:center;gap:5px;background:#E0F2F1;color:#00695C;padding:5px 8px 5px 12px;border-radius:16px;font-size:12px;font-weight:600">
              ${escapeHtml(w.name)}
              <button onclick="renameTechItem('projectStatuses','${w.id}',{col:'projects',field:'status',label:'project'})" title="Rename" style="background:#B2DFDB;border:none;color:#00695C;width:18px;height:18px;border-radius:50%;cursor:pointer;font-size:10px;line-height:1">✎</button><button onclick="delTechItem('projectStatuses','${w.id}',{col:'projects',field:'status',label:'project'})" style="background:#B2DFDB;border:none;color:#00695C;width:18px;height:18px;border-radius:50%;cursor:pointer;font-weight:700;font-size:11px">×</button>
            </span>`).join("")}
        </div>
        <div style="display:flex;gap:6px">
          <input id="newProjStatus" placeholder="Add project status (e.g. Handover)" style="flex:1;padding:7px 10px;border:1px solid var(--line);border-radius:8px;font-size:12px">
          <button class="btn btn-sm" style="background:#00695C;color:white;border:none;font-weight:700" onclick="addTechItem('projectStatuses','newProjStatus',${pss.length})">+ Add</button>
        </div>
        <div style="font-size:10px;color:#999;margin-top:5px">Set each project's status in <strong>Database → Projects</strong>; clients see it on their portal.</div>
      </div>
    </div>`; }
  return h;
}
function passwordStrengthBar(pw){
  let score = 0;
  if(pw.length >= 6) score++;
  if(pw.length >= 10) score++;
  if(/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score++;
  if(/[0-9]/.test(pw)) score++;
  if(/[^A-Za-z0-9]/.test(pw)) score++;
  const colors = ['#C62828','#E65100','#F9A825','#558B2F','#2E7D32'];
  const labels = ['Very Weak','Weak','Fair','Good','Strong'];
  const idx = Math.min(score, 4);
  const pct = (score/5)*100;
  return `<div style="margin-top:4px">
    <div style="height:6px;background:#F0F0F0;border-radius:4px;overflow:hidden">
      <div style="height:100%;width:${pct}%;background:${colors[idx]};transition:width 0.3s"></div>
    </div>
    <div style="font-size:11px;color:${colors[idx]};font-weight:700;margin-top:4px">Password strength: ${labels[idx]}</div>
  </div>`;
}

async function changeMyPassword(){
  if(!profileForm.current || !profileForm.newPass) return toast("All fields required");
  if(profileForm.newPass.length < 6) return toast("Password must be 6+ characters");
  if(profileForm.newPass !== profileForm.confirm) return toast("Passwords don't match");
  if(profileForm.newPass === profileForm.current) return toast("New password must be different");

  try {
    const { auth, EmailAuthProvider, reauthenticateWithCredential, updatePassword } = window.__fb;
    const user = auth.currentUser;
    if(!user) return toast("Not signed in");

    // Re-authenticate with current password
    const credential = EmailAuthProvider.credential(user.email, profileForm.current);
    await reauthenticateWithCredential(user, credential);

    // Update to new password
    await updatePassword(user, profileForm.newPass);

    saveToast("✓ Password updated successfully!");
    profileForm = { current:"", newPass:"", confirm:"", showOldPass:false, showNewPass:false };
    render();
  } catch(e) {
    console.error(e);
    let msg = "Failed to change password";
    if(e.code === "auth/wrong-password" || e.code === "auth/invalid-credential") msg = "Current password is incorrect";
    if(e.code === "auth/weak-password") msg = "New password is too weak";
    if(e.code === "auth/requires-recent-login") msg = "Please sign out and sign in again, then try";
    if(e.code === "auth/too-many-requests") msg = "Too many attempts. Try again later.";
    toast("❌ " + msg);
  }
}

async function requestPasswordReset(){
  const email = state.profile?.email;
  if(!email) return toast("No email on file");
  if(!await uiConfirm(`Send password reset link to:\n${email}?`)) return;
  try {
    const { auth, sendPasswordResetEmail } = window.__fb;
    await sendPasswordResetEmail(auth, email);
    alert(`✓ Reset link sent to ${email}!\n\nCheck your inbox (and Spam folder).\n\nThe link expires in 1 hour.`);
  } catch(e) {
    console.error(e);
    toast("❌ Failed to send reset email");
  }
}

window.changeMyPassword = changeMyPassword;
window.requestPasswordReset = requestPasswordReset;
Object.defineProperty(window,'profileForm',{get:()=>profileForm,set:v=>profileForm=v,configurable:true});

// ── Report Counter Admin Tools ────────────────────────────────────────
window.viewReportCounter = async function(){
  if(!isAdmin()) return;
  try{
    if(!window.__fb.db) return toast("Database not ready");
    const year = new Date().getFullYear();
    const snap = await _emDocs("reportCounters");
    const rows=[];
    snap.forEach(d=>{
      const x=d.data();
      if(x.year!==year) return;
      if(!x.prefix){ rows.push({p:"RPT (legacy shared)",c:x.count||0,next:`RPT-${year}-${String((x.count||0)+1).padStart(4,"0")}`}); return; }
      rows.push({p:`${x.prefix} — ${(window.REF_TYPE_LABEL||{})[x.prefix]||x.prefix}`,c:x.count||0,next:`${x.prefix}-${year}-${String((x.count||0)+1).padStart(4,"0")}`});
    });
    _emBox("counterStatus", `<div style="color:var(--t1B3A6B,#1B3A6B)">` + (rows.length
      ? `<strong>Sequences for ${year}:</strong><br>`+rows.sort((a,b)=>a.p.localeCompare(b.p)).map(r=>`• ${r.p}: <strong>${r.c}</strong> → next <strong>${r.next}</strong>`).join("<br>")
      : `✅ No counters yet for ${year} — each family starts at its own 0001 (e.g. PM-${year}-0001, INC-${year}-0001).`) + `</div>`);
  } catch(e){ toast("Error reading counters: " + e.message); }
};

window.resetReportCounter = async function(){
  if(!isAdmin()) return;
  const year = new Date().getFullYear();
  if(!await uiConfirm(`Reset ALL report sequences for ${year} to 0?\n\nEvery family (HR, DL, TR, RPT, PM, INC, FMR, FMT, …) will restart from 0001.\n\nThis does not delete any existing reports or the log.`)) return;
  try{
    const {db, doc, setDoc} = window.__fb;
    if(!db) return toast("Database not ready");
    const snap = await _emDocs("reportCounters");
    let n=0;
    for(const d of snap.docs){
      const x=d.data();
      if(x.year!==year) continue;
      await setDoc(doc(db,"reportCounters",d.id), {...x, count:0, year});
      n++;
    }
    // legacy shared doc too, in case it exists
    await setDoc(doc(db, "reportCounters", String(year)), { count: 0, year: year });
    _emBox("counterStatus", `<div style="color:#2E7D32">✅ All sequences reset (${n} counter${n===1?"":"s"}) — every family's next report is its own <strong>0001</strong>.</div>`);
    toast(`All report sequences reset ✓`);
  } catch(e){ toast("Error resetting: " + e.message); }
};

// ── Report Log: full register of every generated report number ──
window.viewReportLog = async function(){
  if(!isAdmin()) return;
  if((window._emBoxes||{}).reportLogBox) return _emBox("reportLogBox", "");
  _emBox("reportLogBox", `<div style="font-size:12px;color:var(--muted)">Loading log…</div>`);
  try{
    const snap = await _emDocs("reportLog");
    const rows=[];
    snap.forEach(d=>rows.push(d.data()));
    rows.sort((a,b)=>String(b.at||"").localeCompare(String(a.at||"")));
    const show=rows.slice(0,150);
    _emBox("reportLogBox", rows.length===0
      ? `<div class="empty empty2"><span class="e-ic">📜</span><div class="e-t">No reports logged yet</div><div class="e-m">Every generated report number will appear here</div></div>`
      : `<div style="font-size:11px;color:var(--muted);margin-bottom:6px">📜 <strong>${rows.length}</strong> reports logged${rows.length>150?" — showing latest 150":""}</div>
        <div class="tbl-wrap" style="max-height:340px;overflow:auto"><table class="tbl">
        <thead><tr><th>Ref No.</th><th>Type</th><th>By</th><th>Period</th><th>When</th></tr></thead>
        <tbody>${show.map(r=>{
          const pfx=r.prefix||String(r.refNo||"").split("-")[0];
          return `<tr>
            <td style="font-weight:700;color:var(--t03308B,#03308B);white-space:nowrap">${escapeHtml(r.refNo||"—")}</td>
            <td><span style="font-size:9px;background:var(--tF0F4FF,#F0F4FF);color:var(--t03308B,#03308B);padding:1px 8px;border-radius:8px;font-weight:700">${escapeHtml((window.REF_TYPE_LABEL||{})[pfx]||(window.REF_TYPE_LABEL||{})[(window.REF_PREFIX||{})[r.reportType]]||r.reportType||"—")}</span></td>
            <td style="font-size:11px">${escapeHtml(r.exportedByName||r.exportedBy||"—")}</td>
            <td style="font-size:11px">${escapeHtml(r.period||"—")}</td>
            <td style="font-size:11px;white-space:nowrap">${r.at?new Date(r.at).toLocaleString("en-GB",{day:"2-digit",month:"short",hour:"2-digit",minute:"2-digit"}):"—"}</td>
          </tr>`;}).join("")}</tbody></table></div>`);
  }catch(e){ _emBox("reportLogBox", `<div style="color:#C62828;font-size:12px">Error loading log: ${escapeHtml(e.message)}</div>`); }
};

// Daily Entry Numbering tools (exposed for Profile buttons)
window.assignDailyNumbers = async function(){
  if(!isAdmin()) return;
  const count = state.daily.filter(r=>!r.entryNo).length;
  if(count === 0){ toast("All entries already have numbers ✓"); return; }
  if(!await uiConfirm(`Assign sequential numbers to ${count} existing entries?\n\n${count === state.daily.length ? "Entries will be numbered by date order (oldest = 001)." : "They continue after the highest number in use, oldest first."}`)) return;
  await assignEntryNumbersToExisting();
};

window.resetDailyNumbers = async function(){
  if(!isAdmin()) return;
  await resetDailyEntryCounter();
};

function renderShare(){
  if(!isAdmin()) return `<div class="card"><div class="empty">Access denied — Admin only</div></div>`;
  const url = window.location.origin + window.location.pathname;

  // Schedule QR generation after render
  setTimeout(async ()=>{
    // The QR library now loads on demand. Fetching it BEFORE looking the
    // element up matters: an await can span a re-render, and a node captured
    // beforehand would be the detached one from the previous paint.
    const pic = await _qrDataURL(url, {px:660, level:"H", dark:"#1B3A6B"});
    const qrDiv = document.getElementById('qrcode-display');
    if(qrDiv && typeof QRCode === 'undefined'){
      qrDiv.innerHTML = '<div style="color:var(--muted);text-align:center;padding:20px">The QR generator is not on this device yet \u2014 connect once and it is saved for good. The link below works either way.</div>';
    }
    if(qrDiv && typeof QRCode !== 'undefined'){
      qrDiv.innerHTML = pic
        ? `<img src="${pic}" alt="QR code of the app's link" width="220" height="220" style="display:block;box-sizing:content-box;border:10px solid #fff;border-radius:6px">`
        : '<div style="color:var(--muted);text-align:center;padding:20px">QR generation failed. Use the link below.</div>';
    }
  }, 100);

  return `<div class="card">
    <div class="card-title">Share App with Employees</div>
    <p style="font-size:13px;color:var(--muted);line-height:1.6;margin-bottom:16px">
      Share this link or QR code with your team. After login, they can install the app on their phone home screen.
    </p>

    <div style="background:var(--card);border:2px solid var(--line);border-radius:12px;padding:20px;text-align:center;margin-bottom:14px">
      <div id="qrcode-display" style="display:flex;justify-content:center;align-items:center;min-height:220px"></div>
      <div style="font-size:11px;color:var(--muted);margin-top:10px">Scan with phone camera to open</div>
    </div>

    <div class="field full">
      <label>App URL</label>
      <input value="${escapeHtml(url)}" readonly onclick="this.select()" style="font-family:monospace;font-size:12px">
    </div>

    <div class="btn-row">
      <button class="btn btn-primary" onclick="copyAppLink()">📋 Copy Link</button>
      <button class="btn btn-secondary" onclick="shareAppLink()">📤 Share</button>
      <button class="btn btn-ghost" onclick="downloadQR()">⬇ Download QR</button>
    </div>
  </div>

  <div class="card" style="background:var(--tE3F2FD,#E3F2FD);border:1px solid var(--t90CAF9,#90CAF9)">
    <div class="card-title" style="color:var(--s1565C0,#1565C0)">📱 How Employees Install the App</div>
    <ol style="font-size:13px;color:var(--s0D47A1,#0D47A1);line-height:1.8;padding-left:18px;margin:0">
      <li>Open the link in <strong>Chrome browser</strong></li>
      <li>Sign in with their email and password</li>
      <li>Tap menu <strong>⋮</strong> → <strong>"Add to Home screen"</strong></li>
      <li>EJAF icon will appear on their phone</li>
      <li>Tap icon to open like a normal app</li>
    </ol>
  </div>

  <div class="card" style="background:#FFF3E0;border:1px solid #FFB74D">
    <div class="card-title" style="color:#E65100">⚠ Before Sharing</div>
    <p style="font-size:13px;color:#BF360C;line-height:1.6;margin:0">
      Make sure you've created accounts for your employees in <strong>Users tab</strong> first, or directly in Firebase Console. Each employee needs their own login.
    </p>
  </div>

  <div class="card" style="background:linear-gradient(135deg,var(--t1B3A6B,#1B3A6B),var(--t2E5FA3,#2E5FA3));color:white">
    <div class="card-title" style="color:var(--acc,#C9A84C)">🔒 Backup & Restore</div>
    <p style="font-size:13px;color:var(--tB8CFE8,#B8CFE8);line-height:1.6;margin-bottom:14px">
      Download a backup of all your records as JSON. Keep it safe — if anything happens, you can restore it instantly. The plans under the drawings, photos pinned on a drawing and files attached to QHSE records are too large for it: they stay in the database only.
    </p>
    <div style="background:rgba(255,255,255,0.1);border-radius:8px;padding:12px;margin-bottom:14px;font-size:12px;color:var(--tB8CFE8,#B8CFE8)">
      Current data: ${state.daily.length} daily logs · ${state.overtime.length} overtime · ${state.travel.length} travel · ${state.leaves.length} leaves · ${state.departments.length} departments · ${state.projects.length} projects · ${state.users.length} users
    </div>
    <div class="btn-row">
      <button class="btn btn-sm" style="background:var(--acc,#C9A84C);color:var(--acc-on,#1B3A6B)" onclick="exportBackup()">⬇ Download Backup</button>
      <label class="btn btn-sm btn-ghost" style="background:transparent;color:white;border:1px solid var(--acc,#C9A84C);cursor:pointer;margin:0">
        ⬆ Restore Backup
        <input type="file" accept=".json" onchange="importBackup(this.files[0]);this.value=''" style="display:none">
      </label>
    </div>
    <p style="font-size:11px;color:var(--t8AA8C8,#8AA8C8);margin-top:12px;line-height:1.5;font-style:italic">
      💡 Tip: Save a backup every month. Store it in Google Drive or email it to yourself.
    </p>
  </div>`;
}

function copyAppLink(){
  const url = window.location.origin + window.location.pathname;
  navigator.clipboard?.writeText(url).then(()=>toast("Link copied ✓")).catch(()=>{
    // fallback
    const input = document.createElement('input');
    input.value = url;
    document.body.appendChild(input);
    input.select();
    document.execCommand('copy');
    document.body.removeChild(input);
    toast("Link copied ✓");
  });
}

function shareAppLink(){
  const url = window.location.origin + window.location.pathname;
  if(navigator.share){
    navigator.share({title:'Girêk', text:'Join our team app', url}).catch(()=>{});
  } else {
    copyAppLink();
  }
}

function downloadQR(){
  const qrDiv = document.getElementById('qrcode-display');
  const img = qrDiv?.querySelector('img') || qrDiv?.querySelector('canvas');
  if(!img) return toast("QR not ready");
  try{
    let dataUrl;
    if(img.tagName==='CANVAS'){
      dataUrl = img.toDataURL('image/png');
    } else {
      dataUrl = img.src;
    }
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = 'OperationDeptTrack_QR.png';
    a.click();
    toast("QR downloaded ✓");
  }catch(e){
    toast("Download failed");
  }
}

Object.assign(window, {copyAppLink, shareAppLink, downloadQR});

// ═══════════════════════════════════════════════════════════════════════
//  FLEXIBLE REPORTS — Date range filtering
// ═══════════════════════════════════════════════════════════════════════

// ═══════════════════════════════════════════════════════════════════════
//  RECYCLE BIN — 30-day recoverable deletes + AUTO-BACKUP center
// ═══════════════════════════════════════════════════════════════════════
const TRASH_DAYS=30;
const _trIcons={drawings:"📐",drawingMarks:"📐",daily:"🔧",overtime:"⏰",travel:"✈️",leaves:"🌴",projects:"🏗️",devices:"📟",clients:"🤝",clientRequests:"📨",tasks:"✅",pmSchedules:"🛠️",nametagEmployees:"👤",locations:"📍",branches:"🏢",departments:"🗂️"};
function _trTitle(t){
  const d=t.data||{};
  if(t.origCol==="drawings") return [d.sheetNo,d.title].filter(Boolean).join(" · ")||t.origId;   // v292
  // v347: an expense showed its date alone, a vehicle without a name a code
  const what=d.desc||d.plate||d.jobType||d.serialNumber||d.ref||d.code||"";
  return d.name||d.title||d.deviceName||d.clientName||[d.employee||what,d.date||d.from].filter(Boolean).join(" · ")||t.origId;
}
function _backupCfg(){
  const b=(state.settingsDocs||[]).find(x=>x.id==="backup")||{};
  return {intervalDays:Number(b.intervalDays)||7, lastBackupAt:b.lastBackupAt||""};
}
function renderRecycleBin(){
  if(!isAdmin()) return `<div class="card"><div class="empty">Admin only.</div></div>`;
  const now=Date.now();
  const items=(state.trash||[]).slice().sort((a,b)=>String(b.deletedAt||"").localeCompare(String(a.deletedAt||"")));
  const bk=_backupCfg();
  const lastD=bk.lastBackupAt?Math.floor((now-new Date(bk.lastBackupAt).getTime())/864e5):null;
  const due=lastD===null||lastD>=bk.intervalDays;
  return `
  <div class="card" style="border-left:4px solid ${due?'#E65100':'#2E7D32'}">
    <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap">
      <div style="flex:1;min-width:220px">
        <div style="font-weight:700;font-size:14px;color:var(--text)">🗄️ Auto-Backup</div>
        <div style="font-size:11px;color:var(--muted);margin-top:3px">
          ${bk.lastBackupAt?`Last backup: <strong>${fmtDate(tsDay(bk.lastBackupAt))}</strong> (${lastD}d ago)`:"<strong>No backup taken yet</strong>"}
          · target every <select onchange="saveBackupInterval(this.value)" style="padding:2px 6px;border:1px solid var(--line);border-radius:8px;font-size:11px;font-weight:700">
            ${[7,14,30].map(v=>`<option value="${v}" ${bk.intervalDays===v?"selected":""}>${v}</option>`).join("")}
          </select> days.
          ${due?'<span style="color:#E65100;font-weight:700"> ⚠ Backup due!</span>':' <span style="color:#2E7D32;font-weight:700">✓ On schedule</span>'}
        </div>
        <div style="font-size:10px;color:var(--muted);margin-top:4px">Downloads a full JSON snapshot of ALL data (entries, projects, assets, clients, requests, maintenance…). Keep it in Drive/OneDrive. The plans under the drawings, photos pinned on a drawing and files attached to QHSE records are too large for it: they stay in the database only. The bell reminds you when a backup is due.</div>
      </div>
      <button class="btn btn-primary" style="background:var(--acc,#C9A84C);color:var(--acc-on,#1B3A6B);font-weight:700;border:none" onclick="runFullBackup()">⬇ Backup now</button>
    </div>
  </div>
  <div class="card">
    <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">
      <div class="card-title" style="margin:0">🗑 Recycle Bin <span class="count-pill">${items.length}</span></div>
      ${items.length?`<button class="btn btn-sm btn-danger" onclick="emptyTrash()">🧹 Empty bin</button>`:""}
    </div>
    <p style="font-size:11px;color:var(--muted);margin:6px 0 12px">Every deleted record lands here and can be restored with one tap. Items older than ${TRASH_DAYS} days are purged automatically.</p>
    ${items.length===0?'<div class="empty">Bin is empty — deletes are protected from now on.</div>':`
    <div style="display:flex;flex-direction:column;gap:8px">
      ${items.map(t=>{
        const age=Math.floor((now-new Date(t.deletedAt||0).getTime())/864e5);
        const leftD=Math.max(0,TRASH_DAYS-age);
        return `<div style="display:flex;align-items:center;gap:10px;border:1px solid var(--line);border-radius:12px;padding:10px 12px;flex-wrap:wrap">
          <span style="font-size:18px">${_trIcons[t.origCol]||"📄"}</span>
          <div style="flex:1;min-width:180px">
            <div style="font-weight:700;font-size:13px;color:var(--text)">${escapeHtml(_trTitle(t))}</div>
            <div style="font-size:10px;color:var(--muted)">
              <span style="background:var(--tF0F4FF,#F0F4FF);color:var(--t03308B,#03308B);padding:1px 7px;border-radius:8px;font-weight:700;font-size:9px">${escapeHtml(t.origCol)}</span>
              · deleted ${fmtDate(tsDay(t.deletedAt))} by ${escapeHtml(t.deletedByName||"—")}
              · <span style="color:${leftD<=5?'#C62828':'var(--muted)'};font-weight:700">${leftD}d left</span>
            </div>
          </div>
          <button class="btn btn-sm" style="background:#2E7D32;color:#fff;border:none;font-weight:700" onclick="restoreTrash('${t.id}')">♻ Restore</button>
          <button class="btn btn-sm btn-danger" onclick="purgeTrashItem('${t.id}')">🗑 Forever</button>
        </div>`;}).join("")}
    </div>`}
  </div>`;
}
window.restoreTrash=async function(id){
  const t=(state.trash||[]).find(x=>x.id===id); if(!t)return;
  // v370: the record may live again (a phone that was offline saved it back, a restored backup).
  // Restore then wrote the old copy over what was entered since, without a word.
  let cur=null;
  try{ const {db,doc,getDoc}=window.__fb, s=await bootRace(getDoc(doc(db,t.origCol,t.origId)),5000,null); if(s&&s.exists()) cur=s.data(); }catch(e){}
  const flat=o=>JSON.stringify(o,(k,v)=>v&&typeof v==="object"&&!Array.isArray(v)?Object.fromEntries(Object.entries(v).sort((a,b)=>a[0]<b[0]?-1:1)):v);
  if(cur && flat(cur)!==flat(t.data) && !await uiConfirm(`This record is in the app again, and it is not the same as the copy in the bin.\n\nReplace it with the copy from ${fmtDate(tsDay(t.deletedAt))}? What was entered in it since then is lost.`,{okText:"Replace it",danger:true,title:"This record is in use"})) return;
  // v370: somebody renamed while their entry was in the bin: it comes back under their present
  // name. Under the old one it was in none of their hours, and they did not see it.
  const now={}, who=[...(state.nametagEmployees||[]).map(e=>[e.name,e.formerNames]),...(state.users||[]).map(u=>[u.employeeName,u.formerNames])];
  EMP_NAME_FIELDS.filter(f=>f.col===t.origCol).forEach(f=>{
    const k=_nmKey((t.data||{})[f.field]); if(!k || who.some(w=>_nmKey(w[0])===k)) return;
    const w=who.find(w=>w[0] && (Array.isArray(w[1])?w[1]:[]).some(x=>_nmKey(x)===k)); if(w) now[f.field]=String(w[0]).trim();
  });
  if(Object.keys(now).length) t.data={...t.data,...now};
  // v341: with no connection setDoc never answers, so the bin copy stayed and
  // nothing was said; and a refused restore must keep the bin copy.
  try{ await _ackWrite(putBack(t.origCol, t.origId, t.data)); }
  catch(e){ return toast("⚠ Could not restore: "+((e&&e.message)||e)); }
  await fbDelete("trash", id);
  // v342: a project, department or branch renamed or deleted while the record was
  // in the bin: it comes back under the old name and is counted nowhere, so say so.
  const d=t.data||{}, has=(l,n)=>(state[l]||[]).some(x=>String(x.name||"").trim()===n);
  const old=t.origCol==="projects" ? [] : projectList(d).filter(p=>!has("projects",p));
  if(d.dept && !has("departments",String(d.dept).trim())) old.push(...String(d.dept).split(", ").filter(x=>!has("departments",x.trim())));   // v370: a shared trip holds two
  if(d.branch && !has("branches",String(d.branch).trim())) old.push(d.branch);
  if(old.length) toast(`⚠ Restored, but “${[...new Set(old)].join("”, “")}” is not in your lists any more (renamed or deleted since). Open the record and choose the present name.`, 10000);
  else toast(`♻ Restored to ${t.origCol} ✓`+(Object.keys(now).length?` — now under ${[...new Set(Object.values(now))].join(", ")}`:""));
  render();
};
window.purgeTrashItem=async function(id){
  if(!await uiConfirm("Delete FOREVER? This cannot be undone."))return;
  const t=(state.trash||[]).find(x=>x.id===id);
  if(!(await fbDelete("trash", id))) return;
  // v292: a drawing purged for good takes its background and photos with it
  if(t && typeof dwAfterPurge==="function") dwAfterPurge(t);
  toast("Purged"); render();
};
window.emptyTrash=async function(){
  const n=(state.trash||[]).length;
  if(bulkBusy("trash-empty")) return toast("Already working on it, please wait");
  if(!await uiConfirm(`Empty the bin? ${n} item(s) will be deleted FOREVER.`))return;
  const r=await runBulk("trash-empty", state.trash||[], async t=>{ await bulkMust(fbDelete("trash", t.id)); if(typeof dwAfterPurge==="function") await dwAfterPurge(t); }, "Emptying the bin");
  if(!r) return;
  toast(r.failed ? `🧹 ${r.done} deleted · ${r.failed} failed, try again` : "🧹 Bin emptied"); render();
};
// auto-purge >30d (admins, once per session)
(function(){ let done=false;
  window._trashAutoPurge=async function(){
    if(done||!isAdmin())return; done=true;
    const cutoff=Date.now()-TRASH_DAYS*864e5;
    const old=(state.trash||[]).filter(t=>new Date(t.deletedAt||0).getTime()<cutoff);
    await runBulk("trash-auto", old, async t=>{ await bulkMust(fbDelete("trash",t.id)); if(typeof dwAfterPurge==="function") await dwAfterPurge(t); });
    if(old.length) console.log("trash auto-purged:",old.length);
  };
})();
window.saveBackupInterval=async function(v){
  const b=_backupCfg();
  if(await fbSave("settings",{id:"backup",intervalDays:Number(v)||7,lastBackupAt:b.lastBackupAt||""})) saveToast("Backup interval saved ✓");
};
// v341: one backup for both buttons. This one used to write its own hand-made
// list (invoices, quotes, expenses, risks, vehicles, QHSE and more were missing)
// in a form that Restore refused as "Invalid backup file".
window.runFullBackup=async function(){ if(await exportBackup()) render(); };
