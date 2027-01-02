// ═════════════════════════════════════════════════════════════════════════
//  v339 · BRAND ACCENT — per device, applied before anything is drawn
//  The accent (EJAF gold unless this phone chose otherwise) marks the active tab and bottom-bar item, the + button, the gold
//  text on navy buttons and the focus rings. This block is the first code the
//  app runs, so the saved accent is on <html> before the first screen is
//  built (the only thing painted earlier is the loading spinner, which is the
//  main colour). A colour picked by hand is never used raw: accentDerive() moves it
//  until it reads on the navy bars and as a ring on the card in Light, Dark
//  and Outdoor. theme.css documents the tokens (--brand-acc*). Print, PDF and
//  report colours never read them.
// ═════════════════════════════════════════════════════════════════════════
const ACCENT_DEFAULT = "#C9A84C";
const ACCENTS = Object.freeze([
  {id:"gold",     lb:"EJAF gold", hex:"#C9A84C"},
  {id:"amber",    lb:"Amber",     hex:"#FFB74D"},
  {id:"sky",      lb:"Sky",       hex:"#4FC3F7"},
  {id:"teal",     lb:"Teal",      hex:"#5BBCB3"},
  {id:"lime",     lb:"Lime",      hex:"#AED581"},
  {id:"coral",    lb:"Coral",     hex:"#FF8A65"},
  {id:"rose",     lb:"Rose",      hex:"#F48FB1"},
  {id:"lavender", lb:"Lavender",  hex:"#B6A1DC"},
]);
// The surfaces the accent must read on: the navy bars (light theme navy, the
// lighter dark-theme navy, the bottom bar), the white card, the dark card. With
// a main colour chosen (v346) they are that colour's own (tintNow, below).
const _ACC_ON = Object.freeze({navy:["#1B3A6B", "#2A3F63", "#142442"], card:"#FFFFFF", dcard:"#1E293D", ink:"#13284A"});
function accentNorm(v){
  const s = String(v == null ? "" : v).trim().replace(/^#?/, "#").toUpperCase();
  if(/^#[0-9A-F]{6}$/.test(s)) return s;
  if(/^#[0-9A-F]{3}$/.test(s)) return "#" + s.slice(1).split("").map(c => c + c).join("");
  return "";
}
function _accRgb(h){ const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
function _accHexOf(c){ return "#" + c.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0")).join("").toUpperCase(); }
function _accLum(c){
  const l = c.map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
  return 0.2126 * l[0] + 0.7152 * l[1] + 0.0722 * l[2];
}
function accentContrast(a, b){
  const x = _accLum(_accRgb(accentNorm(a) || "#000000")), y = _accLum(_accRgb(accentNorm(b) || "#000000"));
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}
function _accMix(h, to, t){ const a = _accRgb(h), b = _accRgb(to); return _accHexOf(a.map((v, i) => v + (b[i] - v) * t)); }
// Step toward white (or black) until every surface clears the ratio.
function _accReach(h, toward, against, ratio){
  let c = h;
  for(let i = 0; i <= 25; i++){
    if(against.every(bg => accentContrast(c, bg) >= ratio)) return c;
    c = _accMix(h, toward, Math.min(1, (i + 1) * 0.04));
  }
  return c;
}
// Every variant the screens use, from one picked colour.
function accentDerive(hex){
  const base = accentNorm(hex) || ACCENT_DEFAULT, ink = tintNow(_ACC_ON.ink);
  const acc = _accReach(base, "#FFFFFF", _ACC_ON.navy.map(tintNow), 4.5);
  const on = accentContrast(acc, ink) >= accentContrast(acc, "#FFFFFF") ? ink : "#FFFFFF";
  return {
    acc, on,
    acc2: _accMix(acc, "#000000", 0.18),
    hi: _accMix(acc, "#FFFFFF", 0.35),
    rgb: _accRgb(acc).join(","),
    lineL: _accReach(acc, "#000000", [_ACC_ON.card], 3.2),
    lineS: _accReach(acc, "#000000", [_ACC_ON.card], 4.6),
    lineD: _accReach(acc, "#FFFFFF", [tintNow(_ACC_ON.dcard)], 3.2),
    bg: _accMix(acc, "#FFFFFF", 0.88),
  };
}
function accentPref(){ try{ return accentNorm(localStorage.getItem("girek-accent")); }catch(e){ return ""; } }
function applyAccent(){
  try{
    const st = document.documentElement.style, hex = accentPref();
    const KEYS = ["--acc", "--acc-2", "--acc-hi", "--acc-rgb", "--acc-on", "--acc-line-l", "--acc-line-s", "--acc-line-d", "--acc-bg"];
    if(!hex || hex === ACCENT_DEFAULT){
      KEYS.forEach(k => st.removeProperty(k));
      if(lookPref()) st.setProperty("--acc-on", tintNow(_ACC_ON.ink));   // v346: words on the gold are written in the main colour chosen
      return;
    }
    const d = accentDerive(hex);
    [d.acc, d.acc2, d.hi, d.rgb, d.on, d.lineL, d.lineS, d.lineD, d.bg].forEach((v, i) => st.setProperty(KEYS[i], v));
  }catch(e){}
}
function setAccent(v){
  const hex = accentNorm(v);
  if(v && !hex){ try{ toast("⚠ Not a colour — use #RRGGBB"); }catch(e){} return; }
  try{ if(!hex || hex === ACCENT_DEFAULT) localStorage.removeItem("girek-accent"); else localStorage.setItem("girek-accent", hex); }catch(e){}
  applyAccent();
  try{ render(); }catch(e){}
}

// ═════════════════════════════════════════════════════════════════════════
//  v346 · MAIN COLOUR AND COLOUR SETS — per device, before anything is drawn
//  Every blue of the screens is written var(--tRRGGBB,#RRGGBB), or
//  rgba(var(--rRRGGBB,r,g,b),a): with nothing chosen no --t… exists and the
//  blue itself shows, so the first look is EJAF's, to the pixel. A main colour
//  gives each of them (LOOK_T) its own value in that colour, with the SAME
//  brightness as the blue it stands for. Contrast is a matter of brightness
//  only, so what was readable on the blue stays readable on every colour. The
//  main colour itself is held at the brightness of the navy or below, and its
//  second tone at that of #2E5FA3 or below: white and the accent always read
//  on them. Colours with a meaning (--st-*, --c-*, drawing systems, projects)
//  are not written this way and never change. Documents, prints and exports
//  are pages of their own without these values, so they keep EJAF's colours.
//  The result is kept as text in girek-look: index.html puts it on the page
//  before the first paint, and lookApply() makes it again after an update.
// ═════════════════════════════════════════════════════════════════════════
const LOOK_NAVY = "#1B3A6B", LOOK_BLUE = "#2E5FA3";
const LOOK_SETS = Object.freeze([
  {id:"ejaf",     lb:"EJAF Blue", main:"#1B3A6B", acc:"#C9A84C", note:"The original"},
  {id:"royal",    lb:"Royal",     main:"#03308B", acc:"#FFB74D", note:"The blue of the EJAF logo"},
  {id:"indigo",   lb:"Indigo",    main:"#35307A", acc:"#4FC3F7", note:"Blue leaning to violet"},
  {id:"petrol",   lb:"Petrol",    main:"#03414B", acc:"#FFB74D", note:"Deep blue-green"},
  {id:"emerald",  lb:"Emerald",   main:"#03432E", acc:"#C9A84C", note:"Dark green and gold"},
  {id:"olive",    lb:"Olive",     main:"#363E1A", acc:"#AED581", note:"Field green"},
  {id:"copper",   lb:"Copper",    main:"#5E2C13", acc:"#FFB74D", note:"Warm brown"},
  {id:"burgundy", lb:"Burgundy",  main:"#6B1B35", acc:"#C9A84C", note:"Wine red and gold"},
  {id:"plum",     lb:"Plum",      main:"#4D296A", acc:"#B6A1DC", note:"Quiet violet"},
  {id:"graphite", lb:"Graphite",  main:"#2F353D", acc:"#5BBCB3", note:"Grey, no colour cast"},
]);
const _lkSrgb = v => v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - 0.055;
function _lkLch(h){
  const [r, g, b] = _accRgb(h).map(v => { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
  const l = Math.cbrt(0.4122214708*r + 0.5363325363*g + 0.0514459929*b), m = Math.cbrt(0.2119034982*r + 0.6806995451*g + 0.1073969566*b), s = Math.cbrt(0.0883024619*r + 0.2817188376*g + 0.6299787005*b);
  const A = 1.9779984951*l - 2.4285922050*m + 0.4505937099*s, B = 0.0259040371*l + 0.7827717662*m - 0.8086757660*s;
  return [0.2104542553*l + 0.7936177850*m - 0.0040720468*s, Math.hypot(A, B), Math.atan2(B, A)];
}
function _lkRgb(L, C, H){          // the colour, with as much of C as a screen can show
  for(let k = 0; k < 40; k++, C *= 0.94){
    const A = C * Math.cos(H), B = C * Math.sin(H), l = (L + 0.3963377774*A + 0.2158037573*B) ** 3, m = (L - 0.1055613458*A - 0.0638541728*B) ** 3, s = (L - 0.0894841775*A - 1.2914855480*B) ** 3;
    const c = [4.0767416621*l - 3.3077115913*m + 0.2309699292*s, -1.2684380046*l + 2.6097574011*m - 0.3413193965*s, -0.0041960863*l - 0.7034186147*m + 1.7076147010*s];
    if(k === 39 || c.every(v => v > -0.0006 && v < 1.0006)) return c.map(v => 255 * _lkSrgb(Math.max(0, Math.min(1, v))));
  }
}
function _lkAt(Y, C, H){           // the colour of that hue whose brightness is Y
  let a = 0, b = 1; const at = L => _accHexOf(_lkRgb(L, C, H)), lum = h => _accLum(_accRgb(h));
  for(let i = 0; i < 20; i++){ const L = (a + b) / 2; if(_accLum(_lkRgb(L, C, H)) < Y) a = L; else b = L; }
  // a screen has 256 steps: of the nearest ones, take the side that adds contrast
  const dark = Y < 0.18; let L = dark ? a : b, c = at(L);
  for(let i = 0; i < 12 && (dark ? lum(c) > Y : lum(c) < Y); i++){ L += dark ? -0.001 : 0.001; c = at(Math.max(0, Math.min(1, L))); }
  return c;
}
// The main colour and its second tone, from any colour picked.
function lookPair(hex){
  const p = accentNorm(hex) || LOOK_NAVY;
  if(p === LOOK_NAVY) return [LOOK_NAVY, LOOK_BLUE];
  const Y = _accLum(_accRgb(p)), Y1 = _accLum(_accRgb(LOOK_NAVY)), Y2 = _accLum(_accRgb(LOOK_BLUE)), [, C, H] = _lkLch(p);
  return [Y <= Y1 ? p : _lkAt(Y1, C, H), Y > Y1 * 1.7 && Y <= Y2 ? p : _lkAt(Y2 * 0.97, Math.min(C * 1.25, 0.19), H)];
}
// What one blue becomes. Strong blues keep their strength; pale ones and greys
// take only a breath of a colour that could be taken for red, amber or green
// (danger, warning, done).
function _lkTint(hex, m1, m2, soft){
  const [, C1, H] = _lkLch(m1), c2 = _lkLch(m2)[1], C0 = _lkLch(LOOK_NAVY)[1], [, C] = _lkLch(hex), Y = _accLum(_accRgb(hex));
  const d = ((H * 180 / Math.PI) + 360) % 360, near = d < 50 || d > 350 ? 0.5 : d < 110 ? 0.6 : d < 170 ? 0.65 : 1, k = Math.min(1.1, C1 / C0);
  const strong = !soft && Y < 0.15 && C > 0.05;
  return _lkAt(Y, strong ? Math.min(C * k, (Y < 0.06 ? C1 : Math.max(C1, c2)) * 1.1) : C * k * near, H);
}
// The blues of the screens. A name used in the styles or the modules and
// missing here (or the other way round) stops the audit.
const LOOK_T = "r0055AA r031432 r080E1C r081020 r0A1220 r0A1222 r0A1428 r0A162E r0B1830 r0F172A r0F1E3C r0F2347 r10203C r13284A r142442 r142850 r152238 r1565C0 r1B3A6B r2E5FA3 rC8D7EB s0277BD s03308B s0D47A1 s1565C0 s2E5FA3 s42A5F5 t0055AA t03308B t070C15 t070E1C t0B111B t0B1424 t0B2550 t0E1E3C t0F2347 t101B2E t101F3C t12324F t13284A t132A52 t141C2B t142442 t16305A t182135 t18223A t18233A t1A1A2E t1A202C t1A237E t1A4DB5 t1B2740 t1B2A33 t1B2A44 t1B2A45 t1B2C45 t1B2C47 t1B3A6B t1B4F72 t1C2430 t1E293B t1E293D t1E2E4A t1F2A37 t1F2C45 t202B3E t232C36 t243758 t24518F t283593 t2874A6 t2A3D5C t2A3F63 t2B4570 t2E3F60 t2E5FA3 t334155 t33425E t35507E t37474F t3949AB t3D4A5C t3E5A85 t445566 t475569 t4A5565 t4A5568 t546E7A t59677A t5A6B80 t5B6675 t5B6C86 t5B8BD6 t5E9BFF t5F6E82 t64748B t6B7B8F t7285A0 t78A6EE t7A8AA0 t7FB2F0 t7FB3F0 t8296AD t8496AC t8899AA t8A97AB t8A9AB0 t8AA8C8 t8FA1B8 t8FB4E8 t8FB4FF t90CAF9 t93A3BC t93BAEA t94A3B8 t9AA7B8 t9AAABF t9DC0F0 t9FA8DA t9FB0C6 t9FB6D2 t9FC0FF tA7B7CD tA9B4FF tA9C4F0 tB3D4FF tB8C6DC tB8CCE0 tB8CFE8 tB9C6DA tBBDEFB tBFD3F2 tBFD3FF tC4D0E0 tC5CAE9 tC6D2E2 tC9D5E6 tC9DAF5 tCBD5E0 tCBD5E1 tD3DCEA tD5DCE4 tD5DCE6 tD6E0F5 tD6E4F0 tD9E0E8 tDCE6F7 tE0E6ED tE0E8F0 tE0F0FF tE1F5FE tE2E8F0 tE3E8EE tE3ECF7 tE3F2FD tE7EFF7 tE8EAF6 tE8EDF5 tE8EEF7 tE8F0F9 tE8F0FE tE8F4FD tE9EEF3 tECEFF1 tEDF1F7 tEDF2FA tEEF2F6 tEEF3FB tEEF4FF tF0F2F7 tF0F4FA tF0F4FF tF0F7FF tF1F5F9 tF2F4F7 tF5F7FA tF5F7FF tF5F8FC tF6F8FB tF6FAFE tF7F9FC tF7F9FF tF7FAFC tF7FAFF tF8FAFC tF8FAFD tF8FAFF tFBFDFF".split(" ");
const LOOK_V = 1;                       // raised when the sums above change, so a kept girek-look is made again
let _lkMap = null;                      // blue -> its colour now; null while the first look is on
function tintNow(hex){ return (_lkMap && _lkMap[String(hex).slice(1).toUpperCase()]) || hex; }
function lookPref(){ try{ return accentNorm(localStorage.getItem("girek-main")); }catch(e){ return ""; } }
function _lkMake(main){                 // t…: a colour, r…: its three numbers, s…: a note's or a link's colour, always quiet
  const [m1, m2] = lookPair(main), map = {}, out = [];
  LOOK_T.forEach(k => { const h = "#" + k.slice(1), v = h === LOOK_NAVY ? m1 : h === LOOK_BLUE && k[0] !== "s" ? m2 : _lkTint(h, m1, m2, k[0] === "s");
    if(k[0] === "t") map[k.slice(1)] = v; out.push("--" + k + ":" + (k[0] === "r" ? _accRgb(v).join(",") : v)); });
  out.push("--lkPin:0,0,0", "--lkWarm:#FFEBD9");                       // two marks that lie on the second tone
  return {map, css:out.join(";") + ";"};
}
function lookApply(){
  const m = lookPref(), main = m === LOOK_NAVY ? "" : m; let css = "";
  if(main){
    const tag = `--lk:${lookPair(main)[0]},${LOOK_V},${LOOK_T.length},${main};`; let was = "";
    try{ was = localStorage.getItem("girek-look") || ""; }catch(e){}
    if(was.startsWith(tag)){ css = was; _lkMap = {}; css.replace(/--t([0-9A-F]{6}):(#[0-9A-F]{6})/g, (x, k, v) => { _lkMap[k] = v; }); }
    else{ const L = _lkMake(main); _lkMap = L.map; css = tag + L.css; }
  }else _lkMap = null;
  try{ if(css) localStorage.setItem("girek-look", css); else localStorage.removeItem("girek-look"); }catch(e){}
  try{
    let s = document.getElementById("lookCss");
    if(css){ if(!s){ s = document.createElement("style"); s.id = "lookCss"; document.head.appendChild(s); } s.textContent = ":root{" + css + "}"; }
    else if(s) s.remove();
    const q = document.querySelector('meta[name="theme-color"]');        // the phone's status bar
    if(q) q.setAttribute("content", main ? lookPair(main)[0] : "#03308B");
  }catch(e){}
}
// Which ready set is on: "" when the colours are the person's own mix.
function lookOf(){
  const m = lookPref() || LOOK_NAVY, a = accentPref() || ACCENT_DEFAULT; let p = "light"; try{ p = currentPalette(); }catch(e){}
  const s = LOOK_SETS.find(x => x.main === m && x.acc === a); return s && p === "light" ? s.id : "";
}
function _lkKeep(key, v){ try{ if(v) localStorage.setItem(key, v); else localStorage.removeItem(key); }catch(e){} }
function setLook(id){                   // a set brings its main colour, its accent and the surface that goes with them
  const s = LOOK_SETS.find(x => x.id === id); if(!s) return;
  _lkKeep("girek-main", s.main === LOOK_NAVY ? "" : s.main); _lkKeep("girek-accent", s.acc === ACCENT_DEFAULT ? "" : s.acc); _lkKeep("girek-palette", "");
  lookApply(); applyAccent(); try{ applyThemePref(); }catch(e){}
  try{ render(); }catch(e){}
}
function setMain(v){                    // the main colour alone; the accent and the surface stay as they are
  const hex = accentNorm(v);
  if(v && !hex){ try{ toast("⚠ Not a colour — use #RRGGBB"); }catch(e){} return; }
  _lkKeep("girek-main", hex === LOOK_NAVY ? "" : hex);
  lookApply(); applyAccent();
  try{ render(); }catch(e){}
}
lookApply();
applyAccent();
Object.assign(window, {ACCENTS, ACCENT_DEFAULT, accentNorm, accentContrast, accentDerive, accentPref, applyAccent, setAccent,
  LOOK_SETS, LOOK_T, lookPair, lookPref, lookApply, lookOf, setLook, setMain, tintNow});

// ═══════════════════════════════════════════════════════════════════════
//  CONSTANTS & STATE
// ═══════════════════════════════════════════════════════════════════════
const EMPLOYEES_DEFAULT = ["Siwar Sheikho","Nawar Raffo","Luay Alrasheed","Elias","Abdullah"];

// ── Technical classification options for Resolution (Phase 1: fixed in code) ──
const WORK_TYPES = ["Onsite","Remote","In Office","Travel","From Home"];
const TASK_STATUSES = ["New","Assigned","In Progress","Pending","On Hold","Resolved","Closed","Cancelled"];
const TASK_CATEGORIES = {
  "Network": ["Troubleshooting","Configuration","Installation","Cabling / Patch","Connectivity Issue","Optimization"],
  "CCTV": ["Camera Installation","Camera Troubleshooting","NVR/DVR/IVS Configuration","NVR/DVR/IVS Issue","Recording / Playback Issue","Camera Adjustment","Storage Issue"],
  "System": ["Server Installation","OS Installation / Configuration","Application Support","System Troubleshooting","Backup / Restore","User Management","Performance Issue"],
  "Onsite Survey": ["Site Survey","Technical Assessment","Coverage Analysis","Pre-Installation Survey","Documentation"],
  "Maintenance": ["Preventive Maintenance (PM)","Corrective Maintenance (CM)","Inspection / Health Check","Cleaning","Firmware / Software Update"],
  "Deployment": ["Device Installation","System Deployment","Network Setup","CCTV Deployment","System Integration"],
  "General": ["Technical Support","Consultation","Follow-up","Escalation"],
  "CR": ["Configuration Change","Access / Permission Change","Firewall / Security Change","Network Change","System Upgrade / Patch","Backup Policy Change"],
};

// ── Dynamic getters: read from Firestore if seeded, else fall back to constants ──
function getWorkTypes(){
  const fromDb = (state.techWorkTypes||[]).slice().sort((a,b)=>(a.order||0)-(b.order||0)).map(x=>x.name).filter(Boolean);
  return fromDb.length ? fromDb : WORK_TYPES;
}
function getTaskStatuses(){
  const fromDb = (state.techStatuses||[]).slice().sort((a,b)=>(a.order||0)-(b.order||0)).map(x=>x.name).filter(Boolean);
  return fromDb.length ? fromDb : TASK_STATUSES;
}
// ═══════════════════════════════════════════════════════════════════════
//  SYSTEM REPORT TEMPLATES — v126
//  Each ELV discipline is DATA, not code: its info fields, its default
//  inspection checklist (written against the governing standards) and the
//  standards line printed in the PDF. Adding a seventh system later is a
//  data block, never new logic.
//  Checklists are defaults only — Technical Classifications → Check Lists
//  overrides them per system (stored in the `systemChecks` collection).
// ═══════════════════════════════════════════════════════════════════════
const SYS_TEMPLATES = [
  {
    id:"cctv", short:"CCTV", name:"CCTV / Video Surveillance", icon:"📹", color:"#1565C0",
    match:["cctv","camera","video","surveillance"],
    standards:"IEC/EN 62676-4 (planning, installation, testing, commissioning & maintenance of video surveillance systems) · IEC 62676-1-1 & 1-2 (system and transmission performance) · BS 7958 (management & operation)",
    fields:[
      {k:"nvr",   l:"NVR / VMS make & model"},
      {k:"cams",  l:"Number of cameras"},
      {k:"ret",   l:"Recording retention (days)"},
      {k:"stor",  l:"Storage capacity / free space"},
    ],
    checks:[
      "Camera housings, brackets and mountings secure and undamaged",
      "Field of view unobstructed and matching the design intent",
      "Image quality, focus and resolution verified against DORI category",
      "Day/night switching and IR illumination verified after dark",
      "Recording continuity verified — no gaps in the review period",
      "Retention period meets the agreed policy",
      "Recorder / VMS health: disks, RAID status and temperature",
      "Storage capacity and free space adequate",
      "System date and time synchronised (NTP) across all devices",
      "Motion detection / video analytics rules verified",
      "Video export and playback test performed",
      "PoE switches, power supplies and UPS verified",
      "Cabling, connectors and terminations inspected",
      "Remote and mobile access verified",
      "User accounts and access rights reviewed",
      "Firmware versions recorded and update status assessed",
    ],
  },
  {
    id:"fire", short:"Fire Alarm", name:"Fire Alarm System", icon:"🔥", color:"#C62828",
    match:["fire","alarm","fire alarm"],
    standards:"NFPA 72 (National Fire Alarm and Signaling Code) · EN 54 series (fire detection and fire alarm systems) · ISO 7240",
    fields:[
      {k:"panel", l:"Panel manufacturer & model"},
      {k:"zones", l:"Zones / loops"},
      {k:"dets",  l:"Number of detectors"},
      {k:"batt",  l:"Standby battery (Ah)"},
    ],
    checks:[
      "Control panel in normal state — no fault, fire or disablement indications",
      "Standby batteries: voltage, terminals and load test",
      "Mains supply and charger output verified",
      "Smoke detectors functionally tested per the sampling schedule",
      "Heat detectors functionally tested",
      "Manual call points operated and reset",
      "Sounders and voice alarm audibility verified",
      "Visual alarm devices (beacons / strobes) verified",
      "Zone and loop indication correct at panel and repeaters",
      "Cause & effect matrix verified",
      "Interfaces tested: HVAC shutdown, door release, lift homing, suppression release",
      "Fault and disablement indication test",
      "Event log reviewed and printed",
      "Remote monitoring / ARC signal transmission test",
      "Zone charts, documentation and spare parts available on site",
    ],
  },
  {
    id:"acs", short:"Access", name:"Access Control System", icon:"🚪", color:"#00695C",
    match:["access","acs","access control"],
    standards:"EN/IEC 60839-11-1 (electronic access control — system and component requirements) · EN/IEC 60839-11-2 (application guidelines) · life-safety egress requirements",
    fields:[
      {k:"ctrl",  l:"Controller make & model"},
      {k:"doors", l:"Number of doors"},
      {k:"rdrs",  l:"Number of readers"},
      {k:"cred",  l:"Credential type"},
      {k:"srv",   l:"Server / software version"},
    ],
    checks:[
      "Controllers, power supplies and enclosures inspected",
      "Readers operational — credential read range and user feedback",
      "Door contacts and request-to-exit devices functional",
      "Locking devices (maglocks / electric strikes) operating correctly",
      "Fail-safe / fail-secure behaviour verified against the fire strategy",
      "Emergency release and break-glass units tested",
      "Interface with fire alarm verified — doors release on alarm",
      "Door forced-open and held-open alarms verified",
      "Anti-passback and interlock rules verified",
      "Time schedules and access levels verified",
      "Battery backup autonomy verified",
      "Credential enrolment and revocation audit performed",
      "Event log and audit trail reviewed",
      "Server / controller database backup verified",
      "Tamper detection tested",
    ],
  },
  {
    id:"ids", short:"Intrusion", name:"Intrusion / Hold-up System", icon:"🚨", color:"#7B1FA2",
    match:["intrusion","intruder","burglar","ids"],
    standards:"EN 50131-1 (intrusion and hold-up systems — system requirements, security Grades 1–4) · IEC 62642 · EN 50131-6 (power supplies) · EN 50130-5 (environmental classes)",
    fields:[
      {k:"grade", l:"Security grade (1–4)"},
      {k:"envc",  l:"Environmental class (I–IV)"},
      {k:"panel", l:"Panel make & model"},
      {k:"zones", l:"Number of zones"},
      {k:"arc",   l:"ARC / monitoring centre"},
      {k:"paths", l:"Communication paths"},
    ],
    checks:[
      "Control and indicating equipment inspected — no fault conditions",
      "Keypads and arming devices operational",
      "Movement detectors walk-tested (PIR / dual-technology)",
      "Magnetic and opening contacts verified",
      "Glass-break and shock detectors tested",
      "Hold-up and panic devices tested",
      "Internal and external sounders / strobes verified",
      "Tamper circuits on all devices and enclosures tested",
      "Standby battery autonomy verified for the declared grade",
      "Entry / exit timers and zone programming verified",
      "Communication paths tested (IP / GSM — dual path where fitted)",
      "Signal transmission to the alarm receiving centre confirmed",
      "Set and unset (arming) sequence verified",
      "Event log reviewed",
      "Declared security grade still appropriate to the assessed risk",
    ],
  },
  {
    id:"net", short:"Network", name:"Network / Structured Cabling", icon:"🌐", color:"#2E5FA3",
    match:["network","networking","lan","cabling","it"],
    standards:"ANSI/TIA-568 (balanced twisted-pair and optical cabling) · TIA-606 (administration & labelling) · TIA-607 (bonding & grounding) · TIA-569 (pathways & spaces) · ISO/IEC 11801 · TIA-942 (data centres)",
    fields:[
      {k:"cat",   l:"Cable category / fibre type"},
      {k:"links", l:"Number of links tested"},
      {k:"sw",    l:"Switch models"},
      {k:"tester",l:"Tester model & calibration date"},
    ],
    checks:[
      "Permanent-link certification: wire map, length, insertion loss, NEXT / PS-NEXT, return loss (TIA-568)",
      "Fibre links tested: insertion loss, OTDR trace and connector end-face inspection",
      "Labelling and administration records per TIA-606",
      "Bonding and grounding verified per TIA-607",
      "Pathways, bend radius and cable dressing inspected (TIA-569)",
      "Patch panels and outlets secure and correctly terminated",
      "Rack / cabinet condition, airflow and cable management",
      "Switch health: port errors, CRC counters, utilisation and temperature",
      "Configuration backups taken and stored securely",
      "Firmware versions recorded and update status assessed",
      "UPS runtime and battery health verified",
      "Environmental conditions within limits (TIA-942)",
      "IP addressing and VLAN documentation current",
      "Redundancy and failover paths verified",
      "Remote management access and credentials reviewed",
    ],
  },
  {
    id:"elv", short:"ELV", name:"ELV Systems (General)", icon:"⚡", color:"#E65100",
    match:["elv","extra low voltage","pa","public address","bms"],
    standards:"EN 50130-4 (EMC immunity — product family standard covering fire, intruder, hold-up, CCTV, access control and social alarm components) · EN 50130-5 (environmental) · discipline standards per sub-system",
    fields:[
      {k:"subs",  l:"Sub-systems covered"},
      {k:"integ", l:"Integration platform"},
    ],
    checks:[
      "All ELV sub-system panels inspected and in normal state",
      "Power supplies, UPS and battery autonomy verified",
      "Earthing and bonding verified",
      "Containment, trunking and cable routes inspected",
      "Labelling and as-built documentation current",
      "Integration and interfaces between sub-systems verified",
      "EMC and environmental conditions acceptable (EN 50130-4 / -5)",
      "Public address / voice evacuation audibility verified",
      "Time synchronisation across sub-systems",
      "Operator training records and O&M manuals available",
      "Spare parts inventory verified",
      "Outstanding defects from the previous visit closed",
    ],
  },
  {
    id:"elvi", short:"ELV+", name:"ELV \u2014 Integrated Systems", icon:"\ud83e\udde9", color:"#4527A0",
    multi:true,          // reports SEVERAL sub-systems in one document
    match:[],            // never auto-matched from a device System field
    standards:"EN 50130-4 (EMC immunity \u2014 product family standard) \u00b7 EN 50130-5 (environmental classes) \u00b7 plus the governing standards of every sub-system included in the scope below",
    fields:[
      {k:"integ",  l:"Integration platform"},
      {k:"integv", l:"Platform version / build"},
      {k:"visit",  l:"Visit type (PM / CM / handover)"},
      {k:"scope",  l:"Contract / scope reference"},
    ],
    checks:[
      "Integrated platform operational \u2014 no unacknowledged alarms or offline devices",
      "All sub-system panels and head-end equipment inspected and in normal state",
      "Interfaces between sub-systems verified against the cause & effect matrix",
      "Time synchronisation across all sub-systems verified (single reference source)",
      "Power supplies, UPS and battery autonomy verified for each sub-system",
      "Earthing and bonding verified",
      "EMC and environmental conditions acceptable (EN 50130-4 / -5)",
      "Containment, trunking, cable routes and labelling inspected",
      "Server and database backups verified, restore path tested",
      "User accounts, roles and privileges reviewed across all platforms",
      "Firmware and software versions recorded, update status assessed",
      "As-built documentation, O&M manuals and drawings current",
      "Operator training records verified",
      "Spare parts inventory verified",
      "Outstanding defects from the previous visit closed",
    ],
  },
];

// \u2550\u2550\u2550 ELV SUB-SYSTEMS \u2014 the scope catalogue of the integrated report \u2550\u2550\u2550
// Entries whose id equals a SYS_TEMPLATES id inherit that discipline's full
// checklist and standards (so an admin edit to the CCTV list flows straight
// through here). Entries carrying their own `checks` are standalone.
// `sup:true` marks supporting infrastructure rather than an ELV discipline.
const ELV_SUBS = [
  {id:"cctv", name:"CCTV / Video Surveillance",   icon:"\ud83d\udcf9", color:"#1565C0", match:["cctv","camera","video","surveillance"]},
  {id:"acs",  name:"Access Control System",       icon:"\ud83d\udeaa", color:"#00695C", match:["access","acs"]},
  {id:"ids",  name:"Intrusion / Hold-up System",  icon:"\ud83d\udea8", color:"#7B1FA2", match:["intrusion","intruder","burglar","ids"]},
  {id:"fire", name:"Fire Alarm System",           icon:"\ud83d\udd25", color:"#C62828", match:["fire alarm","fire"]},
  {id:"net",  name:"Network / Structured Cabling",icon:"\ud83c\udf10", color:"#2E5FA3", match:["network","networking","lan","cabling","structured"]},
  {
    id:"pava", name:"Public Address / Voice Alarm", icon:"\ud83d\udce3", color:"#00838F",
    match:["public address","voice alarm","voice evacuation","pava","pa/va","pa system"],
    standards:"EN 54-16 (voice alarm control and indicating equipment) \u00b7 EN 54-24 (loudspeakers) \u00b7 ISO 7240-16 \u00b7 IEC 60849 \u00b7 NFPA 72 Chapter 24 (emergency communications)",
    checks:[
      "Amplifier racks and power supplies inspected \u2014 no fault indications",
      "Standby amplifier automatic changeover tested",
      "Loudspeaker line impedance and earth-fault monitoring verified (EN 54-16)",
      "Sound pressure level measured per zone against the design target",
      "Speech intelligibility verified (STI-PA where specified)",
      "Zone selection, priority and override logic verified",
      "Emergency microphone and pre-recorded messages tested",
      "Interface with fire alarm \u2014 alert and evacuation messages verified",
      "Standby battery autonomy verified",
      "Cable fault monitoring and reporting verified",
      "Background music separation and volume limits verified",
    ],
  },
  {
    id:"ups", name:"UPS / DC Power", icon:"\ud83d\udd0b", color:"#EF6C00", sup:true,
    match:["ups","uninterruptible","battery","dc power","rectifier"],
    standards:"IEC 62040-3 (UPS performance and test requirements) \u00b7 EN 50171 (central power supply systems) \u00b7 IEEE 1188 (valve-regulated battery maintenance) \u00b7 IEC 62485-2 (battery safety)",
    checks:[
      "Input and output voltage, frequency and phase readings recorded",
      "Load percentage and power factor within the rated capacity",
      "Battery block voltages, internal resistance and terminal torque verified (IEEE 1188)",
      "Battery autonomy / runtime test performed at the declared load",
      "Battery installation date and replacement due date recorded",
      "Charger float and boost voltages verified",
      "Static and maintenance bypass transfer tested",
      "Alarms, fault indications and event log reviewed",
      "Cooling fans, air filters and ventilation inspected",
      "Battery room / cabinet temperature within limits (IEC 62485-2)",
      "Earthing and bonding of the UPS and battery frame verified",
      "Downstream distribution and breaker coordination verified",
      "Remote monitoring / SNMP notification verified",
      "Firmware version recorded",
    ],
  },
  {
    id:"bms", name:"BMS / Building Management", icon:"\ud83c\udfe2", color:"#546E7A",
    match:["bms","building management","building automation","bacnet","hvac control"],
    standards:"ISO 16484 (building automation and control systems) \u00b7 ASHRAE 135 / ISO 16484-5 (BACnet) \u00b7 EN 15232 (energy performance of building automation)",
    checks:[
      "Head-end workstation and servers operational \u2014 no unacknowledged alarms",
      "Controllers and field panels inspected, communications healthy",
      "Sensor calibration verified (temperature, humidity, pressure, CO / CO2)",
      "Actuators, valves and dampers stroked and verified",
      "Setpoints, time schedules and trend logs reviewed",
      "Alarm routing and notification tested",
      "Interlocks with fire alarm verified (HVAC shutdown / smoke dampers)",
      "Protocol gateways and network integration verified (BACnet / Modbus)",
      "Database backup taken and restore path verified",
      "Graphics and as-built points list current",
    ],
  },
  {
    id:"icom", name:"Intercom / Video Door Entry", icon:"\ud83d\udcde", color:"#5D4037",
    match:["intercom","door entry","video door","door phone"],
    standards:"EN 50486 (audio and video door entry systems) \u00b7 EN/IEC 60839-11-1 where linked to access control",
    checks:[
      "Entrance panels and call buttons operational",
      "Audio quality verified in both directions",
      "Video image quality at door stations verified",
      "Door release integration with access control verified",
      "Indoor monitors / handsets tested per unit",
      "Power supplies and battery backup verified",
      "Cabling, terminations and enclosures inspected",
      "Directory and unit programming verified",
    ],
  },
  {
    id:"gate", name:"Barriers / Gates / ANPR", icon:"\ud83d\udea7", color:"#795548",
    match:["barrier","gate","anpr","lpr","boom","turnstile"],
    standards:"EN 12453 (safety in use of power-operated doors and gates) \u00b7 EN 12978 (safety devices) \u00b7 EN 12604 / EN 12605 (mechanical aspects)",
    checks:[
      "Mechanical operation, alignment and lubrication verified",
      "Safety devices tested \u2014 photocells, loops, pressure-sensitive edges (EN 12978)",
      "Force limitation and closing force verified (EN 12453)",
      "Emergency manual release tested",
      "Vehicle detection loops verified",
      "ANPR / LPR read accuracy verified against a test sample",
      "Integration with access control and visitor management verified",
      "Warning lights, signage and audible alerts operational",
      "Control panel, motor and gearbox inspected",
    ],
  },
  {
    id:"nurse", name:"Nurse Call", icon:"\ud83d\udecf\ufe0f", color:"#AD1457",
    match:["nurse call","nurse","patient call"],
    standards:"EN 50134 series (social alarm systems) \u00b7 VDE 0834 (nurse call systems) \u00b7 HTM 08-03 where applicable",
    checks:[
      "Bedside and bathroom call points tested per room",
      "Pull-cord and pressure-mat devices verified",
      "Corridor lamps and zone indicators verified",
      "Nurse station display and call queue verified",
      "Call escalation and timeout logic verified",
      "Presence / attendance and reassurance functions verified",
      "Standby battery autonomy verified",
      "Event log and response-time report reviewed",
    ],
  },
  {
    id:"clock", name:"Master Clock / Time Sync", icon:"\ud83d\udd50", color:"#37474F", sup:true,
    match:["master clock","time sync","ntp","clock system"],
    standards:"IEEE 1588 (Precision Time Protocol) \u00b7 RFC 5905 (NTPv4) \u00b7 EN 60950 for the equipment",
    checks:[
      "Master clock GPS / radio reference lock verified",
      "Time distribution verified to all sub-systems (NTP / PTP)",
      "Slave clock accuracy checked at sample locations",
      "Daylight-saving and time-zone configuration verified",
      "Holdover accuracy on reference loss verified",
      "Battery backup verified",
    ],
  },
];

// \u2550\u2550\u2550 CROSS-SYSTEM INTERFACES \u2014 only shown when BOTH sides are in scope \u2550\u2550\u2550
const ELV_INTEG = [
  {a:"fire", b:"acs",   d:"Fire alarm releases access-controlled doors on evacuation"},
  {a:"fire", b:"pava",  d:"Fire alarm triggers alert and voice evacuation messages"},
  {a:"fire", b:"bms",   d:"Fire alarm initiates HVAC shutdown and smoke damper control"},
  {a:"fire", b:"cctv",  d:"Fire event calls up associated cameras and bookmarks video"},
  {a:"fire", b:"gate",  d:"Fire alarm opens barriers for emergency vehicle access"},
  {a:"fire", b:"nurse", d:"Fire alarm indication repeated at the nurse station"},
  {a:"ids",  b:"cctv",  d:"Intrusion alarm calls up the camera and starts alarm recording"},
  {a:"ids",  b:"acs",   d:"Arming inhibited while doors are held open or occupancy is present"},
  {a:"ids",  b:"pava",  d:"Intrusion alarm announced over the public address system"},
  {a:"acs",  b:"cctv",  d:"Access events tagged to video \u2014 cardholder image verification"},
  {a:"acs",  b:"icom",  d:"Intercom door release routed through access control"},
  {a:"acs",  b:"gate",  d:"Credential or ANPR read grants vehicle access"},
  {a:"cctv", b:"net",   d:"Video VLAN, QoS and bandwidth verified end to end"},
  {a:"ups",  b:"net",   d:"Network core and edge switches on the protected UPS supply"},
  {a:"ups",  b:"cctv",  d:"Recorders and PoE switches on the protected UPS supply"},
  {a:"ups",  b:"acs",   d:"Controllers and locking supplies on the protected UPS supply"},
  {a:"ups",  b:"fire",  d:"Fire panel supply independent of the UPS, per the fire strategy"},
  {a:"clock",b:"net",   d:"Single time reference distributed \u2014 event logs correlate across systems"},
  {a:"nurse",b:"pava",  d:"Nurse call escalation announced over public address where configured"},
  {a:"bms",  b:"net",   d:"BMS controller network segregated and reachable"},
];

const sysTemplate = (id)=> SYS_TEMPLATES.find(t=>t.id===id) || SYS_TEMPLATES[0];
const elvSub = (id)=> ELV_SUBS.find(s=>s.id===id) || null;
// A "check group" is anything holding an editable checklist: a system template
// OR a standalone ELV sub-system. Template-backed subs resolve to the template,
// so one admin edit serves both the single and the integrated report.
const chkGroup = (id)=> SYS_TEMPLATES.find(t=>t.id===id) || ELV_SUBS.find(s=>s.id===id) || SYS_TEMPLATES[0];
// Groups the admin can customise in Technical Classifications -> Check Lists
const chkGroups = ()=> SYS_TEMPLATES.concat(ELV_SUBS.filter(s=>s.checks));
// Best-guess mapping from a device's System field to an ELV sub-system
function elvSubForName(name){
  const n=String(name||"").trim().toLowerCase();
  if(!n) return null;
  return ELV_SUBS.find(s=>(s.match||[]).some(m=>n.includes(m))) || null;
}
// Interfaces whose BOTH endpoints are in the selected scope
function elvInterfaces(subs){
  const set=new Set(subs||[]);
  return ELV_INTEG.filter(x=>set.has(x.a)&&set.has(x.b));
}
// Effective checklist: admin-edited items for this template, else the standards defaults
function getSysCheckItems(tplId){
  const custom=(state.systemChecks||[]).filter(x=>x.template===tplId)
    .slice().sort((a,b)=>(a.order||0)-(b.order||0)).map(x=>x.name).filter(Boolean);
  return custom.length ? custom : (chkGroup(tplId).checks||[]);
}
// Best-guess mapping from a device's System field to a report template
function sysTemplateForName(name){
  const n=String(name||"").trim().toLowerCase();
  if(!n) return null;
  return SYS_TEMPLATES.find(t=>t.match.some(m=>n.includes(m))) || null;
}
Object.assign(window,{SYS_TEMPLATES,ELV_SUBS,ELV_INTEG,sysTemplate,elvSub,chkGroup,chkGroups,
  getSysCheckItems,sysTemplateForName,elvSubForName,elvInterfaces});

// ═══════════════════════════════════════════════════════════════════════
//  WORK ITEMS (threads) — v125
//  A daily entry is an EVENT (one visit/session). Several entries about the
//  same job form ONE work item whose CURRENT status is the status of its
//  latest entry. Counting entries by status double-counts a job that moved
//  In Progress → Closed; counting WORK ITEMS is the truth.
//
//  Grouping rules, in order:
//   1. Explicit `threadId` on the entry always wins (set via "continue this
//      work item" in the form) — lets us merge entries whose classification
//      differs, or split deliberately.
//   2. Otherwise entries group by SIGNATURE (project|area|site|device|
//      category|subcategory) — so every legacy entry threads retroactively
//      with no data migration at all.
//   3. A closing status ENDS the thread. A later entry with the same
//      signature starts a NEW work item — so a fault that recurs months
//      later is correctly a second job, not a resurrected one.
// ═══════════════════════════════════════════════════════════════════════
let _wiCache = null;   // single-entry memo for buildWorkItems (see below)
const CLOSED_STATUS_RE = /(closed|resolved|done|complete|finished|cancel)/i;
// v347: the statuses are the company's own words. "Incomplete", "Unresolved" or
// "Not done" hold the word of a closed one, and the job left every open list.
const OPEN_STATUS_RE = /\b(incomplete|uncompleted|unresolved|unfinished|undone|(not|partly|partially|part|half)[\s-]+(yet[\s-]+|fully[\s-]+)?(closed|resolved|done|complete|finished))/i;
function isClosedStatus(s){ s = String(s||""); return CLOSED_STATUS_RE.test(s) && !OPEN_STATUS_RE.test(s); }
// A work item moved on the Board (v277) without a visit carries the move on
// its LAST entry as `wiMoves` — no invented hours, no fake visit. The entry's
// own status is untouched; the item's status is the latest move, until the
// next real visit, which is newer and therefore wins. Each move remembers the
// entry status it was made over (`base`): if the entry itself is later edited
// to another status, that edit is the newer word and the old moves lapse.
function wiMovesOf(r){
  if(!r || !Array.isArray(r.wiMoves)) return [];
  const base = String(r.taskStatus || "");
  return r.wiMoves.filter(m => m && m.to && (m.base == null || String(m.base) === base));
}
function wiEffStatus(r){
  const mv = wiMovesOf(r);
  return mv.length ? String(mv[mv.length-1].to) : ((r && r.taskStatus) || "");
}

function wiSignature(r){
  return [r.project,r.area,r.site,r.deviceSerial,r.taskCategory,r.taskSubcategory]
    .map(x=>String(x||"").trim().toLowerCase()).join("|");
}
// chronological order key for entries (date, then entry no, then created)
function _wiOrd(r){ return `${r.date||""}|${String(r.entryNo||0).padStart(6,"0")}|${r.id||""}`; }

// Build work items from a set of daily rows.
// ── memoised on the exact row set ──
// The dashboard alone calls this three or four times per paint (stalled panel,
// status counts, the work-item list), and the Technical Report calls it again;
// every call re-sorts and re-threads the WHOLE work log. The result is a pure
// function of `rows`, so a one-entry cache keyed on that array's identity and
// length removes the repeats within a paint while a genuinely different set
// still recomputes. Identity alone is not enough — callers pass freshly
// filtered arrays — so the key also carries the first and last row ids.
function buildWorkItems(rows){
  const _src = rows || [];
  const _key = _src.length ? (_src.length+"|"+(_src[0]&&_src[0].id)+"|"+
               (_src[_src.length-1]&&_src[_src.length-1].id)+"|"+
               (_src[0]&&_src[0].taskStatus)+"|"+(_src[_src.length-1]&&_src[_src.length-1].taskStatus)+"|"+(window._wiRev||0)) : "0";
  if(_wiCache && _wiCache.arr === _src && _wiCache.key === _key) return _wiCache.out;
  const sorted=(rows||[]).slice().sort((a,b)=>_wiOrd(a).localeCompare(_wiOrd(b)));
  const items=[]; const openBySig={}; const byThread={};
  for(const r of sorted){
    let it;
    if(r.threadId){
      it=byThread[r.threadId];
      if(!it){ it=_wiNew(r,r.threadId); byThread[r.threadId]=it; items.push(it); }
    } else {
      const sig=wiSignature(r);
      it=openBySig[sig];
      if(!it){ it=_wiNew(r,"sig:"+sig+":"+items.length); openBySig[sig]=it; items.push(it); }
    }
    _wiPush(it,r);
    if(!r.threadId && isClosedStatus(wiEffStatus(r))) delete openBySig[wiSignature(r)];  // thread ends here
  }
  const out = items.map(_wiFinish).sort((a,b)=>String(b.lastDate).localeCompare(String(a.lastDate)));
  _wiCache = {arr:_src, key:_key, out};
  return out;
}
function _wiNew(r,key){
  return { key, project:r.project||"", area:r.area||"", site:r.site||"", deviceSerial:r.deviceSerial||"",
    taskCategory:r.taskCategory||"", taskSubcategory:r.taskSubcategory||"", entries:[] };
}
function _wiPush(it,r){ it.entries.push(r); }
function _wiFinish(it){
  const es=it.entries;
  const last=es[es.length-1]||{};
  it.status      = wiEffStatus(last) || "(none)";
  it.closed      = isClosedStatus(it.status);
  it.moved       = wiMovesOf(last).length > 0;
  // An entry carrying NO status at all says nothing about whether the job is
  // still running — most legacy rows predate the technical-classification
  // fields. Treating them as "open" would flag hundreds of phantom jobs, so
  // they are marked unclassified and excluded from open/stalled counts.
  it.unclassified = !String(wiEffStatus(last)||"").trim();
  it.firstDate   = (es[0]||{}).date || "";
  it.lastDate    = last.date || "";
  // v321: the parts of ONE visit saved as several records (a night shift cut
  // at midnight, or one visit split between project codes) are one visit.
  it.visits      = new Set(es.map(r => r.splitGroup || r.id || Math.random())).size;
  it.hours       = +es.reduce((s,r)=>s+Number(r.duration||0),0).toFixed(2);
  it.employees   = [...new Set(es.map(r=>r.employee).filter(Boolean))];
  it.title       = [it.taskCategory,it.taskSubcategory].filter(Boolean).join(" › ")
                   || (last.workType||"") || "Work item";
  it.scopeLabel  = [it.project,it.area,it.site,it.deviceSerial?("📟 "+it.deviceSerial):""].filter(Boolean).join(" › ");
  // status journey: only the points where the status actually changed
  const tl=[]; let prev=null;
  for(const r of es){
    const s=r.taskStatus||"(none)";
    if(s!==prev){ tl.push({date:r.date,status:s,by:r.employee||"",entryNo:r.entryNo||null}); prev=s; }
    for(const m of wiMovesOf(r)){                       // board moves sit after the visit they follow
      const ms=String(m.to);
      if(ms!==prev){ tl.push({date:(_slaTs(m.at)!==null?today(new Date(m.at)):"")||r.date,status:ms,by:m.by||"",entryNo:null,manual:true}); prev=ms; }
    }
  }
  it.timeline=tl;
  return it;
}
// Open work items matching a scope — powers the "continue this work item" card
function openWorkItemsFor(form){
  if(!form || !form.project) return [];
  const scope=(state.daily||[]).filter(r=>
    (r.project||"")===(form.project||"") &&
    (!form.area || (r.area||"")===form.area) &&
    (!form.site || (r.site||"")===form.site));
  if(!scope.length) return [];
  // v278: the same jobs the Board shows. Old entries that carry no Task Status
  // are not a job — signature grouping glues every one of them at a place into
  // one endless "item" (89 visits, status "(none)") that the Board, the
  // dashboard and the stalled list already leave out. Offering it here let one
  // tap stamp a thread on all of them.
  return buildWorkItems(scope).filter(w=>!w.closed && !w.unclassified);
}
// Status counts by WORK ITEM (the correct denominator for KPIs/reports)
function statusCountsByWorkItem(rows){
  const out={}; buildWorkItems(rows).forEach(w=>{ out[w.status]=(out[w.status]||0)+1; });
  return out;
}
Object.assign(window,{isClosedStatus,wiSignature,buildWorkItems,openWorkItemsFor,statusCountsByWorkItem,wiMovesOf,wiEffStatus});

function getTaskCategories(){
  // Returns { categoryName: [subcategories...] }
  const fromDb = (state.techCategories||[]).slice().sort((a,b)=>(a.order||0)-(b.order||0));
  if(fromDb.length){
    const obj = {};
    fromDb.forEach(c=>{ if(c.name) obj[c.name] = c.subcategories || []; });
    return obj;
  }
  return TASK_CATEGORIES;
}
const EMP_COLORS = ["#1B5E9B","#C9A84C","#2E7D32","#E65100","#6A1B9A","#3949AB","#00897B","#D81B60"];

const DEFAULT_PROJECTS = [
  ["Asia cell","Enterprise"],["Garmian petroleum","Security"],["Inmaa","Enterprise"],
  ["newrozFM200","Security"],["Down town","Enterprise"],["Yana","Security"],
  ["AUK-FM200","Security"],["Alsafi danon","Security"],["MST-Baghdad","Security"],
  ["Alraaedi-FM200","Security"],["Iratrac","Security"],["Justice tower","Enterprise"],
  ["Northholand towers","Security"],["Masarat","Enterprise"],["Greyhound Erbil","Security"],
  ["London Tower","Security"],["Americana","Security"],["Fast Iraq","Enterprise"],
  ["Asia cell Mosul","Enterprise"],["Alwazir","Security"],
  ["HR & Admin Tasks","Ejaf"],["Legal & Compliance","Ejaf"],["Finance & Accounting","Ejaf"],
  ["IT & Infrastructure","Ejaf"],["Company Meetings","Ejaf"],["Training & Development","Ejaf"],
  ["Procurement","Ejaf"],["General Affairs","Ejaf"],
].map(([name,dept])=>({id:name.toLowerCase().replace(/[^a-z0-9]+/g,'-'),name,dept}));

const DEFAULT_LOCATIONS = ["Erbil","Sulaymaniyah","Duhok","Kallar","Zakho","Baghdad","Basra"]
  .map(name=>({id:name.toLowerCase(),name}));

const PER_DIEM_RATE = 40000;

const state = {
  user: null,           // Firebase auth user
  profile: null,        // {role, name, email, employeeName, ...} from users collection
  daily: [], overtime: [], travel: [], leaves: [], projects: [], locations: [], users: [], departments: [], branches: [],
  techWorkTypes: [], techStatuses: [], techCategories: [],
  parts: [],
  quotes: [], variations: [], expenses: [], invoices: [],
  advances: [], expenseReports: [], risks: [],   // uncertainty register (v211)      // work advances + reimbursement claims (v187)          // commercial documents (v179)                                 // spare-parts catalogue (v174)
  requestStatuses: [], projectStatuses: [],   // Client Request Entry options (admin-editable)
  devices: [],  // Asset Management: central devices collection
  pmSchedules: [],  // Preventive Maintenance schedules
  settingsDocs: [],  // settings collection (sla, etc.)
  trash: [],  // Recycle Bin (30-day recoverable deletes)
  techReportCols: null,  // admin's column selection for Technical Report (from settings/techReport)
  workCategories: [], workTasks: [],  // Work Instructions module
  nametagEmployees: [],  // Admin-managed nametag-only employees (no auth account)
  evaluations: [], evalSelf: [],   // v288: performance evaluations (26-evaluations.js)
  drawings: [], drawingMarks: [],  // v292: ELV drawings (27-drawings.js)
  matReqs: [],               // v340: material requests (60-dwg-tools.js, rules v72)
  employeePermissions: [],  // Per-employee entry permissions (GPS / Resolution requirements)
  clientPermissions: [],    // Per-client portal permissions (project details, filters, reports, edit-suggest)
  deviceEditSuggestions: [], // Client-proposed device edits awaiting admin approval
  tasks: [],             // Task-assignment workflow (from client requests or manual)
  notifications: [],     // In-app notifications (header bell)
  clients: [],          // Client companies with linked users + projects
  clientRequests: [],   // Task requests submitted by clients
  waContacts: [],       // WhatsApp contacts/groups (Firestore)
  waSettings: null,     // WhatsApp settings doc (fields, roles, triggers)
  emailContacts: [],    // Email recipients (Firestore)
  emailSettings: null,  // Email settings doc (enabled, keys, fields, triggers)
  scheduledReports: null, // Scheduled reports config (date range, time, recipients, message)
  globalEmployeeFilter: [],  // multi-select filter for reports (empty = all)
  globalProjectFilter: "",     // single project filter for reports (empty = all)
  globalLocationFilter: "",    // single location filter for reports (empty = all)
  globalBranchFilter: "",      // single branch filter for reports (empty = all)
  globalEmpDeptFilter: "",     // filter by EMPLOYEE's department (who they are, not the task's dept)
  globalTaskDeptFilter: "",    // filter by TASK's department (the project's dept, not who did it)
  globalWorkTypeFilter: "",    // technical: Work Type (Onsite, Remote...)
  globalTaskStatusFilter: "",  // technical: Task Status (New, Pending...)
  globalCategoryFilter: "",    // technical: Category (Network, CCTV...)
  globalSubcategoryFilter: "", // technical: Subcategory (cascades from Category)
  tab: "Dashboard",
  initialized: false,
  unsubs: [],           // active Firestore listeners
  _sessionUnsub: null,  // session-lock listener
  reportFilter: { from: "", to: "", project: "" },  // for flexible reports
};

// Forms
let dailyForm=null, dailyEditId=null, dailyFilter="", dailyLocFilter="", dailyProjFilter="", dailyEntryNo="";
let otForm=null, otEditId=null;
let trForm=null, trEditId=null;
let projForm=null, projEditId=null;
let locForm="", locEditId=null;
let userForm=null, userEditId=null;
let nametagForm={name:"", type:"internal", branch:"", dept:""}, nametagEditId=null;
let leaveForm = null, leaveEditId = null, leaveFilter = "";
let deviceForm = null, deviceEditId = null;
let deptForm = null;
let deptEditId = null;
let branchForm=null, branchEditId=null;
let wiCategoryForm = null, wiCategoryEditId = null;
let wiTaskForm = null, wiTaskEditId = null;
let profileForm = null;
let clientForm=null, clientEditId=null;
let requestForm=null;
let waContactForm = null, waContactEditId = null;
let emailContactForm = null, emailContactEditId = null;   // ← hoisted (fixes "Cannot access before initialization")

// ═══════════════════════════════════════════════════════════════════════
//  HELPERS
// ═══════════════════════════════════════════════════════════════════════
const $=id=>document.getElementById(id);
// BUSINESS today — uses the company timezone set in Settings → Profile
// (default Asia/Baghdad), NOT the device's own clock/timezone. This way every
// employee's phone — wherever it's configured — agrees on the same "today",
// and the day genuinely rolls over at local midnight in that timezone.
// ═══════════════════════════════════════════════════════════════════════
//  BRANDED DIALOGS (v141) — replaces the browser's native confirm/prompt.
//  The native ones render in the OS chrome: no brand, no theme, no dark
//  mode, and they appear at the most consequential moment (deleting data),
//  which is exactly where a product should look most deliberate.
//  Promise-based, keyboard-accessible, and theme-aware.
// ═══════════════════════════════════════════════════════════════════════
function _uiSheet({title, message, okText, cancelText, danger, input, placeholder, value}){
  return new Promise(resolve=>{
    const prev = document.activeElement;
    const wrap = document.createElement("div");
    wrap.className = "ui-dlg-wrap";
    wrap.innerHTML = `
      <div class="ui-dlg-bd"></div>
      <div class="ui-dlg" role="dialog" aria-modal="true" aria-label="${escapeHtml(title||"Confirm")}">
        <div class="ui-dlg-ic ${danger?"dg":""}">${danger?"⚠":"?"}</div>
        <div class="ui-dlg-t">${escapeHtml(title||"Are you sure?")}</div>
        ${message?`<div class="ui-dlg-m">${message}</div>`:""}
        ${input?`<input class="ui-dlg-in" type="text" placeholder="${escapeHtml(placeholder||"")}" value="${escapeHtml(value||"")}">`:""}
        <div class="ui-dlg-btns">
          <button class="ui-dlg-b cancel">${escapeHtml(cancelText||"Cancel")}</button>
          <button class="ui-dlg-b ok ${danger?"dg":""}">${escapeHtml(okText||"Confirm")}</button>
        </div>
      </div>`;
    document.body.appendChild(wrap);
    requestAnimationFrame(()=>wrap.classList.add("in"));
    const field = wrap.querySelector(".ui-dlg-in");
    setTimeout(()=>{ (field || wrap.querySelector(".ok")).focus(); }, 60);

    const close = (val)=>{
      wrap._gone = true; wrap.classList.remove("in");      // _gone: answered, on its way out (165)
      document.removeEventListener("keydown", onKey);
      setTimeout(()=>{ wrap.remove(); try{ prev && prev.focus(); }catch(e){} }, 170);
      resolve(val);
    };
    function onKey(e){
      if(e.key==="Escape"){ e.preventDefault(); close(input?null:false); }
      // v347: Enter on Cancel is Cancel. It confirmed: the record was deleted.
      if(e.key==="Enter" && document.activeElement===wrap.querySelector(".cancel")){ e.preventDefault(); close(input?null:false); }
      else if(e.key==="Enter" && (!field || document.activeElement===field)){
        e.preventDefault(); close(input ? (field?field.value:"") : true);
      }
    }
    document.addEventListener("keydown", onKey);
    wrap.querySelector(".cancel").onclick = ()=>close(input?null:false);
    wrap.querySelector(".ok").onclick     = ()=>close(input ? (field?field.value:"") : true);
    wrap.querySelector(".ui-dlg-bd").onclick = ()=>close(input?null:false);
  });
}
// Drop-in async replacements. `danger` is inferred from the wording so the
// destructive variant appears without touching every call site.
// v290: the button says what the question asks. A message that only SOUNDED
// destructive ("Rename … This cannot be undone", "Send password reset link")
// used to get a red "Delete" button. The first action word of the message now
// names the button, and a rename, copy or send is never shown as a deletion.
// An explicit okText / danger from the caller always wins.
const _UI_VERBS = {rename:"Rename", copy:"Copy", send:"Send", import:"Import", restore:"Restore", replace:"Replace",
  overwrite:"Overwrite", reset:"Reset", revoke:"Revoke", remove:"Remove", purge:"Purge", empty:"Empty", clear:"Clear",
  discard:"Discard", delete:"Delete", move:"Move"};
const _UI_SAFE = new Set(["rename", "copy", "send"]);
function _uiVerbOf(txt){
  // Quoted names are skipped, so an item called "Clear Water" is not read as a verb.
  const words = String(txt||"").replace(/"[^"]*"|\u201C[^\u201D]*\u201D|`[^`]*`/g, " ").toLowerCase().match(/[a-z]+/g) || [];
  for(const w of words.slice(0, 3)) if(_UI_VERBS[w]) return w;
  return "";
}
function uiConfirm(message, opts){
  const o = opts || {};
  const txt = String(message||"");
  const verb = _uiVerbOf(txt);
  const danger = o.danger !== undefined ? o.danger
    : (/delete|remove|purge|empty|revoke|reset|clear|permanent|cannot be undone|recycle bin|discard|overwrite|replace all/i.test(txt) && !_UI_SAFE.has(verb));
  const parts = txt.split(/\n\n+/);
  const isDel = verb === "delete" || (!verb && /\bdelete/i.test(txt));
  const title = o.title || (parts.length>1 ? parts[0] : (danger && isDel ? "Confirm deletion" : "Please confirm"));
  // v342: with a title of its own the first paragraph stays in the text (it was dropped: who saved, and when)
  const body  = (parts.length>1 && (!o.title || parts[0]===o.title) ? parts.slice(1).join("<br><br>") : parts.join("<br><br>")).replace(/\n/g,"<br>");
  const okAuto = danger
    ? (verb === "move" && /recycle bin/i.test(txt) ? "Move to bin" : verb ? _UI_VERBS[verb]
       : (/delete|remove|purge|discard|recycle bin/i.test(txt) ? "Delete" : "Continue"))
    : (_UI_SAFE.has(verb) ? _UI_VERBS[verb] : "Confirm");
  return _uiSheet({ title, message: escapeHtml(body).replace(/&lt;br&gt;/g,"<br>"),
    okText: o.okText || okAuto, cancelText: o.cancelText || "Cancel", danger });   // v342: the caller's own word for "no"
}
function uiPrompt(message, defaultValue, opts){
  const o = opts || {};
  return _uiSheet({ title: o.title || "Enter a value", message: escapeHtml(String(message||"")),
    input:true, value: defaultValue||"", placeholder:o.placeholder||"",
    okText: o.okText||"OK", cancelText:"Cancel" });
}
// A decision that is not yes/no (v276): a short list of named choices, one
// tap each. Resolves to the chosen value, or null when dismissed. A choice may
// be disabled with a note saying why, so the reason sits where the button is.
// v337: a long list (the Drawings ⋯ menu has 20+ choices) no longer grows past
// the screen. The box used to be centred with no height limit, so on a phone
// the first and last choices (Export, 3D view, Close the drawing, Cancel) sat
// above and below the screen where no finger could reach them. A list of five
// or more is now a bottom sheet on a phone (a centred card on a wide screen)
// whose choices scroll between a fixed title and a fixed Cancel. Each label is
// laid out the same way: the leading symbol in an icon box of fixed width, the
// words after " — " on a smaller second line, a trailing "(n)" as a count.
const _UI_EMOJI_ICON = {"\u{1F3D7}":"\u2302", "\u{1F4D0}":"\u25FA", "\u{1F3F7}":"\u22A1", "\u{1F9EE}":"\u2211", "\u{1F6AA}":"\u25AF",
  "\u{1F5D1}":"\u2716", "\u{1F5BC}":"\u25A3", "\u{1F195}":"+", "\u2705":"\u2713", "\u2699\uFE0F":"\u2699"};
function _uiChoiceParts(label){
  let t = String(label||"").trim(), ic = "", n = "", sub = "";
  const m = /^([^\p{L}\p{N}\s("'\u201C$\u00A3\u20AC\u2212-][\uFE0E\uFE0F\u200D\p{Extended_Pictographic}]{0,3})\s+(\S[\s\S]*)$/u.exec(t);
  if(m && [...m[1]].length <= 4){ ic = m[1]; t = m[2]; }
  if(ic) ic = _UI_EMOJI_ICON[ic] || _UI_EMOJI_ICON[ic.replace(/\uFE0F/g,"")] || ic.replace(/\uFE0F/g,"\uFE0E");
  const c = /\s\((\d{1,4})\)$/.exec(t);
  if(c){ n = c[1]; t = t.slice(0, c.index); }
  const k = t.indexOf(" \u2014 ");
  if(k > 0){ sub = t.slice(k + 3); t = t.slice(0, k); }
  return {ic, t, sub, n};
}
function uiChoose(message, choices, opts){
  const o = opts || {};
  const list = (choices || []).filter(Boolean);
  const long = list.length >= 5;
  return new Promise(resolve=>{
    const prev = document.activeElement;
    const txt = String(message||"");
    const wrap = document.createElement("div");
    wrap.className = "ui-dlg-wrap" + (long ? " ui-sheet" : "");
    const parts = list.map(c => _uiChoiceParts(c.label));
    const anyIc = parts.some(p => p.ic);
    const row = (c, i) => { const p = parts[i];
      return `<button type="button" class="ui-dlg-b ui-ch${c.primary?" ok":""}${c.danger?" dgo":""}" data-i="${i}"${c.disabled?" disabled":""}>`
        + (anyIc ? `<span class="ui-ch-ic" aria-hidden="true">${escapeHtml(p.ic)}</span>` : "")
        + `<span class="ui-ch-tx"><span class="ui-ch-t">${escapeHtml(p.t)}</span>${p.sub?`<span class="ui-ch-s">${escapeHtml(p.sub)}</span>`:""}`
        + `${c.note?`<span class="ui-dlg-note">${escapeHtml(c.note)}</span>`:""}</span>`
        + (p.n ? `<span class="ui-ch-n">${escapeHtml(p.n)}</span>` : "") + `</button>`; };
    wrap.innerHTML = `
      <div class="ui-dlg-bd"></div>
      <div class="ui-dlg${long?" ui-dlg-list":""}" role="dialog" aria-modal="true" aria-label="${escapeHtml(o.title||"Choose")}">
        <div class="ui-dlg-head">
          ${long ? "" : `<div class="ui-dlg-ic">?</div>`}
          <div class="ui-dlg-t">${escapeHtml(o.title||"Choose")}</div>
          ${txt?`<div class="ui-dlg-m">${escapeHtml(txt).replace(/\n/g,"<br>")}</div>`:""}
        </div>
        <div class="ui-dlg-btns col ui-dlg-scroll">${list.map(row).join("")}</div>
        <div class="ui-dlg-foot"><button type="button" class="ui-dlg-b cancel">Cancel</button></div>
      </div>`;
    document.body.appendChild(wrap);
    requestAnimationFrame(()=>wrap.classList.add("in"));
    const close = (val)=>{
      wrap._gone = true; wrap.classList.remove("in");      // _gone: answered, on its way out (165)
      document.removeEventListener("keydown", onKey);
      setTimeout(()=>{ wrap.remove(); try{ prev && prev.focus(); }catch(e){} }, 170);
      resolve(val);
    };
    function onKey(e){ if(e.key==="Escape"){ e.preventDefault(); close(null); } }
    document.addEventListener("keydown", onKey);
    wrap.querySelectorAll("button[data-i]").forEach(b=>{
      b.onclick = ()=>{ const c = list[+b.dataset.i]; if(c && !c.disabled) close(c.v); };
    });
    wrap.querySelector(".cancel").onclick = ()=>close(null);
    wrap.querySelector(".ui-dlg-bd").onclick = ()=>close(null);
    // A long list opens at its top on a phone: focusing the first choice is kept
    // for keyboards, without scrolling the sheet (preventScroll).
    setTimeout(()=>{ const f = wrap.querySelector("button[data-i]:not([disabled])") || wrap.querySelector(".cancel"); if(f){ try{ f.focus({preventScroll:true}); }catch(e){ f.focus(); } } }, 60);
  });
}
Object.assign(window,{uiConfirm,uiPrompt,uiChoose});

// ═══════════════════════════════════════════════════════════════════════
//  OFFLINE SYNC STATUS (v143)
//  Firestore already queues writes locally and replays them on reconnect —
//  what was missing is the technician KNOWING it. Someone standing in a
//  server room with no signal, having just attached six photos, needs proof
//  the work is safe. Silence is indistinguishable from data loss.
// ═══════════════════════════════════════════════════════════════════════
window._syncPending = 0;      // documents written locally, not yet acknowledged
window._syncLastOk  = null;   // when the server last confirmed everything

function isOffline(){ return typeof navigator!=="undefined" && navigator.onLine===false; }

// Called by every listener with metadata: counts collections still holding
// unacknowledged local writes.
window._syncFlags = window._syncFlags || {};
function noteSyncState(key, hasPending){
  const before = window._syncPending;
  window._syncFlags[key] = !!hasPending;
  window._syncPending = Object.values(window._syncFlags).filter(Boolean).length;
  if(before>0 && window._syncPending===0){
    window._syncLastOk = new Date();
    if(!isOffline() && !_justFailed(4000)) toast("☁️ All changes synced");   // v342: not over the message that one was refused
  }
  paintSyncPill();
}
window.noteSyncState = noteSyncState;

function paintSyncPill(){
  const el = document.getElementById("syncPill");
  if(!el) return;
  const off = isOffline(), pend = window._syncPending;
  // The words are wrapped so the healthy state can hide them: "Synced" is the
  // app repeating that nothing is wrong, and on a phone that space is better
  // spent on the date. Offline and pending keep their text — those are states
  // a person needs to read, not infer from a colour.
  if(off){
    el.className = "sync-pill off";
    el.innerHTML = `<span class="sp-dot"></span><span class="sp-label">Offline${pend?` \u00b7 ${pend} queued`:""}</span>`;
    el.title = "Working offline \u2014 everything you enter is saved on this device and uploads automatically when you reconnect.";
  } else if(pend){
    el.className = "sync-pill busy";
    el.innerHTML = `<span class="sp-dot"></span><span class="sp-label">Syncing ${pend}</span>`;
    el.title = `${pend} change(s) uploading\u2026`;
  } else {
    el.className = "sync-pill ok";
    el.innerHTML = `<span class="sp-dot"></span><span class="sp-label">Synced</span>`;
    el.title = "Everything is saved to the server.";
  }
}
window.paintSyncPill = paintSyncPill;

// A save that happens offline must SAY so — "Saved ✓" while the network is
// down reads as a lie the moment the app is closed and reopened.
function saveToast(msg){
  // NOTE: this used to call saveToast() again instead of toast() — infinite
  // recursion the moment the network was down. It stayed hidden because the
  // await above it never settled offline, so execution never reached here.
  if(isOffline() || window._lastWriteLocalOnly)
    toast(`📥 ${msg} — saved on this device, will upload automatically`);
  else toast(msg);
}
window.saveToast = saveToast;

// ═══════════════════════════════════════════════════════════════════════
//  TIMESHEET APPROVAL (v144)
//  Until now an entry entered HR reports the instant it was typed: payroll
//  figures rested on unreviewed data, and a mistyped duration reached the
//  final report unchallenged. Entries now carry a review state.
//
//  Backward compatibility is deliberate: an entry with NO approval field is
//  treated as APPROVED. Hundreds of historical entries predate this feature
//  and must not vanish from reports the moment it ships.
//
//  Reports keep counting everything by default and simply DECLARE what is
//  still pending. Excluding unapproved work is a switch the admin flips when
//  the team is ready — silently changing payroll totals on upgrade day would
//  be a liability, not an improvement.
// ═══════════════════════════════════════════════════════════════════════
// ═══ DATA COLOURS (v284) ═══════════════════════════════════════════════
// One colour per kind of record. Screens use the theme tokens through
// dataColor(), so dark mode gets its own tuned step; reports and print
// charts, which are always on white, use these hex values. Change a colour
// here and in theme.css together.
const DATA_COLORS = Object.freeze({hours:"#2E5FA3", ot:"#E65100", travel:"#2E7D32", perdiem:"#6A1B9A", leave:"#C62828"});
function dataColor(kind){ return `var(--c-${kind}, ${DATA_COLORS[kind]||"currentColor"})`; }
Object.assign(window,{DATA_COLORS, dataColor});
// ═══ STATUS COLOURS (v339) ═══════════════════════════════════════════════
// One colour per kind of status, the same on every screen. Screens use the
// theme tokens (--st-<kind>, --st-<kind>-bg in theme.css, tuned for dark mode)
// through statusColor()/statusBg(), which carry these light values as the
// fallback, so a print window without theme.css still gets the right colour.
// Code that needs a plain hex (Word/Excel output, string maths on a colour)
// reads STATUS_COLORS directly. Change a colour here and in theme.css together.
// A colour never stands alone: every chip writes its status in words.
const STATUS_COLORS = Object.freeze({
  open:     Object.freeze({fg:"#1565C0", bg:"#E3F2FD"}),
  progress: Object.freeze({fg:"#C43E00", bg:"#FFF3E0"}),
  pending:  Object.freeze({fg:"#8A5A00", bg:"#FFF4D6"}),
  approved: Object.freeze({fg:"#00695C", bg:"#E0F2F1"}),
  done:     Object.freeze({fg:"#2E7D32", bg:"#E8F5E9"}),
  overdue:  Object.freeze({fg:"#C62828", bg:"#FDECEA"}),
  rejected: Object.freeze({fg:"#AD1457", bg:"#FCE4EC"}),
  cancelled:Object.freeze({fg:"#616161", bg:"#EEEEEE"}),
  draft:    Object.freeze({fg:"#546E7A", bg:"#ECEFF1"}),
});
// Any status word, built in or named by the company, to its kind. Order
// matters: "Pending client approval" is waiting, not approved; "Not started"
// is a draft, not in progress.
function statusKind(name){
  const s = String(name == null ? "" : name).toLowerCase().replace(/[_-]+/g, " ").trim();
  if(STATUS_COLORS[s]) return s;
  if(!s) return "open";
  if(/overdue|late\b|past due|occurred|expired|breach/.test(s))                         return "overdue";
  if(/unpaid|incomplete|unresolved|not (yet )?(done|complete|closed|paid|fixed)/.test(s)) return "open";
  if(/cancel|void|dropped|not needed|withdrawn/.test(s))                                return "cancelled";
  if(/reject|return|declin|refused|disapprov/.test(s))                                   return "rejected";
  if(/draft|not started/.test(s))                                                       return "draft";
  if(/\bpart(ly)?\b(?! ?s\b)|partial/.test(s))                                        return "progress";   // part paid, partly settled
  if(/pending|submitted|await|wait|hold|paused|spare|parts|review|quoted/.test(s))       return "pending";
  if(/approved|accepted/.test(s))                                                      return "approved";
  if(/closed|resolved|done|complete|finished|fixed|paid|settled|\bsigned|delivered/.test(s)) return "done";
  if(/progress|working|ongoing|active|start|on.?site|monitor|underway|investigat/.test(s)) return "progress";
  return "open";   // new, open, to do, assigned, confirmed, scheduled, issued, quoted, a custom name
}
function statusColor(kind){ const k = STATUS_COLORS[kind] ? kind : statusKind(kind); return `var(--st-${k}, ${STATUS_COLORS[k].fg})`; }
function statusBg(kind){ const k = STATUS_COLORS[kind] ? kind : statusKind(kind); return `var(--st-${k}-bg, ${STATUS_COLORS[k].bg})`; }
// {fg, bg} for a status map entry: {lb:"Open", ...statusStyle("open")}.
function statusStyle(kind){ return {fg:statusColor(kind), bg:statusBg(kind)}; }
// The status chip: its words always beside its colour.
function statusChip(label, kind, ic){
  const k = kind || label;
  return `<span class="st-chip" style="background:${statusBg(k)};color:${statusColor(k)}">${ic ? ic + " " : ""}${escapeHtml(String(label == null ? "" : label))}</span>`;
}
Object.assign(window,{STATUS_COLORS, statusKind, statusColor, statusBg, statusStyle, statusChip});
const APPR ={ SUBMITTED:"submitted", APPROVED:"approved", REJECTED:"rejected" };
function apprOf(r){
  const v = r && r.approval;
  if(v===APPR.SUBMITTED || v===APPR.APPROVED || v===APPR.REJECTED) return v;
  return APPR.APPROVED;               // legacy entry — grandfathered
}
const isPendingAppr  = (r)=>apprOf(r)===APPR.SUBMITTED;
const isRejectedAppr = (r)=>apprOf(r)===APPR.REJECTED;
const isApprovedAppr = (r)=>apprOf(r)===APPR.APPROVED;
// Only admins / HR review, and never their own entries — self-approval would
// defeat the whole point of the control.
function canApprove(r){
  if(!(isAdmin()||isHR())) return false;
  const me = (state.profile && (state.profile.employeeName||state.profile.name)) || "";
  return !(me && r && (r.employee||"")===me);
}
function apprRequired(){
  const d=(state.settingsDocs||[]).find(x=>x.id==="approval")||{};
  return !!d.enforce;                 // OFF until the admin turns it on
}
function apprFilter(rows){ return apprRequired() ? (rows||[]).filter(isApprovedAppr) : (rows||[]); }
function apprPendingRows(rows){ return (rows||[]).filter(r=>isPendingAppr(r)||isRejectedAppr(r)); }
// v339: the shared status colours (pending / approved / rejected).
const APPR_STYLE = {
  submitted:{lb:"Pending review", ...statusStyle("pending"),  ic:"⏳"},
  approved: {lb:"Approved",       ...statusStyle("approved"), ic:"✓"},
  rejected: {lb:"Returned",       ...statusStyle("rejected"), ic:"↩"},
};
// Approved legacy rows stay silent — a wall of green ticks over years of
// history is noise, not information.
function apprBadge(r, always){
  const st = apprOf(r);
  if(st===APPR.APPROVED && !always) return "";
  const s = APPR_STYLE[st];
  const why = (st===APPR.REJECTED && r.approvalNote) ? " — "+r.approvalNote : "";
  return `<span class="appr-badge" style="background:${s.bg};color:${s.fg}" title="${escapeHtml(s.lb+why)}">${s.ic} ${s.lb}</span>`;
}
async function setApproval(id, next, note){
  const r=(state.daily||[]).find(x=>x.id===id);
  if(!r) return false;
  if(!canApprove(r)){ toast("You cannot review your own entries"); return false; }
  const by=(state.profile&&(state.profile.name||state.profile.employeeName))||"";
  // v342: only the review fields are written (a whole-record write put back what
  // the employee had corrected meanwhile), and a refused write is not "approved".
  const patch={approval:next, approvalNote:note||"", approvalBy:by, approvalAt:new Date().toISOString()};
  try{
    const {db, doc, updateDoc} = window.__fb;
    window._lastWriteLocalOnly = (await _ackWrite(updateDoc(doc(db,"daily",id), patch))) === "local";
  }catch(e){ console.error(e); toast("⚠ Not saved: "+((e&&e.message)||e)); return false; }
  return true;
}
window.approveEntry = async function(id){
  if(await setApproval(id, APPR.APPROVED, "")) { saveToast("Entry approved ✓"); _apprNotify([id], APPR.APPROVED, ""); render(); }
};
// v339: the employee hears that an entry was approved or returned (bell,
// device notification, and push when it is on). Bulk approvals send one
// notice per person, not one per entry.
function _apprNotify(ids, st, note){
  try{
    if(typeof notifyEmployee !== "function") return;
    const by = {};
    ids.forEach(id => { const r = (state.daily||[]).find(x => x.id === id); if(r && r.employee) (by[r.employee] = by[r.employee] || []).push(r); });
    Object.keys(by).forEach(emp => {
      const L = by[emp], n = L.length, d = L.map(r => String(r.date||"")).filter(Boolean).sort();
      const when = d.length ? (d[0] === d[d.length-1] ? fmtDate(d[0]) : fmtDate(d[0]) + " \u2192 " + fmtDate(d[d.length-1])) : "";
      if(st === APPR.APPROVED) notifyEmployee(emp, "entry_approved", "\u2705 Work entr" + (n === 1 ? "y" : "ies") + " approved", (n === 1 ? "Your entry" : n + " of your entries") + (when ? " of " + when : "") + " " + (n === 1 ? "was" : "were") + " approved.", L[0].id);
      else notifyEmployee(emp, "entry_returned", "\u21A9 Work entry returned", "Your entry" + (when ? " of " + when : "") + " was returned" + (note ? ": " + note : "") + ". Open Daily Log to correct it.", L[0].id);
    });
  }catch(e){ console.warn("approval notice", e); }
}
window.rejectEntry = async function(id){
  const note = await uiPrompt("Why is this entry being returned?\n\nThe employee will see this note.",
    "", {title:"Return entry", okText:"Return", placeholder:"e.g. duration looks wrong"});
  if(note===null) return;
  if(await setApproval(id, APPR.REJECTED, String(note||"").trim())){
    saveToast("Entry returned to the employee ✓"); _apprNotify([id], APPR.REJECTED, String(note||"").trim()); render();
  }
};
// Approve everything pending, across every person, in one action. The existing
// button only ever handled one employee, so a supervisor with eight people had
// to find eight buttons and confirm eight times — the repetition the feature
// was supposed to remove. This is the same machinery applied to the whole
// filtered list: one confirmation, one pass, one result.
//
// It approves exactly the rows this reviewer is entitled to see — the same set
// the Approvals screen lists, produced by the same function. Note that
// visibleRows filters by PERMISSION, not by date, so this covers everything
// pending for the people under this reviewer regardless of period. The
// confirmation therefore states the date span explicitly: signing off six weeks
// when you thought you were signing off one is the failure to prevent here.
window.pendingAllVisible = function(){
  const rows = (typeof visibleRows==="function") ? visibleRows(state.daily||[]) : (state.daily||[]);
  return rows.filter(r=>isPendingAppr(r) && canApprove(r));
};
window.approveAllPending = async function(){
  if(window._apprBusy) return toast("Still approving\u2026");
  const list = pendingAllVisible();
  if(!list.length) return toast("Nothing is waiting for approval");

  // Name the people and the span, so the person confirming knows the size of
  // what they are signing. "Approve 143 entries?" tells them nothing useful.
  const people=[...new Set(list.map(r=>(r.employee||"").trim()).filter(Boolean))].sort();
  const dates=list.map(r=>String(r.date||"")).filter(Boolean).sort();
  const span = dates.length ? (dates[0]===dates[dates.length-1]
      ? fmtDate(dates[0])
      : `${fmtDate(dates[0])} \u2192 ${fmtDate(dates[dates.length-1])}`) : "";
  const who = people.length<=6 ? people.join(", ")
            : `${people.slice(0,6).join(", ")} and ${people.length-6} more`;
  if(!await uiConfirm(
      `Approve ${list.length} pending entr${list.length===1?"y":"ies"} across ${people.length} ${people.length===1?"person":"people"}?\n\n` +
      `${who}\n${span?span+"\n":""}\n` +
      `This covers every entry awaiting your approval, not only the period on screen.`,
      {danger:false, okText:`Approve ${list.length}`, title:"Approve everything pending"})) return;

  window._apprBusy = true;
  let done=0, failed=0;
  try{
    render();
    toast(`Approving ${list.length} entr${list.length===1?"y":"ies"}\u2026`);
    // Issued together, not one after another: awaiting each server round trip
    // in turn would freeze the screen for a minute on a month's worth.
    const res = await Promise.all(list.map(r=>
      setApproval(r.id, APPR.APPROVED, "").then(ok=>ok?"ok":"fail").catch(()=>"fail")));
    done   = res.filter(x=>x==="ok").length;
    failed = res.length - done;
    _apprNotify(list.filter((r,i)=>res[i]==="ok").map(r=>r.id), APPR.APPROVED, "");   // v339: one notice per person
  } finally {
    window._apprBusy = false;
    render();
  }
  if(failed) toast(`\u26a0 ${done} approved, ${failed} failed \u2014 press again to retry the remainder`);
  else saveToast(`${done} entr${done===1?"y":"ies"} approved across ${people.length} ${people.length===1?"person":"people"} \u2713`);
};

window.approveAllFor = async function(emp){
  // This awaited each write in turn. Every write waits for its own server
  // acknowledgement, so ten entries meant seconds of a frozen-looking screen
  // with no feedback: the button appeared not to respond, and tapping again
  // started a second run. It now has a re-entrancy guard, visible progress, and
  // issues the writes together rather than one after another.
  if(window._apprBusy) return toast("Still approving\u2026");
  const list=(state.daily||[]).filter(r=>(r.employee||"")===emp && isPendingAppr(r) && canApprove(r));
  if(!list.length) return toast("Nothing pending for this person");
  if(!await uiConfirm(`Approve all ${list.length} pending entr${list.length===1?"y":"ies"} for ${emp}?`,
      {danger:false, okText:"Approve all", title:"Bulk approval"})) return;

  window._apprBusy = true;
  let done=0, failed=0;
  try{
    // Everything after the guard is set stays INSIDE the try. If render() or
    // toast() threw out here, _apprBusy would remain true for the rest of the
    // session and every later press would answer "Still approving\u2026" \u2014 the
    // button would work exactly once and then never again.
    render();                                  // repaints the button as busy
    toast(`Approving ${list.length} entr${list.length===1?"y":"ies"}\u2026`);
    const res = await Promise.all(list.map(r=>
      setApproval(r.id, APPR.APPROVED, "").then(ok=>ok?"ok":"fail").catch(()=>"fail")));
    done   = res.filter(x=>x==="ok").length;
    failed = res.length - done;
    _apprNotify(list.filter((r,i)=>res[i]==="ok").map(r=>r.id), APPR.APPROVED, "");   // v339: one notice per person
  } finally {
    window._apprBusy = false;
    render();
  }
  if(failed) toast(`\u26a0 ${done} approved, ${failed} failed \u2014 try the remainder again`);
  else saveToast(`${done} entr${done===1?"y":"ies"} approved \u2713`);
};

window.toggleApprEnforce = async function(on){
  if(!isAdmin()) return toast("Admin only");
  const d=(state.settingsDocs||[]).find(x=>x.id==="approval")||{};
  if(!(await fbSave("settings",{...d, id:"approval", enforce:!!on}))) return render();   // v342: fbSave has said why
  toast(on ? "🔒 Reports now count approved entries only" : "🔓 Reports count all entries again");
  render();
};
Object.assign(window,{APPR,apprOf,isPendingAppr,isRejectedAppr,isApprovedAppr,canApprove,
  apprRequired,apprFilter,apprPendingRows,apprBadge,setApproval});

// ═══════════════════════════════════════════════════════════════════════
//  OFFLINE BOOT GUARD (v145)
//  A Firestore write promise resolves only when the SERVER acknowledges it.
//  Offline, the data is applied to the local cache instantly but the promise
//  never settles — so `await claimSession(...)` on the boot path hung forever
//  and the app sat on its spinner. Nothing after it ever ran.
//
//  Every boot-path call is now raced against a short deadline: the work still
//  happens (and syncs later), it just cannot block the launch.
// ═══════════════════════════════════════════════════════════════════════
function bootRace(promise, ms, fallback){
  return Promise.race([
    Promise.resolve(promise).catch(()=>fallback),
    new Promise(res=>setTimeout(()=>res(fallback), ms))
  ]);
}
window.bootRace = bootRace;

// ═══════════════════════════════════════════════════════════════════════
//  LOCAL SESSION SNAPSHOT (v158)
//  Firebase Auth is supposed to restore the signed-in user from IndexedDB with
//  no network. On some Android/Chrome builds it simply does not — the listener
//  never fires and auth.currentUser stays null, so a technician with a full
//  local database is left staring at "Restoring your session…".
//
//  So we stop depending on it: every successful sign-in writes a small snapshot
//  of WHO is signed in. If Firebase goes quiet while offline, we restore from
//  our own copy and open the app on the cached data. Firestore's local cache
//  answers reads without needing a fresh token, so everything still works.
//
//  This is identity for OFFLINE READING only. It grants nothing on the server:
//  any write still carries a real Firebase token, and security rules are
//  untouched. Without a valid token the server simply rejects it.
// ═══════════════════════════════════════════════════════════════════════
const LOCAL_SESSION_KEY = "girek-session-v1";
function saveLocalSession(user, profile){
  try{
    if(!user || !profile) return;
    localStorage.setItem(LOCAL_SESSION_KEY, JSON.stringify({
      uid:user.uid, email:user.email||"", profile, at:Date.now()
    }));
  }catch(e){}
}
function readLocalSession(){
  try{
    const raw = localStorage.getItem(LOCAL_SESSION_KEY);
    if(!raw) return null;
    const s = JSON.parse(raw);
    if(!s || !s.uid || !s.profile) return null;
    // 30 days: long enough for any field rotation, short enough to expire a
    // device that stopped being used.
    if(Date.now() - (s.at||0) > 30*24*3600*1000) return null;
    return s;
  }catch(e){ return null; }
}
function clearLocalSession(){ try{ localStorage.removeItem(LOCAL_SESSION_KEY); }catch(e){} }
Object.assign(window,{saveLocalSession,readLocalSession,clearLocalSession});

// When the app opens offline on a partial cache, every figure reads zero and
// looks like a data-loss bug. Say what is actually missing instead.
function partialDataNotice(){
  try{
    if(!state.offlineSession && navigator.onLine !== false) return "";
    const loaded = window._loadedCols ? window._loadedCols.size : 0;
    const total  = window._totalCols || 0;
    if(!total || loaded >= total) return "";
    return `<div class="card" style="border-left:4px solid var(--warn);background:var(--warn-bg)">
      <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">
        <span style="font-size:var(--f-2xl)">📴</span>
        <div style="flex:1;min-width:180px">
          <div style="font-size:var(--f-lg);font-weight:700;color:var(--warn-ink)">Showing ${loaded} of ${total} data sets</div>
          <div style="font-size:var(--f-sm);color:var(--warn-ink);opacity:.85;margin-top:2px;line-height:1.55">The rest was not saved on this device yet. Figures below cover only what is here — connect once and everything fills in.</div>
        </div>
      </div></div>`;
  }catch(e){ return ""; }
}
window.partialDataNotice = partialDataNotice;

function _dtDoc(){ return (state.settingsDocs||[]).find(x=>x.id==="dateTime")||{}; }
function getAppTZ(){ return _dtDoc().tz || "Asia/Baghdad"; }
window.getAppTZ=getAppTZ;
// Business "now": in Manual mode the admin pins the clock to a chosen date/time;
// we store the difference from real time (offsetMs) so the manual clock keeps
// TICKING forward from the chosen moment instead of standing still.
function appNow(){
  const d=_dtDoc();
  const off=(d.mode==="manual"&&Number.isFinite(d.offsetMs))?d.offsetMs:0;
  return new Date(Date.now()+off);
}
window.appNow=appNow;
// v345: one formatter for the time zone, and today's date worked out once a
// second. Building the formatter anew for every device made a tap on another
// group take a second or two on a phone with some hundreds of devices.
let _tdFmt=null, _tdTz="", _tdSec=-1, _tdStr="";
const today=(d)=>{
  try{
    const tz=getAppTZ(), x=d||appNow();
    if(!_tdFmt || _tdTz!==tz){ _tdFmt=null; _tdFmt=new Intl.DateTimeFormat('en-CA',{timeZone:tz,year:'numeric',month:'2-digit',day:'2-digit'}); _tdTz=tz; _tdSec=-1; }
    if(d) return _tdFmt.format(x);
    const s=Math.floor(x.getTime()/1000);
    if(s!==_tdSec){ _tdStr=_tdFmt.format(x); _tdSec=s; }
    return _tdStr;
  }catch(e){
    const x=d||appNow();
    return `${x.getFullYear()}-${String(x.getMonth()+1).padStart(2,"0")}-${String(x.getDate()).padStart(2,"0")}`;
  }
};
// Auto-roll the Daily Log date at midnight (business timezone) for a session
// left open overnight. Only touches the date if the user hasn't already
// changed it away from the day the form was opened on — never overwrites a
// deliberate backfill to a different day.
// v128 — SELF-HEALING date roll (replaces the v107 "catch the moment" watcher,
// which only worked if you happened to be standing on the Daily Log tab at
// midnight, and latched itself shut afterwards).
//
// Instead we track INTENT: a date the app filled in carries `dateAuto:true`;
// the moment the user picks a date themselves the flag is cleared forever.
// Any auto date that is no longer today gets rolled forward the next time the
// form renders — so it self-corrects whatever tab you were on, whether the app
// slept through midnight, was killed, or ran for a week.
function rollAutoDate(form){
  try{
    if(!form || !form.dateAuto) return false;
    const t=today();
    if(form.date===t) return false;
    // v347: hours typed on the form belong to the day they were typed for. A
    // night shift started with "Now" at 22:00 was moved to the next day at
    // midnight and saved a day late (part of it on a day still to come), and so
    // was overtime filled in before midnight and saved just after it. A start
    // without an end holds the day for 24 hours; one forgotten for longer rolls.
    if(form.start){
      const n=appNow(), hm=String(n.getHours()).padStart(2,"0")+":"+String(n.getMinutes()).padStart(2,"0");
      if(form.end || (_dateAdd(form.date,1)===t && hm<String(form.start))) return false;
    }
    // A same-day travel range must move BOTH ends together
    const single = form.dateTo && form.dateTo===form.date;
    form.date=t;
    if(single) form.dateTo=t;
    return true;   // caller decides whether to notify
  }catch(e){ return false; }
}
window.rollAutoDate=rollAutoDate;
function _checkDayRollover(){
  try{
    const t=today();
    if(t===window._lastKnownDay) return;
    window._lastKnownDay=t;
    let hit=false;
    [dailyForm,otForm,trForm].forEach(f=>{ if(rollAutoDate(f)) hit=true; });   // lexical bindings — same objects the renderers mutate
    if(hit){ toast("📅 New day — date updated automatically"); }   // v347: not saveToast: offline it said that something was saved
    render();
  }catch(e){}
}
window._lastKnownDay = window._lastKnownDay || today();
setInterval(_checkDayRollover, 60000);
document.addEventListener('visibilitychange', ()=>{ if(!document.hidden) _checkDayRollover(); });
window.addEventListener('focus', ()=>_checkDayRollover());
// v342: a plain date ("2026-12-23") is that day everywhere. new Date() reads it
// as midnight in Greenwich, so on a phone set to a zone west of it every date in
// the app, and the weekday of a rest day, showed the day before.
const _dayOf=(d)=>(typeof d==="string" && /^\d{4}-\d{2}-\d{2}$/.test(d)) ? new Date(d+"T00:00:00") : new Date(d);
const fmtDate=(d)=>d?_dayOf(d).toLocaleDateString("en-GB",{day:"2-digit",month:"short",year:"2-digit"}):"—";
// v342: the working day a stored moment belongs to. Moments are kept in UTC, and
// cutting their text gave the day before for anything done between 00:00 and
// 03:00 in Iraq. A plain date passes through as it is.
function tsDay(v){
  const s = String(v==null?"":v);
  if(!/^\d{4}-\d{2}-\d{2}T/.test(s)) return s.slice(0,10);
  const t = new Date(s); return isNaN(t) ? s.slice(0,10) : today(t);
}
window.tsDay = tsDay;
const fmtMoney=(n)=>n==null||n===""?"—":Math.round(Number(n)||0).toLocaleString("en-US");   // v347: as curFmt(), whatever the phone's language
const fmtHM=(hrs)=>{
  if(!hrs||isNaN(hrs))return "0:00";
  const h=Math.floor(hrs),m=Math.round((hrs-h)*60);
  return m===60?`${h+1}:00`:`${h}:${m.toString().padStart(2,"0")}`;
};
// A trip is a RANGE. Legacy rows stored only a start date + a day count, so the
// end date is derived when it is missing — otherwise a 4-day trip starting on
// the 19th showed as a bare "19" with no end in sight.
function trEnd(r){
  if(r.dateTo) return r.dateTo;
  const n = Number(r.days||0);
  if(!r.date || n<=1) return r.date||"";
  const d = new Date(r.date+"T00:00:00");
  if(isNaN(d)) return r.date||"";
  d.setDate(d.getDate()+n-1);
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
}
function trRangeText(r){
  const to = trEnd(r);
  return (to && to!==r.date) ? `${r.date} → ${to}` : (r.date||"");
}
window.trEnd=trEnd; window.trRangeText=trRangeText;

const timeToHrs=(s,e)=>{
  if(!s||!e)return 0;
  const[sh,sm]=s.split(":").map(Number),[eh,em]=e.split(":").map(Number);
  let mins=(eh*60+em)-(sh*60+sm);
  if(mins<0) mins+=24*60;  // overnight shift: end time is on the next calendar day
  return mins/60;
};
// ═══ OVERNIGHT SHIFTS SPLIT ACROSS THE TWO DAYS (v263) ════════════════════
// A shift entered as 30/08 23:00 \u2192 05:00 is six hours of work, one of them on
// the 30th and five on the 31st. Charging all six to the 30th made a month
// boundary lie: a shift starting 31/08 and ending 01/09 put September's hours
// into August, and the man-hours a client is invoiced for did not match the
// nights the crew actually worked.
//
// The ENTRY is still one record \u2014 one task, one description, one project.
// Splitting the record would break editing, numbering and deletion for no gain.
// What changes is that anything asking "how many hours fell on this date" now
// gets a truthful answer.
//
// Everything is computed in plain minutes and a UTC date step, so no local
// timezone or daylight-saving rule can shift a boundary.
const _MIN_DAY = 24*60;
function _hm2min(t){
  const m = /^(\d{1,2}):(\d{2})/.exec(String(t||""));
  if(!m) return null;
  const h = +m[1], mi = +m[2];
  if(!(h>=0 && h<=23 && mi>=0 && mi<=59)) return null;
  return h*60 + mi;
}
// Add whole days to a YYYY-MM-DD string without touching local time.
function _dateAdd(dateStr, days){
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(dateStr||""));
  if(!m) return dateStr || "";
  const d = new Date(Date.UTC(+m[1], +m[2]-1, +m[3]));
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0,10);
}
// True when this entry runs past midnight.
function isOvernight(r){
  const s = _hm2min(r && r.start), e = _hm2min(r && r.end);
  return s != null && e != null && e <= s;
}
// The date the shift ENDS on. Same day unless it crosses midnight.
function shiftEndDate(r){
  if(!r || !r.date) return "";
  return isOvernight(r) ? _dateAdd(r.date, 1) : r.date;
}
// One entry \u2192 the days it actually touched, with the hours on each.
// Always returns at least one segment so callers never special-case.
// Which figure on this record measures its time: a work entry stores
// `duration`, an overtime entry stores `hours`. Both split the same way.
function _shiftField(r){
  if(!r) return null;
  if(Number(r.duration) > 0) return "duration";
  if(Number(r.hours) > 0 && r.start && r.end) return "hours";
  return null;
}
function daySegments(r, field){
  if(!r || !r.date) return [];
  field = field || _shiftField(r) || "duration";
  const date = String(r.date).slice(0,10);
  const s = _hm2min(r.start), e = _hm2min(r.end);
  const total = Number(r[field] || 0);
  // No usable clock times: the whole entry belongs to its own date, exactly as
  // before. A typed duration with no times must not silently move.
  if(s == null || e == null || !(total > 0)) return [{date, hours:total, part:false}];
  if(e > s) return [{date, hours:total, part:false}];
  // v342: ending at 00:00 is all one day. The evening half of every night shift
  // is stored that way, and it put an extra "0:00" line on the next day, so a
  // report for January opened with an empty entry from 31 December.
  if(e === 0) return [{date, hours:total, part:false}];
  const first  = (_MIN_DAY - s)/60;          // start \u2192 midnight
  const second = e/60;                       // midnight \u2192 end
  // The two parts are scaled to the STORED figure, so they always add up to
  // exactly what the entry says \u2014 never a minute more or less.
  const k = (first + second) > 0 ? total / (first + second) : 1;
  return [
    {date,                  hours:first  * k, part:true},
    {date:_dateAdd(date,1), hours:second * k, part:true},
  ];
}
// Hours this ONE entry contributed to a given date.
function hoursOnDate(r, date){
  let h = 0;
  daySegments(r).forEach(sg => { if(sg.date === date) h += sg.hours; });
  return h;
}
// Hours a SET of entries contributed inside an inclusive date range. This is
// the function every period total should use: a shift half inside the range
// counts for its half, not for all of it and not for none.
function hoursInRange(rows, from, to, field){
  let h = 0;
  (rows||[]).forEach(r => daySegments(r, field).forEach(sg => {
    if((!from || sg.date >= from) && (!to || sg.date <= to)) h += sg.hours;
  }));
  return h;
}
// \u2550\u2550\u2550 A PERIOD THAT CUTS THROUGH A NIGHT SHIFT (v273) \u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550
// Every report selects its entries by date. A shift from 23:00 on the 1st to
// 05:00 on the 2nd is dated the 1st, so a report for the 1st took all six
// hours and a report for the 2nd took none. This returns what the period
// actually contains:
//   the whole shift inside the period  \u2192 the entry itself, untouched
//   only one side of midnight inside   \u2192 a copy carrying just that side,
//                                         dated the day it was worked
//   neither side inside                \u2192 nothing
// Totals, per-employee figures, per-project costs and every export take the
// right hours with no change of their own. The copy keeps the entry's id, so
// opening or approving it from a report still reaches the real record.
function trimToRange(r, from, to){
  if(!r) return null;
  const inR = d => !!d && (!from || d >= from) && (!to || d <= to);
  const field = _shiftField(r);
  if(!field || !isOvernight(r)) return inR(String(r.date||"").slice(0,10)) ? r : null;
  const seg = daySegments(r, field);
  const inside = seg.filter(sg => inR(sg.date));
  if(!inside.length) return null;
  if(inside.length === seg.length) return r;
  const sg = inside[0], first = (sg === seg[0]);
  const part = Object.assign({}, r, {
    date:sg.date,
    start:first ? r.start : "00:00",
    end:  first ? "00:00" : r.end,
    _dayPart:first ? 1 : 2,
    _fullHours:Number(r[field]) || 0,
  });
  part[field] = +sg.hours.toFixed(4);
  return part;
}
function rowsInRange(rows, from, to){
  const out = [];
  (rows||[]).forEach(r => { const t = trimToRange(r, from, to); if(t) out.push(t); });
  return out;
}
Object.assign(window,{isOvernight, shiftEndDate, daySegments, hoursOnDate, hoursInRange, _dateAdd, _hm2min,
  _shiftField, trimToRange, rowsInRange});

// ═══ SEVERAL PLACES IN ONE DAY (v264) ════════════════════════════════
// A technician often covers two or three sites in a day. One location field
// forced a choice: split the work into entries that did not happen separately,
// or name one site and lose the others.
//
// The entry now carries a LIST. The single field is kept alongside it, holding
// the same names joined with a comma, because roughly two hundred places in
// this app read `r.location` \u2014 reports, exports, filters, the client portal.
// Rewriting all of them would risk far more than this feature is worth, and a
// record written by the new form still reads correctly in every one of them.
//
// The list is the truth; the string is the readable copy of it.
const PLACE_SEP = ", ";
function placeList(r, field){
  if(!r) return [];
  const arr = r[field + "s"];                     // locations / sites / areas
  if(Array.isArray(arr)) return arr.map(x=>String(x||"").trim()).filter(Boolean);
  const one = String(r[field] || "").trim();
  if(!one) return [];
  // An older record holds a single name, which may itself contain a comma
  // ("Erbil, Ainkawa" as ONE site name). Only split when there is a companion
  // list absent AND the string looks like a list this app wrote.
  return [one];
}
function placeText(list){
  return (list||[]).map(x=>String(x||"").trim()).filter(Boolean).join(PLACE_SEP);
}
// Does this entry involve the named place? Used by every filter, so a person
// who worked at three sites appears under each of them.
function hasPlace(r, field, value){
  const want = String(value||"").trim();
  if(!want) return true;
  const list = placeList(r, field);
  if(list.length) return list.some(x => x === want);
  return String(r && r[field] || "").trim() === want;
}
// Write both representations at once, so they can never drift apart.
function setPlaces(obj, field, list){
  const clean = (list||[]).map(x=>String(x||"").trim()).filter(Boolean);
  const uniq = Array.from(new Set(clean));
  obj[field + "s"] = uniq;
  obj[field] = placeText(uniq);
  return uniq;
}
Object.assign(window,{PLACE_SEP, placeList, placeText, hasPlace, setPlaces});

// ═══ PER DIEM: TOTAL, RECEIVED, OUTSTANDING (v267) ══════════════════════
// A single "per diem" figure hid the one question that matters to the person
// owed it: how much of it has actually been paid. One definition here, so the
// dashboard, the HR report and the per-employee report can never disagree.
//
// A trip recorded before the status field existed has no status. Those were
// always treated as received by the form, so they stay received here — a
// report that suddenly reclassified years of old trips as unpaid would be
// worse than the gap it was meant to close.
function pdIsReceived(r){
  return String((r && r.perDiemStatus) || "received") !== "not_received";
}
function perDiemBreakdown(rows){
  let total = 0, received = 0, pending = 0, recN = 0, penN = 0;
  (rows||[]).forEach(r => {
    const v = Number(r && r.perDiem || 0);
    if(!(v > 0)) return;
    total += v;
    if(pdIsReceived(r)){ received += v; recN++; } else { pending += v; penN++; }
  });
  return {total, received, pending, receivedTrips:recN, pendingTrips:penN};
}
Object.assign(window,{pdIsReceived, perDiemBreakdown});

// ═══ ONE ENTRY, SEVERAL PROJECTS — HOURS ALLOCATED BY HAND (v268) ═════════════
// A location can be shared freely: a day in Erbil and Duhok is simply a day in
// both. A PROJECT cannot. Project hours are multiplied by an hourly cost, and
// travel per diem is charged to a project, so counting an eight-hour entry
// under two projects bills sixteen hours and halves every margin.
//
// So an entry that names several projects carries an ALLOCATION: how much of
// it belongs to each. The person types it; the app refuses to save until the
// parts add up to the whole. From then on every per-project figure takes its
// share through projectShare(), never the full amount.
//
// The share is a RATIO, applied to whatever field is being summed. Allocate
// the hours of a day entry and its duration splits exactly; allocate the days
// of a trip and its per diem splits in the same proportion. One allocation,
// every field consistent.
//
// A single-project entry needs no allocation and behaves exactly as before.
// Read an allocation as hours. The Duration box shows hours:minutes (7:20),
// so a person naturally types a share the same way \u2014 "3:20" \u2014 and a plain
// Number() read that as nothing at all. Both forms are accepted: 3:20 and
// 3.33 mean the same share. Arabic-Indic digits and a comma or Arabic decimal
// mark are normalised first, because a phone set to Arabic types them.
function allocNum(v){
  if(v == null) return NaN;
  if(typeof v === "number") return v;
  let s = String(v).trim()
    .replace(/[\u0660-\u0669]/g, d => String(d.charCodeAt(0) - 0x0660))
    .replace(/[\u06F0-\u06F9]/g, d => String(d.charCodeAt(0) - 0x06F0))
    .replace(/[\u066B,]/g, ".");
  if(!s) return NaN;
  const hm = /^(\d+):([0-5]?\d)$/.exec(s);
  if(hm) return (+hm[1]) + (+hm[2]) / 60;
  return Number(s);
}
// v330: a phone set to Arabic can type Arabic-Indic digits (٠-٩, ۰-۹) and the
// Arabic decimal mark (٫) into the app's number boxes (inputmode decimal or
// numeric). Number() reads those as nothing, so an amount, a quantity or a size
// typed that way was saved as 0 or ignored without a word. They are turned into
// 0-9 and "." as they are typed, before the box's own handler reads the value,
// and the cursor stays where it was. Text boxes (names, notes) are untouched.
function _digitsAscii(s){
  return String(s)
    .replace(/[\u0660-\u0669]/g, d => String(d.charCodeAt(0) - 0x0660))
    .replace(/[\u06F0-\u06F9]/g, d => String(d.charCodeAt(0) - 0x06F0))
    .replace(/\u066B/g, ".").replace(/\u066C/g, "");
}
(function(){
  if(typeof document === "undefined" || !document.addEventListener) return;
  const RX = /[\u0660-\u0669\u06F0-\u06F9\u066B\u066C]/;
  document.addEventListener("input", e => {
    const el = e.target;
    if(!el || el.tagName !== "INPUT" || !el.getAttribute) return;
    const im = String(el.getAttribute("inputmode") || "").toLowerCase();
    if(im !== "decimal" && im !== "numeric") return;
    const v = String(el.value || "");
    if(!RX.test(v)) return;
    let pos = null;
    try{ pos = el.selectionStart; }catch(_){}
    el.value = _digitsAscii(v);
    if(pos != null){ const p = _digitsAscii(v.slice(0, pos)).length; try{ el.setSelectionRange(p, p); }catch(_){} }
  }, true);
  // v347: a type="number" box throws these digits away before it says so: it
  // stayed empty under the finger. They are put in as 0-9 instead.
  document.addEventListener("beforeinput", e => {
    const el = e.target;
    if(!el || el.tagName !== "INPUT" || el.type !== "number" || !e.data || !RX.test(e.data) || !e.cancelable) return;
    e.preventDefault();
    try{ document.execCommand("insertText", false, _digitsAscii(e.data)); }catch(_){}
  }, true);
})();

// v383: a field reports its value when it is left, and many windows draw
// themselves anew at that moment. On a phone a field is left by the tap on the
// next thing: the browser reports the value between the press and the release of
// that tap, the window is drawn anew, the button under the finger is gone, and
// the tap does nothing. The same way the next field loses the cursor before one
// letter is in it. Three things put that right:
//   uiHeld(f)     for a window that draws itself: true while a press is under
//                 way; f then runs as soon as the press has done its work
//   uiPatch(e, h) puts the text h into e by changing only what is different. What
//                 stays is the same element: the field in use keeps its cursor and
//                 the keyboard, a list that is open stays open, pictures do not blink
//   and for every window that is still drawn as a whole: a button or a field that
//                 went away under the finger is looked for again, and gets the tap
const _uiPr = {on:false, q:new Set(), t:0};
function uiHeld(f){
  if(!_uiPr.on){ _uiPr.q.delete(f); return false; }
  _uiPr.q.add(f); clearTimeout(_uiPr.t); _uiPr.t = setTimeout(_uiGo, 1200);
  return true;
}
function _uiGo(){
  _uiPr.on = false; clearTimeout(_uiPr.t);
  const L = [..._uiPr.q]; _uiPr.q.clear();
  L.forEach(f => { try{ f(); }catch(e){ console.warn("drawing after a press:", e); } });
}
// What an element is known by among those beside it: its id, or what it does
function _ptKey(n){
  if(n.nodeType !== 1) return "";
  if(n.id) return "#" + n.id;
  const d = n.getAttribute("data-k") || n.getAttribute("data-ph"); if(d) return "=" + d;
  const c = n.tagName === "LABEL" ? n.querySelector("input,select,textarea") : n, h = c && (c.getAttribute("onchange") || c.getAttribute("onclick") || c.getAttribute("oninput"));
  return h ? n.tagName + h : "";
}
const _ptCls = n => (n.getAttribute("class") || "").split(" ")[0];
function _ptSame(a, b){
  if(a.nodeType !== b.nodeType) return false;
  if(a.nodeType !== 1) return true;
  return a.tagName === b.tagName && (_ptCls(a) === _ptCls(b) || b.hasAttribute("data-k")) && a.getAttribute("type") === b.getAttribute("type") && (a.tagName.toLowerCase() !== "svg" || a.outerHTML === b.outerHTML);
}
function _ptNode(a, b){
  if(a.nodeType !== 1){ if(a.nodeValue !== b.nodeValue) a.nodeValue = b.nodeValue; return; }
  const T = a.tagName; if(T.toLowerCase() === "svg") return;
  for(const t of [...b.attributes]) if(a.getAttribute(t.name) !== t.value && !(T === "DETAILS" && t.name === "open")) a.setAttribute(t.name, t.value);
  for(const t of [...a.attributes]) if(!b.hasAttribute(t.name) && !(T === "DETAILS" && t.name === "open") && !(t.name === "style" && a.hasAttribute("data-f"))) a.removeAttribute(t.name);      // data-f: a picture that was put in afterwards
  if(T === "SELECT"){ const v = b.value; if(a.innerHTML !== b.innerHTML) a.innerHTML = b.innerHTML; if(a.value !== v) a.value = v; return; }
  if(T === "INPUT"){
    if(a.type === "checkbox" || a.type === "radio") a.checked = b.checked;
    else if(a.type !== "file" && a !== document.activeElement && a.value !== b.value) a.value = b.value;
    return;
  }
  if(T === "TEXTAREA"){ if(a !== document.activeElement && a.value !== b.value) a.value = b.value; return; }
  _ptKids(a, b);
}
function _ptKids(a, b){
  const A = [...a.childNodes], used = new Set(), by = new Map(), hot = document.activeElement; let n = new Map(), at = 0;
  const key = q => { const k = _ptKey(q); if(!k) return ""; const i = (n.get(k) || 0) + 1; n.set(k, i); return k + "\u0001" + i; };
  A.forEach(q => { const k = key(q); if(k) by.set(k, q); }); n = new Map();
  const L = [...b.childNodes].map(q => {
    const k = key(q); let m = null;
    if(k) m = by.get(k) || null;
    else for(let i = at; i < A.length; i++) if(!used.has(A[i]) && !_ptKey(A[i]) && _ptSame(A[i], q)){ m = A[i]; at = i + 1; break; }
    if(!m || !_ptSame(m, q)) return q;
    used.add(m); _ptNode(m, q); return m;
  });
  A.forEach(q => { if(!used.has(q)) a.removeChild(q); });
  // Into their order. The one that holds the field in use is never lifted out: that would close the keyboard
  const h = hot ? L.findIndex(q => used.has(q) && q.nodeType === 1 && q.contains(hot)) : -1; let p = a.firstChild;
  L.forEach((q, i) => {
    if(i === h) while(p && p !== q){ const z = p; p = p.nextSibling; a.appendChild(z); }
    if(p === q) p = p.nextSibling; else a.insertBefore(q, p);
  });
}
function uiPatch(el, html){ const b = el.cloneNode(false); b.innerHTML = html; _ptKids(el, b); }
(function(){
  if(typeof window === "undefined" || !window.addEventListener || typeof document === "undefined" || !document.querySelectorAll) return;
  const CT = "button,a,input,select,textarea,summary,label,[onclick]", isF = e => !!e && /^(INPUT|TEXTAREA|SELECT)$/.test(e.tagName) && !/^(button|submit|checkbox|radio|file|range|color)$/.test(e.type || "");
  const does = e => ["onclick", "onchange", "oninput"].map(a => e.getAttribute(a) || "").join("\u0001"), says = e => /^(INPUT|TEXTAREA|SELECT)$/.test(e.tagName) ? e.placeholder || "" : e.textContent.trim().slice(0, 80);
  const like = (a, b, w) => a.id === b.id && (a.name || "") === (b.name || "") && (a.type || "") === (b.type || "") && does(a) === does(b) && (!w || says(a) === says(b)), all = e => [...document.querySelectorAll(e.tagName)];
  const fn = e => (e.getAttribute("onclick") || "").replace(/(\w:\s*)-?\d+(\.\d+)?/g, "$1#").replace(/-?\d+\.\d+/g, "#");      // what a button does, but for the measures in it
  // The same button or field in the window as it is drawn now; x, y: where the finger was
  const twin = (e, x, y) => {
    const has = !!(e.id || does(e).length > 2 || says(e)); if(!has) return null;
    let L = all(e).filter(q => like(q, e, true)); if(!L.length && does(e).length > 2) L = all(e).filter(q => like(q, e, false));
    if(!L.length && /#/.test(fn(e)) && says(e)){ L = all(e).filter(q => fn(q) === fn(e) && says(q) === says(e)); if(L.length !== 1) return null; }      // the same step, with a measure in it that has changed
    L = L.filter(q => !q.disabled && q.getClientRects().length); if(L.length < 2 || x == null) return L[0] || null;
    const far = q => { const r = q.getBoundingClientRect(); return Math.hypot(r.left + r.width / 2 - x, r.top + r.height / 2 - y); }; return L.sort((a, b) => far(a) - far(b))[0];
  };
  const into = (t, quiet) => { try{ t.focus({preventScroll:true}); }catch(_){} if(t.tagName === "SELECT" && !quiet) try{ t.showPicker(); }catch(_){} };
  let P = null;
  window.addEventListener("mousedown", e => {
    P = null; if(e.button) return; _uiPr.on = true;
    const t = e.target && e.target.closest && e.target.closest(CT), a = document.activeElement;
    if(t && a && a !== t && isF(a) && !t.contains(a)) P = {t, a, x:e.clientX, y:e.clientY, c:false, g:false};
  }, true);
  window.addEventListener("change", e => { if(P && e.target === P.a) P.g = true; }, true);
  window.addEventListener("click", e => { _uiPr.on = false; if(P && e.target !== document.body && e.target.closest && e.target.closest(CT)) P.c = true; }, true);
  window.addEventListener("mouseup", () => {
    const p = P;
    setTimeout(() => {
      if(P === p) P = null; _uiGo();
      if(!p || !p.g || p.c || p.t.isConnected) return;
      const t = twin(p.t, p.x, p.y); if(!t) return;
      if(isF(t)){ if(document.activeElement !== t) into(t); }
      else if(!/\b(delete|remove|clear)\b|^[\u00D7\u2715\u2716]$/i.test(says(t) + " " + (t.getAttribute("aria-label") || ""))) t.click();      // what takes something away waits for a tap of its own
    }, 0);
  }, true);
  // A window that is drawn anew a moment later takes the field that has the cursor by then. Its new one gets the cursor, and what was begun in it. Not
  // after "Done" or a tap elsewhere: that field was finished with. And nothing that was typed goes into a field that shows something else
  const end = (t, e) => { try{ if(e.selectionStart == null) throw 0; t.setSelectionRange(e.selectionStart, e.selectionEnd); }catch(_){ const v = t.value; t.value = ""; t.value = v; } };      // the cursor where it was; a field for a number does not say where: behind the last figure
  let F = null, back = 0; const ob = typeof MutationObserver === "function" ? new MutationObserver(() => {
    const f = F; if(!f || f.e.isConnected) return; F = null; ob.disconnect(); const n = document.activeElement; if(f.done || f.left || n && n !== document.body) return;
    const t = twin(f.e); if(!t || !isF(t)) return; const has = t.value === f.e.value, txt = !has && f.e.tagName !== "SELECT" && f.e.value !== f.e.defaultValue;
    if(txt && (t.defaultValue !== f.e.defaultValue || Date.now() - back < 600)) return;      // a window that forgets each letter as it is typed must not go round in circles
    into(t, true); try{ if(txt){ back = Date.now(); t.select(); document.execCommand("insertText", false, f.e.value); } else if(has && t.tagName !== "SELECT") end(t, f.e); }catch(_){}
  }) : null;
  window.addEventListener("focusin", e => { const a = e.target; if(ob && isF(a)){ F = {e:a, done:false, left:false}; ob.observe(document.body, {childList:true, subtree:true}); } }, true);
  // The browser also says "focusout" just before it takes a field away: whether that is so shows a moment later
  window.addEventListener("focusout", e => { const f = F; if(f && e.target === f.e) setTimeout(() => { if(F === f && f.e.isConnected && document.activeElement !== f.e){ F = null; ob.disconnect(); } }, 0); }, true);
  window.addEventListener("pointerdown", e => { if(F && e.target !== F.e) F.left = true; }, true);
  window.addEventListener("keydown", e => { if(F && /^(Tab|Enter|Escape)$/.test(e.key)) F.left = true; }, true);
  // A field with something typed in it also says "change" at the moment it is taken away. That is no "Done": the script that takes it away is still
  // running then, so what is asked here comes after it, and the field is gone. After a real "Done" it comes at once, and the field is still there
  window.addEventListener("change", e => { const f = F; if(f && e.target === f.e) Promise.resolve().then(() => { if(f.e.isConnected) f.done = true; }); }, true);
  // From field to field by the keyboard (Next, Tab): the field one goes to went away with the window that was drawn anew
  window.addEventListener("focusin", e => {
    const a = e.target; if(!isF(a) || a._uiNext) return; a._uiNext = true;
    a.addEventListener("blur", b => {
      const t = b.relatedTarget; if(a.isConnected || !t || t.isConnected || !isF(t)) return;
      setTimeout(() => { const n = document.activeElement; if(n && n !== document.body) return; const q = twin(t); if(q) into(q); }, 0);
    });
  }, true);
})();
function projectList(r){
  if(!r) return [];
  if(Array.isArray(r.projects) && r.projects.length)
    return r.projects.map(x=>String(x||"").trim()).filter(Boolean);
  const one = String(r.project || "").trim();
  return one ? [one] : [];
}
// v323: rows of one project without re-reading the whole list for every
// project. The index lives only for the current piece of work (it is
// dropped at the next microtask), so a screen built in one go reads each
// list once, and nothing can go stale after a save or a live update.
let _rowIdx = null;
function _rowsBy(list, tag, keyFn, key){
  if(!Array.isArray(list)) return [];
  if(!_rowIdx){
    _rowIdx = new Map();
    const clear = () => { _rowIdx = null; };
    if(typeof queueMicrotask === "function") queueMicrotask(clear); else Promise.resolve().then(clear);
  }
  let byTag = _rowIdx.get(list);
  if(!byTag){ byTag = new Map(); _rowIdx.set(list, byTag); }
  let m = byTag.get(tag);
  if(!m){
    m = new Map();
    for(const r of list){
      const ks = keyFn(r) || [];
      for(const k of ks){
        let a = m.get(k);
        if(!a){ a = []; m.set(k, a); }
        if(a[a.length - 1] !== r) a.push(r);
      }
    }
    byTag.set(tag, m);
  }
  return (m.get(key) || []).slice();
}
// Every record that names this project (same rule as hasProject).
function projectRows(list, name){
  const want = String(name || "").trim();
  if(!want) return Array.isArray(list) ? list.slice() : [];
  return _rowsBy(list, "projects", projectList, want);
}
// v323: long lists draw their first rows only, with "Show more" and
// "Show all" under them, so a phone does not build thousands of rows at once.
// The choice is kept per list until the app is reloaded.
const LIST_STEP = 100;
function _listMore(){ return window._listMoreN || (window._listMoreN = {}); }
function listCap(key){ return _listMore()[key] || LIST_STEP; }
function listSlice(key, arr){ const n = listCap(key); return (arr && arr.length > n) ? arr.slice(0, n) : (arr || []); }
function listMoreBar(key, total){
  const n = listCap(key);
  if(!(total > n)) return "";
  return `<div class="list-more"><span>Showing ${n.toLocaleString()} of ${total.toLocaleString()}</span>`
    + `<button type="button" class="btn btn-sm btn-secondary" onclick="listShowMore(${jsArg(key)})">Show ${Math.min(LIST_STEP, total - n)} more</button>`
    + `<button type="button" class="btn btn-sm btn-secondary" onclick="listShowMore(${jsArg(key)},true)">Show all</button></div>`;
}
function listShowAll(key){ _listMore()[key] = Infinity; }
window.listShowMore = function(key, all){
  _listMore()[key] = all ? Infinity : listCap(key) + LIST_STEP;
  if(typeof render === "function") render();
};
// v323: run one save or delete per item, ten at a time, with a running
// count, and refuse a second start while the first is still going.
// Resolves to {done, failed}. A failure of one item never stops the rest.
const _bulkBusy = new Set();
async function runBulk(key, items, fn, label){
  if(_bulkBusy.has(key)){ if(typeof toast === "function") toast("Already working on it, please wait"); return null; }
  _bulkBusy.add(key);
  let done = 0, failed = 0;
  const list = (items || []).slice(), total = list.length, STEP = 10;
  try{
    for(let i = 0; i < total; i += STEP){
      const part = list.slice(i, i + STEP);
      const res = await Promise.all(part.map(it => Promise.resolve().then(() => fn(it)).then(() => true, e => { console.error(e); return false; })));
      res.forEach(ok => ok ? done++ : failed++);
      if(label && total > STEP && typeof toast === "function") toast(`${label} ${Math.min(i + STEP, total)} of ${total}…`);
    }
  } finally { _bulkBusy.delete(key); }
  return {done, failed};
}
function bulkBusy(key){ return _bulkBusy.has(key); }
// v324: fbSave / fbDelete report a failure by returning nothing (they toast it
// themselves). Inside runBulk that must count as failed, or a bulk delete says
// "Deleted 40" when some were not, and the bin removes a drawing's files while
// its bin copy is still there.
function bulkMust(p){ return Promise.resolve(p).then(h => { if(!h) throw new Error("write failed"); return h; }); }
function hasProject(r, name){
  const want = String(name||"").trim();
  if(!want) return true;
  return projectList(r).includes(want);
}
// The fraction of this entry that belongs to one project: 0 to 1.
function projectRatio(r, name){
  const list = projectList(r);
  const want = String(name||"").trim();
  if(!list.includes(want)) return 0;
  if(list.length === 1) return 1;
  const a = r.projectAlloc || {};
  let tot = 0; list.forEach(p => { tot += Math.max(0, allocNum(a[p]) || 0); });
  // An allocation that does not exist or sums to nothing cannot be trusted to
  // say anything, so the entry is divided evenly rather than counted in full
  // under every project. Saving never produces this state; it only guards
  // records edited outside the form.
  if(!(tot > 0)) return 1 / list.length;
  return Math.max(0, allocNum(a[want]) || 0) / tot;
}
// The portion of `field` (duration, hours, perDiem, days…) charged to a project.
function projectShare(r, name, field){
  return (Number(r && r[field]) || 0) * projectRatio(r, name);
}
// v342: the part of a shared entry that belongs to one project — a copy with
// that project's share of the hours, days and per diem, dated and timed as the
// entry is (like trimToRange, the id still reaches the real record). A report
// narrowed to one project used to take the WHOLE of a shared trip, so its days
// and per diem were counted in full under each project, while "Charged to" in
// the same report divided them.
function projectPart(r, name){
  const want = String(name||"").trim();
  if(!r || !want || projectList(r).length < 2) return r;
  const k = projectRatio(r, want);
  const p = Object.assign({}, r, {project:want, projects:[want], projectAlloc:{},
    projectCode:recCodeOf(r, want), projectCodes:{}, _projPart:k});
  ["duration","hours","days","perDiem"].forEach(f => { if(Number(r[f]) > 0) p[f] = +(Number(r[f]) * k).toFixed(4); });
  return p;
}
// v347: the same for a department. A trip shared between projects of two
// departments is stored as "Security, Enterprise"; the filter asked for exactly
// "Security", so its days and per diem were in no department at all. Gives the
// record itself when it is wholly that department's, its part, or null.
function deptPart(r, dept){
  if(!r || !dept || !("dept" in r) || r.dept === dept) return r;
  if(!(", " + r.dept + ", ").includes(", " + dept + ", ")) return null;
  const all = projectList(r), mine = all.filter(p => projDept(p) === dept);
  if(!mine.length) return r._projPart ? null : r;            // already cut down to a project of another department
  if(mine.length === all.length) return r;
  if(mine.length === 1) return Object.assign({}, projectPart(r, mine[0]), {dept});
  const k = mine.reduce((a, p) => a + projectRatio(r, p), 0), al = r.projectAlloc || {}, p = Object.assign({}, r, {dept, projects:mine, project:mine.join(", "), projectAlloc:{}, _projPart:k});
  mine.forEach(n => { if(al[n] != null) p.projectAlloc[n] = al[n]; });
  ["duration","hours","days","perDiem"].forEach(f => { if(Number(r[f]) > 0) p[f] = +(Number(r[f]) * k).toFixed(4); });
  return p;
}
// v342: the names a project filter can offer: each project by itself, never the
// joined "A, B" of a shared entry, which matched nothing.
function projectNamesIn(){
  const s = new Set();
  Array.from(arguments).forEach(rows => (rows||[]).forEach(r => projectList(r).forEach(p => s.add(p))));
  return [...s].sort();
}
// Write the list and the readable joined copy together, and keep only
// allocations for projects still on the list.
function setProjects(obj, list){
  const uniq = Array.from(new Set((list||[]).map(x=>String(x||"").trim()).filter(Boolean)));
  obj.projects = uniq;
  obj.project  = uniq.join(", ");
  const old = obj.projectAlloc || {}, next = {};
  uniq.forEach(p => { if(old[p] != null && old[p] !== "") next[p] = old[p]; });
  obj.projectAlloc = uniq.length > 1 ? next : {};
  return uniq;
}
// Does the allocation account for the whole entry? Returns null when it does,
// or a sentence saying what is wrong — the form shows it verbatim.
function projectAllocError(obj, total, unit){
  const list = projectList(obj);
  if(list.length < 2) return null;
  const a = obj.projectAlloc || {};
  let sum = 0;
  for(const p of list){
    const v = allocNum(a[p]);
    if(a[p] === "" || a[p] == null || !isFinite(v)) return `Enter the ${unit} for ${p}`;
    if(v < 0) return `${p} cannot have negative ${unit}`;
    if(v === 0) return `${p} has no ${unit} \u2014 give it a share or remove it`;
    sum += v;
  }
  const t = Number(total) || 0;
  // Half a minute of tolerance: 3.33 is the honest two-decimal spelling of
  // 3:20, and refusing it would punish the person for the arithmetic.
  if(Math.abs(sum - t) > 0.01){
    const show = x => unit === "hours" && typeof fmtHM === "function" ? fmtHM(x) : String(+x.toFixed(2));
    return `The ${unit} add up to ${show(sum)}, but the entry is ${show(t)} \u2014 they must match`;
  }
  return null;
}
// ═══ PROJECT CODE ON OVERTIME & TRAVEL (v281) ═════════════════════════════
// HR prices overtime and per diem against the contract (project code) the
// work was for, not only the project. A record on ONE project keeps its code
// in projectCode, exactly as a Daily Log does. A trip shared between projects
// stays one record, so it keeps one code per project in projectCodes.
// Overtime on several projects is saved as one record per project, so each
// piece carries a plain projectCode.
function recCodeOf(r, name){
  if(!r) return "";
  const list = projectList(r);
  const want = String(name == null ? (list[0] || "") : name).trim();
  const m = (r.projectCodes && typeof r.projectCodes === "object") ? r.projectCodes : null;
  if(m && want && m[want]) return String(m[want]).trim();
  return list.length <= 1 ? String(r.projectCode || "").trim() : "";
}
// Every code on a record, readable: "Code" for one project,
// "Project A: Code · Project B: Code" for several. Empty when none was given.
function recCodeText(r){
  const list = projectList(r);
  if(list.length <= 1) return recCodeOf(r);
  return list.map(p => { const c = recCodeOf(r, p); return c ? p + ": " + c : ""; })
             .filter(Boolean).join(" \u00b7 ");
}
// The same small orange tag the Daily Log list shows beside its project.
function recCodeTag(r){
  const t = recCodeText(r);
  return t ? `<span class="pc-tag" style="display:inline-block;font-size:9px;background:#FFF3E0;color:#E65100;border:1px solid #EAD3AE;padding:1px 6px;border-radius:8px;font-weight:700;margin-top:2px">\ud83d\udd16 ${escapeHtml(t)}</span>` : "";
}
// Overtime hours, travel days and per diem charged to each project › code —
// the figures HR costs later. A shared trip is divided by its allocation, as
// every project report divides it. Per diem is IQD only. opts.byEmp adds the
// employee to the key; opts.project keeps only that project's share (the
// report's project filter lets a shared trip through whole).
function chargeRows(ot, tr, opts){
  const o = opts || {}, only = String(o.project || "").trim();
  const g = {};
  const slot = (r, p, c) => {
    const e = o.byEmp ? String(r.employee || "") : "";
    const k = e + "\u0001" + p + "\u0001" + c;
    return g[k] || (g[k] = {employee:e, project:p, code:c, otHours:0, otN:0, trDays:0, trN:0, perDiem:0});
  };
  const each = (r, fn) => {
    const list = projectList(r);
    if(!list.length){ if(!only) fn("", recCodeOf(r, ""), 1); return; }
    list.forEach(p => { if(!only || p === only) fn(p, recCodeOf(r, p), projectRatio(r, p)); });
  };
  (ot || []).forEach(r => each(r, (p, c, k) => {
    const x = slot(r, p, c), h = (Number(r.hours) || 0) * k;
    x.otHours += h; x.otN++;
    x.otPaid = (x.otPaid || 0) + h * ((typeof otMultOf === "function") ? otMultOf(r) : 1);   // v285: each hour at its day's rate
  }));
  (tr || []).forEach(r => each(r, (p, c, k) => {
    const x = slot(r, p, c); x.trDays += (Number(r.days) || 0) * k; x.perDiem += (Number(r.perDiem) || 0) * k; x.trN++;
  }));
  // v282: what the overtime on a line costs \u2014 Finance's own rule: hours \u00d7 the
  // project's hourly cost \u00d7 the overtime multiplier, in the project's contract
  // currency. Zero where no rate is set. Lines are never added across currencies.
  // v285: the multiplier is the day's own — working day, weekend or holiday.
  Object.values(g).forEach(x => { const rc = chargeRateOf(x.project); x.cur = rc.cur; x.otCost = (x.otPaid || 0) * rc.rate; });
  const last = v => v || "\uffff";
  return Object.values(g).sort((a, b) =>
    last(a.project).localeCompare(last(b.project)) ||
    last(a.code).localeCompare(last(b.code)) ||
    a.employee.localeCompare(b.employee));
}
// The codes a project offers (Projects \u203a codes), trimmed.
function projCodeList(name){
  const want = String(name || "").trim();
  const p = (state.projects || []).find(x => (x.name || "").trim() === want);
  return (p && Array.isArray(p.codes)) ? p.codes.map(c => String(c || "").trim()).filter(Boolean) : [];
}
// A code column is printed only where it can say something: a row carries a
// code, or a row's project has codes to choose from (then "\u2014" means one
// was not given). Where no project uses codes, nothing about codes prints.
function codeColWanted(rows){
  return (rows || []).some(r => !!recCodeText(r) || projectList(r).some(p => projCodeList(p).length > 0));
}
// A project's hourly cost and the currency it is in (Projects \u203a hourly cost,
// contract currency), as Finance reads them.
function chargeRateOf(project){
  const p = (state.projects || []).find(x => (x.name || "").trim() === String(project || "").trim());
  const codes = (typeof CUR_CODES !== "undefined") ? CUR_CODES : ["IQD", "USD"];
  const cur = (p && codes.includes(p.contractCurrency)) ? p.contractCurrency : ((typeof curBase === "function") ? curBase() : "IQD");
  return {rate:Number(p && p.hourlyCost) || 0, cur};
}
// Overtime money is shown to people who can open Finance, and only where a
// rate makes it mean something.
function chargeCostOn(rows){
  const tabs = (typeof getTabs === "function") ? (getTabs() || []) : [];
  return tabs.includes("Finance") && (rows || []).some(r => r.otCost > 0);
}
// One figure per currency, never one sum across them.
function chargeMoneyByCur(rows){
  const m = {};
  (rows || []).forEach(r => { if(r.otCost > 0) m[r.cur] = (m[r.cur] || 0) + r.otCost; });
  return m;
}
function chargeMoneyText(byCur, sep){
  const f = (v, c) => (typeof curFmt === "function") ? curFmt(v, c) : (fmtMoney(v) + " " + c);
  return Object.keys(byCur).sort().map(c => f(byCur[c], c)).join(sep == null ? " \u00b7 " : sep);
}
// v282: a project can require its code. Returns the first project on the form
// that needs one and has none ("" when all is well). The Daily Log carries a
// code only for a one-project entry, so only that case is asked of it.
function codeMissingFor(f, dailyForm){
  const list = projectList(f || {});
  if(dailyForm && list.length !== 1) return "";
  for(const p of list){
    const pr = (state.projects || []).find(x => (x.name || "").trim() === p);
    if(pr && pr.codeRequired && projCodeList(p).length && !recCodeOf(f, p)) return p;
  }
  return "";
}
function projCodeRequired(name){
  const pr = (state.projects || []).find(x => (x.name || "").trim() === String(name || "").trim());
  return !!(pr && pr.codeRequired && projCodeList(name).length);
}
Object.assign(window, {recCodeOf, recCodeText, recCodeTag, chargeRows, projCodeList, codeColWanted,
  chargeRateOf, chargeCostOn, chargeMoneyByCur, chargeMoneyText, codeMissingFor, projCodeRequired});
// Departments of every project on an entry, for display. A single project
// returns exactly what projDept always did.
function projDeptsText(obj){
  const out = [];
  projectList(obj).forEach(p => { const d = projDept(p); if(d && !out.includes(d)) out.push(d); });
  return out.join(", ");
}
// Divide a clock window between projects, in the order they were chosen.
// Each part becomes a complete, ordinary entry with its own start and end, so
// every time-based figure (days, months, the overnight split) stays exact and
// nothing is counted twice. The last part always ends on the real end time,
// so rounding to the minute can never lose or add time.
function _min2hm(m){ m = ((m % 1440) + 1440) % 1440;
  return String(Math.floor(m/60)).padStart(2,"0") + ":" + String(m%60).padStart(2,"0"); }
function projectTimeSlices(start, end, list, alloc){
  const s = _hm2min(start), e = _hm2min(end);
  if(s == null || e == null || !list || !list.length) return null;
  let span = e - s; if(span <= 0) span += 1440;
  const w = list.map(p => Math.max(0, allocNum((alloc||{})[p]) || 0));
  const tot = w.reduce((a,b)=>a+b, 0);
  if(!(tot > 0)) return null;
  let acc = 0; const out = [];
  list.forEach((p,i) => {
    const from = s + Math.round(acc / tot * span);
    acc += w[i];
    const to = (i === list.length-1) ? s + span : s + Math.round(acc / tot * span);
    // A part that STARTS after midnight was worked on the next day. Without
    // this, 03:00\u201305:00 carried the previous date and counted on the wrong day.
    out.push({project:p, start:_min2hm(from), end:_min2hm(to), hours:(to-from)/60,
              dayOffset: from >= _MIN_DAY ? 1 : 0});
  });
  return out;
}
// \u2550\u2550\u2550 AN ENTRY IS STORED ONE DAY AT A TIME (v274) \u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550
// A night shift kept as ONE record dated the 30th is seven hours on the 30th
// to everything that lists or groups by date: the Daily Log itself, every
// per-entry export, every per-day table. Correcting each of those separately
// would never end. So the record itself is cut at midnight when it is saved,
// and each day holds exactly what was worked on it.
//
// The cut is made per project first (each project's share of the clock), then
// at midnight. Every piece is an ordinary entry: its own date, start, end and
// hours. `last` marks the final piece of each project \u2014 the one that carries
// that project's photographs, spare parts and closing status, so nothing is
// duplicated and a job closed at 04:00 is not also "closed" at midnight.
function dailyPieces(start, end, list, alloc){
  list = (list && list.length) ? list : [""];
  let slices;
  if(list.length > 1) slices = projectTimeSlices(start, end, list, alloc);
  else {
    const s = _hm2min(start), e = _hm2min(end);
    if(s == null || e == null) return null;
    let span = e - s; if(span <= 0) span += 1440;
    slices = [{project:list[0], start, end, hours:span/60, dayOffset:0}];
  }
  if(!slices) return null;
  const pieces = [];
  slices.forEach(sl => {
    const s = _hm2min(sl.start), e = _hm2min(sl.end);
    if(e > s || !(sl.hours > 0)){ pieces.push({...sl}); return; }        // inside one day
    pieces.push({project:sl.project, start:sl.start, end:"00:00", hours:(1440 - s)/60, dayOffset:sl.dayOffset});
    if(e > 0) pieces.push({project:sl.project, start:"00:00", end:sl.end, hours:e/60, dayOffset:sl.dayOffset + 1});
  });
  // the last piece of each project
  const seen = {};
  for(let i = pieces.length - 1; i >= 0; i--){
    const p = pieces[i].project;
    pieces[i].last = !seen[p]; seen[p] = true;
  }
  return pieces;
}
// The status a piece carries when the job continued past it. A job closed at
// 04:00 was still open at midnight; recording the evening piece as "Closed"
// too would make the job list show one job closing twice.
function openStatusFor(finalStatus){
  if(!isClosedStatus(finalStatus)) return finalStatus;
  const names = (state.techStatuses || []).map(x => String((x && (x.name || x.label)) || x || "").trim()).filter(Boolean);
  return names.find(n => /progress/i.test(n)) || names.find(n => !isClosedStatus(n)) || "In Progress";
}
Object.assign(window,{dailyPieces, openStatusFor});

Object.assign(window,{allocNum, projectList, hasProject, projectRatio, projectShare, setProjects, projectAllocError,
  projDeptsText, projectTimeSlices, _min2hm, projectPart, projectNamesIn, deptPart});

const dayName=(d)=>d?["Sun","Mon","Tue","Wed","Thu","Fri","Sat"][_dayOf(d).getDay()]:"";

// ═══ v285 · WORK CALENDAR — weekends, holidays and overtime by day ════════
// Overtime is paid differently on a working day, on the weekly rest days and
// on official holidays, and not every employee is paid overtime on every kind
// of day. The calendar lives in settings/workCalendar (admin, Settings › Date &
// Time): the weekend days (Friday and Saturday unless changed), New Year's Day
// every 1 January, and dated holidays — Eid al-Fitr and Eid al-Adha, which
// follow the moon and are entered each year, and any day the management
// declares. A holiday wins over a weekend. The kind of day is worked out from
// the date whenever a report is made, so a holiday declared afterwards also
// applies to overtime already logged for it.
const WEEKDAY_NAMES = ["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"];
let _wcCache = {src:null, cal:null};
const _HM_RE = /^([01]\d|2[0-3]):[0-5]\d$/;
const _YMD_RE = /^\d{4}-\d{2}-\d{2}$/;
// Date-ranged working hours (Ramadan, summer hours, a night-shift month…).
function _periodsOf(list){
  return (Array.isArray(list) ? list : [])
    .filter(x=>x && _YMD_RE.test(String(x.from||"")) && _HM_RE.test(String(x.start||"")) && _HM_RE.test(String(x.end||"")))
    .map(x=>({id:x.id||"", name:String(x.name||"").trim()||"Working hours", from:x.from,
      to:(_YMD_RE.test(String(x.to||"")) && x.to>=x.from) ? x.to : x.from, start:x.start, end:x.end}))
    .sort((a,b)=>a.from.localeCompare(b.from));
}
function workCal(){
  const d = (state.settingsDocs||[]).find(x=>x.id==="workCalendar") || null;
  if(_wcCache.cal && _wcCache.src === d) return _wcCache.cal;
  const wk = (d && Array.isArray(d.weekend)) ? d.weekend.map(Number).filter(n=>Number.isInteger(n) && n>=0 && n<=6) : [5,6];
  const hol = (d && Array.isArray(d.holidays) ? d.holidays : [])
    .filter(x=>x && _YMD_RE.test(String(x.from||"")))
    .map(x=>({id:x.id||"", name:String(x.name||"").trim()||"Holiday", from:x.from, to:(_YMD_RE.test(String(x.to||"")) && x.to>=x.from) ? x.to : x.from}))
    .sort((a,b)=>a.from.localeCompare(b.from));
  // v286: the company's working hours, and date-ranged hours that replace them.
  const hasHours = d && _HM_RE.test(String(d.workStart||"")) && _HM_RE.test(String(d.workEnd||"")) && d.workStart!==d.workEnd;
  _wcCache = {src:d, cal:{weekend:wk, newYear:!d || d.newYear!==false, holidays:hol,
    workStart:hasHours ? d.workStart : "", workEnd:hasHours ? d.workEnd : "", periods:_periodsOf(d && d.periods)}};
  return _wcCache.cal;
}
// v286 — one person's own schedule, kept with their permissions (admin, Entry
// Manage › Employees). null when they follow the company's.
function empSched(emp){
  const p = (state.employeePermissions||[]).find(x=>x.id===emp || x.employee===emp);
  if(!p || p.schedOwn!==true) return null;
  const hours = _HM_RE.test(String(p.workStart||"")) && _HM_RE.test(String(p.workEnd||"")) && p.workStart!==p.workEnd;
  return {start:hours ? p.workStart : "", end:hours ? p.workEnd : "",
    restDays:Array.isArray(p.restDays) ? p.restDays.map(Number).filter(n=>Number.isInteger(n) && n>=0 && n<=6) : null,
    periods:_periodsOf(p.schedPeriods)};
}
// The weekly rest days that apply to a person (their own, else the company's).
function restDaysFor(emp){
  const e = emp ? empSched(emp) : null;
  return (e && e.restDays) ? e.restDays : workCal().weekend;
}
// The working hours of a person on a date, or null when none are set.
// Most specific first: their own period › a company period (Ramadan…) ›
// their own hours › the company's hours.
function workHoursFor(emp, date){
  const s = String(date||"").slice(0,10), c = workCal(), e = emp ? empSched(emp) : null;
  const inP = list => (list||[]).find(p=>s>=p.from && s<=p.to);
  let p = e && inP(e.periods);
  if(p) return {start:p.start, end:p.end, src:p.name};
  p = inP(c.periods);
  if(p) return {start:p.start, end:p.end, src:p.name};
  if(e && e.start) return {start:e.start, end:e.end, src:"own hours"};
  if(c.workStart) return {start:c.workStart, end:c.workEnd, src:"company hours"};
  return null;
}
// The holiday on a date (name), or "". Holidays are company-wide.
function holidayOn(date){
  const s = String(date||"").slice(0,10);
  if(!_YMD_RE.test(s)) return "";
  const c = workCal();
  const h = c.holidays.find(x=>s>=x.from && s<=x.to);
  if(h) return h.name;
  return (c.newYear && s.slice(5)==="01-01") ? "New Year's Day" : "";
}
// {type:"work"|"weekend"|"holiday", name} for a YYYY-MM-DD date — for a
// person when one is given (their own rest days), else for the company.
function dayTypeOf(date, emp){
  const s = String(date||"").slice(0,10);
  const hn = holidayOn(s);
  if(hn) return {type:"holiday", name:hn};
  const dt = new Date(s+"T00:00:00");
  if(isNaN(dt.getTime())) return {type:"work", name:""};
  return restDaysFor(emp).includes(dt.getDay()) ? {type:"weekend", name:WEEKDAY_NAMES[dt.getDay()]} : {type:"work", name:""};
}
// Minutes two clock spans share (either may run past midnight).
function _spanOverlapMin(aS, aE, bS, bE){
  const a1=_hm2min(aS), a2=_hm2min(aE), b1=_hm2min(bS), b2=_hm2min(bE);
  if(a1==null || a2==null || b1==null || b2==null || a1===a2 || b1===b2) return 0;
  const A=[a1, a2>a1 ? a2 : a2+1440], B=[b1, b2>b1 ? b2 : b2+1440];
  let m = 0;
  [-1440, 0, 1440].forEach(k=>{ m += Math.max(0, Math.min(A[1], B[1]+k) - Math.max(A[0], B[0]+k)); });
  return m;
}
// v286: overtime logged inside the person's working hours on a working day
// is not overtime. Returns those hours ({start,end,src,min}) or null.
function otInsideHours(r){
  if(!r || !r.date || !r.start || !r.end) return null;
  if(dayTypeOf(r.date, r.employee).type!=="work") return null;
  const w = workHoursFor(r.employee, r.date);
  if(!w) return null;
  const min = _spanOverlapMin(r.start, r.end, w.start, w.end);
  return min > 0 ? {...w, min} : null;
}
// Is this person paid overtime on this kind of day? (Settings › Entry Manage › Employees)
function otEntitled(emp, type){
  const p = getEmpPermissions(emp||"");
  return type==="holiday" ? p.otHoliday : type==="weekend" ? p.otWeekend : p.otWork;
}
// The overtime rate for a kind of day. Weekend and holiday rates fall back to
// the working-day rate until an admin sets their own (Finance).
function otMultFor(type){
  const base = (typeof otMultiplier==="function") ? otMultiplier() : 1;
  if(type!=="weekend" && type!=="holiday") return base;
  const d = (state.settingsDocs||[]).find(x=>x.id==="finance") || {};
  const m = Number(type==="weekend" ? d.otMultWeekend : d.otMultHoliday);
  return (isFinite(m) && m>0) ? m : base;
}
function otMultOf(r){ return otMultFor(dayTypeOf(r && r.date, r && r.employee).type); }
function otRatesDiffer(){ return otMultFor("weekend")!==otMultFor("work") || otMultFor("holiday")!==otMultFor("work"); }
// Hours by kind of day, and the hours as paid (each hour × its day's rate).
function otSplit(rows){
  const s = {work:0, weekend:0, holiday:0, total:0, paid:0};
  (rows||[]).forEach(r=>{ const h = Number(r.hours)||0, t = dayTypeOf(r.date, r.employee).type; s[t] += h; s.total += h; s.paid += h*otMultFor(t); });
  return s;
}
// "Friday · Weekend", "Sunday · Holiday — Eid al-Fitr", or just "Monday".
function otDayText(r){
  const date = r && r.date, wd = date ? (WEEKDAY_NAMES[new Date(String(date).slice(0,10)+"T00:00:00").getDay()]||"") : "";
  const t = dayTypeOf(date, r && r.employee);
  return t.type==="holiday" ? `${wd} · Holiday — ${t.name}` : t.type==="weekend" ? `${wd} · Weekend` : wd;
}
// A small tag for screens: nothing on a working day.
function otDayTag(date, emp){
  const t = dayTypeOf(date, emp);
  if(t.type==="work") return "";
  return `<span class="dt-tag dt-${t.type}" title="${escapeHtml(t.type==="holiday"?t.name:"Weekly rest day")}">${t.type==="holiday"?"\u{1F389} "+escapeHtml(t.name):"\u{1F4C5} Weekend"}</span>`;
}
// The reason this overtime cannot be saved, or "" (entitlement, per day).
function otEntitlementError(f){
  if(!f || !f.employee || !f.date) return "";
  const days = [f.date];
  try{ if(isOvernight(f) && _hm2min(f.end)>0) days.push(_dateAdd(f.date, 1)); }catch(e){}   // v342: ending at 00:00 leaves nothing on the next day
  for(const d of days){
    const t = dayTypeOf(d, f.employee);
    if(!otEntitled(f.employee, t.type)){
      const what = t.type==="holiday" ? `on holidays (${t.name})` : t.type==="weekend" ? "on weekends" : "on working days";
      return `${f.employee} is not paid overtime ${what}. An admin can change this in Settings › Entry Manage › Employees.`;
    }
  }
  return "";
}
Object.assign(window,{workCal, empSched, restDaysFor, workHoursFor, holidayOn, dayTypeOf, otInsideHours, otEntitled, otMultFor, otMultOf, otRatesDiffer, otSplit, otDayText, otDayTag, otEntitlementError});
// Overtime by kind of day, one line per person, for HR: what each hour is paid
// at depends on the day. "Paid hours" (each hour × its day's rate) appears
// only when some rate is not 1. Empty kinds print "—", so the PDF drops them.
function otByDayRows(emps, byEmp){
  const rows = (emps||[]).map(e=>({employee:e, ...otSplit(byEmp[e]||[])})).filter(x=>x.total>0);
  const tot = rows.reduce((a,x)=>({work:a.work+x.work, weekend:a.weekend+x.weekend, holiday:a.holiday+x.holiday, total:a.total+x.total, paid:a.paid+x.paid}),
    {work:0, weekend:0, holiday:0, total:0, paid:0});
  return {rows, tot};
}
function otByDayTableHTML(d, screen){
  if(!d || !d.rows.length) return "";
  const showPaid = otRatesDiffer() || otMultFor("work")!==1;
  const v = h => h>0 ? fmtHM(h) : "\u2014";
  const R = screen ? "" : ' style="text-align:right"';
  const rate = t => otMultFor(t)!==1 ? ` \u00d7${otMultFor(t)}` : "";
  const head = `<tr><th>Employee</th><th${R}>Working days${rate("work")}</th><th${R}>Weekends${rate("weekend")}</th><th${R}>Holidays${rate("holiday")}</th><th${R}>Total</th>${showPaid?`<th${R}>Paid hours</th>`:""}</tr>`;
  const line = (x, tf) => `<tr>${tf?`<td><strong>TOTAL</strong></td>`:`<td>${screen?employeeBadge(x.employee):escapeHtml(x.employee)}</td>`}<td${R}>${v(x.work)}</td><td${R}>${v(x.weekend)}</td><td${R}>${v(x.holiday)}</td><td${R}><strong>${fmtHM(x.total)}</strong></td>${showPaid?`<td${R}><strong>${fmtHM(x.paid)}</strong></td>`:""}</tr>`;
  const body = d.rows.map(x=>line(x)).join("") + (d.rows.length>1 ? line(d.tot, true) : "");
  return screen
    ? `<div class="tbl-wrap"><table class="tbl m-cards"><thead>${head}</thead><tbody>${body}</tbody></table></div>`
    : `<table><thead>${head}</thead><tbody>${body}</tbody></table>`;
}
Object.assign(window,{otByDayRows, otByDayTableHTML});

// ── v287: employment changes inside the report period ─────────────────────
// Each type period (Outsource / Internal) of a person whose type changed in
// the period, with the figures of the entries dated inside that part, and
// everyone whose last working day falls in it. Nothing when there is none.
function _leaveDaysOf(r){
  if(r.days !== undefined && r.days !== null && !isNaN(Number(r.days))) return Number(r.days);
  if(r.hours !== undefined && r.hours !== null && !isNaN(Number(r.hours))) return Number(r.hours) / WORK_HOURS_PER_DAY;
  return (typeof computeLeaveAmount === "function") ? (Number(computeLeaveAmount(r).days) || 0) : 0;
}
function empChangeRows(emps){
  const pf = getPeriodFrom(), pt = getPeriodTo();
  const inP = d => !!d && (!pf || d >= pf) && (!pt || d <= pt);
  const out = {parts:[], left:[]};
  let G = null;
  const grp = () => G || (G = {
    D:rowsByEmployee(apprFilter(applyReportFilters(state.daily))), O:rowsByEmployee(applyReportFilters(state.overtime)),
    T:rowsByEmployee(applyReportFilters(state.travel)), L:rowsByEmployee(applyReportFilters(state.leaves, "from"))});
  (emps || []).forEach(e => {
    const segs = empTypeSegments(e);
    if(segs.some((x, i) => i > 0 && inP(x.from))){
      const g = grp(), D = g.D[e] || [], O = g.O[e] || [], T = g.T[e] || [], L = g.L[e] || [];
      segs.forEach(x => {
        if((pt && x.from && x.from > pt) || (pf && x.to && x.to < pf)) return;      // wholly outside the period
        const inSeg = d => { const v = String(d || "").slice(0, 10); return !!v && (!x.from || v >= x.from) && (!x.to || v <= x.to); };
        const sum = (rows, f) => rows.filter(r => inSeg(r.date)).reduce((a, r) => a + (Number(r[f]) || 0), 0);
        out.parts.push({employee:e, type:x.type,
          from:(x.from && (!pf || x.from > pf)) ? x.from : pf, to:(x.to && (!pt || x.to < pt)) ? x.to : pt,
          // hours as the Staff Work Summary counts them (v342: with or without a department)
          hours:D.filter(r => inSeg(r.date)).reduce((a, r) => a + (Number(r.duration) || 0), 0),
          ot:sum(O, "hours"), tDays:sum(T, "days"), pd:sum(T, "perDiem"),
          lvDays:L.filter(r => inSeg(r.from)).reduce((a, r) => a + _leaveDaysOf(r), 0)});
      });
    }
    const l = empLeftOn(e);
    if(l && inP(l)) out.left.push({employee:e, date:l});
  });
  return out;
}
// The columns worth printing: Hours always, the others only where a part has one.
const EMP_CHG_COLS = [
  {k:"hours",  lb:"Hours",       f:v => fmtHM(v),    keep:true},
  {k:"ot",     lb:"Overtime",    f:v => fmtHM(v)},
  {k:"tDays",  lb:"Travel days", f:v => fmtDays(v)},
  {k:"pd",     lb:"Per diem",    f:v => fmtMoney(v)},
  {k:"lvDays", lb:"Leave days",  f:v => fmtDays(v)}];
function empChangeCols(d){ return EMP_CHG_COLS.filter(c => c.keep || (d.parts || []).some(x => x[c.k] > 0)); }
function empChangeSpan(x){
  return x.from && x.to ? `${fmtDate(x.from)} \u2013 ${fmtDate(x.to)}` : x.from ? `from ${fmtDate(x.from)}` : x.to ? `until ${fmtDate(x.to)}` : "";
}
function empChangeHTML(d, screen){
  if(!d || (!d.parts.length && !d.left.length)) return "";
  const R = screen ? "" : ' style="text-align:right"', cols = empChangeCols(d);
  let h = "";
  if(d.parts.length){
    const head = `<tr><th>Employee</th><th>Type</th><th>Dates</th>${cols.map(c => `<th${R}>${c.lb}</th>`).join("")}</tr>`;
    const body = d.parts.map(x => `<tr><td>${escapeHtml(x.employee)}</td><td>${EMP_TYPE_LB[x.type]}</td><td>${empChangeSpan(x)}</td>${cols.map(c => `<td${R}>${x[c.k] > 0 ? c.f(x[c.k]) : "\u2014"}</td>`).join("")}</tr>`).join("");
    h += screen ? `<div class="tbl-wrap"><table class="tbl m-cards"><thead>${head}</thead><tbody>${body}</tbody></table></div>`
                : `<table><thead>${head}</thead><tbody>${body}</tbody></table>`;
  }
  if(d.left.length) h += `<div style="margin-top:${d.parts.length ? "8px" : "0"};line-height:1.7">${d.left.map(x =>
    `\u{1F6AA} <strong>${escapeHtml(x.employee)}</strong> \u2014 last working day ${fmtDate(x.date)}`).join("<br>")}</div>`;
  return h;
}
Object.assign(window, {empChangeRows, empChangeHTML, empChangeCols, empChangeSpan});

// Format a day count cleanly: 4.2222… → "4.2", 5 → "5", 4.0 → "4"
// Two hours of leave is 2/9ths of a working day, and printing "0.2222222222"
// — or even "0.22" — tells nobody anything. A part-day is best expressed in the
// unit it was actually taken in: hours. Whole days stay whole days, a half day
// says so, and anything else is stated in hours, which is what the person
// requested and what payroll checks against.
function fmtDays(n){
  const v = Number(n) || 0;
  if(!v) return "0";
  if(Number.isInteger(v)) return String(v);
  const wh = (typeof WORK_HOURS_PER_DAY==="number" && WORK_HOURS_PER_DAY>0) ? WORK_HOURS_PER_DAY : 8;
  const whole = Math.floor(v);
  let frac    = v - whole;
  // Floating-point arithmetic leaves specks: 4.0000000001 days should read as
  // "4", not "4d 0:00". Anything under a rounded minute is noise, not leave.
  const wh0 = (typeof WORK_HOURS_PER_DAY==="number" && WORK_HOURS_PER_DAY>0) ? WORK_HOURS_PER_DAY : 8;
  if(frac * wh0 * 60 < 1) return String(whole);
  if((1-frac) * wh0 * 60 < 1) return String(whole+1);
  // A half day is a recognised unit in its own right; say it rather than
  // rendering it as a decimal.
  const isHalf = Math.abs(frac - 0.5) < 0.02;
  const hrs = Math.round(frac * wh * 100) / 100;
  const hLabel = (Math.abs(hrs - Math.round(hrs)) < 0.01)
    ? `${Math.round(hrs)}h`
    : `${(typeof fmtHM==="function") ? fmtHM(hrs) : hrs.toFixed(1)+"h"}`;
  if(whole === 0) return isHalf ? "\u00bd day" : hLabel;
  return isHalf ? `${whole}\u00bd` : `${whole}d ${hLabel}`;
}
// The same value where only a number is acceptable — a spreadsheet cell, a
// column that is summed. Rounded to two places so it stays addable.
function daysNum(n){
  const v = Number(n) || 0;
  return Math.round(v * 100) / 100;
}
Object.assign(window,{daysNum});

// Format a timestamp as a readable "last seen" date + time (e.g. "28 Jun 2026, 14:30")
function fmtLastSeen(iso){
  if(!iso) return "";
  try{
    const d = new Date(iso);
    if(isNaN(d.getTime())) return "";
    const date = d.toLocaleDateString('en-GB', {day:'2-digit', month:'short', year:'numeric'});
    const time = d.toLocaleTimeString('en-GB', {hour:'2-digit', minute:'2-digit'});
    return `${date}, ${time}`;
  }catch(e){ return ""; }
}
const projDept=(p)=>{const tp=(p||"").trim();return state.projects.find(x=>(x.name||"").trim()===tp)?.dept||"";};
const deptBadge=(d)=>{if(!d)return "";const c=d==="Enterprise"?"ent":d==="Security"?"sec":"eja";return `<span class="badge badge-${c}">${escapeHtml(d)}</span>`;};   // v347: a department's name is text, not HTML
// ═══ TEACHING EMPTY STATES (v196) ═══════════════════════════════════════
// An empty screen is the first thing a new user sees, and "No devices yet."
// tells them nothing they had not already worked out. With 37 screens and no
// tour, these blank moments are the only place the app can explain itself — so
// each one now says what the screen is FOR, why it matters, and offers the one
// action that fills it.
//
// Deliberately NOT a tour or a walkthrough: those interrupt people who already
// know the app. This teaches only at the exact moment someone is stuck, and
// disappears the instant there is data.
function emptyState(o){
  o = o || {};
  const icon  = o.icon || "\u{1F4ED}";
  const title = o.title || "Nothing here yet";
  const why   = o.why || "";
  const steps = Array.isArray(o.steps) ? o.steps : [];
  const act   = o.action;             // {label, onclick}
  const hint  = o.hint || "";
  return `<div class="empty-teach">
    <div class="et-ic">${icon}</div>
    <div class="et-title">${escapeHtml(title)}</div>
    ${why?`<div class="et-why">${escapeHtml(why)}</div>`:""}
    ${steps.length?`<ol class="et-steps">${steps.map(s=>`<li>${escapeHtml(s)}</li>`).join("")}</ol>`:""}
    ${act&&act.label?`<button class="btn btn-primary et-act" onclick="${escapeHtml(act.onclick||"")}">${escapeHtml(act.label)}</button>`:""}
    ${hint?`<div class="et-hint">${escapeHtml(hint)}</div>`:""}
  </div>`;
}
// A filter that hides everything is a different problem from having no data at
// all, and the fix is different too: widen the filter, not create a record.
// Telling someone to "add your first project" when they have fifty is the kind
// of wrong help that erodes trust in every other message the app shows.
function emptyFiltered(what, clearFn){
  return `<div class="empty-teach">
    <div class="et-ic">\u{1F50D}</div>
    <div class="et-title">No ${escapeHtml(what)} match the current filters</div>
    <div class="et-why">There is data here \u2014 the period or the filters you have set are hiding it.</div>
    ${clearFn?`<button class="btn btn-secondary et-act" onclick="${escapeHtml(clearFn)}">Clear the filters</button>`:""}
    <div class="et-hint">Check the period in the header first; it applies to most screens.</div>
  </div>`;
}
Object.assign(window,{emptyState, emptyFiltered});

const escapeHtml=(s)=>String(s||"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
// Passing a value as an ARGUMENT to an inline handler is a different problem
// from displaying it. The browser decodes HTML entities in an attribute BEFORE
// the JS parser runs, so escapeHtml's &#39; becomes a bare apostrophe again and
// terminates a single-quoted JS string: the handler dies with a SyntaxError and
// the button silently does nothing at all. JSON.stringify produces a correctly
// quoted and escaped JS literal, and escaping THAT keeps the attribute intact —
// after decoding, the parser sees exactly the original string.
//   Use as:  onclick="fn(${jsArg(name)})"   \u2014 supply no quotes of your own.
const jsArg=(v)=>escapeHtml(JSON.stringify(v===undefined?null:v));
window.jsArg = jsArg;

// ══════════════════════════════════════════════════════════════════════
//  LAZY LIBRARY LOADER (v249)
//  Excel, QR, e-mail and barcode scanning are OCCASIONAL actions, but their
//  libraries were loaded as blocking <script> tags in the document head: about
//  430 KB parsed and executed on EVERY launch, before a single pixel is drawn,
//  on a phone that may only ever open the Daily Log.
//
//  They now load on FIRST USE instead. The service worker still precaches the
//  same version-pinned URLs, so a field device that has run once online keeps
//  every export working with no signal — the bytes come from the cache, they
//  are just no longer paid for at boot.
//
//  A library that genuinely cannot be fetched says so plainly rather than
//  failing with "XLSX is not defined" somewhere deep inside an export.
// ══════════════════════════════════════════════════════════════════════
const LAZY_LIBS = {
  XLSX:    "https://cdn.jsdelivr.net/npm/xlsx-js-style@1.2.0/dist/xlsx.bundle.js",
  QRCode:  "https://cdn.jsdelivr.net/npm/qrcodejs@1.0.0/qrcode.min.js",
  emailjs: "https://cdn.jsdelivr.net/npm/@emailjs/browser@4/dist/email.min.js",
  ZXing:   "https://unpkg.com/@zxing/library@0.21.3/umd/index.min.js",
  // Site plans from AutoCAD and Revit. Vector PDF, so it redraws crisply at
  // whatever resolution we ask for \u2014 the legacy build is used because it
  // runs without a module loader, exactly like every other library here.
  pdfjsLib:"https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/legacy/build/pdf.min.js",
  // v293: the drawings' 3D view (32-dwg-threed.js). r149 is the last three.js
  // that still ships a plain script build like every library above.
  THREE:   "https://cdn.jsdelivr.net/npm/three@0.149.0/build/three.min.js",
};
const _libLoading = {};
function loadLib(name){
  if(window[name]) return Promise.resolve(window[name]);
  if(_libLoading[name]) return _libLoading[name];          // one request, however many callers
  const url = LAZY_LIBS[name];
  if(!url) return Promise.reject(new Error("Unknown library: "+name));
  _libLoading[name] = new Promise((resolve, reject)=>{
    const s = document.createElement("script");
    s.src = url; s.async = true;
    s.onload = ()=>{
      // Loading is not the same as registering: a truncated cache entry can
      // fire onload having defined nothing at all.
      if(window[name]) resolve(window[name]);
      else { delete _libLoading[name]; reject(new Error(name+" loaded but did not register")); }
    };
    s.onerror = ()=>{ delete _libLoading[name]; reject(new Error(name+" could not be loaded")); };
    document.head.appendChild(s);
  });
  return _libLoading[name];
}
// Guard for an entry point: returns TRUE when the library is ready to use.
// Never throws — the caller simply stops, having told the user why.
async function needLib(name, what){
  if(window[name]) return true;
  const label = what || name;
  let slow = null;
  try{
    // Only mention the wait if there actually is one; from cache this resolves
    // in a few milliseconds and a toast would just be noise.
    slow = setTimeout(()=>{ try{ toast("Preparing "+label+"\u2026"); }catch(e){} }, 250);
    await loadLib(name);
    clearTimeout(slow);
    return true;
  }catch(e){
    clearTimeout(slow);
    try{ toast("\u26a0 "+label+" is not available on this device yet \u2014 connect once and it is saved for good"); }catch(_){}
    return false;
  }
}
Object.assign(window,{LAZY_LIBS, loadLib, needLib});

// ═════════════════════════════════════════════════════════════════
//  v312: PARTS OF GIRÊK THAT LOAD ON FIRST USE
//  Drawings (28–43) and the export/print generators (44) are not needed to
//  draw the first screen, so the page no longer loads them at startup.
//  They load the first time they are opened, and once the app is up they
//  are fetched quietly in the background, so they are normally ready before
//  anyone taps. The service worker precaches them like every other file, so
//  a phone that has opened the app once online has them offline too.
//  An entry point listed in `entry` gets a stand-in until its part has
//  loaded; the part's own definition replaces the stand-in when it runs.
// ═════════════════════════════════════════════════════════════════
const APP_PARTS = {
  // v338: three sections no other screen draws from — Clients (and the client
  // portal), the Risk register and the Vehicle fleet — leave the startup too.
  // Their screens get a stand-in that shows "Opening…" for the moment it takes
  // to load them (normally already done in the background by then).
  clients:{lb:"Clients", last:"_clReady", entry:["editClient","clientNew"],
    render:["renderClients","renderClientPortal","renderDeviceSuggestionsAdmin"], files:["08-clients.js"]},
  risks:{lb:"Risks", last:"_rkReady", entry:[], render:["renderRisks"], files:["17-risks.js"]},
  vehicles:{lb:"Vehicles", last:"_vhReady", entry:[], render:["renderVehicleReport","renderVehicles"], files:["19-vehicles.js"]},
  drawings:{lb:"Drawings", last:"_dwNetReady", entry:["dwOpen","dwRegOpen","mrOpen","sitesMapOpen","dwTplOpen","dwBldOpen"],
    files:["28-dwg-editor.js","29-dwg-export.js","30-dwg-arch.js","31-dwg-build.js","32-dwg-threed.js","33-dwg-mep.js",
      "34-dwg-models.js","35-dwg-cad.js","36-dwg-cad-tools.js","37-dwg-3d-export.js","38-dwg-cad-objects.js",
      "39-dwg-cad-speed.js","40-dwg-dwgread.js","41-dwg-racks-elv.js","42-dwg-enclosures.js","43-dwg-poles.js",
      "45-dwg-cabling.js","46-dwg-fm200.js","47-dwg-routes.js","50-dwg-gaspipe.js","51-dwg-3dplus.js","52-dwg-calc.js","53-dwg-halls.js","54-dwg-solar.js","55-dwg-drivethru.js","56-dwg-envmon.js","57-dwg-site.js","58-dwg-design.js","59-dwg-rack3d.js","60-dwg-tools.js",
      "62-dwg-eye.js","63-dwg-onsite.js","64-dwg-whatif.js","65-dwg-replay.js","72-dwg-real.js","73-dwg-real-fx.js","74-dwg-real-dev.js","75-dwg-road.js","76-dwg-resize.js","77-dwg-bigfile.js","78-dwg-wallscan.js","79-dwg-cad-more.js","80-dwg-sheets.js","81-dwg-cad-devices.js","83-dwg-cad-floors.js","68-dwg-templates.js","69-dwg-building.js","70-dwg-stack.js","71-dwg-stack-out.js","84-dwg-outlets.js","85-dwg-traysteel.js","86-dwg-cords.js","87-dwg-sizes.js","88-dwg-onwall.js",
      "89-dwg-live.js","90-dwg-field.js","91-dwg-revs.js","92-dwg-walk.js","93-dwg-view3.js","94-dwg-show3.js","96-dwg-sim.js","97-dwg-sim-panel.js","98-dwg-sim-cctv.js",
      "99-dwg-sim-air.js","100-dwg-sim-fire.js","101-dwg-sim-ids.js","102-dwg-sim-clim.js","103-dwg-sim-bms.js","104-dwg-sim-power.js","105-dwg-sim-light.js","106-dwg-sim-solar.js","107-dwg-sim-signal.js","108-dwg-sim-nurse.js","109-dwg-sim-cars.js","110-dwg-sim-drive.js","111-dwg-sim-earth.js","112-dwg-sim-grounds.js","113-dwg-cabway.js","114-dwg-sim-zeta.js","115-dwg-me.js","116-dwg-me-walk.js","117-dwg-cars.js","118-dwg-traffic.js","119-dwg-drive.js","120-dwg-instance.js","121-dwg-frame.js","122-dwg-surface.js","123-dwg-groom.js","124-dwg-lux.js","125-dwg-light.js","126-dwg-spline.js","127-dwg-film3d.js","128-dwg-model3d.js","129-dwg-figure.js","130-dwg-me-panel.js","131-dwg-bodies.js","132-dwg-trayplace.js","133-dwg-cabwork.js","134-dwg-fireloop.js","135-dwg-syscable.js","136-dwg-solid.js","137-dwg-raised.js","138-dwg-hidden.js","139-dwg-trench.js","140-dwg-rforder.js","141-dwg-slot.js","142-dwg-rframp.js","143-dwg-dcsuite.js","144-dwg-dcplan.js","145-dwg-feeds.js","146-dwg-roomdata.js","147-dwg-modular.js","148-dwg-dcreal.js","149-dwg-facenet.js","150-dwg-facefit.js","151-dwg-facetex.js","152-dwg-figreal.js","153-dwg-facephoto.js","154-dwg-dcadd.js","155-dwg-ceilings.js","156-dwg-heights.js","157-dwg-sitegeo.js","158-dwg-sitephoto.js","159-dwg-try3d.js","160-dwg-calm3d.js","161-dwg-sitevideo.js","162-dwg-pdflines.js","163-dwg-scanlines.js","164-dwg-pdfplan.js","166-dwg-pdfpages.js"]},
  exports:{lb:"Export", last:"_xgReady", files:["44-exports-gen.js"],
    entry:["exportExcel","exportFilteredExcel","exportFilteredPDF","exportDashboardPDF","generateSystemReport",
      "generateProgressReport","generateProjectReport","generateProjectProgressReport","generatePMReport",
      "generateIncidentReport","generateFM200Test","generateFM200Refill","_generatePMManual","_generateIncManual",
      "buildHandoverBody","generateHandoverDossier"]},
  // v315: QHSE / ISO records, the evidence dashboard and the audit pack.
  qhse:{lb:"QHSE / ISO", last:"_qhReady", entry:[], files:["48-qhse.js","49-qhse-pack.js"]},
};
const _partLoading = {}, _partFileDone = {}, _partFileFailed = {};
// Ready = its last file ran AND none of its files is missing after a dropped
// connection (a later file can still run when an earlier one failed).
function partReady(name){ const P = APP_PARTS[name]; return !!P && typeof window[P.last] === "function" && !P.files.some(f => _partFileFailed[f]); }
// The page runs min/NN.js (or the readable twins while testing); a part
// loads from the same folder as 01-core.js.
function _partDir(){
  try{
    const sc = document.querySelector('script[src*="01-core.js"]'), src = sc && sc.getAttribute("src");
    if(src) return src.slice(0, src.indexOf("01-core.js"));
  }catch(e){}
  return "min/";
}
function loadPart(name){
  if(partReady(name)) return Promise.resolve(true);
  if(_partLoading[name]) return _partLoading[name];          // one load, however many callers
  const P = APP_PARTS[name];
  if(!P) return Promise.reject(new Error("Unknown part: " + name));
  const dir = _partDir();
  _partLoading[name] = new Promise((resolve, reject) => {
    // A file that already ran is never run twice: its top-level names would
    // clash. A retry after a dropped connection loads only what is missing.
    const todo = P.files.filter(f => !_partFileDone[f]);
    // Wait until EVERY file has either run or failed before reporting, so a
    // retry never starts while a later file of this attempt is still running.
    let left = todo.length, failed = false;
    const fail = msg => { delete _partLoading[name]; reject(new Error(msg)); };
    const settle = () => {
      if(--left) return;
      if(failed) return fail(P.lb + " could not be loaded");
      if(partReady(name)) resolve(true); else fail(P.lb + " loaded but did not start");
    };
    if(!left) return partReady(name) ? resolve(true) : fail(P.lb + " loaded but did not start");
    todo.forEach(f => {
      const s = document.createElement("script");
      s.src = dir + f;
      s.async = false;                                         // run in the listed order
      s.onload = () => { _partFileDone[f] = true; delete _partFileFailed[f]; settle(); };
      s.onerror = () => { failed = true; _partFileFailed[f] = true; settle(); };
      document.head.appendChild(s);
    });
  });
  return _partLoading[name];
}
// Guard for an entry point: TRUE when the part is ready. Never throws.
async function needPart(name){
  if(partReady(name)) return true;
  const P = APP_PARTS[name] || {lb:name};
  let slow = null;
  try{
    slow = setTimeout(() => { try{ toast("Preparing " + P.lb + "…"); }catch(e){} }, 250);
    await loadPart(name);
    clearTimeout(slow);
    return true;
  }catch(e){
    clearTimeout(slow);
    try{ toast("⚠ " + P.lb + " could not be loaded — check the connection and try again"); }catch(_){}
    return false;
  }
}
function _partStub(part, n){
  const stub = async function(...a){
    if(!await needPart(part)) return;
    const real = window[n];
    if(typeof real !== "function" || real === stub){ try{ toast("⚠ " + APP_PARTS[part].lb + " did not start — reload the app"); }catch(e){} return; }
    return real.apply(this, a);
  };
  stub._partStub = part;
  return stub;
}
Object.keys(APP_PARTS).forEach(part => APP_PARTS[part].entry.forEach(n => { if(typeof window[n] !== "function") window[n] = _partStub(part, n); }));
// v338: a screen drawn by a part that has not loaded yet. The stand-in returns
// a short "Opening…" card at once (a list that sits inside another screen gets
// nothing), starts the load, and draws the screen again when it is in.
const _PART_QUIET = {renderDeviceSuggestionsAdmin:1};
function _partRenderStub(part, n){
  const stub = function(){
    needPart(part).then(ok => { if(ok && window[n] !== stub){ try{ render(); }catch(e){} } });
    if(_PART_QUIET[n]) return "";
    return `<div class="card part-wait" style="text-align:center;padding:26px 14px;color:var(--muted)">
      <div class="skel skel-bar" style="margin:0 auto 12px;max-width:220px"></div>Opening ${escapeHtml(APP_PARTS[part].lb)}\u2026</div>`;
  };
  stub._partStub = part;
  return stub;
}
Object.keys(APP_PARTS).forEach(part => (APP_PARTS[part].render || []).forEach(n => { if(typeof window[n] !== "function") window[n] = _partRenderStub(part, n); }));
// Once the app is on screen and the phone is idle, the parts this person can
// use are fetched and started in the background.
let _partsPrefetched = false;
function prefetchParts(){
  if(_partsPrefetched) return;
  _partsPrefetched = true;
  const go = () => {
    const want = ["clients", "risks", "vehicles"];     // v338: small, so everyone gets them
    try{ if(typeof dwCanView === "function" && dwCanView()) want.push("drawings"); }catch(e){}
    want.push("exports");
    try{ if(qhseTabOK()) want.push("qhse"); }catch(e){}   // v315
    want.reduce((p, n) => p.then(() => loadPart(n).catch(() => { _partsPrefetched = false; })), Promise.resolve());
  };
  setTimeout(() => { if(window.requestIdleCallback) requestIdleCallback(go, {timeout:4000}); else go(); }, 2500);
}
Object.assign(window,{APP_PARTS, partReady, loadPart, needPart, prefetchParts});

// v324: one save at a time per form. On a slow site connection a second tap on
// Save, while the first is still writing, wrote the same record twice. Each
// form's save buttons share one key; a second tap does nothing until the
// first save finishes (or after 60 s, so a stuck save never locks the form).
const _saveLocks = {};
function oneSaveWrap(names, key){
  (names || []).forEach(n => {
    const f = window[n];
    if(typeof f !== "function" || f._oneSave) return;
    const k = key || n;
    const w = function(...a){
      const t = _saveLocks[k];
      if(t && Date.now() - t < 60000) return Promise.resolve();
      _saveLocks[k] = Date.now();
      let r;
      try { r = f.apply(this, a); } catch(e){ delete _saveLocks[k]; throw e; }
      return Promise.resolve(r).finally(() => { delete _saveLocks[k]; });
    };
    w._oneSave = true; w._orig = f;
    window[n] = w;
  });
}
window.oneSaveWrap = oneSaveWrap; window.bulkMust = bulkMust;

// ═══════════════════════════════════════════════════════════════════════
//  IMAGE COMPRESSION HELPER
//  Compresses an image File to a base64 string for Firestore storage.
//  Settings: max 1024px width, 60% JPEG quality → typically ~50-150 KB
// ═══════════════════════════════════════════════════════════════════════
function compressImage(file, maxWidth = 1024, quality = 0.6){
  return new Promise((resolve, reject) => {
    if(!file || !file.type.startsWith('image/')){
      return reject(new Error('Not an image'));
    }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Read failed'));
    reader.onload = (e) => {
      const img = new Image();
      img.onerror = () => reject(new Error('Image load failed'));
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let w = img.width, h = img.height;
        if(w > maxWidth){
          h = Math.round(h * (maxWidth / w));
          w = maxWidth;
        }
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        // White background (handles transparent PNGs)
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        const base64 = canvas.toDataURL('image/jpeg', quality);
        resolve(base64);
      };
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  });
}

// Approximate KB size of a base64 string
function base64SizeKB(b64){
  if(!b64) return 0;
  const len = b64.length - (b64.indexOf(',') + 1);
  return Math.round(len * 3 / 4 / 1024);
}

let toastTimer;

// ── Crisp SVG icon set (currentColor) — replaces emoji in header & main nav ──
const _svg=(p)=>`<svg class="nvic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
// ── Girêk icon set v3 — SOLID fills only (no <defs>, no url(#id) references).
// Why: gradients defined with an id broke when the same icon was rendered in two
// places (top group bar + bottom nav). The duplicate/unresolved reference left the
// plate unpainted, so only the white glyph showed. Solid colors cannot fail; a
// translucent gloss shape keeps the same dimensional feel.
// ── Girêk icon set v4 — PREMIUM GLOSS (safe gradients) ──
// v81 lesson: a gradient defined once broke when its <defs> lived inside the
// hidden top bar (display:none defs don't render → url(#id) painted nothing).
// ── Girêk nav icon suite v5 — premium unified LINE icons ──────────────────
// One geometric language across the whole app (à la Monday / Linear / Notion):
// 24-grid, single stroke weight, rounded caps, currentColor. Inactive tabs sit
// quiet in muted blue-grey; the active tab turns gold and picks up the existing
// CSS glow — no gradients, no <defs>, nothing to collide between instances.
const _NGLY={
  Dashboard:'<rect x="3.5" y="3.5" width="7" height="7" rx="2"/><rect x="13.5" y="3.5" width="7" height="7" rx="2"/><rect x="3.5" y="13.5" width="7" height="7" rx="2"/><rect x="13.5" y="13.5" width="7" height="7" rx="2"/>',
  Logs:'<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8l-5-5z"/><path d="M14 3v5h5"/><path d="M9 13h6"/><path d="M9 17h4"/>',
  Reports:'<path d="M3.5 3.5v15a2 2 0 0 0 2 2h15"/><path d="M7.5 14.5l4-4 3 3 5.5-5.5"/><path d="M16.5 8H20v3.5"/>',
  Database:'<ellipse cx="12" cy="5.5" rx="8" ry="2.8"/><path d="M4 5.5V12c0 1.55 3.58 2.8 8 2.8s8-1.25 8-2.8V5.5"/><path d="M4 12v6.5c0 1.55 3.58 2.8 8 2.8s8-1.25 8-2.8V12"/>',
  Clients:'<circle cx="9" cy="8" r="3.3"/><path d="M3.5 20c.4-3 2.6-5 5.5-5s5.1 2 5.5 5"/><path d="M15.5 5.4a3.3 3.3 0 0 1 0 5.9"/><path d="M17.8 15.4c1.7.9 2.6 2.5 2.7 4.6"/>',
  Settings:'<path d="M4 6h6"/><path d="M14.2 6H20"/><circle cx="12" cy="6" r="2.2"/><path d="M4 12h2"/><path d="M10.2 12H20"/><circle cx="8" cy="12" r="2.2"/><path d="M4 18h8"/><path d="M16.2 18H20"/><circle cx="14" cy="18" r="2.2"/>',
  Help:'<circle cx="12" cy="12" r="8.6"/><path d="M9.4 9.4a2.7 2.7 0 0 1 5.2.9c0 1.8-2.6 2.1-2.6 3.6"/><path d="M12 17.2v.01"/>',
};
// getters (kept): _svg is hoist-safe here and this stays drop-in compatible
const NAV_ICONS={
  get Dashboard(){ return _svg(_NGLY.Dashboard); },
  get Logs(){      return _svg(_NGLY.Logs); },
  get Reports(){   return _svg(_NGLY.Reports); },
  get Database(){  return _svg(_NGLY.Database); },
  get Clients(){   return _svg(_NGLY.Clients); },
  get Settings(){  return _svg(_NGLY.Settings); },
  get Help(){      return _svg(_NGLY.Help); },
};
// ── ICN: unified inline action icons (SVG, currentColor — identical on every OS) ──
const _icn=(p)=>`<svg class="icn" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="${p}"/></svg>`;
const ICN={
  edit:_icn("M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04a1 1 0 0 0 0-1.41l-2.34-2.34a1 1 0 0 0-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z"),
  del:_icn("M9 3h6l1 2h5v2H3V5h5l1-2zm-3 6h12l-1 12H7L6 9zm4 2v8h1.6v-8H10zm3.4 0v8H15v-8h-1.6z"),
  check:_icn("M9 16.2 4.8 12l-1.4 1.4L9 19 21 7l-1.4-1.4z"),
  pause:_icn("M6 5h4v14H6zM14 5h4v14h-4z"),
  play:_icn("M8 5v14l11-7z"),
  hist:_icn("M13 3a9 9 0 1 0 8.95 10h-2.02A7 7 0 1 1 13 5v3l4.5-4L13 0v3zm-1 5v5.2l4.3 2.5.8-1.3-3.5-2.1V8H12z"),
  pin:_icn("M12 2a7 7 0 0 0-7 7c0 5.25 7 13 7 13s7-7.75 7-13a7 7 0 0 0-7-7zm0 9.5A2.5 2.5 0 1 1 14.5 9 2.5 2.5 0 0 1 12 11.5z"),
  x:_icn("M18.3 5.71 12 12.01l-6.29-6.3-1.42 1.42 6.3 6.29-6.3 6.29 1.42 1.42 6.29-6.3 6.29 6.3 1.42-1.42-6.3-6.29 6.3-6.29z"),
  clock:_icn("M12 2a10 10 0 1 0 10 10A10 10 0 0 0 12 2zm1 5h-2v6l5 3 1-1.72-4-2.3z"),
};
window.ICN=ICN;

const ICON_BELL=_svg('<path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/>');
const ICON_SUN=_svg('<circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/>');
const ICON_MOON=_svg('<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>');
// Compact period label for the header pill ("25 Jun 2026 -> 24 Jul 2026" -> "25 Jun – 24 Jul")
function shortPeriod(){
  const p = getPeriod();
  return p.replace(/\s*(\d{4})/g,'').replace(/\s*(→|->)\s*/,' – ').trim() || p;
}
// Skeleton page shown until the first data sync completes
function skeletonHTML(){
  const bar=(w)=>`<div class="skl-bar" style="width:${w}"></div>`;
  const card=`<div class="card skl-card">${bar('40%')}${bar('92%')}${bar('86%')}${bar('64%')}</div>`;
  return card+card+card;
}
// Fixed bottom navigation (mobile) — mirrors the main groups
function renderBottomNav(){
  try{
    const all=(getVisibleGroups()||[]);
    let el=document.getElementById('bottomNav');
    if(!all.length || !state.user){ if(el) el.style.display='none'; document.body.classList.remove('has-bnav'); return; }
    if(!el){ el=document.createElement('div'); el.id='bottomNav'; document.body.appendChild(el); }
    el.style.display='';
    document.body.classList.add('has-bnav');
    // v284: the sticky Save bar sits just above this bar, whatever its height
    // (it is shorter in landscape and on small phones).
    requestAnimationFrame(()=>{ try{ document.body.style.setProperty("--bnav-h", (el.offsetHeight||0)+"px"); }catch(e){} });
    // v339: and keep it current when the bar changes size without a repaint
    // (turning the phone, text size, the keyboard hiding the bar): the + button,
    // the Update bar, the More sheet and the page padding all measure from it.
    if(!el._bnavRO && typeof ResizeObserver==="function"){
      try{ el._bnavRO = new ResizeObserver(()=>{ try{ document.body.style.setProperty("--bnav-h", (el.offsetHeight||0)+"px"); }catch(e){} }); el._bnavRO.observe(el); }catch(e){}
    }
    const cur=groupOfTab(state.tab);
    // v343: the four places the person chose (67-home.js); by default the first four sections
    const _P=(typeof navPick==="function")?navPick(all):{main:all.slice(0,4).map(g=>({k:"g:"+g.id, lb:g.label, g:g.id, sec:true, svg:NAV_ICONS[g.id]||""})), rest:all.slice(4)};
    const main=_P.main, rest=_P.rest;
    const _on=(typeof navOn==="function")?navOn(main):"g:"+cur;
    const moreOn = !main.some(x=>x.k===_on);
    el.innerHTML = main.map(x=>`<button class="bnav-it ${x.k===_on?'on':''}" data-nav="${x.k}" onclick="${x.sec?`switchGroup('${x.g}')`:`navGo('${x.k}')`}">${x.svg}<span>${x.lb}</span></button>`).join('')
      + (rest.length?`<button class="bnav-it ${moreOn?'on':''}" id="bnavMore" aria-haspopup="true" aria-expanded="false" aria-controls="moreSheet" onclick="toggleMoreSheet()">${_svg('<circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/>')}<span>More</span></button>`:'');
    // "More" sheet (hidden until toggled)
    let sh=document.getElementById('moreSheet');
    if(!sh){ sh=document.createElement('div'); sh.id='moreSheet'; document.body.appendChild(sh); }
    sh.innerHTML = rest.map(g=>`<button class="msheet-it ${g.id===cur?'on':''}" onclick="switchGroup('${g.id}');toggleMoreSheet(false)">${NAV_ICONS[g.id]||''}<span>${g.label}</span></button>`).join('')
      + (typeof navEdit==="function" ? `<div class="ms-foot"><button type="button" onclick="toggleMoreSheet(false);navEdit()">Choose this bar</button><button type="button" onclick="toggleMoreSheet(false);newsOpen()">What's new</button></div>` : "");   // v343
    if(!moreOnKeepOpen()) sh.classList.remove('open');

    // ── Floating Action Button: the day's most common actions, one thumb away ──
    // v282: this read visibleTabs(), which does not exist \u2014 so the list was
    // always empty and the button never appeared. getTabs() is the role's list.
    const tabsFlat=(typeof getTabs==="function"?getTabs():[])||[];
    const acts=[["Daily Log","🔧","Work Entry"],["Overtime","⏰","Overtime"],["Travel","✈️","Travel"],["Leaves","🌴","Leave"]]
      .filter(a=>tabsFlat.includes(a[0]));
    // v301: a new drawing, one tap from anywhere, for whoever may draw
    if(tabsFlat.includes("Drawings") && typeof dwCanEdit==="function" && dwCanEdit()) acts.push(["Drawings","📐","New drawing","new"]);
    let fab=document.getElementById('fab'), fsh=document.getElementById('fabSheet');
    if(!acts.length){ if(fab)fab.remove(); if(fsh)fsh.remove(); }
    else{
      if(!fab){ fab=document.createElement('button'); fab.id='fab'; fab.setAttribute('aria-label','Quick add'); document.body.appendChild(fab); }
      if(!fsh){ fsh=document.createElement('div'); fsh.id='fabSheet'; document.body.appendChild(fsh); }
      fab.innerHTML='<svg viewBox="0 0 24 24" width="26" height="26" fill="currentColor" aria-hidden="true"><path d="M11 5h2v14h-2z"/><path d="M5 11h14v2H5z"/></svg>';   // v339: ink follows the accent (--brand-acc-on)
      fab.onclick=()=>document.body.classList.toggle('fab-open');
      fsh.innerHTML='<div class="fsh-t">Quick add</div>'+acts.map(a=>
        `<button class="fsh-it" onclick="_fabGo('${a[0]}'${a[3]?`,'${a[3]}'`:''})"><span class="fsh-ic">${a[1]}</span><span>${a[2]}</span></button>`).join('');
    }
  }catch(e){}
}
// v282: the quick-add sheet closes on a tap anywhere else, or Escape.
if(!window._fabWired){
  window._fabWired = true;
  document.addEventListener("pointerdown", e => {
    if(!document.body.classList.contains("fab-open")) return;
    const t = e.target;
    if(t && t.closest && (t.closest("#fab") || t.closest("#fabSheet"))) return;
    document.body.classList.remove("fab-open");
  }, true);
  document.addEventListener("keydown", e => { if(e.key === "Escape") document.body.classList.remove("fab-open"); });
}
// v382: a long press with a finger or a pen never raises the browser's own menu (Back, Reload, Download, Print, Translate…).
// The style sheet had said so since v214, and phones kept to it; on tablets Chrome opens the menu of its computer version
// all the same. What stays: the menu of a field one types in (paste), and of the very words that may be copied, where the
// finger is on them and not beside them. Links, pictures and drawings have a menu of their own in the browser: none of it
// either. The right button of a mouse works as it always did, and so does the menu key of a keyboard.
const _MENU_FIELD = 'textarea, [contenteditable=""], [contenteditable="true"], input:not([type]), input[type=text], input[type=search], input[type=tel], input[type=url], input[type=email], input[type=number], input[type=password]';
function menuOnText(doc, x, y){      // is there a letter under the finger?
  try{ let n = null, o = 0; if(doc.caretPositionFromPoint){ const c = doc.caretPositionFromPoint(x, y); if(c){ n = c.offsetNode; o = c.offset; } } else if(doc.caretRangeFromPoint){ const c = doc.caretRangeFromPoint(x, y); if(c){ n = c.startContainer; o = c.startOffset; } } if(!n || n.nodeType !== 3 || !String(n.data).trim()) return false; const r = doc.createRange(); r.setStart(n, Math.max(0, o - 1)); r.setEnd(n, Math.min(n.data.length, o + 1)); return [...r.getClientRects()].some(b => x > b.left - 14 && x < b.right + 14 && y > b.top - 8 && y < b.bottom + 8); }catch(e){ return false; }
}
function menuStays(t, x, y){
  if(t && t.nodeType === 3) t = t.parentElement; if(!t || !t.closest) return false; if(t.closest(_MENU_FIELD)) return true; if(t.closest("a[href], img, picture, video, canvas, svg, button, label, select, summary")) return false;
  const doc = t.ownerDocument, v = doc.defaultView, sel = v && v.getSelection && v.getSelection(); if(sel && !sel.isCollapsed && sel.containsNode && sel.containsNode(t, true)) return true;      // words already marked: their menu copies them
  const q = v && v.getComputedStyle ? v.getComputedStyle(t) : null, us = q ? q.userSelect || q.webkitUserSelect || "" : ""; return us !== "none" && menuOnText(doc, x, y);
}
function menuGuard(doc){
  if(!doc || doc._menuGuard) return; doc._menuGuard = true; let how = "", at = 0; const note = e => { how = e.pointerType || (e.type === "touchstart" ? "touch" : ""); at = Date.now(); }; doc.addEventListener("pointerdown", note, {capture:true, passive:true}); doc.addEventListener("touchstart", note, {capture:true, passive:true});
  doc.addEventListener("contextmenu", e => { const k = e.pointerType || (e.sourceCapabilities && e.sourceCapabilities.firesTouchEvents ? "touch" : "") || (Date.now() - at < 4000 ? how : ""); if((k === "touch" || k === "pen") && !menuStays(e.target, e.clientX, e.clientY)) e.preventDefault(); }, true);
  // nor does a long press lift a link or a picture off the page to drag it
  doc.addEventListener("dragstart", e => { const t = e.target; if((how === "touch" || how === "pen") && t && t.closest && t.closest("a[href], img") && !t.closest('[draggable="true"]')) e.preventDefault(); }, true);
}
Object.assign(window, {menuGuard, menuStays, menuOnText}); menuGuard(document);
// v282: on a phone a wide table reads as cards \u2014 each row a card, each cell
// labelled with its column's name. The names are copied from the header once
// per paint; CSS does the rest, at 600px and below only. A row that spans the
// table (an empty state, a group line) keeps no labels.
// v284 — while the on-screen keyboard is up the sticky Save bar goes back into
// the page flow, so it can never sit on top of the field being typed in (some
// Android home-screen installs shrink the page for the keyboard).
// v326 — William's phone showed the bar still pinned over Notes with the
// keyboard up. Focus alone is no longer trusted: the keyboard is also read
// from the visual viewport (the part of the page the keyboard leaves free), and
// the state is checked again after every repaint. Three classes on <body>:
//   kb-open  a text field has focus OR the keyboard is up: the bar sits in the
//            page, the quick-add button steps aside
//   kb-up    the keyboard is measured up: the bottom navigation steps aside too
//   sb-away  the user is scrolling down a long form: the pinned bar slides
//            out of sight until they scroll back up or reach the end of the form
// Date, time and select fields open a picker, not the keyboard, so they no
// longer unpin the bar.
const _SB_TEXT = 'input:not([type=checkbox]):not([type=radio]):not([type=button]):not([type=submit]):not([type=reset]):not([type=file]):not([type=range]):not([type=color]):not([type=date]):not([type=time]):not([type=datetime-local]):not([type=month]):not([type=week]):not([type=hidden]), textarea, [contenteditable="true"], [contenteditable=""]';
function _sbIsText(el){ try{ return !!(el && el.matches && el.matches(_SB_TEXT) && !el.disabled && !el.readOnly); }catch(e){ return false; } }
let _kbBase = 0, _kbW = 0;
function _kbMeasure(){
  const vv = window.visualViewport;
  const h = vv ? vv.height * (vv.scale || 1) : window.innerHeight;
  const w = window.innerWidth;
  // a new width is a rotation or a window resize: start the baseline again
  if(w !== _kbW){ _kbW = w; _kbBase = 0; }
  if(!_sbIsText(document.activeElement)) _kbBase = Math.max(_kbBase, h, window.innerHeight);
  else if(!_kbBase) _kbBase = Math.max(h, window.innerHeight);
  const lost = _kbBase - Math.min(h, window.innerHeight);
  return lost > 140;                       // a phone keyboard takes 200-350 px
}
function _kbSync(){
  try{
    const b = document.body; if(!b) return;
    const up = _kbMeasure();
    const typing = _sbIsText(document.activeElement);
    b.classList.toggle("kb-up", up);
    b.classList.toggle("kb-open", up || typing);
    if(up || typing) b.classList.remove("sb-away");
  }catch(e){}
}
// The pinned bar is "stuck" while the end of its form is still below the
// bottom of the screen; at the end of the form it sits in its own place.
function _sbBar(){ try{ return document.querySelector("#content .form-savebar"); }catch(e){ return null; } }
function _sbNavH(){ try{ const n = document.getElementById("bottomNav"); return (n && n.offsetParent !== null) ? n.getBoundingClientRect().height : 0; }catch(e){ return 0; } }
function _sbStuck(){
  try{
    const bar = _sbBar(); if(!bar) return false;
    const pos = getComputedStyle(bar).position; if(pos !== "sticky") return false;
    const card = bar.closest(".card") || bar.parentElement; if(!card) return false;
    return card.getBoundingClientRect().bottom > window.innerHeight - _sbNavH() + 2;
  }catch(e){ return false; }
}
function _sbAway(on){ try{ document.body.classList.toggle("sb-away", !!on); }catch(e){} }
// Scroll a field (or the photo box) up so the pinned bar, the bottom
// navigation and the keyboard leave it fully in view.
function sbReveal(el){
  try{
    if(!el || !el.getBoundingClientRect || !document.body.classList.contains("has-bnav")) return;
    const vv = window.visualViewport;
    let bottom = vv ? vv.offsetTop + vv.height : window.innerHeight;
    const bar = _sbBar();
    if(bar && !document.body.classList.contains("sb-away") && getComputedStyle(bar).position === "sticky"){
      const card = bar.closest(".card");
      if(!card || card.contains(el)){
        const br = bar.getBoundingClientRect();
        if(br.height && br.top < bottom && !(el === bar || bar.contains(el))) bottom = br.top;
      }
    }
    const nav = document.getElementById("bottomNav");
    if(nav && nav.offsetParent !== null){ const nr = nav.getBoundingClientRect(); if(nr.height && nr.top < bottom) bottom = nr.top; }
    const r = el.getBoundingClientRect();
    const need = r.bottom + 10 - bottom;
    if(need <= 0) return;
    const hdr = document.querySelector(".app-header");
    const top = (hdr ? Math.max(0, hdr.getBoundingClientRect().bottom) : 0) + 8;
    const dy = Math.min(need, Math.max(0, r.top - top));
    if(dy > 0){ window._sbQuiet = (performance.now ? performance.now() : Date.now()) + 350; window.scrollBy(0, dy); }
  }catch(e){}
}
function _sbAfterRender(){
  try{
    window._sbQuiet = (performance.now ? performance.now() : Date.now()) + 350;
    _kbSync();
    if(!_sbStuck()) _sbAway(false);
    const a = document.activeElement;
    if(_sbIsText(a)) sbReveal(a);
  }catch(e){}
}
if(!window._kbWired){
  window._kbWired = true;
  const now = () => (performance.now ? performance.now() : Date.now());
  document.addEventListener("focusin", (e)=>{
    _kbSync();
    const t = e.target;
    if(_sbIsText(t)){
      // once now, and again when the keyboard has finished opening
      requestAnimationFrame(()=>sbReveal(t));
      setTimeout(()=>{ _kbSync(); if(document.activeElement === t) sbReveal(t); }, 350);
    }
  });
  document.addEventListener("focusout", ()=>{ setTimeout(_kbSync, 80); });
  const vv = window.visualViewport;
  const onVV = ()=>{ _kbSync(); const a = document.activeElement; if(_sbIsText(a)) sbReveal(a); };
  if(vv){ vv.addEventListener("resize", onVV); }
  window.addEventListener("resize", onVV);
  // Scrolling down a long form slides the pinned bar away, so it never sits
  // over the field you are reading or filling; scrolling up brings it back.
  let lastY = window.scrollY || 0, acc = 0;
  window.addEventListener("scroll", ()=>{
    const y = window.scrollY || 0, dy = y - lastY; lastY = y;
    const b = document.body;
    if(!b || !b.classList.contains("has-savebar") || b.classList.contains("kb-open")){ acc = 0; return; }
    if(!_sbStuck()){ acc = 0; _sbAway(false); return; }
    if(now() < (window._sbQuiet || 0)) return;          // the app moved the page, not the user
    if(dy > 0){ acc = Math.max(0, acc) + dy; if(acc > 24) _sbAway(true); }
    else if(dy < 0){ acc = Math.min(0, acc) + dy; if(acc < -24) _sbAway(false); }
  }, {passive:true});
}
function mCardsLabel(root){
  try{
    (root || document).querySelectorAll("table.m-cards").forEach(t => {
      const hr = t.tHead && t.tHead.rows[0];
      if(!hr) return;
      const heads = [...hr.cells].map(th => (th.textContent || "").replace(/\s+/g, " ").trim());
      [...t.tBodies].forEach(tb => [...tb.rows].forEach(tr => {
        const cells = [...tr.cells];
        if(cells.length !== heads.length) return;
        cells.forEach((td, i) => td.setAttribute("data-label", heads[i]));
      }));
    });
  }catch(e){}
}
window.mCardsLabel = mCardsLabel;
// v282: rows grouped by employee in one pass, order kept. Reports used to run
// the full filter once per person and per section.
function rowsByEmployee(rows){
  const m = Object.create(null);
  (rows || []).forEach(r => { const k = r.employee || ""; (m[k] || (m[k] = [])).push(r); });
  return m;
}
// v282: a long list paints 50 rows, then "Show 50 more". Totals, filters and
// exports still use every row; only the drawing is shortened.
window._listCap = window._listCap || {};
function listCapped(key, rows, step){
  const n = Math.max(step || 50, window._listCap[key] || 0);
  return (rows || []).length > n ? rows.slice(0, n) : (rows || []);
}
function listMoreBtn(key, total, step){
  const s = step || 50, shown = Math.min(total, Math.max(s, window._listCap[key] || 0));
  if(total <= shown) return "";
  return `<div style="text-align:center;margin-top:10px"><button class="btn btn-ghost" style="background:var(--tE3F2FD,#E3F2FD);border:1px solid var(--t90CAF9,#90CAF9);color:var(--s1565C0,#1565C0);font-weight:700" onclick="listMore(${jsArg(key)},${s})">\u25BC Show ${Math.min(s, total - shown)} more <span style="font-weight:500;opacity:.75">(${shown} of ${total})</span></button></div>`;
}
window.listMore = function(key, step){
  const s = step || 50;
  window._listCap[key] = Math.max(s, window._listCap[key] || 0) + s;
  render();
};
Object.assign(window, {rowsByEmployee, listCapped, listMoreBtn});
window._fabGo=function(tab, act){
  document.body.classList.remove('fab-open');
  switchTab(tab);
  window.scrollTo({top:0,behavior:'smooth'});
  if(act==="new" && tab==="Drawings") setTimeout(()=>{ if(typeof dwNewOpen==="function") dwNewOpen(); }, 60);
};
function moreOnKeepOpen(){ return false; }
window.toggleMoreSheet=function(force){
  const sh=document.getElementById('moreSheet'); if(!sh) return;
  const open = force!==undefined ? force : !sh.classList.contains('open');
  sh.classList.toggle('open', open);
  // v339: a scrim behind the sheet closes it with a tap anywhere else, and
  // Escape closes it; the More button says whether it is open.
  try{
    let sc=document.getElementById('moreScrim');
    if(!sc){ sc=document.createElement('div'); sc.id='moreScrim'; sc.setAttribute('aria-hidden','true'); sc.onclick=()=>window.toggleMoreSheet(false); document.body.appendChild(sc); }
    const mb=document.getElementById('bnavMore'); if(mb) mb.setAttribute('aria-expanded', open?'true':'false');
    if(open && !window._moreEscWired){
      window._moreEscWired=true;
      document.addEventListener('keydown', e=>{ if(e.key==="Escape"){ const s2=document.getElementById('moreSheet'); if(s2 && s2.classList.contains('open')) window.toggleMoreSheet(false); } });
    }
  }catch(e){}
};

function _justFailed(ms){ return Date.now() - (window._saveFailAt || 0) < ms; }
function toast(msg, ms){
  const t=$("toast");
  if(!t)return;
  const s=String(msg||"");
  const type=/error|failed|denied|✗/i.test(s)?"err":(/⚠|required|invalid|already|only|missing/i.test(s)?"warn":(/✓|saved|added|updated|sent|ready|deleted|downloaded/i.test(s)?"ok":"info"));
  // v342: a save that was just refused has said so; the "Saved ✓" of a screen
  // that did not look at the answer must not cover it a moment later.
  if(type==="ok" && _justFailed(1200)) return;
  t.setAttribute("data-type",type);
  if(type==="ok"){ try{ navigator.vibrate && navigator.vibrate(14); }catch(e){} }
  t.textContent=s;t.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer=setTimeout(()=>t.classList.remove("show"),Number(ms)>0?Math.min(10000,Number(ms)):2800);
}

// Role helpers — 6-role system v3.0
// Default: if role is unset/invalid, treat as EMPLOYEE (most restrictive).
function getUserRole(){
  const r = (state.profile?.role || "").toString().toLowerCase().trim();
  if(r === "admin" || r === "owner")  return "admin";   // Owner = full Admin
  if(r === "support")                  return "support"; // Full access except Users
  if(r === "hr" || r === "manager")   return "hr";
  if(r === "it")                       return "it";      // Dashboard + WorkInstructions only
  if(r === "client")                   return "client";  // Client portal: own projects only
  return "employee"; // safe default — most restrictive
}
function isClient(){ return getUserRole() === "client"; }

// Can the current user SEE the "Send Email" button?
// Requires the email service to be enabled AND role permission.
function emailGetSettings(){
  return state.emailSettings || {
    enabled: false, serviceId:"", templateId:"", publicKey:"",
    enabledFields: ["employee","date","time","project","location","duration","resolutionText"],
    allowedRoles: ["admin"], triggers: ["daily","clientRequests"],
    subject: "New Task — EJAF Operations",
    autoSend: true,            // master: send automatically on new task
    requestRecipients: [],     // dedicated emails for client-request alerts
    includeEmployees: false,   // also send to all users with employee role
    includeClients: false,     // also send to all client users
  };
}

// Resolve the full recipient list: manual contacts + (optionally) all employees + all clients.
// Returns array of {name, email}, de-duplicated by email.
function resolveEmailRecipients(){
  const s = emailGetSettings();
  const out = [];
  const seen = new Set();
  const add = (name, email) => {
    if(!email || !email.includes("@")) return;
    const key = email.toLowerCase().trim();
    if(seen.has(key)) return;
    seen.add(key);
    out.push({name: name||email, email: email.trim()});
  };
  // 1. Manual recipients
  (state.emailContacts||[]).forEach(c => add(c.name, c.email));
  // 2. All employee-role users (if enabled)
  if(s.includeEmployees){
    (state.users||[]).forEach(u => {
      const role = (u.role||"").toLowerCase();
      if(!empOnRoll(u.employeeName||u.name)) return;        // v347: nor is the company's work mailed to someone who has left
      if(role==="employee" || role==="hr" || role==="manager" || role==="support" || role==="it") add(u.name, u.email);   // v347: a manager has the HR role and got no e-mail
    });
  }
  // 3. All client users (if enabled)
  if(s.includeClients){
    (state.users||[]).forEach(u => {
      if((u.role||"").toLowerCase()==="client") add(u.name, u.email);
    });
  }
  return out;
}

function canUseEmail(){
  const s = emailGetSettings();
  if(!s.enabled) return false;  // master switch off
  if(isAdmin()) return true;
  return (s.allowedRoles||["admin"]).includes(getUserRole());
}

// Can the current user SEE the "Share to WhatsApp" button?
// Admin always can; other roles depend on waSettings.allowedRoles.
function canUseWhatsApp(){
  if(isAdmin()) return true;
  const allowed = (state.waSettings?.allowedRoles) || ["admin"];
  return allowed.includes(getUserRole());
}
// Get the client record linked to the logged-in user
// Human label for a client's linked login: email → user name → "linked"
function linkedClientLabel(c){
  if(c.linkedUserEmail) return c.linkedUserEmail;
  if(c.linkedUserUid){
    const u=(state.users||[]).find(x=>x.id===c.linkedUserUid);
    return (u&&(u.name||u.email))||"linked";
  }
  return "";
}
function getMyClientRecord(){
  if(!isClient()) return null;
  // v342: an empty e-mail is no match. An account whose profile carries none was
  // given the first client that has no sign-in linked, and saw that company's work.
  const em = (state.profile?.email||"").toLowerCase(), uid = state.profile?.uid || "";
  return (state.clients||[]).find(c => 
    (em && (c.linkedUserEmail||"").toLowerCase() === em) ||
    (uid && c.linkedUserUid === uid)
  ) || null;
}
// Projects visible to the current client
function getMyClientProjects(){
  const c = getMyClientRecord();
  return c ? (c.projects||[]) : [];
}
function isAdmin()   { return getUserRole() === "admin"; }
function isSupport() { return getUserRole() === "support"; }
function isHR()      { const r=getUserRole(); return r==="admin"||r==="hr"||r==="support"; }
function isIT()      { return getUserRole() === "it"; }
function isEmployee(){ return getUserRole() === "employee"; }
// Compound permission checks
function canManageData()  { return isAdmin() || isSupport() || getUserRole()==="hr"; }
// Capability grants (stored on the user doc; admin toggles them in Settings → Permissions)
function hasCap(cap){ if(isAdmin()) return true; return !!(state.profile && state.profile[cap]); }
window.hasCap=hasCap;
function canSeeReports()  { return isAdmin() || isSupport() || getUserRole()==="hr" || !!(state.profile&&state.profile.canViewReports); }
// Operational attention signals \u2014 critical incidents, maintenance due, stalled
// work \u2014 are a supervisor's concern. An ordinary field employee should see
// their own day, not the whole operation's problems. Admins and the ops roles
// always see them; a plain employee sees them only if their admin ticks the box
// in Users. Anyone who is not an employee is unaffected.
function canSeeOpsAlerts(){
  if(isAdmin() || isSupport() || getUserRole()==="hr") return true;
  if(getUserRole()==="employee") return !!(state.profile && state.profile.canOpsAlerts);
  return true;
}
Object.assign(window,{canSeeOpsAlerts});
function canManageUsers() { return isAdmin(); } // Owner maps to admin, so covered
function canAddWorkInstructions()  { return isAdmin() || isIT(); }
function canEditWorkInstructions() { return isAdmin(); }

// Filter rows by role
function visibleRows(rows){
  if(isHR()) return rows;
  if(isClient()){
    const myProjects = getMyClientProjects();
    return rows.filter(r=>myProjects.includes(r.project));
  }
  const me = String((state.profile && state.profile.employeeName) || "").trim();   // v347: a space after the name in Users hid every entry of that person from them
  return rows.filter(r=>String(r.employee||"").trim()===me);
}

// Get list of employees (from users + defaults)
// Only includes users explicitly marked as tracked employees (isTrackedEmployee=true)
// or users whose role is "employee" (default behavior for backward compatibility)
// ── memoised: rebuilt only when the arrays it reads are REPLACED ──
// This runs from visibleEmployees(), enterableEmployees() and the filter bar,
// several times per paint, and each run is two filters, two maps and a Set
// merge over every user and nametag. The inputs only ever change when a
// Firestore snapshot assigns a new array, so identity is a complete and
// self-maintaining invalidation test.
let _empCache = null, _empCacheU = null, _empCacheN = null, _empCacheR = null;
// v291: the built-in starter names (EMPLOYEES_DEFAULT) are a fresh install's
// first list, and they were added to every list for ever. Renaming the
// nametag "Elias" to "Elias Habel" therefore brought "Elias" back as a second
// person. A starter name that no account or nametag has is now listed only on
// a fresh install, or while entries still carry it and nobody was renamed
// away from it (formerNames, kept on the person since v291).
const _nmKey = v => String(v == null ? "" : v).trim().toLowerCase();
function _formerNameSet(){
  const s = new Set();
  [...(state.nametagEmployees||[]), ...(state.users||[])].forEach(x =>
    (Array.isArray(x && x.formerNames) ? x.formerNames : []).forEach(n => { const k = _nmKey(n); if(k) s.add(k); }));
  return s;
}
function defaultNamesInUse(){
  const claimed = new Set([...(state.nametagEmployees||[]).map(e => _nmKey(e.name)),
                           ...(state.users||[]).map(u => _nmKey(u.employeeName))].filter(Boolean));
  const unclaimed = EMPLOYEES_DEFAULT.filter(n => !claimed.has(_nmKey(n)));
  if(!unclaimed.length) return [];
  const managed = (state.nametagEmployees||[]).length > 0 || (state.users||[]).some(u => _nmKey(u.employeeName));
  if(!managed) return unclaimed;
  const former = _formerNameSet();
  const carried = n => ["daily","overtime","travel","leaves"].some(c => (state[c]||[]).some(r => r && r.employee === n));
  return unclaimed.filter(n => !former.has(_nmKey(n)) && carried(n));
}
function allEmployees(){
  const _r = [state.daily, state.overtime, state.travel, state.leaves];
  if(_empCache && _empCacheU === state.users && _empCacheN === state.nametagEmployees
     && _empCacheR && _r.every((x, i) => x === _empCacheR[i])){
    return _empCache;
  }
  const _u = state.users, _n = state.nametagEmployees;
  const fromUsers = state.users
    .filter(u => {
      if(!u.employeeName) return false;
      // Explicit flag takes priority
      if(u.isTrackedEmployee === true) return true;
      if(u.isTrackedEmployee === false) return false;
      // Backward compatibility: include only "employee" role by default
      // HR and admin are EXCLUDED unless explicitly marked
      // Case-insensitive role comparison for safety
      const role = (u.role || "").toString().toLowerCase().trim();
      return role === "employee";
    })
    .map(u => (u.employeeName || "").trim())
    .filter(Boolean);
  // Nametag entries were added unconditionally, so a subcontractor recorded
  // once for a single job appeared in EVERY employee picker for ever. They now
  // follow exactly the same rule as user accounts above: the explicit
  // isTrackedEmployee flag wins, and where it has never been set, an entry
  // marked type:"external" is excluded by default just as a non-employee role
  // is. One concept, one flag, set in one place \u2014 Database \u2192 Users.
  const fromNametags = (state.nametagEmployees || [])
    .filter(n => {
      if(n.isTrackedEmployee === true)  return true;
      if(n.isTrackedEmployee === false) return false;
      return String(n.type||"").toLowerCase() !== "external";
    })
    .map(n => (n.name || "").trim()).filter(Boolean);
  // v291: starter names that an account or nametag has keep their place at
  // the top, as before; the others only while still in use (see above).
  const _claimed = new Set([...(state.nametagEmployees||[]).map(e => _nmKey(e.name)),
                            ...(state.users||[]).map(u => _nmKey(u.employeeName))].filter(Boolean));
  const _inUse = new Set(defaultNamesInUse());
  const _defaults = EMPLOYEES_DEFAULT.filter(n => _claimed.has(_nmKey(n)) || _inUse.has(n));
  let merged = Array.from(new Set([..._defaults, ...fromUsers, ...fromNametags]));

  _empCache = merged; _empCacheU = _u; _empCacheN = _n; _empCacheR = _r;
  return merged;
}

// v287: the people a form offers for an entry dated `date` — everyone still
// employed on that day, plus whoever the entry already names, so an older
// entry of someone who has left stays editable.
function empPickList(list, current, date){
  const d = String(date || today()).slice(0, 10);
  const out = (list || []).filter(e => e === current || empOnRoll(e, d));
  if(current && !out.includes(current)) out.push(current);
  return out;
}
window.empPickList = empPickList;

// ─────────────────────────────────────────────────────────────────────
// SUPERVISOR HELPERS — a supervisor can log data for their team members
// ─────────────────────────────────────────────────────────────────────
// Is the current user a supervisor?
function isSupervisor(){
  const me = state.profile || {};
  return me.isSupervisor === true;
}
// Names of employees who report to the current supervisor (+ the supervisor themselves)
function myTeamEmployees(){
  const me = state.profile || {};
  const myName = me.employeeName || me.name || "";
  const team = state.users
    .filter(u => (u.supervisorName||"") === myName && (u.employeeName||u.name))
    .map(u => (u.employeeName || u.name || "").trim())
    .filter(Boolean);
  // include the supervisor themselves if they have a tracked name
  if(myName) team.unshift(myName);
  return Array.from(new Set(team));
}
// The list of employees the current user is allowed to enter data for
function enterableEmployees(){
  if(isHR()) return allEmployees();              // HR/Admin → everyone
  if(isSupervisor()) return myTeamEmployees();    // Supervisor → their team
  if(isEmployee()) return state.profile.employeeName ? [state.profile.employeeName] : [];
  return [];
}
// ── v287 · Employment dates ────────────────────────────────────────────────
// A person's LAST WORKING DAY (Users › Add User for an account, Users ›
// Nametags for a nametag) and the dates their TYPE changed (Outsource ↔
// Internal, kept on the nametag). Neither ever drops a result: a report covers
// its roster plus everyone with entries in its period (withRecordHolders).
const EMP_TYPE_LB = {external:"Outsource", internal:"Internal"};
let _leftCache = null, _leftCacheU = null, _leftCacheN = null;
function _leftMap(){
  if(_leftCache && _leftCacheU === state.users && _leftCacheN === state.nametagEmployees) return _leftCache;
  const m = Object.create(null), ok = v => _YMD_RE.test(String(v || ""));
  (state.nametagEmployees || []).forEach(n => { const k = String(n.name || "").trim(); if(k && ok(n.leftOn)) m[k] = n.leftOn; });
  (state.users || []).forEach(u => { const k = String(u.employeeName || "").trim(); if(k && ok(u.leftOn)) m[k] = u.leftOn; });   // an account wins
  _leftCache = m; _leftCacheU = state.users; _leftCacheN = state.nametagEmployees;
  return m;
}
// "YYYY-MM-DD", or "" while they work here.
function empLeftOn(name){ return _leftMap()[String(name || "").trim()] || ""; }
// Still employed on this date (true on the last working day itself).
function empOnRoll(name, date){ const l = empLeftOn(name); return !l || String(date || today()).slice(0, 10) <= l; }
function _ntOf(name){
  const n = String(name || "").trim();
  return n ? (state.nametagEmployees || []).find(e => String(e.name || "").trim() === n) || null : null;
}
// A nametag's dated type changes, checked and in date order: [{from, type}],
// the first one from "" (since the start).
function _typeHist(t){
  const h = Array.isArray(t && t.typeHistory) ? t.typeHistory : [];
  return h.filter(x => x && (x.type === "external" || x.type === "internal") && (!x.from || _YMD_RE.test(String(x.from))))
          .map(x => ({from:String(x.from || ""), type:x.type}))
          .sort((a, b) => a.from.localeCompare(b.from));
}
// "external" or "internal" on a date (today when none is given).
function empTypeOn(name, date){
  const t = _ntOf(name);
  if(!t) return "internal";
  const h = _typeHist(t);
  if(!h.length) return t.type === "external" ? "external" : "internal";
  const d = String(date || today()).slice(0, 10);
  let cur = h[0].type;
  h.forEach(x => { if(!x.from || x.from <= d) cur = x.type; });
  return cur;
}
// The person's type periods [{from, to, type}] ("" = open), only when it changed.
function empTypeSegments(name){
  const h = _typeHist(_ntOf(name));
  if(h.length < 2) return [];
  return h.map((x, i) => ({from:x.from, to:h[i + 1] ? _dateAdd(h[i + 1].from, -1) : "", type:x.type}));
}
// "Outsource until 14 Dec 2026 · Internal from 15 Dec 2026", or "".
function empTypeText(name){
  return empTypeSegments(name).map((x, i) => i === 0
    ? `${EMP_TYPE_LB[x.type]} until ${fmtDate(x.to)}`
    : `${EMP_TYPE_LB[x.type]} from ${fmtDate(x.from)}`).join(" \u00b7 ");
}
// One line for lists: the type history and the last working day, or "".
function empStatusLine(name){
  const l = empLeftOn(name);
  return [empTypeText(name), l ? `Last working day ${fmtDate(l)}` : ""].filter(Boolean).join(" \u00b7 ");
}
// The names a report covers: the roster it was given, then everyone with
// entries among the rows (sorted), so a person who left, is no longer tracked
// or was removed keeps their results in every period they worked.
function namesWithRecords(lists){
  const seen = new Set(), out = [];
  (lists || []).forEach(rows => (rows || []).forEach(r => {
    const e = r && r.employee;
    if(e && String(e).trim() && !seen.has(e)){ seen.add(e); out.push(e); }
  }));
  return out.sort((a, b) => String(a).localeCompare(String(b)));
}
function withRecordHolders(base, lists){
  const out = (base || []).filter(Boolean), seen = new Set(out);
  namesWithRecords(lists).forEach(e => { if(!seen.has(e)){ seen.add(e); out.push(e); } });
  return out;
}
Object.assign(window, {empLeftOn, empOnRoll, empTypeOn, empTypeSegments, empTypeText, empStatusLine, namesWithRecords, withRecordHolders});

// Outsource on that date (today when none is given) — v287: by the type history.
function isExternalEmployee(name, date){
  if(!name) return false;
  return empTypeOn(name, date) === "external";
}

function employeeBadge(name, date){
  if(!name) return "—";
  const safe = escapeHtml(name);
  if(isExternalEmployee(name, date)){
    return `<span style="display:inline-flex;align-items:center;gap:5px;color:#7F4A00;font-weight:700">${safe}<span style="background:linear-gradient(135deg,#FF9800 0%,#FFB74D 100%);color:#fff;padding:1px 7px;border-radius:8px;font-size:9px;font-weight:700;letter-spacing:0.5px;box-shadow:0 1px 3px rgba(0,0,0,0.15)">EXT</span></span>`;
  }
  return safe;
}

function employeePlainBadge(name, date){
  // For places where HTML is not appropriate (e.g. Excel export)
  if(!name) return "";
  if(isExternalEmployee(name, date)) return `[EXT] ${name}`;
  return name;
}

// Apply global filter to a list of records by `employee` field
function applyEmployeeFilter(rows){
  const sel = state.globalEmployeeFilter || [];
  if(!sel || sel.length === 0) return rows;
  return rows.filter(r => sel.includes(r.employee));
}

// ── MASTER REPORT FILTER ──
// Applies ALL active filters at once: date period + employee + project + location.
// Used across every report view so filters are consistent everywhere.
// dateField defaults to "date" (use "from" for leaves).
// Project/location filters are skipped for records that don't carry those fields
// (e.g. leaves have no project/location), so they don't vanish unexpectedly.
// v342: allDates leaves the date range out — the Dashboard compares the period
// with the one before it, which must pass the very same other filters.
function applyReportFilters(rows, dateField="date", allDates){
  let out = allDates ? (rows||[]) : filterByPeriod(rows, dateField);          // 1. date range
  const sel = state.globalEmployeeFilter || [];
  if(sel.length > 0) out = out.filter(r => sel.includes(r.employee)); // 2. employee
  const pf = state.globalProjectFilter || "";
  // The joined string "A, B" would never equal "A", so a shared entry would
  // vanish from both projects' reports. Match against the list instead.
  if(pf) out = out.filter(r => !("project" in r || "projects" in r) || hasProject(r, pf)).map(r => projectPart(r, pf)); // 3. project (v342: its share of a shared entry)
  const lf = state.globalLocationFilter || "";
  // A day split across three sites must appear under EACH of them, so the
  // match is against the list rather than the joined string. This is the one
  // filter every report ultimately runs through.
  if(lf) out = out.filter(r => !("location" in r || "locations" in r) || hasPlace(r, "location", lf)); // 4. location
  const bf = state.globalBranchFilter || "";
  if(bf){                                              // 5. branch (map employee → branch via users + nametags)
    const branchEmployees = new Set([
      ...state.users.filter(u=>(u.branch||"")===bf).map(u=>u.employeeName||u.name),
      ...(state.nametagEmployees||[]).filter(n=>(n.branch||"")===bf).map(n=>n.name),
    ].filter(Boolean));
    out = out.filter(r => !("employee" in r) || branchEmployees.has(r.employee));
  }
  const edf = state.globalEmpDeptFilter || "";
  if(edf){                                             // 6. employee's department (who they are, not the task dept)
    const deptEmployees = new Set([
      ...state.users.filter(u=>(u.userDept||"")===edf).map(u=>u.employeeName||u.name),
      ...(state.nametagEmployees||[]).filter(n=>(n.dept||"")===edf).map(n=>n.name),
    ].filter(Boolean));
    out = out.filter(r => !("employee" in r) || deptEmployees.has(r.employee));
  }
  const tdf = state.globalTaskDeptFilter || "";
  if(tdf){                                             // 7. task's department (the record's own dept field)
    out = out.map(r => deptPart(r, tdf)).filter(Boolean);   // v347: its share of a trip shared between departments
  }
  // 8-11. Technical classification filters (Resolution fields live only on daily records).
  //       Skip records that don't carry the field so non-daily rows don't vanish.
  const wtf = state.globalWorkTypeFilter || "";
  if(wtf) out = out.filter(r => !("workType" in r) || r.workType === wtf);
  const tsf = state.globalTaskStatusFilter || "";
  if(tsf) out = out.filter(r => !("taskStatus" in r) || r.taskStatus === tsf);
  const cf = state.globalCategoryFilter || "";
  if(cf) out = out.filter(r => !("taskCategory" in r) || r.taskCategory === cf);
  const scf = state.globalSubcategoryFilter || "";
  if(scf) out = out.filter(r => !("taskSubcategory" in r) || r.taskSubcategory === scf);
  return out;
}
// True if ANY global filter (beyond date) is active
// Build a short human label of the active filters (for report headers)
function reportFilterLabel(){
  const parts = [];
  const sel = state.globalEmployeeFilter || [];
  if(sel.length===1) parts.push(sel[0]);
  else if(sel.length>1) parts.push(`${sel.length} employees`);
  if(state.globalBranchFilter) parts.push(`Branch: ${state.globalBranchFilter}`);
  if(state.globalEmpDeptFilter) parts.push(`${state.globalEmpDeptFilter} staff`);
  if(state.globalTaskDeptFilter) parts.push(`${state.globalTaskDeptFilter} tasks`);
  if(state.globalProjectFilter) parts.push(state.globalProjectFilter);
  if(state.globalLocationFilter) parts.push(state.globalLocationFilter);
  if(state.globalWorkTypeFilter) parts.push(`🔧 ${state.globalWorkTypeFilter}`);
  if(state.globalTaskStatusFilter) parts.push(`📊 ${state.globalTaskStatusFilter}`);
  if(state.globalCategoryFilter) parts.push(`📁 ${state.globalCategoryFilter}`);
  if(state.globalSubcategoryFilter) parts.push(`↳ ${state.globalSubcategoryFilter}`);
  return parts.join(" · ");
}

function hasActiveReportFilter(){
  return (state.globalEmployeeFilter||[]).length>0 ||
         !!state.globalProjectFilter ||
         !!state.globalLocationFilter ||
         !!state.globalBranchFilter ||
         !!state.globalEmpDeptFilter ||
         !!state.globalTaskDeptFilter ||
         !!state.globalWorkTypeFilter ||
         !!state.globalTaskStatusFilter ||
         !!state.globalCategoryFilter ||
         !!state.globalSubcategoryFilter ||
         !!getPeriodFrom() || !!getPeriodTo();
}

// ─────────────────────────────────────────────────────────────────────
// GLOBAL EMPLOYEE FILTER UI (Multi-Select)
// Used across HR Report, Reports tab, and Dashboard
// ─────────────────────────────────────────────────────────────────────
function renderEmployeeFilterUI(label){
  if(isEmployee()) return "";  // employees don't filter
  const emps = allEmployees();
  const sel = state.globalEmployeeFilter || [];
  const allSelected = sel.length === 0;
  const projF = state.globalProjectFilter || "";
  const locF = state.globalLocationFilter || "";
  const branchF = state.globalBranchFilter || "";
  const empDeptF = state.globalEmpDeptFilter || "";
  const taskDeptF = state.globalTaskDeptFilter || "";
  const workTypeF = state.globalWorkTypeFilter || "";
  const statusF = state.globalTaskStatusFilter || "";
  const categoryF = state.globalCategoryFilter || "";
  const subcatF = state.globalSubcategoryFilter || "";
  const allProjects = projectNamesIn(state.daily, state.overtime, state.travel);   // v342: one by one, also for shared entries
  const allLocations = [...new Set([...state.daily,...state.overtime,...state.travel].flatMap(r=>placeList(r,"location")))].sort();
  const allBranches = (state.branches||[]).map(b=>b.name).filter(Boolean).sort();
  const allEmpDepts = state.departments.map(d=>d.name).filter(Boolean).sort();
  const allTaskDepts = state.departments.map(d=>d.name).filter(Boolean).sort();
  // Technical classification options (from editable lists, falling back to defaults)
  const allWorkTypes = getWorkTypes();
  const allStatuses = getTaskStatuses();
  const catsObj = getTaskCategories();                 // { category: [subs] }
  const allCategories = Object.keys(catsObj).sort();
  // Subcategories: those of the selected category, else all subs across categories
  const allSubcats = categoryF
    ? (catsObj[categoryF] || []).slice().sort()
    : [...new Set(Object.values(catsObj).flat())].sort();
  return `<div style="background:linear-gradient(135deg,var(--tF0F4FA,#F0F4FA) 0%,var(--tE8F0F9,#E8F0F9) 100%);border:1.5px solid var(--t2E5FA3,#2E5FA3);border-radius:12px;padding:12px 14px;margin-bottom:14px">
    <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:${sel.length>0?'8px':'0'};flex-wrap:wrap">
      <div style="display:flex;align-items:center;gap:8px">
        <span style="font-size:18px">🔎</span>
        <div>
          <div style="font-size:13px;font-weight:700;color:var(--t1B3A6B,#1B3A6B)">${escapeHtml(label||"Filter Report")}</div>
          <div style="font-size:11px;color:var(--t2E5FA3,#2E5FA3)">${allSelected ? `All ${emps.length} employees` : `${sel.length} of ${emps.length} selected`}${branchF?` · 🏙️ ${escapeHtml(branchF)}`:''}${empDeptF?` · 👥 ${escapeHtml(empDeptF)}`:''}${taskDeptF?` · 🗂️ ${escapeHtml(taskDeptF)} tasks`:''}${projF?` · 📁 ${escapeHtml(projF)}`:''}${locF?` · 📍 ${escapeHtml(locF)}`:''}${workTypeF?` · 🔧 ${escapeHtml(workTypeF)}`:''}${statusF?` · 📊 ${escapeHtml(statusF)}`:''}${categoryF?` · 📁 ${escapeHtml(categoryF)}`:''}${subcatF?` · ↳ ${escapeHtml(subcatF)}`:''}</div>
        </div>
      </div>
      <div style="display:flex;gap:6px;flex-wrap:wrap">
        <button class="btn btn-sm" style="background:var(--card);border:1.5px solid var(--line);color:var(--t2E5FA3,#2E5FA3);font-weight:700" onclick="openEmployeeFilterModal()">
          👥 ${allSelected ? 'Employees' : 'Edit'}
        </button>
        ${(!allSelected||projF||locF||branchF||empDeptF||taskDeptF||workTypeF||statusF||categoryF||subcatF) ? `<button class="btn btn-sm" style="background:var(--card);border:1.5px solid var(--line);color:#C53030;font-weight:700" onclick="clearAllReportFilters()">✕ Clear All</button>` : ''}
      </div>
    </div>
    <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px">
      <button onclick="editPeriod(event)" style="flex:1;min-width:140px;padding:7px 10px;border:1px solid var(--acc,#C9A84C);border-radius:8px;font-size:12px;background:${(getPeriodFrom()||getPeriodTo())?'#FFF8E8':'white'};color:var(--t1B3A6B,#1B3A6B);font-weight:600;cursor:pointer;text-align:left;display:flex;align-items:center;gap:6px;font-family:inherit">📅 ${escapeHtml(getPeriod())}${(getPeriodFrom()||getPeriodTo())?' ✕':''}</button>
      ${allBranches.length>0?`<select onchange="window.setGlobalBranchFilter(this.value)" style="flex:1;min-width:140px;padding:7px 10px;border:1.5px solid var(--line);border-radius:8px;font-size:12px;background:var(--card);color:var(--t1B3A6B,#1B3A6B);font-weight:600">
        <option value="">🏙️ All Branches</option>
        ${allBranches.map(b=>`<option value="${escapeHtml(b)}" ${b===branchF?"selected":""}>${escapeHtml(b)}</option>`).join("")}
      </select>`:''}
      ${allEmpDepts.length>0?`<select onchange="window.setGlobalEmpDeptFilter(this.value)" style="flex:1;min-width:140px;padding:7px 10px;border:1.5px solid var(--line);border-radius:8px;font-size:12px;background:var(--card);color:var(--t1B3A6B,#1B3A6B);font-weight:600">
        <option value="">👥 All Staff Depts</option>
        ${allEmpDepts.map(d=>`<option value="${escapeHtml(d)}" ${d===empDeptF?"selected":""}>${escapeHtml(d)} staff</option>`).join("")}
      </select>`:''}
      ${allTaskDepts.length>0?`<select onchange="window.setGlobalTaskDeptFilter(this.value)" style="flex:1;min-width:140px;padding:7px 10px;border:1.5px solid var(--line);border-radius:8px;font-size:12px;background:var(--card);color:var(--t1B3A6B,#1B3A6B);font-weight:600">
        <option value="">🗂️ All Task Depts</option>
        ${allTaskDepts.map(d=>`<option value="${escapeHtml(d)}" ${d===taskDeptF?"selected":""}>${escapeHtml(d)} tasks</option>`).join("")}
      </select>`:''}
      <select onchange="window.setGlobalProjectFilter(this.value)" style="flex:1;min-width:140px;padding:7px 10px;border:1.5px solid var(--line);border-radius:8px;font-size:12px;background:var(--card);color:var(--t1B3A6B,#1B3A6B)">
        <option value="">📁 All Projects</option>
        ${allProjects.map(p=>`<option value="${escapeHtml(p)}" ${p===projF?"selected":""}>${escapeHtml(p)}</option>`).join("")}
      </select>
      <select onchange="window.setGlobalLocationFilter(this.value)" style="flex:1;min-width:140px;padding:7px 10px;border:1.5px solid var(--line);border-radius:8px;font-size:12px;background:var(--card);color:var(--t1B3A6B,#1B3A6B)">
        <option value="">📍 All Locations</option>
        ${allLocations.map(l=>`<option value="${escapeHtml(l)}" ${l===locF?"selected":""}>${escapeHtml(l)}</option>`).join("")}
      </select>
      ${allWorkTypes.length>0?`<select onchange="window.setGlobalWorkTypeFilter(this.value)" style="flex:1;min-width:140px;padding:7px 10px;border:1.5px solid var(--line);border-radius:8px;font-size:12px;background:var(--card);color:var(--t1B3A6B,#1B3A6B);font-weight:600">
        <option value="">🔧 All Work Types</option>
        ${allWorkTypes.map(w=>`<option value="${escapeHtml(w)}" ${w===workTypeF?"selected":""}>${escapeHtml(w)}</option>`).join("")}
      </select>`:''}
      ${allStatuses.length>0?`<select onchange="window.setGlobalTaskStatusFilter(this.value)" style="flex:1;min-width:140px;padding:7px 10px;border:1.5px solid var(--line);border-radius:8px;font-size:12px;background:var(--card);color:var(--t1B3A6B,#1B3A6B);font-weight:600">
        <option value="">📊 All Statuses</option>
        ${allStatuses.map(s2=>`<option value="${escapeHtml(s2)}" ${s2===statusF?"selected":""}>${escapeHtml(s2)}</option>`).join("")}
      </select>`:''}
      ${allCategories.length>0?`<select onchange="window.setGlobalCategoryFilter(this.value)" style="flex:1;min-width:140px;padding:7px 10px;border:1.5px solid var(--line);border-radius:8px;font-size:12px;background:var(--card);color:var(--t1B3A6B,#1B3A6B);font-weight:600">
        <option value="">📁 All Categories</option>
        ${allCategories.map(c=>`<option value="${escapeHtml(c)}" ${c===categoryF?"selected":""}>${escapeHtml(c)}</option>`).join("")}
      </select>`:''}
      ${allSubcats.length>0?`<select onchange="window.setGlobalSubcategoryFilter(this.value)" style="flex:1;min-width:140px;padding:7px 10px;border:1.5px solid var(--line);border-radius:8px;font-size:12px;background:var(--card);color:var(--t1B3A6B,#1B3A6B);font-weight:600">
        <option value="">↳ All Subcategories</option>
        ${allSubcats.map(sc=>`<option value="${escapeHtml(sc)}" ${sc===subcatF?"selected":""}>${escapeHtml(sc)}</option>`).join("")}
      </select>`:''}
    </div>
    ${sel.length > 0 ? `
      <div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:10px">
        ${sel.map(e => {
          const isExt = isExternalEmployee(e);
          const bg = isExt ? '#FFB74D' : 'var(--t2E5FA3,#2E5FA3)';
          const fg = isExt ? '#7F4A00' : 'white';
          return `<span style="background:${bg};color:${fg};padding:3px 10px;border-radius:16px;font-size:11px;font-weight:700;display:inline-flex;align-items:center;gap:4px">
            ${escapeHtml(e)}${isExt ? '<span style="font-size:9px;background:rgba(0,0,0,0.15);padding:1px 4px;border-radius:4px">EXT</span>' : ''}
            <button onclick="toggleEmployeeFilter(${jsArg(e)});event.stopPropagation()" style="background:rgba(255,255,255,0.3);border:none;color:inherit;width:16px;height:16px;border-radius:50%;cursor:pointer;font-weight:700;font-size:10px;line-height:1;padding:0;display:inline-flex;align-items:center;justify-content:center">×</button>
          </span>`;
        }).join("")}
      </div>
    ` : ''}
  </div>`;
}

// Project / Location global filter setters
// A report filter changes WHAT THE SCREEN COUNTS, never what the header shows:
// the period pill reads the date range, and the tab badges count pending
// requests — neither looks at any of these. renderApp() rebuilt the entire
// header anyway (logo, both nav bars, the bottom bar and the FAB) and then
// re-measured and re-animated the sliding indicators, on every single change
// of a dropdown. render() repaints the content alone, which is the only part
// that actually differs.
window.setGlobalProjectFilter = function(v){ state.globalProjectFilter = v||""; render(); };
window.setGlobalLocationFilter = function(v){ state.globalLocationFilter = v||""; render(); };
window.setGlobalBranchFilter = function(v){ state.globalBranchFilter = v||""; render(); };
window.setGlobalEmpDeptFilter = function(v){ state.globalEmpDeptFilter = v||""; render(); };
window.setGlobalTaskDeptFilter = function(v){ state.globalTaskDeptFilter = v||""; render(); };
window.setGlobalWorkTypeFilter = function(v){ state.globalWorkTypeFilter = v||""; render(); };
window.setGlobalTaskStatusFilter = function(v){ state.globalTaskStatusFilter = v||""; render(); };
window.setGlobalCategoryFilter = function(v){ state.globalCategoryFilter = v||""; state.globalSubcategoryFilter = ""; render(); };  // reset subcat when category changes
window.setGlobalSubcategoryFilter = function(v){ state.globalSubcategoryFilter = v||""; render(); };
window.clearAllReportFilters = function(){
  state.globalEmployeeFilter = [];
  state.globalProjectFilter = "";
  state.globalLocationFilter = "";
  state.globalBranchFilter = "";
  state.globalEmpDeptFilter = "";
  state.globalTaskDeptFilter = "";
  state.globalWorkTypeFilter = "";
  state.globalTaskStatusFilter = "";
  state.globalCategoryFilter = "";
  state.globalSubcategoryFilter = "";
  render();
  toast("All report filters cleared");
};

// v347: closing the window without Apply gives the filter back as it was. The
// ticks stayed in force unseen, and the figures changed at the next repaint.
let _empFilterWas = [];
function closeEmployeeFilterModal(){
  state.globalEmployeeFilter = _empFilterWas.slice();
  const o = document.getElementById('empFilterOverlay'); if(o) o.remove();
}
// Open a modal to select/deselect employees
function openEmployeeFilterModal(){
  const emps = allEmployees();
  if(emps.length === 0){
    toast("No employees available");
    return;
  }
  const sel = state.globalEmployeeFilter || [];
  _empFilterWas = sel.slice();
  // Sort: internal first, external last
  const sorted = emps.slice().sort((a, b) => {
    const ae = isExternalEmployee(a), be = isExternalEmployee(b);
    if(ae !== be) return ae ? 1 : -1;
    return a.localeCompare(b);
  });
  const overlay = document.createElement('div');
  overlay.id = "empFilterOverlay";
  overlay.style.cssText = "position:fixed;inset:0;background:rgba(var(--r0F2347,15,35,71),0.85);z-index:9999;display:flex;align-items:center;justify-content:center;padding:20px";
  overlay.onclick = (e) => { if(e.target === overlay) closeEmployeeFilterModal(); };
  overlay.innerHTML = `
    <div style="background:var(--card);border-radius:16px;max-width:560px;width:100%;max-height:90vh;display:flex;flex-direction:column;box-shadow:0 24px 64px rgba(0,0,0,0.4)">
      <div style="background:linear-gradient(135deg,var(--t1B3A6B,#1B3A6B) 0%,var(--t2E5FA3,#2E5FA3) 100%);color:white;padding:16px 20px;border-radius:16px 14px 0 0;display:flex;justify-content:space-between;align-items:center">
        <div>
          <div style="font-size:11px;letter-spacing:2px;color:var(--acc,#C9A84C);font-weight:700">FILTER</div>
          <div style="font-size:16px;font-weight:700;margin-top:2px">Select Employees</div>
        </div>
        <button onclick="closeEmployeeFilterModal()" style="background:rgba(255,255,255,0.15);border:1px solid rgba(255,255,255,0.3);color:white;width:32px;height:32px;border-radius:50%;cursor:pointer;font-size:18px;font-weight:700">×</button>
      </div>
      <div style="padding:14px 20px;background:var(--tF7FAFC,#F7FAFC);border-bottom:1px solid var(--tE0E6ED,#E0E6ED);display:flex;gap:8px;flex-wrap:wrap">
        <button class="btn btn-sm" style="background:var(--t2E5FA3,#2E5FA3);color:white;border:none;font-weight:700" onclick="filterSelectAll()">✓ Select All (${emps.length})</button>
        <button class="btn btn-sm" style="background:var(--card);border:1px solid var(--t2E5FA3,#2E5FA3);color:var(--t2E5FA3,#2E5FA3);font-weight:700" onclick="filterSelectInternal()">👤 Internal Only</button>
        <button class="btn btn-sm" style="background:var(--card);border:1px solid #FF9800;color:#7F4A00;font-weight:700" onclick="filterSelectExternal()">[EXT] External Only</button>
        <button class="btn btn-sm" style="background:var(--card);border:1px solid #C53030;color:#C53030;font-weight:700" onclick="filterClearAll()">✕ Clear</button>
      </div>
      <div id="empFilterList" style="flex:1;overflow-y:auto;padding:10px 16px;max-height:400px">
        ${sorted.map(e => {
          const isExt = isExternalEmployee(e);
          const checked = sel.length === 0 ? false : sel.includes(e);
          return `<label style="display:flex;align-items:center;gap:10px;padding:9px 10px;border:1px solid ${checked?'var(--t2E5FA3,#2E5FA3)':'var(--tE0E6ED,#E0E6ED)'};border-radius:8px;background:${checked?'var(--tF0F4FA,#F0F4FA)':'white'};cursor:pointer;margin-bottom:6px;transition:all 0.15s" onclick="event.stopPropagation()">
            <input type="checkbox" ${checked?'checked':''} onchange="toggleEmployeeFilter(${jsArg(e)},true)" style="width:18px;height:18px;cursor:pointer;accent-color:var(--t2E5FA3,#2E5FA3)">
            <span style="flex:1;font-size:13px;font-weight:600;color:var(--t1A202C,#1A202C)">${escapeHtml(e)}</span>
            ${isExt ? '<span style="background:linear-gradient(135deg,#FF9800 0%,#FFB74D 100%);color:#fff;padding:2px 8px;border-radius:8px;font-size:10px;font-weight:700;letter-spacing:0.5px">EXT</span>' : '<span style="background:#E8F5E9;color:#2F855A;padding:2px 8px;border-radius:8px;font-size:10px;font-weight:700;letter-spacing:0.5px">INTERNAL</span>'}
          </label>`;
        }).join("")}
      </div>
      <div style="padding:14px 20px;border-top:1px solid var(--tE0E6ED,#E0E6ED);display:flex;justify-content:space-between;align-items:center;background:var(--tF7FAFC,#F7FAFC);border-radius:0 0 14px 14px">
        <div id="empFilterCount" style="font-size:12px;color:var(--t4A5568,#4A5568);font-weight:600">${sel.length === 0 ? 'All employees (no filter)' : sel.length + ' employee(s) selected'}</div>
        <button class="btn btn-primary" style="background:var(--t1B3A6B,#1B3A6B);color:white;font-weight:700" onclick="applyEmployeeFilterModal()">✓ Apply Filter</button>
      </div>
    </div>
  `;
  document.body.appendChild(overlay);
}

function toggleEmployeeFilter(name, fromModal){
  const sel = state.globalEmployeeFilter || [];
  const idx = sel.indexOf(name);
  if(idx >= 0) sel.splice(idx, 1);
  else sel.push(name);
  state.globalEmployeeFilter = sel;
  if(fromModal){
    // Update count in modal without closing it
    const cnt = document.getElementById('empFilterCount');
    if(cnt) cnt.textContent = sel.length === 0 ? 'All employees (no filter)' : sel.length + ' employee(s) selected';
  } else {
    render();
  }
}

function filterSelectAll(){
  state.globalEmployeeFilter = [];  // empty = all
  document.getElementById('empFilterOverlay').remove();
  render();
  toast("All employees shown");
}

function filterSelectInternal(){
  const emps = allEmployees();
  state.globalEmployeeFilter = emps.filter(e => !isExternalEmployee(e));
  document.getElementById('empFilterOverlay').remove();
  render();
  toast(`Internal only: ${state.globalEmployeeFilter.length} employees`);
}

function filterSelectExternal(){
  const emps = allEmployees();
  state.globalEmployeeFilter = emps.filter(e => isExternalEmployee(e));
  if(state.globalEmployeeFilter.length === 0){
    toast("No external employees to filter");
    state.globalEmployeeFilter = [];
    document.getElementById('empFilterOverlay').remove();
    return;
  }
  document.getElementById('empFilterOverlay').remove();
  render();
  toast(`External only: ${state.globalEmployeeFilter.length} employees`);
}

function filterClearAll(){
  state.globalEmployeeFilter = [];
  const inputs = document.querySelectorAll('#empFilterList input[type=checkbox]');
  inputs.forEach(i => i.checked = false);
  const cnt = document.getElementById('empFilterCount');
  if(cnt) cnt.textContent = 'All employees (no filter)';
}

function applyEmployeeFilterModal(){
  document.getElementById('empFilterOverlay').remove();
  render();
  const cnt = (state.globalEmployeeFilter || []).length;
  toast(cnt === 0 ? "Filter cleared — showing all" : `Filter applied: ${cnt} employee(s)`);
}

function clearEmployeeFilter(){
  state.globalEmployeeFilter = [];
  render();
  toast("Filter cleared");
}

Object.assign(window, {
  openEmployeeFilterModal, closeEmployeeFilterModal, toggleEmployeeFilter, filterSelectAll, filterSelectInternal,
  filterSelectExternal, filterClearAll, applyEmployeeFilterModal, clearEmployeeFilter
});

// ═══════════════════════════════════════════════════════════════════════
//  FIREBASE INIT & AUTH
// ═══════════════════════════════════════════════════════════════════════
// If the SDK itself could not load, say so plainly. An endless spinner with no
// explanation is the worst possible failure mode for someone standing on site.
function showSdkOffline(msg){
  renderRoot(`<div class="login-bg"><div class="login-card" style="text-align:center">
    <div style="font-size:34px">📡</div>
    <h2 style="margin-top:10px">Offline — first launch needs a connection</h2>
    <div class="sub" style="margin-top:8px;line-height:1.7">Girêk stores everything on your device, but the very first launch has to download its engine once.<br><br>Connect to the internet and open the app one time; after that it will start with no signal at all.</div>
    <button class="login-btn" onclick="location.reload()" style="margin-top:18px">Try again</button>
    ${msg?`<div style="font-size:var(--f-2xs);color:var(--muted);margin-top:12px">${escapeHtml(String(msg))}</div>`:""}
  </div></div>`);
}
window.showSdkOffline = showSdkOffline;
// Watchdog: if 'fb-ready' never arrives at all (the module file itself is
// missing from the cache), nothing downstream can ever run.
// Last line of defence. If the page is still blank after 20 seconds — for ANY
// reason, including one nobody has thought of yet — say something rather than
// leave a technician staring at nothing.
window._bootWatchdog = setTimeout(()=>{
  if(window._bootHandled || state.initialized) return;
  const why = (window.__fb && window.__fb.sdkError) ? window.__fb.sdkError
            : !window.__fb ? "the engine file did not run"
            : "startup did not finish";
  showSdkOffline(why);
}, 20000);

window.addEventListener('fb-ready',()=>{
  window._bootHandled = true;
  clearTimeout(window._bootWatchdog);
  if(window.__fb.sdkError){ showSdkOffline(window.__fb.sdkError); return; }
  if(!window.__fb.isConfigured){showSetupNeeded();return;}
  // ── Public live-share mode: ?share=TOKEN opens a read-only client view
  //    with NO login. It can only read publicShares/{token} — a curated
  //    snapshot document — never the internal collections.
  const _tok=new URLSearchParams(location.search).get("share");
  if(_tok){ enterShareView(_tok); return; }
  // v325: ?dev=<id> comes from a device's QR label. It is kept until the
  // person is signed in and the device list has arrived, then opens the
  // device. The address is cleaned so a refresh does not open it again.
  // v375: it was kept in memory alone: an update, "Try again" or a new sign-in
  // starts the page again, and then only the app opened. It is kept on the device.
  try{
    let _dev=new URLSearchParams(location.search).get("dev"), _dq=typeof dwQrRead==="function"?dwQrRead(location.search):null;
    if(_dev||_dq){
      linkKeep(_dev?"dwg":"dev");                           // the code read last counts
      const u=new URL(location.href); (_dev?["dev"]:["dwg","rev","t","rk"]).forEach(k=>u.searchParams.delete(k));
      history.replaceState(history.state,"",u.pathname+(u.search||"")+(u.hash||""));
      if(_dev) linkKeep("dev",{id:_dev});
    } else { _dev=(linkKept("dev")||{}).id; if(!_dev) _dq=linkKept("dwg"); }
    if(_dev) window._pendingDev={id:_dev, at:Date.now()};
    else if(_dq) dwQrTake(_dq, 1);                          // v355: the same for the code on a printed drawing
  }catch(e){}
  watchAuth();
});

// v375: what a printed code points at, kept on this device until it has been opened. Half an hour at the most
function linkKeep(k, v, ms){ try{ const K="girek-link-"+k; if(v) localStorage.setItem(K, JSON.stringify(Object.assign({}, v, {till:Date.now()+(ms||1800000)}))); else localStorage.removeItem(K); }catch(e){} }
function linkKept(k){ try{ const v=JSON.parse(localStorage.getItem("girek-link-"+k)||"null"), n=Date.now(); if(v && v.id && v.till>n && v.till<n+3600000) return v; if(v) localStorage.removeItem("girek-link-"+k); }catch(e){} return null; }
Object.assign(window,{linkKeep, linkKept});

// v325: open the device a QR label pointed at, once there is someone signed in
// and the device list has arrived. A client account is not sent to it.
function _openPendingDev(){
  const P=window._pendingDev; if(!P) return;
  if(!state.user || !state.profile) return;              // still on the sign-in page
  if(isClient()){ window._pendingDev=null; linkKeep("dev"); return; }
  const d=(state.devices||[]).find(x=>String(x.id)===String(P.id));
  if(d){
    window._pendingDev=null; linkKeep("dev");
    setTimeout(()=>{ if(typeof openProfile==="function") openProfile("device", d.id); }, 0);
    return;
  }
  if(!P.since) P.since=Date.now();
  if(Date.now()-P.since > 60000 && (state.devices||[]).length){
    window._pendingDev=null; linkKeep("dev");
    setTimeout(()=>toast("The device on that label is not on the register (it may have been deleted)"), 0);
  }
}
window._openPendingDev=_openPendingDev;

function enterShareView(token){
  window._shareMode=true;   // public page: suppress staff-only toasts/timers
  const{db,doc,onSnapshot}=window.__fb;
  document.title="EJAF · Live Project View";
  renderRoot(`<div class="login-bg"><div class="login-card" style="text-align:center"><div style="font-size:28px">📡</div><div class="sub" style="margin-top:10px">Loading live view…</div></div></div>`);
  try{
    onSnapshot(doc(db,"publicShares",token),(snap)=>{
      if(!snap.exists()){ _shareGone(); return; }
      const d=snap.data();
      if(d.revoked || (d.expires && today()>d.expires)){ _shareGone(); return; }
      renderShareView(d);
    },(err)=>{ console.error(err); _shareGone(); });
  }catch(e){ _shareGone(); }
}
function _shareGone(){
  renderRoot(`<div class="login-bg"><div class="login-card" style="text-align:center">
    <div style="font-size:28px">🔗</div>
    <h2 style="color:#C53030;margin-top:10px">Link unavailable</h2>
    <div class="sub" style="margin-top:8px">This share link has expired or been revoked.<br>Please ask EJAF Technology for a new one.</div>
  </div></div>`);
}
function renderShareView(d){
  const P=d.projects||[];
  const fmtD=(x)=>x?_dayOf(x).toLocaleDateString("en-GB",{day:"2-digit",month:"short",year:"numeric"}):"—";
  const stC={};["Open","#C62828","In Progress","#E65100","new","#C62828","done","#2E7D32","Resolved","#2E7D32","Closed","#5B6C86"].forEach((v,i,a)=>{if(i%2===0)stC[v]=a[i+1];});
  renderRoot(`
  <div style="min-height:100vh;background:linear-gradient(160deg,var(--t0E1E3C,#0E1E3C) 0%,var(--t1B3A6B,#1B3A6B) 100%);padding:0 0 40px">
    <div style="background:rgba(255,255,255,.06);backdrop-filter:blur(8px);border-bottom:1px solid rgba(201,168,76,.35);padding:14px 16px;display:flex;align-items:center;gap:12px;position:sticky;top:0;z-index:5">
      <div style="width:40px;height:40px;border-radius:12px;background:var(--t03308B,#03308B);display:flex;align-items:center;justify-content:center;color:var(--acc,#C9A84C);font-weight:700;font-size:13px;border:1.5px solid var(--acc,#C9A84C)">EJAF</div>
      <div style="flex:1">
        <div style="color:#fff;font-family:'DM Serif Display',serif;font-size:16px">${escapeHtml(d.clientName||"Client")} — Live Project View</div>
        <div style="color:var(--t9FB6D2,#9FB6D2);font-size:10px">EJAF Technology · Girêk Operations</div>
      </div>
      <div style="text-align:right">
        <span style="display:inline-flex;align-items:center;gap:6px;background:rgba(46,125,50,.25);color:#A5D6A7;font-size:10px;font-weight:700;padding:3px 10px;border-radius:12px;border:1px solid rgba(165,214,167,.4)"><span style="width:7px;height:7px;border-radius:50%;background:#66BB6A;display:inline-block;animation:cfade 1.2s ease-in-out infinite alternate"></span>LIVE</span>
        <div style="color:var(--t9FB6D2,#9FB6D2);font-size:9px;margin-top:3px">Updated ${escapeHtml(d.updatedLabel||"")}</div>
      </div>
    </div>
    <div style="max-width:680px;margin:0 auto;padding:16px">
      ${P.length===0?`<div style="background:var(--card);border-radius:16px;padding:30px;text-align:center;color:#888">No projects shared yet.</div>`:P.map(p=>`
      <div style="background:var(--card);border-radius:16px;box-shadow:0 6px 24px rgba(0,0,0,.25);margin-bottom:16px;overflow:hidden">
        <div style="background:linear-gradient(135deg,var(--t1B3A6B,#1B3A6B),var(--t2E5FA3,#2E5FA3));padding:14px 16px;display:flex;justify-content:space-between;align-items:center;gap:10px">
          <div style="color:#fff;font-family:'DM Serif Display',serif;font-size:18px">${escapeHtml(p.name)}</div>
          ${p.status?`<span style="background:rgba(201,168,76,.25);color:#F0D68A;font-size:10px;font-weight:700;padding:3px 10px;border-radius:12px">${escapeHtml(p.status)}</span>`:""}
        </div>
        <div style="padding:14px 16px">
          ${p.estHours?`
          <div style="display:flex;justify-content:space-between;font-size:11px;color:#666;font-weight:700;margin-bottom:5px"><span>PROGRESS — WORKED HOURS</span><span>${p.hours} / ${p.estHours} h (${p.pct}%)</span></div>
          <div style="height:9px;background:var(--tE8EDF5,#E8EDF5);border-radius:8px;overflow:hidden;margin-bottom:14px"><div style="height:100%;width:${Math.min(100,p.pct)}%;background:linear-gradient(90deg,var(--acc,#C9A84C),var(--acc-hi,#E9CC7A));border-radius:8px"></div></div>`
          :`<div style="font-size:12px;color:#555;margin-bottom:12px">⏱ <strong>${p.hours}</strong> work hours logged · <strong>${p.sessions}</strong> field sessions</div>`}
          <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px">
            <div style="flex:1;min-width:90px;background:var(--tF5F8FC,#F5F8FC);border-radius:8px;padding:9px;text-align:center"><div style="font-family:'DM Serif Display',serif;font-size:18px;color:var(--t1B3A6B,#1B3A6B)">${p.devices}</div><div style="font-size:9px;color:#888;font-weight:700;text-transform:uppercase">Devices</div></div>
            <div style="flex:1;min-width:90px;background:var(--tF5F8FC,#F5F8FC);border-radius:8px;padding:9px;text-align:center"><div style="font-family:'DM Serif Display',serif;font-size:18px;color:#2E7D32">${p.pmDone}</div><div style="font-size:9px;color:#888;font-weight:700;text-transform:uppercase">PM rounds done</div></div>
            <div style="flex:1;min-width:90px;background:var(--tF5F8FC,#F5F8FC);border-radius:8px;padding:9px;text-align:center"><div style="font-family:'DM Serif Display',serif;font-size:18px;color:${p.openReq?'#E65100':'var(--t5B6C86,#5B6C86)'}">${p.openReq}</div><div style="font-size:9px;color:#888;font-weight:700;text-transform:uppercase">Open requests</div></div>
          </div>
          ${(p.locations||[]).length?(()=>{const mx=Math.max(...p.locations.map(l=>l.hours),0.1);return `
          <div style="font-size:10px;color:#888;font-weight:700;text-transform:uppercase;letter-spacing:.5px;margin:2px 0 7px">Work hours by location</div>
          ${p.locations.map(l=>`<div style="display:flex;align-items:center;gap:9px;margin-bottom:6px">
            <div style="width:112px;font-size:11px;color:#333;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">📍 ${escapeHtml(l.name)}</div>
            <div style="flex:1;height:8px;background:var(--tE8EDF5,#E8EDF5);border-radius:4px;overflow:hidden"><div style="height:100%;width:${Math.max(4,Math.round(l.hours/mx*100))}%;background:linear-gradient(90deg,var(--t2E5FA3,#2E5FA3),var(--t5E9BFF,#5E9BFF));border-radius:4px"></div></div>
            <div style="width:58px;text-align:right;font-size:11px;color:var(--t1B3A6B,#1B3A6B);font-weight:700">${l.hours} h</div>
          </div>`).join("")}
          <div style="margin-bottom:12px"></div>`;})():""}
          ${(p.sites||[]).length?`
          <div style="font-size:10px;color:#888;font-weight:700;text-transform:uppercase;letter-spacing:.5px;margin-bottom:7px">Field sites</div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:12px">
            ${p.sites.map(s=>`<span style="background:var(--tF0F4FF,#F0F4FF);color:var(--t03308B,#03308B);border:1px solid var(--tD6E0F5,#D6E0F5);font-size:10px;font-weight:700;padding:4px 10px;border-radius:12px">${escapeHtml([s.area,s.site].filter(Boolean).join(" › "))} · ${s.devices} dev</span>`).join("")}
          </div>`:""}
          ${(p.workItems||[]).length?`
          <div style="font-size:10px;color:#888;font-weight:700;text-transform:uppercase;letter-spacing:.5px;margin-bottom:7px">Work items${p.openJobs?` — ${p.openJobs} open`:""}</div>
          ${p.workItems.map(w=>`<div style="border:1px solid var(--tEDF1F7,#EDF1F7);border-radius:8px;padding:9px 11px;margin-bottom:7px">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
              <span style="font-size:12px;font-weight:700;color:var(--t1B3A6B,#1B3A6B)">${escapeHtml(w.title)}${w.scope?` <span style="font-weight:500;color:var(--t8A9AB0,#8A9AB0)">· ${escapeHtml(w.scope)}</span>`:""}</span>
              <span style="font-size:9px;background:${w.closed?'#E8F5E9':'#FFF3E0'};color:${w.closed?'#2E7D32':'#E65100'};padding:2px 9px;border-radius:8px;font-weight:700">${escapeHtml(w.status)}</span>
            </div>
            ${(w.journey||[]).length>1?`<div style="margin-top:6px;display:flex;align-items:center;flex-wrap:wrap">
              ${w.journey.map((j,i)=>`${i?`<span style="color:var(--tC4D0E0,#C4D0E0);margin:0 4px;font-size:10px">→</span>`:""}<span style="font-size:10px;color:var(--t5A6B80,#5A6B80);background:var(--tF5F8FC,#F5F8FC);padding:2px 7px;border-radius:8px">${escapeHtml(j.s)} <span style="color:var(--t9AAABF,#9AAABF)">${fmtD(j.d)}</span></span>`).join("")}
            </div>`:""}
            <div style="margin-top:5px;font-size:10px;color:var(--t9AAABF,#9AAABF)">${w.visits} visit${w.visits>1?"s":""} · ${fmtD(w.first)}${w.visits>1?` → ${fmtD(w.last)}`:""}</div>
          </div>`).join("")}
          <div style="margin-bottom:10px"></div>`:""}
          ${(p.recent||[]).length?`
          <div style="font-size:10px;color:#888;font-weight:700;text-transform:uppercase;letter-spacing:.5px;margin-bottom:7px">Latest activity</div>
          ${p.recent.map(r=>`<div style="display:flex;gap:10px;align-items:flex-start;padding:7px 0;border-top:1px solid var(--tF0F2F7,#F0F2F7)">
            <div style="font-size:10px;color:#999;white-space:nowrap;padding-top:2px">${fmtD(r.date)}</div>
            <div style="flex:1;font-size:12px;color:#333">${escapeHtml(r.text)}</div>
            ${r.status?`<span style="font-size:9px;font-weight:700;color:${stC[r.status]||'#888'};background:${(stC[r.status]||'#888')}18;padding:2px 8px;border-radius:8px;white-space:nowrap">${escapeHtml(r.status)}</span>`:""}
          </div>`).join("")}`:""}
        </div>
      </div>`).join("")}
      <div style="text-align:center;color:var(--t9FB6D2,#9FB6D2);font-size:10px;margin-top:20px;line-height:1.7">Read-only live view · Powered by <strong style="color:var(--acc,#C9A84C)">EJAF Technology — Girêk</strong><br><span style="font-style:italic">Powered by Siwar</span></div>
    </div>
  </div>`);
}
Object.assign(window,{enterShareView,renderShareView});

// ═══════════════════════════════════════════════════════════════════════
//  SINGLE-DEVICE SESSION LOCK
//  Each device has a persistent deviceId. On login, we claim the user's
//  active session. If another device already holds it (and the user isn't
//  admin and doesn't have multi-device permission), the new login is blocked.
// ═══════════════════════════════════════════════════════════════════════
function getDeviceId(){
  let id = localStorage.getItem("odt_device_id");
  if(!id){
    id = "dev_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2,10);
    localStorage.setItem("odt_device_id", id);
  }
  return id;
}
function getDeviceLabel(){
  const ua = navigator.userAgent || "";
  let device = "Device";
  if(/iPhone|iPad|iPod/i.test(ua)) device = "iPhone/iPad";
  else if(/Android/i.test(ua)) device = "Android";
  else if(/Windows/i.test(ua)) device = "Windows PC";
  else if(/Macintosh/i.test(ua)) device = "Mac";
  else if(/Linux/i.test(ua)) device = "Linux";
  let browser = "";
  if(/Edg/i.test(ua)) browser = "Edge";
  else if(/Chrome/i.test(ua)) browser = "Chrome";
  else if(/Firefox/i.test(ua)) browser = "Firefox";
  else if(/Safari/i.test(ua)) browser = "Safari";
  return browser ? device + " · " + browser : device;
}

// Try to claim the session for this device. Returns {ok:true} or {ok:false, reason, heldBy}.
async function claimSession(profile){
  const {db, doc, getDoc, setDoc} = window.__fb;
  const deviceId = getDeviceId();
  // Admins and multi-device users bypass the lock entirely
  const role = (profile.role||"").toLowerCase();
  const isAdminRole = role === "admin" || role === "owner";
  const multiAllowed = profile.allowMultiDevice === true;
  if(isAdminRole || multiAllowed){
    // Still record this device (informational), but never block — and since
    // v338 never WAIT for it either: the write is queued and syncs by itself.
    // Waiting for the server to confirm it held every admin launch for up to 8 s.
    try{
      Promise.resolve(setDoc(doc(db,"users",profile.uid),{
        activeSession: deviceId,
        activeSessionLabel: getDeviceLabel(),
        activeSessionAt: new Date().toISOString(),
      },{merge:true})).catch(()=>{});
    }catch(e){}
    return {ok:true};
  }
  // Single-device users: check current holder
  try{
    const snap = await getDoc(doc(db,"users",profile.uid));
    const data = snap.exists() ? snap.data() : {};
    const current = data.activeSession || "";
    if(current && current !== deviceId){
      // Another device holds the session → block this one
      return {ok:false, reason:"elsewhere", heldBy: data.activeSessionLabel || "another device", since: data.activeSessionAt};
    }
    // Claim it
    await setDoc(doc(db,"users",profile.uid),{
      activeSession: deviceId,
      activeSessionLabel: getDeviceLabel(),
      activeSessionAt: new Date().toISOString(),
    },{merge:true});
    return {ok:true};
  }catch(e){
    console.error("claimSession error:", e);
    return {ok:true}; // fail-open: don't lock people out on errors
  }
}

// Release this device's claim on sign-out (only if we currently hold it)
async function releaseSession(){
  try{
    const {db, doc, getDoc, updateDoc} = window.__fb;
    if(!state.profile) return;
    const deviceId = getDeviceId();
    const snap = await getDoc(doc(db,"users",state.profile.uid));
    if(snap.exists() && snap.data().activeSession === deviceId){
      await _ackWrite(updateDoc(doc(db,"users",state.profile.uid),{ activeSession: "" }));   // v339: offline it is queued
    }
  }catch(e){}
}

// Watch the user doc; if another device takes over the session, force logout here.
// (Used when admin resets a session, or for the rare race condition.)
function watchSessionLock(){
  try{
    const {db, doc, onSnapshot} = window.__fb;
    if(!state.profile) return;
    const role = (state.profile.role||"").toLowerCase();
    if(role==="admin"||role==="owner"||state.profile.allowMultiDevice===true) return; // exempt
    const deviceId = getDeviceId();
    if(state._sessionUnsub){ try{state._sessionUnsub();}catch(e){} }
    state._sessionUnsub = onSnapshot(doc(db,"users",state.profile.uid),(snap)=>{
      if(!snap.exists()) return;
      const active = snap.data().activeSession || "";
      if(active && active !== deviceId){
        // Someone else claimed the session → log this device out
        if(state._sessionUnsub){ try{state._sessionUnsub();}catch(e){} state._sessionUnsub=null; }
        forceLogoutElsewhere(snap.data().activeSessionLabel || "another device");
      }
    });
  }catch(e){}
}

// ── v287: after their last working day a person cannot use the app ─────────
// The date comes from their account (Users › Add User) or their nametag. The
// check runs at sign-in, whenever their profile changes, and on every screen
// (so an app left open past midnight closes too). To stop the account on the
// server as well, disable it in Firebase Console › Authentication.
let _accessEndedInfo = null;
function _myLeftOn(){
  const p = state.profile || {};
  if(_YMD_RE.test(String(p.leftOn || ""))) return p.leftOn;
  return p.employeeName ? empLeftOn(p.employeeName) : "";
}
function accessEnded(){ const l = _myLeftOn(); return !!l && today() > l; }
// The bottom bar, the + button and its sheet, the More sheet, the alerts
// panel, the Undo bar and any toast live outside #root: a screen shown to
// someone who is not (or no longer) in the app takes them away too. v342: the
// sign-in, "Signed Out", "Active on Another Device" and "Not Configured"
// screens as well — the bar stayed under them and every tap on it failed.
function _outsideOff(){
  try{ const bn = document.getElementById("bottomNav"); if(bn) bn.style.display = "none"; document.body.classList.remove("has-bnav", "fab-open", "has-savebar", "has-formbar"); }catch(e){}
  try{ ["fab", "fabSheet", "moreSheet", "moreScrim", "alertsPanel"].forEach(id => { const x = document.getElementById(id); if(x) x.remove(); }); }catch(e){}
  try{ if(typeof hideUndoBar === "function") hideUndoBar(); const t = document.getElementById("toast"); if(t) t.classList.remove("show"); }catch(e){}
  try{ if(typeof docClose === "function") docClose(); if(typeof phClose === "function") phClose(); if(typeof homeClose === "function") homeClose(); if(typeof closeSitesModal === "function") closeSitesModal(); }catch(e){}   // v343: a window open over the app does not stay over the sign-in screen
}
function renderAccessEnded(){
  const d = _accessEndedInfo && _accessEndedInfo.date;
  _outsideOff();
  renderRoot(`<div class="login-bg"><div class="login-card" style="text-align:center">
    <div style="font-size:34px">\u{1F6AA}</div>
    <h2 style="margin-top:10px">Access ended</h2>
    <div class="acc-end-msg">${d ? `Your last working day was ${escapeHtml(fmtDate(d))}. ` : ""}This account can no longer use Gir\u00eak.<br>If this is a mistake, contact your administrator.</div>
    <button class="login-btn" onclick="window._accessEndedBack()" style="margin-top:18px">Back to sign in</button>
  </div></div>`);
}
window._accessEndedBack = function(){ _accessEndedInfo = null; renderLogin(); _freshStart(); };
async function endAccess(){
  if(_accessEndedInfo){ renderAccessEnded(); return; }
  _accessEndedInfo = {date:_myLeftOn()};
  try{ clearLocalSession(); }catch(e){}
  try{ if(state._sessionUnsub){ state._sessionUnsub(); state._sessionUnsub = null; } }catch(e){}
  try{ cleanupSubs(); }catch(e){}
  renderAccessEnded();
  try{ const f = window.__fb || {}; if(f.auth && f.signOut) await f.signOut(f.auth); }catch(e){}
}
Object.assign(window, {accessEnded, endAccess});

async function forceLogoutElsewhere(label){
  // v342: this phone also forgets the saved session. It was kept, so a start
  // without a connection could open the whole app again (where Firebase stays
  // silent, see watchAuth) on a phone that had just been told "Signed Out".
  _forcedOut = true;
  try{ clearLocalSession(); }catch(e){}
  try{
    const {auth, signOut} = window.__fb;
    cleanupSubs();
    await signOut(auth);
  }catch(e){}
  _outsideOff();
  renderRoot(`<div class="login-bg"><div class="login-card" style="text-align:center">
    <div class="login-logo"><img src="data:image/png;base64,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" alt="EJAF Technology" style="width:100%;height:100%;object-fit:cover;border-radius:16px"></div>
    <div style="font-size:28px;margin:14px 0">🔒</div>
    <h2 style="color:#C53030">Signed Out</h2>
    <div class="sub" style="margin-top:8px">Your account was opened on another device.</div>
    <button class="login-btn" onclick="location.reload()" style="margin-top:18px">Sign In Again</button>
  </div></div>`);
}

let _elsewhereShown = false;   // v338: keep this screen up when sign-out then fires
let _forcedOut = false;        // v342: likewise for "Signed Out — opened on another device"
// v342: after a sign-out the page starts again. The forms, filters and open
// panels of the person who left were still in memory, so the next person to sign
// in on the same phone found their half-written entry, their filters and even an
// open project page with its contract value.
function _freshStart(){ try{ setTimeout(()=>{ try{ location.reload(); }catch(e){} }, 0); }catch(e){} }
// A half-written Daily Log entry is kept as THEIR draft while it is still known
// whose it is; saved a moment later it would be offered to the next person.
function _keepDraft(){ try{ if(state.profile && typeof saveDailyDraft==="function") saveDailyDraft(); }catch(e){} window._draftSuspend = true; }
// v338: the two "cannot open" screens, shared by the normal sign-in and the
// background check that runs after a fast start.
function renderActiveElsewhere(){
  _elsewhereShown = true;
  if(typeof _outsideOff === "function") _outsideOff();
  renderRoot(`<div class="login-bg"><div class="login-card" style="text-align:center">
    <div class="login-logo"><img src="data:image/png;base64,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" alt="EJAF Technology" style="width:100%;height:100%;object-fit:cover;border-radius:16px"></div>
    <div style="font-size:28px;margin:14px 0">🔒</div>
    <h2 style="color:#C53030">Active on Another Device</h2>
    <div class="sub" style="margin-top:8px">Sign out there first, then try again.</div>
    <button class="login-btn" onclick="location.reload()" style="margin-top:18px">Try Again</button>
  </div></div>`);
}
// v342: the account was removed while the app was open (or since the last
// start): everything that listens stops and the saved session goes with it.
function closeNoProfile(){
  try{ clearLocalSession(); }catch(e){}
  try{ if(state._sessionUnsub){ state._sessionUnsub(); state._sessionUnsub=null; } }catch(e){}
  try{ cleanupSubs(); }catch(e){}
  state.profile = null;
  renderNoProfile();
}
let _goneBusy = false;
async function _checkAccountGone(){
  const u = state.user; if(_goneBusy || !u || !state.profile) return;
  _goneBusy = true;
  try{ const r = await _readProfileDoc(u.uid); if(r.status==="missing" && state.user===u && state.profile) closeNoProfile(); }
  finally{ _goneBusy = false; }
}
// v342: what the account may read. When an admin changes a role or ticks a
// permission while the app is open, the data that belongs to it is loaded (or
// dropped) at once; the tab used to appear with nothing in it until a restart.
function _accessSig(p){
  return p ? [String(p.role||"").toLowerCase().trim(), p.employeeName||"", !!p.canDrawings, !!p.canDrawEdit, !!p.canQhse, !!p.canQhseApprove,
    !!p.canViewReports, !!p.canAnalytics, !!p.canAssets, !!p.canMaintenance,
    p.clientId||"", (Array.isArray(p.clientProjects) ? p.clientProjects : []).join("\u0001")].join("|") : "";
}
function renderNoProfile(){
  if(typeof _outsideOff === "function") _outsideOff();
  const uid = state.user ? state.user.uid : "";
  const email = state.user ? (state.user.email||"") : "";
  renderRoot(`<div class="login-bg"><div class="login-card">
    <div class="login-logo"><img src="data:image/png;base64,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" alt="EJAF Technology" style="width:100%;height:100%;object-fit:cover;border-radius:16px"></div>
    <h2>Account Not Configured</h2>
    <div class="sub">Your account exists but no profile found.</div>
    <div style="background:#FFF8E1;border:1px solid #FFE082;border-radius:8px;padding:12px;margin-top:14px;font-size:11px;text-align:left;font-family:monospace;color:#5D4037;word-break:break-all">
      <div style="font-weight:700;color:var(--t1B3A6B,#1B3A6B);margin-bottom:6px">🔍 Diagnostic Info:</div>
      <div><strong>Email:</strong> ${email}</div>
      <div style="margin-top:6px"><strong>Your User UID:</strong></div>
      <div style="background:var(--card);padding:6px;border-radius:4px;margin-top:4px;user-select:all">${uid}</div>
      <div style="margin-top:8px;color:#7F6000">⚠ Firestore must have a document at:<br><code>users/${uid}</code></div>
    </div>
    <button class="login-btn" onclick="navigator.clipboard?.writeText('${uid}');toast('UID copied!')" style="margin-top:12px">📋 Copy UID</button>
    <button class="login-btn" onclick="doSignOut()" style="margin-top:8px;background:transparent;color:var(--ink-brand);border:2px solid var(--navy)">Sign Out</button>
  </div></div>`);
}
// v338: read the profile without guessing. "missing" only when the server (or
// its cache) answers that the document does not exist; any failure is "error"
// and the caller keeps what it already has.
// v370: a space after a person's name in Users (or on entries saved under it) made
// two people of one: since v347 the entries were listed again, but their Dashboard said
// 0:00 hours, no entry had its Edit button, no leave was listed, and new entries went
// to the other name. Names are read without it, everywhere.
function _nameTrim(x){
  if(x) ["employee","employeeName"].forEach(k=>{ const v=x[k]; if(typeof v==="string" && v!==v.trim()) x[k]=v.trim(); });
  return x;
}
async function _readProfileDoc(uid){
  try{
    const{db,doc,getDoc}=window.__fb;
    const snap=await getDoc(doc(db,"users",uid));
    if(snap.exists()) return {status:"ok", profile:_nameTrim({uid,...snap.data()})};
    return {status:"missing"};
  }catch(e){ console.warn("Gir\u00eak: profile check failed", e); return {status:"error"}; }
}
// v338 FAST START. A device that signed in before keeps a snapshot of the
// profile (saveLocalSession). The app opens on it straight away, on the data
// Firestore already holds on the phone, and the checks that used to hold the
// launch for up to 20 seconds run here, in the background:
//   - the profile is re-read; if the account was removed the app closes;
//   - an account past its last working day is signed out at once (endAccess);
//   - a one-device account held by another phone is signed out at once and
//     sees the same "Active on Another Device" screen as before;
//   - the admin's device record is written without waiting for it.
// Security is unchanged: the snapshot only decides what the screen shows, and
// every read and write still goes through the server's rules with a real token.
async function _bgVerifyAccount(user){
  const still = ()=> state.user && state.user.uid === user.uid;
  let r = await bootRace(_readProfileDoc(user.uid), 15000, {status:"error"});
  for(let i=0; i<4 && r.status==="error" && still(); i++){
    await new Promise(res=>setTimeout(res, 5000));
    r = await bootRace(_readProfileDoc(user.uid), 15000, {status:"error"});
  }
  if(!still()) return;
  if(r.status==="missing"){ closeNoProfile(); return; }
  const before = JSON.stringify(state.profile||{});
  if(r.status==="ok") state.profile = r.profile;
  if(state.profile && accessEnded()){ await endAccess(); return; }
  const claim = await bootRace(claimSession(state.profile), 15000, {ok:true, offline:true});
  if(!still()) return;
  if(!claim.ok){
    const {auth:a, signOut} = window.__fb;
    try{ if(state._sessionUnsub){ state._sessionUnsub(); state._sessionUnsub=null; } }catch(e){}
    try{ cleanupSubs(); }catch(e){}
    try{ clearLocalSession(); }catch(e){}
    _elsewhereShown = true;
    try{ await signOut(a); }catch(e){}
    renderActiveElsewhere();
    return;
  }
  if(r.status==="ok") saveLocalSession(state.user, state.profile);
  watchSessionLock();
  // Role or permissions changed since the snapshot: draw the screens again.
  if(r.status==="ok" && state.initialized && JSON.stringify(state.profile) !== before){
    try{ renderApp(); }catch(e){ console.error(e); }
  }
}
window._bgVerifyAccount = _bgVerifyAccount;

function watchAuth(){
  const{auth,onAuthStateChanged}=window.__fb;
  // Firebase Auth restores the signed-in user from IndexedDB, but offline it can
  // stall trying to refresh the token — and then this callback never runs at all,
  // which is another way to sit on the spinner forever.
  let _authFired = false;

  // ── Fast offline cold start (v220) ────────────────────────────────────
  // Runs only when the browser reports no connection and this device already
  // has a saved session. It is the same restore the 15-second deadline would
  // perform, taken early because there is nothing to wait for. If a connection
  // does exist, or there is no snapshot, this does nothing at all.
  const _fastOffline = setTimeout(async ()=>{
    if(_authFired || state.initialized) return;
    if(navigator.onLine !== false) return;          // might genuinely be loading
    try{ if(auth.currentUser) return; }catch(e){}   // real session won the race
    const local = readLocalSession();
    if(!local) return;                              // nothing to restore
    console.warn("Gir\u00eak: offline with a saved session \u2014 opening straight from cache.");
    state.user    = {uid:local.uid, email:local.email};
    state.profile = local.profile;
    state.offlineSession = true;
    try{ await subscribeData(); }catch(e){ console.error(e); }
    if(!state.initialized){ state.initialized = true; try{ renderApp(); }catch(e){} }
  }, 1200);
  // MY MISTAKE IN v155: this deadline showed the SIGN-IN screen. Offline, signing
  // in is impossible — Firebase must reach its servers — so an already-signed-in
  // user was locked out of their own cached data by the very safety net meant to
  // help them. A slow session restore is not a signed-out user.
  setTimeout(async ()=>{
    if(_authFired || state.initialized) return;
    // The session may already be restored even though the listener has not run.
    const persisted = (()=>{ try{ return auth.currentUser; }catch(e){ return null; } })();
    if(persisted){
      console.warn("Girêk: using the persisted session while auth catches up.");
      return;                      // the listener will still fire; do not disturb it
    }
    // Firebase has gone quiet. Fall back to OUR snapshot rather than stranding
    // someone who is signed in and holding a full local database.
    const local = readLocalSession();
    if(local){
      console.warn("Girêk: Firebase Auth silent — opening from the local session snapshot.");
      state.user    = {uid:local.uid, email:local.email};
      state.profile = local.profile;
      state.offlineSession = true;          // surfaced in the header
      try{ await subscribeData(); }catch(e){ console.error(e); }
      if(!state.initialized){ state.initialized = true; try{ renderApp(); }catch(e){} }
      return;
    }
    if(navigator.onLine === false){
      // Offline and never signed in on this device — nothing to restore, and a
      // password cannot be checked without a server.
      renderRoot(`<div class="login-bg"><div class="login-card" style="text-align:center">
        <div style="font-size:34px">📡</div>
        <h2 style="margin-top:10px">Sign in once while connected</h2>
        <div class="sub" style="margin-top:8px;line-height:1.7">This device has no saved session yet. Connect to the internet and sign in once — after that Girêk opens with no signal at all.</div>
        <button class="login-btn" onclick="location.reload()" style="margin-top:18px">Retry</button>
      </div></div>`);
      return;
    }
    console.warn("Girêk: auth did not report in time — showing the sign-in screen.");
    try{ renderLogin(); }catch(e){ console.error(e); }
  }, 15000);
  onAuthStateChanged(auth,async(user)=>{
    _authFired = true;
    try{ clearTimeout(_fastOffline); }catch(e){}
    if(user){
      state.user=user;
      state.offlineSession=false;      // v342: a real session again; the "Local session" chip stayed until the next start
      // v338: fast start from the saved profile (see _bgVerifyAccount)
      const _snap = readLocalSession();
      if(_snap && _snap.uid === user.uid && _snap.profile){
        state.profile = {..._snap.profile, uid:user.uid};
        if(accessEnded()){ await endAccess(); return; }
        state.fastStart = true;
        try{ await subscribeData(); }catch(e){ console.error(e); }
        _bgVerifyAccount(user);
        return;
      }
      // Distinguish "profile is absent" from "we could not read it yet".
      // 12s, and on timeout we RETRY in the background rather than concluding
      // the account does not exist.
      const _pOk = await bootRace(loadProfile().then(()=>"ok"), 12000, "timeout");
      // v342: adding a user signs in as the new account for a moment and then
      // back as the admin; a late answer for the first must not touch the second.
      if(!state.user || state.user.uid!==user.uid) return;
      if(!state.profile && _pOk==="timeout"){
        renderRoot(`<div class="login-bg"><div class="login-card" style="text-align:center">
          <div style="font-size:34px">📡</div>
          <h2 style="margin-top:10px">Still connecting…</h2>
          <div class="sub" style="margin-top:8px">Your account is fine — we just could not reach your profile yet.<br>Retrying automatically.</div>
        </div></div>`);
        for(let i=0;i<5 && !state.profile;i++){
          await new Promise(r=>setTimeout(r,3000));
          await bootRace(loadProfile(), 8000, null);
        }
        if(!state.profile){
          renderRoot(`<div class="login-bg"><div class="login-card" style="text-align:center">
            <div style="font-size:34px">📡</div>
            <h2 style="margin-top:10px">Cannot reach your profile</h2>
            <div class="sub" style="margin-top:8px">You are still signed in. Check your connection and try again — nothing has been lost.</div>
            <button class="login-btn" onclick="location.reload()" style="margin-top:18px">Try again</button>
          </div></div>`);
          return;                    // never fall through to "Account Not Configured"
        }
      }
      if(state.profile){
        if(accessEnded()){ await endAccess(); return; }     // v287: past their last working day
        // ── Single-device session lock ──
        // The single-device lock needs the server to be meaningful. Offline it
        // cannot be evaluated, so we let the user in rather than lock them out
        // of their own field data.
        const claim = await bootRace(claimSession(state.profile), 8000, {ok:true, offline:true});
        if(!claim.ok){
          // Another device holds the session → block this login
          const {auth:a, signOut} = window.__fb;
          _elsewhereShown = true;
          try{ await signOut(a); }catch(e){}
          renderActiveElsewhere();
          return;
        }
        saveLocalSession(state.user, state.profile);   // for the next offline launch
        await subscribeData();
        watchSessionLock();
      } else {
        renderNoProfile();
      }
    } else {
      const had = !!state.profile && !state.offlineSession;
      if(had) _keepDraft();
      state.user=null; state.profile=null;
      cleanupSubs();
      if(_forcedOut) return;                                  // forceLogoutElsewhere() draws its own screen
      if(_accessEndedInfo) renderAccessEnded(); else if(_elsewhereShown) renderActiveElsewhere(); else renderLogin();
      if(had && !_accessEndedInfo && !_elsewhereShown) _freshStart();
    }
  });
}

async function loadProfile(){
  const uid=state.user.uid;
  try{
    const{db,doc,getDoc}=window.__fb;
    const snap=await getDoc(doc(db,"users",uid));
    if(!state.user || state.user.uid!==uid) return;      // v342: someone else is signed in by now
    if(snap.exists()){
      state.profile=_nameTrim({uid:state.user.uid,...snap.data()});
    } else {
      state.profile=null;
    }
  } catch(e){
    console.error("Load profile error:",e);
    if(state.user && state.user.uid===uid) state.profile=null;
  }
  // One-time cleanup: remove OLD shared (non-per-user) date-range keys so a
  // previously-set global filter can't leak between accounts on this device.
  try{
    localStorage.removeItem("opt_period_from");
    localStorage.removeItem("opt_period_to");
  }catch(e){}
}

function cleanupSubs(){
  state.unsubs.forEach(u=>{try{u();}catch(e){}});
  state.unsubs=[];
}

// The single source of truth for "what data does this app hold". The live
// listeners, the backup and the restore all read this one list, so a collection
// added later is protected automatically instead of being quietly left out of
// every backup until the day someone needs one.
const SYNC_SUBS = [
    ["daily","daily"],["overtime","overtime"],["travel","travel"],["leaves","leaves"],
    ["projects","projects"],["locations","locations"],["users","users"],
    ["departments","departments"],
    ["branches","branches"],
    ["techWorkTypes","techWorkTypes"],
    ["requestStatuses","requestStatuses"],
    ["projectStatuses","projectStatuses"],
    ["techStatuses","techStatuses"],
    ["techCategories","techCategories"],
    ["devices","devices"],
    ["parts","parts"],
    ["quotes","quotes"],
    ["variations","variations"],
    ["expenses","expenses"],["invoices","invoices"],["advances","advances"],["expenseReports","expenseReports"],["risks","risks"],
    ["pmSchedules","pmSchedules"],
    ["workCategories","workCategories"],["workTasks","workTasks"],
    ["nametagEmployees","nametagEmployees"],
    ["employeePermissions","employeePermissions"],
    ["clientPermissions","clientPermissions"],
    ["deviceEditSuggestions","deviceEditSuggestions"],
    ["clients","clients"],
    ["clientRequests","clientRequests"],
    ["tasks","tasks"],
    ["notifications","notifications"],
    ["waContacts","waContacts"],
    ["emailContacts","emailContacts"],
    ["settings","settingsDocs"],
    ["systemTypes","systemTypes"],
    ["systemChecks","systemChecks"],
    ["incidents","incidents"],
    ["savedReports","savedReports"],
    ["vehicles","vehicles"],
    ["vehicleJobs","vehicleJobs"],
    ["publicShares","publicSharesMeta"],
    ["trash","trash"],
  ];;
// v288: evaluations are read through narrowed queries of their own
// (subscribeEvaluations), but they are backed up and restored like the rest.
// v292: drawings and their field marks likewise (subscribeDrawings, rules v69).
// Background files (drawingFiles) are large and stay out of backups.
// v315: QHSE / ISO records likewise (subscribeQhse, rules v70); their
// attachments (qhseFiles) stay out of backups like drawing files.
// v338: what the first screen needs before it opens (see subscribeData). Who
// the user is and what they may see, the projects, the settings and the work
// logs the Dashboard counts. Everything else arrives while the screen is up.
const BOOT_CORE_COLS = ["users","projects","settings","daily","tasks","clientRequests",
  "employeePermissions","clientPermissions","clients"];
const BOOT_QUIET_MS = 350;
const SYNC_COLLECTIONS = SYNC_SUBS.map(s=>s[0]).concat(["evaluations","evalSelf","drawings","drawingMarks","qhse"]);
// v284 — load only what this account may read. A client account never uses
// the HR, pricing or fleet collections, and rules v67 refuse them to it; the
// Recycle Bin is readable by admins only. Opening a listener the rules will
// refuse costs a round trip and printed a "blocked by Firestore rules" toast
// on every launch, so these are skipped and start as empty lists instead.
const SYNC_CLIENT_SKIP = ["overtime","travel","leaves","expenseReports","advances","expenses","invoices",
  "quotes","variations","risks","parts","employeePermissions","nametagEmployees","vehicles","vehicleJobs"];
// v356: a client's phone used to hold every company's projects, devices, work
// entries and requests and showed only its own. It now asks for its own alone,
// and rules v74 give it nothing else. Its client record and projects stand on
// its own profile (clientId, clientProjects: clientAccessSync below).
// Each entry below is one question; the answers are put together by id.
const CLIENT_STAFF_ROLES = ["admin","owner","hr","manager","support","it","employee"];   // whom a new request notifies
const CLIENT_WHOLE_COLS = ["requestStatuses","projectStatuses","emailContacts","settings"];
function clientSyncPlan(col, p){
  if(CLIENT_WHOLE_COLS.includes(col)) return null;                       // the whole list, as before
  const uid = (p && p.uid) || "", id = String((p && p.clientId) || "");
  const P = [...new Set((p && Array.isArray(p.clientProjects) ? p.clientProjects : []).filter(Boolean))];
  if(col==="users") return [{id:uid}, {w:["role","in",CLIENT_STAFF_ROLES]}];
  if(col==="notifications") return [{w:["toUid","==",uid]}];
  if(col==="clients" || col==="clientPermissions") return id ? [{id}] : [];
  if(col==="clientRequests" || col==="deviceEditSuggestions") return id ? [{w:["clientId","==",id]}] : [];
  if(col==="projects") return P.map(n => ({w:["name","==",n]}));
  if(col==="devices") return P.map(n => ({w:["project","==",n]}));
  if(col==="daily") return P.flatMap(n => [{w:["project","==",n]}, {w:["projects","array-contains",n]}]);   // an entry shared by projects names them in a list
  return [];
}
// What this account asks of one collection: null for the whole of it.
function syncPlanFor(col, p){
  const r = String((p && p.role) || "").toLowerCase().trim();
  if(r==="client") return clientSyncPlan(col, p);
  if(col==="notifications" && r!=="admin" && r!=="owner") return [{w:["toUid","==",(p && p.uid) || ""]}];
  return null;
}
function _planSubscribe(col, plan, handle, onErr){
  const {db, collection, doc, onSnapshot, query, where} = window.__fb, got = plan.map(() => null);
  let told = false;
  const publish = () => {
    if(got.some(g => !g)) return;
    const m = new Map(); got.forEach(g => g.rows.forEach(r => m.set(r.id, r)));
    handle([...m.values()], got.some(g => g.pend));
  };
  if(!plan.length){ setTimeout(() => handle([], false), 0); return () => {}; }
  const off = plan.map((q, i) => onSnapshot(q.w ? query(collection(db, col), where(...q.w)) : doc(db, col, q.id), {includeMetadataChanges:true}, snap => {
    const rows = [];
    if(q.w) snap.forEach(d => rows.push({id:d.id, ...d.data()})); else if(snap.exists()) rows.push({id:snap.id, ...snap.data()});
    got[i] = {rows, pend:!!(snap.metadata && snap.metadata.hasPendingWrites)};
    publish();
  }, e => { got[i] = {rows:[], pend:false}; if(!told){ told = true; onErr(e); } publish(); }));
  return () => off.forEach(u => { try{ u(); }catch(e){} });
}
Object.assign(window, {clientSyncPlan, syncPlanFor});
// ── v356: what a client account may read stands on its own profile ──
// The rules cannot search the client list for the record an account is linked to.
// So the app writes the record's id and projects on the account (users.clientId,
// users.clientProjects), which only an admin may do. It compares them whenever
// users or clients arrive on an admin's phone: linking, unlinking, a new project,
// a renamed one and a restored backup are all covered by the one place.
function clientAccessWants(users, clients){
  const L = (clients||[]).slice().sort((a,b)=>(a.name||"").localeCompare(b.name||"")), out = [];      // the order getMyClientRecord reads them in
  (users||[]).forEach(u=>{
    if(String(u.role||"").toLowerCase().trim()!=="client") return;
    const em=String(u.email||"").toLowerCase();
    const c=L.find(x=>(em && String(x.linkedUserEmail||"").toLowerCase()===em) || (u.id && x.linkedUserUid===u.id));
    const clientId=c?c.id:"", clientProjects=c?[...new Set((c.projects||[]).map(p=>String(p||"")).filter(Boolean))]:[];
    const now=Array.isArray(u.clientProjects)?u.clientProjects:null;
    if(u.clientId===clientId && now && now.length===clientProjects.length && now.every((p,i)=>p===clientProjects[i])) return;
    out.push({id:u.id, patch:{clientId, clientProjects}});
  });
  return out;
}
let _caT=null, _caBusy=false;
function clientAccessSync(){ clearTimeout(_caT); _caT=setTimeout(_clientAccessRun, 1200); }
async function _clientAccessRun(){
  const seen=window._loadedCols;
  if(_caBusy || !isAdmin() || isOffline() || !seen || !seen.has("users") || !seen.has("clients")) return;
  if(!clientAccessWants(state.users, state.clients).length) return;
  _caBusy=true;
  try{
    // an old copy on this phone must not take a project away: the server decides
    const {db, collection, doc, updateDoc, getDocsFromServer}=window.__fb;
    const [us,cs]=await Promise.all(["users","clients"].map(c=>getDocsFromServer(collection(db,c))));
    const rows=s=>{ const o=[]; s.forEach(d=>o.push({id:d.id, ...d.data()})); return o; };
    for(const w of clientAccessWants(rows(us), rows(cs))) await updateDoc(doc(db,"users",w.id), w.patch);
  }catch(e){
    console.error("client access:", e);
    if(/permission/i.test(String((e&&e.code)||""))) toast("⚠ A client's access could not be updated");
  }
  finally{ _caBusy=false; }
}
Object.assign(window,{clientAccessWants, clientAccessSync});
function syncSkipFor(role){
  const skip = role==="admin" ? [] : ["trash","publicShares"];     // v347: the live client pages too: only Clients (admin) uses them, and a client's phone held every other client's page
  return role==="client" ? skip.concat(SYNC_CLIENT_SKIP) : skip;
}
// ═══ v325 · Windowed sync of the big work logs ═══════════════════════════
// Until v324 every phone kept a live listener on the WHOLE daily, overtime
// and travel collections. After a break of more than 30 minutes Firestore
// re-sends (and bills) the full result again, so every launch re-downloaded
// the whole history, photos inside daily entries included.
// Now:
//   • the last WIN_DAYS days stay live (a listener, as before);
//   • the full history is read from the phone's own Firestore copy at launch
//     (no network, no billed reads) and from the server at most once a day
//     per phone, in the background, after the app is on screen — or at once
//     when this phone has no copy yet (a first sign-in);
//   • every write this phone makes to these collections re-reads the phone's
//     copy, so an edit or delete of an old record shows immediately.
// Nothing is hidden: screens, reports and backups still see every record.
// A record changed on ANOTHER phone shows here live if it is recent, and
// within a day (or on "Reload older records now") if it is older.
const WIN_COLS = ["daily","overtime","travel"];
const WIN_DAYS = 120;
const WIN_FULL_EVERY_MS = 24 * 3600 * 1000;
const _win = {};                       // col -> state of its windowed sync
function _winOK(){
  const F = window.__fb || {};
  return !!(F.query && F.where && F.getDocsFromCache && F.getDocsFromServer && F.getDoc);
}
function winSyncFor(col){
  try{ if(localStorage.getItem("girek-winsync-off")==="1") return false; }catch(e){}
  return WIN_COLS.includes(col) && _winOK();
}
function winCutoff(){ return _dateAdd(today(), -WIN_DAYS); }
function _winFullKey(col){
  const uid = (state.user && state.user.uid) || (state.profile && state.profile.uid) || "";
  return "girek-winfull-" + uid + "-" + col;
}
function winLastFull(col){ try{ return Number(localStorage.getItem(_winFullKey(col))) || 0; }catch(e){ return 0; } }
// TRUE once every windowed collection holds its full history on this phone.
// v342: "full" is a promise, not a guess. After a first sign-in on a weak link the
// full read can fail; the app then showed the last 120 days and called that
// everything, and a backup taken there was missing all the older work.
function winAllLoaded(){ return WIN_COLS.every(c => !_win[c] || _win[c].full); }
function _winSubscribe(col, handle, onErr){
  const F = window.__fb, {db, collection, onSnapshot, query, where, getDocsFromCache, getDocsFromServer, doc, getDoc} = F;
  // Every write path (fbSave, fbDelete, cascades that call updateDoc…) goes
  // through window.__fb, so one wrapper there tells the windowed sync.
  if(!F._winWrapped){
    F._winWrapped = true;
    ["setDoc","updateDoc","deleteDoc"].forEach(k => {
      const o = F[k]; if(typeof o !== "function") return;
      F[k] = function(ref, ...a){
        const r = o.call(this, ref, ...a);
        try{ const c = ref && ref.parent && ref.parent.id; if(c && _win[c]) winTouched(c); }catch(e){}
        return r;
      };
    });
  }
  const W = _win[col] = { base:new Map(), recent:new Map(), baseReady:false, recentReady:false,
                          pending:false, cutoff:winCutoff(), busy:null, timer:null, stopped:false, full:false, retry:null };
  // The app waits for the full history before the first paint of these
  // lists, so totals never jump from "last 120 days" to "all time"; if the
  // phone's copy is slow to answer, the live window shows after 4 seconds.
  const publish = () => {
    if(W.stopped || !(W.baseReady || W.forced)) return;
    const m = new Map(W.base);
    W.recent.forEach((v, id) => m.set(id, v));
    const items = [...m.values()];
    items.sort((a,b)=>(b.date||"").localeCompare(a.date||""));
    handle(items, W.pending);
  };
  const fill = snap => { const m = new Map(); snap.forEach(d => m.set(d.id, {id:d.id, ...d.data()})); return m; };
  // The whole collection from the server; marks the day so it runs once a day.
  W.fromServer = () => {
    if(W.busy) return W.busy;
    clearTimeout(W.retry);
    W.busy = getDocsFromServer(collection(db, col)).then(snap => {
      W.base = fill(snap); W.baseReady = true; W.full = true;
      try{ localStorage.setItem(_winFullKey(col), String(Date.now())); }catch(e){}
      publish(); return true;
    }).catch(e => { console.warn("Girêk: full read of " + col + " failed", e);
      if(!W.full && !W.stopped) W.retry = setTimeout(() => { if(!W.stopped) W.fromServer(); }, 60000);   // v342: until it has the older records once
      return false; })
      .finally(() => { W.busy = null; });
    return W.busy;
  };
  // The whole collection from this phone's copy: free and offline.
  W.fromCache = () => getDocsFromCache(collection(db, col)).then(snap => {
    W.base = fill(snap); W.baseReady = true; publish(); return snap.size;
  });
  W.fromCache().then(n => {
    const stale = Date.now() - winLastFull(col) > WIN_FULL_EVERY_MS;
    if(n && winLastFull(col)) W.full = true;      // this phone had the whole list once and keeps it
    if(!n) return W.fromServer().then(ok => { if(!ok){ W.baseReady = true; publish(); } });
    if(stale) setTimeout(() => { if(!W.stopped && (navigator.onLine !== false || !W.full)) W.fromServer(); }, 9000 + Math.random()*6000);
  }).catch(() => W.fromServer().then(ok => { if(!ok){ W.baseReady = true; publish(); } }));
  const unsub = onSnapshot(query(collection(db, col), where("date", ">=", W.cutoff)), {includeMetadataChanges:true}, snap => {
    W.recent = fill(snap);
    if(!W.recentReady){ W.recentReady = true; setTimeout(() => { if(!W.baseReady){ W.forced = true; publish(); } }, 4000); }
    W.pending = !!(snap.metadata && snap.metadata.hasPendingWrites);
    // A record that leaves the live window was deleted, or its date moved
    // earlier. One read of that record says which.
    snap.docChanges().forEach(ch => {
      if(ch.type !== "removed") return;
      const id = ch.doc.id;
      getDoc(doc(db, col, id)).then(d => {
        if(d.exists()) W.base.set(id, {id, ...d.data()}); else W.base.delete(id);
        publish();
      }).catch(() => {});
    });
    publish();
  }, onErr);
  return () => { W.stopped = true; clearTimeout(W.timer); clearTimeout(W.retry); try{ unsub(); }catch(e){} };
}
// After this phone writes to a windowed collection, re-read its own copy
// (no network): an edit or delete of a record older than the window has no
// live listener to report it.
function winTouched(col){
  const W = _win[col]; if(!W || W.stopped) return;
  clearTimeout(W.timer);
  W.timer = setTimeout(() => { W.fromCache().catch(()=>{}); }, 700);
}
// Settings › This Device: read the full history from the server now.
async function winReloadAll(){
  if(!WIN_COLS.some(c => _win[c])) return toast("All records are already live on this device");
  if(navigator.onLine === false) return toast("⚠ Offline — connect to reload older records");
  toast("Reloading older records…");
  const r = await Promise.all(WIN_COLS.filter(c => _win[c]).map(c => _win[c].fromServer()));
  toast(r.every(Boolean) ? "✓ Older records reloaded" : "⚠ Some records could not be reloaded — try again");
  try{ render(); }catch(e){}
}
Object.assign(window, {WIN_COLS, WIN_DAYS, winSyncFor, winCutoff, winLastFull, winAllLoaded, winTouched, winReloadAll, _winSubscribe});
Object.assign(window,{SYNC_SUBS, SYNC_COLLECTIONS});

async function subscribeData(){
  cleanupSubs();
  try{ window._accSig = _accessSig(state.profile); }catch(e){}
  const{db,collection,onSnapshot,doc}=window.__fb;
  state.initialized=false;
  renderRoot(`<div class="skel-page"><div class="skel-header"></div><div class="skel-body"><div class="skel skel-bar"></div><div class="skel skel-card"></div><div class="skel skel-card"></div><div class="skel skel-card tall"></div></div></div>`);

  // The single source of truth for "what data does this app hold". Backup and
  // restore read it too, so a collection added later is protected automatically
  // instead of being silently left out of every backup until someone notices.
  const subs = SYNC_SUBS;
  let firstCount=0;
  const firstSeen=new Set();
  window._totalCols = subs.length;
  // THE ETERNAL SPINNER (found in v155):
  // The gate waited for ALL ~30 collections to report before showing the app.
  // Online they all answer in a second. Offline, Firestore serves each one from
  // its local cache — but a collection that was never cached (a feature this
  // company does not use, or one added after the last online session) has
  // nothing to replay and simply never fires. One silent collection out of
  // thirty was enough to hang the launch forever, with no error anywhere.
  //
  // A deadline fixes it in general: after 6 seconds we show the app with
  // whatever has arrived. Late collections still stream in normally afterwards.
  clearTimeout(window._gateTimer);
  window._gateTimer = setTimeout(()=>{
    if(!state.initialized && state.profile){
      console.warn(`Girêk: opening with ${firstSeen.size}/${subs.length} collections — the rest will stream in.`);
      state.initialized=true;
      try{ renderApp(); }catch(e){ console.error(e); }
    }
  }, 6000);

  // v338: do not wait for every collection. As soon as the ones the first
  // screen depends on have arrived (from the phone's own copy, usually within
  // a fraction of a second), and the burst of cached snapshots has gone quiet
  // for a moment, the Dashboard opens. The others stream in and the screen
  // updates itself, exactly as late collections always have.
  const _core = BOOT_CORE_COLS.filter(c=>subs.some(x=>x[0]===c));
  let _quiet = null;
  const _openEarly = ()=>{
    if(state.initialized) return;
    if(!_core.every(c=>firstSeen.has(c))) return;
    clearTimeout(_quiet);
    _quiet = setTimeout(()=>{
      if(state.initialized) return;
      clearTimeout(window._gateTimer);
      window._bootEarlyOpen = {at:Date.now(), seen:firstSeen.size, total:subs.length};
      state.initialized=true;
      try{ renderApp(); }catch(e){ console.error(e); }
    }, BOOT_QUIET_MS);
  };
  window._bootOpenEarly = _openEarly;

  // Safety net: if collections haven't all loaded within 8 seconds (e.g. a missing
  // Firestore rule blocks one), show the app anyway so it never freezes on loading.
  setTimeout(()=>{
    if(!state.initialized && state.profile){
      console.warn("Init timeout — showing app with partial data");
      state.initialized=true;
      renderApp();
    }
  }, 8000);

  const _skipSync = new Set(syncSkipFor(getUserRole()));
  subs.forEach(([col,key])=>{
    if(_skipSync.has(col)){
      state[key] = [];
      firstSeen.add(col); firstCount = firstSeen.size;
      return;
    }
    // v325: one handler for both ways a collection arrives (the plain
    // listener, or the windowed sync of the big work logs below).
    const _handle=async(items,_pending)=>{
      if(typeof _nameTrim==="function") items.forEach(_nameTrim);   // v370
      if(col==="notifications"){ try{ _sysNotifyNew(items); }catch(e){} }
      if(col==="trash"){ try{ setTimeout(()=>{ if(typeof window._trashAutoPurge==="function") window._trashAutoPurge(); },1200); }catch(e){} }
      if(["daily","overtime","travel"].includes(col)){
        items.sort((a,b)=>(b.date||"").localeCompare(a.date||""));
      } else if(col==="users"){
        items.sort((a,b)=>(a.name||"").localeCompare(b.name||""));
      } else if(col==="workTasks"){
        items.sort((a,b)=>(a.name||"").localeCompare(b.name||""));
      } else {
        items.sort((a,b)=>(a.name||"").localeCompare(b.name||""));
      }
      state[key]=items;
      if((col==="users" || col==="clients") ) clientAccessSync();   // v356
      if(col==="notifications") updateNotifBell();
      if(typeof dwOnLive==="function") try{ dwOnLive(col); }catch(e){}   // v355: the fault map of an open drawing
      if(col==="daily" && typeof _entryNoCheck==="function") _entryNoCheck();   // v342
      if(col==="projects" && typeof prjOnProjects==="function") prjOnProjects();   // v359: filters follow a renamed project
      if(col==="projects" && typeof placeOnProjects==="function") placeOnProjects();   // v343: an open Areas & Sites list follows
      if(col==="users" && state.user){
        const me=items.find(x=>x.id===state.user.uid);
        if(me) state.profile={uid:state.user.uid,...me};
        if(state.profile && accessEnded()){ endAccess(); return; }
        if(!me && items.length) _checkAccountGone();                    // v342: asks the server before it closes anything
        if(me && window._accSig!=null && window._accSig!==_accessSig(state.profile)){   // v342: role or permissions changed
          window._accSig = null;
          try{ saveLocalSession(state.user, state.profile); }catch(e){}
          setTimeout(()=>{ if(state.user && state.profile) subscribeData(); }, 0);
          return;
        }
      }

      // Seed defaults on first run (admin only, if projects empty)
      // v342: an empty list is not proof of a first run. With a weak link Firestore
      // reports "nothing here" before the server has answered, and on a phone with
      // no copy yet the defaults were then written OVER the company's departments,
      // statuses and categories. seedIfFirstRun() asks the server first.
      if(col==="projects" && items.length===0 && isAdmin() && !state._seeded) seedIfFirstRun();

      firstSeen.add(col); firstCount=firstSeen.size;
      window._loadedCols = firstSeen;
      try{ noteSyncState(key, _pending); }catch(e){}
      if(firstCount>=subs.length && !state.initialized){
        clearTimeout(window._gateTimer);
        state.initialized=true;
        renderApp();
      } else if(state.initialized){
        scheduleRender();
      } else {
        _openEarly();
      }
      // Each incoming snapshot pushes the "settled" moment further out, so the
      // animation gate only opens once the stream has actually gone quiet.
      window._bootSettled=false;
      clearTimeout(window._settleTimer);
      window._settleTimer=setTimeout(()=>{ window._bootSettled=true; try{ if(state.profile && typeof updateNotifBell==="function") updateNotifBell(); }catch(e){} }, 1200);   // v347: the bell was counted before the records had come
    };
    const _onErr=(err)=>{
      console.error(`${col} sync error:`,err);
      // A permission error almost always means this collection has no rule yet.
      // Say so plainly, and remember it so the affected screen can explain too.
      const denied = /permission|insufficient/i.test((err&&(err.code||err.message))||"");
      window._syncDenied = window._syncDenied || {};
      if(denied) window._syncDenied[col] = true;
      toast(denied ? `⚠ "${col}" is blocked by Firestore rules` : `Sync error: ${col}`);
      // IMPORTANT: still count this collection so the app doesn't freeze on the
      // loading screen if one collection fails (e.g. missing Firestore rule).
      firstSeen.add(col); firstCount=firstSeen.size;
      if(firstCount>=subs.length && !state.initialized){
        clearTimeout(window._gateTimer);
        state.initialized=true;
        renderApp();
      } else { _openEarly(); }
    };
    const _plan = syncPlanFor(col, state.profile);      // v356
    if(_plan){ state.unsubs.push(_planSubscribe(col, _plan, _handle, _onErr)); return; }
    if(winSyncFor(col)){ state.unsubs.push(_winSubscribe(col, _handle, _onErr)); return; }
    const unsub=onSnapshot(collection(db,col),{includeMetadataChanges:true},(snap)=>{
      const items=[];
      snap.forEach(d=>items.push({id:d.id,...d.data()}));
      return _handle(items, snap.metadata && snap.metadata.hasPendingWrites);
    },_onErr);
    state.unsubs.push(unsub);
  });
  // v288: performance evaluations — each person reads only what rules v68 allow
  try{ if(typeof subscribeEvaluations==="function") subscribeEvaluations(); }catch(e){ console.warn(e); }
  // v292: ELV drawings — only for the people allowed to see them (rules v69)
  try{ if(typeof subscribeDrawings==="function") subscribeDrawings(); }catch(e){ console.warn(e); }
  try{ if(typeof subscribeQhse==="function") subscribeQhse(); }catch(e){ console.warn(e); }   // v315 (once its part is in)

  // The four single-doc settings listeners below repainted IMMEDIATELY and
  // independently. Saving one settings screen can touch several of them, so a
  // single action produced up to four full content rebuilds in a row. They now
  // go through scheduleRender(), the same coalescer the ~40 collection
  // listeners use, and a burst collapses into one paint.
  // WhatsApp settings (single doc)
  const waUnsub = onSnapshot(doc(db,"settings","whatsapp"),(snap)=>{
    state.waSettings = snap.exists() ? snap.data() : {
      enabledFields: ["employee","date","time","project","location","duration","resolutionText"],
      allowedRoles: ["admin"],
      triggers: ["daily","clientRequests"],
      messageHeader: "🔔 New Task — EJAF Operations",
    };
    if(state.initialized) scheduleRender();
  });
  state.unsubs.push(waUnsub);

  // Email settings (single doc)
  const emailUnsub = onSnapshot(doc(db,"settings","email"),(snap)=>{
    state.emailSettings = snap.exists() ? snap.data() : {
      enabled: false,
      serviceId: "", templateId: "", publicKey: "",
      enabledFields: ["employee","date","time","project","location","duration","resolutionText"],
      allowedRoles: ["admin"],
      triggers: ["daily","clientRequests"],
      subject: "New Task — EJAF Operations",
      autoSend: true, includeEmployees: false, includeClients: false, requestRecipients: [],
    };
    if(state.initialized) scheduleRender();
  });
  state.unsubs.push(emailUnsub);

  // Scheduled reports config
  const schedUnsub = onSnapshot(doc(db,"settings","scheduledReports"),(snap)=>{
    state.scheduledReports = snap.exists() ? snap.data() : {
      enabled: false,
      fromDate: "", toDate: "",
      sendTime: "23:30",
      sendDay: "1",
      recipients: [],
      subject: "EJAF Operations — Periodic Reports",
      message: "Please find attached the operations reports for the specified period.",
      reports: ["daily","hr","dashboard"],
      lastSent: "",
    };
    if(state.initialized) scheduleRender();
  });
  state.unsubs.push(schedUnsub);

  // Technical Report column selection (admin-controlled, shared)
  const techRepUnsub = onSnapshot(doc(db,"settings","techReport"),(snap)=>{
    state.techReportCols = snap.exists() ? (snap.data().columns || null) : null;
    if(state.initialized) scheduleRender();
  });
  state.unsubs.push(techRepUnsub);
}

// v342: the defaults are written only when the SERVER says that there are no
// projects and no departments. No answer (offline, weak link): nothing is written.
async function seedIfFirstRun(){
  if(state._seeded) return false;
  state._seeded=true;
  try{
    const{db,collection,getDocsFromServer}=window.__fb;
    for(const c of ["projects","departments"]){
      if((await getDocsFromServer(collection(db,c))).size>0) return false;
    }
  }catch(e){ state._seeded=false; return false; }       // asked again on the next empty answer
  await seedDefaults();
  return true;
}
async function seedDefaults(){
  const{db,doc,setDoc,collection,getDocsFromServer}=window.__fb;
  // v342: "no projects" must come from the server. With a weak connection
  // Firestore answers from an empty phone copy first; the starter lists were then
  // written over the company's own projects, departments and classifications.
  try{ if(typeof getDocsFromServer!=="function" || (await getDocsFromServer(collection(db,"projects"))).size){ return; } }
  catch(e){ state._seeded=false; return; }
  try{
    // Seed default departments
    const DEFAULT_DEPTS = [
      {id:"enterprise", name:"Enterprise", color:"#2E7D32"},
      {id:"security", name:"Security", color:"#E65100"},
      {id:"ejaf", name:"Ejaf", color:"#6A1B9A"},
    ];
    for(const d of DEFAULT_DEPTS){
      await setDoc(doc(db,"departments",d.id),{name:d.name,color:d.color});
    }
    // Seed default branch (Erbil)
    await setDoc(doc(db,"branches","erbil"),{name:"Erbil"});
    // Seed technical classification defaults (Work Types, Statuses, Categories)
    for(let i=0;i<WORK_TYPES.length;i++){
      await setDoc(doc(db,"techWorkTypes","wt_"+i),{name:WORK_TYPES[i], order:i});
    }
    for(let i=0;i<TASK_STATUSES.length;i++){
      await setDoc(doc(db,"techStatuses","ts_"+i),{name:TASK_STATUSES[i], order:i});
    }
    let ci=0;
    for(const cat of Object.keys(TASK_CATEGORIES)){
      await setDoc(doc(db,"techCategories","tc_"+ci),{name:cat, subcategories:TASK_CATEGORIES[cat], order:ci});
      ci++;
    }
    for(const p of DEFAULT_PROJECTS){
      await setDoc(doc(db,"projects",p.id),{name:p.name,dept:p.dept});
    }
    for(const l of DEFAULT_LOCATIONS){
      await setDoc(doc(db,"locations",l.id),{name:l.name});
    }
    // Seed default work categories
    const DEFAULT_WORK_CATEGORIES = [
      {id:"enterprise_wi", name:"Enterprise", color:"#2E7D32", icon:"🏢"},
      {id:"security_wi",   name:"Security",   color:"#E65100", icon:"🔒"},
    ];
    for(const wc of DEFAULT_WORK_CATEGORIES){
      await setDoc(doc(db,"workCategories",wc.id),{name:wc.name,color:wc.color,icon:wc.icon});
    }
    toast("Defaults loaded ✓");
  }catch(e){console.error(e);}
}

// ═══ WRITE ACKNOWLEDGEMENT (v171) ═══════════════════════════════
// Firestore's persistent cache applies a write locally at once, but the promise
// from setDoc()/deleteDoc() only settles when the SERVER acknowledges it. With
// no signal it never settles at all, so `await fbSave(...)` froze every form:
// no confirmation, the form never cleared, and technicians re-entered work that
// was already stored on the device — duplicate entries from a successful save.
//
// We now resolve as soon as the write is safely in the local cache and follow
// the server acknowledgement in the background. The pill in the header already
// counts unacknowledged writes (see noteSyncState), so the queue stays visible.
const LOCAL_ACK_MS = 1200;   // a healthy connection acks well inside this
window._lastWriteLocalOnly = false;
function _ackWrite(p){
  let raced = false;
  const tracked = p.then(
    ()=>{ if(raced) paintSyncPill(); return "synced"; },
    (e)=>{
      // A failure that lands AFTER the caller moved on has nobody left to
      // report it, so surface it here.
      if(raced){ window._saveFailAt = Date.now(); toast("⚠ A queued change could not sync: " + ((e&&e.message)||e)); }
      throw e;
    });
  tracked.catch(()=>{});   // late rejections are handled above, never "unhandled"
  // When the device already knows it is offline there is nothing to wait for:
  // confirm the moment the write is in the local cache. The wait only exists
  // for the ambiguous case — "online" but on a weak link or a captive portal.
  const wait = isOffline() ? 0 : LOCAL_ACK_MS;
  return Promise.race([
    tracked,
    new Promise(res=>setTimeout(()=>{ raced = true; res("local"); }, wait))
  ]);
}

Object.assign(window,{_ackWrite,LOCAL_ACK_MS});

// A copy of a record, minus its id. Every save that names its target id
// explicitly and then spreads a form object used to let the FORM's id win,
// because a spread after a property overrides it. A form built from an
// existing record carries that record's id, so a save meant to create a new
// document silently overwrote the old one. Spreading through this makes the
// explicit id the only one that can reach the write.
function _withoutId(o){
  if(!o || typeof o !== "object" || Array.isArray(o)) return o;
  // Screen-only state rides along on the form object and must not reach the
  // database either: which allocation boxes were typed, and the per-project
  // resolution tabs.
  const {id, _allocTyped, projRes, resProj, resMode, projBlocks, _draftAt, _draftUid, _imagesDropped, ...rest} = o;
  return rest;
}
window._withoutId = _withoutId;

// v324: Firestore refuses a whole record when any field is undefined ("Save
// failed: Unsupported field value: undefined"). A field left undefined by a form
// is simply not written; undefined inside a list is written as null. Only
// plain objects and lists are looked into, never Firestore's own values.
function _fsClean(v){
  if(Array.isArray(v)) return v.map(x => x === undefined ? null : _fsClean(x));
  if(v && typeof v === "object" && Object.getPrototypeOf(v) === Object.prototype){
    const o = {};
    for(const k in v){ if(v[k] !== undefined) o[k] = _fsClean(v[k]); }
    return o;
  }
  return v;
}
async function fbSave(col,item){
  // v370: a settings page is saved as a whole. Before the settings had reached this phone (a new
  // phone, a weak signal), one switch wrote the page without its holidays, rates or lists.
  if(col==="settings" && window._loadedCols && !window._loadedCols.has("settings")){
    window._saveFailAt=Date.now(); toast("\u26a0 Not saved: the settings have not reached this phone yet. Try again in a moment",6000); return;
  }
  try{
    const{db,doc,setDoc}=window.__fb;
    const id=item.id||(Date.now().toString(36)+Math.random().toString(36).slice(2,6));
    let data=_fsClean({...item});delete data.id;
    if(typeof prjOnSave==="function") data=prjOnSave(col,id,data);    // v359: nor a former project name; before the areas, which are found by it
    if(typeof placeOnSave==="function") data=placeOnSave(col,data);   // v343: a former area or site name never goes back in
    const how = await _ackWrite(setDoc(doc(db,col,id),data));
    window._lastWriteLocalOnly = (how === "local");
    return how;
  }catch(e){console.error(e);window._saveFailAt=Date.now();toast("Save failed: "+e.message);}
}

// v342: two people with the same record open. A form holds the record as it was
// when it was opened, and saving wrote all of it back: what the other person had
// changed meanwhile (a new IP, a closed incident, a finished PM round) was lost
// without a word. editOpened() keeps that first copy; editMerge() gives the
// fields nobody changed in this form their present value. A field changed on
// both sides keeps the value saved last. `shown` = the form's copy where it
// differs from the stored record.
const _edWas = {};
function editOpened(col, rec, shown){
  if(rec && rec.id && typeof seenAdd==="function"){ if(col==="users") seenProfile("employee", rec.employeeName||rec.name); else seenAdd(col, rec.id); }   // v343: Last opened
  _edWas[col] = JSON.parse(JSON.stringify({raw:rec||{}, shown:shown||rec||{}})); }
function editMerge(col, item){
  const w = _edWas[col], cur = item.id && (state[col]||[]).find(x=>x.id===item.id);
  if(!w || !cur || w.raw.id !== item.id) return item;
  const v = x => x ? JSON.stringify(x) : "", out = {...item};
  Object.keys(item).forEach(k=>{
    if(v(cur[k]) !== v(w.raw[k]) && (v(item[k]) === v(w.shown[k]) || v(item[k]) === v(w.raw[k]))) out[k] = cur[k];
  });
  return out;
}
Object.assign(window,{editOpened, editMerge});

// ═══ v284 · Delete with Undo ═══════════════════════════════════════════
// Every delete already leaves a copy in the Recycle Bin for 30 days, so the
// "Delete?" question only added a tap to every delete without catching a
// wrong one any better. The record now goes at once and an "Undo" stays on
// screen for five seconds: it puts the record back exactly as it was and
// removes its bin copy (rules v67 let whoever deleted it do that, and only
// once the record exists again). Only the latest delete can be undone; any
// earlier one is still in the Recycle Bin.
const UNDO_MS = 5000;
let _undoBuf = null, _undoTimer = null;
function _undoBarEl(){
  let bar = document.getElementById("undoBar");
  if(!bar){
    bar = document.createElement("div");
    bar.id = "undoBar"; bar.setAttribute("role","status"); bar.setAttribute("aria-live","polite");
    document.body.appendChild(bar);
  }
  return bar;
}
function hideUndoBar(){
  clearTimeout(_undoTimer); _undoTimer = null; _undoBuf = null;
  const bar = document.getElementById("undoBar");
  if(bar) bar.classList.remove("show","run");
}
function showUndoBar(msg, ms){      // ms: how long it stays (v389: longer after several at once)
  const bar = _undoBarEl();
  bar.innerHTML = `<span class="ub-msg">${escapeHtml(msg)}</span><button type="button" class="ub-btn" onclick="undoLastDelete()">Undo</button>`;
  bar.classList.remove("show","run"); void bar.offsetWidth; bar.classList.add("show","run");
  const t = document.getElementById("toast"); if(t) t.classList.remove("show");
  clearTimeout(_undoTimer); if(bar.style && bar.style.setProperty) bar.style.setProperty("--ub-ms", (ms || UNDO_MS) + "ms");
  _undoTimer = setTimeout(hideUndoBar, ms || UNDO_MS);
}
// onUndo (v288, optional): runs after the record is back — for a record that
// takes a companion with it (an evaluation and its self-assessment).
async function deleteWithUndo(col, id, msg, onUndo){
  const rec = (state[col]||[]).find(x=>x.id===id);
  window._lastTrashId = null;
  const how = await fbDelete(col, id);
  if(!how) return false;                       // fbDelete has already said why
  if(!rec){ toast((msg||"Deleted")+" \u2713"); return true; }
  const tid = window._lastTrashId;
  _undoBuf = {col, id, data:_withoutId({...rec}), trashId:(tid && tid.indexOf(col+"_"+id+"_")===0) ? tid : null,
              onUndo:(typeof onUndo==="function") ? onUndo : null};
  showUndoBar(msg||"Deleted");
  return true;
}
window.undoLastDelete = async function(){
  const u = _undoBuf; hideUndoBar();
  if(!u) return toast("Nothing to undo");
  let data = u.data, note = "";
  // Only a reviewer may put back an entry that was already approved (rules
  // v67); anyone else's undo returns it to the review queue, and says so.
  if(u.col==="daily" && !isHR() && String(data.approval||"")==="approved"){
    data = {...data, approval:"submitted", approvalNote:""}; note = " \u2014 sent for review again";
  }
  try{
    const {db, doc, setDoc, deleteDoc} = window.__fb;
    const how = await _ackWrite(setDoc(doc(db,u.col,u.id), data));
    window._lastWriteLocalOnly = (how === "local");
    if(u.trashId){ try{ await _ackWrite(deleteDoc(doc(db,"trash",u.trashId))); }catch(e){ /* the bin copy stays — harmless */ } }
    if(u.onUndo){ try{ const more = await u.onUndo(); if(typeof more === "string") note += more; }catch(e){ console.warn("undo follow-up:", e); } }
    saveToast("\u21BA Restored"+note+" \u2713");
  }catch(e){
    toast("\u26a0 Could not undo: "+((e&&e.message)||e)+" \u2014 an admin can restore it from the Recycle Bin");
  }
};
Object.assign(window,{deleteWithUndo, hideUndoBar});

// v356: a document holds 1 MiB at most, and the copy in the bin is a little larger
// than the record (who deleted it, and when).
function _binTooBig(data){
  try{ return new TextEncoder().encode(JSON.stringify(data)).length > 1040000; }catch(e){ return false; }
}
async function fbDelete(col,id,out){      // v389: out.tid: its copy in the bin, for who deletes several at once
  let binId=null;
  try{
    const{db,doc,deleteDoc,getDoc,setDoc}=window.__fb;
    // ── Recycle Bin: every delete is recoverable for 30 days ──
    if(col!=="trash" && col!=="notifications"){
      // v356: no copy in the bin, no delete. A failed copy was only written to the
      // console and the record went for good, while the app promised 30 days.
      try{
        const snap=await getDoc(doc(db,col,id));
        if(snap.exists() && _binTooBig(snap.data())){
          if(!await uiConfirm("This record is too large for the Recycle Bin (it holds up to 1 MB).\n\nDelete it for good? It cannot be brought back.", {okText:"Delete for good", danger:true})) return;
        } else if(snap.exists()){
          const _tid = `${col}_${id}_${Date.now()}`;
          await _ackWrite(setDoc(doc(db,"trash", _tid),{
            origCol:col, origId:id, data:snap.data(),
            deletedAt:new Date().toISOString(),
            deletedBy:(state.profile&&state.profile.uid)||"",
            deletedByName:(state.profile&&(state.profile.name||state.profile.email))||"",
          }));
          window._lastTrashId = binId = _tid;    // v284: lets "Undo" remove this bin copy
          if(out) out.tid = _tid;
        }
      }catch(e){
        console.error("trash copy failed",e); window._saveFailAt=Date.now(); window._lastTrashId=null;
        toast("⚠ Not deleted: no copy could be kept in the Recycle Bin ("+((e&&e.message)||e)+")");
        return;
      }
    }
    const how = await _ackWrite(deleteDoc(doc(db,col,id)));
    window._lastWriteLocalOnly = (how === "local");
    return how;
  }catch(e){
    console.error(e);window._saveFailAt=Date.now();toast("Delete failed: "+((e&&e.message)||e));   // v342: with the reason, as a save gives it
    // v342: the record is still there, so its copy leaves the Recycle Bin again
    // (emptying the bin would have removed a living drawing's files with it).
    if(binId){ try{ const{db,doc,deleteDoc}=window.__fb; _ackWrite(deleteDoc(doc(db,"trash",binId))).catch(()=>{}); }catch(_){} window._lastTrashId=null; }
  }
}

async function doSignIn(email,password){
  try{
    const{auth,signInWithEmailAndPassword}=window.__fb;
    await signInWithEmailAndPassword(auth,email,password);
  }catch(e){
    let msg="Sign in failed";
    if(e.code==="auth/invalid-credential"||e.code==="auth/wrong-password"||e.code==="auth/user-not-found")msg="Invalid email or password";
    if(e.code==="auth/invalid-email")msg="Invalid email format";
    if(e.code==="auth/network-request-failed")msg="No connection — signing in for the first time needs internet. If you have signed in before on this device, close and reopen the app.";
    return msg;
  }
  return null;
}

async function doSignOut(){
  // v342: without a connection a sign-out costs more than people expect.
  if(isOffline()){
    const p=state.profile||{}, r=String(p.role||"").toLowerCase();
    const one=!!state.profile && r!=="admin" && r!=="owner" && p.allowMultiDevice!==true;
    if(!await uiConfirm("Sign out without a connection?\n\nNobody can sign in on this phone again until it is online."
      + (one ? "\n\nYour account also stays tied to this phone until you sign in here once more, so another phone will say \u201cActive on Another Device\u201d. An admin can free it in Users." : ""),
      {okText:"Sign out", danger:true})) return;
  }
  clearLocalSession();
  try{
    const{auth,signOut}=window.__fb;
    try{ if(typeof pushForget === "function") await bootRace(pushForget(), 3000, null); }catch(e){}   // v339: the next person on this phone gets no push meant for this one
    await bootRace(releaseSession(), 4000, null);  // v339: freeing the claim never blocks the sign-out (offline)
    if(state._sessionUnsub){ try{state._sessionUnsub();}catch(e){} state._sessionUnsub=null; }
    cleanupSubs();
    await bootRace(signOut(auth), 6000, null);
  }catch(e){console.error(e);}
  // v342: also when Firebase says nothing (a session opened from this phone's copy)
  _keepDraft();
  state.user=null; state.profile=null;
  renderLogin();
  _freshStart();
}
window.doSignOut=doSignOut;

// ═══════════════════════════════════════════════════════════════════════
//  RENDERING
// ═══════════════════════════════════════════════════════════════════════
function renderRoot(html){$("root").innerHTML=html;}

function showSetupNeeded(){
  renderRoot(`
    <div class="setup-needed">
      <div class="login-logo"><img src="data:image/png;base64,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" alt="EJAF Technology" style="width:100%;height:100%;object-fit:cover;border-radius:16px"></div>
      <h2>Firebase Setup Required</h2>
      <p>Open <code>index.html</code> and replace the <code>firebaseConfig</code> block with your Firebase keys.<br><br>
      See <strong>FIREBASE_SETUP.md</strong> for the full step-by-step guide.</p>
    </div>
  `);
}

function renderLogin(){
  _outsideOff();
  renderRoot(`
    <div class="login-bg">
      <div class="login-card">
        <div class="login-logo"><img src="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAMAAAADACAYAAABS3GwHAAAjkklEQVR4nO2deZQkVZ3vP/dGRK6VtVd1d3V3VXVDN8vAIIqiMOgwKiPoGcdtHuOGM/oc9YjHUWccx/Wo7+FzHcd3eMM8BRT1KMroQwUBBQHZ971puukVmt5qz6zMWO59f0REVnV3LZlZlVldnfdzgOZkx3Ij4ve9y+/+7u8K60VfY4nRS10Aw5IjlurG9hLc0xi84XAOt4mGCaJRAjBGb6iG6fZSVzHUWwDG8A0LJbahugihXgIwhm9YbOoihMUWgDF8Q71ZVCEslgCM4RsazaIIQS5iQQyGpWBB9rdQARjjNxwN1GyHtXaBjOEbjjZq6hLV0gIY4zcczVRln9UKwBi/YTlQsZ1WIwBj/IblREX2WqkAjPEbliPz2u1iuEENhmVLJQIwtb9hOTOn/c4nAGP8hmOBWe14LgEY4zccS8xoz2YMYGhqZhOAqf0NxyJH2LVpAQxNzUwCMLW/4VjmEPs2LYChqTlcAKb2NzQDZTs3LYChqZkuAFP7G5oJDaYFMDQ5RgCGpiYWgOn+GJoRbVoAQ1NjBGBoaowADE2NxPT/DU2MaQEMTY0RgKGpMQIwNDVGAIamxgjA0NQYARiaGiMAQ1NjBGBoaowADE2NEYChqTECMDQ1RgCGpsYIwNDUGAEYmhojAENTYwRgaGqMAAxNTa0bZVeFlAIpqtq/eFHQWhOo+Re8CSGw5MLLp4EgUFWdY1uNqYMCpdG6+sV/jSrf4VT67RZK/QUgBF7eBdcP9/BuxALM+D6OhZVNzH1PAb4X4OdLCy+fJbFakhUfrrWmNFyAGgyzYuJnyiSwEnZV91JKUxqrc/kOp5pvtwjUVQBSCvxJj7e+4SRecWofvlINaQmU0tiW4LEtB/j+fz2OnbRRM3zEsHw+f3JiF3//xlPxla6pfFprpBTsHSrwzavuByXCDzkLQkAQaHIZh0988CwyqbB8Yq6TakRpjS0FV/3mSR55fC922kbN00gJAYGvaW9L8vGLzybpWGg95yMtXnmjb/fEtoNc8bNHsZJOTS1XpdRXAEKgiz5v+ouNvP2Ck+t5qxm56e5tXPmThxApZ8ZaTAiBdn1OXNfBxy46c8H323Nggm9d9QCKubMNCCHQns+ale189h/OXvB9K2H/cIGH79+NzCRQzK0AgUCrgLasw6ffd1ZDync4tz2wk8t//BAy5RDUsRVoQBcIxgsufqDwA9WQPmUQKCxLMpZ3w+psnvK5bli2QOmaxgJKhS3A0GixouMFAnzFqp4WgkATKIVchDHITMTvfHBNe9UuD6U1o/kS2ZQTtgANaAKCQGNZgpGJCr7dItCwQXBs+I0QgAAsS1ZszEKE5RKiRgGIUACWVfn9CDT9q1qxLIFG1O29CMJybezvAMeasSs4F7YlsS3ZMAEIQgEshlOiEowbdKnQmsFVrXW/jYi+8NpVbaSySYJANaQvv1wwAlgqJBy3tr3ut4kH1iu7MnR1pFC+akxVvkwwAlgCAqUhaTHY1waEg+J6IUQ4/m/JJFnTmwNfGfufhhFAgxECAqVIZxKs6mkt/1ZPVOT3PL6/DfxgSSYlj1aMABqOQPuazvYUvZ3p6Jf6GmQ87D2+vwsaMLu6nDACaDChByhgRWeWlkxy6rcGcHx/O0hhsiFPwwigwQgRzgEM9LUANCTeJR5jrOtrg4SFMq1AGSOABiMAAs36NR0AdZ3mL98zamH6+3JkWxOhK9QMA4AGTYQtFkprVDB/UEoQqDAy82it6YQue4Aacrvoha3oytLX3cIz20YQlo1uYGco/ibzH6fRiIZ9u2UkgDBQTdrzV13xrGpbS7KxkYwVoLUGW9IfTYLVXhHris8WIgzXSNgOa1e28swzBxEpu6Fbo1gVznTbVvhne4O+3bIQQBhrA7c/sJ1rbniKZDoxZw2hdfgiN+8YRSadqqf/60mgNCJps2ZFDqhtDsD1fSwhsCyr4nOU1kgE69e0cXOgovvW972EEtVoDV+78i727J/AsecOxwi/nWbrrnFkov7fbnkIQGskkrsefZ5vf/126GqBShaeOBIrm2hIP7sShBD4gaI9l2B1byyAys9XOmwFt+48QEdblpVduapjdNavbW9cq6gBIVBa8+0fPcTzT+2HtFOZK9aWWC2Juhd1WQggJpN2sLuzJDsy+BUIoFGriipFCMALWNHdRnd7Jv614vN1ZO2PbznIScdZoQCobB1BfMSJg51giYZXCp3tafZ1ZnHSdkVeqGNnRdgiopTG9xVWFFq93Ag9QIq+nhyWJcs1eqXENvvMjhH6eqNAugqHAmVX6JoORCpRUQO6mATRNxOBOqrcsMYN2kCEEFEYdNj90TUawtbdI4xNlMJrVHzv8M++nhY62pIEQWBcoRgBNB6tymHQ1Zp/XIvv3DPGaCSAijvJ0bldbWlWdmejoDijACOARiME69a013RqvEZkz/48I2NVtgCEXUjLkgysMlGhMUYADUQpDQmL9ZEAqqmBdXS80oq9Q3mGxypbfnnI/aPWYsNgZygAszTGCKBRhCFAmmQmwaqe6l2gcVU/ni8xPFpidMKtuSwb1nY2JsXDMsAIoGEItK/oakvR25mJfqnSBQqMjJUICi6jE9W3APHdjlvTBrY8qiYIlwojgAYRhkErersy5LKJqd8qJDbVg6OT4AYMj4djgGpEFHe5Bla3YmechrtCj0aW1TyAECLM9mDJeQd/SqmjKgwoDIMO6F/RgoiCvarKfBA9y4GRSfA1o+NudN1qyhD+ubo3R1d7ir0HJrEdqyGTYpaU5W8nxNz3a+S3W1YCKJU8gpECBSuMqZ8VAaQTWLZsaMDXXJTDoKOF8KHRVTMIDo/fPxSmKoznAaoZSAsRzgC3taTpX9nK3j0TiIRVZ2MLLz46PkkwkicozRMKITSkkw37dstCAGFNqfmrczfSd2ULTsKetdbSGiwh+Oyld/L05oPYqZnTIi4JQjO4umNBl9g3PAkCxiaKBEphSVlFXGhoe5aAgb5W7rt/d12D4kJtCqSAyz53HiPjpSgqdLZvF7aKX7j0Lp58+gB2ygTDAZQ/0saBbjYOdFd0znd+8jCb/H0I0diw39nQGrAkA3EmiBqvs39oEmSY9a5Q9MhlorDhCluCuOVZv7YdlG6IM0gIOP/PNlR8/H9c/RhPPLGPBgSsLg8BhIRRhWqejxYHjPl+g1KZVYjSYRh0/4pwKWSts7AHhsfBshjP+4znS+QyyapagJgN/e1hd6NBxOnZ5yqn0hohBJ6vGuamXUYCCJPtynnSD+roJR5Fth9lg1a05BKs7Gkp/1bdNcIT9g0XwJYUiiVGx4v09bRWszamfJ0N/Z01pUqslbAbO3chRRQc2MhvZ9ygDUBEcwAruzL0dFQfBg1TYRD7h4tgSUolxUjkCarGhGPjGuhrI51L4Td5SIQRQAMQAvAD+npzOLYVtVKVnz89DGJ0vAS2BF8xMl6aOqDSskTC6+3M0tOZRgeKZp4WNgJoAOUw6JVhFGjV8fDR4ZNFn7G8i7AEBIrh8WL015VfL0yVqMmkHNb0ZsFTNCgR81GJEUCjUIqBvtrCoOMz8gWXibyHlBKUZrjC/QiOLEp4vfVrO5o+LNoIoFEIwbq+2tKhx4IZK4Suz9iVfnCkNgHE19s40Am6ueMhjAAagNJAQpbXAVRd40YWOzbh4roBQoaf7eBYoabyxHff0N8BFYSVHMsYAdSZMBWoIpFJsqa3tmzQsYGOjJfQcZ9dwNDIZPkeVZUpKsBgXyskmztVohFAvRECFSg625I1hUHDVCj00GgB/CC6rix3gapuUaLD165sI5dLhovVm3QYsKwmwnQ0EzzfMXHQ19FA6AJVrOjK0tqysGzQB0YmpwLJLMHwWNQCVHnB+PgVXVlW9WQY3zKMsJy6pkoMlJp39K+0Rjf42y0rAYTh0JV97KXa4fxwYgGs7s0ihCgHsNXCwZEi6Oj5pWB03K0pIC5eH2xbkoFVbWzedDDcSyyoqVgVUckzx3nunAZG8S4LAcSx89f/8Rkuv/oRktnkrC2BJpw13bRtCJls3FT/bAgEKMX6NWEQ3EKKMzwaDXq1BikYL3gUij65TKKqcAiYSpV43NoObgri9cGL+67iGD2lNf/0jZvZvWccOyFndTxpNJYQPLF1CNmgKN5lIYA4gvHxLQf4+Y8fqiw1YsbBsuXRsShGT6VDXwhDYy6IyEylJD/pUph0QwHUFBJHKMw6vySt4eobn2Z3pakRG/jtloUAYtJJG7sjQ6I9TTCPAIKjZEWYRoMtGFzdDtQWdBB38YfHiuEOLzrcl7hQChgveKzoqt78D3GF2vV3hbbnkrzQnsFO27MmBIufoZHfblkJQGmNHyyv1IhKgUjarI2yQdcyAo4HraPjRYj7+wLckj8tQRZVKSC+5nFrO7DSzrwVykIJlDapEZuNMAxak80mwmxs1OYBivOHjk5EXSANUgq0FzBWjgeqvmwQpUpsTxH41QXoHSsYAdSRMAw6oLczTU+tcwDRn54fMJ53IfJuxXuNDY1PGxhXU7bI2jva0qzqyYIfNGVMkBFAHSm7QFfkSDp21bn8gbICCiWPiYIbjQGi3o6Cg8O1tQAQbTwiBP0rc5EAarjIMscIoI6EYdCq9jBopkKdJ/IlJiZdkNMWlWvN/uHJmssXuxlPGOyEoLJ9Bo41jADqjZraEK+mmdY4JWLBo1gKDrF/hODgSO0CiNkw0NW0a2KMAKh9gXplF6e8DqAWyqHQEy6eFyDF9I2uBcNjcYa4mooGECbrdZozVaIRAIsXNlG2nyhaU2kNjpw2B1C70EYniuBNBa2Fk2GCkThL9ALcqwOrWnGy4caDzdYQNLUABGEmgjhIbaGzL1ofmvojCDRO1gkHmdQYBBeVaWzCDfvpZQVokDAUtQC1LGuMr9XX00J3ewrlq6MqlUwjaGoBSCnQgeb4OF3hAq+nlC5rSBCFQbem6O2M5wCqN664TMPjJZgmLg1gifJEWC3XFtGcQi6bDLdt8prPE7SsBCCFwLZkxf9OTz4rRNjVsW2BbQkcWzI54ZLqTPG2804sX38hhElddfl++IoVnZlww24WVrmOjBUPbaE0ICTj+RIl1w9/qkHBSoUzwIN97eCrBb+D5cayCoUolnz8kQK+FJXtE2xLrHSYitz3FX4+8phoARJ6V2S57MuvZ8NAV7QZ98I+vh+oyEcvomlgRV9vFiklSqlwMXuNjE6UDmmiNHFEqEu+6JJM1PYp40seH6VKbDaWhQDimvz1r9xA12V/g5OYO1Q2jHUXPLRpL9+68j5AcsL6Dj727jMYHiuhlKZ/ZY7XnrWO3s7sgo0/LokfqDD4x7bK+wHEA2ClF9bcjo6VjmhChBRMFDzGJ1w6WzMV7xk8E8f3ty+z/sDisCwEEPdvT1rfzUnrK0uOC7B2ZZZvfvceELCyO8P733r6EccsRs0f4/t+KIAYrUPDWgBxyYYniof4OuN4oGLJZ2S8yADUFBE9FRTXDgmr6TxBy0IAMXFy3PkIAoVlyXLwGAI8X0ddlClPiiXFohk/QMnToKeST2ELBleF6wBqvUtc1pHRSRDikMk0KQVBSZUHwrV0YKZSJbaTzaUoFH1su3magmUlgEqS40JobNYsg+DpAlg0ogU7xVIAKl5yCCRs1qysPQx6+mkj46XQ1znNygWAr8qTYXE5qrp+OVVihhVdaZ7dMYpwmkcAzfOkdSS2yfFCCVSYaS0IFJlsIoy0pHYPULw3wljBK68FOOTvpmWIq7UF0FqTSjisWZFrukxxRgCLhAZeOJCHIByc6kDR05Git6O2MGiYcmu6niI/6R7RAsQH1bJn8HSCqFu5bnVrGBW6oKstL4wAFoFomMHDm/aBiEzdU6zpzZFKOrWFQU9jsuSRn/TCUOjD/1JHO0cuAicMdla128yxgBHAAom9MYWiy+/v3QHpaP+yQNG/KowCVarW5YahuReKPpPFIIp3OEwCQnCwxiS5h7NhoAusoyenUiMwAlggQdTnv+Z3T7Nzy0ESqbDGR2n6a84GHRLbYWHSo1QKZp6lFaKcLqXWOYCpVIltiJRNzXpdhhgBLIB4RVV+0uWLl96BTCamak8B66J1AAslP+lRiuJ0DomGiPIDDY3FKRJru37sLFu9ooVcazJKONAc3SAjgBoJAg2Ek2gf+vKNbNl8ADvtTAXE2YLB1VEy3BqNqexdyrvoGdbsxgFxQ6NRRGitcxrRdXs6svR1Z9F+0Cz2bwRQCVqHk3Bxag+lVJiiUQgu/h838IOrHybRniEIFGEMnMLOJspjgJrHlFF1P14oRe7Jw/8ekJLRiRKeX3tAXDhvEaZKXLe6DbzmCYtuyESYUpogUGUDqTdxjpvps8ZaR7E6FU2EifgfpAx3LRTxD9ET3P7ATj797Vu5/c4dJNoyU3l1BChf0dmeoqstTOClNTUNLOPcRyPjpXCC7bBix4tiJiY9xvMebS2yZieOH82eD65uh2nZooNAl5+h6rTuOo4JrGfa3YVRfwFoTTadCGdmG5SwNr5PS9Yp9yNsW9a88qvk+hwYmWTb7hHufvQ5rrv1WW65byd4ulzzxwghwAtYsyJXXgew0OdwXX/aovXpphSOAQqT3oLfb3zui07sJV69LISgNZuo+ZpT1wb7KG1RhPWir9VNnEIIlOvzshf1sXGgo2F56LUO43x27xvn1vt2gxb0dKU5/+xB1Dx1UaDCWq/kekwUfIbHCwyNljgwPMnYaAmKPtgWdjaBFFOTSDFCgPIUPT0Zznv5QBi1OoP3stLnsC3Bk1sP8uDje5EJ+4iWRBMOYi84Zx1t2UTN63rje217fow77t8NlkU2bXPBOYM4tebpjBpNpQXX3/4so+NuuAipphLWh7oKILwDBJMeeAE1W0Kt2BZWJmwFgkBBIdxXtxw1OX0NbzmMJlKoiPtAIkxGZUscS4YfMBoPzIqAwI/vtwjPnLCxU86c3agg77Io/stp70xpjc6XFuWTiWxyUQMPF4sGdIHAySSWZKXR9OhR25ZY7Zl5zgjR8X919P867BQorVFBBdagq7vffFQSBZtoTS3K+Gr6vaQQWG2ZRbluEMzX9i4NDRsEL/XjlwfBx+j96pXctt5Jc5ca4wY1NDVGAIampiFdICHEIYtTphMoPevgTogj95bS6GgWdm6kENGAlbI3Yr6NFyxLopU+xJMSl2G+7kz8jIc/jxACGe0NNh/xNTQatIh86JVtFmFZ4bNWm3/UskSYxXraSrY5B/iHIWX4fOUIEBF1eecotG3JI46RUkTfqLFd5foLQAh818cfLwJiKvBERe7BbAIr6Rw5hSk0fgD+SB6mG7wtsNrSc3ompCXxJj3Il8CKYugDDW0prNk2YBPgjk5CwsZKWtExAj9Q+GMFREvkxZjlXN/z8fMu5FKhkKIJN9/1wfWxWpJzl1kKPFeF78kSIHRY5pYUTmKevXyFwB0rhe8mlah4OlhKgTtaDD10tgBfQcLByc2+B9t0LEvgFlzIe+H5mtATlUlgpR2YQfMaQWk4D5kklmOhlUZaAq/ggR9g5VJ137JpOnUVgJQCv+Dx0tNXcfHfnk6gYbLooTVk0g6WgP+85lHuuGcXTiZRVr8QgsBTrF6R5Z8/+edh5rbIt7/9+RE+f+lds6YYkVLijRc5/vhOLn7HSzh5fSd+oHj4qQN864f3c3CoiLDFIe84vJ/PJz98Frc9sIu773sOJ5PEd31W9Wb58MVn8bUr7mN0wivXtIc846THaX/Sy3veeApfvfwe9u4r4KQc3LzLGaf3cc7pffzblfdjJWd2ZQop8CY9urtSfPQjZ/GyU1ciBDz05D6+fuW97NtXxM7MvLWQlAI/7/LB95zBzj1jXHfTZuw5NhGcembw8kXe9PoTefsbTqKzJcnBsRLf/3+P85vfPYOTTc1Zi0spcMeKnHrKCv7737yIEwY6QGu27Bzh8l8+zkOP78Walr0jDrfIpCVf+PxruOxnj7L12WGcTILSWJHzzl3PGSev5CuX3YNMHjnfUS/qPwaQUJj02fHCBJuf3s+fnzHABeccz+anD7LjhQkmCl602HsKIUB7Aat6snzk7S/lhQN5tuweY9vz4zy3rzBrcJmUAm+ixKvPGeTBn/0dKzsz/Pg3T3Hd7dsZXNtKNuNEXZEjz9dewIcvPIOXnLQSXQwNXfmKnvYUn3rvy8mmE+gZzhVCoN2ADQMdfPSdL+Pb//IaVNFDWhJd9PjTDd287y2no11/xklAKQS6FNDfl+P+q9/Dmaf28dPrNvGja59i42AXD/7s71g3kEMV/Rn96EIIdMnjor86hVe/vB896c3rcpZS4o+X+PqnXs3lX7qAxzbt54pfPMETm/fzg0vewOc/cg7eWBE5y8yytCTeWJG/v/A07vzhu8g6Nj+9/mmuuWkzHW1pjutvQ7uHZpnTgO1Y5PfnOWGwm29/8jWovAta4DiSK750Aa6vwnfXwJFpXVsApTQy6fDEM/v57Ff2wL5xelbl6GpNc8kXfwu9OUjZWClnxhpLa3hu3yif+tYtMOKBLUEKrLbUTOtCCAJFtsXhp9/4a775g3v5wudugNY0BIrvoKA1jZWwZq5dBAyNTjJZ8hFyaheWQGn2DxfmnmHVmlTC5rYHtvHy0/p41387jauufhQci6Lrh0sWZzFKIQVBvsS/f/av2bprhNe++XJIJ0HAld+9m1/+5N1c9oXzOe8dP8ROOczYjxKCkfES+agymYu4kjjzZav5+EVncsqbvscTd+2E1hSMTvKrPz7LAz+5iGt+v5nHNx3ASR/6beIW7+STe/neF9/AGz/yc6796SOQSwHwn1c9AOkEVkviiP68VhpSDu/97HVsuf4DnPWqddx5/TN87JOvYnTC5ev/5w7stkxFY7zFov5a0xo74ZDtbsHuaSGXSZLNJLB7c+FvM/X/p+E4kvbWFLSlkO0prNYk5c2ipyGlQOVdzj17EMe2uOS7d2P3tZPqSJPsypLoymHLuTdgjgdnuuRTcn206+H5PpYl554M0ppUymb/cIkPffkG/uNzr6O7N4ss+Vhy9s29hQDPDcitzHLuGf185bt3I1vSZLqzpDuzyI4sX7viHs46rY/O1a247uzbGFWa4kUKASWPt7/+FG5/aDdPPPgc6YFOEq1JUoOdPHjvLh58ah8Xnn8y5N0jWhMpBHqixHvfehp3P7qba3/5OOnBLijvVSzDaNIZ3rPSmkQmwb7to1z284f5nx95JYkOm0+97xX80zdvAS0bPmHaEC+QjnZ39AMVTq9P2+1x1r5elFmhozXNzd97OyVPkXIsrrl5M1/+t9tJ5FKHeFYE4SBu40AnO/eMUppwcTIpPL/CiRwpmCi4fPFD5/APbzudRMIi8DXZtBV5OcqxEjPi+4rVvTl+/ZOHufc9Z3LZl87nLW+5cs4ANYFABwErOtuQ0uK5/RMoW+L5oedH2ZJd+yZQGvp6cgzt34tIJBY0RoxPHVjVxrbdo2HaxkARBBqBRmrY/vxIGBY92+MKOHFdFw9v2oe0Lbyix8bBNl539nqKJY8tu0b4wz27kDPEEAWBwmpPc8lld3LHD9/Fr696J/c+9jy/+e3TOIcFFjaCozcvULQXbr7g8pnv/IHRCZ+ELXn+QH7OXcSDICjH6ldlJ1qTStr89MYnufa3T5NuTVOcdFnX3843PnFu1LWY+4paaWQmyUX/8mu23/ghXn7BSewfnsSZRQRxkLAXfXRLTrU08UJ7xxIIofEXKXV5fAU/CHDsI59JizBx8ETBm/FxQ+dYGCJt2xJEOFZa1Z3l3Bf3ccoJKxgZd3npmy7HyqWODN7TYCUshvbk+fcfPcCln/lL/vQt30NYNmIJ1iIf1RNhQghcT3HLvbu5465d3HLXLp5+dhhhyxlerAbH4rEtB1m/poO2jgyBG5BwLOwoiG1Oovidhzft57bfbeGG257l1lu2csu9uyour9IalXHYuXWYj3/j93z/kjfQmgnHATPVplqDdCz27B2jWHI5+bhOdMEl4UichIXOu5y4rpMg0OzaM4pwZhm/REgRdrfi0OjZ1z0IHtuyn1M39oQtcmT0mlAAJ63v5pGn98+46YCI3tVDm/byitNWo/wAO5Pgzkde4E0X/oivXnFv2Pefo5xaaUTC5oEn9/LCgQme3T2KTs6d77VeNFwASlWW3jDGVwrX88D1wfOhNHPNFGiNlU3wx7t38MLBPN/511ej85NM7hundGACL1+adyGM72vSSRvZmiSTS2HlUrRmnYoGZToOIvMVya4s3/q/9/Dc3jG+8MGz2T+UL29vejiOLXFHSvzgV0/w1X88l5aOFPk9YxT2jJHIWHz943/Bj697ivz+PI5jzWpXWmsmCi7BwTyF4QLuUD6cgzjsmZXSiJYE3//FY5y8vpt3/O3puM8NUTyYx31uhPdf9BJW9+b40a8eQ7Ykj5jAU0ohsmmu+K9HOXF9Nx/6wMtx94zgjU2C0khZ2Y47WmucqAVxbDGnYOpJY7tAWtOSdmjJOPP1Jso1Zl93KzdcdiGTbkDCkjyzc4iLL7n5yHkAHXk4ioo3f/garr30rTxy4we595HnyKQdWluSvPtfr2NkvIQ1U3y7hrbWBAnbQgW6vAQSIehoSyGFnnHwHZ+bdCxyLeFAUKARls37P/9bnrnuA4zm/VnTuQdKYbel+fQ3b+WEgXYeu+793HzXdpTWvPJlAzy7Y4hP/K/fY7WlZ0+vEhn5hy98MWeevJJE0sGyBF+94m5u+sN2EtM8Mkpr7JTD9m3DvPOfr+V/f+Y83nnByWzfPcy6/k5OP3kFb/vHX7B3T37GCTGlwU7bbN82zNs+eg3f+9LrecfrTuLxrQfRvuI1Z69jx56x+btrWmNZkvbW5JKGSdZ/PUB8IyEISj5nnt6HY0vuuG/3rBMeQoDyNe1tSS44Z5DWbLjBhJSCfUN5fn7TlllrcyEFfsGltT3JW887kRMGOyiVfO554gVu+OOOWV+2DhTnv2odm7cPs3XbMFbSJvAD2nIpXn3mWq7/4zYmiwHisG5BvOhn/UA769e28bs7diBsKxRjweXcswdIJWxuuH0bcpYaXAgRis5z+ctXrufPXrIWKQR3PPwc1938DMJ2ItHO9K4EyvM56yWrOXGwAydhhzWxJfn93TvYvHXokAmpmHjCcO1gG2957Qn09WTZ/UKeq298ihd2j887GyylxJsosrIvx5tfu5HBvlaKrmLT9oPcdt9unt+XRx42aThV5nDRUHd3hnNevJpf3/os3hLtVN8wAYR3E+HiGK3Liy7mIlAaJg5b6GFJrFxyzvOkFHiegoliVPMKSFjIlsScGRqCvAsJCythlRfIBIGGgovMJmf/QAICNwBPYU1bhhn73NFEoRCzP7CIFuP4EyUohQvcSVjYuRSg5+4hCAgKHrjBoffIJLCS9qz3tSyJW/QgXkwjJbQk5w+9iJCWwCsFMFGKNtfQYFuQcbBsa+6TBQS+hkkPmU0s2Rr8xgqAqdQdlbzgGYPhKgzWEiKspeL3Wsl5lhSE47ep4wThh55vHBAGvR0ZzBUHAVYa5GVJUW7dqglMi4PSplNJIF0cNDh1zuzBiTNxeKBjGA5U2TXCbzT/u60nDXeDVjMAXsiiEq2rX8wxk7FpqHgQPNNh1UY3BnFNWiW1LjqqeJXbLIRzOrWdH36jpRwBHOVuUIOh3hgBGJoaIwBDU2MEYGhqjAAMTY0RgKGpMQIwNDVGAIamxgjA0NQYARiaGiMAQ1NjBGBoaowADE2NEYChqTECMDQ1RgCGpsYIwNDUGAEYmhrJXPn+DIZjHNMCGJoaIwBDU2MEYGhqYgGYcYChGRGmBTA0NUYAhqZmugBMN8jQTAgwLYChyTlcAKYVMDQDZTs3LYChqZlJAKYVMBzLHGLfpgUwNDWzCcC0AoZjkSPs2rQAhqZmLgGYVsBwLDGjPc/XAhgRGI4FZrXjSrpARgSG5cyc9mvGAIamplIBmFbAsByZ126raQGMCAzLiYrstdoukBGBYTlQsZ3WMgYwIjAczVRln7XuFB/fZGm3+TYYpqipYl6oF8i0BoajgZrtcDHcoEYEhqVkQfZXaxdotkKYLpGhUSxKxbtYAogxQjDUm0XtcSy2AGKMEAyLTV262vUSQIwRgmGh1HWMWW8BxEx/CCMGw3w0zLHy/wHm/BVxqyaamgAAAABJRU5ErkJggg==" alt="EJAF Technology" style="width:100%;height:100%;object-fit:cover;border-radius:16px"></div>
        <h2>Girêk</h2>
        <div class="sub">Sign In</div>
        <form id="loginForm" onsubmit="handleLogin(event)">
          <label>Email</label>
          <input type="email" id="loginEmail" required autocomplete="email">
          <label>Password</label>
          <input type="password" id="loginPass" required autocomplete="current-password">
          <button class="login-btn" type="submit" id="loginBtn">Sign In</button>
          <div style="text-align:center;margin-top:14px">
            <a href="#" onclick="showForgotPassword(event)" style="color:var(--acc,#C9A84C);font-size:13px;text-decoration:none;font-weight:600">🔑 Forgot Password?</a>
          </div>
          <div id="loginErr"></div>
        </form>
      </div>
    </div>
  `);
}

window.showForgotPassword = async function(e){
  if(e) e.preventDefault();
  const email = await uiPrompt("Enter your email address:\n\nWe'll send you a password reset link.");
  if(!email) return;
  if(!email.includes('@')) { alert("Please enter a valid email address."); return; }
  sendResetEmail(email);
};

async function sendResetEmail(email){
  try {
    const { auth, sendPasswordResetEmail } = window.__fb;
    await sendPasswordResetEmail(auth, email.trim());
    alert(`✓ Password reset email sent!\n\nCheck your inbox at: ${email}\n\nIf you don't see it, check your Spam folder.`);
  } catch(e) {
    console.error(e);
    let msg = "Failed to send reset email";
    if(e.code === "auth/user-not-found") msg = "No account found with this email";
    if(e.code === "auth/invalid-email") msg = "Invalid email address";
    if(e.code === "auth/too-many-requests") msg = "Too many attempts. Try again later.";
    alert("❌ " + msg);
  }
}
window.sendResetEmail = sendResetEmail;

window.handleLogin=async function(e){
  e.preventDefault();
  const btn=$("loginBtn");
  const err=$("loginErr");
  err.innerHTML="";
  btn.disabled=true;btn.textContent="Signing in...";
  const msg=await doSignIn($("loginEmail").value.trim(),$("loginPass").value);
  if(msg){
    err.innerHTML=`<div class="login-err">${msg}</div>`;
    btn.disabled=false;btn.textContent="Sign In";
  }
};

function renderApp(){
  if(state.profile && accessEnded()){ endAccess(); return; }   // v287
  const role=state.profile.role||"employee";
  const roleBadge=role.toUpperCase();
  const tabs=getTabs();

  renderRoot(`
    <header class="app-header">
      <div class="header-row">
        <div class="logo-mark"><img src="data:image/png;base64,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" alt="EJAF" style="width:100%;height:100%;object-fit:cover;border-radius:8px"></div>
        <div class="app-title">
          <h1>Girêk</h1>
          ${`<p><span id="periodLabelInline" onclick="editPeriod(event)" style="cursor:pointer;white-space:nowrap;display:inline-block;max-width:100%;overflow:hidden;text-overflow:ellipsis;vertical-align:bottom;font-size:10px;${(getPeriodFrom()||getPeriodTo())?'background:var(--acc,#C9A84C);color:var(--acc-on,#03308B);padding:2px 10px;border-radius:12px;font-weight:700':'text-decoration:underline dotted;opacity:0.9'}">${(getPeriodFrom()||getPeriodTo())?'📅 ':''}${escapeHtml(shortPeriod())}${(getPeriodFrom()||getPeriodTo())?' ✕':''}</span></p>`}
        </div>
        ${isClient()?"":`<button class="gs-btn" onclick="gsToggle()" title="Search anything" aria-label="Search">
          <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>
        </button>`}<span id="syncPill" class="sync-pill ok" onclick="paintSyncPill()"></span>${state.offlineSession?`<span class="sync-pill off" title="Opened from the session saved on this device. It will re-authenticate the moment you reconnect." style="margin-left:4px">📴 Local session</span>`:""}<span id="netDot" title="You are offline — changes will sync when back online" style="display:${(typeof navigator!=='undefined'&&navigator.onLine===false)?'inline-flex':'none'};align-items:center;gap:5px;background:#7A1F1F;color:#FFD9D9;font-size:10px;font-weight:700;padding:4px 9px;border-radius:12px;margin-right:4px">📴 OFFLINE</span><button id="themeBtn" onclick="toggleTheme()" title="Light / Dark mode" style="background:rgba(255,255,255,0.14);border:none;border-radius:8px;width:32px;height:32px;font-size:14px;cursor:pointer;margin-right:2px;line-height:1">${document.documentElement.getAttribute('data-theme')==='dark'?ICON_SUN:ICON_MOON}</button><span id="notifBell" onclick="openNotifPanel()" style="position:relative;cursor:pointer;font-size:18px;padding:4px 6px;margin-right:2px;user-select:none" class="bell-btn ${bellCount()>0?'ring':''}">${ICON_BELL}<span id="notifBellBadge" style="position:absolute;top:0;right:-2px;background:#C62828;color:#fff;font-size:9px;font-weight:700;min-width:15px;height:15px;border-radius:8px;display:${bellCount()>0?'flex':'none'};align-items:center;justify-content:center;padding:0 3px">${bellCount()>99?'99+':bellCount()}</span></span>
        <button onclick="switchTab('Profile')" title="My Profile" style="width:40px;height:40px;border-radius:50%;padding:0;border:2px solid var(--brand-acc);background:var(--navy);color:var(--brand-acc);font-weight:700;font-size:14px;cursor:pointer;overflow:hidden;flex-shrink:0;display:flex;align-items:center;justify-content:center;box-shadow:0 2px 8px rgba(0,0,0,0.25)">${(state.profile&&state.profile.photoData)?`<img src="${state.profile.photoData}" alt="" style="width:100%;height:100%;object-fit:cover">`:escapeHtml(((state.profile&&(state.profile.name||state.profile.employeeName||state.profile.email))||"?").charAt(0).toUpperCase())}</button>
      </div>
      ${(()=>{
        const groups = getVisibleGroups();
        if(!groups){
          // Client portal: keep the simple flat bar
          return `<nav class="tab-bar" id="tabBar">${tabs.map(t=>{
            const nReq = tabBadgeCount(t);
            return `<button class="tab ${t===state.tab?"active":""}" data-tab="${t}" onclick="switchTab('${t}')" style="position:relative">${t}${nReq?`<span style="position:absolute;top:2px;right:2px;background:#C62828;color:white;font-size:9px;font-weight:700;min-width:16px;height:16px;border-radius:8px;display:flex;align-items:center;justify-content:center;padding:0 4px">${nReq}</span>`:""}</button>`;
          }).join("")}<span class="tab-indicator" id="tabIndicator"></span></nav>`;
        }
        const activeGroup = groupOfTab(state.tab);
        const curGroup = groups.find(g=>g.id===activeGroup) || groups[0];
        // Pending-request badge shows on the group that contains Requests
        const groupReqCount = (g)=> g.children.reduce((s,c)=>s+tabBadgeCount(c),0);
        // MAIN bar (groups) + SUB bar (children of active group)
        return `
        <nav class="tab-bar group-bar" id="groupBar">${groups.map(g=>{
          const n = groupReqCount(g);
          const on = g.id===activeGroup;
          return `<button class="tab gtab ${on?"active":""}" data-group="${g.id}" onclick="switchGroup('${g.id}')" style="position:relative">${NAV_ICONS[g.id]||g.icon}<span class="gtab-lb">${g.label}</span>${n?`<span style="position:absolute;top:2px;right:2px;background:#C62828;color:white;font-size:9px;font-weight:700;min-width:16px;height:16px;border-radius:8px;display:flex;align-items:center;justify-content:center;padding:0 4px">${n}</span>`:""}</button>`;
        }).join("")}<span class="tab-indicator" id="groupIndicator"></span></nav>
        ${curGroup.children.length>1?`<nav class="tab-bar sub-bar" id="tabBar">${curGroup.children.map(t=>{
          const nReq = tabBadgeCount(t);
          return `<button class="tab subtab ${t===state.tab?"active":""}" data-tab="${t}" onclick="switchTab('${t}')" style="position:relative">${t}${nReq?`<span style="position:absolute;top:2px;right:2px;background:#C62828;color:white;font-size:9px;font-weight:700;min-width:16px;height:16px;border-radius:8px;display:flex;align-items:center;justify-content:center;padding:0 4px">${nReq}</span>`:""}</button>`;
        }).join("")}<span class="tab-indicator" id="tabIndicator"></span></nav>`:`<span class="tab-indicator" id="tabIndicator" style="display:none"></span>`}`;
      })()}
    </header>
    <main class="content" id="content"></main>
  `);
  renderTab();
  // Position the sliding gold indicators on initial render.
  // Double rAF + timeout fallback ensures layout is fully measured first.
  renderBottomNav();
  if(typeof refreshAlertBadge==="function") refreshAlertBadge();
  requestAnimationFrame(()=>requestAnimationFrame(()=>{ positionTabIndicator(); positionGroupIndicator(); }));
  setTimeout(()=>{ positionTabIndicator(); positionGroupIndicator(); }, 100);
  // Enable swipe navigation between tabs (mobile)
  setupSwipeNavigation();
  setupOrientation();
}

// ═══════════════════════════════════════════════════════════════════════
//  GROUPED NAVIGATION — main groups (top bar) each contain sub-tabs (2nd bar)
// ═══════════════════════════════════════════════════════════════════════
const TAB_GROUPS = [
  { id:"Dashboard", label:"Dashboard", icon:"<svg viewBox='0 0 24 24' width='15' height='15' fill='currentColor' style='vertical-align:-2px'><path d='M4 20h3v-8H4v8zm6.5 0h3V4h-3v16zm6.5 0h3v-5h-3v5z'/></svg>", children:["Dashboard"] },
  { id:"Logs",      label:"Logs",      icon:"<svg viewBox='0 0 24 24' width='15' height='15' fill='none' stroke='currentColor' stroke-width='2.2' stroke-linecap='round' stroke-linejoin='round' style='vertical-align:-2px'><path d='M12 20h9'/><path d='M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z'/></svg>", children:["Filters","Daily Log","Board","Approvals","Overtime","Travel","Leaves","My Tasks"] },
  { id:"Reports",   label:"Reports",   icon:"<svg viewBox='0 0 24 24' width='15' height='15' fill='none' stroke='currentColor' stroke-width='2.2' stroke-linecap='round' stroke-linejoin='round' style='vertical-align:-2px'><polyline points='3 17 9 11 13 15 21 7'/><polyline points='15 7 21 7 21 13'/></svg>", children:["HR Report","Daily Log Report","Reports","Technical Report","Finance Report","Analytics","Executive"] },
  { id:"Database",  label:"Database",  icon:"<svg viewBox='0 0 24 24' width='15' height='15' fill='none' stroke='currentColor' stroke-width='2.2' stroke-linecap='round' stroke-linejoin='round' style='vertical-align:-2px'><ellipse cx='12' cy='5' rx='8' ry='3'/><path d='M4 5v6c0 1.7 3.6 3 8 3s8-1.3 8-3V5'/><path d='M4 11v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6'/></svg>", children:["Branches","Departments","Locations","Projects","Assets","Drawings","Maintenance","Finance","Dispatch","Incidents","Risks","QHSE","Vehicles"] },
  { id:"Clients",   label:"Clients",   icon:"<svg viewBox='0 0 24 24' width='15' height='15' fill='none' stroke='currentColor' stroke-width='2.2' stroke-linecap='round' stroke-linejoin='round' style='vertical-align:-2px'><path d='M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2'/><circle cx='9' cy='7' r='4'/><path d='M22 21v-2a4 4 0 0 0-3-3.87'/><path d='M16 3.13a4 4 0 0 1 0 7.75'/></svg>", children:["Clients","Requests"] },
  { id:"Settings",  label:"Settings",  icon:"<svg viewBox='0 0 24 24' width='15' height='15' fill='none' stroke='currentColor' stroke-width='2.2' stroke-linecap='round' stroke-linejoin='round' style='vertical-align:-2px'><circle cx='12' cy='12' r='3'/><path d='M12 2v2m0 16v2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M2 12h2m16 0h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4'/></svg>", children:["Profile","This Device","Date & Time","Company & Reports","Technical Classifications","Users","Email","WhatsApp","Share","Entry Manage","Recycle Bin"] },
  { id:"Help",      label:"Help",      icon:"<svg viewBox='0 0 24 24' width='15' height='15' fill='none' stroke='currentColor' stroke-width='2.2' stroke-linecap='round' stroke-linejoin='round' style='vertical-align:-2px'><circle cx='12' cy='12' r='10'/><path d='M9.1 9a3 3 0 0 1 5.8 1c0 2-3 2.4-3 4'/><path d='M12 17h.01'/></svg>", children:["Work Instructions"] },
];
function getVisibleGroups(){
  const allowedSet = new Set(getTabs());
  if(getUserRole() === "client") return null;
  const groups = [];
  for(const g of TAB_GROUPS){
    const kids = g.children.filter(c => allowedSet.has(c));
    if(kids.length > 0) groups.push({ ...g, children: kids });
  }
  return groups;
}
function groupOfTab(tabName){
  const groups = getVisibleGroups() || [];
  for(const g of groups){ if(g.children.includes(tabName)) return g.id; }
  return groups[0] ? groups[0].id : null;
}

function getTabs(){
  const role = getUserRole();
  // Client: portal view only
  if(role === "client"){
    const base = ["My Project","Requests","Profile"];
    if(!base.includes(state.tab)) state.tab = base[0];
    return base;
  }
  // IT role: highly restricted — only Dashboard, Work Instructions, Profile
  if(role === "it"){
    const base = ["Dashboard","Work Instructions","Profile","This Device"];
    _capTabs(base, "Work Instructions");
    if(!base.includes(state.tab)) state.tab = base[0];
    return base;
  }
  // Employee: own-data tabs only
  if(role === "employee"){
    const base = ["Dashboard","Filters","Daily Log","Board","Overtime","Travel","Leaves","My Tasks","Work Instructions","Profile","This Device"];
    if(state.profile && state.profile.canViewReports){
      base.splice(base.indexOf("Work Instructions"), 0, "HR Report","Daily Log Report","Reports","Technical Report");
    }
    // v342: their own expense claims. The form, the submit and resubmit steps, the
    // notices and the rules were all written for the employee, who had no way in.
    base.splice(base.indexOf("Work Instructions"), 0, "Finance Report");
    if(_dwTabOK()) base.splice(base.indexOf("Work Instructions"), 0, "Drawings");   // v292
    if(qhseTabOK()) base.splice(base.indexOf("Work Instructions"), 0, "QHSE");     // v315
    _capTabs(base, "Work Instructions");
    if(!base.includes(state.tab)) state.tab = base[0];
    return base;
  }
  // HR: full ops but no Users/Share/Clients
  if(role === "hr"){
    const base = ["Dashboard","Filters","Daily Log","Board","Approvals","Overtime","Travel","Leaves","My Tasks","Work Instructions",
                  "HR Report","Daily Log Report","Technical Report","Reports","Analytics","Requests","Projects","Assets","Locations","Departments","Profile","This Device"];   // v342: Assets, as Permissions says of the HR role
    if(_dwTabOK()) base.splice(base.indexOf("Locations"), 0, "Drawings");   // v292
    if(qhseTabOK()) base.splice(base.indexOf("Locations"), 0, "QHSE");     // v315
    _capTabs(base, "Locations");
    if(!base.includes(state.tab)) state.tab = base[0];
    return base;
  }
  // Support: full access except Users and Share
  if(role === "support"){
    const base = ["Dashboard","Filters","Daily Log","Board","Approvals","Overtime","Travel","Leaves","My Tasks","Work Instructions",
                  "HR Report","Daily Log Report","Technical Report","Reports","Requests","Projects","Locations","Departments","Profile","This Device"];
    if(_dwTabOK()) base.splice(base.indexOf("Locations"), 0, "Drawings");   // v292
    if(qhseTabOK()) base.splice(base.indexOf("Locations"), 0, "QHSE");     // v315
    _capTabs(base, "Locations");
    if(!base.includes(state.tab)) state.tab = base[0];
    return base;
  }
  // Admin / Owner: everything
  const base = ["Dashboard","Filters","Daily Log","Board","Approvals","Overtime","Travel","Leaves","Work Instructions",
                "HR Report","Daily Log Report","Technical Report","Reports","Finance Report","Analytics","Executive","Requests","Clients","Projects","Assets","Drawings","Maintenance","Finance","Dispatch","Incidents","Risks","QHSE","Vehicles","Locations","Departments","Branches","Users","WhatsApp","Email","Share","Profile","This Device","Technical Classifications","Date & Time","Company & Reports","Entry Manage","Recycle Bin","My Tasks"];
  if(!base.includes(state.tab)) state.tab = base[0];
  return base;
}
// v342: the switches in Users › Permissions. Assets, Maintenance and Analytics
// were saved on the person but opened nothing: no tab was ever added for them
// (nor for HR, whose matrix row says Assets is built in), and for the IT role
// not even Reports, Drawings and QHSE were. Also: whoever the admin named to
// manage the scheduled reports gets the Email tab, which shows them only that.
function schedTabOK(){ return !isAdmin() && typeof canManageScheduledReports==="function" && canManageScheduledReports(); }
function _capTabs(base, before){
  const add = (t, ok) => { if(ok && !base.includes(t)) base.splice(Math.max(0, base.indexOf(before)), 0, t); };
  if(canSeeReports()) ["HR Report","Daily Log Report","Reports","Technical Report"].forEach(t => add(t, true));
  add("Analytics",   hasCap("canAnalytics"));
  add("Assets",      getUserRole()==="hr" || hasCap("canAssets"));
  add("Drawings",    _dwTabOK());
  add("Maintenance", hasCap("canMaintenance"));
  add("QHSE",        qhseTabOK());
  if(schedTabOK()) base.push("Email");
}
// v292: the Drawings tab — admin always; anyone else given access in Users › Permissions.
function _dwTabOK(){ return typeof dwCanView === "function" && dwCanView(); }
// v315: the QHSE / ISO tab — admin always; staff given "QHSE / ISO" or "QHSE
// approve" in Users › Permissions; never a client (rules v70 say the same).
function qhseTabOK(){
  const role = getUserRole();
  if(role === "admin") return true;
  if(role === "client") return false;
  const p = state.profile || {};
  return !!(p.canQhse || p.canQhseApprove);
}
// The tab's own screen lives in a part that loads on first use (48, 49).
function renderQhseTab(){
  if(typeof renderQhse === "function") return renderQhse();
  needPart("qhse").then(ok => { if(ok && state.tab === "QHSE") render(); });
  return `<div class="card"><div class="empty">Preparing QHSE / ISO records\u2026</div></div>`;
}
window.qhseTabOK = qhseTabOK;

// v342: whose project this is. The link is kept on the client (Clients › assigned
// projects); reports, invoices and drawings asked the project for it, where no
// screen writes it, and printed a dash.
function projClientOf(p){
  const n = String((p && p.name) || "").trim();
  if(!n) return "";
  if(p.client) return String(p.client);
  const c = (state.clients||[]).find(x => (x.projects||[]).some(q => String(q||"").trim()===n));
  return c ? String(c.name||"") : "";
}
window.projClientOf = projClientOf;
// v342: "new" is whatever the company's first request status is called; with an
// own status list the red count and the bell never saw a new request.
// v347: "New" too, unless the company's own list has it further down.
function reqIsNew(r){ const s=String((r&&r.status)||"new"), L=typeof getReqStatusList==="function"?getReqStatusList():[]; return (typeof reqInitialStatus==="function" && s===reqInitialStatus()) || (s.toLowerCase()==="new" && !L.some(o=>o.value===s)); }
// Pending request count for notification badge
function pendingRequestCount(){
  if(isClient()){
    // Client sees count of their requests with status changes? Keep simple: no badge for client
    return 0;
  }
  return (state.clientRequests||[]).filter(reqIsNew).length;
}

window.switchTab=function(t){
  // v342: a card, an alert or a link can point at a screen this account does not
  // have (HR sees the maintenance alert, not the Maintenance tab). The tap landed
  // on the Dashboard without a word; it now stays where it is and says why.
  if(state.profile && !getTabs().includes(t)) return toast(`\u26a0 ${t} is not part of your access \u2014 ask an admin`);
  window.__navFade=true;
  if(t==="Dashboard") window._dashAnimated=false;   // re-run the KPI count-up on entry
  document.body.classList.remove('fab-open');
  const prevGroup = groupOfTab(state.tab);
  state.tab=t;
  const newGroup = groupOfTab(t);
  // If the group changed (sub-bar must change), rebuild the whole shell.
  // Otherwise just swap content + update active classes (fast path).
  if(prevGroup !== newGroup){
    renderApp();
    window.scrollTo(0,0);
    return;
  }
  const bar = document.getElementById("tabBar");
  if(bar){
    bar.querySelectorAll(".tab").forEach(btn=>{
      btn.classList.toggle("active", btn.getAttribute("data-tab")===t);
    });
  }
  renderTab();
  if(typeof navMark==="function") navMark();                  // v343: one screen can stand on the bottom bar by itself
  window.scrollTo(0,0);
  positionTabIndicator();
  if(bar){
    const activeBtn = bar.querySelector(".tab.active");
    if(activeBtn && activeBtn.scrollIntoView){
      try{ activeBtn.scrollIntoView({inline:'center', block:'nearest'}); }catch(e){}
    }
  }
};

// Switch to a main group → opens its FIRST child sub-tab.
window.switchGroup = function(groupId){
  window.__navFade=true;
  const groups = getVisibleGroups() || [];
  const g = groups.find(x=>x.id===groupId);
  if(!g || g.children.length===0) return;
  state.tab = g.children[0];      // first sub-tab of the group
  renderApp();                    // rebuild shell so the sub-bar reflects the new group
  window.scrollTo(0,0);
};

// Navigate prev/next (swipe) — ONLY within the current group's sub-tabs.
window.switchTabByDirection = function(dir){
  const groups = getVisibleGroups();
  if(!groups){   // client flat mode
    const tabs = getTabs();
    const i = tabs.indexOf(state.tab);
    const next = i + dir;
    if(i<0 || next<0 || next>=tabs.length) return;
    switchTab(tabs[next]);
    return;
  }
  const g = groups.find(x=>x.id===groupOfTab(state.tab));
  if(!g) return;
  const kids = g.children;
  const i = kids.indexOf(state.tab);
  const next = i + dir;
  if(i < 0 || next < 0 || next >= kids.length) return;   // stop at group edges (no cross-group swipe)
  switchTab(kids[next]);
};

// Move the gold underline to sit under the active tab
function positionTabIndicator(){
  const bar = document.getElementById("tabBar");
  const ind = document.getElementById("tabIndicator");
  if(!bar || !ind) return;
  const active = bar.querySelector(".tab.active");
  if(!active){ ind.style.width="0"; return; }
  // offsetLeft/offsetWidth are relative to the scrollable nav — correct even when scrolled
  ind.style.left  = active.offsetLeft + "px";
  ind.style.width = active.offsetWidth + "px";
  // Bring the active tab into view if it's off-screen horizontally
  const barRect = bar.getBoundingClientRect();
  const tabRect = active.getBoundingClientRect();
  if(tabRect.right > barRect.right || tabRect.left < barRect.left){
    active.scrollIntoView({behavior:"smooth", inline:"center", block:"nearest"});
  }
}
window.positionTabIndicator = positionTabIndicator;

// Sliding gold indicator for the MAIN group bar.
// Remembers its last position so it animates smoothly even though
// switching groups rebuilds the header (renderApp).
let _lastGroupInd = null;
function positionGroupIndicator(){
  const bar = document.getElementById("groupBar");
  const ind = document.getElementById("groupIndicator");
  if(!bar || !ind) return;
  const active = bar.querySelector(".gtab.active");
  if(!active){ ind.style.width="0"; _lastGroupInd=null; return; }
  const left = active.offsetLeft, width = active.offsetWidth;
  if(_lastGroupInd){
    // Seed the freshly-rebuilt indicator at the previous spot (no animation),
    // then let the transition carry it to the new spot.
    ind.style.transition = "none";
    ind.style.left  = _lastGroupInd.left + "px";
    ind.style.width = _lastGroupInd.width + "px";
    void ind.offsetWidth; // force reflow so the next change animates
    ind.style.transition = "";
  }
  ind.style.left  = left + "px";
  ind.style.width = width + "px";
  _lastGroupInd = { left, width };
  const barRect = bar.getBoundingClientRect();
  const tabRect = active.getBoundingClientRect();
  if(tabRect.right > barRect.right || tabRect.left < barRect.left){
    active.scrollIntoView({behavior:"smooth", inline:"center", block:"nearest"});
  }
}
window.positionGroupIndicator = positionGroupIndicator;

// Keep the gold indicator aligned on screen resize / rotation and after scroll
window.addEventListener("resize", ()=>{ positionTabIndicator(); positionGroupIndicator(); });

// ─────────────────────────────────────────────────────────────────────
// SWIPE NAVIGATION between tabs (mobile) — v345
//   The screen moves with the finger from the first 10 px, the next tab's name
//   shows at the edge, and a short flick is enough: before, nothing moved until
//   the finger had gone 80 px and been lifted. The page slides on the phone's
//   compositor, so it stays smooth while the next screen is being built.
//   - Works only inside the content area (below the tab bar), one group's tabs
//   - Leaves alone: anything that scrolls or draws sideways (wide tables, the
//     board, signature pads, the editor), the field being typed in, open
//     windows, selected text and a zoomed page
// ─────────────────────────────────────────────────────────────────────
const SWIPE_CLAIM = 10;       // px sideways before the screen starts to move
const SWIPE_FLICK = 0.32;     // px/ms: a quick flick needs only SWIPE_MIN px
const SWIPE_MIN = 24;
const SWIPE_EDGE = 28;        // v386: a finger put down this near the edge of the screen is the phone's own Back, never a turn to the next tab
let _sw = null;               // the gesture under way

// Does the touch start inside something that has a sideways gesture of its own?
// Runs once per gesture, only when the finger has clearly gone sideways.
function _startsOnHorizontalScroller(el){
  const top = document.getElementById("content");
  for(let node = el, n = 0; node && node !== top && node !== document.body && n < 40; node = node.parentNode, n++){
    if(node.nodeType !== 1) continue;
    const tag = node.tagName;
    // A signature IS a sideways stroke: drawing surfaces own their gestures.
    // A field being typed in keeps its caret; one that is only under the finger
    // does not stop the swipe (a form can fill the whole phone screen).
    if((tag === "INPUT" || tag === "TEXTAREA") && (node === document.activeElement || /^(range|color)$/.test(node.type))) return true;
    if(tag === "CANVAS" || tag === "VIDEO" || node.isContentEditable || node.id === "tabBar") return true;
    const cl = node.classList;
    if(cl && (cl.contains("no-swipe") || cl.contains("sig-wrap") || cl.contains("sig-canvas") || cl.contains("table-scroll"))) return true;
    const st = getComputedStyle(node);
    if(st.position === "fixed" || st.touchAction === "none") return true;                        // an open window, or a surface with its own touch handling
    if(node.scrollWidth > node.clientWidth + 4 && node.clientWidth > 0 && /auto|scroll/.test(st.overflowX)) return true;
  }
  return false;
}
// The tab next to this one in its group ("" at the end of the group).
function _swNext(dir){
  const groups = getVisibleGroups(), g = groups && groups.find(x => x.id === groupOfTab(state.tab)), L = groups ? (g ? g.children : []) : getTabs();
  const i = L.indexOf(state.tab);
  return i < 0 ? "" : L[i + dir] || "";
}
const _swCalm = () => { try{ return matchMedia("(prefers-reduced-motion: reduce)").matches; }catch(e){ return false; } };
function _swPeek(t, dir, k){
  let el = document.getElementById("swPeek");
  if(!t){ if(el) el.className = ""; return; }
  if(!el){ el = document.createElement("div"); el.id = "swPeek"; el.setAttribute("aria-hidden", "true"); document.body.appendChild(el); }
  if(el._t !== t + dir){ el._t = t + dir; el.textContent = dir > 0 ? t + " \u203A" : "\u2039 " + t; }
  el.className = "on " + (dir > 0 ? "r" : "l") + (k >= 1 ? " go" : "");
  el.style.opacity = Math.min(1, 0.25 + k * 0.75);
}
// A long list shows its first rows with the slide and the rest right after it:
// laying out some hundreds of rows is what made the screen arrive late.
function _swLate(c){ c.querySelectorAll("tbody,div,ul").forEach(el => { if(el.childElementCount > 24) el.classList.add("sw-late"); }); }
function _swAll(){ document.querySelectorAll(".sw-late").forEach(el => { el.classList.remove("sw-late"); if(!el.getAttribute("class")) el.removeAttribute("class"); }); }
function _swRest(c){ _swAll(); if(!c) return; c.style.transition = c.style.transform = c.style.opacity = ""; c.classList.remove("sw-on"); document.documentElement.classList.remove("sw-clip"); }
function _swBack(c){                                      // let go too early: the screen goes back
  _swPeek("");
  if(!c || !c.classList.contains("sw-on")) return;
  c.style.transition = "transform .18s cubic-bezier(.2,.8,.2,1)"; c.style.transform = "translate3d(0,0,0)";
  clearTimeout(c._swT); c._swT = setTimeout(() => { if(!_sw || !_sw.on) _swRest(c); }, 200);
}
function _swGo(c, dir, t){
  const W = window.innerWidth || 360;
  // the bar answers at once, before the screen is built
  const bar = document.getElementById("tabBar");
  if(bar) bar.querySelectorAll(".tab").forEach(b => b.classList.toggle("active", b.getAttribute("data-tab") === t));
  c.style.transition = "transform .13s ease-out,opacity .13s ease-out";
  c.style.transform = `translate3d(${-dir * Math.round(W * 0.55)}px,0,0)`; c.style.opacity = "0";
  const show = () => {
    clearTimeout(c._swT);
    window._swipeNav = true;
    try{ switchTab(t); }finally{ window._swipeNav = false; }
    _swPeek("");
    const n = document.getElementById("content"); if(!n) return;
    n.classList.add("sw-on"); n.style.transition = "none"; n.style.transform = `translate3d(${dir * Math.round(W * 0.16)}px,0,0)`; n.style.opacity = "0.2";
    void n.offsetWidth;
    n.style.transition = "transform .17s cubic-bezier(.2,.8,.2,1),opacity .12s ease-out"; n.style.transform = "translate3d(0,0,0)"; n.style.opacity = "1";
    clearTimeout(n._swT); n._swT = setTimeout(() => { if(!_sw || !_sw.on) _swRest(n); }, 190);
  };
  // one frame for the slide to reach the compositor, then the work starts under it
  requestAnimationFrame(() => setTimeout(show, 0));
}
function setupSwipeNavigation(){
  const content = document.getElementById("content");
  if(!content || content._swipeBound) return;
  content._swipeBound = true;

  content.addEventListener("touchstart", e => {
    // Ultra-light: just record the start point, so that normal vertical
    // scrolling stays perfectly smooth.
    if(content.querySelector(".sw-late")) _swAll();
    // v347: a screen redrawn under the finger never heard it lift, and stayed pushed aside
    if(_sw && _sw.on && e.touches.length === 1){ _swPeek(""); _swRest(content); }
    if(e.touches.length !== 1){ if(_sw && _sw.on) _swBack(content); _sw = null; return; }
    const t = e.touches[0], el = e.target;
    if(t.clientX < SWIPE_EDGE || t.clientX > (window.innerWidth || 360) - SWIPE_EDGE){ _sw = null; return; }
    _sw = {el, x:t.clientX, x0:t.clientX, y:t.clientY, on:false, dx:0, P:[[t.clientX, e.timeStamp]]};
    el.addEventListener("touchmove", M, {passive:true}); el.addEventListener("touchend", U, {passive:true}); el.addEventListener("touchcancel", C, {passive:true});
  }, {passive:true});

  const move = e => {
    const g = _sw; if(!g) return;
    if(e.touches.length !== 1){ if(g.on) _swBack(content); _sw = null; return; }
    const t = e.touches[0], dx = t.clientX - g.x, dy = t.clientY - g.y;
    if(!g.on){
      if(Math.abs(dx) < SWIPE_CLAIM && Math.abs(dy) < SWIPE_CLAIM) return;
      // Up or down: an ordinary scroll, and nothing more is done for this touch.
      if(Math.abs(dx) < Math.abs(dy) * 1.3){ _sw = null; return; }
      if(Math.abs(dx) < SWIPE_CLAIM) return;
      let busy = Date.now() - (window._sigLastDraw || 0) < 700 || document.body.classList.contains("kb-up") || (window.visualViewport && window.visualViewport.scale > 1.05) || _startsOnHorizontalScroller(g.el);
      try{ const s = window.getSelection(); if(s && !s.isCollapsed && String(s).trim()) busy = true; }catch(_){}
      if(busy){ _sw = null; return; }
      g.on = true; g.at = Date.now(); g.x = t.clientX; g.dx = 0; g.W = window.innerWidth || 360; g.next = _swNext(1); g.prev = _swNext(-1); g.calm = _swCalm(); g.P = [[t.clientX, e.timeStamp]];
      clearTimeout(content._swT); content.classList.add("sw-on"); document.documentElement.classList.add("sw-clip"); content.style.transition = "none"; content.style.opacity = "";
      return;
    }
    g.dx = dx; g.P.push([t.clientX, e.timeStamp]); while(g.P.length > 2 && e.timeStamp - g.P[0][1] > 90) g.P.shift();
    if(g.raf || g.calm) return;
    g.raf = requestAnimationFrame(() => {
      g.raf = 0; if(_sw !== g) return;
      const dir = g.dx < 0 ? 1 : -1, to = dir > 0 ? g.next : g.prev, a = Math.abs(g.dx), m = to ? a : 26 * (1 - Math.exp(-a / 90));       // past the last tab it only gives a little
      content.style.transform = `translate3d(${-dir * m}px,0,0)`;
      _swPeek(to, dir, a / Math.min(g.W * 0.24, 90));
    });
  };
  content.addEventListener("touchmove", move, {passive:true});

  const end = (e, off) => {
    const g = _sw; _sw = null; if(!g || !g.on) return;
    if(g.raf) cancelAnimationFrame(g.raf);
    const dir = g.dx < 0 ? 1 : -1, to = dir > 0 ? g.next : g.prev, p = g.P[0], q = g.P[g.P.length - 1], a = Math.max(0, (g.x0 - q[0]) * dir);      // the whole way, from where the finger came down
    const v = q[1] > p[1] && e.timeStamp - q[1] < 80 ? (q[0] - p[0]) / (q[1] - p[1]) * -dir : 0;                // speed in the direction of the swipe
    if(off || !to || !(a >= Math.min(g.W * 0.24, 90) && v > -0.15 || (a >= SWIPE_MIN && v > SWIPE_FLICK))) return _swBack(content);
    if(g.calm){ _swRest(content); return switchTab(to); }
    _swGo(content, dir, to);
  };
  content.addEventListener("touchend", e => end(e, false), {passive:true});
  content.addEventListener("touchcancel", e => end(e, true), {passive:true});
  // v347: when data arrives under the finger the screen is drawn again, and the
  // element that was touched is no longer in it. The rest of the touch goes to that
  // element alone, never to #content: the screen stayed pushed aside after the lift.
  const far = (f, last) => e => {
    const el = e.currentTarget;
    if(last){ el.removeEventListener("touchmove", M); el.removeEventListener("touchend", U); el.removeEventListener("touchcancel", C); }
    if(!content.contains(el)) f(e);
  };
  const M = far(move), U = far(e => end(e, false), true), C = far(e => end(e, true), true);
}

// ── Orientation support (v168) ──────────────────────────────────────────
// The layout itself is handled by height-keyed media queries. Only the
// signature pad needs JS: its backing store is sized from the element's
// on-screen box, so a rotation invalidates it. Ink already on the pad is
// banked to _sigStore first, so turning the phone never loses a signature.
function _sigRebindOnResize(){
  let banked=false;
  const pads=document.querySelectorAll("canvas.sig-canvas");
  pads.forEach(cv=>{
    const key=(cv.id||"").replace(/^sig_/,"");
    if(key && cv._dirty){
      let img=null;
      try{ img=_sigTrim(cv); }catch(_){ try{ img=cv.toDataURL("image/png"); }catch(__){ img=null; } }
      if(img){ window._sigStore[key]=img; banked=true; }
    }
    cv._ready=false; cv._drawing=false; cv._dirty=false;
  });
  return {pads:pads.length, banked};
}
function setupOrientation(){
  if(window._orientBound) return;
  window._orientBound = true;
  // A bare "resize" listener was a mistake: mobile browsers fire resize when the
  // address bar collapses, when the keyboard opens, and repeatedly while the
  // viewport settles during boot. Each one triggered a full render — exactly the
  // shake reported on launch. Only a genuine change of ORIENTATION matters here.
  const shape = ()=> (window.innerWidth >= window.innerHeight) ? "land" : "port";
  window._orientShape = shape();
  const onChange = ()=>{
    if(!window._bootSettled) return;            // never fight the boot sequence
    const now = shape();
    if(now === window._orientShape) return;     // keyboard or address bar, not a rotation
    window._orientShape = now;
    clearTimeout(window._orientTimer);
    window._orientTimer = setTimeout(()=>{
      try{
        const r=_sigRebindOnResize();
        // Repaint only when there is something to repaint: a banked signature
        // must swap to its preview, and a stale pad must be rebuilt at the new
        // size. Otherwise a rotation costs nothing.
        if(r.pads || r.banked) render();
      }catch(e){}
    }, 180);
  };
  window.addEventListener("orientationchange", onChange);
  window.addEventListener("resize", onChange);
}
Object.assign(window,{setupOrientation,_sigRebindOnResize});

// ════════════════════════════════════════════════════════════════════════
//  FORM STABILITY (v164)
//  renderTab() replaces #content.innerHTML wholesale. That is right when the
//  page SHAPE changes, and wrong for a Pass/Fail tap or a recomputed total:
//  the rebuild collapses the document height, so the browser clamps the scroll
//  offset back towards the top, and the focused input is destroyed — which on
//  mobile also dismisses the keyboard. Long manual report forms therefore threw
//  the user back up the page on every single tap.
//
//  Two mechanisms:
//    1. statPills / statPaint — a status group repaints ITSELF in place. No
//       rebuild happens at all, so nothing can move.
//    2. _uiSnapshot / _uiRestore — when a rebuild is genuinely needed (adding
//       a row, deleting a photo, changing scope) scroll offset, focus and caret
//       are captured and restored synchronously, before the browser paints.
// ════════════════════════════════════════════════════════════════════════
const STAT_COL = {Pass:"#2E7D32", Fail:"#C62828", "N/A":"#5B6C86"};
// One Pass/Fail/N/A group. `call` is the JS that commits the value; every
// __V__ is replaced by the option and __EL__ by `this`, and the call must NOT
// invoke render() — statPaint already repaints the group.
function statPills(cur, call, opts){
  opts = opts || ["Pass","Fail","N/A"];
  return `<span class="stat3" style="display:inline-flex;gap:4px">${opts.map(o=>{
    const on = (cur===o);
    return `<button type="button" data-o="${o}" class="btn btn-sm${on?"":" btn-secondary"}" style="${on?`background:${STAT_COL[o]||"#5B6C86"};color:#fff;border:none;`:""}font-size:10px;font-weight:700" onclick="${String(call).replace(/__V__/g,o).replace(/__EL__/g,"this")}">${o}</button>`;
  }).join("")}</span>`;
}
// Repaint the group that owns `el` so the tapped option reads as selected.
window.statPaint = function(el, val){
  const grp = (el && el.closest) ? el.closest(".stat3") : null;
  if(!grp) return false;
  grp.querySelectorAll("button[data-o]").forEach(b=>{
    const o = b.getAttribute("data-o"), on = (o===val);
    b.className = "btn btn-sm" + (on?"":" btn-secondary");
    b.setAttribute("style", (on?`background:${STAT_COL[o]||"#5B6C86"};color:#fff;border:none;`:"") + "font-size:10px;font-weight:700");
  });
  return true;
};

// v347: a box whose words are nowhere but on the screen until Add, Save or
// leaving it (it has no oninput) was emptied, or its caret thrown into the middle
// of the text, and an opened "+ Add…" closed, each time a record came in from
// another phone and the screen was drawn again. Such a redraw now carries them
// over; a button pressed since has read them.
let _dataPaint = false;
const _typedEls = new Set();
(function(){
  if(typeof document === "undefined" || !document.addEventListener) return;
  const on = (t, f) => document.addEventListener(t, e => { if(e.target && e.target.getAttribute) f(e.target); }, true);
  on("input", t => { if(/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) && t.type !== "file" && !t.getAttribute("oninput")) _typedEls.add(t); });
  on("change", t => { if(t.getAttribute("onchange")) _typedEls.delete(t); });
  on("click", t => { if(t.closest("button,[onclick]")){ _typedEls.clear(); _typedAt = 0; } });      // and what it saved shows at once
  // words put back by the app raise no "change" of their own when the box is left
  on("focusout", t => { if(t._carried && _typedEls.delete(t) && t.getAttribute("onchange")) t.dispatchEvent(new Event("change", {bubbles:true})); });
})();
function _uiSnapshot(){
  const c = document.getElementById("content");
  const se = document.scrollingElement || document.documentElement;
  const snap = { y: (se?se.scrollTop:0), idx:-1, sig:"", s:null, e:null };
  if(c && _dataPaint){   // v347
    const all = Array.from(c.querySelectorAll("input,textarea,select"));
    snap.typed = Array.from(_typedEls).filter(t => c.contains(t)).map(t => ({id:t.id, i:all.indexOf(t), sig:t.getAttribute("onchange")||"", was:[t.defaultValue, t._sent], v:t.value, c:/^(checkbox|radio)$/.test(t.type) ? t.checked : null}));
    snap.open = Array.from(c.querySelectorAll("details"), d => d.open);
  }
  _typedEls.clear();
  const a = document.activeElement;
  if(c && a && c.contains(a) && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)){
    const list = c.querySelectorAll("input,textarea,select");
    snap.idx = Array.prototype.indexOf.call(list, a);
    // The bound path (e.g. window._srDevs[3].name=this.value) is a strong
    // identity: if it no longer matches at that index the shape really changed,
    // and refocusing would land on the wrong field.
    snap.sig = a.getAttribute("oninput") || a.getAttribute("onchange") || a.getAttribute("id") || "";
    try{ snap.s = a.selectionStart; snap.e = a.selectionEnd; }catch(_){}
  }
  // A rich text field is carried across the rebuild whole (v275): its caret,
  // selection and — on a phone — its keyboard survive a data refresh.
  if(c && a && c.contains(a) && a.classList && a.classList.contains("rte-area") && typeof rteKeepSnap==="function"){
    try{ snap.rte = rteKeepSnap(a); }catch(_){}
  }
  // ANCHOR (v275). Cards are content-visibility:auto, so right after a rebuild
  // every card above the viewport is laid out as a 200px placeholder, and the
  // old scroll offset lands on different content — a field being typed in was
  // thrown up to a screen and a half away. The restore is therefore anchored:
  // the focused field if there is one, else the first card in view, is put
  // back at the same height on screen.
  try{
    if(c){
      const cards = c.querySelectorAll(".card");
      let an = (a && c.contains(a) && a !== c) ? a : null, idx = -2, card = -1;
      if(an){ const host = an.closest(".card"); card = host ? Array.prototype.indexOf.call(cards, host) : -1; }
      else{
        for(let i = 0; i < cards.length; i++){ if(cards[i].getBoundingClientRect().bottom > 0){ an = cards[i]; idx = card = i; break; } }
      }
      if(an){ const r = an.getBoundingClientRect(); if(r.width || r.height){ snap.aTop = r.top; snap.aIdx = idx; snap.aCard = card; } }
    }
  }catch(_){}
  // A sideways scroller that names itself with data-keepx (the Board's
  // columns, v277) keeps its horizontal position across a data repaint.
  try{
    if(c) snap.xs = Array.prototype.map.call(c.querySelectorAll("[data-keepx]"), el => [el.getAttribute("data-keepx"), el.scrollLeft]);
  }catch(_){}
  return snap;
}
function _uiRestore(snap){
  if(!snap) return;
  const c = document.getElementById("content");
  const se = document.scrollingElement || document.documentElement;
  if(c && snap.typed){   // v347
    const all = c.querySelectorAll("input,textarea,select"), det = c.querySelectorAll("details");
    snap.typed.forEach(t => {
      const el = t.id ? document.getElementById(t.id) : (t.sig && all[t.i]);
      if(!el || (el.getAttribute("onchange")||"") !== t.sig || (!t.id && !t.was.includes(el.defaultValue))) return;
      if(t.c !== null){ if(t.id && !t.sig){ el.checked = t.c; _typedEls.add(el); } return; }
      el.value = el._sent = t.v; el._carried = true; _typedEls.add(el);       // _sent: what leaving the screen has just saved, so the next redraw knows it
    });
    if(det.length === snap.open.length) snap.open.forEach((o, i) => { if(o) det[i].open = true; });
  }
  if(snap.idx > -1 && c){
    const list = c.querySelectorAll("input,textarea,select");
    const el = list[snap.idx];
    const sig = el ? (el.getAttribute("oninput") || el.getAttribute("onchange") || el.getAttribute("id") || "") : null;
    if(el && sig === snap.sig){
      try{ el.focus({preventScroll:true}); }catch(_){ try{ el.focus(); }catch(__){} }
      if(snap.s!=null){ try{ el.setSelectionRange(snap.s, snap.e); }catch(_){} }
    }
  }
  if(snap.rte && typeof rteKeepRestore==="function"){ try{ rteKeepRestore(snap.rte); }catch(_){} }
  if(snap.xs && c){
    snap.xs.forEach(([k, x]) => { try{ const el = c.querySelector('[data-keepx="' + k + '"]'); if(el) el.scrollLeft = x; }catch(_){} });
  }
  // The cards above the anchor are laid out for real for this one frame, so
  // the offset below is measured against true heights rather than 200px
  // placeholders; they go back to content-visibility two frames later, by
  // which time their real size has been remembered.
  let lifted = [];
  try{
    if(c && snap.aCard != null && snap.aCard >= 0){
      const cards = c.querySelectorAll(".card");
      for(let i = 0; i <= snap.aCard && i < cards.length; i++){ cards[i].style.contentVisibility = "visible"; lifted.push(cards[i]); }
    }
  }catch(_){}
  // Scroll last: focus() must not be allowed to move the viewport afterwards.
  if(se) se.scrollTop = snap.y;
  // Then the anchor goes back to exactly where it was on screen.
  try{
    if(se && c && snap.aTop != null){
      let an = null;
      if(snap.aIdx === -2){ const f = document.activeElement; if(f && c.contains(f)) an = f; }
      else an = c.querySelectorAll(".card")[snap.aIdx] || null;
      if(an){
        const r = an.getBoundingClientRect();
        if(r.width || r.height){ const d = r.top - snap.aTop; if(Math.abs(d) > 1) se.scrollTop += d; }
      }
    }
  }catch(_){}
  if(lifted.length && typeof requestAnimationFrame === "function"){
    requestAnimationFrame(() => requestAnimationFrame(() => lifted.forEach(el => { try{ el.style.contentVisibility = ""; }catch(_){} })));
  }
}
Object.assign(window,{STAT_COL,statPills,_uiSnapshot,_uiRestore});

function renderTab(){
  if(state.profile && accessEnded()){ endAccess(); return; }   // v287
  const c=$("content");
  if(!c)return;
  if(!state.initialized && state.user){ c.innerHTML = skeletonHTML(); return; }
  if(state.initialized && state.profile && !_partsPrefetched) prefetchParts();   // v312

  // Security guard: enforce per-role tab access
  const role = getUserRole();
  if(role === "client"){
    // Client: only portal tabs
    if(!["My Project","Requests","Profile"].includes(state.tab)) state.tab="My Project";
  } else if(role === "it"){
    // IT: the tabs of its own list. v342: "This Device" was shown but sent them back to the Dashboard
    if(!getTabs().includes(state.tab)) state.tab="Dashboard";
  } else if(role === "employee"){
    // Employee: no admin tabs. Report tabs ARE allowed when admin granted View Reports.
    const _repTabs = ["HR Report","Daily Log Report","Technical Report","Reports"];
    const _blocked = ["Requests","Clients","Projects","Assets","Locations","Departments","Branches","Users","Share","WhatsApp","Email","Entry Manage","Executive","Permissions"];
    if(hasCap("canAssets")){ const _ai=_blocked.indexOf("Assets"); if(_ai>-1)_blocked.splice(_ai,1); }
    if(schedTabOK()) _blocked.splice(_blocked.indexOf("Email"),1);
    if(_blocked.includes(state.tab) || (!(state.profile&&state.profile.canViewReports) && _repTabs.includes(state.tab))) state.tab="Dashboard";
  } else if(role === "support" || role === "hr"){
    // Support/HR: no Users, Share, or Clients management
    if(["Users","Share","Clients","WhatsApp","Email","Entry Manage"].includes(state.tab) && !(state.tab==="Email" && schedTabOK())) state.tab="Dashboard";
  }

  // A same-tab data repaint must not move. A tab change or a sub-tab switch
  // (which flags itself via __navFade) is navigation and belongs at the top.
  const _isNav = (window._lastViewTab!==state.tab) || !!window.__navFade;
  const _snap = _isNav ? null : _uiSnapshot();

  const fn={
    "Dashboard":renderDashboard,"Daily Log":renderDailyLog,"Overtime":renderOvertime,
    "Travel":renderTravel,"Leaves":renderLeaves,"Filters":renderFiltersTab,"Approvals":renderApprovals,"HR Report":renderHRReport,"Technical Report":renderTechReport,"Reports":renderFlexReports,"Finance Report":renderFinanceReport,"Analytics":renderAnalytics,
    "Projects":renderProjects,"Assets":renderAssets,"Maintenance":renderMaintenance,"Dispatch":renderDispatch,"Finance":renderFinance,"Locations":renderLocations,"Users":renderUsers,
    "Departments":renderDepartments,"Branches":renderBranches,"Work Instructions":renderWorkInstructions,
    "Share":renderShare,"Profile":renderProfile,"Date & Time":renderDateTime,"Incidents":renderIncidents, "Risks": renderRisks,"QHSE":renderQhseTab,"Vehicles":renderVehicles,"Drawings":(typeof renderDrawings==="function"?renderDrawings:renderDashboard),"Recycle Bin":renderRecycleBin,"Executive":renderExecutive,"Permissions":renderPermissions,
    "Clients":renderClients,"Requests":renderRequests,"My Tasks":renderMyTasks,"Board":(typeof renderBoard==="function"?renderBoard:renderDashboard),"Daily Log Report":renderDailyLogReport,"My Project":renderClientPortal,
    "WhatsApp":renderWhatsApp,
    "Email":renderEmailTab,
    "This Device":renderThisDevice,
    "Technical Classifications":renderTechClassifications,"Company & Reports":(typeof renderCompanyReports==="function"?renderCompanyReports:renderTechClassifications),
    "Entry Manage":renderEntryManage,
  }[state.tab]||(isClient()?renderClientPortal:renderDashboard);
  try{
    c.innerHTML=fn();
    if(window._swipeNav) _swLate(c);
    try{ c.classList.toggle("tz-off", !!c.querySelector("canvas")); }catch(e){}   // v325: text size skips drawing surfaces
    if(window._pendingDev) _openPendingDev();
    if(window._pendingDwg) dwQrPending();      // v355
    // ── polish hooks: animated count-ups + soft view transition ──
    // Animate ONLY on a real tab change — during the initial data sync every
    // arriving collection re-renders, and restarting the animation each time
    // produced a rapid visible shake on first load. Data refreshes now repaint
    // silently; the soft entrance plays once per tab visit.
    try{
      if(window._lastViewTab!==state.tab){
        window._lastViewTab=state.tab;
        c.classList.remove("view-in"); if(!window._swipeNav){ void c.offsetWidth; c.classList.add("view-in"); }       // v345: a swipe brings its own slide
        // Open the animation gate for this view change only. Any re-render
        // caused by incoming data lands after it has closed, so nothing replays.
        if(window._bootSettled && !window._swipeNav){
          document.body.classList.add("anim-in");
          clearTimeout(window._animGate);
          window._animGate = setTimeout(()=>document.body.classList.remove("anim-in"), 800);
        }
        if(typeof window._runCountUps==="function") window._runCountUps(c);
      } else if(typeof _cntFmt==="function"){
        c.querySelectorAll(".cnt").forEach(el=>{ if(!el.dataset.done){ el.dataset.done="1"; el.textContent=_cntFmt(el); } });
      }
      if(state.tab==="Date & Time" && typeof window._dtInit==="function") window._dtInit();
      // The photo annotator is a full-screen overlay, so it is appended after
      // the tab has painted rather than being owned by any single screen.
      if(window._xlPick && typeof renderXlPicker==="function"){
        c.insertAdjacentHTML("beforeend", renderXlPicker());
      }
      if(window._profile && typeof renderProfilePanel==="function"){
        c.insertAdjacentHTML("beforeend", renderProfilePanel());
      }
      // v288: an evaluation being started, written, approved, signed or self-assessed
      if((window._evOpen || window._evNew || window._evSelfOpen) && typeof renderEvalPanel==="function"){
        c.insertAdjacentHTML("beforeend", renderEvalPanel());
        try{ _evRestoreScroll(); }catch(e){}
      }
      if(window._loc360 && typeof renderLocReportPanel==="function"){
        c.insertAdjacentHTML("beforeend", renderLocReportPanel());
      }
      if(window._gsOpen && typeof renderGlobalSearch==="function"){
        c.insertAdjacentHTML("beforeend", renderGlobalSearch());
        setTimeout(()=>{ const e=document.getElementById("gsInput"); if(e && document.activeElement!==e) e.focus(); }, 40);
      }
      if(window._anno && typeof renderAnnoEditor==="function"){
        c.insertAdjacentHTML("beforeend", renderAnnoEditor());
        if(typeof annoPaint==="function") setTimeout(annoPaint, 40);
      }
      mCardsLabel(c);   // v282: wide tables read as cards on a phone
      // v284: a form with a sticky Save bar owns the bottom of the screen, so
      // the quick-add button steps aside while one is showing.
      // v322: only while the bar is pinned; unpinned it sits at the end of the form.
      const _fb = !!c.querySelector(".form-savebar");
      document.body.classList.toggle("has-savebar", savebarPinned() && _fb);
      document.body.classList.toggle("has-formbar", _fb);   // v331: + button steps aside, pinned or not
      _sbApply();
    }catch(e){}
    // Synchronous — runs before the browser paints, so there is no visible jump
    try{ _uiRestore(_snap); }catch(e){}
    try{ _sbAfterRender(); }catch(e){}   // v326: keyboard state + keep the focused field clear of the bar
  }
  catch(err){
    console.error("Render failed:", state.tab, err);
    c.innerHTML=`<div class="card" style="border-left:4px solid var(--red)"><div class="empty" style="color:var(--red);font-style:normal">⚠️ ${escapeHtml(state.tab)} failed to render<br><span style="font-size:11px;color:var(--muted)">${escapeHtml((err&&err.message)||String(err))}</span></div></div>`;
  }
  if(window.__navFade){
    window.__navFade=false;
    c.classList.remove("content-fade"); if(!window._swipeNav){ void c.offsetWidth; c.classList.add("content-fade"); }
  }
  // Navigation lands at the top; without this the document keeps the offset of
  // the view you just left and the new form opens half-way down.
  if(_isNav){ try{ const se=document.scrollingElement||document.documentElement; if(se) se.scrollTop=0; }catch(e){} }
  try{ if(typeof dwSlSee==="function") dwSlSee(); }catch(e){ console.warn("select:", e); }   // v389: what is ticked among the drawings (27)
  try{ if(typeof gbPlace==="function") gbPlace(); }catch(e){ console.warn("back:", e); }   // v386: the page Back returns to (165)
}

// Coalesce data-driven re-renders: any burst of Firestore snapshots in the
// same frame collapses into ONE renderTab (was: 27+ full renders on load).
let _renderQueued=false;
function scheduleRender(){
  // During the opening seconds Firebase delivers ~30 collection snapshots. One
  // render per animation frame meant ~30 full DOM rebuilds in about a second,
  // and the layout visibly jumped as each batch of data arrived — that is the
  // rapid shake on first launch. While the stream is still flowing we coalesce
  // far more aggressively; once it settles we go back to frame-accurate paints.
  if(!window._bootSettled){
    clearTimeout(window._bootRenderTimer);
    window._bootRenderTimer = setTimeout(_paintData, 260);
    return;
  }
  if(_renderQueued) return;
  _renderQueued=true;
  requestAnimationFrame(()=>{ _renderQueued=false; _paintData(); });
}
// v347: news from the server waits a moment while the screen is in the middle of
// something it cannot carry over: a signature between two strokes, a word being
// typed (redrawn inside it, a phone's keyboard put its first letters twice), the
// finger that is swiping to the next tab. The rest (words, ticks and open sections
// that are stored nowhere yet) goes over to the new screen: see _uiSnapshot.
let _heldPaint=null;
let _typedAt=0, _wordOpen=false;                          // a phone's keyboard keeps the word open until the space
["compositionstart","compositionend"].forEach((n, i)=>document.addEventListener(n, ()=>{ _wordOpen=!i; }, true));
document.addEventListener("input", ()=>{ _typedAt=Date.now(); }, true);
function _halfEntered(){
  if(Date.now() - (window._sigLastDraw||0) < 4000) return true;
  if(_sw && _sw.on && Date.now() - _sw.at < 3000) return true;                    // what the finger touches must stay
  const c=$("content"), a=document.activeElement;
  return !!(Date.now() - _typedAt < (_wordOpen ? 15000 : 1500) && c && a && a!==c && c.contains(a) && (a.isContentEditable || /^(INPUT|TEXTAREA)$/.test(a.tagName)));
}
function _paintData(){
  clearTimeout(_heldPaint);
  if(!state.initialized) return;
  if(_halfEntered()){ _heldPaint=setTimeout(_paintData, 700); return; }
  _dataPaint=true; try{ renderTab(); }finally{ _dataPaint=false; }
}
window.render=renderTab;

// ═══════════════════════════════════════════════════════════════════════
//  SUMMARY & DASHBOARD
// ═══════════════════════════════════════════════════════════════════════
// ═══════════════════════════════════════════════════════════════════════
//  PERIOD MANAGEMENT (editable label, persisted per-user in localStorage)
// ═══════════════════════════════════════════════════════════════════════
// ═══ PERIOD / DATE-RANGE SYSTEM ═══
// Stored as two real dates (ISO yyyy-mm-dd) in localStorage.
// Empty = no filter (show all). The label is derived from the dates.
function _periodKey(which){
  const uid = (state.profile && state.profile.uid) ? state.profile.uid : "anon";
  return `opt_period_${which}_${uid}`;
}
function getPeriodFrom(){ return localStorage.getItem(_periodKey("from")) || ""; }
function getPeriodTo(){   return localStorage.getItem(_periodKey("to"))   || ""; }
function setPeriodRange(from, to){
  if(from) localStorage.setItem(_periodKey("from"), from); else localStorage.removeItem(_periodKey("from"));
  if(to)   localStorage.setItem(_periodKey("to"), to);     else localStorage.removeItem(_periodKey("to"));
}
// Human-readable label for the header and reports
function getPeriod(){
  const f = getPeriodFrom(), t = getPeriodTo();
  if(!f && !t) return "All time";      // v342: it named the current month while nothing was filtered, so a year of hours was issued as "December 2026"
  const fmt = (s)=>{ if(!s) return "…"; const d=new Date(s+"T00:00:00"); return d.toLocaleDateString("en-GB",{day:"2-digit",month:"short",year:"numeric"}); };
  if(f && t) return `${fmt(f)} → ${fmt(t)}`;
  if(f) return `From ${fmt(f)}`;
  return `Until ${fmt(t)}`;
}
// Legacy setter kept for compatibility (no-op text path)
function setPeriod(v){ /* replaced by setPeriodRange */ }

// ── CENTRAL DATE FILTER ──
// Returns true if a record's date falls within the active period range.
// Records without dates pass only when no filter is active.
function inActivePeriod(dateStr){
  const f = getPeriodFrom(), t = getPeriodTo();
  if(!f && !t) return true;        // no filter → everything passes
  if(!dateStr) return false;       // filtered but record has no date
  const d = String(dateStr).slice(0,10);
  if(f && d < f) return false;
  if(t && d > t) return false;
  return true;
}
// Apply the active period filter to an array of records (by their .date field)
function filterByPeriod(rows, dateField="date"){
  const f = getPeriodFrom(), t = getPeriodTo();
  if(!f && !t) return rows;
  // Entries dated by their start (work, overtime) are trimmed to the period,
  // so a night shift is charged to the days it was actually worked. Anything
  // dated another way (a leave's "from") is filtered exactly as before.
  if(dateField !== "date") return rows.filter(r=>inActivePeriod(r[dateField]));
  return rowsInRange(rows, f, t);
}

window.editPeriod=function(e){
  if(e) e.stopPropagation();
  openPeriodDialog();
};

// Date-range picker dialog (replaces the old text prompt)
function openPeriodDialog(){
  const f = getPeriodFrom(), t = getPeriodTo();
  const existing = document.getElementById("periodDialog");
  if(existing) existing.remove();
  const html = `
    <div id="periodDialog" style="position:fixed;inset:0;background:rgba(var(--r0A162E,10,22,46),0.6);z-index:99999;display:flex;align-items:flex-start;justify-content:center;padding:20px;overflow-y:auto" onclick="if(event.target===this)this.remove()">
      <div style="background:var(--card);border-radius:16px;max-width:380px;width:100%;overflow:hidden;box-shadow:0 20px 60px rgba(0,0,0,0.3);margin:auto 0">
        <div style="background:linear-gradient(135deg,var(--t03308B,#03308B),var(--t1A4DB5,#1a4db5));padding:18px 22px;color:white">
          <div style="font-size:16px;font-weight:700">📅 Reporting Period</div>
          <div style="font-size:11px;opacity:0.7;margin-top:2px">All tabs and reports will filter to this date range</div>
        </div>
        <div style="padding:20px 22px">
          <div style="margin-bottom:14px">
            <label style="font-size:12px;font-weight:600;color:var(--t475569,#475569);display:block;margin-bottom:5px">From Date</label>
            <input type="date" id="pdFrom" value="${f}" style="width:100%;padding:11px;border:1px solid var(--tCBD5E1,#CBD5E1);border-radius:8px;font-size:14px">
          </div>
          <div style="margin-bottom:18px">
            <label style="font-size:12px;font-weight:600;color:var(--t475569,#475569);display:block;margin-bottom:5px">To Date</label>
            <input type="date" id="pdTo" value="${t}" style="width:100%;padding:11px;border:1px solid var(--tCBD5E1,#CBD5E1);border-radius:8px;font-size:14px">
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:18px">
            <button onclick="window.applyPeriodPreset('thisMonth')" style="flex:1;min-width:90px;padding:7px;background:var(--tF1F5F9,#F1F5F9);border:1px solid var(--tE2E8F0,#E2E8F0);border-radius:8px;font-size:11px;font-weight:600;cursor:pointer;color:var(--t334155,#334155)">This Month</button>
            <button onclick="window.applyPeriodPreset('lastMonth')" style="flex:1;min-width:90px;padding:7px;background:var(--tF1F5F9,#F1F5F9);border:1px solid var(--tE2E8F0,#E2E8F0);border-radius:8px;font-size:11px;font-weight:600;cursor:pointer;color:var(--t334155,#334155)">Last Month</button>
            <button onclick="window.applyPeriodPreset('thisYear')" style="flex:1;min-width:90px;padding:7px;background:var(--tF1F5F9,#F1F5F9);border:1px solid var(--tE2E8F0,#E2E8F0);border-radius:8px;font-size:11px;font-weight:600;cursor:pointer;color:var(--t334155,#334155)">This Year</button>
          </div>
          <div style="display:flex;gap:8px">
            <button onclick="window.savePeriodDialog()" style="flex:1;padding:12px;background:var(--t03308B,#03308B);color:var(--acc,#C9A84C);border:none;border-radius:8px;font-size:14px;font-weight:700;cursor:pointer">Apply Filter</button>
            <button onclick="window.clearPeriodDialog()" style="padding:12px 16px;background:#FEE2E2;color:#C62828;border:1px solid #FCA5A5;border-radius:8px;font-size:13px;font-weight:600;cursor:pointer">Clear</button>
          </div>
          <button onclick="document.getElementById('periodDialog').remove()" style="width:100%;margin-top:8px;padding:9px;background:none;border:none;color:var(--muted);font-size:12px;cursor:pointer">Cancel</button>
        </div>
      </div>
    </div>`;
  document.body.insertAdjacentHTML("beforeend", html);
}
window.applyPeriodPreset=function(which){
  // v324: the business day, read as a local date. toISOString() turned local
  // midnight into the day before on a phone east of Greenwich (Iraq, UTC+3),
  // so "This Month" started on the last day of the previous month.
  const _td=String(today()).split("-").map(Number);
  const now=(_td.length===3 && _td.every(n=>n>0)) ? new Date(_td[0],_td[1]-1,_td[2]) : new Date();
  let from, to;
  if(which==="thisMonth"){
    from=new Date(now.getFullYear(),now.getMonth(),1);
    to=new Date(now.getFullYear(),now.getMonth()+1,0);
  } else if(which==="lastMonth"){
    from=new Date(now.getFullYear(),now.getMonth()-1,1);
    to=new Date(now.getFullYear(),now.getMonth(),0);
  } else if(which==="thisYear"){
    from=new Date(now.getFullYear(),0,1);
    to=new Date(now.getFullYear(),11,31);
  }
  const iso=(d)=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
  const fEl=document.getElementById("pdFrom"), tEl=document.getElementById("pdTo");
  if(fEl) fEl.value=iso(from);
  if(tEl) tEl.value=iso(to);
};
window.savePeriodDialog=function(){
  const f=document.getElementById("pdFrom")?.value||"";
  const t=document.getElementById("pdTo")?.value||"";
  if(f && t && f > t){ toast("From date must be before To date"); return; }
  setPeriodRange(f, t);
  document.getElementById("periodDialog")?.remove();
  renderApp();
  toast(f||t ? "Period filter applied ✓" : "Filter cleared");
};
window.clearPeriodDialog=function(){
  setPeriodRange("", "");
  document.getElementById("periodDialog")?.remove();
  renderApp();
  toast("Showing all dates");
};

// ═══════════════════════════════════════════════════════════════════════
//  SEQUENTIAL REPORT NUMBERING — RPT-YYYY-NNNN
// ═══════════════════════════════════════════════════════════════════════
// ═══════════════════════════════════════════════════════════════════════
//  GPS LOCATION CAPTURE + PER-EMPLOYEE PERMISSIONS
// ═══════════════════════════════════════════════════════════════════════
// Get user's GPS position. Returns {lat, lng, accuracy} or {denied:true}
function captureGPS(){
  return new Promise((resolve)=>{
    if(!navigator.geolocation){
      resolve({denied:true, reason:"GPS not supported on this device"});
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos)=>{
        if(typeof window.sunPosSet==="function") window.sunPosSet(pos.coords.latitude, pos.coords.longitude);   // v341: for the sun's times, to about 1 km
        resolve({
          lat: +pos.coords.latitude.toFixed(6),
          lng: +pos.coords.longitude.toFixed(6),
          accuracy: Math.round(pos.coords.accuracy||0)
        });
      },
      (err)=>{
        resolve({denied:true, reason: err.code===1 ? "Location permission denied" : "Location unavailable"});
      },
      {enableHighAccuracy:true, timeout:10000, maximumAge:60000}
    );
  });
}
function gpsMapLink(lat,lng){
  return `https://www.google.com/maps?q=${lat},${lng}`;
}
function gpsBadgeHTML(r){
  if(r.gpsLat && r.gpsLng){
    return `<a href="${gpsMapLink(r.gpsLat,r.gpsLng)}" target="_blank" rel="noopener" style="display:inline-flex;align-items:center;gap:3px;background:#E8F5E9;color:#2E7D32;padding:2px 8px;border-radius:12px;font-size:10px;font-weight:700;text-decoration:none">🛰️ GPS</a>`;
  }
  if(r.gpsDenied){
    return `<span style="display:inline-flex;align-items:center;gap:3px;background:#FFEBEE;color:#C62828;padding:2px 8px;border-radius:12px;font-size:10px;font-weight:600" title="${escapeHtml(r.gpsDenied)}">🚫 GPS</span>`;
  }
  return '';
}

// ── Per-employee entry permissions (managed by Admin in Users tab) ──
// Stored in Firestore: collection "employeePermissions", doc id = employee name
// Fields: { gpsRequired: bool, resolutionRequired: bool }
// Defaults if no record: gpsRequired=true, resolutionRequired=true (for employees)
function getEmpPermissions(employeeName){
  const p = (state.employeePermissions||[]).find(x=>x.id===employeeName || x.employee===employeeName);
  return {
    gpsRequired:        p ? (p.gpsRequired        !== false) : true,
    resolutionRequired: p ? (p.resolutionRequired !== false) : true,
    equipmentRequired:  p ? (p.equipmentRequired  === true)  : false,  // OFF by default
    deviceTracking:     p ? (p.deviceTracking     === true)  : false,  // OFF: show Device picker in Daily Log
    fullDeviceEdit:     p ? (p.fullDeviceEdit      === true)  : false,  // OFF: edit ALL device fields (else Status+InstallDate only)
    // v285: on which kinds of day this person is paid overtime. ON unless an
    // admin turns it off, so overtime logged before v285 keeps counting.
    otWork:             p ? (p.otWork    !== false) : true,
    otWeekend:          p ? (p.otWeekend !== false) : true,
    otHoliday:          p ? (p.otHoliday !== false) : true,
  };
}
async function saveEmpPermissions(employeeName, perms){
  if(!isAdmin()) return toast("Admin only");
  try{
  const {db, doc, setDoc} = window.__fb;
  // v286: start from the stored document so fields kept beside the
  // permissions (the person's own schedule) are never wiped by a toggle.
  const _raw = (state.employeePermissions||[]).find(x=>x.id===employeeName || x.employee===employeeName) || {};
  const {id:_rid, ..._keep} = _raw;
  window._lastWriteLocalOnly = (await _ackWrite(setDoc(doc(db, "employeePermissions", employeeName), {
    ..._keep,
    employee: employeeName,
    gpsRequired:        !!perms.gpsRequired,
    resolutionRequired: !!perms.resolutionRequired,
    equipmentRequired:  !!perms.equipmentRequired,
    deviceTracking:     !!perms.deviceTracking,
    fullDeviceEdit:     !!perms.fullDeviceEdit,
    otWork:             perms.otWork    !== false,
    otWeekend:          perms.otWeekend !== false,
    otHoliday:          perms.otHoliday !== false,
    updatedBy: state.profile.uid,
    updatedAt: new Date().toISOString(),
  }))) === "local";
  saveToast(`Permissions updated for ${employeeName} ✓`);
  }catch(e){ console.error(e); toast("⚠ Not saved: "+((e&&e.message)||e)); render(); }   // v342: a refused or offline save used to say nothing at all
}
// v286 — a person's own working schedule (admin). sched: {own, start, end,
// restDays:[0-6], periods:[{id,name,from,to,start,end}]}. own:false returns
// them to the company schedule; their own values are kept for next time.
async function saveEmpSchedule(employeeName, sched){
  if(!isAdmin()) { toast("Admin only"); return false; }
  const own = !!(sched && sched.own);
  const st = String(sched && sched.start || ""), en = String(sched && sched.end || "");
  if(own && (st || en) && !(_HM_RE.test(st) && _HM_RE.test(en) && st!==en)){ toast("\u26a0 Enter a start and an end time for the working hours"); return false; }
  const rd = (sched && Array.isArray(sched.restDays)) ? sched.restDays.map(Number).filter(n=>Number.isInteger(n) && n>=0 && n<=6) : null;
  const _raw = (state.employeePermissions||[]).find(x=>x.id===employeeName || x.employee===employeeName) || {};
  const {id:_rid, ..._keep} = _raw;
  const next = {..._keep, employee:employeeName, schedOwn:own, workStart:st, workEnd:en,
    restDays:rd, schedPeriods:_periodsOf(sched && sched.periods),
    updatedBy:(state.profile&&state.profile.uid)||"", updatedAt:new Date().toISOString()};
  try{
    const {db, doc, setDoc} = window.__fb;
    await _ackWrite(setDoc(doc(db, "employeePermissions", employeeName), next));
    // Show it at once; the live listener confirms it.
    const list = state.employeePermissions || (state.employeePermissions = []);
    const k = list.findIndex(x=>x.id===employeeName || x.employee===employeeName);
    if(k>=0) list.splice(k, 1, {...next, id:employeeName}); else list.push({...next, id:employeeName});
    saveToast(`Schedule saved for ${employeeName} \u2713`);
    return true;
  }catch(e){ toast("\u26a0 Could not save: "+((e&&e.message)||e)); return false; }
}
window.saveEmpSchedule = saveEmpSchedule;
window.toggleEmpPerm = async function(employeeName, field){
  const cur = getEmpPermissions(employeeName);
  cur[field] = !cur[field];
  await saveEmpPermissions(employeeName, cur);
};

// ── Per-CLIENT entry permissions (managed by Admin in Users tab) ──
// Stored in Firestore: collection "clientPermissions", doc id = client record id
// All OFF by default — the admin opts each client in.
function getClientPermissions(clientId){
  const p = (state.clientPermissions||[]).find(x=>x.id===clientId || x.clientId===clientId);
  return {
    projectDetails: p ? (p.projectDetails === true) : false,  // see Project/Code/Areas/Sites/Devices in Requests
    deviceEditSuggest: p ? (p.deviceEditSuggest === true) : false,  // suggest device edits (admin approves)
    portalFilters: p ? (p.portalFilters === true) : false,  // filter bar in client portal
    reportsExport: p ? (p.reportsExport === true) : false,  // PDF/Excel report buttons
    repSummary: p ? (p.repSummary !== false) : true,   // report content toggles (default on)
    repWorkLog: p ? (p.repWorkLog !== false) : true,
    repDevices: p ? (p.repDevices !== false) : true,
    repRequests: p ? (p.repRequests !== false) : true,
  };
}
async function saveClientPermissions(clientId, perms){
  if(!isAdmin()) return toast("Admin only");
  const {db, doc, setDoc} = window.__fb;
  try{
  window._lastWriteLocalOnly = (await _ackWrite(setDoc(doc(db, "clientPermissions", clientId), {
    clientId: clientId,
    projectDetails:    !!perms.projectDetails,
    deviceEditSuggest: !!perms.deviceEditSuggest,
    portalFilters:     !!perms.portalFilters,
    reportsExport:     !!perms.reportsExport,
    repSummary:  perms.repSummary  !== false,
    repWorkLog:  perms.repWorkLog  !== false,
    repDevices:  perms.repDevices  !== false,
    repRequests: perms.repRequests !== false,
    updatedBy: state.profile.uid,
    updatedAt: new Date().toISOString(),
  }))) === "local";
  saveToast("Client permissions updated ✓");
  }catch(e){ console.error(e); toast("⚠ Not saved: "+((e&&e.message)||e)); render(); }
}
window.toggleClientPerm = async function(clientId, field){
  const cur = getClientPermissions(clientId);
  cur[field] = !cur[field];
  await saveClientPermissions(clientId, cur);
};
// Permissions of the currently signed-in client (empty perms if not linked)
function myClientPermissions(){
  const c = getMyClientRecord();
  return c ? getClientPermissions(c.id) : getClientPermissions("__none__");
}

// ═══════════════════════════════════════════════════════════════════════
//  DAILY LOG ENTRY AUTO-NUMBERING
// ═══════════════════════════════════════════════════════════════════════
// Returns next entry number based on current max in state.daily
function getNextDailyEntryNo(){
  if(!state.daily || state.daily.length === 0) return 1;
  const nums = state.daily
    .map(r => parseInt(r.entryNo || 0))
    .filter(n => !isNaN(n) && n > 0);
  return nums.length > 0 ? Math.max(...nums) + 1 : state.daily.length + 1;
}
function formatEntryNo(n){
  return String(n).padStart(3, "0");
}

// Assign entry numbers to existing entries that don't have one
// Called once by admin from Profile — sorts by date then assigns 001,002...
async function assignEntryNumbersToExisting(){
  const {db, doc, updateDoc} = window.__fb;
  if(!db) return toast("Database not ready");
  const sorted = [...state.daily].sort((a,b)=>{
    const d = (a.date||"").localeCompare(b.date||"");
    if(d !== 0) return d;
    return (a.start||"").localeCompare(b.start||"");
  });
  // v342: after the highest number in use, never the row's own position: with
  // some entries numbered already, the position was usually another entry's
  // number. Only the number is written, not a whole older copy of the entry.
  let n = sorted.reduce((m, r) => Math.max(m, parseInt(r.entryNo) || 0), 0);
  const jobs = sorted.filter(r => !r.entryNo).map(r => ({id:r.id, no:++n}));
  const res = await runBulk("entry-no", jobs, j => _ackWrite(updateDoc(doc(db, "daily", j.id), {entryNo:j.no})), "Numbering");
  if(res) toast(`Assigned numbers to ${res.done} entries ✓` + (res.failed ? ` — ${res.failed} not saved, run it again` : ""));
}
// v342: every entry has its own number, also when two phones took the same next
// one (both offline, or saved in the same moment). Once both have arrived, the
// later of the two (a record's id begins with the time it was made) gets the
// next free number, on the phone of whoever wrote it, or on an admin's.
let _entryNoT = null;
function _entryNoCheck(){
  clearTimeout(_entryNoT);
  _entryNoT = setTimeout(async () => {
    try{
      const me = state.profile && state.profile.uid;
      if(!me || isClient() || isOffline() || window._syncPending || !winAllLoaded()) return;
      const from = _dateAdd(today(), -7), by = new Map(), late = [];
      (state.daily||[]).forEach(r => { const k = Number(r.entryNo) || 0; if(k){ const L = by.get(k); if(L) L.push(r); else by.set(k, [r]); } });
      by.forEach(L => {
        if(L.length < 2) return;
        L.sort((a, b) => String(a.id).localeCompare(String(b.id)));
        L.slice(1).forEach(r => { if(String(r.date||"") >= from && (r.createdBy === me || isAdmin())) late.push(r); });
      });
      if(!late.length) return;
      const {db, doc, updateDoc} = window.__fb;
      let n = getNextDailyEntryNo();
      for(const r of late.slice(0, 20)) await _ackWrite(updateDoc(doc(db, "daily", r.id), {entryNo:n++}));
    }catch(e){ console.warn("entry numbers:", e); }
  }, 4000 + Math.random() * 4000);
}

// Reset daily entry counter (sets all entries to re-number from 1 on next assignEntryNumbers call)
async function resetDailyEntryCounter(){
  if(!isAdmin()) return;
  if(!await uiConfirm("Reset daily entry counter?\n\nThis will remove numbering from all entries. Use \"Assign Numbers\" after to re-number from 001.")) return;
  const {db, doc, updateDoc, deleteField} = window.__fb;
  if(!updateDoc || !deleteField){
    toast("Update function not available — please refresh");
    return;
  }
  const res = await runBulk("entry-no", state.daily.filter(r => r.entryNo), r => _ackWrite(updateDoc(doc(db, "daily", r.id), { entryNo: deleteField() })), "Removing numbers");   // v342: with progress, and offline too
  if(res) toast(`Numbers removed from ${res.done} entries ✓ — use Assign Numbers to re-number` + (res.failed ? ` (${res.failed} not saved, run it again)` : ""));
}



// ── Surface palettes (v185) ────────────────────────────────────────────
// These change the surface the main colour sits on (v346: the main colour is a
// choice of its own, and Classic takes a breath of it). Stored
// per device rather than per account, because glare depends on where the
// person is standing, not on who they are.
const PALETTES = [
  {id:"light",    lb:"Classic",  sw:"#F5F8FC", note:"White, with a touch of the main colour"},
  {id:"sand",     lb:"Sand",     sw:"#F4F0E6", note:"Warm ivory \u2014 least glare in sunlight"},
  {id:"slate",    lb:"Slate",    sw:"#E7EDF4", note:"Cool grey-blue \u2014 tables separate clearly"},
  {id:"mist",     lb:"Mist",     sw:"#E8F1EF", note:"Soft teal \u2014 the freshest"},
  {id:"graphite", lb:"Graphite", sw:"#E9EAEC", note:"Neutral \u2014 no cast on photos"},
];
function currentPalette(){
  try{ return localStorage.getItem("girek-palette") || "light"; }catch(e){ return "light"; }
}
function applyPalette(id){
  const r=document.documentElement;
  if(!id || id==="light") r.removeAttribute("data-palette");
  else r.setAttribute("data-palette", id);
}
window.setPalette = function(id){
  if(!PALETTES.some(p=>p.id===id)) return;
  try{ localStorage.setItem("girek-palette", id); }catch(e){}
  applyThemePref();                                // v341: Sand stays while the sun is low
  render();
};
Object.assign(window,{PALETTES, currentPalette, applyPalette});

// ── Light / Dark / Auto theme (persisted per device) ──
// v284: "Auto" follows the phone's own light/dark setting, live, and is what
// anyone who never chose gets. Choosing Light or Dark (here, or with the
// header button) is kept until they pick Auto again. index.html applies the
// same rule before the first paint so the app never flashes the wrong theme.
const _mqDark = (typeof window.matchMedia==="function") ? window.matchMedia("(prefers-color-scheme: dark)") : null;
function themePref(){
  try{ const t=localStorage.getItem('girek-theme'); return (t==="dark"||t==="light"||t==="sun") ? t : "auto"; }catch(e){ return "auto"; }
}
// v341: "sun": the look follows the sun (61-plus.js): "day", "warm" or "night"; "" when not chosen
function sunLook(){
  if(themePref()!=="sun") return "";
  return typeof window.sunPhaseNow==="function" ? window.sunPhaseNow() : (document.documentElement.getAttribute("data-phase") || "day");
}
function applyThemePref(){
  const pref = themePref();
  const look = sunLook();
  const dark = pref==="dark" || look==="night" || (pref==="auto" && !!(_mqDark && _mqDark.matches));
  const r = document.documentElement;
  if(look) r.setAttribute("data-phase", look); else r.removeAttribute("data-phase");
  applyPalette(look==="warm" ? "sand" : currentPalette());
  if(dark) r.setAttribute('data-theme','dark'); else r.removeAttribute('data-theme');
  const b = document.getElementById('themeBtn'); if(b) b.innerHTML = dark ? ICON_SUN : ICON_MOON;
  return dark;
}
function setThemePref(p){
  try{ if(p==="dark"||p==="light"||p==="sun") localStorage.setItem('girek-theme', p); else localStorage.removeItem('girek-theme'); }catch(e){}
  applyThemePref(); applyDisplayPrefs();
  if(p==="sun" && typeof window.sunTick==="function") window.sunTick();
}
// The header button flips what is on screen now, and that becomes a choice.
function toggleTheme(){
  const dark = document.documentElement.getAttribute('data-theme')==='dark', sun = themePref()==="sun";
  setThemePref(dark ? 'light' : 'dark');
  if(sun) toast("Colours no longer follow the sun \u2014 choose Sun again in Settings, This Device");
}
if(_mqDark && !window._mqDarkWired){
  window._mqDarkWired = true;
  const _onSysTheme = ()=>{
    if(themePref()!=="auto") return;
    applyThemePref();
    try{ if(typeof scheduleRender==="function") scheduleRender(); }catch(e){}
  };
  try{ _mqDark.addEventListener("change", _onSysTheme); }
  catch(e){ try{ _mqDark.addListener(_onSysTheme); }catch(_){} }
}
Object.assign(window,{toggleTheme, setThemePref, themePref, applyThemePref, sunLook});

// ═══ v325 · Outdoor (sun) mode and text size — per device ═══════════════
// Outdoor: white page, black text, darker greys and firm card edges, for a
// phone read in direct sun. It applies in Light; Dark keeps its own look.
// Text size enlarges the page under the header (CSS zoom, so the hundreds of
// sizes written inside the screens grow too). A screen that holds a drawing
// surface (signature, photo marking) stays at normal size, because finger
// positions on a canvas are measured in unzoomed pixels.
const TEXT_SIZES = [{id:"n", lb:"Normal", z:1}, {id:"l", lb:"Large", z:1.12}, {id:"xl", lb:"Larger", z:1.25}];
function sunMode(){ try{ return localStorage.getItem("girek-sun") === "1"; }catch(e){ return false; } }
function textSize(){ try{ const v = localStorage.getItem("girek-textsize"); return TEXT_SIZES.some(t => t.id === v) ? v : "n"; }catch(e){ return "n"; } }
function applyDisplayPrefs(){
  try{
    const r = document.documentElement;
    const look = sunLook();                    // v341: Outdoor by day when the look follows the sun
    if(look ? look==="day" : sunMode()) r.setAttribute("data-sun", "1"); else r.removeAttribute("data-sun");
    const t = textSize();
    if(t === "n") r.removeAttribute("data-ts"); else r.setAttribute("data-ts", t);
  }catch(e){}
}
function setSunMode(on){
  try{ if(on) localStorage.setItem("girek-sun", "1"); else localStorage.removeItem("girek-sun"); }catch(e){}
  applyDisplayPrefs(); try{ render(); }catch(e){}
}
function setTextSize(id){
  if(!TEXT_SIZES.some(t => t.id === id)) return;
  try{ if(id === "n") localStorage.removeItem("girek-textsize"); else localStorage.setItem("girek-textsize", id); }catch(e){}
  applyDisplayPrefs(); try{ render(); }catch(e){}
}
applyDisplayPrefs();
Object.assign(window, {TEXT_SIZES, sunMode, textSize, applyDisplayPrefs, setSunMode, setTextSize});

// Header shrinks subtly on scroll (glass effect pairs with CSS).
// Two thresholds, not one (v275): shrinking the header moves the page by a few
// pixels, and with a single 40px line that movement crossed it straight back —
// near the top of a page the header pulsed in and out and the page shook.
window.addEventListener('scroll',()=>{try{
  const y=window.scrollY||0, on=document.body.classList.contains('hdr-compact');
  if(!on && y>72) document.body.classList.add('hdr-compact');
  else if(on && y<16) document.body.classList.remove('hdr-compact');
}catch(e){}} ,{passive:true});

// ── Connection awareness: badge + toasts, so field staff always know ──
window.addEventListener('offline',()=>{try{if(window._shareMode)return;paintSyncPill();const d=document.getElementById('netDot');if(d)d.style.display='inline-flex';toast('⚠ Offline — your changes are saved locally and will sync automatically');}catch(e){}});
window.addEventListener('online',()=>{try{if(window._shareMode)return;paintSyncPill();const d=document.getElementById('netDot');if(d)d.style.display='none';toast('Back online — syncing ✓');}catch(e){}});

// ═══════════════════════════════════════════════════════════════════════
//  SMART ALERTS — proactive, computed from state (offline-safe, read-only)
//  Surfaces things you'd otherwise have to go looking for. Admin/HR only.
// ═══════════════════════════════════════════════════════════════════════

// ── Alert snoozing: hide an alert for 7 days; it returns if still unresolved ──
// v347: per account. On a shared phone or PC an alert put away by one person was hidden from the next one too.
const SNOOZE_KEY='girek-alert-snooze';
function _snoozeKey(){ const u=(state.profile&&state.profile.uid)||""; return u ? SNOOZE_KEY+"-"+u : SNOOZE_KEY; }
function _snoozeMap(){ try{ return JSON.parse(localStorage.getItem(_snoozeKey())||'{}'); }catch(e){ return {}; } }
function isSnoozed(key){ const t=_snoozeMap()[key]; return t ? (Date.now() < t) : false; }
window.snoozeAlert=function(key){
  try{ const m=_snoozeMap(); m[key]=Date.now()+7*864e5; localStorage.setItem(_snoozeKey(),JSON.stringify(m)); }catch(e){}
  toast("Snoozed 7 days — returns if unresolved");
  try{ if(typeof closeNotifPanel==="function") closeNotifPanel(); }catch(e){}
  render();
};
// ── DEVICE (system-tray) NOTIFICATIONS — fire while the app is open/background ──
let _seenNotifIds=null;
function sysNotifEnabled(){ try{ return localStorage.getItem('girek-sysnotif')==='on'
  && typeof Notification!=='undefined' && Notification.permission==='granted'; }catch(e){ return false; } }
function _sysNotifyNew(items){
  const me=state.profile&&state.profile.uid; if(!me) return;
  const mine=items.filter(n=>n.toUid===me);
  if(_seenNotifIds===null){ _seenNotifIds=new Set(mine.map(n=>n.id)); return; }   // baseline: no spam on load
  const fresh=mine.filter(n=>!_seenNotifIds.has(n.id));
  fresh.forEach(n=>_seenNotifIds.add(n.id));
  if(!fresh.length || !sysNotifEnabled()) return;
  fresh.slice(0,3).forEach(n=>{
    const title=n.title||"Girêk"; const body=n.body||n.text||n.msg||n.message||"";
    try{
      if(navigator.serviceWorker&&navigator.serviceWorker.ready){
        navigator.serviceWorker.ready.then(reg=>reg.showNotification(title,{body,tag:'girek-'+n.id,data:{nid:n.id},icon:'./icons/girek-192.png',vibrate:[80,40,80],renotify:false})).catch(()=>{});
      } else if(typeof Notification!=='undefined'){ new Notification(title,{body}); }
    }catch(e){}
  });
}
window.enableSysNotifs=async function(){
  try{
    if(typeof Notification==='undefined') return toast("⚠ Not supported on this browser");
    const p=await Notification.requestPermission();
    if(p==='granted'){
      try{ localStorage.setItem('girek-sysnotif','on'); }catch(e){}
      toast("🔔 Device notifications ON ✓");
      try{ navigator.serviceWorker.ready.then(reg=>reg.showNotification("Girêk",{body:"Device notifications are working ✓",vibrate:[80]})); }catch(e){}
    } else toast("⚠ Permission denied — allow notifications for this site in browser settings");
  }catch(e){ toast("⚠ "+e.message); }
  render();
};
// v322: pin the Save bar (Add Entry / Save & next person) above the bottom
// navigation, as since v284, or leave it at the end of the form. Kept on this
// device only, like the theme; pinned is the default.
function savebarPinned(){ try{ return localStorage.getItem("girek-savebar") !== "off"; }catch(e){ return true; } }
function _sbApply(){ try{ document.body.classList.toggle("savebar-free", !savebarPinned()); }catch(e){} }
function sbPinBtn(){
  // v326: a small chip in the form's title strip (phones only), no longer a
  // round button floating on the bar's top edge over the field above it.
  const on = savebarPinned();
  const tip = on ? "Pinned: the save buttons stay at the bottom of the screen and slide away while you scroll down. Tap to put them at the end of the form instead."
                 : "Not pinned: the save buttons are at the end of the form. Tap to keep them at the bottom of the screen.";
  return `<button type="button" class="sb-pin" aria-pressed="${on}" onclick="setSavebarPinned(${on ? "false" : "true"})" title="${tip}" aria-label="${on ? "Unpin the save buttons" : "Pin the save buttons"}">\u{1F4CC} ${on ? "Pinned" : "Not pinned"}</button>`;
}
window.setSavebarPinned = function(on){
  try{ localStorage.setItem("girek-savebar", on ? "on" : "off"); }catch(e){}
  _sbApply();
  toast(on ? "\u{1F4CC} Save buttons pinned to the bottom of the screen" : "Save buttons moved to the end of the form");
  render();
};
Object.assign(window, { savebarPinned, sbPinBtn, sbReveal, _kbSync });
window.disableSysNotifs=function(){ try{localStorage.setItem('girek-sysnotif','off');}catch(e){} toast("Device notifications OFF"); render(); };

// ── SLA config (settings/sla doc, admin-editable in Requests) ──
function getSLA(){
  const d=(state.settingsDocs||[]).find(x=>x.id==="sla")||{};
  return { responseHrs:Number(d.responseHrs)||24, completeHrs:Number(d.completeHrs)||72 };
}
// v370: a request list of the company's own may end in "Resolved" or "Finished": the clock of such a
// request never stopped and the bell rang for it; and "Not completed" stopped it. As isClosedStatus() reads them.
const REQ_FINAL_RE={test:s=>{ s=String(s==null?"":s); return /complet|closed|done|resolved|finished|rejected|cancel/i.test(s) && !OPEN_STATUS_RE.test(s); }};

function computeAlerts(){
  if(!(isAdmin()||isHR())) return [];
  const out=[], now=new Date();
  const daily=state.daily||[], devices=state.devices||[], projects=state.projects||[], reqs=state.clientRequests||[];
  const dstr=(n)=>_dateAdd(today(), -n);   // v324: from the business day, not UTC

  // 1) Warranty: expired + expiring within 30 days
  let expired=0, soon=0;
  devices.forEach(d=>{ const n=devWarrantyLeft(d); if(n!==null){ if(n<0)expired++; else if(n<=30)soon++; } });   // v342: covered through its last day
  if(expired>0) out.push({sev:"high",icon:"🛡️",title:`${expired} device${expired>1?'s':''} out of warranty`,meta:"Review renewals / replacements",go:()=>{window.assetFilterWarranty="expired";window.assetFilterProject="";window.assetFilterStatus="";switchTab("Assets");}});
  if(soon>0)    out.push({sev:"med",icon:"⏳",title:`${soon} ${soon>1?'warranties':'warranty'} expiring ≤ 30 days`,meta:"Plan ahead",go:()=>{window.assetFilterWarranty="soon30";window.assetFilterProject="";window.assetFilterStatus="";switchTab("Assets");}});

  // 2) Project health: over budget / near budget (needs estimatedHours)
  const projHrs={}; daily.forEach(r=>projectList(r).forEach(p=>{ projHrs[p]=(projHrs[p]||0)+projectShare(r,p,"duration"); }));   // v342: an entry shared between projects counts for each one's share
  projects.filter(p=>Number(p.estimatedHours||0)>0).forEach(p=>{
    if(REQ_FINAL_RE.test(p.status||"")) return;   // completed/closed projects need no budget watching
    const est=Number(p.estimatedHours), used=projHrs[(p.name||"").trim()]||0, pct=Math.round(used/est*100);   // HOURS on both sides
    if(pct>100) out.push({sev:"high",icon:"🏗️",key:"over|"+p.name,title:`${p.name} is over budget (${pct}%)`,meta:`${fmtHM(used)} of ${fmtHM(est)}`,go:()=>{window.assetFilterProject=p.name;switchTab("Analytics");}});
    else if(pct>=90) out.push({sev:"med",icon:"🏗️",key:"near|"+p.name,title:`${p.name} near budget (${pct}%)`,meta:"Watch closely",go:()=>switchTab("Analytics")});
  });

  // 3) Idle tracked employees: no entry in 3+ days
  const tracked={}; (state.users||[]).forEach(u=>{ if(u.isTrackedEmployee && u.employeeName && empOnRoll(u.employeeName)) tracked[u.employeeName]=null; });   // v342: not someone past their last working day
  daily.forEach(r=>{ if(r.employee && (r.employee in tracked)){ if(!tracked[r.employee]||r.date>tracked[r.employee]) tracked[r.employee]=r.date; } });
  const d3=dstr(3);
  Object.entries(tracked).forEach(([e,last])=>{
    if(!last) out.push({sev:"med",icon:"👤",title:`${e} has no work entries yet`,meta:"Tracked employee",go:()=>{window._logEmpFilter=e;switchTab("Daily Log");}});
    else if(last<d3) out.push({sev:"low",icon:"👤",title:`${e} — no entry since ${fmtDate(last)}`,meta:"3+ days idle",go:()=>{window._logEmpFilter=e;switchTab("Daily Log");}});
  });

  // 4) Pending client requests (new/unfinished) & device-edit suggestions
  const openReq=pendingRequestCount();
  if(openReq>0) out.push({sev:"med",icon:"📨",title:`${openReq} new client request${openReq>1?'s':''} awaiting review`,meta:"Requests tab",go:()=>switchTab("Requests")});

  // 4b) SLA breaches / at-risk on open client requests
  try{
    // Same engine as every other screen (v276): contract terms first, then global.
    const _r=slaOpenRisk(), br=_r.breached, wr=_r.atRisk;
    if(br>0) out.push({sev:"high",icon:"⏱",title:`${br} request${br>1?'s':''} breached SLA`,meta:"Respond now",go:()=>switchTab("Requests")});
    if(wr>0) out.push({sev:"med", icon:"⏱",title:`${wr} request${wr>1?'s':''} nearing SLA limit`,meta:"At risk",go:()=>switchTab("Requests")});
  }catch(e){}

  // 4c) Backup overdue (admin) — settings/backup {intervalDays, lastBackupAt}
  try{
    if(isAdmin()){
      const b=(state.settingsDocs||[]).find(x=>x.id==="backup")||{};
      const iv=Number(b.intervalDays)||7;
      const last=b.lastBackupAt?new Date(b.lastBackupAt).getTime():0;
      const days=Math.floor((Date.now()-last)/864e5);
      if(days>=iv) out.push({sev:days>=iv*2?"med":"low",icon:"🗄️",key:"backup",title:last?`Backup overdue — last one ${days}d ago`:"No backup taken yet",meta:`Target: every ${iv} days`,go:()=>switchTab("Recycle Bin")});
    }
  }catch(e){}

  // 4d) v343: records sent in with a former area or site name after a rename
  try{
    if(typeof placeLeft==="function" && !_plcBusy) placeLeft().forEach(x=>out.push({sev:"low",icon:"🗺️",title:`${x.n} record${x.n>1?'s':''} in ${x.p.name} still ${x.n>1?'carry':'carries'} a former area or site name`,meta:"Open the list and tap Update them",go:()=>{switchTab("Projects");openSitesModal(x.p.id);}}));
  }catch(e){}

  // 4e) v359: a project whose rename was cut short, or records sent in with its former name
  try{
    if(typeof prjLeft==="function" && !_prjBusy) prjLeft().forEach(x=>out.push({sev:"med",icon:"🏗️",title:x.n?`${x.n} record${x.n>1?'s':''} still ${x.n>1?'carry':'carries'} the former name of ${x.p.name}`:`The rename of ${x.p.name} is not finished`,meta:"Open Projects and tap Finish",go:()=>{window._projView="list";switchTab("Projects");}}));
  }catch(e){}

  // 5) Preventive maintenance due
  if(typeof pmStatusCounts==="function"){
    try{
      const pc=pmStatusCounts();
      if(pc.overdue>0) out.push({sev:"high",icon:"🛠️",title:`${pc.overdue} maintenance task${pc.overdue>1?'s':''} overdue`,meta:"Preventive maintenance",go:()=>switchTab("Maintenance")});
      if(pc.soon>0)    out.push({sev:"med", icon:"🗓️",title:`${pc.soon} maintenance task${pc.soon>1?'s':''} due within 7 days`,meta:"Plan the visits",go:()=>switchTab("Maintenance")});
    }catch(e){}
  }
  // ═══ FORWARD-LOOKING ALERTS (v199) ═══════════════════════════════════
  // Everything above reports what has already gone wrong. These look at what
  // is ABOUT to: an invoice days from its due date, a project approaching its
  // estimate, cash committed but not collected. The figures all come from
  // functions the app already computes and tests — nothing new is calculated
  // here, it is only surfaced where a decision gets made.
  try{
    const _today = (typeof todayStr==="function") ? todayStr() : new Date().toISOString().slice(0,10);
    const _days = (from,to)=>{
      const a=new Date(String(from)+"T00:00:00Z"), b=new Date(String(to)+"T00:00:00Z");
      return (isNaN(a)||isNaN(b)) ? null : Math.round((b-a)/86400000);
    };

    // ── Money in ──
    // One figure per currency: dollars and dinars are never added together (v342).
    const _byCur=L=>{ const m={}; L.forEach(v=>{ const k=v.currency||curBase(); m[k]=(m[k]||0)+invTotals(v).outstanding; }); return curSumText(m); };
    if(typeof invoicesFor==="function" && typeof invTotals==="function" && typeof invStatus==="function"){
      const live=invoicesFor("").filter(v=>{
        const st=invStatus(v);
        return st!=="draft" && st!=="cancelled" && st!=="paid";
      });
      const overdue=live.filter(v=>invStatus(v)==="overdue");
      if(overdue.length){
        const worst=overdue.map(v=>daysPastDue(v)).sort((a,b)=>b-a)[0];
        const amt=_byCur(overdue);
        out.push({sev:"high", icon:"\u23F0",
          title:`${overdue.length} invoice${overdue.length>1?"s are":" is"} overdue`,
          meta:`${amt} outstanding \u00b7 the oldest by ${worst} day${worst>1?"s":""}`,
          go:()=>{ window._finView="invoices"; switchTab("Finance"); }});
      }
      // Due within a week: the window in which a reminder still prevents the
      // problem rather than reporting it.
      const soon=live.filter(v=>{
        if(invStatus(v)==="overdue") return false;
        const d=_days(_today, invDueNow(v));
        return d!=null && d>=0 && d<=7;
      });
      if(soon.length){
        const amt=_byCur(soon);
        out.push({sev:"med", icon:"\u{1F4C5}",
          title:`${soon.length} invoice${soon.length>1?"s fall":" falls"} due within 7 days`,
          meta:`${amt} \u00b7 chase before, not after`,
          go:()=>{ window._finView="invoices"; switchTab("Finance"); }});
      }
    }

    // ── Money out, and money nobody has asked for yet ──
    if(typeof cashPosition==="function"){
      const cash=cashPosition(curBase());
      if(cash.net<0)
        out.push({sev:"high", icon:"\u{1F4B0}",
          title:"More is owed out than is coming in",
          meta:`${curFmt(cash.receivable, cash.currency)} receivable against ${curFmt(cash.payable, cash.currency)} payable`,
          go:()=>{ window._finView="invoices"; switchTab("Finance"); }});
    }
    if(typeof advOutstandingTotals==="function"){
      const a=advOutstandingTotals();
      if(a.count)
        out.push({sev:a.count>3?"med":"low", icon:"\u{1F4B3}",
          title:`${a.count} work advance${a.count>1?"s are":" is"} unaccounted for`,
          meta:`${a.usd?curFmt(a.usd,"USD"):""}${a.usd&&a.iqd?" + ":""}${a.iqd?curFmt(a.iqd,"IQD"):""} still in pockets`,
          go:()=>{ window._finView="advances"; switchTab("Finance"); }});
    }
    // Work earned but never billed is the quietest way to lose money: nothing
    // is late, because nobody ever asked for it.
    if(typeof invBillingPosition==="function"){
      (state.projects||[]).forEach(p=>{
        try{
          const b=invBillingPosition(p.name);
          if(b && b.earned>0 && b.unbilled > b.earned*0.25 && b.unbilled>0){
            out.push({sev:"med", icon:"\u{1F9FE}", key:"unbilled|"+p.name,
              title:`${p.name}: ${curFmt(b.unbilled, b.currency)} earned but not invoiced`,
              meta:`${b.pctBilled}% of the contract has been billed`,
              go:()=>{ window._finView="invoices"; switchTab("Finance"); }});
          }
        }catch(e){}
      });
    }

    // ── Margin, while it can still be acted on ──
    if(typeof projectFinance==="function"){
      (state.projects||[]).forEach(p=>{
        try{
          const f=projectFinance(p.name);
          if(!f || f.revenue<=0) return;
          if(f.level==="loss")
            out.push({sev:"high", icon:"\u{1F4C9}",
              title:`${p.name} is running at a loss`,
              meta:`cost ${curFmt(f.cost,f.currency)} against revenue ${curFmt(f.revenue,f.currency)}`,
              go:()=>{ window._finView="pl"; switchTab("Finance"); }});
          else if(f.level==="tight")
            out.push({sev:"med", icon:"\u26A0", key:"tight|"+p.name,
              title:`${p.name} margin is down to ${f.marginPct}%`,
              meta:"cost is within 15% of revenue",
              go:()=>{ window._finView="pl"; switchTab("Finance"); }});
          if(f.expensesUnconverted)
            out.push({sev:"med", icon:"\u{1F4B1}",
              title:`${p.name}: ${f.expensesUnconverted} expense(s) have no exchange rate`,
              meta:"they are excluded from every figure until fixed",
              go:()=>{ window._finView="expenses"; switchTab("Finance"); }});
        }catch(e){}
      });
    }

    // ── Claims waiting on a decision ──
    const pendingClaims=(state.expenseReports||[]).filter(r=>r.status==="submitted").length;
    if(pendingClaims)
      out.push({sev:"med", icon:"\u{1F9FE}",
        title:`${pendingClaims} expense report${pendingClaims>1?"s await":" awaits"} approval`,
        meta:"someone is out of pocket until this is signed",
        go:()=>{ window._finRepView="claims"; switchTab("Finance Report"); }});
  }catch(e){ console.warn("finance alerts:", e); }

  // stable key per alert. v347: one whose title holds a figure that moves by itself
  // (days since the backup, % of the hours, an amount) brings its own key: the title
  // changed the next day, and an alert snoozed for 7 days was back in one.
  out.forEach(a=>{ a.key = a.key || a.icon+"|"+a.title; });
  const rank={high:0,med:1,low:2};

  // ═══ FORWARD-LOOKING ALERTS (v199) ═══════════════════════════════════
  // Everything above reports what has already gone wrong. These warn while
  // there is still time to act, which is the difference between a dashboard
  // that describes the business and one that protects it. All of it is computed
  // from data the app already holds — no new collection, no server.
  const _today = (typeof todayStr==="function") ? todayStr() : new Date().toISOString().slice(0,10);
  const _daysTo = (d)=>{
    if(!d) return null;
    const a=new Date(String(d)+"T00:00:00Z"), b=new Date(_today+"T00:00:00Z");
    return isNaN(a)?null:Math.round((a-b)/86400000);
  };

  // (A) Overdue invoices are NOT raised here: the app already warns on them.
  //     Only the FORWARD-looking half is new \u2014 an invoice that has not yet
  //     fallen due, which nothing else reports.


  // B) Cash position. Money owed to you against money you owe: the number that
  //    decides whether wages can be paid, and it is nowhere else in the app.
  // (B) The cash position is already reported above ("more owed out than
  //     coming in"). Only quotations about to lapse remain genuinely new.



  // (C) Unsettled advances already have their own alert above.

  // (D) Unbilled work already has its own per-project alert above.

  // (E) Project hours against estimate is NOT handled here: section 2 above
  //     already raises "near budget" and "over budget" from the same numbers.
  //     A second alert on the same condition produced two entries with two
  //     different keys, so dismissing one left the other behind and the alert
  //     appeared to be undismissable.

  // F) Preventive maintenance due within the week. Overdue PM is already
  //    reported elsewhere; this is the window in which it can still be planned.


  // G) Quotations about to lapse. A quotation that expires unanswered is a
  //    conversation that ended without anyone deciding to end it.
  try{
    const lapsing=(state.quotes||[]).filter(q=>{
      if((typeof quoteEffectiveStatus==="function"?quoteEffectiveStatus(q):q.status)!=="sent") return false;
      const d=_daysTo((typeof quoteValidUntil==="function")?quoteValidUntil(q):null);
      return d!=null && d>=0 && d<=7;
    });
    if(lapsing.length){
      out.push({sev:"med", icon:"\u{1F4B0}", key:"quo-lapse",
        title:`${lapsing.length} quotation${lapsing.length>1?"s expire":" expires"} within a week`,
        meta:lapsing.slice(0,2).map(q=>`${q.title||q.ref||""} (${q.client||""})`).join(", "),
        go:()=>{ window._finView="quotes"; switchTab("Finance"); }});
    }
  }catch(e){}

  return out.filter(a=>!isSnoozed(a.key)).sort((a,b)=>rank[a.sev]-rank[b.sev]);
}
window._alertsCache=[];
function alertCountHigh(){ try{ return window._alertsCache.filter(a=>a.sev==="high").length; }catch(e){ return 0; } }
window.alertsHTML=function(){
  window._alertsCache=computeAlerts();
  const A=window._alertsCache;
  const sevc={high:"#C62828",med:"#E65100",low:"#2E5FA3"};
  if(!A.length) return "";
  return `<div style="background:#FFF8E1;border-bottom:2px solid #C9A84C">
    <div style="padding:8px 12px;font-size:11px;font-weight:700;color:#7F6000;letter-spacing:.5px">⚠️ SMART ALERTS · ${A.length}</div>
    ${A.map((a,i)=>`<div style="display:flex;align-items:center;gap:9px;padding:9px 12px;border-top:1px solid #F0E2B8">
      <span onclick="_alertGo(${i})" style="display:flex;align-items:center;gap:9px;flex:1;min-width:0;cursor:pointer">
        <span style="width:7px;height:7px;border-radius:4px;background:${sevc[a.sev]};flex:0 0 auto"></span>
        <span style="font-size:14px">${a.icon}</span>
        <span style="display:flex;flex-direction:column;min-width:0">
          <span style="font-size:12px;font-weight:700;color:#5C4A12">${escapeHtml(a.title)}</span>
          <span style="font-size:10px;color:#8A7530">${escapeHtml(a.meta||'')}</span>
        </span>
      </span>
      <button onclick="event.stopPropagation();snoozeAlert(this.dataset.k)" data-k="${escapeHtml(a.key)}" title="Snooze 7 days" style="background:#F0E2B8;color:#7F6000;border:none;border-radius:8px;padding:4px 8px;font-size:10px;font-weight:700;cursor:pointer;flex:0 0 auto">${ICN.clock} 7d</button>
    </div>`).join("")}
  </div>`;
};
window._openAlertsLegacy=function(){
  window._alertsCache=computeAlerts();
  let ov=document.getElementById('alertsPanel');
  if(!ov){ ov=document.createElement('div'); ov.id='alertsPanel'; document.body.appendChild(ov);
    ov.addEventListener('click',e=>{if(e.target===ov)ov.classList.remove('open');}); }
  const A=window._alertsCache;
  const sevc={high:"#C62828",med:"#E65100",low:"#2E5FA3"};
  ov.innerHTML=`<div class="al-box">
    <div class="al-hd"><span>🔔 Smart Alerts</span><button aria-label="Close" onclick="document.getElementById('alertsPanel').classList.remove('open')" class="al-x">${ICN.x}</button></div>
    <div class="al-list">${A.length?A.map((a,i)=>`<div class="al-it" onclick="_alertGo(${i})">
      <span class="al-dot" style="background:${sevc[a.sev]}"></span>
      <span class="al-ic">${a.icon}</span>
      <span class="al-tx"><span class="al-t">${escapeHtml(a.title)}</span><span class="al-m">${escapeHtml(a.meta||'')}</span></span>
    </div>`).join(''):'<div class="al-empty">✅ All clear — nothing needs attention.</div>'}</div>
    <div class="al-ft">Computed live from your data · updates each time you open this</div>
  </div>`;
  ov.classList.add('open');
};
window._alertGo=function(i){ const a=window._alertsCache[i];
  try{ if(typeof closeNotifPanel==="function") closeNotifPanel(); }catch(e){}
  const ov=document.getElementById('alertsPanel'); if(ov) ov.classList.remove('open');
  if(a&&a.go)a.go(); };
// keep the header badge fresh

// Combined header-bell count: unread notifications + smart alerts
function bellCount(){
  let n=0;
  try{ n+=unreadNotifCount()||0; }catch(e){}
  try{ n+=(window._alertsNow=computeAlerts()||[]).length; }catch(e){}
  return n;
}

// v345: the shell has just counted them for the bell, in the same breath
function refreshAlertBadge(){ try{ window._alertsCache=window._alertsNow||computeAlerts(); }catch(e){} window._alertsNow=null; }

// ═══════════════════════════════════════════════════════════════════════
//  ELECTRONIC SIGNATURE (v160)
//  Every report already had two signature boxes — printed blank, signed by
//  hand, then scanned. Capturing the signature on the device closes that loop:
//  the PDF leaves the app already executed.
//  Pointer events cover finger, stylus and mouse with one code path.
// ═══════════════════════════════════════════════════════════════════════
window._sigStore = window._sigStore || {};          // { key: dataURL }

window._sigOpen = window._sigOpen || {};
window.sigToggle = function(key){
  window._sigOpen[key] = !window._sigOpen[key];
  render();
};

function signaturePad(key, label, hint){
  const has = !!window._sigStore[key];
  // Collapsed until asked for, unless something has already been signed.
  if(!has && !window._sigOpen[key]){
    return `<div class="sig-wrap" data-sig="${key}" style="padding:9px 11px">
      <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
        <span class="sig-label">\u270D\uFE0F ${escapeHtml(label||"Signature")}</span>
        <span style="font-size:10px;color:var(--muted)">optional</span>
        <button type="button" class="btn btn-sm btn-secondary" style="margin-left:auto"
                onclick="sigToggle('${key}')">+ Add signature</button>
      </div>
    </div>`;
  }
  return `<div class="sig-wrap" data-sig="${key}">
    <div class="sig-head">
      <span class="sig-label">✍️ ${escapeHtml(label||"Signature")}</span>
      ${has?`<span class="sig-done">✓ Signed</span>`:""}
      <button type="button" class="btn btn-sm btn-secondary" style="margin-left:auto" onclick="sigClear('${key}')">Clear</button>
      <button type="button" class="btn btn-sm btn-secondary" onclick="sigToggle('${key}')" title="Close without signing">\u00d7</button>
    </div>
    ${has
      ? `<img src="${window._sigStore[key]}" class="sig-preview" alt="signature">`
      : `<canvas class="sig-canvas" id="sig_${key}" width="600" height="200"
           onpointerdown="sigStart(event,'${key}')" onpointermove="sigMove(event,'${key}')"
           onpointerup="sigEnd(event,'${key}')" onpointercancel="sigEnd(event,'${key}')"
           onpointerleave="sigEnd(event,'${key}')"></canvas>`}
    <div class="sig-hint">${escapeHtml(hint||"Sign inside the box with your finger")}</div>
  </div>`;
}
function _sigCtx(key){
  const cv = document.getElementById("sig_"+key);
  if(!cv) return null;
  if(!cv._ready){
    // Match the backing store to the displayed size so strokes land under the
    // finger instead of being offset — the usual signature-pad bug.
    const r = cv.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    cv.width = Math.round(r.width*dpr);
    cv.height = Math.round(r.height*dpr);
    const c = cv.getContext("2d");
    c.scale(dpr,dpr);
    c.lineWidth = 2.2; c.lineCap = "round"; c.lineJoin = "round";
    c.strokeStyle = "#1B2A44";
    cv._ready = true;
  }
  return cv.getContext("2d");
}
function _sigPos(e,key){
  const cv = document.getElementById("sig_"+key);
  const r = cv.getBoundingClientRect();
  return { x:e.clientX-r.left, y:e.clientY-r.top };
}
window.sigStart=function(e,key){
  e.preventDefault();
  window._sigLastDraw=Date.now();   // suppresses swipe-to-change-tab; see setupSwipeNavigation
  const c=_sigCtx(key); if(!c) return;
  const p=_sigPos(e,key);
  c.beginPath(); c.moveTo(p.x,p.y);
  const cv=document.getElementById("sig_"+key);
  cv._drawing=true;   // _dirty is set in sigMove: ink requires movement
};
window.sigMove=function(e,key){
  const cv=document.getElementById("sig_"+key);
  if(!cv||!cv._drawing) return;
  e.preventDefault();
  const c=_sigCtx(key); const p=_sigPos(e,key);
  c.lineTo(p.x,p.y); c.stroke();
  cv._dirty=true;                    // real ink on the canvas
  window._sigLastDraw=Date.now();
};
window.sigEnd=function(e,key){
  const cv=document.getElementById("sig_"+key);
  if(!cv||!cv._drawing) return;
  cv._drawing=false;
  window._sigLastDraw=Date.now();
  if(cv._dirty){
    // Trim the transparent margin so the signature sits tight in the PDF cell.
    let img=null;
    try{ img=_sigTrim(cv); }catch(_){ img=cv.toDataURL("image/png"); }
    if(img){ window._sigStore[key]=img; (window._sigAt=window._sigAt||{})[key]=today(); }   // a blank pad is never recorded as signed; v342: and the day it was signed
    else    cv._dirty=false;
  }
};
function _sigTrim(cv){
  const c=cv.getContext("2d");
  const {width:w,height:h}=cv;
  const d=c.getImageData(0,0,w,h).data;
  let x0=w,y0=h,x1=0,y1=0,found=false;
  for(let y=0;y<h;y++) for(let x=0;x<w;x++){
    if(d[(y*w+x)*4+3]>8){ found=true;
      if(x<x0)x0=x; if(x>x1)x1=x; if(y<y0)y0=y; if(y>y1)y1=y; }
  }
  if(!found) return null;            // nothing was drawn — caller must not store this
  const pad=8;
  x0=Math.max(0,x0-pad); y0=Math.max(0,y0-pad);
  x1=Math.min(w-1,x1+pad); y1=Math.min(h-1,y1+pad);
  const out=document.createElement("canvas");
  out.width=x1-x0+1; out.height=y1-y0+1;
  out.getContext("2d").drawImage(cv,x0,y0,out.width,out.height,0,0,out.width,out.height);
  return out.toDataURL("image/png");
}
window.sigClear=function(key){
  delete window._sigStore[key]; if(window._sigAt) delete window._sigAt[key];
  const cv=document.getElementById("sig_"+key);
  if(cv){ const c=cv.getContext("2d"); c.clearRect(0,0,cv.width,cv.height); cv._dirty=false; cv._ready=false; }
  render();
};
// Signature block for the branded PDFs — the captured image, or the ruled line
// to sign by hand when nobody signed on the device.
function sigBlockHTML(key, name, title, org){
  const img = window._sigStore[key];
  return `<td style="border:1px solid #ccc;padding:14px;width:50%;vertical-align:top;font-size:12px">
    ${[name?`<strong>${escapeHtml(name)}</strong>`:"",escapeHtml(title||""),escapeHtml(org||"")].filter(Boolean).join("<br>")}
    ${img ? `<div style="margin-top:10px"><img src="${img}" style="max-height:52px;max-width:190px"></div>
             <div style="border-top:1px solid #999;margin-top:2px;padding-top:3px;color:#666;font-size:9.5px">Signed electronically · ${fmtDate((window._sigAt||{})[key]||today())}</div>`
          : `<div style="height:46px"></div><div style="border-top:1px solid #999;padding-top:3px;color:#888;font-size:10.5px">Date &amp; Signature</div>`}
  </td>`;
}
function sigAny(keys){
  return (keys||[]).some(k=>!!window._sigStore[k]);
}
// blocks: [key, name, title, org][] — only the signed ones are drawn.
function sigRow(blocks){
  const signed=(blocks||[]).filter(b=>!!window._sigStore[b[0]]);
  if(!signed.length) return "";
  const w=Math.floor(100/signed.length);
  const cells=signed.map(b=>sigBlockHTML(b[0],b[1],b[2],b[3]).replace('width:50%','width:'+w+'%')).join("");
  return `<table style="border-collapse:collapse;width:100%"><tr>${cells}</tr></table>`;
}
Object.assign(window,{signaturePad,sigBlockHTML,sigAny,sigRow});

// ═══════════════════════════════════════════════════════════════════════
//  SLA — ONE ENGINE FOR EVERY SCREEN (v276; first built v161)
//  Until v276 the same request could pass on one screen and fail on another:
//  the Requests list timed the status change against the GLOBAL targets,
//  while the Executive view, the dashboard forecast and the Handover dossier
//  timed the first work entry logged anywhere on the project (unrelated work
//  counted, and a missing start time became 09:00) against the project's own
//  target. Every screen now asks slaEval(), and gets the same answer.
//
//  A request runs two clocks from the moment it is raised:
//    Response   — the first recorded action ON THIS REQUEST: its status
//                 leaves the initial status, or an engineer is assigned to it.
//    Completion — its status reaches Completed / Closed / Done.
//  Targets are the project's contract terms (Database → Projects), falling
//  back to the global targets (Requests → SLA). A rejected or cancelled
//  request delivered nothing: only its response is scored.
// ═══════════════════════════════════════════════════════════════════════
const REQ_VOID_RE=/reject|cancel/i;
function projectSLA(project){
  const p = (state.projects||[]).find(x=>(x.name||"").trim()===(project||"").trim());
  const g = getSLA();
  return {
    responseHrs: Number(p&&p.slaResponseHrs) || g.responseHrs,
    resolveHrs:  Number(p&&p.slaResolveHrs)  || g.completeHrs,
    perProject:  !!(p && (Number(p.slaResponseHrs) || Number(p.slaResolveHrs))),
  };
}
function _slaTs(v){ const t = v ? Date.parse(v) : NaN; return isNaN(t) ? null : t; }
// Earliest task assigned for each request, built once per tasks snapshot: the
// Executive view evaluates every request once per project, and a scan of all
// tasks inside that loop grows with the square of the data.
let _slaTaskSrc = null, _slaTaskIdx = null;
function _slaFirstTaskAt(reqId){
  const src = state.tasks || [];
  if(src !== _slaTaskSrc || !_slaTaskIdx){
    _slaTaskSrc = src; _slaTaskIdx = Object.create(null);
    src.forEach(t => {
      if(!t || !t.requestId) return;
      const at = _slaTs(t.createdAt);
      if(at === null) return;
      const cur = _slaTaskIdx[t.requestId];
      if(cur === undefined || at < cur) _slaTaskIdx[t.requestId] = at;
    });
  }
  const v = reqId ? _slaTaskIdx[reqId] : undefined;
  return v === undefined ? null : v;
}
function _slaHrs(ms){ return Math.round(Math.max(0, ms) / 36e5 * 10) / 10; }
function _slaLevel(hrs, target, done){
  if(!(target > 0)) return "met";
  if(hrs > target) return "breached";
  if(!done && hrs > target * 0.75) return "atRisk";     // under a quarter of the time left
  return "met";
}
function slaEval(req){
  if(!req || !req.createdAt) return null;
  const created = _slaTs(req.createdAt);
  if(created === null) return null;
  const now = (typeof appNow === "function" ? appNow() : new Date()).getTime();
  const T = projectSLA(req.project);
  const init = (typeof reqInitialStatus === "function") ? reqInitialStatus() : "new";
  const st = reqIsNew(req) ? init : String(req.status);      // v347: raised before the company made its own list, it still carries "new"; it was taken as answered
  const final = REQ_FINAL_RE.test(st), voided = REQ_VOID_RE.test(st);

  // Response: status change, an engineer assigned through a task, or (v277)
  // the first linked visit's arrival on site — a visit logged after the fact
  // still counts from the time the engineer actually arrived.
  const rAt = _slaTs(req.respondedAt), tAt = _slaFirstTaskAt(req.id);
  const aRaw = _slaTs(req.arrivedAt), aAt = (aRaw !== null && aRaw >= created) ? aRaw : null;
  const marks = [rAt, tAt, aAt].filter(x => x !== null);
  let response;
  if(marks.length){
    const at = Math.min(...marks);
    response = {done:true, at:new Date(at).toISOString(), hrs:_slaHrs(at - created), by:(at === rAt ? "status" : at === aAt ? "arrived" : "assigned")};
  }else if(st !== init){
    response = {done:true, at:null, hrs:null, by:"status"};      // moved on before times were recorded
  }else{
    response = {done:false, at:null, hrs:_slaHrs(now - created), by:""};
  }
  response.target = T.responseHrs;
  response.level = response.hrs === null ? "unknown" : _slaLevel(response.hrs, T.responseHrs, response.done);

  // Completion
  let completion;
  if(final){
    const end = _slaTs(req.completedAt) !== null ? _slaTs(req.completedAt) : _slaTs(req.statusUpdatedAt);
    const hrs = end === null ? null : _slaHrs(end - created);
    completion = {done:true, at:end === null ? null : new Date(end).toISOString(), hrs,
      level: voided ? "void" : (hrs === null ? "unknown" : _slaLevel(hrs, T.resolveHrs, true))};
  }else{
    const hrs = _slaHrs(now - created);
    completion = {done:false, at:null, hrs, level:_slaLevel(hrs, T.resolveHrs, false)};
  }
  completion.target = T.resolveHrs;

  const lv = [response.level, completion.level];
  const level = lv.includes("breached") ? "breached" : lv.includes("atRisk") ? "atRisk"
              : lv.every(x => x === "unknown" || x === "void") ? "unknown" : "met";
  return {
    id:req.id, project:String(req.project||"").trim(), created:new Date(created).toISOString(),
    final, voided, open:!final, response, completion, level, perProject:T.perProject,
    // An outcome is decided once it can no longer change: closed, or already breached.
    decided: level !== "unknown" && (final || level === "breached"),
    active: final ? null : (response.done ? "completion" : "response"),
  };
}
// Older callers — kept so nothing that asks for these breaks.
function slaResponseFor(req){
  const e = slaEval(req);
  return e ? {hrs:e.response.hrs, answered:e.response.done, at:e.response.at ? e.response.at.slice(0,10) : null} : null;
}
function slaStateOf(req){
  const e = slaEval(req);
  if(!e || e.level === "unknown") return null;
  const clk = (e.active === "completion" || (e.final && !e.voided)) ? e.completion : e.response;
  const pct = clk.target > 0 && clk.hrs !== null ? Math.round(clk.hrs / clk.target * 100) : 0;
  return {hrs:clk.hrs, answered:e.response.done, target:clk.target, pct, level:e.level, open:e.open};
}
const SLA_STYLE = {
  met:     {lb:"Within SLA", bg:"var(--ok-bg)",     fg:"var(--ok)"},
  atRisk:  {lb:"At risk",    bg:"var(--warn-bg)",   fg:"var(--warn)"},
  breached:{lb:"Breached",   bg:"var(--danger-bg)", fg:"var(--danger)"},
};
function slaBadge(req){
  const s = slaStateOf(req);
  if(!s) return "";
  const st = SLA_STYLE[s.level] || SLA_STYLE.met;
  const detail = s.answered
    ? `${fmtHM(s.hrs)} of ${s.target}h`
    : `${fmtHM(s.hrs)} elapsed, target ${s.target}h — still open`;
  return `<span class="sla-badge" style="background:${st.bg};color:${st.fg}" title="${escapeHtml(detail)}">
    ⏱ ${st.lb} · ${s.pct}%</span>`;
}
// The chip on a request card: a live countdown while open, the verdict once closed.
function slaChipHTML(req){
  const e = slaEval(req);
  if(!e) return "";
  const S = "font-size:10px;font-weight:700;padding:2px 8px;border-radius:8px;white-space:nowrap";
  const tip = escapeHtml(`Response ${e.response.target}h · completion ${e.completion.target}h — ${e.perProject ? "this project's contract terms" : "global targets"}`);
  const h = v => (Math.round(Math.abs(v) * 10) / 10) + "h";
  if(e.final){
    if(e.voided) return `<span title="${tip}" style="${S};background:${statusBg("cancelled")};color:${statusColor("cancelled")}">⏹ closed · no SLA</span>`;
    if(e.level === "unknown") return "";
    const ok = e.level !== "breached";
    const why = ok ? "SLA met" : (e.response.level === "breached" && e.completion.level !== "breached" ? "response late" : "SLA breached");
    return `<span title="${tip}" style="${S};background:${statusBg(ok ? "done" : "overdue")};color:${statusColor(ok ? "done" : "overdue")}">${ok ? "✔" : "✖"} ${why}${e.completion.hrs !== null ? " · " + h(e.completion.hrs) : ""}</span>`;
  }
  const clk = e.active === "response" ? e.response : e.completion;
  const left = clk.target - clk.hrs;
  if(left < 0) return `<span title="${tip}" style="${S};background:${statusColor("overdue")};color:var(--card,#fff)">⚠ ${e.active} SLA · ${h(left)} over</span>`;
  if(e.active === "completion" && e.response.level === "breached")
    return `<span title="${tip}" style="${S};background:${statusBg("overdue")};color:${statusColor("overdue")}">⚠ response late · ${h(left)} to complete</span>`;
  const warn = clk.level === "atRisk";
  return `<span title="${tip}" style="${S};background:${warn ? "var(--warn-bg,#FFF3E0)" : statusBg("open")};color:${warn ? "var(--warn,#E65100)" : statusColor("open")}">⏱ ${e.active}: ${h(left)} left</span>`;
}
// Open requests that need someone now — judged on the clock that is running:
// a late response that has since been given is history, not an action.
function slaOpenRisk(){
  let breached = 0, atRisk = 0;
  (state.clientRequests||[]).forEach(r => {
    const e = slaEval(r);
    if(!e || !e.open) return;
    const clk = e.active === "response" ? e.response : e.completion;
    if(clk.level === "breached") breached++; else if(clk.level === "atRisk") atRisk++;
  });
  return {breached, atRisk};
}
// Portfolio compliance — the number that goes in front of a client. Only
// decided outcomes count: an open request still inside its time is neither a
// success nor a failure yet.
function slaCompliance(project, rows){          // v347: rows — only these requests (the dossier's period)
  const pn = project == null ? null : String(project).trim();
  const ev = (rows || state.clientRequests||[])
    .filter(r => r && r.createdAt && (pn === null || String(r.project||"").trim() === pn))
    .map(slaEval).filter(Boolean);
  if(!ev.length) return null;
  const dec = ev.filter(e => e.decided);
  const breached = dec.filter(e => e.level === "breached").length;
  const rs = ev.filter(e => e.response.done && e.response.hrs !== null);
  const cs = ev.filter(e => e.completion.done && e.completion.level !== "void" && e.completion.level !== "unknown");
  const avg = a => a.length ? Math.round(a.reduce((s, x) => s + x, 0) / a.length * 10) / 10 : null;
  return {
    total: dec.length, met: dec.length - breached, breached,
    pct: dec.length ? Math.round((dec.length - breached) / dec.length * 100) : null,
    open: ev.filter(e => e.open).length,
    atRisk: ev.filter(e => e.open && e.level === "atRisk").length,
    openBreached: ev.filter(e => e.open && e.level === "breached").length,
    responsePct: rs.length ? Math.round(rs.filter(e => e.response.level !== "breached").length / rs.length * 100) : null,
    completionPct: cs.length ? Math.round(cs.filter(e => e.completion.level === "met").length / cs.length * 100) : null,
    avgResponseHrs: avg(rs.map(e => e.response.hrs)),
    avgCompletionHrs: avg(cs.map(e => e.completion.hrs)),
    measured: ev.length,
  };
}
// Money. Cost of the work actually logged against the contract value.
function projectEconomics(name){
  const p = (state.projects||[]).find(x=>(x.name||"").trim()===(name||"").trim());
  if(!p) return null;
  const rate  = Number(p.hourlyCost)||0;
  const value = Number(p.contractValue)||0;
  // Each entry contributes only ITS SHARE to this project. An entry split
  // across two projects is not billed twice.
  const nm    = (name||"").trim();
  const rows  = projectRows(state.daily||[], nm);
  const hours = rows.reduce((s,r)=>s+projectShare(r, nm, "duration"),0);
  const perDiem = projectRows(state.travel||[], nm)
    .reduce((s,t)=>s+projectShare(t, nm, "perDiem"),0);
  const cost = hours*rate + perDiem;
  if(!value && !rate) return null;         // nothing to compare against yet
  const margin = value ? value-cost : null;
  return { hours:+hours.toFixed(1), rate, perDiem, cost:Math.round(cost), value,
           margin: margin===null?null:Math.round(margin),
           marginPct: (value>0) ? Math.round((value-cost)/value*100) : null,
           level: value<=0 ? "unknown" : cost>value ? "loss" : cost>value*0.85 ? "tight" : "healthy" };
}
Object.assign(window,{projectSLA,slaResponseFor,slaStateOf,slaBadge,slaCompliance,projectEconomics,
  REQ_VOID_RE,slaEval,slaChipHTML,slaOpenRisk});

// ═══ UNIVERSAL SEARCH (v196) ════════════════════════════════════════════
// With 37 screens across 7 groups, finding a known thing meant remembering
// which menu it lived under. This is deliberately NOT the command palette that
// was rejected at v77: no keyboard shortcut, no floating overlay, no commands.
// It is a plain search field in the header that finds RECORDS — a project, a
// device, an incident, a document number — and takes you to it.
window._gsQ = window._gsQ || "";
window._gsOpen = window._gsOpen || false;

const GS_SOURCES = [
  {key:"projects",   ic:"\u{1F3D7}\uFE0F", lb:"Project",   tab:"Projects",
   fields:["name","client","dept","status"], title:r=>r.name, sub:r=>[r.client,r.dept].filter(Boolean).join(" \u00b7 "),
   open:"editProj",
   profile:r=>["project", r.name]},
  {key:"devices",    ic:"\u{1F5A5}\uFE0F", lb:"Device",    tab:"Assets",
   fields:["deviceName","serialNumber","deviceCode","model","vendor","brand","ipAddress","system","project","site"],
   title:r=>r.deviceName||r.serialNumber, sub:r=>[r.serialNumber,r.model,r.project].filter(Boolean).join(" \u00b7 "),
   open:"editDevice",
   profile:r=>["device", r.id]},
  {key:"clients",    ic:"\u{1F464}", lb:"Client",    tab:"Clients",
   fields:["name","linkedUserEmail","notes"], title:r=>r.name, sub:r=>[r.linkedUserEmail,(r.projects||[]).length?`${r.projects.length} project${r.projects.length===1?"":"s"}`:""].filter(Boolean).join(" \u00b7 "),   // v342: contact, phone and email were never fields of a client
   open:"editClient",
   profile:r=>["client", r.name]},
  {key:"incidents",  ic:"\u{1F6A8}", lb:"Incident",  tab:"Incidents",
   fields:["title","project","system","status","severity","ref"],
   title:r=>r.title, sub:r=>[r.project,r.date&&fmtDate(r.date),r.status].filter(Boolean).join(" \u00b7 "),
   open:"editIncident"},
  {key:"pmSchedules",ic:"\u{1F6E0}\uFE0F", lb:"Maintenance", tab:"Maintenance",
   fields:["title","project","system"], title:r=>r.title, sub:r=>[r.project,r.system].filter(Boolean).join(" \u00b7 ")},
  {key:"tasks",      ic:"\u2705", lb:"Task",      tab:"My Tasks",
   fields:["title","assignedTo","assignedBy","clientName","status"], title:r=>r.title, sub:r=>[r.assignedTo,r.status].filter(Boolean).join(" \u00b7 ")},   // v342: the names a task really carries
  {key:"clientRequests",ic:"\u{1F4E8}", lb:"Request", tab:"Requests",
   fields:["title","project","clientName","site","status"], title:r=>r.title, sub:r=>[r.clientName,r.project,r.status].filter(Boolean).join(" \u00b7 ")},
  {key:"quotes",     ic:"\u{1F4B0}", lb:"Quotation", tab:"Finance", view:["_finView","quotes"],
   fields:["ref","title","client","project"], title:r=>r.title||r.ref, sub:r=>[r.ref,r.client].filter(Boolean).join(" \u00b7 "),
   open:"quoEdit"},
  {key:"invoices",   ic:"\u{1F9FE}", lb:"Invoice",  tab:"Finance", view:["_finView","invoices"],
   fields:["ref","title","client","project"], title:r=>r.title||r.ref, sub:r=>[r.ref,r.client].filter(Boolean).join(" \u00b7 "),
   open:"invEdit"},
  {key:"variations", ic:"\u{1F501}", lb:"Variation", tab:"Finance", view:["_finView","variations"],
   fields:["ref","title","project","reason"], title:r=>r.title||r.ref, sub:r=>[r.ref,r.project].filter(Boolean).join(" \u00b7 "),
   open:"varEdit"},
  {key:"expenses",   ic:"\u{1F4B8}", lb:"Expense",  tab:"Finance", view:["_finView","expenses"],
   fields:["desc","payee","invoiceRef","project","category"], title:r=>r.desc, sub:r=>[r.payee,r.project].filter(Boolean).join(" \u00b7 "),
   open:"expEdit"},
  {key:"expenseReports",ic:"\u{1F9FE}", lb:"Expense report", tab:"Finance Report", view:["_finRepView","claims"],
   fields:["ref","employee","department"], title:r=>r.employee, sub:r=>[r.ref,r.date&&fmtDate(r.date)].filter(Boolean).join(" \u00b7 "),
   open:"exrEdit"},
  {key:"advances",   ic:"\u{1F4B3}", lb:"Advance",  tab:"Finance", view:["_finView","advances"],
   fields:["employee","purpose","ref","project","projects"], title:r=>r.employee, sub:r=>[r.purpose,r.ref].filter(Boolean).join(" \u00b7 "),
   open:"advEdit"},
  {key:"parts",      ic:"\u{1F527}", lb:"Part",     tab:"Assets", view:["_assetView","parts"],
   fields:["code","name","unit"], title:r=>r.name, sub:r=>r.code},
  // People are what gets looked up most, and they were the one thing missing.
  // Two records describe them \u2014 a login account and a nametag-only entry \u2014 so
  // both are searched, and the result says which it is.
  {key:"users",      ic:"\u{1F464}", lb:"User",     tab:"Users",
   fields:["name","employeeName","email","role","branch","userDept","department"],
   title:r=>r.employeeName||r.name, sub:r=>[r.role,r.email].filter(Boolean).join(" \u00b7 "),
   open:"editUser",
   profile:r=>["employee", (r.employeeName||r.name)]},
  {key:"nametagEmployees", ic:"\u{1F465}", lb:"Employee", tab:"Users",
   fields:["name","type","branch","dept","department","title"],
   title:r=>r.name, sub:r=>[r.title,r.type==="external"?"External / Outsource":"Internal"].filter(Boolean).join(" \u00b7 "),
   open:"editNametagEmp",
   profile:r=>["employee", r.name]},
];

// v342: search and the record pages answer to the same permissions as the
// screens. Until now anyone signed in, a client account included, could type a
// project, a colleague or a quotation here and read contract values, margins,
// hours and other clients' names that no screen of theirs shows.
function pfMoney(){ return isHR() || hasCap("canAnalytics"); }            // contract values, costs, invoices (the Projects form shows them to HR and Support too)
function pfPerson(name){                                                   // someone's hours, leave and advances
  const n=String(name||"").trim();
  return !isClient() && !!n && (canSeeReports() || (!!state.profile && n===String(state.profile.employeeName||"").trim()) || (isSupervisor() && myTeamEmployees().includes(n)));
}
function pfAllowed(kind, id){
  if(isClient()) return false;                                             // their portal is set per client in Clients
  if(kind==="employee") return pfPerson(id);
  if(kind==="client")   return getTabs().includes("Clients");
  return true;                                                             // projects and devices: the work log names them anyway
}
function gsSources(){
  if(isClient()) return [];
  const tabs=getTabs();
  return GS_SOURCES.filter(S=> ["projects","devices","users","nametagEmployees"].includes(S.key) || tabs.includes(S.tab));
}
function _gsRowOK(S, r){
  if(S.key==="users" || S.key==="nametagEmployees") return pfPerson(S.title(r));
  if(S.key==="tasks" && !isHR()){ const u=state.profile&&state.profile.uid; return r.assignedToUid===u || r.assignedByUid===u; }   // as My Tasks lists them
  return true;
}
// Ranked, not merely filtered: an exact match on a reference number should beat
// a stray word buried in a description, or the result list is noise.
function gsSearch(q, limit){
  const needle=_digitsAscii(q||"").trim().toLowerCase();     // v347: a serial or a number typed in Arabic digits
  if(needle.length<2) return [];
  const out=[];
  gsSources().forEach(S=>{
    let rows=state[S.key];
    if(!Array.isArray(rows)) return;
    if(S.key==="expenseReports" && typeof _exrOwnOnly==="function" && _exrOwnOnly()) rows=rows.filter(r=>_exrIsMine(r));
    rows.forEach(r=>{
      if(!_gsRowOK(S, r)) return;
      let best=0;
      for(const f of S.fields){
        const v=String(r[f]==null?"":r[f]).toLowerCase();
        if(!v) continue;
        if(v===needle){ best=Math.max(best,100); break; }
        if(v.startsWith(needle)) best=Math.max(best,70);
        else if(v.includes(needle)) best=Math.max(best,40);
      }
      if(best) out.push({score:best, src:S, row:r});
    });
  });
  out.sort((a,b)=> b.score-a.score ||
    String(a.src.lb).localeCompare(String(b.src.lb)) ||
    String(a.src.title(a.row)||"").localeCompare(String(b.src.title(b.row)||"")));
  return out.slice(0, limit||30);
}

window.gsToggle = function(){
  window._gsOpen=!window._gsOpen;
  if(!window._gsOpen) window._gsQ="";
  render();
  if(window._gsOpen) setTimeout(()=>{ const e=document.getElementById("gsInput"); if(e) e.focus(); }, 60);
};
window.gsSet = function(v){
  window._gsQ=v;
  const box=document.getElementById("gsResults");
  if(box) box.innerHTML=gsResultsHTML();
};
window.gsGo = function(key, id){
  const S=GS_SOURCES.find(x=>x.key===key);
  if(!S) return;
  const row=(state[S.key]||[]).find(r=>String(r.id)===String(id));
  if(row && typeof seenAdd==="function"){ if(key==="users"||key==="nametagEmployees") seenProfile("employee", S.title(row)); else seenAdd(key, id); }   // v343: Last opened
  window._gsOpen=false; window._gsQ="";
  // Where a profile exists, that is the answer to "show me this". Opening an
  // edit form instead answers a question nobody asked: someone searching for a
  // person wants their hours, projects and advances, not a name field.
  if(row && typeof S.profile==="function"){
    try{
      const [kind,pid]=S.profile(row);
      if(kind && pid){ window._profile={kind, id:pid}; render(); return; }
    }catch(e){}
  }
  if(S.view) window[S.view[0]]=S.view[1];
  window._gsFocusId=id;
  if(typeof switchTab==="function") switchTab(S.tab); else { state.tab=S.tab; render(); }

  // Landing on the right SCREEN is not the same as finding the right RECORD.
  // Searching for one device and being shown a list of four hundred is the
  // failure this whole feature exists to remove, so after the tab has painted
  // we run that screen's own "open this record" action — the same function its
  // edit button calls, so the record opens exactly as it always does.
  setTimeout(()=>{
    let opened=false;
    try{
      // Call the function BY REFERENCE with the id as an argument. The earlier
      // version built a source string and eval'd it, which failed inside a
      // module scope and would have executed any id containing a quote.
      const fn = S.open ? window[S.open] : null;
      if(row && typeof fn==="function"){ fn(row.id); opened=true; }
    }catch(e){ console.warn("search deep-link failed:", e); }
    // Where a screen has no editor to open, scroll the row into view and mark
    // it instead. Doing nothing at all would repeat the original complaint.
    if(!opened) gsHighlight(id);
  }, 260);
};
// Find the row by its id anywhere on the page, bring it into view, and flash a
// ring around it so the eye lands on it without hunting.
window.gsHighlight = function(id){
  if(!id) return;
  try{
    const esc = (window.CSS && CSS.escape) ? CSS.escape(String(id)) : String(id).replace(/["\\]/g,"\\$&");
    const el = document.querySelector(`[data-id="${esc}"]`) ||
               document.querySelector(`[onclick*="${esc}"]`);
    if(!el) return;
    const card = el.closest(".card, tr, .proj-card, .dev-row") || el;
    card.scrollIntoView({block:"center", behavior:"smooth"});
    card.classList.add("gs-found");
    setTimeout(()=>card.classList.remove("gs-found"), 2600);
  }catch(e){}
};

function gsResultsHTML(){
  const q=window._gsQ||"";
  if(String(q).trim().length<2)
    return (String(q).trim()==="" && typeof seenHTML==="function" ? seenHTML() : "") + `<div class="gs-hint">Type at least two characters. ${isAdmin()
      ? "Searches projects, devices, clients, incidents, maintenance, tasks, requests and every financial document \u2014 including reference numbers."
      : "Searches "+[...new Set(gsSources().map(S=>S.lb.toLowerCase()).map(x=>x==="user"?"employee":x))].join(", ")+"."}</div>`;
  const hits=gsSearch(q, 30);
  if(!hits.length)
    return `<div class="gs-hint">Nothing matches \u201c${escapeHtml(q)}\u201d. Reference numbers, serial numbers and client names all work here.</div>`;
  return hits.map(h=>{
    const t=String(h.src.title(h.row)||"\u2014");
    const s=String(h.src.sub(h.row)||"");
    return `<button class="gs-row" onclick="gsGo(${jsArg(h.src.key)},${jsArg(h.row.id||"")})">
      <span class="gs-ic">${h.src.ic}</span>
      <span class="gs-txt">
        <span class="gs-t">${escapeHtml(t)}</span>
        ${s?`<span class="gs-s">${escapeHtml(s)}</span>`:""}
      </span>
      <span class="gs-tag">${escapeHtml(h.src.lb)}</span>
    </button>`;
  }).join("");
}
function renderGlobalSearch(){
  if(!window._gsOpen || isClient()) return "";
  return `<div class="gs-ov" onclick="if(event.target===this)gsToggle()">
    <div class="gs-box">
      <div class="gs-hd">
        <input id="gsInput" value="${escapeHtml(window._gsQ||"")}" oninput="gsSet(this.value)"
               placeholder="Search anything \u2014 name, serial, reference\u2026" autocomplete="off">
        <button class="btn btn-sm btn-secondary" onclick="gsToggle()">Close</button>
      </div>
      <div class="gs-results" id="gsResults">${gsResultsHTML()}</div>
    </div>
  </div>`;
}
Object.assign(window,{gsSearch, renderGlobalSearch, gsResultsHTML, GS_SOURCES});

// ═══ RECORD PROFILE (v198) ══════════════════════════════════════════════
// Searching for "Siwar" and being shown an edit form answers the wrong
// question. The question is "show me everything about this person" — hours,
// projects, advances, leave. Same for a project, a device, a client. This
// assembles that view from the collections the app already holds, and the edit
// form becomes one button on it rather than the destination.
window._profile = window._profile || null;   // {kind, id}

window.openProfile = function(kind, id){
  if(pfAllowed(kind, id) && typeof seenProfile==="function") seenProfile(kind, id);   // v343: Last opened
  window._profile = {kind, id};
  window._gsOpen = false; window._gsQ = "";
  render();
};
window.closeProfile = function(){ window._profile=null; render(); };

const _pfSum = (rows, f)=> rows.reduce((s,r)=>s+(Number(f(r))||0), 0);
const _pfDate = (d)=> d ? (typeof fmtDate==="function"?fmtDate(d):d) : "\u2014";

// A block of the profile: a heading, a count, and up to `max` rows. Anything
// beyond that is summarised rather than dumped, because a technician with four
// hundred entries needs the shape of the data, not all of it.
function _pfBlock(title, icon, rows, renderRow, opts){
  opts = opts || {};
  // "+ N more" used to point at a full screen that did not exist. It now opens
  // the whole list in place (v280); the reports print it complete as well.
  const max = (window._pfAll && window._pfAll[title]) ? rows.length : (opts.max || 8);
  const shown = rows.slice(0, max);
  return `<div class="pf-block">
    <div class="pf-bh">${icon} ${escapeHtml(title)}
      <span class="pf-count">${rows.length}</span>
      ${opts.total?`<span class="pf-total">${opts.total}</span>`:""}
    </div>
    ${rows.length
      ? shown.map(renderRow).join("") +
        (rows.length>max?`<button type="button" class="pf-more pf-more-b" onclick="pfShowAll(${jsArg(title)})">+ ${rows.length-max} more \u2014 show all</button>`:"")
      : `<div class="pf-none">Nothing recorded.</div>`}
  </div>`;
}
window.pfShowAll = function(t){ window._pfAll = window._pfAll || {}; window._pfAll[t] = true; render(); };
function _pfRow(main, meta, right){
  return `<div class="pf-row">
    <div class="pf-main"><div class="pf-t">${main}</div>${meta?`<div class="pf-m">${meta}</div>`:""}</div>
    ${right?`<div class="pf-r">${right}</div>`:""}
  </div>`;
}
function _pfStat(label, value, colour){
  return `<div class="pf-stat"><div class="pf-sv"${colour?` style="color:${colour}"`:""}>${value}</div><div class="pf-sl">${escapeHtml(label)}</div></div>`;
}

// ── Employee profile: the whole working picture in one place ──────────────
// v280: it follows the date range chosen above it (All time unless changed)
// and is built from the same data as the Employee Report, so the PDF and the
// workbook print exactly this — complete.
// v342: money on a profile \u2014 contract value, cost, margin, invoices, a person's
// advances \u2014 is for those who manage it. Anyone who opened the page saw it.
function pfMoneyOK(){ return pfMoney(); }
window.pfMoneyOK = pfMoneyOK;
function profileEmployee(name){
  const n=String(name||"").trim();
  if(typeof empReportData!=="function") return `<div class="pf-none">Could not assemble this profile.</div>`;
  const rg=(typeof r360Resolve==="function")?r360Resolve(window._p360):{from:"",to:"",label:"All time"};
  const D={...empReportData(n, rg)};
  if(!pfMoneyOK() && n!==String((state.profile&&state.profile.employeeName)||"").trim()){ D.advRows=[]; D.claimRows=[]; }
  const newest=(list)=>list.slice().reverse();
  const openAdv=D.advRows.filter(x=>x.oUsd>0.005||x.oIqd>0);
  const any=D.daily.length||D.ot.length||D.travel.length||D.leave.length||D.advRows.length||D.claimRows.length||D.tasks.length;
  return `
  <div class="pf-stats">
    ${_pfStat("Hours logged", fmtHM(D.hours))}
    ${_pfStat("Overtime", D.otHours?fmtHM(D.otHours):"—", D.otHours?"#E65100":"")}
    ${_pfStat("Entries", String(D.entries))}
    ${_pfStat("Projects", String(D.byProject.length))}
    ${D.pending?_pfStat("Awaiting approval", String(D.pending), "#8F6E22"):""}
    ${openAdv.length?_pfStat("Open advances", String(openAdv.length), "#E65100"):""}
  </div>
  ${(!any && (rg.from||rg.to))?`<div class="pf-none">Nothing recorded in ${escapeHtml(rg.label)}.</div>`:""}
  ${D.byProject.length?`<div class="pf-block">
    <div class="pf-bh">\u{1F3D7}️ Where the time went <span class="pf-count">${D.byProject.length}</span></div>
    ${D.byProject.slice(0,8).map(([p,v])=>_pfRow(escapeHtml(p),
        `${D.hours?Math.round(v.hours/D.hours*100):0}% of total`, fmtHM(v.hours))).join("")}
  </div>`:""}
  ${_pfBlock("Recent work","⏱️",newest(D.daily),r=>_pfRow(
      escapeHtml(r.project||"—"),
      `${_pfDate(r.date)}${r.taskCategory?" · "+escapeHtml(r.taskCategory):""}${r.site?" · "+escapeHtml(r.site):""}`,
      fmtHM(Number(r.duration||0))))}
  ${D.ot.length?_pfBlock("Overtime","\u{1F319}",newest(D.ot),r=>_pfRow(
      escapeHtml(r.project||"—")+(recCodeText(r)?` <span style="color:#E65100;font-weight:700">\u203a ${escapeHtml(recCodeText(r))}</span>`:""),
      `${_pfDate(r.date)}${(r.start&&r.end)?" · "+escapeHtml(r.start+"–"+r.end):""}`,
      fmtHM(Number(r.hours||0)))):""}
  ${D.tasks.length?_pfBlock("Tasks","✅",newest(D.tasks),t=>_pfRow(
      escapeHtml(t.title||"—"),
      `${_pfDate(t.createdAt)}${t.clientName?" · "+escapeHtml(t.clientName):""}`,
      escapeHtml((typeof taskFlowOf==="function")?taskFlowOf(t).lb:String(t.status||"")))):""}
  ${D.advRows.length?_pfBlock("Advances","\u{1F4B3}",newest(D.advRows),x=>_pfRow(
      escapeHtml(x.a.purpose||"Advance"),
      `${_pfDate(x.a.date)}${x.a.ref?" · "+escapeHtml(x.a.ref):""} · ${escapeHtml(x.status)}${(x.oUsd>0.005||x.oIqd>0)?` · <span style="color:#E65100">unsettled ${_r360Money(x.oUsd,x.oIqd," / ")}</span>`:""}`,
      _r360Money(x.usd,x.iqd))):""}
  ${D.claimRows.length?_pfBlock("Expense reports","\u{1F9FE}",newest(D.claimRows),x=>_pfRow(
      escapeHtml(x.r.ref||"Claim"), `${_pfDate(x.r.date)} · ${escapeHtml(x.status)}`, _r360Money(x.usd,x.iqd))):""}
  ${D.travel.length?_pfBlock("Travel","✈️",newest(D.travel),r=>_pfRow(
      escapeHtml(r.destination||r.project||"—"),
      `${_pfDate(r.date)}${(r.dateTo&&r.dateTo!==r.date)?" → "+_pfDate(r.dateTo):""}${(r.destination&&r.project)?" · "+escapeHtml(r.project):""}${recCodeText(r)?` · <span style="color:#E65100;font-weight:700">\u{1F516} ${escapeHtml(recCodeText(r))}</span>`:""}`,
      r.perDiem?fmtMoney(r.perDiem):"")):""}
  ${D.leave.length?_pfBlock("Leave","\u{1F334}",newest(D.leave),r=>_pfRow(
      escapeHtml(r.type||"Leave"),
      `${_pfDate(r.from)} → ${_pfDate(r.to)}`,
      // fmtDays() exists precisely so a two-hour leave never prints as
      // "0.2222222222222222d". This row was the one place still bypassing it.
      r.days?fmtDays(r.days):"")):""}`;
}

// ── Project profile: cost, people, assets, documents ─────────────────────
function profileProject(name){
  const n=String(name||"").trim();
  const eq=(v)=>String(v||"").trim()===n;
  const money=pfMoney();                      // v342: contract values and documents: not for employees, IT or clients
  const share=r=>projectShare(r, n, "duration");   // v342: an entry shared between projects counts here for its share
  const daily=projectRows(state.daily||[], n).sort((a,b)=>String(b.date||"").localeCompare(String(a.date||"")));
  const devices=(state.devices||[]).filter(r=>eq(r.project));
  const inc=(state.incidents||[]).filter(r=>eq(r.project));
  const pms=(state.pmSchedules||[]).filter(r=>eq(r.project));
  const invs=!money?[]:(state.invoices||[]).filter(r=>eq(r.project));
  const quotes=!money?[]:(state.quotes||[]).filter(r=>eq(r.project));
  const vars=!money?[]:(state.variations||[]).filter(r=>eq(r.project));
  const exps=!money?[]:(state.expenses||[]).filter(r=>eq(r.project));
  const hours=_pfSum(daily,share);
  const fin=(money && typeof projectFinance==="function")?projectFinance(n):null;
  const people={};
  daily.forEach(r=>{ const e=(r.employee||"\u2014").trim(); people[e]=(people[e]||0)+share(r); });
  const byPerson=Object.entries(people).sort((a,b)=>b[1]-a[1]);
  const openInc=inc.filter(i=>String(i.status||"").toLowerCase()!=="closed");

  return `
  <div class="pf-stats">
    ${_pfStat("Hours", fmtHM(hours))}
    ${_pfStat("People", String(byPerson.length))}
    ${_pfStat("Devices", String(devices.length))}
    ${openInc.length?_pfStat("Open incidents", String(openInc.length), "#C62828"):_pfStat("Incidents", String(inc.length))}
    ${fin&&fin.revenue>0?_pfStat("Margin", (fin.marginPct!=null?fin.marginPct+"%":"\u2014"),
        fin.margin<0?"#C62828":"#2E7D32"):""}
  </div>
  ${fin&&fin.revenue>0?`<div class="pf-block">
    <div class="pf-bh">\u{1F4CA} Money</div>
    ${_pfRow("Revenue","contract + approved variations", curFmt(fin.revenue,fin.currency))}
    ${_pfRow("Cost","labour, overtime, travel, material, expenses, employee claims", curFmt(fin.cost,fin.currency))}
    ${_pfRow("<strong>Margin</strong>","", `<strong style="color:${fin.margin<0?"#C62828":"#2E7D32"}">${curFmt(fin.margin,fin.currency)}</strong>`)}
  </div>`:""}
  ${money&&typeof evmCard==="function"?evmCard(name):""}
  ${typeof footprintCard==="function"?footprintCard(name):""}
  ${(()=>{ const c=typeof galCount==="function"?galCount(n):0;               // v343
    return c?`<div class="pf-block"><div class="pf-bh">\u{1F4F7} Site photos <span class="pf-count">${c}</span></div><button type="button" class="pf-more pf-more-b" onclick="galOpen({project:${jsArg(n)}})">See them by site and date</button></div>`:""; })()}
  ${byPerson.length && canSeeReports()?`<div class="pf-block">
    <div class="pf-bh">\u{1F465} Who worked on it <span class="pf-count">${byPerson.length}</span></div>
    ${byPerson.slice(0,8).map(([e,h])=>_pfRow(escapeHtml(e),
        `${hours?Math.round(h/hours*100):0}% of the hours`, fmtHM(h))).join("")}
  </div>`:""}
  ${openInc.length?_pfBlock("Open incidents","\u{1F6A8}",openInc,i=>_pfRow(
      escapeHtml(i.title||"\u2014"),
      `${_pfDate(i.date)}${i.system?" \u00b7 "+escapeHtml(i.system):""}`,
      escapeHtml(i.severity||""))):""}
  ${_pfBlock("Devices","\u{1F5A5}\uFE0F",devices,d=>_pfRow(
      escapeHtml(d.deviceName||d.serialNumber||"\u2014"),
      `${d.serialNumber?escapeHtml(d.serialNumber):""}${d.site?" \u00b7 "+escapeHtml(d.site):""}`,
      escapeHtml(d.system||"")))}
  ${pms.length?_pfBlock("Maintenance schedules","\u{1F6E0}\uFE0F",pms,s=>_pfRow(
      escapeHtml(s.title||"\u2014"),
      s.freqDays?`every ${escapeHtml(String(s.freqDays))} days`:"",
      (typeof pmNextDue==="function"&&pmNextDue(s))?_pfDate(pmNextDue(s)):"")):""}
  ${invs.length?_pfBlock("Invoices","\u{1F9FE}",invs,v=>{
      const t=(typeof invTotals==="function")?invTotals(v):{total:v.total||0,outstanding:0};
      return _pfRow(escapeHtml(v.ref||v.title||"Invoice"), _pfDate(v.date),
        `${curFmt(t.total,v.currency)}${t.outstanding?` <span style="color:#C62828">(${curFmt(t.outstanding,v.currency)} due)</span>`:""}`);
    }):""}
  ${quotes.length?_pfBlock("Quotations","\u{1F4B0}",quotes,q=>_pfRow(
      escapeHtml(q.title||q.ref||"\u2014"), _pfDate(q.date),
      escapeHtml(String(q.status||"")))):""}
  ${vars.length?_pfBlock("Variations","\u{1F501}",vars,v=>_pfRow(
      escapeHtml(v.title||"\u2014"), escapeHtml(v.status||""),
      (typeof varTotals==="function")?curFmt(varTotals(v).total,v.currency):"")):""}
  ${exps.length?_pfBlock("Expenses","\u{1F4B8}",exps,e=>_pfRow(
      escapeHtml(e.desc||"\u2014"),
      `${_pfDate(e.date)}${e.payee?" \u00b7 "+escapeHtml(e.payee):""}`,
      curFmt(num(e.amount), e.currency))):""}
  ${_pfBlock(canSeeReports()?"Recent work":"Your recent work","\u23F1\uFE0F",canSeeReports()?daily:daily.filter(r=>pfPerson(r.employee)),r=>_pfRow(
      escapeHtml(r.employee||"\u2014"),
      `${_pfDate(r.date)}${r.taskCategory?" \u00b7 "+escapeHtml(r.taskCategory):""}`,
      fmtHM(share(r))))}`;
}

// ── Device profile: its history, not its form ────────────────────────────
function profileDevice(id){
  const d=(state.devices||[]).find(x=>String(x.id)===String(id))||{};
  const sn=String(d.serialNumber||"").trim().toLowerCase();
  const nm=String(d.deviceName||"").trim().toLowerCase();
  const inc=(state.incidents||[]).filter(i=>{
    // v342: the device picked on the incident form is kept in deviceSerial, which
    // was not looked at; and "Camera 1" no longer collects what is said of Camera 12.
    if(sn && String(i.deviceSerial||"").trim().toLowerCase()===sn) return true;
    const blob=[i.title,(typeof rteText==="function"?rteText(i.description):i.description),i.deviceName,i.serialNumber,i.deviceId].map(x=>String(x||"").toLowerCase()).join(" ");
    const says=w=>{ let k=-1; while((k=blob.indexOf(w,k+1))>-1){ if(!/[\p{L}\p{N}]/u.test(blob[k-1]||" ") && !/[\p{L}\p{N}]/u.test(blob[k+w.length]||" ")) return true; } return false; };
    return (sn&&says(sn)) || (!!d.id && String(i.deviceId||"")===String(d.id)) || (nm&&says(nm));
  });
  // v342: only what covers this device's place, not every schedule of the project
  const pms=(state.pmSchedules||[]).filter(s=>typeof _pmScopeMatch==="function"
    ? s.active!==false && _pmScopeMatch(s,{project:d.project,area:d.area,site:d.site,deviceSerial:d.serialNumber,system:d.system})
    : String(s.project||"").trim()===String(d.project||"").trim());
  const today=(typeof todayStr==="function")?todayStr():new Date().toISOString().slice(0,10);
  const wEnd = devWarranty(d), warrantyLeft = wEnd ? (wEnd>=today) : null;   // v342: the date typed in Assets
  return `
  <div class="pf-stats">
    ${_pfStat("Incidents", String(inc.length), inc.length?"#C62828":"")}
    ${d.installDate?_pfStat("Installed", _pfDate(d.installDate)):""}
    ${wEnd?_pfStat(warrantyLeft?"In warranty until":"Warranty expired", _pfDate(wEnd),
       warrantyLeft?"#2E7D32":"#C62828"):""}
    ${_pfStat("Status", escapeHtml(d.status||"\u2014"))}
  </div>
  <div class="pf-block">
    <div class="pf-bh">\u{1F5A5}\uFE0F Identity</div>
    ${_pfRow("Serial", "", escapeHtml(d.serialNumber||"\u2014"))}
    ${d.deviceCode?_pfRow("Code","",escapeHtml(d.deviceCode)):""}
    ${_pfRow("Model", escapeHtml(devVendor(d)), escapeHtml(d.model||"\u2014"))}
    ${_pfRow("System","",escapeHtml(d.system||"\u2014"))}
    ${_pfRow("Location", escapeHtml(d.area||""), escapeHtml(d.site||d.project||"\u2014"))}
  </div>
  ${d.id && !isClient() ? `<div class="pf-block" style="display:flex;gap:8px;flex-wrap:wrap">
    <button class="btn btn-sm" style="background:var(--t03308B,#03308B);color:#fff;border:none;font-weight:700" onclick="logWorkOnDevice(${jsArg(String(d.id))})">✎ Log work on this device</button>
    ${(isHR()||hasCap("canAssets"))?`<button class="btn btn-sm btn-secondary" onclick="printDeviceLabels([${jsArg(String(d.id))}])">\u{1F3F7}️ Print its QR label</button>`:""}
  </div>`:""}
  ${typeof dwDeviceBlockHTML==="function"?dwDeviceBlockHTML(d.id):""}
  ${_pfBlock("Incident history","\u{1F6A8}",inc,i=>_pfRow(
      escapeHtml(i.title||"\u2014"),
      `${_pfDate(i.date)}${i.status?" \u00b7 "+escapeHtml(i.status):""}`,
      escapeHtml(i.severity||"")))}
  ${pms.length?_pfBlock("Maintenance covering this site","\u{1F6E0}\uFE0F",pms,s=>_pfRow(
      escapeHtml(s.title||"\u2014"),
      s.freqDays?`every ${escapeHtml(String(s.freqDays))} days`:"",
      (typeof pmNextDue==="function"&&pmNextDue(s))?_pfDate(pmNextDue(s)):"")):""}`;
}

// ── Client profile ───────────────────────────────────────────────────────
function profileClient(name){
  const n=String(name||"").trim();
  const money=pfMoney();
  const eq=(v)=>String(v||"").trim()===n;
  // v342: a client's projects are the list kept on the client (Clients), and a
  // request carries clientId and clientName. Both were looked up by a "client"
  // field neither has, so this page always said 0 projects and no requests.
  const c=(state.clients||[]).find(x=>eq(x.name))||{};
  const own=(c.projects||[]).map(x=>String(x||"").trim());
  const projects=(state.projects||[]).filter(p=>own.includes(String(p.name||"").trim())||eq(p.client));
  // v347: by the client's id too. After a new name its invoices and quotations keep the
  // name they were issued with, and this page said nothing was invoiced or owed.
  const ofClient=(v)=>(c.id && v.clientId===c.id)||eq(v.client);
  const quotes=(state.quotes||[]).filter(ofClient);
  const invs=(state.invoices||[]).filter(ofClient);
  const reqs=(state.clientRequests||[]).filter(r=>(c.id && r.clientId===c.id)||eq(r.clientName));
  // One figure per currency: dollars and dinars are never added together. A
  // draft is not invoiced yet and a cancelled one is owed by nobody.
  const billed={}, due={};
  invs.filter(v=>v.status!=="draft" && v.status!=="cancelled").forEach(v=>{ const t=(typeof invTotals==="function")?invTotals(v):{total:0,outstanding:0}, k=v.currency||curBase();
    billed[k]=(billed[k]||0)+t.total; if(t.outstanding>0) due[k]=(due[k]||0)+t.outstanding; });
  const openReq=reqs.filter(r=>!REQ_FINAL_RE.test(String(r.status||"")));
  return `
  <div class="pf-stats">
    ${_pfStat("Projects", String(projects.length))}
    ${_pfStat("Invoiced", curSumText(billed))}
    ${_pfStat("Outstanding", curSumText(due), Object.keys(due).length?"#C62828":"#2E7D32")}
    ${openReq.length?_pfStat("Open requests", String(openReq.length), "#E65100"):""}
  </div>
  ${_pfBlock("Projects","\u{1F3D7}\uFE0F",projects,p=>_pfRow(
      escapeHtml(p.name||"\u2014"), escapeHtml(p.status||""),
      (money&&p.contractValue)?curFmt(p.contractValue, p.contractCurrency||curBase()):""))}
  ${invs.length?_pfBlock("Invoices","\u{1F9FE}",invs,v=>{
      const t=(typeof invTotals==="function")?invTotals(v):{total:0,outstanding:0};
      return _pfRow(escapeHtml(v.ref||v.title||"Invoice"), _pfDate(v.date),
        `${curFmt(t.total,v.currency)}${t.outstanding?` <span style="color:#C62828">(${curFmt(t.outstanding,v.currency)} due)</span>`:""}`);
    }):""}
  ${quotes.length?_pfBlock("Quotations","\u{1F4B0}",quotes,q=>_pfRow(
      escapeHtml(q.title||q.ref||"\u2014"), _pfDate(q.date), escapeHtml(String(q.status||"")))):""}
  ${openReq.length?_pfBlock("Open requests","\u{1F4E8}",openReq,r=>_pfRow(
      escapeHtml(r.title||"\u2014"), _pfDate(r.createdAt),
      escapeHtml(r.status||""))):""}`;
}

// v342: {USD:…, IQD:…} as "$1,000.00 + 2,500,000 IQD"; zero in the base currency when empty.
function curSumText(byCur){
  const k=Object.keys(byCur||{}).filter(c=>byCur[c]).sort();
  return k.length ? k.map(c=>curFmt(byCur[c], c)).join(" + ") : curFmt(0, curBase());
}
// ── The panel ────────────────────────────────────────────────────────────
const PROFILE_KINDS = {
  employee: {ic:"\u{1F464}", lb:"Employee", body:(id)=>profileEmployee(id), edit:null},
  project:  {ic:"\u{1F3D7}\uFE0F", lb:"Project",  body:(id)=>profileProject(id),
             edit:(id)=>{ const p=(state.projects||[]).find(x=>String(x.name).trim()===String(id).trim());
                          return p?["editProj",p.id,"Projects"]:null; }},
  device:   {ic:"\u{1F5A5}\uFE0F", lb:"Device",   body:(id)=>profileDevice(id),
             edit:(id)=>["editDevice",id,"Assets"]},
  client:   {ic:"\u{1F464}", lb:"Client",   body:(id)=>profileClient(id),
             edit:(id)=>{ const c=(state.clients||[]).find(x=>String(x.name).trim()===String(id).trim());
                          return c?["editClient",c.id,"Clients"]:null; }},
};
window.profileEdit = function(){
  const P=window._profile; if(!P) return;
  const K=PROFILE_KINDS[P.kind]; if(!K||!K.edit) return;
  const spec=K.edit(P.id); if(!spec) return;
  const [fn,id,tab]=spec;
  window._profile=null;
  if(typeof switchTab==="function") switchTab(tab); else { state.tab=tab; render(); }
  setTimeout(()=>{ try{ if(typeof window[fn]==="function") window[fn](id); }catch(e){} }, 260);
};
// A device is kept under a record id; its page is headed by its name (v325).
function _pfTitle(P){
  if(P.kind==="device"){
    const d=(state.devices||[]).find(x=>String(x.id)===String(P.id));
    if(d) return d.deviceName||d.serialNumber||d.deviceCode||P.id;
  }
  return P.id;
}
function renderProfilePanel(){
  const P=window._profile; if(!P) return "";
  const K=PROFILE_KINDS[P.kind]; if(!K) return "";
  if(!pfAllowed(P.kind, P.id)) return "";                    // v342
  // A new profile opens on All time with every list folded again (v280).
  const _pk=P.kind+"|"+P.id;
  if(!window._p360 || window._p360.for!==_pk){ window._p360={preset:"all", for:_pk}; window._pfAll={}; }
  const _emp=P.kind==="employee" && typeof r360Bar==="function";
  const _rg=_emp?r360Resolve(window._p360):null;
  let body="";
  try{ body=K.body(P.id); }catch(e){ body=`<div class="pf-none">Could not assemble this profile.</div>`; }
  let _spec=null; try{ _spec=K.edit?K.edit(P.id):null; }catch(e){}
  const _canEdit=!!_spec && getTabs().includes(_spec[2]);     // v342: Edit only where its screen opens for this person
  return `<div class="pf-ov" onclick="if(event.target===this)closeProfile()">
    <div class="pf-box">
      <div class="pf-hd">
        <span class="pf-hic">${K.ic}</span>
        <span class="pf-htxt"><span class="pf-hn">${escapeHtml(String(_pfTitle(P)))}</span>
          <span class="pf-hk">${escapeHtml(K.lb)}${_rg?" \u00b7 "+escapeHtml(_rg.label):""}</span></span>
        ${_canEdit?`<button class="btn btn-sm btn-secondary" onclick="profileEdit()">\u270e Edit</button>`:""}
        <button class="btn btn-sm btn-secondary" onclick="closeProfile()">Close</button>
      </div>
      ${_emp?r360Bar("_p360","empReportPDF","empReportExcel", typeof _r360CanPerson==="function" && _r360CanPerson(P.id)):""}
      <div class="pf-body">${body}</div>
    </div>
  </div>`;
}
Object.assign(window,{profileEmployee, profileProject, profileDevice, profileClient,
                      renderProfilePanel, PROFILE_KINDS});

// ═══ COPY A VALUE (v214) ════════════════════════════════════════════════
// With selection switched off on touch, the values people actually copy need a
// deliberate way out. A tap target beats a long press and a drag even when
// selection IS available: on a phone, selecting a 17-character serial number
// accurately is a fiddly operation that frequently grabs the label too.
window.copyValue = async function(text, label){
  const v=String(text==null?"":text).trim();
  if(!v) return;
  let ok=false;
  try{
    if(navigator.clipboard && navigator.clipboard.writeText){
      await navigator.clipboard.writeText(v); ok=true;
    }
  }catch(e){}
  if(!ok){
    // The clipboard API needs a secure context and a user gesture; neither is
    // guaranteed inside every installed web view, so fall back rather than
    // failing silently.
    try{
      const ta=document.createElement("textarea");
      ta.value=v;
      ta.setAttribute("readonly","");
      ta.style.cssText="position:fixed;top:-1000px;opacity:0";
      document.body.appendChild(ta);
      ta.select(); ta.setSelectionRange(0, v.length);
      ok=document.execCommand("copy");
      ta.remove();
    }catch(e){}
  }
  try{ if(ok && navigator.vibrate) navigator.vibrate(20); }catch(e){}
  toast(ok ? `${label?escapeHtml(label)+": ":""}${v.length>28?v.slice(0,28)+"\u2026":v} copied`
           : "Could not copy \u2014 select the text and copy manually");
};
// A value with a copy affordance beside it. Used for the identifiers that get
// quoted elsewhere: serials, references, phone numbers.
function copyable(text, label){
  const v=String(text==null?"":text).trim();
  if(!v) return "\u2014";
  return `<span class="cp-wrap"><span class="sel">${escapeHtml(v)}</span>` +
    `<button class="cp-btn" onclick="event.stopPropagation();copyValue(${jsArg(v)},${jsArg(label||"")})" ` +
    `title="Copy" aria-label="Copy ${escapeHtml(label||v)}">` +
    `<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">` +
    `<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/></svg></button></span>`;
}
Object.assign(window,{copyValue, copyable});
