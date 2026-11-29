// LANTERN RONIN — focus: the draw, the parry refund, and the clash.
// Focus is the game's one resource (0–100). It is built by fighting and
// spent, whole, on a single iaido draw. The draw is a COMMITMENT, not a
// cooldown: charging roots the fighter from frame 1 with a visible tell
// (the focus ring fills and the blade glows), and a blocked or whiffed draw
// leaves a long recovery with focus fully spent. A perfect parry refunds
// exactly 1/4 of the bar — enough to matter, never enough to make the draw
// free.
(function (global) {
  'use strict';
  const LR = global.LR = global.LR || {};
  const clamp = LR.random.clamp;

  const FOCUS = {
    MAX: 100,
    CHARGE_FRAMES: 120,        // 2 s to a full charge
    DRAW_MIN_CHARGE: 24,       // a draw released before 0.4 s is a weak cut
    DRAW_MIN_DMG: 12,          // weak (early-release) draw damage
    PARRY_REFUND: 25,          // exactly 1/4 of the bar
    HIT_GAIN: 6,               // focus gained on dealing a hit
    HURT_GAIN: 4,              // focus gained on taking a hit
    BLOCK_GAIN: 2,             // focus gained on blocking
    CLASH_LOCK_FRAMES: 60,     // 1 s blade lock
    CLASH_WIN_DMG: 12,         // free heavy hit for the clash winner
  };

  // Charge progress 0..1 from frames held.
  function chargeRatio(framesHeld) {
    return clamp(framesHeld / FOCUS.CHARGE_FRAMES, 0, 1);
  }

  // Damage of a released draw: full 40 at a full charge, scaled down for an
  // early release (never below the weak-cut floor).
  function drawDamage(fighter, framesHeld) {
    const move = LR.fighters.MOVES.draw;
    const base = LR.fighters.moveDamage(fighter, move);
    const r = chargeRatio(framesHeld);
    if (r < FOCUS.DRAW_MIN_CHARGE / FOCUS.CHARGE_FRAMES) return FOCUS.DRAW_MIN_DMG;
    return Math.round(FOCUS.DRAW_MIN_DMG + (base - FOCUS.DRAW_MIN_DMG) * r);
  }

  // Range of a released draw: the arc grows with the charge.
  function drawRange(framesHeld) {
    const move = LR.fighters.MOVES.draw;
    return Math.round(120 + (move.range - 120) * chargeRatio(framesHeld));
  }

  function addFocus(f, amount) {
    f.focus = clamp(f.focus + amount, 0, FOCUS.MAX);
  }

  function spendAllFocus(f) { f.focus = 0; }

  // Perfect parry: negates the hit and refunds 1/4 of the bar.
  function applyParryRefund(f) { addFocus(f, FOCUS.PARRY_REFUND); }

  // Clash: both attacks land on the same frame. The lock is a fixed rule —
  // no mash-off: more remaining focus wins; on a tie, more remaining health
  // wins; on a full tie, player 1 wins (deterministic, never random).
  // Returns the winner's index (0 or 1).
  function clashWinner(a, b) {
    if (a.focus !== b.focus) return a.focus > b.focus ? 0 : 1;
    if (a.hp !== b.hp) return a.hp > b.hp ? 0 : 1;
    return 0;
  }

  LR.focus = {
    FOCUS, chargeRatio, drawDamage, drawRange,
    addFocus, spendAllFocus, applyParryRefund, clashWinner,
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
