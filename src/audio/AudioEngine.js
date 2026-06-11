import gsap from 'gsap';

/**
 * AudioEngine — fully procedural Web Audio soundscape. No asset files.
 *
 * - Loads MUTED. The AudioContext is only created/resumed from the user's
 *   SOUND toggle click, respecting browser autoplay policy.
 * - Ambient: a looping atmospheric drone (detuned sub oscillators + filtered
 *   noise air, slowly modulated by an LFO).
 * - SFX: high-frequency hover "tick", sub-bass "whoosh" for the zoom flight.
 * - Ducking: GSAP tweens the ambient gain to 20% while the reading pane is
 *   open and restores it on "Back to Grid".
 *
 * Transient SFX nodes are created per-play, stopped, disconnected in their
 * `onended` handlers, and garbage collected — no node leaks.
 */

const AMBIENT_LEVEL = 0.5;
const DUCK_RATIO = 0.2;

export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.enabled = false;
    this.ducked = false;
    this.masterGain = null;
    this.ambientGain = null;
    this.sfxGain = null;
    this.ambientNodes = []; // long-lived ambient graph for teardown
    this.noiseBuffer = null;
    this.duckTween = null;
  }

  /** Toggle from the UI button. Returns the new enabled state. */
  toggle() {
    if (!this.enabled) {
      this.#enable();
    } else {
      this.#disable();
    }
    return this.enabled;
  }

  #enable() {
    if (!this.ctx) {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      this.#buildGraph();
      this.#startAmbient();
      // Honor a duck state set before audio was ever enabled.
      if (this.ducked) this.ambientGain.gain.value = AMBIENT_LEVEL * DUCK_RATIO;
    }
    this.ctx.resume();
    this.enabled = true;

    // Fade master in from silence.
    this.masterGain.gain.cancelScheduledValues(this.ctx.currentTime);
    gsap.to(this.masterGain.gain, { value: 1, duration: 1.2, ease: 'power2.out' });
  }

  #disable() {
    if (!this.ctx) return;
    this.enabled = false;
    gsap.to(this.masterGain.gain, {
      value: 0,
      duration: 0.5,
      ease: 'power2.in',
      onComplete: () => this.ctx?.suspend(),
    });
  }

  #buildGraph() {
    const ctx = this.ctx;
    this.masterGain = ctx.createGain();
    this.masterGain.gain.value = 0;
    this.masterGain.connect(ctx.destination);

    this.ambientGain = ctx.createGain();
    this.ambientGain.gain.value = AMBIENT_LEVEL;
    this.ambientGain.connect(this.masterGain);

    this.sfxGain = ctx.createGain();
    this.sfxGain.gain.value = 0.9;
    this.sfxGain.connect(this.masterGain);

    // Shared 2-second noise loop buffer for air + whooshes.
    const len = ctx.sampleRate * 2;
    this.noiseBuffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = this.noiseBuffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  }

  /** Looping atmospheric bed: two detuned subs + airy band-passed noise + LFO. */
  #startAmbient() {
    const ctx = this.ctx;

    const droneFilter = ctx.createBiquadFilter();
    droneFilter.type = 'lowpass';
    droneFilter.frequency.value = 320;
    droneFilter.Q.value = 0.7;
    droneFilter.connect(this.ambientGain);

    const oscA = ctx.createOscillator();
    oscA.type = 'sine';
    oscA.frequency.value = 55; // A1 sub
    const gainA = ctx.createGain();
    gainA.gain.value = 0.22;
    oscA.connect(gainA).connect(droneFilter);

    const oscB = ctx.createOscillator();
    oscB.type = 'sine';
    oscB.frequency.value = 82.5; // perfect fifth, slightly detuned
    oscB.detune.value = 6;
    const gainB = ctx.createGain();
    gainB.gain.value = 0.12;
    oscB.connect(gainB).connect(droneFilter);

    const oscC = ctx.createOscillator();
    oscC.type = 'triangle';
    oscC.frequency.value = 110;
    oscC.detune.value = -4;
    const gainC = ctx.createGain();
    gainC.gain.value = 0.05;
    oscC.connect(gainC).connect(droneFilter);

    // Airy texture: looped noise through a narrow bandpass.
    const air = ctx.createBufferSource();
    air.buffer = this.noiseBuffer;
    air.loop = true;
    const airFilter = ctx.createBiquadFilter();
    airFilter.type = 'bandpass';
    airFilter.frequency.value = 900;
    airFilter.Q.value = 1.6;
    const airGain = ctx.createGain();
    airGain.gain.value = 0.018;
    air.connect(airFilter).connect(airGain).connect(this.ambientGain);

    // Slow LFO breathes the drone filter open and closed (~40s cycle).
    const lfo = ctx.createOscillator();
    lfo.type = 'sine';
    lfo.frequency.value = 0.025;
    const lfoDepth = ctx.createGain();
    lfoDepth.gain.value = 140;
    lfo.connect(lfoDepth).connect(droneFilter.frequency);

    [oscA, oscB, oscC, air, lfo].forEach((n) => n.start());
    this.ambientNodes.push(
      oscA, oscB, oscC, air, lfo,
      gainA, gainB, gainC, droneFilter, airFilter, airGain, lfoDepth,
    );
  }

  /** Subtle high-frequency tick on card hover. */
  playTick() {
    if (!this.enabled || !this.ctx) return;
    const ctx = this.ctx;
    const t = ctx.currentTime;

    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(2600, t);
    osc.frequency.exponentialRampToValueAtTime(1900, t + 0.045);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.05, t + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.06);

    osc.connect(gain).connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.08);
    osc.onended = () => {
      osc.disconnect();
      gain.disconnect();
    };
  }

  /** Sub-bass sweep + filtered noise rush for the zoom-to-fill flight. */
  playWhoosh(reverse = false) {
    if (!this.enabled || !this.ctx) return;
    const ctx = this.ctx;
    const t = ctx.currentTime;
    const dur = 1.3;

    // Noise rush with a sweeping lowpass.
    const noise = ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    noise.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.Q.value = 1.1;
    if (reverse) {
      filter.frequency.setValueAtTime(2400, t);
      filter.frequency.exponentialRampToValueAtTime(140, t + dur);
    } else {
      filter.frequency.setValueAtTime(140, t);
      filter.frequency.exponentialRampToValueAtTime(2400, t + dur * 0.6);
      filter.frequency.exponentialRampToValueAtTime(180, t + dur);
    }
    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(0.0001, t);
    noiseGain.gain.exponentialRampToValueAtTime(0.16, t + dur * 0.45);
    noiseGain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    noise.connect(filter).connect(noiseGain).connect(this.sfxGain);

    // Sub-bass body sweeping downward.
    const sub = ctx.createOscillator();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(reverse ? 36 : 90, t);
    sub.frequency.exponentialRampToValueAtTime(reverse ? 80 : 32, t + dur);
    const subGain = ctx.createGain();
    subGain.gain.setValueAtTime(0.0001, t);
    subGain.gain.exponentialRampToValueAtTime(0.2, t + dur * 0.35);
    subGain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    sub.connect(subGain).connect(this.sfxGain);

    noise.start(t);
    noise.stop(t + dur + 0.05);
    sub.start(t);
    sub.stop(t + dur + 0.05);
    noise.onended = () => {
      noise.disconnect();
      filter.disconnect();
      noiseGain.disconnect();
    };
    sub.onended = () => {
      sub.disconnect();
      subGain.disconnect();
    };
  }

  /** GSAP volume ducking while the reading pane is open. */
  duck(active) {
    this.ducked = active;
    if (!this.ctx) return; // remembered state applies once audio is enabled
    this.duckTween?.kill();
    this.duckTween = gsap.to(this.ambientGain.gain, {
      value: active ? AMBIENT_LEVEL * DUCK_RATIO : AMBIENT_LEVEL,
      duration: 1.0,
      ease: 'power2.inOut',
    });
  }

  dispose() {
    this.duckTween?.kill();
    for (const n of this.ambientNodes) {
      try {
        n.stop?.();
      } catch {
        /* already stopped */
      }
      n.disconnect?.();
    }
    this.ambientNodes.length = 0;
    this.ctx?.close();
    this.ctx = null;
    this.enabled = false;
  }
}
