// Runs a script inside the real app, in Chromium at the size of a phone, signed in as a test person:
//   node tests/tools/run-in-app.cjs myscript.js [argument]
// The script is the body of an async function; what it returns is printed. It can use
//   ARG            the argument above
//   __mk({...})    a drawing with everything a drawing needs; it(id, kind, x, y, angle, props) a device; wl(id, a, b) a wall
//   open3({...})   opens a drawing in 3D            wait(f, ms)   waits until f() is true
//   shot(name, selector)   a picture of the screen  save(name, dataUrl)   a picture of a canvas      say(...)   prints
//   finger(x, y)   a real tap of a finger           keys(text) press(key)   a real keyboard
//   typeThenTap(root, open, name, max)   what a phone does: a value is typed into a field, and the next field or button is tapped while the
//                  keyboard is still there; and once more with the key for the next field. → {n: how many were tried, lost: [those whose second tap did nothing], gone: [those whose button or field is no more after the change]}. Buttons that take something away are left out: they wait for a tap of their own. Many windows are drawn
//                  again when a value changes, which may take the button away from under the finger
// Nothing leaves the computer: every address but the app itself and three.js is refused, and nothing is saved.
// W, H, DPR: the screen (402, 874, 2). APP: the folder of the app (this one). OUT: the folder for pictures.
// SHOW: a pattern for names; pictures whose name fits are printed too, small, as lines "PIC name part/parts base64" (JPEG), for who can read the log of a run but not its files.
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
    await p.exposeFunction("shot", async (n, sel) => { await (sel ? p.locator(sel) : p).screenshot({path: file(n)}); if(process.env.SHOW && new RegExp(process.env.SHOW).test(n)){ const b = (await (sel ? p.locator(sel) : p).screenshot({type: "jpeg", quality: 50, scale: "css"})).toString("base64").match(/.{1,8000}/g); b.forEach((t, i) => console.log(`PIC ${n} ${i + 1}/${b.length} ${t}`)); } return file(n); });
    await p.exposeFunction("save", (n, u) => { fs.writeFileSync(file(n), Buffer.from(u.split(",")[1], "base64")); return file(n); });
    await p.exposeFunction("finger", (x, y) => p.touchscreen.tap(x, y)); await p.exposeFunction("keys", t => p.keyboard.type(String(t))); await p.exposeFunction("press", k => p.keyboard.press(k));
    await p.exposeFunction("say", (...a) => console.log(...a)); await p.exposeFunction("lastTap", a => { lastTap = a; });
    await p.goto(`http://localhost:${server.address().port}/index.html`); await p.waitForSelector("#loginEmail", {timeout: 30000}).catch(() => {});
    await p.evaluate(async () => {
      await loadPart("drawings"); await needLib("THREE", "3D");
      state.user = {uid: "t", email: "t@example.com", role: "admin", name: "Test"}; dwCanView = () => true; dwCanEdit = () => true; window.fbSave = async () => true;
      window.__mk = x => _dwDefaults(Object.assign({id: "t", title: "Test", no: "D1", project: "P", paper: "A3", upm: 1, sym: 6, txt: 2.2, org: [0, 0], items: [], walls: [], cables: [], zones: [], notes: [], rooms: [], opens: [], cols: [], fx: [], grids: [], dims: [], trays: [], revs: [], units: "m", lvl: "GF"}, x));
      window.it = (id, k, x, y, a, p) => ({id, k, x, y, a: a || 0, tag: id.toUpperCase(), p: p || {}}); window.wl = (id, a, b) => ({id, a, b, t: .2, h: 3, j: "c", ty: "int"});
      window.wait = async (f, ms) => { const t = Date.now(); while(!f()){ if(Date.now() - t > ms) return false; await new Promise(r => setTimeout(r, 60)); } return true; };
      const zz = ms => new Promise(r => setTimeout(r, ms)), seen = e => e.isConnected && e.offsetParent !== null && !e.disabled && getComputedStyle(e).visibility !== "hidden", isF = e => e.tagName === "INPUT" && /^(text|number|search|tel|url|email)$/.test(e.type) && !e.readOnly;
      const sgn = e => e ? [e.tagName, e.getAttribute("onclick") || e.getAttribute("onchange") || e.getAttribute("oninput") || "", e.id, e.name || "", isF(e) && !e.getAttribute("onchange") ? e.placeholder : ""].join("|").replace(/(\w:\s*)-?\d+(\.\d+)?/g, "$1#").replace(/-?\d+\.\d+/g, "#") : "", takes = e => /\b(delete|remove|clear)\b|^[\u00D7\u2715\u2716]$/i.test(e.textContent.trim() + " " + (e.getAttribute("aria-label") || "")), hit = e => { const r = e.getBoundingClientRect(), x = r.left + Math.min(r.width / 2, 60), y = r.top + r.height / 2; if(!(r.width > 4 && r.height > 4) || x < 1 || y < 1 || x > innerWidth - 1 || y > innerHeight - 1) return null; const t = document.elementFromPoint(x, y); return t && (e === t || e.contains(t)) ? [x, y] : null; };
      window.typeThenTap = async (root, open, name, max, no) => {
        const o = {n:0, lost:[], gone:[], out:0}, set = () => { const R = root(); return R ? [...R.querySelectorAll("input,button,select,[onclick]")].filter(e => seen(e) && !(no && no.test((e.getAttribute("onclick") || "") + " " + e.textContent.slice(0, 40)))) : []; }; await open(); await zz(90); const L0 = set(), F0 = [...new Set(L0.filter(e => isF(e) && e.hasAttribute("onchange")).map(sgn))], st = Math.max(1, Math.ceil(F0.length / (max || 5)));
        for(const f of F0.filter((_, i) => i % st === 0)) for(const kind of ["field", "button", "key"]){
          await open(); await zz(90); const L = set(), i = L.findIndex(e => sgn(e) === f), t0 = i < 0 ? null : kind === "key" ? L[i + 1] && isF(L[i + 1]) ? L[i + 1] : null : L.slice(i + 1).find(e => kind === "field" ? isF(e) : e.tagName !== "SELECT" && e.tagName !== "INPUT" && !takes(e)); if(!t0) continue; const q = L[i], want = sgn(t0); q.scrollIntoView({block:"center"}); await zz(30); let at = hit(q); if(!at || !hit(t0)){ o.out++; continue; }
          await finger(...at); await zz(40); if(document.activeElement !== q){ o.out++; continue; } q.select(); const v = parseFloat(q.value); await keys(isFinite(v) ? String(Math.round((v * 1.02 + 0.01) * 100) / 100) : q.type === "number" || /decimal|numeric/.test(q.inputMode) ? "3" : "Hall 7"); at = hit(t0); if(!at){ o.out++; continue; }
          let got = ""; const hear = e => { const c = e.target.closest && e.target.closest("button,[onclick]"); if(c && !got) got = sgn(c); }; addEventListener("click", hear, true); await (kind === "key" ? press("Tab") : finger(...at)); await zz(kind === "button" ? 110 : 320); removeEventListener("click", hear, true); o.n++; const ok = kind !== "button" ? sgn(document.activeElement) === want : got === want; if(!ok) (got || set().some(e => sgn(e) === want) ? o.lost : o.gone).push(`${name}: ${f.slice(0, 90)} then ${kind} ${want.slice(0, 90)}`);
        } return o; };
      window.open3 = async d => { state.drawings = [__mk(d)]; await dwOpen(state.drawings[0].id); await dw3dOpen(); return wait(() => _dw3 && _dw3.root && _dw3.dv && _dw3.dv.up, 20000); };
    });
    await p.addScriptTag({path: path.join(__dirname, "reach.js")});      // gkReach(), gkReachLong(): what no finger gets to
    const src = "const ARG=" + JSON.stringify(process.argv[3] || "") + ";\n" + fs.readFileSync(process.argv[2], "utf8");
    console.log(JSON.stringify(await p.evaluate(`(async()=>{${src}\n})()`)));
  }catch(e){ failed = true; console.log("FAILED", String(e.message).slice(0, 1500)); }
  await browser.close(); server.close(); process.exitCode = failed ? 1 : 0;
});
