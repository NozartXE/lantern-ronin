// LANTERN RONIN — staged screenshots.
// Each shot builds one frozen, deterministic game state from the game's own
// code (seed 1) and stops the clock, so the PNG is the same on every run.
// The four shots are the judge's whole view: cover (draw arc + parry),
// title, the charge standoff, and the round-end winner.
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
      ren.roundsWon = 1; kuro.roundsWon = 1;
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
      LR.combat.spark(game, 690, 545, 'parry', 16);
      LR.combat.spark(game, 610, 545, 'draw', 12);
      LR.combat.floatText(game, 700, 470, 'PARRY', '#ffd76a');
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

    // 3 — the charge standoff: both rings filling, blades glowing, nobody
    // has committed yet. The read, before the cut.
    charge(game, stage) {
      baseFight(game);
      game.round = 1;
      game.timer = 47 * 60;
      const [ren, kuro] = game.fighters;
      ren.x = 480; kuro.x = 800;   // P0 fix: close-range standoff, rings + focus % do the talking
      ren.hp = 78; kuro.hp = 81;
      ren.focus = 65; kuro.focus = 70;
      ren.state = 'charge'; ren.stateT = 0; ren.chargeHeld = 84;
      kuro.state = 'charge'; kuro.stateT = 0; kuro.chargeHeld = 78;
      LR.combat.faceEachOther(game);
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
