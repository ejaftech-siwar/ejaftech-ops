// Can a finger get to every button of a window? (v387)
// Loaded into the app by the tours (tap-through.js, tap-app.js, pictures.js) and by tests/back-test.mjs and tests/browser-test.mjs.
// A window of a phone is as high as the screen at the most. What is longer has to roll inside it, and its buttons have to stay in sight. The
// window "Import PDF" of v385 did not: an extra box round its parts kept them from rolling, and its buttons lay under the lower edge of the screen.
//   gkReach()      the buttons and fields of the open windows that no rolling brings into sight: ["what it is"]
//   gkReachLong()  the same with every open window filled with a very long text, and the two buttons of its foot in sight without rolling; each
//                  kind of window once. What is put in is taken out again.
// What lies in a folded part (<details> that is shut) is not shown, though the browser gives it a place: it counts once it is unfolded.
(() => {
  const seen = e => { if(e.checkVisibility && !e.checkVisibility()) return false; const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== "hidden"; };
  const name = e => `${e.tagName.toLowerCase()} "${(e.textContent.trim() || e.getAttribute("aria-label") || e.placeholder || e.id || e.className || "").replace(/\s+/g, " ").slice(0, 34)}"`;
  // what is still sliding in is set to its end: nobody presses a button within that quarter of a second, and where it will lie is the question
  const still = () => { if(document.getAnimations) for(const a of document.getAnimations()) try{ a.finish(); }catch(e){} };      // one without an end cannot be finished
  // the windows: what stands fixed over the page and is large enough to hold something, the outermost of each
  const roots = () => { const L = []; for(const e of document.querySelectorAll("body > *, body > * > *, #content > *")){ if(e.closest("svg") || L.some(r => r.contains(e))) continue; const c = getComputedStyle(e); if(c.position !== "fixed" || c.pointerEvents === "none" || Number(c.opacity) < 0.05 || !seen(e)) continue; const r = e.getBoundingClientRect(); if(r.width * r.height > innerWidth * innerHeight * 0.2 && r.top < innerHeight - 4 && r.bottom > 4) L.push(e); } return L; };
  // where a part can be brought to by rolling: true when most of it can be seen and touched
  const can = (b, roll) => {
    let r = b.getBoundingClientRect(), T = r.top, H = Math.min(r.height, 60); const ok = (a, z) => Math.min(z, T + H) - Math.max(a, T) >= H * 0.7;
    for(let p = b.parentElement; p; p = p.parentElement){
      const c = getComputedStyle(p), q = p.getBoundingClientRect(), rolls = /auto|scroll/.test(c.overflowY) && p.scrollHeight > p.clientHeight + 1;
      if(rolls && roll) T = Math.min(Math.max(T, q.top), Math.max(q.top, q.bottom - H)); else if(c.overflowY !== "visible" && p !== document.body && p !== document.documentElement && !ok(q.top, q.bottom)) return false;
      if(c.position === "fixed") break;
    }
    return ok(0, innerHeight);
  };
  const PARTS = "button, input:not([type=hidden]):not([type=file]), select, textarea, summary, [role=button], a[href]";
  window.gkReach = () => { still(); const out = []; for(const w of roots()) for(const b of w.querySelectorAll(PARTS)) if(seen(b) && !can(b, true)) out.push(name(b)); return out; };
  const done = new Set(), BODY = ".dw-body, .hx-bd, .ev-body, .pf-body, .gs-results, .xl-prev, .dwx-ctl, .ui-dlg-scroll", FOOT = ".dw-ft, .hx-ft, .ev-ft, .xl-ft, .ui-dlg-foot";
  window.gkReachLong = () => {
    still(); const out = [];
    for(const w of roots()){
      const t = w.querySelector(".dw-ht, .hx-hd b, .ui-dlg-t, .ev-title, .pf-hk, .xl-hd span, .scan-hd span, .al-hd span, h2, h3, b"), key = (w.id || w.className) + "|" + (t ? t.textContent.trim().replace(/\d+/g, "#").slice(0, 40) : "") + "|" + innerHeight; if(done.has(key) || w.querySelector("canvas") && !w.querySelector(BODY) || w.matches(".dw-ed, #dwEd, .dv, .phv")) continue; done.add(key);
      // what rolls in it: by its name, or else the largest part that is made to roll; a window without one gets the text in its box, and then nothing may leave the screen
      const size = e => { const r = e.getBoundingClientRect(); return r.width * r.height; }, b = [...w.querySelectorAll(BODY)].filter(seen).pop() || [w, ...w.querySelectorAll("*")].filter(e => /auto|scroll/.test(getComputedStyle(e).overflowY) && seen(e)).sort((x, y) => size(y) - size(x))[0], box = b || (w.firstElementChild && seen(w.firstElementChild) ? w.firstElementChild : null); if(!box) continue;
      const f = document.createElement("div"); f.textContent = "long"; f.style.cssText = "display:block;flex:0 0 3000px;height:3000px;width:10px"; box.insertBefore(f, b ? null : box.children[1] || null);
      for(const e of w.querySelectorAll(PARTS)) if(seen(e) && !can(e, true)) out.push(`${key}: ${name(e)} (with a long text)`);
      const ft = w.querySelector(FOOT); if(ft && seen(ft) && b && !b.contains(ft)) for(const e of ft.querySelectorAll("button")) if(seen(e) && !can(e, false)) out.push(`${key}: ${name(e)} of the foot is out of sight`);
      f.remove();
    }
    return out;
  };
})();
