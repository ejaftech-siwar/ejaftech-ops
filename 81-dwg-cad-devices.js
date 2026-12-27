// ═══════════════════════════════════════════════════════════════════════════
// 81 · DRAWINGS — THE CAMERAS AND DEVICES OF AN AUTOCAD PLAN BECOME GIRÊK'S (v350)
// A plan that comes with its cameras, readers and detectors already on it holds
// them as blocks. Here each kind of block is shown once with its picture and
// its count, Girêk proposes its own kind for it, and what is kept becomes
// devices with the number, the place and the direction they have in the file.
//   _dwDvWalk     every block on the plan, also those inside other blocks
//   _dwDvGuess    what a block is, from its name, layer, attributes and texts
//   _dwDvNumbers  the number of each device: its attribute, the label that
//                 points at it, or the text beside it. Never changed.
//   _dwDvDirs     which way each looks: its view cone, else its own shape
//   on screen     the list of kinds, the review over the plan, one Undo
// ═══════════════════════════════════════════════════════════════════════════

// ── What a block is ──────────────────────────────────────────────────────────
// [kind, words of its name]. The first that fits counts; sure 3: the name says it.
const DW_DV_RE = [
  ["acs_barrier", /barrier|boom\s*gate|arm\s*gate|road\s*block|حاجز|باريير/], ["acs_turn", /turn\s*stile|speed\s*gate|flap\s*gate|tripod\s*(gate|barrier)|بوابة\s*دوارة/],
  ["cam_ptz", /\bptz\b|speed\s*dome|pan\s*tilt|متحركة/], ["cam_anpr", /\b(anpr|lpr|alpr)\b|licen[cs]e\s*plate|number\s*plate|plate\s*recog/], ["cam_fish", /fish\s*eye|\b360\b|panoram/],
  ["nvr", /\b(nvr|dvr|vms)\b|video\s*recorder|network\s*recorder/], ["mon", /\bmonitor\b(?!\s*module)|video\s*wall|\bcctv\s*(screen|display)/],
  ["cam_dome", /dome/], ["cam_bullet", /bullet|box\s*cam|fixed\s*cam|outdoor\s*cam|\bcam\s*(out|ext)|كاميرا\s*خارجية/],
  ["acs_bio", /biometric|\bbio\b|finger\s*print|face\s*(reader|recog|terminal|id)|\biris\b|بصمة/], ["acs_bg", /(emergency|door|green)\s*(door\s*)?(break\s*glass|release)|\bbgu\b|\bedr\b/],
  ["acs_rex", /exit\s*(button|push|switch|btn|pb)|push\s*(to\s*exit|button)|\brex\b|request\s*to\s*exit|\brte\b|no\s*touch\s*(exit|button)|زر\s*(الخروج|خروج)/],
  ["acs_lock", /(mag|magnetic|em|electro\s*magnetic|electric|electronic)\s*(lock|strike|bolt)|\bmaglock\b|\bstrike\b|\bemlock\b|\beml\b|drop\s*bolt|قفل/],
  ["acs_dc", /door\s*(contact|position|sensor)|\bdps\b|magnetic\s*contact|reed\s*switch/], ["acs_icom", /intercom|door\s*(station|phone)|video\s*(phone|door)|entry\s*phone|انتركم|إنتركم/],
  ["acs_ctrl", /door\s*c(on)?tr(o)?l(ler)?\b|access\s*(control\s*)?(panel|controller|unit)|\b(acp|acu|dcu|adc)\b|acs\s*(panel|controller|cabinet|enclosure)|\bcontroller\b|وحدة\s*تحكم/],
  ["acs_reader", /card\s*(reader|swipe)|\breader\b|\brfid\b|proximity|\bprox\b|\bcr\b|قارئ|قارىء/],
  ["ids_pir", /\bpir\b|motion\s*(detector|sensor)|حركة/], ["ids_dual", /dual\s*tech/], ["ids_glass", /glass\s*break/], ["ids_kp", /key\s*pad/], ["ids_panic", /panic|hold\s*up/], ["ids_beam", /(beam|ir)\s*(detector|barrier|sensor)/],
  ["fa_mod", /(input|output|monitor|control|relay|interface|i\s*\/?\s*o)\s*module|\bmodule\b/], ["fa_panel", /\bfacp\b|\bfap\b|fire\s*(alarm\s*)?(control\s*)?panel|repeater\s*panel/], ["fa_mcp", /manual\s*(call|pull)|call\s*point|pull\s*station|\bmcp\b|break\s*glass|كاسر/],
  ["fa_heat", /heat|حراري|حرارة/], ["fa_smoke", /smoke|\bsmk\b|\bsd\b|optical\s*detector|دخان/], ["fa_snd", /sounder|strobe|beacon|hooter|\bbell\b|flasher|صافرة|جرس/], ["ids_siren", /siren/],
  ["pa_horn", /horn/], ["pa_mic", /micro\s*phone|paging|\bmic\b/], ["pa_amp", /ampli/], ["pa_wall", /wall\s*(mount(ed)?\s*)?speaker|column\s*speaker/], ["pa_ceil", /speaker|\bspk\b|سماعة/],
  ["net_ap", /access\s*point|\bwap\b|wi\s*-?\s*fi|wireless|\bap\b|واي\s*فاي/], ["net_odf", /\bodf\b|fib(re|er)\s*(patch|panel)|patch\s*panel/], ["net_ups", /\bups\b/], ["net_tel", /ip\s*phone|telephone|\btel\b|هاتف/],
  ["net_sw", /network\s*switch|(poe|ethernet|access|core)\s*switch/], ["net_dp", /data\s*(point|outlet|socket|port)|\brj\s*45\b|face\s*plate|telecom(munication)?\s*outlet|information\s*outlet|\bdata\b/], ["net_cab", /(network|data|elv|cctv|it|server)\s*(cabinet|rack)|\bidf\b|\bmdf\b|wall\s*(cabinet|rack)/],
  ["pole", /(camera|cctv|cam|steel|light)\s*pole|\bpole\b|عمود/]];
// A camera of no said kind; and what is no device whatever layer it lies on.
const DW_DV_VIEW = /\bfov\b|field\s*of\s*view|\bcone\b|coverage|viewing|زاوية|مجال\s*الرؤية/;
const DW_DV_CAM = /\b(cam(era)?s?|cctv|ipc)\b|\bcam\d|كاميرا|کامێرا/, DW_DV_NOT = /\b(door|window|win|desk|chair|table|sofa|bed|toilet|wc|sink|basin|bath|urinal|kitchen|stair|lift|elevator|tree|plant|car|vehicle|column|grid|bubble|north|arrow|title|border|frame|sheet|legend|logo|section|level|elevation|revision|cloud|scale|people|person|human|furniture|light|lamp|luminaire|socket|room|tag|dim|dot|closed|open|datum|origin)\b|باب|شباك|نافذة|كرسي|طاولة|سيارة|شجرة/;
const DW_DV_SYS = [["cctv", /cctv|\bcam|camera|surveil|كاميرا|مراقبة/], ["acs", /\bacs\b|access|\bdoor\s*control|دخول/], ["fa", /fire|\bfa\b|\bfas\b|smoke|حريق|إنذار|انذار/], ["pa", /\bpa\b|\bpava\b|public\s*address|speaker|sound|صوت/], ["net", /network|\bdata\b|\blan\b|\btel(ephone|ecom)?\b|شبكة|\bit\b/], ["ids", /intrusion|\bids\b|alarm|security|\belv\b/]];
// the letters of a number: CAM-012, PTZ 3, CR-05 …
const DW_DV_PRE = [["cam_ptz", /^ptz/], ["cam_anpr", /^(lpr|anpr)/], ["cam", /^(cam|cctv|c|ipc|bc|dc|fc)$/], ["acs_reader", /^(cr|rdr|rd|r)$/], ["acs_bio", /^(br|bio|fr)$/], ["acs_ctrl", /^(acp|acu|dcu|ctrl)$/], ["acs_lock", /^(el|eml|ml|lk)$/], ["acs_rex", /^(rex|ex|eb|pb)$/], ["fa_smoke", /^(sd|s)$/], ["fa_heat", /^(hd|h)$/], ["fa_mcp", /^mcp$/], ["pa_ceil", /^(sp|spk|cs)$/], ["net_ap", /^(ap|wap)$/], ["net_dp", /^(dp|d)$/]];
function _dwDvWords(s){ return " " + String(s || "").normalize("NFKC").replace(/^.*\$\d+\$/, "").replace(/^.*\|/, "").replace(/([a-z])([A-Z])/g, "$1 $2").replace(/([A-Z]+)([A-Z][a-z])/g, "$1 $2").replace(/[_\-.\/\\()\[\]+#*$,:]+/g, " ").replace(/([A-Za-z])(\d)/g, "$1 $2").replace(/\s+/g, " ").trim().toLowerCase() + " "; }
// {k, sure, why} of a kind of block: 3 its name says it, 2 its texts or numbers do, 1 only its layer, 0 nothing
function _dwDvGuess(o){
  const nm = _dwDvWords(o.nm), raw = " " + String(o.nm || "").toLowerCase().replace(/^.*\$\d+\$/, "") + " ", hit = s => { const q = DW_DV_RE.find(r => r[1].test(s)); return q ? q[0] : ""; };
  const ly = _dwDvWords(o.lay), sys = (DW_DV_SYS.find(r => r[1].test(ly)) || [""])[0], round = () => o.round ? "cam_dome" : "cam_bullet";
  if(DW_DV_VIEW.test(nm)) return {k:"", sure:0, sys:"", no:1};      // the view of a camera, drawn as a block of its own
  let k = hit(nm) || hit(raw.replace(/[_-]/g, " ")); const no = DW_DV_NOT.test(nm);
  if(k && !(no && !sys && /^(pole|mon|net_tel|net_dp|net_sw)$/.test(k))) return {k:k === "acs_reader" && sys === "fa" ? "fa_mcp" : k, sure:3, sys};
  if(DW_DV_CAM.test(nm) && !no) return {k:round(), sure:2, sys:"cctv"};
  if(no && !sys) return {k:"", sure:0, sys:"", no:1};
  // the letters written in the symbol, its attributes, and the letters of its numbers
  const ins = (o.txt || []).map(t => _dwDvWords(t).trim()).filter(Boolean);
  for(const t of ins){ const q = hit(" " + t + " "); if(q) return {k:q, sure:2, sys}; }
  const L = {cctv:[["cam_ptz", /^ptz$/]], acs:[["acs_reader", /^(r|cr|rd|rdr)$/], ["acs_lock", /^(m|el|ml|em|l)$/], ["acs_rex", /^(ex|e|b|pb|rex)$/], ["acs_ctrl", /^(c|p|acp|dc)$/]], fa:[["fa_smoke", /^(s|sd|o)$/], ["fa_heat", /^(h|hd)$/], ["fa_mcp", /^(m|mcp|f)$/], ["fa_snd", /^(b|sb|sn|a)$/]], pa:[["pa_ceil", /^(s|sp)$/]], net:[["net_dp", /^(d|dp|t)$/], ["net_ap", /^(ap|w)$/]], ids:[]}[sys] || [];
  for(const t of ins){ const q = L.find(r => r[1].test(t)); if(q) return {k:q[0], sure:2, sys}; }
  const pre = _dwDvWords(o.pre).trim(), q = pre && DW_DV_PRE.find(r => r[1].test(pre)); if(q && (sys || pre.length > 1)) return {k:q[0] === "cam" ? round() : q[0], sure:sys ? 2 : 1, sys};
  if(sys === "cctv") return {k:round(), sure:1, sys};
  return {k:"", sure:0, sys};
}

// ── Every block on the plan ──────────────────────────────────────────────────
const _dwDvCode = s => { const L = String(s || "").split(/\n|\\P/); for(const x of L){ const t = x.replace(/\s+/g, " ").trim(); if(!/^\d{1,3}(\.\d{1,3}){3}$/.test(t) && /^[\p{L}]{0,8}[\s\-_.#/]*(?:[\p{L}\d]{1,4}[\-_./])*\d{1,5}[A-Za-z]?$/u.test(t) && t.length <= 24) return t; } return ""; };
const _dwDvPre = s => ((/^[\p{L}]+/u.exec(String(s || "").trim()) || [""])[0]).toUpperCase();
// [{id: the way to it, n: its block, l: its layer, M, x, y, at: its attributes, e}]
function _dwDvWalk(ents, base){
  const out = [], T = new Map(), I1 = [1, 0, 0, 1, 0, 0];
  const tidy = n => { const B = base.blocks[n]; return String((B && B.on) || n || ""); };
  // a block that holds others is looked into when it is no device itself: a floor plan put in as one block, an xref bound into the file
  const box = n => { let t = T.get(n); if(t === undefined){ const B = base.blocks[n], c = B ? B.e.filter(q => q.t === "I").length : 0; t = !!B && c > 0 && (B.e.length > 60 || c > 2 || _dwDvGuess({nm:tidy(n), lay:""}).sure < 3); T.set(n, t); } return t; };
  const go = (e, M, id, lay, d, seen) => {
    if(e.t !== "I" || e.inv || !e.n) return; const B = base.blocks[e.n]; if(!B || d > 6 || seen.includes(e.n) || (e.nc || 1) * (e.nr || 1) > 1) return;
    const Mi = _dwCMul(M, _dwCInsM(e, B)), l = e.l && e.l !== "0" ? e.l : lay;
    if(box(e.n)){ const S = seen.concat([e.n]); B.e.forEach((q, k) => go(q, Mi, id + ">" + k, l, d + 1, S)); if(d || B.e.filter(q => q.t !== "I" && q.t !== "AD").length > 40) return; }
    const p = [M[0] * e.x + M[2] * e.y + M[4], M[1] * e.x + M[3] * e.y + M[5]];
    out.push({id, n:tidy(e.n), bn:e.n, l:l || "0", M:Mi, x:p[0], y:p[1], at:(e.at || []).map(a => ({id:String(a.tg || ""), s:_dwCPct(String(a.s || ""))})), e});
  };
  ents.forEach(e => go(e, I1, String(e.id), "0", 0, []));
  return out;
}
// The look of a block: its lines in its own axes, its size, whether it is round, which side sticks out.
function _dwDvShape(bn, base){
  const B = base.blocks[bn]; if(!B) return null; if(B._dv) return B._dv;
  const P = [], X = []; try{ _dwCTessInto({t:"I", id:"dv", l:"0", n:bn, x:0, y:0}, base, P, X, [1, 0, 0, 1, 0, 0], [], "0", 7); }catch(e){}
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity, rd = 0, tl = 0; const V = [];
  P.forEach(g => { if(g.f === 2) return; const p = g.p, n = p.length / 2; let a = Infinity, b = Infinity, c = -Infinity, d = -Infinity, L = 0; for(let i = 0; i < p.length; i += 2){ a = Math.min(a, p[i]); c = Math.max(c, p[i]); b = Math.min(b, p[i + 1]); d = Math.max(d, p[i + 1]); if(i) L += Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]); } V.push({p, z:g.z, bb:[a, b, c, d], L, rd:n > 10 && c - a > 0 && Math.abs((c - a) - (d - b)) < 0.06 * (c - a) ? 1 : 0}); x0 = Math.min(x0, a); y0 = Math.min(y0, b); x1 = Math.max(x1, c); y1 = Math.max(y1, d); tl += L; if(V[V.length - 1].rd) rd += L; });
  if(!isFinite(x0)) x0 = y0 = x1 = y1 = 0;
  // the symbol without a view cone drawn with it: a shape several times as large as all the others together
  const uni = L => { const e = [Infinity, Infinity, -Infinity, -Infinity]; L.forEach(g => { e[0] = Math.min(e[0], g.bb[0]); e[1] = Math.min(e[1], g.bb[1]); e[2] = Math.max(e[2], g.bb[2]); e[3] = Math.max(e[3], g.bb[3]); }); return e; }, dim = e => Math.max(e[2] - e[0], e[3] - e[1]);
  const all = V.slice(); V.sort((a, b) => dim(b.bb) - dim(a.bb)); while(V.length > 1 && dim(V[0].bb) > 2.5 * dim(uni(V.slice(1)))) V.shift();
  if(V.length){ [x0, y0, x1, y1] = uni(V); tl = V.reduce((s, g) => s + g.L, 0); rd = V.reduce((s, g) => s + (g.rd ? g.L : 0), 0); }
  const S = {P:all, X, bb:[x0, y0, x1, y1], r:Math.hypot(x1 - x0, y1 - y0) / 2, R:Math.hypot(...(e => [e[2] - e[0], e[3] - e[1]])(all.length ? uni(all) : [0, 0, 0, 0])) / 2, round:rd > 0.35 * tl};
  // which side sticks out most from the middle of what is round or square in it
  const body = V.slice().sort((a, b) => (b.rd - a.rd) || b.L - a.L)[0], cx = body ? (body.bb[0] + body.bb[2]) / 2 : 0, cy = body ? (body.bb[1] + body.bb[3]) / 2 : 0; S.mid = body && body.rd ? [cx, cy] : [(x0 + x1) / 2, (y0 + y1) / 2]; const D = [[x1 - cx, 0], [y1 - cy, 90], [cx - x0, 180], [cy - y0, 270]].sort((a, b) => b[0] - a[0]);
  S.dir = null; if(body && D[0][0] > 0){ const op = D.find(q => Math.abs(q[1] - D[0][1]) === 180), sd = Math.max(...D.filter(q => Math.abs(q[1] - D[0][1]) !== 180).map(q => q[0])); if(D[0][0] > 1.12 * op[0] || (D[0][0] > 1.6 * sd && _dwDvWide(V, D[0][1]) !== 0)) S.dir = D[0][0] > 1.12 * op[0] ? D[0][1] : _dwDvWide(V, D[0][1]) > 0 ? D[0][1] : (D[0][1] + 180) % 360; }
  Object.defineProperty(B, "_dv", {value:S, enumerable:false, configurable:true, writable:true}); return S;
}
// along an axis, the end that is wider: +1 the far one, -1 the near one, 0 alike
function _dwDvWide(V, a){ const c = Math.cos(a * Math.PI / 180), s = Math.sin(a * Math.PI / 180); let lo = Infinity, hi = -Infinity; const Q = []; V.forEach(g => { for(let i = 0; i < g.p.length; i += 2){ const u = g.p[i] * c + g.p[i + 1] * s, v = -g.p[i] * s + g.p[i + 1] * c; Q.push([u, v]); lo = Math.min(lo, u); hi = Math.max(hi, u); } }); const w = f => { const z = Q.filter(f).map(q => q[1]); return z.length ? Math.max(...z) - Math.min(...z) : 0; }, A = w(q => q[0] > hi - 0.08 * (hi - lo)), B = w(q => q[0] < lo + 0.08 * (hi - lo)); return A > 1.25 * B ? 1 : B > 1.25 * A ? -1 : 0; }

// ── The kinds of block, each once ────────────────────────────────────────────
function _dwDvKinds(E, mem, area){
  const C = E.bg.cad, u = dwUpm(E.d) || 1, W = _dwDvWalk(C.ents, C.base), G = new Map(), HD = _dwCxHidden(E.d.cad && {hd:E.d.cad.hd}), gone = r => { if(!HD) return false; const top = r.id.split(">")[0], h = HD.get(top); return HD.has(top) && (h === null || h.has(r.id)); };
  W.forEach(r => { if(gone(r) || (area && (r.x < area[0] || r.x > area[2] || r.y < area[1] || r.y > area[3]))) return; const key = r.n.toUpperCase(); let g = G.get(key); if(!g) G.set(key, g = {key, nm:r.n, bn:r.bn, L:[], lay:new Map()}); g.L.push(r); g.lay.set(r.l, (g.lay.get(r.l) || 0) + 1); });
  const out = [];
  G.forEach(g => {
    const S = _dwDvShape(g.bn, C.base) || {r:0, X:[]}, M = g.L[0].M; g.R = (S.R || 0) * Math.sqrt(Math.abs(M[0] * M[3] - M[1] * M[2])) / u; g.r = S.r * Math.sqrt(Math.abs(M[0] * M[3] - M[1] * M[2])) / u; g.lb = [...g.lay].sort((a, b) => b[1] - a[1])[0][0];
    // its number is the attribute that differs most from one to the next and reads like one
    const A = new Map(); g.L.forEach(r => r.at.forEach(a => { let q = A.get(a.id); if(!q) A.set(a.id, q = {n:0, S:new Set()}); const c = _dwDvCode(a.s); if(c){ q.n++; q.S.add(c); } }));
    const best = [...A].filter(q => !/room|floor|level|model|\btype|\bip\b|\bmac\b|height|lens|\bmp\b|\bport|cable|switch|price|qty|\bh\b/i.test(q[0].replace(/[_\-.]/g, " "))).map(([id, q]) => [id, q.n ? q.S.size / g.L.length + 0.5 * q.n / g.L.length + (/no\b|num|tag|\bid\b|cam|name|code|ref|mark|رقم/i.test(id.replace(/_/g, " ")) ? 0.35 : 0) : 0]).filter(q => q[1] > 0.45).sort((a, b) => b[1] - a[1])[0];
    g.att = best ? best[0] : ""; const sm = g.att ? g.L.map(r => (r.at.find(a => a.id === g.att) || {}).s).map(_dwDvCode).filter(Boolean) : [], pc = new Map(); sm.forEach(s => { const p = _dwDvPre(s); pc.set(p, (pc.get(p) || 0) + 1); });
    const pre = [...pc].sort((a, b) => b[1] - a[1])[0], q = _dwDvGuess({nm:g.nm, lay:g.lb, txt:S.X.map(t => t.s), round:S.round, pre:pre ? pre[0] : ""}); Object.assign(g, {k:q.k, sure:q.sure, sys:q.sys, no:q.no, turn:0});
    // too large for a device: a room, a stair, a whole plan
    if(g.r > (g.sure === 3 ? 6 : 1.6)){ g.no = 1; g.k = ""; }
    const m = mem && mem[g.key]; if(m){ g.k = m.k || ""; g.turn = m.t || 0; g.sure = 3; g.mem = 1; g.no = 0; }
    out.push(g);
  });
  _dwDvByLabel(out, C, u);
  const rk = g => g.k ? 0 : g.sys && !g.no ? 1 : 2; out.sort((a, b) => rk(a) - rk(b) || DW_SYS_ORDER.indexOf((dwKind(a.k) || {}).sys) - DW_SYS_ORDER.indexOf((dwKind(b.k) || {}).sys) || b.L.length - a.L.length);
  out.forEach(g => { g.rk = rk(g); });
  return out;
}

// Blocks whose name says nothing (A$C1F3B77): the labels that point at them, or stand beside them, say it: CAM-07 is a camera's.
function _dwDvByLabel(G, C, u){
  const U = G.filter(g => !g.k && !g.no && !g.mem && g.r <= 1.6 && g.r > 0); if(!U.length) return;
  const T = _dwDvLabels(C.ents, C.base), P = []; if(!T.length) return; G.forEach(g => { if(!g.no && g.r <= 1.6) g.L.forEach(r => P.push([g, r])); }); if(P.length > 6000) return;
  const c = 3 * u, H = new Map(); P.forEach(q => { const k = Math.floor(q[1].x / c) + "|" + Math.floor(q[1].y / c); let a = H.get(k); if(!a) H.set(k, a = []); a.push(q); });
  const near = (x, y, far) => { let b = null, bd = Infinity; const n = Math.ceil(far / c); for(let i = -n; i <= n; i++) for(let j = -n; j <= n; j++) (H.get((Math.floor(x / c) + i) + "|" + (Math.floor(y / c) + j)) || []).forEach(q => { const d = Math.hypot(q[1].x - x, q[1].y - y); if(d < bd){ bd = d; b = q; } }); return b && bd <= far ? b : null; }, M = new Map(), hit = (q, t, w) => { const p = _dwDvPre(t.s); if(!p) return; let m = M.get(q[0]); if(!m) M.set(q[0], m = new Map()); let s = m.get(p); if(!s) m.set(p, s = new Map()); s.set(q[1], Math.max(w, s.get(q[1]) || 0)); };
  T.forEach(t => { if(t.tip && t.tip.length) t.tip.forEach(p => { const q = near(p[0], p[1], 0.9 * u); if(q) hit(q, t, 1); }); else { const q = near(t.x, t.y, 0.5 * u + 0.35 * t.h * t.s.length + 3 * t.h); if(q) hit(q, t, 0.85); } });
  U.forEach(g => { const m = M.get(g); if(!m) return; const b = [...m].map(([p, s]) => [p, [...s.values()].reduce((a, v) => a + v, 0) / g.L.length]).sort((a, b) => b[1] - a[1])[0]; if(b[1] < 0.6) return; const S = _dwDvShape(g.bn, C.base), q = _dwDvGuess({nm:"", lay:g.lb, txt:[], round:S && S.round, pre:b[0]}); if(q.k && ((dwKind(q.k) || {}).cam || !G.some(h => h !== g && h.k === q.k))){ g.k = q.k; g.sys = q.sys || (dwKind(q.k) || {}).sys; g.sure = 1; } });
}

// ── Labels and numbers ───────────────────────────────────────────────────────
// Every text on the plan that reads like a number, with the points its arrows show: [{s, x, y, h, l, tip:[[x, y]…], id, only}]
function _dwDvLabels(ents, base){
  const out = [], plain = s => typeof dwCadMtextPlain === "function" ? dwCadMtextPlain(s) : String(s), R = [];
  const put = (s, x, y, h, l, id, tip) => { const c = _dwDvCode(s); if(c) out.push({s:c, x, y, h, l, id, tip:tip || null, only:String(s).replace(/\s+/g, " ").trim() === c}); };
  ents.forEach(e => {
    if(e.inv) return;
    if(e.t === "T") put(plain(typeof _dwCPct === "function" ? _dwCPct(e.s) : e.s), e.ax != null ? e.ax : e.x, e.ay != null ? e.ay : e.y, e.h, e.l, String(e.id));
    else if(e.t === "M"){ const b = dwCadTess(e, base).bb; put(plain(e.s), b ? (b[0] + b[2]) / 2 : e.x, b ? (b[1] + b[3]) / 2 : e.y, e.h, e.l, String(e.id)); }
    else if(e.t === "X" && /LEADER/.test(e.et)){
      const m = e.mx || [1, 0, 0, 1, 0, 0], P = (x, y) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]], tip = []; let on = false, first = false, x = 0;
      for(let i = 0; i < e.g.length; i++){ const c = e.g[i], s = String(e.v[i] || "").trim(); if(c === 304 && s.startsWith("LEADER_LINE")){ on = true; first = true; } else if(c === 305) on = false; else if(on && first && c === 10) x = Number(s) || 0; else if(on && first && c === 20){ tip.push(P(x, Number(s) || 0)); first = false; } }
      let s = "", at = null, h = 0; _dwCxDec(e, base.blocks).forEach(q => { if(q.k === "m"){ s += (s ? "\n" : "") + plain(q.e.s); at = at || P(q.e.x, q.e.y); h = q.e.h; } else if(q.k === "i" && q.av){ const v = Object.values(q.av).map(plain).filter(Boolean); s += (s ? "\n" : "") + v.join("\n"); at = P(q.x, q.y); } else if(q.k === "t" && q.s){ s += (s ? "\n" : "") + q.s; at = P(q.x, q.y); } });
      if(at) put(s, at[0], at[1], h || 1, e.l, String(e.id), tip);
    } else if(e.t === "R" && e.v && e.v.length >= 4) R.push(e);
  });
  // an older leader: an arrow drawn apart, with a text at its other end
  R.forEach(e => { const n = e.v.length, x = e.v[n - 2], y = e.v[n - 1]; let b = null, bd = Infinity; out.forEach(t => { if(t.tip && t.tip.length && !t.old) return; const d = Math.hypot(t.x - x, t.y - y) - 0.4 * t.h * t.s.length; if(d < 3 * t.h && d < bd){ b = t; bd = d; } }); if(b){ (b.tip = b.tip || []).push([e.v[0], e.v[1]]); b.old = 1; (b.ld = b.ld || []).push(String(e.id)); } });
  return out;
}
// Gives each device its number: D [{g, r, x, y}] get no, how: "attr" | "label" | "text", lab
function _dwDvNumbers(D, T, u){
  const used = new Set(); D.forEach(d => { const a = d.g.att && d.r.at.find(q => q.id === d.g.att), c = a ? _dwDvCode(a.s) : ""; if(c){ d.no = c; d.how = "attr"; } });
  // an arrow that ends at a device
  const J = []; T.forEach((t, i) => (t.tip || []).forEach(p => D.forEach((d, k) => { const m = Math.max(0.35, Math.min(1.6, d.g.r)) * u * 1.5, q = Math.hypot(d.x - p[0], d.y - p[1]); if(q <= m) J.push([q / m, i, k]); })));
  J.sort((a, b) => a[0] - b[0]).forEach(([q, i, k]) => { const d = D[k], t = T[i]; if(used.has(i)) return; if(d.no){ if(d.no.replace(/\s/g, "") === t.s.replace(/\s/g, "")){ used.add(i); d.lab = t; } return; } d.no = t.s; d.how = "label"; d.lab = t; used.add(i); });
  // the text beside it: of all pairs the nearest first. The letters most devices of its kind have count for it
  for(let n = 0; n < 2; n++){
    const lead = new Map(); D.forEach(d => { if(!d.no) return; let m = lead.get(d.g); if(!m) lead.set(d.g, m = new Map()); const p = _dwDvPre(d.no); m.set(p, (m.get(p) || 0) + 1); });
    const top = g => { const m = lead.get(g); if(!m) return null; const L = [...m].sort((a, b) => b[1] - a[1]), s = L.reduce((q, x) => q + x[1], 0); return L[0][1] >= 0.6 * s ? L[0][0] : null; }, Q = [];
    T.forEach((t, i) => { if(used.has(i) || (t.tip && t.tip.length)) return; const w = 0.35 * t.h * t.s.length, sys = (DW_DV_SYS.find(r => r[1].test(_dwDvWords(t.l))) || [""])[0], bare = /^\d+$/.test(t.s);
      D.forEach((d, k) => { if(d.no) return; const dx = Math.max(0, Math.abs(t.x - d.x) - w), q = Math.hypot(dx, t.y - d.y), m = Math.max(0.5 * u, Math.min(1.5, d.g.r) * u) + 3.2 * t.h; if(q > m) return; const K = (dwKind(d.g.k) || {}).sys, same = t.l === d.r.l || (sys && sys === (K === "fa" ? "fa" : K)), pf = _dwDvPre(t.s), pr = top(d.g), byP = DW_DV_PRE.find(r => r[1].test(pf.toLowerCase())), fits = byP && (byP[0] === d.g.k || (byP[0] === "cam" && (dwKind(d.g.k) || {}).cam));
        if(bare && !same) return; if(!same && !fits && pr !== pf) return; if(pr && pf !== pr && !same) return; Q.push([q / m * (same ? 0.6 : 1) * (pr && pr === pf ? 0.6 : 1) * (fits ? 0.7 : byP ? 2.5 : 1), i, k, fits ? 1 : 0]); }); });
    // CR-05 beside a reader and a button is the reader's
    const own = new Set(Q.filter(q => q[3]).map(q => q[1])); for(let z = Q.length - 1; z >= 0; z--) if(!Q[z][3] && own.has(Q[z][1])) Q.splice(z, 1);
    Q.sort((a, b) => a[0] - b[0]).forEach(([q, i, k]) => { const d = D[k]; if(d.no || used.has(i)) return; d.no = T[i].s; d.how = "text"; d.lab = T[i]; used.add(i); });
  }
}

// ── Directions ───────────────────────────────────────────────────────────────
// a: degrees, against the clock from +x. how: "cone" | "shape" | "wall" | "". A view cone drawn at a camera also gives its angle.
function _dwDvDirs(D, E, u, all){
  const C = D.filter(d => { const K = dwKind(d.g.k); return K && K.cam && K.cam !== "fish"; }), o = E.bg.o || [0, 0], c = 1.2 * u, H = new Map(), key = (x, y) => Math.floor(x / c) + "|" + Math.floor(y / c);
  C.forEach(d => { const k = key(d.x, d.y); let a = H.get(k); if(!a) H.set(k, a = []); a.push(d); });
  const near = (x, y) => { let b = null, bd = Infinity; for(let i = -1; i <= 1; i++) for(let j = -1; j <= 1; j++) (H.get((Math.floor(x / c) + i) + "|" + (Math.floor(y / c) + j)) || []).forEach(d => { const q = Math.hypot(d.x - x, d.y - y); if(q < bd){ bd = q; b = d; } }); return b && bd <= Math.max(0.3, Math.min(1, 1.1 * b.g.r)) * u ? [b, bd] : null; };
  // a shape that starts at the camera and opens away from it: a triangle, a sector, an open V
  const byId = E.bg.cad.byId, own = new Map(all.map(d => [d.r.id.split(">")[0], d])), said = /cctv|\bcam|camera|\bfov\b|view|cover|\bcone|surveil|range|كاميرا|تغطية|مجال/;
  if(C.length) E.bg.layers.forEach(L => { const word = said.test(_dwDvWords(L.n)); L.polys.forEach(g => {
    const p = g.p, n = p.length / 2; if(n < 3 || n > 130 || g.f === 2) return; const t = g.id != null && byId.get(g.id), ty = t ? t.t : ""; if(ty === "X" || ty === "R" || ty === "DM" || ty === "T" || ty === "M" || ty === "O") return; const mine = own.get(String(g.id)); let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity; for(let i = 0; i < p.length; i += 2){ x0 = Math.min(x0, p[i]); x1 = Math.max(x1, p[i]); y0 = Math.min(y0, p[i + 1]); y1 = Math.max(y1, p[i + 1]); }
    const z = Math.max(x1 - x0, y1 - y0) / u; if(z < 0.9 || z > 130) return; let b = null; for(let i = 0; i < n; i++){ const q = near(p[2 * i] + o[0], p[2 * i + 1] + o[1]); if(q && !(mine && q[0].r.id.split(">")[0] !== mine.r.id.split(">")[0]) && (!b || q[1] < b[1])) b = q.concat([p[2 * i] + o[0], p[2 * i + 1] + o[1]]); } if(!b) return;
    const d = b[0], ax = b[2], ay = b[3], F = []; let far = 0; for(let i = 0; i < n; i++){ const x = p[2 * i] + o[0] - ax, y = p[2 * i + 1] + o[1] - ay, r = Math.hypot(x, y); if(r > 0.02 * u){ F.push([Math.atan2(y, x), r]); far = Math.max(far, r); } }
    const V = F.filter(q => q[1] > 0.6 * far); if(V.length < 2 || far < Math.max(0.8 * u, 1.6 * Math.min(d.g.r, 2) * u)) return; const sx = V.reduce((s, q) => s + Math.cos(q[0]), 0), sy = V.reduce((s, q) => s + Math.sin(q[0]), 0), m = Math.atan2(sy, sx); let lo = 0, hi = 0; F.filter(q => q[1] > 0.25 * far).forEach(q => { let t = q[0] - m; while(t > Math.PI) t -= 2 * Math.PI; while(t < -Math.PI) t += 2 * Math.PI; lo = Math.min(lo, t); hi = Math.max(hi, t); });
    // on a layer that is not the cameras' own, only a plain sector counts: a room's corner beside a camera opens away from it too
    if(!word && L.n !== d.r.l && !(b[1] < 0.02 * u && F.every(q => q[1] > 0.95 * far))) return;
    const f = (hi - lo) * 180 / Math.PI; if(f < 10 || f > 200 || Math.hypot(sx, sy) < 0.3 * V.length) return; const a = (m + (hi + lo) / 2) * 180 / Math.PI;
    if(!d.cone || b[1] < d.cone.d - 1e-9 || (Math.abs(b[1] - d.cone.d) < 1e-9 && far > d.cone.far)) d.cone = {a, f, far, d:b[1], id:g.id != null ? String(g.id) : "", own:String(g.id) === d.r.id.split(">")[0]};
  }); });
  const deg = a => dwRound(((a % 360) + 360) % 360, 1), base = d => { const M = d.r.M; return Math.atan2(M[1], M[0]) * 180 / Math.PI; }, mir = d => d.r.M[0] * d.r.M[3] - d.r.M[1] * d.r.M[2] < 0 ? -1 : 1, G = new Map();
  D.forEach(d => { let g = G.get(d.g); if(!g) G.set(d.g, g = []); g.push(d); });
  G.forEach((L, g) => {
    // which way the symbol itself looks: what the ones with a cone agree on, else its own shape
    const O = L.filter(d => d.cone).map(d => deg((d.cone.a - base(d)) * mir(d))), S = _dwDvShape(g.bn, E.bg.cad.base); let own = null;
    if(O.length){ const best = O.map(a => [a, O.filter(b => { const t = Math.abs(((a - b) % 360 + 540) % 360 - 180); return t < 8; }).length]).sort((a, b) => b[1] - a[1])[0]; if(best[1] >= Math.max(1, 0.6 * O.length)) own = best[0]; }
    if(own === null && S) own = S.dir;
    g.own = own;
    L.forEach(d => { const K = dwKind(g.k) || {}; if(d.cone){ d.a = deg(d.cone.a + g.turn); d.ah = "cone"; if(K.cam === "fixed" && d.cone.f >= 8 && d.cone.f <= 170) d.fov = Math.round(d.cone.f); return; }
      if(own !== null){ d.a = deg(base(d) + own * mir(d) + g.turn); d.ah = "shape"; } else { d.a = deg(base(d) + g.turn); d.ah = ""; } });
  });
}
// The wall beside a point: {r, s, side, d: how far its face is, n: the way out of it}
function _dwDvWall(d, x, y, reach){
  if(!(d.walls || []).length || typeof dwArchModel !== "function") return null; let b = null;
  dwArchModel(d).recs.forEach(r => { const vx = x - r.w.a[0], vy = y - r.w.a[1], t = vx * r.dir[0] + vy * r.dir[1], s = vx * r.nrm[0] + vy * r.nrm[1]; if(t < r.ta - 1e-6 || t > r.tb + 1e-6) return; const side = s >= (r.L - r.R) / 2 ? 1 : -1, q = side > 0 ? s - r.L : -r.R - s, a = Math.abs(q); if(a <= reach && (!b || a < b.d)) b = {r, t, side, d:a, n:[r.nrm[0] * side, r.nrm[1] * side]}; });
  return b;
}

// ── The devices as they would be kept ────────────────────────────────────────
function _dwDvMake(E, G){
  const u = dwUpm(E.d) || 1, C = E.bg.cad, D = [], legend = [];
  G.forEach(g => { if(g.k) g.L.forEach(r => D.push({g, r, x:r.x, y:r.y, no:"", how:"", a:0, ah:""})); });
  // where a symbol's own point is not in it, its middle counts
  D.forEach(d => { const S = _dwDvShape(d.g.bn, C.base), M = d.r.M; if(!S || !S.P.length) return; const b = S.bb, w = Math.max(b[2] - b[0], b[3] - b[1]) || 1; if(b[0] <= 0.3 * w && b[2] >= -0.3 * w && b[1] <= 0.3 * w && b[3] >= -0.3 * w) return; const [X, Y] = S.mid; d.x = d.r.x + (M[0] * X + M[2] * Y); d.y = d.r.y + (M[1] * X + M[3] * Y); });
  // a legend: symbols of three kinds or more under each other at one distance, each with words beside it
  const T0 = []; C.ents.forEach(e => { if((e.t === "T" || e.t === "M") && !e.inv && String(e.s || "").replace(/[^\p{L}]/gu, "").length > 3) T0.push(e); });
  const col = D.slice().sort((a, b) => a.x - b.x || b.y - a.y); for(let i = 0; i < col.length;){ let j = i; while(j + 1 < col.length && Math.abs(col[j + 1].x - col[i].x) < 0.25 * u) j++; const L = col.slice(i, j + 1).sort((a, b) => b.y - a.y); i = j + 1; if(L.length < 3 || new Set(L.map(d => d.g)).size < 3) continue;
    let run = [L[0]]; const end = () => { if(run.length >= 3 && new Set(run.map(d => d.g)).size >= Math.max(3, run.length - 1) && run.every(d => T0.some(t => { const dx = (t.ax != null ? t.ax : t.x) - d.x; return dx > 0 && dx < 40 * t.h && Math.abs((t.ay != null ? t.ay : t.y) - d.y) < 2.5 * t.h; }))) legend.push(...run); run = []; };
    for(let k = 1; k < L.length; k++){ const g0 = L[k - 1].y - L[k].y, g1 = run.length > 1 ? run[run.length - 2].y - run[run.length - 1].y : g0; if(Math.abs(g0 - g1) < 0.12 * g1 + 0.02 * u) run.push(L[k]); else { end(); run = [L[k]]; } } end(); }
  const Lg = new Set(legend), Q = D.filter(d => !Lg.has(d)), T = _dwDvLabels(C.ents, C.base);
  _dwDvNumbers(Q, T, u); _dwDvDirs(Q, E, u, D);
  // on the wall: what hangs on one turns its face away from it; readers and buttons stand on its face, a lock over its door
  const m = (E.d.walls || []).length && typeof dwArchModel === "function" ? dwArchModel(E.d) : null;
  Q.forEach(d => { const k = d.g.k, K = dwKind(k) || {};
    if(k === "acs_lock" || k === "acs_dc"){ let b = null, bd = 1.3 * u; if(m) m.O.forEach(q => { if(q.o.k === "win") return; const p = _dwaPt(q.r, (q.s0 + q.s1) / 2, (q.r.L - q.r.R) / 2), z = Math.hypot(p[0] - d.x, p[1] - d.y); if(z < bd){ bd = z; b = {q, p}; } }); if(b){ d.x = b.p[0]; d.y = b.p[1]; d.a = dwRound((Math.atan2(b.q.r.dir[1], b.q.r.dir[0]) * 180 / Math.PI + 360) % 360, 1); d.ah = "door"; d.door = b.q.o.id; } return; }
    if(K.cam || (typeof DW3_WALL !== "undefined" && DW3_WALL[k] == null)){ if(K.cam && !d.ah){ const w = _dwDvWall(E.d, d.x, d.y, 0.8 * u); if(w){ const n = Math.atan2(w.n[1], w.n[0]) * 180 / Math.PI, q = d.a % 90, sk = q > 3 && q < 87 ? [d.a, d.a + 180].find(a => Math.cos((a - n) * Math.PI / 180) > 0.25) : null; d.a = dwRound(((sk == null ? n : sk) + 360) % 360, 1); d.ah = "wall"; } } return; }      // a plain square says its line by its turn, and the wall which end
    const w = _dwDvWall(E.d, d.x, d.y, 0.45 * u); if(!w) return; d.a = dwRound((Math.atan2(w.n[1], w.n[0]) * 180 / Math.PI + 360) % 360, 1); d.ah = "wall"; const p = _dwaPt(w.r, w.t, w.side > 0 ? w.r.L : -w.r.R); d.x = p[0]; d.y = p[1];
  });
  // already there: read before, or placed by hand
  const I = (E.d.items || []); Q.forEach(d => { d.x = dwRound(d.x, 4); d.y = dwRound(d.y, 4); if(I.some(it => it.k === d.g.k && Math.hypot(it.x - d.x, it.y - d.y) < 0.05 * u)) d.had = 1; });
  const seen = new Map(), all = Q.filter(d => !d.had); I.forEach(it => { if(it.tag) seen.set(String(it.tag).toUpperCase(), 1); }); all.forEach(d => { if(d.no) seen.set(d.no.toUpperCase(), (seen.get(d.no.toUpperCase()) || 0) + 1); }); all.forEach(d => { d.twin = d.no && seen.get(d.no.toUpperCase()) > 1 ? 1 : 0; });
  return {D:all, had:Q.length - all.length, legend:legend.length, u};
}

// ════════════════════════════════════════════════════════════════════════════
//  ON SCREEN
// ════════════════════════════════════════════════════════════════════════════
// E.dv = {G: the kinds of block, R: what _dwDvMake found, L: the devices as items, ck: the one looked at, hist}
const DW_DV_MEM = "girek-dw-blocks", DW_DV_SEEN = "girek-dw-asked";
const _dwDvStore = (k, v) => { try{ if(v === undefined) return JSON.parse(localStorage.getItem(k) || "null"); localStorage.setItem(k, JSON.stringify(v)); }catch(e){} return null; };
function dwDvCan(E){ return !!(E && E.canEdit && E.bg && E.bg.kind === "dxf"); }
window.dwDvOpen = function(area){
  const E = _dwE; if(!dwDvCan(E)) return toast(E && E.bgErr ? "The plan is not loaded" : "This needs a DWG or DXF plan under the drawing");
  const u = dwUpm(E.d); if(!(u > 0)){ dwEdHint(`<span>The devices need the plan's scale first: tap two points a known distance apart.</span><button type="button" onclick="dwSetMode('cal')">Calibrate</button>`, 7000); return; }
  if(!E.bg.cad){ dwSheet(`${dwSheetHead("Devices from the plan")}<div class="dw-body"><p class="dw-p">This plan came in as outlines, so its cameras and readers are only lines. Import the file again and choose <b>Objects you can edit</b> for this floor: then each device can become one of Girêk's.</p></div><div class="dw-ft"><button class="btn btn-secondary" onclick="dwSheetClose()">Cancel</button><button class="btn btn-primary" onclick="dwSheetClose();dwPickPlan(dwPlanChosen)">Import it again</button></div>`); return; }
  if(E.tb === "cad") dwCadSwitch();
  if(area === undefined && typeof dwShOfBg === "function"){ const L = dwShOfBg(E.bg); if(L.length > 1) return _dwWlWhich(E, L, u, true); }
  dwBusy("Devices from the plan", "Looking at the blocks of the plan\u2026");
  setTimeout(() => { if(_dwE !== E || !dwDvCan(E)) return dwSheetClose(); let G = []; try{ G = _dwDvKinds(E, _dwDvStore(DW_DV_MEM), area || null); }catch(e){ console.warn("devices", e); }
    if(!G.length){ dwSheetClose(); return toast(area ? "No blocks are left on this drawing" : Object.keys(E.bg.cad.base.blocks || {}).length ? "No blocks are left on this plan" : "This plan holds lines only, no AutoCAD symbols. Import the file again with Objects you can edit."); } E.dv = {G, R:null, L:[], ck:null, hist:[], all:false}; dwDvList(); }, 40);
};
// The list of the kinds: what each one is.
let _dwDvOpts = "";
function _dwDvSel(k){
  if(!_dwDvOpts) _dwDvOpts = DW_SYS_ORDER.map(s => { const L = Object.keys(DW_KINDS).filter(q => DW_KINDS[q].sys === s && !DW_KINDS[q].custom); return L.length ? `<optgroup label="${escapeHtml(DW_SYS[s].lb)}">${L.map(q => `<option value="${q}">${escapeHtml(DW_KINDS[q].lb)}</option>`).join("")}</optgroup>` : ""; }).join("");
  return `<option value="">Not a device</option>` + (k ? _dwDvOpts.replace(`value="${k}"`, `value="${k}" selected`) : _dwDvOpts);
}
function dwDvList(){
  const E = _dwE, X = E && E.dv; if(!X) return; const n = X.G.reduce((s, g) => s + (g.k ? g.L.length : 0), 0), on = X.G.filter(g => g.rk < 2 || g.k), off = X.G.filter(g => g.rk === 2 && !g.k);
  const row = g => { const i = X.G.indexOf(g), q = g.k && g.sure < 2 && !g.mem; return `<div class="sh-row"><canvas class="sh-th dv-th" data-i="${i}" width="1" height="1" aria-hidden="true"></canvas><div class="sh-m"><b>${escapeHtml(g.nm)}</b><span>\u00D7${g.L.length} \u00B7 ${escapeHtml(g.lb)}</span><div class="sh-s"><select class="${q || (!g.k && g.rk === 1) ? "ask" : ""}" aria-label="What ${escapeHtml(g.nm)} is" onchange="dwDvIs(${i},this.value)">${_dwDvSel(g.k)}</select></div>${g.mem ? `<em class="ok">As you chose before</em>` : q ? `<em>A guess: check it</em>` : !g.k && g.rk === 1 ? `<em>Not recognised: choose what it is, or leave it</em>` : ""}</div></div>`; };
  dwSheet(`${dwSheetHead("Devices from the plan", dwTitleOf(E.d))}<div class="dw-body" id="dvBody">
    <p class="dw-p">Each symbol of the AutoCAD plan once. What you choose for it counts for all of its places, and is remembered for the next floor.</p>
    ${on.length ? `<div class="sh-fl">${on.map(row).join("")}</div>` : `<div class="dw-note">No symbol on this plan reads like a camera or another device. Look through the other blocks below.</div>`}
    ${off.length ? `<details class="sh-more" ${X.all || !on.length ? "open" : ""} ontoggle="_dwE&&_dwE.dv&&(_dwE.dv.all=this.open,_dwDvThumbs())"><summary>Other blocks: ${off.length} (doors, furniture \u2026)</summary><div class="sh-fl">${off.map(row).join("")}</div></details>` : ""}
  </div><div class="bg-verdict r${n ? 0 : 1}" id="dvSum">${_dwDvSum(X)}</div>
  <div class="dw-ft"><button class="btn btn-secondary" onclick="dwDvEnd()">Cancel</button><button class="btn btn-primary" id="dvGo" ${n ? "" : "disabled"} onclick="dwDvNext()">See them on the plan</button></div>`, {sticky:true, wide:true});
  const x = document.querySelector("#dwSheet .dw-x"); if(x) x.setAttribute("onclick", "dwDvEnd()");
  _dwDvThumbs();
}
function _dwDvSum(X){ const S = {}; let n = 0; X.G.forEach(g => { if(!g.k) return; const s = (dwKind(g.k) || {}).sys; S[s] = (S[s] || 0) + g.L.length; n += g.L.length; }); return n ? `${n} device${n === 1 ? "" : "s"}: ${DW_SYS_ORDER.filter(s => S[s]).map(s => `${escapeHtml(DW_SYS[s].lb)} ${S[s]}`).join(", ")}` : "Choose what at least one symbol is."; }
window.dwDvIs = function(i, k){ const X = _dwE && _dwE.dv, g = X && X.G[i]; if(!g) return; g.k = DW_KINDS[k] ? k : ""; g.sure = 3; g.own1 = 1; const s = document.getElementById("dvSum"), b = document.getElementById("dvGo"), any = X.G.some(q => q.k); if(s){ s.textContent = _dwDvSum(X); s.className = "bg-verdict r" + (any ? 0 : 1); } if(b) b.disabled = !any; };
function _dwDvThumbs(){
  const E = _dwE, X = E && E.dv; if(!X) return; const dpr = Math.min(3, window.devicePixelRatio || 1);
  document.querySelectorAll(".dv-th").forEach(cv => { const w = cv.clientWidth, h = cv.clientHeight; if(!w || cv._ok) return; cv._ok = 1; const g = X.G[+cv.dataset.i], S = _dwDvShape(g.bn, E.bg.cad.base); if(!S) return; cv.width = w * dpr; cv.height = h * dpr; const c = cv.getContext("2d"), b = S.bb, W = Math.max(b[2] - b[0], 1e-9), H = Math.max(b[3] - b[1], 1e-9), k = Math.min((w - 14) / W, (h - 14) / H), x0 = w / 2 - k * (b[0] + b[2]) / 2, y0 = h / 2 + k * (b[1] + b[3]) / 2;
    c.setTransform(dpr, 0, 0, dpr, 0, 0); c.strokeStyle = c.fillStyle = getComputedStyle(cv).color; c.lineWidth = 1.2; S.P.forEach(q => { c.beginPath(); for(let i = 0; i < q.p.length; i += 2) c[i ? "lineTo" : "moveTo"](x0 + k * q.p[i], y0 - k * q.p[i + 1]); if(q.z) c.closePath(); c.stroke(); });
    S.X.slice(0, 6).forEach(t => { const z = Math.min(t.h * k * 1.3, 22); if(z < 4) return; c.font = `${z}px Inter, sans-serif`; c.textAlign = t.al === "c" ? "center" : t.al === "r" ? "right" : "left"; c.textBaseline = t.va === "m" ? "middle" : t.va === "t" ? "top" : "alphabetic"; c.fillText(t.s, x0 + k * t.x, y0 - k * t.y); }); });
}
window.dwDvEnd = function(){ const E = _dwE; dwSheetClose(); if(!E) return; const was = E.mode === "dvrev"; E.dv = null; if(was) dwSetMode("select"); };
// The devices, as they will be drawn, over the plan.
window.dwDvNext = function(){
  const E = _dwE, X = E && E.dv; if(!X) return; dwBusy("Devices from the plan", "Reading numbers and directions\u2026");
  setTimeout(() => { if(_dwE !== E || E.dv !== X) return; try{ X.R = _dwDvMake(E, X.G); const L = typeof dwShOfBg === "function" ? dwShOfBg(E.bg) : []; X.sz = {sym:E.d.sym, txt:E.d.txt, items:E.d.items}; if(L.length > 1 && dwSymFor(X.sz, dwShShare(L, E.bg.ext))) X.szd = 1; }catch(e){ console.warn("devices", e); dwSheetClose(); return toast("The devices could not be read from this plan"); }
    dwSheetClose(); X.L = []; X.out = new Set(); X.ck = null; X.hist = []; if(!X.R.D.length){ const h = X.R.had; dwDvEnd(); return toast(h ? "These devices are on the drawing already" : "None of these symbols stands on the plan"); }
    _dwDvItems(E); if(E.tb !== "elv") E.tb = E.view.tb = "elv"; E.sel = null; if(!E.view.bg){ E.view.bg = true; dwEdRenderBg(); } dwSetMode("dvrev"); _dwDvFit(E); dwDvShow(); }, 40);
};
const _dwDvIn = q => !q.no1;
// What was found as items of the drawing: place, direction, number, height.
function _dwDvItems(E){
  const X = E.dv, d = E.d, u = X.R.u, D = X.R.D, N = new Map(); X.L = [];
  const next = k => { const pre = dwTagPrefix(k, d); let n = N.get(pre); if(n === undefined){ n = 0; (d.items || []).concat(D.map(q => ({tag:q.no}))).forEach(it => { const t = String(it.tag || ""); if(t.indexOf(pre) === 0){ const v = parseInt(t.slice(pre.length), 10); if(v > n) n = v; } }); } N.set(pre, ++n); return pre + String(n).padStart(3, "0"); };
  D.forEach((q, i) => { const k = q.g.k, K = dwKind(k), it = {id:"v" + i, k, x:q.x, y:q.y, a:Number(q.a) || 0, tag:q.no || "", p:dwDefaultProps(k)}; if(q.fov && K.cam === "fixed") it.p.fov = q.fov; q.it = it; });
  D.forEach(q => { if(!q.it.tag){ q.it.tag = next(q.g.k); q.auto = 1; } });
  // a camera on a pole takes its place and height; one on a wall hangs under the top of it
  const P = D.filter(q => dwKind(q.g.k).pole).map(q => q.it).concat((d.items || []).filter(it => (dwKind(it.k) || {}).pole));
  D.forEach(q => { const K = dwKind(q.g.k), it = q.it; if(!K.cam) return; let b = null, bd = Math.max(0.9 * u, Math.min(1.5 * u, dwSymR(d) * 1.2)); P.forEach(p => { const z = Math.hypot(p.x - it.x, p.y - it.y); if(z < bd){ bd = z; b = p; } }); if(b){ it.p.pole = b.id; it.x = b.x; it.y = b.y; it.p.h = Number((b.p || {}).ph) || 3.3; } else if(typeof dwCamHNew === "function") dwCamHNew(it, d); });
  X.L = D;
}
function _dwDvFit(E){ let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity; E.dv.L.forEach(q => { x0 = Math.min(x0, q.it.x); x1 = Math.max(x1, q.it.x); y0 = Math.min(y0, q.it.y); y1 = Math.max(y1, q.it.y); }); const m = 3 * E.dv.R.u; _dwWlTo((x0 + x1) / 2, (y0 + y1) / 2, x1 - x0 + 2 * m, y1 - y0 + 2 * m); }
function dwDvPaint(g){
  const E = _dwE, X = E.dv; if(!X || !X.L.length){ g.innerHTML = ""; return; } if(X.svg && X.svgK === E.s && g._wl === X.svg) return;
  const o = dwOrigin(E.d), Db = Object.assign({}, E.d, X.szd ? {sym:X.sz.sym, txt:X.sz.txt} : {}, {items:(E.d.items || []).concat(X.L.filter(_dwDvIn).map(q => q.it))}), out = [], px = 1 / E.s;
  const TX = [], TP = [];                               // the numbers, placed so that none lies on another (79)
  dwHoldScale([Db], () => { X.L.forEach(q => { const col = q.no1 ? "#8D99A6" : undefined; out.push(`<g${q.no1 ? ' opacity=".55"' : ""}>${dwItemPrims(q.it, Db, {color:col, label:!q.no1}).map(P => { if(!P.lb) return _dwPrimSVG(P, o, 2.6); const L = P.lb; TP.push(P); TX.push({p:q === X.ck ? 0.5 : 1, x:P.x - o[0], y:P.y - o[1], h:P.h, r:P.r || 0, al:P.al, va:P.va, em:dwTextEm(P.s, true), cx:L.x - o[0], cy:L.y - o[1], R:L.R}); return ""; }).join("")}</g>`); }); });
  dwLbPlace(TX, E.s).forEach((r, i) => { if(r) out.push(_dwTextSVG(TP[i].s, r.x, r.y, r.h, TX[i].r, r.al, r.va, TP[i].co, true, true)); });
  // which way each camera looks
  let s = ""; X.L.forEach(q => { const K = dwKind(q.g.k); if(q.no1 || !K.cam || K.cam === "fish") return; const c = dwEdItemPos(q.it), a = q.it.a * Math.PI / 180, r = dwSymR(Db) * 1.1, L = r + 30 * px, X0 = c[0] - o[0], Y0 = c[1] - o[1], x = X0 + L * Math.cos(a), y = Y0 + L * Math.sin(a), h = 8 * px; s += `M${_dwN(X0 + r * Math.cos(a))} ${_dwN(Y0 + r * Math.sin(a))}L${_dwN(x)} ${_dwN(y)}M${_dwN(x - h * Math.cos(a - 0.5))} ${_dwN(y - h * Math.sin(a - 0.5))}L${_dwN(x)} ${_dwN(y)}L${_dwN(x - h * Math.cos(a + 0.5))} ${_dwN(y - h * Math.sin(a + 0.5))}`; });
  if(s) out.push(`<path d="${s}" fill="none" stroke="#E65100" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>`);
  if(X.ck){ const c = dwEdItemPos(X.ck.it); out.push(`<circle cx="${_dwN(c[0] - o[0])}" cy="${_dwN(c[1] - o[1])}" r="${_dwN(Math.max(24 * px, dwSymR(Db) * 1.7))}" fill="none" stroke="#C62828" stroke-width="3" vector-effect="non-scaling-stroke"/>`); }
  X.svg = out.join(""); X.svgK = E.s; g.innerHTML = X.svg; g._wl = X.svg;
}
function dwDvShow(){ const E = _dwE; if(!E || !E.dv) return; E.dv.svg = ""; dwEdRenderTmp(); dwEdPanel(); dwEdModeHint(); }
// what deserves a look: a number that comes twice, none where its kind has them, a camera without a direction
function _dwDvChecks(X){
  const G = new Map(); X.L.forEach(q => { const a = G.get(q.g) || [0, 0]; a[0]++; if(q.no) a[1]++; G.set(q.g, a); }); const L = [];
  X.L.forEach(q => { if(q.no1 || q.seen) return; const K = dwKind(q.g.k), a = G.get(q.g); if(q.twin) L.push([q, `Another device has the number ${q.it.tag} too`]); else if(!q.no && a[1] >= 0.5 * a[0]) L.push([q, `No number was found for it, so Gir\u00EAk gave it ${q.it.tag}`]); else if(K.cam && K.cam !== "fish" && !q.ah) L.push([q, "The plan does not show which way it looks"]); });
  return L;
}
function dwDvPanelHTML(){
  const E = _dwE, X = E.dv; if(!X || !X.R) return ""; const L = X.L.filter(_dwDvIn), btn = (lb, fn, cls, dis) => `<button type="button" class="btn ${cls}" ${dis ? "disabled" : ""} onclick="${fn}">${lb}</button>`, foot = (a, b) => `<div class="wl-ft">${a}${b}</div>`, C = _dwDvChecks(X);
  if(X.ck){
    const q = X.ck, K = dwKind(q.g.k), why = (C.find(c => c[0] === q) || [])[1] || "";
    return `<div class="dw-ph"><b>${escapeHtml(K.lb)}<span class="wl-sub">${escapeHtml(q.g.nm)}</span></b><button type="button" class="dw-x sm" aria-label="Back to all devices" onclick="dwDvCk(-1)">\u2715</button></div><div class="dw-pb">${why ? `<div class="dw-note">${escapeHtml(why)}.</div>` : ""}
      <div class="dw-grid2">${_dwFld("Number", `<input value="${escapeHtml(q.it.tag)}" maxlength="40" onchange="dwDvNo(this.value)">`)}${_dwFld("Direction", `<div class="dv-turn"><button type="button" aria-label="Turn left" onclick="dwDvTurn(15)">\u21BA 15\u00B0</button><button type="button" aria-label="Turn right" onclick="dwDvTurn(-15)">\u21BB 15\u00B0</button></div>`)}</div>
      <div class="wl-two">${btn(q.no1 ? "Take it back" : "Leave it out", "dwDvDrop()", "btn-secondary")}${btn(C.length ? "Right, next \u203A" : "Done", C.length ? "dwDvCk('next')" : "dwDvCk(-1)", "btn-primary")}</div></div>`;
  }
  const S = new Map(); X.L.forEach(q => { const s = S.get(q.g.k) || [0, 0, 0]; s[0]++; if(!q.no1) s[1]++; if(q.ah !== "cone") s[2]++; S.set(q.g.k, s); });
  const Ks = [...S].sort((a, b) => DW_SYS_ORDER.indexOf(dwKind(a[0]).sys) - DW_SYS_ORDER.indexOf(dwKind(b[0]).sys) || b[1][0] - a[1][0]), num = L.filter(q => q.no).length, au = L.filter(q => q.auto), un = X.G.filter(g => !g.k && g.rk === 1), tn = Ks.filter(k => { const K = dwKind(k[0]); return K.cam && K.cam !== "fish" && k[1][2]; });
  const notes = [`${num} of ${L.length} have their number from the plan${au.length ? `. ${au.length} had none, so Gir\u00EAk numbered them (${escapeHtml(au[0].it.tag)}${au.length > 1 ? " \u2026" : ""})` : ""}.`, un.length ? `Not recognised and left as they are: ${un.slice(0, 6).map(g => `${escapeHtml(g.nm)} \u00D7${g.L.length}`).join(", ")}${un.length > 6 ? ` and ${un.length - 6} more` : ""}.` : "", X.R.had ? `${X.R.had} ${X.R.had === 1 ? "is" : "are"} on the drawing already and will not be added again.` : "", X.R.legend ? `${X.R.legend} symbols of a legend were left out.` : ""].filter(Boolean);
  return `<div class="dw-ph"><b>${L.length} device${L.length === 1 ? "" : "s"}</b>${C.length ? `<button type="button" class="wl-ck" onclick="dwDvCk('next')">Check ${C.length}</button>` : ""}<button type="button" class="dw-x sm" aria-label="Cancel" onclick="dwDvEnd()">\u2715</button></div>
    <div class="dw-pb"><div class="dw-chx">${Ks.map(([k, s]) => `<button type="button" class="${s[1] ? "on" : ""}" aria-pressed="${!!s[1]}" onclick="dwDvKind('${k}')"><i style="background:${DW_SYS[dwKind(k).sys].c}"></i>${escapeHtml(dwKind(k).lb)} ${s[1]}</button>`).join("")}</div>
    ${tn.length ? `<div class="dw-sh">All look the wrong way?</div><div class="dw-chx">${tn.map(([k]) => `<button type="button" onclick="dwDvAll('${k}')">\u21BB 90\u00B0 ${escapeHtml(dwKind(k).lb)}</button>`).join("")}</div>` : ""}
    <div class="dw-note">${notes.join("<br>")}</div></div>` + foot(btn("Back", "dwDvBackToList()", "btn-secondary"), btn(L.length ? `Keep ${L.length} device${L.length === 1 ? "" : "s"}` : "Nothing to keep", "dwDvKeep()", "btn-primary", !L.length));
}
function dwDvHint(){ const X = _dwE.dv; dwEdHint(!X || X.ck ? "" : `<span>Check them over the plan. Tap a device to turn it, renumber it or leave it out.</span>`); }
window.dwDvBackToList = function(){ const E = _dwE; if(!E || !E.dv) return; const X = E.dv; dwSetMode("select"); E.dv = X; X.R = null; X.L = []; dwDvList(); };
const _dwDvPast = () => { const X = _dwE.dv; X.hist.push(X.L.map(q => [q.no1 || 0, q.it.a, q.it.tag, q.seen || 0])); if(X.hist.length > 60) X.hist.shift(); };
window.dwDvUndo = function(){ const X = _dwE.dv, h = X && X.hist.pop(); if(!h) return toast("Nothing to undo"); h.forEach((v, i) => { const q = X.L[i]; q.no1 = v[0]; q.it.a = v[1]; q.it.tag = v[2]; q.seen = v[3]; }); X.ck = null; _dwDvTwin(X); dwDvShow(); };
function _dwDvTwin(X){ const M = new Map(); (_dwE.d.items || []).forEach(it => { if(it.tag) M.set(String(it.tag).toUpperCase(), 1); }); X.L.forEach(q => { if(!q.no1) M.set(q.it.tag.toUpperCase(), (M.get(q.it.tag.toUpperCase()) || 0) + 1); }); X.L.forEach(q => { q.twin = M.get(q.it.tag.toUpperCase()) > 1 ? 1 : 0; }); }
window.dwDvKind = function(k){ const X = _dwE.dv; _dwDvPast(); const L = X.L.filter(q => q.g.k === k), on = L.some(q => !q.no1); L.forEach(q => { q.no1 = on ? 1 : 0; }); _dwDvTwin(X); dwDvShow(); };
window.dwDvAll = function(k){ const X = _dwE.dv; _dwDvPast(); X.L.forEach(q => { if(q.g.k !== k || q.ah === "cone") return; q.it.a = dwRound((q.it.a + 270) % 360, 1); }); X.G.forEach(g => { if(g.k === k) g.turn = ((g.turn || 0) + 270) % 360; }); dwDvShow(); };
window.dwDvCk = function(i){ const E = _dwE, X = E.dv; if(i === -1){ X.ck = null; return dwDvShow(); } if(X.ck) X.ck.seen = 1; const C = _dwDvChecks(X); X.ck = C.length ? C[0][0] : null; if(X.ck){ const r = Math.max(6 * X.R.u, dwSymR(E.d) * 8); _dwWlTo(X.ck.it.x, X.ck.it.y, r, r); } dwDvShow(); };
window.dwDvNo = function(v){ const X = _dwE.dv, q = X && X.ck; v = String(v || "").trim(); if(!q || !v) return dwEdPanel(); _dwDvPast(); q.it.tag = v; q.seen = 1; q.no = v; q.auto = 0; _dwDvTwin(X); if(q.twin){ q.seen = 0; toast(`${v} is used by another device too`); } dwDvShow(); };
window.dwDvTurn = function(a){ const X = _dwE.dv, q = X && X.ck; if(!q) return; _dwDvPast(); q.it.a = dwRound((q.it.a + a + 360) % 360, 1); if(!q.ah) q.ah = "hand"; dwDvShow(); };
window.dwDvDrop = function(){ const X = _dwE.dv, q = X && X.ck; if(!q) return; _dwDvPast(); q.no1 = q.no1 ? 0 : 1; _dwDvTwin(X); X.ck = null; dwDvShow(); };
function dwDvTap(g){
  const E = _dwE, X = E.dv; if(!X) return; const w = g.w, r = Math.max((g.mouse ? 14 : 24) / E.s, dwSymR(E.d)); let b = null, bd = r;
  X.L.forEach(q => { const c = dwEdItemPos(q.it), z = Math.hypot(c[0] - w[0], c[1] - w[1]); if(z < bd){ bd = z; b = q; } }); X.ck = b; dwDvShow();
}
window.dwDvKeep = async function(){
  const E = _dwE, X = E && E.dv; if(!X || !X.L.length) return; const L = X.L.filter(_dwDvIn); if(!L.length) return;
  const id = new Map(L.map(q => [q.it.id, dwId("i")])), items = L.map(q => { const it = dwClone(q.it); it.id = id.get(it.id); if(it.p.pole && id.has(it.p.pole)) it.p.pole = id.get(it.p.pole); else if(it.p.pole && !(E.d.items || []).some(x => x.id === it.p.pole)) delete it.p.pole; return it; });
  // the symbols that became devices, the view cones of the cameras and the labels that only said the number are no longer drawn from the plan
  const hd = new Set((E.d.cad && E.d.cad.hd) || []); L.forEach(q => { hd.add(q.r.id); if(q.cone && q.cone.id && !q.cone.own) hd.add(q.cone.id); if(q.lab && q.lab.only && q.lab.s === q.it.tag){ hd.add(q.lab.id); (q.lab.ld || []).forEach(z => hd.add(z)); } });
  const size = dwDocBytes(E.d) + dwDocBytes({items}) + 14 * hd.size; if(size > 960000) return uiChoose(`These ${items.length} devices are more than one drawing can hold (${Math.round(size / 1024)} KB of 976). Leave out the kinds that are not needed on this sheet.`, [{v:"ok", label:"OK", primary:true}], {title:"Too much for one drawing"});
  const M = _dwDvStore(DW_DV_MEM) || {}; X.G.forEach(g => { if(g.k || g.own1) M[g.key] = g.turn ? {k:g.k, t:g.turn} : {k:g.k}; }); const ks = Object.keys(M); ks.slice(0, Math.max(0, ks.length - 600)).forEach(k => { delete M[k]; }); _dwDvStore(DW_DV_MEM, M);
  dwEdBegin(); if(X.szd){ E.d.sym = X.sz.sym; E.d.txt = X.sz.txt; E.d.symS = X.sz.symS; } E.d.items = (E.d.items || []).concat(items); const c = dwCadOf(E.d); c.hd = [...hd]; delete c.hv; dwCadTouch(c);
  items.forEach(it => { if((dwKind(it.k) || {}).door && typeof dwDoorSetLinkNear === "function") dwDoorSetLinkNear(it, E.d); });
  E.dv = null; E.sel = null; dwSetMode("select"); dwEdChanged(); dwEdApplyView(); E.dvHint = 1;
  dwEdHint(`<span>${items.length} device${items.length === 1 ? "" : "s"} added. The symbols of the plan they came from are hidden.</span>${(E.d.walls || []).length ? `<button type="button" class="pri" onclick="dw3dOpen()">See them in 3D</button>` : ""}${_dwDvNextBtn(E)}<button type="button" onclick="dwUndo();dwEdModeHint()">Undo</button>`, 20000);
};
// On to the next floor of a building that came out of one file
function _dwDvNextBtn(E){ const b = E.d.bld; if(!b || typeof dwBldRaw !== "function") return ""; const n = dwBldRaw(b.id).filter(x => x.id !== E.id && x.bg && x.bg.nw && !(x.items || []).length).sort((p, q) => Math.abs(p.bld.i - b.i) - Math.abs(q.bld.i - b.i) || q.bld.i - p.bld.i)[0]; return n ? `<button type="button" onclick="dwBldGo(${jsArg(n.id)})">Next: ${escapeHtml(dwBldLb(n))}</button>` : ""; }
// The symbols of the plan that became devices, shown again beside them or hidden.
window.dwDvShown = function(on){ const E = _dwE; if(!E || !E.canEdit || !E.d.cad) return; dwEdBegin(); const c = dwCadOf(E.d); if(on) c.hv = 1; else delete c.hv; dwCadTouch(c); dwEdChanged(); };

// ── after an import: the walls and the devices are offered once ──────────────
function _dwDvAny(E){ if(!E.bg || !E.bg.cad || (E.d.cad && (E.d.cad.hd || []).length)) return 0; try{ return _dwDvKinds(E, _dwDvStore(DW_DV_MEM)).reduce((s, g) => s + (g.k && (g.sure > 1) ? g.L.length : 0), 0); }catch(e){ return 0; } }
function dwDvLoaded(){
  const E = _dwE; if(!E || !E.d.bg || !dwDvCan(E)) return; const f = E.d.bg.fid, seen = _dwDvStore(DW_DV_SEEN) || [], fresh = E.wlAsk === f, nw = E.d.bg.nw && !seen.includes(f); if(!fresh && !nw) return; E.wlAsk = "";
  const u = dwUpm(E.d); if(!(u > 0)) return; const w = !(E.d.walls || []).length && dwWlGuess(E.bg, u, true).walls.size > 0, v = _dwDvAny(E); if(!w && !v) return;
  const no = `<button type="button" onclick="dwDvLater()">Not now</button>`, sh = typeof dwShOfBg === "function" ? dwShOfBg(E.bg).length : 0;
  if(sh > 1) return dwEdHint(`<span>This plan holds ${sh} drawings side by side. Import the file as a building to have each floor over the other, or take the walls and devices of one drawing at a time.</span><button type="button" class="pri" onclick="dwPickPlan(dwPlanChosen)">Import as a building</button>${w ? `<button type="button" onclick="dwWlOpen()">Walls</button>` : ""}${v ? `<button type="button" onclick="dwDvOpen()">Devices</button>` : ""}${no}`);
  if(w) dwEdHint(`<span>Gir\u00EAk can turn this plan's walls${v ? `, then its ${v} cameras and devices,` : ""} into its own, seen in 3D. You check them first.</span><button type="button" class="pri" onclick="dwWlOpen()">${v ? "Walls" : "Show me"}</button>${v ? `<button type="button" onclick="dwDvOpen()">Devices</button>` : ""}${no}`);
  else dwEdHint(`<span>${v} cameras and devices of this plan can become Gir\u00EAk's own, with their numbers, seen in 3D.</span><button type="button" class="pri" onclick="dwDvOpen()">Show me</button>${no}`);
}
window.dwDvLater = function(){ const E = _dwE; if(E && E.d.bg){ const L = (_dwDvStore(DW_DV_SEEN) || []).filter(x => x !== E.d.bg.fid); L.push(E.d.bg.fid); _dwDvStore(DW_DV_SEEN, L.slice(-200)); } dwEdModeHint(); };
Object.assign(window, {dwDvCan, dwDvPaint, dwDvPanelHTML, dwDvHint, dwDvTap, dwDvLoaded, dwDvList});
