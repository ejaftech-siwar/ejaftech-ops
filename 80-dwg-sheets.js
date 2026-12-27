// ═══════════════════════════════════════════════════════════════════════════
// 80 · DRAWINGS — A BUILDING OUT OF ONE AUTOCAD FILE (v350)
// Many files hold every floor side by side: frames with a sheet for each floor,
// and the same floors again for each system. Until v349 such a file came in as
// one plan of all of them. Here its drawings are found, each gets its floor
// from its title, and the import makes a building with one drawing per floor.
//   dwShFind      the drawings of a file: sheets with a border, else what hangs
//                 together (sc: what the first look of 77 leaves)
//   dwShName      a title in English, Arabic or Kurdish: which floor, which system
//   dwShAlign     how far one floor has to move to lie over another
//   dwSh… on screen: the question "one plan or a building", the list of floors
// ═══════════════════════════════════════════════════════════════════════════

// Does a text name a drawing? (runs in the worker of 77 too)
function _dwShWord(s){
  return /basement|cellar|ground|floor|level|roof|terrace|mezz|outside|external|outdoor|site|surround|landscap|typical|\bplan\b|layout|legend|detail|section|elevation|schedule|diagram|riser|\b(GF|FF|SF|RF|LG|UG|[BL]-?\d{1,2}|\d{1,2}(ST|ND|RD|TH|F))\b/i.test(s) ||
    /سرداب|قبو|بدروم|تسوية|طابق|الطابق|دور|الدور|أرضي|ارضي|سطح|روف|ميزانين|خارجي|موقع|محيط|ساحة|حديقة|مخطط|تفاصيل|مقطع|واجهة|جدول|نهۆم|قات|ژێرزەمین|سەربان|دەرەوە/.test(s) || /\\U\+06/.test(s);
}

// ── What a title says ────────────────────────────────────────────────────────
// {k, sys, sure}: k is a floor: -1, -2 … basements, 0 ground, 0.5 mezzanine, 1, 2 … upper floors, "r" roof, "o" outside,
// "2-5" several alike, "x" no plan (a legend, a section …), "" not said. sys: the system it shows.
const DW_SH_ORD = ["first|1st|الاول|الأول|اول|أول|یەکەم", "second|2nd|الثاني|ثاني|الثانى|دووەم", "third|3rd|الثالث|ثالث|سێیەم", "fourth|forth|4th|الرابع|رابع|چوارەم", "fifth|5th|الخامس|خامس|پێنجەم", "sixth|6th|السادس|سادس|شەشەم", "seventh|7th|السابع|سابع|حەوتەم", "eighth|8th|الثامن|ثامن|هەشتەم", "ninth|9th|التاسع|تاسع|نۆیەم", "tenth|10th|العاشر|عاشر|دەیەم"];
const DW_SH_SYS = [["cctv", /cctv|camera|surveillance|كاميرات|كاميرا|مراقبة|المراقبة|کامێرا/i, "CCTV"], ["acs", /\bacs\b|access\s*control|\baccess\b|door\s*control|التحكم بالدخول|تحكم بالدخول|بوابات|الدخول/i, "Access control"], ["fire", /fire|smoke|\bfas?\b|حريق|الحريق|إنذار|انذار|ئاگر/i, "Fire alarm"], ["pa", /public\s*address|\bpa\b|\bpava\b|sound|speaker|الصوت|صوتي|النداء|مكبرات/i, "Public address"],
  ["net", /network|\bdata\b|\blan\b|telephone|\btel\b|structured|fib(re|er)|شبكة|الشبكة|بيانات|هاتف|الياف|ألياف/i, "Network"], ["intr", /intrusion|burglar|intruder/i, "Intrusion"], ["elv", /\belv\b|low\s*current|low\s*voltage|security|التيار الخفيف|الامن|الأمن/i, "ELV"], ["light", /lighting|\blights?\b|إنارة|انارة|الإنارة/i, "Lighting"], ["pow", /power|electrical|socket|كهرباء|كهربائي|الكهرباء|کارەبا/i, "Electrical"],
  ["mech", /hvac|mechanical|\bducts?\b|air\s*con|ventilation|chilled|تكييف|تبريد|ميكانيك/i, "Mechanical"], ["plumb", /plumb|drain|sanitary|water\s*supply|sewage|صحية|الصحية|مياه|مجاري/i, "Plumbing"], ["struct", /structur|foundation|\bbeams?\b|\bslab|reinforc|انشائي|إنشائي|أساسات|اساسات/i, "Structural"], ["furn", /furniture|أثاث|الأثاث|اثاث/i, "Furniture"], ["arch", /architect|\barch\b|general\s*arrangement|معماري|المعماري/i, "Architectural"]];
const DW_SH_ELV = new Set(["cctv", "acs", "fire", "pa", "net", "intr", "elv"]);
function dwShName(s){
  s = String(s || "").normalize("NFKC").replace(/[\u064B-\u0652\u0640]/g, "").replace(/[٠-٩]/g, c => String(c.charCodeAt(0) - 0x660)).replace(/[۰-۹]/g, c => String(c.charCodeAt(0) - 0x6F0)).replace(/[_]+/g, " ").replace(/\s+/g, " ").trim();
  const S = " " + s.toLowerCase() + " ", has = r => r.test(S), out = {k:"", sys:"", sure:0};
  const y = DW_SH_SYS.find(q => q[1].test(S)); if(y) out.sys = y[0];
  const set = (k, sure) => { out.k = k; out.sure = sure; return out; }, num = m => m ? parseInt(m[1], 10) : null, flr = /floor|level|\bflr\b|plan|layout|طابق|الطابق|دور|الدور|مخطط|نهۆم|قات/;
  const nth = () => { for(let i = 0; i < DW_SH_ORD.length; i++) if(new RegExp("(^|[^\\p{L}\\d])(" + DW_SH_ORD[i] + ")(?=$|[^\\p{L}\\d])", "u").test(S)) return i + 1; const m = /(?:^|\D)(\d{1,2})(?:st|nd|rd|th)\b/.exec(S); return m ? +m[1] : null; };
  if(/legend|symbol|schedule|diagram|riser|single\s*line|\bsld\b|\bdetails?\b|elevation|\bsections?\b|cover\s*sheet|index|general\s*notes|rack\s*layout|block\s*diagram|key\s*plan|isometric|تفاصيل|مقطع|المقاطع|واجهة|الواجهات|واجهات|جدول|الجداول|رموز|الرموز|فهرس/.test(S) && !/(basement|ground|first|second|third|roof|floor)\s*(floor)?\s*plan|سرداب|أرضي|ارضي/.test(S)) return set("x", 2);
  // several floors alike: "typical floor plan (2nd to 5th)", "الطابق المتكرر 2-5"
  const many = /(?:^|\D)(\d{1,2})\s*(?:st|nd|rd|th)?\s*(?:floor|level)?\s*(?:-|–|to|till|until|الى|إلى|حتى|تا)\s*(\d{1,2})\s*(?:st|nd|rd|th)?(?!\d)/.exec(S), typ = has(/typical|repeated|متكرر|المتكرر|المتكررة|دووبارە/);
  if(many && (typ || /floor|level|طابق|طوابق|دور|نهۆم/.test(S))){ const a = +many[1], b = +many[2]; if(b > a && b - a < 40) return set(a + "-" + b, typ ? 3 : 2); }
  let m;
  if((m = /\bbasement\s*(?:floor|level)?\s*(?:no\.?\s*)?-?\s*(\d)\b|\bb\s*-?\s*(\d)\b(?!\s*\.)|(\d)(?:st|nd|rd|th)\s*basement|(?:سرداب|السرداب|قبو|القبو|بدروم|البدروم)\s*-?\s*(\d)/.exec(S)) && (has(/basement|سرداب|السرداب|قبو|القبو|بدروم/) || has(flr) || s.length < 6)) return set(-parseInt(m[1] || m[2] || m[3] || m[4], 10), 3);
  if(has(/basement|cellar|\bbsmt\b|\blower\s*ground|سرداب|قبو|بدروم|تسوية|ژێرزەمین/)){ const n = nth(); return set(n && !has(/ground/) && has(/basement|سرداب|قبو|بدروم/) && n < 5 && !/first\s*floor|second\s*floor/.test(S) ? -n : -1, 3); }
  if(has(/roof\s*garden|\broof|roof(top)?\b|\brf\b|terrace|\bسطح|السطح|سطح|روف|سەربان/) && !has(/ground\s*floor|first\s*floor/)) return set("r", has(/roof|سطح|سەربان/) ? 3 : 2);
  if(has(/mezzanine|\bmezz\b|ميزانين|الميزانين|نيم طابق/)) return set(0.5, 3);
  if(has(/ground|\bg\s*\.?\s*f\b\.?|\bgr\.?\s*floor|\bg\.?\s*floor|أرضي|الأرضي|ارضي|الارضي|زەوی/) && !has(/underground/)) return set(0, 3);
  if(has(/outside|out\s*side|external|exterior|outdoor|site\s*(plan|layout)|\bsite\b|surround|landscap|master\s*plan|\bcompound\b|car\s*park(ing)?\s*(plan|layout)|perimeter|خارجي|الخارجي|الخارجية|خارجية|الموقع|موقع|محيط|المحيط|ساحة|الساحة|حديقة|دەرەوە/)) return set("o", has(/plan|layout|area|مخطط/) ? 3 : 2);
  const n = nth();
  if(n != null && (has(flr) || has(/\d(st|nd|rd|th)/))) return set(n, 3);
  if((m = /(?:floor|level|flr|طابق|الطابق|الدور|دور|نهۆمی?|قاتی?)\s*(?:no\.?|رقم)?\s*[-:#]?\s*(\d{1,2})(?!\d)/.exec(S)) || (m = /(?:^|[^\d.:])(\d{1,2})\s*(?:floor|level|f\b)/.exec(S)) || (m = /\bl\s*-?\s*(\d{1,2})\b/.exec(S) && s.length < 40 ? /\bl\s*-?\s*(\d{1,2})\b/.exec(S) : null)){ const q = +m[1]; if(q < 90) return set(q, 2); }
  if(/\bff\b/.test(S)) return set(1, 1); if(/\bsf\b/.test(S)) return set(2, 1);
  if(typ) return set("t", 1);
  return out;
}
const dwShSys = k => { const q = DW_SH_SYS.find(x => x[0] === k); return q ? q[2] : ""; };
function dwShFloorNm(k){
  if(k === "r") return "Roof"; if(k === "o") return "Outside area"; if(k === "x") return "Leave out"; if(k === "" || k === "t" || k == null) return "Choose a floor"; if(k === 0.5) return "Mezzanine";
  const m = /^(\d+)-(\d+)$/.exec(String(k)); if(m) return `Floors ${m[1]} to ${m[2]}`;
  k = Number(k); return k < 0 ? (k === -1 ? "Basement" : "Basement " + (-k)) : dwFloorNm(k, null, 0);
}
function dwShFloorLb(k){ return k === "r" ? "RF" : k === "o" ? "OUT" : k === 0.5 ? "MZ" : dwFloorLb(Number(k), null); }

// ── The drawings of a file ───────────────────────────────────────────────────
// sc as the first look leaves it: seg (from ox, oy), lay, wt, tall, names. skip: layers that do not count (a Set of numbers).
// [{a:[x0,y0,x1,y1], w, fr: a border was found, g: the frame it stands in, tx: its texts}], in reading order
function dwShFind(sc, use){
  const S = sc.seg, N = sc.lay.length, ids = [];
  for(let i = 0; i < N; i++) if(!use || use(sc.lay[i])) ids.push(i);
  if(ids.length < 8) return [];
  let X0 = Infinity, Y0 = Infinity, X1 = -Infinity, Y1 = -Infinity;
  { const xs = [], ys = [], st = Math.max(1, Math.floor(ids.length / 40000)); for(let k = 0; k < ids.length; k += st){ const i = 4 * ids[k]; xs.push(S[i], S[i + 2]); ys.push(S[i + 1], S[i + 3]); } const R = dwRobustExt({sample:{xs, ys}}, null); if(!R) return []; X0 = R.ext.minX; X1 = R.ext.maxX; Y0 = R.ext.minY; Y1 = R.ext.maxY; }
  const W = X1 - X0, H = Y1 - Y0, sz = Math.max(W, H) || 1, tot = ids.reduce((s, i) => s + sc.wt[i], 0) || 1;
  const R = _dwShRects(S, ids, sz), inside = (a, i) => { const x = (S[4 * i] + S[4 * i + 2]) / 2, y = (S[4 * i + 1] + S[4 * i + 3]) / 2; return x >= a[0] && x <= a[2] && y >= a[1] && y <= a[3]; };
  // what each rectangle holds, from a coarse table of sums
  const G = 512, gw = W / G || 1, gh = H / G || 1, T = new Float64Array((G + 1) * (G + 1));
  ids.forEach(i => { const x = Math.floor(((S[4 * i] + S[4 * i + 2]) / 2 - X0) / gw), y = Math.floor(((S[4 * i + 1] + S[4 * i + 3]) / 2 - Y0) / gh); if(x >= 0 && y >= 0 && x < G && y < G) T[(y + 1) * (G + 1) + x + 1] += sc.wt[i]; });
  for(let y = 1; y <= G; y++) for(let x = 1; x <= G; x++) T[y * (G + 1) + x] += T[(y - 1) * (G + 1) + x] + T[y * (G + 1) + x - 1] - T[(y - 1) * (G + 1) + x - 1];
  const cl = (v, m) => Math.max(0, Math.min(m, v)), hold = a => { const x0 = cl(Math.round((a[0] - X0) / gw), G), x1 = cl(Math.round((a[2] - X0) / gw), G), y0 = cl(Math.round((a[1] - Y0) / gh), G), y1 = cl(Math.round((a[3] - Y0) / gh), G), at = (x, y) => T[y * (G + 1) + x]; return at(x1, y1) - at(x0, y1) - at(x1, y0) + at(x0, y0); };
  const nm = _dwShTexts(sc);
  // a rectangle inside another stands under it
  const ar = a => (a[2] - a[0]) * (a[3] - a[1]), Q = R.map(a => ({a, w:hold(a), k:[], s:ar(a)})).filter(q => q.w > tot * 0.002 || (q.w >= 10 && q.s > 0.0005 * W * H)).sort((p, q) => q.s - p.s), root = {a:[X0, Y0, X1, Y1], w:tot, k:[], s:W * H, top:1};
  const within = (a, b) => { const e = 0.004 * Math.max(b[2] - b[0], b[3] - b[1]); return a[0] >= b[0] - e && a[1] >= b[1] - e && a[2] <= b[2] + e && a[3] <= b[3] + e; };
  Q.forEach((q, i) => { let p = root; for(let j = i - 1; j >= 0; j--) if(within(q.a, Q[j].a)){ p = Q[j]; break; } p.k.push(q); q.up = p; });
  const like = a => { const w = a[2] - a[0], h = a[3] - a[1], r = w > h ? w / h : h / w; return r <= 2.3; };
  const said = a => nm.filter(t => t.k !== "" && t.k !== "x" && t.x >= a[0] && t.x <= a[2] && t.y >= a[1] && t.y <= a[3]).length;
  const out = [];
  const go = (q, fr) => {
    // the borders of one sheet lie in one another (the paper's edge and the line inside it)
    let k = q.k; for(let n = 0; n < 6 && !q.top; n++){ const one = k.find(c => c.s > 0.62 * q.s); if(!one) break; k = one.k; }
    // a frame around a whole row is no sheet: what stands in it counts instead
    const big = []; const open = (L, g, n) => L.forEach(c => { if(like(c.a)){ if(c.s > (q.top ? 0.0004 : 0.012) * q.s){ c.g = g; big.push(c); } } else if(c.k.length && n < 4) open(c.k, c, n + 1); }); open(k, null, 0);
    // sheets: rectangles of one size that hold most of what is drawn here
    const sets = []; big.forEach(c => { const w = c.a[2] - c.a[0], h = c.a[3] - c.a[1]; let s = sets.find(z => Math.abs(z.w - w) < 0.03 * z.w && Math.abs(z.h - h) < 0.03 * z.h); if(!s) sets.push(s = {w, h, L:[]}); s.L.push(c); });
    const good = sets.map(s => ({L:s.L, hold:s.L.reduce((t, c) => t + c.w, 0) / (q.w || 1), area:s.L.reduce((t, c) => t + c.s, 0) / q.s, said:s.L.filter(c => said(c.a)).length, frames:s.L.filter(c => c.k.length).length}))
      .filter(s => (s.L.length >= 2 && (s.said >= Math.max(2, s.L.length * 0.4) ? s.hold > 0.25 || s.area > 0.3 : s.hold > 0.6 && (s.area > 0.45 || (q.top && s.frames)))) || (q.top && s.L.length === 1 && s.L[0].w > 0.02 * tot && s.L[0].k.length));
    const take = []; good.forEach(s => take.push(...s.L));
    // frames of another size beside them (each row in its own frame, a detail sheet) count when they hold enough
    if(take.length && (q.top || good.length)) big.forEach(c => { if(!take.includes(c) && c.s > 0.25 * Math.min(...take.map(t => t.s)) && (c.w > 0.25 * (take.reduce((t, x) => t + x.w, 0) / take.length))) take.push(c); });
    // a building's own outline is a rectangle too: borders hold most of what the file has
    if(q.top && take.reduce((t, c) => t + c.w, 0) < 0.5 * q.w) return false;
    if(take.length >= 2 || (q.top && take.length)){ take.forEach(c => go(c, c.g || (q.top ? null : q))); return true; }
    if(!q.top) out.push({a:q.a.slice(), w:q.w / tot, fr:1, g:fr});
    return false;
  };
  go(root, null);
  // drawings that stand in no border: what hangs together among the rest
  const rest = out.length ? ids.filter(i => !out.some(o => inside(o.a, i)) && Math.hypot(S[4 * i + 2] - S[4 * i], S[4 * i + 3] - S[4 * i + 1]) < 0.12 * sz) : ids, rw = rest.reduce((s, i) => s + sc.wt[i], 0);
  if(!out.length || rw > 0.02 * tot){
    const med = out.length ? out.map(o => o.a[2] - o.a[0]).sort((a, b) => a - b)[out.length >> 1] : 0;
    const P = _dwShParts(sc, rest, out.length ? 1 : 0, nm).filter(p => !out.length || (Math.max(p.a[2] - p.a[0], p.a[3] - p.a[1]) > 0.2 * med && p.w * rw > 0.012 * tot && !out.some(o => { const w = Math.min(o.a[2], p.a[2]) - Math.max(o.a[0], p.a[0]), h = Math.min(o.a[3], p.a[3]) - Math.max(o.a[1], p.a[1]); return w > 0 && h > 0 && w * h > 0.3 * ar(p.a); })));
    P.forEach(p => out.push({a:p.a, w:p.w * rw / tot, fr:0, g:null}));
  }
  if(out.length < 2 || out.length > 150) return [];
  // the frames, then rows from the top, each from left to right
  const fr = [...new Set(out.map(o => o.g))], hh = out.map(o => o.a[3] - o.a[1]).sort((a, b) => a - b)[out.length >> 1], cy = o => (o.a[1] + o.a[3]) / 2;
  out.sort((p, q) => Math.abs(cy(p) - cy(q)) > hh * 0.5 ? cy(q) - cy(p) : p.a[0] - q.a[0]);
  if(fr.length > 1 && fr.every(Boolean)){ const C = new Map(fr.map(f => [f, Math.min(...out.map((o, i) => o.g === f ? i : 1e9))])); out.sort((p, q) => C.get(p.g) - C.get(q.g)); }
  const row = new Map(); out.forEach(o => { const k = o.g || o.a[1]; if(!row.has(k)) row.set(k, row.size); o.row = o.g ? row.get(o.g) : 0; delete o.g; });
  out.forEach(o => { o.a = [o.a[0] + sc.ox, o.a[1] + sc.oy, o.a[2] + sc.ox, o.a[3] + sc.oy]; });
  return out;
}
// Rectangles drawn with long lines along x and y.
function _dwShRects(S, ids, sz){
  const V = [], H = [], min = 0.012 * sz, tol = 0.00003 * sz;
  ids.forEach(i => { const x0 = S[4 * i], y0 = S[4 * i + 1], x1 = S[4 * i + 2], y1 = S[4 * i + 3], dx = Math.abs(x1 - x0), dy = Math.abs(y1 - y0); if(dy > min && dx < tol) V.push([(x0 + x1) / 2, Math.min(y0, y1), Math.max(y0, y1)]); else if(dx > min && dy < tol) H.push([(y0 + y1) / 2, Math.min(x0, x1), Math.max(x0, x1)]); });
  // pieces of one line put together
  const join = L => { L.sort((a, b) => a[0] - b[0] || a[1] - b[1]); const o = []; for(let i = 0; i < L.length;){ let j = i; while(j < L.length && L[j][0] - L[i][0] <= tol) j++; const P = L.slice(i, j).sort((a, b) => a[1] - b[1]); let c = null; P.forEach(p => { if(c && p[1] <= c[2] + tol) c[2] = Math.max(c[2], p[2]); else { c = p.slice(); c.own = []; o.push(c); } c.own.push(p); }); i = j; } return o; };
  if(V.length > 6000) V.sort((a, b) => (b[2] - b[1]) - (a[2] - a[1])).length = 6000; if(H.length > 6000) H.sort((a, b) => (b[2] - b[1]) - (a[2] - a[1])).length = 6000;
  const hj = join(H), out = [], seen = new Set(), at = new Map(), key = v => Math.round(v / (4 * tol));
  // sheets that touch share a line: each piece as drawn counts for the uprights
  V.forEach(v => { const k = key(v[1]) * 1e6 + key(v[2]); [k, k + 1, k - 1, k + 1e6, k - 1e6].forEach(q => { let a = at.get(q); if(!a) at.set(q, a = []); a.push(v); }); });
  const cover = (y, x0, x1) => { let lo = 0, hi = hj.length; while(lo < hi){ const m = (lo + hi) >> 1; if(hj[m][0] < y - 3 * tol) lo = m + 1; else hi = m; } for(let i = lo; i < hj.length && hj[i][0] <= y + 3 * tol; i++) if(hj[i][1] <= x0 + 6 * tol && hj[i][2] >= x1 - 6 * tol) return true; return false; };
  V.forEach(v => {
    const L = (at.get(key(v[1]) * 1e6 + key(v[2])) || []).filter(w => w[0] - v[0] > min && Math.abs(w[1] - v[1]) < 4 * tol && Math.abs(w[2] - v[2]) < 4 * tol).sort((a, b) => a[0] - b[0]);
    let last = -1, n = 0; for(const w of L){ if(w[0] - last < 4 * tol) continue; last = w[0]; if(++n > 40) break; if(cover(v[1], v[0], w[0]) && cover(v[2], v[0], w[0])){ const a = [v[0], v[1], w[0], v[2]], k = a.map(key).join(); if(!seen.has(k)){ seen.add(k); out.push(a); } break; } }
  });
  // the same border drawn twice, or a hair apart
  out.sort((a, b) => (b[2] - b[0]) * (b[3] - b[1]) - (a[2] - a[0]) * (a[3] - a[1]));
  const o2 = []; out.slice(0, 4000).forEach(a => { if(!o2.some(b => Math.abs(a[0] - b[0]) < 8 * tol && Math.abs(a[1] - b[1]) < 8 * tol && Math.abs(a[2] - b[2]) < 8 * tol && Math.abs(a[3] - b[3]) < 8 * tol)) o2.push(a); });
  return o2;
}
// The texts that may name a drawing, with what they say, from the file's corner.
function _dwShTexts(sc){
  if(sc._nm) return sc._nm;
  const out = [], seen = new Set();
  (sc.names || []).concat(sc.tall || []).forEach(t => {
    const s = _dwBigTxt(t); if(s.length < 2 || s.length > 110) return; const k = Math.round(t.x) + "|" + Math.round(t.y) + "|" + s; if(seen.has(k)) return; seen.add(k);
    const n = dwShName(s); out.push({x:t.x - sc.ox, y:t.y - sc.oy, h:t.h, s, k:n.k, sys:n.sys, sure:n.sure});
  });
  Object.defineProperty(sc, "_nm", {value:out, configurable:true, enumerable:false, writable:true});
  return out;
}
// What hangs together on a coarse map; each part is looked at again by itself, closer.
function _dwShParts(sc, ids, deep, nm){
  const S = sc.seg;
  const look = (L, lvl) => {
    if(L.length < 8) return null;
    const xs = [], ys = [], st = Math.max(1, Math.floor(L.length / 30000)); for(let k = 0; k < L.length; k += st){ const i = 4 * L[k]; xs.push(S[i], S[i + 2]); ys.push(S[i + 1], S[i + 3]); }
    const R = dwRobustExt({sample:{xs, ys}}, null); if(!R) return null; const E = R.ext, W = E.maxX - E.minX, H = E.maxY - E.minY, sz = Math.max(W, H) || 1, c = sz / 220, nx = Math.ceil(W / c) + 5, ny = Math.ceil(H / c) + 5, g = new Uint8Array(nx * ny), wt = new Float64Array(nx * ny);
    L.forEach(i => { const x0 = (S[4 * i] - E.minX) / c + 2, y0 = (S[4 * i + 1] - E.minY) / c + 2, x1 = (S[4 * i + 2] - E.minX) / c + 2, y1 = (S[4 * i + 3] - E.minY) / c + 2, d = Math.hypot(x1 - x0, y1 - y0); if(d * c > sz * 0.55) return; const k = Math.max(1, Math.ceil(d)); for(let j = 0; j <= k; j++){ const x = Math.floor(x0 + (x1 - x0) * j / k), y = Math.floor(y0 + (y1 - y0) * j / k); if(x >= 0 && y >= 0 && x < nx && y < ny){ g[y * nx + x] = 1; if(!j) wt[y * nx + x] += sc.wt[i]; } } });
    const lb = new Int32Array(nx * ny), out = [], r = 2;
    for(let s = 0; s < g.length; s++){ if(!g[s] || lb[s]) continue; const st2 = [s], b = [nx, ny, 0, 0]; let w = 0; lb[s] = out.length + 1; while(st2.length){ const q = st2.pop(), x = q % nx, y = (q / nx) | 0; w += wt[q]; if(x < b[0]) b[0] = x; if(y < b[1]) b[1] = y; if(x > b[2]) b[2] = x; if(y > b[3]) b[3] = y; for(let dy = -r; dy <= r; dy++) for(let dx = -r; dx <= r; dx++){ const X = x + dx, Y = y + dy, k = Y * nx + X; if(X < 0 || Y < 0 || X >= nx || Y >= ny || !g[k] || lb[k]) continue; lb[k] = out.length + 1; st2.push(k); } } out.push({b, w}); }
    const tot = out.reduce((s, o) => s + o.w, 0) || 1; let P = out.filter(o => o.w > tot * 0.0015 && Math.max(o.b[2] - o.b[0], o.b[3] - o.b[1]) > 8).map(o => ({w:o.w, x0:o.b[0], y0:o.b[1], x1:o.b[2] + 1, y1:o.b[3] + 1}));
    for(let again = true; again;){ again = false; for(let i = 0; i < P.length && !again; i++) for(let j = i + 1; j < P.length; j++){ const a = P[i], b = P[j], ix = Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0), iy = Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0); if(ix > 0 && iy > 0 && ix * iy > 0.25 * Math.min((a.x1 - a.x0) * (a.y1 - a.y0), (b.x1 - b.x0) * (b.y1 - b.y0))){ P[i] = {w:a.w + b.w, x0:Math.min(a.x0, b.x0), y0:Math.min(a.y0, b.y0), x1:Math.max(a.x1, b.x1), y1:Math.max(a.y1, b.y1)}; P.splice(j, 1); again = true; break; } } }
    P = P.map(o => ({w:o.w / tot, a:[(o.x0 - 3.2) * c + E.minX, (o.y0 - 3.2) * c + E.minY, (o.x1 - 0.8) * c + E.minX, (o.y1 - 0.8) * c + E.minY]}));
    if(P.length < 2) return null;
    // a plan with what stands beside it is one drawing: the parts have to be of a kind, or be named
    const big = Math.max(...P.map(p => Math.max(p.a[2] - p.a[0], p.a[3] - p.a[1]))), named = p => nm.some(t => t.k !== "" && t.k !== "x" && t.x >= p.a[0] - 0.05 * big && t.x <= p.a[2] + 0.05 * big && t.y >= p.a[1] - 0.18 * big && t.y <= p.a[3] + 0.12 * big);
    // a plan that falls into two pieces: the one without a title belongs to the one above or below it that has one
    for(let again = true; again;){ again = false; for(const p of P){ if(named(p)) continue; const h = p.a[3] - p.a[1], w = p.a[2] - p.a[0], q = P.find(q => { if(q === p || !named(q)) return false; const x = Math.min(p.a[2], q.a[2]) - Math.max(p.a[0], q.a[0]), g = Math.max(p.a[1], q.a[1]) - Math.min(p.a[3], q.a[3]); return x > 0.8 * Math.max(w, q.a[2] - q.a[0]) && g < 0.4 * Math.max(h, q.a[3] - q.a[1]); }); if(q){ q.a = [Math.min(p.a[0], q.a[0]), Math.min(p.a[1], q.a[1]), Math.max(p.a[2], q.a[2]), Math.max(p.a[3], q.a[3])]; q.w += p.w; P.splice(P.indexOf(p), 1); again = true; break; } } }
    P = P.filter(p => Math.max(p.a[2] - p.a[0], p.a[3] - p.a[1]) > 0.3 * big && (p.w > 0.012 || named(p)));
    if(lvl){ const N = P.filter(named); if(N.length < 2) return null; P = N; }
    return P.length >= 2 ? P : null;
  };
  const go = (L, lvl, w) => { const P = look(L, lvl); if(!P) return null; const o = []; P.forEach(p => { const sub = lvl < 3 ? L.filter(i => { const x = (S[4 * i] + S[4 * i + 2]) / 2, y = (S[4 * i + 1] + S[4 * i + 3]) / 2; return x >= p.a[0] && x <= p.a[2] && y >= p.a[1] && y <= p.a[3]; }) : [], q = sub.length ? go(sub, lvl + 1, w * p.w) : null; if(q) o.push(...q); else o.push({a:p.a, w:w * p.w}); }); return o; };
  let r = go(ids, 0, 1); if(r) return r;
  if(deep){ const R = look(ids, 0); if(R) return R; const xs = [], ys = []; ids.forEach(i => { xs.push(S[4 * i], S[4 * i + 2]); ys.push(S[4 * i + 1], S[4 * i + 3]); }); const q = dwRobustExt({sample:{xs, ys}}, null); return q ? [{a:[q.ext.minX, q.ext.minY, q.ext.maxX, q.ext.maxY], w:1}] : []; }
  return [];
}
// The title of each drawing: which floor and which system it is.
function dwShTitles(sc, L){
  const nm = _dwShTexts(sc), hs = [];
  L.forEach(o => {
    const a = [o.a[0] - sc.ox, o.a[1] - sc.oy, o.a[2] - sc.ox, o.a[3] - sc.oy], w = a[2] - a[0], h = a[3] - a[1], up = o.fr ? 0 : 0.14 * h, dn = o.fr ? 0 : 0.3 * h, sd = o.fr ? 0 : 0.06 * w;
    const T = nm.filter(t => t.x >= a[0] - sd && t.x <= a[2] + sd && t.y >= a[1] - dn && t.y <= a[3] + up);
    const med = T.length ? T.map(t => t.h).sort((p, q) => p - q)[T.length >> 1] || 1 : 1; let best = null, bs = -1; const by = new Map();
    T.forEach(t => {
      const plan = /plan|layout|مخطط|پلان/i.test(t.s), edge = (t.x > a[0] + 0.72 * w) || (t.y < a[1] + 0.2 * h), len = t.s.length; if(t.k === "" && !plan && !t.sys && len < 4) return;
      let s = Math.pow(Math.max(0.2, Math.min(6, t.h / med)), 0.8) * (t.k !== "" ? 3 : 1) * (t.sure === 3 ? 1.6 : t.sure === 2 ? 1.2 : 1) * (plan ? 2.4 : 1) * (edge ? 1.5 : 1) * (len > 70 ? 0.35 : len > 46 ? 0.7 : 1);
      if(!o.fr && t.y > a[3]) s *= 0.8; if(t.k === "x") s *= 0.75; if(/note|ملاحظ|level is|ffl|f\.f\.l|\+\s*\d/i.test(t.s)) s *= 0.2;
      by.set(t.k, (by.get(t.k) || 0) + (t.k === "" ? 0 : s)); if(s > bs){ bs = s; best = t; }
    });
    o.nm = best ? best.s.slice(0, 80) : ""; o.k = best ? best.k : ""; o.sys = best && best.sys || "";
    // an index sheet names every floor
    const kinds = [...by.keys()].filter(k => k !== "" && k !== "x" && by.get(k) > 0.8 * (bs || 1)); if(kinds.length > 3){ o.k = "x"; o.mixed = 1; }
    if(!o.sys){ const m = new Map(); T.forEach(t => { if(t.sys && t.s.length < 60 && !/note/i.test(t.s)) m.set(t.sys, (m.get(t.sys) || 0) + t.h * (/plan|layout|system|مخطط|نظام/i.test(t.s) ? 3 : 1)); }); const r = [...m].sort((p, q) => q[1] - p[1])[0]; if(r) o.sys = r[0]; }
    if(o.k === "t") o.k = "";
    if(hs) hs.push(o);
  });
  // where no title says the system, the layers do: E-CCTV, ACS-DEVICES …
  const W = L.filter(o => !o.sys); if(W.length && sc.layers){
    const S = sc.seg, SY = new Map(); sc.layers.forEach(l => { const q = DW_SH_SYS.find(y => DW_SH_ELV.has(y[0]) && y[0] !== "elv" && y[1].test(l.n.replace(/[_\-.|$]+/g, " "))); if(q) SY.set(l.i, q[0]); });
    if(SY.size){ const C = W.map(() => new Map()), T = W.map(() => 0); for(let i = 0; i < sc.lay.length; i++){ const x = S[4 * i] + sc.ox, y = S[4 * i + 1] + sc.oy, k = W.findIndex(o => x >= o.a[0] && x <= o.a[2] && y >= o.a[1] && y <= o.a[3]); if(k < 0) continue; T[k]++; const q = SY.get(sc.lay[i]); if(q) C[k].set(q, (C[k].get(q) || 0) + 1); }
      W.forEach((o, k) => { const r = [...C[k]].sort((a, b) => b[1] - a[1]), n = r.reduce((s, q) => s + q[1], 0); if(n >= 4) o.sys = r[0][1] >= 0.7 * n ? r[0][0] : "elv"; }); }
  }
  return L;
}

// The layers (by number) of a sheet's border: long lines along its edges.
function _dwShEdge(sc, a, tol){
  const S = sc.seg, x0 = a[0] - sc.ox, y0 = a[1] - sc.oy, x1 = a[2] - sc.ox, y1 = a[3] - sc.oy, w = x1 - x0, h = y1 - y0, e = 0.03 * Math.min(w, h), L = new Set(); tol = tol || Math.max(w, h) / 20000;
  for(let i = 0; i < sc.lay.length; i++){
    const p = S[4 * i], q = S[4 * i + 1], r = S[4 * i + 2], s = S[4 * i + 3];
    if((Math.abs(q - s) < tol && Math.abs(r - p) > 0.75 * w && Math.min(p, r) > x0 - e && Math.max(p, r) < x1 + e && (Math.abs(q - y0) < e || Math.abs(q - y1) < e)) ||
      (Math.abs(p - r) < tol && Math.abs(s - q) > 0.75 * h && Math.min(q, s) > y0 - e && Math.max(q, s) < y1 + e && (Math.abs(p - x0) < e || Math.abs(p - x1) < e))) L.add(sc.lay[i]);
  }
  return L;
}

// ── One floor over another ───────────────────────────────────────────────────
// Lines of one length and direction in both plans say how far one has to move: most of them agree on the right answer
// (columns, stairs, grid lines and outer walls are the same on every floor). A, B: areas; {dx, dy, s: share that agrees, by}
function dwShAlign(sc, A, B, use, u){
  const M = Math.max(A[2] - A[0], A[3] - A[1]), tol = Math.max(M / 20000, (u || 0) * 0.004), off = _dwShEdge(sc, A, tol); _dwShEdge(sc, B, tol).forEach(l => off.add(l));      // the border and the title block are the same on every sheet, wherever the plan stands in it: their layers do not count
  const pick = (a, no) => { const S = sc.seg, x0 = a[0] - sc.ox, y0 = a[1] - sc.oy, x1 = a[2] - sc.ox, y1 = a[3] - sc.oy, w = x1 - x0, h = y1 - y0, L = []; for(let i = 0; i < sc.lay.length; i++){ if((use && !use(sc.lay[i])) || (no && no.has(sc.lay[i]))) continue; const p = S[4 * i], q = S[4 * i + 1], r = S[4 * i + 2], s = S[4 * i + 3]; if(p < x0 || p > x1 || r < x0 || r > x1 || q < y0 || q > y1 || s < y0 || s > y1) continue; const l = Math.hypot(r - p, s - q); if(!(l > 0) || (Math.abs(r - p) > 0.8 * w || Math.abs(s - q) > 0.8 * h)) continue; const f = r < p || (r === p && s < q); L.push(f ? [r - x0, s - y0, p - x0, q - y0, l] : [p - x0, q - y0, r - x0, s - y0, l]); } return L; };
  let P = pick(A, off), Q = pick(B, off); if(P.length < 12 || Q.length < 12){ P = pick(A); Q = pick(B); } if(P.length < 4 || Q.length < 4) return null;
  const key = l => Math.round((l[2] - l[0]) / (3 * tol)) + "|" + Math.round((l[3] - l[1]) / (3 * tol)), top = L => L.sort((a, b) => b[4] - a[4]).slice(0, 5000);
  const I = new Map(); top(Q).forEach(q => { const k = key(q); let a = I.get(k); if(!a) I.set(k, a = []); a.push(q); });
  // rare lines say more than those that come a hundred times
  const c = 6 * tol, V = new Map(), add = (x, y, w) => { const k = Math.round(x / c) * 4194304 + Math.round(y / c); V.set(k, (V.get(k) || 0) + w); }; let n = 0;
  top(P).forEach(p => { const a = I.get(key(p)); if(!a || a.length > 80) return; const w = Math.min(p[4], M / 8) / a.length; a.forEach(q => { if(++n < 400000) add(p[0] - q[0], p[1] - q[1], w); }); });
  if(!V.size) return null;
  // the lines along x and y, by where they stand
  const e = 1.5 * tol, table = L => { const X = new Map(), Y = new Map(); let n = 0; L.forEach(l => { const v = Math.abs(l[2] - l[0]) < tol, h = Math.abs(l[3] - l[1]) < tol; if(!v && !h) return; const K = v ? X : Y, at = v ? l[0] : l[1], a = v ? Math.min(l[1], l[3]) : Math.min(l[0], l[2]), k = Math.round(at / e); let q = K.get(k); if(!q) K.set(k, q = []); q.push([a, a + l[4], at]); n += l[4]; }); return {X, Y, n}; };
  const TA = table(P), TB = table(Q), over = (F, G, sg, dx, dy) => { let s = 0; [["X", dx, dy], ["Y", dy, dx]].forEach(([k, d, f]) => F[k].forEach(L => L.forEach(l => { const at = l[2] + sg * d, m = Math.round(at / e), a = l[0] + sg * f, b = l[1] + sg * f; let best = 0; for(let i = -1; i <= 1; i++) (G[k].get(m + i) || []).forEach(q => { if(Math.abs(q[2] - at) <= tol) best += Math.max(0, Math.min(b, q[1]) - Math.max(a, q[0])); }); s += Math.min(best, b - a); }))); return F.n ? s / F.n : 0; };
  const turned = TA.n < 0.4 * P.reduce((s, l) => s + l[4], 0), full = t => { if(turned){ const p = part(QQ, C, t[0], t[1]), q = part(PL, D, -t[0], -t[1]); return [t, (p + q) / 2, Math.max(p, q)]; } const p = over(TB, TA, 1, t[0], t[1]), q = over(TA, TB, -1, t[0], t[1]); return [t, (p + q) / 2, Math.max(p, q)]; };
  // sheets of one set stand alike in their borders: most often there is nothing to look for
  if(!turned){ const z = full([0, 0]); if(z[1] > 0.62) return {dx:A[0] - B[0], dy:A[1] - B[1], s:z[2], ok:1}; }
  // an outline drawn whole on one floor and with windows on another has no lines of one length: where the long lines stand says more
  const side = (L, v) => { const m = new Map(); L.forEach(l => { const d = v ? Math.abs(l[2] - l[0]) : Math.abs(l[3] - l[1]), e = v ? Math.abs(l[3] - l[1]) : Math.abs(l[2] - l[0]); if(d > tol || e < M / 60) return; const k = Math.round((v ? l[0] : l[1]) / c); m.set(k, (m.get(k) || 0) + Math.min(e, M / 4)); }); return [...m].sort((a, b) => b[1] - a[1]).slice(0, 60); };
  const shift = v => { const a = side(P, v), b = side(Q, v), m = new Map(); a.forEach(p => b.forEach(q => { const k = p[0] - q[0], w = Math.sqrt(p[1] * q[1]); m.set(k, (m.get(k) || 0) + w); m.set(k + 1, (m.get(k + 1) || 0) + w / 2); m.set(k - 1, (m.get(k - 1) || 0) + w / 2); })); const o = []; for(const x of [...m].sort((x, y) => y[1] - x[1])){ if(o.length > 11) break; if(!o.some(k => Math.abs(k - x[0]) < 3)) o.push(x[0]); } return o.map(k => k * c); };
  const sx = shift(true), sy = shift(false);
  let T = [...V].sort((a, b) => b[1] - a[1]).slice(0, 24).map(q => { const y = ((q[0] % 4194304) + 4194304 + 2097152) % 4194304 - 2097152, x = Math.round((q[0] - y) / 4194304); return [x * c, y * c]; }); T.push([0, 0]); sx.forEach(x => sy.forEach(y => T.push([x, y])));
  // how much of one plan has a line of the other under it. First roughly, for every likely move; then, for the best of them, to the hair
  const g = 4 * c, C = new Set(), D = new Set(), PP = P.slice(0, 2500), QQ = Q.slice(0, 1200), PL = P.slice(0, 700), mark = (L, dx, dy, fn) => L.forEach(l => { const k = Math.max(1, Math.ceil(l[4] / g)); for(let j = 0; j <= k; j++) fn(Math.round((l[0] + (l[2] - l[0]) * j / k + dx) / g), Math.round((l[1] + (l[3] - l[1]) * j / k + dy) / g)); });
  mark(PP, 0, 0, (x, y) => { C.add(x * 1048576 + y); }); mark(QQ, 0, 0, (x, y) => { D.add(x * 1048576 + y); });
  const near = (K, x, y) => K.has(x * 1048576 + y) || K.has((x + 1) * 1048576 + y) || K.has((x - 1) * 1048576 + y) || K.has(x * 1048576 + y + 1) || K.has(x * 1048576 + y - 1), part = (L, K, x0, y0) => { let a = 0, b = 0; mark(L, x0, y0, (x, y) => { b++; if(near(K, x, y)) a++; }); return b ? a / b : 0; };
  if(T.length > 40){ const few = (L, n) => { const st = Math.max(1, Math.floor(L.length / n)); return L.filter((l, i) => i % st === 0); }, q1 = few(QQ, 160), p1 = few(PL, 120); T = T.map(t => [t, part(q1, C, t[0], t[1]) + part(p1, D, -t[0], -t[1])]).sort((a, b) => b[1] - a[1]).slice(0, 36).map(t => t[0]); }
  T = T.map(t => [t, part(QQ, C, t[0], t[1]) + part(PL, D, -t[0], -t[1])]).sort((a, b) => b[1] - a[1]).slice(0, 12).map(t => t[0]); T.push([0, 0]);
  // near a likely move, where most of the long lines meet
  const long = L => L.filter(l => l[4] > M / 80), PV = long(P), QV = long(Q), fine = (v, at) => {
    const pos = L => L.filter(l => Math.abs(v ? l[2] - l[0] : l[3] - l[1]) < tol).sort((x, y) => y[4] - x[4]).slice(0, 500).map(l => [v ? l[0] : l[1], l[4]]), a = pos(PV), b = pos(QV), E = [], o = [at];
    a.forEach(p => b.forEach(q => { const d = p[0] - q[0]; if(Math.abs(d - at) < 2.2 * g) E.push([d, Math.sqrt(p[1] * q[1])]); })); E.sort((x, y) => x[0] - y[0]);
    const W = []; for(let i = 0; i < E.length; i++){ let w = 0, x = 0; for(let k = i; k < E.length && E[k][0] - E[i][0] < tol; k++){ w += E[k][1]; x += E[k][0] * E[k][1]; } W.push([x / w, w]); } W.sort((x, y) => y[1] - x[1]); for(const w of W){ if(o.length > 4) break; if(!o.some(k => Math.abs(k - w[0]) < tol)) o.push(w[0]); } return o; };
  const Z = []; let U = T; if(!turned){ U = []; T.forEach(t => { const X = fine(true, t[0]), Y = fine(false, t[1]); U.push([full([X[1] != null ? X[1] : X[0], Y[1] != null ? Y[1] : Y[0]]), X, Y]); }); U.sort((p, q) => q[0][1] - p[0][1]); U.forEach((q, i) => { Z.push(q[0]); if(i < 3) q[1].forEach(x => q[2].forEach(y => Z.push(full([x, y])))); }); Z.push(full([0, 0])); }
  else T.forEach(t => Z.push(full(t)));
  Z.sort((a, b) => b[1] - a[1]); let [b, s, sm] = Z[0]; const zero = Z.find(t => !t[0][0] && !t[0][1]); if(zero && zero[1] > 0.97 * s) [b, s, sm] = zero;
  const s2 = Z.find(t => Math.abs(t[0][0] - b[0]) > 3 * g || Math.abs(t[0][1] - b[1]) > 3 * g);
  if(!(sm > 0)) return null;
  return {dx:b[0] + (A[0] - B[0]), dy:b[1] + (A[1] - B[1]), s:sm, ok:sm > 0.45 || (sm > 0.12 && s > 1.2 * (s2 ? s2[1] : 0)) ? 1 : 0};
}

// ── One floor out of several sheets (runs in the worker of 77) ───────────────
// A sheet per system repeats the plan under it. The first sheet comes in whole; of the others, moved so they lie over it,
// comes what the first does not have. A: [{a, dx, dy}], whose: object → {i: which sheet, over: it runs out of it}. Answers how many came twice.
function _dwShJoin(m, A, whose, step){
  var G = A.map(function(){ return []; }), dup = 0, seen = new Set(), key = _dwShKey(step || 1);
  m.ents.forEach(function(e){
    var w = whose.get(e) || {i:0}, q = A[w.i], L = w.over ? _dwShCut(e, q.a) : [e];
    if(w.i && (q.dx || q.dy)) L = L.map(function(x){ return _dwShMove(x, q.dx || 0, q.dy || 0); });
    L.forEach(function(x){ G[w.i].push(x); });
  });
  var out = [];
  G.forEach(function(L, i){
    // what lies twice in one sheet stays as it is; only what an earlier sheet has already is left out
    var K = L.map(key); L.forEach(function(e, j){ if(i && seen.has(K[j])){ dup++; return; } out.push(e); }); K.forEach(function(k){ seen.add(k); });
  });
  m.ents = out; return dup;
}
// The same for outlines: R = what the reader found of each sheet; all goes into the first.
function _dwShJoinOut(R, A, step){
  var M = R[0], id = new Map(), dup = 0, seen = new Set(), q = (step || 1) * 0.7321, r = function(v){ return Math.round(v / q); };
  M.layers.forEach(function(l, i){ id.set(l.n, i); });
  var pk = function(l, p, f, dx, dy){ var n = p.length, a = r(p[0] + dx) + "," + r(p[1] + dy), b = r(p[n - 2] + dx) + "," + r(p[n - 1] + dy), h = 0; for(var i = 2; i < n - 2; i++) h = (h + r(p[i] + (i & 1 ? dy : dx)) * 31 + 7) | 0; return l + "|" + n + "|" + (f || 0) + "|" + (a < b ? a + b : b + a) + "|" + h; };
  var tk = function(l, t, dx, dy){ return l + "|" + r(t.x + dx) + "," + r(t.y + dy) + "|" + t.s; };
  M.P.forEach(function(g){ seen.add(pk(g.l, g.p, g.f, 0, 0)); }); M.T.forEach(function(t){ seen.add(tk(t.l, t, 0, 0)); });
  for(var i = 1; i < R.length; i++){
    var X = R[i], dx = A[i].dx || 0, dy = A[i].dy || 0, up = i * 4e12, T0 = M.T.length, n = [0], mine = []; if(!X.ok) continue;
    var L = X.layers.map(function(l){ var k = id.get(l.n); if(k === undefined){ k = M.layers.length; id.set(l.n, k); M.layers.push({n:l.n, c:l.c, on:l.on, ents:0, verts:0, k:l.k}); } return k; });
    X.T.forEach(function(t, j){ var l = L[t.l], k = tk(l, t, dx, dy), old = seen.has(k); if(old) dup++; else { mine.push(k); t.l = l; t.x += dx; t.y += dy; if(t.o !== undefined) t.o += up; M.T.push(t); } n[j + 1] = n[j] + (old ? 0 : 1); });
    X.P.forEach(function(g){
      var l = L[g.l], k = pk(l, g.p, g.f, dx, dy); if(g.f !== 3 && seen.has(k)){ dup++; return; } mine.push(k);
      for(var j = 0; j < g.p.length; j += 2){ g.p[j] += dx; g.p[j + 1] += dy; } g.l = l; if(g.o !== undefined) g.o += up; if(g.f === 3) g.t = T0 + (n[Math.min(g.t, n.length - 1)] || 0);
      M.P.push(g); M.layers[l].verts += g.p.length / 2;
    });
    mine.forEach(function(k){ seen.add(k); }); M.covers = (M.covers || 0) + (X.covers || 0); M.nv += X.nv;
    if(A[i].ex) for(j = 0; j < X.sample.xs.length; j++){ M.sample.xs.push(X.sample.xs[j] + dx); M.sample.ys.push(X.sample.ys[j] + dy); }
    var j; X.P = X.T = null;
  }
  return dup;
}
// Two copies of one object read alike: numbers that are places to a part of a millimetre, the others as they are.
function _dwShKey(step){
  var q = step * 0.7321, at = {x:1, y:1, ax:1, ay:1}, list = {p:1, v:1, cp:1, fp:1, lp:1, p10:1, p11:1, p13:1, p14:1, p15:1}, r = function(v){ return Math.round(v / q); };
  var deep = function(v){ return typeof v === "number" ? r(v) : Array.isArray(v) ? v.map(deep) : v; };
  return function(e){
    if(e.t === "X"){ var M = e.mx || [1, 0, 0, 1, 0, 0], g = e.g || {}, x = 0, y = 0; if(Array.isArray(e.g) && e.v){ x = e.g.indexOf(10); y = e.g.indexOf(20); x = x < 0 ? 0 : Number(e.v[x]) || 0; y = y < 0 ? 0 : Number(e.v[y]) || 0; } return "X|" + e.et + "|" + e.l + "|" + r(M[0] * x + M[2] * y + M[4]) + "|" + r(M[1] * x + M[3] * y + M[5]) + "|" + (Array.isArray(e.v) ? e.v.filter(function(q){ return typeof q === "string" && isNaN(Number(q)); }).join("~") : e.bn || ""); }
    return JSON.stringify(e, function(k, v){
      if(k === "id" || k === "mt" || k === "bn" || k === "hb") return undefined;
      if(at[k] && typeof v === "number") return r(v);
      if(list[k] && Array.isArray(v)) return deep(v);
      return typeof v === "number" ? +v.toPrecision(5) : v;
    });
  };
}
// An object moved, nothing else changed.
function _dwShMove(e, dx, dy){
  var o = Object.assign({}, e), pts = function(a){ return a.map(function(v, i){ return v + (i & 1 ? dy : dx); }); }, at = function(q){ var n = Object.assign({}, q, {x:q.x + dx, y:q.y + dy}); if(n.ax != null){ n.ax += dx; n.ay += dy; } return n; };
  switch(e.t){
    case "X": o.mx = e.mx ? [e.mx[0], e.mx[1], e.mx[2], e.mx[3], e.mx[4] + dx, e.mx[5] + dy] : [1, 0, 0, 1, dx, dy]; return o;
    case "L": case "D": o.p = pts(e.p); return o;
    case "P": case "R": o.v = pts(e.v); return o;
    case "S": o.cp = pts(e.cp); if(e.fp) o.fp = pts(e.fp); return o;
    case "I": o = at(e); if(e.at) o.at = e.at.map(at); return o;
    case "DM": ["p10", "p11", "p13", "p14", "p15"].forEach(function(k){ if(e[k]) o[k] = [e[k][0] + dx, e[k][1] + dy]; }); if(e.bn) o.mt = e.mt ? [e.mt[0], e.mt[1], e.mt[2], e.mt[3], e.mt[4] + dx, e.mt[5] + dy] : [1, 0, 0, 1, dx, dy]; return o;
    case "H": o.lp = (e.lp || []).map(pts); o.fm = (e.fm || []).map(function(F){ return Object.assign({}, F, {x:F.x + dx, y:F.y + dy}); }); return o;
    default: return e.x != null ? at(e) : o;
  }
}
// A line that runs out of the sheet (a frame around a whole row, a road, an axis): the part of it that lies in it. Other objects stay whole.
function _dwShCut(e, a){
  var cut = function(x0, y0, x1, y1){ var t0 = 0, t1 = 1, dx = x1 - x0, dy = y1 - y0, Q = [[-dx, x0 - a[0]], [dx, a[2] - x0], [-dy, y0 - a[1]], [dy, a[3] - y0]]; for(var i = 0; i < 4; i++){ var p = Q[i][0], q = Q[i][1]; if(p === 0){ if(q < 0) return null; } else { var r = q / p; if(p < 0){ if(r > t0) t0 = r; } else if(r < t1) t1 = r; } } return t0 < t1 ? [x0 + dx * t0, y0 + dy * t0, x0 + dx * t1, y0 + dy * t1, t0, t1] : null; };
  if(e.t === "L"){ var c = cut(e.p[0], e.p[1], e.p[2], e.p[3]); return c ? [Object.assign({}, e, {p:c.slice(0, 4)})] : []; }
  if(e.t !== "P" || !e.v || (e.b && e.b.some && e.b.some(function(q){ return q; })) || e.ww) return [e];
  var out = [], run = null, n = e.v.length, z = e.c || e.z, V = e.v, put = function(){ if(run && run.length > 3){ var o = Object.assign({}, e, {v:run, id:e.id + (out.length ? "_c" + out.length : "")}); delete o.c; delete o.z; delete o.b; out.push(o); } run = null; };
  for(var i = 0; i < n - (z ? 0 : 2); i += 2){ var k = (i + 2) % n, s = cut(V[i], V[i + 1], V[k], V[k + 1]); if(!s){ put(); continue; } if(!run || s[4] > 0){ put(); run = [s[0], s[1]]; } run.push(s[2], s[3]); if(s[5] < 1) put(); }
  put(); return out;
}


// ════════════════════════════════════════════════════════════════════════════
//  ON SCREEN: one plan, or a building
// ════════════════════════════════════════════════════════════════════════════
// B (77) holds the file being opened. Here: B.fl = its drawings [{a, nm, k: floor, sys, role: "main"|"over"|"out", mv: {dx, dy, how}}],
// B.what = "one" | "bld", B.bd = {nm, h, out: "own"|"g", mode, at}
const _dwShC = {main:"#E65100", over:"#1565C0", out:"#8D99A6", q:"#C62828"};
function dwShInit(B){
  const on = new Set(B.sc.layers.filter(l => B.keep.has(l.n)).map(l => l.i));
  let L = []; try{ L = dwShFind(B.sc, l => on.has(l)); if(L.length > 1) dwShTitles(B.sc, L); }catch(e){ console.warn("dwShFind", e); L = []; }
  if(L.length < 2){ B.fl = null; B.what = "one"; return; }
  L.forEach((o, i) => { o.no = i + 1; });
  B.fl = L; dwShRoles(B);
  const F = new Set(L.filter(o => o.k !== "" && o.k !== "x").map(o => o.k)), cur = (state.drawings || []).find(d => d.id === B.did) || {};
  B.what = F.size > 1 ? "bld" : "one";
  B.bd = {nm:String(cur.title || "").trim() || String(B.name || "").replace(/\.(dxf|dwg|zip)$/i, ""), h:DW_BLD_H, out:"own", mode:"auto", at:null};
}
// A small file: are there several drawings in it? {S, sc}: the reader with what it found, or null.
async function dwShLook(file){
  const f = file.blob || file; if(!f || typeof f.slice !== "function") return null; const S = dwBigSession(() => {});
  try{
    const sc = await S.run("scan", {file:f}), on = new Set(sc.layers.filter(l => l.on && !/^(defpoints|viewport|vports?)$/i.test(l.n)).map(l => l.i));
    if(dwShFind(sc, l => on.has(l)).length > 1) return {S, sc};
  }catch(e){}
  S.end(); return null;
}
const _dwShNum = k => k === "r" ? 1000 : k === "o" ? -1000 : typeof k === "number" ? k : parseFloat(k) || 0;
const _dwShOf = (B, k) => B.fl.filter(o => o.k === k);
// Of the sheets of one floor: which is the plan, and which lie over it.
function dwShRoles(B, only){
  const K = [...new Set(B.fl.map(o => o.k))];
  K.forEach(k => {
    if(only !== undefined && k !== only) return; const L = _dwShOf(B, k); if(k === "" || k === "x"){ L.forEach(o => { o.role = "out"; }); return; }
    const top = Math.max(...L.map(o => o.w)) || 1, pt = o => (o.sys === "arch" ? 100 : !o.sys ? 60 : DW_SH_ELV.has(o.sys) ? 40 : 20) + 10 * o.w / top + (o.fr ? 1 : 0);
    let m = L.find(o => o.own === "main") || L.filter(o => o.own !== "out" && o.own !== "over").sort((a, b) => pt(b) - pt(a))[0] || L.find(o => o.own !== "out") || null; const has = new Set([m && m.sys]);
    L.forEach(o => { if(o === m){ o.role = "main"; return; } if(o.own && o.own !== "main"){ o.role = o.own; if(o.role === "over") has.add(o.sys); return; } o.role = DW_SH_ELV.has(o.sys) && !has.has(o.sys) ? "over" : "out"; if(o.role === "over") has.add(o.sys); });
  });
}
// The floors as they will be made, the highest first: [{k, nm, lb, main, over:[…]}]
function dwShFloors(B){
  const K = [...new Set(B.fl.filter(o => o.role === "main").map(o => o.k))].sort((a, b) => _dwShNum(b) - _dwShNum(a));
  return K.map(k => ({k, nm:dwShFloorNm(k), lb:/^\d+-\d+$/.test(String(k)) ? String(k) : dwShFloorLb(k), main:B.fl.find(o => o.k === k && o.role === "main"), over:B.fl.filter(o => o.k === k && o.role === "over")}));
}
function _dwShSeg(B){
  if(!B.fl) return ""; const n = new Set(B.fl.filter(o => o.k !== "" && o.k !== "x" && o.k !== "o").map(o => o.k)).size;
  return `<div class="sh-ask"><b>This file holds ${B.fl.length} drawings side by side</b><div class="sh-seg" role="radiogroup" aria-label="What to make of it">
    <button type="button" role="radio" aria-checked="${B.what === "bld"}" class="${B.what === "bld" ? "on" : ""}" onclick="dwShWhat('bld')"><b>A building</b><span>${n > 1 ? `${n} floors found, each its own drawing` : "each floor its own drawing"}</span></button>
    <button type="button" role="radio" aria-checked="${B.what !== "bld"}" class="${B.what !== "bld" ? "on" : ""}" onclick="dwShWhat('one')"><b>One plan</b><span>one of them, or the whole file</span></button></div></div>`;
}
window.dwShWhat = function(v){ const B = _dwBig; if(!B || !B.fl) return; B.what = v; dwBigPanel(); };
const _dwShTitle = o => `${o.no}${o.sys ? " \u00B7 " + dwShSys(o.sys) : ""}`;
function dwShPanel(){
  const B = _dwBig, sc = B.sc, U = Object.keys(DW_UNITS), M = typeof dwMissOf === "function" ? dwMissOf(sc) : [];
  const d = (state.drawings || []).find(x => x.id === B.did), used = d && !_dwShFree(d);
  dwSheet(`${dwSheetHead(B.x.fromDwg ? "Import DWG" : "Import DXF", B.name)}
  <div class="dw-body" id="bgBody">
    ${_dwShSeg(B)}
    ${sc.short ? `<div class="dw-warn">This file ends in the middle: it was not saved or copied to its end, so part of the drawing is missing. Copy it to the phone again if you can.</div>` : ""}
    ${B.x.warn ? `<div class="dw-note">The DWG reader noted small problems in this file (code ${B.x.warn}); check the drawings after importing them.</div>` : ""}
    <canvas id="bgMap" class="bg-map" role="img" aria-label="Map of the file. Tap a drawing to find it in the list"></canvas>
    <div class="dw-2"><div><label class="dw-lbl">Name of the building</label><input value="${escapeHtml(B.bd.nm)}" maxlength="100" oninput="_dwBig.bd.nm=this.value"></div>
      <div><label class="dw-lbl">Floor to floor, metres</label><input inputmode="decimal" value="${B.bd.h}" oninput="dwShHt(this.value)"></div></div>
    ${used ? `<div class="dw-note">The drawing you started from holds work already. It stays as it is, and the building is made beside it.</div>` : d && d.bg && d.bg.fid ? `<div class="dw-note">The plan now in this drawing is replaced.</div>` : ""}
    <div id="shList"></div>
    ${dwMissHTML(M)}
    <details class="sh-more" ${B.bd.more ? "open" : ""} ontoggle="_dwBig&&(_dwBig.bd.more=this.open)"><summary>Units, layers and detail</summary>
    <label class="dw-lbl">Drawing units</label>
    <select id="bgUnit" onchange="_dwBigSet('unit',this.value)">${U.map(u => `<option value="${u}" ${u === B.unit ? "selected" : ""}>${DW_UNITS[u].lb}</option>`).join("")}</select>
    <div class="dw-note" id="bgSize"></div>
    <label class="dw-lbl">How to keep them</label>
    <select onchange="dwShMode(this.value)">${[["auto", "The best a phone can move, floor by floor"], ["cad", "Objects you can edit"], ["out", "Outlines"], ["light", "Light outlines"]].map(q => `<option value="${q[0]}" ${q[0] === B.bd.mode ? "selected" : ""}>${q[1]}</option>`).join("")}</select>
    ${_dwBigLayHTML(B)}
    <label class="dw-chk"><input type="checkbox" ${B.texts ? "checked" : ""} onchange="_dwBigSet('texts',this.checked)"> Keep texts (room names, labels)</label>
    <label class="dw-chk"><input type="checkbox" ${B.hatch ? "checked" : ""} onchange="_dwBigSet('hatch',this.checked)"> Keep hatches (editable objects only)</label>
    <label class="dw-lbl">Colours</label>
    <select onchange="_dwBigSet('col',this.value)"><option value="color" ${B.col === "color" ? "selected" : ""}>AutoCAD colours, as in the file</option><option value="gray" ${B.col === "gray" ? "selected" : ""}>Grey, so devices stand out</option></select>
    </details>
  </div>
  <div class="bg-verdict" id="bgVerdict" aria-live="polite"></div>
  <div class="dw-ft"><button class="btn btn-secondary" onclick="dwBigDrop()">Cancel</button><button class="btn btn-primary" id="bgGo" onclick="dwShNext()">Next: line up the floors</button></div>`, {sticky:true, wide:true});
  const x = document.querySelector("#dwSheet .dw-x"); if(x) x.setAttribute("onclick", "dwBigDrop()");
  _dwBigMapOn(); dwShFresh();
}
window.dwShHt = function(v){ const n = typeof _tpNum === "function" ? _tpNum(v) : parseFloat(v); if(_dwBig && n >= 2 && n <= 20) _dwBig.bd.h = dwRound(n, 2); };
window.dwShMode = function(v){ if(_dwBig) _dwBig.bd.mode = v; dwShFresh(); };
// The floors a sheet can be given.
function _dwShPick(B, o){
  const K = new Set([-3, -2, -1, 0, 0.5, "r", "o", "x"]); for(let i = 1; i <= Math.max(6, ...B.fl.map(q => typeof q.k === "number" ? q.k + 2 : 0)); i++) K.add(i); B.fl.forEach(q => { if(/^\d+-\d+$/.test(String(q.k))) K.add(q.k); });
  const L = [...K].sort((a, b) => (a === "x") - (b === "x") || _dwShNum(b) - _dwShNum(a));
  return `<select aria-label="Floor of drawing ${o.no}" class="${o.k === "" ? "ask" : ""}" onchange="dwShSet(${o.no - 1},this.value)">${o.k === "" ? `<option value="" selected>Choose a floor</option>` : ""}${L.map(k => `<option value="${k}" ${k === o.k ? "selected" : ""}>${dwShFloorNm(k)}</option>`).join("")}</select>`;
}
function _dwShRow(B, o, many){
  const sure = o.role !== "over" || !o.mv || o.mv.how === "lines" || o.mv.how === "sheet" || o.mv.how === "hand";
  return `<div class="sh-row${B.bd.at === o.no ? " hot" : ""}" id="shR${o.no}"><canvas class="sh-th" data-i="${o.no - 1}" width="1" height="1" onclick="dwShSee(${o.no - 1})" role="button" aria-label="Show drawing ${o.no} on the map"></canvas>
    <div class="sh-m"><b>${escapeHtml(_dwShTitle(o))}</b><span>${escapeHtml(o.nm || "No title found")}</span>
    <div class="sh-s">${_dwShPick(B, o)}${many && o.k !== "" && o.k !== "x" ? `<select aria-label="What drawing ${o.no} is for" onchange="dwShRole(${o.no - 1},this.value)"><option value="main" ${o.role === "main" ? "selected" : ""}>The plan</option><option value="over" ${o.role === "over" ? "selected" : ""}>Over the plan</option><option value="out" ${o.role === "out" ? "selected" : ""}>Leave out</option></select>` : ""}</div>${sure ? "" : `<em>Does not line up with the plan: check it in the next step</em>`}</div></div>`;
}
function dwShFresh(){
  const B = _dwBig, el = document.getElementById("shList"); if(!B || !B.fl || !el) return;
  const F = dwShFloors(B), Q = _dwShOf(B, ""), X = _dwShOf(B, "x"), up = (DW_UNITS[B.unit] || DW_UNITS.mm).upm;
  const box = (h, L, sub, cls) => `<div class="sh-fl ${cls || ""}"><div class="sh-h"><b>${h}</b><span>${sub}</span></div>${L}</div>`;
  el.innerHTML = (Q.length ? box("Which floor are these?", Q.map(o => _dwShRow(B, o, false)).join("") + (Q.length > 1 ? `<button type="button" class="btn btn-sm btn-secondary sh-fill" onclick="dwShFill()">Fill in the floors in this order</button>` : ""), `${Q.length} without a title that says it: they stay out until you choose`, "ask") : "") +
    F.map(f => { const L = _dwShOf(B, f.k).sort((a, b) => (b.role === "main") - (a.role === "main") || (b.role === "over") - (a.role === "over") || a.no - b.no);
      return box(f.nm, L.map(o => _dwShRow(B, o, L.length > 1)).join("") + (f.k === "o" && F.some(q => q.k === 0) ? `<label class="dw-chk"><input type="checkbox" ${B.bd.out === "g" ? "checked" : ""} onchange="dwShOut(this.checked)"> Put it around the ground floor, in the same drawing</label>` : ""), f.k === "o" ? (B.bd.out === "g" ? "drawn with the ground floor" : "a drawing of its own beside the building") : f.over.length ? `${f.over.length + 1} drawings, one over the other` : L.length > 1 ? `${L.length - 1} left out` : ""); }).join("") +
    (X.length ? `<details class="sh-more"><summary>Left out: ${X.length} without a plan</summary>${X.map(o => _dwShRow(B, o, false)).join("")}</details>` : "");
  const E = F.map(f => _dwShEst(B, f)), v = E.reduce((s, q) => s + q.e.v, 0), mb = E.reduce((s, q) => s + q.e.mb, 0), V = document.getElementById("bgVerdict"), go = document.getElementById("bgGo"), n = F.filter(f => f.k !== "o").length, slow = E.some(q => q.r > 1);
  V.className = "bg-verdict r" + (slow ? 1 : 0); go.disabled = !F.length || !B.keep.size;
  V.textContent = !B.keep.size ? "Keep at least one layer." : !F.length ? "Give at least one drawing a floor." : `${n} floor${n === 1 ? "" : "s"}${F.some(f => f.k === "o") && B.bd.out !== "g" ? " and the outside area" : ""}, about ${_dwK(v)} points and ${_dwMB(Math.max(mb, 52429))} MB in all.${Q.length ? ` ${Q.length} drawing${Q.length === 1 ? " has" : "s have"} no floor yet.` : ""}${slow ? " The fullest floors come in lighter, so a phone can move them." : ""}`;
  const a = F.length ? F[F.length - 1].main.a : B.fl[0].a, z = document.getElementById("bgSize"); if(z){ const w = (a[2] - a[0]) / up, h = (a[3] - a[1]) / up; z.textContent = `In ${(DW_UNITS[B.unit] || DW_UNITS.mm).lb.toLowerCase()} one drawing is about ${dwFmtLen(w)} \u00D7 ${dwFmtLen(h)} m.` + (w > 3000 || h > 3000 ? " That is very large, check the units." : w < 2 && h < 2 ? " That is very small, check the units." : ""); }
  _dwShThumbs(B); _dwBigMapDraw();
}
window.dwShSet = function(i, v){ const B = _dwBig, o = B && B.fl[i]; if(!o) return; const was = o.k; o.k = v === "" || v === "r" || v === "o" || v === "x" || /^\d+-\d+$/.test(v) ? v : Number(v); delete o.own; o.mv = null; B.bd.at = o.no; dwShRoles(B, was); dwShRoles(B, o.k); dwShFresh(); };
window.dwShRole = function(i, v){ const B = _dwBig, o = B && B.fl[i]; if(!o) return; if(v === "main") _dwShOf(B, o.k).forEach(q => { if(q.own === "main" || q.role === "main") q.own = "over"; }); o.own = v; dwShRoles(B, o.k); _dwShOf(B, o.k).forEach(q => { q.mv = null; }); dwShFresh(); };
window.dwShOut = function(on){ if(_dwBig){ _dwBig.bd.out = on ? "g" : "own"; dwShFresh(); } };
window.dwShSee = function(i){ const B = _dwBig; if(!B) return; B.bd.at = i + 1; document.querySelectorAll(".sh-row").forEach(r => r.classList.toggle("hot", r.id === "shR" + (i + 1))); _dwBigMapDraw(); const m = document.getElementById("bgMap"); if(m && m.scrollIntoView) m.scrollIntoView({block:"nearest", behavior:"smooth"}); };
// a tap on the map
function dwShTap(i){ const B = _dwBig; B.bd.at = i + 1; dwShFresh(); const r = document.getElementById("shR" + (i + 1)); if(!r) return; const h = r.closest("details"); if(h) h.open = true; r.scrollIntoView({block:"center", behavior:"smooth"}); }
// Those without a title: the floors that are still free, from the lowest up, in the order they stand in the file.
window.dwShFill = function(){
  const B = _dwBig, Q = _dwShOf(B, ""), has = new Set(B.fl.map(o => o.k)); let k = has.has(0) || has.has(-1) ? 0 : 0;
  Q.forEach(o => { while(has.has(k)) k++; o.k = k; has.add(k); }); dwShRoles(B); dwShFresh(); toast("Check the floors: they follow the order in the file", 4000);
};
// What one floor comes to, and the way it is kept.
function _dwShEst(B, f){
  const one = a => _dwBigEst(Object.assign({}, B, {area:a, ext:a})), E = one(f.main.a), m = {cad:{v:0, n:0, mb:0}, out:{v:0, n:0, mb:0}, light:{v:0, n:0, mb:0}};
  Object.keys(m).forEach(k => { m[k] = Object.assign({}, E.m[k]); }); let vl = E.vl;
  f.over.forEach(o => { const q = one(o.a); vl += q.vl * 0.3; Object.keys(m).forEach(k => { m[k].v += q.m[k].v * 0.3; m[k].n += q.m[k].n * 0.3; m[k].mb += q.m[k].mb * 0.3; }); });      // most of it repeats the plan
  const b = _dwBigBest(B, {m, vl}), mode = B.bd.mode === "auto" ? b.best : B.bd.mode; return {e:m[mode], mode, r:b.R[mode], min:E.min, tol:B.tol};
}
function _dwShThumbs(B){
  const L = [...document.querySelectorAll("#shList .sh-th")]; if(!L.length) return; const sc = B.sc, S = sc.seg, N = sc.lay.length, dpr = Math.min(2, window.devicePixelRatio || 1);
  if(!B.shT){ B.shT = B.fl.map(() => []); const A = B.fl.map(o => [o.a[0] - sc.ox, o.a[1] - sc.oy, o.a[2] - sc.ox, o.a[3] - sc.oy]);
    for(let i = 0; i < N; i++){ const x = (S[4 * i] + S[4 * i + 2]) / 2, y = (S[4 * i + 1] + S[4 * i + 3]) / 2; for(let k = 0; k < A.length; k++){ const a = A[k]; if(x >= a[0] && x <= a[2] && y >= a[1] && y <= a[3]){ B.shT[k].push(i); break; } } } }
  L.forEach(cv => {
    const k = +cv.dataset.i, o = B.fl[k], w = cv.clientWidth || 84, h = cv.clientHeight || 60, a = o.a, z = Math.min((w - 6) / (a[2] - a[0]), (h - 6) / (a[3] - a[1])), ids = B.shT[k], st = Math.max(1, Math.floor(ids.length / 2500)); cv.width = w * dpr; cv.height = h * dpr;
    const g = cv.getContext("2d"); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h); g.strokeStyle = getComputedStyle(cv).color; g.lineWidth = 0.6; g.globalAlpha = 0.75; g.beginPath(); const x0 = w / 2 - z * (a[0] + a[2]) / 2, y0 = h / 2 + z * (a[1] + a[3]) / 2;
    for(let q = 0; q < ids.length; q += st){ const i = 4 * ids[q]; g.moveTo((S[i] + sc.ox) * z + x0, y0 - (S[i + 1] + sc.oy) * z); g.lineTo((S[i + 2] + sc.ox) * z + x0, y0 - (S[i + 3] + sc.oy) * z); } g.stroke();
  });
}

// ── how the floors lie over each other ───────────────────────────────────────
function _dwShRef(B){ const F = dwShFloors(B).map(f => f.main), n = F.filter(o => typeof o.k === "number"); return n.find(o => o.k === 0) || n.filter(o => o.k > 0).sort((a, b) => a.k - b.k)[0] || n[0] || F.find(o => o.k !== "o") || F[0]; }
// the sheet that one lies over: a sheet of the same floor over its plan, a floor over the ground floor
function _dwShOver(B, o){ if(o.role === "over") return B.fl.find(q => q.k === o.k && q.role === "main"); const r = _dwShRef(B); return o === r ? null : r; }
function _dwShLine(B, o){
  const t = _dwShOver(B, o); if(!t){ o.mv = {dx:0, dy:0, how:"ref", t:0}; return; }
  if(o.mv && o.mv.t === t.no) return;
  const on = B.idxOn || (B.idxOn = new Set(B.sc.layers.filter(l => B.keep.has(l.n)).map(l => l.i))), up = (DW_UNITS[B.unit] || DW_UNITS.mm).upm;
  let r = null; try{ r = dwShAlign(B.sc, t.a, o.a, l => on.has(l), up); }catch(e){ r = null; }
  const w = q => q.a[2] - q.a[0], h = q => q.a[3] - q.a[1], same = o.fr && t.fr && Math.abs(w(o) - w(t)) < 0.03 * w(t) && Math.abs(h(o) - h(t)) < 0.03 * h(t), by = {dx:t.a[0] - o.a[0], dy:t.a[1] - o.a[1]};
  o.mv = r && r.ok ? {dx:r.dx, dy:r.dy, s:r.s, how:"lines"} : same ? {dx:by.dx, dy:by.dy, s:0, how:"sheet"} : r ? {dx:r.dx, dy:r.dy, s:r.s, how:"guess"} : {dx:(t.a[0] + t.a[2] - o.a[0] - o.a[2]) / 2, dy:(t.a[1] + t.a[3] - o.a[1] - o.a[3]) / 2, s:0, how:"none"};
  o.mv.t = t.no; o.mv.by = by; o.mv.auto = [o.mv.dx, o.mv.dy, o.mv.how];
}
window.dwShNext = async function(){
  const B = _dwBig; if(!B || !B.fl) return; const F = dwShFloors(B); if(!F.length) return toast("Give at least one drawing a floor");
  if(!String(B.bd.nm || "").trim()) return toast("Give the building a name");
  const L = _dwShLines(B); if(!L.length) return dwShImport(); B.idxOn = null;
  dwBusy("Lining up the floors", "Looking for the lines they share…");
  for(let i = 0; i < L.length; i++){ await new Promise(r => setTimeout(r, 0)); if(_dwBig !== B) return; dwBusyMsg(`${i + 1} of ${L.length}\u2026`); _dwShLine(B, L[i]); }
  const q = L.find(o => o.mv.how === "guess" || o.mv.how === "none") || L.find(o => o.mv.how === "sheet") || L[0]; B.bd.ln = q.no; B.bd.z = 1; B.bd.step = 0.1; L.forEach(o => { o.lr = _dwShBad(o) ? 0 : o.mv.how === "sheet" ? 1 : 2; }); dwShLinePanel();
};
// the sheets that have a place to check: every floor but the first one, and what lies over a plan
function _dwShLines(B){ const r = _dwShRef(B); return dwShFloors(B).slice().reverse().flatMap(f => (f.main === r || (f.k === "o" && B.bd.out !== "g") ? [] : [f.main]).concat(f.over)); }
const _dwShLn = (B, o) => (o.k === "o" ? "OUT" : /-/.test(String(o.k)) && typeof o.k !== "number" ? o.k : dwShFloorLb(o.k)) + (o.role === "over" ? " \u00B7 " + (dwShSys(o.sys) || o.no) : "");
const _dwShBad = o => o.mv && (o.mv.how === "guess" || o.mv.how === "none");
function dwShLinePanel(){
  const B = _dwBig, L = _dwShLines(B).slice().sort((p, q) => (p.lr == null ? 2 : p.lr) - (q.lr == null ? 2 : q.lr)), o = B.fl[B.bd.ln - 1], t = _dwShOver(B, o), m = o.mv, up = (DW_UNITS[B.unit] || DW_UNITS.mm).upm;
  const say = {lines:"The lines of both agree.", sheet:"Too few lines agree, so it lies by the corner of its border. Look at stairs and columns.", guess:"This is only a guess. Move it until stairs and columns meet.", none:"Nothing in common was found. Move it to its place.", hand:"Placed by you."}[m.how] || "";
  dwSheet(`${dwSheetHead("Line up the floors", B.bd.nm)}<div class="dw-body" id="shLine">
    <div class="bg-chips">${L.map(q => `<button type="button" class="${q === o ? "on" : ""}" onclick="dwShLn(${q.no})">${_dwShBad(q) ? "\u26A0 " : q.mv.how === "sheet" ? "? " : "\u2713 "}${escapeHtml(_dwShLn(B, q))}</button>`).join("")}</div>
    <canvas id="shCv" class="sh-cv" role="img" aria-label="One floor over the other"></canvas>
    <div class="sh-key"><span><i style="background:#8D99A6"></i>${escapeHtml(_dwShLn(B, t))}</span><span><i style="background:#E65100"></i>${escapeHtml(_dwShLn(B, o))}</span><button type="button" aria-label="Smaller" onclick="dwShZoom(.7)">\u2212</button><button type="button" aria-label="Larger" onclick="dwShZoom(1.43)">+</button></div>
    <div class="${_dwShBad(o) ? "dw-warn" : "dw-note"}">${say}${m.how === "lines" ? "" : " Drag it on the picture, or use the arrows."}</div>
    <div class="sh-nud"><button type="button" aria-label="Left" onclick="dwShNud(-1,0)">\u25C0</button><button type="button" aria-label="Up" onclick="dwShNud(0,1)">\u25B2</button><button type="button" aria-label="Down" onclick="dwShNud(0,-1)">\u25BC</button><button type="button" aria-label="Right" onclick="dwShNud(1,0)">\u25B6</button>
      <select aria-label="Step" onchange="_dwBig.bd.step=+this.value">${[[1, "1 m"], [0.1, "10 cm"], [0.01, "1 cm"]].map(q => `<option value="${q[0]}" ${q[0] === B.bd.step ? "selected" : ""}>${q[1]}</option>`).join("")}</select></div>
    <div class="sh-nud">${o.fr && t.fr ? `<button type="button" class="tx" onclick="dwShBy('sheet')">By the border</button>` : ""}<button type="button" class="tx" onclick="dwShBy('auto')">As found</button></div>
  </div><div class="dw-ft"><button class="btn btn-secondary" onclick="dwBigPanel()">Back</button><button class="btn btn-primary" onclick="dwShImport()">Make the building</button></div>`, {sticky:true, wide:true});
  const x = document.querySelector("#dwSheet .dw-x"); if(x) x.setAttribute("onclick", "dwBigDrop()");
  _dwShCvOn(); _dwShCvDraw();
}
window.dwShLn = function(no){ _dwBig.bd.ln = no; _dwBig.bd.z = 1; _dwBig.bd.pan = null; dwShLinePanel(); };
window.dwShZoom = function(f){ const D = _dwBig.bd; D.z = Math.max(0.5, Math.min(40, (D.z || 1) * f)); _dwShCvDraw(); };
window.dwShNud = function(x, y){ const B = _dwBig, o = B.fl[B.bd.ln - 1], s = B.bd.step * (DW_UNITS[B.unit] || DW_UNITS.mm).upm; o.mv.dx += x * s; o.mv.dy += y * s; const re = o.mv.how !== "hand"; o.mv.how = "hand"; re ? dwShLinePanel() : _dwShCvDraw(); };
window.dwShBy = function(k){ const B = _dwBig, m = B.fl[B.bd.ln - 1].mv; if(k === "sheet"){ m.dx = m.by.dx; m.dy = m.by.dy; m.how = "hand"; } else { m.dx = m.auto[0]; m.dy = m.auto[1]; m.how = m.auto[2]; } dwShLinePanel(); };
function _dwShCvV(B, cv){ const o = B.fl[B.bd.ln - 1], a = _dwShOver(B, o).a, w = cv.clientWidth || 300, h = cv.clientHeight || 260, D = B.bd, k = Math.min((w - 12) / (a[2] - a[0]), (h - 12) / (a[3] - a[1])) * (D.z || 1), c = D.pan || [(a[0] + a[2]) / 2, (a[1] + a[3]) / 2]; return {w, h, k, x:w / 2 - k * c[0], y:h / 2 + k * c[1]}; }
function _dwShCvDraw(){
  const B = _dwBig, cv = document.getElementById("shCv"); if(!B || !cv) return; const o = B.fl[B.bd.ln - 1], t = _dwShOver(B, o), v = _dwShCvV(B, cv), dpr = Math.min(3, window.devicePixelRatio || 1), sc = B.sc, S = sc.seg;
  if(cv.width !== Math.round(v.w * dpr) || cv.height !== Math.round(v.h * dpr)){ cv.width = Math.round(v.w * dpr); cv.height = Math.round(v.h * dpr); }
  const g = cv.getContext("2d"); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, v.w, v.h); if(!B.shT) _dwShThumbs(B);
  const draw = (q, dx, dy, c, lw) => { const ids = B.shT[q.no - 1], st = Math.max(1, Math.floor(ids.length / 9000)); g.strokeStyle = c; g.lineWidth = lw; g.beginPath(); for(let z = 0; z < ids.length; z += st){ const i = 4 * ids[z], l = B.idx.get(sc.lay[ids[z]]); if(l && !B.keep.has(l.n)) continue; g.moveTo((S[i] + sc.ox + dx) * v.k + v.x, v.y - (S[i + 1] + sc.oy + dy) * v.k); g.lineTo((S[i + 2] + sc.ox + dx) * v.k + v.x, v.y - (S[i + 3] + sc.oy + dy) * v.k); } g.stroke(); };
  draw(t, 0, 0, "#8D99A6", 1.6); g.globalAlpha = 0.85; draw(o, o.mv.dx, o.mv.dy, "#E65100", 0.8); g.globalAlpha = 1;
}
function _dwShCvOn(){
  const cv = document.getElementById("shCv"); if(!cv) return; const P = new Map(); let d0 = 0, z0 = 1, how = "";
  cv.style.touchAction = "none";
  cv.onpointerdown = ev => { ev.preventDefault(); try{ cv.setPointerCapture(ev.pointerId); }catch(e){} P.set(ev.pointerId, [ev.clientX, ev.clientY]); how = _dwBig.fl[_dwBig.bd.ln - 1].mv.how; if(P.size === 2){ const [a, b] = [...P.values()]; d0 = Math.hypot(a[0] - b[0], a[1] - b[1]); z0 = _dwBig.bd.z || 1; } };
  cv.onpointermove = ev => {
    const B = _dwBig, p = P.get(ev.pointerId); if(!B || !p) return; const v = _dwShCvV(B, cv), dx = (ev.clientX - p[0]) / v.k, dy = -(ev.clientY - p[1]) / v.k; P.set(ev.pointerId, [ev.clientX, ev.clientY]);
    if(P.size === 2){ const [a, b] = [...P.values()], r = cv.getBoundingClientRect(), c = [(v.w / 2 - v.x) / v.k, (v.y - v.h / 2) / v.k]; B.bd.pan = [c[0] - dx / 2, c[1] - dy / 2]; B.bd.z = Math.max(0.5, Math.min(40, z0 * Math.hypot(a[0] - b[0], a[1] - b[1]) / (d0 || 1))); }
    else { const m = B.fl[B.bd.ln - 1].mv; m.dx += dx; m.dy += dy; m.how = "hand"; }
    _dwShCvDraw();
  };
  cv.onpointerup = cv.onpointercancel = ev => { P.delete(ev.pointerId); const B = _dwBig; if(B && !P.size && how !== "hand" && B.fl[B.bd.ln - 1].mv.how === "hand") dwShLinePanel(); };
}

// ── making the building ──────────────────────────────────────────────────────
// Nothing drawn yet: this drawing can become a floor.
function _dwShFree(d){ return !dwBldOf(d) && !Object.keys(d).some(k => Array.isArray(d[k]) && d[k].length && !["revs", "covShow", "org"].includes(k)); }
const DW_SH_EDV = 900000;             // a floor of up to this many points stays editable: only then can its devices become Gir\u00EAk's
window.dwShImport = async function(){
  const B = _dwBig; if(!B || B.busy || !B.fl) return;
  const D = B.bd, U = DW_UNITS[B.unit] || DW_UNITS.mm, up = U.upm, all = dwShFloors(B).slice().reverse(), g = all.find(f => f.k === 0), F = all.filter(f => !(f.k === "o" && D.out === "g" && g));
  all.forEach(f => [f.main].concat(f.over).forEach(o => { if(!o.mv) _dwShLine(B, o); }));
  const own = f => [f.main].concat(f.over).map((o, i) => ({o, dx:i ? o.mv.dx : 0, dy:i ? o.mv.dy : 0}));
  if(g && D.out === "g"){ const q = all.find(f => f.k === "o"); if(q){ const m = q.main.mv; g.around = own(q).map((x, i) => ({o:x.o, dx:x.dx + m.dx, dy:x.dy + m.dy, ex:1})); } }
  const nm = String(D.nm || "").trim(), made = [], put = [], lay = B.sc.layers, wgt = new Map(); lay.forEach(l => wgt.set(l.i, l));
  // a sheet over another leaves its own border and title block behind
  const edge = o => [..._dwShEdge(B.sc, o.a)].filter(i => { let n = 0, z = 0; (B.shT ? B.shT[o.no - 1] : []).forEach(q => { n++; if(B.sc.lay[q] === i) z++; }); return z < 0.2 * (n || 1); }).map(i => (wgt.get(i) || {}).n).filter(Boolean);
  if(!B.shT) _dwShThumbs(B);
  B.busy = true; try{ localStorage.setItem(DW_BIG_MARK, B.name + "|" + B.size); }catch(e){}
  _dwBigBar("Making the building", B.name);
  const clear = () => { put.forEach(f => { try{ dwFileDel(f.fid, f.parts); }catch(e){} }); try{ localStorage.removeItem(DW_BIG_MARK); }catch(e){} };
  try{
    for(let n = 0; n < F.length; n++){
      const f = F[n], L = own(f).concat(f.around || []), areas = L.map((q, i) => ({a:q.o.a, dx:q.dx, dy:q.dy, ex:q.ex || 0, drop:i ? edge(q.o) : []})), E = _dwShEst(B, f); let mode = E.mode, r = null;
      B.stage = `${f.nm}, ${n + 1} of ${F.length}`;
      for(;;){
        r = await B.S.run("load", {keep:[...B.keep], areas, mode, texts:B.texts, hatch:B.hatch, fine:false, maxV:DW_BIG_MAXV, maxE:DW_BIG_MAXE, maxB:3e8, tol:E.tol, min:E.min, goal:DW_BIG_LIGHT, clip:true, top:up * 1.2, step:up / 1000});
        if(_dwBig !== B) throw Object.assign(new Error("cancel"), {dw:"cancel"});
        if(r.none) break; const rank = r.full ? 2 : _dwBigRank(r.mode, {v:r.nv, n:r.n, mb:r.data.length}), next = mode === "cad" ? "out" : mode === "out" ? "light" : "";
        if(next && (rank === 2 || (mode === "cad" && r.wide > 0) || (rank === 1 && D.mode === "auto" && !(mode === "cad" && r.nv <= DW_SH_EDV)))){ mode = next; r = null; continue; }
        if(rank === 2) throw Object.assign(new Error("toomuch"), {dw:"toomuch"});
        break;
      }
      if(!r || r.none){ made.push({f, none:1}); continue; }
      const t = document.getElementById("bgMsg"); if(t) t.textContent = `${B.stage}: saving ${_dwMB(r.data.length)} MB\u2026`;
      const file = await dwFilePut(r.data, {did:B.did, kind:"bg", enc:r.enc}); put.push(file); if(_dwBig !== B) throw Object.assign(new Error("cancel"), {dw:"cancel"});
      const bg = {kind:"dxf", fid:file.fid, parts:file.parts, enc:file.enc, bytes:file.bytes, name:B.name, ext:r.ext, layers:r.L.map(l => ({n:l[0], c:l[1]})), units:B.unit, ver:r.hdr.ver || "", at:dwNow(), by:dwMe(), nw:1};
      if(r.mode === "cad"){ bg.cad = 2; bg.n = r.n; } const ms = dwMissOf(B.sc); if(ms.length) bg.miss = _dwShMiss(ms);
      made.push({f, bg, org:r.o, mode:r.mode, nv:r.nv, n:r.n}); r.data = "";
    }
    B.S.end();
    const M = made.filter(q => q.bg); if(!M.length) throw Object.assign(new Error("empty"), {dw:"empty"});
    dwBusy("Making the building", "Saving the floors\u2026");
    const res = await _dwShDocs(B, M, nm, up);
    try{ localStorage.removeItem(DW_BIG_MARK); }catch(e){}
    if(_dwBig === B) _dwBig = null;
    _dwShDone(res, made, D.mode);
  }catch(e){
    if(!B._kept) clear(); if(_dwBig !== B) return; B.busy = false;
    const dead = B.S.over; if(dead) _dwBig = null; _dwBigFail(e, !dead && e.dw !== "mem");
  }
};
const _dwShMiss = R => R.slice(0, 14).map(r => r[2] && r[2].length ? {k:r[0], n:r[1], s:r[2].slice(0, 12).map(s => String(s).slice(0, 60))} : {k:r[0], n:r[1]});
// The drawings of the floors: the one the import started from becomes the ground floor when nothing is drawn in it.
async function _dwShDocs(B, M, nm, up){
  const cur = (state.drawings || []).find(d => d.id === B.did), free = !!cur && _dwShFree(cur), id = dwId("bl"), now = dwNow(), me = dwMe(), ref = _dwShRef(B), D = B.bd;
  const keep = ["project", "client", "area", "site", "paper", "scale", "sym", "txt", "north", "covStd", "covTh", "slack", "slackRef"], base = {v:1, rev:"0", status:"draft", scale:-1, sym:6, txt:2.2, north:0, paper:"A1", covStd:"iec2025", covShow:DW_COV_STD.iec2025.def.slice(), covTh:1.6, slack:10}; if(cur && cur.symS){ base.sym = cur.symS[0]; base.txt = cur.symS[1]; } if(cur) keep.forEach(k => { if(cur[k] !== undefined && k !== "north" && !(cur.symS && (k === "sym" || k === "txt"))) base[k] = dwClone(cur[k]); });
  let no = free ? String(cur.sheetNo || "") : ""; if(!no) no = await dwAutoNumber(Object.assign({}, base, {id:""}));
  // the order of the floors: basements below the ground floor, a mezzanine between it and the first
  const L = []; M.forEach(q => { const k = q.f.k, m = /^(\d+)-(\d+)$/.exec(String(k)); if(m && typeof k !== "number") for(let i = +m[1]; i <= +m[2]; i++) L.push({q, k:i}); else L.push({q, k}); });
  const mz = L.some(x => x.k === 0.5), top = Math.max(0, ...L.filter(x => typeof x.k === "number").map(x => x.k)) + (mz ? 1 : 0), out = [];
  const seen = new Set(); L.forEach(x => {
    if(x.k !== "o" && seen.has(x.k)) return; seen.add(x.k); const o = x.q.f.main, lb = dwShFloorLb(x.k), t = dwShFloorNm(x.k), d = Object.assign(dwClone(base), {id:dwId("dwg"), title:`${nm} \u2014 ${t}`, sheetNo:`${no}-${lb}`, lvl:lb, upm:up, units:B.unit, org:x.q.org, bg:dwClone(x.q.bg), bgMode:B.col, items:[], cables:[], zones:[], notes:[], revs:[], createdAt:now, createdBy:me, updatedAt:now, updatedBy:me});
    if(x.k !== "o"){ d.bld = {id, nm, no, i:x.k === "r" ? top + 1 : x.k === 0.5 ? 1 : x.k > 0 && mz ? x.k + 1 : x.k, lb, h:x.k === "r" ? 2.8 : D.h, st:DW_BLD_ST}; if(x.k === "r") d.bld.rf = 1; const m = o === ref ? null : o.mv; if(m && (m.dx || m.dy)){ d.bld.ox = dwRound(m.dx / up, 4); d.bld.oy = dwRound(m.dy / up, 4); } }
    out.push({d, ref:o === ref && !out.some(y => y.ref)});
  });
  const first = free ? out.find(x => x.ref) || out[0] : null, rest = out.filter(x => x !== first).map(x => x.d);
  const bad = await _dwTpSave(rest, "Saving"); if(bad) throw new Error(`${bad} of ${rest.length} drawings could not be saved. Check the connection and import the file again`);
  B._kept = 1;
  if(first){
    const n = first.d, r = await dwBldPatch([{id:B.did, mut:q => { if(n.bld) q.bld = dwClone(n.bld); else delete q.bld; q.title = n.title; q.sheetNo = n.sheetNo; q.lvl = n.lvl; }}]); if(r.bad) throw new Error("the first floor could not be saved");
    await dwApplyBg(B.did, n.bg, {org:n.org, upm:up, units:B.unit, bgMode:B.col}); n.id = B.did;
  }
  return {id, nm, docs:out.map(x => x.d), first:first ? first.d.id : (out.find(x => x.ref) || out[0]).d.id, moved:!free};
}
function _dwShDone(R, made, how){
  const F = R.docs.filter(d => d.bld), O = R.docs.find(d => !d.bld), row = d => { const q = made.find(m => m.bg && m.bg.fid === d.bg.fid), lt = q && q.mode !== "cad"; return `<div class="sh-done"><b>${escapeHtml(d.lvl)}</b><span>${escapeHtml(d.title.slice(R.nm.length + 3))}</span><em>${lt ? (q.mode === "light" ? "light outlines" : "outlines") : "editable objects"}</em></div>`; }, no = made.filter(m => m.none);
  window._dwShR = R; if(typeof render === "function") render(); if(_dwE && typeof dwBldEdBar === "function") dwBldEdBar();
  dwSheet(`${dwSheetHead("The building is made", R.nm)}<div class="dw-body"><p class="dw-p">${F.length} floor${F.length === 1 ? "" : "s"}${O ? " and the outside area" : ""}, each a drawing of its own${F.length > 1 ? ", one over the other" : ""}.</p>${F.slice().reverse().map(row).join("")}${O ? row(O) : ""}
    ${no.length ? `<div class="dw-warn">${no.map(m => escapeHtml(m.f.nm)).join(", ")}: nothing to draw in the chosen layers, so no drawing was made.</div>` : ""}
    ${(() => { const q = R.docs.filter(d => { const m = made.find(z => z.bg && z.bg.fid === d.bg.fid); return m && m.mode !== "cad"; }); return q.length ? `<div class="dw-warn">${q.map(d => escapeHtml(d.lvl)).join(", ")}${how === "auto" ? ": too much for a phone to edit, so it came in as outlines." : ": outlines, as you chose."} ${q.length === 1 ? "Its" : "Their"} cameras and readers show, but cannot become Gir\u00EAk's devices. For that, import again and keep fewer layers, or choose Objects you can edit.</div>` : ""; })()}
    <div class="dw-note">Next, on each floor: the walls in 3D, then the cameras and access devices of the file. Girêk offers both when you open the floor, and you check them before they are kept.</div></div>
    <div class="dw-ft"><button class="btn btn-secondary" onclick="dwShGoTo(false)">See the building</button><button class="btn btn-primary" onclick="dwShGoTo(true)">Start with ${escapeHtml((R.docs.find(d => d.id === R.first) || {}).lvl || "the first floor")}</button></div>`, {sticky:true});
}
window.dwShGoTo = async function(go){
  const R = window._dwShR; window._dwShR = null; dwSheetClose(); if(!R) return;
  if(!go){ if(R.docs.some(d => d.bld)) dwBldOpen(R.id, "floors"); return; }
  if(_dwE && _dwE.id === R.first){ if(typeof dwWlLoaded === "function") dwWlLoaded(); return; }
  if(_dwE && _dwE.dirty && _dwE.canEdit && !await dwSave(true)) return;
  await dwOpen(R.first, _dwE ? {swap:true} : undefined);
};
// The drawings on a plan that is in a drawing already (one that came in whole): [{a, nm, k, sys, z: a small picture's lines}] in the plan's units.
function dwShOfBg(bg){
  if(!bg || bg.kind !== "dxf" || !bg.layers) return []; if(bg._sh) return bg._sh;
  const o = bg.o || [0, 0], seg = [], lay = [], wt = [], tall = []; let n = 0;
  bg.layers.forEach(L => L.polys.forEach(q => { if(q.f !== 2 && !q.w) n += (q.p.length >> 1) - 1; }));
  const long = Math.max(1, Math.ceil(n / 160000));                              // of very many lines a part tells the same
  bg.layers.forEach((L, i) => { L.polys.forEach((q, j) => { if(q.f === 2 || q.w) return; const p = q.p, m = p.length >> 1, few = m <= 6; if(!few && long > 1 && j % long) return; const st = few ? 1 : Math.max(1, Math.floor(m / 24)); for(let k = 0; k + 1 < m; k += st){ const e = Math.min(m - 1, k + st); seg.push(p[2 * k], p[2 * k + 1], p[2 * e], p[2 * e + 1]); lay.push(i); wt.push(few ? 1 : st * long); } if(q.z && few && m > 2){ seg.push(p[2 * m - 2], p[2 * m - 1], p[0], p[1]); lay.push(i); wt.push(1); } });
    (L.texts || []).forEach(t => { if(t.s && t.h > 0) tall.push({x:t.x + o[0], y:t.y + o[1], h:t.h, s:t.s, l:i}); }); });
  tall.sort((a, b) => b.h - a.h); const names = tall.slice(400).filter(t => t.s.length < 110 && _dwShWord(t.s)).slice(0, 4000);
  const sc = {seg:Float64Array.from(seg), lay:Int32Array.from(lay), wt:Float64Array.from(wt), tall:tall.slice(0, 400), names, ox:o[0], oy:o[1], layers:bg.layers.map((L, i) => ({i, n:L.n}))}; let F = [];
  try{ F = dwShFind(sc); if(F.length > 1) dwShTitles(sc, F); }catch(e){ console.warn("sheets of the plan", e); F = []; }
  F = F.filter(q => q.k !== "x"); if(F.length < 2) F = [];
  F.forEach(q => { const w = q.a[2] - q.a[0], h = q.a[3] - q.a[1], L = []; for(let i = 0; i < lay.length; i++){ const x = (seg[4 * i] + seg[4 * i + 2]) / 2 + o[0], y = (seg[4 * i + 1] + seg[4 * i + 3]) / 2 + o[1]; if(x >= q.a[0] && x <= q.a[2] && y >= q.a[1] && y <= q.a[3]) L.push(i); } const st = Math.max(1, Math.floor(L.length / 1500)); let d = ""; const z = 100 / Math.max(w, h); for(let i = 0; i < L.length; i += st){ const k = 4 * L[i], X = v => ((v + o[0] - q.a[0]) * z).toFixed(1), Y = v => ((q.a[3] - v - o[1]) * z).toFixed(1); d += `M${X(seg[k])} ${Y(seg[k + 1])}L${X(seg[k + 2])} ${Y(seg[k + 3])}`; } q.svg = `<svg class="sh-th" viewBox="-4 -4 ${(w * z + 8).toFixed(1)} ${(h * z + 8).toFixed(1)}" aria-hidden="true"><path d="${d}" fill="none" stroke="currentColor" stroke-width=".8"/></svg>`; });
  Object.defineProperty(bg, "_sh", {value:F, configurable:true, enumerable:false, writable:true});
  return F;
}
// one drawing's share of a sheet that holds several
function dwShShare(L, e){ const w = e.maxX - e.minX, h = e.maxY - e.minY, R = L.map(q => Math.max((q.a[2] - q.a[0]) / w, (q.a[3] - q.a[1]) / h)).filter(v => v > 0).sort((a, b) => a - b); return L.length > 1 && R.length ? R[R.length >> 1] : 0; }
Object.assign(window, {dwShShare, dwShOfBg, dwShLook, dwShFind, dwShTitles, dwShName, dwShAlign, dwShInit, dwShPanel, dwShFloors, dwShRoles});
