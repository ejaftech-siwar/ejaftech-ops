# Girêk — release notes

Newest first. One entry per version.

## Keeping several Claude chats in step
More than one Claude chat may work on this repository. The chats cannot see each
other, so this file and the repository itself are how they stay in step.

1. Before any work, read the newest commit on `main` and the top entry of this
   file. Build the next version on top of what is on `main`, never on a copy
   kept from an earlier chat.
2. Only one chat changes the code at a time. The next version number is the one
   after the top entry here, whichever chat builds it.
3. Every version adds its entry here in the same package: what changed, the files
   it touched, and anything known to be unfinished or unchecked.
   `node audit-package.js` fails when the current version has no entry.
4. A review that finds a problem in the version on `main` writes it down under
   that version's "Known limits" (or in the next version's entry when it is fixed).

---

## v389 — 2027-01-02
Built on v388. No new rule, no new APK, no new file of the app.

### Why
Drawings could be deleted one at a time only: the menu of a card, Delete, a question, and the same again for the next one. Since v388 one PDF can become many drawings, so there are more of them to clear away.

### Several drawings at once (27, 69, 01, 165)
- **Into it** by the button "Select" beside the filters, by holding a card for half a second, or by "Select several" in the menu of a card. Only who may edit drawings has it.
- **While it is on**, a tap anywhere on a card ticks it or takes the tick away, and nothing opens. A bar at the foot says how many are ticked and holds "All" and "Delete".
- **"All"** takes the cards that the search and the filters show, and gives them back at a second press. What was ticked before stays when the search changes, and the bar says how many of them are not shown now.
- **A building is one card** and stands for all its floors. The bar counts the drawings behind the cards, and the question says "the building with all 6 floors".
- **One question** names what goes (nine by name, then how many more), the devices on them, and which are no drafts. All of them move to the Recycle Bin, where they stay for 30 days as before.
- **One Undo** brings all of them back and takes their copies out of the bin. It stays for ten seconds after several drawings, instead of five.
- One that could not be moved stays, stays ticked, and is named. One that is too large for the bin is not deleted for good in passing: it stays, and the question says so.
- **Back** ends the ticking first. Leaving the page ends it too.

### Checks
- `tests/checks-v389.cjs`, 10 checks. `tests/browser-test.mjs`: the whole way with a finger at 402 px, with the search, Back, the long press, the question, Delete and Undo.
- `tests/tools/back-tour.js` and `pictures.js`: the ticked drawings.

### Known limits
- Not tried on a real phone or tablet yet.
- Deleting is the one thing that can be done with several drawings at once.
- Drawings are restored after the Undo has gone from the Recycle Bin, one by one, as before.

## v388 — 2027-01-02
Built on v387. No new rule, no new APK. One new file of the app: `166-dwg-pdfpages.js`.

### Why
A PDF from a design office came in, but not as a professional would expect it: it did not look like the sheet, the app offered a scale that rested on camera symbols, and a file of many sheets could only come in one page at a time, or as the floors of one building. This is the second part of what v387 began.

### 1. The plan looks like the sheet (162, 35, 39, 29)
What was wrong, and what is put right:
- **Colours.** Each colour became the nearest of AutoCAD's numbered ones. Now every line, area and text keeps its own.
- **Line widths.** All lines were drawn with one. Now each is as wide as it was plotted and grows with the plan; far away it never gets thinner than can be seen.
- **Areas.** All were drawn at 55% and together, so that two lying over each other cut a hole. Now each covers as much as on the sheet, and everything lies over each other in the order of the sheet: a white piece in a wall is a window again and not grey.
- **Scans stay scans.** A scanned sheet is one colour too, nearly: its paper. What covers the whole of its frame has to be of one colour everywhere to be an area, and a large stencil in black and white with thin strokes is a scan.
- **Missing areas.** AutoCAD writes a see-through area as a picture of one colour with a mask. Those pictures were left out: what cameras see was missing. They become areas with their shape. Areas with a pattern or a gradient get the mean colour that is seen there; the window says how many.
- **Lettering.** AutoCAD plots TrueType letters as outlines and lays the same words unseen over them. Both came in, one over the other. Now the words come in once, as a text that can be edited, with their size, width, colour and kind of letter; where the file does not say which letters they are, the outlines stay. Words that nobody sees on the sheet stay out.
- **SHX letters in several rows** became one giant row, and some texts stood upside down or were turned the wrong way. Each row is a text of its own now, as it is read on the sheet.
- **Solid areas** that a plotter wrote as hundreds of triangles are one area again, so filled walls are read as walls.
- **Arcs** follow the sheet within 0.03 mm.
- The same on what is **printed or exported** as PDF or SVG. In grey, pale stays pale and dark stays darker, so that devices stand out. A DXF knows only AutoCAD's numbered colours, and gets the nearest.

### 2. The scale (162, 164, 166)
- **Said plainly.** Where a sheet names no scale, or "not to scale", the window says so in its first words and offers to measure a length. What the doors suggest is named as a guess and never chosen by itself.
- **Doors are doors.** An arc counts only with a leaf that stands on its hinge. What a camera sees (two sides and an arc), the corner of a road and the like do not.
- **A length on the page itself.** "Measure" opens the page large: two fingers zoom, one moves, and it is drawn sharp again where one stops. Two taps go to the ends of the lines next to them, one types the metres, and the window says the scale, how large the sheet is and how wide its doors come out. A finger covers both sides of a wall when the whole sheet is in sight, so a glass shows each point five times larger, and a point that is dragged moves slower than the finger. A usual scale within 0.7% is offered with its box ticked, one within 2% with its box empty and the advice to look at the points.
- **One length for all sheets of one plan.** Offices put a plan on several sheets, one for each system, and often each at another size. The app lays their longest lines over each other, sees which show one plan and how much larger each is, and after a question gives each its own scale. The same when a scale is set on a drawing later.
- A scale that is written on a sheet but would make its doors half as wide as doors are is not taken for sure: a sheet of A1 printed on A3 still says what it said. The list says so and offers to measure.
- A scale bar is read. Calibrating a drawing also goes to the ends of the lines now.

### 3. The pages (166, 80)
- **Chosen by their pictures**, with the names the file gives them (bookmarks, page labels). A page that is in a drawing already says in which. Nothing is ticked by itself.
- **Each page a drawing of its own** of the same project, with its own scale, layers and texts; the first goes onto the drawing one is in when that is empty. A single page that is chosen in a drawing with another page of the same file also gets a drawing of its own; it replaces that page only when one says so. At the end a list says what was made and which drawings still need a scale.
- **Or the floors of one building**, as before, now with their own colours and widths; each floor has to have a scale first. What two sheets of one floor have in common comes in once.

### 4. Back (165)
- A Back within a few hundredths of a second after a touch, or while a phone was busy with what the touch had opened, closed the window, and the next Back left the app without saying "Go back once more to leave Girêk". The entries that Back needs came by the clock, a moment after the touch. They come with the touch itself now.

### What changes for drawings saved before v388
Nothing by itself: a PDF plan imported before v388 keeps the look it had, and counts and prints as before. Import its page again for the new look: it goes exactly where it lay, and what was drawn stays.

### What was tried
- Sheets invented for it and written with the habits of AutoCAD's plotter (`tests/tools/plan-pdf.cjs`: `sheet`, `shop`, `park`): walls in triangles, white pieces over them, see-through areas as pictures, outlines with unseen words, a large site with cameras, tables and houses. All nine walls, six doors and five windows are read from both sheets of the plan, and one wall measured on the first gives 1:125 there and 1:150 on the second, which is how they were made.
- The plan as the app draws it, and the PDF it exports, held against the page as a reader of PDFs draws it. What is left of a difference is the shape of letters.
- Also with real sheets on the machine this was made on. Nothing of them is in this repository.

**Where this comes from**
- pdf.js 3.11.174 (Mozilla, Apache License 2.0), in the app since before. No new library.
- ISO 32000-1, PDF 1.7: how a fill is filled (8.5.3.3), text that is not shown (9.3.6), masks of pictures (8.9.6, 11.6.5), patterns and gradients (8.7), page labels (12.4.2).
- Widths of the letters of Times and Courier on exported sheets: the metrics Adobe publishes for the 14 standard fonts of PDF ("Core 14 AFM"), as Helvetica before.
- Usual scales: ISO 5455 (1:2, 1:5, 1:10, 1:20, 1:50, 1:100 and so on), and those in common use between them, such as 1:25, 1:75, 1:125, 1:150 and 1:250. They are only offered, when a measured scale is next to one.

### Checks
- `tests/checks-v388.cjs`, 34 checks.
- `tests/browser-test.mjs`: a file of four sheets at 402 px: names and pictures, three chosen, two fingers, two taps on a wall, the question, three drawings; then the plan against the page of pdf.js, and its walls.
- Changed because the way through the window changed: in `tests/browser-test.mjs` the two pages that become floors (v385) and the file of fourteen pages (v387) are chosen from their pictures; the v387 check now looks at both windows. `tests/checks-v385.cjs`: the mark that the part is whole stands in the new last file. What they ask for is the same.
- `tests/checks-v386.cjs`, one check more, and `tests/back-test.mjs`: two Backs in a row on the first page, 90 times, the second at any moment after the first. What the app did before it was left is printed.
- `tests/tools/tap-through.js` and `pictures.js`: the pages, the list, a page seen closely, a length on it, what was made.

### Known limits
- Not tried on a real phone yet.
- Letters: the app uses the phone's fonts at the width of the sheet, so the shape of a letter can differ. Logos and photos of a sheet stay out of a plan with lines; the window counts them.
- An area with a pattern is one plain area in its mean colour.
- A sheet without a scale needs one length that somebody knows. Whether two sheets show one plan is asked and not decided: two different floors with the same outer walls count as one plan, and have one scale only if the office plotted them so.
- A page of 80,000 lines takes about as long as before to read, some seconds on a phone. "All" takes the first 60 pages of a file.

## v387 — 2027-01-02
Built on v386. No new rule, no new APK, no new file of the app. A small version of its own, because nobody could import a PDF on a phone with a longer window.

### Why
In the window "Import PDF" (v385) the buttons Cancel and Import lay under the lower edge of the screen as soon as the window was longer than it: with a file of several pages, a chosen scale with its warning, or the layers opened. Nothing could be rolled, so nobody could get to them.

### What
- **The window rolls, and its buttons stay at its foot**, also on a low screen and with everything in it opened (app.css).
- The cause: a window of the drawings is as high as the screen at the most, and its middle rolls. "Import PDF" draws itself anew with every choice and keeps its parts in a box of its own for that; this box did not pass the height on. Now every window that is built like this does.
- **The window of the scanner and that of the alerts roll too.** With the phone held across, the line to type a serial number in lay under the edge.
- "Import PDF" was the only window of the drawings with such a box. All other windows of the app that the tours open were looked through for the same fault, see below.

### Why no check had seen it
A test in a browser brought the button into sight by a script and then tapped it. A script can roll what no finger can. Now `tests/tools/reach.js` works out for every button and field whether rolling brings it into sight, and fills each window once with a very long text to see whether the buttons of its foot stay. The tours (every panel and window of the drawings, every tab of every role), the pictures at 402 px and the test of Back (80 places) use it for every window they open.

### Checks
- `tests/checks-v387.cjs`, 5 checks: how windows are built, and that the tours look.
- `tests/browser-test.mjs`: a PDF of fourteen pages at 402 × 874 and 402 × 560, with a warning and the layers opened: the three buttons can be touched, a finger rolls down to the last field, and the check itself finds the fault of v386 when it is put back.

### Known limits
- Not tried on a real phone yet.
- This version does not change what comes in from a PDF: its colours, line widths, scale and the choice of pages follow in the next one.

## v386 — 2027-01-02
Built on v385. No new rule, no new APK. One new file of the app: `165-back.js`.

### Why
The swipe from the left or right edge of the phone left the app at once, from whatever list or window one was in. It has to go out of them one at a time.

To a page in a browser that swipe and the Back button are one thing: one entry back in the history of the tab. Until v385:
- pages, parts of pages, forms opened from a list, questions and choice lists had no entry. Back from any of them left the app;
- some windows had an entry (documents, the editor, the 3D view, layers of the home page), and put it back from inside the Back itself when they stayed open. Chrome does not accept such an entry: its Back passes over every entry a page added without a touch since the last Back, and over all other entries of the page with it. So the second swipe left the app. The browser test did not see it, because the Back of the test tool does not follow that rule.

### 1. What Back does now, everywhere in the app (165)
One step each time, in this order:
1. it closes what lies on top, as its own ✕ or Cancel does: a question, a choice list, a window, a card, a full-screen tool, then what is under it;
2. inside the drawing editor and the 3D view it first lets go of what is in hand: a line half drawn, what is picked, the tool, a card, the strip of buttons, the walk or the vehicle, the trial of the systems; then the view closes, then the drawing;
3. a form that was opened from a list goes back to its list;
4. it returns to the page before, also between parts of a page (Finance, Projects, Assets, Technical Report and others), to where one had been reading. The last twelve pages are remembered; a page is in the row once;
5. on the first page, on Android, the first Back shows "Go back once more to leave Girêk" and the next one leaves. On a computer and an iPhone it goes to the site before, as on any page, without the message.

A window closed by its own button leaves nothing behind that a Back would have to be spent on.

### 2. Nothing written is lost
- Where the app asked before closing, it asks (a drawing not saved, a film not kept, the plan from photos).
- New: a form in which something was changed and not saved asks "Leave without saving?", with Stay and Leave, when Back would close it. Back on that question means Stay. Its own Cancel button works as before, without a question.
- A value typed in a panel of the editor is kept before its panel closes.

### 3. Changed with it
- A finger that comes from the outer 28 px of the screen does not turn the page to the next tab any more: that one is the phone's Back. A swipe across the page works as before.
- A floor that was opened from its building goes back to the building, by Back and by its ← too. Until now it went back to the list of drawings.
- Only `165` speaks to the history of the browser. The entries that documents (02), the editor (28), the 3D view (32), layers of a drawing (62, 158), the home page (67) and buildings (69) kept of their own are gone.
- The browser no longer moves the page by itself after a Back (`history.scrollRestoration`).

### What was tried
- **A real Back.** `tests/back-test.mjs` runs in Chromium with a window on a screen without a monitor, and the mouse of the system presses the Back button of the browser itself, which follows the rule above. A small page first proves that it does: built the old way, the second Back leaves it. Then 80 places (windows, lists, forms, pages and parts of them) are opened, left by Back, by their own button, and with something written in them: each time one step, and the next Back one further. Then many on top of each other to the last, a drawing not saved with Back three times without a touch, the 3D view with a walk, a card and a question, the trial of the systems, a finger and a keyboard instead of a mouse, swipes from both edges and across the page, Backs pressed 0.15 to 0.33 s after a window was closed by its own button (one of them was lost at first), a phone that is busy with a large drawing in that moment (it took a step of its own for a Back at first), and the same on a computer.
- The same 80 places in a page without a screen (jsdom), and `tests/checks-v386.cjs`, 36 checks with a history that follows the rule of Chromium. They also fail when a window, a form with a Cancel or a row of buttons is added to the app and forgotten in `165`.

**Where this comes from**
- Chromium, `docs/history_manipulation_intervention.md`: which entries the Back of the browser passes over, and what counts as a touch.
- Android Developers, "Tasks and the back stack": Back on the first screen of an app puts it in the background from Android 12 on, and ends it before. The message on the first page is a habit of many Android apps, not a rule of Android.

### Checks whose expected value changed
The place that answers Back is another one, so five older checks look there: `checks-v344` (a document closes by Back), `checks-v347` (one layer over the home page; a profile over a drawing), `checks-v350` (Back in the review of devices), `checks-v351` (going to another floor asks once), `checks-v383` (Back in the plan from photos keeps what was typed). What they ask for is the same. `tests/browser-test.mjs` closes the report of its v348 check itself: until v385 that report was closed by chance, when a drawing opened after it went back in the history.

### Known limits
- Not tried on a real phone yet: the swipe itself, the arrow Android draws at the edge, and the app installed on the home screen. To the page they are the same Back as the button that was tried.
- Opened anew and not touched yet, the first Back leaves the app: Chrome accepts no entry before the first touch. Nothing is open at that moment.
- Not tried on an iPhone, where the swipe from the right edge goes forward and not back.
- After more than thirty Backs without one touch in between, the browser may leave.
- A file picker, the camera and the print window belong to the phone; Back closes them by itself and they are no step of the app.

## v385 — 2027-01-02
Built on v384. No new rule, no new APK. Three new files: `162-dwg-pdflines.js`, `163-dwg-scanlines.js`, `164-dwg-pdfplan.js`.

### Why
The question was whether a plan that comes as a PDF can become a plan in the app: its walls and contents changed, other systems added, rooms and racks put on it. Until v384 a PDF came in as a picture of itself, and one drew over it.

### 1. A PDF with real lines (162, 164; 27, 78, 80)
- **What comes in.** Lines, arcs, circles, filled shapes, texts and layers are read from the page and become the same objects as those of a DWG. Each can be picked, moved, copied, changed and erased with the CAD tools; layers can be hidden. Where the PDF has no layers, the lines are sorted by colour and width ("PDF black 0.50 mm").
- **Walls, doors, windows and columns** are then offered like those of a DWG: one looks them over on the plan, keeps them, and they are Girêk's own, in 2D and 3D. Rooms, racks, cameras, cables and everything else go on such a plan as on any other drawing.
- **What a plotter takes apart is put together again**: dashes of a line cut into pieces, a wall line drawn twice, door swings drawn as many short lines, bold lines drawn as thin fills, letters written one by one, and the letters that AutoCAD plots as strokes (SHX fonts), which come back as text from the comments AutoCAD puts beside them. Arabic and Kurdish letters are put back in the order they are read.
- **The scale** is worked out from the dimensions on the page, also where they stand in a chain on one line; then from what the title block says; then, as a guess that is called one, from the width of the doors. The window says what it rests on. Where title and dimensions disagree (a sheet printed at half its size), it says so and takes the dimensions. Any scale can be chosen, or measured on the plan afterwards.
- **Several pages** can come in at once as the floors of a building, through the window that puts floors over each other (80). Each page keeps its own scale.

### 2. A scanned PDF (163, 164, 78)
- **The app says which kind a file is**, in the first line of the window: "Real lines" or "A scan: only a picture", with what follows from it.
- A scan stays a picture under the drawing. It is straightened when it was scanned askew. Walls, columns, doors and windows are looked for in the picture and shown over it, and one corrects them before they are kept. Drawings that are photos or JPG scans can be read the same way.
- Texts, furniture and symbols of a scan stay part of the picture. "Rough lines traced from the picture" makes lines of it that can be moved and erased, without texts.

### 3. What is drawn stays (164, 27, 28)
- A PDF or a picture that is added to a drawing with walls, devices or cables, or that replaces the plan under it, comes in at the units and the scale of the drawing, and nothing that is drawn moves. The same page again, or its next revision of the same size, goes exactly where the old one lay. What a person added to the old plan with the CAD tools goes over to the new one.
- **⋯, "Move the plan into its place under the drawing"**: tap a corner of the plan, then the place where it belongs. A second pair of corners also turns it and, after a question, changes its size. Undo takes it back.
- Until v384 a picture put under a drawing in metres lay at its points, a few thousand metres wide, and had to be calibrated, which changed the drawing. Drawings saved before are not changed: a picture that was calibrated lies where it lay.

### 4. Found on the way
- Walls of a plan drawn as closed pieces that are turned were read a little too short (78).
- In a drawing that was not open, a new plan left the changes of the old plan in memory until the next start (27).
- Buttons and notes called every plan an "AutoCAD plan"; they now say PDF plan, scanned plan or picture.

### What was tried
On this machine, with files made for it and with files that are public; no plan of a real site was used:
- plans of an invented floor as AutoCAD writes them (with layers, without, with SHX letters, in colour on A4), as ezdxf writes them, as Revit writes them (also with black walls, turned by 17°, at 1:50): all walls, all 9 doors and all 10 windows were right, and so was the scale of all but one, for which only the doors gave a guess, and the right one;
- three drawings in the test files of pypdf and PyMuPDF that AutoCAD itself had written: lines and texts right;
- files of several pages, with an empty page and a scan between them, turned pages, Arabic texts, a page of 60,000 lines (5 to 6 s), and a PDF exported by this app;
- scans of the invented floor at 150, 200 and 300 dots per inch, grey and black and white, up to 1° askew: walls and columns right, 9 of 9 doors, 9 of 10 windows. With black walls, grain and a shadow: 8 of 9 doors, 9 windows and 3 small false ones. Turned by 17°: 9 doors, 6 of 10 windows and 1 false one, 5 of 6 columns.

**Where this comes from**
- pdf.js 3.11.174 (Mozilla, Apache License 2.0), which the app has used since before to show PDFs, reads the file. No new library.
- Autodesk, AutoCAD help, "About Importing PDF Files": text in SHX fonts comes as separate lines, dimensions, hatches and tables come apart, a PDF keeps fewer digits than a DWG, and raster pictures stay pictures. "PDFSHX (System Variable)": AutoCAD puts the text of SHX fonts into the PDF as comments when it is 1, which is how it is set from the start.
- A scale that is given for a sheet ("1:100 @ A1") is worked out with the sheet sizes of ISO 216.

### Checks
- `tests/checks-v385.cjs`, 28 checks, with an invented floor as operators of a PDF and as a scan with grain and shade (`tests/tools/plan-pdf.cjs`).
- `tests/browser-test.mjs`: real PDF files of that floor through the real reader: the window, the walls kept, a rack on the plan, 3D, the same page again, the plan moved, two pages as floors, a scan.
- `tests/tools/tap-through.js` and `pictures.js`: the window for lines, scan and several pages, and the move of a plan.

### Known limits
- Not tried on a real phone yet, and not with a PDF of a real site.
- A scan is never as good as lines: every wall, door and window of it has to be checked. Thin partitions in black at a low resolution are read as one line, a photo taken at an angle is not straightened, and the scan should have 150 dots per inch or more.
- A PDF knows no blocks: a camera symbol comes in as its lines and does not become a device by itself, and dimensions are lines and a text, not one object.
- Not taken over, and said in the window: areas filled with a pattern or a gradient, pictures inside a page of lines, letters of fonts that do not say which letter they are.
- A PDF with a password has to be saved without it first.

## v384 — 2027-01-01
Built on v383. No new rule, no new APK, no new file of the app.

### Why
Three things from the first use of v383 on a phone: a blank drawing showed a white grid and a grey field with LEGEND on one page, and the two did not fit together; it felt as if one photo stood for a whole room; and the doors of racks are not always glass.

### 1. The grid and the printed sheet agree (28, 30)
- **What happened.** The white grid was made when a drawing opened and stayed as it was. The sheet under it follows the plan: with the first wall it got another scale and another place, and the grid lay across it. A wall of 260 m, drawn by one tap on a page seen from far away, made it worse.
- **Now** the grid is the drawing area of the sheet, in every scale and after every change, Undo too. Its numbers stand inside the frame. Beside it lies the strip of the sheet, in grey, with two dashed boxes: LEGEND and TITLE BLOCK, "filled in on the print". Under it stands what sheet it is: "Sheet A1, 841 × 594 mm · 1:50".
- A plan larger than the paper at a scale one has fixed keeps its grid all over, with the frame and the strip on top of it.
- **⤢** shows what is drawn; a second tap shows the whole sheet. A small building no longer opens as a stamp in the middle of the paper.
- **After "Draw the plan"** the picture was moved but the place where a finger is read was not: a wall could not be tapped where it was seen. Found while looking for the above, and put right. The tool in hand is Select then, so the first tap draws nothing.

### 2. A wall by a slip of the finger (31)
- A tap that would make a wall of more than 50 m, four times as long as all that is drawn, is asked for twice at the same place. Typed lengths, first walls and large sites are never asked about.

### 3. One photo is one wall (158)
- Over the photos of a room stand its walls: which has a photo, which was described by hand, which has neither, and "1 of 4 walls photographed". A general view of the room counts for no wall.
- A tap on a wall without one opens it: take its photo, choose one, "Nothing is on it", or type its doors and windows. The photo gets room and wall by itself, and the next wall without one opens.
- Step 3 has **Not known yet**: the walls nobody photographed or described, room by room, and a room without a door, with a button for each. It stops nothing: typed measures alone make a plan, as before.
- When the shape of a room changes, its photos and what was said of its walls stay with their walls. The Excel file has a line for each wall.

### 4. The doors of a rack (42, 34, 59, 74; 27, 33, 41, 96, 102, 128, 143, 144, 154)
- **Front and rear, each by itself**: mesh, glass, solid sheet or no door; at the rear also a cooling door, which has a coil with chilled water in it. Mesh, glass and solid doors in one leaf or in two. A wall cabinet has one door in front; an outdoor cabinet has solid sheet or glass, because perforated sheet would end its protection against dust and water; an open frame has none.
- **Where one chooses**: Add, Data Center, for one rack, a row or rows in a space; the planner of a building with data centres and the fitting out of a room; the panel of a rack, with "Same doors on its row" and "On all of this type".
- **What follows the choice**: the building in 3D in every quality, the single rack in 3D with its PDF sheet, the doors that open in the tour and in the 3D files (two leaves open in the middle), the detail sheet with its specification, the bill of materials, a new sheet "Rack doors" in the Excel file. The top view of the detail sheet shows the doors open, with the room they take in front and behind. A cooling door lies behind the rack on the plan, with its depth.
- **Air and heat.** With mesh, or nothing, in front and behind, the check of a closed cabinet (walls and fans) no longer applies and is left out. Behind glass or solid sheet it stays, and the budget of the rack says why. What a cooling door takes off, where its kW are typed, is taken from what the units of the room have to cool, in the checks and in the trial. No figure of a door is worked out: how much a mesh lets through is on the sheet of its maker.
- **Drawings made before** have no doors chosen. Nothing on their sheets, in their bill or in their checks changes. In 3D a floor cabinet is now shown with mesh in front and behind in every view; until v383 the fine picture of the building showed mesh, the light one and the single rack showed glass in front, the light one a solid back. Wall cabinets are shown with glass and outdoor cabinets with solid sheet in every view; the fine picture had mesh there. What is shown is said in the panel, and one tap makes it a choice.

**Where this comes from**
- Kinds of doors: Rittal, doors for the VX IT rack: glazed, solid and vented sheet steel, each in one piece or divided vertically, the vented ones "approx. 85% perforated" (rittal.com, PG20240320ZUB104). Chatsworth Products, double rear door for ZetaFrame, 78 % perforated (chatsworth.com). Server Room Environments, choosing cabinet doors: glass, perforated, mesh.
- Open area: HPE, D6020 user guide, page 12: front and rear doors with 64 % open area, 5350 cm² of holes on a rack of 42 U. Panduit tested 57, 69 and 80 % and writes that a solid front door "would be unacceptable from a cooling standpoint". The app names HPE's figure as HPE's, not as a standard.
- Glass and solid doors: IBM, general guidelines for data centers (POWER5): for racks of other makers "solid doors or doors with significant amounts of decorative glass are not recommended".
- Cooling doors: IBM, rear door heat exchanger, 142.6 mm deep (the 143 mm where no depth is typed); Vertiv, Liebert DCD of 50 kW, 232 mm deep. Their kW are never filled in by the app.

### Checks
- `tests/checks-v384.cjs`, 38 checks.
- `tests/browser-test.mjs`: the walls of a room one after the other through the field of the phone's camera, the plan touched where it is seen, a far wall; doors chosen by a finger for a row of racks.
- `tests/tools/pictures.js`: the walls of a room, what is not known, the sheet under the plan, the doors in Add, in the panel and in 3D.

### Known limits
- Not tried on a real phone yet, and not with photos of a real site.
- What is seen on a photo is not read from it: doors, windows and columns are marked by hand, and a wall without a photo is known only by what one types.
- The doors are generic, not those of one maker's model. Doors of a modular data centre are not asked about; its racks are shown with mesh like the others.
- The room a door needs to open is on the detail sheet of the rack; the plan does not check it against walls and other racks. The pipes of a cooling door are not drawn.

## v383 — 2027-01-01
Built on v382. No new rule, no new APK, no new file of the app.

### Why
The first try of v382 on a phone: in "Plan from photos" the names and the measures could not be set, pressing did nothing. Two faults stood behind it, and the second was in many more windows than this one.

### 1. The tap after typing (01)
- **What happened.** On a phone a field reports its value when the next thing is tapped, in the middle of that tap. Many windows draw themselves anew when a value changes: the button under the finger was replaced by another one, and the tap was lost. The same way the next field lost the cursor and the keyboard closed.
- **How far it went.** A real browser with a real finger now types a value in each field of every window and taps the next field or button (see Checks). In v382, 223 of 349 such taps did nothing: in the plan from photos, heights, room data, feeds of the racks, ramps and steps of a raised floor, its order list, the panel of a device, a tray, a room, and the factors of overtime in Finance. In v383 none of 465 is lost, the key for the next field counted in.
- **Now** the button or the field is found again in the window as it stands after the change, and gets the tap. A window that is drawn anew a moment later gives the cursor back to the field that had it, with what was begun in it, also in the middle of typing. After "Done" the keyboard goes away as before. A button that deletes, removes or clears is never tapped for somebody: it waits for a tap of its own.
- The plan from photos does it from the ground up: it is not drawn while a finger is down, and only what is different is changed, so the cursor, the keyboard, an open list and the place on the page stay (`uiHeld`, `uiPatch`).

### 2. Plan from photos, the first time one sees it (158, 161)
- **Names to tap.** Each photo asks "Which room is it?" with the rooms there are, then the usual names; typing is there as before. The name of a room with one photo can be corrected on the photo; "Another room" moves the photo.
- **No silent button.** The wall can be said before the room, it is kept and the card says what comes next. A step that still lacks something says what, and opens its field.
- **The measures stand over the photos.** Width, length and height of each room are three fields above its photos, the same on its card and in step 3, where the plan asks for what a room still lacks. "Type the measures" on a photo leads there. "Next" or Enter on the keyboard goes from one to the other (62: a full-screen tool can have keys of its own).
- **A photo that cannot be measured** because no whole wall is in it says so and leads to typing. Corners that nobody has set give no length any more. A photo taken too much from the side says how far out its length may be.
- "Use it" takes the length by the height that was typed last. "Draw the plan" counts a measure typed just before it.
- Arabic figures with the Arabic decimal sign or the Arabic comma are read. A width or length of 100 or more is taken, with a word that measures are in metres.
- What is being typed counts also when one leaves by the phone's Back.
- Several photos added at once no longer get the room of the photo before; a single one still does.
- The arrangement one chose in step 3 stays when a measure or the thickness of a wall is corrected there; before, the plan went back to the first one.
- "Every measure is there" is not said while a room is left out of the plan.

### Checks
- `tests/checks-v383.cjs`, 17 checks. **The audit did not run `tests/checks-v382.cjs`** (it had to be started by hand, and passed then); it does now, and a check makes sure that no file of checks is left out again.
- `tests/browser-test.mjs`: from three photos to the drawing with real fingers and a real keyboard, in Arabic too.
- `tests/tools/tap-through.cjs`, places `tap` (windows), `tob` (panels) and `apt` (the other tabs): a value is typed, then a real finger on the next field and on the next button, and the key for the next field. They run in the tour on GitHub, for every window of the lists there. The line in `tap-through.js` that had kept the saving of files out of the tour since v382 is put right.

### Known limits
- Not tried on a real phone yet, and not with photos of a real site. The keyboard of a phone is not part of the test: there its window gets shorter while one types.
- The names to tap are in English; a name typed in Arabic is offered for the next photos.
- In windows other than the plan from photos the keyboard may blink between two fields.

## v382 — 2027-01-01
Built on v381. No new rule, no new APK. Eight new modules, 154 to 161, loaded with the drawing editor. Nothing new is fetched from anywhere and no service is asked.

### Why
What the work on real sites asked for: plans that exist already and get their racks afterwards; sites without any plan; ceilings of several kinds or none, opened up for a test; heights that differ from room to room; systems tried without having to walk; a 3D view that is calm and looks like the place.

### 1. Racks and modular data centres on any plan (154)
- **Add, Data Center** has three pages: Racks, Modular, Cooling and power. On a drawing of one's own, on an imported PDF, picture or DWG.
- **Racks**: the kind first (floor, wall cabinet, open frame, outdoor and so on), then width, depth, height in U, what stands in it, its load; then one rack, a row, or whole rows with their aisles in a space one marks by two corners, also where no wall is drawn.
- A rack tapped beside another joins its row, fronts in line; a wall cabinet goes to the face of the wall.
- **Modular**: the models of v380 by maker, with their sheets.

### 2. The ceiling of each room (155)
- None with trays and pipes in view (slab painted white, black or bare concrete), gypsum board, tiles (600 × 600, 1200 × 600, 1200 × 300, 1800 × 600 or one's own size, grid 24 or 15 mm), metal strips.
- Tiles are laid out from the middle so that no narrow strip is left at a wall; whole and cut tiles, grid, hangers and edge are counted for the bill where one asks for it.
- **Lift ceiling tiles** (3D and walk, Tools): tap a tile to take it out, tap its place to put it back, or all of a room, or those round what lies over them. It is for looking and testing: the drawing and its quantities stay as they are.
- Nozzles and detectors say in which space they are: the room, over the false ceiling, under the raised floor. With tiles out the card says what the gas of the design comes to in room and ceiling void together.
- Checks with their source: clear height, a void that needs its own detector, room to lift a tile out, room over a tray, tiles to clip near a nozzle.

### 3. Heights (156)
- **⋯, Heights & ceilings**: every building of the drawing and every room in one window; a height for one room, for those one ticks, or for a whole building. In the panel of a room too.
- The walls follow the room. A wall that goes on past a higher room is divided where that room ends; its doors and windows stay where they are. Over a false ceiling the height up to the slab and the height of the ceiling are two figures.
- Storeys of a building, raised floors and the height the gas is worked out with stand in the same window.

### 4. A plan from photos, a video and typed measures (157, 158, 161)
- **New drawing sheet, Plan from photos of the site**, or in a drawing **⋯**. Step 1: photos, taken or chosen, each with the name of its room and the wall it shows. Step 2: the rooms with their measures, doors, windows and columns. Step 3: the plan.
- **Measuring on a photo.** Set the four corners of a wall (the app proposes them from the lines in the picture) and give one true length: the height of the room, the length of the wall, or a thing of known size on it, such as an A4 sheet. Doors, windows and columns are marked with two corners and get their place and size. It says how far a length may be out.
- **The plan**: the rooms are put together by the doors between them and by their measures. Where more than one arrangement is possible, one looks through them and takes the right one. What is still to be measured and what does not agree are named, each with a button that leads there.
- **A video beside the photos**: the app follows the turn of the camera, proposes where a new room begins, picks the sharpest picture of each wall and the doors one went through. All of it is a proposal to confirm. Lengths are never taken from the video.
- Drawn again after a change, walls, doors and rooms keep who they are, with their tags, access control and ceilings; what one drew oneself and the devices stay.
- Photos are kept with the drawing, smaller than they were taken. The video is not kept and never leaves the phone.

### 5. The systems from the general view (159)
- **3D, Systems, Try the systems**: doors and cards, fire, gas, cameras, power, leak, light, without walking. Touch a door or a device, or take it from the list of devices. Floors of a building are opened one by one. A person can be put in and sent about.
- Leaving the walk while something runs (an alarm, a countdown, a mains failure) no longer ends it: it goes on in the general view until **End the trial**. When nothing was tried, leaving the walk ends the simulation as before.
- Put right (112): the cones round an open manhole stayed in the picture when the 3D view was built again while they stood there.

### 6. A calm view, and its colours (160, 116, 71, 98)
- The camera follows a finger softly instead of jumping with it; the steps between pictures are evened out; behind the figure it slides along walls. Measured with a software chip for 3D on four ways through the same room: the jolts of the camera are 4 to 17 times smaller than in v381; turning with a finger, those of the turn are 4 times smaller.
- The edges of slabs flickered through the outside walls, because both lay in the same place. In the same views 0.25 to 0.31 % of the points flickered in v381, 0.04 to 0.05 % now; what is left are edges one point wide.
- A sky that stays where it is, with the hour of the day, thin clouds and a glow round the sun; the ground has the colour of dry earth, and fades into the sky without a line. Bright colours keep their hue; rooms are a little brighter.

### 7. A long press (01, 02, report.html)
- Holding a finger on the app raises no menu of the browser any more, on a phone or a tablet, also over windows, reports and documents. In fields, and on words that can be marked, copy and paste stay. A mouse keeps its right click.

### Where it comes from
- Grid, hangers and amounts for a square metre: Rockfon, installation guide System T24 X (UK, 03/2023); the 126 mm to lift a tile out is from there too. Sizes and weight of tiles: Rockfon Blanka. Gypsum: British Gypsum White Book, GypCeiling MF (sections at 450 mm, hangers at 1200 mm, panel of 600 × 600).
- Clear height 2.4 m, 3 m advised: ANSI/TIA-569-C 6.3.6.1.2. 3 m for a data centre: ANSI/BICSI 002, as RISA's directives for data centres (Rwanda) give the same words.
- Detectors in voids of 800 mm and more: BS 5839-1:2025 as in Apollo's pocket guide. 300 mm over a tray: City of Houston 27 05 28 and Toronto Metropolitan University 27 05 36.
- Tiles round nozzles: Tyco Sapphire manual 1.5.3, THORN FM-200 manual, FST "Sealing of Rooms" (1.2 m). Spaces open to each other: NFPA 2001 (2004) 5.3.4. The amount of gas is the equation of v380 and before with the larger volume.
- Width to height of a marked four-sided shape from one photo: Z. Zhang and L. He, "Whiteboard scanning and image enhancement", MSR-TR-2003-39. Sheets A4 and A3: ISO 216. "35 mm" lens figures: diagonal 43.27 mm.
- **Not read at the source**: the clear height in ANSI/TIA-942 itself, the clause of TIA-569 on room over trays, and annex C of NFPA 2001 on tiles in the door fan test. The app does not quote them. It checks the points named here and no others: a drawing without a remark is not proof that it meets a standard.

### What counts otherwise than in v381
- Nothing in drawings that exist: their ceilings, heights and quantities are as before until one changes them. Tiles and grid are counted only where one asks for it.
- All 3D pictures look different: sky, ground and the brightness of colours, also in pictures saved from the 3D view.

### Checks
- `tests/checks-v382.cjs`, all with invented rooms, photos and videos that are worked out from figures. `browser-test` plays a video made in the page through the window and holds a finger on the app.
- `tap-through` opens the new windows: heights, Data Center in Add, the plan from photos.
- Five parts of `browser-test` (v362 to v366) expected a running test to end with the walk. They now check that it goes on in the general view, and that nothing of it is left once the trial is ended.
- `checks-v381` asked for 153 as the last file with the mark that the part is whole; it is 161 now, which `checks-v382` asks for.

### Known limits
- Not tried on a real phone, with real photos or with a real video. The corners and the turn of the camera were tried on drawn rooms; real rooms are darker, fuller and less tidy, and more will have to be put right by hand.
- A wall is measured well only when its four corners, or a thing of known size on it, can be seen. Racks in front of a corner hide it.
- The video gives no lengths. Where somebody turns fast, walks past a plain wall or films in the dark, the turn is lost: pictures are still proposed, without their wall. Videos in HEVC, 10-bit or Dolby Vision open only where the browser can play them; otherwise the app says so and what to set in the camera.
- The plan from photos puts rooms at right angles; a room with slanted walls is typed wall by wall and drawn with right angles too.
- How fast gas mixes and how long it stays with tiles out is not worked out.

## v381 — 2027-01-01
Built on v380. No new rule, no new APK. Five new modules, 149 to 153, loaded with the drawing editor, and one new file, `models/face.bin` (2.9 MB), fetched only when somebody makes a face from photos.

### Why
After v380 the figure of the walk still did not look like the person it stands for. A face put together with sliders comes near a person and no nearer. It is now made from the person's own photos, on their phone. The rest of what made the figure look unreal is put right with it: no light and shade on the body, no shadow on the floor, hands half closed, arms like tubes, stiff sleeves, plain boots, a stiff stand.

### 1. A face from one's own photos (149, 150, 151, 153, 129)
- **My character, My photos**: pick photos or take them. The phone finds the face, says from which side it is seen, and asks what it cannot know: whether glasses are worn, whether the picture was taken in a mirror.
- **Make my face**: the shape of the head is found from all photos together, then skin, brows, lips, stubble and beard are laid on it as the photos show them. The light of the room is taken out of them. What no photo shows is filled in the colours of the person. Eyes, hair and beard take their colours from the photos; the cut of the hair and the length of the beard are chosen as before.
- One photo from the front is enough to begin. With photos from both sides the profile fits too.
- Skin as in the photos or chosen by hand; the measures of the other pages can still be moved on top of it; one tap puts the face on or takes it off.
- **It stays on the phone.** The photos are let go when the walk is left. The face is kept in a store of its own on the phone, not in the drawing, the backup, the database or the private code, and nothing of it is sent. It can be deleted, or saved as a file to carry it to another phone.
- A private code used while the face from photos is on changes hair, beard, glasses and clothes, and leaves the face.

### 2. The figure (152, 129, 115, 116)
- **Light and shade.** Seventeen bars that move with its bones hold back the light of the room: under the chin, between arm and body, between the legs, in every pose. Skin close under a collar or a sleeve is darker. On the floor there is the shade round its feet and its shadow from the lamps; out of doors the shadow the sun throws. The window of the character shows it too.
- **Hands** hang open, with the thumb along the side. **Arms** have hair, veins, the folds of elbow and wrist; somebody without a beard has little hair on the arms.
- **Clothes**: folds and a seam in short sleeves, which lie on the shoulder now instead of standing off; puckers along the seams of the quilted vest; trousers fall round the shoe instead of ending in it. **Boots** in a truer brown, with their seams and creases standing out. Finer strands of hair.
- **Standing**: the weight rests on one leg and changes over now and then.
- Put right: with strong changes of the face the inside of the mouth came through below the lip; arms came through the sleeves of a heavy figure; ends of long hair hung beside the arms.
- While the figure is being fetched nothing stands in for it: the simple one looked like somebody else. It comes only when the file cannot be had.

### 3. The window of the character (130)
- Its pages stand in rows on a narrow screen, so that "Private code" is seen at once; it lay outside the screen.

### Where it comes from
- The networks that find a face, its 478 marks and the person in a photo are MediaPipe's, by Google, Apache License 2.0: face detection (short range) and face landmarks with attention from the npm package `@mediapipe/face_mesh` 0.4.1633559619, selfie segmentation from `@mediapipe/selfie_segmentation` 0.1.1675465747. Their numbers are unchanged; the app's own code runs them (149), no library is loaded. The licence is in `models/LICENSE-face.txt`.
- The head, its shapes, the skin and the clothes are MakeHuman's (CC0 1.0), as before.

### What counts otherwise than in v380
- Nothing in drawings. The figure looks different for everybody: hands, arms, sleeves, boots, stand, light and shade. A look kept before keeps its choices, and a private code from before still works.

### Checks
- `tests/checks-v381.cjs`: a head with invented measures, drawn by the app from three sides, is found and rebuilt. Half of the points of its face lie within 2 mm of the true one; those of the plain head within 3.6 mm. Further: a picture without a face gives none, mirrored photos, the file for another phone, that nothing of the face leaves the phone, hands alike on both sides, no arm out of its sleeve in six builds and clothes.
- The walk and the window of the character were looked at with a software chip for 3D, in nine looks, indoors and in the sun.
- `checks-v380` asked for 148 as the last file, with the mark that the part is whole; it is 153 now, which `checks-v381` asks for.

### Known limits
- Not tried on a real phone. On a computer the face is found in some seconds a photo and made in about 8 seconds from two.
- It is no perfect likeness. It is best from the front; nose and back of the head seen from the side are a guess until there are photos from the sides. A cap, hair over the forehead or strong light from one side make it worse. The hair is one of the cuts to choose from, not the person's own.
- The face does not move its lips or brows; the eyelids move.
- A photo the browser cannot open, like HEIC in some, has to be saved as JPG first.

---

## v380 — 2027-01-01
Built on v379. No new rule, no new APK. Six new modules, 143 to 148, loaded with the drawing editor.

### Why
Asked for after v379: a full review of the app; buildings whose ground floor holds one, two, three or more data centres with power rooms between them, each room laid out as one wants it, with its architecture, structure, cooling, power and network; the power of every rack from two sources with the names one gives them; modular data centres of Huawei and of other makers; a truer 3D, and a figure that can come closer to a real person.

### 1. Buildings with data centres and power rooms (143, 144, 68)
- "Ready-made plan" has **Building with data centres**: how many data centres (1 to 12) and how many power rooms (none to 12). A power room is put between two data centres; every room can be moved, copied, deleted, or put in a second row behind a corridor. Fifteen kinds of room: data centre, power, battery, gas cylinders, meet-me, control, generator, transformer, security, lobby, offices, meeting, store, toilets, other.
- Each room has its own card: width, depth of its row, clear height, false ceiling, raised floor with ramp or steps, material of its walls, what is between it and the next room (closed wall, sealed cable opening, fixed window, door, passage), doors with their width and which way they open.
- A data centre is filled at once: rows of racks with hot and cold aisles, closed or open, cooling in the row or at the wall, distribution units, network racks, ladders for power and for data with separate ways, lights, cameras, gas nozzles with their pipes, detectors, call points, leak detection, door access. A power room gets a main board for each source, UPS (N, N+1, 2N), batteries in cabinets or open racks, and the gas cylinders of the data centres where one wants them there.
- What does not find a place is named, with the room it was for. Nothing is squeezed in.
- **Fit out this room** does the same in a room that is drawn already, also in old drawings; doing it again takes out only what it put in.
- A battery cabinet or rack is a kind of its own (`pw_batt`): cells, voltage, Ah, chemistry, the UPS it belongs to.

### 2. Two sources for every rack (145)
- The sources of a drawing have names and colours of one's own: Source A and Source B, or the name of the line and of the generator. Each main board says which one it is on.
- **Feeds of the racks** lists all racks by room with feed 1 and feed 2, and changes one, those that are ticked, or all. It says which racks have two sources, one feed, the same source twice, or both feeds through one UPS, and what each source carries when it is the only one left.
- The colours stand at the back of the racks on the plan, on the cords in 3D, on a sheet of its own and in Excel. "What if it fails" can switch off a whole source.

### 3. The data of a room (146)
- Architecture, structure, cooling and air, power and light, racks and network, fire and security of each room, read from the drawing. What the drawing cannot know (the load the floor may carry, finishes, temperature) is typed there; nothing is assumed for it. A sheet for each room, and Excel.

### 4. Modular data centres (147)
- **Huawei** FusionModule500, 800, 1000 (FusionDC1000A, B and C), 2000 with one and two rows, and 2000-S · **Vertiv** SmartCabinet, SmartCabinet ECO, SmartRow 2, SmartAisle · **Schneider Electric** EcoStruxure Micro Data Center 42U, Easy Modular Data Center 20 and 40 ft · **Rittal** RDC-AIO M and L · **Eaton** SmartRack · **Delta** Vari-ROW · and two of one's own size.
- One chooses the model, how many racks, their depth and height, the cooling units, UPS and batteries, within what the maker allows. The panel shows the maker's figures and the document they come from.
- Its racks, cooling units, UPS and batteries are things of the drawing: they take equipment and feeds, count in the bill, and go along when the module is moved, turned, copied or deleted. In the planner a data centre can be filled with a module in place of rows of racks.

### 5. 3D (148, 73, 74, 72)
- The back of a rack has its two PDUs with a stripe in the colour of their source, the power supplies of the equipment with their cords, and patch cords in tied bundles. Cables lie on the ladders and come down into the racks in the colours of their sources. Closed aisles have doors, a glass roof and lit frames. Battery cabinets, open battery racks and lithium cabinets are built with their blocks. Openings for cables in a wall are sealed.
- Modules are built with their cabinets, glass doors, lit strips and, for containers, their shell, which can be opened to look inside.

### 6. The figure (115, 129, 130)
- New: a full swept-up cut, a dense trimmed beard that thins out towards the ears, slim angular and rimless glasses, a colour of the frame of one's own, thicker or lighter brows, a cream shirt. All of them go through the private code; codes from before look as they did, but for what is put right.
- Put right for all: beards had hard specks at their edge and the scalp showed through short hair; black hair was grey in the light; stray strokes on a shaved face; trousers came through a T-shirt at its hem; a long shirt ended above the waistband of jeans.

### 7. The review
- The check on GitHub had left out all checks in 3D without a word, because three.js was not installed there. It is now.
- That check also takes pictures of the new screens at the width of a phone, 402 px, and fails when something is wider ("Artifacts" of a run: screens-402), and taps through the whole app, every button and field, for each pull request and on `main`.
- That tour was run over the whole app, 209 parts: the drawing editor, every panel and window, the 3D view, the walk, every kind of device, and every tab of every role. 5,337 taps and 23,951 fields and choices, 0 faults. In 3D, in the walk, in the editor and at the devices each part has 70 seconds, and there is always more to tap than that.
- Drawings of the new buildings stay small: 24 KB with two data centres, 138 KB with twelve, of the 976 KB a drawing may have.

### Where the figures come from
- Huawei: FusionModule500 datasheet and product page · FusionModule800 datasheet (2021), product page and document EDOC1100344403 · FusionModule2000 datasheets (2023), product page and document EDOC1100294315 · FusionModule2000-S datasheets · FusionDC1000A datasheet (2023), FusionDC1000B and FusionDC1000C datasheets · NetCol5000-A025/035 manual (300 mm wide) · SmartLi, 512 V 80 Ah.
- Vertiv: SmartCabinet SL-80594 (08/26) · SmartRow 2 SL-11533 (11/24) and submittal SR2N05020NAA1 · SmartAisle MKA4L0UKSA24 (03/25).
- Schneider Electric: MDC42USRSI · Easy Modular Data Center All-in-One · PFMICP038F1R005B. Rittal: data centre containers 5_4294. Eaton: SmartRack BR159024EN (2024). Delta: Vari-ROW (08/2024).
- Batteries: empty weights of Legrand's battery cabinets, 253, 333 and 385 kg. The air of a battery room, Q = 0.05 · n · I · C / 1000 with openings of 28 · Q cm²: EN 50272-2, now EN IEC 62485-2, as given in ABB's UPS battery handbook.
- The floor loads shown beside the field (7.2 and 12 kPa, hanging 1.2 and 2.4): ANSI/BICSI 002. They are a hint, not a value the app sets.

### What counts otherwise than in v379
- A drawing whose aisles were marked as closed now shows them closed in 3D, with doors and roof; before, only the plan said so.
- An opening for cables in a wall is a sealed frame in 3D, and no longer a hole.
- 456 answers for old drawings (quantities, lengths, checks, Excel, printed sheets, DXF) were compared with v379, and all are the same.

### Checks
- `tests/checks-v380.cjs`. `tests/tools/tap-through.cjs` has the planner, "Fit out this room", the feeds, the data of a room, a room, a battery and three modules in its lists, and can share its work between machines (`SHARD`). `tests/tools/pictures.js` takes the pictures.
- Three expectations changed. The browser check of v345 counts eleven kinds of ready-made plan, not ten. `checks-v377` and `checks-v378` named 142 as the last file, which holds the mark that the part is whole. They now ask for the last file, whichever it is.

### Known limits
- Not tried on a real phone. The screens were opened and measured in Chromium at 402 px on GitHub; the colours and the speed of 3D on a phone are still to be seen.
- The planner lays rooms in one or two rows of a rectangular building. Any other outline is drawn by hand, and "Fit out this room" fills its rooms where they are rectangles.
- Left out because their documents contradict themselves or were not to be had: Vertiv SmartAisle 175 kVA, Eaton's models with "-M", Schneider's 25 and 45 ft containers, Stulz. The width of Huawei's cabinet with the UPS inside is given nowhere: 600 mm are kept free and can be typed.
- A module shows the kind and place of its cabinets, not the maker's own drawing. Before an order, the maker's drawing counts.
- The app says how the racks are fed. Whether that meets a tier or a standard, the engineer says.

## v379 — 2026-12-31
Built on v378. No new rule, no new APK, no new module.

### Why
Asked for after v378 on the phone: a ramp began after a level piece of 0.9 m behind the door, and it has to be able to begin at the inner edge of the door and rise towards the data hall. That was possible in v378, but only by typing 0 as the landing in the window "Change", and nobody could know it. A second name, "Ramp 1 : 7.1", also stood over a wall with no ramp to be seen under it.

### 1. From the door, or after a landing (142, 137, 140)
- Two buttons at every ramp that lies behind its door: **From the door** and **After a landing**. They are on the card of the ramp in 3D, where the view stays as it is, in the panel of the raised floor, in the window of the ramp, and in "Add a ramp".
- "From the door": the slope begins at the inner face of the wall. A ramp of 8° or flatter keeps its slope and moves to the door; a steeper one uses the length it wins to become flatter, up to 8°. The panels at its top are laid again and counted.
- "After a landing" brings back the 0.9 m, or the leaf and 0.1 m where the door opens over it. Where there is no room for that any more, the app says so and changes nothing.
- A door that opens over a ramp beginning at it would meet the slope with its leaf. The app says so, with a button that lets the door open the other way.
- What was chosen last is what the next ramp and the next raised floor begin with on this phone, except where the door opens over the ramp.
- "Add a ramp" in a short room says how much longer a ramp can be without the landing. In a hall of 18 m² with a floor of 600 mm: 3.65 m and 9.3° instead of 2.55 m and 13.2°.

### 2. Put right
- **A ramp or steps could run through the wall between two rooms**, when one raised floor was drawn over both: only the outline of the floor was looked at, not the wall. The wall now ends what leads onto the floor, a ramp for which there is no room is named, and "Add a ramp" offers none through a wall. A ramp along a wall or with a turn says so too.
- A landing of 0 typed for all doors in the panel of a floor was taken for nothing typed, and 0.9 m were laid.
- The name of a ramp or of steps in 3D stands there only while something of them can be seen: not through a wall, and not under a roof.
- "See it in 3D" looks for a side where no rack stands in front of the ramp.

### Where the figures come from
- ADA 2010 Standards, 405.7: a level landing of 1525 mm at the foot of a ramp. For a ramp that begins at the door the window says that the level floor before the door has to be that landing.
- 0.9 m, the landing the app lays by itself, and the other figures: as in v378 and before.

### What counts otherwise than in v378
- Only two kinds of saved drawings: one raised floor over two rooms with a way that ran through the wall between them, and a floor with 0 typed as the landing for all its doors. 456 answers for old drawings were compared with v378, and all are the same.

### Checks
- `tests/checks-v379.cjs`, and a browser check that taps a ramp in 3D and lets it begin at the door and after a landing again.
- `tests/tools/tap-through.cjs` taps the window of a ramp that begins at a door which opens over it.

### Known limits
- Whether the floor before the door is level and 1525 mm long is not measured.
- A ramp along the wall of its door cannot begin at the door: one turns onto it, and needs the landing for that.
- A name in 3D is hidden by walls and the roof, not by a rack or a door leaf.
- Not tried on a real phone.

## v378 — 2026-12-31
Built on v377. No new rule, no new APK. One new module (142), loaded with the drawing editor.

### Why
Asked for after v377: on a raised floor only steps were to be seen, and the ramp that was wanted did not appear clearly. Steps are for people; racks, batteries and cooling units are rolled, so a sloped ramp is needed as well. A data centre usually has the ramp alone: one opens the door and goes in over it. And the whole application was to be gone through.

The cause: a door could have steps or a ramp, never both, and a ramp could only run straight ahead. A floor 600 mm high needs 4.27 m of ramp at 8°, 6 m at 1 : 10 and 7.2 m at 1 : 12, which a room of 18 m² does not have in front of its door. The drawing then went back to steps, and said so only in a line of the panel.

### 1. A ramp, alone or beside the steps (142, 137, 140)
- **Ramp, Steps, Both:** three buttons at each door, in the panel of a raised floor under "The way onto it" and on the card in 3D. "Ramp" lays a ramp of 8° in place of the steps, straight behind the door and as wide as it, when there is room for one. "Steps" brings the steps back.
- Where 8° have no room behind the door, "Ramp" opens a window with two answers: a ramp as long as the room allows, with its degrees and a warning when it is steeper than 8°, and one of 8° with the height the whole floor would then have. Nothing is changed before one of them is chosen.
- "Add a ramp" looks for every other place as well and shows each as a small plan to scale: slope, length, width, landing, and what stands in its way (a rack, a column, a door that could not be opened any more). "Put it here" lays it. At the top one chooses "The ramp alone" or "Beside the steps".
- A new raised floor begins with a ramp and no longer with steps: of 8° where there is room, else as long as the room allows, with its warning. Steps where no ramp can be. What was chosen last for a floor is kept for the next, from v378 on.
- The shapes: straight ahead, along the wall to the left or to the right, on the left or the right of the steps, each with a quarter or a half turn and a landing there; outside, before the door, which then stands at the height of the floor; and at an open edge of the floor.
- Where no ramp of the asked slope fits, the window says what does: a narrower one down to 915 mm, a steeper one with its slope in degrees, or the height the floor could have.
- "Add steps" does the same for more steps.
- By hand: a ramp or steps are laid on the plan, dragged and turned there. A ramp or a stair that was drawn already can lead onto the raised floor with one tap. In v377 it was drawn on the slab, under the panels.
- A ramp chosen from the list for which there is no room opens that window by itself, instead of only a line of warning.
- Each has its own measures, handrails, material and surface, as the ways of v377. Its picture is unfolded from the side, with the plan under it.
- A ramp with a turn has handrails and raised edges on the sides that are open and none along a wall. The panels round it end at it, pedestals and edge trim follow.
- Counted in the order list, its PDF and Excel, the bill of quantities and the schedule, each with where it lies. The landings are counted with the ramp.
- Checks: outside the floor, through a wall, into the steps or into another ramp, less than 0.9 m free at its ends, steeper than 8°, a landing shorter than the door's leaf, a device or a column in its way.

### 2. In 3D (142, 136, 70)
- Each ramp and each set of steps has its name over it, a ramp with its slope.
- A tap on it opens its card: "Ramp", "Steps", "Both", "Change", "Go near".
- "See it in 3D", in the panel and in its window, goes to it. A slope is seen as one only from the side, so the roof comes off and the walls are cut just over the handrails; "Section" puts them back.
- The walk goes up it, round its turn and over its landings; its handrails hold.
- In the view of a whole building a ramp that was placed by hand is as high as its floor.

### 3. The whole app, gone through
Every tab was tapped as an administrator, an employee, HR and a client, with invented records, at the width of a phone, light and dark, and all of the code was read by a program that looks for names that do not exist. Put right:
- The switch of the phone's notifications was shown as on when it had been turned off in the app (07).
- A shared request without a description ended with "— undefined" (09).
- The tiles of Finance and of Invoices let a large sum run over their edge (14, 15).
- A medium residual risk was cream on white, and could not be read (17).
- In dark mode these could not be read or only with trouble: the badges of HR and of some states, the state of a job in the daily log, chosen states in the project reports, the names of projects in a new advance, the messages of the scanner and a link in QHSE (16, 48, `app.css`). In light mode: the progress of a client's project (08).
- Search and number fields outside a form had the plain look of the browser (`app.css`), the search of the vehicles was too narrow for its own words (19).
- The buttons of a request lie in one row on a phone (09). "1 requests need attention" is now said rightly (03).
- Buttons that have only a sign (edit, delete, close) have a name for screen readers (01, 03, 05, 06, 07, 09, 10).
- In 3D the line on a device's card that says why it does not work flashed up over the picture and was gone: the lightning of the simulation used the same class (111, `app.css`).
- A name in the simulation of the air was shared with the whole app by mistake (99).

### Where the figures come from
- BICSI 002, as given in a study guide for its DCDC examination (the standard itself was not read): ramps for equipment 8° at the most, 900 mm wide or more, landings of 1.5 m.
- ADA 2010 Standards, 405: 1 : 12 for people, 915 mm of clear width, 760 mm of rise for one run, landings of 1525 mm and 1525 × 1525 mm at a change of direction, handrails when a ramp rises more than 150 mm.
- Oracle, access route for its racks: inclines under 6 degrees. The window says so; it is not offered as a rule for others.
- The app's own, and not of a standard: 1.2 m, the width a ramp beside the steps begins with; 0.6 m of floor that stay free at the top of a ramp that is as long as the room allows; and 1 : 4, steeper than which none is offered. Slope, width and length can be typed over.

### What counts otherwise than in v377
- Nothing in a drawing of v377 as long as no ramp is added: floors that were saved with steps keep them until somebody taps "Ramp". 456 answers for old drawings were compared with v377, and all are the same. New to be seen in them: the names over the steps and ramps in 3D.
- An older version of the app that opens a drawing of v378 shows the way of v377 at each door and leaves out the ramps that were added. It does not lose them.

### Checks
- `tests/checks-v378.cjs`, and a browser check that puts a ramp in place of the steps and back, adds one beside them, taps it in 3D, takes it away and places one by hand.
- `tests/tools/tap-through.cjs` taps the new windows, and `app` every tab outside the drawing part (`tap-app.js`).
- Two expected values were changed openly. `tests/checks-v377.cjs`: the mark that the drawing part is whole stands in 142 and no longer in 141. `tests/checks-v376.cjs`: a new raised floor begins with a ramp and no longer with steps.

### Known limits
- A ramp is measures and quantities, not a structural design: its maker designs it, and says what it carries.
- The finder tries whole shapes: straight, one quarter or one half turn. A ramp with two or more landings is not laid.
- A ramp straight behind the door leaves the door's own landing free first: 0.9 m, or the leaf and 0.1 m when it opens inwards. In a hall of 18 m² with a floor of 600 mm there is then room for a ramp of about 13°. Oracle's racks, for one, may not be rolled over that: a lower floor, a ramp outside or a lift is needed.
- A ramp outside before a door changes the level of the door. The drawing does not ask whether the corridor may be used for it as an escape route.
- "What stands in its way" knows what is drawn. A rack must also be able to pass the door: its height and its width are not compared.
- Not tried on a real phone.

## v377 — 2026-12-31
Built on v376. No new rule, no new APK. Two new modules (140 and 141), loaded with the drawing editor.

### Why
Asked for after v376: gas cylinders looked sunken into a raised floor, and one should choose where they stand; a ramp does not always have handrails, and its measures and its material (steel or galvanized) are asked for by the project; a list of what a raised floor and its accessories need, with its ramps, so that it can be ordered; width and depth of a trench by request too, and a trench that lies inside the asphalt.

### 1. What stands on a raised floor (137, 140, and 51, 74, 136)
- A gas cylinder and a turnstile stand on the panels. In v376 they stood on the slab under them, and the floor hid their foot.
- "Stands on", in the panel of a cylinder, a rack, a cooling unit or a UPS: the raised floor, a steel stand from the slab with its top level with the panels, or the slab, with the floor cut out round it. The gap and the size of the stand can be typed, and one tap gives the others of the same kind the same.
- Panels, pedestals and edge trim are counted with those openings, 3D and the walk follow, and the panel says how much a cylinder presses on.
- In 3D a cylinder at a wall is strapped to that wall, one that stands free has a frame of its own. Its strap hung on a channel in the air before.

### 2. The way onto it, by request (137, 140)
- "Change", beside each way in the panel of the floor, opens its own window: steps or a ramp, length or slope (the other follows), width, landing, risers and treads, handrails (none, both sides, left, right), material (painted steel, galvanized steel, aluminium, the floor's own panels), surface (chequer plate, open grating, ribbed rubber, the floor's covering) and raised edges. Its picture, from the side and from above, is to scale with all measures. "Same make" gives the others the handrails, the material and the surface.
- A ramp has no handrails unless they are chosen. Steps have them from three risers on, and not on the side where a wall is.
- A way before an open edge can be moved along it.
- What was asked for is built as it was asked for. The drawing says when it does not fit, when hardly any floor is left at the top of a ramp, when a ramp is steeper than 8° (BICSI 002, for moving equipment) and when a riser is higher than 22 cm.
- Measures are taken as they are meant: 100 or more in a field in metres is millimetres, a tread under 10 is metres. What nobody can build becomes the nearest that can be built. The last word counts: a length typed takes the place of the slope, and a ramp chosen from the list that of what was typed before.

### 3. The order list of a raised floor (140, and 29)
- Whole panels and panels to be cut, perforated panels, pedestals, stringers, edge trim, closing panels, each set of steps and each ramp with its measures, material, surface in m² and handrails in m, stands, and the accessories. For each floor, and for all floors together with how much is for which.
- Accessories are chosen by hand: spare panels and pedestals in %, cable cut-outs with brushes, panel lifters, adhesive and anchors for each pedestal, earthing clamps at every so many pedestals with the conductor between them, a strip and a skirting along the walls (their length is measured on the plan). A figure nobody stated is not ordered.
- On the screen, as a PDF on A4 with a page for the pictures of the ways, as an Excel file, or copied as a message. It is a sheet of the drawing and of its Excel file too. The bill of quantities counts the same.

### 4. Trenches of any width and depth (139)
- How it is made, its width, its depth to the bottom and what is over it are the first fields of its panel, and stand in the bar before one draws. What is typed counts, the rest follows; beside it stands what the rule gives, and "By the rule" goes back to it. Under 10 a number is taken as metres.
- A new rule, "By the project", checks neither depth nor width.
- Asphalt or concrete can be cut wider than the trench on each side: in the section, the quantities, the bill and 3D.

### 5. A slot in the asphalt (141, and 33, 47)
- "Slot sawn in asphalt" is the second way a trench can be made: for micro-ducts, fibre cables and loop wires, sawn into the road and filled again. Width and depth follow from what lies in it, or are typed.
- Its section is drawn at 1:1 to 1:10. The bill has the sawing by width and depth in metres and the filling in litres. In 3D it is a dark line on the road; with "Hidden parts" it stands open.
- Checks: wider than the rule allows, too little over what lies in it, deeper than the asphalt, a power cable in it, and a part that is not under asphalt or concrete (with one tap that part becomes a trench).
- HDPE conduits come as micro-ducts too: 7, 10, 12 and 14 mm.

### Where the figures come from
- Slots: micro-trenching guidelines of the City of Toronto (Appendix X, 2018): 25 mm wide at the most, 55 mm over the duct, not deeper than the asphalt. UK: SROH 4th edition, 60 mm wide at the most, 100 mm of cover in a footway and 175 mm in a road, as given in the notes of HAUC UK; the specification itself was not read.
- Handrails: ADA 405.8 asks for them on both sides of a public ramp that rises more than 150 mm. The window says so.
- Earthing: a draft of TIA-607-B gives every 4th to 6th pedestal. No published share of spare panels and no published amount of adhesive for a pedestal was found, so these fields are empty.

### What counts otherwise than in v376
- The pipe that rises from a cylinder on a raised floor is shorter by the height of the floor.
- A cylinder presses with its whole weight on one panel, by its foot ring; it was reckoned on four feet.
- Ramps are no longer called "handrails on both sides" in the bill. Steps beside a wall say which side has one.
- A perforated panel takes the place of a plain one. Both were counted.
- Panels to be cut at a way that is let into the floor: a panel whose corners are gone and part of which stays was forgotten (71 instead of 62 at two ramps of 1 : 12 in the test room), and strips narrower than about 2 cm were counted (43 instead of 46 at two sets of steps).
- A door with "None" beside others that have a way was counted as a ramp 0.4 m long.
- A ramp longer than 14 m was cut short, and made steeper, although there was room.
- A trench typed 50 to 99 mm wide counts as typed. Before, the rule's width was taken.
- In a trench shallower than its road, the sand over the ducts comes first and the base has what is left; the warning tape is left out where there is no room for it, and the drawing says so. The section showed a negative number there.
- Excel: the sheet "Raised floor order", and in "Trenches" three columns before "Checks" (made as, surface cut wider, filling).
- On the plan and in the DXF a handrail is a line beside the steps. The section of a trench under asphalt or concrete shows the joint and says "sawn and made good".

### Also put right
- The words beside the section of a small trench ran over its title and over the list under it when there were many.
- In 3D an opened trench in asphalt or concrete has a sawn edge and no longer a rim of soil.
- A trench names a duct in it that holds more than it may, and one tap makes it the next size that does. Before, only the duct itself was red.

### Checks
- `tests/checks-v377.cjs` (65 checks), and a browser check that puts a cylinder on a stand, makes a ramp to measure, opens the order list and makes a slot in the asphalt.
- Two expected values of `tests/checks-v376.cjs` were changed openly: the width and the cover of a trench are now set by `dwTnSet`, and the mark that the drawing part is whole stands in 141 and not in 139.

### Added after the release (no change to the app)
- `CLAUDE.md`: the working rules, read by every Claude session that opens this repository.
- `tests/tools/`: the tools v376 and v377 were checked with (tapping through every panel and window, old drawings against an
  earlier version, single files of checks, a script in the real app). Their drawings are invented.

### Known limits
- Ramps, steps and stands are measures and quantities, not a structural design: their maker designs them.
- The conductor of the earthing is counted from clamp to clamp, without the lead to the earth bar.
- A slot lies in asphalt of 100 mm unless another thickness is typed; where the plan shows no surface, it is taken to be in asphalt.
- Rules of other cities for slots differ (some ask for 300 mm under the road): choose "By the project" and type their figures.
- Not tried on a real phone.

## v376 — 2026-12-31
Built on v375. No new rule, no new APK. Four new modules (136 to 139), loaded with the drawing editor.

### Why
Asked for after v375: in the 3D walk one went through a raised floor, through racks and through furniture as through air; the raised floor that is usually ordered (MERO) was not in the catalogue; pipes and cables stood over the false ceiling in 3D; a cable lay beside its conduit and not in it; and cables in the ground had no trench, no section and nothing that says how they are laid.

### 1. The 3D walk: what stops one and what carries one (136)
- Racks, tables, cabinets, machines and devices on the floor stop one, and the camera behind the figure with it. One slides along them. The outline is measured on the shape that is drawn, so it holds for every kind of thing and needs no list. Under a table one does not go; between the posts of a carport one does.
- The slab, a raised floor, pavements, stairs, steps and ramps carry one. A step of more than 30 cm is not taken, an opening in the floor is not stepped into, and past the middle of a stair one is on the next floor of the building.
- A part that moves stops one only while it is shut: the arms of a turnstile, a boom, the doors of a mantrap. The leaf of a door that stands open is in the way as in life.
- The tour, a touched place and "Stand in front of it" go round all of that.

### 2. Raised floors (137, and 28, 32, 33, 51, 79)
- "Compare the types" lists them side by side: MERO Type 5 NB 38 with the figures of the maker's specification sheet, MERO Type 5, Type 6 and Type 3 with the figures of their published data sheets, and four types without a maker for other suppliers. Panel, thickness, weight, load class of EN 12825 with its safety factor and deflection, reaction to fire, covering, stringers and article are fields of the area. What no sheet states is left empty, and every figure can be typed over.
- The way onto it: steps, or a ramp of 1 : 12, 1 : 10, 1 : 8 or 8° for equipment, at each door that opens from the slab, for all doors at once or for one of them, or at the open edge where there is no door. It is on the plan, in 3D and in the BOQ, and the panels it replaces are not counted. Its words stay on it, and the number of the door stands in front of the leaf, not on the steps.
- In 3D the panels are closed and lie joint by joint. What stands on the floor is lifted with it, and with one tick the switches and readers on its walls count their height from it.
- Checks: a loaded rack on four feet against the class, a height or a thickness the type is not made for, no room for the ramp, something that stands in the way of it.
- A new raised floor starts with the type chosen last on the device (at first the NB 38) and with steps at its doors. One that was drawn before keeps its counts; 3D shows plain steps at its doors, and its panel says that they are not counted until a way is chosen.

### 3. What one sees in 3D, and "Hidden parts" (138, and 37, 47, 71, 73, 85, 88, 133)
- Over a false ceiling, trays, conduits and cables lie on the underside of the slab and are not seen, as on the site: only what comes down through the tiles is. The same holds for what lies in the slab, in a wall under the plaster, under a raised floor and in the ground. The bodies of lamps, loudspeakers and cameras that are let into the tiles belong to it too.
- "Hidden parts" in the bar of the 3D view and of the walk shows all of it for explaining: the tiles become clear, a conduit in the slab or in a wall lies in its open chase, a trench stands open. When the view opens, one line says how many runs and cables are partly hidden and where, with a button that shows them.
- The exports of 3D have the same tick. In GLB, OBJ and DXF everything then lies in its true place, for other programs.
- The discharge pipe of a gas system hangs in view under the ceiling as before, or is put over it with one choice; its nozzles then come down through the tiles.

### 4. A cable lies in its conduit, tray or trunking, in every system (138, and 33, 113, 133, 134, 135)
- In 3D a cable that goes along a run lies in it: on the middle line of a conduit or a trunking, in its lane in a tray. It leaves at a box and goes on to its device in the same conduit.
- A cable that is drawn along a run goes into it by itself. A run that is drawn along cables takes them in and offers the size that holds them. Fire alarm, power and low current keep apart unless they are put together by hand, and a cable that was taken out by hand stays out.
- In a drawing made before v376 the panel of such a cable says "It goes along CD-01 and is not in it yet", and one tap puts it in, or all of them. The design checks of the drawing name it too.
- "How the cables are run", in the menu of the drawing: for each system the conduit of its cables, where they go (over the false ceiling, under it in view, in the slab, under the raised floor, in the ground) and how they come down (on the wall, or in it under plaster). New cables and the fire alarm loop follow it; those drawn before change with the button under their system.
- The BOQ counts the chases in the walls and the deep boxes at ceiling devices for what is cast in or plastered over.

### 5. Trenches (139, and 28, 29, 30, 33, 52, 58, 79)
- "Trench" stands beside tray and conduit. It is drawn by hand, or dug with one tap for all ducts and cables of the drawing that lie in the ground without one.
- Depth, width and layers follow from what lies in it, from the surface the plan shows over it (soil, grass, gravel, farm land, paving, asphalt, concrete, a floor slab), and from the rule that is chosen for it: usual practice, UK, USA or Hong Kong. Every figure can be typed.
- **Its section** is drawn to scale: the surface with its base, the soil put back in layers of 150 mm, the warning tape with its words, the cable tiles, the sand, the ducts with the cables in them, the bed, all with dimensions and words. The dimensions add up to the depth. It stands in the panel, on the sheet "Trench sections" and, with "Put it on the plan", as a picture on the plan that follows the trench, in the PDF and the DXF too. Trenches made alike share one section (A–A).
- Ducts lie in one or more rows, in sand or in concrete with spacers; power and low current stand 300 mm apart or over each other.
- Schedule, Excel and BOQ: metres dug and filled back by size, sand, concrete, soil left over, warning tape by its words, tiles, and the surface that is broken out and made good.
- Checks: not deep enough for the surface over it (with one tap the part under the road becomes a trench of its own), too narrow, a cable without a duct that is not made for the ground, tape that lies in the base of the road, and sides that have to be held.
- In 3D the ground is whole. With "Hidden parts" the trench is open in steps, layer by layer, with the tape, the ducts and the cables, out to the pole and through the wall of the building.

### Where the figures of the trenches come from
- UK: SSEN cable laying guide (power), Openreach duct laying guide (telecom), Street Works UK volume 1 (colours). USA: NEC Table 300.5. Hong Kong: EMSD code of practice for the electricity (wiring) regulations, 2020. Trench of 300 mm at least: National Grid CA6A/7. Concrete of 75 mm round ducts: duct bank specifications of US universities and states. Colours of the tape: APWA. Paving and asphalt: standard drawings of UK highway authorities. Sides from 1.5 m: OSHA 1926.652.
- "Usual practice" is said where no text of a standard could be read: 600 mm, 800 mm under traffic (German guides to DIN VDE 0100-520), tape 300 mm over the top, 100 mm of sand, the base under a road, topsoil, and high voltage under the rule of the USA. The sheet names the rule and where it comes from.
- No published Iraqi specification for trenches was found. Where the client has one, type its figures.

### What counts otherwise than in v375
- No saddles for conduits in the ground, in the slab or in a wall.
- A cable that starts at a rack counts under the system of the device it goes to. It counted under the first system that uses such a cable, which was CCTV for most data cables.
- With the automatic rise, a cable that lies in a trench counts its way down into it and up again.
- Two things that lie in one trench are no longer reported as a clash; two trenches that cross at the same depth are.
- A conduit that 3D carries on from its end to the devices is not counted until "Count it" is tapped; the panel and "How the cables are run" say how many metres it is.

### Also put right
- The wall over two openings that were drawn on one spot keeps its two sides in 3D.
- "Clips" chosen for a loop of the fire alarm is kept as said by hand, as for any other cable.
- A fisheye camera hangs at the ceiling of its room, also where that is lower than 3 m.
- Grass no longer grows through paving, parking bays, pools and roads that lie on a lawn.
- A door between two raised floors stands on them. The cable of a wall outlet ends at the outlet.

### Checks
- `tests/checks-v376.cjs` (72 checks), and a browser check that chooses the raised floor, puts cables in their conduit, digs a trench and puts its section on the plan, shows the hidden parts in 3D and walks up the steps, against a rack, a table and a wall.

### Known limits
- The load class of the MERO Type 5 NB 38 is not on the sheet that was at hand: it is empty until it is chosen. That sheet says "non combustible" in its text and B2 (DIN 4102) in its table; B2 is what is entered. In what could be read, MERO publishes no load and no weight for Type 3.
- What is lower than 25 cm does not stop one in the walk. Trays, conduits and other installation do not either.
- A trench has one depth and one section for its whole length: where what lies in it changes, draw it as two. Its volumes are those of the ground as it lies.
- The figures of "usual practice" and of the rules are for planning. The authority or the client's specification decides.
- Two conduits that end at one detector are drawn with one drop. From outside a building its slabs close the view, so "Hidden parts" changes nothing there; look at a floor or walk inside.
- Not tried on a real phone.

## v375 — 2026-12-30
Built on v374. No new rule, no new APK. Four new modules (132 to 135), loaded with the drawing editor.

### Why
Asked for after v374: the code on a printed drawing opened only the app and not the drawing; the writing on the units of a rack could not be read; cords and cables needed more craft; a cable tray is sometimes under the raised floor and sometimes on a wall; the cables that join fire detectors to their panel looked unprofessional; "Cable" and "Conduit" were the same two buttons in every system.

### 1. The code on a printed drawing (01, 05, 27, 28, 29, 90)
- It opens the drawing itself, with its project chosen in the list behind it, and from the sheet of a rack the elevation of that rack. The app's own scanner does the same.
- Why only the app opened: what the code pointed at was kept in memory alone, and an update, "Try again" or a new sign-in starts the page again. It is now kept on the phone until the drawing has opened, 30 minutes at the most. The server is asked for that one drawing by itself, so a long list or a slow line does not hold it up.
- A strip on top says what the sheet is worth: the latest, changed after the sheet was made, or out of date with the revision to work from. "Project" on it opens the project. While the drawing is on its way it says so, and says when the phone has no connection, when drawings are not part of the person's access, and when the drawing was deleted.
- The labels of devices (`?dev=`) are kept the same way.
- Sheets printed before v375 open their drawing too. The code of a rack's sheet opens the rack only when the sheet was made with v375 or later.

### 2. Rack drawings that can be read (28, 41, 42, 59)
- The PDF has a sheet for each thing: the elevation with its list beside it, the rear when something is there, the 3D views with the budget, the patched units from close by, and the cords port to port. On A3 the elevation is at 1:10; it was 1:20.
- Names on the units are dark on a white plate and as large as the unit allows. A name that does not fit is written short (PP1, SW2) and in full in the list. U numbers stand on both sides, every fifth one bold.
- On the screen a U is 20 to 30 pixels high instead of 10, and a tap on a unit goes to its line. New views in "Rack in 3D": Patching, and Patching from the left.

### 3. Cords and racks in 3D and in the walk (34, 56, 59, 74, 86, 96)
- Cords go straight from their ports into finger ducts with covers, to the side in the order of their ports, and down in round bundles through rings, held as chosen in v374.
- Racks in the walk show names, U numbers and the real fronts of their units. U1 starts 5 cm lower, so that the door head no longer hides the highest unit.

### 4. Where a cable tray runs (132, and 33, 47, 52, 58, 73, 85)
- Every tray, ladder, basket, trunking and conduit has a place: at the ceiling, under the raised floor, or on the wall. A new one takes it from where it is drawn: over a raised floor it goes on the slab between the pedestals, along a wall it goes on brackets. The panel of the run, "Where it runs", changes it with one tap, with what lies in it and ends on it.
- Height, supports (brackets, floor stands), plan (dashed under a floor), legend, schedule, Excel, clashes and the lengths of cables follow the place. A height typed by hand counts before it.
- A run that comes off another one stays with it, at its height, so that they meet in a flat tee.
- A run drawn before v375 stays where it was. Over a raised floor its panel offers "Put it under the floor".
- In 3D a cable comes to a run over its rail and bends down into it, and a cable under a floor enters a rack through its base.

### 5. The loop of a fire alarm panel (134)
- "Wire the loop", in the list of fire alarm devices, lays one cable from the panel past every device and back: a short way round, square to the walls, along corridors, through few walls, inside the building, beside other devices. Too many devices for one loop make several.
- Each device gets its loop and its address in the order of the cable, and an isolator every so many and at the border of a detection zone. "Keep, fill the rest" leaves typed addresses alone.
- The plan shows the way round, "L1 A" and "L1 B" at the panel, one line of words for the whole loop, and the address under the number of each device (View has a switch for it).
- A schedule in the order of the cable with metres and resistance, in the sheets and in Excel; isolators, end of line devices and sleeves with fire stop in the BOQ.
- Checks, which only warn: a loop that does not come back, devices each with a cable of their own to the panel, a spur, a device on no cable, an address used twice, more than 32 devices without an isolator (EN 54-2), more loops or devices than the panel takes, and more than 2 km of cable.
- Loops drawn by hand are read and shown the same way. A device that is moved takes its cables along, one that is deleted leaves the loop closed, and a new one goes in with "Add it to the loop".
- A new fire alarm cable is a named fire-resistant one, standard PH30 (BS 5839-1), and no longer "fire-resistant" without its class. PH120, for an enhanced system, is one tap away. Cables drawn before keep their type.

### 6. The cables and conduits of each system (135, and 33, 45, 47)
- "Add a device" shows, for each system, its own cables by what they are for and its own conduits by where they go. Access control: card reader, lock, contact. Gas suppression has its discharge pipe apart from its cables. Before, each system had one cable and one PVC conduit of 25 mm behind two buttons with the same words.
- A cable drawn from a device takes the kind that such a device got last in this drawing, else the kind it needs. Data points, which have no kind of their own, take the one other devices of their system got.
- A cable of any system can lie in a conduit of its own ("Conduit of its own"): counted with its couplers, saddles and boxes, drawn in 3D, and checked for its fill (NEC chapter 9, table 1) with the size to take.
- A conduit belongs to its system: it is hidden with it, named in the schedule, and red for the fire alarm. MATV and IPTV have Cat6 and Cat6A. Power and lighting no longer list two cables twice.

### 7. Cables and conduits in 3D as they are fixed (133, and 47, 71, 85, 88, 96, 107)
- A cable has its own thickness (6.5 mm and not 36), lies against the ceiling and the walls beside the others, is held by clips, goes through a wall in a sleeve closed with fire stop, and enters its device through a gland. From far away it is drawn a little wider, so that it does not get lost; the 3D files keep the true size.
- A conduit has bends, couplers and saddles, and goes down to what it serves. A detector sits on its round box. A camera in the middle of a room hangs from the ceiling, without the arm of its wall mount.
- Cables that come to one device go in side by side without crossing.
- In the 3D view of a building a cable to another floor goes down on the cable ladder of the shaft, or along the wall and through the slab in a sleeve, and on to its device there. It was a pipe of 7 cm that ended in the air under the ceiling.
- In the walk "Show its cable" lights the cable itself, along the ceiling, in its tray and down the wall, also to a device on another floor. The light is thick enough to be seen on a phone. A fire detector has "Show its loop": the whole loop from the panel and back, with its address. "Show its way" of a TV or fibre signal follows the cables too.

### 8. Words on the plan (27, 29, 30, 31, 79)
- Names of rooms and areas, numbers of devices and the words of cables and trays take a place where no wall, rack, tray or cable runs through them, on the sheet and on the screen. The words of a cable stand beside its line and no longer on it. On a small screen a room name goes to a corner of its room, is drawn smaller, or stands without its area, before something runs through it. A place chosen by hand stays.

### Also put right
- Outlets, switches and buttons over a raised floor count their height from the floor one stands on. They were drawn under it.
- On a phone the tool bars of cable, tray and conduit keep each field beside its own buttons.

### Checks
- `tests/checks-v375.cjs`, and a browser check that opens the app from a code, lays a loop, shows it in the walk, changes the place of a tray and opens the rack. Five checks of earlier versions were changed on purpose with what they check: the scale and the pages of the rack sheet, the words of a cable beside its line, which file loads last, where the discharge pipe of gas suppression is offered, and how the BOQ of a conduit is asked for. The browser check of Cat7 (v353) now chooses the cable in the list of the tool, as a person does.
- New for every version: no file may take the name of a function of another file without keeping it.

### Known limits
- A loop takes the devices of one floor. Its panel can be on another floor of the building, through a shaft. One loop past the devices of several floors is not laid by the tool.
- How many devices and metres a loop takes is confirmed by the maker of the panel; type both on the panel.
- In 3D a second cable that passes exactly along a line of detectors or domes touches their boxes, and a cable that crosses a conduit on the ceiling goes through it.
- A run that turns and changes its height at one point is drawn with a plain corner, and a note says so.
- Not tried on a real phone.

## v374 — 2026-12-30
Built on v373. No new rule, no new APK, no new module.

### Patch cords in 3D (86)
- They no longer hang in loops in front of the rack. Each leaves its port with its plug and boot, goes into the cable manager beside the unit, or one with up to 2 empty U between (or along the edge of the unit where there is none), to the nearer side, down that side in one bundle beside the rail, and in again the same way. A panel and its switch that touch, or share one cable manager, are joined straight through it.
- Fibre and copper lie in bundles of their own. The cord that comes from furthest lies at the back. With many cords the bundle grows into the room there is and stays behind the door.
- **Velcro tape** holds the bundles: a wide strap with its end lapped over, by the ports, at the rail and every 20 cm or so down the side. Each rack has its choice in the rack sheet, "Patch cords held together by": Velcro in black, blue, red, yellow or green, nylon cable ties, or nothing. Kept in `p.tie` of the rack.
- Rings on the rail carry the bundle, and a cable manager has real rings that stand out from it.
- The rack in the 3D view and in the walk now shows its cords too, laid by the same code. Before, it showed none. At the lowest detail they are left out.

### Rack sheet (28, 41)
- A unit marked red is told why and what puts it right: "FO starts at U42 and is 42 U high, so it goes out of the top of the rack (U42). Set its height to 1." Two units in one place are both named, with the U they share.
- "Height" is now "Height (U)", with a line that says it is the unit's own height and not the rack's.
- The buttons stand apart from one another and from what is above them.
- Patched units with no cable manager beside them are counted, and one button puts managers in the free U next to them. They are real units: they count in the lists and the BOQ. Undo takes them out.

### Words that are not marked (app.css)
- A long touch no longer marks the words of buttons, tabs, menus, field names, headings of sections and the drawing of the rack. What a record holds, tags in the head of a sheet, notes, messages, and what is typed in a field can be copied as before.

### Checks
- `tests/checks-v374.cjs`, and a browser check of the rack sheet, the rack in 3D and the walk.

### Known limits
- Rings on the rail and what holds the bundles are only drawn. They are not in the lists or the BOQ.
- Cords between two racks, and to units on the rear rails, are counted but not drawn. At most 400 cords are drawn in one rack.
- A cord is drawn along its way in the rack; the length to order still comes from the list, as before.
- Not tried on a real phone.

## v373 — 2026-12-30
Built on v372. No new rule, no new APK, no new module. A repair, and a check of every screen by tapping its buttons.

### Repaired
- In the 3D walk, Systems: "Smoke, fire, water" and "Drive a vehicle" did nothing but show "Select hit a problem". The same was true of the button of each saved view under Present. What they do was written for HTML and put on the button as it was (`&quot;` in place of a quote). The place that makes the buttons of the bar now takes it back (`_dvAct` in 93), and 99 no longer turns quotes round by itself.
- That message named the drawing tool behind the 3D view. In the 3D view it now says so (28).

### Checked
- A new browser check opens the groups of the 3D bar, reads every handler as a script, and taps the two buttons (`tests/browser-test.mjs`); `tests/checks-v373.cjs` checks the way back from HTML for all kinds of text.
- Every tab of the app for the admin, HR, an employee and a client, with sample records, by tapping each kind of button in it; the tools, sheets and menus of the drawing editor, the 3D view and the walk; and each of the 224 kinds of device, in the editor and in 3D. After each tap: no error, no handler that is no script, no "undefined" on the screen. The faults found are those above.

### Known limits
- Tapped on a computer with made-up records and without the server: signing in, sending, and what depends on real records were not tried. Not tried on a real phone.
- In the walk some buttons deep inside its sheets were not reached in the time given.

## v372 — 2026-12-30
Built on v371. No new rule, no new APK. Three new modules (129 to 131), loaded with the drawing editor, and one new data file of 2.5 MB that is fetched when somebody first shows the person of the walk.

### Why
On a phone the person of v368 looked unreal, and the vehicles of v369 looked plain. Asked for: a figure that looks like a real person, with more choices of hair, beard and head, and more realistic vehicles, with more choices.

### 1. The person who walks (129)
- A real human mesh in place of drawn shapes: head, eyes that blink, hands, clothes with folds, shoes. It walks, runs, presses, sits at the wheel and is seen by the drawing's cameras as before.
- Until its file is on the phone, or when it cannot come, the figure of v368 stands in. The file is kept through later updates.

### 2. My character (130)
- Pages for hair, beard, eyes, face, body, clothes and the code. 13 cuts of hair with four kinds of sides, 9 beards with length and thickness, hairline, brows, eye colour, six frames of glasses with tints, about 100 measures of the face in groups and some ready faces, build, muscles and belly.
- Clothes: quilted, work and safety vest, field jacket, suit; T-shirt, polo, long shirt; jeans, plain and cargo trousers, dungarees; four kinds of shoes; helmet, cap, woollen hat.
- "Private code": copies a look as a line of text and reads it on another phone. It holds no name and no picture. A look stays on the phone, it is in no drawing and is sent nowhere. What was chosen in v368 stays.
- The first figure has an ordinary face, nobody's.

### 3. The vehicles (131, 117)
- New bodies for cars, pick-ups, vans, buses and the cabs of lorries: one surface that runs round the corners, with even seams, lamps with their parts, grilles, bumpers, mirrors, eight patterns of wheels, and a cabin with seats and dashboard. No maker's marks.
- 13 more kinds, 35 in all: small city car, sports coupé, estate, compact crossover, large saloon, electric saloon, people carrier, square off-roader, large pick-up, small van, passenger van, lorry with a flat bed, concrete mixer.
- To choose, on the drawing and in "Drive a vehicle": 23 colours, finish (glossy, metallic, pearl, matt), roof colour, wheels and their colour, tint, trim, roof rack (rails, bars, box, basket, ladder), lettering and its colour. Buses and lorries: finish, roof, windows, lettering.
- The traffic of the walk uses the new kinds.

### Files
New: 129-dwg-figure.js, 130-dwg-me-panel.js, 131-dwg-bodies.js, models/figure.bin, tools/figure/ (makes that file, not loaded by the app), tests/checks-v372.cjs.
Changed: 01, 12, 67, 109, 115, 117, 118, 119, 122, 128, app.css, sw.js, build-min.js, audit-package.js, README.md, tests/checks-v371.cjs, tests/browser-test.mjs. `_dwNetReady` moved from 128 to 131.
The data of the figure comes from MakeHuman's models (CC0 1.0).

### Known limits
- Not tried on a real phone. The pictures were looked at in a browser without a graphics card, so the speed on a phone is not known. Look, Simple is the lightest way to see them.
- Time of one picture of a road with ten vehicles on that computer, v371 → v372: from outside the same (about 187 ms), in the walk with the figure in sight 251 → 298 ms.
- When the figure runs in a long shirt under a vest, a corner of the sleeve can show behind the armpit.
- The figure's file needs a signal once.
- Sizes and turning circles of the new kinds are typical ones, as those of v369.
- Someone still on v371 sees a vehicle of a new kind as the first kind of its group, and none of the new choices.

## v371 — 2026-12-30
Built on v370. No new rule, no new APK. Nine new modules (120 to 128), loaded with the drawing editor.

### Why
Asked for by William on 28 December: instancing, PBR materials, splines, subdivision surface, feather groom, rigging, volumetric light, emission, motion blur and tone mapping, in the drawings and in their 3D. On the same day he said that 3D stutters on his phone, with one floor too, so speed came first and everything heavy waits until it is switched on.
What v354 to v370 already had is used and not built twice: the walk, the night, the vehicles, the moving doors and gates, the person, the saved views.

### 1. Instancing (120, 128)
- A thing that repeats is kept once with a list of its places: chairs, cars, trees, detectors, windows, door leaves. Found by what it is made of, so nothing has to be marked. The near ones are drawn in full, the far ones lighter.
- The GLB holds it once with its places, the 3D DXF as a block with inserts, on a layer of its own ("3D-GF-BLOCKS" for the ground floor of a building). The test building: GLB 18.5 to 6.1 MB, DXF 24.0 to 6.4 MB. Shape and place are the same, compared face by face.
- OBJ stays as it was: the format has no places.
- The plan's own DXF had its symbols as blocks before.

### 2. PBR materials (121, 122)
- The joints of blocks, bricks, tiles and paving, the weave of fabric and the grain of wood have depth and roughness, seen near by only. A car's paint has a clear coat. The GLB carries the same as normal, roughness and clear coat.
- What a surface reflects of the sky is worked out from nine numbers instead of a picture read four times a point.

### 3. Splines (126)
- "Curved" in the panel of a cable or an area: a smooth line through the points, on the plan, in the DXF, in 3D and in the cable's length. Its points can be moved, added and taken out, and it is turned, mirrored and copied with its floor.
- An area kind "Ground of any shape": grass, footpath, paving, asphalt, concrete, gravel, soil, sand or water, with a kerb if wanted. Square metres and kerb metres go into the quantities. In 3D with grass blades or moving water. A pond wholly inside a lawn is cut out of it, on the plan's square metres too; what only crosses its edge, like a path, lies on it and both are counted in full.
- A cable in 3D is one tube bent round its corners.

### 4. Subdivision surface (122, 123)
- Pillows, sofa cushions, trimmed hedges and the person in a camera's picture are rounded by Catmull and Clark's rule from a coarse cage.

### 5. Feather groom (123)
- Grass blades round the eye on lawns, in four kinds chosen on the area (lawn, artificial turf, long lawn, meadow), leaves on hedges. At most 4,200 tufts at once. Feathers themselves have no place in a building drawing: the technique is used for blades and leaves.

### 6. Rigging (128, 73)
- In the GLB and the 3D DXF a door leaf, a rack's door, the arm of a barrier, the wing of a gate and the head of a PTZ camera are parts of their own with their origin on the hinge.
- "Doors open and close (animation)" in the export puts the movement into the GLB. Off by default.
- In the view itself they move in the walk since v360 to v369; that was left as it is.

### 7. Volumetric light (125)
- Under Look: "Sun shafts" by day, from the windows the sun stands before down to the floor or the first wall; "Beams under the lamps" by night, for downlights, floodlights and street lights that are on. Panels and bollards spread their light all round and have no beam: the button says so. Outside and in the walk. Off by default.

### 8. Emission (124, 125)
- Night from outside: the drawing's own lamps light floors, walls and yards, each with a soft ring. The walk had its lamps since v361.
- "Light levels in lux" (three dots menu of a drawing with lamps): lines of equal light with their numbers, average and least of each room, on the plan, on paper, in the DXF (layer E-LITE-LUX) and in the Excel file. Off by default. An estimate from lumens, height, walls and half of the light coming back; it reads no photometric file.

### 9. Motion blur (127)
- "Film" under Present: once round, down to this view, through the saved views, or the tour of the rooms in the walk. Every picture is drawn in full, one to sixteen times while the shutter is open. MP4 where the browser can, else WebM. It takes longer than the film lasts and says how long.
- Not in the view that one turns by hand, nor on the plan: there it would only smear what one looks for, and cost several pictures for each.

### 10. Tone mapping (125)
- "Film" (as before) or "True colours", and a brightness, under Look. Kept on the device. Printed pictures keep the look they had.

### Speed
Time of one picture on the same test computer, without a graphics card, 585 × 960 points, v370 → v371: one floor with furniture 403 → 195 ms, a yard with trees and cars 642 → 337, an open office of 200 desks 595 → 408, a building of six floors 1307 → 823, one floor of it alone 681 → 461. A phone's own figures differ; the share should be alike.
- The fine shade in the corners is worked out in half the size with a quarter of the looks (121). What a phone was found able to do is remembered for the next opening.

### Corrected on the way
- A cut through a drawing with trees showed the trees dark blue (93).
- The water of a fountain's bowl flickered (57).

### What changes in old drawings
Nothing in plan, sheets, quantities, Excel and DXF of 14 invented drawings, compared character by character with v370. In 3D: rounded cables, pillows, trimmed hedges, depth in the joints. In the 3D files: blocks and nodes instead of loose faces.

### Files
New: 120-dwg-instance.js, 121-dwg-frame.js, 122-dwg-surface.js, 123-dwg-groom.js, 124-dwg-lux.js, 125-dwg-light.js, 126-dwg-spline.js, 127-dwg-film3d.js, 128-dwg-model3d.js, tests/checks-v371.cjs.
Changed: 01, 12, 28, 29, 37, 47, 57, 67, 71, 73, 93, 113, 119, app.css, audit-package.js, build-min.js, sw.js, README.md. `_dwNetReady` moved from 119 to 128.

### Known limits
- Not tried: a real phone, William's own drawings, a real browser's video encoder (the film files were made with another encoder in its place and opened clean), Blender and AutoCAD themselves. The files were read back and compared here.
- Someone still on v370 sees a "Ground of any shape" area as a plain zone and a curved cable as a line of many points.
- While one walks inside, things are not kept once: doors and switches move by themselves there.
- The light levels do not take the place of a lighting design.

## v370 — 2026-12-30
Built on v369. No new rule, no new APK, no new module.

### Why
Asked for by William on 28 December, when v352 stood on GitHub: review the whole app and correct what is found. More than 110 faults were corrected. One check for nearly every one of them stands in `tests/checks-v370.cjs`; each fails on v369.
The corrections were made on v353 and then laid on v369, so everything of v354 to v369 stays.
Read line by line: everything added or changed from v348 to v352, and all of the records, money, reports, QHSE, requests, maintenance, backup, calculator, pole, solar, site and gas modules.

### Records and people (01, 03, 06, 07, 09, 11)
1. A space after a person's name in Users made two people of one: 0:00 hours on the Dashboard, no Edit button.
2. Editing an old entry with typed hours and no times saved 0:00 hours. The same for old overtime, which could not be corrected.
3. An older entry opened while the location was being found was saved in place of the new one.
4. A second project added to a saved entry stood as Closed when the first had been closed on the Board.
5. An entry, overtime or trip of a deleted project lost its department when it was saved again.
6. An entry whose times cross another can be corrected again when its person, day and times stay.
7. The automatic e-mail of an entry on several projects names each project with its own hours.
8. A person with a nametag and an account is renamed in both. Before, they saw none of their own entries afterwards. Such a person can be edited in Nametags again.
9. Renames wait until the older records are on the phone; entries older than 120 days kept the old name.
10. A switch in E-mail, WhatsApp or Scheduled Reports writes only itself. Tapped before the settings had arrived, it could replace keys and recipients.
11. A backup reads lists that have not arrived, or names them. It said it was complete without them.
12. The Recycle Bin asks before it writes an old copy over a record in use; a restored entry takes the person's present name; purging an old copy of a drawing keeps the plan of the one in use.
13. A trip shared by two departments follows a rename and is in both departments' e-mails.
14. A half-written task in Work Instructions stays when another category is tapped, and the category's name can be read on its dark heading.

### Money (14, 03)
1. A lump-sum labour line counted as one hour on quotations and in the project's estimate.
2. P&L card and month table showed 7:20 as 7:18.
3. Open advances on the Dashboard are in Latin digits on an Arabic phone too.

### Maintenance, assets, reports (04, 05, 08, 12, 22)
1. A maintenance visit closed the round of another system of the same project.
2. The history of a schedule was cut at 20 rounds, and Done tapped twice on one day counted as two.
3. Importing assets made one device of all rows with N/A as serial number; an imported device kept the area, site and code of its old project; the app's own Asset Report could not be imported again.
4. A saved system report showed its FAIL beside another item after the check list had been edited.
5. Save waits for photos and drawing pages that are still being prepared. They went missing, or into the next report.
6. Update could store a second copy when two report forms were open.
7. "Load from Daily Log" for one site takes visits that covered two sites.
8. The client's page shows the newest maintenance rounds, and with "approved entries only" it no longer shows returned and pending entries.

### Documents, Excel, QHSE (02, 44, 48, 49)
1. After Reset all sequences two records could get the same number. A number in use is passed over.
2. A document number typed in Reports was stamped on the PDF of another screen.
3. The Excel of a report holds figures as numbers. Serials, phones, times and codes stay text.
4. The audit pack in Excel has every field that was filled in.
5. The Leaves sheet adds up to its own total; the handover dossier lists a document once; a QHSE register names the filter it was made with.
6. Invoices and quotations say "For:" at the top, QHSE records "Date:"; they said "Period:".
7. A signature just drawn is asked about before another record opens over it.
8. A permit that has ended is named from that minute, not from the next day.
9. QHSE documents keep their closing strip with their last lines; the last row of a Daily Log in Arabic keeps its direction on paper.

### Requests, clients, field work (09, 13, 18, 24)
1. A request changed on a phone without a signal wiped the arrival time recorded meanwhile.
2. "Resolved" and "Finished" stop the SLA clock; "Not completed" does not count as closed.
3. A project's baseline set without a signal put back old areas, sites and prices.
4. A visit shared between projects reads its fence, stands under each project on the Board and in each project's footprint. A task worked on yesterday no longer reads "Idle 30 d".

### Drawings: plan, quantities, copies
1. **Copies of a floor:** patch cords, doors with their access control, recorders, switch names, own cable types and cable settings go along; doors keep their place on floors drawn in other units; cameras stay on their carport.
2. **Network points:** a copy no longer carries the labels typed for the first; the data ports of a power floor box can be patched; a port taken out takes its link with it; a wall outlet dragged elsewhere sits on the wall there.
3. **Cable tray:** couplers between two runs end to end, the corner of a closed ring, a drop at the far end, finish and spacing after Undo. Containment lengths are numbers in Excel. Containment switched off stays off.
4. **Cables:** several cables in one line count as that many between the floors, on the riser diagram and in Excel. The rise under a raised floor starts at the floor. Undo of a cable's last point.
5. **Match properties:** outlets, carports, solar arrays, poles and gas nozzles keep what belongs to their place, and what hangs on them follows.
6. **Poles:** the clamps of a box were ordered twice; a mast on the roof was ordered with a foundation; cameras follow the height of a square pole.
7. **Solar calculator** takes solar carports in. **Sizes outside their limits** say so; they were cut down without a word.
8. **Roads:** crossings and entrances stay in place when a road's length is typed; the surroundings of a building ask before they are drawn twice.
9. **View-only people** could turn a door round.

### Drawings: AutoCAD plans
1. Floor names past the tenth, B02, LEVEL -1 and sheet numbers; mirrored texts and arrays; blocks inside other blocks.
2. The walls being looked over are kept when the drawing is left another way than Back; "They are right" settles all floors; a gap answered on a second run stays closed; stairs are not added twice.
3. The symbols read before are offered again only where their device is gone; Undo gives a camera's turn back.
4. A building made from a file with one refused save leaves nothing half made.

### Drawings: 3D
1. **Black walls.** The pictures of blocks, concrete, boards and floors were kept in the graphics chip's memory. A phone empties that when it is short of memory or the app was in the background, and those walls stayed
   black until the app was opened again. They stand in ordinary memory now, and an empty one is painted again (`dw3Cv`, `dw3CvOk` in 32), also the sky, the gas panel and the number plates of the walk.
2. The last stair and a ramp that go down no longer climb through the roof. Boxes on poles, wall cabinets and their cables are at their height, also in the building's sections.
3. Models sunk in the wall or in the air, turnstiles and barriers of a size of their own, bath taps, manhole chamber, the sidewalk beside an entrance, a handrail across a doorway.
4. A closed building gives its memory back.

### What changes in old drawings and records
- Quantities: the doubled clamp line of boxes on poles goes. A mast on the roof with no fixing chosen has no foundation, J-bolts, earth rod or pit. Lines of several cables between floors count all of them. A kept solar calculation whose size was not typed takes carports in.
- 3D and building sections: boxes, wall cabinets, square poles, stairs and ramps that go down.
- Records: SLA of requests named Resolved, Finished or Not completed; hours of lump-sum labour lines on quotations printed again; more columns and number cells in Excel.
- Ten invented drawings (a hospital of six floors, a data room, a car park, a pole) were compared between v369 and v370: plan, quantities and Excel are the same, 3D differs only in the stairs, ramps and square poles named above.
- What was lost before does not come back: emptied hours and departments, cut histories, merged devices. Importing the asset file again brings the devices back.

### Files
New: tests/checks-v370.cjs. No file taken away. Modules changed: 01, 02, 03, 05, 06, 07, 08, 09, 10, 11, 12, 13, 14, 18, 20, 22, 24, 27, 28, 31, 32, 33, 35, 42, 43, 44, 47, 48, 49, 51, 52, 53, 54, 57, 58, 60, 67, 69, 70, 71, 72, 73, 74, 75, 78, 80, 81, 83, 84, 85, 93, 114, 117, sw.js, audit-package.js, tests/browser-test.mjs, tests/checks-v342.cjs, tests/checks-v366.cjs, README, min/.

### Known limits
- The black walls were seen in William's picture, not made to happen here: the cause is worked out from the code and from which walls were black.
- What v354 to v369 added (89 to 119) was not read in this review. It was tried together with the corrections: all checks of those versions pass.
- The older parts of the drawing editor (27 to 41, 45, 51, 55, 56, 59, 60, 62 to 65, 68) were read in full for v347. Here their changes since then were read and they were tried with random edits and invented files, not read whole again.
- Two crews without a signal who each close a site of the same maintenance round: the last phone to connect overwrites the other. Tap the site again in Maintenance.
- A schedule takes two areas with a site of the same name as one site.
- Status names in Arabic or Kurdish are not recognised as closed.
- Not tried: a real phone, a real browser in this review, paper, the DXF in AutoCAD itself, William's own data.

## v369 — 2026-12-29
Built on v368. No new rules, no new APK. Three new modules (117, 118, 119), loaded with the drawing editor.

### Why
Siwar asked for more cars and other vehicles, in both ways: placed on the drawings, and driven in the 3D walk to follow the systems, such as the drive-thru, access control and barriers.

### 1. Vehicles on the drawing
- "Add", Vehicles: 22 kinds in nine symbols. Saloon, hatchback, SUV, large 4×4, taxi, police car, two pick-ups, van, tall van, ambulance, minibus, 12 m bus, box lorry, tipper, tanker, 16.5 m articulated lorry, fire engine, forklift, electric cart, motorcycle, bicycle.
- Each is drawn at its real size, in the plan and in 3D, with its colour and its number plate. "Room to turn" draws the turning path with its two radii; the articulated one cuts in with its trailer.
- A vehicle is not a device: it is in no list of materials, schedule, count or board.

### 2. The traffic
- The cars of the walk are of all these kinds, with wheels that turn, brake lights, indicators and head lamps at night.
- They stop at a barrier until its arm is up: by the plate camera when their plate is on its allow list, or by the guard. They ask a gate to open and wait for it. A barrier shuts behind the last one.
- A placed vehicle stays parked, drives along the road, or goes forward and back.

### 3. Driving
- Stand at a vehicle and press "Drive", or "Systems", "Drive a vehicle" to bring one: the kind, the colour, the plate, and where it starts (before the barrier, before the gate, at the drive-thru, on the road, in a bay, near you).
- A steering wheel, brake and gas on the screen, or the arrow keys. Four views: at the wheel, from behind, from the front, from above. Reversing shows the rear camera with its guide lines, and beeps nearer and nearer.
- It turns on its own axles by the turning circle of its kind; a trailer follows and can fold. Walls, fences, posts, trees, shut gates and arms and other vehicles stop it. A height bar or a carport stops one that is too tall, and both heights are said.
- Barrier: the plate camera reads the plate on the way. An unknown plate can be put on the allow list from the seat. Or a remote, a card at the reader or the intercom, when the window stands beside it.
- Drive-thru: order at the speaker post, pay and take the food at the window, or wait in front when the order takes long. The loops, the timer and the kitchen screen count the car like any other.
- Parking: the bay is taken and free again, a permit bay asks for the permit, an electric car is plugged in and does not drive off with the cable.
- The person who drives is the figure of v368, with their hands on the wheel.

### 4. Out of doors
- Outside the walls the small map follows whoever walks or drives, with roads, bays, gates and barriers (green when open) and the vehicles.
- A site drawing with roads, parking or vehicles can be walked in without any wall.

### 5. Corrected
- "Today's work" and the film of the progress took the day of the phone's own clock, everything else the time zone of the company. On a phone set to another time zone, or on GitHub's test machine after midnight in Baghdad, the work of today was not found.

### Files
New: 117-dwg-cars.js, 118-dwg-traffic.js, 119-dwg-drive.js, tests/checks-v369.cjs. Changed: 01, 12, 28, 29, 33, 65, 67, 92, 93, 109, 110, 116, app.css, sw.js, build-min.js, audit-package.js, tests/sim-bench.cjs, README.md.

### Known limits
- The sizes and turning circles are typical of their kind, not those of one make. Check the vehicle of the project before a gate or a bend is built.
- A vehicle does not go up a ramp to another floor, and hits are only stops: nothing is damaged.
- Driving and the choices for it are part of the simulation. The drawing is not changed; the last choice is kept on this phone only.

## v368 — 2026-12-29
Built on v367. No new rules, no new APK. Two new modules (115, 116), loaded with the drawing editor.

### Why
Siwar asked to be seen in the 3D walk as a person with clothes that can be changed, and to set the size and the fill of the FM-200 cylinders by hand, from a study or from what the customer asks.

### 1. The person who walks
- In the walk, "Me" chooses the view: through my eyes, my whole body, from the waist up, or from the front. Two fingers or the wheel bring the camera nearer; a finger turns it round the figure.
- The figure walks, breathes, turns, reaches for what is touched, and is seen by the cameras of the drawing.
- "My character": hair, beard, glasses, vest (padded, safety, suit or none, 13 colours), shirt, trousers, shoes, helmet or cap, skin, height, name, name on the chest and over the head, the EJAF logo on the chest and the back.
- What is chosen is kept on this phone only. No picture of a person is in the app: the figure is worked out from shapes.

### 2. Gas cylinders: size, number and fill
- In the panel of the gas room: the maker (Hygood, Kidde, Viking, Honeywell or any), the size from its list or any volume, the number of cylinders, and the kilograms in each. An empty field is worked out, and shows what was worked out. "These numbers come from" says study or customer, with a reference; it is printed in the schedule and goes into Excel.
- Each drawn cylinder can have a size and a fill of its own.
- What is typed is never changed or refused. What does not agree is written: less gas than the room needs and the concentration it gives, more or less than the cylinder may hold by its maker's sheet, over the NOAEL, different cylinders on one manifold.
- The litres and kilograms are in the list of materials, the schedule, Excel, the label of the cylinder in 3D, and the walk: a room with half the gas reaches half the concentration.
- A drawn cylinder has the size its room needs until one is chosen for it, in the measures and weight of the maker's sheet. It was always 120 L. The 80, 120 and 180 L ones that were chosen by hand keep their measures.

### 3. Corrected
- Cylinders were worked out as full to 1.15 kg/L (FM-200) or 1.2 kg/L (Novec 1230), more than many of them may hold (Hygood: 1.0). Now 1.0 for both. **In drawings that exist, the suggested cylinder may become one size larger or one more.** Type 1.15 at "Fill for the calculation" to have the former result.
- Only the number of cylinders was compared with what the room needs, never the kilograms.
- The panel says that ISO 14520-9:2019 asks 7.9% for class A surface fires. The usual 7.0% was not changed.

### Files
New: 115-dwg-me.js, 116-dwg-me-walk.js, tests/checks-v368.cjs. Changed: 01, 12, 34, 46, 67, 74, 93, 100, 114, app.css, sw.js, build-min.js, audit-package.js, tests/checks-v342.cjs, tests/checks-v363.cjs, tests/browser-test.mjs, README.md.

### Known limits
- The figure is a drawn likeness, not a photograph. The camera behind it does not go round furniture.
- The height of a cylinder of a size that is in no maker's sheet we read is an estimate. The limits come from sheets of Hygood, Kidde, Viking and Honeywell; the final quantity comes from the maker's certified calculation.

## v367 — 2026-12-29
Built on v366. No new rules, no new APK. Two new modules (113, 114), loaded with the drawing editor.

### Why
Siwar tried the gas system on the phone: detection cables ran slanted across the room, hiding the cables hid the gas pipes as well, and the panels used on site are Zeta Premier.

### 1. Cables along the walls
- In 3D a cable that was drawn straight from device to device now runs with right corners, parallel to the walls, and cables on the same way lie beside each other. The drawing is not changed by it.
- A new cable that ends on a device gets its corner while the angle lock is on 90. For cables already drawn, the panel of the cable has "Along the walls", for one or for all, with undo; it tells the new length to order.
- Pipes, buried cables and conduits keep the way that is drawn.

### 2. Gas pipes have their own switch
- Show has "Cables" and "Gas pipes" apart. Both are also in View while walking.

### 3. The gas release panel is a Zeta Premier EX Pro
- After the maker's manual GLT-212-7-1: real size 370 x 311 x 113 mm, its 24 lights, its blue screen of 4 x 20 signs, its buttons and its menu (zones with their voltages, log of 249 events, disablement and test of 12 items, engineer menu, relays, time).
- Its sequence: pre-activated, activated, countdown, bottle output, gas fired, reset inhibit, extract fan with delay and time. An abort is kept until the panel is reset. The second stage cannot be silenced before the bottle output and the reset inhibit. Manual mode, the switch at the door, the manual release under its flap.
- Its faults come and go by themselves: mains, battery, earth, each zone open or short, each sounder, bottle output, abort, manual release, low pressure, gas fired.
- The panel with a hold button and a key switch is still there: choose it at the panel in the drawing.

### Files
New: 113-dwg-cabway.js, 114-dwg-sim-zeta.js, tests/checks-v367.cjs. Changed: 01, 12, 28, 32, 46, 47, 67, 85, 96, 99, 100, 112, app.css, sw.js, build-min.js, audit-package.js, tests/checks-v363.cjs, tests/checks-v366.cjs, tests/browser-test.mjs, README.md.

### Known limits
- The manual does not tell the colour of the case, the place of each light on the front, or the words of the screen in an alarm: these are our own. The user code is not asked for, a button stands for it.
- In the view of a whole building cables are still not shown.

## v366 — 2026-12-29
Built on v365. No new rules, no new APK. Four new modules (109 to 112), loaded with the drawing editor.

### Why
Part 6 of 6 of the simulation asked by Siwar: every system has to work like the real one, with its panel, faults and tests. With this part all 24 systems of the app are covered.

### 1. Cars, roads, parking, gates
- Cars follow the lanes of the drawn roads, curves and junctions. The side road gives way, who turns left gives way, all stop at a crossing for the person who walks, and for a person in their way.
- Bays and carports are counted: a car leaves forwards or backs in, bays for permits and for electric cars, a wrong car there is told. A charger beside the bay sees the car.
- Gates after the DoorKing 9100 manual: reversing, a second obstruction in a row leaves it open, limits searched again after a power cut, opening by hand, loops, beams, overload. Readers and intercoms beside a gate open it.
- The cameras see the cars: motion, and their place in a recording.

### 2. Drive-thru
- Loops and detectors after the Reno BX manual: a high car changes a loop less, sensitivity 0 to 7, fail-safe or fail-secure, open and shorted wire, reset, steel on the loop.
- Headsets and base station after the HME manuals: one tone, again every 4 s, the talk, batteries, greeting, dead lines. Order screen, POS, kitchen display, window, sending a car forward, clearance bar.
- Timer after the ZOOM Nitro: lane total and each point against its goal, the last hour. The crew works by itself, or one takes its place.

### 3. Lightning and earthing
- A strike of a chosen current reaches the rod, or the bare roof beside it, by the rolling sphere of IEC 62305 in class I to IV; an ESE head counts as a plain rod unless NF C 17-102 is chosen.
- The current is shared by the down conductors that are whole, the counter counts from 1 kA, the arrester ages, takes itself off and lets the next surge damage a device.
- Earth pits are measured by fall of potential with the test joint open (40, 50, 60 and 62%), or by clamp. Joint closed, stakes too near, dry ground and storm give the wrong or no answer, as outside.
- The bonding joints at the earth bar are measured. Thunderstorm with rain, flash and thunder; the flash stays off where the phone asks for less motion.

### 4. Manholes, fountains, pools
- Manhole after OSHA 1910.268: guard, cover, air at three depths (oxygen, gas, hydrogen sulphide), blower, pump, someone above, then down. The cables of the drawing that run through it are listed and drawn.
- Fountain with three heights by the wind, level probe, refill, dry-run stop, RCD, lamps by night. Pool with filter pressure, backwash and rinse, pH and redox dosing with flow stop, start delay and lock.

### 5. Also
- Each screen of a menu board has its own page. Rain, falling water, a blower and thunder have a sound of their own.
- Panels of things without a buzzer no longer offer to silence one.

### 6. Found by trying every kind and every button (214 kinds, over 1,400 buttons in a browser)
- The card of a switch, a recorder, a door controller and an EPO button came without its buttons until some panel had been opened once (since v360).
- A door set placed where no door is drawn, with a reader near it, stopped the simulation of the whole floor (since v360).
- A changeover switch without a second source stopped the power system of the floor (v365).
- The card of a cooling unit was empty in the first moment of a walk (v364).
- These tries are now part of the audit: each kind alone with its system, and all kinds on one floor.

### Files
New: 109-dwg-sim-cars.js, 110-dwg-sim-drive.js, 111-dwg-sim-earth.js, 112-dwg-sim-grounds.js, tests/checks-v366.cjs. Changed: 01, 12, 55, 57, 67, 74, 96, 97, 98, 99, 102, 104, 108, app.css, sw.js, build-min.js,
audit-package.js, tests/browser-test.mjs, README.md.

### Known limits
- Trees, hedges, planters, fences, bollards and areas are only looked at: there is nothing to operate on them.
- Lightning protection is worked out for the floor one stands on; its figures are for understanding, no design and no test report.
- Times on the drive-thru screens run 4 times faster, water, air and chemistry faster still.
- Not tried on a real phone yet.

## v365 — 2026-12-29
Built on v364. No new rules, no new APK. Five new modules (104 to 108), loaded with the drawing editor.

### Why
Part 5 of 6 of the simulation asked by Siwar: every system has to work like the real one, with its panel, faults and tests.

### 1. Power
- Generator after the PowerCommand and C200D6D manuals: start delay, three tries to start, speeding up, cool-down, shutdown codes (oil, water, overcrank, fuel, emergency stop), its breaker, its tank.
- Changeover after the ASCO 300 manual: delays for engine start, transfer and return, test with and without load, bypass of a delay, by hand, jammed switch, under voltage.
- Each breaker of a board carries the current of what is really switched on: it trips by heat or at once, the RCD by leakage. Insulation test, RCD test, thermal picture, loose terminal, surge arrester.
  Sockets take a heater, a kettle or a broken tool; motors have an overload relay; the car charger, the transformer and the isolators work.

### 2. Light
- Each lamp lights by its switch, dimmer, two-way pair, presence sensor, photocell, circuit and scene. A room without light is dark in the picture, by day only as dark as its windows leave it.
- New field "Switched by" for a lamp; left empty, the switch of its room is taken. Lighting control panel with scenes and a lost bus (all lamps full).
- Emergency lights with their own battery, the self-test of EN 62034 and the lamp in its colours.

### 3. Solar
- Arrays give what the sun of the chosen time of day, the sky, tilt, heat, dust and the shade of the row before leave of them. Strings, combiner boxes with fuses, isolators.
- Inverters stop without a grid, watch it for 60 s when it is back and come up slowly; insulation fault F24, no grid F35, too hot F64. The hybrid follows the Deye manual: selling first, zero export,
  time of use, backup until the battery is at 20% and again from 50%. Batteries, charge controller, meter, changeover with three sources, weather station.

### 4. Fibre
- The light at every point by the sums of the PON sheet. ONTs join, lose their signal or send a dying gasp; a cut, a bend, dirt, a weak laser, an ONT that sends all the time and how the OLT finds it.
- Power meter, OTDR with its trace from the end of the customer, the way of a fibre drawn through the building.

### 5. Television
- Level and quality at each outlet from headend, amplifiers, splitters, tap-offs and cable lengths, with the picture they give. The dish is aimed by its C/N. Loose plug, short, overdriven amplifier, rain.
- IPTV boxes need their network, and an IGMP querier in it.

### 6. Nurse call
- After HTM 08-03 and DIN VDE 0834: call from the bed, from the WC and emergency, with their order, tones and lamps over the door; presence, reset only at the place of the call, a pulled handset calls,
  a broken line is told within 30 s, calls nobody takes are passed on, night tone, lamp test.

### 7. Also
- The dark after a power cut now comes from the lamps that really are out, room by room; a camera there goes to night view by itself.
- Screens on generator, changeover, hybrid inverter, charge controller, meter and nurse station; lights on batteries, ONTs and call points.

### Files
New: 104-dwg-sim-power.js, 105-dwg-sim-light.js, 106-dwg-sim-solar.js, 107-dwg-sim-signal.js, 108-dwg-sim-nurse.js, tests/checks-v365.cjs. Changed: 01, 12, 34, 54, 67, 74, 93, 97, 98, 103, app.css, sw.js,
build-min.js, audit-package.js, tests/checks-v360.cjs, tests/checks-v362.cjs, tests/browser-test.mjs, README.md.

### Known limits
- What no cable of the drawing joins is taken to the nearest fitting device, and the panel says so where it matters.
- Losses, gains and yields are typical figures for understanding, no design and no hand-over report. Hours of batteries run 60 times faster, waiting times 4 to 20 times.
- Not tried on a real phone yet.

## v364 — 2026-12-29
Built on v363. No new rules, no new APK. Three new modules (101 to 103), loaded with the drawing editor.

### Why
Part 4 of 6 of the simulation asked by Siwar: every system has to work like the real one, with its panel, faults and tests.

### 1. Burglar alarm
- The detectors see the one who walks: infrared and dual only while one moves and only in their room, the beam when it is crossed, contacts from the doors of the walk. After the DSC PowerSeries Neo guide:
  arming away, staying in and without entry time, exit time (started again once by going back in), entry time with the way inside, 24-hour zones, leaving zones out, troubles to be
  acknowledged, memory, chime, three alarms of a zone and no more, five wrong codes lock the keypad, a code under threat that disarms and tells the station silently.
- Faults: cover open, detector covered, cable cut, siren cable cut (it sounds by itself), battery, mains, line to the station. Walk test, siren test. Nobody is really called.

### 2. Public address
- Zones by room, priorities (evacuation, call, music), live microphone, chime and ready messages spoken by the phone's own voice. The fire panel starts the evacuation message by itself.
- Standby amplifier, line test in ohms from the wattage of the speakers drawn, line cut or shorted, dead microphone.

### 3. Cooling
- Each room warms up and cools down from its area, its racks, its people and its units. Units of a data hall work as a team with one on standby, which comes in on a failure or a warm room.
- Panel after the Liebert iCOM manuals: wanted temperature and humidity, alarms that stay until they are repaired and reset, high pressure, airflow, dirty filter, sensor, water under the unit,
  delay after a stop, stop by the fire alarm. Floor tiles show their air; smoke from a pen shows where it goes.

### 4. Water and gas leaks
- Water spreads on the floor and stops at the walls. The sensing cable says at how many metres it is wet, measured along the drawn line from its panel (after the TraceTek manuals), and the valve shuts in 6 s.
  The leak stays until the place is dry and somebody resets it. Gas warns at 10% and shuts the valve at 20% of the lower explosive limit.
- Faults: cable break, jammed valve, dead sensor, supply.

### 5. Monitoring of rooms and racks
- Limits with a delay, warning and critical, messages to a first and a second person, network lost (SMS, or kept and sent late), wireless sensors with battery and gateway.
- Outlets of the rack units switch what is plugged into them; a server with two supplies goes on until both are off.

### 6. BMS
- Controllers hold the rooms with valves and fresh air by CO2, a timetable for day and night, points by hand, trends, alarms, and the state of all other systems of the floor.
  A lost controller leaves its valves where they stand.

### 7. Also
- "Smoke or fire" in the walk is now "Smoke, fire, water".
- The screen of a cooling unit, the keypad and the panels on the walls show the state; valve handles turn.

### Files
New: 101-dwg-sim-ids.js, 102-dwg-sim-clim.js, 103-dwg-sim-bms.js, tests/checks-v364.cjs. Changed: 01, 12, 34, 67, 74, 96, 99, 100, app.css, sw.js, build-min.js, audit-package.js,
tests/sim-bench.cjs, tests/browser-test.mjs, README.md.

### Known limits
- Temperatures move several times faster than in a real room, so that a failure can be watched; the figures are typical, not a design.
- The voice of the messages is the phone's own and may be missing on some phones; the text is shown then.
- Not tried on a real phone yet.

## v363 — 2026-12-29
Built on v362. No new rules, no new APK. Two new modules (99, 100), loaded with the drawing editor.

### Why
Part 3 of 6 of the simulation asked by Siwar: FM200 has to react to smoke or heat, and its panel has to be operated and tested like the real one.

### 1. Smoke, heat and gas in the rooms
- "Smoke or fire" in the walk starts a smouldering cable, a burning bin or an open fire before the walker. Smoke rises, spreads under the ceiling, fills the room and
  goes through open doors; one sees less in it. The warmth under the ceiling follows Alpert's correlation.
- Smoke and flames are seen by the cameras of v362 too.

### 2. Fire alarm
- Smoke and heat detectors (fixed 58 °C and rate of rise), call points, sounders, input modules. Panel after the Advanced MxPro 4 manual: acknowledge, silence and sound again,
  reset, evacuate, fire drill, key for level 2, investigation time, alert tone for the other zones, disablements, walk test, tests, log.
- Outputs: magnetic locks let go (new box "Freed by the fire alarm" at a door set, on by default), air conditioning stops, a signal is shown as sent. Nobody is called.
- Faults: loop open once or twice, short circuit between isolators, detector taken out or dirty, sounder circuit, earth, mains, battery, line to the station.
- Aspirating detector after the VESDA-E VES guide: alert, action, fire 1, fire 2, airflow faults, smoke test with the time from each hole.

### 3. Gas suppression
- Panel after the Sigma XT manual: one zone is the first stage (bell), both zones the second (sweep, countdown), hold starts the countdown again from the top, manual release,
  manual only, pressure switch, no reset while the release output is on, zone tests, disablements, extract fan, faults of every circuit.
- The gas comes out in 10 s to the concentration of the drawing, fewer cylinders than needed reach less. It puts the fire out, and an open door lets it out.
- New field at a gas zone: "Countdown before the gas", 0 to 60 s, 30 s when nothing is set.
- The warning sign, the relief vent, the screens and the small lights of the panels on the walls show the state.

### Files
New: 99-dwg-sim-air.js, 100-dwg-sim-fire.js, tests/sim-bench.cjs, tests/checks-v363.cjs. Changed: 01, 12, 28, 46, 67, 74, 96, 97, 98, app.css, sw.js, build-min.js,
audit-package.js (file numbers of three digits, as in checks v342, v344, v346), tests/browser-test.mjs, README.md.

### Known limits
- The limits of detectors, the growth of a fire and the loss of gas are typical values, not a design. The exact default limits of an aspirating detector are taken from memory and can be set.
- Not tried on a real phone yet.

## v362 — 2026-12-29
Built on v361. No new rules, no new APK. One new module (98), loaded with the drawing editor.

### Why
Part 2 of 6 of the simulation asked by Siwar: every system of the app works in the 3D walk as the real one does.

### 1. Cameras, recorder and screens
- A camera's picture is drawn from its own place, height, direction and lens, with the walker, doors and cars in it; at night in infrared, in shades of grey.
- Monitors in the rooms show the cameras of their recorder, or the ones given on the drawing (new fields "Recorder it shows" and "Cameras it shows", e.g. 1-4, 9).
- Recorder panel: 1, 4, 9 or 16 pictures, sequence, continuous or motion recording with 5 s before and after, playback on a time line up to 8 times faster, last and
  next motion, disks with their check, overwrite and erase, faults (disk, full, network, power) and a log.
- Camera panel: day and night, motion detection, privacy mask, faults (covered, knocked, out of focus, infrared, cable, power). Tamper alarm after 3 s; an alarm
  brings its camera to the whole of the screens.

### 2. PTZ, number plates, barrier
- PTZ: held arrows, zoom, presets, patrol, following a person, back to its first view after a rest; the head turns in the model too.
- Number plates: allow and block lists, one wrong character forgiven (or not), and a reason when a plate is not read: too small, too far off, dirty, dark.
- Barrier: a test car drives up, its plate opens the arm, the arm closes behind it and never on it. Hold open, crank without power, loop and drive faults.

### Files
New: 98-dwg-sim-cctv.js, tests/checks-v362.cjs. Changed: 01, 12, 41, 67, 74, 96, 97, app.css, sw.js, build-min.js, audit-package.js, tests/checks-v360.cjs,
tests/browser-test.mjs, README, min/.

### Known limits
- Tried in a browser at phone size, not on a real phone yet.
- Playback draws what happened again from the noted positions; it is not a stored film. Recording begins when the walk begins.
- Number and size of the disks are assumed (8 TB each, by the recorder's channels): the drawing does not say.
- One test car at a time. In a building the cameras of the floor one stands on are shown.

## v361 — 2026-12-29
Built on v360. No new rules, no new APK, no new module.

### Why
Siwar tried the walk of v360 on a Xiaomi 17 Ultra: the view shakes and some colours change while walking (less in Simple), dragging goes the wrong way, a hollow
yellow box stands beside a door, the inside reader and the other devices are not seen, and the card's words are not clear.

### 1. A steady picture in the realistic look
- Shaking: pressed against a corner the walls pushed the walker back and forth by up to 9 mm at every picture. Now one never moves back.
- Colours: the fine shade in the corners went out at every step and came back at every stop, which changed about 15 to 19% of the picture. It stays on while
  one walks. A phone too slow for it (over 30 ms a picture) lets it go softly, once.
- Colours: four lights followed the walker from lamp to lamp. The light of all lamps is now worked out once per floor and does not change with one's place.
- The shadow jumped after the walker every 5 m, and beyond it things had none. It now covers the whole floor (up to about 75 m corner to corner) and stands still.
- While walking each picture is drawn once (it was twice when a finger was also on the picture), in one sharpness, and at an even pace on 120 Hz screens.

### 2. The thumb
- Dragging the picture right looks right, left looks left, up looks up, with one finger or two. The round stick already did so.

### 3. A door and its devices
- The inside reader, exit button and break glass, and the outside reader, each take the first free place in sight: the wall by the lock, the face of a column,
  the side wall, then the same by the hinges, else one above the other.
- The yellow frame fits the door and each of its devices, shows only what is in sight, and goes by itself after 4 seconds.
- "Stand in front of it" stands before the door, on the side one is on.
- The card says in one sentence whether the door is locked, why, and what ends it (for example the break glass is pressed until it is reset). Its buttons are in
  groups: at the reader, inside, the door.

### Files
Changed: 12, 51, 67, 72, 92, 93, 94, 96, 97, app.css, sw.js, audit-package.js, tests/checks-v358.cjs, tests/browser-test.mjs, README, min/. New: tests/checks-v361.cjs.

### Known limits
- The changes of colour and the shaking were measured in a browser with a drawn office plan, before and after. Not yet seen on a real phone.
- The symbols of a door set on the 2D plan stay schematic: they are not moved to the place the 3D view finds.
- In rooms with a roof of their own (the ready-made plans) there are still no lamps, so they are dark at Night.

## v360 — 2026-12-29
Built on v359. No new rules, no new APK. Two new modules (96, 97), loaded with the drawing editor.

### Why
Asked by Siwar: inside the 3D walk one should open doors, try the access control, see racks and switches work, and operate every system at its panel as the
real one works, not a simplified picture. All 24 systems of the app are planned in six versions; this is the first: access control, network, racks, UPS, STS,
PDU and emergency power off.

### 1. Doors and access control
- Doors open, close and stop the walker. A door that is not locked opens as one walks into it; a tour and "go there" open the doors on their way.
- At a reader: good, unknown, expired, out-of-hours card, the way out, anti-passback. The lock is free for the set seconds, then locks again; a closed door
  locks at once. Exit button, break glass, intercom, turnstile, speed gate, barrier and mantrap follow their own order.
- A magnetic lock lets go without power, a strike stays shut.
- Controller panel: doors, release, free, lockdown, release and held times, tests (lights, lock, battery, fire input), faults (reader, lock cable, door contact,
  forced door, mains, battery, server, tamper) and a log. A forced door stays in alarm until it is closed and reset.

### 2. Power and network
- UPS panel: inverter, static bypass, forced bypass, maintenance bypass with breakers that only move in their turn, battery test, runtime calibration, overload
  and other faults, runtime left. STS panel: preferred source, transfer in phase only, return after a delay, overcurrent, maintenance bypass.
- PDU breakers, switch ports with PoE, restart of a switch. After a power cut a switch needs a moment before its cameras are back.
- Emergency power off has a cover; letting it out does not start the UPS, that is done at its panel.
- The lights of racks, ports, readers and locks show all this. Rack doors open. A device can show the way of its cable and its port flashes.
- What feeds what is taken from the drawing by "What if it fails?" (64).

### Files
New: 96-dwg-sim.js, 97-dwg-sim-panel.js, tests/checks-v360.cjs. Changed: 01, 12, 34, 67, 71, 72, 73, 74, 93, 94, app.css, sw.js, build-min.js, audit-package.js,
tests/checks-v357.cjs, tests/browser-test.mjs, README, min/.

### Known limits
- Tried in a browser at phone size, not on a real phone yet.
- A simulation: nothing real is reached and nothing is kept in the drawing. Leaving the walk forgets it.
- Batteries pass 20 times faster, a switch starts in 8 seconds. The UPS battery is taken as 10 minutes at full load, a controller's as 4 hours: the drawing
  does not say. "What if it fails?" does not count a controller's battery, so there its doors lose power at once.
- In a building each floor works by itself; a cut on one floor is not followed to another.
- Fire alarm, cameras, gas, intrusion, sound, cooling, generator and the other systems come in the next versions.

## v359 — 2026-12-29
Built on v358. **The app works with the rules it has (v73 or v74).** No new rule, no new APK. One new module (95), loaded at start.

### Why
Asked by Siwar: some projects need another name, and the app refused because their records are kept under the old one.

### 1. A project is renamed with everything in it
- Projects, the pencil, Name, Update. The app counts the records of each kind, names the client, and asks before it changes anything.
- What follows: Daily Log, overtime, travel, assets, maintenance, incidents, client requests and suggestions, quotations, variations, invoices, expenses,
  advances, expense claims (each line too), risks, saved reports, drawings, QHSE, material requests, the list of issued documents, and the client's list.
- A record shared by several projects keeps its hours, days and codes. Approved and issued records take the new name too, so the project's totals stay whole.
- The client goes on seeing the project all the time: the new name is added before the records move, the old one goes when none is left.

### 2. Cut short, or late
- The project remembers its former names. If the connection or the app stops half way, Projects and the bell show Finish, which does only what is left.
- Drafts, imports, the Recycle Bin, backups and phones that were offline: a former name becomes the present one as the record is saved.

### 3. Found on the way
- The old refusal did not count saved reports, nor drawings, QHSE and material requests when their screens had not been opened, so a rename it let through could cut them off.

### What stayed the same
A name that another project has now is still refused; two projects are not joined. Documents already exported are files and keep the old name.

### Files
New: 95-project-names.js, tests/checks-v359.cjs, tests/rename-test.mjs. Changed: 01, 05, 06, 07, 09, 12, 66, 67, index.html, sw.js, build-min.js, audit-package.js, README, min/.

### Known limits
- Tried on a local copy with invented records and rules v74, never on the company's data.
- The name inside free text (notes, descriptions, messages already sent) is not changed.
- A phone still on v358 or older that sends a record later sends it with the old name; Finish moves it.
- A rename needs the internet and an admin.

## v358 — 2026-12-29
Built on v357. No new rules, no new APK, no new module.

### Why
Siwar tried v357 on an Android phone and sent four pictures: stripes across a ceiling and its lamp, pale bands across the ground outside, a bright patch on the lobby's ceiling, room names over each other.

### 1. Stripes and bands
- The soft shade in corners is worked out from the depth of the picture. Many phone chips read that depth in half precision unless told otherwise; computers do not, so v357 looked right in testing.
  It is now asked for in full precision. The same stripes were made on a computer by reading the depth in half precision, and the check looks for this from now on.
- Slanting stripes on furniture and walls came from the shadow falling on its own surface. Inside, the shadow now covers only what is around the walker, so it is finer.

### 2. Ceilings
- The bright patch was a lamp's reflection. Ceilings have no shine now, and the lights hang lower.
- Tiled, gypsum and metal ceilings were dark. They are lit like the others, in the white look too, and they keep the sun out of the room.

### 3. Room names
- A name is no wider than its room and stays readable at every zoom. Where two would lie over each other the larger room's is shown; more appear as one comes nearer.

### What stayed the same
Everything else in v357. Nothing is written differently.

### Files
New: tests/checks-v358.cjs. Changed: 12, 32, 53, 67, 72, 93, sw.js, audit-package.js, README, min/.

### Known limits
- The cause was made and removed on a computer. That it is gone on the phone itself is for Siwar to confirm.
- In the line look, very thin parts far away (window frames) can still draw as dots.

## v357 — 2026-12-29
Built on v356. No new rules (works with v73 and v74). No new APK. Two new modules (93, 94), loaded with Drawings.

### Why
Asked by Siwar: a more professional way to look inside the 3D view, with more choices, a zoom in and out, and further suggestions.

### 1. Zoom
- A slider with + and −, two fingers or the mouse wheel, outside and inside the building. It goes toward the point under the finger. One touch on the number goes back.

### 2. The walk
- Touch the floor to go there, around walls and through doors. Touch a device twice to stand in front of it. The camera glides instead of jumping.
- Three lenses (wide, normal, tele) and three eye heights (sitting, standing, on a ladder).
- A small map shows where one stands and looks. A touch on it goes there; it can be made larger.
- Rooms have a ceiling with lamps that give light.

### 3. Light and looks
- Morning, noon, sunset and night. Realistic, white, see-through and line drawing, besides the simple one for weak phones.

### 4. From outside
- A slow turn, straight-on views from each side and from the top without perspective, and a cut through the building from the front, back, left, right or top.

### 5. Devices and measuring
- A touch on a device shows its name, type, status, photo and faults. For a camera it also shows what that camera sees.
- Measure: two touches give the distance, across and up.

### 6. Saved views, presentation, pictures
- Up to 24 views by name, kept with the drawing (with a building, on its street floor). Present shows them one after the other, full screen, and can record a video.
- Pictures up to 4K, and a 360° picture that galleries can turn around in.
- The buttons under the 3D view are in groups.

### 7. Found on the way
- Inside, the ground could show through the floor tiles at some picture sizes. The ground now lies lower.

### What stayed the same
Drawings, quantities, exports, the tour and its video. Views are the only thing written, and only by who may edit drawings.

### Files
New: 93-dwg-view3.js, 94-dwg-show3.js, tests/checks-v357.cjs.
Changed: 01, 12, 32, 67, 72, 92, app.css, sw.js, build-min.js, audit-package.js, README, tests (v352, v353, v355, browser-test), min/.

### Known limits
- Tried in a browser on a computer without a graphics card, not on a real phone. How smooth it is on an older phone is not known; Simple is there for that.
- Light and lamps are for the picture. They are not a lighting calculation.
- What a camera sees is drawn from its angle and height in the drawing. It is not the picture of the real camera.
- The video needs a browser that can record the screen's picture; older iPhones may not.
- A 360° picture is made from inside, while walking.

## v356 — 2026-12-29
Built on v355. **New rules: v74.** The app works with v73 and with v74. No new APK, no new module.

### Why
Asked by Siwar: a full review of the app, then its errors and holes closed. No screen was broken; the rules let in more than the screens show.
All of it was found and tried on a local copy, never on the company's data.

### 1. An account without a profile reads nothing (rules v74)
- Anyone can make themselves an account with Firebase's own sign-up. The rules asked only for that, so such an account could read the daily log,
  devices, users and clients, and delete tasks and requests. Now it needs a profile, which only an admin creates in Users.

### 2. A client gets its own company only (app and rules v74)
- A client's phone held every company's projects, devices, work entries and requests, and showed only its own. It now asks for its own and is given nothing else.
- It can send requests and device suggestions in its own name. It can no longer change or delete tasks, requests or other people's notifications.
- The app keeps, on each client's account, which client record and projects are its own (`clientId`, `clientProjects`). It checks this whenever
  users or clients arrive on an admin's phone, so linking, unlinking or renaming a project needs nothing extra.

### 3. Hours, leave and claims of somebody else (rules v74)
- Without an HR role a person writes only their own overtime, travel and leave.
- An expense claim is edited by its own person, or by who has Finance, and by nobody but an admin once it is approved or settled.
- A daily entry is deleted by HR, its person or who logged it. A task is deleted by who assigned it or an admin; a client's request by an admin.
- Everyone reads, marks and clears only their own notifications.
- These are what the screens already allow; the rules now say the same.

### 4. Nothing is deleted without its copy
- When the copy for the Recycle Bin could not be kept, the record was deleted all the same and could not be brought back. Now it stays, and a message says why.
- A record too large for the bin (about 1 MB) asks first whether to delete it for good.

### 5. A new user shows in the list at once
- After "Add User" the new person was missing from the list until the app was opened again: making the account signed the admin out and in.
  The account is now made on a sign-in of its own, and the admin stays signed in.

### The order of publishing
1. Merge. 2. Open the app on every phone until it says v356. 3. An admin leaves it open for a minute. 4. Publish `firestore-rules-v74.rules`.
A phone still on v355 or older is refused some lists by v74 and says "blocked by Firestore rules"; updating it is enough. Rollback: publish v73 again.

### What stayed the same
- Every screen, report and drawing. The drawings, handover notes and QHSE rules are word for word those of v73.

### Files
New: firestore-rules-v74.rules, tests/checks-v356.cjs, tests/rules-test.mjs. Changed: 01, 06, 12, 67, firebase-init.js, sw.js, audit-package.js, README, min/.

### Known limits
- An employee who goes around the screens can still edit a colleague's daily entry: a foreman logs for his crew, so the rules cannot tell the two apart. Reviewing is for HR only, as before.
- Staff accounts can read advances, expenses and invoices around the screens, as before.
- A work entry shared by two companies' projects carries both names in its data. The client's screen shows only its own.
- When "E-mail also all clients" is on, a new request no longer mails the other clients.
- A new client link reaches the client once an admin's phone has been online with it.

## v355 — 2026-12-29
Built on v354. **The app works with the rules it has (v73).** No new rule, no new APK. Four new modules, loaded with the drawing editor.

### Why
Asked by Siwar: a full look at Drawings, with additions that are of real use on site. Eight were proposed and all eight were ordered in one go.
Where each one is: open a drawing, then ⋯ (or the place named below).

### 1. Camera blind spots
- What no camera sees is red on the plan, with the share seen in each room. Walls and closed columns block the view, doors and windows let it through.
- Three levels: something is there, a person is recognised, a person is identified (by the pixels on a metre).
- For a blind room the app proposes a camera with its place, direction and lens, shown first; one tap adds it, or as many as the room needs. One Undo takes them back.
- Toilets, prayer and changing rooms are left out by themselves. Any room can be taken out or in by hand.

### 2. The day's work to the Daily Log
- What was marked on the plan today (cabled, installed, tested, handed over) becomes the text of a Daily Log entry, with up to three of its photos, the project and the date.
- It only fills the form. The person reads it, adds hours, and saves.

### 3. Faults and maintenance on the plan
- A device linked to an asset is red while a request or an incident on it is open, orange when its maintenance is due within a week or late. It changes by itself.

### 4. Two revisions compared
- Issuing a revision now keeps a copy of the drawing. Any two of them, or one and today, lie over each other: added green, removed red, moved blue with an arrow, changed orange.
- The list says each change and what it does to the quantities. It prints as a PDF with the plan.

### 5. Quantities to a quotation (admin)
- The bill of quantities of the drawing opens as a draft quotation in Finance. A line takes the price of the part that matches it, with a margin; the choice of a part is remembered on the phone.
- A line with no part has no price and is counted in the message. Nothing is guessed and nothing is saved by itself.

### 6. Handover notes
- A pin on the plan with its text, photo, responsible person and due date; open, fixed, closed. The responsible person gets a notification that opens the drawing at the pin.
- The list has filters and what is late, and prints as a PDF with the plan and the photos.

### 7. A code on every printed sheet
- PDF, PNG and SVG sheets carry a QR code. Scanned with the phone's camera or the app's scanner, it says whether the paper is the latest, was changed since, or is out of date and which revision replaced it.

### 8. A walk inside
- In the 3D view, "Walk inside": eye level, a stick or the keys W A S D, walls that stop, doors that let through, ceilings, room to room and floor to floor.
- "Tour" goes through every room by the doors on its own; "Video of the tour" records it to share.

### What stayed the same
- Drawings, quantities, marks and progress. A handover note is not a device and does not count in any progress.
- A sheet prints blind spots, faults or pins only while they are shown on the screen.

### Files
New: 89-dwg-live.js, 90-dwg-field.js, 91-dwg-revs.js, 92-dwg-walk.js, tests/checks-v355.cjs.
Changed: 01, 03, 05, 09, 12, 27, 28, 29, 60, 67, 88, app.css, sw.js, build-min.js, audit-package.js, README, tests (v352, v353, browser-test), min/.

### Known limits
- A revision issued before v355 has no copy, so it cannot be compared. The comparison looks at what was drawn, not at the plan picture under it.
- Blind spots do not count furniture or people in the way, and are worked out on the floor plan, not at each height.
- A device shows faults only when it is linked to an asset.
- Two people who add a note at the same moment without a signal may get the same number. Both notes stay.
- The code of a sheet needs one opening with a signal first; without it the sheet prints with no code.
- The video needs a browser that can record. It is MP4 or WebM, as the phone gives it.
- An older phone does not show the notes; update the phones.
- Not tried: a real phone, paper, a real scanner app.

---

## v354 — 2026-12-29
Built on v353. **The app works with the rules it has (v73).** No new rule, no new APK, no new module.

### Why
Asked by Siwar: the advances reports show the name of the project, and its code is needed too, to know exactly where the money went.
Neither an advance nor a row of an expense claim had a place for a code, so it is chosen there first and printed from there.

### Where the code is chosen
- **Advance (Finance › Advances):** a Project Code box for each project of the advance that has codes, as in Overtime and Travel.
- **Expense claim (Finance Report › Expense Reports):** a Project code column beside Project. Each row offers the codes of its own project; when the project changes, the code goes.
- It is optional. "Code required" on a project still speaks of Overtime, Travel and the Daily Log only.

### Where it prints
- **Advances register:** a column on screen and in Excel; in the PDF beside each project, under the purpose.
- **Expense claim:** in the PDF under the project of each row, in Excel in a column of its own. Under each project, what each of its codes cost;
  in Excel a table "Cost by project code" with live formulas.
- **Employee report (PDF, Excel):** the Advances table had no project. It has the project and its code.
- The lists of advances and of claims, and the advances offered to a claim, show the code beside the project.

### The build (build-min.js)
- It stopped in this repository, because the DWG reader's files are in Vendor/ and it looked in vendor/libredwg/ only. It finds them in either, as sw.js and the audit do.

### What stayed the same
- Where no project uses codes, the advances register and the claim print as they did.
- Amounts, totals, settlement and the project's costs in Finance are not touched.

### Files
New: tests/checks-v354.cjs. Changed: 03, 12, 16, 25, 67, sw.js, build-min.js, audit-package.js, README, min/.

### Known limits
- Advances and claims saved before this version have no code and print "—" or "No code". Edit one to choose its code.
- An advance has one code for each project, and no amounts per code: the money by code is in the claims.
- A phone still on v353 that saves a claim again drops the codes of its rows. Update the phones first.
- Not tried: a real phone, paper.

---

## v353 — 2026-12-28
Built on v352. **The app works with the rules it has (v72).** No new rule, no new APK.
Two new modules (87, 88) load with the drawing editor.

### Why
Reported by William with v352 on his phone: the network points have one size that cannot be changed, Cat7 and the like are missing, and access control and cameras should be checked.
His own drawing was not at hand, so access control and cameras were checked on an invented building like it: A1 at 1:150, two floors, 7 kinds of access devices and 5 of cameras.

### A size for each symbol (87)
- **By hand:** the small handle beside a selected device makes its symbol smaller or larger; a tap on it asks for the millimetres on paper.
- **In its panel, Size on the plan:** symbol and number each by itself, for this device, for all of its kind, for all network points or cameras, for its system or for all devices.
- **⋯ › Symbol sizes:** a line for each kind on the drawing, the sizes of the whole drawing on top, and "The same sizes on the other floors" for a building.
- **Real size:** a network point can be drawn as large as the product, to scale.
- The drawing's own symbol size goes down to 1 mm and its lettering to 0.8 mm (it was 2 and 1).
- Print, picture and DXF use the same sizes. On the screen a very small symbol keeps enough to be seen and touched. 3D shows products and does not change.

### A size of your own for a network point (84)
- Size › Custom size: width, depth, height and number of places in mm, for boxes, plates and units of every kind. It goes to the plan, 3D, the lists, the quantities and Excel.

### Cat7, Cat7A and Cat8 (45, 84, 86, 41, 47)
- **Cables:** Cat7A S/FTP, Cat8.1 and Cat8.2 S/FTP, Cat7 outdoor, Cat6 S/FTP, Cat6A U/FTP and S/FTP, Cat6 with steel wire armour, Cat5e outdoor. Cat7 is offered by every system that uses data
  cable, and the list of cables is grouped by copper, fibre and the rest. A cable type of your own can have any category.
- **Connectors:** Cat7, Cat7A and Cat8.2 have no RJ45 of their own. A cable has its connector (RJ45, GG45 / ARJ45 or TERA), and so have jacks, patch panels and patch cords.
- **The app says what the link is:** Cat7 cable on shielded RJ45 jacks is Class EA, as Cat6A. Class F and FA need GG45, ARJ45 or TERA at both ends. The bill of quantities therefore orders "Keystone jack RJ45, Cat6A
  shielded, for Cat7 cable" where it said "Keystone jack, Cat7 shielded". Keys and quantities are the same.
- **Checked:** Cat8 over 24 m of cable, different connectors at the two ends, jacks of a lower category than their cable, a plug that does not fit its jack, a camera's RJ45 port on a GG45 or TERA link.

### Access control and cameras: found and corrected
1. A reader, exit button, break glass, intercom, controller, panel or camera placed beside a wall hung in the air in 3D, up to 0.6 m from the wall, and was seen from its edge. It now
   hangs on the face of that wall, turned to the room; one drawn across a door stands beside the opening; a lock and a door contact go to the head of their door. A camera keeps its place and view and is joined
   to the wall by its arm. Panels, sockets, keypads and other devices of a wall do the same. The drawing itself is not changed (88).
2. The cable of an access door ended in the middle of the doorway in 3D. It ends at the head of the door.
3. The cable of a reader ran over its face. It ends at its top edge, and comes down the wall and not beside it.
4. The parts of a door set without a drawn door moved away from it in 3D as the scale of the sheet grew.
5. In DXF a door set with a door drawn and one without shared one block, so one of them had a leaf too many or too few.
6. A door set drawn larger spread along the wall. Its parts grow where they stand.
7. A camera or a reader that no wall, room or pole holds says so in its panel.

### What stayed the same
- A drawing made before opens and prints as it did until a size is changed. In 3D its wall devices move onto their walls.
- 194 3D models of furniture, columns, trays and ready-made plans were compared with v352, triangle by triangle: no difference. Of 215 device models the 107 that do not hang on a wall are the same.

### Files
New: 87-dwg-sizes.js, 88-dwg-onwall.js, tests/checks-v353.cjs. Changed: 01, 12, 28, 29, 32, 41, 45, 47, 52, 64, 65, 67, 69, 80, 84, 86, app.css, sw.js,
build-min.js, audit-package.js, tests/browser-test.mjs, tests/checks-v352.cjs, README, min/.

### Known limits
- William's own drawing was not checked: no export of it was at hand.
- Diameters of the new cables are typical ones between makers' sheets. The maker's own sheet decides before an order.
- Not tried: a real phone, paper, the DXF in AutoCAD itself.

## v352 — 2026-12-28
Built on v351. **The app works with the rules it has (v72).** No new rule, no new APK.
Three new modules (84, 85, 86) load with the drawing editor.

### Why
Asked for by William: network points of every kind with their faceplates and accessories, steel cable tray in its types and sizes, fibre and Cat6 patch cords, the cables,
each in the part of Drawings it belongs to, with exact plans, colours and texts.

### Network points (84), Add › Network / IT
- **Six new kinds beside the Data point:** floor (service box with 3 or 4 plates, pop-up, round, pedestal), ceiling (plate, surface box, plug on the cable), desk (pop-up with 4, 6 or 8 modules, clamped
  unit, unit under the desk), meeting table (table box with a lid, pop-up, round outlet), multi-user outlet (6 to 24 ports) and consolidation point (6 to 48 ports).
- **Ports:** each with its jack (RJ45, LC, SC, HDMI, USB-C, USB-A, audio, TV, blank), what it serves, label and VLAN. Each wired port is patched on its own. The number beside the symbol is its ports.
- **Parts:** faceplate, back box, jacks, blanks, adapters, boxes and plates of the floor box, socket modules. Counted once, from the point itself.
- **At its place in 3D:** on the wall at its height, in the raised floor, in the ceiling, on the desk or table under it.
- **Checked:** more ports than the plate holds, a desk point without a desk, a consolidation point nearer than 15 m to the rack, a multi-user cord that is too long, ports without a cable.
- The Data point and the Floor box can be given ports too. Until then they look and count as before.
- New sheet "Network outlets and ports", Excel "Outlets" and "Outlet ports".
- The devices of an AutoCAD plan (81): floor boxes, ceiling, desk and table outlets, zone boxes and MUTOAs are known by the names of their blocks.

### Steel cable tray with its real pieces (85), Tray
- Perforated tray, ladder, wire basket and trunking in the makers' sizes, with finish (pre-galvanised, hot-dip, electro-zinc, stainless 304 and 316L, powder coat with its RAL colour), sheet thickness,
  bend radius, rung spacing, cover, divider and supports.
- **Fittings come by themselves** where runs bend, meet, cross, change width or change level: bends, equal and unequal tees, crosses, reducers, risers, end caps. The plan shows them to scale, 3D shows them as they are.
- **Counted:** lengths, fittings, couplers, covers, supports with their rods and fixings, by size and finish. New sheet "Containment pieces", new columns in the containment schedule and in Excel.
- **The cables lie in it** in 3D, one beside the other at their own diameter, round its bends and into its branches. A cable drawn along a run joins it by itself.
- A run from an older drawing stays as it is until "Use real fittings" is pressed in its panel.
- The words of a run stand clear of devices, their numbers and walls.

### Patch cords (86), ⋯ › Patch cords
- Copper (Cat5e to Cat8, screened or not, 24, 26 or 28 AWG, LSZH or PVC), fibre (OM1 to OS2, LC, SC, ST, FC, UPC or APC, duplex or simplex) and direct attach, each with length, jacket colour, maker and model.
- **Rack side and user side.** In the rack a cord is the connection between two ports, so its length is worked out from where they are. The colour comes from what the port serves. Both can be changed, for one or for all.
- Counted once. The list says what to order; new sheet "Patch cords", Excel "Patch cords" and "Patch cords to order". The cords show in their colours in the 3D rack.
- **Checked:** a cord too short, the wrong fibre or polish, a category lower than its cable, a channel longer than 100 m.
- **Several cables in one line:** "Cables in this line" on a cable, so a floor box with 6 ports needs one line of 6 cables. A new cable takes the number of its point's ports.

### Corrected
1. The name of an area (RAISED FLOOR, HOT AISLE) could lie under a device's number, on the screen and on paper.
2. The name of a room went away on the screen, or was printed over, when a device stood in its middle (a point on a meeting table). It now goes a little higher or lower.
3. (v351) On paper the words of a cable could slide past its end, outside the building, and several cables of one tray printed on each other. They stay along the cable, on its own way to the tray
   where it has one, and are left out where nothing is free; the cable schedule holds them all.

### What stayed the same
Drawings made before v352: quantities, schedules, patching, plan, panels, Excel and 3D were compared with the version before, and only the new lists and menu lines differ,
and the places of some texts as said above.
863 3D models (every device, fixture, wall, ready-made plan, surroundings and building) were compared with v351, triangle by triangle: 860 are the same. The other three are a new
Data point at its three levels of detail, which has a plate without screws now; one drawn before keeps its own.

### Files
New: 84-dwg-outlets.js, 85-dwg-traysteel.js, 86-dwg-cords.js, tests/checks-v352.cjs. Changed: 01, 12, 28, 29, 33, 41, 45, 67, 71, 79, app.css, sw.js, build-min.js, audit-package.js,
tests/browser-test.mjs, tests/checks-v345.cjs, README, min/. There is no module 82.

### Known limits
- Sizes marked "typical" follow common products. The maker's own sheet decides before an order.
- Not tried: a real phone, a drawing of William's own, paper, the DXF in AutoCAD itself.

## v351 — 2026-12-28
Built on v350; an app on v345 to v349 can go straight to it. **The app works with the rules it has (v72).** No new rule, no new APK.
One new module (83) loads with the drawing editor. Number 82 is left free for the network points and cable trays that come next.

### Why
Reported by William after he made a building of his own AutoCAD file with v350: the floors were not exactly over each other in 3D, access control did not
show, the stairs were missing, basement and roof had no walls, and the printed sheets were hard to read. Everything below was found and tried on invented
files built like his; the file itself was not at hand.

### The floors over each other
- **The cause:** a floor was laid over the one below by the longest lines they share. Where the outer walls differ from floor to floor that is the wrong place, and
  sheets of a table had their edge plans cut.
- **Now by what goes through every floor:** lifts, stairs, columns and the letters of the axes; walls come last. Each floor is compared with all the floors that
  have their place already. Where too little is found the app says so and asks.
- Plans are cut out of the file whole: a border needs three sides, a table of drawings is no border, and the rim of a neighbouring plan goes back to its own drawing.
- **A building that is there already:** Floors › Line up the floors, or Place over the floor below in a floor's menu. The app proposes the place; it is moved by a finger or with arrows of
  1 m, 10 cm and 1 cm, with its walls, devices and cables. One Undo. No new import.

### What a floor still waits for
- The list of floors names the floors that have no walls or no devices from their file yet, and "Go on" opens the next one. After each Keep, Next leads to the next step.
  The same is said once before 3D and before a print. "No walls on this floor" and "No devices on this floor" settle a floor that has none.
- Walls are offered on every floor of the building, the basement and the roof too.

### Stairs, lifts and the roof
- **Stairs, lifts and shafts of the plan become Girêk's own** and are looked over together with the walls: purple on the plan, with an arrow the way up. A tap leaves one out or turns it round.
  They stand in 3D, open the slab above them and show in sections and quantities, as those drawn by hand do.
- A roof gets a low wall at its edge (1.1 m, can be changed) and full walls round the stair, the lift and closed rooms.

### What is a wall and what is not
- Server cabinets, desks, cable trays, handrails and closed shapes that nothing joins are no walls. A layer called tray, rack or cabinet is not proposed.
- On a file with everything on one layer the walls are found by their colour, and each colour of a layer can be ticked by itself.
- A door drawn as its leaf alone, without an arc, is a door and no longer a window. Its slab and area reach the outer walls although the outline has gaps.

### Access control and other devices
- Numbers like A-ACS1-03 are read whole, and what carries one is a device whatever its block is called. A symbol that was exploded into loose lines is found by its shape and the labels beside it.
  Labels with no symbol at all are offered as devices where they stand.

### Printed sheets
- Sections, elevations and the sheet of all floors fill the paper at a standard scale, each plan over its own title. The levels of a section stand beside it, no more over the frame.
- A section cuts through the building, not through a stair outside.
- The side column's lettering grows with the room there is. Numbers and tags are placed so that they do not print on each other, on the plan's own texts included.
- The titles of drawings laid over one floor no longer print on each other, and the numbers of two devices no longer touch on the screen (both noted in v350).

### Also corrected
1. The treads of a stair, as long as a door is wide, were taken for the leaves of doors beside them.
2. Two plans side by side without a frame could be taken for one.
3. A label nearer to loose lines than to its own symbol left that symbol without a kind.

### What stayed the same in 3D
863 models (every device, fixture, wall, ready-made plan, surroundings and building) were compared with v350, triangle by triangle: no difference.

### Known limits
- Tried on invented files only. On 24 files built like the reported building every floor came to its place; on 24 harder ones (no stairs or lifts in common, turned, very few lines) about one floor in twenty
  was laid a few centimetres off without a warning, and one in seven was asked about. Look at each floor once before the devices are kept.
- A plan that v350 cut at its edge, or that brought in part of its neighbour, has to be imported again; everything else is put right on the building that is there.
- Which way a stair goes up is asked where the plan does not say it. On the harder files two stairs of 92 came out turned round without a question: look at the arrow.

## v350 — 2026-12-27
Built on v349; an app on v345 to v348 can go straight to it. **The app works with the rules it has (v72).** No new rule, no new APK.
Three new modules (79, 80, 81) load with the drawing editor.

### Why
Reported by William with his own file, which holds a whole building (basement, ground, first, second, roof and the area outside, once for each system):
numbers, labels, texts, cameras and access control did not show after the import, and all the floors were treated as one area. He then said yes to
turning the file's cameras and access devices into Girêk's own, seen in 3D.

### Everything an AutoCAD plan shows (79)
- **The cause:** labels with an arrow (multileaders) were never drawn, the plan's texts were hidden all together while the middle one was small, small symbols
  fell away in light outlines, and drawings linked from other files were skipped without a word.
- **Shown now:** multileaders with words or with a block, multilines, numbers written into blocks (attributes), dynamic blocks by their own name, wide lines as wide as they
  are, endless lines, masks (wipeouts) that cover what lies under them, frames of pictures, 3D meshes as lines, and the drawn copy that other programs leave with their objects.
- **What cannot be shown is said before the import,** with its number and what to do in AutoCAD: linked drawings (bind them), pictures and PDFs, objects of other
  programs that carry no drawn copy. The list stays in the menu of the drawing.

### A building out of one file (80)
- The drawings of a file are found with or without frames, also when frames touch or a frame goes round a whole row. Floor and system come from the title, in English, Arabic or Kurdish.
- **"A building":** a row for each floor with small pictures of its drawings. One gives the walls, the others (one plan for each system) lie over it. Each choice changes with a tap,
  and a floor that was not recognised is asked about.
- **Lined up:** each floor is laid over the ground floor by the lines they share. The app says where it is not sure, and the floor is moved by hand or with arrows of 1 m, 10 cm or 1 cm.
- The import makes a building with one drawing for each floor, each with its own plan. What two sheets of a floor both show comes in once. **The outside area becomes a drawing of its own**, or
  part of the ground floor's plan if that is chosen: it has no height in a building.
- **The file as it was imported with v349 cannot be split:** its labels were left out then. Import it again and choose "A building".

### Cameras, access control and other devices (81)
- Each symbol of the plan is listed once with its picture and number of places, and what Girêk takes it for: by its block's name, its layer, its attributes and the letters in it. It is
  corrected or left out with a tap, and the choice is remembered for the next floor and the next file.
- **The plan's own numbers are kept:** from the attribute (never an IP address or a model), from the label with an arrow, or from the text beside the symbol. A device with none gets one of Girêk's, and the app says so.
- **Direction:** from the view cone, which also gives the angle of view, else from the symbol's shape and turn, else away from its wall. Height: 0.3 m under the top of the wall, or the pole's. Locks go to
  their door, readers and buttons to the face of the wall.
- **Looked over before Keep:** every device lies over the plan with its number and an arrow. "Check" goes to numbers that come twice, missing numbers and cameras without a direction. Tap one to turn, renumber or leave it out.
- **Keep is one step,** and one Undo takes everything back. The symbols they came from are hidden; Layers & view shows them again.
- The same way serves fire alarm, intrusion, public address, network, intercom and poles.

### Texts that can be read
- The plan's texts appear size by size as they become large enough. Girêk's own texts never lie on each other: a device's number moves beside it, gets smaller, or waits until the plan is zoomed in. Numbers of devices show when the whole plan is on the screen too.
- A door's or window's mark is no larger than suits its opening, however small the sheet's scale. On a sheet with many drawings symbols suit one of them. Printed sheets at 1:100 are
  the same as before; from 1:200 on, the marks of narrow windows come out smaller.

### Corrected
1. Walls were read from a whole sheet with several drawings. Now the app asks which one, for walls and for devices.
2. A plan imported as objects with v349 or before shows its masks and the objects of other programs without a new import; labels with arrows need the import again.
3. A wide polyline drawn as a band was read as a wall of its own. Multilines are read as walls.

### What stayed the same in 3D
863 models (every device, fixture, wall, ready-made plan, surroundings and building) were compared with v349, triangle by triangle: no difference.

### Known limits
- Tried on invented files only, built like the one that was reported, up to 205 MB. A real file with symbols that carry no name, layer or number needs more choices by hand.
- A floor with more than about 900,000 points comes in as outlines; its cameras show but cannot become devices, unless fewer layers are kept or "Objects you can edit" is chosen.

## v349 — 2026-12-27
Built on v348; an app on v345 to v347 can go straight to it. **The app works with the rules it has (v72).** No new rule, no new APK.
Two new modules (77, 78) load with the drawing editor.

### Why
Asked for by William: a DXF of his was refused ("This DXF is over 90 MB") and he wanted a way that does not start with making the file
smaller; and the walls of an AutoCAD file should become 3D by themselves, "professionally", "without any fault, gap or mix-up in the models".

### AutoCAD files of any size (77)
- **Read in pieces.** A DXF over 24 MB is never in memory as a whole. The first look finds units, extents, layers with their counts and the
  drawings on the sheet, by their titles. A small map shows them: tap one drawing, or draw a box, and untick layers. Only that is brought in.
- **Said before the import:** how many points come in, how much is saved, and whether a phone moves it smoothly, slowly or not at all.
  Three ways: objects one can edit, outlines, or light outlines. Light outlines leave out the smallest things until the plan fits
  (500,000 points), and say from which size.
- A line that runs far beyond the chosen part (contours, axes, roads) ends at its edge. Objects one can edit stay whole.
- **Cancel** works at every moment. When the phone runs out of memory a message says what to do; if Android closed the app over it, the next
  opening of the same file says so and proposes light outlines. A file that was not copied to its end is said to be cut short.
- Files up to 24 MB open as before: the readers were made lighter and compared with those of v348 on 22,000 invented files, no difference.
- **DWG:** what the DWG reader gives out goes through the same reading in pieces, so a DWG is no longer refused after it was read. A DWG over
  80 MB still has to be saved as DXF first: its reader needs the whole file in memory.
- **ZIP:** the plan button takes a ZIP and opens the DXF, DWG, PDF or picture inside, with a choice when there are several.
- Large plans move better: outlines of more than 30,000 points are drawn in tiles, as the editable ones were.

### The walls of an AutoCAD plan become walls (78)
- Offered after an import, and always in Build, More and in the menu of a drawing with a DXF or DWG under it.
- **What is read:** two parallel lines are one wall with its own thickness, closed outlines, wide polylines, walls in blocks, turned plans, hatched
  walls, lines drawn twice, small gaps at corners, plaster lines, cavity walls. A curved wall becomes short straight walls along its curve. Corners and T joints close as with the Wall tool. Doors
  come from their leaf and arc (side and swing too), windows from the glass in a gap, columns from their layer. Files in mm, cm and m.
- **What is left out:** furniture, stairs, axes and loose lines on the walls' layer. A gap without a door is never guessed: it is shown, and
  one tap says door, opening or wall.
- **The look over them:** the walls lie over the plan, outer ones blue, inner ones green. Tap a wall to leave it out, "Next" goes to the places worth
  a look. Layers, height, thickness of walls drawn as one line, kinds of wall, the whole plan or the part on screen. Everything is within a thumb's reach.
- **Keep** is one step: one Undo takes all of it back, and every wall, door and window can be changed as if drawn by hand. Walls that
  are there already are not added twice.
- **In a building of several floors** they go on the open floor with that floor's height, and a plan with other coordinates is laid over the floors below.
- On invented plans with known walls (100 of each of 22 ways to draw them, 1,762 walls each): 14 ways without a single fault, the others at least 96 plans of 100.
  A plan without door leaves or glass gives its walls whole or with gaps to be answered. Outlines hold no line width: a wide polyline then
  counts as a wall drawn as one line.

### Corrected
1. A roof or a shell made from a floor lost the walls of shafts that stood against a long wall ("two rooms in one space"), and kept long walls whole
   with the doors of other rooms. It now takes exactly the walls round stairs, lifts and shafts. **A roof made earlier is not changed:** draw the missing
   wall, or delete the floor and add it again if nothing stands on it yet (its devices go with it).
2. The last page of a report could hold nothing but the closing strip (noted in the Daily Log with photos, possible in all of them). The strip now stands
   with the last rows, photos or lines.
3. "Editable in CAD" left out blocks whose own layer holds nothing else, and layers with only hatches or points were not in the list.
4. Fine lines showed on walls in 3D beside doors, windows and joints, in the building of several floors too. Those sides lie inside the wall and are no longer
   drawn. The files GLB, OBJ and DXF 3D are the same as before.

### What stayed the same in 3D
825 models (every device at three levels of detail, every fixture, columns, trays, all ready-made plans floor by floor, roads and surroundings) and the walls in all kinds were
compared with v348, triangle by triangle: no difference but the fine lines of point 4.

## v348 — 2026-12-27
Built on v347; an app on v345 or v346 can go straight to it. **The app works with the rules it has (v72).** No new rule, no new APK.
Five new modules (72 to 76) load with the drawing editor.

### Why
Asked for by William: "the models still show as squares in the building section and some systems, all of them must be realistic",
"how do I draw a public road, a garden or a garage round a building, on the plan and in 3D", "can the length and width be changed with the
same handle that moves and turns", and "text and comments under every photo I add, in all the reports".

### Models that look like the real thing (72, 73, 74)
- **The building:** all 23 kinds of furniture, sanitary ware, stairs, lifts, ramps, shafts and balconies have a model of their own, and so have
  doors (frame, leaf, handle, closer, glass, roller slats), windows (frame, mullions, sill), columns and floors.
- **The systems:** cameras, readers, turnstiles, detectors, sounders, speakers, switches, panels, sockets, lamps, room and rack
  monitoring, nurse call, TV, earthing, fibre, gas, trees, planters, gates and cars. Boxes that are boxes in life (cabinets, UPS, generators)
  have doors, hinges, locks, meters, grilles and shadow gaps.
- **How they look:** materials with roughness and metal, reflections of a sky, sun with soft shadows, contact shadows, drawn textures
  (oak, walnut, fabric, terrazzo, brushed steel, asphalt, paving, grass). Everything is drawn by the app, no picture is downloaded.
- **Everywhere the same:** the 3D view, the whole building, the camera's view, the photo of the site, the rack, the 3D pictures and the PDF.
- **For a phone:** parts of one material are drawn in one go, the same piece is built once, and a drawing with very many objects uses
  lighter shapes by itself. In a building of several floors the floors one looks into come first; only in a very large
  one do the lower floors, seen through their windows, get plain furniture. Trees, cars and roads always keep their shapes.
  The switch to the plain look is still there.
- Everything can still be moved, resized, turned and changed as before. **Plans, quantities, checks and the DXF of drawings made
  before this version are the same**: 264 cases (each kind, each fixture and 37 ready-made floors) compared with v347, none differs.

### Roads and what stands round a building (75)
- **Add, Roads:** a straight road (1 to 8 lanes, one way or two, median, kerbs, a sidewalk on each side, lines, arrows, cars), a bend, a T junction or a
  crossroads, a zebra crossing and a plot entrance. Ends that come near each other join, also on a turned road. A crossing and an entrance
  take the width of their road and stay on it when it moves, turns or gets more lanes.
- On the plan and in the PDF, on layer `C-ROAD` in DXF, in the quantities (asphalt, kerb, sidewalk, lines, median, dropped kerbs), on a sheet "Roads"
  in Excel, with checks (a crossing on no road, ends that do not meet) and in 3D.
- **Draw the building's surroundings in one step:** side of the road, distance, lanes, bays, carport, garden, trees, fence, lights. What it draws are
  ordinary items; one Undo takes all of it back. Their labels are placed where they cover no other label, no line and not the building.
- **Labels:** a road carries its name along one of its lanes, a junction and an entrance in the middle. For roads, gardens and car parks
  the Label field also has "In the middle", and "Tag only" leaves out the second line.
- **In the building of several floors** what is drawn round the ground floor now shows in 3D at the ground's level, with shadows, in its pictures, GLB, OBJ
  and DXF 3D. The drawn elevations show trees, hedges, fences, gates, carports and light poles as light outlines. Their size and scale stay; with
  "Devices" off they are as before.

### Length and width by dragging (76)
- A selected object shows its own outline with a square on each side that can be pulled, and at the corners when both sizes are free. The side across
  from it stays where it is, on turned objects too. The size shows while it is dragged, snaps to walls, grid lines, other objects and road ends,
  else to a clean number. A tap on a square asks for the number (Arabic digits too).
- Ground areas, pools, hedges, fences, gates, planters, fountains, shrubs, manholes, parking bays, carports, solar arrays, drive-thru lanes, roads, and in
  Build: columns, stairs, lifts, shafts, furniture, doors and windows. Bays, trees, modules and lanes go up and down in whole numbers.
- A product with its maker's size keeps it. "Custom size" in its panel gives it the squares.
- What hangs on it follows: cables, cameras on a carport's columns, crossings, entrances, dimensions.

### Corrected
1. The Select button had no picture on Android (its sign is in none of the phone's letters). The three drawing bars now have drawn pictures.
2. The circle round a selected object was as wide as its longest side; it is the object's own outline now, and the handle that turns it is beside it.
3. In 3D files a mirrored fixture had its faces turned inside out (missing or black in other programs).
4. The roof of a carport was missing in the pictures and the PDF of the 3D view, and in the whole building.
5. With "Devices" off, the garden and the car park vanished from the 3D view too.
6. On a phone the panel of an object could cover it, and with it the squares that change its size: the drawing moves up until they all show.

### A comment under every photo
Asked for by William: "text and comments under every photo I add, in all the reports of the app, professionally".
Until v347 a caption could be written in two places only (QHSE records and the multi-system
maintenance report), on one short line. Every other report printed "Photo 1" and nothing else.

- **Writing.** Each photo of a form is now a card: the picture, Mark ✎ and Remove ×, and beside it a box that
  grows with the text (up to 1500 characters, several lines, Arabic and Kurdish from the right). The same card
  is in the PM report (from records and manual), the incident (logged and manual), FM-200 refilling and test,
  every system report, Daily and Weekly progress, Project report, Project progress report, the multi-system
  report, QHSE records, the Daily Log entry, and the photos of a device in Drawings. Site plans have the same box.
  Mark ✎ was in four of the report forms; it is now in all of them.
- **Keeping.** The comment is a field of the photo itself (`caption`; QHSE keeps its own `cap`), so it is saved, backed up, synced,
  reopened and deleted with it. No new Firestore rule. Typing never draws the form again. On an edit form
  the saved Daily Log entry or incident changes only when Save is pressed.
- **Printing.** One function (`rptPhotosHTML`) prints the photos of every report: the whole picture (it was cropped
  to a tile), its number, and the comment under it, two or three to a row. A row is never cut at the foot of a page and
  the heading stays with the first row. Each line has its own direction. Word gets the same as a table whose rows do not
  split; Excel gets a row for each comment beside the photo's number; the ISO pack has them in PDF, in Word and on
  a "Photo comments" sheet.
- **Elsewhere.** The comment shows in the full-screen viewer, the site photo gallery, the before/after picture and
  the installation film.
- Old reports and photos without a comment open and print as before, as "Photo 1", "Photo 2"; captions and notes written earlier are kept.

### The Daily Log's photos in its PDF, when asked for
Asked for by William, as a choice made at each export.
- **Reports, Daily Log Report** has a tick beside the buttons: "Print the photos with their comments". It is off when the app opens, and says how
  many photos and entries there are. Without it the PDF is the list it was.
- With it, section 05 "Photos and Comments" follows the list: under each entry's number, date, person, project, area, site and code, its photos
  with their comments, three to a row, the heading in one block with them. A day with several projects or codes prints each one's own photos.
  Entries of a team that share the same photos print them once, under all their numbers.
- **Kept light for a phone.** Up to 60 photos the full pictures are read (three at a time) and made 760 px; above 60 the small copies
  in the entries are printed and nothing is downloaded, and the tick says so; above 600 it asks for a shorter period. With no signal the small copies are
  printed and a message says how many. Closing the document while the photos are read ends it, and no report number is used.

### Known limits
- Checked by rendering the app's own code with the same 3D library outside a browser, and by the audit. The browser test was reported as run once in Chromium on
  an earlier build of v348: one check failed (the end of a road under the panel, number 6 above). The build with that corrected was **not run in a browser again,
  nor on a phone**: GitHub Actions opens it in Chromium after the upload.
- Not modelled after a make: devices are typical shapes without a maker's name. Some small ones are plain because they are plain in life
  (magnetic contacts, terminal boxes).
- The 3D files are larger than before (an office of 30 × 18 m: GLB 7.6 MB, it was 0.6). Trees in DXF 3D are simple.
- Roads are flat: no slope, no camber, no roundabout. Sizes are typical; the road authority decides.
- The 3D view itself has no handles: sizes are changed on the plan.
- The Daily Log's Excel holds no photos or comments (as before). The Word file was not opened in Microsoft Word.

Files: 72 to 76 new; 01, 12, 28, 31, 32, 35, 36, 37, 41, 45, 50, 51, 54, 57, 59, 62, 63, 67, 69, 70, 71, app.css, sw.js, audit-package.js, build-min.js;
for the photos 02, 03, 04, 05, 12, 22, 27, 28, 44, 48, 49, 61, 63, 65; README.md, tests/browser-test.mjs. New checks: `tests/checks-v348.cjs`, `tests/checks-v348-captions.cjs`,
`tests/checks-v348-daily-photos.cjs`.

---

## v347 — 2026-12-26
All the code of v346 was read again, from the first line of each file to its last,
and the faults found were corrected. Nothing new was built. Built on v346; an
app on v345 can go straight to it. **The app works with the rules it has (v72).** `firestore-rules-v73.rules` is an extra step for
privacy, described below. No new APK, no new module.

### Why
William asked: "review the code of v346 completely". The last read of all the code was
in v342. Each fault below was first shown to happen on v346 (in a browser with a copy
of the database and its rules, or by running the function), then corrected, then
shown not to happen. The few found only by reading say so.

### Corrected: work that was lost
1. **An e-mail sent without a signal was reported as sent.** The service worker answered
   for the mail server with the app's own page. Other servers are left alone now (sw.js).
2. **What was being typed vanished when somebody else's record arrived**, or the caret
   jumped into the middle. A redraw now keeps the words, the caret and the opened
   sections, and waits while a box, a form or a signature is half entered (01).
3. **"Log a Daily Log entry" in Maintenance wrote over an older entry** that was open for
   editing (05).
4. **Linking a request, Detect site or a scan removed the other projects** of an entry
   made for several (03).
5. **Two people on one saved thing:** a report or guide (12, 20), a claim, quotation,
   variation, advance or risk (14, 16, 17), a drawing's settings (27, 28), a material
   request (60), a QHSE record (48), a floor of a building (69), a nametag (06), a
   signature on an evaluation (26). The later save wiped the earlier one. Now the newer
   data is kept, or the app asks.
6. **Photos still being prepared were left out** when Save was tapped: incidents, QHSE,
   saved reports (05, 12, 48). Save waits for them.
7. A guide opened with pages missing on a weak signal and saved lost those pages (20).
8. Opening a saved report, a QHSE record from Search or "Start a new one" threw away a
   half-written form without a word (12, 48).
9. Drawings: a restored copy pointed at a plan that had been deleted; a plan was deleted
   while a drawing in the Recycle Bin used it; Delete in a rack's window deleted the rack;
   drawing while Save folds a large CAD file (27, 28, 35).
10. Lists and settings kept the old words on the screen after a refused or a late save
    (05, 06, 07, 11).

### Corrected: wrong records and figures
1. **"✓ Close job" recorded the job as Cancelled** (03).
2. **A night shift, or an evening entry saved after midnight, moved to the next day** (01).
3. **Start with no End was saved as 0:00 hours** with "Saved ✓". It asks now (03).
4. **Money** (14, 15, 16): invoices in dinars that could not be closed or read as overpaid;
   a quotation accepted twice; a loss without its minus on a phone set to Arabic;
   1،500،000 and 1.500.000 read as 0; the cost report of part of a month; a renamed
   client's page saying nothing is owed. Declined quotations and rejected variations can
   be reopened.
5. **Decimals:** 3.15 stored as 315 in the carbon factors, "3,5" litres as 35, "45,5" as
   455% (03, 07, 12, 13, 19). Arabic digits typed in number boxes no longer disappear.
6. **A space after a tracked name hid all of that person's entries from them** (06, 01).
   Names with two spaces were saved as another name (many lists).
7. **GPS:** "km away" where two areas have a site of the same name (13, 61).
8. **Requests and SLA:** with the company's own statuses a new request counted as answered;
   deleting a finished task turned "met" into "breached" (01, 09).
9. **Reports:** departments that did not add up to the total, filters not named on the
   PDF, shared trips and old leaves, warranty ending today, CSV with Arabic, the PM
   report with the last project's words and photos, Excel in guides (1,234,567.50, 36:00,
   00125, 1 1/4), the handover dossier with "Documents Issued (0)", Arabic with English
   words in Word files (02, 04, 12, 20, 25, 44, 49).
10. **QHSE:** the activities of an approved inspection plan stood in Open actions with no way
    to close them; times printed in UTC; lighting under its minimum read "Over limit" (48, 49).
11. **Imports:** projects without a Status column switched sites on again; "2027" as a date
    became 1905 (05).
12. Copying the ready check list of seven systems copied the CCTV one (07).

### Corrected: drawings
1. **Gas** (46, 50, 51): a room with no typed height was taken as 3 m; cylinders outside the
   rooms were ordered twice; pipe risers and check valves.
2. **Solar rows** (54): the space for "no shade at noon on 21 December" was worked out for
   33° N. Erbil is 36.2° N: 7.55 m from row to row for the usual table, not 7.16 m.
3. **Poles** (43): anchors longer than the slab; an earth rod ordered where the building's
   bar is used; holes of a tower with 6 or 8 bolts a leg; sheets with words cut off.
4. **Power** (33): the incomer is chosen for the phase that carries most and for the load
   left when one of two feeds fails; standby generators are on the single line and
   checked; PoE counts; numbering gives 3-phase loads and racks their own circuits;
   schedules that ran off the sheet.
5. **Racks, boxes, cabling** (41, 42, 45): renaming a switch, a rack or a board reaches
   everything that points at it; units of different heights are separate lines; fans and
   the air conditioner of a rack; splices in a closure; voltage drop; own cable types.
6. **Ready-made plans and buildings** (68 to 71): data halls and banking halls that were
   missing in some sizes; stairs nobody could climb; two roofs at the wrong height; what
   was asked for and does not fit is said; copies between floors; cables between floors in
   the schedules and the materials.
7. **AutoCAD files** (35, 36, 38): slanted notes, tables drawn at 0,0, trim and offset on arcs,
   mirrored texts, hidden parts and line types when written back.
8. **Walls and 3D** (30, 31, 32, 37, 53, 57): partitions follow a wall that is made thinner,
   dimensions follow what they measure, room names of the elevation sheet, asphalt that
   hid bay lines, 3D that stayed empty after the phone took its memory back.
9. **Export** (29, 60, 71): a drawing whose plan could not be read was exported on empty paper
   with "exported ✓". It asks first. The cable schedule of a drawing with no scale.
10. **Calculators** (52, 55, 62, 64): storage of a camera with no width typed, RAID 10, the
    drive-thru check with cars going left, what fails when a board is fed from another floor.

### Corrected: the app itself
1. **A new version took over without "Update now"** and Update now then downloaded all
   5.4 MB again. It waits now, and only what changed is downloaded (sw.js).
2. **Force update without a signal left the phone with no app** (12).
3. The screen stayed pushed aside after a swipe when data arrived (01).
4. Enter on Cancel answered Yes (01).
5. **An admin on a phone could not remove a photo of a Resolution:** its × was under the
   picture (app.css). The list of AutoCAD layers was white on white in Dark (app.css).
6. **A client's live page that was revoked opened again**; a client's phone kept a copy of
   the other clients' pages; a login linked to a second client took the first one's page
   away (01, 08).
7. Messages sent twice and numbers taken twice by a second tap (10, 02, 48); staff who had
   left still in "All staff" (01, 09); snoozed alerts that came back or hid from the next
   person on the phone (01).
8. The editor: tables with merged cells, pasted lists, text moved with tracked changes (21).
9. The Dashboard on a site with many old photos: 235 ms at each redraw, now 1 ms (67).
10. HR and Support see a project as a page to read; they were offered a form that was then
    refused (06).
11. The audit fails on a repository where the DWG reader stands in Vendor/, as it does on
    GitHub, so the check there (Actions) could not turn green. The app finds the reader
    there, and the audit does now too.

### Rules v73 (optional, for privacy)
`publicShares` allowed `read` to everybody. In Firestore that is two rights: opening one
page by its link, which clients need, and asking for the list of all of them, which
nobody outside needs. v73 leaves the first and keeps the second for admins. One rule
changes. v347 is ready for it; v346 and older ask for the list on every staff account,
so publish v73 once the phones run v347. Rollback: v72.

### Look at your own data once
- Jobs closed with "✓ Close job" before v347 may say Cancelled.
- Sustainability factors such as 315 or 268 (3.15, 2.68); devices with a date in 1905.
- Check lists of UPS, BMS, Public Address, Intercom, Barriers, Nurse Call and Clocks that
  hold CCTV items: "Restore defaults" puts the right ones back.
- Sites that an import of projects switched on again.
- **Drawings already issued:** quantities of gas, cylinders, gas pipe, check valves, pole
  anchors and earthing, breakers of boards, and the space between solar rows (where it
  was not typed) can differ from the sheets printed before. Open and compare before
  ordering.

### Left for William to decide
- A trip or leave over the end of a month counts whole in the month it starts, and in
  both months in the Employee Report.
- HR and Support can delete a project but not add or edit one.
- An accepted quotation or an approved variation can still be edited.
- A system without a scope value hardly counts in the overall % of a progress report.
- The role "manager" can be given only in the Firebase Console.
- "Duplicate" of a single drawing keeps the IP, MAC and serial numbers of its devices (a
  duplicated building does not).

### Files
Changed: every module but 39, 40, 56, 59 and 66, their min/ files, app.css, sw.js,
audit-package.js, tests/browser-test.mjs, README.md, CHANGELOG.md. New:
tests/checks-v347.cjs, firestore-rules-v73.rules.

### Checked
- `node audit-package.js`: 934 checks passed, 0 failed (v346: 595). The 339 new ones are in
  tests/checks-v347.cjs: one for each fault that could be shown, and each was seen to fail
  on v346 (but one guard for the first start). `tests/browser-test.mjs` passed, with two
  new checks.
- The browser tests written in the review (about 200: two phones on one record, weak
  and lost signal, swipes and typing while data arrives, exports opened and read) were
  run again on the version with everything in it, not only on the part they were
  written for.
- The 113 test journeys of the earlier reviews, each on v346 and on v347: the same but for
  what was corrected. The differences were gone through one by one.
- About 6,900 random taps in the nine roles: no script error, no refused write, no broken
  text.
- Update from v345, laid out as it is on GitHub (Vendor/), and from v346: the new version
  waits, Update now brings it, a half-finished upload is refused, the app starts offline.
- Rules v73 against v72 for a visitor, an employee, a client and an admin: only the list
  of the live pages differs.
- The packages were unpacked and compared with this folder, file by file, and the audit
  was run inside.

### Known limits
- Not tried on a phone, nor with the real data.
- A review like this lowers the number of faults. It does not prove that none is left.
- An edit saved offline still writes the whole record when it goes out: what somebody
  else changed in the same record meanwhile can be lost.
- Firestore's own clock, push messages and real mail servers were not part of the tests.

---

## v346 — 2026-12-26
The main blue of the app can be changed, with ten ready colour sets, and the
heights of cameras in Drawings. Built on v345. **No new Firestore rules** (v72
stays), no new APK, no new module and nothing new in Firebase.

### Why
William asked for a way to change the app's main blue, with sets of colours that
look better together, and for the texts, lines and letters to stay matched when
they change. Then for two things about cameras: in a warehouse with walls of 8 m a
new camera hung at 3 m and looked low, so a new one should start near the top of
its wall, and one button should change the height of all cameras.

### Changed
1. **Colour sets** (01, 07; Settings › This Device › Appearance). EJAF Blue (the
   original), Royal, Indigo, Petrol, Emerald, Olive, Copper, Burgundy, Plum and
   Graphite. One tap changes the header, tabs, bottom bar, buttons, table heads,
   headings, cards, lines, greys, backgrounds, charts and the bars of Drawings,
   with an accent that fits. "Back to EJAF Blue" is one tap too.
2. **Main colour** of one's own, beside the accent. A colour on which white cannot
   be read is made darker, and the card says so.
3. **How it stays readable.** Each of the 188 blues of the screens has a name now and
   gets a colour of the set with the same brightness as the blue it stands for, so
   each text keeps the contrast it had. With nothing chosen the blues themselves
   show: the first look is v345's.
4. Kept on the device, like the accent. index.html puts it on the page before the
   first paint, so the old blue does not flash. The phone's status bar follows. An
   accent or a surface chosen before stays until a set is tapped.
5. **What keeps its colour:** the logo and the icon, everything printed or exported,
   the paper of a drawing, and colours with a meaning (status, warnings, hours,
   projects, departments, drawing systems).
6. **A new camera starts near the top of its wall** (58, 28): 0.3 m under the wall's
   top, or under the room's ceiling when that is lower. In a corner the higher wall
   counts. Dragged to another wall it takes that wall's height, until its height is
   typed by hand. In the open, beside a parapet or a fence, for a fisheye and on a
   drawing with no scale it is 3 m as before. On a pole, a carport column or the
   roof it keeps their rules. Cameras already on a drawing do not move.
7. **Height of all cameras** (58): in the ⋯ menu and on a camera's panel. One height
   for all, or each from its own wall. It shows each camera's height before and
   after, says when one would be above its wall or ceiling, and is one step of
   undo. Cameras on poles, carport columns and the roof are left out unless they
   are ticked. Nothing but the height changes.
8. A camera's panel says when it hangs too high for a level of the coverage, even
   right below it.

### Review
Faults of v345 found on the way, all corrected:
1. The number of a document on the cards of HR and PM reports could not be read.
2. The Template button beside a section's title was there and could not be seen.
3. Outdoor: words on the section bars, some chips and the SLA note were dark on dark.
4. Dark: the symbol on a device's panel in Drawings, the ring of a figure on the
   Dashboard and the label over Quick add could hardly be seen; the last row
   of the HR report (GRAND TOTAL) was pale blue on gold.
5. The distances and the DORI check on a camera's panel kept the old numbers after
   its height, lens or pixels were changed, until it was opened again.

### Files
Changed: 01 to 16, 19, 20, 22, 23, 28, 48, 57, 58, 67, 69 and their min/ files, app.css,
theme.css, index.html, sw.js, audit-package.js, tests/browser-test.mjs,
README.md, CHANGELOG.md. New: tests/checks-v346.cjs.

### Checked
- `node audit-package.js`: 595 checks passed, 0 failed (v345: 567). The new ones are in
  tests/checks-v346.cjs. `tests/browser-test.mjs` passed, with three new checks.
- **Contrast measured, not judged by eye:** about 270 screens, windows and forms, in
  Light, Dark, Outdoor and every surface, on a phone and on a computer, with the ten
  sets and with main colours as hard as yellow and black. No text reads worse than it
  did in blue. A search for blue left behind found only what keeps its colour on
  purpose.
- With EJAF Blue, the colours of every element on those screens were compared with
  v345: the same, apart from the corrections under Review.
- Cameras: placed by finger and by mouse, dragged, undone; beside high, low and
  shared walls, in corners, in offices inside a hall, on poles, carports and roofs, on
  the floors of a building; coverage, DORI, What it sees, 3D and the copy of a floor
  follow the height.
- Update from v345, offline start and a half-finished upload.
- The 226 journeys of the earlier reviews: the same results as v345. About 8,500 random
  taps in the nine roles, more than half with another colour on: no fault. Going from tab to tab takes as long as in v345.

### Known limits
- The strip under Android's own buttons is a colour written in the APK. A page cannot
  change it; a new APK can.
- While the installed app opens, Android shows the icon on EJAF's blue: that is in the
  manifest and the APK, one for everybody.
- Not tried on a phone, nor with the real data.

---

## v345 — 2026-12-25
Plans drawn from their length and width, buildings of several floors, a faster
swipe between tabs, and a review. Built on v344. **No new Firestore rules** (v72
stays) and no new APK (manifest.json and icons/ unchanged since v335). Four new
modules, all part of Drawings and loaded with it: `68-dwg-templates.js`,
`69-dwg-building.js`, `70-dwg-stack.js`, `71-dwg-stack-out.js`.

### Why
William asked for ready-made plans where only the length and the width are typed
and the plan is then edited as usual; for buildings of four floors and more, with
stairs, light wells and a basement, where each floor has its plan and one drawing
covers them all, in drawing, additions, views, printing, export and reports; for a
quicker and smoother swipe between tabs; and for a review of the whole app. The
kinds he draws most: data centres, hospitals, factories, offices, telecom
companies and banks. Everything had to stay editable.

### Changed
1. **Ready-made plan** (68; the button in Drawings, also in the + New drawing
   window). Ten kinds: data centre, hospital, factory, offices, telecom
   company, bank, apartments, warehouse, equipment room / shelter, empty building.
   Length and width are enough; floors, basements, roof, stairs, lifts, light
   wells, corridors, column spacing, furniture and dimensions can be set, and the
   preview follows. What is drawn is ordinary walls, doors, windows, rooms,
   columns and objects, so each line is edited like one drawn by hand.
2. **A building of several floors** (69). A floor is still one drawing with its own
   number, revision and sheet; `d.bld` ties the floors together (id, name, order,
   short code, height floor to floor, slab, offset). One card in the list. Its
   window adds a floor (empty, a copy of the walls, or a copy of all), copies,
   moves, renames, lines the floors up, and takes an existing drawing in or out.
   In the editor: the floor switch, the plan of the floor under it as a pale
   guide, and Copy to other floors for what is selected.
3. **One drawing for all floors** (70), read from the floors' plans and never drawn
   twice: all plans at one scale, ceilings and roofs, sections (stairs, lifts,
   light wells, shafts, basement, ceilings, devices at their height), the four
   elevations, the riser diagram, quantities with a column for each floor.
4. **Cables from floor to floor** (71): `c.xf` on the floor the cable starts from.
   The length counts the height between the floors and the way to the device; the
   other floor shows it dashed; it is counted once.
5. **The building in 3D** (71), with the slabs open at stairs, lifts and light
   wells: spread the floors, show one floor, turn it, save pictures.
6. **Export of the building** (71): PDF set with cover and index, one sheet, DXF
   (plans, sections, elevations, riser, or a ZIP of all), Excel, pictures, GLB,
   OBJ and 3D DXF, for all floors or the ticked ones.
7. **Swipe between tabs** (01). Up to v344 nothing moved until the finger was
   lifted, and 80 px were needed. Now the screen follows the finger from 10 px on,
   a flick of 24 px is enough, and the next tab slides in. It leaves alone what
   scrolls sideways, signatures, drawings, open windows and the field being typed
   in; it now works over lists, buttons and boxes that are not in use.
8. In the register and the drawing set the floors of a building stand from the
   bottom up.

### Review
1. **Switching between groups of tabs was slow with many devices.** `today()` built
   a new date formatter at every call, several times for each device, and the bell
   and alert counts were worked out two or three times at each switch. With 700
   devices a switch took 230 to 420 ms on the test machine, now about 50 ms.
2. **Daily Log, Overtime and Travel forms:** a box that waits for its value (Project
   Code, Department and others) showed the picture of the empty-list card in it.
3. **Swiping over a list, a button or a box did nothing** in v344.
4. **Share and Print labels:** the QR code held the screen still while it was drawn,
   about 0.15 s for each label and over a second in Share on the test machine. Now
   a few thousandths. The code is square for square the same, sharper when
   downloaded, and stands on a white border, so it can be scanned in the dark theme.
5. **After saving, eight forms kept the old words on the screen** until something else
   redrew it: a client's request, Clients, Branches, Departments, Users, tasks of
   the Work Instructions, WhatsApp and Email contacts. The form behind was already
   empty, so typing on in those boxes was lost and Submit did nothing.

### Files
New: 68, 69, 70, 71, tests/checks-v345.cjs. Changed: 01, 05, 06, 07, 08, 09, 10, 11, 12, 27, 28, 29, 30, 32,
33, 37, 52, 67 and their min/ files, app.css, sw.js, audit-package.js,
build-min.js, README.md, CHANGELOG.md.

### Checked
- `node audit-package.js`: 567 checks passed, 0 failed (v344: 541). The new ones are in
  tests/checks-v345.cjs. `tests/browser-test.mjs` passed, with two new checks.
- Templates: about 2,000 floors in more than 400 sizes and settings of all ten
  kinds: every wall joined, every room closed, named and with a door, no door or
  window off its wall. One floor (telecom, 72 x 8 m) kept a leftover space of 1 m².
- Buildings on a phone and a computer: make, add, copy, move, rename, change a
  height, take out, put back, delete, undo, duplicate, line up, some floors only,
  offline and synced later, an editor who is not an admin, a viewer, the Recycle
  Bin, backup and restore, the register, the drawing set and the search.
- Exports opened and looked at: PDF (colour, black and white, A1 and A3), pictures,
  DXF (read by another program with no error), Excel, GLB, OBJ, 3D DXF.
- Drawings with no building and no template, as v344 makes them: 8 test drawings drawn on
  the sheet, on the screen, in DXF, 3D and the BOQ by v344 and v345: the same.
- Swipe: 22 checks (what must not swipe, what must). On a machine slowed 4 times the
  screen starts to move 0.11 to 0.13 s after the touch; v344 waited for the lift.
- The 226 journeys of the earlier reviews on v345; those that did not finish were
  run on v344 too: no difference but numbers, times and the changes above.
- Random taps in all nine roles, about 10,000 taps, and 1,200 more in the building
  windows. Every tab, all 22 QHSE forms and 25 screens of the building measured at
  360 px: nothing past the screen.
- Service worker: update from v344 to v345, a half-finished upload refused, offline start.

### Known limits
- Not tried on a phone, nor with real data.
- A template is a first plan with usual sizes. It is not a design by an architect
  or a structural engineer, and follows no single building code: check escape
  stairs, fire doors and hospital rooms against the local rules.
- Walls are straight. A curved or slanted outline is drawn by hand as before.
- A building in 3D of many furnished floors is heavy for an old phone; "This
  floor only" shows one at a time.
- A floor on v344 or older opens as an ordinary drawing: that version does not know
  of buildings. Saving it there keeps `d.bld`.

## v344 — 2026-12-24
Reports, QHSE documents and device labels open inside the app instead of a new
window. Built on v343. **No new Firestore rules** (v72 stays) and no new APK
(manifest.json and icons/ unchanged since v335). One new file: `report.html`.

### Why
William sent a picture of the Android app showing Chrome's address bar with
`about:blank` over a black page, at most openings. Pressing Back once brought
Girêk up from underneath. In Chrome's own source (stable 160) the bar of an app
of this kind hides only over a page of the app's verified address, and an empty
page has none; and when the phone has closed Chrome, the next start brings back
the tab that was on top. Girêk opened an empty window in three places
(`window.open("", "_blank")`: reports, QHSE documents, labels), and each one
stayed on top until it was closed by hand. The link file of the APK
(assetlinks.json) is right and was not the cause.

### Changed
1. **The document viewer** (`docOpen`, `docShow`, `docClose` in 02): every report
   that becomes a PDF, every QHSE document and the sheet of labels open over the
   screen, in a frame. ← , the phone's Back and Escape close it and nothing under
   it. − ⤢ + and two fingers change its size on a phone.
2. **Printing** is asked of the frame, once by itself and again with Print / PDF,
   so the paper is the same as v343: the document's HTML is unchanged. The page
   takes the document's title while it is open, because the phone offers it as
   the name of the PDF. Ctrl+P prints the document, not the app behind it.
3. **↗ opens the document on a page of its own**, `report.html`, on Girêk's own
   address. Chrome, Edge and Firefox on an iPhone cannot print a frame alone, so
   there Print / PDF uses that page. Started again without its document, it
   opens Girêk.
4. A number is taken only once the viewer is open, as in v342; no pop-up can be
   blocked any more, so the "Please allow pop-ups" messages are gone.
5. If the phone closes the app with a document open, Girêk starts on its own
   address, and the step the document left in the history is removed.
6. **A link to another website inside a note** opens beside Girêk. It used to
   replace the app in its own window, with Chrome's bar over it.
7. **Quicker start** (sw.js): the page and each program file are looked up in the
   phone's copy by their exact address first. The old look-up, which ignores what
   follows "?", read every entry of the cache, once for the page and once for
   each of the start-up files.
8. What's new holds two lines for v344.

### Looked at and left as it is
- **Static routing of the service worker** (`event.addRoutes`, cache first with
  no worker started). It would save the start of the worker, but on a miss it
  goes straight to the network: no fallback to the stored index.html offline and
  no check of the file against its fingerprint. "Update now" and "Force update"
  empty the cache on purpose and count on the worker to fill it again, so the
  app could have lost its offline start, or mixed two versions.
- WhatsApp, Google Maps and file links still open a new tab. When another app
  takes the link, Chrome closes that tab by itself; when a website opens, its bar
  shows because it is another website, and Back closes it.

### Review
William asked for the whole app to be reviewed for faults. Each fault below was
seen in v343, corrected, and has a check in tests/checks-v344.cjs.

**Working faults**
1. **"Update now" on a slow phone, and "Force update", left the app incomplete
   offline.** Both empty the phone's copy of the app; only the 38 or so files
   that the next start asks for came back, out of about 96, so Drawings, QHSE and
   the exports did not open without a signal. The whole set now comes back a few
   seconds after the start (`fillAgain` in sw.js), this version's own files only.
   And Update now no longer empties the copy when the new version has already
   taken over and only its message was late.
2. **The × of the Daily Log entry window did nothing** (the window that the 📷
   button in the list opens): it looked for its window by the text of its style,
   which the browser rewrites.
3. **Deleting a photo in that window** asked twice, and Cancel closed the window.
4. A link to another website in a note replaced the app (6 above).

**Layout faults on a phone** (measured at 360 px, a usual width for an Android phone)
5. **Forms ran past the card.** A column written `1fr` is never narrower than
   what stands in it, and a date box is wide: the right-hand column of the Permit
   to work stood 151 px outside the screen, and Leaves, Travel, Incidents,
   Expenses, the calibration register and most From/To filters ran 7 px over
   their card. In QHSE a date with its time now takes the whole row on a phone.
6. **ELV calculators:** the result lines had no style, so each name stood against
   its number ("Storage needed6.8 TB"). All five calculators.
7. **Design checks:** the clash list showed as plain grey buttons. **Executive,
   Top performers:** the name stood against the hours.
8. **Stalled work items:** "Close job" was partly or wholly outside the card.
9. Grey words on the dark section bars ("no rows", "0 of 8") could hardly be read.
10. With the Larger text size: the Board's switch, Analytics, the save bar and a
    few boxes with a button beside them ran past the screen.

### Files
New: report.html, tests/checks-v344.cjs. Changed: 01, 02, 03, 05, 12, 48, 67 and
their min/ files, app.css, sw.js, audit-package.js, README.md, CHANGELOG.md,
tests/checks-v342.cjs, tests/browser-test.mjs.

### Checked
- `node audit-package.js`: 541 checks passed, 0 failed (v343: 514). The new ones are in
  tests/checks-v344.cjs, one or more for each fault above; one of them finds any
  class written on a screen that has no style, the fault behind 6 and 7.
- `tests/browser-test.mjs` passed, with four new checks for the viewer.
- The 221 journeys of the earlier reviews were run on this version and on v343
  side by side; no difference but numbers, times and the changes above.
- Every report's page (18 kinds) is the same as v343 word for word, and six of
  them were printed to PDF in both versions: the same picture on every page.
- The viewer: 24 + 18 + 11 checks (Back, Escape, sizes, two fingers, number not
  used up when a report fails, sign-out with a document open, the app started
  again with a document open, report.html, links in notes, client and employee).
- Service worker: update from v343 to v344, offline start, a half-finished
  upload refused, Update now and Force update on a slow phone.
- Random taps in all nine roles, about 8,000 taps over 12 runs: no script error,
  no refused write, no broken text. Every tab and all 22 QHSE forms were
  measured at 360 px and 1280 px, and every tab with the Larger text size:
  nothing past the screen or its card.
- William's repository was compared with v343: every file the same.

### Known limits
- Not tried on a phone. Chrome itself may still show the bar for a moment at a
  cold start; that is not in Girêk's hands.
- A blank page already on top from v343 stays until it is closed once with Back.
- Printing from the frame was read in Chrome's source for Android and in
  WebKit's for Safari; the print window itself cannot be opened in the test
  browser.

## v343 — 2026-12-24
Areas and sites can be renamed, and five ideas for how the app opens. Built on
v342. **No new Firestore rules** (v72 stays for material requests; v71 keeps
working for everything else) and no new APK (manifest.json and icons/ unchanged
since v335). Two new modules, both loaded at start-up: `66-places.js` and
`67-home.js`.

### Why
William asked whether an area and a site have an edit button. They had none: a
name could only be added, switched off or deleted, and a site was deleted at the
first tap, its GPS position with it. He then chose all five of the interface
ideas offered to him, each checked in the v342 code first: none existed.

### New — the name of an area or a site (66, 05)
1. **Projects › Areas & Sites: ✎ beside every area and every site** (admin,
   online). Before anything is written it says how many records will change, by
   kind. The project keeps the GPS position, the radius and the status.
2. Every record of that project that carries the old name gets the new one:
   Daily Log, Assets, Maintenance (rounds and history too), Client requests,
   Incidents, Drawings, Material requests and QHSE drafts. Only the area and
   site fields are written.
3. **Documents already issued keep the name they were issued with**: saved
   reports, and QHSE records that were submitted or approved. The question says
   so.
4. The project remembers the former names. An entry written on a phone that was
   offline, a draft, an import, a backup or the Recycle Bin that still brings a
   former name is given the present one as it is saved.
5. A rename cut short is not lost: the list says how many records still carry a
   former name, with **Update them**, and so does the admin's bell.
6. A name that already exists in the same place asks whether to **join** the
   two. They cannot be separated again, and it says so.
7. Deleting an area or a site now asks first, says how many records name it and
   that its GPS position goes with it, and offers Inactive instead.

### New — how the app opens (67)
8. **What's new**: after an update the Dashboard shows what the version brought,
   each line opening its place. A person sees only what their screens hold.
   Versions missed are counted too. Later: More › What's new, or Settings ›
   This Device. It holds v339 to v343.
9. **Site photos**: every photo of a site on one screen by month and day (Work
   Log, Incidents, Drawings, QHSE), from Daily Log, Projects, a project's page,
   the "You are at" card and the client's portal. **Before and after**: a slider
   or side by side, saved or shared as one dated picture. The list shows the
   small copies; a full photo is fetched only when it is opened. Photos taken on
   a drawing have no small copy and wait for a tap. Nothing is copied or stored.
   Employees see the photos of their own entries, clients those of their own
   projects and without names, as before.
10. **Last opened**: Search with nothing typed shows the last ten records and
    drawings. Only a kind and an id are kept, so a deleted record, or one no
    longer open to the person, is not listed.
11. **Your own bottom bar**: More › Choose this bar. Four places, each a section
    or a single screen. What is not on the bar stays under More.
12. **Arrange this screen** at the foot of the Dashboard: move its cards and put
    away the ones not needed. The greeting stays, because it holds the alerts.
    Default order brings the old one back.
13. 10 to 12 and "Got it" are kept on the phone, per account: two people on one
    phone each have their own.

### Faults found on the way, corrected
- Messages ("Saved", "Refused"…) were hidden behind the Areas & Sites window and
  other windows of that kind (app.css).
- With the Areas & Sites list open on two phones, a button of the older list
  could act on the wrong line after the other changed it (05, 13).
- A saved report opened with an empty Site when that site had been removed from
  the project; its own site is now kept in the list (12).
- Search results stood on the right side of their line, away from their icon
  (app.css).

### Files
New: 66-places.js, 67-home.js, tests/checks-v343.cjs. Changed: 01, 03, 05, 06,
07, 08, 09, 12, 13, 14, 28, 48, 49, 61, app.css, index.html, sw.js,
build-min.js, audit-package.js, README.md, tests/browser-test.mjs, and min/.

### Checked
- audit-package.js, with 16 new checks in tests/checks-v343.cjs.
- In a test browser with rules v72 enforced: a rename over all eight kinds of
  record; capitals only, back to the first name, joining two sites and two
  areas; two admins at once; a form open on another phone; a phone that was
  offline; writes that fail half way; Recycle Bin, backup and CSV with former
  names. The five ideas for nine accounts, offline, in light and dark, at the
  width of a phone, with Arabic and Kurdish names, and with two people on one
  phone.
- The service worker from v342 to v343.

### Known limits
- Not tried on a real phone or with the company's own data.
- A record that names two areas which both once had a site of the same name is
  left as written: nobody can say which one was meant. It is counted and said.

## v342 — 2026-12-23
A review of the whole app, screen by screen and tool by tool, with the faults
it found corrected and the half-finished functions completed. Built on v341.
**No new Firestore rules** (v72 stays for material requests; v71 keeps working
for everything else). No new module and no new APK (manifest.json and icons/
unchanged since v335).

### Why
William asked for the whole app to be reviewed so that it is free of errors and
gaps. Every module was read, and the app was run in a test browser for nine
accounts (admin, HR, manager, support, supervisor, IT, employee, an Arabic
name, client), on two phones at once, offline, and with writes refused by the
rules. Most of what was found needs two people, a weak signal, a night shift, a
second currency or a role other than admin to show itself.

### Faults fixed — records lost or saved wrongly
1. **Two people with the same record open**: the second Save wiped what the
   first had just saved. A form now writes only what was changed in it (Daily
   Log, Overtime, Travel, Leaves, devices, incidents, maintenance, clients,
   projects, users, instructions, quotations, invoices, claims, advances,
   risks, vehicles, evaluations, QHSE, drawings on a PC and a phone) (01 and the
   module of each form).
2. **Editing an earlier Overtime moved it to today's date** (03). Records
   edited before this version may carry the wrong date; they cannot be told
   apart by the app.
3. "Saved ✓" was shown, and the form cleared, after a write the server had
   refused. Every save, approval, delete and move now looks at the answer.
4. A first start on a weak signal could write the default departments and
   statuses over the company's own (01).
5. Importing assets, projects or a CSV over existing records emptied the
   fields the file did not carry (GPS, code, contract, estimated hours, SLA,
   IP, stack) and made some devices twice (05, 13).
6. The Backup left out material requests, counters, the report log and the
   guide's pages, and older entries when a read had failed (07, 11, 20).
7. An incident with several photos passed 1 MB and was refused; photos added
   while others were still being prepared were lost or went to the wrong
   project; two quick photos kept one (03, 05, 27).
8. Drawings: the background plan was lost after Undo then Save; a drawing saved
   offline and refused later was dropped; a tag typed for one device was saved
   on the next one tapped; one tap beside a question deleted a draft (27, 28).
9. The self-assessment of an evaluation was lost on closing the panel (26).
   Saving the Reference Guide could lose pages, and text in Excel cells (20).
10. Two phones could give two entries the same number; the later one is now
    renumbered by itself (last seven days) (01).

### Faults fixed — money
1. Dinars were added to dollars as they stood: per diem and parts in the cost
   report, variations in the contract value, overdue invoices in the alerts.
2. "1,500,000" typed in a quotation, a variation or a part was saved as nothing.
3. A receipt recorded on another phone was wiped by a form opened before it, and
   a second tap recorded the payment twice (15).
4. Cash returned by an employee was deducted twice; two claims could use the
   same advance; correcting an advance closed by hand opened it again (16).
5. Approved employee claims were in no project's cost. They now are (14).
6. Printing a quotation, invoice or claim again gave it a new number (02).

### Faults fixed — reports and e-mail
1. **No e-mail left the app**: every sender stopped because the mail library,
   which loads on first use since v312, was not loaded yet (03, 09, 10).
2. The settings of Scheduled Reports were never saved, and leaves were always 0
   in the summary (10).
3. With no period chosen, reports and the Dashboard named the current month but
   counted everything. They now say "All time" (01, 02).
4. A project filter took the whole of an entry shared between projects. Reports,
   hours, parts, trips and costs now count the project's share.
5. The signature given for one client stayed on the next report. The client and
   the warranty were empty in the Handover Dossier (12).
6. An evening half of a night shift added an empty 0:00 line to the next day.
   Work done between 00:00 and 03:00 was dated the day before in several lists.
7. Word: pictures of signatures and drawings had the wrong size or were missing;
   Excel: long texts, merged cells and sheet ranges (02, 12, 44).

### Faults fixed — accounts and permissions
1. The search and the record pages showed contract values, margins and other
   clients' names to employees and to client accounts (01).
2. On a shared phone the next person met the previous one's drafts and filters.
   A deleted account stayed open until the next start.
3. The Analytics, Assets and Maintenance switches in Users › Permissions opened
   no tab. The IT role could not open This Device.
4. Change Password: the button never became active (11). A mistyped admin
   password left a half-made account (06).
5. A Location or Department with an Arabic name only was refused (06).
6. On a phone's very first visit the app reloaded by itself once its offline
   copy was ready, and took away the sign-in or entry being typed (12).

### Faults fixed — drawings and calculations (numbers on existing drawings change)
1. Voltage drop follows IEC 60364-5-52 Annex G in full (45). A rack's width in
   mm was read as its watts, and racks with two feeds were loaded wrongly (33).
2. The vertical rise of a cable was left out unless typed; heights in mm were
   read as metres; 50 m + 10 % was ordered as 56 m instead of 55 (45, 47, 58).
3. Moving a pole left its cables and boxes behind; clamp diameters, the moment
   of a wall mast (43).
4. FM-200 could print "Infinity"; gas pipe tees and elbows were miscounted (46,
   50). Panels on a sloping roof lay flat (54).
5. "Custom size" turned an object into another kind of object. One already set
   to Custom in v341 needs its size chosen once more (34).
6. Calculators kept old device counts and read "1,500" as 1.5 (52).
7. The site BOQ merged different items into one line (57). What if it fails?
   left out boards fed from each other (64).
8. DXF files with blank lines, MTEXT or Arabic layer names; mirrored and offset
   objects; the message when the DWG reader's file is missing (35, 36, 40).
9. A drawing of 1,500 devices redraws in less than half the time, and a drag
   draws only what moves (28).

### Half-finished functions, now complete
- An employee's own expense claims: the form, the sending and the notices
  existed, but no tab led there. Finance Report now shows an employee only
  their own claims.
- Variation Order as PDF and Word, for the client's signature.
- A returned claim, entry or drawing says why it was returned.
- A manager can follow material requests; the person named for the scheduled
  reports has their card; HR and Support can open the Handover Dossier.
- A warning when the same overtime, trip or leave is entered twice.
- Vehicle reminders for each kind of work, by date or by odometer.
- Cooling of a rack (fan units, open frame), an Auto phase for a one-phase
  board, "Fix to the column" for a camera or box on a carport.
- The signatures of a Reference Guide are kept with it.

### Files
Changed: 01 to 22, 24 to 29, 31, 33 to 36, 40 to 50, 52 to 55, 57 to 62, 64,
sw.js, audit-package.js, tests/browser-test.mjs, README.md, CHANGELOG.md, min/.
New: tests/checks-v342.cjs (one check for each corrected fault;
audit-package.js runs it).

### Known limits
- Not tested on a phone, or with the real data and Firebase. Checked by the
  audit, the browser test, and journeys in headless Chromium against a stand-in
  for Firestore that applies the rules of v72.
- E-mails were followed up to the sending service; their delivery was not.
- Word and Excel files were opened with LibreOffice, not Microsoft Office. No
  DWG made by AutoCAD was at hand.
- "Automatic sending" of the scheduled reports needs a program on a server. The
  switch is saved, but nothing sends until that exists; Send Summary Now works.
- An approved claim now counts in its project's cost. The same amount typed in
  Finance › Expenses as well is counted twice.
- An employee can still change the hours of an entry that was approved. Leave
  days include Friday and Saturday. Using a part does not lower its stock.

---

## v341 — 2026-12-23
Nine new ideas: an update that downloads only what changed, photos kept apart
from the entries, colours that follow the sun, a Dashboard that opens on the
site around you, a colour and logo for each project, the picture a camera
sees, a pole or rack on a site photo, what stops when something fails, and a
film of the installation. Plus the faults found by a full review. Built on
v340. **No new Firestore rules** (v72 stays for material requests; v71 keeps
working for everything else). Adds five modules (61 to 65). No new APK is
needed (manifest.json and icons/ unchanged since v335).

### Why
William asked for ideas that do not exist elsewhere in the app (looks,
additions, speed), and chose all nine. The code of v340 was read for each one
first: none of them existed. What was there and close to them: a manual
Outdoor mode, geofences used only for hours, a 3D view with a free camera, the
dates of every status change (drawingMarks, field `hist`) that no screen used.

### What changed — speed
1. **Light update** (sw.js, build-min.js, 12-exports.js). build-min.js writes a
   fingerprint (SHA-256) of every program file into sw.js. A new version moves
   the files whose fingerprint has not changed from the version on the phone
   and downloads only the others. From v340 to v341: 68 of 91 files stay, about
   1.9 MB is downloaded instead of 4.8 MB (from v339: 3.7 MB). Later versions
   with few changes will take less. A file on the server that is not this version's is refused by
   name and the running version stays (this replaces v333's size checks with an
   exact one: the message names the old file). Settings › This Device says what
   the last update took. build-min.js no longer rewrites unchanged min/ files.
2. **Photos apart from the entry** (61-plus.js, 03). A Daily Log entry keeps a
   small picture (320 px); the full one is a document of its own (`ph_…` in
   reportAssets, readable by signed-in users and written by staff since rules
   v66, so no new rules). A tap opens it full size, to enlarge, save or share. A
   photo under 60 KB stays inside the entry. Works offline: a photo taken with
   no signal is kept on the phone (IndexedDB) and sent later. Reports, the
   backup and restore, the Recycle Bin, Undo and the client pages were checked
   with both kinds. An entry saved before v341 keeps showing its photos as they
   are; Admin can move those out in Entry Manage › Photo storage (optional).

### What changed — the look
3. **Colours that follow the sun** (01, 61, index.html): Settings › This Device
   › Light or dark › Sun. Outdoor colours by day, Sand while the sun is low, Dark after
   sunset. The times are worked out on the phone for the last place the app was
   used in (Erbil until then); no service is asked.
4. **You are at…** (61, 03): when the phone is inside the circle of a site with
   a GPS position, the Dashboard opens on that site: open jobs there, its
   devices and the faulty ones, the last visit, its drawings, and "Start an
   entry here" with project, area and site filled in. The position is read only
   if location is already allowed for the app, and is never sent; the phone
   keeps it to about 1 km for the sun's times (3).
5. **A project's identity** (61, 02, 06, 27, 29): 12 colours (or one
   of its own) and a logo, in the project's form. They show on its cards, entries, drawings, the title block
   of its sheets, and at the top of the PDF and Word reports that concern that
   project alone. "Give each project a colour" sets them all in one tap.

### What changed — Drawings (62 to 65, loaded with the other drawing modules)
6. **What a camera sees** (62): the drawing's 3D model from that camera's lens,
   height, direction and tilt, with a person 1.75 m tall at any distance and
   the pixels per metre there (IEC 62676-4 names). The sun is where it is for
   the site, date and hour; a chart of the year gives the hours when it shines
   into the lens. Infrared picture after dark. Direction and tilt can be saved
   to the drawing; the picture saves as PNG.
7. **On a site photo** (63): take or choose a photo, mark one thing whose height
   is known, and the pole (with its cameras and boxes), rack or enclosure from
   the drawing stands in it at true size. Move it nearer or farther and its
   size follows. Saved as PNG; the photo never leaves the phone.
8. **What if it fails?** (64): choose a UPS, board, switch, recorder, rack,
   controller or the city power: red stops, orange is powered but cut off or
   not recorded, blue runs on a battery. Every single failure is tried in turn
   and listed worst first. Reads what the drawing already has (Fed from, Feed
   A / B, PDUs, patching, the Switch field, drawn cables). PDF for the client.
9. **Installation film** (65): the plan fills day by day from the dates each
   device was marked, with the progress bar, the project's colour and logo and
   the site photos of the day. Wide, tall or square, 6 to 60 seconds, saved or
   shared as a video (MP4 where the phone can record it, otherwise WebM).

### Faults found by the full review, and fixed
1. A backup made by Recycle Bin › Backup now was refused by Restore, and left
   out several kinds of records; Settings › Backup wrote two of them empty.
   Both buttons now write the same complete file, and Restore reads the older
   files too (07, 11).
2. Tapping a photo in an entry opened an empty tab in Chrome (03).
3. "Save & next person" cleared the form even when the save was refused, and
   kept blank material lines (03).
4. Three large photos in one entry could pass Firestore's 1 MB limit, and the
   save was refused (03, 61).
5. Removing a photo while editing changed the saved entry on the screen before
   Save, so Cancel did not bring it back (03).
6. Restoring from the Recycle Bin or from a backup with no connection stopped
   without a message (07, 11).
7. The last-resort update ("Clear and reload") also deleted the 8 MB DWG
   reader from the phone (12).
8. A department with no colour of its own had an invisible heading on the
   Dashboard and stopped the Daily Log Excel export (02, 03, 04, 06).
9. The asset report printed a Copy button beside every serial number, and gave
   Active and Faulty the wrong colours (green on Faulty) (05).
10. Texts too pale to read, most of them in the dark theme: green and gold
    buttons, role badges, Storage Cleanup, QHSE counts, Analytics, Executive,
    the drawing palette and system chips, Date & Time (app.css and others).

### Files
New: 61-plus.js, 62-dwg-eye.js, 63-dwg-onsite.js, 64-dwg-whatif.js,
65-dwg-replay.js. Changed: 01, 02, 03, 04, 05, 06, 07, 08, 10, 11, 12, 27, 28,
29, 48, app.css, firebase-init.js, index.html, sw.js, build-min.js,
audit-package.js (10zc), tests/browser-test.mjs, README.md, CHANGELOG.md, min/.

### Known limits
- Not tested on a phone or signed in with real data. Checked by node --check,
  the audit (10zc), the browser test, and headless Chromium runs with sample
  data in place of Firebase: every tab as admin, in light and dark, and as HR;
  35 drawing tools; the device panel of 204 kinds; the reports and exports; the
  real service worker from v340 and from v339 to v341, with a half upload too.
- The numbers of a "what if" are as good as the links on the drawing: a device
  whose supply is not drawn or typed is listed as not known, not as safe. How
  long a battery lasts is not worked out.
- The film uses the day a status was set in the app, and drawingMarks keeps the
  last 20 changes of a device. A job marked in one day gives a one-day film.
- On a site photo is right on roughly level ground; it does not measure slopes,
  and the marked thing must stand on the same ground as the pole.
- What a camera sees shows what is drawn: furniture, trees or cars that are not
  on the drawing are not in the picture.
- Once older photos are moved out of their entries, a phone with no connection
  shows the small picture of those it has not opened before.
- Photos of incidents, QHSE records and drawing marks are stored as before.

---

## v340 — 2026-12-20
One rack on its own in 3D, a drawing set as one PDF, material requests from
the BOQ followed to receipt, a map of every site with GPS, and the faults
found by a full review. Built on v339. Needs Firestore rules **v72 only for
material requests** (v71 keeps working for everything else). Adds two drawing
modules (59, 60). No new APK is needed (manifest.json and icons/ unchanged
since v335).

### Why
William asked to export one rack's elevation on its own, in 3D, "in a big
professional way", to check three more ideas before building them, and to
review the whole app for errors.

The three ideas were checked in the code first. None existed in any form:
- material request from the BOQ: the BOQ went only to Excel and the PDF; the
  parts catalogue (Assets › Parts) has a stock figure but no request or order;
- one PDF of a drawing set: the register and the transmittal were lists of
  the drawings, without the drawings themselves;
- a map of all sites: each site had only its own Google Maps link (from its
  geofence in Areas & Sites).
So all three were built.

### What changed — one rack in 3D (59-dwg-rack3d.js, new)
From a rack's elevation (🧊 Rack in 3D) or Drawings ⋯ › Rack in 3D. It needs
no walls and no drawing scale (the whole-model export of v301 needs both).
1. **The model is the rack's real data**: its type (floor cabinet, wall
   cabinet, 2-post or 4-post open frame, outdoor cabinet: plinth, posts,
   side panels, roof with cable entry and fans, louvres and canopy outdoors),
   its size and U count (dwEnGeo), the 19" rails with their square holes and
   the U numbers, and each unit at its U on the front or rear rails at its
   depth. Each unit's face is a picture painted by the same painter as the
   2D elevation (dwRkFace, through a new canvas painter DwCvPaint): ports in
   their groups with patched ports filled, SFP cages, drive bays, the UPS
   display, PDU outlets, cable-manager fingers, with the ears, screws and a
   label plate (rack-unit tag and model). PDU strips (0 U) appear only when
   the rack has PDU A / B set. The rack's tag is on the top of the frame.
2. **Options**: doors open, closed or hidden (glass front, perforated rear,
   solid on outdoor cabinets); side panels on or off; labels on or off; the
   rear view or the right side in the PDF. Views: iso, front, rear, side,
   iso from the rear (orthographic, so the elevations are true).
3. **Files**: PNG of any view (2400 px on the long side); GLB and OBJ (+MTL
   and the face pictures, in a ZIP) of the rack alone, in metres, with every
   face as a texture (checked with the Khronos glTF validator: 0 errors);
   and a **PDF sheet**: the front and rear elevations to scale (the largest
   ISO 5455 scale that fits: 1 : 20 on A3, 1 : 5 on A1) with dimensions and
   U numbers, the 3D views (iso, front, rear) beside them, the unit list
   (U, side, tag, device, model, ports, power, kg, depth), the rack budget
   (space, power, PDU A/B, heat, weight, depth, PoE, UPS, balance, airflow,
   checks) and the drawing's own title block; a long unit list runs onto
   continuation sheets. Paper A3 (default), A2, A1 or A4.
4. **In the drawing's PDF**: a new tick "Rack elevation and 3D views" in the
   export panel adds that sheet for every rack with equipment.
5. **Without WebGL** (some phones): the preview says so; the PDF is still made
   with the elevations, list and budget, and a note in place of each 3D view;
   GLB and OBJ still work. Without the 3D library (never online yet) the PDF
   is made the same way. No picture is larger than 4000 px a side.

### What changed — drawing set, material requests, sites map (60-dwg-tools.js, new)
6. **Drawing set PDF** (Drawings › ☰ Register › ⬇ Drawing set PDF): a cover
   (company, project, client, set number, date, purpose, issued by), a sheet
   index with each drawing's number, title, revision, status, sheet count and
   the set pages where it starts and ends, then every ticked drawing's own
   sheets, as its own export gives them. "Set page n / N" under each frame.
   Background plans can be left out for a lighter file.
7. **Material requests** (Drawings ⋯ › 📦 Request materials from the BOQ;
   Drawings › 📦 Material requests): tick BOQ lines, change quantities, choose
   store or purchase, needed-by date, priority and notes. Numbered
   MR-2026-0001 (reportCounters). Requested → approved (approved quantities
   per line) → ordered (PO, supplier, expected date; purchase only) → partly
   received → received; or rejected (with the reason) / cancelled. Approvers
   are the admin, owners and managers; the requester can cancel before
   approval and record what arrived. Everyone concerned gets an in-app notice
   (and a push, where v339 push is set up) that opens the request. A4 PDF of
   the request with signature boxes. Collection `materialRequests`, rules v72.
8. **Sites map** (Projects › 🗺 Sites map; Areas & Sites › 🗺 Map): every site
   with a GPS position, coloured by project, with its geofence circle, a
   list, a filter by project, pan, pinch and wheel zoom, and a KML file for
   Google Earth / My Maps. The grid, the sites and the scale bar are drawn on
   the phone, so it works offline; online, OpenStreetMap's free map (no key,
   no cost, with its credit line) can be shown under them. Tiles are not
   stored by the app.

### Faults found by the full review, and fixed
1. GLB / OBJ of a drawing with more than one kind of PV module (or portrait
   and landscape modules) gave every module the first module's cell picture:
   the pictures shared one name (54 `_dwpModTex`).
2. A wall-mount cabinet stood on the floor in the 3D view; it now hangs on the
   wall, its middle at 1.6 m or at the height typed (34).
3. Open frames (2-post and 4-post) were drawn in the 3D view as closed
   cabinets with glass doors and side panels; they are now posts (34).
The review also ran a cross-file lint of every module (undefined names,
duplicate keys, unreachable code, self-comparisons and the like): the 19
notes it gave are all intended (guarded optional functions, NaN checks,
loops whose condition changes through a Date object).

### Files
New: 59-dwg-rack3d.js, 60-dwg-tools.js, firestore-rules-v72.rules. Changed:
01 (APP_PARTS, matReqs), 05 (Map button), 06 (Sites map button), 09 (notice
opens a request), 12 (APP_BUILD, swCode), 27 (Material requests button), 34
(wall cabinets, open frames), 54 (picture names), app.css, sw.js (cache, the
two new files), build-min.js, audit-package.js (10zb, and the "last file"
checks now accept 59/60), tests/browser-test.mjs, README.md, CHANGELOG.md,
min/.

### Known limits
- Not tested on a phone or signed in. Checked by node --check, the audit
  (10zb with hand-worked numbers), the browser test, and a headless Chromium
  run that built every rack file (PNG of five views and four rack types, GLB,
  OBJ, PDF at A3 and A1, the rack sheet inside a drawing's PDF), the drawing
  set, the material request screens and PDF, and the sites map, all looked at
  as pictures. Saving a material request needs rules v72 and was not run
  against Firebase.
- The 3D pictures were drawn with SwiftShader (software WebGL); a phone's GPU
  should give the same picture. Phones whose browser has no WebGL get the
  PDF without the 3D views (as said on the sheet).
- Rules cannot look inside the lines of a request: a requester recording
  receipt saves the whole lines list, so the app (not the rules) keeps them
  to the received figures.
- The rack in the whole-building 3D view keeps its simple model (one block
  per unit): drawing every face as a picture for every rack of a data centre
  would use too much memory on a phone.
- The map's OpenStreetMap layer needs a connection and follows OSM's usage
  policy (light use, credit shown); it is not kept for offline use.

---

## v339 — 2026-12-20
Drawing checks, push notifications, EJAF accent and status colours, larger
touch targets, a browser check on GitHub, and the faults found by a full
review. Built on v338. Needs Firestore rules **v71 only for push** (v70 keeps
working for everything else). Adds one drawing module (58), the Firebase
messaging engine in sdk/, a GitHub Actions workflow and a browser test. No new
APK is needed (manifest.json and icons/ unchanged since v335).

### Why
William asked for every idea of the 2026-12-20 list in one version: DORI check
for cameras, cable routes with automatic lengths, an automatic legend and
device schedule per sheet, a revision table and revision clouds, push
notifications, an automatic browser check on every upload, EJAF brand and
accent colours, one status colour set, a fixed colour-blind safe colour per
system, and larger buttons with an easier bottom menu; then a full review of
the whole app for errors.

Four of the Drawings ideas already existed (coverage bands by IEC 62676-4
since v292, cable lengths with slack and a cable schedule since v292/v313, a
legend of only what is drawn with counts since v292, the revision table in
the title block and revision clouds since v292/v323). v339 extends them
rather than duplicating them.

### What changed — Drawings (58-dwg-design.js, new; 27, 28, 29)
1. **DORI check at the target.** A camera's panel has Lens focal length,
   Sensor (typical widths), Target distance and Required level. The lens and
   sensor fill the horizontal field of view (HFOV = 2·atan(w / 2f)); the
   check gives the pixel density at the target (pixels ÷ scene width there,
   at the drawing's target height and the camera's mount height, roof
   included), the level reached and pass / fail against the requirement,
   also beyond the camera's maximum distance. The target is drawn on the plan
   as a cross with its px/m and result, a "Camera DORI check" PDF sheet lists
   every camera with a target, and Excel has a "DORI check" sheet. Works with
   the 2014 DORI levels and the 2025 operational requirements.
2. **Cable lengths: end allowance and rise.** Drawing settings › Cable
   lengths: an allowance at each connected end (termination, service loop)
   and, when ticked, the vertical rise from the cable route height to each
   device (cameras at their mount height, readers 1.2 m, panels 1.5 m, racks
   2 m, data points 0.3 m, ceiling devices at the route). Both go into "to
   order", the BOQ, the legend lengths and the schedules (Excel cable sheet
   has an Ends column). A vertical length typed on a cable, or a length
   typed by hand, still wins. Off / zero by default: old drawings count as
   before.
3. **Revisions and their clouds.** Issuing a revision writes its letter on
   every revision cloud that has none yet (the dialog says how many). The
   export can print only the clouds of the latest revision.
4. **Black & white sheets** (PDF, SVG, PNG, JPG): colours become greys of the
   same lightness, lines and text dark enough to print, coverage bands an
   ordered grey ramp (lighter far, darker near) matched in the legend.
5. **System colours, colour-blind safe.** The eight main systems now use
   CCTV #0055AA, Access #2E8B57, Intrusion #AA3377, Fire alarm #D62728,
   Public address #B07A00, Network #3399BB, Data centre #1A1A1A, Poles
   #7F7F7F. Simulated protan / deutan / tritan distance between every pair is
   ≥ 10 ΔE (was 9.2), every colour ≥ 3:1 on white. DXF layer colours (ACI)
   are unchanged; symbols keep their letters for black and white.

### What changed — App
6. **Push notifications** (09-tasks-requests.js, sw.js, 07-instructions.js,
   01-core.js, sdk/firebase-messaging.js, rules v71, girek-push-kit).
   Settings › This Device › "Notifications when the app is closed": each
   phone asks for a push token with the company's web push key (the admin
   pastes it once; saved in settings/push) and keeps it in
   pushTokens/{uid} (rules v71: each person only their own). A Cloud
   Function (girek-push-kit.zip, deployed once, Blaze plan) sends every new
   in-app notification to that person's phones; sw.js shows it and a tap
   opens the app on that notice (also from the device notifications of
   v148). Signing out forgets the phone's token. New notices: a Daily Log
   entry approved or returned (one notice per person in bulk) and an
   expense claim approved, returned or settled. The token is refreshed
   quietly at start.
7. **Browser check on GitHub** (.github/workflows/girek-check.yml,
   tests/browser-test.mjs): on every push GitHub runs this audit, then opens
   the app in Chromium at phone size: sign-in screen, startup modules, build
   = sw.js cache, every on-demand part (Drawings, Clients, Risks, Vehicles,
   Export, QHSE) loads, service worker installs, offline-check.html opens,
   light and dark with every accent, and no JavaScript error. Run here
   before delivery: all checks passed.
8. **Accent colour, status colours, touch targets** — see the part below.

### What changed — UI colours and touch targets
(EJAF accent per device in Settings › This Device › Appearance, derived to
stay readable on navy, cards, dark and Outdoor; one set of status colours,
`--st-*` and `statusColor()`/`statusChip()`, on every screen that colours a
workflow status; 44 px touch targets on touch screens and a 56 px bottom bar
whose More sheet sits within one thumb's reach, with everything above the bar
measured from its real height `--bnav-h`.)

Status colour kinds: open #1565C0, progress #C43E00, pending #8A5A00,
approved #00695C, done #2E7D32, overdue #C62828, rejected #AD1457, cancelled
#616161, draft #546E7A (each with a fill and a dark-mode pair, 4.5:1). Some
statuses therefore change colour: a request "New" is blue (was red), a task
"Done" green (was blue), "Confirmed" blue (was green), an advance or risk
"Open" blue (was orange), a QHSE "Submitted" amber (was blue), "Approved"
teal everywhere. The words beside each colour are unchanged.

### Faults found by the full review, and fixed
1. Daily Log Save hung with no signal when the entry named a device (the
   device update waited for the server): the form stayed open, Save stayed
   locked, and a reopen could save the entry twice (03 `_dailyDeviceSync`).
2. Sign Out did nothing with no signal (it waited for the session release
   to reach the server) (01 `releaseSession`, `doSignOut`).
3. Offline, tapping a notification did not open its screen, and "Mark all
   read" stopped after one (09).
4. An employee editing an entry saved before approvals existed had the save
   refused by rules v70 while the app said "Saved ✓" and cleared the form;
   a refused Daily Log save now keeps the form (03).
5. Renaming a project cut it off from all its records (they are filed by
   name); a rename is now refused while records use the old name (06).
6. The service worker answered every page with the app, so offline-check.html
   could not be opened (sw.js).
7. "Reset active session" showed a literal \n\n (06).
8. The on-screen scale bar read "0 · 500 · 1 m" for a 1 m bar (28).
9. Phone held sideways with a panel open: Zoom in / out / Fit could not be
   reached (app.css).
10. Edits made while a drawing was saving were marked saved and could be
    lost on Close (28 `dwSave`).
11. An unsaved drawing copy was deleted without a word when someone else had
    saved the drawing since; it is now offered (28 `dwOpen`).
Also: CSV import counted refused rows as created (13); an employee rename's
failure warning was covered by the success message (06, 09); Check for
updates did not redraw This Device (12); a latent precedence slip in the
environment port count (56).

### Files
New: 58-dwg-design.js, sdk/firebase-messaging.js (Firebase 10.13.1, imports
./firebase-app.js), firestore-rules-v71.rules, .github/workflows/girek-check.yml,
tests/browser-test.mjs. Changed: 01, 03, 05, 06, 07, 08, 09, 12, 13, 14, 15,
16, 17, 19, 22, 23, 24, 26, 27, 28, 29, 48, 49, 56, app.css, theme.css,
sw.js, build-min.js, audit-package.js (10z, 10za), README.md, CHANGELOG.md,
min/. Push server: girek-push-kit.zip (functions/index.js, firebase.json,
rules v71, Arabic guide), delivered beside the package.

### Known limits
- Not tested on a phone or signed in. Checked by node --check, the audit
  (10z, 10za with hand-worked numbers), a headless Chromium run of the app
  (tests/browser-test.mjs, all passed) and PDF exports of a test drawing in
  Chromium (colour and black & white) looked at as pictures.
- Push needs three things only William can do: publish rules v71, paste the
  web push key, deploy the function (Blaze plan). Until then the card says
  so and nothing else changes. Not tested end to end (no Firebase project
  access here). On iPhone, push works only for the app added to the Home
  Screen (iOS 16.4+).
- Rise heights per device kind are typical values; a camera's own mount
  height is used. Sensor widths are typical; a datasheet's HFOV wins.
- A project rename is refused while records use the name; renaming with all
  its records is a larger change left for a later version.

---

## v338 — 2026-12-18
A faster start. Built on v337: needs Firestore rules v70 (from v315); v338
changes no rules, adds no library, adds no saved field and changes nothing in
saved data or drawings. No new APK is needed (manifest and icons unchanged).

### Why
Since Girêk became an APK, William saw it slow to load and start; in Airplane
mode it opened noticeably faster. The launch was waiting on the network, not
on the phone: the profile read (up to 12 s), the one-device check and the
admin's device record (up to 8 s, waiting for the server to confirm a write)
and every one of ~40 collections (up to 6 s) before the Dashboard opened.

### What changed
1. **Fast start from the saved profile** (01-core.js `watchAuth`,
   `_bgVerifyAccount`). A phone that signed in before keeps a snapshot of the
   profile (since v158, for offline launch). The app now opens on it at once,
   on the data already on the phone, and the checks run in the background:
   the profile is read again from the server, an account past its last
   working day is signed out at once (`endAccess`, as before), a removed
   account closes with "Account Not Configured", and a one-device account held
   by another phone is signed out at once with the same "Active on Another
   Device" screen. If the check cannot reach the server it keeps the app open
   and tries again (4 times, 5 s apart); the live user-document watch still
   signs a phone out when another one takes over. A changed role or
   permission redraws the screens. A first sign-in on a phone (no snapshot)
   works as before. Security is unchanged: the snapshot decides only what the
   screen shows; every read and write still goes through the rules with a
   real token.
2. **The admin no longer waits for the device record** (`claimSession`). The
   write is queued and syncs by itself; it never blocked, but the launch
   waited up to 8 s for the server to confirm it.
3. **The Dashboard opens when its collections are in** (`subscribeData`,
   `BOOT_CORE_COLS`, `BOOT_QUIET_MS`). Users, projects, settings, work logs,
   tasks, requests, clients and the permission lists; once those have arrived
   (normally from the phone's own copy within a fraction of a second) and the
   burst has been quiet for 350 ms, the app opens. The other collections
   stream in and the screens update, as late collections always did. If a
   core collection never answers, the old 6 s deadline still opens the app.
4. **Clients, Risks and Vehicles load on first use** (APP_PARTS `clients`,
   `risks`, `vehicles`; `_partRenderStub`). They are the only start-up
   sections no other screen draws from. Their screens show "Opening …" for
   the moment it takes, and all three are loaded quietly 2.5 s after the app
   is up, so they are normally ready before anyone taps. The service worker
   still precaches them, so they work offline. 08-clients.js, 17-risks.js and
   19-vehicles.js mark themselves in (`_clReady`, `_rkReady`, `_vhReady`).
5. Audit section 10y: static checks, plus a simulation of the sign-in paths
   (saved profile opens before the server answers; another device, a last
   day passed (saved or on the server), a removed account and a failed check;
   an admin first sign-in with a server that never confirms), the data gate
   (all in, core in with one missing, a core one missing) and the section
   stand-in.

### Files
01-core.js, 08-clients.js, 17-risks.js, 19-vehicles.js, 12-exports.js
(APP_BUILD, swCode CACHE), sw.js (CACHE), index.html (three script tags
removed), audit-package.js (10y), CHANGELOG.md, README.md, min/.

### Known limits
- Not tested on a phone or in a browser (no browser here); checked by the
  audit's simulations and node --check only.
- Finance, Invoicing, Reports and the other big start-up modules still load at
  start: the Dashboard and the core use their functions directly, so loading
  them later would break the first screen. The gain in v338 comes from not
  waiting on the network; the code is ~2 MB minified as before, less ~97 KB.
- After a fast start, for the few seconds until the background check answers,
  a phone shows the role and permissions saved at its last sign-in.

---

## v337 — 2026-12-18
Menus that fit the phone, and an update notice that reaches the Android app.
Built on v336: needs Firestore rules v70 (from v315); v337 changes no rules,
adds no library, adds no saved field and changes nothing in a saved drawing.

### Why
William's phone (realme 12, the Girêk APK) showed the Drawings ⋯ menu wider
than its own box, with a cut button at the top and the rest running off the
bottom. He also saw no "Update now" bar or notice in the APK when a new
version was published.

### What changed
1. **Choice lists fit the screen** (01-core.js `uiChoose`, app.css). The cause:
   the dialog was centred with no height limit, so a list of 20+ choices was
   pushed off the top and bottom of the screen; Export, 3D view, Close the
   drawing and Cancel could not be reached. Now every dialog stays inside the
   visible screen (dvh). A list of five or more is a bottom sheet on a phone
   (a card up to 440 px on a wide screen): fixed title, choices that scroll,
   fixed Cancel, safe area at the bottom, handle bar on top.
2. **One look for every choice**: the leading symbol sits in an icon box of
   fixed width, in one plain style (colour emoji such as 🏗 📐 🏷 🧮 🚪 🗑 🖼
   are shown as plain symbols), the words after " — " go to a smaller second
   line, and a trailing "(n)" becomes a count on the right. This applies to all
   45 choice lists (Drawings menu, rack menus, CAD tools, 3D export, board…).
   The labels in the code are unchanged.
3. **Other panels measure against the visible screen** where the browser can
   (dvh): drawing sheets, profile, evaluations, search, Excel import, and the
   More menu of the bottom bar, which now scrolls when it is taller than the
   screen. The Reporting Period dialog scrolls instead of being cut on a short
   screen.
4. **Update notice in the Android app** (12-exports.js, sw.js, 07-instructions.js).
   Two ways it was missed: the new worker refuses to install while the server
   still sends the previous program files (v333 rule; this is what happens when
   min/ is uploaded late or not at all), and an app that was fully closed takes
   the new worker silently at the next start. Now:
   - every look (start, return to the app, focus, reconnect, every 15 minutes)
     also reads sw.js on the server, never from a cache; when the server holds
     a newer build and no worker has it ready, the bar "New version available
     vNNN · Update now" shows anyway. Its Update now downloads and waits up to
     45 s, then falls back to a clean reload;
   - after any change of build the app says "Updated to vNNN";
   - if an update just tried still runs an older build than the server's
     sw.js, the app says the program files on the server are older: upload all
     files again, the min/ folder too;
   - Settings → This Device has **Check for updates**, which reads the version
     on the server and says plainly whether it is newer, the same or older;
   - sw.js never answers a request for sw.js from its cache.
   The v333 behaviour in Chrome is kept (the audit's v333 simulation still
   passes).
5. **12-exports.js** build `v337`; **sw.js** cache `ejaftech-v337`.
6. **audit-package.js**: new section 10x (choice list layout and label
   parsing; the server check simulated: newer server, same build, offline,
   still downloading, "Updated to").

### Review of the whole app
- ESLint (undefined names across all 57 modules with the app's globals, plus
  correctness rules): no real fault found; the hits were guarded optional
  functions and intentional patterns.
- No clash of top-level names between the 57 modules.
- Every fixed overlay was checked for a height limit or scrolling on a short
  screen; only the Reporting Period dialog needed it (item 3).

### Files touched
01-core.js, 07-instructions.js, 12-exports.js, sw.js, app.css,
audit-package.js, CHANGELOG.md, README.md, min/ (rebuilt with build-min.js).
manifest.json and icons/ are unchanged from v335, so the APK needs no rebuild.

### Known limits
- Not tested in a browser or on a phone (no browser in the build
  environment); checked with the audit, scripted runs of the dialog and of the
  update code against fake service workers.
- The server check reads sw.js; a server that blocks sw.js with a query
  string falls back to the v333 behaviour.

---

## v336 — 2026-12-18
Rack planning and checks in Drawings: front and rear rails, PoE counted in the
power budget, UPS load and rough backup time, balance, airflow, PDU outlets, a
cable and equipment labels sheet to print, rack lines in Excel, and a
catalogue of typical units. Built on v335: needs Firestore rules v70 (from
v315); v336 changes no rules, adds no library and changes nothing in a saved
drawing until a new field is used.

### Why
William asked whether RackArchitect MCP (an open-source "rack as code"
planner, MIT licence, © 2026 AlexB & RackArchitect MCP Contributors) could
help with racks in Girêk, and chose to bring its ideas into the app. No code
was copied; the checks were written for Girêk's own rack data.

### What changed (41-dwg-racks-elv.js unless named)
1. **Front and rear rails.** A unit can be mounted on the rear rails
   ("Mounted on" under More). Front and rear units share a U only when their
   depths fit the rack (rack depth less 100 mm); otherwise both are marked as
   a clash. Typical depths are used for a unit with no depth typed.
2. **Rack elevation** (29-dwg-export.js) shows FRONT and REAR side by side
   when the rack has rear units, the other side's units dashed. A rack with no
   rear units draws exactly as before. The enclosure views (42) add a REAR
   VIEW, and the 3D model (34) puts rear units at the back.
3. **Budget checks** (rack budget sheet, the rack's summary and Excel):
   - PoE: a switch's power is at least the PoE its cameras draw ÷ 0.88, so a
     typed 60 W on a switch feeding 370 W of PoE no longer hides the load.
   - UPS: load against its rating (W, or VA × 0.9), warning above 80 %, and a
     rough backup time from the battery Wh (new fields Rating VA, Rating W,
     Battery Wh).
   - Balance: centre of weight as % of height (warns when a free-standing rack
     is top-heavy) and heavy units (≥ 25 kg, UPS ≥ 15 kg) above the lower third.
   - Airflow per unit (front→rear, rear→front, side→side, passive): warns when
     front→rear and rear→front units share a rack, and on passive units next to
     each other (hot spot).
   - PDU outlets against the power cords that need them; a note above 5 kW.
4. **Labels to print**: a new sheet "Cable and equipment labels" (4 columns,
   cut lines): the rack, each unit, both ends of each cable and patch cord.
   Also an Excel sheet "Labels to print".
5. **Excel**: "Rack budget" gets Rear units, UPS load/rating/%, backup, centre
   of weight, airflow, power cords, PDU outlets and notes; "Rack contents" gets
   Side, Airflow, Weight and Depth after the old columns.
6. **Catalogue**: "+ From the catalogue (typical figures)" adds one of 25
   typical units (patch panels, switches, NVR/servers, UPS/PDU, accessories)
   with typical U, watts, weight, depth and ports, placed in the first free
   U that fits (heavy units from the bottom). These are typical figures, not a
   maker's data sheet: check against the real model.
7. **Copy the rack as text**: a plain text list of the rack and its checks.
8. **Fix**: two units that overlap were counted twice in the "used" units of
   the rack picture and Excel; now counted once (28-dwg-editor.js,
   29-dwg-export.js).
9. **12-exports.js** build `v336`; **sw.js** cache `ejaftech-v336`.
10. **audit-package.js**: new section 10w runs the rack checks on an old-style
    drawing and a new one; five new flagship markers.

New optional fields on a rack unit (absent in older drawings, which open and
draw unchanged): `sd` ("r" = rear rails), `af` (airflow), `va`, `wcap`, `bwh`
(UPS), `cat` (catalogue item).

### Files touched
41-dwg-racks-elv.js, 28-dwg-editor.js, 29-dwg-export.js, 34-dwg-models.js,
42-dwg-enclosures.js, 52-dwg-calc.js, 12-exports.js, sw.js, audit-package.js,
CHANGELOG.md, README.md, min/ (rebuilt with build-min.js). manifest.json and
icons/ are unchanged from v335.

### Known limits
- Not tested in a browser or on a phone; checked with the audit and with
  scripted runs of the drawing code (old and new drawings, SVG, PDF, DXF and
  Excel output).
- Backup time is rough (battery Wh × 0.92 × 0.8 × 0.8 ÷ load); real runtime
  depends on the UPS model, battery age and temperature.
- Catalogue and default depths are typical figures.

---

## v335 — 2026-12-17
Getting Girêk ready to become an Android app (APK). The app icons are now real
picture files, and the manifest carries what an Android build reads. Built on
v334: needs Firestore rules v70 (from v315); v335 changes no rules, adds no
library, adds no saved field and changes no screen.

### Why
William wants Girêk installed on Android phones as an app (APK). An Android app
made from a web app (a Trusted Web Activity, built with PWABuilder or
Bubblewrap) reads the manifest from the live site, and those tools cannot use
icons written into the manifest as data URIs.

### What changed
1. **Icon files** in the new `icons/` folder: `girek-192.png`, `girek-512.png`
   (the same EJAF Technology icon as before), `girek-maskable-192.png` and
   `girek-maskable-512.png` (the same icon shrunk to 80 % on the same blue, so
   Android's round or squircle mask never cuts the letters), and
   `girek-180.png` for the iPhone home screen.
2. **manifest.json**: icons point at those files; adds `id` (`./index.html`,
   the same identity the installed app already had, so phones that installed
   it keep it as the same app), `lang`, `categories` and
   `prefer_related_applications: false`. start_url, scope, display and colours
   are unchanged.
3. **index.html**: the home-screen icon and page icon point at the files
   (the page is about 9 KB lighter).
4. **sw.js**: precaches the five icon files; cache `ejaftech-v335`.
5. **12-exports.js**: build `v335`.
6. **audit-package.js**: new section 10v checks the icons are files, present,
   512 px any + maskable, precached, and that id/start_url/scope/display stay.

### Files touched
manifest.json, index.html, sw.js, 12-exports.js, audit-package.js, CHANGELOG.md,
README.md, icons/ (new), min/ (banners re-stamped to v335; in min/12-exports.js
only the three "v334" build strings became "v335" — no module code changed, so
min/ was re-stamped by script instead of re-running terser).

### Android app (outside this package)
- The app is served from GitHub Pages at `ejaftech-siwar.github.io/ejaftech-ops/`.
  Android checks the app/site link at the DOMAIN ROOT:
  `https://ejaftech-siwar.github.io/.well-known/assetlinks.json`. That needs a
  second public repository named `ejaftech-siwar.github.io` holding
  `.well-known/assetlinks.json` and an empty `.nojekyll` file. Without it the
  app still works, but shows a browser address bar at the top.
- The APK only opens the live site, so later Girêk versions reach it with the
  normal "Update now"; a new APK is needed only to change its name, icon or
  package settings.

### Known limits
- Not phone-tested. The Android app itself has not been built here (Android
  build tools are not available on this computer); PWABuilder builds it.
- No manifest screenshots yet (PWABuilder may suggest them; they are optional
  for an APK).

---

## v334 — 2026-12-17
Each project on a Daily Log entry now has its own block: its hours, its
Area(s) and Site(s), its project code (or several codes with hours) and its
Resolution tab(s), all saved with one Save. Built on v333: needs Firestore
rules v70 (from v315); v334 changes no rules, adds no library and adds no
saved field.

### Why
William logs days that cover two projects of different departments, each with
its own areas, sites and project codes, and asked for each project to be kept
apart with its own details ("اعزل كل مشروع بتفاصيله").

### Before (v333)
- Hours and the Resolution were per project, but Area and Site were ONE shared
  list for the whole entry ("Sulaymaniyah, Area1"). An area name used by both
  projects was saved under both.
- With two projects the Project Code field disappeared: the code had to be
  added afterwards by opening each saved part.

### What changed (03-dashboard-logs.js, 01-core.js, app.css)
1. **A block per project.** As soon as a second project is chosen, the shared
   Area/Site fields and the one-project code field give way to one block per
   project, numbered, with the project's name, its hours and its department.
2. **Places from that project only.** Each block offers only that project's
   active areas, and sites only from the areas chosen in that block. Dropping
   an area drops its sites. A name that two projects share is chosen per block
   and saved only where it was chosen.
3. **Codes per project.** Each block has its own Project Code. A project can be
   split between several codes with hours, as one project can since v321: the
   last untyped code fills itself, and the split must add up to that
   project's own hours.
4. **Resolution tabs follow the blocks.** One tab per project, or one per code
   of a project that is split between codes ("Project › 🔖 Code"), each with
   its own time slice, text, status, category, photos and parts. Splitting a
   project moves what was already typed to its first code's tab; joining the
   codes back moves it back.
5. **One Save, ordinary records.** Save cuts the entry as before; each piece
   carries only its own project's area(s), site(s), code and department, so
   reports, dashboards, the Board, exports and HR costing count each piece in
   its own place without any change. A night shift is still cut at midnight
   per piece, and each code's last piece keeps that code's photos, parts and
   final status. "Save & next person" does the same and keeps the blocks for
   the next person.
6. **Checks open the right block.** A required project code, a code split that
   does not add up, and (for people who must give the place) a missing Area or
   Site now name the project and scroll to its block.
7. **Moving between one and several projects.** Adding a second project moves
   the first project's area, site and code(s) into its block; the new project
   starts empty. Going back to one project puts its block back into the
   ordinary fields, codes and code tabs included.
8. **Old drafts.** A draft written by v333 with two projects and a shared
   place list opens with each project keeping the places that are its own.
9. The device picker uses the first project in the blocks that has a site.
   A device is saved only on the piece of the project it belongs to.

### Files
03-dashboard-logs.js, 01-core.js (`_withoutId` strips the form state),
app.css (block styles, light and dark), 12-exports.js and sw.js (version),
audit-package.js (section 10u), CHANGELOG.md, min/ rebuilt.

### Checked
- `node audit-package.js`: all checks pass, including 10u, which builds a
  two-project entry with a shared area name and a code split and checks every
  saved piece.
- 69 scripted cases in Node against the real code: one project unchanged
  (with and without a code split), one to two projects and back, per-block
  places and codes, no leak of a shared name, code split per project, tab
  moves, required code/area/site per block, an old v333 draft, a night shift
  with two projects and codes, Save & next person, Same as last.
- Whole-app button and handler scan over every role.

### Known limits
- Location stays one list for the whole entry.
- Editing a saved piece opens that one piece (one project), as before.
- Scanning a device on a two-project entry switches the entry to the device's
  project, as before.
- Not tested on a phone or in a browser.

## v333 — 2026-12-16
The "New version available · Update now" bar now shows every time a new
version is out, also when the app stays open or comes back from the
background. Built on v332: needs Firestore rules v70 (from v315); v333 changes
no rules, adds no library and changes no saved fields.

### Why
William reported that the Update now button sometimes does not appear when a
new version exists, and asked for the whole package to be checked.

### What caused it (12-exports.js, sw.js, app.css)
1. **A worker already on its way was never followed.** When the app opens, the
   phone checks sw.js by itself, often before the page has finished
   registering. The new version was then already "installing", its
   `updatefound` had fired before the page listened, and its move to
   "installed" was never seen: no bar until the app was closed and opened
   again.
2. **Too few checks.** The page asked the server only at start-up and when the
   app came back to the front. An app left open never looked again, and a
   waiting version was re-read only at start-up.
3. **"Later" (✕) hid that version for ever.** The note had no time limit, so
   one tap, even by mistake, meant no bar for that version on that phone.
4. **The bar sat under the Drawings editor.** Its layer (140) was below the
   editor (195), the 3D view (196) and drawing dialogs (197).
5. **Old files could be installed under the new version's name.** The new
   worker asked for its files with `cache:'reload'`, which skips only the
   phone's own cache; the hosting's edge cache could still hand out the
   previous upload for some minutes after it was replaced.

### What changed
1. **Every worker is followed** (`follow()`): one found installing at start-up
   as well as every later `updatefound`.
2. **More looks, one request each** (`checkNow()`): at start-up, on return to
   the app, on focus, when the connection returns, when a page comes back from
   the back-forward cache, and every 15 minutes while on screen. Looks that
   arrive together cost one server request (30-second throttle). Every look
   also re-reads a version that is already waiting, so a missed event cannot
   hide the bar for good. A failed check while offline is silent.
3. **"Later" lasts 2 hours** for that version only, then the bar comes back;
   a newer version is never hidden. The old for-ever note is ignored, so
   phones that were stuck see the bar again. A toast says where to update by
   hand (Settings → This Device → Update now).
4. **The bar is above Drawings** (z-index 198, under toasts at 200), and in the
   editor it sits above the tool bar. The bar names the version it brings.
5. **Fresh files only.** The worker asks for its own files with `?b=<build>`
   (stored under their plain names), then checks that `min/12-exports.js`
   carries its own build. If the server still sends the previous one, it tries
   once more and otherwise gives up this install, so no mix of two versions is
   kept; the next look tries again.
6. **No reload nobody asked for.** Only a tap on Update now (or the very first
   install) reloads the page. When another window moved to a newer version, or
   the page is older than its worker, the bar offers "Update now" as a clean
   reload (online: the app's own cache is cleared first). An older worker never
   offers a "new" version.
7. **This Device** shows "A new version is ready (vNNN)" above its Update now
   button while one waits.
8. Version check waits 2.5 s instead of 0.9 s for a worker to answer (a
   waiting worker may first have to be woken on a slow phone).

### Checks
- `audit-package.js` section 10t: the cases above re-run against fake
  service-worker objects in a child process, and the worker install against a
  server that still sends the previous build.
- A wider simulation (25 cases, page side; 7 cases, worker install) run while
  building. The same page-side cases run against v332 fail on causes 1 and 2.

### Known limits
- Not tested on a phone or in a real browser. The phone that runs v332 or
  older still has the old update code: to get v333 the first time, open
  Settings → This Device → Update now (or close the app fully and open it
  again). From v333 on, the bar does the rest.
- A server that keeps sending the previous sw.js itself (edge cache) still
  delays the bar until it sends the new one; the 15-minute look then finds it.

## v332 — 2026-12-16
Daily Log: an entry whose hours are split between project codes has its own
resolution for each code, filled in tabs and saved with one press of Save.
Built on v331: needs Firestore rules v70 (from v315); v332 changes no rules,
adds no library and changes no saved fields. Entries saved before v332 keep
the description they have.

### Why
William asked how the Resolution is shared when one project's hours are split
between two codes (for example Asiacell SLA and Preventive Maintenance), and
asked for a separate description for each code, all filled and saved together
with one Save, not one save per code.

### What changed (03-dashboard-logs.js, 01-core.js)
1. **A Resolution tab per code.** With one project and two or more codes, the
   Resolution card shows a tab for each code with its time slice
   (08:00–12:00 · 4:00), the same tabs an entry on several projects already
   had. Each tab holds that code's Work Type, Task Status, Category,
   Subcategory, description, photos and spare parts. The times on the tabs
   follow the hours typed against each code without a repaint.
   (`resUnits`, `resSyncProjects` now covers codes; `_resSlices`,
   `_resTabSub`, `resTabsRefreshTimes`.)
2. **One Save stores every code.** Save (and Save & next person) cuts the
   entry into one record per code, each with exactly its own resolution. A
   code whose tab was never filled saves an empty resolution, never a copy of
   another code's.
3. **Photos, parts and the final status go with their own code.** Each code's
   last part carries its photos, parts and status. Only a code that runs past
   midnight is cut into two days, and its evening part gets In Progress if the
   code was Closed (as before for night shifts). The "final log of this
   maintenance round" mark stays on the Preventive Maintenance code only.
4. **Checks per code.** The minimum 10 characters, required photo and required
   classification are checked for every code, on Save and on Save & next
   person. The first code that is missing something opens its tab and the
   message names the code.
5. **Adding and removing codes.** What was typed before the second code was
   added goes to the first code's tab. Removing a code keeps the remaining
   code's own answers. Choosing a second project (codes then go away) moves
   the answers on screen to the first project's tab.
6. **Drafts.** The tabs are kept in the unsaved-entry draft. When photos make
   the draft too large, photos are now dropped from every tab, not only the
   open one, so the text is still kept.
7. **E-mail.** The combined Daily Log e-mail lists every code with its own
   description instead of only the first code's.
8. The help under Project Code now says each code has its own resolution
   tab and one Save stores them all.

### Review
- Sandbox tests (24): tabs per code with times, first code keeps typed text,
  empty tab saves empty, remove / re-add code, codes to projects and back,
  night shift with two codes, Save refuses a code with no description for an
  employee and opens that tab, Save & next person saves both codes with one
  press and keeps the tabs for the next person, draft without photos.
- Audit: new section 10s.

### Known limits
- Not tested on a phone or in a real browser.
- When the entry is linked to a request or a task, the request follows the
  status of the code worked last in the day, as before.
- Editing a saved part opens that one part (one code), as before.

### Files
03-dashboard-logs.js, 01-core.js, 12-exports.js, sw.js, audit-package.js,
CHANGELOG.md, min/ (rebuilt). Manuals AR/EN v332: page 10 (several project
codes) explains the tab per code and the one Save.

---

## v331 — 2026-12-15
The Daily Log save bar sits in its place, and Drawings show the printed paper
sheet with standard ISO scales and a graded scale bar.
Built on v330: needs Firestore rules v70 (from v315); v331 changes no rules,
adds no library and changes no saved data. Existing drawings keep their scale.

### Why
William's phone showed the Daily Log bar (Add Entry · Save & next person)
lifted over "Add photos" with an empty strip under it, pinned and unpinned.
He also asked what standard the drawing rectangle follows and what the
"20 m" scale bar means, and asked for both to be developed.

### Save bar
1. **The bar was drawn above its own place.** Unpinned (savebar-free) and
   while typing (kb-open), the bar became position:relative but kept the
   sticky rule's `bottom: var(--bnav-h)`. A relative box with a bottom offset
   is drawn that far above its place, so it covered Add photos and left an
   empty strip. Both states are now `position:static` with no offset
   (app.css). The same bar is used by Daily Log, Per Diem and Overtime.
2. **The round + button floated over the unpinned bar.** On any page with a
   form save bar (`has-formbar`, set in render, 01-core.js) the + button now
   steps aside, pinned or not.

### Drawings: paper sheet, scales, scale bar
- The rectangle on screen is the working area in metres (60 × 40 m by default,
  12 × 8 m for racks and poles; it grows in 10 m steps). It is not a sheet.
  Its grid now picks a round step (0.5 to 1000 m) so there are at most about
  20 cells, darkens the major lines and numbers them in metres (28-dwg-editor.js).
- **Paper sheet on screen**: the ISO A sheet chosen in Settings (A4 to A0,
  landscape) is drawn at the print scale behind the plan, with the ISO 5457
  border (20 mm filing margin), the title strip and its size and ratio. It can
  be hidden in Layers & view → "Paper sheet — what prints".
- **Graded scale bar**: the screen bar now has 4 black and white segments with
  0, half and full lengths, and a line with paper size, ratio and grid step.
  Tapping that line opens Settings for editors.
- **Scales**: the Scale list has "Automatic — nearest standard scale", "Fit to
  sheet (exact, odd ratio)", the ISO 5455 preferred scales (1:1, 2, 5 × 10ⁿ)
  and other common scales (1:25, 75, 125, 150, 250, 300, 400…). New drawings
  use Automatic; existing drawings keep what they had. A scale saved outside
  the list stays shown as "(this drawing)" (27-drawings.js).
- **PDF**: the printed scale bar carries the ratio beside it ("1:150", or
  "≈ 1:133" when fitted); the title block shows "1:N @ A1" (29-dwg-export.js).
- The "needs a calibrated drawing" warning shows only for a fixed scale, not
  for Automatic.

### Review
- Undeclared names and duplicate top-level names across all 57 modules: none
  unguarded. Inline handlers, date helpers and saved-preference reads checked.
- Two faults in the new scale code were found and fixed before release (the
  calibration warning on Automatic; a custom scale missing from the list).
- Audit: 182/182. New section 10r.

### Known limits
- Not tested on a phone or in a real browser. The save-bar cause is read from
  the code and the screenshot.
- A4 portrait and an ISO 7200 bottom-right title block are not offered; the
  title block stays as the right-hand strip.
- Sheet sizes and scales follow ISO drafting conventions; this is not a
  certification of a drawing.

### Files
app.css, 01-core.js, 12-exports.js, 27-drawings.js, 28-dwg-editor.js,
29-dwg-export.js, sw.js, audit-package.js, CHANGELOG.md, min/ (rebuilt).

---

## v330 — 2026-12-15
A deep review of the whole app on v329, with every finding checked against the
code before it was called a fault. Seven real faults were found and fixed.
Built on v329: needs Firestore rules v70 (from v315); v330 changes no rules,
adds no library and changes no saved data.

### Why
William asked for one more deep review to make sure the app is free of
problems. The review covered every tab for six roles (admin, hr, support,
employee, IT, client) with no data and with sample data, every button on
every tab, the Drawings exports (DXF, GLB, OBJ, 3D DXF) with the new site and
carport items, undeclared names in all 57 modules, the offline cache list and
the date helpers.

### Faults found and fixed
1. **Names with an apostrophe broke buttons.** A name such as Sa'ad or O'Neil
   was put inside a quoted JavaScript argument with escapeHtml, which the
   browser turns back into a bare apostrophe, so the button did nothing or
   threw an error. Fixed with jsArg in 10 places: employee field permissions
   (11-settings.js, 6 boxes), scheduled-report managers (10-integrations.js),
   importing a department's projects and assigning a branch in bulk
   (06-database.js), and Work Instruction categories (07-instructions.js).
2. **Risk → Incident gave an incident with no date.** riskToIncident called
   incBlank, which never existed, so the new incident had no date, severity or
   status and could not be saved until filled by hand. It now starts from the
   normal blank incident (17-risks.js).
3. **Arabic-Indic digits in number boxes.** On phones set to Arabic the keypad
   can type ١٢٣ or ۱۲۳ and ٫ for the decimal point; those were read as 0 or
   dropped. Number boxes now turn them into 0-9 as they are typed (01-core.js),
   and num() reads them too (14-finance.js): ١٬٤٧٠ = 1470, ١٤٧٠٫٥ = 1470.5.
4. **Backups had no app version.** The backup file wrote APP_VER, which never
   existed, so appVersion was always empty; it now writes APP_BUILD
   (07-instructions.js).
5. **"+ Add the first project" did nothing.** The empty department view
   called projNew, which never existed. It now opens the project form with
   that department chosen (06-database.js).
6. **"+ Add the first client" threw an error.** It called clientNew, which
   never existed. It now clears the client form and puts the cursor in the
   name box (08-clients.js).
7. **Editing a PM schedule dropped its System.** The edit form was filled
   without the System, so saving an edited schedule cleared it. The System now
   comes back with the rest (05-assets.js).

### Files
01-core.js, 05-assets.js, 06-database.js, 07-instructions.js, 08-clients.js,
10-integrations.js, 11-settings.js, 12-exports.js (APP_BUILD v330 and the
fallback cache name), 14-finance.js, 17-risks.js, sw.js (cache ejaftech-v330),
audit-package.js (section 10q), every file in min/ (rebuilt, banner v330),
CHANGELOG.md.

### Checks
- `node audit-package.js`: all checks pass (new section 10q checks each fix).
- Every tab renders for six roles, empty and with sample data, with no
  "failed to render", NaN or undefined on screen.
- Every button on every tab was pressed for each role; the only errors left
  come from the test stand-in for the page (no real screen, no Firebase).
- Drawings exports with all site, car park and carport kinds give no NaN.

### Known limits
- Not tested on a phone or in a real browser; the checks ran in Node with a
  stand-in page. A phone test is still needed.
- A review cannot prove there are no faults left.

---

## v329 — 2026-12-15
Drawings gain two new systems: **Site & landscape** (lawns, farms, orchards,
paving, trees, hedges, planters, fountains, pools, fences and gates) and
**Car park** (parking bays with cars, carports with sheet, membrane or solar
roofs, and street light poles). Cameras, lights, solar arrays and other
devices can now be fixed on a carport's roof, under it, or on its columns.
Built on v328: needs Firestore rules v70 (from v315); v329 changes no rules,
adds no library and changes no saved data (drawings gain new item kinds and
optional fields only).

**Why:** William said that his sites often have open spaces, farms, trees and
fountains, and that some sites are only car parks with carports where cameras,
solar and other systems are mounted. He asked for it to be realistic and for a
check for faults.

**What v328 lacked**
- No ground items at all: no lawn, farm, orchard, paving, asphalt, path, site
  boundary, tree, hedge, fountain, pool or fence.
- No parking bays and no carport structure: "Carport" existed only as a solar
  mounting, with no columns, beams or roof to fix anything to.
- No street light pole; a device could not sit on a carport roof, under it or
  on its column.
- A large area drawn late would cover the cables and devices under it.

**Site & landscape (system "Site & landscape", layer L-SITE)**
- Area: grass, soil, farm in rows, orchard, sand, gravel, asphalt, interlock
  paving, concrete, footpath or site boundary, with length × width, kerb and
  irrigation (spray or drip). The BOQ gives m², kerb m and irrigation; a farm
  gives its rows, an orchard its trees at the chosen spacing.
- Trees: date palm, fan palm, olive, eucalyptus, cypress, pine, citrus and
  shade tree, each with its own height and canopy in 3D. One tree item can be
  a row of trees ("Trees in a row" and "Spacing"): each tree is drawn, counted
  and checked at its own place. Shrubs, hedges (4 types), planters.
- Fountain (tiered, jet, square basin, wall fountain) with pump and lighting
  notes; pool, pond or reflecting pool.
- Fence (chain-link, welded mesh, palisade, block wall, wall with railing,
  razor wire on top) with posts or piers at 2.5–3 m; gates (sliding 6 m and
  8 m, swing, pedestrian) with motor where sliding.
- Areas, pools and bays are drawn under everything else on the plan, in the
  PDF and DXF, and are picked last, so cables and devices on them stay on top
  and clickable. A site boundary is picked by its line only.

**Car parks & carports (system "Car park", layer C-PARKING)**
- Parking bays: count, one or two rows with a drive aisle, bay width and
  depth, accessible bays, EV bays, wheel stops, line marking metres and cars
  shown (optional, with how many bays are taken).
- Carport: single cantilever (columns at the back), double cantilever T
  (columns in the middle) or four-post, roof of
  steel sheet, tensile membrane or solar PV, over n bays, with clearance, tilt
  and column spacing. The BOQ gives columns, steel kg (typical), roof m²,
  purlins, downpipes and, for solar, modules and kWp. Solar modules sit in the
  middle of the roof slope; on a cantilever carport the downpipes run under the
  end rafters and down the end columns, so nothing stands in front of the bays.
- Street light pole: 4, 6, 8, 10 and 12 m, single, double or mast heads, with
  its load in the electrical load list.
- 3D: real models for every new item (cars in the bays, the carport frame and
  roof, PV modules on the solar roof, trees, fountains with water, fences and
  gates). Big orchards and drawings with many trees use simpler trees so the
  3D view stays smooth.

**Devices on carports**
- "On the roof" over a carport puts the device on the carport roof (a camera,
  antenna or beacon on top; a light under the roof hangs at the underside).
- A solar array drawn over a carport with a sheet roof lies flush on it, at
  its height and tilt, when its mounting is Automatic.
- A device within 1.5 m of a carport column gets "Fix to the column": it moves to
  the column face at a sensible height (cameras up to 0.3 m under the roof).

**Design checks (new)**
- Carport crossing a building, clearance under 2.2 m, a column standing inside
  a bay, a tree growing into a carport roof or standing in front of a camera
  (within 20 m), a device or array on a membrane roof, a pole or tree in the
  middle of a bay, and a fountain, pool, bays or pole inside a building.

**Review fixes (faults found in v328/v327)**
- BOQ: quantities summed over several items could show long decimals
  (0.30000000000000004); now rounded to 3 places.
- Drive-thru (v327): the lane was drawn after its loops and speaker post and
  covered them on the plan and in the PDF; the lane now sits under them.
- 3D: the view was framed on item centres only, so a large item near the edge
  could be cut off; it now frames each item's full size.
- 3D (v328): a camera set On the roof hung in the air at its height above the
  roof; it now stands on a mast with a base plate on the roof.

**Files:** new 57-dwg-site.js; changed 01-core.js (module list), README.md,
28-dwg-editor.js (ground layer, picking), 29-dwg-export.js (ground first in
PDF/DXF, BOQ rounding), 32-dwg-threed.js (carport ceiling, 3D framing, camera mast on a roof),
12-exports.js (build v329), sw.js (v329, new file), build-min.js,
audit-package.js (section 10p), CHANGELOG.md, min/*.

**Checked:** audit with the new section 10p (sizes, BOQ, checks, carport
heights, 3D of all 13 new kinds); every one of the 204 item kinds built
through its panel, plan symbol, BOQ, Excel sheets, design checks and 3D, on
the ground and On the roof, next to a carport and a roofed hall: no errors, no
blank or "NaN" values; 3D built with the real three.js library in Node and
drawn to pictures to look at (the manual's pictures are these renders).
Manuals: new pages for site & landscape, car parks & carports, and devices on
carports; cover, last page and footers now read v329.

**Known limits:** Not tested on a phone or in a browser. Sizes, steel weights
and tree heights are typical values; the carport structure, its foundations,
walls and pools must be designed by a structural engineer. Cars in the 3D view
are simple shapes. An orchard of more than 250 trees shows only some of them
in 3D (the BOQ still counts every tree).

---

## v328 — 2026-12-15
Each wall type now looks like its material in 3D and in the 3D exports, a new
**Stone wall** type is added, solar arrays drawn over a roofed room sit **on
the roof** by themselves, and any outdoor device can be set **On the roof**.
Built on v327: needs Firestore rules v70 (from v315); v328 changes no rules,
adds no library and changes no saved data (drawings gain new optional fields
only).

**Why:** William saw that stone, glass, steel and sandwich panel walls all
looked alike in 3D, asked where roofs are added, and sent a 3D view where five
solar arrays stood at ground level inside a building with a slab roof. He also
said that many systems have devices fixed on roofs. He asked for a serious
check of the whole app.

**What v327 lacked**
- Wall types differed only by a near-white colour; only steel cladding and
  sandwich panel had a surface pattern.
- A solar array was a ground mount unless Flat roof or Flush was picked by
  hand, so an array drawn over a roofed room stood inside the building.
- Only lightning rods sat on the roof; no other device could.
- The roof was set only from a room's panel, with no way to it from a wall or
  from the 3D view.

**Walls**
- Every type has its own finish, drawn at real size: exterior wall = concrete
  block 400 × 200 in running bond; interior wall = plastered block with faint
  courses; **stone wall (new, 400 mm)** = cut limestone in courses; partition =
  gypsum board with joints every 1.2 m; concrete wall = board-formed concrete
  with form-tie holes; steel cladding = trapezoidal ribs; sandwich panel =
  1 m panel joints; glass wall = glazing with aluminium mullions at 1.2 m at
  most, a head rail and sill rails that stop at doors. Windows get a frame.
- The base colours are now clearly apart (block beige, stone sand, concrete
  grey, steel blue-grey, panel light grey, glass blue).
- A wall coloured "brick" (per wall, or for all walls of a type) shows brick
  courses; any other colour keeps the type's pattern in that colour.
- Plan: the stone wall has its own light stone fill under a 45° hatch.
- Exports: GLB and OBJ carry the finishes as textures (the OBJ zip holds the
  finish_*.png pictures) and every material is named by its type ("Stone
  wall #CDB78F"); DXF 3D layers are named by type (3D-01-WALL_STONE_WALL-…).

**Roofs**
- The wall panel has a "⌂ Roof & ceiling of this room" button that opens the
  room on that wall; with no room yet it switches to the Room tool.
- The 3D view shows "+ Roof" when the drawing has walls and no roof yet, and
  says how to add one. The Room tool hint now says where Roof & ceiling is.

**Solar on roofs**
- An array's Mounting has a new first choice, "Automatic" (the default for
  arrays that never had one picked): over a room with a flat or slab roof it
  uses flat-roof frames on the roof; over a pitched steel roof it lies flush at
  the roof's height and slope; elsewhere it is a ground mount. A mounting picked
  by hand is kept as it was.
- The array's panel and the design checks warn when a ground or carport array
  crosses a building, when a roof array has no roof under it, or when it hangs
  past the roof edge.
- Height, 3D, BOQ and the Solar PV Excel sheet all use the same mounting.

**Devices on roofs**
- Every placed device (cameras, poles, antennas, outdoor boxes, AC units,
  beacons, weather station and so on; not doors, arrays, underground items or
  ceiling items) has "On the roof" under Mounting. Its height is then counted
  from the roof under it (or the room's wall height when the room has no roof);
  a device on a pole follows its pole. 3D, the 3D exports, the camera coverage
  sheet and the coverage on the plan use the raised height.

**Review fixes (faults found in v327)**
- 3D: the gable ends and the infill strips of pitched roofs showed their large
  faces in the dark wall-top colour; they now show the wall's own finish.

**Files:** changed 01-core.js (toast can stay longer), 27-drawings.js (camera
coverage from the roof), 28-dwg-editor.js (Mounting section), 29-dwg-export.js
(coverage sheet, arrays' mounting in exports), 30-dwg-arch.js (wall finishes,
stone type and hatch), 31-dwg-build.js (Room hint), 32-dwg-threed.js (finishes,
mullions, frames, + Roof, devices on roofs), 37-dwg-3d-export.js (textures and
names in GLB, OBJ, DXF), 53-dwg-halls.js (finish pictures, wall panel, roof
buttons, On the roof), 54-dwg-solar.js (Automatic mounting, overlap checks),
app.css (stone swatch), 12-exports.js (build v328), sw.js (v328),
audit-package.js (section 10o), CHANGELOG.md, min/*.

**Checked:** audit with the new section 10o; every one of the 192 item kinds
built through its panel, plan symbol and 3D with every wall type and On the
roof set: no errors, no blank or "NaN" values; GLB, OBJ and DXF built with
textures and checked; every button in the app calls a function that exists.
Manuals: three new pages in each (wall types and finishes; roofs and devices
on the roof; solar arrays on roofs), 53 pages; cover, last page and footers
now read v328.

**Known limits:** Not tested on a phone or in a browser: the 3D view and the
finishes were checked with a stand-in for the 3D library and the canvas. The
finish patterns are drawn by the app (no photos), so they are a fair likeness,
not a photographic render. A roof array is placed by its centre point: an
array that crosses two rooms of different heights takes the height of the room
under its centre (the check warns when part of it hangs off the roof).

---

## v327 — 2026-12-14
Drawings gets two new systems: **Drive-thru** and **Environment monitoring**
(for data and telecom rooms), each with its own symbols, real sizes, a 3D
model for every item (not boxes), BOQ lines, an Excel sheet and the usual
exports. Built on v326: needs Firestore rules v70 (from v315); v327 changes no
rules, adds no library and changes no saved data (drawings gain new optional
fields only).

**Why:** William asked for a drive-thru system (PAR, as on a project he is
working on now) and an "environment system" with real 3D models, and for the
packages and the whole app to be checked again. Environment system was read as
environmental monitoring of data and telecom rooms (temperature, humidity,
water leak, smoke, door contacts and the monitoring unit); tell Claude if a
different system was meant.

**Drive-thru (new system "Drive-thru", layer ELV-DRIVETHRU)**
- 16 items: lane (straight run, with kerbs, edge lines and direction arrows),
  digital menu board (1, 2 or 3 × 55-inch), pre-sell board, speaker post /
  order point (plain, with order screen, under a canopy), order confirmation
  display, vehicle detection loop (60 × 18 inch 6 turns, 6 × 3 ft 4 turns,
  2 × 1 m 3 turns), loop detector, headset base station, command console
  (labelled "e.g. PAR Clear 11.6-inch"), headset / battery charger,
  speed-of-service timer display, kitchen display (KDS), POS terminal, service
  window (sliding, bi-parting, pay window), height clearance bar, bollard.
- Makers' names are labels only; no maker's logos or artwork are used.
- Lane: length and width in its panel; the plan shows car positions (one car
  every 6 m) and the BOQ gives surface m², edge line, arrows and kerb.
- Loop: the panel works out the wire (loop × turns + both lead-ins), the saw
  cut and the sealant; the BOQ lists each.
- Headset base station: number of headsets in its panel; the BOQ adds the
  wireless headsets (DECT, e.g. PAR Clear) and spare batteries.
- Excel "Drive-thru" sheet: each speaker post is checked against the nearest
  loop (its rear edge should sit 0.3–0.6 m ahead of the post), and the
  distance and cars between the order point and the window.
- Calculator: new "Drive-thru" tab (cars an hour, order, pay and pick-up
  times, lanes, car spacing) gives cars served an hour, how busy the slowest
  step is, cars to plan for (95 %), the wait and the lane length needed.
- New cable types: drive-thru audio cable and loop lead-in cable.

**Environment monitoring (new system "Environment monitoring", layer ELV-ENVMON)**
- 15 items: monitoring unit (1U, 2U or wall), sensor pod, temperature +
  humidity sensor, rack temperature strip, wireless sensor and gateway, rack
  door sensor, smoke sensor (monitoring, not fire alarm), airflow sensor, leak
  rope module, dry-contact module, alarm beacon + sounder, camera pod, 4G / SMS
  modem, intelligent rack PDU (0U three-phase, 0U single-phase, 1U).
- Each sensor keeps its alarm limits (default 18–27 °C and 20–60 %RH, critical
  32 °C, after ASHRAE guidance); the panel warns when a limit is out of order.
- The monitoring unit's panel and the Excel "Environment monitoring" sheet
  count the sensor ports used against the ports on the units and pods, and the
  wireless sensors against 25 per gateway.
- In 3D, rack units sit in the nearest rack's free rack units, door and airflow
  sensors on its doors, the beacon on its roof, a 0U PDU at its rear side;
  without a rack they go on the wall or the ceiling.

**Review fixes (faults found in v326)**
- 3D: the water leak sensing cable was drawn up at cable-tray height; it now
  lies on the floor (and the drive-thru loop cable just under the lane).
- BOQ: items under 1 kg showed "about 0 kg"; they now show one decimal
  (for example "about 0.2 kg").
- Plan sheet: on a blank sheet, an item longer than a few metres (a
  drive-thru lane, a large solar array) set the sheet from its middle point
  only, so its ends could run off the sheet edge. The sheet now takes in the
  whole item; small devices keep the sheet exactly as before.

**Files:** new 55-dwg-drivethru.js, 56-dwg-envmon.js; changed 01-core.js
(loads them with Drawings, last), 27-drawings.js and 30-dwg-arch.js (sheet
takes in long items), 12-exports.js (build v327), 34-dwg-models.js
(small weights), 52-dwg-calc.js (Drive-thru tab), sw.js (v327, offline list),
build-min.js, audit-package.js (section 10n), CHANGELOG.md, min/*.

**Checked:** audit with the new section 10n (drive-thru lane, loop, BOQ,
sheet and calculator figures; environment ports, limits and the leak cable
height; all 31 new items have their own 3D model); plan sheet, per-system
sheets, schedule and DXF (also NCS layer names) built with every new item and
cable: no blank or "NaN" values; every button in the app calls a function that
exists.
Manuals: three new pages in each, and the last page's
"This manual describes version v323" now reads v327.

**Known limits:** Not tested on a phone or in a browser: the 3D models were
checked with a stand-in for the 3D library. Sizes are typical figures for
planning; PAR does not publish all its dimensions, so check them against the
maker's data sheets for the project. The calculator is a planning estimate,
not a traffic study.

---

## v326 — 2026-12-14
The save bar no longer covers what you are typing, and Drawings gets
warehouses and halls (steel and sandwich-panel walls, roofs, steel frames,
false ceilings) and a full solar PV system. Built on v325: needs Firestore
rules v70 (from v315); v326 changes no rules, adds no library and changes no
saved data (drawings gain new optional fields only).

**Why:** William's phone test of v325: on Daily Log, Per Diem (Travel) and
Overtime the pinned "Add" / "Save & next person" bar and its 📌 covered Notes
and the Resolution "Add photos" box while scrolling, also with the keyboard
up. He then asked for warehouses, hangars and factory halls with steel or
sandwich-panel walls and roofs, and a professional solar system drawn as real
3D objects, not boxes.

**Save bar (Daily Log, Overtime, Travel / Per Diem)**
- The keyboard is now read from the visual viewport (the part of the screen
  the keyboard leaves free), not only from which field has focus, and checked
  again after every repaint. While the keyboard is up the bar sits in its own
  place at the end of the form and the bottom navigation steps aside.
- Scrolling down a long form slides the pinned bar out of sight; scrolling up,
  or reaching the end of the form, brings it back.
- The field you tap, and the photo box after you add photos, are scrolled
  just above the bar, the bottom navigation and the keyboard.
- The 📌 pin moved from the bar's top edge (where it floated over the field
  above) to a small chip in the form's title strip. Settings › This Device ›
  Save buttons on forms is unchanged.
- Date, time and list fields open a picker, not the keyboard, so they no
  longer unpin the bar.

**Halls and warehouses (new; v317 had only ceiling and under-floor drops)**
- Wall types: Steel cladding (60 mm) and Sandwich panel (50–200 mm), with
  their own hatch on the plan and their own look in 3D.
- Room panel › Roof & ceiling: concrete roof slab, sandwich-panel roof or
  profiled steel sheet; gable, mono-pitch or flat; pitch, eave overhang,
  frame and purlin spacing, "Turn the ridge 90°"; steel portal frames and
  purlins on or off; false ceiling (600 × 600 tiles, gypsum board, metal
  strip) at the room's ceiling height. The panel shows eave and ridge height,
  span × length, roof sheeting m², frames, purlins, gutters and ceiling m².
- 3D: ribbed sheets, portal frames, purlins and ceilings; a "Roof" button in
  the 3D bar hides the roof to see inside. Roof devices sit under the roof.
- Excel: a "Roofs" sheet with the quantities per room.

**Solar PV (new system "Solar PV")**
- PV array: 7 module types (580 W TOPCon, bifacial, 545 W PERC, 610 W 210 mm,
  430 W rooftop, 370 W, 330 W poly) at their real sizes and weights;
  ground mount, flat-roof frames, flush on the roof or carport; foundations
  (concrete pads, driven piles, ground screws, ballast, anchors, roof hooks,
  rib clamps, carport pads); portrait or landscape, rows, tilt, gaps. Row
  pitch is worked out so rows don't shade each other at noon on 21 December
  (Iraq, about 33° N). "Lay it on the roof slope" sets tilt and direction from
  the roof under it.
- 13 equipment kinds with real sizes: string, hybrid and central inverters,
  wall, rack and high-voltage batteries, combiner box, DC isolator, MPPT
  charge controller, energy meter, PV AC board, ATS, weather station.
- Cables: solar DC pairs 4/6/10 mm² (H1Z2Z2-K) and battery DC pairs 35–120
  mm²; a route counts as the + and − pair.
- 3D: modules with cells and frames, clamps, rails, posts, braces and the
  chosen foundations; inverters, batteries and boxes as real shapes. Very
  large fields (over 1,400 modules) are drawn one slab per table to stay fast.
- BOQ per array: modules, rails, mid and end clamps, frames or feet,
  foundations, concrete m³, earthing and labels; a "Solar PV" Excel sheet.
- Calculators › Solar PV: modules, energy a day and a year, modules per
  string (cold Voc, hot Vmp), strings, inverter AC size, array size for a
  daily load and battery kWh / Ah for night use.

**Files:** 01-core.js, 03-dashboard-logs.js, 07-instructions.js,
12-exports.js (APP_BUILD v326), 28-dwg-editor.js (menu label), 30-dwg-arch.js, 32-dwg-threed.js,
37-dwg-3d-export.js, 51-dwg-3dplus.js, 52-dwg-calc.js, 53-dwg-halls.js (new),
54-dwg-solar.js (new), app.css, sw.js (cache v326), build-min.js,
audit-package.js (section 10m), min/*, CHANGELOG.md.

**Checked:** audit with the new section 10m (save bar, halls, roofs, solar);
every tab for every role, plus 179 sub-screens opened from their buttons as
admin, employee, HR and client: no crash and no undefined / NaN on screen;
the 3D builder run on a hall with steel and sandwich walls, roof, frames,
ceiling, solar arrays (every mounting and foundation, a 2,000-module field)
and every solar equipment size, with no error. Not tested on a phone, and
the 3D was checked with a test copy of the 3D library, not in a browser.

**Known limits:** Steel member sizes, module data and all solar figures are
typical estimates for planning: the structure, foundations and roof strength
are for the structural engineer, and yield and string limits for the maker's
tools and data sheets. A pitched roof covers the room's smallest enclosing
rectangle. The keyboard check depends on the phone reporting its visible area;
it was written for Chrome on Android and needs his phone test.

---

## v325 — 2026-12-14
Faults from the December review, the suggestions William chose (1, 2 partly,
3, 4, 5 and 7; 6 voice dictation and 8 Arabic/Kurdish screens left out by him),
and a real 3D shape for every Drawings device. Built on v324: needs Firestore
rules v70 (from v315); v325 changes no rules, adds no library and changes no
saved data.

**Why:** after a re-checked review William asked to fix every fault and every
suggestion except 6 and 8, and to make sure every device in Drawings looks real
in 3D.

**Faults fixed**
- A false "saved ✓": 16 places (site and section rename, device and spare part
  edits, clients, integrations, settings, advances, vehicles…) showed success
  and closed the form after the save had failed. They now stop and keep the
  form open; the failure message comes from the save itself.
- Export file names (CSV, client report, backup, asset report, general export)
  took the UTC date, so between 00:00 and 03:00 in Iraq they carried
  yesterday's date. They now use the business day.
- Opening the app waited for the network (see Faster start below).
- A phone offline for more than 30 minutes read the whole work history again
  (see Recent months below).
- The review's "9 px text" was wrong: since v284 such text already shows at
  11 px. The only small text left (the bottom bar labels) grows with the new
  Text size setting.

**Faster start (suggestion 1)**
- sw.js (cache ejaftech-v325): the page and the app's own scripts and styles
  open from the copy kept on the phone; a missing file is fetched and kept.
  New versions arrive through the existing "New version available" bar.

**Recent months live (suggestion 3)**
- Daily Log, Overtime and Travel keep a live listener on the last 120 days
  only. Older entries are kept on the phone and read from the server once a
  day, or at once with Settings › This Device › Reload older records now.
  Reports and searches still cover every month. `localStorage
  girek-winsync-off=1` goes back to the old full listener on one phone.
- firebase-init.js exposes getDocsFromCache / getDocsFromServer. The backup
  waits until the older months are loaded.

**On-demand modules (suggestion 2): not done.** Finance, invoicing, advances
and evaluations helpers are called by the dashboard and other screens without
a guard; splitting them out safely saves about 150 KB, and the faster start
already removes most of the waiting. Left for later.

**Outdoor mode and text size (suggestion 4)**
- Settings › This Device: Outdoor mode (white page, black text, darker greys,
  firm edges; works with the light look) and Text size Normal / Large (1.12)
  / Larger (1.25). Set before the first paint (inline script in index.html).
  Screens with a canvas (drawings, signature, photo marking) stay at normal
  size.

**Device QR labels (suggestion 5)**
- Assets: "QR labels (N)" prints an A4 sheet, 21 labels (3 × 7, 63.5 ×
  38.1 mm) for the ticked or shown devices: QR, name, serial, code, model,
  site. "Scan label" opens the scanner.
- The QR is a link `?dev=<record id>` (no names or prices). Scanning it, or
  the device's own barcode, opens the device page; after sign-in a `?dev=`
  link opens the device once devices are loaded. Clients are never sent to a
  device; a deleted device's label says so. A field waiting for a scan gets
  the serial, not the link.
- Device page: "Log work on this device" (Daily Log with project, site and
  device filled) and "Print its QR label". Daily Log: "Scan" beside Device.

**Drawings design checks (suggestion 7)**
- ⋯ › ⚠ Design checks: detector coverage per room (smoke 7.5 m, heat 5.3 m,
  BS 5839-1; ceiling over 10.5 / 7.5 m flagged; per-detector radius and Hide
  coverage), and a clash list: containment and agent pipes crossing at the
  same height (both heights typed = clash, else "check"; end-to-end joints
  skipped), data and power in one tray with no divider, copper data within
  200 / 100 / 50 mm of power for 1 m or more. Tap a clash to go to it.
- Layers: Detector coverage and Clash check flags. The PDF paints the
  coverage circles when shown.
- Tray and conduit fill already existed (panel and containment schedule, since
  v310); the review was wrong. v325 adds the fill % beside each run on the
  plan, red with ⚠ when over its limit.

**3D: a real shape for every device**
- All 147 device kinds checked through the 3D builder: each has its own
  model, none falls back to a plain box or dot. A pole with no type chosen
  (before: a plain 0.1 × 0.1 × 3.3 m box) is now a straight tubular pole with
  its base plate. The simplest models got more detail: wall monitor (bracket,
  bezel, picture, LED), maglock (bracket, armature, gland, LED), door contact
  (magnet part and lead), floor box (body, hinge, sockets), discharge pressure
  switch (fitting and red switch housing).

**Files:** 01-core.js, 02-report-engine.js, 03-dashboard-logs.js,
04-reports.js, 05-assets.js, 06-database.js, 07-instructions.js,
08-clients.js, 10-integrations.js, 11-settings.js, 12-exports.js (APP_BUILD
v325), 16-advances.js, 19-vehicles.js, 28-dwg-editor.js, 29-dwg-export.js,
32-dwg-threed.js, 33-dwg-mep.js, 34-dwg-models.js, 44-exports-gen.js,
47-dwg-routes.js, 51-dwg-3dplus.js, 52-dwg-calc.js, app.css,
firebase-init.js, index.html, sw.js (cache v325), min/*, CHANGELOG.md.

**Checked:** new checks 80 (s325w 19, s325q 29, s325d 32), all pass; regression r26 same as v324 (s303 2 known); smoke ALL OK; 121 screens × roles with 753 buttons, none pointing at nothing; audit 151/151; 3D builder run on all 147 device kinds, none generic. Not tested on a phone.

**Known limits:** Text size zooms the content area; pop-ups inside it are not
checked on a phone. The QR label sheet is sized for 63.5 × 38.1 mm stickers;
printer margins can shift it, so test on plain paper first. The design checks
help the designer and do not replace a fire alarm design to the standard.

---

## v324 — 2026-12-14
Save & next person on a Daily Log entry split between project codes, and a
second careful review of the whole app with its fixes. Built on v323: needs
Firestore rules v70 (from v315); v324 changes no rules, adds no library and
changes no saved data.

**Why:** William reported that "Save & next person" did nothing useful on an
entry split between several project codes (since v321 it stopped with a
message), asked for it to be fixed in v324, and for the whole app to be
reviewed again carefully for faults.

**Daily Log — Save & next person with several project codes**
- An entry whose hours are split between codes is now saved by Save & next
  person exactly as Save saves it: one record per code, hours and times in
  order, photos, parts and the final status on the last part.
- The codes, the hours of each code and the whole task stay on the form; only
  the person is cleared. The last person is saved with Add Entry as before.
- The hours must add up first, as with Save; if not, the form opens the codes
  and says why.
- An entry split between two projects still goes through Save (each project
  has its own resolution), as before.
- The combined e-mail names each person once and shows the whole visit
  (first start to last end, total hours), not the first code's part.

**Fixes from the review**
- One save at a time: a second tap on a save button while the first save was
  still writing (slow site connection) could write the record twice. Daily
  Log, Overtime, Travel, Leave, devices, PM, incidents, projects, users,
  places, clients, requests, finance, invoices, advances, risks, vehicles,
  evaluations and QHSE records now ignore the second tap until the first save
  ends (60 s at most, so a stuck save never locks a form).
- Bulk actions (purge images, delete devices, clear notifications, empty the
  bin) counted a failed write as done; they now report "N failed, try again",
  and emptying the bin no longer removes a drawing's files when its bin record
  could not be deleted.
- The date dialog's This Month / Last Month / This Year buttons filled the
  dates one day early on a phone east of Greenwich (Iraq): This Month started
  on the last day of the previous month. They now use the business day.
- QHSE: "Due" for a certificate due in exactly 30 days showed "Valid" on an
  Iraq phone (same UTC cause).
- Alerts and the Analytics team window counted their "last N days" from the UTC
  day; they now count from the business day.
- A record with a field left undefined by a form was refused whole by Firestore
  ("Save failed: Unsupported field value: undefined"). Such a field is now
  simply not written.

**Files:** 01-core.js, 03-dashboard-logs.js, 04-reports.js, 05-assets.js,
06-database.js, 07-instructions.js, 08-clients.js, 09-tasks-requests.js,
10-integrations.js, 11-settings.js, 12-exports.js (APP_BUILD v324),
13-fieldops.js, 14-finance.js, 15-invoicing.js, 16-advances.js, 17-risks.js,
19-vehicles.js, 26-evaluations.js, 48-qhse.js, sw.js (cache v324), min/*,
CHANGELOG.md.

**Checked:** see the release notes. Not tested on a phone.

**Known limits:** the double-tap guard ignores the second tap silently on most
forms (Daily Log says "Saving… please wait"). Drawings items deferred from v323
(detector coverage circles, tray and conduit fill, route clash flags) are not
in this version.

---

## v323 — 2026-12-14
Faster screens on large data, and more professional Drawings tools. Built on
v322: needs Firestore rules v70 (from v315); v323 changes no rules, adds no
library and changes no saved data (a drawing gains a `calc` field only when
someone keeps a calculation on it).

**Why:** William asked for a review of Drawings against AutoCAD and Revit and
of the whole app for errors, gaps and slowness, and approved the plan: four
speed fixes and four Drawings additions.

**What changed — speed**
- Dashboard, Executive and Finance read the daily entries once per screen
  instead of once per project (`01-core.js`: `projectRows`, `_rowsBy`; used
  in `projectEconomics`, `projectFinance`, `expensesFor`,
  `dashProjectHealth`, `partsConsumption`). On a test set of 6,000 entries,
  30 projects: Dashboard 632 → about 105 ms, Executive 719 → about 86 ms,
  Finance 714 → about 60 ms. The 75 screens checked give exactly the same
  output as v322.
- Technical Report, Assets and Requests show the first 100 rows with "Show
  100 more" and "Show all" (`listSlice`, `listMoreBar`, `listShowMore`).
  Filters and searches still cover everything. A Board card that opens a
  request shows the whole list first, so the card is found.
- Delete selected devices, Empty the bin (and the 30-day purge), Clear
  notifications and Purge images run 10 at a time, show "Deleting 20 of
  150…" and refuse a second tap while working (`runBulk`). Failures are
  counted and reported.
- Analytics months ("this month") are counted from the business day, as v322
  did for reports (`04-reports.js` `_anMonths`).

**What changed — Drawings**
- Systems on and off: this already existed in Layers & view and in the
  PDF/pictures (the review wrongly listed it as missing). Added: cables now
  hide with their system on screen, in the PDF and in the legend lengths
  (`dwCabOn`); an "Only" button beside each used system and "Show all"; and
  a PDF option "One plan sheet per system" after the overall plan
  (`29-dwg-export.js`). DXF keeps every system, on its own layers.
- New module `52-dwg-calc.js`, loaded with Drawings:
  - Drawing register & transmittal (Drawings › ☰ Register & transmittal):
    the project's drawings with number, title, revision, revision date and
    status as an A4 PDF, and a transmittal of the ticked drawings (to,
    attention, purpose, format, copies, remarks, signature lines). Nothing
    is stored or sent.
  - ELV calculators (drawing menu › 🧮): NVR storage (cameras × bitrate ×
    hours × days, RAID, spare), fire alarm standby battery by the BS 5839-1
    method C = 1.25 × (T1·I1 + 1.75 × T2·I2) with the EN 54-4 charger
    minimum, and UPS backup time for the racks' load. Filled from the
    drawing; "Keep on the drawing" stores the inputs and prints an "ELV
    calculations" sheet in the PDF.
  - Revision cloud: a new kind of area, red scallops with the revision in a
    triangle.
  - Match properties: a device's settings copied to other devices of the
    same kind, never their tag, address, circuit, port, recorder channel,
    host or position. One undo step.
- Chamfer in the CAD tools (More › ◸ Chamfer): two lines, or a polyline
  corner, with one or two distances; 0 makes a sharp corner
  (`36-dwg-cad-tools.js`).
- Fixed during the checks: the Show more memory shared its name with its
  own function.
- Version v323 in `12-exports.js` and `sw.js`.

**Files:** 01-core.js, 03-dashboard-logs.js, 04-reports.js, 05-assets.js,
09-tasks-requests.js, 11-settings.js, 12-exports.js, 13-fieldops.js,
14-finance.js, 24-board.js, 27-drawings.js, 28-dwg-editor.js,
29-dwg-export.js, 35-dwg-cad.js, 36-dwg-cad-tools.js, 52-dwg-calc.js (new),
app.css, sw.js, build-min.js, audit-package.js, min/*, CHANGELOG.md.

**Checks:** 76 new checks (s323) and 14 chamfer checks (s323cad); same
output as v322 on 75 screens before Show more; package audit; whole-app
health check; full regression.

**Known limits:** not tested on a phone. Calculator figures are estimates
for design: the camera and recorder makers' calculators, the fire alarm
devices' data sheets and the UPS maker's runtime chart govern. Smoke
detector coverage circles, tray and conduit fill, and route clash flags
are left for v324.

---

## v322 — 2026-12-13
Pin or unpin the save buttons on phone forms. Built on v321: needs Firestore
rules v70 (from v315); v322 changes no rules, adds no library and changes no
saved data.

**Why:** William asked about the Add Entry / Save & next person bar that stays
above the bottom navigation while he scrolls the Daily Log form, and chose to
have an option to pin or unpin it.

**What changed**
- A 📌 button on the top edge of the save bar of Daily Log, Overtime and
  Travel (`03-dashboard-logs.js`, `app.css`). Pinned (gold, the default and
  the behaviour since v284): the bar stays at the bottom of the screen above
  the bottom navigation. Unpinned (grey): the bar sits at the end of the
  form like any other row, and the quick-add button stays visible. The pin
  shows only on phones and tablets up to 860 px, where the bar is pinned.
- Settings › This Device › "Save buttons on forms": Pinned at the bottom / At
  the end of the form (`07-instructions.js`). Same setting as the 📌.
- The choice is kept on this device only (`localStorage` key `girek-savebar`,
  `01-core.js`: `savebarPinned`, `setSavebarPinned`, `sbPinBtn`), like the
  theme. If storage is blocked the bar stays pinned.
- Fixed, found during the checks: report periods were counted in UTC. On a
  phone in Iraq (UTC+3) "This Month" started on the last day of the month
  before, and "Last Month" ran from the 31st of the month before to the 29th,
  missing the month's last day. Reports' default period and the This Month,
  Last Month, 3 months, 6 months and This Year buttons (`12-exports.js`) and
  `todayStr()` (`04-reports.js`) now use the business day, the same day Daily
  Log dates use, so between midnight and 03:00 today's entries are included.
- Version v322 in `12-exports.js` and `sw.js`.

**Files:** 01-core.js, 03-dashboard-logs.js, 04-reports.js, 07-instructions.js,
12-exports.js, app.css, sw.js, min/*, CHANGELOG.md. Delivered beside the package:
Girek-User-Manual-v322-AR.pdf (38 pages) and Girek-User-Manual-v322-EN.pdf (37 pages).

**Checks:** 20 new checks (s322) and 5 period checks in three time zones
(s322b); package audit; whole-app health check;
v321 checks and a regression sample.

**Known limits:** not tested on a phone; the pin's place on the bar's top
edge was checked in code only, not on a real screen. Leaves has no pinned
save bar, so it has no pin.

---

## v321 — 2026-12-13
Several project codes on one Daily Log entry, the work item button, and clearer
task statuses. Built on v320: needs Firestore rules v70 (from v315); v321
changes no rules, adds no library and changes no saved data.

**Why:** William often works on the same project under more than one Project
code and wants to see, per code, what was done and how many hours. He said the
work item button under Resolution ("↳ … · In Progress · 3 visits") did not
respond when tapped, asked whether the Board figures are real, and asked which
status to choose for a job he logged and finished.

**What changed**
- Daily Log, More details (`03-dashboard-logs.js`): after a Project code is
  chosen, "➕ Add another code…" adds a second (third…) code of the same
  project. Each code gets an hours box; typing the hours of all but one code
  fills the last one with what remains. Save checks the hours add up to the
  entry's start–end time and says why when they don't. × removes a code; one
  code left goes back to the normal single box. Choosing a second project
  drops the code split (codes belong to one project).
- Saving a split entry writes one record per code, one after the other in
  time (e.g. 08:00–12:00 SLA, 12:00–14:00 PM), on the same project, sharing a
  `splitGroup` as night shifts and several projects already do. The
  description goes on every part; photos, parts and the final status go on
  the last part only, so the job closes once. "Save & next" asks to use Save
  for a split-by-code entry. Nothing new is stored: each record has the same
  fields as before (`projectCode`, `duration`, `splitGroup`).
- Reports: the Project Code Breakdown (Filters/Reports, `12-exports.js`), the
  Excel "By Code" sheet and the PDF code breakdown (`44-exports-gen.js`) add
  "Work done" per code (category › subcategory or work type, with counts),
  beside the hours that were already there.
- Work items (`01-core.js`): the parts of one visit (night shift or code
  split) count as one visit, not two.
- Work item button (`03-dashboard-logs.js`): the tap now answers at once
  (card turns to "continuing", toast "Linked — visit #n") and the earlier
  entries are stamped together in the background. Before, each earlier entry
  was written one after another before anything changed on screen, which on a
  slow connection looked like no response; the key was also put in the button
  without safe quoting. If a stamp fails it says so and Save tries again.
- Task Status help (`03-dashboard-logs.js`, `app.css`): a line under the
  classification says what the chosen status means. Finished on this visit →
  Closed; worked and will come back → In Progress; New and Assigned are for a
  job not started yet (a warning shows when one is picked on a work entry).
- Version v321 in `12-exports.js` and `sw.js`.

**Board figures:** the Board keeps no numbers of its own. Work cards are built
live from Daily Log entries (hours = sum of durations, visits = number of
visits, column = latest visit's status or a Board move), request cards from
Client Requests and task cards from Tasks. Entries with no task status are left
off, and the Board says how many.

**Files:** 01-core.js, 03-dashboard-logs.js, 12-exports.js, 44-exports-gen.js,
app.css, sw.js, min/*, CHANGELOG.md. Delivered beside the package:
Girek-User-Manual-v321-AR.pdf (38 pages) and Girek-User-Manual-v321-EN.pdf (37 pages).

**Checks:** 50 new checks for code split, save, button, statuses, Board and
breakdown (s321); package audit; whole-app health check; full regression.

**Known limits:** not tested on a phone. The work item fault could not be
reproduced here (the button linked in every test case), so the fix is the
faster response plus parallel writes and an error message; please try it on the
phone. A code split needs the start and end time. Records saved before v321
keep one code each.

---

## v320 — 2026-12-13
Doors open and close in 3D, plus a full accuracy review of Drawings and a
health check of the whole app before the two user manuals. Built on v319:
needs Firestore rules v70 (from v315); v320 changes no rules, adds no library
and changes no saved data.

**Why:** William asked whether doors open and close in 3D (they stood open at
a fixed 90°), said yes to adding it in v320, and asked to make sure Drawings,
every other tab and QHSE are sound before writing an Arabic and an English
manual for the whole app.

**What changed**
- Door leaves turn on their hinge (`32-dwg-threed.js`): a single, double or
  hinged leaf is drawn at its opening angle, from 0° (closed, in the wall line)
  to 90° (fully open on its swing side). Hinge side (`hg`) and swing side are
  followed. Sliding doors and plain openings are unchanged.
- 3D bar (`51-dwg-3dplus.js`): "🚪 Doors open N°" / "🚪 Doors closed" button and
  a 0–90° slider in 5° steps. It shows only when the drawing has a door with a
  leaf. For an editor the angle is kept with the drawing (`d.dop`, deleted at
  90° so drawings stay as before) and goes into the 3D pictures and PDF sheets,
  with undo. For a viewer it changes the view only and is not saved.
- Per door (`51-dwg-3dplus.js`): "Open in 3D" in the door panel: As the drawing,
  Closed, 15°, 30°, 45°, 60°, 75° or Fully open, kept as `o.op` on that door and
  carried into exports. A door's own choice wins over the drawing's.
- Review of Drawings, no new defect found: static scan of all 51 modules
  (no duplicate top-level names, every handler defined, undeclared calls all
  guarded); every door, window, device kind and cable type placed on one sheet
  with every panel, BOQ, SVG, DXF (model, racks, poles) and every PDF sheet
  checked for empty, NaN or undefined values (259 checks); cable lengths
  checked against route + rise + 10%; a tool-by-tool flow (walls with the angle
  lock, doors, windows, rooms, cameras, NVR, cable, tray, measure, zone,
  select, duplicate, delete, 15 undo steps and redo, JSON round trip).
- Health check of the whole app: 121 screens for 7 roles rendered, 691 buttons
  and fields each call a function that exists; QHSE screens included.
- Version v320 in `12-exports.js` and `sw.js`.

**Files:** 12-exports.js, 32-dwg-threed.js, 51-dwg-3dplus.js, sw.js, min/*,
CHANGELOG.md.

**Checks:** 51 new door checks, 259 Drawings review checks, 27 flow checks.
Audit and the v297–v319 regression run as for every version.

**Known limits**
- Not tested on a phone.
- The plan always shows the full door swing; the angle is for 3D and its
  exports only.
- Sliding doors are not animated.
- Still open from earlier versions: Fillet refuses a middle segment of a
  polyline, equipment clearance overlaps are not flagged, door set parts
  cannot be moved one by one, and AutoCAD DWG cannot be written for free.

---

## v319 — 2026-12-13
Five points from William's phone test of v318: access control parts sit on
the real door in 3D, the Break glass tick on a door set works again, walls can
take colours, the length and angle show by the finger while drawing, and an
angle lock stops lines and walls from tilting by mistake. Built on v318: needs
Firestore rules v70 (from v315); v319 changes no rules, adds no library and
changes no saved data.

**Why:** William wrote that readers and access control land in unrealistic
places, that Break glass does not tick, asked for wall colours, for the line
length by the cursor while drawing walls, pipes and cables, and for a way to
avoid unintended slant. He said "ابنِ v319".

**What changed**
- Break glass (`46-dwg-fm200.js`): the v313 Mantrap code cleared the Break
  glass, Light and Fire alarm ticks of every door set when they were turned on.
  `dwGsOnSet` now clears them only on a Mantrap, where they are on by default.
- Door sets on the door (`51-dwg-3dplus.js`, `32-dwg-threed.js`,
  `28-dwg-editor.js`): `dwDoorSetFit` places each part from the door it is
  linked to (or the nearest door within 1 m): entry reader outside on the lock
  side 0.15 m past the jamb at 1.1 m, exit reader / REX / break glass inside in
  0.15 m steps (break glass at 1.2 m), maglock inside at the head of the door,
  door contact at the head. Lock side follows the hinge (`hg`) and swing side
  follows the door. A door set with no door nearby keeps a standard 0.9 m door
  at its own point. The item panel says which door it is fitted on, or offers a
  "Put on <door>" button for the nearest door. Placing a door set within 1 m of a door links it.
- Wall colours (`51-dwg-3dplus.js`, `31-dwg-build.js`, `32-dwg-threed.js`):
  a colour list in the wall panel (RAL 9010, 9016, 7035, 1015, 1013, 7016,
  concrete, brick, block, or any colour), and "Use for all <type>s" /
  "Standard for all <type>s". Colours show in 3D and its exports only; the plan keeps
  its hatches. Glass and separators are never coloured. Kept as `w.col` on the
  wall and `d.wcol` on the drawing; drawings without them look as before.
- Live length (`28-dwg-editor.js`, `31-dwg-build.js`): while drawing a wall,
  cable, tray, measure, zone or CAD line, the label by the point shows the
  segment length, its angle and the running total. On a phone a one-finger drag
  now moves an aim mark 70 px above the finger with the live length, and the
  point is placed where the finger lifts (a plain tap still places at once).
  A "☝ Drag / 👆 Tap" switch turns this off; the choice is kept on the device.
- Typed length (`28-dwg-editor.js`, `33-dwg-mep.js`): cables and trays get a
  Length and ∠ box with → ↑ ← ↓ ✓ buttons, as walls already had.
- Angle lock (`28-dwg-editor.js`, `31-dwg-build.js`, `36-dwg-cad-tools.js`):
  📐 0° / 90° (default), every 45°, every 15°, or Free, in the hint bar of
  walls, cables, trays and CAD lines. It replaces the old "Square routes"
  button and the soft 7–8° snaps. A snap to a wall face or the imported plan is
  projected onto the locked direction, so a snap no longer tilts the line;
  ends, intersections and centres still win. The choice is kept on the device.
- Version v319 in `12-exports.js` and `sw.js`.

**Files:** 12-exports.js, 28-dwg-editor.js, 31-dwg-build.js, 32-dwg-threed.js,
33-dwg-mep.js, 36-dwg-cad-tools.js, 46-dwg-fm200.js, 51-dwg-3dplus.js, sw.js,
min/*, CHANGELOG.md.

**Checks:** 101 new checks (break glass, door fit and links, 3D positions,
wall colours, angle lock and snap projection, typed lengths, live labels,
drag-to-place pointer simulation). Audit and the v297–v318 regression run as
for every version.

**Known limits**
- Not tested on a phone. Drag-to-place is new behaviour: if it feels wrong,
  the switch turns it off.
- The angle lock is now a hard lock and is on by default (0° / 90°). Diagonal
  walls or cables need 45°, 15° or Free first.
- The colour for a wall type is set from a wall's panel ("Use for all"), not
  from drawing settings.
- Door set parts follow the standard heights above; they cannot be moved one
  by one yet.

---

## v318 — 2026-12-13
Three gaps found in the v317 review of Drawings are closed: the PDF can print
front, back and side elevations of the 3D model; the raised floor has one
pedestal count, the same in the BOQ and in 3D; and Fillet and Extend now work
on polylines and arcs, not only straight lines. Built on v317: needs Firestore
rules v70 (from v315); v318 changes no rules, adds no library and changes no
saved data.

**Why:** William asked for a review of Drawings and picked all three gaps:
"أصلح الثلاثة ثم الدليل".

**What changed**
- 3D export (`37-dwg-3d-export.js`): six views (Iso, Top, Front, Back, Right
  side, Left side). The picture (PNG) export offers all six; the file name says
  which view. `dw3xImages` takes a list of views. Three or four pictures print
  as two rows of two.
- PDF export (`29-dwg-export.js`): a new "3D elevations" sheet beside "3D
  views", with front, right, back and left elevations, labelled.
- Raised floor (`33-dwg-mep.js`, `51-dwg-3dplus.js`): one list of pedestal
  points, `dwMepPedNodes`: every tile corner inside the room or on its wall,
  every point where a tile line meets a wall, and the room's corners. The BOQ,
  the data-centre tables and the 3D view all count from it. A 6 × 4 m room with
  600 mm tiles now shows 88 pedestals everywhere (v317: 70 in the BOQ, 77 in
  3D). The BOQ count goes up on drawings that already have a raised floor:
  that is the correction, the drawing itself is unchanged.
- CAD tools (`36-dwg-cad-tools.js`):
  - Fillet joins a line or a polyline's end segment to an arc or a circle,
    two arcs or circles, a line to a polyline's end segment, and rounds a
    polyline's own corner (tap the two segments that meet). Radius 0 trims
    both to where they meet. Circles stay whole, as in AutoCAD. Two straight
    lines still use the v300 code, unchanged.
  - Extend lengthens a polyline whose end (or start) is an arc, round its own
    circle, to the next object it meets. The old "comes later" message is gone.
- Version v318 in `12-exports.js` and `sw.js`.

**Files:** 12-exports.js, 29-dwg-export.js, 33-dwg-mep.js,
36-dwg-cad-tools.js, 37-dwg-3d-export.js, 51-dwg-3dplus.js, sw.js, min/*,
CHANGELOG.md.

**Checks:** 26 new checks for views and pedestals, 24 for Fillet and Extend
(including DXF export and read-back), all pass. Audit and the v297–v317
regression run as for every version.

**Known limits**
- Not tested on a phone. The elevation pictures need WebGL on the phone, as
  the other 3D pictures do.
- Fillet on a polyline needs its first or last segment (or two segments that
  share a corner); a middle segment of a long polyline is refused with a
  message. Fillet between a polyline's arc end and something else is refused.
- Writing DWG is still not possible for free (ODA is paid); export stays DXF.

---

## v317 — 2026-12-13
Drawings in 3D now show real equipment instead of plain blocks, a real
raised floor, and pipes and cables at their true level (ceiling or floor
void). Fire door finish can be chosen. Front, back and side views and a
cut-height slider. Built on v316 (and so on v315): needs Firestore rules
v70; v317 itself changes no rules, adds no library and changes no saved data.

**Why:** William's review: most systems showed plain boxes in 3D, the raised
floor did not show, cables were hard to see, FM-200 pipes run at the ceiling
and branch down into the raised-floor void with no way to draw that, fire
doors come in grey or light beige, and the Data centre tab repeated the gas
pipe and cylinder from Gas suppression.

**What changed**
- New `51-dwg-3dplus.js`, loaded with Drawings after 50 (APP_PARTS last
  `_dw3pReady`, precached in sw.js, build-min and audit lists).
- 3D models for the 95 devices that were blocks (intrusion, fire alarm, PA,
  network, power, lighting, TV, nurse call, BMS, leak, earthing, lightning,
  FTTH, gas detector), each at its usual mounting height: ceiling devices at
  the ceiling, wall devices at their height, floor equipment on the floor,
  air terminals on the roof. Representative shapes, not one maker's product.
- Rack-mount equipment (NVR, switch, ODF, amplifier, UPS, OLT, FTTH ODF)
  goes into the nearest floor rack within 2.5 m, in the highest free U below
  the top U and below the rack's own equipment; with no rack near it sits on
  a wall shelf.
- Raised floor in 3D: a see-through deck, tile joints and pedestals at every
  tile corner. Racks, CRAC, UPS and other floor equipment inside it stand on
  the deck; gas cylinders, spot leak detectors and pits stay on the slab.
- Gas room panel: "Add raised floor" draws a raised-floor zone over the room
  only when tapped (height from the room's void, 600 mm otherwise), once.
- Level of a pipe or cable: "At the ceiling" (as before) or "Under the raised
  floor". On the plan the floor run is dashed. Where a floor pipe meets a
  ceiling pipe the plan shows a riser mark, 3D shows the vertical drop with
  an elbow, the drop length is added to the pipe and an elbow is counted.
  Nozzles on a floor pipe face up unless set otherwise. A typed vertical
  length still wins.
- Gas suppression tab: "Drop pipe into the floor void" tool. Data centre tab:
  "Cable under the raised floor"; its Discharge pipe and Gas cylinder
  shortcuts are removed (they stay in Gas suppression).
- Cables and pipes in 3D are thicker (at least 18 / 20 mm) in their colour.
- Door finish on every door: fire doors default to RAL 7035 light grey;
  RAL 1015 light ivory, RAL 9016 white, wood or any colour can be chosen.
  It shows in 3D and in the fire door set's BOQ line.
- 3D: Front, Back and Side views; the cut button now has a height slider
  (0.3 m to 4 m, 1.2 m as before by default).

**Files touched:** 51-dwg-3dplus.js (new), 01-core.js, 12-exports.js,
32-dwg-threed.js, 33-dwg-mep.js, 47-dwg-routes.js, 50-dwg-gaspipe.js,
app.css, sw.js, build-min.js, audit-package.js, min/*, CHANGELOG.md.

**Checks:** 79 new checks (s317), earlier version checks and the package
audit re-run; see the release notes for the numbers.

**Known limits**
- Not tested on a phone. Large drawings with many devices in 3D may be
  slower on older phones.
- Device models are representative, not a specific maker's product.
- Pedestal count in 3D includes the wall row; the BOQ count is unchanged
  from v313.
- Drop length uses the ceiling and void heights of the room or raised floor;
  type a vertical length on the pipe if site levels differ.

---

## v316 — 2026-12-13
FM-200 / Novec discharge pipe work is now a joined-up system: fittings at
every corner, branch and size change, the accessories that connect the
cylinders, and nozzles that sit on their pipe with a drop and a direction.
Fire-rated door sets for data centre and gas rooms.
Includes v315 (QHSE / ISO). Needs Firestore rules v70, as v315 does; v316
itself changes no rules and adds no library.

**Why:** William tested the v314 red pipes in 3D: corners had no fittings,
some pipe ends stopped short of the nozzles, nozzles hung at the ceiling
above the pipe, one pipe ended open, and nothing connected the cylinder.

**What changed**
- New `50-dwg-gaspipe.js`, loaded with Drawings after 47 (APP_PARTS last
  `_dwGpReady`, precached in sw.js).
- Fittings worked out from the route of each discharge pipe, on the pipe's
  Accessories list (any count can be changed there): 90° and 45° elbows,
  equal and reducing tees where a pipe ends on another, a concentric reducer
  or coupling where two pipes meet end to end, couplings every 6 m of stock
  pipe, caps on open ends, a union (DN50 and below) or a flange pair
  (ASME B16.5 Class 300, above DN50) and riser elbow at the cylinder, a tee
  and drop nipple for each nozzle, hangers by size plus one next to each
  nozzle. Threaded 3000 lb forged steel (ASME B16.11) up to DN50, butt-weld
  ASTM A234 WPB (ASME B16.9) above; galvanised pipe gets galvanised fittings.
  The old "Elbow 90°" and "Discharge hose and check valve" rows per pipe are
  replaced by these.
- Connection accessories for the whole drawing, typed over on the cylinder
  panel: a flexible discharge hose per cylinder; with two or more, a check
  valve each and one manifold; a selector valve per room when one bank
  serves several gas rooms.
- Nozzles: Pendent (down, default), Upright (up) or Sidewall, a drop nipple
  length (150 mm default), shown on the panel with what the nozzle is joined
  to. BOQ rows name the direction. In 3D the nozzle sits on its pipe: a short
  run to it, then the nipple down, up or sideways, with the head at the end.
  Pipes no longer rise to the ceiling at a nozzle.
- Joining: a pipe end within the nozzle's or cylinder's symbol counts as
  joined (shown with a short stub in the plan); a pipe ending on another
  pipe makes a tee (dot in the plan); a nozzle lying on a pipe run is fed by
  a tee. The pipe tool catches nozzles and cylinders from further away and
  snaps onto other pipes; a new pipe ending near a nozzle is joined to it.
  "Join loose pipe ends" on the pipe and nozzle panels moves loose ends onto
  their nozzle or pipe, only when tapped. Open ends, pipes not reaching a
  cylinder and nozzles not joined are listed in the cable checks and the
  room's gas check.
- 3D: tees, caps, the dark flexible hose and union above each cylinder.
- New PDF sheet "Gas pipe fittings" (menu and export list) and Excel sheet
  "Pipe fittings".
- 47: nozzle ends draw no drop of their own; calls `dw3GpFit` after the
  cables. 45: the checks sheet names a nozzle warning by its tag.
- Fire-rated doors (William: data centres usually get fire-rated doors):
  a door or window with a fire rating (EI 30 to EI 180, now with EI 180)
  becomes a fire door set. The door panel adds the standard (EN 1634-1 or
  UL 10C / NFPA 80, shown as 1½ h etc.), steel, timber or glazed leaf, lever
  (EN 179) or panic bar (EN 1125, default on double doors), drop seal
  (default when the door opens into a gas-protected room), vision panel and
  hold-open on alarm. The BOQ lists the door set with frame, hinges (3 per
  leaf, 4 when taller than 2.1 m), closers (EN 1154), a coordinator on double
  doors, intumescent and smoke seals, drop seals, signs, and a release on
  alarm for sliding doors. New PDF sheet "Fire door schedule" and Excel sheet
  "Fire doors"; the door schedule shows the UL rating where chosen. The gas
  room check warns when a door into it is not fire-rated or has no drop
  seal. Only changed values are stored on the door; doors with no rating
  are unchanged. The 3D door look is unchanged.
- The fire door hooks on the Building door panel and door schedule are put
  in place only once those files are loaded, so Drawings still opens when a
  Building file has to be downloaded again after a dropped connection.
- Audit: v316 block (8 checks); v313/v314 checks accept the new last function.

**Known limits**
- Not tested on a phone.
- Fittings and hangers are estimates from the drawn route. Pipe sizes,
  nozzle orifices, the final fittings list and hanger spacing come from the
  maker's certified hydraulic calculation and design manual.
- Branch sizes at nozzle tees are not worked out (the tee is listed at the
  run size).
- Fire door hardware is a typical set; the final set comes from the door
  maker's fire test certificate, which must cover every item fitted.

---

## v315 — 2026-12-13
A QHSE / ISO section: the records an ISO 9001 / 45001 / 14001 auditor asks
for, kept in Girêk, with a readiness dashboard, an open-actions list and an
audit pack you can export as PDF, Word (.docx) or Excel.
Includes v299 to v314. Needs Firestore rules v70.

**Why:** William received an auditor's evidence list (Operations & QC:
requirements and approvals, equipment receipt and installation, testing and
commissioning, changes and defects, handover; HSE: work permits and safe-work
controls, emergency plans, drills, inspections, environmental and
occupational monitoring, incidents and near misses, installation waste) and
asked for reports, records and narratives for it, exported as PDF, Word and
Excel, with all three phases in one version.

**What changed**
- New `48-qhse.js` and `49-qhse-pack.js` (and `min/`), loaded on demand as
  the part "qhse" (`APP_PARTS`, prefetched for users who have the tab).
- New tab "QHSE" (Database group) for admins and for staff given one of the
  two new permissions in Users › Permissions: "🦺 QHSE / ISO" (enter records)
  and "✅ QHSE approve" (approve, close, reopen, delete). Clients never see it.
- 22 record types under the auditor's 12 items: requirement / approval,
  material receipt (MIR), installation inspection, ITP, site acceptance test,
  cable test, calibration register, change request, NCR, punch list,
  handover certificate, permit to work (6 types), risk assessment, method
  statement, toolbox talk, emergency response plan, drill report, inspection
  checklists (8 types), monitoring (noise, dust, lux, heat…, with limits),
  incident / near miss, waste log, and a "not applicable" statement.
  Each has its own reference (REQ-2026-001…), fields, tables with presets,
  up to 6 photos, up to 10 attached files (8 MB each), signatures, and a
  draft → submitted → approved flow with checks (for example a permit
  cannot be approved before close-out, a test with a failed line cannot be
  approved, an expired instrument blocks a test).
- Dashboard: each auditor item red / amber / green with the reason; open
  actions list (open NCRs, expired calibration, permits not closed, overdue
  actions…).
- Exports: each record and each register as PDF, Word or Excel; the ISO
  audit pack (cover, readiness table, open points, index, then every record)
  as PDF, a real Word .docx (headings, tables, photos, signatures, page
  numbers, Arabic right-to-left) or Excel (one sheet per record type).
  New reference prefixes QHS, QHR, QAP.
- `firestore-rules-v70.rules`: new collections `qhse` and `qhseFiles`;
  everything else as v69.
- Files: `48-qhse.js`, `49-qhse-pack.js` (new), `01-core.js`,
  `02-report-engine.js`, `04-reports.js`, `12-exports.js`, `sw.js`,
  `build-min.js`, `audit-package.js`, `firestore-rules-v70.rules`, README.

**Publish order:** 1) rules v70 in Firebase console › Firestore › Rules
(v69 stays as the rollback; with v69 the QHSE tab shows a "rules not
published" notice and the rest of the app works); 2) upload the code;
3) grant the two permissions in Users › Permissions.

**Checks:** new QHSE checks (s315) in the audit, full audit, runtime render
of every tab for 7 roles, hostile-text test.

**Known limits**
- Not tested on a phone.
- Deleting a record keeps its attached-file chunks so the Recycle Bin can
  restore it; `qhseFiles` is not included in backups (size).
- The audit pack shows what is recorded in Girêk; it does not replace the
  auditor's own sampling or certified test reports from makers.

## v314 — 2026-12-13
Red gas discharge pipes you can draw from the cylinder; one gas cylinder;
each cable says its type on the plan and its standard in the BOQ; ELV
conduits in steel or PVC; manholes and handholes; real 3D models for every
gas device, cables and pipes as tubes; a colour for each system.
Includes v299 to v313.

**Why:** William found that gas suppression devices showed as dots in 3D,
that no discharge pipe could be drawn from the cylinder, that the cylinder
was in both Data centre and Gas suppression, and asked for cable types on
every cable, ELV conduits (20, 25 mm and more, steel or PVC), manholes with
standard sizes, and distinct colours.

**What changed**
- New `47-dwg-routes.js` (and `min/`), loaded with Drawings (`APP_PARTS`
  now ends with `_dwRtReady`). It wraps functions of 33, 45 and 46; the
  other files get small hooks.
- Discharge pipe: "━ Discharge pipe (red)" in the Gas suppression and Data
  centre tabs draws red pipe from the cylinder (DN15 to DN100, new DN100).
  Panel: size, schedule 40 or 80, seamless (A106) or galvanised (A53), outside
  diameter, wall, bore and kg/m (ASME B36.10M), a typed length that also
  counts without a scale, and the height in 3D. Tag GP-nnn, 5 % off-cuts.
- One gas cylinder: the Data centre cylinder is hidden from the palette and
  shares its models with "Gas cylinder (FM-200 / Novec 1230)". Old
  cylinders stay, still count, and their panel has a button to change them
  to the gas cylinder (size, tag and links kept). Nothing changes by itself.
- Cables: the plan label shows the type (Cat6 U/UTP, OS2 12C, DN32 Sch 80…),
  with a switch in Layers to hide it. BOQ rows name the standard (ISO/IEC
  11801, TIA-568, IEC 60794, IEC 60331, BS 7629, ASME…). The legend lists
  each type by system.
- Conduits: 7 materials (rigid PVC, flexible PVC, GI, EMT, IMC, flexible
  steel, HDPE duct), Ø16 to Ø110, chosen in the tool and the panel, each with
  its colour and standard. With a material set, the BOQ adds couplers, pull
  boxes (every 30 m or two bends), draw wire, and for HDPE the warning tape
  and end seals. HDPE is buried 0.6 m. A conduit from before v314 has no
  material and keeps its old BOQ.
- Manholes & ducts tab: manhole (4 sizes, 900×900×1200 to 2000×1500×2000)
  and handhole (4 sizes, 300×300×300 to 900×600×900), editable models, cover
  ductile iron / concrete / composite, class A15 to E600 (EN 124), marker
  post. Schedule sheet (PDF, sheet viewer), Excel sheets Manholes, Conduits
  and Gas pipes. Layer ELV-UGR / C-COMM-MHOL.
- 3D: nozzles, detectors, panel, abort, manual release, sounder, sign, relief
  vent, pressure switch, mantrap and any other device without a model get a
  model (no more dots). Cables and gas pipes are tubes with their drops,
  conduits are round, manholes show chamber, collar and cover. "Cables"
  switch in the 3D bar.
- Colours: every system has its own colour (fire alarm red, intrusion
  violet, power orange, FTTH copper, manholes blue…).
- Files: `47-dwg-routes.js` (new), `27-drawings.js`, `28-dwg-editor.js`,
  `29-dwg-export.js`, `32-dwg-threed.js`, `33-dwg-mep.js`, `34-dwg-models.js`,
  `45-dwg-cabling.js`, `46-dwg-fm200.js`, `01-core.js`, `sw.js`,
  `12-exports.js`, `app.css`, `build-min.js`, `audit-package.js`.

**Checks:** 66 new checks (s314), audit, v297–v313 regression.

**Known limits**
- Not tested on a phone.
- Pipe sizes and the final agent quantity still come from the maker's
  certified hydraulic calculation.
- Manhole and handhole sizes are typical precast sizes; check them against
  the operator's or municipality's standard and the road's load class.
- Pull boxes and couplers are estimates.

## v313 — 2026-12-12
Each system draws its own cables; fibre has cores, connectors and polish;
accessories are counted for every link; length, loss and voltage-drop
warnings; FTTH with its loss budget; FM-200 / Novec 1230 rooms; the mantrap.
Includes v299 to v312.

**Why:** William asked for cables by system (power sizes, Cat5e/6/6A/7, fire,
intrusion, fibre simplex/duplex, UPC/APC, SC/LC/FC, pigtails, adapters,
patch panels, RJ45 with boots, FTTH splitters), editable models, pole-to-DC
fibre, FM-200 piping and panel, and the mantrap — all in one version, with
the models list kept inside each drawing (no database rules change).

**What changed**
- New `45-dwg-cabling.js` (and `min/`): the cable tool shows the system, then
  that system's cables (All cables… shows every type). New types: Cat5e
  U/UTP and F/UTP, Cat6 F/UTP, Cat6A U/UTP and outdoor, Cat7 (ISO/IEC 11801
  Class F), OM3, OM5, OS2 loose tube / armoured / ADSS / figure-8, FTTH drop
  G.657, MPO trunk, PH30 / PH120 fire cables, 8-core alarm, RS-485, reader,
  lock and OSDP cables. Fibre: 1 (simplex) to 144 cores, cores in use,
  connector SC/LC/FC/ST/MPO and polish UPC/APC at each end, joints, the
  application (10GBASE-SR/LR, 1000BASE-SX/LX, PON or your own budget).
- Accessories counted per link from what is at each end: RJ45 with boot
  (shielded for F/UTP, 6A, 7), keystone, faceplate, patch panels (summed per
  rack, not counted again when the rack elevation lists them), cords,
  pigtails, adapters, splice sleeves and trays, termination boxes, fast
  connectors, MPO cassettes, closures, surge protector and junction box for
  outdoor camera links, glands and lugs (10 mm² and up), fire-rated clips.
  Every count can be changed or an item added on the link; "Cables,
  accessories and models" (menu) keeps models, names, your own items and your
  own cable types in the drawing, and the values the checks use.
- Warnings (never a block): copper link over 90 m (TIA-568.2-D / ISO/IEC
  11801), fibre loss over the application's budget or reach (IEEE 802.3),
  voltage drop over 5 % (3 % lighting, IEC 60364-5-52), fire alarm without
  fire-resistant cable, a cable not usual for the device.
- FTTH / PON tab: OLT (class B+, C+, N1, N2, E1), ODF, PLC splitter 1:2–1:64,
  FDB, FAT, closure, ATB, ONT; PON loss budget per ONT (fibre, connectors,
  splices, splitters, 3 dB margin, 20 km, split).
- Sheets (PDF, sheet viewer, Excel): cable schedule and accessories, cable
  checks, fibre cores / splicing / patching (TIA-598 colours, port numbers at
  each end), PON loss budget; Excel adds Accessories, Fibre links, Fibre
  cores, Voltage drop, PON budget, Cable checks.
- New `46-dwg-fm200.js`: Gas suppression tab (cylinder, nozzle 180/360°,
  release panel, detectors zone A/B, abort, manual release, sounder, sign,
  pressure relief vent, pressure switch) and agent pipe DN15–DN80 drawn like
  a cable on layer F-PROT-PIPE, with hangers, elbows and discharge hose
  counted. Area kind "Gas-protected room": volume with raised-floor and
  ceiling voids, agent by W = V/S × C/(100−C) with the altitude factor
  (NFPA 2001, ISO 14520), cylinders, nozzles, NOAEL check, what is missing;
  sheet "Gas suppression" and an Excel sheet.
- Mantrap (Access control tab) linked to two door sets: interlock, readers,
  anti-tailgating sensor (also in Intrusion), status lights, intercom, break
  glass, fire-alarm release, fail-safe/secure; "Mantrap interlock schedule"
  sheet and Excel sheet; no double count with the door sets.
- `28-dwg-editor.js`, `29-dwg-export.js`, `41-dwg-racks-elv.js`, `33-dwg-mep.js`
  (a NOTE row in a table runs across the row; fibre and fire cable NCS
  layers), `01-core.js` (Drawings part now ends with 46), `sw.js`, `app.css`,
  `build-min.js`, `audit-package.js`.

**Checks:** 152 new checks (s313), audit, 240 screens × 7 roles (and with the
startup modules only), v297–v312 regression and the tool-bar re-run.

**Known limits**
- Not tested on a phone.
- Agent quantity is a design estimate: pipe sizes, nozzle orifices, the relief
  vent and the final quantity come from the maker's certified hydraulic
  calculation; a door-fan integrity test proves the room.
- Splitter and fibre losses are typical maximum values; measure every link
  (OTDR and power meter) at handover. Voltage drop leaves out reactance.
- A drawing made before v313 shows new accessory lines in its BOQ (counted from
  its cables); nothing in the drawing itself changes.

## v312 — 2026-12-12
The app starts with less to download, Drawings loads when it is first opened,
a drawing tool that hits a problem says so, and the tool in use is easier to
see. Includes v299 to v311.

**Why:** William asked for ways to make Drawings and the whole app faster to
start and clearer to use, and picked items 1, 2, 3 and 5 of the list
(item 4, opening from saved data before the sign-in checks, was not built).

**1. Drawings loads when it is first opened.** The 16 drawing modules
(28 to 43, about 680 KB) are no longer loaded at startup. Opening the Drawings
tab, a drawing, or New drawing shows "Preparing Drawings…" and loads them
once. About 2.5 seconds after startup the app also fetches them quietly in the
background (only for users who can see Drawings), so they are usually ready
before anyone opens the tab, and they stay offline on a new phone.

**2. The report and export makers load when first used.** The code that builds
Excel files, PDF reports, PM/incident manuals, FM-200 forms and the handover
dossier moved from 12-exports.js to a new file, 44-exports-gen.js (about
119 KB). The report screens themselves stay in 12-exports.js and still open
at once. The first export tap loads the new file; it is also fetched in the
background after startup, for every role.

Startup code: 43 files, 2,713 KB → 27 files, 1,919 KB (about 29% less;
compressed about 33% less). If a file cannot be downloaded (no connection),
the app says "Drawings could not be loaded — check the connection and try
again"; trying again downloads only the missing file.

**3. A drawing tool that hits a problem says so.** Choosing a tool and tapping
the plan are guarded: instead of silently doing nothing, the app shows
"⚠ Door hit a problem — your drawing is safe. Try again, or tap Select and
back", redraws the tool bar, hint and panel, and writes the details to the
browser console. Several failures in a row show one message.

**5. Tool sheet and active tool.** Choosing a tool closes any sheet still open
over the drawing. The tool in use has an outline and an underline in the bar.

**Files:** 01-core.js (APP_PARTS, loadPart, needPart, prefetchParts, stubs),
27-drawings.js (waits for Drawings), 28-dwg-editor.js (tool guard, sheet
close), 12-exports.js (generators moved out), **new 44-exports-gen.js** (and
min/44-exports-gen.js), index.html (startup list), sw.js (v312, keeps
44 offline), app.css (active tool), build-min.js, audit-package.js, min/.

No data, no Firestore rules (still v69), no sign-in or permission change, no
new library.

**Checked here (not on a phone):** all 240 screens for 7 roles with only the
startup files loaded; Drawings opens and loads its 16 files in order; the first
export loads only 44; a failed download can be retried without errors;
background loading for admin and client; all 32 tools of the ELV, building
and CAD bars open, take taps and close with no error; v297 to v311 regression
tests.

**Known limits:** the very first Drawings open on a slow connection, before the
background download finishes, waits for the download. Old min/28 to min/43
files are unchanged and still needed on GitHub.

---

## v311 — 2026-12-12
Doors and windows go into walls again. Includes v299 to v310.

**Why:** William reported that with the Door or Window tool, tapping a wall
added nothing and the Wall sheet stayed open.

**Cause:** the CAD Dimension, Radius, Hatch, Insert block and Make block tools
(added in v301) kept their working state under the same name (`E.ot`) as the
Door and Window settings, and cleared it on every change of tool. After that,
choosing Door or Window failed part-way (the sheet stayed on Wall), and a tap
on a wall stopped with an error. Broken since v301.

**Fix:** the CAD tools now keep their state under their own name (`E.cot`).
Nothing else changed: no data, no Firestore rules (still v69), no new library.

**Files:** 38-dwg-cad-objects.js, sw.js and 12-exports.js (v311),
audit-package.js (a check that no other drawing tool uses the Door and Window
settings), min/ rebuilt.

**Checked here (not on a phone):** a room, a door and two windows on it; a
door after using a CAD dimension; door width change; the CAD dimension tools
still work; v297 to v310 regression tests.

---

## v310 — 2026-12-12
Poles and towers for CCTV, network and fibre, with cameras and outdoor boxes
on them, each drawn on its own client sheet, and drawings that hold only
poles. Includes v299 to v309.

**Why:** William details poles for camera, network and fibre systems in
fields and plants, to the client's requirements and to international
standards, and wanted a pole-only export like the rack one.

**New module 43-dwg-poles.js** (must be uploaded, with min/43-dwg-poles.js):
- Pole types: octagonal tapered (EN 40), round conical, round tubular,
  hinged (tilt-down), 3-leg and 4-leg lattice towers (TIA-222-G), and a wall
  bracket. Height, top and base diameter or tower widths, wall thickness,
  steel grade (S275JR / S355JR), hot-dip galvanising (ISO 1461) or paint.
  Typical sizes fill in by height and can be changed.
- Mounted items: cameras linked to the pole sit at their own height on an
  arm (length and thermal / bi-spectrum option per camera); outdoor boxes from
  v309 can be put on a pole at a centre height; lightning air terminal,
  service door, climbing steps or ladder, cable entry.
- Base: plate size and thickness, 4 to 8 J-bolts M16 to M36 with length,
  grout, RCC foundation with size and concrete class, or a slab / wall mount.
  Earthing to IEC 62305: rods, length, target resistance (default 4 ohm),
  conductor, plus the conduit entry.
- Pole sheet (export option "Pole details", 1 or 2 per page): A elevation
  with levels from ±0.000 N.G.L. and callouts, B top view with arm bearings,
  C base plate, D foundation section with earthing, specification, wind load
  estimate and bill of materials, ISO 5455 scale. Two per page puts the
  elevations side by side at one scale.
- Wind and weight figures are an estimate for information only (EN 1991-1-4
  style q = 0.613 v²); the structural design stays with a qualified engineer.
  Warnings when a camera is above the pole top, the base is not wider than
  the top, the plate is too small for the bolts, or the bolts are longer than
  the foundation allows.
- "Poles only" in New drawing (+ button): no plan page, A3.
- BOQ lines per pole (shaft, plate, bolts, foundation concrete, earthing) and
  an Excel "Poles" sheet. 3D shows the pole shape, arms and cameras at the arm end.

**Fixes:**
- v309 cleared a camera's "On pole" choice with a size warning (the box size
  check ran on every item). It now runs on racks and boxes only.
- The "Rack & box details" export option now opens ticked as intended.

**Unchanged:** old square poles (no type picked) keep their fields, BOQ line
and drawings exactly; "Square steel pole (as before)" is the first choice.
All new fields are optional. No new library. Firestore rules unchanged (v69).

**Not checked:** not tested on a phone; wind figures are not a structural check.

**Files:** 43-dwg-poles.js (new), 27-drawings.js, 28-dwg-editor.js,
29-dwg-export.js, 32-dwg-threed.js, 42-dwg-enclosures.js, app.css, index.html,
sw.js (cache `ejaftech-v310`), 12-exports.js (build v310), build-min.js,
audit-package.js (three checks), min/, CHANGELOG.md.

## v309 — 2026-12-12
Racks and outdoor boxes of every kind, each drawn on its own page to ISO
drawing standards, and drawings that hold only racks and boxes. Includes v299 to v308.

**Why:** William asked whether racks can be indoor or outdoor and of any size,
why one rack exported as a tiny picture on the sheet, and for outdoor wall and
pole boxes like the Bargash drawing, plus drawings with only racks or boxes.

**New module 42-dwg-enclosures.js** (must be uploaded):
- Six kinds: floor cabinet, wall cabinet, 2-post and 4-post open frame,
  outdoor 19" cabinet, outdoor box with a mounting plate. Any size in mm
  (20 to 5000), presets for common sizes, U 1 to 60 (19" per EIA-310-E /
  IEC 60297).
- Outdoor details: IP rating (IEC 60529, field `p.ipr` because `p.ip` is the
  IP address), IK rating (IEC 62262), material and thickness, rain canopy, fans
  with thermostat and filter, gland plate with PG/M glands, lock, and pole,
  wall, fence or ground plinth mounting.
- Box layout sheet: devices on DIN rails (TS35, IEC 60715) on the mounting
  plate, with a ready kit.
- Heat check after IEC TR 60890 (walls, sun load, fans through the filter);
  says when fans cannot cool and an air conditioner is needed.
- Detail page per rack or box (export option "Rack & box details", 1 or 4 per
  page): front, side and bottom or top views with mm dimensions (ISO 129-1),
  ISO 5455 scale chosen to fill the page, labelled views (ISO 128-30),
  specification, heat check and bill of materials. When space is left under
  the views, detail D shows the front or mounting plate at a larger scale.
- "Racks & boxes only" in New drawing (+ button): no plan page, A3.
- BOQ and Excel gain the box lines, "Box plates" and "Heat check" sheets.
- 3D shows a box as a box (canopy, pole or wall).

**Unchanged:** old racks keep their BOQ lines and drawings exactly; all new
fields are optional. TIA-606 / TIA-942 labels stay. No new library. Firestore
rules unchanged (v69).

**Files:** 42-dwg-enclosures.js (new), 27-drawings.js, 28-dwg-editor.js,
29-dwg-export.js, 34-dwg-models.js, index.html, sw.js (cache `ejaftech-v309`),
12-exports.js (build v309), build-min.js, audit-package.js (three checks),
min/, CHANGELOG.md.

**Known limits:** not tested on a phone. A 42 U rack prints at 1 : 20 on A3
(choose A2 for 1 : 10). The heat check is an estimate for choosing fans, not
a thermal design.

---

## v308 — 2026-12-12
Long yellow and grey lines across imported AutoCAD plans are gone. Includes v299 to v307.

**Why:** William's imported GCC plan showed pairs of long yellow lines and long
thin grey lines crossing the whole drawing, kilometres past the plan.

**Cause (ours, not the file):** the file has no XLINE or RAY. Some symbols, such
as the speed dome camera block (快球), hold POINT objects. Girêk draws a point as
a small cross, but the cross was scaled together with the block. These camera
blocks are placed at 1000× scale, so each point became a cross about 20 km
long. The grey diagonals were the same thing in the rotated base map block.

**Changed:** a point's cross now has one fixed size on the sheet wherever it
sits; only its position follows the block's scale and rotation. Plans already
imported are fixed too, as soon as v308 is open (the drawing keeps the CAD
objects, and the cross is drawn when the plan is shown).

**Files:** 35-dwg-cad.js, sw.js (cache `ejaftech-v308`), 12-exports.js (build
v308), audit-package.js (one check), min/, CHANGELOG.md.

**Known limits:** two real long lines on the AERIAL PHOTO layer of the GCC file
(about 4.4 km and 1.1 km) are in the file itself and still show; that layer
can be hidden in Layers & view. Checked on the GCC file in the test setup, not
on a phone.

---

## v307 — 2026-12-12
Racks and ELV systems: rack faces, power and space budget, port patching, IP/VLAN/PoE
tables and automatic ELV single-line diagrams. Includes v299 to v306.

**Why:** William asked for the best rack and ELV tools in one final package.

**Changed:**
- **Rack front panels.** Rack elevations (screen, PDF, DXF) draw each unit's real
  face: patch panels, fibre panels, switches and routers with their ports
  (patched ports filled), servers, NVR, UPS, PDU, shelves and blanking panels.
  The 3D rack shows the real port counts too.
- **Rack budget.** Per rack: used and free U (free ranges top to bottom), power
  in W per feed A/B with failover against each PDU's kW, heat in BTU/h, weight
  against the rack's max kg, unit depth against the rack. "Fill free U with
  blanking panels" in one tap.
- **Patching (TIA-606 style labels).** Units get codes per type, top down
  (PP1, SW1, FP1 …; a short unit name wins). Labels read `Rack-Code:NN`.
  A Ports button on each patchable unit opens its port map: patch a device to
  a panel port, a panel port to a switch port, unpatch. A device's panel has
  Patch/Unpatch too. Auto actions: patch every device to the nearest free
  panel port (the rack its drawn cable goes to first), patch-cord panels to
  switches, write the switch name into each device. A panel port takes one
  device and one cord; a switch port one link. The Labels sheet gains a
  "Patched to" column.
- **Network.** IP and VLAN per device and per rack unit, "Fill IPs" by system
  from a first address (skips used ones), checks for duplicate or invalid IPs,
  PoE load per switch against its budget (class 15.4/30/60 W estimates when no
  PoE is typed), NVR channels (auto-number, duplicates, over capacity).
- **ELV single-lines**, drawn from the drawing: CCTV (NVR → switch → cameras),
  access control (controller → doors, with door capacity), fire alarm and
  intrusion (panel → loops/zones, duplicate addresses, loop capacity), PA
  (amplifier → zones, tap load against amplifier W), network (racks by uplink).
- **Four new sheets** in the PDF and as previews from the menu: Rack budget and
  space, Patching and cable schedule, IP/VLAN/PoE and NVR channels, ELV
  single-line diagrams. They are **unticked by default**, so existing exports
  keep the same pages. The Excel export adds Rack budget, Patching, Port map,
  Network, PoE budget, NVR channels and ELV single-line sheets.

**Data:** all new fields are optional and saved inside the drawing as before
(Firestore rules unchanged, still v69): device `p.nvr, p.ch, p.ctrl, p.pnl,
p.amp, p.poe, p.chn, p.drs, p.lpn, p.apw, p.ports, p.poeb` (IP and VLAN were already there); rack
`p.maxkg, p.kw`; unit `ports, sfp, poe, chn, ip, kg, dep, pf`; drawing
`plinks` (patch links). Old drawings open unchanged. No new library.

**Files:** 41-dwg-racks-elv.js (new), 28-dwg-editor.js, 29-dwg-export.js,
33-dwg-mep.js, 34-dwg-models.js, app.css, index.html, sw.js (cache
`ejaftech-v307`), 12-exports.js (build v307), build-min.js, audit-package.js
(four checks), min/, CHANGELOG.md.

**Known limits / not checked:** tested with automated checks only, not on a real
phone. The PDF text drawing step does not run in the tests (page contents are
checked instead). Port faces are drawn for units at least about 1.2 U tall on the
sheet scale; smaller ones show the name only. PoE figures without a typed value
are class estimates, marked "est".

---

## v306 — 2026-12-12
Plan colours, and adding a plan to a drawing that already exists. Includes v299 to v305.

**Why:** after v305 the DWG opened, but the plan showed in grey. That was the
drawing's colour setting ("Grey — devices stand out"), which every drawing
started with. Choosing a plan for a drawing that already existed was also hard
to find: it was only under Drawing settings, as "Replace the background".

**Changed:**
- The DWG/DXF import sheet has a **Colours** choice. It starts on "AutoCAD
  colours, as in the file"; "Grey, so devices stand out" is still there.
- Layers & view has a one-tap switch, "Plan in its own colours", for any
  drawing with a plan, including ones imported before v306.
- **Add a plan** (or **Replace the plan** when there is one) is in the ⋯ menu
  of a drawing card on the Drawings list and in the drawing's own menu, as well
  as in Drawing settings. It takes DWG, DXF, PDF or a picture.
- In Drawing settings the colour choice reads "Original colours (AutoCAD
  colours)".

**Files:** 27-drawings.js, 28-dwg-editor.js, 35-dwg-cad.js, sw.js (cache
`ejaftech-v306`), 12-exports.js (build v306), audit-package.js (two checks),
min/, CHANGELOG.md.

**Known limits:** a drawing made before v306 stays grey until you switch it
(Layers & view, or Drawing settings). Light AutoCAD colours such as yellow (2)
and cyan (4) are shown as they are, so they are pale on the white sheet. PDF
and picture plans keep their grey/colour setting as before. Not yet tried on a
real phone.

---

## v305 — 2026-12-12
The DWG reader is found where a hand upload put it. Includes v299 to v304.

**What happened:** on `main` the reader's files were uploaded into a folder
`Vendor/` (capital V, no `libredwg` inside). The app looked only in
`vendor/libredwg/`, and GitHub Pages treats `Vendor` and `vendor` as different
folders, so every DWG, small or large, failed with "The DWG reader could not
start in this browser". The files themselves were the right v304 files.

**Fixed:**
- The app now looks for the reader in `vendor/libredwg/`, then `vendor/`, then
  `Vendor/libredwg/`, then `Vendor/`, and keeps the first that holds the worker
  for the session. The copy on `main` works as it is, with nothing moved.
- When none of those holds the reader, the message says the files are missing
  and names the folder and the four files, instead of blaming the browser.
- A phone that runs out of memory while reading gets its own message (close
  other apps, or open the file on a computer), and the reading is not tried a
  second time on the page.
- A reader that loads without its 8 MB `libredwg-web.wasm` says so by name.
- Other start-up failures add the browser's own error text to the message, so
  a screenshot shows the cause.
- The service worker keeps the reader in its own cache from any of the four
  folders, and never tries to store a HEAD request.

**Files:** 40-dwg-dwgread.js, sw.js (cache `ejaftech-v305`), 12-exports.js
(build v305), audit-package.js (one new check in 10k), min/, CHANGELOG.md.

**Known limits:** the package still puts the reader in `vendor/libredwg/`,
which stays the tidy place for it. A large plan like the GCC one (12.7 MB)
needs more than 1 GB of memory to read, so it may still stop on a phone; the
SLD (125 KB) is the quick test that the reader starts. Not yet tried on a real
phone.

---

## v304 — 2026-12-12
Fixes from the first real DWG files. Includes v299 to v303.

**Tested on two real DWG files** (both AutoCAD 2018 format):
- **FA-EAF-SLD-R00.dwg** (fire alarm single line diagram, 125 KB): read in
  under a second; 1,341 objects on 13 layers, 9 blocks, 73 block references
  (67 with attributes), 25 hatches, 473 texts. Chinese layer and block names
  and the attribute texts read correctly. Drawn by the app it matches the
  sheet: panels, circuits, legend, notes and title block.
- **GCC 平面图.dwg** (site plan, 12.7 MB): the reader took about 5 seconds and
  the import about 6 more on the build machine; 5,959
  objects (5,345 block references) on 212 layers, 115 blocks, about 520,000
  shapes once the blocks are drawn. Drawn by the app it matches the plan
  (areas, hatches, survey table, legend, title block).

**What changed**
- **The DXF made from a DWG is tidied before import** (new
  `vendor/libredwg/dwg-tidy.js`, Girêk's own code): only HEADER, TABLES,
  BLOCKS and ENTITIES are kept, and group codes lose their padding. The GCC
  plan went from 96 MB to 82 MB of DXF, which brought it under the 90 MB
  import limit; v303 refused it. No kept value is changed or rounded.
- **Chinese, Japanese and Korean names mended.** In a drawing saved with such a
  code page, some names reach Girêk as Latin-1 look-alikes (the GCC plan had
  "ÏÖ³¡ÁÙ½¨" for 现场临建). These are decoded again with the drawing's code
  page. Only runs of two or more such characters that decode cleanly are
  changed; in the GCC plan exactly three names changed, all correctly, and
  German names such as "Stütze" were left alone.
- **Tabs in multi-line text** show as a space (the SLD's control notes had a
  tab after each number, which could show as a box).
- **Girêk's worker code updates with the app.** In v303 `dwg-worker.js` sat in
  the reader's long-lived cache, so a phone would have kept the v303 copy
  after updates. Now only LibreDWG's own two files live there; `dwg-worker.js`
  and `dwg-tidy.js` are in the app shell.

**Files touched:** `vendor/libredwg/dwg-tidy.js` (new), `vendor/libredwg/dwg-worker.js`,
`vendor/libredwg/SOURCE.md`, `40-dwg-dwgread.js`, `27-drawings.js` and
`35-dwg-cad.js` (tab in text), `sw.js`, `audit-package.js` (section 10k),
`README.md`, `12-exports.js` (version).

**Known limits (plainly)**
- **Memory.** A DWG the size of the GCC plan needs a lot of memory: on the build
  machine the reader used about 0.9 GB and the import afterwards about 1.2 to
  1.6 GB. That may be too much for many phones, where the page can reload or
  the import fail. A computer or tablet browser is the safer place for such
  files; small DWGs like the SLD are light.
- **Long lines in the GCC plan.** It has very long lines that run kilometres
  out from the site, so the whole drawing in view shows the site small in the
  middle; zoom in, or untick those layers at import. The lines are in the file
  itself.
- The aerial photo (IMAGE) and 2 OLE objects in the GCC plan are left out, as
  for any DXF; 12,367 objects on paper-space layouts are left out too (model
  space only).
- Both files were AutoCAD 2018 format; older DWG formats and the look on a
  real phone are still untested.

## v303 — 2026-12-12
Opening DWG files directly. Last of the five AutoCAD stages. Includes v299,
v300, v301 and v302. Reading only: export stays DXF, which AutoCAD saves back
as DWG.

**What changed**
- **New module `40-dwg-dwgread.js`** (loaded after `39-dwg-cad-speed.js`).
- **The reader.** A DWG chosen in a drawing's import is turned into DXF by GNU
  LibreDWG, then imported exactly like a DXF: the same import sheet (titled
  "Import DWG"), layers, units, editable objects and limits as v299–v302.
  The reader is the WebAssembly build published on npm as
  `@mlightcad/libredwg-web` 0.9.11, copied unchanged into `vendor/libredwg/`
  (`libredwg-web.js` 110 KB, `libredwg-web.wasm` 7.9 MB, about 2 MB
  compressed in transfer). It reads AutoCAD formats R12 to 2018 (the 2018 format
  is also what later AutoCAD releases save by default).
- **Loaded only when needed.** Nothing in the app loads the reader until a DWG
  is opened. It then runs in a worker, away from the screen, and the worker is
  closed after each file, which frees its memory. The service worker keeps the
  reader in its own cache (`girek-libredwg-0.9.11`), which app updates do not
  delete, so after the first DWG every later one opens offline. It is not in
  the start-up download.
- **Licence.** LibreDWG is GPL-3.0-or-later. `vendor/libredwg/COPYING` holds the
  licence text and `vendor/libredwg/SOURCE.md` says where the files came from,
  their SHA-256 hashes, and where the source code is. The rest of Girêk is not
  changed by this; only the reader files carry the GPL.
- **When it cannot open a file** it says why and offers the DXF way (AutoCAD
  Save As DXF, or the free ODA File Converter): not a DWG; over 80 MB; a format
  newer than 2018; the reader not downloaded yet and no internet; a browser
  that cannot start it; or a file the reader cannot read (with its code). When
  the reader reports small problems in a file it still opens, the import sheet
  says so with the code.
- If the reader module is missing, the old "Save As DXF" advice still shows.

**Files touched:** `40-dwg-dwgread.js` (new), `vendor/libredwg/` (new:
`libredwg-web.js`, `libredwg-web.wasm`, `dwg-worker.js`, `COPYING`,
`SOURCE.md`), `27-drawings.js` (send .dwg to the reader; sheet title and
warning line), `sw.js` (reader cache), `index.html`, `build-min.js`,
`audit-package.js` (section 10k), `README.md`, `12-exports.js` (version).

**Known limits (plainly)**
- **Not yet tried on a real DWG file.** No DWG sample could be reached from the
  build machine, and the reader has no way to write one. What was tested: the
  reader starts in Node and refuses broken files cleanly; the worker, the
  hand-over into the DXF import, every failure message, the offline cache and
  app-update behaviour were tested with stand-ins. The next step is real DWGs
  from different AutoCAD versions.
- Not tried on a phone. The first DWG downloads about 8 MB (about 2 MB over the
  wire); a large DWG needs memory for the file, the reader and the DXF it makes.
- LibreDWG is still marked beta by its authors: some newer objects (for example
  some tables, proxy objects, 3D solids) may be left out or read partly. What it
  reads still meets the DXF import's own limits (blocks, hatches and
  dimensions as in v301).
- A format newer than 2018 is not read; such a file gets a clear message.
- DWG writing is not included. Export DXF and save it as DWG in AutoCAD, or
  convert it with ODA File Converter.

## v302 — 2026-12-11
Speed on large AutoCAD drawings, mostly on the phone. Fourth of the five
AutoCAD stages. Includes v299, v300 and v301. Nothing about how a drawing looks,
prints or exports changes.

**What changed**
- **New module `39-dwg-cad-speed.js`** (loaded after `38-dwg-cad-objects.js`).
- **Tiles.** An imported AutoCAD drawing is drawn on screen in tiles (one for a
  small drawing, up to 12 × 12 for a large one). A tile well outside the screen
  is hidden while you pan and zoom, so the phone paints only what is in view
  (with half a screen to spare on each side).
- **Fine detail.** Shapes smaller than 1/1500 of the drawing are hidden while
  they would be under about one pixel (zoomed right out), and shown again as
  you zoom in. Hatch fills are never hidden this way.
- **Edits.** After a move, copy, erase, text change, undo or redo, only the
  objects that changed are worked out again, and only their tiles are drawn
  again. A layer change, a new block, or more than 3,000 changed objects at
  once still draw everything again, as before.
- **Shorter screen text.** Paths on screen are written in relative steps with a
  step of a millionth of the drawing (never finer than 0.001). Each step is
  taken between rounded points, so nothing drifts.
- **Measured** on a test drawing of 100,000 objects (60,000 lines, 20,000
  polylines, 10,000 texts, 5,000 circles, 5,000 block references) in the build
  machine: one edit went from about 2 seconds (the view worked out again and
  21 MB of screen text written) to about 0.12 seconds; the screen text went
  from 21 MB to 12 MB. A phone is slower than the build machine, so these are
  ratios to expect, not phone times.

**Files touched:** `39-dwg-cad-speed.js` (new), `35-dwg-cad.js` (render and
sync hooks, block signature in the view), `28-dwg-editor.js` (hide off-screen
tiles as the view moves), `app.css` (`.dw-nofine`), `index.html`, `sw.js`,
`build-min.js`, `audit-package.js` (section 10j), `README.md`, `12-exports.js`
(version).

**Known limits (plainly)**
- Opening a large drawing is not faster yet: reading it (in the background) and
  working out every shape once still take the same time; only what follows is
  faster.
- With the whole drawing in view, everything is still drawn except the fine
  detail; the gain there is the shorter screen text.
- Printing and DXF export of a large drawing are unchanged.
- The old kind of background (imported before v299 and not made editable) is
  not tiled.
- Checked in the build machine (24 new checks that compare the tiled, patched
  drawing with a full redraw, plus the audit); not yet on a phone or your real
  drawings.

---

## v301 — 2026-12-11
3D files from the 3D view, a quick way to start a drawing, and AutoCAD
dimensions, hatches and blocks as real objects. Third of the five AutoCAD
stages. Includes v299 and v300.

**What changed**
- **3D export (new module `37-dwg-3d-export.js`), offline, on the phone.** In the
  export sheet a new **3D** tab (shown when the drawing has a scale and walls or
  devices), and **⬇ Export** in the 3D view:
  - **GLB** (glTF 2.0, one file, with colours): opens in Windows 3D Viewer,
    Blender, SketchUp (with its glTF importer), Android and web glTF viewers.
  - **OBJ + MTL** in one zip: Blender, 3ds Max, Rhino, SketchUp, Revit (import).
  - **3D DXF** (3DFACE, AutoCAD R12): opens in AutoCAD at the plan's own
    coordinates, one layer per colour.
  - **PNG picture** of the 3D view (as before) and, in the PDF, a new
    **"3D views"** sheet with a corner view and a top view.
  - Uses the three.js the 3D view already loads; nothing new is downloaded.
- **+ quick-add button:** "📐 New drawing" (for those who may edit drawings)
  opens the Drawings tab and the new-drawing sheet straight away.
- **Dimensions (new module `38-dwg-cad-objects.js`).** Linear, aligned, radius
  and diameter dimensions read from AutoCAD are objects of their own: they move,
  copy, rotate, scale and mirror. Moved or turned they keep AutoCAD's look;
  scaled, mirrored or edited they are drawn here and measure themselves again.
  The panel changes the text (empty = measured value, `<>` = value inside your
  words), the text height and the decimals. New tools on **⋯ More**:
  **Dimension** (three taps; "Linear" button for straight across or up) and
  **Radius / diameter** (tap a circle or arc, then the text spot). They go back
  to AutoCAD as DIMENSION objects, with a DIMSTYLE table.
- **Hatches.** AutoCAD hatches are read with their boundaries (lines, arcs,
  ellipses, bulged polylines, islands) and pattern lines, drawn on screen and on
  paper (solid fills as fills), picked by tapping inside them, and they move,
  turn, scale and mirror. The panel changes the pattern (Solid, ANSI31, ANSI37,
  ANSI32, NET, DOTS, DASH), its scale and angle. New **Hatch** tool: tap inside
  a closed outline; outlines inside it are left clear. They go back to AutoCAD
  the way AutoCAD R12 itself saves a hatch: a block of its lines, or of solid
  strips for a fill.
- **Blocks.** **Make block** from what is picked (name, then base point),
  **Insert block** (any named block of the drawing, with scale and angle),
  **Explode** a block, a dimension, a hatch pattern, or a table kept as read
  into lines, arcs, texts and solids. A block made here is kept in the edits
  and folded into the file on Save.
- Texts kept as read (tables, multileaders, angular and ordinate dimensions)
  can now be exploded; they still cannot be moved as they are.

**Files touched:** `37-dwg-3d-export.js` (new), `38-dwg-cad-objects.js` (new),
`35-dwg-cad.js` (reader for DIMENSION and HATCH, fills, hooks, panel),
`36-dwg-cad-tools.js` (More list, snaps, mirror, trim edges),
`29-dwg-export.js` (3D tab, 3D views sheet, fills on paper, DIMSTYLE),
`32-dwg-threed.js` (Export button), `01-core.js` (+ button), `index.html`,
`sw.js`, `build-min.js`, `audit-package.js` (section 10i), `README.md`,
`12-exports.js` (version).

**Known limits (plainly)**
- 3D: no USDZ, so an iPhone cannot open the model in its own viewer (Quick
  Look); GLB opens in apps on the iPhone. The 3D picture and the PDF's 3D sheet
  need WebGL in the browser; without it they say so. Very large models are cut
  at about one million triangles, and the sheet says when.
- The 3D files were checked on a test model in the build machine (file
  structure, colours, coordinates), not yet opened in Blender or AutoCAD here.
- Angular, arc-length and ordinate dimensions stay as read (erase, re-layer,
  explode only).
- Hatches go back to AutoCAD R12 as a block of lines or solid strips, not as an
  editable HATCH (R12 has none); AutoCAD shows them the same. A spline edge of a
  hatch is followed through its points, not as an exact curve. A very dense
  pattern is shown as its outline.
- A dimension's own style settings (arrows other than a filled arrow, tolerances,
  alternate units) are not read; a dimension drawn here uses a filled arrow and
  the drawing's text size.
- Explode refuses a block stretched unevenly (different X and Y scale), an
  array of more than 400 copies, and a solid fill.
- Tested on test drawings in the build machine (64 new checks, plus the audit);
  not yet on your real drawings or a phone.

---

## v300 — 2026-12-11
The AutoCAD tools that change an object's shape, on the CAD bar of an imported
drawing. Second of the five AutoCAD stages. Includes v299.

**What changed**
- **New module `36-dwg-cad-tools.js`** (loaded after `35-dwg-cad.js`).
- **CAD bar:** ELV · Select · Line · Move · Copy · Trim · Offset · ⋯ More · Layers.
  More holds Rotate, Scale, Mirror, Array, Extend, Fillet, Circle, Erase and the
  layers sheet. The panel for picked objects gains Mirror and Array.
- **Line:** each tap adds a line from the last point, as AutoCAD's LINE does.
  The first point can be typed (X, Y in metres, the drawing's own coordinates);
  after that, a typed length and angle (0° = east, anticlockwise). Ortho button,
  ↶ to take back the last point, Close (3+ points), End. A layer picker in the
  hint bar sets the layer for new objects.
- **Circle:** a centre (tap or typed), then the edge or a typed radius.
- **Trim (quick trim):** tap the part to cut away; it stops where any visible
  object crosses it. Lines, arcs, circles (need two crossings) and polylines,
  including arcs inside a polyline (the arc that stays keeps its exact bulge).
  An object that nothing crosses is erased, and the hint says so.
- **Extend:** tap near an end of a line, an open polyline (straight end) or an
  arc; it grows to the first object in its way.
- **Offset:** type the distance once, tap the object, then the side. Lines,
  circles, arcs, and polylines (arcs inside keep their bulge; corners meet).
- **Mirror:** pick, tap two points of the mirror line (or type its angle).
  Originals kept by default ("Erase originals" switch). Texts stay readable
  (AutoCAD's MIRRTEXT 0). Arcs, ellipses and blocks mirror correctly.
- **Array:** rows and columns (counts and spacings) or round a centre
  (count and angle to fill, then tap the centre). At most 5,000 new objects
  at once.
- **Fillet:** two lines, a typed radius; 0 makes a sharp corner. Tap each line
  on the part to keep.
- **Precise snaps** for every CAD tool, also Move/Copy/Rotate: end, middle,
  centre, quadrant, crossing, perpendicular, insertion point and nearest, each
  with AutoCAD's mark and a word beside it.
- Everything goes into the same edit list as v299 (`d.cad`), so Undo, Save, the
  fold into the file and the DXF export work unchanged: new lines, arcs,
  circles and polylines go back to AutoCAD as themselves.

**Files touched:** `36-dwg-cad-tools.js` (new), `35-dwg-cad.js` (hooks, new bar,
snaps), `app.css` (v300 section), `index.html`, `sw.js`, `build-min.js`,
`audit-package.js` (section 10h), `README.md`, `12-exports.js` (version).

**Known limits (plainly)**
- Fillet joins two lines only (not polylines or arcs yet). Extend does not
  lengthen a polyline whose end segment is an arc, or a circle.
- Offset of a polyline with very tight arcs can refuse ("distance too large");
  it does not clean up self-crossings the way AutoCAD does.
- Trim and Extend use every visible object as a cutting edge (AutoCAD's quick
  mode); there is no "pick the cutting edges first" mode. Texts, dimensions and
  hatches do not act as edges.
- Snap marks follow the pointer only with a mouse. On a phone the snap is
  applied where the finger lifts, so zoom in for small details.
- Dimensions, hatches and blocks as editable objects are v301; speed on very
  large files is v302; DWG reading is v303 (waits for your yes on the package).
- Tested on a test drawing in the build machine (44 checks) and the audit; not
  yet on your real drawings or a phone.

---

## v299 — 2026-12-11
An imported AutoCAD drawing (DXF) can now be edited object by object, and goes
back to AutoCAD with its own layers and blocks. First of the five AutoCAD stages.

**What changed**
- **Every object kept:** a new reader (`35-dwg-cad.js`, runs in a Web Worker)
  keeps each LINE, LWPOLYLINE/POLYLINE (with arcs/bulges and width), CIRCLE, ARC,
  ELLIPSE, SPLINE, TEXT, MTEXT, POINT, SOLID/TRACE/3DFACE, LEADER, INSERT (with
  attributes and arrays), and each block's contents and base point, with its
  layer, colour (ACI and true colour), line type and text style. DIMENSION,
  HATCH, TABLE and other objects are kept as read and shown (a dimension as the
  block AutoCAD drew it).
- **Import:** the DXF import has a new tick, "Editable in CAD" (on by default).
  The objects are stored compressed in the same chunked file store as before.
  A drawing too big for this (over 20 MB compressed, or cut by the reader) falls
  back to the old outline import, and says so.
- **CAD tool bar:** a new "✎ CAD" button on the ELV and Build bars (and in the
  ⋯ menu) opens Select, Move, Copy, Rotate, Scale, Erase and Layers.
  Tap to pick, "Area" to drag a window (left→right inside, right→left touching),
  "All", Ctrl+A, Delete, Esc, Enter. Move/Copy/Rotate/Scale take a base point
  (snaps to the drawing's own points and walls) or typed X/Y, angle or factor.
  Double-tap a text to change its words. The panel changes layer, colour, text,
  height, angle and block attributes. Undo/redo work as for the rest.
- **AutoCAD layers:** show/hide, lock (seen, not pickable), colour, line type,
  rename, new layer, delete an empty layer, "Pick all" on a layer.
- **How edits are kept:** as a short list inside the drawing (`d.cad`: deleted,
  changed, added, layer changes), a few bytes per edit. When that list passes
  120 KB, Save folds it into a new copy of the file and Undo restarts from there;
  the old file is deleted once the save succeeds and no other drawing uses it.
  A background imported before v299 can be made editable once (outlines become
  polylines, texts stay texts; arcs and blocks are not recovered from those).
- **DXF export:** an editable background goes back object by object: lines,
  polylines with bulges, circles, arcs, texts with style/alignment/width factor,
  blocks with base point, attributes (ATTDEF/ATTRIB), arrays, points, solids, the
  layer table with colour, line type and lock, and the text styles. A hidden
  layer is left out, as before. Checked by reading the exported file back.
- **Fix:** background texts of an older (outline) background were written to the
  DXF at 72% of their height; they now keep their height.

**Files touched**
- New `35-dwg-cad.js`. `27-drawings.js` (import tick, loading), `28-dwg-editor.js`
  (CAD bar, pointer, panel, save, menu, layers), `29-dwg-export.js` (styles, block
  base points and flags, layer lock flag, editable background, text height fix),
  `31-dwg-build.js` (CAD button on the Build bar), `app.css` (v299 section),
  `index.html`, `sw.js`, `build-min.js`, `audit-package.js` (module list, 10g),
  `README.md`, `12-exports.js` (version), `min/` (rebuilt).

**Known limits (what this stage did not reach)**
- Dimensions, hatches and tables can be erased, re-layered and re-coloured, but
  not moved or edited yet (a hint says so); hatches are not drawn on screen and
  are not written to the DXF. Real dimension, hatch and block objects are v301.
- Trim, Extend, Offset, Mirror, Array, Fillet and typed-length drawing are v300.
- The export is DXF R12, which every CAD program opens, so: ellipses, splines and
  leaders go back as polylines; multiline text as one TEXT per line (formatting
  dropped); true colour as the nearest AutoCAD colour; a dimension as an INSERT
  of the block AutoCAD drew (its `*D` name becomes `_D…`); layer and block names
  keep only A–Z, 0–9, `_ - $` (e.g. "Défaut" becomes "D_FAUT"), up to 31 letters.
- Hide is per device (as before) and decides what the export includes.
- Big files: drawing on the phone is not yet tuned for very large drawings; that
  is v302. Reading DWG is v303 and needs William's yes on the package first.
- Tested with hand-written DXF files covering each object kind (49 checks in the
  test scenario) and the app's own checks; not yet on William's real drawings
  or on a phone.
- Includes v296, v297 and v298, which are not on `main` yet. Upload this package
  in place of those.

---

## v298 — 2026-12-11
This Device now appears once, as its own Settings tab.

**What changed**
- **Duplicate removed:** Settings → Technical Classifications no longer has a
  "This Device" pill. The same panel (app update, palette, dark mode, glare,
  notifications, offline readiness) stays in its own Settings tab, This Device,
  which every staff role already has (IT, employee, HR, support, admin, owner).
  The client portal never had either.
- **Old choice handled:** a phone that last opened the pill opens Work Types.
- **Audit:** new section 10f checks that the pill stays gone, the tab still shows
  the panel and every staff role keeps the tab.

**Files touched**
- `07-instructions.js` (pill, its branch and comments), `audit-package.js` (10f),
  `sw.js` and `12-exports.js` (version), `min/` (rebuilt).

**Known limits**
- Includes v296 and v297, which are not on `main` yet. Upload this package
  instead of those two.

## v297 — 2026-12-11
Real-size equipment in Drawings (2D, BOQ, DXF, 3D), and a review of the AutoCAD round trip.

**What changed**
- **New module `34-dwg-models.js`** (loads after `33-dwg-mep.js`; added to
  `index.html`, `sw.js`, `build-min.js`, `audit-package.js`, README).
- **Size catalogue `DW_MODEL`** with typical sizes and weights:
  - generators by kVA, 20 to 2000 kVA (canopy; 2000 kVA is a 40 ft container);
  - oil transformers, 250 to 1600 kVA;
  - UPS, 10 to 400 kVA;
  - MDB (1 to 5 sections of 800 mm), SMDB, MCC, ATS (floor or wall);
  - DB (12/24/36-way wall boxes or a 48-way floor board);
  - floor PDU and STS cabinets;
  - in-row and perimeter cooling;
  - gas suppression cylinders;
  - tripod turnstile, speed gate, full-height turnstile;
  - barriers with 3 to 6 m booms.

  A generator, transformer or UPS takes its size from its kVA rating (cooling
  from its kW) unless one is picked. Each item can also be set to a custom size
  or to "Symbol only".
  - Fields: `p.sz` (option id, "" = auto, "c" = custom, "sym" = symbol only),
    `p.mw / p.md / p.mh` (mm), `p.kg`, `p.noclr`.
- **Plan (2D).** On a scaled drawing, sized equipment is drawn at its true
  footprint:
  - the heavy edge is its front;
  - the tag and size go inside when they fit;
  - the maintenance clearance is a dashed outline, e.g. a generator has 1.5 m
    in front and 1 m behind and at the sides, and a board has 1 m in front.
    Each item can hide its clearance.
  - Wall items (DB, wall ATS), unscaled drawings, the legend and icons keep the
    symbol.
  - Hit test, selection ring and rotate handle use the footprint. New
    `dwFoot(it,d)` in `27-drawings.js` covers racks and sized equipment.
- **Properties.** A new "Size and weight" section has the size picker, custom
  L/W/H/kg fields, the clearance toggle, and a note that sizes are typical and
  the maker's data sheet decides.
- **BOQ and Excel.**
  - BOQ rows carry the size and weight, e.g. "Generator, 180 kVA — L 3,800 ×
    W 1,300 × H 2,000 mm, about 3,200 kg".
  - The device schedule gains "Size (mm)" and "Weight (kg)" columns. They are
    dropped when empty.
- **DXF.** Sized equipment is written at its footprint, not as a symbol block.
  The clearance goes on its own layer (`<layer>-CLR`, linetype `GRK_CLEARANCE`).
- **3D.** Models are drawn in code from shared geometries and materials:
  - generator: canopy, doors, louvres, silencer, stack;
  - transformer: fins, conservator, bushings;
  - UPS and board sections: doors, meters, lamps, display;
  - cooling: in-row and perimeter;
  - gas cylinder, turnstiles (three kinds), and a barrier with a striped boom;
  - rack: glass door, equipment from its elevation, A/B PDUs;
  - cameras: bullet and ANPR on brackets, dome, PTZ on an arm, fisheye;
  - readers, exit buttons, break glass, keypads, call points, maglocks and door
    contacts, including those of door sets.
- **AutoCAD round trip (review).**
  - What already worked: DXF import (ASCII, every version) as a background,
    with layers, texts, blocks (exploded), arcs, splines and dimensions; hatches are
    left out. You can hide layers, snap to the background, draw over it, and
    export PDF, picture or DXF.
  - Changed:
    - DXF export now offers "The whole drawing" by default when the background
      is a DXF. This keeps the original layer names (no `BG-` prefix) and
      coordinates, and leaves out background layers hidden in the editor. NCS
      renaming no longer touches background layers.
    - "Only what you added" is the old overlay export.
    - The notes now say how to get a DWG (Save As in AutoCAD), and the DWG
      import sheet names the free ODA File Converter.
- **Audit section 10e** checks:
  - footprint size and clearance;
  - symbols kept for wall items, unscaled drawings and the legend;
  - BOQ size, DXF layer and 3D builders present.

  Markers were added for both features.

**Files touched**
- `34-dwg-models.js` (new)
- `27-drawings.js`, `28-dwg-editor.js`, `29-dwg-export.js`, `32-dwg-threed.js`
- `index.html`, `sw.js`, `build-min.js`, `audit-package.js`, `12-exports.js`
- `README.md`, `CHANGELOG.md`, `min/`

**Known limits**
- Sizes are typical figures for planning, not any maker's data.
- DWG cannot be read or written in the app (closed format, no offline
  converter). Save as DXF in AutoCAD, or use the free ODA File Converter on a
  computer, then save the exported DXF back as DWG in AutoCAD.
- After import, the DXF is a locked background: its lines cannot be moved or
  deleted one by one, only hidden by layer. Blocks and dimensions come back as
  plain lines and texts; hatches are not carried; binary DXF is not read.
- 3D models were checked with a stub of three.js, not in a browser. Their look
  on a phone needs a real device.
- Clearance overlaps with walls or other equipment are not flagged yet.

---

## v296 — 2026-12-11
Fixes a new drawing showing twice.

**What changed**
- **One new drawing, one card.** Creating a drawing showed it twice in the
  Drawings list (two identical cards, same time). Firestore shows a write to
  this device before `fbSave()` returns, so the live listener had already put
  the new drawing in `state.drawings`, and `dwNewCreate` pushed it in again.
  The copy stayed until the next change to any drawing. Only one record was
  saved; the second card was in the list on the phone only.
  - New `dwStatePut(col, rec)` puts a saved record in its list by id. Used by
    New drawing, Duplicate drawing, and "Create devices in Assets" (devices had
    the same slip).
  - Create can no longer run twice from a double tap while the first save is
    out (`window._dwCreating`; the button is disabled meanwhile).
  - Same slip fixed in renaming an employee's entry permissions
    (`09-tasks-requests.js`).
- **Audit section 10d**: no saved record is pushed into a live-synced list
  (49 lists read from `SYNC_SUBS`), Create tapped twice saves once, and a record
  the listener already shows is not added again. These fail on v295.

**Files touched**
`27-drawings.js`, `28-dwg-editor.js`, `09-tasks-requests.js`, `audit-package.js`,
`sw.js`, `12-exports.js` (version), `CHANGELOG.md`, all of `min/` (rebuilt).

**Known limits**
- A drawing that was really saved twice before v296 (a double tap) stays as
  two records; delete one from its ⋯ menu. A card shown twice only on the
  phone is gone after the app reloads.
- Not tried on a phone in this version.

## v295 — 2026-12-11
Fixes two problems found in v294 after it went live.

**What changed**
- **No empty MEP sheets in the PDF.** v294 added the Riser diagram and the Data
  centre schedule to the PDF of any drawing that had a rack, so a camera drawing
  with one NVR rack printed two pages with nothing useful on them (one only
  saying "No cooling units on the drawing").
  - The Data centre schedule now prints only when the drawing has a data-centre
    design: cooling units, a data-centre UPS, a raised floor, hot or cold
    aisles, or a rack given a design kW or PDU ratings. Generators and
    transformers alone still list in it (UPS, generators and transformers),
    without the rack and cooling sections.
  - The "No cooling units" check runs only in a data-centre design.
  - The Riser diagram prints when the project has power boards (any floor), or
    racks on more than one floor. A column nothing fills (Power, or IT/ELV) is
    left out of the sheet.
  - The same rule holds for the export panel's ticks, the editor menu and the
    Excel "Data centre" sheet.
- **Tool names are never cut** ("Meas…" in the ELV bar after Tray was added,
  "Wind…" in the Build bar since v293), on a 360 px phone with large text.
  `dwTbFit()` runs after every fill of the tool bar and on resize: all names
  step down together (to 78% at most); if a name still does not fit, the
  buttons take the width their names need and the bar scrolls sideways
  (`.dw-tools.fit-scroll`).
- **Audit section 10c** (`audit-package.js`): checks that the tool bar is refitted
  wherever it is filled and on resize, that the scroll fallback exists, and that
  an ELV drawing with only an NVR rack prints no MEP sheet while a drawing with
  cooling or a DB still gets its sheets. It also prints a width estimate of the
  names at 360 px (normal and large text). The same checks fail on v294.
- **This file**, and an audit check that the current version has an entry here.

**Files touched**
`33-dwg-mep.js`, `28-dwg-editor.js`, `app.css`, `audit-package.js`, `sw.js`,
`12-exports.js` (version), `README.md`, `CHANGELOG.md` (new), and all of `min/`
(rebuilt).

**Known limits**
- The tool-name check estimates text widths from a table; it is not a browser.
  The fix itself measures the real widths on the phone.
- Not looked at on a real phone in this version: the shrunken names and the
  scrolling bar.

## v294 — 2026-12-11
MEP in the drawings: power and lighting, containment, data centre, and the
single-line and riser sheets.

**What changed**
- **Power and lighting (system "pwr"/"lit")**: boards (MDB, SMDB, DB, MCC, ATS,
  generator, transformer, data-centre UPS, PDU, STS), sockets, isolators, fan coils,
  motors, EV chargers, lights and switches. Each device is fed from a board circuit; a board gets a
  load schedule with circuit numbers, L1/L2/L3 balance, demand, current and an
  indicative breaker and cable. "Number circuits" fills the circuits automatically.
- **Containment**: a Tray tool for cable tray, ladder, trunking, conduit and
  basket, with sizes, level, service and a divider; fill % from the cables put
  in it (and an auto-find that puts each cable in the containment it follows);
  fittings and lengths in the BOQ; trays in the 3D view.
- **Data centre**: raised floor (tile size, floor height, tile, cut-tile and
  pedestal counts), hot and cold aisles with containment, rack design kW and
  PDU A/B with checks, cooling kW with N / N+1, UPS loading.
- **New systems**: MATV / IPTV, nurse call, BMS, leak detection, earthing and
  lightning protection.
- **Sheets** (PDF, and one at a time from the editor): load schedules,
  single-line diagram, riser diagram, containment schedule, data centre schedule.
- **DXF**: an option for AIA / NCS layer names (E-POWR-PANL, E-CABL-TRAY,
  T-EQPM-AISL-HOT …). **Excel**: six MEP sheets; the Devices sheet gains
  "Board / circuit" and "Load (W)". **BOQ**: breakers, tray and fittings, raised floor.

**Files touched**
`33-dwg-mep.js` (new), `27-drawings.js`, `28-dwg-editor.js`, `29-dwg-export.js`,
`32-dwg-threed.js`, `app.css`, `index.html`, `sw.js`, `12-exports.js`,
`audit-package.js`, `build-min.js`, `README.md`, all of `min/`.
Firestore rules unchanged (v69); a drawing's trays are saved inside the drawing.

**Known limits**
- Breaker and cable sizes are indicative, not a design calculation.
- The NCS layer names were not checked against the official NCS list.
- The sheets were not looked at on a screen or on paper when v294 was built.
- Found after release, fixed in v295: two empty MEP pages in the PDF of an ELV
  drawing with a rack; "Measure" cut to "Meas…" in the tool bar on a 360 px phone
  with large text.
