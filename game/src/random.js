// LANTERN RONIN — seeded random numbers (deterministic per seed).
// Every visual that must repeat exactly (petals, stars, lantern sway) draws
// from these generators, never from Math.random, so a screenshot staged with
// ?seed=1 renders the same pixels on every run.
(function (global) {
  'use strict';

  // mulberry32: small, fast, good-enough seeded PRNG.
  function mulberry32(seed) {
    let a = seed >>> 0;
    return function next() {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function makeRng(seed) {
    const next = mulberry32(seed);
    return {
      next,
      // Float in [min, max).
      range(min, max) { return min + next() * (max - min); },
      // Integer in [min, max].
      int(min, max) { return min + Math.floor(next() * (max - min + 1)); },
      // Pick one element of an array.
      pick(arr) { return arr[Math.floor(next() * arr.length)]; },
      // True with probability p.
      chance(p) { return next() < p; },
    };
  }

  // Clamp a number into [min, max].
  function clamp(v, min, max) { return v < min ? min : v > max ? max : v; }

  // Linear interpolation.
  function lerp(a, b, t) { return a + (b - a) * t; }

  global.LR = global.LR || {};
  global.LR.random = { mulberry32, makeRng, clamp, lerp };
})(typeof globalThis !== 'undefined' ? globalThis : this);
