// Runs only the files of checks that are named, in seconds instead of the whole audit:
//   node tests/tools/checks.cjs tests/checks-v377.cjs [more files]
// The audit still has to be run before a pull request.
const path = require("path");
const files = process.argv.slice(2).map(f => path.resolve(f));
if(!files.length){ console.log("Name one or more files, for example tests/checks-v377.cjs"); process.exit(2); }
const c = require("./context.cjs")(path.join(__dirname, "../.."));
try{ require.resolve("three"); }catch(e){ console.log("three.js was not found: the checks in 3D are left out (see CLAUDE.md)"); }
(async () => {
  for(const f of files) await require(f)(c);
  const n = c.count(); console.log(`\n${n.pass} passed, ${n.fail} failed`); process.exit(n.fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
