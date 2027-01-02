// ═══════════════════════════════════════════════════════════════════════════
//  67-home.js  (v343)
//  YOUR OWN GIRÊK — five things about how the app opens and where it opens
//
//    1 · What's new        after an update, what it brought, each with its place
//    2 · Site photos       every photo of a site by date, before beside after
//    3 · Last opened       Search with nothing typed: where you were
//    4 · The bottom bar    the four buttons you choose
//    5 · The Dashboard     its cards in your order, the ones you do not need away
//
//  What a person chooses here is kept on this phone under their own account, so
//  two people on one phone each have their own. Nothing here is written to
//  Firebase, no photo is copied, and a list never shows a record or a photo that
//  the person's own screens do not show.
// ═══════════════════════════════════════════════════════════════════════════

function homeUid(){ return String((state.profile && state.profile.uid) || (state.user && state.user.uid) || ""); }
function homeGet(k){ try{ const u = homeUid(); return u ? JSON.parse(localStorage.getItem("girek-" + k + "-" + u)) : null; }catch(e){ return null; } }
function homeSet(k, v){
  try{ const u = homeUid(); if(!u) return false; const n = "girek-" + k + "-" + u;
    if(v == null) localStorage.removeItem(n); else localStorage.setItem(n, JSON.stringify(v)); return true; }catch(e){ return false; }
}
function _homeCan(tab){ try{ return getTabs().includes(tab); }catch(e){ return false; } }
const _homeN = s => Number(String(s == null ? "" : s).replace(/\D/g, "")) || 0;

// ── One layer at a time over the app: a sheet, or the photos full screen ──
// Escape, a tap outside a sheet and the phone's Back (165-back.js) close it, one step at a time.
let _home = null;
function homeLayer(el, label, onBack){
  if(_home) homeClose();
  const L = _home = {el, onBack:onBack || null, prev:document.activeElement};
  el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true"); el.setAttribute("aria-label", label);
  L.key = e => {
    if(_home !== L || _phV || document.querySelector(".ui-dlg-wrap")) return;       // a photo or a question is on top
    if(e.key === "Escape"){ e.preventDefault(); e.stopPropagation(); if(!(L.onBack && L.onBack())) homeClose(); }
    else if(e.key === "Tab"){                                                        // the keyboard stays in the layer
      const f = [...el.querySelectorAll("button,select,input,a[href]")].filter(x => !x.disabled && x.offsetParent !== null);
      if(!f.length) return;
      const a = document.activeElement, i = f.indexOf(a);
      if(i < 0 || (e.shiftKey && i === 0) || (!e.shiftKey && i === f.length - 1)){ e.preventDefault(); f[i < 0 || !e.shiftKey ? 0 : f.length - 1].focus(); }
    }
  };
  document.addEventListener("keydown", L.key, true);
  document.body.appendChild(el); document.body.classList.add("hx-lock");
  const c = el.querySelector("[data-close]"); if(c) try{ c.focus({preventScroll:true}); }catch(e){}
  return L;
}
// `then` runs once the layer is gone: the next sheet, or a drawing.
function homeClose(then){
  const L = _home; if(!L){ if(typeof then === "function") then(); return; }
  _home = null; _gal = null;
  document.removeEventListener("keydown", L.key, true);
  L.el.remove(); document.body.classList.remove("hx-lock");
  try{ if(L.prev && L.prev !== document.body && document.contains(L.prev)) L.prev.focus({preventScroll:true}); }catch(e){}
  if(typeof then === "function") then();
}
function homeSheet(title, body, foot){
  const ov = document.createElement("div"); ov.className = "hx-ov";
  ov.innerHTML = `<div class="hx-box"><div class="hx-hd"><b>${escapeHtml(title)}</b><button type="button" class="hx-x" data-close onclick="homeClose()" aria-label="Close">\u2715</button></div>
    <div class="hx-bd" id="hxBody">${body}</div>${foot ? `<div class="hx-ft">${foot}</div>` : ""}</div>`;
  ov.addEventListener("click", e => { if(e.target === ov) homeClose(); });
  return homeLayer(ov, title);
}
// Draw the sheet's list again and leave the focus on the same button.
function homeSheetFill(body){
  const b = document.getElementById("hxBody"); if(!b) return;
  const a = document.activeElement, k = a && a.getAttribute && a.getAttribute("data-f"), top = b.scrollTop;
  b.innerHTML = body; b.scrollTop = top;
  if(k){ const n = [...b.querySelectorAll("[data-f]")].find(x => x.getAttribute("data-f") === k && !x.disabled) || b.querySelector("button:not(:disabled)"); if(n) try{ n.focus({preventScroll:true}); }catch(e){} }
}
// Open a screen and bring one of its cards into view, with a ring around it.
function homeGo(tab, find){
  if(tab) switchTab(tab);
  if(!find) return;
  let n = 0;
  const look = () => {
    const el = [...document.querySelectorAll("#content .sec-hdr,#content .card-title,#content .dsh-h1,#content button,#content span,#content div")]
      .find(x => x.children.length < 4 && (x.textContent || "").includes(find) && x.offsetParent !== null);
    if(!el){ if(++n < 16) setTimeout(look, 250); return; }
    const box = el.tagName === "BUTTON" ? el : (el.closest(".card") || el);
    try{ box.scrollIntoView({block:box.offsetHeight > innerHeight * 0.7 ? "start" : "center", behavior:"smooth"}); }catch(e){ box.scrollIntoView(); }
    box.classList.add("gs-found"); setTimeout(() => box.classList.remove("gs-found"), 2600);
  };
  setTimeout(look, 150);
}

// ═══════════════════════════════════════════════════════════════════════════
//  1 · WHAT'S NEW
//  Newest first. `tab` is the screen it lives on: a person without that screen
//  does not see the line. `can` narrows it further. `find` is the words of the
//  card to bring into view; `at` says where to tap inside a drawing.
// ═══════════════════════════════════════════════════════════════════════════
const HOME_NEWS = [
  {v:389, L:[
    {ic:"\u2611\uFE0F", t:"Several drawings at once", d:"Tap Select above the drawings, or hold a card for a moment, then tap every drawing that has to go. All takes what the search and the filters show. One Delete moves them to the Recycle Bin, and one Undo brings all of them back.", tab:"Drawings", at:"Select"}]},
  {v:388, L:[
    {ic:"\u{1F4C4}", t:"A PDF plan looks like the PDF", d:"Its colours, the width of its lines, filled and see-through areas and large lettering come in as they were plotted, on the screen and on what you print or export. A plan that is in a drawing already gets this look when its page is imported again; what you drew stays.", tab:"Drawings", at:"A drawing, \u22EF, Add a plan"},
    {ic:"\u{1F5C2}\uFE0F", t:"Choose pages by their pictures", d:"A file of many sheets shows each one with its name. Tap those you want: each becomes a drawing of its own with its own scale, or all of them the floors of one building.", tab:"Drawings", at:"A drawing, \u22EF, Add a plan"},
    {ic:"\u{1F4CF}", t:"No scale on the sheet? Two taps", d:"The app says so plainly. Tap both ends of a wall you know and type its length: the points go to the ends of the lines. Every other sheet that shows the same plan gets its scale from it.", tab:"Drawings", at:"A drawing, \u22EF, Add a plan"}]},
  {v:387, L:[
    {ic:"\u{1F4C4}", t:"Import PDF: the buttons are there again", d:"The window of a PDF rolls under the finger, and Cancel and Import stay at its foot, however many pages, layers and notes it shows.", tab:"Drawings", at:"Drawings, Import"}]},
  {v:386, L:[
    {ic:"\u2190", t:"Back goes one step, not out of the app", d:"The swipe from the left or right edge and the Back button close what lies on top: a question, a list, a window, a tool. Then they return to the page before, where you had been reading. On the first page a message comes before the app is left.", tab:"Dashboard", at:"Everywhere"},
    {ic:"\u270D\uFE0F", t:"Nothing written is lost by it", d:"A form that was changed and not saved asks before it closes: Stay or Leave. A drawing asks as before.", tab:"Dashboard", at:"Every form opened from a list"}]},
  {v:385, L:[
    {ic:"\u{1F4C4}", t:"A PDF becomes a plan you can change", d:"A PDF printed from AutoCAD, Revit or the like comes in as lines, texts and layers, at its own scale. Girêk reads its walls, doors and windows, you check them, and rooms, racks and systems go on it in 2D and 3D. Several pages become the floors of a building.", tab:"Drawings", at:"A drawing, ⋯, Add a plan"},
    {ic:"\u{1F5A8}\uFE0F", t:"A scanned plan, as far as it goes", d:"The app says when a PDF is only a picture. It looks for walls, columns, doors and windows in it for you to correct; texts and furniture stay a picture.", tab:"Drawings", at:"A drawing, ⋯, Add a plan"},
    {ic:"\u2194\uFE0F", t:"A new plan under what you drew", d:"Walls, devices and cables stay when a PDF or a picture is added or replaced. Tap a corner of the plan and the place where it belongs, and it moves there, turned and sized if you wish.", tab:"Drawings", at:"A drawing, ⋯, Move the plan into its place"}]},
  {v:384, L:[
    {ic:"\u{1F6AA}", t:"Doors of a rack, as they are", d:"Front and rear are chosen each by itself: mesh, glass, solid sheet, a cooling door at the rear, or none, in one leaf or two. For one rack, its whole row or all of them. The 3D view, the sheets and the bill follow.", tab:"Drawings", at:"A drawing, Data Center, or a tap on a rack, Doors"},
    {ic:"\u{1F4F7}", t:"Which walls have a photo", d:"In the plan from photos every wall of a room shows whether it was photographed. Add the missing ones from there, say that nothing is on a wall, or type its doors and windows. Typed measures alone are still enough.", tab:"Drawings", at:"Drawings, New drawing sheet, Plan from photos of the site"},
    {ic:"\u{1F4D0}", t:"The sheet and the plan agree", d:"The grid is the drawing area of the sheet that is printed, after every change too. The grey strip beside it is where legend and title block are filled in on the print.", tab:"Drawings", at:"A new drawing"}]},
  {v:383, L:[
    {ic:"\u{1F446}", t:"Every tap answers after typing", d:"A name or a measure is typed, and the next button or field takes the first tap: in the plan from photos, heights, room data, ramps, feeds, the panel of a device and every other window.", tab:"Drawings", at:"Every window with fields"},
    {ic:"\u{1F4D0}", t:"Plan from photos, filled in faster", d:"Tap the name of the room instead of typing it. Width, length and height of each room are typed right over its photos, and the plan asks for what is still missing. Where a photo shows no whole wall, the app says so.", tab:"Drawings", at:"Drawings, New drawing sheet, Plan from photos of the site"}]},
  {v:382, L:[
    {ic:"\u{1F4F7}", t:"A plan from photos of the site", d:"Take photos, or a video, name the room on each and type the measures: the app draws the rooms with their doors, windows and columns, says what is still missing and what does not agree. Photos and video stay on this phone.", tab:"Drawings", at:"Drawings, New drawing sheet, Plan from photos of the site"},
    {ic:"\u{1F5C4}\uFE0F", t:"Racks and modular data centres on your own plan", d:"On any drawing, an imported plan too: choose the kind of rack, how many and in how many rows, or a modular data centre, and put them in the room you tap.", tab:"Drawings", at:"A drawing, Data Center"},
    {ic:"\u25A6", t:"The ceiling of each room", d:"Gypsum board, tiles of 600 × 600 or your own size, metal, or none with trays and pipes in view. In 3D lift tiles out for a test, and see what that does to the gas.", tab:"Drawings", at:"A drawing, a tap on a room, Ceiling"},
    {ic:"\u2195\uFE0F", t:"Heights of every room and building", d:"All rooms and buildings in one window, each with its own height. Walls follow, and the space over the ceiling is shown.", tab:"Drawings", at:"A drawing, ⋯, Heights & ceilings"},
    {ic:"\u25B6\uFE0F", t:"Try the systems from the general view", d:"Doors, fire, gas, cameras, power and light are tried without walking: touch the door or the device, or take it from the list.", tab:"Drawings", at:"A drawing, 3D, Systems, Try the systems"},
    {ic:"\u2728", t:"3D closer to what it is", d:"The camera moves calmly, edges do not flicker, the sky stays where it is, and colours are true in sun and lamplight.", tab:"Drawings", at:"A drawing, 3D"}]},
  {v:381, L:[
    {ic:"\u{1F933}", t:"Your own face on your character", d:"Pick photos of yourself or take them: the phone gives the head its shape and lays skin, brows, beard and hair on it as they are. The photos and the face stay on this phone.", tab:"Drawings", at:"A drawing, 3D, Walk, Me, My character, My photos"},
    {ic:"\u{1F9CD}", t:"A figure that stands in the room", d:"It takes light and shade from the room, throws a shadow on the floor, stands and moves softly. Hands hang open, arms, sleeves and leather have their folds.", tab:"Drawings", at:"A drawing, 3D, Walk, Me, Whole body"}]},
  {v:380, L:[
    {ic:"\u{1F3E2}", t:"A building with its data centres and power rooms", d:"Choose how many: one, two, three or more. Lay out each room: its place, size and height, walls, doors, racks, cooling, power, gas and safety. The racks, boards, UPS, batteries, trays and cables are drawn at once.", tab:"Drawings", at:"Drawings, Ready-made plan, Building with data centres"},
    {ic:"\u{1F50C}", t:"Two power sources for every rack", d:"Name your sources, Source A and Source B or as you call them, and choose for every rack which board feeds it. Racks on one feed, or twice on the same source, are named.", tab:"Drawings", at:"A drawing, ⋯, Feeds of the racks"},
    {ic:"\u{1F4E6}", t:"Modular data centres", d:"Huawei FusionModule 500, 800, 1000 and 2000, Vertiv, Schneider Electric, Rittal, Eaton and Delta, with the sizes and figures of their makers. Their racks are real racks: fill them and feed them.", tab:"Drawings", at:"A drawing, Network, Modular data centre"},
    {ic:"\u2637", t:"The data of a room", d:"Architecture, structure, cooling, power, network and safety of each room in one place, on a sheet and in Excel.", tab:"Drawings", at:"A drawing, a tap on a room, Room data"},
    {ic:"\u{1F9D4}", t:"Your character, closer to you", d:"A full swept-up cut, a dense trimmed beard, slim or rimless glasses in silver or gold, thicker brows. Hair, beard and clothes look more real.", tab:"Drawings", at:"A drawing, 3D, Walk, Me, My character"}]},
  {v:379, L:[
    {ic:"\u{1F6AA}", t:"The ramp begins at the door", d:"Tap a ramp in 3D and choose From the door: it rises from the inner edge of the door, without a level piece before it. After a landing brings the piece back.", tab:"Drawings", at:"A drawing, 3D, a tap on a ramp"}]},
  {v:378, L:[
    {ic:"\u{1F6D2}", t:"A ramp into the data centre", d:"Ramp, Steps or Both at each door: one tap puts a sloped ramp for equipment in place of the steps. In a small room the app shows what has room, with its slope in degrees.", tab:"Drawings", at:"A raised floor, The way onto it"},
    {ic:"\u{1F446}", t:"Ramps can be tapped in 3D", d:"Each ramp has its name and its slope there. A tap on it, or on the steps, lets you choose between them.", tab:"Drawings", at:"A drawing, 3D, a tap on a ramp or on steps"},
    {ic:"\u270B", t:"A ramp where you want it", d:"Place it by hand, drag it and turn it. A ramp that is on the plan already can lead onto the raised floor too.", tab:"Drawings", at:"A raised floor, Add a ramp, Place it by hand"}]},
  {v:377, L:[
    {ic:"\u{1F4CB}", t:"The order list of a raised floor", d:"Panels, pedestals, steps, ramps, stands and accessories with their quantities, to know how much is needed: on the screen, as a PDF on A4, in Excel or as a message.", tab:"Drawings", at:"A raised floor, Order list and accessories"},
    {ic:"\u{1F4D0}", t:"Ramps and steps made to measure", d:"Length or slope, width, handrails or none, painted or galvanized steel: chosen for each way onto a raised floor, with its picture and its measures.", tab:"Drawings", at:"A raised floor, The way onto it, Change"},
    {ic:"\u{1F6E2}", t:"Gas cylinders stand on the raised floor", d:"No longer sunk into it. Or on a steel stand, or on the slab with the floor cut out round them, as you choose.", tab:"Drawings", at:"A cylinder, On the raised floor"},
    {ic:"\u{1F69C}", t:"Trenches of any width and depth, and slots in the asphalt", d:"Type what the project asks for: the section, the quantities and 3D follow. Micro-ducts and loop wires can lie in a slot sawn into the road.", tab:"Drawings", at:"A drawing, Tray, Trench"}]},
  {v:376, L:[
    {ic:"\u{1F6B6}", t:"The 3D walk is solid", d:"Racks, furniture and machines stop you, stairs, steps and ramps carry you, and a raised floor is a floor you stand on.", tab:"Drawings", at:"A drawing, 3D, Walk"},
    {ic:"\u{1F9F1}", t:"Raised floors with their specification", d:"MERO Type 5 NB 38 and other types, with thickness, weight, load class and covering, and steps or a ramp at each door. All of it is in the schedule and the BOQ.", tab:"Drawings", at:"An area, Raised floor"},
    {ic:"\u{1F441}", t:"Hidden parts in 3D", d:"What lies over a false ceiling, in the slab, in a wall, under a floor or in the ground is not seen, as on the site. One button shows it when you explain the work.", tab:"Drawings", at:"A drawing, 3D, Hidden parts"},
    {ic:"\u{1F50C}", t:"Cables lie inside their conduit, tray or trunking", d:"In every system. Say once how a system is installed, and its new cables follow it.", tab:"Drawings", at:"A drawing, \u22EF, How the cables are run"},
    {ic:"\u{1F69C}", t:"Cable trenches with their section", d:"Dug with one tap for what lies in the ground. The section shows the layers, the sand, the warning tape and the ducts, on the plan, on a sheet and in the BOQ.", tab:"Drawings", at:"A drawing, Tray, Trench"}]},
  {v:375, L:[
    {ic:"\u{1F4F7}", t:"The code on a printed drawing opens that drawing", d:"It opens the drawing and the rack it was printed from, says whether the sheet is still the latest, and its project is one tap away.", tab:"Drawings", at:"Scan the QR code of an exported sheet"},
    {ic:"\u{1F525}", t:"Wire the loop of a fire alarm", d:"One cable from the panel past every device and back, with loop, address and isolators, a schedule and checks. In 3D the cables lie on the ceiling and the walls with clips and sleeves, and in the walk a detector shows its whole loop.", tab:"Drawings", at:"A drawing, Add a device, Fire alarm, Wire the loop"},
    {ic:"\u{1F50C}", t:"Cables and conduits of each system", d:"Each system shows its own, by what they are for: reader, lock, contact, inside, outside, in the ground. A cable can lie in a conduit of its own.", tab:"Drawings", at:"A drawing, Add a device, a system"},
    {ic:"\u{1FA9C}", t:"Cable tray under the raised floor or on the wall", d:"A new run takes its place from where you draw it. One tap moves it to another: at the ceiling, under the floor, on the wall.", tab:"Drawings", at:"A tray, Where it runs"},
    {ic:"\u{1F5C4}", t:"Rack drawings that can be read", d:"Large names and U numbers, a page that shows the patching close, a list of the cords, and cords laid inside ducts with covers.", tab:"Drawings", at:"A rack, Rack in 3D, PDF sheet"}]},
  {v:374, L:[
    {ic:"\u{1F50C}", t:"Patch cords laid as an installer lays them", d:"Through the cable managers, down the rails and held with Velcro tape in the colour you choose, in Rack in 3D and in the walk.", tab:"Drawings", at:"A rack, Rack elevation, Patch cords held together by"},
    {ic:"\u{1F5C4}", t:"The rack sheet says what is wrong", d:"A unit marked red is told why and what puts it right. One button puts cable managers beside the patched units.", tab:"Drawings", at:"A rack, Rack elevation"}]},
  {v:373, L:[
    {ic:"\u{1F525}", t:"Buttons of the 3D walk repaired", d:"Smoke, fire, water and Drive a vehicle open again, and so do the buttons of saved views.", tab:"Drawings", at:"3D, Walk, Systems"}]},
  {v:372, L:[
    {ic:"\u{1F9CD}", t:"A lifelike person in the 3D walk", d:"A real human figure instead of the drawn one: 13 cuts of hair, 9 beards, 100 measures of the face, build, glasses, vests, shirts and trousers. A private code takes the look to another phone.", tab:"Drawings", at:"3D, Walk, Me, My character"},
    {ic:"\u{1F699}", t:"Truer vehicles, and 13 more kinds", d:"Bodies, lamps, wheels and a cabin as today's cars have them. New: small car, coup\u00E9, estate, crossover, large and electric saloon, people carrier, off-roader, large pick-up, two vans, flat-bed lorry and concrete mixer.", tab:"Drawings", at:"Drawings, Add, Vehicles"},
    {ic:"\u{1F3A8}", t:"Their look is yours to choose", d:"23 colours, metallic, pearl or matt paint, another colour for the roof, eight patterns of wheels, tint, trim, racks, and the name of a firm on the sides.", tab:"Drawings", at:"Pick a vehicle, Its look in 3D. Or 3D, Walk, Systems, Drive a vehicle"}]},
  {v:371, L:[
    {ic:"\u{1F3C3}", t:"A lighter 3D view", d:"Each picture takes a third to a half less work, on one floor as in a whole building. Things that repeat, like chairs, cars and trees, are kept once.", tab:"Drawings", at:"Open a drawing, then 3D"},
    {ic:"\u{1F3AC}", t:"A film with motion blur", d:"Once round the model, down to a view, through your saved views, or the tour of the rooms. Every picture is drawn in full, so the film runs smoothly even on a slow phone.", tab:"Drawings", at:"3D, Present, Film"},
    {ic:"\u{1F4A1}", t:"Lamps, beams and light levels", d:"At night the lamps of the drawing light the floors and yards. Beams under lamps and through windows, and lines of equal light (lux) on the plan, are there when you switch them on.", tab:"Drawings", at:"3D, Look, Night. On the plan: \u22EF, Light levels in lux"},
    {ic:"\u3030\uFE0F", t:"Smooth curves", d:"A cable can be a curve, and a lawn, footpath or pond can have any shape, with its area and kerb in the quantities.", tab:"Drawings", at:"Pick a cable, then Curved. Area, Ground of any shape"},
    {ic:"\u{1F4E6}", t:"Smaller 3D files", d:"The GLB and the 3D DXF hold a repeated thing once, so a building comes to about a third of its size. Doors, gates and barriers are parts of their own that turn on their hinges.", tab:"Drawings", at:"Export, 3D model"}]},
  {v:370, L:[
    {ic:"\u{1F9F1}", t:"Walls keep their colour in 3D", d:"Block and concrete walls could turn black after the app had been in the background. Their pictures are kept safely now and painted again when they are lost.", tab:"Drawings", at:"Open a drawing, then 3D"},
    {ic:"\u{1F527}", t:"The whole app read again", d:"More than 110 faults corrected: hours of older entries, renamed people, maintenance rounds, invoices, client page, copies of floors, cable counts and 3D. The list is in the release notes."},
    {ic:"\u{1F522}", t:"Figures you can add up in Excel", d:"Quantities and amounts in the Excel of a report are numbers now, no longer text. Serial and phone numbers stay as they are written.", tab:"Reports", at:"Open a report, then Excel"}]},
  {v:369, L:[
    {ic:"\u{1F699}", t:"Vehicles on the drawing", d:"22 kinds at their real size, from a bicycle to a 16.5 m lorry, with colour, number plate and the room they need to turn.", tab:"Drawings", at:"Drawings, Add, Vehicles"},
    {ic:"\u{1F6DE}", t:"Drive in the 3D walk", d:"Sit at the wheel and take a vehicle to the barrier, the plate camera, the gate, the parking, the charger or the drive-thru. Four views and a rear camera.", tab:"Drawings", at:"3D, Walk, Systems, Drive a vehicle"}]},
  {v:368, L:[
    {ic:"\u{1F6B6}", t:"See yourself in the 3D walk", d:"Whole body, from the waist up, from the front, or through your eyes. Choose the clothes, the colour of the vest, the logo and the name.", tab:"Drawings", at:"3D view, Walk, Me"},
    {ic:"\u{1F9EF}", t:"Gas cylinders: size, number and fill by hand", d:"From your study or as the customer asks. The app still works out its own figure, and says when the gas is too little or more than the cylinder may hold.", tab:"Drawings", at:"Gas room panel"}]},
  {v:367, L:[
    {ic:"\u{1F9EF}", t:"The gas panel is now a Zeta Premier EX Pro, and cables run along the walls", d:"Work the panel as on site: its screen and menu, first and second stage, abort, manual release, tests, disablement, faults. Cables in 3D follow the walls, and gas pipes have a switch of their own.", tab:"Drawings", at:"3D view, Walk"}]},
  {v:366, L:[
    {ic:"\u{1F697}", t:"Cars, drive-thru, lightning, manholes, fountains and pools at work in the 3D walk", d:"Let cars drive on the roads, park and pass the gates, serve a drive-thru from the speaker to the window, send a lightning strike down to the earth pits and measure them, open a manhole step by step, run a fountain and a pool.", tab:"Drawings", at:"3D view, Walk, Systems"}]},
  {v:365, L:[
    {ic:"\u26A1", t:"Power, light, solar, fibre, TV and nurse call at work in the 3D walk", d:"Switch the city off and hear the generator start, trip a breaker, dim a room, watch the solar inverter and its battery, find a cut fibre with an OTDR, measure a TV outlet, answer a nurse call. Every panel opens and can be tried.", tab:"Drawings", at:"3D view, Walk, Systems"}]},
  {v:364, L:[
    {ic:"\u{1F4A7}", t:"Alarm, cooling, leaks and BMS at work in the 3D walk", d:"Arm the burglar alarm and walk past a detector, call a zone over the speakers, stop a cooling unit and see the room warm up, pour water and watch the valve shut. The monitoring and the BMS show it all.", tab:"Drawings", at:"3D view, Walk, Smoke, fire, water"}]},
  {v:363, L:[
    {ic:"\u{1F525}", t:"Fire alarm and gas suppression at work in the 3D walk", d:"Start smoke or a fire anywhere: the detectors answer, the panel sounds, doors go free, both zones start the countdown and the gas puts the fire out. Each panel can be operated and tested.", tab:"Drawings", at:"3D view, Walk, Smoke or fire"}]},
  {v:362, L:[
    {ic:"\u{1F4F9}", t:"3D walk: the cameras show what they see", d:"Screens in the rooms, the recorder and every camera show live pictures from the drawing. The recorder has its layouts, playback, motion recording and disks, and warns when a lens is covered or a cable is out.", tab:"Drawings", at:"Open a drawing, 3D, Walk, Systems, Recorder"},
    {ic:"\u{1F697}", t:"3D walk: turn a PTZ, let a car in by its plate", d:"Hold the arrows of a PTZ, save its views and let it follow you. Send a car to the barrier: a plate on the allow list opens it, and the arm never closes on a car.", tab:"Drawings", at:"3D, Walk, touch the camera, Open its panel"}]},
  {v:361, L:[
    {ic:"\u{1F9ED}", t:"3D walk: steady, and it goes where your thumb goes", d:"No more shaking at walls and corners, and the colours stay the same while you walk and when you stop. Dragging the picture to the right now looks to the right, like the round stick.", tab:"Drawings", at:"Open a drawing, 3D, Walk"},
    {ic:"\u{1F6AA}", t:"3D walk: every device of a door is in sight", d:"The inside reader, exit button and break glass go to a free place beside the door, also where a column stands. The card of the door says why it is locked or not, and what ends that.", tab:"Drawings", at:"3D, Walk, touch a reader"}]},
  {v:360, L:[
    {ic:"\u{1F6AA}", t:"3D walk: doors and card readers work", d:"Doors open, close and stop you. Try a good, unknown or expired card at the reader, the exit button, break glass, a turnstile, a barrier or a mantrap, and hear the lock. It is a simulation, nothing real is reached.", tab:"Drawings", at:"Open a drawing, 3D, Walk, then touch a door"},
    {ic:"\u{1F39B}\uFE0F", t:"3D walk: panels to operate and test", d:"The door controller, UPS, STS, PDU, switch and emergency power off open their panel with controls, faults, tests and a log of events, and act in the order of the real ones.", tab:"Drawings", at:"3D, Walk, touch the device, Open its panel"},
    {ic:"\u26A1", t:"3D walk: cut the power and watch", d:"The city power, a UPS or one switch port: the lights of racks and devices show what goes off, what stays on battery and what starts again.", tab:"Drawings", at:"3D, Walk, Systems"}]},
  {v:359, L:[
    {ic:"\u270F\uFE0F", t:"Rename a project", d:"Change the name in the project's form: the app shows how many records will move, and all of them follow, with the client's page. If it is interrupted, Finish completes it.", tab:"Projects", can:() => isAdmin(), at:"Projects, the pencil, Name, Update"}]},
  {v:358, L:[
    {ic:"\u{1F9F9}", t:"3D: a clean picture on phones", d:"No more stripes on ceilings, ground and furniture, no bright patch on the ceiling, and room names that no longer lie over each other: more names appear as you come nearer.", tab:"Drawings", at:"Open a drawing, then 3D"}]},
  {v:357, L:[
    {ic:"\u{1F50D}", t:"3D: zoom, lens and small map", d:"Zoom with a slider, two fingers or the wheel, outside and inside. In the walk: touch the floor to go there, choose the lens and the height of the eyes, and see where you stand on a small map.", tab:"Drawings", at:"Open a drawing, then 3D"},
    {ic:"\u{1F305}", t:"3D: light and looks", d:"Morning, noon, sunset or night, with lamps in the ceilings. Realistic, white, see-through or as a line drawing. And a cut through the building from any side.", tab:"Drawings", at:"3D, then Look or Section"},
    {ic:"\u{1F446}", t:"3D: touch a device, or measure", d:"A touch shows the device's name, photo, status and faults, and what a camera sees. Two touches take you in front of it. Measure gives the distance between two points.", tab:"Drawings", at:"3D, touch a device; or 3D, Tools, Measure"},
    {ic:"\u{1F3AC}", t:"3D: saved views to present", d:"Save views by name and show them one after the other, or record them as a video. Pictures are 4K, and there is one that goes all round (360\u00B0).", tab:"Drawings", at:"3D, then Present"}]},
  {v:356, L:[
    {ic:"\u{1F512}", t:"Everyone sees and changes only their own", d:"A client's phone holds its own company only. Nobody changes a colleague's hours, leave or approved claim, and nothing is deleted without its copy in the Recycle Bin.", tab:"Dashboard", at:"Nothing to do: it works by itself"},
    {ic:"\u{1F6E1}", t:"New Firebase rules: v74", d:"Publish firestore-rules-v74.rules once every phone shows v356 and you have opened the app for a minute.", tab:"Dashboard", can:() => isAdmin(), at:"Firebase console, Firestore, Rules"}]},
  {v:355, L:[
    {ic:"\u25D0", t:"Camera blind spots", d:"What no camera sees is coloured on the plan, with the share seen in every room, and the app proposes where one more camera fills the gap.", tab:"Drawings", at:"Open a drawing, then \u22EF, Camera blind spots"},
    {ic:"\u{1F4CC}", t:"Handover notes on the plan", d:"A pin where something is left to do, with a photo, who does it and by when. Followed until it is closed, with a PDF report.", tab:"Drawings", at:"Open a drawing, then \u22EF, Handover notes"},
    {ic:"\u{1F4DD}", t:"Today's work goes to the Daily Log", d:"What you marked cabled, installed or commissioned today, with its photos, becomes a Daily Log entry in one tap.", tab:"Drawings", can:() => !isClient() && getTabs().includes("Daily Log"), at:"Open a drawing, then \u22EF, Today's work"},
    {ic:"\u{1F534}", t:"Faults and maintenance on the plan", d:"A device with an open request or incident is ringed in red, one with maintenance due in orange.", tab:"Drawings", at:"Open a drawing, then \u22EF, Faults and maintenance"},
    {ic:"\u21C4", t:"Compare two revisions", d:"Every revision issued now keeps a copy. See what was added, removed and moved, and how the quantities changed.", tab:"Drawings", at:"Open a drawing, then \u22EF, Revisions"},
    {ic:"\u{1F4B2}", t:"Quotation from the BOQ", d:"The quantities of a drawing become a quotation, priced from the parts list.", tab:"Drawings", can:() => isAdmin(), at:"Open a drawing, then \u22EF, Quotation from the BOQ"},
    {ic:"\u25A3", t:"A QR code on every printed sheet", d:"Scan the paper: the app says whether it is still the latest revision, and opens the drawing.", tab:"Drawings", at:"On every sheet you export; read it with the phone's camera or Scan label"},
    {ic:"\u{1F6B6}", t:"Walk inside the building", d:"Go through the rooms at eye level in 3D, let the tour walk by itself, and save it as a video.", tab:"Drawings", at:"Open a drawing, then 3D, Walk inside"}]},
  {v:354, L:[
    {ic:"\u{1F516}", t:"Project code on advances and expense claims", d:"Choose the code beside the project, for each project of an advance and for each row of a claim. The advances register, the claim and the employee report print it, and a claim adds up what each code cost.", tab:"Finance Report", at:"Advances, or Expense Reports"}]},
  {v:353, L:[
    {ic:"\u2922", t:"A size for each symbol", d:"Make a symbol or its number smaller or larger, for one device, for all of its kind or for a whole system. Pull the small handle beside it, or use its panel. Network points can be drawn at their real size, and take a size of your own.", tab:"Drawings", can:() => dwCanEdit(), at:"Open a drawing and tap a device. For all kinds: \u22EF, then Symbol sizes"},
    {ic:"\u{1F50C}", t:"Cat7, Cat7A and Cat8 everywhere", d:"In the cables of every system, the jacks, patch panels and patch cords, with RJ45, GG45 or TERA. The app says which class the link really has.", tab:"Drawings", can:() => dwCanEdit(), at:"Open a drawing and tap a cable or a network point"},
    {ic:"\u{1F6AA}", t:"Readers and cameras on their wall in 3D", d:"A reader, button, controller or camera placed beside a wall now hangs on it and faces the room. It used to float in the air.", tab:"Drawings", at:"Open a drawing, then 3D"}]},
  {v:352, L:[
    {ic:"\u{1F50C}", t:"Network points of every kind", d:"Wall, floor, ceiling, desk and meeting table, with their ports, faceplates, boxes and sockets. In 3D at their place, and counted.", tab:"Drawings", can:() => dwCanEdit(), at:"Open a drawing, then Add, Network / IT"},
    {ic:"\u{1F6E0}\uFE0F", t:"Steel cable tray with its real pieces", d:"Bends, tees, crosses, reducers, risers, covers and supports come by themselves, are counted, and the cables lie in the tray in 3D. An older run: tap it, then Use real fittings.", tab:"Drawings", can:() => dwCanEdit(), at:"Open a drawing, then Tray"},
    {ic:"\u{1F9F5}", t:"Patch cords, copper and fibre", d:"Length, colour, category and connectors for each, in the rack and at the point, with a list to order. They show in the 3D rack.", tab:"Drawings", can:() => dwCanEdit(), at:"Open a drawing with a rack, then \u22EF and Patch cords"}]},
  {v:351, L:[
    {ic:"\u{1F3E2}", t:"Floors stand exactly over each other", d:"A building made from an AutoCAD file is lined up by its lifts, stairs and columns. A floor of a building you already have can be moved, with its walls and devices.", tab:"Drawings", can:() => dwCanEdit(), at:"Open the building, Floors, then Line up the floors"},
    {ic:"\u{1F6D7}", t:"Stairs and lifts of the plan in 3D", d:"They are read with the walls, with their openings in the slabs. You check them together before they are kept.", tab:"Drawings", can:() => dwCanEdit(), at:"Open a floor, then Walls from the AutoCAD plan"},
    {ic:"\u{1F514}", t:"What each floor still waits for", d:"The list of floors says which ones have no walls or devices from the file yet, and one button goes from floor to floor. Labels like ACS1 are read too.", tab:"Drawings", can:() => dwCanEdit(), at:"Open the building, then Floors"},
    {ic:"\u{1F5A8}\uFE0F", t:"Clearer printed sheets", d:"Sections, elevations and floors fill the sheet, the side column can be read, and numbers no longer print on each other.", tab:"Drawings", at:"Open a building, then Export"}]},
  {v:350, L:[
    {ic:"\u{1F3E2}", t:"A building from one AutoCAD file", d:"A DXF or DWG that holds every floor side by side becomes a building: one drawing for each floor, lined up over each other. You check the floors first.", tab:"Drawings", can:() => dwCanEdit(), at:"Open a drawing, the plan button, then A building"},
    {ic:"\u{1F4F7}", t:"AutoCAD cameras become Gir\u00EAk cameras", d:"Cameras, readers, locks and other devices of the plan keep their numbers and directions, and show in 3D and in the schedules. You check them over the plan before they are kept.", tab:"Drawings", can:() => dwCanEdit(), at:"Import a plan, then Devices. For a plan already there: the menu of the drawing"},
    {ic:"\u{1F524}", t:"Every text and label of the plan", d:"Labels with arrows, numbers in blocks, tables and wide lines show now. What cannot be shown is named before the import. No text lies on another.", tab:"Drawings", at:"Open a drawing with an AutoCAD plan and zoom in"}]},
  {v:349, L:[
    {ic:"\u{1F4C2}", t:"Large AutoCAD files open", d:"A DXF of any size, also inside a ZIP. You see its drawings and layers first, then bring in one floor or the layers you need.", tab:"Drawings", can:() => dwCanEdit(), at:"Open a drawing, then the plan button"},
    {ic:"\u{1F9F1}", t:"AutoCAD walls become 3D walls", d:"Girêk reads the walls, doors and windows of a DXF or DWG. You check them over the plan before they are kept.", tab:"Drawings", can:() => dwCanEdit(), at:"Import a DXF, then Show me. For a plan already there: Build, More"},
    {ic:"\u{1F3E2}", t:"A new roof keeps its shaft walls", d:"A roof added from a floor lost the walls of some shafts. If yours says \u201Ctwo rooms in one space\u201D, draw the missing wall, or delete that floor and add it again. Its devices are deleted with it.", tab:"Drawings", can:() => dwCanEdit(), at:"Open the building, then its floors"}]},
  {v:348, L:[
    {ic:"\u{1F6CB}\uFE0F", t:"3D that looks like the real thing", d:"Furniture, sanitary ware, stairs, lifts, doors, cameras, panels, trees and cars are real models now, with materials, reflections and shadows, for one floor and for a whole building.", tab:"Drawings", at:"Open a drawing, then 3D"},
    {ic:"\u{1F6E3}\uFE0F", t:"Roads round a building", d:"Lanes, kerbs, sidewalks, bends, junctions, crossings and entrances. Or the road, car park, garden and fence in one step.", tab:"Drawings", can:() => dwCanEdit(), at:"Open the ground floor, Add, then Roads"},
    {ic:"\u2194\uFE0F", t:"Change length and width by dragging", d:"Tap an object and pull one of its squares. Tap the square to type the number.", tab:"Drawings", can:() => dwCanEdit(), at:"Open a drawing and tap an area, a car park, a column or a sofa"},
    {ic:"\u{1F4F7}", t:"Write under every photo", d:"Each photo of a report has a box for your comment, in Arabic, Kurdish or English. It prints under the photo with its number.", tab:"Technical Report", go:() => { window._techRptView = "sys"; switchTab("Technical Report"); }},
    {ic:"\u{1F4CB}", t:"Daily Log photos in its PDF", d:"Tick \u201CPrint the photos with their comments\u201D before you export. They come at the end, under each entry.", tab:"Daily Log Report"}]},
  {v:347, L:[
    {ic:"\u2328\uFE0F", t:"What you are typing stays", d:"Words half written no longer disappear when somebody else\u2019s record arrives, and an evening entry finished after midnight keeps its day."},
    {ic:"\u2705", t:"Close job closes it as Closed", d:"Before this version the Dashboard button could write Cancelled. Look once in the Work Log at the entries that say so.", tab:"Daily Log", can:() => isAdmin(), find:"Work Log"},
    {ic:"\u{1F4D0}", t:"Some quantities are worked out again", d:"Gas and its cylinders and pipe, pole anchors and earthing, and the space between solar rows. Open such a drawing before you order from an older sheet.", tab:"Drawings", can:() => dwCanEdit(), at:"Open the drawing, then its quantities"},
    {ic:"\u21A9\uFE0F", t:"Reopen a quotation or a variation", d:"One that was declined or rejected goes back to Draft and can be changed.", tab:"Finance", go:() => { window._finView = "quotes"; switchTab("Finance"); }},
    {ic:"\u270E", t:"Reword an item of a check list", d:"The pencil beside it. What was already filled in stays.", tab:"Technical Classifications", can:() => isAdmin(), go:() => { window._techView = "checks"; switchTab("Technical Classifications"); }}]},
  {v:346, L:[
    {ic:"\u{1F3A8}", t:"Colour sets", d:"Ten ready sets, or a main colour of your own. Texts, buttons and lines are matched to it in Light, Dark and Outdoor.", tab:"This Device", find:"Colour set"},
    {ic:"\u{1F4F9}", t:"A new camera hangs near the top of its wall", d:"On an 8 m wall it starts at 7.7 m, and its height can still be typed.", tab:"Drawings", can:() => dwCanEdit(), at:"Open a drawing, then Add and place a camera beside a wall"},
    {ic:"\u2195\uFE0F", t:"The height of all cameras at once", d:"One height for all of them, or each from its own wall.", tab:"Drawings", can:() => dwCanEdit(), at:"Open a drawing, then \u22EF and Height of all cameras"}]},
  {v:345, L:[
    {ic:"\u{1F4D0}", t:"A plan from its length and width", d:"Pick data centre, hospital, factory, offices, telecom or bank and type two numbers. It is drawn with its rooms, doors and stairs, and everything on it can be changed.", tab:"Drawings", can:() => dwCanEdit(), go:() => { switchTab("Drawings"); dwTplOpen(); }},
    {ic:"\u{1F3E2}", t:"Buildings of several floors", d:"A plan for each floor and one for all of them, with the basement, stairs, light wells, roofs, sections, facades, 3D and quantities.", tab:"Drawings", at:"Drawings, then the card of a building"},
    {ic:"\u21C5", t:"Cables from floor to floor", d:"The length counts the height between the floors.", tab:"Drawings", can:() => dwCanEdit(), at:"In a building: tap a device, then Cable to another floor"},
    {ic:"\u2B07\uFE0F", t:"Export a whole building", d:"One PDF set, DXF, Excel with a column for each floor, pictures and 3D.", tab:"Drawings", at:"Open a building, then Export"},
    {ic:"\u{1F446}", t:"Swipe between tabs", d:"The screen follows your finger, and a short flick is enough."}]},
  {v:344, L:[
    {ic:"\u{1F4C4}", t:"Reports and labels open inside Gir\u00eak", d:"No second window and no address bar over it. The phone\u2019s Back closes the document and leaves you where you were.", tab:"Daily Log", find:"Work Log"},
    {ic:"\u2197\uFE0F", t:"A report on a page of its own", d:"Tap \u2197 above an open report to keep it beside the app on a computer.", tab:"Daily Log", at:"Open a report, then \u2197 at the top"}]},
  {v:343, L:[
    {ic:"\u270F\uFE0F", t:"Edit the name of an area or a site", d:"The old records get the new name too, and a site is no longer deleted without a question.", tab:"Projects", can:() => isAdmin(), go:() => newsSites()},
    {ic:"\u{1F4F7}", t:"All the photos of a site", d:"On one screen, by date, with before and after side by side.", tab:"Daily Log", go:() => galOpen({})},
    {ic:"\u{1F558}", t:"Last opened", d:"Open Search with nothing typed: the records and drawings you were on.", go:() => { window._gsQ = ""; if(!window._gsOpen) gsToggle(); }},
    {ic:"\u2B1C", t:"Your own bottom bar", d:"Choose the four buttons at the foot of the screen.", can:() => navShown(), go:() => navEdit()},
    {ic:"\u2195\uFE0F", t:"Arrange the Dashboard", d:"Move its cards, and put away the ones you do not need.", tab:"Dashboard", go:() => { switchTab("Dashboard"); dashEdit(); }}]},
  {v:342, L:[
    {ic:"\u{1F9FE}", t:"Your own expense claims", d:"File a claim and follow it until it is paid.", tab:"Finance Report", can:() => isEmployee()},
    {ic:"\u{1F501}", t:"Variation order as PDF and Word", d:"Finance, Variations.", tab:"Finance", go:() => { window._finView = "variations"; switchTab("Finance"); }},
    {ic:"\u{1F4E6}", t:"Handover Dossier for HR and Support", d:"One indexed document for the acceptance committee.", tab:"Technical Report", can:() => isHR() && !isAdmin(), go:() => { window._techRptView = "handover"; homeGo("Technical Report", "Handover Dossier"); }},
    {ic:"\u{1F697}", t:"Vehicle reminders for each kind of work", d:"Oil, tyres and the rest each come round on their own date.", tab:"Vehicles"}]},
  {v:341, L:[
    {ic:"\u{1F4CD}", t:"The Dashboard opens on the site you are at", d:"Its open jobs, drawings and devices, and an entry form that knows the place.", tab:"This Device", find:"Open on the site you are at"},
    {ic:"\u{1F305}", t:"Colours that follow the sun", d:"Outdoor by day, warm at sunset, dark at night.", tab:"This Device", find:"Appearance"},
    {ic:"\u{1F5BC}\uFE0F", t:"Photos open in full on a tap", d:"With Save and Share. The list keeps only a small copy, so it loads faster.", tab:"Daily Log", find:"Work Log"},
    {ic:"\u{1F3A8}", t:"A colour and a logo for each project", d:"On its cards, drawings and reports. Edit a project to choose them.", tab:"Projects", can:() => isHR()},
    {ic:"\u{1F441}\uFE0F", t:"What a camera sees", d:"Its picture in 3D, with the sun at any hour.", tab:"Drawings", at:"Open a drawing, tap a camera, then What it sees"},
    {ic:"\u{1F5FC}", t:"A pole or a rack on a site photo", d:"At its true size, from one known height.", tab:"Drawings", at:"Open a drawing, tap a pole or a rack, then On a site photo"},
    {ic:"\u26A0\uFE0F", t:"What if it fails?", d:"What stops when a switch or a UPS goes.", tab:"Drawings", at:"Open a drawing, then \u22EF, then What if it fails"},
    {ic:"\u{1F3AC}", t:"Installation film", d:"The plan day by day, saved as a video.", tab:"Drawings", at:"Open a drawing with status dates, then \u22EF, then Installation film"}]},
  {v:340, L:[
    {ic:"\u{1F9CA}", t:"One rack in 3D", d:"Pictures, a PDF sheet, GLB and OBJ of the rack alone.", tab:"Drawings", at:"Open a drawing with a rack, then \u22EF, then Rack in 3D"},
    {ic:"\u{1F4DA}", t:"A drawing set as one PDF", d:"Cover, sheet index and every drawing you tick.", tab:"Drawings", at:"Tap Register, then Drawing set PDF"},
    {ic:"\u{1F9F1}", t:"Material requests", d:"From the drawing's quantities to the store, followed until received.", tab:"Drawings", can:() => typeof mrIsStaff !== "function" || mrIsStaff(), at:"Tap Material requests on the Drawings screen"},
    {ic:"\u{1F5FA}\uFE0F", t:"Sites map", d:"Every site with a GPS position on one map.", tab:"Projects", find:"Sites map"}]},
  {v:339, L:[
    {ic:"\u{1F3AF}", t:"DORI check at the target", d:"The pixels a camera gives at the distance that matters.", tab:"Drawings", at:"Open a drawing, tap a camera, then DORI check at the target"},
    {ic:"\u{1F4CF}", t:"Cable lengths to order", d:"With an allowance at each end and the rise to each device.", tab:"Drawings", at:"Open a drawing, then Drawing settings, Cable lengths"},
    {ic:"\u{1F4F2}", t:"Notifications when the app is closed", d:"Need a one-time setup by the admin.", tab:"This Device", find:"Notifications when the app is closed"},
    {ic:"\u{1F58D}\uFE0F", t:"Your accent colour", d:"The colour that marks where you are.", tab:"This Device", find:"Accent colour"}]}
];
const HOME_NOW = _homeN(typeof APP_BUILD !== "undefined" ? APP_BUILD : "");
// Which build ran on this phone before this one? 12-exports.js writes the new
// number over it once the page has loaded; these lines run before that. Kept for
// thirty days, so the second person on the phone is told too.
(function(){
  try{
    const last = _homeN(localStorage.getItem("girek-last-build"));
    if(!last || !HOME_NOW || last >= HOME_NOW) return;
    let b = null; try{ b = JSON.parse(localStorage.getItem("girek-news-from")); }catch(e){}
    const fresh = b && b.v && Date.now() - b.at < 30 * 864e5;
    localStorage.setItem("girek-news-from", JSON.stringify({v:fresh ? Math.min(b.v, last) : last, at:Date.now()}));
  }catch(e){}
})();
function newsSeen(){                                             // the last version this person was told about
  if(!homeUid()) return HOME_NOW;
  const mine = Number(homeGet("news")) || 0; if(mine) return mine;
  let b = null; try{ b = JSON.parse(localStorage.getItem("girek-news-from")); }catch(e){}
  if(b && b.v && Date.now() - b.at < 30 * 864e5) return Number(b.v) || HOME_NOW;
  homeSet("news", HOME_NOW); return HOME_NOW;                    // a first start: nothing is "new" to someone who has never seen the app
}
function newsOf(v){
  const N = HOME_NEWS.find(x => x.v === v); if(!N || isClient()) return [];
  return N.L.map((x, i) => ({...x, i, v})).filter(x => { try{ return (!x.tab || _homeCan(x.tab)) && (!x.can || !!x.can()); }catch(e){ return false; } });
}
function _newsRow(x){
  return `<button type="button" class="pl-row nw-row" onclick="newsGo(${x.v},${x.i})"><span class="pl-ri" aria-hidden="true">${x.ic}</span><span class="pl-rt"><b>${escapeHtml(x.t)}</b><span>${escapeHtml(x.d)}</span></span><span class="pl-go" aria-hidden="true">\u203A</span></button>`;
}
function newsCardHTML(){
  if(isClient()) return "";
  const from = newsSeen(); if(from >= HOME_NOW) return "";
  const V = HOME_NEWS.filter(x => x.v > from && x.v <= HOME_NOW).map(x => ({v:x.v, L:newsOf(x.v)})).filter(x => x.L.length);
  if(!V.length) return "";
  const older = V.slice(1), n = older.reduce((a, x) => a + x.L.length, 0);
  return `<div class="card nw-card" id="newsCard"><div class="pl-top"><span class="pl-ic" aria-hidden="true">\u2728</span>
      <div class="pl-h"><span>What's new</span><b>Gir\u00eak v${V[0].v}</b></div>
      <button type="button" class="pl-x" onclick="newsOK()" aria-label="Got it, close">\u2715</button></div>
    ${V[0].L.map(_newsRow).join("")}
    ${n ? `<button type="button" class="nw-old" onclick="newsOpen()">Also new since your last version: ${n} more from ${older.map(x => "v" + x.v).join(", ")}\u00A0\u203A</button>` : ""}
    <div class="nw-b"><button type="button" class="btn btn-sm btn-primary" onclick="newsOK()">Got it</button>${n ? "" : `<button type="button" class="btn btn-sm btn-ghost" onclick="newsOpen()">Earlier versions</button>`}</div></div>`;
}
function newsOK(){
  homeSet("news", HOME_NOW);
  const c = document.getElementById("newsCard"); if(c) c.remove();
  if(_home && _home.news) homeClose();
}
function newsOpen(){
  const from = newsSeen();
  const V = HOME_NEWS.filter(x => x.v <= HOME_NOW).map(x => ({v:x.v, L:newsOf(x.v)})).filter(x => x.L.length);
  const L = homeSheet("What's new", V.length ? V.map(x => `<div class="nw-v"><b>v${x.v}</b>${x.v > from ? `<span class="nw-tag">New</span>` : x.v === HOME_NOW ? `<span class="nw-cur">the version you have</span>` : ""}</div>${x.L.map(_newsRow).join("")}`).join("")
      + `<p class="hx-note">Tap a line to go there. Corrections are listed in the release notes of each version.</p>` : `<div class="empty">Nothing here for your account yet.</div>`,
    from < HOME_NOW ? `<button type="button" class="btn btn-primary" onclick="newsOK()">Got it</button>` : "");
  L.news = true;
}
function newsGo(v, i){
  const x = newsOf(v).find(y => y.i === i); if(!x) return;
  homeClose(() => {
    window._profile = null;
    if(x.go) return x.go();
    homeGo(x.tab, x.find || "");
    if(x.at) toast(x.at, 7000);
  });
}
// Areas & Sites belong to one project: the one with the most sites is a fair
// place to show the button when there are several, so ask.
async function newsSites(){
  switchTab("Projects");
  const P = (state.projects || []).filter(p => p && p.name).sort((a, b) => String(a.name).localeCompare(String(b.name)));
  if(!P.length) return toast("Add a project first; its areas and sites are kept in it");
  const id = P.length === 1 ? P[0].id : await uiChoose("The pencil beside an area or a site changes its name.", P.slice(0, 200).map(p => ({v:p.id, label:p.name})), {title:"Areas & Sites of which project?"});
  if(id) openSitesModal(id);
}

// ═══════════════════════════════════════════════════════════════════════════
//  2 · SITE PHOTOS
//  The pictures already in the records, gathered by place. Grids show the small
//  copy; the full one is fetched when a photo is opened or compared.
// ═══════════════════════════════════════════════════════════════════════════
let _gal = null;
const GAL_PAGE = 60;
const GAL_KIND = {daily:"Work Log", incidents:"Incidents", drawings:"Drawings", qhse:"QHSE"};
function galCan(){ return isClient() ? _homeCan("My Project") : _homeCan("Daily Log"); }
const _galCut = (s, n) => { const t = String(s || "").replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim(); return t.length > n ? t.slice(0, n - 1) + "\u2026" : t; };
// v347: is there a picture? Only its first letters are read. Reading each one to
// its end (phSrc does, before it is shown) went through every full photo kept
// inside the old entries at every repaint of the Dashboard, a project's page and
// the client's portal.
function _galPic(x){ const s = x && x.data; return typeof s === "string" && /^(data:image\/(jpeg|jpg|png|webp|gif|avif|bmp|heic);base64,|https:|blob:)/i.test(s.slice(0, 40)); }
function galRows(){
  const out = [], cl = isClient(), mine = cl ? getMyClientProjects().map(p => String(p || "").trim()) : null;
  // v347: tsDay, not the text cut short: a photo taken on a drawing carries the moment in UTC, and one of 01:30 stood on the day before
  const put = (k, id, i, img, ps, areas, sites, date, by, text) => out.push({k, id, i, img, ps, areas, sites, date:tsDay(date), by:by || "", text:_galCut(text, 110)});
  // Work Log: what this person's list shows; a client's photos carry no name, as in their portal
  (cl ? apprFilter(state.daily || []) : visibleRows(state.daily || [])).forEach(r => {         // v370: as the client's own page
    const im = r.resolutionImages || []; if(!im.length) return;
    let ps = projectList(r);
    if(cl){ ps = ps.filter(p => mine.includes(p)); if(!ps.length) return; }
    const areas = placeList(r, "area"), sites = placeList(r, "site");
    im.forEach((x, i) => { const img = typeof x === "string" ? {data:x} : x; if(_galPic(img)) put("daily", r.id, i, img, ps, areas, sites, r.date, cl ? "" : r.employee, r.resolutionText); });
  });
  if(cl) return _galSort(out);
  if(_homeCan("Incidents")) (state.incidents || []).forEach(r => (r.photos || []).forEach((x, i) => {
    if(_galPic(x)) put("incidents", r.id, i, x, projectList(r), placeList(r, "area"), placeList(r, "site"), r.date || r.startDate, "", r.title); }));
  // The photos taken on a drawing's devices. They have no small copy: only a
  // picture this phone has already opened is shown before it is tapped.
  if(_homeCan("Drawings") && typeof dwCanView === "function" && dwCanView()){
    const D = new Map((state.drawings || []).map(d => [d.id, d]));
    (state.drawingMarks || []).forEach(m => {
      const d = (m.ph || []).length ? D.get(m.did) : null; if(!d) return;
      const it = (d.items || []).find(x => x.id === m.iid);
      m.ph.forEach((p, i) => put("drawings", m.did, i, {fid:p.fid, parts:p.parts, caption:p.caption || ""}, projectList(d), placeList(d, "area"), placeList(d, "site"), p.at || m.at, p.by || "", [it ? it.tag : m.pn ? "Handover note N-" + String(m.no || 0).padStart(2, "0") : "", dwTitleOf(d)].filter(Boolean).join(" \u00B7 ")));
    });
  }
  // QHSE records name their place on one line: "Site", "Area" or "Area › Site"
  if(_homeCan("QHSE") && Array.isArray(state.qhse)) state.qhse.forEach(r => {
    if(!(r.photos || []).length) return;
    const bits = String(typeof placeNow === "function" ? placeNow(r.project, r.site) : r.site || "").split("\u203A").map(x => x.trim()).filter(Boolean);
    const p = (state.projects || []).find(x => String(x.name || "").trim() === String(r.project || "").trim()), A = p ? getProjectAreas(p) : [];
    const areas = bits.length > 1 ? [bits[0]] : bits.filter(b => A.some(a => String(a.name).trim() === b)), sites = bits.length > 1 ? bits.slice(1) : bits.filter(b => !areas.includes(b));
    r.photos.forEach((x, i) => { if(_galPic(x)) put("qhse", r.id, i, x, projectList(r), areas, sites, r.date, r.byName || r.by || "", r.ref || ""); });
  });
  return _galSort(out);
}
// Newest first. In one entry the photo added last comes first, so "before" is the first one taken.
function _galSort(L){ return L.sort((a, b) => a.date !== b.date ? (a.date < b.date ? 1 : -1) : a.id !== b.id ? (a.id < b.id ? 1 : -1) : b.i - a.i); }
function galCount(project, site, area){
  if(!galCan()) return 0;
  return galRows().filter(r => _galHit(r, {proj:project || "", area:area || "", site:site || "", kind:""})).length;
}
function _galHit(r, G, skip){
  return (!G.proj || r.ps.includes(G.proj)) && (skip === "area" || !G.area || r.areas.includes(G.area))
    && (skip === "area" || skip === "site" || !G.site || (G.site === "\u2014" ? !r.sites.length : r.sites.includes(G.site))) && (skip === "kind" || !G.kind || r.k === G.kind);
}
function galOpen(o){
  if(!galCan()) return toast("Photos are not part of your access");
  const P = o || {};
  homeClose(() => {
    const el = document.createElement("div"); el.className = "ga";
    el.innerHTML = `<div class="ga-top"><button type="button" class="ga-ib" data-close onclick="galBack()" aria-label="Back">\u2190</button><div class="ga-t"><b id="gaT">Site photos</b><span id="gaS"></span></div><button type="button" class="ga-cmpb" id="gaCb" onclick="galCompare()" hidden>\u21C4 Before and after</button></div><div class="ga-ctl" id="gaCtl"></div><div class="ga-bd" id="gaBd"></div>`;
    homeLayer(el, "Site photos", () => { if(_gal && _gal.cmp){ _gal.cmp = null; galPaint(); return true; } return false; });
    _gal = {rows:galRows(), proj:String(P.project || "").trim(), area:String(P.area || "").trim(), site:String(P.site || "").trim(), kind:"", show:GAL_PAGE, cmp:null};
    // one project only: open on it
    const ps = [...new Set([].concat(..._gal.rows.map(r => r.ps)))]; if(!_gal.proj && ps.length === 1) _gal.proj = ps[0];
    galPaint();
  });
}
function galBack(){ if(_gal && _gal.cmp){ _gal.cmp = null; galPaint(); } else homeClose(); }
function galSet(k, v){
  const G = _gal; if(!G) return;
  G[k] = v; G.show = GAL_PAGE;
  if(k === "proj") G.area = G.site = ""; if(k === "area") G.site = "";
  galPaint(); const b = document.getElementById("gaBd"); if(b) b.scrollTop = 0;
}
function galReload(){ const G = _gal; if(G){ G.rows = galRows(); galPaint(); } }
function _galTally(L, f){ const m = new Map(); L.forEach(r => (f(r).length ? f(r) : [""]).forEach(x => m.set(x, (m.get(x) || 0) + 1))); return m; }
function _galSel(lb, k, cur, m, all, none){
  const names = [...m.keys()].filter(Boolean).sort((a, b) => a.localeCompare(b)); if(cur && cur !== "\u2014" && !names.includes(cur)) names.unshift(cur);
  return `<label class="ga-f"><span>${lb}</span><select onchange="galSet('${k}',this.value)"><option value="">${escapeHtml(all)}</option>${names.map(n => `<option value="${escapeHtml(n)}"${n === cur ? " selected" : ""}>${escapeHtml(n)} (${m.get(n) || 0})</option>`).join("")}${none && m.get("") ? `<option value="\u2014"${cur === "\u2014" ? " selected" : ""}>${none} (${m.get("")})</option>` : ""}</select></label>`;
}
function _galWhere(){ const G = _gal; return [G.proj, G.area, G.site === "\u2014" ? "no site written" : G.site].filter(Boolean).join(" \u203A "); }
const _galDay = d => { const x = new Date(d + "T12:00:00"); return isNaN(x) ? "" : x.toLocaleDateString("en-GB", {day:"numeric", month:"short"}); };
function _galTile(r, n){
  const s = r.th || phSrc(r.img), a = ["Photo", r.date ? fmtDate(r.date) : "", r.by].filter(Boolean).join(", ");
  return `<button type="button" class="ga-th${s ? "" : " ga-no"}" data-n="${n}" onclick="galView(${n})" aria-label="${escapeHtml(a)}">${s ? `<img src="${s}" alt="" loading="lazy" decoding="async">` : `<i aria-hidden="true">\u{1F4D0}</i><em>Tap to open</em>`}${r.date ? `<span class="ga-dd">${_galDay(r.date)}</span>` : ""}</button>`;
}
function galPaint(){
  const G = _gal, bd = document.getElementById("gaBd"), ctl = document.getElementById("gaCtl"); if(!G || !bd) return;
  if(G.cmp) return _galCmpPaint();
  const L = G.list = G.rows.filter(r => _galHit(r, G)), kinds = _galTally(G.rows.filter(r => _galHit(r, G, "kind")), r => [r.k]);
  document.getElementById("gaT").textContent = "Site photos";
  document.getElementById("gaS").textContent = [`${L.length} photo${L.length === 1 ? "" : "s"}`, _galWhere() || (isClient() ? "Your projects" : "Every project")].join(" \u00B7 ");
  const aT = _galTally(G.rows.filter(r => _galHit(r, G, "area")), r => r.areas), sT = _galTally(G.rows.filter(r => _galHit(r, G, "site")), r => r.sites);
  const chip = (k, lb, n) => `<button type="button" class="ga-chip${G.kind === k ? " on" : ""}" aria-pressed="${G.kind === k}" onclick="galSet('kind','${k}')">${lb} <i>${n}</i></button>`;
  ctl.hidden = false;
  ctl.innerHTML = `<div class="ga-fs">${_galSel("Project", "proj", G.proj, _galTally(G.rows, r => r.ps), isClient() ? "All your projects" : "Every project")}${
      G.proj && ([...aT.keys()].filter(Boolean).length || G.area) ? _galSel("Area", "area", G.area, aT, "Every area") : ""}${G.proj ? _galSel("Site", "site", G.site, sT, "Every site", "No site written") : ""}</div>
    ${kinds.size > 1 || G.kind ? `<div class="ga-cs">${chip("", "All", [...kinds.values()].reduce((a, b) => a + b, 0)) + Object.keys(GAL_KIND).filter(k => kinds.get(k)).map(k => chip(k, GAL_KIND[k], kinds.get(k))).join("")}</div>` : ""}`;
  document.getElementById("gaCb").hidden = L.length < 2;
  const wait = typeof winAllLoaded === "function" && !winAllLoaded(), qh = !isClient() && _homeCan("QHSE") && !Array.isArray(state.qhse);
  let h = "", mon = null;                                       // a heading for each month, the day on each photo
  L.slice(0, G.show).forEach((r, n) => {
    const m = r.date.slice(0, 7);
    if(m !== mon){ mon = m; const same = L.filter(x => x.date.slice(0, 7) === m).length; h += `${h ? "</div></section>" : ""}<section class="ga-day"><h3>${m ? new Date(m + "-15T12:00:00").toLocaleDateString("en-GB", {month:"long", year:"numeric"}) : "No date"} <span>${same}</span></h3><div class="ga-grid">`; }
    h += _galTile(r, n);
  });
  if(h) h += "</div></section>";
  else h = `<div class="ga-empty"><i aria-hidden="true">\u{1F4F7}</i><b>${_galWhere() ? "No photos here yet" : "No photos yet"}</b><span>Photos added to a Daily Log entry appear here by themselves, under the site the entry names.</span></div>`;
  if(L.length > G.show) h += `<button type="button" class="btn btn-secondary ga-more" onclick="_gal.show+=${GAL_PAGE * 2};galPaint()">Show more (${L.length - G.show} left)</button>`;
  if(!isClient() && !isHR()) h += `<p class="ga-note">The Work Log photos here are those of your own entries.</p>`;
  if(wait) h += `<p class="ga-note">Older entries are still loading, so older photos may be missing. <button type="button" class="ga-lk" onclick="galReload()">Look again</button></p>`;
  if(qh) h += `<p class="ga-note">Photos of QHSE records are not on this list yet. <button type="button" class="ga-lk" onclick="galQhse(this)">Add them</button></p>`;
  bd.innerHTML = h;
  _galLocal();
}
// A photo taken on a drawing, if this phone has it already: shown small, never fetched here
async function _galLocal(){
  const G = _gal; if(!G || typeof _dwIdb === "undefined") return;
  for(const r of G.list.slice(0, G.show)){
    if(_gal !== G) return;
    if(r.k !== "drawings" || r.th || r.tried) continue;
    r.tried = true;
    try{ const s = await _dwIdb.get(r.img.fid); if(typeof s === "string") await _galThumb(r, s); }catch(e){}
  }
}
async function _galThumb(r, full){
  try{ r.th = await phThumb(full, 360, 0.62); }catch(e){ return; }
  if(!r.th || !_gal) return;
  const n = _gal.list ? _gal.list.indexOf(r) : -1, b = n < 0 ? null : document.querySelector(`#gaBd .ga-th[data-n="${n}"]`);
  if(b){ b.outerHTML = _galTile(r, n); }
}
async function galQhse(btn){
  if(btn) btn.disabled = true;
  if(typeof needPart === "function" && !await needPart("qhse")){ if(btn) btn.disabled = false; return; }   // v347: it can be tapped again
  if(typeof subscribeQhse === "function") subscribeQhse();
  for(let i = 0; i < 40 && !Array.isArray(state.qhse); i++) await new Promise(r => setTimeout(r, 250));
  if(!Array.isArray(state.qhse)) toast("QHSE records could not be read now");
  galReload();
}
// The full picture of a tile: from the photo store, from the drawing's files, or the one it already has
async function galFull(r){
  if(r.k === "drawings"){ const s = await dwFileGet(r.img.fid, r.img.parts); if(s && !r.th) _galThumb(r, s); return s || ""; }
  return await phFull(r.img);                                    // empty when only the small copy can be had
}
function _galCap(r){
  return {title:[r.ps.join(", "), r.sites.join(", ") || r.areas.join(", ")].filter(Boolean).join(" \u00B7 ") || "Photo", sub:[r.date ? fmtDate(r.date) : "", r.by, r.text].filter(Boolean).join(" \u00B7 "),
    file:["girek", _gal && _gal.site !== "\u2014" && _gal.site || r.ps[0], r.date].filter(Boolean).join("-")};
}
function galView(n){
  const G = _gal; if(!G) return;
  phOpen(G.list.map(r => ({...r.img, caption:phCap(r.img), cap:_galCap(r), ...(r.k === "drawings" ? {data:r.th || "", get:() => galFull(r)} : {})})), n, {title:"Site photo"});
}

// ── Before and after ──────────────────────────────────────────────────────
function galCompare(a, b){
  const G = _gal; if(!G || !G.list || G.list.length < 2) return;
  G.cmp = {a:a == null ? G.list.length - 1 : a, b:b == null ? 0 : b, side:"b", mode:"slide", x:50, im:{}, run:0};
  galPaint();
}
function _galCmpPaint(){
  const G = _gal, C = G.cmp, bd = document.getElementById("gaBd"), ctl = document.getElementById("gaCtl");
  document.getElementById("gaT").textContent = "Before and after";
  document.getElementById("gaS").textContent = _galWhere() || "Every project";
  ctl.hidden = true; ctl.innerHTML = ""; document.getElementById("gaCb").hidden = true;
  const L = G.list, near = L.length > 240 ? 240 : L.length;
  bd.innerHTML = `<div class="ga-cmp" id="gaCmp" data-mode="${C.mode}" style="--x:${C.x}%">
      <figure class="ga-a"><img alt="Before"><figcaption></figcaption></figure><figure class="ga-b"><img alt="After"><figcaption></figcaption></figure>
      <span class="ga-line" aria-hidden="true"></span><input type="range" min="0" max="100" value="${C.x}" aria-label="Slide between before and after" oninput="galSlide(this.value)"></div>
    <div class="ga-cb"><div class="ga-seg" role="group" aria-label="How to compare">${[["slide", "Slider"], ["side", "Side by side"]].map(([k, lb]) => `<button type="button" aria-pressed="${C.mode === k}" onclick="galMode('${k}')">${lb}</button>`).join("")}</div>
      <button type="button" class="btn btn-sm btn-secondary" onclick="galSave()">\u2B07 Save the picture</button><button type="button" class="btn btn-sm btn-secondary" onclick="galSave(true)">\u2197 Share</button></div>
    <div class="ga-pick"><div class="ga-seg" role="group" aria-label="Which photo to change">${[["a", "Before"], ["b", "After"]].map(([k, lb]) => `<button type="button" data-s="${k}" aria-pressed="${C.side === k}" onclick="galSide('${k}')">${lb}<span id="gaD${k}"></span></button>`).join("")}</div>
      <div class="ga-strip" id="gaStrip">${L.slice().reverse().slice(0, near).map(r => _galTile(r, L.indexOf(r)).replace(/galView\(/, "galPut(")).join("")}</div>
      <p class="ga-note">Oldest first. Tap Before or After, then the photo to put there.${L.length > near ? ` The strip holds the oldest ${near}; choose a site to see fewer.` : ""}</p></div>`;
  _galCmpLoad("a"); _galCmpLoad("b");
}
function galSlide(v){ const C = _gal && _gal.cmp, el = document.getElementById("gaCmp"); if(C && el){ C.x = Number(v) || 0; el.style.setProperty("--x", C.x + "%"); } }
function galMode(m){ const C = _gal && _gal.cmp, el = document.getElementById("gaCmp"); if(!C || !el) return; C.mode = m; C.set = true; el.setAttribute("data-mode", m); document.querySelectorAll(".ga-cb .ga-seg button").forEach((b, i) => b.setAttribute("aria-pressed", String((i ? "side" : "slide") === m))); }
function galSide(s){ const C = _gal && _gal.cmp; if(!C) return; C.side = s; _galMarks(true); }
function galPut(n){ const C = _gal && _gal.cmp; if(!C) return; C[C.side] = n; _galCmpLoad(C.side); }
function _galMarks(go){
  const G = _gal, C = G && G.cmp; if(!C) return;
  document.querySelectorAll(".ga-pick .ga-seg button").forEach(b => b.setAttribute("aria-pressed", String(b.getAttribute("data-s") === C.side)));
  ["a", "b"].forEach(s => { const e = document.getElementById("gaD" + s), r = G.list[C[s]]; if(e) e.textContent = r && r.date ? fmtDate(r.date) : ""; });
  document.querySelectorAll("#gaStrip .ga-th").forEach(b => { const n = Number(b.getAttribute("data-n")); b.classList.toggle("is-a", n === C.a); b.classList.toggle("is-b", n === C.b); });
  if(go){ const t = document.querySelector(`#gaStrip .ga-th[data-n="${C[C.side]}"]`), s = document.getElementById("gaStrip"); if(t && s) s.scrollLeft = t.offsetLeft - s.clientWidth / 2 + t.offsetWidth / 2; }
}
async function _galCmpLoad(side){
  const G = _gal, C = G && G.cmp; if(!C) return;
  const r = G.list[C[side]], fig = document.querySelector("#gaCmp .ga-" + side); if(!r || !fig) return;
  const img = fig.querySelector("img"), cap = fig.querySelector("figcaption"), who = side === "a" ? "Before" : "After", run = ++C.run;
  C["r" + side] = run; C.im[side] = null;
  const say = t => { cap.textContent = [who, r.date ? fmtDate(r.date) : "", t, t ? "" : _galCut(phCap(r.img), 90)].filter(Boolean).join(" \u00B7 "); };
  const small = r.th || phSrc(r.img); if(small) img.src = small; else img.removeAttribute("src");
  fig.classList.add("wait"); say("loading\u2026"); _galMarks(true);
  let full = "", bad = ""; try{ full = await galFull(r); }catch(e){ bad = isOffline() ? "not on this phone yet" : "could not be loaded"; }
  if(_gal !== G || G.cmp !== C || C["r" + side] !== run) return;
  if(full && full !== small) await new Promise(ok => { img.onload = img.onerror = () => ok(); img.src = full; });
  else if(full) try{ await img.decode(); }catch(e){}
  if(_gal !== G || G.cmp !== C || C["r" + side] !== run) return;
  img.onload = img.onerror = null; fig.classList.remove("wait"); say(full ? "" : small ? "small copy" : bad || "could not be read");
  if(full || small) C.im[side] = {el:img, r};
  // one upright and one lying photo cannot share a slider: beside each other, unless the person chose
  const A = C.im.a && C.im.a.el, B = C.im.b && C.im.b.el;
  if(A && B && A.naturalWidth && B.naturalWidth){
    const ra = A.naturalWidth / A.naturalHeight, rb = B.naturalWidth / B.naturalHeight, el = document.getElementById("gaCmp");
    el.style.setProperty("--r", String(Math.max(0.6, Math.min(1.9, Math.max(ra, rb)))));
    if(!C.set){ const m = (ra > 1) === (rb > 1) ? "slide" : "side"; if(m !== C.mode){ galMode(m); C.set = false; } }
  }
}
// One picture with both, dated: for a report or a message
async function galSave(share){
  const G = _gal, C = G && G.cmp; if(!C) return;
  if(!C.im.a || !C.im.b) return toast("One moment, the photos are still loading");
  try{
    const W = 2000, P = 40, w = (W - P * 3) / 2, one = s => { const e = C.im[s].el; return {e, r:C.im[s].r, w:e.naturalWidth, h:e.naturalHeight}; }, A = one("a"), B = one("b");
    const h = Math.round(Math.min(1500, Math.max(w * A.h / A.w, w * B.h / B.w))), top = 118, cv = document.createElement("canvas"); cv.width = W;
    // v348: the comment of each photo under it
    const F = "'Segoe UI',Roboto,'Noto Sans Arabic',Tahoma,Arial,sans-serif", x = cv.getContext("2d"), cf = "400 30px " + F, cl = [A, B].map(q => phCapLines(x, phCap(q.r.img), w, cf, 6)), n = Math.max(cl[0].length, cl[1].length);
    cv.height = top + 74 + h + P + (n ? n * 44 + 18 : 0);
    x.fillStyle = "#fff"; x.fillRect(0, 0, W, cv.height);
    const text = (t, X, Y, f, c, max) => { x.font = f; x.fillStyle = c; x.textAlign = "left"; x.textBaseline = "alphabetic"; let s = String(t); while(s.length > 4 && x.measureText(s).width > max) s = s.slice(0, -2).trimEnd() + "\u2026"; x.fillText(s, X, Y); };
    const rs = [A.r, B.r], sameP = rs[0].ps[0] === rs[1].ps[0] ? rs[0].ps[0] : "", s0 = rs[0].sites.join(", "), s1 = rs[1].sites.join(", ");
    text(_galWhere().replace(" \u203A no site written", "") || [sameP, s0 === s1 ? s0 : ""].filter(Boolean).join(" \u203A ") || "Before and after", P, 78, "700 46px " + F, "#0F2347", W - P * 2);
    x.fillStyle = "#C9A84C"; x.fillRect(P, 98, W - P * 2, 5);
    [[A, "Before", P], [B, "After", P * 2 + w]].forEach(([q, lb, X], s) => {
      text([lb, q.r.date ? fmtDate(q.r.date) : ""].filter(Boolean).join("  \u00B7  "), X, top + 48, "700 34px " + F, "#1B3A6B", w);
      const k = Math.min(w / q.w, h / q.h), dw = q.w * k, dh = q.h * k; x.fillStyle = "#EEF2F7"; x.fillRect(X, top + 74, w, h);
      x.drawImage(q.e, X + (w - dw) / 2, top + 74 + (h - dh) / 2, dw, dh);
      phCapDraw(x, cl[s], X, top + 74 + h + 48, w, 44, cf, "#1A1A2E");
    });
    const blob = await new Promise(ok => cv.toBlob(ok, "image/jpeg", 0.88)); if(!blob) throw new Error("no picture");
    const name = ["girek-before-after", G.proj, G.site !== "\u2014" && G.site, rs[0].date, rs[1].date].map(s => String(s || "").replace(/[^\w.\-]+/g, "_").replace(/^_+|_+$/g, "")).filter(Boolean).join("-").slice(0, 110) + ".jpg";
    if(share){ try{ const f = new File([blob], name, {type:"image/jpeg"}); if(navigator.canShare && navigator.canShare({files:[f]})) return await navigator.share({files:[f]}); }catch(e){ if(e && e.name === "AbortError") return; } }
    const a = document.createElement("a"), u = URL.createObjectURL(blob); a.href = u; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 8000);
    toast("Picture saved \u2713");
  }catch(e){ console.warn("before/after:", e); toast("\u26a0 The picture could not be made"); }
}

// ═══════════════════════════════════════════════════════════════════════════
//  3 · LAST OPENED
//  Only a kind and an id are kept, on this phone. The name is read from the
//  record itself each time, so a renamed record shows its present name, and one
//  that was deleted or is no longer open to the person is not in the list.
// ═══════════════════════════════════════════════════════════════════════════
const SEEN_MAX = 40, SEEN_SHOW = 10;
const SEEN_FORM = {quo:"quotes", var:"variations", exp:"expenses", inv:"invoices", adv:"advances", exr:"expenseReports", veh:"vehicles", risk:"risks"};
const SEEN_MORE = {
  daily:{ic:"\u{1F527}", lb:"Work entry", tab:"Daily Log", rows:() => visibleRows(state.daily || []), title:r => [r.entryNo ? formatEntryNo(r.entryNo) : "", r.project].filter(Boolean).join(" \u00B7 ") || "Entry", sub:r => [r.employee, r.date && fmtDate(r.date)].filter(Boolean).join(" \u00B7 ")},
  drawings:{ic:"\u{1F4D0}", lb:"Drawing", tab:"Drawings", rows:() => typeof dwCanView === "function" && dwCanView() ? state.drawings || [] : [], title:r => dwTitleOf(r), sub:r => [r.sheetNo, r.project, r.rev && "Rev " + r.rev].filter(Boolean).join(" \u00B7 ")},
  qhse:{ic:"\u{1F9BA}", lb:"QHSE", tab:"QHSE", rows:() => Array.isArray(state.qhse) ? state.qhse : [], title:r => r.title || r.ref || (typeof qhKind === "function" && qhKind(r.kind) || {}).lb || "QHSE record", sub:r => [r.ref, r.project, r.date && fmtDate(r.date)].filter(Boolean).join(" \u00B7 ")},
  vehicles:{ic:"\u{1F697}", lb:"Vehicle", tab:"Vehicles", rows:() => state.vehicles || [], title:r => r.name || r.plate || "Vehicle", sub:r => [r.plate, r.make, r.model].filter(Boolean).join(" \u00B7 "), open:"vehEdit"},
  risks:{ic:"\u26A0\uFE0F", lb:"Risk", tab:"Risks", rows:() => state.risks || [], title:r => r.title || r.desc || "Risk", sub:r => [r.project, r.status].filter(Boolean).join(" \u00B7 "), open:"riskEdit"},
  people:{ic:"\u{1F464}", lb:"Employee", tab:"", rows:() => null}
};
function seenAdd(k, id){
  try{
    const key = SEEN_FORM[k] || k; if(!id || isClient()) return;
    if(!SEEN_MORE[key] && !GS_SOURCES.some(S => S.key === key)) return;
    const L = Array.isArray(homeGet("seen")) ? homeGet("seen") : [], v = String(id);
    homeSet("seen", [{k:key, id:v, at:Date.now()}].concat(L.filter(x => x && !(x.k === key && x.id === v))).slice(0, SEEN_MAX));
  }catch(e){}
}
// A profile page is headed by a name, a record by its id: keep the record.
function seenProfile(kind, id){
  const n = String(id == null ? "" : id).trim(); if(!n) return;
  if(kind === "employee") return seenAdd("people", n);
  if(kind === "device") return seenAdd("devices", n);
  const col = kind === "project" ? "projects" : kind === "client" ? "clients" : "", r = col && (state[col] || []).find(x => String(x.name || "").trim() === n);
  if(r) seenAdd(col, r.id);
}
function _seenAgo(at){
  const m = Math.round((Date.now() - at) / 60000);
  return m < 1 ? "now" : m < 60 ? m + " min ago" : m < 1440 ? Math.floor(m / 60) + " h ago" : m < 2880 ? "yesterday" : m < 14400 ? Math.floor(m / 1440) + " days ago" : new Date(at).toLocaleDateString("en-GB", {day:"numeric", month:"short"});
}
function seenList(max){
  if(isClient()) return [];
  const L = homeGet("seen"), out = [], src = gsSources(); if(!Array.isArray(L)) return out;
  for(const x of L){
    if(out.length >= (max || SEEN_SHOW)) break;
    if(!x || !x.id) continue;
    try{
      if(x.k === "people"){
        const there = (state.users || []).some(u => String(u.employeeName || u.name || "").trim() === x.id) || (state.nametagEmployees || []).some(u => String(u.name || "").trim() === x.id);
        if(there && pfPerson(x.id)) out.push({...x, ic:SEEN_MORE.people.ic, lb:"Employee", t:x.id, s:""});
        continue;
      }
      const M = SEEN_MORE[x.k], S = M || src.find(s => s.key === x.k); if(!S) continue;
      if(M ? !_homeCan(M.tab) : x.k === "expenseReports" && typeof _exrOwnOnly === "function" && _exrOwnOnly() && !_exrIsMine((state.expenseReports || []).find(r => r.id === x.id) || {})) continue;
      const r = (M ? M.rows() : state[S.key] || []).find(r => String(r.id) === x.id);
      if(!r || (!M && !_gsRowOK(S, r))) continue;
      out.push({...x, ic:S.ic, lb:S.lb, t:String(S.title(r) || "\u2014"), s:String(S.sub(r) || "")});
    }catch(e){}
  }
  return out;
}
function seenHTML(){
  const L = seenList(SEEN_SHOW); if(!L.length) return "";
  return `<div class="hx-sh"><b>Last opened</b><button type="button" onclick="seenClear()">Clear</button></div>` + L.map(x => `<button type="button" class="gs-row" onclick="seenGo(${jsArg(x.k)},${jsArg(x.id)})">
      <span class="gs-ic" aria-hidden="true">${x.ic}</span><span class="gs-txt"><span class="gs-t">${escapeHtml(x.t)}</span><span class="gs-s">${escapeHtml([_seenAgo(x.at), x.s].filter(Boolean).join(" \u00B7 "))}</span></span><span class="gs-tag">${escapeHtml(x.lb)}</span></button>`).join("");
}
function seenClear(){ homeSet("seen", null); const b = document.getElementById("gsResults"); if(b) b.innerHTML = gsResultsHTML(); }
function seenGo(k, id){
  if(k === "people") return openProfile("employee", id);
  const M = SEEN_MORE[k]; if(!M) return gsGo(k, id);
  window._gsOpen = false; window._gsQ = "";
  if(k === "drawings"){ render(); return dwOpen(id); }
  window._profile = null; switchTab(M.tab);
  const fn = k === "daily" ? "viewResolution" : k === "qhse" ? "qhOpen" : M.open; let n = 0;
  (function go(){ if(typeof window[fn] === "function"){ try{ window[fn](id); }catch(e){ console.warn(e); } } else if(++n < 24) setTimeout(go, 200); })();
}

// ═══════════════════════════════════════════════════════════════════════════
//  4 · THE BOTTOM BAR
//  Four places: a section (it opens on its first screen) or one screen. A
//  section that is not on the bar stays under More, so nothing becomes out of
//  reach. A screen the person loses leaves the bar by itself.
// ═══════════════════════════════════════════════════════════════════════════
const NAV_GLY = {
  "Filters":'<path d="M4 5h16l-6.2 7.4V19l-3.6-2v-4.6z"/>',
  "Daily Log":'<path d="M14.6 6.3a3.8 3.8 0 0 0-5 4.7L4 16.6 7.4 20l5.6-5.6a3.8 3.8 0 0 0 4.7-5l-2.5 2.5-2.6-.5-.5-2.6z"/>',
  "Board":'<rect x="3.5" y="4" width="4.6" height="16" rx="1.4"/><rect x="9.7" y="4" width="4.6" height="10" rx="1.4"/><rect x="15.9" y="4" width="4.6" height="13" rx="1.4"/>',
  "Approvals":'<circle cx="12" cy="12" r="8.6"/><path d="M8.2 12.3l2.6 2.6 5-5.4"/>',
  "Overtime":'<circle cx="12" cy="13" r="7.6"/><path d="M12 8.8V13l2.8 1.8"/><path d="M4.4 5.6 7 3.6M19.6 5.6 17 3.6"/>',
  "Travel":'<path d="M3.6 13.8 20.4 5l-5.2 15-3.4-6.2z"/><path d="M11.8 13.8 20.4 5"/>',
  "Leaves":'<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M8.4 3v4M15.6 3v4"/><path d="M9.6 15h4.8"/>',
  "My Tasks":'<path d="M10 6h10M10 12h10M10 18h10"/><path d="M3.6 6l1.5 1.5L7.6 5M3.6 12l1.5 1.5L7.6 11M3.6 18l1.5 1.5L7.6 17"/>',
  "HR Report":'<circle cx="9" cy="8.4" r="3.2"/><path d="M3.6 19.6c.4-3 2.4-4.8 5.4-4.8s5 1.8 5.4 4.8"/><path d="M17 20v-6M20.4 20V9.4"/>',
  "Daily Log Report":'<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 17v-3M12 17v-5.4M15 17v-2"/>',
  "Reports":'<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 12.6h6M9 16.6h6"/>',
  "Technical Report":'<path d="M9 3.6h6v3H9z"/><rect x="5" y="5" width="14" height="16" rx="2"/><path d="M8.6 13.4l2.2 2.2 4.6-4.8"/>',
  "Finance Report":'<path d="M6 3.6h12v17l-3-1.8-3 1.8-3-1.8-3 1.8z"/><path d="M9.4 8.6h5.2M9.4 12.6h5.2"/>',
  "Analytics":'<path d="M12 3.6a8.4 8.4 0 1 0 8.4 8.4H12z"/><path d="M15.4 3.9a8.4 8.4 0 0 1 4.7 4.7h-4.7z"/>',
  "Executive":'<path d="M4 18.6h16M5 15.4 3.8 7.6l4.6 3.2L12 5l3.6 5.8 4.6-3.2L19 15.4z"/>',
  "Branches":'<circle cx="6" cy="5.6" r="2.2"/><circle cx="6" cy="18.4" r="2.2"/><circle cx="18" cy="8.6" r="2.2"/><path d="M6 7.8v8.4M18 10.8c0 3.4-4.2 3.4-7.4 4"/>',
  "Departments":'<rect x="9" y="3.6" width="6" height="4.6" rx="1.2"/><rect x="3" y="15.8" width="6" height="4.6" rx="1.2"/><rect x="15" y="15.8" width="6" height="4.6" rx="1.2"/><path d="M12 8.2V12M6 15.8V12h12v3.8"/>',
  "Locations":'<path d="M12 21s6.8-6.4 6.8-11.2A6.8 6.8 0 0 0 5.2 9.8C5.2 14.6 12 21 12 21z"/><circle cx="12" cy="9.8" r="2.4"/>',
  "Projects":'<path d="M4 20.4h16M6 20.4V5.6L13 3v17.4M13 8.6l5 2v9.8M9 9.2v.01M9 13v.01M9 16.8v.01"/>',
  "Assets":'<rect x="3.6" y="4.6" width="16.8" height="11.4" rx="1.8"/><path d="M9 20h6M12 16v4"/>',
  "Drawings":'<path d="M4 20V5.4L18.6 20z"/><path d="M8 16.2v-3.4l3.4 3.4z"/><path d="M13 4h7v7"/>',
  "Maintenance":'<path d="M14.6 6.3a3.8 3.8 0 0 0-5 4.7L4 16.6 7.4 20l5.6-5.6a3.8 3.8 0 0 0 4.7-5l-2.5 2.5-2.6-.5-.5-2.6z"/><path d="M17 16.4v4M15 18.4h4"/>',
  "Finance":'<rect x="3" y="6" width="18" height="12" rx="2"/><circle cx="12" cy="12" r="2.6"/><path d="M6.4 9.4v.01M17.6 14.6v.01"/>',
  "Dispatch":'<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M8.4 3v4M15.6 3v4M8 14h3M13 14h3M8 17h3"/>',
  "Incidents":'<path d="M12 4 2.8 19.6h18.4z"/><path d="M12 10v4.4M12 17v.01"/>',
  "Risks":'<path d="M12 3.4 5 6v5.2c0 4.4 2.9 7.8 7 9.4 4.1-1.6 7-5 7-9.4V6z"/><path d="M12 8.6v4M12 15.4v.01"/>',
  "QHSE":'<path d="M12 3.4 5 6v5.2c0 4.4 2.9 7.8 7 9.4 4.1-1.6 7-5 7-9.4V6z"/><path d="M8.9 12l2.2 2.2 4-4.4"/>',
  "Vehicles":'<path d="M3.4 16.4v-3.6l2-5.2A2 2 0 0 1 7.2 6.4h9.6a2 2 0 0 1 1.8 1.2l2 5.2v3.6z"/><circle cx="7.4" cy="16.8" r="1.8"/><circle cx="16.6" cy="16.8" r="1.8"/><path d="M4.4 11.8h15.2"/>',
  "Clients":'<circle cx="9" cy="8" r="3.3"/><path d="M3.5 20c.4-3 2.6-5 5.5-5s5.1 2 5.5 5"/><path d="M15.5 5.4a3.3 3.3 0 0 1 0 5.9M17.8 15.4c1.7.9 2.6 2.5 2.7 4.6"/>',
  "Requests":'<rect x="3.4" y="5.4" width="17.2" height="13.2" rx="2"/><path d="M4 7l8 6 8-6"/>'
};
const NAV_SHORT = {"Technical Report":"Technical", "Daily Log Report":"Log report", "Finance Report":"Finance rep.", "HR Report":"HR report", "Reports":"Documents", "Departments":"Departm.", "Maintenance":"Maint."};
function navShown(){ return !isClient() && document.body.classList.contains("has-bnav") && innerWidth <= 860; }
function navPool(all){
  const out = all.map(g => ({k:"g:" + g.id, lb:g.label, full:g.label, g:g.id, sec:true, note:g.children.length > 1 ? `${g.children.length} screens, opens on ${g.children[0]}` : "", svg:NAV_ICONS[g.id] || ""}));
  all.filter(g => g.id !== "Settings" && g.children.length > 1).forEach(g => g.children.forEach(t => out.push({k:"t:" + t, lb:NAV_SHORT[t] || t, full:t === "Clients" ? "Clients list" : t === "Reports" ? "Reports (documents)" : t, g:g.id, tab:t, note:"in " + g.label, svg:NAV_GLY[t] ? _svg(NAV_GLY[t]) : NAV_ICONS[g.id] || ""})));
  return out;
}
const NAV_MAX = 4;
function navKeys(all){
  const def = all.slice(0, NAV_MAX).map(g => "g:" + g.id), want = homeGet("nav");
  if(!Array.isArray(want) || !want.length) return def;
  const pool = new Set(navPool(all).map(x => x.k)), out = [...new Set(want)].filter(k => pool.has(k)).slice(0, NAV_MAX);
  def.forEach(k => { if(out.length < Math.min(NAV_MAX, want.length) && !out.includes(k)) out.push(k); });      // a screen taken away leaves its place to a section
  return out;
}
// What renderBottomNav draws: the chosen ones, and the sections left for More
function navPick(all){
  const pool = navPool(all), K = navKeys(all), main = K.map(k => pool.find(x => x.k === k)).filter(Boolean);
  return {main, rest:all.filter(g => !K.includes("g:" + g.id))};
}
function navOn(main){ const t = main.find(x => x.tab === state.tab); if(t) return t.k; const g = groupOfTab(state.tab), s = main.find(x => x.sec && x.g === g); return s ? s.k : ""; }
function navGo(k){ if(String(k).slice(0, 2) === "t:") switchTab(k.slice(2)); else switchGroup(k.slice(2)); }
// Another screen of the same section was opened: only the marking changes.
function navMark(){
  const el = document.getElementById("bottomNav"); if(!el || !el.querySelector("[data-nav]")) return;
  const on = navOn(navPick(getVisibleGroups() || []).main);
  el.querySelectorAll("[data-nav]").forEach(b => b.classList.toggle("on", b.getAttribute("data-nav") === on));
  const m = document.getElementById("bnavMore"); if(m) m.classList.toggle("on", !on);
}
const _homeNo = () => toast("\u26a0 This phone has no room left to keep your choice");
function _navSay(K){ if(!homeSet("nav", K)) _homeNo(); renderBottomNav(); homeSheetFill(_navEditHTML()); }
function _navEditHTML(){
  const all = getVisibleGroups() || [], P = navPick(all), pool = navPool(all), K = P.main.map(x => x.k), full = K.length >= NAV_MAX;
  const ic = x => `<span class="nb-ic" aria-hidden="true">${x.svg}</span>`, tx = x => `<span class="nb-tx"><b>${escapeHtml(x.full)}</b>${x.note ? `<span>${escapeHtml(x.note)}</span>` : ""}</span>`;
  const on = P.main.map((x, i) => `<div class="nb-row">${ic(x)}${tx(x)}<span class="nb-bt">
      <button type="button" data-f="u${x.k}" onclick="navMove(${i},-1)" ${i ? "" : "disabled"} aria-label="Move ${escapeHtml(x.full)} to the left">\u25B2</button><button type="button" data-f="d${x.k}" onclick="navMove(${i},1)" ${i < K.length - 1 ? "" : "disabled"} aria-label="Move ${escapeHtml(x.full)} to the right">\u25BC</button>
      <button type="button" class="nb-off" data-f="t${x.k}" onclick="navTake(${jsArg(x.k)})" ${K.length > 1 ? "" : "disabled"} aria-label="Take ${escapeHtml(x.full)} off the bar">\u2715</button></span></div>`).join("");
  const add = L => L.map(x => `<button type="button" class="nb-row nb-add" data-f="t${x.k}" onclick="navPut(${jsArg(x.k)})" ${full ? "disabled" : ""}>${ic(x)}${tx(x)}<span class="nb-plus" aria-hidden="true">+</span></button>`).join("");
  const left = pool.filter(x => !K.includes(x.k)), secs = left.filter(x => x.sec), tabs = left.filter(x => !x.sec);
  return `<p class="hx-note">From left to right. What is not here stays under More.</p>${on}
    <div class="hx-sh"><b>${full ? "To add one, take one off first" : `Room for ${NAV_MAX - K.length} more`}</b></div>${add(secs)}${tabs.length ? `<div class="hx-sh"><b>One screen</b></div>${add(tabs)}` : ""}`;
}
function navEdit(){
  if(isClient()) return;
  homeClose(() => homeSheet("The bottom bar", _navEditHTML(), `<button type="button" class="btn btn-ghost" onclick="navReset()">Default</button><button type="button" class="btn btn-primary" onclick="homeClose()">Done</button>`));
}
function _navK(){ return navKeys(getVisibleGroups() || []); }
function navMove(i, d){ const K = _navK(), j = i + d; if(j < 0 || j >= K.length) return; [K[i], K[j]] = [K[j], K[i]]; _navSay(K); }
function navTake(k){ const K = _navK().filter(x => x !== k); if(K.length) _navSay(K); }
function navPut(k){ const K = _navK(); if(K.length >= NAV_MAX || K.includes(k)) return; _navSay(K.concat(k)); }
function navReset(){ homeSet("nav", null); renderBottomNav(); homeSheetFill(_navEditHTML()); toast("The bottom bar is back to its default"); }

// ═══════════════════════════════════════════════════════════════════════════
//  5 · THE DASHBOARD
//  The same cards in the person's own order. A card put away is not worked out
//  either. The greeting cannot be put away: it says what is waiting on them.
// ═══════════════════════════════════════════════════════════════════════════
const DASH_CARDS = {place:["The site you are at", "Shows when this phone is inside a registered site"], hero:["Greeting and what needs you", "Always shown: it holds your alerts"], myday:["My day", ""], kpi:["Hours, overtime, travel, per diem", ""],
  money:["Business health", ""], stalled:["Stalled work items", "Opens here when you tap its alert"], field:["Today in the field", ""], projects:["Project health", ""], devices:["Repeat offenders", "The devices with the most incidents"], hours:["Employee hours distribution", ""], depts:["Department performance", ""]};
const DASH_KEEP = ["hero", "stalled"];                          // alerts, and what a tap on one of them opens
let _dash = null;                                                // what the last Dashboard was made of
function dashOrder(def){
  const p = homeGet("dash") || {}, out = (Array.isArray(p.order) ? p.order : []).filter((k, i, a) => def.includes(k) && a.indexOf(k) === i);
  def.forEach((k, i) => {                                        // a card added by a later version goes where that version puts it
    if(out.includes(k)) return;
    let at = 0; for(let j = i - 1; j >= 0; j--){ const x = out.indexOf(def[j]); if(x >= 0){ at = x + 1; break; } }
    out.splice(at, 0, k);
  });
  return {order:out, hide:(Array.isArray(p.hide) ? p.hide : []).filter(k => def.includes(k) && !DASH_KEEP.includes(k))};
}
function dashCompose(blocks, def){
  const D = dashOrder(def), none = [];
  const h = D.order.map(k => {
    if(D.hide.includes(k)) return "";
    let x = ""; try{ x = blocks[k]() || ""; }catch(e){ console.error("dash block " + k, e); }
    if(!x) none.push(k); return x;
  }).join("");
  _dash = {def, none};
  const n = D.hide.length;
  return h + `<div class="da-foot"><button type="button" class="btn btn-sm btn-ghost" onclick="dashEdit()">\u2195 Arrange this screen</button>${n ? `<span>${n} card${n === 1 ? "" : "s"} put away</span>` : ""}</div>`;
}
function _dashEditHTML(){
  const D = dashOrder(_dash.def);
  return `<p class="hx-note">The Dashboard behind this list changes as you go. It is your own arrangement, on this phone.</p>` + D.order.map((k, i) => {
    const c = DASH_CARDS[k] || [k, ""], off = D.hide.includes(k), note = off ? "Put away" : _dash.none.includes(k) ? (c[1] || "Nothing to show just now") : c[1];
    return `<div class="nb-row${off ? " is-off" : ""}"><span class="nb-tx"><b>${escapeHtml(c[0])}</b>${note ? `<span>${escapeHtml(note)}</span>` : ""}</span><span class="nb-bt">
      <button type="button" data-f="u${k}" onclick="dashMove(${i},-1)" ${i ? "" : "disabled"} aria-label="Move ${escapeHtml(c[0])} up">\u25B2</button><button type="button" data-f="d${k}" onclick="dashMove(${i},1)" ${i < D.order.length - 1 ? "" : "disabled"} aria-label="Move ${escapeHtml(c[0])} down">\u25BC</button>
      ${DASH_KEEP.includes(k) ? `<span class="nb-eye nb-keep">Always</span>` : `<button type="button" class="nb-eye" data-f="t${k}" onclick="dashShow('${k}')" aria-pressed="${!off}" aria-label="${off ? "Show" : "Put away"} ${escapeHtml(c[0])}">${off ? "Show" : "Hide"}</button>`}</span></div>`;
  }).join("");
}
function dashEdit(){
  if(!_dash || state.tab !== "Dashboard") switchTab("Dashboard");
  if(!_dash) return;
  homeClose(() => homeSheet("Arrange the Dashboard", _dashEditHTML(), `<button type="button" class="btn btn-ghost" onclick="dashReset()">Default order</button><button type="button" class="btn btn-primary" onclick="homeClose()">Done</button>`));
}
function _dashSave(D){ if(!homeSet("dash", D)) _homeNo(); render(); homeSheetFill(_dashEditHTML()); }
function dashMove(i, d){ const D = dashOrder(_dash.def), j = i + d; if(j < 0 || j >= D.order.length) return; [D.order[i], D.order[j]] = [D.order[j], D.order[i]]; _dashSave(D); }
function dashShow(k){ const D = dashOrder(_dash.def); D.hide = D.hide.includes(k) ? D.hide.filter(x => x !== k) : D.hide.concat(k); _dashSave(D); }
function dashReset(){ homeSet("dash", null); render(); homeSheetFill(_dashEditHTML()); toast("The Dashboard is back to its default order"); }

// Settings, This Device: the way back to all of it
function homeSettingsHTML(){
  if(isClient()) return "";
  const b = (fn, lb) => `<button type="button" class="btn btn-sm btn-secondary" onclick="${fn}">${lb}</button>`;
  return `<div class="card"><div class="sec-hdr">\u{1F3E0} Your home screen</div>
    <p style="font-size:11px;color:var(--muted);line-height:1.7;margin-bottom:10px">What a version brought, the four buttons of the bottom bar, and the cards of the Dashboard in your order. Kept on this phone, for your account only.</p>
    <div style="display:flex;gap:8px;flex-wrap:wrap">${b("newsOpen()", "\u2728 What's new")}${b("navEdit()", "Bottom bar")}${b("dashEdit()", "Dashboard cards")}</div></div>`;
}
Object.assign(window, {homeClose, homeSheet, homeLayer, homeGo, homeGet, homeSet, homeSettingsHTML, HOME_NEWS, newsCardHTML, newsOpen, newsOK, newsGo, newsOf, newsSeen, newsSites, galOpen, galBack, galSet, galPaint, galReload, galView, galCompare, galSlide, galMode, galSide, galPut, galSave, galQhse, galCount, galCan, galRows,
  seenAdd, seenProfile, seenList, seenHTML, seenClear, seenGo, navPick, navOn, navGo, navMark, navEdit, navMove, navTake, navPut, navReset, navShown, dashCompose, dashOrder, dashEdit, dashMove, dashShow, dashReset});
