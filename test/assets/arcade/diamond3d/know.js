/* Know it first: what a good coach asks before the pitch. Looks at the runners, the outs and where you are, and asks one thing.
   Only rules and standard plays, so every question has an answer a coach would agree with. Where two plays are both fine, both count.
   D3Know(glove).ask({ mask, outs, spot, inn }, rnd, lately) -> { topic, q, opts: [[value, words], ...], ok: [values], why } or null.
   mask: 1 first, 2 second, 4 third. inn: the infield is playing in. rnd() is 0 to 1. lately: topics just asked. */
(function () {
  var BAG = ['the plate', 'first', 'second', 'third', 'home'], BASES = [[1, 'First'], [2, 'Second'], [3, 'Third'], [4, 'Home']], YES = [[1, 'Yes'], [0, 'No']], TAG = [[1, 'Tag the runner'], [0, 'Just touch the base']];
  function on(m, b) { return !!(m & (1 << (b - 1))); }
  // a runner is forced to b when every base behind him is full, because the batter needs first
  function forced(m, b) { for (var i = 1; i < b; i++) if (!on(m, i)) return false; return true; }
  function lead(m) { return on(m, 3) ? 3 : on(m, 2) ? 2 : on(m, 1) ? 1 : 0; }
  function one(a, rnd) { return a[Math.min(a.length - 1, Math.floor(rnd() * a.length))]; }

  var GLOVE = {
    ground: function (s) {
      if (s.spot === 1 || s.spot > 5) return; var m = s.mask, q = 'A grounder comes right to you. Where’s your play?';
      if (s.outs === 2) { var near = [1]; if (on(m, 1)) near.push(2); if (on(m, 1) && on(m, 2)) near.push(3); return { q: q, opts: BASES, ok: near, why: 'Two outs, so you only need one. Take the easiest out. First is always there' + (near.length > 1 ? ', and a short throw for a force is just as good.' : '.') }; }
      if (m === 7) return { q: q, opts: BASES, ok: s.inn || s.spot === 0 ? [4] : [4, 2], why: 'Bases loaded, so there’s a force at every base. Throw home and no run scores' + (s.inn || s.spot === 0 ? '.' : '. From the middle, second base for a double play is good too.') };
      if (s.inn && on(m, 3)) return { q: q + ' The infield is in.', opts: BASES, ok: [4], why: 'You’re playing in to stop the run. Look at the runner on third, and throw home if he goes.' };
      if (on(m, 1) && on(m, 2)) return { q: q, opts: BASES, ok: s.spot === 5 ? [3, 2] : s.spot === 4 ? [2, 3] : [2], why: s.spot === 5 ? 'Step on third, then throw across. Second base first is a good double play too.' : 'There’s a force at second. Start the double play there.' };
      if (on(m, 1)) return { q: q, opts: BASES, ok: [2], why: 'A runner on first with less than two outs means a double play. Second base first.' };
      return { q: q, opts: BASES, ok: [1], why: m ? 'Nobody’s forced, so the sure out is at first. Look the runner back before you throw.' : 'Nobody’s on. Take your time and get the out at first.' };
    },
    cover: function (s, rnd) {
      var m = s.mask, k = s.spot, w;
      if (k === 0) return { q: 'A grounder goes to the right side and pulls the first baseman off his bag. Where do you go?', opts: [[1, 'Cover first'], [4, 'Cover home'], [0, 'Stay on the mound']], ok: [1], why: 'Any ball hit to your left, break for first right away. You’re the only one who can get there.' };
      if (k === 2) return { q: 'A grounder goes to short. What’s your job?', opts: [[1, 'Get to first'], [0, 'Go after the ball'], [4, 'Back up home']], ok: [1], why: 'Get to your bag early, then stretch toward the throw once you see it.' };
      if (k === 3 || k === 4) { w = k === 3 ? 'to short' : 'to second base'; if (on(m, 1) && s.outs < 2 && !s.inn) return { q: 'A grounder goes ' + w + '. Which base is yours?', opts: BASES.slice(0, 3), ok: [2], why: 'The ball went to the other side of second, so the bag is yours. Be there for the double play.' }; if (k === 3) return { q: 'The batter bunts, and first base charges it. Which base is yours?', opts: BASES.slice(0, 3), ok: [1], why: 'First base left his bag to get the bunt, so you cover first.' }; return; }
      if (k === 5) return on(m, 2) && { q: 'Base hit to center. The runner from second is coming around. Where should you be?', opts: [[3, 'At third'], [0, 'Out in left field'], [4, 'At home']], ok: [3], why: 'Be at your bag. He could stop there, and the next runner could try for it too.' };
    },
    backup: function (s) {
      if (s.spot === 0 && (s.mask === 1 || s.mask === 2)) { var b = s.mask === 1 ? 3 : 4; return { q: 'A base hit goes to the outfield. Where do you go?', opts: [[3, 'Behind third'], [4, 'Behind home'], [0, 'Stay on the mound']], ok: [b], why: 'The throw is going to ' + (b === 3 ? 'third' : 'home') + ', so get well behind it in case it gets away.' }; }
      if (s.spot > 5) return { q: s.spot === 8 ? 'A grounder goes to short, and he’s throwing to first. What do you do?' : s.spot === 7 ? 'The runner on first steals, and the catcher throws to second. What do you do?' : 'The catcher throws to third. What do you do?', opts: [[1, 'Run in behind the base'], [0, 'Hold your spot']], ok: [1], why: 'Every throw needs somebody behind it. If it gets away, you save a base.', need: s.spot === 7 ? s.mask === 1 : s.spot === 6 ? on(s.mask, 2) && !on(s.mask, 3) : true };
    },
    // where it goes depends on how deep the ball is, so the question always says
    single: function (s, rnd) {
      if (s.spot < 6) return; var m = s.mask, q;
      if (on(m, 2)) { if (rnd() < .5) return { q: 'A hard single gets to you fast, and you charge it. The runner on second is going home. Where’s your throw?', opts: BASES, ok: [4], why: 'You have it early and you’re close in, so you have a real chance at him. Throw it home through your cutoff man.' }; q = on(m, 1) ? 3 : 2; return { q: 'A slow single takes a long time to reach you. The runner from second will score easily. Where’s your throw?', opts: BASES, ok: [q], why: 'You can’t stop that run, so stop the next one. ' + (q === 3 ? 'Throw to third to keep the runner from first at second.' : 'Throw to second to keep the batter at first.') }; }
      if (on(m, 1)) return { q: 'A single rolls right to you. The runner on first is headed for second. Where’s your throw?', opts: BASES, ok: [3], why: 'He’ll make second, and he wants third. Throw one base ahead of him.' };
      return { q: 'A single rolls right to you. Where’s your throw?', opts: BASES, ok: [2], why: (on(m, 3) ? 'The runner on third scores easily. ' : '') + 'Get it to second so the batter stops at first.' };
    },
    catchfly: function (s) { var m = s.mask, k = lead(m); if (s.spot < 6 || s.outs > 1 || k < 2) return; return { q: 'You catch a fly ball coming in, and the runner on ' + BAG[k] + ' tags up. Where’s your throw?', opts: BASES, ok: [k + 1], why: 'You’re moving in and it isn’t deep, so you can get him. Throw to the base in front of him, ' + (k === 3 ? 'home' : BAG[k + 1]) + '.' }; },
    touch: function (s, rnd) {
      if (s.spot > 5) return; var can = [1, 2, 3].filter(function (b) { return on(s.mask, b); }); if (!can.length) return; var b = one(can, rnd), f = forced(s.mask, b + 1), t = b + 1;
      return { q: 'On a grounder, the throw beats the runner from ' + BAG[b] + ' to ' + BAG[t] + '. What gets him out?', opts: TAG, ok: [f ? 0 : 1], why: f ? 'Every base behind him is full, so he has to run. That’s a force. Touch the base with the ball.' : 'There’s an open base behind him, so he didn’t have to run. No force, so you have to tag him.' };
    },
    double: function (s) { var m = s.mask; if (s.spot > 5 || s.outs > 1 || m !== 1 && m !== 2 && m !== 4) return; var b = lead(m); return { q: 'You catch a line drive, and the runner was already running. Which base gets him?', opts: BASES, ok: [b], why: 'He has to get back to ' + BAG[b] + ' after a catch. Beat him there for two outs, and you don’t need a tag.' }; },
    infly: function (s) { if (s.spot > 5 || s.outs > 1 || (s.mask & 3) !== 3) return; return { q: 'An easy pop-up comes down by you, and you drop it. What’s the call?', opts: [[1, 'The batter’s out'], [0, 'Everybody’s safe']], ok: [1], why: 'First and second are full with less than two outs. That’s the infield fly rule. The batter’s out, even on a drop.' }; },
    run: count, strike3: third(function (s) { return s.spot === 1; }, 'Strike three gets by you. Can the batter run to first?'),
    wild: function (s) { if (!on(s.mask, 3) || s.spot > 1) return; return s.spot ? { q: 'The pitch gets by you to the backstop. Who covers home?', opts: [[0, 'The pitcher'], [1, 'First base'], [2, 'Nobody']], ok: [0], why: 'You chase it and the pitcher covers. Slide to it, then throw low to him at the plate.' } : { q: 'Your pitch gets by the catcher. Where do you go?', opts: [[4, 'Cover home'], [3, 'Cover third'], [0, 'Stay on the mound']], ok: [4], why: 'The runner on third is coming. Run to the plate and give the catcher a target.' }; }
  };
  var BASE = {
    must: function (s) { if (!s.spot || s.outs > 1) return; var f = forced(s.mask, s.spot + 1); return { q: 'Ground ball. Do you have to run?', opts: [[1, 'I have to run'], [0, 'It’s my choice']], ok: [f ? 1 : 0], why: f ? s.spot === 1 ? 'The batter needs first, so you have to leave it. Run on every grounder.' : 'Every base behind you is full, so you’re forced. Run on every grounder.' : 'There’s an open base behind you. You’re not forced, so read the ball before you go.' }; },
    ground: function (s, rnd) {
      if (s.spot < 2 || s.outs > 1 || forced(s.mask, s.spot + 1)) return; var O = [[1, 'Go'], [0, 'Hold']];
      if (s.spot === 3) return s.inn && { q: 'The infield is in. A hard grounder goes right at one of them. What do you do?', opts: O, ok: [0], why: 'He’s close, and he’s looking right at you. Hold, and let the next hitter bring you in.' };
      return rnd() < .5 ? { q: 'A grounder goes to short, in front of you. What do you do?', opts: O, ok: [0], why: 'It’s in front of you, so it’s a short throw to third. Hold until he throws it to first.' } : { q: 'A grounder goes to second base, behind you. What do you do?', opts: O, ok: [1], why: 'It’s behind you, so it’s a long throw to third. Go as soon as you see it on the ground.' };
    },
    line: function (s) { if (!s.spot || s.outs > 1) return; return { q: 'The batter hits a line drive. What do you do first?', opts: [[0, 'Freeze'], [1, 'Run'], [2, 'Go halfway']], ok: [0], why: 'If it’s caught you have to get back. Freeze until it’s through, then go.' }; },
    fly: function (s, rnd) {
      if (!s.spot || s.outs > 1) return; var O = [[1, 'Run'], [2, 'Go halfway'], [3, 'Tag up']];
      if (s.spot === 3) return { q: 'A fly ball goes to the outfield. What do you do?', opts: O, ok: [3], why: 'From third, always go back and tag. If it drops you’ll score anyway.' };
      if (s.spot === 2 && !on(s.mask, 3) && rnd() < .5) return { q: 'A deep fly ball goes to right field. What do you do?', opts: O, ok: [3], why: 'It’s deep, and that’s a long throw to third. Tag up and go when he catches it.' };
      return { q: 'A ' + (s.spot === 2 ? 'short' : 'routine') + ' fly ball goes to left field. What do you do?', opts: O, ok: [2], why: 'Go halfway. If he catches it you can get back, and if it drops you can get to ' + BAG[s.spot + 1] + '.' };
    },
    two: function (s, rnd) { if (!s.spot || s.outs < 2) return; return { q: one(['The batter hits a fly ball. What do you do?', 'The batter hits a line drive. What do you do?', 'The batter hits a pop-up. What do you do?'], rnd), opts: [[1, 'Run'], [2, 'Go halfway'], [3, 'Tag up']], ok: [1], why: 'Two outs. If it’s caught the inning’s over anyway, so run on anything he hits.' }; },
    full: function (s) { if (!s.spot || s.outs < 2 || !forced(s.mask, s.spot + 1)) return; return { q: 'The count goes to three balls and two strikes. When do you run?', opts: [[1, 'As he throws the pitch'], [0, 'When it’s hit']], ok: [1], why: 'Two outs, a full count, and you’re forced. A ball walks you up, a strike ends it, and a hit gives you a head start.' }; },
    touch: function (s) { if (!s.spot) return; var f = forced(s.mask, s.spot + 1), t = s.spot + 1; return { q: 'You run ' + (t === 4 ? 'home' : 'to ' + BAG[t]) + ' on a grounder, and the throw is there first. What do they have to do?', opts: [[1, 'Tag me'], [0, 'Just touch the base']], ok: [f ? 0 : 1], why: f ? 'You were forced to run, so they only need the base. Get a good jump.' : 'You weren’t forced, so they have to tag you. Slide away from the glove.' }; },
    infly: function (s) { if (s.outs > 1 || (s.mask & 3) !== 3 && !(s.spot === 1 && on(s.mask, 2))) return; return s.spot ? { q: 'A high pop-up goes to short. The umpire yells “infield fly.” What do you do?', opts: [[0, 'Stay by my base'], [1, 'Run']], ok: [0], why: 'The batter’s already out, so you’re not forced, even if they drop it.' } : { q: 'You hit an easy pop-up to short, and he drops it. What’s the call?', opts: [[1, 'I’m out'], [0, 'I’m safe']], ok: [1], why: 'First and second are full with less than two outs. On an infield fly, the batter’s out even if they drop it.' }; },
    box: function (s, rnd) { if (s.spot) return; var O = [[1, 'Run straight through first'], [2, 'Round first and look']]; return rnd() < .5 ? { q: 'You hit a grounder to short. How do you run it?', opts: O, ok: [1], why: 'It’ll be close. Run hard through the bag, and don’t slow down until you’re past it.' } : { q: 'You hit a clean single to left. How do you run it?', opts: O, ok: [2], why: 'You’re safe at first. Make a good turn and find the ball, in case he bobbles it.' }; },
    run: count, strike3: third(function (s) { return !s.spot; }, 'You swing and miss at strike three, and the catcher drops it. Can you run to first?')
  };
  /* the third out on a force, or on the batter before first, wipes out the run */
  function count(s) { if (s.outs < 2 || !on(s.mask, 3)) return; return { q: (s.glove ? 'The runner on third crosses home, then you get the batter at first' : s.spot === 3 ? 'You cross home, then the batter’s thrown out at first' : 'The runner on third crosses home, then the batter’s thrown out at first') + ' for the third out. Does the run count?', opts: YES, ok: [0], why: 'No run counts when the batter makes the third out before he gets to first.' }; }
  function third(who, q) { return function (s) { if (!who(s)) return; var full = on(s.mask, 1), can = !full || s.outs === 2; return { q: q, opts: YES, ok: [can ? 1 : 0], why: can ? full ? 'First base is full, but with two outs the batter can always run on a dropped third strike.' : 'First base is open, so the batter can run on a dropped third strike.' : 'First base is full with less than two outs, so the batter’s out.' }; }; }

  window.D3Know = function (glove) {
    var T = glove ? GLOVE : BASE;
    return {
      names: glove ? { ground: 'where to throw a grounder', cover: 'which base to cover', backup: 'backing up throws', single: 'where to throw a base hit', catchfly: 'throwing after a fly ball', touch: 'when you need a tag', double: 'doubling off a runner', infly: 'the infield fly rule', run: 'when a run counts', strike3: 'dropped third strikes', wild: 'wild pitches' } : { must: 'when you’re forced', ground: 'grounders in front and behind', line: 'line drives', fly: 'fly balls', two: 'running with two outs', full: 'full counts', touch: 'when they need a tag', infly: 'the infield fly rule', box: 'running to first', run: 'when a run counts', strike3: 'dropped third strikes' },
      ask: function (s, rnd, lately) { s.glove = glove; lately = lately || []; var L = Object.keys(T).map(function (k) { var x = T[k](s, rnd); if (!x || x.need === false) return null; x.topic = k; return x; }).filter(Boolean), N = L.filter(function (x) { return lately.indexOf(x.topic) < 0; }); return N.length ? one(N, rnd) : null; }
    };
  };
})();
