// 《光嶼微瀾》v2.0 動態時段與氣候五聲音階合成引擎（Web Audio API）
// 晨霧（D大調五聲）、晴空（G大調明亮豎琴）、暮色（F大調暖厚墊音）、星夜（B小調空靈音樂盒）

const MOOD_MUSIC = {
  morning: {
    scale: [293.66, 329.63, 369.99, 440.0, 493.88, 587.33, 659.25, 739.99, 880.0, 987.77, 1174.66],
    chords: [
      [293.66, 440.0, 587.33],
      [246.94, 369.99, 493.88],
      [220.0, 329.63, 440.0],
      [196.0, 293.66, 369.99]
    ],
    padType: 'sine',
    padVol: 0.032,
    melodyChance: 0.55,
    breezeFreq: 380
  },
  day: {
    scale: [392.0, 440.0, 493.88, 587.33, 659.25, 783.99, 880.0, 987.77, 1174.66, 1318.5, 1567.98],
    chords: [
      [392.0, 493.88, 587.33],
      [329.63, 493.88, 659.25],
      [261.63, 392.0, 523.25],
      [293.66, 440.0, 587.33]
    ],
    padType: 'triangle',
    padVol: 0.024,
    melodyChance: 0.72,
    breezeFreq: 480
  },
  dusk: {
    scale: [261.63, 293.66, 349.23, 392.0, 440.0, 523.25, 587.33, 698.46, 783.99, 880.0, 1046.5],
    chords: [
      [174.61, 261.63, 329.63, 440.0],
      [220.0, 293.66, 392.0, 523.25],
      [196.0, 293.66, 349.23, 440.0],
      [174.61, 261.63, 349.23, 392.0]
    ],
    padType: 'sine',
    padVol: 0.036,
    melodyChance: 0.45,
    breezeFreq: 280
  },
  night: {
    scale: [246.94, 293.66, 329.63, 369.99, 440.0, 493.88, 587.33, 659.25, 739.99, 880.0, 987.77],
    chords: [
      [146.83, 246.94, 369.99],
      [164.81, 246.94, 329.63],
      [185.0, 277.18, 369.99],
      [146.83, 220.0, 329.63]
    ],
    padType: 'sine',
    padVol: 0.03,
    melodyChance: 0.65,
    breezeFreq: 220
  }
};

export class CozyAudio {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
    this.started = false;
    this.scaleCursor = 0;
    this.mood = 'morning';
    this.weather = 'clear';
    this.breezeFilter = null;
    this.breezeGain = null;
    this.rainGain = null;
    this.padTimer = null;
    this.chordIndex = 0;
  }

  init() {
    if (this.started) {
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return;
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    this.ctx = new AudioCtx();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 0.42;
    this.master.connect(this.ctx.destination);

    this._startAmbientLayers();
    this._startAdaptiveMusicLoop();
    this.started = true;
    this.setMood(this.mood);
    this.setWeather(this.weather);
  }

  setMuted(muted) {
    this.muted = muted;
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(muted ? 0 : 0.42, this.ctx.currentTime, 0.12);
    }
  }

  toggleMute() {
    this.init();
    this.setMuted(!this.muted);
    return this.muted;
  }

  suspendForBackground() {
    if (this.ctx && this.ctx.state === 'running') {
      this.ctx.suspend().catch(() => {});
    }
  }

  resumeFromBackground() {
    if (this.started && !this.muted && this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  setMood(moodId) {
    if (!MOOD_MUSIC[moodId]) return;
    this.mood = moodId;
    if (this.ctx && this.breezeFilter) {
      const targetFreq = MOOD_MUSIC[moodId].breezeFreq;
      this.breezeFilter.frequency.setTargetAtTime(targetFreq, this.ctx.currentTime, 1.2);
    }
  }

  setWeather(weatherId, playCue = false) {
    this.weather = weatherId;
    if (!this.ctx || !this.rainGain || !this.breezeGain) return;
    const now = this.ctx.currentTime;
    const rainVol = weatherId === 'storm' ? 0.13 : weatherId === 'rain' ? 0.095 : 0.0;
    this.rainGain.gain.setTargetAtTime(rainVol, now, 0.6);
    const breezeVol =
      weatherId === 'gale' ? 0.1 : weatherId === 'mist' ? 0.075 : weatherId === 'snow' ? 0.032 : 0.05;
    this.breezeGain.gain.setTargetAtTime(breezeVol, now, 0.6);
    if (this.breezeFilter) {
      const f =
        weatherId === 'gale'
          ? 640
          : weatherId === 'mist'
            ? 220
            : weatherId === 'snow'
              ? 180
              : weatherId === 'stardust'
                ? 520
                : MOOD_MUSIC[this.mood]?.breezeFreq || 360;
      this.breezeFilter.frequency.setTargetAtTime(f, now, 0.8);
    }
    if (playCue && !this.muted) {
      this.playWeatherMotif(weatherId);
    }
  }

  // 8 種氣候各自獨立的辨識度背景旋律樂句
  playWeatherMotif(weatherId = this.weather) {
    if (!this.ctx || this.muted) return;
    const scale = this._getScale();
    if (weatherId === 'clear') {
      // ☁️ 微風：清風三連上升撥弦
      [2, 4, 6, 7].forEach((idx, i) => {
        this._playTone(scale[idx], { type: 'triangle', duration: 0.72, volume: 0.085, attack: 0.015, delay: i * 0.22, harmonic: 2 });
      });
    } else if (weatherId === 'mist') {
      // 🌫️ 薄霧：霧谷悠長雙八度長笛呼應
      this._playTone(scale[0], { type: 'sine', duration: 3.1, volume: 0.08, attack: 0.65, delay: 0.1, harmonic: 2 });
      this._playTone(scale[5], { type: 'sine', duration: 2.8, volume: 0.06, attack: 0.85, delay: 1.15, harmonic: 2 });
    } else if (weatherId === 'rain') {
      // 🌧️ 細雨：清脆雨滴木琴落音
      [8, 6, 7, 5, 9].forEach((idx, i) => {
        this._playTone(scale[idx], { type: 'sine', duration: 0.45, volume: 0.08, attack: 0.006, delay: i * 0.34, harmonic: 3 });
      });
    } else if (weatherId === 'stardust') {
      // ✨ 星塵：晶瑩高八度雙音星鈴鐘琴
      [5, 8, 7, 10].forEach((idx, i) => {
        this._playTone(scale[idx], { type: 'sine', duration: 1.55, volume: 0.075, attack: 0.012, delay: i * 0.42, harmonic: 3 });
        this._playTone(scale[Math.min(10, idx + 2)], { type: 'triangle', duration: 1.2, volume: 0.04, attack: 0.02, delay: i * 0.42 + 0.06, harmonic: 2 });
      });
    } else if (weatherId === 'sunbeam') {
      // 🌤️ 暖陽：明快溫暖豎琴琶音
      [0, 2, 4, 5, 7, 9].forEach((idx, i) => {
        this._playTone(scale[idx], { type: 'triangle', duration: 0.9, volume: 0.08, attack: 0.01, delay: i * 0.14, harmonic: 2 });
      });
    } else if (weatherId === 'gale') {
      // 💨 疾風：快速起伏的流風笛鳴
      [3, 5, 7, 5, 8, 6].forEach((idx, i) => {
        this._playTone(scale[idx], { type: 'sine', duration: 0.38, volume: 0.075, attack: 0.025, delay: i * 0.13, harmonic: 2 });
      });
    } else if (weatherId === 'storm') {
      // ⛈️ 雷雨：深沉遠雷低鳴＋急促雨鐘
      this._playTone(scale[0] * 0.5, { type: 'sine', duration: 2.4, volume: 0.14, attack: 0.18, delay: 0.05, harmonic: 1.5 });
      [7, 4, 6, 3].forEach((idx, i) => {
        this._playTone(scale[idx], { type: 'triangle', duration: 0.55, volume: 0.08, attack: 0.008, delay: 0.35 + i * 0.24, harmonic: 3 });
      });
    } else if (weatherId === 'snow') {
      // ❄️ 靜雪：澄澈慢拍鋼片琴（Celesta）
      [9, 7, 10, 8].forEach((idx, i) => {
        this._playTone(scale[idx], { type: 'sine', duration: 2.2, volume: 0.068, attack: 0.03, delay: i * 0.65, harmonic: 3 });
      });
    }
  }

  _getScale() {
    return (MOOD_MUSIC[this.mood] || MOOD_MUSIC.morning).scale;
  }

  _startAmbientLayers() {
    if (!this.ctx) return;
    const bufferSize = this.ctx.sampleRate * 3;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      data[i] = (lastOut + 0.03 * white) / 1.03;
      lastOut = data[i];
      data[i] *= 2.2;
    }

    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;

    this.breezeFilter = this.ctx.createBiquadFilter();
    this.breezeFilter.type = 'bandpass';
    this.breezeFilter.frequency.value = 360;
    this.breezeFilter.Q.value = 0.85;

    this.breezeGain = this.ctx.createGain();
    this.breezeGain.gain.value = 0.048;

    noise.connect(this.breezeFilter);
    this.breezeFilter.connect(this.breezeGain);
    this.breezeGain.connect(this.master);
    noise.start();

    const rainSrc = this.ctx.createBufferSource();
    rainSrc.buffer = buffer;
    rainSrc.loop = true;

    const rainFilter = this.ctx.createBiquadFilter();
    rainFilter.type = 'highpass';
    rainFilter.frequency.value = 1150;

    this.rainGain = this.ctx.createGain();
    this.rainGain.gain.value = 0.0;

    rainSrc.connect(rainFilter);
    rainFilter.connect(this.rainGain);
    this.rainGain.connect(this.master);
    rainSrc.start();
  }

  _startAdaptiveMusicLoop() {
    const triggerPhrase = () => {
      if (!this.ctx || this.muted || this.ctx.state !== 'running') return;
      const cfg = MOOD_MUSIC[this.mood] || MOOD_MUSIC.morning;
      const chord = cfg.chords[this.chordIndex % cfg.chords.length];
      this.chordIndex++;
      const now = this.ctx.currentTime;

      // 依時段變化的和弦墊音
      chord.forEach((freq, i) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = cfg.padType;
        osc.frequency.value = freq;

        const offset = i * (this.mood === 'day' ? 0.16 : 0.28);
        gain.gain.setValueAtTime(0.0001, now + offset);
        gain.gain.exponentialRampToValueAtTime(cfg.padVol, now + 1.6 + offset);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 6.4 + offset);

        osc.connect(gain);
        gain.connect(this.master);
        osc.start(now + offset);
        osc.stop(now + 7.0 + offset);
      });

      // 依當前氣候演奏專屬背景樂句（每種氣候皆有辨識度旋律）
      if (Math.random() < cfg.melodyChance + 0.2) {
        setTimeout(() => this.playWeatherMotif(this.weather), 1200);
      }
    };

    setTimeout(triggerPhrase, 900);
    this.padTimer = setInterval(triggerPhrase, 7200);
  }

  _playTone(freq, { type = 'sine', duration = 0.8, volume = 0.2, attack = 0.012, delay = 0, harmonic = 2 } = {}) {
    if (!this.ctx || this.muted) return;
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    const now = this.ctx.currentTime + delay;

    const osc = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const gain2 = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(freq * harmonic, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    gain2.gain.setValueAtTime(0.0001, now);
    gain2.gain.exponentialRampToValueAtTime(volume * 0.16, now + attack);
    gain2.gain.exponentialRampToValueAtTime(0.0001, now + duration * 0.55);

    osc.connect(gain);
    osc2.connect(gain2);
    gain.connect(this.master);
    gain2.connect(this.master);

    osc.start(now);
    osc2.start(now);
    osc.stop(now + duration + 0.05);
    osc2.stop(now + duration + 0.05);
  }

  playPrismRotate() {
    this.init();
    const scale = this._getScale();
    const freq = scale[this.scaleCursor % 7];
    this.scaleCursor = (this.scaleCursor + 1) % 7;
    this._playTone(freq, { type: 'sine', duration: 0.65, volume: 0.21, attack: 0.008, harmonic: 3 });
  }

  playBudLit() {
    this.init();
    const scale = this._getScale();
    this._playTone(scale[5], { duration: 1.2, volume: 0.2, delay: 0 });
    this._playTone(scale[8], { duration: 1.4, volume: 0.18, delay: 0.1 });
  }

  playIslandAwake() {
    this.init();
    const scale = this._getScale();
    [0, 2, 3, 5, 7, 8, 10].forEach((n, idx) => {
      this._playTone(scale[n], {
        type: 'sine',
        duration: 1.9,
        volume: 0.18,
        attack: 0.018,
        delay: idx * 0.1,
        harmonic: 2
      });
    });
  }

  playPlant() {
    this.init();
    const scale = this._getScale();
    const idx = 2 + Math.floor(Math.random() * 4);
    this._playTone(scale[idx], { type: 'triangle', duration: 0.55, volume: 0.18, attack: 0.01, harmonic: 2 });
  }

  playRecycle() {
    this.init();
    const scale = this._getScale();
    this._playTone(scale[6], { type: 'triangle', duration: 0.45, volume: 0.17 });
    this._playTone(scale[4], { type: 'sine', duration: 0.55, volume: 0.15, delay: 0.07 });
    this._playTone(scale[8], { type: 'sine', duration: 0.8, volume: 0.16, delay: 0.14 });
  }

  playHarvest(combo = 0) {
    this.init();
    const scale = this._getScale();
    const idx = Math.min(scale.length - 1, 4 + (combo % 6));
    this._playTone(scale[idx], { type: 'sine', duration: 0.7, volume: 0.2, attack: 0.006, harmonic: 2 });
    this._playTone(scale[Math.min(scale.length - 1, idx + 2)], {
      type: 'sine',
      duration: 0.85,
      volume: 0.12,
      delay: 0.07
    });
  }

  playCreatureChime(isWhale = false) {
    this.init();
    if (isWhale) {
      this._playTone(146.83, { type: 'sine', duration: 2.6, volume: 0.24, attack: 0.35, harmonic: 1.5 });
      this._playTone(220.0, { type: 'sine', duration: 2.4, volume: 0.15, attack: 0.45, delay: 0.25 });
      return;
    }
    const scale = this._getScale();
    this._playTone(scale[6], { duration: 0.7, volume: 0.18 });
    this._playTone(scale[9], { duration: 0.9, volume: 0.16, delay: 0.11 });
  }

  playGiftReceived() {
    this.init();
    const scale = this._getScale();
    [4, 6, 8, 10].forEach((n, idx) => {
      this._playTone(scale[n], { duration: 1.0, volume: 0.16, delay: idx * 0.075, harmonic: 2 });
    });
  }

  playHint() {
    this.init();
    const scale = this._getScale();
    this._playTone(scale[7], { duration: 1.1, volume: 0.16 });
    this._playTone(scale[10], { duration: 1.3, volume: 0.12, delay: 0.14 });
  }

  playPlaceDeco() {
    this.init();
    const scale = this._getScale();
    this._playTone(scale[1], { type: 'triangle', duration: 0.42, volume: 0.2, attack: 0.008, harmonic: 2 });
    this._playTone(scale[4], { type: 'sine', duration: 0.6, volume: 0.16, delay: 0.07 });
  }

  playWindChime() {
    this.init();
    const scale = this._getScale();
    [5, 7, 8, 10].forEach((n, idx) => {
      this._playTone(scale[n], {
        type: 'sine',
        duration: 1.45,
        volume: 0.15,
        attack: 0.006,
        delay: idx * 0.085,
        harmonic: 3
      });
    });
  }

  // 修護佈置小物：溫暖明亮的工匠共鳴雙音
  playRepair() {
    this.init();
    const scale = this._getScale();
    this._playTone(scale[3], { type: 'triangle', duration: 0.5, volume: 0.19, attack: 0.008, harmonic: 2 });
    this._playTone(scale[5], { type: 'sine', duration: 0.7, volume: 0.18, delay: 0.09, harmonic: 2 });
    this._playTone(scale[8], { type: 'sine', duration: 1.0, volume: 0.16, delay: 0.18, harmonic: 3 });
  }
}
