/* Game day: one short game against a rival club that uses all four 3D games and keeps one score, about ten minutes.
   Five plays in the field (each miss lets in a run), five at-bats (each good one puts a runner on), then five steals and five
   trips on the bases (every two good plays bring one runner home). A tie goes to extra innings: two plays in the field, two on
   the bases, all with runners on second and third and one out (the tiebreaker many tournaments use), one run each, and again until somebody leads (after three it stays a tie). Each part opens with fx.html?g=...&game=1 and hands over to the next.
   Loaded after today.js. The games ask BPToday.day() what to open, and BPToday.over(good, n) what to show when it ends. */
(function () {
  var T = window.BPToday, P = window.Profile; if (!T || !P) return;
  var PARTS = ['glove3', 'derby3', 'steal3', 'bases3'], N = 5, EX = 2, KEY = 'bp-game:' + (P.who || 'me'), CLUB = { rac: 'Raccoons', gee: 'Geese' };
  var ASKED = new URLSearchParams(location.search).get('game') === '1', used = false, live = null;
  var NEXT = { derby3: 'You’re up to bat', steal3: 'Steal some bases', bases3: 'Bring them home' }, PART = { glove3: 'In the field', derby3: 'At the plate', steal3: 'Stealing', bases3: 'On the bases' };
  function read() { var s; try { s = JSON.parse(localStorage.getItem(KEY)); } catch (e) {} s = s && typeof s === 'object' ? s : {}; s.r = Array.isArray(s.r) ? s.r.slice(0, 4) : []; s.w = +s.w || 0; s.l = +s.l || 0; s.t = +s.t || 0; s.e = s.r.length === 4 && Array.isArray(s.e) ? s.e.slice(0, 6) : null; return s; }
  function save(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {} }
  function href(g) { return 'fx.html?g=' + g + '&game=1'; }
  function going(s) { return !!s.e || s.r.length > 0 && s.r.length < 4; }
  function part(s) { return s.e ? s.e.length % 2 ? 'bases3' : 'glove3' : PARTS[s.r.length % 4]; } // what comes next
  function score(r, e) { var on = r[1] || 0, moves = (r[2] || 0) + (r[3] || 0); var xt = 0, xu = 0; (e || []).forEach(function (g, k) { if (k % 2) xu += g; else xt += EX - g; });
    return { them: (r.length ? N - r[0] : 0) + xt, on: on, moves: moves, us: Math.min(on, Math.floor(moves / 2)) + xu }; }
  function many(n, one, more) { return n + ' ' + (n === 1 ? one : more); }

  var day = T.day;
  T.day = function (g, peek) {
    if (!ASKED) return day(g, peek); if (used) return null; var s = read(), i = s.r.length % 4; if (part(s) !== g) return null;
    if (!peek) { used = true; live = g; if (!i && !s.e) { s.r = []; s.c = s.c === 'rac' ? 'gee' : 'rac'; save(s); } }
    return { drill: 'game', n: s.e ? EX : N, lv: T.lv(g), set: s.e ? { m: 6, o: 1, s: s.e.length % 4 < 2 ? 3 : 2 } : null }; // the lead runner first, then the man behind him
  };
  /* the rival club on the field: the same one all game, or either one in practice */
  T.club = function () { return live && read().c || (Math.random() < .5 ? 'rac' : 'gee'); };
  /* one part is over: the sheet to show instead of the usual one, or '' when this wasn't a game */
  T.over = function (good, n) {
    var g = live, s = read(), i = PARTS.indexOf(g); if (g && s.e) return n === EX && part(s) === g ? extra(s, good) : ''; if (!g || n !== N || s.r.length !== i) return ''; live = null; s.r.push(good); var c = score(s.r), last = i === 3, them = CLUB[s.c] || 'They', won = c.us > c.them, tie = c.us === c.them, h, p;
    if (last) { if (tie) s.e = []; else finish(s, won); } save(s);
    if (i === 0) { h = c.them ? 'The ' + them + ' scored ' + c.them : 'They got nothing'; p = 'You made ' + good + ' of ' + N + ' plays. Every miss lets in a run.'; }
    if (i === 1) { h = good ? many(good, 'runner', 'runners') + ' on base' : 'Nobody on'; p = good ? 'You had ' + many(good, 'good at-bat', 'good at-bats') + '. Now run smart. Every two good plays bring one runner home.' : 'No good at-bats this time, so nobody can score. Use the next two parts to practice your running.'; }
    if (i === 2) { h = good ? many(good, 'good read', 'good reads') : 'He fooled you'; p = c.on ? (c.us ? 'That’s ' + many(c.us, 'run', 'runs') + ' so far. ' : 'No runs yet. ') + (c.us < c.on ? many(c.on - c.us, 'runner is', 'runners are') + ' still out there.' : 'Everybody’s home.') : 'Nobody was on, but those reads still count as practice.'; }
    if (last) { h = won ? 'You beat the ' + them : tie ? 'All tied up' : 'The ' + them + ' win'; var low = PARTS.map(function (x, k) { return [PART[x], s.r[k]]; }).sort(function (a, b) { return a[1] - b[1]; })[0]; p = low[1] < N ? 'Your toughest part: <b>' + low[0].toLowerCase() + '</b>, ' + low[1] + ' of ' + N + '.' : 'You didn’t miss one all game.'; }
    if (last && tie) p = 'Extra innings. Lots of tournaments start them with runners on second and third and one out, so we do too. Make two plays in the field, then bring home two runners.';
    return sheet('Game day' + (last ? tie ? '' : ', final' : ', part ' + (i + 1) + ' of 4'), h, s, c, last && !tie, p, last ? tie ? ['glove3', 'Play extra innings'] : null : [PARTS[i + 1], NEXT[PARTS[i + 1]]]);
  };
  function finish(s, won, tie) { if (won) s.w++; else if (tie) s.t++; else s.l++; s.e = null; P.award(won ? 25 : 15); }
  function extra(s, good) {
    live = null; s.e.push(good); var c = score(s.r, s.e), e = s.e, half = e.length % 2, inn = Math.ceil(e.length / 2), them = CLUB[s.c] || 'They', won = c.us > c.them, tie = c.us === c.them, done = !half && (!tie || inn === 3), h, p;
    if (half) { h = EX - good ? 'The ' + them + ' scored ' + (EX - good) : 'You shut them down'; p = c.them > c.us + EX ? 'You’re down ' + (c.them - c.us) + '. Run hard anyway.' : c.them > c.us ? 'You need ' + many(c.them - c.us, 'run', 'runs') + ' to tie it. Each good read on the bases scores one.' : 'One good read on the bases wins it.'; }
    else if (!done) { h = 'Still tied'; p = 'Another inning. Runners on second and third, one out. Two plays in the field, then two on the bases.'; }
    else { h = won ? 'You win it in extras' : tie ? 'It ends in a tie' : 'The ' + them + ' win in extras'; p = won ? 'That’s how you finish a close game.' : tie ? 'Three extra innings and nobody would give in.' : 'One more play would have changed it. Close games come down to the little things.'; }
    if (done) finish(s, won, tie); save(s);
    return sheet('Extra innings' + (done ? ', final' : ', inning ' + inn), h, s, c, done, p, done ? null : half ? ['bases3', 'Now go score'] : ['glove3', 'Play another inning'], e);
  }
  function sheet(top, h, s, c, done, p, next, e) {
    var them = CLUB[s.c] || 'They', won = c.us > c.them, xs = e || s.e, lose = c.us < c.them;
    return '<p class="d3k">' + top + '</p><h2>' + h + '</h2><div class="d3vs"><span class="' + (done ? won ? 'w' : '' : s.r.length > 2 && won ? 'w' : '') + '"><small>You</small><b>' + c.us + '</b><small>' + (c.us === 1 ? 'run' : 'runs') + '</small></span><span class="' + (done && lose ? 'w' : '') + '"><small>' + them + '</small><b>' + c.them + '</b><small>' + (c.them === 1 ? 'run' : 'runs') + '</small></span></div>' +
      '<dl class="tgl">' + PARTS.map(function (x, k) { return '<div class="' + (k < s.r.length ? '' : 'o') + '"><dt>' + PART[x] + '</dt><dd>' + (k < s.r.length ? s.r[k] + ' of ' + N : '–') + '</dd></div>'; }).join('') + (xs && xs.length ? '<div><dt>Extra innings</dt><dd>' + xs.reduce(function (a, b) { return a + b; }, 0) + ' of ' + xs.length * EX + '</dd></div>' : '') + '</dl><p>' + p + '</p>' +
      (next ? '<a class="d3go tdn" href="' + href(next[0]) + '">' + next[1] + '</a><a class="d3go" href="./">Finish it later</a>' : '<p class="rva">+' + (won ? 25 : 15) + ' XP. Game days: ' + s.w + ' won, ' + s.l + ' lost' + (s.t ? ', ' + s.t + ' tied' : '') + '.</p><a class="d3go tdn" href="' + href(PARTS[0]) + '">Play another game</a><a class="d3go" href="./">Done</a>');
  }
  T.leave = function () { live = null; }; // back at a game's own menu: what he plays now is just practice
  T.title = function (t) { return live ? read().e ? 'Extra innings' : 'Game day' : t; };
  var hub = T.hub;
  T.hub = function (nav) { hub(nav); var go = nav.querySelector('.tgo'), s = read(), a; if (!go) return; a = document.createElement('a'); a.className = 'tgo tgd'; a.href = href(part(s)); a.textContent = going(s) ? 'Finish game' : 'Game day'; go.after(a); };
})();
