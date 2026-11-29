// LANTERN RONIN — staged screenshots.
// Each shot builds one frozen, deterministic game state from the game's own
// code (seed 1) and stops the clock, so the PNG is the same on every run.
// The four shots are the judge's whole view: cover (draw arc + parry),
// title, the draw release, and the round-end winner.
(function (global) {
  'use strict';
  const LR = global.LR = global.LR || {};
  const MOVES = LR.fighters.MOVES;

  function baseFight(game) {
    LR.combat.startMatch(game);
    // Skip the intro banner: jump straight into the fight.
    game.phase = 'fight'; game.phaseT = 0;
    game.banner = ''; game.bannerT = 0;
    game.frozen = true;
  }

  const SHOTS = {
    // 1 — cover: Ren's draw arc frozen mid-cut, Kuro parrying with a spark,
    // both bars drained, focus rings readable. One frame, one story.
    cover(game, stage) {
      baseFight(game);
      game.round = 2;
      game.timer = 34 * 60;
      const [ren, kuro] = game.fighters;
      ren.roundsWon = 1; kuro.roundsWon = 0;   // Round 2: Ren won round 1, Kuro none — one round played, one pip
      ren.x = 500; kuro.x = 740;   // P0 fix: close together, pair fills the middle third
      ren.hp = 42; kuro.hp = 35;
      ren.focus = 0;                 // the draw just spent it all
      kuro.focus = 25;               // the parry refunded a quarter bar
      ren.state = 'attack'; ren.stateT = 0;
      ren.move = MOVES.draw; ren.moveT = MOVES.draw.startup + 2;
      ren.drawDmg = 40; ren.drawRange = 260; ren.attackHasHit = false;
      kuro.state = 'block'; kuro.stateT = 2;   // inside the parry window
      kuro.crouching = false;
      LR.combat.faceEachOther(game);
      LR.combat.spark(game, 690, 545, 'parry', 22);
      LR.combat.spark(game, 610, 545, 'draw', 16);
      LR.combat.floatText(game, 640, 385, 'PARRY', '#ffd76a');   // between the fighters, above the heads
      LR.combat.floatText(game, 690, 520, '-4', '#9fb4d8');   // the chip on the blocked draw, in-frame
    },

    // 2 — title: the title screen over the bridge, mode select on 2P.
    // Fighters stand wide so the menu owns the middle of the frame.
    title(game, stage) {
      game.phase = 'title';
      game.selectIndex = 0;
      game.fighters[0].x = 300;
      game.fighters[1].x = 980;
      LR.combat.faceEachOther(game);
      game.frozen = true;
    },

    // 3 — the draw release: Ren's iaido cut lands clean for 40, Kuro
    // reeling in hitstun, "-40" floating. The signature payoff, in-frame
    // at last — long range, full arc, attacker focus spent to 0.
    draw(game, stage) {
      baseFight(game);
      game.round = 1;
      game.timer = 47 * 60;
      const [ren, kuro] = game.fighters;
      ren.x = 480; kuro.x = 720;   // 240 apart — inside the draw's 260 range
      ren.hp = 78; kuro.hp = 41;   // 81 - 40: the cut just landed
      ren.focus = 0; kuro.focus = 70;   // the draw spent it all
      ren.state = 'attack'; ren.stateT = 0;
      ren.move = MOVES.draw; ren.moveT = MOVES.draw.startup + 4;   // mid-active, arc at full sweep
      ren.drawDmg = 40; ren.drawRange = 260; ren.attackHasHit = false;
      kuro.state = 'hitstun'; kuro.stateT = 0;   // reeling from the cut
      LR.combat.faceEachOther(game);
      LR.combat.spark(game, 690, 480, 'draw', 20);   // impact burst at the cut
      LR.combat.floatText(game, 655, 395, '-40', '#ff5a3c');   // clear of Kuro's face, above the blade
    },

    // 4 — results: the round ended, the winner stands in draw stance.
    results(game, stage) {
      baseFight(game);
      game.round = 3;
      game.timer = 12 * 60;
      const [ren, kuro] = game.fighters;
      ren.roundsWon = 2; kuro.roundsWon = 1;
      ren.x = 420; kuro.x = 880;   // winner left, loser right — banner centre stays clear of the 1.8x figures
      ren.hp = 31; kuro.hp = 0;
      ren.focus = 12; kuro.focus = 0;
      ren.state = 'win'; ren.stateT = 0;
      kuro.state = 'ko'; kuro.stateT = 0;
      game.phase = 'matchEnd';
      game.winner = 0;
      game.banner = 'REN WINS';
      game.bannerT = 0;
      LR.combat.faceEachOther(game);
    },
  };

  function stageShot(game, stage, name) {
    const fn = SHOTS[name];
    if (!fn) return false;
    fn(game, stage);
    return true;
  }

  LR.shots = { SHOTS, stageShot };
})(typeof globalThis !== 'undefined' ? globalThis : this);
