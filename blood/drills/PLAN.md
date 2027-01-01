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

Building
- Quick look, no cloth: `NOCLOTH=1 python d_pitch.py p1` from `art/`. Real build: the same without NOCLOTH. Then `drape.py basis`
  (repacks every clip), `tools/index.py`, `tools/thumbs.js [ids]`, and stamp only `test/`.
- `versions.json` keeps a clip's version until its move or words change, so repacking or moving a camera never undoes a review.
- Positions must stay within about 16 m of the middle. `K(t, pose, yaw=)` turns a body in place; `P(..., yaw=)` swings it around the middle.
- `pad` under 1 brings the camera closer. Low or lying bodies are framed by the real top of the head and the fingertips.
- `legdown` in `lib.py` reshapes the recorded pitcher's leg lift, which kicks out straight, so the foot hangs under the knee.

- `touch.py` reshapes the cap bill on the original body file. Never run it on its own output.
- Motion check (`tools/motion/`, copy to /tmp and run there): `fk.py` works out every clip's motion, `met.py` lists flips, jerks and slides,
  `spread.py` finds splits, `stick.py out.png id:from:to:frames` draws stick figures.
- `keys` puts shuffle steps in when a move is longer than a step (`shuffle`), and `depop` shares out a jump that lasts one frame.
  A kneeling player's yaw must be set on the pose (`{**P(..),'yaw':y}`), or his knees swing round.

Clips
- 179 clips for drills that had a video: every `d_*.py` except the four below.
- Drills that never had a video: `d_new.py` (running), `d_warm.py` (warm-ups, strength, p10), `d_solo.py`, `d_games.py`.
- No clip: q1-q8, v75, v76. The plank step of x5 is covered by x9b.

## Round 3
- Fill light (`uFill`) lifts the shaded side when the sun is behind the player. Edges are smoothed in the post shader.
- Dust: `tools/dust.py [ids]` writes `puffs` into a clip's JSON; feet and slides on dirt kick it up.
- Hands on a bat: wrists may come within .15 m of the shoulder, and `swing()` moves the bat out until both hands hold it.
- `chop=` in `runpath` shortens the steps near a turn. A two-point `fit` in `S()` stands for the whole box.
- Never rebuild a clip while another job is writing it: one file came out damaged that way. After a full build, unpack every `.bin` and check its length.

## Round 4
- `clear.py`: arms go around the legs. It swings the elbow, opens the knee, and moves the hand last. `mo.keys` runs it on every posed move without a bat.
- `build.py snug()`: the belt is fitted to the body, top and bottom edge separately. After `build.py`, run `touch.py` to write the shipped `kid.bin`.
- `clip.js gaze()`: eyes follow the ball and blink (only while playing). The head does about 60% of looking down; the eyes do the rest.
- `sound.js` plus `noises()` in `clip.py`: every sound is made in code. `tools/dust.py` recomputes dust and sounds and writes only the JSON.
- `d_a.py` used to hold first drafts of f1, h2 and t2, and could overwrite the good ones. Only a10a is left in it.

## Round 5
- `lib.py gloved()`: the recorded pitcher had no glove. Until his hands break, the glove stands up at his chest with the ball hand inside.
- `swing()` looks at the ball through contact with the chin down (`refit(down=.95)`).
- `clip.py operator()`: wide outdoor shots are filmed by a camera that pans and zooms with the play. Full-speed shots may swing up to 60 degrees toward the line between the players, slow teaching shots 20. Used only when it makes the players at least 10% bigger. Hand-set frames (`fit=[...]`) use it on full-speed shots only; `fit='body'` opts a slow shot in.
- `tools/sizes.js .32 ids` lists shots where the players are small.
- `deliver()` runs until the catcher has the ball.
- `stage.js`: cloth outside or lining is settled once from the resting shape (`outward()` in clip.js), gloves have cords, stitching, a strap and a team label (material 15; the mitt is 16), the mound uses the infield dirt (`DIRT`).
- `ahead()` in clip.py: when the partner stands between the camera and the player in a full-speed shot, and another shot already shows the player up close, that shot follows the player alone.
- v28a and v28b use a real broomstick. f3: the cap brim sits at the mouth (head offset y -.022).

## Round 6
- Grass: `grass` shader and `mow()` in `stage.js`. About 250,000 blades in a 10 m square where the camera looks, placed by number so nothing is stored. `clearings()` keeps them off plates, bases, cones and lines. Slow phones drop to fewer blades, then a softer picture, then none (`tick` in clip.js).
- Shoes are painted in code (material 4): knit, laces, midsole. The old shoe picture is no longer used for them.
- `hang()` eases the simulated cloth back to the tailored shape between the legs, where it could turn inside out. Lining (`vIn`) is drawn only from the inside. Jersey below the belt line at the front is painted as pants.
- `knees.py`: catcher's knee cups use joints 54 and 55, halfway between thigh and shin (`kneecaps()`). Order after `build.py`: `touch.py`, then `knees.py`.

## Round 7
- `iron.py`: the last look at every move. `iron()` finds arms, hands and knees that snap or shake for a few frames and carries them smoothly across; the hand keeps its path, or its place on the bat. The elbow or knee direction travels with the limb, so it can't fold onto it. `unlock()` sinks the hips up to 4.5 cm where a leg would lock straight just before the foot lifts. It runs in `keys`, `refit`, `put` and once more in `clip.py make()` (there a hand may only be calmed, never moved, because balls are already in place).
- `lib.restep()`: where a crossfade would drag the feet, they take small steps.
- Feet leave the ground gently (`mo.py`, lift curve to the power 1.8).
- `put()` eases the spine in with the chest. Before, the back jumped by a few degrees when a throw ended.
- `rundown()`: the runner keeps running through the throw; only the upper body throws.
- `slide()`: the drop takes .3 s and keeps the running speed.
- Check motion with `tools/motion/met.py` on `/tmp/fk` files. Goal: nothing above about 1,000 m/s2 except real throws.

Also in round 7
- `clip.py netted()`: the net gives when the ball hits, then it drops and rolls. `aim()` and `inway()` turn the camera up to 50 degrees when a teammate blocks the view. No grass blades when the camera is above 6 m.

## Round 8
- `cups.py`: slimmer knee cups with molded detail (painted in material 20), and the parts that stuck out are folded away (flap above the cup, tongue over the laces, shoulder caps, strap behind the knee). Order after `build.py`: `touch.py`, `knees.py`, `cups.py kid.bin props`.
- Pants (material 2): stitched back pockets, fly, fine knit; nothing is drawn above the belt.
- Left-handed view: `P.lefty(true)` in `clip.js` mirrors the whole scene while drawing. Shirts still read correctly. `DrillClip.words()` swaps left and right in the captions. Clips marked `r` in `clips.js` (running, catching, plays tied to a base) stay right-handed; the list is `RIGHTY` in `tools/index.py`.

## Round 9
- Picture only, no clip moved, so no review is undone. Caps have six sewn panels, stitching, eyelets and a button. The gold collar runs all the way around.
- Skin under the jersey near the shoulder is no longer drawn (it poked through when a player bent over). The far side of the body glimpsed through a seam no longer sparkles.
- The cage wall's color speckle is smoothed in setpack.py and saved at a higher quality (580 KB).

## Round 10
- Watched all 215 clips at eight moments each. v2 and v3 (lunges): the front leg ran through the belly, so the foot is now outside the hands. Cameras moved on o2, r7, v69, v36, g3 and g10 so nobody is cut off. t12's spare balls no longer overlap.
- New check: tools/motion/thru.py finds legs and arms that pass through the trunk (run fk.py first). Its forearm numbers in throws and swings are false alarms, since it measures against an upright chest; they were looked at up close.

## Round 11
- Throws: `lib.layback()` turns the forearm back around the upper arm just before release, because motion capture smooths that moment away. It now peaks near 165 degrees of shoulder rotation. Youth studies measured 166 to 168 at age 12 (Sabick; Nissen, both quoted in PMC5435152). Every throw and pitch uses it through `PITCH`.
- Swings: `lib.whip()` times the bat so it keeps gaining speed and is fastest at the ball (before, it slowed down just ahead of contact). `lib.firm()` stops the hips a little sooner, so the front leg braces and the head stays behind the ball.
- Review page: Approve opens the next clip, the page reopens at the first clip not reviewed, keyboard shortcuts on a computer, and the vote buttons stay at the bottom of the screen on a phone.
- The clip clock can't run backwards on the first frame any more.
- `Thing.at()` rounded its times down while `fly()` rounded to nearest, so a ball waiting on a tee could miss its last frame and start its flight from the floor. Both round now. `tools/motion/jump.py MODULE...` lists any ball that jumps.
- Inside and outside tee swings: the bat was angled the wrong way at contact (`depth` in `lib.swing`). Out in front the barrel is now ahead of the hands, and deeper it trails them.
- Partner drills with two reps: when the caught ball goes back to the thrower, `clip.recut()` cuts to another angle so nobody sees it blink across (six catching clips).

## Round 12
- Every caption was read against its own part of the clip (two moments per caption, all 215). About 45 clips were retimed: the player holds the start position through the first caption, and each later caption lines up with its part of the move. `k3`, `bshots` (`a.s0`) and `cyc(one=...)` do this for bands and stretches.
- Bucket Ball and One-Hop Throws: the bucket faced away from the thrower. It now faces them and the camera looks in from the front.
- h8 struck the ball one frame late. r3's dive reaches the bag. v1b lifts the arm on the far side.
- `NOCLOTH=1` keeps the old cloth, which is stored per frame of the finished clip. If a shot gets longer or shorter the cloth must be rebuilt too, or the picture breaks.

## Round 13
- Dust is drawn after the players and fades where it meets a body, so it no longer makes a shoe look see-through.
- `iron.toes()` runs on every clip: the ball of the foot stays as high as when he stands flat, the shoe bends at the ball (48 degrees at the most), and past that the foot comes up. Recorded toes that stayed curled on a flat foot are straightened first. Before, tips dipped 4 to 5 cm into the ground when kneeling, blocking or pushing off. The ground has no depth in the picture, so anything below it still shows. `tools/motion/sink.py [ids]` lists what is below the ground (ignore "hips": those are spare glove points).
- New pose values `nL` / `nR`: a foot laid over on its edge (slides, 90/90, side plank).
- v20 Towel Drill: the towel is a chain of seven `node` things worked out in d_pitch.py and drawn as a `cloth` line. The helper holds a bat out and the towel lands on it.
- v11: hands start beside the face, not under the shoulders, where the arm could not reach the floor cleanly.
- Pants under a shin guard are kept inside it (`uGuard` in stage.js).
- A failed clip still ends with code 0. Look for FAILED in the log.
- Cloth normals that point into the body (bunched armholes) are turned back to the surface, which removed black patches behind the shoulder. The chest protector is drawn 3 cm nearer so the shirt can't cut through it. The catcher's helmet has the team letter and vents.

Round 14
- `brim.py` builds the cap brim and helmet visor again on the shipped kid.bin (order after build.py: touch, knees, cups, brim). Same number of points, so clips don't change.
- The catcher's back harness is painted on the shirt (`uGuard` in stage.js), so it moves with the cloth. The old strap shapes are skipped. The shirt's front stays put under the chest protector.
- `lit()` widens the shine where bumps are finer than a pixel, so skin and leather don't sparkle.
- Captions with "eyes closed" close the first player's eyes (`gaze()` in clip.js).
- g3 (Pepper): the bat stops just past the ball, then he resets.

Round 15
- `tools/rows.js NAME ids...` makes one row of ten full-speed frames per clip; `tools/crop.js ids...` lists when the first player's head leaves the picture (close-ups of hands, feet and targets are meant to). Both need the page server on 8765.
- A camera that follows a player indoors widens its lens when a wall stops it (clip.py), so he isn't cut off.
- Dust: overlapping puffs share their strength, and each stays small, so there's no glow around a sliding player.

Round 16
- After running `props.py`, gzip props.bin into test/assets/drill3d, then run `cups.py KID.BIN test/assets/drill3d/props`, or the loose catcher's mask loses its black cage.
- The room picture is saved at quality 95: plain walls show blocks at anything less. It adds 0.3 MB for indoor clips only.
- `props.py` takes the loose cap from the shipped kid.bin, so run brim.py first.
- `iron.knees()`: in the kneeling drills listed in `KNEEL`, the body comes down until the knee touches the ground. The thigh keeps its angle, the shin settles back, hands stay put. Add a new kneeling drill to that list.
- a1a and a1b are filmed from the side.

Round 17
- `lines` can take `over` (points on the body) and `fw` (which way is out): a band pulled tight then lies across the chest. `rest` is its loose length; it thins as it stretches.
- stage.js: `shade` reads depth at pixel centers (reading between them drew stripes on walls); glow is softened with a smooth filter and turned down indoors.
- clip.py `operator()`: marks down an angle where someone stands between the camera and player 0. `tools/block.js ids` lists the moments it still happens.
- Tag in `rundown()`: back of the glove on the runner, fingers up, ball covered, arms out.

Round 18
- `clear.belly()`: a forearm goes around the torso, never through it. Runs at the end of `keys()`, `put()`/`throw()`, `pa()` and `deliver()`, before any ball is put in a hand.
- Checks on finished clips (seconds to run): `tools/touch.py` players or arms through a body, `tools/elbow.py` arms in the head or elbows flipped up, `tools/cross.py` crossed arms or legs.
- Lying face down and heading +x, his right side is +z. The dive back had both sides swapped.
- The small patch at a deep hip bend is the pants folding into themselves, not the shirt.
- A shot with `at=` skips the automatic operator camera; the rundown tags use it with `who=[1,2]` so nobody's back hides the glove.

Round 19
- Upper arms: the roll is undone near the shoulder (`unroll` in stage.js, `turn`/`armroll` in fabric.py; both must stay the same sum). Fixes ruffles and dark patches in swings and throws.
- `seam` in fabric.py holds the shirt to the shoulder; slack gathers at the sleeve end and waist.
- Baseball: true seam curve in stage.js. Spin axis is the ball's y. `GRIPQ` is four-seam, `TWOQ` is two-seam.
- Bunts: `BUNTM` brings the bat out front before the top hand slides.
- Older iPhones: build with `BLOOD_CPU=generic` (no SIMD; iOS 16.4 is needed otherwise). `unzip.js` opens the clips where the browser has no DecompressionStream. Needs WebGL2 (iOS 15). Not tried on a real older phone.
- `/tmp/lie.py` idea: measure the lowest skin of anyone lying or sitting; p11b and g10 were floating.

Round 20 (all in mo.py unless said)
- `feet`: a foot gets at least `SWING` (0.21 s) to step, so quick feet overlap instead of snapping.
- `meet`/`stretch` in `join`: the strides of a run make up the gap to the next pose. Before, the body was dragged across.
- `easy`/`unhurry`: hips never speed up or slow down faster than `PUSH` (13 m/s²).
- Review page: picture and percentage while loading (`progress`), next clip fetched ahead (`warm`).
- `clearground` (run in clip.py): a traveling foot comes about 2 inches off the ground. Slides and slow drags are left alone.

Round 21: arms stay inside what a real arm can do. `wristed` in `art/mo.py` swings the elbow to where the wrist bends and turns least, `supple` caps the wrist near 80 degrees, and `guarded` eases both off wherever they would put an arm into the body or make it jump. Full deliveries use `PITCH2` (hands break as the knee starts down, `latebreak`); plain throws keep `PITCH`. Set `BOUNCE=file` while building to log every bounce (speed kept, pop). Known and next: cloth tears a little at a fully folded knee and at the hip crease (f12b at 5.3 s, v40 at 8 s).

Round 22: cloth is packed more truly. 96 shirt and 128 pants shapes (were 64 and 56), fitted with the hard frames counting extra, and `tidy` in `art/drape.py` first drops pushes a folded joint would hide. Points off by more than 15 mm went from 1.4% to about 0.2% of the pants. `cloth.bin` 1.4 to 2.3 MB, clips about a third bigger. The counts live in the file, so no Blood change. `drape.py` can pack ids in parallel (`xargs -P4`). `thumbs.json` picks the moment for a preview picture.

Round 23: the trees round the field are grown (`grow` in `art/sets.py`: trunk, limbs, twigs, small leaves, two pines) instead of leafy balls. To redo only the trees: `sets.py field nograss band` (about 8 minutes), `band.py OLD.exr`, `setpack.py field`. setpack uses `field_join.npy` when it is there, so delete that after a full render.

Round 24: the room's window looks out on a backyard (board fence, shrubs, grown trees). To redo only the window: `sets.py room nograss band`, `band.py room OLD.exr`, `setpack.py room`.

Also round 24: the hairline is worked out per pixel (`hairline` in stage.js, same numbers as `hairmask` in build.py) and the hair tapers toward its edge.

Round 25: `art/cleats.py KID.BIN KID.JSON` adds molded cleats as their own part at the end of the player file (run it last). clip.js draws them only where the floor is grass; wood and turf stay flat-soled.

Round 26: `art/friendly.py KID.BIN KID.JSON` gives the players a relaxed face (mouth corners and cheeks up a little, brows not frowning). It marks the file, so running it twice does nothing. Order after a full build: touch, knees, cups, brim, friendly, cleats.

Round 27: the players are a team. `TEAM` and `cast` in clip.js pick a number, skin tone and hair from the drill's id, so a drill (and its split parts) always shows the same player, partners are somebody else, and a mirror shows the player himself. The `no` and `skin` in the clip files are no longer used.

Round 28: every clip looked at again, one moment (62% in) from each of its first three shots. Moments in between were not looked at this round. Lying on the back (p11b, x5d, v74), the head floated about 4 cm up; `headdown()` in `art/lib.py` lets the neck rest it on the floor or mat.

Round 29: every clip looked at again in the moments between moves (22% and 88% into each of the first three shots). `tools/motion/palm.py` lists clips where a hand or wrist goes into the body; run it after any motion change (a few 2 to 5 cm brushes remain). Dart flips (v37) go from the glove straight at the target, in front of the chest. `belly(pad, front, arms)` keeps a free hand in front of the shirt; `a.free='L'` repeats it after the knees are lowered. p8 lands on the mound, not in it. stage.js hides shoe points under the ground so spikes bite in. x9b: feet set too far back drag the hips down in a plank; keep hip to ankle under about 0.745 m.

Round 30: `ease()` in `art/drape.py` smooths kinked pants near a knee bent past about 80 degrees, only in the kneeling drills (`KNEEL` in iron.py). Ten passes did too little and 36 passes made new nicks, so it is 16. Small jagged spots remain in the deepest bends; the real cure would be a finer pants mesh. `sink.py` reports big "hips" numbers for bodies lying down that are not visible; its knee numbers in the kneeling drills looked fine in pictures.
- `tools/motion/bump.py` lists players who pass through each other (round 31: none in the 98 clips with two or more players).
- A thin dotted line on something shiny is usually a light reflected on a tight curve, not a crack. `lit` in stage.js blurs reflections by how fast they change per pixel.
- `tools/motion/prop.py` lists bats, sticks and balls that pass through a player (round 32). Balls held against the body show up too and are hidden by the hands, so look before fixing.
- The end of a swing is `BATEND` in lib.py, kept apart from `BATK` so changing it can't alter the timing of the swing. Indoors, the room's own wall is at z = 4.5: put targets there. `caged` in clip.py is the cage net.
- `tools/motion/kick.py` and `catch.py` (round 33): bodies against cones, tees and walls, and balls that turn in mid-air. What they still list is real contact: bounces, walls, nets, bats, hands on a wall, a bucket being carried.

## New look trial (Jan 1, 2027)

Keegan asked for five drills with more fluid movement and a better glove and uniform, from three photos (tan infield glove, white button-front jersey, loose full-length pants). No real brand, team or player is copied. The other 215 clips are not touched: everything lives in `test/assets/drill3d/pro/` and plays on `test/drill-review/new-look.html`.

- `art/d_pro.py` the five drills (f1, t5, o3, p8, h2), staged again. `art/flow.py` takes the stop-and-go out of keyed moves: hips lead, chest, arms and hands follow, feet and catches stay exact.
- `art/tailor.py` the looser jersey and pants, `art/leather.py` the glove (drawn flat, then bent onto the glove), `art/prokit.py` packs the player.
- `root.blood` `c_cloth` also tells how hollow each cloth point is, for shading in folds. The 215 clips still use the older `drill.wasm`.
- To rebuild: a second work folder holding kid.npz, rig.json, kid.bin, props.* and cloth.npz, then `WORK=... OUT=.../pro/`: leather, tailor, prokit, `d_pro.py f1 t5 o3 p8 h2`, `drape.py basis`.
