// Peaceful Web Audio API synthesizer: Indian classical Tanpura cycle + Raga Bhopali (Sa Re Ga Pa Dha) Bansuri/Santoor tones (purely instrumental)

const SA_BASE = 136.1; // Meditative Sadja (Earth-year pitch)
const SA_MID = SA_BASE * 2; // 272.2 Hz

// Just-intonation Raga Bhopali intervals: Sa, Re, Ga, Pa, Dha, Sa'
const BHOPALI_RATIOS = [1, 9 / 8, 5 / 4, 3 / 2, 5 / 3, 2];

class CosmicAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private reverbBus: GainNode | null = null;
  private padOscs: OscillatorNode[] = [];
  private tanpuraTimer: ReturnType<typeof setInterval> | null = null;
  private bansuriTimer: ReturnType<typeof setInterval> | null = null;
  private tanpuraStep = 0;
  private bansuriStep = 0;
  private isPlaying = false;

  private ensureGraph(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }

    if (!this.masterGain) {
      const ctx = this.ctx;
      const master = ctx.createGain();
      master.gain.setValueAtTime(0.0001, ctx.currentTime);

      // Warm master tone-shaper to keep highs silky
      const masterFilter = ctx.createBiquadFilter();
      masterFilter.type = 'lowpass';
      masterFilter.frequency.setValueAtTime(2200, ctx.currentTime);

      masterFilter.connect(master);
      master.connect(ctx.destination);

      // Gentle ambient echo/reverb network
      const reverbInput = ctx.createGain();
      const delayA = ctx.createDelay(1.0);
      const delayB = ctx.createDelay(1.0);
      delayA.delayTime.setValueAtTime(0.36, ctx.currentTime);
      delayB.delayTime.setValueAtTime(0.57, ctx.currentTime);

      const fbA = ctx.createGain();
      const fbB = ctx.createGain();
      fbA.gain.setValueAtTime(0.34, ctx.currentTime);
      fbB.gain.setValueAtTime(0.28, ctx.currentTime);

      const dampFilter = ctx.createBiquadFilter();
      dampFilter.type = 'lowpass';
      dampFilter.frequency.setValueAtTime(950, ctx.currentTime);

      const wetGain = ctx.createGain();
      wetGain.gain.setValueAtTime(0.42, ctx.currentTime);

      reverbInput.connect(masterFilter);
      reverbInput.connect(delayA);
      reverbInput.connect(delayB);
      delayA.connect(dampFilter);
      delayB.connect(dampFilter);
      dampFilter.connect(fbA);
      fbA.connect(delayB);
      dampFilter.connect(fbB);
      fbB.connect(delayA);
      dampFilter.connect(wetGain);
      wetGain.connect(masterFilter);

      this.masterGain = master;
      this.reverbBus = reverbInput;
    }

    return this.ctx;
  }

  /** Pluck one gentle Tanpura string with soft jawari filter swell */
  private pluckTanpuraString(freq: number, brightnessHz: number, level: number) {
    if (!this.ctx || !this.reverbBus || !this.isPlaying) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;

    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    osc1.type = 'triangle';
    osc2.type = 'sawtooth';
    osc1.frequency.setValueAtTime(freq, now);
    osc2.frequency.setValueAtTime(freq * 1.0018, now); // subtle jawari beat shimmer

    const mix2 = ctx.createGain();
    mix2.gain.setValueAtTime(0.22, now);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.Q.setValueAtTime(1.4, now);
    filter.frequency.setValueAtTime(freq * 1.8, now);
    filter.frequency.exponentialRampToValueAtTime(brightnessHz, now + 0.35);
    filter.frequency.exponentialRampToValueAtTime(freq * 1.5, now + 3.4);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(level, now + 0.14);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 3.8);

    osc1.connect(filter);
    osc2.connect(mix2);
    mix2.connect(filter);
    filter.connect(env);
    env.connect(this.reverbBus);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + 3.9);
    osc2.stop(now + 3.9);
  }

  /** Soft breathy Bansuri-like meditative note */
  private playBansuriNote(freq: number, durationSec = 3.2, peak = 0.12) {
    if (!this.ctx || !this.reverbBus || !this.isPlaying) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;

    const carrier = ctx.createOscillator();
    const overtone = ctx.createOscillator();
    carrier.type = 'sine';
    overtone.type = 'sine';
    carrier.frequency.setValueAtTime(freq, now);
    overtone.frequency.setValueAtTime(freq * 2, now);

    // Subtle expressive vibrato
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.frequency.setValueAtTime(4.2, now);
    lfoGain.gain.setValueAtTime(1.4, now);
    lfo.connect(lfoGain);
    lfoGain.connect(carrier.frequency);

    const overtoneGain = ctx.createGain();
    overtoneGain.gain.setValueAtTime(0.12, now);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(peak, now + 0.55);
    env.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

    carrier.connect(env);
    overtone.connect(overtoneGain);
    overtoneGain.connect(env);
    env.connect(this.reverbBus);

    lfo.start(now);
    carrier.start(now);
    overtone.start(now);
    lfo.stop(now + durationSec + 0.1);
    carrier.stop(now + durationSec + 0.1);
    overtone.stop(now + durationSec + 0.1);
  }

  /** Soft Santoor / Jal Tarang chime in Raga Bhopali */
  private playSantoorBell(freq: number, peak = 0.14, decaySec = 1.6) {
    if (!this.ctx || !this.reverbBus || !this.isPlaying) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;

    const fundamental = ctx.createOscillator();
    const harmonic = ctx.createOscillator();
    fundamental.type = 'sine';
    harmonic.type = 'sine';
    fundamental.frequency.setValueAtTime(freq, now);
    harmonic.frequency.setValueAtTime(freq * 2, now);

    const harmGain = ctx.createGain();
    harmGain.gain.setValueAtTime(0.2, now);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(peak, now + 0.025);
    env.gain.exponentialRampToValueAtTime(0.0001, now + decaySec);

    fundamental.connect(env);
    harmonic.connect(harmGain);
    harmGain.connect(env);
    env.connect(this.reverbBus);

    fundamental.start(now);
    harmonic.start(now);
    fundamental.stop(now + decaySec + 0.08);
    harmonic.stop(now + decaySec + 0.08);
  }

  public start() {
    if (this.isPlaying) return;
    const ctx = this.ensureGraph();
    if (!ctx || !this.masterGain || !this.reverbBus) return;

    const now = ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setValueAtTime(0.0001, now);
    this.masterGain.gain.linearRampToValueAtTime(0.32, now + 1.4);

    // Subtle warm low foundation pad (Sa + Pa)
    const padFreqs = [SA_BASE, SA_BASE * 1.5];
    this.padOscs = padFreqs.map((f, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now);
      g.gain.setValueAtTime(idx === 0 ? 0.09 : 0.045, now);
      osc.connect(g);
      g.connect(this.reverbBus!);
      osc.start(now);
      return osc;
    });

    this.isPlaying = true;
    this.tanpuraStep = 0;
    this.bansuriStep = 0;

    // 4-string Tanpura cycle: Pa (low) -> Sa' -> Sa' -> Sa (deep)
    const tanpuraCycle = [
      { freq: SA_BASE * 1.5, bright: 620, level: 0.11 },
      { freq: SA_MID, bright: 780, level: 0.1 },
      { freq: SA_MID * 1.001, bright: 740, level: 0.095 },
      { freq: SA_BASE, bright: 520, level: 0.14 },
    ];

    const triggerTanpura = () => {
      const s = tanpuraCycle[this.tanpuraStep % tanpuraCycle.length];
      this.pluckTanpuraString(s.freq, s.bright, s.level);
      this.tanpuraStep += 1;
    };

    // Gentle Bansuri phrase in Raga Bhopali every ~6.5s
    const bansuriPattern = [0, 2, 3, 4, 3, 2, 1, 0];
    const triggerBansuri = () => {
      const ratio = BHOPALI_RATIOS[bansuriPattern[this.bansuriStep % bansuriPattern.length]];
      this.playBansuriNote(SA_MID * ratio, 3.6, 0.085);
      this.bansuriStep += 1;
    };

    triggerTanpura();
    this.tanpuraTimer = setInterval(triggerTanpura, 1350);
    setTimeout(() => {
      if (this.isPlaying) triggerBansuri();
    }, 1800);
    this.bansuriTimer = setInterval(triggerBansuri, 6400);
  }

  public stop() {
    this.stopNarration();
    if (this.tanpuraTimer) {
      clearInterval(this.tanpuraTimer);
      this.tanpuraTimer = null;
    }
    if (this.bansuriTimer) {
      clearInterval(this.bansuriTimer);
      this.bansuriTimer = null;
    }
    if (!this.ctx || !this.isPlaying) return;

    const now = this.ctx.currentTime;
    if (this.masterGain) {
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setValueAtTime(Math.max(this.masterGain.gain.value, 0.0001), now);
      this.masterGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.55);
    }

    const oscsToStop = this.padOscs;
    this.padOscs = [];
    this.isPlaying = false;
    setTimeout(() => {
      oscsToStop.forEach((osc) => {
        try {
          osc.stop();
          osc.disconnect();
        } catch {
          // Already stopped
        }
      });
    }, 600);
  }

  public playBoundaryChime(kind: 'tithi' | 'nakshatra') {
    if (!this.isPlaying) return;
    const freq = kind === 'nakshatra' ? SA_MID * (3 / 2) : SA_MID * (5 / 4);
    this.playSantoorBell(freq, 0.11, 1.3);
  }

  /** Soft rising Bansuri breath glide between tour chapters */
  public playWarpWhoosh() {
    if (!this.isPlaying) return;
    this.playBansuriNote(SA_MID * (3 / 2), 1.4, 0.075);
  }

  /** Gentle Raga Bhopali Santoor chime for tour chapters */
  public playChapterNote(stepIndex: number) {
    if (!this.isPlaying) return;
    const ratio = BHOPALI_RATIOS[stepIndex % BHOPALI_RATIOS.length];
    this.playSantoorBell(SA_MID * ratio, 0.13, 1.8);
  }

  /** Serene ascending Sa-Ga-Pa-Sa' arpeggio when Moon catches Sun */
  public playCelebrationChord() {
    if (!this.isPlaying) return;
    const chord = [1, 5 / 4, 3 / 2, 2];
    chord.forEach((ratio, idx) => {
      setTimeout(() => {
        if (this.isPlaying) {
          this.playSantoorBell(SA_MID * ratio, 0.11, 2.2);
        }
      }, idx * 140);
    });
  }

  public speakNarration(text: string, lang: 'hi' | 'en') {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = lang === 'hi' ? 'hi-IN' : 'en-US';
      utterance.rate = 0.96;
      utterance.pitch = 1.02;
      window.speechSynthesis.speak(utterance);
    } catch {
      // Ignore speech synthesis errors
    }
  }

  public stopNarration() {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
    } catch {
      // Ignore
    }
  }
}

export const cosmicAudio = new CosmicAudioEngine();
