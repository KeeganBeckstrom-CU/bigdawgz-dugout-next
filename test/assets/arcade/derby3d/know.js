/* Know it first, at the plate: what a hitter has to know before the pitch. Outs, count, who's on, and the rules of an at-bat.
   Only rules and standard hitting, so every question has an answer a coach would agree with.
   HitKnow.ask(rnd, lately) -> { mask, outs, balls, strikes, topic, q, opts: [[value, words], ...], ok: [values], why }.
   mask: 1 first, 2 second, 4 third. rnd() is 0 to 1. lately: topics just asked. */
(function () {
  var YES = [[1, 'Yes'], [0, 'No']], SWING = [[1, 'Swing'], [0, 'Let it go']];
  function one(a, rnd) { return a[Math.min(a.length - 1, Math.floor(rnd() * a.length))]; }
  function turn(a, rnd) { var k = Math.floor(rnd() * a.length) % a.length; return a.slice(k).concat(a.slice(0, k)); } // so the right answer isn't always the top one
  function on(s, b) { return !!(s.mask & (1 << (b - 1))); }

  /* each one returns nothing when the situation doesn't fit */
  var ASK = {
    ahead: function (s) {
      if (s.strikes > 1 || s.balls - s.strikes < 2 || s.balls === 3 && !s.strikes) return;
      return { q: 'You’re ahead in the count, and the pitch is a strike on the outside corner. It’s not the one you wanted. What now?', opts: SWING, ok: [0], why: 'You’ve got a strike to give. He has to come back with another one, so wait for the pitch you can drive.' };
    },
    two: function (s, rnd) {
      if (s.strikes !== 2) return;
      if (rnd() < .5) return { q: 'The pitch is right on the edge of the zone. It could go either way. What do you do?', opts: SWING, ok: [1], why: 'With two strikes, don’t leave it up to the umpire. If it’s close, swing and keep the at-bat alive.' };
      return { q: 'You’ve got two strikes. What’s the best way to change your swing?', opts: [[1, 'Shorter and quicker'], [0, 'Harder']], ok: [1], why: 'A shorter swing lets you wait longer and still get there. Choke up a little and put the ball in play.' };
    },
    full: function (s) {
      if (s.mask !== 7 || s.balls !== 3 || s.strikes !== 2) return;
      return { q: 'Bases loaded, full count. The next pitch is at your ankles. What do you do?', opts: SWING, ok: [0], why: 'That’s ball four, and a walk with the bases loaded scores a run. Swing if it’s close, but not at one that low.' };
    },
    three: function (s) {
      if (s.balls !== 3 || s.strikes) return;
      return { q: 'It’s 3-0 and you don’t have a sign from your coach. What do you do with the next pitch?', opts: [[0, 'Swing if it’s a strike'], [1, 'Let it go']], ok: [1], why: 'He’s missed three in a row, so make him throw a strike. Most coaches want you to take on 3-0 unless they give you the green light.' };
    },
    move: function (s) {
      if (s.mask !== 2 || s.outs) return;
      return { q: 'Where should you try to hit it?', opts: [[1, 'The right side'], [0, 'The left side']], ok: [1], why: 'A ground ball to the right side gets him to third, even if you’re out. From there a fly ball or a grounder can score him.' };
    },
    third: function (s, rnd) {
      if (!on(s, 3)) return;
      if (s.outs === 2) return { q: 'You hit a deep fly ball and the center fielder catches it. The runner on third tags up and touches home. Does the run count?', opts: YES, ok: [0], why: 'The catch is the third out, so the inning is over. With two outs you need a hit, not a fly ball.' };
      if (s.mask !== 4) return;
      if (rnd() < .5) return { q: 'The infield is playing in, on the grass. What are you trying to do?', opts: [[1, 'Hit it in the air to the outfield'], [0, 'Hit it on the ground']], ok: [1], why: 'They’re in close to throw him out at home on a grounder. A fly ball to the outfield goes over them and lets him tag up.' };
      return { q: 'The infield is playing back. Can a slow ground ball to second base score your runner?', opts: YES, ok: [1], why: 'They’re giving you the run to get the out at first. Put the ball in play, and he can score while they throw you out.' };
    },
    double: function (s) {
      if (!on(s, 1) || on(s, 3) || s.outs === 2) return;
      return { q: 'Which one of these hurts your team the most?', opts: [[1, 'A hard grounder at the shortstop'], [0, 'A fly ball to left field'], [2, 'A strikeout']], ok: [1], why: 'That’s a double play ball. Two outs on one pitch is the worst thing that can happen here, so look for a pitch you can lift.' };
    },
    when: function (s) {
      if (s.mask !== 1 && s.mask !== 3 || s.outs === 1 || s.strikes === 2) return; var n = s.mask === 1 ? 'him' : 'them both';
      return { q: 'Would a coach call for a sacrifice bunt here?', opts: YES, ok: [s.outs ? 0 : 1], why: s.outs ? 'With two outs there’s no out to give up. They’d throw you out at first and the inning would be over.' : 'It’s a good spot for one in a close game. You give up one out to move ' + n + ' up a base.' };
    },
    bunt: function (s, rnd) {
      if (!s.mask || on(s, 3) || s.outs) return;
      if (s.strikes === 2) return { q: 'You try to bunt, and it rolls foul. What happens?', opts: [[1, 'You’re out'], [0, 'You get another pitch']], ok: [1], why: 'A bunt that goes foul with two strikes is strike three. It’s different from a foul ball on a swing.' };
      if (rnd() < .5) return { q: 'You’ve squared around for a sacrifice bunt, and the pitch is at your eyes. What do you do?', opts: [[0, 'Bunt it anyway'], [1, 'Pull the bat back']], ok: [1], why: 'It’s a ball, and a high one is easy to pop up. On a sacrifice bunt you only bunt strikes.' };
      return { q: 'You’re squared around to bunt. Where do you start the bat?', opts: [[1, 'At the top of the zone'], [0, 'At your belt']], ok: [1], why: 'Anything higher than your bat is a ball. For a lower pitch, bend your knees and keep the barrel above your hands.' };
    },
    squeeze: function (s) {
      if (s.mask !== 4 || s.outs === 2 || s.strikes === 2) return;
      return { q: 'You got the sign for a suicide squeeze, and the pitch is way outside. What do you do?', opts: [[1, 'Bunt at it anyway'], [0, 'Pull the bat back']], ok: [1], why: 'Your runner is already running home. If you don’t touch the ball, the catcher has him, so reach out and at least foul it off.' };
    },
    run: function (s) {
      if (s.mask !== 1 || s.outs === 2 || s.strikes === 2 || s.balls === 3) return;
      return { q: 'You got the hit and run sign, and the pitch is a little high. What do you do?', opts: SWING, ok: [1], why: 'The runner left with the pitch. Swing at it and try to put it on the ground, so he isn’t thrown out at second.' };
    },
    strike3: function (s, rnd) {
      if (s.strikes !== 2) return; var go = !on(s, 1) || s.outs === 2;
      return { q: 'You swing and miss at strike three, and the catcher drops it. Can you run to first?', opts: YES, ok: [go ? 1 : 0], why: !on(s, 1) ? 'First base is open, so run hard. They have to tag you or throw you out.' : go ? 'With two outs you can always run, even with first base taken. Don’t stand there.' : 'There’s a runner on first with less than two outs, so you’re out as soon as you miss it.' };
    },
    foul: function (s, rnd) {
      if (s.strikes !== 2) return;
      if (rnd() < .5) return { q: 'You barely nick it, and it goes straight into the catcher’s mitt. He holds on. Are you out?', opts: YES, ok: [1], why: 'That’s a foul tip, and it counts like a swing and a miss. With two strikes, it’s strike three.' };
      return { q: 'You swing and hit a foul ball into the fence. Are you out?', opts: YES, ok: [0], why: 'A foul ball on a full swing can’t be strike three. You can foul off as many as you need until you get a good one.' };
    },
    hitby: function (s, rnd) {
      var x = one([{ q: 'You swing, miss, and the pitch hits you in the leg. What is it?', opts: [[1, 'A strike'], [0, 'You get first base']], ok: [1], why: 'If you swing at it, it’s a strike, even if it hits you. The ball is dead, so the runners stay put.' },
        { q: 'The pitch bounces in the dirt, then hits you in the foot. You didn’t swing. What do you get?', opts: [[0, 'Just a ball'], [1, 'First base']], ok: [1], why: 'A pitch that bounces and hits you still counts as hit by pitch, as long as you didn’t swing and didn’t step into it.' },
        { q: 'The pitch is coming at your back. What’s the safest way to get out of the way?', opts: [[1, 'Turn away from the pitcher'], [0, 'Turn toward the pitcher']], ok: [1], why: 'Turn your back to him and tuck your chin and the bat down. That keeps the ball away from your face, chest and hands.' }], rnd);
      return x;
    },
    box: function (s, rnd) {
      return one([{ q: 'You hit the ball straight down. It bounces up and hits you while you’re still in the batter’s box. What is it?', opts: [[1, 'A foul ball'], [0, 'You’re out']], ok: [1], why: 'In the box, a ball that bounces up and hits you is just foul. If you’re out of the box and it’s fair, you’re out.' },
        { q: 'You step all the way out of the box to reach a pitch, and you hit it with your foot on home plate. What happens?', opts: [[1, 'You’re out'], [0, 'Play on']], ok: [1], why: 'If a foot is on the ground completely outside the box when you hit it, you’re out and nobody moves up.' },
        { q: 'You swing, and your bat hits the catcher’s mitt. What do you get?', opts: [[0, 'A strike'], [1, 'First base']], ok: [1], why: 'That’s catcher’s interference. He can’t get in the way of your swing, so you’re awarded first base.' }], rnd);
    },
    fly: function (s) {
      if ((s.mask & 3) !== 3) return; var in_ = s.outs < 2;
      if (!in_) return { q: 'You pop it straight up over the infield. What do you do?', opts: [[1, 'Run hard to first'], [0, 'Wait and see']], ok: [1], why: 'There’s no infield fly with two outs. If they drop it, you’re safe and your teammates are already running.' };
      return { q: 'You pop it straight up over the infield. The umpire calls infield fly, and the shortstop drops it. Are you safe?', opts: YES, ok: [0], why: 'You’re out as soon as he calls it, caught or not. The rule keeps them from dropping it on purpose to turn two.' };
    },
    first: function (s, rnd) {
      if (rnd() < .5) return { q: 'You hit a grounder and it’s going to be close at first. What’s the fastest way there?', opts: [[1, 'Run through the bag'], [0, 'Slide into it']], ok: [1], why: 'You can run past first and not be tagged, so go full speed through the front of the bag. Sliding slows you down.' };
      return { q: 'You beat the throw and run past first. Then you start toward second and change your mind. Can they tag you?', opts: YES, ok: [1], why: 'You can run through first for free, but once you make a move toward second, you’re a runner like anyone else. Get back.' };
    },
    change: function (s, rnd) {
      if (rnd() < .5) return { q: 'This pitcher throws a fastball and a changeup, and they look the same coming out of his hand. Which one should you be ready for?', opts: [[1, 'The fastball'], [0, 'The changeup']], ok: [1], why: 'If you’re ready for the fast one, you can still wait on the slow one. If you’re waiting for the slow one, the fastball is by you.' };
      if (s.balls < 2 && s.strikes < 2) return;
      return { q: 'You keep swinging too early on his changeup. What should you do?', opts: [[1, 'Keep your hands back'], [0, 'Start sooner']], ok: [1], why: 'Take your stride, but leave your hands back until you see the ball. He wants you to swing before it gets there.' };
    },
    where: function (s, rnd) {
      if (s.strikes > 1) return; var r = rnd();
      if (r < .34) return { q: 'The pitch is on the outside corner. Where should you try to hit it?', opts: [[1, 'The other way'], [0, 'Pull it']], ok: [1], why: 'Let it get deeper and hit it the other way. Right side if you bat righty, left side if you bat lefty. Pulling it usually makes a weak grounder.' };
      if (r < .67) return { q: 'The pitch is inside, over the plate. When should the bat meet it?', opts: [[1, 'Out in front'], [0, 'Deeper, by your back leg']], ok: [1], why: 'An inside pitch has to be met out in front of the plate. Wait too long and it gets in on your hands.' };
      return { q: 'You’ve rolled over two outside pitches and grounded out both times. What should you fix?', opts: [[1, 'Wait a little longer'], [0, 'Swing sooner']], ok: [1], why: 'Rolling over means you got there too early and were pulling it. Let the outside pitch travel and hit it the other way.' };
    }
  };
  var NAMES = { ahead: 'hitting when you’re ahead', two: 'two strikes', full: 'bases loaded, full count', three: '3-0 counts', move: 'moving the runner over', third: 'a runner on third', double: 'double plays', when: 'when to bunt', bunt: 'bunting', squeeze: 'the squeeze', run: 'the hit and run', strike3: 'dropped third strikes', foul: 'fouls with two strikes', hitby: 'getting hit by a pitch', box: 'the batter’s box', fly: 'pop-ups with runners on', first: 'running to first', change: 'changeups', where: 'inside and outside pitches' };

  function ask(rnd, lately) {
    lately = lately || []; var T = Object.keys(ASK).filter(function (k) { return lately.indexOf(k) < 0; });
    while (T.length) { // pick what to ask first, so rare situations come up as often as common ones
      var k = T.splice(Math.min(T.length - 1, Math.floor(rnd() * T.length)), 1)[0];
      for (var i = 0; i < 90; i++) {
        var s = { mask: Math.min(7, Math.floor(rnd() * 8)), outs: Math.min(2, Math.floor(rnd() * 3)), balls: Math.min(3, Math.floor(rnd() * 4)), strikes: Math.min(2, Math.floor(rnd() * 3)) }, q = ASK[k](s, rnd);
        if (q) { if (q.opts !== YES && q.opts !== SWING) q.opts = turn(q.opts, rnd); q.mask = s.mask; q.outs = s.outs; q.balls = s.balls; q.strikes = s.strikes; q.topic = k; return q; }
      }
    }
  }
  window.HitKnow = { ask: ask, names: NAMES, topics: Object.keys(ASK) };
})();
