// The same drawings read by two versions of the app, and what differs between them:
//   node tests/tools/old-drawings.cjs            this folder against origin/main
//   node tests/tools/old-drawings.cjs 0a62a0a    this folder against that commit, branch or tag
// Quantities, lengths, checks, clashes, Excel rows, legend, the printed sheet and the DXF are compared.
// A drawing somebody has saved must open and count as before, except for what CHANGELOG.md names:
// so every line printed here is either named there, or a fault.
// The drawings are invented ones (old-drawings.json), kept as v375 and v376 saved them.
const fs = require("fs"), path = require("path"), os = require("os"), {execFileSync} = require("child_process");
const DOCS = path.join(__dirname, "old-drawings.json"), ROOT = path.join(__dirname, "../..");

if(process.argv[2] === "--read"){   // one version, in a process of its own
  const [root, out] = process.argv.slice(3), {vm, ctx} = require("./context.cjs")(root);
  ctx.__docs = fs.readFileSync(DOCS, "utf8"); const res = {};
  for(const k of Object.keys(JSON.parse(ctx.__docs))) res[k] = JSON.parse(vm.runInContext(`(() => {
    const q = {}, T = (n, f) => { try{ q[n] = f() }catch(e){ q[n] = 'ERR ' + e.message.slice(0, 200) } };
    const J = x => { const up = []; return JSON.stringify(x, function(k, v){ if(v && typeof v === 'object'){ while(up.length && up[up.length - 1] !== this) up.pop(); if(up.includes(v)) return '(above)'; up.push(v); } return v; }) };   // parts that point back at each other
    let d; T('open', () => { d = _dwDefaults(JSON.parse(__docs)[${JSON.stringify(k)}]); return [d.walls.length, d.items.length, d.cables.length, d.trays.length, (d.zones || []).length].join() });
    if(!d) return JSON.stringify(q);
    const was = JSON.stringify(d), sheets = f => { const o = []; f(d, (nm, ti, hd, rows) => { o.push(nm + ' ' + JSON.stringify(hd)); rows.forEach(r => o.push(nm + ' ' + JSON.stringify(r))) }); return o };
    T('bill', () => dwBoqRows(d).map(r => r.slice(1).join(' | ')));
    T('cables', () => d.cables.map(c => { const L = dwCableLen(c, d); return [c.tag, L.ok, +(L.total || 0).toFixed(3)].join() }));
    T('trays', () => d.trays.map(t => [t.tag, J(dwMepTrayLen(t, d)), J(dwMepTrayParts(t, d)), dwTrayZ(t)].join(' ')));
    T('checks', () => dwCbAllChecks(d).map(c => (c.lb || (c.c && c.c.tag) || '') + ': ' + c.w.t));
    T('clashes', () => dwClashes(d).map(c => c.k + ' ' + c.t + ' ' + (c.m || '')));
    T('floors', () => dwMepDcRows(d).rows.map(r => JSON.stringify(r)));
    T('excel', () => sheets(dwMepSheets).concat(sheets(dwGsSheets)));
    T('legend', () => dwLegendRows(d, {}).map(r => JSON.stringify(r)));
    T('sheet', () => { const P = new DwSvg(); dwComposeSheet(P, d, null, {paper: d.paper || 'A2', cov: false}); return P.end({px: 1200, cls: 'x'}).replace(/></g, '>\\n<').split('\\n') });
    T('dxf', () => String(dwDxfModel(d, null, {})).split(/\\r?\\n/).filter(l => /[A-Za-z]/.test(l)));
    T('unchanged by reading', () => JSON.stringify(d) === was);
    return JSON.stringify(q) })()`, ctx));
  fs.writeFileSync(out, JSON.stringify(res)); process.exit(0);
}

const ref = process.argv[2] || "origin/main", tmp = fs.mkdtempSync(path.join(os.tmpdir(), "old-drawings-"));
let bad = 0, same = 0, diff = 0;
try{
  const was = path.join(tmp, "app"); fs.mkdirSync(was);
  execFileSync("git", ["archive", "--output", path.join(tmp, "a.tar"), "--end-of-options", ref], {cwd: ROOT});
  execFileSync("tar", ["-xf", path.join(tmp, "a.tar"), "-C", was]);
  const read = (root, n) => { const o = path.join(tmp, n + ".json"); execFileSync(process.execPath, [__filename, "--read", root, o], {stdio: ["ignore", "ignore", "inherit"], maxBuffer: 1 << 28}); return JSON.parse(fs.readFileSync(o, "utf8")); };
  const A = read(was, "was"), B = read(ROOT, "now");
  for(const k of Object.keys(B)) for(const q of Object.keys(B[k])){
    const a = (A[k] || {})[q], b = B[k][q];
    if(typeof b === "string" && b.startsWith("ERR")){ bad++; console.log(`${k}, ${q}: ${b}`); continue; }
    if(JSON.stringify(a) === JSON.stringify(b)){ same++; continue; }
    diff++;
    if(!Array.isArray(a) || !Array.isArray(b)){ console.log(`${k}, ${q}:\n   - ${String(a).slice(0, 220)}\n   + ${String(b).slice(0, 220)}`); continue; }
    const left = new Map(), plus = []; a.forEach(l => left.set(l, (left.get(l) || 0) + 1));
    b.forEach(l => { if(left.get(l)) left.set(l, left.get(l) - 1); else plus.push(l); });
    const minus = [...left].flatMap(([l, n]) => Array(n).fill(l));
    console.log(`${k}, ${q}: ${minus.length} lines gone, ${plus.length} new${minus.length + plus.length ? "" : " (the same lines in another order)"}`);
    minus.slice(0, 6).forEach(l => console.log("   - " + String(l).slice(0, 220))); plus.slice(0, 6).forEach(l => console.log("   + " + String(l).slice(0, 220)));
  }
}finally{ fs.rmSync(tmp, {recursive: true, force: true}); }
console.log(`\nAgainst ${ref}: ${same} the same, ${diff} different, ${bad} failed`);
process.exit(bad ? 1 : 0);
