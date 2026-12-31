/* What a good infield coach and a good third-base coach would say, for Gold Glove and Run the Bases.
   Reads the numbers Blood writes after each play; says what happened, why, and the one thing to do next time. */
(function () {
  var BAG = ['', 'first', 'second', 'third', 'home'], AT = ['', 'at first', 'at second', 'at third', 'at home'];
  // Gold Glove's situations and results
  var ROUTINE = 1, TWO = 2, LAST = 3, IN = 4, THIRD = 5, LOADED = 6, SLOWR = 7, RANGE = 8, POP = 9, LINER = 10, COVER = 11, CUTOFF = 12, BUNT = 13, CORNERS = 14;
  var OUT = 1, DP = 2, HELD = 3, WRONG = 4, LATE = 5, BOBBLE = 6, THROUGH = 7, NOTHROW = 8, COVERED = 9, NOCOVER = 10, CAUGHT = 11, DROPPED = 12, ONE = 13, CUT = 14, LETGO = 15, OFFLINE = 16, NOCUT = 17, SHOULDGO = 18;
  // Run the Bases' situations and results
  var RUNOUT = 21, SINGLE = 22, GAP = 23, BOOT = 24, FORCE = 30, BLINER = 31, FLY = 32, TWOOUT = 35, BBUNT = 36, FRONT = 40, BEHIND = 41, TAG = 43, SHALLOW = 44, INFIN = 50, BPOP = 51, BCORNERS = 52;
  var RIGHT = 21, FORCED = 22, RANINTO = 23, SHORT = 24, DOUBLED = 25, STAYED = 26, TAGGED = 27, BOLD = 28, SLOW = 29, BADREAD = 30;
  var ROLL = 1, SHORTHOP = 2, LONGHOP = 3, BETWEEN = 4, AIR = 5;

  window.D3Coach = function (K, get, lv) {
    function h(k) { return get()[K[k]]; }
    function sec(t) { return t.toFixed(2) + ' s'; }
    function about(t) { t = Math.abs(t); return t < .1 ? 'a step' : t < .95 ? t.toFixed(1) + ' seconds' : t < 1.05 ? 'a second' : 'over a second'; }
    function outs(n) { return n === 0 ? 'Nobody out' : n === 1 ? '1 out' : '2 outs'; }
    function glove() { return h('mode') === 1; }
    function on(b) { return !!(h('mask') & (1 << (b - 1))); }
    function runners() { var m = h('mask'); return ['Bases empty', 'Runner on first', 'Runner on second', 'Runners on first and second', 'Runner on third', 'Runners on first and third', 'Runners on second and third', 'Bases loaded'][m]; }
    function v(t, saw, fix, why) { return { t: t, saw: saw, fix: fix, why: why || '' }; }

    /* ---------- before the pitch ---------- */
    function scene(quick, reps) {
      var m = h('mask'), o = h('outs'), s = h('spot'), q;
      if (glove()) {
        q = quick ? 'Where are you throwing it?' : reps < 24 && lv < 2 ? plan() : 'Know your play before the pitch.';
        return '<h3>' + runners() + '</h3><p class="g3o">' + outs(o) + (h('inn') ? ', infield in' : '') + '</p><p>' + q + '</p>';
      }
      var others = m & ~(s ? 1 << (s - 1) : 0), also = others ? ' Teammate on ' + [1, 2, 3].filter(function (b) { return others & (1 << (b - 1)); }).map(function (b) { return BAG[b]; }).join(' and ') + '.' : '';
      q = quick ? s ? 'Go or stay?' : 'Just first, or can you take second?' : reps < 24 && lv < 2 ? think() : 'Know what you’ll do on a grounder, a liner and a fly.';
      return '<h3>' + (s ? 'You’re on ' + BAG[s] : 'You’re up') + '</h3><p class="g3o">' + outs(o) + (h('inn') ? ', infield in' : '') + '.' + also + '</p><p>' + q + '</p>';
    }
    function plan() { return first_() + hit_(); }
    function hit_() { // where he goes on a base hit
      var s = h('spot'), o = h('outs'); if (o === 2 || h('inn') || on(3) && h('mask') !== 5) return '';
      if (h('mask') === 5) return s === 3 ? ' If he steals, get in front of second and watch third.' : s === 4 ? ' If he steals, you cover second.' : '';
      if (on(2)) return s === 5 ? ' Base hit to left, you’re the cutoff for home.' : s === 2 ? ' Base hit to center or right, you’re the cutoff for home.' : '';
      if (on(1)) return s === 4 ? ' Base hit, you line up the throw to third.' : '';
      return s === 3 || s === 4 ? ' One in the gap, go out for the relay.' : '';
    }
    function relay() { return !h('mask'); }
    function catcher() { // he can see the whole play, so he makes the call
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
      if (h('inn') && on(3) && !(on(1) && on(2))) return 'Infield’s in to cut off the run. Look the runner back, then get the out at first.';
      if (on(1) && on(2) && on(3)) return 'There’s a force at every base. Home first stops the run.';
      if (on(1) && on(2)) return s === 5 ? 'You’re close to third. That’s the lead runner.' : 'Force at first, second and third. Think two.';
      if (on(1)) return 'Double play is there. Hit to you, go to second. Hit to someone else, cover your bag.';
      if (on(2)) return 'No force at third. Check the runner, then throw to first.';
      return 'Nobody to worry about. Field it clean and throw to first.';
    }
    function think() {
      var o = h('outs'), s = h('spot');
      if (!s) return 'Hit it, then run hard. On a ground ball, run through the bag. On a hit, look for two.';
      if (o === 2) return 'Two outs, so you’re running on contact, whatever it is.';
      if (s === 1) return 'Grounder: you have to go. Line drive: freeze. Fly ball: halfway.';
      if (s === 2) return on(1) ? 'You’re forced on a grounder. Freeze on a line drive.' : 'Nobody’s behind you, so you don’t have to run. Behind you or through: go. In front of you: wait.';
      if (on(1) && on(2)) return 'Bases loaded, so you’re forced. Anything on the ground, go home. In the air, get back and tag.';
      return h('inn') ? 'Infield’s in. Make sure a grounder gets through before you go.' : on(1) ? 'On a fly, get back and tag. If your teammate steals, watch the throw.' : 'You don’t have to go. On a fly, get back and tag.';
    }
    /* ---------- while it happens ---------- */
    function tip(reps) {
      if (h('phase') === 2) return ''; if (reps > 20 || lv > 1) return ''; var q = h('quick');
      if (glove()) {
        if (q) return h('had') ? 'Tap the base.' : '';
        if (h('canThrow')) return h('threw') ? '' : 'Tap a base to throw.';
        if (h('had') || h('missed')) return '';
        var j = h('job'); if (j === 5) return h('bobbled') ? 'Pick it up.' : h('lesson') === BUNT ? 'Bunt! <b>Charge it.</b>' : h('inAir') && h('up') > .3 ? 'Get under it.' : 'Slide your left thumb to the ring.';
        if (j === 6) return h('cutDone') ? '' : h('throws') ? h('want') ? 'Cutting it' + (h('want') === 4 ? ' home.' : ' to ' + BAG[h('want')] + '.') : h('lesson') === CORNERS ? 'If third breaks, <b>tap Home to cut it.</b> If not, let it go.' : 'Tap a base to cut it, or let it go.' : h('thereT') ? 'Good spot. Hands up.' : h('lesson') === CORNERS ? 'He’s stealing. <b>Get in front of second.</b>' : 'Base hit. <b>Line up the throw to ' + BAG[h('cutTo')] + '.</b>';
        return j >= 1 && j <= 4 ? (h('lesson') === BUNT ? 'Bunt! ' : h('lesson') === CORNERS ? 'He’s stealing. ' : 'Not yours. ') + '<b>Cover ' + BAG[j] + '.</b>' : '';
      }
      if (q) return ''; var a = h('act'), s = h('spot');
      if (h('mustTag')) return 'It was caught. Get back!'; if (h('lesson') === BCORNERS) return a !== 0 ? '' : h('cutDone') === 1 ? 'It’s through. <b>Go!</b>' : h('cutDone') === 2 ? 'He cut it. <b>Stay.</b>' : h('throws') ? 'Is he cutting it?' : 'Your teammate’s stealing. Watch the throw.'; if (a === 0 && s) return h('lesson') === BBUNT ? h('inAir') ? 'Popped up. <b>Wait.</b>' : 'Bunt’s down. Go or stay?' : h('inAir') ? h('up') < .3 ? 'Line drive. Freeze until it’s through.' : 'Up in the air. Is it deep enough?' : 'Read it. Go or stay?'; if (a === 3) return 'If it drops, go. If it’s caught, back.';
      return '';
    }
    function watch() { // what to look at while the right play runs
      if (glove()) {
        var j = h('job'); if (h('phase') === 2) return 'Watch your spot.'; if (j === 6 && !h('made')) return h('cutDone') === 2 ? '<b>Cut it</b>, then ' + BAG[h('cutBest')] + '.' : h('cutDone') ? 'Let it go through.' : h('throws') ? 'In line, hands up.' : 'Get between the ball and ' + BAG[h('cutTo')] + '.'; if (h('throws')) return h('made') ? '' : 'Throw’s on its way to ' + BAG[h('th' + Math.min(1, h('throws') - 1))] + '.';
        if (j === 5) return h('had') ? h('parThrow') ? 'Has it. <b>' + bagName(h('parThrow')) + '.</b>' : 'Has it. <b>Hold it.</b>' : h('inAir') && h('up') > .3 ? 'Get under it early.' : 'Come get it on a good hop.';
        return j >= 1 && j <= 4 ? 'Not your ball. <b>Go cover ' + BAG[j] + '.</b>' : '';
      }
      if (h('phase') === 2) return 'Watch the ball off the bat.'; var a = h('act'), s = h('spot'), g = h('goal');
      if (h('mustTag')) return 'Caught. <b>Get back.</b>'; if (a === 1) return h('base') > s || g > s + 1 ? '<b>Keep going</b> to ' + BAG[g] + '.' : s ? '<b>Go now.</b>' : 'Run hard.'; if (a === 3) return '<b>Halfway.</b> See if it drops.'; if (a === 2) return '<b>Back</b> to the bag.'; if (a === 0 && s) return '<b>Wait.</b> Read it.'; return '';
    }
    function shown() { // the title once he has watched it
      if (glove() && h('job') === 6) return !h('cutBest') ? 'Let that one go through' : relay() ? 'That’s the relay to third' : 'Cut it, then throw ' + (h('cutBest') === 4 ? 'home' : 'to ' + BAG[h('cutBest')]);
      if (glove()) { var m = h('made'), t = h('parThrow'); return m > 1 ? 'That’s the double play' : t ? 'That’s the play, ' + AT[t] : 'That’s the play'; }
      var b = h('spot'), g = h('on') === 3 ? 4 : h('base'); return h('on') === 2 ? 'Run it out anyway' : g === b ? 'Stay put on that one' : g === 4 ? 'That one scores you' : 'You get to ' + BAG[g];
    }
    function reason() { return glove() && h('job') === 6 ? whyCut() : glove() ? h('job') !== 5 && h('job') ? whoHas() + 'your job was ' + BAG[h('job')] + '. Get there early and give your teammate a target.' : h('caught') ? 'Catch it first, then look for a runner who’s too far off his base.' : whyBase(h('parThrow')) : rule(); }
    function whoHas() { return h('lesson') === BUNT ? h('job') === 1 ? 'First base charges a bunt, so ' : 'It was bunted, so ' : h('lesson') === CORNERS ? 'He was stealing, so ' : 'It wasn’t hit to you, so '; }
    function lessons() { // every situation the game deals, in plain words
      return glove() ? [[ROUTINE, 'Bases empty'], [TWO, 'Double play balls'], [LAST, 'Two outs'], [IN, 'Infield in'], [THIRD, 'First and second'], [LOADED, 'Bases loaded'], [SLOWR, 'Slow rollers'], [RANGE, 'Balls to your side'], [POP, 'Pop-ups'], [LINER, 'Line drives'], [COVER, 'Covering your bag'], [CUTOFF, 'Cutoffs and relays'], [BUNT, 'Bunts'], [CORNERS, 'First and third']] :
        [[RUNOUT, 'Running out a grounder'], [SINGLE, 'Base hits'], [GAP, 'Balls in the gap'], [BOOT, 'Bobbled balls'], [FORCE, 'Forced on a grounder'], [BLINER, 'Line drives'], [FLY, 'Fly balls'], [TAG, 'Tagging up'], [SHALLOW, 'Shallow flies'], [BPOP, 'Infield pop-ups'], [TWOOUT, 'Two outs'], [BBUNT, 'Bunts'], [FRONT, 'Grounders in front of you'], [BEHIND, 'Grounders behind you'], [INFIN, 'Infield in'], [BCORNERS, 'First and third']];
    }
    function shout() { // quick reads, when it was wrong
      if (glove()) return h('why') === NOTHROW ? 'Too long' : bagName(h('best')); return h('why') === SLOW ? 'Too long' : h('wantsGo') ? h('spot') ? 'Go' : 'Take two' : 'Stay';
    }
    function bagName(b) { return b === 4 ? 'Home' : b ? BAG[b].charAt(0).toUpperCase() + BAG[b].slice(1) : 'Hold it'; }

    /* ---------- why that base ---------- */
    function whyBase(b) {
      var o = h('outs'), s = h('spot');
      if (!b) return 'Nobody could be thrown out, so the smart play is to hold the ball and keep the runners where they are.';
      if (o === 2) return b === 1 ? 'With two outs, take the out you’re surest of. The runners don’t matter once you get it.' : 'With two outs, any force ends the inning. ' + bagName(b) + ' was the easiest one.';
      if (h('lesson') === BUNT && b < 4) return b === 1 ? 'A bunt is an out they’re giving you. Take the sure one at first.' : 'It was bunted too hard, so there was plenty of time to get the lead runner ' + AT[b] + '.';
      if (b === 4) return on(1) && on(2) && on(3) ? 'Bases loaded, so home is a force. Get the out there and no run scores.' : 'The runner was trying to score, and your throw beats him.';
      if (b === 3) return 'He was forced at third, and that’s the runner closest to scoring.';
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
      if (w === HELD) return v('Smart to hold it', '', whyBase(0));
      if (w === WRONG) return v(best ? 'The play was ' + AT[best] : 'Hold on to it', (b ? 'You threw to ' + BAG[b] + (m ? ' and got an out, but there was a better one. ' : '. ') : '') + whyBase(best), 'Before every pitch, say it to yourself: if it’s hit to me, where am I going?', 'play');
      if (w === LATE) return v('Right base, just late', whyBase(b), t > .95 ? 'You held it ' + sec(t) + '. Decide before the pitch, and throw as soon as you have it.' : h('how2') === 4 ? 'Great stop. From the ground there isn’t much time.' : L === SLOWR || L === BUNT ? 'Charge it. Every step in saves time on both ends.' : 'You waited back for it. Come get the ball and it gets there sooner.', t > .95 ? 'slow' : 'charge');
      if (w === BOBBLE) return v('It got off your glove', '', hopFix(), hop === BETWEEN ? 'hop' : 'front');
      if (w === THROUGH) return v('It got through', '', h('movedT') > .45 ? 'You started moving ' + sec(h('movedT')) + ' after contact. Be on the balls of your feet as the pitch comes in.' : L === RANGE ? 'Run to where the ball is going, not where it is. If you can’t get there, dive.' : 'Get to the spot first, then get your glove down.', h('movedT') > .45 ? 'start' : 'front');
      if (w === NOTHROW) return best ? v('You had a play ' + AT[best], whyBase(best), 'You held on to it too long. Even a quick look costs you a step.', 'slow') : v('Too long with the ball', '', 'Get it back to the pitcher and be ready for the next one.', 'slow');
      if (w === COVERED) return v('Right where you should be', L === BUNT || L === CORNERS ? whoHas() + 'you covered ' + (jobBag || 'it') + '.' : 'It wasn’t your ball, so you covered ' + (jobBag || 'your spot') + '.', L === BUNT && h('spot') === 3 ? 'On every bunt, second base goes to first. That’s the one teams forget.' : job === 1 ? 'Find the bag first, then stretch for the throw.' : L === CORNERS ? 'Straddle the bag, put the tag down, then look at third right away.' : 'Every ground ball gives everyone a job. You did yours.');
      if (w === NOCOVER) return v(h('parMade') === 0 ? 'No play there' : 'Nobody was on ' + (jobBag || 'the bag'), jobBag ? L === BUNT || L === CORNERS ? whoHas() + 'it’s yours.' : 'When it isn’t hit to you, you have ' + jobBag + '.' : '', h('thereT') > 0 ? 'You got there after ' + sec(h('thereT')) + '. Break for the bag as soon as you see it isn’t yours.' : 'Break for the bag as soon as you see it isn’t yours.', 'cover');
      if (w === CAUGHT) return v('Caught it', '', L === POP ? 'Good. Call it loud, so nobody runs into you.' : on(1) || on(2) || on(3) ? 'Now find the runners. If one is too far off, throw behind him.' : 'Good hands.');
      return v('It dropped', '', 'Get under it early, then wait for it. It’s easier coming in than going back.', 'fly');
    }
    /* ---------- on the bases ---------- */
    function rule() { // the rule for this kind of ball, in one breath
      var L = h('lesson'), s = h('spot'), two = h('outs') === 2;
      if (two) return 'With two outs you run on contact, no matter what. You have nothing to lose.';
      return { 21: 'On a ground ball in the infield, run through first base. Don’t slow down and don’t slide.', 22: s ? 'It got through, so you’re running, and thinking about one more.' : 'On a clean hit, make your turn at first and look for the ball.', 23: 'It’s in the gap. Run hard from the start and let your coach tell you when to stop.', 24: 'He bobbled it. Never stop running until somebody has the ball.', 30: 'Someone’s behind you, so you’re forced. On the ground, you go.', 31: 'On a line drive, freeze. If it gets through, you still make it. If it’s caught, you can get back.', 32: s === 1 ? 'On a fly ball, go halfway. If it drops, you go. If it’s caught, you’re back.' : 'On a fly ball, wait to see if it’s caught.', 36: h('caught') ? 'On a bunt, make sure it’s down before you go. That one was popped up, so get back.' : s === 3 ? h('parBase') > 3 ? 'The bunt was down and away from the plate. That’s when you go home.' : 'Bunted right at them. You’d be out at home, so stay.' : 'See it go down, then go. The batter gave himself up to move you over.', 40: s === 2 ? 'Hit in front of you with nobody behind you: stay until the throw goes to first.' : 'Hit right at third or the pitcher, you’d be out at home. Stay, and look for the throw to first.', 41: s === 2 ? 'Hit behind you, to the right side: go to third. That’s a long throw.' : 'With the infield back, a ground ball up the middle scores you. Go on contact.', 43: 'It was deep enough. Go back and touch the base, then leave when he catches it.', 44: 'It was too shallow to score or move up on. Go back and stay there.', 50: 'With the infield in, make sure the grounder gets through before you go.', 51: 'On a pop-up in the infield, get back to your base.', 52: h('parBase') === 4 ? 'Once the throw is past the man in front of second, they can’t get it home in time. Go.' : 'He cut it. That play is set up to catch you, so don’t leave until the throw is past him.' }[L] || '';
    }
    function basesVerdict() {
      var w = h('why'), b = h('spot'), got = h('base'), par = h('parBase'), g = h('goT'), L = h('lesson'), m = Math.abs(h('margin')), first = h('first'), to = got >= 4 || h('on') === 3 ? 4 : got;
      if (h('quick')) return v('', '', '', { 31: 'liner', 32: 'fly', 43: 'fly', 44: 'fly', 51: 'fly', 36: 'bunt', 40: 'front', 50: 'front' }[L] || (w === SLOW ? 'slow' : 'go'));
      function late() { return g > .95 && b && L !== BCORNERS ? ' You took ' + sec(g) + ' to start. Trust your first read.' : ''; }
      if (w === RIGHT || w === TAGGED) {
        if (to === b) return v('Good read', '', rule());
        if (L === BCORNERS && g < 1.4) return v('You scored', '', 'You left before the throw got through, and it worked this time. If he cuts it, you’re out by a lot.');
        return v(to === 4 ? 'You scored' : b === 0 && to === 1 ? 'Base hit' : b === 0 ? { 2: 'Double', 3: 'Triple' }[to] || 'Safe' : 'Safe ' + AT[to], w === TAGGED ? 'You went back, touched up and left when he caught it.' : '', rule() + late(), late() && 'slow');
      }
      if (w === FORCED) return h('ok') ? v(b ? 'Out, but the right run' : 'Out at first by ' + about(m), '', b ? rule() + ' Running hard made them earn it.' : rule() + ' One bobble or bad throw and you’re safe.') : v('Out ' + AT[b + 1], '', rule() + late(), 'slow');
      if (w === RANINTO) {
        var where = AT[Math.min(4, got + 1)], back = first === 2 || h('act') === 2;
        if (back) return v('Out going back', '', 'Once you decide to go back, get there. ' + rule(), 'slow');
        if (!first && b) return v('Out ' + where, '', 'You stood still on that one. ' + rule(), 'go');
        if (par > got && par <= 4) return v('Out ' + where, '', (g > .95 && b && L !== BCORNERS ? 'Right idea, but you took ' + sec(g) + ' to start.' : h('slidFrom') > 12 ? 'You slid from ' + Math.round(h('slidFrom')) + ' feet out and lost speed. Go down about 8 feet from the bag.' : 'You could have made that one. Cut the corner tight and run hard the whole way.'), g > .95 ? 'slow' : 'slide');
        return v('Out ' + where, '', got > b ? 'You had ' + BAG[got] + ' and tried for one more. Pick up your coach before you turn.' : rule(), got > b ? 'greedy' : L === BCORNERS ? 'corners' : L === FRONT || L === INFIN ? 'front' : 'go');
      }
      if (w === DOUBLED) return v('Doubled off', 'They caught it and threw to ' + (BAG[b] || 'the bag') + ' before you got back.', rule(), L === BLINER ? 'liner' : 'fly');
      if (w === SHORT) return v(par === 4 ? 'You could have scored' : 'You could have had ' + BAG[par], '', L === BOOT ? rule() : L === TAG ? rule() : got > b ? 'You stopped at ' + BAG[got] + ' with time to get one more. Watch your coach as you come to the bag.' : rule(), L === TAG ? 'fly' : got > b ? 'coach' : 'go');
      if (w === BOLD) return v(to === 4 ? 'You scored' : 'You took ' + BAG[to], '', 'That was one more than most runners get. It worked because you never slowed down.');
      return v('Smart to stay', '', rule());
    }
    function verdict() { return glove() ? gloveVerdict() : basesVerdict(); }

    function facts() {
      var L = [], w = h('why');
      if (glove()) {
        var how = h('how2'), hop = h('hop');
        if (h('had') === 1) L.push(['Fielded', (how === 4 ? 'Diving' : how === 3 ? 'Backhand' : how === 2 ? 'Glove side' : how === 5 ? 'Up high' : 'In front') + (hop === ROLL ? ', rolling' : hop === SHORTHOP ? ', short hop' : hop === LONGHOP ? ', long hop' : hop === BETWEEN ? ', in-between hop' : ''), hop === BETWEEN ? false : how === 1 || how === 5 ? true : undefined]);
        if (h('threw') && h('job') !== 6) { L.push(['Got rid of it in', sec(h('threwT')), h('threwT') < .95]); }
        if (h('job') === 6) { L.push(['Off the line by', Math.round(h('cutOff')) + ' ft', h('cutOff') < 4]); if (h('thereT') > 0) L.push(['In line in', sec(h('thereT')), true]); return L; }
        if (h('job') !== 5 && h('thereT') > 0) L.push(['On the bag in', sec(h('thereT')), true]);
        return L;
      }
      if (h('goT') > 0 && h('spot') && h('lesson') !== BCORNERS) L.push([h('first') === 1 ? 'Broke in' : 'Decided in', sec(h('goT')), h('goT') < .95]);
      if (h('slidFrom') > 0 && lv) L.push(['Slide', Math.round(h('slidFrom')) + ' ft out', h('slidFrom') > 6 && h('slidFrom') < 11.6]);
      var m = h('margin'); if (m && [RIGHT, FORCED, RANINTO, TAGGED, BOLD, DOUBLED].indexOf(w) >= 0) L.push([m > 0 ? 'Beat the throw by' : 'Out by', Math.abs(m) > 1 ? 'Over 1 s' : sec(Math.abs(m)), m > 0]);
      return L;
    }
    function brief() { // quick reads: the reason, short enough to read before the next one
      if (h('ok')) return ''; if (glove()) return h('best') ? { 4: 'The run scores unless you go home', 3: 'Force on the lead runner at third', 2: h('outs') === 2 ? 'Closest force ends the inning' : 'Start the double play', 1: h('outs') === 2 || h('lesson') === BUNT ? 'Take the sure out' : on(1) ? 'Not enough time to get two' : 'Nobody else is forced' }[h('best')] : 'No play. Hold it.';
      var L = h('lesson'), s = h('spot'); if (h('outs') === 2) return 'Two outs: run on contact';
      if (!s) return h('wantsGo') ? 'They couldn’t get it back in time' : 'He had it too quickly';
      return { 22: 'It got through', 23: 'It’s in the gap', 24: 'He bobbled it', 30: 'You’re forced', 31: 'Line drive: freeze', 32: s === 1 ? 'Fly ball: halfway' : 'Fly ball: wait on it', 36: h('caught') ? 'Popped up: get back' : h('wantsGo') ? 'Bunt’s down: go' : 'Too close to the plate', 40: 'It was in front of you', 41: s === 2 ? 'It was behind you' : 'Infield’s back: go', 43: 'Deep fly: back and tag', 44: 'Too shallow', 50: 'Infield’s in: see it through', 51: 'Pop-up: get back' }[L] || (h('wantsGo') ? 'Go' : 'Stay');
    }
    function grade(k) { return glove() ? k >= .9 ? 'Gold Glove' : k >= .7 ? 'Solid glove' : k >= .5 ? 'Getting there' : 'Keep working' : k >= .9 ? 'Smart runner' : k >= .7 ? 'Good baserunning' : k >= .5 ? 'Getting there' : 'Keep reading'; }
    function how(g) {
      return g ? ['<b>Before the pitch,</b> look at the runners and the outs. Decide where you’re going with it.', '<b>Move</b> by sliding your left thumb. The ring is the best place to field it.', '<b>Get a good hop.</b> Right off the dirt or coming down is easy. In between is hard.', '<b>Throw</b> by tapping a base. On the map, home is always at the top. Tap early and you’ll throw as soon as you have it.', '<b>Not your ball?</b> Cover your bag. On a bunt, second base covers first.', '<b>Base hit?</b> Line up between the ball and the base. Tap a base to cut it, or do nothing and let it go.'] :
        ['<b>Before the pitch,</b> know the outs and who’s behind you.', '<b>Read the ball</b> off the bat, then tap <b>Go</b> or stay put. On a fly you can also go <b>Halfway</b>.', '<b>Tap Go again</b> while you’re running to try for one more base.', '<b>Watch your coach.</b> He waves you on, holds you up or tells you to get down.', '<b>Slide</b> about 8 feet from the bag. On Easy you slide by yourself.'];
    }
    var habits = { play: 'knowing your play before the pitch', slow: 'deciding faster', charge: 'coming in to get the ball', hop: 'picking a better hop', front: 'getting in front of the ball', start: 'moving at contact', cover: 'covering your bag', line: 'lining up the throw', cut: 'when to cut it', fly: 'reading fly balls', first: 'taking the sure out at first', second: 'starting the double play', lead: 'getting the lead runner', liner: 'freezing on line drives', bunt: 'reading bunts', corners: 'waiting for the throw to get through', front2: '', go: 'going when you should', greedy: 'picking up your coach', coach: 'picking up your coach', slide: 'running through every step' };
    function named() { return glove() ? habits : Object.assign({}, habits, { front: 'holding on a ball in front of you' }); }
    return { four: function (y) { four = y; }, off: function () { return four; }, bunt: function () { return h('lesson') === BUNT || h('lesson') === BBUNT; }, scene: scene, tip: tip, catcher: catcher, watch: watch, shown: shown, reason: reason, lessons: lessons, shout: shout, verdict: verdict, facts: facts, brief: brief, grade: grade, how: how, get habits() { return named(); }, level: function (n) { lv = n; } };
  };
})();
