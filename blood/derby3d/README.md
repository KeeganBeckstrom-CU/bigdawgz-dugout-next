# Home Run Derby 3D

The game is written in Blood: ball flight, bat-on-ball contact, the players' motion, the ballpark, cameras, fireworks and the rules.
`test/assets/arcade/derby3d/draw.js` paints it (WebGL2) and `derby.js` is the screen around it: touch, words, sound, the tournament.

Test: `blood test` here. Build:

    BLOOD_CPU=generic blood build derby3d.root --target wasm32-unknown-unknown --emit cdylib -o ../../test/assets/arcade/derby3d/derby.wasm

`players.bin` holds the two players and their recorded swing, pitch and walk (gzip). The `.webp` files are the skin,
cloth, shoes and eyes, grass and crowd. They are made by the scripts in `art/` (`bake.py`, `texs.py` and `crowd.py`, with
numpy, scipy and Pillow), run from a folder holding the downloads under `assets/mh`, `assets/makehuman-data` and `assets/cmu`,
and an `out` folder.

Credits:
- Body, skins, clothes, shoes and hair: MakeHuman (CC0). The crowd is made from the same people. The baseball uniform is our own.
- Motion: Carnegie Mellon Graphics Lab Motion Capture Database, subject 124 (baseball swing and pitch) and subject 35 (walk),
  free to use. The data was obtained from mocap.cs.cmu.edu. The database was created with funding from NSF EIA-0196217.
- Grass photo: based on "dark grass" (http://opengameart.org/content/dark-grass) and "Backgrounds for topdown games"
  (http://opengameart.org/content/backgrounds-topdown-games), CC BY 3.0 (https://creativecommons.org/licenses/by/3.0/), by way of three.js. Resized and recolored.

The team card shown on the walk to the plate is drawn on the phone from a photo the app already saved there.
Nothing is fetched from the team database or sent anywhere.

## Ways to play
- **Quick match** (`d_plain(1)`, `d_duel`): five swings each against one rival. Their power and contact ratings set how often and how far they homer. Ties go to the longest homer.
- **Team Lobby**: `test/assets/arcade/lobby.js`, shared by any arcade game. Rooms for right now (2 to 12 teammates) and a week-long Team Cup. Everyone gets the same seed, so the same pitches.
  It needs `test/supabase/basepaths-game-rooms.sql` in the team database. Until that has been run it says the lobby isn't open yet. With sample data the teammates are made up.
- **Real at-bats** (`d_real(1)`): a count and one of nine jobs, like moving a runner or a hit and run. On a sacrifice bunt (`J_BUNT`, `bunt_at`) he squares around, sliding sets the height of the bat and a tap pulls it back: on top of the ball keeps it down, under it pops it up, and a foul with two strikes is an out. `bunt.blood` is his pose, written by `art/bunt.py`. `outcome` turns contact into a hit or an out, `did_job` says whether it helped. `judge` in `derby.js` picks the coaching line: with two strikes a swing at a close ball is right, and on a hit and run every swing is. `d_only` picks which ones come up: all, bunts, runners on, two strikes, or inside and outside. In that last one (`J_WHERE`) the right time to swing moves with the pitch (`wait_for`): out in front on the inside pitch, deeper on the outside one. Rushing an outside pitch rolls it over and being late on an inside one jams him (`went_with`).
- **Know it first** (`know.js`, `window.HitKnow`): one question before the pitch on counts, outs, runners and the rules of an at-bat. The page only, no engine. Lobby game `derby3k`.
- **Ball or strike** (`d_real(2)`): one decision after another. The bat finds the ball by itself; right is swinging at a strike or letting a ball go.
- **Coming at you** (`only` 6, and 5% of pitches in the mix): the pitch goes at the hitter and `turn_away` (the page's Turn away button, T on a keyboard) turns his back to it. In time (`safe_turn`) is a good at-bat, late or not at all is still first base but not a good one, and swinging at it is a strike. He can't swing once he has turned, so turning on a strike costs one. `turn.blood` is the pose, written by `art/turn.py`.
- **Rival drills** (`faceOff` in `derby.js`): a quick match can also be 15 pitches of ball or strike, or five real at-bats each. Contact decides how often a rival is right. Ties keep going until somebody is ahead.
- **Full derby**: three rounds against seven rivals.

The camera stands still from the first look at the pitcher until the ball is hit (`plate_view`); a test holds it to that. Speed up (`d_fast`) lasts for one ball: the flight runs 14 times as fast, and the result still stays up long enough to read.

## The rivals
`test/assets/arcade/roster.js`: two clubs, 18 made-up players, five ratings each. Use the same file in every new game, and never change an `id`, because wins and losses are saved under it.
Their pictures are in `test/assets/arcade/rivals/`, made from MakeHuman people (CC0) and photographed in this game. To change one, edit its line in
`art/rivals.py`, then from the art folder run `rivals.py`, `node rivals_shoot.js <local site>/` (Playwright) and `rivals_pack.py <site>/assets/arcade/rivals`. None of them is a real person.
When only the uniform changes, `rivals_dress.js` and then `rivals_dress.py` put the new one on the pictures already there.

## Real at-bats: fielders and runners

`send_fielder` in game.blood decides who gets each ball, where and when, so that it always agrees with `outcome`. `d_play` hands that to the page, which passes it to `n_frame` in `blood/diamond3d/nine.blood`; that one only moves the players. The page fetches Gold Glove's engine and poses the first time they are needed, and real at-bats still work without them. The practice screen and the big-league bases are only drawn in the derby itself.

**See it early** (`vanish` in `derby.js`): in Ball or strike, a player can choose to see only most or half of each pitch. The page hides the ball and its trail partway; the engine still flies it. Hiding part of the flight is an established way to train pitch recognition (https://doi.org/10.3389/fpsyg.2016.00292). Bests are kept apart, and rivals and the lobby always show the whole pitch.

**Changeups** (`d_only(5)`): every at-bat has nobody on, and about half the pitches are changeups. The fastball's timing misses the changeup at every level; a test holds the gap wider than the whole hitting window. The coaching is the standard one: be ready for the fastball, keep your hands back on the slow one.

## Chasing and bunting have to be earned

In real at-bats the level's reach help only works on strikes. A ball the hitter reaches for comes off weaker, rolled over or popped up, unless there are two strikes (then a foul or anything in play is the job) or a hit and run is on. On a bunt the bat starts at the top of the zone and only drifts a little by itself on Easy and Medium, so the player has to bring it down to the ball.

`BLOOD_CPU=generic` keeps SIMD out, so the game also runs on iOS 15 (iPhone 7, 6s and the first SE). Without it, it needs iOS 16.4.

The swing is on the page (`derby.js`): hold to get the bat ready, slide to move it, let go to swing. Letting go in the first fifth of the pitch is taken as a slip. In ball or strike there is no bat to hold, so a tap swings. On a bunt, letting go pulls the bat back.
