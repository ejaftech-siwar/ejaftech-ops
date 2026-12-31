// Girêk — ELV Drawings (v372) · "My character": every choice of the figure
// ═══════════════════════════════════════════════════════════════════════════
//  The window of 116 with the choices of 120: hair, beard, face, body and
//  clothes, each on a page of its own, some faces to start from, every measure
//  of the face, and a private code that carries a look from one phone to
//  another. The code holds no name and no picture. Nothing of all this is
//  written in the drawing or sent anywhere: it stays on this phone.
//  When the file of the figure does not come, the figure of shapes of 115 stands in.
// ═══════════════════════════════════════════════════════════════════════════

// ── The figure is made as soon as its file is here ──────────────────────────
const _mpMake0 = mwMake; mwMake = window.mwMake = function(S){
  const Q = S.mw; if(fgHas(meCfg(Q.c))){ Q.wt = 0; Q.wn = false; return _mpMake0(S); } const n = Q.wt = (Q.wt || 0) + 1, c = Q.c;
  if(!Q.no) fgWant(meCfg(c)).then(() => { if(_dw3 !== S || S.mw !== Q || Q.wt !== n) return; const me = _mpMake0(S); if(!me) return; Q.wn = false; Q.still = performance.now(); mpNote(""); mwShow(S); if(S.walk){ _dw3Apply(); _dwWkGo(S); } }).catch(e => { console.warn("figure", e); if(_dw3 !== S || S.mw !== Q || Q.wt !== n) return; Q.no = true; setTimeout(() => { Q.no = false; }, 20000); if(Q.me) Q.me.g.visible = true; mwShow(S); const t = typeof DecompressionStream === "undefined" ? "This browser cannot show the lifelike figure. A simpler one stands in." : "The lifelike figure needs the internet once. A simpler one stands in."; mpNote(t); toast(t); });
  mpNote("Getting the figure…"); if(Q.me && Q.me.fg && Q.me.lite === !!S.lite) return Q.me; Q.wn = true; const me = _mpMake0(S); if(me && !Q.no){ me.g.visible = false; setTimeout(() => { if(Q.me === me && !me.fg){ me.g.visible = true; if(_dw3 === S && S.walk){ mwShow(S); _dwWkGo(S); } } }, 9000); } return me;      // the simple figure is not shown for the moments until the other one is here: it looks like somebody else
};
function mpNote(t){ const e = document.getElementById("mwNt"); if(e){ e.textContent = t; e.hidden = !t; } }

// ── A look as a private code ────────────────────────────────────────────────
const MP_CD = "GK1.";
function mpCode(c){      // what differs from the first look; the name stays out
  const q = meCfg(c), o = {}; Object.keys(ME_DEF).forEach(k => { if(k !== "nm" && k !== "ph" && k !== "pt" && JSON.stringify(q[k]) !== JSON.stringify(ME_DEF[k])) o[k] = q[k]; }); return MP_CD + btoa(JSON.stringify(o)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
function mpRead(t){      // a look, or null when the text is no code
  t = String(t || "").replace(/\s+/g, ""); const i = t.indexOf(MP_CD); if(i < 0 || t.length > 9000) return null; try{ const o = JSON.parse(atob(t.slice(i + MP_CD.length).replace(/-/g, "+").replace(/_/g, "/"))); if(!o || typeof o !== "object" || Array.isArray(o)) return null; delete o.nm; delete o.ph; delete o.pt; return meCfg(o); }catch(e){ return null; }
}

// ── The face ────────────────────────────────────────────────────────────────
// Shape, its name, what the two ends mean
const MP_FACE = [
  ["Head", [["head-scale-horiz", "Width of the head"], ["head-scale-vert", "Height of the head"], ["head-fat", "Fullness"], ["head-age", "Age"], ["head-oval", "Oval"], ["head-round", "Round"], ["head-square", "Square"], ["head-triangular", "Wide jaw"], ["head-invertedtriangular", "Narrow jaw"], ["forehead-scale-vert", "Height of the forehead"], ["forehead-temple", "Temples"]]],
  ["Brows and eyes", [["eyebrows-trans", "Brows forward"], ["eyebrows-trans:down|up", "Height of the brows"], ["eyebrows-angle", "Slope of the brows"], ["eye-scale", "Size of the eyes"], ["eye-trans", "Distance of the eyes"], ["eye-height2", "Open or narrow"], ["eye-corner1", "Inner corners"], ["eye-corner2", "Outer corners"], ["eye-bag", "Below the eyes"], ["eye-eyefold", "Upper lids"]]],
  ["Nose", [["nose-scale-vert", "Length"], ["nose-scale-horiz", "Width"], ["nose-scale-depth", "How far it stands out"], ["nose-hump", "Bridge"], ["nose-curve", "Curve"], ["nose-point", "Tip"], ["nose-point-width", "Width of the tip"], ["nose-nostrils-width", "Nostrils"], ["nose-trans:backward|forward", "Whole nose forward"]]],
  ["Mouth", [["mouth-scale-horiz", "Width"], ["mouth-trans:down|up", "Height"], ["mouth-upperlip-volume", "Upper lip"], ["mouth-lowerlip-volume", "Lower lip"], ["mouth-angles", "Corners"], ["mouth-laugh-lines", "Laugh lines"]]],
  ["Cheeks, jaw, ears", [["cheek-volume", "Cheeks"], ["cheek-bones", "Cheekbones"], ["chin-width", "Width of the chin"], ["chin-height", "Height of the chin"], ["chin-prominent", "Chin forward"], ["chin-bones", "Jaw"], ["chin-jaw-drop", "Depth of the jaw"], ["chin-cleft", "Dimple in the chin"], ["ear-scale", "Size of the ears"], ["ear-wing", "Ears stand out"], ["neck-scale-horiz", "Width of the neck"], ["neck-double", "Below the chin"]]]
];
// Faces to start from; every measure can be moved afterwards. Made up, nobody's
const MP_READY = [
  ["Even", {}],
  ["Long", {"head-scale-vert":0.45, "head-oval":0.4, "nose-scale-vert":0.3, "chin-height":0.3, "cheek-volume":-0.3}],
  ["Broad", {"head-scale-horiz":0.4, "head-square":0.45, "chin-width":0.4, "chin-bones":0.3, "nose-scale-horiz":0.25, "neck-scale-horiz":0.35}],
  ["Round", {"head-round":0.5, "head-fat":0.4, "cheek-volume":0.4, "nose-point-width":0.25, "chin-height":-0.25, "mouth-lowerlip-volume":0.2}],
  ["Lean", {"head-fat":-0.55, "cheek-volume":-0.5, "cheek-bones":0.4, "head-invertedtriangular":0.35, "chin-prominent":0.2}],
  ["Sharp", {"head-diamond":0.4, "nose-hump":0.45, "nose-scale-depth":0.25, "cheek-bones":0.35, "eyebrows-angle":0.3, "chin-prominent":0.25}],
  ["Soft", {"head-oval":0.35, "eye-scale":0.3, "nose-scale-depth":-0.25, "nose-curve":-0.2, "mouth-upperlip-volume":0.35, "mouth-lowerlip-volume":0.35, "chin-width":-0.2}],
  ["Older", {"head-age":0.8, "eye-bag":0.6, "mouth-laugh-lines":0.6, "neck-double":0.3, "cheek-volume":-0.2}],
  ["Strong nose", {"nose-scale-vert":0.35, "nose-scale-depth":0.4, "nose-hump":0.3, "nose-point-width":0.15}],
  ["Wide eyes", {"eye-scale":0.4, "eye-trans":0.25, "eye-height2":0.35, "nose-scale-horiz":0.2, "mouth-scale-horiz":0.25}]
];
const _mpName = k => { const s = k.replace(/-trans/, " place").replace(/-scale/, "").replace(/:(.*)\|(.*)/, ", $1 to $2").replace(/-/g, " ").replace(/(\D)(\d)/g, "$1 $2").replace(/horiz/, "width").replace(/vert/, "height"); return s.charAt(0).toUpperCase() + s.slice(1); };

// ── The pages ───────────────────────────────────────────────────────────────
const MP_TAB = [["ph", "My photos"], ["hair", "Hair"], ["beard", "Beard"], ["face", "Face"], ["eyes", "Eyes, glasses"], ["body", "Body"], ["cloth", "Clothes"], ["code", "Private code"]];
_mwForm = window._mwForm = function(Q){
  const c = Q.c, tab = MP_TAB.some(t => t[0] === Q.tab) ? Q.tab : (Q.tab = "ph"), row = (t, h) => `<div class="mw-r"><b>${t}</b>${h}</div>`, pick = k => `<div class="mw-k">${ME_KIND[k].map(([id, n]) => `<button type="button" class="${c[k] === id ? "on" : ""}" aria-pressed="${c[k] === id}" onclick="mwPut('${k}','${id}')">${n}</button>`).join("")}</div>`;
  const sw = (k, s, t) => `<div class="mw-sw" role="group" aria-label="${t}">${ME_COL[s].map(([id, h]) => `<button type="button" class="${c[k] === id ? "on" : ""}" style="background:${h}" aria-label="${t}: ${id}" aria-pressed="${c[k] === id}" onclick="mwPut('${k}','${id}')"></button>`).join("")}</div>`, chk = (k, on, t) => `<label class="mw-ck"><input type="checkbox" ${on ? "checked" : ""} onchange="mwPut('${k}',this.checked)"><span>${t}</span></label>`;
  const sl = (k, t, v, a, b) => `<div class="mw-sl"><span>${t}</span><input type="range" min="${a * 100}" max="${b * 100}" step="5" value="${Math.round(v * 100)}" aria-label="${t}" oninput="this.nextElementSibling.textContent=this.value" onchange="mwPut('${k}',this.value/100)"><i>${Math.round(v * 100)}</i></div>`, fs = ([k, t]) => sl("face." + k, t, c.face[k] || 0, -1, 1), num = (k, t) => sl(k, t, c[k], ME_NUM[k][0], ME_NUM[k][1]);
  let h = ""; if(tab === "ph") h = fpForm(Q); else if(tab === "hair") h = row("Hair", pick("hair")) + (c.hair === "none" ? "" : row("Colour of hair, beard and brows", sw("hairC", "hair", "Hair colour")) + (/^(long|pony|bun|buzz)$/.test(c.hair) ? "" : row("Sides", pick("fade"))) + row("Measure", (c.hair === "buzz" ? "" : num("hv", "Volume")) + num("rc", "Hairline, lower to higher"))) + row("On the head", pick("hat") + (c.hat === "none" ? "" : sw("hatC", "hat", "Colour of the hat")));
  else if(tab === "beard") h = row("Beard", pick("beard")) + (c.beard === "none" ? "" : row("Measure", num("bv", "Length and thickness")) + row("Colour of hair, beard and brows", sw("hairC", "hair", "Hair colour")));
  else if(tab === "eyes") h = row("Eyebrows", `<div class="mw-k">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(i => `<button type="button" class="${c.brow === i ? "on" : ""}" aria-label="Eyebrows ${i}" aria-pressed="${c.brow === i}" onclick="mwPut('brow',${i})">${i}</button>`).join("")}</div>` + num("bt", "Lighter to thicker")) + row("Colour of the eyes", sw("eye", "eye", "Eyes")) + row("Glasses", pick("gl")) + (c.gl === "none" ? "" : row("Frame", pick("glS")) + row("Colour of the frame", pick("glF")) + (c.gl === "tint" ? row("Tint", sw("glC", "lens", "Tint of the glasses")) : ""));
  else if(tab === "face"){ const F = _fg.F, all = F ? new Set(F.h.face.map(f => f[0])) : null, kn = new Set(); h = c.ph && _fg.ph ? row("The face from your photos", `<p class="mw-p">Every measure below is added to it.</p><button type="button" class="btn btn-sm btn-secondary" onclick="mpFace(0)">Back to the photos</button>`) : row("Start from", `<div class="mw-k">${MP_READY.map(([n, f], i) => `<button type="button" class="${JSON.stringify(_meFaceCfg(f)) === JSON.stringify(c.face) ? "on" : ""}" onclick="mpFace(${i})">${n}</button>`).join("")}</div>`) + row("Skin", sw("skin", "skin", "Skin")) + row("Expression", num("sm", "Smile")) + MP_FACE.map(([t, L]) => { const l = L.filter(e => !all || all.has(e[0])); l.forEach(e => kn.add(e[0])); return `<details class="mw-d"${Q.op && Q.op[t] ? " open" : ""} ontoggle="mpOpen('${t}',this.open)"><summary>${t}</summary>${l.map(fs).join("")}</details>`; }).join(""); if(F){ const r = F.h.face.filter(f => !kn.has(f[0])); h += `<details class="mw-d"${Q.op && Q.op.All ? " open" : ""} ontoggle="mpOpen('All',this.open)"><summary>Finer measures (${r.length})</summary>${Q.op && Q.op.All ? r.map(f => fs([f[0], _mpName(f[0])])).join("") : ""}</details>`; } }
  else if(tab === "body") h = row("Height", `<div class="mw-h"><input type="range" min="150" max="200" step="1" value="${Math.round(c.h * 100)}" aria-label="Height" oninput="this.nextElementSibling.textContent=(this.value/100).toFixed(2)+' m'" onchange="mwPut('h',this.value/100)"><span>${c.h.toFixed(2)} m</span></div>`) + row("Build", num("bw", "Slim to heavy") + num("bm", "Muscles") + num("bb", "Belly")) + row("Skin", sw("skin", "skin", "Skin"));
  else if(tab === "cloth") h = [["vest", "Vest or jacket", "vestC", "vest"], ["top", "Shirt", "topC", "top"], ["pants", "Trousers", "pantsC", "pants"], ["shoe", "Shoes", "shoeC", "shoe"], ["hat", "On the head", "hatC", "hat"]].map(([k, t, ck, s]) => row(t, pick(k) + (c[k] === "none" ? "" : sw(ck, s, t + " colour")))).join("") + row("Name", `<input type="text" maxlength="40" dir="auto" value="${escapeHtml(c.nm)}" aria-label="Name" onchange="mwPut('nm',this.value)">`) + `<div class="mw-r">${chk("logo", c.logo, "EJAF logo on the clothes")}${chk("bdg", c.bdg, "Name on the chest")}${chk("tag", Q.tag, "Name over the head")}</div>`;
  else h = row("Copy this look", `<p class="mw-p">The code carries the look to another phone. It holds no name, no picture and no face made from photos. Whoever has it can make the same figure, so give it only to people you trust.</p><button type="button" class="btn btn-sm btn-secondary" onclick="mpCopy()">Copy my code</button>`) + row("Use a code", `<textarea id="mpCd" class="mw-ta" rows="3" dir="ltr" spellcheck="false" autocomplete="off" aria-label="Private code" placeholder="GK1.…"></textarea><button type="button" class="btn btn-sm btn-primary" onclick="mpUse()">Use this code</button>`);
  return `<div class="mw-tb" role="tablist">${MP_TAB.map(([k, t]) => `<button type="button" role="tab" class="${k === tab ? "on" : ""}" aria-selected="${k === tab}" onclick="mpTab('${k}')">${t}</button>`).join("")}</div>${h}`;
};
// Draws the page again; the buttons at its end, the place it was rolled to and the row of pages stay
function _mpAgain(Q, top){ const b = document.getElementById("mwBd"); if(!b) return; const t = b.scrollTop, tb = b.querySelector(".mw-tb"), x = tb ? tb.scrollLeft : 0, end = b.querySelector(".dwx-btns"); b.innerHTML = _mwForm(Q); if(end) b.appendChild(end); b.scrollTop = top ? 0 : t; const n = b.querySelector(".mw-tb"); if(n){ n.scrollLeft = x; const on = n.querySelector(".on"); if(top && on && on.scrollIntoView) on.scrollIntoView({block:"nearest", inline:"center"}); } }
window.mpTab = function(k){ const S = _dw3, Q = S && S.mw; if(!Q) return; Q.tab = k; _mpAgain(Q, 1); mwNear(k === "body" || k === "cloth" || k === "code" ? "all" : "face"); };
window.mpOpen = function(t, on){ const S = _dw3, Q = S && S.mw; if(!Q) return; const o = Q.op || (Q.op = {}); if(!!o[t] === !!on) return; o[t] = !!on; if(t === "All" && on) _mpAgain(Q); };
function _mpSet(S, c){ const Q = S.mw; Q.c = c; mwSave(Q); mwMake(S); Q.still = performance.now(); _mpAgain(Q); mwShow(S); _dwWkGo(S); }
window.mpFace = function(i){ const S = _dw3, Q = S && S.mw; if(Q && Q.me && MP_READY[i]) _mpSet(S, meCfg(Object.assign({}, Q.c, {face:MP_READY[i][1]}))); };
window.mpCopy = async function(){ const S = _dw3, Q = S && S.mw; if(!Q) return; const t = mpCode(Q.c); try{ await navigator.clipboard.writeText(t); toast("Code copied"); }catch(e){ const a = document.getElementById("mpCd"); if(a){ a.value = t; a.focus(); a.select(); } toast("Copy the code from the box"); } };
window.mpUse = function(){ const S = _dw3, Q = S && S.mw, a = document.getElementById("mpCd"); if(!Q || !Q.me || !a) return; const c = mpRead(a.value); if(!c) return toast("This is not a code of a character"); c.nm = Q.c.nm; const ph = Q.c.ph && _fg.ph; if(ph){ ph.old = Object.assign({}, ph.old, {face:c.face, skin:c.skin, sm:c.sm}); Object.assign(c, {ph:1, pt:Q.c.pt, face:{}, sm:0}); } _mpSet(S, c); mwNear("face"); toast(ph ? "The look is set. The face stays the one from your photos" : "The look is set"); };
const _mpPut0 = window.mwPut; window.mwPut = function(k, v){
  const S = _dw3, Q = S && S.mw; if(!Q || !Q.me) return; if(!k.startsWith("face.")) return _mpPut0(k, v); const f = Object.assign({}, Q.c.face); f[k.slice(5)] = v; Q.c = meCfg(Object.assign({}, Q.c, {face:f})); mwSave(Q); mwMake(S); Q.still = performance.now(); mwShow(S); _dwWkGo(S);
};
const _mpPanel0 = window.mwPanel; window.mwPanel = function(){ _mpPanel0(); const p = document.querySelector(".mw-pv"); if(!p) return; const n = document.createElement("div"); n.id = "mwNt"; n.className = "mw-nt"; n.setAttribute("role", "status"); n.hidden = true; p.appendChild(n); const Q = _dw3 && _dw3.mw; if(Q && Q.wn && !Q.no) mpNote("Getting the figure…"); };
// Answers when this file has loaded.
function _dwMePanelReady(){ return true; }
