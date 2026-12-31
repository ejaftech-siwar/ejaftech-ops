# A lifelike person for the 3D walk: where the work stands

The figure is in the app since v372: `129-dwg-figure.js` draws it, `130-dwg-me-panel.js` is its window, `models/figure.bin` its data. This folder makes that file and is not loaded by the app.

## What was found
The figure of v368 is made of simple shapes worked out in `115-dwg-me.js`. No tuning makes a face out of that. A human mesh does:

- npm package `ara3d-data` 1.4.0 (sha256 of the tarball `31493adf286a733f5c066eef152b1ce3c6e616f2e6a99041e69ab7a33caabb1e`): the MakeHuman body, 1037 shapes (face, body, blink), skins, eyes, brows, lashes, hair, clothes and shoes. Its `assets/LICENSE.txt` says CC0 1.0 for these; the motion capture has terms of its own and is not needed. Only the data is used, none of its code.
- Lengths are in decimetres; x to the left, y up, z to the front. The app has x to the front, y to the left, z up, in metres (`AX` in `fig.py`).
- A pack is gzip, then `MHP1`, the length of a JSON header, the header, the arrays. In `targets.pack` places and moves are both kept as differences along the list (`tg` in `mh.py`).

## What these scripts do
Python 3.13 with `bpy` 5.3.1, `scipy`, `pillow`, `opencv-python-headless`, `mediapipe` 1.5.0 (needs `libegl1`, `libgles2`). Set `FIG_DATA` to the package's `assets` folder and `FIG_WORK` to a work folder outside the repository. `face_landmarker.task` of MediaPipe goes there as `fl.task`.

| Script | Does | State |
| --- | --- | --- |
| `bake.py`, `vest.py` | make `models/figure.bin`: head with its face shapes, arms, clothes, vest, shoes, eyes, hair, small pictures. After a new one: a new `FIG_CACHE` in `sw.js`, and both in `tests/checks-v372.cjs` | work |
| `mh.py`, `view.py` | read the packs; draw a picture with Blender | work |
| `front.py`, `corr.py`, `lm.py` | draw the plain head, find 478 points of a face on it and in photos, tie them to the mesh | work, 5 points without a place |
| `fit.py` | finds the face shapes, 104 sliders, that match the points in several photos at once | works; about 1.7 to 2.4 mm off, depth is a guess |
| `compare.py` | photo and fitted head side by side | works |
| `outfits.py`, `hair_shoes.py` | pictures of clothes, hair and shoes to choose from | work |
| `facenet.py`, `tflread.py` | make `models/face.bin` from three networks of MediaPipe (npm `@mediapipe/face_mesh` 0.4.1633559619 and `@mediapipe/selfie_segmentation` 0.1.1675465747, Apache License 2.0, text in `models/LICENSE-face.txt`) and `marks.json` | work |
| `fig.py`, `rest_pose.py` | puts the body and any clothes into the pose the app starts from, arms down, by the bones | works; elbows, armpits and hands to be looked at close by |

Run anything that reads photos without a network (`unshare -n`), since MediaPipe has a privacy notice about usage data.

## `marks.json`: where the 468 marks of the networks lie on the plain head
`t` the triangle of the head, `b` how much of its three corners, `m` the mark of the other side, `e` how far off it is, in mm. Found with 56 pictures of eight invented heads, each from seven sides (straight, 22 and 42 degrees to both sides, from above and below), drawn from the figure with Blender: the networks put their marks on them; for each mark the point of the head was taken that lies nearest to it in all pictures together, the two sides made alike; the marks of the lids follow the edge of the eye's opening. Between 1.5 and 1.9 mm off in the middle, seen from the front.

## The face of the checks
`tests/face-v381.bin` holds three pictures of a head with invented measures, drawn by the app itself. It is no photo and belongs to nobody. Its measures stand in `tests/checks-v381.cjs`.

## Privacy: must hold
- The repository is public and so is the app. No photo of a person, no picture made from one, no face values worked out from one and no name of the person goes into it, in any branch.
- The app gets an ordinary face as its first one. The person's own values reach only their phone, for example as a short code pasted in "My character", and stay in `localStorage` there like the rest (`girek-walker`).
- Since v381 the face can be made from photos in the app, on the phone. Photos are let go with the walk; what is made of them stays in the phone's IndexedDB `girek-face`. It goes into no drawing, no backup, no code, no database, and no picture of a check is made with a real one.
