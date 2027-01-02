const DW_HELV = [278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,1015,667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,667,667,611,278,278,278,469,556,333,556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,334,260,334,584,0,556,0,222,556,333,1000,556,556,333,1000,667,333,1000,0,611,0,0,222,222,333,333,350,556,1000,333,1000,500,333,944,0,500,667,278,333,556,556,556,556,260,556,333,737,370,556,584,333,737,333,400,584,333,333,333,556,537,278,333,333,365,556,834,834,834,611,667,667,667,667,667,667,1000,722,667,667,667,667,278,278,278,278,722,722,778,778,778,778,778,584,778,722,722,722,722,667,667,611,556,556,556,556,556,556,889,500,556,556,556,556,278,278,278,278,556,556,556,556,556,556,556,584,611,556,556,556,556,500,556,500];
const DW_HELVB = [278,333,474,556,556,889,722,238,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,333,333,584,584,584,611,975,722,722,722,722,667,611,778,722,278,556,722,611,833,722,778,667,778,722,667,611,722,667,944,667,667,611,333,278,333,584,556,333,556,611,556,611,556,333,611,611,278,278,556,278,889,611,611,611,611,389,556,333,611,556,778,556,556,500,389,280,389,584,0,556,0,278,556,500,1000,556,556,333,1000,667,333,1000,0,611,0,0,278,278,500,500,350,556,1000,333,1000,556,333,944,0,500,667,278,333,556,556,556,556,280,556,333,737,370,556,584,333,737,333,400,584,333,333,333,611,556,278,333,333,365,556,834,834,834,611,722,722,722,722,722,722,1000,722,667,667,667,667,278,278,278,278,722,722,778,778,778,778,778,584,778,722,722,722,722,667,667,611,556,556,556,556,556,556,889,556,556,556,556,556,278,278,278,278,611,611,611,611,611,611,611,584,611,611,611,611,611,556,611,556];
const DW_TIMES = [250,333,408,500,500,833,778,180,333,333,500,564,250,333,250,278,500,500,500,500,500,500,500,500,500,500,278,278,564,564,564,444,921,722,667,667,722,611,556,722,722,333,389,722,611,889,722,722,556,722,667,556,611,722,722,944,722,722,611,333,278,333,469,500,333,444,500,444,500,444,333,500,500,278,278,500,278,778,500,500,500,500,333,389,278,500,500,722,500,500,444,480,200,480,541,350,500,350,333,500,444,1000,500,500,333,1000,556,333,889,350,611,350,350,333,333,444,444,350,500,1000,333,980,389,333,722,350,444,722,250,333,500,500,500,500,200,500,333,760,276,500,564,333,760,333,400,564,300,300,333,500,453,250,333,300,310,500,750,750,750,444,722,722,722,722,722,722,889,667,611,611,611,611,333,333,333,333,722,722,722,722,722,722,722,564,722,722,722,722,722,722,556,500,444,444,444,444,444,444,667,444,444,444,444,444,278,278,278,278,500,500,500,500,500,500,500,564,500,500,500,500,500,500,500,500];      // v388: Times, as Adobe's table of the fourteen fonts every PDF reader has
const DW_TIMESB = [250,333,555,500,500,1000,833,278,333,333,500,570,250,333,250,278,500,500,500,500,500,500,500,500,500,500,333,333,570,570,570,500,930,722,667,722,722,667,611,778,778,389,500,778,667,944,722,778,611,778,722,556,667,722,722,1000,722,722,667,333,278,333,581,500,333,500,556,444,556,444,333,500,556,278,333,556,278,833,556,500,556,556,444,389,333,556,500,722,500,500,444,394,220,394,520,350,500,350,333,500,500,1000,500,500,333,1000,556,333,1000,350,667,350,350,333,333,500,500,350,500,1000,333,1000,389,333,722,350,444,722,250,333,500,500,500,500,220,500,333,747,300,500,570,333,747,333,400,570,300,300,333,556,540,250,333,300,330,500,750,750,750,500,722,722,722,722,722,722,1000,722,667,667,667,667,389,389,389,389,722,722,778,778,778,778,778,570,778,722,722,722,722,722,611,556,500,500,500,500,500,500,722,444,444,444,444,444,278,278,278,278,500,556,500,500,500,500,500,570,500,556,556,556,556,500,556,500];
// Girêk — ELV Drawings (v293) · export
// ═══════════════════════════════════════════════════════════════════════════
//  EXPORT: PDF · SVG · PNG / JPG · DXF · Excel
//  One drawing routine (dwComposeSheet) paints the sheet onto a "painter";
//  each output format is a painter. So the PDF, the picture and the SVG are
//  the same sheet: frame, plan, legend, revisions, title block, north arrow
//  and scale bar. The DXF goes back to AutoCAD in the drawing's own
//  coordinates, as blocks on ELV layers, so it overlays the original plan.
//
//  The PDF is written directly (vector, Helvetica, any sheet size A4–A0) —
//  no print dialog, so the sheet size is exactly what was chosen on every
//  phone. Lettering a PDF's built-in font cannot hold (Arabic, Kurdish) is
//  placed as a sharp picture of the text instead of being dropped.
// ═══════════════════════════════════════════════════════════════════════════
const _DW_WA = (() => {
  const m = new Map();
  for(let i = 32; i < 127; i++) m.set(i, i);
  for(let i = 160; i < 256; i++) m.set(i, i);
  const ext = {0x20AC:0x80, 0x201A:0x82, 0x0192:0x83, 0x201E:0x84, 0x2026:0x85, 0x2020:0x86, 0x2021:0x87, 0x02C6:0x88, 0x2030:0x89,
    0x0160:0x8A, 0x2039:0x8B, 0x0152:0x8C, 0x017D:0x8E, 0x2018:0x91, 0x2019:0x92, 0x201C:0x93, 0x201D:0x94, 0x2022:0x95, 0x2013:0x96,
    0x2014:0x97, 0x02DC:0x98, 0x2122:0x99, 0x0161:0x9A, 0x203A:0x9B, 0x0153:0x9C, 0x017E:0x9E, 0x0178:0x9F};
  Object.keys(ext).forEach(k => m.set(Number(k), ext[k]));
  return m;
})();
const _DW_SUBST = {"→":"->", "←":"<-", "−":"-", "‐":"-", "‑":"-", "≤":"<=", "≥":">=",
  " ":" ", " ":" ", " ":" ", "↻":"", "✓":"v", "✕":"x", "≈":"~"};
// Text → WinAnsi codes, or null when the built-in fonts cannot show it.
function dwWinAnsi(s){
  const out = [];
  for(const ch of String(s == null ? "" : s)){
    const c = ch.codePointAt(0);
    if(c === 10 || c === 13 || c === 9){ out.push(32); continue; }
    const sub = _DW_SUBST[ch];
    if(sub !== undefined){ for(const x of sub) out.push(x.charCodeAt(0)); continue; }
    const w = _DW_WA.get(c);
    if(w === undefined) return null;
    out.push(w);
  }
  return out;
}
// v347: a line that begins in Arabic or Kurdish reads from right to left as a whole.
// Drawn as an English line, an English word or a model in it moved to the wrong
// end: "Cat6A" stood before the sentence that ends with it. The two marks round
// it are invisible and say its direction.
function _dwBidi(s){
  s = String(s == null ? "" : s); const m = /\p{L}/u.exec(s);
  return m && /[\u0590-\u08FF\uFB1D-\uFDFF\uFE70-\uFEFC]/.test(m[0]) ? "\u202B" + s + "\u202C" : s;
}
// Width of a text in em (Helvetica metrics); estimated for other scripts.
function dwTextEm(s, bold, face){
  const codes = dwWinAnsi(s);
  if(!codes) return String(s || "").length * 0.56;
  if(face === "m") return codes.length * 0.6;      // v388: Courier
  const T = face === "s" ? (bold ? DW_TIMESB : DW_TIMES) : bold ? DW_HELVB : DW_HELV;
  let w = 0;
  for(const c of codes) w += (c >= 32 && c <= 255 ? T[c - 32] : 556) || 556;
  return w / 1000;
}
function dwFitText(s, maxW, size, bold){
  s = String(s == null ? "" : s);
  if(dwTextEm(s, bold) * size <= maxW) return s;
  let lo = 0, hi = s.length;
  while(lo < hi){ const m = (lo + hi + 1) >> 1; if(dwTextEm(s.slice(0, m) + "…", bold) * size <= maxW) lo = m; else hi = m - 1; }
  return lo ? s.slice(0, lo).trimEnd() + "…" : "";
}
function dwWrap(s, maxW, size, bold, maxLines){
  const out = [];
  String(s == null ? "" : s).split(/\n/).forEach(par => {
    const words = par.split(/\s+/).filter(Boolean);
    let line = "";
    words.forEach(w => {
      const t = line ? line + " " + w : w;
      if(dwTextEm(t, bold) * size <= maxW || !line) line = t; else { out.push(line); line = w; }
    });
    if(line) out.push(line);
  });
  if(maxLines && out.length > maxLines){ const k = out.slice(0, maxLines); k[maxLines - 1] = dwFitText(k[maxLines - 1] + " …", maxW, size, bold); return k; }
  return out.map(l => dwFitText(l, maxW, size, bold));
}
function _dwRgb(hex){
  const h = String(hex || "#000").replace("#", "");
  const n = parseInt(h.length === 3 ? h.split("").map(c => c + c).join("") : h, 16) || 0;
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}
const _dwF2 = v => { const r = Math.round(v * 100) / 100; return Object.is(r, -0) ? "0" : String(r); };
const _dwF3 = v => { const r = Math.round(v * 1000) / 1000; return Object.is(r, -0) ? "0" : String(r); };
function _dwUnDataUrl(url){
  const m = /^data:([^;,]+)?(;base64)?,(.*)$/s.exec(String(url || ""));
  if(!m) return null;
  return {mime:m[1] || "", bytes:m[2] ? _dwUnB64(m[3]) : new TextEncoder().encode(decodeURIComponent(m[3]))};
}
// Any image → JPEG bytes and its size (PDF embeds JPEG as it is).
async function _dwJpegOf(src){
  const u = _dwUnDataUrl(src.url);
  if(u && /jpe?g/i.test(u.mime) && src.w && src.h) return {bytes:u.bytes, w:src.w, h:src.h};
  const img = new Image();
  await new Promise((res, rej) => { img.onload = res; img.onerror = () => rej(new Error("image")); img.src = src.url; });
  const cv = document.createElement("canvas");
  cv.width = img.naturalWidth || src.w || 1; cv.height = img.naturalHeight || src.h || 1;
  const cx = cv.getContext("2d");
  cx.fillStyle = "#FFFFFF"; cx.fillRect(0, 0, cv.width, cv.height); cx.drawImage(img, 0, 0);
  const j = _dwUnDataUrl(cv.toDataURL("image/jpeg", 0.92));
  return {bytes:j.bytes, w:cv.width, h:cv.height};
}
async function _dwDeflate(bytes){
  if(typeof CompressionStream === "undefined") return null;
  try{
    const st = new Blob([bytes]).stream().pipeThrough(new CompressionStream("deflate"));
    return new Uint8Array(await new Response(st).arrayBuffer());
  }catch(e){ return null; }
}

// ── PDF painter ──────────────────────────────────────────────────────────────
// Sheet units are millimetres, origin bottom-left, y up (PDF's own way).
class DwPdf {
  constructor(){ this.pages = []; this.cur = null; this.imgs = []; this.alpha = new Set([1]); this.txi = []; this.st = {}; this.kind = "pdf"; }
  page(w, h){ this.cur = {w, h, ops:["1 J 1 j"]}; this.pages.push(this.cur); this.st = {}; this.W = w; this.H = h; }
  pt(v){ return _dwF2(v * 72 / 25.4); }
  style(o){ this.st = Object.assign({stroke:null, fill:null, lw:0.25, dash:null, op:1, eo:false}, o || {}); }
  paint(build){
    const s = this.st, o = this.cur.ops;
    if(!s.stroke && !s.fill) return;
    const a = s.fill && s.op != null && s.op < 1 ? Math.max(0.02, Math.round(s.op * 100) / 100) : 1;
    if(a < 1 || s.mu){ this.alpha.add(s.mu ? -a : a); o.push("q /Ga" + Math.round(a * 100) + (s.mu ? "m" : "") + " gs"); }      // v388: mu, what lies under it shows through
    if(s.stroke){
      const c = _dwRgb(s.stroke);
      o.push(`${_dwF3(c[0])} ${_dwF3(c[1])} ${_dwF3(c[2])} RG ${this.pt(Math.max(0.05, s.lw || 0.25))} w ${s.dash && s.dash.length ? "[" + s.dash.map(v => this.pt(v)).join(" ") + "] 0 d" : "[] 0 d"}`);
    }
    if(s.fill){ const c = _dwRgb(s.fill); o.push(`${_dwF3(c[0])} ${_dwF3(c[1])} ${_dwF3(c[2])} rg`); }
    build(o);
    o.push(s.fill && s.stroke ? (s.eo ? "B*" : "B") : s.fill ? (s.eo ? "f*" : "f") : "S");
    if(a < 1 || s.mu) o.push("Q");
  }
  path(subs, closed){
    const list = subs.filter(p => p && p.length >= 4);
    if(!list.length) return;
    this.paint(o => {
      const parts = [];
      list.forEach((p, k) => {
        let t = this.pt(p[0]) + " " + this.pt(p[1]) + " m";
        for(let i = 2; i < p.length; i += 2) t += " " + this.pt(p[i]) + " " + this.pt(p[i + 1]) + " l";
        if(Array.isArray(closed) ? closed[k] : closed) t += " h";
        parts.push(t);
      });
      o.push(parts.join("\n"));
    });
  }
  circle(cx, cy, r){
    const k = 0.5522847498 * r;
    this.paint(o => {
      const P = (x, y) => this.pt(x) + " " + this.pt(y);
      o.push(`${P(cx + r, cy)} m ${P(cx + r, cy + k)} ${P(cx + k, cy + r)} ${P(cx, cy + r)} c ${P(cx - k, cy + r)} ${P(cx - r, cy + k)} ${P(cx - r, cy)} c ` +
             `${P(cx - r, cy - k)} ${P(cx - k, cy - r)} ${P(cx, cy - r)} c ${P(cx + k, cy - r)} ${P(cx + r, cy - k)} ${P(cx + r, cy)} c h`);
    });
  }
  text(s, x, y, o){
    s = String(s == null ? "" : s);
    if(!s.trim()) return;
    const O = Object.assign({size:2.5, bold:false, al:"l", va:"b", rot:0, color:"#1A1A2E"}, o || {});
    const codes = dwWinAnsi(s);
    const size = Math.max(0.3, O.size);
    if(!codes){
      // a picture of the text, placed when the file is finished
      const n = this.txi.length;
      this.txi.push({s:_dwBidi(s), size, bold:O.bold, color:O.color, al:O.al, va:O.va, rot:O.rot, x, y, n, wid:O.wid});
      this.cur.ops.push(`%%TX${n}%%`);
      return;
    }
    const w0 = dwTextEm(s, O.bold, O.face) * size, tz = O.wid > 0 && w0 > 0 ? Math.max(20, Math.min(400, 100 * O.wid / w0)) : 100, w = w0 * tz / 100;      // v388: wid, how wide the words are on the paper
    const dx = O.al === "c" ? -w / 2 : O.al === "r" ? -w : 0;
    const dy = O.va === "m" ? -0.36 * size : O.va === "t" ? -0.74 * size : 0;
    const a = (O.rot || 0) * Math.PI / 180, ca = Math.cos(a), sa = Math.sin(a);
    const X = x + dx * ca - dy * sa, Y = y + dx * sa + dy * ca;
    const str = "(" + codes.map(c => c === 40 ? "\\(" : c === 41 ? "\\)" : c === 92 ? "\\\\" : (c < 32 || c > 126) ? "\\" + c.toString(8).padStart(3, "0") : String.fromCharCode(c)).join("") + ")";
    const nf = (O.face === "s" ? 3 : O.face === "m" ? 5 : 1) + (O.bold ? 1 : 0), font = "/F" + nf, k = O.it ? 0.2126 : 0; if(nf > 2) this.faces = true;      // v388: Times, Courier, slanted by 12 degrees
    const tm = `${_dwF3(ca)} ${_dwF3(sa)} ${_dwF3(ca * k - sa)} ${_dwF3(sa * k + ca)} ${this.pt(X)} ${this.pt(Y)} Tm`;
    if(O.halo) this.cur.ops.push(`BT 1 Tr 1 1 1 RG ${this.pt(size * 0.22)} w ${font} ${this.pt(size)} Tf ${tm} ${str} Tj ET`);
    const c = _dwRgb(O.color);
    this.cur.ops.push(`BT 0 Tr ${_dwF3(c[0])} ${_dwF3(c[1])} ${_dwF3(c[2])} rg ${font} ${this.pt(size)} Tf ${tz !== 100 ? _dwF2(tz) + " Tz " : ""}${tm} ${str} Tj${tz !== 100 ? " 100 Tz" : ""} ET`);
  }
  image(src, x, y, w, h){
    if(!src || !src.url) return;
    let i = this.imgs.findIndex(m => m.src.url === src.url);
    if(i < 0){ i = this.imgs.length; this.imgs.push({src}); }
    this.cur.ops.push(`q ${this.pt(w)} 0 0 ${this.pt(h)} ${this.pt(x)} ${this.pt(y)} cm /Im${i} Do Q`);
  }
  clip(x, y, w, h){ this.cur.ops.push(`q ${this.pt(x)} ${this.pt(y)} ${this.pt(w)} ${this.pt(h)} re W n`); }
  unclip(){ this.cur.ops.push("Q"); }
  async end(meta){
    // Lettering the built-in fonts cannot hold becomes a picture of itself.
    const tx = [];
    for(const t of this.txi){
      const px = 8, scale = 12;              // 12 px per mm of type
      const fpx = Math.max(10, Math.round(t.size * scale));
      const cv = document.createElement("canvas"), cx = cv.getContext("2d");
      const font = `${t.bold ? 700 : 400} ${fpx}px "IBM Plex Sans Arabic", Inter, Arial, sans-serif`;
      cx.font = font;
      const tw = Math.max(1, Math.ceil(cx.measureText(t.s).width));
      cv.width = tw + px * 2; cv.height = Math.ceil(fpx * 1.5);
      cx.fillStyle = "#FFFFFF"; cx.fillRect(0, 0, cv.width, cv.height);
      cx.font = font; cx.fillStyle = t.color || "#1A1A2E"; cx.textBaseline = "alphabetic";
      cx.fillText(t.s, px, Math.round(fpx * 1.1));
      const j = _dwUnDataUrl(cv.toDataURL("image/jpeg", 0.95));
      const sx = t.wid > 0 ? Math.max(0.2, Math.min(4, t.wid * scale / tw)) : 1, wmm = cv.width / scale * sx, hmm = cv.height / scale, base = (cv.height - fpx * 1.1) / scale, pad = px / scale * sx;
      const textW = tw / scale * sx;
      const dx = (t.al === "c" ? -textW / 2 : t.al === "r" ? -textW : 0) - pad;
      const dy = (t.va === "m" ? -0.36 * t.size : t.va === "t" ? -0.74 * t.size : 0) - base;
      const a = (t.rot || 0) * Math.PI / 180, ca = Math.cos(a), sa = Math.sin(a);
      const X = t.x + dx * ca - dy * sa, Y = t.y + dx * sa + dy * ca;
      const k = this.imgs.length;
      this.imgs.push({jpeg:{bytes:j.bytes, w:cv.width, h:cv.height}});
      tx[t.n] = `q ${_dwF3(ca * wmm * 72 / 25.4)} ${_dwF3(sa * wmm * 72 / 25.4)} ${_dwF3(-sa * hmm * 72 / 25.4)} ${_dwF3(ca * hmm * 72 / 25.4)} ${this.pt(X)} ${this.pt(Y)} cm /Im${k} Do Q`;
    }
    for(const im of this.imgs){ if(!im.jpeg){ try{ im.jpeg = await _dwJpegOf(im.src); }catch(e){ im.jpeg = null; } } }
    const enc = new TextEncoder(), chunks = [], offs = [];
    let len = 0;
    const put = b => { const u = typeof b === "string" ? enc.encode(b) : b; chunks.push(u); len += u.length; };
    const objs = [];                     // [text | {dict, stream}]
    const add = o => { objs.push(o); return objs.length; };
    const nCatalog = add(null), nPages = add(null);
    const nF1 = add("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>");
    const nF2 = add("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>");
    const more = this.faces ? ["Times-Roman", "Times-Bold", "Courier", "Courier-Bold"].map((n, i) => ` /F${i + 3} ${add(`<< /Type /Font /Subtype /Type1 /BaseFont /${n} /Encoding /WinAnsiEncoding >>`)} 0 R`).join("") : "";
    const gsRefs = [...this.alpha].filter(a => a < 1).map(a => a < 0 ? `/Ga${Math.round(-a * 100)}m ${add(`<< /Type /ExtGState /ca ${-a} /BM /Multiply >>`)} 0 R` : `/Ga${Math.round(a * 100)} ${add(`<< /Type /ExtGState /ca ${a} >>`)} 0 R`);
    const imRefs = [];
    this.imgs.forEach((im, i) => {
      if(!im.jpeg) return;
      const n = add({dict:`<< /Type /XObject /Subtype /Image /Width ${im.jpeg.w} /Height ${im.jpeg.h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${im.jpeg.bytes.length} >>`, stream:im.jpeg.bytes});
      imRefs.push(`/Im${i} ${n} 0 R`);
    });
    const res = `<< /Font << /F1 ${nF1} 0 R /F2 ${nF2} 0 R${more} >>${gsRefs.length ? " /ExtGState << " + gsRefs.join(" ") + " >>" : ""}${imRefs.length ? " /XObject << " + imRefs.join(" ") + " >>" : ""} >>`;
    const kids = [];
    for(const pg of this.pages){
      const body = enc.encode(pg.ops.join("\n").replace(/%%TX(\d+)%%/g, (m, n) => tx[+n] || ""));
      const z = await _dwDeflate(body);
      const nC = add(z ? {dict:`<< /Length ${z.length} /Filter /FlateDecode >>`, stream:z} : {dict:`<< /Length ${body.length} >>`, stream:body});
      kids.push(add(`<< /Type /Page /Parent ${nPages} 0 R /MediaBox [0 0 ${this.pt(pg.w)} ${this.pt(pg.h)}] /Resources ${res} /Contents ${nC} 0 R >>`));
    }
    objs[nCatalog - 1] = `<< /Type /Catalog /Pages ${nPages} 0 R >>`;
    objs[nPages - 1] = `<< /Type /Pages /Kids [${kids.map(k => k + " 0 R").join(" ")}] /Count ${kids.length} >>`;
    const hex = s => "<FEFF" + Array.from(String(s || "")).map(ch => { const c = ch.codePointAt(0); if(c > 0xFFFF){ const v = c - 0x10000; return ((0xD800 + (v >> 10)).toString(16).padStart(4, "0") + (0xDC00 + (v & 1023)).toString(16).padStart(4, "0")); } return c.toString(16).padStart(4, "0"); }).join("").toUpperCase() + ">";
    const dt = new Date(), pad = n => String(n).padStart(2, "0");
    const nInfo = add(`<< /Title ${hex((meta && meta.title) || "Drawing")} /Author ${hex((meta && meta.author) || "")} /Subject ${hex((meta && meta.subject) || "")} /Creator ${hex("Girêk")} /Producer ${hex("Girêk ELV Drawings")} /CreationDate (D:${dt.getUTCFullYear()}${pad(dt.getUTCMonth() + 1)}${pad(dt.getUTCDate())}${pad(dt.getUTCHours())}${pad(dt.getUTCMinutes())}${pad(dt.getUTCSeconds())}Z) >>`);
    put("%PDF-1.4\n"); put(new Uint8Array([37, 226, 227, 207, 211, 10]));
    objs.forEach((o, i) => {
      offs[i] = len;
      put(`${i + 1} 0 obj\n`);
      if(typeof o === "string") put(o + "\n");
      else { put(o.dict + "\nstream\n"); put(o.stream); put("\nendstream\n"); }
      put("endobj\n");
    });
    const xref = len;
    put(`xref\n0 ${objs.length + 1}\n0000000000 65535 f \n` + offs.map(o => String(o).padStart(10, "0") + " 00000 n \n").join(""));
    put(`trailer\n<< /Size ${objs.length + 1} /Root ${nCatalog} 0 R /Info ${nInfo} 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
    const out = new Uint8Array(len);
    let p = 0;
    for(const c of chunks){ out.set(c, p); p += c.length; }
    return out;
  }
}

// ── SVG painter ──────────────────────────────────────────────────────────────
class DwSvg {
  constructor(){ this.out = []; this.defs = []; this.n = 0; this.kind = "svg"; this.st = {}; }
  page(w, h){ this.W = w; this.H = h; }
  style(o){ this.st = Object.assign({stroke:null, fill:null, lw:0.25, dash:null, op:1, eo:false}, o || {}); }
  attrs(){
    const s = this.st;
    return ` fill="${s.fill || "none"}"${s.fill && s.op != null && s.op < 1 ? ` fill-opacity="${s.op}"` : ""}${s.eo ? ` fill-rule="evenodd"` : ""}${s.mu ? ` style="mix-blend-mode:multiply"` : ""}` +
      (s.stroke ? ` stroke="${s.stroke}" stroke-width="${_dwF3(Math.max(0.05, s.lw || 0.25))}"${s.dash && s.dash.length ? ` stroke-dasharray="${s.dash.map(_dwF3).join(" ")}"` : ""} stroke-linejoin="round" stroke-linecap="round"` : ` stroke="none"`);
  }
  path(subs, closed){
    const list = subs.filter(p => p && p.length >= 4);
    if(!list.length || (!this.st.stroke && !this.st.fill)) return;
    let d = "";
    list.forEach((p, k) => {
      for(let i = 0; i < p.length; i += 2) d += (i ? "L" : "M") + _dwF3(p[i]) + " " + _dwF3(this.H - p[i + 1]);
      if(Array.isArray(closed) ? closed[k] : closed) d += "Z";
    });
    this.out.push(`<path d="${d}"${this.attrs()}/>`);
  }
  circle(cx, cy, r){ if(this.st.stroke || this.st.fill) this.out.push(`<circle cx="${_dwF3(cx)}" cy="${_dwF3(this.H - cy)}" r="${_dwF3(r)}"${this.attrs()}/>`); }
  text(s, x, y, o){
    s = String(s == null ? "" : s);
    if(!s.trim()) return;
    const O = Object.assign({size:2.5, bold:false, al:"l", va:"b", rot:0, color:"#1A1A2E"}, o || {});
    const X = _dwF3(x), Y = _dwF3(this.H - y);
    const anc = O.al === "c" ? "middle" : O.al === "r" ? "end" : "start";
    const dy = O.va === "m" ? 0.36 * O.size : O.va === "t" ? 0.74 * O.size : 0;
    this.out.push(`<text x="${X}" y="${Y}"${dy ? ` dy="${_dwF3(dy)}"` : ""}${O.rot ? ` transform="rotate(${_dwF3(-O.rot)} ${X} ${Y})"` : ""} font-size="${_dwF3(Math.max(0.3, O.size))}" font-family="${O.face === "s" ? "Times New Roman, Times, serif" : O.face === "m" ? "Courier New, monospace" : "Helvetica, Arial, 'IBM Plex Sans Arabic', sans-serif"}"${O.it ? ` font-style="italic"` : ""}${O.bold ? ` font-weight="700"` : ""}${O.wid > 0 ? ` textLength="${_dwF3(O.wid)}" lengthAdjust="spacingAndGlyphs"` : ""} text-anchor="${anc}" fill="${O.color}"${O.halo ? ` stroke="#FFFFFF" stroke-width="${_dwF3(O.size * 0.22)}" paint-order="stroke"` : ""}>${_dwEsc(_dwBidi(s))}</text>`);
  }
  image(src, x, y, w, h){ if(src && src.url) this.out.push(`<image href="${src.url}" x="${_dwF3(x)}" y="${_dwF3(this.H - y - h)}" width="${_dwF3(w)}" height="${_dwF3(h)}" preserveAspectRatio="none"/>`); }
  clip(x, y, w, h){ const id = "dwc" + (++this.n); this.defs.push(`<clipPath id="${id}"><rect x="${_dwF3(x)}" y="${_dwF3(this.H - y - h)}" width="${_dwF3(w)}" height="${_dwF3(h)}"/></clipPath>`); this.out.push(`<g clip-path="url(#${id})">`); }
  unclip(){ this.out.push("</g>"); }
  end(opt){
    const o = opt || {};
    const size = o.px ? ` width="${o.px}" height="${Math.round(o.px * this.H / this.W)}"` : ` width="${_dwF3(this.W)}mm" height="${_dwF3(this.H)}mm"`;
    return `<svg xmlns="http://www.w3.org/2000/svg" version="1.1"${size} viewBox="0 0 ${_dwF3(this.W)} ${_dwF3(this.H)}"${o.cls ? ` class="${o.cls}"` : ""}>${this.defs.length ? "<defs>" + this.defs.join("") + "</defs>" : ""}${o.noBg ? "" : `<rect x="0" y="0" width="${_dwF3(this.W)}" height="${_dwF3(this.H)}" fill="#FFFFFF"/>`}${this.out.join("")}</svg>`;
  }
}

// ── DXF (R12 / AC1009) ───────────────────────────────────────────────────────
// R12 is the DXF every CAD program reads: AutoCAD of any year, BricsCAD,
// LibreCAD, QCAD. Blocks, layers and line types come across; colours are
// AutoCAD colour indexes.
const DW_DXF_ACI = [[1,"#FF0000"],[2,"#FFFF00"],[3,"#00FF00"],[4,"#00FFFF"],[5,"#0000FF"],[6,"#FF00FF"],[7,"#000000"],[8,"#808080"],[9,"#C0C0C0"],
  [30,"#FF7F00"],[40,"#FFBF00"],[34,"#7F3F00"],[150,"#007FFF"],[170,"#0000BF"],[250,"#333333"],[252,"#696969"],[254,"#BEBEBE"],[94,"#007F00"],[212,"#BF0040"]];
function dwNearestAci(hex){
  const c = _dwRgb(hex);
  let best = 7, bd = Infinity;
  DW_DXF_ACI.forEach(([i, h]) => { const q = _dwRgb(h); const d = (q[0] - c[0]) ** 2 + (q[1] - c[1]) ** 2 + (q[2] - c[2]) ** 2; if(d < bd){ bd = d; best = i; } });
  return best;
}
// v342: DXF R12 names hold only A-Z, 0-9, _ - $. Arabic and Kurdish letters are
// written in Latin ones, so a layer keeps a name of its own (it became "_").
const _DW_LAT = {"ا":"A","أ":"A","إ":"I","آ":"AA","ء":"","ؤ":"O","ئ":"E","ب":"B","ت":"T","ث":"TH","ج":"J","ح":"H","خ":"KH","د":"D","ذ":"DH","ر":"R","ز":"Z","س":"S","ش":"SH","ص":"S","ض":"D","ط":"T","ظ":"Z","ع":"A","غ":"GH","ف":"F","ق":"Q","ك":"K","ل":"L","م":"M","ن":"N","ه":"H","و":"W","ي":"Y","ى":"A","ة":"A",
  "پ":"P","چ":"CH","ڕ":"R","ژ":"ZH","ڤ":"V","ک":"K","گ":"G","ڵ":"L","ۆ":"O","ێ":"E","ی":"Y","ە":"E","ھ":"H","ۀ":"E"};
function _dwLatin(s){
  return String(s).normalize("NFC").replace(/[\u064B-\u0652\u0640\u200B-\u200F]/g, "").replace(/[\u0621-\u06FF]/g, c => _DW_LAT[c] != null ? _DW_LAT[c] : /[\u0660-\u0669]/.test(c) ? String(c.charCodeAt(0) - 0x660) : /[\u06F0-\u06F9]/.test(c) ? String(c.charCodeAt(0) - 0x6F0) : c)
    .replace(/[\u00C0-\u024F]/g, c => c.normalize("NFD").replace(/[\u0300-\u036F]/g, ""));
}
function dwDxfName(s){ s = _dwLatin(s || "0"); return String(s || "0").toUpperCase().replace(/[^A-Z0-9_\-$]+/g, "_").slice(0, 31) || "0"; }
class DwDxf {
  constructor(){ this.layers = new Map([["0", {aci:7, lt:"CONTINUOUS"}]]); this.lts = new Map(); this.blocks = new Map(); this.ents = []; this.ext = [Infinity, Infinity, -Infinity, -Infinity]; this.kind = "dxf"; this.st = {}; this.styles = new Map(); this.bbase = new Map(); this.bflag = new Map(); }
  layer(n, aci, lt){ n = dwDxfName(n); if(!this.layers.has(n)) this.layers.set(n, {aci:aci || 7, lt:lt || "CONTINUOUS"}); return n; }
  ltype(n, pat){ n = dwDxfName(n); if(!this.lts.has(n)) this.lts.set(n, pat); return n; }
  grow(x, y){ if(isFinite(x) && isFinite(y)){ if(x < this.ext[0]) this.ext[0] = x; if(y < this.ext[1]) this.ext[1] = y; if(x > this.ext[2]) this.ext[2] = x; if(y > this.ext[3]) this.ext[3] = y; } }
  static num(v){ const r = Math.round(v * 1e6) / 1e6; return Object.is(r, -0) || !isFinite(r) ? "0.0" : (Number.isInteger(r) ? r + ".0" : String(r)); }
  static txt(s){ return String(s == null ? "" : s).replace(/[\r\n]+/g, " ").replace(/[^\x20-\x7E]/g, ch => "\\U+" + ch.codePointAt(0).toString(16).toUpperCase().padStart(4, "0")); }
  static g(a, c, v){ a.push(String(c).padStart(3, " "), String(v)); }
  polyEnt(a, pts, closed, L, color, lt){
    const g = DwDxf.g, N = DwDxf.num;
    g(a, 0, "POLYLINE"); g(a, 8, L); if(lt) g(a, 6, lt); if(color != null) g(a, 62, color); g(a, 66, 1); g(a, 10, "0.0"); g(a, 20, "0.0"); g(a, 30, "0.0"); g(a, 70, closed ? 1 : 0);
    for(let i = 0; i < pts.length; i += 2){ g(a, 0, "VERTEX"); g(a, 8, L); if(color != null) g(a, 62, color); g(a, 10, N(pts[i])); g(a, 20, N(pts[i + 1])); g(a, 30, "0.0"); }
    g(a, 0, "SEQEND"); g(a, 8, L);
  }
  textEnt(a, s, x, y, h, rot, al, va, L, color){
    const g = DwDxf.g, N = DwDxf.num;
    const ha = al === "c" ? 1 : al === "r" ? 2 : 0, vaa = va === "m" ? 2 : va === "t" ? 3 : 0;
    g(a, 0, "TEXT"); g(a, 8, L); if(color != null) g(a, 62, color);
    g(a, 10, N(x)); g(a, 20, N(y)); g(a, 30, "0.0"); g(a, 40, N(Math.max(1e-6, h))); g(a, 1, DwDxf.txt(s));
    if(rot) g(a, 50, N(rot));
    g(a, 7, "STANDARD");
    if(ha) g(a, 72, ha);
    if(ha || vaa){ g(a, 11, N(x)); g(a, 21, N(y)); g(a, 31, "0.0"); }
    if(vaa) g(a, 73, vaa);
  }
  poly(pts, closed, L, opt){ if(!pts || pts.length < 4) return; for(let i = 0; i < pts.length; i += 2) this.grow(pts[i], pts[i + 1]); this.ents.push(a => this.polyEnt(a, pts, closed, L, opt && opt.color, opt && opt.lt)); }
  line(x1, y1, x2, y2, L, opt){ if(![x1, y1, x2, y2].every(isFinite)) return; this.grow(x1, y1); this.grow(x2, y2); this.ents.push(a => { const g = DwDxf.g, N = DwDxf.num; g(a, 0, "LINE"); g(a, 8, L); if(opt && opt.lt) g(a, 6, opt.lt); if(opt && opt.color != null) g(a, 62, opt.color); g(a, 10, N(x1)); g(a, 20, N(y1)); g(a, 30, "0.0"); g(a, 11, N(x2)); g(a, 21, N(y2)); g(a, 31, "0.0"); }); }
  circ(x, y, r, L, opt){ this.grow(x - r, y - r); this.grow(x + r, y + r); this.ents.push(a => { const g = DwDxf.g, N = DwDxf.num; g(a, 0, "CIRCLE"); g(a, 8, L); if(opt && opt.color != null) g(a, 62, opt.color); g(a, 10, N(x)); g(a, 20, N(y)); g(a, 30, "0.0"); g(a, 40, N(r)); }); }
  solid(pts, L, opt){ // 3 or 4 points, as AutoCAD orders them (1,2,4,3)
    if(pts.length < 6) return;
    const p = pts.length >= 8 ? [pts[0], pts[1], pts[2], pts[3], pts[6], pts[7], pts[4], pts[5]] : [pts[0], pts[1], pts[2], pts[3], pts[4], pts[5], pts[4], pts[5]];
    this.ents.push(a => { const g = DwDxf.g, N = DwDxf.num; g(a, 0, "SOLID"); g(a, 8, L); if(opt && opt.color != null) g(a, 62, opt.color);
      for(let k = 0; k < 4; k++){ g(a, 10 + k, N(p[2 * k])); g(a, 20 + k, N(p[2 * k + 1])); g(a, 30 + k, "0.0"); } });
  }
  text(s, x, y, h, rot, al, va, L, opt){ if(!String(s || "").trim()) return; this.grow(x, y); this.ents.push(a => this.textEnt(a, s, x, y, h, rot, al, va, L, opt && opt.color)); }
  insert(name, x, y, sc, rot, L){ this.grow(x, y); this.ents.push(a => { const g = DwDxf.g, N = DwDxf.num; g(a, 0, "INSERT"); g(a, 8, L); g(a, 2, name); g(a, 10, N(x)); g(a, 20, N(y)); g(a, 30, "0.0"); g(a, 41, N(sc)); g(a, 42, N(sc)); g(a, 43, N(sc)); if(rot) g(a, 50, N(rot)); }); }
  // A block from primitives in its own unit coordinates (entities BYBLOCK).
  block(name, prims){
    name = dwDxfName(name);
    if(this.blocks.has(name)) return name;
    const body = [];
    prims.forEach(P => {
      if(P.t === "p"){
        this.polyEnt(body, P.pts, !!P.z, "0", 0);
        if(P.z && P.fi && P.fi !== "#FFFFFF" && (P.pts.length === 6 || P.pts.length === 8)){
          const p = P.pts, q = p.length === 8 ? [p[0], p[1], p[2], p[3], p[6], p[7], p[4], p[5]] : [p[0], p[1], p[2], p[3], p[4], p[5], p[4], p[5]];
          const g = DwDxf.g, N = DwDxf.num;
          g(body, 0, "SOLID"); g(body, 8, "0"); g(body, 62, 0);
          for(let k = 0; k < 4; k++){ g(body, 10 + k, N(q[2 * k])); g(body, 20 + k, N(q[2 * k + 1])); g(body, 30 + k, "0.0"); }
        }
      } else if(P.t === "c"){ const g = DwDxf.g, N = DwDxf.num; g(body, 0, "CIRCLE"); g(body, 8, "0"); g(body, 62, 0); g(body, 10, N(P.x)); g(body, 20, N(P.y)); g(body, 30, "0.0"); g(body, 40, N(P.r)); }
      else if(P.t === "x") this.textEnt(body, P.s, P.x, P.y, P.h * 0.72, P.r || 0, P.al, P.va, "0", 0);
    });
    this.blocks.set(name, body);
    return name;
  }
  toString(){
    const a = [], g = DwDxf.g, N = DwDxf.num;
    const e = isFinite(this.ext[0]) ? this.ext : [0, 0, 1, 1];
    g(a, 0, "SECTION"); g(a, 2, "HEADER");
    g(a, 9, "$ACADVER"); g(a, 1, "AC1009");
    g(a, 9, "$DWGCODEPAGE"); g(a, 3, "ANSI_1252");
    g(a, 9, "$INSBASE"); g(a, 10, "0.0"); g(a, 20, "0.0"); g(a, 30, "0.0");
    g(a, 9, "$EXTMIN"); g(a, 10, N(e[0])); g(a, 20, N(e[1])); g(a, 30, "0.0");
    g(a, 9, "$EXTMAX"); g(a, 10, N(e[2])); g(a, 20, N(e[3])); g(a, 30, "0.0");
    g(a, 9, "$LTSCALE"); g(a, 40, "1.0");
    g(a, 0, "ENDSEC");
    g(a, 0, "SECTION"); g(a, 2, "TABLES");
    g(a, 0, "TABLE"); g(a, 2, "LTYPE"); g(a, 70, this.lts.size + 1);
    g(a, 0, "LTYPE"); g(a, 2, "CONTINUOUS"); g(a, 70, 0); g(a, 3, "Solid line"); g(a, 72, 65); g(a, 73, 0); g(a, 40, "0.0");
    this.lts.forEach((pat, n) => {
      g(a, 0, "LTYPE"); g(a, 2, n); g(a, 70, 0); g(a, 3, n.toLowerCase()); g(a, 72, 65); g(a, 73, pat.length);
      g(a, 40, N(pat.reduce((s, v) => s + Math.abs(v), 0)));
      pat.forEach(v => g(a, 49, N(v)));
    });
    g(a, 0, "ENDTAB");
    g(a, 0, "TABLE"); g(a, 2, "LAYER"); g(a, 70, this.layers.size);
    this.layers.forEach((L, n) => { g(a, 0, "LAYER"); g(a, 2, n); g(a, 70, L.fl || 0); g(a, 62, L.aci || 7); g(a, 6, L.lt || "CONTINUOUS"); });
    g(a, 0, "ENDTAB");
    g(a, 0, "TABLE"); g(a, 2, "STYLE"); g(a, 70, this.styles.size + 1);
    g(a, 0, "STYLE"); g(a, 2, "STANDARD"); g(a, 70, 0); g(a, 40, "0.0"); g(a, 41, "1.0"); g(a, 50, "0.0"); g(a, 71, 0); g(a, 42, "2.5"); g(a, 3, "arial.ttf"); g(a, 4, "");
    this.styles.forEach((S, n) => { g(a, 0, "STYLE"); g(a, 2, n); g(a, 70, 0); g(a, 40, "0.0"); g(a, 41, N(S.w || 1)); g(a, 50, "0.0"); g(a, 71, 0); g(a, 42, "2.5"); g(a, 3, DwDxf.txt(S.f || "arial.ttf")); g(a, 4, ""); });
    g(a, 0, "ENDTAB");
    if(this.dimst && typeof dwDxfDimStyle === "function") dwDxfDimStyle(this, g, N, a);
    g(a, 0, "ENDSEC");
    g(a, 0, "SECTION"); g(a, 2, "BLOCKS");
    this.blocks.forEach((body, n) => { const bp = this.bbase.get(n) || [0, 0]; g(a, 0, "BLOCK"); g(a, 8, "0"); g(a, 2, n); g(a, 70, this.bflag.get(n) || 0); g(a, 10, N(bp[0])); g(a, 20, N(bp[1])); g(a, 30, "0.0"); g(a, 3, n); for(let i = 0; i < body.length; i++) a.push(body[i]); g(a, 0, "ENDBLK"); g(a, 8, "0"); });
    g(a, 0, "ENDSEC");
    g(a, 0, "SECTION"); g(a, 2, "ENTITIES");
    this.ents.forEach(f => f(a));
    g(a, 0, "ENDSEC");
    g(a, 0, "EOF");
    return a.join("\r\n") + "\r\n";
  }
}
// The sheet itself as DXF (millimetres): used for pole and rack details.
class DwDxfSheet {
  constructor(){ this.w = new DwDxf(); this.kind = "dxfsheet"; this.st = {}; }
  page(w, h){ this.W = w; this.H = h; }
  style(o){ this.st = Object.assign({stroke:null, fill:null, lw:0.25}, o || {}); }
  layerNow(){ const c = this.st.stroke || this.st.fill || "#000000", aci = dwNearestAci(c); return this.w.layer("SHEET-" + aci, aci); }
  path(subs, closed){
    if(!this.st.stroke && !this.st.fill) return;
    const L = this.layerNow();
    subs.forEach((p, k) => {
      if(!p || p.length < 4) return;
      const z = Array.isArray(closed) ? closed[k] : closed;
      if(this.st.fill && z && (p.length === 6 || p.length === 8) && this.st.fill !== "#FFFFFF" && (this.st.op == null || this.st.op > 0.5)) this.w.solid(p, L);
      if(this.st.stroke) this.w.poly(p, z, L);
    });
  }
  circle(cx, cy, r){ if(this.st.stroke || this.st.fill) this.w.circ(cx, cy, r, this.layerNow()); }
  text(s, x, y, o){ const O = o || {}; const aci = dwNearestAci(O.color || "#000000"); this.w.text(s, x, y, (O.size || 2.5) * 0.72, O.rot || 0, O.al, O.va, this.w.layer("SHEET-TEXT-" + aci, aci)); }
  get noImage(){ return true; }
  image(){}
  clip(){} unclip(){}
  end(){ return this.w.toString(); }
}

// ════════════════════════════════════════════════════════════════════════════
//  THE SHEET
// ════════════════════════════════════════════════════════════════════════════
const DW_INK = "#1A1A2E", DW_MUTE = "#5F6E82", DW_NAVY = "#1B3A6B", DW_LINE = "#9AA7B8";
function dwSheetGeom(d, paper){
  const P = DW_PAPER[paper || d.paper || "A1"] || DW_PAPER.A1, W = P[0], H = P[1], strip = dwStripW(W);
  const fx0 = 20, fy0 = 10, fx1 = W - 10, fy1 = H - 10, sx0 = fx1 - strip;
  return {W, H, strip, fx0, fy0, fx1, fy1, sx0, f:Math.max(0.62, Math.min(1, strip / 180)), area:{x:fx0 + 2, y:fy0 + 2, w:sx0 - fx0 - 4, h:fy1 - fy0 - 4}};
}
// World → sheet for the plan, at the drawing's plot scale (or fitted).
function dwPlanXf(d, A){
  const e = dwRefExt(d), k = 1 / dwWpm(d), cx = (e.minX + e.maxX) / 2, cy = (e.minY + e.maxY) / 2;
  return {k, X:x => A.x + A.w / 2 + (x - cx) * k, Y:y => A.y + A.h / 2 + (y - cy) * k, IX:x => cx + (x - A.x - A.w / 2) / k, IY:y => cy + (y - A.y - A.h / 2) / k, e};
}
function dwPaintPrims(P, prims, xf, hold){      // hold: the numbers and tags are kept back, to be placed when all are known (v351)
  const mp = pts => { const o = new Array(pts.length); for(let i = 0; i < pts.length; i += 2){ o[i] = xf.X(pts[i]); o[i + 1] = xf.Y(pts[i + 1]); } return o; };
  for(const p of prims){
    if(p.t === "p"){ P.style({stroke:p.st || null, fill:p.fi || null, lw:p.lw || 0.25, dash:p.dash || null, op:p.op == null ? 1 : p.op}); P.path([mp(p.pts)], !!p.z); }
    else if(p.t === "m"){ P.style({stroke:p.st || null, fill:p.fi || null, lw:p.lw || 0.1, op:p.op == null ? 1 : p.op, eo:true}); P.path(p.sub.map(mp), true); }
    else if(p.t === "l"){
      if(!p.segs || p.segs.length < 4) continue;
      const subs = [];
      for(let i = 0; i + 3 < p.segs.length; i += 4) subs.push([xf.X(p.segs[i]), xf.Y(p.segs[i + 1]), xf.X(p.segs[i + 2]), xf.Y(p.segs[i + 3])]);
      P.style({stroke:p.st || DW_INK, lw:p.lw || 0.25, dash:p.dash || null}); P.path(subs, false);
    }
    else if(p.t === "c"){ P.style({stroke:p.st || null, fill:p.fi || null, lw:p.lw || 0.25}); P.circle(xf.X(p.x), xf.Y(p.y), p.r * xf.k); }
    else if(hold && p.t === "x" && p.lb && p.h > 0 && String(p.s || "")) hold.push(p);
    else if(p.t === "x"){ const sz = p.h * xf.k; if(sz < 0.45) continue; const e = p.s2 ? sz * (p.va === "t" ? 0 : p.va === "m" ? 0.5 : 0.98) : 0;
      P.text(p.s, xf.X(p.x), xf.Y(p.y) + e, {size:sz, bold:!!p.b, al:p.al, va:p.va, rot:p.r || 0, color:p.co || DW_INK, halo:!!p.halo}); if(p.s2) P.text(p.s2, xf.X(p.x), xf.Y(p.y) + e - 0.98 * sz, {size:sz * 0.86, bold:false, al:p.al, va:p.va, rot:0, color:p.co || DW_INK, halo:!!p.halo}); }      // v375: s2, a second line under it
  }
}
// The background, clipped to the drawing area by the caller.
function dwPaintBg(P, d, bg, xf, A, opt){
  if(!bg) return;
  const o = opt || {}, gray = d.bgMode !== "color";
  if(bg.kind === "img"){
    const q = bg.px || {k:1, x:0, y:0};      // v385
    P.image({url:bg.url, w:bg.w, h:bg.h}, xf.X(q.x), xf.Y(q.y - bg.h * q.k), bg.w * q.k * xf.k, bg.h * q.k * xf.k);
    if(gray){ P.style({fill:"#FFFFFF", op:0.35}); P.path([[A.x, A.y, A.x + A.w, A.y, A.x + A.w, A.y + A.h, A.x, A.y + A.h]], true); }
    return;
  }
  if(bg.pl > 0 && typeof _dwPlLoops === "function") return dwPaintPl(P, bg, xf, A, o, gray);
  const ox = bg.o ? bg.o[0] : 0, oy = bg.o ? bg.o[1] : 0;
  const X0 = A.x - 2, X1 = A.x + A.w + 2, Y0 = A.y - 2, Y1 = A.y + A.h + 2;
  bg.layers.forEach(L => {
    if(o.hide && o.hide[L.n] === false) return;
    const subs = [], cl = [], fsub = [];
    for(const g of L.polys){
      if(g.f === 2) continue;                 // a hatch's boundary is not drawn
      const p = g.p, m = new Array(p.length);
      let a = Infinity, b = Infinity, c = -Infinity, e = -Infinity;
      for(let i = 0; i < p.length; i += 2){
        const x = xf.X(p[i] + ox), y = xf.Y(p[i + 1] + oy);
        m[i] = x; m[i + 1] = y;
        if(x < a) a = x; if(x > c) c = x; if(y < b) b = y; if(y > e) e = y;
      }
      if(c < X0 || a > X1 || e < Y0 || b > Y1) continue;
      if(g.f === 1) fsub.push(m); else { subs.push(m); cl.push(!!g.z); }
    }
    if(fsub.length){ P.style({fill:gray ? "#9AA5B1" : dwAci(L.c), op:0.55, eo:true}); P.path(fsub, true); }
    if(subs.length){ P.style({stroke:gray ? "#9AA5B1" : dwAci(L.c), lw:0.13}); P.path(subs, cl); }
    const tc = gray ? "#6B7785" : dwAci(L.c);
    for(const t of L.texts){
      const sz = t.h * xf.k;
      if(sz < 0.9) continue;
      const x = xf.X(t.x + ox), y = xf.Y(t.y + oy);
      if(x < X0 || x > X1 || y < Y0 || y > Y1) continue;
      let r = ((t.r || 0) % 360 + 360) % 360, al = t.al;
      if(r > 90.5 && r <= 270.5){ r -= 180; al = al === "l" ? "r" : al === "r" ? "l" : al; }
      P.text(t.s, x, y, {size:sz, al, va:t.va, rot:r, color:tc});
    }
  });
}
// v388: a page of a PDF as it was plotted: one thing after the other, each in its own colour, its lines as wide as on that paper at the size it has on this
// sheet. Neighbours of one kind go into one path.
function dwPaintPl(P, bg, xf, A, o, gray){
  const ox = bg.o ? bg.o[0] : 0, oy = bg.o ? bg.o[1] : 0, X0 = A.x - 2, X1 = A.x + A.w + 2, Y0 = A.y - 2, Y1 = A.y + A.h + 2, by = new Map(), mm = bg.pl * xf.k;
  bg.layers.forEach(L => {
    if(o.hide && o.hide[L.n] === false) return;
    const own = g => { const k = g.id == null ? g : g.id; let q = by.get(k); if(!q) by.set(k, q = {n:g.n || 0, L, F:[], S:[], X:[]}); return q; };
    L.polys.forEach(g => { if(g.f !== 2) own(g)[g.f === 1 ? "F" : "S"].push(g); }); L.texts.forEach(t => own(t).X.push(t));
  });
  let now = null, subs = [], cl = []; const put = () => { if(now && subs.length){ P.style(now.st); P.path(subs, now.st.fill ? true : cl); } now = null; subs = []; cl = []; };
  const sheet = p => { const m = new Array(p.length); let a = Infinity, b = Infinity, c = -Infinity, e = -Infinity; for(let i = 0; i < p.length; i += 2){ const x = m[i] = xf.X(p[i] + ox), y = m[i + 1] = xf.Y(p[i + 1] + oy); if(x < a) a = x; if(x > c) c = x; if(y < b) b = y; if(y > e) e = y; } return c < X0 || a > X1 || e < Y0 || b > Y1 || Math.max(c - a, e - b) < 0.02 ? null : m; };
  const add = (k, st, L, c) => { if(!L.length) return; if(!now || now.k !== k || subs.length > 4000){ put(); now = {k, st}; } L.forEach((m, i) => { subs.push(m); cl.push(!!c[i]); }); };
  [...by.values()].sort((p, q) => p.n - q.n).forEach(q => {
    if(q.F.length){ const g = q.F[0], col = _dwPlCol(_dwPlInk(g, q.L), gray, 1), op = g.op > 0 ? g.op : 1, L = _dwPlLoops(q.F).map(sheet).filter(Boolean); if(op < 1 || g.mu) put(); add(["f", col, op, g.mu ? 1 : 0].join(), {fill:col, op, mu:g.mu ? 1 : 0}, L, []); if(op < 1 || g.mu) put(); }
    q.S.forEach(g => { const m = sheet(g.p); if(!m) return; let c = _dwPlCol(_dwPlInk(g, q.L), gray, 0); if(g.op > 0 && g.op < 1) c = "#" + _dwRgb(c).map(v => Math.round(255 * (1 - (1 - v) * g.op)).toString(16).padStart(2, "0")).join(""); const lw = Math.max(0.05, (g.lw || 13) / 100 * mm); add(["s", c, lw.toFixed(3)].join(), {stroke:c, lw}, [m], [g.z]); });
    q.X.forEach(t => { const sz = t.h / 0.716 * xf.k, x = xf.X(t.x + ox), y = xf.Y(t.y + oy), r = ((t.r || 0) % 360 + 360) % 360, a = r * Math.PI / 180, w = (t.w > 0 ? t.w : t.h * 0.62 * t.s.length) * xf.k, x1 = x + w * Math.cos(a), y1 = y + w * Math.sin(a); if(sz < 0.5 || Math.max(x, x1) < X0 - sz || Math.min(x, x1) > X1 + sz || Math.max(y, y1) < Y0 - sz || Math.min(y, y1) > Y1 + sz) return; put(); P.text(t.s, x, y, {size:sz, al:t.al, va:t.va, rot:r, bold:/b/.test(t.pf || ""), it:/i/.test(t.pf || ""), face:/s/.test(t.pf || "") ? "s" : /m/.test(t.pf || "") ? "m" : "", wid:t.w > 0 ? t.w * xf.k : 0, color:_dwPlCol(_dwPlInk(t, q.L), gray, 0)}); });
  });
  put();
}
// v351: numbers and tags take the free places beside their symbol, as on the screen (79), so that none is printed over another. The name of
// a room and its area stay one under the other and go a little higher or lower when a device stands there; the text of a cable or a tray
// may slide along it, no further than it is long, or go to its other side, where no wall and no other cable runs through it if there is such a place (v375), and is left out where nothing is free (the schedule has it).
function _dwHeldAlt(p, em){      // em (v375): how wide the words are, as measured already
  const q = p.lb, w = p.h * (em || dwTextEm(p.s, !!p.b)), a = (p.r || 0) * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), half = q.L > 0 ? Math.max(0, (q.L - w) / 2) : w * 2.1, fw = q.fb ? q.fb[0] : half, bk = q.fb ? q.fb[1] : half, K = [0]; [0.35, 0.7, 1.06, 1.5, 2.1, 3, 4.2, 6].forEach(k => { if(k * w <= fw) K.push(k * w); if(k * w <= bk) K.push(-k * w); }); if(fw > 0) K.push(fw); if(bk > 0) K.push(-bk);
  const dn = q.o ? Math.sign(q.o) * (2 * Math.abs(q.o) + p.h * 0.8) : p.h * 1.05, out = []; [0, -dn].forEach(e => K.forEach(k => { if(e || k) out.push([p.x + k * c - e * s, p.y + k * s + e * c]); })); return out;
}
function _dwPaintHeld(P, L, xf, bg, A, Ln){
  let R = null; const T = L.map(p => { const q = p.lb, room = q.p >= 2 && q.p < 3, al = q.p >= 4.5 && p.r != null ? _dwHeldAlt(p) : null; return {p:q.p == null ? 1 : room ? (q.p > 2 ? 0.6 : 0.5) : q.p, alt:al, x:p.x, y:p.y, h:p.h, r:p.r || 0, al:p.al || "l", va:p.va || "b", em:p.s2 ? _dwLbEm(p) : dwTextEm(p.s, !!p.b), l2:p.s2 ? 1 : 0, u:q.u, mk:q.mk, in:q.in, cx:q.R ? q.x : p.x, cy:q.R ? q.y : p.y, R:q.R || (p.r || room || q.p === 0 || q.p >= 4 ? 0 : p.h * 1.15)}; });      // a door's number has no symbol: it may step aside by its own height
  const n = T.length; if(n && n <= 6000 && typeof dwLbPlace === "function") try{
    if(bg && bg.layers && xf.IX){ const a = [xf.IX(A.x), xf.IY(A.y), xf.IX(A.x + A.w), xf.IY(A.y + A.h)], ox = bg.o ? bg.o[0] : 0, oy = bg.o ? bg.o[1] : 0; bg.layers.forEach(l => (l.texts || []).forEach(t => { const x = t.x + ox, y = t.y + oy; if(T.length - n < 4000 && t.s && t.h > 0 && x > a[0] && x < a[2] && y > a[1] && y < a[3] && t.h * xf.k > 0.9) T.push({p:0, x, y, h:t.h, r:t.r || 0, al:t.al || "l", va:t.va || "b", em:dwTextEm(t.s, false), cx:0, cy:0, R:0}); })); }
    R = dwLbPlace(T, 1e9, false, [1, 0.84], Ln);
  }catch(e){ console.warn("tags", e); R = null; }
  L.forEach((p, i) => { const r = R && R[i]; if(R && !r && p.lb.p >= 4.5) return; dwPaintPrims(P, [Object.assign({}, p, r && r !== T[i] ? {x:r.x, y:r.y, h:r.h, al:r.al, va:r.va} : null, {halo:true})], xf); });      // v375: a line that runs behind a text stops beside its letters
}
// Everything ELV on the plan, in drawing order.
function dwPaintPlan(P, d, bg, xf, A, opt){
  const o = opt || {}, V = o.view || {}, held = [];
  const sysOn = s => !V.sys || V.sys[s] !== false;
  P.clip(A.x, A.y, A.w, A.h);
  if(o.bg !== false) dwPaintBg(P, d, bg, xf, A, {hide:V.lay});
  // v329: ground areas, pools and parking bays first, under the walls, cables and devices
  const under = it => { const K = dwKind(it.k); return !!(K && K.under); };
  const paintItem = it => {
    if(!sysOn(dwSysOf(it))) return;
    const st = o.status ? DW_MARK[dwStatusOf(d.id, it.id)].c : null;
    dwPaintPrims(P, dwItemPrims(it, d, {color:st || undefined, label:o.lbl !== false}), xf, held);
  };
  (d.items || []).filter(under).forEach(paintItem);
  if(o.arch !== false && typeof dwArchPrims === "function"){ if(typeof dwArchSync === "function") dwArchSync(d); dwPaintPrims(P, dwArchPrims(d, {view:V, hatch:true}), xf, held); }
  if(V.zones !== false) (d.zones || []).forEach(z => dwPaintPrims(P, dwZonePrims(z, d), xf, held));
  if(o.cov !== false && dwUpm(d)) (d.items || []).forEach(it => { const K = dwKind(it.k); if(K && K.cam && sysOn("cctv") && !(it.p && it.p.nocov)) dwPaintPrims(P, dwCovPrims(it, d), xf); });
  if(V.blind && dwUpm(d) && sysOn("cctv") && typeof dwBlindPrims === "function") dwPaintPrims(P, dwBlindPrims(d, V.blv), xf);      // v355
  if(V.det && dwUpm(d) && sysOn("fa") && typeof dwDetCovPrims === "function") (d.items || []).forEach(it => dwPaintPrims(P, dwDetCovPrims(it, d), xf));   // v325
  if(d.lux && d.lux.on && sysOn("lit") && typeof dwLxPrims === "function") dwPaintPrims(P, dwLxPrims(d), xf);   // v371: light levels
  if(o.cab !== false && V.tray !== false && typeof dwMepTrayPrims === "function") (d.trays || []).forEach(t => { if(dwTrayOn(t, V)) dwPaintPrims(P, dwMepTrayPrims(t, d, {label:o.lbl !== false}), xf, held); });
  if(o.cab !== false) (d.cables || []).forEach(c => { if(dwCabOn(c, d, V)) dwPaintPrims(P, dwCablePrims(c, d, {label:o.lbl !== false}), xf, held); });
  (d.items || []).filter(it => !under(it)).forEach(paintItem);
  if(o.cab !== false && typeof dwBldInPrims === "function") dwPaintPrims(P, dwBldInPrims(d, V, {label:o.lbl !== false}), xf);      // v345: cables that come from other floors
  if(held.length) _dwPaintHeld(P, held, xf, o.bg !== false ? bg : null, A, dwLbLines(d, V, o.cab !== false, o.cab !== false && V.tray !== false, o.arch !== false));
  if(V.notes !== false) (d.notes || []).forEach(n => dwPaintPrims(P, dwNotePrims(n, d), xf));
  // v355: faults, the differences between two revisions, and handover notes, over everything
  if(V.flt && typeof dwFaultPrims === "function") dwPaintPrims(P, dwFaultPrims(d, dwFaults(d), dwSymR(d)), xf);
  if(o.cmp && typeof dwCmpPrims === "function") dwPaintPrims(P, dwCmpPrims(o.cmp, d, dwSymR(d)), xf);
  if(o.pins && typeof dwPnPrims === "function") dwPaintPrims(P, dwPnPrims(o.pins, 3.2 * Math.max(0.6, Math.min(1, A.w / 600)) / xf.k), xf);
  P.unclip();
}
function dwNorthArrow(P, x, y, s, ang){
  const a = -(Number(ang) || 0) * Math.PI / 180, ca = Math.cos(a), sa = Math.sin(a);
  const T = (px, py) => [x + (px * ca - py * sa) * s, y + (px * sa + py * ca) * s];
  const tip = T(0, 1), l = T(-0.42, -0.72), r = T(0.42, -0.72), m = T(0, -0.35);
  P.style({stroke:DW_INK, fill:DW_INK, lw:0.25}); P.path([[tip[0], tip[1], l[0], l[1], m[0], m[1]]], true);
  P.style({stroke:DW_INK, fill:"#FFFFFF", lw:0.25}); P.path([[tip[0], tip[1], m[0], m[1], r[0], r[1]]], true);
  P.style({stroke:DW_INK, lw:0.25}); P.circle(x, y, s * 1.12);
  const n = T(0, 1.42);
  P.text("N", n[0], n[1], {size:s * 0.55, bold:true, al:"c", va:"m", color:DW_INK, rot:0});
}
function dwScaleBar(P, d, xf, x, y, maxW){
  const u = dwUpm(d);
  if(!u) return;
  const mmPerM = xf.k * u;
  let L = maxW * 0.8 / mmPerM;
  const p = Math.pow(10, Math.floor(Math.log10(L))), n = L / p;
  L = (n >= 5 ? 5 : n >= 2 ? 2 : 1) * p;
  const w = L * mmPerM, h = 1.6;
  for(let i = 0; i < 4; i++){
    P.style({stroke:DW_INK, fill:i % 2 ? "#FFFFFF" : DW_INK, lw:0.2});
    P.path([[x + w * i / 4, y, x + w * (i + 1) / 4, y, x + w * (i + 1) / 4, y + h, x + w * i / 4, y + h]], true);
  }
  const lb = v => v >= 1 ? (Math.round(v * 100) / 100).toLocaleString("en-GB") : Math.round(v * 1000) + " mm";
  P.text("0", x, y + h + 1, {size:1.9, al:"c", va:"b", color:DW_INK});
  P.text(lb(L / 2), x + w / 2, y + h + 1, {size:1.9, al:"c", va:"b", color:DW_INK});
  P.text(lb(L) + (L >= 1 ? " m" : ""), x + w, y + h + 1, {size:1.9, al:"c", va:"b", color:DW_INK});
  // v331: the ratio beside the bar, as on the title block
  const N = 1000 / mmPerM, sc = Number(d.scale) || 0;
  const rt = sc ? "1:" + Math.round(N) : "\u2248 1:" + (N >= 100 ? Math.round(N / 5) * 5 : Math.round(N));
  P.text(rt, x + w + 4, y + h / 2, {size:2.2, bold:true, va:"m", color:DW_INK});
}
function dwScaleText(d, xf, paper){
  const u = dwUpm(d);
  if(!u) return "NOT TO SCALE";
  const N = Number(d.scale) || 0;
  if(N > 0) return `1:${N} @ ${paper}`;
  const real = 1000 / (xf.k * u);
  if(N < 0) return `1:${Math.round(real)} @ ${paper}`;      // v331: automatic standard scale
  return `≈ 1:${real >= 100 ? Math.round(real / 5) * 5 : Math.round(real)} @ ${paper} (fitted)`;
}
// What the legend lists: only what is on this sheet (nothing empty prints).
function dwLegendRows(d, opt){
  const o = opt || {}, V = o.view || {}, rows = [];
  const cnt = {};
  (d.items || []).forEach(it => { if(V.sys && V.sys[dwSysOf(it)] === false) return; cnt[it.k] = (cnt[it.k] || 0) + 1; });
  DW_SYS_ORDER.forEach(s => Object.keys(DW_KINDS).filter(k => DW_KINDS[k].sys === s && cnt[k]).forEach(k => rows.push({t:"sym", k, lb:DW_KINDS[k].lb, n:cnt[k]})));
  if(o.cab !== false){
    const ct = {};
    (d.cables || []).forEach(c => { if(dwCabOn(c, d, V)) ct[c.t] = (ct[c.t] || 0) + dwCableLen(c, d).total * (typeof dwCbNq === "function" ? dwCbNq(c) : 1); });
    if(typeof dwRtLegendCab === "function") dwRtLegendCab(d, ct, rows, V);       // v314: by system, with the standard
    else Object.keys(ct).forEach(t => rows.push({t:"cab", c:t, lb:(DW_CABLES[t] || DW_CABLES.cat6).lb, n:dwUpm(d) ? dwCeilM(ct[t]) + " m" : ""}));
  }
  if(typeof dwMepLegend === "function" && V.tray !== false) dwMepLegend(d, rows, o);
  const zk = {};
  if(V.zones !== false) (d.zones || []).forEach(z => { if(z.t === "rcl" && window._dwRclLast && typeof dwRclRev === "function" && dwRclRev(z, d) !== String(d.rev || "")) return; zk[z.t] = (zk[z.t] || 0) + 1; });      // v347: areas switched off, and the older clouds left out, are not on the sheet
  Object.keys(zk).forEach(t => rows.push({t:"zone", z:t, lb:(DW_ZONE_KIND[t] || DW_ZONE_KIND.zone).lb, n:zk[t]}));
  // v347: only where the cameras are shown: the fire alarm sheet of "one sheet per system" explained camera coverage
  if(o.cov !== false && dwUpm(d) && !(V.sys && V.sys.cctv === false) && (d.items || []).some(it => dwKind(it.k) && dwKind(it.k).cam && !(it.p && it.p.nocov))){
    const L = dwCovLevels(d);
    rows.push({t:"head", lb:L.std === DW_COV_STD.dori ? "Coverage — IEC 62676-4:2014 (DORI)" : "Coverage — IEC 62676-4:2025"});
    L.levels.slice().sort((a, b) => a.ppm - b.ppm).forEach(l => rows.push({t:"cov", c:l.c, lb:`${l.lb} ≥ ${l.ppm} px/m`}));
  }
  if(o.status){
    rows.push({t:"head", lb:"Progress on site"});
    DW_MARK_ORDER.forEach(s => rows.push({t:"cov", c:DW_MARK[s].c, lb:DW_MARK[s].lb, solid:true}));
  }
  // v355: what the new colours on the plan mean
  if(V.blind && dwUpm(d) && !(V.sys && V.sys.cctv === false) && typeof dwBlLevel === "function"){ const l = dwBlLevel(d, V.blv); if(l) rows.push({t:"cov", c:"#D50000", lb:`Seen by no camera (${l.lb})`}); }
  if(V.flt && typeof DW_FLT !== "undefined") rows.push({t:"head", lb:"Faults and maintenance"}, {t:"cov", c:DW_FLT.red.c, lb:DW_FLT.red.lb, solid:true}, {t:"cov", c:DW_FLT.due.c, lb:DW_FLT.due.lb, solid:true});
  if(o.cmp && typeof DW_CMP_C !== "undefined") rows.push({t:"head", lb:"Changes"}, ...[["add", "Added"], ["del", "Removed"], ["mov", "Moved"], ["chg", "Changed"]].map(q => ({t:"cov", c:DW_CMP_C[q[0]], lb:q[1], solid:true})));
  if(o.pins && typeof DW_PN !== "undefined") rows.push({t:"head", lb:"Handover notes"}, ...Object.keys(DW_PN).map(k => ({t:"cov", c:DW_PN[k].c, lb:DW_PN[k].lb, solid:true})));
  return rows;
}
function dwPaintLegendRow(P, d, r, x, y, w, rh, f){
  const sz = 2.1 * f, sx = x + 4.5 * f, cy = y + rh / 2;
  if(r.t === "head"){ P.text(dwFitText(r.lb.toUpperCase(), w, sz * 0.9, true), x, cy, {size:sz * 0.9, bold:true, va:"m", color:DW_NAVY}); return; }
  if(r.t === "sym"){
    const R = 2.2 * f, K = dwKind(r.k), col = DW_SYS[K.sys].c;
    let prims;
    if(K.rack) prims = [{t:"p", pts:[sx - R, cy - R * 0.6, sx + R, cy - R * 0.6, sx + R, cy + R * 0.6, sx - R, cy + R * 0.6], z:true, st:col, fi:dwHexMix(col, 0.86), lw:0.2}];
    else prims = dwItemPrims({k:r.k, x:sx, y:cy, a:0, p:{}}, {upm:1, scale:1000, sym:K.door ? R * 2 / 1.9 : R * 2, txt:1, items:[]}, {label:false});
    dwPaintPrims(P, prims, {k:1, X:v => v, Y:v => v});
  } else if(r.t === "cab"){
    const T = DW_CABLES[r.c] || DW_CABLES.cat6;
    P.style({stroke:T.c, lw:T.pipe ? 0.6 : 0.35, dash:T.dash}); P.path([[x, cy, x + 9 * f, cy]], false);
  } else if(r.t === "tray"){
    if(typeof dwMepLegendSym === "function") dwMepLegendSym(P, r, x, cy, f);
  } else if(r.t === "zone"){
    const Z = DW_ZONE_KIND[r.z] || DW_ZONE_KIND.zone;
    P.style({stroke:Z.c, fill:dwHexMix(Z.c, Z.fill), lw:0.25, dash:[1.2, 0.6]}); P.path([[x + 0.5, cy - 1.6 * f, x + 8.5 * f, cy - 1.6 * f, x + 8.5 * f, cy + 1.6 * f, x + 0.5, cy + 1.6 * f]], true);
  } else if(r.t === "cov"){
    P.style({stroke:r.solid ? r.c : dwHexMix(r.c, 0.15), fill:r.c, op:r.solid ? 1 : 0.35, lw:0.15}); P.path([[x + 0.5, cy - 1.6 * f, x + 8.5 * f, cy - 1.6 * f, x + 8.5 * f, cy + 1.6 * f, x + 0.5, cy + 1.6 * f]], true);
  }
  const tx = x + 11 * f, nw = r.n != null && r.n !== "" ? 12 * f : 0;
  P.text(dwFitText(r.lb, w - (tx - x) - nw - 1, sz, false), tx, cy, {size:sz, va:"m", color:DW_INK});
  if(nw) P.text(String(r.n), x + w, cy, {size:sz, bold:true, al:"r", va:"m", color:DW_INK});
}
function _dwBox(P, x, y, w, h, lw, fill){ P.style({stroke:DW_INK, fill:fill || null, lw:lw || 0.25}); P.path([[x, y, x + w, y, x + w, y + h, x, y + h]], true); }
function _dwHL(P, x0, x1, y, lw){ P.style({stroke:DW_INK, lw:lw || 0.18}); P.path([[x0, y, x1, y]], false); }
function _dwVL(P, x, y0, y1, lw){ P.style({stroke:DW_INK, lw:lw || 0.18}); P.path([[x, y0, x, y1]], false); }
// v351: the lettering of the side column is as large as the column has room for. o.rows: the lines the legend and the tables under it need.
function _dwStripF(d, G, o){
  const f = G.f, H = G.fy1 - G.fy0, pI = typeof prjIdent === "function" ? prjIdent(d.project) : null, n = 1 + (d.client ? 1 : 0) + ([d.area, d.site, d.lvl].some(Boolean) ? 1 : 0), rv = o.revs !== false ? Math.min(6, (d.revs || []).length) : 0, top = G.W >= 1000 ? 1.7 : 1.4;
  const nt = o.notes !== false && String(d.gnotes || "").trim(), rows = Math.max(0, Number(o.rows) || 0), two = G.strip >= 140 && rows > 12;
  for(let s = top; s > 1.001; s -= 0.05){ const q = f * s, nl = nt ? dwWrap(d.gnotes, G.strip - 5 * q, 2 * q, false, 10).length : 0; if(q * (22 + 9.5 * n + (pI && pI.logo ? 15 : 0) + 66 + (rv ? 5 + 4.6 * rv : 0) + (nl ? 6 + 2.9 * nl : 0) + (rows ? 10 + (two ? Math.ceil(rows / 2) : rows) * 5 : 0)) + (o.room || 0) * G.strip <= H) return q; }
  return f;
}
// Frame + title strip. Returns the drawing area.
function dwFrame(P, d, G, o){
  const f = G.tf = _dwStripF(d, G, o || {}), x0 = G.sx0, x1 = G.fx1, w = G.strip, pad = 2.5 * f;
  _dwBox(P, G.fx0, G.fy0, G.fx1 - G.fx0, G.fy1 - G.fy0, 0.6);
  _dwVL(P, x0, G.fy0, G.fy1, 0.45);
  let brand = "EJAF Technology", app = "Waseem Shweiky", appT = "Manager";
  try{ brand = reportBrandName(); }catch(e){}
  try{ const b = brandCfg(); if(b && b.approverName != null) app = String(b.approverName || ""); if(b && b.approverTitle != null) appT = String(b.approverTitle || ""); }catch(e){}
  // ── top: company ──
  let y = G.fy1;
  const qr = !P.noImage && typeof dwQrMat === "function" ? dwQrMat(d, o && o.rk) : null, bh = qr ? Math.max(22 * f, 18) : 22 * f, xb = qr ? x1 - bh + pad * 0.4 : x1;      // v355: the code stands in the head of the strip, 15 mm at the least
  if(qr) try{ dwQrPaint(P, qr, x1 - bh + 1.3 * f, y - bh + 1.9 * f, bh - 3.4 * f); }catch(e){ console.warn("qr", e); }
  try{ P.image({url:EJAF_LOGO_IMG, w:192, h:192}, x0 + pad, y - bh + 2.5 * f, qr ? Math.min(bh - 5 * f, 14 * f) : bh - 5 * f, qr ? Math.min(bh - 5 * f, 14 * f) : bh - 5 * f); }catch(e){}
  const tx = qr ? x0 + pad + 16 * f : x0 + pad + bh - 2 * f;
  P.text(dwFitText(brand.toUpperCase(), xb - tx - pad, 4.2 * f, true), tx, y - 8.5 * f, {size:4.2 * f, bold:true, color:DW_NAVY});
  P.text(dwFitText("ELV · Security · Networks", xb - tx - pad, 2.3 * f, false), tx, y - 13.5 * f, {size:2.3 * f, color:DW_MUTE});
  y -= bh; _dwHL(P, x0, x1, y, 0.35);
  // ── project ──
  const kv = (lb, v, yy, hh) => {
    P.text(lb, x0 + pad, yy - 3.2 * f, {size:1.6 * f, bold:true, color:DW_MUTE});
    P.text(dwFitText(v || "—", w - 2 * pad, 2.7 * f, true), x0 + pad, yy - hh + 2.2 * f, {size:2.7 * f, bold:true, color:DW_INK});
  };
  const rowH = 9.5 * f;
  const pI = typeof prjIdent === "function" ? prjIdent(d.project) : null;                 // v341: the project's own logo and colour
  if(pI && pI.logo && !P.noImage){                                                      // a DXF holds no pictures: no empty box there
    const lh = 15 * f, k = Math.min((w - 2 * pad) / pI.w, (lh - 3 * f) / pI.h);
    P.image({url:pI.logo, w:pI.w, h:pI.h}, x0 + (w - pI.w * k) / 2, y - lh + (lh - pI.h * k) / 2, pI.w * k, pI.h * k); y -= lh; _dwHL(P, x0, x1, y);
  }
  if(pI && pI.own){ P.style({stroke:null, fill:pI.color, lw:0}); P.path([[x0, y, x0 + 1.4 * f, y, x0 + 1.4 * f, y - rowH, x0, y - rowH]], true); }
  kv("PROJECT", d.project, y, rowH); y -= rowH; _dwHL(P, x0, x1, y);
  if(d.client){ kv("CLIENT", d.client, y, rowH); y -= rowH; _dwHL(P, x0, x1, y); }
  const loc = [d.area, d.site, d.lvl ? "Level " + d.lvl : ""].filter(Boolean).join(" · ");
  if(loc){ kv("LOCATION", loc, y, rowH); y -= rowH; _dwHL(P, x0, x1, y); }
  const topY = y;
  // ── bottom: title block ──
  const sheet = o.sheet || "1 / 1", status = (DW_STATUS[d.status || "draft"] || DW_STATUS.draft).lb.toUpperCase();
  const tb = 66 * f;
  let yb = G.fy0 + tb;
  _dwHL(P, x0, x1, yb, 0.45);
  const cell = (lb, v, cx, cy, cw, ch, big) => {
    _dwBox(P, cx, cy, cw, ch, 0.18);
    P.text(lb, cx + 1.5 * f, cy + ch - 2.8 * f, {size:1.5 * f, bold:true, color:DW_MUTE});
    P.text(dwFitText(v || "—", cw - 3 * f, big ? 3.2 * f : 2.4 * f, true), cx + 1.5 * f, cy + 1.8 * f, {size:big ? 3.2 * f : 2.4 * f, bold:true, color:DW_INK});
  };
  const titleLines = dwWrap(o.title || dwTitleOf(d), w - 2 * pad, 3.6 * f, true, 2);
  const th = 17 * f;
  P.text("TITLE", x0 + pad, yb - 3 * f, {size:1.5 * f, bold:true, color:DW_MUTE});
  titleLines.forEach((l, i) => P.text(l, x0 + pad, yb - 7.5 * f - i * 4.4 * f, {size:3.6 * f, bold:true, color:DW_NAVY}));
  let cy = yb - th;
  const cw = w / 2, ch = 8.5 * f;
  cy -= ch; cell("DRAWING NO.", d.sheetNo, x0, cy, cw * 1.35, ch, true); cell("REV", d.rev || "0", x0 + cw * 1.35, cy, w - cw * 1.35, ch, true);
  cy -= ch; cell("SCALE", o.scaleText, x0, cy, cw * 1.35, ch); cell("SHEET", sheet, x0 + cw * 1.35, cy, w - cw * 1.35, ch);
  cy -= ch; cell("DATE", o.date || dwToday(), x0, cy, cw * 0.8, ch); cell("STATUS", status, x0 + cw * 0.8, cy, w - cw * 0.8, ch);
  const sh = cy - G.fy0, sw = w / 3;
  const last = (d.revs || []).length ? d.revs[d.revs.length - 1] : null;
  [["DRAWN", (last && last.by) || d.updatedBy || d.createdBy || ""], ["CHECKED", (last && last.chk) || ""], ["APPROVED", (last && last.app) || app]].forEach((c, i) => {
    _dwBox(P, x0 + sw * i, G.fy0, sw, sh, 0.18);
    P.text(c[0], x0 + sw * i + 1.5 * f, G.fy0 + sh - 2.8 * f, {size:1.5 * f, bold:true, color:DW_MUTE});
    const lines = dwWrap(c[1], sw - 3 * f, 2.1 * f, true, 2);
    lines.forEach((l, k) => P.text(l, x0 + sw * i + 1.5 * f, G.fy0 + sh - 6.5 * f - k * 2.8 * f, {size:2.1 * f, bold:true, color:DW_INK}));
    if(i === 2 && c[1] === app && appT) P.text(dwFitText(appT, sw - 3 * f, 1.7 * f), x0 + sw * i + 1.5 * f, G.fy0 + 1.6 * f, {size:1.7 * f, color:DW_MUTE});
  });
  // ── revisions (newest first), above the title block ──
  const revs = (d.revs || []).slice().reverse().slice(0, 6);
  if(revs.length && o.revs !== false){
    const rh = 4.6 * f, hh = 5 * f, n = revs.length;
    const ry0 = yb, ry1 = yb + hh + n * rh;
    const cols = [0, 0.11, 0.3, 0.78, 0.89, 1].map(t => x0 + w * t);
    _dwHL(P, x0, x1, ry1, 0.35);
    P.text("REV", cols[0] + 1.2 * f, ry1 - hh + 1.5 * f, {size:1.5 * f, bold:true, color:DW_MUTE});
    P.text("DATE", cols[1] + 1.2 * f, ry1 - hh + 1.5 * f, {size:1.5 * f, bold:true, color:DW_MUTE});
    P.text("DESCRIPTION", cols[2] + 1.2 * f, ry1 - hh + 1.5 * f, {size:1.5 * f, bold:true, color:DW_MUTE});
    P.text("BY", cols[3] + 1.2 * f, ry1 - hh + 1.5 * f, {size:1.5 * f, bold:true, color:DW_MUTE});
    P.text("APP", cols[4] + 1.2 * f, ry1 - hh + 1.5 * f, {size:1.5 * f, bold:true, color:DW_MUTE});
    _dwHL(P, x0, x1, ry1 - hh);
    revs.forEach((r, i) => {
      const yy = ry1 - hh - (i + 1) * rh, sz = 1.9 * f, by = String(r.by || "").split(/\s+/).map(s => s[0] || "").join("").toUpperCase(), ap = String(r.app || "").split(/\s+/).map(s => s[0] || "").join("").toUpperCase();
      P.text(r.r, cols[0] + 1.2 * f, yy + 1.4 * f, {size:sz, bold:true, color:DW_INK});
      P.text(r.d, cols[1] + 1.2 * f, yy + 1.4 * f, {size:sz, color:DW_INK});
      P.text(dwFitText(r.desc, cols[3] - cols[2] - 2.4 * f, sz), cols[2] + 1.2 * f, yy + 1.4 * f, {size:sz, color:DW_INK});
      P.text(by, cols[3] + 1.2 * f, yy + 1.4 * f, {size:sz, color:DW_INK});
      P.text(ap, cols[4] + 1.2 * f, yy + 1.4 * f, {size:sz, color:DW_INK});
      _dwHL(P, x0, x1, yy, 0.12);
    });
    cols.slice(1, 5).forEach(cx => _dwVL(P, cx, ry0, ry1, 0.12));
    yb = ry1;
  }
  // ── general notes ──
  if(String(d.gnotes || "").trim() && o.notes !== false){
    const lines = dwWrap(d.gnotes, w - 2 * pad, 2 * f, false, 10);
    const nh = 6 * f + lines.length * 2.9 * f;
    P.text("GENERAL NOTES", x0 + pad, yb + nh - 3.4 * f, {size:1.6 * f, bold:true, color:DW_MUTE});
    lines.forEach((l, i) => P.text(l, x0 + pad, yb + nh - 7 * f - i * 2.9 * f, {size:2 * f, color:DW_INK}));
    yb += nh;
    _dwHL(P, x0, x1, yb, 0.35);
  }
  return {legendTop:topY, legendBottom:yb, x0, x1};
}
// One full drawing sheet: frame, strip, legend, plan, north arrow, scale bar.
function dwComposeSheet(P, d, bg, opt){
  const o = opt || {}, paper = o.paper || d.paper || "A1";
  const dd = Object.assign({}, d, {paper, scale:o.scale != null ? o.scale : d.scale});
  const G = dwSheetGeom(dd, paper), f = G.f;
  P.page(G.W, G.H);
  const xf = dwPlanXf(dd, G.area);
  dwPaintPlan(P, dd, bg, xf, G.area, o);
  const rows = dwLegendRows(dd, o), F = dwFrame(P, dd, G, {sheet:o.sheet, scaleText:dwScaleText(dd, xf, paper), title:o.title, rows:rows.length});
  // north arrow and scale bar sit on the plan, in its corners
  dwNorthArrow(P, G.area.x + G.area.w - 12 * f, G.area.y + G.area.h - 14 * f, 7 * f, d.north);
  dwScaleBar(P, dd, xf, G.area.x + 6, G.area.y + 6, Math.min(70, G.area.w * 0.3));
  // legend
  dwPaintLegend(P, dd, rows, F, G);
  return G;
}
// The legend in the title strip, between F.legendTop and F.legendBottom.
function dwPaintLegend(P, dd, rows, F, G){
  const f = G.tf || G.f;
  if(rows.length){
    const x = F.x0 + 2.5 * f, w = G.strip - 5 * f;
    let top = F.legendTop - 1.5 * f;
    P.text("LEGEND", x, top - 3.2 * f, {size:1.8 * f, bold:true, color:DW_NAVY});
    top -= 5.5 * f;
    const avail = top - F.legendBottom - 2 * f;
    let rh = Math.min(6.2 * f, avail / rows.length), cols = 1;
    if(rh < 4.2 * f && G.strip >= 140){ cols = 2; rh = Math.min(6.2 * f, avail / Math.ceil(rows.length / 2)); }
    rh = Math.max(rh, 3.4 * f);
    const per = Math.max(1, Math.floor(avail / rh)) * cols, shown = rows.slice(0, rows.length > per ? per - 1 : per);
    const cw = (w - (cols - 1) * 3) / cols;
    shown.forEach((r, i) => {
      const c = cols === 2 ? Math.floor(i / Math.ceil(shown.length / 2)) : 0, k = cols === 2 ? i % Math.ceil(shown.length / 2) : i;
      dwPaintLegendRow(P, dd, r, x + c * (cw + 3), top - (k + 1) * rh, cw, rh, cols === 2 ? f * 0.9 : f);
    });
    if(rows.length > shown.length) P.text(`+ ${rows.length - shown.length} more — see the device schedule`, x, F.legendBottom + 2 * f, {size:1.8 * f, color:DW_MUTE});
  }
}
// Further sheets share the frame and the title block.
function dwComposeExtra(P, d, kind, chunk, opt){
  const o = opt || {}, paper = o.paper || d.paper || "A1";
  const dd = Object.assign({}, d, {paper});
  const G = dwSheetGeom(dd, paper), f = G.f;
  P.page(G.W, G.H);
  const mep = typeof DW_MEP_SHEETS !== "undefined" && DW_MEP_SHEETS[kind];
  const rk = kind === "rkd" && typeof dwEnPlan === "function" ? dwEnPlan(d, chunk, G) : kind === "pod" && typeof dwPoPlan === "function" ? dwPoPlan(d, chunk, G) : null;     // v309: rack and box details to scale; v310: pole details
  const title = rk ? rk.title : {sched:"Device schedule", rack:"Rack elevations", pole:"Pole details", rooms:"Room schedule", opens:"Door & window schedule", v3d:"3D views", v3e:"3D elevations"}[kind] || (mep && mep.lb) || "Schedule";
  const table = kind === "v3d" || kind === "v3e" ? false : kind === "sched" || kind === "rooms" || kind === "opens" || !!(mep && mep.table);
  const F = dwFrame(P, dd, G, {sheet:o.sheet, scaleText:rk ? rk.scaleText : mep && mep.sc ? mep.sc : table ? "—" : "NOT TO SCALE", title:dwTitleOf(d) + " — " + title, revs:false, notes:false});
  const A = G.area;
  P.text(title.toUpperCase(), A.x + 4, A.y + A.h - 7, {size:4.2 * f, bold:true, color:DW_NAVY});
  if(kind === "sched") dwPaintScheduleRows(P, d, chunk, A, f);
  else if(kind === "rooms" || kind === "opens") dwPaintTable(P, DW_ASCHED_COLS[kind], chunk, A, f);
  else if(mep) dwMepPaint(P, d, kind, chunk, A, f);
  else if(kind === "v3d" || kind === "v3e"){ if(typeof dw3xPaint === "function") dw3xPaint(P, chunk, A, f); }
  else if(rk) rk.paint(P);
  else if(kind === "rack"){
    // v375: a rack with units at the rear is two views, so it gets the room of two
    const two = it => ((it.p || {}).eq || []).some(q => q.sd === "r") ? 2 : 1, cw = (A.w - 8) / Math.max(chunk.reduce((a, it) => a + two(it), 0), 1);
    let x = A.x + 4;
    chunk.forEach(it => { const w = cw * two(it); dwPaintRack(P, it, d, x, A.y + 4, w - 6, A.h - 18); x += w; });
  } else {
    const n = chunk.length, cw = (A.w - 8) / Math.max(n, 2);
    chunk.forEach((it, i) => dwPaintPole(P, it, d, A.x + 4 + cw * i, A.y + 4, cw - 6, A.h - 18));
  }
  return G;
}
function dwScheduleRowsOf(d, opt){
  const V = (opt && opt.view) || {};
  return (d.items || []).filter(it => !(V.sys && V.sys[dwSysOf(it)] === false) && !dwVehIs(it))      // v369: a vehicle is not a device
    .slice().sort((a, b) => DW_SYS_ORDER.indexOf(dwSysOf(a)) - DW_SYS_ORDER.indexOf(dwSysOf(b)) || String(a.tag || "").localeCompare(String(b.tag || ""), undefined, {numeric:true}));
}
function dwPaintScheduleRows(P, d, rows, A, f){
  const cols = [["TAG", 0.13], ["SYSTEM", 0.12], ["TYPE", 0.18], ["MODEL", 0.15], ["IP / ADDRESS", 0.12], ["ZONE / LOCATION", 0.15], ["STATUS", 0.15]];
  const x0 = A.x + 4, w = A.w - 8, rh = 5.2 * f, sz = 2.2 * f;
  let y = A.y + A.h - 14, x = x0;
  P.style({fill:"#EEF3FB", stroke:null}); P.path([[x0, y - rh, x0 + w, y - rh, x0 + w, y, x0, y]], true);
  cols.forEach(c => { P.text(c[0], x + 1.5, y - rh + 1.6 * f, {size:1.8 * f, bold:true, color:DW_NAVY}); x += c[1] * w; });
  y -= rh;
  rows.forEach((it, i) => {
    const p = it.p || {}, K = dwKind(it.k), st = dwStatusOf(d.id, it.id);
    const room = typeof dwRoomOfItem === "function" ? dwRoomOfItem(it, d) : null;      // v347: also one drawn on a wall
    const cells = [it.tag, DW_SYS[K.sys].lb, K.lb, p.m, p.ip || (p.addr ? [p.loop, p.addr].filter(Boolean).join("/") : ""),
      p.z || p.zone || (room ? dwRoomLabel(room) : "") || [d.area, d.site].filter(Boolean).join(" · "), DW_MARK[st].lb];
    if(i % 2){ P.style({fill:"#F7F9FC", stroke:null}); P.path([[x0, y - rh, x0 + w, y - rh, x0 + w, y, x0, y]], true); }
    let xx = x0;
    cells.forEach((v, k) => { P.text(dwFitText(v || "", cols[k][1] * w - 3, sz, k === 0), xx + 1.5, y - rh + 1.6 * f, {size:sz, bold:k === 0, color:k === 6 ? DW_MARK[st].c : DW_INK}); xx += cols[k][1] * w; });
    y -= rh;
    _dwHL(P, x0, x0 + w, y, 0.1);
  });
}
// ── Rack elevation ──
// v336: when a unit is mounted on the rear rails (q.sd = "r") a rear view is
// drawn beside the front one, and each view shows the other side's units as
// dashed outlines. A rack with no rear unit is drawn exactly as before.
function dwPaintRack(P, it, d, x, y, w, h){
  const p = it.p || {}, U = Number(p.u) || 42, eq = (p.eq || []).slice().sort((a, b) => (Number(a.u) || 0) - (Number(b.u) || 0));
  const rear = eq.some(q => q.sd === "r"), pw1 = rear ? (w - 4) / 2 : w;
  const top = y + h - 10, bot = y + 14, avail = top - bot;
  const uh = Math.max(0.6, Math.min(avail / (U + 2), (pw1 - 16) / 13.5));
  const Wr = uh * 13.5, Hr = uh * (U + 2), ry = bot;
  const rail = uh * 10.86;
  P.text(dwFitText(it.tag || "Rack", w, 3.2, true), x + w / 2, top + 4.5, {size:3.2, bold:true, al:"c", color:DW_NAVY});
  P.text(`${U} U · ${p.w || 600} × ${p.d || 1000} mm`, x + w / 2, top + 0.8, {size:2, al:"c", color:DW_MUTE});
  // v307: each unit with its real front (ports, bays, display), patched ports filled
  const RM = typeof dwRkModel === "function" ? dwRkModel(d) : null;
  let faces = 0;
  const panel = (px, side) => {
    const rx = px + (pw1 - Wr) / 2 + 3, lx = rx + (Wr - rail) / 2;
    P.style({stroke:DW_INK, fill:"#F4F6F9", lw:0.4}); P.path([[rx, ry, rx + Wr, ry, rx + Wr, ry + Hr, rx, ry + Hr]], true);
    P.style({stroke:"#7A8899", fill:"#FFFFFF", lw:0.2}); P.path([[lx, ry + uh, lx + rail, ry + uh, lx + rail, ry + uh * (U + 1), lx, ry + uh * (U + 1)]], true);
    const step = uh >= 2.4 ? 1 : uh >= 1.2 ? 2 : 5;
    for(let u = 1; u <= U; u++){
      const yy = ry + uh * u;
      P.style({stroke:"#C5CED8", lw:0.08}); P.path([[lx, yy, lx + rail, yy]], false);
      if(u % step === 0 || u === 1) P.text(String(u), lx - 0.8, yy + uh / 2, {size:Math.min(3.2, uh * 0.62 * step), bold:u % 5 === 0, al:"r", va:"m", color:u % 5 === 0 ? DW_NAVY : DW_INK});
    }
    // the other side's units: dashed outline only
    if(rear) eq.forEach(q => {
      if((q.sd === "r" ? "r" : "f") === side) return;
      const u0 = Math.max(1, Number(q.u) || 1), hh = Math.max(1, Number(q.h) || 1); if(u0 > U) return;
      const y0 = ry + uh * u0, y1 = ry + uh * Math.min(U + 1, u0 + hh);
      P.style({stroke:"#8D99A6", lw:0.15, dash:[0.8, 0.5]}); P.path([[lx + 0.3, y0 + 0.15, lx + rail - 0.3, y0 + 0.15, lx + rail - 0.3, y1 - 0.15, lx + 0.3, y1 - 0.15]], true);
    });
    eq.forEach(q => {
      if(rear && (q.sd === "r" ? "r" : "f") !== side) return;
      const u0 = Math.max(1, Number(q.u) || 1), hh = Math.max(1, Number(q.h) || 1), Q = DW_EQ[q.t] || DW_EQ.other;
      if(u0 > U) return;
      const y0 = ry + uh * u0, y1 = ry + uh * Math.min(U + 1, u0 + hh);
      P.style({stroke:Q.c, fill:dwHexMix(Q.c, 0.78), lw:0.25}); P.path([[lx + 0.3, y0 + 0.15, lx + rail - 0.3, y0 + 0.15, lx + rail - 0.3, y1 - 0.15, lx + 0.3, y1 - 0.15]], true);
      const sz = Math.min(3.6, (y1 - y0) * 0.6, uh * (hh > 1 ? 0.85 : 0.62));
      let RE = null;
      if(RM){ const i = (p.eq || []).indexOf(q); RE = RM.eqs[it.id + ":" + (q.id || "#" + i)]; }
      const lw = RE && typeof dwRkFace === "function" && dwRkFace(P, q, lx + rail * 0.34, y0 + 0.35, lx + rail - 0.6, y1 - 0.35, dwRkUsedPorts(RM, RE), uh) ? rail * 0.34 - 1.6 : rail - 3;
      if(lw < rail - 3) faces++;
      // v375: a name that can be read; on a high unit the rest of it under that
      const N1 = typeof dwRkNameOn === "function" ? dwRkNameOn(q, RE, lw, sz) : [dwFitText(q.n || Q.lb, lw, sz, true), sz], l2 = hh >= 2 ? q.n && N1[0] !== q.n ? q.n : q.m || (N1[0] !== Q.lb ? Q.lb : "") : "", s2 = N1[1] * 0.72;
      P.text(N1[0], lx + 1.5, (y0 + y1) / 2 + (l2 ? N1[1] * 0.5 : 0), {size:N1[1], bold:true, va:"m", color:DW_INK});
      if(l2) P.text(dwFitText(l2, lw, s2, false), lx + 1.5, (y0 + y1) / 2 - N1[1] * 0.62, {size:s2, va:"m", color:"#3F4C59"});
      if(q.w && lw === rail - 3) P.text(q.w + " W", lx + rail - 1.2, (y0 + y1) / 2, {size:Math.min(1.8, sz), al:"r", va:"m", color:DW_MUTE});
    });
    if(rear) P.text(side === "r" ? "REAR" : "FRONT", px + pw1 / 2 + 3, bot - 2, {size:1.9, al:"c", bold:true, color:DW_NAVY});
  };
  if(rear){ panel(x, "f"); panel(x + pw1 + 4, "r"); } else panel(x, "f");
  let used = eq.reduce((a, q) => a + Math.max(1, Number(q.h) || 1), 0);
  if(typeof dwRkSpace === "function"){ try{ used = dwRkSpace(it).used; }catch(e){} }
  const pw = eq.reduce((a, q) => a + (Number(q.w) || 0), 0);
  P.text(`${used} / ${U} U used (${Math.round(used * 100 / U)}%)${pw ? " · " + pw.toLocaleString("en-GB") + " W" : ""}`, x + w / 2, bot - 5, {size:2.1, al:"c", color:DW_INK, bold:true});
  P.text((rear ? "Front and rear views (dashed: on the other side)" : "Front view") + " · TIA-942 / TIA-606 labelling" + (faces ? " · ■ patched □ free" : ""), x + w / 2, bot - 9, {size:1.7, al:"c", color:DW_MUTE});
}
function dwRackSVG(it, d, opt){
  const P = new DwSvg(), W = ((it.p || {}).eq || []).some(q => q.sd === "r") ? 180 : 100, H = Math.max(120, 60 + (Number((it.p || {}).u) || 42) * 2.6);   // v336: front and rear side by side
  P.page(W, H);
  dwPaintRack(P, it, d, 2, 2, W - 4, H - 4);
  return P.end({px:Math.round(((opt && opt.w) || 260) * W / 100), cls:"dw-prev"});
}
// 45° hatching clipped to a rectangle by calculation (so DXF gets it too)
function _dwHatch(P, x0, y0, w, h, step, col){
  P.style({stroke:col || "#B0BAC6", lw:0.1});
  for(let t = x0 - (y0 + h) + step / 2; t < x0 + w - y0; t += step){
    const ya = Math.max(y0, x0 - t), yb = Math.min(y0 + h, x0 + w - t);
    if(yb > ya) P.path([[ya + t, ya, yb + t, yb]], false);
  }
}
// ── Pole detail (side elevation) ──
function dwPaintPole(P, it, d, x, y, w, h){
  const p = it.p || {}, ph = Number(p.ph) > 0 ? Number(p.ph) : 3.3, sec = (Number(p.sec) || 100) / 1000, head = Number(p.head) >= 0 && p.head != null ? Number(p.head) : 0.2;
  const plate = (Number(p.plate) || 300) / 1000, plT = (Number(p.plateT) || 12) / 1000, bolts = Number(p.bolts) || 4, gus = p.gus == null ? 4 : Number(p.gus);
  const fdnOn = p.mount === "fdn", fdn = Array.isArray(p.fdn) ? p.fdn : [600, 600, 800];
  const below = fdnOn ? (Number(fdn[2]) || 800) / 1000 : 0.12;
  const cams = (d.items || []).filter(x2 => x2.p && x2.p.pole === it.id);
  const halfW = Math.max(plate, fdnOn ? (Number(fdn[0]) || 600) / 1000 : 0, 0.9) / 2 + 0.25;
  const s = Math.min((h - 34) / (ph + below + 0.35), (w - 70) / (halfW * 2));
  const cx = x + w * 0.42, gy = y + 16 + below * s;
  P.text(dwFitText(it.tag || "Pole", w, 3.2, true), cx, y + h - 4, {size:3.2, bold:true, al:"c", color:DW_NAVY});
  // ground / slab
  const gx0 = cx - halfW * s - 4, gx1 = cx + halfW * s + 4;
  P.style({stroke:DW_INK, lw:0.5}); P.path([[gx0, gy, gx1, gy]], false);
  for(let hx = gx0; hx < gx1; hx += 2.2){ P.style({stroke:"#8D99A6", lw:0.12}); P.path([[hx, gy, hx - 1.8, gy - 1.8]], false); }
  if(fdnOn){
    const fw = (Number(fdn[0]) || 600) / 1000 * s, fd = below * s;
    P.style({stroke:DW_INK, fill:"#EEF0F3", lw:0.3}); P.path([[cx - fw / 2, gy - fd, cx + fw / 2, gy - fd, cx + fw / 2, gy, cx - fw / 2, gy]], true);
    _dwHatch(P, cx - fw / 2, gy - fd, fw, fd, 2.6, "#B0BAC6");
  }
  // base plate, anchor bolts, gussets
  const pw = plate * s, pt = Math.max(1.1, plT * s), sw = Math.max(2.4, sec * s);
  P.style({stroke:DW_INK, fill:"#D9DEE5", lw:0.3}); P.path([[cx - pw / 2, gy, cx + pw / 2, gy, cx + pw / 2, gy + pt, cx - pw / 2, gy + pt]], true);
  const bx = [cx - pw / 2 + pw * 0.14, cx + pw / 2 - pw * 0.14];
  bx.forEach(b => {
    P.style({stroke:DW_INK, lw:0.35}); P.path([[b, gy - (fdnOn ? Math.min(below * s * 0.7, 18) : 4), b, gy + pt + 2]], false);
    P.style({stroke:DW_INK, fill:"#7A8899", lw:0.2}); P.path([[b - 1, gy + pt, b + 1, gy + pt, b + 1, gy + pt + 1.2, b - 1, gy + pt + 1.2]], true);
  });
  if(gus > 0){
    const gh = Math.min(plate * 0.8, ph * 0.12) * s, gw = Math.max(1.5, (pw - sw) / 2 * 0.85);
    [-1, 1].forEach(side => { P.style({stroke:DW_INK, fill:"#E6EAEF", lw:0.25}); P.path([[cx + side * sw / 2, gy + pt, cx + side * (sw / 2 + gw), gy + pt, cx + side * sw / 2, gy + pt + gh]], true); });
  }
  // shaft and cap
  const ty = gy + ph * s;
  P.style({stroke:DW_INK, fill:"#FFFFFF", lw:0.4}); P.path([[cx - sw / 2, gy + pt, cx + sw / 2, gy + pt, cx + sw / 2, ty, cx - sw / 2, ty]], true);
  P.style({stroke:DW_INK, fill:"#D9DEE5", lw:0.3}); P.path([[cx - sw / 2 - 0.6, ty, cx + sw / 2 + 0.6, ty, cx + sw / 2 + 0.6, ty + 1, cx - sw / 2 - 0.6, ty + 1]], true);
  // the camera head: one round mount per camera
  const hz = Math.max(3, head * s), shown = cams.length ? cams : [{tag:"", _demo:1}, {tag:"", _demo:1}];
  shown.slice(0, 6).forEach((c, i) => {
    const side = i % 2 ? 1 : -1, lvl = Math.floor(i / 2), my = ty - hz * 0.5 - lvl * Math.max(hz, 5);
    const r = Math.max(1.6, sw * 0.55), mx = cx + side * (sw / 2 + r);
    P.style({stroke:DW_INK, fill:"#FFFFFF", lw:0.3}); P.circle(mx, my, r);
    const bodyL = Math.max(7, 0.28 * s), bodyH = Math.max(3, 0.08 * s), bx0 = mx + side * r, bx1 = bx0 + side * bodyL;
    const col = c._demo ? "#9AA5B1" : DW_SYS.cctv.c;
    P.style({stroke:col, fill:dwHexMix(col, 0.8), lw:0.3}); P.path([[bx0, my - bodyH / 2 - 0.6, bx1, my - bodyH / 2 - 1.6, bx1, my + bodyH / 2 - 1.6, bx0, my + bodyH / 2 - 0.6]], true);
    if(c.tag) P.text(c.tag, bx1 + side * 1.5, my - 1, {size:2, al:side > 0 ? "l" : "r", va:"m", bold:true, color:DW_SYS.cctv.c});
  });
  // dimensions
  const dx = cx + halfW * s + 8;
  const dim = (x0, y0, y1, label) => {
    P.style({stroke:DW_INK, lw:0.18}); P.path([[x0, y0, x0, y1]], false);
    [[y0, 1], [y1, -1]].forEach(([yy, dir]) => { P.style({stroke:DW_INK, fill:DW_INK, lw:0.1}); P.path([[x0, yy, x0 - 0.8, yy + dir * 2.2, x0 + 0.8, yy + dir * 2.2]], true); });
    P.text(label, x0 + 1.6, (y0 + y1) / 2, {size:2.2, bold:true, va:"m", color:DW_INK, rot:90, al:"c"});
  };
  P.style({stroke:"#8D99A6", lw:0.12, dash:[1, 0.8]}); P.path([[cx + sw / 2 + 1, ty + 1, dx + 2, ty + 1]], false);
  dim(dx, gy, ty + 1, `${(Math.round(ph * 100) / 100).toFixed(2)} m`);
  if(head > 0){ P.style({stroke:"#8D99A6", lw:0.12, dash:[1, 0.8]}); P.path([[cx + sw / 2 + 1, ty - hz, dx + 8, ty - hz]], false); dim(dx + 7, ty - hz, ty + 1, `${Math.round(head * 100)} cm`); }
  // notes with leaders
  const nx = x + 2, note = (yy, lines) => lines.forEach((l, i) => P.text(dwFitText(l, cx - sw / 2 - nx - 4, 1.9), nx, yy - i * 2.7, {size:1.9, color:DW_INK}));
  note(ty - hz - Math.max(hz, 5) * Math.ceil(Math.min(6, Math.max(2, cams.length)) / 2) - 3, [`CAMERA HEAD ${Math.round(head * 100)} cm`, cams.length ? `${cams.length} camera${cams.length === 1 ? "" : "s"}, round mount each` : "Round mount per camera"]);
  note(gy + ph * s * 0.55, [`SQUARE STEEL POLE ${Math.round(sec * 1000)}×${Math.round(sec * 1000)} mm`, `Finish: ${p.fin || "White (RAL 9016)"}`]);
  note(gy + pt + 12, [`BASE PLATE ${Math.round(plate * 1000)}×${Math.round(plate * 1000)}×${Math.round(plT * 1000)} mm`, `${gus} gussets · ${bolts} anchor bolts`]);
  if(fdnOn) note(gy - 4, [`CONCRETE FOUNDATION`, `${fdn[0]}×${fdn[1]}×${fdn[2]} mm`]);
}
function dwPoleSVG(it, d, opt){
  if(typeof dwPoSVG === "function" && dwPoIs(it)) return dwPoSVG(it, d, opt);      // v310: pole types
  const P = new DwSvg(), W = 120, H = 170;
  P.page(W, H);
  dwPaintPole(P, it, d, 2, 2, W - 4, H - 4);
  return P.end({px:(opt && opt.w) || 300, cls:"dw-prev"});
}

// ════════════════════════════════════════════════════════════════════════════
//  DXF — back to AutoCAD, in the drawing's own coordinates
// ════════════════════════════════════════════════════════════════════════════
const _dwUnitD = {upm:1, scale:1000, sym:2, txt:1, items:[]};
function _dwPrimDxf(W, P, L, lt){
  if(P.t === "p") W.poly(P.pts, !!P.z, L, {lt});
  else if(P.t === "l"){ for(let i = 0; i + 3 < P.segs.length; i += 4) W.line(P.segs[i], P.segs[i + 1], P.segs[i + 2], P.segs[i + 3], L, {lt}); }
  else if(P.t === "m") P.sub.forEach(s => W.poly(s, true, L));
  else if(P.t === "c") W.circ(P.x, P.y, P.r, L);
  else if(P.t === "x"){ const e = P.s2 ? P.h * (P.va === "t" ? 0 : P.va === "m" ? 0.5 : 0.98) : 0; W.text(P.s, P.x, P.y + e, P.h * 0.72, P.r || 0, P.al, P.va, L); if(P.s2) W.text(P.s2, P.x, P.y + e - 0.98 * P.h, P.h * 0.62, 0, P.al, P.va, L); }
}
function dwDxfModel(d, bg, opt){
  const o = opt || {}, W = o.W || new DwDxf(), wpm = dwWpm(d);
  // AIA / NCS layer names when asked (the building already uses them)
  // v297: the background keeps its own layer names, so the file reads as the original plus what was added
  const bgNames = new Set();
  if(o.ncs && typeof dwMepNcs === "function"){ const ly = W.layer.bind(W); W.layer = (n, c, lt) => ly(/^BG-/.test(n) || bgNames.has(n) ? n : dwMepNcs(n), c, lt); }
  const clrLt = () => W.ltype("GRK_CLEARANCE", [2, -1.2].map(v => v * wpm));
  const ltOf = t => { const T = DW_CABLES[t] || DW_CABLES.cat6; return T.dash ? W.ltype("GRK_" + t.toUpperCase(), T.dash.map((v, i) => (i % 2 ? -v : v) * wpm)) : "CONTINUOUS"; };
  // background first (optional): its own layers, its own colours
  if(o.bg && bg && bg.kind === "dxf"){
    const ox = bg.o ? bg.o[0] : 0, oy = bg.o ? bg.o[1] : 0;
    const hid = (o.view && o.view.lay) || {};
    // v299: an editable background goes back object by object, blocks as blocks
    if(bg.cad && typeof dwCadDxfInto === "function") o.cadLeft = dwCadDxfInto(W, bg, hid, bgNames);
    else bg.layers.forEach(Lr => {
      if(hid[Lr.n] === false) return;                              // hidden in the editor: left out
      // v342: two names that shorten to the same 31 letters stay two layers
      let nm = dwDxfName(Lr.n), k2 = 2; while(bgNames.has(nm)) nm = dwDxfName(Lr.n).slice(0, 27) + "_" + (k2++);
      bgNames.add(nm);
      const L = W.layer(nm, Lr.c || 7);
      Lr.polys.forEach(g => { const p = new Array(g.p.length); for(let i = 0; i < g.p.length; i += 2){ p[i] = g.p[i] + ox; p[i + 1] = g.p[i + 1] + oy; } W.poly(p, !!g.z, L); });
      Lr.texts.forEach(t => W.text(t.s, t.x + ox, t.y + oy, t.h, t.r || 0, t.al, t.va, L));   // v299: the drawing's own text height (it was shrunk)
    });
  }
  // the building, on National CAD Standard layers (A-WALL, A-DOOR, S-GRID …)
  if(o.arch !== false && typeof dwArchDxf === "function"){ if(typeof dwArchSync === "function") dwArchSync(d); dwArchDxf(W, d, {view:o.view}); }
  if(d.lux && d.lux.on && typeof dwLxDxf === "function") dwLxDxf(W, d);   // v371
  // zones and coverage under the devices
  (d.zones || []).forEach(z => { const Z = (z.t || "zone").toUpperCase(); const L = W.layer("ELV-AREA-" + Z, dwNearestAci((DW_ZONE_KIND[z.t] || DW_ZONE_KIND.zone).c)); dwZonePrims(z, d).forEach(P => _dwPrimDxf(W, P, L)); });
  if(o.cov !== false && dwUpm(d)) (d.items || []).forEach(it => {
    if(it.p && it.p.nocov) return;
    dwCoverage(it, d).forEach(b => { const L = W.layer("ELV-CCTV-COV-" + b.lvl.lb, dwNearestAci(b.lvl.c)); b.poly.forEach(s => W.poly(s, true, L)); });
  });
  if(o.cab !== false && typeof dwMepDxf === "function") dwMepDxf(W, d, o, n => n);
  (d.cables || []).forEach(c => {
    const L = W.layer((DW_CABLES[c.t] || {}).lay || "ELV-CABLE-" + (c.t || "cat6").toUpperCase(), dwNearestAci((DW_CABLES[c.t] || DW_CABLES.cat6).c));
    const lt = ltOf(c.t);
    dwCablePrims(c, d, {label:o.lbl !== false}).forEach(P => _dwPrimDxf(W, P, L, P.t === "p" ? lt : null));
  });
  (d.items || []).forEach(it => {
    const K = dwKind(it.k); if(!K) return;
    const dz = dwSzD(it, d), R = dwSymR(dz), th = dwTxtH(dz);      // v353: its own size
    const S = DW_SYS[K.sys], ly = K.lay || S.layer, L = W.layer(ly, S.aci), LT = W.layer(ly + "-TAG", S.aci);
    if(K.rack){ dwItemPrims(it, d, {label:false}).forEach(P => _dwPrimDxf(W, P, L)); return; }
    // v297: sized equipment at its real footprint; the clearance on its own layer
    if(typeof dwMdFoot === "function" && dwMdFoot(it, d)){
      const LC = W.layer(ly + "-CLR", 8);
      dwItemPrims(it, d, {label:o.lbl !== false}).forEach(P => _dwPrimDxf(W, P, P.ly === "clr" ? LC : P.t === "x" ? LT : L, P.ly === "clr" ? clrLt() : null));
      return;
    }
    if(dz.szr){ dwItemPrims(it, d, {label:o.lbl !== false}).forEach(P => _dwPrimDxf(W, P, P.t === "x" ? LT : L)); return; }      // v353: at the size of the product
    let name;
    if(K.door){
      const op = dwDoorOpts(it), sig = ["rOut", "rIn", "bio", "lock", "rex", "dc", "bg"].map(k => op[k] ? 1 : 0).join("");
      const hs = !!op.host, ds = hs ? dwRound(R / dwSymR(d), 2) : 1;      // v353: with the leaf of its own (no door drawn) and at another size it is another block
      name = W.block("GRK-DOOR-" + sig + (hs ? "" : "-LEAF") + (ds > 1 ? "-X" + Math.round(ds * 100) : ""), dwItemPrims({k:it.k, x:0, y:0, a:0, p:op}, _dwUnitD, {label:false, ds}));
    } else name = W.block("GRK-" + it.k.toUpperCase().replace(/_/g, "-"), dwSymPrims(it.k, 0, 0, 1, 0, "#000000", []));
    let x = Number(it.x) || 0, y = Number(it.y) || 0;
    const a = typeof dwNtA === "function" ? dwNtA(it) : Number(it.a) || 0;
    if(it.p && it.p.pole){ const c = dwItemCenter(it, d); x = c[0] + 1.35 * R * Math.cos(a * Math.PI / 180); y = c[1] + 1.35 * R * Math.sin(a * Math.PI / 180); }
    W.insert(name, x, y, R, a, L);
    if(typeof dwNtMarkPrim === "function"){ const m = dwNtMarkPrim(it, d, R, S.c); if(m) _dwPrimDxf(W, m, LT); }      // v352: how many ports an outlet has
    if(it.tag && o.lbl !== false){ const LP = DW_LABEL_POS[it.lp] || DW_LABEL_POS.br; const Q = _dwLblR(dz); _dwPrimDxf(W, {t:"x", s:it.tag, s2:typeof dwFlAdr === "function" ? dwFlAdr(it, d) : "", x:x + LP[0] * Q, y:y + LP[1] * Q, h:th, al:LP[2], va:LP[3]}, LT); }
    if(typeof dwFlIsoPrims === "function") dwFlIsoPrims(it, d, S.c).forEach(P => _dwPrimDxf(W, P, L));      // v375: the isolator of a fire alarm loop
  });
  if(o.cab !== false && typeof dwBldInPrims === "function") dwBldInPrims(d, {}, {label:o.lbl !== false}).forEach(P => { const L = W.layer("ELV-CABLE-RISER", 8); _dwPrimDxf(W, P, L); });      // v345
  (d.notes || []).forEach(n => { const L = n.tn ? W.layer("ELV-TRENCH-DETL", 7) : W.layer("ELV-TEXT", 7); dwNotePrims(n, d).forEach(P => _dwPrimDxf(W, P, L)); });
  return o.W ? W : W.toString();
}
// Pole details / rack elevations as a DXF in millimetres (one sheet after another).
class DwDxfPages extends DwDxfSheet {
  constructor(){ super(); this.np = 0; this.ox = 0; }
  page(w, h){ this.ox = this.np * (w + 30); this.np++; this.W = w; this.H = h; }
  path(subs, closed){ super.path(subs.map(p => p.map((v, i) => i % 2 ? v : v + this.ox)), closed); }
  circle(cx, cy, r){ super.circle(cx + this.ox, cy, r); }
  text(s, x, y, o){ super.text(s, x + this.ox, y, o); }
}

// ════════════════════════════════════════════════════════════════════════════
//  EXCEL — schedules, BOQ, IP plan, cables, racks, labels
// ════════════════════════════════════════════════════════════════════════════
// v342: whole metres to order. 50 m and 10% is 55 m; the raw sum (55.00000000000001) was rounded up to 56.
function dwCeilM(m){ return Math.ceil(dwRound(Number(m) || 0, 3)); }
function dwBoqRows(d){
  if(typeof dwCbReg === "function") dwCbReg(d);              // v313: the drawing's own cable types
  const out = [], kinds = {};
  const add0 = (key, row) => { if(kinds[key]) kinds[key][5] += row[5]; else { kinds[key] = row; out.push(row); } }, add = add0;
  let doors = 0;
  (d.items || []).forEach(it => {
    const K = dwKind(it.k); if(!K) return;
    const p = it.p || {};
    // v297: the size and weight of sized equipment ride on its row
    const szn = typeof dwMdBoqNote === "function" ? dwMdBoqNote(it) : "";
    const add = szn ? (key, row) => { row[1] += szn; add0(key + "|" + szn, row); } : add0;
    if(K.door){
      doors++;
      const b = dwDoorBom(it);
      Object.keys(b).forEach(k => add(k + "|" + (k === "acs_lock" ? (dwDoorOpts(it).lockType || "") : ""), ["", DW_KINDS[k].lb + (k === "acs_lock" ? " — " + (dwDoorOpts(it).lockType || "") : ""), "", DW_SYS.acs.lb, "No.", b[k]]));
    } else if(K.rack && typeof dwEnBoq === "function"){
      dwEnBoq(it, add);                                       // v309: rack and box types, outdoor parts
    } else if(K.rack){
      add("rack|" + (p.u || 42) + "|" + (p.w || 600) + "x" + (p.d || 1000), ["", `Rack ${p.u || 42} U, ${p.w || 600} × ${p.d || 1000} mm`, "", DW_SYS.dc.lb, "No.", 1]);
      (p.eq || []).forEach(q => add("eq|" + q.t + "|" + (q.m || "") + "|" + (q.ports || ""), ["", (DW_EQ[q.t] || DW_EQ.other).lb + (q.ports ? ` ${q.ports}-port` : "") + (Number(q.h) > 1 ? ` (${q.h} U)` : ""), q.m || "", DW_SYS.dc.lb, "No.", 1]));
    } else if(K.pole && typeof dwPoBoq === "function" && dwPoIs(it)){
      dwPoBoq(it, d, add);                                    // v310: pole parts, base, foundation, earthing
    } else if(K.pole){
      add("pole|" + (p.ph || 3.3) + "|" + (p.sec || 100) + "|" + (p.mount || "slab"), ["", `Camera pole ${Number(p.ph || 3.3).toFixed(2)} m, square ${p.sec || 100} mm${p.mount === "fdn" ? ", with foundation" : ", base plate"}`, "", DW_SYS.pole.lb, "No.", 1]);
    } else if(K.panel && typeof dwMepPanelBoq === "function") dwMepPanelBoq(it, add);
    else if(typeof dwCbItemBoq === "function" && dwCbItemBoq(it, d, add)){ /* v313: splitters, FTTH boxes, brackets, gas, mantrap */ }
    else add(it.k + "|" + (p.m || ""), ["", K.lb, p.m || "", DW_SYS[K.sys].lb, "No.", 1]);
  });
  if(doors) out.unshift(["", "Access-controlled door (set)", "", DW_SYS.acs.lb, "Set", doors]);
  const ct = {}, clb = {}, cm = {};
  (d.cables || []).forEach(c => {
    // v313: fibre by its core count, with the model kept in the drawing
    const k = typeof dwCbBoqKey === "function" ? dwCbBoqKey(c) : c.t, L = dwCableLen(c, d);
    if(!L.ok) return;                                          // v314: no scale and no length typed in: not counted
    ct[k] = (ct[k] || 0) + L.total * (typeof dwCbNq === "function" ? dwCbNq(c) : 1);      // v352: several cables in one line
    clb[k] = typeof dwRtCabBoqLb === "function" ? dwRtCabBoqLb(c, d) : typeof dwCbLabel === "function" ? dwCbLabel(c) : (DW_CABLES[c.t] || DW_CABLES.cat6).lb;   // v314: with its standard
    if(c.m && !cm[k]) cm[k] = c.m;
  });
  Object.keys(ct).forEach(k => out.push(["", clb[k], cm[k] || ((d.cat || {})[k] || {}).m || "", "Cabling", "m", dwCeilM(ct[k])]));
  if(typeof dwMepBoq === "function") dwMepBoq(d, add);
  if(typeof dwCbBoq === "function") dwCbBoq(d, add);         // v313: accessories counted per link
  // v329: quantities added up from several items keep 3 decimals (no 405.20000000000005)
  out.forEach((r, i) => { r[0] = i + 1; if(typeof r[5] === "number" && isFinite(r[5])) r[5] = Math.round(r[5] * 1000) / 1000; });
  return out;
}
async function dwExcel(d, fname, fill){      // fill (v377): writes its own sheets instead, a file with one list
  if(typeof dwPvBind === "function") dwPvBind(d);      // v328: arrays know their drawing (automatic mounting)
  if(!await needLib("XLSX", "Excel export")) return false;
  const wb = XLSX.utils.book_new();
  let brand = "EJAF TECHNOLOGY";
  try{ brand = xlBrandName(); }catch(e){}
  const subject = [d.sheetNo, d.rev ? "Rev " + d.rev : "", dwTitleOf(d)].filter(Boolean).join(" · ");
  const where = [d.project, d.area, d.site, d.lvl ? "Level " + d.lvl : ""].filter(Boolean).join(" · ");
  let n = 0;
  const sheet = (name, title, cols, rows) => {
    if(!rows.length) return;                                  // nothing empty prints
    const keep = cols.map((c, i) => i === 0 || rows.some(r => r[i] !== "" && r[i] != null));
    const C = cols.filter((_, i) => keep[i]), R = rows.map(r => r.filter((_, i) => keep[i]));
    const A = [[brand], [title], [subject], [where || " "], [], C].concat(R);
    const ws = XLSX.utils.aoa_to_sheet(A);
    ws["!cols"] = C.map((c, i) => ({wch:Math.max(8, Math.min(46, Math.max(String(c).length, ...R.map(r => String(r[i] == null ? "" : r[i]).length)) + 2))}));
    const w = Math.max(C.length - 1, 1);
    ws["!merges"] = [0, 1, 2, 3].map(r => ({s:{r, c:0}, e:{r, c:w}}));
    try{ xlDress(ws, {rows:{0:"title", 1:"subtitle", 2:"subtitle", 3:"subtitle", 5:"header"}, rowsHt:[{hpt:24}, {hpt:18}, {hpt:16}, {hpt:16}]}); }catch(e){}
    XLSX.utils.book_append_sheet(wb, ws, name);
    n++;
  };
  if(fill){ fill(sheet); if(!n){ toast("Nothing to put in a spreadsheet yet"); return false; } xlSave(wb, fname); return true; }
  const items = (d.items || []).filter(it => !dwVehIs(it)).sort((a, b) => DW_SYS_ORDER.indexOf(dwSysOf(a)) - DW_SYS_ORDER.indexOf(dwSysOf(b)) || String(a.tag || "").localeCompare(String(b.tag || ""), undefined, {numeric:true}));
  const devOf = it => it.dev ? (state.devices || []).find(x => x.id === it.dev) : null;
  const roomOf = it => { const r = typeof dwRoomOfItem === "function" ? dwRoomOfItem(it, d) : null; return r ? dwRoomLabel(r) : ""; };      // v347
  sheet("Devices", "Device schedule", ["Tag", "System", "Type", "Model", "IP address", "Switch", "Port", "VLAN", "Zone", "Loop / address", "Board / circuit", "Load (W)", "Mount height (m)", "Size (mm)", "Weight (kg)", "Room", "Location", "Asset serial", "Status on site", "Notes"],
    items.map(it => { const p = it.p || {}, K = dwKind(it.k), dv = devOf(it);
      return [it.tag || "", DW_SYS[K.sys].lb, K.lb + (K.door ? ` (${Object.entries(dwDoorBom(it)).map(([k, v]) => DW_KINDS[k].lb + (v > 1 ? " ×" + v : "")).join(", ")})` : ""),
        p.m || "", p.ip || "", p.sw || "", p.port || "", p.vlan || "", p.z || p.zone || "", [p.loop, p.addr].filter(Boolean).join(" / "),
        typeof dwMepCctOf === "function" ? dwMepCctOf(it, d) : "", p.db && typeof dwMepLoadW === "function" ? Math.round(_dwmLoadOf(it, K.rack ? _dwmPoe(d) : null)) : "",
        K.cam && p.h != null ? Number(p.h) : "", ...(S3 => [S3 ? dwMdDims(S3) : "", S3 && S3.kg ? Math.round(S3.kg) : ""])(typeof dwMdSize === "function" ? dwMdSize(it) : null), roomOf(it), [d.area, d.site].filter(Boolean).join(" · "), dv ? (dv.serialNumber || "") : "",
        DW_MARK[dwStatusOf(d.id, it.id)].lb, p.note || (p.dname ? "Door: " + p.dname : "")]; }));
  sheet("BOQ", "Bill of quantities", ["Item", "Description", "Model", "System", "Unit", "Qty"], dwBoqRows(d));
  // v347: also on a drawing with no scale, as the PDF's schedule: a length typed by hand
  // counts in the BOQ, and its cable was in no list. Metres only where they are known.
  const cabSheet = (n, t, C, R) => sheet(n, t, C, R.map((r, i) => dwCableLen(d.cables[i], d).ok ? r : r.slice(0, 4).concat(C.slice(4).map(() => ""))));
  cabSheet("Cables", "Cable schedule", ["Tag", "Type", "From", "To", "Route (m)", "Vertical (m)", "Ends (m)", "Slack %", "To order (m)"],
    (d.cables || []).map(c => { const L = dwCableLen(c, d), tg = id => { const it = (d.items || []).find(x => x.id === id); return it ? it.tag : ""; };
      return [c.tag || "", typeof dwCbNqLb === "function" ? dwCbNqLb(c) : (DW_CABLES[c.t] || DW_CABLES.cat6).lb, tg(c.from), typeof _dwCbTo === "function" ? _dwCbTo(c, d, tg) : tg(c.to), dwRound(L.plan, 1), dwRound(L.vert, 1), L.ends ? dwRound(L.ends, 1) : "", dwRound(L.slack, 1), dwCeilM(L.total * (typeof dwCbNq === "function" ? dwCbNq(c) : 1))]; }));   // v339: end allowance (58)
  sheet("IP plan", "IP address plan", ["Tag", "Type", "IP address", "VLAN", "Switch", "Port", "Model"],
    items.filter(it => (it.p || {}).ip).map(it => { const p = it.p || {}; return [it.tag || "", dwKind(it.k).lb, p.ip, p.vlan || "", p.sw || "", p.port || "", p.m || ""]; })
      .sort((a, b) => String(a[2]).split(".").map(x => x.padStart(3, "0")).join(".").localeCompare(String(b[2]).split(".").map(x => x.padStart(3, "0")).join("."))));
  if(dwUpm(d)){
    const L = dwCovLevels(d).levels.slice().sort((a, b) => a.ppm - b.ppm);
    sheet("Coverage", "Camera coverage — " + dwCovLevels(d).std.lb, ["Camera", "Type", "Pixels", "HFOV (°)", "Height (m)"].concat(L.map(l => `${l.lb} ${l.ppm} px/m (m)`)),
      items.filter(it => dwKind(it.k).cam).map(it => { const C = dwCamParams(it), rz = typeof dwOnRoofZ === "function" ? dwOnRoofZ(it, d) : 0; return [it.tag || "", dwKind(it.k).lb, C.type === "fish" ? C.circ + " (circle)" : C.hpx, C.type === "fish" ? 360 : C.hfov, rz > 0 ? dwRound(C.h + rz, 2) : C.h]
        .concat(L.map(l => dwRound(dwCovDist(it, l.ppm, d).plan, 1))); }));
  }
  // v339: DORI check at each camera's target (58-dwg-design.js); needs no scale
  if(typeof dwDoriRows === "function"){
    const DR = dwDoriRows(d);
    if(DR.data.length) sheet("DORI check", "Camera DORI check at the target — " + dwCovLevels(d).std.lb, ["Camera", "Type", "Pixels", "HFOV", "Height", "Target (m)", "px/m at target", "Level reached", "Required", "Result"],
      DR.data.map(x => [x.r[0], x.r[1], x.r[2], x.r[3], x.r[4], dwRound(x.R.D, 1), Math.round(x.R.ppm), x.r[7], x.r[8], x.r[9]]));
  }
  const racks = items.filter(it => dwKind(it.k).rack);
  sheet("Racks", "Racks", ["Rack", "Height (U)", "Size (mm)", "U used", "U free", "Power (W)"].concat(typeof dwEnGeo === "function" ? ["Type", "External W × H × D (mm)", "Protection", "Impact", "Mounting"] : []),
    racks.map(it => { const p = it.p || {}, box = typeof dwEnIsBox === "function" && dwEnIsBox(it);
      let used = (p.eq || []).reduce((a, q) => a + Math.max(1, Number(q.h) || 1), 0);
      if(!box && typeof dwRkSpace === "function"){ try{ used = dwRkSpace(it).used; }catch(e){} }      // v336: front and rear, each U once
      const row = box ? [it.tag || "", "", `${p.w || ""} × ${p.d || ""}`, "", "", ""] : [it.tag || "", p.u || 42, `${p.w || 600} × ${p.d || 1000}`, used, (p.u || 42) - used, (p.eq || []).reduce((a, q) => a + (Number(q.w) || 0), 0)];
      if(typeof dwEnGeo === "function"){ const G = dwEnGeo(it); row.push(p.rt ? G.T.lb : "", p.rt ? `${G.W} × ${Math.round(G.H)} × ${G.D}` : "", p.ipr || "", p.ik || "", p.rt && (G.out || p.mount) ? DW_EN_MOUNT[G.mount] || "" : ""); }
      return row; }));
  // v336: side, airflow, weight and depth added after the old columns
  sheet("Rack contents", "Rack contents (U from the bottom)", ["Rack", "U", "Height (U)", "Equipment", "Type", "Model", "Power (W)", "Side", "Airflow", "Weight (kg)", "Depth (mm)"],
    [].concat(...racks.map(it => ((it.p || {}).eq || []).slice().sort((a, b) => (Number(b.u) || 0) - (Number(a.u) || 0)).map(q => [it.tag || "", Number(q.u) || 1, Number(q.h) || 1, q.n || "", (DW_EQ[q.t] || DW_EQ.other).lb, q.m || "", Number(q.w) || "",
      q.sd === "r" ? "Rear" : "Front", typeof DW_RK_AF !== "undefined" && DW_RK_AF[q.af] ? DW_RK_AF[q.af] : "", q.kg != null && q.kg !== "" ? Number(q.kg) : "", q.dep != null && q.dep !== "" ? Number(q.dep) : ""]))));
  if(typeof dwEnXlsx === "function") dwEnXlsx(racks, sheet);
  if(typeof dwPoXlsx === "function") dwPoXlsx(d, items, sheet);      // v310
  // TIA-606 style port labels: Rack-Panel:Port (v307: with what each is patched to)
  const lab = typeof dwRkLabelRows === "function" ? dwRkLabelRows(d) : [];
  if(typeof dwRkLabelRows !== "function") racks.forEach(it => ((it.p || {}).eq || []).forEach((q, i) => {
    if(!(q.t === "patch" || q.t === "odf")) return;
    const pn = q.n || ((q.t === "odf" ? "FP" : "PP") + (i + 1));
    for(let k = 1; k <= Math.min(144, Number(q.ports) || 24); k++) lab.push([it.tag || "", pn, k, `${it.tag || ""}-${pn}:${String(k).padStart(2, "0")}`]);
  }));
  sheet("Labels", "Patch panel port labels (TIA-606 style)", ["Rack", "Panel", "Port", "Label", "Patched to"], lab);
  const zones = {};
  items.filter(it => dwSysOf(it) === "ids").forEach(it => { const z = (it.p || {}).z || "—"; (zones[z] = zones[z] || []).push(it.tag || ""); });
  const zrows = Object.keys(zones).sort().map(z => [z, ((d.zones || []).find(x => x.t === "zone" && String(x.lb || "").split(/\s+/)[0] === z) || {}).lb || "", zones[z].length, zones[z].join(", ")]);
  sheet("Zones", "Intrusion zones", ["Zone", "Area on the drawing", "Devices", "Tags"], zrows);
  if(typeof dwMepSheets === "function") dwMepSheets(d, sheet);
  if(typeof dwRkSheets === "function") dwRkSheets(d, sheet);
  if(typeof dwCbSheets === "function") dwCbSheets(d, sheet);   // v313: accessories, fibre, voltage drop, PON, gas, mantrap
  if(typeof dwArchSheets === "function") dwArchSheets(d, sheet);
  sheet("Revisions", "Revisions", ["Rev", "Date", "Description", "By", "Checked", "Approved"], (d.revs || []).map(r => [r.r, r.d, r.desc, r.by || "", r.chk || "", r.app || ""]));
  if(!n){ toast("Nothing to put in a spreadsheet yet"); return false; }
  xlSave(wb, fname);
  return true;
}

// ════════════════════════════════════════════════════════════════════════════
//  EXPORT PANEL
// ════════════════════════════════════════════════════════════════════════════
function dwFileBase(d){
  return String([d.sheetNo || "Drawing", "Rev " + (d.rev || "0"), dwTitleOf(d)].join(" "))
    .replace(/[^\p{L}\p{N} ._-]+/gu, " ").replace(/\s+/g, " ").trim().slice(0, 90) || "Drawing";
}
function dwDownload(data, name, mime){
  const blob = data instanceof Blob ? data : new Blob([data], {type:mime || "application/octet-stream"});
  const url = URL.createObjectURL(blob), a = document.createElement("a");
  a.href = url; a.download = name; a.rel = "noopener"; a.style.display = "none";
  document.body.appendChild(a); a.click();
  setTimeout(() => { try{ URL.revokeObjectURL(url); a.remove(); }catch(e){} }, 5000);
}
window._dwEx = window._dwEx || {f:"pdf", paper:"", scale:null, dpi:200, bg:true, cov:true, cab:true, lbl:true, status:false, sched:true, racks:true, poles:true, dxf:"model", dxfBg:true, arch:true, rooms:true, opens:true};
window.dwExportOpen = function(){
  const E = _dwE; if(!E) return;
  if(!(E.canEdit || (typeof hasCap === "function" && hasCap("canExport")))) return toast("Exporting drawings needs the Export or Edit drawings permission");
  const X = window._dwEx, d = E.d;
  if(!X.paper) X.paper = d.paper || "A1";
  if(X.scale == null || X._id !== E.id){ X.scale = Number(d.scale) || 0; X.paper = d.paper || "A1"; X._id = E.id; X.status = !!E.view.status; }
  const fm = [["pdf", "PDF"], ["png", "PNG"], ["jpg", "JPG"], ["svg", "SVG"], ["dxf", "DXF"], ["xlsx", "Excel"]];
  if(typeof dw3xCan === "function" && dw3xCan(d)) fm.push(["3d", "3D"]);
  if(!fm.some(f => f[0] === X.f)) X.f = "pdf";
  dwSheet(`${dwSheetHead("Export", d.sheetNo ? d.sheetNo + " · Rev " + (d.rev || "0") : dwTitleOf(d))}
  <div class="dw-body"><div class="dw-fmts">${fm.map(f => `<button type="button" class="${X.f === f[0] ? "on" : ""}" onclick="window._dwEx.f='${f[0]}';dwExportOpen()">${f[1]}</button>`).join("")}</div>
  <div id="dwExO">${dwExportOpts()}</div></div>
  <div class="dw-ft"><button class="btn btn-secondary" onclick="dwSheetClose()">Cancel</button><button class="btn btn-primary" onclick="dwExportRun()">Export ${fm.find(f => f[0] === X.f)[1]}</button></div>`, {wide:true});
};
function dwExportOpts(){
  const E = _dwE, d = E.d, X = window._dwEx;
  const ck = (k, lb, note) => `<label class="dw-tg"><input type="checkbox" ${X[k] ? "checked" : ""} onchange="window._dwEx.${k}=this.checked"><span>${lb}${note ? `<em>${note}</em>` : ""}</span></label>`;
  const racks = d.items.filter(x => dwKind(x.k) && dwKind(x.k).rack).length, poles = d.items.filter(x => dwKind(x.k) && dwKind(x.k).pole).length;
  if(d.rk && X.racks == null) X.racks = true;     // v309/v310: a racks- or poles-only drawing ticks its detail sheets
  if(d.po && X.poles == null) X.poles = true;
  const arch = typeof dwHasArch === "function" && dwHasArch(d), nRooms = (d.rooms || []).length, nOpens = (d.opens || []).length;
  if(X.arch == null) X.arch = true;
  const sheetOpts = `<div class="dw-2"><div><label class="dw-lbl">Sheet</label><select onchange="window._dwEx.paper=this.value;dwExportPx()">${Object.keys(DW_PAPER).map(p => `<option ${p === X.paper ? "selected" : ""}>${p}</option>`).join("")}</select></div>
    <div><label class="dw-lbl">Scale</label><select onchange="window._dwEx.scale=Number(this.value)">${dwScaleOptions(X.scale)}</select></div></div>
    ${X.scale > 0 && !dwUpm(d) ? `<div class="dw-warn">The drawing is not calibrated — it will be fitted to the sheet.</div>` : ""}
    <div class="dw-tgs">${ck("bg", "Background")}${arch ? ck("arch", "Building") : ""}${ck("cov", "Camera coverage")}${ck("cab", "Cable routes")}${ck("lbl", "Tags & labels")}${ck("status", "Colour by progress")}</div>`;
  const extra = (d.items.length ? ck("sched", "Device schedule", String(d.items.length)) : "") + (nRooms ? ck("rooms", "Room schedule", String(nRooms)) : "") + (nOpens ? ck("opens", "Door & window schedule", String(nOpens)) : "") + (racks ? ck("racks", typeof dwEnPlan === "function" ? "Rack & box details" : "Rack elevations", String(racks)) : "") + (poles ? ck("poles", "Pole details", String(poles)) : "") + (typeof dwMepExportOpts === "function" ? dwMepExportOpts(d, ck) : "") + (typeof dw3xCan === "function" && dw3xCan(d) ? ck("v3d", "3D views", "iso and top") + ck("v3e", "3D elevations", "front, back and both sides") : "");
  if(X.f === "3d" && typeof dw3xOpts === "function") return dw3xOpts(X);
  // v309: one rack or box per page (to scale) or four; a racks-only drawing has no plan page unless asked
  const rkPer = racks && typeof dwEnPlan === "function" ? `<label class="dw-lbl">Rack & box details</label><select onchange="window._dwEx.rkPer=Number(this.value)"><option value="1" ${Number(X.rkPer) !== 4 ? "selected" : ""}>One per page — views to scale, specification, heat check, materials</option><option value="4" ${Number(X.rkPer) === 4 ? "selected" : ""}>Four per page — front and side views</option></select>` : "";
  // v310: pole details one or two to a page; a poles-only drawing has no plan page unless asked
  const nPo = typeof dwPoIs === "function" ? d.items.filter(x => dwKind(x.k) && dwKind(x.k).pole && dwPoIs(x)).length : 0;
  const poPer = nPo ? `<label class="dw-lbl">Pole details</label><select onchange="window._dwEx.poPer=Number(this.value)"><option value="1" ${Number(X.poPer) !== 2 ? "selected" : ""}>One per page — elevation with levels, top view, base plate, foundation, specification, loads, materials</option><option value="2" ${Number(X.poPer) === 2 ? "selected" : ""}>Two per page — elevations side by side</option></select>` : "";
  const planCk = d.rk || d.po ? `<div class="dw-tgs">${ck("plan", "Overall plan page", d.po ? "off for a poles-only drawing" : "off for a racks-only drawing")}</div>` : "";
  const nSys = dwSysUsed(d).length;
  const perSys = nSys > 1 ? `<div class="dw-tgs">${ck("perSys", "One plan sheet per system", nSys + " systems, after the overall plan")}</div>` : "";
  if(X.f === "pdf") return sheetOpts + planCk + perSys + `${extra ? `<div class="dw-sh">Extra sheets</div><div class="dw-tgs">${extra}</div>` : ""}${rkPer}${poPer}
    <div class="dw-note">Vector PDF at the exact sheet size, with title block, legend, revisions, north arrow and scale bar.</div>`;
  if(X.f === "png" || X.f === "jpg") return sheetOpts + `<label class="dw-lbl">Resolution</label><select onchange="window._dwEx.dpi=Number(this.value);dwExportPx()">${[100, 150, 200, 300].map(v => `<option value="${v}" ${v === X.dpi ? "selected" : ""}>${v} dpi</option>`).join("")}</select><div class="dw-note" id="dwExPx"></div>`;
  if(X.f === "svg") return sheetOpts + `<div class="dw-note">Vector picture of the sheet — opens in a browser, Illustrator or Inkscape.</div>`;
  if(X.f === "dxf") return `<div class="dw-tgs col">
      <label class="dw-tg"><input type="radio" name="dwDxfM" ${X.dxf === "model" ? "checked" : ""} onchange="window._dwEx.dxf='model';dwExportOpen()"><span>The plan, in the drawing's own coordinates<em>blocks on ELV layers</em></span></label>
      ${poles ? `<label class="dw-tg"><input type="radio" name="dwDxfM" ${X.dxf === "poles" ? "checked" : ""} onchange="window._dwEx.dxf='poles';dwExportOpen()"><span>Pole details<em>mm</em></span></label>` : ""}
      ${racks ? `<label class="dw-tg"><input type="radio" name="dwDxfM" ${X.dxf === "racks" ? "checked" : ""} onchange="window._dwEx.dxf='racks';dwExportOpen()"><span>${typeof dwEnPlan === "function" ? "Rack & box details" : "Rack elevations"}<em>${typeof dwEnPlan === "function" ? "the sheets, to scale" : "mm"}</em></span></label>` : ""}</div>
    ${X.dxf === "racks" ? rkPer : ""}${X.dxf === "poles" ? poPer : ""}
    ${X.dxf === "model" ? `<div class="dw-tgs">${arch ? ck("arch", "Building", "NCS layers") : ""}${ck("cov", "Camera coverage")}${ck("lbl", "Tags & labels")}${ck("ncs", "AIA / NCS layer names", "E-POWR, T-SECU …")}</div>
    ${d.bg && d.bg.kind === "dxf" ? `<div class="dw-tgs col">
      <label class="dw-tg"><input type="radio" name="dwDxfBg" ${X.dxfBg !== false ? "checked" : ""} onchange="window._dwEx.dxfBg=true;dwExportOpen()"><span>The whole drawing<em>your DXF, on its own layers, with what you added</em></span></label>
      <label class="dw-tg"><input type="radio" name="dwDxfBg" ${X.dxfBg === false ? "checked" : ""} onchange="window._dwEx.dxfBg=false;dwExportOpen()"><span>Only what you added<em>to paste into the original</em></span></label></div>` : ""}
    <div class="dw-note">${arch ? "Walls, doors, windows, rooms, dimensions, grid, columns, stairs and fixtures go on the US National CAD Standard layers (A-WALL, A-DOOR, A-GLAZ, A-AREA, S-GRID …). " : ""}${d.bg && d.bg.kind === "dxf" ? (X.dxfBg !== false ? "Same coordinates and layers as your DXF (R12 writes layer names in capitals, up to 31 letters, Arabic ones in Latin letters); background layers you hid are left out. Blocks and dimensions of the original come back as plain lines and texts; hatches are not carried. " : "Same coordinates as your DXF: paste it into the original drawing with <b>Paste to original coordinates</b>, or attach it as an Xref at 0,0. ") : "Coordinates are " + (d.bg ? "the picture's pixels" : "metres") + ". "}DXF R12 — opens in every AutoCAD version, BricsCAD and LibreCAD. For a DWG, open it in AutoCAD and use <b>Save As → DWG</b>.</div>` : ""}`;
  return `<div class="dw-note">One workbook: device schedule, bill of quantities, cable schedule, IP plan, camera coverage, racks and their contents, patch-panel labels, intrusion zones${arch ? ", rooms, doors, windows, wall quantities and building items" : ""} and revisions. Empty sheets and columns are left out.</div>`;
}
window.dwExportPx = function(){
  const X = window._dwEx, el = document.getElementById("dwExPx"); if(!el) return;
  const P = DW_PAPER[X.paper] || DW_PAPER.A1;
  let w = Math.round(P[0] / 25.4 * X.dpi), h = Math.round(P[1] / 25.4 * X.dpi);
  const cap = w * h > 16.7e6;
  if(cap){ const k = Math.sqrt(16.7e6 / (w * h)); w = Math.floor(w * k); h = Math.floor(h * k); }
  el.textContent = `${w.toLocaleString("en-GB")} × ${h.toLocaleString("en-GB")} px${cap ? " (limited to what a phone can draw)" : ""}`;
};
async function dwRaster(svg, wmm, hmm, dpi, type){
  let pw = Math.round(wmm / 25.4 * dpi), ph = Math.round(hmm / 25.4 * dpi);
  if(pw * ph > 16.7e6){ const k = Math.sqrt(16.7e6 / (pw * ph)); pw = Math.floor(pw * k); ph = Math.floor(ph * k); }
  const url = URL.createObjectURL(new Blob([svg], {type:"image/svg+xml"}));
  try{
    const img = new Image();
    await new Promise((res, rej) => { img.onload = res; img.onerror = () => rej(new Error("the sheet could not be drawn as a picture")); img.src = url; });
    const cv = document.createElement("canvas");
    cv.width = pw; cv.height = ph;
    const cx = cv.getContext("2d");
    cx.fillStyle = "#FFFFFF"; cx.fillRect(0, 0, pw, ph);
    cx.drawImage(img, 0, 0, pw, ph);
    return await new Promise(res => cv.toBlob(res, type === "jpg" ? "image/jpeg" : "image/png", 0.92));
  } finally { URL.revokeObjectURL(url); }
}
// The pages of a PDF: the plan, then schedule, rack and pole sheets.
function dwPdfPlan(d, X){
  const racks = d.items.filter(x => dwKind(x.k) && dwKind(x.k).rack), poles = d.items.filter(x => dwKind(x.k) && dwKind(x.k).pole);
  // v309: a "racks and boxes only" drawing leaves the plan page out unless asked for
  const rkOn = X.racks != null ? !!X.racks : !!d.rk, rkOnly = !!d.rk && X.plan !== true && rkOn && racks.length > 0;
  const poOn = X.poles != null ? !!X.poles : !!d.po, poOnly = !!d.po && X.plan !== true && poOn && poles.length > 0;     // v310
  const pages = rkOnly || poOnly ? [] : [{k:"plan"}];
  // v323: after the overall plan, one plan sheet for each system shown
  if(X.perSys && pages.length){
    const V = X.view || {};
    dwSysUsed(d).filter(s => !(V.sys && V.sys[s] === false)).forEach(s => pages.push({k:"plan", sys:s}));
  }
  const G = dwSheetGeom(d, X.paper), per = Math.max(5, Math.floor((G.area.h - 22) / (5.2 * G.f)) - 1);
  const rows = dwScheduleRowsOf(d, {view:X.view});
  if(X.sched && rows.length) for(let i = 0; i < rows.length; i += per) pages.push({k:"sched", c:rows.slice(i, i + per)});
  if(X.arch !== false && typeof dwArchSchedRows === "function"){
    ["rooms", "opens"].forEach(k => {
      if(X[k] === false || !(d[k] || []).length) return;
      const R = dwArchSchedRows(d, k);
      for(let i = 0; i < R.length; i += per) pages.push({k, c:R.slice(i, i + per)});
    });
  }
  if(rkOn && typeof dwEnPlan === "function"){ const per = Number(X.rkPer) === 4 ? 4 : 1; for(let i = 0; i < racks.length; i += per) pages.push({k:"rkd", c:racks.slice(i, i + per)}); }
  else if(rkOn) for(let i = 0; i < racks.length; i += 4) pages.push({k:"rack", c:racks.slice(i, i + 4)});
  if(poOn && typeof dwPoPages === "function") pages.push(...dwPoPages(poles, X));
  else if(poOn) for(let i = 0; i < poles.length; i += 3) pages.push({k:"pole", c:poles.slice(i, i + 3)});
  if(typeof dwMepPages === "function") dwMepPages(d, X, pages);
  return pages;
}
// Build any format; returns {data, name, mime}. Used by the panel and the tests.
async function dwBuildExport(d, bg, X){
  if(typeof dwPvBind === "function") dwPvBind(d);      // v328: arrays know their drawing (automatic mounting)
  if(typeof dwCbReg === "function") dwCbReg(d);
  const base = dwFileBase(d);
  const opt = {paper:X.paper || d.paper || "A1", scale:Number(X.scale) || 0, bg:X.bg !== false, cov:X.cov !== false, cab:X.cab !== false,
    lbl:X.lbl !== false, status:!!X.status, view:X.view || {}, arch:X.arch !== false};
  if(X.f === "pdf"){
    const P = new DwPdf(), pages = dwPdfPlan(d, X);
    if(X.v3d && typeof dw3xImages === "function" && dw3xCan(d)){ const ims = await dw3xImages(d, {dev:true}); if(ims.length) pages.push({k:"v3d", c:ims}); }
    if(X.v3e && typeof dw3xImages === "function" && dw3xCan(d) && typeof DW3X_ELEV !== "undefined"){ const ims = await dw3xImages(d, {dev:true, views:DW3X_ELEV}); if(ims.length) pages.push({k:"v3e", c:ims}); }   // v318
    pages.forEach((pg, i) => {
      const sheet = `${i + 1} / ${pages.length}`;
      if(pg.k === "plan" && pg.sys){
        const sv = {}; DW_SYS_ORDER.forEach(k => { sv[k] = k === pg.sys; });
        dwComposeSheet(P, d, bg, {...opt, sheet, view:{...opt.view, sys:sv}, title:dwTitleOf(d) + " — " + DW_SYS[pg.sys].lb});
      }
      else if(pg.k === "plan") dwComposeSheet(P, d, bg, {...opt, sheet});
      else dwComposeExtra(P, d, pg.k, pg.c, {paper:opt.paper, sheet});
    });
    const data = await P.end({title:[d.sheetNo, dwTitleOf(d)].filter(Boolean).join(" — "), author:dwMe(), subject:[d.project, "Rev " + (d.rev || "0")].filter(Boolean).join(" · ")});
    return {data, name:base + ".pdf", mime:"application/pdf", pages:pages.length};
  }
  if(X.f === "svg" || X.f === "png" || X.f === "jpg"){
    const P = new DwSvg();
    const rkp = (d.rk || d.po) && X.plan !== true ? dwPdfPlan(d, X).find(pg => pg.k === "rkd" || pg.k === "pod" || pg.k === "pole") : null;     // v309/v310: racks- or poles-only drawing → its first detail sheet
    const G = rkp ? dwComposeExtra(P, d, rkp.k, rkp.c, {paper:opt.paper, sheet:"1 / 1"}) : dwComposeSheet(P, d, bg, {...opt, sheet:"1 / 1"});
    const svg = P.end();
    if(X.f === "svg") return {data:svg, name:base + ".svg", mime:"image/svg+xml"};
    const blob = await dwRaster(svg, G.W, G.H, Number(X.dpi) || 200, X.f);
    return {data:blob, name:base + "." + X.f, mime:X.f === "jpg" ? "image/jpeg" : "image/png"};
  }
  if(X.f === "dxf"){
    if(X.dxf === "poles" || X.dxf === "racks"){
      const en = X.dxf === "racks" && typeof dwEnPlan === "function";
      if(X.dxf === "poles" && typeof dwPoPages === "function"){      // v310: pole detail sheets
        const P = new DwDxfPages(), pg = dwPoPages(d.items.filter(x => dwKind(x.k) && dwKind(x.k).pole), X);
        pg.forEach((q, i) => dwComposeExtra(P, d, q.k, q.c, {paper:opt.paper, sheet:`${i + 1} / ${pg.length}`}));
        return {data:P.end(), name:base + " poles.dxf", mime:"application/dxf"};
      }
      const P = new DwDxfPages(), list = d.items.filter(x => dwKind(x.k) && (X.dxf === "poles" ? dwKind(x.k).pole : dwKind(x.k).rack)), per = X.dxf === "poles" ? 3 : en ? (Number(X.rkPer) === 4 ? 4 : 1) : 4;
      const n = Math.ceil(list.length / per);
      for(let i = 0; i < list.length; i += per) dwComposeExtra(P, d, X.dxf === "poles" ? "pole" : en ? "rkd" : "rack", list.slice(i, i + per), {paper:opt.paper, sheet:`${i / per + 1} / ${n}`});
      return {data:P.end(), name:base + (X.dxf === "poles" ? " poles" : " racks") + ".dxf", mime:"application/dxf"};
    }
    return {data:dwDxfModel(d, bg, {cov:opt.cov, lbl:opt.lbl, bg:!!X.dxfBg, arch:opt.arch, view:opt.view, ncs:!!X.ncs}), name:base + ".dxf", mime:"application/dxf"};
  }
  return null;
}
// v347: the background plan is read from the server when the editor does not hold it.
// When that failed, the sheets went out with the devices on empty paper and "exported ✓".
let _dwBgMiss = [];
async function dwBgOr(d){ try{ return await dwBgLoad(d); }catch(e){ console.warn("background:", e); _dwBgMiss.push(d.sheetNo || dwTitleOf(d)); return null; } }
function dwBgMissNote(){ const m = _dwBgMiss; _dwBgMiss = []; return m.length ? ` ⚠ Without the background plan of ${m.slice(0, 4).join(", ")}${m.length > 4 ? ` and ${m.length - 4} more` : ""}: it could not be read. Export again with a better connection` : ""; }
window.dwExportRun = async function(){
  const E = _dwE; if(!E) return;
  const X = window._dwEx, d = E.d;
  X.view = E.view;
  if(X.f === "xlsx"){ dwSheetClose(); if(await dwExcel(d, dwFileBase(d) + ".xlsx")) toast("Excel exported ✓"); return; }      // v347: a file made on the phone is not "uploaded automatically" later
  if(X.f === "3d" && typeof dw3xRun === "function") return dw3xRun();
  dwBusy("Export", "Preparing…");
  try{
    let bg = E.bg;
    let whyBg = "";
    if(!bg && d.bg && d.bg.fid && (X.bg || X.dxfBg)){ try{ bg = await dwBgLoad(d); }catch(e){ bg = null; whyBg = (e && e.message) || ""; } }
    // v347: without its plan (not on this phone yet, or its file is gone) the sheet came out empty behind the devices, with a ✓
    if(!bg && d.bg && d.bg.fid && (X.f === "dxf" ? X.dxfBg && X.dxf !== "poles" && X.dxf !== "racks" : X.bg !== false)
      && !await uiConfirm(`The building plan could not be loaded${whyBg ? ": " + whyBg : ""}.\n\nExport the drawing without it?`, {okText:"Export without the plan", danger:false})) return dwSheetClose();
    await new Promise(r => setTimeout(r, 30));
    const out = await dwBuildExport(d, bg, X);
    if(!out) throw new Error("unknown format");
    dwDownload(out.data, out.name, out.mime);
    dwSheetClose();
    toast(`${out.name.split(".").pop().toUpperCase()} exported ✓${out.pages > 1 ? " — " + out.pages + " sheets" : ""}`);
  }catch(e){
    console.error(e);
    dwSheet(`${dwSheetHead("Export failed")}<div class="dw-body"><p class="dw-p">${escapeHtml((e && e.message) || String(e))}</p></div><div class="dw-ft"><button class="btn btn-primary" onclick="dwSheetClose()">OK</button></div>`);
  }
};

Object.assign(window, {DwPdf, DwSvg, DwDxf, dwComposeSheet, dwComposeExtra, dwDxfModel, dwExcel, dwBuildExport, dwRackSVG, dwPoleSVG,
  dwWinAnsi, dwTextEm, dwBoqRows, dwDownload, dwFileBase, dwBgOr, dwBgMissNote});
