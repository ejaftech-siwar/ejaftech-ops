// ═══════════════════════════════════════════════════════════════════════════
//  RICH TEXT EDITOR  (v275)
//
//  Every narrative field in the technical reports — work description, result
//  of test, findings, executive summary, the twelve FIDIC sections — was a
//  <textarea> four rows high. Plain text only: a table had to be typed as
//  pipes, a list as dashes, and nothing could be made bold, coloured or
//  numbered. A real maintenance narrative had to be written somewhere else
//  first and pasted in.
//
//  This is a document editor in its place, built on the browser's own editing
//  engine (contenteditable), so it needs no library and works offline:
//  headings, bold / italic / underline / strike, text colour and highlight,
//  bulleted and numbered lists, indentation, alignment, right-to-left
//  paragraphs, tables that grow and take a fill colour, coloured note boxes,
//  Word / Excel import, and a full-screen page for long documents.
//
//  STORAGE. A rich value is HTML wrapped in <div class="rte-doc">…</div>. The
//  wrapper IS the marker: a value without it is the old plain text and prints
//  exactly as it always did. No saved report changes until someone edits it.
//
//  SAFETY. Reports travel through Firestore, which anyone signed in can write.
//  Stored markup is therefore never trusted: it passes a whitelist sanitiser
//  before it reaches the screen and again before it reaches a document.
//  Scripts, handlers, frames, images, unknown styles — all dropped. Only
//  colour, highlight, weight, slant, decoration, alignment, indent, cell width
//  and a handful of classes this file itself writes survive.
//
//  PRINTING. textWithTablesHTML() — the one renderer every report already calls
//  for its narrative fields — recognises the wrapper and hands rich content to
//  rteDocHTML(), which applies the document's own typography and turns note
//  boxes into one-cell tables so they survive the Word export too.
// ═══════════════════════════════════════════════════════════════════════════

const RTE_OPEN  = '<div class="rte-doc">';
const RTE_CLOSE = "</div>";
const _RTE_MARK = /^\s*<div class="rte-doc">/;

function rteIsRich(v){ return typeof v === "string" && _RTE_MARK.test(v); }
function rteWrap(inner){ return RTE_OPEN + String(inner == null ? "" : inner) + RTE_CLOSE; }
function _rteRawInner(v){
  const s = String(v == null ? "" : v).replace(/^\s+/, "");
  if(s.indexOf(RTE_OPEN) !== 0) return s;
  const inner = s.slice(RTE_OPEN.length);
  const end = inner.lastIndexOf(RTE_CLOSE);
  return end >= 0 ? inner.slice(0, end) : inner;
}
function _rteHasDOM(){
  return typeof DOMParser === "function" && typeof document !== "undefined" && !!document.implementation
    && typeof document.implementation.createHTMLDocument === "function";
}

// Plain text of a value, rich or not — for search, counting and spreadsheets.
// Regex-based on purpose: it runs where there is no DOM, and it never builds
// markup, so it cannot be tricked into producing any.
function rteText(v){
  if(!rteIsRich(v)) return String(v == null ? "" : v);
  return _rteRawInner(v)
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|div|li|h[1-6]|tr|blockquote|table)>/gi, "\n")
    .replace(/<\/t[dh]>/gi, "\t")
    .replace(/<[^>]*>/g, "")
    .replace(/&nbsp;/gi, " ").replace(/&lt;/gi, "<").replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"').replace(/&#39;/gi, "'")
    .replace(/&#(\d+);/g, (m, n) => { try{ return String.fromCodePoint(+n); }catch(e){ return ""; } })
    .replace(/&amp;/gi, "&")
    .replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
}
// "Is there anything here?" — the rich half of the nothing-empty-prints rule.
// A table or a divider is content even before it holds text.
function rteHasContent(v){
  if(!rteIsRich(v)) return String(v == null ? "" : v).trim() !== "";
  if(/<(table|hr)\b/i.test(_rteRawInner(v))) return true;
  return /[^\s\u00A0\u200B\uFEFF]/.test(rteText(v));
}
function _rteWords(v){
  const t = rteText(v).replace(/[\u200B\uFEFF]/g, "").trim();
  if(!t) return "Empty";
  const n = t.split(/\s+/).filter(Boolean).length;
  return n + (n === 1 ? " word" : " words");
}

// ─── Colours and lengths ───────────────────────────────────────────────────
// The default ink and paper are not formatting: Word pastes `color:black` and
// `background:white` on every run, and keeping them would freeze text black on
// a page that may not be white.
const _RTE_INK   = new Set(["#000", "#000000", "black", "#1a1a2e"]);
const _RTE_PAPER = new Set(["#fff", "#ffffff", "white"]);
function _rteColor(v){
  const s = String(v == null ? "" : v).trim().toLowerCase();
  if(!s) return null;
  if(/^#[0-9a-f]{3}$/.test(s) || /^#[0-9a-f]{6}$/.test(s)) return s;
  const m = /^rgba?\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})\s*(?:,\s*([\d.]+)\s*)?\)$/.exec(s);
  if(m){
    if(m[4] !== undefined && Number(m[4]) === 0) return null;          // transparent
    return "#" + [m[1], m[2], m[3]].map(x => Math.min(255, +x).toString(16).padStart(2, "0")).join("");
  }
  // Named colours are letters only, so they cannot carry anything else.
  if(/^[a-z]{3,20}$/.test(s) && !/^(transparent|inherit|initial|unset|revert|windowtext|window|currentcolor|auto|none|buttonface|highlight|normal)$/.test(s)) return s;
  return null;
}
function _rteLen(v){
  const m = /^(-?\d+(?:\.\d+)?|-?\.\d+)\s*(px|pt|em|rem|in|cm|mm)?$/i.exec(String(v == null ? "" : v).trim());
  if(!m) return NaN;
  const u = (m[2] || "px").toLowerCase();
  return parseFloat(m[1]) * ({px:1, pt:96/72, em:16, rem:16, in:96, cm:96/2.54, mm:96/25.4})[u];
}
// Black or white text, whichever reads on a given fill.
function _rteInkOn(hex){
  const h = String(hex || "").replace("#", "");
  const f = h.length === 3 ? h.split("").map(c => c + c).join("") : h;
  if(!/^[0-9a-f]{6}$/i.test(f)) return "#1A1A2E";
  const r = parseInt(f.slice(0, 2), 16), g = parseInt(f.slice(2, 4), 16), b = parseInt(f.slice(4, 6), 16);
  return (0.299 * r + 0.587 * g + 0.114 * b) < 150 ? "#FFFFFF" : "#1A1A2E";
}

// ─── The sanitiser ─────────────────────────────────────────────────────────
// Input is parsed into an inert document (DOMParser never runs scripts or
// loads images) and REBUILT element by element into a fresh one, copying only
// what is on the list. Nothing is filtered out of the original markup — the
// output is constructed, so an attribute this code does not name cannot
// survive by accident.
const _RTE_TAG = {
  P:"p", DIV:"div", H1:"h2", H2:"h2", H3:"h3", H4:"h4", H5:"h4", H6:"h4",
  B:"b", STRONG:"b", I:"i", EM:"i", U:"u", INS:"u", S:"s", STRIKE:"s", DEL:"s",
  SUB:"sub", SUP:"sup", SPAN:"span", FONT:"span", MARK:"span", BR:"br", HR:"hr",
  UL:"ul", OL:"ol", LI:"li", TABLE:"table", THEAD:"thead", TBODY:"tbody", TFOOT:"tbody",
  TR:"tr", TH:"th", TD:"td", BLOCKQUOTE:"blockquote", A:"a",
  CENTER:"p", PRE:"p", ADDRESS:"p", FIGCAPTION:"p", DT:"p", DD:"p",
  ARTICLE:"div", SECTION:"div", HEADER:"div", FOOTER:"div", MAIN:"div", ASIDE:"div", FIGURE:"div", NAV:"div",
};
const _RTE_DROP = new Set(["SCRIPT","STYLE","IFRAME","OBJECT","EMBED","SVG","MATH","TEMPLATE","NOSCRIPT",
  "HEAD","META","LINK","TITLE","BASE","IMG","PICTURE","SOURCE","VIDEO","AUDIO","TRACK","CANVAS","MAP","AREA",
  "INPUT","BUTTON","SELECT","OPTION","DATALIST","TEXTAREA","FORM","FRAME","FRAMESET","APPLET","DIALOG",
  "CAPTION","COLGROUP","COL","XML"]);
const _RTE_INLINE   = new Set(["b","i","u","s","sub","sup","span","a"]);
const _RTE_ALIGN    = new Set(["p","div","h2","h3","h4","li","td","th","blockquote"]);
const _RTE_INDENT   = new Set(["p","div","h2","h3","h4","blockquote","ul","ol"]);
const _RTE_SCAFFOLD = new Set(["table","thead","tbody","tr","ul","ol"]);
const _RTE_CLASS    = /^(rte-callout|rte-c-(?:info|warn|crit|ok)|rte-imp|rte-t)$/;

function _rteStyle(src, tag){
  const out = {};
  String(src || "").split(";").forEach(d => {
    const k = d.indexOf(":");
    if(k < 1) return;
    const p = d.slice(0, k).trim().toLowerCase();
    const v = d.slice(k + 1).replace(/!\s*important/i, "").trim();
    if(!v || /url\s*\(|expression|javascript:|@import|\\|[<>]/i.test(v)) return;
    switch(p){
      case "color": {
        const c = _rteColor(v);
        if(c && !_RTE_INK.has(c)) out["color"] = c;
        break;
      }
      case "background-color": case "background": case "mso-highlight": {
        const c = _rteColor(p === "background" ? v.split(/\s+/)[0] : v);
        if(c && !_RTE_PAPER.has(c)) out["background-color"] = c;
        break;
      }
      case "font-weight":
        if(/^(bold|bolder|[6-9]00)$/i.test(v)) out["font-weight"] = "700";
        break;
      case "font-style":
        if(/^(italic|oblique)$/i.test(v)) out["font-style"] = "italic";
        break;
      case "text-decoration": case "text-decoration-line": {
        const u = /underline/i.test(v), s = /line-through/i.test(v);
        if(u || s) out["text-decoration"] = [u ? "underline" : "", s ? "line-through" : ""].filter(Boolean).join(" ");
        break;
      }
      case "text-align":
        if(_RTE_ALIGN.has(tag) && /^(left|right|center|justify|start|end)$/i.test(v)) out["text-align"] = v.toLowerCase();
        break;
      case "vertical-align":
        if((tag === "td" || tag === "th") && /^(top|middle|bottom)$/i.test(v)) out["vertical-align"] = v.toLowerCase();
        break;
      case "margin-left": case "margin-right": case "padding-left": case "padding-right": {
        if(!_RTE_INDENT.has(tag)) break;
        const px = _rteLen(v);
        if(px >= 8 && px <= 240) out[p.replace("padding", "margin")] = Math.round(px) + "px";
        break;
      }
      case "width": {
        if(tag !== "td" && tag !== "th" && tag !== "table") break;
        const m = /^(\d{1,3}(?:\.\d+)?)%$/.exec(v);
        if(m && +m[1] > 0 && +m[1] <= 100) out["width"] = (+m[1]) + "%";
        break;
      }
    }
  });
  // Written "prop: value". The app's dark mode recolours inline styles by
  // matching substrings such as "color:#C62828"; with the space, a colour the
  // author chose stays exactly that colour on the editor's white page.
  return Object.keys(out).map(k => k + ": " + out[k]).join("; ");
}
function _rteAddStyle(st, k, v){ return (st ? st + "; " : "") + k + ": " + v; }

// v347: `pre` = line breaks inside the text count, as in a message copied from
// WhatsApp or Slack in a browser (white-space:pre-wrap) or a <pre>. They were
// dropped, and a message of ten lines became one.
const _rteIsBlk = n => !!n && n.nodeType === 1 && !_RTE_INLINE.has(_RTE_TAG[n.tagName]);
function _rteWalk(src, out, od, parentTag, pre){
  for(let n = src.firstChild; n; n = n.nextSibling){
    if(n.nodeType === 3){
      if(_RTE_SCAFFOLD.has(parentTag) && !/\S/.test(n.nodeValue)) continue;
      const t = n.nodeValue.replace(/[\u200B\uFEFF]/g, "");
      if(pre && /\n/.test(t)){
        if(!/\S/.test(t) && (_rteIsBlk(n.previousSibling) || _rteIsBlk(n.nextSibling))) continue;
        t.replace(n.nextSibling ? "" : /\r?\n$/, "").split(/\r?\n/).forEach((x, i) => {
          if(i) out.appendChild(od.createElement("br"));
          if(x) out.appendChild(od.createTextNode(x));
        });
        continue;
      }
      if(t) out.appendChild(od.createTextNode(t));
      continue;
    }
    if(n.nodeType !== 1) continue;                     // comments, processing instructions
    const T = String(n.tagName || "").toUpperCase();
    if(_RTE_DROP.has(T)) continue;
    let tag = _RTE_TAG[T];
    const st0 = n.getAttribute("style") || "";
    const ws = /white-space(?:-collapse)?\s*:\s*([a-z-]+)/i.exec(st0);
    const pre1 = T === "PRE" || (ws ? /^(pre|preserve|break-spaces)/i.test(ws[1]) : !!pre);
    if(!tag){ _rteWalk(n, out, od, parentTag, pre1); continue; }   // unknown wrapper: keep its content
    // Google Docs wraps a whole paste in <b style="font-weight:normal">.
    if((T === "B" || T === "STRONG") && /font-weight\s*:\s*(normal|400|lighter)/i.test(st0)){
      _rteWalk(n, out, od, parentTag, pre1); continue;
    }
    if(tag === "li" && parentTag !== "ul" && parentTag !== "ol") tag = "p";
    const el = od.createElement(tag);
    let st = _rteStyle(st0, tag);
    if(T === "FONT"){
      const c = _rteColor(n.getAttribute("color"));
      if(c && !_RTE_INK.has(c) && !/(^|;)\s*color\s*:/.test(st)) st = _rteAddStyle(st, "color", c);
    }
    if(T === "MARK" && !/background-color/.test(st)) st = _rteAddStyle(st, "background-color", "#fff59d");
    if(T === "CENTER" && !/text-align/.test(st)) st = _rteAddStyle(st, "text-align", "center");
    const al = n.getAttribute("align");
    if(al && _RTE_ALIGN.has(tag) && /^(left|right|center|justify)$/i.test(al) && !/text-align/.test(st))
      st = _rteAddStyle(st, "text-align", al.toLowerCase());
    if(tag === "td" || tag === "th"){
      const bg = _rteColor(n.getAttribute("bgcolor"));
      if(bg && !_RTE_PAPER.has(bg) && !/background-color/.test(st)) st = _rteAddStyle(st, "background-color", bg);
      ["colspan", "rowspan"].forEach(a => {
        const v = parseInt(n.getAttribute(a), 10);
        if(v > 1 && v <= 60) el.setAttribute(a, String(v));
      });
    }
    if(st) el.setAttribute("style", st);
    const dir = String(n.getAttribute("dir") || "").toLowerCase();
    if((dir === "rtl" || dir === "ltr") && tag !== "br" && tag !== "hr") el.setAttribute("dir", dir);
    else if(/direction\s*:\s*rtl/i.test(st0) && _RTE_ALIGN.has(tag)) el.setAttribute("dir", "rtl");
    const cls = String(n.getAttribute("class") || "").split(/\s+/).filter(c => _RTE_CLASS.test(c));
    if(cls.length && (tag === "div" || tag === "table")) el.setAttribute("class", cls.join(" "));
    if(tag === "ol"){
      const s = parseInt(n.getAttribute("start"), 10);
      if(s > 1 && s < 100000) el.setAttribute("start", String(s));
    }
    if(tag === "a"){
      const h = String(n.getAttribute("href") || "").trim();
      if(/^(https?:|mailto:|tel:)/i.test(h)) el.setAttribute("href", h);
    }
    if(tag === "br" || tag === "hr"){ out.appendChild(el); continue; }
    _rteWalk(n, el, od, tag, pre1);
    if((tag === "a" && !el.hasAttribute("href")) || (tag === "span" && !el.attributes.length)){
      while(el.firstChild) out.appendChild(el.firstChild);
      continue;
    }
    if(_RTE_INLINE.has(tag) && !el.textContent && !el.querySelector("br")) continue;
    out.appendChild(el);
  }
}

const _rteSanCache = new Map();
function rteSanitize(html){
  const src = String(html == null ? "" : html);
  if(!src.trim()) return "";
  const hit = _rteSanCache.get(src);
  if(hit !== undefined) return hit;
  let res;
  if(!_rteHasDOM()){
    // No DOM (a test harness, a worker): fall back to the text alone, escaped.
    res = escapeHtml(src.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim());
  }else{
    const parsed = new DOMParser().parseFromString(src, "text/html");
    const od = document.implementation.createHTMLDocument("");
    const box = od.createElement("div");
    _rteWalk(parsed.body, box, od, "div");
    res = box.innerHTML;
  }
  if(_rteSanCache.size > 60) _rteSanCache.delete(_rteSanCache.keys().next().value);
  _rteSanCache.set(src, res);
  return res;
}

// What the editor shows for a stored value. Old plain text is converted on the
// way in — its pipes become a real table, its dashes a real list — and is only
// stored in the new form once somebody actually edits it.
function rteEditorHTML(v){
  if(rteIsRich(v)) return rteSanitize(_rteRawInner(v));
  return String(v == null ? "" : v).trim() ? rteFromPlain(v) : "";
}

// ─── Plain text → editor HTML ──────────────────────────────────────────────
// The SAME row reader the report engine has always used (_rtRows and friends),
// so a field that printed as a table before is a table in the editor too.
function rteFromPlain(txt){
  const src = String(txt == null ? "" : txt);
  if(!src.trim()) return "";
  const esc = s => escapeHtml(String(s == null ? "" : s));
  const hasRows = typeof _rtRows === "function" && typeof _rtIsRow === "function";
  const lines = hasRows ? _rtRows(src) : src.split(/\r?\n/);
  const out = [];
  let buf = [];
  const flushText = () => {
    if(!buf.length) return;
    let para = [], list = null;
    const flushPara = () => { if(para.length){ out.push(`<p>${para.map(esc).join("<br>")}</p>`); para = []; } };
    const flushList = () => {
      if(!list) return;
      out.push(`<${list.type}${list.type === "ol" && list.start > 1 ? ` start="${list.start}"` : ""}>${list.items.map(i => `<li>${esc(i)}</li>`).join("")}</${list.type}>`);
      list = null;
    };
    buf.forEach(raw => {
      const l = String(raw).replace(/\s+$/, "");
      if(!l.trim()){ flushPara(); flushList(); return; }
      const mB = /^\s*[•▪◦‣●○■□\-*–]\s+(.*)$/.exec(l);
      const mN = /^\s*(\d{1,3})[.)]\s+(.*)$/.exec(l);
      if(mB || mN){
        flushPara();
        const type = mB ? "ul" : "ol";
        if(!list || list.type !== type){ flushList(); list = {type, items:[], start: mN ? +mN[1] : 1}; }
        list.items.push(mB ? mB[1] : mN[2]);
        return;
      }
      flushList();
      para.push(l);
    });
    flushPara(); flushList();
    buf = [];
  };
  const flushTable = (rows) => {
    let head = null, body = rows;
    if(rows.length > 1 && _rtIsSep(rows[1])){ head = _rtSplitRow(rows[0]); body = rows.slice(2); }
    else if(rows.length > 1){ head = _rtSplitRow(rows[0]); body = rows.slice(1); }
    const cells = body.map(r => _rtSplitRow(r));
    const cols = Math.max(head ? head.length : 0, 1, ...cells.map(c => c.length));
    const pad = a => { const x = a.slice(); while(x.length < cols) x.push(""); return x; };
    const cell = (v, t) => {
      const s = String(v == null ? "" : v);
      const st = (t === "td" && typeof _rtStatus === "function") ? _rtStatus(s) : null;
      const sty = st ? ` style="background-color: ${st.bg}; color: ${st.fg}; font-weight: 700; text-align: center"` : "";
      return `<${t}${sty}>${s ? esc(s).replace(/\n/g, "<br>") : "<br>"}</${t}>`;
    };
    out.push(`<table class="rte-t">${head ? `<thead><tr>${pad(head).map(h => cell(h, "th")).join("")}</tr></thead>` : ""}<tbody>${
      cells.map(c => `<tr>${pad(c).map(v => cell(v, "td")).join("")}</tr>`).join("")}</tbody></table>`);
  };
  let run = [];
  for(const l of lines){
    if(hasRows && _rtIsRow(l)){ run.push(l); continue; }
    if(run.length >= 2){ flushText(); flushTable(run); }
    else if(run.length === 1){ buf.push(run[0]); }
    run = [];
    buf.push(l);
  }
  if(run.length >= 2){ flushText(); flushTable(run); }
  else if(run.length === 1){ buf.push(run[0]); }
  flushText();
  return out.join("");
}

// A spreadsheet range → one table, heading row first. Built straight from the
// cells, so nothing passes through a text format on the way.
function rteTableFromRows(rows){
  const R = (rows || []).filter(r => Array.isArray(r));
  if(!R.length) return "";
  const cols = Math.max(1, ...R.map(r => r.length));
  const pad = a => { const x = a.slice(); while(x.length < cols) x.push(""); return x; };
  const cell = (v, t) => {
    const s = String(v == null ? "" : v);
    return `<${t}>${s ? escapeHtml(s).replace(/\n/g, "<br>") : "<br>"}</${t}>`;
  };
  const head = pad(R[0]), body = R.slice(1);
  return `<table class="rte-t"><thead><tr>${head.map(h => cell(h, "th")).join("")}</tr></thead><tbody>${
    (body.length ? body : [[]]).map(r => `<tr>${pad(r).map(v => cell(v, "td")).join("")}</tr>`).join("")}</tbody></table>`;
}

// ─── Imports ───────────────────────────────────────────────────────────────
// An import lands in its own marked block. Importing again REPLACES that
// block, so bringing the corrected file in twice never leaves two copies —
// the rule the plain fields have always followed — while anything typed
// above or below it is left alone.
window._rteFields = window._rteFields || Object.create(null);
function rteIsRichTarget(path, cur){
  if(window._rteFields && window._rteFields[path]) return true;
  if(cur === undefined && typeof _resolveField === "function"){
    const f = _resolveField(path);
    cur = f ? f.obj[f.key] : "";
  }
  return rteIsRich(cur);
}
function rteMergeImport(cur, block){
  const inner = rteIsRich(cur) ? rteSanitize(_rteRawInner(cur))
              : (String(cur == null ? "" : cur).trim() ? rteFromPlain(cur) : "");
  const wrapped = `<div class="rte-imp">${rteSanitize(block)}</div>`;
  if(_rteHasDOM()){
    const d = new DOMParser().parseFromString(`<div id="rteRoot">${inner}</div>`, "text/html");
    const root = d.getElementById("rteRoot");
    const prev = root && root.querySelector("div.rte-imp");
    if(prev){
      const holder = d.createElement("div");
      holder.innerHTML = wrapped;
      prev.replaceWith(...Array.from(holder.childNodes));
      return rteWrap(root.innerHTML);
    }
  }
  // Something to type into after the import, outside its block.
  return rteWrap(inner + wrapped + "<p><br></p>");
}
// After any import or undo-of-import, a full-screen editor on that field must
// show what was just written, not what it held a moment ago.
function rteAfterImport(path){
  const ov = document.getElementById("rteFull");
  if(!ov || ov.dataset.rteWrap !== path) return;
  const area = ov.querySelector(".rte-area");
  if(!area) return;
  const f = (typeof _resolveField === "function") ? _resolveField(path) : null;
  const v = f ? (f.obj[f.key] || "") : "";
  area.innerHTML = rteEditorHTML(v);
  area._rteLast = v;
  area.classList.toggle("rte-empty", !rteHasContent(v));
  _rteCount(area);
}

// ─── Printing ──────────────────────────────────────────────────────────────
const RTE_BOXES = {
  info:{bg:"#EEF4FF", bar:"#2E5FA3", lb:"Note"},
  warn:{bg:"#FFF6E5", bar:"#E65100", lb:"Attention"},
  crit:{bg:"#FDECEA", bar:"#C62828", lb:"Critical"},
  ok:  {bg:"#E8F5E9", bar:"#2E7D32", lb:"Resolved"},
};
function rteDocHTML(v, opts){
  opts = opts || {};
  if(!rteHasContent(v)) return opts.dash === false ? "" : "—";
  const inner = rteSanitize(_rteRawInner(v));
  if(!_rteHasDOM()) return `<div class="rte-out">${inner}</div>`;
  const d = new DOMParser().parseFromString(`<div id="rteRoot">${inner}</div>`, "text/html");
  const root = d.getElementById("rteRoot");
  // Defaults go FIRST so anything the author set wins.
  const add = (el, css) => {
    const own = el.getAttribute("style");
    el.setAttribute("style", css + (own ? ";" + own : ""));
  };
  root.querySelectorAll("div.rte-imp").forEach(x => x.replaceWith(...Array.from(x.childNodes)));
  // Blank paragraphs at either end add nothing but white space on the page.
  const isBlank = n => n && n.nodeType === 1 && /^(P|DIV)$/.test(n.tagName) && !n.classList.contains("rte-callout")
    && !/[^\s\u00A0]/.test(n.textContent) && !n.querySelector("table,hr");
  while(isBlank(root.firstElementChild) && root.firstElementChild === root.firstChild) root.firstChild.remove();
  while(isBlank(root.lastElementChild) && root.lastElementChild === root.lastChild) root.lastChild.remove();

  root.querySelectorAll("p, div:not(.rte-callout)").forEach(p =>
    add(p, p.closest("td,th") ? "margin:0 0 3px;line-height:1.5" : "margin:0 0 6px;line-height:1.7"));
  root.querySelectorAll("h2").forEach(h => add(h, "font-size:13pt;font-weight:700;color:#03308B;margin:12px 0 6px;line-height:1.35;page-break-after:avoid"));
  root.querySelectorAll("h3").forEach(h => add(h, "font-size:11.5pt;font-weight:700;color:#03308B;margin:10px 0 5px;line-height:1.35;page-break-after:avoid"));
  root.querySelectorAll("h4").forEach(h => add(h, "font-size:10.5pt;font-weight:700;color:#1B3A6B;margin:8px 0 4px;line-height:1.35;page-break-after:avoid"));
  root.querySelectorAll("ul,ol").forEach(l => add(l, "margin:4px 0 8px;padding-inline-start:22px"));
  root.querySelectorAll("li").forEach(l => add(l, "margin:2px 0;line-height:1.6"));
  root.querySelectorAll("blockquote").forEach(b => add(b, "margin:8px 0;padding:6px 12px;border-left:3px solid #C9A84C;background:#FFFDF5;color:#333"));
  root.querySelectorAll("hr").forEach(h => h.setAttribute("style", "border:none;border-top:1px solid #C9D3E4;margin:10px 0;height:0"));
  root.querySelectorAll("table").forEach(t => {
    t.setAttribute("class", "rte-t");
    add(t, "width:100%;border-collapse:collapse;margin:8px 0;font-size:9.5pt;border-radius:0;overflow:visible");
  });
  root.querySelectorAll("th").forEach(th => {
    const own = th.getAttribute("style") || "";
    const bg = /background-color:\s*([^;]+)/.exec(own);
    const ink = /(^|;)\s*color\s*:/.test(own) ? "" : ";color:" + (bg ? _rteInkOn(bg[1].trim()) : "#FFFFFF");
    add(th, "padding:6px 8px;border:1px solid #C9D3E4;text-align:start;font-weight:700;text-transform:none;letter-spacing:0;font-size:9pt;vertical-align:top"
      + (bg ? "" : ";background:#03308B") + ink);
  });
  root.querySelectorAll("td").forEach(td => add(td, "padding:5px 8px;border:1px solid #C9D3E4;vertical-align:top;line-height:1.5"));
  // A note box becomes a one-cell table. Word honours a table cell's fill and
  // border; it drops a div's. cellpadding marks it as already dressed, so the
  // Word exporter's data-table pass leaves it alone.
  root.querySelectorAll("div.rte-callout").forEach(c => {
    const k = ((/rte-c-(info|warn|crit|ok)/.exec(c.className) || [])[1]) || "info";
    const B = RTE_BOXES[k];
    const t = d.createElement("table");
    t.setAttribute("class", "rte-call"); t.setAttribute("width", "100%");
    t.setAttribute("cellpadding", "0"); t.setAttribute("cellspacing", "0");
    t.setAttribute("style", "width:100%;border-collapse:collapse;margin:8px 0;border-radius:0;overflow:visible;page-break-inside:avoid");
    const tb = d.createElement("tbody"), tr = d.createElement("tr"), td = d.createElement("td");
    td.setAttribute("style", `background:${B.bg};border-left:4px solid ${B.bar};border-top:none;border-right:none;border-bottom:none;padding:8px 12px;color:#1A1A2E;vertical-align:top`);
    if(c.getAttribute("dir")) td.setAttribute("dir", c.getAttribute("dir"));
    while(c.firstChild) td.appendChild(c.firstChild);
    tr.appendChild(td); tb.appendChild(tr); t.appendChild(tb);
    c.replaceWith(t);
  });
  return `<div class="rte-out">${root.innerHTML}</div>`;
}

// ─── Word paste: list paragraphs back into lists ───────────────────────────
// Word puts a list on the clipboard as ordinary paragraphs styled mso-list,
// with the number or bullet as literal text inside a span marked Ignore.
// Rebuilt here as real lists, so they edit and print as lists.
function _rteWordLists(html){
  if(!/mso-list/i.test(html) || !_rteHasDOM()) return html;
  const d = new DOMParser().parseFromString(html, "text/html");
  const items = Array.from(d.body.querySelectorAll("p")).filter(p => /mso-list\s*:\s*l\d/i.test(p.getAttribute("style") || ""));
  if(!items.length) return html;
  items.forEach(p => {
    const st = p.getAttribute("style") || "";
    const ig = Array.from(p.querySelectorAll("span")).find(s => /mso-list\s*:\s*ignore/i.test(s.getAttribute("style") || ""));
    const marker = ig ? ig.textContent.replace(/[\s\u00A0]+/g, "") : "";
    if(ig) ig.remove();
    // v347: the number Word shows is kept: a list that goes on after a paragraph goes
    // on counting (it began at 1 again), and "1.1", "a)" or "iv." — which a browser
    // list cannot draw — stays as text, as it does when a .docx is imported.
    const num = /^\(?(\d{1,3})[.)]?$/.exec(marker);
    if(!num && marker !== "o" && /[\p{L}\p{N}]/u.test(marker)){ p.insertBefore(d.createTextNode(marker + " "), p.firstChild); return; }
    p.setAttribute("data-li", num ? "ol" : "ul");
    if(num) p.setAttribute("data-n", num[1]);
    p.setAttribute("data-lvl", String(Math.max(1, +((/level(\d+)/i.exec(st) || [])[1] || 1))));
  });
  const parents = new Set(items.map(p => p.parentNode));
  parents.forEach(par => {
    let kids = Array.from(par.childNodes), i = 0;
    while(i < kids.length){
      const k = kids[i];
      if(!(k.nodeType === 1 && k.hasAttribute && k.hasAttribute("data-li"))){ i++; continue; }
      const run = [];
      while(i < kids.length){
        const n = kids[i];
        if(n.nodeType === 3 && !/\S/.test(n.nodeValue)){ i++; continue; }
        if(n.nodeType === 1 && n.hasAttribute && n.hasAttribute("data-li")){ run.push(n); i++; continue; }
        break;
      }
      const tops = [], stack = [];
      run.forEach(p => {
        const lvl = +p.getAttribute("data-lvl"), type = p.getAttribute("data-li"), n = +(p.getAttribute("data-n") || 0);
        while(stack.length && stack[stack.length - 1].lvl > lvl) stack.pop();
        let cur = stack[stack.length - 1];
        if(!cur || cur.lvl < lvl || cur.type !== type || (n && n !== cur.n + 1)){       // deeper, bullets after numbers, or a number that does not follow
          const list = d.createElement(type);
          if(n > 1) list.setAttribute("start", String(n));
          if(cur && cur.lvl === lvl) stack.pop();
          const up = stack[stack.length - 1];
          if(up) (up.list.lastElementChild || up.list.appendChild(d.createElement("li"))).appendChild(list);
          else tops.push(list);
          stack.push(cur = {lvl, type, list, n:n ? n - 1 : 0});
        }
        const li = d.createElement("li");
        while(p.firstChild) li.appendChild(p.firstChild);
        cur.list.appendChild(li); cur.n++;
      });
      tops.forEach(t => par.insertBefore(t, run[0]));
      run.forEach(p => p.remove());
      kids = Array.from(par.childNodes);
      i = kids.indexOf(tops[tops.length - 1]) + 1;
    }
  });
  return d.body.innerHTML;
}

// ─── Word (.docx) → editor HTML ────────────────────────────────────────────
// Reuses the Technical Reference Guide's XML reader and style resolver, but
// writes SEMANTIC markup the editor can keep editing: real headings, real
// nested lists, real tables with merged cells and fills, and runs carrying
// only bold / italic / underline / strike / colour / highlight. Fonts and
// sizes stay behind on purpose — the report keeps EJAF's typography.
// Pictures are counted, not imported: they belong in the Photos section.
function rteDocxHtml(parts){
  if(typeof _trgXml !== "function") return {html:"", pics:0};
  const doc = _trgXml(parts.document || "");
  const body = _trgDesc(doc, "w:body")[0];
  if(!body) return {html:"", pics:0};
  const st  = _trgStyles(parts.styles || "");
  const rel = _trgRels(parts.rels || "");
  const num = (typeof _docxNumbering === "function") ? _docxNumbering(parts.numbering || "") : {fmt:() => null};
  const K = _trgKid, A = _trgAttr, E = _trgEsc;
  let pics = 0;

  function runs(el, ps, fld){
    let h = "";
    for(const x of (el.c || [])){
      switch(x.n){
        case "w:r": {
          const d0 = _trgRunProps(K(x, "w:rPr"));
          const p = Object.assign(st.runFor(ps, d0.rStyle), d0);
          if(p.hidden) break;
          let t = "";
          for(const y of (x.c || [])){
            if(y.n === "w:fldChar"){
              const ty = A(y, "w:fldCharType");
              if(ty === "begin"){ fld.d++; fld.code = true; }
              else if(ty === "separate") fld.code = false;
              else if(ty === "end"){ fld.d = Math.max(0, fld.d - 1); fld.code = false; }
              continue;
            }
            if(fld.d && fld.code) continue;
            if(y.n === "w:t") t += E(_trgText(y)).replace(/[\uF000-\uF0FF]/g, "•");
            else if(y.n === "w:tab") t += "\u00A0\u00A0\u00A0\u00A0";
            else if(y.n === "w:br"){ if(A(y, "w:type") !== "page") t += "<br>"; }
            else if(y.n === "w:cr") t += "<br>";
            else if(y.n === "w:noBreakHyphen") t += "-";
            else if(y.n === "w:sym"){
              const cp = parseInt(A(y, "w:char") || "", 16);
              t += (cp >= 0xF000 && cp <= 0xF0FF) ? "•" : (isFinite(cp) ? E(String.fromCodePoint(cp)) : "");
            }
            else if(y.n === "w:drawing" || y.n === "w:pict" || y.n === "w:object" || y.n === "mc:AlternateContent") pics++;
          }
          if(!t) break;
          let o = t;
          if(p.va === "superscript") o = `<sup>${o}</sup>`;
          else if(p.va === "subscript") o = `<sub>${o}</sub>`;
          if(p.s) o = `<s>${o}</s>`;
          if(p.u) o = `<u>${o}</u>`;
          if(p.i) o = `<i>${o}</i>`;
          if(p.b) o = `<b>${o}</b>`;
          const css = [];
          const col = _rteColor(p.color);
          if(col && !_RTE_INK.has(col)) css.push("color:" + col);
          const bg = _rteColor(p.hl);
          if(bg && !_RTE_PAPER.has(bg)) css.push("background-color:" + bg);
          if(css.length) o = `<span style="${css.join(";")}">${o}</span>`;
          h += o;
          break;
        }
        case "w:hyperlink": {
          const inner = runs(x, ps, fld);
          const r = rel[A(x, "r:id")];
          h += (r && r.external && /^https?:/i.test(r.target)) ? `<a href="${E(r.target)}">${inner}</a>` : inner;
          break;
        }
        case "w:ins": case "w:moveTo": case "w:smartTag": case "w:customXml": case "w:fldSimple":
        case "w:sdtContent": case "w:dir": case "w:bdo":
          h += runs(x, ps, fld); break;
        case "w:sdt": { const c = K(x, "w:sdtContent"); if(c) h += runs(c, ps, fld); break; }
        case "mc:AlternateContent": { const c = K(x, "mc:Choice") || K(x, "mc:Fallback"); if(c) h += runs(c, ps, fld); break; }
      }
    }
    return h;
  }

  function para(p){
    const pPr = K(p, "w:pPr");
    const ps = pPr ? A(K(pPr, "w:pStyle"), "w:val") : null;
    if(ps && st.isToc(ps)) return null;                 // the source's own contents page
    const html = runs(p, ps, {d:0, code:false});
    const plain = html.replace(/<[^>]+>/g, "").replace(/&nbsp;|\u00A0/g, " ").trim();
    const jcEl = pPr ? K(pPr, "w:jc") : null;
    const jc = (jcEl && A(jcEl, "w:val")) || st.jcFor(ps);
    const align = jc === "center" ? "center" : (jc === "right" || jc === "end") ? "right"
                : (jc === "both" || jc === "distribute") ? "justify" : "";
    const bd = pPr ? K(pPr, "w:bidi") : null;
    const level = ps ? st.headingLevel(ps) : 0;
    let numPr = pPr ? K(pPr, "w:numPr") : null;
    if(!numPr && ps) numPr = st.numFor(ps);
    let list = null;
    if(numPr){
      const ni = A(K(numPr, "w:numId"), "w:val");
      const il = +(A(K(numPr, "w:ilvl"), "w:val") || 0);
      if(ni && ni !== "0"){
        const mk = String(num.fmt(ni, il) || "•");
        const bullet = /^[•▪▫✓›◆●○\-o§]$/.test(mk) || !/[0-9A-Za-z]/.test(mk);
        list = {ordered:!bullet, lvl:Math.min(il, 6), marker:mk};
      }
    }
    return {html, plain, align, rtl:!!(bd && _trgOn(bd)), level, list};
  }

  function listBuilder(res){
    let root = null;
    const render = n => `<${n.type}${n.type === "ol" && n.start > 1 ? ` start="${n.start}"` : ""}>${
      n.items.map(it => `<li${it.attrs || ""}>${it.html || "<br>"}${it.kids.map(render).join("")}</li>`).join("")}</${n.type}>`;
    return {
      add(type, lvl, html, start, attrs){
        if(!root || (lvl === 0 && root.type !== type)){ this.flush(); root = {type, start, items:[]}; }
        let node = root;
        for(let depth = 0; depth < lvl; depth++){
          let last = node.items[node.items.length - 1];
          if(!last){ last = {html:"", kids:[], attrs:""}; node.items.push(last); }
          let kid = last.kids[last.kids.length - 1];
          if(!kid || (depth + 1 === lvl && kid.type !== type)){ kid = {type, start, items:[]}; last.kids.push(kid); }
          node = kid;
        }
        node.items.push({html, kids:[], attrs});
      },
      flush(){ if(root){ res.push(render(root)); root = null; } },
    };
  }

  function table(tbl){
    const tblPr = K(tbl, "w:tblPr");
    const look = tblPr ? K(tblPr, "w:tblLook") : null;
    const lookFirst = look ? (A(look, "w:firstRow") === "1" || (parseInt(A(look, "w:val") || "0", 16) & 0x20) > 0) : false;
    const rows = _trgKids(tbl, "w:tr").map(tr => {
      const trPr = K(tr, "w:trPr");
      let col = 0;
      const cells = _trgKids(tr, "w:tc").map(tc => {
        const tcPr = K(tc, "w:tcPr");
        const span = Math.max(1, +(A(K(tcPr, "w:gridSpan"), "w:val") || 1));
        const vmEl = tcPr ? K(tcPr, "w:vMerge") : null;
        const vm = vmEl ? (A(vmEl, "w:val") === "restart" ? "restart" : "continue") : null;
        const shd = tcPr ? K(tcPr, "w:shd") : null;
        const fill = shd ? A(shd, "w:fill") : null;
        const c = {col, span, vm, fill:(fill && /^[0-9a-f]{6}$/i.test(fill)) ? "#" + fill.toLowerCase() : "", el:tc};
        col += span;
        return c;
      });
      return {header:!!(trPr && K(trPr, "w:tblHeader")), cells};
    });
    rows.forEach((r, ri) => r.cells.forEach(c => {
      if(c.vm !== "restart") return;
      let n = 1;
      for(let k = ri + 1; k < rows.length; k++){
        const below = rows[k].cells.find(x => x.col === c.col);
        if(below && below.vm === "continue") n++; else break;
      }
      c.rowspan = n;
    }));
    let headN = 0;
    while(headN < rows.length && rows[headN].header) headN++;
    if(!headN && lookFirst && rows.length > 1) headN = 1;
    const cellHTML = (c, tag) => {
      const parts = blocks(c.el);
      let inner = parts.join("");
      let cellAlign = "";
      const one = parts.length === 1 && /^<p( style="text-align:(\w+)")?>([\s\S]*)<\/p>$/.exec(parts[0]);
      if(one){ inner = one[3]; cellAlign = one[2] || ""; }
      const css = [];
      if(c.fill && !_RTE_PAPER.has(c.fill)) css.push("background-color:" + c.fill);
      if(cellAlign) css.push("text-align:" + cellAlign);
      return `<${tag}${c.span > 1 ? ` colspan="${c.span}"` : ""}${c.rowspan > 1 ? ` rowspan="${c.rowspan}"` : ""}${css.length ? ` style="${css.join(";")}"` : ""}>${inner || "<br>"}</${tag}>`;
    };
    const rowHTML = (r, tag) => `<tr>${r.cells.filter(c => c.vm !== "continue").map(c => cellHTML(c, tag)).join("")}</tr>`;
    const head = rows.slice(0, headN), bodyRows = rows.slice(headN);
    return `<table class="rte-t">${head.length ? `<thead>${head.map(r => rowHTML(r, "th")).join("")}</thead>` : ""}<tbody>${
      bodyRows.map(r => rowHTML(r, "td")).join("")}</tbody></table>`;
  }

  function blocks(container){
    const res = [];
    const lb = listBuilder(res);
    let blank = 0;
    for(const x of (container.c || [])){
      if(x.n === "w:p"){
        const P = para(x);
        if(!P) continue;
        if(!P.plain && !P.list){
          lb.flush();
          if(res.length && !blank) res.push("<p><br></p>");
          blank++;
          continue;
        }
        blank = 0;
        const attrs = (P.align ? ` style="text-align:${P.align}"` : "") + (P.rtl ? ` dir="rtl"` : "");
        if(P.level){
          lb.flush();
          const tag = P.level <= 1 ? "h2" : P.level === 2 ? "h3" : "h4";
          res.push(`<${tag}${attrs}>${P.list ? E(P.list.marker) + " " : ""}${P.html}</${tag}>`);
          continue;
        }
        if(P.list){
          const simple = /^\(?(\d{1,3})[.)]?$/.exec(P.list.marker);
          if(P.list.ordered && !simple){
            // "1.1", "A.", "iv)" — a browser list cannot draw these, so the
            // number Word computed is kept as text.
            lb.flush();
            res.push(`<p${attrs}>${E(P.list.marker)} ${P.html}</p>`);
            continue;
          }
          lb.add(P.list.ordered ? "ol" : "ul", P.list.lvl, P.html, simple ? +simple[1] : 1, attrs);
          continue;
        }
        lb.flush();
        res.push(`<p${attrs}>${P.html}</p>`);
      }else if(x.n === "w:tbl"){
        lb.flush(); blank = 0;
        res.push(table(x));
      }else if(x.n === "w:sdt"){
        const c = K(x, "w:sdtContent");
        if(c){ lb.flush(); res.push(...blocks(c)); }
      }else if(x.n === "w:customXml" || x.n === "w:ins"){
        lb.flush(); res.push(...blocks(x));
      }else if(x.n === "mc:AlternateContent"){
        const c = K(x, "mc:Choice") || K(x, "mc:Fallback");
        if(c){ lb.flush(); res.push(...blocks(c)); }
      }
    }
    lb.flush();
    while(res.length && res[res.length - 1] === "<p><br></p>") res.pop();
    while(res.length && res[0] === "<p><br></p>") res.shift();
    return res;
  }

  return {html:blocks(body).join(""), pics};
}
async function rteDocxFile(file){
  if(!await needLib("XLSX", "the document reader")) return null;
  const z = await _trgUnzip(file);
  const parts = {document:z.text("word/document.xml"), styles:z.text("word/styles.xml"),
    numbering:z.text("word/numbering.xml"), rels:z.text("word/_rels/document.xml.rels")};
  if(!parts.document) throw new Error("no document body");
  const r = rteDocxHtml(parts);
  return {html:rteSanitize(r.html), pics:r.pics};
}

// ─── The editor ────────────────────────────────────────────────────────────
// Icons are one SVG sprite, referenced by every toolbar. A report with twelve
// editors would otherwise repeat the same drawings twelve times on every
// repaint.
const _RTE_ICONS = {
  undo:'<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>',
  redo:'<path d="m15 14 5-5-5-5"/><path d="M20 9H9.5a5.5 5.5 0 0 0 0 11H13"/>',
  heading:'<path d="M6 12h12M6 20V4M18 20V4"/>',
  ul:'<path d="M9 6h12M9 12h12M9 18h12"/><circle cx="4" cy="6" r="1.3" fill="currentColor" stroke="none"/><circle cx="4" cy="12" r="1.3" fill="currentColor" stroke="none"/><circle cx="4" cy="18" r="1.3" fill="currentColor" stroke="none"/>',
  ol:'<path d="M10 6h11M10 12h11M10 18h11"/><path d="M4 4.5h1.3V9.5"/><path d="M3.6 9.5h3"/><path d="M6.6 20H3.8c0-1.4 2.7-2 2.7-3.4 0-.8-.6-1.3-1.4-1.3-.6 0-1.1.3-1.3.8"/>',
  outdent:'<path d="M7 8l-4 4 4 4M21 12H11M21 6H3M21 18H3"/>',
  indent:'<path d="M3 8l4 4-4 4M21 12H11M21 6H3M21 18H3"/>',
  left:'<path d="M21 6H3M15 12H3M18 18H3"/>',
  center:'<path d="M21 6H3M17 12H7M19 18H5"/>',
  right:'<path d="M21 6H3M21 12H9M21 18H6"/>',
  justify:'<path d="M21 6H3M21 12H3M21 18H3"/>',
  dir:'<path d="M17 3H9.5a3.5 3.5 0 0 0 0 7H11M11 3v11M15 3v11"/><path d="M4 19h16M7 16l-3 3 3 3M17 16l3 3-3 3"/>',
  table:'<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M3 15h18M9 3v18M15 3v18"/>',
  box:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M8 4v16" stroke-width="3.2"/>',
  hr:'<path d="M3 12h18"/><path d="M8 6h8M8 18h8" opacity=".45"/>',
  clear:'<path d="M4 7V4h16v3M5 20h6M13 4 8 20M15 15l5 5M20 15l-5 5"/>',
  import:'<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6M12 18v-6M9 15l3-3 3 3"/>',
  full:'<path d="M8 3H5a2 2 0 0 0-2 2v3M21 8V5a2 2 0 0 0-2-2h-3M3 16v3a2 2 0 0 0 2 2h3M16 21h3a2 2 0 0 0 2-2v-3"/>',
  hilite:'<path d="m9 11-6 6v3h9l3-3"/><path d="m22 12-4.6 4.6a2 2 0 0 1-2.8 0l-5.2-5.2a2 2 0 0 1 0-2.8L14 4"/>',
  fill:'<path d="m19 11-8-8-8.6 8.6a2 2 0 0 0 0 2.8l5.2 5.2c.8.8 2 .8 2.8 0L19 11Z"/><path d="m5 2 5 5M2 13h15"/><path d="M22 20a2 2 0 1 1-4 0c0-1.6 1.7-2.4 2-4 .3 1.6 2 2.4 2 4Z"/>',
  trash:'<path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"/>',
  caret:'<path d="m7 10 5 5 5-5"/>',
};
function _rteSprite(){
  if(typeof document === "undefined" || !document.body || document.getElementById("rteSprite")) return;
  const syms = Object.keys(_RTE_ICONS).map(k => `<symbol id="ri-${k}" viewBox="0 0 24 24">${_RTE_ICONS[k]}</symbol>`).join("");
  try{
    document.body.insertAdjacentHTML("beforeend",
      `<svg id="rteSprite" xmlns="http://www.w3.org/2000/svg" style="position:absolute;width:0;height:0;overflow:hidden" aria-hidden="true">${syms}</svg>`);
  }catch(e){}
}
const _rteI = k => `<svg class="rte-ic" aria-hidden="true"><use href="#ri-${k}"></use></svg>`;
const _rteTxtColor = () => window._rteLastFore || "#C62828";
const _rteHlColor  = () => window._rteLastHl   || "#FFF59D";

function _rteTB(full){
  const B = (c, t, inner, pop) =>
    `<button type="button" class="rte-b" data-c="${c}" title="${t}" aria-label="${t}" onclick="${pop ? "rtePop" : "rteCmd"}(this,'${c}')">${inner}</button>`;
  const S = `<span class="rte-sep"></span>`;
  return `<div class="rte-tb" onpointerdown="rteTbDown(event)">
    ${B("undo","Undo",_rteI("undo"))}${B("redo","Redo",_rteI("redo"))}${S}
    ${B("block","Text style",_rteI("heading")+_rteI("caret"),1)}${S}
    ${B("bold","Bold",'<b class="rte-l">B</b>')}${B("italic","Italic",'<i class="rte-l rte-li">I</i>')}${B("underline","Underline",'<u class="rte-l">U</u>')}${B("strikeThrough","Strikethrough",'<s class="rte-l">S</s>')}${S}
    ${B("fore","Text colour",`<span class="rte-a">A<i style="background:${_rteTxtColor()}"></i></span>`,1)}${B("hilite","Highlight",`<span class="rte-a">${_rteI("hilite")}<i style="background:${_rteHlColor()}"></i></span>`,1)}${S}
    ${B("insertUnorderedList","Bulleted list",_rteI("ul"))}${B("insertOrderedList","Numbered list",_rteI("ol"))}${B("outdent","Decrease indent",_rteI("outdent"))}${B("indent","Increase indent",_rteI("indent"))}${S}
    ${B("align","Alignment",_rteI("left")+_rteI("caret"),1)}${B("dir","Right-to-left paragraph",_rteI("dir"))}${S}
    ${B("table","Insert table",_rteI("table")+_rteI("caret"),1)}${B("box","Coloured box",_rteI("box")+_rteI("caret"),1)}${B("hr","Divider line",_rteI("hr"))}${S}
    ${B("clear","Clear formatting",_rteI("clear"))}
    <label class="rte-b" title="Import Word or Excel" aria-label="Import Word or Excel">${_rteI("import")}<input type="file" accept=".docx,.xlsx,.xlsm,.xls,.csv" style="display:none" onchange="rteImport(this)"></label>
    ${full ? "" : B("full","Full screen",_rteI("full"))}
  </div>`;
}
function _rteTT(){
  const T = (c, t, inner) => `<button type="button" class="rte-b rte-bt" data-c="${c}" title="${t}" onclick="rteCmd(this,'${c}')">${inner}</button>`;
  return `<div class="rte-tt" onpointerdown="rteTbDown(event)"><span class="rte-tt-l">${_rteI("table")} Table</span>
    ${T("rowAbove","Insert row above","↑ Row")}${T("rowBelow","Insert row below","↓ Row")}
    ${T("colLeft","Insert column left","← Col")}${T("colRight","Insert column right","→ Col")}
    ${T("rowDel","Delete row","− Row")}${T("colDel","Delete column","− Col")}
    ${T("headToggle","Header row on / off","Header")}
    <button type="button" class="rte-b rte-bt" data-c="cellFill" title="Cell fill colour" onclick="rtePop(this,'fill')">${_rteI("fill")}</button>
    ${T("tableDel","Delete table",_rteI("trash"))}
  </div>`;
}
function _rteId(path){ return String(path || "").replace(/[^A-Za-z0-9_]/g, "_"); }
function _rteHash(s){
  s = String(s == null ? "" : s);
  let h = 5381;
  for(let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
  return (h >>> 0).toString(36) + "." + s.length;
}

// The field itself. `path` is a dotted path from window — the same addressing
// the import toolbar has always used — so a field is bound by naming it.
// opts: {ph, label, dirty, minH}
function rteField(path, opts){
  opts = opts || {};
  _rteSprite();
  const f = (typeof _resolveField === "function") ? _resolveField(path) : null;
  const val = f ? (f.obj[f.key] || "") : "";
  window._rteFields[path] = 1;
  const id = _rteId(path);
  const html = rteEditorHTML(val);
  const empty = !rteHasContent(val);
  const ph = opts.ph || "Write here…";
  const P = escapeHtml(path);
  const canUndo = (typeof importCanUndo === "function") && importCanUndo(path);
  return `<div class="rte no-swipe" data-rte-wrap="${P}" id="rtew_${id}">
    ${_rteTB(false)}${_rteTT()}
    <div class="rte-area${empty ? " rte-empty" : ""}" id="rte_${id}" contenteditable="true" role="textbox" aria-multiline="true"
      aria-label="${escapeHtml(opts.label || ph)}" data-rte-path="${P}" data-ph="${escapeHtml(ph)}" data-rte-h="${_rteHash(val)}"
      ${opts.dirty ? 'data-rte-dirty="1"' : ""} ${opts.minH ? `style="min-height:${+opts.minH}px"` : ""} spellcheck="true"
      oninput="rteInput(this,event)" onfocus="rteFocusIn(this)" onblur="rteBlur(this)" onkeydown="rteKey(event)"
      onpaste="rtePaste(event)" ondrop="rteDrop(event)" onbeforeinput="rteBefore(event)">${html}</div>
    <div class="rte-ft">
      <span class="rte-wc" id="rtec_${id}">${_rteWords(val)}</span>
      ${canUndo ? `<button type="button" class="rte-fb" onclick="importUndo(${jsArg(path)})">↩ Undo import</button>` : ""}
      <button type="button" class="rte-fb rte-fx" onclick="rteFull(${jsArg(path)})">${_rteI("full")} Full screen</button>
    </div>
  </div>`;
}

// ─── Runtime ───────────────────────────────────────────────────────────────
const _rteSel = (typeof WeakMap === "function") ? new WeakMap() : null;   // area → last range
const _rteHist = Object.create(null);                                     // path → {s:[], i}
let _rtePopArea = null, _rtePopKind = "", _rtePopAt = 0, _rteSelRaf = 0, _rteInitDone = false;

function _rteAreaFor(el){
  if(!el || !el.closest) return null;
  const w = el.closest(".rte, .rte-full");
  return w ? w.querySelector(".rte-area") : null;
}
function _rteShellOf(area){ return area && area.closest ? area.closest(".rte, .rte-full") : null; }
function _rteSetField(path, val){
  const f = (typeof _resolveField === "function") ? _resolveField(path) : null;
  if(f) f.obj[f.key] = val;
}
function _rteInit(){
  if(_rteInitDone) return;
  _rteInitDone = true;
  try{ document.execCommand("defaultParagraphSeparator", false, "p"); }catch(e){}
}
function _rteExec(cmd, val){
  try{ document.execCommand("styleWithCSS", false, cmd === "foreColor" || cmd === "hiliteColor" || cmd === "backColor"); }catch(e){}
  let ok = false;
  try{ ok = document.execCommand(cmd, false, val == null ? null : val); }catch(e){}
  if(!ok && cmd === "hiliteColor"){ try{ document.execCommand("backColor", false, val); }catch(e){} }
  return ok;
}
function _rteP(){ const p = document.createElement("p"); p.appendChild(document.createElement("br")); return p; }
function _rteHasText(el){ return !!el && /[^\s\u00A0\u200B]/.test(el.textContent || ""); }
function _rteCaretIn(el, atEnd){
  if(!el) return;
  if(atEnd && el.nodeType === 1 && /^(UL|OL|TABLE|THEAD|TBODY|TR)$/.test(el.tagName)) el = _rteDeepLast(el) || el;
  const r = document.createRange();
  r.selectNodeContents(el);
  r.collapse(!atEnd);
  const s = window.getSelection();
  s.removeAllRanges(); s.addRange(r);
}
function _rteCaretEnd(area){
  // A table or a divider as the last thing in the field leaves nowhere to
  // type after it, so a paragraph is opened there.
  if(!area.lastChild || (area.lastChild.nodeType === 1 && /^(TABLE|HR)$/.test(area.lastChild.tagName))) area.appendChild(_rteP());
  const last = area.lastChild;
  _rteCaretIn(last.nodeType === 1 ? last : area, true);
}
// Give the editor back its focus AND its caret. A toolbar tap on a phone can
// blur the field; the last selection inside it is restored before anything
// is applied, so a colour lands on the words that were chosen.
function _rteFocus(area){
  const sel = window.getSelection();
  const inside = !!(sel && sel.rangeCount && area.contains(sel.getRangeAt(0).commonAncestorContainer));
  if(document.activeElement !== area){
    try{ area.focus({preventScroll:true}); }catch(e){ try{ area.focus(); }catch(_){} }
  }
  if(!inside){
    const r = _rteSel ? _rteSel.get(area) : null;
    if(r && area.contains(r.startContainer) && area.contains(r.endContainer)){
      sel.removeAllRanges(); sel.addRange(r);
    }else _rteCaretEnd(area);
  }
}
function _rteSerialize(area){
  const html = area.innerHTML;
  if(!/[^\s\u00A0\u200B\uFEFF]/.test(area.textContent || "") && !/<(table|hr)\b/i.test(html)) return "";
  return rteWrap(html);
}
function _rteCount(area){
  const sh = _rteShellOf(area);
  const el = sh && sh.querySelector(".rte-wc");
  const v = _rteSerialize(area);
  if(el) el.textContent = _rteWords(v);
  const fw = document.getElementById("rteFullWc");
  if(fw && area.dataset.rteFull) fw.textContent = _rteWords(v);
}

// History. The browser's own undo cannot see table edits made through the DOM,
// so the editor keeps its own: a snapshot before every command and after
// every pause in typing. Kept per FIELD, not per element, so it survives the
// element being rebuilt.
// v342: and per report. The next report uses the same field names, so Undo in a new
// report brought back the last one's text — another client's. The history belongs
// to the object the field lives in, which is a new one for every report opened.
function _rteH(path){
  const f = (typeof _resolveField === "function") ? _resolveField(path) : null, obj = f ? f.obj : null;
  const H = _rteHist[path];
  return (H && H.obj === obj) ? H : (_rteHist[path] = {s:[], i:-1, obj});
}
function _rteCaretOff(area){
  const sel = window.getSelection();
  if(!sel || !sel.rangeCount) return -1;
  const r = sel.getRangeAt(0);
  if(!area.contains(r.startContainer)) return -1;
  const pre = document.createRange();
  pre.selectNodeContents(area);
  try{ pre.setEnd(r.startContainer, r.startOffset); }catch(e){ return -1; }
  return pre.toString().length;
}
function _rteCaretSet(area, off){
  if(off < 0){ _rteCaretEnd(area); return; }
  const w = document.createTreeWalker(area, NodeFilter.SHOW_TEXT);
  let n, acc = 0;
  while((n = w.nextNode())){
    const L = n.nodeValue.length;
    if(acc + L >= off){
      const r = document.createRange();
      r.setStart(n, off - acc); r.collapse(true);
      const s = window.getSelection();
      s.removeAllRanges(); s.addRange(r);
      return;
    }
    acc += L;
  }
  _rteCaretEnd(area);
}
function _rteSnap(area){
  const H = _rteH(area.dataset.rtePath);
  const h = area.innerHTML;
  if(H.i >= 0 && H.s[H.i].h === h) return;
  H.s.length = H.i + 1;
  H.s.push({h, c:_rteCaretOff(area)});
  if(H.s.length > 80) H.s.shift();
  H.i = H.s.length - 1;
}
function _rteApply(area, snap){
  area.innerHTML = snap.h;
  _rteCaretSet(area, snap.c);
  _rteSync(area);
}
function _rteUndo(area){
  _rteSnap(area);
  const H = _rteH(area.dataset.rtePath);
  if(H.i > 0){ H.i--; _rteApply(area, H.s[H.i]); }
  else if(typeof toast === "function") toast("Nothing more to undo");
}
function _rteRedo(area){
  const H = _rteH(area.dataset.rtePath);
  if(H.i < H.s.length - 1){ H.i++; _rteApply(area, H.s[H.i]); }
}

// Chrome's own list command, given an EMPTY paragraph, puts the list inside
// it: <p><ul>…</ul></p>. That is invalid HTML; re-parsing silently moves the
// list out again, so the history and the box/direction tools stop agreeing
// with what is on screen. Blocks are lifted out of paragraphs here, after
// every command and keystroke, and the caret is put back on the same nodes.
const _RTE_LIFT = /^(UL|OL|TABLE|DIV|BLOCKQUOTE|H[1-6]|P|HR)$/;
const _RTE_NESTED = "p ul, p ol, p table, p div, p blockquote, p h1, p h2, p h3, p h4, p h5, p h6, p p, p hr";
function _rteUnnest(area){
  if(!area.querySelector(_RTE_NESTED)) return false;
  const sel = window.getSelection();
  const r = (sel && sel.rangeCount) ? sel.getRangeAt(0) : null;
  const keep = r ? {sc:r.startContainer, so:r.startOffset, ec:r.endContainer, eo:r.endOffset} : null;
  const off = _rteCaretOff(area);
  for(let pass = 0; pass < 4 && area.querySelector(_RTE_NESTED); pass++){
    Array.from(area.querySelectorAll("p")).forEach(p => {
      if(!p.parentNode || !Array.from(p.children).some(c => _RTE_LIFT.test(c.tagName))) return;
      const pieces = [];
      let run = null;
      Array.from(p.childNodes).forEach(n => {
        if(n.nodeType === 1 && _RTE_LIFT.test(n.tagName)){ run = null; pieces.push(n); }
        else{ if(!run){ run = p.cloneNode(false); pieces.push(run); } run.appendChild(n); }
      });
      pieces.forEach(x => p.parentNode.insertBefore(x, p));
      pieces.forEach(x => { if(x.nodeName === "P" && !x.childNodes.length) x.remove(); });
      p.remove();
    });
  }
  if(keep){
    try{
      if(area.contains(keep.sc) && area.contains(keep.ec)){
        const nr = document.createRange();
        nr.setStart(keep.sc, Math.min(keep.so, keep.sc.nodeType === 3 ? keep.sc.length : keep.sc.childNodes.length));
        nr.setEnd(keep.ec, Math.min(keep.eo, keep.ec.nodeType === 3 ? keep.ec.length : keep.ec.childNodes.length));
        sel.removeAllRanges(); sel.addRange(nr);
      }else _rteCaretSet(area, off);
    }catch(e){ _rteCaretSet(area, off); }
  }
  return true;
}

// Write the editor into its field. Cheap on purpose — it runs on every key.
// The sanitised form is written a moment later, once typing pauses.
function _rteSync(area){
  const path = area.dataset.rtePath;
  const val = _rteSerialize(area);
  area._rteLast = val;
  area._rteDirty = true;
  _rteSetField(path, val);
  area.classList.toggle("rte-empty", !val);
  if(area.dataset.rteDirty === "1" && typeof srMarkDirty === "function") srMarkDirty();
  return val;
}
function _rteSettle(area){
  // v342: an element whose field has moved on (another report opened) has no
  // business in the history either — its text was the first thing Undo brought.
  const f0 = (typeof _resolveField === "function") ? _resolveField(area.dataset.rtePath) : null;
  if(f0 && area._rteLast !== undefined && f0.obj[f0.key] !== area._rteLast) return;
  _rteSnap(area);
  _rteCount(area);
  // Only ever write back what THIS element wrote last. If the field changed
  // underneath it — an import, an undo of an import, another saved report
  // opened — a late timer from the old element must not put the old text back.
  if(!area.isConnected) return;
  const f = (typeof _resolveField === "function") ? _resolveField(area.dataset.rtePath) : null;
  if(!f) return;
  if(area._rteLast === undefined || f.obj[f.key] !== area._rteLast) return;
  const raw = _rteSerialize(area);
  if(!raw) return;
  const clean = rteWrap(rteSanitize(_rteRawInner(raw)));
  area._rteLast = clean;
  f.obj[f.key] = clean;
}
function rteInput(area, ev){
  if(!area || !area.dataset) return;
  if(!(ev && ev.isComposing)){
    if(!area.firstChild){
      area.innerHTML = "<p><br></p>";
      _rteCaretIn(area.firstChild);
    }else _rteUnnest(area);
  }
  _rteSync(area);
  clearTimeout(area._rteT);
  area._rteT = setTimeout(() => _rteSettle(area), 650);
}
function _rteAfter(area){
  _rteUnnest(area);
  _rteSync(area);
  clearTimeout(area._rteT);
  _rteSettle(area);
  _rteToolbarState(area);
}
function rteFocusIn(area){
  _rteInit();
  if(!area.firstChild){ area.innerHTML = "<p><br></p>"; _rteCaretIn(area.firstChild); }
  const H = _rteH(area.dataset.rtePath);
  if(H.i < 0) _rteSnap(area);
  const sh = _rteShellOf(area);
  if(sh) sh.classList.add("rte-focus");
  // A folded section must not fold shut around the field being written in.
  const sec = area.closest('[id^="sec_"]');
  if(sec && window._secOpen) window._secOpen[sec.id.slice(4)] = true;
}
function rteBlur(area){
  const sh = _rteShellOf(area);
  if(sh) sh.classList.remove("rte-focus");
  if(area._rteT){ clearTimeout(area._rteT); area._rteT = 0; _rteSettle(area); }
  // A popover still open for this field keeps its target; anything else is
  // stale once the field is left.
  if(_rtePopArea && _rtePopArea !== area) _rtePopArea = null;
}
function rteTbDown(e){
  // Keep the caret in the text while a toolbar button is pressed. Labels are
  // left alone: the import button is a label around a file input.
  if(e && e.target && e.target.closest && !e.target.closest("label")) e.preventDefault();
}

// The toolbar mirrors where the caret is: bold lights up inside bold text, and
// the table row appears only inside a table.
function _rteCell(area){
  const sel = window.getSelection();
  if(!sel || !sel.rangeCount) return null;
  let n = sel.anchorNode;
  if(n && n.nodeType === 3) n = n.parentNode;
  const c = n && n.closest ? n.closest("td,th") : null;
  return (c && area.contains(c)) ? c : null;
}
function _rteToolbarState(area){
  const sh = _rteShellOf(area);
  if(!sh) return;
  ["bold", "italic", "underline", "strikeThrough", "insertUnorderedList", "insertOrderedList"].forEach(c => {
    const b = sh.querySelector(`.rte-tb .rte-b[data-c="${c}"]`);
    if(!b) return;
    let on = false;
    try{ on = document.queryCommandState(c); }catch(e){}
    b.classList.toggle("on", !!on);
  });
  sh.classList.toggle("rte-in-table", !!_rteCell(area));
}
if(typeof document !== "undefined" && document.addEventListener){
  document.addEventListener("selectionchange", () => {
    if(_rteSelRaf || typeof requestAnimationFrame !== "function") return;
    _rteSelRaf = requestAnimationFrame(() => {
      _rteSelRaf = 0;
      const sel = window.getSelection && window.getSelection();
      if(!sel || !sel.rangeCount) return;
      let n = sel.anchorNode;
      if(n && n.nodeType === 3) n = n.parentNode;
      const area = n && n.closest ? n.closest(".rte-area") : null;
      if(!area) return;
      if(_rteSel) _rteSel.set(area, sel.getRangeAt(0).cloneRange());
      _rteToolbarState(area);
    });
  });
}

// ─── Structural edits ──────────────────────────────────────────────────────
const _RTE_BLOCK_TAGS = new Set(["P","DIV","H1","H2","H3","H4","H5","H6","UL","OL","LI","TABLE","BLOCKQUOTE","HR"]);
// The paragraph holding the caret, for splitting. Inside a cell the cell is
// the boundary — a table dropped into a cell nests there rather than tearing
// the outer table apart.
function _rteBlockAt(area, node){
  let n = node && node.nodeType === 3 ? node.parentNode : node;
  while(n && n !== area){
    if(n.nodeType === 1){
      if(/^(TD|TH)$/.test(n.tagName)) return null;
      if(n.tagName === "LI"){ let top = n; while(top.parentNode && top.parentNode !== area && /^(UL|OL|LI)$/.test(top.parentNode.tagName)) top = top.parentNode; return {list:top}; }
      if(/^(P|DIV|H1|H2|H3|H4|H5|H6|BLOCKQUOTE)$/.test(n.tagName) && !n.classList.contains("rte-callout")) return {blk:n};
    }
    n = n.parentNode;
  }
  return null;
}
// The caret goes to the END of what was just inserted, collapsed. Left alone,
// a live selection range grows to enclose an inserted node — and the next
// paste, which replaces the selection, would delete the previous one.
function _rteDeepLast(el){
  let n = el;
  while(n && n.nodeType === 1 && /^(UL|OL|TABLE|THEAD|TBODY|TR|BLOCKQUOTE)$/.test(n.tagName) && n.lastElementChild) n = n.lastElementChild;
  if(n && n.nodeType === 1 && n.classList && n.classList.contains("rte-callout") && n.lastElementChild) n = _rteDeepLast(n.lastElementChild);
  return n;
}
function _rteCaretAfter(nodes){
  const last = nodes[nodes.length - 1];
  if(!last || !last.parentNode) return;
  const sel = window.getSelection();
  if(last.nodeType === 3){
    const r = document.createRange(); r.setStartAfter(last); r.collapse(true);
    sel.removeAllRanges(); sel.addRange(r); return;
  }
  if(/^(TABLE|HR)$/.test(last.tagName)){
    const nx = last.nextSibling;
    if(nx && nx.nodeType === 1 && /^(P|DIV)$/.test(nx.tagName)){ _rteCaretIn(nx, false); return; }
  }
  _rteCaretIn(_rteDeepLast(last), true);
}
function _rteInsertBlock(area, html){
  const sel = window.getSelection();
  let range = (sel && sel.rangeCount) ? sel.getRangeAt(0).cloneRange() : null;
  if(!range || !area.contains(range.commonAncestorContainer)){
    range = document.createRange(); range.selectNodeContents(area); range.collapse(false);
  }
  range.deleteContents();
  const holder = document.createElement("div");
  holder.innerHTML = html;
  const nodes = Array.from(holder.childNodes);
  if(!nodes.length) return nodes;
  const frag = document.createDocumentFragment();
  nodes.forEach(n => frag.appendChild(n));
  const hasBlock = nodes.some(n => n.nodeType === 1 && _RTE_BLOCK_TAGS.has(n.tagName));
  if(!hasBlock){
    range.insertNode(frag);
    _rteCaretAfter(nodes);
    return nodes;
  }
  const at = _rteBlockAt(area, range.startContainer);
  if(at && at.list){
    at.list.parentNode.insertBefore(frag, at.list.nextSibling);
  }else if(at && at.blk){
    const blk = at.blk;
    const tail = document.createRange();
    tail.setStart(range.startContainer, range.startOffset);
    tail.setEnd(blk, blk.childNodes.length);
    const rest = tail.extractContents();
    const after = blk.cloneNode(false);
    after.appendChild(rest);
    const par = blk.parentNode, ref = blk.nextSibling;
    par.insertBefore(frag, ref);
    if(_rteHasText(after)) par.insertBefore(after, ref);
    if(!_rteHasText(blk) && !blk.querySelector("table,hr")) blk.remove();
  }else{
    range.insertNode(frag);
  }
  const last = nodes[nodes.length - 1];
  if(last && last.parentNode && (!last.nextSibling || (last.nextSibling.nodeType === 1 && /^(TABLE|HR|UL|OL)$/.test(last.nextSibling.tagName)))){
    last.parentNode.insertBefore(_rteP(), last.nextSibling);
  }
  _rteCaretAfter(nodes);
  return nodes;
}
function _rteInsertTable(area, rows, cols){
  const r = Math.max(2, Math.min(40, rows | 0)), c = Math.max(1, Math.min(12, cols | 0));
  const head = `<tr>${"<th><br></th>".repeat(c)}</tr>`;
  const body = Array.from({length:r - 1}, () => `<tr>${"<td><br></td>".repeat(c)}</tr>`).join("");
  const nodes = _rteInsertBlock(area, `<table class="rte-t"><thead>${head}</thead><tbody>${body}</tbody></table>`);
  const t = nodes.find(n => n.nodeType === 1 && n.tagName === "TABLE");
  if(t) _rteCaretIn(t.querySelector("th,td"));
}
// The table as a grid: which cell covers each place, row by row. v347: with the
// cells merged DOWNWARDS too (Word and Excel tables have them). Only those merged
// sideways were counted, so in the rows beside such a cell "− Col" took away the
// cell of the next column, and "− Row" the text that stood for several rows.
function _rteGrid(table){
  const rows = Array.from(table.rows), G = rows.map(() => []);
  rows.forEach((tr, r) => {
    const left = tr.parentNode.rows ? tr.parentNode.rows.length - Array.from(tr.parentNode.rows).indexOf(tr) : 1;   // a merge ends with its part of the table
    let c = 0;
    Array.from(tr.cells).forEach(x => {
      while(G[r][c]) c++;
      for(let i = 0; i < Math.min(x.rowSpan || 1, left) && G[r + i]; i++) for(let k = 0; k < (x.colSpan || 1); k++) G[r + i][c + k] = x;
      c += (x.colSpan || 1);
    });
  });
  return G;
}
// Where a cell of this row goes so that it stands at grid column c or after it.
function _rteRefAt(G, r, tr, c){
  for(let k = c; k < G[r].length; k++) if(G[r][k] && G[r][k].parentNode === tr) return G[r][k];
  return null;
}
function _rteNewRow(cols, tag){
  const tr = document.createElement("tr");
  for(let i = 0; i < cols; i++){ const c = document.createElement(tag); c.innerHTML = "<br>"; tr.appendChild(c); }
  return tr;
}
function _rteTableOp(area, op, arg){
  const cell = _rteCell(area);
  if(!cell){ if(typeof toast === "function") toast("Put the cursor inside the table first"); return; }
  const tr = cell.parentNode, table = cell.closest("table");
  const sect = tr.parentNode, inHead = sect.tagName === "THEAD";
  const G = _rteGrid(table), all = Array.from(table.rows), ri = all.indexOf(tr);
  const cols = Math.max(...G.map(r => r.length));
  const gi = G[ri].indexOf(cell), seen = new Set();
  const once = x => x && !seen.has(x) && !!seen.add(x);
  let focus = null;
  switch(op){
    case "rowAbove": case "rowBelow": {
      if(inHead && op === "rowBelow"){
        let tb = table.tBodies[0];
        if(!tb){ tb = document.createElement("tbody"); table.appendChild(tb); }
        const nr = _rteNewRow(cols, "td");
        tb.insertBefore(nr, tb.firstChild);
        focus = nr.cells[0];
      }else{
        // A cell merged across the new line grows by it; the others get a cell.
        const at = op === "rowAbove" ? ri : ri + G.slice(ri).filter(r => r.includes(cell)).length;
        let n = 0;
        for(let c = 0; c < cols; c++){
          const x = at > 0 && G[at] && G[at][c];
          if(x && x === G[at - 1][c]){ if(once(x)) x.rowSpan++; } else n++;
        }
        const nr = _rteNewRow(n, inHead ? "th" : "td");
        sect.insertBefore(nr, all[at] && all[at].parentNode === sect ? all[at] : null);
        focus = nr.cells[0];
      }
      break;
    }
    case "colLeft": case "colRight": {
      if(cols >= 12){ if(typeof toast === "function") toast("12 columns is the most a printed page can hold"); return; }
      const at = op === "colLeft" ? gi : gi + (cell.colSpan || 1);
      all.forEach((row, r) => {
        const x = at > 0 && G[r][at];
        if(x && x === G[r][at - 1]){ if(once(x)) x.colSpan++; return; }           // merged across the new line: it grows
        const n = document.createElement(row.parentNode.tagName === "THEAD" ? "th" : "td");
        n.innerHTML = "<br>";
        row.insertBefore(n, _rteRefAt(G, r, row, at));
        if(row === tr) focus = n;
      });
      break;
    }
    case "rowDel": {
      const next = tr.nextElementSibling || tr.previousElementSibling;
      for(let c = 0; c < cols; c++){
        const x = G[ri][c];
        if(!once(x)) continue;
        const goesOn = !!G[ri + 1] && G[ri + 1][c] === x;
        if(x.rowSpan > 1) x.rowSpan--;
        if(goesOn && x.parentNode === tr) all[ri + 1].insertBefore(x, _rteRefAt(G, ri + 1, all[ri + 1], c + (x.colSpan || 1)));      // it stands for the rows below too
      }
      tr.remove();
      if(!sect.rows.length) sect.remove();
      if(!table.rows.length){ _rteRemoveTable(area, table); return; }
      focus = (next && next.cells[0]) || table.rows[0].cells[0];
      break;
    }
    case "colDel": {
      G.forEach(row => {
        const x = row[gi];
        if(!once(x)) return;
        if((x.colSpan || 1) > 1) x.colSpan = x.colSpan - 1; else x.remove();
      });
      all.forEach((row, r) => { if(!row.cells.length){ new Set(G[r]).forEach(x => { if(x && x.isConnected && x.rowSpan > 1) x.rowSpan--; }); row.remove(); } });
      if(!table.rows.length){ _rteRemoveTable(area, table); return; }
      focus = _rteGrid(table)[0][Math.max(0, gi - 1)] || table.rows[0].cells[0];
      break;
    }
    case "headToggle": {
      const th = table.tHead;
      if(th && th.rows.length){
        let tb = table.tBodies[0];
        if(!tb){ tb = document.createElement("tbody"); table.appendChild(tb); }
        Array.from(th.rows).reverse().forEach(row => {
          Array.from(row.cells).forEach(c => { const d = document.createElement("td"); _rteMoveCell(c, d); });
          tb.insertBefore(row, tb.firstChild);
        });
        th.remove();
      }else{
        const first = table.rows[0];
        if(!first) return;
        const nh = document.createElement("thead");
        all.slice(0, Math.max(...Array.from(first.cells).map(c => c.rowSpan || 1))).forEach(row => {      // all the rows its merged cells stand for
          Array.from(row.cells).forEach(c => { const d = document.createElement("th"); _rteMoveCell(c, d); });
          nh.appendChild(row);
        });
        table.insertBefore(nh, table.firstChild);
      }
      focus = table.rows[0] && table.rows[0].cells[0];
      break;
    }
    case "tableDel": _rteRemoveTable(area, table); return;
    case "fill": {
      if(arg){ cell.style.backgroundColor = arg; } else { cell.style.backgroundColor = ""; }
      if(!cell.getAttribute("style")) cell.removeAttribute("style");
      focus = cell;
      break;
    }
  }
  if(focus) _rteCaretIn(focus, true);
}
function _rteMoveCell(from, to){
  Array.from(from.attributes).forEach(a => to.setAttribute(a.name, a.value));
  while(from.firstChild) to.appendChild(from.firstChild);
  from.replaceWith(to);
}
function _rteRemoveTable(area, table){
  const p = _rteP();
  table.replaceWith(p);
  _rteCaretIn(p);
}

// Coloured note box around the paragraph(s) holding the caret. Inside a box,
// the same button recolours it or takes it away.
function _rteTop(area, node){
  let n = node && node.nodeType === 3 ? node.parentNode : node;
  if(n === area) return null;
  while(n && n.parentNode && n.parentNode !== area) n = n.parentNode;
  return (n && n.parentNode === area) ? n : null;
}
function _rteBox(area, kind){
  const sel = window.getSelection();
  if(!sel || !sel.rangeCount) return;
  const range = sel.getRangeAt(0);
  let a0 = range.startContainer.nodeType === 3 ? range.startContainer.parentNode : range.startContainer;
  const existing = a0 && a0.closest ? a0.closest("div.rte-callout") : null;
  if(existing && area.contains(existing)){
    if(kind === "none"){ existing.replaceWith(...Array.from(existing.childNodes)); return; }
    existing.className = "rte-callout rte-c-" + kind;
    return;
  }
  if(kind === "none") return;
  let a = _rteTop(area, range.startContainer), b = _rteTop(area, range.endContainer);
  if(!a){
    // Text typed straight into the editor with no paragraph around it.
    const p = _rteP();
    if(range.startContainer === area && area.childNodes[range.startOffset]) area.insertBefore(p, area.childNodes[range.startOffset]);
    else area.appendChild(p);
    a = b = p;
  }
  if(!b || (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_PRECEDING)) b = a;
  const box = document.createElement("div");
  box.className = "rte-callout rte-c-" + kind;
  area.insertBefore(box, a);
  let n = a;
  while(n){
    const next = n.nextSibling;
    if(n.nodeType === 3 && !/\S/.test(n.nodeValue)){ n.remove(); }
    else if(n.nodeType === 3 || (n.nodeType === 1 && /^(SPAN|B|I|U|S|A|BR|SUB|SUP)$/.test(n.tagName))){
      const p = document.createElement("p"); n.replaceWith(p); p.appendChild(n); box.appendChild(p);
    }else box.appendChild(n);
    if(n === b) break;
    n = next;
  }
  if(!box.nextSibling) area.appendChild(_rteP());
  _rteCaretIn(box.lastElementChild || box, true);
}
// Right-to-left is set per paragraph, because a report mixes Arabic notes with
// English equipment names and one direction for the whole field fits neither.
function _rteDir(area){
  const sel = window.getSelection();
  if(!sel || !sel.rangeCount) return;
  const r = sel.getRangeAt(0);
  const blocks = [];
  const pick = node => {
    let n = node && node.nodeType === 3 ? node.parentNode : node;
    while(n && n !== area && !(n.nodeType === 1 && /^(P|DIV|H2|H3|H4|LI|TD|TH|BLOCKQUOTE)$/.test(n.tagName) && !n.classList.contains("rte-callout"))) n = n.parentNode;
    return (n && n !== area) ? n : null;
  };
  const a = pick(r.startContainer), b = pick(r.endContainer);
  if(a) blocks.push(a);
  if(a && b && b !== a){
    if(b.parentNode === a.parentNode){
      let n = a;
      while(n && n !== b){ n = n.nextElementSibling; if(n) blocks.push(n); }
    }else blocks.push(b);
  }
  if(!blocks.length){
    const p = _rteP(); area.appendChild(p); blocks.push(p);
  }
  const toRtl = (blocks[0].getAttribute("dir") || window.getComputedStyle(blocks[0]).direction) !== "rtl";
  blocks.forEach(el => el.setAttribute("dir", toRtl ? "rtl" : "ltr"));
}

// ─── Commands ──────────────────────────────────────────────────────────────
function rteCmd(btn, c){
  const area = _rteAreaFor(btn);
  if(!area) return;
  _rteClosePop();
  if(c === "full"){ rteFull(area.dataset.rtePath); return; }
  _rteFocus(area);
  if(c === "undo"){ _rteUndo(area); _rteToolbarState(area); return; }
  if(c === "redo"){ _rteRedo(area); _rteToolbarState(area); return; }
  _rteSnap(area);
  switch(c){
    case "bold": case "italic": case "underline": case "strikeThrough":
    case "insertUnorderedList": case "insertOrderedList": case "outdent": case "indent":
      _rteExec(c); break;
    case "hr": _rteExec("insertHorizontalRule"); break;
    case "clear": _rteExec("removeFormat"); _rteExec("unlink"); break;
    case "dir": _rteDir(area); break;
    case "rowAbove": case "rowBelow": case "colLeft": case "colRight":
    case "rowDel": case "colDel": case "headToggle": case "tableDel":
      _rteTableOp(area, c); break;
  }
  _rteAfter(area);
}

const RTE_FORE = [["#03308B","Navy"],["#1565C0","Blue"],["#00838F","Teal"],["#2E7D32","Green"],["#B58E2E","Gold"],["#E65100","Orange"],
  ["#C62828","Red"],["#AD1457","Rose"],["#6A1B9A","Purple"],["#5D4037","Brown"],["#455A64","Slate"],["#6B7B8F","Grey"]];
const RTE_HL = [["#FFF59D","Yellow"],["#C8E6C9","Green"],["#BBDEFB","Blue"],["#B2EBF2","Cyan"],["#FFE0B2","Orange"],
  ["#FFCDD2","Red"],["#E1BEE7","Purple"],["#FFECB3","Gold"],["#E0E0E0","Grey"]];
function _rtePopHTML(kind){
  const sw = (list, k) => `<div class="rte-sw">${list.map(([c, n]) =>
    `<button type="button" class="rte-swb" title="${n}" style="background:${c}" onclick="rtePick('${k}','${c}')"></button>`).join("")}</div>`;
  switch(kind){
    case "block": return `<div class="rte-pt">Text style</div>${[["p","Normal text","font-size:14px"],["h2","Heading 1","font-size:19px;font-weight:700;color:#03308B"],
      ["h3","Heading 2","font-size:16px;font-weight:700;color:#03308B"],["h4","Heading 3","font-size:14px;font-weight:700;color:#1B3A6B"],
      ["blockquote","Quote","font-size:14px;font-style:italic;border-inline-start:3px solid #C9A84C;padding-inline-start:8px"]]
      .map(([v, l, s]) => `<button type="button" class="rte-pi" onclick="rtePick('block','${v}')"><span style="${s}">${l}</span></button>`).join("")}`;
    case "fore": return `<div class="rte-pt">Text colour</div>${sw(RTE_FORE, "fore")}<button type="button" class="rte-pi rte-pi-s" onclick="rtePick('fore','')">Automatic (default ink)</button>`;
    case "hilite": return `<div class="rte-pt">Highlight</div>${sw(RTE_HL, "hilite")}<button type="button" class="rte-pi rte-pi-s" onclick="rtePick('hilite','')">No highlight</button>`;
    case "fill": return `<div class="rte-pt">Cell fill</div>${sw(RTE_HL.concat([["#D6E4F0","Steel"],["#03308B","Navy"]]), "fill")}<button type="button" class="rte-pi rte-pi-s" onclick="rtePick('fill','')">No fill</button>`;
    case "align": return `<div class="rte-pt">Alignment</div><div class="rte-row">${[["left","Left"],["center","Centre"],["right","Right"],["justify","Justify"]]
      .map(([v, l]) => `<button type="button" class="rte-b" title="${l}" onclick="rtePick('align','${v}')">${_rteI(v)}</button>`).join("")}</div>`;
    case "box": return `<div class="rte-pt">Coloured box</div>${Object.keys(RTE_BOXES).map(k =>
      `<button type="button" class="rte-pi" onclick="rtePick('box','${k}')"><span class="rte-boxs" style="background:${RTE_BOXES[k].bg};border-color:${RTE_BOXES[k].bar}"></span>${RTE_BOXES[k].lb}</button>`).join("")}
      <button type="button" class="rte-pi rte-pi-s" onclick="rtePick('box','none')">Remove box</button>`;
    case "table": {
      let g = "";
      for(let r = 1; r <= 8; r++) for(let c = 1; c <= 6; c++)
        g += `<button type="button" class="rte-gc" data-r="${r}" data-c="${c}" onmouseover="rteGridHover(this)" onclick="rtePick('table','${r}x${c}')"></button>`;
      return `<div class="rte-pt">Insert table <span id="rteGridLbl">— tap a size</span></div><div class="rte-grid">${g}</div>
        <div class="rte-ph">The first row is the heading row. Rows and columns can be added later.</div>`;
    }
  }
  return "";
}
function rteGridHover(el){
  const r = +el.dataset.r, c = +el.dataset.c;
  const g = el.parentNode;
  Array.from(g.children).forEach(x => x.classList.toggle("on", +x.dataset.r <= r && +x.dataset.c <= c));
  const l = document.getElementById("rteGridLbl");
  if(l) l.textContent = `— ${r} × ${c}`;
}
function _rteClosePop(){
  const p = document.getElementById("rtePop");
  if(p) p.remove();
  _rtePopKind = "";
}
function rtePop(btn, kind){
  const area = _rteAreaFor(btn);
  if(!area) return;
  const open = document.getElementById("rtePop");
  if(open && _rtePopKind === kind && _rtePopArea === area){ _rteClosePop(); return; }
  _rteClosePop();
  // No focus() here: on a phone that would raise the keyboard, scroll the
  // page and close the popover the moment it opened. The caret is restored
  // when a choice is made instead.
  _rtePopArea = area; _rtePopKind = kind; _rtePopAt = Date.now();
  const p = document.createElement("div");
  p.className = "rte-pop no-swipe";
  p.id = "rtePop";
  p.innerHTML = _rtePopHTML(kind);
  p.addEventListener("pointerdown", e => e.preventDefault());
  document.body.appendChild(p);
  const r = btn.getBoundingClientRect();
  const pw = p.offsetWidth, ph = p.offsetHeight;
  const left = Math.max(8, Math.min(r.left, window.innerWidth - pw - 8));
  let top = r.bottom + 6;
  if(top + ph > window.innerHeight - 8) top = Math.max(8, r.top - ph - 6);
  p.style.left = left + "px";
  p.style.top = top + "px";
}
function rtePick(kind, val){
  const area = _rtePopArea;
  _rteClosePop();
  if(!area || !document.documentElement.contains(area)) return;
  _rteFocus(area);
  _rteSnap(area);
  switch(kind){
    case "block": _rteExec("formatBlock", "<" + val + ">"); break;
    case "fore":
      _rteExec("foreColor", val || "#1A1A2E");
      if(val){ window._rteLastFore = val; _rteRepaintSwatch(area, "fore", val); }
      break;
    case "hilite":
      _rteExec("hiliteColor", val || "transparent");
      if(val){ window._rteLastHl = val; _rteRepaintSwatch(area, "hilite", val); }
      break;
    case "align": _rteExec({left:"justifyLeft", center:"justifyCenter", right:"justifyRight", justify:"justifyFull"}[val] || "justifyLeft"); break;
    case "table": { const [r, c] = String(val).split("x").map(Number); _rteInsertTable(area, r, c); break; }
    case "box": _rteBox(area, val); break;
    case "fill": _rteTableOp(area, "fill", val); break;
  }
  _rteAfter(area);
}
function _rteRepaintSwatch(area, c, col){
  document.querySelectorAll(`.rte-b[data-c="${c}"] .rte-a i`).forEach(i => { i.style.background = col; });
}
if(typeof document !== "undefined" && document.addEventListener){
  // A popover belongs to the moment it was opened for: a tap elsewhere, a
  // scroll or Escape closes it.
  document.addEventListener("pointerdown", e => {
    const p = document.getElementById("rtePop");
    if(p && !p.contains(e.target) && !(e.target.closest && e.target.closest(".rte-b[data-c]"))) _rteClosePop();
  }, true);
  document.addEventListener("scroll", e => {
    const p = document.getElementById("rtePop");
    if(!p || Date.now() - _rtePopAt < 600) return;          // the opening tap's own scroll
    if(!(e.target && e.target.nodeType === 1 && p.contains(e.target))) _rteClosePop();
  }, true);
  document.addEventListener("keydown", e => {
    if(e.key !== "Escape") return;
    if(document.getElementById("rtePop")){ _rteClosePop(); return; }
    if(document.getElementById("rteFull")) rteFullClose();
  });
}

// ─── Keyboard, paste, drop ─────────────────────────────────────────────────
function rteKey(e){
  const area = e.currentTarget || e.target;
  if(!area || !area.classList || !area.classList.contains("rte-area")) return;
  const mod = e.ctrlKey || e.metaKey, k = String(e.key || "").toLowerCase();
  if(mod && k === "z" && !e.shiftKey){ e.preventDefault(); _rteUndo(area); return; }
  if(mod && (k === "y" || (k === "z" && e.shiftKey))){ e.preventDefault(); _rteRedo(area); return; }
  if(mod && (k === "b" || k === "i" || k === "u")){ _rteSnap(area); return; }
  if(e.key === "Tab"){
    const cell = _rteCell(area);
    if(cell){
      e.preventDefault();
      const cells = Array.from(cell.closest("table").querySelectorAll("th,td"));
      let i = cells.indexOf(cell) + (e.shiftKey ? -1 : 1);
      if(i >= cells.length){ _rteSnap(area); _rteTableOp(area, "rowBelow"); _rteAfter(area); return; }
      _rteCaretIn(cells[Math.max(0, i)], true);
      return;
    }
    const sel = window.getSelection();
    let n = sel && sel.anchorNode;
    if(n && n.nodeType === 3) n = n.parentNode;
    const li = n && n.closest ? n.closest("li") : null;
    if(li && area.contains(li)){
      e.preventDefault(); _rteSnap(area); _rteExec(e.shiftKey ? "outdent" : "indent"); _rteAfter(area);
    }
    return;
  }
  if(e.key === "Enter" && !e.shiftKey){
    // Enter on an empty last line inside a note box steps out of the box —
    // otherwise there is no way back to ordinary text below it.
    const sel = window.getSelection();
    if(!sel || !sel.rangeCount) return;
    let n = sel.anchorNode;
    if(n && n.nodeType === 3) n = n.parentNode;
    const p = n && n.closest ? n.closest("p,div:not(.rte-callout)") : null;
    const box = p && p.parentNode && p.parentNode.classList && p.parentNode.classList.contains("rte-callout") ? p.parentNode : null;
    if(box && !_rteHasText(p) && p === box.lastElementChild && box.children.length > 1){
      e.preventDefault();
      _rteSnap(area);
      box.parentNode.insertBefore(p, box.nextSibling);
      _rteCaretIn(p);
      _rteAfter(area);
    }
  }
}
function rteBefore(e){
  const area = e.currentTarget || e.target;
  if(!area || !area.classList || !area.classList.contains("rte-area")) return;
  if(e.inputType === "historyUndo"){ e.preventDefault(); _rteUndo(area); }
  else if(e.inputType === "historyRedo"){ e.preventDefault(); _rteRedo(area); }
}
function _rteInsertFromTransfer(area, dt){
  const html = dt.getData("text/html");
  const text = dt.getData("text/plain");
  if(!html && !text){
    if(dt.files && dt.files.length && typeof toast === "function") toast("Pictures belong in the Photos section of the report");
    return;
  }
  _rteSnap(area);
  if(html){
    let clean = rteSanitize(_rteWordLists(html));
    // One copied sentence arrives wrapped in a paragraph; it should join the
    // line it is pasted into, not start a new one.
    const one = /^<(p|div)>([\s\S]*)<\/\1>$/.exec(clean);
    if(one && !/<(p|div|table|ul|ol|h\d|blockquote|hr)\b/i.test(one[2])) clean = one[2];
    if(clean) _rteInsertBlock(area, clean);
    else if(!text && typeof toast === "function") toast("Pictures belong in the Photos section of the report");   // v347: a picture copied from a page did nothing, without a word
  }else if(!/\n/.test(text) && !(typeof _rtIsRow === "function" && _rtIsRow(text))){
    _rteExec("insertText", text);
  }else{
    _rteInsertBlock(area, rteFromPlain(text));
  }
  _rteAfter(area);
}
function rtePaste(e){
  const area = e.currentTarget || e.target;
  const dt = e.clipboardData || window.clipboardData;
  if(!dt || !area || !area.classList || !area.classList.contains("rte-area")) return;
  e.preventDefault();
  _rteInsertFromTransfer(area, dt);
}
function rteDrop(e){
  const area = e.currentTarget || e.target;
  if(!e.dataTransfer || !area || !area.classList || !area.classList.contains("rte-area")) return;
  e.preventDefault();
  _rteFocus(area);
  _rteInsertFromTransfer(area, e.dataTransfer);
}

// Import from the editor's own toolbar. The established route is used — Word
// straight in, a spreadsheet through the sheet picker — and the field being a
// rich one is what makes the import arrive formatted.
async function rteImport(input){
  const wrap = input && input.closest ? input.closest(".rte, .rte-full") : null;
  const path = wrap ? wrap.dataset.rteWrap : "";
  if(!path || typeof xlImportOpen !== "function"){ try{ input.value = ""; }catch(e){} return; }
  window._rteFields[path] = 1;
  const area = wrap.querySelector(".rte-area");
  if(area && area._rteT){ clearTimeout(area._rteT); area._rteT = 0; _rteSettle(area); }
  if(area) _rteSnap(area);                  // so Undo can step back over the import
  await xlImportOpen(input, path);
  rteAfterImport(path);
}

// ─── Full screen ───────────────────────────────────────────────────────────
// The page a long document deserves: the whole screen, a paper-white sheet,
// the toolbar pinned on top. It lives on <body>, outside the app's content,
// so a data refresh repainting the report underneath can never touch it.
function _rteVVFit(){
  const ov = document.getElementById("rteFull");
  const vv = window.visualViewport;
  if(!ov || !vv) return;
  ov.style.height = vv.height + "px";
  ov.style.top = vv.offsetTop + "px";
}
function rteFull(path){
  rteFullClose();
  _rteSprite();
  const inline = document.querySelector(`#content .rte-area[data-rte-path="${String(path).replace(/"/g, "")}"]`);
  if(inline && inline._rteT){ clearTimeout(inline._rteT); inline._rteT = 0; _rteSettle(inline); }
  const f = (typeof _resolveField === "function") ? _resolveField(path) : null;
  const val = f ? (f.obj[f.key] || "") : "";
  const label = (inline && inline.getAttribute("aria-label")) || "Description";
  const ph = (inline && inline.getAttribute("data-ph")) || "Write here…";
  const dirty = inline && inline.dataset.rteDirty === "1";
  window._rteFields[path] = 1;
  const ov = document.createElement("div");
  ov.className = "rte-full no-swipe";
  ov.id = "rteFull";
  ov.setAttribute("role", "dialog");
  ov.setAttribute("aria-modal", "true");
  ov.setAttribute("aria-label", label);
  ov.dataset.rteWrap = path;
  ov.innerHTML = `<div class="rte-full-hd">
      <div class="rte-full-t"><b>${escapeHtml(label)}</b><span id="rteFullWc">${_rteWords(val)}</span></div>
      <button type="button" class="rte-done" onclick="rteFullClose()">✓ Done</button>
    </div>
    ${_rteTB(true)}${_rteTT()}
    <div class="rte-full-body"><div class="rte-page">
      <div class="rte-area${rteHasContent(val) ? "" : " rte-empty"}" contenteditable="true" role="textbox" aria-multiline="true"
        aria-label="${escapeHtml(label)}" data-rte-path="${escapeHtml(path)}" data-rte-full="1" data-ph="${escapeHtml(ph)}"
        ${dirty ? 'data-rte-dirty="1"' : ""} spellcheck="true"
        oninput="rteInput(this,event)" onfocus="rteFocusIn(this)" onblur="rteBlur(this)" onkeydown="rteKey(event)"
        onpaste="rtePaste(event)" ondrop="rteDrop(event)" onbeforeinput="rteBefore(event)">${rteEditorHTML(val)}</div>
    </div></div>`;
  document.body.appendChild(ov);
  document.documentElement.classList.add("rte-lock");
  if(window.visualViewport){
    window.visualViewport.addEventListener("resize", _rteVVFit);
    window.visualViewport.addEventListener("scroll", _rteVVFit);
    _rteVVFit();
  }
  const area = ov.querySelector(".rte-area");
  area._rteLast = val;
  // Focus now, inside the tap that opened it: a phone only raises the
  // keyboard for a focus that happens within the user's own gesture.
  try{ area.focus({preventScroll:true}); }catch(e){ try{ area.focus(); }catch(_){} }
  _rteCaretEnd(area);
}
function rteFullClose(){
  const ov = document.getElementById("rteFull");
  if(!ov) return;
  _rteClosePop();
  const area = ov.querySelector(".rte-area");
  if(area && area._rteT){ clearTimeout(area._rteT); area._rteT = 0; _rteSettle(area); }
  const path = ov.dataset.rteWrap;
  ov.remove();
  document.documentElement.classList.remove("rte-lock");
  if(window.visualViewport){
    window.visualViewport.removeEventListener("resize", _rteVVFit);
    window.visualViewport.removeEventListener("scroll", _rteVVFit);
  }
  // Bring the inline copy up to date in place — no repaint, no lost scroll.
  const inline = document.querySelector(`#content .rte-area[data-rte-path="${String(path).replace(/"/g, "")}"]`);
  if(inline){
    const f = (typeof _resolveField === "function") ? _resolveField(path) : null;
    const v = f ? (f.obj[f.key] || "") : "";
    inline.innerHTML = rteEditorHTML(v);
    inline.dataset.rteH = _rteHash(v);
    inline._rteLast = v;
    inline.classList.toggle("rte-empty", !rteHasContent(v));
    _rteCount(inline);
  }
}

// ─── Surviving a repaint ───────────────────────────────────────────────────
// renderTab() rebuilds the whole tab whenever data arrives. A rebuilt editor
// loses the caret, the selection and — on a phone — the keyboard. So the
// field being written in is carried across: the old element is put back in
// place of its freshly built twin, provided the field's value is still the
// one this element wrote. If anything else changed the value (an import, an
// undo, a report being opened) the fresh element is kept.
function rteKeepSnap(area){
  const sel = window.getSelection();
  let s = null;
  if(sel && sel.rangeCount){
    const r = sel.getRangeAt(0);
    if(area.contains(r.startContainer)) s = {sc:r.startContainer, so:r.startOffset, ec:r.endContainer, eo:r.endOffset};
  }
  return {el:area, path:area.dataset.rtePath, sel:s, top:area.scrollTop};
}
function rteKeepRestore(k){
  if(!k || !k.el || !k.path) return false;
  const c = document.getElementById("content");
  const fresh = c && c.querySelector(`.rte-area[data-rte-path="${String(k.path).replace(/"/g, "")}"]`);
  if(!fresh || fresh === k.el) return false;
  const f = (typeof _resolveField === "function") ? _resolveField(k.path) : null;
  const v = f ? (f.obj[f.key] || "") : "";
  const same = (k.el._rteLast !== undefined) ? (v === k.el._rteLast) : (k.el.dataset.rteH === _rteHash(v));
  if(!same) return false;
  fresh.replaceWith(k.el);
  try{ k.el.focus({preventScroll:true}); }catch(e){ try{ k.el.focus(); }catch(_){} }
  if(k.sel){
    try{
      const r = document.createRange();
      r.setStart(k.sel.sc, k.sel.so); r.setEnd(k.sel.ec, k.sel.eo);
      const s = window.getSelection(); s.removeAllRanges(); s.addRange(r);
    }catch(e){}
  }
  k.el.scrollTop = k.top;
  const sh = _rteShellOf(k.el);
  if(sh) sh.classList.add("rte-focus");
  _rteToolbarState(k.el);
  return true;
}

Object.assign(window, {
  RTE_OPEN, RTE_BOXES, rteIsRich, rteWrap, rteText, rteHasContent, rteSanitize, rteEditorHTML,
  rteFromPlain, rteTableFromRows, rteIsRichTarget, rteMergeImport, rteAfterImport, rteDocHTML,
  rteDocxHtml, rteDocxFile, rteField, rteInput, rteFocusIn, rteBlur, rteTbDown, rteCmd, rtePop,
  rtePick, rteGridHover, rteKey, rteBefore, rtePaste, rteDrop, rteImport, rteFull, rteFullClose,
  rteKeepSnap, rteKeepRestore, _rteWordLists,
});
