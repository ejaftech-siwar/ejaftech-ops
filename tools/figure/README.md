# A lifelike person for the 3D walk: where the work stands

Written 2026-12-29 at the hand-over. **No file of the app has changed**: `main` is v369 and this branch only adds this folder. The next version is v370.

## What was asked
On the phone the person of v368 (modules 115 and 116) looked unreal and unlike the one it stands for. Asked for: a figure that looks real and like them, more choices for hair, beard, head and so on, and vehicles that look more real, with more choices.

## What was found
The figure of v368 is made of simple shapes worked out in `115-dwg-me.js`. No tuning makes a face out of that. A human mesh does:

- npm package `ara3d-data` 1.4.0 (sha256 of the tarball `31493adf286a733f5c066eef152b1ce3c6e616f2e6a99041e69ab7a33caabb1e`): the MakeHuman body, 1037 shapes (face, body, blink), skins, eyes, brows, lashes, hair, clothes and shoes. Its `assets/LICENSE.txt` says CC0 1.0 for these; the motion capture has terms of its own and is not needed. Only the data is used, none of its code.
- Lengths are in decimetres; x to the left, y up, z to the front. The app has x to the front, y to the left, z up, in metres (`AX` in `fig.py`).
- A pack is gzip, then `MHP1`, the length of a JSON header, the header, the arrays. In `targets.pack` places and moves are both kept as differences along the list (`tg` in `mh.py`).

## What these scripts do
Python 3.13 with `bpy` 5.3.1, `scipy`, `pillow`, `opencv-python-headless`, `mediapipe` 1.5.0 (needs `libegl1`, `libgles2`). Set `FIG_DATA` to the package's `assets` folder and `FIG_WORK` to a work folder outside the repository. `face_landmarker.task` of MediaPipe goes there as `fl.task`.

| Script | Does | State |
| --- | --- | --- |
| `mh.py`, `view.py` | read the packs; draw a picture with Blender | work |
| `front.py`, `corr.py`, `lm.py` | draw the plain head, find 478 points of a face on it and in photos, tie them to the mesh | work, 5 points without a place |
| `fit.py` | finds the face shapes, 104 sliders, that match the points in several photos at once | works; about 1.7 to 2.4 mm off, depth is a guess |
| `compare.py` | photo and fitted head side by side | works |
| `outfits.py`, `hair_shoes.py` | pictures of clothes, hair and shoes to choose from | work |
| `fig.py`, `rest_pose.py` | puts the body and any clothes into the pose the app starts from, arms down, by the bones | works; elbows, armpits and hands to be looked at close by |

Run anything that reads photos without a network (`unshare -n`), since MediaPipe has a privacy notice about usage data.

## Privacy: must hold
- The repository is public and so is the app. No photo of a person, no picture made from one, no face values worked out from one and no name of the person goes into it, in any branch.
- The app gets an ordinary face as its first one. The person's own values reach only their phone, for example as a short code pasted in "My character", and stay in `localStorage` there like the rest (`girek-walker`).

## What is left
1. **Bake one file for the app** (about 1 to 2 MB, loaded only when the figure is first drawn, kept for use without a signal): head, neck, arms, hands; the face shapes worth a slider; clothes; shoes; small textures (skin, denim and cloth, 512 px). Fold the 163 bones into the 17 of `ME_BN`, three to a point; `mePose` bends two now.
2. **Clothes**: `male_casualsuit06` (T-shirt, jeans), `01` or `03` (long shirt), `05` (jacket), `worksuit01` (dungarees), each to be split into its parts; take the MakeHuman marks off. The vest (quilted, work, reflective) has no ready model: make it from the trunk of the T-shirt, moved outwards, with collar, zip, quilting. Keep the 13 colours, the EJAF logo on chest and back, the name.
3. **Hair**: strips that grow from the scalp of the mesh, with many cuts: swept up with faded sides, combed back, side parting, crop, buzz, curly, medium, long, tied, receding, shaved. The sides are painted into the skin. Ready hair of the package is a second choice (`short01`, `short04` look best).
4. **Beard**: painted stubble with short strips: full, long, short, stubble, goatee, moustache, chin strap, none; length and thickness.
5. **More choices**: face sliders in groups (head, jaw, chin, cheeks, nose, mouth, eyes, brows, ears), some ready faces, eye colour, brow shape, build, skin tone, glasses (kinds and tints), a helmet without the peak on top and with a close chin strap.
6. **Likeness**: tune the fitted values once hair and beard are on, against the photos, then hand over the code in private.
7. **Vehicles** (modules 117 to 119): bodies with rounder forms and even gaps, real lamps, grilles, tyres and rims, a cabin with seats and dashboard; more kinds, finishes (plain, metallic, matt), rims, tints, roof racks, company lettering. The generic shapes stay: no maker's marks.
8. Must go on working: walking, pressing, sitting at the wheel, blinking, the four views, the picture in "My character", what the drawing's cameras see, both quality levels, the saved choices of v368.
9. Then the usual: CHANGELOG entry, `node build-min.js`, `node audit-package.js`, browser checks (`tests/browser-test.mjs`), one pull request, **no merge before the owner approves**. Not tried on a real phone: say so.

Leave this folder out of the pull request, or keep it: it is not loaded by the app.
