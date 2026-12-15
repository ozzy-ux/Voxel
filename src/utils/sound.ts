export type LobbyScreenId =
  | 'title'
  | 'quick-setup'
  | 'quick-play'
  | 'tournament-setup'
  | 'tournament-play';

export function isLobbyMusicScreen(screen: LobbyScreenId): boolean {
  return screen === 'title' || screen === 'quick-setup' || screen === 'tournament-setup';
}

export function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

const BPM = 114;
const STEP_SEC = 60 / BPM / 4; // 16th-note grid (~0.1316s)
const SWING = 0.16;
const LOOKAHEAD_SEC = 0.14;
const SCHEDULER_INTERVAL_MS = 35;

type LeadCell = number | readonly [number, number] | null;

interface LobbyBar {
  drums: string;
  bass: readonly (number | null)[];
  chords: readonly (readonly number[] | null)[];
  melody: readonly LeadCell[];
}

const _ = null;

// Warm Nintendo-style lounge progression: Cmaj7 -> Am7 -> Fmaj7 -> G9 -> Em7 -> Am7 -> Dm9 -> G13
const LOBBY_BARS: readonly LobbyBar[] = [
  {
    drums: 'K..h.r.hK.h..r.o',
    bass: [48, _, _, _, 55, _, _, _, 48, _, _, 52, 55, _, _, _],
    chords: [[60, 64, 67, 71], _, _, _, _, _, [60, 64, 67, 71], _, _, _, _, _, [60, 64, 67, 71], _, _, _],
    melody: [[67, 3], _, _, 72, [76, 4], _, _, _, [74, 2], _, 72, _, [71, 4], _, _, _],
  },
  {
    drums: 'K..h.r.hK.h.S..h',
    bass: [45, _, _, _, 52, _, _, _, 45, _, _, 48, 52, _, _, _],
    chords: [[60, 64, 67, 69], _, _, _, _, _, [60, 64, 67, 69], _, _, _, _, _, [60, 64, 67, 69], _, _, _],
    melody: [[72, 3], _, _, 69, [67, 4], _, _, _, 64, _, 67, _, [69, 4], _, _, _],
  },
  {
    drums: 'K..h.r.hK.h..r.o',
    bass: [41, _, _, _, 48, _, _, _, 41, _, _, 45, 48, _, _, _],
    chords: [[60, 64, 65, 69], _, _, _, _, _, [60, 64, 65, 69], _, _, _, _, _, [60, 64, 65, 69], _, _, _],
    melody: [[65, 2], _, 69, _, [72, 3], _, _, 69, [72, 2], _, 74, _, [72, 4], _, _, _],
  },
  {
    drums: 'K..h.r.hK.K.S.rh',
    bass: [43, _, _, _, 50, _, _, _, 43, _, _, 47, 50, _, 43, _],
    chords: [[59, 62, 65, 69], _, _, _, _, _, [59, 62, 65, 69], _, _, _, _, _, [59, 62, 65, 67], _, _, _],
    melody: [[74, 3], _, _, 71, [67, 4], _, _, _, 67, _, 69, _, [71, 4], _, _, _],
  },
  {
    drums: 'K..h.r.hK.h..r.o',
    bass: [40, _, _, _, 47, _, _, _, 40, _, _, 43, 47, _, _, _],
    chords: [[59, 62, 64, 67], _, _, _, _, _, [59, 62, 64, 67], _, _, _, _, _, [59, 62, 64, 67], _, _, _],
    melody: [[71, 2], _, 72, _, [74, 4], _, _, _, [76, 3], _, _, 74, [71, 4], _, _, _],
  },
  {
    drums: 'K..h.r.hK.h.S..h',
    bass: [45, _, _, _, 52, _, _, _, 45, _, _, 48, 52, _, _, _],
    chords: [[60, 64, 67, 69], _, _, _, _, _, [60, 64, 67, 69], _, _, _, _, _, [60, 64, 67, 69], _, _, _],
    melody: [[79, 3], _, _, 76, [72, 4], _, _, _, 69, _, 72, _, [74, 4], _, _, _],
  },
  {
    drums: 'K..h.r.hK.h..r.o',
    bass: [50, _, _, _, 45, _, _, _, 50, _, _, 45, 48, _, _, _],
    chords: [[60, 64, 65, 69], _, _, _, _, _, [60, 64, 65, 69], _, _, _, _, _, [60, 64, 65, 69], _, _, _],
    melody: [[74, 2], _, 72, _, [69, 3], _, _, 65, [69, 2], _, 72, _, [74, 4], _, _, _],
  },
  {
    drums: 'K..h.r.hK.K.S.rS',
    bass: [43, _, _, _, 50, _, _, _, 43, _, 47, _, 50, _, 43, _],
    chords: [[59, 64, 65, 69], _, _, _, _, _, [59, 62, 65, 67], _, _, _, _, _, [59, 62, 65, 67], _, _, _],
    melody: [[72, 2], _, 71, _, [67, 4], _, _, _, 69, _, 71, _, [74, 4], _, _, _],
  },
];

const TOTAL_STEPS = LOBBY_BARS.length * 16;

class SoundEngine {
  private ctx: AudioContext | null = null;
  private noiseBuf: AudioBuffer | null = null;
  private muted = false;
  private lobbyMusicActive = false;
  private musicTimerId: number | null = null;
  private musicBus: GainNode | null = null;
  private musicFilter: BiquadFilterNode | null = null;
  private masterComp: DynamicsCompressorNode | AudioDestinationNode | null = null;
  private nextStepTime = 0;
  private currentStep = 0;

  public setMuted(nextMuted: boolean): void {
    this.muted = nextMuted;
    if (nextMuted) {
      this.stopMusicLoop();
      if (this.ctx && this.ctx.state === 'running') {
        this.ctx.suspend().catch(() => {});
      }
      return;
    }

    if (this.lobbyMusicActive) {
      const ctx = this.ensureContext();
      if (ctx && ctx.state === 'running') {
        this.startMusicLoop();
      }
    } else if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setLobbyMusicActive(active: boolean): void {
    if (this.lobbyMusicActive === active) return;
    this.lobbyMusicActive = active;
    if (!active) {
      this.stopMusicLoop();
      return;
    }
    if (!this.muted && this.ctx && this.ctx.state === 'running') {
      this.startMusicLoop();
    }
  }

  public isLobbyMusicActive(): boolean {
    return this.lobbyMusicActive;
  }

  /** iOS suspends audio in the background and only resumes it from a gesture. */
  public resumeFromGesture(): void {
    if (this.muted || typeof window === 'undefined') return;
    let ctx = this.ctx;
    if (!ctx) {
      if (!this.lobbyMusicActive) return;
      ctx = this.ensureContext();
      if (!ctx) return;
    }
    if (ctx.state === 'suspended') {
      ctx
        .resume()
        .then(() => {
          if (!this.muted && this.lobbyMusicActive) {
            this.startMusicLoop();
          }
        })
        .catch(() => {});
    } else if (this.lobbyMusicActive && this.musicTimerId === null) {
      this.startMusicLoop();
    }
  }

  private ensureContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') {
      return null;
    }
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) {
      return null;
    }
    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx
        .resume()
        .then(() => {
          if (!this.muted && this.lobbyMusicActive) {
            this.startMusicLoop();
          }
        })
        .catch(() => {});
    }
    return this.ctx;
  }

  private ensureNoiseBuf(ctx: AudioContext): AudioBuffer {
    if (!this.noiseBuf) {
      this.noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const data = this.noiseBuf.getChannelData(0);
      for (let i = 0; i < data.length; i++) {
        data[i] = Math.random() * 2 - 1;
      }
    }
    return this.noiseBuf;
  }

  private ensureMasterComp(ctx: AudioContext): AudioNode {
    if (!this.masterComp) {
      if (typeof ctx.createDynamicsCompressor === 'function') {
        const comp = ctx.createDynamicsCompressor();
        comp.threshold.setValueAtTime(-14, ctx.currentTime);
        comp.knee.setValueAtTime(16, ctx.currentTime);
        comp.ratio.setValueAtTime(4.5, ctx.currentTime);
        comp.attack.setValueAtTime(0.004, ctx.currentTime);
        comp.release.setValueAtTime(0.14, ctx.currentTime);
        comp.connect(ctx.destination);
        this.masterComp = comp;
      } else {
        this.masterComp = ctx.destination;
      }
    }
    return this.masterComp;
  }

  private startMusicLoop(): void {
    if (this.muted || !this.lobbyMusicActive || typeof window === 'undefined') return;
    if (this.musicTimerId !== null) return;
    const ctx = this.ctx;
    if (!ctx || ctx.state !== 'running') return;

    const out = this.ensureMasterComp(ctx);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(3200, ctx.currentTime);
    filter.Q.setValueAtTime(0.6, ctx.currentTime);

    const bus = ctx.createGain();
    bus.gain.setValueAtTime(0.0001, ctx.currentTime);
    bus.gain.exponentialRampToValueAtTime(0.52, ctx.currentTime + 0.35);

    bus.connect(filter);
    filter.connect(out);

    this.musicBus = bus;
    this.musicFilter = filter;
    this.nextStepTime = ctx.currentTime + 0.05;

    this.scheduleMusicAhead();
    this.musicTimerId = window.setInterval(() => {
      this.scheduleMusicAhead();
    }, SCHEDULER_INTERVAL_MS);
  }

  private stopMusicLoop(): void {
    if (this.musicTimerId !== null && typeof window !== 'undefined') {
      window.clearInterval(this.musicTimerId);
      this.musicTimerId = null;
    }

    const oldBus = this.musicBus;
    const oldFilter = this.musicFilter;
    this.musicBus = null;
    this.musicFilter = null;

    if (oldBus && this.ctx) {
      try {
        const now = this.ctx.currentTime;
        oldBus.gain.cancelScheduledValues(now);
        oldBus.gain.setValueAtTime(Math.max(oldBus.gain.value, 0.0001), now);
        oldBus.gain.exponentialRampToValueAtTime(0.0001, now + 0.06);
      } catch {
        // Ignore disconnection race if context is closing/suspended
      }
      if (typeof window !== 'undefined') {
        window.setTimeout(() => {
          try {
            oldBus.disconnect();
            oldFilter?.disconnect();
          } catch {
            // Ignore cleanup errors
          }
        }, 90);
      }
    }
  }

  private scheduleMusicAhead(): void {
    const ctx = this.ctx;
    const bus = this.musicBus;
    if (!ctx || !bus || this.muted || !this.lobbyMusicActive || ctx.state !== 'running') {
      return;
    }

    // If tab/scheduler stalled, catch up cleanly without firing a burst of old notes
    if (this.nextStepTime < ctx.currentTime - 0.25) {
      this.nextStepTime = ctx.currentTime + 0.04;
    }

    while (this.nextStepTime < ctx.currentTime + LOOKAHEAD_SEC) {
      this.scheduleMusicStep(ctx, bus, this.currentStep, this.nextStepTime);
      this.nextStepTime += STEP_SEC;
      this.currentStep = (this.currentStep + 1) % TOTAL_STEPS;
    }
  }

  private scheduleMusicStep(
    ctx: AudioContext,
    bus: GainNode,
    step: number,
    time: number
  ): void {
    const bar = LOBBY_BARS[Math.floor(step / 16)];
    const s = step % 16;
    const t = time + (s % 2 === 1 ? STEP_SEC * SWING : 0);

    // 1. Expressive warm whistle/flute melody
    const leadItem = bar.melody[s];
    if (leadItem !== null) {
      const midi = Array.isArray(leadItem) ? leadItem[0] : leadItem;
      const lenSteps = Array.isArray(leadItem) ? leadItem[1] : 1;
      const dur = Math.max(STEP_SEC * 0.8, STEP_SEC * lenSteps * 0.92);
      this.triggerWarmLead(ctx, bus, midiToFreq(midi), t, dur, 0.095);
    }

    // 2. Round upright/synth bass
    const bassMidi = bar.bass[s];
    if (bassMidi !== null) {
      this.triggerRoundBass(ctx, bus, midiToFreq(bassMidi), t, STEP_SEC * 2.1, 0.145);
    }

    // 3. Warm FM electric-piano chords
    const chord = bar.chords[s];
    if (chord) {
      const perNote = 0.075 / Math.sqrt(chord.length);
      for (let i = 0; i < chord.length; i++) {
        this.triggerRhodesNote(ctx, bus, midiToFreq(chord[i]), t, STEP_SEC * 5.2, perNote);
      }
    }

    // 4. Brushed lounge percussion
    const drum = bar.drums[s];
    if (drum === 'K') {
      this.triggerSoftKick(ctx, bus, t, 0.16);
    } else if (drum === 'S') {
      this.triggerNoiseDrum(ctx, bus, t, 0.095, 'bandpass', 1650, 0.055);
      this.triggerWoodTap(ctx, bus, t, 0.032);
    } else if (drum === 'r') {
      this.triggerWoodTap(ctx, bus, t, 0.026);
    } else if (drum === 'h') {
      this.triggerNoiseDrum(ctx, bus, t, 0.028, 'highpass', 7200, 0.024);
    } else if (drum === 'o') {
      this.triggerNoiseDrum(ctx, bus, t, 0.13, 'highpass', 5800, 0.03);
    }
  }

  private triggerWarmLead(
    ctx: AudioContext,
    bus: GainNode,
    freq: number,
    time: number,
    duration: number,
    peakGain: number
  ): void {
    const osc = ctx.createOscillator();
    const softOsc = ctx.createOscillator();
    const softGain = ctx.createGain();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq * 0.985, time);
    osc.frequency.exponentialRampToValueAtTime(freq, time + 0.024);

    softOsc.type = 'triangle';
    softOsc.frequency.setValueAtTime(freq, time);
    softGain.gain.setValueAtTime(0.22, time);

    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(peakGain, time + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0006, time + duration);

    osc.connect(gain);
    softOsc.connect(softGain);
    softGain.connect(gain);
    gain.connect(bus);

    osc.start(time);
    softOsc.start(time);
    osc.stop(time + duration + 0.02);
    softOsc.stop(time + duration + 0.02);
  }

  private triggerRhodesNote(
    ctx: AudioContext,
    bus: GainNode,
    freq: number,
    time: number,
    duration: number,
    peakGain: number
  ): void {
    const car = ctx.createOscillator();
    const mod = ctx.createOscillator();
    const modGain = ctx.createGain();
    const gain = ctx.createGain();

    car.type = 'sine';
    car.frequency.setValueAtTime(freq, time);

    mod.type = 'sine';
    mod.frequency.setValueAtTime(freq * 2, time);
    modGain.gain.setValueAtTime(freq * 0.55, time);
    modGain.gain.exponentialRampToValueAtTime(1, time + 0.14);

    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(peakGain, time + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0006, time + duration);

    mod.connect(modGain);
    modGain.connect(car.frequency);
    car.connect(gain);
    gain.connect(bus);

    car.start(time);
    mod.start(time);
    car.stop(time + duration + 0.02);
    mod.stop(time + duration + 0.02);
  }

  private triggerRoundBass(
    ctx: AudioContext,
    bus: GainNode,
    freq: number,
    time: number,
    duration: number,
    peakGain: number
  ): void {
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, time);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(620, time);
    filter.frequency.exponentialRampToValueAtTime(220, time + duration);

    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(peakGain, time + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0008, time + duration);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(bus);

    osc.start(time);
    osc.stop(time + duration + 0.02);
  }

  private triggerSoftKick(
    ctx: AudioContext,
    bus: GainNode,
    time: number,
    peakGain: number
  ): void {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(128, time);
    osc.frequency.exponentialRampToValueAtTime(44, time + 0.1);

    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(peakGain, time + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0008, time + 0.11);

    osc.connect(gain);
    gain.connect(bus);
    osc.start(time);
    osc.stop(time + 0.12);
  }

  private triggerWoodTap(
    ctx: AudioContext,
    bus: GainNode,
    time: number,
    peakGain: number
  ): void {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(980, time);
    osc.frequency.exponentialRampToValueAtTime(720, time + 0.024);

    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(peakGain, time + 0.002);
    gain.gain.exponentialRampToValueAtTime(0.0005, time + 0.028);

    osc.connect(gain);
    gain.connect(bus);
    osc.start(time);
    osc.stop(time + 0.036);
  }

  private triggerNoiseDrum(
    ctx: AudioContext,
    bus: GainNode,
    time: number,
    duration: number,
    filterType: BiquadFilterType,
    freq: number,
    peakGain: number
  ): void {
    const src = ctx.createBufferSource();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    src.buffer = this.ensureNoiseBuf(ctx);
    filter.type = filterType;
    filter.frequency.setValueAtTime(freq, time);
    filter.Q.setValueAtTime(0.8, time);

    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(peakGain, time + 0.002);
    gain.gain.exponentialRampToValueAtTime(0.0003, time + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(bus);
    src.start(time);
    src.stop(time + duration + 0.02);
  }

  public playPop(pitchMultiplier = 1): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(380 * pitchMultiplier, now);
    osc.frequency.exponentialRampToValueAtTime(640 * pitchMultiplier, now + 0.08);
    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    osc.connect(gain);
    gain.connect(this.ensureMasterComp(ctx));
    osc.start(now);
    osc.stop(now + 0.11);
  }

  public playStart(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const out = this.ensureMasterComp(ctx);
    const notes = [523.25, 659.25, 783.99];
    notes.forEach((freq, i) => {
      const now = ctx.currentTime + i * 0.07;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.14, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      osc.connect(gain);
      gain.connect(out);
      osc.start(now);
      osc.stop(now + 0.17);
    });
  }

  public playBomb(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(160, now);
    osc.frequency.exponentialRampToValueAtTime(48, now + 0.24);
    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
    osc.connect(gain);
    gain.connect(this.ensureMasterComp(ctx));
    osc.start(now);
    osc.stop(now + 0.26);
  }

  public playVictory(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const out = this.ensureMasterComp(ctx);
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, i) => {
      const now = ctx.currentTime + i * 0.09;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.16, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
      osc.connect(gain);
      gain.connect(out);
      osc.start(now);
      osc.stop(now + 0.25);
    });
  }
}

export const soundEngine = new SoundEngine();

if (typeof window !== 'undefined') {
  const resume = () => soundEngine.resumeFromGesture();
  window.addEventListener('pointerdown', resume);
  window.addEventListener('touchend', resume);
  window.addEventListener('keydown', resume);
}
