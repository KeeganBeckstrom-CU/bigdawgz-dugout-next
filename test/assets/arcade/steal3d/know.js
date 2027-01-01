/* Know it first, on the bases: what a runner has to know before the pitch. Outs, count, who's ahead of him, and the rules of a steal.
   Only rules and standard baserunning, so every question has an answer a coach would agree with.
   S3Know.ask(base, rnd, lately) -> { base, mask, outs, balls, strikes, topic, q, opts: [[value, words], ...], ok: [values], why }.
   base: 1 to 3, or 0 for any. mask: 1 first, 2 second, 4 third, the runner himself included. rnd() is 0 to 1. lately: topics just asked. */
(function () {
  var BAG = ['', 'first', 'second', 'third', 'home'], YES = [[1, 'Yes'], [0, 'No']];
  function on(m, b) { return !!(m & (1 << (b - 1))); }
  function forced(s) { for (var i = 1; i < s.base; i++) if (!on(s.mask, i)) return false; return true; } // a walk pushes him up
  function one(a, rnd) { return a[Math.min(a.length - 1, Math.floor(rnd() * a.length))]; }

  /* so the right answer isn't always in the same spot. Lists with an order of their own, like the bases, keep it */
  function mix(a, rnd) { if (a === YES || /^(None|Nothing|First|Second|Third|.*tay at first|.*tays at first)$/.test(a[0][1])) return a; var k = Math.floor(rnd() * a.length) % a.length; return a.slice(k).concat(a.slice(0, k)); }

  var ASK = {
    delayed: function (s, rnd) { // go if he lobs it
      if (s.base !== 1 || on(s.mask, 2)) return;
      if (rnd() < .5) return { q: 'You have the delayed steal. The catcher catches the pitch, stands up and looks right at you. What do you do?', opts: [[0, 'Go anyway'], [1, 'Stay']], ok: [1], why: 'The delayed steal means go if he lobs it back, not go no matter what. If he’s looking at you, he’s ready to throw.' };
      return { q: 'You have the delayed steal. What tells you to go?', opts: [[1, 'A lazy lob to the pitcher'], [0, 'The pitcher’s leg kick']], ok: [1], why: 'You want them to forget about you. Shuffle out like it’s any other pitch, then go as the catcher’s arm comes up for a slow throw back.' };
    },
    unsure: function (s) { // not sure of the sign
      if (s.base === 3) return;
      return { q: 'Your coach went through the signs, and you’re not sure if that was a steal. What do you do?', opts: [[0, 'Go, just in case'], [1, 'Ask to see them again'], [2, 'Watch what the batter does']], ok: [1], why: 'Stay on the bag and ask for the signs again. It happens to big leaguers too, and it’s a lot better than guessing.' };
    },
    liner: function (s) { // a line drive while he's off the bag
      if (s.base < 3 && on(s.mask, s.base + 1)) return; var two = s.outs === 2;
      return { q: 'You’re in your lead, and the batter hits a line drive near an infielder. What’s your first move?', opts: [[1, 'Run'], [0, 'Stop and lean back']], ok: [two ? 1 : 0], why: two ? 'With two outs there’s nothing to lose. Run on contact, every time.' : 'If he catches it and throws to ' + BAG[s.base] + ' before you’re back, that’s two outs on one swing. Make sure it gets through, then run.' };
    },
    corners: function (s) { // first and third
      if (s.base !== 1 || s.mask !== 5) return;
      return { q: 'You’re stealing second, your teammate is on third, and the throw is going to beat you easily. What’s the smart play?', opts: [[0, 'Slide in and hope'], [1, 'Stop and get in a rundown']], ok: [1], why: 'Stop before the tag and make them chase you. While they do, your teammate can score from third. Just don’t get tagged first.' };
    },
    breakup: function (s, rnd) { // sliding, and what it can cost you
      if (s.base === 3) return; var n = BAG[s.base + 1];
      if (!on(s.mask, s.base + 1) && (s.base === 2 || s.outs === 2 || rnd() < .6)) return { q: 'You beat the throw to ' + n + ', but your slide takes you past the bag. He tags you while you’re off it. Are you out?', opts: YES, ok: [1], why: 'You can only run past first base. Start your slide about 8 feet out, and keep a foot or a hand on the bag.' };
      if (s.base !== 1 || s.outs === 2) return;
      return { q: 'A grounder means you’re forced at second. Can you slide at the fielder to mess up his throw to first?', opts: YES, ok: [0], why: 'Slide straight into the bag. If you go out of your way to hit him, you’re out and the batter is out too.' };
    },
    behind: function (s) { // the shortstop sneaking in at second
      if (s.base !== 2) return;
      return { q: 'The shortstop leaves his spot and comes in behind you. What do you do?', opts: [[0, 'Hold your lead'], [1, 'Step back'], [2, 'Steal third']], ok: [1], why: 'Once he’s at the bag, they can throw the moment the pitcher turns. Shorten your lead until he goes back, then take it again.' };
    },
    full: function (s) { // two outs and a full count
      if (s.base === 3 || s.outs !== 2 || s.balls !== 3 || s.strikes !== 2 || !forced(s)) return;
      return { q: 'Two outs, full count, and a walk would push you up. When do you run?', opts: [[1, 'When he goes home'], [0, 'When it’s hit']], ok: [1], why: 'Go as soon as he’s committed to the plate. Ball four, strike three or a hit, running can’t hurt you, and it gets you an extra base on a hit.' };
    },
    ahead: function (s) { // a teammate on the next base
      if (s.base === 3 || !on(s.mask, s.base + 1)) return;
      return { q: 'You’ve got a great jump on this pitcher. Can you steal ' + BAG[s.base + 1] + '?', opts: [[0, 'Yes, on your own'], [1, 'Only if he goes too']], ok: [1], why: 'Your teammate is already on ' + BAG[s.base + 1] + '. You can only go if he goes too, on a double steal. Look ahead before every pitch.' };
    },
    ball4: function (s, rnd) {
      if (s.balls !== 3 || s.base === 3 || on(s.mask, s.base + 1)) return; var f = forced(s), n = BAG[s.base + 1];
      if (f && rnd() < .6) return { q: 'You’re stealing ' + n + ', and the pitch is ball four. The catcher throws anyway and beats you there. Do you get the base?', opts: YES, ok: [1], why: 'The walk pushes you up, so ' + n + ' is yours. Stay on the bag, because they can tag you if you slide past it.' };
      return { q: 'You’re stealing ' + n + ', and the pitch is ball four. The throw beats you there. Are you out?', opts: YES, ok: [f ? 0 : 1], why: f ? 'The walk gives you ' + n + ' for free. Just stay on the bag, because they can tag you if you slide past it.' : 'First base was open, so the walk doesn’t push you up. You’re still stealing, and they can tag you out.' };
    },
    foul: function (s, rnd) {
      if (s.base === 3 || on(s.mask, s.base + 1)) return; var n = BAG[s.base + 1];
      if (s.strikes < 2 && rnd() < .5) return { q: 'You’re stealing. The batter barely nicks it, and it goes straight into the catcher’s mitt. What now?', opts: [[1, 'Keep going'], [0, 'Go back']], ok: [1], why: 'That’s a foul tip. It’s a strike and the ball is still live, so your steal counts.' };
      return { q: 'You’re halfway to ' + n + ' on a steal, and the batter hits a foul ball into the fence. What now?', opts: [[1, 'Take ' + n], [0, 'Go back to ' + BAG[s.base]]], ok: [0], why: 'A foul ball is dead, so nobody moves up. Jog back and touch ' + BAG[s.base] + '. Nobody can throw you out on the way.' };
    },
    fly: function (s) {
      var two = s.outs === 2; if (s.base === 3) return { q: 'You’ve got your lead off third, and the batter hits a fly ball to the outfield. What do you do?', opts: [[1, 'Run home'], [0, 'Go back and tag up']], ok: [two ? 1 : 0], why: two ? 'With two outs there’s no tagging up. Run, and if it drops you’ve scored.' : 'Get back to the bag right away. Leave when he catches it, if it’s deep enough. If it drops, you can still walk home.' };
      if (on(s.mask, s.base + 1)) return;
      return { q: 'You’re stealing, and the batter hits a high fly to the outfield. What do you do?', opts: [[1, 'Keep running'], [0, 'Stop and find it']], ok: [two ? 1 : 0], why: two ? 'With two outs, run until somebody catches it. If it drops, you could score.' : 'If it’s caught, you have to get back to ' + BAG[s.base] + ' before the throw. Find the ball, then decide.' };
    },
    steal3: function (s) {
      if (s.base !== 2 || on(s.mask, 3)) return;
      if (s.outs === 1) return { q: 'You could steal third on this pitcher. How many outs is the best time to try it?', opts: [[0, 'None'], [1, 'One'], [2, 'Two']], ok: [1], why: 'With one out, a fly ball or a grounder can score you from third. With two outs it can’t, and with none you have plenty of time.' };
      return { q: 'Stealing third would be a close play, and your coach left it up to you. What do you do?', opts: [[0, 'Go for it'], [1, 'Stay at second']], ok: [1], why: s.outs ? 'With two outs, a base hit probably scores you from second anyway. Don’t make the last out at third unless you’re sure.' : 'With nobody out, you’re already in scoring position. Don’t make the first out at third unless you’re sure.' };
    },
    balk: function (s, rnd) {
      var b = s.base, n = BAG[b], got = b === 3 ? 'You score' : 'You get ' + BAG[b + 1], O = [[1, got], [0, 'Nothing, play on']], L = [
        { q: 'The pitcher starts his motion home, then stops. He still has the ball. What happens?', ok: 1, why: 'That’s a balk. Once he starts home he has to finish, so every runner moves up one base.' },
        { q: 'The pitcher steps back off the rubber, then fakes a throw to ' + n + '. What happens?', ok: 0, why: 'That’s legal. Once he steps off the back, he can fake or throw anywhere. Get back to the bag.' }];
      if (b === 1) L.push({ q: 'From the rubber, the pitcher steps to first and fakes the throw. What happens?', ok: 1, why: 'That’s a balk. From the rubber, he has to throw it when he steps to first.' }, { q: 'The lefty swings his front foot back past the rubber, then throws to first. What happens?', ok: 1, lefty: 1, why: 'That’s a balk. Once his foot passes the back edge, he has to go home.' });
      if (b === 2) L.push({ q: 'The pitcher lifts his leg, turns and fakes to second. He never throws it. What happens?', ok: 0, why: 'That’s legal. He’s allowed to fake to second. Be back on the bag before you relax.' });
      var x = one(L, rnd); return { q: x.q, opts: O, ok: [x.ok], why: x.why, lefty: x.lefty };
    },
    hitby: function (s) {
      if (s.base === 3 || on(s.mask, s.base + 1)) return; var f = forced(s);
      return { q: 'You’re stealing ' + BAG[s.base + 1] + ', and the pitch hits the batter. Where do you end up?', opts: [1, 2, 3].slice(s.base - 1, s.base + 1).map(function (b) { return [b, BAG[b].charAt(0).toUpperCase() + BAG[b].slice(1)]; }), ok: [f ? s.base + 1 : s.base], why: f ? 'The batter gets first, so he pushes you to second. The ball is dead and nobody can tag you.' : 'The ball is dead, and first base was open, so nobody pushed you. You go back to second.' };
    },
    wild: function (s, rnd) {
      var n = BAG[s.base], up = s.base === 3 ? 'home' : BAG[s.base + 1]; if (s.base < 3 && on(s.mask, s.base + 1)) return;
      if (rnd() < .5) return { q: 'The pitcher throws to ' + n + ' from the rubber, and the ball goes into the dugout. What do you get?', opts: [[0, 'Nothing'], [1, 'One base'], [2, 'Two bases']], ok: [1], why: 'When he throws it out of play from the rubber, every runner gets one base.' };
      return { q: 'You dive back on a pickoff, and the throw gets past ' + n + ' and rolls away. What do you do?', opts: [[1, 'Find it, then go'], [0, 'Call time']], ok: [1], why: 'The ball is live. Pop up, find it, listen for your coach, and take ' + up + ' if it’s far enough away.' };
    },
    strike3: function (s) {
      if (s.base !== 1 || s.strikes !== 2 || on(s.mask, 2)) return; var two = s.outs === 2;
      return { q: 'Strike three, but the catcher drops it. Do you have to run to second?', opts: YES, ok: [two ? 1 : 0], why: two ? 'With two outs the batter can run to first, so he pushes you to second. Go right away.' : 'You’re on first with less than two outs, so the batter is out. Nobody is pushing you. Go only if it gets far away.' };
    },
    ready: function (s) {
      return { q: 'The pitcher is walking around behind the mound, and you can’t see the ball. Where should you be?', opts: [[1, 'On the bag'], [0, 'In your lead']], ok: [1], why: 'Stay on the bag until he’s on the rubber with the ball. Somebody else could be hiding it, waiting to tag you.' };
    },
    after: function (s, rnd) {
      if (rnd() < .5) return { q: 'You’re not stealing, and the pitcher goes home. You shuffle toward the next base. When should your feet land?', opts: [[1, 'As the ball gets to the plate'], [0, 'As soon as you can']], ok: [1], why: 'If you land early you’re standing still when it’s hit. If you’re late you’re still moving the wrong way when the catcher has it. Land with the ball and you can go either way.' };
      return { q: 'You’re not stealing. You shuffled out with the pitch, and the catcher caught it. What now?', opts: [[1, 'Right back to the bag'], [0, 'Wait out there']], ok: [1], why: 'You’re far off the bag now, and good catchers throw behind you. Get back right away, and keep your eyes on the ball.' };
    },
    squeeze: function (s) {
      if (s.base !== 3 || s.outs === 2) return;
      return { q: 'You got the sign for a squeeze. When do you break for home?', opts: [[0, 'When his knee comes up'], [1, 'When his front foot lands']], ok: [1], why: 'If you go too soon, he can throw a pitch the batter can’t reach. Once his foot lands, it’s too late to change it.' };
    },
    foulside: function (s, rnd) {
      if (s.base !== 3) return;
      if (rnd() < .5) return { q: 'The catcher has the ball, and you’re going back to third. Which side of the line do you go back on?', opts: [[1, 'The fair side'], [0, 'The foul side']], ok: [1], why: 'In fair ground you’re between the catcher and the bag, so it’s a harder throw. Lead off in foul ground, come back in fair.' };
      return { q: 'Where do you take your lead off third?', opts: [[1, 'In foul ground'], [0, 'In fair ground']], ok: [1], why: 'If a fair ball hits you in fair ground, you’re out. In foul ground, it’s just a foul ball.' };
    }
  };
  var NAMES = { delayed: 'the delayed steal', unsure: 'signs you’re not sure about', liner: 'line drives', corners: 'first and third', breakup: 'sliding into a base', behind: 'the shortstop behind you', full: 'full counts', ahead: 'looking ahead', ball4: 'stealing on ball four', foul: 'foul balls', fly: 'fly balls while you steal', steal3: 'when to steal third', balk: 'balks', hitby: 'hit batters', wild: 'bad pickoff throws', strike3: 'dropped third strikes', ready: 'when to leave the bag', after: 'getting back', foulside: 'which side of the line at third', squeeze: 'the squeeze' };

  function ask(base, rnd, lately) {
    lately = lately || []; var T = Object.keys(ASK).filter(function (k) { return lately.indexOf(k) < 0; });
    while (T.length) { // pick what to ask first, so rare situations come up as often as common ones
      var k = T.splice(Math.floor(rnd() * T.length), 1)[0];
      for (var i = 0; i < 90; i++) {
        var b = base || 1 + Math.floor(rnd() * 3), m = 1 << (b - 1); for (var j = 1; j < 4; j++) if (j !== b && rnd() < .3) m |= 1 << (j - 1);
        var s = { base: b, mask: m, outs: Math.floor(rnd() * 3), balls: Math.floor(rnd() * 4), strikes: Math.floor(rnd() * 3) }, q = ASK[k](s, rnd); if (q) { q.opts = mix(q.opts, rnd); for (var z in q) s[z] = q[z]; s.topic = k; return s; }
      }
    }
    return lately.length ? ask(base, rnd, []) : null;
  }
  window.S3Know = { ask: ask, names: NAMES };
})();
