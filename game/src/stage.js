// LANTERN RONIN — the stage: a stone bridge at dusk.
// Everything scenic is built once from the seeded RNG (seed 1 for shots),
// so the same seed paints the same sky, lanterns and petals every run.
// Petals drift in update(); the layout itself never moves.
(function (global) {
  'use strict';
  const LR = global.LR = global.LR || {};

  const STAGE = {
    width: 1280, height: 800,
    horizon: 430,            // where the river meets the sky
    deckY: 640,              // the bridge deck fighters stand on
    deckTop: 632,
  };

  function buildStage(seed) {
    const rng = LR.random.makeRng(seed || 1);
    const stars = [];
    for (let i = 0; i < 90; i++) {
      stars.push({ x: rng.range(0, 1280), y: rng.range(0, 300), r: rng.range(0.6, 1.8), tw: rng.range(0, Math.PI * 2) });
    }
    // Paper lanterns hang along the bridge rails, alternating sides.
    const lanterns = [];
    for (let i = 0; i < 7; i++) {
      lanterns.push({
        x: 120 + i * 173 + rng.range(-14, 14),
        y: 470 + rng.range(-8, 8),
        r: rng.range(26, 34),
        sway: rng.range(0, Math.PI * 2),
        hue: rng.pick(['#ff9a3c', '#ffb347', '#ff7a4d']),
      });
    }
    // Drifting petals (cherry blossom), seeded positions and speeds.
    const petals = [];
    for (let i = 0; i < 42; i++) {
      petals.push({
        x: rng.range(0, 1280), y: rng.range(0, 800),
        vx: rng.range(-0.35, -0.1), vy: rng.range(0.25, 0.7),
        size: rng.range(4, 8), rot: rng.range(0, Math.PI * 2),
        spin: rng.range(-0.03, 0.03),
        pink: rng.pick(['#f6c9d8', '#f2a9c0', '#fbdfe9']),
      });
    }
    // Stone seams on the deck, seeded so the bridge reads as laid stone.
    const seams = [];
    for (let i = 0; i < 26; i++) {
      seams.push({ x: rng.range(40, 1240), y: STAGE.deckTop + rng.range(6, 120), len: rng.range(24, 70) });
    }
    return { stars, lanterns, petals, seams, t: 0 };
  }

  function updateStage(stage) {
    stage.t++;
    for (const p of stage.petals) {
      p.x += p.vx + Math.sin((stage.t + p.y) * 0.01) * 0.3;
      p.y += p.vy;
      p.rot += p.spin;
      if (p.y > 810) { p.y = -10; p.x = 1290; }
      if (p.x < -10) { p.x = 1290; p.y = 10; }
    }
  }

  LR.stage = { STAGE, buildStage, updateStage };
})(typeof globalThis !== 'undefined' ? globalThis : this);
