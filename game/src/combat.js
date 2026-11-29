// LANTERN RONIN — combat: the fight itself, as pure logic.
// No DOM, no canvas, no sound here: step(game, inputs) advances one 60 Hz
// frame from state alone, so the same code runs in the browser and in the
// headless punishability test. All frame data lives in fighters.js; all
// focus rules in focus.js.
//
// Fighter states: idle, walk, jump, attack, block, hitstun, blockstun,
// charge (rooted, drawing the blade), clash (blade lock), down (knocked
// down), ko, win. A fighter in 'attack' runs one move's startup / active /
// recovery; a fighter in 'charge' is rooted from frame 1 and shows the tell.
(function (global) {
  'use strict';
  const LR = global.LR = global.LR || {};
  const MOVES = LR.fighters.MOVES;
  const moveDamage = LR.fighters.moveDamage;
  const F = LR.focus.FOCUS;
  const clamp = LR.random.clamp;

  const ARENA = { left: 90, right: 1190, floor: 640 };
  const GRAVITY = 0.9;
  const BODY_HALF = 30;          // fighters cannot overlap closer than this
  const PARRY_WINDOW = 5;        // frames after block starts that parry
  const CHIP_RATE = 0.1;         // blocked hits still chip 10%
  const ROUND_TIME = 3600;       // 60 s at 60 fps
  const ROUNDS_TO_WIN = 2;

  function makeFighter(def, index, x) {
    return {
      id: index, def,
      x, y: ARENA.floor, vx: 0, vy: 0,
      facing: index === 0 ? 1 : -1,
      hp: 100, focus: 0, roundsWon: 0,
      state: 'idle', stateT: 0,
      move: null, moveT: 0, attackHasHit: false,
      chargeHeld: 0, drawDmg: 0, drawRange: 0,
      onGround: true, crouching: false,
      downT: 0, clashT: 0,
    };
  }

  function makeGame(seed) {
    const rng = LR.random.makeRng(seed || 1);
    const game = {
      seed: seed || 1, rng,
      phase: 'title',           // title | select | intro | fight | roundEnd | matchEnd
      phaseT: 0, round: 1, timer: ROUND_TIME,
      banner: '', bannerT: 0,
      fighters: [makeFighter(LR.fighters.FIGHTERS[0], 0, 460),
                 makeFighter(LR.fighters.FIGHTERS[1], 1, 820)],
      hitstop: 0, flash: 0, shake: 0,
      particles: [], floats: [],
      events: [],               // drained by main.js each frame (sound + fx)
      frozen: false,            // staged screenshots render but never advance
      winner: -1, winReason: '',
      mode: 'versus',           // versus | ai-easy | ai-medium | ai-hard | demo
      selectIndex: 0,
    };
    return game;
  }

  function other(game, f) { return game.fighters[1 - f.id]; }

  function distance(a, b) { return Math.abs(a.x - b.x); }

  function faceEachOther(game) {
    const [a, b] = game.fighters;
    a.facing = a.x < b.x ? 1 : -1;
    b.facing = b.x < a.x ? 1 : -1;
  }

  function startRound(game) {
    const [a, b] = game.fighters;
    a.x = 520; b.x = 760;   // P0 fix: closer spawns — the fight starts in range
    for (const f of game.fighters) {
      f.y = ARENA.floor; f.vx = 0; f.vy = 0;
      f.hp = 100; f.focus = 0;
      f.state = 'idle'; f.stateT = 0; f.move = null; f.moveT = 0;
      f.chargeHeld = 0; f.onGround = true; f.crouching = false;
      f.downT = 0; f.clashT = 0;
    }
    faceEachOther(game);
    game.timer = ROUND_TIME;
    game.phase = 'intro'; game.phaseT = 0;
    game.banner = 'ROUND ' + game.round; game.bannerT = 70;
    game.events.push({ type: 'round', round: game.round });
  }

  function startMatch(game) {
    game.round = 1;
    for (const f of game.fighters) f.roundsWon = 0;
    game.winner = -1;
    startRound(game);
  }

  function endRound(game, winner, reason) {
    const loser = game.fighters[1 - winner];
    const win = game.fighters[winner];
    win.roundsWon++;
    win.state = 'win'; win.stateT = 0; win.move = null;
    loser.state = 'ko'; loser.stateT = 0; loser.move = null;
    loser.hp = Math.max(0, loser.hp);
    game.phase = 'roundEnd'; game.phaseT = 0;
    game.banner = reason === 'timeout' ? 'TIME UP' : 'K.O.';
    game.bannerT = 110;
    game.winReason = reason;
    game.events.push({ type: 'ko', winner, reason });
  }

  function endMatch(game, winner) {
    game.winner = winner;
    game.phase = 'matchEnd'; game.phaseT = 0;
    game.banner = game.fighters[winner].def.name + ' WINS';
    game.bannerT = 0;
    game.events.push({ type: 'match', winner });
  }

  // --- fx helpers (render reads these; combat only pushes) ---
  function spark(game, x, y, kind, n) {
    for (let i = 0; i < (n || 10); i++) {
      const a = game.rng.range(0, Math.PI * 2);
      const sp = game.rng.range(2, 7);
      game.particles.push({
        kind: kind || 'spark', x, y,
        vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 1,
        life: game.rng.int(10, 18), maxLife: 18,
      });
    }
  }

  function floatText(game, x, y, text, color) {
    game.floats.push({ x, y, text, color: color || '#ffffff', life: 45, maxLife: 45 });
  }

  function updateFx(game) {
    for (const p of game.particles) {
      p.x += p.vx; p.y += p.vy; p.vy += 0.25; p.life--;
    }
    game.particles = game.particles.filter((p) => p.life > 0);
    for (const fl of game.floats) { fl.y -= 0.8; fl.life--; }
    game.floats = game.floats.filter((fl) => fl.life > 0);
    if (game.flash > 0) game.flash--;
    if (game.shake > 0) game.shake--;
  }

  // --- hit resolution ---
  // Returns 'hit' | 'block' | 'parry' | 'miss'.
  function tryHit(game, atk, def) {
    const move = atk.move;
    if (!move || atk.attackHasHit) return 'miss';
    // Must face the opponent and be in range.
    const facing = atk.x < def.x ? 1 : -1;
    if (atk.facing !== facing) return 'miss';
    const range = move.id === 'draw' ? atk.drawRange : move.range;
    if (distance(atk, def) > range + BODY_HALF) return 'miss';
    // Height rules: low sweep misses a jumping opponent; mid moves miss one
    // who is high in the air; the draw arc and the jump slash reach anywhere.
    if (def.state === 'jump' || !def.onGround) {
      if (move.kind === 'low' || move.kind === 'mid') return 'miss';
    }
    if (move.kind === 'air' && atk.onGround) return 'miss';
    if (def.state === 'ko' || def.state === 'down' || def.state === 'win') return 'miss';
    atk.attackHasHit = true;
    return 'land';
  }

  function applyHit(game, atk, def) {
    const move = atk.move;
    const isDraw = move.id === 'draw';
    const dmg = isDraw ? atk.drawDmg : moveDamage(atk.def, move);
    const hx = def.x - def.facing * 10;
    const hy = def.y - 155;   // chest height of the 1.8x fighter

    // Blocking: hold away from the attacker (state 'block').
    if (def.state === 'block') {
      const parry = def.stateT <= PARRY_WINDOW;
      if (parry) {
        // Perfect parry: no damage, attacker pushed into extra recovery,
        // defender refunded 1/4 focus. The draw is parryable too — the
        // parry is the draw's hard counter.
        LR.focus.applyParryRefund(def);
        atk.moveT = Math.min(atk.moveT + 8, atk.move.startup + atk.move.active + atk.move.recovery);
        spark(game, hx, hy, 'parry', 16);
        floatText(game, def.x, def.y - 300, 'PARRY', '#ffd76a');   // above the head, never across a torso
        game.events.push({ type: 'parry', by: def.id });
        game.hitstop = Math.max(game.hitstop, 6);
        return 'parry';
      }
      const chip = Math.max(1, Math.round(dmg * CHIP_RATE));
      def.hp = Math.max(0, def.hp - chip);
      def.state = 'blockstun'; def.stateT = 0; def.move = null;
      LR.focus.addFocus(def, F.BLOCK_GAIN);
      // A draw spends its focus whole and earns nothing back for landing —
      // the parry refund (to the defender) is the only refund in the game.
      if (!isDraw) LR.focus.addFocus(atk, F.HIT_GAIN);
      spark(game, hx, hy, 'block', 8);
      floatText(game, def.x, def.y - 235, '-' + chip, '#9fb4d8');
      game.events.push({ type: 'block', by: def.id, chip });
      return 'block';
    }

    // Clean hit.
    def.hp = Math.max(0, def.hp - dmg);
    if (!isDraw) LR.focus.addFocus(atk, F.HIT_GAIN);
    LR.focus.addFocus(def, F.HURT_GAIN);
    const stun = 10 + Math.round(dmg / 2);
    if (move.knockdown) {
      def.state = 'down'; def.stateT = 0; def.downT = 42;
    } else {
      def.state = 'hitstun'; def.stateT = 0;
    }
    def.move = null;
    def.vx = atk.facing * move.knockback;
    def.stunFrames = stun;
    spark(game, hx, hy, isDraw ? 'draw' : 'spark', isDraw ? 26 : 12);
    floatText(game, def.x, def.y - 235, '-' + dmg, isDraw ? '#ff5a3c' : '#ffffff');
    game.hitstop = Math.max(game.hitstop, move.hitstop);
    game.flash = isDraw ? 4 : 2;
    game.shake = isDraw ? 6 : 2;
    game.events.push({ type: 'hit', by: atk.id, dmg, draw: isDraw });
    return 'hit';
  }

  function resolveClash(game, a, b) {
    const winner = LR.focus.clashWinner(a, b);
    const win = game.fighters[winner];
    const lose = game.fighters[1 - winner];
    a.state = 'clash'; a.stateT = 0; a.clashT = F.CLASH_LOCK_FRAMES;
    b.state = 'clash'; b.stateT = 0; b.clashT = F.CLASH_LOCK_FRAMES;
    a.move = null; b.move = null;
    a.attackHasHit = true; b.attackHasHit = true;
    const mx = (a.x + b.x) / 2;
    spark(game, mx, ARENA.floor - 160, 'clash', 22);
    game.events.push({ type: 'clash', winner });
    game.hitstop = Math.max(game.hitstop, 8);
    game.clashPending = { winner, frames: F.CLASH_LOCK_FRAMES };
  }

  function finishClash(game) {
    const pending = game.clashPending;
    if (!pending) return;
    game.clashPending = null;
    const win = game.fighters[pending.winner];
    const lose = game.fighters[1 - pending.winner];
    lose.hp = Math.max(0, lose.hp - F.CLASH_WIN_DMG);
    lose.state = 'hitstun'; lose.stateT = 0; lose.stunFrames = 20;
    lose.vx = win.facing * 6;
    win.state = 'idle'; win.stateT = 0;
    LR.focus.addFocus(win, F.HIT_GAIN);
    spark(game, lose.x, lose.y - 155, 'spark', 14);
    floatText(game, lose.x, lose.y - 235, '-' + F.CLASH_WIN_DMG, '#ffd76a');
    game.events.push({ type: 'clashWin', winner: pending.winner, dmg: F.CLASH_WIN_DMG });
    game.hitstop = Math.max(game.hitstop, 5);
  }

  // --- per-fighter update ---
  function beginAttack(f, move) {
    f.state = 'attack'; f.stateT = 0;
    f.move = move; f.moveT = 0; f.attackHasHit = false;
    if (move.lunge) f.x += f.facing * move.lunge;
  }

  function beginDraw(f) {
    // Release the charge: the draw strike. Focus is spent whole, whatever
    // happens next — hit, block or whiff.
    f.drawDmg = LR.focus.drawDamage(f.def, f.chargeHeld);
    f.drawRange = LR.focus.drawRange(f.chargeHeld);
    LR.focus.spendAllFocus(f);
    f.chargeHeld = 0;
    f.state = 'attack'; f.stateT = 0;
    f.move = MOVES.draw; f.moveT = 0; f.attackHasHit = false;
    gameRef.events.push({ type: 'draw', by: f.id, dmg: f.drawDmg, range: f.drawRange });
  }

  // step() needs the game for beginDraw's event push; keep a module-local
  // reference set at the top of step (single-threaded, no re-entrancy).
  let gameRef = null;

  function updateFighter(game, f, inp) {
    const foe = other(game, f);
    f.stateT++;

    switch (f.state) {
      case 'ko':
      case 'win':
        return;
      case 'down':
        f.downT--;
        if (f.downT <= 0 && game.phase === 'fight') { f.state = 'idle'; f.stateT = 0; }
        return;
      case 'clash':
        f.clashT--;
        if (f.clashT <= 0 && game.clashPending) finishClash(game);
        return;
      case 'hitstun': {
        const stun = f.stunFrames || 12;
        f.x += f.vx; f.vx *= 0.8;
        f.x = clamp(f.x, ARENA.left, ARENA.right);
        if (f.stateT >= stun) { f.state = 'idle'; f.stateT = 0; f.vx = 0; }
        return;
      }
      case 'blockstun': {
        if (f.stateT >= 8) { f.state = 'idle'; f.stateT = 0; }
        return;
      }
      case 'charge': {
        // Rooted from frame 1: no movement while charging. The tell grows.
        if (!inp.draw) {
          // Released: cut. (A charge shorter than the minimum is still a
          // cut — a weak one — and still pays the full recovery.)
          beginDraw(f);
          return;
        }
        f.chargeHeld++;
        if (f.chargeHeld > F.CHARGE_FRAMES) f.chargeHeld = F.CHARGE_FRAMES;
        return;
      }
      case 'attack': {
        f.moveT++;
        const m = f.move;
        const total = m.startup + m.active + m.recovery;
        // A jump slash keeps falling while it swings — no hovering.
        if (!f.onGround) {
          f.vy += GRAVITY;
          f.y += f.vy;
          if (f.y >= ARENA.floor) {
            f.y = ARENA.floor; f.vy = 0; f.onGround = true;
          }
        }
        if (f.moveT >= total) { f.state = 'idle'; f.stateT = 0; f.move = null; }
        return;
      }
      case 'block': {
        // Hold the block while the player keeps holding away. Release, or
        // attack out of it, ends it.
        const away = (f.facing === 1 && inp.left) || (f.facing === -1 && inp.right);
        if (!away) { f.state = 'idle'; f.stateT = 0; }
        return;
      }
      default:
        break;
    }

    // idle / walk / jump: read inputs.
    faceEachOther(game);
    const toward = (f.facing === 1 && inp.right) || (f.facing === -1 && inp.left);
    const away = (f.facing === 1 && inp.left) || (f.facing === -1 && inp.right);
    f.crouching = !!inp.down && f.onGround;

    if (f.state === 'jump' || !f.onGround) {
      // Air control + air attack.
      if (inp.left) f.x -= f.def.walkSpeed * 0.7;
      if (inp.right) f.x += f.def.walkSpeed * 0.7;
      if (inp.quickPressed && !f.move) beginAttack(f, MOVES.jump);
      f.vy += GRAVITY;
      f.y += f.vy;
      if (f.y >= ARENA.floor) {
        f.y = ARENA.floor; f.vy = 0; f.onGround = true;
        if (f.state === 'jump') { f.state = 'idle'; f.stateT = 0; }
      }
      f.x = clamp(f.x, ARENA.left, ARENA.right);
      return;
    }

    if (away && !toward) { f.state = 'block'; f.stateT = 0; return; }

    if (inp.up && f.onGround) {
      f.state = 'jump'; f.stateT = 0;
      f.vy = f.def.jumpVel; f.onGround = false;
      f.y += f.vy;
      return;
    }

    // Attacks (priority: draw charge, then the four ground moves).
    if (inp.draw && f.focus > 0 && !f.move) {
      f.state = 'charge'; f.stateT = 0; f.chargeHeld = 1;
      return;
    }
    if (inp.quickPressed) { beginAttack(f, MOVES.quick); return; }
    if (inp.stepPressed) { beginAttack(f, MOVES.step); return; }
    if (inp.heavyPressed) { beginAttack(f, MOVES.heavy); return; }
    if (inp.sweepPressed) { beginAttack(f, f.crouching ? MOVES.sweep : MOVES.sweep); return; }

    if (toward) {
      f.state = 'walk'; f.stateT = 0;
      f.x += f.facing * f.def.walkSpeed;
    } else {
      f.state = 'idle';
    }
    f.x = clamp(f.x, ARENA.left, ARENA.right);
  }

  function resolveAttacks(game) {
    const [a, b] = game.fighters;
    const aActive = a.state === 'attack' && a.move &&
      a.moveT > a.move.startup && a.moveT <= a.move.startup + a.move.active;
    const bActive = b.state === 'attack' && b.move &&
      b.moveT > b.move.startup && b.moveT <= b.move.startup + b.move.active;
    if (!aActive && !bActive) return;

    // Both blades out on the same frame and both in reach: clash, not trade.
    if (aActive && bActive) {
      const aRange = a.move.id === 'draw' ? a.drawRange : a.move.range;
      const bRange = b.move.id === 'draw' ? b.drawRange : b.move.range;
      if (distance(a, b) <= Math.min(aRange, bRange) + BODY_HALF) {
        resolveClash(game, a, b);
        return;
      }
    }
    if (aActive) {
      const r = tryHit(game, a, b);
      if (r === 'land') applyHit(game, a, b);
    }
    if (bActive && b.state === 'attack') {
      const r = tryHit(game, b, a);
      if (r === 'land') applyHit(game, b, a);
    }
  }

  function separateBodies(game) {
    const [a, b] = game.fighters;
    const dx = b.x - a.x;
    if (Math.abs(dx) < BODY_HALF * 2 && a.state !== 'ko' && b.state !== 'ko') {
      const push = (BODY_HALF * 2 - Math.abs(dx)) / 2;
      const dir = dx >= 0 ? 1 : -1;
      a.x = clamp(a.x - dir * push, ARENA.left, ARENA.right);
      b.x = clamp(b.x + dir * push, ARENA.left, ARENA.right);
    }
  }

  // One 60 Hz tick. inputs: [p1, p2] input-bit objects.
  function step(game, inputs) {
    if (game.frozen) return;
    gameRef = game;
    game.events.length = 0;

    if (game.hitstop > 0) {
      game.hitstop--;
      updateFx(game);
      return;
    }

    if (game.phase === 'intro') {
      game.phaseT++;
      game.bannerT--;
      updateFx(game);
      if (game.phaseT >= 70) {
        game.phase = 'fight'; game.phaseT = 0;
        game.banner = 'FIGHT!'; game.bannerT = 40;
        game.events.push({ type: 'fight' });
      }
      return;
    }

    if (game.phase === 'roundEnd') {
      game.phaseT++;
      game.bannerT--;
      updateFx(game);
      if (game.phaseT >= 110) {
        const leader = game.fighters[0].roundsWon >= ROUNDS_TO_WIN ? 0
          : game.fighters[1].roundsWon >= ROUNDS_TO_WIN ? 1 : -1;
        if (leader >= 0) endMatch(game, leader);
        else { game.round++; startRound(game); }
      }
      return;
    }

    if (game.phase !== 'fight') { updateFx(game); return; }

    // Timer.
    game.timer--;
    if (game.bannerT > 0) game.bannerT--;
    if (game.timer <= 0) {
      const [a, b] = game.fighters;
      if (a.hp === b.hp) {
        // Draw round: replay it, nobody scores.
        game.phase = 'roundEnd'; game.phaseT = 0;
        game.banner = 'DRAW'; game.bannerT = 110;
        game.events.push({ type: 'drawRound' });
        updateFx(game);
        return;
      }
      endRound(game, a.hp > b.hp ? 0 : 1, 'timeout');
      updateFx(game);
      return;
    }

    updateFighter(game, game.fighters[0], inputs[0] || {});
    updateFighter(game, game.fighters[1], inputs[1] || {});
    resolveAttacks(game);
    separateBodies(game);

    // KO check (a hit may have ended the round).
    for (let i = 0; i < 2; i++) {
      if (game.fighters[i].hp <= 0 && game.phase === 'fight') {
        endRound(game, 1 - i, 'ko');
        break;
      }
    }
    updateFx(game);
  }

  LR.combat = {
    ARENA, GRAVITY, BODY_HALF, PARRY_WINDOW, ROUND_TIME, ROUNDS_TO_WIN,
    makeFighter, makeGame, startRound, startMatch, endRound, endMatch,
    step, faceEachOther, tryHit, applyHit, resolveClash, spark, floatText,
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
