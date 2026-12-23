// src/game/managers/AudioManager.js — Pure WebAudio synth engine (BGM + event-driven SFX)

export const BUS = Object.freeze({
  BGM: 'bgm',
  SFX_COMBAT: 'sfx_combat',
  SFX_UI: 'sfx_ui',
});

const MAX_PROCESSED_KEYS = 1024;
const SFX_THROTTLE_TICKS = 3;
const MASTER_DEFAULT_GAIN = 0.6;
const BGM_BPM = 120;
const BGM_STEP_MS = ((60 / BGM_BPM) * 1000) / 4; // 125 ms per 16th note
const BGM_BASS_NOTES = Object.freeze([
  55, 55, 65.4, 55,
  55, 55, 49, 55,
  55, 55, 65.4, 55,
  55, 55, 73.4, 55,
]);

export class AudioManager {
  constructor({
    platformMuted = () => false,
    audioContextFactory = null,
  } = {}) {
    this.platformMuted =
      typeof platformMuted === 'function' ? platformMuted : () => Boolean(platformMuted);
    this.audioContextFactory = audioContextFactory;

    this.userMuted = false;
    this.audioCtx = null;
    this.masterGain = null;
    this.buses = {
      [BUS.BGM]: null,
      [BUS.SFX_COMBAT]: null,
      [BUS.SFX_UI]: null,
    };
    this._busGains = {
      [BUS.BGM]: 0.4,
      [BUS.SFX_COMBAT]: 0.8,
      [BUS.SFX_UI]: 0.6,
    };

    this.bgmTimer = null;
    this.bgmTrack = null;
    this.bgmStep = 0;

    this.processedKeys = new Set();
    this.sfxLastTick = new Map();

    this._wasPaused = false;
    this._resumeBgmOnResume = false;
    this._disabled = false;
    this._warned = false;
    this._jitterState = 0x9e3779b9;
  }

  _warnOnce(err) {
    if (!this._warned) {
      this._warned = true;
      if (typeof console !== 'undefined' && typeof console.warn === 'function') {
        console.warn('[AudioManager] Audio disabled due to error:', err);
      }
    }
    this._disabled = true;
    this.stopBgm();
  }

  _nextJitter(range = 0.06) {
    // Deterministic LCG for ±6% pitch jitter without touching Math.random
    this._jitterState = (Math.imul(this._jitterState, 1664525) + 1013904223) >>> 0;
    const u = this._jitterState / 4294967296;
    return 1 + (u * 2 - 1) * range;
  }

  _syncMasterGain() {
    if (!this.masterGain) return;
    this.masterGain.gain.value = this.isEffectivelyMuted() ? 0 : MASTER_DEFAULT_GAIN;
  }

  _setupBuses(ctx) {
    const master = ctx.createGain();
    master.gain.value = this.isEffectivelyMuted() ? 0 : MASTER_DEFAULT_GAIN;
    master.connect(ctx.destination);
    this.masterGain = master;

    for (const busKey of Object.values(BUS)) {
      const g = ctx.createGain();
      g.gain.value = this._busGains[busKey];
      g.connect(master);
      this.buses[busKey] = g;
    }
  }

  async unlock() {
    if (this._disabled) return;

    if (!this.audioCtx) {
      let ctx = null;
      try {
        if (typeof this.audioContextFactory === 'function') {
          ctx = this.audioContextFactory();
        } else if (typeof window !== 'undefined') {
          const Ctor = window.AudioContext || window.webkitAudioContext;
          if (Ctor) ctx = new Ctor();
        }
      } catch (err) {
        this._warnOnce(err);
        this.audioCtx = null;
        return;
      }

      if (!ctx) {
        this.audioCtx = null;
        return;
      }

      try {
        this.audioCtx = ctx;
        this._setupBuses(ctx);
      } catch (err) {
        this.audioCtx = null;
        this._warnOnce(err);
        return;
      }
    }

    if (this.audioCtx && this.audioCtx.state === 'suspended' && typeof this.audioCtx.resume === 'function') {
      try {
        await this.audioCtx.resume();
      } catch (err) {
        this._warnOnce(err);
      }
    }
  }

  isEffectivelyMuted() {
    return Boolean(this.userMuted || this.platformMuted());
  }

  setUserMuted(muted) {
    this.userMuted = Boolean(muted);
    this._syncMasterGain();
  }

  setBusGain(bus, value) {
    if (!(bus in this._busGains)) return;
    const num = Number(value);
    const clamped = Number.isFinite(num) ? Math.max(0, Math.min(1, num)) : 0;
    this._busGains[bus] = clamped;
    if (this.buses[bus]) {
      this.buses[bus].gain.value = clamped;
    }
  }

  resetEvents() {
    this.processedKeys.clear();
    this.sfxLastTick.clear();
  }

  _rememberKey(key) {
    this.processedKeys.add(key);
    if (this.processedKeys.size > MAX_PROCESSED_KEYS) {
      const oldest = this.processedKeys.values().next().value;
      this.processedKeys.delete(oldest);
    }
  }

  _canPlay() {
    if (this._disabled || !this.audioCtx) return false;
    if (this.isEffectivelyMuted()) return false;
    if (this.audioCtx.state !== 'running') return false;
    this._syncMasterGain();
    return true;
  }

  _playTone({
    bus = BUS.SFX_COMBAT,
    type = 'sine',
    startFreq = 440,
    endFreq = startFreq,
    duration = 0.1,
    volume = 0.25,
    delay = 0,
    filterFreq = null,
  }) {
    const ctx = this.audioCtx;
    const dest = this.buses[bus];
    if (!ctx || !dest) return;

    const now = (ctx.currentTime || 0) + delay;
    const osc = ctx.createOscillator();
    const env = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(startFreq, now);
    if (endFreq !== startFreq) {
      osc.frequency.linearRampToValueAtTime(endFreq, now + duration);
    }

    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(volume, now + Math.min(0.008, duration * 0.2));
    env.gain.linearRampToValueAtTime(0.0001, now + duration);

    if (filterFreq !== null && typeof ctx.createBiquadFilter === 'function') {
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(filterFreq, now);
      osc.connect(filter);
      filter.connect(env);
    } else {
      osc.connect(env);
    }

    env.connect(dest);
    osc.start(now);
    osc.stop(now + duration + 0.01);
  }

  _playNoise({
    bus = BUS.SFX_COMBAT,
    duration = 0.04,
    volume = 0.12,
    filterFreq = 1800,
    filterType = 'highpass',
    delay = 0,
  }) {
    const ctx = this.audioCtx;
    const dest = this.buses[bus];
    if (!ctx || !dest || typeof ctx.createBuffer !== 'function' || typeof ctx.createBufferSource !== 'function') {
      return;
    }

    const now = (ctx.currentTime || 0) + delay;
    const sampleRate = ctx.sampleRate || 44100;
    const length = Math.max(1, Math.floor(sampleRate * duration));
    const buffer = ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    let seed = this._jitterState || 1;
    for (let i = 0; i < length; i++) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      data[i] = (seed / 4294967296) * 2 - 1;
    }
    this._jitterState = seed;

    const src = ctx.createBufferSource();
    src.buffer = buffer;

    const env = ctx.createGain();
    env.gain.setValueAtTime(volume, now);
    env.gain.linearRampToValueAtTime(0.0001, now + duration);

    if (typeof ctx.createBiquadFilter === 'function') {
      const filter = ctx.createBiquadFilter();
      filter.type = filterType;
      filter.frequency.setValueAtTime(filterFreq, now);
      src.connect(filter);
      filter.connect(env);
    } else {
      src.connect(env);
    }

    env.connect(dest);
    src.start(now);
    src.stop(now + duration + 0.01);
  }

  playEvent(world, event) {
    if (!event || !this._canPlay()) return;

    const tick =
      typeof world?.tick === 'number'
        ? world.tick
        : typeof event.tick === 'number'
          ? event.tick
          : 0;
    const type = String(event.type || '').toUpperCase();
    const key = event.eventKey ?? `${tick}:${type}:${event.id ?? ''}`;

    if (this.processedKeys.has(key)) return;
    this._rememberKey(key);

    const lastTick = this.sfxLastTick.get(type);
    if (lastTick !== undefined && tick >= lastTick && tick - lastTick < SFX_THROTTLE_TICKS) {
      return;
    }

    try {
      const played = this._dispatchEventSynth(type);
      if (played) {
        this.sfxLastTick.set(type, tick);
      }
    } catch (err) {
      this._warnOnce(err);
    }
  }

  _dispatchEventSynth(type) {
    switch (type) {
      case 'HIT':
      case 'DAMAGE':
      case 'MELEE_HIT': {
        const j = this._nextJitter(0.06);
        this._playTone({
          bus: BUS.SFX_COMBAT,
          type: 'square',
          startFreq: 220 * j,
          endFreq: 80 * j,
          duration: 0.08,
          volume: 0.22,
        });
        return true;
      }

      case 'KO':
      case 'FIGHTER_KO': {
        this._playTone({
          bus: BUS.SFX_COMBAT,
          type: 'sine',
          startFreq: 180,
          endFreq: 40,
          duration: 0.35,
          volume: 0.36,
        });
        this._playTone({
          bus: BUS.SFX_COMBAT,
          type: 'triangle',
          startFreq: 95,
          endFreq: 32,
          duration: 0.38,
          volume: 0.28,
        });
        return true;
      }

      case 'CAST_ATK': {
        const j = this._nextJitter(0.06);
        this._playTone({
          bus: BUS.SFX_COMBAT,
          type: 'square',
          startFreq: 300 * j,
          endFreq: 200 * j,
          duration: 0.07,
          volume: 0.16,
        });
        return true;
      }

      case 'CAST_EMP_ATK': {
        const j = this._nextJitter(0.06);
        this._playTone({
          bus: BUS.SFX_COMBAT,
          type: 'square',
          startFreq: 340 * j,
          endFreq: 210 * j,
          duration: 0.09,
          volume: 0.22,
        });
        this._playTone({
          bus: BUS.SFX_COMBAT,
          type: 'triangle',
          startFreq: 520 * j,
          endFreq: 320 * j,
          duration: 0.09,
          volume: 0.14,
        });
        return true;
      }

      case 'CAST_S1': {
        const j = this._nextJitter(0.06);
        this._playTone({
          bus: BUS.SFX_COMBAT,
          type: 'triangle',
          startFreq: 420 * j,
          endFreq: 160 * j,
          duration: 0.13,
          volume: 0.2,
          filterFreq: 900,
        });
        this._playNoise({
          bus: BUS.SFX_COMBAT,
          duration: 0.09,
          volume: 0.12,
          filterFreq: 1200,
          filterType: 'bandpass',
        });
        return true;
      }

      case 'CAST_S2': {
        const j = this._nextJitter(0.06);
        this._playTone({
          bus: BUS.SFX_COMBAT,
          type: 'sine',
          startFreq: 500 * j,
          endFreq: 250 * j,
          duration: 0.16,
          volume: 0.24,
        });
        return true;
      }

      case 'CAST_S3': {
        const root = 220;
        const notes = [root, root * 1.5, root * 2];
        for (let i = 0; i < notes.length; i++) {
          this._playTone({
            bus: BUS.SFX_COMBAT,
            type: 'triangle',
            startFreq: notes[i],
            endFreq: notes[i] * 1.02,
            duration: 0.34,
            volume: 0.16,
            delay: i * 0.03,
          });
        }
        return true;
      }

      case 'HEAL':
      case 'PASSIVE_HEAL': {
        this._playTone({
          bus: BUS.SFX_COMBAT,
          type: 'sine',
          startFreq: 523.25, // C5
          endFreq: 523.25,
          duration: 0.08,
          volume: 0.16,
          delay: 0,
        });
        this._playTone({
          bus: BUS.SFX_COMBAT,
          type: 'sine',
          startFreq: 659.25, // E5
          endFreq: 659.25,
          duration: 0.11,
          volume: 0.16,
          delay: 0.07,
        });
        return true;
      }

      case 'CC_IMMUNE':
      case 'DEBUFF_IMMUNE': {
        this._playTone({
          bus: BUS.SFX_COMBAT,
          type: 'triangle',
          startFreq: 800,
          endFreq: 920,
          duration: 0.1,
          volume: 0.18,
        });
        return true;
      }

      case 'SHIELD_ABSORB': {
        this._playTone({
          bus: BUS.SFX_COMBAT,
          type: 'sine',
          startFreq: 400,
          endFreq: 340,
          duration: 0.11,
          volume: 0.18,
        });
        return true;
      }

      case 'BUFF_APPLY': {
        this._playTone({
          bus: BUS.SFX_COMBAT,
          type: 'triangle',
          startFreq: 660,
          endFreq: 740,
          duration: 0.09,
          volume: 0.15,
        });
        return true;
      }

      case 'ZONE_SPAWN': {
        this._playTone({
          bus: BUS.SFX_COMBAT,
          type: 'sine',
          startFreq: 60,
          endFreq: 54,
          duration: 0.28,
          volume: 0.26,
        });
        this._playTone({
          bus: BUS.SFX_COMBAT,
          type: 'sine',
          startFreq: 65,
          endFreq: 58,
          duration: 0.28,
          volume: 0.16,
        });
        return true;
      }

      case 'PROJ_SPAWN': {
        const j = this._nextJitter(0.06);
        this._playTone({
          bus: BUS.SFX_COMBAT,
          type: 'sine',
          startFreq: 350 * j,
          endFreq: 250 * j,
          duration: 0.11,
          volume: 0.18,
        });
        return true;
      }

      case 'MATCH_END': {
        const fanfare = [523.25, 659.25, 783.99]; // C5 -> E5 -> G5
        for (let i = 0; i < fanfare.length; i++) {
          this._playTone({
            bus: BUS.SFX_UI,
            type: 'triangle',
            startFreq: fanfare[i],
            endFreq: fanfare[i],
            duration: 0.18,
            volume: 0.22,
            delay: i * 0.11,
          });
        }
        return true;
      }

      case 'OVERTIME_START': {
        this._playTone({
          bus: BUS.SFX_UI,
          type: 'sawtooth',
          startFreq: 440,
          endFreq: 440,
          duration: 0.14,
          volume: 0.16,
          delay: 0,
          filterFreq: 1200,
        });
        this._playTone({
          bus: BUS.SFX_UI,
          type: 'sawtooth',
          startFreq: 466.16,
          endFreq: 466.16,
          duration: 0.22,
          volume: 0.18,
          delay: 0.14,
          filterFreq: 1200,
        });
        return true;
      }

      default:
        return false;
    }
  }

  playUi(kind = 'click') {
    if (!this._canPlay()) return;
    try {
      if (kind === 'mode_switch') {
        this._playTone({
          bus: BUS.SFX_UI,
          type: 'triangle',
          startFreq: 520,
          endFreq: 680,
          duration: 0.08,
          volume: 0.18,
        });
      } else {
        this._playTone({
          bus: BUS.SFX_UI,
          type: 'sine',
          startFreq: 600,
          endFreq: 660,
          duration: 0.05,
          volume: 0.14,
        });
      }
    } catch (err) {
      this._warnOnce(err);
    }
  }

  startBgm(track = 'combat') {
    if (this._disabled || !this.audioCtx) return;
    if (track !== 'combat') return;
    this.bgmTrack = track;
    if (this.isEffectivelyMuted()) return;
    if (this.bgmTimer !== null) return;

    this.bgmTimer = setInterval(() => this._bgmStep(), BGM_STEP_MS);
  }

  stopBgm() {
    if (this.bgmTimer !== null) {
      clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }

  _bgmStep() {
    if (!this._canPlay()) return;
    try {
      const step = this.bgmStep % BGM_BASS_NOTES.length;
      this.bgmStep = (this.bgmStep + 1) % BGM_BASS_NOTES.length;

      // Sawtooth bass pulse (100ms envelope)
      this._playTone({
        bus: BUS.BGM,
        type: 'sawtooth',
        startFreq: BGM_BASS_NOTES[step],
        endFreq: BGM_BASS_NOTES[step],
        duration: 0.1,
        volume: 0.2,
        filterFreq: 380,
      });

      // Four-on-the-floor kick on steps 0, 4, 8, 12
      if (step % 4 === 0) {
        this._playTone({
          bus: BUS.BGM,
          type: 'sine',
          startFreq: 60,
          endFreq: 30,
          duration: 0.09,
          volume: 0.34,
        });
      }

      // Light hi-hat on odd steps
      if (step % 2 === 1) {
        this._playNoise({
          bus: BUS.BGM,
          duration: 0.03,
          volume: 0.06,
          filterFreq: 5000,
          filterType: 'highpass',
        });
      }
    } catch (err) {
      this._warnOnce(err);
    }
  }

  pause() {
    if (!this.audioCtx || this._disabled) return;
    this._wasPaused = true;
    if (this.bgmTimer !== null) {
      this._resumeBgmOnResume = true;
      this.stopBgm();
    }
    try {
      const res = this.audioCtx.suspend?.();
      if (res && typeof res.catch === 'function') res.catch(() => {});
    } catch (err) {
      this._warnOnce(err);
    }
  }

  resume() {
    if (!this.audioCtx || this._disabled) return;
    if (!this._wasPaused && this.audioCtx.state !== 'suspended') return;
    this._wasPaused = false;
    try {
      const res = this.audioCtx.resume?.();
      if (res && typeof res.catch === 'function') res.catch(() => {});
    } catch (err) {
      this._warnOnce(err);
    }
    if (this._resumeBgmOnResume && this.bgmTrack) {
      this._resumeBgmOnResume = false;
      this.startBgm(this.bgmTrack);
    }
  }

  destroy() {
    this.stopBgm();
    this.bgmTrack = null;
    this._wasPaused = false;
    this._resumeBgmOnResume = false;
    if (this.audioCtx) {
      try {
        const res = this.audioCtx.close?.();
        if (res && typeof res.catch === 'function') res.catch(() => {});
      } catch {
        // Ignore close errors during teardown
      }
      this.audioCtx = null;
    }
    this.masterGain = null;
    this.buses = {
      [BUS.BGM]: null,
      [BUS.SFX_COMBAT]: null,
      [BUS.SFX_UI]: null,
    };
  }
}