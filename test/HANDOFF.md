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
