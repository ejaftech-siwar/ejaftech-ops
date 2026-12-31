// The app's modules in Node, without a browser: the same context as audit-package.js builds for
// its simulations, taken from that file, so that it is never a second copy.
//   const {ctx, vm, check} = require("./context.cjs")(folderOfTheApp);
const fs = require("fs"), path = require("path"), Mod = require("module");
module.exports = root => {
  root = path.resolve(root); process.chdir(root);
  const s = fs.readFileSync("audit-package.js", "utf8").replace(/^#!.*\n/, "");
  const at = t => { const i = s.indexOf(t); if(i < 0) throw new Error("audit-package.js has changed: this line is not in it any more, correct tests/tools/context.cjs: " + t); return i; };
  const a = at("/* ── 1. COMPLETENESS"), b = at("let ctx = null;"), c = at('  const S = (() => { try { return vm.runInContext("state", ctx)');
  const src = s.slice(0, a) + s.slice(b, c) + '  return ctx;\n}\nctx = runtimeSuite(MODULES, "");\n'
    + "module.exports = {vm, ctx, read, exists, check, head, count: () => ({pass: PASS, fail: FAIL})};\n";
  const f = path.join(root, "_context.js"), m = new Mod(f, null);
  m.filename = f; m.paths = Mod._nodeModulePaths(root).concat((process.env.NODE_PATH || "").split(path.delimiter).filter(Boolean));
  m._compile(src, f); return m.exports;
};
