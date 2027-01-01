/* What a good infield coach and a good third-base coach would say, for Gold Glove and Run the Bases.
   Reads the numbers Blood writes after each play; says what happened, why, and the one thing to do next time. */
(function () {
  var BAG = ['', 'first', 'second', 'third', 'home'], AT = ['', 'at first', 'at second', 'at third', 'at home'];
  // Gold Glove's situations and results
  var ROUTINE = 1, TWO = 2, LAST = 3, IN = 4, THIRD = 5, LOADED = 6, SLOWR = 7, RANGE = 8, POP = 9, CALL = 26, CALLED = 43, GAVE = 44, GAVEUP = 46, LINER = 10, COVER = 11, CUTOFF = 12, BUNT = 13, CORNERS = 14, OFLY = 15, OTAG = 16, OHIT = 17, OGAP = 18, OBACK = 28, PICKLE = 19, WILD = 20, BACKUP = 29, STEAL = 61, DROP3 = 62, TAKE = 63, STRETCH = 64, EAT = 65, LOOK = 66, BLOCK = 67, HOLDON = 68, UPLINE = 69, ONTIME = 60, PICKED = 61, CHASED = 62, JUMPED = 63, WASTED = 64, BALKED = 65, STALLED = 66, EMPTY = 73, HOLE = 74, SMOTHER = 56, PAST = 57, TOOK = 58, DOWN = 59, FROZE = 54, RAN = 55, KEPTIT = 51, GOTBY = 52, LEFTBAG = 53;
  var TOOLATE = 75, NOCATCH = 76; // holding it was all that was left
  var OUT = 1, DP = 2, HELD = 3, WRONG = 4, LATE = 5, BOBBLE = 6, THROUGH = 7, NOTHROW = 8, COVERED = 9, NOCOVER = 10, CAUGHT = 11, DROPPED = 12, ONE = 13, CUT = 14, LETGO = 15, OFFLINE = 16, NOCUT = 17, SHOULDGO = 18, KEPT = 19, GOTHIM = 31, ESCAPED = 32, GOTBACK = 33, BACKED = 41, NOBACK = 42;
  // Run the Bases' situations and results
  var RUNOUT = 21, SINGLE = 22, GAP = 23, BOOT = 24, FORCE = 30, BLINER = 31, FLY = 32, TWOOUT = 35, BBUNT = 36, FRONT = 40, BEHIND = 41, TAG = 43, SHALLOW = 44, INFIN = 50, BPOP = 51, BCORNERS = 52, BPICKLE = 53, INFLY = 54, STRIKE3 = 25, THROWN = 33, MOVING = 34, WIDE = 37, TRAIL = 38, SIDE = 39;
  var PROMPT = [1.45, 1.15, .95, .8]; // how soon is a quick start, by level; same as prompt() in the engine
  var RIGHT = 21, FORCED = 22, RANINTO = 23, SHORT = 24, DOUBLED = 25, STAYED = 26, TAGGED = 27, BOLD = 28, SLOW = 29, BADREAD = 30, LOOSE = 35, CAUGHTUP = 36, STOOD = 37, NOUSE = 38, KNEW = 39, AROUND = 70, INTO = 71, UPRIGHT = 72;
  var ROLL = 1, SHORTHOP = 2, LONGHOP = 3, BETWEEN = 4, AIR = 5;

  window.D3Coach = function (K, get, lv) {
    function h(k) { return get()[K[k]]; }
    function sec(t) { return t.toFixed(2) + ' s'; }
    /* on these he is supposed to wait and see before he goes, so going later isn't slow */
    function waits() { return h('first') === 1 && [FRONT, TRAIL, INFIN, THROWN, BBUNT].indexOf(h('lesson')) >= 0; }
    function outs(n) { return n === 0 ? 'Nobody out' : n === 1 ? '1 out' : '2 outs'; }
    function glove() { return h('mode') === 1; }
    function on(b) { return !!(h('mask') & (1 << (b - 1))); }
    function runners(m) { if (m == null) m = h('mask'); return ['Bases empty', 'Runner on first', 'Runner on second', 'Runners on first and second', 'Runner on third', 'Runners on first and third', 'Runners on second and third', 'Bases loaded'][m]; }
    function v(t, saw, fix, why) { return { t: t, saw: saw, fix: fix, why: why || '' }; }

    /* ---------- before the pitch ---------- */
    function scene(quick, reps) {
      var m = h('mask'), o = h('outs'), s = h('spot'), q;
      if (h('pickle')) return '<h3>' + (glove() ? 'Runner caught ' : 'You’re caught ') + ends() + '</h3><p class="g3o">' + outs(o) + '</p><p>' + (!glove() ? 'Go away from the ball. When they throw it, turn around. Stay alive.' : side() ? 'You have the side he was going to. Run him back toward ' + BAG[h('pickle')] + ', then make one throw.' : 'Your teammate runs him back to you. Wait in front of the bag, catch it and tag him.') + '</p>';
      if (glove()) {
        q = quick ? 'Where are you throwing it?' : reps < 24 && lv < 2 ? plan() : 'Know your play before the pitch.';
        return '<h3>' + runners() + '</h3><p class="g3o">' + outs(o) + (h('inn') ? ', infield in' : '') + (sides() ? h('lefty') ? ', lefty up' : ', righty up' : '') + '</p><p>' + q + '</p>';
      }
      var others = m & ~(s ? 1 << (s - 1) : 0), mates = [1, 2, 3].filter(function (b) { return others & (1 << (b - 1)); }).map(function (b) { return BAG[b]; }), also = mates.length ? (mates.length > 1 ? ' Teammates on ' : ' Teammate on ') + mates.join(mates.length > 2 ? ', ' : ' and ').replace(/, (?=third)/, ' and ') + '.' : '';
      q = quick ? s ? 'Go or stay?' : 'Just first, or can you take second?' : reps < 24 && lv < 2 ? think() : 'Know what you’ll do on a grounder, a liner and a fly.';
      return '<h3>' + (s ? 'You’re on ' + BAG[s] : 'You’re up') + '</h3><p class="g3o">' + outs(o) + (h('k3') ? ', two strikes' : '') + (h('inn') ? ', infield in' : '') + '.' + also + '</p><p>' + q + '</p>';
    }
    /* ---------- when one play leads to the next ---------- */
    function runs(n) { return n === 1 ? '1 run' : n + ' runs'; }
    function now() {
      var e = h('nEnd'), n = h('fRuns') + h('nRuns'), o = h('nOuts');
      if (glove()) return e === 1 ? '<b>That’s three outs.</b> ' + (n ? runs(n) + ' scored in the inning.' : 'Nobody scored.') : e === 5 ? '<b>That’s five runs.</b> Shake it off and start a new inning.' : '<b>' + outs(o) + '. ' + runners(h('nMask')) + '.</b>' + (h('nRuns') ? ' ' + runs(h('nRuns')) + ' came in.' : '');
      return e === 2 ? '<b>You scored.</b>' : e === 3 ? '<b>You’re out.</b> Back to the dugout.' : e === 4 ? h('nSpot') ? '<b>Three outs.</b> You were left on ' + BAG[h('nSpot')] + '.' : '<b>Three outs, so it doesn’t count.</b> No run scores when the third out comes first, or when it’s a force or the batter at first.' : '<b>You’re on ' + BAG[h('nSpot')] + ', ' + outs(o).toLowerCase() + '.</b> Next batter’s up.';
    }
    /* ---------- rundowns ---------- */
    function ends() { return 'between ' + BAG[h('pickle')] + ' and ' + BAG[h('pickle') + 1]; }
    function side() { return h('spot') === 3 || h('spot') === 4 ? 1 : 0; } // 1 when he works the base the runner was going to
    function throwsWord(n) { return n === 0 ? 'no throws' : n === 1 ? 'one throw' : n + ' throws'; }
    function pickleGlove() {
      var w = h('why'), n = h('throws'), mine = h('threw2'), gap = Math.round(h('pkGap')), right = Math.round(h('pkRight')), soon = mine && gap - right > 7, late = mine && right - gap > 6, back = BAG[h('pickle')];
      var fix = soon ? 'You threw it with him ' + gap + ' feet from your teammate, so he had room to turn around. Wait until he’s about ' + right + '.' : late ? 'You held it until he was almost there. Throw it when he’s about ' + right + ' feet from your teammate.' : '';
      if (w === GOTHIM) return v(n < 2 ? 'That’s how you do it' : 'Got him in ' + throwsWord(n), n < 2 ? 'You got the out with ' + throwsWord(n) + '.' : '', fix || (n > 2 ? 'Every throw is a chance to drop it. Run at him harder so he has to commit.' : 'Ball up, run right at him, one good throw, tag. Then find the other runners.'), soon ? 'early' : n > 3 && 'early');
      if (w === ESCAPED) return v(h('pickle') === 3 ? 'He scored' : 'He got to ' + BAG[h('pickle') + 1], 'That’s the one place you can’t let him go.', fix || (side() ? 'Get the ball and run him back toward ' + back + '.' : 'Get rid of it early to the far side, so your teammate can run him back to you.'), soon ? 'early' : 'chase');
      return v('He got back to ' + back, 'No harm done. He’s where he started.', fix || (mine ? 'Run at him as hard as you can. He can’t turn around at full speed.' : h('threw2') ? '' : side() ? 'Chase him at full speed, then make one throw when he’s close to your teammate.' : 'Wait a few steps in front of the bag, not on it, so you can tag him before he gets there.'), soon ? 'early' : 'chase');
    }
    function pickleRun() {
      var n = h('throws'), to = h('base');
      if (h('why') === LOOSE) return v(to > h('spot') ? (to === 4 ? 'You made it home' : 'You made it to ' + BAG[to]) : 'You got back to ' + BAG[to], n ? 'They made ' + throwsWord(n) + ' and still didn’t get you.' : '', 'You kept them throwing until something went wrong. That’s how you get out of a pickle.');
      return h('ok') ? v('Out, but you made them work', 'It took them ' + throwsWord(n) + '.', 'That’s enough time for a teammate behind you to move up a base.') : v('Tagged after ' + throwsWord(n), '', n ? 'Turn around as soon as the ball leaves his hand. Waiting until it’s caught is too late.' : 'He had the ball and you ran at him. Go away from the ball and make him throw it.', 'pickle');
    }
    /* ---------- in the outfield ---------- */
    function out() { return glove() && h('spot') > 5; }
    function outPlan() {
      var o = h('outs'), hit = on(1) ? 'to third' : on(2) ? 'home if you can get him, or to second' : 'to second';
      if (o === 2) return 'Two outs, so they’re all running. Catch it and the inning’s over. If it drops, get it in fast.';
      var s = h('spot'), m = h('mask'), run = s === 8 && !on(1) ? ' Grounder to the infield: run in behind first.' : s === 7 && m === 1 ? ' Grounder or a steal: run in behind second.' : s === 6 && m === 2 ? ' If he steals third, run in behind it.' : '';
      if (run) return 'Base hit: throw ' + hit + '.' + run;
      return 'Base hit: throw ' + hit + '.' + (on(3) ? ' Fly ball: he tags from third, so be ready to throw home.' : on(2) ? ' Fly ball: watch the runner on second tag up.' : ' First step on a fly ball is back.');
    }
    /* a steal of second: the side of the batter says which of the two in the middle covers it */
    function sides() { var s = h('spot'); return (s === 3 || s === 4) && h('mask') === 1 && !h('pickle'); }
    function take() { return glove() && h('lesson') === TAKE; }
    function mate() { return h('spot') === 4 ? 'second base' : 'the shortstop'; }
    function whoBag() { return h('lefty') ? 'With a lefty up, the shortstop covers and second base backs up.' : 'With a righty up, second base covers and the shortstop backs up.'; }
    /* bad throws to first */
    function stray() { return glove() && h('lesson') === STRETCH ? h('stray') : 0; }
    function strayTip() {
      if (h('had')) return h('made') || h('over') ? '' : 'You kept it in front. <b>Step back on first!</b>';
      if (h('bstate') === 1 && h('throws') === 1) return lv ? 'Reach for it or go get it?' : h('stray') === 3 ? 'That’s way wide. <b>Leave the bag!</b>' : h('stray') === 2 ? 'You can reach it. <b>Stay on the bag.</b>' : 'Right at you. <b>Stay on the bag.</b>';
      return h('bstate') === 3 ? '' : h('thereT') ? 'See the throw <b>before you stretch.</b>' : 'Not yours. <b>Cover first.</b>';
    }
    function strayVerdict() {
      var w = h('why'), s = h('stray'), t = h('thereT');
      if (w === COVERED) return s === 3 ? v('Caught it and beat him back', 'The throw was too wide to reach from the bag.', 'Ball first, bag second. You did both.') : s === 2 ? v('You reached it', 'The throw was wide, and you kept your foot on the bag.', 'See it first, then stretch. If you stretch too soon, you can’t move to a bad one.') : v('Out at first', 'It was right at you this time.', 'Get to the bag early and expect a bad throw. Then the good ones are easy.');
      if (w === KEPTIT) return v('You saved a base', 'The throw was too wide to reach from the bag, so you went and got it.', 'He’s safe at first, and that’s all he gets. If it goes by you, he’s on second.');
      if (w === LEFTBAG) return v('You could have stayed on the bag', 'The throw was wide, but you could reach it.', 'See how wide it is before you move. If one long step gets you there, keep your foot on the bag.', 'stretch');
      if (w === GOTBY) return s === 3 ? v('It got by you', 'That throw was too wide to reach from the bag.', 'Leave the bag and stop the ball. You give up the out, but he doesn’t get second.', 'stretch') : v('It got by you', 'You could have reached that one from the bag.', 'Stand with your foot on the bag and your glove up, then step toward the ball once you see where it’s going.', 'stretch');
      return v('Nobody was on first', 'It wasn’t hit to you, so the bag was yours.', t > 0 ? 'You got there after ' + sec(t) + '. Go as soon as it’s hit to somebody else.' : 'Go as soon as it’s hit to somebody else, then turn and find the throw.', 'cover');
    }
    function line() { return glove() && h('lesson') === UPLINE; }
    function back() { return (out() || take() || line()) && h('behind') > 0; } // not his ball: he runs in behind the base the throw is going to
    function whyBehind() { var b = h('behind'); if (take()) return whoBag(); if (line()) return 'With nobody on, home doesn’t need you. The throw was going to first, so that’s where you go.'; return b === 1 ? 'On a grounder to the infield, the throw usually goes to first, and right field has the best chance to stop a bad one.' : b === 2 ? (stole() ? 'The catcher was throwing to second.' : 'They were getting the out at second.') + ' Behind that base there’s only you.' : 'The catcher was throwing to third. Behind that base there’s only you.'; }
    function stole() { return h('mph') < 1; }
    function backTip() {
      if (h('had')) return h('canThrow') && !h('threw') ? 'Tap a base to throw.' : ''; var b = BAG[h('behind')];
      return h('bstate') === 3 && h('chaser') === h('spot') ? 'It got away. <b>Go get it.</b>' : h('thereT') ? 'Good spot. Stay in line with the throw.' : take() ? 'He’s stealing and a ' + (h('lefty') ? 'lefty' : 'righty') + '’s up. ' + (lv ? '<b>Cover it or back it up?</b>' : '<b>Run in behind second.</b>') : lv ? 'Not your ball. <b>Back somebody up.</b>' : (stole() ? 'He’s stealing. ' : 'Grounder. ') + (line() ? '<b>Run up the line, behind first.</b>' : '<b>Run in behind ' + b + '.</b>');
    }
    function backVerdict() {
      var b = h('behind'), to = BAG[b], t = h('thereT'), mt = h('movedT');
      if (h('why') === BACKED) return h('had') ? v('You saved a base', 'The throw got away and you were there to stop it.', take() ? 'He stays at second because of you. If it rolls into center, he’s on third.' : 'That’s the job. Every throw in the infield has somebody running in behind it.') : v('Right where you should be', whyBehind(), take() ? 'The throw was good this time. About 10 to 15 feet behind the bag gives you room to stop a bad one.' : mt > 1 ? 'You waited ' + sec(mt) + ' to go. Start in when you see it’s not coming to you.' : 'The throw was good this time. Run in on every one, and you’ll be there for the bad one.');
      return v(line() ? 'You weren’t behind first' : 'Nobody was behind ' + to, whyBehind(), take() ? !mt ? 'When he goes, one of you covers and the other backs up. Nobody stands still.' : 'Leave the bag to ' + mate() + '. Run to a spot 10 to 15 feet behind it, in line with the throw.' : !mt ? 'When the ball isn’t hit to you, you still have a place to run.' : mt > .9 ? 'You waited ' + sec(mt) + ' to go. Start in as soon as you see it’s not coming to you.' : 'Don’t run to the base. Run to a spot well behind it, in line with the throw.', 'backup');
    }
    function whyOut(b) {
      var r = h('rule'), air = h('parCaught');
      if (h('lesson') === OFLY) return 'Catch it first. That’s the whole play.';
      if (r && air) return b === 4 ? 'The runner on third was waiting to tag up. Throw home and he has to stay.' : b === 3 ? 'The runner on second could tag up. Throw to third and he has to stay.' : 'Throw it in to second so nobody moves up.';
      if (r) return b === 3 ? 'With a runner on first, throw to third. He has to stop at second.' : h('mask') ? 'It was too late to get the runner from second. Throw to second base so the batter stays at first.' : 'With nobody on, throw to second. The batter has to stop at first.';
      if (b === 4) return air ? 'He tagged up from third and ran for home. That’s where the ball has to go.' : 'They sent the runner home. That’s where the ball has to go.';
      if (b === 3) return air ? 'He tagged up and ran for third. That’s the runner to stop.' : 'The runner was going for third. That’s the one to stop.';
      return air ? 'He tagged up and ran for second. That’s the runner to stop.' : 'The batter was trying for second. That’s the runner to stop.';
    }
    function shoutOut(x, z) { // the outfielder next to him, then the infield, telling him what they see
      if (lv > 1) return ''; var s = h('spot'), pal = s === 7 ? 'Left: ' : 'Center: ';
      if (h('had') && h('canThrow') && !h('threw')) return lv === 0 && h('best') ? 'Short: “' + ['', '', 'Two! Two!', 'Three! Three!', 'Home! Home!'][h('best')] + '”' : '';
      if (h('bstate') !== 0 || h('had') || h('missed') || !h('ring') || h('t') < .35) return '';
      var r = Math.hypot(x, z) || 1, dx = h('landX') - x, dz = h('landZ') - z, deep = (dx * x + dz * z) / r, side = (dx * z - dz * x) / r, far = Math.hypot(dx, dz);
      if (!h('inAir') || h('up') < .3) return ''; if (far < 1.8) return pal + '“You got it!”'; if (deep > 1.8 && deep > Math.abs(side) * .5) return pal + '“Back! Back!”'; if (deep < -1.8 && -deep > Math.abs(side) * .5) return pal + '“In! In!”'; return pal + '“To your ' + (side > 0 ? 'right' : 'left') + '!”';
    }
    function outVerdict() {
      if (back()) return backVerdict();
      var w = h('why'), b = h('threw'), best = h('best'), t = h('threwT'), m = h('made'), L = h('lesson'), late = t > 1.3, got = h('parCaught') && h('hop') === AIR, mt = h('movedT');
      if (h('quick')) return v('', '', '', w === NOTHROW ? 'slow' : 'outbase');
      if (w === CAUGHT) return v('Caught it', h('outs') + m >= 3 ? 'That’s the third out, and nobody scores.' : '', mt > .8 ? 'You waited ' + sec(mt) + ' to move. On a deeper one you need that time.' : 'You got under it early. Catch it over your throwing shoulder and you’re ready to throw.');
      if (w === DP) return v('You doubled him up', 'You caught it, then threw him out ' + AT[b] + '.', 'Catch it moving toward the base and there’s more on the throw.');
      if (w === OUT) return v('You threw him out ' + AT[b], whyOut(b), late ? 'You held it ' + sec(t) + '. A faster runner beats that throw.' : 'Charge it, crow hop, throw through the cutoff. That’s how it’s done.', late && 'slow');
      if (w === KEPT) return b !== best ? v('It worked this time', whyOut(best), 'You threw to ' + BAG[b] + ' and got away with it. Next time, throw to ' + BAG[best] + '.', 'outbase') : v(h('runs') ? 'You stopped the next runner' : h('parCaught') ? late ? 'You got it in' : 'Quick throw in' : 'No extra base', whyOut(best), late ? 'You held it ' + sec(t) + '. Runners go when they see you holding the ball.' : 'Right base, right away. That saves a run later in the inning.', late && 'slow');
      if (w === WRONG) return v('The throw was ' + AT[best].replace('at ', best === 4 ? '' : 'to '), 'You threw to ' + BAG[b] + '. ' + whyOut(best), 'Before the pitch, look at the runners and pick your base for a hit and for a fly.', 'outbase');
      if (w === LATE) return v('Right base, just late', whyOut(best), late ? 'You held it ' + sec(t) + '. Know where it’s going before you catch it.' : got ? 'Get behind the ball so you catch it coming in. Your throw gets there sooner.' : 'Charge the ball. Every step in makes the throw shorter.', late ? 'slow' : 'charge');
      if (w === BOBBLE) return v('It got off your glove', '', 'In the outfield, get your body in front of it first. If you drop it, keep it close.', 'front');
      if (w === THROUGH) return v('It got past you', '', 'There’s nobody behind you. If you’re not sure you can reach it, take an angle back and get in front of it.', 'angle');
      if (w === NOTHROW) return v('Never hold it out there', best ? whyOut(best) : '', 'As soon as you have it, get it in to a base or your cutoff.', 'slow');
      return v('It dropped', '', mt > .7 ? 'You started ' + sec(mt) + ' after the hit. Move on the sound of the bat.' : 'If it keeps rising as you look at it, go back. If it’s dropping, come in. Run to the spot, then look up.', 'fly');
    }
    /* ---------- on the mound ---------- */
    function mound() { return glove() && h('spot') === 0; }
    function holdVerdict(w) {
      var k = h('keep'), two = h('mask') === 2;
      if (two) {
        if (w === ONTIME) return v('Good time to pitch', k === 2 ? 'The shortstop chased him back and was in his spot again.' : k === 3 ? 'You waited until he stopped walking, so he had no running start.' : 'He was close enough, and his feet were still.', 'Look back at him before every pitch. Some pitches look once, some look twice, so he can’t time you.');
        if (w === PICKED) return v('Picked him off', 'You threw as soon as the shortstop broke for the bag, and he and the ball got there together.', 'Turn toward your glove side, step right at second and throw it knee high over the bag.');
        if (w === CHASED) return v('You sent him back', 'He had to dive, so he’ll take a shorter lead now.', 'To get him, go the moment the shortstop breaks. Every step you wait is a step closer to the bag for him.');
        if (w === EMPTY) return v('Nobody was there', 'The shortstop wasn’t at second, so your throw went into center field and the runner took third.', k === 2 && h('sneak') < 1 && h('keptT') > 3.2 ? 'If the shortstop has gone back to his spot, the play is over. Pitch.' : 'Nobody stands on second. Throw only when you see the shortstop running to the bag.', 'hold');
        if (w === HOLE) return v('Your shortstop was out of his spot', 'He was over by the bag when you pitched, so a ground ball to short goes right through.', 'When he breaks for the bag, throw. If you don’t, wait for him to get back before you pitch.', 'hold');
        if (w === JUMPED) return v('He got a head start', k === 2 ? 'He was way off the bag when you pitched, and your shortstop was about to go.' : 'He was still walking when you pitched, so he was already moving.', k === 2 ? 'When he’s that far off, hold the ball and watch your shortstop. He’ll break for the bag.' : 'Hold the ball until his feet stop.', 'hold');
        if (w === BALKED) return v('Balk', 'You pitched before you came to a stop. He gets third for free.', 'Bring your hands together and stop completely, then pitch.', 'hold');
      }
      if (w === ONTIME) return v('Good time to pitch', k === 3 ? 'You waited until he stopped walking, so he had no running start.' : 'His lead was short and his feet were still.', k === 3 ? 'Holding the ball is a great way to stop a runner who keeps walking.' : 'Don’t take the same amount of time before every pitch, or he’ll learn when to go.');
      if (w === PICKED) return v('Picked him off', k === 2 ? 'He was too far off to get back.' : 'You caught him moving the wrong way.', 'Step right at first and throw it low, next to the bag, so the tag is easy.');
      if (w === CHASED) return v('You sent him back', k === 2 ? 'That lead was too big, and he had to dive.' : 'He was still walking off, and he had to dive.', 'He’ll take a shorter lead now. That helps your catcher as much as an out.');
      if (w === JUMPED) return v('He got a head start', k === 2 ? 'He was way off the bag when you pitched.' : 'He was still walking when you pitched, so he was already moving.', k === 2 ? 'When he’s more than about 12 feet off, throw over first.' : 'Hold the ball until his feet stop, or throw over while he’s moving.', 'hold');
      if (w === WASTED) return v('You didn’t need that one', k === 3 ? 'He’d stopped with a short lead.' : 'His lead was short, and he got back easily.', 'Throw over when he’s too far off or still moving. Every extra throw is one that can get away.', 'hold');
      if (w === BALKED) return v('Balk', 'You pitched before you came to a stop. He gets second for free.', 'Bring your hands together and stop completely, then pitch. You don’t need the stop to throw over.', 'hold');
      return v('You held it too long', 'He was ready to go, and your batter and fielders were waiting.', 'Come set, take one good look, then pitch or throw over.', 'hold');
    }
    function pitchPlan() { // after the pitch he is the fifth infielder
      var o = h('outs'), m = h('mask');
      if (h('lesson') === HOLDON && m === 2) return 'Come set and look back at second. If your shortstop breaks for the bag, turn and throw. If not, wait until the runner stops, then pitch.';
      if (h('lesson') === HOLDON) return 'Come set and stop. Look at his lead. Too far, throw over. Still moving, wait. Short and still, pitch.';
      if (o === 2) return 'Two outs. Hit back to you, throw to first. To the right side, go cover first.';
      if (m === 7) return 'Bases loaded. Hit back to you, go home. Wild pitch, go cover home.';
      if (on(3)) return 'Wild pitch, you cover home. Hit back to you, look him back and throw to first.';
      if (on(1)) return 'Hit back to you, turn and throw to second. Bunt, get the sure out. Base hit, back up third.';
      if (on(2)) return 'To the right side, cover first. Base hit, get behind home and back up the throw.';
      return 'Hit back to you, throw to first. To the right side, go cover first.';
    }
    function whyBack() { return h('cutTo') === 4 ? 'The runner on second was going to try to score, so the throw was coming home.' : 'The runner on first was going to try for third, so that’s where the throw was coming.'; }
    function moundTip(j) {
      if (j === 1) return h('lesson') === COVER ? 'Right side. <b>Cover first.</b>' : '<b>Cover first.</b>';
      if (h('lesson') === WILD) return h('throws') ? '' : 'It got by him. <b>Cover home.</b>';
      if (j === 7 && h('cutTo')) return h('bstate') === 3 && h('chaser') === 0 ? 'It got away. <b>Go get it.</b>' : h('thereT') ? 'Good spot. Stay there in case it gets by.' : lv ? 'Base hit. <b>Back up the throw.</b>' : 'Base hit. <b>Get behind ' + BAG[h('cutTo')] + '.</b>';
      return '';
    }
    function moundVerdict() { // the plays only a pitcher has; anything else reads like any infielder's
      var w = h('why'), t = h('thereT'), L = h('lesson'), j = h('job'), to = BAG[h('cutTo')];
      if (w === BACKED) return h('had') ? v('You saved a run', 'The throw got by him and you were right behind it.', 'That’s why pitchers back up bases. Most games it doesn’t matter. Then one day it does.') : v('Right where you should be', whyBack(), 'The throw was good, so nobody noticed. Your coach did.');
      if (w === NOBACK) return v('Nobody was behind ' + to, whyBack(), t > 0 ? '' : h('movedT') > .9 ? 'You waited ' + sec(h('movedT')) + ' to move. On a base hit, don’t watch it. Run to your spot.' : 'Get about 20 feet behind ' + to + ', in line with the throw. Too close and it gets by you too.', 'backup');
      if (L === WILD) return w === COVERED || w === DP ? v('Out at home', 'It got past the catcher and you beat the runner there.', 'Stay in front of the plate, catch it, and put your glove down on the line. He’ll slide into the tag.') : v('Nobody was covering home', 'When the catcher goes after the ball, home is yours.', t > 0 ? 'You got there after ' + sec(t) + '. Start running the moment it gets by him.' : 'With a runner on third, start running the moment it gets by him.', 'home');
      if (j === 1 && w === COVERED) return v('Out at first, you covering', 'First base had to go get it, so the bag was yours.', t > 3.7 ? 'You got there after ' + sec(t) + '. Take your first step to the right side on every ball hit that way.' : 'Run to the line first, then up the line to the bag. You see the throw, and you stay out of the runner’s way.');
      if (j === 1 && w === NOCOVER) return v('Nobody was on first', 'First base had to go get it, so the bag was yours.', t > 0 ? 'You got there after ' + sec(t) + '. On anything to the right side, go right away.' : 'On anything hit to the right side, run to first. If you’re not needed, no harm done.', 'cover');
      return null;
    }
    /* ---------- behind the plate ---------- */
    function behind() { return glove() && h('spot') === 1; }
    var gone = false; // the runner has taken off
    function calls() { return behind() && h('cutTo') === 4; }
    function catchPlan() { // what a catcher tells himself before every pitch
      var o = h('outs'), m = h('mask');
      if (h('lesson') === BLOCK) return 'If the pitch is going in the dirt, get your body in front of it. If it’s a good one, just catch it.';
      if (h('k3')) return 'Two strikes. If he misses and it gets by you, ' + (o === 2 && m ? 'there are two outs, so he can run.' : 'first base is open, so he can run.');
      if (!m) return 'Nobody on. Grounder to the infield, run up the line and get behind first. Right in front of you, it’s yours.';
      if (m === 7) return 'There’s a force at home. Foot on the plate, catch it, then look to first.';
      if (m === 5) return 'If he steals, throw it through to second. Second base cuts it if third breaks.';
      if (m === 3) return 'If they both go, get the lead runner at third.' + (o < 2 ? ' Base hit, you call the cutoff.' : '');
      if (on(3)) return 'Anything in the dirt, keep it in front. If it gets by, the pitcher covers home.';
      if (on(1)) return 'If he goes, throw to second. Bunt, get the sure out.';
      if (on(2)) return 'If he goes, throw to third. Base hit, stay home and call the cutoff.';
      return 'Anything in front of the plate is yours. Throw to first.';
    }
    function whyCatch(b) {
      var L = h('lesson');
      if (L === STEAL) return b === 3 ? h('mask') === 3 ? 'They both went. The runner going to third is closer to scoring, and it’s your shorter throw.' : 'He was stealing third, so that’s the only play.' : 'He was stealing second, so that’s the play.';
      if (L === CORNERS) return 'Throw it through to second. If the runner on third breaks, second base cuts it and throws home.';
      if (L === WILD && b === 4) return 'The runner on third broke for home, and the pitcher was covering. Short, firm throw.';
      if (L === DROP3) return b === 1 ? 'He could run because ' + (on(1) ? 'there were two outs' : 'first base was empty') + '. You still need the out at first.' : '';
      return '';
    }
    function catchTip() {
      var L = h('lesson');
      if (calls()) return h('holder') === 1 && h('bstate') === 2 ? '' : h('cutDone') === 1 ? 'Here it comes. <b>Glove down on the plate.</b>' : h('cutDone') ? '' : h('want') ? 'You called <b>“Cut ' + ['', 'one', 'two', 'three'][h('want')] + '!”</b>' : lv ? 'Cut it, or let it go?' : 'Step up to the plate. <b>Tap 2nd or 3rd to have it cut,</b> or let it come.';
      if (h('canThrow')) return h('threw') ? '' : 'Tap a base to throw.';
      if (h('had') || h('missed')) return '';
      if (L === COVER) return h('throws') ? 'Foot on the plate. <b>Then look to first.</b>' : 'Bases loaded. <b>Get to the plate.</b>';
      if (h('bobbled')) return 'Pick it up.';
      if (L === WILD) return 'It’s behind you. <b>Go get it.</b>';
      if (L === DROP3) return 'It got by you, and he can run. <b>Go get it.</b>';
      return h('inAir') && h('up') > .9 ? 'Pop-up. <b>Get under it.</b>' : 'In front of the plate. <b>Go get it.</b>';
    }
    function blockVerdict(w) {
      var d = h('dirt'), b = h('block'), where = ['', 'to your left', 'right at you', 'to your right'][d], lead = on(3) ? 'The runner on third' : on(2) ? 'The runner on second' : 'The runner on first';
      if (w === SMOTHER) return v('You smothered it', lead + ' had to stay.', d === 2 ? 'Knees down, glove between them, chin tucked. Let it hit you and drop.' : 'Keep your chest turned toward the plate, so the ball drops in front of you and not off to the side.');
      if (w === TOOK) return v('Good read, just catch it', 'That pitch never got near the dirt.', 'Stay on your feet for a good pitch. You can throw from there if somebody goes.');
      if (w === DOWN) return v('That was a good pitch', 'You went down to block it, and you can’t throw anybody out from your knees.', 'Watch it out of his hand. If it starts low and keeps dropping, go down. If it’s coming at your glove, catch it.', 'block');
      return v('It got by you', 'It bounced ' + where + '. ' + lead + (on(3) ? ' scored.' : ' moved up.'), !b ? 'Don’t reach for it with your glove. Get both knees down and your chest in front of it.' : b !== d ? 'You went ' + ['', 'left', 'straight down', 'right'][b] + '. Watch where it’s headed first, then get your whole body there.' : 'Right spot, just late. With runners on, expect every pitch to be in the dirt.', 'block');
    }
    function catchVerdict() { // only what reads differently from behind the plate
      var w = h('why'), L = h('lesson'), b = h('threw'), best = h('best'), t = h('threwT'), late = t > .75, cb = h('cutBest');
      if (L === BLOCK && h('broke') < 3) return blockVerdict(w);
      if (L === BLOCK) { // blocked it, and he tried to take the base anyway
        var who = 'The ball sat in front of you, and the runner on ' + BAG[on(1) ? 1 : 2] + ' took off.';
        if (w === OUT || w === DP) return v('You blocked it and threw him out', who, late ? 'You held it ' + sec(t) + '. Look up as you grab the ball, so you already know where he is.' : 'Both hands on the ball, feet under you, then throw. A runner who gets caught like that won’t try it again.', late && 'pop');
        if (w === LATE) return v('Right base, just late', who, t > .5 ? 'You held it ' + sec(t) + '. Once the ball stops, get to it, pick it up and throw in one move.' : 'You were quick. Keep the ball closer when you block it and you’ve got him.', t > .5 && 'pop');
        if (w === NOTHROW) return v('He took the base', who, 'Blocking it is half the job. Get up, grab the ball and throw to the base he’s running to.', 'pop');
        if (w === WRONG) return v('The play was ' + AT[best], who, 'Throw to the base in front of the runner, not the one he left.', 'play');
      }
      if (calls()) {
        if (w === CUT) return v('Good call, out ' + AT[cb || h('want')], whyCut(), 'You can see every runner from back there. That’s why it’s your call.');
        if (w === COVERED) return v('Out at home', 'You let it come through, and it beat the runner.', 'Catch it first, then put the tag down. Leave him a lane to the plate until you have the ball. That’s the rule.');
        if (w === NOCOVER) return v('You had him at home', 'Letting it come through was right, but you weren’t at the plate to tag him.', 'On a base hit with a runner on second, get to the front corner of the plate right away.', 'home');
        if (w === NOCUT) return v('You needed to call “Cut ' + ['', 'one', 'two', 'three'][cb] + '”', whyCut(), 'Look at the lead runner as the outfielder picks it up. If he’s going to score easily, find the next one.', 'call');
        if (w === SHOULDGO) return v('Let that one come', 'The throw was on its way to get the runner at home. Cutting it gave him the run.', 'If you think it’s close at home, say nothing and get ready to tag.', 'call');
        if (w === WRONG) return v('The call was “Cut ' + ['', 'one', 'two', 'three'][cb] + '”', whyCut(), 'Find the runner who’s still between bases. That’s where the out is.', 'call');
        return v('Right call, just late', whyCut(), 'Call it before the ball gets to the cutoff man, so he’s already turning.', 'call');
      }
      if (L === STEAL || L === CORNERS) {
        if ((w === OUT || w === DP) && h('cutDone') === 2) return v('Out at home', 'The runner on third broke, so second base cut your throw and threw it back to you.', 'That only works if you throw it firm and low enough to cut. Right through his glove.');
        if (w === OUT || w === DP) return v('You threw him out', whyCatch(b), late ? 'You held it ' + sec(t) + '. A faster runner beats that. Have your feet moving as you catch it.' : 'You let it go in ' + sec(t) + '. Quick feet beat a strong arm.', late && 'pop');
        if (w === LATE) return v('Right base, just late', whyCatch(b), t > .5 ? 'You held it ' + sec(t) + '. The moment he goes, know where you’re throwing. You can tap the base while the pitch is still coming.' : 'You were quick. He just got a good jump on the pitcher.', t > .5 && 'pop');
        if (w === NOTHROW) return v('You never threw it', whyCatch(best), 'When you hear “He’s going,” tap the base. You don’t have to wait for the pitch.', 'pop');
        if (w === WRONG) return v('The play was ' + AT[best], whyCatch(best), 'Before the pitch, look at the runners and decide where you’d throw if they go.', 'play');
      }
      if (L === WILD) {
        if (w === OUT || w === DP) return v('Out ' + AT[b || best], whyCatch(b || best), late ? 'You held it ' + sec(t) + '. He’s running the whole time.' : 'Turn, run right to it, and throw to the pitcher at the plate. That saved a run.', late && 'slow');
        if (w === LATE || w === TOOLATE) return v('The run scored', whyCatch(w === LATE ? b : h('parThrow')), h('movedT') > .5 ? 'You took ' + sec(h('movedT')) + ' to start. Turn and go the moment it hits the dirt.' : 'Run straight to the ball and throw as soon as you have it.', 'loose');
        if (w === NOTHROW || w === THROUGH) return v('He scored on the wild pitch', '', 'Turn and run to it right away. The pitcher is coming to cover the plate, so throw it home.', 'loose');
      }
      if (L === DROP3) {
        if (w === OUT || w === DP) return b === 1 ? v('Strikeout finished', whyCatch(1), late ? 'You held it ' + sec(t) + '. He was still running.' : 'Get your feet around the ball so you throw on the inside of the line, not through the runner.', late && 'slow') : v('Out ' + AT[b || best], whyBase(b || best), /tagged/.test(whyBase(b || best)) ? 'Throw it low, right over the bag, so the tag is easy.' : 'With two outs, any force ends the inning.');
        if (w === LATE || w === TOOLATE || w === NOTHROW || w === THROUGH) return v('He struck out and got to first', whyCatch(1), h('movedT') > .5 ? 'You took ' + sec(h('movedT')) + ' to start. Know before the pitch if he can run.' : 'Find it, pick it up, throw it. Don’t look at him.', 'loose');
      }
      if (L === COVER) {
        if (w === COVERED) return v('Force at home', 'Bases loaded, so you only had to touch the plate. No run scored.', 'As soon as you have it, look to first. A lot of batters are still running.');
        if (w === DP && h('threw')) return v('Home to first, two outs', 'You got the force at the plate, then the batter.', 'That’s the biggest double play in baseball. It saves a run and ends the rally.');
        if (w === NOTHROW) return v('There was one more out', 'You got the force at home, and the batter was still running.', 'Touch the plate, step toward first and throw.', 'slow');
        if (w === NOCOVER) return v('Nobody was on the plate', 'With the bases loaded, every grounder can come home.', 'Get your foot on the front of the plate as soon as it’s hit.', 'home');
      }
      if (w === THROUGH) return v('Nobody picked it up', '', 'Anything that stops in front of the plate is yours. Go get it, and get around it so you’re facing first.', 'charge');
      return null;
    }
    function plan() { if (behind()) return catchPlan(); if (out()) return outPlan(); if (mound()) return pitchPlan(); return first_() + hit_(); }
    function hit_() { // where he goes on a base hit
      if (sides()) return ' If he steals, ' + ((h('spot') === 4) === !!h('lefty') ? 'you cover second.' : 'you back up second.');
      var s = h('spot'), o = h('outs'); if (o === 2 || h('inn') || on(3) && h('mask') !== 5) return '';
      if (h('mask') === 5) return s === 3 ? ' If he steals, get in front of second and watch third.' : s === 4 ? ' If he steals, you cover second.' : '';
      if (on(2)) return s === 5 ? ' Base hit to left, you’re the cutoff for home.' : s === 2 ? ' Base hit to center or right, you’re the cutoff for home.' : '';
      if (on(1)) return s === 4 ? ' Base hit, you line up the throw to third.' : '';
      return s === 3 || s === 4 ? ' One in the gap, go out for the relay.' : '';
    }
    function relay() { return !h('mask'); }
    function catcher() { // he can see the whole play, so he makes the call
      if (h('pickle')) return lv < 2 && h('canThrow') && h('best') ? (h('best') === 4 ? 'Catcher' : h('best') === 2 ? 'Second' : h('best') === 1 ? 'First' : 'Third') + ': “Now! Now!”' : '';
      if (h('job') !== 6 || h('bstate') !== 1 || h('throws') !== 1 || h('cutDone') || lv > 2) return '';
      if (h('lesson') === CORNERS) return four && lv < 3 ? lv === 2 ? 'Four!' : 'Third base: “Four! Four!”' : '';
      var b = h('cutBest'); return lv === 2 ? b ? 'Cut!' : 'Let it go!' : 'Catcher: ' + (!b ? 'let it go!' : (relay() ? 'relay ' : 'cut ') + ['', 'one', 'two', 'three', 'four'][b] + '!');
    }
    var four = false; // he broke for home, and third base is yelling it
    function whyCut() {
      var b = h('cutBest'), to = h('cutTo');
      if (h('lesson') === CORNERS) return b ? 'The runner on third broke for home. The run matters more than the steal, so cut it and get him.' : 'The runner on third stayed put, so let it through and get the one stealing second.';
      if (!b) return 'The throw was on its way to get the lead runner ' + AT[to] + '. Touching it only slows it down.';
      if (b === to) return 'That’s too far for one throw. Two good throws get there sooner than one long one.';
      if (b === 2 && relay()) return 'The batter was still on his way to second. Cut it and get him there.';
      if (b === 2) return 'The throw wasn’t going to get the lead runner, but the batter was heading for second. Get him.';
      if (b === 3) return 'The throw wasn’t going to get the lead runner, but the next one was heading for third. Get him.';
      if (b === 4) return 'The runner didn’t stop at third. Cut it and get him at home.';
    }
    function first_() { // what to have in mind, without saying where the ball is going
      var o = h('outs'), s = h('spot');
      if (o === 2) return 'Two outs. Any force works, so take the closest one.';
      if (h('inn') && on(3) && !(on(1) && on(2))) return 'Infield’s in to cut off the run. If he goes, throw home. If he stays, look him back and get the out at first.';
      if (on(1) && on(2) && on(3)) return 'There’s a force at every base. Home first stops the run.';
      if (on(1) && on(2)) return s === 5 ? 'You’re close to third. That’s the lead runner.' : 'Force at first, second and third. Think two.';
      if (on(1)) return 'Double play is there. Hit to you, go to second. Hit to someone else, cover your bag.';
      if (on(2)) return 'No force at third. Check the runner, then throw to first.';
      if (on(3) && o < 2) return 'On a grounder, look the runner back to third, then get the out at first.';
      return 'Nobody to worry about. Field it clean and throw to first.';
    }
    function think() {
      var o = h('outs'), s = h('spot');
      if (h('k3')) return 'If you swing and miss and it gets past the catcher, can you run to first?';
      if (!s) return 'Hit it, then run hard. On a ground ball, run through the bag. On a hit, look for two.';
      if (h('moving')) return 'You have the steal sign. Peek in on your third step and see where the ball goes.';
      if (o === 2) return 'Two outs, so you’re running on contact, whatever it is.';
      if (s === 1) return 'Grounder: you have to go. Line drive: freeze. Fly ball: halfway.';
      if (s === 2) return on(1) ? 'You’re forced on a grounder. Freeze on a line drive.' : on(3) ? 'Nobody’s forced, and third base is taken. On a grounder, go only if that runner goes.' : 'Nobody’s behind you, so you don’t have to run. Behind you or through: go. In front of you: wait.';
      if (on(1) && on(2)) return 'Bases loaded, so you’re forced. Anything on the ground, go home. In the air, get back and tag.';
      return h('inn') ? 'Infield’s in. Make sure a grounder gets through before you go.' : on(1) ? 'On a fly, get back and tag. If your teammate steals, watch the throw.' : 'You don’t have to go. On a fly, get back and tag.';
    }
    /* ---------- while it happens ---------- */
    var went = '';
    function hitTo(x, z) { // where a base hit sends an outfielder; decided once, as it comes off the bat
      if (!went && h('inAir')) { var r = Math.hypot(x, z) || 1, dx = h('landX') - x, dz = h('landZ') - z, deep = (dx * x + dz * z) / r, side = (dx * z - dz * x) / r; went = Math.abs(side) > 5 && Math.abs(side) > Math.abs(deep) ? 'Cut it off to your ' + (side > 0 ? 'right' : 'left') + '.' : deep > 3 ? 'Get back and cut it off.' : 'Charge it.'; }
      return went || 'Go get it.';
    }
    /* ---------- a fly ball between two men ---------- */
    var WHO = ['the pitcher', 'the catcher', 'first base', 'second base', 'the shortstop', 'third base', 'left field', 'center field', 'right field'];
    function cap(t) { return t.charAt(0).toUpperCase() + t.slice(1); }
    function other() { return WHO[h('duo') - 1]; }
    function whose() { // why it belongs to the man it belongs to
      var s = h('spot'), o = h('duo') - 1, top = h('duoMine') ? s : o, low = h('duoMine') ? o : s, you = top === s;
      if (top === 7) return (you ? 'You’re in center field, and center' : 'Center field') + ' has the call over everybody.';
      if (top > 5) return (you ? 'You’re coming in on it' : 'The outfielder is coming in on it') + ', and that’s easier than an infielder going back.';
      if (low < 2) return cap(WHO[low]) + ' lets an infielder take it whenever one can get there.';
      if (top === 4) return (you ? 'You’re the shortstop, so you have' : 'The shortstop has') + ' the call over the other infielders.';
      return 'Second base has a better angle on it than first base.';
    }
    function voice() { // what you hear on the field
      if (h('bstate') !== 0 || h('had') || h('missed')) return '';
      var n = POSN[h('duo') - 1]; if (h('said') === 1 && !h('heard')) return h('duoMine') ? n + ': “Take it! Take it!”' : 'You: “I got it!”'; if (h('heard')) return n + ': “I got it! I got it!”'; return h('said') === 2 ? 'You: “You take it!”' : '';
    }
    var POSN = ['Pitcher', 'Catcher', 'First', 'Second', 'Short', 'Third', 'Left', 'Center', 'Right'];
    function duoTip() {
      if (h('had')) return 'Got it. Look at the runners.'; if (h('bstate') !== 0) return '';
      if (h('said') === 1) return h('heard') ? 'He called it. <b>Let him have it.</b>' : 'Get under it.'; if (h('said') === 2) return 'Give him room.';
      return lv ? 'It’s between you and ' + other() + '. <b>Call it.</b>' : 'Between you and ' + other() + '. <b>Who has the call?</b>';
    }
    function duoVerdict() {
      var w = h('why'), n = other(), out = h('infly') === 2 ? ' It was an infield fly, so the batter’s out anyway.' : '';
      if (w === CALLED) return v('You called it', whose(), h('saidT') > h('chaseT') - 1.1 ? 'Call it sooner. ' + cap(n) + ' was still coming when you said it.' : 'Loud and early. That’s how nobody gets hurt.');
      if (w === GAVE) return v('Right, that was his', whose(), h('said') === 2 ? 'You told him and got out of the way.' : 'You gave him room. Next time say “You take it!” so he knows.');
      if (w === GAVEUP) return v('That one was yours', whose(), 'When it’s your ball, say “I got it!” and everybody else stops.', 'mine');
      if (w === DROPPED) return v('You called it, then it dropped', 'Once you call it, everybody else stops.' + out, 'Run to the spot first, then wait for it. It’s easier coming in than going back.', 'fly');
      return h('duoMine') ? v(h('said') === 1 ? 'You called it too late' : 'Nobody called it', whose() + out, (h('said') === 1 ? cap(n) + ' was already there, so you both backed off. ' : 'You and ' + n + ' each waited for the other, and it dropped. ') + 'As soon as you know you can get it, yell “I got it!”', 'mine')
        : v(h('said') === 1 ? 'You both called it' : 'You ran into each other', whose() + out, h('said') === 1 ? 'You called for it, but he has the call over you. When you hear him, get out of the way.' : 'Say “You take it!” and give him room.', 'mine');
    }
    function tip(reps, x, z) {
      if (h('lesson') === HOLDON && glove()) { var f = Math.round(h('hLead')); return h('phase') !== 2 || h('kept') || lv > 1 || reps > 20 ? '' : !h('canHold') ? 'Come to a <b>full stop</b> first.' : h('mask') === 2 ? h('sneak') ? 'Shortstop’s going! <b>Throw!</b>' : lv ? 'He’s <b>' + f + ' feet</b> off.' : h('hMove') ? f + ' feet and still walking. <b>Wait.</b>' : h('keep') !== 2 ? f + ' feet and still. <b>Pitch.</b>' : h('keptT') || f > 13 ? f + ' feet. That’s a lot. <b>Watch your shortstop.</b>' : 'He went back. <b>Pitch.</b>' : lv ? 'He’s <b>' + f + ' feet</b> off.' : h('hMove') ? f + ' feet and still walking. <b>Wait, or throw over.</b>' : h('keep') === 2 ? f + ' feet. That’s too far. <b>Throw over.</b>' : f + ' feet and still. <b>Pitch.</b>'; }
      if (h('phase') === 2 && h('lesson') === BLOCK) return h('broke') === 2 ? lv > 1 ? '' : 'He’s going! <b>Throw to ' + BAG[on(1) ? 2 : 3] + '.</b>' : lv > 1 || reps > 20 || h('block') ? '' : lv ? 'In the dirt? <b>Get in front of it.</b>' : 'In the dirt: <b>block it.</b> A strike: <b>don’t tap.</b>';
      if (h('phase') === 2) return went = ''; if (h('duo') && !h('over')) return lv > 1 || reps > 30 ? '' : duoTip(); if (reps > 20 || lv > 1) return ''; var q = h('quick');
      if (h('pickle')) { if (h('over')) return ''; var me = h('holder') === h('spot'); if (!glove()) return h('bstate') === 1 ? 'He threw it. <b>Turn around!</b>' : h('bstate') === 3 ? 'Bad throw. <b>Run!</b>' : ''; return me ? h('best') ? '<b>Throw it!</b>' : 'Run right at him. Not yet.' : h('bstate') === 1 && !h('threw2') ? 'Here it comes. <b>Catch it and tag him.</b>' : 'Stay in front of the bag, glove up.'; }
      if (glove()) {
        if (q) return h('had') ? 'Tap the base.' : ''; if (h('canCatch')) return h('mittUp') ? 'Glove’s up. Watch it in.' : h('catchIn') < .5 ? '<b>Catch it!</b>' : 'Here it comes. Get ready to <b>catch it.</b>';
        if (behind() && !line()) return catchTip();
        if (back()) return backTip(); if (stray() && h('job') === 1) return strayTip();
        if (out() && !h('canThrow')) return h('had') || h('missed') ? '' : h('bobbled') ? 'Pick it up.' : h('inAir') && h('up') > .3 ? 'Fly ball. <b>Run to the green circle on the map.</b>' : h('job') === 5 ? 'Base hit. <b>' + hitTo(x, z) + '</b>' : '';
        if (h('canThrow') && h('lesson') === LOOK && lv < 2 && !h('threw')) return h('looked') ? 'He’s going back. <b>Throw to first.</b>' : lv ? 'Is that runner creeping off?' : 'He’s creeping off ' + BAG[on(3) ? 3 : 2] + '. <b>Look at him.</b>';
        if (h('canThrow')) return h('threw') ? '' : 'Tap a base to throw.';
        if (mound() && h('job') !== 5) return moundTip(h('job'));
        if (h('had') || h('missed')) return '';
        var j = h('job'); if (j === 5) return h('bobbled') ? 'Pick it up.' : h('lesson') === BUNT ? 'Bunt! <b>Charge it.</b>' : h('inAir') && h('up') > .3 ? 'Get under it.' : 'Slide your left thumb to the ring.';
        if (j === 6) return h('cutDone') ? '' : h('throws') ? h('want') ? 'Cutting it' + (h('want') === 4 ? ' home.' : ' to ' + BAG[h('want')] + '.') : h('lesson') === CORNERS ? 'If third breaks, <b>tap Home to cut it.</b> If not, let it go.' : 'Tap a base to cut it, or let it go.' : h('thereT') ? 'Good spot. Hands up.' : h('lesson') === CORNERS ? 'He’s stealing. <b>Get in front of second.</b>' : 'Base hit. <b>Line up the throw to ' + BAG[h('cutTo')] + '.</b>';
        if (take() && j === 2) return h('thereT') ? 'Glove up. Catch it, then tag.' : 'He’s stealing and a ' + (h('lefty') ? 'lefty' : 'righty') + '’s up. ' + (lv ? '<b>Cover it or back it up?</b>' : '<b>Cover second.</b>');
        return j >= 1 && j <= 4 ? (h('lesson') === BUNT ? 'Bunt! ' : h('lesson') === CORNERS ? 'He’s stealing. ' : 'Not yours. ') + '<b>Cover ' + BAG[j] + '.</b>' : '';
      }
      if (q) return ''; var a = h('act'), s = h('spot');
      if (h('k3')) return a || h('over') ? '' : lv ? 'It got past him. Can you run?' : h('k3') === 1 ? 'It got past him, and ' + (on(1) ? 'there are two outs' : 'first base is empty') + '. <b>Run!</b>' : 'It got past him, but there’s a runner on first. <b>You’re out.</b>';
      if (h('lesson') === WIDE) return h('base') === 1 && a !== 1 ? h('bstate') !== 3 ? h('throws') === 1 && h('bstate') === 1 ? 'Find the ball.' : '' : lv ? 'It got away. How far?' : h('behind') === 2 ? 'It got away. <b>Go to second!</b>' : 'He’s right there with it. <b>Stay.</b>' : h('base') ? '' : h('feet') > 30 ? 'Run <b>through</b> the bag, then look right.' : '';
      if (h('lesson') === SIDE && (h('caught') || s === 2) && !h('over')) { var cl = h('side') === 1 ? 'left' : 'right', go2 = h('side') === 1 ? 'right' : 'left'; if (h('goal') < 4) return h('feet') > 150 || s === 3 ? 'They’re sending you. <b>Go home!</b>' : ''; return h('feet') < 222 || !h('throws') || a === 5 ? '' : lv ? 'Which side is the catcher on? <b>Slide to the other one.</b>' : 'The catcher’s on your ' + cl + '. <b>Slide ' + go2 + '.</b>'; }
      if (h('lesson') === TRAIL && !h('over')) return h('base') > s || a === 1 && h('parBase') > s ? '' : lv ? 'Watch the runner on third. <b>Is he going?</b>' : h('parBase') > s ? 'He’s going home, so third’s open. <b>Go!</b>' : a === 1 ? 'He stayed. <b>Get back!</b>' : 'He’s staying on third. <b>So are you.</b>';
      if (h('moving') === 1 && a === 1 && !h('mustTag')) return lv ? 'Peek in. Is it on the ground or in the air?' : h('inAir') && h('up') > .1 && h('outs') < 2 ? 'It’s in the air. Can they catch it?' : h('outs') === 2 ? 'Two outs. <b>Don’t stop.</b>' : 'On the ground. <b>Keep going.</b>';
      if (h('mustTag')) return 'It was caught. Get back!'; if (h('infly') === 2 && !h('caught')) return a === 1 ? '' : lv ? 'Infield fly. Do you have to run?' : 'Infield fly. The batter’s out, so <b>you don’t have to run.</b>'; if (h('lesson') === THROWN && (h('base') > s || a === 1) && h('goal') < s + 2 && (h('throws') || h('holder') > 5 && h('bstate') === 2)) return !h('throws') ? 'They’ll throw home. <b>Watch how high it is.</b>' : h('throws') > 1 || h('cutDone') ? '' : lv ? 'Over the cutoff man, or right at him?' : h('cutBest') ? 'It’s over his head. <b>Go!</b>' : 'He can cut that one. <b>Stay.</b>'; if (h('lesson') === BCORNERS) return a !== 0 ? '' : h('cutDone') === 1 ? 'It’s through. <b>Go!</b>' : h('cutDone') === 2 ? 'He cut it. <b>Stay.</b>' : h('throws') ? 'Is he cutting it?' : 'Your teammate’s stealing. Watch the throw.'; if (a === 0 && s) return h('lesson') === BBUNT ? h('inAir') ? 'Popped up. <b>Wait.</b>' : 'Bunt’s down. Go or stay?' : h('inAir') ? h('up') < .3 ? 'Line drive. Freeze until it’s through.' : 'Up in the air. Is it deep enough?' : 'Read it. Go or stay?'; if (a === 3) return 'If it drops, go. If it’s caught, back.';
      return '';
    }
    function watch(x, z) { // what to look at while the right play runs
      if (h('duo') && h('phase') > 2) return h('bstate') !== 0 ? 'Caught. Now check the runners.' : !h('said') ? 'Between you and ' + other() + '.' : h('duoMine') ? '<b>“I got it!”</b>' : '<b>“You take it!”</b>';
      if (glove()) {
        if (h('lesson') === HOLDON) return h('kept') === 2 ? h('mask') === 2 ? 'The shortstop’s there. <b>Turn and throw.</b>' : 'Too far off. <b>Throw over.</b>' : h('kept') ? 'Short lead, feet still. <b>Pitch.</b>' : h('hMove') ? 'He’s still walking. <b>Wait.</b>' : 'Come set and <b>look at his lead.</b>';
        if (h('lesson') === BLOCK) return h('dirt') ? 'In the dirt. <b>Knees down, chest over it.</b>' : 'Good pitch. <b>Just catch it.</b>';
        var j = h('job'); if (h('phase') === 2) { went = ''; return 'Watch your spot.'; } if (calls() && !h('made')) return h('cutDone') === 2 ? 'Cut. <b>' + bagName(h('cutBest')) + '.</b>' : h('cutDone') ? 'Let it come. <b>Tag him.</b>' : 'Get to the plate and <b>look at the runners.</b>'; if (j === 7 && h('cutTo')) return 'Get behind <b>' + BAG[h('cutTo')] + '</b>, in line with the throw.'; if (h('lesson') === WILD && !h('throws')) return 'It got by him. <b>Go cover home.</b>'; if (j === 6 && !h('made')) return h('cutDone') === 2 ? '<b>Cut it</b>, then ' + BAG[h('cutBest')] + '.' : h('cutDone') ? 'Let it go through.' : h('throws') ? 'In line, hands up.' : 'Get between the ball and ' + BAG[h('cutTo')] + '.'; if (h('throws')) return h('made') ? '' : 'Throw’s on its way to ' + BAG[h('th' + Math.min(1, h('throws') - 1))] + '.';
        if (back()) return h('had') || h('holder') === h('spot') ? 'Has it. Now get it in.' : h('bstate') === 3 ? 'It got away, and <b>he’s right there.</b>' : 'Not his ball. <b>Run in behind ' + BAG[h('behind')] + '.</b>';
        if (out()) return h('throws') || h('holder') === h('spot') ? h('lesson') === OFLY ? 'Got it.' : 'Has it. <b>' + bagName(h('parThrow')) + '.</b>' : h('inAir') && h('up') > .3 ? 'Run to the spot, then wait for it.' : hitTo(x, z).replace('Charge it.', 'Charge it, and stay in front of it.');
        if (j === 5 && h('lesson') === LOOK && h('had')) return 'He looks at the runner, then <b>throws to first.</b>';
        if (j === 5) return h('had') ? h('parThrow') ? 'Has it. <b>' + bagName(h('parThrow')) + '.</b>' : 'Has it. <b>Hold it.</b>' : h('inAir') && h('up') > .3 ? 'Get under it early.' : 'Come get it on a good hop.';
        return j >= 1 && j <= 4 ? 'Not your ball. <b>Go cover ' + BAG[j] + '.</b>' : '';
      }
      if (h('phase') === 2) return 'Watch the ball off the bat.'; var a = h('act'), s = h('spot'), g = h('goal');
      if (h('k3') === 2) return 'Runner on first, so <b>you’re already out.</b>'; if (h('mustTag')) return 'Caught. <b>Get back.</b>'; if (h('infly') === 2) return 'Batter’s out. <b>Stay close.</b>'; if (h('moving') === 1 && a === 1) return h('inAir') && h('up') > .3 ? 'It’s in the air.' : '<b>Keep going.</b>'; if (a === 1) return h('base') > s || g > s + 1 ? '<b>Keep going</b> to ' + BAG[g] + '.' : s ? '<b>Go now.</b>' : 'Run hard.'; if (a === 3) return '<b>Halfway.</b> See if it drops.'; if (a === 2) return '<b>Back</b> to the bag.'; if (a === 0 && s) return '<b>Wait.</b> Read it.'; return '';
    }
    function shown() { // the title once he has watched it
      if (h('duo')) return h('duoMine') ? 'Your ball, so you call it' : 'His ball, so you let him have it';
      if (back()) return 'Behind ' + BAG[h('behind')] + ', just in case';
      if (out()) return h('lesson') === OFLY ? 'That’s the catch' : 'That’s the throw, ' + (h('parThrow') === 4 ? 'home' : 'to ' + BAG[h('parThrow')]);
      if (glove() && h('lesson') === HOLDON) return h('keep') === 2 ? h('mask') === 2 ? 'The shortstop broke for the bag, so throw' : 'Too far off, so throw over' : h('keep') === 3 ? 'Wait for him to stop, then pitch' : 'Short lead, so pitch';
      if (glove() && h('lesson') === BLOCK) return h('broke') === 3 ? 'Block it, then throw him out' : 'That’s how you block it';
      if (calls()) return h('cutBest') ? 'The call is “Cut ' + ['', 'one', 'two', 'three'][h('cutBest')] + '”' : 'Let it come and tag him';
      if (glove() && h('job') === 7) return 'Behind ' + BAG[h('cutTo')] + ', just in case';
      if (glove() && h('job') === 6) return !h('cutBest') ? 'Let that one go through' : relay() ? 'That’s the relay to third' : 'Cut it, then throw ' + (h('cutBest') === 4 ? 'home' : 'to ' + BAG[h('cutBest')]);
      if (glove()) { var m = h('made'), t = h('parThrow'); return m > 1 ? 'That’s the double play' : t ? 'That’s the play, ' + AT[t] : 'That’s the play'; }
      var b = h('spot'), g = h('on') === 3 ? 4 : h('base'); if (h('k3') === 2) return 'You were already out'; return h('on') === 2 ? 'Run it out anyway' : g === b ? 'Stay put on that one' : g === 4 ? 'That one scores you' : 'You get to ' + BAG[g];
    }
    function reason() { if (h('duo')) return whose(); if (stray()) return h('stray') === 3 ? 'That throw was too wide to reach, so leave the bag and stop it. Then step back on first if there’s time.' : 'You could reach that one, so keep a foot on the bag and step toward the ball.'; if (calls()) return h('cutBest') ? whyCut() : 'The throw beats the runner, so say nothing and get ready to tag him at the plate.'; if (behind() && !line() && whyCatch(h('parThrow'))) return whyCatch(h('parThrow')); if (back()) return whyBehind() + ' Most throws are fine. You run in for the one that isn’t.'; if (out()) return whyOut(h('parThrow')); if (glove() && h('job') === 7) return whyBack() + ' Get about 20 feet behind the base, in case it gets away.'; return glove() && h('job') === 6 ? whyCut() : glove() ? h('job') !== 5 && h('job') ? whoHas() + 'your job was ' + BAG[h('job')] + '. Get there early and give your teammate a target.' : h('caught') && h('parMade') > 1 ? 'The runner took off before it was caught, so he has to get back to ' + BAG[h('parThrow')] + '. Your throw beats him there, and you don’t need a tag.' : h('caught') ? 'Catch it first, then look for a runner who’s too far off his base.' : whyBase(h('parThrow')) : rule(); }
    function whoHas() { return h('lesson') === WILD ? 'The catcher had to go get it, so ' : mound() && h('job') === 1 ? 'First base had to field it, so ' : h('lesson') === BUNT ? h('job') === 1 ? 'First base charges a bunt, so ' : 'It was bunted, so ' : h('lesson') === CORNERS ? 'He was stealing, so ' : 'It wasn’t hit to you, so '; }
    function lessons() { // every situation the game deals, in plain words
      return glove() ? [[ROUTINE, 'Bases empty'], [TWO, 'Double play balls'], [LAST, 'Two outs'], [IN, 'Infield in'], [THIRD, 'First and second'], [LOADED, 'Bases loaded'], [SLOWR, 'Slow rollers'], [EAT, 'When to hold the ball'], [LOOK, 'Looking the runner back'], [RANGE, 'Balls to your side'], [POP, 'Pop-ups'], [CALL, 'Calling for the ball'], [LINER, 'Line drives'], [COVER, 'Covering your bag'], [CUTOFF, 'Cutoffs and relays'], [BUNT, 'Bunts'], [CORNERS, 'First and third'], [TAKE, 'Steals of second'], [STRETCH, 'Bad throws to first'], [WILD, 'Wild pitches'], [BACKUP, 'Backing up bases'], [BLOCK, 'Blocking pitches'], [UPLINE, 'Backing up first'], [HOLDON, 'Holding runners on'], [STEAL, 'Throwing out runners'], [DROP3, 'Dropped third strikes'], [OFLY, 'Fly balls'], [OTAG, 'Runners tagging up'], [OHIT, 'Outfield base hits'], [OGAP, 'Balls in the gap'], [OBACK, 'Running in to back up a base']] :
        [[RUNOUT, 'Running out a grounder'], [SINGLE, 'Base hits'], [GAP, 'Balls in the gap'], [BOOT, 'Bobbled balls'], [FORCE, 'Forced on a grounder'], [BLINER, 'Line drives'], [FLY, 'Fly balls'], [TAG, 'Tagging up'], [SHALLOW, 'Shallow flies'], [BPOP, 'Infield pop-ups'], [TWOOUT, 'Two outs'], [BBUNT, 'Bunts'], [FRONT, 'Grounders in front of you'], [BEHIND, 'Grounders behind you'], [INFIN, 'Infield in'], [TRAIL, 'Following the runner on third'], [WIDE, 'Overthrows at first'], [SIDE, 'Sliding around the tag at home'], [THROWN, 'Taking a base on the throw home'], [MOVING, 'Hit while you’re stealing'], [BCORNERS, 'First and third'], [INFLY, 'Infield fly rule'], [STRIKE3, 'Dropped third strike']];
    }
    function shout() { // quick reads, when it was wrong
      if (glove()) return h('why') === NOTHROW ? 'Too long' : bagName(h('best')); return h('why') === SLOW ? 'Too long' : h('wantsGo') ? h('spot') ? 'Go' : 'Take two' : 'Stay';
    }
    function bagName(b) { return b === 4 ? 'Home' : b ? BAG[b].charAt(0).toUpperCase() + BAG[b].slice(1) : 'Hold it'; }

    /* ---------- why that base ---------- */
    function whyBase(b) {
      var o = h('outs'), s = h('spot');
      if (!b && h('lesson') === EAT) return 'It was hit so softly that he was going to beat any throw.' + (on(1) ? ' The runner from first had too big a start too. A bad throw lets them both move up.' : ' A bad throw there gives him second base.');
      if (!b) return 'Nobody could be thrown out, so the smart play is to hold the ball and keep the runners where they are.';
      if (o === 2) return b === 1 ? 'With two outs, take the out you’re surest of. The runners don’t matter once you get it.' : 'With two outs, any force ends the inning. ' + bagName(b) + ' was the easiest one.';
      if (h('lesson') === BUNT && b < 4) return b === 1 ? 'A bunt is an out they’re giving you. Take the sure one at first.' : 'It was bunted too hard, so there was plenty of time to get the lead runner ' + AT[b] + '.';
      if (b === 4 && h('inn') && !(on(1) && on(2))) return 'He ran on contact. That’s why you’re playing in. Throw home and get him.';
      if (b === 4) return on(1) && on(2) && on(3) ? 'Bases loaded, so home is a force. Get the out there and no run scores.' : 'The runner was trying to score, and your throw beats him.';
      if (behind() && whyCatch(b)) return whyCatch(b);
      if (b === 3) return on(1) && on(2) ? 'He was forced at third, and that’s the runner closest to scoring.' : 'The runner was trying for third, so that’s where you could get him. It wasn’t a force, so he has to be tagged.';
      if (b === 2) return on(1) ? 'The runner from first has to run. Get him at second and there’s still time to turn two.' : 'He was too far off second.';
      if (h('lesson') === SLOWR) return 'On a slow roller there’s only time for the batter. Get the sure out at first.';
      if (h('inn')) return 'The runner on third held, so the sure out is at first.';
      if (on(3) && s !== 2 && s !== 5) return 'You were playing back, so you give up the run and take the sure out at first.';
      if (on(1)) return 'It took too long to get the lead runner. Take the sure out at first.';
      if (on(2) || on(3)) return 'He wasn’t forced and he didn’t run, so the out is at first.';
      return 'Nobody’s on, so the only out is at first.';
    }
    function hopFix() {
      var hop = h('hop'), off = Math.abs(h('off')), dived = h('how2') === 4;
      if (dived) return 'Good try. A diving stop is a hard one to hang on to.';
      if (hop === BETWEEN) return 'You caught it on the in-between hop, on its way up. Step in and get it right off the dirt, or back up and take it coming down.';
      if (off > 1.6) return 'It was ' + Math.round(off) + (Math.round(off) === 1 ? ' foot' : ' feet') + ' to your side. Move your feet first and get your chest in front of it.';
      if (hop === SHORTHOP) return 'That was a short hop. Get your glove down early and push it out to meet the ball.';
      return 'Watch it all the way into your glove, then think about the throw.';
    }
    function gloveVerdict() {
      if (h('lesson') === HOLDON) return holdVerdict(h('why'));
      if (h('duo')) return duoVerdict();
      if (h('why') === NOCATCH) return v('The throw got by you', 'You were at ' + (BAG[h('job')] || 'your bag') + ', but your glove wasn’t up.', h('thereT') > 0 ? 'Watch it out of his hand. Tap Catch just before it gets to you.' : 'Get to the bag first. Then watch it in and tap Catch just before it gets to you.', 'mitt');
      if (out()) return outVerdict(); if (h('pickle')) return pickleGlove();
      var cv = behind() && !line() && !h('quick') && catchVerdict(); if (cv) return cv; if ((take() || line()) && back()) return backVerdict(); if (stray() && h('job') === 1) return strayVerdict();
      var mv = mound() && !h('quick') && h('job') !== 5 && moundVerdict(); if (mv) return mv;
      var w = h('why'), b = h('threw'), best = h('best'), t = h('threwT'), L = h('lesson'), m = h('made'), sp = h('s' + (b || 1)), job = h('job'), hop = h('hop'), jobBag = job >= 1 && job <= 4 ? BAG[job] : '';
      if (h('quick')) return w === NOTHROW ? v('', '', '', 'slow') : v('', '', '', best === 2 ? 'second' : best === 1 ? 'first' : 'lead');
      if (w === CUT) return v(relay() ? 'Great relay, out ' + AT[b] : 'You cut it and got him ' + AT[b], whyCut(), h('cutOff') > 3 ? 'You reached for it. Line up straight between the ball and the base so it comes to your chest.' : 'In line, hands up, quick feet. That’s how you stop a big inning.');
      if (w === LETGO) return v('Smart to let it go', whyCut(), 'You were in line, so you could have cut it if the throw was off.');
      if (w === OFFLINE) return v('Out of line', 'The throw went ' + Math.round(h('cutOff')) + ' feet to your side.', h('thereT') ? 'Stay in line until the ball gets to you.' : L === CORNERS ? 'When he takes off, get straight between home and second, with your hands up.' : 'As soon as it’s a base hit, get straight between the ball and ' + BAG[h('cutTo')] + ', with your hands up.', 'line');
      if (w === NOCUT) return v(relay() ? 'You needed to relay it' : 'You needed to cut that one', whyCut(), L === CORNERS ? 'Look at the runner on third while the ball’s in the air, and listen for “Four!”' : 'Listen for your catcher, and peek at the runners before the throw gets to you.', 'cut');
      if (w === SHOULDGO) return v('Let that one go', whyCut(), 'If the throw is good and it has the lead runner, get out of the way.', 'cut');
      if (h('job') === 6 && w === WRONG) return v('The play was ' + AT[h('cutBest')], whyCut(), 'Know where the runners are before the ball gets to you.', 'cut');
      if (h('job') === 6 && w === LATE) return v('Right idea, just late', whyCut(), 'Start turning your feet toward the base as you catch it.', 'slow');
      if (w === DP) {
        if (job !== 5) return v(m > 2 ? 'Triple play' : 'You turned two', 'You were on ' + jobBag + ' when the throw got there, then threw to ' + (BAG[b] || 'first') + '.', 'That’s what covering your bag gets you. Next time, catch it already moving toward ' + (BAG[b] || 'first') + '.');
        if (h('caught')) return v('Double play', 'You caught it, and the runner was too far off his base.', 'On a line drive with runners on, look for the runner who left early.');
        return v(m > 2 ? 'Triple play' : 'Double play', whyBase(b), t > .9 ? 'You had time to spare. A quicker throw makes it work on a fast runner too.' : 'Clean hands and a quick throw. That’s how you turn two.');
      }
      if (w === OUT) return v('Out ' + AT[b || best || 1], whyBase(b || best), hop === BETWEEN ? 'You got away with a tough hop. Step in or back up so you catch it low or coming down.' : t > 1.1 ? 'You held it ' + sec(t) + ' before throwing. ' + (sp < .5 ? 'A faster runner beats that.' : 'You had time, but get used to letting it go sooner.') : L === SLOWR || L === BUNT ? 'You came and got it. Waiting back on that one lets him beat it.' : h('how2') === 3 ? 'Good backhand. Plant your back foot and throw.' : 'Good feet, clean hands, right base.', t > 1.1 && 'slow');
      if (w === ONE) return v('One out, not two', whyBase(2), 'The double play was there. You let it go in ' + sec(t) + '. Get it to second sooner so your teammate has time for the throw to first.', 'slow');
      if (w === FROZE) return v('You froze him and got the out', 'You looked at the runner on ' + BAG[on(3) ? 3 : 2] + ', he went back, and there was still time to get the batter.', t > 1.3 ? 'You held it ' + sec(t) + '. One quick look is enough. Then throw.' : 'One quick look, then a strong throw. That keeps him right where he is.', t > 1.3 && 'slow');
      if (w === RAN) return v(on(3) ? 'You got the out, but he scored' : 'You got the out, but he took third', h('looked') ? '' : 'He was creeping off ' + BAG[on(3) ? 3 : 2] + ', and he took off as soon as you threw.', 'Nobody was forcing him, so look at him first. Once he steps back, throw to first.', 'look');
      if (w === TOOLATE) return v('Too late for the out', whyBase(h('parThrow')), h('movedT') > .5 ? 'You took ' + sec(h('movedT')) + ' to start. Holding it was right by then, but start sooner and you have him.' : 'Holding it was right by then. Come get the ball next time, and there’s time to throw.', h('movedT') > .5 ? 'start' : 'charge');
      if (w === HELD) return v('Smart to hold it', '', whyBase(0) + (h('lesson') === EAT ? ' Pick it up and walk it in.' : ''));
      if (w === WRONG) return v(best ? 'The play was ' + AT[best] : 'Hold on to it', (b ? 'You threw to ' + BAG[b] + (m ? ' and got an out, but there was a better one. ' : '. ') : '') + whyBase(best), h('lesson') === EAT ? 'If he’s almost at the bag when you pick it up, keep it.' : 'Before every pitch, say it to yourself: if it’s hit to me, where am I going?', 'play');
      if (w === LATE) return v('Right base, just late', whyBase(b), t > .95 ? 'You held it ' + sec(t) + '. Decide before the pitch, and throw as soon as you have it.' : h('how2') === 4 ? 'Great stop. From the ground there isn’t much time.' : L === SLOWR || L === BUNT ? 'Charge it. Every step in saves time on both ends.' : 'You waited back for it. Come get the ball and it gets there sooner.', t > .95 ? 'slow' : 'charge');
      if (w === BOBBLE) return v('It got off your glove', '', hopFix(), hop === BETWEEN ? 'hop' : 'front');
      if (w === THROUGH) return v('It got through', '', h('movedT') > .45 ? 'You started moving ' + sec(h('movedT')) + ' after contact. Be on the balls of your feet as the pitch comes in.' : L === RANGE ? 'Run to where the ball is going, not where it is. If you can’t get there, dive.' : 'Get to the spot first, then get your glove down.', h('movedT') > .45 ? 'start' : 'front');
      if (w === NOTHROW) return best ? v('You had a play ' + AT[best], whyBase(best), 'You held on to it too long. Even a quick look costs you a step.', 'slow') : v('Too long with the ball', '', 'Get it back to the pitcher and be ready for the next one.', 'slow');
      if (take() && w === COVERED) return v('Out at second', whoBag(), 'Get there, catch it first, then put your glove straight down in front of the bag. He slides into the tag.');
      if (take() && w === NOCOVER) return v(h('thereT') > 0 ? 'Safe at second' : 'Nobody was on second', whoBag(), h('thereT') > 0 ? 'You got there after ' + sec(h('thereT')) + '. Go as soon as you see him take off.' : 'Look at the batter before every pitch, so you already know the bag is yours.', 'cover');
      if (w === COVERED) return v('Right where you should be', L === BUNT || L === CORNERS ? whoHas() + 'you covered ' + (jobBag || 'it') + '.' : 'It wasn’t your ball, so you covered ' + (jobBag || 'your spot') + '.', L === BUNT && h('spot') === 3 ? 'On every bunt, second base goes to first. That’s the one teams forget.' : job === 1 ? 'Find the bag first, then stretch for the throw.' : L === CORNERS ? 'Straddle the bag, put the tag down, then look at third right away.' : h('outs') < 2 && on(1) && h('had') && !h('threw') && jobBag === 'second' ? 'There wasn’t time to turn two on this one, so holding on to it was smart.': 'Every ground ball gives everyone a job. You did yours.');
      if (w === NOCOVER) return v(h('parMade') === 0 ? 'No play there' : 'Nobody was on ' + (jobBag || 'the bag'), jobBag ? L === BUNT || L === CORNERS ? whoHas() + jobBag + ' is your bag.' : 'When it isn’t hit to you, you have ' + jobBag + '.' : '', h('thereT') > 0 ? 'You got there after ' + sec(h('thereT')) + '. Break for the bag as soon as you see who has the ball.' : 'Break for the bag as soon as you see who has the ball.', 'cover');
      if (w === CAUGHT) return v('Caught it', '', h('parMade') > 1 && m < 2 ? 'The runner was way off ' + BAG[h('parThrow')] + '. As soon as you catch a liner, look for him and throw there.' : L === POP ? 'Good. Call it loud, so nobody runs into you.' : on(1) || on(2) || on(3) ? 'Now find the runners. If one is too far off, throw behind him.' : 'Good hands.');
      if (h('infly') === 2) return v('It dropped, but the batter’s out', 'Runners on first and second with less than two outs, so it was an infield fly.', 'The runners don’t have to go. Pick it up and look for one who left. Next time, get under it early and call it.', 'fly');
      return v('It dropped', '', 'Get under it early, then wait for it. It’s easier coming in than going back.', 'fly');
    }
    /* ---------- on the bases ---------- */
    function rule() { // the rule for this kind of ball, in one breath
      var L = h('lesson'), s = h('spot'), two = h('outs') === 2;
      if (h('k3')) return h('k3') === 2 ? 'With a runner on first and less than two outs, strike three is an out even if the catcher drops it.' : 'You can run on a dropped third strike when first base is empty, or any time there are two outs.';
      if (L === INFLY) return h('caught') ? 'Runners on first and second, less than two outs, easy pop-up: that’s an infield fly. Stay close and get back.' : 'He dropped it, but on an infield fly the batter is already out. That takes the force off, so you don’t have to run.';
      if (L === WIDE) return h('behind') === 2 ? 'Run through the bag, then look over your right shoulder for the ball. It got away and nobody was close, so second base is yours.' : h('behind') === 3 ? 'The ball got away, but it stayed close to the first baseman. See where it stops and who’s near it before you go.' : 'Run through first at full speed, look for the ball, then come right back to the bag. They can’t tag you unless you try for second.';
      if (L === THROWN) return h('cutBest') ? 'The throw was over the cutoff man’s head, so nobody could cut it. That’s when the runner behind takes ' + BAG[s + 2] + '.' : 'The throw came in chest high, where the cutoff man can grab it and throw you out at ' + BAG[s + 2] + '. Stay on ' + BAG[s + 1] + '.';
      if (L === MOVING) return two ? 'You were stealing with two outs, so never stop. If they catch it the inning’s over anyway.' : h('parCaught') ? 'You were stealing and it went up in the air. Stop and get back before they catch it and throw.' : 'You were stealing and it was on the ground or through, so keep running. Your head start takes away the double play.';
      if (L === SIDE) return 'The throw pulled the catcher to your ' + (h('side') === 1 ? 'left' : 'right') + ', so the ' + (h('side') === 1 ? 'right' : 'left') + ' side of the plate was open. He has to reach all the way across to tag you.';
      if (L === TRAIL) return h('parBase') > s ? 'First base was open, so nobody was forced. The runner on third went home, and that left third base open for you.' : 'First base was open, so nobody was forced. The runner on third held, and two runners can’t share a base. When he stays, you stay.';
      if (two && !s) return 'With two outs, run hard until somebody has the third out. If anybody bobbles it, the inning keeps going.';
      if (two) return 'With two outs you run on contact, no matter what. You have nothing to lose.';
      return { 21: 'On a ground ball in the infield, run through first base. Don’t slow down and don’t slide.', 22: s === 3 ? 'It got through, so you score.' : s === 2 ? 'It got through. From second you can score on most base hits, so run hard and look for your coach.' : s ? 'It got through, so you’re on your way to second. Look for your coach, because third might be there too.' : 'On a clean hit, make your turn at first and look for the ball.', 23: 'It’s in the gap. Run hard from the start and let your coach tell you when to stop.', 24: 'He bobbled it. Never stop running until somebody has the ball.', 30: 'Someone’s behind you, so you’re forced. On the ground, you go.', 31: 'On a line drive, freeze. If it gets through, you still make it. If it’s caught, you can get back.', 32: s === 1 ? 'On a fly ball, go halfway. If it drops, you go. If it’s caught, you’re back.' : 'On a fly ball, wait to see if it’s caught.', 36: h('caught') ? 'On a bunt, make sure it’s down before you go. That one was popped up, so get back.' : s === 3 ? h('parBase') > 3 ? 'The bunt was down and away from the plate. That’s when you go home.' : 'Bunted right at them. You’d be out at home, so stay.' : 'See it go down, then go. The batter gave himself up to move you over.', 40: s === 2 ? 'Hit in front of you with nobody behind you: stay until the throw goes to first.' : 'Hit right at third or the pitcher, you’d be out at home. Stay, and look for the throw to first.', 41: s === 2 ? 'Hit behind you, to the right side: go to third. That’s a long throw.' : 'With the infield back, a ground ball up the middle scores you. Go on contact.', 43: on(3) && s === 2 ? 'It was deep enough. The runner on third tags first and the throw usually goes home, so tag up and go right behind him.' : 'It was deep enough. Go back and touch the base, then leave when he catches it.', 44: on(3) && s === 2 ? 'It was too shallow. The runner on third had to stay, so you had nowhere to go. Go back and stay there.' : 'It was too shallow to score or move up on. Go back and stay there.', 50: 'With the infield in, make sure the grounder gets through before you go.', 51: 'On a pop-up in the infield, get back to your base.', 52: h('parBase') === 4 ? 'Once the throw is past the man in front of second, they can’t get it home in time. Go.' : 'He cut it. That play is set up to catch you, so don’t leave until the throw is past him.' }[L] || '';
    }
    function basesVerdict() {
      var w = h('why'), b = h('spot'), got = h('base'), par = h('parBase'), g = h('goT'), L = h('lesson'), m = Math.abs(h('margin')), first = h('first'), to = got >= 4 || h('on') === 3 ? 4 : got;
      if (h('pickle')) return pickleRun();
      if (h('k3')) {
        if (w === NOUSE) return v('You were already out', '', rule() + ' Your teammate has to hold his base, so don’t draw a throw.', 'k3');
        if (w === KNEW) return v('Right, you’re out', '', rule());
        if (w === STOOD) return v('You could have run', (on(1) ? 'There were two outs' : 'First base was empty') + ', and the ball got past the catcher.', rule() + ' Take off as soon as it gets away.', 'k3');
        if (got >= 1) return v('You struck out and you’re safe', on(1) ? 'Two outs, so you could run.' : 'First base was empty, so you could run.', g > .95 ? 'You took ' + sec(g) + ' to start. Know before the pitch whether you can run.' : 'You knew the rule and went right away. That’s a free base.', g > .95 && 'k3');
        return v(h('ok') ? 'Out, but right to run' : 'Out at first', '', g > .8 ? 'Running was right, but you took ' + sec(g) + ' to start. Know before the pitch whether you can.' : 'You made the catcher pick it up and make a good throw. A lot of the time he won’t.', g > .8 && 'k3');
      }
      if (h('quick')) return v('', '', '', { 31: 'liner', 32: 'fly', 43: 'fly', 44: 'fly', 51: 'fly', 54: 'fly', 36: 'bunt', 40: 'front', 50: 'front' }[L] || (w === SLOW ? 'slow' : 'go'));
      function late() { return g > PROMPT[lv] && b && L !== MOVING && L !== BCORNERS && !waits() ? ' You took ' + sec(g) + ' to start. Trust your first read.' : ''; }
      if (L === SIDE) {
        if (w === AROUND) return v('You slid around the tag', '', rule());
        if (w === INTO) return v('Out at home', 'You slid to the side the catcher was on, right into his glove.', 'Look at his feet when the throw is on its way. Wherever it pulls him, slide to the other side and touch the plate with your hand.', 'side');
        if (w === UPRIGHT) return v('Out at home', 'The ball was waiting for you and you ran in standing up.', 'When there’s a play at the plate, always get down. ' + rule(), 'side');
        if (w === SHORT) return v('You could have scored', 'Your coach was sending you home.', b === 3 ? 'Be on the bag when he catches it, then go.' : 'On a base hit from second, run hard and plan on scoring until he stops you.', b === 3 ? 'fly' : 'coach');
        if (w === RANINTO && h('base') === 3 && h('veer')) return v('Out at home', 'You slid to the right side, but the ball beat you by too much.'.replace('right side', 'open side'), g > .6 && b === 2 ? 'You took ' + sec(g) + ' to start. Leave sooner and that slide gets you in.' : 'Leave sooner and run hard the whole way, and that slide gets you in.', 'slow');
      }
      if (L === TRAIL && w === SHORT) return v('You could have had third', 'The runner on third went home, and you stayed on second.', 'See the ball is on the ground, then look at him. When he goes, go right behind him.', 'ahead');
      if (L === TRAIL && w === RANINTO && h('parBase') <= b) return got > b ? v('Two runners on third', 'He never left, so the base was still his. They tagged you.', 'Look at the runner ahead of you before you go. When he stays, you stay.', 'ahead') : v('Out ' + (first === 2 || h('act') === 2 ? 'going back' : 'at third'), 'The runner on third stayed, so you had nowhere to go.', 'Look at him before you go. When he stays, you stay.', 'ahead');
      if (L === WIDE && w === SHORT) return v('You could have had second', 'The throw got past first base and rolled away.', 'After you touch the bag, look over your right shoulder right away. If the ball is rolling, go.', 'through');
      if (L === WIDE && w === RANINTO) return h('behind') === 2 ? v('Out at second', '', 'Right idea, but you left too late. Find the ball as soon as you touch the bag.', 'through') : v('Out at second', '', h('behind') === 3 ? rule() : 'He caught that throw. You were safe as long as you came right back to first.', 'through');
      if (L === WIDE && w !== FORCED) return v(to > 1 ? 'You took second' : h('behind') === 3 ? 'Smart to stay' : 'Safe at first', '', rule());
      if (w === RIGHT || w === TAGGED) {
        if (L === THROWN && to <= b + 2) return to === b + 2 ? v('You took ' + BAG[to], h('cutBest') ? '' : 'It worked this time, but he could have cut that one.', h('cutBest') ? rule() : rule()) : v('Smart to hold', '', rule());
        if (to === b) return v('Good read', '', rule());
        if (L === BCORNERS && g < 1.4) return v('You scored', '', 'You left before the throw got through, and it worked this time. If he cuts it, you’re out by a lot.');
        return v(to === 4 ? 'You scored' : b === 0 && to === 1 ? 'Base hit' : b === 0 ? { 2: 'Double', 3: 'Triple' }[to] || 'Safe' : 'Safe ' + AT[to], w === TAGGED ? 'You went back, touched up and left when he caught it.' : '', rule() + late(), late() && 'slow');
      }
      if (w === FORCED && !h('ok') && !first && b) return v('Out ' + AT[b + 1], 'You stood still on that one.', rule(), 'go');
      if (w === FORCED) return h('ok') ? v(b ? 'Out, but the right run' : 'Out, but you ran it out', '', b ? rule() + ' Running hard made them earn it.' : rule() + ' One bobble or bad throw and you’re safe.') : v('Out ' + AT[b + 1], '', rule() + late(), 'slow');
      if (L === MOVING && w === DOUBLED) return v('Doubled off', 'You kept running, and they threw to ' + BAG[b] + ' before you got back.', first === 2 ? 'You turned around ' + sec(g) + ' after contact. Peek in on your third step so you see it sooner.' : 'Peek in on your third step. If it’s in the air, stop and get back.', 'peek');
      if (L === MOVING && first === 2 && !h('parCaught')) return v(h('on') === 2 ? 'Out ' + AT[b + 1] : 'You turned around on a ball that wasn’t caught', '', 'It wasn’t going to be caught, so there was no reason to go back. ' + rule(), 'peek');
      if (w === RANINTO) {
        var where = AT[Math.min(4, got + 1)], back = first === 2 || h('act') === 2;
        if (back && (L === TAG || L === SHALLOW) && h('caught') && !h('mustTag') && h('act') !== 2) return v('Out ' + where, 'You tagged up and went.', L === TAG ? 'Right idea. Be on the bag when he catches it, then leave that second.' : rule(), L === TAG ? 'slow' : 'fly');
        if (back) return v('Out going back', '', 'Once you decide to go back, get there. ' + rule(), 'slow');
        if (L === THROWN && got === b + 1) return v('Out ' + where, '', h('cutBest') ? 'Right idea. Go as soon as you see it’s over his head, and run hard.' : rule(), h('cutBest') ? 'slow' : 'onthrow');
        if (!first && b) return v('Out ' + where, '', 'You stood still on that one. ' + (L === THROWN ? 'It was a base hit, so run as soon as you see it get through.' : rule()), 'go');
        if (par > got && par <= 4) return v('Out ' + where, '', (g > .95 && b && L !== BCORNERS ? 'Right idea, but you took ' + sec(g) + ' to start.' : h('slidFrom') > 12 ? 'You slid from ' + Math.round(h('slidFrom')) + ' feet out and lost speed. Go down about 8 feet from the bag.' : got > h('spot') ? 'You could have made that one. Cut the corner tight and run hard the whole way.' : 'You could have made that one. Break the moment you read it, and run hard all the way to the bag.'), g > .95 ? 'slow' : 'slide');
        return v('Out ' + where, '', got > b ? 'You had ' + BAG[got] + ' and tried for one more. Pick up your coach before you turn.' : rule(), got > b ? 'greedy' : L === BCORNERS ? 'corners' : L === FRONT || L === INFIN ? 'front' : 'go');
      }
      if (w === DOUBLED) return v('Doubled off', 'They caught it and threw to ' + (BAG[b] || 'the bag') + ' before you got back.', rule(), L === BLINER ? 'liner' : 'fly');
      if (w === SHORT && L === THROWN) return v('You could have had ' + BAG[par], '', rule(), 'onthrow');
      if (w === SHORT) return v(par === 4 ? 'You could have scored' : 'You could have had ' + BAG[par], '', L === BOOT ? rule() : L === TAG ? rule() : got > b ? 'You stopped at ' + BAG[got] + ' with time to get one more. Watch your coach as you come to the bag.' : rule(), L === TAG ? 'fly' : got > b ? 'coach' : 'go');
      if (w === BOLD && par === b && b) return h('outs') === 2 ? v('Good run', '', rule()) : v(to === 4 ? 'You scored' : 'You took ' + BAG[to], 'You got away with that one. Most of the time it’s an out.', rule());
      if (w === BOLD) return v(to === 4 ? 'You scored' : 'You took ' + BAG[to], '', 'That was one more than most runners get. It worked because you never slowed down.');
      if (w === STOOD && L === MOVING) return v('You turned around with two outs', '', rule(), 'peek');
      if (w === STOOD) return v('You stood still with two outs', '', 'Run as soon as it’s hit. If they catch it the inning’s over anyway, and if they don’t you’ve got a big head start.', 'go');
      if (h('outs') === 2) return v('Good run', 'They got the third out somewhere else.', rule());
      if (L === FLY && b === 1 && first !== 3) return v('Back safely', '', 'You can do better than standing still. ' + rule());
      return v('Smart to stay', '', rule());
    }
    function verdict() { return glove() ? gloveVerdict() : basesVerdict(); }

    function facts() {
      if (h('duo')) return h('said') ? [['Called it', sec(h('saidT')) + ' after contact', undefined]] : [];
      var L = [], w = h('why'); if (h('pickle')) { if (h('throws')) L.push(['Throws', String(h('throws')), glove() ? h('throws') < 3 : h('throws') > 2]); if (glove() && h('threw2')) L.push(['He was', Math.round(h('pkGap')) + ' ft from the catch', Math.abs(h('pkGap') - h('pkRight')) < 7]); L.push([glove() ? 'Took' : 'You lasted', h('t').toFixed(1) + ' s', undefined]); return L; }
      if (glove()) {
        var how = h('how2'), hop = h('hop');
        if (h('lesson') === HOLDON) return h('kept') ? [['You held it', sec(Math.max(0, h('keptT') - 1)) + ' after you stopped', undefined]] : [];
        if (h('lesson') === BLOCK) { if (h('block')) L.push(['Got down', sec(Math.max(0, h('blockT'))) + ' after he let go', undefined]); if (h('broke') === 3 && h('threw')) L.push(['Got rid of it in', sec(h('threwT')), h('threwT') < .95]); return L; }
        if (h('had') === 1 && !(behind() && (h('lesson') === STEAL || h('lesson') === CORNERS))) L.push(['Fielded', (how === 4 ? 'Diving' : how === 3 ? 'Backhand' : how === 2 ? 'Glove side' : how === 5 ? 'Up high' : 'In front') + (hop === ROLL ? ', rolling' : hop === SHORTHOP ? ', short hop' : hop === LONGHOP ? ', long hop' : hop === BETWEEN ? ', in-between hop' : ''), hop === BETWEEN ? false : how === 1 || how === 5 ? true : undefined]);
        if (h('threw') && h('job') !== 6) { L.push(['Got rid of it in', sec(h('threwT')), h('threwT') < .95]); }
        if (h('job') === 6) { L.push(['Off the line by', Math.round(h('cutOff')) + ' ft', h('cutOff') < 4]); if (h('thereT') > 0) L.push(['In line in', sec(h('thereT')), true]); return L; }
        if (h('job') === 7) { if (h('thereT') > 0) L.push(['Behind the base in', sec(h('thereT')), true]); return L; }
        if (h('job') !== 5 && h('thereT') > 0) L.push(['On the bag in', sec(h('thereT')), true]);
        return L;
      }
      if (h('goT') > 0 && h('spot') && h('lesson') !== BCORNERS) L.push([h('first') === 1 ? 'Broke in' : 'Decided in', sec(h('goT')), waits() ? undefined : h('goT') < PROMPT[lv]]);
      if (h('slidFrom') > 0 && lv) L.push(['Slide', Math.round(h('slidFrom')) + ' ft out', h('slidFrom') > 6 && h('slidFrom') < 11.6]);
      var m = h('margin'); if (m && !(m > 0 && [FORCED, RANINTO, DOUBLED].indexOf(w) >= 0) && !(h('lesson') === WIDE && w !== FORCED && w !== RANINTO) && [RIGHT, FORCED, RANINTO, TAGGED, BOLD, DOUBLED].indexOf(w) >= 0) L.push([m > 0 ? 'Beat the throw by' : 'Out by', Math.abs(m) > 1 ? 'Over 1 s' : sec(Math.abs(m)), m > 0 ? true : h('ok') ? null : false]);
      return L;
    }
    function brief() { // quick reads: the reason, short enough to read before the next one
      if (h('ok')) return ''; if (out()) return ['', '', on(1) && !h('rule') ? 'Stop the man going to second' : 'Keep the batter at first', h('parCaught') ? 'He’s tagging from second' : 'Stop him from reaching third', h('parCaught') ? 'He’s tagging from third' : 'They sent him home'][h('best')]; if (glove() && h('lesson') === LINER && h('best')) return 'He has to get back to ' + BAG[h('best')]; if (glove()) return h('best') ? { 4: 'The run scores unless you go home', 3: 'Force on the lead runner at third', 2: h('outs') === 2 ? 'Closest force ends the inning' : 'Start the double play', 1: h('outs') === 2 || h('lesson') === BUNT ? 'Take the sure out' : on(1) ? 'Not enough time to get two' : 'Nobody else is forced' }[h('best')] : 'No play. Hold it.';
      var L = h('lesson'), s = h('spot'); if (h('outs') === 2) return 'Two outs: run on contact';
      if (!s) return h('wantsGo') ? 'They couldn’t get it back in time' : 'He had it too quickly';
      return { 22: 'It got through', 23: 'It’s in the gap', 24: 'He bobbled it', 30: 'You’re forced', 31: 'Line drive: freeze', 32: s === 1 ? 'Fly ball: halfway' : 'Fly ball: wait on it', 36: h('caught') ? 'Popped up: get back' : h('wantsGo') ? 'Bunt’s down: go' : 'Too close to the plate', 40: 'It was in front of you', 41: s === 2 ? 'It was behind you' : 'Infield’s back: go', 43: 'Deep fly: back and tag', 44: 'Too shallow', 50: 'Infield’s in: see it through', 51: 'Pop-up: get back', 54: 'Infield fly: batter’s out, so stay', 38: h('wantsGo') ? 'He went, so third’s open' : 'He stayed on third, so you stay' }[L] || (h('wantsGo') ? 'Go' : 'Stay');
    }
    function grade(k) { return glove() ? k >= .9 ? 'Gold Glove' : k >= .7 ? 'Solid glove' : k >= .5 ? 'Getting there' : 'Keep working' : k >= .9 ? 'Smart runner' : k >= .7 ? 'Good baserunning' : k >= .5 ? 'Getting there' : 'Keep reading'; }
    function how(g) {
      return g ? ['<b>Before the pitch,</b> look at the runners and the outs. Decide where you’re going with it.', '<b>Move</b> by sliding your left thumb. The ring is the best place to field it.', '<b>Get a good hop.</b> Right off the dirt or coming down is easy. In between is hard.', '<b>Throw</b> by tapping a base. The map faces the way you do. Tap early and you’ll throw as soon as you have it.', '<b>Catching?</b> When a runner goes, tap the base right away. On a throw home, tap 2nd or 3rd to have it cut.', '<b>Not your ball?</b> Cover your bag. On a bunt, second base covers first.', '<b>Base hit?</b> Line up between the ball and the base. Tap a base to cut it, or do nothing and let it go.', '<b>In the outfield,</b> the green circle on the map is where the fly ball comes down. Throw one base ahead of the lead runner.', '<b>Pitching?</b> On a ball to the right side, cover first. Wild pitch, cover home. Base hit, get behind the base they’re throwing to.', '<b>Covering a bag?</b> Get there, then tap <b>Catch</b> just before the throw reaches you.', '<b>Runner on?</b> Hold <b>Look at the runner</b> to see what he’s doing.', '<b>In Get out of it,</b> the runners and outs carry over to the next batter. Get three outs before they score.'] :
        ['<b>Before the pitch,</b> know the outs and who’s behind you.', '<b>Read the ball</b> off the bat, then tap <b>Go</b> or stay put. On a fly you can also go <b>Halfway</b>.', '<b>Tap Go again</b> while you’re running to try for one more base.', '<b>Watch your coach.</b> He waves you on, holds you up or tells you to get down.', '<b>Slide</b> about 8 feet from the bag. On Easy you slide by yourself.', '<b>Hold See the ball or See your coach</b> to look at either one, any time.', '<b>Strike three gets away?</b> Run if first base is empty, or if there are two outs.', '<b>In Make it home,</b> you start at the plate and stay on base for the next batter. Try to score before the third out.'];
    }
    var habits = { mitt: 'getting your glove up for the throw', side: 'sliding away from the tag', stretch: 'when to stretch and when to leave the bag', through: 'finding the ball after you run through first', pop: 'getting rid of it when a runner goes', call: 'calling the cutoff', mine: 'calling for the ball', loose: 'getting to a ball that got by you', play: 'knowing your play before the pitch', slow: 'deciding faster', look: 'looking the runner back', block: 'blocking pitches in the dirt', hold: 'holding runners on first', charge: 'coming in to get the ball', hop: 'picking a better hop', front: 'getting in front of the ball', start: 'moving at contact', cover: 'covering your bag', home: 'getting to the plate', backup: 'backing up the throw', line: 'lining up the throw', cut: 'when to cut it', fly: 'reading fly balls', peek: 'peeking in when you steal', ahead: 'watching the runner ahead of you', outbase: 'which base to throw to from the outfield', angle: 'getting in front of base hits', early: 'waiting to throw in a rundown', chase: 'running him back in a rundown', pickle: 'turning around in a rundown', k3: 'knowing when you can run on strike three', first: 'taking the sure out at first', second: 'starting the double play', lead: 'getting the lead runner', liner: 'freezing on line drives', bunt: 'reading bunts', corners: 'waiting for the throw to get through', onthrow: 'watching how high the throw home is', front2: '', go: 'going when you should', greedy: 'picking up your coach', coach: 'picking up your coach', slide: 'running through every step' };
    function named() { return glove() ? habits : Object.assign({}, habits, { front: 'holding on a ball in front of you' }); }
    return { sit: function (m, o) { return runners(m) + ', ' + ['no outs', '1 out', '2 outs'][o]; }, now: now, four: function (y) { four = y; }, took: function (y) { gone = y; }, going: function () { return gone; }, off: function () { return four; }, bunt: function () { return h('lesson') === BUNT || h('lesson') === BBUNT; }, side: side, scene: scene, shoutOut: shoutOut, tip: tip, catcher: catcher, voice: voice, watch: watch, shown: shown, reason: reason, lessons: lessons, shout: shout, verdict: verdict, facts: facts, brief: brief, grade: grade, how: how, get habits() { return named(); }, level: function (n) { lv = n; } };
  };
})();
