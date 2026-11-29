// LANTERN RONIN — input: one keyboard, two fighters.
// P1: A/D move, W jump, S crouch; F quick, G step, H heavy, V sweep,
//     B hold = charge the draw (release to cut).
// P2: arrows move/jump/crouch; K quick, L step, ; heavy, . sweep,
//     / hold = charge the draw.
// Block = hold away from the opponent; a block started within 5 frames of
// an impact is a perfect parry. Enter confirms, M mutes, P pauses.
// The per-frame shape combat.step() reads:
//   { left, right, up, down, draw, quickPressed, stepPressed,
//     heavyPressed, sweepPressed }
(function (global) {
  'use strict';
  const LR = global.LR = global.LR || {};

  const P1_KEYS = {
    left: 'KeyA', right: 'KeyD', up: 'KeyW', down: 'KeyS',
    quick: 'KeyF', step: 'KeyG', heavy: 'KeyH', sweep: 'KeyV', draw: 'KeyB',
  };
  const P2_KEYS = {
    left: 'ArrowLeft', right: 'ArrowRight', up: 'ArrowUp', down: 'ArrowDown',
    quick: 'KeyK', step: 'KeyL', heavy: 'Semicolon', sweep: 'Period', draw: 'Slash',
  };
  const GAME_KEYS = new Set([
    ...Object.values(P1_KEYS), ...Object.values(P2_KEYS),
    'Enter', 'KeyM', 'KeyP', 'Space',
  ]);

  function blankInput() {
    return {
      left: false, right: false, up: false, down: false, draw: false,
      quickPressed: false, stepPressed: false, heavyPressed: false, sweepPressed: false,
    };
  }

  function makeKeyboard() {
    const held = new Set();
    const pressed = new Set();   // edge: pressed since last frame was read
    let onKey = null;            // menu keys: (code) => void

    function keydown(e) {
      if (!GAME_KEYS.has(e.code)) return;
      e.preventDefault();
      if (!e.repeat) pressed.add(e.code);
      held.add(e.code);
      if (onKey) onKey(e.code);
    }
    function keyup(e) {
      held.delete(e.code);
    }
    if (typeof window !== 'undefined') {
      window.addEventListener('keydown', keydown);
      window.addEventListener('keyup', keyup);
    }

    function read(map) {
      const inp = blankInput();
      inp.left = held.has(map.left);
      inp.right = held.has(map.right);
      inp.up = held.has(map.up);
      inp.down = held.has(map.down);
      inp.draw = held.has(map.draw);
      inp.quickPressed = pressed.has(map.quick);
      inp.stepPressed = pressed.has(map.step);
      inp.heavyPressed = pressed.has(map.heavy);
      inp.sweepPressed = pressed.has(map.sweep);
      return inp;
    }

    function readAll() {
      const out = [read(P1_KEYS), read(P2_KEYS)];
      pressed.clear();
      return out;
    }

    return {
      held, pressed, readAll, read,
      setMenuHandler(fn) { onKey = fn; },
      // For scripted tests: press/release a key without a real keyboard.
      testDown(code) { held.add(code); pressed.add(code); },
      testUp(code) { held.delete(code); },
      testClear() { held.clear(); pressed.clear(); },
    };
  }

  LR.input = { P1_KEYS, P2_KEYS, blankInput, makeKeyboard };
})(typeof globalThis !== 'undefined' ? globalThis : this);
