// LANTERN RONIN — AI opponent: spacing, whiff-punish, draw baiting.
// One controller drives either fighter; the same input-bit shape the
// keyboard produces. Three difficulties tune reaction delay, parry chance
// and aggression. The AI never reads the opponent's exact stateT — it reads
// what a player could see: distance, the opponent's pose (state), and
// whether the opponent is charging (the visible tell).
(function (global) {
  'use strict';
  const LR = global.LR = global.LR || {};
  const clamp = LR.random.clamp;

  const DIFFS = {
    easy:   { react: 14, parry: 0.04, aggression: 0.35, drawChance: 0.10 },
    medium: { react: 8,  parry: 0.15, aggression: 0.6,  drawChance: 0.25 },
    hard:   { react: 4,  parry: 0.30, aggression: 0.85, drawChance: 0.45 },
  };

  function makeAI(diffName, seed) {
    const diff = DIFFS[diffName] || DIFFS.medium;
    const rng = LR.random.makeRng(seed || 7);
    let think = 0;                 // frames until the next decision
    let plan = null;               // { kind, until }
    let lastFoeState = '';

    function decide(game, me, foe) {
      const dist = Math.abs(me.x - foe.x);
      const dir = me.x < foe.x ? 1 : -1;   // toward the foe
      const foeCharging = foe.state === 'charge';
      const foeAttacking = foe.state === 'attack';
      const foeRecovering = foe.state === 'attack' &&
        foe.move && foe.moveT > foe.move.startup + foe.move.active;
      const foeVulnerable = foe.state === 'hitstun' || foe.state === 'down' ||
        foeRecovering || foe.state === 'blockstun';

      // 1. Punish a whiffed or blocked draw: it is the longest recovery in
      //    the game, and the punish must be immediate.
      if (foeRecovering && dist < 140) return { kind: 'punish' };
      // 2. Never walk into a charging blade: close in and punish the root,
      //    or hold ground and block if already close.
      if (foeCharging) {
        if (dist < 120) return { kind: 'block' };
        return { kind: 'approach' };
      }
      // 3. The opponent's attack is coming out: block on a read.
      if (foeAttacking && dist < 150 && rng.chance(diff.parry)) return { kind: 'block' };
      // 4. A punishable foe in quick range: take the free hit.
      if (foeVulnerable && dist < 90) return { kind: 'quick' };
      if (foeVulnerable && dist < 145) return { kind: 'step' };
      // 5. Spacing: drift to step-slash range, the mid band.
      if (dist > 150) return { kind: 'approach' };
      if (dist < 60 && rng.chance(0.3)) return { kind: 'retreat' };
      // 6. At the right range, press: usually a step-slash, sometimes a
      //    draw of our own when we hold enough focus.
      if (rng.chance(diff.aggression)) {
        if (me.focus > 40 && dist > 90 && dist < 250 && rng.chance(diff.drawChance)) {
          return { kind: 'draw' };
        }
        return rng.chance(0.55) ? { kind: 'step' } : { kind: 'quick' };
      }
      if (rng.chance(0.12)) return { kind: 'heavy' };
      return { kind: 'hold' };
    }

    function step(game, me, foe) {
      const inp = LR.input.blankInput();
      const dist = Math.abs(me.x - foe.x);
      const dir = me.x < foe.x ? 1 : -1;
      const towardKey = dir === 1 ? 'right' : 'left';
      const awayKey = dir === 1 ? 'left' : 'right';

      think--;
      if (!plan || think <= 0) {
        plan = decide(game, me, foe);
        think = diff.react + Math.floor(rng.next() * 6);
      }
      // The opponent's pose changed mid-plan: re-decide at once.
      if (foe.state !== lastFoeState && (foe.state === 'attack' || foe.state === 'charge')) {
        plan = decide(game, me, foe);
        think = diff.react;
      }
      lastFoeState = foe.state;

      switch (plan.kind) {
        case 'approach':
          inp[towardKey] = true;
          if (dist > 240 && me.onGround && rng.chance(0.05)) inp.up = true;
          break;
        case 'retreat':
          inp[awayKey] = true;
          break;
        case 'block':
          inp[awayKey] = true;
          break;
        case 'quick': inp.quickPressed = true; break;
        case 'step': inp.stepPressed = true; break;
        case 'heavy': inp.heavyPressed = true; break;
        case 'punish':
          // Closest damaging option for the distance.
          if (dist < 90) inp.quickPressed = true;
          else { inp.stepPressed = true; inp[towardKey] = true; }
          break;
        case 'draw':
          // Hold the charge while the foe is out of range; release the
          // moment they step inside the arc.
          if (me.state === 'charge') {
            inp.draw = dist > 250;
          } else if (me.focus > 0) {
            inp.draw = true;
          }
          break;
        case 'hold':
        default:
          break;
      }
      return inp;
    }

    return { diff: diffName, step };
  }

  LR.ai = { DIFFS, makeAI };
})(typeof globalThis !== 'undefined' ? globalThis : this);
