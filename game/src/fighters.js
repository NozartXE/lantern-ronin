// LANTERN RONIN — fighter data and the move table.
// Ren (white, crimson) is the quicker blade; Kuro (black, gold) hits harder.
// Both share the same frame-data skeleton so the match-up is a read, not a
// stat check: six named moves in four reach bands, plus parry and the draw.
// Frame data is in frames at 60 fps. Ranges are in pixels from the fighter's
// centre; the fighters stand ~64 px wide, so a range of 78 reaches just past
// the opponent's body at touching distance.
(function (global) {
  'use strict';
  const LR = global.LR = global.LR || {};

  // One move's frame data. kind: 'mid' | 'low' | 'air' | 'draw'.
  // lunge: px the fighter steps forward on startup. hitstop: freeze frames.
  const MOVES = {
    quick:  { id: 'quick',  name: 'Quick Slash',  startup: 6,  active: 4, recovery: 10, range: 78,  dmg: 6,  lunge: 6,  knockback: 2, hitstop: 3, kind: 'mid' },
    step:   { id: 'step',   name: 'Step-Slash',   startup: 10, active: 5, recovery: 14, range: 132, dmg: 9,  lunge: 55, knockback: 4, hitstop: 3, kind: 'mid' },
    heavy:  { id: 'heavy',  name: 'Heavy Slash',  startup: 14, active: 6, recovery: 22, range: 98,  dmg: 13, lunge: 12, knockback: 7, hitstop: 5, kind: 'mid' },
    sweep:  { id: 'sweep',  name: 'Low Sweep',    startup: 9,  active: 5, recovery: 18, range: 84,  dmg: 8,  lunge: 4,  knockback: 3, hitstop: 3, kind: 'low', knockdown: true },
    jump:   { id: 'jump',   name: 'Jump Slash',   startup: 8,  active: 6, recovery: 12, range: 88,  dmg: 10, lunge: 0,  knockback: 5, hitstop: 4, kind: 'air' },
    // The iaido draw is not a normal move: it is charged in focus.js and its
    // release is a strike with these numbers. recovery is the whiff/block
    // recovery — the commitment. On a clean hit it recovers much faster.
    draw:   { id: 'draw',   name: 'Iaido Draw',   startup: 4,  active: 6, recovery: 45, hitRecovery: 20, range: 260, dmg: 40, lunge: 0, knockback: 12, hitstop: 8, kind: 'draw' },
  };

  const FIGHTERS = [
    {
      id: 0, name: 'REN', title: 'the White Blade',
      gi: '#f2ede2', giDark: '#cfc7b4', accent: '#c8322e', accentSoft: '#e8604f',
      skin: '#e8b98a', hair: '#1c1a18', blade: '#e8ecf2',
      walkSpeed: 3.4, jumpVel: -17.8, weight: 1.0, stance: 1.18,   // wide, forward stance
      moveScale: { quick: 1.0, step: 1.0, heavy: 0.92, sweep: 1.0, jump: 1.0, draw: 1.0 },
    },
    {
      id: 1, name: 'KURO', title: 'the Black Blade',
      gi: '#23232b', giDark: '#141419', accent: '#d9a441', accentSoft: '#f0c268',
      skin: '#d9a06f', hair: '#0e0d10', blade: '#dfe6ee',
      walkSpeed: 3.0, jumpVel: -17.2, weight: 1.08, stance: 0.88,   // narrow, upright stance
      moveScale: { quick: 1.0, step: 1.0, heavy: 1.08, sweep: 1.0, jump: 1.0, draw: 1.0 },
    },
  ];

  // Damage of a move for a fighter (Kuro's heavy hits a touch harder).
  function moveDamage(fighter, move) {
    return Math.round(move.dmg * (fighter.moveScale[move.id] || 1));
  }

  LR.fighters = { MOVES, FIGHTERS, moveDamage };
})(typeof globalThis !== 'undefined' ? globalThis : this);
