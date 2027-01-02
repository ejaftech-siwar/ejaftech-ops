# Girêk: rules for every Claude session

Girêk is a web app in plain JavaScript (no framework). This repository is public, and GitHub Pages publishes `main`:
**a merge puts the app on everybody's phone at once.**

## Rules of the owner
- Answer in Arabic. The texts of the app itself are in English.
- Never merge, and never turn on auto-merge, before the owner has agreed to that pull request in their own words. Say when the approval is needed.
- Nothing private in the repository, on any branch, in a commit message or in a pull request: no photo of a person, no measures of a face, no name of a person, no real project or client. Invent the data of tests.
- Complete, professional work, not a simplified version of it. The owner uses the app on a large Android phone: look at every new screen at 402 px width.
- Never invent a figure. A value of a standard or of a maker needs a source, named in `CHANGELOG.md`; without one the field stays empty.
- Drawings that people have saved open and count as before, except for what `CHANGELOG.md` names.
- One session changes the code at a time.

## The way of a version
1. Read the newest commit on `main`, the first entry of `CHANGELOG.md` and `README.md` (what each file does).
2. Change the readable files `NN-name.js`, never `min/`. For a new version set the number in the places the audit names.
3. Write the entry in `CHANGELOG.md`: why, what, where the figures come from, known limits.
4. `node build-min.js`, then `node audit-package.js` (0 failed), then `node tests/browser-test.mjs`.
5. For changes in the drawing part: `node tests/tools/old-drawings.cjs` and `node tests/tools/tap-through.cjs win obj` (all parts before a release).
6. Open one pull request. Say in it what was not tried, for example on a real phone.

## Getting the checks to run
- They need `terser@5`, `three@0.149.0` and Playwright. Install them outside the repository and set `NODE_PATH` to that `node_modules` (and to `npm root -g` where Playwright is installed globally).
- **Without three.js the checks in 3D are left out without a word.** `node tests/tools/checks.cjs tests/checks-v377.cjs` must say 66 passed.
- Never skip or weaken a check to make it pass. When an expected value has to change, say so in the pull request.

## Known traps
- All modules share one global scope: a `const` or `let` name may stand in one file only.
- Two functions of one name do not fail: the one of the later file silently takes the place of the other. Look a new name up in all files first (`grep -n "function name\b" [0-9]*.js`).
- `build-min.js` does not check the syntax: run `node --check` on the file first.
- In `onclick="..."` only functions that are global can be called.
- On a phone a field reports its value in the middle of the tap on the next button. A window that draws itself anew at that moment uses `uiHeld` and `uiPatch` (`01-core.js`, example: `svAgain` in `158`), and no button that somebody may use is switched off without a word.
- A window of the drawings (`dwSheet`) has its head, its body (`.dw-body`) and its foot (`.dw-ft`) directly in it, or all three in one box. Otherwise it does not roll and its buttons leave the screen. In a test, `scrollIntoView` and `click()` reach what no finger reaches: use `gkReach()` (`tests/tools/reach.js`).
- A new kind of panel or window has to be added to the lists in `tests/tools/tap-through.js`, or it is not tapped.
