// Girêk — ELV Drawings (v367) · the gas release panel as the Zeta Premier EX Pro
// ═══════════════════════════════════════════════════════════════════════════
//  From the maker's manual GLT-212-7-1: size 370 × 311 × 113 mm, the lights and
//  their colours, the buttons, the 4 × 20 screen and its menu, the timers and
//  their ranges, the first and the second stage, abort, reset inhibit, fan.
//  What the manual does not say and is decided here: the colour of the case,
//  where each light sits on the front, the words of the screen in an alarm.
//  100 asks here whenever G.zx is set (p.mk of the panel is not "gen").
//  Zones A and B of the drawing are zones 1 and 2 of the panel.
// ═══════════════════════════════════════════════════════════════════════════
function dwZx(it){ return !it || (it.p || {}).mk !== "gen"; }
const ZX_SZ = [0.113, 0.37, 0.311];      // depth, width, height
// the lights: key, words of the manual, colour, group
const ZX_LED = [["pow", "Power", "g", 0], ["fire", "Common Fire", "r", 0], ["flt", "Common Fault", "y", 0], ["dis", "General Disablement", "y", 0], ["tst", "General Test", "y", 0], ["sys", "System Fault", "y", 0], ["en", "Controls Enabled", "y", 0], ["mor", "More Data", "y", 0],
  ["f1", "Zone 1 Fire", "r", 1], ["d1", "Zone 1 FLT/Test/Disable", "y", 1], ["f2", "Zone 2 Fire", "r", 1], ["d2", "Zone 2 FLT/Test/Disable", "y", 1], ["s1", "Active 1st Stage Alarm", "r", 2], ["e1", "1st Stage FLT/Test/Disabled", "y", 2], ["s2", "Active 2nd Stage Alarm", "r", 2], ["e2", "2nd Stage FLT/Test/Disabled", "y", 2],
  ["auto", "Auto Mode", "g", 3], ["man", "Manual Mode", "y", 3], ["pre", "Pre-Activated", "r", 3], ["act", "Activated", "r", 3], ["rel", "Released", "r", 3], ["mr", "Manual Release", "r", 3], ["abt", "Abort", "y", 3], ["fz", "Flooding Zone FLT", "y", 3]];
const ZX_GRP = ["General", "Detection zones", "Alarm stages", "Release"];
const ZX_CL = {g:DS_ON, r:DS_RD, y:DS_AM};
// what can be disabled or tested, in the order of the menu
const ZX_IO = [["z1", "Zone 1"], ["z2", "Zone 2"], ["gf", "Gas Fired input"], ["mr", "Manual release"], ["am", "Auto Manual"], ["ab", "Abort input"], ["lp", "Low Pressure input"], ["s1a", "Sounder 1A"], ["s1b", "Sounder 1B"], ["s2", "Sounder 2"], ["bot", "Bottle Output"], ["fan", "External Fan"]];
const ZX_MIR = {z1:"A", z2:"B", mr:"mr", bot:"ext"};      // the same in the state of 100
const ZX_RLY = [["1", "1st Stage Relay"], ["2", "2nd Stage Relay"], ["f", "Fault Relay"], ["g", "Gas Fired Relay"], ["e", "EXT Relay"]];
// timers: key, words of the screen, seconds: from, to, step
const ZX_TM = [["cdn", "Countdown Time", 0, 60, 5], ["rel", "Release Time", 10, 300, 10], ["rit", "Reset Inhibit Time", 0, 1800, 30], ["fd", "EXT. Fan Delay Start", 0, 600, 30], ["ft", "Fan Time", 30, 600, 30]];
const ZX_MAIN = ["Zone", "Logs", "Disable", "Test", "Engineer", "Relays", "Change Time"], ZX_ENG = ["Reset", "Sounder", "Timers", "Version", "Chg Pass", "Resound"];
Object.assign(DS_TONE, {zx2:["sawtooth", 800, 1000, 7, "sawtooth", 1, 1], zx4:["sawtooth", 800, 1000, 7, "sawtooth", 0.5, 2]});
const zxS = G => G.s.z || (G.s.z = {en:false, ask:false, scr:"", i:0, j:0, ed:null, fi:0, pa:true, am:false, dis:new Set(), tst:null, run:false, abt:false, s1q:false, s2q:false, ev:false, up:false, brz:false, rs:true, nc:new Set(), ri:0, rit:60, fd:60, ft:150, fan:0, fl:0, off:0, log:[], sg:"", nr:false});
const zxOff = (G, k) => { const z = zxS(G); return z.dis.has(k) || !!(z.tst && z.tst.k === k); };
const zxC = t => { const s = String(t).slice(0, 20), n = 20 - s.length; return " ".repeat(n >> 1) + s + " ".repeat(n - (n >> 1)); };
const zxMs = v => v === Infinity ? "99:99" : `${String(Math.floor(Math.max(0, v) / 60)).padStart(2, "0")}:${String(Math.floor(Math.max(0, v) % 60)).padStart(2, "0")}`;
const zxAt = (G, t) => { const d = new Date(t + zxS(G).off * 60000), p = n => String(n).padStart(2, "0"); return `${p(d.getHours())}:${p(d.getMinutes())} ${p(d.getDate())}/${p(d.getMonth() + 1)}`; };
function zxLog(G, t){ const z = zxS(G); z.log.push({at:Date.now(), t}); if(z.log.length > 249) z.log.shift(); }
const zxAlm = G => !!(G.s.st || G.s.a.A || G.s.a.B);

// ── What the panel sees ─────────────────────────────────────────────────────
// Its faults by the names of its screen. They are not kept: a repaired fault goes away by itself
function zxFlt(S, G){
  const s = G.s, f = s.f, L = [], a = (k, t) => { if(!k || !zxS(G).dis.has(k)) L.push([k, t]); }; if(!dyMains(S, G)) a("", "MAINS FAULT"); if(f.bat) a("", "BATTERY FAULT"); if(f.earth) a("", "EARTH FAULT");
  ["A", "B"].forEach((q, i) => { if(f["s" + q]) a("z" + (i + 1), `ZONE ${i + 1} S/C`); else if(f["d" + q] || G.det.some(D => D.z === q && D.s.f.out)) a("z" + (i + 1), `ZONE ${i + 1} O/C`); });
  if(f.s1a) a("s1a", "SOUNDER 1A O/C"); if(f.s1b) a("s1b", "SOUNDER 1B O/C"); if(f.snd) a("s2", "SOUNDER 2 O/C"); if(f.rel) a("bot", "BOTTLE OUTPUT O/C"); if(f.mr) a("mr", "MAN. RELEASE O/C"); if(f.hold) a("ab", "ABORT INPUT O/C"); if(f.ps) a("gf", "GAS FIRED INPUT O/C"); if((f.low || s.empty) && !(zxS(G).tst && zxS(G).tst.k === "lp")) a("lp", "LOW PRESSURE"); return L;
}
// For the buzzer and the management system
function zxAl(S, G){
  const s = G.s, z = zxS(G), L = [], b = t => L.push([t, "bad"]), w = t => L.push([t, "warn"]); if(s.st === 3) b(s.ext ? "Released, gas fired" : "Released, no gas confirmed"); if(s.st === 2) b(z.abt ? "Activated, release aborted" : z.run ? "Activated, the countdown runs" : "Activated"); if(s.a.A) b("Zone 1 in alarm"); if(s.a.B) b("Zone 2 in alarm"); zxFlt(S, G).forEach(q => w(q[1])); return L;
}
function zxLeds(S, G){
  const s = G.s, z = zxS(G), n = Date.now(), bl = n % 1000 < 500, F = zxFlt(S, G), has = k => F.some(q => q[0] === k), ft = (...k) => k.some(has) ? bl : k.some(q => zxOff(G, q)), fire = zxAlm(G);
  const q = {pow:dyMains(S, G) || bl, fire, flt:F.length > 0, dis:z.dis.size > 0, tst:!!z.tst, sys:z.boot > n, en:z.en, mor:!fire && F.length > 1, f1:!!s.a.A, d1:ft("z1"), f2:!!s.a.B, d2:ft("z2"), s1:s.st >= 1 || z.ev, e1:ft("s1a", "s1b"), s2:s.st >= 2, e2:ft("s2"), auto:!!s.auto, man:!s.auto, pre:s.st === 1, act:s.st === 2, rel:s.st === 3, mr:!!s.man, abt:z.abt || (s.held && !s.f.hold && !zxOff(G, "ab")), fz:ft("gf", "mr", "ab", "lp", "bot", "am")};
  if(s.lamp > n) Object.keys(q).forEach(k => { q[k] = true; }); return q;
}
function zxTone(G){
  const s = G.s, z = zxS(G), n = Date.now(); if(G.dead) return ""; if(z.tst && n < (z.tst.snd || 0)) return z.tst.k === "s2" ? "sweep" : "bell"; const s2 = s.st >= 2 && !z.s2q && !zxOff(G, "s2") && !s.f.snd; if(s2) return z.abt ? "zx4" : s.st === 3 || z.brz ? "sweep" : "zx2"; return zxOne(G) ? "bell" : "";
}
function zxOne(G){ const s = G.s, z = zxS(G), ok = k => !zxOff(G, k) && !s.f[k]; return !G.dead && (z.ev || (s.st >= 1 && !z.s1q)) && (ok("s1a") || ok("s1b")); }
// May it be silenced and reset now? The second stage only when the release is over, aborted, or in manual mode
const zxFree = G => { const s = G.s, z = zxS(G); return s.st < 2 || z.abt || z.nr || (s.st === 2 && !z.run && !s.auto) || (s.st === 3 && z.ri <= 0); };

// ── Its sequence ────────────────────────────────────────────────────────────
function zxTick(S, G, dt){
  const s = G.s, z = zxS(G), n = Date.now(); s.auto = z.pa && !(z.am && !zxOff(G, "am")); if(z.tst && n > z.tst.end) zxTest(S, G, null); if(G.dead){ z.en = z.ask = z.run = false; z.scr = ""; return; }
  if(z.tst && ((z.tst.k === "am" && z.am) || (z.tst.k === "mr" && (s.mrp || z.up)) || (z.tst.k === "ab" && s.held) || (z.tst.k === "lp" && (s.f.low || s.empty)) || (z.tst.k === "gf" && s.ext))) z.tst.hit = n;
  if(n > s.hold){ if(s.st < 2 && (z.up || (s.mrp && !s.f.mr)) && !zxOff(G, "mr")) zxMan(S, G, z.up ? "the manual release of the panel" : "the manual release point"); if(s.st < 2 && s.a.A && s.a.B) zxTwo(S, G, "both zones are in alarm", !!s.auto); }
  if(s.st === 2 && !z.run && !z.abt && !z.nr && s.auto && s.a.A && s.a.B){ z.run = true; s.left = gsCdn(G); _gsSay(S, G, `automatic mode, the countdown starts: ${s.left} s`, "bad"); }
  if(s.st === 2 && !z.abt && !z.nr && s.held && !s.f.hold && !zxOff(G, "ab")) zxAbort(S, G);
  if(s.st === 2 && z.run){ s.left -= dt; if(s.left <= 0){ z.run = false; if(zxOff(G, "bot")){ z.nr = true; zxLog(G, "Bottle O/P disabled"); _gsSay(S, G, "the countdown is over, but the bottle output is disabled or on test: nothing is released", "warn"); } else { zxLog(G, "Released"); gsFire(S, G); z.ri = z.rit; z.fan = 1; z.fl = z.fd; if(s.ext && !zxOff(G, "gf")) zxLog(G, "Gas Fired"); } } }
  if(s.relT > 0 && s.relT !== Infinity){ s.relT = Math.max(0, s.relT - dt); if(!s.relT) _gsSay(S, G, "the bottle output is off", "", true); }
  if(s.st === 3 && z.ri > 0){ z.ri = Math.max(0, z.ri - dt); if(!z.ri) _gsSay(S, G, "the reset inhibit time is over, a reset is possible", "ok"); }
  if(s.st === 3 && !z.ri && z.fan === 1){ z.fl -= dt; if(z.fl <= 0){ z.fan = zxOff(G, "fan") ? 3 : 2; z.fl = z.ft; if(z.fan === 2){ zxFan(S, G, true); zxLog(G, "External Fan on"); _gsSay(S, G, "the extract fan starts and clears the gas", "ok"); } } } else if(z.fan === 2 && s.st === 3){ z.fl -= dt; if(z.fl <= 0){ z.fan = 3; zxFan(S, G, false); _gsSay(S, G, "the fan time is over, the extract fan stops", "", true); } }
  const sg = `${s.st}${z.abt}${!!s.a.A}${!!s.a.B}`; if(sg !== z.sg){ if(s.st){ z.scr = ""; z.ask = false; z.ed = null; } z.sg = sg; } const fl = zxFlt(S, G).map(q => q[1]), old = z.fo || []; fl.forEach(t => { if(!old.includes(t)) zxLog(G, t); }); z.fo = fl; if(z.fi >= fl.length) z.fi = 0;
}
function zxFan(S, G, on){ G.s.fan = on; _daM(S).fan.set(G.r.key, on); }
// A detector of a zone comes in
function zxIn(S, G, q){ const z = zxS(G); zxLog(G, `Zone ${q === "B" ? 2 : 1} Fire`); if(z.rs) z.s1q = false; }
function zxTwo(S, G, why, run){
  const s = G.s, z = zxS(G); s.st = 2; z.run = run; z.nr = z.abt = false; s.left = gsCdn(G); if(z.rs) z.s1q = false; z.s2q = false; s.sil = ""; s.stay = true; zxLog(G, "Activated"); _gsSay(S, G, `activated, second stage: ${why}. ${run ? `Gas in ${s.left} s, leave the room and shut the door` : "Manual mode: the sounders sound, nothing is released by itself"}`, "bad"); fxGo(S);
}
function zxMan(S, G, who){
  const s = G.s, z = zxS(G); if(z.abt || s.st === 3 || (s.st === 2 && z.run)) return; s.man = true; zxLog(G, "Man. Release Active"); if(s.st === 2){ z.run = true; z.nr = false; s.left = gsCdn(G); return _gsSay(S, G, `${who} is operated: gas in ${s.left} s, leave the room and shut the door`, "bad"); } zxTwo(S, G, `${who} is operated`, true);
}
// The abort is kept: only a reset ends it. After the bottle output it changes nothing
function zxAbort(S, G){ const s = G.s, z = zxS(G); z.abt = true; z.run = false; zxLog(G, "Abort Active"); _gsSay(S, G, `the release is aborted${s.left > 0 ? ` with ${Math.ceil(s.left)} s left` : ""}. The panel has to be reset`, "warn"); }
function zxHold(S, G, say){
  const s = G.s, z = zxS(G); s.held = !s.held; _dsBeep(S, "clack"); if(!s.held) return say(z.abt ? "abort button reset. The release stays aborted until the panel is reset" : "abort button reset", "ok"); if(s.f.hold) return say("abort pressed, but its circuit is cut and nothing changes", "bad"); if(zxOff(G, "ab")) return say(`abort pressed, its input is ${z.dis.has("ab") ? "disabled" : "on test"}`, "warn"); if(s.st === 3) return say("abort pressed, too late: the bottle output has operated", "bad"); if(s.st === 2 && !z.abt && !G.dead) return zxAbort(S, G); say("abort pressed", "warn");
}
function zxReset(S, G, h, cie){
  const s = G.s, z = zxS(G); if(zxAlm(G) && !zxFree(G)) return h.no(s.st === 3 ? `no reset, the reset inhibit runs: ${zxMs(z.ri)}` : "no reset in the second stage before the bottle output has operated"); if(s.relT > 0 && !(cie && s.relT === Infinity)) return h.no(s.relT === Infinity ? "the release time has no end. Reset CIE ends it" : `no reset while the bottle output is on, ${zxMs(s.relT)}`); if(!cie && !zxAlm(G) && !z.ev) return h.say("nothing to reset. A fault goes away when it is repaired", "", true);
  if(!cie && s.st && (zxTone(G) || s.sil !== _dsSig(zxAl(S, G)))) return h.no("first stop the sounders, then silence the buzzer, then reset"); const sm = G.det.find(D => faSense(S, D, 0)), up = z.up || s.mrp, off = !!s.empty;
  s.st = 0; s.a = {}; s.ext = false; s.stay = false; s.man = false; s.relT = 0; Object.assign(z, {run:false, abt:false, nr:false, s1q:false, s2q:false, ev:false, ri:0, scr:"", ask:false, ed:null}); if(z.fan === 2) zxFan(S, G, false); z.fan = 0; s.hold = h.now + (cie ? 4000 : 1500); G.det.forEach(q => { q.s.on = false; }); (S.sm.f.fa ? S.sm.f.fa.p : []).forEach(P => { P.s.pre.delete("g" + G.key); }); if(cie){ z.en = false; z.boot = h.now + 2500; s.lamp = h.now + 1200; }
  zxLog(G, cie ? "Reset CIE" : "Reset"); h.say(`${cie ? "restarted" : "reset"}${up ? ". The manual release is still operated, the alarm comes back" : sm ? `. ${sm.nm} still has smoke, the alarm comes back` : off ? ". The cylinder is empty, the room is not protected" : ", system normal"}`, up || sm || off ? "warn" : "ok");
}
// One item at a time, and it ends by itself after 15 minutes
function zxTest(S, G, k){ const s = G.s, z = zxS(G); s.tz.A = s.tz.B = false; z.tst = null; if(!k) return; z.tst = {k, end:Date.now() + 900000, hit:0, snd:/^s/.test(k) ? Date.now() + 4000 : 0}; if(k === "z1") s.tz.A = true; if(k === "z2") s.tz.B = true; zxLog(G, "Test: " + ZX_IO.find(q => q[0] === k)[1].replace(/ input$/, "")); }
function zxDis(G, k){ const s = G.s, z = zxS(G), on = !z.dis.has(k); if(on) z.dis.add(k); else z.dis.delete(k); if(ZX_MIR[k]) s.dis[ZX_MIR[k]] = on; zxLog(G, `${on ? "Dis" : "En"}: ${ZX_IO.find(q => q[0] === k)[1].replace(/ input$/, "")}`); return on; }
function zxFired(G, hand){ const s = G.s; if(!hand && s.rel > 300) s.relT = Infinity; if(hand){ zxS(G).ri = 0; if(s.ext && !zxOff(G, "gf")) zxLog(G, "Gas Fired"); } }

// ── The screen: 4 lines of 20 signs ─────────────────────────────────────────
function zxLcd(S, G){
  const s = G.s, z = zxS(G), n = Date.now(), t = zxAt(G, n), B = " ".repeat(20); if(s.lamp > n) return Array(4).fill("\u2588".repeat(20)); if(z.boot > n) return [B, zxC("PREMIER EX PRO"), zxC("PLEASE WAIT"), B]; if(z.ask) return [B, zxC("ENTER USER CODE"), zxC("_ _ _ _"), B]; if(z.scr) return zxMenu(S, G);
  if(s.st === 3) return [zxC(s.ext && !zxOff(G, "gf") ? "*** GAS FIRED ***" : "*** RELEASED ***"), s.relT > 0 ? `Bottle output  ${zxMs(s.relT)}` : "Bottle output    OFF", z.ri > 0 ? `Reset inhibit  ${zxMs(z.ri)}` : z.fan === 1 ? `Fan starts in  ${zxMs(z.fl)}` : z.fan === 2 ? `External fan   ${zxMs(z.fl)}` : zxC("RESET POSSIBLE"), zxC(t)];
  if(s.st === 2) return z.abt ? [zxC("*** ACTIVATED ***"), zxC("RELEASE ABORTED"), zxC("RESET THE PANEL"), zxC(t)] : z.run ? [zxC("*** ACTIVATED ***"), zxC("EXTINGUISHING IN"), zxC(zxMs(Math.ceil(s.left))), zxC(s.man ? "MANUAL RELEASE" : "ZONE 1 + ZONE 2")] : [zxC("*** ACTIVATED ***"), zxC(z.nr ? "BOTTLE O/P DISABLED" : "MANUAL MODE"), zxC(z.nr ? "NOTHING RELEASED" : "NO AUTOMATIC RELEASE"), zxC(t)];
  if(s.st === 1) return [zxC("*** FIRE ALARM ***"), zxC(`ZONE ${s.a.A ? 1 : 2}`), zxC("PRE-ACTIVATED"), zxC(t)]; if(z.ev) return [B, zxC("EVACUATE"), zxC("1ST STAGE ON"), zxC(t)]; const F = zxFlt(S, G); if(F.length) return ["*** DEVICE FAULT ***", zxC(F[z.fi % F.length][1]), B, `${t.slice(0, 11).padEnd(15)}${String(z.fi % F.length + 1).padStart(2, "0")}/${String(F.length).padStart(2, "0")}`]; return [B, zxC("SYSTEM NORMAL"), zxC(s.auto ? "AUTO MODE" : "MANUAL MODE"), zxC(t)];
}
const zxPick = (L, i, n) => { const a = Math.max(0, Math.min(L.length - n, i - n + 1 > 0 ? i - n + 1 : 0)); return Array.from({length:n}, (_, j) => a + j < L.length ? `${a + j === i ? ">" : " "}${a + j + 1}. ${L[a + j]}`.padEnd(20) : " ".repeat(20)); };
function zxMenu(S, G){
  const s = G.s, z = zxS(G), i = z.i, B = " ".repeat(20), io = ZX_IO[i % 12]; switch(z.scr){
    case "main": return zxPick(ZX_MAIN, i, 4);
    case "zone": { const q = i % 2 ? "B" : "A", al = s.a[q], sh = s.f["s" + q], op = s.f["d" + q] || G.det.some(D => D.z === q && D.s.f.out); return ["*** Zone Viewing ***", `Zone ${i % 2 + 1}`.padEnd(20), (z.dis.has("z" + (i % 2 + 1)) ? "Disabled" : sh ? "Short circuit" : op ? "Open circuit" : al ? "Alarm" : "Normal").padEnd(20), `Voltage Lvl: ${sh ? 30 : op ? 0 : al ? 15 : 3} V`.padEnd(20)]; }
    case "log": { const L = z.log, e = L[L.length - 1 - i]; return [zxC("*** LOG ***"), e ? zxAt(G, e.at).padEnd(20) : B, e ? e.t.slice(0, 20).padEnd(20) : zxC("NO EVENTS"), `${String(e ? i + 1 : 0).padStart(2, "0")}/${String(L.length).padStart(2, "0")}`.padStart(20)]; }
    case "dis": return [zxC("*DISABLEMENT MENU *"), io[1].padEnd(20), (z.dis.has(io[0]) ? "DISABLED" : "ENABLED").padEnd(20), `${String(i % 12 + 1).padStart(2, "0")}/12`.padStart(20)];
    case "tst": return [zxC("*TEST MENU *"), io[1].padEnd(20), B, `${String(i % 12 + 1).padStart(2, "0")}/12`.padStart(20)];
    case "run": { const T = z.tst; if(!T) return [zxC("*TEST MENU *"), io[1].padEnd(20), zxC("TEST ENDED"), B]; return [zxC("*** Zone In Test ***"), ZX_IO.find(q => q[0] === T.k)[1].padEnd(20), (T.hit && Date.now() - T.hit < 4000 ? "ACTIVATED" : T.snd > Date.now() ? "OUTPUT ON" : "").padEnd(20), `Time Left: ${zxMs(Math.ceil((T.end - Date.now()) / 1000))}`.padEnd(20)]; }
    case "eng": return [zxC("Engineer Menu"), ...zxPick(ZX_ENG, i, 3)];
    case "rst": return z.msg ? [B, zxC(z.msg), B, B] : [zxC("Reset"), ...zxPick(["Yes", "No", "Factory Reset"], i, 3)];
    case "snd": return [zxC("Sounder"), `${i % 2 ? " " : ">"}Standard${z.brz ? "" : "  *"}`.padEnd(20), `${i % 2 ? ">" : " "}Brazilian${z.brz ? " *" : ""}`.padEnd(20), B];
    case "rsd": return [zxC("Resound"), `${i % 2 ? " " : ">"}ON${z.rs ? "  *" : ""}`.padEnd(20), `${i % 2 ? ">" : " "}OFF${z.rs ? "" : " *"}`.padEnd(20), B];
    case "tim": { const q = ZX_TM[i % 5], v = z.ed != null ? z.ed : zxGet(G, q[0]); return [zxC("*Change Timings*"), q[1].padEnd(20), `${z.ed != null ? ">" : " "}${zxMs(v)}${z.ed != null ? "<" : ""}`.padEnd(20), z.ed != null ? "NEXT + PREV - ENT. OK" .slice(0, 20) : "Press ENT. to Change"]; }
    case "ver": return [zxC("Version"), zxC("PREMIER EX PRO"), zxC("SIMULATION"), B];
    case "pwd": return [zxC("Chg Pass"), zxC("NOT IN SIMULATION"), B, B];
    case "rly": { const q = ZX_RLY[i % 5], c = z.nc.has(q[0]); return [zxC("- Relay config -"), zxC("ENTER to Toggle"), q[1].padEnd(20), (c ? "NC ___" : "NO _/_").padEnd(20)]; }
    case "clk": { const t = zxAt(G, Date.now()).slice(0, 5); return [zxC("SET UP TIME"), B, zxC(z.j ? `${t.slice(0, 3)}>${t.slice(3)}<` : `>${t.slice(0, 2)}<${t.slice(2)}`), B]; }
  } return [B, B, B, B];
}
const zxGet = (G, k) => k === "cdn" ? gsCdn(G) : k === "rel" ? G.s.rel > 300 ? Infinity : G.s.rel : zxS(G)[k];
const zxSet = (G, k, v) => { if(k === "cdn") G.s.cdn = v; else if(k === "rel") G.s.rel = v === Infinity ? 9999 : v; else zxS(G)[k] = v; };
// NEXT, PREV, OK/ENTER, CANCEL
function zxKey(S, G, k, h){
  const s = G.s, z = zxS(G), d = k === "n" ? 1 : k === "p" ? -1 : 0, go = (c, i) => { z.scr = c; z.i = i || 0; z.j = 0; z.ed = null; z.msg = ""; }, len = {main:7, zone:2, log:Math.max(1, z.log.length), dis:12, tst:12, eng:6, rst:3, snd:2, rsd:2, tim:5, rly:5}[z.scr] || 1, up = {main:"", zone:"main", log:"main", dis:"main", tst:"main", run:"tst", eng:"main", rst:"eng", snd:"eng", rsd:"eng", tim:"eng", ver:"eng", pwd:"eng", rly:"main", clk:"main"}; _dsBeep(S, "yes");
  if(k === "c"){ if(z.ask){ z.ask = false; return; } if(z.ed != null){ z.ed = null; return; } if(z.scr === "run"){ if(z.tst){ const q = ZX_IO.find(e => e[0] === z.tst.k)[1]; zxTest(S, G, null); h.say(`${q}: the test is over`, "ok"); } return go("tst", ZX_IO.findIndex(e => e[0] === z.lt)); } const f = z.scr, m = {zone:0, log:1, dis:2, tst:3, eng:4, rly:5, clk:6, rst:0, snd:1, tim:2, ver:3, pwd:4, rsd:5}[f]; return go(up[f] || "", up[f] ? m : 0); }
  if(!z.scr){ const F = zxFlt(S, G); if(d){ if(F.length) z.fi = (z.fi + d + F.length) % F.length; return; } if(zxAlm(G)) return h.no("the menu does not open in an alarm"); if(!z.en){ z.ask = true; return; } return go("main"); }
  if(d){ if(z.scr === "tim" && z.ed != null){ const q = ZX_TM[z.i % 5]; let v = z.ed === Infinity ? q[3] + q[4] : z.ed; v += d * q[4]; z.ed = q[0] === "rel" && v > q[3] ? Infinity : Math.max(q[2], Math.min(q[3], v)); return; } if(z.scr === "clk"){ z.off += d * (z.j ? 1 : 60); return; } if(z.msg) return; z.i = (z.i + d + len) % len; return; }
  const i = z.i; switch(z.scr){
    case "main": return go(["zone", "log", "dis", "tst", "eng", "rly", "clk"][i]); case "eng": return go(["rst", "snd", "tim", "ver", "pwd", "rsd"][i]);
    case "dis": { const q = ZX_IO[i], on = zxDis(G, q[0]); s.sil = ""; return h.say(`${q[1]} ${on ? "disabled" : "enabled"}`, on ? "warn" : "ok"); }
    case "tst": { const q = ZX_IO[i]; zxTest(S, G, q[0]); z.lt = q[0]; z.scr = "run"; return h.say(`${q[1]} on test. ${/^z/.test(q[0]) ? "Hold test smoke to its detectors: they show here, nothing sounds and nothing is released" : z.tst.snd ? "It sounds for 4 seconds" : q[0] === "bot" ? "No gas can be released now" : "Operate it: it shows here and does nothing else"}`, "warn"); }
    case "rst": if(z.msg) return go("eng"); if(i === 1) return go("eng"); z.log.length = 0; if(i === 2){ G.s.cdn = null; G.s.rel = 60; [...z.dis].forEach(k2 => zxDis(G, k2)); z.log.length = 0; Object.assign(z, {rit:60, fd:60, ft:150, brz:false, rs:true, off:0}); z.nc.clear(); } z.msg = i === 2 ? "BACK TO FACTORY" : "ALL EVENTS DELETED"; return h.say(z.msg.toLowerCase(), "", true);
    case "snd": z.brz = !!i; return h.say(`sounders: ${i ? "Brazilian" : "standard"} pattern`, "", true); case "rsd": z.rs = !i; return h.say(`resound ${i ? "off" : "on"}`, "", true);
    case "tim": { const q = ZX_TM[i]; if(z.ed == null){ z.ed = zxGet(G, q[0]); return; } zxSet(G, q[0], z.ed); h.say(`${q[1]} ${zxMs(z.ed)}`, "", true); z.ed = null; return; }
    case "rly": { const q = ZX_RLY[i][0]; if(z.nc.has(q)) z.nc.delete(q); else z.nc.add(q); return h.say(`${ZX_RLY[i][1]}: ${z.nc.has(q) ? "normally closed" : "normally open"}`, "", true); }
    case "clk": z.j = z.j ? 0 : 1; return; case "ver": case "pwd": return go("eng");
  }
}

// ── The panel in the hand ───────────────────────────────────────────────────
function zxPn(S, G){
  const s = G.s, z = zxS(G), q = zxLeds(S, G), c = G.c, lt = k => { const e = ZX_LED.find(x => x[0] === k); return q[k] ? ZX_CL[e[2]] : DS_NO; }, F = (k, t) => _dsT(t, "f", k, s.f[k]), al = zxAlm(G), tn = zxTone(G), one = zxOne(G), two = s.st >= 2 && !z.s2q && !zxOff(G, "s2") && !s.f.snd && !G.dead, st = zxAt(G, 0) && {1:s.st >= 1 && !!(s.a.A || s.a.B || s.st > 1), 2:s.st >= 2, f:zxFlt(S, G).length > 0, g:!!s.ext && !zxOff(G, "gf"), e:z.fan === 2};
  const main = ["pow", "fire", "flt", "pre", "act", "rel", "abt", s.auto ? "auto" : "man", "en"], more = ZX_LED.map(e => e[0]).filter(k => q[k] && !main.includes(k)).slice(0, 6);
  return {nm:G.pn || G.nm, kind:G.it ? `Zeta Premier EX Pro, ${G.nm}` : "Zeta Premier EX Pro, not on the drawing, taken as one", al:[], nb:1, dead:G.dead, led:[...main, ...more].map(k => [ZX_LED.find(e => e[0] === k)[1], lt(k)]), scr:`<pre class="zx-lc" dir="ltr">${zxLcd(S, G).map(_dwEsc).join("\n")}</pre>`,
    tabs:{
      Controls:_dsRow([_dsB("PREV", "zk", "p"), _dsB("NEXT", "zk", "n"), _dsB("OK / ENTER", "zk", "o", z.en && !al), _dsB("CANCEL", "zk", "c")]) + _dsRow([_dsB(z.en ? "Lock the controls" : "Enter the user code", "zcode", "", !z.en)]) + _dsRow([_dsB("Start 1st stage sounders", "z1on", "", 0, z.ev), _dsB("Stop 1st stage sounders", "z1off", "", al && !!tn && zxFree(G), !tn), _dsB("Silence buzzer", "zbz"), _dsB("Reset", "zrst", "", al && !tn), _dsB("Reset CIE", "zcie"), _dsB("LED test", "zled"), _dsB(z.pa ? "Auto / Manual: to manual" : "Auto / Manual: to auto", "zmode")]) + _dsH("Manual release, under its flap") + _dsRow([_dsB(s.cover || z.up ? (z.up ? "Push the switch down" : "Push the switch up: release") : "Lift the flap", "zflap", "", 0), ...(s.cover && !z.up ? [_dsB("Shut the flap", "zshut")] : [])]) + _dsP("As on the real one, the buttons answer only after the user code. The manual release needs no code."),
      Lights:ZX_GRP.map((g, i) => _dsH(g) + `<div class="zx-gl">${ZX_LED.filter(e => e[3] === i).map(e => `<span><i style="background:${G.dead ? DS_NO : lt(e[0])}"></i>${_dwEsc(e[1])}</span>`).join("")}</div>`).join(""),
      Room:_dsKv([["Cylinder", `${gsBar(G)} bar${s.empty ? ", empty" : ""}`, gsBar(G) < 20 ? DS_RD : ""], ["Agent", c.A.lb], ["Gas in the room", G.r.g > 0.05 ? `${G.r.g.toFixed(1)}%` : "None", G.r.g > (c.A.noael || 9) ? DS_RD : ""], ["Smoke in the room", `${G.r.s.toFixed(1)} %/m`]]) + (s.empty ? _dsRow([_dsB("Put in a full cylinder", "fill", "", 1)]) : "") + ["A", "B"].map((k, i) => _dsH(`Detectors of zone ${i + 1}`) + (G.det.some(D => D.z === k) ? _dsKv(G.det.filter(D => D.z === k).map(D => [D.nm, D.s.f.out ? "Taken out" : D.s.on ? "ALARM" : `${D.s.lvl.toFixed(1)} %/m`, D.s.on ? DS_RD : ""])) : _dsP("None drawn. The gas is released by itself only when both zones are in alarm."))).join("") + _dsH("Its inputs") + _dsT(`Auto/manual switch at the door: ${z.am ? "manual" : "auto"}`, "zam", "", z.am) + _dsH("Its outputs now") + _dsKv([["Sounders 1A and 1B", one ? "On" : "Quiet"], ["Sounder 2", two ? z.abt ? "Short pulses, aborted" : s.st === 3 || z.brz ? "On" : "1 s on, 1 s off" : "Quiet"], ["Bottle output", s.relT > 0 ? "24 V, valve open" : "Off"], ...ZX_RLY.map(r => [r[1], `${st[r[0]] ? "Operated" : "At rest"}, contact ${!!st[r[0]] !== z.nc.has(r[0]) ? "closed" : "open"}`]), ["Air conditioning and damper", S.sm.fa.stop.size && s.stay ? "Stopped and shut" : "Run"], ["Pressure relief vent", G.prv.length ? G.vo ? "Open" : "Shut" : "None drawn"]]),
      Faults:dyMainsT(S, G) + F("dA", "Zone 1 cable cut") + F("sA", "Zone 1 short circuit") + F("dB", "Zone 2 cable cut") + F("sB", "Zone 2 short circuit") + F("rel", "Bottle output cable cut") + F("hold", "Abort cable cut") + F("mr", "Manual release cable cut") + F("s1a", "Sounder 1A cable cut") + F("s1b", "Sounder 1B cable cut") + F("snd", "Sounder 2 cable cut") + F("low", "Cylinder leaks, pressure low") + F("ps", "Gas fired cable cut") + F("earth", "Earth fault"),
      Events:_dsLogH(S, e => e.src === "gs:" + G.key || e.src === G.id || e.src === "X:air" || e.src === "*")
    }, foot:`Design: ${dwRound(c.C, 1)}% of ${c.A.lb}${c.W > 0 ? `, ${dwRound(c.W, 1)} kg in ${c.ncyl} cylinder${c.ncyl === 1 ? "" : "s"}` : ""}, discharged in 10 s. An open door lets the gas out.`};
}
function zxAct(S, G, act, x, h){
  const s = G.s, z = zxS(G); if(G.dead && !/^(f|fill|zflap|zshut|zam)$/.test(act)) return h.no("no power, it does not answer"); if(/^(z1on|z1off|zbz|zrst|zcie|zled|zmode)$/.test(act) && !z.en){ z.ask = true; return h.no("the controls are locked. Enter the user code first"); }
  if(act === "zk") zxKey(S, G, x, h); else if(act === "zcode"){ z.en = !z.en; z.ask = false; if(!z.en) z.scr = ""; _dsBeep(S, "yes"); h.say(z.en ? "user code accepted, the controls are enabled" : "the controls are locked", "", true); }
  else if(act === "z1on"){ z.ev = true; z.s1q = false; zxLog(G, "Evacuate"); h.say("first stage sounders started by hand. The first stage relay does not operate", "warn"); }
  else if(act === "z1off"){ if(!zxFree(G)) return h.no("the second stage cannot be silenced now"); z.ev = false; z.s1q = z.s2q = s.st > 0; h.say("sounders stopped", "ok"); }
  else if(act === "zbz"){ s.sil = _dsSig(zxAl(S, G)); h.say("buzzer silenced", "", true); } else if(act === "zrst") zxReset(S, G, h); else if(act === "zcie") zxReset(S, G, h, 1); else if(act === "zled"){ s.lamp = h.now + 3000; _dsBeep(S, "buz"); h.say("LED test", "", true); }
  else if(act === "zmode"){ z.pa = !z.pa; s.auto = z.pa && !(z.am && !zxOff(G, "am")); zxLog(G, s.auto ? "Auto Mode" : "Manual Mode"); h.say(z.pa ? s.auto ? "auto mode: both zones together release the gas" : "auto at the panel, but the switch at the door holds it in manual" : "manual mode: detectors sound the alarm, only the manual release lets the gas out", z.pa && s.auto ? "ok" : "warn"); }
  else if(act === "zam"){ z.am = !z.am; if(!G.dead) s.auto = z.pa && !(z.am && !zxOff(G, "am")); h.say(z.am ? zxOff(G, "am") ? "switch at the door to manual, its input is off and nothing changes" : "switch at the door to manual" : "switch at the door to auto", z.am ? "warn" : "ok"); }
  else if(act === "zshut") s.cover = false; else if(act === "zflap"){ if(z.up){ z.up = false; s.cover = false; return h.say("the switch is down again, the flap is shut", "ok"); } if(!s.cover){ s.cover = true; return h.say("flap of the manual release lifted", "warn"); } z.up = true; _dsBeep(S, "clack"); if(G.dead) return h.no("no power, the switch does nothing. The lever of the cylinder still works"); if(zxOff(G, "mr")) return h.no(`the manual release is ${z.dis.has("mr") ? "disabled" : "on test"}, nothing is released`); if(z.abt) return h.no("the release is aborted, reset the panel first"); zxMan(S, G, "the manual release of the panel"); }
  else if(act === "fill"){ s.empty = false; s.f.low = false; h.say("a full cylinder is in place, 25 bar", "ok"); } else if(act === "f"){ s.f[x] = !s.f[x]; if(s.f[x] && /^[ds][AB]$/.test(x)) s.f[(x[0] === "d" ? "s" : "d") + x[1]] = false; s.sil = ""; const L = zxFlt(S, G).map(q => q[1].toLowerCase()); h.say(s.f[x] ? L.length ? `fault: ${L.join(", ")}` : "fault made, but this item is disabled and not shown" : "repaired, the fault goes away by itself", s.f[x] ? "warn" : "ok"); dsRun(S); }
}

// ── Its face in 3D ──────────────────────────────────────────────────────────
const ZX_FC = {w:0.336, h:0.268, col:[-0.158, -0.076, 0.016], z0:0.034, dz:0.0128};
const ZX_BT = [["Start 1st", "Stage Snd."], ["Stop 1st", "Stage Snd."], ["Silence", "Buzzer"], ["Reset", ""], ["Reset", "CIE"], ["LED", "Test"], ["Auto /", "Manual"]];
const _zxPos = i => { const g = ZX_LED[i][3], c = g === 0 ? 0 : g === 3 ? 2 : 1, r = ZX_LED.slice(0, i).filter(e => (e[3] === 0 ? 0 : e[3] === 3 ? 2 : 1) === c).length; return [ZX_FC.col[c], ZX_FC.z0 - r * ZX_FC.dz]; };
let _zxTx = null;
function _zxFace(){
  if(_zxTx) return _zxTx; const W = 1024, Q = W / ZX_FC.w, Hh = Math.round(ZX_FC.h * Q), cv = document.createElement("canvas"); cv.width = W; cv.height = Hh; const g = cv.getContext("2d"), X = y => W / 2 + y * Q, Y = z => Hh / 2 - z * Q, tx = (t, y, z, s, c, al, w) => { g.fillStyle = c; g.font = `${w || 600} ${s}px Inter, Arial, sans-serif`; g.textAlign = al || "left"; g.textBaseline = "middle"; g.fillText(t, X(y), Y(z)); };
  g.fillStyle = "#23303D"; g.fillRect(0, 0, W, Hh); g.fillStyle = "#2C3C4C"; g.fillRect(X(-0.163), Y(0.046), 0.25 * Q, 0.114 * Q); g.fillStyle = "#1B2631"; g.fillRect(X(-0.163), Y(-0.078), 0.326 * Q, 0.05 * Q); tx("PREMIER EX PRO", 0.162, 0.118, 26, "#FFFFFF", "right", 800); tx("Extinguishing control panel", 0.162, 0.107, 15, "#B9C7D3", "right"); ZX_LED.forEach((e, i) => { const [y, z] = _zxPos(i); tx(e[1], y + 0.0055, z, 14, "#E8EEF3"); }); ZX_BT.forEach((b, i) => { const y = (i - 3) * 0.0465; tx(b[0], y, -0.114, 13, "#E8EEF3", "center"); if(b[1]) tx(b[1], y, -0.1195, 13, "#E8EEF3", "center"); });
  [["PREV", 0.034, 0.088], ["NEXT", 0.064, 0.088], ["OK", 0.034, 0.064], ["CANCEL", 0.064, 0.064]].forEach(([t, y, z]) => tx(t, y, z - 0.0125, 13, "#E8EEF3", "center")); tx("MANUAL RELEASE", 0.127, 0.052, 15, "#FFD54F", "center", 700); tx("Lift the flap, push up", 0.127, -0.064, 13, "#E8EEF3", "center");
  const t = new THREE.CanvasTexture(cv); t.name = "gk-zx"; t.userData = {keep:1}; if(THREE.sRGBEncoding) t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; return _zxTx = t;
}
const _zxRd0 = DW_RD.sup_pnl;
DW_RD.sup_pnl = (H, b, it) => {
  if(!dwZx(it)) return _zxRd0(H, b, it); const K = H.K, y = H.yc, z = H.zc, C = {g:"#66BB6A", r:"#FF5247", y:"#FDD835"}; H.encl({c:K.F("#D3D7D9", "paint", "", "Zeta Premier EX Pro"), lb:false, glands:4}); const x = H.xf; H.pl(x - 0.001, x + 0.0016, y, z, ZX_FC.w + 0.004, ZX_FC.h + 0.004, 0.006, "blk", {b:0.0006});
  const u = x + 0.0021, w = ZX_FC.w / 2, h = ZX_FC.h / 2, T = THREE; if(T.CanvasTexture && T.MeshStandardMaterial){ const m = new T.Mesh(_rlBuf([u, y - w, z - h, u, y + w, z - h, u, y + w, z + h, u, y - w, z + h], [1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0], [0, 1, 2, 0, 2, 3], [0, 0, 1, 0, 1, 1, 0, 1]), new T.MeshStandardMaterial({map:_zxFace(), roughness:0.55, metalness:0})); m.material.name = "Fascia"; H.g.add(m); }
  H.pl(u - 0.001, u + 0.0012, y - 0.075, z + 0.087, 0.158, 0.058, 0.003, "blk", {b:0}); _dwRdPic(H, u + 0.0016, y - 0.075, z + 0.087, 0.146, 0.047, "lcd"); [[0.034, 0.088], [0.064, 0.088], [0.034, 0.064], [0.064, 0.064]].forEach(([a, c]) => H.pl(u - 0.0005, u + 0.002, y + a, z + c, 0.02, 0.013, 0.003, "#C9D3DB", {b:0.0006}));
  ZX_LED.forEach((e, i) => { const p = _zxPos(i); H.led(u + 0.0008, y + p[0], z + p[1], C[e[2]], 0.0021); }); ZX_BT.forEach((_, i) => H.pl(u - 0.0005, u + 0.0022, y + (i - 3) * 0.0465, z - 0.0985, 0.03, 0.014, 0.003, i === 3 || i === 4 ? "#E9C46A" : "#C9D3DB", {b:0.0006}));
  H.pl(u - 0.001, u + 0.002, y + 0.127, z - 0.006, 0.062, 0.098, 0.005, "yel", {b:0.001}); H.box(u + 0.006, y + 0.127, z - 0.012, 0.01, 0.012, 0.026, "red", {r:0.002}); H.pl(u + 0.0125, u + 0.0145, y + 0.127, z - 0.006, 0.058, 0.094, 0.005, K.gl("#EAF3F6", 0.2, "Flap"), {b:0.0005}); K.cyl(H.g, u + 0.0125, y + 0.127 - 0.029, z + 0.042, 0.002, 0.058, "steel", "y");
};
Object.assign(window, {dwZx, zxTick, zxPn, zxAct, zxAl, zxLeds, zxTone, zxOne, zxLcd, zxHold, zxMan, zxFired, zxIn});
window._dwNetReady = _dwNetReady;
// Answers when this whole part has loaded.
function _dwNetReady(){ return true; }
