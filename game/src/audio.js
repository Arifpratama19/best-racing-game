// Synthesized audio: engine hum, skid noise, countdown beeps, finish fanfare.
// Everything is WebAudio oscillators / noise — no audio files, no network.
export function createAudio() {
  let ctx = null, engineOsc = null, engineGain = null, engineFilter = null;
  let muted = false, skidSrc = null, skidGain = null;
  function ensure() {
    if (ctx) return true;
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      engineOsc = ctx.createOscillator(); engineOsc.type = 'sawtooth'; engineOsc.frequency.value = 60;
      engineFilter = ctx.createBiquadFilter(); engineFilter.type = 'lowpass'; engineFilter.frequency.value = 500;
      engineGain = ctx.createGain(); engineGain.gain.value = 0;
      engineOsc.connect(engineFilter); engineFilter.connect(engineGain); engineGain.connect(ctx.destination);
      engineOsc.start();
      // Looping white-noise source for skids.
      const len = ctx.sampleRate * 1;
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      skidSrc = ctx.createBufferSource(); skidSrc.buffer = buf; skidSrc.loop = true;
      const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 900; bp.Q.value = 0.8;
      skidGain = ctx.createGain(); skidGain.gain.value = 0;
      skidSrc.connect(bp); bp.connect(skidGain); skidGain.connect(ctx.destination);
      skidSrc.start();
    } catch { ctx = null; return false; }
    return true;
  }
  function beep(freq, dur, when = 0, type = 'sine', vol = 0.25) {
    if (!ensure() || muted) return;
    const t = ctx.currentTime + when;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(ctx.destination); o.start(t); o.stop(t + dur + 0.05);
  }
  return {
    unlock() { if (ensure() && ctx.state === 'suspended') ctx.resume(); },
    toggleMute() { muted = !muted; if (engineGain) engineGain.gain.value = 0; return muted; },
    isMuted() { return muted; },
    engine(speed, drifting) {
      if (!ensure() || muted) return;
      if (ctx.state === 'suspended') return;
      const s = Math.abs(speed);
      engineOsc.frequency.value = 55 + s * 0.55;
      engineFilter.frequency.value = 350 + s * 2.2;
      engineGain.gain.setTargetAtTime(s > 5 ? 0.05 + Math.min(0.06, s / 6000) : 0, ctx.currentTime, 0.08);
      skidGain.gain.setTargetAtTime(drifting ? 0.09 : 0, ctx.currentTime, 0.05);
    },
    count(final) { beep(final ? 880 : 440, final ? 0.5 : 0.18, 0, 'square', 0.2); },
    boost() { beep(660, 0.12, 0, 'sawtooth', 0.12); beep(990, 0.18, 0.08, 'sawtooth', 0.12); },
    finish() { [523, 659, 784, 1047].forEach((f, i) => beep(f, 0.35, i * 0.14, 'triangle', 0.25)); },
  };
}
