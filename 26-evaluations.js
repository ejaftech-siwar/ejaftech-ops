// Girêk — Performance evaluation (v288)
// ═══════════════════════════════════════════════════════════════════════════
//  PERFORMANCE EVALUATION
//  Built on three international standards:
//   · ISO 9001:2026, clause 7.2 Competence — the competence each role needs is
//     written down, people are evaluated against it, a gap gets a development
//     action, and the signed evaluation is kept as documented evidence.
//   · ISO 10667 (assessment of people at work) — the criteria are fixed before
//     the evaluation starts (each evaluation keeps its own copy of them), every
//     level of every competency is described (BARS), the person reads the
//     approved result and records agreement or disagreement, and only those
//     who need it can read it (Firestore rules v68).
//   · ISO 30414:2025 (human capital reporting) — the HR Report carries the
//     evaluation metrics: coverage, rating distribution, competence gaps.
//  Score 1–5, weights set by the admin: KPIs from Girêk 40% · competencies 40%
//  · SMART objectives 20%. A part with nothing to measure is left out and the
//  others carry its weight. Flow: draft → submitted → approved → signed.
// ═══════════════════════════════════════════════════════════════════════════

const EV_LEVELS = ["", "Unsatisfactory", "Needs improvement", "Meets expectations", "Exceeds expectations", "Outstanding"];
const EV_BANDS = [
  {min:4.5, lb:"Outstanding",          c:"#1B5E20"},
  {min:3.5, lb:"Exceeds expectations", c:"#2E7D32"},
  {min:2.5, lb:"Meets expectations",   c:"#1565C0"},
  {min:1.5, lb:"Needs improvement",    c:"#E65100"},
  {min:0,   lb:"Unsatisfactory",       c:"#C62828"}];
const EV_KINDS = {annual:"Annual review", midyear:"Mid-year review", quarterly:"Quarterly review", probation:"End of probation"};
// v339: colours from the shared status set (statusStyle, 01-core.js).
const EV_STATUS = {
  draft:     {lb:"Draft",                              c:statusColor("draft")},
  returned:  {lb:"Returned to the evaluator",          c:statusColor("rejected")},
  submitted: {lb:"Awaiting approval",                  c:statusColor("pending")},
  approved:  {lb:"Approved — awaiting signature", c:statusColor("approved")},
  closed:    {lb:"Signed",                             c:statusColor("done")}};
// For a competency the admin adds without level descriptions of its own.
const EV_GENERIC_ANCHORS = [
  "Well below what the role needs; needs close supervision.",
  "Partly meets the role; needs regular help or reminders.",
  "Fully meets the role's standard, independently.",
  "Often goes beyond the standard; a reference for others.",
  "Exceptional and consistent; improves how the team works."];
// The competencies of an ELV field role. Every level is described in terms of
// behaviour (BARS), so two evaluators looking at the same work give the same
// rating.
const EV_COMPS_DEFAULT = [
  {id:"tech", name:"Technical knowledge & skill", desc:"CCTV, access control, fire alarm, intrusion and networks",
   anchors:["Needs constant help; work often has to be redone.",
            "Handles routine jobs with help; gaps in some systems.",
            "Installs, configures and repairs the company's systems independently, to standard.",
            "Solves complex faults across systems; others come to them for help.",
            "Recognised expert: sets methods, trains others, adopts new technology."]},
  {id:"quality", name:"Quality of work & documentation", desc:"Right first time; complete records and photos",
   anchors:["Frequent errors and rework; records missing.",
            "Some rework; records incomplete.",
            "Work right first time; complete, accurate records and photos.",
            "Consistently high quality; catches problems before handover.",
            "Their work is the reference; improves procedures and checklists."]},
  {id:"safety", name:"Health, safety & environment", desc:"PPE, isolation, work at height, site rules",
   anchors:["Ignores safety rules or PPE; unsafe acts.",
            "Follows the rules only when reminded.",
            "Always uses PPE and safe methods; leaves the site clean.",
            "Spots and reports hazards; stops unsafe work.",
            "A safety leader: coaches others; no incidents."]},
  {id:"productivity", name:"Productivity & time management", desc:"Plans the day; finishes on time",
   anchors:["Misses deadlines; low output.",
            "Often needs follow-up to finish on time.",
            "Plans the day and finishes the work given on time.",
            "Delivers more than expected; manages priorities under pressure.",
            "Consistently top output; improves how the team plans its work."]},
  {id:"customer", name:"Customer service & communication", desc:"With the client and with the office",
   anchors:["Complaints; poor communication with the client.",
            "Communicates only when asked; occasional friction.",
            "Polite and clear; keeps the client and the office informed.",
            "Builds trust; handles difficult clients well; is praised.",
            "Clients ask for them by name; resolves escalations."]},
  {id:"teamwork", name:"Teamwork & cooperation", desc:"Shares work, knowledge and tools",
   anchors:["Works against the team or refuses help.",
            "Cooperates reluctantly.",
            "Cooperates and shares information willingly.",
            "Helps others without being asked; strengthens the team.",
            "Brings the team together; mentors and settles conflicts."]},
  {id:"initiative", name:"Initiative & problem solving", desc:"Finds causes; proposes fixes",
   anchors:["Waits for instructions; escalates everything.",
            "Solves simple problems only.",
            "Finds and fixes the problems of their own role.",
            "Anticipates problems; proposes improvements.",
            "Drives improvements that save time or cost."]},
  {id:"discipline", name:"Reliability, attendance & compliance", desc:"Attendance, company policy, work logged on time",
   anchors:["Frequent absence, lateness or policy breaches.",
            "Occasional lapses.",
            "Reliable attendance; follows company policy; logs work on time.",
            "Fully dependable with keys, sites and client property.",
            "A role model of integrity and discipline."]},
  {id:"leadership", name:"Leadership & team development", desc:"Supervisors only", lead:true,
   anchors:["Does not direct or support the team.",
            "Gives tasks but little guidance.",
            "Plans the team's work; gives clear instructions and feedback.",
            "Develops people; the team meets its targets.",
            "Builds a high-performing team and grows future leaders."]}];
// Measured by Girêk itself over the evaluation period. bands: the % that earns
// a 5, a 4, a 3 and a 2; anything lower is a 1.
const EV_KPIS = [
  {id:"logging", lb:"Work logged on working days", desc:"Working days with a Daily Log entry — leave, rest days and holidays left out", bands:[98, 95, 90, 80]},
  {id:"quality", lb:"Entry quality",               desc:"Entries with no Data health issue and not returned by a reviewer",                bands:[98, 95, 90, 80]},
  {id:"tasks",   lb:"Tasks completed",             desc:"Tasks given in the period that are done",                                         bands:[95, 90, 80, 65]},
  {id:"sla",     lb:"Client requests within SLA",  desc:"Requests they worked on, closed in the period within their SLA",                 bands:[95, 90, 80, 70]}];

// ── Template (Settings doc "evalTemplate", admin) ──────────────────────────
function evTemplate(){
  const d = (state.settingsDocs || []).find(x => x.id === "evalTemplate") || {};
  const w = d.weights || {};
  const n = (v, dflt) => { const x = Number(v); return (v !== undefined && v !== null && v !== "" && isFinite(x) && x >= 0) ? x : dflt; };
  const src = (Array.isArray(d.competencies) && d.competencies.length) ? d.competencies : EV_COMPS_DEFAULT;
  const comps = src.filter(c => c && c.id && String(c.name || "").trim())
    .map(c => ({id:String(c.id), name:String(c.name).trim(), desc:String(c.desc || ""), lead:!!c.lead,
                anchors:(Array.isArray(c.anchors) && c.anchors.length === 5) ? c.anchors.map(a => String(a || "")) : null}));
  return {weights:{kpi:n(w.kpi, 40), comp:n(w.comp, 40), goals:n(w.goals, 20)},
          comps, kpisOff:Array.isArray(d.kpisOff) ? d.kpisOff.map(String) : [], selfDefault:d.selfDefault !== false};
}

// ── People and rights ──────────────────────────────────────────────────────
// The name an evaluation records for its evaluator. A supervisor is matched on
// their employee name, the same name rules v68 check; HR staff without one are
// recorded by their account name.
function evMyName(){ const p = state.profile || {}; return String(p.employeeName || (isHR() ? p.name : "") || "").trim(); }
function evUserOf(name){
  const n = String(name || "").trim();
  return n ? (state.users || []).find(u => String(u.employeeName || "").trim() === n) || null : null;
}
function evIsLead(name){ const u = evUserOf(name); return !!(u && u.isSupervisor); }
function _evIsSup(){ return typeof isSupervisor === "function" && isSupervisor(); }
// Whom I may start an evaluation for: HR — everyone tracked; a supervisor —
// their team. Never oneself.
function evPeople(){
  const me = evMyName();
  const list = isHR() ? allEmployees() : (_evIsSup() ? myTeamEmployees() : []);
  return [...new Set(list.filter(e => e && e !== me))].sort((a, b) => a.localeCompare(b));
}
// Who can be named as the evaluator (HR chooses; a supervisor is the evaluator).
function _evEvaluators(){
  const set = new Set();
  (state.users || []).forEach(u => {
    const r = String(u.role || "").toLowerCase(), staff = ["admin", "owner", "hr", "support"].includes(r);
    const nm = String(u.employeeName || (staff ? u.name : "") || "").trim();
    if(nm && (u.isSupervisor || staff)) set.add(nm);
  });
  const me = evMyName(); if(me) set.add(me);
  return [...set].sort((a, b) => a.localeCompare(b));
}
function _evDefaultEvaluator(emp){
  if(!isHR()) return evMyName();
  const u = evUserOf(emp);
  return (u && String(u.supervisorName || "").trim()) || evMyName();
}
function evAll(){ return state.evaluations || []; }
function evGet(id){ return evAll().find(x => x.id === id) || null; }
function evSelfOf(id){ return (state.evalSelf || []).find(x => x.id === id || x.evalId === id) || null; }
function evIsEvaluator(ev){ const me = evMyName(); return !!ev && !!me && String(ev.evaluator || "").trim() === me; }
function evIsSubject(ev){
  const me = String((state.profile || {}).employeeName || "").trim();
  return !!ev && !!me && String(ev.employee || "").trim() === me;
}
function evCanEdit(ev){ return !!ev && (ev.status === "draft" || ev.status === "returned") && (isHR() || evIsEvaluator(ev)) && !evIsSubject(ev); }
function evCanApprove(ev){ return isHR() && !!ev && ev.status === "submitted" && !evIsSubject(ev); }
// The person evaluated sees it only once it is approved — HR staff included.
function evCanView(ev){ if(!ev) return false; if(evIsSubject(ev)) return evDone(ev); return isHR() || evIsEvaluator(ev); }
// The HR Report's Evaluations view: HR, and supervisors for their team.
function evCanUseHR(){ return getUserRole() !== "client" && (isHR() || _evIsSup()); }
function evDone(ev){ return !!ev && (ev.status === "approved" || ev.status === "closed"); }
// An admin deletes any evaluation; its evaluator may discard a draft that was
// never submitted (rules v68 allow exactly this).
function evCanDelete(ev){
  if(!ev) return false;
  if(isAdmin()) return true;
  const me = String((state.profile || {}).employeeName || "").trim();     // the name rules v68 match on
  return ev.status === "draft" && !!me && String(ev.evaluator || "").trim() === me && !evIsSubject(ev);
}

// ── Periods ────────────────────────────────────────────────────────────────
function evDefaultRange(kind){
  const t = today(), y = +t.slice(0, 4), m = +t.slice(5, 7);
  const ymd = (yy, mm, dd) => `${yy}-${String(mm).padStart(2, "0")}-${String(dd).padStart(2, "0")}`;
  if(kind === "annual")  return {from:ymd(y, 1, 1), to:ymd(y, 12, 31)};
  if(kind === "midyear") return {from:ymd(y, 1, 1), to:ymd(y, 6, 30)};
  if(kind === "quarterly"){ const a = Math.floor((m - 1) / 3) * 3 + 1, b = a + 2; return {from:ymd(y, a, 1), to:ymd(y, b, new Date(y, b, 0).getDate())}; }
  return {from:_dateAdd(t, -90), to:t};       // end of probation: the last three months
}
function evLabel(kind, from, to){
  const k = EV_KINDS[kind] || "Review", y = String(from || "").slice(0, 4), y2 = String(to || "").slice(0, 4);
  if(kind === "annual" && y && from.slice(5) === "01-01" && to.slice(5) === "12-31") return `${k} ${y === y2 ? y : y + "–" + y2}`;
  return `${k} · ${fmtDate(from)} – ${fmtDate(to)}`;
}
// v347: a stored moment counts on its day in Iraq: a task given at 01:00 on
// 1 January was counted in the year before (moments are kept in UTC).
function _evIn(d, from, to){ const v = (typeof tsDay === "function") ? tsDay(d) : String(d || "").slice(0, 10); return !!v && (!from || v >= from) && (!to || v <= to); }

// ── KPIs from Girêk ────────────────────────────────────────────────────────
function _evBand(pct, b){ return pct >= b[0] ? 5 : pct >= b[1] ? 4 : pct >= b[2] ? 3 : pct >= b[3] ? 2 : 1; }
// The first day the person has anything on record. Girêk keeps no hiring
// date, so someone who joined during the period is counted from their first
// entry rather than from the period's first day.
function _evFirstDay(name){
  let first = "";
  ["daily", "overtime", "travel", "leaves"].forEach(c => (state[c] || []).forEach(r => {
    if(r.employee !== name) return;
    const d = String(r.date || r.from || "").slice(0, 10);
    if(_YMD_RE.test(d) && (!first || d < first)) first = d;
  }));
  return first;
}
function _evLogging(name, from0, to){
  const first = _evFirstDay(name);
  if(!first || first > to) return {na:true, text:"Nothing logged yet"};
  const from = first > from0 ? first : from0;
  const logged = new Set((state.daily || []).filter(r => r.employee === name && _evIn(r.date, from, to)).map(r => String(r.date).slice(0, 10)));
  // a full day of leave is not a day to log; a half day or a few hours still is
  const off = new Set();
  (state.leaves || []).forEach(l => {
    if(l.employee !== name || (l.kind && l.kind !== "full") || !_YMD_RE.test(String(l.from || ""))) return;
    const last = _YMD_RE.test(String(l.to || "")) ? l.to : l.from;
    for(let d = l.from, i = 0; d <= last && d <= to && i < 400; d = _dateAdd(d, 1), i++) if(d >= from) off.add(d);
  });
  let need = 0, hit = 0;
  for(let d = from, i = 0; d <= to && i < 800; d = _dateAdd(d, 1), i++){
    if(!empOnRoll(name, d) || off.has(d)) continue;
    if(typeof dayTypeOf === "function" && dayTypeOf(d, name).type !== "work") continue;
    if(d === today() && !logged.has(d)) continue;          // v347: today is not over: in the morning it stood as a missing day
    need++; if(logged.has(d)) hit++;
  }
  if(!need) return {na:true, text:"No working days to count"};
  return {pct:hit / need * 100, n:hit, d:need, text:`${hit} of ${need} working days logged${from > from0 ? ` — counted from their first entry, ${fmtDate(from)}` : ""}`};
}
function _evQuality(name, from, to){
  const rows = [];
  ["daily", "overtime", "travel"].forEach(c => (state[c] || []).forEach(r => { if(r.employee === name && _evIn(r.date, from, to)) rows.push(c + ":" + r.id); }));
  if(!rows.length) return {na:true, text:"No entries in the period"};
  const bad = new Set();
  try{ (dataHealthIssues({from, to, employee:name}) || []).forEach(x => { if(x.sev !== "info") bad.add(x.kind + ":" + x.id); }); }catch(e){}
  (state.daily || []).forEach(r => { if(r.employee === name && _evIn(r.date, from, to) && String(r.approval || "") === "rejected") bad.add("daily:" + r.id); });
  const ok = rows.filter(k => !bad.has(k)).length;
  return {pct:ok / rows.length * 100, n:ok, d:rows.length, text:`${ok} of ${rows.length} entries with no issue`};
}
function _evUidOf(name){ const u = evUserOf(name); return u ? u.id : ""; }
function _evTasks(name, from, to){
  const uid = _evUidOf(name);
  if(!uid) return {na:true, text:"No account — tasks are given to accounts"};
  const list = (state.tasks || []).filter(t => t.assignedToUid === uid && _evIn(t.createdAt, from, to));
  if(!list.length) return {na:true, text:"No tasks given in the period"};
  const done = list.filter(t => ((typeof taskStatusOf === "function") ? taskStatusOf(t) : t.status) === "done").length;
  return {pct:done / list.length * 100, n:done, d:list.length, text:`${done} of ${list.length} tasks done`};
}
function _evSla(name, from, to){
  const uid = _evUidOf(name);
  if(!uid || typeof slaEval !== "function") return {na:true, text:"No client requests"};
  const ids = new Set((state.tasks || []).filter(t => t.assignedToUid === uid && t.requestId).map(t => t.requestId));
  let n = 0, met = 0;
  (state.clientRequests || []).forEach(r => {
    if(!ids.has(r.id)) return;
    const s = slaEval(r);
    if(!s || !s.completion || !s.completion.done || s.completion.level === "void" || s.completion.level === "unknown" || !_evIn(s.completion.at, from, to)) return;
    if(!(Number(s.completion.target) > 0)) return;            // no SLA target: nothing to meet
    n++;
    if(s.completion.level === "met" && !(s.response && s.response.level === "breached")) met++;
  });
  if(!n) return {na:true, text:"No client requests with an SLA closed in the period"};
  return {pct:met / n * 100, n:met, d:n, text:`${met} of ${n} requests within SLA`};
}
// Each KPI over the period so far: {pct, score, text} or {na, text}. A result
// is kept until any of the data it reads changes (snapshots replace the lists).
let _evKMemo = new Map(), _evKDeps = [];
function evKpis(ev, fresh){
  const deps = [state.daily, state.overtime, state.travel, state.leaves, state.tasks, state.clientRequests,
                state.users, state.nametagEmployees, state.settingsDocs, today()];
  if(deps.some((d, i) => d !== _evKDeps[i])){ _evKMemo = new Map(); _evKDeps = deps; }
  const key = [ev.employee, ev.from, ev.to, Array.isArray(ev.kpis) ? ev.kpis.join(",") : "*"].join("|");
  if(!fresh && _evKMemo.has(key)) return _evClone(_evKMemo.get(key));
  const out = _evKpisNow(ev);
  _evKMemo.set(key, out);
  return _evClone(out);
}
function _evKpisNow(ev){
  const to = (ev.to && ev.to < today()) ? ev.to : today(), from = ev.from;
  const on = id => !Array.isArray(ev.kpis) || ev.kpis.includes(id);
  const fn = {logging:_evLogging, quality:_evQuality, tasks:_evTasks, sla:_evSla};
  const out = {};
  EV_KPIS.forEach(k => {
    if(!on(k.id)) return;
    let r;
    if(!_YMD_RE.test(String(from || "")) || from > to) r = {na:true, text:"The period has not started"};
    else { try{ r = fn[k.id](ev.employee, from, to); }catch(e){ r = {na:true, text:"Could not be measured"}; } }
    if(!r.na){ r.pct = Math.round(r.pct * 10) / 10; r.score = _evBand(r.pct, k.bands); }
    out[k.id] = r;
  });
  return out;
}
// While it is being written the KPIs are live; once submitted they are frozen.
function evKpisFor(ev){ return (!ev.kpiSnap || ev.status === "draft" || ev.status === "returned") ? evKpis(ev) : ev.kpiSnap; }

// ── Score ──────────────────────────────────────────────────────────────────
function evCompScore(ev){
  const v = (ev.comps || []).map(c => Number(((ev.comp || {})[c.id] || {}).s)).filter(s => s >= 1 && s <= 5);
  return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null;
}
function evGoalsAch(ev){                       // weighted achievement %, or null
  const g = (ev.goals || []).filter(x => String(x.text || "").trim() && Number(x.weight) > 0);
  if(!g.length) return null;
  const W = g.reduce((a, x) => a + Number(x.weight), 0);
  return g.reduce((a, x) => a + Number(x.weight) * Math.min(100, Math.max(0, Number(x.ach) || 0)), 0) / W;
}
function evBandOf(score){ return EV_BANDS.find(b => score >= b.min) || EV_BANDS[EV_BANDS.length - 1]; }
function evScore(ev, kpis){
  const K = kpis || evKpisFor(ev);
  const ks = Object.values(K || {}).filter(x => x && !x.na && x.score);
  const ach = evGoalsAch(ev);
  const parts = {kpi:ks.length ? ks.reduce((a, x) => a + x.score, 0) / ks.length : null,
                 comp:evCompScore(ev), goals:ach === null ? null : 1 + 4 * ach / 100};
  const w = ev.weights || evTemplate().weights;
  let sw = 0, sum = 0;
  Object.keys(parts).forEach(k => { const v = parts[k], wt = Number(w[k]) || 0; if(v !== null && wt > 0){ sum += v * wt; sw += wt; } });
  const total = sw ? Math.round(sum / sw * 100) / 100 : null;
  return {parts, total, band:total === null ? null : evBandOf(total), weights:w, ach};
}
function evTotalOf(ev){
  if(ev && ev.score && typeof ev.score.total === "number" && evDone(ev)) return ev.score.total;
  const s = evScore(ev); return s.total;
}
function evBandChip(score){
  if(score === null || score === undefined || isNaN(score)) return "";
  const b = evBandOf(score);
  return `<span class="ev-band" style="--b:${b.c}">${Number(score).toFixed(2)} · ${escapeHtml(b.lb)}</span>`;
}
function evStatusChip(st){
  const s = EV_STATUS[st] || EV_STATUS.draft;
  return `<span class="ev-st" style="--b:${s.c}">${escapeHtml(s.lb)}</span>`;
}

// ── Sync: what each person may read (rules v68) ────────────────────────────
// HR reads everything. Anyone else reads, through narrowed queries, the
// evaluations they conduct and their own once approved, and the
// self-assessments addressed to them or written for them.
function subscribeEvaluations(){
  try{
    state.evaluations = []; state.evalSelf = [];
    // v342: a phone two people share — the next one was met by the panel, and the
    // half-written evaluation, that the last one had left open.
    if(window._evWho && window._evWho !== _evUid()){
      clearTimeout(_evSaveTimer); clearTimeout(_evSelfTimer);
      ["_evOpen", "_evNew", "_evForm", "_evBase", "_evAck", "_evSelfOpen", "_evSelfForm", "_evTpl"].forEach(k => { window[k] = null; });
      window._evDirty = window._evSelfDirty = window._evTplOpen = false;
    }
    window._evWho = _evUid();
    const f = window.__fb || {};
    if(!f.onSnapshot || !f.collection || getUserRole() === "client") return;
    const bucket = {evaluations:{}, evalSelf:{}};
    const listen = (col, key, q) => {
      const unsub = f.onSnapshot(q, snap => {
        const items = []; snap.forEach(d => items.push({id:d.id, ...d.data()}));
        bucket[col][key] = items;
        const merged = {};
        Object.values(bucket[col]).forEach(list => list.forEach(x => { merged[x.id] = x; }));
        state[col] = Object.values(merged);
        try{ if(window._syncDenied) delete window._syncDenied[col]; }catch(e){}
        if(state.initialized && typeof scheduleRender === "function") scheduleRender();
      }, err => {
        const denied = /permission|insufficient/i.test((err && (err.code || err.message)) || "");
        window._syncDenied = window._syncDenied || {};
        if(denied) window._syncDenied[col] = true;
        console.warn(`${col} (${key}) sync:`, err && (err.code || err.message));
      });
      state.unsubs.push(unsub);
    };
    if(isHR()){
      listen("evaluations", "all", f.collection(f.db, "evaluations"));
      listen("evalSelf", "all", f.collection(f.db, "evalSelf"));
      return;
    }
    const me = String((state.profile || {}).employeeName || "").trim();
    if(!me || !f.query || !f.where) return;
    listen("evaluations", "mineA", f.query(f.collection(f.db, "evaluations"), f.where("employee", "==", me), f.where("status", "==", "approved")));
    listen("evaluations", "mineC", f.query(f.collection(f.db, "evaluations"), f.where("employee", "==", me), f.where("status", "==", "closed")));
    listen("evaluations", "byme", f.query(f.collection(f.db, "evaluations"), f.where("evaluator", "==", me)));
    listen("evalSelf", "mine", f.query(f.collection(f.db, "evalSelf"), f.where("employee", "==", me)));
    listen("evalSelf", "byme", f.query(f.collection(f.db, "evalSelf"), f.where("evaluator", "==", me)));
  }catch(e){ console.warn("evaluations sync:", e); }
}

// ── Writing ────────────────────────────────────────────────────────────────
function _evUid(){ return (state.profile || {}).uid || ""; }
function _evClone(o){ return JSON.parse(JSON.stringify(o || {})); }       // also drops undefined
async function _evWrite(rec){
  const clean = _evClone(rec);
  const how = await fbSave("evaluations", clean);
  if(!how) return false;                                       // fbSave has said why
  const list = state.evaluations || (state.evaluations = []);
  const cur = list.find(x => x.id === clean.id);
  if(cur){ Object.keys(cur).forEach(k => { if(!(k in clean)) delete cur[k]; }); Object.assign(cur, clean); }
  else list.push(clean);
  return true;
}
async function _evNotify(name, title, body, ref){
  try{ const u = evUserOf(name); if(u && u.id && u.id !== _evUid() && typeof pushNotification === "function") await pushNotification(u.id, "evaluation", title, body, ref); }catch(e){}
}

window.evNew = function(name){
  if(!(isHR() || _evIsSup())) return toast("Only HR or a supervisor can start an evaluation");
  if(!evMyName()) return toast("Your account has no employee name — ask the admin to set it in Users");
  _evKeep();
  const kind = "annual", rg = evDefaultRange(kind);
  window._evNew = {employee:name || "", kind, from:rg.from, to:rg.to, evaluator:_evDefaultEvaluator(name || ""), self:evTemplate().selfDefault};
  window._evOpen = null; window._evSelfOpen = null; window._evForm = null; window._evScrollY = 0;
  render();
};
window.evNewSet = function(k, v){
  const f = window._evNew; if(!f) return;
  if(k === "kind"){ f.kind = EV_KINDS[v] ? v : "annual"; const rg = evDefaultRange(f.kind); f.from = rg.from; f.to = rg.to; }
  else if(k === "employee"){ f.employee = v; if(isHR()) f.evaluator = _evDefaultEvaluator(v); }
  else if(k === "self") f.self = !!v;
  else if(["from", "to", "evaluator"].includes(k)) f[k] = v;
  render();
};
window.evCreate = async function(){
  const f = window._evNew; if(!f) return;
  const emp = String(f.employee || "").trim();
  if(!emp) return toast("Choose who is being evaluated");
  if(!evPeople().includes(emp)) return toast("You cannot evaluate this person");
  if(!_YMD_RE.test(String(f.from || "")) || !_YMD_RE.test(String(f.to || "")) || f.from > f.to) return toast("Pick the period: its first and last day");
  const evaluator = isHR() ? String(f.evaluator || "").trim() : evMyName();
  if(!evaluator) return toast("Choose the evaluator");
  if(evaluator === emp) return toast("Nobody evaluates themselves");
  const dup = evAll().find(x => x.employee === emp && x.kind === f.kind && x.from === f.from && x.to === f.to);
  if(dup){ window._evNew = null; window._evOpen = dup.id; window._evForm = null; render(); return toast("That evaluation already exists — it is open"); }
  const tpl = evTemplate(), lead = evIsLead(emp), now = new Date().toISOString(), uid = _evUid();
  const comps = tpl.comps.filter(c => !c.lead || lead).map(c => ({id:c.id, name:c.name, desc:c.desc, anchors:c.anchors || EV_GENERIC_ANCHORS}));
  const id = "ev" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const rec = {id, employee:emp, kind:f.kind, from:f.from, to:f.to, label:evLabel(f.kind, f.from, f.to), evaluator, status:"draft",
    comps, weights:{...tpl.weights}, kpis:EV_KPIS.map(k => k.id).filter(k => !tpl.kpisOff.includes(k)),
    comp:{}, goals:[], strengths:"", improve:"", plan:[], selfAssess:!!f.self,
    createdAt:now, createdBy:uid, createdByName:evMyName(), updatedAt:now, updatedBy:uid};
  if(!await _evWrite(rec)) return;
  if(rec.selfAssess){
    const s = {id, evalId:id, employee:emp, evaluator, label:rec.label, kind:rec.kind, from:rec.from, to:rec.to,
      comps:comps.map(c => ({id:c.id, name:c.name, desc:c.desc, anchors:c.anchors})), comp:{}, note:"", status:"open", createdAt:now};
    if(await fbSave("evalSelf", _evClone(s))){
      (state.evalSelf || (state.evalSelf = [])).push(s);
      _evNotify(emp, "⭐ Self-assessment open", `${rec.label} — rate yourself before your review`, id);
    }
  }
  window._evNew = null; window._evOpen = id; window._evForm = null;
  saveToast("Evaluation started ✓");
  render();
};

// The open evaluation as it is being written. A snapshot from the server
// replaces it only while nothing is waiting to be saved.
let _evSaveTimer = null;
function _evF(){
  const id = window._evOpen; if(!id) return null;
  const ev = evGet(id); if(!ev) return null;
  if(!window._evForm || window._evForm.id !== id || (!window._evDirty && !window._evSaving && window._evForm.updatedAt !== ev.updatedAt)){
    window._evForm = _evClone(ev); window._evBase = _evClone(ev); window._evDirty = false;
  }
  return window._evForm;
}
function _evEditable(){ const f = _evF(); return !!f && evCanEdit(evGet(f.id)); }
function _evTouch(){
  window._evDirty = true;
  clearTimeout(_evSaveTimer);
  _evSaveTimer = setTimeout(() => { window.evSaveDraft(true); }, 1500);
}
function _evKeepScroll(){ const b = document.getElementById("evBody"); if(b) window._evScrollY = b.scrollTop; }
function _evRestoreScroll(){
  const b = document.getElementById("evBody");
  if(b && typeof window._evScrollY === "number" && window._evScrollY > 0) b.scrollTop = window._evScrollY;
}
window.evRate = function(cid, v){
  if(!_evEditable()) return;
  const f = _evF(); f.comp = f.comp || {};
  const c = f.comp[cid] || (f.comp[cid] = {});
  c.s = v === "na" ? "na" : Math.max(1, Math.min(5, Number(v) || 0));
  _evKeepScroll(); _evTouch(); render();
};
window.evNote = function(cid, v){
  if(!_evEditable()) return;
  const f = _evF(); f.comp = f.comp || {};
  (f.comp[cid] || (f.comp[cid] = {})).note = String(v || "");
  _evTouch();
};
window.evText = function(k, v){
  if(!_evEditable() || !["strengths", "improve"].includes(k)) return;
  _evF()[k] = String(v || ""); _evTouch();
};
window.evGoalAdd = function(){
  if(!_evEditable()) return;
  const f = _evF(); (f.goals || (f.goals = [])).push({id:"g" + Date.now().toString(36), text:"", weight:"", ach:""});
  _evKeepScroll(); _evTouch(); render();
};
// quiet: while a number is being typed — the totals follow when it is left.
window.evGoalSet = function(i, k, v, quiet){
  if(!_evEditable()) return;
  const g = (_evF().goals || [])[i]; if(!g || !["text", "weight", "ach"].includes(k)) return;
  g[k] = k === "text" ? String(v || "") : (v === "" ? "" : Math.max(0, Math.min(100, Number(v) || 0)));
  _evTouch();
  if(k !== "text" && !quiet){ _evKeepScroll(); render(); }
};
window.evGoalDel = function(i){
  if(!_evEditable()) return;
  (_evF().goals || []).splice(i, 1); _evKeepScroll(); _evTouch(); render();
};
// Development plan: one line per action, followed up after the evaluation —
// HR may tick an action done at any time (ISO 9001: evaluate the actions taken).
window.evPlanAdd = function(){
  if(!_evEditable()) return;
  const f = _evF(); (f.plan || (f.plan = [])).push({id:"p" + Date.now().toString(36), need:"", by:"", done:false});
  _evKeepScroll(); _evTouch(); render();
};
window.evPlanSet = function(i, k, v){
  if(!_evEditable() || !["need", "by"].includes(k)) return;
  const p = (_evF().plan || [])[i]; if(!p) return;
  p[k] = String(v || ""); _evTouch();
};
window.evPlanDel = function(i){
  if(!_evEditable()) return;
  (_evF().plan || []).splice(i, 1); _evKeepScroll(); _evTouch(); render();
};
window.evPlanDone = async function(i){
  const f = _evF(), cur = f && evGet(f.id);
  if(!cur || !isHR()) return;
  const p = (cur.plan || [])[i]; if(!p) return;
  const now = new Date().toISOString();
  const next = _evClone(cur); next.plan[i].done = !p.done; next.plan[i].doneAt = next.plan[i].done ? now : "";
  // v347: only the plan is written. The whole evaluation went back as this phone
  // had it: ticked on a phone without signal, it took away the signature the
  // employee had given meanwhile.
  const patch = {plan:next.plan, updatedAt:now, updatedBy:_evUid()};
  try{
    const {db, doc, updateDoc} = window.__fb;
    await _ackWrite(updateDoc(doc(db, "evaluations", cur.id), patch));
  }catch(e){ return toast("Could not save: " + ((e && e.message) || e)); }
  Object.assign(cur, patch);
  window._evForm = null; _evKeepScroll(); render();
};
window.evSaveDraft = async function(quiet){
  clearTimeout(_evSaveTimer);
  const f = window._evForm; if(!f) return false;
  const cur = evGet(f.id); if(!cur || !evCanEdit(cur)) return false;
  if(quiet && !window._evDirty) return true;
  const now = new Date().toISOString();
  const rec = _evMerged(f, cur); rec.updatedAt = now; rec.updatedBy = _evUid();
  // v342: "saved" is marked before the write goes out. Marked after it, what was
  // typed while a slow line was still writing counted as saved and was lost.
  const was = f.updatedAt, base = window._evBase;
  f.updatedAt = now; window._evDirty = false; window._evBase = _evClone(rec);
  window._evSaving = true;
  const ok = await _evWrite(rec);
  window._evSaving = false;
  if(!ok){
    if(window._evForm === f){ f.updatedAt = was; window._evBase = base; window._evDirty = true; }
    return false;
  }
  if(!quiet) saveToast("Draft saved ✓");
  return true;
};
// v342: what is written is the evaluation as it is now, with only what was
// changed in this form. HR and the evaluator can both have it open: the whole
// form used to be written, so the second save wiped the first one's ratings.
function _evMerged(f, cur){
  const b = (window._evBase && window._evBase.id === f.id) ? window._evBase : cur, same = (x, y) => JSON.stringify(x) === JSON.stringify(y);
  const rec = _evClone(cur);
  ["goals", "plan", "strengths", "improve"].forEach(k => { if(!same(f[k], b[k])) rec[k] = f[k]; });
  rec.comp = rec.comp || {};
  Object.keys(f.comp || {}).forEach(id => { if(!same(f.comp[id], (b.comp || {})[id])) rec.comp[id] = f.comp[id]; });
  // the form shows what the other person changed as well
  ["goals", "plan", "strengths", "improve", "comp"].forEach(k => { f[k] = _evClone({v:rec[k]}).v; });
  return _evClone(rec);
}
window.evSubmit = async function(){
  const f = _evF(), cur = f && evGet(f.id);
  if(!cur || !evCanEdit(cur)) return;
  const miss = (f.comps || []).filter(c => { const s = ((f.comp || {})[c.id] || {}).s; return !(s === "na" || (s >= 1 && s <= 5)); });
  if(miss.length) return toast(`Rate every competency, or mark it N/A: ${miss.map(c => c.name).join(", ")}`);
  if(evCompScore(f) === null) return toast("Rate at least one competency");
  const gs = (f.goals || []).filter(x => String(x.text || "").trim());
  if(gs.some(x => !(Number(x.weight) > 0))) return toast("Give every objective a weight");
  const W = gs.reduce((a, x) => a + (Number(x.weight) || 0), 0);
  if(gs.length && Math.round(W) !== 100) return toast(`The objectives' weights add up to ${W}% — make them 100%`);
  clearTimeout(_evSaveTimer);
  // v347: a phone that signed in a moment ago holds the last 120 days until the
  // older work has come. The KPIs are frozen here: a year was measured on four months.
  if((f.kpis || []).length && typeof winAllLoaded === "function" && !winAllLoaded() && String(f.from) < winCutoff())
    return toast("\u26a0 The older work logs have not reached this phone yet \u2014 connect, wait a moment and submit again");
  if(window._evDirty && !await window.evSaveDraft(true)) return;
  // v342: an objective or an action left blank is not part of the evaluation;
  // it was approved and signed as an empty "0% · 0%" line.
  f.goals = gs; f.plan = (f.plan || []).filter(x => String(x.need || "").trim());
  const k = evKpis(f, true), sc = evScore(f, k);
  if(sc.total === null) return toast("There is nothing to score yet");
  if(!await uiConfirm(`Submit ${f.employee}'s evaluation for approval?\n\nScore ${sc.total.toFixed(2)} — ${sc.band.lb}.\n\nIt cannot be edited after this unless the approver returns it.`, {okText:"Submit"})) return;
  const now = new Date().toISOString();
  const rec = _evClone(f);
  Object.assign(rec, {status:"submitted", kpiSnap:k, kpiAt:now, score:{total:sc.total, band:sc.band.lb, parts:sc.parts},
                      submittedAt:now, submittedBy:_evUid(), submittedByName:evMyName(), returnNote:"", updatedAt:now, updatedBy:_evUid()});
  if(!await _evWrite(rec)) return;
  window._evForm = null; window._evDirty = false;
  // a self-assessment not sent by now is closed: the evaluation went ahead without it
  try{
    const s = evSelfOf(rec.id);
    if(s && s.status === "open"){
      const {db, doc, updateDoc} = window.__fb;
      await _ackWrite(updateDoc(doc(db, "evalSelf", s.id), {status:"closed", updatedAt:now}));
      s.status = "closed";
    }
  }catch(e){}
  saveToast("Submitted for approval ✓");
  render();
};
window.evApprove = async function(){
  const id = window._evOpen, cur = evGet(id);
  if(!evCanApprove(cur)) return;
  const sc = evScore(cur, cur.kpiSnap || evKpis(cur));
  if(sc.total === null) return toast("There is nothing to score");
  if(!await uiConfirm(`Approve ${cur.employee}'s evaluation?\n\nScore ${sc.total.toFixed(2)} — ${sc.band.lb}.\n\n${cur.employee} can then read it and sign it.`, {okText:"Approve"})) return;
  const now = new Date().toISOString();
  const rec = _evClone(cur);
  Object.assign(rec, {status:"approved", kpiSnap:cur.kpiSnap || evKpis(cur), score:{total:sc.total, band:sc.band.lb, parts:sc.parts},
                      approvedAt:now, approvedBy:_evUid(), approvedByName:evMyName(), updatedAt:now, updatedBy:_evUid()});
  if(!await _evWrite(rec)) return;
  window._evForm = null;
  _evNotify(cur.employee, "⭐ Your evaluation is ready", `${cur.label} — read it and sign it`, id);
  saveToast("Approved ✓");
  render();
};
window.evReturn = async function(){
  const id = window._evOpen, cur = evGet(id);
  if(!evCanApprove(cur)) return;
  const note = await uiPrompt("What should the evaluator change? They will see this note.", "", {title:"Return the evaluation", okText:"Return"});
  if(note === null) return;
  if(!String(note).trim()) return toast("Say what should change");
  const now = new Date().toISOString();
  const rec = _evClone(cur);
  Object.assign(rec, {status:"returned", returnNote:String(note).trim(), returnedAt:now, returnedBy:_evUid(), returnedByName:evMyName(), updatedAt:now, updatedBy:_evUid()});
  if(!await _evWrite(rec)) return;
  window._evForm = null;
  _evNotify(cur.evaluator, "⭐ Evaluation returned", `${cur.employee} — ${cur.label}: ${rec.returnNote}`, id);
  saveToast("Returned to the evaluator ✓");
  render();
};
// The person signs: agreement or disagreement, and a comment. Only these
// fields change (rules v68 allow nothing else from them).
window.evAckSet = function(k, v){
  const a = window._evAck || (window._evAck = {});
  if(k === "agree") a.agree = v === true || v === "yes";
  if(k === "comment") a.comment = String(v || "");
  if(k === "agree"){ _evKeepScroll(); render(); }
};
window.evSign = async function(){
  const id = window._evOpen, cur = evGet(id);
  if(!cur || cur.status !== "approved" || !evIsSubject(cur)) return;
  const a = window._evAck || {};
  if(a.agree !== true && a.agree !== false) return toast("Choose: I agree, or I do not agree");
  if(a.agree === false && !String(a.comment || "").trim()) return toast("Say what you do not agree with");
  const now = new Date().toISOString();
  const ack = {agree:a.agree, comment:String(a.comment || "").trim(), at:now, by:_evUid()};
  try{
    const {db, doc, updateDoc} = window.__fb;
    await _ackWrite(updateDoc(doc(db, "evaluations", id), {status:"closed", ack, updatedAt:now, updatedBy:_evUid()}));
  }catch(e){ return toast("Could not sign: " + ((e && e.message) || e)); }
  Object.assign(cur, {status:"closed", ack, updatedAt:now, updatedBy:_evUid()});
  window._evAck = null; window._evForm = null;
  _evNotify(cur.evaluator, "⭐ Evaluation signed", `${cur.employee} signed ${cur.label}${ack.agree ? "" : " — and does not agree"}`, id);
  saveToast("Signed ✓");
  render();
};
window.evReopen = async function(){
  const id = window._evOpen, cur = evGet(id);
  if(!cur || !isAdmin() || !evDone(cur)) return;
  if(!await uiConfirm(`Reopen ${cur.employee}'s ${cur.status === "closed" ? "signed " : ""}evaluation?\n\nIt goes back to the evaluator; the approval${cur.status === "closed" ? " and the signature" : ""} will have to be given again.`, {danger:true, okText:"Reopen"})) return;
  const now = new Date().toISOString();
  const rec = _evClone(cur);
  ["approvedAt", "approvedBy", "approvedByName", "ack", "kpiSnap", "kpiAt", "score"].forEach(k => delete rec[k]);
  Object.assign(rec, {status:"returned", returnNote:"Reopened by " + (evMyName() || "the administrator"), returnedAt:now, returnedBy:_evUid(), returnedByName:evMyName(), updatedAt:now, updatedBy:_evUid()});
  if(!await _evWrite(rec)) return;
  window._evForm = null; saveToast("Reopened ✓"); render();
};
// As everywhere since v284: the delete happens at once, with five seconds to
// undo it and the Recycle Bin behind that. The self-assessment goes with the
// evaluation, and comes back with it.
window.evDelete = async function(){
  const id = window._evOpen, cur = evGet(id);
  if(!evCanDelete(cur)) return;
  clearTimeout(_evSaveTimer); window._evDirty = false;          // nothing may write it back
  const s = evSelfOf(id), sData = s ? _evClone(s) : null;
  let sTrash = null;
  window._evOpen = null; window._evForm = null; window._evAck = null;
  if(s){
    window._lastTrashId = null;
    if(await fbDelete("evalSelf", s.id)){
      sTrash = window._lastTrashId;
      state.evalSelf = (state.evalSelf || []).filter(x => x.id !== s.id);
    }
  }
  const ok = await deleteWithUndo("evaluations", id, isAdmin() ? "Evaluation deleted" : "Draft discarded", async () => {
    if(!sData) return;
    const {db, doc, setDoc, deleteDoc} = window.__fb;
    const data = {...sData}; delete data.id;
    await _ackWrite(setDoc(doc(db, "evalSelf", sData.id), data));
    if(sTrash && sTrash.indexOf("evalSelf_" + sData.id + "_") === 0){ try{ await _ackWrite(deleteDoc(doc(db, "trash", sTrash))); }catch(e){} }
  });
  if(ok) state.evaluations = evAll().filter(x => x.id !== id);
  render();
};
// v342: whatever is open and not saved yet is written first (a notice can open
// another evaluation over the one being filled in).
function _evKeep(){
  try{
    if(window._evDirty && window._evForm) window.evSaveDraft(true);
    if(window._evSelfDirty && window._evSelfForm) _evSelfStore(window._evSelfForm);
  }catch(e){ console.warn("evaluation autosave:", e); }
}
window.evOpen = function(id){ _evKeep(); window._evOpen = id; window._evForm = null; window._evAck = null; window._evNew = null; window._evSelfOpen = null; window._evScrollY = 0; render(); };
window.evClose = async function(){
  // v342: a refused save keeps the panel open once, so nothing goes without a word
  const kept = (window._evDirty && window._evForm) ? await window.evSaveDraft(true) || !_evEditable()
             : (window._evSelfDirty && window._evSelfForm) ? await _evSelfStore(window._evSelfForm) : true;
  if(!kept && window._evCloseTold !== (window._evOpen || window._evSelfOpen)){
    window._evCloseTold = window._evOpen || window._evSelfOpen;
    return toast("⚠ Your last changes could not be saved — tap ✕ again to close without them");
  }
  window._evCloseTold = null; window._evDirty = false; window._evSelfDirty = false;
  window._evOpen = null; window._evForm = null; window._evNew = null; window._evSelfOpen = null; window._evSelfForm = null; window._evAck = null;
  window._evScrollY = 0;
  render();
};

// ── Self-assessment ────────────────────────────────────────────────────────
// v342: the self-assessment is kept as it is filled, as the evaluation itself is.
// Only "Save" stored it, so a tap outside the panel or on ✕ lost every rating.
let _evSelfTimer = null;
function _evSelfTouch(){
  window._evSelfDirty = true;
  clearTimeout(_evSelfTimer);
  _evSelfTimer = setTimeout(() => { if(window._evSelfDirty && window._evSelfForm) _evSelfStore(window._evSelfForm); }, 1500);
}
async function _evSelfStore(f){
  clearTimeout(_evSelfTimer);
  const cur = f && evSelfOf(f.id);
  window._evSelfDirty = false;
  if(!cur || cur.status !== "open" || !_evSelfMine(cur)) return true;     // closed meanwhile: nothing left to keep
  const patch = _evClone({comp:f.comp || {}, note:String(f.note || ""), updatedAt:new Date().toISOString()});
  try{
    const {db, doc, updateDoc} = window.__fb;
    await _ackWrite(updateDoc(doc(db, "evalSelf", cur.id), patch));
  }catch(e){ if(window._evSelfForm === f) window._evSelfDirty = true; toast("Could not save: " + ((e && e.message) || e)); return false; }
  Object.assign(cur, patch);
  return true;
}
window.evSelfOpen = function(id){ _evKeep(); window._evSelfOpen = id; window._evSelfForm = null; window._evOpen = null; window._evNew = null; window._evScrollY = 0; render(); };
function _evSF(){
  const id = window._evSelfOpen; if(!id) return null;
  const s = evSelfOf(id); if(!s) return null;
  if(!window._evSelfForm || window._evSelfForm.id !== s.id) window._evSelfForm = _evClone(s);
  return window._evSelfForm;
}
function _evSelfMine(s){ return !!s && String(s.employee || "").trim() === String((state.profile || {}).employeeName || "").trim(); }
window.evSelfRate = function(cid, v){
  const f = _evSF(); if(!f || f.status !== "open" || !_evSelfMine(f)) return;
  f.comp = f.comp || {}; f.comp[cid] = {s:v === "na" ? "na" : Math.max(1, Math.min(5, Number(v) || 0))};
  _evSelfTouch(); _evKeepScroll(); render();
};
window.evSelfNote = function(v){ const f = _evSF(); if(f && f.status === "open"){ f.note = String(v || ""); _evSelfTouch(); } };
window.evSelfSave = async function(send){
  const f = _evSF(), cur = f && evSelfOf(f.id);
  if(!cur || cur.status !== "open"){       // v342: the button used to do nothing
    window._evSelfForm = null; window._evSelfDirty = false; render();
    return toast("This self-assessment was closed — the evaluation went ahead without it");
  }
  if(!_evSelfMine(cur)) return toast(`Only ${cur.employee} fills this`);
  if(send){
    const miss = (f.comps || []).filter(c => { const s = ((f.comp || {})[c.id] || {}).s; return !(s === "na" || (s >= 1 && s <= 5)); });
    if(miss.length) return toast(`Rate every competency, or mark it N/A: ${miss.map(c => c.name).join(", ")}`);
    if(!await uiConfirm("Send your self-assessment to your evaluator?\n\nYou cannot change it after this.", {okText:"Send"})) return;
  }
  const now = new Date().toISOString();
  clearTimeout(_evSelfTimer);
  const patch = {comp:_evClone(f.comp || {}), note:String(f.note || ""), updatedAt:now};
  window._evSelfDirty = false;
  if(send){ patch.status = "submitted"; patch.submittedAt = now; }
  try{
    const {db, doc, updateDoc} = window.__fb;
    await _ackWrite(updateDoc(doc(db, "evalSelf", cur.id), patch));
  }catch(e){ window._evSelfDirty = true; return toast("Could not save: " + ((e && e.message) || e)); }
  Object.assign(cur, patch);
  if(send){
    window._evSelfOpen = null; window._evSelfForm = null;
    _evNotify(cur.evaluator, "⭐ Self-assessment received", `${cur.employee} — ${cur.label}`, cur.id);
  }
  saveToast(send ? "Sent to your evaluator ✓" : "Saved ✓");
  render();
};

// ── The panel: start, write, approve, sign, self-assess ────────────────────
function _evRateRow(c, val, act, self){
  const s = val === "na" ? "na" : (Number(val) || 0);
  const anchors = (c.anchors && c.anchors.length === 5) ? c.anchors : EV_GENERIC_ANCHORS;
  const btn = v => `<button type="button" class="ev-rb${s === v ? " on" : ""}" ${act ? `onclick="${act}(${jsArg(c.id)},${jsArg(v)})"` : "disabled"}
      ${s === v && v !== "na" ? `style="--b:${evBandOf(v).c}"` : ""} aria-label="${v === "na" ? "Not applicable" : v + " — " + EV_LEVELS[v]}">${v === "na" ? "N/A" : v}</button>`;
  return `<div class="ev-rate">${[1, 2, 3, 4, 5].map(btn).join("")}${btn("na")}</div>
    <div class="ev-anchor">${s === "na" ? "Not applicable to this role in this period."
      : s ? `<strong>${s} · ${escapeHtml(EV_LEVELS[s])}</strong> — ${escapeHtml(anchors[s - 1])}`
      : `<span class="ev-hint">${act ? "Tap the level that describes the work best." : "Not rated."}</span>`}</div>
    ${self ? `<div class="ev-self">Self-assessment: <strong>${self === "na" ? "N/A" : `${self} · ${escapeHtml(EV_LEVELS[self])}`}</strong></div>` : ""}
    <details class="ev-levels"><summary>What each level means</summary>
      <ol>${anchors.map((a, i) => `<li><strong>${i + 1} · ${escapeHtml(EV_LEVELS[i + 1])}</strong> — ${escapeHtml(a)}</li>`).join("")}</ol></details>`;
}
function _evScoreCard(ev, sc){
  const w = sc.weights || {}, P = sc.parts;
  const part = (lb, v, wt) => `<div class="ev-part"><div class="ev-pl">${lb}</div><div class="ev-pv">${v === null ? "—" : v.toFixed(2)}</div>
      <div class="ev-pw">${v === null ? "not counted" : `weight ${Number(wt) || 0}%`}</div></div>`;
  return `<div class="ev-score">
    <div class="ev-total"><div class="ev-tv">${sc.total === null ? "—" : sc.total.toFixed(2)}<span> / 5</span></div>
      ${sc.band ? `<div class="ev-tb" style="--b:${sc.band.c}">${escapeHtml(sc.band.lb)}</div>` : `<div class="ev-hint">Rate the competencies to see the score</div>`}</div>
    <div class="ev-parts">${part("Girêk KPIs", P.kpi, w.kpi)}${part("Competencies", P.comp, w.comp)}${part("Objectives", P.goals, w.goals)}</div>
  </div>`;
}
function _evKpiTable(ev, K){
  const ids = (Array.isArray(ev.kpis) ? ev.kpis : EV_KPIS.map(k => k.id)).filter(id => K[id]);
  if(!ids.length) return "";
  // A list rather than a table: on a phone the result and the score stay in view.
  return `<div class="ev-klist">${ids.map(id => {
    const k = EV_KPIS.find(x => x.id === id) || {lb:id, desc:""}, r = K[id];
    return `<div class="ev-krow"><div class="ev-km"><div class="ev-kn">${escapeHtml(k.lb)}</div><div class="ev-sub">${escapeHtml(k.desc)}</div>
        <div class="ev-kres">${r.na ? `<span class="ev-hint">${escapeHtml(r.text || "Not measured")}</span>` : `<strong>${r.pct}%</strong> · ${escapeHtml(r.text || "")}`}</div></div>
      ${r.na ? `<span class="ev-sc ev-na">n/a</span>` : `<span class="ev-sc" style="--b:${evBandOf(r.score).c}" title="${escapeHtml(EV_LEVELS[r.score])}">${r.score}</span>`}</div>`;
  }).join("")}</div>`;
}
function _evInfoGrid(ev){
  const P = (typeof _r360Person === "function") ? _r360Person(ev.employee) : {};
  const cell = (l, v) => v ? `<div><div class="ev-il">${l}</div><div class="ev-iv">${v}</div></div>` : "";
  return `<div class="ev-info">${cell("Employee", employeeBadge(ev.employee, ev.to))}${cell("Position", escapeHtml(P.title || ""))}
    ${cell("Review", escapeHtml(EV_KINDS[ev.kind] || "Review"))}${cell("Period", escapeHtml(`${fmtDate(ev.from)} – ${fmtDate(ev.to)}`))}
    ${cell("Evaluator", escapeHtml(ev.evaluator || ""))}${cell("Status", evStatusChip(ev.status))}</div>`;
}
function _evNewHTML(){
  const f = window._evNew, people = evPeople();
  return `<div class="ev-hd"><div><div class="ev-title">⭐ New evaluation</div><div class="ev-subt">The criteria are fixed when it starts: later template changes do not touch it.</div></div>
      <button type="button" class="ev-x" onclick="evClose()" aria-label="Close">✕</button></div>
    <div class="ev-body" id="evBody" onscroll="window._evScrollY=this.scrollTop"><div class="form-grid">
      <div class="field full"><label>Employee <span class="req">*</span></label>
        <select onchange="evNewSet('employee',this.value)"><option value="">— Select —</option>
          ${people.map(e => `<option value="${escapeHtml(e)}" ${e === f.employee ? "selected" : ""}>${escapeHtml(e)}</option>`).join("")}</select>
        ${people.length ? "" : `<p class="ev-hint">Nobody to evaluate: HR evaluates everyone; a supervisor evaluates their team.</p>`}</div>
      <div class="field"><label>Review <span class="req">*</span></label>
        <select onchange="evNewSet('kind',this.value)">${Object.keys(EV_KINDS).map(k => `<option value="${k}" ${k === f.kind ? "selected" : ""}>${EV_KINDS[k]}</option>`).join("")}</select></div>
      ${isHR() ? `<div class="field"><label>Evaluator <span class="req">*</span></label>
        <select onchange="evNewSet('evaluator',this.value)">${(f.evaluator && !_evEvaluators().includes(f.evaluator) ? [f.evaluator] : []).concat(_evEvaluators())
          .map(e => `<option value="${escapeHtml(e)}" ${e === f.evaluator ? "selected" : ""}>${escapeHtml(e)}</option>`).join("")}</select></div>` : ""}
      <div class="field"><label>From <span class="req">*</span></label><input type="date" value="${escapeHtml(f.from)}" onchange="evNewSet('from',this.value)"></div>
      <div class="field"><label>To <span class="req">*</span></label><input type="date" value="${escapeHtml(f.to)}" onchange="evNewSet('to',this.value)"></div>
      <div class="field full"><label class="ev-chk"><input type="checkbox" ${f.self ? "checked" : ""} onchange="evNewSet('self',this.checked)"> Ask for a self-assessment first</label>
        <p class="ev-hint">The employee rates themselves against the same levels; the evaluator sees it before finishing.</p></div>
    </div></div>
    <div class="ev-ft"><button class="btn btn-ghost" onclick="evClose()">Cancel</button><button class="btn btn-primary" onclick="evCreate()">Start evaluation</button></div>`;
}
function _evEditorHTML(){
  const f = _evF();
  if(!f) return `<div class="ev-hd"><div class="ev-title">Evaluation</div><button type="button" class="ev-x" onclick="evClose()" aria-label="Close">✕</button></div>
    <div class="ev-body" id="evBody" onscroll="window._evScrollY=this.scrollTop"><div class="empty">This evaluation is not available.</div></div>`;
  const cur = evGet(f.id), ed = evCanEdit(cur), done = evDone(cur);
  if(!evCanView(cur)) return `<div class="ev-hd"><div class="ev-title">Evaluation</div><button type="button" class="ev-x" onclick="evClose()" aria-label="Close">✕</button></div>
    <div class="ev-body" id="evBody" onscroll="window._evScrollY=this.scrollTop"><div class="empty">You cannot open this evaluation.</div></div>`;
  const K = evKpisFor(f), sc = evScore(f, K);
  const self = evSelfOf(f.id), selfOK = self && self.status === "submitted";
  let b = _evInfoGrid(f);
  if(f.status === "returned" && f.returnNote) b += `<div class="ev-note ev-warn">↩ Returned${f.returnedByName ? " by " + escapeHtml(f.returnedByName) : ""}: ${escapeHtml(f.returnNote)}</div>`;
  if(f.selfAssess && !done) b += `<div class="ev-note">${selfOK ? "✔ Self-assessment received — shown under each competency." : self && self.status === "open" ? "⏳ Waiting for the self-assessment (optional)." : "Self-assessment closed without an answer."}</div>`;
  b += _evScoreCard(f, sc);
  const kt = _evKpiTable(f, K);
  if(kt) b += `<div class="ev-sec"><div class="ev-h">A · Measured by Girêk</div>
      <div class="ev-hint">${(f.kpiSnap && !ed) ? `Frozen on ${escapeHtml(fmtDate(tsDay(f.kpiAt || f.submittedAt)))}.` : "Live from the app — frozen when the evaluation is submitted."}</div>${kt}</div>`;
  b += `<div class="ev-sec"><div class="ev-h">B · Competencies</div>${(f.comps || []).map(c => {
      const v = ((f.comp || {})[c.id] || {}), sv = selfOK ? (((self.comp || {})[c.id] || {}).s || "") : "";
      return `<div class="ev-comp"><div class="ev-cn">${escapeHtml(c.name)}${c.desc ? `<span>${escapeHtml(c.desc)}</span>` : ""}</div>
        ${_evRateRow(c, v.s, ed ? "evRate" : "", sv)}
        ${ed ? `<input class="ev-in" value="${escapeHtml(v.note || "")}" placeholder="Evidence or example (optional)" oninput="evNote(${jsArg(c.id)},this.value)">`
             : (v.note ? `<div class="ev-ev">“${escapeHtml(v.note)}”</div>` : "")}</div>`;
    }).join("")}${selfOK && self.note ? `<div class="ev-note">Employee's note: ${escapeHtml(self.note)}</div>` : ""}</div>`;
  const goals = f.goals || [], W = goals.reduce((a, x) => a + (Number(x.weight) || 0), 0);
  if(ed || goals.length) b += `<div class="ev-sec"><div class="ev-h">C · Objectives (SMART)</div>
    ${ed ? `<div class="ev-hint">Specific, measurable, with a date. Weights add up to 100%; achievement is how much of each was reached.</div>` : ""}
    ${!goals.length ? "" : ed ? goals.map((g, i) => `<div class="ev-goal">
        <input class="ev-in" value="${escapeHtml(g.text || "")}" placeholder="e.g. Genetec certification by 30 June" oninput="evGoalSet(${i},'text',this.value)">
        <div class="ev-gr"><label>Weight %<input class="ev-num" type="number" inputmode="numeric" min="0" max="100" value="${escapeHtml(String(g.weight))}" oninput="evGoalSet(${i},'weight',this.value,1)" onchange="evGoalSet(${i},'weight',this.value)"></label>
          <label>Achieved %<input class="ev-num" type="number" inputmode="numeric" min="0" max="100" value="${escapeHtml(String(g.ach))}" oninput="evGoalSet(${i},'ach',this.value,1)" onchange="evGoalSet(${i},'ach',this.value)"></label>
          <button type="button" class="ev-del" onclick="evGoalDel(${i})" aria-label="Remove objective">✕</button></div></div>`).join("")
        + `<div class="ev-gtot"><span${Math.round(W) !== 100 ? ' class="ev-bad"' : ""}>Weights ${W}%${Math.round(W) !== 100 ? " — must be 100%" : ""}</span><span>Weighted achievement ${sc.ach === null ? "—" : Math.round(sc.ach) + "%"}</span></div>`
      : `<div class="tbl-wrap"><table class="tbl ev-gt"><thead><tr><th>Objective</th><th style="text-align:right">Weight</th><th style="text-align:right">Achieved</th></tr></thead><tbody>
        ${goals.map(g => `<tr><td>${escapeHtml(g.text || "")}</td><td style="text-align:right">${escapeHtml(String(g.weight || 0))}%</td><td style="text-align:right">${escapeHtml(String(g.ach || 0))}%</td></tr>`).join("")}
        </tbody><tfoot><tr><td>Total</td><td style="text-align:right">${W}%</td><td style="text-align:right">${sc.ach === null ? "—" : Math.round(sc.ach) + "%"}</td></tr></tfoot></table></div>`}
    ${ed ? `<button type="button" class="btn btn-sm btn-secondary" onclick="evGoalAdd()">+ Add objective</button>` : ""}</div>`;
  const plan = f.plan || [];
  if(ed || f.strengths || f.improve || plan.length) b += `<div class="ev-sec"><div class="ev-h">D · Summary and development</div>
    ${ed ? `<div class="field"><label>Strengths</label><textarea rows="3" oninput="evText('strengths',this.value)">${escapeHtml(f.strengths || "")}</textarea></div>
           <div class="field"><label>Areas to improve</label><textarea rows="3" oninput="evText('improve',this.value)">${escapeHtml(f.improve || "")}</textarea></div>`
         : `${f.strengths ? `<div class="ev-blk"><div class="ev-il">Strengths</div><div>${escapeHtml(f.strengths)}</div></div>` : ""}
            ${f.improve ? `<div class="ev-blk"><div class="ev-il">Areas to improve</div><div>${escapeHtml(f.improve)}</div></div>` : ""}`}
    ${(ed || plan.length) ? `<div class="ev-il" style="margin-top:8px">Development plan</div>
      ${plan.map((p, i) => ed ? `<div class="ev-plan"><input class="ev-in" value="${escapeHtml(p.need || "")}" placeholder="Training or action" oninput="evPlanSet(${i},'need',this.value)">
            <input type="date" value="${escapeHtml(p.by || "")}" onchange="evPlanSet(${i},'by',this.value)"><button type="button" class="ev-del" onclick="evPlanDel(${i})" aria-label="Remove">✕</button></div>`
        : `<div class="ev-plan ro"><label class="ev-chk"><input type="checkbox" ${p.done ? "checked" : ""} ${isHR() ? `onchange="evPlanDone(${i})"` : "disabled"}> ${escapeHtml(p.need || "")}</label>
            ${p.by ? `<span class="ev-sub">by ${escapeHtml(fmtDate(p.by))}</span>` : ""}</div>`).join("")}
      ${ed ? `<button type="button" class="btn btn-sm btn-secondary" onclick="evPlanAdd()">+ Add action</button>` : ""}` : ""}</div>`;
  // the person's signature
  if(f.ack) b += `<div class="ev-sec"><div class="ev-h">Employee's signature</div>
      <div class="ev-note ${f.ack.agree ? "" : "ev-warn"}">${f.ack.agree ? "✔ Agrees with this evaluation" : "✖ Does not agree with this evaluation"} · signed ${escapeHtml(fmtDate(tsDay(f.ack.at)))}</div>
      ${f.ack.comment ? `<div class="ev-ev">“${escapeHtml(f.ack.comment)}”</div>` : ""}</div>`;
  else if(f.status === "approved" && evIsSubject(cur)){
    const a = window._evAck || {};
    b += `<div class="ev-sec"><div class="ev-h">Your signature</div>
      <div class="ev-hint">Read the evaluation, then sign it. Signing says you have seen it — you may still disagree, and your comment is kept with it.</div>
      <div class="ev-agree"><label class="ev-chk"><input type="radio" name="evAgree" ${a.agree === true ? "checked" : ""} onchange="evAckSet('agree',true)"> I agree</label>
        <label class="ev-chk"><input type="radio" name="evAgree" ${a.agree === false ? "checked" : ""} onchange="evAckSet('agree',false)"> I do not agree</label></div>
      <textarea rows="3" placeholder="Comment${a.agree === false ? " (required)" : " (optional)"}" oninput="evAckSet('comment',this.value)">${escapeHtml(a.comment || "")}</textarea></div>`;
  }
  if(done && f.approvedByName) b += `<div class="ev-hint" style="margin-top:6px">Approved by ${escapeHtml(f.approvedByName)} on ${escapeHtml(fmtDate(tsDay(f.approvedAt)))}.</div>`;
  const btns = [];
  if(ed){ btns.push(`<button class="btn btn-ghost" onclick="evSaveDraft()">Save draft</button>`); btns.push(`<button class="btn btn-primary" onclick="evSubmit()">Submit for approval</button>`); }
  if(evCanApprove(cur)){ btns.push(`<button class="btn btn-danger" onclick="evReturn()">Return</button>`); btns.push(`<button class="btn btn-primary" onclick="evApprove()">Approve</button>`); }
  if(cur.status === "approved" && evIsSubject(cur)) btns.push(`<button class="btn btn-primary" onclick="evSign()">Sign</button>`);
  if(done) btns.push(`<button class="btn btn-secondary" onclick="evPDF(${jsArg(f.id)})">\u{1F4C4} PDF</button>`);
  if(isAdmin() && done) btns.push(`<button class="btn btn-ghost" onclick="evReopen()">Reopen</button>`);
  if(evCanDelete(cur)) btns.push(`<button class="btn btn-ghost ev-dl" onclick="evDelete()">${isAdmin() ? "Delete" : "Discard draft"}</button>`);
  return `<div class="ev-hd"><div><div class="ev-title">⭐ ${escapeHtml(f.employee)}</div><div class="ev-subt">${escapeHtml(f.label || "")}</div></div>
      <button type="button" class="ev-x" onclick="evClose()" aria-label="Close">✕</button></div>
    <div class="ev-body" id="evBody" onscroll="window._evScrollY=this.scrollTop">${b}</div>
    ${btns.length ? `<div class="ev-ft">${btns.join("")}</div>` : ""}`;
}
function _evSelfHTML(){
  const f = _evSF();
  if(!f) return `<div class="ev-hd"><div class="ev-title">Self-assessment</div><button type="button" class="ev-x" onclick="evClose()" aria-label="Close">✕</button></div>
    <div class="ev-body" id="evBody" onscroll="window._evScrollY=this.scrollTop"><div class="empty">This self-assessment is not available.</div></div>`;
  const open = f.status === "open" && _evSelfMine(f);
  const b = `<div class="ev-note">Rate yourself against the description of each level, honestly. ${escapeHtml(f.evaluator || "Your evaluator")} sees your answers before finishing your evaluation.</div>
    ${(f.comps || []).map(c => `<div class="ev-comp"><div class="ev-cn">${escapeHtml(c.name)}${c.desc ? `<span>${escapeHtml(c.desc)}</span>` : ""}</div>
      ${_evRateRow(c, ((f.comp || {})[c.id] || {}).s, open ? "evSelfRate" : "", "")}</div>`).join("")}
    <div class="field"><label>Anything your evaluator should know</label>
      ${open ? `<textarea rows="3" oninput="evSelfNote(this.value)">${escapeHtml(f.note || "")}</textarea>` : `<div>${escapeHtml(f.note || "—")}</div>`}</div>`;
  return `<div class="ev-hd"><div><div class="ev-title">⭐ Self-assessment</div><div class="ev-subt">${escapeHtml(f.label || "")}</div></div>
      <button type="button" class="ev-x" onclick="evClose()" aria-label="Close">✕</button></div>
    <div class="ev-body" id="evBody" onscroll="window._evScrollY=this.scrollTop">${b}</div>
    ${open ? `<div class="ev-ft"><button class="btn btn-ghost" onclick="evSelfSave(false)">Save</button><button class="btn btn-primary" onclick="evSelfSave(true)">Send to evaluator</button></div>` : ""}`;
}
function renderEvalPanel(){
  let inner = "";
  try{
    inner = window._evNew ? _evNewHTML() : window._evSelfOpen ? _evSelfHTML() : window._evOpen ? _evEditorHTML() : "";
  }catch(e){ console.error(e); inner = `<div class="ev-body"><div class="empty">Could not show the evaluation.</div></div>`; }
  if(!inner) return "";
  return `<div class="ev-ov" onclick="if(event.target===this)evClose()"><div class="ev-box" role="dialog" aria-modal="true">${inner}</div></div>`;
}

// ── HR Report › Evaluations ────────────────────────────────────────────────
function _evInPeriod(ev){
  const pf = getPeriodFrom(), pt = getPeriodTo();
  return (!pt || String(ev.from || "") <= pt) && (!pf || String(ev.to || "") >= pf);
}
function _evPrev(ev){
  return evAll().filter(x => x.employee === ev.employee && x.id !== ev.id && evDone(x) && String(x.to || "") < String(ev.from || ""))
    .sort((a, b) => String(b.to).localeCompare(String(a.to)))[0] || null;
}
// What the HR Report shows for the period: every evaluation that overlaps it,
// the competency averages of the approved ones, and who has none yet.
function evPeriodData(){
  const all = evAll().filter(e => _evInPeriod(e) && evCanView(e));
  // v347: the employees, branch and department chosen at the top of the report
  // narrowed only "Not evaluated"; the list, the average and the exports kept everybody.
  const vis = (isHR() && typeof visibleEmployees === "function") ? new Set(visibleEmployees(all.map(e => e.employee))) : null;
  const list = all.filter(e => !vis || vis.has(e.employee)).sort((a, b) => a.employee.localeCompare(b.employee) || String(b.from).localeCompare(String(a.from)));
  const done = list.filter(evDone);
  const totals = done.map(e => evTotalOf(e)).filter(v => typeof v === "number");
  const dist = EV_BANDS.map(bd => ({lb:bd.lb, c:bd.c, n:done.filter(e => { const t = evTotalOf(e); return typeof t === "number" && evBandOf(t).lb === bd.lb; }).length}));
  const comp = {};
  done.forEach(e => (e.comps || []).forEach(c => {
    const s = Number(((e.comp || {})[c.id] || {}).s);
    if(!(s >= 1 && s <= 5)) return;
    const x = comp[c.id] || (comp[c.id] = {id:c.id, name:c.name, sum:0, n:0});
    x.sum += s; x.n++;
  }));
  const gaps = Object.values(comp).map(x => ({...x, avg:x.sum / x.n})).sort((a, b) => a.avg - b.avg || a.name.localeCompare(b.name));
  const actions = [];
  done.forEach(e => (e.plan || []).forEach(p => { if(!p.done && String(p.need || "").trim()) actions.push({employee:e.employee, need:p.need, by:p.by || ""}); }));
  actions.sort((a, b) => (a.by || "9999-12-31").localeCompare(b.by || "9999-12-31") || a.employee.localeCompare(b.employee));
  const covered = new Set(list.map(e => e.employee));
  const me = evMyName();
  const roster = (isHR() ? (typeof visibleEmployees === "function" ? visibleEmployees() : allEmployees()) : evPeople()).filter(e => e && e !== me && empOnRoll(e, today()));
  return {list, done, avg:totals.length ? totals.reduce((a, b) => a + b, 0) / totals.length : null, dist, gaps, actions,
          missing:roster.filter(e => !covered.has(e)).sort((a, b) => a.localeCompare(b)),
          waiting:list.filter(e => e.status === "submitted").length, drafts:list.filter(e => e.status === "draft" || e.status === "returned").length};
}
function evHRView(){
  const D = evPeriodData();
  const denied = window._syncDenied && window._syncDenied.evaluations;
  const card = (lb, v, s, c) => `<div class="ev-kpi" style="--b:${c}"><div class="ev-kl">${lb}</div><div class="ev-kv">${v}</div>${s ? `<div class="ev-ks">${s}</div>` : ""}</div>`;
  let h = `<div class="card ev-hr">
    <div class="sec-hdr" style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap"><span>⭐ Performance evaluations</span>
      <span style="display:flex;gap:6px;flex-wrap:wrap">
        ${(isHR() || _evIsSup()) ? `<button class="btn btn-sm btn-primary" onclick="evNew()">+ New evaluation</button>` : ""}
        ${D.list.length ? `<button class="btn btn-sm btn-secondary" onclick="evSummaryPDF()">\u{1F4C4} PDF</button><button class="btn btn-sm btn-secondary" onclick="evExcel()">\u{1F4CA} Excel</button>` : ""}
        ${isAdmin() ? `<button class="btn btn-sm btn-ghost" onclick="evTplToggle()">⚙ Template</button>` : ""}</span></div>
    <div class="ev-hint" style="margin:-2px 0 10px">Basis: ISO 9001:2026 clause 7.2 (competence) · ISO 10667 (fair assessment) · ISO 30414:2025 (HR metrics). Evaluations that overlap the report period.</div>
    ${denied ? `<div class="ev-note ev-warn">Evaluations are blocked by the Firestore rules — publish rules v68 in Firebase Console › Firestore › Rules.</div>` : ""}
    <div class="ev-kpis">
      ${card("Evaluated", `${D.done.length}`, D.list.length ? `of ${D.list.length} started` : "none started", "#2E7D32")}
      ${card("Average score", D.avg === null ? "—" : D.avg.toFixed(2), D.avg === null ? "" : escapeHtml(evBandOf(D.avg).lb), D.avg === null ? "#5B6C86" : evBandOf(D.avg).c)}
      ${card("Awaiting approval", `${D.waiting}`, D.drafts ? `${D.drafts} still being written` : "", "#E65100")}
      ${card("Not evaluated", `${D.missing.length}`, "on the roster today", D.missing.length ? "#C62828" : "#2E7D32")}
    </div></div>`;
  if(window._evTplOpen && isAdmin()) h += evTemplateCard();
  if(D.list.length) h += `<div class="card"><div class="sec-hdr">Evaluations</div><div class="tbl-wrap"><table class="tbl m-cards ev-list">
      <thead><tr><th>Employee</th><th>Review</th><th>Score</th><th>Change</th><th>Status</th><th>Evaluator</th></tr></thead><tbody>
      ${D.list.map(e => {
        const t = evTotalOf(e), p = _evPrev(e), pt = p ? evTotalOf(p) : null;
        const dl = (typeof t === "number" && typeof pt === "number") ? t - pt : null;
        return `<tr class="ev-row" onclick="evOpen(${jsArg(e.id)})"><td><strong>${employeeBadge(e.employee, e.to)}</strong></td><td>${escapeHtml(e.label || "")}</td>
          <td>${typeof t === "number" ? evBandChip(t) : "—"}${!evDone(e) && typeof t === "number" ? ` <span class="ev-sub">(so far)</span>` : ""}</td>
          <td>${dl === null ? "—" : `<span class="ev-dt ${dl > 0.005 ? "up" : dl < -0.005 ? "dn" : ""}">${dl > 0 ? "+" : ""}${dl.toFixed(2)}</span>`}</td>
          <td>${evStatusChip(e.status)}${e.ack && !e.ack.agree ? ` <span class="ev-dis">disagrees</span>` : ""}</td><td>${escapeHtml(e.evaluator || "")}</td></tr>`;
      }).join("")}</tbody></table></div></div>`;
  if(D.done.length){
    const max = Math.max(1, ...D.dist.map(x => x.n));
    h += `<div class="card"><div class="sec-hdr">Rating distribution</div>${D.dist.map(x => `<div class="ev-bar"><span class="ev-bl">${escapeHtml(x.lb)}</span>
        <span class="ev-bt">${x.n ? `<span style="width:${Math.round(x.n / max * 100)}%;background:${x.c}"></span>` : ""}</span><span class="ev-bn">${x.n}</span></div>`).join("")}</div>`;
  }
  if(D.gaps.length) h += `<div class="card"><div class="sec-hdr">Competence gaps — training needs</div>
      <div class="ev-hint" style="margin-bottom:6px">Average of the approved evaluations, weakest first. Below 3 is a need for the whole team.</div>
      ${D.gaps.map(g => `<div class="ev-bar"><span class="ev-bl">${escapeHtml(g.name)}</span><span class="ev-bt"><span style="width:${Math.round(g.avg / 5 * 100)}%;background:${evBandOf(g.avg).c}"></span></span>
        <span class="ev-bn">${g.avg.toFixed(2)}${g.avg < 3 ? " ⚠" : ""}</span></div>`).join("")}</div>`;
  if(D.actions.length) h += `<div class="card"><div class="sec-hdr">Open development actions</div>${D.actions.map(a => `<div class="ev-act">
      <strong>${escapeHtml(a.employee)}</strong> — ${escapeHtml(a.need)}${a.by ? ` <span class="ev-sub">by ${escapeHtml(fmtDate(a.by))}${a.by < today() ? " · overdue" : ""}</span>` : ""}</div>`).join("")}</div>`;
  if(D.missing.length) h += `<div class="card"><div class="sec-hdr">Not evaluated in this period</div><div class="ev-chips">${D.missing.map(e =>
      (isHR() || (_evIsSup() && evPeople().includes(e))) ? `<button type="button" class="ev-chip" onclick="evNew(${jsArg(e)})">${escapeHtml(e)} +</button>` : `<span class="ev-chip">${escapeHtml(e)}</span>`).join("")}</div></div>`;
  return h;
}
function evPillLabel(){
  const n = isHR() ? evAll().filter(e => e.status === "submitted" && evCanApprove(e)).length : 0;
  return n ? `Evaluations (${n})` : "Evaluations";
}
// A notice about an evaluation opens it: the self-assessment for the person
// asked to fill it, otherwise the evaluation, otherwise their Profile.
window.evFromNotif = function(ref){
  const s = evSelfOf(ref), e = evGet(ref);
  if(s && s.status === "open" && _evSelfMine(s)) return window.evSelfOpen(s.id);
  if(e && evCanView(e)) return window.evOpen(e.id);
  if(typeof switchTab === "function") switchTab("Profile");
};
window.evOpenHR = function(){ window._hrView = "eval"; if(typeof switchTab === "function") switchTab("HR Report"); else { state.tab = "HR Report"; render(); } };
window.evOpenMine = function(){ if(typeof switchTab === "function") switchTab("Profile"); else { state.tab = "Profile"; render(); } };

// ── Template editor (admin) ────────────────────────────────────────────────
window.evTplToggle = function(){ window._evTplOpen = !window._evTplOpen; window._evTpl = null; render(); };
function _evTplF(){
  if(!window._evTpl){
    const t = evTemplate();
    window._evTpl = {weights:{...t.weights}, kpisOff:t.kpisOff.slice(), selfDefault:t.selfDefault,
      comps:t.comps.map(c => ({...c, anchors:c.anchors ? c.anchors.slice() : null}))};
  }
  return window._evTpl;
}
window.evTplSet = function(k, v, i, quiet){
  const t = _evTplF();
  if(k === "w"){ t.weights[i] = v === "" ? 0 : Math.max(0, Number(v) || 0); if(quiet) return; }
  else if(k === "kpi"){ t.kpisOff = v ? t.kpisOff.filter(x => x !== i) : t.kpisOff.concat([i]); }
  else if(k === "self") t.selfDefault = !!v;
  else if(k === "cname" && t.comps[i]) t.comps[i].name = String(v || "");
  else if(k === "cdesc" && t.comps[i]) t.comps[i].desc = String(v || "");
  else if(k === "clead" && t.comps[i]) t.comps[i].lead = !!v;
  else if(k === "cdel"){ t.comps.splice(i, 1); render(); return; }
  else if(k === "cadd"){ t.comps.push({id:"c" + Date.now().toString(36), name:"", desc:"", lead:false, anchors:null}); render(); return; }
  else if(k === "reset"){ t.comps = EV_COMPS_DEFAULT.map(c => ({...c, lead:!!c.lead, anchors:c.anchors.slice()})); render(); return; }
  if(k === "w" || k === "kpi" || k === "clead") render();
};
window.evTplSave = async function(){
  if(!isAdmin()) return toast("Admin only");
  const t = _evTplF(), w = t.weights, sum = (Number(w.kpi) || 0) + (Number(w.comp) || 0) + (Number(w.goals) || 0);
  if(Math.round(sum) !== 100) return toast(`The weights add up to ${sum}% — make them 100%`);
  const comps = t.comps.filter(c => String(c.name || "").trim());
  if(!comps.length) return toast("Keep at least one competency");
  const ids = new Set(); for(const c of comps){ if(ids.has(c.id)) c.id = "c" + Math.random().toString(36).slice(2, 8); ids.add(c.id); }
  const docs = state.settingsDocs || (state.settingsDocs = []);
  const cur = docs.find(x => x.id === "evalTemplate");
  const next = {...(cur || {}), id:"evalTemplate", weights:{kpi:Number(w.kpi) || 0, comp:Number(w.comp) || 0, goals:Number(w.goals) || 0},
    competencies:comps.map(c => ({id:c.id, name:String(c.name).trim(), desc:String(c.desc || ""), lead:!!c.lead, anchors:c.anchors || null})),
    kpisOff:t.kpisOff.slice(), selfDefault:!!t.selfDefault, updatedAt:new Date().toISOString(), updatedBy:_evUid()};
  if(!await fbSave("settings", _evClone(next))) return;
  if(cur) Object.assign(cur, next); else docs.push(next);
  window._evTpl = null; window._evTplOpen = false;
  saveToast("Evaluation template saved ✓ — it applies to evaluations started from now on");
  render();
};
function evTemplateCard(){
  const t = _evTplF(), w = t.weights, sum = (Number(w.kpi) || 0) + (Number(w.comp) || 0) + (Number(w.goals) || 0);
  return `<div class="card ev-tpl"><div class="sec-hdr">⚙ Evaluation template</div>
    <div class="ev-hint">Applies to evaluations started from now on; each evaluation keeps the criteria it started with.</div>
    <div class="ev-il" style="margin-top:10px">Weights (total ${sum}%${Math.round(sum) !== 100 ? " — must be 100%" : ""})</div>
    <div class="ev-ws">${[["kpi", "KPIs from Girêk"], ["comp", "Competencies"], ["goals", "Objectives"]].map(([k, lb]) =>
      `<label>${lb}<input class="ev-num" type="number" inputmode="numeric" min="0" max="100" value="${Number(w[k]) || 0}" oninput="evTplSet('w',this.value,${jsArg(k)},1)" onchange="evTplSet('w',this.value,${jsArg(k)})"></label>`).join("")}</div>
    <div class="ev-il" style="margin-top:10px">Measured by Girêk</div>
    ${EV_KPIS.map(k => `<label class="ev-chk"><input type="checkbox" ${t.kpisOff.includes(k.id) ? "" : "checked"} onchange="evTplSet('kpi',this.checked,${jsArg(k.id)})"> ${escapeHtml(k.lb)} <span class="ev-sub">— ${escapeHtml(k.desc)}</span></label>`).join("")}
    <div class="ev-il" style="margin-top:10px">Competencies</div>
    ${t.comps.map((c, i) => `<div class="ev-tc"><input class="ev-in" value="${escapeHtml(c.name)}" placeholder="Competency" oninput="evTplSet('cname',this.value,${i})">
        <input class="ev-in" value="${escapeHtml(c.desc || "")}" placeholder="What it covers" oninput="evTplSet('cdesc',this.value,${i})">
        <label class="ev-chk"><input type="checkbox" ${c.lead ? "checked" : ""} onchange="evTplSet('clead',this.checked,${i})"> Supervisors only</label>
        ${c.anchors ? `<span class="ev-sub">5 level descriptions</span>` : `<span class="ev-sub">general level descriptions</span>`}
        <button type="button" class="ev-del" onclick="evTplSet('cdel',0,${i})" aria-label="Remove">✕</button></div>`).join("")}
    <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px"><button type="button" class="btn btn-sm btn-secondary" onclick="evTplSet('cadd')">+ Add competency</button>
      <button type="button" class="btn btn-sm btn-ghost" onclick="evTplSet('reset')">Restore the standard list</button></div>
    <label class="ev-chk" style="margin-top:10px"><input type="checkbox" ${t.selfDefault ? "checked" : ""} onchange="evTplSet('self',this.checked)"> Ask for a self-assessment by default</label>
    <div class="btn-row" style="margin-top:10px"><button class="btn btn-primary" onclick="evTplSave()">Save template</button><button class="btn btn-ghost" onclick="evTplToggle()">Cancel</button></div></div>`;
}

// ── Profile › my evaluations, and the ones I conduct ──────────────────────
function evProfileCard(){
  if(getUserRole() === "client") return "";
  const me = String((state.profile || {}).employeeName || "").trim();
  const mineSelf = (state.evalSelf || []).filter(s => me && s.employee === me && s.status === "open");
  const mine = evAll().filter(e => me && e.employee === me && evDone(e)).sort((a, b) => String(b.from).localeCompare(String(a.from)));
  const conduct = evAll().filter(e => evIsEvaluator(e) && !evIsSubject(e)).sort((a, b) => (a.status === "closed") - (b.status === "closed") || String(b.from).localeCompare(String(a.from)));
  if(!me && !conduct.length && !_evIsSup()) return "";
  const row = (e, btn) => `<div class="ev-pr"><div><strong>${escapeHtml(e.label || "")}</strong><div class="ev-sub">${evStatusChip(e.status)}${typeof evTotalOf(e) === "number" && evDone(e) ? " " + evBandChip(evTotalOf(e)) : ""}</div></div>${btn}</div>`;
  let h = `<div class="card ev-prof"><div class="sec-hdr">⭐ Evaluations</div>`;
  if(mineSelf.length || mine.length){
    h += `<div class="ev-il">My evaluations</div>`;
    h += mineSelf.map(s => `<div class="ev-pr"><div><strong>Self-assessment — ${escapeHtml(s.label || "")}</strong><div class="ev-sub">Rate yourself before your review</div></div>
        <button class="btn btn-sm btn-primary" onclick="evSelfOpen(${jsArg(s.id)})">Fill in</button></div>`).join("");
    h += mine.map(e => row(e, e.status === "approved" ? `<button class="btn btn-sm btn-primary" onclick="evOpen(${jsArg(e.id)})">Read and sign</button>`
                                                     : `<button class="btn btn-sm btn-secondary" onclick="evOpen(${jsArg(e.id)})">View</button>`)).join("");
  } else if(me) h += `<div class="ev-hint">No evaluation has been shared with you yet.</div>`;
  if(conduct.length || _evIsSup()){
    h += `<div class="ev-il" style="margin-top:10px;display:flex;justify-content:space-between;align-items:center">Evaluations I conduct
      ${_evIsSup() ? `<button class="btn btn-sm btn-secondary" onclick="evNew()">+ New</button>` : ""}</div>`;
    h += conduct.length ? conduct.map(e => row({...e, label:`${e.employee} — ${e.label || ""}`},
      `<button class="btn btn-sm ${evCanEdit(e) ? "btn-primary" : "btn-secondary"}" onclick="evOpen(${jsArg(e.id)})">${evCanEdit(e) ? "Continue" : "View"}</button>`)).join("")
      : `<div class="ev-hint">None yet.</div>`;
  }
  return h + `</div>`;
}

// ── Dashboard: what is waiting on this person ─────────────────────────────
function evDashActs(){
  const out = [], me = String((state.profile || {}).employeeName || "").trim();
  if(isHR()){
    const n = evAll().filter(e => e.status === "submitted" && evCanApprove(e)).length;
    if(n) out.push({ic:"⭐", t:`${n} evaluation${n > 1 ? "s" : ""} awaiting your approval`, m:"Approve them or return them to the evaluator", fn:"evOpenHR()", c:"#C9A84C"});
  }
  const back = evAll().filter(e => e.status === "returned" && evIsEvaluator(e)).length;
  if(back) out.push({ic:"⭐", t:`${back} evaluation${back > 1 ? "s" : ""} returned to you`, m:"See the approver's note", fn:isHR() ? "evOpenHR()" : "evOpenMine()", c:"#C62828"});
  if(me){
    (state.evalSelf || []).filter(s => s.employee === me && s.status === "open").forEach(s =>
      out.push({ic:"⭐", t:"Your self-assessment is open", m:escapeHtml(s.label || "Rate yourself before your review"), fn:`evSelfOpen(${jsArg(s.id)})`, c:"#2E5FA3"}));
    evAll().filter(e => e.employee === me && e.status === "approved").forEach(e =>
      out.push({ic:"⭐", t:"Your evaluation is ready", m:`${escapeHtml(e.label || "")} — read it and sign it`, fn:`evOpen(${jsArg(e.id)})`, c:"#2E7D32"}));
  }
  return out;
}

// ── For the Employee Report and the HR Report's own exports ───────────────
function evForEmployee(name, rg){
  const n = String(name || "").trim(), from = (rg && rg.from) || "", to = (rg && rg.to) || "";
  return evAll().filter(e => e.employee === n && evDone(e) && (!to || String(e.from) <= to) && (!from || String(e.to) >= from))
    .sort((a, b) => String(a.from).localeCompare(String(b.from)));
}
// Approved and signed evaluations overlapping the report period, for these people.
function evPeriodDone(emps){
  const set = emps ? new Set(emps) : null;
  return evAll().filter(e => evDone(e) && _evInPeriod(e) && (!set || set.has(e.employee)))
    .sort((a, b) => a.employee.localeCompare(b.employee) || String(a.from).localeCompare(String(b.from)));
}
function evPdfBlock(emps){
  const L = evPeriodDone(emps);
  if(!L.length) return "";
  return `<div style="font-size:10pt;font-weight:700;color:#03308B;margin:12px 0 4px">Performance evaluations</div>
    <table><thead><tr><th>Employee</th><th>Review</th><th>Evaluator</th><th style="text-align:right">Score</th><th>Rating</th><th>Status</th></tr></thead><tbody>
    ${L.map(e => { const t = evTotalOf(e); return `<tr><td>${escapeHtml(e.employee)}</td><td>${escapeHtml(e.label || "")}</td><td>${escapeHtml(e.evaluator || "")}</td>
      <td style="text-align:right">${typeof t === "number" ? t.toFixed(2) : ""}</td><td>${typeof t === "number" ? escapeHtml(evBandOf(t).lb) : ""}</td>
      <td>${escapeHtml((EV_STATUS[e.status] || {}).lb || "")}${e.ack && !e.ack.agree ? " — disagrees" : ""}</td></tr>`; }).join("")}</tbody></table>`;
}
// The rows of an "Evaluations" sheet: one per evaluation.
function evSheetRows(L){
  return L.map(e => {
    // v347: a returned one is measured live again, like its score; the KPI column kept the frozen figure
    const s = evScore(e, evKpisFor(e)), t = evTotalOf(e), f2 = v => (v === null || v === undefined) ? "" : Math.round(v * 100) / 100;
    return [e.employee, e.label || "", e.from || "", e.to || "", e.evaluator || "", (EV_STATUS[e.status] || {}).lb || "",
            f2(s.parts.kpi), f2(s.parts.comp), f2(s.parts.goals), typeof t === "number" ? f2(t) : "", typeof t === "number" ? evBandOf(t).lb : "",
            e.ack ? (e.ack.agree ? "Agrees" : "Disagrees") : ""];
  });
}
const EV_SHEET_HEAD = ["Employee", "Review", "From", "To", "Evaluator", "Status", "KPIs", "Competencies", "Objectives", "Score", "Rating", "Signature"];

// ── One evaluation as a signed PDF ─────────────────────────────────────────
window.evPDF = async function(id){
  const e = evGet(id);
  if(!e || !evCanView(e)) return toast("You cannot open this evaluation");
  const K = e.kpiSnap || evKpisFor(e), sc = evScore(e, K), t = evDone(e) && e.score ? e.score.total : sc.total;
  const P = (typeof _r360Person === "function") ? _r360Person(e.employee) : {};
  let n = 0; const S = title => _r360Sec(++n, title);
  const info = [["Employee", escapeHtml(e.employee)], P.title && ["Position", escapeHtml(P.title)], P.dept && ["Department", escapeHtml(P.dept)],
    ["Review", escapeHtml(EV_KINDS[e.kind] || "Review")], ["Period", escapeHtml(`${fmtDate(e.from)} – ${fmtDate(e.to)}`)],
    ["Evaluator", escapeHtml(e.evaluator || "")], ["Status", escapeHtml((EV_STATUS[e.status] || {}).lb || "")]].filter(Boolean);
  let h = `<div class="actions no-print">\u{1F4C4} In the print dialog choose <strong>Save as PDF</strong><br><br>
      <button onclick="window.print()">\u{1F5A8}️ Print / Save as PDF</button><button onclick="window.close()" style="background:#888">Close</button></div>
    ${S("Performance Evaluation — " + e.employee)}${_r360Info(info)}`;
  const W = sc.weights || {};
  h += S("Overall result") + _r360Kpis([
    {l:"Score", v:typeof t === "number" ? t.toFixed(2) + " / 5" : "—", s:typeof t === "number" ? evBandOf(t).lb : "", cls:"kb"},
    sc.parts.kpi !== null ? {l:"KPIs from Girêk", v:sc.parts.kpi.toFixed(2), s:`weight ${Number(W.kpi) || 0}%`, cls:"kg"} : null,
    sc.parts.comp !== null ? {l:"Competencies", v:sc.parts.comp.toFixed(2), s:`weight ${Number(W.comp) || 0}%`, cls:"ko"} : null,
    sc.parts.goals !== null ? {l:"Objectives", v:sc.parts.goals.toFixed(2), s:`weight ${Number(W.goals) || 0}%`, cls:"kp"} : null]);
  const kIds = (Array.isArray(e.kpis) ? e.kpis : []).filter(id => K[id]);
  if(kIds.length) h += S("Measured by Girêk") + _r360Table(["Measure", "Result", "Score"], kIds.map(id => {
      const k = EV_KPIS.find(x => x.id === id) || {lb:id}, r = K[id];
      return [escapeHtml(k.lb), r.na ? escapeHtml(r.text || "") : escapeHtml(`${r.pct}% — ${r.text || ""}`), r.na ? "" : String(r.score)];
    }), ["l", "l", "c"]);
  const self = evSelfOf(e.id), selfOK = self && self.status === "submitted";
  h += S("Competencies") + _r360Table(["Competency", "Rating", "Level", ...(selfOK ? ["Self"] : []), "Evidence"], (e.comps || []).map(c => {
      const v = (e.comp || {})[c.id] || {}, s = v.s, ss = selfOK ? (((self.comp || {})[c.id] || {}).s || "") : "";
      return [escapeHtml(c.name), s === "na" ? "N/A" : (s ? String(s) : ""), s && s !== "na" ? escapeHtml(EV_LEVELS[s]) : "",
              ...(selfOK ? [ss === "na" ? "N/A" : String(ss || "")] : []), escapeHtml(v.note || "")];
    }), ["l", "c", "l", ...(selfOK ? ["c"] : []), "l"]);
  const gs = (e.goals || []).filter(g => String(g.text || "").trim());
  if(gs.length) h += S("Objectives") + _r360Table(["Objective", "Weight", "Achieved"], gs.map(g => [escapeHtml(g.text), `${Number(g.weight) || 0}%`, `${Number(g.ach) || 0}%`]),
      ["l", "r", "r"], ["Weighted achievement", "", sc.ach === null ? "" : `${Math.round(sc.ach)}%`]);
  if(e.strengths || e.improve) h += S("Summary") + _r360Info([e.strengths && ["Strengths", escapeHtml(e.strengths)], e.improve && ["Areas to improve", escapeHtml(e.improve)]].filter(Boolean));
  const plan = (e.plan || []).filter(p => String(p.need || "").trim());
  if(plan.length) h += S("Development plan") + _r360Table(["Action", "By", "Done"], plan.map(p => [escapeHtml(p.need), escapeHtml(p.by ? fmtDate(p.by) : ""), p.done ? "✔" : ""]), ["l", "l", "c"]);
  if(e.ack) h += S("Employee's comment") + _r360Info([["Signature", e.ack.agree ? "Agrees with this evaluation" : "Does not agree with this evaluation"],
      ["Signed on", escapeHtml(fmtDate(tsDay(e.ack.at)))], e.ack.comment && ["Comment", escapeHtml(e.ack.comment)]].filter(Boolean));
  h += `<div style="font-size:8pt;color:#6B7B8F;margin:10px 0 0">Rating scale: 5 Outstanding · 4 Exceeds expectations · 3 Meets expectations · 2 Needs improvement · 1 Unsatisfactory.
      Basis: ISO 9001:2026 clause 7.2 (competence) and ISO 10667 (assessment of people at work).</div>`;
  h += evSignoffHTML(e) + `<script>setTimeout(()=>window.print(),500)<\/script>`;
  await _r360OpenPDF("PERFORMANCE_EVALUATION", escapeHtml(`${fmtDate(e.from)} – ${fmtDate(e.to)}`), h, {});
};
// Three signatures: the employee, the evaluator, and the approver (the
// company's approver from Branding — Waseem Shweiky, Manager, by default).
function evSignoffHTML(e){
  let b = {}; try{ b = (typeof brandCfg === "function" ? brandCfg() : {}) || {}; }catch(x){}
  const apName = String(b.approverName == null ? REPORT_APPROVER.name : b.approverName).trim() || String(e.approvedByName || "");
  const apTitle = String(b.approverTitle == null ? REPORT_APPROVER.title : b.approverTitle).trim();
  const org = (typeof reportBrandName === "function") ? reportBrandName() : "";
  const P = (typeof _r360Person === "function") ? _r360Person(e.employee) : {};
  const eu = evUserOf(e.evaluator) || {};
  const cell = (label, name, title, when) => `<td style="width:33%;vertical-align:top;background:#fff;border:1px solid #D6E4F0;border-top:3px solid #03308B;padding:10px 12px 12px">
      <div style="font-size:7.5pt;text-transform:uppercase;letter-spacing:1px;color:#6B7B8F;font-weight:700">${label}</div>
      <div style="font-size:10.5pt;font-weight:700;color:#03308B;margin-top:3px">${escapeHtml(name || "—")}</div>
      <div style="font-size:8pt;color:#6B7B8F">${escapeHtml([title, org].filter(Boolean).join(" · "))}</div>
      <div style="margin-top:26px;border-top:1px solid #9AA7B8;padding-top:3px;font-size:7.5pt;color:#8A97A8">Signature · Date${when ? " · " + escapeHtml(when) : ""}</div></td>`;
  return `<table class="sgn-t" data-keep-cols style="width:100%;border-collapse:separate;border-spacing:8px 0;margin:22px 0 6px;page-break-inside:avoid"><tbody><tr>
    ${cell("Employee", e.employee, P.title || "", e.ack ? fmtDate(tsDay(e.ack.at)) : "")}
    ${cell("Evaluator", e.evaluator, eu.jobTitle || "", e.submittedAt ? fmtDate(tsDay(e.submittedAt)) : "")}
    ${cell("Approved by", apName, apTitle, e.approvedAt ? fmtDate(tsDay(e.approvedAt)) : "")}</tr></tbody></table>`;
}

// ── The period's evaluations as a PDF and a workbook ───────────────────────
window.evSummaryPDF = async function(){
  if(!evCanUseHR()) return toast("No access");
  const D = evPeriodData();
  if(!D.list.length) return toast("No evaluations in this period");
  let n = 0; const S = title => _r360Sec(++n, title);
  let h = `<div class="actions no-print">\u{1F4C4} In the print dialog choose <strong>Save as PDF</strong><br><br>
      <button onclick="window.print()">\u{1F5A8}️ Print / Save as PDF</button><button onclick="window.close()" style="background:#888">Close</button></div>`;
  h += S("Performance Evaluations") + _r360Kpis([
    {l:"Evaluated", v:String(D.done.length), s:`of ${D.list.length} started`, cls:"kg"},
    {l:"Average score", v:D.avg === null ? "—" : D.avg.toFixed(2), s:D.avg === null ? "" : evBandOf(D.avg).lb, cls:"kb"},
    {l:"Awaiting approval", v:String(D.waiting), s:D.drafts ? `${D.drafts} being written` : "", cls:"ko"},
    {l:"Not evaluated", v:String(D.missing.length), s:"on the roster today", cls:"krd"}]);
  h += S("Evaluations") + _r360Table(["Employee", "Review", "Evaluator", "Score", "Rating", "Status"], D.list.map(e => {
      const t = evTotalOf(e);
      return [escapeHtml(e.employee), escapeHtml(e.label || ""), escapeHtml(e.evaluator || ""), typeof t === "number" ? t.toFixed(2) + (evDone(e) ? "" : " (so far)") : "",
              typeof t === "number" ? escapeHtml(evBandOf(t).lb) : "", escapeHtml(((EV_STATUS[e.status] || {}).lb || "") + (e.ack && !e.ack.agree ? " — disagrees" : ""))];
    }), ["l", "l", "l", "r", "l", "l"]);
  if(D.done.length) h += S("Rating distribution") + _r360Table(["Rating", "People"], D.dist.filter(x => x.n).map(x => [escapeHtml(x.lb), String(x.n)]), ["l", "r"]);
  if(D.gaps.length) h += S("Competence gaps — training needs") + _r360Table(["Competency", "Average", "Rated"],
      D.gaps.map(g => [escapeHtml(g.name) + (g.avg < 3 ? " ⚠" : ""), g.avg.toFixed(2), String(g.n)]), ["l", "r", "r"]);
  if(D.actions.length) h += S("Open development actions") + _r360Table(["Employee", "Action", "By"], D.actions.map(a => [escapeHtml(a.employee), escapeHtml(a.need), escapeHtml(a.by ? fmtDate(a.by) : "")]), ["l", "l", "l"]);
  if(D.missing.length) h += S("Not evaluated in this period") + `<div style="font-size:9.5pt;line-height:1.7">${D.missing.map(escapeHtml).join(" · ")}</div>`;
  h += reportSignoffHTML() + `<script>setTimeout(()=>window.print(),500)<\/script>`;
  await _r360OpenPDF("EVAL_SUMMARY", escapeHtml(getPeriod()), h, {});
};
window.evExcel = async function(){
  if(!evCanUseHR()) return toast("No access");
  const D = evPeriodData();
  if(!D.list.length) return toast("No evaluations in this period");
  if(!await needLib("XLSX", "Excel export")) return;
  try{
    const T = "Performance Evaluations", sub = `${getPeriod()}  ·  generated ${new Date().toLocaleString("en-GB")}`;
    const sheets = [{name:"Evaluations", ws:_r360Ws({title:T, sub, cols:[24, 30, 12, 12, 20, 22, 9, 13, 11, 9, 22, 12],
      blocks:[{head:EV_SHEET_HEAD, rows:evSheetRows(D.list), styles:[null, null, "date", "date", null, null, "num", "num", "num", "num", null, null]}]})}];
    const rows = [];
    D.list.forEach(e => (e.comps || []).forEach(c => { const v = (e.comp || {})[c.id] || {}; if(v.s) rows.push([e.employee, e.label || "", c.name, v.s === "na" ? "N/A" : Number(v.s), v.s === "na" ? "" : EV_LEVELS[v.s], v.note || ""]); }));
    if(rows.length) sheets.push({name:"Competencies", ws:_r360Ws({title:T + " — Competencies", sub, cols:[24, 30, 30, 8, 22, 40],
      blocks:[{head:["Employee", "Review", "Competency", "Rating", "Level", "Evidence"], rows, styles:[null, null, null, "int", null, null]}]})});
    const plan = [];
    D.list.forEach(e => (e.plan || []).forEach(p => { if(String(p.need || "").trim()) plan.push([e.employee, e.label || "", p.need, p.by || "", p.done ? "Done" : "Open"]); }));
    if(plan.length) sheets.push({name:"Development plan", ws:_r360Ws({title:T + " — Development plan", sub, cols:[24, 30, 40, 12, 10],
      blocks:[{head:["Employee", "Review", "Action", "By", "Status"], rows:plan, styles:[null, null, null, "date", null]}]})});
    _r360Wb(sheets, `EJAF_Evaluations_${String(getPeriod()).replace(/[^A-Za-z0-9]+/g, "_").slice(0, 40)}.xlsx`);
    toast("Excel exported ✓");
  }catch(e){ console.error(e); toast("Excel export failed: " + ((e && e.message) || e)); }
};

Object.assign(window, {EV_KPIS, EV_BANDS, EV_STATUS, EV_KINDS, evTemplate, evKpis, evKpisFor, evScore, evBandOf, evTotalOf, evPeople, evCanUseHR, evPillLabel,
  evPeriodData, evHRView, evProfileCard, evDashActs, evForEmployee, evPeriodDone, evPdfBlock, evSheetRows, EV_SHEET_HEAD,
  renderEvalPanel, subscribeEvaluations, evDefaultRange, evLabel, evCanEdit, evCanView, evDone, evCanDelete});
// v324: one save at a time (see oneSaveWrap in 01-core.js)
oneSaveWrap(["evSelfSave"]);
oneSaveWrap(["evTplSave"]);
oneSaveWrap(["evSubmit"]);
oneSaveWrap(["evCreate"]);
