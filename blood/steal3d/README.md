# Steal or Stay 3D

Baserunning reps from the runner's own eyes, on a 12U field (70 ft bases, 50 ft mound). Blood holds the rules, the races,
the coach's signs, the players' motion and the camera. `test/assets/arcade/steal3d/steal.js` is the screen around it, and it
borrows the derby's painter, ballpark and people (`derby3d/draw.js`, `derby3d/derby.js`), so check both games after changing either.

Test: `blood test` here. Build:

    blood build steal3d.root --target wasm32-unknown-unknown --emit cdylib -o ../../test/assets/arcade/steal3d/steal.wasm

## A rep
1. **Sign.** From first and second the coach gives a run of touches. The steal counts only right after the indicator, and on Hard and Expert a wipe-off cancels it. The team can match the signs to its real ones ("Your signs"); they are saved on that phone only.
2. **Lead.** Hold Step out or Step in.
3. **Read.** Front foot to the plate means go. Back heel first means get back. The eyes never move or zoom here; a test holds them to that.
4. **Go or Back**, then slide. From third there is no steal sign: shuffle with the pitch, then go only on a ball that gets away.
5. **Debrief.** What he showed you, your lead, your jump and the margin.

`s_start(level, base, reps, quick, seed)`: base 0 is a mix. The same seed gives everybody the same pitcher, signs and moves.
A rep is good when the decision and the result are both right, so staying on a no-steal sign counts.

## Making the motion
`art/bake.py <folder of BVH files> [preview.png]` writes `moves.bin` and `clips.blood` (numpy, scipy, Pillow). Poses are in `art/poses.py`, the run in `art/run.py`.

Credits: people from MakeHuman (CC0). Running and pitching from the Carnegie Mellon Graphics Lab Motion Capture Database,
subjects 9 and 124, free to use. The data was obtained from mocap.cs.cmu.edu. The database was created with funding from NSF EIA-0196217.
