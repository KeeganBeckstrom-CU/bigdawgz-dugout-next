# Steal or Stay 3D

Baserunning reps from the runner's own eyes, on a 12U field (70 ft bases, 50 ft mound). Blood holds the rules, the races,
the coach's signs, the players' motion and the camera. `test/assets/arcade/steal3d/steal.js` is the screen around it, and it
borrows the derby's painter, ballpark and people (`derby3d/draw.js`, `derby3d/derby.js`), so check both games after changing either.

Test: `blood test` here. Build:

    BLOOD_CPU=generic blood build steal3d.root --target wasm32-unknown-unknown --emit cdylib -o ../../test/assets/arcade/steal3d/steal.wasm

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

## Round of Dec 31: menu, uniforms, second base

- **Leg lift pick to second** (`LATE_TURN`, `m_late` in `art/moves.py`): identical to his pitch until `LATE` = 0.46 s, then the knee keeps turning. Legal even with the free foot past the back edge of the rubber: OBR 6.02(a)(1) comment makes the throw to second the exception.
- **Reps** are picked on the menu (5 to 50). A rival race is 3, 5 or 10 each. Scores are kept out of 10 so XP stays fair at any length.
- **Feedback** is a verdict, what the pitcher showed, and one fix (`verdict()` in `steal.js`). `cost()` picks the fix that would have saved the most time.
- **Uniforms** are painted by `jersey()` in `derby.js` and the player shader in `draw.js`, so the derby wears them too. The visiting club wears gray pants (`away`).
- The rival's score sits in the score bar during a rep, so nothing covers the lead view.

## Green light

- `s_light(1)` before `s_start`: no signs. The coach gives the pitcher's time to the plate and the catcher's time to the tag, and the runner decides. First and second only.
- `weigh()` picks a pitcher and catcher he can beat half the time, closer on the harder levels, and only where the numbers rounded to tenths agree with the real race. `clock_it()` works the times out; a test holds them within 0.18 s of what happens.
- Going when it says go, holding when it says hold, and getting back on a pickoff are good reps. Beating a throw the numbers said he couldn't counts too.
- Easy adds the times up. His own time changes with the pitcher, because he waits longer on a lefty or on the knee at second, so it is always shown.
- This is how first base coaches use a stopwatch: leejudge.substack.com/p/how-to-steal-a-base, spiderselite.com/baserunning-is-math.
- The throw to third takes 0.5 s longer than one to second (`around`), because a runner at second waits on the knee and can't lead much farther.

## Delayed steals

- From first only, about a third of the reps without a steal sign (`steal_on` = `DELAY`). The first base coach says it in the runner's ear, so there are no touches to read. No ball in the dirt and no throw behind him on those.
- Two shuffles, then go as the ball reaches the catcher. From about a quarter second before it gets there he is on time; sooner is `TIPPED` and never counts as a good rep. The catcher loses `NAP` and nobody breaks for the bag until `ASLEEP`, and both wear off the longer the runner waits.
- Taught this way by mbaseballacademy.com, theoleballgame.com and active.com. Its jump is timed from the catch, so it stays out of the average.

## In the dirt

- `s_drill(1)` before `s_start` with `quick` 1: every rep is a pitch. About 44% get away, 26% are blocked and 30% are caught, some of them low. Go if it gets away, back if it doesn't.
- From first and second he may go on the down angle, before the bounce. From third he has to wait until it's past the catcher. Answering before the ball is 40% of the way in is a guess and doesn't count.
- His secondary lead happens by itself. The time shown is from the bounce, and it stays out of his jump record.
- Coaches call it the dirt ball read: theoleballgame.com/baserunning-first-to-second.html, nwbca.com (Tommy Richards, 2019).

## Scout the pitcher

- `s_scout(1)` before `s_start` with `quick` 1: one pitcher for the whole set, with one habit (`his_habit`). He looks over once or twice before he goes home, or never looks and gives it away by how long he holds the ball. The opposite is a pickoff.
- The first four (`WATCH`) are only to watch and don't count. They always have two or three pitches and one or two throws over. Then the page asks what the habit is, and the engine waits for `s_next`.
- Knowing it lets the runner leave up to `FREE` seconds before the first move. On Hard and Expert he breaks the habit once, so the feet still matter.
- Counting looks and hold times is how runners are taught to scout: peaktraining.ai/baseball/base-runner/film-study, mindandmuscle.ai/blog/parent-guides/teaching-advanced-base-running.

## Throws over that get away

- Full reps only. When he gets back on a pickoff, the throw sometimes gets by the man at the bag (`loose`): 2 rolls a long way, 3 stays close. He gets up, finds the ball, and takes the next base only on a 2. `take_it` is the runner, `gets_by` and `run_loose` are the other team.
- `OUT_ON_LOOSE` is going when he shouldn't or too late, `LEFT_IT` is staying when the base was there. The time shown is from when it got by.

## Guessing has to cost something

Breaking on the pitcher's first move while he throws over is never scored as a good read, even when the runner is safe. `relay` sets how fast the man at the bag throws on to the next base; one time in five he is slow to see it. `notices` has the pitcher throw over when the lead is two and a half feet or more past `dive_limit`, so a giant lead can't be used to outrun the read.

`BLOOD_CPU=generic` keeps SIMD out, so the game also runs on iOS 15 (iPhone 7, 6s and the first SE). Without it, it needs iOS 16.4.

## The shuffle

- On a pitch with no steal he shuffles once (`shuffle`), 7.5 feet in about 0.92 s. The page times it against the ball reaching the plate: within 0.2 s is on time (0.28 on Easy). Coaches teach landing as the ball gets to the hitter: mbaseballacademy.com/secondary-lead-baseball-youth-runners, baseballbytheyard.com/a-tip-for-secondary-leads.
- The button is there on a pickoff too, until he lets go of the ball (`can_shuffle`), so it can't give him away. Shuffling then usually gets him picked off.
