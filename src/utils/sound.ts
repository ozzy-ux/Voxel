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

const BPM = 116;
const STEP_SEC = 60 / BPM / 2; // eighth-note grid (~0.2586s)
const LOOKAHEAD_SEC = 0.14;
const SCHEDULER_INTERVAL_MS = 45;
const TOTAL_STEPS = 64; // 8 bars of 8 eighth-notes (~16.55s loop)

interface BarHarmony {
  bass: readonly [number, number, number, number];
  arp: readonly [number, number, number, number];
}

// Upbeat toy-arcade progression: C -> Am7 -> F -> G7 -> Em7 -> Am7 -> Dm7 -> G7
const BAR_HARMONIES: readonly BarHarmony[] = [
  { bass: [48, 60, 55, 48], arp: [64, 67, 72, 67] }, // C
  { bass: [45, 57, 52, 45], arp: [60, 64, 67, 64] }, // Am7
  { bass: [41, 53, 48, 41], arp: [60, 65, 69, 65] }, // F
  { bass: [43, 55, 50, 43], arp: [59, 62, 65, 62] }, // G7
  { bass: [40, 52, 47, 40], arp: [59, 64, 67, 62] }, // Em7
  { bass: [45, 57, 52, 45], arp: [60, 64, 69, 64] }, // Am7
  { bass: [50, 62, 57, 48], arp: [65, 69, 72, 69] }, // Dm7
  { bass: [43, 55, 50, 43], arp: [59, 62, 67, 62] }, // G7
];

// Playful 8-bar marimba lead (null = rest)
const MELODY_STEPS: readonly (number | null)[] = [
  // Bar 0 (C)
  67, null, 72, null, 76, null, 72, 74,
  // Bar 1 (Am7)
  72, null, 69, null, 67, null, 69, null,
  // Bar 2 (F)
  65, null, 69, null, 72, null, 69, 72,
  // Bar 3 (G7)
  74, null, 71, 67, null, null, 67, 69,
  // Bar 4 (Em7)
  71, null, 72, null, 74, null, 76, null,
  // Bar 5 (Am7)
  79, null, 76, null, 72, null, 69, 72,
  // Bar 6 (Dm7)
  74, null, 72, null, 69, null, 65, 69,
  // Bar 7 (G7)
  67, null, 71, null, 74, null, 71, null,
];

class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;
  private lobbyMusicActive = false;
  private musicTimerId: number | null = null;
  private musicBus: GainNode | null = null;
  private musicFilter: BiquadFilterNode | null = null;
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

  private startMusicLoop(): void {
    if (this.muted || !this.lobbyMusicActive || typeof window === 'undefined') return;
    if (this.musicTimerId !== null) return;
    const ctx = this.ctx;
    if (!ctx || ctx.state !== 'running') return;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(3400, ctx.currentTime);
    filter.Q.setValueAtTime(0.6, ctx.currentTime);

    const bus = ctx.createGain();
    bus.gain.setValueAtTime(0.0001, ctx.currentTime);
    bus.gain.exponentialRampToValueAtTime(0.55, ctx.currentTime + 0.35);

    bus.connect(filter);
    filter.connect(ctx.destination);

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
    const barIndex = Math.floor(step / 8);
    const beatStep = step % 8;
    const harmony = BAR_HARMONIES[barIndex];

    // 1. Marimba-style toy lead melody
    const leadMidi = MELODY_STEPS[step];
    if (leadMidi !== null) {
      this.triggerMarimbaNote(ctx, bus, midiToFreq(leadMidi), time, 0.21, 0.14);
    }

    // 2. Bouncy root-octave-fifth bassline on quarter beats (steps 0, 2, 4, 6)
    if (beatStep % 2 === 0) {
      const bassMidi = harmony.bass[beatStep / 2];
      this.triggerBassNote(ctx, bus, midiToFreq(bassMidi), time, 0.24, 0.16);
    } else {
      // 3. Soft off-beat sparkle chord arpeggio (steps 1, 3, 5, 7)
      const arpMidi = harmony.arp[(beatStep - 1) / 2];
      this.triggerSparkleNote(ctx, bus, midiToFreq(arpMidi), time, 0.15, 0.045);
    }

    // 4. Subtle light percussion pocket
    if (beatStep === 0 || beatStep === 4) {
      this.triggerSoftKick(ctx, bus, time, 0.09);
    } else if (beatStep === 2 || beatStep === 6) {
      this.triggerWoodTap(ctx, bus, time, 0.036);
    } else {
      this.triggerShakerTick(ctx, bus, time, 0.012);
    }
  }

  private triggerMarimbaNote(
    ctx: AudioContext,
    bus: GainNode,
    freq: number,
    time: number,
    duration: number,
    peakGain: number
  ): void {
    const osc = ctx.createOscillator();
    const overtone = ctx.createOscillator();
    const gain = ctx.createGain();
    const overtoneGain = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, time);

    overtone.type = 'sine';
    overtone.frequency.setValueAtTime(freq * 2, time);

    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(peakGain, time + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0008, time + duration);

    overtoneGain.gain.setValueAtTime(0.0001, time);
    overtoneGain.gain.linearRampToValueAtTime(peakGain * 0.28, time + 0.005);
    overtoneGain.gain.exponentialRampToValueAtTime(0.0005, time + duration * 0.45);

    osc.connect(gain);
    overtone.connect(overtoneGain);
    overtoneGain.connect(gain);
    gain.connect(bus);

    osc.start(time);
    overtone.start(time);
    osc.stop(time + duration + 0.02);
    overtone.stop(time + duration + 0.02);
  }

  private triggerBassNote(
    ctx: AudioContext,
    bus: GainNode,
    freq: number,
    time: number,
    duration: number,
    peakGain: number
  ): void {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, time);

    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(peakGain, time + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, time + duration);

    osc.connect(gain);
    gain.connect(bus);

    osc.start(time);
    osc.stop(time + duration + 0.02);
  }

  private triggerSparkleNote(
    ctx: AudioContext,
    bus: GainNode,
    freq: number,
    time: number,
    duration: number,
    peakGain: number
  ): void {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, time);

    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(peakGain, time + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0005, time + duration);

    osc.connect(gain);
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
    osc.frequency.setValueAtTime(118, time);
    osc.frequency.exponentialRampToValueAtTime(46, time + 0.085);

    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(peakGain, time + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0008, time + 0.095);

    osc.connect(gain);
    gain.connect(bus);
    osc.start(time);
    osc.stop(time + 0.11);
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
    osc.frequency.setValueAtTime(880, time);
    osc.frequency.exponentialRampToValueAtTime(620, time + 0.032);

    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(peakGain, time + 0.002);
    gain.gain.exponentialRampToValueAtTime(0.0005, time + 0.038);

    osc.connect(gain);
    gain.connect(bus);
    osc.start(time);
    osc.stop(time + 0.045);
  }

  private triggerShakerTick(
    ctx: AudioContext,
    bus: GainNode,
    time: number,
    peakGain: number
  ): void {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(3200, time);

    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(peakGain, time + 0.002);
    gain.gain.exponentialRampToValueAtTime(0.0003, time + 0.018);

    osc.connect(gain);
    gain.connect(bus);
    osc.start(time);
    osc.stop(time + 0.024);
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
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.11);
  }

  public playStart(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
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
      gain.connect(ctx.destination);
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
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.26);
  }

  public playVictory(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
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
      gain.connect(ctx.destination);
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
