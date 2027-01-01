# Gold Glove and Run the Bases, in 3D

One engine, two games. Written in Blood, built to `test/assets/arcade/diamond3d/diamond.wasm`.

- `play.blood`: a batted ball on a 12U field (70 ft bases, 50 ft mound), nine fielders with jobs, up to four runners, throws, tags, forces, double plays and tag-ups.
- `game.blood`: the situations, the player's own hands and feet, and what counts as a good play. Before each pitch it plays the ball out with everybody doing his job. That result is what the player is measured against, so the coaching always matches what could really have happened. Balls that come down to a coin flip are thrown out.
- Cutoffs and relays: on a base hit the outfielder throws through a cutoff man (`cut_*` in `play.blood`). Third base lines up throws home from left, first base from center and right, the shortstop throws to third, and the middle infielder on that side goes out for a relay on a ball in the gap. `cut_scene` only deals ones where letting it go or cutting it is clearly better.
- Bunts (`bunt`, `set_bunt`, `bunt_scene`): the hitter squares, the corners charge on the square, second base covers first, and the shortstop has the lead runner. The sure out is at first unless the lead runner is out by plenty. On the bases some are popped up, so he has to see it go down first.
- First and third (`steal`, `off_the_pitch`, `corners_scene`): no ball is hit. The man on first steals, second base comes in front of the bag and cuts the throw only if the man on third breaks, and the shortstop covers second. On third, he waits until the throw is past the man who can cut it.
- The outfield (`out_scene`, `best_throw`, `ahead`, `judge_out`): fly balls he has time to reach, tag-ups, base hits and balls in the gap. The right throw is found by playing the ball out once for each base, both when it is dealt and again the moment he has it. When nobody can be thrown out, `rule` is the base a coach would want: one ahead of the lead runner. On a fly the camera drops low behind him and looks up, so he and the ball stay in the picture.
- The pitcher (spot 0): comebackers and bunts, covering first when the first baseman has to field it, covering home on a wild pitch (`wild_scene`: no swing, the batter stays), and backing up third or home on a base hit (`backup_spot`). Just over half of those throws get away (`away`), so being there matters. Teammates wait for him at first, because it is a long run from the mound.
- The catcher (spot 1, `catch_ball`): steals of second, third or both (`steal_scene`, `steal` 4 to 6; he can pick the base as soon as the runner goes), first and third, wild pitches to the pitcher covering, dropped third strikes (`drop_scene`), bunts and toppers, pop-ups, the force at home, and throws home where he tells the cutoff man what to do (`calls_it`, `judge_call`). `front_of` turns him and the camera after a ball behind him.
- Get out of it and Make it home (`d_flow`, called before `d_start`): each play starts with the runners and outs the last one left. `new_frame` starts an inning in a jam, or a trip at the plate; `fits` says which situations can come up; `settle` reads where everybody ended after the first try; `next_up` moves on. Innings end at three outs or five runs. No run counts after the third out, or on a force.
- Set it up (`d_fix`, `flow` 2): the same runners and outs every play, picked by the player. `pick_lesson` deals whatever fits them. The page can open one from a link, `fx.html?g=glove3&set=runners.outs.spot.plays` (runners: 1 first, 2 second, 4 third, added up).
- Taking a base on the throw home (`throw_scene`, `trail`, `high`): a man on second scores or tries to, and the batter (or the man on first) watches the throw. Over the cutoff man's head he takes the next base. Where it can be cut he stays, and a scene is only dealt when going on that one gets him thrown out. The coach helps on Easy and Medium. Not in the quick modes or Make it home.
- Rundowns (`pickle.blood`): two fielders on the inside of the line, side 0 at the base he left, side 1 at the next one. `right_gap` is how far he should be from the catch when it is thrown. In Run the Bases they drop a throw now and then (`pk_drop`), and lasting three throws (two on Hard and Expert) counts as a good play. Rundowns stay out of the quick modes.
- Two rules. Infield fly (`infly`): first and second or loaded, less than two outs; the umpire calls it on the way up, the batter is out and the force is off, and in Run the Bases it is dropped 45% of the time so staying put is the test. Dropped third strike (`k3`, `strike3_scene`): from home, 1 when he may run (first base empty or two outs), 2 when he is out anyway. OBR 5.09(a)(5), 5.05(a)(2) and 5.09(a)(3).
- `again(1)` plays the same ball right for him to watch, `again(2)` lets him retry it. Neither counts. `focus` deals the situation he misses most more often (solo practice only).
- `view.blood`: over your own shoulder in the field, your own eyes on the bases. The picture never zooms.
- `men.blood`, `clips.blood`: poses and motion. `art/` makes them (`python3 bake.py <folder of bvh files>`).
- `root.blood`: what the web page calls.
- The page side is `diamond.js` (screens), `coach.js` (every word of coaching) and `diamond.css`. It shares the park and painter with Steal or Stay and Home Run Derby, so check all of them after changing either.

    export PATH=$HOME/.blood/bin:$PATH BLOOD_TOOLCHAIN=local
    blood test
    BLOOD_CPU=generic blood build diamond3d.root --target wasm32-unknown-unknown --emit cdylib -o ../../test/assets/arcade/diamond3d/diamond.wasm

Baserunning and fielding rules follow common youth coaching: go on the ground when forced, freeze on a line drive, halfway or tag on a fly, hold on a ball in front of you at second, go on one behind you, see it through with the infield in, run on contact with two outs.

## Know it first
`test/assets/arcade/diamond3d/know.js` asks one question before the pitch: where's your play, which base is yours, tag or touch, do you have to run. It also asks about rules the plays themselves don't show: whose pop-up it is when two fielders call it, obstruction, throws out of play, running past first, being hit by a batted ball, running around a fielder, passing a teammate, and two runners on one base (OBR 5.06 and 5.09). It is page-side only. The engine deals the scene (`d_start`) and the questions read `mask`, `outs`, `spot` and `inn`. Its grounder answers must match the engine's `parThrow`. With two outs the engine rates a force above a tag (`force_at` in play.blood).

`d_focus(lesson, press)` deals the play a player misses most in two reps out of five, or three out of five when `press` is 1. The Arcade's "toughest one" link (`fx.html?g=...&fix=1`) uses it, at the spot where he last missed that play. Steal or Stay has the same in `s_focus`. `gather` decides whose ball it is: among everybody who can get there, a pop-up goes to the man closest to it, and the pitcher last.

`nine.blood` is not part of these two games: it moves the fielders and runners in the Home Run Derby's real at-bats.

**Calling for the ball** (`L_CALL`, `duo_scene`, `two_men`, `judge_duo` in game.blood): a fly ball two fielders can both reach. It belongs to whoever ranks higher in `rank_of` (center, the corner outfielders, short, second, the corners, catcher, pitcher). He calls it or gives it up with `d_call`; silence, or two calls, is a drop. `Play.due` tells the other fielders whose it is.

**Hit while he's stealing** (`B_MOVING`, `moving_scene` in game.blood, `Play.moving`): the runner leaves with the pitch and the batter swings. On the ground, or with two outs, he keeps going; in the air he gets back. Doing nothing keeps him running. A runner who has to tag up can't be given the next base (`fly_out`, `must_tag`).

**Running in behind a base** (`O_BACK`, `back_scene`, `judge_back` in game.blood; `behind`, `behind_spot`, `deep_for` in play.blood): a play that isn't the outfielder's ball. Right field backs up first on infield grounders, center backs up second on force plays and steals, left backs up third when the runner on second steals. About half the throws get away. He has until a bad throw would roll to his spot, plus a little extra on the easier levels; only runs he can make are dealt. Right field starts shallower here, as 12U right fielders do. The camera stays inside the wall (`wall_at`).

## Overthrows at first

- `B_WIDE` in Run the Bases, from home: a grounder, and the throw to first is caught (`wide` 1), gets away into foul ground (2) or gets away but stays by the first baseman (3). He runs through the bag, finds the ball, and takes second only on 2. `wide_scene` deals a 3 only when going would be an out (`dare`).
- It uses the same bad throw that Gold Glove's outfielders back up, so right field comes to get it.
- Past first a runner keeps going straight and a little into foul ground (`on_line`, `over`), and turns for second from where he is (`swing`).
- Taught this way in 12U baserunning drills: 4660academy.com/blog/12u-baserunning-drills, mbaseballacademy.com/running-through-first-base. He can't be tagged coming right back: rule 5.09(b)(4) exception.

**Steals of second from the middle infield** (`L_TAKE`, `take_scene` in game.blood; `taker`, `mate_of` in play.blood): the batter's side decides who has the bag. Righty up, second base covers and short backs up about 14 feet behind it; lefty up, the other way around (mbaseballacademy.com/who-covers-second-base-on-a-steal, simplefielding.com/articles/who-covers-second-on-a-steal). Teams differ, and the "Know it first" answer says so. About half the throws get away when the player is the one backing up. Ordinary plays with a runner on first have a lefty up some of the time too, so the batter's side doesn't give the steal away. `batFlip` in draw.js puts a left-hander's bat on his side.

**Bad throws to first** (`L_STRETCH`, `judge_stretch`, `see_throw` in game.blood; `stray`, `stray_by`, `REACH` in play.blood): the player is the first baseman and the throw is right at him (1), wide but inside his reach from the bag (2), or too wide for that (3). He catches anything within `REACH` of where he stands. 3 means leave the bag; he can run back to it with the ball, and catching it counts as good even when the batter is safe. The ring shows where to go on Easy only. Sources: mbaseballacademy.com/first-base-footwork-youth-baseball, the USA Baseball first baseman page, 4660academy.com/blog/how-to-play-first-base-for-kids ("catch first, base second").

## Second and third, from second

`B_TRAIL` (38) deals a grounder with runners on second and third and the player on second. Nobody is forced, so he goes only when the man on third goes. Plays are kept only when that is clear: going behind him has to work, and when he holds, running anyway (right away or a little later, `Play.dare` 2 and 3) has to be an out. `crowding` in play.blood handles two runners on one base: it belongs to the man ahead, the ball goes there, and the one who came late is out when tagged (rule 5.06(a)(2)). The player's eyes check the ball, then turn to the man on third.

## When to hold the ball

`L_EAT` (third base only) is a slow roller nobody can turn into an out. `eat_scene` keeps one only if the closest play is lost by a quarter of a second or more for a fielder who does everything right (`par_spare`). Short and second always have a second to spare at this field size, so they don't get it.

`BLOOD_CPU=generic` keeps SIMD out, so the game also runs on iOS 15 (iPhone 7, 6s and the first SE). Without it, it needs iOS 16.4.

`B_SIDE` (39) sends the runner home from second on a single or from third on a fly ball, with a throw that pulls the catcher to one side of the plate (`Play.side`, as the runner sees it: 1 left, 2 right). The throw is timed to get there just ahead of him. He picks a side (`slide_side`) and gets down by himself about nine feet out. Sliding away from the catcher makes the tag take `ACROSS` longer, which is enough to be safe; sliding into him or running in standing up is out.
- Holding a runner on second (`hold_scene` with `mask` 2): about one in three, he takes a long lead and the shortstop breaks for the bag at `sneak`. Throw while he is there (`sneaking`). Any other throw goes into center field, and a pitch while he is away from short is marked wrong.
- Up the line (`L_UP_LINE`, catcher only, nobody on): he follows the batter in foul ground and gets behind first. Same rules as the outfield backups, with `up_line` making him the man the throw gets away to.

## Looking, catching and holding your spot

- Gold Glove: `d_look(g, down)` turns the view to the lead runner for as long as the button is held, before the pitch or with the ball in hand. It always comes back in time for the pitch, and a look with the ball leaves time for the out.
- Gold Glove: a throw to the player at a bag is caught only if `d_catch` put his glove up in time (`mitt_time`, by level). Otherwise it goes by him (`F_NO_CATCH`).
- Gold Glove: `E_YELL` fires as the pitcher's foot comes up when a runner is going. Backups wait until the ball is off the bat.
- Run the Bases: the runner watches the ball first, then picks up his coach. `d_seek(g, 1 or 2, down)` looks at the ball or the coach while held.
- Rundowns are not dealt in either game. The engine code stays for a game of their own.
