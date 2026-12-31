# Steal or Stay 3D

Baserunning reps from the runner's own eyes, on a 12U field (70 ft bases, 50 ft mound). Blood holds the rules, the races,
the coach's signs, the players' motion and the camera. `test/assets/arcade/steal3d/steal.js` is the screen around it, and it
borrows the derby's painter, ballpark and people (`derby3d/draw.js`, `derby3d/derby.js`), so check both games after changing either.

Test: `blood test` here. Build:

    blood build steal3d.root --target wasm32-unknown-unknown --emit cdylib -o ../../test/assets/arcade/steal3d/steal.wasm

## A rep
1. **Sign.** From first and second the coach gives a run of touches. The steal counts only right after the indicator, and on Hard and Expert a wipe-off cancels it. The team can match the signs to its real ones ("Your signs"); they are saved on that phone only.
2. **Lead.** Step out or Step in. A second small camera behind the runner (`peek` in `steal.js`, `s.peek` in `draw.js`) shows him, the bag and marks every 5 feet until he goes. Easy and Medium also mark how far he can still dive back from. Quick reads leave it out.
3. **Read.** Both feet matter; see the next section. The eyes never move or zoom here; a test holds them to that.
4. **Go or Back**, then slide. From third there is no steal sign: shuffle with the pitch, then go only on a ball that gets away.
5. **Debrief.** What he showed you, your lead, your jump and the margin.

## His feet
The moves follow real ones, and `check()` in `art/moves.py` stops a bake where a foot does something it can't do.
- **Righty, runner on first (or lefty, runner on third):** back foot first is a pickoff, a quick jump turn or a slower step back. Front heel first is home.
- **Lefty, runner on first:** the leg lift looks the same either way. Front foot swings back past the rubber: he has to go home. It stays in front and steps at you: pickoff. On harder levels he also snaps one over off his back foot.
- **Lefty with a good move:** 1 in 5 lefties at first on Easy, up to about half on Expert. He looks home and hangs the foot over the rubber, and his pitch and his pickoff are the same picture (`HUNG`, within 2 cm) until late. `check()` holds him to the balk rule: any part of the foot past the back edge means he pitches, and his step has to gain more ground toward first than toward home. MLB rule 6.02(a)(1) comment and the umpire manual's balk regulations, baseballrulesacademy.com.
- **Runner on second:** back foot pops and he spins, or an inside move, where the knee comes up like a pitch and he keeps turning.

Jumps are timed from the moment the feet tell you, not from his first twitch. Leaving before that is marked as a guess and kept out of the average.
Read from: Little League University on holding runners, the Human Kinetics and Gold Glove Baseball excerpts on reading pitchers, and Dustin Pease on lefty moves.

`s_hand(1 righty, 2 lefty, 0 mix)` goes before `s_start`. Rival races and the lobby always use the mix, so everybody faces the same pitcher.

`s_start(level, base, reps, quick, seed)`: base 0 is a mix. The same seed gives everybody the same pitcher, signs and moves.
A rep is good when the decision and the result are both right, so staying on a no-steal sign counts.

## The park and the screens
`test/assets/arcade/steal3d/park.js` turns the derby's stadium into a low town ballpark at dusk: it edits the derby's shaders by exact text (and throws if that text is gone, so
a change in `derby3d/draw.js` can't quietly break it), adds dugouts and light poles, and picks which seats are taken. The stands are drawn soft and the players sharp;
on a phone that can't keep up, that blur switches off. Type is Archivo, the app's own font. `B.loader` in `derby3d/derby.js` is the loading screen for both games.

## Making the motion
`art/bake.py <folder of BVH files> [preview.png]` writes `moves.bin` and `clips.blood` (numpy, scipy, Pillow). Poses are in `art/poses.py`, the pitcher's moves in `art/moves.py`, the run in `art/run.py`.

Credits: people from MakeHuman (CC0). Running and pitching from the Carnegie Mellon Graphics Lab Motion Capture Database,
subjects 9 and 124, free to use. The data was obtained from mocap.cs.cmu.edu. The database was created with funding from NSF EIA-0196217.
