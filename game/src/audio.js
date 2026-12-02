// Starlight Marina GP — sound: everything is synthesised with WebAudio, no
// audio files. Engine hum follows speed, the skid is filtered noise, and the
// countdown, boost and finish get their own little chimes.
export function createAudio() {
  let ctx = null;
  let engineOsc = null;
  let engineOsc2 = null;
  let engineGain = null;
  let skidGain = null;
  let muted = false;

  function ensure() {
    if (ctx) return true;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      engineOsc = ctx.createOscillator();
      engineOsc.type = 'sawtooth';
      engineOsc2 = ctx.createOscillator();
      engineOsc2.type = 'square';
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 900;
      engineGain = ctx.createGain();
      engineGain.gain.value = 0;
      engineOsc.connect(filter);
      engineOsc2.connect(filter);
      filter.connect(engineGain);
      engineGain.connect(ctx.destination);
      engineOsc.start();
      engineOsc2.start();
      const buffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;
      noise.loop = true;
      const skidFilter = ctx.createBiquadFilter();
      skidFilter.type = 'bandpass';
      skidFilter.frequency.value = 1100;
      skidGain = ctx.createGain();
      skidGain.gain.value = 0;
      noise.connect(skidFilter);
      skidFilter.connect(skidGain);
      skidGain.connect(ctx.destination);
      noise.start();
      return true;
    } catch {
      ctx = null;
      return false;
    }
  }

  function beep(freq, seconds, when = 0, type = 'sine', volume = 0.18) {
    if (!ctx || muted) return;
    try {
      const osc = ctx.createOscillator();
      osc.type = type;
      osc.frequency.value = freq;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(volume, ctx.currentTime + when);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + when + seconds);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + when);
      osc.stop(ctx.currentTime + when + seconds + 0.02);
    } catch {
      // Sound is garnish: never let it break the game.
    }
  }

  return {
    unlock() {
      if (ensure() && ctx.state === 'suspended') ctx.resume().catch(() => {});
    },
    engine(speedRatio, sliding) {
      if (!ctx || muted) return;
      try {
        const freq = 55 + speedRatio * 165;
        engineOsc.frequency.value = freq;
        engineOsc2.frequency.value = freq * 1.5 + 3;
        engineGain.gain.value = 0.045 + speedRatio * 0.05;
        skidGain.gain.value = sliding ? 0.05 : 0;
      } catch {
        // Ignore audio hiccups.
      }
    },
    count(final) {
      if (!ensure()) return;
      beep(final ? 880 : 440, 0.22, 0, 'square', 0.12);
    },
    boost() {
      if (!ensure()) return;
      beep(660, 0.1, 0, 'sine', 0.16);
      beep(990, 0.14, 0.09, 'sine', 0.16);
    },
    finish(win) {
      if (!ensure()) return;
      const notes = win ? [523, 659, 784, 1047] : [392, 494, 587];
      notes.forEach((n, i) => beep(n, 0.25, i * 0.14, 'triangle', 0.18));
    },
    toggleMute() {
      muted = !muted;
      if (ctx && engineGain) engineGain.gain.value = 0;
      return muted;
    },
    get muted() {
      return muted;
    },
  };
}
