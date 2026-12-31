# Basepaths handoff (Dec 17, 2026)

## Where things stand
- The simpler design is built on the test site only. Keegan likes a lot of it and is still reviewing.
- The live app has not been changed. Its last commit is `2d89597`.
- All 119 checks passed on a simulated phone, with no database calls. Real sign-in, team chat and live team data have not been tested with the new design.

## Links
- Test site: https://keeganbeckstrom-cu.github.io/bigdawgz-dugout-next/test/app/ (repo `bigdawgz-dugout-next`, folder `test/`). The gold "Test copy" tag switches between Player, Parent, Coach, and the old and new design.
- Live app: repo `bigdawgz-dugout`. Don't push to it without Keegan's yes.
- The older page at the root of `bigdawgz-dugout-next` still connects to the real team database. Don't test there.
- Audit: https://claude.ai/artifact/JnGdKjPTwPzufWjKXH3LGo
- Parent permission form (draft): https://claude.ai/artifact/FUXokFH4v7eugvocGrdyDE

## Pickle! and the Golden Game of the Day (Dec 20, test site only)
- **Pickle!** is a new field game: `play/fx.html?g=pickle`. Code in `assets/arcade/pickle.js` (loaded before `fx.js`), styles at the end of `assets/arcade/fx.css`. It plugs into `fx.js` through `window.FX_EXTRA` (a small hook added to `fx.js`: extra games register a name, level text, a `run`, and optional `top`/`tap`).
  - Runner side (`pickle`): caught between second and third. Hold a side to run, turn when they throw, DIVE under a tag. Power-ups: sunflower seeds (speed), banana peel, ghost mode, brain freeze. Every throw and every new pickle turns up the "heat" (`heat()`): quicker release, harder throws, faster fielders. Wild throws and bobbles are how you get safe.
  - Fielder side (`rundown`, picked on the level screen): hold RUN AT HIM, press THROW. One throw is the goal. Late throws and long rundowns get dropped.
  - One canvas, drawn every frame. Art: the existing runner and fielder paintings, plus other-team copies `assets/img/fx/opp-*.png` (made by shifting the purple to red). Icon `assets/img/games/pickle.png` is hand-drawn SVG, not painted; swap it if a painted one gets made.
  - Tuning numbers are the `LV` (runner side) and `FLV` (fielder side) tables at the top of `pickle.js`. They were set by running robot players through full games, not by hand play. Keegan should play it and say what feels off.
  - `window.__pk` exposes the running game for `tools/check.py`.
- **Golden Game of the Day:** `assets/arcade/golden.js` picks one game from the date (same on every phone, every game gets a turn before a repeat). It pays double XP in `fx.js` and `engine.js`, shows a gold card on top of the Play page (kept on top in the simpler design by `simple.js`), a gold tag on that game's level screen, and "Golden Game 2x" on the end screen.
- Pickle! is also in `search.js`, `activity.js`, `clubhouse/leaders.html`, and leads the six picks on the Play page.
- Not copied to the live app yet. When it goes live, copy: `assets/arcade/pickle.js`, `golden.js`, the `fx.js`/`engine.js`/`fx.css`/`arcade.css` changes, the three `play/*.html` script tags, `assets/img/fx/opp-*.png`, `assets/img/games/pickle.png` and `rundown.png`, and the `simple.js`, `search.js`, `activity.js`, `leaders.html` lines.

## Weekly homework planner (Dec 31, test site only)

- `test/assets/week-plan.js` and `week-plan.css`. The calendar's Assign homework button opens it. Coach picks up to three practice skills, the week fills from the home drills in `program-drills.js`, then one send.
- The plan is saved in `S.cal.plans[Monday]`. Homework it sends is ordinary `player.hw` with extra fields (`pw` practice date, `sk` skill, `pd` practice drills), so there is no database change.
- The old one-drill form is still there, under "Just send one drill instead".

## Drill clips (test site only)
- `test/drill-review/` lists our own 3D clip for every movement drill, for Keegan to approve. The app still plays the old videos until then.
- Player code and clips: `test/assets/drill3d/`. How they're made, sources and licenses: `blood/drills/PLAN.md` at the top of the repo.

## Waiting on Keegan
1. Put the five accidental removals back on the test site? Offered, not answered: card trades, game mute button, coach's cards screen, Families tab (live team only), a button for Drill Reels when it's turned on.
2. Put the three bug fixes into the live app now, ahead of the new design? Offered, not answered.
3. Anything from the "on purpose" removals he wants back: Park as a menu, Clubhouse room, tutorial checklist, Drill of the Day, Question of the Day, Wisdom tips, trade and challenge count on the Clubhouse button, "Due date: TBD" box, coach banner and eight tabs, schedule editing in Team settings, second More page.
4. Skip the team picker for people on one team? Left alone for now, because he asked for everyone to pick a team.

## The three bugs (fixed on test, still in the live app)
- **Throwing lock:** players can open Throwing drills and the Cleary program in the Bullpen even when the coach has them locked. Fix: `assets/rules.js`.
- **Screen-time limits:** the Arcade and its games ignore a parent's limit. With a whole-app limit, the Bullpen, Museum and Film Room ignore it too. Time on those pages wasn't counted. Fix: `assets/rules.js`.
- **Parent due dates:** parents see the day homework was sent as its due date. Fix: `hwStat` and the "due" text in `app/index.html`.

## How the new design is built
- `assets/simple.js` and `assets/simple.css` sit on top of the old app. They move, fold or hide what the app draws, and call its own buttons. Nothing was deleted. `localStorage 'bp-simple' = '0'` shows the old design.
- `rules.js` loads after `profile.js` and `drills/data.js`, before `drills.js`.
- `app/index.html` sets `window.ZHASH` first in the head, so a coach opens on Today.
- The Play and video pages also load the team colors now.
- Use the class prefix `sm-` for new pieces. `zs-` belongs to the app's search.
- Checks: `tools/check.py`.

## Never copy to the live app
`assets/test-mode.js`, `assets/test-seed.js`, the script tags that load them, `DZ_NET=null`, the blanked database addresses, and the `noindex` tag.

## Before the new design goes live
- Restore the accidental removals he wants.
- Test real sign-in, the team picker, team chat and live data.
- Rewrite the Parent Guide, which still describes the old layout.
- Run `tools/stamp.py` in the live repo before pushing.

## App stores
- No developer account yet. Apple is $99 a year, Google Play is $25 once. Without an LLC or other legal entity, he has to enroll as an individual. New personal Google accounts need 12 testers for 14 straight days.
- Still needed from him: whether he has a Mac, whether he has an LLC, and which support email to use.
- Still to fix before submitting: parent permission (signed form, not a checkbox), report/block/filter in team chat, real MLB player names on cards, the `[SUPPORT EMAIL]` placeholder in privacy and terms, an iPhone build, and a reviewer login with a fake team.
- Permission form: fill in the brackets first. The app can't yet turn off leaderboards or YouTube for one child, which the form offers. The rule also calls for a written security plan and a data retention policy; neither is written. Claude is not a lawyer, so suggest a law school clinic or bar association review.
