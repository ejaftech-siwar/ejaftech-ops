// ═════════════════════════════════════════════════════════════════
//  44-exports-gen.js — v312
//  The Excel and PDF generators: Period/Filtered Excel and PDF, Dashboard
//  PDF, Project, Progress, PM, Incident, FM-200, System and Handover reports.
//  Moved out of 12-exports.js unchanged. They run only when a button asks
//  for a file, so this part loads on first use and in the background after
//  startup (APP_PARTS in 01-core.js); until then each entry point is a
//  stand-in that loads this file and then runs the real generator.
//  The screens that hold these buttons stay in 12-exports.js.
// ═════════════════════════════════════════════════════════════════


// v282: overtime money on a "Charged to" sheet \u2014 two columns after the last
// (OT Cost, Currency), for people who can open Finance and only where a rate
// is set. One total when every line is in one currency; otherwise a total
// line per currency below it. USD and IQD are never added together.
function _chargeCostCols(ws, chg, o){
  if(!chargeCostOn(chg)) return;
  const E = XLSX.utils, c0 = o.col, cc = E.encode_col(c0), cu = E.encode_col(c0 + 1);
  const fmt = c => c === "USD" ? "#,##0.00" : "#,##0";
  const put = (addr, v, st, z) => { o.setCell(ws, addr, v, st); if(z && ws[addr] && typeof ws[addr].v === "number") ws[addr].z = z; };
  put(`${cc}2`, "OT Cost", o.headerStyle); put(`${cu}2`, "Currency", o.headerStyle);
  chg.forEach((g, i) => {
    const r = 3 + i, alt = i % 2 === 1, has = g.otCost > 0;
    put(`${cc}${r}`, has ? Math.round(g.otCost * 100) / 100 : 0, o.numStyle(alt), fmt(g.cur));
    put(`${cu}${r}`, has ? g.cur : "", o.cellStyle(alt));
  });
  const byCur = chargeMoneyByCur(chg), curs = Object.keys(byCur).sort();
  const tr0 = 3 + chg.length;
  let last = tr0;
  if(curs.length === 1){
    put(`${cc}${tr0}`, Math.round(byCur[curs[0]] * 100) / 100, o.totalRowStyle, fmt(curs[0]));
    put(`${cu}${tr0}`, curs[0], o.totalRowStyle);
  }else{
    put(`${cc}${tr0}`, "", o.totalRowStyle); put(`${cu}${tr0}`, "", o.totalRowStyle);
    curs.forEach(c => {
      last++;
      put(`A${last}`, `OT cost total (${c})`, o.totalRowStyle);
      put(`${cc}${last}`, Math.round(byCur[c] * 100) / 100, o.totalRowStyle, fmt(c));
      put(`${cu}${last}`, c, o.totalRowStyle);
    });
  }
  ws["!ref"] = `A1:${cu}${last}`;
  (ws["!merges"] || []).forEach(m => { if(m.s.r === 0 && m.e.r === 0) m.e.c = c0 + 1; });
  ws["!cols"] = (ws["!cols"] || []).concat([{wch:14}, {wch:10}]);
}
window._chargeCostCols = _chargeCostCols;

// v342: an entry shared between projects, as one part per project (its share of
// the hours), so a breakdown never lists "A, B" as if it were a project.
function _projParts(r){ const l = projectList(r); return l.length > 1 ? l.map(p => projectPart(r, p)) : [r]; }
// v347: the departments of a period report: those of the list, then a deleted one
// by its old name, then the hours that carry none. Only the list's own were
// counted, so the breakdown did not add up to the total printed above it.
const _NO_DEPT = "No dept.";
function _deptKey(r){ return (state.departments || []).some(d => d.name === r.dept) ? r.dept : (String(r.dept || "").trim() || _NO_DEPT); }
function _deptSums(daily, ot){
  const by = new Map((state.departments || []).map(d => [d.name, {hours:0, count:0, otHours:0}]));
  const at = k => { if(!by.has(k)) by.set(k, {hours:0, count:0, otHours:0}); return by.get(k); };
  [...new Set([...daily, ...ot].map(_deptKey))].sort((a, b) => (a === _NO_DEPT) - (b === _NO_DEPT) || a.localeCompare(b)).forEach(at);
  daily.forEach(r => { const x = at(_deptKey(r)); x.hours += Number(r.duration || 0); x.count++; });
  ot.forEach(r => { at(_deptKey(r)).otHours += Number(r.hours || 0); });
  return [...by].map(([name, v]) => ({name, ...v}));
}

async function exportFilteredExcel(){
  if(!await needLib("XLSX","Excel export")) return;
  if(typeof XLSX === 'undefined') return toast('Excel library not loaded');
  try{
    const f = state.reportFilter;
    const inRange = (r) => !r.date ? false : (!(f.from && r.date < f.from) && !(f.to && r.date > f.to));
    const leaveInRange = (l) => !l.from ? false : (!(f.from && l.from < f.from) && !(f.to && l.from > f.to));
    const projF = f.project || "";
    // v287: the roster plus everyone with entries in the range
    // v342: for one project, its share of a shared entry
    const _dR = apprFilter(rowsInRange(state.daily, f.from, f.to)).filter(r=>_reportRowOK(r) && (!projF || hasProject(r,projF))).map(r=>projectPart(r,projF));
    const _oR = rowsInRange(state.overtime, f.from, f.to).filter(r=>_reportRowOK(r) && (!projF || hasProject(r,projF))).map(r=>projectPart(r,projF));
    const _tR = state.travel.filter(r=>inRange(r) && _reportRowOK(r) && (!projF || hasProject(r,projF))).map(r=>projectPart(r,projF)).map(r=>deptPart(r,state.globalTaskDeptFilter)).filter(Boolean);   // v347: and its share of a trip shared between departments
    const _lR = state.leaves.filter(r=>leaveInRange(r) && _reportRowOK(r));
    let allowedEmps = isEmployee() ? [state.profile.employeeName] : _rosterFor(f.from, [_dR, _oR, _tR, _lR]);
    const _selX = state.globalEmployeeFilter || [];
    if(_selX.length>0 && !isEmployee()) allowedEmps = allowedEmps.filter(x=>_selX.includes(x));
    allowedEmps = _identityAllowed(allowedEmps);
    const _aS = new Set(allowedEmps);
    const dr = _dR.filter(r=>_aS.has(r.employee));
    const or = _oR.filter(r=>_aS.has(r.employee));
    const tr = _tR.filter(r=>_aS.has(r.employee));
    const lv = _lR.filter(r=>_aS.has(r.employee));
    if(!dr.length && !or.length && !tr.length && !lv.length) return toast("Nothing to report for this period and these filters");   // v342
    const refNo = await generateRefNo('EXCEL_PERIOD', {period:`${f.from||"Start"} → ${f.to||"Today"}${projF?" · Project: "+projF:""}`});

    const wb = XLSX.utils.book_new();
    const periodStr = `${f.from || 'start'}_to_${f.to || 'end'}`;

    // ═══════ Unified Color Palette ═══════
    const COLORS = {
      navy:"1B3A6B", navyLight:"2E5FA3", gold:"C9A84C",
      green:"2E7D32", orange:"E65100", purple:"6A1B9A", red:"C62828",
      bgAlt:"F5F8FC", lineGray:"D6E4F0", white:"FFFFFF", textDark:"1A1A2E"
    };

    const titleStyle = {
      font:{bold:true,sz:18,color:{rgb:COLORS.gold},name:"Calibri"},
      fill:{fgColor:{rgb:COLORS.navy}},
      alignment:{horizontal:"center",vertical:"center"},
      border:{top:{style:"medium",color:{rgb:COLORS.gold}},bottom:{style:"medium",color:{rgb:COLORS.gold}}}
    };
    const headerStyle = {
      font:{bold:true,sz:11,color:{rgb:COLORS.white},name:"Calibri"},
      fill:{fgColor:{rgb:COLORS.navy}},
      alignment:{horizontal:"center",vertical:"center"},
      border:{top:{style:"thin",color:{rgb:COLORS.navy}},bottom:{style:"thin",color:{rgb:COLORS.gold}},left:{style:"thin",color:{rgb:COLORS.navy}},right:{style:"thin",color:{rgb:COLORS.navy}}}
    };
    const cellStyle = (alt=false) => ({
      font:{sz:10,color:{rgb:COLORS.textDark}},
      fill:{fgColor:{rgb: alt ? COLORS.bgAlt : COLORS.white}},
      alignment:{vertical:"center"},
      border:{top:{style:"thin",color:{rgb:COLORS.lineGray}},bottom:{style:"thin",color:{rgb:COLORS.lineGray}},left:{style:"thin",color:{rgb:COLORS.lineGray}},right:{style:"thin",color:{rgb:COLORS.lineGray}}}
    });
    const numStyle = (alt=false, color=COLORS.textDark) => ({
      ...cellStyle(alt),
      font:{sz:10,bold:true,color:{rgb:color}},
      alignment:{horizontal:"right",vertical:"center"}
    });
    const empNameStyle = (alt=false) => ({
      ...cellStyle(alt),
      font:{bold:true,sz:10,color:{rgb:COLORS.navy}}
    });
    const totalRowStyle = {
      font:{bold:true,sz:11,color:{rgb:COLORS.navy}},
      fill:{fgColor:{rgb:COLORS.gold}},
      alignment:{vertical:"center",horizontal:"center"},
      border:{top:{style:"medium",color:{rgb:COLORS.navy}},bottom:{style:"medium",color:{rgb:COLORS.navy}},left:{style:"thin",color:{rgb:COLORS.gold}},right:{style:"thin",color:{rgb:COLORS.gold}}}
    };

    const setCell = (ws, addr, val, style) => { ws[addr] = {v:val, t: typeof val === 'number' ? 'n' : 's'}; if(style) ws[addr].s = style; };
    const setMerge = (ws, range) => { if(!ws['!merges']) ws['!merges']=[]; ws['!merges'].push(range); };

    // ═══════ SUMMARY SHEET ═══════
    const ws1 = {};
    setCell(ws1,'A1',`EJAF Technology — Girêk  |  Ref: ${refNo}`,titleStyle);
    setMerge(ws1,{s:{r:0,c:0},e:{r:0,c:7}});
    setCell(ws1,'A2',`Period: ${f.from||'start'} → ${f.to||'end'}  |  Generated: ${new Date().toLocaleString('en-GB')} · By: ${state.profile.name||state.profile.email}`,{font:{italic:true,sz:10,color:{rgb:"6B7B8F"}},alignment:{horizontal:"center"}});
    setMerge(ws1,{s:{r:1,c:0},e:{r:1,c:7}});

    // KPI row
    setCell(ws1,'A4','EXECUTIVE SUMMARY',{...headerStyle,fill:{fgColor:{rgb:COLORS.navyLight}}});
    setMerge(ws1,{s:{r:3,c:0},e:{r:3,c:7}});
    setCell(ws1,'A5','Total Hours',headerStyle);
    setCell(ws1,'B5','Overtime',headerStyle);
    setCell(ws1,'C5','Travel Days',headerStyle);
    setCell(ws1,'D5','Per Diem (IQD)',headerStyle);
    setCell(ws1,'E5','Leave Days',headerStyle);
    setCell(ws1,'F5','Sessions',headerStyle);
    setCell(ws1,'G5','OT Entries',headerStyle);
    setCell(ws1,'H5','Trips',headerStyle);
    setCell(ws1,'I5','Per Diem Received',headerStyle);
    setCell(ws1,'J5','Per Diem Not Received',headerStyle);
    const totH = dr.reduce((s,r)=>s+Number(r.duration||0),0);
    const totOT = or.reduce((s,r)=>s+Number(r.hours||0),0);
    const totTr = tr.reduce((s,r)=>s+Number(r.days||0),0);
    const totPD = tr.reduce((s,r)=>s+Number(r.perDiem||0),0);
    const _pdAll = perDiemBreakdown(tr);                 // every employee in the export
    const totPDR = _pdAll.received, totPDP = _pdAll.pending;
    const totLv = lv.reduce((s,r)=>s+_leaveDaysOf(r),0);   // v347: also an older leave saved without its days
    setCell(ws1,'A6',fmtHM(totH),numStyle(false,COLORS.navyLight));
    setCell(ws1,'B6',fmtHM(totOT),numStyle(false,COLORS.orange));
    setCell(ws1,'C6',totTr,numStyle(false,COLORS.green));
    setCell(ws1,'D6',totPD,numStyle(false,COLORS.purple));
    setCell(ws1,'E6',daysNum(totLv),numStyle(false,COLORS.red));
    setCell(ws1,'F6',dr.length,numStyle(false));
    setCell(ws1,'G6',or.length,numStyle(false));
    setCell(ws1,'H6',tr.length,numStyle(false));
    setCell(ws1,'I6',totPDR,numStyle(false,COLORS.green));
    setCell(ws1,'J6',totPDP,numStyle(false,COLORS.red));

    // Department totals
    setCell(ws1,'A8','DEPARTMENT TOTALS',{...headerStyle,fill:{fgColor:{rgb:COLORS.purple}}});
    setMerge(ws1,{s:{r:7,c:0},e:{r:7,c:3}});
    setCell(ws1,'A9','Department',headerStyle);
    setCell(ws1,'B9','Hours',headerStyle);
    setCell(ws1,'C9','Entries',headerStyle);
    setCell(ws1,'D9','OT Hours',headerStyle);
    const deptSums = _deptSums(dr, or);   // v347
    deptSums.forEach((d,idx)=>{
      const row = 10+idx;
      const alt = idx%2===1;
      const dh = d.hours, dc = d.count, oh = d.otHours;
      setCell(ws1,`A${row}`,d.name,{...empNameStyle(alt),font:{bold:true,sz:11,color:{rgb:deptColor(d.name).replace('#','')}}});
      setCell(ws1,`B${row}`,fmtHM(dh),numStyle(alt));
      setCell(ws1,`C${row}`,dc,numStyle(alt));
      setCell(ws1,`D${row}`,fmtHM(oh),numStyle(alt,COLORS.orange));
    });

    // Employee totals
    const empRowStart = 11 + deptSums.length;
    setCell(ws1,`A${empRowStart}`,'EMPLOYEE TOTALS',{...headerStyle,fill:{fgColor:{rgb:COLORS.green}}});
    setMerge(ws1,{s:{r:empRowStart-1,c:0},e:{r:empRowStart-1,c:8}});
    const empHeadRow = empRowStart + 1;
    setCell(ws1,`A${empHeadRow}`,'Employee',headerStyle);
    setCell(ws1,`B${empHeadRow}`,'Hours',headerStyle);
    setCell(ws1,`C${empHeadRow}`,'Sessions',headerStyle);
    setCell(ws1,`D${empHeadRow}`,'OT',headerStyle);
    setCell(ws1,`E${empHeadRow}`,'Travel',headerStyle);
    setCell(ws1,`F${empHeadRow}`,'Per Diem',headerStyle);
    setCell(ws1,`G${empHeadRow}`,'Received',headerStyle);
    setCell(ws1,`H${empHeadRow}`,'Not Received',headerStyle);
    setCell(ws1,`I${empHeadRow}`,'Leaves',headerStyle);
    allowedEmps.forEach((e,idx)=>{
      const row = empHeadRow + 1 + idx;
      const alt = idx%2===1;
      const eh = dr.filter(r=>r.employee===e).reduce((s,r)=>s+Number(r.duration||0),0);
      const es = dr.filter(r=>r.employee===e).length;
      const eo = or.filter(r=>r.employee===e).reduce((s,r)=>s+Number(r.hours||0),0);
      const td = tr.filter(r=>r.employee===e).reduce((s,r)=>s+Number(r.days||0),0);
      const pd = tr.filter(r=>r.employee===e).reduce((s,r)=>s+Number(r.perDiem||0),0);
      const pdB = perDiemBreakdown(tr.filter(r=>r.employee===e));
      const lvd = lv.filter(r=>r.employee===e).reduce((s,r)=>s+_leaveDaysOf(r),0);
      setCell(ws1,`A${row}`,e,empNameStyle(alt));
      setCell(ws1,`B${row}`,fmtHM(eh),numStyle(alt,COLORS.navyLight));
      setCell(ws1,`C${row}`,es,numStyle(alt));
      setCell(ws1,`D${row}`,fmtHM(eo),numStyle(alt,COLORS.orange));
      setCell(ws1,`E${row}`,td,numStyle(alt,COLORS.green));
      setCell(ws1,`F${row}`,pd,numStyle(alt,COLORS.purple));
      setCell(ws1,`G${row}`,pdB.received,numStyle(alt,COLORS.green));
      setCell(ws1,`H${row}`,pdB.pending,numStyle(alt,COLORS.red));
      setCell(ws1,`I${row}`,daysNum(lvd),numStyle(alt,COLORS.red));
    });
    const grandRow = empHeadRow + 1 + allowedEmps.length;
    setCell(ws1,`A${grandRow}`,'GRAND TOTAL',totalRowStyle);
    setCell(ws1,`B${grandRow}`,fmtHM(totH),totalRowStyle);
    setCell(ws1,`C${grandRow}`,dr.length,totalRowStyle);
    setCell(ws1,`D${grandRow}`,fmtHM(totOT),totalRowStyle);
    setCell(ws1,`E${grandRow}`,totTr,totalRowStyle);
    setCell(ws1,`F${grandRow}`,totPD,totalRowStyle);
    setCell(ws1,`G${grandRow}`,totPDR,totalRowStyle);
    setCell(ws1,`H${grandRow}`,totPDP,totalRowStyle);
    setCell(ws1,`I${grandRow}`,daysNum(totLv),totalRowStyle);

    ws1['!ref'] = `A1:J${grandRow}`;
    ws1['!cols'] = [{wch:24},{wch:14},{wch:12},{wch:14},{wch:12},{wch:14},{wch:14},{wch:16},{wch:18},{wch:20}];
    ws1['!rows'] = [{hpt:28},{hpt:18},{hpt:8},{hpt:22},{hpt:20},{hpt:22}];
    XLSX.utils.book_append_sheet(wb, ws1, 'Summary');

    // ═══════ DETAIL SHEETS WITH STYLE ═══════
    const buildDetail = (title, headers, data, accentColor) => {
      const ws = {};
      const accent = accentColor.replace('#','');
      setCell(ws,'A1',title.toUpperCase(),{...titleStyle, fill:{fgColor:{rgb:accent}}});
      setMerge(ws,{s:{r:0,c:0},e:{r:0,c:headers.length-1}});
      headers.forEach((h,i)=>{
        const col = String.fromCharCode(65+i);
        setCell(ws,`${col}2`,h,headerStyle);
      });
      data.forEach((row,idx)=>{
        const alt = idx%2===1;
        const rowNum = 3+idx;
        row.forEach((val,colIdx)=>{
          const col = String.fromCharCode(65+colIdx);
          if(colIdx===0) setCell(ws,`${col}${rowNum}`,val,empNameStyle(alt));
          else if(typeof val === 'number') setCell(ws,`${col}${rowNum}`,val,numStyle(alt));
          else setCell(ws,`${col}${rowNum}`,val,cellStyle(alt));
        });
      });
      ws['!ref'] = `A1:${String.fromCharCode(64+headers.length)}${2+data.length}`;
      ws['!rows'] = [{hpt:26},{hpt:20}];
      ws['!girek'] = {head:1, last:1+data.length};   // v282: header row 2 frozen + filtered
      return ws;
    };

    const dailyData = dr.map(r=>[employeePlainBadge(r.employee||'', r.date),r.date||'',r.project||'',r.projectCode||'',r.dept||'',r.location||'',fmtHM(r.duration),r.notes||'']);
    const wsD = buildDetail('Daily Log', ['Employee','Date','Project','Project Code','Department','Location','Hours','Notes'], dailyData, COLORS.navyLight);
    wsD['!cols']=[{wch:26},{wch:12},{wch:26},{wch:20},{wch:16},{wch:14},{wch:10},{wch:30}];
    XLSX.utils.book_append_sheet(wb, wsD, 'Daily');

    const otData = or.map(r=>[employeePlainBadge(r.employee||'', r.date),r.date||'',r.start||'',r.end||'',fmtHM(r.hours),r.project||'',recCodeText(r),r.dept||'',r.location||'',r.notes||'']);
    const wsO = buildDetail('Overtime Log', ['Employee','Date','Start','End','OT Hours','Project','Project Code','Department','Location','Notes'], otData, COLORS.orange);
    wsO['!cols']=[{wch:26},{wch:12},{wch:8},{wch:8},{wch:12},{wch:26},{wch:20},{wch:16},{wch:16},{wch:30}];
    XLSX.utils.book_append_sheet(wb, wsO, 'Overtime');

    const trData = tr.map(r=>[employeePlainBadge(r.employee||'', r.date),r.date||'',trEnd(r),r.days||0,r.project||'',recCodeText(r),r.location||'',r.perDiem||0,(r.perDiemStatus||'received')==='received'?'Received':'Not Received',r.notes||'']);
    const wsT = buildDetail('Travel Log', ['Employee','From','To','Days','Project','Project Code','Location','Per Diem','Per Diem Status','Notes'], trData, COLORS.green);
    wsT['!cols']=[{wch:26},{wch:12},{wch:12},{wch:8},{wch:26},{wch:20},{wch:16},{wch:14},{wch:16},{wch:30}];
    XLSX.utils.book_append_sheet(wb, wsT, 'Travel');

    const lvData = lv.map(r=>{
      const lt = (typeof leaveTypeInfo==='function') ? leaveTypeInfo(r.type) : {label:r.type||''};
      return [employeePlainBadge(r.employee||'', r.from), lt.label||r.type||'', r.from||'', r.to||'', (typeof computeLeaveAmount==='function' ? daysNum(computeLeaveAmount(r).days) : (r.days||0)), r.notes||''];
    });
    const wsL = buildDetail('Leaves Log', ['Employee','Type','From','To','Days','Notes'], lvData, COLORS.red);
    wsL['!cols']=[{wch:26},{wch:18},{wch:12},{wch:12},{wch:8},{wch:30}];
    XLSX.utils.book_append_sheet(wb, wsL, 'Leaves');

    // ── Project breakdown sheet ────────────────────────────────────────
    // Grouped from the entries, so work booked to a project that was later
    // renamed still appears rather than dropping out of the totals.
    const _pm={};
    dr.flatMap(_projParts).forEach(r=>{ const k=String(r.project||'').trim()||'— Unassigned';
      if(!_pm[k]) _pm[k]={h:0,n:0,ot:0,emps:new Set()};
      _pm[k].h+=Number(r.duration||0); _pm[k].n++; _pm[k].emps.add(r.employee); });
    or.flatMap(_projParts).forEach(r=>{ const k=String(r.project||'').trim()||'— Unassigned';
      if(!_pm[k]) _pm[k]={h:0,n:0,ot:0,emps:new Set()};
      _pm[k].ot+=Number(r.hours||0); });
    const _pk=Object.keys(_pm).sort((a,b)=>{
      if(a.startsWith('—')) return 1; if(b.startsWith('—')) return -1;
      return _pm[b].h-_pm[a].h; });
    const _pTot=_pk.reduce((s,k)=>s+_pm[k].h,0);
    const projData=_pk.map(k=>[k,_pm[k].n,_pm[k].emps.size,fmtHM(_pm[k].h),
      _pm[k].ot?fmtHM(_pm[k].ot):'—',
      (_pTot>0?(_pm[k].h/_pTot*100).toFixed(1):'0.0')+'%']);
    projData.push(['TOTAL', dr.length, '', fmtHM(_pTot), fmtHM(totOT), '100%']);
    const wsP = buildDetail('Project Breakdown',
      ['Project','Sessions','People','Hours','Overtime','Share'], projData, COLORS.navyLight);
    wsP['!cols']=[{wch:30},{wch:11},{wch:9},{wch:12},{wch:12},{wch:10}];
    XLSX.utils.book_append_sheet(wb, wsP, 'By Project');

    // ── Project-code breakdown sheet ───────────────────────────────────
    const _cm={};
    dr.forEach(r=>{ const k=String(r.projectCode||'').trim()||'— No code';
      if(!_cm[k]) _cm[k]={h:0,n:0,projects:new Set(),w:{}};
      _cm[k].h+=Number(r.duration||0); _cm[k].n++;
      if(r.project) _cm[k].projects.add(r.project);
      const _wk=[r.taskCategory,r.taskSubcategory].filter(Boolean).join(' \u203a ')||r.workType||'';   // v321: what was done
      if(_wk) _cm[k].w[_wk]=(_cm[k].w[_wk]||0)+1; });
    const _ck=Object.keys(_cm).sort((a,b)=>{
      if(a.startsWith('—')) return 1; if(b.startsWith('—')) return -1;
      return _cm[b].h-_cm[a].h; });
    const _cTot=_ck.reduce((s,k)=>s+_cm[k].h,0);
    const codeData=_ck.map(k=>[k, Array.from(_cm[k].projects).sort().join(' · ')||'—',
      _cm[k].n, fmtHM(_cm[k].h),
      (_cTot>0?(_cm[k].h/_cTot*100).toFixed(1):'0.0')+'%',
      Object.entries(_cm[k].w).sort((x,y)=>y[1]-x[1]).slice(0,4).map(([t,n])=>t+(n>1?' \u00d7'+n:'')).join('; ')||'—']);
    codeData.push(['TOTAL','', dr.length, fmtHM(_cTot), '100%', '']);
    const wsC = buildDetail('Project Code Breakdown',
      ['Code','Projects','Sessions','Hours','Share','Work done'], codeData, COLORS.orange);
    wsC['!cols']=[{wch:24},{wch:34},{wch:11},{wch:12},{wch:10},{wch:46}];
    XLSX.utils.book_append_sheet(wb, wsC, 'By Code');

    // v281: overtime and per diem charged to project \u203a code \u203a employee
    const _chg = codeColWanted([...or, ...tr]) ? chargeRows(or, tr, {byEmp:true, project:projF}) : [];
    if(_chg.length){
      const chgData = _chg.map(g=>[g.project||'\u2014', g.code||'(no code)', employeePlainBadge(g.employee||''), fmtHM(g.otHours),
        Math.round(g.otHours*100)/100, daysNum(g.trDays), Math.round(g.perDiem)]);
      const sH=_chg.reduce((a,g)=>a+g.otHours,0), sD=_chg.reduce((a,g)=>a+g.trDays,0), sP=_chg.reduce((a,g)=>a+g.perDiem,0);
      const wsG = buildDetail('Charged to \u2014 Project \u203a Code',
        ['Project','Project Code','Employee','Overtime','OT Hours (decimal)','Travel Days','Per Diem (IQD)'], chgData, COLORS.orange);
      const tr0 = 3 + chgData.length;
      ['TOTAL','','',fmtHM(sH),Math.round(sH*100)/100,daysNum(sD),Math.round(sP)].forEach((v,i)=>
        setCell(wsG, `${String.fromCharCode(65+i)}${tr0}`, v, totalRowStyle));
      for(let r=3;r<=tr0;r++){ ['E','G'].forEach(c=>{ const a=c+r; if(wsG[a] && typeof wsG[a].v==='number') wsG[a].z = c==='G' ? '#,##0' : '0.00'; }); }
      wsG['!ref'] = `A1:G${tr0}`;
      wsG['!cols']=[{wch:26},{wch:22},{wch:26},{wch:11},{wch:12},{wch:11},{wch:16}];
      _chargeCostCols(wsG, _chg, {col:7, setCell, headerStyle, numStyle, cellStyle, totalRowStyle});
      XLSX.utils.book_append_sheet(wb, wsG, 'Charged to');
    }

    xlSave(wb, `Period_Report_${periodStr}.xlsx`);
    toast('Filtered Excel exported ✓');
  }catch(e){
    console.error(e);
    toast('Export failed: '+e.message);
  }
}
window.exportFilteredExcel = exportFilteredExcel;

// ═══════════════════════════════════════════════════════════════════════
//  EXPORT FILTERED PDF — Unified Style for the Reports Tab
// ═══════════════════════════════════════════════════════════════════════
async function exportFilteredPDF(){
  try{
    const f = state.reportFilter;
    const inRange = (r) => !r.date ? false : (!(f.from && r.date < f.from) && !(f.to && r.date > f.to));
    const leaveInRange = (l) => !l.from ? false : (!(f.from && l.from < f.from) && !(f.to && l.from > f.to));
    const projF = f.project || "";
    // v287: the roster plus everyone with entries in the range
    // v342: for one project, its share of a shared entry
    const _dR = apprFilter(rowsInRange(state.daily, f.from, f.to)).filter(r=>_reportRowOK(r) && (!projF || hasProject(r,projF))).map(r=>projectPart(r,projF));
    const _oR = rowsInRange(state.overtime, f.from, f.to).filter(r=>_reportRowOK(r) && (!projF || hasProject(r,projF))).map(r=>projectPart(r,projF));
    const _tR = state.travel.filter(r=>inRange(r) && _reportRowOK(r) && (!projF || hasProject(r,projF))).map(r=>projectPart(r,projF)).map(r=>deptPart(r,state.globalTaskDeptFilter)).filter(Boolean);   // v347: and its share of a trip shared between departments
    const _lR = state.leaves.filter(r=>leaveInRange(r) && _reportRowOK(r));
    let allowedEmps = isEmployee() ? [state.profile.employeeName] : _rosterFor(f.from, [_dR, _oR, _tR, _lR]);
    const _selX = state.globalEmployeeFilter || [];
    if(_selX.length>0 && !isEmployee()) allowedEmps = allowedEmps.filter(x=>_selX.includes(x));
    allowedEmps = _identityAllowed(allowedEmps);
    const _aS = new Set(allowedEmps);
    const dr = _dR.filter(r=>_aS.has(r.employee));
    const or = _oR.filter(r=>_aS.has(r.employee));
    const tr = _tR.filter(r=>_aS.has(r.employee));
    const lv = _lR.filter(r=>_aS.has(r.employee));
    if(!dr.length && !or.length && !tr.length && !lv.length) return toast("Nothing to report for this period and these filters");   // v342

    const totH = dr.reduce((s,r)=>s+Number(r.duration||0),0);
    const totOT = or.reduce((s,r)=>s+Number(r.hours||0),0);
    const totTr = tr.reduce((s,r)=>s+Number(r.days||0),0);
    const totPD = tr.reduce((s,r)=>s+Number(r.perDiem||0),0);
    const _pdAll = perDiemBreakdown(tr);                 // every employee in the export
    const totPDR = _pdAll.received, totPDP = _pdAll.pending;
    const totLv = lv.reduce((s,r)=>s+_leaveDaysOf(r),0);   // v347: also an older leave saved without its days
    const todayStr = new Date().toLocaleDateString("en-GB",{day:"2-digit",month:"short",year:"numeric"});

    // Department breakdown
    const deptStats = _deptSums(dr, or);   // v347

    // Employee summary
    const empStats = allowedEmps.map(emp=>{
      const eDaily = dr.filter(r=>r.employee===emp);
      const eOT = or.filter(r=>r.employee===emp);
      const eTr = tr.filter(r=>r.employee===emp);
      const eLv = lv.filter(r=>r.employee===emp);
      return {
        emp,
        hours: eDaily.reduce((s,r)=>s+Number(r.duration||0),0),
        sessions: eDaily.length,
        ot: eOT.reduce((s,r)=>s+Number(r.hours||0),0),
        travelDays: eTr.reduce((s,r)=>s+Number(r.days||0),0),
        perDiem: eTr.reduce((s,r)=>s+Number(r.perDiem||0),0),
      // Received and outstanding, from the same definition every report uses.
      pdReceived: perDiemBreakdown(eTr).received,
      pdPending:  perDiemBreakdown(eTr).pending,
        leaveDays: eLv.reduce((sum, r) => {
        if(r.days !== undefined && r.days !== null && !isNaN(Number(r.days))) return sum + Number(r.days);
        if(r.hours !== undefined && r.hours !== null && !isNaN(Number(r.hours))) return sum + (Number(r.hours) / WORK_HOURS_PER_DAY);
        return sum + computeLeaveAmount(r).days;
      }, 0),
        byDept: eDaily.reduce((acc,r)=>{const k=_deptKey(r);acc[k]=(acc[k]||0)+Number(r.duration||0);return acc;},{}),
      };
    });


    // ── Project breakdown ───────────────────────────────────────────────
    // Grouped from the entries themselves rather than the project register, so
    // work booked to a project that was later renamed or removed still appears
    // instead of vanishing from the totals.
    const projMap={};
    const addTo=(map,key,h,ot,n)=>{ const k=String(key||"").trim()||"\u2014 Unassigned";
      if(!map[k]) map[k]={hours:0,ot:0,count:0,emps:new Set()};
      map[k].hours+=h; map[k].ot+=ot; map[k].count+=n; return map[k]; };
    dr.flatMap(_projParts).forEach(r=>{ addTo(projMap, r.project, Number(r.duration||0), 0, 1).emps.add(r.employee); });   // v342: a shared entry by its shares
    or.flatMap(_projParts).forEach(r=>{ addTo(projMap, r.project, 0, Number(r.hours||0), 0); });
    const projStats=Object.keys(projMap).sort((a,b)=>{
      if(a.startsWith("\u2014")) return 1; if(b.startsWith("\u2014")) return -1;
      return projMap[b].hours-projMap[a].hours;
    }).map(k=>({name:k, ...projMap[k], emps:projMap[k].emps.size}));
    const projTotal=projStats.reduce((s,p)=>s+p.hours,0);

    // ── Project-code breakdown ──────────────────────────────────────────
    // Codes are recorded on each daily entry (e.g. AC-001, Preventive
    // Maintenance), which is what finance codes the work against.
    const codeMap={};
    dr.forEach(r=>{ const k=String(r.projectCode||"").trim()||"\u2014 No code";
      if(!codeMap[k]) codeMap[k]={hours:0,count:0,projects:new Set(),w:{}};
      codeMap[k].hours+=Number(r.duration||0); codeMap[k].count++;
      if(r.project) codeMap[k].projects.add(r.project);
      const _wk=[r.taskCategory,r.taskSubcategory].filter(Boolean).join(" \u203a ")||r.workType||"";   // v321: what was done
      if(_wk) codeMap[k].w[_wk]=(codeMap[k].w[_wk]||0)+1; });
    const codeStats=Object.keys(codeMap).sort((a,b)=>{
      if(a.startsWith("\u2014")) return 1; if(b.startsWith("\u2014")) return -1;
      return codeMap[b].hours-codeMap[a].hours;
    }).map(k=>({code:k, hours:codeMap[k].hours, count:codeMap[k].count,
                projects:Array.from(codeMap[k].projects).sort(),
                work:Object.entries(codeMap[k].w).sort((x,y)=>y[1]-x[1]).slice(0,4).map(([t,n])=>t+(n>1?" \u00d7"+n:""))}));
    const codeTotal=codeStats.reduce((s,x)=>s+x.hours,0);

    const PC=["#03308B","#C9A84C","#2E7D32","#E65100","#6A1B9A","#00897B","#3949AB","#D81B60","#5D4037"];

    const kpiCards = `<div class="kpi-grid">
      <div class="kpi" style="border-left-color:#2E5FA3"><div class="kpi-label">Total Hours</div><div class="kpi-val" style="color:#2E5FA3">${fmtHM(totH)}</div><div class="kpi-sub">${dr.length} sessions</div></div>
      <div class="kpi" style="border-left-color:#E65100"><div class="kpi-label">Overtime</div><div class="kpi-val" style="color:#E65100">${fmtHM(totOT)}</div><div class="kpi-sub">${or.length} entries</div></div>
      <div class="kpi" style="border-left-color:#2E7D32"><div class="kpi-label">Travel Days</div><div class="kpi-val" style="color:#2E7D32">${fmtDays(totTr)}</div><div class="kpi-sub">${tr.length} trips</div></div>
      <div class="kpi" style="border-left-color:#6A1B9A"><div class="kpi-label">Per Diem</div><div class="kpi-val" style="color:#6A1B9A">${fmtMoney(totPD)}</div><div class="kpi-sub">IQD total \u00b7 \u2713 ${fmtMoney(totPDR)} received \u00b7 \u23F3 ${fmtMoney(totPDP)} not received</div></div>
      <div class="kpi" style="border-left-color:#C62828"><div class="kpi-label">Leave Days</div><div class="kpi-val" style="color:#C62828">${fmtDays(totLv)}</div><div class="kpi-sub">${lv.length} entries</div></div>
    </div>`;

    // Department cards
    const deptBlocks = deptStats.map(d=>{
      const totalDept = deptStats.reduce((s,x)=>s+x.hours,0);
      const pct = totalDept>0 ? (d.hours/totalDept*100).toFixed(1) : '0.0';
      return `<div class="dept-card" style="border-left-color:${deptColor(d.name)}">
        <div class="dept-row"><span class="dept-name" style="color:${deptColor(d.name)}">${escapeHtml(d.name)}</span><span class="dept-val" style="color:${deptColor(d.name)}">${fmtHM(d.hours)}</span></div>
        <div class="dept-sub">${d.count} entries · ${fmtHM(d.otHours)} OT · ${pct}% of total</div>
        <div class="bar"><div class="bar-fill" style="background:${deptColor(d.name)};width:${pct}%"></div></div>
      </div>`;
    }).join('');

    // Employee summary table
    const deptCols = deptStats.filter(d=>d.hours || (state.departments||[]).some(x=>x.name===d.name));
    const deptHeaders = deptCols.map(d=>`<th style="border-bottom:3px solid ${deptColor(d.name)}">${escapeHtml(d.name.slice(0,10))}</th>`).join('');
    const empRows = empStats.map(r=>`<tr>
      <td><strong style="color:#1B3A6B">${escapeHtml(r.emp)}</strong></td>
      ${deptCols.map(d=>`<td style="color:${deptColor(d.name)};font-weight:700">${fmtHM(r.byDept[d.name]||0)}</td>`).join('')}
      <td><strong style="color:#1B3A6B">${fmtHM(r.hours)}</strong></td>
      <td style="color:#E65100;font-weight:600">${fmtHM(r.ot)}</td>
      <td style="color:#2E7D32;font-weight:600">${fmtDays(r.travelDays)}</td>
      <td style="color:#6A1B9A;font-weight:600">${fmtMoney(r.perDiem)}</td>
      <td style="color:#2E7D32;font-weight:600">${fmtMoney(r.pdReceived||0)}</td>
      <td style="color:${(r.pdPending||0)>0?"#C62828":"#888"};font-weight:600">${fmtMoney(r.pdPending||0)}</td>
      <td style="color:#C62828;font-weight:600">${fmtDays(r.leaveDays)}</td>
    </tr>`).join("");
    const grandRow = !isEmployee()?`<tr class="grand">
      <td>GRAND TOTAL</td>
      ${deptCols.map(d=>`<td>${fmtHM(empStats.reduce((s,e)=>s+(e.byDept[d.name]||0),0))}</td>`).join('')}
      <td>${fmtHM(totH)}</td><td>${fmtHM(totOT)}</td><td>${fmtDays(totTr)}</td><td>${fmtMoney(totPD)}</td><td>${fmtMoney(totPDR)}</td><td>${fmtMoney(totPDP)}</td><td>${fmtDays(totLv)}</td>
    </tr>`:'';

    const projBlocks = projStats.map((p,i)=>{
      const col=PC[i%PC.length];
      const pct=projTotal>0?(p.hours/projTotal*100).toFixed(1):'0.0';
      return `<div class="dept-card" style="border-left-color:${col}">
        <div class="dept-row"><span class="dept-name" style="color:${col}">${escapeHtml(p.name)}</span>
          <span class="dept-val" style="color:${col}">${fmtHM(p.hours)}</span></div>
        <div class="dept-sub">${p.count} session${p.count===1?'':'s'} · ${p.emps} employee${p.emps===1?'':'s'}${p.ot?` · ${fmtHM(p.ot)} OT`:''} · ${pct}% of hours</div>
        <div class="bar"><div class="bar-fill" style="background:${col};width:${pct}%"></div></div>
      </div>`;}).join('');

    const projRows = projStats.map(p=>`<tr>
      <td><strong style="color:#1B3A6B">${escapeHtml(p.name)}</strong></td>
      <td style="text-align:right">${p.count}</td>
      <td style="text-align:right">${p.emps}</td>
      <td style="text-align:right;font-weight:700">${fmtHM(p.hours)}</td>
      <td style="text-align:right;color:#E65100;font-weight:600">${p.ot?fmtHM(p.ot):'—'}</td>
      <td style="text-align:right;color:#6B7B8F">${projTotal>0?(p.hours/projTotal*100).toFixed(1):'0.0'}%</td>
    </tr>`).join('');

    const codeRows = codeStats.map(x=>`<tr>
      <td><strong style="color:#1B3A6B">${escapeHtml(x.code)}</strong></td>
      <td style="font-size:9px;color:#6B7B8F">${x.projects.length?x.projects.map(p=>escapeHtml(p)).join(' · '):'—'}${x.work.length?`<div style="color:#1B3A6B;margin-top:2px">Work: ${x.work.map(t=>escapeHtml(t)).join(' · ')}</div>`:''}</td>
      <td style="text-align:right">${x.count}</td>
      <td style="text-align:right;font-weight:700">${fmtHM(x.hours)}</td>
      <td style="text-align:right;color:#6B7B8F">${codeTotal>0?(x.hours/codeTotal*100).toFixed(1):'0.0'}%</td>
    </tr>`).join('');

    const rangeLabel=`${f.from||'Start'} → ${f.to||'Today'}${f.project?' · Project: '+f.project:''}`;
    const kpiCardsU=`<div class="kr">
      <div class="kc kh"><div class="kl">Total Hours</div><div class="kv">${fmtHM(totH)}</div><div class="ks">${dr.length} sessions</div></div>
      <div class="kc ko"><div class="kl">Overtime</div><div class="kv">${fmtHM(totOT)}</div><div class="ks">${or.length} entries</div></div>
      <div class="kc kg"><div class="kl">Travel Days</div><div class="kv">${fmtDays(totTr)}</div><div class="ks">${tr.length} trips</div></div>
      <div class="kc kp"><div class="kl">Per Diem</div><div class="kv">${fmtMoney(totPD)}</div><div class="ks">\u2713 ${fmtMoney(totPDR)} received \u00b7 \u23F3 ${fmtMoney(totPDP)} not received</div></div>
      <div class="kc krd"><div class="kl">Leave Days</div><div class="kv">${fmtDays(totLv)}</div><div class="ks">${lv.length} entries</div></div>
    </div>`;
    // Counted section numbers: adding a section never means renumbering by hand.
    const KS=(()=>{let n=0;return()=>String(++n).padStart(2,"0");})();
    // v281: overtime and per diem by project \u203a code (per person when several)
    const _chargeF = chargeTableHTML(or, tr, {byEmp:allowedEmps.length>1, project:projF});
    const bodyHTMLF=`
      <div class="actions no-print" style="padding:10px;background:#FFF8E1;border:1px solid #FFE082;border-radius:8px;margin-bottom:14px;text-align:center;font-size:13px;color:#7F6000">
        📄 Choose <strong>"Save as PDF"</strong> in the print dialog
        <br><br><button onclick="window.print()" style="background:#03308B;color:#C9A84C;border:none;padding:10px 24px;border-radius:8px;font-weight:700;cursor:pointer;font-size:13px">🖨️ Print / Save as PDF</button>
        <button onclick="window.close()" style="background:#888;color:white;border:none;padding:10px 20px;border-radius:8px;font-weight:700;cursor:pointer;font-size:13px;margin-left:6px">Close</button>
      </div>
      <div class="ksec"><span class="kbad">${KS()}</span><h3>Executive Summary</h3></div>
      ${kpiCardsU}
      <div class="ksec"><span class="kbad">${KS()}</span><h3>Department Performance</h3></div>
      ${deptBlocks||'<div class="empty">No departments configured</div>'}
      ${!isEmployee()?`<div class="ksec"><span class="kbad">${KS()}</span><h3>Employee Breakdown</h3></div>
      <table><thead><tr><th>Employee</th>${deptHeaders}<th>Total</th><th>OT</th><th>Travel</th><th>Per Diem</th><th>\u2713 Received</th><th>\u23F3 Not received</th><th>Leave</th></tr></thead>
      <tbody>${empRows}</tbody><tfoot>${grandRow}</tfoot></table>`:''}

      ${projStats.length?`<div class="ksec"><span class="kbad">${KS()}</span><h3>Project Breakdown</h3></div>
      <div class="grid2">${projBlocks}</div>
      <table><thead><tr><th>Project</th><th style="text-align:right">Sessions</th><th style="text-align:right">People</th>
        <th style="text-align:right">Hours</th><th style="text-align:right">Overtime</th><th style="text-align:right">Share</th></tr></thead>
      <tbody>${projRows}</tbody>
      <tfoot><tr><td>TOTAL</td><td style="text-align:right">${dr.length}</td><td style="text-align:right">—</td>
        <td style="text-align:right">${fmtHM(projTotal)}</td><td style="text-align:right">${fmtHM(totOT)}</td>
        <td style="text-align:right">100%</td></tr></tfoot></table>`:''}

      ${codeStats.length?`<div class="ksec"><span class="kbad">${KS()}</span><h3>Project Code Breakdown</h3></div>
      <p style="font-size:9.5px;color:#6B7B8F;line-height:1.7;margin:0 0 6px">
        Hours grouped by the code recorded on each entry — the reference the work is charged against.
        Entries carrying no code are listed last, so these figures still reconcile with the summary above.</p>
      <table><thead><tr><th>Code</th><th>Projects</th><th style="text-align:right">Sessions</th>
        <th style="text-align:right">Hours</th><th style="text-align:right">Share</th></tr></thead>
      <tbody>${codeRows}</tbody>
      <tfoot><tr><td>TOTAL</td><td></td><td style="text-align:right">${dr.length}</td>
        <td style="text-align:right">${fmtHM(codeTotal)}</td><td style="text-align:right">100%</td></tr></tfoot></table>`:''}
      ${_chargeF?`<div class="ksec"><span class="kbad">${KS()}</span><h3>Charged to \u2014 Project \u203a Code</h3></div>
      ${_chargeF}`:''}
      ${reportSignoffHTML()}
      <script>setTimeout(()=>window.print(),500)<\/script>`;
    await openReportPDF("PERIOD_REPORT", rangeLabel, bodyHTMLF);
    toast('PDF export ready!');
  }catch(e){
    console.error(e);
    toast('PDF export failed: '+e.message);
  }
}
window.exportFilteredPDF = exportFilteredPDF;

// ═══════════════════════════════════════════════════════════════════════
//  EXPORT: Real .xlsx (SheetJS) — in addition to existing CSV/PDF
// ═══════════════════════════════════════════════════════════════════════
async function exportExcel(){
  if(!await needLib("XLSX","Excel export")) return;
  if(typeof XLSX === 'undefined'){return toast('Excel library not loaded');}
  try{
    const period = (typeof getPeriod==='function' ? getPeriod() : 'Report');
    const periodSafe = period.replace(/[^a-z0-9]+/gi,'_');
    const todayStr = (typeof window.todayStr === 'function') ? window.todayStr() : new Date().toISOString().split('T')[0];   // v325: business day
    const refNo = await generateRefNo('EXCEL_HR', {period:rptPeriodLabel()});
    const wb = XLSX.utils.book_new();
    const s = summary();
    const tot = k => s.reduce((a,b)=>a+b[k],0);

    // Color palette matching the app
    const COLORS = {
      navy: "1B3A6B", navyLight: "2E5FA3", gold: "C9A84C", goldDark: "B58E2E",
      green: "2E7D32", greenBg: "E8F2E8",
      orange: "E65100", orangeBg: "FCEAE0",
      purple: "6A1B9A", purpleBg: "F0E8F7",
      yellow: "FFF2CC", yellowText: "7F6000",
      bgAlt: "F5F8FC", lineGray: "D6E4F0",
      white: "FFFFFF", textDark: "1A1A2E"
    };

    // Style helpers
    const titleStyle = {
      font:{bold:true,sz:18,color:{rgb:COLORS.gold},name:"Calibri"},
      fill:{fgColor:{rgb:COLORS.navy}},
      alignment:{horizontal:"center",vertical:"center"},
      border:{top:{style:"medium",color:{rgb:COLORS.gold}},bottom:{style:"medium",color:{rgb:COLORS.gold}}}
    };
    const subtitleStyle = {
      font:{italic:true,sz:10,color:{rgb:"6B7B8F"}},
      alignment:{horizontal:"center"}
    };
    const headerStyle = {
      font:{bold:true,sz:11,color:{rgb:COLORS.white},name:"Calibri"},
      fill:{fgColor:{rgb:COLORS.navy}},
      alignment:{horizontal:"center",vertical:"center"},
      border:{
        top:{style:"thin",color:{rgb:COLORS.navy}},
        bottom:{style:"thin",color:{rgb:COLORS.gold}},
        left:{style:"thin",color:{rgb:COLORS.navy}},
        right:{style:"thin",color:{rgb:COLORS.navy}}
      }
    };
    const cellStyle = (alt=false) => ({
      font:{sz:10,color:{rgb:COLORS.textDark}},
      fill:{fgColor:{rgb: alt ? COLORS.bgAlt : COLORS.white}},
      alignment:{vertical:"center"},
      border:{
        top:{style:"thin",color:{rgb:COLORS.lineGray}},
        bottom:{style:"thin",color:{rgb:COLORS.lineGray}},
        left:{style:"thin",color:{rgb:COLORS.lineGray}},
        right:{style:"thin",color:{rgb:COLORS.lineGray}}
      }
    });
    const numStyle = (alt=false) => ({
      ...cellStyle(alt),
      font:{sz:10,bold:true,color:{rgb:COLORS.textDark}},
      alignment:{horizontal:"right",vertical:"center"}
    });
    const empNameStyle = (alt=false) => ({
      ...cellStyle(alt),
      font:{bold:true,sz:10,color:{rgb:COLORS.navy}}
    });
    const deptStyle = (color, alt=false) => ({
      ...cellStyle(alt),
      font:{bold:true,sz:10,color:{rgb:color.replace('#','')}},
      alignment:{horizontal:"center",vertical:"center"}
    });
    const totalRowStyle = {
      font:{bold:true,sz:11,color:{rgb:COLORS.navy}},
      fill:{fgColor:{rgb:"BDD7EE"}},
      alignment:{vertical:"center"},
      border:{
        top:{style:"medium",color:{rgb:COLORS.navy}},
        bottom:{style:"medium",color:{rgb:COLORS.navy}}
      }
    };

    // Helper to apply style to a cell
    const setCell = (ws, addr, value, style) => {
      ws[addr] = {v: value, t: typeof value === 'number' ? 'n' : 's', s: style};
    };
    const setMerge = (ws, range) => {
      ws['!merges'] = ws['!merges'] || [];
      ws['!merges'].push(range);
    };

    // ═════════════════════════════════════════════════════
    // SHEET 1: SUMMARY (with full styling)
    // ═════════════════════════════════════════════════════
    const ws1 = {};
    const depts = hrDeptCols(s);   // v347: with a column for the hours of no department
    const numCols = 6 + depts.length; // Employee + depts + Total + OT + Travel + PerDiem + Leave
    const lastColLetter = XLSX.utils.encode_col(numCols - 1);

    // Title row (row 1)
    setCell(ws1, 'A1', `EJAF TECHNOLOGY — Girêk  |  Ref: ${refNo}`, titleStyle);
    setMerge(ws1, {s:{r:0,c:0},e:{r:0,c:numCols-1}});

    // Subtitle (row 2)
    setCell(ws1, 'A2', `Period: ${rptPeriodLabel()}  |  Ref: ${refNo}  |  Generated: ${new Date().toLocaleString('en-GB')}  |  By: ${state.profile.name||state.profile.email}`, subtitleStyle);
    setMerge(ws1, {s:{r:1,c:0},e:{r:1,c:numCols-1}});

    // Empty row 3, then headers row 4
    ws1['!rows'] = [{hpt:28},{hpt:18},{hpt:8},{hpt:22}]; // row heights

    // Headers (row 4 = index 3)
    setCell(ws1, 'A4', 'Employee', headerStyle);
    depts.forEach((d, i) => {
      const col = XLSX.utils.encode_col(1 + i);
      setCell(ws1, `${col}4`, d.name, {
        ...headerStyle,
        fill:{fgColor:{rgb: deptColor(d.name).replace('#','')}}
      });
    });
    const totalCol = XLSX.utils.encode_col(1 + depts.length);
    const otCol = XLSX.utils.encode_col(2 + depts.length);
    const trCol = XLSX.utils.encode_col(3 + depts.length);
    const pdCol = XLSX.utils.encode_col(4 + depts.length);
    const lvCol = XLSX.utils.encode_col(5 + depts.length);
    setCell(ws1, `${totalCol}4`, 'Total Hrs', headerStyle);
    setCell(ws1, `${otCol}4`, 'OT Hrs', headerStyle);
    setCell(ws1, `${trCol}4`, 'Travel Days', headerStyle);
    setCell(ws1, `${pdCol}4`, 'Per Diem (IQD)', headerStyle);
    setCell(ws1, `${lvCol}4`, 'Leave Days', {...headerStyle, fill:{fgColor:{rgb:'C62828'}}});

    // Data rows (starting row 5 = index 4)
    s.forEach((r, idx) => {
      const rowNum = 5 + idx;
      const alt = idx % 2 === 1;
      setCell(ws1, `A${rowNum}`, r.emp, empNameStyle(alt));
      depts.forEach((d, i) => {
        const col = XLSX.utils.encode_col(1 + i);
        const hrs = r.byDept[d.name] || 0;
        setCell(ws1, `${col}${rowNum}`, fmtHM(hrs), deptStyle(deptColor(d.name), alt));
      });
      setCell(ws1, `${totalCol}${rowNum}`, fmtHM(r.total), {...numStyle(alt), font:{bold:true,sz:11,color:{rgb:COLORS.navy}}});
      setCell(ws1, `${otCol}${rowNum}`, fmtHM(r.ot), numStyle(alt));
      setCell(ws1, `${trCol}${rowNum}`, r.tDays || 0, numStyle(alt));
      setCell(ws1, `${pdCol}${rowNum}`, r.pd || 0, {...numStyle(alt), numFmt:'#,##0'});
      setCell(ws1, `${lvCol}${rowNum}`, Math.round((r.leaveDays||0)*100)/100, {...numStyle(alt), font:{bold:true,sz:11,color:{rgb:'C62828'}}});
    });

    // Grand total row
    if(!isEmployee()){
      const totalRow = 5 + s.length;
      setCell(ws1, `A${totalRow}`, 'GRAND TOTAL', totalRowStyle);
      depts.forEach((d, i) => {
        const col = XLSX.utils.encode_col(1 + i);
        const sum = s.reduce((acc, r) => acc + (r.byDept[d.name] || 0), 0);
        setCell(ws1, `${col}${totalRow}`, fmtHM(sum), {...totalRowStyle, alignment:{horizontal:"center"}});
      });
      setCell(ws1, `${totalCol}${totalRow}`, fmtHM(tot('total')), {...totalRowStyle, alignment:{horizontal:"right"}});
      setCell(ws1, `${otCol}${totalRow}`, fmtHM(tot('ot')), {...totalRowStyle, alignment:{horizontal:"right"}});
      setCell(ws1, `${trCol}${totalRow}`, tot('tDays'), {...totalRowStyle, alignment:{horizontal:"right"}});
      setCell(ws1, `${pdCol}${totalRow}`, tot('pd'), {...totalRowStyle, alignment:{horizontal:"right"}, numFmt:'#,##0'});
      setCell(ws1, `${lvCol}${totalRow}`, s.reduce((a,b)=>a+(b.leaveDays||0),0), {...totalRowStyle, alignment:{horizontal:"right"}});
    }

    // Set range and column widths
    const lastRow = isEmployee() ? 4 + s.length : 5 + s.length;
    ws1['!ref'] = `A1:${lastColLetter}${lastRow}`;
    ws1['!cols'] = [
      {wch:24},
      ...depts.map(()=>({wch:13})),
      {wch:11},
      {wch:10},
      {wch:11},
      {wch:14},
      {wch:11},
    ];

    XLSX.utils.book_append_sheet(wb, ws1, 'Summary');

    // ═════════════════════════════════════════════════════
    // SHEET 2-4: Detail logs (with styling)
    // ═════════════════════════════════════════════════════
    const buildDetailSheet = (title, headers, rows, accentColor) => {
      const ws = {};
      const cols = headers.length;
      const lastCol = XLSX.utils.encode_col(cols - 1);

      // Title
      setCell(ws, 'A1', title.toUpperCase(), {
        font:{bold:true,sz:14,color:{rgb:COLORS.white}},
        fill:{fgColor:{rgb: accentColor.replace('#','')}},
        alignment:{horizontal:"center",vertical:"center"}
      });
      setMerge(ws, {s:{r:0,c:0},e:{r:0,c:cols-1}});

      // Headers (row 2)
      headers.forEach((h, i) => {
        const col = XLSX.utils.encode_col(i);
        setCell(ws, `${col}2`, h, headerStyle);
      });

      // Data
      rows.forEach((row, idx) => {
        const rowNum = 3 + idx;
        const alt = idx % 2 === 1;
        row.forEach((val, i) => {
          const col = XLSX.utils.encode_col(i);
          const isNum = typeof val === 'number';
          setCell(ws, `${col}${rowNum}`, val, isNum ? numStyle(alt) : cellStyle(alt));
        });
      });

      ws['!ref'] = `A1:${lastCol}${Math.max(2, 2 + rows.length)}`;
      ws['!rows'] = [{hpt:24},{hpt:20}];
      ws['!girek'] = {head:1, last:1+rows.length};   // v282: header row 2 frozen + filtered
      return ws;
    };

    // Daily
    const dRows = apprFilter(applyReportFilters(isHR() ? state.daily : state.daily.filter(r=>r.employee===state.profile.employeeName)));   // v342: the entries the Summary sheet counts
    const dailyData = dRows.map(r=>[r.date||'', r.employee||'', r.project||'', r.projectCode||'', r.dept||'', r.location||'', r.start||'', r.end||'', fmtHM(r.duration), r.notes||'']);
    const ws2 = buildDetailSheet('Daily Work Log', ['Date','Employee','Project','Project Code','Department','Location','Start','End','Duration','Notes'], dailyData, '#'+COLORS.navy);
    ws2['!cols']=[{wch:12},{wch:22},{wch:26},{wch:20},{wch:14},{wch:16},{wch:8},{wch:8},{wch:11},{wch:30}];
    XLSX.utils.book_append_sheet(wb, ws2, 'Daily Work');

    // Overtime
    const oRows = applyReportFilters(isHR() ? state.overtime : state.overtime.filter(r=>r.employee===state.profile.employeeName));
    const otData = oRows.map(r=>[r.employee||'', r.date||'', otDayText(r)||r.day||'', r.start||'', r.end||'', fmtHM(r.hours), r.project||'', recCodeText(r), r.dept||'', r.location||'', r.notes||'']);
    const ws3 = buildDetailSheet('Overtime Log', ['Employee','Date','Day','Start','End','OT Hours','Project','Project Code','Department','Location','Notes'], otData, '#'+COLORS.orange);
    ws3['!cols']=[{wch:22},{wch:12},{wch:26},{wch:8},{wch:8},{wch:11},{wch:26},{wch:20},{wch:14},{wch:14},{wch:30}];
    XLSX.utils.book_append_sheet(wb, ws3, 'Overtime');
    // v285: overtime by kind of day — what each hour is paid at depends on it.
    { const _bd = otByDayRows([...new Set(oRows.map(r=>r.employee).filter(Boolean))].sort(), rowsByEmployee(oRows));
      if(_bd.rows.length){
        const _paid = otRatesDiffer() || otMultFor("work")!==1;
        const _h = ['Employee','Working days','Weekends','Holidays','Total'].concat(_paid?['Paid hours']:[]);
        const _row = x => [x.employee||'TOTAL', fmtHM(x.work), fmtHM(x.weekend), fmtHM(x.holiday), fmtHM(x.total)].concat(_paid?[fmtHM(x.paid)]:[]);
        const wsD = buildDetailSheet('Overtime by kind of day', _h, _bd.rows.map(_row).concat(_bd.rows.length>1?[_row({..._bd.tot, employee:'TOTAL'})]:[]), '#'+COLORS.orange);
        wsD['!cols']=[{wch:24},{wch:14},{wch:12},{wch:12},{wch:10},{wch:12}];
        XLSX.utils.book_append_sheet(wb, wsD, 'OT by day');
      } }
    // v287: employment changes in the period — each Outsource / Internal part
    // with its own figures, and every last working day inside it.
    { const _ec = empChangeRows(s.map(x=>x.emp));
      if(_ec.parts.length || _ec.left.length){
        const _cols = empChangeCols(_ec);
        const _h = ['Employee','Type','From','To'].concat(_cols.map(c=>c.k==='pd'?'Per diem (IQD)':c.lb));
        const _data = _ec.parts.map(x=>[x.employee, EMP_TYPE_LB[x.type], x.from||'', x.to||''].concat(_cols.map(c=>x[c.k]>0?c.f(x[c.k]):'')))
          .concat(_ec.left.map(x=>[x.employee, 'Last working day', x.date, ''].concat(_cols.map(()=>''))));
        const wsE = buildDetailSheet('Employment changes', _h, _data, '#'+COLORS.navy);
        wsE['!cols']=[{wch:24},{wch:18},{wch:12},{wch:12}].concat(_cols.map(()=>({wch:13})));
        XLSX.utils.book_append_sheet(wb, wsE, 'Employment');
      } }
    // v288: approved and signed performance evaluations in the period
    if(typeof evPeriodDone==="function"){ const _evL = evPeriodDone(s.map(x=>x.emp));
      if(_evL.length){
        const wsV = buildDetailSheet('Performance evaluations', EV_SHEET_HEAD, evSheetRows(_evL), '#'+COLORS.gold);
        wsV['!cols']=[{wch:24},{wch:30},{wch:12},{wch:12},{wch:20},{wch:22},{wch:9},{wch:13},{wch:11},{wch:9},{wch:22},{wch:12}];
        XLSX.utils.book_append_sheet(wb, wsV, 'Evaluations');
      } }

    // Travel
    const tRows = applyReportFilters(isHR() ? state.travel : state.travel.filter(r=>r.employee===state.profile.employeeName));
    const trData = tRows.map(r=>[r.employee||'', r.date||'', trEnd(r), r.days||0, r.project||'', recCodeText(r), r.dept||'', r.location||'', r.perDiem||0, (r.perDiemStatus||'received')==='received'?'Received':'Not Received', r.notes||'']);
    const ws4 = buildDetailSheet('Travel Log', ['Employee','From','To','Days','Project','Project Code','Department','Location','Per Diem (IQD)','Per Diem Status','Notes'], trData, '#'+COLORS.green);
    ws4['!cols']=[{wch:22},{wch:12},{wch:12},{wch:8},{wch:26},{wch:20},{wch:14},{wch:14},{wch:16},{wch:16},{wch:30}];
    XLSX.utils.book_append_sheet(wb, ws4, 'Travel');

    // v281: Charged to \u2014 overtime and per diem by project \u203a code \u203a employee,
    // as numbers HR can price. A shared trip is divided by its allocation.
    const chg = codeColWanted([...oRows, ...tRows]) ? chargeRows(oRows, tRows, {byEmp:true, project:state.globalProjectFilter||''}) : [];
    if(chg.length){
      const chgData = chg.map(g=>[g.project||'\u2014', g.code||'(no code)', g.employee||'', fmtHM(g.otHours),
        Math.round(g.otHours*100)/100, daysNum(g.trDays), Math.round(g.perDiem)]);
      const wsC = buildDetailSheet('Charged to \u2014 Project \u203a Code', ['Project','Project Code','Employee','Overtime','OT Hours (decimal)','Travel Days','Per Diem (IQD)'], chgData, '#'+COLORS.orange);
      const tr0 = 3 + chgData.length;
      const sumH = chg.reduce((a,g)=>a+g.otHours,0), sumD = chg.reduce((a,g)=>a+g.trDays,0), sumP = chg.reduce((a,g)=>a+g.perDiem,0);
      ['TOTAL','','',fmtHM(sumH),Math.round(sumH*100)/100,daysNum(sumD),Math.round(sumP)].forEach((v,i)=>
        setCell(wsC, `${XLSX.utils.encode_col(i)}${tr0}`, v, i>=3?{...totalRowStyle,alignment:{horizontal:"right",vertical:"center"}}:totalRowStyle));
      chgData.forEach((row,idx)=>{ [4,6].forEach(c=>{ const a=`${XLSX.utils.encode_col(c)}${3+idx}`; if(wsC[a]) wsC[a].z = c===6 ? '#,##0' : '0.00'; }); });
      [4].forEach(c=>{ const a=`${XLSX.utils.encode_col(c)}${tr0}`; if(wsC[a]) wsC[a].z='0.00'; });
      { const a=`G${tr0}`; if(wsC[a]) wsC[a].z='#,##0'; }
      wsC['!ref'] = `A1:G${tr0}`;
      wsC['!cols']=[{wch:26},{wch:22},{wch:22},{wch:11},{wch:12},{wch:11},{wch:16}];
      _chargeCostCols(wsC, chg, {col:7, setCell, headerStyle, numStyle, cellStyle, totalRowStyle});
      XLSX.utils.book_append_sheet(wb, wsC, 'Charged to');
    }

    // Leaves sheet
    const lRows = applyReportFilters(isHR() ? state.leaves : state.leaves.filter(r=>r.employee===state.profile.employeeName), "from");
    const lvData = lRows.map(r=>{
      const lt = (typeof leaveTypeInfo==='function') ? leaveTypeInfo(r.type) : {label:r.type||''};
      return [r.employee||'', lt.label||r.type||'', r.from||'', r.to||'', (typeof computeLeaveAmount==='function' ? daysNum(computeLeaveAmount(r).days) : (r.days||0)), r.notes||''];
    });
    const wsL = buildDetailSheet('Leaves Log', ['Employee','Type','From','To','Days','Notes'], lvData, '#C62828');
    wsL['!cols']=[{wch:22},{wch:18},{wch:12},{wch:12},{wch:8},{wch:30}];
    XLSX.utils.book_append_sheet(wb, wsL, 'Leaves');

    // Departments sheet (HR+)
    if(isHR() && state.departments.length){
      const ws5 = {};
      setCell(ws5,'A1','DEPARTMENTS',{...titleStyle,fill:{fgColor:{rgb:COLORS.purple}}});
      setMerge(ws5,{s:{r:0,c:0},e:{r:0,c:3}});
      setCell(ws5,'A2','Department Name',headerStyle);
      setCell(ws5,'B2','Color',headerStyle);
      setCell(ws5,'C2','Projects',headerStyle);
      setCell(ws5,'D2','Total Hours',headerStyle);
      state.departments.forEach((d,idx)=>{
        const r = 3+idx;
        const alt = idx%2===1;
        const pc = state.projects.filter(p=>p.dept===d.name).length;
        const hr = dRows.filter(x=>x.dept===d.name).reduce((s,x)=>s+Number(x.duration||0),0);
        setCell(ws5,`A${r}`,d.name,{...empNameStyle(alt),font:{bold:true,sz:11,color:{rgb:deptColor(d.name).replace('#','')}}});
        setCell(ws5,`B${r}`,'',{...cellStyle(alt),fill:{fgColor:{rgb:deptColor(d.name).replace('#','')}}});
        setCell(ws5,`C${r}`,pc,numStyle(alt));
        setCell(ws5,`D${r}`,fmtHM(hr),numStyle(alt));
      });
      ws5['!ref']=`A1:D${2+state.departments.length}`;
      ws5['!cols']=[{wch:24},{wch:12},{wch:12},{wch:14}];
      ws5['!rows']=[{hpt:24},{hpt:20}];
      XLSX.utils.book_append_sheet(wb, ws5, 'Departments');
    }

    // Projects (HR+)
    if(isHR() && state.projects.length){
      const ws6 = {};
      setCell(ws6,'A1','PROJECTS',{...titleStyle,fill:{fgColor:{rgb:COLORS.navyLight}}});
      setMerge(ws6,{s:{r:0,c:0},e:{r:0,c:1}});
      setCell(ws6,'A2','Project Name',headerStyle);
      setCell(ws6,'B2','Department',headerStyle);
      state.projects.forEach((p,idx)=>{
        const r=3+idx;
        const alt=idx%2===1;
        const d=state.departments.find(x=>x.name===p.dept);
        const col=deptColor(d?d.name:'');
        setCell(ws6,`A${r}`,p.name,cellStyle(alt));
        setCell(ws6,`B${r}`,p.dept,deptStyle(col,alt));
      });
      ws6['!ref']=`A1:B${2+state.projects.length}`;
      ws6['!cols']=[{wch:32},{wch:18}];
      ws6['!rows']=[{hpt:24},{hpt:20}];
      XLSX.utils.book_append_sheet(wb, ws6, 'Projects');
    }

    xlSave(wb, `OpsDeptTrack_${periodSafe}_${todayStr}.xlsx`);
    toast('Excel exported with full formatting ✓');
  }catch(e){
    console.error(e);
    toast('Export failed: ' + e.message);
  }
}
window.exportExcel = exportExcel;

// ═══════════════════════════════════════════════════════════════════════
//  DASHBOARD PDF EXPORT — Colored, Visual Report
// ═══════════════════════════════════════════════════════════════════════
async function exportDashboardPDF(){
  try{
    const s = summary();
    const tHrs = s.reduce((a,b)=>a+b.total,0);
    const tOT = s.reduce((a,b)=>a+b.ot,0);
    const tTr = s.reduce((a,b)=>a+b.tDays,0);
    const tPD = s.reduce((a,b)=>a+b.pd,0);
    const todayStr = new Date().toLocaleDateString('en-GB',{day:'2-digit',month:'long',year:'numeric'});

    // Build SVG donut chart inline
    const empColors = ["#1B5E9B","#C9A84C","#2E7D32","#E65100","#6A1B9A","#3949AB","#00897B","#D81B60"];
    let donutSVG = '<div style="text-align:center;color:#6B7B8F;padding:30px">No data</div>';
    if(tHrs > 0){
      const r=80, cx=100, cy=100;
      let cum = -Math.PI/2;
      // v347: each slice has the colour of its line in the list beside it (an
      // employee without hours higher up moved them all by one), and one person
      // with all the hours is a full ring: such an arc drew nothing.
      const segs = s.map((x,i)=>{
        if(!(x.total>0)) return '';
        const a = (x.total/tHrs)*Math.PI*2;
        if(a > Math.PI*2 - 1e-6) return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${empColors[i%empColors.length]}" stroke="white" stroke-width="2"/>`;
        const x1=cx+r*Math.cos(cum), y1=cy+r*Math.sin(cum);
        cum += a;
        const x2=cx+r*Math.cos(cum), y2=cy+r*Math.sin(cum);
        const large = a>Math.PI?1:0;
        return `<path d="M ${cx} ${cy} L ${x1} ${y1} A ${r} ${r} 0 ${large} 1 ${x2} ${y2} Z" fill="${empColors[i%empColors.length]}" stroke="white" stroke-width="2"/>`;
      }).join('');
      donutSVG = `<svg width="200" height="200" viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">
        ${segs}
        <circle cx="${cx}" cy="${cy}" r="48" fill="white"/>
        <text x="100" y="95" text-anchor="middle" font-family="Georgia,serif" font-size="20" fill="#1B3A6B" font-weight="700">${fmtHM(tHrs)}</text>
        <text x="100" y="115" text-anchor="middle" font-family="Arial" font-size="9" fill="#6B7B8F" letter-spacing="1">TOTAL HOURS</text>
      </svg>`;
    }

    // Build legend HTML
    const legendHTML = s.map((r,i)=>{
      const color = empColors[i%empColors.length];
      const pct = tHrs>0 ? ((r.total/tHrs)*100).toFixed(1) : '0.0';
      return `<div style="display:flex;align-items:center;gap:10px;padding:8px 12px;background:#F8FAFD;border-radius:8px;font-size:12px;margin-bottom:4px">
        <span style="width:14px;height:14px;border-radius:4px;background:${color};display:inline-block"></span>
        <span style="flex:1;font-weight:600;color:#1B3A6B">${escapeHtml(r.emp)}</span>
        <span style="font-weight:700">${fmtHM(r.total)}</span>
        <span style="color:#6B7B8F;font-weight:600;min-width:46px;text-align:right">${pct}%</span>
      </div>`;
    }).join('');

    // Department performance blocks
    // v347: with the hours of no (or a deleted) department, as on the screen: the
    // blocks did not add up to the total above them.
    const _hOf = (r,d) => d._none ? (r.noDept||0) : (r.byDept[d.name]||0);
    const deptBlocks = state.departments.concat(s.some(r=>r.noDept>0) ? [{name:"No department", _none:true}] : []).map(d=>{
      const tot = s.reduce((acc,r)=>acc+_hOf(r,d), 0);
      const mx = Math.max(...s.map(r=>_hOf(r,d)), 0.01);
      const rows = s.map(r=>{
        const hrs = _hOf(r,d);
        const pct = tot>0 ? (hrs/tot*100).toFixed(1) : '0.0';
        const bw = (hrs/mx*100).toFixed(1);
        return `<div style="padding:6px 12px;border-bottom:1px solid #E0E8F0;font-size:11px">
          <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:3px">
            <span style="font-weight:600;color:#1B3A6B">${escapeHtml(r.emp)}</span>
            <div>
              <span style="font-weight:700;font-variant-numeric:tabular-nums">${fmtHM(hrs)}</span>
              <span style="color:#6B7B8F;margin-left:8px;font-size:10px">${pct}%</span>
            </div>
          </div>
          <div style="height:3px;background:#E0E8F0;border-radius:4px;overflow:hidden">
            <div style="height:100%;background:${deptColor(d.name)};width:${bw}%"></div>
          </div>
        </div>`;
      }).join('');
      return `<div style="border:1px solid #D6E4F0;border-radius:10px;overflow:hidden;margin-bottom:14px;page-break-inside:avoid">
        <div style="background:linear-gradient(135deg,${deptColor(d.name)},${deptColor(d.name)}DD);color:white;padding:10px 14px;display:flex;justify-content:space-between;align-items:center">
          <h3 style="margin:0;font-size:13px;font-weight:700;text-transform:uppercase">${escapeHtml(d.name)}</h3>
          <span style="font-family:Georgia,serif;font-size:18px;font-weight:700">${fmtHM(tot)}</span>
        </div>
        <div style="background:#FFFFFF">${rows}</div>
      </div>`;
    }).join('');

    const tLeave = s.reduce((a,b)=>a+(b.leaveDays||0),0);

    // ── Project health ──────────────────────────────────────────────────
    const PHC=["#03308B","#C9A84C","#2E7D32","#E65100","#6A1B9A","#00897B","#3949AB","#D81B60"];
    const dailyAll = state.daily||[];
    const phStats = (state.projects||[]).filter(p=>String(p.name||'').trim()).map(p=>{
      const nm=String(p.name).trim();
      const mine=projectRows(dailyAll, nm);                                          // v342: shared entries too, by their share
      const logged=mine.reduce((a,x)=>a+projectShare(x, nm, "duration"),0);
      const est=Number(p.estimatedHours||0);
      const pct=est>0?Math.round(logged/est*100):null;
      const last=mine.reduce((m,x)=>String(x.date||'')>m?String(x.date||''):m,'');
      const openInc=(state.incidents||[]).filter(i=>String(i.project||'').trim()===nm
        && !["Resolved","Closed"].includes(i.status||"Open")).length;
      const pms=(state.pmSchedules||[]).filter(x=>String(x.project||'').trim()===nm && x.active!==false);
      const overdue=pms.filter(x=>(typeof pmDaysLeft==='function'?pmDaysLeft(x):0)<0).length;
      return {name:nm, logged, est, pct, last, openInc, pms:pms.length, overdue,
              people:new Set(mine.map(x=>x.employee)).size};
    }).sort((a,b)=>b.logged-a.logged);

    const phBlocks = phStats.map((p,i)=>{
      const col=PHC[i%PHC.length];
      // Over 100% of the estimate is the number that matters most, so it is
      // coloured as a warning rather than quietly clipped to a full bar.
      const over=p.pct!==null && p.pct>100;
      const barPct=p.pct===null?0:Math.min(p.pct,100);
      const barCol=over?'#C62828':col;
      return `<div class="dept-card" style="border-left-color:${barCol}">
        <div class="dept-row"><span class="dept-name" style="color:${barCol}">${escapeHtml(p.name)}</span>
          <span class="dept-val" style="color:${barCol}">${p.pct===null?fmtHM(p.logged):p.pct+'%'}</span></div>
        <div class="dept-sub">
          ${fmtHM(p.logged)} logged${p.est>0?` of ${fmtHM(p.est)} estimated`:' · no estimate set'} · ${p.people} ${p.people===1?'person':'people'}
          ${p.last?` · last entry ${escapeHtml(p.last)}`:' · no entries yet'}
          ${p.openInc?`<br><span style="color:#C62828;font-weight:700">${p.openInc} open incident${p.openInc>1?'s':''}</span>`:''}
          ${p.overdue?`${p.openInc?' · ':'<br>'}<span style="color:#E65100;font-weight:700">${p.overdue} maintenance overdue</span>`:''}
          ${over?`<br><span style="color:#C62828;font-weight:700">Over the estimate by ${fmtHM(p.logged-p.est)}</span>`:''}
        </div>
        ${p.est>0?`<div class="bar"><div class="bar-fill" style="background:${barCol};width:${barPct}%"></div></div>`:''}
      </div>`;}).join('');

    const phRows = phStats.map(p=>`<tr>
      <td><strong style="color:#1B3A6B">${escapeHtml(p.name)}</strong></td>
      <td style="text-align:right;font-weight:700">${fmtHM(p.logged)}</td>
      <td style="text-align:right">${p.est>0?fmtHM(p.est):'—'}</td>
      <td style="text-align:right;font-weight:700;color:${p.pct!==null&&p.pct>100?'#C62828':'#2E7D32'}">${p.pct===null?'—':p.pct+'%'}</td>
      <td style="text-align:right">${p.people}</td>
      <td style="text-align:right;color:${p.openInc?'#C62828':'#6B7B8F'};font-weight:${p.openInc?'700':'400'}">${p.openInc||'—'}</td>
      <td style="text-align:right;color:${p.overdue?'#E65100':'#6B7B8F'};font-weight:${p.overdue?'700':'400'}">${p.overdue||'—'}</td>
      <td style="text-align:right;font-size:9px;color:#6B7B8F">${p.last?escapeHtml(p.last):'—'}</td>
    </tr>`).join('');

    // KPI cards (5 columns now including leaves)
    const kpis = `<div style="display:grid;grid-template-columns:repeat(5,1fr);gap:7px;margin-bottom:16px">
      <div style="background:#FFFFFF;border-left:4px solid ${DATA_COLORS.hours};border-radius:8px;padding:10px 11px">
        <div style="font-size:9px;color:#6B7B8F;text-transform:uppercase;letter-spacing:0.8px;font-weight:600">Total Hours</div>
        <div style="font-family:Georgia,serif;font-size:16px;color:${DATA_COLORS.hours};font-weight:700">${fmtHM(tHrs)}</div>
        <div style="font-size:9px;color:#6B7B8F">${apprFilter(applyReportFilters(state.daily)).length} sessions</div>
      </div>
      <div style="background:#FFFFFF;border-left:4px solid ${DATA_COLORS.ot};border-radius:8px;padding:10px 11px">
        <div style="font-size:9px;color:#6B7B8F;text-transform:uppercase;letter-spacing:0.8px;font-weight:600">Overtime</div>
        <div style="font-family:Georgia,serif;font-size:16px;color:${DATA_COLORS.ot};font-weight:700">${fmtHM(tOT)}</div>
        <div style="font-size:9px;color:#6B7B8F">${applyReportFilters(state.overtime).length} entries</div>
      </div>
      <div style="background:#FFFFFF;border-left:4px solid ${DATA_COLORS.travel};border-radius:8px;padding:10px 11px">
        <div style="font-size:9px;color:#6B7B8F;text-transform:uppercase;letter-spacing:0.8px;font-weight:600">Travel</div>
        <div style="font-family:Georgia,serif;font-size:16px;color:${DATA_COLORS.travel};font-weight:700">${fmtDays(tTr)}</div>
        <div style="font-size:9px;color:#6B7B8F">${applyReportFilters(state.travel).length} trips</div>
      </div>
      <div style="background:#FFFFFF;border-left:4px solid ${DATA_COLORS.perdiem};border-radius:8px;padding:10px 11px">
        <div style="font-size:9px;color:#6B7B8F;text-transform:uppercase;letter-spacing:0.8px;font-weight:600">Per Diem</div>
        <div style="font-family:Georgia,serif;font-size:16px;color:${DATA_COLORS.perdiem};font-weight:700">${fmtMoney(tPD)}</div>
        <div style="font-size:9px;color:#6B7B8F">IQD total</div>
      </div>
      <div style="background:#FFFFFF;border-left:4px solid ${DATA_COLORS.leave};border-radius:8px;padding:10px 11px">
        <div style="font-size:9px;color:#6B7B8F;text-transform:uppercase;letter-spacing:0.8px;font-weight:600">Leave Days</div>
        <div style="font-family:Georgia,serif;font-size:16px;color:${DATA_COLORS.leave};font-weight:700">${tLeave}</div>
        <div style="font-size:9px;color:#6B7B8F">${applyReportFilters(state.leaves,"from").length} entries</div>
      </div>
    </div>`;

    // Build body using universal template
    const totalLeaveDays = s.reduce((a,b)=>a+(b.leaveDays||0),0);
    // Counted section numbers, so the employee-only variant never prints a gap.
    const KD=(()=>{let n=0;return()=>String(++n).padStart(2,"0");})();
    const dashBodyHTML=`
      <div class="actions no-print" style="padding:10px;background:#FFF8E1;border:1px solid #FFE082;border-radius:8px;margin-bottom:14px;text-align:center;font-size:13px;color:#7F6000">
        📄 Choose <strong>"Save as PDF"</strong> in the print dialog
        <br><br><button onclick="window.print()" style="background:#03308B;color:#C9A84C;border:none;padding:10px 24px;border-radius:8px;font-weight:700;cursor:pointer;font-size:13px">🖨️ Print / Save as PDF</button>
        <button onclick="window.close()" style="background:#888;color:white;border:none;padding:10px 20px;border-radius:8px;font-weight:700;cursor:pointer;font-size:13px;margin-left:6px">Close</button>
      </div>
      <div class="ksec"><span class="kbad">${KD()}</span><h3>Executive Summary</h3></div>
      <div class="kr">
        <div class="kc kb"><div class="kl">Total Hours</div><div class="kv">${fmtHM(tHrs)}</div><div class="ks">${apprFilter(applyReportFilters(state.daily)).length} sessions</div></div>
        <div class="kc ko"><div class="kl">Overtime</div><div class="kv">${fmtHM(tOT)}</div><div class="ks">${applyReportFilters(state.overtime).length} entries</div></div>
        <div class="kc kg"><div class="kl">Travel Days</div><div class="kv">${fmtDays(tTr)}</div><div class="ks">${applyReportFilters(state.travel).length} trips</div></div>
        <div class="kc kp"><div class="kl">Per Diem</div><div class="kv">${fmtMoney(tPD)}</div><div class="ks">IQD total</div></div>
        <div class="kc krd"><div class="kl">Leave Days</div><div class="kv">${fmtDays(totalLeaveDays)}</div><div class="ks">${applyReportFilters(state.leaves,"from").length} entries</div></div>
      </div>
      ${!isEmployee()?`<div class="ksec"><span class="kbad">${KD()}</span><h3>Employee Hours Distribution</h3></div>
      <div style="display:flex;align-items:center;gap:20px;margin:10px 0">
        ${donutSVG}
        <div style="flex:1">${legendHTML}</div>
      </div>`:''}
      <div class="ksec"><span class="kbad">${KD()}</span><h3>Department Performance</h3></div>
      ${deptBlocks||'<div class="empty">No departments configured</div>'}

      ${phStats.length?`<div class="ksec"><span class="kbad">${KD()}</span><h3>Project Health</h3></div>
      <p style="font-size:9.5px;color:#6B7B8F;line-height:1.7;margin:0 0 6px">
        Hours logged against each project measured on its estimate, with open incidents and overdue
        maintenance alongside. A figure above 100% means the project has passed its estimated hours.</p>
      <div class="grid2">${phBlocks}</div>
      <table><thead><tr><th>Project</th><th style="text-align:right">Logged</th><th style="text-align:right">Estimated</th>
        <th style="text-align:right">Used</th><th style="text-align:right">People</th>
        <th style="text-align:right">Incidents</th><th style="text-align:right">PM overdue</th>
        <th style="text-align:right">Last entry</th></tr></thead>
      <tbody>${phRows}</tbody></table>`:''}
      <script>window.onload=function(){setTimeout(function(){window.print();},600);};<\/script>`;
    await openReportPDF("DASHBOARD", rptPeriodLabel(), dashBodyHTML);   // v347: with the filters it was narrowed by
    toast('PDF export ready!');
  } catch(e){
    console.error(e);
    toast('PDF export failed: ' + e.message);
  }
}
window.exportDashboardPDF = exportDashboardPDF;

function _rptPhotoGrid(photos,label){
  if(!photos||!photos.length) return "";
  return `<div class="ksec"><span class="kbad">📷</span><h3>${label} (${photos.length})</h3></div>
    <div style="display:flex;flex-wrap:wrap;gap:10px">
      ${photos.map((p,i)=>`<div style="page-break-inside:avoid"><img src="${p.data}" style="width:230px;max-height:190px;object-fit:cover;border:1px solid #ccc;border-radius:6px"><div style="font-size:9px;color:#888;text-align:center">Photo ${i+1}</div></div>`).join("")}
    </div>`;
}
const _rptBadge=(t,bg,fg)=>`<span style="background:${bg};color:${fg};padding:2px 10px;border-radius:8px;font-size:10px;font-weight:700">${escapeHtml(t||"—")}</span>`;
window.generatePMReport=async function(){
  if((window._pmRptMode||"records")==="multi" && typeof generatePmxReport==="function") return generatePmxReport();
  if((window._pmRptMode||"records")==="manual") return _generatePMManual();
  const proj=window._pmRptProj||"";
  const sys =window._pmRptSys||"";
  const from=window._pmRptFrom||"";
  const to  =window._pmRptTo||"";
  let scheds=(state.pmSchedules||[]).filter(s=>s.active!==false);
  if(proj) scheds=scheds.filter(s=>(s.project||"").trim()===proj);
  if(sys)  scheds=scheds.filter(s=>_pmSysOf(s)===sys);
  if(!scheds.length) return toast("No PM schedules match this scope");

  // completion rounds inside the period (from schedule history)
  const rounds=[];
  scheds.forEach(s=>(s.history||[]).forEach(h=>{
    if(h.initial) return;
    if(from&&String(h.date)<from) return;
    if(to&&String(h.date)>to) return;
    rounds.push({s,h});
  }));
  rounds.sort((a,b)=>String(b.h.date).localeCompare(String(a.h.date)));
  const overdue=scheds.filter(s=>pmDaysLeft(s)<0);

  const target=s=>{const A=_pmAreasOf(s),S=_pmSitesOf(s);
    return [s.project||"General",A.join(" + "),S.join(" + "),s.deviceSerial?("Device "+s.deviceSerial):""].filter(Boolean).join(" › ");};
  const sysBadge=s=>{const v=_pmSysOf(s);return v?_rptBadge(v,"#E0F2F1","#00695C"):"—";};
  const schedRows=scheds.map(s=>{
    const dl=pmDaysLeft(s);
    return `<tr><td><strong>${escapeHtml(s.title)}</strong></td><td style="font-size:10px">${escapeHtml(target(s))}</td><td>${sysBadge(s)}</td><td>${s.freqDays}d</td><td>${s.lastDone?fmtDate(s.lastDone):"—"}</td><td>${fmtDate(pmNextDue(s))}</td><td>${dl<0?_rptBadge(Math.abs(dl)+"d overdue","#FDECEA","#C62828"):dl<=7?_rptBadge("due in "+dl+"d","#FFF3E0","#E65100"):_rptBadge("on track","#E8F5E9","#2E7D32")}</td></tr>`;
  }).join("");
  const roundRows=rounds.map(({s,h})=>`<tr><td>${fmtDate(h.date)}</td><td><strong>${escapeHtml(s.title)}</strong></td><td style="font-size:10px">${escapeHtml(target(s))}</td><td>${escapeHtml(h.by||"—")}</td><td>${h.sessions!=null?h.sessions:"—"}</td></tr>`).join("");

  const bodyHTML=`
    <div class="actions no-print" style="padding:10px;background:#FFF8E1;border:1px solid #FFE082;border-radius:8px;margin-bottom:14px;text-align:center;font-size:13px;color:#7F6000">
      📄 Choose <strong>"Save as PDF"</strong> in the print dialog<br><br>
      <button onclick="window.print()" style="background:#03308B;color:#C9A84C;border:none;padding:10px 24px;border-radius:8px;font-weight:700;cursor:pointer;font-size:13px">🖨️ Print / Save as PDF</button>
      <button onclick="window.close()" style="background:#888;color:white;border:none;padding:10px 20px;border-radius:8px;font-weight:700;cursor:pointer;font-size:13px;margin-left:6px">Close</button>
    </div>
    <div class="ksec"><span class="kbad">01</span><h3>Summary${proj?` — ${escapeHtml(proj)}`:""}${sys?` · ${escapeHtml(sys)}`:""}</h3></div>
    <div class="kr">
      <div class="kc kb"><div class="kl">Schedules</div><div class="kv">${scheds.length}</div><div class="ks">active in scope</div></div>
      <div class="kc kg"><div class="kl">Rounds Completed</div><div class="kv">${rounds.length}</div><div class="ks">in period</div></div>
      <div class="kc ko"><div class="kl">Overdue</div><div class="kv">${overdue.length}</div><div class="ks">need attention</div></div>
    </div>
    <div class="ksec"><span class="kbad">02</span><h3>Maintenance Schedules</h3></div>
    <table><thead><tr><th>Schedule</th><th>Target</th><th>System</th><th>Every</th><th>Last done</th><th>Next due</th><th>Status</th></tr></thead>
    <tbody>${schedRows}</tbody></table>
    <div class="ksec"><span class="kbad">03</span><h3>Completed Rounds${(from||to)?` — ${from||"start"} → ${to||"today"}`:""}</h3></div>
    <table><thead><tr><th>Date</th><th>Schedule</th><th>Target</th><th>Completed by</th><th>Sessions</th></tr></thead>
    <tbody>${roundRows||'<tr><td colspan="5" style="text-align:center;color:#888">No completed rounds in this period</td></tr>'}</tbody></table>
    ${rptFilled(window._pmRptDesc)?`<div class="ksec"><span class="kbad">04</span><h3>Work Performed — Description</h3></div>
    <div style="font-size:12px;line-height:1.7">${typeof textWithTablesHTML==="function"?textWithTablesHTML(window._pmRptDesc,{dash:false}):`<div style="white-space:pre-wrap">${escapeHtml(window._pmRptDesc.trim())}</div>`}</div>`:""}
    ${_rptPhotoGrid(window._pmRptPhotos,"Maintenance Photos")}
    ${typeof _rptPlanSheets==="function"?_rptPlanSheets(window._pmRptPlans,"Site Plans"):""}
    <script>setTimeout(()=>window.print(),500)<\/script>`;

  const period=(from||to)?`${from?fmtDate(from):"start"} → ${to?fmtDate(to):"today"}`:"All time";
  await openReportPDF("PREVENTIVE_MAINTENANCE", [period,proj,sys].filter(Boolean).join(" · "), bodyHTML,{project:proj||""});
  toast("PM Report ready!");
};

window.generateIncidentReport=async function(){
  if((window._incRptMode||"records")==="manual") return _generateIncManual();
  const id=window._incRptSel||"";
  if(!id) return toast("⚠ Pick an incident first");
  const i=(state.incidents||[]).find(x=>x.id===id);
  if(!i) return toast("Incident not found");
  const sev={Low:["#E8F5E9","#2E7D32"],Medium:["#FFF3E0","#E65100"],High:["#FDECEA","#C62828"],Critical:["#F3E5F5","#7B1FA2"]}[i.severity]||["#EEE","#555"];
  const st={Open:["#FDECEA","#C62828"],Investigating:["#FFF3E0","#E65100"],Resolved:["#E8F5E9","#2E7D32"],Closed:["#ECEFF1","#5B6C86"]}[i.status]||["#EEE","#555"];
  const dev=i.deviceSerial?(state.devices||[]).find(d=>d.serialNumber===i.deviceSerial):null;

  const bodyHTML=`
    <div class="actions no-print" style="padding:10px;background:#FFF8E1;border:1px solid #FFE082;border-radius:8px;margin-bottom:14px;text-align:center;font-size:13px;color:#7F6000">
      📄 Choose <strong>"Save as PDF"</strong> in the print dialog<br><br>
      <button onclick="window.print()" style="background:#03308B;color:#C9A84C;border:none;padding:10px 24px;border-radius:8px;font-weight:700;cursor:pointer;font-size:13px">🖨️ Print / Save as PDF</button>
      <button onclick="window.close()" style="background:#888;color:white;border:none;padding:10px 20px;border-radius:8px;font-weight:700;cursor:pointer;font-size:13px;margin-left:6px">Close</button>
    </div>
    <div class="ksec"><span class="kbad">01</span><h3>Incident Overview</h3></div>
    <div style="font-family:'DM Serif Display',serif;font-size:18px;color:#03308B;margin:4px 0 8px">${escapeHtml(i.title)}</div>
    <div style="margin-bottom:10px">${_rptBadge(i.severity,sev[0],sev[1])} &nbsp; ${_rptBadge(i.status,st[0],st[1])}</div>
    ${_rptInfoGrid([["Incident date",[i.date?fmtDate(i.date):"",i.time||""].filter(Boolean).join(" · ")],["Project",i.project],["System",i.system||"Whole project"],
      ["Area",i.area],["Site",i.site],["Device",dev?[dev.deviceName,dev.model,dev.serialNumber].filter(Boolean).join(" · "):i.deviceSerial],
      ["Work started",i.startDate?fmtDate(i.startDate):""],["Work finished",i.endDate?fmtDate(i.endDate):""],["Reported by",i.reportedBy]])}
    ${_rptIncText(i)}
    ${_rptPhotoGrid(i.photos,"Incident Photos")}
    ${i.notes?`<div class="ksec"><span class="kbad">📝</span><h3>Notes</h3></div><div style="font-size:12px;line-height:1.7;white-space:pre-wrap">${escapeHtml(i.notes)}</div>`:""}
    <script>setTimeout(()=>window.print(),500)<\/script>`;

  await openReportPDF("INCIDENT", `${fmtDate(i.date)} · ${i.project||""}${i.system?" · "+i.system:""}`, bodyHTML, {project:i.project||""});
  toast("Incident Report ready!");
};

window.generateProjectProgressReport = async function(){
  const m = window._ppr, pg = _pprProgress();
  if(!(m.client || m.project)) return toast("\u26a0 Enter at least the client or project");
  const esc = v => escapeHtml(String(v==null?"":v));
  const filled = v => { if(v==null) return false; const s=String(v).trim();
                        return s!=="" && s!=="\u2014" && s!=="-"; };
  const K = (()=>{ let n=0; return ()=>String(++n).padStart(2,"0"); })();
  const head = (no,t)=>`<div style="margin:16px 0 6px;padding:5px 9px;background:#0B3D2E;color:#fff;font-weight:700;font-size:12px;border-radius:3px">${no}. ${esc(t)}</div>`;
  const row = (l,v)=> filled(v) ? `<tr><td style="border:1px solid #ccc;padding:5px 8px;background:#F7F7F7;font-weight:600;width:36%">${esc(l)}</td><td style="border:1px solid #ccc;padding:5px 8px">${esc(v)}</td></tr>` : "";
  const table = r => String(r).trim() ? `<table style="border-collapse:collapse;width:100%;font-size:11px">${r}</table>` : "";
  const sect = (t,inner) => String(inner).trim() ? head(K(),t)+inner : "";
  const grid = (headers, rows) => {
    if(!rows.length) return "";
    const keep = headers.map((_,c)=>rows.some(r=>filled(r[c])));
    if(!keep.some(Boolean)) return "";
    const th = headers.filter((_,c)=>keep[c]).map(h=>`<th style="border:1px solid #ccc;padding:5px 8px;background:#0B3D2E;color:#fff;text-align:start">${esc(h)}</th>`).join("");
    const tb = rows.map(r=>`<tr>${r.filter((_,c)=>keep[c]).map(c=>`<td style="border:1px solid #ccc;padding:5px 8px">${c&&c.html?c.html:(filled(c)?esc(c):"")}</td>`).join("")}</tr>`).join("");
    return `<table style="border-collapse:collapse;width:100%;font-size:11px"><thead><tr>${th}</tr></thead><tbody>${tb}</tbody></table>`;
  };
  const cur = esc(m.currency||"USD");
  const n = _rptNum;                                        // v347: "45,5" is 45.5 (12)
  const money = v => filled(v) ? cur+" "+Math.round(n(v)).toLocaleString("en-US") : "";
  const period = [m.from?fmtDate(m.from):"", m.to?fmtDate(m.to):""].filter(Boolean).join(" \u2014 ");
  let body = "";

  body += sect("Contract & Report Details", table(`
    ${row("Client", m.client)}${row("Project", m.project)}${row("Site", m.site)}
    ${row("Contract number", m.contractNo)}${row("Contract / BOQ reference", m.contractRef)}
    ${row("Report number", m.reportNo)}${row("Reporting period", period)}
    ${row("Prepared by", m.preparedBy)}${row("Approved by", m.approvedBy)}
    ${row("Client representative", m.clientRep)}${row("Consultant / Engineer", m.consultant)}`));

  body += sect("Key Dates", table(`
    ${row("Commencement", m.commencement?fmtDate(m.commencement):"")}
    ${row("Contract completion", m.contractCompletion?fmtDate(m.contractCompletion):"")}
    ${row("Forecast completion", m.forecastCompletion?fmtDate(m.forecastCompletion):"")}
    ${row("Extension of time granted", filled(m.eotDays)? (/^[\d.,\s]+$/.test(m.eotDays) ? String(m.eotDays).trim()+" days" : m.eotDays):"")}`));

  const oPlan = filled(m.overallPlanned) ? n(m.overallPlanned) : pg.planned;
  const oAct  = filled(m.overallActual)  ? n(m.overallActual)  : pg.actual;
  if(oPlan!=null || oAct!=null){
    const slip = (oPlan!=null && oAct!=null) ? oAct-oPlan : null;
    body += head(K(),"Overall Physical Progress") + table(`
      ${row("Planned", oPlan!=null ? oPlan.toFixed(1)+"%" : "")}
      ${row("Actual",  oAct !=null ? oAct.toFixed(1)+"%" : "")}
      ${slip!=null ? `<tr><td style="border:1px solid #ccc;padding:5px 8px;background:#F7F7F7;font-weight:600">Variance</td><td style="border:1px solid #ccc;padding:5px 8px;color:${slip<0?"#C62828":"#2E7D32"};font-weight:700">${slip>0?"+":""}${slip.toFixed(1)}%</td></tr>` : ""}
      ${pg.weighted ? row("Basis","Weighted by scope value") : ""}`);
  }

  body += sect("Progress by System", grid(
    ["System","Scope value","Planned %","Actual %","Remark"],
    (window._pprSystems||[]).filter(s=>filled(s.system)).map(s=>{
      const behind = filled(s.planned) && filled(s.actual) && n(s.actual) < n(s.planned);
      return [ s.system, money(s.scope),
        filled(s.planned)? n(s.planned).toFixed(1)+"%" : "",
        filled(s.actual) ? {html:`<span style="color:${behind?"#C62828":"#2E7D32"};font-weight:600">${n(s.actual).toFixed(1)}%</span>`, toString:()=>s.actual} : "",
        s.remark ];
    })));

  body += sect("Financial Position", table(`
    ${row("Contract value", money(m.contractValue))}
    ${row("Invoiced to date", money(m.invoicedToDate))}
    ${row("Certified to date", money(m.certifiedToDate))}`));

  body += sect("Safety Record", table(`
    ${row("Man-hours this period", m.manhours)}
    ${row("Days without a lost-time injury", m.ltiFree)}
    ${row("Days lost to weather or access", m.weatherDays)}`));

  PPR_SECTIONS.forEach(s=>{
    const txt = (m.sections||{})[s.k] || "";
    if(!filled(txt)) return;
    body += head(K(), s.n) + `<div style="font-size:11px;line-height:1.75">${
      typeof textWithTablesHTML==="function" ? textWithTablesHTML(txt,{dash:false}) : esc(txt)}</div>`;
  });

  body += sect("Delay Events Register", grid(
    ["Event","From","To","Cause","Responsibility","Effect (days)","Notice ref"],
    (window._pprDelays||[]).filter(d=>filled(d.event)).map(d=>[
      d.event, d.from?fmtDate(d.from):"", d.to?fmtDate(d.to):"", d.cause,
      d.responsibility, d.effectDays, d.notice ])));

  if((window._pprPlans||[]).length)  body += (typeof _rptPlanSheets==="function" ? _rptPlanSheets(window._pprPlans,"Site Plans & Drawings") : "");
  if((window._pprPhotos||[]).length) body += (typeof _rptPhotoGrid==="function" ? _rptPhotoGrid(window._pprPhotos,"Progress Photographs") : "");

  if(typeof sigAny==="function" && sigAny(["ppr_prep","ppr_appr","ppr_client"])){
    body += head(K(),"Signatures") + (typeof sigRow==="function" ? sigRow([
      ["ppr_prep",   m.preparedBy || "Prepared by", "Project Engineer",  "EJAF Technology"],
      ["ppr_appr",   m.approvedBy || "Approved by", "Projects Manager",  "EJAF Technology"],
      ["ppr_client", m.clientRep  || m.consultant || "Client / Consultant", "", m.client || ""],
    ]) : "");
  }

  // No standards footnote. The structure follows FIDIC Sub-Clause 4.21 and
  // ISO 21502, and it still does \u2014 but a paragraph telling the client which
  // standard the document was written to is boilerplate on a document they
  // asked for, and the disclaimer about notices of claim invited a legal
  // reading that was never wanted. Removed at William's instruction.

  await openReportPDF("PROGRESS_REPORT",
    [m.reportNo?("No. "+m.reportNo):"", m.client, m.project].filter(Boolean).join(" \u00b7 ") || period,
    body, {project:m.project||"", client:m.client||""});
  toast("Progress report ready!");
};

window.generateProjectReport = async function(){
  const m = window._prj;
  if(!(m.client || m.project)) return toast("\u26a0 Enter at least the client or project");
  const rag = PRJ_RAG.find(r=>r.k===m.rag) || PRJ_RAG[0];
  const ev  = _prjEV();
  const esc = v => escapeHtml(String(v==null?"":v));

  // \u2550\u2550\u2550 NOTHING EMPTY IS PRINTED (v255) \u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550
  // A project status report is read by a client, and a page of dashes reads as
  // work not done rather than as a field left blank. Every row, every table and
  // every heading is now printed ONLY when it carries a value: an unused
  // section leaves no trace at all, and a table whose column is empty for every
  // row drops that column rather than ruling an empty strip down the page.
  //
  // The rule is applied at the point of PRINTING, so it holds for PDF, Word and
  // Excel alike \u2014 all three are produced from this same body.
  const filled = v => {
    if(v == null) return false;
    const s = String(v).trim();
    return s !== "" && s !== "\u2014" && s !== "-";
  };
  const dash = v => filled(v) ? esc(v) : "\u2014";
  // Section numbers are COUNTED, never written by hand: inserting a section
  // must never leave the document numbered 1,2,2,4.
  const K = (()=>{ let n=0; return ()=>String(++n).padStart(2,"0"); })();
  // A row is emitted only when it has something to say. `rawRow` exists for the
  // few values that are already HTML (a coloured index), and it applies the
  // same test to the underlying value rather than to the markup.
  const row = (l,v) => filled(v) ? `<tr><td style="border:1px solid #ccc;padding:5px 8px;background:#F7F7F7;font-weight:600;width:34%">${esc(l)}</td><td style="border:1px solid #ccc;padding:5px 8px">${esc(v)}</td></tr>` : "";
  const rawRow = (l,test,html) => filled(test) ? `<tr><td style="border:1px solid #ccc;padding:5px 8px;background:#F7F7F7;font-weight:600;width:34%">${esc(l)}</td><td style="border:1px solid #ccc;padding:5px 8px">${html}</td></tr>` : "";
  // A heading with an empty table under it is worse than no heading.
  const sect = (title, inner) => String(inner).trim() ? head(K(), title) + inner : "";
  const table = rows => String(rows).trim() ? `<table style="border-collapse:collapse;width:100%;font-size:11px">${rows}</table>` : "";
  // Build a grid, dropping any column that is empty in EVERY row. A register
  // where nobody filled in "Likelihood" should not carry an empty Likelihood
  // strip down the whole page \u2014 and dropping it in the printer, not in the
  // form, means the person can still fill it in later without losing anything.
  const grid = (headers, rows) => {
    if(!rows.length) return "";
    const keep = headers.map((_,c) => rows.some(r => filled(r[c])));
    if(!keep.some(Boolean)) return "";
    const th = headers.filter((_,c)=>keep[c])
      .map(h=>`<th style="border:1px solid #ccc;padding:5px 8px;background:#1B3A6B;color:#fff;text-align:start">${esc(h)}</th>`).join("");
    const tb = rows.map(r=>`<tr>${r.filter((_,c)=>keep[c])
      .map(cell=>`<td style="border:1px solid #ccc;padding:5px 8px">${cell && cell.html ? cell.html : (filled(cell)?esc(cell):"")}</td>`).join("")}</tr>`).join("");
    return `<table style="border-collapse:collapse;width:100%;font-size:11px"><thead><tr>${th}</tr></thead><tbody>${tb}</tbody></table>`;
  };
  const head = (no,t) => `<div style="margin:16px 0 6px;padding:5px 9px;background:#1B3A6B;color:#fff;font-weight:700;font-size:12px;border-radius:3px">${no}. ${esc(t)}</div>`;
  const period = [m.from?fmtDate(m.from):"", m.to?fmtDate(m.to):""].filter(Boolean).join(" \u2014 ") || "\u2014";
  const cur = esc(m.currency||"USD");
  const money = v => v==null ? "\u2014" : (v<0?"-":"") + cur + " " + Math.abs(Math.round(v)).toLocaleString("en-US");
  const ix = (v,label) => { const L=_prjIndexLabel(v);
    return `<strong style="color:${L.c}">${L.t}</strong> <span style="color:#777;font-size:10px">(${esc(L.note)})</span>`; };

  let body = "";

  // 1. Identification
  body += sect("Project Identification", table(`
    ${row("Client", m.client)}
    ${row("Project", m.project)}
    ${row("Site", m.site)}
    ${row("Contract reference", m.contractRef)}
    ${row("Project phase", m.phase)}
    ${row("Reporting period", period)}
    ${row("Report number", m.reportNo)}
    ${row("Prepared by", m.preparedBy)}
    ${row("Approved by", m.approvedBy)}
    ${row("Client representative", m.clientRep)}`));

  // 2. Status \u2014 the thing the reader looks at first
  // The status badge always prints: a status report without a status is not a
  // status report, and "on track" is a real answer rather than an empty field.
  body += head(K(),"Overall Status") + `
    <div style="display:flex;gap:10px;align-items:stretch;margin-bottom:8px">
      <div style="background:${rag.c};color:#fff;padding:12px 18px;border-radius:6px;font-weight:800;font-size:15px;display:flex;align-items:center">${esc(rag.n)}</div>
      <div style="flex:1;border:1px solid #ccc;border-radius:6px;padding:8px 12px;font-size:11px;line-height:1.6">
        ${esc(rag.d)}${filled(m.ragNote)?`<br><strong>${esc(m.ragNote)}</strong>`:""}
      </div>
    </div>
    ${table(`
      ${row("Planned complete", _rptPct(m.pctPlanned))}
      ${row("Actual complete",  _rptPct(m.pctActual))}`)}`;

  // 3. Earned value \u2014 printed only when the inputs exist
  if(ev.pv || ev.ev || ev.ac){
    const evTable = table(`
      ${row("Planned Value (PV)", ev.pv ? money(ev.pv) : "")}
      ${row("Earned Value (EV)",  ev.evSet ? money(ev.ev) : "")}
      ${row("Actual Cost (AC)",   ev.ac ? money(ev.ac) : "")}
      ${rawRow("Schedule Performance Index (SPI)", ev.spi, ix(ev.spi))}
      ${rawRow("Cost Performance Index (CPI)",     ev.cpi, ix(ev.cpi))}
      ${row("Schedule Variance (SV = EV \u2212 PV)", ev.sv==null ? "" : money(ev.sv))}
      ${row("Cost Variance (CV = EV \u2212 AC)",     ev.cv==null ? "" : money(ev.cv))}`);
    body += sect("Cost & Schedule Performance (Earned Value)", evTable && (evTable +
      `<div style="font-size:9.5px;color:#777;margin-top:4px">Indices are reported to PMBOK convention: 1.00 is on plan, below 1.00 is behind. An index is omitted rather than estimated when an input is missing.</div>`));
  }

  // 4. Milestones
  const ms = window._prjMilestones.filter(x=>filled(x.name));
  body += sect("Milestones & Schedule", grid(
    ["Milestone","Planned","Actual / forecast","Status"],
    ms.map(x=>{
      const late = /late|risk/i.test(x.status||"");
      return [ x.name,
               x.planned ? fmtDate(x.planned) : "",
               x.actual  ? fmtDate(x.actual)  : "",
               filled(x.status) ? {html:`<span style="color:${late?"#C62828":"#2E7D32"};font-weight:600">${esc(x.status)}</span>`, toString:()=>x.status} : "" ];
    })));

  // 5. Risks and issues
  const rk = window._prjRisks.filter(x=>filled(x.title));
  body += sect("Risk & Issue Register", grid(
    ["Title","Type","Impact","Likelihood","Owner","Response"],
    rk.map(x=>[ x.title, x.type,
      filled(x.impact) ? {html:`<span style="color:${/high/i.test(x.impact)?"#C62828":"#333"}">${esc(x.impact)}</span>`, toString:()=>x.impact} : "",
      x.likelihood, x.owner, x.response ])));

  // 6+. The narrative sections, in PMBOK order, each printed only if written.
  // Imported tables print AS TABLES \u2014 the same renderer the other reports use.
  PRJ_SECTIONS.forEach(s=>{
    const txt = (m.sections && m.sections[s.k]) || "";
    if(!filled(txt)) return;
    body += head(K(), s.n) + `<div style="font-size:11px;line-height:1.75">
      ${typeof textWithTablesHTML==="function" ? textWithTablesHTML(txt,{dash:false}) : esc(txt)}
    </div>`;
  });

  // Drawings before photographs: a plan is evidence of scope, a photograph is
  // evidence of work, and they are read in that order.
  if(window._prjPlans.length) body += (typeof _rptPlanSheets==="function" ? _rptPlanSheets(window._prjPlans,"Site Plans & Drawings") : "");
  if(window._prjPhotos.length) body += (typeof _rptPhotoGrid==="function" ? _rptPhotoGrid(window._prjPhotos,"Site Photographs") : "");

  // Signatures \u2014 the same pads and the same printer every other report uses,
  // so an unsigned report simply omits the block rather than printing empty rules.
  if(typeof sigAny==="function" && sigAny(["prj_prep","prj_appr","prj_client"])){
    body += head(K(),"Approval") + (typeof sigRow==="function" ? sigRow([
      ["prj_prep",   m.preparedBy || "Prepared by",          "Project Engineer",       "EJAF Technology"],
      ["prj_appr",   m.approvedBy || "Approved by",          "Projects Manager",       "EJAF Technology"],
      ["prj_client", m.clientRep  || "Client representative", "",                      m.client || ""],
    ]) : "");
  }

  // The standards note belongs in the document, not only in the code: a client
  // reading this should be able to see what it was written against.
  // No standards footnote here either \u2014 same reason as the progress report.

  await openReportPDF("PROJECT_REPORT",
    [m.date?fmtDate(m.date):"", m.client, m.project].filter(Boolean).join(" \u00b7 ") || period,
    body, {project:m.project||"", client:m.client||""});
  toast("Project report ready!");
};

async function _generatePMManual(){
  const m=window._pmMan, items=(window._pmManItems||[]).filter(x=>(x.text||"").trim());
  if(!m.project.trim()) return toast("⚠ Project name is required");
  const bodyHTML=`
    <div class="actions no-print" style="padding:10px;background:#FFF8E1;border:1px solid #FFE082;border-radius:8px;margin-bottom:14px;text-align:center;font-size:13px;color:#7F6000">
      📄 Choose <strong>"Save as PDF"</strong> in the print dialog<br><br>
      <button onclick="window.print()" style="background:#03308B;color:#C9A84C;border:none;padding:10px 24px;border-radius:8px;font-weight:700;cursor:pointer;font-size:13px">🖨️ Print / Save as PDF</button>
      <button onclick="window.close()" style="background:#888;color:white;border:none;padding:10px 20px;border-radius:8px;font-weight:700;cursor:pointer;font-size:13px;margin-left:6px">Close</button>
    </div>
    <div class="ksec"><span class="kbad">01</span><h3>Summary — ${escapeHtml(m.project)}${m.system?` · ${escapeHtml(m.system)}`:""}</h3></div>
    <div class="kr">
      <div class="kc kb"><div class="kl">Project</div><div class="kv" style="font-size:14px">${escapeHtml(m.project)}</div>${m.system?`<div class="ks">${escapeHtml(m.system)}</div>`:""}</div>
      ${items.length?`<div class="kc kg"><div class="kl">Works Performed</div><div class="kv">${items.length}</div><div class="ks">maintenance items</div></div>`:""}
      ${m.from||m.to?`<div class="kc ko"><div class="kl">Period</div><div class="kv" style="font-size:13px">${m.from?fmtDate(m.from):"until"}</div><div class="ks">${m.to?(m.from?"→ ":"")+fmtDate(m.to):"onwards"}</div></div>`:""}
    </div>
    ${items.length?`<div class="ksec"><span class="kbad">02</span><h3>Maintenance Works</h3></div>
    <table><thead><tr><th>Date</th><th>Work performed</th><th>By</th></tr></thead>
    <tbody>${items.map(it=>`<tr><td style="white-space:nowrap">${it.date?fmtDate(it.date):"—"}</td><td>${escapeHtml(it.text)}</td><td>${escapeHtml(it.by||"—")}</td></tr>`).join("")}</tbody></table>`:""}
    ${rptFilled(m.desc)?`<div class="ksec"><span class="kbad">${items.length?"03":"02"}</span><h3>Description</h3></div>
    <div style="font-size:12px;line-height:1.7">${typeof textWithTablesHTML==="function"?textWithTablesHTML(m.desc,{dash:false}):`<div style="white-space:pre-wrap">${escapeHtml(m.desc.trim())}</div>`}</div>`:""}
    ${_rptPhotoGrid(window._pmRptPhotos,"Maintenance Photos")}
    ${typeof _rptPlanSheets==="function"?_rptPlanSheets(window._pmRptPlans,"Site Plans"):""}
    <script>setTimeout(()=>window.print(),500)<\/script>`;
  const period=(m.from||m.to)?`${m.from?fmtDate(m.from):"start"} → ${m.to?fmtDate(m.to):"today"}`:"Manual";
  await openReportPDF("PREVENTIVE_MAINTENANCE",[period,m.project,m.system].filter(Boolean).join(" · "),bodyHTML,{project:m.project||""});
  toast("PM Report ready!");
}

async function _generateIncManual(){
  const m=window._incMan;
  if(!(m.title||"").trim()) return toast("⚠ Title is required");
  const i={...m, deviceSerial:"", photos:window._incManPhotos, notes:""};
  const sev={Low:["#E8F5E9","#2E7D32"],Medium:["#FFF3E0","#E65100"],High:["#FDECEA","#C62828"],Critical:["#F3E5F5","#7B1FA2"]}[i.severity]||["#EEE","#555"];
  const st={Open:["#FDECEA","#C62828"],Investigating:["#FFF3E0","#E65100"],Resolved:["#E8F5E9","#2E7D32"],Closed:["#ECEFF1","#5B6C86"]}[i.status]||["#EEE","#555"];
  const bodyHTML=`
    <div class="actions no-print" style="padding:10px;background:#FFF8E1;border:1px solid #FFE082;border-radius:8px;margin-bottom:14px;text-align:center;font-size:13px;color:#7F6000">
      📄 Choose <strong>"Save as PDF"</strong> in the print dialog<br><br>
      <button onclick="window.print()" style="background:#03308B;color:#C9A84C;border:none;padding:10px 24px;border-radius:8px;font-weight:700;cursor:pointer;font-size:13px">🖨️ Print / Save as PDF</button>
      <button onclick="window.close()" style="background:#888;color:white;border:none;padding:10px 20px;border-radius:8px;font-weight:700;cursor:pointer;font-size:13px;margin-left:6px">Close</button>
    </div>
    <div class="ksec"><span class="kbad">01</span><h3>Incident Overview</h3></div>
    <div style="font-family:'DM Serif Display',serif;font-size:18px;color:#03308B;margin:4px 0 8px">${escapeHtml(i.title)}</div>
    <div style="margin-bottom:10px">${_rptBadge(i.severity,sev[0],sev[1])} &nbsp; ${_rptBadge(i.status,st[0],st[1])}</div>
    ${_rptInfoGrid([["Incident date",[i.date?fmtDate(i.date):"",i.time||""].filter(Boolean).join(" · ")],["Project",i.project],["System",i.system||"Whole project"],
      ["Area",i.area],["Site",i.site],["Device",i.device],
      ["Work started",i.startDate?fmtDate(i.startDate):""],["Work finished",i.endDate?fmtDate(i.endDate):""],["Reported by",i.reportedBy]])}
    ${_rptIncText(i)}
    ${_rptPhotoGrid(i.photos,"Incident Photos")}
    <script>setTimeout(()=>window.print(),500)<\/script>`;
  await openReportPDF("INCIDENT",[i.date?fmtDate(i.date):"Manual",i.project,i.system].filter(Boolean).join(" · "),bodyHTML,{project:i.project||""});
  toast("Incident Report ready!");
}

// v342: label over value, three to a row, and only the filled ones: the incident
// and FM-200 reports printed a "—" box for everything left blank.
function _rptInfoGrid(pairs){
  const on=pairs.filter(p=>rptFilled(p[1])), rows=[];
  for(let i=0;i<on.length;i+=3) rows.push(on.slice(i,i+3));
  return rows.length?`<table style="border-collapse:collapse;width:100%"><tbody>${rows.map(r=>`<tr>${r.map(([l,v],c)=>`<td${c===r.length-1&&r.length<3&&rows.length>1?` colspan="${4-r.length}"`:""} style="border:1px solid #ddd;padding:7px 10px"><div style="font-size:9px;color:#888;text-transform:uppercase;letter-spacing:.6px;font-weight:700">${escapeHtml(l)}</div><div style="font-size:12px;font-weight:600;color:#1B3A6B">${escapeHtml(v)}</div></td>`).join("")}</tr>`).join("")}</tbody></table>`:"";
}
// The incident's written parts, each with its heading only when it was written.
function _rptIncText(i){
  let n=1;
  return [["Description",i.description],["Action Taken",i.actionTaken]].filter(x=>rptFilled(x[1])).map(([t,v])=>`<div class="ksec"><span class="kbad">${String(++n).padStart(2,"0")}</span><h3>${t}</h3></div>
    <div style="font-size:12px;line-height:1.7">${typeof textWithTablesHTML==="function"?textWithTablesHTML(v,{dash:false}):escapeHtml(v)}</div>`).join("");
}
// v342: "All 16 items PASSED" was printed also when some were marked N/A.
// `rows` hold the state; "" when every one of them passed.
function _rptNaLine(states, what){
  const na=states.filter(s=>s==="N/A").length;
  return !na?"":na===states.length?"Not applicable":`${states.length-na} of ${states.length} ${what} passed \u2713 \u00b7 ${na} not applicable`;
}
function _fmInfoGrid(m){
  return _rptInfoGrid([["Client",m.client],["Project / Facility",m.project],["Site / Room",m.site],["Date",m.date?fmtDate(m.date):""],["System",m.system],["Technician",m.technician]]);
}
// v347: a cylinder with any of its boxes filled counts (one with only a weight or a
// pressure was left out), and a column nobody filled is left out. The manufacturing
// date was asked for and never printed.
function _fmCylsUsed(){ return (window._fmCyls||[]).filter(c=>["serial","type","capL","tare","gross","press","mfg","hydro"].some(k=>rptFilled(c[k]))); }
function _fmCylsTable(){
  const cyls=_fmCylsUsed();
  if(!cyls.length) return "";
  const C=[["Serial",c=>escapeHtml(c.serial||"")],["Type",c=>escapeHtml(c.type||"")],["Cap. (L)",c=>c.capL],["Tare (kg)",c=>c.tare],["Gross (kg)",c=>c.gross],
    ["Net agent (kg)",c=>{const v=_fmNet(c);return v===""?"":`<strong>${v}</strong>`;}],["Fill density (kg/L)",c=>_fmDens(c)],["Press. @20\u00b0C (bar)",c=>c.press],
    ["Mfg date",c=>c.mfg?fmtDate(c.mfg):""],["Hydro test",c=>c.hydro?fmtDate(c.hydro):""],["Result",c=>_rptBadge(c.result,"#E8F5E9","#2E7D32")]]
    .filter(([,f])=>cyls.some(c=>rptFilled(f(c))));
  return `<table><thead><tr><th>#</th>${C.map(([h])=>`<th>${h}</th>`).join("")}</tr></thead>
  <tbody>${cyls.map((c,i)=>`<tr><td>${i+1}</td>${C.map(([,f])=>{const v=f(c);return `<td>${rptFilled(v)?v:"\u2014"}</td>`;}).join("")}</tr>`).join("")}</tbody></table>`;
}
const _fmStdBanner=`<div style="background:#FDECEA;border:1px solid #F5C6C0;border-radius:8px;padding:8px 12px;margin:10px 0;font-size:10px;color:#7F1D1D">
  <strong>Standards:</strong> Serviced in accordance with <strong>NFPA 2001</strong> (Standard on Clean Agent Fire Extinguishing Systems) and <strong>ISO 14520</strong>. Acceptance criteria: agent net weight within <strong>−5%</strong> and pressure within <strong>−10%</strong> (temperature-adjusted) of nameplate values — containers outside limits are refilled or replaced.
</div>`;

window.generateFM200Refill=async function(){
  const m=window._fm;
  if(!(m.project||m.client)) return toast("⚠ Enter at least the client or project");
  const cyls=_fmCylsUsed();
  const bodyHTML=`${_fmPrintBar}
    <div class="ksec"><span class="kbad">01</span><h3>FM-200 Refilling Report</h3></div>
    ${_fmInfoGrid(m)} ${_fmStdBanner}
    <div class="ksec"><span class="kbad">02</span><h3>Cylinder Refilling Data (${cyls.length})</h3></div>
    ${_fmCylsTable()||'<div style="color:#888;font-size:12px">No cylinder data entered.</div>'}
    ${rptFilled(m.notes)?`<div class="ksec"><span class="kbad">03</span><h3>Notes / Recommendations</h3></div>
    <div style="font-size:12px;line-height:1.7">${typeof textWithTablesHTML==="function"?textWithTablesHTML(m.notes,{dash:false}):`<div style="white-space:pre-wrap">${escapeHtml(m.notes.trim())}</div>`}</div>`:""}
    ${_rptPhotoGrid(window._fmPhotos,"Photos")}
    ${typeof _rptPlanSheets==="function"?_rptPlanSheets(window._fmPlans,"Site Plans"):""}
    ${sigAny(["fm_eng","fm_rep"])?`<div style="margin-top:26px">${sigRow([
        ["fm_eng", m.technician||m.engName||"Eng.", "Technician", "EJAF Technology"],
        ["fm_rep", m.repName||"Mr.", m.repTitle||"Client representative", m.client||""]])}</div>`:""}
    <script>setTimeout(()=>window.print(),500)<\/script>`;
  await openReportPDF("FM200_REFILLING",[m.date?fmtDate(m.date):"",m.client,m.project].filter(Boolean).join(" · ")||"Manual",bodyHTML,{project:m.project||"",client:m.client||""});
  toast("FM-200 Refilling Report ready!");
};

window.generateFM200Test=async function(){
  const m=window._fm;
  if(!(m.client||m.project)) return toast("⚠ Enter at least the client or project");
  const box="\u2610", tick="\u2611";
  const chkRows=FM_CHK_ITEMS.map(([k,label],i)=>{
    const s=window._fmChk[k].s;
    return `<tr>
      <td style="text-align:center;width:34px">${String(i+1).padStart(2,"0")}</td>
      <td>${label}</td>
      <td style="text-align:center;width:60px;font-size:14px">${s==="Pass"?tick:box}</td>
      <td style="text-align:center;width:60px;font-size:14px">${s==="Fail"?tick:box}</td>
    </tr>`;
  }).join("");
  const fails=FM_CHK_ITEMS.filter(([k])=>window._fmChk[k].s==="Fail").length;
  const K=(()=>{let n=0;return()=>String(++n).padStart(2,"0");})();   // v342: counted, so an empty section leaves no gap
  // Self-hiding: a label with nothing beside it used to print an empty ruled
  // strip, which reads to a client as a question the engineer failed to answer.
  const infoRow=(l,v)=> rptFilled(v) ? `<tr><td style="border:1px solid #ccc;background:#F0F4FA;padding:6px 10px;font-weight:700;font-size:11px;width:42%">${l}</td><td style="border:1px solid #ccc;padding:6px 10px;font-size:12px">${v}</td></tr>` : "";
  const bodyHTML=`${_fmPrintBar}
    <div style="border:1.5px solid #1B3A6B;border-radius:8px;padding:10px 14px;margin-bottom:12px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px">
      <div>
        <div style="font-family:'DM Serif Display',serif;font-size:18px;color:#03308B">TEST REPORT</div>
        <div style="font-size:12px;font-weight:700;color:#B71C1C">FM200 FIRE SUPPRESSION SYSTEM</div>
      </div>
      <table style="border-collapse:collapse;font-size:11px">
        ${m.reference?`<tr><td style="padding:2px 8px;font-weight:700;color:#555">Reference</td><td style="padding:2px 8px">${escapeHtml(m.reference)}</td></tr>`:""}
        ${m.date?`<tr><td style="padding:2px 8px;font-weight:700;color:#555">Date of Report</td><td style="padding:2px 8px">${fmtDate(m.date)}</td></tr>`:""}
        ${m.time?`<tr><td style="padding:2px 8px;font-weight:700;color:#555">Test Time</td><td style="padding:2px 8px">${escapeHtml(m.time)}</td></tr>`:""}
      </table>
    </div>
    <div class="ksec"><span class="kbad">${K()}</span><h3>Client Information</h3></div>
    <table style="border-collapse:collapse;width:100%">
      ${infoRow("Company",escapeHtml(m.client))}
      ${infoRow("Location",escapeHtml([m.project,m.site].filter(Boolean).join(" \u2014 ")))}${""/* v347: the project too, as in the other test reports */}
      ${infoRow("Representative",escapeHtml(m.representative))}
    </table>
    ${[m.panelMfr,m.panelModel,m.cylModel,m.agentWt,m.installDate].some(rptFilled)?`<div class="ksec"><span class="kbad">${K()}</span><h3>System Information</h3></div>
    <table style="border-collapse:collapse;width:100%">
      ${infoRow("Panel Manufacturer",escapeHtml(m.panelMfr))}
      ${infoRow("Model",escapeHtml(m.panelModel))}
      ${infoRow("Cylinder Model",escapeHtml(m.cylModel))}
      ${infoRow("FM200 Clean Agent Weight",escapeHtml(m.agentWt))}
      ${infoRow("Installation Date",m.installDate?fmtDate(m.installDate):"")}
    </table>`:""}
    <div class="ksec"><span class="kbad">${K()}</span><h3>Check List Report</h3></div>
    <table><thead><tr><th style="width:34px">No.</th><th>Description</th><th style="width:60px">PASS</th><th style="width:60px">FAIL</th></tr></thead>
    <tbody>${chkRows}</tbody></table>
    <div style="margin-top:6px;font-size:11px;font-weight:700;color:${fails?'#C62828':'#2E7D32'}">${fails?fails+" item(s) FAILED — corrective action required":"All 12 items PASSED \u2713"}</div>
    ${rptFilled(m.resultText)?`<div class="ksec"><span class="kbad">${K()}</span><h3>Result of Test</h3></div>
    <div style="border:1px solid #ccc;border-radius:8px;padding:12px;font-size:12px;line-height:1.8">${typeof textWithTablesHTML==="function"?textWithTablesHTML(m.resultText,{dash:false}):`<div style="white-space:pre-wrap">${escapeHtml(m.resultText.trim())}</div>`}</div>`:""}
    ${rptFilled(m.notes)?`<div class="ksec"><span class="kbad">＋</span><h3>Notes &amp; Recommendations</h3></div>
    <div style="border:1px solid #ccc;border-radius:8px;padding:12px;font-size:12px;line-height:1.8">${textWithTablesHTML(m.notes,{dash:false})}</div>`:""}
    ${cylsBlock()}
    ${_rptPhotoGrid(window._fmPhotos,"Photos")}
    ${typeof _rptPlanSheets==="function"?_rptPlanSheets(window._fmPlans,"Site Plans"):""}
    ${sigAny(["fm_eng","fm_rep"])?`<div class="ksec"><span class="kbad">${K()}</span><h3>Report Approval</h3></div>
    ${sigRow([["fm_eng", m.engName||"Eng.", "Technical Engineer", "EJAF Technology"],
              ["fm_rep", m.repName||"Mr.", m.repTitle||"", m.client||""]])}`:""}
    <div style="margin-top:14px;border:1px solid #ddd;border-radius:8px;padding:10px 12px;display:flex;gap:14px;align-items:center">
      <div style="flex:1;font-size:10px;font-style:italic;color:#555;line-height:1.7">The test and check report have been conducted by EJAF's competent engineers on the dates mentioned above. This report is made for the purpose of protecting the tangible and intangible components of the FM200 cylinders in compliance with the applicable standards ISO 14520 and NFPA 2001.</div>
      <div style="font-size:10px;font-style:italic;font-weight:700;color:#333;white-space:nowrap">Reference Standards<br>ISO 14520 · NFPA 2001</div>
    </div>
    <script>setTimeout(()=>window.print(),500)<\/script>`;
  function cylsBlock(){
    const cyls=_fmCylsUsed();
    return cyls.length?`<div class="ksec"><span class="kbad">＋</span><h3>Cylinder Weight &amp; Pressure Verification (${cyls.length})</h3></div>${_fmCylsTable()}`:"";
  }
  await openReportPDF("FM200_TEST",[m.date?fmtDate(m.date):"",m.client].filter(Boolean).join(" · ")||"Manual",bodyHTML,{project:m.project||"",client:m.client||""});
  toast("FM-200 Test Report ready!");
};

window.generateSystemReport=async function(){
  const tpl=sysTemplate(window._srTpl), m=window._sr;
  if(!(m.client||m.project)) return toast("⚠ Enter at least the client or project");
  const box="\u2610", tick="\u2611";
  const blocks=_srBlocks(tpl);
  const subsAll=tpl.multi?window._srSubs.map(id=>elvSub(id)).filter(Boolean):[];
  const subOrder=ELV_SUBS.map(s=>s.id);
  let devs=window._srDevs.filter(d=>d.name||d.serial||d.model);
  // Group the inventory by sub-system so each discipline reads as one block
  if(tpl.multi) devs=devs.slice().sort((a,b)=>subOrder.indexOf(a.sub)-subOrder.indexOf(b.sub));
  const devFail=devs.filter(d=>d.result==="Fail").length;
  const chkFail=blocks.reduce((t,bk)=>t+bk.items.filter((_,i)=>_srChkState(bk.key,i).s==="Fail").length,0);
  // v342: an item marked N/A was not assessed
  const chkTotal=blocks.reduce((t,bk)=>t+bk.items.filter((_,i)=>_srChkState(bk.key,i).s!=="N/A").length,0);
  const ifaces=tpl.multi?elvInterfaces(window._srSubs):[];
  const intRows=tpl.multi
    ? ifaces.map(x=>{const st=_srIntState(x.a+">"+x.b), Ax=elvSub(x.a), Bx=elvSub(x.b);
        return {pair:(Ax?Ax.name.split(" / ")[0]:x.a)+" → "+(Bx?Bx.name.split(" / ")[0]:x.b),d:x.d,s:st.s,r:st.r};})
        .concat(window._srIntX.filter(x=>(x.d||"").trim()).map(x=>({pair:"Custom",d:x.d,s:x.s,r:x.r})))
    : [];
  const intFail=intRows.filter(r=>r.s==="Fail").length;
  // Section numbers are counted so the integrated report can add sections
  const K=(()=>{let n=0;return()=>String(++n).padStart(2,"0");})();
  // Self-hiding: a label with nothing beside it used to print an empty ruled
  // strip, which reads to a client as a question the engineer failed to answer.
  const infoRow=(l,v)=> rptFilled(v) ? `<tr><td style="border:1px solid #ccc;background:#F0F4FA;padding:6px 10px;font-weight:700;font-size:11px;width:42%">${l}</td><td style="border:1px solid #ccc;padding:6px 10px;font-size:12px">${v}</td></tr>` : "";

  const bodyHTML=`${_fmPrintBar}
    <div style="border:1.5px solid #1B3A6B;border-radius:8px;padding:10px 14px;margin-bottom:12px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px">
      <div>
        <div style="font-family:'DM Serif Display',serif;font-size:18px;color:#03308B">INSPECTION &amp; TEST REPORT</div>
        <div style="font-size:12px;font-weight:700;color:${tpl.color}">${tpl.icon} ${escapeHtml(tpl.name.toUpperCase())}</div>
      </div>
      <table style="border-collapse:collapse;font-size:11px">
        ${m.reference?`<tr><td style="padding:2px 8px;font-weight:700;color:#555">Reference</td><td style="padding:2px 8px">${escapeHtml(m.reference)}</td></tr>`:""}
        ${m.date?`<tr><td style="padding:2px 8px;font-weight:700;color:#555">Date of Report</td><td style="padding:2px 8px">${fmtDate(m.date)}</td></tr>`:""}
        ${m.time?`<tr><td style="padding:2px 8px;font-weight:700;color:#555">Test Time</td><td style="padding:2px 8px">${escapeHtml(m.time)}</td></tr>`:""}
      </table>
    </div>
    <div class="ksec"><span class="kbad">${K()}</span><h3>Client Information</h3></div>
    <table style="border-collapse:collapse;width:100%">
      ${infoRow("Company",escapeHtml(m.client))}
      ${infoRow("Location",escapeHtml([m.project,m.site].filter(Boolean).join(" — ")))}
      ${infoRow("Representative",escapeHtml(m.representative))}
    </table>
    ${tpl.fields.some(f=>rptFilled((m.fields||{})[f.k]))?`<div class="ksec"><span class="kbad">${K()}</span><h3>${tpl.multi?"Integration Platform":"System Information"}</h3></div>
    <table style="border-collapse:collapse;width:100%">
      ${tpl.fields.map(f=>infoRow(escapeHtml(f.l),escapeHtml((m.fields||{})[f.k]||""))).join("")}
    </table>`:""}
    ${tpl.multi?`<div class="ksec"><span class="kbad">${K()}</span><h3>Scope of Report — Sub-systems Covered</h3></div>
    <table><thead><tr><th style="width:32px">No.</th><th>Sub-system</th><th style="width:92px">Classification</th><th>Governing standards</th><th style="width:44px">Items</th></tr></thead>
    <tbody>${subsAll.length?subsAll.map((s,i)=>`<tr>
      <td style="text-align:center">${String(i+1).padStart(2,"0")}</td>
      <td><strong>${escapeHtml(s.name)}</strong></td>
      <td style="font-size:10px">${s.sup?"Supporting service":"ELV discipline"}</td>
      <td style="font-size:9px;line-height:1.5">${escapeHtml(chkGroup(s.id).standards||"")}</td>
      <td style="text-align:center">${getSysCheckItems(s.id).length}</td></tr>`).join("")
      :`<tr><td colspan="5" style="text-align:center;font-size:11px">No sub-system selected — common infrastructure only</td></tr>`}</tbody></table>
    <div style="margin-top:5px;font-size:10px;font-style:italic;color:#555">Any ELV sub-system not listed above was <strong>not</strong> inspected and is outside the scope of this report.</div>`:""}
    ${devs.length?`<div class="ksec"><span class="kbad">${K()}</span><h3>Device Inventory &amp; Test Results (${devs.length})</h3></div>
    <table><thead><tr><th style="width:32px">No.</th><th>Device</th>${tpl.multi?`<th style="width:92px">Sub-system</th>`:""}<th>Model</th><th>Serial</th><th>Location</th><th style="width:48px">PASS</th><th style="width:48px">FAIL</th><th>Remarks</th></tr></thead>
    <tbody>${devs.map((d,i)=>`<tr>
      <td style="text-align:center">${String(i+1).padStart(2,"0")}</td>
      <td><strong>${escapeHtml(d.name||"—")}</strong></td>${tpl.multi?`<td style="font-size:9.5px">${elvSub(d.sub)?escapeHtml(elvSub(d.sub).name.split(" / ")[0]):"—"}</td>`:""}<td style="font-size:10px">${escapeHtml(d.model||"—")}</td>
      <td style="font-size:10px">${escapeHtml(d.serial||"")}</td><td style="font-size:10px">${escapeHtml(d.location||"")}</td>
      <td style="text-align:center;font-size:14px">${d.result==="Pass"?tick:box}</td>
      <td style="text-align:center;font-size:14px">${d.result==="Fail"?tick:box}</td>
      <td style="font-size:10px">${escapeHtml(d.remark||(d.result==="N/A"?"N/A":""))}</td></tr>`).join("")}</tbody></table>
    <div style="margin-top:5px;font-size:11px;font-weight:700;color:${devFail?"#C62828":"#2E7D32"}">${devFail?`${devFail} device(s) FAILED`:(_rptNaLine(devs.map(d=>d.result),"devices")||`All ${devs.length} device(s) passed \u2713`)}</div>`:""}
    ${blocks.map(bk=>{const bFail=bk.items.filter((_,i)=>_srChkState(bk.key,i).s==="Fail").length;
      return `<div class="ksec"><span class="kbad">${K()}</span><h3>${tpl.multi?escapeHtml(bk.name)+" — Check List":"Inspection Check List"}</h3></div>
    ${tpl.multi?`<div style="font-size:9px;color:#555;font-style:italic;margin:-2px 0 6px;line-height:1.5">${escapeHtml(chkGroup(bk.key).standards||"")}</div>`:""}
    <table><thead><tr><th style="width:32px">No.</th><th>Description</th><th style="width:48px">PASS</th><th style="width:48px">FAIL</th><th>Remarks</th></tr></thead>
    <tbody>${bk.items.map((it,i)=>{const st=_srChkState(bk.key,i);
      return `<tr><td style="text-align:center">${String(i+1).padStart(2,"0")}</td>
        <td style="font-size:11px">${escapeHtml(it)}</td>
        <td style="text-align:center;font-size:14px">${st.s==="Pass"?tick:box}</td>
        <td style="text-align:center;font-size:14px">${st.s==="Fail"?tick:box}</td>
        <td style="font-size:10px">${escapeHtml(st.r||(st.s==="N/A"?"N/A":""))}</td></tr>`;}).join("")}</tbody></table>
    <div style="margin-top:5px;font-size:11px;font-weight:700;color:${bFail?"#C62828":"#2E7D32"}">${bFail?`${bFail} of ${bk.items.length} item(s) FAILED — corrective action required`:(_rptNaLine(bk.items.map((_,i)=>_srChkState(bk.key,i).s),"items")||`all ${bk.items.length} items PASSED \u2713`)}</div>`;}).join("")}
    ${tpl.multi?`<div class="ksec"><span class="kbad">${K()}</span><h3>Integration Verification Matrix</h3></div>
    <table><thead><tr><th style="width:32px">No.</th><th style="width:150px">Interface</th><th>Verified function</th><th style="width:48px">PASS</th><th style="width:48px">FAIL</th><th>Remarks</th></tr></thead>
    <tbody>${intRows.length?intRows.map((r,i)=>`<tr>
      <td style="text-align:center">${String(i+1).padStart(2,"0")}</td>
      <td style="font-size:9.5px;font-weight:700">${escapeHtml(r.pair)}</td>
      <td style="font-size:11px">${escapeHtml(r.d)}</td>
      <td style="text-align:center;font-size:14px">${r.s==="Pass"?tick:box}</td>
      <td style="text-align:center;font-size:14px">${r.s==="Fail"?tick:box}</td>
      <td style="font-size:10px">${escapeHtml(r.r||(r.s==="N/A"?"N/A":""))}</td></tr>`).join("")
      :`<tr><td colspan="6" style="text-align:center;font-size:11px">No cross-system interfaces within the reported scope</td></tr>`}</tbody></table>
    <div style="margin-top:5px;font-size:11px;font-weight:700;color:${intFail?"#C62828":"#2E7D32"}">${intFail?`${intFail} interface(s) FAILED — cause &amp; effect requires correction`:intRows.length?(_rptNaLine(intRows.map(r=>r.s),"interfaces")||`all ${intRows.length} interfaces verified \u2713`):"Not applicable"}</div>
    <div class="ksec"><span class="kbad">${K()}</span><h3>Consolidated Result</h3></div>
    <table style="border-collapse:collapse;width:100%">
      ${infoRow("Sub-systems inspected",String(subsAll.length))}
      ${infoRow("Check items assessed",String(chkTotal))}
      ${infoRow("Items failed",`<span style="font-weight:700;color:${chkFail?"#C62828":"#2E7D32"}">${chkFail}</span>`)}
      ${infoRow("Devices assessed",String(devs.filter(d=>d.result!=="N/A").length))}
      ${infoRow("Devices failed",`<span style="font-weight:700;color:${devFail?"#C62828":"#2E7D32"}">${devFail}</span>`)}
      ${infoRow("Interfaces verified",String(intRows.filter(r=>r.s==="Pass").length))}
      ${infoRow("Interfaces failed",`<span style="font-weight:700;color:${intFail?"#C62828":"#2E7D32"}">${intFail}</span>`)}
    </table>`:""}
    ${rptFilled(m.resultText)?`<div class="ksec"><span class="kbad">${K()}</span><h3>Result of Test</h3></div>
    <div style="border:1px solid #ccc;border-radius:8px;padding:12px;font-size:12px;line-height:1.8">${typeof textWithTablesHTML==="function"?textWithTablesHTML(m.resultText,{dash:false}):`<div style="white-space:pre-wrap">${escapeHtml(m.resultText.trim())}</div>`}</div>`:""}
    ${_rptPhotoGrid(window._srPhotos,"Photos")}
    ${typeof _rptPlanSheets==="function"?_rptPlanSheets(window._srPlans,"Site Plans"):""}
    ${sigAny(["sr_eng","sr_rep"])?`<div class="ksec"><span class="kbad">${K()}</span><h3>Report Approval</h3></div>
    ${sigRow([["sr_eng", m.engName||m.technician||"Eng.", "Technical Engineer", "EJAF Technology"],
              ["sr_rep", m.repName||m.representative||"Mr.", m.repTitle||"", m.client||""]])}`:""}
    <div style="margin-top:14px;border:1px solid #ddd;border-radius:8px;padding:10px 12px;display:flex;gap:14px;align-items:center">
      <div style="flex:1;font-size:10px;font-style:italic;color:#555;line-height:1.7">This inspection and test report has been carried out by EJAF's competent engineers on the date stated above, in accordance with the applicable international standards for ${tpl.multi?`the ${subsAll.length} sub-system(s) recorded in the Scope of Report`:"this system"}.</div>
      <div style="font-size:9px;font-style:italic;font-weight:700;color:#333;max-width:200px;line-height:1.6">Reference Standards<br><span style="font-weight:500">${escapeHtml(tpl.standards)}${tpl.multi?`<br><br>Each sub-system was assessed against its own governing standards, stated in the Scope of Report table and above every check list.`:""}</span></div>
    </div>
    <script>setTimeout(()=>window.print(),500)<\/script>`;

  const type={cctv:"CCTV_REPORT",fire:"FIRE_ALARM_REPORT",acs:"ACCESS_CONTROL_REPORT",ids:"INTRUSION_REPORT",net:"NETWORK_REPORT",elv:"ELV_REPORT",elvi:"ELV_INTEGRATED_REPORT"}[tpl.id]||"SYSTEM_REPORT";
  await openReportPDF(type,[m.date?fmtDate(m.date):"",m.client,m.project].filter(Boolean).join(" · ")||"Manual",bodyHTML,{project:m.project||"",client:m.client||""});
  toast(`${tpl.multi?"ELV Integrated":tpl.name.split(" ")[0]} report ready!`);
};

// ── Document body ───────────────────────────────────────────────────────
const _hdEsc = (v)=>escapeHtml(v==null?"":String(v));
const _hdDash = (v)=>{ const s=String(v==null?"":v).trim(); return s?escapeHtml(s):"—"; };
// One request's verdict from the shared SLA engine (v276), for the dossier.
function _hdSlaCell(r){
  const e=(typeof slaEval==="function")?slaEval(r):null;
  if(!e || e.level==="unknown") return "";
  if(e.voided) return `<span style="color:#546E7A">closed \u2014 not scored</span>`;
  if(e.open) return e.level==="breached" ? `<strong style="color:#C62828">\u2716 breached \u2014 open</strong>` : `<span style="color:#1565C0">open \u2014 within time</span>`;
  const ok=e.level!=="breached";
  return `<strong style="color:${ok?"#2E7D32":"#C62828"}">${ok?"\u2714 met":"\u2716 breached"}</strong>${e.completion.hrs!=null?` \u00b7 ${e.completion.hrs} h`:""}`;
}
// v347: fmtDays gives a part of a day its unit already: "24d 6h days", "44d 4h day equivalent".
function _hdDays(n){ const t=fmtDays(n); return /^[\d.]+\u00bd?$/.test(t) ? t+(t==="1"?" day":" days") : t; }
function _hdRow(l,v){
  return !rptFilled(v)?"":`<tr><td style="padding:6px 10px;border:1px solid #D6E4F0;background:#F5F8FC;font-weight:700;width:36%">${l}</td>
              <td style="padding:6px 10px;border:1px solid #D6E4F0">${v}</td></tr>`;
}
// Every numbered section opens a new page, so the cover and contents keep
// page one to themselves.
function _hdHead(no,title){
  return `<div class="ksec" style="page-break-before:always">
    <span class="kbad">${no}</span><h3>${escapeHtml(title)}</h3></div>`;
}
function _hdEmpty(what){
  return `<div style="padding:14px;border:1px dashed #C9D3E4;border-radius:8px;color:#6B7B8F;font-style:italic">No ${escapeHtml(what)} recorded for this project in the stated period.</div>`;
}

function buildHandoverBody(){
  const D = hdCollect();
  const secs = hdSections(D);
  const m = D.m;
  const period = (D.from||D.to) ? `${D.from?fmtDate(D.from):"start"} \u2192 ${D.to?fmtDate(D.to):"date"}` : "Full project history";
  const S = (id)=>secs.find(x=>x.id===id);
  let body = "";

  // ── Cover ──
  body += `<div style="border:2px solid #03308B;border-radius:10px;padding:22px;margin-bottom:16px;text-align:center">
    <div style="font-size:11px;letter-spacing:3px;color:#6B7B8F;font-weight:700">PROJECT HANDOVER DOSSIER</div>
    <div style="font-size:22px;font-weight:700;color:#03308B;margin:10px 0 4px">${_hdDash(D.pname)}</div>
    ${D.client?`<div style="font-size:13px;color:#1B2A44">${_hdEsc(D.client)}</div>`:""}
    <div style="margin-top:14px;font-size:11px;color:#6B7B8F;line-height:1.9">
      Period covered: <strong style="color:#1B2A44">${escapeHtml(period)}</strong><br>
      ${m.contractRef?`Contract reference: <strong style="color:#1B2A44">${_hdEsc(m.contractRef)}</strong><br>`:""}
      Compiled from the live operational record held in Gir\u00eak.
    </div>
  </div>`;

  // ── Contents ──
  body += `<div class="ksec"><span class="kbad">\u2630</span><h3>Contents</h3></div>
  <table style="border-collapse:collapse;width:100%">
    ${secs.map(s=>`<tr>
      <td style="padding:5px 10px;border:1px solid #D6E4F0;width:44px;text-align:center;font-weight:700;color:#03308B">${s.no}</td>
      <td style="padding:5px 10px;border:1px solid #D6E4F0">${escapeHtml(s.title)}</td></tr>`).join("")}
    <tr><td style="padding:5px 10px;border:1px solid #D6E4F0;text-align:center;font-weight:700;color:#03308B">\u270e</td>
        <td style="padding:5px 10px;border:1px solid #D6E4F0">Declaration &amp; Acceptance</td></tr>
  </table>`;

  // ── 1. Particulars ──
  if(S("particulars")){
    const s=S("particulars");
    const pct = D.est ? Math.round(D.hours/D.est*100) : null;
    body += _hdHead(s.no,s.title) + `<table style="border-collapse:collapse;width:100%">
      ${_hdRow("Client",           _hdDash(D.client))}
      ${_hdRow("Project",          _hdDash(D.pname))}
      ${_hdRow("Department",       _hdDash(D.proj&&D.proj.dept))}
      ${_hdRow("Current status",   _hdDash(D.proj&&D.proj.status))}
      ${_hdRow("Period covered",   escapeHtml(period))}
      ${m.contractRef?_hdRow("Contract reference", _hdEsc(m.contractRef)):""}
      ${_hdRow("Areas &amp; sites", D.areas.length
          ? D.areas.map(a=>`<strong>${escapeHtml(a.name)}</strong>${(a.sites||[]).length?" \u2014 "+(a.sites||[]).map(x=>escapeHtml(x.name)).join(", "):""}`).join("<br>")
          : "\u2014")}
      ${_hdRow("Estimated man-hours", D.est?`${fmtHM(D.est)} (${_hdDays(D.est/9)} at 9 man-hours a day)`:"\u2014")}
      ${_hdRow("Recorded man-hours",  `${fmtHM(D.hours)}${pct!=null?` \u2014 <strong style="color:${pct>100?"#C62828":"#2E7D32"}">${pct}% of estimate</strong>`:""}`)}
      ${_hdRow("Work entries",     String(D.entries.length))}
      ${_hdRow("Devices on register", String(D.devices.length))}
    </table>
    ${rptFilled(m.notes)?`<div style="margin-top:10px;padding:10px 12px;border-left:3px solid #C9A84C;background:#FFFDF5;font-size:11px;line-height:1.7">${typeof textWithTablesHTML==="function"?textWithTablesHTML(m.notes,{dash:false}):_hdEsc(m.notes)}</div>`:""}`;
  }

  // ── 2. Conformity — the centrepiece ──
  if(S("conformity")){
    const s=S("conformity");
    body += _hdHead(s.no,s.title) + `
    <p style="font-size:11px;line-height:1.7;margin-bottom:9px">The sub-systems below are those present on this project's asset register. Each was maintained and inspected against the standards stated beside it.</p>
    <table style="border-collapse:collapse;width:100%">
      <thead><tr>
        <th style="padding:6px 9px;border:1px solid #D6E4F0;background:#03308B;color:#fff;width:34px">#</th>
        <th style="padding:6px 9px;border:1px solid #D6E4F0;background:#03308B;color:#fff;text-align:left">Sub-system</th>
        <th style="padding:6px 9px;border:1px solid #D6E4F0;background:#03308B;color:#fff;width:52px">Devices</th>
        <th style="padding:6px 9px;border:1px solid #D6E4F0;background:#03308B;color:#fff;text-align:left">Governing standards</th>
      </tr></thead>
      <tbody>${D.subs.length ? D.subs.map((x,i)=>`<tr>
        <td style="padding:6px 9px;border:1px solid #D6E4F0;text-align:center">${String(i+1).padStart(2,"0")}</td>
        <td style="padding:6px 9px;border:1px solid #D6E4F0"><strong>${escapeHtml(x.label)}</strong></td>
        <td style="padding:6px 9px;border:1px solid #D6E4F0;text-align:center">${x.count}</td>
        <td style="padding:6px 9px;border:1px solid #D6E4F0;font-size:9.5px;line-height:1.5">${x.sub?escapeHtml(chkGroup(x.sub.id).standards||""):"<em>Not an ELV discipline \u2014 no standard mapped</em>"}</td>
      </tr>`).join("") : `<tr><td colspan="4" style="padding:10px;border:1px solid #D6E4F0;text-align:center;font-style:italic;color:#6B7B8F">No devices are registered against this project, so no sub-system can be certified.</td></tr>`}</tbody>
    </table>
    <div style="margin-top:8px;font-size:10px;font-style:italic;color:#555;line-height:1.6">Any sub-system not listed above is not part of this handover and was not inspected.</div>`;
  }

  // ── 3. Asset register, grouped by sub-system ──
  if(S("assets")){
    const s=S("assets");
    body += _hdHead(s.no,s.title);
    if(!D.devices.length){ body += _hdEmpty("devices"); }
    else {
      D.subs.forEach(grp=>{
        const rows = D.devices.filter(d=>{
          const sub=elvSubForName(d.system);
          return (sub?sub.id:("other:"+String(d.system||"Unclassified").trim()))===grp.key;
        });
        body += `<div style="font-weight:700;color:#03308B;font-size:12px;margin:12px 0 5px">${escapeHtml(grp.label)} <span style="font-weight:400;color:#6B7B8F">(${rows.length})</span></div>
        <table style="border-collapse:collapse;width:100%">
          <thead><tr>
            <th style="padding:6px 9px;border:1px solid #D6E4F0;background:#03308B;color:#fff;text-align:left">#</th><th style="padding:6px 9px;border:1px solid #D6E4F0;background:#03308B;color:#fff;text-align:left">Device</th><th style="padding:6px 9px;border:1px solid #D6E4F0;background:#03308B;color:#fff;text-align:left">Model</th>
            <th style="padding:6px 9px;border:1px solid #D6E4F0;background:#03308B;color:#fff;text-align:left">Serial</th><th style="padding:6px 9px;border:1px solid #D6E4F0;background:#03308B;color:#fff;text-align:left">Location</th>
            <th style="padding:6px 9px;border:1px solid #D6E4F0;background:#03308B;color:#fff;text-align:left">Installed</th><th style="padding:6px 9px;border:1px solid #D6E4F0;background:#03308B;color:#fff;text-align:left">Status</th>
          </tr></thead>
          <tbody>${rows.map((d,i)=>`<tr>
            <td style="padding:6px 9px;border:1px solid #D6E4F0">${String(i+1).padStart(2,"0")}</td>
            <td style="padding:6px 9px;border:1px solid #D6E4F0"><strong>${_hdDash(d.deviceName)}</strong></td>
            <td style="padding:6px 9px;border:1px solid #D6E4F0">${_hdDash(d.model)}</td>
            <td style="padding:6px 9px;border:1px solid #D6E4F0">${_hdDash(d.serialNumber)}</td>
            <td style="padding:6px 9px;border:1px solid #D6E4F0">${_hdDash([d.area,d.site].filter(Boolean).join(" \u203a "))}</td>
            <td style="padding:6px 9px;border:1px solid #D6E4F0">${d.installDate?escapeHtml(fmtDate(d.installDate)):"\u2014"}</td>
            <td style="padding:6px 9px;border:1px solid #D6E4F0">${_hdDash(d.status)}</td></tr>`).join("")}</tbody>
        </table>`;
      });
    }
  }

  // ── 4. Preventive maintenance record ──
  if(S("pm")){
    const s=S("pm");
    body += _hdHead(s.no,s.title);
    if(!D.pms.length){ body += _hdEmpty("preventive maintenance schedules"); }
    else {
      body += `<table style="border-collapse:collapse;width:100%">
        <thead><tr>
          <th style="padding:6px 9px;border:1px solid #D6E4F0;background:#03308B;color:#fff;text-align:left">#</th><th style="padding:6px 9px;border:1px solid #D6E4F0;background:#03308B;color:#fff;text-align:left">Schedule</th><th style="padding:6px 9px;border:1px solid #D6E4F0;background:#03308B;color:#fff;text-align:left">System</th>
          <th style="padding:6px 9px;border:1px solid #D6E4F0;background:#03308B;color:#fff;text-align:left">Every</th><th style="padding:6px 9px;border:1px solid #D6E4F0;background:#03308B;color:#fff;text-align:left">Last done</th><th style="padding:6px 9px;border:1px solid #D6E4F0;background:#03308B;color:#fff;text-align:left">Next due</th><th style="padding:6px 9px;border:1px solid #D6E4F0;background:#03308B;color:#fff;text-align:left">Round</th>
        </tr></thead>
        <tbody>${D.pms.map((p,i)=>{
          const units=(typeof _pmUnitsOf==="function")?_pmUnitsOf(p):[];
          const done =(typeof _pmRoundDone==="function")?_pmRoundDone(p):[];
          const due  =(typeof pmNextDue==="function")?pmNextDue(p):"";
          return `<tr>
            <td style="padding:6px 9px;border:1px solid #D6E4F0">${String(i+1).padStart(2,"0")}</td>
            <td style="padding:6px 9px;border:1px solid #D6E4F0"><strong>${_hdDash(p.title)}</strong></td>
            <td style="padding:6px 9px;border:1px solid #D6E4F0">${_hdDash(typeof _pmSysOf==="function"?_pmSysOf(p):p.system)}</td>
            <td style="padding:6px 9px;border:1px solid #D6E4F0">${p.freqDays?escapeHtml(p.freqDays+" days"):"\u2014"}</td>
            <td style="padding:6px 9px;border:1px solid #D6E4F0">${p.lastDone?escapeHtml(fmtDate(p.lastDone)):"\u2014"}</td>
            <td style="padding:6px 9px;border:1px solid #D6E4F0">${due?escapeHtml(fmtDate(due)):"\u2014"}</td>
            <td style="padding:6px 9px;border:1px solid #D6E4F0">${units.length?`${done.length}/${units.length} sites`:"single"}</td></tr>`;
        }).join("")}</tbody></table>`;
    }
  }

  // ── 5. Incident log ──
  if(S("incidents")){
    const s=S("incidents");
    body += _hdHead(s.no,s.title);
    if(!D.incidents.length){ body += _hdEmpty("incidents"); }
    else {
      const open=D.incidents.filter(i=>!["resolved","closed"].includes(String(i.status||"Open").toLowerCase())).length;   // v342: a resolved incident is not open, as on the dashboard
      body += `<table style="border-collapse:collapse;width:100%">
        <thead><tr>
          <th style="padding:6px 9px;border:1px solid #D6E4F0;background:#03308B;color:#fff;text-align:left">#</th><th style="padding:6px 9px;border:1px solid #D6E4F0;background:#03308B;color:#fff;text-align:left">Date</th><th style="padding:6px 9px;border:1px solid #D6E4F0;background:#03308B;color:#fff;text-align:left">System</th>
          <th style="padding:6px 9px;border:1px solid #D6E4F0;background:#03308B;color:#fff;text-align:left">Title</th><th style="padding:6px 9px;border:1px solid #D6E4F0;background:#03308B;color:#fff;text-align:left">Severity</th><th style="padding:6px 9px;border:1px solid #D6E4F0;background:#03308B;color:#fff;text-align:left">Status</th>
        </tr></thead>
        <tbody>${D.incidents.map((x,i)=>`<tr>
          <td style="padding:6px 9px;border:1px solid #D6E4F0">${String(i+1).padStart(2,"0")}</td>
          <td style="padding:6px 9px;border:1px solid #D6E4F0">${x.date?escapeHtml(fmtDate(x.date)):"\u2014"}</td>
          <td style="padding:6px 9px;border:1px solid #D6E4F0">${_hdDash(x.system)}</td>
          <td style="padding:6px 9px;border:1px solid #D6E4F0">${_hdDash(x.title)}</td>
          <td style="padding:6px 9px;border:1px solid #D6E4F0">${_hdDash(x.severity)}</td>
          <td style="padding:6px 9px;border:1px solid #D6E4F0">${_hdDash(x.status)}</td></tr>`).join("")}</tbody></table>
      <div style="margin-top:6px;font-size:11px;font-weight:700;color:${open?"#C62828":"#2E7D32"}">${open?`${open} incident(s) remain open at the date of this dossier.`:"All recorded incidents are resolved or closed."}</div>`;
    }
  }

  // ── 6. Work record summary ──
  if(S("worklog")){
    const s=S("worklog");
    const cats=Object.entries(D.byCat).sort((a,b)=>b[1]-a[1]);
    const emps=Object.entries(D.byEmp).sort((a,b)=>b[1]-a[1]);
    body += _hdHead(s.no,s.title);
    if(!D.entries.length){ body += _hdEmpty("work entries"); }
    else {
      body += `<table style="border-collapse:collapse;width:100%;margin-bottom:12px">
        ${_hdRow("Entries in period", String(D.entries.length))}
        ${_hdRow("Total man-hours",   fmtHM(D.hours))}
        ${_hdRow("Day equivalent",    _hdDays(D.hours/9)+" at 9 man-hours a day")}
        ${_hdRow("Engineers involved",String(emps.length))}
      </table>
      <div style="font-weight:700;color:#03308B;font-size:12px;margin:10px 0 5px">By work category</div>
      <table style="border-collapse:collapse;width:100%">
        <thead><tr><th style="padding:6px 9px;border:1px solid #D6E4F0;background:#03308B;color:#fff;text-align:left">Category</th><th style="padding:6px 9px;border:1px solid #D6E4F0;background:#03308B;color:#fff;text-align:left">Man-hours</th><th style="padding:6px 9px;border:1px solid #D6E4F0;background:#03308B;color:#fff;text-align:left">Share</th></tr></thead>
        <tbody>${cats.map(([k,v])=>`<tr>
          <td style="padding:6px 9px;border:1px solid #D6E4F0">${escapeHtml(k)}</td>
          <td style="padding:6px 9px;border:1px solid #D6E4F0">${fmtHM(v)}</td>
          <td style="padding:6px 9px;border:1px solid #D6E4F0">${D.hours?Math.round(v/D.hours*100):0}%</td></tr>`).join("")}</tbody></table>
      <div style="font-weight:700;color:#03308B;font-size:12px;margin:12px 0 5px">By engineer</div>
      <table style="border-collapse:collapse;width:100%">
        <thead><tr><th style="padding:6px 9px;border:1px solid #D6E4F0;background:#03308B;color:#fff;text-align:left">Engineer</th><th style="padding:6px 9px;border:1px solid #D6E4F0;background:#03308B;color:#fff;text-align:left">Man-hours</th></tr></thead>
        <tbody>${emps.map(([k,v])=>`<tr>
          <td style="padding:6px 9px;border:1px solid #D6E4F0">${escapeHtml(k)}</td>
          <td style="padding:6px 9px;border:1px solid #D6E4F0">${fmtHM(v)}</td></tr>`).join("")}</tbody></table>`;
    }
  }

  // ── 7. Requests & service levels ──
  if(S("sla")){
    const s=S("sla");
    body += _hdHead(s.no,s.title);
    if(!D.requests.length){ body += _hdEmpty("client requests"); }
    else {
      body += `${D.sla?`<table style="border-collapse:collapse;width:100%;margin-bottom:10px">
        ${_hdRow("Requests with a final outcome", String(D.sla.total))}
        ${_hdRow("Within service level", `<strong style="color:#2E7D32">${D.sla.met}</strong>`)}
        ${_hdRow("Breached", `<strong style="color:${D.sla.breached?"#C62828":"#2E7D32"}">${D.sla.breached}</strong>`)}
        ${D.sla.pct!=null?_hdRow("Compliance", `<strong style="color:${D.sla.pct>=95?"#2E7D32":D.sla.pct>=85?"#8F6E22":"#C62828"}">${D.sla.pct}%</strong>`):""}
        ${D.sla.avgResponseHrs!=null?_hdRow("Average response", `${D.sla.avgResponseHrs} h`):""}
        ${D.sla.avgCompletionHrs!=null?_hdRow("Average completion", `${D.sla.avgCompletionHrs} h`):""}
        ${_hdRow("Still open", String(D.sla.open))}
      </table>`:""}
      <table style="border-collapse:collapse;width:100%">
        <thead><tr>
          <th style="padding:6px 9px;border:1px solid #D6E4F0;background:#03308B;color:#fff;text-align:left">#</th><th style="padding:6px 9px;border:1px solid #D6E4F0;background:#03308B;color:#fff;text-align:left">Raised</th><th style="padding:6px 9px;border:1px solid #D6E4F0;background:#03308B;color:#fff;text-align:left">Request</th><th style="padding:6px 9px;border:1px solid #D6E4F0;background:#03308B;color:#fff;text-align:left">Status</th>${D.requests.some(r=>_hdSlaCell(r))?`<th style="padding:6px 9px;border:1px solid #D6E4F0;background:#03308B;color:#fff;text-align:left">Service level</th>`:""}
        </tr></thead>
        <tbody>${D.requests.map((r,i)=>`<tr>
          <td style="padding:6px 9px;border:1px solid #D6E4F0">${String(i+1).padStart(2,"0")}</td>
          <td style="padding:6px 9px;border:1px solid #D6E4F0">${r.createdAt?escapeHtml(fmtDate(tsDay(r.createdAt))):"\u2014"}</td>
          <td style="padding:6px 9px;border:1px solid #D6E4F0">${_hdDash(r.title)}</td>
          <td style="padding:6px 9px;border:1px solid #D6E4F0">${_hdDash(r.status)}</td>${D.requests.some(x=>_hdSlaCell(x))?`<td style="padding:6px 9px;border:1px solid #D6E4F0;white-space:nowrap">${_hdSlaCell(r)||"\u2014"}</td>`:""}</tr>`).join("")}</tbody></table>`;
    }
  }

  // ── 8. Warranty register ──
  if(S("warranty")){
    const s=S("warranty");
    body += _hdHead(s.no,s.title);
    if(!D.warranty.length){ body += _hdEmpty("devices carrying a warranty date"); }
    else {
      const exp=D.warranty.filter(d=>d.expired).length;
      body += `<table style="border-collapse:collapse;width:100%">
        <thead><tr>
          <th style="padding:6px 9px;border:1px solid #D6E4F0;background:#03308B;color:#fff;text-align:left">#</th><th style="padding:6px 9px;border:1px solid #D6E4F0;background:#03308B;color:#fff;text-align:left">Device</th><th style="padding:6px 9px;border:1px solid #D6E4F0;background:#03308B;color:#fff;text-align:left">Serial</th>
          <th style="padding:6px 9px;border:1px solid #D6E4F0;background:#03308B;color:#fff;text-align:left">Warranty until</th><th style="padding:6px 9px;border:1px solid #D6E4F0;background:#03308B;color:#fff;text-align:left">State</th>
        </tr></thead>
        <tbody>${D.warranty.map((d,i)=>`<tr>
          <td style="padding:6px 9px;border:1px solid #D6E4F0">${String(i+1).padStart(2,"0")}</td>
          <td style="padding:6px 9px;border:1px solid #D6E4F0">${_hdDash(d.deviceName)}</td>
          <td style="padding:6px 9px;border:1px solid #D6E4F0">${_hdDash(d.serialNumber)}</td>
          <td style="padding:6px 9px;border:1px solid #D6E4F0">${escapeHtml(fmtDate(d.warrantyEnd))}</td>
          <td style="padding:6px 9px;border:1px solid #D6E4F0;color:${d.expired?"#C62828":"#2E7D32"};font-weight:700">${d.expired?"Expired":"In warranty"}</td></tr>`).join("")}</tbody></table>
      <div style="margin-top:6px;font-size:11px;font-weight:700;color:${exp?"#C62828":"#2E7D32"}">${exp?`${exp} device(s) are outside warranty at the date of this dossier.`:"All listed devices remain within warranty."}</div>`;
    }
  }

  // ── Declaration ──
  // Section 9 — the document trail
  if(S("docs")){
    const s=S("docs");
    body += _hdHead(s.no,s.title);
    if(!D.docsLoaded || D.docsError){
      body += `<div style="padding:12px;border:1px solid #FFB74D;background:#FFF8E1;border-radius:8px;font-size:11px;color:#7F6000;line-height:1.7">The document register could not be read (${escapeHtml(D.docsError||"no answer from the server")}). Every report issued from Gir\u00eak carries its own reference number, which remains valid independently of this index.</div>`;
    } else if(!D.docs.length){
      body += `<div style="padding:12px;border:1px dashed #C9D3E4;border-radius:8px;color:#6B7B8F;font-size:11px;line-height:1.7">No referenced documents are on record against this project for the stated period.<br><em>Documents issued before the project reference was introduced are not indexed here; their reference numbers remain valid.</em></div>`;
    } else {
      const TH9='padding:6px 9px;border:1px solid #D6E4F0;background:#03308B;color:#fff;text-align:left';
      const TD9='padding:6px 9px;border:1px solid #D6E4F0';
      body += `<p style="font-size:11px;line-height:1.7;margin-bottom:9px">Every document below was issued from Gir\u00eak against this project and carries the reference number shown. Numbering is sequential per document type and per year.</p>
      <table style="border-collapse:collapse;width:100%">
        <thead><tr>
          <th style="${TH9};width:34px;text-align:center">#</th>
          <th style="${TH9}">Reference</th><th style="${TH9}">Document</th>
          <th style="${TH9}">Period</th><th style="${TH9}">Issued</th><th style="${TH9}">By</th>
        </tr></thead>
        <tbody>${D.docs.map((r,i)=>`<tr>
          <td style="${TD9};text-align:center">${String(i+1).padStart(2,"0")}</td>
          <td style="${TD9};font-weight:700;color:#03308B">${_hdDash(r.refNo)}</td>
          <td style="${TD9}">${escapeHtml((window.REF_TYPE_LABEL&&window.REF_TYPE_LABEL[r.prefix])||r.reportType||"\u2014")}</td>
          <td style="${TD9};font-size:10px">${_hdDash(r.period)}</td>
          <td style="${TD9}">${r.at?escapeHtml(fmtDate(tsDay(r.at))):"\u2014"}</td>
          <td style="${TD9};font-size:10px">${_hdDash(r.exportedByName||r.exportedBy)}</td>
        </tr>`).join("")}</tbody></table>`;
    }
  }

  body += `<div class="ksec" style="page-break-before:always"><span class="kbad">\u270e</span><h3>Declaration &amp; Acceptance</h3></div>
  <p style="font-size:11px;line-height:1.8;margin-bottom:12px">
    EJAF Technology confirms that the works described in this dossier were carried out by competent engineers,
    that the asset register above reflects the equipment installed and maintained on this project, and that each
    sub-system was assessed against the standards stated in the conformity section.
    This dossier was compiled from the live operational record on the date of issue shown in the document header.
  </p>
  ${sigRow([["hd_eng", m.engName, m.engTitle, "EJAF Technology"],
            ["hd_rep", m.repName, m.repTitle, m.repOrg || D.client || ""]])}`;

  return {D, secs, body};
}
window.buildHandoverBody = buildHandoverBody;

// v347: the list of issued documents is read when the project is picked. Printed
// before it arrived, or after a second project was picked meanwhile (the list
// of that one was never asked for), the client's dossier said "Documents
// Issued (0)". It is waited for now, up to a few seconds.
async function _hdDocsWait(){
  if(!window._hdSec || !window._hdSec.docs || typeof hdLoadDocs !== "function") return;
  const p = String(window._hd.project).trim(), has = () => window._hdDocs && window._hdDocs.project === p, end = Date.now() + 9000;
  if(has()) return;
  toast("Reading the documents issued for this project\u2026");
  while(!has() && Date.now() < end){
    if(!window._hdDocsBusy) hdLoadDocs(p);
    await new Promise(r => setTimeout(r, 150));
  }
}
window.generateHandoverDossier = async function(){
  if(!window._hd.project) return toast("\u26a0 Pick the project first");
  await _hdDocsWait();
  const {D, secs, body} = buildHandoverBody();
  if(!secs.length) return toast("\u26a0 Every section is unticked \u2014 nothing to print");
  const period = (D.from||D.to) ? `${D.from?fmtDate(D.from):"start"} \u2192 ${D.to?fmtDate(D.to):"date"}` : "Full history";
  await openReportPDF("HANDOVER_DOSSIER", `${D.pname} \u2014 ${period}`, body, {project:D.pname, client:D.client||""});
  toast("Handover dossier ready!");
};

window.generateProgressReport = async function(kind){
  const m=window._pr, daily=(kind==="daily");
  if(!m.project) return toast("⚠ Project is required");
  if(daily && !m.date)        return toast("⚠ Report date is required");
  if(!daily && (!m.from||!m.to)) return toast("⚠ Period (From / To) is required");
  if(!daily && m.to<m.from)   return toast("⚠ 'To' cannot be before 'From'");

  const tasks=window._prTasks.filter(t=>(t.desc||"").trim());
  const people=window._prPeople.filter(p=>(p.name||"").trim());
  const totH=tasks.reduce((s,t)=>s+Number(t.hours||0),0);
  const manH=people.reduce((s,p)=>s+Number(p.hours||0),0);
  const rag=PR_RAG[m.rag]||PR_RAG.Green;
  const period = daily ? fmtDate(m.date) : `${fmtDate(m.from)} → ${fmtDate(m.to)}`;
  // Self-hiding: a label with nothing beside it used to print an empty ruled
  // strip, which reads to a client as a question the engineer failed to answer.
  const infoRow=(l,v)=> rptFilled(v) ? `<tr><td style="border:1px solid #ccc;background:#F0F4FA;padding:6px 10px;font-weight:700;font-size:11px;width:42%">${l}</td><td style="border:1px solid #ccc;padding:6px 10px;font-size:12px">${v}</td></tr>` : "";
  const block=(t)=>`<div style="border:1px solid #ccc;border-radius:8px;padding:11px;font-size:12px;line-height:1.8">${typeof textWithTablesHTML==="function"?textWithTablesHTML(t,{dash:false}):`<div style="white-space:pre-wrap">${escapeHtml(String(t).trim())}</div>`}</div>`;
  let n=0; const K=()=>String(++n).padStart(2,"0");
  // v342: a part nobody wrote is left out; it printed its heading over an empty box
  const part=(title,t)=>rptFilled(t)?`<div class="ksec"><span class="kbad">${K()}</span><h3>${title}</h3></div>
    ${block(t)}`:"";
  const has=v=>v!=null&&String(v).trim()!=="", hasP=has(m.plannedPct), hasA=has(m.actualPct);

  const bodyHTML=`${_fmPrintBar}
    <div style="border:1.5px solid #1B3A6B;border-radius:8px;padding:10px 14px;margin-bottom:12px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px">
      <div>
        <div style="font-family:'DM Serif Display',serif;font-size:18px;color:#03308B">${daily?"DAILY":"WEEKLY"} PROGRESS REPORT</div>
        <div style="font-size:12px;font-weight:700;color:${daily?"#2E5FA3":"#00695C"}">${escapeHtml(m.project)}</div>
      </div>
      <table style="border-collapse:collapse;font-size:11px">
        ${m.reference?`<tr><td style="padding:2px 8px;font-weight:700;color:#555">Reference</td><td style="padding:2px 8px">${escapeHtml(m.reference)}</td></tr>`:""}
        <tr><td style="padding:2px 8px;font-weight:700;color:#555">${daily?"Date":"Period"}</td><td style="padding:2px 8px">${period}</td></tr>
        ${!daily&&m.weekNo?`<tr><td style="padding:2px 8px;font-weight:700;color:#555">Week</td><td style="padding:2px 8px">${escapeHtml(m.weekNo)}</td></tr>`:""}
      </table>
    </div>

    <div class="ksec"><span class="kbad">${K()}</span><h3>Project Information</h3></div>
    <table style="border-collapse:collapse;width:100%">
      ${infoRow("Client",escapeHtml(m.client))}
      ${infoRow("Project",escapeHtml(m.project))}
      ${m.site?infoRow("Site / Area",escapeHtml(m.site)):""}
      ${m.contractNo?infoRow("Contract / PO",escapeHtml(m.contractNo)):""}
      ${daily&&m.weather?infoRow("Weather / conditions",escapeHtml(m.weather)):""}
      ${infoRow("Prepared by",escapeHtml(m.preparedBy))}
      ${m.representative?infoRow("Client representative",escapeHtml(m.representative)):""}
    </table>

    ${part("Scope of Work",m.scope)}

    ${!daily?`<div class="ksec"><span class="kbad">${K()}</span><h3>Status &amp; Progress</h3></div>
    <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:stretch;margin-bottom:10px">
      <div style="flex:1;min-width:120px;border:1px solid #ccc;border-left:5px solid ${rag[1]};border-radius:8px;padding:10px;background:${rag[0]}">
        <div style="font-size:9px;font-weight:700;color:#666;text-transform:uppercase;letter-spacing:.6px">Overall status</div>
        <div style="font-family:'DM Serif Display',serif;font-size:18px;color:${rag[1]}">${escapeHtml(m.rag)}</div>
        <div style="font-size:10px;color:#666">${rag[2]}</div>
      </div>
      ${(hasP||hasA)?`
      <div style="flex:2;min-width:200px;border:1px solid #ccc;border-radius:8px;padding:10px">
        ${hasP?`<div style="display:flex;justify-content:space-between;font-size:10px;font-weight:700;color:#666"><span>PLANNED</span><span>${m.plannedPct||0}%</span></div>
        <div style="height:8px;background:#E8EDF5;border-radius:4px;margin:3px 0 8px"><div style="height:100%;width:${Math.min(100,Number(m.plannedPct)||0)}%;background:#8FA8CC;border-radius:4px"></div></div>`:""}
        ${hasA?`<div style="display:flex;justify-content:space-between;font-size:10px;font-weight:700;color:#666"><span>ACTUAL</span><span>${m.actualPct||0}%</span></div>
        <div style="height:8px;background:#E8EDF5;border-radius:4px;margin:3px 0 6px"><div style="height:100%;width:${Math.min(100,Number(m.actualPct)||0)}%;background:linear-gradient(90deg,#C9A84C,#E9CC7A);border-radius:4px"></div></div>`:""}
        ${hasP&&hasA?`<div style="font-size:10px;font-weight:700;color:${(Number(m.actualPct)-Number(m.plannedPct))>=0?"#2E7D32":"#C62828"}">Variance: ${(Number(m.actualPct)-Number(m.plannedPct))>=0?"+":""}${Math.round(((Number(m.actualPct)||0)-(Number(m.plannedPct)||0))*100)/100}%</div>`:""}
      </div>`:""}
    </div>`:""}
    ${rptFilled(m.summary)?`<div class="ksec"><span class="kbad">${K()}</span><h3>Executive Summary</h3></div>
    ${block(m.summary)}`:""}

    <div class="ksec"><span class="kbad">${K()}</span><h3>${daily?"Work Performed":"Work Completed"} (${tasks.length})</h3></div>
    ${tasks.length?`<table><thead><tr><th style="width:34px">No.</th>${daily?"":"<th>Date</th>"}<th>Description</th><th>Location</th><th>By</th><th>Status</th><th style="width:52px">Hours</th></tr></thead>
    <tbody>${tasks.map((t,i)=>`<tr>
      <td style="text-align:center">${String(i+1).padStart(2,"0")}</td>
      ${daily?"":`<td style="white-space:nowrap;font-size:10px">${t.date?fmtDate(t.date):"—"}</td>`}
      <td style="font-size:11px">${escapeHtml(t.desc)}</td>
      <td style="font-size:10px">${escapeHtml(t.location||"—")}</td>
      <td style="font-size:10px">${escapeHtml(t.by||"—")}</td>
      <td style="font-size:10px">${escapeHtml(t.status||"—")}</td>
      <td style="text-align:right">${t.hours?fmtHM(Number(t.hours)):"—"}</td></tr>`).join("")}
      <tr><td colspan="${daily?5:6}" style="text-align:right;font-weight:700">Total</td><td style="text-align:right;font-weight:700">${fmtHM(totH)}</td></tr>
    </tbody></table>`:`<div style="color:#888;font-size:12px">No tasks recorded for this period.</div>`}

    ${people.length?`<div class="ksec"><span class="kbad">${K()}</span><h3>Manpower (${people.length})</h3></div>
    <table><thead><tr><th style="width:34px">No.</th><th>Name</th><th>Role / trade</th><th style="width:70px">Hours</th></tr></thead>
    <tbody>${people.map((p,i)=>`<tr><td style="text-align:center">${String(i+1).padStart(2,"0")}</td><td><strong>${escapeHtml(p.name)}</strong></td><td style="font-size:11px">${escapeHtml(p.role||"—")}</td><td style="text-align:right">${p.hours?fmtHM(Number(p.hours)):"—"}</td></tr>`).join("")}
      <tr><td colspan="3" style="text-align:right;font-weight:700">Total man-hours</td><td style="text-align:right;font-weight:700">${fmtHM(manH)}</td></tr>
    </tbody></table>`:""}

    ${part("Issues, Delays &amp; Risks",m.issues)}

    ${part(daily?"Plan for Tomorrow":"Plan for Next Week",m.nextPlan)}

    ${rptFilled(m.hse)?`<div class="ksec"><span class="kbad">${K()}</span><h3>HSE / Safety</h3></div>${block(m.hse)}`:""}
    ${_rptPhotoGrid(window._prPhotos,"Site Photos")}
    ${typeof _rptPlanSheets==="function"?_rptPlanSheets(window._prPlans,"Site Plans"):""}

    ${sigAny(["pr_eng","pr_rep"])?`<div class="ksec"><span class="kbad">${K()}</span><h3>Approval</h3></div>
    ${sigRow([["pr_eng", m.engName||m.preparedBy||"Eng.", "Project / Technical Engineer", "EJAF Technology"],
              ["pr_rep", m.repName||m.representative||"Mr.", m.repTitle||"", m.client||""]])}`:""}
    <div style="margin-top:14px;border:1px solid #ddd;border-radius:8px;padding:10px 12px;display:flex;gap:14px;align-items:center">
      <div style="flex:1;font-size:10px;font-style:italic;color:#555;line-height:1.7">This progress report has been prepared by EJAF Technology for the period stated above as part of the project monitoring and control process.</div>
      <div style="font-size:9px;font-style:italic;font-weight:700;color:#333;white-space:nowrap;line-height:1.6">Reference Standards<br><span style="font-weight:500">ISO 21502:2020 §7.15 · PMBOK® Guide</span></div>
    </div>
    <script>setTimeout(()=>window.print(),500)<\/script>`;

  await openReportPDF(daily?"DAILY_PROGRESS":"WEEKLY_PROGRESS",
    [period,m.client,m.project].filter(Boolean).join(" · "), bodyHTML,{project:(window._pr&&window._pr.project)||"",client:(window._pr&&window._pr.client)||""});
  toast(`${daily?"Daily":"Weekly"} report ready!`);
};

Object.assign(window,{_generatePMManual, _generateIncManual, buildHandoverBody});
// v347: a second tap while Word or Excel waits for its number took another number.
oneReportWrap(["exportExcel", "exportFilteredExcel", "generateSystemReport", "generateProgressReport", "generateProjectReport", "generateProjectProgressReport",
  "generatePMReport", "generateIncidentReport", "generateFM200Test", "generateFM200Refill", "generateHandoverDossier"]);
// Marks this part as loaded (APP_PARTS.exports.last).
function _xgReady(){ return true; }
window._xgReady = _xgReady;
