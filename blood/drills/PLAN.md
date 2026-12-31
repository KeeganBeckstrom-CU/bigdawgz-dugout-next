# Drill reenactment clips

Keegan's ask (Dec 31, 2026): replace the YouTube drill videos with our own 15 to 20 second reenactments, one drill per clip, as
realistic and useful as possible. Every clip needs Keegan's OK on the review page. Until then the app keeps the old videos.

How it's made
- `art/` (Python): the player (`kid.py`, `gear.py`, `shapes.py`, `build.py`), things (`props.py`), places (`sets.py`, `setpack.py`),
  motion (`mo.py`), putting a clip together (`clip.py`), and the drills themselves (`d_*.py`). Work files go in `$WORK`.
- `root.blood`: unpacks a clip, works out every bone, ball and camera for any moment, on the phone.
- `test/assets/drill3d/`: `stage.js` paints, `clip.js` plays, `clips/` holds one small file per drill.
- `tools/snap.js`: draws contact sheets of clips with the real page code, for checking.

Rules
- Written from the drill's steps and general coaching knowledge. Never traced from the old videos.
- Left alone: Film Room videos, the app's games, and the mental or knowledge drills (q1-q8, v75, v76).

Where things came from (all free to use in something you sell)
- Body: MakeHuman, CC0. Uniform, cap, helmet, cloth and skin pictures: our own Home Run Derby art.
- Recorded motion: CMU Graphics Lab Motion Capture Database (mocap.cs.cmu.edu), free for all uses. Everything else is posed by hand.
- Places, props, gloves: made for this in Blender and Python. Fonts: Yellowtail and Archivo (SIL OFL / Apache).
