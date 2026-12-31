# Gold Glove and Run the Bases, in 3D

One engine, two games. Written in Blood, built to `test/assets/arcade/diamond3d/diamond.wasm`.

- `play.blood`: a batted ball on a 12U field (70 ft bases, 50 ft mound), nine fielders with jobs, up to four runners, throws, tags, forces, double plays and tag-ups.
- `game.blood`: the situations, the player's own hands and feet, and what counts as a good play. Before each pitch it plays the ball out with everybody doing his job. That result is what the player is measured against, so the coaching always matches what could really have happened. Balls that come down to a coin flip are thrown out.
- `view.blood`: over your own shoulder in the field, your own eyes on the bases. The picture never zooms.
- `men.blood`, `clips.blood`: poses and motion. `art/` makes them (`python3 bake.py <folder of bvh files>`).
- `root.blood`: what the web page calls.
- The page side is `diamond.js` (screens), `coach.js` (every word of coaching) and `diamond.css`. It shares the park and painter with Steal or Stay and Home Run Derby, so check all of them after changing either.

    export PATH=$HOME/.blood/bin:$PATH BLOOD_TOOLCHAIN=local
    blood test
    blood build diamond3d.root --target wasm32-unknown-unknown --emit cdylib -o ../../test/assets/arcade/diamond3d/diamond.wasm

Baserunning and fielding rules follow common youth coaching: go on the ground when forced, freeze on a line drive, halfway or tag on a fly, hold on a ball in front of you at second, go on one behind you, see it through with the infield in, run on contact with two outs.
