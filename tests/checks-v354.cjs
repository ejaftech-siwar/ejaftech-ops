/* ═══════════════════════════════════════════════════════════════════════════
   GIRÊK v354 · CHECKS OF WHAT IS NEW
   audit-package.js runs this file, after the checks before it.
   The project code on advances and on the rows of an expense claim (16, 03),
   on screen, in the PDF, in Excel and in the employee report (25).
   Every name and amount here is invented.
   ═══════════════════════════════════════════════════════════════════════════ */
"use strict";
module.exports = async function({vm, ctx, check, head}){
const W = (title, ok, why) => check(!!ok, title + " (v354)", title + " — not so", ok ? "" : String(why == null ? "" : why).slice(0, 700));
const PRE = `const J = x => JSON.stringify(x), txt = h => String(h).replace(/<[^>]+>/g, "|").replace(/\\s+/g, " ");
  const SK = ["projects", "advances", "expenseReports", "profile", "daily", "overtime", "travel", "leaves", "tasks"], S0 = {}; SK.forEach(k => { S0[k] = state[k]; });
  const GK = ["render", "fbSave", "saveToast", "toast", "openReportPDF", "needLib", "XLSX", "xlSave", "xlDress", "_adv", "_advId", "_advView", "_advRep", "_exr", "_exrId", "_exrView", "sigBlockHTML", "_refOverride"], G0 = {}; GK.forEach(k => { G0[k] = globalThis[k]; });
  const saved = [], pdf = [], books = [];
  render = () => {}; toast = () => {}; saveToast = () => {}; fbSave = async (c, r) => { saved.push([c, r]); return true; };
  openReportPDF = async (t, p, b) => { pdf.push(b); }; needLib = async () => true; xlDress = () => {}; xlSave = wb => { books.push(wb); };
  XLSX = {utils:{aoa_to_sheet:A => ({A}), book_new:() => ({S:{}}), book_append_sheet:(wb, ws, n) => { wb.S[n] = ws; }, encode_cell:() => "A1", decode_range:() => ({s:{r:0, c:0}, e:{r:0, c:0}})}};
  state.profile = {role:"admin", name:"Sara", email:"s@x.y"}; SK.slice(4).forEach(k => { state[k] = []; });
  state.projects = [{id:"p1", name:"Tower", codes:["AC-001", "AC-002"]}, {id:"p2", name:"Mall", codes:["M-7"], codeRequired:true}, {id:"p3", name:"Yard"}];
  const A1 = {id:"a1", employee:"Zed", date:"2026-12-01", usd:100, iqd:0, purpose:"Fuel", projects:["Tower"], project:"Tower", projectCode:"AC-001", projectCodes:{}};
  const A2 = {id:"a2", employee:"Zed", date:"2026-12-02", usd:0, iqd:50000, purpose:"Taxi", projects:["Tower", "Mall"], project:"Tower \\u00b7 Mall", projectCode:"", projectCodes:{Tower:"AC-002", Mall:"M-7"}};
  const A3 = {id:"a3", employee:"Zed", date:"2026-12-03", usd:20, iqd:0, purpose:"Old", project:"Tower"};
  const ln = (p, c, u, q) => ({date:"2026-12-05", desc:"x", invoiceNo:"", project:p, projectCode:c, transUSD:0, [EXR_GROUPS[0].k + "USD"]:u, [EXR_GROUPS[0].k + "IQD"]:q});
  const C1 = {id:"c1", ref:"EXP-1", employee:"Zed", date:"2026-12-06", status:"approved", advanceIds:[], projects:[], lines:[ln("Tower", "AC-001", 10, 0), ln("Tower", "AC-002", 5, 1000), ln("Tower", "AC-001", 1, 0), ln("Tower", "", 2, 0), ln("Mall", "M-7", 0, 500), ln("Yard", "", 3, 0), ln("", "", 4, 0)]};
  state.advances = [A1, A2, A3]; state.expenseReports = [C1]; _advRep = {employee:"", status:"", from:"", to:""};
  try{ `;
const END = ` } finally { SK.forEach(k => { state[k] = S0[k]; }); GK.forEach(k => { globalThis[k] = G0[k]; }); }`;
const T = async (title, code) => { let r; try{ r = await vm.runInContext(`(async function(){ ${PRE} ${code} ${END} })()`, ctx); }catch(x){ r = "ERR " + (x && x.stack || x); } W(title, r === true, typeof r === "string" ? r : JSON.stringify(r)); };

head("v354 · PROJECT CODE ON ADVANCES AND EXPENSE CLAIMS");
await T("the form of an advance offers the codes of each of its projects, and saves what was chosen", `advNew(); Object.assign(_adv, {employee:"Zed", usd:"5", purpose:"p"}); advProjToggle("Tower"); hrCodeSet("_adv", "Tower", "AC-002"); const one = hrCodesOut(_adv);
  advProjToggle("Mall"); hrCodeSet("_adv", "Mall", "M-7"); const h = renderAdvances(); await advSave(); const r = saved[0][1];
  return one.projectCode === "AC-002" && /AC-001/.test(h) && /M-7/.test(h) && !/HR costing/.test(h) && r.projectCode === "" && J(r.projectCodes) === J({Tower:"AC-002", Mall:"M-7"}) || J([one, r]);`);
await T("a project taken off an advance takes its code with it, the other keeps its own", `advEdit("a2"); advProjToggle("Tower"); await advSave(); const r = saved[0][1]; return r.project === "Mall" && r.projectCode === "M-7" && J(r.projectCodes) === "{}" || J(r);`);
await T("an advance is saved without a code: Code required is for overtime, travel and the Daily Log", `advEdit("a3"); advProjToggle("Mall"); await advSave(); return saved.length === 1 && !recCodeText(saved[0][1]);`);
await T("the register on screen has a column for the code, a dash where none was chosen", `const h = renderAdvancesRegister(), t = txt(h); return /<th>Project code<\\/th>/.test(h) && t.includes("Tower: AC-002 \\u00b7 Mall: M-7") && t.includes("AC-001") && /colspan="7">Totals/.test(h) || t;`);
await T("the register in PDF prints each project with its code", `await advRegisterPDF(); const t = txt(pdf[0]).replace(/\\|/g, ""); return t.includes("Tower \\u203a AC-001") && t.includes("Tower \\u203a AC-002") && t.includes("Mall \\u203a M-7") || t;`);
await T("the register in Excel has the code after the project, and every formula follows its own column", `await advRegisterExcel(); const A = books[0].S.Advances.A, H = A[4], tot = A.find(r => /^TOTAL/.test(r[0])), B = books[0].S["By Employee"].A[5];
  return H[5] === "Project code" && H.length === 14 && A.slice(4, 9).every(r => r.length === 14) && A[7][5] === "AC-001" && A[7][11].f === "MAX(0,H8-J8)" && A[7][12].f === "MAX(0,I8-K8)" && tot[7].f === "SUM(H6:H8)" && tot[12].f === "SUM(M6:M8)" && /\\$H\\$6:\\$H\\$8/.test(B[2].f) && /\\$M\\$6:\\$M\\$8/.test(B[5].f) || J([H, A[7], tot, B]);`);
await T("where no project uses codes, the register is as it was", `state.projects = [{id:"p3", name:"Yard"}]; state.advances = [{...A3, project:"Yard"}]; const h = renderAdvancesRegister(); await advRegisterExcel(); await advRegisterPDF(); const A = books[0].S.Advances.A;
  return !/Project code/.test(h) && /colspan="6">Totals/.test(h) && A[4].length === 13 && A[5][10].f === "MAX(0,G6-I6)" && !/Code/.test(pdf[0]) || J(A);`);
await T("a claim adds up each code, and the codes of a project add up to the project", `const t = exrTotals(C1), s = (p, k) => t.codeRows.filter(x => x.project === p).reduce((a, x) => a + x[k], 0);
  return J(t.codeRows.filter(x => x.project === "Tower").map(x => [x.code, x.usd, x.iqd, x.lines])) === J([["AC-001", 11, 0, 2], ["AC-002", 5, 1000, 1], ["", 2, 0, 1]]) && t.projectRows.every(p => s(p.name, "usd") === p.usd && s(p.name, "iqd") === p.iqd) || J(t.codeRows);`);
await T("a row of a claim offers the codes of its own project, and loses the code when its project changes", `exrEdit("c1"); const h = renderExpenseClaims(), a = exrCodeCell(_exr.lines[0], 0); exrLineSet(0, "project", "Mall"); const b = _exr.lines[0].projectCode; exrLineSet(0, "projectCode", "M-7"); await exrSave(); const L = saved[0][1].lines;
  return />Project code</.test(h) && /AC-002/.test(a) && !/M-7/.test(a) && b === "" && L[0].projectCode === "M-7" && L[1].projectCode === "AC-002" && L[5].projectCode === "" || J([a, b, L]);`);
await T("a code that is no longer on the project stays on the row it was chosen for", `const c = exrCodeCell({project:"Tower", projectCode:"OLD-9"}, 0); return /OLD-9" selected/.test(c) && /no longer on the project/.test(c) || c;`);
await T("the claim in PDF prints the code of each row and what each code cost", `await expenseClaimDoc("c1"); const t = txt(pdf[0]).replace(/[| ]+/g, " "); return /Cost by Project and Code/.test(t) && /\\u203a AC-001 2 11/.test(t) && /\\u203a AC-002 1 5 1,000/.test(t) && /No code 1 2/.test(t) || t.slice(-2500);`);
await T("the claim in Excel has a code column, its money columns move by one, and a table by code", `await expenseClaimExcel("c1"); const A = books[0].S["Expense Report"].A, h = A.findIndex(r => r[4] === "Project code"), n = EXR_GROUPS.length, i = A.findIndex(r => r[0] === "Cost by project code"), tt = A.find(r => r[0] === "Totals"), w = 5 + n * 2;
  const rows = A.slice(i + 2, i + 9), end = A.find(r => r[0] === "All project codes");
  return h > 0 && A[h].length === w && A[h + 2].length === w && A[h + 2][4] === "AC-001" && A[h + 5][4] === "\\u2014" && tt[5].f === "SUM(F" + (h + 3) + ":F" + (h + 9) + ")" && rows.some(r => r[0] === "Tower \\u203a AC-001" && r[w - 2].v === 11 && /="Tower"\\)\\*\\(\\$E/.test(r[w - 2].f)) && end[w - 2].v === 25 && end[w - 1].v === 1500 || J([A[h], tt, rows, end]);`);
await T("a claim without codes keeps the columns it had", `C1.lines = [ln("Yard", "", 3, 0)]; await expenseClaimExcel("c1"); await expenseClaimDoc("c1"); const A = books[0].S["Expense Report"].A, h = A.findIndex(r => r[3] === "Project"); return A[h].length === 4 + EXR_GROUPS.length * 2 && !A.some(r => /project code/i.test(r[0])) && !/Code/.test(pdf[0]) || J(A);`);
await T("the employee report names the project of each advance and its code, in PDF and in Excel", `const K = ["r360Resolve", "_r360CanPerson", "generateRefNo", "_r360Wb", "_profile"], k0 = K.map(k => globalThis[k]); let sh = null;
  try{ const h = txt(_empReportBody(empReportData("Zed", {label:"All"}))).replace(/\\|+/g, "|"); r360Resolve = () => ({label:"All"}); _r360CanPerson = () => true; generateRefNo = async () => "R"; _r360Wb = s => { sh = s; }; _profile = {kind:"employee", id:"Zed"}; await empReportExcel();
    const A = ((sh || []).find(x => x.name === "Advances") || {ws:{A:[]}}).ws.A, H = A.find(r => r[0] === "Date") || [], r = A.find(r => r[0] === "2026-12-02") || [], tt = A.find(r => r[0] === "Total") || [];
    return h.includes("Project \\u203a Code|") && /Tower \\|\\u203a AC-002\\|Mall \\|\\u203a M-7/.test(h) && H[4] === "Project code" && r[4] === "Tower: AC-002 \\u00b7 Mall: M-7" && r[6] === 50000 && tt[5] === 120 && tt[6] === 50000 && tt.length === H.length || J([H, r, tt, h.slice(-900)]);
  } finally { K.forEach((k, i) => { globalThis[k] = k0[i]; }); }`);
};
