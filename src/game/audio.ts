import { AudioSettings } from './types';

export type MusicTrack = 'none' | 'sad_piano' | 'chase' | 'fight' | 'happy_end';
export type AmbienceTrack = 'none' | 'wind_night' | 'bazaar_day' | 'crowd' | 'wind_roof' | 'alley';

class ProceduralAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private ambGain: GainNode | null = null;
  private ambSource: AudioBufferSourceNode | null = null;
  private ambFilter: BiquadFilterNode | null = null;

  private settings: AudioSettings = { musicVolume: 0.65, sfxVolume: 0.8, muted: false };
  private currentMusic: MusicTrack = 'none';
  private currentAmb: AmbienceTrack = 'none';
  private musicTimer: number | null = null;
  private musicStep = 0;
  private noiseBuffer: AudioBuffer | null = null;

  unlock(): void {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.musicGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();
      this.ambGain = this.ctx.createGain();

      this.musicGain.connect(this.masterGain);
      this.sfxGain.connect(this.masterGain);
      this.ambGain.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);

      this.createNoiseBuffer();
      this.applyVolumes();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  private createNoiseBuffer(): void {
    if (!this.ctx) return;
    const len = this.ctx.sampleRate * 2;
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.04 * white) / 1.04;
      data[i] = last * 3.2;
    }
    this.noiseBuffer = buffer;
  }

  setSettings(settings: AudioSettings): void {
    this.settings = { ...settings };
    this.applyVolumes();
  }

  private applyVolumes(): void {
    if (!this.ctx || !this.masterGain || !this.musicGain || !this.sfxGain || !this.ambGain) return;
    const now = this.ctx.currentTime;
    this.masterGain.gain.setTargetAtTime(this.settings.muted ? 0 : 1, now, 0.03);
    this.musicGain.gain.setTargetAtTime(this.settings.musicVolume * 0.42, now, 0.05);
    this.sfxGain.gain.setTargetAtTime(this.settings.sfxVolume * 0.72, now, 0.03);
    this.ambGain.gain.setTargetAtTime(this.settings.musicVolume * 0.24, now, 0.08);
  }

  setMusic(track: MusicTrack): void {
    if (this.currentMusic === track) return;
    this.currentMusic = track;
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
    this.musicStep = 0;
    if (track === 'none') return;

    const intervalMs =
      track === 'chase' ? 165 : track === 'fight' ? 190 : track === 'happy_end' ? 420 : 540;

    this.musicTimer = window.setInterval(() => {
      this.playMusicBeat(track, this.musicStep++);
    }, intervalMs);
  }

  private playMusicBeat(track: MusicTrack, step: number): void {
    if (!this.ctx || !this.musicGain || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;

    if (track === 'sad_piano') {
      // Sparse tender D-minor / Bhairavi-inflected piano notes
      const notes = [293.66, 0, 349.23, 329.63, 261.63, 0, 220.0, 0, 293.66, 440.0, 0, 392.0, 349.23, 0, 293.66, 0];
      const freq = notes[step % notes.length];
      if (freq > 0) {
        this.synthTone(freq, 'triangle', 0.9, 0.22, this.musicGain, 0.02);
        this.synthTone(freq * 0.5, 'sine', 1.1, 0.14, this.musicGain, 0.03);
      }
    } else if (track === 'chase') {
      // Urgent Ashpur tabla-like percussion + driving modal bass
      const bassPattern = [146.83, 0, 146.83, 155.56, 174.61, 0, 146.83, 130.81];
      const leadPattern = [0, 587.33, 0, 622.25, 587.33, 523.25, 0, 440.0];
      const b = bassPattern[step % bassPattern.length];
      if (b > 0) this.synthTone(b, 'sawtooth', 0.14, 0.18, this.musicGain, 0.005, 620);
      const l = leadPattern[step % leadPattern.length];
      if (l > 0 && step % 16 >= 8) this.synthTone(l, 'triangle', 0.12, 0.11, this.musicGain, 0.005);

      // Tabla/dhol pulse
      if (step % 4 === 0) {
        this.synthDrum(115, 48, 0.12, 0.34, this.musicGain);
      } else if (step % 2 === 1) {
        this.synthDrum(290, 190, 0.05, 0.14, this.musicGain);
      }
    } else if (track === 'fight') {
      // Heavy tense alley brawl stomp + low pulse
      const riff = [110, 110, 0, 130.81, 116.54, 0, 98, 110];
      const f = riff[step % riff.length];
      if (f > 0) this.synthTone(f, 'sawtooth', 0.18, 0.22, this.musicGain, 0.004, 480);
      if (step % 2 === 0) this.synthDrum(95, 42, 0.13, 0.36, this.musicGain);
      if (step % 4 === 2) this.synthNoiseBurst(0.06, 1800, 0.16, this.musicGain);
    } else if (track === 'happy_end') {
      // Warm sunlit major-pentatonic resolution
      const notes = [293.66, 369.99, 440.0, 587.33, 493.88, 440.0, 369.99, 0];
      const f = notes[step % notes.length];
      if (f > 0) {
        this.synthTone(f, 'sine', 0.72, 0.2, this.musicGain, 0.03);
        this.synthTone(f * 0.5, 'triangle', 0.85, 0.1, this.musicGain, 0.04);
      }
      if (step % 4 === 0) {
        this.synthTone(146.83, 'sine', 1.4, 0.15, this.musicGain, 0.06);
      }
    }
    void now;
  }

  setAmbience(track: AmbienceTrack): void {
    if (this.currentAmb === track) return;
    this.currentAmb = track;
    if (!this.ctx || !this.ambGain || !this.noiseBuffer) return;

    if (this.ambSource) {
      try {
        this.ambSource.stop();
      } catch {
        // Ignore
      }
      this.ambSource.disconnect();
      this.ambSource = null;
    }

    if (track === 'none') return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = track === 'wind_roof' || track === 'wind_night' ? 'bandpass' : 'lowpass';
    filter.frequency.value =
      track === 'wind_roof'
        ? 620
        : track === 'wind_night'
          ? 340
          : track === 'crowd'
            ? 920
            : track === 'bazaar_day'
              ? 640
              : 320;
    filter.Q.value = track === 'wind_roof' ? 2.4 : 1.0;

    src.connect(filter);
    filter.connect(this.ambGain);
    src.start();
    this.ambSource = src;
    this.ambFilter = filter;
  }

  setCrowdIntensity(intensity: number): void {
    if (!this.ambFilter || !this.ctx) return;
    if (this.currentAmb === 'bazaar_day' || this.currentAmb === 'crowd') {
      const targetFreq = 580 + intensity * 680;
      this.ambFilter.frequency.setTargetAtTime(targetFreq, this.ctx.currentTime, 0.12);
    }
  }

  playSfx(name: string): void {
    if (!this.ctx || !this.sfxGain || this.ctx.state !== 'running') return;

    switch (name) {
      case 'sfx_step_ground':
        this.synthNoiseBurst(0.04, 420 + Math.random() * 140, 0.14, this.sfxGain);
        break;
      case 'sfx_step_roof':
        this.synthDrum(190 + Math.random() * 40, 95, 0.05, 0.18, this.sfxGain);
        break;
      case 'sfx_jump':
        this.synthSweep(220, 520, 'triangle', 0.14, 0.24, this.sfxGain);
        break;
      case 'sfx_land':
        this.synthDrum(125, 45, 0.09, 0.28, this.sfxGain);
        this.synthNoiseBurst(0.06, 520, 0.15, this.sfxGain);
        break;
      case 'sfx_slide':
        this.synthNoiseBurst(0.28, 1100, 0.22, this.sfxGain);
        break;
      case 'sfx_climb':
        this.synthDrum(260, 180, 0.045, 0.16, this.sfxGain);
        break;
      case 'sfx_roll':
        this.synthNoiseBurst(0.18, 720, 0.22, this.sfxGain);
        this.synthSweep(300, 160, 'sine', 0.16, 0.18, this.sfxGain);
        break;
      case 'sfx_hit':
      case 'sfx_cart_bump':
        this.synthDrum(150, 42, 0.18, 0.45, this.sfxGain);
        this.synthNoiseBurst(0.12, 900, 0.3, this.sfxGain);
        break;
      case 'sfx_heart_lost':
        this.synthSweep(340, 140, 'sawtooth', 0.28, 0.28, this.sfxGain);
        break;
      case 'sfx_whoosh':
      case 'sfx_stick_swing':
        this.synthNoiseBurst(0.11, 1600, 0.2, this.sfxGain);
        this.synthSweep(420, 180, 'sine', 0.1, 0.12, this.sfxGain);
        break;
      case 'sfx_punch_hit':
        this.synthDrum(200, 62, 0.11, 0.42, this.sfxGain);
        this.synthNoiseBurst(0.07, 1400, 0.28, this.sfxGain);
        break;
      case 'sfx_kick_hit':
        this.synthDrum(155, 38, 0.18, 0.55, this.sfxGain);
        this.synthNoiseBurst(0.12, 1200, 0.35, this.sfxGain);
        break;
      case 'sfx_body_fall':
        this.synthDrum(95, 34, 0.24, 0.48, this.sfxGain);
        this.synthNoiseBurst(0.15, 420, 0.22, this.sfxGain);
        break;
      case 'sfx_chicken':
        this.synthSweep(680, 980, 'sawtooth', 0.08, 0.18, this.sfxGain);
        window.setTimeout(() => this.synthSweep(880, 560, 'sawtooth', 0.1, 0.16, this.sfxGain!), 95);
        break;
      case 'sfx_crate_push':
        this.synthNoiseBurst(0.12, 260, 0.22, this.sfxGain);
        break;
      case 'sfx_rope_pull':
        this.synthSweep(240, 390, 'triangle', 0.18, 0.24, this.sfxGain);
        break;
      case 'sfx_cloth_drop':
        this.synthNoiseBurst(0.32, 680, 0.32, this.sfxGain);
        this.synthDrum(110, 48, 0.22, 0.3, this.sfxGain);
        break;
      case 'sfx_puzzle_solved':
        this.synthTone(523.25, 'triangle', 0.25, 0.26, this.sfxGain, 0.008);
        window.setTimeout(() => this.synthTone(659.25, 'triangle', 0.28, 0.26, this.sfxGain!, 0.008), 110);
        window.setTimeout(() => this.synthTone(783.99, 'triangle', 0.42, 0.3, this.sfxGain!, 0.008), 220);
        break;
      case 'sfx_grab':
        this.synthSweep(320, 620, 'triangle', 0.12, 0.26, this.sfxGain);
        break;
      case 'sfx_stomach_growl':
        this.synthSweep(92, 62, 'sawtooth', 0.52, 0.2, this.sfxGain);
        break;
      case 'sfx_tin_empty':
        this.synthTone(940, 'square', 0.08, 0.14, this.sfxGain, 0.004, 1800);
        window.setTimeout(() => this.synthTone(1120, 'square', 0.09, 0.12, this.sfxGain!, 0.004, 1800), 100);
        break;
      case 'sfx_door_bang':
        this.synthDrum(85, 28, 0.34, 0.65, this.sfxGain);
        this.synthNoiseBurst(0.2, 480, 0.4, this.sfxGain);
        break;
      case 'vo_grub_thief':
      case 'vo_grub_catch':
        this.synthSweep(185, 130, 'sawtooth', 0.3, 0.26, this.sfxGain);
        window.setTimeout(() => this.synthSweep(220, 145, 'sawtooth', 0.26, 0.24, this.sfxGain!), 180);
        break;
      case 'vo_shopboy_taunt':
        this.synthSweep(270, 210, 'sawtooth', 0.22, 0.18, this.sfxGain);
        break;
      case 'sfx_star':
      case 'sfx_mission_complete':
        this.synthTone(587.33, 'sine', 0.3, 0.26, this.sfxGain, 0.01);
        window.setTimeout(() => this.synthTone(880, 'sine', 0.45, 0.28, this.sfxGain!, 0.01), 130);
        break;
      case 'sfx_ui_click':
      case 'sfx_ui_next_line':
      default:
        this.synthTone(520, 'sine', 0.06, 0.14, this.sfxGain, 0.004);
        break;
    }
  }

  private synthTone(
    freq: number,
    type: OscillatorType,
    duration: number,
    vol: number,
    dest: AudioNode,
    attack = 0.01,
    lowpassHz?: number,
  ): void {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(vol, now + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    if (lowpassHz) {
      const filt = this.ctx.createBiquadFilter();
      filt.type = 'lowpass';
      filt.frequency.value = lowpassHz;
      osc.connect(filt);
      filt.connect(gain);
    } else {
      osc.connect(gain);
    }
    gain.connect(dest);
    osc.start(now);
    osc.stop(now + duration + 0.03);
  }

  private synthSweep(
    startFreq: number,
    endFreq: number,
    type: OscillatorType,
    duration: number,
    vol: number,
    dest: AudioNode,
  ): void {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(startFreq, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(dest);
    osc.start(now);
    osc.stop(now + duration + 0.03);
  }

  private synthDrum(
    startFreq: number,
    endFreq: number,
    duration: number,
    vol: number,
    dest: AudioNode,
  ): void {
    this.synthSweep(startFreq, endFreq, 'sine', duration, vol, dest);
  }

  private synthNoiseBurst(duration: number, cutoffHz: number, vol: number, dest: AudioNode): void {
    if (!this.ctx || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filt = this.ctx.createBiquadFilter();
    filt.type = 'bandpass';
    filt.frequency.value = cutoffHz;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    src.connect(filt);
    filt.connect(gain);
    gain.connect(dest);
    src.start(now);
    src.stop(now + duration + 0.03);
  }

  dispose(): void {
    this.setMusic('none');
    this.setAmbience('none');
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}

export const soundEngine = new ProceduralAudioEngine();
