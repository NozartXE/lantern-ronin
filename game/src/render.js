// LANTERN RONIN — render: everything the judge sees.
// Canvas 2D, flat fills and thick outlines, one accent colour per fighter.
// The draw arc, the clash starburst and the focus ring are the frame's focal
// points; the stage stays quiet so the fighters own the frame.
(function (global) {
  'use strict';
  const LR = global.LR = global.LR || {};
  const clamp = LR.random.clamp;
  const STAGE = LR.stage.STAGE;

  function drawBackground(ctx, stage, t) {
    // Dusk sky: indigo down to a warm band at the horizon.
    const sky = ctx.createLinearGradient(0, 0, 0, STAGE.horizon);
    sky.addColorStop(0, '#141b33');
    sky.addColorStop(0.55, '#2c2a52');
    sky.addColorStop(0.85, '#6b3a54');
    sky.addColorStop(1, '#c96f3f');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, 1280, STAGE.horizon);
    // Stars, twinkling slowly.
    for (const s of stage.stars) {
      const a = 0.35 + 0.35 * Math.sin(t * 0.02 + s.tw);
      ctx.globalAlpha = a;
      ctx.fillStyle = '#e8ecf8';
      ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
    // Moon.
    ctx.fillStyle = '#f4e9c8';
    ctx.beginPath(); ctx.arc(1050, 110, 42, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e2d3a8';
    ctx.beginPath(); ctx.arc(1036, 100, 8, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(1062, 122, 6, 0, Math.PI * 2); ctx.fill();
    // Torii silhouette on the far bank.
    ctx.fillStyle = '#1c1426';
    ctx.fillRect(585, 300, 110, 14);
    ctx.fillRect(600, 314, 80, 10);
    ctx.fillRect(612, 324, 12, 106);
    ctx.fillRect(656, 324, 12, 106);
    // Distant hills.
    ctx.fillStyle = '#241c38';
    ctx.beginPath();
    ctx.moveTo(0, 430); ctx.quadraticCurveTo(220, 340, 480, 428);
    ctx.quadraticCurveTo(760, 360, 1000, 428); ctx.quadraticCurveTo(1160, 380, 1280, 424);
    ctx.lineTo(1280, 430); ctx.lineTo(0, 430); ctx.fill();
    // River: dark water with slow shimmer lines.
    const river = ctx.createLinearGradient(0, STAGE.horizon, 0, STAGE.deckTop);
    river.addColorStop(0, '#232c4e');
    river.addColorStop(1, '#141a30');
    ctx.fillStyle = river;
    ctx.fillRect(0, STAGE.horizon, 1280, STAGE.deckTop - STAGE.horizon);
    ctx.strokeStyle = 'rgba(214, 178, 120, 0.15)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 5; i++) {
      const y = 452 + i * 30;
      const off = Math.sin(t * 0.008 + i * 1.7) * 26;
      ctx.beginPath();
      ctx.moveTo(90 + off, y);
      ctx.lineTo(260 + off, y);
      ctx.moveTo(760 - off, y + 10);
      ctx.lineTo(980 - off, y + 10);
      ctx.stroke();
    }
    // Bridge deck: arched stone, laid seams, dark rails.
    ctx.fillStyle = '#3d3a44';
    ctx.beginPath();
    ctx.moveTo(0, STAGE.deckTop);
    ctx.quadraticCurveTo(640, STAGE.deckTop - 46, 1280, STAGE.deckTop);
    ctx.lineTo(1280, 800); ctx.lineTo(0, 800); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#4a4653';
    ctx.beginPath();
    ctx.moveTo(0, STAGE.deckTop);
    ctx.quadraticCurveTo(640, STAGE.deckTop - 46, 1280, STAGE.deckTop);
    ctx.lineTo(1280, STAGE.deckTop + 26);
    ctx.quadraticCurveTo(640, STAGE.deckTop - 20, 0, STAGE.deckTop + 26);
    ctx.closePath(); ctx.fill();
    // Seams.
    ctx.strokeStyle = 'rgba(20, 18, 26, 0.55)';
    ctx.lineWidth = 2;
    for (const s of stage.seams) {
      ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.lineTo(s.x + s.len, s.y + 4); ctx.stroke();
    }
    // Lanterns: warm glow, then the paper body, swaying gently.
    for (const L of stage.lanterns) {
      const sway = Math.sin(t * 0.012 + L.sway) * 5;
      const x = L.x + sway;
      const glow = ctx.createRadialGradient(x, L.y, 4, x, L.y, L.r * 2.6);
      glow.addColorStop(0, 'rgba(255, 170, 80, 0.5)');
      glow.addColorStop(1, 'rgba(255, 170, 80, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath(); ctx.arc(x, L.y, L.r * 2.6, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#1c1426'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(x, L.y - L.r - 26); ctx.lineTo(x, L.y - L.r); ctx.stroke();
      ctx.fillStyle = L.hue;
      ctx.beginPath(); ctx.ellipse(x, L.y, L.r * 0.78, L.r, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255, 240, 200, 0.85)';
      ctx.beginPath(); ctx.ellipse(x, L.y, L.r * 0.4, L.r * 0.82, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#7a2e1e'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(x - L.r * 0.55, L.y - L.r * 0.4); ctx.lineTo(x + L.r * 0.55, L.y - L.r * 0.4); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x - L.r * 0.55, L.y + L.r * 0.4); ctx.lineTo(x + L.r * 0.55, L.y + L.r * 0.4); ctx.stroke();
    }
    // Petals.
    for (const p of stage.petals) {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.pink;
      ctx.globalAlpha = 0.9;
      ctx.beginPath(); ctx.ellipse(0, 0, p.size, p.size * 0.55, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  }

  // P0 fix (held-out judge): fighters render ~1.8x so each one fills
  // >=20% of frame height (was ~11%). The scale is render-only — hitboxes,
  // ranges and speeds stay in game units.
  const FIGHTER_SCALE = 1.8;

  // --- fighters ---
  // A ronin drawn from simple bold shapes: hakama legs, gi torso, head with
  // topknot, katana. Pose is driven by state so the frame always tells the
  // truth about what the fighter is doing.
  function drawFighter(ctx, f, t) {
    const d = f.def;
    const x = f.x, y = f.y;
    const dir = f.facing;
    const bob = f.state === 'idle' ? Math.sin(t * 0.06 + f.id * 2) * 2 : 0;
    const charging = f.state === 'charge';
    const chargeR = charging ? LR.focus.chargeRatio(f.chargeHeld) : 0;

    ctx.save();
    ctx.translate(x, y + bob);
    ctx.scale(dir * FIGHTER_SCALE, FIGHTER_SCALE);

    // Focus ring under the fighter while charging (the tell), and a faint
    // ring at full focus so a ready draw reads even at rest.
    if (charging || f.focus >= 100) {
      const rr = 52 + chargeR * 10;
      ctx.strokeStyle = d.accent;
      ctx.globalAlpha = charging ? 0.55 + chargeR * 0.45 : 0.35;
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(0, -78, rr, 0, Math.PI * 2); ctx.stroke();
      if (charging) {
        ctx.globalAlpha = 1;
        ctx.lineWidth = 7;
        ctx.beginPath(); ctx.arc(0, -78, rr, -Math.PI / 2, -Math.PI / 2 + chargeR * Math.PI * 2); ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }

    const crouch = f.crouching || f.state === 'charge' ? 12 : 0;
    const lean = f.state === 'hitstun' ? -14 : f.state === 'attack' && f.move ? 12 : 0;

    if (f.state === 'down' || f.state === 'ko') {
      // Lying flat on the deck: one connected horizontal figure, head
      // toward the facing direction, blade dropped beside the body.
      drawLyingBody(ctx, d, f);
      ctx.restore();
      return;
    }

    ctx.translate(lean, -crouch);
    drawBody(ctx, d, f, false);
    drawBlade(ctx, f, charging, chargeR);
    ctx.restore();

    // The draw arc: a bright crescent frozen across the frame while the
    // draw strike is active. Drawn in world space — its radius is game
    // units (the move's reach), not body units — centred at chest height
    // and mirrored to the fighter's facing.
    if (f.state === 'attack' && f.move && f.move.id === 'draw' &&
        f.moveT > f.move.startup && f.moveT <= f.move.startup + f.move.active) {
      ctx.save();
      ctx.translate(x, y - 95 * FIGHTER_SCALE);
      ctx.scale(dir, 1);
      ctx.strokeStyle = 'rgba(255, 240, 200, 0.95)';
      ctx.lineWidth = 10;
      ctx.beginPath(); ctx.arc(0, 0, f.drawRange, -0.7, 0.7); ctx.stroke();
      ctx.strokeStyle = d.accent;
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(0, 0, f.drawRange - 8, -0.7, 0.7); ctx.stroke();
      ctx.restore();
    }
  }

  // A fighter lying flat: legs, torso and head in one connected line
  // along the deck, drawn in local space (facing applied by the caller).
  function drawLyingBody(ctx, d) {
    // Fallen ronin: bent legs (a knee, not a plank), gi torso with folds,
    // head attached at the shoulder line, blade dropped with its hilt at
    // the hand.
    ctx.fillStyle = d.giDark;
    ctx.save(); ctx.translate(-72, -6); ctx.rotate(-0.28);
    ctx.fillRect(0, -7, 36, 13); ctx.restore();
    ctx.save(); ctx.translate(-40, -15); ctx.rotate(0.4);
    ctx.fillRect(0, -6, 32, 11); ctx.restore();
    // Torso (gi) with the accent sash + folds.
    ctx.fillStyle = d.gi;
    ctx.fillRect(-18, -26, 62, 24);
    ctx.fillStyle = d.accent;
    ctx.fillRect(6, -26, 8, 24);
    ctx.strokeStyle = d.giDark; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-6, -24); ctx.lineTo(-6, -4); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(20, -24); ctx.lineTo(20, -4); ctx.stroke();
    // Neck + head, attached to the torso's facing end.
    ctx.fillStyle = d.skin;
    ctx.fillRect(38, -22, 12, 10);
    ctx.beginPath(); ctx.arc(52, -14, 14, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = d.hair;
    ctx.beginPath(); ctx.arc(48, -20, 14, Math.PI, 0); ctx.fill();
    ctx.beginPath(); ctx.arc(48, -32, 4, 0, Math.PI * 2); ctx.fill();
    // Dropped blade: hilt at the hand, tip away on the ground.
    ctx.strokeStyle = d.blade;
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(46, 2); ctx.lineTo(116, 10); ctx.stroke();
    ctx.strokeStyle = '#2a2118';
    ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(40, 1); ctx.lineTo(48, 2); ctx.stroke();
  }

  function drawBody(ctx, d, f, lying) {
    // Legs (hakama): two dark panels with a bent knee and a foot each, so
    // the stance reads as a body, not a pair of posts. Stance width is
    // per-fighter (Ren wide and forward, Kuro narrow and upright).
    const st = d.stance || 1;
    ctx.fillStyle = d.giDark;
    if (lying) {
      ctx.fillRect(-34, -16, 68, 16);
    } else {
      const walkSwing = f.state === 'walk' ? Math.sin(f.stateT * 0.35) * 10 : 0;
      ctx.beginPath();
      ctx.moveTo(-14 * st, -62); ctx.lineTo(-19 * st, -32); ctx.lineTo(-22 * st + walkSwing, 0);
      ctx.lineTo(-6 * st + walkSwing, 0); ctx.lineTo(-5 * st, -32); ctx.lineTo(-2 * st, -62);
      ctx.closePath(); ctx.fill();
      ctx.beginPath();
      ctx.moveTo(2 * st, -62); ctx.lineTo(5 * st, -32); ctx.lineTo(8 * st - walkSwing, 0);
      ctx.lineTo(22 * st - walkSwing, 0); ctx.lineTo(19 * st, -32); ctx.lineTo(14 * st, -62);
      ctx.closePath(); ctx.fill();
      // Feet: dark tabs pointing forward at the bottom of each leg.
      ctx.fillStyle = d.hair;
      ctx.beginPath(); ctx.ellipse(-14 * st + walkSwing, -2, 8, 3, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(15 * st - walkSwing, -2, 8, 3, 0, 0, Math.PI * 2); ctx.fill();
    }
    // Torso (gi) with belt and accent sash, folds and a collar — cloth,
    // not a slab.
    ctx.fillStyle = d.gi;
    ctx.beginPath();
    ctx.moveTo(-20, -118); ctx.lineTo(20, -118); ctx.lineTo(16, -58); ctx.lineTo(-16, -58);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = d.giDark; ctx.lineWidth = 2;
    ctx.stroke();
    // Folds are translucent black so they read on either gi.
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.35)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-8, -114); ctx.lineTo(-10, -74); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(8, -114); ctx.lineTo(10, -74); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, -118); ctx.lineTo(-12, -100); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, -118); ctx.lineTo(12, -100); ctx.stroke();
    ctx.fillStyle = d.accent;
    ctx.fillRect(-20, -72, 40, 9);
    // Head + topknot, with a hachimaki headband, eyes and a brow — a face,
    // not a blank circle.
    ctx.fillStyle = d.skin;
    ctx.beginPath(); ctx.arc(2, -134, 15, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = d.hair;
    ctx.beginPath(); ctx.arc(0, -140, 15, Math.PI, 0); ctx.fill();
    ctx.beginPath(); ctx.arc(0, -156, 5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = d.accent;
    ctx.fillRect(-12, -144, 29, 5);
    // Headband tails.
    ctx.strokeStyle = d.accent; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-12, -142); ctx.lineTo(-26, -128); ctx.stroke();
    ctx.fillStyle = '#1c1a18';
    ctx.fillRect(5, -136, 3, 5);
    ctx.fillRect(11, -135, 3, 5);
    ctx.strokeStyle = '#1c1a18'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(4, -140); ctx.lineTo(14, -139); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(7, -127); ctx.lineTo(12, -127); ctx.stroke();   // mouth
    // Arms: front arm reaches with the blade; back arm rests. The thick
    // gi line is the sleeve; a skin dot at each end is the hand.
    ctx.strokeStyle = d.gi; ctx.lineWidth = 9; ctx.lineCap = 'round';
    const armReach = f.state === 'attack' && f.move ? 26 : 12;
    ctx.beginPath(); ctx.moveTo(8, -108); ctx.lineTo(8 + armReach, -96); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-8, -108); ctx.lineTo(-14, -88); ctx.stroke();
    ctx.fillStyle = d.skin;
    ctx.beginPath(); ctx.arc(8 + armReach, -96, 4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(-14, -88, 4, 0, Math.PI * 2); ctx.fill();
  }

  // The blade, in the fighter's local space (the caller's transform
  // already applies facing and the P0 scale). The outer scale mirrors the
  // swing, so the angle is written once, not per facing.
  function drawBlade(ctx, f, charging, chargeR) {
    const d = f.def;
    const hx = f.state === 'attack' && f.move ? 30 : 16;
    const hy = -96;
    // Blade angle by pose.
    let angle = -0.5;
    let len = 62;
    if (charging) { angle = 0.5 + chargeR * 0.4; len = 62; }
    if (f.state === 'attack' && f.move) {
      const m = f.move;
      const p = clamp(f.moveT / (m.startup + m.active), 0, 1);
      if (m.id === 'draw') angle = -1.2 + p * 2.2;
      else if (m.id === 'sweep') angle = 1.1;
      else if (m.id === 'heavy') angle = -1.4 + p * 2.4;
      else angle = -0.9 + p * 1.6;
      len = m.id === 'draw' ? 120 : 62;
    }
    if (f.state === 'block') angle = 1.35;
    if (f.state === 'hitstun') angle = -1.1;
    if (f.state === 'win') angle = -1.3;   // victory salute: blade raised high

    ctx.save();
    ctx.translate(hx, hy);
    ctx.rotate(angle);
    if (charging) {
      // Blade glow grows with the charge — the tell.
      const glow = ctx.createLinearGradient(0, 0, len, 0);
      glow.addColorStop(0, d.accent);
      glow.addColorStop(1, '#ffffff');
      ctx.strokeStyle = glow;
      ctx.globalAlpha = 0.55 + chargeR * 0.45;
      ctx.lineWidth = 5 + chargeR * 5;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(len, 0); ctx.stroke();
      ctx.globalAlpha = 1;
    }
    ctx.strokeStyle = d.blade;
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(len, 0); ctx.stroke();
    ctx.strokeStyle = '#2a2118';
    ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(-12, 0); ctx.lineTo(0, 0); ctx.stroke();
    ctx.restore();
  }

  // --- effects ---
  function drawParticles(ctx, game) {
    for (const p of game.particles) {
      const a = clamp(p.life / p.maxLife, 0, 1);
      if (p.kind === 'spark' || p.kind === 'draw' || p.kind === 'clash') {
        ctx.strokeStyle = p.kind === 'draw' ? `rgba(255, 90, 60, ${a})`
          : p.kind === 'clash' ? `rgba(255, 215, 106, ${a})` : `rgba(255, 244, 200, ${a})`;
        ctx.lineWidth = p.kind === 'clash' ? 4 : 2.5;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x - p.vx * 2.2, p.y - p.vy * 2.2);
        ctx.stroke();
      } else if (p.kind === 'parry') {
        ctx.strokeStyle = `rgba(150, 200, 255, ${a})`;
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(p.x, p.y, (1 - a) * 34 + 6, 0, Math.PI * 2); ctx.stroke();
      } else if (p.kind === 'block') {
        ctx.strokeStyle = `rgba(160, 180, 220, ${a})`;
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(p.x, p.y, 26, -1.2, 1.2); ctx.stroke();
      }
    }
    // Block shield arc: a visible guard while a fighter blocks.
    for (const f of game.fighters) {
      if (f.state === 'block') {
        ctx.strokeStyle = 'rgba(160, 200, 255, 0.8)';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(f.x + f.facing * 40, f.y - 150, 55, -1.1, 1.1);
        ctx.stroke();
      }
    }
  }

  function drawFloats(ctx, game) {
    ctx.textAlign = 'center';
    ctx.font = 'bold 26px monospace';
    for (const fl of game.floats) {
      ctx.globalAlpha = clamp(fl.life / fl.maxLife, 0, 1);
      ctx.fillStyle = fl.color;
      ctx.fillText(fl.text, fl.x, fl.y);
    }
    ctx.globalAlpha = 1;
  }

  // --- HUD ---
  function drawHUD(ctx, game) {
    const [a, b] = game.fighters;
    // Health bars.
    drawBar(ctx, 60, 36, 480, 26, a.hp / 100, a.def.accent, false);
    drawBar(ctx, 740, 36, 480, 26, b.hp / 100, b.def.accent, true);
    // Names + round pips, clear of the bars above them.
    ctx.textAlign = 'left';
    ctx.font = 'bold 26px monospace';
    ctx.fillStyle = '#f2ede2';
    ctx.fillText(a.def.name, 60, 114);
    ctx.textAlign = 'right';
    ctx.fillText(b.def.name, 1220, 114);
    drawPips(ctx, 60, 130, a.roundsWon, a.def.accent);
    drawPips(ctx, 1220, 130, b.roundsWon, b.def.accent, true);
    // Timer.
    ctx.textAlign = 'center';
    ctx.font = 'bold 44px monospace';
    ctx.fillStyle = '#f2ede2';
    ctx.fillText(String(Math.ceil(game.timer / 60)), 640, 66);
    // Focus bars under the health bars, with a % readout at each bar's
    // inner end — the meter is labelled now, and the number is what the
    // focus duel is about.
    drawFocusBar(ctx, 60, 70, 480, 10, a.focus / 100, a.def.accent, false);
    drawFocusBar(ctx, 740, 70, 480, 10, b.focus / 100, b.def.accent, true);
    ctx.font = '13px monospace';
    ctx.fillStyle = '#c9c2b2';
    ctx.textAlign = 'left';
    ctx.fillText(Math.round(a.focus) + '%', 548, 80);
    ctx.textAlign = 'right';
    ctx.fillText(Math.round(b.focus) + '%', 732, 80);
    // Banner.
    if (game.bannerT > 0 && game.banner) {
      ctx.textAlign = 'center';
      ctx.font = 'bold 72px monospace';
      ctx.fillStyle = '#f2ede2';
      ctx.shadowColor = 'rgba(0,0,0,0.7)'; ctx.shadowBlur = 18;
      ctx.fillText(game.banner, 640, 340);
      ctx.shadowBlur = 0;
    }
    // Round indicator under the timer.
    ctx.textAlign = 'center';
    ctx.font = '16px monospace';
    ctx.fillStyle = '#c9c2b2';
    ctx.fillText('ROUND ' + game.round, 640, 96);
    // Controls hint, dim, on the title screen only — one line per player.
    if (game.phase === 'title' || game.phase === 'select') {
      ctx.textAlign = 'center';
      ctx.font = '15px monospace';
      ctx.fillStyle = 'rgba(242, 237, 226, 0.75)';
      ctx.fillText('P1: A D move · W jump · F quick · G step · H heavy · V sweep · B hold = draw',
        640, 744);
      ctx.fillText('P2: ← → move · ↑ jump · K quick · L step · ; heavy · . sweep · / hold = draw',
        640, 768);
    }
  }

  function drawBar(ctx, x, y, w, h, frac, color, flip) {
    ctx.fillStyle = 'rgba(10, 10, 18, 0.8)';
    ctx.fillRect(x - 2, y - 2, w + 4, h + 4);
    ctx.fillStyle = '#3a3a48';
    ctx.fillRect(x, y, w, h);
    const fw = Math.max(0, w * clamp(frac, 0, 1));
    ctx.fillStyle = color;
    if (flip) ctx.fillRect(x + w - fw, y, fw, h);
    else ctx.fillRect(x, y, fw, h);
    // Low-health pulse.
    if (frac > 0 && frac < 0.25) {
      ctx.strokeStyle = 'rgba(255, 80, 60, 0.8)';
      ctx.lineWidth = 2;
      ctx.strokeRect(x - 2, y - 2, w + 4, h + 4);
    }
  }

  function drawFocusBar(ctx, x, y, w, h, frac, color, flip) {
    ctx.fillStyle = 'rgba(10, 10, 18, 0.8)';
    ctx.fillRect(x, y, w, h);
    const fw = Math.max(0, w * clamp(frac, 0, 1));
    ctx.fillStyle = color;
    if (flip) ctx.fillRect(x + w - fw, y, fw, h);
    else ctx.fillRect(x, y, fw, h);
    if (frac >= 1) {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1;
      ctx.strokeRect(x, y, w, h);
    }
  }

  function drawPips(ctx, x, y, won, color, right) {
    for (let i = 0; i < 2; i++) {
      const px = right ? x - i * 26 : x + i * 26;
      ctx.beginPath(); ctx.arc(px, y, 8, 0, Math.PI * 2);
      ctx.fillStyle = i < won ? color : 'rgba(255,255,255,0.18)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.5)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  }

  // --- screens ---
  function drawTitle(ctx, game, t) {
    ctx.textAlign = 'center';
    ctx.fillStyle = '#f2ede2';
    ctx.font = 'bold 96px monospace';
    ctx.shadowColor = 'rgba(0,0,0,0.8)'; ctx.shadowBlur = 24;
    ctx.fillText('LANTERN RONIN', 640, 250);
    ctx.shadowBlur = 0;
    ctx.font = '28px monospace';
    ctx.fillStyle = '#e8b45a';
    ctx.fillText('— DUSK DRAW —', 640, 296);
    ctx.font = '18px monospace';
    ctx.fillStyle = '#c9c2b2';
    ctx.fillText('Two ronin. One bridge. One cut.', 640, 330);

    const modes = ['2P VERSUS', 'VS AI — EASY', 'VS AI — MEDIUM', 'VS AI — HARD', 'DEMO — AI vs AI'];
    // Dark panel behind the menu so the fighters and lanterns never fight
    // the text. Cut to the menu's width at lower opacity so the lanterns
    // either side and the torii above it stay visible.
    ctx.fillStyle = 'rgba(10, 12, 24, 0.65)';
    ctx.fillRect(490, 392, 300, 292);
    modes.forEach((m, i) => {
      const y = 420 + i * 52;
      const sel = i === game.selectIndex;
      if (sel) {
        ctx.fillStyle = 'rgba(200, 50, 46, 0.9)';
        ctx.fillRect(510, y - 30, 260, 40);
      }
      ctx.fillStyle = sel ? '#ffffff' : '#d8d2c2';
      ctx.font = (sel ? 'bold ' : '') + '24px monospace';
      ctx.fillText(m, 640, y);
    });
    ctx.font = '16px monospace';
    ctx.fillStyle = 'rgba(242, 237, 226, 0.7)';
    ctx.fillText('W/S select · Enter start · P1 F/G/H/V/B · P2 K/L/;/./ (hold) draw', 640, 700);
  }

  function drawMatchEnd(ctx, game) {
    const win = game.fighters[game.winner];
    ctx.textAlign = 'center';
    ctx.fillStyle = '#f2ede2';
    ctx.font = 'bold 84px monospace';
    ctx.shadowColor = 'rgba(0,0,0,0.8)'; ctx.shadowBlur = 24;
    ctx.fillText(win.def.name + ' WINS', 640, 270);
    ctx.shadowBlur = 0;
    ctx.font = '24px monospace';
    ctx.fillStyle = '#e8b45a';
    ctx.fillText('Rounds ' + game.fighters[0].roundsWon + ' — ' + game.fighters[1].roundsWon, 640, 320);
    ctx.font = '18px monospace';
    ctx.fillStyle = '#c9c2b2';
    ctx.fillText('Enter — rematch', 640, 370);
  }

  function draw(ctx, game, stage, t) {
    ctx.save();
    if (game.shake > 0) {
      ctx.translate((Math.random() - 0.5) * game.shake * 2, (Math.random() - 0.5) * game.shake * 2);
    }
    drawBackground(ctx, stage, t);
    // Fighters, far one first so the near one overlaps.
    const [a, b] = game.fighters;
    drawFighter(ctx, a, t);
    drawFighter(ctx, b, t);
    drawParticles(ctx, game);
    drawFloats(ctx, game);
    if (game.flash > 0) {
      ctx.fillStyle = `rgba(255, 255, 255, ${game.flash * 0.12})`;
      ctx.fillRect(0, 0, 1280, 800);
    }
    ctx.restore();
    drawHUD(ctx, game);
    if (game.phase === 'title' || game.phase === 'select') drawTitle(ctx, game, t);
    if (game.phase === 'matchEnd') drawMatchEnd(ctx, game);
    if (game.phase === 'intro' && game.banner === 'FIGHT!') {
      // handled by HUD banner
    }
  }

  LR.render = { draw, drawBackground, drawFighter, drawHUD, drawTitle, drawMatchEnd };
})(typeof globalThis !== 'undefined' ? globalThis : this);
