// Taps the app through in a real browser and lists what went wrong: the drawing part, and (app) every other tab of every role:
//   node tests/tools/tap-through.cjs              everything, 243 parts (a long run: put it in the background)
//   node tests/tools/tap-through.cjs win obj      only these places: obj, win, ed, 3d, walk, kind, app; and tap, tob, apt: a value typed, then a finger on the next button
//   node tests/tools/tap-through.cjs win:3:7      only this part
// SHARD=2/8: only the third of eight equal shares (0 to 7), for several machines at once. JOBS: how many browsers at once (2). Needs Playwright and three.js, like run-in-app.cjs.
// "stopped at its time" means that a part had more to tap than its time allowed (200 seconds in obj, app and tap, 70 elsewhere): split that place
// into more parts below. In 3D and in the walk each tap opens more to tap, so these always use their time up.
const {spawn} = require("child_process"), path = require("path");
const PARTS = {win: 51, obj: 28, "3d": 6, walk: 12, ed: 10, kind: 24, app: 88, tap: 6, tob: 6, apt: 12}, want = process.argv.slice(2);
const wrong = want.filter(a => !(a.split(":")[0] in PARTS)); if(wrong.length){ console.log("No such place: " + wrong.join(", ") + ". There are " + Object.keys(PARTS).join(", ")); process.exit(2); }
const list = (want.length ? want : Object.keys(PARTS)).flatMap(a => a.includes(":") ? [a] : Array.from({length: PARTS[a]}, (_, i) => `${a}:${i}:${PARTS[a]}`)).filter((q, i) => { const m = /^(\d+)\/(\d+)$/.exec(process.env.SHARD || ""); return !m || i % m[2] == m[1]; });
let next = 0, taps = 0, fields = 0, faults = 0;
const one = () => new Promise(done => {
  const part = list[next++]; if(!part) return done(false);
  const p = spawn(process.execPath, [path.join(__dirname, "run-in-app.cjs"), path.join(__dirname, /^ap[pt]:/.test(part) ? "tap-app.js" : "tap-through.js"), part], {env: {DPR: "1", ...process.env}});
  let t = ""; p.stdout.on("data", d => t += d); p.stderr.on("data", d => t += d);
  const clock = setTimeout(() => { t += "\nNot finished after 7 minutes"; p.kill("SIGKILL"); }, 420000);
  p.on("close", code => {
    clearTimeout(clock); const line = t.split("\n").find(l => l.startsWith('{"taps"')), L = []; let note = "";
    if(line){ const o = JSON.parse(line); taps += o.taps; fields += o.sel || 0; L.push(...o.errs, ...o.bad.map(b => "BAD HANDLER | " + b)); note = `${o.taps} taps` + (o.sel ? `, ${o.sel} fields and choices` : "") + (o.per && o.per.cut ? ", stopped at its time" : ""); }
    if(!line || code) L.push(...new Set(t.split("\n").filter(l => /^(ERROR|FAILED|LEFT|Not finished)/.test(l) || !line && l).slice(-8)), ...(line ? [] : ["no result"]));
    faults += L.length; console.log(`${L.length ? "✗" : "✓"} ${part}  ${note}`); L.forEach(l => console.log("    " + l)); if(line) (JSON.parse(line).gone || []).forEach(l => console.log("    (no more there after the change: " + l + ")")); done(true);
  });
});
(async () => {
  await Promise.all(Array.from({length: Math.max(1, +process.env.JOBS || 2)}, async () => { while(await one()); }));
  console.log(`\n${list.length} parts, ${taps} taps, ${fields} fields and choices, ${faults} faults`); process.exit(faults ? 1 : 0);
})();
