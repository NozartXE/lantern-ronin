// LANTERN RONIN — audio: procedural WebAudio, no assets.
// Every sound is an oscillator or a filtered noise burst built at call time.
// The context is created on the first user gesture; until then calls are
// no-ops. M toggles mute.
(function (global) {
  'use strict';
  const LR = global.LR = global.LR || {};

  function makeAudio() {
    let ctx = null;
    let muted = false;
    let noiseBuf = null;

    function ensure() {
      if (ctx) return ctx;
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        ctx = new AC();
        const len = ctx.sampleRate * 0.25;
        noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
        const data = noiseBuf.getChannelData(0);
        for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      } catch (e) {
        ctx = null;
      }
      return ctx;
    }

    function tone(freq, dur, type, vol, slideTo) {
      if (muted) return;
      const c = ensure();
      if (!c) return;
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = type || 'sine';
      o.frequency.setValueAtTime(freq, c.currentTime);
      if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, c.currentTime + dur);
      g.gain.setValueAtTime(vol || 0.15, c.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
      o.connect(g); g.connect(c.destination);
      o.start(); o.stop(c.currentTime + dur);
    }

    function noise(dur, vol, freq) {
      if (muted) return;
      const c = ensure();
      if (!c || !noiseBuf) return;
      const src = c.createBufferSource();
      src.buffer = noiseBuf;
      const f = c.createBiquadFilter();
      f.type = 'bandpass'; f.frequency.value = freq || 1800; f.Q.value = 0.8;
      const g = c.createGain();
      g.gain.setValueAtTime(vol || 0.2, c.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
      src.connect(f); f.connect(g); g.connect(c.destination);
      src.start(); src.stop(c.currentTime + dur);
    }

    // One entry point: the game pushes events, the audio answers.
    function playEvent(ev) {
      if (!ev || muted) return;
      switch (ev.type) {
        case 'hit':
          if (ev.draw) { noise(0.22, 0.35, 900); tone(180, 0.25, 'sine', 0.3, 55); }
          else { noise(0.1, 0.22, 1400); tone(140, 0.12, 'sine', 0.2, 70); }
          break;
        case 'block':
          noise(0.07, 0.14, 2400);
          break;
        case 'parry':
          tone(1240, 0.12, 'square', 0.1, 1900);
          noise(0.06, 0.12, 3200);
          break;
        case 'draw':
          tone(220, 0.3, 'sawtooth', 0.07, 880);
          noise(0.18, 0.2, 2600);
          break;
        case 'clash':
          tone(980, 0.15, 'square', 0.12, 660);
          noise(0.12, 0.2, 2000);
          break;
        case 'clashWin':
          tone(160, 0.18, 'sine', 0.25, 60);
          break;
        case 'ko':
          tone(520, 0.5, 'sine', 0.2, 130);
          tone(392, 0.6, 'sine', 0.15, 98);
          break;
        case 'fight':
          tone(660, 0.12, 'square', 0.12);
          tone(880, 0.2, 'square', 0.12);
          break;
        case 'round':
          tone(440, 0.15, 'sine', 0.15);
          break;
        default:
          break;
      }
    }

    return {
      ensure,
      playEvent,
      toggleMute() { muted = !muted; return muted; },
      get muted() { return muted; },
    };
  }

  LR.audio = { makeAudio };
})(typeof globalThis !== 'undefined' ? globalThis : this);
