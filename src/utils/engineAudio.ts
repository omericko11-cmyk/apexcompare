import { Car } from '../types';

export type ExhaustMode = 'stock' | 'valved' | 'titanium';

export type EngineAcousticsType =
  | 'ev'
  | 'v12-na'
  | 'v10-na'
  | 'flat6-na'
  | 'v8-flatplane'
  | 'v8-supercharged'
  | 'v8-crossplane'
  | 'turbo-6'
  | 'turbo-4';

export interface EngineAudioProfile {
  type: EngineAcousticsType;
  label: string;
  firingOrders: [number, number, number]; // harmonic multipliers of RPM/60
  idleRpm: number;
  redlineRpm: number;
  baseCutoffHz: number;
  hasTurbo: boolean;
  hasSupercharger: boolean;
  hasCrackles: boolean;
  characterNote: string;
}

export function inferEngineAudioProfile(car: Car): EngineAudioProfile {
  const eng = `${car.engine} ${car.model} ${car.category}`.toLowerCase();

  if (
    car.category === 'Electric/EV' ||
    eng.includes('electric') ||
    eng.includes('tri-motor') ||
    eng.includes('dual-motor') ||
    eng.includes('quad-motor')
  ) {
    return {
      type: 'ev',
      label: 'Electric Multi-Motor Inverter',
      firingOrders: [4.2, 8.4, 12.6],
      idleRpm: 0,
      redlineRpm: 18000,
      baseCutoffHz: 3200,
      hasTurbo: false,
      hasSupercharger: false,
      hasCrackles: false,
      characterNote: 'High-frequency silicon-carbide inverter sweep & gear whine'
    };
  }

  if (eng.includes('v12') || eng.includes('w16')) {
    return {
      type: 'v12-na',
      label: eng.includes('w16') ? 'Quad-Turbo W16 Symphony' : 'High-Revving V12 Scream',
      firingOrders: [6.0, 3.0, 9.0],
      idleRpm: 950,
      redlineRpm: eng.includes('w16') ? 7000 : 9200,
      baseCutoffHz: 1750,
      hasTurbo: eng.includes('turbo'),
      hasSupercharger: false,
      hasCrackles: true,
      characterNote: 'Piercing F1-inspired 6th-order harmonic shriek with crisp overrun'
    };
  }

  if (eng.includes('v10')) {
    return {
      type: 'v10-na',
      label: 'Naturally Aspirated V10 Howl',
      firingOrders: [5.0, 2.5, 7.5],
      idleRpm: 900,
      redlineRpm: 8700,
      baseCutoffHz: 1650,
      hasTurbo: false,
      hasSupercharger: false,
      hasCrackles: true,
      characterNote: 'Razor-sharp odd-harmonic V10 crescendo and decel pops'
    };
  }

  if (eng.includes('flat-6') || eng.includes('boxer') || eng.includes('gt3') || eng.includes('gt4')) {
    const isTurbo = eng.includes('twin-turbo') || eng.includes('turbo');
    return {
      type: isTurbo ? 'turbo-6' : 'flat6-na',
      label: isTurbo ? 'Twin-Turbo Flat-6 Growl' : 'Motorsport Flat-6 Scream',
      firingOrders: [3.0, 6.0, 1.5],
      idleRpm: 880,
      redlineRpm: isTurbo ? 7200 : 9000,
      baseCutoffHz: isTurbo ? 1200 : 1800,
      hasTurbo: isTurbo,
      hasSupercharger: false,
      hasCrackles: true,
      characterNote: isTurbo
        ? 'Boxer pulse layered with twin-turbo spool and BOV release'
        : '9,000 RPM metallic Motorsport intake bark & titanium wail'
    };
  }

  if (
    eng.includes('flat-plane') ||
    eng.includes('z06') ||
    eng.includes('gt350') ||
    (eng.includes('v8') && (eng.includes('ferrari') || eng.includes('mclaren')))
  ) {
    const isTurbo = eng.includes('turbo');
    return {
      type: 'v8-flatplane',
      label: isTurbo ? 'Twin-Turbo Flat-Plane V8' : 'Flat-Plane Crank V8 Wail',
      firingOrders: [4.0, 8.0, 2.0],
      idleRpm: 900,
      redlineRpm: isTurbo ? 8200 : 8600,
      baseCutoffHz: 1650,
      hasTurbo: isTurbo,
      hasSupercharger: false,
      hasCrackles: true,
      characterNote: 'Exotic 180° flat-plane firing cadence with screaming top end'
    };
  }

  if (eng.includes('supercharged') || eng.includes('hellcat') || eng.includes('gt500') || eng.includes('zl1')) {
    return {
      type: 'v8-supercharged',
      label: 'Supercharged Cross-Plane V8',
      firingOrders: [2.0, 4.0, 1.0],
      idleRpm: 720,
      redlineRpm: 6800,
      baseCutoffHz: 1050,
      hasTurbo: false,
      hasSupercharger: true,
      hasCrackles: true,
      characterNote: 'Thunderous cross-plane V8 lope paired with high-pitched blower whine'
    };
  }

  if (eng.includes('v8')) {
    const isTurbo = eng.includes('turbo');
    return {
      type: 'v8-crossplane',
      label: isTurbo ? 'Twin-Turbo V8 Thunder' : 'Cross-Plane V8 Rumble',
      firingOrders: [2.0, 4.0, 1.0],
      idleRpm: 750,
      redlineRpm: isTurbo ? 7200 : 7500,
      baseCutoffHz: 1100,
      hasTurbo: isTurbo,
      hasSupercharger: false,
      hasCrackles: true,
      characterNote: 'Deep low-end V8 burble building into a ferocious mid-range roar'
    };
  }

  if (eng.includes('i4') || eng.includes('inline-4') || eng.includes('2.0l') || eng.includes('4-cyl')) {
    return {
      type: 'turbo-4',
      label: 'High-Boost Turbo Inline-4',
      firingOrders: [2.0, 4.0, 3.0],
      idleRpm: 820,
      redlineRpm: 7200,
      baseCutoffHz: 1350,
      hasTurbo: true,
      hasSupercharger: false,
      hasCrackles: true,
      characterNote: 'Punchy 4-cylinder bark with aggressive boost spool and flutter'
    };
  }

  // Default: Twin-Turbo V6 / Inline-6 (GT-R, Supra, M3/M4, Emira)
  return {
    type: 'turbo-6',
    label: 'Twin-Turbo 6-Cylinder Snarl',
    firingOrders: [3.0, 1.5, 6.0],
    idleRpm: 800,
    redlineRpm: 7400,
    baseCutoffHz: 1350,
    hasTurbo: true,
    hasSupercharger: false,
    hasCrackles: true,
    characterNote: 'Smooth inline/V6 snarl with whistling twin-scroll turbo spool'
  };
}

function makeDistortionCurve(amount: number): Float32Array<ArrayBuffer> {
  const samples = 1024;
  const buffer = new ArrayBuffer(samples * 4);
  const curve = new Float32Array(buffer);
  const k = Math.max(1, amount);
  for (let i = 0; i < samples; i++) {
    const x = (i * 2) / samples - 1;
    curve[i] = ((3 + k) * x * 20 * (Math.PI / 180)) / (Math.PI + k * Math.abs(x));
  }
  return curve;
}

export class EngineAudioSynthesizer {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private oscPrimary: OscillatorNode | null = null;
  private oscSecondary: OscillatorNode | null = null;
  private oscHarmonic: OscillatorNode | null = null;
  private oscWhine: OscillatorNode | null = null;
  private whineGain: GainNode | null = null;
  private exhaustFilter: BiquadFilterNode | null = null;
  private resonanceFilter: BiquadFilterNode | null = null;
  private waveshaper: WaveShaperNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private profile: EngineAudioProfile | null = null;
  private exhaustMode: ExhaustMode = 'valved';
  private volume = 0.45;
  private running = false;

  private ensureContext(): AudioContext {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (!this.noiseBuffer) {
      const len = this.ctx.sampleRate * 0.5;
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      this.noiseBuffer = buf;
    }
    return this.ctx;
  }

  public start(profile: EngineAudioProfile, exhaustMode: ExhaustMode, initialRpm?: number): void {
    this.stop();
    const ctx = this.ensureContext();
    this.profile = profile;
    this.exhaustMode = exhaustMode;

    const master = ctx.createGain();
    master.gain.value = 0.001;
    master.connect(ctx.destination);
    this.masterGain = master;

    const shaper = ctx.createWaveShaper();
    shaper.oversample = '2x';
    this.waveshaper = shaper;

    const exhaustFilter = ctx.createBiquadFilter();
    exhaustFilter.type = 'lowpass';
    exhaustFilter.Q.value = 2.4;
    this.exhaustFilter = exhaustFilter;

    const resFilter = ctx.createBiquadFilter();
    resFilter.type = 'peaking';
    resFilter.frequency.value = profile.type === 'ev' ? 1600 : 320;
    resFilter.Q.value = 2.0;
    resFilter.gain.value = 4.5;
    this.resonanceFilter = resFilter;

    shaper.connect(exhaustFilter);
    exhaustFilter.connect(resFilter);
    resFilter.connect(master);

    // Primary combustion / inverter oscillator
    const o1 = ctx.createOscillator();
    o1.type = profile.type === 'ev' ? 'sine' : 'sawtooth';
    const g1 = ctx.createGain();
    g1.gain.value = 0.55;
    o1.connect(g1);
    g1.connect(shaper);

    // Secondary sub/harmonic oscillator
    const o2 = ctx.createOscillator();
    o2.type = profile.type === 'ev' ? 'triangle' : 'triangle';
    const g2 = ctx.createGain();
    g2.gain.value = profile.type === 'ev' ? 0.35 : 0.45;
    o2.connect(g2);
    g2.connect(shaper);

    // Upper exhaust bark harmonic
    const o3 = ctx.createOscillator();
    o3.type = profile.type === 'ev' ? 'sine' : 'sawtooth';
    const g3 = ctx.createGain();
    g3.gain.value = profile.type === 'ev' ? 0.2 : 0.22;
    o3.connect(g3);
    g3.connect(shaper);

    // Forced-induction / EV whine oscillator
    const oWhine = ctx.createOscillator();
    oWhine.type = 'sine';
    const gWhine = ctx.createGain();
    gWhine.gain.value = 0.0;
    oWhine.connect(gWhine);
    gWhine.connect(master);

    this.oscPrimary = o1;
    this.oscSecondary = o2;
    this.oscHarmonic = o3;
    this.oscWhine = oWhine;
    this.whineGain = gWhine;

    o1.start();
    o2.start();
    o3.start();
    oWhine.start();

    this.running = true;
    this.applyExhaustCharacter();
    this.updateRpm(initialRpm ?? profile.idleRpm, false);

    // Smooth ignition fade-in
    master.gain.setTargetAtTime(this.volume * 0.45, ctx.currentTime, 0.08);
  }

  public setExhaustMode(mode: ExhaustMode): void {
    this.exhaustMode = mode;
    this.applyExhaustCharacter();
  }

  public setVolume(vol: number): void {
    this.volume = Math.max(0, Math.min(1, vol));
    if (this.ctx && this.masterGain && this.running) {
      this.masterGain.gain.setTargetAtTime(this.volume * 0.55, this.ctx.currentTime, 0.05);
    }
  }

  private applyExhaustCharacter(): void {
    if (!this.waveshaper || !this.resonanceFilter || !this.profile) return;
    if (this.profile.type === 'ev') {
      this.waveshaper.curve = makeDistortionCurve(3);
      this.resonanceFilter.gain.value = 3;
      return;
    }

    if (this.exhaustMode === 'stock') {
      this.waveshaper.curve = makeDistortionCurve(14);
      this.resonanceFilter.frequency.value = 260;
      this.resonanceFilter.gain.value = 3;
    } else if (this.exhaustMode === 'valved') {
      this.waveshaper.curve = makeDistortionCurve(34);
      this.resonanceFilter.frequency.value = 420;
      this.resonanceFilter.gain.value = 6.5;
    } else {
      // Titanium race
      this.waveshaper.curve = makeDistortionCurve(58);
      this.resonanceFilter.frequency.value = 680;
      this.resonanceFilter.gain.value = 9.5;
    }
  }

  public updateRpm(rpm: number, throttleOpen: boolean): void {
    if (!this.running || !this.ctx || !this.profile) return;
    if (!this.oscPrimary || !this.oscSecondary || !this.oscHarmonic || !this.exhaustFilter || !this.masterGain) {
      return;
    }

    const now = this.ctx.currentTime;
    const clampedRpm = Math.max(this.profile.idleRpm, Math.min(this.profile.redlineRpm, rpm));
    const norm =
      (clampedRpm - this.profile.idleRpm) / Math.max(1, this.profile.redlineRpm - this.profile.idleRpm);

    // Base frequency from RPM/60 * firing order
    const rps = Math.max(6, clampedRpm / 60);
    const [m1, m2, m3] = this.profile.firingOrders;

    if (this.profile.type === 'ev') {
      const evBase = 95 + norm * 880;
      this.oscPrimary.frequency.setTargetAtTime(evBase, now, 0.03);
      this.oscSecondary.frequency.setTargetAtTime(evBase * 1.98, now, 0.03);
      this.oscHarmonic.frequency.setTargetAtTime(evBase * 3.02, now, 0.03);
      if (this.oscWhine && this.whineGain) {
        this.oscWhine.frequency.setTargetAtTime(420 + norm * 2900, now, 0.03);
        this.whineGain.gain.setTargetAtTime(this.volume * (0.04 + norm * 0.22), now, 0.04);
      }
      this.exhaustFilter.frequency.setTargetAtTime(900 + norm * 3600, now, 0.04);
      this.masterGain.gain.setTargetAtTime(this.volume * (0.08 + norm * 0.55), now, 0.04);
      return;
    }

    const f1 = Math.max(26, rps * m1);
    const f2 = Math.max(22, rps * m2 * 0.995);
    const f3 = Math.max(40, rps * m3 * 1.006);

    // Slight rev-limiter chop near 97%+ redline
    const limiterJitter = norm > 0.965 && throttleOpen ? (Math.sin(now * 85) > 0 ? 1.0 : 0.72) : 1.0;

    this.oscPrimary.frequency.setTargetAtTime(f1, now, 0.025);
    this.oscSecondary.frequency.setTargetAtTime(f2, now, 0.025);
    this.oscHarmonic.frequency.setTargetAtTime(f3, now, 0.025);

    const modeCutoffMult =
      this.exhaustMode === 'stock' ? 0.8 : this.exhaustMode === 'valved' ? 1.15 : 1.55;
    const throttleBoost = throttleOpen ? 1.32 : 0.82;
    const cutoff = Math.min(
      5400,
      (this.profile.baseCutoffHz * 0.45 + norm * this.profile.baseCutoffHz * 1.85) *
        modeCutoffMult *
        throttleBoost
    );
    this.exhaustFilter.frequency.setTargetAtTime(cutoff, now, 0.035);

    // Turbo or Supercharger whine
    if (this.oscWhine && this.whineGain) {
      if (this.profile.hasSupercharger) {
        this.oscWhine.frequency.setTargetAtTime(680 + norm * 3100, now, 0.03);
        this.whineGain.gain.setTargetAtTime(
          this.volume * (0.02 + Math.pow(norm, 1.3) * (throttleOpen ? 0.22 : 0.06)),
          now,
          0.04
        );
      } else if (this.profile.hasTurbo) {
        this.oscWhine.frequency.setTargetAtTime(950 + norm * 3400, now, 0.045);
        this.whineGain.gain.setTargetAtTime(
          this.volume * (norm > 0.3 ? (norm - 0.3) * (throttleOpen ? 0.14 : 0.03) : 0),
          now,
          0.05
        );
      } else {
        this.whineGain.gain.setTargetAtTime(0, now, 0.05);
      }
    }

    const modeVol = this.exhaustMode === 'stock' ? 0.45 : this.exhaustMode === 'valved' ? 0.62 : 0.78;
    const targetGain = this.volume * modeVol * (0.38 + norm * 0.62) * (throttleOpen ? 1.12 : 0.85) * limiterJitter;
    this.masterGain.gain.setTargetAtTime(targetGain, now, 0.035);
  }

  /**
   * Fires short overrun exhaust crackles or turbo blow-off valve chirp when lifting off high RPM.
   */
  public triggerOverrunEffect(): void {
    if (!this.running || !this.ctx || !this.profile || !this.noiseBuffer || !this.masterGain) return;
    if (this.profile.type === 'ev') return;

    const ctx = this.ctx;
    const now = ctx.currentTime;

    if (this.profile.hasTurbo) {
      // Crisp turbo blow-off chirp
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(3400, now);
      bp.frequency.exponentialRampToValueAtTime(1400, now + 0.22);
      bp.Q.value = 5.5;

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(this.volume * 0.26, now + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.24);

      src.connect(bp);
      bp.connect(g);
      g.connect(ctx.destination);
      src.start(now);
      src.stop(now + 0.26);
    }

    if (this.profile.hasCrackles && this.exhaustMode !== 'stock') {
      const popCount = this.exhaustMode === 'titanium' ? 4 : 2;
      for (let i = 0; i < popCount; i++) {
        const delay = 0.06 + i * (0.075 + Math.random() * 0.055);
        const src = ctx.createBufferSource();
        src.buffer = this.noiseBuffer;
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = 260 + Math.random() * 440;
        bp.Q.value = 1.8;

        const g = ctx.createGain();
        g.gain.setValueAtTime(0.001, now + delay);
        g.gain.linearRampToValueAtTime(
          this.volume * (this.exhaustMode === 'titanium' ? 0.34 : 0.2),
          now + delay + 0.01
        );
        g.gain.exponentialRampToValueAtTime(0.001, now + delay + 0.065);

        src.connect(bp);
        bp.connect(g);
        g.connect(ctx.destination);
        src.start(now + delay);
        src.stop(now + delay + 0.075);
      }
    }
  }

  public stop(): void {
    this.running = false;
    try {
      this.oscPrimary?.stop();
      this.oscSecondary?.stop();
      this.oscHarmonic?.stop();
      this.oscWhine?.stop();
    } catch {
      // Ignore already-stopped oscillators
    }
    this.oscPrimary = null;
    this.oscSecondary = null;
    this.oscHarmonic = null;
    this.oscWhine = null;
    this.whineGain = null;
    this.exhaustFilter = null;
    this.resonanceFilter = null;
    this.waveshaper = null;
    this.masterGain = null;
  }

  public dispose(): void {
    this.stop();
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}
