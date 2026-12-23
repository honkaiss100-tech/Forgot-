export type ArcadeBgmTrack = 'ARCADE_MENU' | 'ARCADE_BATTLE' | 'ARCADE_BOSS';

const MIDI_HZ = (midi: number): number => 440 * Math.pow(2, (midi - 69) / 12);

interface TrackPattern {
  bpm: number;
  steps: number; // total 16th-note steps in loop
  lead: (number | null)[];
  harmony: (number | null)[];
  bass: (number | null)[];
  arp: (number | null)[];
  kick: number[]; // 1 = normal, 2 = accent
  snare: number[]; // 1 = snare, 2 = clap/accent
  hat: number[]; // 1 = closed, 2 = open
  leadWave: OscillatorType;
  harmonyWave: OscillatorType;
  bassWave: OscillatorType;
  leadGain: number;
  harmonyGain: number;
  bassGain: number;
  arpGain: number;
  drumGain: number;
}

// Helper to repeat a shorter array across 64 steps
function tile<T>(arr: T[], total = 64): T[] {
  const out: T[] = [];
  for (let i = 0; i < total; i++) {
    out.push(arr[i % arr.length]);
  }
  return out;
}

// 1) ARCADE_MENU — Upbeat 122 BPM retro lobby / hero select groove (C Major / A Minor)
const MENU_PATTERN: TrackPattern = {
  bpm: 122,
  steps: 64,
  leadWave: 'square',
  harmonyWave: 'triangle',
  bassWave: 'triangle',
  leadGain: 0.055,
  harmonyGain: 0.04,
  bassGain: 0.095,
  arpGain: 0.03,
  drumGain: 0.07,
  lead: [
    // Bar 1 (Am)
    72, null, 76, null, 79, null, 76, null, 74, null, 72, null, 69, null, null, null,
    // Bar 2 (F)
    69, null, 72, null, 76, null, 77, null, 76, null, 72, null, 74, null, null, null,
    // Bar 3 (C)
    76, null, 79, null, 84, null, 83, null, 79, null, 76, null, 72, null, 74, null,
    // Bar 4 (G -> Em turnaround)
    79, null, 76, null, 74, null, 71, null, 74, null, 76, null, 71, null, null, null,
  ],
  harmony: [
    // Warm sustained backing thirds/fifths
    64, null, null, null, 69, null, null, null, 67, null, null, null, 64, null, null, null,
    60, null, null, null, 65, null, null, null, 69, null, null, null, 67, null, null, null,
    67, null, null, null, 72, null, null, null, 76, null, null, null, 67, null, null, null,
    67, null, null, null, 62, null, null, null, 67, null, null, null, 64, null, null, null,
  ],
  bass: [
    // Bar 1 (Am)
    45, null, 45, 52, null, 45, 52, null, 45, null, 45, 52, null, 48, 45, null,
    // Bar 2 (F)
    41, null, 41, 48, null, 41, 48, null, 41, null, 41, 48, null, 45, 43, null,
    // Bar 3 (C)
    48, null, 48, 55, null, 48, 55, null, 48, null, 48, 55, null, 52, 50, null,
    // Bar 4 (G)
    43, null, 43, 50, null, 43, 50, null, 43, null, 47, 50, null, 52, 50, null,
  ],
  arp: [
    // Sparkling retro coin-op arpeggios
    57, 60, 64, 69, 64, 60, 57, 60, 57, 60, 64, 69, 64, 60, 57, 64,
    53, 57, 60, 65, 60, 57, 53, 57, 53, 57, 60, 65, 60, 57, 53, 60,
    60, 64, 67, 72, 67, 64, 60, 64, 60, 64, 67, 72, 67, 64, 60, 67,
    55, 59, 62, 67, 62, 59, 55, 59, 55, 59, 62, 67, 62, 59, 55, 62,
  ],
  kick: tile([2, 0, 0, 0, 0, 0, 1, 0, 1, 0, 0, 0, 0, 0, 0, 0], 64),
  snare: tile([0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 1], 64),
  hat: tile([1, 0, 1, 0, 1, 0, 2, 0, 1, 0, 1, 0, 1, 0, 2, 0], 64),
};

// 2) ARCADE_BATTLE — Energetic 148 BPM heroic arcade action stage (D Minor)
const BATTLE_PATTERN: TrackPattern = {
  bpm: 148,
  steps: 64,
  leadWave: 'square',
  harmonyWave: 'sawtooth',
  bassWave: 'sawtooth',
  leadGain: 0.058,
  harmonyGain: 0.026,
  bassGain: 0.068,
  arpGain: 0.028,
  drumGain: 0.09,
  lead: [
    // Bar 1 (Dm heroic riff)
    62, null, 65, 69, 74, null, 72, null, 69, null, 70, 69, 65, null, 62, null,
    // Bar 2 (Bb -> C rise)
    70, null, 70, 74, 77, null, 74, null, 72, null, 72, 76, 79, null, 76, null,
    // Bar 3 (Dm soaring hook)
    74, null, 77, 81, 79, null, 77, null, 74, null, 72, 74, 77, null, 74, null,
    // Bar 4 (A7 heroic turnaround)
    73, null, 76, 81, 79, null, 76, null, 73, null, 69, null, 67, 69, 73, null,
  ],
  harmony: [
    57, null, 62, null, 65, null, 64, null, 62, null, 65, null, 57, null, null, null,
    62, null, 65, null, 70, null, 65, null, 64, null, 67, null, 72, null, null, null,
    69, null, 74, null, 72, null, 69, null, 65, null, 69, null, 74, null, null, null,
    69, null, 73, null, 72, null, 69, null, 64, null, 61, null, 64, null, 69, null,
  ],
  bass: [
    // Driving octave-bouncing 16th arcade bass
    38, 50, 38, 50, 38, 50, 41, 50, 38, 50, 38, 50, 36, 48, 38, 50,
    34, 46, 34, 46, 34, 46, 34, 46, 36, 48, 36, 48, 36, 48, 36, 48,
    38, 50, 38, 50, 38, 50, 41, 50, 38, 50, 38, 50, 34, 46, 36, 48,
    33, 45, 33, 45, 33, 45, 37, 49, 33, 45, 37, 49, 40, 52, 43, 45,
  ],
  arp: [
    50, 57, 62, 65, 50, 57, 62, 65, 50, 57, 62, 65, 50, 57, 62, 65,
    46, 53, 58, 62, 46, 53, 58, 62, 48, 55, 60, 64, 48, 55, 60, 64,
    50, 57, 62, 65, 50, 57, 62, 65, 50, 57, 62, 65, 50, 57, 62, 65,
    45, 52, 57, 61, 45, 52, 57, 61, 45, 52, 57, 61, 49, 52, 57, 61,
  ],
  kick: tile([2, 0, 0, 1, 0, 0, 1, 0, 2, 0, 1, 0, 0, 0, 1, 0], 64),
  snare: [
    0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 1,
    0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 1, 0,
    0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 1,
    0, 0, 0, 0, 1, 0, 1, 0, 1, 0, 1, 0, 2, 2, 1, 1,
  ],
  hat: tile([1, 1, 2, 1, 1, 1, 2, 1, 1, 1, 2, 1, 1, 1, 2, 1], 64),
};

// 3) ARCADE_BOSS — Urgent 160 BPM final-boss rush theme (E Minor / Phrygian bite)
const BOSS_PATTERN: TrackPattern = {
  bpm: 160,
  steps: 64,
  leadWave: 'sawtooth',
  harmonyWave: 'square',
  bassWave: 'sawtooth',
  leadGain: 0.056,
  harmonyGain: 0.036,
  bassGain: 0.072,
  arpGain: 0.03,
  drumGain: 0.1,
  lead: [
    // Bar 1 (Em dramatic siren stab)
    76, 76, null, 79, 78, null, 76, null, 71, 71, null, 76, 75, null, 71, null,
    // Bar 2 (F Phrygian tension -> G)
    72, 72, null, 76, 77, null, 76, null, 74, null, 79, null, 78, 76, 74, null,
    // Bar 3 (Em high climax run)
    83, null, 81, 79, 78, null, 79, 81, 83, null, 84, 83, 79, null, 76, null,
    // Bar 4 (B7 boss drop fill)
    75, 78, 83, null, 81, 78, 75, null, 71, 75, 78, 81, 83, null, 83, null,
  ],
  harmony: [
    64, 64, null, 67, 66, null, 64, null, 59, 59, null, 64, 63, null, 59, null,
    60, 60, null, 64, 65, null, 64, null, 62, null, 67, null, 66, 64, 62, null,
    71, null, 69, 67, 66, null, 67, 69, 71, null, 72, 71, 67, null, 64, null,
    63, 66, 71, null, 69, 66, 63, null, 59, 63, 66, 69, 71, null, 71, null,
  ],
  bass: [
    // Relentless double-chug boss bass
    40, 40, 52, 40, 40, 52, 41, 40, 40, 40, 52, 40, 39, 39, 51, 39,
    41, 41, 53, 41, 41, 53, 41, 40, 43, 43, 55, 43, 42, 42, 54, 42,
    40, 40, 52, 40, 43, 43, 55, 43, 45, 45, 57, 45, 43, 43, 55, 43,
    35, 35, 47, 35, 39, 39, 51, 39, 35, 39, 42, 47, 47, 45, 43, 42,
  ],
  arp: [
    52, 55, 59, 64, 52, 55, 59, 64, 52, 55, 59, 64, 51, 54, 59, 63,
    53, 57, 60, 65, 53, 57, 60, 65, 55, 59, 62, 67, 54, 57, 62, 66,
    52, 55, 59, 64, 55, 59, 62, 67, 57, 60, 64, 69, 55, 59, 62, 67,
    47, 51, 54, 59, 51, 54, 59, 63, 47, 51, 54, 57, 59, 54, 51, 47,
  ],
  kick: tile([2, 1, 0, 1, 0, 0, 2, 0, 2, 1, 0, 1, 0, 1, 1, 0], 64),
  snare: [
    0, 0, 0, 0, 2, 0, 0, 1, 0, 0, 0, 0, 2, 0, 1, 0,
    0, 0, 0, 0, 2, 0, 0, 1, 0, 0, 0, 0, 2, 1, 1, 1,
    0, 0, 0, 0, 2, 0, 0, 1, 0, 0, 0, 0, 2, 0, 1, 0,
    1, 0, 1, 0, 2, 1, 2, 1, 1, 1, 2, 2, 2, 2, 2, 1,
  ],
  hat: tile([1, 1, 1, 2, 1, 1, 1, 2, 1, 1, 1, 2, 1, 1, 2, 2], 64),
};

const PATTERNS: Record<ArcadeBgmTrack, TrackPattern> = {
  ARCADE_MENU: MENU_PATTERN,
  ARCADE_BATTLE: BATTLE_PATTERN,
  ARCADE_BOSS: BOSS_PATTERN,
};

/**
 * Zero-asset Web Audio 16-bit Arcade Chiptune BGM Synthesizer.
 * Uses a lookahead scheduler against AudioContext.currentTime for jitter-free
 * looping across phones, tablets, and desktop browsers.
 */
export class ArcadeBgmEngine {
  private ctx: AudioContext | null = null;
  private bus: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private currentTrack: ArcadeBgmTrack | null = null;
  private running = false;
  private nextStepTime = 0;
  private stepIdx = 0;
  private schedulerTimer: number | null = null;
  private targetGain = 0;
  private ducked = false;
  private docHidden = false;

  constructor() {
    if (typeof document !== 'undefined') {
      this.docHidden = document.hidden;
      document.addEventListener('visibilitychange', () => {
        this.docHidden = document.hidden;
        if (this.docHidden) {
          this.stopSchedulerOnly();
          this.setBusGain(0, 0.05);
        } else if (this.running && this.currentTrack && this.targetGain > 0.001) {
          this.restartScheduler();
          this.updateBusGain(0.25);
        }
      });
    }
  }

  public getTrack(): ArcadeBgmTrack | null {
    return this.currentTrack;
  }

  public isPlaying(): boolean {
    return this.running && this.currentTrack !== null && !this.docHidden && this.targetGain > 0.001;
  }

  public attachContext(ctx: AudioContext, destination: AudioNode): void {
    if (this.ctx === ctx && this.bus) return;
    this.ctx = ctx;
    const bus = ctx.createGain();
    bus.gain.setValueAtTime(0.0001, ctx.currentTime);
    bus.connect(destination);
    this.bus = bus;
    this.noiseBuffer = null;
  }

  public setVolume(effectiveBgmVol: number, fadeSec = 0.16): void {
    this.targetGain = Math.max(0, Math.min(1, effectiveBgmVol));
    if (this.targetGain <= 0.001) {
      this.stopSchedulerOnly();
      this.setBusGain(0, Math.min(0.08, fadeSec));
      return;
    }
    this.updateBusGain(fadeSec);
    if (this.running && this.currentTrack && !this.docHidden && this.schedulerTimer === null) {
      this.restartScheduler();
    }
  }

  public setDucked(ducked: boolean): void {
    if (this.ducked === ducked) return;
    this.ducked = ducked;
    this.updateBusGain(ducked ? 0.12 : 0.45);
  }

  public start(
    ctx: AudioContext,
    destination: AudioNode,
    track: ArcadeBgmTrack,
    effectiveBgmVol: number
  ): void {
    this.attachContext(ctx, destination);
    this.targetGain = Math.max(0, Math.min(1, effectiveBgmVol));

    const switchingTrack = this.currentTrack !== track;
    this.currentTrack = track;
    this.running = true;

    if (this.targetGain <= 0.001 || this.docHidden) {
      this.stopSchedulerOnly();
      this.setBusGain(0, 0.06);
      return;
    }

    if (switchingTrack) {
      this.stepIdx = 0;
      this.stopSchedulerOnly();
      this.updateBusGain(0.28);
      this.restartScheduler();
      return;
    }

    this.updateBusGain(0.22);
    if (this.schedulerTimer === null) {
      this.restartScheduler();
    }
  }

  public stop(fadeSec = 0.28): void {
    this.running = false;
    this.currentTrack = null;
    this.stopSchedulerOnly();
    this.setBusGain(0, fadeSec);
  }

  private updateBusGain(fadeSec: number): void {
    const scaled = this.targetGain * (this.ducked ? 0.2 : 1) * 0.85;
    this.setBusGain(scaled, fadeSec);
  }

  private setBusGain(value: number, fadeSec: number): void {
    if (!this.ctx || !this.bus) return;
    const now = this.ctx.currentTime;
    const safeVal = Math.max(0.0001, value);
    try {
      this.bus.gain.cancelScheduledValues(now);
      this.bus.gain.setTargetAtTime(value <= 0.0005 ? 0.0001 : safeVal, now, Math.max(0.015, fadeSec / 3));
    } catch {
      this.bus.gain.value = value <= 0.0005 ? 0 : value;
    }
  }

  private stopSchedulerOnly(): void {
    if (this.schedulerTimer !== null && typeof window !== 'undefined') {
      window.clearTimeout(this.schedulerTimer);
      this.schedulerTimer = null;
    }
  }

  private restartScheduler(): void {
    if (typeof window === 'undefined' || !this.ctx || !this.currentTrack) return;
    this.stopSchedulerOnly();
    this.nextStepTime = this.ctx.currentTime + 0.04;
    const tick = () => {
      if (!this.running || !this.currentTrack || this.docHidden || this.targetGain <= 0.001) {
        this.schedulerTimer = null;
        return;
      }
      const ctx = this.ctx;
      if (!ctx || ctx.state !== 'running') {
        this.schedulerTimer = window.setTimeout(tick, 120);
        return;
      }
      const pattern = PATTERNS[this.currentTrack];
      const stepDur = 60 / pattern.bpm / 4;
      const lookahead = 0.14;
      // Recover gracefully after long tab stalls
      if (this.nextStepTime < ctx.currentTime - 0.15) {
        this.nextStepTime = ctx.currentTime + 0.03;
      }
      while (this.nextStepTime < ctx.currentTime + lookahead) {
        this.scheduleStep(ctx, pattern, this.stepIdx, this.nextStepTime, stepDur);
        this.nextStepTime += stepDur;
        this.stepIdx = (this.stepIdx + 1) % pattern.steps;
      }
      this.schedulerTimer = window.setTimeout(tick, 28);
    };
    this.schedulerTimer = window.setTimeout(tick, 16);
  }

  private getNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.noiseBuffer && this.noiseBuffer.sampleRate === ctx.sampleRate) {
      return this.noiseBuffer;
    }
    const len = Math.floor(ctx.sampleRate * 0.25);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buf;
    return buf;
  }

  private playTone(
    ctx: AudioContext,
    midi: number,
    time: number,
    dur: number,
    type: OscillatorType,
    volume: number,
    filterHz?: number
  ): void {
    if (!this.bus) return;
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(MIDI_HZ(midi), time);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, time);
    g.gain.linearRampToValueAtTime(volume, time + Math.min(0.008, dur * 0.2));
    g.gain.exponentialRampToValueAtTime(0.0001, time + Math.max(0.03, dur));

    if (filterHz) {
      const f = ctx.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.setValueAtTime(filterHz, time);
      osc.connect(f);
      f.connect(g);
    } else {
      osc.connect(g);
    }
    g.connect(this.bus);
    osc.start(time);
    osc.stop(time + dur + 0.02);
  }

  private playKick(ctx: AudioContext, time: number, accent: boolean, drumGain: number): void {
    if (!this.bus) return;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(accent ? 165 : 140, time);
    osc.frequency.exponentialRampToValueAtTime(42, time + 0.095);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, time);
    g.gain.linearRampToValueAtTime(drumGain * (accent ? 1.55 : 1.25), time + 0.003);
    g.gain.exponentialRampToValueAtTime(0.0001, time + 0.125);

    osc.connect(g);
    g.connect(this.bus);
    osc.start(time);
    osc.stop(time + 0.14);
  }

  private playSnare(ctx: AudioContext, time: number, accent: boolean, drumGain: number): void {
    if (!this.bus) return;
    const src = ctx.createBufferSource();
    src.buffer = this.getNoiseBuffer(ctx);
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.setValueAtTime(accent ? 2200 : 1850, time);
    f.Q.setValueAtTime(1.1, time);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, time);
    g.gain.linearRampToValueAtTime(drumGain * (accent ? 1.0 : 0.78), time + 0.002);
    g.gain.exponentialRampToValueAtTime(0.0001, time + (accent ? 0.11 : 0.075));
    src.connect(f);
    f.connect(g);
    g.connect(this.bus);
    src.start(time);
    src.stop(time + 0.12);

    // Subtle body snap
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(accent ? 240 : 195, time);
    osc.frequency.exponentialRampToValueAtTime(95, time + 0.05);
    const og = ctx.createGain();
    og.gain.setValueAtTime(drumGain * 0.48, time);
    og.gain.exponentialRampToValueAtTime(0.0001, time + 0.055);
    osc.connect(og);
    og.connect(this.bus);
    osc.start(time);
    osc.stop(time + 0.06);
  }

  private playHat(ctx: AudioContext, time: number, open: boolean, drumGain: number): void {
    if (!this.bus) return;
    const src = ctx.createBufferSource();
    src.buffer = this.getNoiseBuffer(ctx);
    const f = ctx.createBiquadFilter();
    f.type = 'highpass';
    f.frequency.setValueAtTime(open ? 6400 : 8200, time);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, time);
    g.gain.linearRampToValueAtTime(drumGain * (open ? 0.34 : 0.22), time + 0.001);
    g.gain.exponentialRampToValueAtTime(0.0001, time + (open ? 0.085 : 0.03));
    src.connect(f);
    f.connect(g);
    g.connect(this.bus);
    src.start(time);
    src.stop(time + (open ? 0.095 : 0.038));
  }

  private scheduleStep(
    ctx: AudioContext,
    p: TrackPattern,
    idx: number,
    time: number,
    stepDur: number
  ): void {
    const leadNote = p.lead[idx];
    if (leadNote !== null) {
      // Hold slightly longer if the next step is a rest
      const nextRest = p.lead[(idx + 1) % p.steps] === null;
      const dur = stepDur * (nextRest ? 1.85 : 0.88);
      this.playTone(ctx, leadNote, time, dur, p.leadWave, p.leadGain, 2800);
    }

    const harmNote = p.harmony[idx];
    if (harmNote !== null) {
      this.playTone(ctx, harmNote, time, stepDur * 2.8, p.harmonyWave, p.harmonyGain, 2100);
    }

    const bassNote = p.bass[idx];
    if (bassNote !== null) {
      this.playTone(ctx, bassNote, time, stepDur * 0.9, p.bassWave, p.bassGain, 680);
    }

    const arpNote = p.arp[idx];
    if (arpNote !== null) {
      this.playTone(ctx, arpNote, time, stepDur * 0.52, 'square', p.arpGain, 3200);
    }

    const kick = p.kick[idx];
    if (kick) this.playKick(ctx, time, kick >= 2, p.drumGain);
    const snare = p.snare[idx];
    if (snare) this.playSnare(ctx, time, snare >= 2, p.drumGain);
    const hat = p.hat[idx];
    if (hat) this.playHat(ctx, time, hat >= 2, p.drumGain);
  }
}
