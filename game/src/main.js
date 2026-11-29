// LANTERN RONIN — main: the loop, the menus, the test harness.
// Fixed 60 Hz timestep. Modes: 2P versus, solo vs AI (easy/medium/hard),
// demo (AI vs AI). ?shot=<name>&seed=1 stages one frozen screenshot;
// ?test=draw-punish runs the scripted punishability test of the shipped
// combat code and writes the verdict into the page.
(function (global) {
  'use strict';
  const LR = global.LR;
  const combat = LR.combat;

  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const params = new URLSearchParams(location.search);
  const seed = Number(params.get('seed') || 1) || 1;

  const game = combat.makeGame(seed);
  const stage = LR.stage.buildStage(seed);
  const keyboard = LR.input.makeKeyboard();
  const audio = LR.audio.makeAudio();
  let paused = false;
  let t = 0;

  let aiP1 = null;
  let aiP2 = null;

  const MODES = ['versus', 'ai-easy', 'ai-medium', 'ai-hard', 'demo'];

  function startMode(mode) {
    game.mode = mode;
    aiP1 = mode === 'demo' ? LR.ai.makeAI('hard', seed + 11) : null;
    aiP2 = mode === 'demo' ? LR.ai.makeAI('medium', seed + 23)
      : mode.indexOf('ai-') === 0 ? LR.ai.makeAI(mode.slice(3), seed + 23) : null;
    combat.startMatch(game);
  }

  keyboard.setMenuHandler((code) => {
    audio.ensure();
    if (code === 'KeyM') { audio.toggleMute(); return; }
    if (code === 'KeyP') { paused = !paused; return; }
    if (game.phase === 'title' || game.phase === 'select') {
      if (code === 'KeyW' || code === 'ArrowUp') {
        game.selectIndex = (game.selectIndex + MODES.length - 1) % MODES.length;
      } else if (code === 'KeyS' || code === 'ArrowDown') {
        game.selectIndex = (game.selectIndex + 1) % MODES.length;
      } else if (code === 'Enter') {
        startMode(MODES[game.selectIndex]);
      }
      return;
    }
    if (game.phase === 'matchEnd' && code === 'Enter') {
      combat.startMatch(game);
    }
  });

  function frameInputs() {
    const kb = keyboard.readAll();
    let p1 = kb[0];
    let p2 = kb[1];
    if (aiP1) p1 = aiP1.step(game, game.fighters[0], game.fighters[1]);
    if (aiP2) p2 = aiP2.step(game, game.fighters[1], game.fighters[0]);
    return [p1, p2];
  }

  function tick() {
    if (!paused && (game.phase === 'fight' || game.phase === 'intro' || game.phase === 'roundEnd')) {
      const inputs = frameInputs();
      combat.step(game, inputs);
      for (const ev of game.events) audio.playEvent(ev);
      LR.stage.updateStage(stage);
    }
    t++;
    LR.render.draw(ctx, game, stage, t);
  }

  let last = 0;
  let acc = 0;
  function loop(ts) {
    if (!last) last = ts;
    acc += Math.min(100, ts - last);
    last = ts;
    while (acc >= 1000 / 60) { tick(); acc -= 1000 / 60; }
    if (!game.frozen) requestAnimationFrame(loop);
  }

  // --- the draw-punishability test (?test=draw-punish) ---
  // Drives the real combat.step with scripted inputs and checks the
  // commitment: rooted charge, long recovery + spent focus on block/whiff,
  // a punish that lands inside the recovery, and the 1/4 parry refund.
  function runDrawTest() {
    const out = [];
    function check(name, ok, detail) {
      out.push((ok ? 'PASS' : 'FAIL') + ' ' + name + (detail ? ' — ' + detail : ''));
      return ok;
    }
    const blank = () => [LR.input.blankInput(), LR.input.blankInput()];
    function frames(g, n, fn) {
      for (let i = 0; i < n; i++) { const ins = fn ? fn(i) : blank(); combat.step(g, ins); }
    }
    function fresh() {
      const g = combat.makeGame(1);
      combat.startMatch(g);
      frames(g, 80);   // through the intro banner into the fight
      return g;
    }

    // 0. Focus builds on a landed hit (the draw's fuel).
    let g = fresh();
    g.fighters[1].x = 580;   // step into quick range (spawn is 520 now)
    frames(g, 1, () => {
      const ins = blank(); ins[0].quickPressed = true; return ins;
    });
    frames(g, 12);
    check('focus-builds-on-hit', g.fighters[0].focus === 6 && g.fighters[1].hp === 94,
      'P1 focus=' + g.fighters[0].focus + ' P2 hp=' + g.fighters[1].hp);

    // 1. Charge is rooted from frame 1 and shows the tell.
    g = fresh();
    g.fighters[0].focus = 100;
    const x0 = g.fighters[0].x;
    frames(g, 60, () => {
      const ins = blank(); ins[0].draw = true; return ins;
    });
    const f0 = g.fighters[0];
    check('charge-is-rooted', f0.state === 'charge' && f0.x === x0 && f0.chargeHeld === 60,
      'state=' + f0.state + ' x=' + f0.x + ' held=' + f0.chargeHeld);

    // 2. Blocked draw: chip only, focus fully spent, long recovery, and a
    //    punish lands inside the recovery window. Full 120-frame charge, so
    //    the draw is 40 damage and the chip is exactly 4.
    g = fresh();
    g.fighters[0].focus = 100;
    g.fighters[1].x = 600;   // inside the 260 px draw arc
    frames(g, 120, (i) => {
      const ins = blank(); ins[0].draw = true; ins[1].right = true; return ins; // P2 blocks
    });
    frames(g, 1, () => { const ins = blank(); ins[1].right = true; return ins; }); // release
    frames(g, 12, () => { const ins = blank(); ins[1].right = true; return ins; });
    const blocked = g.fighters[0];
    const hpAfterBlock = g.fighters[1].hp;
    check('blocked-draw-chip-only', hpAfterBlock === 96, 'P2 hp=' + hpAfterBlock + ' (chip 4)');
    check('blocked-draw-spends-focus', blocked.focus === 0, 'P1 focus=' + blocked.focus);
    check('blocked-draw-long-recovery',
      blocked.state === 'attack' && blocked.move && blocked.move.id === 'draw',
      'state=' + blocked.state + ' move=' + (blocked.move && blocked.move.id));
    // Punish: P2 walks in and quick-slashes while P1 is still recovering.
    const hpBeforePunish = g.fighters[0].hp;
    let punished = false;
    for (let i = 0; i < 40; i++) {
      const ins = blank();
      ins[1].left = true;                       // close the distance
      if (Math.abs(g.fighters[1].x - g.fighters[0].x) < 110) ins[1].quickPressed = true;
      combat.step(g, ins);
      if (g.fighters[0].hp < hpBeforePunish) { punished = true; break; }
      if (g.fighters[0].state !== 'attack') break; // recovery over: too late
    }
    check('blocked-draw-is-punishable', punished,
      'P1 hp ' + hpBeforePunish + ' -> ' + g.fighters[0].hp);

    // 3. Whiffed draw: no damage, focus spent, same long recovery.
    g = fresh();
    g.fighters[0].focus = 100;
    g.fighters[1].x = 1150;  // far outside the arc
    frames(g, 60, () => { const ins = blank(); ins[0].draw = true; return ins; });
    frames(g, 1, () => blank()); // release
    frames(g, 12);
    const whiffed = g.fighters[0];
    const drawTotal = 4 + 6 + 45;
    check('whiffed-draw-no-damage', g.fighters[1].hp === 100, 'P2 hp=' + g.fighters[1].hp);
    check('whiffed-draw-spends-focus', whiffed.focus === 0, 'P1 focus=' + whiffed.focus);
    check('whiffed-draw-long-recovery',
      whiffed.state === 'attack' && whiffed.moveT < drawTotal,
      'moveT=' + whiffed.moveT + '/' + drawTotal);

    // 4. Perfect parry: no damage, +25 focus (1/4), attacker extra recovery.
    g = fresh();
    g.fighters[0].focus = 100;
    g.fighters[1].x = 600;
    g.fighters[1].focus = 0;
    frames(g, 60, () => { const ins = blank(); ins[0].draw = true; return ins; });
    // Release now; P2 starts blocking 3 frames before the impact frame.
    frames(g, 1, () => blank()); // release (moveT 0)
    frames(g, 1, () => blank()); // moveT 1
    frames(g, 1, () => { const ins = blank(); ins[1].right = true; return ins; }); // block starts
    frames(g, 10, () => { const ins = blank(); ins[1].right = true; return ins; });
    const parried = g.fighters[0];
    check('parry-negates-draw', g.fighters[1].hp === 100, 'P2 hp=' + g.fighters[1].hp);
    check('parry-refunds-quarter', g.fighters[1].focus === 25, 'P2 focus=' + g.fighters[1].focus);
    check('parry-extends-recovery', parried.state === 'attack' && parried.moveT >= 4,
      'P1 moveT=' + parried.moveT);

    const failed = out.filter((l) => l.indexOf('FAIL') === 0).length;
    const verdict = failed === 0 ? 'TEST PASS' : 'TEST FAIL (' + failed + ')';
    const text = verdict + '\n' + out.join('\n');
    const el = document.getElementById('test-result');
    el.style.display = 'block';
    el.textContent = text;
    document.title = verdict;
    return text;
  }

  // --- full-match test (?test=fullmatch) ---
  // AI vs AI through a whole match: rounds must end, a winner must emerge,
  // and nothing may throw. Proves the round/timer/KO flow end to end.
  function runFullMatchTest() {
    const out = [];
    function check(name, ok, detail) {
      out.push((ok ? 'PASS' : 'FAIL') + ' ' + name + (detail ? ' — ' + detail : ''));
      return ok;
    }
    const g = combat.makeGame(3);
    const aiA = LR.ai.makeAI('medium', 31);
    const aiB = LR.ai.makeAI('hard', 47);
    combat.startMatch(g);
    let frames = 0;
    let roundsSeen = 0;
    let lastRound = 1;
    const maxFrames = 60 * 60 * 8; // at most 8 minutes of game time
    while (g.phase !== 'matchEnd' && frames < maxFrames) {
      const ins = [
        aiA.step(g, g.fighters[0], g.fighters[1]),
        aiB.step(g, g.fighters[1], g.fighters[0]),
      ];
      combat.step(g, ins);
      frames++;
      if (g.round !== lastRound) { roundsSeen++; lastRound = g.round; }
      if (g.phase === 'roundEnd') {
        // Fast-forward the banner.
        for (let i = 0; i < 115; i++) combat.step(g, [LR.input.blankInput(), LR.input.blankInput()]);
      }
    }
    check('match-completes', g.phase === 'matchEnd',
      'phase=' + g.phase + ' frames=' + frames);
    check('winner-declared', g.winner === 0 || g.winner === 1, 'winner=' + g.winner);
    check('winner-has-two-rounds', g.fighters[g.winner] && g.fighters[g.winner].roundsWon === 2,
      'rounds=' + (g.fighters[g.winner] || {}).roundsWon);
    check('rounds-advanced', g.round >= 2, 'round=' + g.round);
    check('no-negative-hp', g.fighters[0].hp >= 0 && g.fighters[1].hp >= 0,
      'hp=' + g.fighters[0].hp + '/' + g.fighters[1].hp);
    check('focus-bounded', g.fighters.every((f) => f.focus >= 0 && f.focus <= 100),
      'focus=' + g.fighters[0].focus + '/' + g.fighters[1].focus);
    const failed = out.filter((l) => l.indexOf('FAIL') === 0).length;
    const verdict = failed === 0 ? 'TEST PASS' : 'TEST FAIL (' + failed + ')';
    const text = verdict + '\n' + out.join('\n');
    const el = document.getElementById('test-result');
    el.style.display = 'block';
    el.textContent = text;
    document.title = verdict;
    return text;
  }

  // --- boot ---
  const shot = params.get('shot');
  const test = params.get('test');
  if (test === 'draw-punish') {
    runDrawTest();
    LR.render.draw(ctx, game, stage, 600);
  } else if (test === 'fullmatch') {
    runFullMatchTest();
    LR.render.draw(ctx, game, stage, 600);
  } else if (shot) {
    if (LR.shots.stageShot(game, stage, shot)) {
      LR.render.draw(ctx, game, stage, 600);
    } else {
      document.title = 'UNKNOWN SHOT';
    }
  } else {
    requestAnimationFrame(loop);
  }

  // Expose the live game for debugging and for the play-test driver.
  global.__ronin = { game, stage, startMode, runDrawTest };
})(typeof globalThis !== 'undefined' ? globalThis : this);
