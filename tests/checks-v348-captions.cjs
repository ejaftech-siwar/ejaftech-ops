/* ══════════════════════════════════════════════════════════════════════════
   GIRÊK v348 · A COMMENT UNDER EVERY PHOTO
   audit-package.js runs this file, after tests/checks-v347.cjs.
   Each check here fails on v347 and passes on v348.
   ══════════════════════════════════════════════════════════════════════════ */
"use strict";
module.exports = async function({vm, ctx, read, exists, check, head}){
const T = async (title, code) => { let r; try{ r = await vm.runInContext(`(function(){ ${code} })()`, ctx); }catch(e){ r = "ERR " + e.message; } check(r === true, title + " (v348)", title + " — not so", r === true ? "" : String(typeof r === "string" ? r : JSON.stringify(r)).slice(0, 400)); };
const W = (title, ok, why) => check(!!ok, title + " (v348)", title + " — not so", ok ? "" : String(why || "").slice(0, 400));
const src = f => exists(f) ? read(f).replace(/\r\n/g, "\n") : "";
const AR = "\u0627\u0644\u0643\u0648\u0627\u0628\u0644 \u063A\u064A\u0631 \u0645\u0631\u0642\u0651\u0645\u0629 \u0639\u0644\u0649 \u0627\u0644\u0645\u0628\u062F\u0651\u0644 SW-02.";
const V = `const AR = ${JSON.stringify(AR)}, P = (c, x) => ({data:"data:image/jpeg;base64,AAAA", sizeKB:1, caption:c, ...(x || {})});`;

head("v348 · A COMMENT UNDER EVERY PHOTO: WRITING IT");
await T("every report form has a box under each photo, with Mark and Remove", `${V}
  const F = [["_pmRptPhotos", "pmRptDelPhoto"], ["_incManPhotos", "incManDelPhoto"], ["_fmPhotos", "fmDelPhoto"], ["_srPhotos", "srDelPhoto"], ["_prPhotos", "prDelPhoto"], ["_prjPhotos", "prjDelPhoto"], ["_pprPhotos", "pprDelPhoto"]], bad = [], keep = {};
  F.forEach(([a, d]) => { keep[a] = window[a]; window[a] = [P("one"), P(""), "data:image/jpeg;base64,BBBB"]; const h = photoStripHTML(a, d);
    if((h.match(/<textarea/g) || []).length !== 3 || !h.includes(">one</textarea>") || (h.match(/annoOpen\\(/g) || []).length !== 3 || (h.match(new RegExp(d + "\\\\(", "g")) || []).length !== 3) bad.push(a); window[a] = keep[a]; });
  return bad.length === 0 || bad.join();`);
W("no form draws its photos by a strip of its own any more", (src("12-exports.js").match(/photoStripHTML\("/g) || []).length === 8 && !/_pmRptPhotos\.map\(|_fmPhotos\.map\(|_incManPhotos\.map\(/.test(src("12-exports.js")));
await T("typing stores the comment on its photo without drawing the form again, a photo of the first versions included", `${V}
  const k = window._srPhotos, r = globalThis.render; let n = 0; try{ render = () => { n++; };
    window._srPhotos = [P("a"), "data:image/jpeg;base64,BBBB"]; phCapSet("_srPhotos", 0, AR + "\\nline two", null); phCapSet("_srPhotos", 1, "x", null); phCapSet("_srPhotos", 7, "nobody", null);
    return n === 0 && window._srPhotos[0].caption === AR + "\\nline two" && window._srPhotos[1].caption === "x" && window._srPhotos[1].data === "data:image/jpeg;base64,BBBB" && window._srPhotos.length === 2 || JSON.stringify([n, window._srPhotos]);
  } finally { window._srPhotos = k; render = r; }`);
await T("each box is told apart from the next, so a redraw gives the caret back to the right one", `${V}
  const s = [...photoCardsHTML([P(""), P(""), P("")], {ref:"_srPhotos"}).matchAll(/oninput="([^"]+)"/g)].map(m => m[1]); return s.length === 3 && new Set(s).size === 3 || s.join(" | ");`);
await T("a comment that looks like code is text, on the form and on paper", `${V}
  const e = '</textarea><img src=x onerror=alert(1)>', h = photoCardsHTML([P(e)], {ref:"_srPhotos"}) + rptPhotosHTML([P(e)], ""); return !/<img src=x/.test(h) && (h.match(/&lt;img src=x/g) || []).length === 2;`);
await T("Daily Log and Incident: a comment typed on an edit form does not touch the saved entry before Save", `${V}
  const k = {d:state.daily, i:state.incidents, f:dailyForm, id:dailyEditId, inc:window.incForm, ie:window.incEditId, r:render, s:window.scrollTo}; try{ render = () => {}; window.scrollTo = () => {};
    state.incidents = [{id:"cI", title:"t", project:"p", date:"2026-12-20", photos:[P("was")]}]; editIncident("cI"); incForm.photos[0].caption = "new";
    state.daily = [{id:"cD", employee:"A", project:"p", date:"2026-12-20", resolutionImages:[P("was")]}]; editDaily("cD"); dailyForm.resolutionImages[0].caption = "new";
    return state.incidents[0].photos[0].caption === "was" && state.daily[0].resolutionImages[0].caption === "was" || JSON.stringify([state.incidents[0].photos[0].caption, state.daily[0].resolutionImages[0].caption]);
  } finally { state.daily = k.d; state.incidents = k.i; dailyForm = k.f; dailyEditId = k.id; window.incForm = k.inc; window.incEditId = k.ie; render = k.r; window.scrollTo = k.s; }`);
W("the Daily Log entry, the incident form, the multi-system report, a QHSE record and a drawing's device use the same box",
  [["03-dashboard-logs.js", 'ref:"dailyForm.resolutionImages"'], ["05-assets.js", 'ref:"incForm.photos"'], ["22-pmx.js", 'ref:"_pmxPhotos"'], ["48-qhse.js", "qhPhotoCap("], ["28-dwg-editor.js", "dwMarkPhotoCap("]].every(([f, x]) => { const s = src(f); return s.includes("photoCardsHTML(") && s.includes(x); }));
await T("a comment on a device's photo goes to that photo, found by its own file", `${V}
  return (async () => { const k = {m:state.drawingMarks, s:fbSave}; try{ let out = null; fbSave = async (c, r) => { out = [c, r]; return "synced"; };
    state.drawingMarks = [{id:"cd_a", did:"cd", iid:"a", st:"done", ph:[{fid:"f1", parts:1}, {fid:"f2", parts:1}]}];
    const a = await dwSetMarkPhotoCap("cd", "a", "f2", AR), b = await dwSetMarkPhotoCap("cd", "a", "gone", "x");
    return a === true && b === false && out[0] === "drawingMarks" && out[1].ph[1].caption === AR && !out[1].ph[0].caption || JSON.stringify([a, b, out]);
  } finally { state.drawingMarks = k.m; fbSave = k.s; } })();`);

head("v348 · A COMMENT UNDER EVERY PHOTO: KEEPING IT");
await T("a saved report keeps a long comment whole", `${V}
  return (async () => { const k = globalThis._srShrink; try{ _srShrink = async () => "data:image/jpeg;base64,CCCC"; const long = (AR + "\\n").repeat(25).trim(), r = await _srPackPhotos([P(long), P("", {sys:"s1"})], 500000);
    return r.photos.length === 2 && r.photos[0].caption === long && !r.photos[1].caption && r.photos[1].sys === "s1" || r.photos.map(p => (p.caption || "").length).join(); } finally { _srShrink = k; } })();`);
await T("an old caption or note of a photo is read as its comment", `${V} return phCap({data:"x", note:"n"}) === "n" && phCap({data:"x", cap:"c"}) === "c" && phCap({data:"x", cap:{t:1}}) === "" && phCap("data:image/jpeg;base64,AA") === "" && phCap(P(" a  \\n\\n\\n\\nb ")) === "a\\n\\nb";`);

head("v348 · A COMMENT UNDER EVERY PHOTO: PRINTING IT");
W("every report prints its photos through one function", (src("44-exports-gen.js").match(/_rptPhotoGrid\(/g) || []).length >= 11 && /return rptPhotosHTML\(photos/.test(src("44-exports-gen.js")) && /rptPhotosHTML\(list, head\)/.test(src("22-pmx.js")) && /rptPhotosHTML\(/.test(src("48-qhse.js")) && !/object-fit:cover;border:1px solid #ccc;border-radius:6px"><div/.test(src("44-exports-gen.js")));
await T("the number and the comment stand under the picture, in one block that no page break cuts", `${V}
  const h = rptPhotosHTML([P(AR), P("")], "<h3>H</h3>"), css = buildReportHTML("R", "T", "", "", "");
  return /<div class="phk"><h3>H<\\/h3><div class="phr"><div class="phx"><div class="phm"><img[^>]*><\\/div><div class="pht" dir="rtl"><b>Photo 1<\\/b><div class="phtx"><p dir="rtl">/.test(h) && h.includes('<div class="pht" dir="ltr"><b>Photo 2</b></div>')
    && /\\.phk,\\.phr\\{page-break-inside:avoid;break-inside:avoid\\}/.test(css) && /\\.phm img\\{[^}]*object-fit:contain/.test(css) || h;`);
await T("each line of a comment has its own direction: English under Arabic reads from the left", `${V}
  const d = [...rptPhotosHTML([P(AR + "\\nReplaced, same address.\\n\\n\\u06A9\\u0627\\u0628\\u06CC\\u0646\\u06D5 12")], "").matchAll(/<p dir="(\\w+)">/g)].map(m => m[1]).join(); return d === "rtl,ltr,rtl,rtl" || d;`);
await T("long comments put two photos in a row, short ones and none keep three", `${V}
  const n = L => /phg(\\d)/.exec(rptPhotosHTML(L, ""))[1]; return n([P(""), P(""), P("")]) === "3" && n([P(AR), P("short")]) === "3" && n([P((AR + " ").repeat(6)), P("")]) === "2";`);
await T("photos with no comment still print as Photo 1, Photo 2, and none prints nothing", `${V}
  const h = rptPhotosHTML([{data:"data:image/jpeg;base64,AA"}, "data:image/jpeg;base64,BB"], ""); return h.includes("<b>Photo 1</b></div>") && h.includes("<b>Photo 2</b></div>") && !/undefined|null|phtx/.test(h) && rptPhotosHTML([], "<h3>H</h3>") === "" || h;`);
await T("a site plan prints its name, its page and the whole comment", `${V}
  const h = _rptPlanSheets([{data:"data:image/jpeg;base64,AA", name:"G.pdf", page:2, caption:AR + "\\nsecond"}], "Site Plans"); return h.includes("G.pdf \\u2014 page 2") && h.includes("SW-02.</p>") && h.includes('<p dir="ltr">second</p>') || h;`);
{ const e = src("02-report-engine.js");
  W("Excel gives each comment a row of its own beside the photo's number, and Word keeps a photo and its comment in one row of a table",
    /add\("photo",\[n\.getAttribute\("data-n"\)/.test(e) && /<tr style="page-break-inside:avoid">/.test(e) && /querySelectorAll\("\.phg"\)/.test(e));
  W("the ISO pack: Word prints the comment under each photo in a row that is not cut, Excel lists them on a sheet", /<w:cantSplit\/><\/w:trPr>\$\{one\(its\[i\]\)\}/.test(src("49-qhse-pack.js")) && /add\("Photo comments"/.test(src("49-qhse-pack.js"))); }
await T("the full-screen viewer and the site photo gallery pass the comment on", `return /\\.phv-cap/.test(${JSON.stringify(src("61-plus.js"))}) && /caption:phCap\\(r\\.img\\)/.test(${JSON.stringify(src("67-home.js"))});`);
};
