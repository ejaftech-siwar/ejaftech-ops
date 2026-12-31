// Runs a script inside the real app, in Chromium at the size of a phone, signed in as a test person:
//   node tests/tools/run-in-app.cjs myscript.js [argument]
// The script is the body of an async function; what it returns is printed. It can use
//   ARG            the argument above
//   __mk({...})    a drawing with everything a drawing needs; it(id, kind, x, y, angle, props) a device; wl(id, a, b) a wall
//   open3({...})   opens a drawing in 3D            wait(f, ms)   waits until f() is true
//   shot(name, selector)   a picture of the screen  save(name, dataUrl)   a picture of a canvas      say(...)   prints
// Nothing leaves the computer: every address but the app itself and three.js is refused, and nothing is saved.
// W, H, DPR: the screen (402, 874, 2). APP: the folder of the app (this one). OUT: the folder for pictures.
const fs = require("fs"), path = require("path"), http = require("http"), os = require("os"), pw = require("playwright");
const ROOT = path.resolve(process.env.APP || path.join(__dirname, "../..")), OUT = path.resolve(process.env.OUT || path.join(os.tmpdir(), "girek-pictures"));
const TYPES = {".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".json": "application/json", ".png": "image/png", ".woff2": "font/woff2", ".wasm": "application/wasm"};
let THREE; try{ THREE = path.join(path.dirname(require.resolve("three")), "three.min.js"); }catch(e){ console.log("three.js was not found, see CLAUDE.md: npm i --no-save three@0.149.0"); process.exit(2); }
if(!process.argv[2]){ console.log("Name a script"); process.exit(2); }

const server = http.createServer((q, r) => {
  const u = decodeURIComponent(new URL(q.url, "http://x").pathname), f = path.join(ROOT, u.endsWith("/") ? u + "index.html" : u);
  if(!f.startsWith(ROOT + path.sep) || !fs.existsSync(f) || fs.statSync(f).isDirectory()){ r.writeHead(404); return r.end(); }
  r.writeHead(200, {"Content-Type": TYPES[path.extname(f)] || "application/octet-stream", "Cache-Control": "no-store"}); fs.createReadStream(f).pipe(r);
});
server.listen(0, "127.0.0.1", async () => {
  let failed = false, lastTap = "";
  const browser = await pw.chromium.launch({executablePath: process.env.CHROME_PATH || undefined, args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"]});
  try{
    const c = await browser.newContext({viewport: {width: +process.env.W || 402, height: +process.env.H || 874}, deviceScaleFactor: +process.env.DPR || 2, isMobile: true, hasTouch: true, serviceWorkers: "block"});
    await c.route(u => u.hostname !== "localhost" && !/three\.min\.js/.test(u.href), r => r.abort());
    await c.route(/three\.min\.js/, r => r.fulfill({path: THREE, contentType: "text/javascript"}));
    const p = await c.newPage(); c.on("page", q => { if(q !== p) q.close().catch(() => {}); }); p.on("dialog", d => d.accept("1").catch(() => {}));
    p.on("framenavigated", f => { if(f === p.mainFrame() && lastTap) console.log("LEFT THE PAGE after", lastTap); });
    p.on("pageerror", e => { failed = true; console.log("ERROR", (e.stack || e.message).slice(0, 500)); });
    p.on("console", m => { if(/warn|error/.test(m.type()) && !/net::|firebase|GPU stall|Failed to load/i.test(m.text())) console.log("LOG", m.text().slice(0, 300)); });
    const file = n => { fs.mkdirSync(OUT, {recursive: true}); return path.join(OUT, path.basename(String(n)) + ".png"); };
    await p.exposeFunction("shot", async (n, sel) => { await (sel ? p.locator(sel) : p).screenshot({path: file(n)}); return file(n); });
    await p.exposeFunction("save", (n, u) => { fs.writeFileSync(file(n), Buffer.from(u.split(",")[1], "base64")); return file(n); });
    await p.exposeFunction("say", (...a) => console.log(...a)); await p.exposeFunction("lastTap", a => { lastTap = a; });
    await p.goto(`http://localhost:${server.address().port}/index.html`); await p.waitForSelector("#loginEmail", {timeout: 30000}).catch(() => {});
    await p.evaluate(async () => {
      await loadPart("drawings"); await needLib("THREE", "3D");
      state.user = {uid: "t", email: "t@example.com", role: "admin", name: "Test"}; dwCanView = () => true; dwCanEdit = () => true; window.fbSave = async () => true;
      window.__mk = x => _dwDefaults(Object.assign({id: "t", title: "Test", no: "D1", project: "P", paper: "A3", upm: 1, sym: 6, txt: 2.2, org: [0, 0], items: [], walls: [], cables: [], zones: [], notes: [], rooms: [], opens: [], cols: [], fx: [], grids: [], dims: [], trays: [], revs: [], units: "m", lvl: "GF"}, x));
      window.it = (id, k, x, y, a, p) => ({id, k, x, y, a: a || 0, tag: id.toUpperCase(), p: p || {}}); window.wl = (id, a, b) => ({id, a, b, t: .2, h: 3, j: "c", ty: "int"});
      window.wait = async (f, ms) => { const t = Date.now(); while(!f()){ if(Date.now() - t > ms) return false; await new Promise(r => setTimeout(r, 60)); } return true; };
      window.open3 = async d => { state.drawings = [__mk(d)]; await dwOpen(state.drawings[0].id); await dw3dOpen(); return wait(() => _dw3 && _dw3.root && _dw3.dv && _dw3.dv.up, 20000); };
    });
    const src = "const ARG=" + JSON.stringify(process.argv[3] || "") + ";\n" + fs.readFileSync(process.argv[2], "utf8");
    console.log(JSON.stringify(await p.evaluate(`(async()=>{${src}\n})()`)));
  }catch(e){ failed = true; console.log("FAILED", String(e.message).slice(0, 1500)); }
  await browser.close(); server.close(); process.exitCode = failed ? 1 : 0;
});
