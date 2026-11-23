// Procedural Web Audio API Chiptune Music Sequencer & Retro SFX Synthesizer
// Supports real-time Sun/Moon dynamic low-pass filter & harmonic timbre shifts!

const NOTE_FREQ = {};
const NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
for (let oct = 1; oct <= 7; oct++) {
  for (let i = 0; i < 12; i++) {
    const midi = (oct + 1) * 12 + i;
    NOTE_FREQ[`${NAMES[i]}${oct}`] = 440 * Math.pow(2, (midi - 69) / 12);
  }
}

const TRACKS = {
  title: {
    bpm: 118,
    lead: ['E5', null, 'G5', 'A5', 'B5', null, 'A5', 'G5', 'E5', null, 'D5', 'E5', 'G5', null, null, null,
           'A5', null, 'B5', 'C6', 'B5', null, 'G5', 'E5', 'D5', null, 'E5', 'G5', 'E5', null, null, null],
    bass: ['C3', null, 'G2', null, 'A2', null, 'E2', null, 'F2', null, 'C3', null, 'G2', null, 'D3', null,
           'A2', null, 'E3', null, 'G2', null, 'D3', null, 'F2', null, 'G2', null, 'C3', null, 'G2', null],
    arp:  ['C4', 'E4', 'G4', 'B4', 'A3', 'C4', 'E4', 'A4', 'F3', 'A3', 'C4', 'F4', 'G3', 'B3', 'D4', 'G4',
           'A3', 'C4', 'E4', 'A4', 'G3', 'B3', 'D4', 'G4', 'F3', 'A3', 'G3', 'B3', 'C4', 'E4', 'G4', 'C5'],
  },
  meadow: {
    bpm: 146,
    lead: ['G5', 'A5', 'B5', null, 'D6', null, 'B5', 'A5', 'G5', null, 'E5', 'G5', 'A5', null, null, null,
           'A5', 'B5', 'C6', null, 'E6', null, 'D6', 'C6', 'B5', null, 'A5', 'G5', 'D6', null, null, null,
           'E6', null, 'D6', 'C6', 'B5', 'C6', 'D6', null, 'C6', 'B5', 'A5', 'G5', 'A5', null, null, null,
           'G5', 'A5', 'B5', 'D6', 'E6', null, 'D6', 'B5', 'G5', null, 'A5', 'B5', 'G5', null, null, null],
    bass: ['G2', null, 'D3', null, 'G2', null, 'D3', null, 'E2', null, 'B2', null, 'A2', null, 'E3', null,
           'C3', null, 'G2', null, 'C3', null, 'G2', null, 'D3', null, 'A2', null, 'D3', null, 'A2', null,
           'C3', null, 'G2', null, 'B2', null, 'G2', null, 'A2', null, 'E2', null, 'D2', null, 'A2', null,
           'G2', null, 'D3', null, 'C3', null, 'D3', null, 'G2', null, 'D3', null, 'G2', null, null, null],
    arp:  ['G4', 'B4', 'D5', 'G5', 'G4', 'B4', 'D5', 'G5', 'E4', 'G4', 'B4', 'E5', 'A4', 'C5', 'E5', 'A5',
           'C4', 'E4', 'G4', 'C5', 'C4', 'E4', 'G4', 'C5', 'D4', 'F#4', 'A4', 'D5', 'D4', 'F#4', 'A4', 'D5',
           'C4', 'E4', 'G4', 'C5', 'B3', 'D4', 'G4', 'B4', 'A3', 'C4', 'E4', 'A4', 'D4', 'F#4', 'A4', 'D5',
           'G4', 'B4', 'D5', 'G5', 'C4', 'E4', 'D4', 'F#4', 'G4', 'B4', 'D5', 'G5', 'G4', 'B4', 'D5', null],
  },
  cavern: {
    bpm: 122,
    lead: ['E5', null, 'G5', null, 'B5', null, 'A5', 'G5', 'F#5', null, 'D5', null, 'E5', null, null, null,
           'B5', null, 'C6', null, 'B5', 'A5', 'G5', 'F#5', 'E5', null, 'F#5', 'G5', 'B4', null, null, null,
           'E5', 'F#5', 'G5', 'B5', 'D6', null, 'C6', 'B5', 'A5', null, 'G5', 'F#5', 'G5', null, null, null,
           'C6', null, 'B5', 'A5', 'G5', null, 'F#5', 'D5', 'E5', null, null, null, null, null, null, null],
    bass: ['E2', null, 'B2', null, 'E2', null, 'B2', null, 'D2', null, 'A2', null, 'E2', null, 'B2', null,
           'C2', null, 'G2', null, 'D2', null, 'A2', null, 'E2', null, 'B2', null, 'B1', null, 'F#2', null,
           'E2', null, 'B2', null, 'G2', null, 'D3', null, 'A2', null, 'E3', null, 'E2', null, 'B2', null,
           'C2', null, 'G2', null, 'D2', null, 'A2', null, 'E2', null, 'B2', null, 'E2', null, null, null],
    arp:  ['E4', 'G4', 'B4', 'E5', 'E4', 'G4', 'B4', 'E5', 'D4', 'F#4', 'A4', 'D5', 'E4', 'G4', 'B4', 'E5',
           'C4', 'E4', 'G4', 'C5', 'D4', 'F#4', 'A4', 'D5', 'E4', 'G4', 'B4', 'E5', 'B3', 'D#4', 'F#4', 'B4',
           'E4', 'G4', 'B4', 'E5', 'G4', 'B4', 'D5', 'G5', 'A4', 'C5', 'E5', 'A5', 'E4', 'G4', 'B4', 'E5',
           'C4', 'E4', 'G4', 'C5', 'D4', 'F#4', 'A4', 'D5', 'E4', 'G4', 'B4', 'E5', 'E4', 'B4', 'G4', null],
  },
  skyforge: {
    bpm: 158,
    lead: ['A5', null, 'C6', 'D6', 'E6', null, 'D6', 'C6', 'A5', 'G5', 'A5', 'C6', 'G5', null, null, null,
           'F5', 'G5', 'A5', 'C6', 'D6', null, 'C6', 'A5', 'G5', null, 'E5', 'G5', 'A5', null, null, null,
           'E6', null, 'E6', 'F6', 'E6', 'D6', 'C6', 'A5', 'D6', null, 'C6', 'D6', 'E6', null, null, null,
           'G6', null, 'E6', 'D6', 'C6', 'D6', 'E6', 'C6', 'A5', null, 'G5', 'E5', 'A5', null, null, null],
    bass: ['A2', 'A2', 'E3', null, 'A2', 'A2', 'E3', null, 'F2', 'F2', 'C3', null, 'G2', 'G2', 'D3', null,
           'F2', 'F2', 'C3', null, 'D2', 'D2', 'A2', null, 'E2', 'E2', 'B2', null, 'A2', 'E2', 'A2', null,
           'C3', 'C3', 'G2', null, 'A2', 'A2', 'E2', null, 'D2', 'D2', 'A2', null, 'E2', 'E2', 'B2', null,
           'F2', 'F2', 'G2', 'G2', 'A2', 'A2', 'C3', null, 'E2', 'E2', 'G2', null, 'A2', null, null, null],
    arp:  ['A4', 'C5', 'E5', 'A5', 'A4', 'C5', 'E5', 'A5', 'F4', 'A4', 'C5', 'F5', 'G4', 'B4', 'D5', 'G5',
           'F4', 'A4', 'C5', 'F5', 'D4', 'F4', 'A4', 'D5', 'E4', 'G#4', 'B4', 'E5', 'A4', 'C5', 'E5', 'A5',
           'C5', 'E5', 'G5', 'C6', 'A4', 'C5', 'E5', 'A5', 'D4', 'F4', 'A4', 'D5', 'E4', 'G#4', 'B4', 'E5',
           'F4', 'A4', 'G4', 'B4', 'A4', 'C5', 'E5', 'A5', 'E4', 'G4', 'B4', 'E5', 'A4', 'C5', 'E5', null],
  },
  boss: {
    bpm: 168,
    lead: ['D5', 'D5', 'F5', 'G5', 'A5', null, 'G5', 'F5', 'E5', 'E5', 'G5', 'A5', 'A#5', null, 'A5', 'G5',
           'D6', null, 'C6', 'A#5', 'A5', 'G5', 'F5', 'E5', 'F5', 'G5', 'A5', null, 'E5', null, 'C#5', null,
           'D5', 'F5', 'A5', 'D6', 'C6', null, 'A#5', 'A5', 'G5', 'A#5', 'D6', 'C6', 'A#5', null, 'A5', 'G5',
           'A5', null, 'G5', 'F5', 'E5', 'F5', 'G5', 'E5', 'D5', null, 'A4', 'C#5', 'D5', null, null, null],
    bass: ['D2', 'D2', 'D3', 'D2', 'D2', 'D2', 'A2', 'C3', 'A#1', 'A#1', 'A#2', 'A#1', 'C2', 'C2', 'C3', 'C2',
           'D2', 'D2', 'D3', 'D2', 'F2', 'F2', 'C3', 'F2', 'G2', 'G2', 'A2', 'A2', 'A1', 'A1', 'E2', 'A2',
           'D2', 'D2', 'D3', 'D2', 'A#1', 'A#1', 'F2', 'A#2', 'G1', 'G1', 'D2', 'G2', 'C2', 'C2', 'G2', 'C3',
           'A1', 'A1', 'E2', 'A2', 'G1', 'A1', 'A#1', 'C2', 'D2', 'D2', 'A1', 'C#2', 'D2', null, 'D2', null],
    arp:  ['D4', 'F4', 'A4', 'D5', 'D4', 'F4', 'A4', 'D5', 'A#3', 'D4', 'F4', 'A#4', 'C4', 'E4', 'G4', 'C5',
           'D4', 'F4', 'A4', 'D5', 'F4', 'A4', 'C5', 'F5', 'G4', 'A#4', 'A4', 'C#5', 'A3', 'C#4', 'E4', 'A4',
           'D4', 'F4', 'A4', 'D5', 'A#3', 'D4', 'F4', 'A#4', 'G3', 'A#3', 'D4', 'G4', 'C4', 'E4', 'G4', 'C5',
           'A3', 'C#4', 'E4', 'A4', 'G3', 'A3', 'A#3', 'C4', 'D4', 'F4', 'A4', 'D5', 'D4', 'F4', 'A4', null],
  },
};

export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.musicGain = null;
    this.musicFilter = null;
    this.sfxGain = null;
    this.enabled = true;
    this.realm = 'sun';
    this.currentTrack = null;
    this.step = 0;
    this.nextNoteTime = 0;
    this.timerId = null;
    this.noiseBuffer = null;
  }

  unlock() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();

      this.master = this.ctx.createGain();
      this.master.gain.value = this.enabled ? 0.55 : 0;
      this.master.connect(this.ctx.destination);

      this.musicFilter = this.ctx.createBiquadFilter();
      this.musicFilter.type = 'lowpass';
      this.musicFilter.frequency.value = 6500;
      this.musicFilter.Q.value = 1.2;

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = 0.24;
      this.musicFilter.connect(this.musicGain);
      this.musicGain.connect(this.master);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = 0.55;
      this.sfxGain.connect(this.master);

      // Build reusable noise buffer
      const sr = this.ctx.sampleRate;
      const buf = this.ctx.createBuffer(1, sr * 0.5, sr);
      const data = buf.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      this.noiseBuffer = buf;
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  toggleMute() {
    this.enabled = !this.enabled;
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(this.enabled ? 0.55 : 0, this.ctx.currentTime, 0.03);
    }
    return this.enabled;
  }

  setRealm(realm) {
    this.realm = realm;
    if (this.musicFilter && this.ctx) {
      const targetFreq = realm === 'moon' ? 1450 : 6800;
      this.musicFilter.frequency.setTargetAtTime(targetFreq, this.ctx.currentTime, 0.08);
    }
  }

  playMusic(trackName) {
    if (this.currentTrack === trackName && this.timerId) return;
    this.currentTrack = trackName;
    this.step = 0;
    if (!this.ctx) return;
    this.nextNoteTime = this.ctx.currentTime + 0.04;
    if (this.timerId) clearInterval(this.timerId);
    this.timerId = setInterval(() => this._scheduleMusic(), 30);
  }

  stopMusic() {
    if (this.timerId) {
      clearInterval(this.timerId);
      this.timerId = null;
    }
    this.currentTrack = null;
  }

  _scheduleMusic() {
    if (!this.ctx || !this.currentTrack || !this.enabled) return;
    const track = TRACKS[this.currentTrack];
    if (!track) return;
    const stepDur = 60 / track.bpm / 2; // 8th notes
    while (this.nextNoteTime < this.ctx.currentTime + 0.14) {
      const idx = this.step % track.lead.length;
      const t = this.nextNoteTime;
      const isMoon = this.realm === 'moon';

      const leadNote = track.lead[idx];
      if (leadNote && NOTE_FREQ[leadNote]) {
        const freq = isMoon ? NOTE_FREQ[leadNote] * 1.0 : NOTE_FREQ[leadNote];
        this._musicVoice(freq, isMoon ? 'triangle' : 'square', t, stepDur * 0.85, isMoon ? 0.22 : 0.13);
        if (isMoon) {
          // Dreamy octave bell shimmer in Moon-Realm
          this._musicVoice(freq * 2, 'sine', t, stepDur * 0.65, 0.055);
        }
      }

      const bassNote = track.bass[idx];
      if (bassNote && NOTE_FREQ[bassNote]) {
        this._musicVoice(NOTE_FREQ[bassNote], 'triangle', t, stepDur * 0.9, 0.24);
      }

      const arpNote = track.arp[idx];
      if (arpNote && NOTE_FREQ[arpNote]) {
        this._musicVoice(NOTE_FREQ[arpNote], isMoon ? 'sine' : 'square', t, stepDur * 0.48, isMoon ? 0.08 : 0.048);
      }

      // Light chiptune drum groove
      if (idx % 4 === 0) {
        this._musicKick(t, isMoon ? 0.12 : 0.22);
      } else if (idx % 4 === 2) {
        this._musicHat(t, isMoon ? 0.04 : 0.08);
      }

      this.nextNoteTime += stepDur;
      this.step++;
    }
  }

  _musicVoice(freq, type, time, dur, vol) {
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, time);
    g.gain.setValueAtTime(0.001, time);
    g.gain.linearRampToValueAtTime(vol, time + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0008, time + dur);
    osc.connect(g);
    g.connect(this.musicFilter);
    osc.start(time);
    osc.stop(time + dur + 0.01);
  }

  _musicKick(time, vol) {
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(140, time);
    osc.frequency.exponentialRampToValueAtTime(38, time + 0.08);
    g.gain.setValueAtTime(vol, time);
    g.gain.exponentialRampToValueAtTime(0.001, time + 0.09);
    osc.connect(g);
    g.connect(this.musicFilter);
    osc.start(time);
    osc.stop(time + 0.1);
  }

  _musicHat(time, vol) {
    if (!this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const hp = this.ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 5000;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, time);
    g.gain.exponentialRampToValueAtTime(0.001, time + 0.045);
    src.connect(hp);
    hp.connect(g);
    g.connect(this.musicFilter);
    src.start(time);
    src.stop(time + 0.05);
  }

  _tone(f0, f1, dur, type = 'square', vol = 0.25, delay = 0) {
    if (!this.ctx || !this.enabled) return;
    const t = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(f0, t);
    if (f1 !== f0) osc.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  _noise(dur, vol = 0.25, filterFreq = 1200, filterType = 'lowpass', delay = 0) {
    if (!this.ctx || !this.enabled || !this.noiseBuffer) return;
    const t = this.ctx.currentTime + delay;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const flt = this.ctx.createBiquadFilter();
    flt.type = filterType;
    flt.frequency.setValueAtTime(filterFreq, t);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(flt);
    flt.connect(g);
    g.connect(this.sfxGain);
    src.start(t);
    src.stop(t + dur + 0.02);
  }

  playJump(doubleJump = false) {
    this._tone(doubleJump ? 340 : 230, doubleJump ? 760 : 580, 0.13, 'square', 0.19);
    if (doubleJump) this._tone(520, 980, 0.11, 'triangle', 0.18, 0.03);
  }

  playWallJump() {
    this._tone(290, 680, 0.11, 'square', 0.18);
    this._noise(0.05, 0.14, 2400, 'highpass');
  }

  playLand() {
    this._noise(0.045, 0.12, 420, 'lowpass');
  }

  playPhase(toRealm) {
    if (toRealm === 'moon') {
      this._tone(660, 290, 0.18, 'sine', 0.28);
      this._tone(990, 1480, 0.2, 'triangle', 0.18, 0.03);
    } else {
      this._tone(260, 740, 0.16, 'sawtooth', 0.17);
      this._tone(520, 1040, 0.16, 'square', 0.14, 0.02);
    }
  }

  playDash(volt = false) {
    this._noise(0.12, 0.24, volt ? 3200 : 1800, 'bandpass');
    this._tone(volt ? 920 : 480, volt ? 260 : 160, 0.13, volt ? 'sawtooth' : 'triangle', 0.22);
  }

  playPound() {
    this._tone(160, 42, 0.22, 'triangle', 0.4);
    this._noise(0.18, 0.32, 600, 'lowpass');
  }

  playCoin(combo = 0) {
    const pitch = Math.min(1.8, 1 + combo * 0.06);
    this._tone(988 * pitch, 988 * pitch, 0.07, 'square', 0.16);
    this._tone(1319 * pitch, 1319 * pitch, 0.16, 'square', 0.16, 0.055);
  }

  playRelic() {
    const notes = [523, 659, 784, 1046, 1319];
    notes.forEach((n, i) => this._tone(n, n * 1.02, 0.18, 'triangle', 0.24, i * 0.065));
  }

  playStomp(combo = 1) {
    const mult = Math.min(1.9, 1 + (combo - 1) * 0.14);
    this._tone(240 * mult, 520 * mult, 0.1, 'square', 0.24);
    this._tone(140, 70, 0.08, 'triangle', 0.24);
  }

  playKick() {
    this._tone(320, 640, 0.09, 'square', 0.24);
    this._noise(0.06, 0.18, 1800, 'highpass');
  }

  playParry() {
    this._tone(880, 1760, 0.12, 'square', 0.25);
    this._tone(1320, 2200, 0.18, 'triangle', 0.22, 0.04);
  }

  playBlockBump() {
    this._tone(175, 110, 0.08, 'square', 0.22);
  }

  playBrickBreak() {
    this._noise(0.16, 0.3, 1400, 'lowpass');
    this._tone(220, 75, 0.14, 'square', 0.2);
  }

  playSpring() {
    this._tone(180, 780, 0.22, 'triangle', 0.3);
    this._tone(260, 960, 0.18, 'square', 0.14, 0.03);
  }

  playFireball() {
    this._tone(620, 210, 0.11, 'sawtooth', 0.18);
    this._noise(0.07, 0.14, 2000, 'bandpass');
  }

  playExplosion() {
    this._noise(0.32, 0.42, 750, 'lowpass');
    this._tone(140, 32, 0.28, 'sawtooth', 0.32);
  }

  playPowerUp() {
    const seq = [392, 494, 587, 784, 988, 1175];
    seq.forEach((f, i) => this._tone(f, f, 0.11, 'square', 0.18, i * 0.055));
  }

  playHurt() {
    this._tone(310, 110, 0.22, 'sawtooth', 0.28);
    this._noise(0.16, 0.22, 900, 'lowpass');
  }

  playCheckpoint() {
    [523, 659, 784, 1046].forEach((f, i) => this._tone(f, f, 0.16, 'triangle', 0.22, i * 0.07));
  }

  playSplash() {
    this._noise(0.14, 0.2, 1600, 'bandpass');
    this._tone(260, 150, 0.1, 'sine', 0.16);
  }

  playBossHit() {
    this._tone(190, 520, 0.15, 'sawtooth', 0.3);
    this._noise(0.2, 0.3, 1100, 'lowpass');
  }

  playVictory() {
    const notes = [523, 659, 784, 1046, 784, 1046, 1319];
    const times = [0, 0.1, 0.2, 0.32, 0.48, 0.58, 0.72];
    notes.forEach((f, i) => this._tone(f, f, i === 6 ? 0.45 : 0.13, 'square', 0.2, times[i]));
  }
}
